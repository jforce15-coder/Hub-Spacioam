/* ═══ EL JOULE: EL REGISTRO PARA CLAUDE Y UN JOULE PARA DOS APARATOS (Juan, 12-dic-2026) ═══════════════════════════════
   La app de Alma le habla al sous vide Joule por Bluetooth (alma-app Joule.swift, CoccionJoule.swift; alma/cocina.html).
   Solo el administrador principal y con su sesión; nada de llaves, números de serie ni datos de personas.

   1. EL REGISTRO DEL JOULE («Mandar el registro a Claude» en Cocina, y solo al cortarse una conexión con error): antes se
      copiaba y se pegaba. La app lo manda aquí (action jouleRegistro { registro: { motivo, app, firmware, aparato, lineas } },
      ya sin la llave, el número de serie ni el nombre del Joule: JouleReglas.registroParaHub) y se guarda PRIVADO en la hoja
      ALMA_JOULE del libro de Alma (nunca en el repo), limpio otra vez (anilloBleTexto_: sin correos, enlaces ni teléfonos) y
      con tope. Claude lo lee con el robot: dsBot · action «joule_registro_ver» { ultimos: n } (jouleRegistroVer_).

   2. UN JOULE, DOS APARATOS (Juan: «El Joule acepta una sola conexión Bluetooth. Si la conexión la hizo primero el iPhone,
      el iPad no conecta, y al revés»). El aparato conectado es el DUEÑO y late cada 2 a 5 s (jouleLatido) con el estado (la
      cocción y lo que dice el Joule) y las respuestas a las órdenes; aquí queda en JOULE_DUENO { id, aparato, t, estado }.
      El otro aparato pregunta (jouleEstado): si el dueño latió hace menos de JOULE_VENCE_S_ no intenta conectar, muestra
      el estado («Conectado por el iPhone»; el dueño late rápido mientras el otro mira: otro_mira) y lo que se toca va como ORDEN (jouleOrden) a JOULE_ORDENES con un id. El dueño
      la toma en su próximo latido, la ejecuta y responde ok o error con el mismo id; el otro aparato espera como mucho 10 s.
      Las órdenes mueven un aparato que calienta agua: solo las de JOULE_ORDENES_OK_, con la temperatura y el tiempo dentro
      de los límites del Joule (fuera de ellos se rechazan, no se acotan) y caducan a los JOULE_ORDEN_VENCE_S_ (la app del
      dueño las revisa otra vez: JouleReglas.ordenValida). «Soltar el Joule» (soltar: true en el latido) borra al dueño
      para que el otro lo tome. La lógica de cuándo relevar vive en la app (JouleReglas.swift); aquí solo se guarda y se
      revisa.

   3. EL PARO FORZADO (Juan, 29-dic-2026: «ya lo apagué, pero Alma se quedó trabada todavía en cocinando… un force stop…
      Eso es algo que el usuario va a decidir»). Si «Parar» no llega al Joule y hay una cocción en curso, la app pregunta
      «El Joule no responde. ¿Cerrar la cocción aquí?»; con «Cerrar de todos modos» cierra la cocción en ese aparato y avisa
      aquí (jouleCierre { id, aparato, empezo }): queda en JOULE_CIERRE { id, de, aparato, empezo, t } y va en la respuesta
      del latido y de jouleEstado (cierre: { id, de, empezo, hace_s }) hasta JOULE_CIERRE_VENCE_S_, para que el otro aparato
      cierre la misma cocción (la reconoce por su inicio, «empezo») y, si tiene el Joule y sigue calentando, lo pare de
      verdad (el paro pendiente, JouleReglas.swift). Nadie cierra nada solo: esto solo guarda y cuenta lo que la persona
      decidió. Si después late una cocción más nueva, el cierre viejo se borra. Un inicio a más de 60 s en el futuro no
      se guarda. Antes de mandar un paro pendiente de antes, la app pregunta aquí (jouleEstado) si late otra cocción;
      «Soltar el Joule» borra al dueño, así que el inicio de la cocción que latía queda en JOULE_ULTIMA { empezo, t }
      (jouleEstado: ultima) hasta 12 h. Un inicio a más de 60 s en el futuro (jouleInicioVale_) no se guarda ni se
      compara: ni como cierre, ni como «ultima», ni como la cocción más nueva que late.
      Decisión 243 (docs/decisiones/243-paro-forzado-del-joule.md)
   Check: .github/joule.js. */
var JOULE_CAB_ = ['fecha', 'motivo', 'aparato', 'app', 'firmware', 'lineas'];
var JOULE_FILAS_MAX_ = 200;
var JOULE_LINEAS_MAX_ = 400;
var JOULE_VENCE_S_ = 20;
var JOULE_ORDEN_VENCE_S_ = 30;
var JOULE_ORDENES_OK_ = ['iniciar', 'temperatura', 'tiempo', 'comida', 'parar'];
var JOULE_TEMP_ = [20, 99];
var JOULE_MIN_MAX_ = 72 * 60;
var JOULE_CIERRE_VENCE_S_ = 12 * 3600;

/* Solo el administrador principal, con su sesión (sin sesión, nada: vozWebAdmin_ sin sesión daría el principal). */
function jouleAdmin_(ses) {
  if (!ses) return { error: 'session' };
  var adm = vozWebAdmin_(ses);
  if (!adm) return { error: 'usuario' };
  if (!esAdminPrincipal_(adm)) return { error: 'Solo el administrador principal.', codigo: 'no_principal' };
  return { adm: adm };
}
function jouleTexto_(t, n) { return anilloBleTexto_(t, n); }
function jouleNum_(x, min, max) { var n = Number(x); return isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : null; }
function jouleId_(t) { return String(t == null ? '' : t).replace(/[^A-Za-z0-9-]/g, '').slice(0, 64); }
function jouleAparato_(a) { return a === 'ipad' ? 'ipad' : 'iphone'; }

/* ── 1 · El registro ── */
function jouleRegistroGuardar_(ses, body) {
  var q = jouleAdmin_(ses); if (q.error) return { ok: false, error: q.error, codigo: q.codigo };
  var r = body && body.registro; if (!r || typeof r !== 'object' || !Array.isArray(r.lineas) || !r.lineas.length) return { ok: false, error: 'vacio' };
  var c = CacheService.getScriptCache(), k = 'joule_reg_' + Math.floor(Date.now() / 60000), n = Number(c.get(k) || 0);
  if (n > 6) return { ok: false, error: 'demasiados' };
  c.put(k, String(n + 1), 120);
  var lineas = jouleLineas_(r.lineas), txt = JSON.stringify(lineas);
  while (txt.length > 45000 && lineas.length) { lineas = lineas.slice(Math.max(1, Math.floor(lineas.length / 10))); txt = JSON.stringify(lineas); }
  var motivo = r.motivo === 'corte' ? 'corte' : 'boton';
  try {
    var sh = hojaCrear_('ALMA_JOULE', JOULE_CAB_);
    sh.appendRow([new Date().toISOString(), motivo, jouleAparato_(r.aparato), jouleTexto_(r.app, 30), jouleTexto_(r.firmware, 30), txt]);
    var sobran = sh.getLastRow() - 1 - JOULE_FILAS_MAX_; if (sobran > 0) sh.deleteRows(2, sobran);
  } catch (e) { return { ok: false, error: String(e) }; }
  return { ok: true, lineas: lineas.length };
}
/* Cada línea: { t, que, texto } limpia (sin correos, enlaces ni teléfonos), las últimas JOULE_LINEAS_MAX_. */
function jouleLineas_(l) {
  return l.slice(-JOULE_LINEAS_MAX_).map(function (x) {
    x = x || {};
    return { t: jouleNum_(x.t, 0, 4102444800) || 0, que: jouleTexto_(x.que, 20), texto: jouleLineaTexto_(x.texto) };
  });
}
/* El texto de una línea: los bytes en hex (con alguna letra a–f) se quedan tal cual, porque son el diagnóstico y la limpieza
   de teléfonos los rompería; el resto pasa por anilloBleTexto_ (sin correos, enlaces ni teléfonos). Los solo dígitos, no. */
function jouleLineaTexto_(t) {
  var hex = [];
  var s = String(t == null ? '' : t).slice(0, 1200).replace(/\b(?=[0-9a-f]*[a-f])[0-9a-f]{8,}\b/gi, function (h) { hex.push(h); return '\u0001' + (hex.length - 1) + '\u0001'; });
  return anilloBleTexto_(s, 1200).replace(/\u0001(\d+)\u0001/g, function (m, i) { return hex[+i] || ''; }).slice(0, 300);
}
/* Robot: los últimos n registros (por defecto 3, como mucho 20), el más nuevo al final. */
function jouleRegistroVer_(body) {
  var sh = ssAlma_().getSheetByName('ALMA_JOULE');
  if (!sh || sh.getLastRow() < 2) return { ok: true, registros: [] };
  var n = Math.max(1, Math.min(20, Math.round(Number(body && body.ultimos)) || 3));
  var desde = Math.max(2, sh.getLastRow() - n + 1);
  var v = sh.getRange(desde, 1, sh.getLastRow() - desde + 1, JOULE_CAB_.length).getValues();
  return { ok: true, registros: v.map(function (f) {
    var l = []; try { l = JSON.parse(f[5]); } catch (e) {}
    return { fecha: f[0] instanceof Date ? f[0].toISOString() : String(f[0]), motivo: String(f[1]), aparato: String(f[2]), app: String(f[3]), firmware: String(f[4]), lineas: l };
  }) };
}

/* ── 2 · Un Joule, dos aparatos ── */
function jouleProp_(k, v) {
  var P = PropertiesService.getScriptProperties();
  if (v === undefined) { try { return JSON.parse(P.getProperty(k) || 'null'); } catch (e) { return null; } }
  if (v === null) P.deleteProperty(k); else P.setProperty(k, JSON.stringify(v));
  return v;
}
/* El estado que late el dueño: solo los campos conocidos, cada uno con su tipo y su tope. */
function jouleEstadoLimpio_(e) {
  e = e && typeof e === 'object' ? e : {};
  var o = { activa: e.activa === true };
  var fases = ['calentando', 'agua_lista', 'cocinando', 'sin_senal', 'termino'];
  var pasos = ['reposo', 'precalentando', 'esperando_comida', 'cocinando', 'listo', 'error', 'actualizando', 'desconocido'];
  if (fases.indexOf(e.fase) >= 0) o.fase = e.fase;
  if (pasos.indexOf(e.paso_joule) >= 0) o.paso_joule = e.paso_joule;
  if (e.receta != null) o.receta = jouleTexto_(e.receta, 60);
  ['objetivo', 'agua'].forEach(function (k) { var n = jouleNum_(e[k], 0, 110); if (n != null) o[k] = n; });
  ['minutos'].forEach(function (k) { var n = jouleNum_(e[k], 0, JOULE_MIN_MAX_); if (n != null) o[k] = Math.round(n); });
  ['fin', 'empezo'].forEach(function (k) { var n = jouleNum_(e[k], 1.7e9, 4.1e9); if (n != null) o[k] = Math.round(n); });
  var j = e.joule && typeof e.joule === 'object' ? e.joule : null;
  if (j) {
    var jj = {};
    if (pasos.indexOf(j.paso) >= 0) jj.paso = j.paso;
    if (j.pasoTexto != null) jj.pasoTexto = jouleTexto_(j.pasoTexto, 40);
    if (j.restanteTexto != null) jj.restanteTexto = jouleTexto_(j.restanteTexto, 30);
    jj.activo = j.activo === true; jj.temporizador = j.temporizador === true; jj.nombre = 'Joule';
    ['objetivo', 'agua'].forEach(function (k) { var n = jouleNum_(j[k], 0, 110); if (n != null) jj[k] = n; });
    ['minutos'].forEach(function (k) { var n = jouleNum_(j[k], 0, JOULE_MIN_MAX_); if (n != null) jj[k] = Math.round(n); });
    ['restante'].forEach(function (k) { var n = jouleNum_(j[k], 0, JOULE_MIN_MAX_ * 60); if (n != null) jj[k] = Math.round(n); });
    o.joule = jj;
  }
  return o;
}
/* El dueño como lo ve el otro: hace cuántos segundos latió (lo cuenta el Hub: no importa la hora de cada aparato). */
function jouleDuenoVista_(d) {
  if (!d || !d.id) return null;
  return { id: d.id, aparato: d.aparato, hace_s: Math.max(0, Math.round((Date.now() - Number(d.t || 0)) / 100) / 10), estado: d.estado || { activa: false } };
}
/* Las órdenes: se quitan las caducadas (pendientes de más de 30 s) y las respondidas de más de 2 min. */
function jouleOrdenesVigentes_(l) {
  var ahora = Date.now();
  return (Array.isArray(l) ? l : []).filter(function (o) {
    if (o.estado === 'pendiente' || o.estado === 'tomada') return ahora - o.t < JOULE_ORDEN_VENCE_S_ * 1000 || o.estado === 'tomada' && ahora - o.t < 60000;
    return ahora - (o.r || o.t) < 120000;
  }).slice(-10);
}
/* Una orden del otro aparato, revisada: de la lista cerrada y dentro de los límites del Joule (si no, null). */
function jouleOrdenLimpia_(o) {
  o = o && typeof o === 'object' ? o : {};
  if (JOULE_ORDENES_OK_.indexOf(o.que) < 0) return null;
  var x = { que: o.que };
  if (o.temp_c != null) { var t = Number(o.temp_c); if (!isFinite(t) || t < JOULE_TEMP_[0] || t > JOULE_TEMP_[1]) return null; x.temp_c = Math.round(t * 2) / 2; }
  if (o.minutos != null) { var m = Number(o.minutos); if (!isFinite(m) || m < 0 || m > JOULE_MIN_MAX_) return null; x.minutos = Math.round(m); }
  if ((x.que === 'iniciar' || x.que === 'temperatura') && x.temp_c == null) return null;
  if (x.que === 'tiempo' && x.minutos == null) return null;
  if (o.receta != null) x.receta = jouleTexto_(o.receta, 60);
  return x;
}

/* El dueño late: { id, aparato, estado, respuestas: [{ id, ok, mensaje }], soltar } → { ok, ordenes } (las pendientes, ya
   tomadas: el dueño no las ejecuta dos veces). Con soltar, se borra al dueño (si es él). */
function jouleLatido_(ses, body) {
  var q = jouleAdmin_(ses); if (q.error) return { ok: false, error: q.error, codigo: q.codigo };
  var id = jouleId_(body && body.id); if (!id) return { ok: false, error: 'id' };
  var suelta = candadoTomar_(5000); if (!suelta) return { ok: false, error: 'ocupado' };
  try {
    var ords = jouleOrdenesVigentes_(jouleProp_('JOULE_ORDENES')), ahora = Date.now(), dar = [], est = null;
    (Array.isArray(body.respuestas) ? body.respuestas : []).slice(0, 10).forEach(function (r) {
      var o = ords.filter(function (x) { return x.id === jouleId_(r && r.id); })[0];
      if (o) { o.estado = r.ok === true ? 'ok' : 'error'; o.mensaje = jouleTexto_(r.mensaje, 200); o.r = ahora; }
    });
    if (body.soltar === true) {
      var d0 = jouleProp_('JOULE_DUENO');
      if (d0 && d0.id === id) {
        // Al soltar se borra al dueño y, con él, lo que el Hub sabe de su cocción. Se conserva el inicio de la que latía
        // (JOULE_ULTIMA): así el paro pendiente de una cocción anterior, en el aparato que ahora toma el Joule, no la para.
        var e0 = d0.estado && d0.estado.activa === true ? Number(d0.estado.empezo) : NaN;
        if (jouleInicioVale_(e0)) jouleProp_('JOULE_ULTIMA', { empezo: e0, t: ahora });
        jouleProp_('JOULE_DUENO', null);
      }
    } else {
      est = jouleEstadoLimpio_(body.estado);
      jouleProp_('JOULE_DUENO', { id: id, aparato: jouleAparato_(body.aparato), t: ahora, estado: est });
      ords.forEach(function (o) {
        if (o.estado !== 'pendiente' || o.para !== id) return;
        o.estado = 'tomada';
        dar.push({ id: o.id, que: o.que, temp_c: o.temp_c, minutos: o.minutos, receta: o.receta, edad_s: Math.round((ahora - o.t) / 100) / 10 });
      });
    }
    jouleProp_('JOULE_ORDENES', ords.length ? ords : null);
    // ¿El otro aparato está mirando (preguntó hace menos de 30 s)? Así el dueño late rápido solo cuando hace falta.
    var mira = Number(CacheService.getScriptCache().get('joule_mira') || 0);
    var res = { ok: true, ordenes: dar, otro_mira: !!mira && ahora - mira < JOULE_ORDEN_VENCE_S_ * 1000 };
    // El paro forzado: el cierre que decidió la persona en el otro aparato va en el latido. Vencido, o si ya late una
    // cocción más nueva (otro inicio, posterior), se borra.
    var cie = jouleProp_('JOULE_CIERRE');
    if (cie) {
      var vista = jouleCierreVista_(cie);
      if (!vista || est && est.activa && jouleInicioVale_(est.empezo) && est.empezo > cie.empezo + 1) jouleProp_('JOULE_CIERRE', null);
      else res.cierre = vista;
    }
    return res;
  } finally { suelta(); }
}
/* Cualquiera de los dos aparatos: { id, orden? } → { ok, dueno: { id, aparato, hace_s, estado } | null, orden?, cierre?,
   ultima? }. Sin dueño (lo soltaron), ultima: { empezo, hace_s } es el inicio de la cocción que latía al soltar. */
function jouleEstadoApi_(ses, body) {
  var q = jouleAdmin_(ses); if (q.error) return { ok: false, error: q.error, codigo: q.codigo };
  var r = { ok: true, dueno: jouleDuenoVista_(jouleProp_('JOULE_DUENO')) };
  var yo = jouleId_(body && body.id);
  if (r.dueno && yo && r.dueno.id !== yo) CacheService.getScriptCache().put('joule_mira', String(Date.now()), 60);   // el otro mira: en caché, no en propiedades
  var cie = jouleCierreVista_(jouleProp_('JOULE_CIERRE'));   // el paro forzado: lo que la persona decidió en el otro aparato
  if (cie) r.cierre = cie;
  if (!r.dueno) { var ult = jouleUltimaVista_(jouleProp_('JOULE_ULTIMA')); if (ult) r.ultima = ult; }   // soltaron el Joule con una cocción en curso
  var oid = jouleId_(body && body.orden);
  if (oid) {
    var o = jouleOrdenesVigentes_(jouleProp_('JOULE_ORDENES')).filter(function (x) { return x.id === oid; })[0];
    r.orden = o ? { id: o.id, estado: o.estado, mensaje: o.mensaje || '' } : { id: oid, estado: 'error', mensaje: 'La orden caducó: el otro aparato no la tomó a tiempo.' };
  }
  return r;
}
/* El aparato que no es dueño: { id, aparato, orden: { que, temp_c, minutos, receta } } → { ok, id }. Solo si hay un dueño
   que latió hace menos de 20 s y no es el mismo aparato. */
function jouleOrdenApi_(ses, body) {
  var q = jouleAdmin_(ses); if (q.error) return { ok: false, error: q.error, codigo: q.codigo };
  var de = jouleId_(body && body.id); if (!de) return { ok: false, error: 'id' };
  var x = jouleOrdenLimpia_(body.orden); if (!x) return { ok: false, error: 'Esa orden no se puede mandar.' };
  var suelta = candadoTomar_(5000); if (!suelta) return { ok: false, error: 'ocupado' };
  try {
    var d = jouleDuenoVista_(jouleProp_('JOULE_DUENO'));
    if (!d || d.hace_s >= JOULE_VENCE_S_) return { ok: false, error: 'Ningún aparato tiene el Joule ahora.', codigo: 'sin_dueno' };
    if (d.id === de) return { ok: false, error: 'Este aparato ya tiene el Joule.', codigo: 'es_dueno' };
    var ords = jouleOrdenesVigentes_(jouleProp_('JOULE_ORDENES'));
    var o = { id: Utilities.getUuid(), que: x.que, temp_c: x.temp_c, minutos: x.minutos, receta: x.receta, de: de, para: d.id, t: Date.now(), estado: 'pendiente' };
    ords.push(o);
    jouleProp_('JOULE_ORDENES', jouleOrdenesVigentes_(ords));
    return { ok: true, id: o.id };
  } finally { suelta(); }
}

/* ── 3 · El paro forzado ── */
/* El cierre vigente como lo ve cada aparato: hace cuántos segundos se decidió (lo cuenta el Hub). Vencido (12 h), null. */
function jouleCierreVista_(c) {
  if (!c || !c.id) return null;
  var hace = Math.max(0, Math.round((Date.now() - Number(c.t || 0)) / 100) / 10);
  if (hace >= JOULE_CIERRE_VENCE_S_) return null;
  return { id: c.id, de: c.de, empezo: c.empezo, hace_s: hace };
}
/* ¿Un inicio de cocción que se puede creer? Una cocción no empieza en el futuro (60 s de margen por la hora de cada
   aparato). Con un reloj adelantado, un inicio así pasaría por «la cocción más nueva» hasta 12 h: taparía los cierres y
   haría que la app quite un paro pendiente legítimo. No se guarda ni se compara. */
function jouleInicioVale_(e) {
  e = Number(e);
  return e > 0 && e <= Date.now() / 1000 + 60;
}
/* La cocción que latía cuando su dueño soltó el Joule: solo su inicio, y hasta 12 h (después no cuenta y se borra). */
function jouleUltimaVista_(u) {
  if (!u || !jouleInicioVale_(u.empezo)) return null;
  var hace = Math.max(0, Math.round((Date.now() - Number(u.t || 0)) / 100) / 10);
  if (hace >= JOULE_CIERRE_VENCE_S_) return null;
  return { empezo: Number(u.empezo), hace_s: hace };
}
/* «Cerrar de todos modos» en un aparato: { id, aparato, empezo } → { ok }. Solo guarda qué cocción se cerró (su inicio) y
   qué aparato lo decidió; el estado que latió el dueño de esa misma cocción deja de decir «activa» (así no vuelve por un
   latido viejo). Repetido (la app lo reintenta sin internet) no cambia nada. Si ya late una cocción más nueva (o latía al
   soltar el Joule), no se guarda y responde otra: true: la app quita su paro pendiente. */
function jouleCierreApi_(ses, body) {
  var q = jouleAdmin_(ses); if (q.error) return { ok: false, error: q.error, codigo: q.codigo };
  var de = jouleId_(body && body.id); if (!de) return { ok: false, error: 'id' };
  var empezo = jouleNum_(body.empezo, 1.7e9, 4.1e9); if (empezo == null) return { ok: false, error: 'empezo' };
  // Una cocción no empieza en el futuro (60 s de margen por la hora de cada aparato): un cierre así taparía a las de después.
  if (!jouleInicioVale_(empezo)) return { ok: false, error: 'empezo' };
  empezo = Math.round(empezo);
  var suelta = candadoTomar_(5000); if (!suelta) return { ok: false, error: 'ocupado' };
  try {
    var c = jouleProp_('JOULE_CIERRE');
    if (c && c.de === de && c.empezo === empezo && jouleCierreVista_(c)) return { ok: true, repetido: true };
    var d = jouleProp_('JOULE_DUENO'), e = d && d.estado && d.estado.activa === true && jouleInicioVale_(d.estado.empezo) ? Number(d.estado.empezo) : null;
    var u0 = jouleProp_('JOULE_ULTIMA'), u = jouleUltimaVista_(u0);
    if (u0 && !u) jouleProp_('JOULE_ULTIMA', null);   // vencida: se borra de verdad
    if (e != null && e > empezo + 1 || u && u.empezo > empezo + 1) return { ok: true, otra: true };
    if (e != null && Math.abs(e - empezo) <= 1) { d.estado = { activa: false }; jouleProp_('JOULE_DUENO', d); }
    jouleProp_('JOULE_CIERRE', { id: Utilities.getUuid(), de: de, aparato: jouleAparato_(body.aparato), empezo: empezo, t: Date.now() });
    return { ok: true };
  } finally { suelta(); }
}

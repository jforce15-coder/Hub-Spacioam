/* ═══ PENDIENTES Y NOTIFICACIONES SIN GASTAR CUPO (24-nov-2026, «¿Por qué el Modo inicio gasta tanto cupo?») ═══════════
   Juan vio «Modo inicio» primero en Ajustes → cupo (3 549 llamadas en 24 h: hub · notificaciones 1 915 y hub · pendientes
   1 815), casi plano también de madrugada. La causa: cada consulta de Pendientes y de Notificaciones armaba la parte de
   Desarrollo (paraClaudePendientes_) y esa parte le preguntaba a GitHub por cada microproyecto unido de la semana (~120),
   uno por uno, aunque ya no se mostraran (unidos hace más de 3 h): cada hora, ~120 llamadas; y las dos acciones lo
   hacían a la vez. Ahora, por pirámide:
   · microTarjetas_ no pregunta por un microproyecto unido hace más de 3 h (microproyectos.js).
   · La parte de Desarrollo se arma una sola vez por minuto como mucho (20 s mientras algo se publica) y la comparten
     Pendientes, Notificaciones y el reposo del Modo compañero (pcDesarrollo_). Si nadie mira, no se arma: cero llamadas.
   · La lista de cambios abiertos de GitHub sale en UNA llamada (GraphQL, unir.js) en vez de 1 + 3 por PR.
   · La respuesta entera se guarda 20 s y trae su huella (v): la app manda la que tiene y, si nada cambió, el Hub contesta
     solo { igual: true } («¿cambió algo?», pcRespuesta_). Lo que Juan hace (resolver, responder, unir) y lo que llega
     (una tarjeta, un aviso, la respuesta de Claudio) la marca como vieja al momento (pcSucio_): se ve en la próxima consulta.
   Nada de esto va a internet: solo CacheService. .github/cupo-inicio.js lo revisa. */
var PC_DEV_SEG_ = 60, PC_DEV_PUB_SEG_ = 20, PC_RESP_SEG_ = 20, PC_TROZO_ = 90000;

/* Algo cambió: la respuesta guardada ya no vale. dev = también la parte de Desarrollo (microproyectos, Claudio, unir). */
function pcSucio_(dev) {
  try { var c = CacheService.getScriptCache(), t = String(Date.now()), m = { pc_sucio: t }; if (dev) m.pc_sucio_dev = t; c.putAll(m, 21600); } catch (e) {}
}
/* Texto largo en la caché (100 KB por clave): en trozos si hace falta. */
function pcGuardar_(c, k, s, seg) {
  if (s.length <= PC_TROZO_) { c.put(k, s, seg); return; }
  var n = Math.ceil(s.length / PC_TROZO_), m = {};
  if (n > 8) return;   // más de ~700 KB: no se guarda (se arma cada vez)
  for (var i = 0; i < n; i++) m[k + '_' + i] = s.slice(i * PC_TROZO_, (i + 1) * PC_TROZO_);
  m[k] = 'trozos:' + n; c.putAll(m, seg);
}
function pcLeer_(c, k, cab) {
  if (cab == null) return null;
  var s = String(cab), m = /^trozos:(\d+)$/.exec(s);
  if (m) {
    var ks = []; for (var i = 0; i < Number(m[1]); i++) ks.push(k + '_' + i);
    var v = c.getAll(ks); s = ''; for (var j = 0; j < ks.length; j++) { if (v[ks[j]] == null) return null; s += v[ks[j]]; }
  }
  try { return JSON.parse(s); } catch (e) { return null; }
}
/* La huella de una respuesta: sin las horas (lo que se arma «ahora» no es un cambio; lo nuevo trae su propio id). */
function pcHuella_(r) {
  var j = JSON.stringify(r, function (k, x) { return k === 'ts' || k === 'v' ? undefined : x; });
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, j)).slice(0, 16);
}

/* La parte de Desarrollo (lo de Claudio y los cambios abiertos), compartida. Una sola ejecución la arma a la vez: si otra
   ya la está armando, se usa la de hace poco o se espera hasta 4 s. */
function pcDesarrollo_(ses, adm) {
  var c = CacheService.getScriptCache(), k = 'pc_dev_' + vivoClave_(adm.email), kc = k + '_arma';
  var v = c.getAll([k, kc, 'pc_sucio_dev']), sucio = Number(v.pc_sucio_dev) || 0;
  var s = pcLeer_(c, k, v[k]);
  if (s && s.t > sucio) return s.r;   // en el mismo milisegundo que la marca: vieja
  if (v[kc]) {
    if (s) return s.r;
    for (var i = 0; i < 8; i++) { Utilities.sleep(500); var x = pcLeer_(c, k, c.get(k)); if (x) return x.r; }
  }
  c.put(kc, '1', 30);
  var r = null;
  try { r = paraClaudePendientes_(ses); } finally { try { c.remove(kc); } catch (e) {} }
  if (r && r.ok) {
    var pub = (r.lista || []).some(function (p) { return p.estado === 'publicando' || p.estado === 'revisando'; });
    try { pcGuardar_(c, k, JSON.stringify({ t: Date.now(), r: r }), pub ? PC_DEV_PUB_SEG_ : PC_DEV_SEG_); } catch (e) { console.warn('pcDesarrollo_: ' + e); }
  }
  return r;
}

/* La respuesta de una lectura frecuente (pendientes · notificaciones), guardada PC_RESP_SEG_ y con su huella v.
   Con body.v igual a la de ahora: { ok, igual: true, v } (la app repinta lo que ya tiene). */
function pcRespuesta_(accion, adm, v, armar) {
  if (!adm || !adm.email) return armar();
  var c = CacheService.getScriptCache(), k = 'pc_' + accion + '_' + vivoClave_(adm.email);
  var g = c.getAll([k, 'pc_sucio']), sucio = Number(g.pc_sucio) || 0;
  var s = pcLeer_(c, k, g[k]), r;
  if (s && s.t > sucio && s.r && s.r.v) r = s.r;
  else {
    r = armar(); if (!r || !r.ok) return r;
    r.v = pcHuella_(r);
    try { pcGuardar_(c, k, JSON.stringify({ t: Date.now(), r: r }), PC_RESP_SEG_); } catch (e) { console.warn('pcRespuesta_: ' + e); }
  }
  if (v && String(v) === r.v) return { ok: true, igual: true, v: r.v };
  return r;
}

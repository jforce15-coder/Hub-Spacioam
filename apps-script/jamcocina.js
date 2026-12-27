/* ═══ JAM SESSION EN LA COCINA (Juan, 14-dic-2026: la Jam session «en vivo, grabada por defecto, termina en Moments»;
   eligió en el banco la opción C: «nace en la isla» por contexto, con las escenas de la Cocina por dentro) ══════════════
   Varias cuentas de Alma cocinan la misma receta en vivo: el anfitrión (quien la abrió) marca el paso, hay un temporizador
   para todos y al terminar cada uno graba el Moment del plato con su Cámara.
   · Sin servidores nuevos: el estado de cada Jam vive en la caché del script (clave 'jcz_' + código, como vivo.js) y cada
     página lo pide cada 2 s solo con la pantalla a la vista (js/alma-cocina-jam.js). Sin noticias en JCZ_VENCE_S_, terminó.
   · Nadie entra sin aceptar que se graba (acepto:true). El anfitrión la abre sabiendo que se graba.
   · Ningún correo sale a los demás: los clientes ven solo nombres cortos (jczPublica_). La hoja ALMA_JAM_COCINA es privada.
   · Se graba el Libro de la Jam (quién, la receta, los pasos con su hora, los temporizadores y los Moments del plato), sin
     audio ni video. Al terminar queda UNA fila en la hoja. Aquí no hay dinero: el reparto vive en otro proyecto.
   Acciones (con sesión): jamCocinaAbrir · jamCocinaEntrar · jamCocinaLatido · jamCocinaPaso · jamCocinaTemporizador ·
   jamCocinaMoment · jamCocinaTerminar. Nombres con jcz (Apps Script junta todos los archivos).
   Decisión 123 (docs/decisiones/123-jam-session-cocina.md)
   Check con dobles: .github/cocina-jam.js. */
var JCZ_MAX_ = 6, JCZ_VENCE_S_ = 1200, JCZ_CACHE_S_ = 21600, JCZ_FIN_S_ = 600, JCZ_FUERA_S_ = 60, JCZ_LIBRO_MAX_ = 200;
var JCZ_HOJA_ = 'ALMA_JAM_COCINA';
var JCZ_CAB_ = ['jam', 'anfitrion', 'receta', 'inicio', 'fin', 'personas', 'pasos', 'temporizadores', 'moments'];
var JCZ_LETRAS_ = 'ABCDEFGHJKLMNPQRSTUVWXYZ', JCZ_COD_RX_ = /^[A-HJ-NP-Z]{8}$/;

/* Un texto limpio: sin controles ni < >, una línea, hasta n letras. */
function jczTxt_(t, n) { return String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
function jczHash_(email) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, 'jcz:' + String(email || '').toLowerCase())).slice(0, 12); }
/* El nombre corto que ven los demás: el primer nombre de la sesión o la parte del correo antes de la @ (nunca el correo). */
function jczNombre_(ses, email) {
  var n = jczTxt_(ses && ses.nombre, 60).split(' ')[0];
  if (!n) { n = String(email || '').split('@')[0].split(/[._-]/)[0]; n = n.charAt(0).toUpperCase() + n.slice(1); }
  return jczTxt_(n.replace(/@/g, ''), 24) || 'Alguien';
}
function jczCodigo_() {
  var u = Utilities.getUuid().replace(/-/g, ''), c = '';
  for (var i = 0; i < 8; i++) c += JCZ_LETRAS_.charAt(parseInt(u.substr(i * 2, 2), 16) % JCZ_LETRAS_.length);
  return c;
}
function jczLeer_(codigo) {
  if (!JCZ_COD_RX_.test(String(codigo || ''))) return null;
  try { return JSON.parse(CacheService.getScriptCache().get('jcz_' + codigo) || 'null'); } catch (e) { return null; }
}
function jczGuardar_(e) { CacheService.getScriptCache().put('jcz_' + e.codigo, JSON.stringify(e), JCZ_CACHE_S_); }
function jczAnotar_(e, x) { x.ts = Date.now(); e.libro.push(x); if (e.libro.length > JCZ_LIBRO_MAX_) e.libro = e.libro.slice(-JCZ_LIBRO_MAX_); }
/* ¿Se puede usar? Viva y con noticias recientes; una terminada se lee JCZ_FIN_S_ para ver el cierre. */
function jczViva_(e, ahora) { return !!e && e.estado === 'viva' && ahora - Number(e.ts || 0) < JCZ_VENCE_S_ * 1000; }
function jczLegible_(e, ahora) { return jczViva_(e, ahora) || (!!e && e.estado === 'fin' && ahora - Number(e.finTs || 0) < JCZ_FIN_S_ * 1000); }
/* Quien no da latido en JCZ_FUERA_S_ sale (se anota una vez). */
function jczBarrer_(e, ahora) {
  e.personas.forEach(function (p) {
    if (!p.fuera && ahora - Number(p.ts || 0) > JCZ_FUERA_S_ * 1000) { p.fuera = true; jczAnotar_(e, { que: 'sale', quien: p.nombre }); }
  });
}
function jczDentro_(e) { return e.personas.filter(function (p) { return !p.fuera; }); }
function jczYo_(e, h) { for (var i = 0; i < e.personas.length; i++) if (e.personas[i].h === h) return e.personas[i]; return null; }
/* Lo que ven los clientes: nombres cortos, nunca correos ni hashes de otros. */
function jczPublica_(e, h) {
  return {
    codigo: e.codigo, receta: e.receta, paso: e.paso, pasoTs: e.pasoTs, temporizador: e.temporizador || null, estado: e.estado,
    soyAnfitrion: e.anfH === h,
    personas: jczDentro_(e).map(function (p) { return { nombre: p.nombre, yo: p.h === h, anfitrion: p.h === e.anfH }; }),
    libro: e.libro.slice(-12).map(function (x) { var o = { ts: x.ts, que: x.que }; if (x.n != null) o.n = x.n; if (x.quien) o.quien = x.quien; return o; })
  };
}
/* Leer-modificar-escribir con candado. fn(e, ahora) devuelve la respuesta (o un {ok:false}). */
function jczCon_(ses, b, fn) {
  var email = rctQuien_(ses); if (!email) return { ok: false, error: 'session' };
  return conCandado_(function () { return fn(email, jczHash_(email), Date.now()); }, { espera: 5000, ocupado: { ok: false, error: 'ocupado' } });   // el candado único (candado.js)
}

function jczAbrirApi_(ses, b) {
  return jczCon_(ses, b, function (email, h, ahora) {
    var cache = CacheService.getScriptCache(), ya = jczLeer_(cache.get('jcz_anf_' + h));   // una Jam viva por anfitrión
    if (jczViva_(ya, ahora) && ya.anfH === h) { var yo = jczYo_(ya, h); if (yo) { yo.ts = ahora; yo.fuera = false; } ya.ts = ahora; jczGuardar_(ya); return { ok: true, jam: jczPublica_(ya, h) }; }
    var e = { codigo: jczCodigo_(), anfitrion: email, anfH: h, receta: jczTxt_(b && b.receta, 80) || 'Receta', paso: jczPaso_(b && b.paso), pasoTs: ahora,
      temporizador: null, personas: [{ h: h, nombre: jczNombre_(ses, email), acepto: ahora, ts: ahora }], libro: [], estado: 'viva', ts: ahora, inicio: ahora,
      pasos: 0, temps: 0, moments: 0 };
    jczAnotar_(e, { que: 'entra', quien: e.personas[0].nombre });
    jczGuardar_(e); cache.put('jcz_anf_' + h, e.codigo, JCZ_CACHE_S_);
    return { ok: true, jam: jczPublica_(e, h) };
  });
}
function jczPaso_(n) { n = Math.round(Number(n)); return isFinite(n) && n >= 0 && n <= 40 ? n : 0; }

function jczEntrarApi_(ses, b) {
  return jczCon_(ses, b, function (email, h, ahora) {
    if (!b || b.acepto !== true) return { ok: false, error: 'acepto' };   // nunca entra sin aceptar que se graba
    var e = jczLeer_(b.codigo); if (!jczViva_(e, ahora)) return { ok: false, error: 'no_existe' };
    jczBarrer_(e, ahora);
    var p = jczYo_(e, h);
    if ((!p || p.fuera) && jczDentro_(e).length >= JCZ_MAX_) return { ok: false, error: 'llena' };
    if (!p) { p = { h: h, nombre: jczNombre_(ses, email) }; e.personas.push(p); }
    var volvio = !p.acepto || p.fuera;
    p.acepto = ahora; p.ts = ahora; p.fuera = false; e.ts = ahora;
    if (volvio) jczAnotar_(e, { que: 'entra', quien: p.nombre });
    jczGuardar_(e);
    return { ok: true, jam: jczPublica_(e, h) };
  });
}

function jczLatidoApi_(ses, b) {
  return jczCon_(ses, b, function (email, h, ahora) {
    var e = jczLeer_(b && b.codigo); if (!jczLegible_(e, ahora)) return { ok: false, error: 'no_existe' };
    if (e.estado === 'fin') return { ok: true, jam: jczPublica_(e, h) };
    var p = jczYo_(e, h);
    if (!p || !p.acepto) return { ok: false, error: 'fuera' };
    if (p.fuera) {   // volvió (la página estuvo oculta: la Cámara, la pantalla bloqueada): sigue dentro si hay lugar
      if (jczDentro_(e).length >= JCZ_MAX_) return { ok: false, error: 'fuera' };
      p.fuera = false; jczAnotar_(e, { que: 'entra', quien: p.nombre });
    }
    p.ts = ahora; e.ts = ahora; jczBarrer_(e, ahora);
    jczGuardar_(e);
    return { ok: true, jam: jczPublica_(e, h) };
  });
}
/* Solo el anfitrión, dentro de una Jam viva. */
function jczDelAnfitrion_(ses, b, fn) {
  return jczCon_(ses, b, function (email, h, ahora) {
    var e = jczLeer_(b && b.codigo); if (!jczViva_(e, ahora)) return { ok: false, error: 'no_existe' };
    if (e.anfH !== h) return { ok: false, error: 'anfitrion' };
    var p = jczYo_(e, h); if (p) { p.ts = ahora; p.fuera = false; }
    e.ts = ahora;
    var r = fn(e, ahora, h); if (r && r.ok === false) return r;
    jczGuardar_(e);
    return { ok: true, jam: jczPublica_(e, h) };
  });
}
function jczPasoApi_(ses, b) {
  return jczDelAnfitrion_(ses, b, function (e, ahora) {
    var n = Math.round(Number(b.paso)); if (!isFinite(n) || n < 0 || n > 40) return { ok: false, error: 'paso' };
    if (n === e.paso) return null;
    e.paso = n; e.pasoTs = ahora; e.pasos = (e.pasos || 0) + 1; jczAnotar_(e, { que: 'paso', n: n });
    return null;
  });
}
function jczTemporizadorApi_(ses, b) {
  return jczDelAnfitrion_(ses, b, function (e, ahora) {
    var m = Number(b.minutos); if (!isFinite(m) || m < 0 || m > 180) return { ok: false, error: 'minutos' };
    m = Math.round(m);
    e.temporizador = m ? { nombre: jczTxt_(b.nombre, 30) || 'Temporizador', fin: ahora + m * 60000 } : null;
    if (m) e.temps = (e.temps || 0) + 1;
    jczAnotar_(e, { que: 'temporizador', n: m });
    return null;
  });
}
function jczMomentApi_(ses, b) {
  return jczCon_(ses, b, function (email, h, ahora) {
    var e = jczLeer_(b && b.codigo); if (!jczLegible_(e, ahora)) return { ok: false, error: 'no_existe' };
    var p = jczYo_(e, h); if (!p) return { ok: false, error: 'fuera' };
    e.moments = (e.moments || 0) + 1; jczAnotar_(e, { que: 'moment', quien: p.nombre });   // solo el hecho, sin archivo
    jczGuardar_(e);
    if (e.estado === 'fin') jczFila_(e, true);
    return { ok: true, jam: jczPublica_(e, h) };
  });
}
/* Termina el anfitrión (o el último que queda dentro). */
function jczTerminarApi_(ses, b) {
  return jczCon_(ses, b, function (email, h, ahora) {
    var e = jczLeer_(b && b.codigo); if (!jczLegible_(e, ahora)) return { ok: false, error: 'no_existe' };
    if (e.estado === 'fin') return { ok: true, jam: jczPublica_(e, h) };
    jczBarrer_(e, ahora);
    var dentro = jczDentro_(e), solo = dentro.length === 1 && dentro[0].h === h;
    if (e.anfH !== h && !solo) return { ok: false, error: 'anfitrion' };
    e.estado = 'fin'; e.finTs = ahora; e.ts = ahora; jczAnotar_(e, { que: 'fin' });
    jczGuardar_(e);
    jczFila_(e, false);
    return { ok: true, jam: jczPublica_(e, h) };
  });
}
/* UNA fila por Jam en la hoja privada; un Moment grabado después del cierre la actualiza (actualizar = true). */
function jczFila_(e, actualizar) {
  try {
    var sh = hojaCrear_(JCZ_HOJA_, JCZ_CAB_), tz = (typeof CFG !== 'undefined' && CFG.TZ) || 'America/Guatemala';
    var f = function (ms) { return Utilities.formatDate(new Date(ms), tz, 'yyyy-MM-dd HH:mm'); };
    var nombres = [], visto = {};
    e.personas.forEach(function (p) { if (p.acepto && !visto[p.h]) { visto[p.h] = 1; nombres.push(p.nombre); } });
    var celda = function (t) { t = String(t); return /^[=+\-@]/.test(t) ? "'" + t : t; };   // un texto nunca se vuelve fórmula
    var fila = [e.codigo, e.anfitrion, celda(e.receta), f(e.inicio), f(e.finTs || Date.now()), celda(nombres.join(', ')), e.pasos || 0, e.temps || 0, e.moments || 0];
    if (actualizar) {
      var n = sh.getLastRow(), cods = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues() : [];
      for (var i = cods.length - 1; i >= 0; i--) if (String(cods[i][0]) === e.codigo) { sh.getRange(i + 2, 1, 1, fila.length).setValues(celdaSegura_([fila], true)); return; }
    }
    sh.appendRow(celdaSegura_(fila));
  } catch (x) { try { console.warn('jczFila_: ' + x); } catch (y) {} }
}

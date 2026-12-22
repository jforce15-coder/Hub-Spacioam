/* ═══ MUDADOR · traslado de los Apps Script a alma@spacioam.com (spec docs/specs/traslado-workspace.md, issue #546) ═══
   Juan lo crea UNA vez en script.google.com con la cuenta alma@ (pega este archivo en Código.gs y traslado/appsscript.json
   en el manifiesto), corre «empezar» y toca Permitir. Desde ahí trabaja solo:
   · empezar()            Crea la llave del Mudador (la muestra UNA vez en el registro, para el secreto MUDADOR_LLAVE de
                          GitHub), se publica a sí mismo como app web y muestra su URL (secreto MUDADOR_URL).
   · accion «publicar»    (llave) Crea el proyecto si no existe (idempotente: guarda su scriptId), le sube el código que
                          manda el workflow traslado.yml, crea versión y crea o actualiza su app web. Mientras las Propiedades
                          no se hayan traído, agrega el archivo «traslado_traer» con una llave de UN solo uso.
   · accion «subir»       (llave) Lo mismo que publicar, pero SOLO sube el código: nunca crea versión ni app web. Es para el
                          Código vivo del Hub (una biblioteca que la Entrada fija usa en modo desarrollo: lo subido queda vivo
                          al instante). Un proyecto subido queda marcado «biblioteca» y publicar se niega con él.
                          Decisión 165 (docs/decisiones/165-publicar-sin-versiones.md).
   · accion «traer»       (llave de un solo uso) La pide el proyecto nuevo cuando Juan corre «trasladoTraer». El Mudador le
                          pide las Propiedades al proyecto VIEJO (que solo las entrega a alma@: token de identidad de Google)
                          y se las pasa por HTTPS. Nunca quedan en GitHub, en el chat ni en el registro.
   · accion «estado»      (llave) Qué proyectos hay, su URL, versión y lo último que pasó. Sin llaves.
   · accion «actualizar_mudador» (llave) Se sube su propio código nuevo (así Juan no lo vuelve a pegar).
   · accion «guardar_robot» (llave) Guarda la dirección y la llave del robot del Hub (dsBot) para la tarjeta de versiones
                          (mudVersionesAviso_). Nunca la devuelve ni la escribe en el registro.
   Nunca escribe una llave ni un valor de Propiedad en el registro, salvo la llave nueva en empezar() una sola vez. */

var MUD_API_ = 'https://script.googleapis.com/v1';
var MUD_TRAER_HORAS_ = 48;          // la llave de un solo uso vence a las 48 h
var MUD_TRAER_INTENTOS_ = 5;        // intentos fallidos antes de quemarla
var MUD_REGISTRO_MAX_ = 40;
var MUD_AVISO_VERSIONES_ = 180;     // Google guarda hasta 200 versiones por proyecto; se avisa con 180 GUARDADAS (no el número de la última:
                                    // ese siempre sube aunque Juan borre las viejas; 3-dic-2026 el aviso decía «208 de 200» sin estar lleno)
var MUD_PROYECTO_RE_ = /^[a-z][a-z0-9_-]{1,30}$/;
/* La tarjeta del Centro de mando (Juan, 8-dic-2026: «Sí, el aviso»): el 7-dic el issue #1439 avisó 180 de 200 y nadie lo vio
   (Juan no mira GitHub); el 8-dic el Hub llegó a 200 y la publicación se trabó. Ahora el aviso es UNA tarjeta para Juan en el
   Centro de mando de la app (robot del Hub · proyecto_upsert, «espera a Juan»), que se cierra sola cuando ya hay lugar. */
var MUD_TARJETA_NOMBRE_ = 'Borrar versiones viejas de Apps Script';
var MUD_TARJETA_AREA_ = 'Spacio AM › Apps Script';
var MUD_DEJAR_VERSIONES_ = 20;      // las que se dejan al borrar en bloque
var MUD_ROBOT_RE_ = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/;

/* ── Lo que Juan corre ── */
function empezar() {
  var sp = PropertiesService.getScriptProperties();
  var nueva = false;
  if (!sp.getProperty('MUDADOR_LLAVE')) { sp.setProperty('MUDADOR_LLAVE', mudLlaveNueva_()); nueva = true; }
  var url = sp.getProperty('MUDADOR_URL');
  if (!url) url = mudPublicarseASiMismo_();
  var identidad = '';
  try { identidad = ScriptApp.getIdentityToken() ? 'lista' : 'falta'; } catch (e) { identidad = 'falta'; }
  console.log('1) Secreto MUDADOR_URL en GitHub:\n' + url);
  if (nueva) console.log('2) Secreto MUDADOR_LLAVE en GitHub (se muestra solo esta vez):\n' + sp.getProperty('MUDADOR_LLAVE'));
  else console.log('2) La llave ya existía y no se vuelve a mostrar. Si se perdió, corre nuevaLlave.');
  console.log('Identidad para traer Propiedades: ' + identidad + '. Cuenta: ' + Session.getEffectiveUser().getEmail());
  mudRegistrar_('empezar', '', true, nueva ? 'llave nueva' : 'ya estaba');
}

/* Cambia la llave (si se filtró o se perdió). Hay que volver a pegarla en el secreto MUDADOR_LLAVE. */
function nuevaLlave() {
  PropertiesService.getScriptProperties().setProperty('MUDADOR_LLAVE', mudLlaveNueva_());
  console.log('Llave nueva para el secreto MUDADOR_LLAVE (se muestra solo esta vez):\n' +
    PropertiesService.getScriptProperties().getProperty('MUDADOR_LLAVE'));
  mudRegistrar_('nueva_llave', '', true, '');
}

/* ── App web ── */
function doGet() { return mudSalida_({ ok: true, mudador: true }); }

function doPost(e) {
  var p = {};
  try { p = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return mudSalida_({ ok: false, error: 'json' }); }
  try {
    if (p.accion === 'traer') return mudSalida_(mudTraer_(p));
    if (!mudLlaveOk_(p.llave)) { Utilities.sleep(800); return mudSalida_({ ok: false, error: 'llave' }); }
    var lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      if (p.accion === 'publicar') return mudSalida_(mudPublicar_(p));
      if (p.accion === 'subir') return mudSalida_(mudSubir_(p));
      if (p.accion === 'estado') return mudSalida_(mudEstadoTodo_());
      if (p.accion === 'actualizar_mudador') return mudSalida_(mudActualizarse_(p));
      if (p.accion === 'guardar_robot') return mudSalida_(mudGuardarRobot_(p));
      return mudSalida_({ ok: false, error: 'accion_desconocida' });
    } finally { lock.releaseLock(); }
  } catch (err) {
    mudRegistrar_(String(p.accion || ''), String(p.proyecto || ''), false, mudTexto_(err));
    return mudSalida_({ ok: false, error: mudTexto_(err) });
  }
}

/* ── publicar: crear si falta, subir, versión, app web ── */
function mudPublicar_(p) {
  var pr = mudProyecto_(p);
  if (pr.error) return { ok: false, error: pr.error };
  var nombre = pr.nombre, st = pr.st, creado = pr.creado;
  /* El Código vivo nunca gasta versiones: se sube con «subir» (Decisión 165). */
  if (st.biblioteca) return { ok: false, error: 'es_biblioteca (usa subir)' };

  if (!creado && st.sha && st.sha === p.sha && st.deploymentId && (st.traido || !st.viejo) && !p.forzar) {
    mudRegistrar_('publicar', nombre, true, 'sin cambios ' + String(p.sha).slice(0, 7));
    /* Si este proyecto tenía la tarjeta de versiones, se vuelve a contar: así se cierra sola cuando Juan ya borró. */
    if (mudVersionesLeer_()[nombre]) mudVersionesAviso_(nombre, mudVersionesGuardadas_(st.scriptId), st.scriptId);
    return { ok: true, sin_cambios: true, url: st.url, version: st.version, traido: !!st.traido };
  }

  mudContenido_(st, nombre, pr.archivos);
  var desc = (String(p.sha || '').slice(0, 7) + ' ' + String(p.mensaje || 'Mudador')).slice(0, 90);
  var ver;
  try { ver = mudApi_('post', '/projects/' + st.scriptId + '/versions', { description: desc }).versionNumber; }
  catch (errVer) {
    /* Lleno (200 de 200): Google no deja crear la versión. Se cuenta igual, para que la tarjeta llegue aunque no publique. */
    var lleno = mudVersionesGuardadas_(st.scriptId), avLleno = mudVersionesAviso_(nombre, lleno, st.scriptId);
    mudRegistrar_('publicar', nombre, false, mudTexto_(errVer));
    return { ok: false, error: mudTexto_(errVer), guardadas: lleno, avisos: avLleno ? [avLleno] : [] };
  }
  var cfg = { scriptId: st.scriptId, versionNumber: ver, manifestFileName: 'appsscript', description: desc };
  var dep;
  if (st.deploymentId) dep = mudApi_('put', '/projects/' + st.scriptId + '/deployments/' + st.deploymentId, { deploymentConfig: cfg });
  else dep = mudApi_('post', '/projects/' + st.scriptId + '/deployments', { versionNumber: ver, manifestFileName: 'appsscript', description: desc });
  st.deploymentId = dep.deploymentId || st.deploymentId;
  st.url = mudUrlDe_(dep) || st.url || ('https://script.google.com/macros/s/' + st.deploymentId + '/exec');
  st.version = ver;
  st.sha = String(p.sha || '');
  st.publicado = new Date().toISOString();
  mudGuardarEstado_(nombre, st);
  var avisos = [], guardadas = mudVersionesGuardadas_(st.scriptId), avVer = mudVersionesAviso_(nombre, guardadas, st.scriptId);
  if (avVer) avisos.push(avVer);
  if (!st.traido && st.viejo) avisos.push('Falta que Juan corra trasladoTraer en el proyecto nuevo (copia las Propiedades y da los permisos).');
  mudRegistrar_('publicar', nombre, true, (creado ? 'creado, ' : '') + 'versión ' + ver);
  return { ok: true, creado: creado, scriptId: st.scriptId, editar: 'https://script.google.com/d/' + st.scriptId + '/edit',
    url: st.url, version: ver, guardadas: guardadas, traido: !!st.traido, avisos: avisos };
}

/* Lo que comparten publicar y subir: validar, crear el proyecto si falta (guardado enseguida) y recordar de dónde se traen
   las Propiedades. Devuelve { error } o { nombre, archivos, st, creado }. */
function mudProyecto_(p) {
  var nombre = String(p.proyecto || '');
  if (!MUD_PROYECTO_RE_.test(nombre)) return { error: 'proyecto' };
  var archivos = mudArchivosValidos_(p.archivos);
  if (!archivos) return { error: 'archivos (falta appsscript o hay un tipo raro)' };
  var st = mudEstado_(nombre) || {};
  var creado = false;
  if (!st.scriptId) {
    if (!p.crear) return { error: 'no_existe (manda crear: true la primera vez)' };
    var nuevo = mudApi_('post', '/projects', { title: String(p.titulo || nombre).slice(0, 80) });
    st = { scriptId: nuevo.scriptId, creado: new Date().toISOString() };
    creado = true;
    mudGuardarEstado_(nombre, st);   // guardado enseguida: si algo falla después, el siguiente intento no crea otro
  }
  st.viejo = p.viejo ? String(p.viejo) : (st.viejo || '');
  st.copiar = p.copiar || st.copiar || 'todas';
  st.excluir = p.excluir || st.excluir || [];
  st.al_traer = p.al_traer || st.al_traer || [];
  return { nombre: nombre, archivos: archivos, st: st, creado: creado };
}

/* Sube el contenido. Mientras las Propiedades no se hayan traído, agrega traslado_traer con una llave nueva de un solo uso. */
function mudContenido_(st, nombre, archivos) {
  var subir = archivos.slice();
  if (!st.traido && st.viejo) {
    var k = mudLlaveNueva_();
    st.kHash = mudHash_(k);
    st.kVence = Date.now() + MUD_TRAER_HORAS_ * 3600000;
    st.kFallos = 0;
    subir.push({ name: 'traslado_traer', type: 'SERVER_JS', source: mudArchivoTraer_(nombre, k, st.al_traer) });
  }
  mudApi_('put', '/projects/' + st.scriptId + '/content', { files: subir });
}

/* ── subir: el Código vivo (biblioteca en modo desarrollo). Solo PUT /content: nunca /versions ni /deployments, así nunca
   gasta una de las 200 versiones. No hay foto fija: volver atrás = subir lo anterior desde git (st.sha_anterior dice cuál).
   Decisión 165 (Publicar sin versiones). ── */
function mudSubir_(p) {
  var pr = mudProyecto_(p);
  if (pr.error) return { ok: false, error: pr.error };
  var nombre = pr.nombre, st = pr.st, creado = pr.creado;
  if (st.deploymentId) return { ok: false, error: 'tiene_app_web (este proyecto se publica con publicar)' };
  st.biblioteca = true;
  if (!creado && st.sha && st.sha === p.sha && (st.traido || !st.viejo) && !p.forzar) {
    mudGuardarEstado_(nombre, st);
    mudRegistrar_('subir', nombre, true, 'sin cambios ' + String(p.sha).slice(0, 7));
    return { ok: true, sin_cambios: true, subido: st.subido || '', scriptId: st.scriptId, traido: !!st.traido };
  }
  mudContenido_(st, nombre, pr.archivos);
  if (st.sha && st.sha !== p.sha) st.sha_anterior = st.sha;
  st.sha = String(p.sha || '');
  st.subido = new Date().toISOString();
  mudGuardarEstado_(nombre, st);
  var avisos = [];
  if (!st.traido && st.viejo) avisos.push('Falta que Juan corra trasladoTraer en el proyecto nuevo (copia las Propiedades y da los permisos).');
  mudRegistrar_('subir', nombre, true, (creado ? 'creado, ' : '') + 'subido ' + String(p.sha || '').slice(0, 7) + ' (sin versión)');
  return { ok: true, creado: creado, subido: st.subido, scriptId: st.scriptId, editar: 'https://script.google.com/d/' + st.scriptId + '/edit',
    traido: !!st.traido, avisos: avisos };
}

function mudArchivosValidos_(lista) {
  if (!lista || !lista.length) return null;
  var tipos = { SERVER_JS: 1, HTML: 1, JSON: 1 }, manifiesto = false, out = [];
  for (var i = 0; i < lista.length; i++) {
    var a = lista[i] || {};
    if (!tipos[a.type] || typeof a.name !== 'string' || !a.name || typeof a.source !== 'string') return null;
    if (a.type === 'JSON' && a.name !== 'appsscript') return null;
    if (a.name === 'traslado_traer') continue;   // ese nombre es del Mudador
    if (a.name === 'appsscript') manifiesto = true;
    out.push({ name: a.name, type: a.type, source: a.source });
  }
  return manifiesto ? out : null;
}

function mudUrlDe_(dep) {
  var eps = (dep && dep.entryPoints) || [];
  for (var i = 0; i < eps.length; i++) if (eps[i].webApp && eps[i].webApp.url) return eps[i].webApp.url;
  return '';
}

/* ── traer: el proyecto nuevo pide las Propiedades del viejo con su llave de un solo uso ── */
function mudTraer_(p) {
  var nombre = String(p.proyecto || '');
  if (!MUD_PROYECTO_RE_.test(nombre)) return { ok: false, error: 'proyecto' };
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var st = mudEstado_(nombre);
    if (!st || !st.kHash) return { ok: false, error: 'sin_llave (ya se trajeron o no hay proyecto)' };
    if (Date.now() > st.kVence) { st.kHash = ''; mudGuardarEstado_(nombre, st); return { ok: false, error: 'llave_vencida (vuelve a publicar)' }; }
    if (!mudIgual_(mudHash_(String(p.llave || '')), st.kHash)) {
      st.kFallos = (st.kFallos || 0) + 1;
      if (st.kFallos >= MUD_TRAER_INTENTOS_) st.kHash = '';
      mudGuardarEstado_(nombre, st);
      Utilities.sleep(800);
      return { ok: false, error: 'llave' };
    }
    var r = mudPedirAlViejo_(st.viejo);
    if (!r.ok) { mudRegistrar_('traer', nombre, false, r.error); return r; }
    var props = mudFiltrar_(r.propiedades || {}, st.copiar, st.excluir);
    st.kHash = ''; st.traido = new Date().toISOString(); st.sha = '';   // sha vacío: la próxima publicación quita traslado_traer
    mudGuardarEstado_(nombre, st);
    mudRegistrar_('traer', nombre, true, Object.keys(props).length + ' propiedades');
    return { ok: true, propiedades: props, al_traer: st.al_traer || [] };
  } finally { lock.releaseLock(); }
}

function mudPedirAlViejo_(url) {
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(String(url || ''))) return { ok: false, error: 'viejo (URL rara)' };
  var tok = ScriptApp.getIdentityToken();
  if (!tok) return { ok: false, error: 'sin_identidad (el manifiesto necesita openid y userinfo.email)' };
  var res = UrlFetchApp.fetch(url, { method: 'post', contentType: 'text/plain', muteHttpExceptions: true, followRedirects: true,
    payload: JSON.stringify({ traslado: 'entregar', id_token: tok }) });
  var j = null;
  try { j = JSON.parse(res.getContentText()); } catch (e) {}
  if (!j) return { ok: false, error: 'viejo respondió ' + res.getResponseCode() + ' sin JSON (¿ya tiene traslado.js publicado?)' };
  if (!j.ok) return { ok: false, error: 'viejo: ' + String(j.error || 'no') };
  return { ok: true, propiedades: j.propiedades || {} };
}

/* copiar: 'todas' o lista de nombres (un * al final = prefijo). excluir: igual, se aplica después. */
function mudFiltrar_(props, copiar, excluir) {
  var calza = function (lista, k) {
    for (var i = 0; i < lista.length; i++) {
      var x = String(lista[i]);
      if (x.slice(-1) === '*' ? k.indexOf(x.slice(0, -1)) === 0 : k === x) return true;
    }
    return false;
  };
  var out = {};
  Object.keys(props).forEach(function (k) {
    if (copiar !== 'todas' && !calza(copiar || [], k)) return;
    if (calza(excluir || [], k)) return;
    out[k] = String(props[k]);
  });
  return out;
}

/* El archivo que se agrega al proyecto nuevo. Juan corre trasladoTraer: pide los permisos de TODO el proyecto (una vez),
   copia las Propiedades que faltan (nunca pisa una que ya está) y corre lo de instalar (activadores). */
function mudArchivoTraer_(nombre, k, alTraer) {
  var url = PropertiesService.getScriptProperties().getProperty('MUDADOR_URL') || '';
  return [
    '/* Lo puso el Mudador (alma@). Corre trasladoTraer una vez: copia las Propiedades del script viejo y da los permisos.',
    '   Se borra solo en la próxima publicación. La llave de abajo sirve una sola vez y vence en ' + MUD_TRAER_HORAS_ + ' h. */',
    'var TRASLADO_TRAER_ = ' + JSON.stringify({ url: url, proyecto: nombre, llave: k, al_traer: alTraer || [] }) + ';',
    'function trasladoTraer() {',
    '  var c = TRASLADO_TRAER_, o = { method: "post", contentType: "text/plain", muteHttpExceptions: true, followRedirects: true,',
    '    payload: JSON.stringify({ accion: "traer", proyecto: c.proyecto, llave: c.llave }) };',
    '  var res = typeof uf_ === "function" ? uf_(c.url, o, "traslado") : UrlFetchApp.fetch(c.url, o);',
    '  var j = {}; try { j = JSON.parse(res.getContentText()); } catch (e) {}',
    '  if (!j.ok) throw new Error("No se pudo traer: " + (j.error || res.getResponseCode()));',
    '  var sp = PropertiesService.getScriptProperties(), ya = sp.getProperties(), nuevas = {}, nombres = [];',
    '  Object.keys(j.propiedades || {}).forEach(function (n) { if (ya[n] == null || ya[n] === "") { nuevas[n] = j.propiedades[n]; nombres.push(n); } });',
    '  if (nombres.length) sp.setProperties(nuevas, false);',
    '  console.log("Propiedades copiadas: " + nombres.length + (nombres.length ? " (" + nombres.join(", ") + ")" : "") +',
    '    ". Ya estaban: " + (Object.keys(j.propiedades || {}).length - nombres.length));',
    '  (j.al_traer || []).forEach(function (f) {',
    '    try { if (typeof globalThis[f] === "function") { globalThis[f](); console.log("Corrió " + f); } }',
    '    catch (e) { console.log("Falló " + f + ": " + e.message); }',
    '  });',
    '  console.log("Listo. Avísale a Claude.");',
    '}',
    ''
  ].join('\n');
}

/* ── El Mudador se actualiza a sí mismo (sin que Juan vuelva a pegar) ── */
function mudActualizarse_(p) {
  var archivos = mudArchivosValidos_(p.archivos);
  if (!archivos) return { ok: false, error: 'archivos' };
  var yo = ScriptApp.getScriptId();
  var sp = PropertiesService.getScriptProperties();
  mudApi_('put', '/projects/' + yo + '/content', { files: archivos });
  var desc = (String(p.sha || '').slice(0, 7) + ' Mudador').slice(0, 90);
  var ver = mudApi_('post', '/projects/' + yo + '/versions', { description: desc }).versionNumber;
  var dep = sp.getProperty('MUDADOR_DEPLOY');
  mudApi_('put', '/projects/' + yo + '/deployments/' + dep,
    { deploymentConfig: { scriptId: yo, versionNumber: ver, manifestFileName: 'appsscript', description: desc } });
  mudRegistrar_('actualizar_mudador', '', true, 'versión ' + ver);
  return { ok: true, version: ver };
}

function mudPublicarseASiMismo_() {
  var yo = ScriptApp.getScriptId(), sp = PropertiesService.getScriptProperties();
  var ver = mudApi_('post', '/projects/' + yo + '/versions', { description: 'Mudador' }).versionNumber;
  var dep = mudApi_('post', '/projects/' + yo + '/deployments', { versionNumber: ver, manifestFileName: 'appsscript', description: 'Mudador' });
  var url = mudUrlDe_(dep) || ('https://script.google.com/macros/s/' + dep.deploymentId + '/exec');
  sp.setProperties({ MUDADOR_DEPLOY: dep.deploymentId, MUDADOR_URL: url }, false);
  return url;
}

/* ── Las versiones GUARDADAS (la API de Apps Script no tiene cómo borrarlas: solo el editor, «Historial del proyecto» →
   «Eliminar en bloque»; por eso se cuentan y se avisa a tiempo). -1 si no se pudo contar (nunca frena la publicación). ── */
function mudVersionesGuardadas_(scriptId) {
  try {
    var n = 0, token = '', vueltas = 0;
    do {
      var j = mudApi_('get', '/projects/' + scriptId + '/versions?pageSize=50' + (token ? '&pageToken=' + encodeURIComponent(token) : ''));
      n += (j.versions || []).length; token = j.nextPageToken || '';
    } while (token && ++vueltas < 10);
    return n;
  } catch (e) { return -1; }
}
function mudAvisoVersiones_(nombre, guardadas, scriptId) {
  return 'Versiones: «' + nombre + '» tiene ' + guardadas + ' de 200 guardadas. Bórralas en el editor: Historial del proyecto → Eliminar en bloque (https://script.google.com/d/' + scriptId + '/edit).';
}

/* ── El aviso de versiones, en UN solo lugar (pirámide, escalón 1): lo llaman publicar (también cuando Google ya no deja
   crear la versión), sin_cambios de un proyecto que tenía tarjeta y «estado». Como todo publica por aquí (el workflow
   «Traslado» y las sesiones de Claude que llaman al Mudador directo), el aviso llega siempre. Devuelve el texto del aviso
   para el workflow (o '' si hay lugar) y deja UNA tarjeta para Juan en el Centro de mando:
     · MUD_VERSIONES guarda los proyectos con 180 o más guardadas ({ nombre: { g, id } }); -1 (no se pudo contar) no cambia nada;
     · con alguno lleno, crea o actualiza la tarjeta «Borrar versiones viejas de Apps Script» (siempre la misma: por su id);
     · cuando ya no queda ninguno, la cierra sola;
     · solo llama al robot si la tarjeta cambió (MUD_TARJETA.firma); si el robot falla, lo reintenta la próxima vez.
   Nunca frena una publicación. ── */
function mudVersionesAviso_(nombre, guardadas, scriptId) {
  if (guardadas < 0) return '';
  var lista = mudVersionesLeer_(), lleno = guardadas >= MUD_AVISO_VERSIONES_;
  if (lleno) lista[nombre] = { g: guardadas, id: scriptId }; else delete lista[nombre];
  try { PropertiesService.getScriptProperties().setProperty('MUD_VERSIONES', JSON.stringify(lista)); } catch (e) {}
  try { mudTarjetaVersiones_(lista); } catch (e) { mudRegistrar_('tarjeta_versiones', nombre, false, mudTexto_(e)); }
  return lleno ? mudAvisoVersiones_(nombre, guardadas, scriptId) : '';
}
function mudVersionesLeer_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('MUD_VERSIONES') || '{}') || {}; } catch (e) { return {}; }
}
/* Lo que dice la tarjeta: qué proyecto, cuántas guardadas, el enlace directo al editor y los 3 pasos. */
function mudTarjetaTexto_(lista) {
  var nombres = Object.keys(lista).sort(), trabado = nombres.some(function (n) { return lista[n].g >= 200; });
  var cuales = nombres.map(function (n) { return '«' + n + '» ' + lista[n].g + ' de 200'; }).join(', ');
  var pasos = '1) Abre el editor (enlace). 2) Historial del proyecto (el reloj de la izquierda). 3) Eliminar versiones en bloque: deja las últimas ' + MUD_DEJAR_VERSIONES_ + '.';
  var primero = nombres[0] ? 'https://script.google.com/d/' + lista[nombres[0]].id + '/edit' : '';
  return {
    /* Tarjeta inteligente «desbloquear» (registro.js, 15-dic-2026): sus pasos, dónde se hacen y qué pasa si no; sin un «Sí» suelto. */
    pasos: ['Abre el editor de Apps Script' + (nombres.length > 1 ? ' (uno por proyecto, en «dónde»)' : ''), 'Toca Historial del proyecto (el reloj de la izquierda)', 'Eliminar versiones en bloque: deja las últimas ' + MUD_DEJAR_VERSIONES_],
    url: primero, si_no: trabado ? 'La publicación del Hub sigue trabada' : 'Al llegar a 200 la publicación del Hub se traba',
    que_falta: ('Versiones de Apps Script: ' + cuales + (trabado ? ' (la publicación está trabada)' : '') + '. ' + pasos).slice(0, 300),
    donde: nombres.map(function (n) { return 'https://script.google.com/d/' + lista[n].id + '/edit'; }),
    nota: ('Google guarda hasta 200 versiones por proyecto y su API no deja borrarlas: se hace en el editor (1 minuto). ' + pasos +
      ' Esta tarjeta la deja el Mudador al publicar y se cierra sola cuando hay lugar.').slice(0, 600)
  };
}
function mudTarjetaVersiones_(lista) {
  var sp = PropertiesService.getScriptProperties(), t = {};
  try { t = JSON.parse(sp.getProperty('MUD_TARJETA') || '{}') || {}; } catch (e) {}
  var hay = Object.keys(lista).length > 0;
  if (!hay && !t.abierta) return;   // nada lleno y nada abierto: no hay que llamar a nadie
  var tx = mudTarjetaTexto_(lista), firma = hay ? tx.que_falta : 'cerrada';
  if (t.firma === firma) return;    // ya está así
  var b = hay
    ? { action: 'proyecto_upsert', nombre: MUD_TARJETA_NOMBRE_, area: MUD_TARJETA_AREA_, esfera: 'Propósito', estado: 'bloqueado', quien_espera: 'Juan',
        que_falta: tx.que_falta, pasos: tx.pasos, url: tx.url, si_no: tx.si_no, donde: tx.donde, donde_reemplazar: true, nota: tx.nota }
    : { action: 'proyecto_upsert', nombre: MUD_TARJETA_NOMBRE_, area: MUD_TARJETA_AREA_, estado: 'cerrado', quien_espera: '', que_falta: '',
        nota: 'Ya hay lugar para versiones nuevas: la tarjeta se cerró sola.' };
  if (t.id) b.id = t.id;
  var r = mudRobot_(b);
  if (!r || !r.ok) { mudRegistrar_('tarjeta_versiones', '', false, (r && r.error) || 'el robot no respondió'); return; }
  sp.setProperty('MUD_TARJETA', JSON.stringify({ id: r.id || t.id || '', firma: firma, abierta: hay }));
  mudRegistrar_('tarjeta_versiones', '', true, hay ? 'al día' : 'cerrada');
}
/* El robot del Hub (dsBot): POST text/plain, como el de las sesiones. Sin dirección o llave guardadas, no hace nada. */
function mudRobot_(cuerpo) {
  var c = {};
  try { c = JSON.parse(PropertiesService.getScriptProperties().getProperty('MUD_ROBOT') || '{}') || {}; } catch (e) {}
  if (!c.url || !c.token) return { ok: false, error: 'sin robot (accion guardar_robot)' };
  var res = UrlFetchApp.fetch(c.url, { method: 'post', contentType: 'text/plain', muteHttpExceptions: true, followRedirects: true,
    payload: JSON.stringify(Object.assign({ dsBot: 1, token: c.token }, cuerpo)) });
  try { return JSON.parse(res.getContentText()); } catch (e) { return { ok: false, error: 'robot respondió ' + res.getResponseCode() + ' sin JSON' }; }
}
function mudGuardarRobot_(p) {
  var url = String(p.url || ''), token = String(p.token || '');
  if (!MUD_ROBOT_RE_.test(url) || token.length < 8) return { ok: false, error: 'url o token' };
  PropertiesService.getScriptProperties().setProperty('MUD_ROBOT', JSON.stringify({ url: url, token: token }));
  mudRegistrar_('guardar_robot', '', true, '');
  return { ok: true };
}

/* ── Estado y registro (sin llaves: el hash de la de un solo uso nunca sale) ── */
function mudEstado_(nombre) {
  var t = PropertiesService.getScriptProperties().getProperty('MUD_P_' + nombre);
  return t ? JSON.parse(t) : null;
}
function mudGuardarEstado_(nombre, st) { PropertiesService.getScriptProperties().setProperty('MUD_P_' + nombre, JSON.stringify(st)); }

function mudEstadoTodo_() {
  var todo = PropertiesService.getScriptProperties().getProperties(), proyectos = {};
  Object.keys(todo).forEach(function (k) {
    if (k.indexOf('MUD_P_') !== 0) return;
    var s = JSON.parse(todo[k]);
    proyectos[k.slice(6)] = { scriptId: s.scriptId, url: s.url, version: s.version, sha: s.sha, publicado: s.publicado,
      biblioteca: !!s.biblioteca, subido: s.subido || '', sha_anterior: s.sha_anterior || '',
      traido: s.traido || false, esperando_traer: !!s.kHash, editar: 'https://script.google.com/d/' + s.scriptId + '/edit', guardadas: mudVersionesGuardadas_(s.scriptId) };
    mudVersionesAviso_(k.slice(6), proyectos[k.slice(6)].guardadas, s.scriptId);   // «estado» también deja la tarjeta al día
  });
  var reg = [];
  try { reg = JSON.parse(todo.MUD_REGISTRO || '[]'); } catch (e) {}
  return { ok: true, cuenta: Session.getEffectiveUser().getEmail(), proyectos: proyectos, registro: reg };
}

function mudRegistrar_(accion, proyecto, ok, nota) {
  try {
    var sp = PropertiesService.getScriptProperties(), reg = [];
    try { reg = JSON.parse(sp.getProperty('MUD_REGISTRO') || '[]'); } catch (e) {}
    reg.push({ t: new Date().toISOString(), accion: accion, proyecto: proyecto, ok: ok, nota: String(nota || '').slice(0, 200) });
    sp.setProperty('MUD_REGISTRO', JSON.stringify(reg.slice(-MUD_REGISTRO_MAX_)));
    console.log([accion, proyecto, ok ? 'ok' : 'falló', nota].join(' · '));
  } catch (e) {}
}

/* ── Apps Script API con el token de alma@ ── */
function mudApi_(metodo, ruta, cuerpo) {
  var o = { method: metodo, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } };
  if (cuerpo !== undefined) { o.contentType = 'application/json'; o.payload = JSON.stringify(cuerpo); }
  var res = UrlFetchApp.fetch(MUD_API_ + ruta, o), code = res.getResponseCode(), j = {};
  try { j = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
  if (code >= 200 && code < 300) return j;
  var msg = (j.error && j.error.message) || ('HTTP ' + code);
  if (code === 403 && /Apps Script API|has not been used|disabled/i.test(msg))
    msg = 'Activa la API de Apps Script de alma@ en script.google.com/home/usersettings (' + msg.slice(0, 120) + ')';
  throw new Error('API ' + metodo.toUpperCase() + ' ' + ruta.replace(/\/projects\/[^/]+/, '/projects/…') + ': ' + msg);
}

/* ── Utilidades ── */
function mudLlaveNueva_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); }
function mudHash_(t) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(t), Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function mudIgual_(a, b) {
  a = String(a || ''); b = String(b || '');
  if (!a || a.length !== b.length) return false;
  var d = 0;
  for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function mudLlaveOk_(llave) {
  var guardada = PropertiesService.getScriptProperties().getProperty('MUDADOR_LLAVE');
  return !!guardada && mudIgual_(mudHash_(String(llave || '')), mudHash_(guardada));
}
function mudTexto_(err) {
  return String((err && err.message) || err).replace(/Bearer\s+\S+/g, 'Bearer …').slice(0, 300);
}
function mudSalida_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

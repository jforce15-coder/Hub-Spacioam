/* ═══ RESPALDO DE LAS NOTAS DE VOZ (Juan, 26-nov-2026: «A») ════════════════════════════════════════════════════════════
   «ElevenLabs primero (como hoy) y, solo cuando no se puede (sin créditos u otro fallo de todas las vías en vivo), el
   "Ver video" de GitHub como respaldo.» Pasó el 26-nov: el Hub no tenía llave de Gemini ni de OpenAI, ElevenLabs Scribe
   respondía 401 (sin créditos) y la nota de un huésped quedó «no se pudo transcribir».

   Cómo funciona:
   1. LLEGA: una nota de voz de WhatsApp que ninguna vía en vivo pudo transcribir (transcribirDiag_, Código.js) y que quedó
      guardada en la carpeta de WhatsApp (WA_CARPETA) no entra todavía: waEntrante_ llama nrLanzar_, que la anota en
      ALMA_NOTAS_VOZ (el mensaje de Meta tal cual, el nombre y el archivo) y lanza el workflow «Ver video» con tipo «nota»
      (vvLanzar_, vervideo.js). Si no se pudo lanzar, la nota entra como siempre («no se pudo transcribir»).
   2. EL WORKFLOW pide el audio por trozos (vvTrozo_: solo un audio de la carpeta de WhatsApp con una nota esperando), lo
      transcribe con faster-whisper (gratis, en GitHub) y devuelve el texto (verVideo «nota», con la llave compartida).
      Nunca lo imprime ni deja artefactos: el repo es público.
   3. ENTRA UNA VEZ (nrCerrar_, la única puerta, con candado): el mismo waEntrante_ la recibe como si se hubiera transcrito
      al instante («[nota de voz] …»), así el clasificador, el caso y la respuesta de Alma funcionan igual. Si el flujo
      falla o en 10 min no hay texto (nrRevisar_, en la pasada de cada minuto), entra con el texto de siempre para que
      nadie quede sin respuesta. Lo que llega después ya no entra: queda en la hoja (estado «tarde»).
   4. ROBOT: stt_respaldo manda notas guardadas por el respaldo SIN entrarlas a ninguna conversación ni responder a nadie
      (listar:true las lista; archivo:<id> elige una); stt_respaldo_estado lee el texto que volvió (solo al robot).
   La propiedad NOTA_RESPALDO = 0 lo apaga (la nota entra como antes). */

var NR_CAB_ = ['id', 'creado', 'modo', 'archivo', 'mid', 'msg', 'nombre', 'estado', 'por', 'texto', 'idioma', 'duracion', 'error', 'cerrado', 'lanzado'];
var NR_PLAZO_MS_ = 10 * 60000;        // la nota de un WhatsApp espera el respaldo a lo mucho 10 min
var NR_ROBOT_MS_ = 30 * 60000;        // la del robot (no hay nadie esperando respuesta)
var NR_PEND_ = 'NOTA_RESPALDO_PEND';  // hay notas esperando: la pasada de cada minuto mira la hoja solo si existe

function nrHoja_() {
  var sh = hojaCrear_('ALMA_NOTAS_VOZ', NR_CAB_);
  if (sh.getLastColumn() < NR_CAB_.length) sh.getRange(1, 1, 1, NR_CAB_.length).setValues([NR_CAB_]);
  return sh;
}
/* Las últimas 200 notas (las más nuevas al final). */
function nrFilas_() {
  var sh = nrHoja_(), n = sh.getLastRow(); if (n < 2) return [];
  var desde = Math.max(2, n - 199);
  return sh.getRange(desde, 1, n - desde + 1, NR_CAB_.length).getValues().map(function (v, i) {
    var o = { fila: desde + i }; NR_CAB_.forEach(function (k, j) { o[k] = v[j] instanceof Date ? v[j].toISOString() : String(v[j] == null ? '' : v[j]); }); return o;
  });
}
function nrBuscar_(id) { return nrFilas_().filter(function (x) { return x.id === String(id || ''); })[0] || null; }
/* Guarda los cambios en la fila de esa nota (se busca por id: otra nota pudo entrar entre medio). */
function nrGuardar_(x, cambios) {
  Object.keys(cambios).forEach(function (k) { x[k] = cambios[k]; });
  var y = nrBuscar_(x.id); if (!y) return;
  nrHoja_().getRange(y.fila, 1, 1, NR_CAB_.length).setValues(celdaSegura_([NR_CAB_.map(function (k) { return celdaTexto_(String(x[k] == null ? '' : x[k])); })]));
}
/* Anota la nota y lanza el workflow. Devuelve la nota, o null si GitHub no lo lanzó. */
function nrNueva_(d) {
  var ahora = Date.now(), x = { id: 'nv' + ahora + Math.floor(Math.random() * 90 + 10), creado: new Date(ahora).toISOString(), estado: 'esperando' };
  Object.keys(d).forEach(function (k) { x[k] = d[k]; });
  nrHoja_().appendRow(NR_CAB_.map(function (k) { return celdaTexto_(String(x[k] == null ? '' : x[k])); }));
  var r = vvLanzar_({ id: x.id, drive: x.archivo, tipo: 'nota' });
  if (r.code !== 204) {
    nrGuardar_(x, { estado: 'error', lanzado: String(r.code), error: 'GitHub no lanzó el workflow (' + r.code + ')', cerrado: new Date().toISOString() });
    return null;
  }
  nrGuardar_(x, { lanzado: '204' });
  PropertiesService.getScriptProperties().setProperty(NR_PEND_, String(Date.now()));
  return x;
}

/* ── 1. Desde el webhook (waEntrante_): true = la nota espera el respaldo y no entra todavía ── */
function nrLanzar_(m, nombre, archivo) {
  try {
    if (!archivo || !m || !m.id || String(PropertiesService.getScriptProperties().getProperty('NOTA_RESPALDO') || '') === '0') return false;
    return !!nrNueva_({ modo: 'whatsapp', archivo: archivo, mid: s_(m.id), msg: JSON.stringify(m), nombre: nombre || '' });
  } catch (e) { console.error('nrLanzar_: ' + e); return false; }
}

/* ── 2. Lo que vvTrozo_ necesita saber: ¿ese archivo es una nota que espera?, ¿es un audio de la carpeta de WhatsApp? ── */
function nrEsperando_(archivo) {
  archivo = String(archivo || ''); if (!archivo) return false;
  return nrFilas_().some(function (x) { return x.archivo === archivo && x.estado === 'esperando'; });
}
function nrEnCarpetaWa_(f) {
  var cid = PropertiesService.getScriptProperties().getProperty('WA_CARPETA'); if (!cid || !f) return false;
  if (!/^audio\//.test(String(f.getMimeType()))) return false;
  var ps = f.getParents(); while (ps.hasNext()) { if (ps.next().getId() === cid) return true; }
  return false;
}
/* Las notas de voz guardadas en la carpeta de WhatsApp, la más nueva primero (también para stt_probar). */
function waNotasGuardadas_() {
  var cid = PropertiesService.getScriptProperties().getProperty('WA_CARPETA'); if (!cid) return null;
  var it = DriveApp.getFolderById(cid).getFiles(), audios = [];
  while (it.hasNext()) { var f = it.next(); if (/^audio\//.test(String(f.getMimeType()))) audios.push(f); }
  audios.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); });
  return audios;
}

/* ── 3. Lo que vuelve del workflow (vvApi_: verVideo «nota», ya con la llave revisada) ── */
function nrListo_(b) {
  var id = String(b.id || ''); if (!/^nv\d{6,20}$/.test(id)) return { ok: false, error: 'id' };
  var texto = b.error ? '' : String(b.texto || '').replace(/\s+/g, ' ').trim().slice(0, 3000);
  return nrCerrar_(id, { texto: texto, idioma: String(b.idioma || '').slice(0, 8), duracion: b.duracion != null ? String(Math.round(Number(b.duracion) || 0)) : '',
    error: b.error ? String(b.error).replace(/\s+/g, ' ').slice(0, 300) : texto ? '' : 'sin voz', por: texto ? 'respaldo' : 'fallo' });
}
/* La única puerta: cierra la nota una sola vez (el resultado dos veces, o el resultado y el plazo a la vez, entran una). */
function nrCerrar_(id, r) {
  var hecho = conCandado_(function () {
    var x = nrBuscar_(id); if (!x) return { ok: false, error: 'no conozco esa nota' };
    var ahora = new Date().toISOString(), robot = x.modo === 'robot';
    if (x.estado !== 'esperando') {
      /* Llegó después del plazo: la nota ya entró con el texto de siempre y no entra otra vez. */
      if (!robot && x.estado === 'entrada' && x.por === 'plazo' && r.texto) nrGuardar_(x, { estado: 'tarde', texto: r.texto, idioma: r.idioma, duracion: r.duracion });
      return { ok: true, ya: true };
    }
    if (robot) {
      nrGuardar_(x, r.por === 'plazo' ? { estado: 'vencida', por: 'plazo', cerrado: ahora }
        : { estado: r.texto ? 'listo' : 'error', por: r.por, texto: r.texto, idioma: r.idioma, duracion: r.duracion, error: r.error, cerrado: ahora });
      return { ok: true, robot: true };
    }
    nrGuardar_(x, { estado: 'entrando', por: r.por, idioma: r.idioma || '', duracion: r.duracion || '', error: r.error || '', cerrado: ahora });
    return { ok: true, entrar: x };
  }, { usuario: true, espera: 15000, ocupado: { ok: false, error: 'ocupado' } });
  if (!hecho.entrar) return hecho;
  var x = hecho.entrar, m = null;
  try { m = JSON.parse(x.msg || 'null'); } catch (e) {}
  if (!m || !m.id) { nrGuardar_(x, { estado: 'error', error: 'sin el mensaje de WhatsApp' }); return { ok: false, error: 'sin el mensaje de WhatsApp' }; }
  try { waEntrante_(m, x.nombre, { nota: { texto: r.texto || '' } }); }
  catch (e) { console.error('nrCerrar_: ' + e); nrGuardar_(x, { estado: 'error', error: String(e).slice(0, 200) }); return { ok: false, error: 'no pude entrar la nota' }; }
  nrGuardar_(x, { estado: 'entrada' });
  return { ok: true, entro: true, por: r.por };
}

/* ── 4. El plazo (procesarCola, cada minuto): sin la marca, solo lee una propiedad ── */
function nrRevisar_() {
  var p = PropertiesService.getScriptProperties(), marca = p.getProperty(NR_PEND_); if (!marca) return;
  var ahora = Date.now(), quedan = 0;
  nrFilas_().forEach(function (x) {
    if (x.estado !== 'esperando') return;
    if (ahora - Date.parse(x.creado) < (x.modo === 'robot' ? NR_ROBOT_MS_ : NR_PLAZO_MS_)) { quedan++; return; }
    var r = null; try { r = nrCerrar_(x.id, { por: 'plazo', texto: '', error: 'sin texto en el plazo' }); } catch (e) { console.error('nrRevisar_: ' + e); }
    if (!r || r.error === 'ocupado') quedan++;   // la siguiente pasada lo intenta otra vez
  });
  if (!quedan && p.getProperty(NR_PEND_) === marca) p.deleteProperty(NR_PEND_);
}

/* ── 5. Robot (dsBot): stt_respaldo y stt_respaldo_estado. Nada entra a una conversación ni sale a nadie. ── */
function nrRobot_(b) {
  if (b.action === 'stt_respaldo_estado') {
    var ver = function (x) {
      var o = { id: x.id, modo: x.modo, creado: x.creado, estado: x.estado, por: x.por, idioma: x.idioma, duracion_s: x.duracion, error: x.error, cerrado: x.cerrado };
      if (x.modo === 'robot' || x.estado === 'tarde') o.texto = x.texto;   // lo de un WhatsApp que entró ya está en su conversación
      return o;
    };
    if (b.id) { var x = nrBuscar_(b.id); return x ? { ok: true, nota: ver(x) } : { ok: false, error: 'no conozco esa nota' }; }
    return { ok: true, notas: nrFilas_().slice(-Math.max(1, Math.min(20, Number(b.n) || 5))).reverse().map(ver) };
  }
  var audios = waNotasGuardadas_(); if (!audios) return { ok: false, error: 'sin WA_CARPETA' };
  var dato = function (f) { return { archivo: f.getId(), nombre: f.getName(), creada: f.getDateCreated().toISOString(), kb: Math.round(f.getSize() / 1024) }; };
  if (b.listar) return { ok: true, total: audios.length, notas: audios.slice(0, 10).map(dato) };
  var elegidas = b.archivo ? audios.filter(function (f) { return f.getId() === String(b.archivo); }) : audios.slice(0, Math.max(1, Math.min(3, Number(b.n) || 1)));
  if (!elegidas.length) return { ok: false, error: b.archivo ? 'ese archivo no es una nota de voz de la carpeta de WhatsApp' : 'no hay notas de voz guardadas' };
  return { ok: true, total: audios.length, pedidos: elegidas.map(function (f) {
    var x = nrNueva_({ modo: 'robot', archivo: f.getId() }), d = dato(f);
    return x ? Object.assign(d, { id: x.id, estado: 'esperando' }) : Object.assign(d, { error: 'GitHub no lanzó el workflow' });
  }), resultado: 'En 2 a 5 minutos pide stt_respaldo_estado con el id.' };
}

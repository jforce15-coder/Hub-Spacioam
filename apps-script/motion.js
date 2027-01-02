/* ═══ ESTUDIO DE MOTION: de un guion a un video animado (Juan, 18-dic-2026) ═══════════════════════════════════════════
   «Deberíamos de armar esto para cuando tengamos que armar videos, o para cuando tengamos que desarrollar motions o
   graphics.» (video «Codex can now make animated videos with these 20 GitHub repos»). Decisión 119.

   Cómo funciona:
   1. PEDIDO: una sesión de Claude (robot «hacer_video», skill /estudio) o Alma (herramienta hacer_video, solo el
      principal y solo por escrito) manda un GUION DE VIDEO en JSON: escenas (titulo, arte, lista, roca, 3d, logo), textos,
      voz, estilo y formato (9:16, 16:9, 1:1). motionValidar_ lo revisa y motionCosto_ estima lo que cuesta; con los
      topes (por video y por día) se anota en ALMA_MOTION, el guion se guarda PRIVADO en el Drive de alma@ («Alma · Estudio
      de motion», una carpeta por video) y el Hub lanza el workflow «Hacer video» de GitHub (repository_dispatch).
   2. EL WORKFLOW (.github/workflows/hacer-video.yml, .github/motion/) le pide al Hub el guion, la voz de cada escena (la
      voz de Alma, con la llave que solo vive aquí), el arte (motionArte_, la ÚNICA puerta del arte generativo) y una
      subida a Drive; arma la composición HyperFrames, la renderiza con Chromium + ffmpeg y sube el MP4 directo al Drive.
   3. LISTO: motionListo_ revisa que el archivo esté en la carpeta del video y lo cuenta a quien lo pidió (una sesión lo
      lee con hacer_video_estado; a Alma le llega a su conversación, nunca como notificación).
   Privado: el repo es público; ni el guion ni el video pasan por GitHub (el workflow solo recibe el id).
   Gasto: cada voz y cada imagen quedan en IA_USO («Estudio de motion · voz», «Generación · imagen · google»); el render
   es gratis (GitHub Actions en un repo público). ESTUDIO = 0 lo apaga.
   Decisión 119 (docs/decisiones/119-estudio-de-motion-hyperframes.md): HyperFrames en GitHub y una sola puerta del arte (motionArte_). */

var MO_CAB_ = ['id', 'creado', 'email', 'origen', 'titulo', 'plantilla', 'formato', 'escenas', 'estado', 'paso', 'usd', 'usd_estimado',
  'carpeta', 'guion', 'archivo', 'poster', 'duracion', 'error', 'listo', 'lanzado'];
var MO_TIPOS_ = ['titulo', 'arte', 'lista', 'roca', '3d', 'logo'];
var MO_FORMATOS_ = ['9:16', '16:9', '1:1'], MO_ESTILOS_ = ['claro', 'noche'];
var MO_PLANTILLAS_ = ['reel-apartamento', 'explica-funcion', 'titulo-logo'];
var MO_CARPETA_PROP_ = 'ESTUDIO_CARPETA', MO_CARPETA_NOMBRE_ = 'Alma · Estudio de motion';
var MO_TOPE_VIDEO_ = 1.0, MO_TOPE_DIA_ = 3.0;          // dólares; propiedades ESTUDIO_TOPE_VIDEO y ESTUDIO_TOPE_DIA
var MO_MAX_ESCENAS_ = 12, MO_MAX_SEG_ = 90, MO_VOZ_MAX_ = 1200, MO_VOZ_ESCENA_ = 300;
var MO_LETRAS_SEG_ = 14;                                // letras por segundo de la voz de Alma (para estimar la duración)
var MO_USD_ARTE_ = 0.06;                                // respaldo si no se puede leer el precio del modelo de imagen
var MO_ATASCO_MS_ = 45 * 60000;                         // un video sin noticias en 45 min se da por caído
var MO_VOZ_MODELO_ = 'eleven_multilingual_v2';
/* El arte del Estudio con el estilo de Spacio AM (dirección editorial orgánica y futurista): sin texto en la imagen,
   porque los textos los pone la animación. */
var MO_ESTILO_ARTE_ = ' Estilo: fotografía editorial cálida y serena, luz natural suave, tonos alabastro, beige, madera clara y un ' +
  'toque durazno; minimalista, orgánico y limpio. Sin texto, sin letras, sin logotipos y sin personas reconocibles.';

function moProp_(k) { try { return String(PropertiesService.getScriptProperties().getProperty(k) || '').trim(); } catch (e) { return ''; } }
function moNum_(k, def) { var v = Number(moProp_(k)); return v > 0 ? v : def; }
function moHoja_() {
  var sh = hojaCrear_('ALMA_MOTION', MO_CAB_);
  if (sh.getLastColumn() < MO_CAB_.length) sh.getRange(1, 1, 1, MO_CAB_.length).setValues([MO_CAB_]);
  return sh;
}
/* «9:16» en una celda la hoja lo vuelve hora (el primer video real quedó con formato 1899-12-30…): el formato va
   siempre como texto. */
function moCelda_(k, v) { var t = String(v == null ? '' : v); return k === 'formato' && t ? "'" + t : celdaTexto_(t); }
function moFilas_() {
  var sh = moHoja_(), n = sh.getLastRow(); if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, MO_CAB_.length).getValues().map(function (v, i) {
    var o = { fila: i + 2 }; MO_CAB_.forEach(function (k, j) { o[k] = v[j] instanceof Date ? v[j].toISOString() : String(v[j] == null ? '' : v[j]); }); return o;
  });
}
function moGuardar_(x, cambios) {
  Object.keys(cambios).forEach(function (k) { x[k] = cambios[k]; });
  moHoja_().getRange(x.fila, 1, 1, MO_CAB_.length).setValues(celdaSegura_([MO_CAB_.map(function (k) { return k === 'fila' ? '' : moCelda_(k, x[k]); })], true));
}

/* ── El guion: revisado y limpio. Devuelve { ok, guion } o { ok:false, error, ejemplo } (el ejemplo enseña la forma). ── */
var MO_EJEMPLO_ = { titulo: 'Alma te ayuda a ordenar tu teléfono', plantilla: 'explica-funcion', formato: '9:16', estilo: 'claro', voz: true, subtitulos: true,
  escenas: [{ tipo: 'titulo', texto: 'Tu teléfono, en orden', voz: '¿Mil fotos y nada en su lugar?' },
    { tipo: 'arte', texto: 'Alma las mira por ti', arte: 'Un teléfono sobre una mesa de madera clara, fotos que se acomodan solas', voz: 'Alma mira tus fotos y las acomoda.' },
    { tipo: 'lista', texto: 'Así de fácil', puntos: ['Crea los álbumes', 'Mueve cada foto', 'Tú solo dices sí'], voz: 'Crea los álbumes y mueve cada foto.' },
    { tipo: 'roca', texto: 'Pídeselo a Alma', voz: 'Pídeselo a Alma.' }] };
function moTexto_(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max); }
function motionValidar_(g) {
  if (typeof g === 'string') { try { g = JSON.parse(g); } catch (e) { return { ok: false, error: 'El guion no es JSON válido.', ejemplo: MO_EJEMPLO_ }; } }
  if (!g || typeof g !== 'object' || !Array.isArray(g.escenas)) return { ok: false, error: 'El guion necesita «escenas» (una lista).', ejemplo: MO_EJEMPLO_ };
  var titulo = moTexto_(g.titulo, 100);
  if (!titulo) return { ok: false, error: 'Falta «titulo» (para qué es el video).', ejemplo: MO_EJEMPLO_ };
  if (!g.escenas.length || g.escenas.length > MO_MAX_ESCENAS_) return { ok: false, error: 'De 1 a ' + MO_MAX_ESCENAS_ + ' escenas.' };
  var formato = g.formato || '9:16', estilo = g.estilo || 'claro', plantilla = String(g.plantilla || '');
  if (MO_FORMATOS_.indexOf(formato) < 0) return { ok: false, error: 'formato: ' + MO_FORMATOS_.join(', ') + '.' };
  if (MO_ESTILOS_.indexOf(estilo) < 0) return { ok: false, error: 'estilo: ' + MO_ESTILOS_.join(' o ') + '.' };
  if (plantilla && MO_PLANTILLAS_.indexOf(plantilla) < 0) return { ok: false, error: 'plantilla: ' + MO_PLANTILLAS_.join(', ') + ' (o vacía).' };
  var conVoz = g.voz !== false, escenas = [], letras = 0, seg = 0;
  for (var i = 0; i < g.escenas.length; i++) {
    var e = g.escenas[i] || {}, n = i + 1;
    if (MO_TIPOS_.indexOf(e.tipo) < 0) return { ok: false, error: 'Escena ' + n + ': tipo ' + MO_TIPOS_.join(', ') + '.', ejemplo: MO_EJEMPLO_ };
    var x = { tipo: e.tipo, texto: moTexto_(e.texto, 80) };
    var voz = conVoz ? moTexto_(e.voz, MO_VOZ_ESCENA_ + 1) : '';
    if (voz.length > MO_VOZ_ESCENA_) return { ok: false, error: 'Escena ' + n + ': la voz pasa de ' + MO_VOZ_ESCENA_ + ' letras; pártela en dos escenas.' };
    if (voz) x.voz = voz;
    if (e.bajada) x.bajada = moTexto_(e.bajada, 90);
    if (e.segundos != null) { var s = Number(e.segundos); if (!(s >= 0 && s <= 15)) return { ok: false, error: 'Escena ' + n + ': segundos de 0 a 15.' }; x.segundos = s; }
    if (e.tipo === 'lista') {
      var ps = (Array.isArray(e.puntos) ? e.puntos : []).map(function (p) { return moTexto_(p, 60); }).filter(Boolean).slice(0, 5);
      if (!ps.length) return { ok: false, error: 'Escena ' + n + ' (lista): necesita «puntos» (de 1 a 5).' };
      x.puntos = ps;
    }
    if (e.tipo === 'arte') {
      var dr = moTexto_(e.imagen_drive, 80), ar = moTexto_(e.arte, 600);
      if (dr && !/^[\w-]{20,}$/.test(dr)) return { ok: false, error: 'Escena ' + n + ': imagen_drive es el id de un archivo de la carpeta de desarrollo.' };
      if (!dr && !ar) return { ok: false, error: 'Escena ' + n + ' (arte): di qué se ve en «arte» (o una foto en «imagen_drive»).' };
      if (dr) x.imagen_drive = dr; else x.arte = ar;
    }
    if (!x.texto && ['titulo', 'lista'].indexOf(e.tipo) >= 0) return { ok: false, error: 'Escena ' + n + ': falta «texto».' };
    letras += voz.length;
    seg += Math.max(x.segundos || 0, 2.2, voz ? voz.length / MO_LETRAS_SEG_ + 0.7 : 0);
    escenas.push(x);
  }
  if (letras > MO_VOZ_MAX_) return { ok: false, error: 'La voz suma ' + letras + ' letras; el tope es ' + MO_VOZ_MAX_ + ' (unos 90 s).' };
  if (seg > MO_MAX_SEG_) return { ok: false, error: 'El video saldría de unos ' + Math.round(seg) + ' s; el tope es ' + MO_MAX_SEG_ + ' s.' };
  return { ok: true, guion: { titulo: titulo, plantilla: plantilla, formato: formato, estilo: estilo, voz: conVoz, subtitulos: g.subtitulos !== false, escenas: escenas },
    segundos: Math.round(seg), letras: letras };
}

/* ── Cuánto cuesta (antes de gastar): la voz por letra y el arte por imagen. El render es gratis. ── */
function moUsdLetra_() { try { return typeof vhUsdCredito_ === 'function' ? vhUsdCredito_() : 0.000165; } catch (e) { return 0.000165; } }
function moUsdArte_() {
  try { return genPrecioImagen_(genImagenModelos_(moProp_('GEN_IMAGEN_MODELO'))[0], '2K', genPreciosProp_()) || MO_USD_ARTE_; } catch (e) { return MO_USD_ARTE_; }
}
function motionCosto_(g) {
  var letras = 0, artes = 0;
  (g.escenas || []).forEach(function (e) { letras += String(e.voz || '').length; if (e.tipo === 'arte' && e.arte) artes++; });
  var voz = letras * moUsdLetra_(), arte = artes * moUsdArte_();
  return { voz: Math.round(voz * 1e4) / 1e4, arte: Math.round(arte * 1e4) / 1e4, total: Math.round((voz + arte) * 1e4) / 1e4, letras: letras, imagenes: artes };
}
function moTopes_() { return { video: moNum_('ESTUDIO_TOPE_VIDEO', MO_TOPE_VIDEO_), dia: moNum_('ESTUDIO_TOPE_DIA', MO_TOPE_DIA_) }; }
function moGastoHoy_(filas) {
  var hoy = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd');
  return (filas || moFilas_()).filter(function (x) { return x.creado && Utilities.formatDate(new Date(x.creado), CFG.TZ, 'yyyy-MM-dd') === hoy; })
    .reduce(function (s, x) { return s + Math.max(Number(x.usd) || 0, x.estado === 'listo' || x.estado === 'error' ? 0 : Number(x.usd_estimado) || 0); }, 0);
}
/* ¿Cabe un gasto más en este video? (antes de cada voz e imagen: un reintento nunca pasa el tope) */
function moCabe_(x, usd) {
  var T = moTopes_();
  if ((Number(x.usd) || 0) + usd > T.video + 1e-9) return 'pasaría el tope de US$' + T.video.toFixed(2) + ' por video';
  return '';
}

function moCarpetaRaiz_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty(MO_CARPETA_PROP_);
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var c = DriveApp.createFolder(MO_CARPETA_NOMBRE_); p.setProperty(MO_CARPETA_PROP_, c.getId()); return c;
}
function moGuion_(x) { return JSON.parse(DriveApp.getFileById(x.guion).getBlob().getDataAsString('UTF-8')); }

/* ── Pedir: revisa, estima, aplica los topes, guarda el guion privado y lanza el workflow. ── */
function motionPedir_(adm, guion, o) {
  o = o || {};
  if (moProp_('ESTUDIO') === '0') return { ok: false, error: 'El Estudio de motion está apagado (ESTUDIO = 0 en Ajustes › Llaves).' };
  var v = motionValidar_(guion);
  if (!v.ok) return v;
  var costo = motionCosto_(v.guion), T = moTopes_(), filas = moFilas_();
  if (costo.total > T.video) return { ok: false, error: 'Este video costaría unos US$' + costo.total.toFixed(2) + ' y el tope por video es US$' + T.video.toFixed(2) + ': usa menos imágenes o menos voz.', costo: costo };
  var hoy = moGastoHoy_(filas);
  if (hoy + costo.total > T.dia) return { ok: false, error: 'Hoy ya van unos US$' + hoy.toFixed(2) + ' en videos; con este pasaría el tope del día (US$' + T.dia.toFixed(2) + '). Mañana hay más.', costo: costo };
  var ahora = Date.now(), id = 'mv' + ahora + Math.floor(Math.random() * 90 + 10), g = v.guion;
  var fecha = Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM-dd HH:mm');
  var c = moCarpetaRaiz_().createFolder(fecha + ' · ' + g.titulo.replace(/[\/\\]/g, ' ').slice(0, 60));
  var gf = c.createFile('guion.json', JSON.stringify(g, null, 1), MimeType.PLAIN_TEXT);
  var x = { id: id, creado: new Date(ahora).toISOString(), email: (adm && adm.email) || '', origen: o.origen || 'alma', titulo: g.titulo, plantilla: g.plantilla,
    formato: g.formato, escenas: String(g.escenas.length), estado: 'pedido', paso: 'en cola', usd: '0', usd_estimado: String(costo.total), carpeta: c.getId(), guion: gf.getId() };
  var sh = moHoja_(); sh.appendRow(MO_CAB_.map(function (k) { return moCelda_(k, x[k]); })); x.fila = sh.getLastRow();
  if (o.sinLanzar) return { ok: true, video: motionLeer_(x), costo: costo, segundos: v.segundos, lanzado: 0 };
  var r = motionLanzar_(x);
  moGuardar_(x, { lanzado: String(r.code) });
  if (r.code !== 204) {
    moGuardar_(x, { estado: 'error', error: 'GitHub no lanzó el workflow (' + r.code + ')' });
    return { ok: false, error: 'No pude lanzar el video (GitHub respondió ' + r.code + '). Revisa la llave de GitHub en Conexiones.', video: motionLeer_(x), lanzado: r.code };
  }
  return { ok: true, video: motionLeer_(x), costo: costo, segundos: v.segundos, lanzado: r.code };
}
function motionLanzar_(x) {
  return paraAlmaGh_('POST', '/repos/' + PARA_ALMA_REPO_ + '/dispatches', { event_type: 'hacer-video', client_payload: { id: x.id } });
}

/* ── Lo que pide el workflow (doPost: body.motion), con la llave compartida de «Aviso para Alma». Solo sobre un video
   abierto y solo con lo que dice SU guion: con la llave nadie puede hacer decir a Alma otro texto ni generar otra imagen. ── */
function motionApi_(b) {
  b = b || {};
  var llave = paraAlmaAvisoLlave_(); if (!llave) return { ok: false, error: 'el Hub no tiene la llave' };
  if (!paraAlmaLlaveIgual_(String(b.llave || ''), llave)) return { ok: false, error: 'llave incorrecta' };
  var x = moFilas_().filter(function (v) { return v.id === String(b.id || ''); })[0];
  if (!x) return { ok: false, error: 'no conozco ese video' };
  if (x.estado === 'listo' || x.estado === 'error') return { ok: b.motion === 'listo', ya: true, error: b.motion === 'listo' ? '' : 'ese video ya terminó' };
  if (x.estado === 'pedido') moGuardar_(x, { estado: 'haciendo' });
  var g; try { g = moGuion_(x); } catch (e) { return { ok: false, error: 'no encuentro el guion' }; }
  var i = Number(b.escena), es = g.escenas[i];
  switch (b.motion) {
    case 'guion': moGuardar_(x, { paso: 'empezó' }); return { ok: true, guion: g };
    case 'avance': moGuardar_(x, { paso: moTexto_(b.paso, 30) }); return { ok: true };
    case 'voz': return es && es.voz ? motionVoz_(x, g, i) : { ok: false, error: 'esa escena no tiene voz' };
    case 'arte': return es && es.tipo === 'arte' && es.arte ? motionArteEscena_(x, g, i) : { ok: false, error: 'esa escena no lleva arte' };
    case 'imagen': return es && es.imagen_drive ? motionImagen_(es.imagen_drive) : { ok: false, error: 'esa escena no lleva foto' };
    case 'subir': return motionSubir_(x, b);
    case 'listo': return motionListo_(x, b);
  }
  return { ok: false, error: 'qué' };
}
/* Lo ya hecho de una escena queda en la carpeta del video: un reintento del workflow lo reusa y no paga dos veces. */
function moYa_(x, nombre) {
  try { var it = DriveApp.getFolderById(x.carpeta).getFilesByName(nombre); return it.hasNext() ? it.next() : null; } catch (e) { return null; }
}
function moSumar_(x, usd) { moGuardar_(x, { usd: String(Math.round(((Number(x.usd) || 0) + usd) * 1e6) / 1e6) }); }

/* La voz de una escena: la voz de Alma por ElevenLabs (solo texto a voz; el agente y su configuración no se tocan). */
function motionVoz_(x, g, i) {
  var nombre = 'voz-' + (i + 1) + '.mp3', ya = moYa_(x, nombre);
  if (ya) return { ok: true, mp3: Utilities.base64Encode(ya.getBlob().getBytes()), reuso: true };
  var texto = g.escenas[i].voz, usd = texto.length * moUsdLetra_(), no = moCabe_(x, usd);
  if (no) return { ok: false, error: no };
  var key = moProp_('ELEVENLABS_KEY'); if (!key) return { ok: false, error: 'falta ELEVENLABS_KEY en las Propiedades del script' };
  var voz = (typeof vozVozId_ === 'function' && vozVozId_()) || CALLE_VOZ_RESPALDO_, t0 = Date.now(), r;
  try {
    r = uf_('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(voz) + '?output_format=mp3_44100_128', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'xi-api-key': key },
      payload: JSON.stringify({ text: texto, model_id: moProp_('ESTUDIO_VOZ_MODELO') || MO_VOZ_MODELO_, voice_settings: { stability: 0.55, similarity_boost: 0.8, speed: 1.0 } }) }, 'Voz');
  } catch (e) { return { ok: false, error: 'no pude llamar a ElevenLabs (' + String(e).slice(0, 80) + ')' }; }
  var code = r.getResponseCode();
  registrarUso_({ app: 'ALMA', funcion: 'Estudio de motion · voz', detalle: x.id + ' · escena ' + (i + 1) + ' · ' + texto.length + ' letras', modelo: 'elevenlabs-tts',
    usd: code === 200 ? usd : 0, ms: Date.now() - t0, ok: code === 200, usage: {} });
  if (code !== 200) return { ok: false, error: 'ElevenLabs respondió ' + code + ': ' + String(r.getContentText() || '').slice(0, 120) };
  var blob = r.getBlob().setName(nombre);
  DriveApp.getFolderById(x.carpeta).createFile(blob);
  moSumar_(x, usd);
  return { ok: true, mp3: Utilities.base64Encode(blob.getBytes()) };
}

/* motionArte_: la ÚNICA puerta del arte generativo del Estudio (Decisión 119). Hoy pasa por la Ruta propia
   (generarImagen_, generador.js, Decisión 102); cuando exista la IA local en la nube (ComfyUI en la máquina GPU, Decisión
   085), ESTUDIO_ARTE_MOTOR = «local» la manda allá sin tocar nada más. o = { texto, formato, para } → { ok, base64, mime, usd }
   «local» = la IA local en la nube (Decisión 120 (docs/decisiones/120-ia-local-en-la-nube.md)): la misma generarImagen_ con ruta «local», que espera la imagen.
   «meta» = la misma generarImagen_ con motor «meta» (Muse Image). Decisión 254 (docs/decisiones/254-tres-rutas-de-video.md). El costo se
   calcula antes con el precio de Google, que es el más alto de los dos: los topes del Estudio no se aflojan. */
function motionArte_(o) {
  var motor = moProp_('ESTUDIO_ARTE_MOTOR') || 'generador';
  var r = generarImagen_({ texto: String(o.texto || '') + MO_ESTILO_ARTE_, aspecto: o.formato || '9:16', tamano: '2K', para: o.para || 'estudio', devolver: true, ruta: motor === 'local' ? 'local' : undefined, motor: motor === 'meta' ? 'meta' : undefined });
  if (!r.ok) return { ok: false, motor: motor, error: r.error };
  if (!r.base64) return { ok: false, motor: motor, error: 'la imagen pesa demasiado para devolverla' };
  return { ok: true, motor: motor, base64: r.base64, mime: (r.archivo && r.archivo.mime) || 'image/png', usd: Number(r.usd) || 0, archivo: r.archivo && r.archivo.id };
}
function motionArteEscena_(x, g, i) {
  var nombre = 'arte-' + (i + 1) + '.txt', ya = moYa_(x, nombre);
  if (ya) { try { var f = DriveApp.getFileById(ya.getBlob().getDataAsString().trim()); return { ok: true, base64: Utilities.base64Encode(f.getBlob().getBytes()), mime: f.getMimeType(), reuso: true }; } catch (e) {} }
  var usd = moUsdArte_(), no = moCabe_(x, usd);
  if (no) return { ok: false, error: no };
  var r = motionArte_({ texto: g.escenas[i].arte, formato: g.formato, para: 'estudio · ' + x.id });
  if (!r.ok) return r;
  moSumar_(x, r.usd || usd);
  if (r.archivo) { try { DriveApp.getFolderById(x.carpeta).createFile(nombre, r.archivo, MimeType.PLAIN_TEXT); } catch (e) {} }
  return { ok: true, base64: r.base64, mime: r.mime };
}
/* Una foto real (p. ej. del apartamento) que Juan dejó en su carpeta de desarrollo: solo de ahí (vvEnCarpetaDev_). */
function motionImagen_(id) {
  var f; try { f = DriveApp.getFileById(String(id)); } catch (e) { return { ok: false, error: 'no encuentro la foto' }; }
  if (!vvEnCarpetaDev_(f)) return { ok: false, error: 'la foto no está en la carpeta de desarrollo' };
  if (!/^image\//.test(f.getMimeType())) return { ok: false, error: 'no es una foto' };
  if (f.getSize() > 8 * 1024 * 1024) return { ok: false, error: 'la foto pesa más de 8 MB' };
  return { ok: true, base64: Utilities.base64Encode(f.getBlob().getBytes()), mime: f.getMimeType() };
}
/* La subida del MP4: el Hub abre una sesión de subida de Drive en la carpeta del video y el workflow manda el archivo
   directo (sin llaves de Google fuera del Hub; la sesión solo sirve para ese archivo y vence sola). */
function motionSubir_(x, b) {
  var bytes = Math.round(Number(b.bytes) || 0);
  if (!(bytes > 0 && bytes <= 300 * 1024 * 1024)) return { ok: false, error: 'tamaño raro (máximo 300 MB)' };
  var r = uf_('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id', {
    method: 'post', contentType: 'application/json; charset=UTF-8', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(bytes) },
    payload: JSON.stringify({ name: 'video.mp4', parents: [x.carpeta], mimeType: 'video/mp4' }) }, 'Otros');
  var h = r.getHeaders() || {}, url = h.Location || h.location || '';
  if (r.getResponseCode() !== 200 || !url) return { ok: false, error: 'Drive no abrió la subida (' + r.getResponseCode() + ')' };
  moGuardar_(x, { paso: 'subiendo' });
  return { ok: true, subida: url };
}
/* El final: con error, se anota y se cuenta; con archivo, se revisa que sea un video de SU carpeta. */
function motionListo_(x, b) {
  if (b.error) {
    var mot = moTexto_(b.error, 300);
    moGuardar_(x, { estado: 'error', error: mot, listo: new Date().toISOString() });
    motionContar_(x, 'No pude hacer el video «' + x.titulo + '»: ' + mot + '.');
    return { ok: true, error_guardado: true };
  }
  var f; try { f = DriveApp.getFileById(String(b.archivo || '')); } catch (e) { return { ok: false, error: 'no encuentro el archivo' }; }
  var suyo = false, ps = f.getParents(); while (ps.hasNext()) if (ps.next().getId() === x.carpeta) suyo = true;
  if (!suyo || !/^video\//.test(f.getMimeType())) return { ok: false, error: 'ese archivo no es el video de este pedido' };
  var c = DriveApp.getFolderById(x.carpeta), poster = '';
  try { if (b.poster) poster = c.createFile(Utilities.newBlob(Utilities.base64Decode(String(b.poster)), 'image/jpeg', 'portada.jpg')).getId(); } catch (e) { console.error('estudio portada: ' + e); }
  try { if (b.srt) c.createFile('subtitulos.srt', String(b.srt).slice(0, 60000), MimeType.PLAIN_TEXT); } catch (e) { console.error('estudio srt: ' + e); }
  moGuardar_(x, { estado: 'listo', paso: 'listo', archivo: f.getId(), poster: poster, duracion: String(Number(b.duracion) || ''), error: '', listo: new Date().toISOString() });
  motionContar_(x, 'Ya está tu video «' + x.titulo + '» (' + Math.round(Number(b.duracion) || 0) + ' s): https://drive.google.com/file/d/' + f.getId() + '/view');
  return { ok: true, id: x.id };
}
/* Quién se entera: una sesión de Claude lo lee ella misma (hacer_video_estado); si lo pidió alguien desde Alma, le llega
   a su conversación (nunca como notificación: el video no le pide nada; Decisión 116, la isla solo pide o muestra el avance). */
function motionContar_(x, texto) {
  if (String(x.origen || '') === 'claude' || !x.email) return;
  var adm = adminsOp_().filter(function (a) { return a.email === x.email; })[0]; if (!adm) return;
  var canal = String(x.origen || '').split(':')[1] || 'hub';
  try { opGuardar_(adm, 'alma', canal, texto, [{ tipo: 'video', resumen: 'Video · ' + String(x.titulo).slice(0, 60) }]); } catch (e) { console.error('motionContar_: ' + e); }
}

/* ── Leer un video: estado, avance, gasto y enlace (privado: el Drive de alma@). ── */
function motionLeer_(x) {
  var atascado = (x.estado === 'pedido' || x.estado === 'haciendo') && Date.now() - Date.parse(x.creado) > MO_ATASCO_MS_;
  var o = { id: x.id, estado: atascado ? 'atascado' : x.estado, paso: x.paso, titulo: x.titulo, plantilla: x.plantilla, formato: x.formato, escenas: Number(x.escenas) || 0,
    usd: Number(x.usd) || 0, usd_estimado: Number(x.usd_estimado) || 0, duracion: Number(x.duracion) || 0, error: x.error, creado: x.creado, listo: x.listo };
  if (x.carpeta) o.carpeta = 'https://drive.google.com/drive/folders/' + x.carpeta;
  if (x.archivo) o.enlace = 'https://drive.google.com/file/d/' + x.archivo + '/view';
  return o;
}
/* Los videos atorados del admin (los últimos 24 h) para la isla: progreso.js los muestra como «Atorado» con Reintentar.
   mov: la hora en que se dio por atorado (creado + 45 min).
   Decisión 117 (docs/decisiones/117-la-isla-solo-pide-o-muestra-el-avance.md) */
function motionAtorados_(adm, ahora) {
  ahora = Number(ahora) || Date.now();
  var mail = String((adm && adm.email) || '').toLowerCase();
  return moFilas_().filter(function (x) { return String(x.email || '').toLowerCase() === mail; }).map(function (x) {
    var o = motionLeer_(x); o.mov = (Date.parse(x.creado) || 0) + MO_ATASCO_MS_; return o;
  }).filter(function (o) { return o.estado === 'atascado' && o.mov >= ahora - 86400000; }).slice(-3);
}
function moBuscar_(id) { return moFilas_().filter(function (x) { return x.id === String(id || ''); })[0] || null; }

/* ── Robot (dsBot): las sesiones de Claude (skill /estudio) ── */
function motionRobot_(b) {
  switch (b.action) {
    case 'hacer_video': return b.otra_vez && b.id ? motionOtraVez_(b.id, !!b.sin_lanzar) : motionPedir_(agPrincipal_(), b.guion, { origen: 'claude', sinLanzar: !!b.sin_lanzar });
    case 'hacer_video_estado': { var x = b.id ? moBuscar_(b.id) : moFilas_().pop(); return x ? { ok: true, video: motionLeer_(x) } : { ok: false, error: 'no encontré ese video' }; }
    case 'hacer_videos': return { ok: true, topes: moTopes_(), hoy_usd: Math.round(moGastoHoy_() * 100) / 100,
      videos: moFilas_().slice(-Math.min(30, Number(b.n) || 10)).reverse().map(motionLeer_) };
    case 'hacer_video_costo': { var v = motionValidar_(b.guion); return v.ok ? { ok: true, costo: motionCosto_(v.guion), segundos: v.segundos, topes: moTopes_() } : v; }
  }
  return { ok: false, error: 'accion' };
}

/* Un video que falló se vuelve a hacer con el mismo id: lo ya hecho (voz, arte) está en su carpeta y no se paga
   dos veces (moYa_); el tope del video sigue contando lo ya gastado. Solo desde «error» o «atascado». */
function motionOtraVez_(id, sinLanzar) {
  var x = moBuscar_(id); if (!x) return { ok: false, error: 'no encontré ese video' };
  var leido = motionLeer_(x);
  if (leido.estado !== 'error' && leido.estado !== 'atascado') return { ok: false, error: 'solo se rehace un video que falló o se atascó' };
  var formato = x.formato; try { formato = moGuion_(x).formato || formato; } catch (e) { }
  moGuardar_(x, { estado: 'pedido', paso: 'en cola', error: '', formato: formato });
  var lanzado = sinLanzar ? 0 : motionLanzar_(x).code;
  return { ok: true, video: motionLeer_(moBuscar_(id)), lanzado: lanzado };
}

/* ── La herramienta de Alma (agente.js): hacer_video, solo el principal y solo por escrito. ── */
function motionHerr_(adm, inp, canal) {
  inp = inp || {};
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'Los videos del Estudio de motion son solo para el administrador principal.' };
  if (inp.id) { var x = moBuscar_(inp.id); return x ? { ok: true, video: motionLeer_(x) } : { ok: false, error: 'No encontré ese video.' }; }
  if (!inp.guion) {
    var ult = moFilas_().filter(function (v) { return v.email === adm.email; }).slice(-3).reverse().map(motionLeer_);
    return { ok: true, videos: ult, forma: MO_EJEMPLO_, resultado: 'Para un video nuevo, pasa el guion con esta forma (escenas: titulo, arte, lista, roca, 3d, logo).' };
  }
  var r = motionPedir_(adm, inp.guion, { origen: 'alma:' + (canal || 'hub') });
  if (!r.ok) return r;
  return { ok: true, video: r.video, costo: r.costo, resultado: 'Lo estoy haciendo (unos ' + r.segundos + ' s de video, cerca de US$' + r.costo.total.toFixed(2) +
    '). En 5 a 10 minutos te dejo el enlace aquí. Di solo eso y sigue.' };
}

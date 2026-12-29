/* ═══ MODO CREADOR DE LA CÁMARA · PASO 0 «ESCENA» (Juan, 14-dic-2026; registro pjmxnc57n8715) ═══════════════════════
   «Que yo describa la escena y aparezca el storyboard en la pantalla, como los story sketch de Disney de los 80 y 90.»
   La página (alma/creador.html) muestra el Tablero de corcho y dibuja con js/creador-lapiz.js (la única pieza que dibuja).
   Aquí solo: 1) Claude convierte las palabras de Juan en el JSON de los paneles (y de la Hoja de personaje), viendo los
   cuadros clave de Tu material; 2) se guarda la escena y esos cuadros en el Drive de alma@, privados (nunca con enlace y
   nunca en el repo, que es público). Los videos completos se quedan en el teléfono: aquí solo llegan cuadros chicos.
   Un cambio por voz («con lentes de aviador», «este hazlo con mi video de la bici») devuelve solo lo que cambia; la
   página redibuja con eso, primero el storyboard y después la hoja (CreadorLapiz.aplicarCambios).
   Video de artista (T1, 23-dic-2026): con video { formato, cancion } la misma escena es el video de una canción (creadorVideo_).
   Quién: solo el administrador principal. Acciones: creador, creadorDescribir, creadorGuardar, creadorFicha, creadorPrompts;
   robot: creador_probar.
   El proceso (Juan, 18-dic-2026): Storyboard → Movie still → Creación. La fase va en la escena (fase); el movie still de
   cada panel (personajes, escena, iluminación, escenario, efectos) se cambia por voz con creadorFicha; las notas de la
   Creación (qué pasa y la transición al siguiente) las pega la página al panel (CreadorLapiz.agregarNota) y se guardan con
   la escena. Los prompts de imagen del cuadro y del still salen solo de apps-script/storyboardestilo.js (creadorPrompts);
   aquí no se genera ninguna imagen: generar espera el sí de Juan al costo.
   La llamada a Claude va por la escalera (iaMensajes_, ia.js) y su costo queda en IA_USO como «Modo creador». */
var CREADOR_RAIZ_ = 'Modo creador';
var CREADOR_MAX_CUADROS_ = 48;            // 8 materiales x 6 cuadros
var CREADOR_MAX_B64_ = 400000;            // un cuadro de 384 px pesa ~20 KB; nada de fotos enteras
var CREADOR_ID_RE_ = /^es[a-z0-9]{6,16}$/;

/* Las listas que entiende el lápiz. Deben ser iguales a ESQUEMA de js/creador-lapiz.js (lo revisa .github/creador-lapiz.js). */
var CREADOR_LISTAS_ = {
  encuadre: ['general', 'conjunto', 'medio', 'primer_plano', 'detalle'],
  mov: ['fija', 'paneo', 'tilt', 'travelling', 'grua', 'zoom_in', 'zoom_out'],
  dir: ['der', 'izq', 'arriba', 'abajo'],
  altura: ['normal', 'baja', 'alta'],
  lugar: ['calle', 'fachadas', 'interior', 'campo', 'playa', 'ciudad', 'cielo', 'liso'],
  luz: ['dia', 'atardecer', 'noche'],
  cosa: ['volcan', 'arbol', 'arco', 'nubes', 'sol', 'luna', 'montanas', 'mesa', 'silla', 'ventana', 'puerta', 'lampara', 'cerca', 'palmera'],
  figura: ['persona', 'perro', 'bici', 'pelota', 'maleta', 'auto', 'globo'],
  pose: ['parado', 'camina', 'corre', 'salta', 'sentado', 'senala', 'brazos_arriba', 'agachado', 'ciclista', 'saluda', 'cae'],
  perro: ['parado', 'corre', 'ladra', 'sentado'],
  giro: ['frente', 'tres_cuartos', 'perfil', 'espalda'],
  mira: ['der', 'izq'],
  expresion: ['neutro', 'sonrie', 'enojado', 'sorprendido', 'triste'],
  fuente: ['lapiz', 'por_generar', 'propio'],
  clase: ['b-roll', 'toma'],
  edad: ['adulto', 'nino', 'mayor'],
  complexion: ['normal', 'robusto', 'delgado'],
  pelo: ['corto', 'largo', 'calvo', 'chongos', 'coleta', 'rizado'],
  accesorio: ['lentes', 'lentes_aviador', 'sombrero', 'gorra', 'casco', 'bufanda', 'mochila'],
  atuendo: ['diario', 'chumpa', 'ciclista', 'vestido', 'traje', 'deportivo'],
  fase: ['storyboard', 'still', 'creacion'],
  ficha: ['personajes', 'escena', 'iluminacion', 'escenario', 'efectos'],
  acabado: ['cine', 'animacion_3d'],
  transicion: ['corte', 'fundido', 'encadenado', 'barrido', 'raccord', 'fundido_negro'],
  quien: ['tu', 'avatar'],
  formato: ['redes', 'musical']
};

/* ═══ Video de artista (Juan, 17-dic-2026; specs/2026-12-17-videos-artista, T1) ═══
   El artista entra directo al Tablero de corcho (Juan eligió B · Tablero primero) con su canción y el formato (Video para redes
   o Video musical). Es un modo del Modo creador, no una copia: mismo prompt, mismo lápiz, mismo JSON, más este bloque.
   Los topes son los de js/creador-lapiz.js (limites): redes hasta 2:00, musical hasta 4:00 con escenas de 3 a 15 s. */
var CREADOR_VIDEO_TOPE_ = { redes: 120, musical: 240 }, CREADOR_VIDEO_TOMA_ = { redes: 8, musical: 15 };   // = VIDEO_TOPE y VIDEO_TOMA_MAX del lápiz (lo revisa .github/creador-lapiz.js)
function creadorVideo_(v) {
  if (!v || typeof v !== 'object') return null;
  var formato = CREADOR_LISTAS_.formato.indexOf(v.formato) >= 0 ? v.formato : 'redes', c = v.cancion || {};
  var seg = Math.round(Math.max(0, Math.min(CREADOR_VIDEO_TOPE_[formato], Number(c.seg) || 0)));
  return { formato: formato, cancion: { nombre: String(c.nombre || '').replace(/[<>]/g, '').slice(0, 60), seg: seg >= 3 ? seg : CREADOR_VIDEO_TOPE_[formato] } };
}
/* El bloque del prompt para un Video de artista: la plantilla «video de canción» y la marca de cada panel. */
function creadorVideoContexto_(v) {
  var largo = creadorMmss_(v.cancion.seg), tm = CREADOR_VIDEO_TOMA_[v.formato];
  return 'Video de artista (manda sobre lo de arriba si choca): un músico arma el video de su canción' + (v.cancion.nombre ? ' «' + v.cancion.nombre + '»' : '') + ', que dura ' + largo + ' (' + v.cancion.seg + ' s). ' +
    (v.formato === 'musical' ? 'Es un Video musical de la canción completa (horizontal).' : 'Es un Video para redes (vertical).') + ' ' +
    'Plantilla «video de canción»: arranque (sitúa el mundo), versos (el artista cuenta), coro (el panel más fuerte, el que más se mueve), puente si cabe y cierre. ' +
    'Los paneles suman EXACTAMENTE ' + v.cancion.seg + ' s; cada panel dura de 3 a ' + tm + ' s (seg) y no pases de 16 paneles. ' +
    'El artista es el personaje con id «artista» y sale en casi todos los paneles. Cada panel lleva quien: "tu" (lo graba el artista con la cámara) o "avatar" (lo hace su avatar: lo imposible o peligroso, como volar), y mundo: el mundo con IA que se pone alrededor, en una frase de máximo 12 palabras («desierto de arena dorada flotando, noche con luna enorme»). ' +
    'Sin material propio, los paneles van con fuente {tipo:"por_generar", clase:"toma"} (los b-roll de ambiente, clase "b-roll"). Nada de marcas, famosos ni música de otros.';
}

function creadorPrompt_() {
  var L = CREADOR_LISTAS_, j = function (l) { return l.join(' | '); };
  return {
    rol: storyboardRolClaude_(),   // el estilo vive en UNA pieza: apps-script/storyboardestilo.js (Decisión 125 (docs/decisiones/125-estilo-de-storyboards-y-proceso-del-creador.md))
    tarea: 'Convierte lo que Juan describe en los paneles de un storyboard (JSON) que un lápiz digital dibuja, y en las hojas de sus personajes. Si ya hay una escena, devuelve solo lo que cambia.',
    contexto: [
      'Juan habla en español sencillo, a veces por voz (puede haber palabras mal oídas). Es contenido propio de su familia o de su negocio: nada de personajes, logos ni nombres de estudios.',
      'Cada panel es una toma de 3 a 8 segundos (seg). La escena entera dura como máximo 120 segundos.',
      'Tu material: videos y fotos de Juan. De cada video ves cuadros clave con su segundo (p. ej. «M1 · 0:12»). Si un panel se puede hacer con un tramo de ese material, úsalo: fuente {tipo:"propio", material:"M1", desde:12, hasta:18} (segundos reales del video; una foto no lleva desde ni hasta). Lo que no tenemos queda a lápiz: fuente {tipo:"por_generar", clase:"b-roll"} para ambiente o recursos, o clase "toma" para una toma con acción que falta.',
      'Listas que entiende el lápiz (usa solo estos valores): encuadre ' + j(L.encuadre) + ' · camara.mov ' + j(L.mov) + ' · camara.dir ' + j(L.dir) + ' · camara.altura ' + j(L.altura) + ' · fondo.lugar ' + j(L.lugar) + ' · fondo.luz ' + j(L.luz) + ' · fondo.cosas[].tipo ' + j(L.cosa) + ' · figuras[].tipo ' + j(L.figura) + ' · pose de persona ' + j(L.pose) + ' · pose de perro ' + j(L.perro) + ' · giro ' + j(L.giro) + ' · mira ' + j(L.mira) + ' · expresion ' + j(L.expresion) + ' · fuente.tipo ' + j(L.fuente) + ' · fuente.clase ' + j(L.clase) + ' · personaje.edad ' + j(L.edad) + ' · complexion ' + j(L.complexion) + ' · pelo ' + j(L.pelo) + ' · accesorios ' + j(L.accesorio) + ' · atuendos ' + j(L.atuendo) + '.',
      'Panel: { n, seg, encuadre, camara:{mov, dir, altura, lente:"35 mm"}, fondo:{lugar, luz, horizonte (0.2 a 0.85), cosas:[{tipo, x (0 a 1), escala}]}, figuras:[{tipo, personaje (id), x (0 izquierda a 1 derecha), tam, pose, linea (línea de acción en grados, -60 a 60), giro, mira, expresion, en:"bici" si va montado, atuendo}], nota, dialogo, palabra (una onomatopeya corta o vacío), fuente }.',
      'Personaje: { id (minúsculas sin espacios), nombre, edad, alto (en cabezas: adulto 5.6, niño 4), complexion, pelo, bigote (true/false), barba (true/false), accesorios:[…], atuendos:[…], atuendo (el que lleva), notas:[frases cortas de modelo, p. ej. «bigote ancho, siempre»] }.'
    ],
    pasos: [
      'Lee lo que pide Juan y, si hay, la escena actual y el panel que tocó (foco: «este» es ese panel).',
      'Escena nueva: de 6 a 10 paneles (8 si no dice), con planos variados como en el cine de los 80 y 90: abre con un general que sitúa, luego conjunto, medio, primer plano y detalle; cámara baja para lo heroico, movimientos que acompañan la acción.',
      'Poses exageradas y legibles: línea de acción clara (linea), siluetas que se lean en negro (perfil o tres cuartos, brazos separados del cuerpo), una idea por panel, las figuras que no se tapen.',
      'Mira Tu material: por cada panel decide si va con un tramo propio (el que mejor muestra eso, con desde y hasta) o queda «por generar». No inventes tramos que no se ven en los cuadros.',
      'Cambio sobre una escena: devuelve solo los personajes que cambian (el objeto completo) y solo los paneles que cambian (el objeto completo, con su n). No repitas un panel solo porque sale un personaje que cambió: el lápiz lo redibuja solo. Para quitar paneles, sus n en quitar.',
      'Revisa que la suma de seg (los tramos propios cuentan lo que duran) no pase de 120.'
    ],
    restricciones: [
      'Solo JSON, sin texto alrededor.',
      'Solo valores de las listas, escritos tal cual (encuadre «general», no «encuadre general»); si algo no existe, elige lo más parecido sin decirlo.',
      'Alguien en bici: figura tipo persona con en:"bici" y pose ciclista (tipo bici es una bici sola, sin nadie).',
      'Los animales van como figuras (tipo perro), nunca en personajes.',
      'Nada de personajes, logos ni arte de estudios reales: solo el estilo de story sketch, con contenido original.',
      'nota en español, corta (máximo 12 palabras): lo que pasa, como la escribe el dibujante al pie del panel; nunca detalles técnicos del dibujo.',
      'Los nombres y lo que se ve en Tu material son privados: úsalos solo para decidir los paneles.'
    ],
    formato_de_respuesta: 'JSON: { titulo (solo en escena nueva), personajes:[…], paneles:[…], quitar:[n…], resumen (una frase para Juan, en español simple) }'
  };
}

function creadorModelo_() { return PropertiesService.getScriptProperties().getProperty('CREADOR_MODELO') || 'claude-sonnet-5-5'; }

/* La carpeta privada del Modo creador en el Drive de alma@ (se crea una vez; su id queda en CREADOR_CARPETA). */
function creadorCarpeta_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('CREADOR_CARPETA');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder(CREADOR_RAIZ_); p.setProperty('CREADOR_CARPETA', f.getId());
  return f;
}
function creadorArchivo_(nombre) {
  var it = creadorCarpeta_().getFilesByName(nombre);
  return it.hasNext() ? it.next() : null;
}
function creadorEscribir_(nombre, contenido, tipo) {
  var a = creadorArchivo_(nombre);
  if (a) { a.setContent(contenido); return a; }
  return creadorCarpeta_().createFile(nombre, contenido, tipo || MimeType.PLAIN_TEXT);
}
function creadorLeerEscena_(id) {
  if (!CREADOR_ID_RE_.test(String(id || ''))) return null;
  var a = creadorArchivo_('escena-' + id + '.json'); if (!a) return null;
  try { return JSON.parse(a.getBlob().getDataAsString()); } catch (e) { return null; }
}
function creadorNuevoId_() { return 'es' + Utilities.getUuid().replace(/-/g, '').slice(0, 10).toLowerCase(); }
function creadorQuien_(ses) { return paraClaudePrincipalSes_(ses) || null; }

/* Los cuadros clave: los nuevos (con b64) se guardan en el Drive y vuelven con su id; los ya guardados se leen para Claude.
   → { material (sin b64, para guardar), bloques (para Claude), b64 { id: data } } */
function creadorCuadros_(escenaId, material) {
  var limpio = [], bloques = [], b64 = {}, total = 0;
  (Array.isArray(material) ? material : []).slice(0, 8).forEach(function (m, i) {
    m = m || {};
    var mid = /^M\d{1,2}$/.test(String(m.id || '')) ? String(m.id) : 'M' + (i + 1);
    var item = { id: mid, tipo: m.tipo === 'foto' ? 'foto' : 'video', nombre: String(m.nombre || '').slice(0, 60), dur: Math.max(0, Math.min(36000, Number(m.dur) || 0)), fotos: [] };
    bloques.push({ type: 'text', text: mid + ' · ' + item.tipo + (item.nombre ? ' «' + item.nombre + '»' : '') + (item.tipo === 'video' ? ' · dura ' + creadorMmss_(item.dur) : '') });
    (Array.isArray(m.fotos) ? m.fotos : []).slice(0, 6).forEach(function (c) {
      if (total >= CREADOR_MAX_CUADROS_ || !c) return;
      var s = Math.max(0, Math.min(36000, Number(c.s) || 0)), data = String(c.b64 || '').replace(/^data:image\/jpeg;base64,/, ''), fid = String(c.id || '');
      if (data && (data.length > CREADOR_MAX_B64_ || !/^[A-Za-z0-9+/=]+$/.test(data))) data = '';
      if (data && !fid) {
        var nombre = 'cuadro-' + escenaId + '-' + mid + '-' + Math.round(s * 10) + '.jpg';
        fid = creadorCarpeta_().createFile(Utilities.newBlob(Utilities.base64Decode(data), 'image/jpeg', nombre)).getId();
      } else if (!data && fid) {
        try { data = Utilities.base64Encode(DriveApp.getFileById(fid).getBlob().getBytes()); } catch (e) { data = ''; }
      }
      if (!data) return;
      total++; b64[fid] = data;
      item.fotos.push({ s: s, id: fid });
      bloques.push({ type: 'text', text: mid + ' · ' + creadorMmss_(s) });
      bloques.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: data } });
    });
    limpio.push(item);
  });
  return { material: limpio, bloques: bloques, b64: b64 };
}
function creadorMmss_(s) { s = Math.max(0, Math.round(Number(s) || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

/* El núcleo: palabras de Juan (+ escena actual + Tu material) → JSON de Claude. No guarda nada. */
function creadorPedir_(texto, escena, mat, foco, corregir, video) {
  var modelo = creadorModelo_(), t0 = Date.now();
  var hayEscena = escena && Array.isArray(escena.paneles) && escena.paneles.length;
  var actual = hayEscena ? JSON.stringify({ titulo: escena.titulo, personajes: escena.personajes || [], paneles: escena.paneles }) : '';
  var contenido = [];
  if (mat.bloques.length) { contenido.push({ type: 'text', text: '<tu_material>' }); contenido = contenido.concat(mat.bloques); contenido.push({ type: 'text', text: '</tu_material>', cache_control: { type: 'ephemeral' } }); }
  else contenido.push({ type: 'text', text: 'Tu material: no hay (todo queda a lápiz, por generar).' });
  if (hayEscena) contenido.push({ type: 'text', text: '<escena_actual>\n' + actual + '\n</escena_actual>' });
  if (video) contenido.push({ type: 'text', text: creadorVideoContexto_(video) });
  var pedido = (hayEscena ? (video ? 'Cambio que pide el artista' : 'Cambio que pide Juan') : (video ? 'Idea del video que cuenta el artista' : 'Escena que describe Juan')) + (foco ? ' (foco: panel ' + foco + ')' : '') + ': «' + String(texto).slice(0, 2000) + '»';
  if (corregir && corregir.length) pedido += '\nTu respuesta anterior no se pudo dibujar. Corrige esto y manda el JSON otra vez:\n- ' + corregir.slice(0, 12).map(function (x) { return String(x).slice(0, 240); }).join('\n- ');
  contenido.push({ type: 'text', text: pedido });
  var cuerpo = { model: modelo, max_tokens: 8000, system: [{ type: 'text', text: JSON.stringify(creadorPrompt_()), cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: contenido }], output_config: { effort: 'low' } };
  var r = iaMensajes_(cuerpo, { funcion: 'programar' });   // la escalera (ia.js)
  if (r.getResponseCode() === 400 && /effort|output_config/i.test(r.getContentText())) { delete cuerpo.output_config; r = iaMensajes_(cuerpo, { funcion: 'programar' }); }
  var j = {}; try { j = JSON.parse(r.getContentText()) || {}; } catch (e) {}
  var ms = Date.now() - t0, u = j.usage || {}, usd = costoIA_(j.model || modelo, u);
  try { registrarUso_({ app: 'ALMA', funcion: 'Modo creador', detalle: (hayEscena ? 'cambio' : 'escena nueva') + (video ? ' · video de artista' : '') + (mat.bloques.length ? ' · con Tu material' : ''), modelo: j.model || modelo, usage: u, ms: ms, ok: r.getResponseCode() === 200 }); } catch (e) {}
  var uso = { modelo: j.model || modelo, entrada: (Number(u.input_tokens) || 0) + (Number(u.cache_read_input_tokens) || 0) + (Number(u.cache_creation_input_tokens) || 0), salida: Number(u.output_tokens) || 0, usd: Math.round(usd * 1e5) / 1e5, ms: ms };
  if (r.getResponseCode() !== 200) { console.error('creador modelo ' + r.getResponseCode() + ': ' + String(r.getContentText()).slice(0, 300)); return { ok: false, uso: uso, error: 'Claude no respondió (' + r.getResponseCode() + '). Intenta otra vez en un momento.' }; }
  if (j.stop_reason === 'refusal') return { ok: false, uso: uso, error: 'Claude no quiso dibujar eso.' };
  var txt = (j.content || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('');
  var o = null; try { o = JSON.parse(txt); } catch (e) { var m = /\{[\s\S]*\}/.exec(txt); try { o = m ? JSON.parse(m[0]) : null; } catch (e2) {} }
  if (!o || typeof o !== 'object') return { ok: false, uso: uso, error: 'La respuesta de Claude no se entendió. Intenta decirlo de otra forma.' };
  var salida = { titulo: String(o.titulo || '').slice(0, 80), personajes: Array.isArray(o.personajes) ? o.personajes.slice(0, 8) : [], paneles: Array.isArray(o.paneles) ? o.paneles.slice(0, 16) : [],
    quitar: Array.isArray(o.quitar) ? o.quitar.map(Number).filter(function (n) { return n > 0; }).slice(0, 16) : [], resumen: String(o.resumen || '').slice(0, 300) };
  return { ok: true, nueva: !hayEscena, salida: salida, uso: uso };
}

/* creadorDescribir { id?, texto, escena?, material?, foco?, corregir? } → { ok, id, nueva, salida, material, uso } */
function creadorDescribirApi_(ses, b) {
  if (!creadorQuien_(ses)) return { ok: false, error: 'El Modo creador es solo para el administrador principal.' };
  var texto = String(b.texto || '').trim(); if (!texto) return { ok: false, error: 'Describe la escena o lo que cambia.' };
  var id = CREADOR_ID_RE_.test(String(b.id || '')) ? String(b.id) : creadorNuevoId_();
  var escena = b.escena && typeof b.escena === 'object' ? b.escena : (creadorLeerEscena_(id) || {});
  var mat = creadorCuadros_(id, b.material || escena.material || []);
  var video = creadorVideo_(b.video || escena.video);
  var r = creadorPedir_(texto, escena, mat, Number(b.foco) || 0, Array.isArray(b.corregir) ? b.corregir : null, video);
  r.id = id; r.material = mat.material; r.video = video;
  return r;
}

/* creadorGuardar { escena } → la escena ya dibujada (sin cuadros en base64) queda en el Drive privado. */
function creadorGuardarApi_(ses, b) {
  if (!creadorQuien_(ses)) return { ok: false, error: 'El Modo creador es solo para el administrador principal.' };
  var e = b.escena || {}; var id = String(e.id || '');
  if (!CREADOR_ID_RE_.test(id)) return { ok: false, error: 'Falta el id de la escena.' };
  var fase = CREADOR_LISTAS_.fase.indexOf(e.fase) >= 0 ? e.fase : 'storyboard';
  var txt = JSON.stringify({ id: id, titulo: String(e.titulo || '').slice(0, 80), seq: Number(e.seq) || 1, fase: fase, personajes: e.personajes || [], material: (e.material || []).map(function (m) {
    return { id: m.id, tipo: m.tipo, nombre: m.nombre, dur: m.dur, fotos: (m.fotos || []).map(function (c) { return { s: c.s, id: c.id }; }) }; }), paneles: e.paneles || [], video: creadorVideo_(e.video), ts: new Date().toISOString() });
  if (txt.length > 400000) return { ok: false, error: 'La escena es demasiado grande para guardarla.' };
  creadorEscribir_('escena-' + id + '.json', txt, 'application/json');
  return { ok: true, id: id };
}

/* creador { id? } → con id, la escena y sus cuadros (base64) para retomarla; sin id, la lista y la última. */
function creadorApi_(ses, b) {
  if (!creadorQuien_(ses)) return { ok: false, error: 'El Modo creador es solo para el administrador principal.' };
  var id = String(b.id || '');
  if (!id) {
    var lista = [], it = creadorCarpeta_().getFiles();
    while (it.hasNext() && lista.length < 60) { var a = it.next(), m = /^escena-(es[a-z0-9]+)\.json$/.exec(a.getName()); if (m) lista.push({ id: m[1], ts: a.getLastUpdated().toISOString() }); }
    lista.sort(function (x, y) { return x.ts < y.ts ? 1 : -1; });
    return { ok: true, escenas: lista, ultima: lista[0] ? lista[0].id : '' };
  }
  var e = creadorLeerEscena_(id); if (!e) return { ok: false, error: 'No está esa escena.' };
  var cuadros = {};
  (e.material || []).forEach(function (m) { (m.fotos || []).forEach(function (c) { try { cuadros[c.id] = Utilities.base64Encode(DriveApp.getFileById(c.id).getBlob().getBytes()); } catch (er) {} }); });
  return { ok: true, escena: e, cuadros: cuadros };
}

/* Robot (dsBot) creador_probar { texto, escena?, material?, foco? }: una llamada real a Claude para medir tokens y
   costo (no guarda nada en el Drive: los cuadros de prueba van sin guardar). */
function creadorProbarRobot_(body) {
  var mat = { material: [], bloques: [], b64: {} };
  (Array.isArray(body.material) ? body.material : []).slice(0, 8).forEach(function (m, i) {
    var mid = 'M' + (i + 1);
    mat.bloques.push({ type: 'text', text: mid + ' · ' + (m.tipo === 'foto' ? 'foto' : 'video') + (m.nombre ? ' «' + String(m.nombre).slice(0, 60) + '»' : '') + ' · dura ' + creadorMmss_(m.dur) });
    (m.fotos || []).slice(0, 6).forEach(function (c) {
      var d = String(c.b64 || ''); if (!d || d.length > CREADOR_MAX_B64_) return;
      mat.bloques.push({ type: 'text', text: mid + ' · ' + creadorMmss_(c.s) });
      mat.bloques.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: d } });
    });
  });
  return creadorPedir_(String(body.texto || ''), body.escena || {}, mat, Number(body.foco) || 0, null, creadorVideo_(body.video));
}

/* ═══ Movie still por voz: «la luz más cálida, que llueva» → solo los campos de la ficha que cambian ═══ */
var CREADOR_FICHA_ = CREADOR_LISTAS_.ficha;   // = ESQUEMA.ficha del lápiz (lo revisa .github/storyboard-estilo.js)
function creadorFichaPrompt_() {
  return {
    rol: 'Eres el director de fotografía de un largometraje: conviertes lo que la persona dice en la ficha del movie still de una escena.',
    tarea: 'Devuelve solo los campos de la ficha que cambian con lo que dijo, escritos como notas de rodaje cortas y concretas en español.',
    contexto: [
      'La ficha tiene: personajes (quién sale y cómo se ve), escena (qué pasa en el cuadro), iluminacion (fuente, dirección, color, hora), escenario (dónde, qué hay), efectos (lluvia, polvo, humo, cámara lenta, destellos o «ninguno»), acabado (cine | animacion_3d).',
      'Te llega la ficha actual y el panel del storyboard (su nota y su encuadre). La persona habla por voz: puede haber palabras mal oídas.',
      'Referencia de estilo del proyecto: ' + STORYBOARD_ESTILO_.referencia + ' para el storyboard; el movie still es un fotograma de película.'
    ],
    pasos: ['Lee la ficha actual y lo que pide.', 'Cambia solo lo que pide; respeta lo demás.', 'Si pide algo que no es de la ficha (otra toma, otro panel), deja la ficha igual y dilo en resumen.'],
    restricciones: ['Solo JSON, sin texto alrededor.', 'Cada campo en máximo 40 palabras.', 'Nada de personajes, logos ni nombres de estudios reales.', 'Alma (la roca) nunca se describe: si sale un teléfono, su pantalla queda en blanco.'],
    formato_de_respuesta: 'JSON: { cambios: { personajes?, escena?, iluminacion?, escenario?, efectos?, acabado? }, resumen (una frase para la persona, en español simple) }'
  };
}
/* creadorFicha { id, n, texto, escena } → { ok, n, cambios, resumen, uso } (la página aplica con CreadorLapiz.aplicarFicha) */
function creadorFichaApi_(ses, b) {
  if (!creadorQuien_(ses)) return { ok: false, error: 'El Modo creador es solo para el administrador principal.' };
  var texto = String(b.texto || '').trim(); if (!texto) return { ok: false, error: 'Di qué cambia en el movie still.' };
  var e = b.escena && typeof b.escena === 'object' ? b.escena : (creadorLeerEscena_(String(b.id || '')) || {});
  var n = Number(b.n) || 0, p = (e.paneles || []).filter(function (x) { return Number(x.n) === n; })[0];
  if (!p) return { ok: false, error: 'Toca primero el panel del movie still.' };
  var modelo = creadorModelo_(), t0 = Date.now();
  var cuerpo = { model: modelo, max_tokens: 1200, system: [{ type: 'text', text: JSON.stringify(creadorFichaPrompt_()), cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: [{ type: 'text', text: '<panel>' + JSON.stringify({ n: n, nota: p.nota, encuadre: p.encuadre, dialogo: p.dialogo }) + '</panel>\n<ficha_actual>' + JSON.stringify(p.still || {}) + '</ficha_actual>\nLo que pide: «' + texto.slice(0, 1500) + '»' }] }], output_config: { effort: 'low' } };
  var r = iaMensajes_(cuerpo, { funcion: 'programar' });   // la escalera (ia.js)
  if (r.getResponseCode() === 400 && /effort|output_config/i.test(r.getContentText())) { delete cuerpo.output_config; r = iaMensajes_(cuerpo, { funcion: 'programar' }); }
  var j = {}; try { j = JSON.parse(r.getContentText()) || {}; } catch (er) {}
  var u = j.usage || {}, usd = costoIA_(j.model || modelo, u);
  try { registrarUso_({ app: 'ALMA', funcion: 'Modo creador', detalle: 'movie still', modelo: j.model || modelo, usage: u, ms: Date.now() - t0, ok: r.getResponseCode() === 200 }); } catch (er) {}
  var uso = { modelo: j.model || modelo, usd: Math.round(usd * 1e5) / 1e5 };
  if (r.getResponseCode() !== 200) return { ok: false, uso: uso, error: 'Claude no respondió (' + r.getResponseCode() + '). Intenta otra vez en un momento.' };
  var txt = (j.content || []).filter(function (x) { return x.type === 'text'; }).map(function (x) { return x.text; }).join('');
  var o = null; try { o = JSON.parse(txt); } catch (er) { var m = /\{[\s\S]*\}/.exec(txt); try { o = m ? JSON.parse(m[0]) : null; } catch (er2) {} }
  if (!o || typeof o !== 'object') return { ok: false, uso: uso, error: 'No entendí el cambio. Dilo de otra forma.' };
  var cambios = {}, c = o.cambios || {};
  CREADOR_FICHA_.forEach(function (k) { if (c[k] != null && String(c[k]).trim()) cambios[k] = String(c[k]).slice(0, 400); });
  if (c.acabado === 'cine' || c.acabado === 'animacion_3d') cambios.acabado = c.acabado;
  return { ok: true, n: n, cambios: cambios, resumen: String(o.resumen || '').slice(0, 300), uso: uso };
}

/* creadorPrompts { escena } → los prompts de imagen de cada cuadro (storyboard) y de su movie still, del estilo único.
   No genera nada: generar imágenes espera el sí de Juan al costo. */
function creadorPromptsApi_(ses, b) {
  if (!creadorQuien_(ses)) return { ok: false, error: 'El Modo creador es solo para el administrador principal.' };
  var e = b.escena && typeof b.escena === 'object' ? b.escena : (creadorLeerEscena_(String(b.id || '')) || {});
  var pjs = {}; (e.personajes || []).forEach(function (p) { pjs[String(p.id || '')] = p; });
  var MOV = { fija: 'locked off', paneo: 'pan', tilt: 'tilt', travelling: 'truck', grua: 'crane', zoom_in: 'push in', zoom_out: 'pull out' };
  var cuadros = (e.paneles || []).slice(0, 16).map(function (p) {
    var quien = []; (p.figuras || []).forEach(function (g) { var pj = pjs[String(g.personaje || '')]; if (g.tipo === 'persona') quien.push(pj ? (pj.nombre || pj.id) + (pj.notas && pj.notas.length ? ' (' + pj.notas.join(', ') + ')' : '') : 'una persona'); });
    var cam = p.camara || {};
    return { n: Number(p.n) || 0,
      storyboard: storyboardPromptCuadro_({ seq: e.seq, n: p.n, seg: p.seg, plano: p.encuadre, camara: (MOV[cam.mov] || 'locked off') + (cam.dir ? ' ' + cam.dir : ''), ve: p.nota, dialogo: p.dialogo, personajes: quien }),
      still: storyboardPromptStill_(p.still || {}) };
  });
  return { ok: true, estilo: STORYBOARD_ESTILO_.version, referencia: STORYBOARD_ESTILO_.referencia, cuadros: cuadros };
}

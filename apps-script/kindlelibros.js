/* ═══ KINDLE · LIBROS: LISTAS Y FILAS SUGERIDAS (Juan, 29-nov-2026, Ronda 3, diseño «B + C») ═══════════════════════════
   Cuando la biblioteca del Kindle cambia, el complemento de KOReader (kindle/koreader/tablero.koplugin) manda SOLO el
   título y el autor de cada libro con un id corto que él inventa (nunca rutas, archivos ni lo que lleva leído):
     Kindle → Worker «kindle-pantalla» (POST /libros/clasificar, la llave solo en X-Kindle-Llave) → aquí (op «libros»,
     por kpResponder_ de kindlepantalla.js, con la llave ya revisada) → UNA llamada a claude_ con el modelo barato →
     JSON { listas: [{ nombre, ids }], filas: [{ titulo, ids }], coleccion: { titulo, descripcion, ids } } validado:
     solo ids que llegaron, nombres cortos en español y sin repetir.
   · Caché por huella de la lista (6 h): la misma biblioteca no vuelve a gastar. «Reclasificar» (forzar) salta la caché,
     una vez cada 10 min como mucho.
   · Sin respuesta del modelo: una colección «Tu biblioteca» sin listas (no se guarda en la caché, así se reintenta).
   · Lo que vuelve son nombres de listas y filas: el Kindle las marca «sugeridas» y Juan las borra o edita allá.
   Check: .github/kindle-pantalla.js (sección 8). Nombres con kl. */

var KL_MAX_LIBROS_ = 400, KL_CACHE_S_ = 21600, KL_FORZAR_S_ = 600;
var KL_MAX_LISTAS_ = 8, KL_MAX_FILAS_ = 6, KL_MAX_COLECCION_ = 8;
var KL_PROMPT_ = {
  rol: 'Bibliotecario personal de Juan, que lee en su Kindle (EPUB y PDF), sobre todo de noche cuando los peques duermen.',
  tarea: 'Con la lista de sus libros (id · título · autor), proponer listas por tema, filas para su pantalla de inicio y una colección destacada.',
  contexto: 'La pantalla «Libros» del Kindle muestra arriba una colección (título grande y una línea), y debajo filas al estilo Netflix con nombres humanos. Las listas son temas para ordenar la biblioteca; Juan las puede borrar o editar.',
  pasos: [
    'Reconoce cada libro por su título y autor (si no lo conoces, déjalo fuera de lo que no sepas clasificar).',
    'Propón de 2 a 6 listas por tema (p. ej. «Filosofía», «Novela latinoamericana», «Ciencia»), cada una con 2 libros o más; un libro puede estar en varias.',
    'Propón de 2 a 4 filas con nombres humanos y cálidos, p. ej. «Para leer cuando los peques duermen», «Porque te gustan los clásicos», «Para pensar despacio».',
    'Elige una colección de 3 a 8 libros con un título corto y una descripción de una línea.'
  ],
  restricciones: [
    'Usa solo los ids que vienen en la lista, tal cual; no inventes libros.',
    'Nombres de listas: de 1 a 4 palabras. Títulos de filas y de la colección: hasta 40 letras. Descripción: una línea, hasta 90 letras.',
    'Todo en español simple, sin emojis ni comillas.'
  ],
  formato_de_respuesta: 'Solo JSON: {"listas":[{"nombre":"…","ids":["…"]}],"filas":[{"titulo":"…","ids":["…"]}],"coleccion":{"titulo":"…","descripcion":"…","ids":["…"]}}'
};

/* El mismo prompt para un Kindle en inglés: nombres de listas, filas y colección en inglés simple. */
function klPromptEn_() {
  var p = JSON.parse(JSON.stringify(KL_PROMPT_));
  p.restricciones = p.restricciones.filter(function (r) { return !/^Todo en español/.test(r); }).concat(['Todo en inglés simple (los nombres de listas, filas, colección y descripción), sin emojis ni comillas.']);
  return p;
}
function klModelo_() { return typeof lecturaModelo_ === 'function' ? lecturaModelo_() : creatorEscalonModelo_(0); }

/* Un texto corto y limpio: sin saltos ni controles, sin enlaces ni correos, espacios simples. */
function klTexto_(s, n) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/https?:\/\/\S+|www\.\S+/gi, ' ')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, ' ').replace(/[«»"“”]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
}

/* Lo que manda el Kindle → [{ id, t, a }] (solo esos tres campos; lo demás se tira). */
function klEntrada_(texto) {
  var j = null; try { j = JSON.parse(String(texto || '')); } catch (e) { return []; }
  var l = Array.isArray(j) ? j : (j && Array.isArray(j.libros) ? j.libros : []), vistos = {}, out = [];
  l.forEach(function (x) {
    if (out.length >= KL_MAX_LIBROS_ || !x || typeof x !== 'object') return;
    var id = String(x.id || ''), t = klTexto_(x.t, 120);
    if (!/^[a-z0-9]{6,16}$/.test(id) || vistos[id] || !t) return;
    vistos[id] = 1; out.push({ id: id, t: t, a: klTexto_(x.a, 80) });
  });
  return out;
}

function klHuella_(libros) {
  return kpHuella_(libros.map(function (x) { return x.id + '|' + x.t + '|' + x.a; }).sort().join('\n')).slice(0, 40);
}

/* La respuesta del modelo → solo lo permitido. */
function klValidar_(j, libros) {
  var hay = {}; libros.forEach(function (x) { hay[x.id] = 1; });
  var ids = function (l, max) {
    var v = {}, out = [];
    (Array.isArray(l) ? l : []).forEach(function (id) { id = String(id || ''); if (hay[id] && !v[id] && out.length < max) { v[id] = 1; out.push(id); } });
    return out;
  };
  var r = { listas: [], filas: [], coleccion: null }, nombres = {};
  ((j && Array.isArray(j.listas)) ? j.listas : []).forEach(function (x) {
    var n = klTexto_(x && x.nombre, 32), l = ids(x && x.ids, KL_MAX_LIBROS_);
    if (n.length < 2 || l.length < 2 || nombres[n.toLowerCase()] || r.listas.length >= KL_MAX_LISTAS_ || n.split(' ').length > 5) return;
    nombres[n.toLowerCase()] = 1; r.listas.push({ nombre: n, ids: l });
  });
  ((j && Array.isArray(j.filas)) ? j.filas : []).forEach(function (x) {
    var t = klTexto_(x && x.titulo, 40), l = ids(x && x.ids, 12);
    if (t.length < 3 || l.length < 2 || r.filas.length >= KL_MAX_FILAS_) return;
    r.filas.push({ titulo: t, ids: l });
  });
  var c = j && j.coleccion, cl = ids(c && c.ids, KL_MAX_COLECCION_);
  if (c && klTexto_(c.titulo, 40).length >= 3 && cl.length) r.coleccion = { titulo: klTexto_(c.titulo, 40), descripcion: klTexto_(c.descripcion, 90), ids: cl };
  return r;
}

/* op «libros» (la llave ya la revisó kpResponder_). forzar = «Reclasificar» en el Kindle. idioma: el de la llave (9-dic-2026,
   kindleidioma.js): en «en» el modelo nombra las listas en inglés (su propia caché) y «Tu biblioteca» sale en inglés. */
function klClasificar_(texto, forzar, idioma) {
  var libros = klEntrada_(texto), en = idioma === 'en';
  if (!libros.length) return { ok: false, estado: 400, error: kiT_(idioma || 'es', 'No llegó ningún libro (id, t, a).') };
  var huella = klHuella_(libros), cache = CacheService.getScriptCache(), clave = 'kl_' + huella + (en ? '_en' : '');
  if (forzar) { if (cache.get('kl_forzado')) forzar = false; else cache.put('kl_forzado', '1', KL_FORZAR_S_); }
  if (!forzar) {
    var g = null; try { g = JSON.parse(cache.get(clave) || 'null'); } catch (e) { g = null; }
    if (g) return { ok: true, huella: huella, ia: true, cache: true, listas: g.listas, filas: g.filas, coleccion: g.coleccion };
  }
  try { cupoFuncion_('klClasificar_'); } catch (e) {}
  var user = 'LIBROS (id · título · autor):\n' + libros.map(function (x) { return x.id + ' · ' + x.t + ' · ' + (x.a || '–'); }).join('\n');
  var out = '', j = null;
  try { out = String(claude_(klModelo_(), 2500, JSON.stringify(en ? klPromptEn_() : KL_PROMPT_), user, null) || ''); } catch (e) { console.error('klClasificar_: ' + e); }
  try { var m = /\{[\s\S]*\}/.exec(out); j = m ? JSON.parse(m[0]) : null; } catch (e) { j = null; }
  var r = klValidar_(j, libros);
  if (r.listas.length || r.filas.length || r.coleccion) {
    var guardar = JSON.stringify(r);
    if (guardar.length < 95000) { try { cache.put(clave, guardar, KL_CACHE_S_); } catch (e) {} }
    return { ok: true, huella: huella, ia: true, cache: false, listas: r.listas, filas: r.filas, coleccion: r.coleccion };
  }
  return { ok: true, huella: huella, ia: false, cache: false, listas: [], filas: [],
    coleccion: { titulo: kiT_(idioma || 'es', 'Tu biblioteca'), descripcion: libros.length === 1 ? kiT_(idioma || 'es', '{n} libro en tu Kindle.', { n: 1 }) : kiT_(idioma || 'es', '{n} libros en tu Kindle.', { n: libros.length }),
      ids: libros.slice(0, 4).map(function (x) { return x.id; }) } };
}

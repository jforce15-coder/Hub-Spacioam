/* ── Publicar páginas (Juan, 6-dic-2026: «lo que creo que es más importante es el API de Cloud…»): hub.spacioam.com se
   sirve desde Cloudflare KV (Decisión 006), y hasta hoy las páginas solo subían a KV desde una sesión de Claude Code
   después de unir. Lo que Claudio por la API o Alma unían solos no salía en el Hub.
   Ahora, cada vez que algo se une en main, el workflow «Publicar páginas» (.github/workflows/publicar-paginas.yml) le
   pasa al Hub el commit con la llave compartida (PARA_ALMA_AVISO_KEY), y el Hub sube a KV los archivos servidos que
   cambiaron, con su propia llave de Cloudflare (CLOUDFLARE_KV_TOKEN, Ajustes → Llaves). La llave nunca sale del Hub.
   Decisión 006 (docs/decisiones/006-hub-desde-kv.md). ── */
var PUBLICAR_KV_CUENTA_ = '079bd837867148bbf5d137bf71db8296';
var PUBLICAR_KV_ESPACIO_ = '2504d8b5b65a417698fb32e1a2051453';   // el KV «hub-paginas»
var PUBLICAR_KV_V_ = 'h1';                                         // el prefijo de versión del Worker (infra/cloudflare/hub-spacioam-kv.js)
var PUBLICAR_KV_TIPOS_ = { html: 'text/html; charset=utf-8', js: 'application/javascript; charset=utf-8', css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', mp4: 'video/mp4', woff: 'font/woff', woff2: 'font/woff2',
  /* los que usan las web apps (publicarweb.js) */
  jsx: 'application/javascript; charset=utf-8', jpeg: 'image/jpeg', gif: 'image/gif', ico: 'image/x-icon', otf: 'font/otf', ttf: 'font/ttf',
  pdf: 'application/pdf', txt: 'text/plain; charset=utf-8', mp3: 'audio/mpeg',
  /* los sonidos de Alma (assets/alma/sonidos/): sin estos tipos no se publicaban y daban 404 (Hub #1856) */
  wav: 'audio/wav', m4a: 'audio/mp4',
  /* el motor de Wearables (js/vendor/gafas/draco/draco_decoder.wasm): sin este tipo daba 404 y la gafa no abría (Hub #2331) */
  wasm: 'application/wasm',
  v: 'text/plain; charset=utf-8' /* app.build.v de Epi: la versión de su compilado */ };
var PUBLICAR_KV_AASA_ = '.well-known/apple-app-site-association';

var PUBLICAR_KV_BUENO_ = 'PUBLICAR_KV_SHA';   // el último commit de main que quedó publicado ENTERO en KV
var PUBLICAR_KV_PLAZO_MS_ = 240000;           // a los 4 min deja de pedir archivos (Apps Script corta a los 6): lo que falta vuelve en «faltan»
var PUBLICAR_KV_SHA_RE_ = /^[0-9a-f]{40}$/;
var PUBLICAR_KV_EN_CURSO_ = 'PUBLICAR_KV_EN_CURSO';   // en la caché mientras una subida corre

/* ¿Este archivo del repo se sirve en hub.spacioam.com? (lo mismo que subía la sesión de Claude Code; los ocultos como
   .clasp.json o .claude/ nunca se sirvieron, salvo el de Apple) */
function publicarKvServido_(f) {
  f = String(f || '');
  if (f === PUBLICAR_KV_AASA_) return true;
  if (/^(\.github|apps-script|tools|kits|specs|docs|trabajos|playbooks)\//.test(f) || /(^|\/)\./.test(f)) return false;
  return /\.(html|js|css|json|svg|png|jpg|webp|mp4|woff2?|wav|mp3|m4a|wasm)$/.test(f);   // con los sonidos (Hub #1856) y el .wasm de Wearables (Hub #2331)
}
function publicarKvTipo_(f) { return f === PUBLICAR_KV_AASA_ ? 'application/json' : PUBLICAR_KV_TIPOS_[f.split('.').pop()]; }

/* Publicar sin huecos (Juan, 11-dic-2026): hasta hoy el Hub subía solo lo que cambió entre `antes` (el commit anterior
   del empuje) y `sha`. Si una corrida fallaba (tiempo agotado, «0 de 3»), la siguiente subía solo lo suyo y lo de la que
   falló se quedaba viejo para siempre en hub.spacioam.com (js/alma-voz.js del 5-dic, el Kindle en inglés del 9-dic).
   Ahora el Hub recuerda el último commit publicado ENTERO (PUBLICAR_KV_SHA) y sube lo que cambió desde ese, no desde
   `antes`: una corrida fallida no anota nada y la siguiente se lleva lo suyo y lo que quedó pendiente. Un commit más
   viejo que el ya publicado no sube nada (no vuelve atrás), y nunca corren dos subidas a la vez.
   Cuerpos (todos con publicar:'kv' y la llave compartida):
   · { sha, antes? }                 → sube lo que cambió desde el último publicado (o desde `antes` la primera vez);
   · { sha, archivos:[…], marcar? }  → sube esos archivos tal como están en `sha` (el reintento en tandas y la
                                        comprobación de .github/publicar-paginas.py); con marcar, si todo subió, anota `sha`;
   · { sha, lista:1 }                → los archivos servidos en `sha` (para que la comprobación compare lo servido);
   · { estado:1 }                    → { bueno }: el último publicado entero.
   · { donde:1, tiene_llave }        → { donde, bueno, kv }: ¿sube GitHub o el Hub? (cupoDonde_, Decisión 133). Con el cupo
                                        de Google en 40 % o más y la llave de Cloudflare en los secretos de GitHub, el workflow
                                        sube él mismo (.github/cupo_kv.py) y el Hub no gasta una llamada por archivo;
   · { sha, marcar_github:1 }        → GitHub ya subió todo lo de `sha`: el Hub solo lo anota (una llamada, la comparación).
   → { ok, subidos, archivos, errores, faltan, desde }. Decisión 006 (docs/decisiones/006-hub-desde-kv.md). */
function publicarKv_(b) {
  b = b || {};
  var llave = paraAlmaAvisoLlave_(); if (!llave) return { ok: false, error: 'el Hub no tiene la llave compartida' };
  if (!paraAlmaLlaveIgual_(String(b.llave || ''), llave)) return { ok: false, error: 'llave incorrecta' };
  var p = PropertiesService.getScriptProperties();
  if (b.estado) return { ok: true, bueno: String(p.getProperty(PUBLICAR_KV_BUENO_) || '') };
  if (b.donde) return publicarKvDonde_(b, 'publicarKv_', { bueno: String(p.getProperty(PUBLICAR_KV_BUENO_) || ''), prefijo: PUBLICAR_KV_V_ });
  if (b.fallo_github) { cupoGithubAnotar_('kv_hub', { fallo: true, sin_llave: !!b.sin_llave }); return { ok: true }; }   // GitHub no pudo: el Hub sube
  var sha = String(b.sha || ''), antes = String(b.antes || '');
  if (!PUBLICAR_KV_SHA_RE_.test(sha)) return { ok: false, error: 'sha' };
  /* GitHub subió bien: «listo». sin_probar: no había nada que subir y no se pudo confirmar la llave; anota el commit, no el «listo». */
  if (b.marcar_github) { if (!b.sin_probar) cupoGithubAnotar_('kv_hub', { ok: true }); return { ok: true, marcado: publicarKvMarcar_(sha), sha: sha }; }
  if (b.lista) {
    var arbol = publicarKvArbol_(sha);
    return arbol ? { ok: true, sha: sha, archivos: Object.keys(arbol).sort() } : { ok: false, error: 'GitHub no dio el árbol de ' + sha.slice(0, 7) };
  }
  var tok = String(p.getProperty('CLOUDFLARE_KV_TOKEN') || '').trim();
  if (!tok) return { ok: false, error: 'falta la llave de Cloudflare: ponla en Ajustes → Llaves (CLOUDFLARE_KV_TOKEN)' };
  /* Una subida a la vez (la que siguió corriendo después de que el workflow se cansó de esperar y el reintento). Una
     marca en la caché y no el candado del script: ese lo usan los envíos y no puede quedar tomado 4 minutos. */
  var cache = CacheService.getScriptCache();
  if (cache.get(PUBLICAR_KV_EN_CURSO_)) return { ok: false, ocupado: true, error: 'otra publicación sigue en curso; reintenta en un minuto' };
  cache.put(PUBLICAR_KV_EN_CURSO_, String(Date.now()), 400);   // vence sola pasado el máximo de Apps Script (6 min)
  try {
    return Array.isArray(b.archivos) ? publicarKvLista_(tok, sha, b.archivos, !!b.marcar) : publicarKvDesde_(tok, sha, antes);
  } finally { try { cache.remove(PUBLICAR_KV_EN_CURSO_); } catch (e) {} }
}

/* Lo que cambió desde el último publicado entero (o desde `antes` si el Hub aún no anotó ninguno) hasta `sha`, y lo sube. */
function publicarKvDesde_(tok, sha, antes) {
  var bueno = String(PropertiesService.getScriptProperties().getProperty(PUBLICAR_KV_BUENO_) || '');
  if (bueno === sha) return { ok: true, subidos: 0, archivos: [], errores: [], faltan: [], desde: bueno, nota: 'ya estaba publicado' };
  var base = PUBLICAR_KV_SHA_RE_.test(bueno) ? bueno : PUBLICAR_KV_SHA_RE_.test(antes) && !/^0+$/.test(antes) ? antes : '';
  var archivos = null;
  if (base) {
    var c = paraAlmaGh_('GET', '/repos/' + PARA_ALMA_REPO_ + '/compare/' + base + '...' + sha);
    if (!c || c.code !== 200 || !c.json) return { ok: false, error: 'GitHub no dio el cambio (' + ((c && c.code) || 'sin respuesta') + ')', desde: base };
    var st = String(c.json.status || '');
    if (st === 'behind') return { ok: true, subidos: 0, archivos: [], errores: [], faltan: [], desde: base, nota: 'ya hay publicado un commit más nuevo' };
    var fs = c.json.files || [];
    if (st === 'identical') archivos = [];
    else if (st === 'ahead' && fs.length < 300) archivos = fs.filter(function (f) { return f.status !== 'removed' && f.sha && publicarKvServido_(f.filename); });
    else {   // más de 300 archivos (GitHub corta ahí) o una historia que se separó: árbol contra árbol
      var a = publicarKvArbol_(base), n = publicarKvArbol_(sha);
      if (!a || !n) return { ok: false, error: 'GitHub no dio los árboles para comparar', desde: base };
      archivos = Object.keys(n).sort().filter(function (f) { return a[f] !== n[f]; }).map(function (f) { return { filename: f, sha: n[f] }; });
    }
  } else {
    var u = paraAlmaGh_('GET', '/repos/' + PARA_ALMA_REPO_ + '/commits/' + sha);
    if (!u || u.code !== 200 || !u.json) return { ok: false, error: 'GitHub no dio el cambio (' + ((u && u.code) || 'sin respuesta') + ')' };
    archivos = (u.json.files || []).filter(function (f) { return f.status !== 'removed' && f.sha && publicarKvServido_(f.filename); });
  }
  var r = publicarKvSubir_(tok, sha, archivos);
  r.desde = base;
  if (r.ok) PropertiesService.getScriptProperties().setProperty(PUBLICAR_KV_BUENO_, sha);   // ya sabemos que sha no es más viejo
  return r;
}

/* Sube los archivos nombrados tal como están en `sha` (los que no están en el árbol, o no se sirven, se ignoran). */
function publicarKvLista_(tok, sha, nombres, marcar) {
  var arbol = publicarKvArbol_(sha);
  if (!arbol) return { ok: false, error: 'GitHub no dio el árbol de ' + sha.slice(0, 7) };
  var vistos = {}, archivos = [], ignorados = [];
  nombres.forEach(function (f) {
    f = String(f || ''); if (vistos[f]) return; vistos[f] = 1;
    if (arbol[f]) archivos.push({ filename: f, sha: arbol[f] }); else ignorados.push(f);
  });
  var r = publicarKvSubir_(tok, sha, archivos);
  r.ignorados = ignorados;
  if (r.ok && marcar) r.marcado = publicarKvMarcar_(sha);
  return r;
}

function publicarKvSubir_(tok, sha, archivos) {
  if (!archivos.length) return { ok: true, subidos: 0, archivos: [], errores: [], faltan: [] };
  var r = publicarKvLote_(tok, PARA_ALMA_REPO_, PUBLICAR_KV_V_, archivos, PUBLICAR_KV_PLAZO_MS_);
  return { ok: !r.errores.length && !r.faltan.length, subidos: r.subidos, archivos: archivos.map(function (f) { return f.filename; }), errores: r.errores, faltan: r.faltan };
}

/* Anota `sha` como el último publicado entero, salvo que el anotado ya sea más nuevo (nunca vuelve atrás). */
function publicarKvMarcar_(sha) {
  var p = PropertiesService.getScriptProperties(), bueno = String(p.getProperty(PUBLICAR_KV_BUENO_) || '');
  if (bueno && bueno !== sha) {
    var c = paraAlmaGh_('GET', '/repos/' + PARA_ALMA_REPO_ + '/compare/' + bueno + '...' + sha);
    var perdido = c && c.code === 404;   // el anotado ya no existe en GitHub (historia reescrita): la comprobación lo reemplaza
    if (!perdido && (!c || c.code !== 200 || !c.json || c.json.status === 'behind')) return false;
  }
  p.setProperty(PUBLICAR_KV_BUENO_, sha);
  return true;
}

/* { ruta: blob } de los archivos servidos en `sha`, o null si GitHub no lo da entero. */
function publicarKvArbol_(sha) {
  var t = paraAlmaGh_('GET', '/repos/' + PARA_ALMA_REPO_ + '/git/trees/' + sha + '?recursive=1');
  if (!t || t.code !== 200 || !t.json || !Array.isArray(t.json.tree) || t.json.truncated) return null;
  var m = {};
  t.json.tree.forEach(function (x) { if (x.type === 'blob' && x.sha && publicarKvServido_(x.path)) m[x.path] = x.sha; });
  return m;
}

/* Sube a KV los archivos [{ filename, sha }] del repo («dueño/nombre») con el prefijo del Worker (h1 el Hub; hola1, epi1…
   las web apps). Cada archivo sale de GitHub como blob; van en lotes de ~20 MB. La única que sube a KV (publicarKv_ y
   pubWebRevisar_). Con `plazo` (ms), pasado ese tiempo ya no pide más a GitHub: lo que quedó va en `faltan`.
   → { subidos, errores: [archivos que no subieron], faltan: [los que no alcanzó a pedir] } */
/* Una sola subida a KV para el Hub y para las web apps (publicarweb.js). Decisión 023 (docs/decisiones/023-web-apps-desde-kv.md). */
function publicarKvLote_(tok, repo, prefijo, archivos, plazo) {
  var lote = [], tam = 0, subidos = 0, errores = [], faltan = [], t0 = Date.now();
  function enviar() {
    if (!lote.length) return;
    var r = null, j = {};
    try {   // si UrlFetch se cae (cupo, red), esos archivos van a errores y no se anota el commit: se reintentan
      r = uf_('https://api.cloudflare.com/client/v4/accounts/' + PUBLICAR_KV_CUENTA_ + '/storage/kv/namespaces/' + PUBLICAR_KV_ESPACIO_ + '/bulk',
        { method: 'put', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + tok }, payload: JSON.stringify(lote) });
      try { j = JSON.parse(r.getContentText()); } catch (e) {}
    } catch (e) { console.error('publicarKvLote_: ' + e); r = null; }
    if (r && r.getResponseCode() === 200 && j.success) subidos += lote.length;
    else { console.error('publicarKvLote_: Cloudflare ' + (r ? r.getResponseCode() : 'sin respuesta')); lote.forEach(function (x) { errores.push(x.key.slice(prefijo.length + 2)); }); }
    lote = []; tam = 0;
  }
  archivos.forEach(function (f) {
    if (plazo && Date.now() - t0 > plazo) { faltan.push(f.filename); return; }
    var bl = paraAlmaGh_('GET', '/repos/' + repo + '/git/blobs/' + f.sha);
    if (!bl || bl.code !== 200 || !bl.json || bl.json.encoding !== 'base64') { errores.push(f.filename); return; }
    var v = String(bl.json.content || '').replace(/\s/g, '');
    if (tam + v.length > 20000000) enviar();   // lotes de ~20 MB (UrlFetch acepta 50 MB)
    lote.push({ key: prefijo + ':/' + f.filename, value: v, base64: true, metadata: { ct: publicarKvTipo_(f.filename) } });
    tam += v.length;
  });
  enviar();
  return { subidos: subidos, errores: errores, faltan: faltan };
}

/* ── GitHub sube a KV (Juan, 18-dic-2026: «si ya estamos al límite, mejor que todo se ejecute por GitHub, que es gratis») ──
   Subir a KV costaba una llamada de Google por archivo (pedirle el archivo a GitHub) más la de Cloudflare: el 18-dic,
   ~1 000 al día entre el Hub y las web apps. GitHub ya tiene los archivos: con la llave de Cloudflare en sus secretos
   (CLOUDFLARE_KV_TOKEN) los sube él (.github/cupo_kv.py) y el Hub solo anota el commit. Quién sube lo decide cupoDonde_
   (cupodonde.js): con el cupo bajo, el Hub como siempre. El workflow dice en cada pregunta si tiene la llave; sin ella, el
   Hub sigue subiendo. Al workflow que pregunta se le deja probar; el Hub solo le deja el trabajo (pubSoloRevisar_) si GitHub
   subió bien hace poco (cupoGithubListo_). Si GitHub falla, lo dice (fallo_github / fallo) y el Hub vuelve a subir.
   Decisión 133 (docs/decisiones/133-reserva-de-huespedes-y-fondo-en-github.md) */
function publicarKvDonde_(b, tarea, extra) {
  cupoGithubAnotar_(CUPO_TAREAS_[tarea][1], { llave: !!b.tiene_llave });   // kv_hub o kv_web: cada camino con su estado
  var d = cupoDondeHoy_(tarea, true);
  return Object.assign({ ok: true, donde: d.donde, por: d.por, kv: { cuenta: PUBLICAR_KV_CUENTA_, espacio: PUBLICAR_KV_ESPACIO_ }, tipos: PUBLICAR_KV_TIPOS_ }, extra || {});
}
/* doPost { publicar:'web', llave, … } desde .github/workflows/publicar-web.yml:
   · { donde:1, tiene_llave } → { donde, apps: { hola: { repo, v, sha } }, dueno }: lo último publicado de cada web app;
   · { marcar: { hola: sha } }  → GitHub subió esas apps enteras: el Hub anota sus commits (sin llamadas) y borra los fallos
                                   de esas apps (solo de esas);
   · { marcar: {}, ok:1 }       → al final de una corrida en que ninguna app falló (o Cloudflare confirmó la llave y no había
                                   cambios): GitHub está listo para las web apps (kv_web);
   · { fallo:1, apps, sin_llave } → GitHub no pudo subir esas apps (401/403: sin_llave): el Hub vuelve a subir. */
function pubWebApi_(b) {
  b = b || {};
  var llave = paraAlmaAvisoLlave_(); if (!llave) return { ok: false, error: 'el Hub no tiene la llave compartida' };
  if (!paraAlmaLlaveIgual_(String(b.llave || ''), llave)) return { ok: false, error: 'llave incorrecta' };
  var p = PropertiesService.getScriptProperties(), antes = {}; try { antes = JSON.parse(p.getProperty(PUB_WEB_PROP_) || '{}') || {}; } catch (e) {}
  if (b.donde) {
    var apps = {}; Object.keys(PUB_WEB_).forEach(function (k) { apps[k] = { repo: PUB_WEB_[k].repo, v: PUB_WEB_[k].v, sha: String(antes[k] || '') }; });
    return publicarKvDonde_(b, 'pubWebRevisar_', { apps: apps, dueno: pubSoloDueno_() });
  }
  if (b.marcar && typeof b.marcar === 'object') {
    var hecho = cupoCandado_(function () {   // con el candado y la propiedad fresca: dos corridas no se pisan
      var h = [], ya = {}; try { ya = JSON.parse(p.getProperty(PUB_WEB_PROP_) || '{}') || {}; } catch (e) {}
      Object.keys(b.marcar).forEach(function (k) { var sha = String(b.marcar[k] || ''); if (PUB_WEB_[k] && PUBLICAR_KV_SHA_RE_.test(sha)) { ya[k] = sha; h.push(k); } });
      if (h.length) p.setProperty(PUB_WEB_PROP_, JSON.stringify(ya));
      return h;
    });
    hecho.forEach(function (k) { cupoGithubAnotar_('kv_web', { app_ok: k }); });
    if (b.ok) cupoGithubAnotar_('kv_web', { ok: true });
    return { ok: true, marcadas: hecho };
  }
  if (b.fallo) {
    var malas = (Array.isArray(b.apps) ? b.apps : []).map(String).filter(function (k) { return !!PUB_WEB_[k]; });
    cupoGithubAnotar_('kv_web', { fallo: true, apps: malas, sin_llave: !!b.sin_llave }); return { ok: true };
  }
  return { ok: false, error: 'pedido' };
}
/* Con el cupo alto y GitHub listo, el aviso de una app al unir ya no sube nada desde aquí: le pide a GitHub que lo haga
   (una llamada en vez de una por archivo). Sin aviso, el workflow mira solo cada 30 min. */
function pubWebDespachar_() {
  var r = paraAlmaGh_('POST', '/repos/' + pubSoloDueno_() + '/' + PUB_SOLO_HUB_ + '/dispatches', { event_type: 'publicar-web' });
  return { ok: !!(r && r.code === 204), github: true };
}

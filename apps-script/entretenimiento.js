/* ── El buscador de Entretenimiento (Juan, 17-dic-2026: «si yo pongo una película, me debería de buscar ya sea en Disney Plus,
   en Netflix, en IPTV, en Right Now Media… para ver en cuál hay disponibilidad de esa película y abrir directamente la
   opción para ver esa película»). La pantalla es la de js/alma-tablero.js (entBuscar); la app abre el enlace en su app
   (alma-app EntretenimientoReglas.busqueda).
   La acción de sesión «entretenimiento_buscar» { q }:
   · Busca el título en TMDB (search/multi) y, para los primeros, pregunta sus «watch providers» (los datos son de
     JustWatch: la pantalla lo dice, es la condición de TMDB) en el país de Juan. Solo cuenta la suscripción (flatrate),
     lo gratis y con anuncios: alquilar o comprar no es «disponible».
   · Por título: los servicios de Juan donde está, cada uno con el enlace que lo abre en su app: la búsqueda del servicio
     con el nombre del título (TMDB no da el id de Netflix ni de Disney+).
   · RightNow Media no está en TMDB e IPTV espera a saber qué app usa Juan: van aparte en «otros», siempre.
   · Llave: TMDB_TOKEN (el token de lectura) o TMDB_KEY en las Propiedades del script, nunca en el repo. Sin llave:
     { sinLlave: true } y la pantalla ofrece buscar directo en cada servicio.
   · País: ENT_PAIS (dos letras); sin ella, ES (Juan vive en España: CALENDARIO_ZONA).
   · Caché de 6 h por búsqueda y país. Solo los administradores (es el Tablero). Nunca pide ni guarda contraseñas. ── */
var ENT_SERVICIOS_ = [
  { clave: 'netflix', nombre: 'Netflix', proveedor: /^netflix/i, busca: 'https://www.netflix.com/search?q=' },
  { clave: 'disneyplus', nombre: 'Disney+', proveedor: /^disney(\+|\s*plus)/i, busca: 'https://www.disneyplus.com/search?q=' }
];

function entBuscarApi_(ses, body) {
  body = body || {};
  var adm = ses && ses.email ? adminPorEmail_(ses.email) : null;
  if (!ses || !(esAdminOp_(adm) || areasAdmin_(ses))) return { ok: false, error: 'El Tablero es solo de los administradores.' };
  var q = String(body.q || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (q.length < 2) return { ok: false, error: 'Escribe el nombre de una película o serie.' };
  var pr = PropertiesService.getScriptProperties(), tok = pr.getProperty('TMDB_TOKEN'), key = pr.getProperty('TMDB_KEY');
  var pais = String(pr.getProperty('ENT_PAIS') || 'ES').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2) || 'ES';
  var base = { ok: true, q: q, pais: pais, directo: entBusDirecto_(q), otros: entBusOtros_() };
  if (!tok && !key) return Object.assign(base, { sinLlave: true });
  var cache = CacheService.getScriptCache(), ck = 'entbus:' + pais + ':' + Utilities.base64EncodeWebSafe(q.toLowerCase()).slice(0, 200);
  var c = cache.get(ck); if (c) { try { return JSON.parse(c); } catch (e) {} }
  var r = UrlFetchApp.fetch(entBusUrl_('/search/multi?include_adult=false&language=es-ES&page=1&query=' + encodeURIComponent(q), key, tok), entBusOpc_(tok));
  if (r.getResponseCode() === 401) return Object.assign(base, { ok: false, error: 'La llave de TMDB no sirve: revísala en Ajustes › Llaves.' });
  if (r.getResponseCode() !== 200) return Object.assign(base, { ok: false, error: 'El buscador no contestó. Prueba en un momento.' });
  var lista = [];
  try { lista = (JSON.parse(r.getContentText()).results || []).filter(function (x) { return x && (x.media_type === 'movie' || x.media_type === 'tv'); }).slice(0, 6); } catch (e) { lista = []; }
  var pedidos = lista.map(function (x) { return Object.assign({ url: entBusUrl_('/' + x.media_type + '/' + Number(x.id) + '/watch/providers', key, tok) }, entBusOpc_(tok)); });
  var resp = []; try { resp = pedidos.length ? UrlFetchApp.fetchAll(pedidos) : []; } catch (e) { resp = []; }
  var titulos = lista.map(function (x, i) {
    var nombre = String(x.title || x.name || '').slice(0, 90), fecha = String(x.release_date || x.first_air_date || '');
    var en = [];
    try {
      var p = resp[i] && resp[i].getResponseCode() === 200 ? (JSON.parse(resp[i].getContentText()).results || {})[pais] : null;
      var prov = p ? [].concat(p.flatrate || [], p.free || [], p.ads || []) : [];
      ENT_SERVICIOS_.forEach(function (s) {
        if (prov.some(function (y) { return s.proveedor.test(String(y && y.provider_name || '')); })) en.push({ clave: s.clave, nombre: s.nombre, url: s.busca + encodeURIComponent(nombre) });
      });
    } catch (e) {}
    return { titulo: nombre, anio: /^\d{4}/.test(fecha) ? fecha.slice(0, 4) : '', tipo: x.media_type === 'tv' ? 'Serie' : 'Película', en: en };
  }).filter(function (t) { return t.titulo; });
  titulos.sort(function (a, b) { return (b.en.length ? 1 : 0) - (a.en.length ? 1 : 0); });
  var out = Object.assign(base, { fuente: 'JustWatch', titulos: titulos });
  try { cache.put(ck, JSON.stringify(out), 21600); } catch (e) {}
  return out;
}

function entBusUrl_(ruta, key, tok) {
  return 'https://api.themoviedb.org/3' + ruta + (key && !tok ? (ruta.indexOf('?') < 0 ? '?' : '&') + 'api_key=' + encodeURIComponent(key) : '');
}
function entBusOpc_(tok) {
  var h = { accept: 'application/json' }; if (tok) h.Authorization = 'Bearer ' + tok;
  return { muteHttpExceptions: true, headers: h };
}
/* Sin saber dónde está: buscarlo directo en cada servicio de Juan. */
function entBusDirecto_(q) {
  return ENT_SERVICIOS_.map(function (s) { return { clave: s.clave, nombre: s.nombre, url: s.busca + encodeURIComponent(q) }; });
}
/* Lo que TMDB no sabe: RightNow Media (su biblioteca, a buscar allí) e IPTV (falta saber qué app usa Juan). */
function entBusOtros_() {
  return [{ clave: 'rightnow', nombre: 'RightNow Media', url: 'https://app.rightnowmedia.org/', linea: 'Búscala en su biblioteca' },
    { clave: 'iptv', nombre: 'IPTV', url: '', linea: 'Falta saber qué app usas' }];
}

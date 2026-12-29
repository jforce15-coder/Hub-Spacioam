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
   · Lo que TMDB no sabe (RightNow Media, TV en vivo y los servicios que agregó cada quien) lo pone la pantalla.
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
  var base = { ok: true, q: q, pais: pais };
  if (!tok && !key) return Object.assign(base, { sinLlave: true });
  var cache = CacheService.getScriptCache(), ck = 'entbus:' + pais + ':' + Utilities.base64EncodeWebSafe(q.toLowerCase()).slice(0, 200);
  var c = cache.get(ck); if (c) { try { return JSON.parse(c); } catch (e) {} }
  var r = uf_(entBusUrl_('/search/multi?include_adult=false&language=es-ES&page=1&query=' + encodeURIComponent(q), key, tok), entBusOpc_(tok));
  if (r.getResponseCode() === 401) return Object.assign(base, { ok: false, error: 'La llave de TMDB no sirve: revísala en Ajustes › Llaves.' });
  if (r.getResponseCode() !== 200) return Object.assign(base, { ok: false, error: 'El buscador no contestó. Prueba en un momento.' });
  var lista = [];
  try { lista = (JSON.parse(r.getContentText()).results || []).filter(function (x) { return x && (x.media_type === 'movie' || x.media_type === 'tv'); }).slice(0, 6); } catch (e) { lista = []; }
  var pedidos = lista.map(function (x) { return Object.assign({ url: entBusUrl_('/' + x.media_type + '/' + Number(x.id) + '/watch/providers', key, tok) }, entBusOpc_(tok)); });
  var resp = []; try { resp = pedidos.length ? ufAll_(pedidos) : []; } catch (e) { resp = []; }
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

/* ── Las imágenes de verdad de los estantes (Juan, 29-dic-2026: «no veo imágenes de los programas reales»). La acción de sesión
   «entretenimiento_portadas» → { ok, fotos: { clave: { v: cartel, h: apaisada } } }. La lista es fija (las claves de
   js/alma-estantes.js): la página no manda nada. Un cartel solo cuenta si el nombre es el mismo y el año cuadra: mejor el
   dibujo que el programa equivocado. Los podcasts, de la búsqueda pública de Apple. Caché de 6 h; el aparato, 24 h. ── */
var ENT_PORTADAS_ = {
  bluey: ['Bluey', 2018], stillwater: ['Stillwater', 2020], daniel: ["Daniel Tiger's Neighborhood", 2012], kipper: ['Kipper', 1997],
  miffy: ["Miffy's Adventures Big and Small", 2015], number: ['Numberblocks', 2017], gullah: ['Gullah Gullah Island', 1994],
  friends: ['Friends', 1994], himym: ['How I Met Your Mother', 2005], mork: ['Mork & Mindy', 1978], alf: ['ALF', 1986],
  genio: ['I Dream of Jeannie', 1965], chavo: ['El Chavo del Ocho', 1973]
};
var ENT_PODCASTS_ = { yotod: 'Yoto Daily', gentle: 'Gentle Stoic Minds' };
function entNombre_(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ''); }
function entPortadasApi_(ses) {
  var adm = ses && ses.email ? adminPorEmail_(ses.email) : null;
  if (!ses || !(esAdminOp_(adm) || areasAdmin_(ses))) return { ok: false, error: 'El Tablero es solo de los administradores.' };
  var cache = CacheService.getScriptCache(), c = cache.get('entport:1'); if (c) { try { return JSON.parse(c); } catch (e) {} }
  var pr = PropertiesService.getScriptProperties(), tok = pr.getProperty('TMDB_TOKEN'), key = pr.getProperty('TMDB_KEY');
  var tv = tok || key ? Object.keys(ENT_PORTADAS_) : [], pod = Object.keys(ENT_PODCASTS_), fotos = {}, resp = [];
  var pedidos = tv.map(function (k) { return Object.assign({ url: entBusUrl_('/search/tv?include_adult=false&language=es-ES&page=1&query=' + encodeURIComponent(ENT_PORTADAS_[k][0]), key, tok) }, entBusOpc_(tok)); })
    .concat(pod.map(function (k) { return { url: 'https://itunes.apple.com/search?media=podcast&country=ES&limit=5&term=' + encodeURIComponent(ENT_PODCASTS_[k]), muteHttpExceptions: true }; }));
  try { resp = ufAll_(pedidos); } catch (e) { return { ok: false, error: 'Las imágenes no llegaron esta vez.' }; }
  var lista = function (i) { try { return resp[i].getResponseCode() === 200 ? JSON.parse(resp[i].getContentText()).results || [] : []; } catch (e) { return []; } };
  var ruta = function (p, t) { return /^\/[\w-]+\.(jpg|png)$/.test(p || '') ? 'https://image.tmdb.org/t/p/' + t + p : ''; };
  tv.forEach(function (k, i) {
    var n = entNombre_(ENT_PORTADAS_[k][0]), x = lista(i).filter(function (y) {
      return y && y.poster_path && (entNombre_(y.name) === n || entNombre_(y.original_name) === n) && Math.abs(Number(String(y.first_air_date || '').slice(0, 4)) - ENT_PORTADAS_[k][1]) <= 1; })[0];
    if (x) fotos[k] = { v: ruta(x.poster_path, 'w500'), h: ruta(x.backdrop_path, 'w1280') };
  });
  pod.forEach(function (k, i) {
    var x = lista(tv.length + i).filter(function (y) { return y && entNombre_(y.collectionName) === entNombre_(ENT_PODCASTS_[k]) && /^https:\/\/is\d-ssl\.mzstatic\.com\//.test(y.artworkUrl600 || ''); })[0];
    if (x) fotos[k] = { v: x.artworkUrl600, h: x.artworkUrl600 };
  });
  var out = { ok: true, fotos: fotos };
  try { cache.put('entport:1', JSON.stringify(out), Object.keys(fotos).length ? 21600 : 600); } catch (e) {}   // sin ninguna, 10 min: no se repite en cada apertura
  return out;
}

function entBusUrl_(ruta, key, tok) {
  return 'https://api.themoviedb.org/3' + ruta + (key && !tok ? (ruta.indexOf('?') < 0 ? '?' : '&') + 'api_key=' + encodeURIComponent(key) : '');
}
function entBusOpc_(tok) {
  var h = { accept: 'application/json' }; if (tok) h.Authorization = 'Bearer ' + tok;
  return { muteHttpExceptions: true, headers: h };
}
/* ── Los servicios que cada quien agrega (Juan, 26-dic-2026: «si la persona quiere agregar algo… también lo puede hacer… eso es
   responsabilidad total del usuario»). { action: 'entretenimiento_mios' } → { ok, lista }; con lista: [{ nombre, url }], la guarda.
   En la Propiedad de esa persona (ENTM:<correo>), nunca en el código ni a la vista de otro. Del enlace solo queda el sitio
   (https://dominio/): en la ruta y después de ? o # viajan usuarios y contraseñas. Alma no lo recomienda ni busca en él. ── */
function entMiosLimpio_(lista) {
  var out = [];
  (Array.isArray(lista) ? lista : []).forEach(function (x) {
    var n = String(x && x.nombre || '').replace(/[\s<>]+/g, ' ').trim().slice(0, 24);
    var m = /^https:\/\/((?:[a-z0-9-]+\.)+[a-z]{2,24})(?:[\/?#]\S*)?$/i.exec(String(x && x.url || '').trim());
    if (n && m && out.length < 8) out.push({ nombre: n, url: 'https://' + m[1].toLowerCase() + '/' });
  });
  return out;
}
function entMiosApi_(ses, b) {
  var e = dockQuien_(ses), pr = PropertiesService.getScriptProperties(), v = [];
  if (!e || !(esAdminOp_(adminPorEmail_(e)) || areasAdmin_(ses))) return { ok: false, error: 'El Tablero es solo de los administradores.' };
  if (b && b.lista) { v = entMiosLimpio_(b.lista); pr.setProperty('ENTM:' + e, JSON.stringify(v)); return { ok: true, lista: v }; }
  try { v = JSON.parse(pr.getProperty('ENTM:' + e) || '[]'); } catch (x) {}
  return { ok: true, lista: entMiosLimpio_(v) };
}

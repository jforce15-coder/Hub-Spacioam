/* Worker de Cloudflare «kindle-pantalla»: la puerta de la pantalla de bloqueo del Kindle (#1128 T4).
   Apps Script no puede leer los encabezados de un pedido, y la llave del Kindle va en un encabezado, nunca en la URL.
   Este Worker solo hace de puerta: lee la llave del encabezado X-Kindle-Llave, se la pasa al Hub en el CUERPO de un POST
   de formulario (kpant=1; apps-script/kindlepantalla.js la revisa y dibuja la imagen) y devuelve el PNG. No guarda nada,
   no tiene llaves escritas y no necesita variables. Se pega tal cual en Cloudflare (pasos en kindle/extension/pantalla-spacio/README.md).
   Rutas:
     GET /                  camino A (extensión KUAL): encabezados X-Kindle-Llave, X-Kindle-Bateria, X-Kindle-Cargando,
                            X-Kindle-Modo (opcional), y ?ancho=758&alto=1024 → 200 image/png, o 204 si el modo no lleva imagen
                            (Portada del libro, Apagado). Encabezados de vuelta: X-Modo, X-Actualizado.
                            X-Kindle-Vista: tablero|reposo (opcional, 29-nov) pide esa vista una sola vez sin cambiar el
                            modo guardado (lo usa tablero.sh mientras el Kindle carga). De vuelta también X-Rotar-Tablero y
                            X-Rotar-Arte (minutos).
                            X-Kindle-Horizontal: 1 (opcional, 29-nov, Ronda 3: el complemento de KOReader, que gira la
                            pantalla él mismo) pide el tablero SIN girar (horizontal, w > h); de vuelta X-Horizontal: 1 y
                            X-Tablero-Zonas («inicio:x,y,w,h;libros:…», el menú en píxeles de esa imagen). Sin él, todo
                            igual que antes (X-Horizontal: 0).
     GET /arte              la siguiente obra de Arte (kindlearte.js), con la llave en X-Kindle-Llave y ?ancho&alto: 200
                            image/png = el pie (pantalla blanca con «título · artista · año» abajo) y los encabezados
                            X-Arte-Url y X-Arte-Respaldo (la imagen IIIF del museo, que el Kindle baja directo y SIN llave)
                            y X-Arte-Titulo (codificado). ?json=1 → { url, respaldo, titulo, artista, fecha }. 204 si todavía
                            no hay catálogo.
     POST /accion           (Ronda 5) un botón de Casa o de Música desde KOReader (y, Ronda 10, «Listo» de Mis temas de la
                            Lectura: {accion:"lectura_temas", z: máscara hexadecimal de los temas marcados}): {accion:"casa", z, t (boleto de 8
                            hexadecimales que vino con la imagen en X-Boleto)} o {accion:"musica", control: anterior|play|pausa|
                            siguiente}, con la llave en X-Kindle-Llave → JSON { ok, texto | error, refrescar, boleto, cambio }:
                            boleto (8 hexadecimales) es el nuevo para los mismos dispositivos de Casa; refrescar: true pide
                            bajar Casa otra vez (el boleto venció o la lista cambió; no se mandó nada). z (Ronda 6 · Casa C) es
                            la zona tocada: «d3e» (dispositivo 3 del boleto + e/a/m/s/r/z/x; «d3c4» = el color 4 de la
                            paleta fija, Ronda 7) o «revisar»/«actualizar»
                            (preguntarle a Google el estado; sin boleto); cambio: true = el estado cambió, bajar Casa otra vez.
                            X-Kindle-Vista también acepta spacio, casa, musica, lectura, familia, ciudades y configurar (el QR
                            de la configuración en el celular de un Kindle de familia, #1170 T4) (con X-Boleto en Casa
                            y X-Casa-Firmas: la huella corta de cada dispositivo, «a1b2c3,…», para reconocerlo si la lista
                            cambia). En Casa, X-Kindle-Casa (opcional: p0…p9, vista, pgant, pgsig, col<n>) cambia la pestaña, la
                            vista, la página o abre los colores de una luz antes de dibujar (no manda nada a la casa); de vuelta,
                            X-Casa-Revisar: 1 pide corregir el estado en segundo plano (POST /accion con z «revisar»).
     GET /lectura.epub      (Ronda 7) la Lectura de la semana en EPUB para KOReader, con la llave en X-Kindle-Llave y,
                            opcional, X-Lectura-Tengo (la versión que el Kindle ya tiene, 14 cifras): 200
                            application/epub+zip con X-Lectura-Version y X-Lectura-Fecha («29-nov-2026»), 304 si ya la
                            tiene, 204 si todavía no hay ninguna guardada (lectura.js, lecturaParaKindle_).
                            En la vista lectura, X-Kindle-Lectura (opcional: t<n> o t<n>p<m>) pide un tema y su página
                            (no manda nada a ningún lado) y de vuelta llega X-Lectura-Version.
                            Ronda 8 · Revista: X-Kindle-Lectura también acepta e<n> (el índice de la edición n), t<n>k<m> (la
                            página de la pieza m), a<p> (el archivo) y q<p>_<palabras> (la búsqueda: solo a-z, 0-9 y _, hasta
                            40); de vuelta X-Lectura-Fotos («versión.tema.pieza:x,y,w,h;…», hasta 8): los huecos de las fotos.
                            Leer completo (30-nov-2026): t<n>k<m>c<p> pide la página p del texto completo de la pieza m.
                            Mis temas (Ronda 10): mt (los temas marcados) o mt<hex> (otra selección, sin guardar; hasta 5
                            hexadecimales). «Listo» va por POST /accion con {accion:"lectura_temas", z:<hex>}.
                            Todos los temas (1-dic-2026): n o e<n>n (todos los temas de la edición, «N temas más ›»).
     GET /lectura/foto/<versión>/<tema>/<pieza>.jpg  (Ronda 8) la foto de una pieza de una edición GUARDADA, con la llave en
                            X-Kindle-Llave: el Worker le pide la dirección al Hub (op «lectura_foto»: solo fotos de ediciones
                            guardadas), la baja él (http/https, sin usuario, sin IP ni localhost) y solo deja pasar JPEG o PNG
                            de 1,5 KB a 3 MB → 200 image/jpeg|png o 404. El Kindle nunca manda una dirección: no es un proxy abierto.
                            Decisión 002 (docs/decisiones/002-worker-kindle-sin-proxy.md).
     GET /lectura/mapa      (Ronda 9 · Lectura sin internet, 30-nov-2026) con la llave en X-Kindle-Llave → JSON { ok, version,
                            n, archivo, ediciones: [{ n, v, temas: [[páginas, [inicio de cada pieza], [páginas del texto
                            completo]?]], fotos: [[tema, pieza]] }] } (lectura.js, lecturaMapa_): solo números y versiones de
                            14 cifras (lo demás no pasa). Lo que el Kindle guarda para leer sin internet.
     GET /lectura/lote      (Ronda 9) varias páginas de la Lectura en un pedido (lo que el Kindle guarda en segundo plano):
                            X-Kindle-Llave y X-Lectura-Navs («t0p0,t0p1,…», hasta 6; «-» = el índice; nunca una búsqueda) y
                            ?ancho&alto → 200 application/octet-stream: «LOTE1\n» y, por página, la línea
                            «nav\tversión\tzonas\tfotos\tbytes\n» y el PNG (solo zonas, fotos y versión con la forma de
                            siempre). Un solo pedido al Hub por lote (op «lectura_lote»). Nota: la caché de Cloudflare
                            (Cache API) no guarda nada en *.workers.dev, por eso el ahorro está en el lote y en el Kindle.
     POST /libros/clasificar  (29-nov, Ronda 3) el complemento de KOReader manda {libros:[{id,t,a}]} (solo título y autor
                            de cada libro, con un id corto; hasta 60 KB) con la llave en X-Kindle-Llave (y X-Kindle-Forzar: 1
                            para «Reclasificar»); el Hub (kindlelibros.js) devuelve JSON { ok, huella, ia, listas, filas,
                            coleccion }.
     POST /libros/portadas  (29-nov, Ronda 7 · Portadas oficiales) {libros:[{id,t,a,isbn}]} de hasta 20 (solo título,
                            autor e ISBN; hasta 30 KB) con la llave en X-Kindle-Llave (y X-Kindle-Forzar: 1 para «Buscar
                            portada otra vez») → el Hub (kindleportadas.js) busca en Open Library y Google Books → JSON
                            { ok, portadas: [{ id, img: "ol:<n>"|"gb:<id>"|"", error? }] }.
     GET /libros/portada/ol/<n>.jpg | /libros/portada/gb/<id>.jpg  la imagen de esa portada, bajada aquí de
                            covers.openlibrary.org o books.google.com (el Kindle no habla con otros hosts; la dirección la
                            arma el Worker, nunca el Kindle), con la llave en X-Kindle-Llave → 200 image/jpeg|png o 404.
     GET /libros/mios       (#1170 T7 · Mis libros de un Kindle de familia) con la llave en X-Kindle-Llave → el Hub
                            (kindlemislibros.js) lista SOLO la carpeta de Drive de ese Kindle → JSON { ok, carpeta, libros:
                            [{ id, n (nombre limpio: .epub, .pdf o .mobi), b (bytes) }] } (lo que no tiene esa forma no pasa).
     GET /libros/mio/<id>   un pedazo de ese libro (hasta 2 MB), con la llave en X-Kindle-Llave y X-Libro-Desde (el byte
                            desde el que sigue): el Hub lo baja de Drive solo si ese id está en la carpeta de ESA llave (el
                            Kindle nunca manda una dirección: decisión 002) → 200 application/octet-stream con X-Libro-Desde y
                            X-Libro-Total, o el error del Hub (404 si no está, 415 si no es un libro).
     POST /emparejar        (#1170 T2 · emparejar el tablero desde el Kindle) SIN llave: {"parte": 32 hexadecimales que inventó
                            el Kindle} → el Hub (kindleemparejar.js) le da un código de 6 dígitos y su sal → JSON { ok, codigo,
                            sal, vence (segundos), cada (segundos) }. Lo que no tiene esa forma no pasa.
     GET /emparejar/estado  con la llave que armó el Kindle (kdl_ + parte + sal) en X-Kindle-Llave → JSON { ok, estado:
                            esperando|vencido|listo, codigo?, vence?, cada?, menu? (con «listo»: el menú de su perfil) }. Hasta
                            que el administrador principal aprueba el código en Ajustes → Kindle, esa llave no abre nada.
                            En el tablero (X-Horizontal: 1) llega también X-Tablero-Menu: el menú del perfil («id:etiqueta;…»,
                            cada etiqueta en %XX) para lo que dibuja el propio Kindle.
     GET /api/display       camino B (KOReader con el plugin de TRMNL apuntando a este Worker, «BYOS»): la llave en el
                            encabezado Access-Token → JSON { image_url, filename, refresh_rate }. La imagen se baja de
     GET /imagen/<boleto>.png  con un boleto de un solo uso que vence a los 2 minutos (nunca con la llave). */
const HUB = 'https://script.google.com/macros/s/AKfycbycTV0MsPWym02-ZcbpBBtwg9-WLw8dK9SAEDBslPd_9mgmizPQJS4-B_Q4uEkTWFqQ/exec';
const LLAVE_OK = /^kdl_[a-f0-9]{64}$/;
/* Las zonas táctiles (ktZonasMenu_ y kmZonas_): «id:x,y,w,h;…», hasta 80 (Casa con los 8 colores de dos luces). Se
   revisan UNA POR UNA (Juan, 4-dic-2026: «el botón de settings no funciona»): antes una sola zona con otra forma (la «n»
   de «N temas más» de la Lectura, de una letra) tiraba el encabezado entero y esa pantalla quedaba sin ningún botón, ni
   el menú. Ahora la zona rara se queda fuera y las demás pasan. Ids de 1 a 12 letras o números. */
const ZONA_OK = /^[a-z][a-z0-9]{0,11}:\d{1,4},\d{1,4},\d{1,4},\d{1,4}$/;
const zonasLimpias = z => String(z || '').split(';').filter(x => ZONA_OK.test(x)).slice(0, 80).join(';');
const FIRMAS_OK = /^[0-9a-f]{6}(,[0-9a-f]{6}){0,15}$/;   // kmFirma_ de los dispositivos de Casa (kindlewidgets.js)
const CASA_Z_OK = /^(d\d{1,2}([eamsrzx]|c[0-7])|revisar|actualizar)$/;   // las zonas de Casa que mandan algo (kindleacciones.js; c0…c7 = un color de la paleta fija)
const CASA_NAV_OK = /^(p\d|vista|pgant|pgsig|col\d{1,2})$/;   // las que solo cambian lo que se ve (kmCasaUi_; col3 = abrir los colores de la luz 3)
const PORTADA_OK = /^(ol:\d{1,10}|gb:[A-Za-z0-9_-]{8,16})$/;   // las portadas oficiales que el Worker sabe bajar (kindleportadas.js)
const MENU_OK = /^[a-z]{3,10}:[A-Za-z0-9%._-]{1,90}(;[a-z]{3,10}:[A-Za-z0-9%._-]{1,90}){0,15}$/;   // kpfMenuTexto_ (kindleperfil.js): el menú del perfil
const VISTAS_OK = /^(tablero|reposo|spacio|casa|musica|lectura|familia|ciudades|configurar|menu)$/;   // KP_VISTAS_ (las pantallas del menú, Ronda 5; configurar = el QR de la configuración en el celular, #1170 T4; menu = la tira del menú de Libros, Enfoque y Ajustes, 5-dic-2026)
const TIRA_OK = /^(libros|enfoque|ajustes)$/;   // X-Kindle-Menu: qué botón va marcado en la tira (kpMenuTira_ en el Hub)
// El diagnóstico del Kindle (Comun.diag del complemento): la última búsqueda de actualización, la red y los últimos toques.
// Solo minúsculas, números y = : ; , @ . _ - y espacios, hasta 300; si no, no se manda (el Hub lo vuelve a revisar).
const DIAG_OK = /^[a-z0-9 =:;,@._-]{1,300}$/;
const diagKindle = r => { const d = String(r.headers.get('X-Kindle-Diag') || ''); return DIAG_OK.test(d) ? d : ''; };
// Lectura (Ronda 7): el tema y la página que se ven, y la versión y la fecha del EPUB.
// Ronda 8 · Revista: también la edición (e<n>), la pieza (k<m>), el archivo (a<p>) y la búsqueda (q<p>_<palabras>); lecturaNavOk_ en el Hub.
// Leer completo (30-nov-2026): t<n>k<m>c<p> = la página p del texto completo de la pieza m.
const LECTURA_NAV_OK = /^(?:(?:e\d{1,3})?t\d{1,2}(?:p\d{1,3}|k\d{1,2}(?:c\d{1,3})?)?|e\d{1,3}|a\d{1,3}|q\d{1,3}_[a-z0-9_]{1,40}|mt[0-9a-f]{0,5}|(?:e\d{1,3})?n)$/, LECTURA_VER_OK = /^\d{14}$/, LECTURA_FECHA_OK = /^\d{1,2}-[a-z]{3}-\d{4}$/;
const LECTURA_FOTOS_OK = /^\d{14}\.\d{1,2}\.\d{1,2}:\d{1,4},\d{1,4},\d{1,4},\d{1,4}(;\d{14}\.\d{1,2}\.\d{1,2}:\d{1,4},\d{1,4},\d{1,4},\d{1,4}){0,7}$/;
const LIBRO_ID_OK = /^[A-Za-z0-9_-]{20,80}$/, LIBRO_NOMBRE_OK = /^[^\x00-\x1f\x7f\/\\:*?"<>|.][^\x00-\x1f\x7f\/\\:*?"<>|]{0,90}\.(epub|pdf|mobi)$/;   // Mis libros (#1170 T7, kindlemislibros.js)
const LIBRO_MAX = 60 * 1024 * 1024, LIBRO_PARTE_MAX = 2 * 1024 * 1024, LIBROS_MAX = 200;
const FOTO_MAX = 3000000;   // lo que el Kindle decodifica sin apuro
const LOTE_MAX = 6;   // páginas por lote (KP_LOTE_MAX_ del Hub)
/* El mapa de la Lectura (Ronda 9), limpio: solo enteros chicos y versiones de 14 cifras, con los tamaños de siempre. */
function mapaLimpio(j) {
  const ent = (x, max) => (Number.isInteger(x) && x >= 0 && x <= max ? x : 0);
  const lista = (l, n, f) => (Array.isArray(l) ? l.slice(0, n).map(f) : []);
  const eds = (Array.isArray(j.ediciones) ? j.ediciones : []).slice(0, 9)
    .filter(e => e && LECTURA_VER_OK.test(String(e.v || '')) && Number.isInteger(e.n) && e.n > 0 && e.n < 1000)
    .map(e => ({ n: e.n, v: String(e.v),
      temas: lista(e.temas, 10, t => { t = Array.isArray(t) ? t : []; const o = [ent(t[0], 999), lista(t[1], 8, x => ent(x, 999))]; if (Array.isArray(t[2])) o.push(lista(t[2], 8, x => ent(x, 999))); return o; }),
      fotos: (Array.isArray(e.fotos) ? e.fotos : []).filter(f => Array.isArray(f) && Number.isInteger(f[0]) && Number.isInteger(f[1]) && f[0] >= 0 && f[0] < 100 && f[1] >= 0 && f[1] < 100).slice(0, 64).map(f => [f[0], f[1]]) }));
  const version = LECTURA_VER_OK.test(String(j.version || '')) ? String(j.version) : '';
  return { ok: true, version, n: version && Number.isInteger(j.n) && j.n > 0 && j.n < 1000 ? j.n : 0, archivo: ent(j.archivo, 999), ediciones: version ? eds : [] };
}
const enc = new TextEncoder();
/* Una dirección de foto que vino del Hub: http(s), sin usuario ni contraseña, sin IP ni nombres internos. */
function fotoUrlOk(u) {
  let x; try { x = new URL(String(u || '')); } catch (e) { return false; }
  return /^https?:$/.test(x.protocol) && !x.username && !x.password && String(u).length <= 400 && /\.[a-z]{2,}$/i.test(x.hostname)
    && !/^(localhost|.*\.local|.*\.internal)$/i.test(x.hostname) && !/^[\d.]+$|^\[/.test(x.hostname) && (!x.port || /^(80|443)$/.test(x.port));
}
// Solo imágenes IIIF del Art Institute of Chicago (Arte): nada más llega al Kindle como dirección para bajar.
const IIIF_OK = /^(https:\/\/www\.artic\.edu\/iiif\/2\/[0-9a-f-]{36}\/full\/!\d{3,4},\d{3,4}\/(0|90)\/(gray|default)\.jpg|https:\/\/hub\.spacioam\.com\/arte\/[0-9a-f-]{36}\.png)$/;   // 29-nov: la obra ya lista desde el Hub

async function alHub(campos) {
  const r = await fetch(HUB, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(Object.assign({ kpant: '1' }, campos)).toString(), redirect: 'follow' });
  try { return await r.json(); } catch (e) { return { ok: false, estado: 502, error: 'El Hub no respondió bien (' + r.status + ').' }; }
}
function texto(t, status, extra) { return new Response(t + '\n', { status, headers: Object.assign({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }, extra || {}) }); }
function png(b64, extra) {
  const bin = atob(b64), b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return new Response(b, { status: 200, headers: Object.assign({ 'Content-Type': 'image/png', 'Cache-Control': 'no-store' }, extra || {}) });
}
const num = (v, def) => (/^\d{1,4}$/.test(String(v || '')) ? String(v) : def);
// La versión del tablero que tiene el Kindle (la de la actualización automática): el Hub la muestra por Kindle para
// comprobar que cada cambio llegó a todos (Juan, 2-dic-2026). Solo dígitos; si no viene, nada.
const versionKindle = r => num(r.headers.get('X-Kindle-Version'), '');
const entero = (v, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : 0);

export default {
  async fetch(request) {
    const url = new URL(request.url);
    // La llave nunca viaja en la URL: si alguien la pone ahí, no se usa y se avisa.
    if (/kdl_|llave|token/i.test(url.search)) return texto('La llave va en el encabezado X-Kindle-Llave, nunca en la URL.', 400);

    if (url.pathname === '/accion') {
      if (request.method !== 'POST') return texto('Solo POST.', 405);
      const llave = request.headers.get('X-Kindle-Llave') || '';
      if (!LLAVE_OK.test(llave)) return Response.json({ ok: false, error: 'Falta la llave de la pantalla en el encabezado X-Kindle-Llave.' }, { status: 401 });
      let b = {}; try { b = JSON.parse((await request.text()).slice(0, 500)) || {}; } catch (e) { b = {}; }
      const accion = /^(casa|musica|lectura_temas|idioma)$/.test(String(b.accion || '')) ? String(b.accion) : '';
      if (!accion) return Response.json({ ok: false, error: 'Esa acción no existe.' }, { status: 400 });
      const campos = { op: 'accion', llave, accion };
      if (accion === 'casa') { campos.z = CASA_Z_OK.test(String(b.z || '')) ? String(b.z) : ''; campos.t = /^[a-f0-9]{8}$/.test(String(b.t || '')) ? String(b.t) : ''; }
      else if (accion === 'idioma') campos.i = /^(es|en)$/.test(String(b.i || '')) ? String(b.i) : '';   // 9-dic-2026: Ajustes → Idioma · Language
      else if (accion === 'lectura_temas') campos.z = /^[0-9a-f]{1,5}$/.test(String(b.z || '')) ? String(b.z) : '';   // Ronda 10 · Mis temas: los marcados (máscara)
      else campos.control = /^(anterior|play|pausa|siguiente)$/.test(String(b.control || '')) ? String(b.control) : '';
      const j = await alHub(campos);
      const o = j.ok ? { ok: true, texto: String(j.texto || 'Listo.'), cambio: j.cambio === true } : { ok: false, error: String(j.error || 'No se pudo: el Hub no respondió, prueba otra vez.'), refrescar: j.refrescar === true };
      if (/^[a-f0-9]{8}$/.test(String(j.boleto || ''))) o.boleto = String(j.boleto);   // el boleto nuevo de Casa
      return Response.json(o, { status: j.ok ? 200 : (j.estado || 502), headers: { 'Cache-Control': 'no-store' } });
    }

    /* #1170 T2 · Emparejar el tablero: sin llave solo se pide un código (con la parte del Kindle); el Hub pone los topes. */
    if (url.pathname === '/emparejar') {
      if (request.method !== 'POST') return texto('Solo POST.', 405);
      let b = {}; try { b = JSON.parse((await request.text()).slice(0, 300)) || {}; } catch (e) { b = {}; }
      const parte = /^[a-f0-9]{32}$/.test(String(b.parte || '')) ? String(b.parte) : '';
      if (!parte) return Response.json({ ok: false, error: 'Falta la parte del Kindle.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
      const j = await alHub({ op: 'emparejar_pedir', parte });
      if (!j.ok || !/^\d{6}$/.test(String(j.codigo || '')) || !/^[a-f0-9]{32}$/.test(String(j.sal || ''))) return Response.json({ ok: false, error: String(j.error || 'No se pudo: prueba otra vez.').slice(0, 160) }, { status: j.ok ? 502 : (j.estado || 502), headers: { 'Cache-Control': 'no-store' } });
      return Response.json({ ok: true, codigo: String(j.codigo), sal: String(j.sal), vence: entero(j.vence, 600), cada: entero(j.cada, 60) || 5 }, { headers: { 'Cache-Control': 'no-store' } });
    }

    if (url.pathname === '/libros/clasificar') {
      if (request.method !== 'POST') return texto('Solo POST.', 405);
      const llave = request.headers.get('X-Kindle-Llave') || '';
      if (!LLAVE_OK.test(llave)) return Response.json({ ok: false, error: 'Falta la llave de la pantalla en el encabezado X-Kindle-Llave.' }, { status: 401 });
      const cuerpo = await request.text();
      if (cuerpo.length > 60000) return Response.json({ ok: false, error: 'Demasiados libros (máximo 60 KB).' }, { status: 413 });
      const j = await alHub({ op: 'libros', llave, libros: cuerpo, forzar: request.headers.get('X-Kindle-Forzar') === '1' ? '1' : '0' });
      if (!j.ok) return Response.json({ ok: false, error: j.error || 'No se pudo.' }, { status: j.estado || 502 });
      return Response.json({ ok: true, huella: String(j.huella || ''), ia: !!j.ia, listas: Array.isArray(j.listas) ? j.listas : [], filas: Array.isArray(j.filas) ? j.filas : [], coleccion: j.coleccion || null },
        { headers: { 'Cache-Control': 'no-store' } });
    }

    /* Portadas oficiales (Ronda 7): la búsqueda va al Hub; la imagen se baja aquí, solo de los dos hosts y con la forma de la lista. */
    if (url.pathname === '/libros/portadas') {
      if (request.method !== 'POST') return texto('Solo POST.', 405);
      const llave = request.headers.get('X-Kindle-Llave') || '';
      if (!LLAVE_OK.test(llave)) return Response.json({ ok: false, error: 'Falta la llave de la pantalla en el encabezado X-Kindle-Llave.' }, { status: 401 });
      const cuerpo = await request.text();
      if (cuerpo.length > 30000) return Response.json({ ok: false, error: 'Demasiados libros (máximo 20, 30 KB).' }, { status: 413 });
      const j = await alHub({ op: 'portadas', llave, libros: cuerpo, forzar: request.headers.get('X-Kindle-Forzar') === '1' ? '1' : '0' });
      if (!j.ok) return Response.json({ ok: false, error: j.error || 'No se pudo.' }, { status: j.estado || 502 });
      const portadas = (Array.isArray(j.portadas) ? j.portadas : []).filter(p => p && /^[a-z0-9]{6,16}$/.test(String(p.id || ''))).slice(0, 20)
        .map(p => { const o = { id: String(p.id), img: PORTADA_OK.test(String(p.img || '')) ? String(p.img) : '' }; if (p.error === true) o.error = true; return o; });
      return Response.json({ ok: true, portadas }, { headers: { 'Cache-Control': 'no-store' } });
    }
    const portada = /^\/libros\/portada\/(ol|gb)\/(\d{1,10}|[A-Za-z0-9_-]{8,16})\.jpg$/.exec(url.pathname);
    if (portada) {
      if (request.method !== 'GET') return texto('Solo GET.', 405);
      if (!LLAVE_OK.test(request.headers.get('X-Kindle-Llave') || '')) return texto('Falta la llave de la pantalla en el encabezado X-Kindle-Llave.', 401);
      if (!PORTADA_OK.test(portada[1] + ':' + portada[2])) return texto('No existe.', 404);
      const fuentes = portada[1] === 'ol' ? ['https://covers.openlibrary.org/b/id/' + portada[2] + '-L.jpg?default=false']
        : ['https://books.google.com/books/publisher/content/images/frontcover/' + portada[2] + '?fife=w600-h900&source=gbs_api',
          'https://books.google.com/books/content?id=' + portada[2] + '&printsec=frontcover&img=1&zoom=1&source=gbs_api'];
      for (const f of fuentes) {
        let r = null; try { r = await fetch(f, { cf: { cacheTtl: 2592000, cacheEverything: true } }); } catch (e) { r = null; }
        const tipo = r ? String(r.headers.get('Content-Type') || '') : '';
        if (!r || r.status !== 200 || !/^image\/(jpeg|png)/.test(tipo)) continue;
        const b = await r.arrayBuffer();
        if (b.byteLength < 1500 || b.byteLength > 3000000) continue;   // un «sin imagen» de 1 píxel, o algo que no es una portada
        return new Response(b, { status: 200, headers: { 'Content-Type': tipo.split(';')[0], 'Cache-Control': 'public, max-age=2592000' } });
      }
      return texto('Sin portada.', 404);
    }

    /* #1170 T7 · Mis libros: la lista de SU carpeta y cada libro por partes. Solo ids; la dirección la arma el Hub. */
    if (url.pathname === '/libros/mios') {
      if (request.method !== 'GET') return texto('Solo GET.', 405);
      const llave = request.headers.get('X-Kindle-Llave') || '';
      if (!LLAVE_OK.test(llave)) return Response.json({ ok: false, error: 'Falta la llave de la pantalla en el encabezado X-Kindle-Llave.' }, { status: 401 });
      const j = await alHub({ op: 'libros_mios', llave });
      if (!j.ok) return Response.json({ ok: false, error: String(j.error || 'No se pudo.').slice(0, 160) }, { status: j.estado || 502, headers: { 'Cache-Control': 'no-store' } });
      const libros = (Array.isArray(j.libros) ? j.libros : []).filter(x => x && LIBRO_ID_OK.test(String(x.id || '')) && LIBRO_NOMBRE_OK.test(String(x.n || '')) && Number.isInteger(x.b) && x.b > 0 && x.b <= LIBRO_MAX)
        .slice(0, LIBROS_MAX).map(x => ({ id: String(x.id), n: String(x.n), b: x.b }));
      return Response.json({ ok: true, carpeta: j.carpeta === true, libros }, { headers: { 'Cache-Control': 'no-store' } });
    }
    const mio = /^\/libros\/mio\/([A-Za-z0-9_-]{20,80})$/.exec(url.pathname);
    if (mio) {
      if (request.method !== 'GET') return texto('Solo GET.', 405);
      const llave = request.headers.get('X-Kindle-Llave') || '';
      if (!LLAVE_OK.test(llave)) return texto('Falta la llave de la pantalla en el encabezado X-Kindle-Llave.', 401);
      const d = String(request.headers.get('X-Libro-Desde') || '0'), desde = /^\d{1,9}$/.test(d) ? Number(d) : -1;
      if (desde < 0 || desde >= LIBRO_MAX) return texto('X-Libro-Desde raro.', 400);
      const j = await alHub({ op: 'libro_parte', llave, libro: mio[1], desde: String(desde) });
      if (!j.ok) return texto(String(j.error || 'No se pudo.').slice(0, 160), j.estado || 502);
      let b; try { const bin = atob(String(j.parte || '')); b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); } catch (e) { b = null; }
      const total = Number.isInteger(j.total) && j.total > 0 && j.total <= LIBRO_MAX ? j.total : 0;
      if (!b || !b.length || b.length > LIBRO_PARTE_MAX || j.desde !== desde || !total || desde + b.length > total) return texto('El Hub no mandó bien el libro.', 502);
      return new Response(b, { status: 200, headers: { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Libro-Desde': String(desde), 'X-Libro-Total': String(total) } });
    }

    if (request.method !== 'GET') return texto('Solo GET.', 405);

    const boleto = /^\/imagen\/([a-f0-9]{32})\.png$/.exec(url.pathname);
    if (boleto) {
      const j = await alHub({ op: 'recoger', boleto: boleto[1] });
      return j.ok && j.png ? png(j.png) : texto(j.error || 'No está.', j.estado || 404);
    }

    if (url.pathname === '/api/display') {
      const llave = request.headers.get('Access-Token') || request.headers.get('X-Kindle-Llave') || '';
      if (!LLAVE_OK.test(llave)) return Response.json({ status: 500, error: 'Falta la llave de la pantalla en Access-Token.' }, { status: 401 });
      const j = await alHub({ op: 'boleto', llave, ancho: num(request.headers.get('Width'), '758'), alto: num(request.headers.get('Height'), '1024'),
        bateria: num(request.headers.get('X-Kindle-Bateria'), ''), cargando: request.headers.get('X-Kindle-Cargando') === '1' ? '1' : '0', version: versionKindle(request) });
      if (!j.ok) return Response.json({ status: 500, error: j.error || 'No se pudo.' }, { status: j.estado || 502 });
      const cada = (j.renovar && j.renovar.bateria ? j.renovar.bateria : 30) * 60;
      if (!j.boleto) return Response.json({ status: 202, refresh_rate: cada, modo: j.modo });
      return Response.json({ status: 0, image_url: url.origin + '/imagen/' + j.boleto + '.png', filename: 'spacio-' + j.modo + '-' + String(j.actualizado || '').replace(':', ''), refresh_rate: cada, update_firmware: false });
    }

    if (url.pathname === '/emparejar/estado') {
      const llave = request.headers.get('X-Kindle-Llave') || '';
      if (!LLAVE_OK.test(llave)) return Response.json({ ok: false, error: 'Falta la llave del Kindle en el encabezado X-Kindle-Llave.' }, { status: 401 });
      const j = await alHub({ op: 'emparejar_estado', llave });
      if (!j.ok) return Response.json({ ok: false, error: String(j.error || 'No se pudo.').slice(0, 160) }, { status: j.estado || 502, headers: { 'Cache-Control': 'no-store' } });
      const estado = /^(esperando|listo|vencido)$/.test(String(j.estado || '')) ? String(j.estado) : 'vencido', o = { ok: true, estado };
      if (estado === 'esperando' && /^\d{6}$/.test(String(j.codigo || ''))) Object.assign(o, { codigo: String(j.codigo), vence: entero(j.vence, 600), cada: entero(j.cada, 60) || 5 });
      if (estado === 'listo' && MENU_OK.test(String(j.menu || ''))) o.menu = String(j.menu);
      return Response.json(o, { headers: { 'Cache-Control': 'no-store' } });
    }

    /* Ronda 8 · Revista: la foto de una pieza guardada. La dirección la dice el Hub; el Kindle solo nombra la pieza. */
    const foto = /^\/lectura\/foto\/(\d{14})\/(\d{1,2})\/(\d{1,2})\.jpg$/.exec(url.pathname);
    if (foto) {
      if (!LLAVE_OK.test(request.headers.get('X-Kindle-Llave') || '')) return texto('Falta la llave de la pantalla en el encabezado X-Kindle-Llave.', 401);
      const j = await alHub({ op: 'lectura_foto', llave: request.headers.get('X-Kindle-Llave'), tengo: foto[1], t: foto[2], i: foto[3] });
      if (!j.ok || !fotoUrlOk(j.url)) return texto('Sin foto.', j.ok ? 404 : (j.estado || 404));
      let r = null; try { r = await fetch(j.url, { headers: { Accept: 'image/jpeg,image/png;q=0.9' }, redirect: 'follow', cf: { cacheTtl: 2592000, cacheEverything: true } }); } catch (e) { r = null; }
      if (!r || r.status !== 200 || Number(r.headers.get('Content-Length') || 0) > FOTO_MAX) return texto('Sin foto.', 404);
      const b = new Uint8Array(await r.arrayBuffer());
      const jpg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff, png8 = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
      if (!(jpg || png8) || b.byteLength < 1500 || b.byteLength > FOTO_MAX) return texto('Sin foto.', 404);
      return new Response(b, { status: 200, headers: { 'Content-Type': jpg ? 'image/jpeg' : 'image/png', 'Cache-Control': 'public, max-age=2592000' } });
    }

    /* Ronda 9 · Lectura sin internet: el mapa (qué guardar) y el lote (varias páginas en un pedido al Hub). */
    if (url.pathname === '/lectura/mapa') {
      const llave = request.headers.get('X-Kindle-Llave') || '';
      if (!LLAVE_OK.test(llave)) return texto('Falta la llave de la pantalla en el encabezado X-Kindle-Llave.', 401);
      const j = await alHub({ op: 'lectura_mapa', llave });
      if (!j.ok) return texto(j.error || 'No se pudo.', j.estado || 502);
      return Response.json(mapaLimpio(j), { headers: { 'Cache-Control': 'no-store' } });
    }
    if (url.pathname === '/lectura/lote') {
      const llave = request.headers.get('X-Kindle-Llave') || '';
      if (!LLAVE_OK.test(llave)) return texto('Falta la llave de la pantalla en el encabezado X-Kindle-Llave.', 401);
      const navs = [];
      String(request.headers.get('X-Lectura-Navs') || '').split(',').slice(0, LOTE_MAX).forEach(n => { if ((n === '-' || (LECTURA_NAV_OK.test(n) && n[0] !== 'q')) && !navs.includes(n)) navs.push(n); });
      if (!navs.length) return texto('Faltan las páginas (X-Lectura-Navs).', 400);
      const j = await alHub({ op: 'lectura_lote', llave, navs: navs.join(','), ancho: num(url.searchParams.get('ancho'), '758'), alto: num(url.searchParams.get('alto'), '1024'),
        bateria: num(request.headers.get('X-Kindle-Bateria'), ''), cargando: request.headers.get('X-Kindle-Cargando') === '1' ? '1' : '0', version: versionKindle(request) });
      if (!j.ok) return texto(j.error || 'No se pudo.', j.estado || 502);
      const version = LECTURA_VER_OK.test(String(j.lectura || '')) ? String(j.lectura) : '', partes = [enc.encode('LOTE1\n')];
      let n = 0;
      for (const pg of (Array.isArray(j.paginas) ? j.paginas : []).slice(0, LOTE_MAX)) {
        const nav = pg && pg.nav === '' ? '-' : String(pg && pg.nav || '');
        if (!navs.includes(nav) || typeof pg.png !== 'string') continue;
        let b; try { const bin = atob(pg.png); b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); } catch (e) { continue; }
        if (!(b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47)) continue;
        const zonas = zonasLimpias(pg.zonas), fotos = LECTURA_FOTOS_OK.test(String(pg.fotos || '')) ? String(pg.fotos) : '';
        partes.push(enc.encode([nav, version, zonas, fotos, b.length].join('\t') + '\n'), b);
        n++;
      }
      if (!n) return texto('El Hub no mandó las páginas.', 502);
      const total = partes.reduce((a, x) => a + x.length, 0), out = new Uint8Array(total);
      let k = 0; for (const x of partes) { out.set(x, k); k += x.length; }
      return new Response(out, { status: 200, headers: { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Lectura-Version': version } });
    }

    if (url.pathname === '/lectura.epub') {
      const llave = request.headers.get('X-Kindle-Llave') || '';
      if (!LLAVE_OK.test(llave)) return texto('Falta la llave de la pantalla en el encabezado X-Kindle-Llave.', 401);
      const tengo = String(request.headers.get('X-Lectura-Tengo') || '');
      const j = await alHub({ op: 'lectura', llave, tengo: LECTURA_VER_OK.test(tengo) ? tengo : '' });
      if (!j.ok) return texto(j.error || 'No se pudo.', j.estado || 502);
      if (!LECTURA_VER_OK.test(String(j.version || ''))) return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
      const extra = { 'Cache-Control': 'no-store', 'X-Lectura-Version': String(j.version) };
      if (LECTURA_FECHA_OK.test(String(j.fecha || ''))) extra['X-Lectura-Fecha'] = String(j.fecha);
      if (j.igual === true) return new Response(null, { status: 304, headers: extra });
      if (!j.epub) return texto('El Hub no mandó el libro.', 502);
      const bin = atob(String(j.epub)), b = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
      if (!(b[0] === 0x50 && b[1] === 0x4b && b[2] === 3 && b[3] === 4)) return texto('El Hub no mandó un EPUB.', 502);
      return new Response(b, { status: 200, headers: Object.assign({ 'Content-Type': 'application/epub+zip' }, extra) });
    }

    if (url.pathname === '/arte') {
      const llave = request.headers.get('X-Kindle-Llave') || '';
      if (!LLAVE_OK.test(llave)) return texto('Falta la llave de la pantalla en el encabezado X-Kindle-Llave.', 401);
      const j = await alHub({ op: 'arte', llave, ancho: num(url.searchParams.get('ancho'), '758'), alto: num(url.searchParams.get('alto'), '1024') });
      if (!j.ok) return texto(j.error || 'No se pudo.', j.estado || 502);
      const a = j.arte, rot = j.rotar || {};
      const extra = { 'X-Rotar-Tablero': String(rot.tablero || ''), 'X-Rotar-Arte': String(rot.arte || '') };
      if (!a || !IIIF_OK.test(String(a.url || ''))) return new Response(null, { status: 204, headers: Object.assign({ 'Cache-Control': 'no-store' }, extra) });
      const obra = { url: a.url, respaldo: IIIF_OK.test(String(a.respaldo || '')) ? a.respaldo : '', titulo: a.titulo || '', artista: a.artista || '', fecha: a.fecha || '' };
      if (url.searchParams.get('json') === '1') return Response.json(obra, { headers: Object.assign({ 'Cache-Control': 'no-store' }, extra) });
      Object.assign(extra, { 'X-Arte-Url': obra.url, 'X-Arte-Respaldo': obra.respaldo, 'X-Arte-Titulo': encodeURIComponent([obra.titulo, obra.artista, obra.fecha].filter(Boolean).join(' · ')).slice(0, 600) });
      return j.png ? png(j.png, extra) : texto('Sin pie.', 502, extra);
    }

    if (url.pathname === '/' || url.pathname === '/pantalla') {
      const llave = request.headers.get('X-Kindle-Llave') || '';
      if (!LLAVE_OK.test(llave)) return texto('Falta la llave de la pantalla en el encabezado X-Kindle-Llave.', 401);
      const modo = String(request.headers.get('X-Kindle-Modo') || ''), vista = String(request.headers.get('X-Kindle-Vista') || ''), horizontal = request.headers.get('X-Kindle-Horizontal') === '1';
      const nav = String(request.headers.get('X-Kindle-Casa') || '');
      const navLectura = String(request.headers.get('X-Kindle-Lectura') || '');   // Lectura (Ronda 7): tema y página
      const tira = String(request.headers.get('X-Kindle-Menu') || '');   // la tira del menú: qué botón va marcado
      const j = await alHub({ llave, ancho: num(url.searchParams.get('ancho'), '758'), alto: num(url.searchParams.get('alto'), '1024'),
        bateria: num(request.headers.get('X-Kindle-Bateria'), ''), cargando: request.headers.get('X-Kindle-Cargando') === '1' ? '1' : '0', version: versionKindle(request), diag: diagKindle(request),
        modo: /^[a-z]{3,10}$/.test(modo) ? modo : '', vista: VISTAS_OK.test(vista) ? vista : '', girar: horizontal ? '0' : '1',
        nav: vista === 'casa' && CASA_NAV_OK.test(nav) ? nav : vista === 'lectura' && LECTURA_NAV_OK.test(navLectura) ? navLectura : vista === 'menu' && TIRA_OK.test(tira) ? tira : '' });
      if (!j.ok) return texto(j.error || 'No se pudo.', j.estado || 502);
      const rot = j.rotar || {};
      const extra = { 'X-Modo': j.modo || '', 'X-Actualizado': j.actualizado || '', 'X-Rotar-Tablero': String(rot.tablero || ''), 'X-Rotar-Arte': String(rot.arte || ''), 'X-Horizontal': j.horizontal ? '1' : '0' };
      const zonas = j.horizontal ? zonasLimpias(j.zonas) : '';
      if (zonas) extra['X-Tablero-Zonas'] = zonas;
      if (j.horizontal && MENU_OK.test(String(j.menu || ''))) extra['X-Tablero-Menu'] = j.menu;   // #1170 T2: las etiquetas del perfil
      if (/^[a-f0-9]{8}$/.test(String(j.boleto || '')) && !/^[a-f0-9]{32}$/.test(String(j.boleto))) extra['X-Boleto'] = j.boleto;   // Casa (kindleacciones.js)
      if (j.horizontal && FIRMAS_OK.test(String(j.firmas || ''))) extra['X-Casa-Firmas'] = j.firmas;
      if (j.horizontal && j.revisar === true) extra['X-Casa-Revisar'] = '1';
      if (j.horizontal && LECTURA_VER_OK.test(String(j.lectura || ''))) extra['X-Lectura-Version'] = String(j.lectura);   // Lectura: el EPUB más nuevo
      if (j.horizontal && LECTURA_FOTOS_OK.test(String(j.fotos || ''))) extra['X-Lectura-Fotos'] = String(j.fotos);   // Revista: los huecos de las fotos
      return j.png ? png(j.png, extra) : new Response(null, { status: 204, headers: Object.assign({ 'Cache-Control': 'no-store' }, extra) });
    }
    return texto('No existe.', 404);
  }
};

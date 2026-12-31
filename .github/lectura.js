/* Lectura de la semana (apps-script/lectura.js; Juan, 29-nov-2026, spec kindle-tablero historia 6 · T6), con dobles: feeds
   de ejemplo (RSS 2.0, Atom y una página con su RSS anunciado), claude_ falso, Gmail, activadores y candado de mentira;
   sin red ni Google. Revisa:
   1. arma por tema: un solo pase de resumen por tema con piezas (ninguno si no hay nada), el modelo solo elige números
      de la lista y el enlace y la fuente salen del feed (un número inventado o repetido no entra);
   2. respeta los 7 días: nada más viejo, nada del futuro ni sin fecha, y una fuente caída no tumba el armado;
   3. el HTML para el Kindle no trae scripts, imágenes ni nada externo, escapa lo que viene del feed (un «javascript:»
      no entra) y lleva índice por tema y la fecha de la semana;
   4. el envío del sábado arma la Lectura y la GUARDA para el Kindle (LECTURA_DOC), sin correo: el correo a Amazon solo
      sale con LECTURA_CORREO = si (Juan, 29-nov: «no») y un KINDLE_EMAIL de Kindle, con «Lectura de la semana · <fecha>.html»
      adjunto; una semana = un envío y el activador del sábado 7:00 de Madrid es uno;
   5. agregar y quitar fuente (probada antes de guardarla: un RSS, o la página que anuncia el suyo) y tema; la herramienta
      de Alma solo con el principal; el robot y la herramienta están conectados;
   6. (Ronda 7) el EPUB para KOReader: un zip válido (mimetype primero y sin comprimir, sin campos extra, CRC bien),
      container.xml, OPF con todo lo que lista, nav, toc.ncx y un XHTML por tema, todo XML bien formado y escapado; con la
      misma versión no se arma (igual) y sin Lectura guardada no hay versión.
   7. (Ronda 8 · Revista) la foto de cada pieza: del feed (media:content, enclosure, <img>) o og:image de su página;
      solo JPEG o PNG de verdad, de buen tamaño y no más de 3 MB, con su ancho y alto; el archivo de ediciones (número,
      la misma semana reemplaza la suya, ninguna se tira), la búsqueda sin tildes en todas las ediciones y la dirección
      de una foto solo de una pieza guardada.
   8. (30-nov-2026) el texto limpio (nunca HTML, tampoco escapado), las notas de versión y el código fuera, el texto
      completo de cada pieza (del feed o de su página), guardado aparte, en el tablero (t<n>k<m>c<p>), en el EPUB y en
      la búsqueda.
   9. (Ronda 9 · Lectura sin internet) el mapa de lo que guarda el Kindle (lecturaMapa_): esta semana con sus textos
      completos y hasta 8 anteriores sin ellos, las páginas contadas con el reparto del dibujo, en la caché por versión;
      y el robot «lectura_mapa» que dice cuánto pesa (solo lee).
   10. (Ronda 10 · Fuentes y Mis temas) el catálogo que se suma solo (un tema quitado no vuelve), la configuración en
      trozos, los temas marcados (de fábrica, «+a, -b», la máscara del Kindle, el tope de 10, robot y Alma), el armado
      solo con los marcados (cada feed una vez, sin resumen si va largo), YouTube (descripción y miniatura, «Video en
      YouTube», sin Shorts ni la página del video) y el robot «lectura_probar» (solo lee).
   11. (30-nov-2026 · Armado por partes) con un reloj de mentira: de a unos temas por vuelta, todos con el modelo y su
      texto completo; la edición vigente no cambia hasta que están todos; el modelo que falla se reintenta, la vuelta que
      se corta vence sola y la sigue el activador de respaldo; demasiadas vueltas = error sin publicar; aprender no arma;
      a lo mucho 2 por fuente si hay variedad, sin deportes ni farándula, 14 días en un tema lento sin repetir lo ya salido,
      y por qué una pieza quedó sin texto completo (HTTP 403). (5-dic-2026) Si el activador de la vuelta siguiente no corre
      o no se puede crear, el respaldo de procesarCola la corre y el armado termina solo; con el cupo en pausa de fondo o
      el Hub apagado por el traslado, lectura_armado lo dice y, con el cupo, sigue solo cuando baja.
   12. (#1170 T5 · Lectura por perfil; temas de fábrica de familia, 2-dic-2026) un Kindle de familia sin elegir trae
      Crianza y estoicismo, Vida y bienestar, Ciencia y España, nómadas digitales y Nueva Zelanda (8 fuentes); marca SUS temas (de su catálogo: sin los temas propios del
      principal) y agrega SUS fuentes (probadas antes; «Mis fuentes»), y la Lectura del principal no cambia; un solo
      armado con la unión (un tema compartido se arma una vez; el correo a Amazon solo con los del principal) y cada
      perfil ve lo suyo en el índice, los temas, el EPUB, el mapa, la búsqueda, las fotos y el archivo; lo que marcó al
      armarse queda fijo toda la semana y una edición de antes de los perfiles es toda del principal.
   13. (5-dic-2026) Nuestra semana: siempre primero y fuera del tope de 10, de los PR unidos y del registro, con las
      citas y los enlaces de los datos (nunca del modelo), sin el modelo sale igual y un Kindle de familia no la ve; los
      temas «Anthropic y Claude» y «Empresas que innovan» en el catálogo; Forrest Frank en Fe como maestro de la fe.
   14. (9-dic-2026, specs/2026-12-09-kindle-ingles T4) un Kindle de familia en inglés: pide al modelo inglés (sus temas se
      arman aparte, «<id>~en»), ve nombres de temas, textos fijos y fechas en inglés y su EPUB dice lang «en»; el principal
      y una familia en español quedan iguales (mismo pedido, mismo EPUB) y cada tema del catálogo tiene su inglés.
   node .github/lectura.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const sacar = (archivo, nombres) => { const s = leer(archivo); return nombres.map(n => {
  const m = s.match(new RegExp('function ' + n + '\\([^)]*\\) \\{[^\\n]*\\}\\n|function ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}')); if (!m) throw new Error('no encontré ' + n + ' en ' + archivo); return m[0]; }).join('\n'); };

/* Utilities.formatDate con zona de verdad (Intl), solo los patrones que usa lectura.js. */
function formatDate(d, tz, pat) {
  const p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23', weekday: 'short' }).formatToParts(new Date(d)).forEach(x => { p[x.type] = x.value; });
  const u = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }[p.weekday], two = n => ('0' + n).slice(-2);
  return pat.replace(/yyyy|MM|dd|M|d|H|u/g, k => ({ yyyy: p.year, MM: two(p.month), dd: two(p.day), M: String(+p.month), d: String(+p.day), H: String(+p.hour), u: String(u) })[k]);
}
const AHORA = Date.parse('2026-12-05T08:10:00+01:00');   // sábado 5-dic-2026, 8:10 en Madrid
const dias = n => new Date(AHORA - n * 864e5).toUTCString();
const RSS = '<?xml version="1.0"?><rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><title>Blog A</title>' +
  '<item><title>Precios de Airbnb en diciembre</title><link>https://blog-a.test/precios</link><pubDate>' + dias(1) + '</pubDate><description><![CDATA[<p>Las tarifas <b>suben</b> 8 %.</p><img src="https://blog-a.test/x.png">]]></description></item>' +
  '<item><title>Nueva regla en Madrid &amp; Barcelona</title><link>https://blog-a.test/regla</link><pubDate>' + dias(3) + '</pubDate><description>El registro único.</description></item>' +
  '<item><title>Pieza VIEJA de hace ocho días</title><link>https://blog-a.test/vieja</link><pubDate>' + dias(8) + '</pubDate><description>Vieja.</description></item>' +
  '<item><title>Pieza DEL FUTURO</title><link>https://blog-a.test/futuro</link><pubDate>' + dias(-5) + '</pubDate></item>' +
  '<item><title>Pieza SIN FECHA</title><link>https://blog-a.test/sinfecha</link></item>' +
  '<item><title>&lt;script&gt;alert(1)&lt;/script&gt; Título raro</title><link>https://blog-a.test/raro?a=1&amp;b=2</link><pubDate>' + dias(2) + '</pubDate><description>Ojo "comillas".</description></item>' +
  '<item><title>Enlace malo</title><link>javascript:alert(1)</link><pubDate>' + dias(1) + '</pubDate></item>' +
  '</channel></rss>';
const ATOM = '<?xml version="1.0" encoding="utf-8"?><feed xmlns="http://www.w3.org/2005/Atom"><title>Blog B</title>' +
  '<entry><title type="html">Agentes para un negocio pequeño</title><link rel="alternate" href="https://blog-b.test/agentes"/><link rel="replies" href="https://blog-b.test/c"/><updated>' + new Date(AHORA - 2 * 864e5).toISOString() + '</updated><summary>Cómo usarlos.</summary></entry>' +
  '<entry><title>Modelos baratos</title><link href="https://blog-b.test/baratos"/><published>' + new Date(AHORA - 6 * 864e5).toISOString() + '</published><content type="html">&lt;p&gt;Comparación.&lt;/p&gt;</content></entry>' +
  '<entry><title>Atom VIEJO</title><link href="https://blog-b.test/viejo"/><updated>' + new Date(AHORA - 9 * 864e5).toISOString() + '</updated></entry></feed>';
const PAGINA = '<!DOCTYPE html><html><head><link rel="alternate" type="application/rss+xml" title="RSS" href="/feed/"></head><body>Hola</body></html>';
const SIN_FEED = '<!DOCTYPE html><html><head><title>Nada</title></head><body>Sin RSS</body></html>';
const WEB = {
  'https://blog-a.test/feed': [200, RSS], 'https://blog-b.test/atom': [200, ATOM], 'https://caido.test/feed': [500, 'error'],
  'https://revista.test/': [200, PAGINA], 'https://revista.test/feed/': [200, RSS.replace(/blog-a/g, 'revista')], 'https://sinfeed.test/': [200, SIN_FEED]
};
const CFG_PRUEBA = { temas: [
  { id: 'renta', nombre: 'Renta corta y hospitalidad', enfoque: 'precios', fuentes: [{ nombre: 'Blog A', url: 'https://blog-a.test/feed' }, { nombre: 'Caído', url: 'https://caido.test/feed' }] },
  { id: 'ia', nombre: 'IA y asistentes para negocios', fuentes: [{ nombre: 'Blog B', url: 'https://blog-b.test/atom' }] },
  { id: 'vacio', nombre: 'Tema sin nada', fuentes: [{ nombre: 'Caído', url: 'https://caido.test/feed' }] }] };

function caja(o) {
  o = o || {};
  const props = Object.assign({ LECTURA_CFG: JSON.stringify(CFG_PRUEBA) }, o.props || {}), pedidos = [], ia = [], correos = [], activadores = [], drive = {}, cache = {};
  /* Ronda 10: en estas pruebas van marcados los temas de la configuración de prueba (Mis temas se prueba en la 10). */
  if (!('LECTURA_FAVORITOS' in props)) { let ids = []; try { ids = JSON.parse(props.LECTURA_CFG).temas.map(t => t.id); } catch (e) {} props.LECTURA_FAVORITOS = JSON.stringify(ids); }
  let nArch = 0;
  const resp = (u) => { const w = WEB[u] || [404, '']; return { getResponseCode: () => w[0], getContentText: () => String(w[1]), getContent: () => Array.from(Buffer.isBuffer(w[1]) ? w[1] : Buffer.from(String(w[1]))).map(b => (b > 127 ? b - 256 : b)), getHeaders: () => w[2] || {} }; };
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp, isFinite, parseInt, Boolean, encodeURIComponent, Intl,
    CFG: { TZ: 'America/Guatemala' },
    Utilities: { formatDate, newBlob: (data, tipo, nombre) => ({ data, tipo, nombre }), base64Encode: a => Buffer.from(a.map(b => b & 255)).toString('base64') },
    DriveApp: { createFile: (nombre, texto, tipo) => { const id = 'arch' + (++nArch); drive[id] = { nombre, texto, tipo, papelera: false }; return { getId: () => id }; },
      getFileById: id => { if (!drive[id]) throw new Error('no existe'); return { getBlob: () => ({ getDataAsString: () => drive[id].texto }), setTrashed: t => { drive[id].papelera = t; }, setContent: t => { drive[id].texto = t; } }; } },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { if (String(v).length > 100000) throw new Error('más de 100 KB'); cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { if (String(v).length > 9000) throw new Error('una propiedad pasa de 9 KB'); props[k] = String(v); }, setProperties: o => { Object.keys(o).forEach(k => { if (String(o[k]).length > 9000) throw new Error('una propiedad pasa de 9 KB'); props[k] = String(o[k]); }); }, deleteProperty: k => { delete props[k]; } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {}, hasLock: () => false }) },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'hub@prueba.test' }) },
    GmailApp: { sendEmail: (para, asunto, texto, op) => correos.push({ para, asunto, texto, op: op || {} }) },
    ScriptApp: { WeekDay: { SATURDAY: 'SATURDAY' }, getProjectTriggers: () => activadores.slice(), deleteTrigger: t => { activadores.splice(activadores.indexOf(t), 1); },
      newTrigger: h => { const a = { h, getHandlerFunction: () => h }; const b = { timeBased: () => b, onWeekDay: d => { a.dia = d; return b; }, atHour: x => { a.hora = x; return b; }, nearMinute: x => { a.min = x; return b; }, inTimezone: z => { a.zona = z; return b; }, after: x => { a.after = x; return b; }, create: () => { activadores.push(a); return a; } }; return b; } },
    uf_: (u) => { pedidos.push(u); return resp(u); },
    ufAll_: (l) => { if (o.loteFalla) throw new Error('DNS'); l.forEach(x => pedidos.push(x.url)); return l.map(x => resp(x.url)); },
    claude_: (modelo, max, system, user, temp) => { ia.push({ modelo, max, system, user, temp }); return typeof o.ia === 'function' ? o.ia(user) : o.ia !== undefined ? o.ia : !/Blog A/.test(user) ? 'Nada vale la pena: {"piezas":[]}'
      : '```json\n{"piezas":[{"n":3,"titulo":"Regla nueva","resumen":"Explica el registro."},{"n":1,"titulo":"Suben las tarifas","resumen":"Un 8 %.","enlace":"https://inventado.test"},{"n":99,"titulo":"No existe","resumen":"x"},{"n":1,"titulo":"Repetida","resumen":"x"}]}\n```'; },
    creatorEscalonModelo_: () => 'modelo-barato', cupoFuncion_() {}, cupoCanal_() {}, cupoPermite_: () => !o.sinCupo, trasladoApagado_: () => false,
    acortarEnTexto_: t => t, adminsOp_: () => [{ email: 'juan@prueba.test', principal: true }, { email: 'ana@prueba.test' }]
  };
  vm.createContext(ctx);
  /* El idioma de cada Kindle (kindleidioma*.js: kiIdioma_, kiT_, kiFecha_ y los diccionarios, T4 kindle-ingles). */
  const idioma = fs.readdirSync(DIR).filter(f => /^kindleidioma.*\.js$/.test(f)).sort().map(leer).join('\n');
  vm.runInContext(leer('candado.js') + '\n' + sacar('paraclaude.js', ['esAdminPrincipal_']) + '\n' + idioma + '\n' + leer('lectura.js'), ctx);
  return { ctx, props, pedidos, ia, correos, activadores, drive, cache, run: (src, extra) => { Object.assign(ctx, extra || {}); return vm.runInContext(src, ctx); } };
}

/* 1 · Arma por tema */
{ const c = caja(), r = c.run('lecturaArmar_({ ahora: ' + AHORA + ' })');
  const renta = r.temas[0], ia = r.temas[1], vacio = r.temas[2];
  ok(r.temas.length === 3 && renta.nombre === 'Renta corta y hospitalidad' && ia.nombre === 'IA y asistentes para negocios', '1 · un bloque por tema, en el orden de la configuración');
  ok(c.ia.length === 2 && c.ia.every(x => x.modelo === 'modelo-barato' && x.temp === null), '1 · un solo pase de resumen por tema con algo (2 llamadas para 3 temas), con el modelo barato y sin temperatura');
  ok(JSON.parse(c.ia[0].system).formato_de_respuesta && /rol/.test(c.ia[0].system), '1 · el pedido al modelo va en JSON (rol, tarea, pasos, restricciones, formato)');
  ok(renta.piezas.length === 2 && renta.piezas[0].titulo === 'Regla nueva' && renta.piezas[0].enlace === 'https://blog-a.test/regla' && renta.piezas[1].enlace === 'https://blog-a.test/precios' && renta.piezas.every(p => p.fuente === 'Blog A'),
    '1 · el modelo elige números: el enlace y la fuente salen del feed (el enlace inventado, el 99 y el repetido no entran)');
  ok(ia.piezas.length === 0 && ia.ia === true, '1 · si el modelo dice que nada vale la pena, el tema queda sin piezas');
  ok(vacio.piezas.length === 0 && vacio.candidatas === 0, '1 · un tema sin nada nuevo no llama al modelo');
  const c2 = caja({ ia: '' }), r2 = c2.run('lecturaArmar_({ ahora: ' + AHORA + ' })');
  ok(r2.temas[0].piezas.length >= 3 && r2.temas[0].piezas[0].enlace === 'https://blog-a.test/precios' && r2.temas[0].ia === false, '1 · si el modelo no contesta, salen las más nuevas con su entradilla (el documento sale igual)');
  const c3 = caja(), r3 = c3.run('lecturaArmar_({ ahora: ' + AHORA + ', sinIA: true })');
  ok(!c3.ia.length && r3.piezas > 0, '1 · sinIA (robot lectura_armar con sin_ia) prueba las fuentes sin gastar en el modelo'); }

/* 2 · Los 7 días */
{ const c = caja(), r = c.run('lecturaArmar_({ ahora: ' + AHORA + ' })'), todo = c.ia.map(x => x.user).join('\n'), deRenta = c.ia.find(x => /Blog A/.test(x.user)).user, deIA = c.ia.find(x => /Blog B/.test(x.user)).user;
  ok(!/VIEJ|DEL FUTURO|SIN FECHA/.test(deRenta) && r.temas[0].dias === 7 && !/DEL FUTURO|SIN FECHA/.test(todo), '2 · al modelo no le llega nada de hace más de 7 días (si el tema tiene 3 o más de la semana), del futuro ni sin fecha');
  ok(/Atom VIEJO/.test(deIA) && r.temas[1].dias === 14 && r.temas[1].candidatas === 3, '2 · un tema con menos de 3 de la semana (fuentes lentas) las busca en 14 días');
  ok(/Agentes para un negocio pequeño/.test(todo) && /Modelos baratos/.test(todo), '2 · Atom: entra lo de la semana (updated y published)');
  ok(!/javascript/.test(todo), '2 · una pieza con un enlace que no es http(s) no entra');
  const caido = r.temas[0].fuentes.find(f => f.nombre === 'Caído');
  ok(caido && caido.ok === false && /500/.test(caido.error) && r.temas[0].fuentes[0].ok, '2 · una fuente caída queda anotada con su error y no tumba el tema');
  const c2 = caja({ loteFalla: true }), r2 = c2.run('lecturaArmar_({ ahora: ' + AHORA + ', sinIA: true })');
  ok(r2.piezas > 0 && c2.pedidos.includes('https://blog-a.test/feed'), '2 · si el lote de descargas falla, baja uno por uno'); }

/* 3 · El HTML del Kindle */
{ const c = caja({ ia: u => '{"piezas":[' + (/Blog A/.test(u) ? '{"n":2,"titulo":"<img src=x onerror=alert(1)>","resumen":"<script>mal()</script> texto & más"},{"n":1,"titulo":"Otra","resumen":"Bien."}' : '{"n":1,"titulo":"Agentes","resumen":"Sí."}') + ']}' });
  const r = c.run('lecturaArmar_({ ahora: ' + AHORA + ' })'), h = r.html;
  ok(!/<script/i.test(h) && !/<img/i.test(h) && !/\ssrc\s*=/i.test(h) && !/<link\b/i.test(h) && !/<iframe|<object|<embed|@import|url\(/i.test(h), '3 · sin scripts, imágenes, hojas de estilo de afuera ni nada que se baje');
  ok(!/onerror|mal\(\)|alert|&lt;script/.test(h) && /<h3>Título raro<\/h3>/.test(h) && /texto &amp; más/.test(h) && /href="https:\/\/blog-a\.test\/raro\?a=1&amp;b=2"/.test(h),
    '3 · lo que viene del feed va escapado y las etiquetas (también las que vienen escapadas, como «&lt;script&gt;») y las que escriba el modelo se quitan (sin título, queda el del feed)');
  const hrefs = (h.match(/href="([^"]+)"/g) || []).map(x => x.slice(6, -1));
  ok(hrefs.length && hrefs.every(x => /^#t-[\w-]+$/.test(x) || /^https:\/\/blog-[ab]\.test\//.test(x.replace(/&amp;/g, '&'))), '3 · los enlaces son el índice (#t-…) o la pieza del feed');
  ok(/<h2 class="primero">Índice<\/h2>/.test(h) && /href="#t-renta"/.test(h) && /id="t-renta"/.test(h) && /id="t-ia"/.test(h), '3 · índice por tema con su ancla');
  ok(/Del 29 de noviembre de 2026 al 5 de diciembre de 2026/.test(h) && /<title>Lectura de la semana · 5-dic-2026<\/title>/.test(h), '3 · la fecha de la semana (Madrid) en el título y arriba');
  ok(/no hubo nada nuevo/.test(h), '3 · un tema vacío lo dice en una línea'); }

/* 4 · Enviar: arma y guarda para el Kindle; el correo a Amazon solo con LECTURA_CORREO = si (Juan, 29-nov: «no») */
{ const c = caja({ props: { KINDLE_EMAIL: 'juan_prueba@kindle.com' } }), r = c.run('lecturaEnviar_({ ahora: ' + AHORA + ' })'), doc = JSON.parse(c.props.LECTURA_DOC || '{}');
  ok(r.ok && r.guardada && r.enviado === false && r.correo === false && !c.correos.length && /^\d{14}$/.test(r.version) && doc.version === r.version && c.drive[doc.id], '4 · sin LECTURA_CORREO (de fábrica): arma, guarda para el Kindle (LECTURA_DOC) y NO manda correo, aunque haya KINDLE_EMAIL');
  ok(JSON.parse(c.props.LECTURA_ULTIMA).estado === 'lista' && !('html' in r) && r.temas[0].titulos.length, '4 · LECTURA_ULTIMA dice «lista»; la respuesta trae conteos y títulos, no el documento');
  const c0 = caja(), r0 = c0.run('lecturaEnviar_({ ahora: ' + AHORA + ' })');
  ok(r0.ok && r0.guardada && !c0.correos.length && !r0.aviso, '4 · sin KINDLE_EMAIL también se arma y se guarda (el correo no hace falta)');
  const c1 = caja({ props: { LECTURA_CORREO: 'si' } }), r1 = c1.run('lecturaEnviar_({ ahora: ' + AHORA + ' })');
  ok(r1.ok && r1.guardada && !c1.correos.length && /KINDLE_EMAIL/.test(r1.aviso) && /KINDLE_EMAIL/.test(JSON.parse(c1.props.LECTURA_ULTIMA).motivo), '4 · LECTURA_CORREO = si sin KINDLE_EMAIL: guardada, sin correo, y avisa qué falta');
  const c2 = caja({ props: { LECTURA_CORREO: 'si', KINDLE_EMAIL: 'otra@prueba.test' } }), r2 = c2.run('lecturaEnviar_({ ahora: ' + AHORA + ' })');
  ok(!r2.enviado && !c2.correos.length && /no es un correo de Kindle/.test(r2.aviso), '4 · un KINDLE_EMAIL que no es @kindle.com no recibe el documento');
  const c3 = caja({ props: { LECTURA_CORREO: 'si', KINDLE_EMAIL: 'juan_prueba@kindle.com' } }), r3 = c3.run('lecturaEnviar_({ ahora: ' + AHORA + ' })');
  const m = c3.correos[0] || { op: {} }, adj = (m.op.attachments || [])[0] || {};
  ok(r3.enviado === true && r3.guardada && c3.correos.length === 1 && m.para === 'juan_prueba@kindle.com' && adj.nombre === 'Lectura de la semana · 5-dic-2026.html' && adj.tipo === 'text/html' && /<!DOCTYPE html>/.test(adj.data) && JSON.parse(c3.props.LECTURA_ULTIMA).estado === 'enviada',
    '4 · con LECTURA_CORREO = si y KINDLE_EMAIL: además sale un correo con «Lectura de la semana · 5-dic-2026.html» adjunto');
  const c4 = caja({ ia: '{"piezas":[]}', props: { LECTURA_CFG: JSON.stringify({ temas: [CFG_PRUEBA.temas[2]] }) } }), r4 = c4.run('lecturaEnviar_({ ahora: ' + AHORA + ' })');
  ok(!r4.ok && !c4.props.LECTURA_DOC && JSON.parse(c4.props.LECTURA_ULTIMA).estado === 'sin enviar', '4 · si ninguna fuente trajo nada, no se guarda nada y queda «sin enviar»');
  const cr = caja(), v0 = cr.run('lecturaCfgVer_()'), ro = cr.run("lecturaRobot_({ action: 'lectura_correo', correo: 'quizas' })"), rs = cr.run("lecturaRobot_({ action: 'lectura_correo', correo: 'si' })"), v1 = cr.run('lecturaCfgVer_()');
  ok(v0.correo === false && /LECTURA_CORREO/.test(v0.correo_explica) && !ro.ok && rs.ok && rs.correo === true && cr.props.LECTURA_CORREO === 'si' && v1.correo === true, '4 · lectura_cfg dice si va el correo (de fábrica, no); el robot lectura_correo lo cambia solo con «si» o «no» (lo decide Juan)');
  const cs = caja();
  const s1 = cs.run('lecturaSiToca_(' + AHORA + ')'), s2 = cs.run('lecturaSiToca_(' + (AHORA + 3600e3) + ')'), s3 = cs.run('lecturaSiToca_(' + (AHORA + 864e5) + ')');
  ok(s1 && s1.guardada && s2 === null && s3 === null && Object.values(cs.drive).filter(f => /^Lectura de la semana/.test(f.nombre)).length === 1 && cs.props.LECTURA_SEMANA === '2026-12-05', '4 · una semana = un envío (el sábado y el domingo después no repiten)');
  const viernes = Date.parse('2026-12-04T20:00:00+01:00'), sab6 = Date.parse('2026-12-05T06:30:00+01:00');
  ok(cs.run('lecturaSiToca_(' + viernes + ')') === null && caja().run('lecturaSiToca_(' + sab6 + ')') === null, '4 · el viernes o el sábado antes de las 7 (Madrid) no toca');
  const ca = caja({ props: { LECTURA_ACTIVA: '0' } });
  ok(ca.run('lecturaSiToca_(' + AHORA + ')') === null && ca.run('lecturaAsegurarActivador_()') === false && !ca.activadores.length, '4 · LECTURA_ACTIVA = 0 la apaga');
  const ct = caja(); const a1 = ct.run('lecturaAsegurarActivador_()'), a2 = ct.run('lecturaAsegurarActivador_()'); const t = ct.activadores[0] || {};
  ok(a1 === true && a2 === false && ct.activadores.length === 1 && t.h === 'lecturaSemanal' && t.dia === 'SATURDAY' && t.hora === 7 && t.zona === 'Europe/Madrid', '4 · el activador es uno solo: sábado a las 7 de Madrid (instalar dos veces no lo duplica)');
  ct.run("ScriptApp.newTrigger('lecturaSemanal').timeBased().create()"); ct.run('lecturaAsegurarActivador_()');
  ok(ct.activadores.length === 1, '4 · si hubiera dos, deja uno');
  const cc = caja({ sinCupo: true }); cc.run('lecturaReloj_ = function () { return ' + AHORA + '; }; lecturaSemanal()');
  ok(!cc.pedidos.length && !cc.ia.length && cc.props.LECTURA_ARMADO && !JSON.parse(cc.props.LECTURA_ARMADO).hechos.length, '4 · sin cupo de Google no gasta: el armado empieza sin ir a internet (queda a la vista) y sigue cuando el cupo baja'); }

/* 5 · Fuentes y temas */
{ const c = caja(), cfg = () => c.run('lecturaCfg_()'), fuentes = id => cfg().temas.find(t => t.id === id).fuentes;
  const a = c.run("lecturaFuente_({ tema: 'ia', url: 'https://blog-a.test/feed', nombre: 'Blog A en IA' })");
  ok(a.ok && a.verificado && fuentes('ia').some(f => f.url === 'https://blog-a.test/feed' && f.v === 1 && f.nombre === 'Blog A en IA'), '5 · agregar una fuente: se prueba (es RSS con piezas) y queda verificada');
  const b = c.run("lecturaFuente_({ tema: 'renta corta', url: 'https://revista.test/', nombre: 'Revista' })");
  ok(b.ok && b.url === 'https://revista.test/feed/' && fuentes('renta').some(f => f.url === 'https://revista.test/feed/'), '5 · una página que anuncia su RSS: se guarda el RSS');
  const n0 = fuentes('renta').length;
  const m1 = c.run("lecturaFuente_({ tema: 'renta', url: 'https://sinfeed.test/' })"), m2 = c.run("lecturaFuente_({ tema: 'renta', url: 'https://noexiste.test/rss' })"), m3 = c.run("lecturaFuente_({ tema: 'renta', url: 'javascript:alert(1)' })"), m4 = c.run("lecturaFuente_({ tema: 'cocina', url: 'https://blog-a.test/feed' })");
  ok(!m1.ok && !m2.ok && !m3.ok && !m4.ok && fuentes('renta').length === n0, '5 · sin RSS, que no responde, que no es https o con un tema que no existe: no se guarda');
  const d = c.run("lecturaFuente_({ tema: 'renta', url: 'https://www.blog-a.test/feed/' })");
  ok(d.ok && d.ya_estaba && fuentes('renta').length === n0, '5 · la misma fuente otra vez no se duplica');
  const q = c.run("lecturaFuente_({ tema: 'renta', url: 'https://revista.test/feed/', quitar: true })");
  ok(q.ok && !fuentes('renta').some(f => /revista/.test(f.url)), '5 · quitar una fuente por su dirección');
  const q2 = c.run("lecturaFuente_({ nombre: 'blog a en ia', quitar: true })");
  ok(q2.ok && !fuentes('ia').some(f => f.nombre === 'Blog A en IA'), '5 · quitar una fuente por su nombre, sin decir el tema');
  const sp = c.run("lecturaFuente_({ tema: 'ia', url: 'https://sinprobar.test/rss', sin_probar: true })");
  ok(sp.ok && sp.verificado === false && !c.pedidos.includes('https://sinprobar.test/rss'), '5 · el robot puede guardarla sin probar (sin_probar) y queda sin verificar');
  /* Con el catálogo (19 desde el 5-dic-2026) y el tema propio de prueba son 20, el tope: uno más no entra hasta quitar otro. */
  const lleno = c.run("lecturaTema_({ tema: 'Viajes con niños' })"); c.run("lecturaTema_({ tema: 'diseno', quitar: true })");
  ok(!lleno.ok && /Ya hay 20 temas/.test(lleno.error), '5 · con 20 temas (el tope) no entra otro: dice que quites uno antes');
  const t1 = c.run("lecturaTema_({ tema: 'Viajes con niños', enfoque: 'destinos tranquilos' })");
  ok(t1.ok && t1.nuevo && cfg().temas.some(t => t.id === 'viajes-con-ninos' && t.enfoque === 'destinos tranquilos') && /no tiene fuentes/.test(t1.aviso), '5 · agregar un tema (avisa que le faltan fuentes)');
  const t2 = c.run("lecturaTema_({ tema: 'viajes con niños', quitar: true })");
  ok(t2.ok && !cfg().temas.some(t => t.id === 'viajes-con-ninos'), '5 · quitar un tema');
  const h0 = c.run("lecturaHerramienta_({ email: 'ana@prueba.test' }, { tema: 'renta', url: 'https://blog-b.test/atom' })");
  ok(h0.ok === false && !fuentes('renta').some(f => /blog-b/.test(f.url)), '5 · lectura_ajustar con otro administrador: no');
  const h1 = c.run("lecturaHerramienta_({ email: 'juan@prueba.test', principal: true }, {})"), h2 = c.run("lecturaHerramienta_({ email: 'juan@prueba.test', principal: true }, { tema: 'renta', url: 'https://blog-b.test/atom', nombre: 'Blog B' })");
  ok(h1.ok && h1.temas.slice(0, 3).map(t => t.tema).join() === 'Renta corta y hospitalidad,IA y asistentes para negocios,Tema sin nada' && h1.temas.filter(t => t.marcado).length === 3 && h1.kindle_listo === false && h1.correo_amazon === false && h2.ok && h2.agregada === 'Blog B', '5 · lectura_ajustar con Juan: sin datos da la lista; con tema y url agrega la fuente');
  const sinProp = caja({ props: { LECTURA_CFG: '' } }), def = sinProp.run('lecturaCfg_()');
  ok(def.temas.length === sinProp.run('LECTURA_DEF_.temas.length') && def.temas.length >= 15 && def.temas.slice(0, 5).map(t => t.id).join() === 'renta,ia,crianza,finanzas,noticias' && def.temas.every(t => t.fuentes.length >= 1 && t.fuentes.length <= 8 && t.linea && t.fuentes.every(f => /^https:\/\//.test(f.url))),
    '5 · sin LECTURA_CFG vale el catálogo (Ronda 10): los 5 temas aprobados primero y los temas base, cada uno con su línea y de 1 a 8 fuentes https');
  const v = sinProp.run('lecturaCfgVer_()');
  ok(v.kindle_email === false && v.remitente === 'hub@prueba.test' && v.temas[1].fuentes[0].verificado === true && v.temas[0].fuentes[0].verificado === false, '5 · lectura_cfg dice si falta KINDLE_EMAIL, desde qué cuenta sale (para aprobarla en Amazon) y qué fuente está verificada');

  const cod = leer('Código.js'), ag = leer('agente.js');
  ok(['lectura_armar', 'lectura_enviar', 'lectura_cfg', 'lectura_fuente', 'lectura_tema', 'lectura_correo'].every(x => cod.includes("case '" + x + "'")) && /lecturaRobot_\(body\)/.test(cod), '5 · el robot tiene lectura_armar, lectura_enviar, lectura_cfg, lectura_fuente y lectura_tema');
  ok(/T\('lectura_ajustar'/.test(ag) && /case 'lectura_ajustar': \{ var rLe = lecturaHerramienta_\(adm, inp\)/.test(ag), '5 · Alma tiene la herramienta lectura_ajustar y va a lecturaHerramienta_');
  ok(/lecturaAsegurarActivador_\(\); lecturaSiToca_\(null, \{ enCola: true \}\)/.test(sacar('Código.js', ['aprender'])) && /lecturaResumir_: 'Lectura de la semana/.test(cod), '5 · aprender asegura el activador y repasa el fin de semana (sin armar ahí: deja la vuelta al activador); el resumen se cuenta en IA_USO con su nombre');
  ok(/nombre: 'KINDLE_EMAIL'/.test(leer('llaves.js')), '5 · KINDLE_EMAIL se puede guardar en Ajustes → Llaves'); }

/* 6 · El EPUB para KOReader (Ronda 7: el .azw3 que armaba Amazon no abría en KOReader) */
/* Lee un zip: cada entrada con su cabecera local (método, extra, CRC) y el directorio central. */
function crc32(b) { let c, x = 0xFFFFFFFF; for (const v of b) { c = (x ^ v) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; x = c ^ (x >>> 8); } return (x ^ 0xFFFFFFFF) >>> 0; }
function leerZip(b) {
  const fin = b.lastIndexOf(Buffer.from('504b0506', 'hex')); if (fin < 0) throw new Error('sin fin de directorio');
  const n = b.readUInt16LE(fin + 10), largo = b.readUInt32LE(fin + 12), ini = b.readUInt32LE(fin + 16), l = [];
  let p = ini;
  for (let i = 0; i < n; i++) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error('directorio central roto');
    const nl = b.readUInt16LE(p + 28), xl = b.readUInt16LE(p + 30), cl = b.readUInt16LE(p + 32), off = b.readUInt32LE(p + 42), nombre = b.slice(p + 46, p + 46 + nl).toString('utf8');
    if (b.readUInt32LE(off) !== 0x04034b50) throw new Error('cabecera local rota: ' + nombre);
    const metodo = b.readUInt16LE(off + 8), crc = b.readUInt32LE(off + 14), tam = b.readUInt32LE(off + 18), tam2 = b.readUInt32LE(off + 22), lnl = b.readUInt16LE(off + 26), lxl = b.readUInt16LE(off + 28);
    const datos = b.slice(off + 30 + lnl + lxl, off + 30 + lnl + lxl + tam);
    l.push({ nombre, metodo, extra: lxl + xl + cl, off, crcOk: crc32(datos) === crc && crc === b.readUInt32LE(p + 16), tamOk: tam === tam2 && tam === datos.length, texto: datos.toString('utf8') });
    p += 46 + nl + xl + cl;
  }
  if (p - ini !== largo) throw new Error('largo del directorio central');
  return l;
}
/* XML bien formado (lo que hace falta aquí): etiquetas que cierran en orden, atributos citados y sin repetir, entidades
   válidas, una sola raíz y nada de caracteres de control. Devuelve '' o el problema. */
function xmlBien(x) {
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(x)) return 'carácter de control';
  const s = x.replace(/^<\?xml [^?]*\?>\s*/, '').replace(/^<!DOCTYPE html>\s*/, ''), pila = [], ent = /^&(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);/;
  let i = 0, raices = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '<') {
      const m = /^<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[A-Za-z_][\w:.-]*\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>/.exec(s.slice(i));
      if (!m) return 'etiqueta mal formada: ' + s.slice(i, i + 40);
      if (m[1]) { if (pila.pop() !== m[2]) return 'cierra </' + m[2] + '> sin abrir'; }
      else {
        const at = [...m[3].matchAll(/([\w:.-]+)\s*=/g)].map(a => a[1]); if (new Set(at).size !== at.length) return 'atributo repetido en <' + m[2] + '>';
        for (let k = m[3].indexOf('&'); k >= 0; k = m[3].indexOf('&', k + 1)) if (!ent.test(m[3].slice(k))) return 'entidad mala en un atributo';
        if (!pila.length) raices++;
        if (!m[4]) pila.push(m[2]);
      }
      i += m[0].length;
    } else if (c === '&') { if (!ent.test(s.slice(i, i + 12))) return 'entidad mala: ' + s.slice(i, i + 12); i++; }
    else { if (!pila.length && !/\s/.test(c)) return 'texto fuera de la raíz'; i++; }
  }
  return pila.length ? 'sin cerrar: ' + pila.join(', ') : raices === 1 ? '' : raices + ' raíces';
}
{ const c = caja({ ia: u => '{"piezas":[' + (/Blog A/.test(u) ? '{"n":2,"titulo":"<img src=x onerror=alert(1)> & \\u0007 «Comillas»","resumen":"<script>mal()</script> texto & más ]]> fin"},{"n":1,"titulo":"Otra","resumen":"Bien."}' : '{"n":1,"titulo":"Agentes 😀","resumen":"Sí."}') + ']}' });
  ok(c.run('lecturaParaKindle_("")').version === '', '6 · sin Lectura guardada no hay versión (el Worker contesta 204)');
  const g = c.run('lecturaEnviar_({ ahora: ' + AHORA + ' })'), k = c.run('lecturaParaKindle_("")');
  const b = Buffer.from(k.epub || '', 'base64'); let z = [], err = '';
  try { z = leerZip(b); } catch (e) { err = e.message; }
  ok(!err && k.version === g.version && k.fecha === '5-dic-2026' && b.slice(0, 4).toString('hex') === '504b0304', '6 · el EPUB es un zip que se lee entero, con la versión y la fecha de la Lectura guardada' + (err ? ': ' + err : ''));
  ok(z[0] && z[0].nombre === 'mimetype' && z[0].off === 0 && z[0].metodo === 0 && z[0].extra === 0 && z[0].texto === 'application/epub+zip' && b.slice(30, 38).toString() === 'mimetype' && b.slice(38, 58).toString() === 'application/epub+zip', '6 · mimetype va primero, sin comprimir y sin campos extra («application/epub+zip» en el byte 38)');
  ok(z.length && z.every(e => e.metodo === 0 && e.crcOk && e.tamOk), '6 · cada archivo sin comprimir, con su CRC y su tamaño bien');
  const por = Object.fromEntries(z.map(e => [e.nombre, e.texto])), nombres = z.map(e => e.nombre);
  ok(['META-INF/container.xml', 'OEBPS/content.opf', 'OEBPS/nav.xhtml', 'OEBPS/toc.ncx', 'OEBPS/estilo.css', 'OEBPS/portada.xhtml', 'OEBPS/tema-1.xhtml', 'OEBPS/tema-2.xhtml', 'OEBPS/tema-3.xhtml'].every(n => nombres.includes(n)), '6 · container.xml, OPF, nav, toc.ncx, estilo, portada y un XHTML por tema (' + nombres.length + ' archivos)');
  const malos = nombres.filter(n => /\.(xml|opf|ncx|xhtml)$/.test(n)).map(n => [n, xmlBien(por[n])]).filter(x => x[1]);
  ok(!malos.length, '6 · todo el XML y XHTML está bien formado' + (malos.length ? ': ' + malos[0].join(' → ') : ''));
  const opf = por['OEBPS/content.opf'] || '', hrefs = [...opf.matchAll(/<item [^>]*href="([^"]+)"/g)].map(m => 'OEBPS/' + m[1]);
  ok(/full-path="OEBPS\/content\.opf"/.test(por['META-INF/container.xml']) && hrefs.length >= 7 && hrefs.every(h => nombres.includes(h)) && /<dc:title>Lectura de la semana · 5-dic-2026<\/dc:title>/.test(opf) && /<dc:language>es<\/dc:language>/.test(opf) && /properties="nav"/.test(opf) && /dcterms:modified">\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ</.test(opf) && /<spine toc="ncx">/.test(opf),
    '6 · el OPF: título «Lectura de la semana · 5-dic-2026», idioma, nav, fecha de cambio y todo lo que lista está en el zip');
  const t1 = por['OEBPS/tema-1.xhtml'] || '', todo = z.filter(e => /\.(xhtml|css)$/.test(e.nombre)).map(e => e.texto).join('\n');
  ok(/<h2>Renta corta y hospitalidad<\/h2>/.test(t1) && /<h3 id="p1" class="primera">&amp; +«Comillas»<\/h3>/.test(t1) && /texto &amp; más \]\]&gt; fin/.test(t1) && !/href="http/.test(t1) && /Agentes 😀/.test(por['OEBPS/tema-2.xhtml']),
    '6 · cada tema con sus piezas; lo que viene del feed y del modelo va escapado (y los emojis pasan en UTF-8); sin enlaces afuera');
  ok(!/<script|<img|<iframe|onerror|\ssrc\s*=|@import|url\(/i.test(todo) && /no hubo nada nuevo/.test(por['OEBPS/tema-3.xhtml']), '6 · sin scripts, imágenes ni nada que se baje; un tema vacío lo dice');
  const ig = c.run('lecturaParaKindle_(V_)', { V_: g.version });
  ok(ig.igual === true && !ig.epub && c.run('lecturaParaKindle_("20000101000000")').epub, '6 · con la misma versión: «igual» (304, no se arma); con otra, el libro');
  /* La Lectura guardada: la de otra semana se queda en el archivo (Ronda 8) y se lee de la caché o del Drive. */
  const id1 = JSON.parse(c.props.LECTURA_DOC).id;
  const g2 = c.run('LECTURA_DOC_MEMO_ = null; lecturaReloj_ = function () { return ' + (AHORA + 7 * 864e5) + '; }; lecturaRobot_({ action: "lectura_armar", guardar: true })')   /* la otra semana, con reloj fijo: con la hora real, el sábado de la prueba caía en la misma semana */, id2 = JSON.parse(c.props.LECTURA_DOC).id;
  ok(g2.guardada && id2 !== id1 && !c.drive[id1].papelera && !c.drive[id2].papelera, '6 · robot lectura_armar con guardar: la deja lista para el Kindle (sin correo) y la de la otra semana NO va a la papelera (queda en el archivo)');
  Object.keys(c.cache).forEach(k2 => delete c.cache[k2]);
  const d = c.run('LECTURA_DOC_MEMO_ = null; lecturaDoc_()');
  ok(d && d.version === JSON.parse(c.props.LECTURA_DOC).version && d.temas.length === 3 && d.temas[0].piezas.length >= 1 && d.temas[0].piezas.every(p => p.enlace === '' || /^https:\/\//.test(p.enlace)), '6 · lecturaDoc_ la lee del Drive (sin caché) con sus temas y piezas');
  ok(/lecturaParaKindle_\(/.test(leer('kindlepantalla.js')) && /'tengo'/.test(leer('kindlepantalla.js')), '6 · la pantalla del Kindle entrega el EPUB (op «lectura», con la versión que ya tiene)');
}

/* 7 · Revista (Ronda 8): fotos, archivo de ediciones y búsqueda */
/* Un JPEG de mentira con su SOF0 (ancho × alto) y un PNG con su IHDR, del tamaño que se pida. */
const jpeg = (w, h, largo) => { const b = Buffer.alloc(largo || 4000, 0x11); Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10]).copy(b, 0); b.fill(0x22, 6, 20); Buffer.from([0xFF, 0xC0, 0x00, 0x11, 0x08, h >> 8, h & 255, w >> 8, w & 255]).copy(b, 20); return b; };
const png = (w, h) => { const b = Buffer.alloc(3000, 0); Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').copy(b, 0); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return b; };
{ const AHO = AHORA, d1 = dias(1);
  const FEED = '<?xml version="1.0"?><rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><title>Fotos</title>' +
    '<item><title>Con media</title><link>https://f.test/a</link><pubDate>' + d1 + '</pubDate><media:thumbnail url="https://f.test/mini.jpg" width="150"/><media:content url="https://f.test/grande.jpg" medium="image" width="1600"/><media:content url="https://f.test/video.mp4" medium="video"/></item>' +
    '<item><title>Con enclosure</title><link>https://f.test/b</link><pubDate>' + d1 + '</pubDate><enclosure url="https://f.test/b.png" type="image/png" length="1"/></item>' +
    '<item><title>Con img</title><link>https://f.test/c</link><pubDate>' + d1 + '</pubDate><content:encoded><![CDATA[<p><img src="https://f.test/pixel.gif" width="1" height="1"><img src="/subidas/c.jpg?x=1&amp;y=2" width="800"></p>]]></content:encoded></item>' +
    '<item><title>Sin foto en el feed</title><link>https://f.test/d</link><pubDate>' + d1 + '</pubDate><description>Nada.</description></item>' +
    '<item><title>Foto rota</title><link>https://f.test/e</link><pubDate>' + d1 + '</pubDate><media:content url="https://f.test/webp" medium="image"/></item>' +
    '<item><title>Foto enorme</title><link>https://f.test/g</link><pubDate>' + d1 + '</pubDate><media:content url="https://f.test/enorme.jpg" medium="image"/></item>' +
    '</channel></rss>';
  Object.assign(WEB, { 'https://f.test/feed': [200, FEED], 'https://f.test/grande.jpg': [206, jpeg(1600, 900), { 'Content-Range': 'bytes 0-3999/250000' }], 'https://f.test/b.png': [200, png(900, 1300)],
    'https://f.test/subidas/c.jpg?x=1&y=2': [200, jpeg(300, 120)], 'https://f.test/d': [200, '<html><head><meta property="og:image" content="https://f.test/og.jpg"></head></html>'], 'https://f.test/og.jpg': [200, jpeg(1200, 1200)],
    'https://f.test/webp': [200, Buffer.concat([Buffer.from('RIFF0000WEBPVP8 '), Buffer.alloc(3000)])], 'https://f.test/e': [404, ''], 'https://f.test/enorme.jpg': [206, jpeg(4000, 3000), { 'content-range': 'bytes 0-3999/9000000' }], 'https://f.test/g': [404, ''] });
  const it = caja().run('lecturaParsear_(X_, "F")', { X_: FEED });
  ok(it[0].foto === 'https://f.test/grande.jpg' && it[1].foto === 'https://f.test/b.png' && it[2].foto === 'https://f.test/subidas/c.jpg?x=1&y=2' && it[3].foto === '', '7 · la foto del feed: media:content grande (no la miniatura ni el video), enclosure de imagen o la <img> del texto (sin píxeles de seguimiento; relativa → completa)');
  const cfg = { temas: [{ id: 'f', nombre: 'Fotos', fuentes: [{ nombre: 'F', url: 'https://f.test/feed' }], piezas: 8 }] };
  const c = caja({ ia: '', props: { LECTURA_CFG: JSON.stringify(cfg) } }), r = c.run('lecturaArmar_({ ahora: ' + AHO + ' })'), pz = Object.fromEntries(r.temas[0].piezas.map(p => [p.titulo, p]));
  ok(pz['Con media'].foto === 'https://f.test/grande.jpg' && pz['Con media'].fw === 1600 && pz['Con media'].fh === 900 && pz['Con enclosure'].fw === 900 && pz['Con enclosure'].fh === 1300,
    '7 · cada foto se revisa (los primeros 64 KB) y queda con su ancho y alto: JPEG por su SOF, PNG por su IHDR');
  ok(!pz['Con img'].fw && pz['Sin foto en el feed'].foto === 'https://f.test/og.jpg' && pz['Sin foto en el feed'].fw === 1200 && !pz['Foto rota'].fw && !pz['Foto enorme'].fw && r.fotos === 3,
    '7 · sin foto (o chica, WebP o de más de 3 MB): og:image de la página de la pieza si sirve; si no, la pieza va sin foto');
  ok(c.pedidos.filter(u => /grande\.jpg/.test(u)).length === 1 && r.temas[0].piezas.length === 6, '7 · una sola descarga por foto');
  const g = c.run('lecturaGuardarDoc_(R_)', { R_: r }), doc = JSON.parse(c.drive[JSON.parse(c.props.LECTURA_DOC).id].texto);
  ok(g.ok && g.n === 1 && doc.v === 3 && doc.n === 1 && doc.temas[0].piezas.find(p => p.titulo === 'Con media').fw === 1600 && !('foto' in doc.temas[0].piezas.find(p => p.titulo === 'Foto rota')), '7 · la edición guardada lleva su número (1) y solo las fotos revisadas');
  const p1 = c.run('lecturaFotoUrl_(V_, "0", String(I_))', { V_: doc.version, I_: doc.temas[0].piezas.findIndex(p => p.titulo === 'Con media') }), p2 = c.run('lecturaFotoUrl_(V_, "0", String(I_))', { V_: doc.version, I_: doc.temas[0].piezas.findIndex(p => p.titulo === 'Foto rota') }), p3 = c.run('lecturaFotoUrl_("20990101000000", "0", "0")'), p4 = c.run('lecturaFotoUrl_("x", "0", "0")');
  ok(p1.ok && p1.url === 'https://f.test/grande.jpg' && !p2.ok && p2.estado === 404 && !p3.ok && !p4.ok, '7 · la dirección de una foto, solo de una pieza guardada que la tiene (otra versión o una pieza sin foto: 404)'); }
/* El archivo: ninguna edición se tira; la misma semana reemplaza la suya; la búsqueda va por todas */
{ const c = caja({ ia: u => '{"piezas":[' + (/Blog A/.test(u) ? '{"n":1,"titulo":"Suben las tarifas en Málaga","bajada":"Un 8 % más que en 2025.","resumen":"Las tarifas de diciembre suben."}' : '{"n":1,"titulo":"Agentes para un negocio pequeño","resumen":"Cómo usarlos."}') + ']}' });
  /* Las semanas siguientes: la misma Lectura de la prueba, guardada como otra semana. */
  const guardar = semana => { c.run('LECTURA_INDICE_MEMO_ = null; LECTURA_BUSQUEDA_MEMO_ = null; LECTURA_DOC_MEMO_ = null;'); return c.run('(function () { var r = lecturaArmar_({ ahora: ' + AHORA + ' }); r.semana = S_; return lecturaGuardarDoc_(r); })()', { S_: semana }); };
  const g1 = guardar('2026-12-05'), doc1 = JSON.parse(c.props.LECTURA_DOC), g2 = guardar('2026-12-12'), doc2 = JSON.parse(c.props.LECTURA_DOC);
  const arch = JSON.parse(c.props.LECTURA_ARCHIVO || '{}'), idx = JSON.parse(c.drive[arch.indice].texto);
  ok(g1.n === 1 && g2.n === 2 && doc2.n === 2 && idx.length === 2 && idx[0].n === 2 && idx[1].n === 1 && idx[1].id === doc1.id && !c.drive[doc1.id].papelera && idx[0].titulares.length >= 2 && idx[0].temas[0] === 'Renta corta y hospitalidad' && Object.keys(arch).join() === 'indice,busqueda',
    '7 · cada semana es una edición nueva (Nº 1, Nº 2) en el archivo del Drive (índice y búsqueda); la anterior NO se tira');
  const rep2 = guardar('2026-12-12'), idx3 = JSON.parse(c.drive[arch.indice].texto);
  ok(rep2.ok && rep2.n === 2 && c.drive[doc2.id].papelera && idx3.filter(e => e.n === 2).length === 1 && idx3.length === 2 && JSON.parse(c.drive[arch.busqueda].texto).filter(x => x[0] === 2).length === JSON.parse(c.drive[arch.busqueda].texto).filter(x => x[0] === 1).length,
    '7 · la misma semana armada otra vez reemplaza su edición (mismo número, sin duplicar su búsqueda; su JSON de antes a la papelera)');
  Object.keys(c.cache).forEach(k => delete c.cache[k]);
  c.run('LECTURA_INDICE_MEMO_ = null; LECTURA_BUSQUEDA_MEMO_ = null; LECTURA_EDICIONES_MEMO_ = {}; LECTURA_DOC_MEMO_ = null;');
  const b1 = c.run('lecturaBuscar_("MALAGA")'), b2 = c.run('lecturaBuscar_("tarifas_2025")'), b3 = c.run('lecturaBuscar_("tarifas zzz")'), b4 = c.run('lecturaBuscar_("a")');
  ok(b1.total >= 2 && b1.resultados[0].n >= b1.resultados[1].n && b1.resultados.every(x => /Málaga/.test(x.titulo)) && b2.total >= 2 && b3.total === 0 && b4.total === 0 && b1.resultados[0].tema === 'Renta corta y hospitalidad',
    '7 · buscar: sin tildes ni mayúsculas, en título, bajada y resumen de todas las ediciones (lo más nuevo primero); todas las palabras tienen que estar');
  const e1 = c.run('lecturaEdicion_(1)'), e1v = c.run('lecturaEdicion_(V_)', { V_: doc1.version });
  ok(e1 && e1.n === 1 && e1.version === doc1.version && e1v === e1 && c.run('lecturaEdicion_(99)') === null, '7 · una edición anterior se lee por su número o su versión (del Drive, sin caché)');
  const ra = c.run('lecturaRobot_({ action: "lectura_archivo" })'), rb = c.run('lecturaRobot_({ action: "lectura_buscar", q: "málaga" })');
  ok(ra.ok && ra.ediciones.length === idx3.length && !JSON.stringify(ra).includes('resumen') && rb.ok && rb.total === b1.total, '7 · robot (solo lee): lectura_archivo y lectura_buscar');
  ok(/'lectura_archivo'/.test(leer('Código.js')) && /'lectura_buscar'/.test(leer('Código.js')), '7 · el robot tiene lectura_archivo y lectura_buscar'); }
/* Lo de antes de la Ronda 8: la Lectura guardada entra al archivo como la edición 1 */
{ const c = caja(); c.run('lecturaEnviar_({ ahora: ' + AHORA + ' })');
  delete c.props.LECTURA_ARCHIVO; c.run('LECTURA_INDICE_MEMO_ = null; LECTURA_BUSQUEDA_MEMO_ = null;'); Object.keys(c.cache).forEach(k => delete c.cache[k]);
  const idx = c.run('lecturaIndice_()');
  ok(idx.length === 1 && idx[0].n === 1 && JSON.parse(c.props.LECTURA_ARCHIVO).indice, '7 · la Lectura guardada antes del archivo entra como la edición 1');
  ok(c.run('lecturaNavOk_("")') && c.run('lecturaNavOk_("e47t2k3")') && c.run('lecturaNavOk_("q2_renta_corta")') && c.run('lecturaNavOk_("a0")') && !c.run('lecturaNavOk_("q0_Renta")') && !c.run('lecturaNavOk_("q0_" + "a".repeat(41))') && !c.run('lecturaNavOk_("d0e")') && !c.run('lecturaNavOk_("t0p1;x")'),
    '7 · nav de la revista: índice, edición, tema, página, pieza, archivo y búsqueda (solo a-z, 0-9 y _, hasta 40); lo demás no'); }

/* 8 · Texto limpio y texto completo (Juan, 30-nov-2026: «en lugar de un link, el texto de los artículos» y la foto del
   Kindle con «<p><strong>Release:</strong> <a href=…>datasette-charts-pie 0.1a0</a></p> <div style=…») */
const FOTO_KINDLE = '<p><strong>Release:</strong> <a href="https://github.com/simonw/datasette-charts-pie/releases/tag/0.1a0">datasette-charts-pie 0.1a0</a></p> <div style="margin:1em 0"><p>A pie chart plugin.</p></div>';
const esc = x => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
{ const c = caja(), limpio = x => c.run('lecturaLimpio_(X_, false)', { X_: x });
  const r = [FOTO_KINDLE, esc(FOTO_KINDLE), esc(esc(FOTO_KINDLE)), '<![CDATA[' + FOTO_KINDLE + ']]>', esc('<![CDATA[' + FOTO_KINDLE + ']]>'), '<script>mal()</script>' + esc(FOTO_KINDLE) + '<style>p{color:red}</style><!-- nota -->'].map(limpio);
  ok(r.every(x => x === 'Release: datasette-charts-pie 0.1a0 A pie chart plugin.'), '8 · limpieza: el caso de la foto (crudo, escapado, escapado dos veces, en CDATA, con script, estilo y comentario) queda en texto: «' + r[2] + '»');
  ok(r.every(x => !/[<>]|&lt;|&gt;|&amp;|style=|href=|mal\(/.test(x)), '8 · limpieza: nunca queda HTML visible');
  const par = c.run('lecturaLimpio_(X_, true)', { X_: esc('<p>Uno &amp; dos.</p><p>Tres&nbsp;&mdash; cuatro<br>cinco</p><ul><li>seis</li></ul>') });
  ok(par === 'Uno & dos.\n\nTres — cuatro\n\ncinco\n\n· seis', '8 · limpieza con párrafos: uno por párrafo, entidades (&nbsp;, &mdash;) decodificadas y las listas con «· »');
  ok(limpio('precio < 5 y > 3') === 'precio < 5 y > 3' && c.run('kmLecturaTexto_(X_, 200)', { X_: esc(esc('<p>Hola <b>Juan</b></p>')) }) === 'Hola Juan', '8 · un «<» de texto se queda; el tablero (kmLecturaTexto_) también limpia lo escapado dos veces');
  ok(c.run('lecturaEsRuido_({ titulo: "datasette-charts-pie 0.1a0", texto: "" })') && c.run('lecturaEsRuido_({ titulo: "Algo", texto: "Release: llm 0.19" })') && c.run('lecturaEsRuido_({ titulo: "Changelog de noviembre", texto: "" })')
    && c.run('lecturaEsRuido_({ titulo: "Snippet", texto: X_ })', { X_: 'const a = () => { b(); }; if (x == y) { return z; } '.repeat(8) }) && !c.run('lecturaEsRuido_({ titulo: "Modelos locales en una laptop", texto: "Qué corre bien y cuánto cuesta; lo probamos una semana." })'),
    '8 · notas de versión («paquete 0.1a0», «Release: …», changelog) y piezas de puro código son ruido; una pieza normal no');
  const mz = c.run('lecturaMezclar_(L_, 4)', { L_: [[1, 2, 3, 4, 5].map(i => ({ enlace: 'https://diario.test/' + i, fecha: AHORA - i * 36e5 })), [{ enlace: 'https://semanal.test/1', fecha: AHORA - 5 * 864e5 }]] });
  ok(mz.length === 4 && mz.some(x => /semanal/.test(x.enlace)) && mz[0].fecha >= mz[3].fecha, '8 · candidatas por turnos: una fuente diaria no tapa a la semanal (y quedan de la más nueva a la más vieja)');
  const largo = c.run('lecturaJuntar_(P_)', { P_: Array.from({ length: 300 }, (_, i) => 'Párrafo ' + i + ' ' + 'x'.repeat(90)) });
  ok(largo.length <= 25100 && /\[Texto recortado: sigue en la fuente\.\]$/.test(largo) && !/Párrafo 299/.test(largo), '8 · tope de 25 000 letras por pieza, cortado en un párrafo (' + largo.length + ')');
  ok(JSON.parse(c.run('JSON.stringify(LECTURA_PROMPT_)')).restricciones.some(x => /notas de versión/.test(x) && /código/.test(x)), '8 · el modelo también descarta notas de versión y piezas de código (regla general)');
}
{ const LARGO = Array.from({ length: 24 }, (_, i) => '<p>Párrafo ' + (i + 1) + ' del artículo entero sobre modelos locales que corren en una laptop y lo que cuestan de verdad.</p>').join('\n');
  const CODIGO = esc('<pre>' + 'const a = () => { b(); }; if (x == y) { return z; } '.repeat(10) + '</pre>');
  const ATOM8 = '<?xml version="1.0" encoding="utf-8"?><feed xmlns="http://www.w3.org/2005/Atom"><title>S</title>' +
    '<entry><title>datasette-charts-pie 0.1a0</title><link rel="alternate" href="https://s.test/release"/><updated>' + new Date(AHORA - 864e5).toISOString() + '</updated><content type="html">' + esc(FOTO_KINDLE) + '</content></entry>' +
    '<entry><title>Modelos locales en serio</title><link rel="alternate" href="https://s.test/local"/><updated>' + new Date(AHORA - 2 * 864e5).toISOString() + '</updated><summary>Corto.</summary><content type="html">' + esc(LARGO) + '</content></entry>' +
    '<entry><title>Agentes que reservan</title><link rel="alternate" href="https://s.test/agentes"/><updated>' + new Date(AHORA - 3 * 864e5).toISOString() + '</updated><summary type="html">' + esc('<p>Un resumen corto.</p><p><a href="https://s.test/agentes">Continue reading</a></p>') + '</summary></entry>' +
    '<entry><title>Sin página</title><link rel="alternate" href="https://s.test/caida"/><updated>' + new Date(AHORA - 4 * 864e5).toISOString() + '</updated><summary>Corto.</summary></entry>' +
    '<entry><title>Un truco de JavaScript</title><link rel="alternate" href="https://s.test/codigo"/><updated>' + new Date(AHORA - 864e5).toISOString() + '</updated><summary type="html">' + CODIGO + '</summary></entry></feed>';
  const PARR = ['Primer párrafo del artículo con el contenido de verdad sobre agentes que reservan solos en un negocio pequeño.', 'Segundo párrafo con más detalle sobre cómo funcionan, qué piden y cuánto cuestan al mes para un operador.',
    'Tercer párrafo: los casos de éxito y lo que falló, contado con calma, como un pingüino que aprende a nadar.', 'Cuarto párrafo con las ideas que se pueden llevar a otro negocio, por ejemplo a un asistente como el nuestro.'];
  const PAG8 = '<!DOCTYPE html><html><head><title>Agentes</title><script>var a = "<p>no</p>";</script><style>p{}</style></head><body>' +
    '<header><nav><ul><li><a href="/">Inicio del sitio</a></li><li><a href="/blog">Blog de la empresa</a></li></ul></nav></header>' +
    '<div class="sidebar"><p><a href="/a">Relacionado: otra nota con un enlace largo que no es del artículo</a></p></div>' +
    '<article><h1>Agentes</h1><div class="entry-content"><p>' + PARR[0] + '</p><p>' + PARR[1] + '</p><pre><code>npm install agente-secreto</code></pre><h2>Lo que aprendimos</h2><p>' + PARR[2] + '</p><p>Share this:</p>' +
    '<blockquote><p>Una cita importante de alguien que sabe del tema y lo explica con calma.</p></blockquote><p>' + PARR[3] + '</p><p>Thanks for reading! Subscribe for free.</p></div></article>' +
    '<div id="comments"><p>Comentario de un lector que no es parte del artículo pero que es bastante largo para engañar al lector de páginas.</p></div>' +
    '<footer><p>© 2026 Todos los derechos reservados</p></footer></body></html>';
  Object.assign(WEB, { 'https://s.test/atom': [200, ATOM8], 'https://s.test/agentes': [200, PAG8], 'https://s.test/caida': [404, ''] });
  const cfg = { temas: [{ id: 'ia', nombre: 'IA y asistentes para negocios', fuentes: [{ nombre: 'S', url: 'https://s.test/atom' }] }, { id: 'renta', nombre: 'Renta', fuentes: [{ nombre: 'Blog A', url: 'https://blog-a.test/feed' }] }] };
  const c = caja({ ia: '', props: { LECTURA_CFG: JSON.stringify(cfg) } }), r = c.run('lecturaArmar_({ ahora: ' + AHORA + ', sinFotos: true })'), pz = Object.fromEntries(r.temas[0].piezas.map(p => [p.titulo, p]));
  ok(!pz['datasette-charts-pie 0.1a0'] && !pz['Un truco de JavaScript'] && r.temas[0].fuentes[0].ruido === 2 && pz['Modelos locales en serio'] && pz['Agentes que reservan'], '8 · la nota de versión y la pieza de código no llegan a elegirse (la fuente dice 2 de ruido)');
  const loc = pz['Modelos locales en serio'], ag = pz['Agentes que reservan'];
  ok(loc.origen === 'feed' && /^Párrafo 1 del artículo/.test(loc.completo) && loc.completo.split('\n\n').length === 24 && !c.pedidos.includes('https://s.test/local'), '8 · texto completo del feed (content trae el artículo entero): por párrafos y sin bajar la página');
  ok(ag.origen === 'pagina' && PARR.every(x => ag.completo.includes(x)) && /Lo que aprendimos/.test(ag.completo) && /Una cita importante/.test(ag.completo),
    '8 · si el feed trae solo el comienzo («Continue reading»), se baja la página y sale el cuerpo principal (párrafos, subtítulos y citas)');
  ok(!/Inicio del sitio|Relacionado|npm install|Comentario de un lector|©|Share this|Subscribe|no<\/p>|var a =/.test(ag.completo), '8 · del cuerpo quedan fuera el menú, la barra, el código, los comentarios, el pie, los botones y los scripts');
  ok(!pz['Sin página'].completo && r.completos === 2 && r.temas.every(t => t.piezas.every(p => !('html' in p) && !('pagina0' in p))), '8 · si la página no responde, la pieza queda sin texto completo; lo crudo no se guarda');
  const corto = c.run('lecturaResumenCorto_(R_)', { R_: r });
  ok(corto.completos === 2 && corto.temas[0].con_texto_completo === 2 && corto.temas[0].titulos.some(x => /texto completo \d+ letras \(pagina\)/.test(x)) && corto.temas[0].titulos.some(x => /sin texto completo/.test(x)), '8 · el robot lectura_armar dice qué piezas traen su texto completo y de dónde');
  const c2 = caja({ ia: '', props: { LECTURA_CFG: JSON.stringify(cfg) } }); c2.run('lecturaArmar_({ ahora: ' + AHORA + ' })');
  ok(c2.pedidos.filter(u => u === 'https://s.test/agentes').length === 1, '8 · la página que se bajó para el texto completo sirve también para buscar su foto (una sola descarga)');
  /* Guardar: los textos en otro JSON del Drive; la edición dice cuántas letras tiene cada uno */
  const g = c.run('lecturaGuardarDoc_(R_)', { R_: r }), info = JSON.parse(c.props.LECTURA_DOC), doc = JSON.parse(c.drive[info.id].texto), dz = doc.temas[0].piezas;
  const tx = JSON.parse((c.drive[doc.textos] || {}).texto || '{}'), iAg = dz.findIndex(p => p.titulo === 'Agentes que reservan'), iCa = dz.findIndex(p => p.titulo === 'Sin página');
  ok(g.ok && g.textos_completos === 2 && doc.v === 3 && doc.textos && Object.keys(tx).length === 2 && dz[iAg].completo === tx['0.' + iAg].length && dz[iCa].completo === 0 && !JSON.stringify(doc).includes('Primer párrafo') && c.drive[info.id].texto.length < 95000,
    '8 · al guardar, los textos completos van en otro JSON del Drive (la edición queda chica y dice cuántas letras tiene cada pieza)');
  Object.keys(c.cache).forEach(k => delete c.cache[k]); c.run('LECTURA_TEXTOS_MEMO_ = {}; LECTURA_DOC_MEMO_ = null;');
  ok(c.run('lecturaTextoDe_(lecturaDoc_(), 0, I_)', { I_: iAg }).includes(PARR[2]) && c.run('lecturaTextoDe_(lecturaDoc_(), 0, I_)', { I_: iCa }) === '' && Object.keys(c.cache).some(k => /^lectura_c_\d{14}_0_\d$/.test(k)), '8 · el texto de una pieza se lee del Drive (sin caché) y queda en la caché por pieza');
  /* El tablero: «Leer completo» (t<n>k<m>c<p>) */
  ok(c.run('lecturaNavOk_("t0k1c0")') && c.run('lecturaNavOk_("e47t2k3c12")') && !c.run('lecturaNavOk_("t0c1")') && !c.run('lecturaNavOk_("t0k1c")') && !c.run('lecturaNavOk_("t0p1c0")'), '8 · nav del texto completo: [e<n>]t<n>k<m>c<p> (y nada más)');
  const v1 = c.run('kmLectura_({ nav: N_ })', { N_: 't0k' + iAg + 'c0' }).ver, v2 = c.run('kmLectura_({ nav: N_ })', { N_: 't0k' + iCa + 'c2' }).ver, v3 = c.run('kmLectura_({ nav: "t0" })').ver;
  ok(v1.que === 'completo' && v1.pieza.titulo === 'Agentes que reservan' && v1.pieza.texto.split('\n\n')[0] === PARR[0] && v1.pagina === 0 && v1.tema.i === 0 && v2.que === 'completo' && v2.pieza.texto === '' && v2.pagina === 2,
    '8 · kmLectura_ arma el texto completo de la pieza, por párrafos (sin texto: vacío, el dibujo lo dice)');
  ok(v3.tema.piezas[iAg].completo === true && v3.tema.piezas[iCa].completo === false, '8 · cada pieza del tema dice si tiene texto completo (para «Leer completo ›» o la línea que lo dice)');
  /* El EPUB: el texto completo, sin enlaces ni QR */
  const k = c.run('lecturaParaKindle_("")'), z = leerZip(Buffer.from(k.epub, 'base64')), por = Object.fromEntries(z.map(e => [e.nombre, e.texto])), t1 = por['OEBPS/tema-1.xhtml'] || '';
  ok(PARR.every(x => t1.includes(x.replace(/&/g, '&amp;'))) && /Texto completo/.test(t1) && /No se pudo traer el texto completo de esta pieza/.test(t1) && !/href="http|<a /.test(t1) && /Párrafo 24 del artículo/.test(t1),
    '8 · el EPUB lleva el texto completo de cada pieza (debajo del resumen), sin enlaces; sin texto, lo dice en una línea');
  const malos = z.filter(e => /\.(xml|opf|ncx|xhtml)$/.test(e.nombre)).map(e => [e.nombre, xmlBien(e.texto)]).filter(x => x[1]);
  ok(!malos.length && /tema-1\.xhtml#p1/.test(por['OEBPS/nav.xhtml']) && /<navPoint id="t1p1"/.test(por['OEBPS/toc.ncx']), '8 · EPUB bien formado y con cada pieza en el índice (nav y toc.ncx)' + (malos.length ? ': ' + malos[0].join(' → ') : ''));
  ok(c.run('lecturaParaKindle_("")').epub === k.epub && c.cache['lectura_epub_' + k.version] === 'trozos:' + Math.ceil(k.epub.length / 90000) && c.cache['lectura_epub_' + k.version + '_0'], '8 · el EPUB queda en la caché en trozos de 90 000 letras (así también el grande, con los textos completos)');
  /* La búsqueda también en el texto completo */
  c.run('LECTURA_INDICE_MEMO_ = null; LECTURA_BUSQUEDA_MEMO_ = null;');
  const b = c.run('lecturaBuscar_("pinguino")');
  ok(b.total === 1 && b.resultados[0].titulo === 'Agentes que reservan', '8 · la búsqueda encuentra una palabra que solo está en el texto completo («pingüino»)');
  /* El tema se puede renombrar por el robot (su id no cambia) */
  const rn = c.run("lecturaRobot_({ action: 'lectura_tema', tema: 'ia', nombre_nuevo: 'IA: novedades y herramientas' })"), rn2 = c.run("lecturaTema_({ tema: 'renta', nombre_nuevo: 'ia: novedades y herramientas' })");
  ok(rn.ok && rn.tema === 'IA: novedades y herramientas' && c.run('lecturaCfg_()').temas[0].id === 'ia' && !rn2.ok, '8 · lectura_tema con nombre_nuevo renombra el tema (mismo id); no deja dos temas con el mismo nombre'); }

/* 9 · Lectura sin internet (Ronda 9, Juan 30-nov-2026: «que esté todo precargado»): el mapa y cuánto pesa */
{ const c = caja();
  /* El dibujo de mentira (kindlerevista.js tiene el de verdad; .github/kindle-pantalla.js lo prueba con él): una página por
     pieza y, en el texto completo, una por cada 1000 letras. */
  let llamadas = 0;
  c.run('var KT_W_ = 1024, KT_H_ = 758, KR_ARCHIVO_POR_ = 3, KR_INDICE_TEMAS_ = 5; function ktPincel_(lz) { return { lz: lz }; }');
  c.ctx.krPaginas_ = (p, v) => { llamadas++; const l = []; v.tema.piezas.forEach(q => { const n = v.completo ? Math.max(1, Math.ceil(String(q.texto || '').length / 1000)) : 1; for (let k = 0; k < n; k++) l.push({ j: q.p }); }); return l; };
  c.ctx.lecturaDoc_ = () => null;
  const sin = c.run('lecturaMapa_()');
  ok(sin.ok && sin.version === '' && !sin.ediciones, '9 · sin Lectura guardada, el mapa no tiene versión (el Kindle no guarda nada)');
  const ed = (n, ts) => ({ n, version: String(20261205060000 - (50 - n) * 7000000), ts, temas: [{ nombre: 'Renta corta', piezas: [{ titulo: 'Uno', resumen: 'r', completo: 2500, foto: 'https://fotos.prueba.test/a.jpg', fw: 1200, fh: 800 }, { titulo: 'Dos', resumen: 'r', completo: 0 }] }, { nombre: 'Vacío', piezas: [] }] });
  const DOCS = {}; for (let n = 50; n >= 40; n--) DOCS[n] = ed(n, AHORA - (50 - n) * 7 * 864e5);
  c.ctx.lecturaDoc_ = () => DOCS[50];
  c.ctx.lecturaIndice_ = () => Object.keys(DOCS).map(Number).sort((a, b) => b - a).map(n => ({ n, version: DOCS[n].version, ts: DOCS[n].ts }));
  c.ctx.lecturaEdicion_ = v => { const d = Object.values(DOCS).find(x => x.version === String(v)); return d && d.n !== 47 ? d : null; };   // la 47 no se puede leer
  c.ctx.lecturaTextoDe_ = () => 'x'.repeat(2500);
  const m = c.run('lecturaMapa_()'), e0 = m.ediciones[0], ns = m.ediciones.map(e => e.n);
  ok(m.version === DOCS[50].version && m.n === 50 && m.archivo === 4 && ns.join() === '50,49,48,46,45,44,43,42' && JSON.stringify(e0.temas) === '[[2,[0,1],[3,0]],[0,[]]]' && JSON.stringify(e0.fotos) === '[[0,0]]'
    && m.ediciones.slice(1).every(e => e.temas[0].length === 2 && e.temas[0][0] === 2),
    '9 · el mapa: esta semana (páginas, dónde empieza cada pieza y su texto completo: 3 páginas o 0) y hasta 8 anteriores (sin textos completos; la que no se lee no entra), las fotos por [tema, pieza] y las páginas del archivo');
  const antes = llamadas, m2 = c.run('lecturaMapa_()');
  ok(llamadas === antes && JSON.stringify(m2) === JSON.stringify(m) && Object.keys(c.cache).some(k => /^lectura_mapa_3_20261205060000_10_principal_/.test(k)), '9 · el mapa queda en la caché 6 h por versión (no se vuelve a repartir)');
  ok(!/https?:|fotos\.prueba/.test(JSON.stringify(m)), '9 · el mapa no lleva las direcciones de las fotos (el Kindle las pide por [tema, pieza] al Worker)');
  const r = c.run("lecturaRobot_({ action: 'lectura_mapa' })");
  ok(r.ok && r.semana.paginas === 1 + 2 + 3 + 4 && r.semana.fotos === 1 && r.anteriores.length === 7 && r.anteriores.every(x => x.paginas === 3 && x.fotos === 1) && /case 'lectura_mapa'/.test(leer('Código.js')),
    '9 · robot «lectura_mapa» (solo lee): cuánto guarda el Kindle (esta semana: índice, resúmenes, textos completos y archivo; las anteriores sin textos completos)'); }

/* 10 · Fuentes y Mis temas (Ronda 10, Juan 30-nov-2026: las fuentes nuevas, el catálogo de temas base y «que el usuario
   elija sus temas favoritos: todos visibles y se pueden seleccionar múltiples») */
{ /* El catálogo se suma solo a una configuración guardada; un tema del catálogo quitado no vuelve */
  const c = caja(), cfg = () => c.run('lecturaCfg_()'), CAT = c.run('LECTURA_DEF_.temas.map(t => t.id)');
  const ids0 = cfg().temas.map(t => t.id);
  ok(ids0.slice(0, 3).join() === 'renta,ia,vacio' && CAT.every(id => ids0.includes(id)) && ids0.length === 3 + CAT.length - 2, '10 · el catálogo se suma solo a la configuración guardada (los temas que ya estaban quedan como estaban, primero)');
  const q = c.run("lecturaTema_({ tema: 'cultura', quitar: true })");
  ok(q.ok && !cfg().temas.some(t => t.id === 'cultura') && cfg().quitados.includes('cultura'), '10 · un tema del catálogo quitado a propósito queda en «quitados» y no vuelve solo');
  /* Guardada en trozos (cada valor de propiedad, menos de 9 KB) */
  ok(/^trozos:\d$/.test(c.props.LECTURA_CFG) && Number(c.props.LECTURA_CFG.slice(7)) >= 2 && Object.keys(c.props).filter(k => /^LECTURA_CFG_\d$/.test(k)).every(k => c.props[k].length <= 8000) && cfg().temas.length === ids0.length - 1,
    '10 · la configuración con el catálogo pasa de 9 KB: se guarda en trozos (LECTURA_CFG = «trozos:n») y se lee entera');
  const chica = { temas: [CFG_PRUEBA.temas[0]], quitados: CAT.filter(id => id !== 'renta') }; c.run('lecturaGuardar_(X_)', { X_: chica });
  ok(c.props.LECTURA_CFG.charAt(0) === '{' && !Object.keys(c.props).some(k => /^LECTURA_CFG_\d$/.test(k)), '10 · si vuelve a caber en uno, los trozos viejos se borran');

  /* Los marcados: de fábrica, cambiar, el tope */
  const cf = caja({ props: { LECTURA_FAVORITOS: undefined } }); delete cf.props.LECTURA_FAVORITOS;
  const fav0 = cf.run('lecturaFavoritos_()'), FAV = cf.run('LECTURA_FAV_DEF_'), MAX = cf.run('LECTURA_MAX_ACTIVOS_');
  ok(MAX === 10 && FAV.join() === 'renta,ia,anthropic,crianza,finanzas,noticias,politica,trading,psicologia,fe' && fav0.join() === 'renta,ia,vacio,crianza,finanzas,noticias,politica,trading,psicologia,fe',
    '10 · marcados de fábrica: los 5 de antes, Anthropic y Claude, política, trading, psicología y fe (y los temas propios), en el orden del catálogo hasta el tope de 10 (con un tema propio, el último no cabe)');
  const f1 = cf.run("lecturaFavoritosCambiar_('+ciencia, -vacio')"), f2 = cf.run("lecturaFavoritosCambiar_('+tecnologia, +negocios')"), f3 = cf.run("lecturaFavoritosCambiar_('política, Trading')"), f4 = cf.run("lecturaFavoritosCambiar_('cocina marciana')");
  ok(f1.ok && f1.favoritos.includes('Ciencia') && !f1.favoritos.includes('Tema sin nada') && !f2.ok && /máximo es 10/.test(f2.error) && f3.ok && f3.favoritos.join() === 'Política y actualidad,Trading' && JSON.parse(cf.props.LECTURA_FAVORITOS).join() === 'politica,trading' && !f4.ok && /No encontré/.test(f4.error),
    '10 · cambiar los marcados: «+tema» y «-tema» suman o quitan; una lista los reemplaza; más de 10 o un tema que no existe no se guardan');
  ok(!cf.run("lecturaFavoritosMascara_('fffff')").ok && !cf.run("lecturaFavoritosMascara_('0')").ok && cf.run("lecturaFavoritosMascara_('3')").ok && JSON.parse(cf.props.LECTURA_FAVORITOS).join() === 'renta,ia',
    '10 · la máscara del Kindle (bit i = tema i): fuera del catálogo o vacía, no; «3» = los dos primeros');
  const rl = cf.run("lecturaRobot_({ action: 'lectura_temas_favoritos' })"), rs = cf.run("lecturaRobot_({ action: 'lectura_temas_favoritos', temas: ['fe', 'psicologia'] })");
  ok(rl.ok && rl.max === 10 && rl.temas.length >= 15 && rl.temas.filter(t => t.marcado).map(t => t.id).join() === 'renta,ia' && rl.temas.filter(t => t.id !== 'vacio').every(t => t.linea) && rs.ok && JSON.parse(cf.props.LECTURA_FAVORITOS).join() === 'psicologia,fe',
    '10 · robot lectura_temas_favoritos: sin temas, todos con su línea y si están marcados; con temas, los cambia');
  const h0 = cf.run("lecturaHerramienta_({ email: 'ana@prueba.test' }, { tema: '+ciencia' })"), h1 = cf.run("lecturaHerramienta_({ email: 'juan@prueba.test', principal: true }, { tema: '+ciencia' })"), h2 = cf.run("lecturaHerramienta_({ email: 'juan@prueba.test', principal: true }, {})");
  ok(!h0.ok && h1.ok && h1.favoritos.includes('Ciencia') && h2.max_marcados === 10 && h2.temas.some(t => t.tema === 'Ciencia' && t.marcado) && /tema «\+a,-b» marca/.test(leer('agente.js')) && /case 'lectura_temas_favoritos'/.test(leer('Código.js')),
    '10 · Alma (lectura_ajustar con tema «+a, -b») marca o desmarca solo con Juan, y su lista dice cuáles están marcados');
  cf.run("lecturaTema_({ tema: 'diseno', quitar: true })");   // 20 temas = el tope: lugar para uno nuevo
  const t1 = cf.run("lecturaTema_({ tema: 'Viajes con niños', linea: 'Destinos tranquilos' })"), cf2 = caja(); cf2.run("lecturaTema_({ tema: 'diseno', quitar: true })"); cf2.props.LECTURA_FAVORITOS = JSON.stringify(cf2.run('lecturaCfg_()').temas.slice(0, 10).map(t => t.id));
  const t2 = cf2.run("lecturaTema_({ tema: 'Viajes con niños' })");
  ok(t1.ok && t1.marcado === true && JSON.parse(cf.props.LECTURA_FAVORITOS).includes('viajes-con-ninos') && cf.run('lecturaCfg_()').temas.find(t => t.id === 'viajes-con-ninos').linea === 'Destinos tranquilos' && t2.ok && t2.marcado === false && /máximo/.test(t2.aviso_mis_temas),
    '10 · un tema nuevo entra marcado si hay lugar (si ya hay 10, lo dice)');

  /* El armado: solo los marcados, cada feed una vez */
  const doble = { temas: [CFG_PRUEBA.temas[0], { id: 'otro', nombre: 'Otro con Blog A', fuentes: [{ nombre: 'Blog A otra vez', url: 'https://www.blog-a.test/feed/' }] }, CFG_PRUEBA.temas[1]] };
  const ca = caja({ props: { LECTURA_CFG: JSON.stringify(doble), LECTURA_FAVORITOS: '["renta","otro"]' } }), ra = ca.run('lecturaArmar_({ ahora: ' + AHORA + ' })');
  ok(ra.temas.map(t => t.id).join() === 'renta,otro' && ca.ia.length === 2 && ca.pedidos.filter(u => /blog-a\.test\/feed/.test(u)).length === 1 && !ca.pedidos.some(u => /blog-b/.test(u)) && ra.temas[1].fuentes[0].ok && ra.temas[1].fuentes[0].nombre === 'Blog A otra vez',
    '10 · el sábado entran solo los temas marcados (un pedido al modelo por tema) y un feed que está en dos temas se baja una sola vez');
  const ct = caja(); ct.run('LECTURA_IA_SEG_ = -1'); const rt = ct.run('lecturaArmar_({ ahora: ' + AHORA + ' })');
  ok(!ct.ia.length && rt.piezas > 0 && rt.temas.every(t => t.ia === false), '10 · si el armado ya va largo (Apps Script corta a los 6 min), los temas que faltan salen sin resumen pero salen');

  /* YouTube: título, descripción y miniatura; nunca el video ni su página */
  const hoy = new Date(AHORA - 864e5).toISOString(), ayer = new Date(AHORA - 2 * 864e5).toISOString();
  const YT = '<?xml version="1.0" encoding="UTF-8"?><feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom"><title>Canal de Trading</title>' +
    '<entry><id>yt:video:AAAAAAAAAAA</id><yt:videoId>AAAAAAAAAAA</yt:videoId><title>Cómo manejar el riesgo en cada operación</title><link rel="alternate" href="https://www.youtube.com/watch?v=AAAAAAAAAAA"/><published>' + hoy + '</published>' +
    '<media:group><media:title>Cómo manejar el riesgo</media:title><media:thumbnail url="https://i1.ytimg.com/vi/AAAAAAAAAAA/hqdefault.jpg" width="480" height="360"/><media:description>En este video explico por qué arriesgar solo el 1 % de la cuenta en cada operación cambia todo.\nVemos tres ejemplos con forex y con índices, y cómo poner el stop antes de entrar.\n\nhttps://tmafx.test/curso\nSuscríbete\nFollow me on Instagram</media:description></media:group></entry>' +
    '<entry><id>yt:video:BBBBBBBBBBB</id><yt:videoId>BBBBBBBBBBB</yt:videoId><title>El truco del día #shorts</title><link rel="alternate" href="https://www.youtube.com/shorts/BBBBBBBBBBB"/><published>' + ayer + '</published><media:group><media:description>Rápido.</media:description></media:group></entry></feed>';
  const YTU = 'https://www.youtube.com/feeds/videos.xml?channel_id=UCprueba';
  Object.assign(WEB, { [YTU]: [200, YT], 'https://i.ytimg.com/vi/AAAAAAAAAAA/maxresdefault.jpg': [404, ''], 'https://i.ytimg.com/vi/AAAAAAAAAAA/hqdefault.jpg': [200, jpeg(480, 360)] });
  const it = caja().run('lecturaParsear_(X_, "TMA")', { X_: YT });
  ok(it.length === 2 && it[0].video === true && /arriesgar solo el 1 %/.test(it[0].texto) && it[0].foto === 'https://i.ytimg.com/vi/AAAAAAAAAAA/maxresdefault.jpg' && it[0].fotoAlt === 'https://i.ytimg.com/vi/AAAAAAAAAAA/hqdefault.jpg' && caja().run('lecturaEsRuido_(X_)', { X_: it[1] }) && !caja().run('lecturaEsRuido_(X_)', { X_: it[0] }),
    '10 · YouTube: cada video trae su título, su descripción como texto y su miniatura (la grande); los Shorts quedan fuera');
  const cy = caja({ ia: '', props: { LECTURA_CFG: JSON.stringify({ temas: [{ id: 'trading', nombre: 'Trading', fuentes: [{ nombre: 'The Moving Average', url: YTU }] }] }) } });
  const ry = cy.run('lecturaArmar_({ ahora: ' + AHORA + ' })'), py = ry.temas[0].piezas;
  ok(py.length === 1 && py[0].video && /^Video en YouTube · The Moving Average\. Lo que dice su descripción:\n\n/.test(py[0].completo) && /cómo poner el stop/.test(py[0].completo) && !/https?:|Suscríbete|Follow me/.test(py[0].completo) && py[0].origen === 'video'
    && py[0].fw === 480 && py[0].foto === 'https://i.ytimg.com/vi/AAAAAAAAAAA/hqdefault.jpg' && !cy.pedidos.some(u => /youtube\.com\/(watch|shorts)/.test(u)) && /\(video\)/.test(cy.ia.length ? cy.ia[0].user : '(video)'),
    '10 · un video: su texto completo es la descripción y empieza con «Video en YouTube» (sin enlaces ni «suscríbete»); sin miniatura grande, la mediana; nunca se baja su página');
  const gy = cy.run('lecturaGuardarDoc_(X_)', { X_: ry }), dy = JSON.parse(cy.drive[JSON.parse(cy.props.LECTURA_DOC).id].texto), qy = dy.temas[0].piezas[0];
  const epy = Buffer.from(cy.run('lecturaEpub_(D_)', { D_: Object.assign(dy, { version: gy.version }) })).toString('utf8');
  ok(gy.ok && qy.video === 1 && qy.completo > 0 && cy.run('kmLecturaPieza_(Q_, 0, 0)', { Q_: qy }).video === true && /Video en YouTube/.test(epy), '10 · guardado: la pieza dice que es un video (el tablero y el EPUB lo muestran: «Video en YouTube») y su descripción queda como texto completo');

  /* lectura_probar: solo lee */
  const cp0 = caja(), antes = cp0.props.LECTURA_CFG, pr = cp0.run("lecturaRobot_({ action: 'lectura_probar', url: 'https://revista.test/' })"), py0 = cp0.run("lecturaRobot_({ action: 'lectura_probar', url: X_ })", { X_: YTU }), pm = cp0.run("lecturaRobot_({ action: 'lectura_probar', url: 'javascript:1' })");
  ok(pr.ok && pr.url === 'https://revista.test/feed/' && pr.items > 0 && pr.canal === 'Blog A' && pr.ultimos.length === 3 && py0.ok && py0.videos === 2 && typeof py0.recientes === 'number' && py0.ultima === new Date(AHORA - 864e5).toISOString().slice(0, 10) && py0.canal === 'Canal de Trading' && !pm.ok && cp0.props.LECTURA_CFG === antes && /case 'lectura_probar'/.test(leer('Código.js')),
    '10 · robot lectura_probar (solo lee): prueba una dirección como lectura_fuente y dice el canal, cuántas piezas, cuántas de la semana y cuántas son video, sin guardar nada');
}

/* 9 · Lectura sin internet (Ronda 9, Juan 30-nov-2026: «que esté todo precargado»): el mapa y cuánto pesa */
{ const c = caja();
  /* El dibujo de mentira (kindlerevista.js tiene el de verdad; .github/kindle-pantalla.js lo prueba con él): una página por
     pieza y, en el texto completo, una por cada 1000 letras. */
  let llamadas = 0;
  c.run('var KT_W_ = 1024, KT_H_ = 758, KR_ARCHIVO_POR_ = 3, KR_INDICE_TEMAS_ = 5; function ktPincel_(lz) { return { lz: lz }; }');
  c.ctx.krPaginas_ = (p, v) => { llamadas++; const l = []; v.tema.piezas.forEach(q => { const n = v.completo ? Math.max(1, Math.ceil(String(q.texto || '').length / 1000)) : 1; for (let k = 0; k < n; k++) l.push({ j: q.p }); }); return l; };
  c.ctx.lecturaDoc_ = () => null;
  const sin = c.run('lecturaMapa_()');
  ok(sin.ok && sin.version === '' && !sin.ediciones, '9 · sin Lectura guardada, el mapa no tiene versión (el Kindle no guarda nada)');
  const ed = (n, ts) => ({ n, version: String(20261205060000 - (50 - n) * 7000000), ts, temas: [{ nombre: 'Renta corta', piezas: [{ titulo: 'Uno', resumen: 'r', completo: 2500, foto: 'https://fotos.prueba.test/a.jpg', fw: 1200, fh: 800 }, { titulo: 'Dos', resumen: 'r', completo: 0 }] }, { nombre: 'Vacío', piezas: [] }] });
  const DOCS = {}; for (let n = 50; n >= 40; n--) DOCS[n] = ed(n, AHORA - (50 - n) * 7 * 864e5);
  c.ctx.lecturaDoc_ = () => DOCS[50];
  c.ctx.lecturaIndice_ = () => Object.keys(DOCS).map(Number).sort((a, b) => b - a).map(n => ({ n, version: DOCS[n].version, ts: DOCS[n].ts }));
  c.ctx.lecturaEdicion_ = v => { const d = Object.values(DOCS).find(x => x.version === String(v)); return d && d.n !== 47 ? d : null; };   // la 47 no se puede leer
  c.ctx.lecturaTextoDe_ = () => 'x'.repeat(2500);
  const m = c.run('lecturaMapa_()'), e0 = m.ediciones[0], ns = m.ediciones.map(e => e.n);
  ok(m.version === DOCS[50].version && m.n === 50 && m.archivo === 4 && ns.join() === '50,49,48,46,45,44,43,42' && JSON.stringify(e0.temas) === '[[2,[0,1],[3,0]],[0,[]]]' && JSON.stringify(e0.fotos) === '[[0,0]]'
    && m.ediciones.slice(1).every(e => e.temas[0].length === 2 && e.temas[0][0] === 2),
    '9 · el mapa: esta semana (páginas, dónde empieza cada pieza y su texto completo: 3 páginas o 0) y hasta 8 anteriores (sin textos completos; la que no se lee no entra), las fotos por [tema, pieza] y las páginas del archivo');
  const antes = llamadas, m2 = c.run('lecturaMapa_()');
  ok(llamadas === antes && JSON.stringify(m2) === JSON.stringify(m) && Object.keys(c.cache).some(k => /^lectura_mapa_3_20261205060000_10_principal_/.test(k)), '9 · el mapa queda en la caché 6 h por versión (no se vuelve a repartir)');
  ok(!/https?:|fotos\.prueba/.test(JSON.stringify(m)), '9 · el mapa no lleva las direcciones de las fotos (el Kindle las pide por [tema, pieza] al Worker)');
  const r = c.run("lecturaRobot_({ action: 'lectura_mapa' })");
  ok(r.ok && r.semana.paginas === 1 + 2 + 3 + 4 && r.semana.fotos === 1 && r.anteriores.length === 7 && r.anteriores.every(x => x.paginas === 3 && x.fotos === 1) && /case 'lectura_mapa'/.test(leer('Código.js')),
    '9 · robot «lectura_mapa» (solo lee): cuánto guarda el Kindle (esta semana: índice, resúmenes, textos completos y archivo; las anteriores sin textos completos)'); }

/* 11 · Armado por partes (Juan, 30-nov-2026: con 9 temas el armado llegó al tope de 200 s y 3 temas salieron sin la
   selección del modelo; Política trajo fútbol y un escándalo, Trading todo de BabyPips y sin texto completo; Psicología y
   Fe con 1 pieza). Con un reloj de mentira: cada respuesta del modelo tarda 40 s. */
{ const H = AHORA, item = (dom, k, horas) => '<item><title>Pieza ' + k + ' de ' + dom + '</title><link>https://' + dom + '/a' + k + '</link><pubDate>' + new Date(H - horas * 3600e3).toUTCString() + '</pubDate><description>Entradilla de la pieza ' + k + ' de ' + dom + '.</description></item>';
  const rss = (dom, l) => '<?xml version="1.0"?><rss version="2.0"><channel><title>' + dom + '</title>' + l.map(x => item(dom, x[0], x[1])).join('') + '</channel></rss>';
  const articulo = dom => '<html><body><article>' + Array.from({ length: 6 }, (_, i) => '<p>Párrafo ' + i + ' de ' + dom + ': ' + 'una idea con contexto y datos que se explica con calma. '.repeat(3) + '</p>').join('') + '</article></body></html>';
  const temas = [], web = {};
  for (let i = 1; i <= 9; i++) {
    const dom = 'f' + i + '.test'; web['https://' + dom + '/feed'] = [200, rss(dom, [[1, 5], [2, 10], [3, 20], [4, 30]])];
    for (let k = 1; k <= 4; k++) web['https://' + dom + '/a' + k] = [200, articulo(dom)];
    temas.push({ id: 't' + i, nombre: 'Tema ' + i, enfoque: 'lo de fondo', fuentes: [{ nombre: 'Fuente ' + i, url: 'https://' + dom + '/feed' }] });
  }
  /* El tema 1 tiene variedad: X trae 6 piezas (las más nuevas), Y 2 y Z 1 (bloqueada: no deja bajar sus páginas). */
  web['https://x.test/feed'] = [200, rss('x.test', [[1, 1], [2, 2], [3, 3], [4, 4], [5, 5], [6, 6]])];
  web['https://y.test/feed'] = [200, rss('y.test', [[1, 30], [2, 40]])];
  web['https://z.test/feed'] = [200, rss('z.test', [[1, 50]])];
  ['x', 'y'].forEach(d => { for (let k = 1; k <= 6; k++) web['https://' + d + '.test/a' + k] = [200, articulo(d)]; });
  web['https://z.test/a1'] = [403, 'Attention Required'];
  temas[0].fuentes = [{ nombre: 'X', url: 'https://x.test/feed' }, { nombre: 'Y', url: 'https://y.test/feed' }, { nombre: 'Z', url: 'https://z.test/feed' }];
  /* El tema 9 es lento: 1 pieza en 7 días y 2 más de hace 10 y 12 días. */
  web['https://f9.test/feed'] = [200, rss('f9.test', [[1, 30], [2, 240], [3, 290]])];
  Object.assign(WEB, web);
  let reloj = H; const falla = {};
  const modelo = u => { reloj += 40e3; const tema = (/TEMA: (Tema \d)/.exec(u) || [])[1]; if (falla[tema]) { falla[tema]--; return ''; }
    const n = (u.match(/^\[\d+\]/gm) || []).length; return JSON.stringify({ piezas: Array.from({ length: n }, (_, i) => ({ n: i + 1, titulo: 'Elegida ' + (i + 1), bajada: 'Por qué importa.', resumen: 'Resumen del modelo.' })) }); };
  const nueva = () => { const c = caja({ ia: modelo, props: { LECTURA_CFG: JSON.stringify({ temas }) } }); c.run('lecturaReloj_ = function () { return RELOJ_(); }', { RELOJ_: () => reloj }); return c; };
  const st = c => JSON.parse(c.props.LECTURA_ARMADO || 'null'), seguir = c => c.activadores.filter(a => a.h === 'lecturaSeguir');

  /* Primera vuelta: 3 temas (120 s a 40 s cada uno); nada se publica todavía; la vuelta siguiente queda programada */
  reloj = H; const c = nueva(); c.props.LECTURA_DOC = JSON.stringify({ id: 'vieja', version: '20261128060000', semana: '2026-11-28', n: 7 });
  const v1 = c.run('lecturaEnviar_({ ahora: ' + H + ' })'), s1 = st(c);
  ok(v1.ok && v1.armando && s1 && s1.hechos.join() === 't1,t2,t3' && c.ia.length === 3 && JSON.parse(c.props.LECTURA_DOC).id === 'vieja' && seguir(c).length === 1 && seguir(c)[0].after === 60000 && !s1.turno,
    '11 · la primera vuelta arma 3 temas con el modelo (120 s) y no publica nada: la edición vigente sigue; la vuelta siguiente queda en 1 min');
  ok(JSON.parse(c.drive[s1.avance].texto).temas.t1.piezas.length === 5, '11 · lo armado queda en el avance (un JSON del Drive del Hub) para la vuelta siguiente');
  /* Dos vueltas a la vez no: con el turno tomado, contesta «ocupado» sin llamar al modelo */
  const ocupada = st(c); ocupada.turno = reloj + 100e3; c.props.LECTURA_ARMADO = JSON.stringify(ocupada);
  const vo = c.run('lecturaArmadoVuelta_()'); ocupada.turno = 0; c.props.LECTURA_ARMADO = JSON.stringify(ocupada);
  ok(vo.ok && vo.ocupado && c.ia.length === 3, '11 · si otra vuelta está corriendo, no se pisan');
  /* El modelo falla en el tema 5: se reintenta en la vuelta siguiente */
  falla['Tema 5'] = 1; reloj += 60e3; c.run('lecturaSeguir()'); const s2 = st(c);
  ok(s2 && s2.hechos.join() === 't1,t2,t3,t4,t6' && s2.intentos.t5 === 1 && JSON.parse(c.props.LECTURA_DOC).id === 'vieja', '11 · el modelo no contestó en un tema: queda para la vuelta siguiente (los demás siguen) y nada se publica');
  reloj += 60e3; c.run('lecturaSeguir()'); const s3 = st(c);
  ok(s3 && s3.hechos.join() === 't1,t2,t3,t4,t6,t5,t7,t8' && JSON.parse(c.props.LECTURA_DOC).id === 'vieja', '11 · la tercera vuelta reintenta el que falló y sigue; con un tema pendiente todavía no se publica');
  reloj += 60e3; const fin = c.run('lecturaSeguir(); lecturaArmado_()');
  const info = JSON.parse(c.props.LECTURA_DOC || '{}'), doc = c.drive[info.id] ? JSON.parse(c.drive[info.id].texto) : { temas: [] }, ult = JSON.parse(c.props.LECTURA_ULTIMA || '{}');
  ok(fin === null && doc.temas.map(t => t.id).join() === 't1,t2,t3,t4,t5,t6,t7,t8,t9' && c.ia.length === 10 && !c.props.LECTURA_ARMADO && !seguir(c).length && c.drive[s1.avance].papelera && ult.estado === 'lista',
    '11 · al terminar TODOS los temas (cada uno pasó por el modelo; el 5 al segundo intento), la edición se guarda completa, en el orden de Mis temas; el avance va a la papelera y no queda activador');
  ok(doc.temas.length && doc.temas.every(t => t.piezas.length && t.piezas.every(p => p.titulo.startsWith('Elegida'))) && doc.temas.slice(1, 8).every(t => t.piezas.every(p => p.completo > 0)), '11 · todos con la selección del modelo y con su texto completo');
  /* Variedad: 2 por fuente si hay variedad; el modelo eligió las 5 más nuevas (casi todas de X) y de X solo entran 2 */
  const t1 = doc.temas[0] || { piezas: [] }, por = {}; t1.piezas.forEach(p => { por[p.fuente] = (por[p.fuente] || 0) + 1; });
  const pedido = n => (c.ia.find(x => new RegExp('TEMA: Tema ' + n + '\\n').test(x.user)) || { user: '' }).user;
  ok(/MÁXIMO POR FUENTE: 2/.test(pedido(1)) && por.X === 2 && por.Y === 2 && por.Z === 1 && /MÁXIMO POR FUENTE: 5/.test(pedido(2)),
    '11 · variedad de fuentes: el pedido dice el máximo por fuente (2 si hay variedad; una sola fuente, todas) y el código lo cumple aunque el modelo no');
  ok(c.run('lecturaTopeFuente_(X_, 5)', { X_: [{ fuente: 'TMA' }, { fuente: 'BabyPips' }] }) === 3 && c.run('lecturaVariadas_(X_, 5, 2).length', { X_: [{ fuente: 'a' }, { fuente: 'a' }, { fuente: 'a' }, { fuente: 'b' }] }) === 3,
    '11 · con 2 fuentes y 5 piezas, hasta 3 de una (Trading: TMA y BabyPips); sin el modelo, lo más nuevo también con variedad');
  const sys = JSON.parse(c.ia[0].system);
  ok(sys.restricciones.some(r => /deportes, farándula/.test(r) && /escándalos personales/.test(r) && /salvo que el tema sea de eso/.test(r)) && sys.pasos.some(r => /análisis y noticias de fondo/.test(r)), '11 · el pedido al modelo descarta deportes, farándula, escándalos y sucesos sin relevancia (salvo que el tema sea de eso) y prefiere lo de fondo');
  /* La página que no se deja bajar: la pieza queda con su resumen y el robot dice por qué */
  const av = JSON.parse(c.drive[s1.avance].texto), rc = c.run('lecturaResumenCorto_(lecturaEdicionDe_(X_, ' + H + '))', { X_: [av.temas.t1] }).temas[0];
  ok(rc.titulos.some(x => /· Z · sin texto completo: la página no se deja bajar \(HTTP 403\)/.test(x)) && (t1.piezas.find(p => p.fuente === 'Z') || {}).resumen === 'Resumen del modelo.', '11 · una página bloqueada (BabyPips): la pieza lleva el resumen del modelo y el robot dice «la página no se deja bajar (HTTP 403)»');
  /* Tema lento: 14 días */
  ok(av.temas.t9.dias === 14 && av.temas.t9.piezas.length === 3 && av.temas.t2.dias === 7, '11 · un tema con menos de 3 piezas en 7 días las busca en 14 (fuentes semanales o lentas)');

  /* No repite lo que salió en las ediciones anteriores */
  reloj = H; const cv = nueva(); cv.run('lecturaVistos_ = function () { return { "f9.test/a2": 1 }; }');
  cv.run('lecturaEnviar_({ ahora: ' + H + ' })'); for (let k = 0; k < 4 && cv.props.LECTURA_ARMADO; k++) { reloj += 60e3; cv.run('lecturaSeguir()'); }
  const dv = cv.props.LECTURA_DOC ? JSON.parse(cv.drive[JSON.parse(cv.props.LECTURA_DOC).id].texto) : { temas: [] }, e9 = dv.temas[8] || { piezas: [] };
  ok(e9.piezas.length === 2 && !e9.piezas.some(p => /f9\.test\/a2$/.test(p.enlace)), '11 · lo que ya salió en una edición anterior no se repite');
  const cx = caja(); cx.run('lecturaIndice_ = function () { return [{ semana: "2026-12-05", version: "1" }, { semana: "2026-11-28", version: "2" }, { semana: "2026-11-21", version: "3" }, { semana: "2026-11-14", version: "4" }]; }; lecturaEdicion_ = function (v) { return { temas: [{ piezas: [{ enlace: "https://www.e" + v + ".test/x/" }] }] }; };');
  ok(Object.keys(cx.run('lecturaVistos_("2026-12-05")')).join() === 'e2.test/x,e3.test/x', '11 · lo ya salido = las 2 ediciones anteriores a esta semana (la misma semana armada otra vez no cuenta)');

  /* Si una vuelta se corta (6 min), el turno vence solo, el activador de respaldo la sigue y el tema se reintenta */
  reloj = H; const cc = nueva(); cc.run('var COMPLETAR_ = lecturaCompletar_; lecturaCompletar_ = function () { throw new Error("se acabó el tiempo"); };');
  let corto = ''; try { cc.run('lecturaEnviar_({ ahora: ' + H + ' })'); } catch (e) { corto = String(e.message); }
  const sc = st(cc) || { intentos: {}, hechos: [] };
  ok(/tiempo/.test(corto) && sc.intentos.t1 === 1 && !sc.hechos.length && sc.turno > reloj && seguir(cc).length === 1 && seguir(cc)[0].after === 360000, '11 · una vuelta que se corta deja su intento anotado, su turno tomado y el activador de respaldo (6 min)');
  cc.run('lecturaCompletar_ = COMPLETAR_'); reloj += 400e3; cc.run('lecturaSeguir()');
  ok(st(cc).hechos.slice(0, 2).join() === 't1,t2' && st(cc).intentos.t1 === 2, '11 · vencido el turno, la vuelta siguiente rehace el tema que se cortó');
  /* Demasiadas vueltas: se deja sin tocar la edición vigente */
  const sm = st(cc); sm.vueltas = 99; cc.props.LECTURA_ARMADO = JSON.stringify(sm); cc.props.LECTURA_DOC = JSON.stringify({ id: 'vieja', version: '20261128060000' });
  const rm = cc.run('lecturaArmadoVuelta_()');
  ok(!rm.ok && /vueltas/.test(rm.error) && !cc.props.LECTURA_ARMADO && JSON.parse(cc.props.LECTURA_DOC).id === 'vieja' && JSON.parse(cc.props.LECTURA_ULTIMA).estado === 'error', '11 · si no termina en 15 vueltas, se deja (LECTURA_ULTIMA «error») y la edición anterior sigue vigente');

  /* aprender no arma: empieza el armado y deja la vuelta al activador */
  reloj = H; const ca = nueva(); const ra = ca.run('lecturaSiToca_(' + H + ', { enCola: true })');
  ok(ra && ra.armando && !ca.ia.length && st(ca).hechos.length === 0 && seguir(ca).length === 1 && seguir(ca)[0].after === 1000 && ca.props.LECTURA_SEMANA === '2026-12-05', '11 · aprender (enCola) reserva la semana y empieza el armado, pero la vuelta la corre el activador (aprender no carga con minutos)');
  const martes = Date.parse('2026-12-08T10:00:00+01:00'); ca.activadores.length = 0; ca.run('lecturaSiToca_(' + martes + ', { enCola: true })');
  ok(seguir(ca).length === 1 && !ca.ia.length, '11 · un armado a medias sigue aunque ya no sea sábado (aprender vuelve a poner su activador)');
  /* El robot */
  reloj = H; const cr = nueva(); const g = cr.run("lecturaRobot_({ action: 'lectura_armar', guardar: true })"), e = cr.run("lecturaRobot_({ action: 'lectura_armado' })");
  reloj += 60e3; const sg = cr.run("lecturaRobot_({ action: 'lectura_seguir' })");
  ok(g.armando && st(cr).modo === 'guardar' && e.ok && e.armado.hechos === 3 && e.armado.faltan.length === 6 && sg.armando && st(cr).hechos.length === 6 && ['lectura_armado', 'lectura_seguir'].every(x => leer('Código.js').includes("case '" + x + "'")),
    '11 · robot: lectura_armar con guardar empieza el armado por partes; lectura_armado dice cómo va (solo lee) y lectura_seguir corre una vuelta');
  const sinIA = cr.run("lecturaRobot_({ action: 'lectura_armar', sin_ia: true })");
  ok(sinIA.ok && sinIA.temas.length === 9 && sinIA.temas[0].por_fuente.X <= 2 && st(cr).hechos.length === 6, '11 · lectura_armar con sin_ia sigue siendo gratis y de una vuelta (no toca el armado en curso)');

  /* 5-dic-2026: el rearmado hizo 1 vuelta y en 29 min no hubo segunda (el activador de un solo uso no corrió). El respaldo
     de procesarCola (lecturaRespaldo_) la corre cuando lleva más de 4 min de atraso, y el armado termina solo. */
  reloj = H; const cp = nueva(); cp.props.LECTURA_DOC = JSON.stringify({ id: 'vieja', version: '20261128060000', semana: '2026-11-28', n: 7 });
  cp.run("lecturaRobot_({ action: 'lectura_armar', guardar: true, de_nuevo: true })"); cp.activadores.length = 0;   // el activador se pierde: nunca corre
  reloj += 60e3; const r0 = cp.run('lecturaRespaldo_()');
  ok(r0 === null && st(cp).hechos.length === 3 && cp.ia.length === 3, '11 · el respaldo no se adelanta: a 1 min la vuelta siguiente todavía es del activador');
  let vueltasResp = 0; for (let k = 0; k < 8 && cp.props.LECTURA_ARMADO; k++) { reloj += 5 * 60e3; cp.activadores.length = 0; if (cp.run('lecturaRespaldo_()')) vueltasResp++; }
  const ultP = JSON.parse(cp.props.LECTURA_ULTIMA || '{}'), docP = cp.props.LECTURA_DOC ? JSON.parse(cp.drive[JSON.parse(cp.props.LECTURA_DOC).id] ? cp.drive[JSON.parse(cp.props.LECTURA_DOC).id].texto : '{"temas":[]}') : { temas: [] };
  ok(!cp.props.LECTURA_ARMADO && vueltasResp >= 2 && ultP.estado === 'lista' && docP.temas.length === 9 && JSON.parse(cp.props.LECTURA_DOC).id !== 'vieja',
    '11 · sin que el activador corra nunca, el respaldo (cada 5 min de atraso) sigue las vueltas y el armado termina y se guarda solo');
  reloj = H; const cq = nueva(); cq.run("lecturaRobot_({ action: 'lectura_armar', guardar: true })"); cq.activadores.length = 0; reloj += 5 * 60e3; cq.run('lecturaRespaldo_()');
  const eq = cq.run("lecturaRobot_({ action: 'lectura_armado' })");
  ok(eq.armado.respaldos === 1 && /no salió sola/.test(eq.armado.aviso) && eq.armado.hechos === 6 && eq.armado.siguiente, '11 · lectura_armado dice que la vuelta la corrió el respaldo (aviso, respaldos) y cuándo sale la siguiente');
  ok(/lecturaRespaldo_\(inicioCola\)/.test(leer('Código.js')), '11 · procesarCola (cada minuto) llama al respaldo de la Lectura');
  /* El activador no se puede crear (tope de activadores del proyecto): la vuelta lo dice y el respaldo la sigue */
  reloj = H; const cn = nueva(); cn.ctx.ScriptApp.newTrigger = () => { throw new Error('Esta secuencia de comandos tiene demasiados activadores'); };
  cn.run("lecturaRobot_({ action: 'lectura_armar', guardar: true })"); const en = cn.run("lecturaRobot_({ action: 'lectura_armado' })");
  ok(/No pude programar la vuelta siguiente \(Esta secuencia de comandos tiene demasiados activadores\)/.test(en.armado.aviso) && en.armado.hechos === 3, '11 · si el activador no se puede crear, lectura_armado lo dice (antes solo quedaba en el registro)');
  for (let k = 0; k < 8 && cn.props.LECTURA_ARMADO; k++) { reloj += 5 * 60e3; cn.run('lecturaRespaldo_()'); }
  ok(!cn.props.LECTURA_ARMADO && JSON.parse(cn.props.LECTURA_ULTIMA || '{}').estado === 'lista', '11 · sin activadores, el respaldo termina el armado igual');

  /* La causa del 5-dic: el cupo de Google en pausa de fondo (64,8 %). lecturaSeguir salía mudo y sin activador, y aprender
     tampoco llegaba a la Lectura: el armado se quedó 7 h en 9 de 12. Ahora dice «en pausa» y sigue solo cuando baja. */
  reloj = H; let cupo = true; const cz = nueva(); cz.run('cupoPermite_ = function () { return CUPO_(); }; cupoNivel_ = function () { return { pct: 64.8 }; }', { CUPO_: () => cupo });
  cz.run('lecturaEnviar_({ ahora: ' + H + ' })'); cupo = false; const iaAntes = cz.ia.length;
  reloj += 60e3; cz.run('lecturaSeguir()'); const ez = cz.run("lecturaRobot_({ action: 'lectura_armado' })");
  ok(cz.ia.length === iaAntes && ez.armado.pausa && ez.armado.pausa.motivo === 'cupo' && /cupo de Google \(65 %\)/.test(ez.armado.pausa.texto) && seguir(cz).length === 1 && seguir(cz)[0].after === 600000 && ez.armado.hechos === 3,
    '11 · con el cupo en pausa, lecturaSeguir no arma, pero lo dice en lectura_armado («En pausa por el cupo de Google (65 %)») y se vuelve a mirar en 10 min');
  reloj += 5 * 60e3; const rz = cz.run('lecturaRespaldo_()');
  ok(rz === null && cz.ia.length === iaAntes, '11 · en pausa, el respaldo no se adelanta (la vuelta siguiente es a los 10 min)');
  reloj += 6 * 60e3; cz.activadores.length = 0; cz.run('lecturaSeguir()');
  ok(cz.ia.length === iaAntes && st(cz).pausa.motivo === 'cupo' && seguir(cz).length === 1, '11 · si sigue en pausa, lo vuelve a mirar en otros 10 min (nunca se queda sin activador)');
  cupo = true; for (let k = 0; k < 6 && cz.props.LECTURA_ARMADO; k++) { reloj += 10 * 60e3; cz.run('lecturaSeguir()'); }
  ok(!cz.props.LECTURA_ARMADO && JSON.parse(cz.props.LECTURA_ULTIMA || '{}').estado === 'lista' && cz.ia.length === 9, '11 · cuando el cupo baja, el armado sigue solo (sin aprender ni el robot) y se guarda');
  /* El sábado 7:00 con el cupo en pausa: el armado empieza sin armar nada (queda a la vista) y la pausa lo dice */
  reloj = H; const cs = nueva(); cs.run('cupoPermite_ = function () { return false; }'); cs.run('lecturaSemanal()');
  ok(st(cs) && st(cs).hechos.length === 0 && !cs.ia.length && cs.props.LECTURA_SEMANA === '2026-12-05' && seguir(cs).length === 1, '11 · el sábado con el cupo en pausa, el armado empieza sin gastar (no va a internet) y queda a la vista');
  cs.run('lecturaSeguir()'); ok(st(cs).pausa && st(cs).pausa.motivo === 'cupo' && !cs.ia.length, '11 · …y su primera vuelta dice que está en pausa por el cupo');
  /* El Hub apagado por el traslado: el armado no sigue aquí, pero lo dice */
  reloj = H; const ct2 = nueva(); ct2.run('lecturaEnviar_({ ahora: ' + H + ' })'); ct2.run('trasladoApagado_ = function () { return true; }'); reloj += 60e3; ct2.run('lecturaSeguir()');
  ok(st(ct2).pausa && st(ct2).pausa.motivo === 'traslado' && !seguir(ct2).length && ct2.run('lecturaRespaldo_()') === null, '11 · con el Hub apagado por el traslado, lectura_armado dice «en pausa: traslado» y nada lo reprograma');
}

/* 12 · Lectura por perfil (#1170 T5, Juan 2-dic-2026: «Lectura: fuentes y temas de su elección» y «La Lectura del principal
   no cambia por el Kindle de familia») */
{ const PANT = [{ id: 'pana', huella: 'h1', perfil: { tipo: 'familia', nombre: 'Ana' } }, { id: 'pjuan', huella: 'h2' }, { id: 'pvieja', huella: 'h3', revocado: 1, perfil: { tipo: 'familia', nombre: 'Otra' } }];
  const pfDe = d => ({ tipo: d.perfil ? 'familia' : 'principal', lectura: d.perfil ? d.id : 'principal' });
  const ia = u => '{"piezas":[{"n":1,"titulo":"Pieza de ' + (/Blog B/.test(u) ? 'IA' : /La revista/.test(u) ? 'Ana' : 'Renta') + '","resumen":"R."}]}';
  const c = caja({ ia, props: { LECTURA_FAVORITOS: JSON.stringify(['renta', 'ia']), LECTURA_CORREO: 'si', KINDLE_EMAIL: 'juan_prueba@kindle.com' } });
  c.run('1', { kpPantallas_: () => PANT, kpfPerfil_: pfDe });
  const ANA = { lectura: 'pana' }, cfg0 = c.props.LECTURA_CFG;
  const cat = c.run('lecturaCatalogoDe_(null, "pana").map(function (t) { return t.id; })');
  const FAB = 'crianza,ciencia,bienestar,espana-nomadas-nz';   // en el orden del catálogo
  ok(cat.includes('renta') && cat.includes('crianza') && cat.includes('espana-nomadas-nz') && !cat.includes('vacio') && c.run('kmLectura_({ perfil: A_ })', { A_: ANA }).elegir === false
    && c.run('lecturaFavoritos_(null, "pana")').join() === FAB && c.run('lecturaFavoritos_(null, "pbea2")').join() === FAB && !c.props.LECTURA_PERFIL_pana,
    '12 · el catálogo de un perfil de familia: los temas de fábrica (también el nuevo), sin los temas propios del principal; sin elegir, los 4 de fábrica de familia ya marcados (sin guardar nada)');
  /* El armado de esta semana con un perfil de familia que no eligió: la unión trae sus 4; el principal no cambia */
  const arm0 = c.run('lecturaArmadoTemas_(lecturaCfg_())'), favP0 = c.run('lecturaFavoritos_(null, "principal")').join();
  ok(JSON.stringify(arm0.perfiles) === JSON.stringify({ principal: ['renta', 'ia'], pana: FAB.split(',') }) && arm0.temas.map(t => t.id).join() === 'renta,ia,' + FAB && favP0 === 'renta,ia' && c.props.LECTURA_FAVORITOS === JSON.stringify(['renta', 'ia']) && c.props.LECTURA_CFG === cfg0,
    '12 · un perfil de familia que no eligió arma sus 4 temas de fábrica en la unión de la semana; la Lectura del principal no cambia');
  const sinFav = caja({ props: { LECTURA_CFG: '' } }), pDef = sinFav.run('lecturaFavoritos_(null, "principal")'), tNZ = sinFav.run('lecturaCfg_().temas.filter(function (t) { return t.id === "espana-nomadas-nz"; })[0]');
  ok(!pDef.includes('espana-nomadas-nz') && pDef.join() === 'renta,ia,crianza,finanzas,noticias,politica,trading,psicologia,fe,anthropic' && sinFav.run('lecturaCfg_().temas.length') <= 20
    && tNZ && tNZ.nombre === 'España, nómadas digitales y Nueva Zelanda' && tNZ.linea === 'Vivir y trabajar entre España y Nueva Zelanda' && tNZ.fuentes.length === 8 && tNZ.fuentes.length <= sinFav.run('LECTURA_MAX_FUENTES_')
    && tNZ.fuentes.map(f => f.url).join() === 'https://www.eldebate.com/rss/home.xml,https://theobjective.com/feed/,https://www.europapress.es/rss/rss.aspx,https://www.theolivepress.es/feed/,https://www.interest.co.nz/rss,https://www.theplatform.kiwi/feed,https://nomadcapitalist.com/feed/,https://www.nomadicmatt.com/feed/'
    && tNZ.fuentes.every(f => f.v === 1) && /España/.test(tNZ.enfoque) && /nómadas digitales/.test(tNZ.enfoque) && /Nueva Zelanda/.test(tNZ.enfoque) && /neutrales/.test(tNZ.enfoque) && /hechos de la opinión/.test(tNZ.enfoque) && /sucesos ni farándula/.test(tNZ.enfoque),
    '12 · el tema nuevo «España, nómadas digitales y Nueva Zelanda»: sus 8 fuentes probadas y su enfoque (neutral, hechos separados de la opinión, sin sucesos ni farándula); al principal le llega al catálogo sin marcar');
  const f1 = c.run('lecturaFavoritosPoner_(["ia", "crianza", "vacio"], null, "pana")'), m1 = c.run('lecturaFavoritosMascara_("3", "pana")');
  ok(f1.ok && m1.ok && JSON.parse(c.props.LECTURA_PERFIL_pana).fav.join() === 'renta,ia' && c.props.LECTURA_FAVORITOS === JSON.stringify(['renta', 'ia']) && c.props.LECTURA_CFG === cfg0,
    '12 · marcar temas (lista o la máscara del Kindle) guarda en LECTURA_PERFIL_<pid>; la Lectura del principal no cambia');
  c.run('lecturaFavoritosPoner_(["ia", "crianza"], null, "pana")');
  const pc = c.run('lecturaPerfilFuente_("pcarla", { url: "https://revista.test/feed/" })'), pcf = JSON.parse(c.props.LECTURA_PERFIL_pcarla || '{}');
  ok(pc.ok && pc.marcado && (pcf.fav || []).length === 5 && c.run('lecturaFavoritos_(null, "pcarla")').join() === FAB + ',mf-pcarla', '12 · la primera fuente de un perfil que no eligió suma «Mis fuentes» a sus 4 de fábrica (no los borra)');
  const fx = c.run('lecturaPerfilFuente_("pana", { url: "https://sinfeed.test/" })'), fp = c.run('lecturaPerfilFuente_("principal", { url: "https://revista.test/" })');
  const fa = c.run('lecturaPerfilFuente_("pana", { url: "revista.test/", nombre: "La revista" })'), fb = c.run('lecturaPerfilFuente_("pana", { url: "https://revista.test/feed/" })');
  const pa = JSON.parse(c.props.LECTURA_PERFIL_pana);
  ok(!fx.ok && /RSS/.test(fx.error) && !fp.ok && fa.ok && fa.url === 'https://revista.test/feed/' && fa.marcado && fb.ya_estaba && pa.fuentes.length === 1 && pa.fuentes[0].v === 1 && pa.fav.join() === 'ia,crianza,mf-pana'
    && c.run('lecturaCatalogoDe_(null, "pana")').slice(-1)[0].nombre === 'Mis fuentes' && c.props.LECTURA_CFG === cfg0,
    '12 · sus fuentes: se prueban antes de guardarse (sin RSS, no), sin repetir, en «Mis fuentes» (marcado); el principal no se cambia por aquí');
  /* Un solo armado con la unión */
  const r = c.run('lecturaEnviar_({ ahora: ' + AHORA + ' })'), doc = JSON.parse(c.drive[JSON.parse(c.props.LECTURA_DOC).id].texto), ids = doc.temas.map(t => t.id);
  const deIA = c.ia.filter(x => /Blog B/.test(x.user)).length, html = ((c.correos[0] || {}).op || {}).attachments ? c.correos[0].op.attachments[0].data : '';
  ok(r.ok && ids.join() === 'renta,ia,crianza,mf-pana' && deIA === 1 && JSON.stringify(doc.perfiles) === JSON.stringify({ principal: ['renta', 'ia'], pana: ['ia', 'crianza', 'mf-pana'] }),
    '12 · un solo armado con la unión de los marcados (un tema compartido se arma una vez; la pantalla revocada no cuenta) y la edición guarda quién marcó qué');
  ok(/Pieza de Renta/.test(html) && /Pieza de IA/.test(html) && !/Pieza de Ana|Mis fuentes|Crianza/.test(html), '12 · el correo a Amazon (Kindle del principal) lleva solo los temas del principal');
  /* Cada perfil ve lo suyo */
  const vp = c.run('kmLectura_({})').ver, va = c.run('kmLectura_({ perfil: A_ })', { A_: ANA }).ver, ta2 = c.run('kmLectura_({ perfil: A_, nav: "t2" })', { A_: ANA }).ver, tp2 = c.run('kmLectura_({ nav: "t2" })').ver;
  ok(vp.temas.map(t => t.nombre).join('|') === 'Renta corta y hospitalidad|IA y asistentes para negocios' && va.temas.length === 3 && va.temas[0].nombre === 'IA y asistentes para negocios' && va.temas[2].nombre === 'Mis fuentes'
    && ta2.que === 'tema' && ta2.tema.piezas[0].titulo === 'Pieza de Ana' && tp2.que === 'indice',
    '12 · el índice y los temas: cada perfil ve solo los suyos, numerados en su vista (t2 de Ana = «Mis fuentes»; el principal no tiene t2)');
  const zip = x => { const z = leerZip(Buffer.from(x.epub, 'base64')); return z.map(e => e.texto).join('\n'); };
  const ep = zip(c.run('lecturaParaKindle_("")')), ea = zip(c.run('lecturaParaKindle_("", A_)', { A_: ANA }));
  c.run('lecturaFavoritosPoner_(["finanzas"], null, "pnadie")');
  ok(/Pieza de Renta/.test(ep) && !/Pieza de Ana/.test(ep) && /Pieza de Ana/.test(ea) && !/Pieza de Renta/.test(ea) && !/Spacio/.test(ea) && c.run('lecturaParaKindle_("", "pnadie")').version === '',
    '12 · el EPUB de cada perfil lleva solo sus temas y el de familia no dice «Spacio» (un perfil sin temas en la edición no recibe libro)');
  const ba = c.run('lecturaBuscar_("revista", "pana")'), bp = c.run('lecturaBuscar_("revista")');
  ok(ba.total >= 1 && ba.resultados[0].t === 2 && bp.total === 0 && !c.run('lecturaFotoUrl_(V_, "2", "0")', { V_: doc.version }).ok, '12 · la búsqueda y las fotos: solo lo que ve ese perfil (con el número de su vista)');
  const e0 = c.run('lecturaIndice_()')[0], ka = c.run('kmLecturaEntrada_(E_, "pana")', { E_: e0 });
  ok(e0.ids.join() === ids.join() && JSON.stringify(e0.pf) === JSON.stringify({ principal: [0, 1], pana: [1, 2, 3] }) && e0.tt.length === 4 && ka.titulares.join('|') === 'Pieza de IA|Pieza de Ana' && ka.piezas === 2,
    '12 · el archivo guarda, por edición, los ids, quién marcó qué y un titular por tema: cada perfil ve sus titulares');
  c.run('var KT_W_ = 1024, KT_H_ = 758, KR_ARCHIVO_POR_ = 3, KR_INDICE_TEMAS_ = 5; function ktPincel_(lz) { return { lz: lz }; }');
  c.ctx.krPaginas_ = (p, v) => v.tema.piezas.map(q => ({ j: q.p }));
  const mp = c.run('lecturaMapa_()'), ma = c.run('lecturaMapa_(A_)', { A_: ANA });
  ok(mp.ediciones[0].temas.length === 2 && ma.ediciones[0].temas.length === 3 && Object.keys(c.cache).some(k => /^lectura_mapa_3_\d{14}_0_pana_/.test(k)), '12 · el mapa sin internet es el de cada perfil (con su caché aparte)');
  const mtA = c.run('kmLectura_({ perfil: A_, nav: "mt" })', { A_: ANA }).ver, mtP = c.run('kmLectura_({ nav: "mt" })').ver;
  ok(mtA.temas.slice(-1)[0].nombre === 'Mis fuentes' && !mtA.temas.some(t => t.nombre === 'Tema sin nada') && mtP.temas.some(t => t.nombre === 'Tema sin nada') && mtA.temas.filter(t => t.marcado).map(t => t.nombre).join('|') === 'IA y asistentes para negocios|Crianza y estoicismo|Mis fuentes',
    '12 · Mis temas de cada Kindle muestra su catálogo y sus marcados');
  /* Lo marcado al armarse queda fijo la semana; un perfil nuevo ve lo que marca ahora */
  c.run('lecturaFavoritosPoner_(["renta"], null, "pana")');
  PANT.push({ id: 'pbea', huella: 'h4', perfil: { tipo: 'familia', nombre: 'Bea' } });
  c.run('lecturaFavoritosPoner_(["renta", "ia"], null, "pbea")');
  const va2 = c.run('kmLectura_({ perfil: A_ })', { A_: ANA }).ver, vb = c.run('kmLectura_({ perfil: { lectura: "pbea" } })').ver;
  ok(va2.temas.length === 3 && vb.temas.map(t => t.nombre).join('|') === 'Renta corta y hospitalidad|IA y asistentes para negocios', '12 · lo que marcó al armarse queda fijo toda la semana (el Kindle guarda sus páginas); un perfil que no estaba ve lo que marca ahora');
  ok(c.run('lecturaVisibles_(["renta", "ia", "x"], null, "principal", 3).join()') === '0,1,2' && c.run('lecturaVisibles_(["renta", "ia", "x"], null, "pbea", 3).join()') === '0,1'
    && c.run('lecturaVisibles_(null, null, "pbea", 3).length') === 0 && c.run('lecturaRealI_({ temas: [{ _i: 3 }] }, 0)') === 3 && c.run('lecturaVeEntrada_({ temas: ["a"] }, "principal")') && !c.run('lecturaVeEntrada_({ temas: ["a"] }, "pbea")'),
    '12 · una edición de antes de los perfiles es toda del principal; un perfil de familia ve ahí sus temas de ahora (y nada en el archivo viejo)');
  const rc = c.run('lecturaCfgVer_()');
  ok(rc.perfiles.length === 2 && rc.perfiles[0].perfil === 'pana' && rc.perfiles[0].fuentes_propias === 1 && rc.favoritos.join() === 'renta,ia', '12 · lectura_cfg (robot, solo lee) cuenta los perfiles de familia: sus marcados y sus fuentes');
}

/* 13 · Nuestra semana, Anthropic y Claude, Empresas que innovan y Forrest Frank (Juan, 5-dic-2026) */
{ const H = h => new Date(AHORA - h * 3600e3).toISOString(), pedGh = [];
  const ITEMS = [
    { number: 1339, title: 'Correo con Alma: el triage no cuenta lo que manda el propio Hub', html_url: 'https://github.com/dueno/Hub-Spacioam/pull/1339', repository_url: 'https://api.github.com/repos/dueno/Hub-Spacioam', pull_request: { merged_at: H(20) },
      body: '## Resumen\nAlma ya no cuenta sus propios correos como pendientes.\n![captura](https://img.test/a.png)\n```js\nvar x = 1;\n```\n| a | b |\n- [x] Debería verse limpio\n🤖 Generated with [Claude Code](https://claude.com/claude-code)\nhttps://claude.ai/code/session_x' },
    { number: 250, title: 'App: la roca respira más lento', html_url: 'https://github.com/dueno/alma-app/pull/250', repository_url: 'https://api.github.com/repos/dueno/alma-app', pull_request: { merged_at: H(50) }, body: 'La roca de inicio respira más despacio.' },
    { number: 1200, title: 'Cambio de hace nueve días', html_url: 'https://github.com/dueno/Hub-Spacioam/pull/1200', repository_url: 'https://api.github.com/repos/dueno/Hub-Spacioam', pull_request: { merged_at: H(9 * 24) }, body: 'Viejo.' }];
  const REG = [
    { id: 'pj1', nombre: 'Lectura: Nuestra semana', estado: 'por probar', quien_espera: 'Juan', que_falta: 'Probarlo (3 pasos)', actualizado: AHORA - 864e5, tipo: 'probar' },
    { id: 'pj2', nombre: 'Color del halo', estado: 'espera a Juan', quien_espera: 'Juan', que_falta: 'Elegir A o B', actualizado: AHORA - 20 * 864e5, tipo: 'decidir' },
    { id: 'pj3', nombre: 'Algo viejo', estado: 'unido', quien_espera: '', que_falta: '', actualizado: AHORA - 30 * 864e5, tipo: 'hecho' }];
  const DOBLES = { unirGh_: (m, ruta) => { pedGh.push(ruta); return { codigo: 200, j: { total_count: ITEMS.length, items: ITEMS } }; }, regLista_: () => REG.slice(),
    /* las reglas del registro (registro.js · regTipo_; las prueba .github/registro-proyectos.js): aquí solo leen el tipo que trae cada fila */
    regAbierto_: p => ['unido', 'cerrado', 'archivado'].indexOf(p.estado) < 0, regEsperaJuan_: p => ['decidir', 'revisar', 'desbloquear'].indexOf(p.tipo) >= 0, regPorProbar_: p => p.tipo === 'probar' };
  const DIEZ = ['renta', 'ia', 'crianza', 'finanzas', 'noticias', 'politica', 'trading', 'psicologia', 'fe', 'anthropic'];
  const IA = u => /^SEMANA:/.test(u) ? JSON.stringify({ analisis: { hicimos: 'Arreglamos el correo [1] y la roca [2]; mira el #999 en https://inventado.test/x. También [77].', cambio: 'La roca respira más lento [2].', pendiente: 'Probar la Lectura [4].', decisiones: 'Elegir el color del halo [3].' },
    piezas: [{ n: 2, titulo: 'Título inventado', enlace: 'https://inventado.test', bajada: 'La roca va más calmada [2]', resumen: 'Ahora respira más despacio.' }, { n: 99, bajada: 'x', resumen: 'x' }, { n: 2, bajada: 'repetida', resumen: 'x' }, { n: 3, bajada: 'Te espera una elección', resumen: 'Elige el color del halo.' }] })
    : '{"piezas":[]}';
  const cfgS = { temas: [CFG_PRUEBA.temas[0]].concat(JSON.parse(JSON.stringify(caja().run('LECTURA_DEF_.temas'))).filter(t => t.id !== 'renta')) };
  const c = caja({ props: { LECTURA_CFG: JSON.stringify(cfgS), LECTURA_FAVORITOS: JSON.stringify(DIEZ) }, ia: IA });
  Object.assign(c.ctx, DOBLES);
  const arm = c.run('lecturaArmadoTemas_(lecturaCfg_())'), fav = c.run('lecturaFavoritos_()'), cat = c.run('lecturaCatalogoDe_(null).map(function (t) { return t.id; })');
  ok(arm.temas[0].id === 'nuestra-semana' && arm.perfiles.principal[0] === 'nuestra-semana' && arm.perfiles.principal.length === 11 && fav.length === 10 && !fav.includes('nuestra-semana') && !cat.includes('nuestra-semana'),
    '13 · Nuestra semana va SIEMPRE primero en la edición del principal y no cuenta para el tope de 10 marcados (no está en Mis temas)');
  const r = c.run('lecturaArmar_({ ahora: ' + AHORA + ' })'), sem = r.temas[0], por = sem.piezas[0];
  ok(sem.id === 'nuestra-semana' && sem.nombre === 'Nuestra semana' && r.temas.length === 11 && sem.ia === true && pedGh.length >= 1 && /is%3Apr%20is%3Amerged%20merged%3A%3E%3D2026-11-28/.test(pedGh[0]) && /repo%3Ajforce15-coder%2FHub-Spacioam/.test(pedGh[0]) && /repo%3Ajforce15-coder%2Falma-app/.test(pedGh[0]),
    '13 · Nuestra semana sale de los PR unidos en 7 días en el Hub y en la app (búsqueda de GitHub) con un pase del modelo, y la edición trae los 10 marcados detrás');
  ok(por.titulo === 'La semana en Spacio AM' && por.bajada === '2 cambios unidos (1 en el Hub y 1 en la app) · 1 por probar · 1 espera tu decisión' && por.enlace === 'https://hub.spacioam.com/alma/proyectos.html' && !por.fw,
    '13 · la portada: título fijo y las cuentas de los datos (un PR de hace 9 días no cuenta), su enlace al registro de proyectos y sin foto');
  const todo = JSON.stringify(sem.piezas);
  ok(/Arreglamos el correo \(Hub #1339\) y la roca \(App #250\)/.test(por.resumen) && !/#999|inventado|\[77\]|\[\d+\]/.test(todo),
    '13 · las citas [n] del modelo se vuelven la referencia de los datos («Hub #1339»); un número de PR, una dirección o un [n] que no existe que escriba el modelo se borran');
  ok(sem.piezas.length === 3 && sem.piezas[1].titulo === 'App: la roca respira más lento' && sem.piezas[1].enlace === 'https://github.com/dueno/alma-app/pull/250' && sem.piezas[1].fuente === 'Spacio AM · App #250'
    && sem.piezas[2].titulo === 'Color del halo' && sem.piezas[2].enlace === 'https://hub.spacioam.com/alma/proyectos.html#pj2' && sem.piezas.every(p => !/inventado/.test(p.enlace + p.titulo)),
    '13 · ningún enlace ni título sale del modelo: las piezas llevan el título y el enlace del PR o del proyecto (un número inventado o repetido no entra)');
  ok(por.completo && por.origen === 'interno' && /Qué hicimos/.test(por.completo) && /Qué decisiones te esperan/.test(por.completo) && /· Color del halo: Elegir A o B/.test(por.completo) && /· Lectura: Nuestra semana: Probarlo/.test(por.completo) && /Todo lo que unimos \(2\)/.test(por.completo)
    && sem.piezas[1].completo === 'La roca de inicio respira más despacio.' && !c.pedidos.some(u => /github\.com|proyectos\.html/.test(u)),
    '13 · su texto completo: qué hicimos, qué cambió, lo pendiente, lo que espera tu decisión y todo lo unido; sin bajar páginas de GitHub ni fotos');
  const md = c.run('lecturaSemanaMd_(B_)', { B_: ITEMS[0].body });
  ok(/Alma ya no cuenta/.test(md) && /· Debería verse limpio/.test(md) && !/img\.test|var x|Generated|claude\.ai|\|/.test(md), '13 · la descripción del PR como texto: sin capturas, código, tablas, firma ni direcciones');
  const vis = c.run('lecturaVista_(D_, "principal", F_)', { D_: { temas: r.temas.map(t => ({ id: t.id, nombre: t.nombre, piezas: [] })), perfiles: arm.perfiles }, F_: fav });
  ok(vis.temas.length === 11 && vis.temas[0].id === 'nuestra-semana', '13 · el principal ve en su Kindle Nuestra semana y sus 10 temas (11 en la edición)');
  ok(!c.ia.filter(x => /^SEMANA:/.test(x.user)).some(x => /github\.com|#1339/.test(x.user)) && JSON.parse(c.ia.find(x => /^SEMANA:/.test(x.user)).system).formato_de_respuesta,
    '13 · al modelo le llega la lista numerada sin números de PR ni direcciones, con el pedido en JSON');
  /* Sin el modelo (o si no contesta): sale igual */
  const c2 = caja({ props: { LECTURA_CFG: JSON.stringify(cfgS), LECTURA_FAVORITOS: '["renta"]' }, ia: 'sin json' }); Object.assign(c2.ctx, DOBLES);
  const r2 = c2.run('lecturaArmar_({ ahora: ' + AHORA + ' })'), s2 = r2.temas[0];
  ok(s2.id === 'nuestra-semana' && s2.ia === false && s2.piezas[0].titulo === 'La semana en Spacio AM' && /Lo más reciente: Correo con Alma/.test(s2.piezas[0].resumen) && s2.piezas.length === 3 && s2.piezas[1].enlace === 'https://github.com/dueno/Hub-Spacioam/pull/1339',
    '13 · sin respuesta del modelo Nuestra semana sale igual: las cuentas y lo más reciente, con sus enlaces');
  /* Un Kindle de familia no la ve; sin GitHub ni registro (una prueba vieja), la edición no cambia */
  ok(c.run('lecturaVista_(D_, "pana", ["crianza"])', { D_: { temas: [{ id: 'nuestra-semana', piezas: [] }, { id: 'crianza', piezas: [] }], perfiles: { principal: ['nuestra-semana'], pana: ['crianza'] } } }).temas.map(t => t.id).join() === 'crianza'
    && !caja().run('lecturaArmadoTemas_(lecturaCfg_())').temas.some(t => t.id === 'nuestra-semana'), '13 · un Kindle de familia no ve Nuestra semana (es del negocio)');
  /* El robot arma con la hora de verdad: aquí el reloj queda en AHORA (si no, los ejemplos envejecen y la prueba falla sola). */
  const rb = c.run("(function () { var r0 = lecturaReloj_; lecturaReloj_ = function () { return " + AHORA + "; }; try { return lecturaRobot_({ action: 'lectura_armar', solo: 'nuestra-semana, empresas' }); } finally { lecturaReloj_ = r0; } })()");
  ok(rb.ok && rb.temas.map(t => t.tema).join() === 'Nuestra semana,Empresas que innovan' && rb.temas[0].portada && /cambios unidos/.test(rb.temas[0].portada.bajada), '13 · robot lectura_armar con solo: prueba esos temas (marcados o no) sin guardar, con la portada');

  /* El sábado (armado por partes): la edición guardada la trae primero, con su texto completo, en el Kindle y en el libro */
  const c5 = caja({ props: { LECTURA_FAVORITOS: '["renta","ia"]' }, ia: u => /^SEMANA:/.test(u) ? IA(u) : '{"piezas":[]}' }); Object.assign(c5.ctx, DOBLES);
  const g5 = c5.run('lecturaEnviar_({ ahora: ' + AHORA + ' })'), d5 = JSON.parse(c5.drive[JSON.parse(c5.props.LECTURA_DOC).id].texto), tx5 = d5.textos ? JSON.parse(c5.drive[d5.textos].texto) : {};
  const km5 = c5.run('kmLecturaEdicion_(lecturaVista_(lecturaDoc_(), "principal"), [])'), ep5 = c5.run('lecturaEpub_(lecturaVista_(lecturaDoc_(), "principal"))');
  ok(g5.guardada && d5.temas[0].id === 'nuestra-semana' && d5.perfiles.principal.join() === 'nuestra-semana,renta,ia' && d5.temas[0].piezas[0].completo > 0 && /Qué hicimos/.test(tx5['0.0'] || '') && km5.temas[0].nombre === 'Nuestra semana' && ep5,
    '13 · el sábado la edición guardada trae Nuestra semana primero (con su texto completo) y el Kindle la dibuja como el primer tema');

  /* Por qué un tema salió sin el modelo (lo dice el robot) y las citas juntas */
  const c6 = caja({ ia: u => /Blog A/.test(u) ? '{"piezas":[{"n":1,"titulo":"cortad' : '' }), r6 = c6.run('lecturaResumenCorto_(lecturaArmar_({ ahora: ' + AHORA + ' }))');
  ok(/respuesta sin JSON \(\d+ letras; termina en «.*cortad»\)/.test(r6.temas[0].sin_modelo || '') && r6.temas[1].sin_modelo === 'sin respuesta del modelo' && r6.temas[2].sin_modelo === undefined,
    '13 · un tema que sale sin el modelo dice por qué en el robot (sin respuesta, o una respuesta sin JSON con su final: cortada)');
  ok(c.run('lecturaSemanaCitas_(T_, C_)', { T_: 'La voz mejoró [1][2] y [3].', C_: [{ ref: 'Hub #1' }, { ref: 'App #2' }, { ref: '' }] }) === 'La voz mejoró (Hub #1, App #2) y.',
    '13 · varias citas seguidas van juntas: «(Hub #1, App #2)»');

  const c7 = caja({ ia: u => /Blog A/.test(u) ? '{"piezas":[{"n":3,"titulo":"Regla nueva","bajada":"b","resumen":"Explica el registro."},{"n":1,"titulo":"Suben","resumen":"Un 8 %, y lue' : '{"piezas":[]}' });
  const r7 = c7.run('lecturaArmar_({ ahora: ' + AHORA + ' })'), k7 = c7.run('lecturaResumenCorto_(R_)', { R_: r7 });
  ok(r7.temas[0].ia === true && r7.temas[0].piezas.length === 1 && r7.temas[0].piezas[0].titulo === 'Regla nueva' && r7.temas[0].piezas[0].enlace === 'https://blog-a.test/regla' && /respuesta cortada .*1 piezas completas/.test(k7.temas[0].cortada || ''),
    '13 · una respuesta del modelo cortada a la mitad no tira el tema: usa las piezas que quedaron completas (con el enlace del feed) y el robot lo dice');
  ok(c.ia.length && c.ia.every(x => x.max >= 4000), '13 · cada pase del modelo lleva un tope de 4000 tokens o más (con 1800 la respuesta salía cortada y el tema se armaba sin el modelo)');

  /* Los temas nuevos del catálogo y Forrest Frank */
  const DEF = caja().run('LECTURA_DEF_.temas'), an = DEF.find(t => t.id === 'anthropic'), em = DEF.find(t => t.id === 'empresas'), fe = DEF.find(t => t.id === 'fe');
  ok(DEF.length >= 19 && DEF.length <= 20 && an && an.nombre === 'Anthropic y Claude' && an.linea && em && em.nombre === 'Empresas que innovan' && em.linea
    && [an, em].every(t => t.fuentes.length >= 4 && t.fuentes.length <= 8 && t.fuentes.every(f => f.v === 1 && /^https:\/\//.test(f.url))) && /NVIDIA/.test(em.enfoque) && /Vercel/.test(em.enfoque) && /rumores/.test(em.enfoque) && /Alma/.test(an.enfoque)
    && em.fuentes.some(f => /nvidia/.test(f.url)) && em.fuentes.some(f => /vercel/.test(f.url)) && an.fuentes.some(f => /anthropic/.test(f.url)),
    '13 · el catálogo (19, dentro del tope de 20) trae «Anthropic y Claude» y «Empresas que innovan» (NVIDIA, Vercel…), con fuentes probadas y su enfoque (qué nos sirve; fuera rumores y propaganda)');
  const FIJO = caja().run('LECTURA_ENFOQUE_FIJO_.fe');
  ok(fe.fuentes.some(f => f.nombre === 'Forrest Frank (YouTube)' && f.url === 'https://www.youtube.com/feeds/videos.xml?channel_id=UCLtNLP4wxWCVUv8bSgIfNvw' && f.v === 1) && fe.fuentes.length <= 8
    && /maestro de la fe/.test(FIJO) && /no una celebridad/.test(FIJO) && /familia/.test(FIJO) && /farándula/.test(FIJO) && /vida privada/.test(FIJO) && /giras/.test(FIJO),
    '13 · Forrest Frank (su canal oficial) va en «Fe y espiritualidad», como maestro de la fe: qué enseña, su idea central y cómo vivirla en familia; nada de farándula, vida privada ni giras');
  const viejo = { temas: [{ id: 'fe', nombre: 'Fe y espiritualidad', enfoque: 'el enfoque viejo guardado', fuentes: [{ nombre: 'Blog A', url: 'https://blog-a.test/feed' }] }] };
  const c3 = caja({ props: { LECTURA_CFG: JSON.stringify(viejo), LECTURA_FAVORITOS: '["fe"]' }, ia: '{"piezas":[]}' }); c3.run('lecturaArmar_({ ahora: ' + AHORA + ' })');
  const uFe = (c3.ia.find(x => /TEMA: Fe y espiritualidad/.test(x.user)) || {}).user || '';
  ok(/ENFOQUE: el enfoque viejo guardado/.test(uFe) && uFe.indexOf('ENFOQUE FIJO') > 0 && uFe.indexOf(FIJO) > 0 && !(c3.ia.find(x => /TEMA: Renta/.test(x.user)) || { user: '' }).user.includes('ENFOQUE FIJO'),
    '13 · el enfoque de maestro de la fe vale para todo el tema aunque la configuración guardada tenga otro (y solo en Fe)');
}

/* 14 · Lectura en inglés (Juan, 9-dic-2026, specs/2026-12-09-kindle-ingles T4): un Kindle de familia con su llave en inglés */
{ const pfDe = d => ({ tipo: d.perfil ? 'familia' : 'principal', lectura: d.perfil ? d.id : 'principal' });
  const ia = u => { const en = /IDIOMA: inglés/.test(u), t = (/TEMA: (.*)/.exec(u) || [])[1] || ''; return '{"piezas":[{"n":1,"titulo":"' + (en ? 'English piece · ' : 'Pieza en español · ') + t + '","bajada":"b","resumen":"R."}]}'; };
  const props = () => ({ LECTURA_FAVORITOS: JSON.stringify(['renta', 'ia']), LECTURA_PERFIL_pana: JSON.stringify({ fav: ['ia', 'crianza'] }), LECTURA_PERFIL_pbea: JSON.stringify({ fav: ['ia'] }) });
  const armar = enIngles => {
    const PANT = [{ id: 'pjuan', huella: 'h0' }, { id: 'pana', huella: 'h1', perfil: { tipo: 'familia', nombre: 'Ana' } }, { id: 'pbea', huella: 'h2', perfil: { tipo: 'familia', nombre: 'Bea' } }];
    if (enIngles) PANT[1].idioma = 'en';
    const c = caja({ ia, props: props() }); c.run('1', { kpPantallas_: () => PANT, kpfPerfil_: pfDe }); c.PANT = PANT;
    c.arm = c.run('lecturaArmadoTemas_(lecturaCfg_())'); c.r = c.run('lecturaEnviar_({ ahora: ' + AHORA + ' })');
    c.doc = JSON.parse(c.drive[JSON.parse(c.props.LECTURA_DOC).id].texto);
    c.epub = x => leerZip(Buffer.from(c.run('lecturaParaKindle_("", X_)', { X_: x }).epub, 'base64')).map(e => e.texto).join('\n');
    return c;
  };
  const c = armar(true), base = armar(false), ANA = { lectura: 'pana' };
  ok(c.run('lecturaIdioma_("pana")') === 'en' && c.run('lecturaIdioma_(A_)', { A_: ANA }) === 'en' && c.run('lecturaIdioma_("pbea")') === 'es' && c.run('lecturaIdioma_("principal")') === 'es'
    && c.run('lecturaIdioma_("pzzz9")') === 'es' && c.run('lecturaIdioma_({})') === 'es',
    '14 · lecturaIdioma_: el idioma de la llave de ese Kindle (Ana en inglés); el principal, una familia en español o una llave que no existe: español');
  ok(JSON.stringify(c.arm.perfiles) === JSON.stringify({ principal: ['renta', 'ia'], pana: ['ia~en', 'crianza~en'], pbea: ['ia'] }) && c.arm.temas.map(t => t.id).join() === 'renta,ia,ia~en,crianza~en'
    && c.arm.temas[2].nombre === 'AI: news and tools' && c.arm.temas[2].idioma === 'en' && c.arm.temas[3].nombre === 'Parenting and Stoicism'
    && JSON.stringify(base.arm.perfiles) === JSON.stringify({ principal: ['renta', 'ia'], pana: ['ia', 'crianza'], pbea: ['ia'] }),
    '14 · el armado: los temas de un perfil en inglés son sus variantes en inglés («ia~en», con su nombre en inglés aunque el principal le cambió el nombre); los de español no cambian');
  const sys = JSON.stringify(c.run('LECTURA_PROMPT_')), en = c.ia.filter(x => /IDIOMA: inglés/.test(x.user)), es = c.ia.filter(x => !/IDIOMA/.test(x.user)), pEn = JSON.parse((en[0] || {}).system || '{}');
  ok(c.r.ok && en.length === 1 && /TEMA: AI: news and tools/.test(en[0].user) && /inglés/.test(pEn.tarea) && pEn.restricciones.some(r => /inglés \(English\)/.test(r)) && !/resume cada una en español|título claro en español|Español simple/.test(en[0].system)
    && ['rol', 'tarea', 'contexto', 'pasos', 'restricciones', 'formato_de_respuesta'].filter(k => k in pEn).length >= 5,
    '14 · un perfil en inglés pide al modelo títulos, bajadas y resúmenes en inglés (el prompt en JSON lo dice y el pedido trae IDIOMA)');
  const esBase = base.ia.map(x => x.system + '|' + x.user).sort().join('\n');
  ok(es.length === 2 && es.every(x => x.system === sys) && es.map(x => x.system + '|' + x.user).sort().join('\n') === esBase && c.ia.filter(x => /Blog B/.test(x.user)).length === 2,
    '14 · los pedidos en español (principal y familia en español) son los mismos de siempre; un tema compartido con un perfil en inglés se arma una vez por idioma');
  const tIa = c.doc.temas.find(t => t.id === 'ia~en');
  ok(JSON.stringify(c.doc.perfiles.pana) === '["ia~en","crianza~en"]' && tIa && tIa.nombre === 'AI: news and tools' && /^English piece/.test(tIa.piezas[0].titulo) && /^Pieza en español/.test(c.doc.temas.find(t => t.id === 'ia').piezas[0].titulo),
    '14 · la edición guarda los temas en inglés aparte y quién ve cuál');
  /* Lo que ve el Kindle en inglés */
  const v = c.run('kmLectura_({ perfil: A_ })', { A_: ANA }), t0 = c.run('kmLectura_({ perfil: A_, nav: "t0" })', { A_: ANA }).ver, mt = c.run('kmLectura_({ perfil: A_, nav: "mt" })', { A_: ANA }).ver;
  ok(v.ver.temas.map(t => t.nombre).join('|') === 'AI: news and tools|Parenting and Stoicism' && v.temas.join('|') === 'AI: news and tools|Parenting and Stoicism' && /^[A-Z][a-z]{2} \d{1,2} – ([A-Z][a-z]{2} )?\d{1,2}$/.test(v.ver.ed.rango) && /^[A-Z][a-z]+ \d{1,2}(, \d{4})? – ([A-Z][a-z]+ )?\d{1,2}, \d{4}$/.test(v.ver.ed.rangoLargo)
    && /^English piece/.test(t0.tema.piezas[0].titulo) && t0.tema.nombre === 'AI: news and tools',
    '14 · el índice y cada tema de un Kindle en inglés: nombres, piezas y fechas en inglés');
  const nombresMt = mt.temas.map(t => t.nombre), espMt = mt.temas.filter(t => /[áéíóúñ¿¡]|Renta|Crianza|Ciencia|Mis fuentes/.test(t.nombre + ' ' + t.linea));
  ok(nombresMt.includes('Short-term rentals and hospitality') && nombresMt.includes('Spain, digital nomads and New Zealand') && mt.temas.find(t => t.nombre === 'Science').linea === 'Discoveries explained simply' && !espMt.length,
    '14 · Mis temas de un Kindle en inglés: cada tema con su nombre y su línea en inglés' + (espMt.length ? ' (en español: ' + espMt[0].nombre + ')' : ''));
  const eA = c.epub(ANA), eP = c.epub(), eB = c.epub('pbea');
  ok(/xml:lang="en" lang="en"/.test(eA) && /<dc:language>en<\/dc:language>/.test(eA) && /<package [^>]*xml:lang="en"/.test(eA) && /<ncx [^>]*xml:lang="en"/.test(eA) && !/lang="es"|<dc:language>es/.test(eA)
    && /<h1>Weekly Reading<\/h1>/.test(eA) && /From November 29, 2026 to December 5, 2026 · made by Alma/.test(eA) && /<h2>Topics<\/h2>/.test(eA) && /<h1>Contents<\/h1>/.test(eA)
    && /Weekly Reading · 5-Dec-2026/.test(eA) && /AI: news and tools/.test(eA) && /English piece/.test(eA) && /could not be fetched/.test(eA)
    && !/Lectura de la semana|Índice|hecha por|<h2>Temas|Texto completo|No se pudo|Esta semana|Pieza en español| de diciembre/.test(eA),
    '14 · el EPUB de un Kindle en inglés: lang, xml:lang y dc:language «en», sus textos fijos, temas, piezas y fechas en inglés (nada en español)');
  const norm = t => t.replace(/\d{14}/g, 'V').replace(/dcterms:modified">[^<]*/g, '');
  ok(/<dc:language>es<\/dc:language>/.test(eP) && /xml:lang="es" lang="es"/.test(eP) && /<h1>Lectura de la semana<\/h1>/.test(eP) && !/English|Weekly/.test(eP + eB)
    && norm(eP) === norm(base.epub()) && norm(eB) === norm(base.epub('pbea')),
    '14 · el EPUB del principal y el de una familia en español quedan iguales que sin ningún Kindle en inglés');
  const vista = (k, nav) => { const o = k.run('kmLectura_({ nav: N_ })', { N_: nav }); delete o.ultima; return norm(JSON.stringify(o)); };   // ultima: la hora en que se guardó
  ok(['', 'mt', 't1', 'a0'].every(nav => vista(c, nav) === vista(base, nav)),
    '14 · lo que ve el principal en el tablero (índice y Mis temas) no cambia');
  /* Cambios de idioma a mitad de semana */
  c.PANT[2].idioma = 'en'; c.PANT.push({ id: 'pcarla', huella: 'h3', idioma: 'en', perfil: { tipo: 'familia', nombre: 'Carla' } });
  c.run('lecturaFavoritosPoner_(["ia"], null, "pcarla")');
  const vb = c.run('kmLectura_({ perfil: { lectura: "pbea" } })').ver, vc = c.run('kmLectura_({ perfil: { lectura: "pcarla" }, nav: "t0" })').ver;
  ok(vb.temas.map(t => t.nombre).join() === 'AI: news and tools' && vc.tema.nombre === 'AI: news and tools' && /^English piece/.test(vc.tema.piezas[0].titulo),
    '14 · quien pasa a inglés a mitad de semana ve su edición como se armó con los nombres en inglés; un Kindle nuevo en inglés ve el tema en inglés si la edición lo trae');
  const rc = c.run('lecturaCfgVer_()');
  ok(rc.perfiles.find(p => p.perfil === 'pana').idioma === 'en' && rc.perfiles.find(p => p.perfil === 'pcarla').idioma === 'en', '14 · lectura_cfg (robot, solo lee) dice el idioma de cada perfil');
  /* Cada tema del catálogo tiene su inglés (si no, en un Kindle en inglés saldría en español) */
  const dic = c.run('kiDic_()'), falta = [];
  c.run('LECTURA_DEF_.temas').forEach(t => ['nombre', 'linea'].forEach(k => { if (t[k] && !Object.prototype.hasOwnProperty.call(dic, t[k])) falta.push(t[k]); }));
  ['Mis fuentes', 'Las fuentes que agregaste tú'].forEach(k => { if (!Object.prototype.hasOwnProperty.call(dic, k)) falta.push(k); });
  ok(!falta.length, '14 · cada tema del catálogo (nombre y línea) y «Mis fuentes» tienen su inglés en KI_EN_LECTURA_ (apps-script/kindleidioma_lectura.js)' + (falta.length ? ': falta «' + falta.slice(0, 3).join('», «') + '»' : ''));
  ok(c.run('lecturaRango_(' + AHORA + ', "en").corto') === 'Nov 29 – Dec 5' && c.run('lecturaRango_(' + AHORA + ').corto') === '29 nov – 5 dic' && c.run('lecturaFechaLarga_(new Date(' + AHORA + '))') === '5 de diciembre de 2026'
    && c.run('lecturaFechaLarga_(new Date(' + AHORA + '), "en")') === 'December 5, 2026', '14 · las fechas: en inglés «Nov 29 – Dec 5» y «December 5, 2026»; en español como siempre');
}

process.exit(fallo);

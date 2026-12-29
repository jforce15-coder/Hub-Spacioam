/* La pantalla de bloqueo del Kindle (apps-script/kindlepantalla.js, kindlepintor.js, kindleletras.js; el Worker
   kindle/worker/pantalla-puente.js; la extensión KUAL kindle/extension/pantalla-spacio; #1128 T4-T6), con dobles de
   Google: sin internet ni hojas reales, y con datos INVENTADOS. Revisa:
   1. la imagen es un PNG en escala de grises de 8 bits del tamaño EXACTO que pide el Kindle (758 × 1024 por omisión) y
      se lee entera (zlib de Node la descomprime);
   2. nunca trae datos de huéspedes ni montos: lo dibujado sale de la lista cerrada (fecha, horas, batería y «Nuestro
      ritmo» limpio), el archivo no lee hojas, bandeja, Hospitable ni Mi, y el calendario de trabajo de Juan no se acepta;
   3. la llave nunca va en la URL: el Worker la lee solo del encabezado X-Kindle-Llave y rechaza una URL que la traiga;
      el Hub la lee solo del cuerpo del POST (nunca e.parameter); la extensión la manda solo con -H;
   4. una llave revocada, inventada o del navegador (las del menú «Pantallas») no recibe imagen; solo el principal crea,
      cambia de modo o revoca; la llave se entrega una vez y el Hub guarda solo su huella;
   5. la extensión no lleva llaves (el archivo de ejemplo va vacío) y su shell es POSIX (sh -n);
   6. Tablero y Reposo (kindletablero.js, 29-nov): tamaño exacto, sin nombres ni montos aunque los datos inventados los
      traigan, la vista no cambia el modo guardado; Arte (kindlearte.js): solo dominio público, URL IIIF bien formada,
      sin repetir hasta agotar; tablero.sh: no se duerme solo mientras carga, la llave solo con -H y al museo sin llave;
      el libro instalar-tablero.sh es el que arma kindle/extension/armar-instalador.js;
   7. sin girar para KOReader (girar=0 / X-Kindle-Horizontal: 1): tablero y reposo horizontales, la misma imagen que la
      girada, y las zonas del menú (con Libros) que caen donde está dibujado;
   8. Libros (kindlelibros.js): al modelo solo van id, título y autor; la respuesta se valida (solo ids que llegaron,
      nombres cortos), sale de la caché por huella y sin respuesta útil hay una colección «Tu biblioteca».
   10. Portadas oficiales (kindleportadas.js, Ronda 7): a Open Library y Google Books van solo título, autor e ISBN; se
      elige la mejor coincidencia (título parecido, autor, idioma), se guarda por huella y se cae a Google si Open
      Library no tiene o no contesta.
   11. Perfil de cada llave (kindleperfil.js, 2-dic-2026, #1170 T1): una llave de familia ve «Mi tablero» donde el
      principal ve Spacio (sin leer los datos de Spacio), el Inicio y la pantalla de bloqueo sin «Hoy en Spacio» (ni de la
      caché del principal), usa Casa y Música y su Mis temas no cambia la Lectura del principal; una llave vieja sin
      perfil es principal igual que antes; los permisos salen solo de kpfPerfil_.
   12. Emparejar el tablero desde el Kindle (kindleemparejar.js, #1170 T2): pedir un código no lleva llave y tiene topes (por
      minuto, esperando a la vez, preguntas por código); el Hub guarda solo la huella; la llave que arma el Kindle no ve
      nada hasta que el principal (con la consulta antes) aprueba con un perfil; aprobado, el código ya no sirve y el Kindle
      oye «listo» con el menú de su perfil.
   13. La configuración en el celular (kindlebienvenida.js y kindleqr.js, #1170 T4): el QR (que se lee y es el de la
      página con su boleto) solo en un Kindle de familia; el boleto es de un solo uso, vence y solo sirve para el Kindle
      que lo mostró; la sesión de la página cambia solo la Lectura de ese Kindle y se corta si se revoca; la página no
      muestra nada del negocio ni pide login del Hub.
   14. Mi tablero (kindlemitablero.js, #1170 T6): vacío, el QR que abre la asesoría; con bloques y sin datos, «Tu Claude
      todavía no anotó nada»; con datos, el último valor de cada tipo (número, progreso con barra, racha, lista, texto), de
      pie y acostado; la hoja se lee con caché y si Google falla se ve lo último; la asesoría con el modelo (prompt en JSON,
      respuesta validada: una inválida no rompe nada) y sus topes; la sesión solo arma el tablero de SU Kindle; el prompt
      para su Claude lleva el id de SU carpeta, cómo titular y escribir cada nota y el id de cada bloque (nunca pide
      editar la hoja), y nada del negocio; las notas de su carpeta (y solo de ella) pasan a «Datos» y a «pasadas», las que
      no sirven (bloque que no existe, correo, teléfono, fecha imposible, valor que no es número) van a «revisar».
   15. Mis libros (kindlemislibros.js, #1170 T7): la carpeta «Mis libros» se crea y se comparte con su correo (el de Mi
      tablero o el que escribe); la lista es solo de SU carpeta (nunca subcarpetas ni otra) y de los tipos y tamaños
      permitidos, con nombres limpios; el Hub sirve un libro por partes solo si ese id está en la carpeta de ESA llave
      (nunca uno de otro Kindle ni una dirección), revisa que la primera parte sea del tipo que dice y tiene tope por día;
      la página ve nombres y tamaños, nunca ids ni el correo entero.
   17. Un Kindle en inglés (kindleidioma_vistas.js, 9-dic-2026, specs/2026-12-09-kindle-ingles T3): con la llave en «en», el
      menú, Inicio, Casa, Música, Familia, Ciudades, Mi tablero vacío, configurar y la pantalla de bloqueo no dibujan una
      palabra en español (los datos del usuario no se traducen), la hora con AM/PM, las etiquetas del menú caben, todo texto
      que llega como dato tiene su inglés y lo que responde un toque sale en inglés; con «es» o sin idioma, igual que antes.
   node .github/kindle-pantalla.js [carpeta apps-script] [carpeta para guardar las capturas] */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), zlib = require('zlib'), cp = require('child_process'), os = require('os');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), RAIZ = path.join(DIR, '..'), CAPTURAS = process.argv[3] || '';
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(f, 'utf8');
const sinComentarios = s => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/.*$/gm, '$1');
/* La forma de UNA zona que deja pasar el Worker (ZONA_OK de kindle/worker/pantalla-puente.js), leída del Worker mismo: toda
   zona que dibuja el Hub tiene que pasarla, o el Kindle la pierde (Juan, 4-dic-2026: la «n» de «N temas más» tumbaba los botones). */
const ZONA_OK = (() => { const m = /const ZONA_OK = \/(.+?)\/;/.exec(leer(path.join(RAIZ, 'kindle', 'worker', 'pantalla-puente.js'))); return m ? new RegExp(m[1]) : /^$/; })();
const zonasPasan = z => { const l = String(z || '').split(';'); return !!z && l.length <= 80 && l.every(x => ZONA_OK.test(x)); };

/* Utilities.formatDate con los patrones que usa la pantalla (yyyy MM dd HH H mm u Z), con Intl. */
function formatDate(d, tz, f) {
  const t = new Date(d), p = {};
  new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short' })
    .formatToParts(t).forEach(x => { p[x.type] = x.value; });
  const utc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute), off = Math.round((utc - Math.floor(t.getTime() / 60000) * 60000) / 60000);
  const Z = (off < 0 ? '-' : '+') + String(Math.floor(Math.abs(off) / 60)).padStart(2, '0') + String(Math.abs(off) % 60).padStart(2, '0');
  const u = String(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1);
  return f.replace(/yyyy|MM|dd|HH|H|mm|u|Z/g, k => ({ yyyy: p.year, MM: p.month, dd: p.day, HH: p.hour, H: String(+p.hour), mm: p.minute, u, Z })[k]);
}
/* Un día inventado de «Nuestro ritmo», con cosas que NUNCA deben salir (montos, teléfonos, correos, enlaces). */
const RITMO = [['06:30', '07:00', 'Despertar con calma', 'agua, luz, sin pantallas'], ['07:00', '08:00', 'Desayuno juntos', 'Papá cocina · Mamá prepara mochilas'],
  ['08:00', '09:30', 'Juego libre afuera', 'parque o patio'], ['09:30', '10:00', 'Relevo', 'Mamá toma la mañana'], ['12:30', '13:30', 'Almuerzo', 'en la mesa, conversación'],
  ['13:30', '15:00', 'Siesta / tiempo tranquilo', 'cuentos o música suave'], ['15:00', '15:30', 'Pagar $350 al colegio Q1,200', 'llamar al +502 5555 0101 o ana@prueba.test https://pago.prueba.test/x'],
  ['17:30', '18:30', 'Cena', ''], ['18:30', '19:15', 'Baño y pijama', 'Papá'], ['19:15', '19:45', 'Cuento y gratitud', 'tres cosas buenas del día'], ['19:45', '20:30', 'A dormir', 'luces bajas']];
const MANANA = [['10:00', '11:00', 'Misa', ''], ['13:00', '15:00', 'Comida con abuelos', 'USD 80 de la comida']];
function calendario(tz, dia, filas, id) {
  const ev = [];
  const enZona = (fecha, hm) => { const [h, m] = hm.split(':').map(Number), base = Date.UTC(+fecha.slice(0, 4), +fecha.slice(5, 7) - 1, +fecha.slice(8, 10), h, m);
    const off = formatDate(new Date(base), tz, 'Z'), o = (off[0] === '-' ? -1 : 1) * (+off.slice(1, 3) * 60 + +off.slice(3, 5)); return new Date(base - o * 60000); };
  const sig = new Date(Date.UTC(+dia.slice(0, 4), +dia.slice(5, 7) - 1, +dia.slice(8, 10) + 1)).toISOString().slice(0, 10);
  filas.forEach(([a, b, t, s]) => ev.push({ a: enZona(dia, a), b: enZona(dia, b), t, s }));
  MANANA.forEach(([a, b, t, s]) => ev.push({ a: enZona(sig, a), b: enZona(sig, b), t, s }));
  return { getId: () => id || 'ritmo@group.prueba.test', getName: () => 'Nuestro ritmo · Juan', getTimeZone: () => tz,
    getEvents: (a, b) => ev.filter(e => e.a < b && e.b > a).map(e => ({ getTitle: () => e.t, getDescription: () => e.s, getStartTime: () => e.a, getEndTime: () => e.b, isAllDayEvent: () => false })) };
}
const JUAN = { email: 'juan@prueba.test', nombre: 'Juan', principal: true };
/* Resultados inventados del museo para la búsqueda i: de dominio público y no, sin imagen, con imagen repetida. */
const UUID = n => ('00000000' + n.toString(16)).slice(-8) + '-1111-2222-3333-444455556666';
/* La lista de obras ya preparadas en el Hub (indice.json, 29-nov), con una mala y una repetida que no deben entrar. */
function INDICE() {
  const l = []; for (let i = 0; i < 12; i++) l.push([UUID(i), 'Obra ' + i, 'Artista ' + i, '18' + (10 + i)]);
  l.push(['../../x', 'Mala', 'Nadie', '']); l.push([UUID(3), 'Repetida', 'Artista 3', '1813']);
  return l;
}
function OBRAS(i) {
  return [0, 1, 2, 3].map(k => ({ id: i * 10 + k, title: 'Obra ' + i + '-' + k + ' (detalle)', artist_title: 'Artista ' + i, date_display: '18' + (10 + k),
    image_id: k === 3 ? null : UUID(k === 2 ? 999 : i * 10 + k), is_public_domain: k !== 1 }));
}
function caja(o) {
  o = o || {};
  const props = Object.assign({ CALENDARIO_ZONA: o.zona || 'Europe/Madrid' }, o.sinCal ? {} : { KINDLE_RITMO_CAL: 'ritmo@group.prueba.test' }, o.props || {}), cache = {};
  const sha = s => Array.from(crypto.createHash('sha256').update(String(s), 'utf8').digest()).map(b => (b > 127 ? b - 256 : b));
  const cal = o.sinCal ? null : calendario(o.zona || 'Europe/Madrid', o.dia || '2026-11-28', o.ritmo || RITMO);
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, JSON, Date: o.ahora ? class extends Date { constructor(...a) { if (a.length) super(...a); else super(o.ahora); } static now() { return o.ahora; } } : Date,
    Math, String, Number, Object, Array, RegExp, isFinite, parseInt, Boolean, Uint8Array, Int32Array, Float32Array, Infinity,
    Utilities: { getUuid: () => crypto.randomUUID(), computeDigest: (alg, s) => sha(s), DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' }, formatDate,
      /* las letras van en gzip y base64 (kindleletras.js, 13-dic-2026): el doble abre el gzip de verdad con zlib */
      base64Decode: b => Buffer.from(b, 'base64'), newBlob: b => ({ b }), ungzip: o => ({ getDataAsString: () => require('zlib').gunzipSync(o.b).toString('utf8') }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { if (String(v).length > 100000) throw new Error('más de 100 KB en la caché'); cache[k] = String(v); }, putAll: o => { Object.keys(o).forEach(k => { if (String(o[k]).length > 100000) throw new Error('más de 100 KB'); cache[k] = String(o[k]); }); }, remove: k => { delete cache[k]; }, getAll: ks => { const r = {}; ks.forEach(k => { if (k in cache) r[k] = cache[k]; }); return r; } }) },
    CalendarApp: { getCalendarById: id => (cal && (id === cal.getId() || id === 'ritmo-compartido') ? cal : id === 'juan@prueba.test' || id === 'trabajo@prueba.test' ? calendario('Europe/Madrid', '2026-11-28', [['09:00', '10:00', 'Llega huésped Ana Prueba · USD 350', '+502 5555 0123']], id) : null),
      subscribeToCalendar: () => null, getCalendarsByName: n => (cal && o.porNombre && n === 'Nuestro ritmo' ? [cal] : []), getAllCalendars: () => (cal && o.porNombre ? [cal] : []) },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'hub@prueba.test' }) },
    cupoCanal_: () => {}, cupoFuncion_: () => {},
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ t, setMimeType(m) { this.m = m; return this; } }) },
    adminsOp_: () => [JUAN],
    llavesAdmin_: ses => (ses && ses.email === JUAN.email ? JUAN : null),
    calendarioZonaJuan_: () => props.CALENDARIO_ZONA,
    /* Dobles de lo que lee kindlewidgets.js (el Mosaico horizontal): con nombres INVENTADOS que nunca deben dibujarse. */
    /* Las letras (kindleletras.js, 16-dic-2026) se sirven de hub.spacioam.com/kindle/letras.json: el doble lee el archivo del repo. */
    uf_: url => (/\/kindle\/letras\.json\?v=/.test(url) ? (ctx.pedidosLetras = (ctx.pedidosLetras || 0) + 1, { getResponseCode: () => 200, getContentText: () => leer(path.join(__dirname, '..', 'kindle', 'letras.json')) }) : /\/arte\/indice\.json$/.test(url) ? (ctx.pedidosArte = (ctx.pedidosArte || 0) + 1, { getResponseCode: () => (o.sinMuseo ? 503 : 200), getContentText: () => JSON.stringify(INDICE()) }) : o.sinClima ? { getResponseCode: () => 503, getContentText: () => '' } : { url, getResponseCode: () => 200, getContentText: () => JSON.stringify({ current: { temperature_2m: 9.4, weather_code: 2, is_day: 1, time: '2026-11-28T07:00' }, daily: { temperature_2m_max: [12.2], temperature_2m_min: [3.8], precipitation_probability_max: [20], sunrise: ['2026-11-28T08:12'], sunset: ['2026-11-28T17:52'] },
      hourly: { time: Array.from({ length: 48 }, (_, i) => (i < 24 ? '2026-11-28' : '2026-11-29') + 'T' + String(i % 24).padStart(2, '0') + ':00'), temperature_2m: Array.from({ length: 48 }, (_, i) => 3 + (i % 24) / 2) } }) }),
    kdlHola_: () => ({ dias: [{ llegadas: [{ quien: 'Ana Prueba', donde: 'Brunelo 304', hora: '3 p. m.' }, { quien: 'Luis' }], salidas: [{ quien: 'Rosa', donde: 'USD 350', hora: '11:00' }] }] }),
    celdaSegura_: x => x, epiSnapCache_: () => ({}), epiSnapUtil_: () => true, recHoy_: () => '2026-11-28', agRutaTrabajos_: () => ({ trabajos: [{ quien: 'Flor María Pérez', x: { hora: '10:00', propiedad: 'Rue 301', tipo: 'Limpieza de salida' } }, {}, {}] }),
    /* Tablero (29-nov): música y Casa con cosas que NUNCA deben salir (montos, teléfonos, correos). */
    spotifyEstado_: () => ({ conectado: !o.sinMusica }),
    musicaSonando_: () => ({ avance: 0.4, hay: true, suena: !o.sinMusica, titulo: 'Clair de lune USD 350', artista: 'Debussy · ana@prueba.test', dispositivo: 'Altavoz +502 5555 0101', dispositivo_id: 'abc123' }),
    casaLeer_: () => (o.sinCasa ? [] : [{ comando_id: 'luz_sala', etiqueta: 'Luz sala', sala: 'Sala', frase: 'enciende la luz de la sala' }, { comando_id: 'aire', etiqueta: 'Aire $80', sala: 'Cuarto' }]),
    /* Libros (kindlelibros.js): el modelo es un doble que anota lo que recibe y responde ctx.respuestaIA. */
    lecturaModelo_: () => 'modelo-barato', llamadasIA: [], respuestaIA: '',
    /* Pantallas del menú (Ronda 5): Casa y Música de mentira que anotan lo que se les pide. */
    kdlPrincipal_: () => JUAN, casaPedidos: [], musicaPedidos: [],
    casaEjecutar_: (quien, canal, id) => { ctx.casaPedidos.push({ quien, canal, id }); return { ok: true, etiqueta: 'Luz sala', sala: 'Sala', texto: 'Listo' }; },
    /* Casa por dispositivo (Ronda 6 · Casa C): la lista, el estado y lo que se manda, de mentira (lo de verdad: .github/casa.js). */
    casaDisp: [{ id: 'luz_sala', nombre: 'Luz Sala', etiqueta: 'Luz sala', sala: 'Sala', tipo: 'luz', regulable: true }, { id: 'aire', nombre: 'Aire Uno', etiqueta: 'Aire $80', sala: 'Cuarto', tipo: 'aire' },
      { id: 'bocinas', nombre: 'Bocinas', etiqueta: 'Bocinas ana@prueba.test', sala: 'Música', tipo: 'musica' }],
    casaEstado: { luz_sala: { on: true, brillo: 60, conf: false }, aire: { on: false, temp: 22, conf: true, ct: (o.ahora || Date.now()) - 120000 } },
    casaDispLeer_: () => (o.sinCasa ? [] : ctx.casaDisp), casaDispEstados_: () => ctx.casaEstado, casaDispPedidos: [], casaRevisiones: [], casaToca: false,
    casaDispEjecutar_: (quien, canal, id, letra) => { ctx.casaDispPedidos.push({ quien, canal, id, letra }); const d = ctx.casaDisp.find(x => x.id === id);
      const col = /^c\d$/.test(letra) ? Number(letra.slice(1)) : null;
      return Object.assign({ ok: true, resultado: 'hecho', etiqueta: d.etiqueta, tipo: d.tipo, control: col !== null ? 'color' : { e: 'encender', a: 'apagar', m: 'menos', s: 'mas' }[letra], valor: letra === 's' ? 23 : col },
        col !== null ? { color: ctx.CASA_COLORES_[col].etiqueta } : {}); },
    casaDispRevisar_: (ids, forzar) => { ctx.casaRevisiones.push({ ids, forzar }); return { ok: true, cambio: true, texto: 'Listo: estado al día.' }; },
    casaDispRevisarToca_: () => ctx.casaToca,
    musicaControl_: (inp) => { ctx.musicaPedidos.push(inp); return { ok: true, hecho: 'En pausa.' }; },
    casaConfig_: () => ({ listo: !o.sinPuente }),
    /* El camino del navegador (kindle.js, probado en .github/kindle.js): dobles que anotan qué tarjeta llegó a cuál. */
    navegador: [], kindleConsultarApi_: (ses, b) => { ctx.navegador.push(['consultar', b.codigo]); return { ok: true, codigo: b.codigo, equipo: 'Kindle', pidio: '15:00', hace: 'hace 1 min', otro: false, azar: 'crypto' }; },
    kindleAprobarApi_: (ses, b) => { ctx.navegador.push(['aprobar', b.codigo]); return { ok: true, dispositivo: { nombre: b.nombre || 'Kindle' } }; },
    claude_: (modelo, max, system, user) => { ctx.llamadasIA.push({ modelo, system, user }); return typeof ctx.respuestaIA === 'function' ? ctx.respuestaIA(user) : ctx.respuestaIA; },
    ufAll_: (pedidos) => { ctx.pedidosArte = (ctx.pedidosArte || 0) + pedidos.length; return pedidos.map((p, i) => ({ getResponseCode: () => (o.sinMuseo ? 503 : 200), getContentText: () => JSON.stringify({ data: OBRAS(i) }) })); }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readdirSync(DIR).filter(f => /^kindleidioma.*\.js$/.test(f)).sort().concat(['horapantalla.js', 'kindleletras.js', 'kindlepintor.js', 'kindlepantalla.js', 'kindlewidgets.js', 'kindletablero.js', 'kindlearte.js', 'kindlelibros.js', 'kindleportadas.js', 'kindlemenu.js', 'kindlerevista.js', 'kindleacciones.js', 'kindleperfil.js', 'kindleemparejar.js', 'kindleqr.js', 'kindleqrarte.js', 'kindlebienvenida.js', 'kindlemitablero.js', 'kindlemislibros.js', 'lectura.js']).map(f => leer(path.join(DIR, f))).join('\n'), ctx);   // kindleidioma*.js: kiT_ y los diccionarios (9-dic-2026)
  ctx.lecturaModelo_ = () => 'modelo-barato';   // lectura.js trae el suyo; Libros usa el doble
  /* De kindlemusica.js y casa.js, las piezas de verdad que revisan quién manda y qué comando vale. */
  vm.runInContext([/function kdlMusicaDeJuan_\([\s\S]*?\n\}/.exec(leer(path.join(DIR, 'kindlemusica.js')))[0],
    /function kdlSal_\(\)[\s\S]*?\n\}/.exec(leer(path.join(DIR, 'kindle.js')))[0], /function kdlSeisDigitos_\(\)[^\n]*/.exec(leer(path.join(DIR, 'kindle.js')))[0], /function kdlHace_\([\s\S]*?\n\}/.exec(leer(path.join(DIR, 'kindle.js')))[0],   // las piezas del código de 6 dígitos (kindleemparejar.js)
    /function kdlCodigoLibre_\([^\n]*/.exec(leer(path.join(DIR, 'kindle.js')))[0], /function kdlCache_\([^\n]*/.exec(leer(path.join(DIR, 'kindle.js')))[0], /function kdlCodigoLeer_\([\s\S]*?\n\}/.exec(leer(path.join(DIR, 'kindle.js')))[0], /var CASA_ID_RX_ = [^\n]*/.exec(leer(path.join(DIR, 'casa.js')))[0],
    /function casaDispControles_\([\s\S]*?\n\}/.exec(leer(path.join(DIR, 'casadispositivos.js')))[0], /var CASA_DISP_MAX_ = [^\n]*/.exec(leer(path.join(DIR, 'casadispositivos.js')))[0],
    /var CASA_COLORES_ = \[[\s\S]*?\n\];/.exec(leer(path.join(DIR, 'casadispositivos.js')))[0]].join('\n'), ctx);
  ctx.props = props; ctx.cache = cache;
  ctx.run = (src, extra) => { Object.assign(ctx, extra || {}); return vm.runInContext(src, ctx); };
  return ctx;
}
/* Lee un PNG: { ancho, alto, profundidad, color, px } (descomprime y quita los filtros). */
function leerPng(b) {
  b = Buffer.from(b);
  if (b.slice(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error('no empieza como PNG');
  let p = 8, ihdr = null; const idat = [];
  while (p < b.length) {
    const L = b.readUInt32BE(p), tipo = b.slice(p + 4, p + 8).toString('ascii'), datos = b.slice(p + 8, p + 8 + L);
    const crc = zlib.crc32 ? zlib.crc32(b.slice(p + 4, p + 8 + L)) : null;
    if (crc !== null && (crc >>> 0) !== b.readUInt32BE(p + 8 + L)) throw new Error('CRC malo en ' + tipo);
    if (tipo === 'IHDR') ihdr = { ancho: datos.readUInt32BE(0), alto: datos.readUInt32BE(4), profundidad: datos[8], color: datos[9] };
    if (tipo === 'IDAT') idat.push(datos);
    p += 12 + L;
  }
  const crudo = zlib.inflateSync(Buffer.concat(idat)), w = ihdr.ancho, h = ihdr.alto, px = Buffer.alloc(w * h);
  if (crudo.length !== h * (w + 1)) throw new Error('tamaño descomprimido ' + crudo.length + ' en vez de ' + h * (w + 1));
  for (let y = 0; y < h; y++) {
    const f = crudo[y * (w + 1)];
    for (let x = 0; x < w; x++) {
      const v = crudo[y * (w + 1) + 1 + x], a = x ? px[y * w + x - 1] : 0, u = y ? px[(y - 1) * w + x] : 0;
      px[y * w + x] = f === 0 ? v : f === 1 ? (v + a) & 255 : f === 2 ? (v + u) & 255 : NaN;
    }
  }
  return Object.assign(ihdr, { px });
}
const LLAVE_MALA = 'kdl_' + 'a'.repeat(64);
const formulario = c => Object.keys(c).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(c[k])).join('&');
const postHub = (c, campos) => { const r = c.run('kindlePantallaPost_(E_)', { E_: { postData: { type: 'application/x-www-form-urlencoded', contents: formulario(Object.assign({ kpant: 1 }, campos)) } } }); return r && JSON.parse(r.t); };
const post = postHub;
const NUNCA = [[/@/, 'un correo'], [/\d{5,}/, 'un número largo'], [/5555/, 'un teléfono inventado'], [/\$|€|\bQ\s?\d|USD|1,200|\b350\b|\b80\b/, 'un monto'], [/https?:|www\./, 'un enlace'], [/huésped|Ana Prueba/i, 'un dato de huésped']];

/* 1 · El PNG: tamaño exacto, 8 bits, gris, se lee entero */
const SABADO = Date.UTC(2026, 10, 28, 6, 14);   // sábado 28-nov-2026, 07:14 en Madrid, 00:14 en Guatemala
{ const c = caja({ ahora: SABADO, ritmo: RITMO.filter(r => !/Pagar/.test(r[2])) });
  const L = c.run('kindlePantallaCrearApi_(S_, { nombre: "Kindle de la sala" })', { S_: { email: JUAN.email } }).llave;
  for (const [w, h] of [[758, 1024], [1072, 1448], [600, 800]]) {
    for (const modo of ['mosaico', 'horizontal', 'tablero', 'reposo', 'familia', 'fecha']) {
      const r = post(c, { llave: L, modo, ancho: w, alto: h, bateria: 82, cargando: 0 });
      let png = null, err = '';
      try { png = leerPng(Buffer.from(r.png, 'base64')); } catch (e) { err = e.message; }
      ok(png && png.ancho === w && png.alto === h && png.profundidad === 8 && png.color === 0, `1 · ${modo} ${w}×${h}: PNG gris de 8 bits del tamaño exacto` + (err ? ' (' + err + ')' : ''));
      if (!png) continue;
      const hist = new Set(png.px); ok(hist.size > 8, `1 · ${modo} ${w}×${h}: tiene dibujo (${hist.size} grises)`);
      if (CAPTURAS && (w === 758 || w === 1072)) { fs.mkdirSync(CAPTURAS, { recursive: true }); fs.writeFileSync(path.join(CAPTURAS, `${modo}_${w}x${h}.png`), Buffer.from(r.png, 'base64')); }
    }
  }
  const def = post(c, { llave: L, modo: 'mosaico', ancho: 'x', alto: '' }), p = leerPng(Buffer.from(def.png, 'base64'));
  ok(p.ancho === 758 && p.alto === 1024, '1 · sin tamaño (o con uno raro) sale 758 × 1024, la pantalla del Paperwhite 2');
  ok(/^\d\d:\d\d$/.test(def.actualizado) && c.run('kpDibujar_("fecha", 758, 1024, Date.now(), {})').textos.some(t => /^actualizado \d{1,2}:\d\d [ap]\. m\. · VLC$/.test(t)), '1 · la imagen dice «actualizado 7:14 a. m.» (12 horas) con la zona de Juan');
  ok(def.png.length < 95000, '1 · el PNG pesa poco (' + Math.round(def.png.length * 3 / 4 / 1024) + ' KB): cabe en la caché del Hub');
}

/* 2 · Nunca datos de huéspedes ni montos */
{ const src = leer(path.join(DIR, 'kindlepantalla.js')), limpio = sinComentarios(src);
  const prohibido = ['SpreadsheetApp', 'CalendarApp.getCalendarById(PropertiesService', 'calendarioJuan_', 'calendarioAgenda_', 'hoja_(', 'hubInbox_', 'amanoLeer_', 'amlsArmar_', 'rmesFilas_', 'hosp_', 'pendientesTodo_', 'UrlFetchApp', 'uf_(', 'reservas', 'GmailApp', 'DriveApp', 'tvLugar_', 'kdlAlma_', 'kdlHola_', 'kdlMi_'];
  const usa = prohibido.filter(x => limpio.indexOf(x) >= 0);
  ok(!usa.length, '2 · la pantalla de bloqueo no lee hojas, la bandeja, Hospitable, Mi ni internet' + (usa.length ? ': usa ' + usa.join(', ') : ''));
  const tsrc = sinComentarios(leer(path.join(DIR, 'kindletablero.js'))), tusa = prohibido.concat(['CalendarApp', 'kpClima_', 'kpSpacioHoy_', 'kpRitmo_', 'musicaSonando_', 'casaLeer_', 'kaSiguiente_', 'ufAll_', 'PropertiesService', 'CacheService']).filter(x => tsrc.indexOf(x) >= 0);
  ok(!tusa.length, '2 · kindletablero.js (Tablero, Reposo, pie del Arte) no lee nada: recibe los datos ya limpios' + (tusa.length ? ': usa ' + tusa.join(', ') : ''));
  /* El Mosaico horizontal (29-nov): sus datos vienen de kindlewidgets.js y son solo números (y un cielo de lista fija). */
  const wsrc = sinComentarios(leer(path.join(DIR, 'kindlewidgets.js')));
  const wmal = ['SpreadsheetApp', 'hoja_(', 'hubInbox_', 'amanoLeer_', 'amlsArmar_', 'rmesFilas_', 'hosp_', 'pendientesTodo_', 'UrlFetchApp', 'GmailApp', 'DriveApp', 'kdlAlma_', 'kdlMi_'].filter(x => wsrc.indexOf(x) >= 0);
  ok(!wmal.length && (wsrc.match(/uf_\(/g) || []).length === 1 && /uf_\('https:\/\/api\.open-meteo\.com\//.test(wsrc), '2 · los widgets solo leen el clima (Open-Meteo) y cuántos hay hoy' + (wmal.length ? ': usa ' + wmal.join(', ') : ''));
  const cw = caja({ ahora: SABADO }), wd = JSON.parse(cw.run('JSON.stringify([kpClima_("Europe/Madrid"), kpSpacioHoy_()])'));
  const soloNum = o => Object.keys(o).every(k => typeof o[k] === 'number' || (k === 'horas' && Array.isArray(o[k]) && o[k].every(x => Array.isArray(x) && x.every(n => typeof n === 'number'))) || (k === 'ciudad' && ['Valencia', 'Guatemala'].includes(o[k])) || (k === 'cielo' && ['Despejado', 'Parcialmente nublado', 'Nublado', 'Niebla', 'Nieve', 'Tormenta', 'Lluvia', ''].includes(o[k])) || (k === 'icono' && ['sol', 'solnube', 'nube', 'lluvia'].includes(o[k])));
  ok(soloNum(wd[0]) && wd[0].temp === 9 && wd[0].max === 12 && wd[0].lluvia === 20 && wd[0].cielo === 'Parcialmente nublado', '2 · el clima: solo números y un cielo de la lista fija');
  ok(soloNum(wd[1]) && wd[1].llegadas === 2 && wd[1].salidas === 1 && wd[1].limpiezas === 3, '2 · Hoy en Spacio: solo cuántos (2 llegadas, 1 salida, 3 limpiezas), sin nombres');
  const hz = cw.run('kpDibujar_("horizontal", 758, 1024, Date.now(), { bateria: 82 })');
  ok(hz.w === 758 && hz.h === 1024 && hz.textos.includes('HOY EN SPACIO') && hz.textos.includes('TU SEMANA') && hz.textos.includes('VALENCIA') && !hz.textos.some(t => /Ana|Luis|Rosa|Flor|Brunelo/.test(t)), '2 · horizontal: girado al tamaño del Kindle, con clima, Hoy en Spacio y Tu semana; sin nombres');
  const hzSin = caja({ ahora: SABADO, sinClima: true }).run('kpDibujar_("horizontal", 758, 1024, Date.now(), {})').textos;
  ok(hzSin.includes('Sin clima por ahora'), '2 · horizontal sin clima: la ficha lo dice y lo demás sale');
  const rh = post(cw, { llave: cw.run('kindlePantallaCrearApi_(S_, { nombre: "K" })', { S_: { email: JUAN.email } }).llave, modo: 'horizontal' });
  ok(rh.ok && rh.modo === 'mosaico' && rh.nombre === 'Mosaico horizontal' && !!rh.png, '2 · horizontal: al Kindle le llega como «mosaico» (su extensión lo pinta sin cambiarla), con su imagen');
  const c = caja({ ahora: Date.UTC(2026, 10, 28, 14, 10) });   // 15:10 en Madrid: AHORA es el evento con montos
  for (const modo of ['mosaico', 'horizontal', 'tablero', 'reposo', 'familia', 'fecha']) {
    const lz = c.run('kpDibujar_(M_, 758, 1024, Date.now(), { bateria: 82 })', { M_: modo }), malos = [];
    lz.textos.forEach(t => NUNCA.forEach(([re, q]) => { if (re.test(t)) malos.push(q + ' en «' + t + '»'); }));
    ok(!malos.length, `2 · ${modo}: nada de montos, teléfonos, correos, enlaces ni huéspedes en lo dibujado` + (malos.length ? ': ' + malos[0] : ''));
  }
  const fam = c.run('kpDibujar_("familia", 758, 1024, Date.now(), {})').textos;
  ok(fam.some(t => /Pagar al colegio/.test(t)) && fam.includes('AHORA') && fam.includes('Nuestro ritmo'), '2 · Familia muestra la rutina limpia («Pagar al colegio», sin el monto) con el bloque AHORA');
  const cSin = caja({ ahora: SABADO, sinCal: true }), sinNada = cSin.run('kpDibujar_("familia", 758, 1024, Date.now(), {})').textos;
  if (CAPTURAS) fs.writeFileSync(path.join(CAPTURAS, 'familia_sin_calendario_758x1024.png'), Buffer.from(cSin.run('kpBase64_(kpPng_(kpDibujar_("familia", 758, 1024, Date.now(), {})))'), 'base64'));
  ok(sinNada.some(t => /Todavía no veo el calendario/.test(t)) && sinNada.some(t => /Compártelo con la cuenta del Hub/.test(t)), '2 · sin el calendario compartido, Familia dice cómo compartirlo');
  const J = { email: JUAN.email }, c2 = caja({ ahora: SABADO, sinCal: true, props: { CALENDARIO_JUAN: 'trabajo@prueba.test' } });
  const r1 = c2.run('kindlePantallaRitmoApi_(S_, { calendario: "trabajo@prueba.test" })', { S_: J }), r2 = c2.run('kindlePantallaRitmoApi_(S_, { calendario: "juan@prueba.test" })', { S_: J });
  ok(!r1.ok && !r2.ok && !c2.props.KINDLE_RITMO_CAL, '2 · el calendario de trabajo de Juan (o su correo) no se acepta como «Nuestro ritmo»');
  c2.props.KINDLE_RITMO_CAL = 'trabajo@prueba.test';
  const t2 = c2.run('kpDibujar_("familia", 758, 1024, Date.now(), {})').textos;
  ok(!t2.some(t => /huésped|Ana/.test(t)), '2 · aunque alguien guarde a mano el calendario de trabajo, Familia no lo lee');
  ok(c.run('kpLimpio_("Pagar $350 · Q 1,200 · 80 dólares · USD 20 · llamar +502 5555-0101 · ana@prueba.test · www.prueba.test · 4821#")') === 'Pagar · · · · llamar · · · #'.replace(/ · · · · /, ' · · · · ') || !/\d/.test(c.run('kpLimpio_("Pagar $350 · Q 1,200 · 80 dólares · USD 20 · llamar +502 5555-0101 · ana@prueba.test · www.prueba.test · 4821#")')),
    '2 · kpLimpio_ quita montos, teléfonos, correos, enlaces y números largos');
}

/* 3 · La llave nunca en la URL */
{ const w = leer(path.join(RAIZ, 'kindle', 'worker', 'pantalla-puente.js')), wl = sinComentarios(w);
  ok(/request\.headers\.get\('X-Kindle-Llave'\)/.test(wl) && !/searchParams\.get\(['"]llave/.test(wl), '3 · el Worker lee la llave solo del encabezado X-Kindle-Llave');
  ok(/kdl_\|llave/.test(wl) && /url\.search\)\) return texto\([^\n]*, 400\)/.test(wl), '3 · el Worker rechaza (400) una URL que traiga la llave');
  ok(/method: 'POST'/.test(wl) && /application\/x-www-form-urlencoded/.test(wl) && /kpant: '1'/.test(wl) && !/\?llave=|&llave=/.test(wl), '3 · el Worker pasa la llave al Hub en el CUERPO de un POST de formulario');
  ok(!/kdl_[a-f0-9]{64}/.test(w) && !/AKfycb[\w-]{20,}\/exec\?[^'"]*llave/.test(w), '3 · el Worker no tiene llaves escritas');
  const k = sinComentarios(leer(path.join(DIR, 'kindlepantalla.js')));
  ok(!/e\.parameter|\.parameter\b|queryString/.test(k), '3 · apps-script/kindlepantalla.js nunca lee e.parameter');
  const cod = leer(path.join(DIR, 'Código.js'));
  ok(/const __kp = typeof kindlePantallaPost_ === 'function' && kindlePantallaPost_\(e\); if \(__kp\) return __kp;/.test(cod) && cod.indexOf('kindlePantallaPost_(e)') < cod.indexOf("JSON.parse((e && e.postData"), '3 · doPost atiende a la pantalla antes de leer JSON');
  const c = caja({ ahora: SABADO }), L = c.run('kindlePantallaCrearApi_(S_, {})', { S_: { email: JUAN.email } }).llave;
  ok(c.run('kindlePantallaPost_(E_)', { E_: { parameter: { kpant: '1', llave: L }, postData: undefined } }) === null, '3 · kpant=1 y la llave en la URL (sin cuerpo) no hacen nada');
  const sh = leer(path.join(RAIZ, 'kindle', 'extension', 'pantalla-spacio', 'bin', 'pantalla.sh'));
  const conLlave = sh.split('\n').filter(l => /\$\{?LLAVE/.test(l) && !/^\s*#/.test(l));
  const malas = conLlave.filter(l => !/-H "X-Kindle-Llave: \$LLAVE"/.test(l) && !/^\s*(LLAVE=|case|\[|if|echo "\$LLAVE" \| grep|.*grep -Eq)/.test(l.trim()));
  ok(conLlave.some(l => /-H "X-Kindle-Llave: \$LLAVE"/.test(l)) && !malas.length && !/https?:\/\/[^"' ]*\$\{?LLAVE/.test(sh) && !/\?[^"' ]*llave=/.test(sh), '3 · la extensión manda la llave solo con -H (nunca en la URL)' + (malas.length ? ': ' + malas[0].trim() : ''));
}

/* 4b · La versión del tablero de cada Kindle (Juan, 2-dic-2026: «los cambios se deben reflejar en ambos Kindle») */
{ const c = caja({ ahora: SABADO }), J = { email: JUAN.email };
  const post = x => { Object.keys(c.cache).filter(k => /^kp_min_/.test(k)).forEach(k => { delete c.cache[k]; }); return postHub(c, x); };
  const L1 = c.run('kindlePantallaCrearApi_(S_, { nombre: "Sala" })', { S_: J }).llave, L2 = c.run('kindlePantallaCrearApi_(S_, { nombre: "Cuarto" })', { S_: J }).llave;
  const v0 = c.run('kpVersionesRobot_({})');
  ok(!v0.al_dia && v0.atrasados.length === 2, '4b · si ningún Kindle mandó su versión todavía, no está «al día»');
  post({ llave: L1, modo: 'mosaico', ancho: 758, alto: 1024, bateria: 90, cargando: 1, version: 22 });
  post({ llave: L2, modo: 'mosaico', ancho: 758, alto: 1024, bateria: 60, cargando: 0, version: 21 });
  const vs = c.run('kpVersionesRobot_({})'), li = c.run('kindlePantallaListaApi_(S_)', { S_: J }).pantallas;
  ok(vs.ok && vs.version === 22 && !vs.al_dia && vs.atrasados.join() === 'Cuarto' && li.map(p => p.version).sort().join() === '21,22' && !/kdl_|huella/.test(JSON.stringify(vs)),
    '4b · el Hub guarda la versión de cada Kindle; kindle_versiones dice cuál está atrasado (sin llaves ni huellas)');
  post({ llave: L2, modo: 'mosaico', ancho: 758, alto: 1024, bateria: 60, cargando: 0, version: 22 });
  post({ llave: L1, modo: 'mosaico', ancho: 758, alto: 1024, bateria: 90, cargando: 1 });
  const v2 = c.run('kpVersionesRobot_({})');
  ok(v2.al_dia && v2.kindles.every(k => k.version === 22) && !c.run('kpVersionesRobot_({ version: 23 })').al_dia && /case 'kindle_versiones'/.test(leer(path.join(DIR, 'Código.js'))),
    '4b · se actualiza al llegar la nueva (aunque sea dentro del mismo minuto); sin versión no se borra la que tenía; con { version } pide esa');
  const w = sinComentarios(leer(path.join(RAIZ, 'kindle', 'worker', 'pantalla-puente.js'))), pag = leer(path.join(RAIZ, 'alma', 'kindle.html'));
  ok((w.match(/X-Kindle-Bateria/g) || []).length === (w.match(/version: versionKindle\(request\)/g) || []).length && /X-Kindle-Version/.test(w) && /le falta el último cambio/.test(pag),
    '4b · el Worker pasa X-Kindle-Version en cada llamada que lleva la batería, y la página muestra la versión y quién está atrasado');
}

/* 4 · Quién recibe imagen y quién cambia algo */
{ const c = caja({ ahora: SABADO }), J = { email: JUAN.email }, ANA = { email: 'ana@prueba.test' };
  ok(!c.run('kindlePantallaCrearApi_(S_, {})', { S_: ANA }).ok && !c.run('kindlePantallaCrearApi_(S_, {})', { S_: null }).ok, '4 · solo el principal crea la llave de la pantalla');
  const cr = c.run('kindlePantallaCrearApi_(S_, { nombre: "Kindle" })', { S_: J }), L = cr.llave;
  ok(/^kdl_[a-f0-9]{64}$/.test(L) && JSON.stringify(c.props).indexOf(L) < 0 && JSON.stringify(c.props).indexOf(crypto.createHash('sha256').update(L).digest('hex')) >= 0, '4 · la llave se entrega una vez; el Hub guarda solo su huella');
  const lista = c.run('kindlePantallaListaApi_(S_)', { S_: J });
  ok(lista.ok && lista.pantallas.length === 1 && JSON.stringify(lista).indexOf(L) < 0 && !/huella/.test(JSON.stringify(lista)), '4 · la lista no trae la llave ni su huella');
  ok(!c.run('kindlePantallaListaApi_(S_)', { S_: ANA }).ok && !c.run('kindlePantallaModoApi_(S_, B_)', { S_: ANA, B_: { id: cr.pantalla.id, modo: 'fecha' } }).ok, '4 · solo el principal ve la lista y cambia el modo');
  ok(post(c, { llave: LLAVE_MALA }).estado === 401 && post(c, { llave: 'nada' }).estado === 401, '4 · una llave inventada o mal escrita no recibe imagen');
  c.props.KINDLE_DISPOSITIVOS = JSON.stringify([{ id: 'k1', huella: crypto.createHash('sha256').update(LLAVE_MALA).digest('hex'), vence: Date.now() + 864e5, revocado: 0 }]);
  ok(post(c, { llave: LLAVE_MALA }).estado === 401, '4 · la llave del navegador del Kindle (menú Pantallas) no abre la pantalla de bloqueo');
  ok(c.run('kindlePantallaModoApi_(S_, B_)', { S_: J, B_: { id: cr.pantalla.id, modo: 'familia' } }).ok && post(c, { llave: L }).modo === 'familia', '4 · el modo elegido en Ajustes es el que recibe el Kindle');
  const kual = post(c, { llave: L, modo: 'fecha' });
  ok(kual.modo === 'fecha' && c.run('kindlePantallaListaApi_(S_)', { S_: J }).pantallas[0].modo === 'fecha', '4 · el modo elegido en KUAL queda guardado en el Hub (una sola verdad)');
  const por = post(c, { llave: L, modo: 'portada' }), apa = post(c, { llave: L, modo: 'apagado' });
  ok(por.ok && por.png === null && apa.ok && apa.png === null, '4 · Portada del libro y Apagado no llevan imagen (el Kindle deja la suya)');
  ok(!post(c, { llave: L, modo: 'otro' }).png && post(c, { llave: L, modo: 'otro' }).modo === 'apagado', '4 · un modo que no existe no cambia nada');
  ok(c.run('kindlePantallaRevocarApi_(S_, B_)', { S_: J, B_: { id: cr.pantalla.id } }).ok && post(c, { llave: L }).estado === 401, '4 · revocada, ya no recibe imagen');
  /* Deshacer un revocado (2-dic-2026): la misma llave vuelve a abrir; solo el principal; el robot lista sin llaves */
  const rvd = c.run('kindlePantallaListaApi_(S_)', { S_: J }).revocadas || [];
  ok(rvd.some(x => x.id === cr.pantalla.id) && !JSON.stringify(rvd).includes('kdl_') && !('huella' in rvd[0]), '4 · la revocada aparece para restaurar, sin llave ni huella');
  ok(!c.run('kindlePantallaRestaurarApi_(S_, B_)', { S_: ANA, B_: { id: cr.pantalla.id } }).ok && post(c, { llave: L }).estado === 401, '4 · otro administrador no restaura');
  ok(c.run('kindlePantallaRestaurarApi_(S_, B_)', { S_: J, B_: { id: cr.pantalla.id } }).ok && post(c, { llave: L }).ok, '4 · restaurada, la misma llave vuelve a recibir imagen');
  ok(c.run('kpRestaurarRobot_({})').revocadas.every(x => x.id !== cr.pantalla.id) && /kindle_restaurar/.test(leer(path.join(DIR, 'Código.js'))), '4 · robot kindle_restaurar: ya no está entre las revocadas');
  ok(c.run('kindlePantallaRevocarApi_(S_, B_)', { S_: J, B_: { id: cr.pantalla.id } }).ok && post(c, { llave: L }).estado === 401, '4 · revocada otra vez');
  const m = c.run('kindlePantallaMuestraApi_(S_, { modo: "mosaico" })', { S_: J });
  ok(m.ok && leerPng(Buffer.from(m.png, 'base64')).ancho === 758 && !c.run('kindlePantallaMuestraApi_(S_, {})', { S_: ANA }).ok, '4 · Ajustes muestra cómo se ve un modo (solo el principal)');
  const L2 = c.run('kindlePantallaCrearApi_(S_, {})', { S_: J }).llave, bo = post(c, { llave: L2, op: 'boleto', modo: 'mosaico' });
  ok(bo.ok && /^[a-f0-9]{32}$/.test(bo.boleto) && !bo.png, '4 · camino B (TRMNL): el Hub deja la imagen bajo un boleto y no la manda con la llave');
  const rec = post(c, { op: 'recoger', boleto: bo.boleto }), otra = post(c, { op: 'recoger', boleto: bo.boleto });
  ok(rec.ok && leerPng(Buffer.from(rec.png, 'base64')).alto === 1024 && !otra.ok && post(c, { op: 'recoger', boleto: 'f'.repeat(32) }).estado === 404, '4 · el boleto entrega la imagen una sola vez; uno inventado no entrega nada');
  const c3 = caja({ ahora: SABADO }); for (let i = 0; i < 60; i++) post(c3, { llave: LLAVE_MALA });
  ok(post(c3, { llave: LLAVE_MALA }).estado === 429, '4 · más de 60 pedidos por minuto se frenan antes de revisar la llave');
}

/* 5 · La extensión KUAL */
{ const base = path.join(RAIZ, 'kindle', 'extension', 'pantalla-spacio');
  const archivos = []; const recorrer = d => fs.readdirSync(d).forEach(f => { const p = path.join(d, f); fs.statSync(p).isDirectory() ? recorrer(p) : archivos.push(p); }); recorrer(path.join(RAIZ, 'kindle'));
  const conLlave = archivos.filter(f => /kdl_[a-f0-9]{64}/.test(leer(f)));
  ok(!conLlave.length, '5 · kindle/ no tiene ninguna llave escrita' + (conLlave.length ? ': ' + conLlave[0] : ''));
  const conf = leer(path.join(base, 'config', 'pantalla.conf.ejemplo'));
  ok(/^LLAVE=$/m.test(conf) && /^PUENTE=https:\/\/[\w.-]+\.workers\.dev\/$/m.test(conf), '5 · el archivo de ejemplo trae LLAVE vacía (Juan la pega al instalar) y la dirección del Worker');
  ok(!archivos.some(f => /pantalla\.conf$/.test(f)), '5 · el archivo de configuración con la llave (pantalla.conf) no está en el repo');
  const gi = fs.existsSync(path.join(base, '.gitignore')) ? leer(path.join(base, '.gitignore')) : '';
  ok(/config\/pantalla\.conf/.test(gi) && /cache\//.test(gi), '5 · .gitignore deja fuera pantalla.conf y la caché');
  const sh = path.join(base, 'bin', 'pantalla.sh');
  let sintaxis = ''; try { cp.execFileSync('sh', ['-n', sh], { stdio: 'pipe' }); } catch (e) { sintaxis = String(e.stderr || e.message).trim(); }
  ok(!sintaxis, '5 · pantalla.sh es shell POSIX válido (sh -n)' + (sintaxis ? ': ' + sintaxis : ''));
  const s = leer(sh);
  ok(!/\bbash\b|\[\[|\bfunction\s|\$\(\(.*\*\*|<<<|\bdeclare\b|(?:^|[;\s])local\s/.test(s.replace(/^\s*#.*$/gm, '')), '5 · sin cosas de bash (el Kindle tiene el sh de busybox)');
  ok(/grep -Eq '\^kdl_\[a-f0-9\]\{64\}\$'/.test(s) && /89504e47/.test(s), '5 · revisa la llave antes de usarla y que lo que bajó sea un PNG antes de mostrarlo');
  ok(/eips -f -g/.test(s) && /rtcWakeup/.test(s) && /goingToScreenSaver/.test(s), '5 · muestra con eips, se despierta con el reloj interno y actúa al dormirse');
  const menu = JSON.parse(leer(path.join(base, 'menu.json'))), items = JSON.stringify(menu);
  ok(['Mosaico', 'Familia', 'Solo fecha', 'Portada del libro', 'Apagado'].every(n => items.indexOf('"' + n + '"') >= 0), '5 · el menú de KUAL tiene los cinco modos');
  ok(/<id>pantalla-spacio<\/id>/.test(leer(path.join(base, 'config.xml'))), '5 · config.xml de KUAL con su id');
  ok(fs.existsSync(path.join(base, 'README.md')) && /Cómo instalar/i.test(leer(path.join(base, 'README.md'))), '5 · README de instalación en español');
}

/* 6 · Tablero, Reposo y Arte (29-nov, diseño A) */
{ const J = { email: JUAN.email }, c = caja({ ahora: Date.UTC(2026, 10, 30, 8, 12) });   // lunes 09:12 en Madrid
  const L = c.run('kindlePantallaCrearApi_(S_, { nombre: "K" })', { S_: J }).llave;
  const wd = JSON.parse(c.run('JSON.stringify([kpClima_("Europe/Madrid"), kmMusica_(), kpCasaInicio_()])'));
  ok(wd[0].dia === 1 && wd[0].horas.length === 3 && wd[0].horas.every(x => x.length === 2 && x.every(Number.isFinite)), '6 · el clima trae si es de día y 3 horas (números)');
  const textoMalo = t => NUNCA.filter(([re]) => re.test(t)).map(([, q]) => q);
  ok(wd[1] && wd[1].suena && !textoMalo(JSON.stringify(wd[1])).length && /Clair de lune/.test(wd[1].titulo), '6 · Sonando: título, artista y dónde limpios (sin montos, correos ni teléfonos)');
  ok(JSON.stringify(wd[2]) === JSON.stringify({ total: 2, prendidos: 1, sabidos: 2 }), '6 · Casa en el Inicio: solo cuántos (2 cosas, 1 prendida; sin la música, sin etiquetas ni ids): ' + JSON.stringify(wd[2]));
  /* La vista pide tablero una vez sin cambiar el modo guardado */
  c.run('kindlePantallaModoApi_(S_, B_)', { S_: J, B_: { id: c.run('kindlePantallaListaApi_(S_)', { S_: J }).pantallas[0].id, modo: 'familia' } });
  const rv = post(c, { llave: L, vista: 'tablero', ancho: 758, alto: 1024, cargando: 1 }), pv = rv && rv.png && leerPng(Buffer.from(rv.png, 'base64'));
  ok(rv.ok && rv.vista === 'tablero' && pv && pv.ancho === 758 && pv.alto === 1024 && c.run('kindlePantallaListaApi_(S_)', { S_: J }).pantallas[0].modo === 'familia', '6 · la vista «tablero» trae el tablero (758 × 1024) y no cambia el modo guardado (Familia)');
  ok(post(c, { llave: L, vista: 'otra' }).vista === undefined && post(c, { llave: 'nada', vista: 'tablero' }).estado === 401, '6 · una vista que no existe no hace nada; sin llave no hay tablero');
  ok(rv.rotar && rv.rotar.tablero === 3 && rv.rotar.arte === 5, '6 · por omisión: tablero 3 min y arte 5 min');
  c.props.KINDLE_TABLERO_ROTAR = JSON.stringify({ tablero: 2, arte: 999 });
  const rr = post(c, { llave: L, vista: 'reposo' }); ok(rr.rotar.tablero === 2 && rr.rotar.arte === 5, '6 · KINDLE_TABLERO_ROTAR cambia los minutos (fuera de 1-120 vuelve al de siempre)');
  const rm = post(c, { llave: L, modo: 'tablero' });
  ok(rm.modo === 'mosaico' && rm.nombre === 'Tablero' && post(c, { llave: L, modo: 'reposo' }).modo === 'mosaico', '6 · Tablero y Reposo le llegan al Kindle viejo como «mosaico»');
  /* Lo dibujado: nunca nombres de huéspedes ni montos (los dobles traen Ana, Luis, Rosa, Flor, Brunelo, USD 350…) */
  /* Inicio C (Ronda 8, Juan 30-nov): SIEMPRE los mismos bloques, de día y de noche, entre semana y el fin de semana */
  const BLOQUES = ['VALENCIA', 'GUATEMALA', 'FAMILIA', 'PARA HOY', 'SONANDO', 'Casa', 'HOY EN SPACIO', 'LLEGADAS', 'SALIDAS', 'LIMPIEZAS'];
  const momentos = { 'lunes de día': [Date.UTC(2026, 10, 30, 8, 12), '2026-11-30'], 'sábado de noche': [Date.UTC(2026, 11, 5, 20, 30), '2026-12-05'] };
  for (const [n, [t, dia]] of Object.entries(momentos)) {
    const cc = caja({ ahora: t, dia }), tx = cc.run('kpDibujar_("tablero", 758, 1024, Date.now(), { bateria: 70 })').textos;
    const malos = []; tx.forEach(x => NUNCA.forEach(([re, q]) => { if (re.test(x)) malos.push(q + ' en «' + x + '»'); }));
    ok(!malos.length && !tx.some(x => /Ana|Luis|Rosa|Flor|Brunelo|Bocinas/.test(x)), `6 · Inicio C ${n}: sin nombres, montos, teléfonos ni correos` + (malos.length ? ': ' + malos[0] : ''));
    ok(tx.includes('70 %'), `6 · Inicio C ${n}: el respaldo de la batería (X-Kindle-Bateria) en la banda de la hora`);
    const faltan = BLOQUES.filter(e => !tx.includes(e));
    ok(!faltan.length && tx.includes('Inicio') && tx.includes('Prioridad de hoy: ') && !tx.includes('TU SEMANA') && !tx.includes('LO SIGUIENTE'), `6 · Inicio C ${n}: siempre la hora, Familia, Para hoy, Sonando, Casa y Hoy en Spacio` + (faltan.length ? ': falta ' + faltan.join(', ') : ''));
  }
  const ti = caja({ ahora: Date.UTC(2026, 10, 30, 8, 12), dia: '2026-11-30' }).run('kpDibujar_("tablero", 1024, 758, Date.now(), { horizontal: true })').textos;
  ok(ti.includes('Lunes 30 de noviembre · mañana') && ti.includes('9:30 a. m.') && !ti.includes('09:30') && ti.includes('Relevo') && ti.includes('Mamá toma la mañana') && ti.includes('AHORA') && ti.includes('Juego libre afuera') && ti.includes('1 cosa prendida') && ti.includes('Clair de lune') && ti.includes('Debussy'),
    '6 · Inicio C: la fecha de Madrid, AHORA y LUEGO (con su nota) de «Nuestro ritmo», Sonando limpio y «1 cosa prendida»');
  const vc = caja({ ahora: Date.UTC(2026, 10, 30, 8, 12), sinCal: true, sinClima: true, sinMusica: true, sinCasa: true });
  vc.epiSnapUtil_ = () => false; vc.kdlHola_ = () => { throw new Error('sin Hola'); };
  const vz = vc.run('kpDibujar_("tablero", 1024, 758, Date.now(), { horizontal: true })'), vacio = vz.textos, vids = vz.zonas.map(z => z[0]);
  ok(vacio.includes('Sin clima por ahora') && vacio.includes('Falta elegir el calendario «Nuestro ritmo».') && vacio.includes('Spotify no está conectado') && vacio.includes('Agrégalos en Ajustes → Casa') && vacio.includes('No pude leer Hola ni Epi ahora.'),
    '6 · Inicio C sin clima, calendario, Spotify, Casa ni Spacio: cada bloque dice qué falta en una línea');
  ok(['irciudades', 'irfamilia', 'irenfoque', 'irmusica', 'ircasa', 'irspacio'].every(x => vids.includes(x)) && !vids.includes('play') && !vids.includes('pausa') && !vids.includes('siguiente'), '6 · y cada bloque sigue llevando a su pantalla (sin Spotify, sin ⏯ ni ⏭)');
  const rp = caja({ ahora: SABADO }).run('kpDibujar_("reposo", 758, 1024, Date.now(), { bateria: 40 })').textos;
  ok(rp.includes('07:14') && rp.includes('12:14') && !rp.includes('00:14') && rp.some(x => /^Sábado$/.test(x)) && !rp.some(x => /SPACIO|llegada|Sonando/i.test(x)), '6 · Reposo: la hora de Madrid, Guatemala y la fecha; nada que cambie seguido');
  if (CAPTURAS) for (const m of ['tablero', 'reposo']) fs.writeFileSync(path.join(CAPTURAS, m + '_girado_758x1024.png'), Buffer.from(c.run('kpBase64_(kpPng_(kpDibujar_(M_, 758, 1024, Date.now(), {})))', { M_: m }), 'base64'));
  /* Arte (29-nov: las obras ya preparadas viven en el Hub; el museo le niega la obra al Kindle) */
  const asrc = sinComentarios(leer(path.join(DIR, 'kindlearte.js')));
  ok((asrc.match(/uf_\(/g) || []).length === 1 && !/ufAll_\(/.test(asrc) && (asrc.match(/https:\/\/[\w.-]+/g) || []).every(u => /^https:\/\/(hub\.spacioam\.com|api\.artic\.edu|www\.artic\.edu)$/.test(u)), '6 · kindlearte.js solo lee la lista de obras del Hub');
  ok(!['SpreadsheetApp', 'GmailApp', 'DriveApp', 'CalendarApp', 'kdlHola_', 'hosp_'].some(x => asrc.indexOf(x) >= 0), '6 · Arte no lee nada de Spacio ni de Juan');
  const ca = caja({ ahora: SABADO });
  const cat = JSON.parse(ca.run('JSON.stringify(kaCatalogoListo_())'));
  const HUBPNG = /^https:\/\/hub\.spacioam\.com\/arte\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.png$/;
  ok(cat.length === 12 && new Set(cat.map(o => o[0])).size === cat.length, '6 · catálogo: solo obras con image_id válido, sin repetir (' + cat.length + ' obras)');
  const vistas = []; for (let i = 0; i < cat.length; i++) vistas.push(JSON.parse(ca.run('JSON.stringify(kaSiguiente_())')));
  ok(vistas.every(v => HUBPNG.test(v.url)), '6 · cada obra sale como PNG ya preparado del Hub');
  ok(new Set(vistas.map(v => v.image_id)).size === cat.length, '6 · la rotación no repite ninguna obra hasta agotar el catálogo');
  const ult = vistas[vistas.length - 1].image_id, sig = JSON.parse(ca.run('JSON.stringify(kaSiguiente_())'));
  ok(sig.image_id !== ult, '6 · al volver a barajar, la primera no es la última que se vio');
  ok(ca.pedidosArte === 1 && (ca.run('kaCatalogoListo_()'), ca.pedidosArte === 1), '6 · el catálogo se arma una vez (luego sale de las Propiedades)');
  const sinM = caja({ ahora: SABADO, sinMuseo: true }); ok(sinM.run('kaSiguiente_()') === null && (sinM.run('kaSiguiente_()'), sinM.pedidosArte === 1), '6 · si la lista no responde: no hay obra y no se reintenta en cada pedido');
  ok(!ca.run('kaUrlImagen_("../../x")') && !ca.run('kaUrlImagen_("")'), '6 · un image_id raro no arma URL');
  const La = ca.run('kindlePantallaCrearApi_(S_, {})', { S_: J }).llave, ra = post(ca, { llave: La, op: 'arte', ancho: 758, alto: 1024 }), pa = ra && ra.png && leerPng(Buffer.from(ra.png, 'base64'));
  ok(ra.ok && HUBPNG.test(ra.arte.url) && pa && pa.ancho === 758 && pa.alto === 1024, '6 · op «arte»: la obra y su pie del tamaño exacto');
  ok(post(ca, { op: 'arte' }).estado === 401, '6 · op «arte» sin llave no da nada');
  ok(post(sinM, { llave: sinM.run('kindlePantallaCrearApi_(S_, {})', { S_: J }).llave, op: 'arte' }).arte === null, '6 · sin catálogo: arte vacío (el Worker da 204)');
  const pie = ca.run('ktPieArte_(1024, 758, { titulo: "Bajo la ola", artista: "Katsushika Hokusai", fecha: "1830" })').textos;
  ok(pie.some(t => /Bajo la ola · Katsushika Hokusai · 1830/.test(t)) && pie.some(t => /dominio público/.test(t)), '6 · el pie dice título · artista · año y que es de dominio público');
  if (CAPTURAS) fs.writeFileSync(path.join(CAPTURAS, 'arte_pie_758x1024.png'), Buffer.from(ra.png, 'base64'));
  /* Worker */
  const w = sinComentarios(leer(path.join(RAIZ, 'kindle', 'worker', 'pantalla-puente.js')));
  ok(/url\.pathname === '\/arte'/.test(w) && /op: 'arte'/.test(w) && /IIIF_OK\.test/.test(w) && /X-Arte-Url/.test(w), '6 · Worker: /arte pasa la llave al Hub y solo devuelve direcciones IIIF del museo');
  ok(/vista: VISTAS_OK\.test\(vista\)/.test(w) && /const VISTAS_OK = \/\^\(tablero\|reposo\|spacio\|casa\|musica\|lectura\|familia\|ciudades\|configurar\|menu\)\$\/;/.test(w), '6 · Worker: X-Kindle-Vista solo acepta la lista cerrada (tablero, reposo, las pantallas del menú, configurar y la tira del menú)');
  /* El Kindle */
  const base = path.join(RAIZ, 'kindle', 'extension'), tsh = path.join(base, 'pantalla-spacio', 'bin', 'tablero.sh'), t = leer(tsh);
  let sx = ''; try { cp.execFileSync('sh', ['-n', tsh], { stdio: 'pipe' }); } catch (e) { sx = String(e.stderr || e.message).trim(); }
  ok(!sx, '6 · tablero.sh es shell POSIX válido (sh -n)' + (sx ? ': ' + sx : ''));
  const tc = t.replace(/^\s*#.*$/gm, '');
  ok(!/\bbash\b|\[\[|\bfunction\s|<<<|\bdeclare\b|(?:^|[;\s])local\s/.test(tc), '6 · tablero.sh sin cosas de bash');
  const conLl = t.split('\n').filter(l => /\$\{?LLAVE/.test(l) && !/^\s*#/.test(l)), malas = conLl.filter(l => !/-H "X-Kindle-Llave: \$LLAVE"/.test(l) && !/^\s*(LLAVE=|.*grep -Eq)/.test(l.trim()));
  ok(!malas.length && !/\?[^"' ]*llave=/.test(t), '6 · tablero.sh manda la llave solo con -H' + (malas.length ? ': ' + malas[0].trim() : ''));
  const museo = t.split('\n').filter(l => /(curl|traer) /.test(l) && /\$(URL|RESPALDO)/.test(l));   // traer = curl con --cacert (decisión 008)
  ok(museo.length >= 2 && museo.every(l => !/-H|LLAVE|\$@/.test(l)), '6 · al museo la obra se pide sin la llave ni encabezados nuestros');
  ok(/preventScreenSaver 1/.test(tc) && /preventScreenSaver 0/.test(tc) && /enchufado\(\) \{\n\testado_powerd \| grep -q "Charging: Yes" && return 0\n/.test(t) && /trap /.test(tc), '6 · no se duerme solo mientras carga y lo devuelve al desconectar (o al apagarlo)');
  ok(/https:\/\/www\.artic\.edu\/iiif\/2\/\*\)/.test(t) && /es_jpg/.test(t) && /es_png/.test(t), '6 · revisa que la obra venga del museo y sea JPG, y que el tablero sea PNG');
  const psh = leer(path.join(base, 'pantalla-spacio', 'bin', 'pantalla.sh'));
  ok(/tablero_manda\(\) \{ \[ -f "\$CACHE\/tablero\.activo" \] && kill -0 [^\n]* && enchufado; \}/.test(psh) && /tablero_manda && return 0/.test(psh), '6 · pantalla.sh no pinta encima del tablero, y solo mientras carga');
  /* El cargador (Juan, 2-dic-2026: con el cable puesto y la batería llena powerd dice «Charging: No» y se dormía): una sola
     función enchufado(), igual en los dos scripts, pregunta por él; se corre con powerd y /sys/class/power_supply de mentira. */
  { const fun = x => (/\n(# El cargador puesto[\s\S]*?\nenchufado\(\) \{[\s\S]*?\n\})\n/.exec(x) || [])[1];
    const sueltos = [['tablero.sh', t], ['pantalla.sh', psh]].filter(([, x]) => /\bcargando\(\)|\bcargando\b *(&&|\|\||;)|if cargando/.test(x.replace(/^\s*#.*$/gm, '')) || (x.replace(fun(x) || '', '').match(/Charging: Yes|power_supply\/\*|FUENTES"\/\*/g) || []).length).map(([n]) => n);
    ok(fun(t) && fun(t) === fun(psh) && !sueltos.length, '6 · tablero.sh y pantalla.sh: solo enchufado() (la misma en los dos) pregunta por el cargador; nada de cargando()' + (sueltos.length ? ': ' + sueltos.join(', ') : ''));
    const tmpE = fs.mkdtempSync(path.join(os.tmpdir(), 'enchufado-')), binE = path.join(tmpE, 'bin'), FU = path.join(tmpE, 'ps');
    fs.mkdirSync(binE); fs.mkdirSync(FU);
    const powerd = txt => fs.writeFileSync(path.join(binE, 'lipc-get-prop'), '#!/bin/sh\ncase "$*" in *status*) echo "' + txt + '" ;; esac\n', { mode: 0o755 });
    const fuente = (n, o) => { fs.mkdirSync(path.join(FU, n), { recursive: true }); for (const k in o) fs.writeFileSync(path.join(FU, n, k), o[k] + '\n'); };
    const corre = () => { try { cp.execFileSync('sh', ['-c', 'estado_powerd() { lipc-get-prop com.lab126.powerd status 2>/dev/null; }\n' + fun(t) + '\nenchufado'], { env: Object.assign({}, process.env, { PATH: binE + ':' + process.env.PATH, FUENTES: FU }), stdio: 'pipe' }); return 'sí'; } catch (e) { return 'no'; } };
    const casos = [];
    powerd('Charging: Yes'); casos.push(corre());                                                    // cargando
    powerd('Charging: No'); casos.push(corre());                                                     // sin nada del núcleo: con batería
    fuente('bat', { type: 'Battery', status: 'Full' }); casos.push(corre());                         // lleno con el cable
    fuente('bat', { status: 'Not charging' }); casos.push(corre());                                  // cable puesto, sin cargar
    fuente('bat', { status: 'Discharging' }); fuente('usb', { type: 'USB', online: '0' }); casos.push(corre());   // desenchufado
    fuente('usb', { online: '1' }); casos.push(corre());                                             // un cargador USB online
    fs.rmSync(tmpE, { recursive: true, force: true });
    ok(casos.join() === 'sí,no,sí,sí,no,sí', '6 · enchufado(): cargando sí; con batería no; lleno («Full») o «Not charging» con el cable sí; «Discharging» sin cargador no; un cargador USB online sí (' + casos.join(' · ') + ')'); }
  /* La versión OTA instalada viaja al Worker en X-Kindle-Version (Juan, 2-dic-2026: cada cambio llega a sus dos Kindle) */
  { const vt = (/\nversion_tablero\(\) \{[^\n]*\}/.exec(t) || [''])[0], vp = (/\nversion_tablero\(\) \{[^\n]*\}/.exec(psh) || [''])[0];
    const tmpV = fs.mkdtempSync(path.join(os.tmpdir(), 'version-')), pl = path.join(tmpV, 'koreader', 'plugins', 'tablero.koplugin');
    fs.mkdirSync(pl, { recursive: true });
    const lee = () => cp.execFileSync('sh', ['-c', vt + '\nversion_tablero'], { env: Object.assign({}, process.env, { RAIZ: tmpV }), encoding: 'utf8' }).trim();
    const sinNada = lee(); fs.writeFileSync(path.join(pl, 'tablero_version.lua'), 'return { version = 23, huella = "ab12" }\n'); const con = lee();
    fs.rmSync(tmpV, { recursive: true, force: true });
    const linea = /\tVER=\$\(version_tablero\); \[ -n "\$VER" \] && set -- "\$@" -H "X-Kindle-Version: \$VER"\n/;
    ok(vt && vt === vp && sinNada === '' && con === '23' && linea.test(t) && linea.test(psh), '6 · tablero.sh y pantalla.sh mandan X-Kindle-Version con la versión OTA instalada (solo dígitos; sin versión, no va) (' + [sinNada || '«»', con].join(' · ') + ')'); }
  let arm = 0; try { cp.execFileSync(process.execPath, [path.join(base, 'armar-instalador.js'), '--revisar'], { stdio: 'pipe' }); } catch (e) { arm = 1; }
  ok(!arm, '6 · kindle/extension/instalar-tablero.sh está al día (si no: node kindle/extension/armar-instalador.js)');
  let si = ''; try { cp.execFileSync('sh', ['-n', path.join(base, 'instalar-tablero.sh')], { stdio: 'pipe' }); } catch (e) { si = String(e.stderr || e.message).trim(); }
  const ins = leer(path.join(base, 'instalar-tablero.sh'));
  ok(!si && /^# Name: /m.test(ins) && !/kdl_[a-f0-9]{64}/.test(ins), '6 · instalar-tablero.sh es un libro (# Name:), shell válido y sin llaves');
  const menu = JSON.stringify(JSON.parse(leer(path.join(base, 'pantalla-spacio', 'menu.json'))));
  ok(/"Tablero al cargar"/.test(menu) && /bin\/tablero\.sh/.test(menu), '6 · KUAL tiene «Tablero al cargar»');
}

/* 7 · Sin girar para KOReader (29-nov, Ronda 3: el complemento tablero.koplugin gira la pantalla él mismo) */
{ const J = { email: JUAN.email }, c = caja({ ahora: Date.UTC(2026, 10, 30, 8, 12) });
  const L = c.run('kindlePantallaCrearApi_(S_, { nombre: "K" })', { S_: J }).llave;
  const rh = post(c, { llave: L, vista: 'tablero', ancho: 758, alto: 1024, cargando: 1, girar: '0' }), ph = rh && rh.png && leerPng(Buffer.from(rh.png, 'base64'));
  ok(rh.ok && rh.horizontal === true && ph && ph.ancho === 1024 && ph.alto === 758 && rh.ancho === 1024 && rh.alto === 758, '7 · girar=0: el tablero sale horizontal (1024 × 758) aunque el Kindle mande su tamaño de pie');
  const rg = post(c, { llave: L, vista: 'tablero', ancho: 758, alto: 1024, cargando: 1 }), pg = leerPng(Buffer.from(rg.png, 'base64'));
  ok(rg.horizontal === false && !rg.zonas && pg.ancho === 758 && pg.alto === 1024, '7 · sin girar=0 todo igual que antes (de pie, sin zonas): la extensión KUAL no cambia');
  let iguales = 0, total = 0;
  for (let y = 0; y < 758; y += 37) for (let x = 0; x < 1024; x += 41) { total++; if (ph.px[y * 1024 + x] === pg.px[x * 758 + (757 - y)]) iguales++; }
  ok(iguales === total, `7 · la horizontal es la misma imagen que la girada, sin girar (${iguales}/${total} puntos; kpGirar_: lo de la derecha queda abajo)`);
  const todas = String(rh.zonas || '').split(';').map(t => { const m = /^([a-z][a-z0-9]*):(\d+),(\d+),(\d+),(\d+)$/.exec(t); return m && { id: m[1], x: +m[2], y: +m[3], w: +m[4], h: +m[5] }; });
  const zs = todas.slice(0, 10), ids = zs.map(z => z && z.id).join(',');
  ok(zonasPasan(rh.zonas) && ids === 'inicio,libros,spacio,casa,musica,lectura,familia,enfoque,ciudades,ajustes', '7 · zonas del menú: Inicio, Libros, Spacio, Casa, Música, Lectura, Familia, Enfoque, Ciudades y Ajustes al final (' + ids + ')');
  ok(zs.every((z, i) => z.x === 0 && z.w === 96 && (i === 0 ? z.y === 0 : z.y === zs[i - 1].y + zs[i - 1].h)) && zs[zs.length - 1].y + zs[zs.length - 1].h === 758, '7 · las zonas cubren el menú de arriba abajo, sin huecos ni encimarse');
  /* Inicio C (Ronda 8): todo se toca, nada de menos de 90 px, y los botones de Sonando antes que su bloque */
  const ini = todas.slice(10), iids = ini.map(z => z.id);
  ok(['irciudades', 'irfamilia', 'irenfoque', 'cosa', 'pausa', 'siguiente', 'irmusica', 'ircasa', 'irspacio'].every(x => iids.includes(x)) && iids.filter(x => x === 'irciudades').length === 3,
    '7 · Inicio C: Madrid, Guatemala y el clima → Ciudades; Familia; Para hoy y su una cosa → Enfoque; ⏯ ⏭ y Sonando → Música; Casa; Spacio (' + iids.join(',') + ')');
  const chicas = ini.filter(z => z.id !== 'estado' && (z.w < 90 || z.h < 90));
  ok(!chicas.length, '7 · Inicio C: todas las zonas que se tocan miden 90 px o más («estado» solo se pinta)' + (chicas.length ? ': ' + chicas.map(z => z.id + ' ' + z.w + '×' + z.h).join(', ') : ''));
  ok(iids.indexOf('pausa') < iids.indexOf('irmusica') && iids.indexOf('siguiente') < iids.indexOf('irmusica') && iids.indexOf('cosa') < iids.indexOf('irenfoque'), '7 · Inicio C: ⏯ y ⏭ van antes que el bloque Sonando (el Kindle se queda con la primera zona que contiene el toque)');
  const enZona = (x, y) => todas.find(z => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h);
  let muertos = [];
  for (let y = 2; y < 758; y += 6) for (let x = 98; x < 1024; x += 6) if (ph.px[y * 1024 + x] !== 221 && !enZona(x, y)) muertos.push(x + ',' + y);
  ok(!muertos.length, '7 · Inicio C: ninguna zona muerta (todo lo dibujado a la derecha del menú cae en una zona)' + (muertos.length ? ': ' + muertos.length + ' puntos, p. ej. ' + muertos.slice(0, 3).join(' ') : ''));
  const zt = (x, y) => (enZona(x, y) || {}).id;
  /* Batería y wifi (Ronda 8, Juan 30-nov): «wifi» se toca y va antes que Ciudades; «estado» solo se pinta (el Kindle encima) */
  const ze = ini.find(z => z.id === 'estado'), zw = ini.find(z => z.id === 'wifi');
  ok(zw && ze && iids.indexOf('wifi') < iids.indexOf('irciudades') && iids.indexOf('estado') > iids.lastIndexOf('irciudades') && zt(990, 40) === 'wifi' && zt(ze.x + 4, ze.y + 4) === 'irciudades'
    && ze.x >= 820 && ze.x + ze.w <= 1008 && ze.y >= 14 && ze.y + ze.h <= 66 && zw.x + zw.w <= 1024 && zw.y + zw.h <= 96,
    '7 · Inicio C: la batería y el wifi arriba a la derecha de la banda (zona «estado», después de Ciudades) y el wifi se toca (zona «wifi», antes de Ciudades)' + (ze ? ' estado ' + [ze.x, ze.y, ze.w, ze.h] : '') + (zw ? ' wifi ' + [zw.x, zw.y, zw.w, zw.h] : ''));
  ok(zt(300, 120) === 'irciudades' && zt(780, 90) === 'irciudades' && zt(900, 180) === 'irciudades' && zt(300, 330) === 'irfamilia' && zt(800, 330) === 'irenfoque' && zt(800, 470) === 'cosa'
    && zt(200, 600) === 'irmusica' && zt(463, 681) === 'pausa' && zt(579, 681) === 'siguiente' && zt(800, 560) === 'ircasa' && zt(800, 700) === 'irspacio',
    '7 · Inicio C: cada bloque del dibujo cae en su zona (el reloj de Madrid lleva a Ciudades)');
  /* Lo dibujado coincide con las zonas: Inicio va marcado (claro) y Libros no (oscuro), en el borde de su zona. */
  const gris = (x, y) => ph.px[y * 1024 + x];
  ok(gris(12, zs[0].y + Math.round(zs[0].h / 2)) > 200 && gris(12, zs[1].y + Math.round(zs[1].h / 2)) < 60 && gris(zs[0].w + 4, 10) > 150, '7 · el dibujo cae en las zonas: Inicio marcado, Libros en el menú oscuro, y a la derecha del menú ya es el tablero');
  const tx = c.run('kpDibujar_("tablero", 1024, 758, Date.now(), { horizontal: true })').textos;
  ok(tx.includes('Libros') && tx.includes('Inicio') && tx.includes('Lectura'), '7 · «Libros» está en el menú del tablero (junto a Lectura, que es otra cosa)');
  const z2 = String(c.run('ktZonasMenu_(1448, 1072)'));
  ok(/^inicio:0,0,136,107;libros:0,107,136,107;/.test(z2) && /ciudades:0,858,136,107;ajustes:0,965,136,107$/.test(z2), '7 · en otro tamaño (1448 × 1072) las zonas se escalan con el dibujo (' + z2.slice(0, 36) + '…)');
  const rr = post(c, { llave: L, vista: 'reposo', ancho: 758, alto: 1024, girar: '0' }), pr = leerPng(Buffer.from(rr.png, 'base64'));
  ok(rr.horizontal === true && pr.ancho === 1024 && !rr.zonas, '7 · reposo sin girar: horizontal y sin zonas');
  const rm = post(c, { llave: L, modo: 'mosaico', girar: '0' }), pm = leerPng(Buffer.from(rm.png, 'base64'));
  ok(rm.horizontal === false && pm.ancho === 758 && pm.alto === 1024, '7 · el Mosaico (de pie) no se acuesta aunque pidan girar=0');
  const malos = []; tx.forEach(x => NUNCA.forEach(([re, q]) => { if (re.test(x)) malos.push(q + ' en «' + x + '»'); }));
  ok(!malos.length, '7 · horizontal: nada de montos, teléfonos, correos ni huéspedes' + (malos.length ? ': ' + malos[0] : ''));
  if (CAPTURAS) fs.writeFileSync(path.join(CAPTURAS, 'tablero_horizontal_1024x758.png'), Buffer.from(rh.png, 'base64'));
  /* Worker */
  const w = sinComentarios(leer(path.join(RAIZ, 'kindle', 'worker', 'pantalla-puente.js')));
  ok(/request\.headers\.get\('X-Kindle-Horizontal'\) === '1'/.test(w) && /girar: horizontal \? '0' : '1'/.test(w), '7 · Worker: X-Kindle-Horizontal: 1 → girar=0 al Hub');
  ok(/'X-Horizontal': j\.horizontal \? '1' : '0'/.test(w) && /const zonas = j\.horizontal \? zonasLimpias\(j\.zonas\) : ''/.test(w) && /if \(zonas\) extra\['X-Tablero-Zonas'\] = zonas/.test(w) && String(ZONA_OK) !== '/^$/', '7 · Worker: devuelve X-Horizontal y X-Tablero-Zonas zona por zona (una rara se queda fuera, las demás pasan)');
}

/* 8 · Libros del Kindle: listas y filas sugeridas (kindlelibros.js, 29-nov, Ronda 3 «B + C») */
{ const J = { email: JUAN.email }, c = caja({ ahora: SABADO });
  const L = c.run('kindlePantallaCrearApi_(S_, {})', { S_: J }).llave;
  const LIB = [['a1b2c3d4e5', 'Zorba el griego', 'Nikos Kazantzakis'], ['b1b2c3d4e5', 'Meditaciones', 'Marco Aurelio'], ['c1b2c3d4e5', 'Cosmos', 'Carl Sagan'],
    ['d1b2c3d4e5', 'Dune', 'Frank Herbert'], ['e1b2c3d4e5', 'Cien años de soledad', 'Gabriel García Márquez'], ['f1b2c3d4e5', 'Ensayos', 'Montaigne']];
  const entrada = LIB.map(([id, t, a]) => ({ id, t, a, ruta: '/mnt/us/documents/' + t + '.epub', avance: 0.42, correo: 'ana@prueba.test' }))
    .concat([{ id: 'MAL id', t: 'Malo', a: '' }, { id: 'a1b2c3d4e5', t: 'Repetido', a: '' }, { id: 'g1b2c3d4e5', t: '', a: 'Sin título' }, { id: 'h1b2c3d4e5', t: 'Ver https://x.prueba.test/y\nya', a: 'x@prueba.test' }]);
  const ids = LIB.map(x => x[0]);
  c.respuestaIA = 'Claro: ' + JSON.stringify({
    listas: [{ nombre: 'Filosofía', ids: ['b1b2c3d4e5', 'f1b2c3d4e5', 'zzzzzzzzzz'] }, { nombre: 'filosofía', ids: ids.slice(0, 3) }, { nombre: 'Una sola', ids: ['c1b2c3d4e5'] },
      { nombre: 'Novela', ids: ['a1b2c3d4e5', 'e1b2c3d4e5', 'a1b2c3d4e5'] }, { nombre: 'Un nombre demasiado largo para una lista de verdad', ids: ids }],
    filas: [{ titulo: 'Para leer cuando los peques duermen', ids: ['e1b2c3d4e5', 'a1b2c3d4e5', 'd1b2c3d4e5'] }, { titulo: 'Inventada', ids: ['nope000000', 'nope111111'] }],
    coleccion: { titulo: 'Lee tus libros favoritos', descripcion: 'Historias que se quedan contigo.', ids: ['a1b2c3d4e5', 'e1b2c3d4e5', 'zzzzzzzzzz'] } }) + ' fin';
  const pedir = (o) => post(c, Object.assign({ llave: L, op: 'libros', libros: JSON.stringify({ libros: entrada }) }, o || {}));
  const r1 = pedir();
  const user = (c.llamadasIA[0] || {}).user || '';
  ok(r1.ok && r1.ia === true && c.llamadasIA.length === 1 && /^[a-f0-9]{40}$/.test(r1.huella), '8 · una sola llamada al modelo barato, con la huella de la lista');
  ok(!/\/mnt|\.epub|0\.42|avance|ruta|@|https?:/.test(user) && user.split('\n').slice(1).every(l => /^[a-z0-9]{6,16} · [^·]+ · [^·]+$/.test(l)) && user.indexOf(L) < 0, '8 · al modelo solo van id · título · autor (sin rutas, avance, correos, enlaces ni la llave)');
  ok(user.split('\n').length === 1 + 7 && user.indexOf('Repetido') < 0 && user.indexOf('MAL') < 0 && user.indexOf('Sin título') < 0, '8 · ids malos, repetidos o sin título no se mandan');
  const sys = JSON.parse((c.llamadasIA[0] || {}).system || '{}');
  ok(['rol', 'tarea', 'contexto', 'pasos', 'restricciones', 'formato_de_respuesta'].every(k => k in sys), '8 · el prompt va en JSON (rol, tarea, contexto, pasos, restricciones, formato_de_respuesta)');
  ok(JSON.stringify(r1.listas) === JSON.stringify([{ nombre: 'Filosofía', ids: ['b1b2c3d4e5', 'f1b2c3d4e5'] }, { nombre: 'Novela', ids: ['a1b2c3d4e5', 'e1b2c3d4e5'] }]), '8 · listas validadas: solo ids que llegaron, sin repetir nombres, con 2 libros o más y nombres cortos');
  ok(r1.filas.length === 1 && r1.filas[0].titulo === 'Para leer cuando los peques duermen' && r1.coleccion.ids.join() === 'a1b2c3d4e5,e1b2c3d4e5' && r1.coleccion.titulo === 'Lee tus libros favoritos', '8 · filas y colección solo con ids que existen');
  const r2 = pedir();
  ok(r2.cache === true && c.llamadasIA.length === 1 && JSON.stringify(r2.listas) === JSON.stringify(r1.listas), '8 · la misma biblioteca sale de la caché del Hub (no vuelve a gastar)');
  const r3 = post(c, { llave: L, op: 'libros', libros: JSON.stringify({ libros: entrada.slice(1) }) });
  ok(r3.huella !== r1.huella && c.llamadasIA.length === 2, '8 · si cambian los libros, la huella cambia y se vuelve a clasificar');
  const r4 = pedir({ forzar: '1' }), r5 = pedir({ forzar: '1' });
  ok(r4.cache === false && r5.cache === true && c.llamadasIA.length === 3, '8 · «Reclasificar» salta la caché, una vez cada 10 min');
  ok(post(c, { op: 'libros', libros: JSON.stringify({ libros: entrada }) }).estado === 401 && post(c, { llave: L, op: 'libros', libros: 'no es json' }).estado === 400, '8 · sin llave no hay nada; sin libros válidos, 400');
  const c2 = caja({ ahora: SABADO }), L2 = c2.run('kindlePantallaCrearApi_(S_, {})', { S_: J }).llave;
  c2.respuestaIA = 'no sé';
  const f1 = post(c2, { llave: L2, op: 'libros', libros: JSON.stringify(entrada) }), f2 = post(c2, { llave: L2, op: 'libros', libros: JSON.stringify(entrada) });
  ok(f1.ok && f1.ia === false && !f1.listas.length && f1.coleccion.titulo === 'Tu biblioteca' && f1.coleccion.ids.length === 4 && c2.llamadasIA.length === 2 && !f2.cache, '8 · sin respuesta útil del modelo: «Tu biblioteca» sin listas, y no se guarda (se reintenta)');
  const muchos = Array.from({ length: 500 }, (_, i) => ({ id: 'x' + String(i).padStart(7, '0'), t: 'Libro ' + i, a: 'Autor' }));
  c2.respuestaIA = '{}'; post(c2, { llave: L2, op: 'libros', libros: JSON.stringify({ libros: muchos }) });
  ok(c2.llamadasIA[2].user.split('\n').length === 401, '8 · como mucho 400 libros por pedido');
  const w = sinComentarios(leer(path.join(RAIZ, 'kindle', 'worker', 'pantalla-puente.js')));
  ok(/url\.pathname === '\/libros\/clasificar'/.test(w) && /request\.method !== 'POST'/.test(w) && /cuerpo\.length > 60000/.test(w) && /op: 'libros', llave, libros: cuerpo/.test(w), '8 · Worker: POST /libros/clasificar con la llave del encabezado y hasta 60 KB');
}

/* 9 · Las pantallas del menú (kindlemenu.js, kindleacciones.js; Ronda 5) */
{ const J = { email: JUAN.email };
  const post = (cc, x) => { Object.keys(cc.cache).filter(k => /^kp_min_/.test(k)).forEach(k => { delete cc.cache[k]; }); return postHub(cc, x); };   // sin el tope de 60 por minuto
  const LUNES = Date.UTC(2026, 10, 30, 18, 40);   // lunes 30-nov, 19:40 en Madrid, 12:40 en Guatemala
  const c = caja({ ahora: LUNES, dia: '2026-11-30' }), L = c.run('kindlePantallaCrearApi_(S_, { nombre: "K" })', { S_: J }).llave;
  c.lecturaKindle_ = () => 'juan@kindle.com';
  c.lecturaCfg_ = () => ({ temas: [{ nombre: 'Renta corta y hospitalidad' }, { nombre: 'IA y asistentes' }, { nombre: 'Crianza estoica' }] });
  c.props.LECTURA_ULTIMA = JSON.stringify({ estado: 'lista', ts: '2026-11-28T06:00:00Z', piezas: 7 });
  /* La Lectura guardada (Ronda 7), con datos de mentira de fuentes públicas: un tema largo (varias páginas), uno corto y uno vacío. */
  const RESUMEN = 'Las ciudades europeas siguen apretando las reglas de la renta corta: registro único, límites de noches y multas más altas. El artículo compara Madrid, Barcelona, Lisboa y Ámsterdam, explica qué cambia para un operador pequeño y qué conviene revisar antes del verano. También cuenta cómo responden las plataformas y qué datos piden ahora a cada anfitrión.';
  /* Ronda 8 · Revista: con foto horizontal (A), vertical (B), cuadrada (B) y sin foto; cada resumen termina en FIN<n>. */
  const FOTOS = [[1600, 900], [900, 1300], [0, 0], [1200, 1200], [1400, 800]];
  c.LECTURA_DOC = { v: 2, n: 48, version: '20261128060000', ts: Date.UTC(2026, 10, 28, 6), corta: '28-nov-2026', fecha: '28 de noviembre de 2026', desde: '22 de noviembre de 2026', temas: [
    { nombre: 'Renta corta y hospitalidad', piezas: [0, 1, 2, 3, 4].map(i => Object.assign({ titulo: ['Europa aprieta las reglas de la renta corta', 'Precios de diciembre: lo que dicen los datos', 'Cómo responder reseñas sin pelear', 'Limpieza: el costo que más crece', 'Lo que viene en 2027 para los anfitriones'][i], fuente: ['Skift', 'AirDNA', 'Rental Scale-Up', 'PhocusWire', 'Hosteltur'][i], fecha: Date.UTC(2026, 10, 23 + i, 12),
      bajada: i % 2 ? '' : 'Lo que cambia para un operador pequeño, en una frase.', resumen: RESUMEN + (i % 2 ? ' ' + RESUMEN : '') + ' FIN' + i, enlace: 'https://ejemplo.test/' + i, completo: i === 2 ? 0 : 9000 }, FOTOS[i][0] ? { foto: 'https://fotos.ejemplo.test/' + i + '.jpg', fw: FOTOS[i][0], fh: FOTOS[i][1] } : {})) },
    { nombre: 'IA y asistentes para negocios', piezas: [{ titulo: 'Agentes que sí sirven en un negocio pequeño', fuente: 'Simon Willison', fecha: Date.UTC(2026, 10, 26), resumen: 'Tres ejemplos concretos de agentes que ahorran tiempo, con lo que cuestan y dónde fallan.' }, { titulo: 'Modelos baratos para tareas diarias', fuente: 'Latent Space', fecha: Date.UTC(2026, 10, 27), resumen: 'Una comparación simple de qué modelo usar para resumir, clasificar y escribir.' }] },
    { nombre: 'Crianza y estoicismo', piezas: [] }] };
  c.lecturaDoc_ = () => c.LECTURA_DOC;
  /* El texto completo (30-nov-2026): 28 párrafos con su marca P01…P28, en inglés como llega de la fuente y con HTML escapado de más. */
  const COMPLETO = Array.from({ length: 28 }, (_, k) => 'P' + String(k + 1).padStart(2, '0') + ' The new local models run well on a laptop, and the article explains what works, what it costs each month and which ideas could help a small rental business with its assistant. ' + (k % 3 ? 'It also compares two open models side by side.' : '')).join('\n\n') + '\n\n&lt;p&gt;Last &amp;amp; final words.&lt;/p&gt;';
  c.lecturaTextoDe_ = (d, t, p) => (Number(t) === 0 && Number(p) !== 2 ? COMPLETO : '');
  c.props.SPOTIFY_ULTIMO_NOMBRE = 'Bocina de la sala';
  const ESPERA = { spacio: ['LLEGADAS', 'SALIDAS', 'LIMPIEZAS', 'Brunelo 304', 'Flor'], casa: ['Sala', 'Cuarto', 'Luz sala', 'Prendida', 'Brillo', '60 %', '? sin confirmar', 'Cuarto', 'MÚSICA'], musica: ['SONANDO', 'Clair de lune', 'Debussy'],
    lectura: ['LECTURA', 'Abrir en KOReader', 'Mis temas', 'EN ESTE NÚMERO', 'Renta corta y', '5 piezas', 'nada nuevo esta semana', 'Archivos', 'EDICIONES ANTERIORES'], familia: ['Nuestro ritmo', 'AHORA', 'LUEGO', 'EL RESTO DEL DÍA'], ciudades: ['GUATEMALA', 'VALENCIA', 'amanece 8:12 a. m.', 'anochece 5:52 p. m.', 'SU DÍA'] };
  const EXTRA = { casa: ['p0', 'p1', 'vista', 'actualizar', 'd2m', 'd2s', 'd2r', 'd0m', 'd0s', 'd0a'], musica: ['anterior', 'pausa', 'siguiente'], lectura: ['abrir', 'mt', 't0', 't1', 'a0'] };
  for (const v of Object.keys(ESPERA)) {
    const r = post(c, { llave: L, vista: v, ancho: 758, alto: 1024, girar: '0', cargando: 1 }), pg = r.png && leerPng(Buffer.from(r.png, 'base64'));
    const ids = String(r.zonas || '').split(';').map(z => z.split(':')[0]);
    ok(r.ok && r.horizontal && pg && pg.ancho === 1024 && pg.alto === 758 && zonasPasan(r.zonas) && ids.slice(0, 10).join() === 'inicio,libros,spacio,casa,musica,lectura,familia,enfoque,ciudades,ajustes' && (EXTRA[v] || []).every(x => ids.includes(x)) && ids.length === 10 + (EXTRA[v] || []).length + (v === 'lectura' ? 2 : 0),   // Lectura: más la nota destacada (t<n>k<m>) y el hueco del aviso «guardada» (Ronda 9)
      `9 · ${v}: horizontal 1024 × 758, con el menú y sus zonas (${ids.slice(10).join(', ') || 'sin botones'})`);
    const tx = c.run('kpDibujar_(V_, 1024, 758, Date.now(), { horizontal: true })', { V_: v }).textos, falta = ESPERA[v].filter(e => !tx.some(t => t.indexOf(e) >= 0));
    ok(!falta.length && tx.includes(({ spacio: 'Spacio', casa: 'Casa', musica: 'Música', lectura: 'Lectura', familia: 'Familia', ciudades: 'Ciudades' })[v]), `9 · ${v}: dice lo que tiene que decir` + (falta.length ? ': falta ' + falta.join(', ') : ''));
    const malos = []; tx.forEach(x => NUNCA.forEach(([re, q]) => { if (re.test(x)) malos.push(q + ' en «' + x + '»'); }));
    ok(!malos.length && !tx.some(x => /Ana|Luis|Rosa/.test(x)), `9 · ${v}: nada de huéspedes, montos, teléfonos ni correos` + (malos.length ? ': ' + malos[0] : ''));
    if (CAPTURAS) fs.writeFileSync(path.join(CAPTURAS, 'menu-' + v + '.png'), Buffer.from(r.png, 'base64'));
    const rp = post(c, { llave: L, vista: v, ancho: 758, alto: 1024 }), pp = leerPng(Buffer.from(rp.png, 'base64'));
    ok(!rp.horizontal && pp.ancho === 758 && pp.alto === 1024 && !rp.zonas && !rp.boleto, `9 · ${v}: sin girar=0 sale de pie (girada) y sin zonas ni boleto`);
  }
  const sp = JSON.parse(c.run('JSON.stringify(kmSpacio_())'));
  ok(sp.llegadas === 2 && sp.salidas === 1 && sp.limpiezas === 3 && sp.filas.every(f => ['llegada', 'salida', 'limpieza', 'mantenimiento'].includes(f.tipo) && !/Ana|Luis|Rosa|USD|350/.test(JSON.stringify(f))) && sp.filas.some(f => f.tecnico === 'Flor'), '9 · Spacio: de Hola solo apartamento y hora (nunca quién llega); el técnico con su nombre de pila');
  ok(c.run('kmHora_("3 p. m.")') === '15:00' && c.run('kmHora_("12:30 a. m.")') === '00:30' && c.run('kmHora_("10:05")') === '10:05' && c.run('kmHora_("mañana")') === '', '9 · las horas se leen a 24 h (y lo raro no sale)');
  ok(c.run('kmPila_("Flor María Pérez +502 5555 0101")') === 'Flor', '9 · del técnico solo el nombre de pila');
  /* Música sin sonar y Lectura sin correo */
  const c2 = caja({ ahora: LUNES, dia: '2026-11-30' }), L2 = c2.run('kindlePantallaCrearApi_(S_, {})', { S_: J }).llave;
  c2.musicaSonando_ = () => ({ hay: false, suena: false });
  c2.props.SPOTIFY_ULTIMO_NOMBRE = 'Bocina de la sala';
  const m2 = post(c2, { llave: L2, vista: 'musica', girar: '0' }), t2 = c2.run('kpDibujar_("musica", 1024, 758, Date.now(), { horizontal: true })').textos;
  ok(/(^|;)play:/.test(m2.zonas) && !/(^|;)pausa:/.test(m2.zonas) && t2.some(x => /En pausa|Nada sonando/.test(x)), '9 · Música sin sonar: el botón del centro es play');
  const l2 = post(c2, { llave: L2, vista: 'lectura', girar: '0' }), lt2 = c2.run('kpDibujar_("lectura", 1024, 758, Date.now(), { horizontal: true })').textos;
  ok(!/(^|;)(abrir|t\d+|a0):/.test(l2.zonas) && lt2.includes('Todavía no hay Lectura para leer aquí') && !lt2.some(x => /correo|Amazon|KINDLE_EMAIL|Send-to-Kindle/i.test(x)), '9 · Lectura sin guardar todavía: lo dice, sin «Abrir» ni temas que tocar, y no habla de correos ni de Amazon');
  /* Ronda 8 · la Lectura como revista: índice C con la destacada que rota, páginas A y B, archivo y búsqueda */
  { const zonasDe = r => String(r.zonas || '').split(';').filter(Boolean).map(z => { const [id, n] = z.split(':'); const [x, y, w, h] = n.split(',').map(Number); return { id, x, y, w, h }; });
    const menu = new Set(['inicio', 'libros', 'spacio', 'casa', 'musica', 'lectura', 'familia', 'enfoque', 'ciudades', 'ajustes']);
    const chicas = r => zonasDe(r).filter(z => !menu.has(z.id) && (z.w < 90 || z.h < 90)).map(z => z.id + ' ' + z.w + '×' + z.h);
    const fotosDe = r => String(r.fotos || '').split(';').filter(Boolean).map(f => { const [k, n] = f.split(':'); const [x, y, w, h] = n.split(',').map(Number); return { k, x, y, w, h }; });
    const ver = (nav, x) => { const r = post(c, Object.assign({ llave: L, vista: 'lectura', girar: '0', nav }, x || {})); const tx = c.run('kpDibujar_("lectura", 1024, 758, Date.now(), { horizontal: true, lectura: { nav: N_ } })', { N_: nav }).textos; return { r, tx, ids: zonasDe(r).map(z => z.id).filter(id => !menu.has(id)), fotos: fotosDe(r) }; };
    const FOTOS_OK = /^\d{14}\.\d{1,2}\.\d{1,2}:\d{1,4},\d{1,4},\d{1,4},\d{1,4}(;\d{14}\.\d{1,2}\.\d{1,2}:\d{1,4},\d{1,4},\d{1,4},\d{1,4}){0,7}$/;
    const r0 = ver('');
    const dest = r0.ids.find(id => /^t\d+k\d+$/.test(id));
    ok(r0.r.lectura === '20261128060000' && !r0.ids.includes('t2') && r0.ids.includes('abrir') && r0.ids.includes('a0') && dest && !chicas(r0.r).length,
      '9 · Lectura (índice C): un renglón por tema con piezas (t0, t1; el vacío no), la nota destacada (' + dest + '), «Abrir en KOReader» y «Archivos» (a0), todas de 90 px o más' + (chicas(r0.r).length ? ': ' + chicas(r0.r)[0] : ''));
    const ab = zonasDe(r0.r).find(z => z.id === 'abrir'), zg = zonasDe(r0.r).find(z => z.id === 'guardada'), finTitulo = 128 + c.run('ktPincel_(kpLienzo_(1024, 758, 255)).w("LECTURA", "serif", 76)');
    ok(zg && zg.h >= 90 && zg.w >= 160 && zg.x > finTitulo && zg.x + zg.w < ab.x && zg.y < 30 && !r0.tx.some(t => /Guardada|Bajando/.test(t)),
      '9 · Ronda 9: el índice deja libre la zona «guardada» (a la derecha de «LECTURA», antes de «Abrir en KOReader», de 90 px de alto) y no dibuja nada en ella: ahí el Kindle escribe «Guardada para leer sin internet» o «Bajando…»');
    ok(r0.tx.includes('Abrir en KOReader') && !r0.tx.includes('Abrir el libro') && ab && ab.h >= 90 && ab.w <= 260, '9 · «Abrir en KOReader» es un enlace chico (texto de 15) pero su zona mide 90 px de alto');
    const fd = r0.fotos.find(f => f.k.startsWith('20261128060000.'));
    ok(FOTOS_OK.test(r0.r.fotos) && fd && fd.w === 540 && fd.h === 260 && 't' + fd.k.split('.')[1] + 'k' + fd.k.split('.')[2] === dest, '9 · la destacada lleva su foto: el Hub deja el hueco y lo dice en X-Lectura-Fotos («versión.tema.pieza:x,y,w,h»)');
    /* La destacada rota cada 3 h entre las piezas con foto, sin repetir hasta pasar por todas. */
    const vistas = []; for (let k = 0; k < 6; k++) { vistas.push(c.run('lecturaDestacada_(D_, T_).join(".")', { D_: c.LECTURA_DOC, T_: LUNES + k * 3 * 3600e3 })); }
    const conFoto = c.LECTURA_DOC.temas.flatMap((t, i) => t.piezas.map((q, j) => q.fw ? i + '.' + j : null)).filter(Boolean);
    ok(new Set(vistas.slice(0, conFoto.length)).size === conFoto.length && vistas.slice(0, conFoto.length).every(x => conFoto.includes(x)) && vistas[conFoto.length] === vistas[0] && vistas[1] !== vistas[0],
      '9 · la nota destacada cambia cada 3 h y pasa por las ' + conFoto.length + ' piezas con foto antes de repetir (' + vistas.join(' → ') + ')');
    ok(c.run('lecturaDestacada_(D_, 0)', { D_: { version: '1', temas: [{ piezas: [{ titulo: 'a' }] }] } }).join() === '0,0', '9 · sin fotos, la destacada sale de todas las piezas');
    if (CAPTURAS) fs.writeFileSync(path.join(CAPTURAS, 'revista-indice.png'), Buffer.from(r0.r.png, 'base64'));
    /* Página A: foto horizontal */
    const a = ver('t0'), tot = Number((a.tx.find(t => /^1 \/ \d+$/.test(t)) || '').split(' / ')[1]);
    const fa = a.fotos[0] || {};
    ok(a.tx.includes('Europa aprieta las reglas de la renta corta') && a.tx.includes('Foto: Skift') && a.tx.includes('Skift · 23 de noviembre') && a.tx.includes('L') && a.tx.some(t => /^as ciudades europeas/.test(t)) && fa.k === '20261128060000.0.0' && fa.w === 840 && fa.h >= 140 && tot >= 5,
      '9 · página A (foto horizontal): la foto a lo ancho (840 px), pie, titular, fuente y fecha, y el texto con capitular («L» + «as ciudades…»); 1 / ' + tot);
    ok(a.ids.join() === 'temas,t0p1,t0k0c0' && !chicas(a.r).length && a.tx.includes('Leer completo'), '9 · página A: «‹ Temas», › (t0p1) y «Leer completo ›» (t0k0c0), de 90 px o más (' + a.ids.join(', ') + ')');
    ok(c.run('krLetras_(ktPincel_(kpLienzo_(1024, 758, 255)), 402, 19)') >= c.run('KR_LETRAS_MIN_') && c.run('krLetras_(ktPincel_(kpLienzo_(1024, 758, 255)), 300, 19)') < c.run('KR_LETRAS_MIN_'),
      '9 · página A: a 2 columnas solo si cada una lleva 44 letras o más (si no, una sola ancha)');
    if (CAPTURAS) fs.writeFileSync(path.join(CAPTURAS, 'revista-pagina-A.png'), Buffer.from(a.r.png, 'base64'));
    /* t0k1: la página donde empieza la pieza 1 (foto vertical → B) */
    const b = ver('t0k1'), fb = b.fotos[0] || {};
    ok(b.tx.join(' ').includes('Precios de diciembre: lo que dicen los datos') && fb.k === '20261128060000.0.1' && fb.w === 380 && fb.h >= 380 && fb.x < 300 && b.tx.some(t => / de \d+$/.test(t)) && b.ids.includes('temas'),
      '9 · t0k1 abre la página de esa pieza; foto vertical → maqueta B (la foto a media página a la izquierda, el texto a la derecha, «n de N»)');
    if (CAPTURAS) fs.writeFileSync(path.join(CAPTURAS, 'revista-pagina-B.png'), Buffer.from(b.r.png, 'base64'));
    const n2 = ver('t0k2');
    ok(n2.tx.join(' ').includes('Cómo responder reseñas sin pelear') && !n2.fotos.some(f => f.k.endsWith('.0.2')) && n2.tx.includes('Lo que cambia para un operador pequeño, en una frase.'), '9 · sin foto: una columna centrada con el titular grande y la bajada');
    ok(n2.tx.includes('Sin texto completo: queda el resumen') && !n2.ids.some(id => /c\d+$/.test(id)), '9 · una pieza sin texto completo lo dice en una línea (y no ofrece «Leer completo»)');
    const zb = zonasDe(b.r).find(z => z.id === 't0k1c0');
    ok(zb && zb.x < 300 && zb.h >= 90 && zb.y >= 660, '9 · en la maqueta B, «Leer completo ›» va bajo la foto (t0k1c0, de 90 px o más)');
    /* Leer completo: el artículo entero, paginado con la misma maqueta (A) y después a 2 columnas */
    const k0 = ver('t0k0c0'), totK = Number((k0.tx.find(t => /^1 \/ \d+$/.test(t)) || '').split(' / ')[1]), fk = k0.fotos[0] || {};
    ok(k0.tx.includes('Europa aprieta las reglas de la renta corta') && k0.tx.includes('Volver') && k0.ids.join() === 't0k0,t0k0c1' && fk.k === '20261128060000.0.0' && fk.w === 840 && totK >= 3 && k0.tx.some(t => /^TEXTO COMPLETO/.test(t)) && k0.tx.includes('P') && !chicas(k0.r).length,
      '9 · Leer completo (t0k0c0): la misma página A (foto, titular, capitular) con el texto completo; «‹ Volver» al resumen (t0k0) y › (t0k0c1); 1 / ' + totK);
    const paginasK = []; for (let k = 0; k < totK; k++) paginasK.push(ver('t0k0c' + k));
    const juntoK = paginasK.map(x => x.tx.join(' ')).join(' ');
    const marcas = Array.from({ length: 27 }, (_, k) => 'P' + String(k + 2).padStart(2, '0'));   // P01 va partida por la capitular («P» + «01 The…»)
    ok(marcas.every(m => (juntoK.match(new RegExp('\\b' + m + '\\b', 'g')) || []).length === 1) && /\b01 The new local models/.test(juntoK) && /\bLast & final words\./.test(juntoK) && !/&lt;|&amp;|<p>/.test(juntoK),
      '9 · Leer completo: pasando las páginas se lee el artículo entero, cada párrafo una vez y hasta el final, sin HTML');
    const kU = paginasK[totK - 1], k1 = paginasK[1];
    ok(kU.tx.includes('Fin del artículo') && !kU.ids.includes('t0k0c' + totK) && kU.ids.includes('t0k0c' + (totK - 2)) && k1.tx.some(t => /^Sigue · Europa aprieta/.test(t)) && k1.ids.join() === 't0k0,t0k0c0,t0k0c2' && paginasK.every(x => !chicas(x.r).length),
      '9 · Leer completo: las páginas siguientes («Sigue · …») con ‹ ›, la última dice «Fin del artículo»; toda zona de 90 px o más');
    const kB = ver('t0k1c0'), kN = ver('t0k2c0');
    ok((kB.fotos[0] || {}).w === 380 && kB.tx.includes('Volver') && kB.ids[0] === 't0k1' && kN.tx.join(' ').includes('No se pudo traer el texto completo de esta pieza.') && kN.ids.join() === 't0k2',
      '9 · Leer completo con foto vertical usa la maqueta B; sin texto completo lo dice y solo queda «‹ Volver»');
    if (CAPTURAS) { fs.writeFileSync(path.join(CAPTURAS, 'lectura-completo-1.png'), Buffer.from(k0.r.png, 'base64')); fs.writeFileSync(path.join(CAPTURAS, 'lectura-completo-2.png'), Buffer.from(k1.r.png, 'base64')); fs.writeFileSync(path.join(CAPTURAS, 'lectura-resumen-leer-completo.png'), Buffer.from(a.r.png, 'base64')); fs.writeFileSync(path.join(CAPTURAS, 'lectura-resumen-B-leer-completo.png'), Buffer.from(b.r.png, 'base64')); }
    const cu = ver('t0k3'), fc = cu.fotos[0] || {};
    ok(fc.k === '20261128060000.0.3' && fc.w === 380 && fc.h === 380, '9 · foto cuadrada → maqueta B (380 × 380)');
    /* Pasando las páginas se lee todo, y la última lleva al tema siguiente */
    const todas = []; for (let k = 0; k < tot; k++) todas.push(...ver('t0p' + k).tx);
    const titulos = c.LECTURA_DOC.temas[0].piezas.map(q => q.titulo), junto = todas.join(' ');
    ok(titulos.every(t => junto.includes(t)) && [0, 1, 2, 3, 4].every(i => (junto.match(new RegExp('FIN' + i + '\\b', 'g')) || []).length === 1) && (junto.match(/anfitrión\./g) || []).length === 7,
      '9 · Lectura: pasando las páginas se leen las 5 piezas enteras (cada resumen una vez y hasta el final: lo que no cabe sigue en la página siguiente)');
    const u = ver('t0p99');
    ok(u.tx.some(t => t === tot + ' / ' + tot || t === tot + ' de ' + tot) && u.ids.includes('t1') && u.tx.includes('Siguiente tema'), '9 · una página de más se queda en la última; ahí › pasa al tema siguiente (t1)');
    const v1 = ver('t1p9');
    ok(v1.tx.includes('Fin de la Lectura') && !v1.ids.some(id => /^t2/.test(id)), '9 · en el último tema con piezas: «Fin de la Lectura»');
    const e = ver('t2');
    ok(e.tx.includes('Esta semana no hubo nada nuevo en sus fuentes.') && e.ids.join() === 'temas', '9 · un tema vacío lo dice');
    /* Archivo y búsqueda (con un archivo de mentira de 5 ediciones anteriores) */
    const IDX = [{ n: 48, version: '20261128060000', id: 'd48', ts: Date.UTC(2026, 10, 28, 6), piezas: 7, temas: ['Renta corta y hospitalidad'], titulares: ['a', 'b', 'c'], portada: [0, 0] }]
      .concat([47, 46, 45, 44, 43].map((n, k) => ({ n, version: '202611' + String(21 - 7 * k).padStart(2, '0') + '060000', id: 'd' + n, ts: Date.UTC(2026, 10, 21 - 7 * k, 6), piezas: 6, temas: ['Renta corta y hospitalidad', 'IA'], titulares: ['Titular ' + n + ' uno', 'Titular ' + n + ' dos', 'Titular ' + n + ' tres'], portada: k === 1 ? null : [0, 0] })));
    const orig = { i: c.lecturaIndice_, b: c.lecturaBusqueda_, e: c.lecturaEdicion_ };
    c.lecturaIndice_ = () => IDX;
    c.lecturaBusqueda_ = () => [[48, 0, 0, 'Europa aprieta las reglas de la renta corta', 'europa aprieta las reglas de la renta corta skift'], [47, 1, 2, 'Agentes que reservan solos', 'agentes que reservan solos renta'], [44, 0, 1, 'Madrid revisa las licencias', 'madrid licencias renta corta']];
    const DOC47 = { v: 2, n: 47, version: IDX[1].version, ts: IDX[1].ts, temas: [{ nombre: 'Renta corta y hospitalidad', piezas: [{ titulo: 'Precios dinámicos en temporada baja', fuente: 'AirDNA', resumen: 'Texto de la 47.', foto: 'https://fotos.ejemplo.test/47.jpg', fw: 1200, fh: 700 }] }, { nombre: 'IA', piezas: [] }] };
    c.lecturaEdicion_ = k => (String(k) === '47' || k === IDX[1].version ? DOC47 : String(k) === '48' || k === IDX[0].version ? c.LECTURA_DOC : null);
    const i2 = ver('');
    ok(i2.ids.includes('e47') && i2.ids.includes('e46') && i2.ids.includes('e45') && !i2.ids.includes('e44') && i2.tx.includes('15 – 21 nov') && i2.fotos.some(f => f.k.startsWith(IDX[1].version + '.0.0:') || f.k === IDX[1].version + '.0.0') && !chicas(i2.r).length,
      '9 · índice: «Ediciones anteriores» con las 3 más nuevas (fecha, número, piezas y su miniatura), tocar una abre su índice (e47)');
    if (CAPTURAS) fs.writeFileSync(path.join(CAPTURAS, 'revista-indice-archivo.png'), Buffer.from(i2.r.png, 'base64'));
    const ar = ver('a0'), ar1 = ver('a1');
    ok(ar.ids.join() === 'temas,buscar,e47,e46,e45,a1' && ar1.ids.join() === 'temas,buscar,e44,e43,a0' && ar.tx.includes('Ediciones anteriores') && ar.tx.includes('Buscar una palabra en todas las ediciones…') && ar.tx.includes('Titular 47 uno') && ar.tx.includes('Nº 47 · 6 piezas')
      && ar.fotos.length === 2 && ar.fotos.every(f => f.w === 150 && f.h === 126) && !chicas(ar.r).length && !chicas(ar1.r).length,
      '9 · archivo (A): buscador, 3 ediciones por página con miniatura (la que no tiene foto, su número), fecha, piezas y 3 titulares; ‹ › por páginas (a0, a1)');
    if (CAPTURAS) fs.writeFileSync(path.join(CAPTURAS, 'revista-archivo.png'), Buffer.from(ar.r.png, 'base64'));
    const q = ver('q0_renta');
    ok(q.ids.join() === 'a0,buscar,e48t0k0,e47t1k2,e44t0k1' && q.tx.includes('3 piezas con «renta»') && q.tx.includes('Nº 47 · 15 – 21 nov · IA') && !chicas(q.r).length,
      '9 · búsqueda: las piezas de todas las ediciones con esa palabra (lo más nuevo primero); tocar una abre esa pieza en su edición (e47t1k2)');
    if (CAPTURAS) fs.writeFileSync(path.join(CAPTURAS, 'revista-busqueda.png'), Buffer.from(q.r.png, 'base64'));
    const q2 = ver('q0_madrid_licencias'), q3 = ver('q0_zzz');
    ok(q2.ids.includes('e44t0k1') && !q2.ids.includes('e48t0k0') && q3.tx.some(t => /^Nada con «zzz» en las 6 ediciones\.$/.test(t)), '9 · búsqueda: todas las palabras tienen que estar; sin nada, lo dice');
    const viejo = ver('e47'), vt = ver('e47t0');
    ok(viejo.tx.includes('Nº 47 · 1 pieza') && viejo.ids.includes('e47t0') && viejo.ids.includes('temas') && viejo.ids.includes('e46') && !viejo.ids.includes('e47') && viejo.tx.includes('Esta semana')
      && vt.tx.includes('Precios dinámicos en temporada baja') && vt.ids[0] === 'e47' && vt.fotos[0] && vt.fotos[0].k === IDX[1].version + '.0.0',
      '9 · una edición anterior: su índice (e47) con sus temas (e47t0), «‹ Esta semana» y las más viejas; su página vuelve a su índice (e47) y su foto es la de esa edición');
    const raro = ver('d0e'), raro2 = ver('q0_../x'), casaNav = post(c, { llave: L, vista: 'casa', girar: '0', nav: 't0p1' });
    ok(raro.ids.includes('abrir') && raro2.ids.includes('abrir') && rc0(casaNav), '9 · Lectura: un nav que no es de la revista deja el índice, y en Casa «t0p1» no cambia nada');
    function rc0(r) { return r.ok && !zonasDe(r).some(z => /^t\d/.test(z.id)); }
    const malos = []; [r0, a, b, u, v1, ar, q, viejo].forEach(x => x.tx.forEach(t => NUNCA.forEach(([re, w]) => { if (re.test(t)) malos.push(w + ' en «' + t + '»'); })));
    ok(!malos.length, '9 · Lectura: nada de huéspedes, correos ni teléfonos' + (malos.length ? ': ' + malos[0] : ''));
    ok([r0, a, b, u, v1, ar, q, viejo].every(x => zonasPasan(x.r.zonas)), '9 · Lectura: todas las zonas de todas las pantallas pasan el ZONA_OK del Worker (si una no pasa, el Kindle pierde ese botón)');
    /* La foto: el Hub da la dirección solo de una pieza guardada con foto (op «lectura_foto», lo que pide el Worker) */
    const f1 = post(c, { llave: L, op: 'lectura_foto', tengo: '20261128060000', t: '0', i: '1' }), f2 = post(c, { llave: L, op: 'lectura_foto', tengo: '20261128060000', t: '0', i: '2' }),
      f3 = post(c, { llave: L, op: 'lectura_foto', tengo: '../x', t: '0', i: '1' }), f4 = post(c, { llave: 'kdl_' + '0'.repeat(64), op: 'lectura_foto', tengo: '20261128060000', t: '0', i: '1' }),
      f5 = post(c, { llave: L, op: 'lectura_foto', tengo: IDX[1].version, t: '0', i: '0' });
    ok(f1.ok && f1.url === 'https://fotos.ejemplo.test/1.jpg' && !f2.ok && f2.estado === 404 && !f3.ok && f4.estado === 401 && f5.url === 'https://fotos.ejemplo.test/47.jpg',
      '9 · op «lectura_foto»: la dirección de la foto solo de una pieza guardada que la tiene (también de una edición anterior), solo con una llave viva');
    const kr = sinComentarios(leer(path.join(DIR, 'kindlerevista.js')));
    ok(!['SpreadsheetApp', 'CalendarApp', 'PropertiesService', 'CacheService', 'DriveApp', 'uf_(', 'ufAll_(', 'lecturaDoc_', 'lecturaIndice_', 'lecturaBuscar_'].some(x => kr.indexOf(x) >= 0), '9 · kindlerevista.js no lee nada: dibuja lo que arma kmLectura_');
    /* Ronda 9 · Lectura sin internet: el mapa (todo lo que el Kindle guarda) y el lote (varias páginas en un pedido) */
    const ma = post(c, { llave: L, op: 'lectura_mapa' }), e0 = (ma.ediciones || [])[0] || { temas: [] }, e1 = (ma.ediciones || [])[1] || { temas: [] };
    const t0 = e0.temas[0] || [], t2 = e0.temas[2] || [];
    ok(ma.ok && ma.version === '20261128060000' && ma.n === 48 && ma.archivo === 2 && ma.ediciones.length === 2 && e0.n === 48 && e0.v === ma.version && e1.n === 47 && e1.v === IDX[1].version,
      '9 · op «lectura_mapa»: la versión de esta semana, el número, las páginas del archivo (5 anteriores → 2) y las ediciones que hay (esta y la 47; las que no se pueden leer no entran)');
    ok(t0[0] === tot && t0[1].length === 5 && t0[1][0] === 0 && t0[2][0] === totK && t0[2][2] === 0 && t2[0] === 0 && !e1.temas[0][2] && JSON.stringify(e0.fotos) === '[[0,0],[0,1],[0,3],[0,4]]' && JSON.stringify(e1.fotos) === '[[0,0]]',
      '9 · el mapa cuenta las páginas con el mismo reparto que dibuja: tema 0 = ' + tot + ' páginas, el texto completo de la pieza 0 = ' + totK + ' (la 2 no tiene), un tema vacío 0; las fotos por [tema, pieza]; en la anterior sin textos completos');
    const pgK1 = ver('t0p' + t0[1][1]), pgK3 = ver('t0p' + t0[1][3]);
    ok(pgK1.r.png === b.r.png && pgK3.r.png === cu.r.png && t0[1].every((x, k) => k === 0 || x > t0[1][k - 1]) && t0[1][4] < tot,
      '9 · «t0k1» es la misma imagen que «t0p' + t0[1][1] + '» (el mapa dice dónde empieza cada pieza): el Kindle no la guarda dos veces');
    const ultK = ver('t0k0c' + (t0[2][0] - 1)), ultT = ver('t0p' + (tot - 1));
    ok(ultK.tx.includes('Fin del artículo') && ultT.tx.includes('Siguiente tema') && ver('t1p' + ((e0.temas[1] || [])[0] - 1)).tx.includes('Fin de la Lectura'), '9 · la última página que dice el mapa es la última de verdad (texto completo, tema y la Lectura)');
    const nMapa = Object.keys(c.cache).filter(k => /^lectura_mapa_/.test(k)).length, ma2 = post(c, { llave: L, op: 'lectura_mapa' });
    ok(nMapa === 1 && JSON.stringify(ma2) === JSON.stringify(ma) && !post(c, { llave: LLAVE_MALA, op: 'lectura_mapa' }).ok, '9 · el mapa queda en la caché (6 h, por versión) y solo lo pide una llave viva');
    ok(!/https?:|foto"|@/.test(JSON.stringify(ma)), '9 · el mapa no lleva direcciones de fotos ni nada de afuera: solo números');
    const tIni = Date.now(), unoPorUno = ['t0p0', 't0p1', 't0p2', 't0k0c0', 't0k0c1', 'e47t0'].map(n => post(c, { llave: L, vista: 'lectura', girar: '0', nav: n })), tUno = Date.now() - tIni;
    const tIni2 = Date.now(), lo = post(c, { llave: L, op: 'lectura_lote', navs: 't0p0,t0p1,t0p2,t0k0c0,t0k0c1,e47t0', ancho: 758, alto: 1024 }), tLote = Date.now() - tIni2;
    ok(lo.ok && lo.lectura === '20261128060000' && lo.ancho === 1024 && lo.alto === 758 && lo.paginas.length === 6 && lo.paginas.every((x, k) => x.png === unoPorUno[k].png && x.zonas === unoPorUno[k].zonas && (x.fotos || '') === (unoPorUno[k].fotos || '')),
      '9 · op «lectura_lote»: 6 páginas en un pedido, cada una igual (imagen, zonas y fotos) a la que da el pedido de una (en esta máquina: ' + Math.round(tUno / 6) + ' ms por página una a una, ' + Math.round(tLote / 6) + ' ms en lote)');
    const lo2 = post(c, { llave: L, op: 'lectura_lote', navs: '-,q0_renta,../x,t0p0,-,t0p1,t0p2,t0p3,t0p4,t0p5' }), lo3 = post(c, { llave: L, op: 'lectura_lote', navs: 'q0_renta' }), lo4 = post(c, { llave: LLAVE_MALA, op: 'lectura_lote', navs: 't0p0' });
    ok(lo2.paginas.map(x => x.nav).join() === ',t0p0,t0p1' && lo2.paginas[0].zonas.includes('guardada:') && !lo3.ok && lo3.estado === 400 && lo4.estado === 401,
      '9 · el lote: «-» es el índice, se miran las 6 primeras y van sin búsquedas, repetidas ni lo mal formado; solo con una llave viva');
    /* Todos los temas (Juan, 1-dic-2026: «el botón que dice 5 temas más no se puede presionar… pasarlo abajo, al lado de
       todas y buscar, separado… todas y buscar debería llamarse archivos») */
    const DOC3 = c.LECTURA_DOC, sinNada = k => ({ nombre: 'Tema extra ' + k, piezas: [] });
    c.LECTURA_DOC = Object.assign({}, DOC3, { version: '20261128060001', temas: DOC3.temas.concat([sinNada(3), { nombre: 'Finanzas personales', piezas: [DOC3.temas[1].piezas[0]] }, sinNada(5), { nombre: 'Política y actualidad', piezas: [DOC3.temas[1].piezas[1]] }]) });
    const i7 = ver(''), z7 = zonasDe(i7.r), zn = z7.find(z => z.id === 'n'), za = z7.find(z => z.id === 'a0');
    ok(i7.tx.includes('2 temas más') && i7.tx.includes('Archivos') && !i7.tx.includes('Todas y buscar') && zn && za && zn.w >= 90 && zn.h >= 90 && za.w >= 90 && za.h >= 90 && zn.x + zn.w <= za.x && zn.y > 600
      && !i7.ids.some(id => /^t[5-6]$/.test(id)) && i7.ids.filter(id => /^e\d+$/.test(id)).length === 2 && !chicas(i7.r).length && zonasPasan(i7.r.zonas),
      '9 · índice con 7 temas: los 5 primeros arriba y, abajo, «2 temas más» (n) al lado de «Archivos» (a0), separados y de 90 px o más; 2 ediciones anteriores en vez de 3');
    const n7 = ver('n'), tn = n7.ids.filter(id => /^t\d$/.test(id));
    ok(n7.tx.includes('Todos los temas') && n7.tx.includes('Política y actualidad') && n7.tx.includes('Tema extra 5') && tn.join() === 't0,t1,t4,t6' && n7.ids.includes('temas') && !chicas(n7.r).length,
      '9 · «n» (todos los temas): los 7 a 2 columnas, cada uno con piezas se toca (t0, t1, t4, t6; los vacíos no) y «‹ Índice» vuelve; todo de 90 px o más');
    const n47 = ver('e47n');
    ok(n47.ids.includes('e47') && n47.ids.every(id => !/^t\d/.test(id)) && n47.ids.filter(id => /^e47t\d$/.test(id)).length >= 1, '9 · «e47n»: los temas de la edición 47, cada uno abre e47t<n> y «‹ Nº 47» vuelve a su índice');
    const m7 = post(c, { llave: L, op: 'lectura_mapa' });
    ok(m7.ediciones[0].todos === 1 && m7.ediciones[1].todos === 0 && ma.ediciones[0].todos === 0, '9 · el mapa dice qué ediciones tienen «n» (más de 5 temas), así el Kindle la guarda para leer sin internet');
    const wk = leer(path.join(RAIZ, 'kindle', 'worker', 'pantalla-puente.js')), rx = new RegExp(/const LECTURA_NAV_OK = (\/.*?\/),/.exec(wk)[1].slice(1, -1));
    ok(['n', 'e47n'].every(x => rx.test(x) && c.run('lecturaNavOk_(X_)', { X_: x })) && !['nn', 'e47nn', 'nt0'].some(x => rx.test(x) || c.run('lecturaNavOk_(X_)', { X_: x })), '9 · el Worker y el Hub aceptan «n» y «e47n» (y nada más)');
    if (CAPTURAS) { fs.writeFileSync(path.join(CAPTURAS, 'lectura-indice-7-temas.png'), Buffer.from(i7.r.png, 'base64')); fs.writeFileSync(path.join(CAPTURAS, 'lectura-todos-los-temas.png'), Buffer.from(n7.r.png, 'base64')); }
    c.LECTURA_DOC = DOC3;
    c.lecturaIndice_ = orig.i; c.lecturaBusqueda_ = orig.b; c.lecturaEdicion_ = orig.e;
  }
  /* Casa por dispositivo (Ronda 6 · Casa C): el boleto, las zonas y lo que se manda */
  const rc = post(c, { llave: L, vista: 'casa', girar: '0' });
  ok(/^[a-f0-9]{8}$/.test(rc.boleto || ''), '9 · Casa trae el boleto de sus dispositivos (8 hexadecimales)');
  ok(/^[0-9a-f]{6},[0-9a-f]{6},[0-9a-f]{6}$/.test(rc.firmas || '') && rc.firmas.split(',')[0] === c.run('kmFirma_("luz_sala")'), '9 · Casa trae la huella corta de cada dispositivo (firmas, 6 hexadecimales, por su id)');
  const dc = JSON.parse(c.run('JSON.stringify(kmCasa_())'));
  ok(!/Luz Sala|Aire Uno|nombre|frase/.test(JSON.stringify(dc.lista)) && dc.lista[0].controles === 'eams' && dc.lista[1].controles === 'eams' && dc.lista[2].controles === 'rzms', '9 · lo que se dibuja no trae el nombre en Google Home ni frases; cada uno con sus controles');
  const a1 = post(c, { llave: L, op: 'accion', accion: 'casa', z: 'd0a', t: rc.boleto });
  ok(a1.ok && a1.texto === 'Listo: Luz sala, apagado.' && c.casaDispPedidos.length === 1 && c.casaDispPedidos[0].id === 'luz_sala' && c.casaDispPedidos[0].letra === 'a' && /KOReader/.test(c.casaDispPedidos[0].quien), '9 · tocar la tarjeta 0 (d0a) manda «apagar» a luz_sala (el id lo busca el Hub en su boleto) y dice «Listo: Luz sala, apagado.»');
  const usado = post(c, { llave: L, op: 'accion', accion: 'casa', z: 'd1e', t: rc.boleto });
  ok(!usado.ok && usado.refrescar === true && usado.error === 'Actualizando Casa…' && c.casaDispPedidos.length === 1, '9 · el boleto vale una sola vez: el segundo toque no manda nada y pide refrescar');
  ok(/^[a-f0-9]{8}$/.test(a1.boleto || '') && a1.boleto !== rc.boleto, '9 · la respuesta trae un boleto NUEVO para los mismos dispositivos');
  const a1b = post(c, { llave: L, op: 'accion', accion: 'casa', z: 'd1s', t: a1.boleto });
  ok(a1b.ok && c.casaDispPedidos.length === 2 && c.casaDispPedidos[1].id === 'aire' && c.casaDispPedidos[1].letra === 's' && a1b.texto === 'Listo: Aire $80, 23°.' && !post(c, { llave: L, op: 'accion', accion: 'casa', z: 'd1s', t: a1.boleto }).ok && c.casaDispPedidos.length === 2, '9 · con el boleto nuevo, + del aire (d1s) enseguida, y ese boleto también vale una sola vez');
  /* La lista cambió después de dibujar: el mismo dispositivo (por su id) se manda igual; uno que ya no está, no. */
  const rcx = post(c, { llave: L, vista: 'casa', girar: '0' }), lista0 = c.casaDisp;
  c.casaDisp = [lista0[1], lista0[0], lista0[2]];
  const ax = post(c, { llave: L, op: 'accion', accion: 'casa', z: 'd0e', t: rcx.boleto });
  ok(ax.ok && c.casaDispPedidos.length === 3 && c.casaDispPedidos[2].id === 'luz_sala', '9 · la lista cambió de orden: el dispositivo que se vio (por su id) se manda igual');
  c.casaDisp = [lista0[1]];
  const ay = post(c, { llave: L, op: 'accion', accion: 'casa', z: 'd0e', t: ax.boleto });
  ok(!ay.ok && ay.refrescar === true && /^Casa cambió/.test(ay.error) && c.casaDispPedidos.length === 3, '9 · si el dispositivo ya no está en la lista, no manda nada y pide refrescar');
  c.casaDisp = lista0;
  const cfalla = c.casaDispEjecutar_;
  c.casaDispEjecutar_ = () => ({ ok: false, etiqueta: 'Luz sala', error: 'No pude hablar con el puente de la casa. Intenta de nuevo.' });
  const az = post(c, { llave: L, op: 'accion', accion: 'casa', z: 'd0e', t: post(c, { llave: L, vista: 'casa', girar: '0' }).boleto });
  c.casaDispEjecutar_ = () => ({ ok: false, error: 'Espera un segundo entre un comando y otro.' });
  const afr = post(c, { llave: L, op: 'accion', accion: 'casa', z: 'd0e', t: az.boleto });
  c.casaDispEjecutar_ = cfalla;
  ok(!az.ok && az.error === 'No se pudo: la casa no respondió, prueba otra vez.' && /^[a-f0-9]{8}$/.test(az.boleto || '') && afr.error === 'Un momento: un botón por segundo.', '9 · los errores dicen lo que pasó: «No se pudo: la casa no respondió…», «Un momento: …» (y traen boleto para reintentar)');
  c.casaDispPedidos.splice(1);   // lo de abajo cuenta desde el primer toque
  const rc2 = post(c, { llave: L, vista: 'casa', girar: '0' });
  ok(!post(c, { llave: L, op: 'accion', accion: 'casa', z: 'd7e', t: rc2.boleto }).ok && !post(c, { llave: L, op: 'accion', accion: 'casa', z: 'd0e', t: 'f'.repeat(8) }).ok && c.casaDispPedidos.length === 1, '9 · un dispositivo que no estaba o un boleto inventado no mandan nada');
  const rc2b = post(c, { llave: L, vista: 'casa', girar: '0' });
  ok(!post(c, { llave: L, op: 'accion', accion: 'casa', i: '0', t: rc2b.boleto }).ok && !post(c, { llave: L, op: 'accion', accion: 'casa', z: 'b0', t: post(c, { llave: L, vista: 'casa', girar: '0' }).boleto }).ok && c.casaDispPedidos.length === 1, '9 · un toque viejo (número de botón «b0» o «i») no manda nada: pide refrescar');
  const L3 = c.run('kindlePantallaCrearApi_(S_, { nombre: "Otro" })', { S_: J }).llave, rc3 = post(c, { llave: L3, vista: 'casa', girar: '0' });
  ok(!post(c, { llave: L, op: 'accion', accion: 'casa', z: 'd0e', t: rc3.boleto }).ok && c.casaDispPedidos.length === 1, '9 · el boleto de otra pantalla no sirve con esta llave');
  ok(!post(c, { llave: L, op: 'accion', accion: 'casa', comando_id: 'luz_sala', id: 'luz_sala', z: '' }).ok && c.casaDispPedidos.length === 1 && !c.casaPedidos.length, '9 · mandar un id directo no hace nada (solo zona + boleto)');
  /* Pestañas, vista y página: se guardan por pantalla y no mandan nada a la casa */
  const ui = (nav) => post(c, { llave: L, vista: 'casa', girar: '0', nav }), hayZona = (r, z) => new RegExp('(^|;)' + z + ':').test(r.zonas);
  const n1 = ui('p1');
  ok(hayZona(n1, 'd1e') && !hayZona(n1, 'd0a') && c.casaDispPedidos.length === 1 && JSON.parse(c.props.KINDLE_CASA_UI)[c.run('kpDeLlave_(L_).huella', { L_: L }).slice(0, 16)].v === 'c', '9 · la pestaña 2 (nav p1) muestra el aire del cuarto, se guarda para esa pantalla y no manda nada');
  ok(hayZona(post(c, { llave: L, vista: 'casa', girar: '0' }), 'd1e'), '9 · al volver a Casa sigue en la pestaña elegida');
  const tA = (ui('vista'), c.run('kpDibujar_("casa", 1024, 758, Date.now(), { horizontal: true, casa: { huella: kpDeLlave_(L_).huella } })', { L_: L }).textos);
  ok(tA.includes('Tarjetas') && JSON.parse(c.props.KINDLE_CASA_UI)[c.run('kpDeLlave_(L_).huella', { L_: L }).slice(0, 16)].v === 'a', '9 · el botón de la vista pasa de C (cuarto) a A (tarjetas) y la elige para esa pantalla');
  ui('vista'); const tB = c.run('kpDibujar_("casa", 1024, 758, Date.now(), { horizontal: true, casa: { huella: kpDeLlave_(L_).huella } })', { L_: L }).textos; ui('vista');
  const tC = c.run('kpDibujar_("casa", 1024, 758, Date.now(), { horizontal: true, casa: { huella: kpDeLlave_(L_).huella } })', { L_: L }).textos;
  ok(tB.includes('Lista') && tC.includes('Cuarto') && c.casaDispPedidos.length === 1, '9 · y luego a B (lista) y otra vez a C (cuarto grande), sin mandar nada');
  ui('p0');
  ok(ui('pgsig').ok && !hayZona(ui('pgant'), 'pgant'), '9 · con un solo dispositivo por página no hay flechas (y pedir otra página no rompe nada)');
  c.casaDisp = lista0.slice(0, 2).concat([{ id: 'luz_b', nombre: 'Luz Bee', etiqueta: 'Luz lectura', sala: 'Sala', tipo: 'luz' }, { id: 'enchufe_c', nombre: 'Enchufe Ce', etiqueta: 'Ventilador', sala: 'Sala', tipo: 'enchufe' }, lista0[2]]);
  const pg1 = ui('p0'), pg2 = ui('pgsig');
  ok(hayZona(pg1, 'pgsig') && !hayZona(pg1, 'pgant') && hayZona(pg2, 'pgant') && hayZona(pg2, 'd3e') && !hayZona(pg2, 'd0a'), '9 · si no caben (C: dos por página), flechas ‹ › y la página 2 trae los demás');
  c.casaDisp = lista0; ui('p0');
  /* El estado: lo recordado al instante; X-Casa-Revisar pide corregirlo; «revisar» y «actualizar» solo preguntan */
  c.casaToca = true; const rr = post(c, { llave: L, vista: 'casa', girar: '0' }); c.casaToca = false;
  ok(rr.revisar === true && !post(c, { llave: L, vista: 'casa', girar: '0' }).revisar, '9 · el Hub pide corregir el estado (revisar) solo cuando hace falta');
  const rv1 = post(c, { llave: L, op: 'accion', accion: 'casa', z: 'revisar' }), rv2 = post(c, { llave: L, op: 'accion', accion: 'casa', z: 'actualizar' });
  ok(rv1.ok && rv1.cambio === true && c.casaRevisiones.length === 2 && c.casaRevisiones[0].forzar === false && c.casaRevisiones[1].forzar === true && JSON.stringify(c.casaRevisiones[0].ids) === '["luz_sala"]' && c.casaDispPedidos.length === 1 && rv2.texto === 'Listo: estado al día.',
    '9 · «revisar» y «actualizar» (sin boleto) solo le preguntan a Google por los de la pestaña que se ve; no mandan nada');
  const tx = c.run('kpDibujar_("casa", 1024, 758, Date.now(), { horizontal: true })').textos;
  ok(tx.includes('? sin confirmar') && tx.includes('Prendida') && tx.includes('Toca la tarjeta para apagar.'), '9 · sin la confirmación de Google, la tarjeta dice «sin confirmar»');
  c.casaEstado = { luz_sala: { on: false, brillo: 60, conf: true, ct: LUNES - 60000, pend: 'e', pt: LUNES } };
  const txp = c.run('kpDibujar_("casa", 1024, 758, Date.now(), { horizontal: true })');
  ok(txp.textos.includes('Prendiendo…') && txp.zonas.some(z => z[0] === 'd0a'), '9 · con la orden en camino dice «Prendiendo…» (y tocar otra vez la apagaría)');
  c.casaEstado = { luz_sala: { on: true, brillo: 60, conf: true, ct: LUNES - 60000, err: 'no respondió', et: LUNES } };
  ok(c.run('kpDibujar_("casa", 1024, 758, Date.now(), { horizontal: true })').textos.includes('No respondió'), '9 · si no respondió, lo dice en la tarjeta');
  c.casaEstado = { luz_sala: { on: true, brillo: 60, conf: false }, aire: { on: false, temp: 22, conf: true, ct: LUNES - 120000 } };
  /* Colores de la luz (Ronda 7): la paleta fija por número (d<i>c<k>), muestras grises, y en A y B el botón «Color» */
  { const lista1 = c.casaDisp, zs = r => String(r.zonas || '').split(';').map(z => z.split(':')), zona = (r, id) => zs(r).find(z => z[0] === id);
    c.casaDisp = [Object.assign({}, lista1[0], { color: true, nombre: 'Playroom Lights' })].concat(lista1.slice(1));
    c.casaEstado = { luz_sala: { on: true, brillo: 60, color: 4, conf: true, ct: LUNES - 60000 }, aire: { on: false, temp: 22, conf: true, ct: LUNES - 120000 } };
    ui('p0'); while (JSON.parse(c.props.KINDLE_CASA_UI)[c.run('kpDeLlave_(L_).huella', { L_: L }).slice(0, 16)].v !== 'c') ui('vista');
    const dk = JSON.parse(c.run('JSON.stringify(kmCasa_())'));
    ok(dk.lista[0].controles === 'eamsc' && dk.lista[0].color === 4 && dk.lista[1].color === null && dk.paleta.length === 8 && dk.paleta.every(x => Object.keys(x).join() === 'n,g') && new Set(dk.paleta.map(x => x.g)).size === 8 && !/Playroom Lights|frase|pon /.test(JSON.stringify(dk)),
      '9 · Colores: lo que se dibuja trae el control «c», el número del color recordado y la paleta (nombre y gris), nunca la frase ni el nombre en Google Home');
    const rcC = ui('p0'), tC = c.run('kpDibujar_("casa", 1024, 758, Date.now(), { horizontal: true, casa: { huella: kpDeLlave_(L_).huella } })', { L_: L }).textos;
    const cols = [0, 1, 2, 3, 4, 5, 6, 7].map(k => zona(rcC, 'd0c' + k));
    ok(cols.every(z => z && Number(z[1].split(',')[2]) >= 90 && Number(z[1].split(',')[3]) >= 90) && !zona(rcC, 'd0c8') && !zona(rcC, 'col0') && ['Blanco cálido', 'Amarillo', 'Rojo', 'Azul'].every(t => tC.includes(t)) && tC.some(t => /Prendida · Rojo/.test(t)),
      '9 · Colores en C: dentro de la tarjeta de la luz, 8 muestras (d0c0…d0c7) de 90 px o más, con su nombre, y el estado dice el color');
    const ac = post(c, { llave: L, op: 'accion', accion: 'casa', z: 'd0c4', t: rcC.boleto }), np = c.casaDispPedidos.length;
    ok(ac.ok && ac.texto === 'Listo: Luz sala, color rojo.' && c.casaDispPedidos[np - 1].id === 'luz_sala' && c.casaDispPedidos[np - 1].letra === 'c4', '9 · Colores: tocar Rojo (d0c4) manda el color 4 a esa luz y dice «Listo: Luz sala, color rojo.»');
    ok(['d0c8', 'd0crojo', 'd0c', 'd0c44'].every(z => post(c, { llave: L, op: 'accion', accion: 'casa', z, t: ac.boleto }).refrescar === true) && c.casaDispPedidos.length === np, '9 · Colores: un color fuera de la paleta o en texto no manda nada');
    ui('vista');   // C → A
    const rA = ui('p0'), rA2 = ui('col0'), tA2 = c.run('kpDibujar_("casa", 1024, 758, Date.now(), { horizontal: true, casa: { huella: kpDeLlave_(L_).huella } })', { L_: L }).textos;
    const zc = zona(rA, 'col0');
    ok(zc && Number(zc[1].split(',')[2]) >= 90 && Number(zc[1].split(',')[3]) >= 90 && !zona(rA, 'd0c0') && zona(rA2, 'd0c7') && zona(rA2, 'col0') && tA2.includes('Listo') && !zona(rA2, 'd1e') && c.casaDispPedidos.length === np,
      '9 · Colores en A: el botón «Color» (col0, 90 px o más) abre la luz con sus 8 colores y «Listo»; no manda nada a la casa');
    const rA3 = ui('col0'), rA4 = (ui('col0'), ui('vista'));
    ok(!zona(rA3, 'd0c0') && zona(rA3, 'col0') && !zona(rA4, 'd0c0') && zona(rA4, 'col0'), '9 · Colores: «Listo» (col0 otra vez) los cierra, y cambiar de vista también');
    const rB = ui('col0');
    ok(zona(rB, 'd0c3') && zona(rB, 'col0') && c.run('kpDibujar_("casa", 1024, 758, Date.now(), { horizontal: true, casa: { huella: kpDeLlave_(L_).huella } })', { L_: L }).textos.includes('Lista'), '9 · Colores en B: el mismo botón «Color» abre la fila de colores');
    ui('col0'); ui('vista');   // B → C
    c.casaDispPedidos.splice(np - 1);   // lo de abajo cuenta sin el toque de color
    c.casaDisp = lista1; c.casaEstado = { luz_sala: { on: true, brillo: 60, conf: false }, aire: { on: false, temp: 22, conf: true, ct: LUNES - 120000 } }; ui('p0'); }
  const vacia = caja({ ahora: LUNES, dia: '2026-11-30', sinCasa: true }).run('kpDibujar_("casa", 1024, 758, Date.now(), { horizontal: true })').textos;
  ok(vacia.includes('Todavía no hay dispositivos.'), '9 · sin dispositivos lo dice (se arman con la lista de Ajustes → Casa)');
  /* Ronda 10 · Mis temas (Juan, 30-nov-2026: «que el usuario elija sus temas favoritos: todos visibles y se pueden
     seleccionar múltiples»): el catálogo de verdad, los marcados de fábrica, alternar, el tope y «Listo». */
  { const zonasDe = r => String(r.zonas || '').split(';').filter(Boolean).map(z => { const [id, n] = z.split(':'); const [x, y, w, h] = n.split(',').map(Number); return { id, x, y, w, h }; });
    const menu = new Set(['inicio', 'libros', 'spacio', 'casa', 'musica', 'lectura', 'familia', 'enfoque', 'ciudades', 'ajustes']);
    const cruzan = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    /* Los de fábrica ya son 10 (el tope, 5-dic-2026): la prueba parte de 9 marcados para poder sumar uno y pasarse con dos. */
    const cfg0 = c.lecturaCfg_; c.lecturaCfg_ = () => JSON.parse(JSON.stringify(c.LECTURA_DEF_)); delete c.props.LECTURA_FAVORITOS;
    const CAT = c.run('LECTURA_DEF_').temas, MAX = c.run('LECTURA_MAX_ACTIVOS_'), FAB = c.run('lecturaFavoritos_()');
    const FAV = FAB.filter(id => id !== 'anthropic'); c.props.LECTURA_FAVORITOS = JSON.stringify(FAV);
    ok(FAB.length === MAX && FAB.includes('anthropic') && CAT.length <= 20, '9 · Mis temas: de fábrica van ' + MAX + ' marcados (con Anthropic y Claude) y el catálogo (' + CAT.length + ') cabe en el tope de 20');
    const ver = nav => { const r = post(c, { llave: L, vista: 'lectura', girar: '0', nav }); const tx = c.run('kpDibujar_("lectura", 1024, 758, Date.now(), { horizontal: true, lectura: { nav: N_ } })', { N_: nav }).textos; return { r, tx, z: zonasDe(r).filter(z => !menu.has(z.id)) }; };
    const i0 = ver(''), zmt = i0.z.find(z => z.id === 'mt');
    ok(zmt && zmt.h >= 90 && zmt.w >= 90 && i0.tx.includes('Mis temas') && !i0.z.some(z => z.id !== 'mt' && cruzan(z, zmt)) && i0.z.some(z => z.id === 'guardada' && z.w >= 160),
      '9 · Ronda 10: el índice lleva «Mis temas ›» chico junto a «Abrir en KOReader», con su zona de 90 px que no pisa «Abrir» ni el aviso «guardada»');
    const m0 = ver('mt'), chips = m0.z.filter(z => /^mt[0-9a-f]+$/.test(z.id)), mask0 = CAT.reduce((m, t, i) => (FAV.includes(t.id) ? m | (1 << i) : m), 0);
    const todas = CAT.every(t => m0.tx.some(x => x.indexOf(t.nombre.split(' ')[0]) >= 0)), listo0 = m0.z.find(z => z.id === 'temas' && z.x > 700);
    ok(chips.length === CAT.length && CAT.length >= 15 && chips.every(z => z.w >= 90 && z.h >= 90) && !chips.some((a, i) => chips.some((b, j) => i !== j && cruzan(a, b))) && todas && m0.tx.includes(FAV.length + ' de ' + MAX + ' marcados') && listo0 && m0.tx.includes('Listo'),
      '9 · Mis temas: TODOS los temas del catálogo (' + CAT.length + ') a la vista como tarjetas de 90 px o más que no se pisan; con ' + FAV.length + ' marcados lo dice; sin cambios, «Listo» vuelve al índice');
    ok(chips.every((z, i) => z.id === 'mt' + (mask0 ^ (1 << i)).toString(16)), '9 · Mis temas: cada tarjeta lleva a la misma pantalla con SU tema cambiado (mt<máscara>; nada se guarda al tocar)');
    const iC = CAT.findIndex(t => t.id === 'ciencia'), iT = CAT.findIndex(t => t.id === 'tecnologia'), m1 = mask0 ^ (1 << iC), m2 = m1 ^ (1 << iT);
    const v1 = ver('mt' + m1.toString(16)), v2 = ver('mt' + m2.toString(16)), v3 = ver('mt0');
    ok(v1.tx.includes((FAV.length + 1) + ' de ' + MAX + ' marcados') && v1.z.some(z => z.id === 'mg' + m1.toString(16) && z.h >= 90) && v1.tx.some(x => /Toca «Listo» para guardar/.test(x)),
      '9 · Mis temas: con un tema más, «Listo» guarda esa selección (zona mg<máscara>, 90 px o más)');
    ok(v2.tx.some(x => x.indexOf('Son ' + (FAV.length + 2) + ': el máximo es ' + MAX) >= 0) && !v2.z.some(z => /^mg/.test(z.id)) && v2.tx.some(x => /resumen más del modelo/.test(x)) && !v3.z.some(z => /^mg/.test(z.id)) && v3.tx.includes('Marca al menos un tema.'),
      '9 · Mis temas: con más del máximo (' + MAX + ', por el costo) o con ninguno lo dice abajo y «Listo» queda apagado');
    if (CAPTURAS) { fs.writeFileSync(path.join(CAPTURAS, 'lectura-mis-temas.png'), Buffer.from(v1.r.png, 'base64')); fs.writeFileSync(path.join(CAPTURAS, 'lectura-mis-temas-tope.png'), Buffer.from(v2.r.png, 'base64')); fs.writeFileSync(path.join(CAPTURAS, 'lectura-indice-mis-temas.png'), Buffer.from(i0.r.png, 'base64')); }
    const g1 = post(c, { llave: L, op: 'accion', accion: 'lectura_temas', z: m1.toString(16) }), fav1 = JSON.parse(c.props.LECTURA_FAVORITOS || '[]');
    ok(g1.ok && /^Listo: 10 temas para la Lectura del sábado\.$/.test(g1.texto) && fav1.length === FAV.length + 1 && fav1.includes('ciencia') && ver('mt').tx.includes((FAV.length + 1) + ' de ' + MAX + ' marcados'),
      '9 · Mis temas: «Listo» (POST /accion lectura_temas) guarda los marcados y la pantalla los muestra');
    const g2 = post(c, { llave: L, op: 'accion', accion: 'lectura_temas', z: m2.toString(16) }), g3 = post(c, { llave: L, op: 'accion', accion: 'lectura_temas', z: (Math.pow(2, CAT.length) + 1).toString(16) }), g4 = post(c, { llave: L, op: 'accion', accion: 'lectura_temas', z: 'x1' }), g5 = post(c, { llave: L, op: 'accion', accion: 'lectura_temas', z: '0' });
    ok(!g2.ok && /máximo es 10/.test(g2.error) && !g3.ok && !g4.ok && !g5.ok && JSON.stringify(JSON.parse(c.props.LECTURA_FAVORITOS)) === JSON.stringify(fav1), '9 · Mis temas: más del máximo, un tema que no está en el catálogo, una máscara rara o ninguno: no se guarda nada');
    c.lecturaCfg_ = cfg0; }
  /* Solo el principal de hoy */
  const lista = JSON.parse(c.props.KINDLE_PANTALLAS); lista.forEach(x => { x.por = 'ana@prueba.test'; }); c.props.KINDLE_PANTALLAS = JSON.stringify(lista);
  const rc4 = post(c, { llave: L, vista: 'casa', girar: '0', nav: 'p1' }), a4 = post(c, { llave: L, op: 'accion', accion: 'casa', z: 'd0e', t: rc4.boleto }), m4 = post(c, { llave: L, op: 'accion', accion: 'musica', control: 'pausa' }), r4 = post(c, { llave: L, op: 'accion', accion: 'casa', z: 'actualizar' });
  ok(!a4.ok && a4.estado === 403 && !m4.ok && m4.estado === 403 && !r4.ok && r4.estado === 403 && c.casaDispPedidos.length === 1 && c.casaRevisiones.length === 2 && c.musicaPedidos.length === 0 && !rc4.revisar, '9 · una pantalla que no creó el administrador principal de hoy no manda Casa ni Música, ni pregunta el estado (403)');
  const fav4 = c.props.LECTURA_FAVORITOS, lt4 = post(c, { llave: L, op: 'accion', accion: 'lectura_temas', z: '3' });
  ok(!lt4.ok && lt4.estado === 403 && c.props.LECTURA_FAVORITOS === fav4, '9 · Mis temas: una pantalla que no es del administrador principal de hoy no guarda los temas');
  lista.forEach(x => { x.por = JUAN.email; }); c.props.KINDLE_PANTALLAS = JSON.stringify(lista);
  /* Música */
  const mu = post(c, { llave: L, op: 'accion', accion: 'musica', control: 'pausa' });
  ok(mu.ok && mu.texto === 'Listo: en pausa.' && JSON.stringify(c.musicaPedidos[0]) === '{"control":"pause"}', '9 · Música: pausa → musicaControl_({ control: pause }), nada más, y dice «Listo: en pausa.»');
  ok(post(c, { llave: L, op: 'accion', accion: 'musica', control: 'transfer' }).estado === 400 && post(c, { llave: L, op: 'accion', accion: 'musica', control: 'playlist' }).estado === 400 && c.musicaPedidos.length === 1, '9 · Música: transfer, playlist o cualquier otro control no existen aquí');
  for (let i = 0; i < 25; i++) post(c, { llave: L, op: 'accion', accion: 'musica', control: 'siguiente' });
  ok(c.musicaPedidos.length === 20, '9 · Música: como mucho 20 toques por minuto (' + c.musicaPedidos.length + ')');
  ok(post(c, { op: 'accion', accion: 'musica', control: 'pausa' }).estado === 401 && post(c, { llave: L, op: 'accion', accion: 'otra' }).estado === 400, '9 · sin llave nada; una acción que no existe, 400');
  /* Música y Familia: si algo falta, la pantalla dice qué y dónde se pone (arreglos del Kindle, 29-nov) */
  const c5 = caja({ ahora: LUNES, dia: '2026-11-30', sinCal: true }), L5 = c5.run('kindlePantallaCrearApi_(S_, {})', { S_: J }).llave;
  const tx5 = (v) => c5.run('kpDibujar_(V_, 1024, 758, Date.now(), { horizontal: true })', { V_: v }).textos.join(' | ');
  c5.spotifyEstado_ = () => ({ credenciales: false, conectado: false });
  ok(/Spotify no está conectado/.test(tx5('musica')) && /Client ID/.test(tx5('musica')) && !/(^|;)(play|pausa):/.test(post(c5, { llave: L5, vista: 'musica', girar: '0' }).zonas), '9 · Música sin Spotify: dice qué falta (Client ID y Secret en conexiones) y no pone botones');
  c5.spotifyEstado_ = () => ({ credenciales: true, conectado: true }); c5.musicaSonando_ = () => ({ error: 'reconectar' });
  ok(/Spotify pide volver a conectar/.test(tx5('musica')) && /Volver a conectar/.test(tx5('musica')), '9 · Música con el permiso de Spotify vencido: dice «volver a conectar» y dónde');
  c5.musicaSonando_ = () => { throw new Error('Service invoked too many times for one day: urlfetch.'); };
  ok(/El Hub está en pausa/.test(tx5('musica')), '9 · Música sin cupo de internet: lo dice (no «no funciona»)');
  ok(/Falta elegir el calendario «Nuestro ritmo»/.test(tx5('familia')) && /Ajustes → Kindle → Nuestro ritmo/.test(tx5('familia')), '9 · Familia sin calendario elegido: qué falta y dónde ponerlo');
  c5.props.KINDLE_RITMO_CAL = 'otro@group.prueba.test';
  ok(/El Hub ya no ve «Nuestro ritmo»/.test(tx5('familia')), '9 · Familia con un calendario que la cuenta del Hub ya no abre: pide volver a compartirlo');
  c5.CalendarApp.getCalendarById = () => { throw new Error('You do not have permission to call CalendarApp.getCalendarById'); };
  ok(/no tiene permiso de leer calendarios/.test(tx5('familia')), '9 · Familia sin permiso de Calendario en el Hub: lo dice');
  /* El robot kindle_vista_prueba: dibuja con los datos de verdad y dice qué falla, sin la imagen ni lo que dice */
  const pr = JSON.parse(c.run('JSON.stringify(kpVistaPrueba_("musica"))')), pf = JSON.parse(c5.run('JSON.stringify(kpVistaPrueba_("familia"))'));
  ok(pr.ok && pr.bytes > 1000 && pr.zonas.includes('pausa') && !('png' in pr) && !JSON.stringify(pr).includes('Clair') && pr.diagnostico.conectado === true, '9 · robot kindle_vista_prueba (musica): ok, bytes y zonas, sin la imagen ni el título');
  ok(pf.ok && pf.diagnostico.estado === 'permiso' && pf.diagnostico.calendario_puesto === true && !/@/.test(JSON.stringify(pf.diagnostico.detalle)), '9 · robot kindle_vista_prueba (familia): dice por qué no está el calendario');
  ok(!c.run('kpVistaPrueba_("nada")').ok && /kindle_vista_prueba/.test(leer(path.join(DIR, 'Código.js'))), '9 · robot: una vista que no existe no se dibuja; la acción está en el robot');
  const kx = sinComentarios(leer(path.join(DIR, 'kindleacciones.js'))), km = sinComentarios(leer(path.join(DIR, 'kindlemenu.js')));
  ok(!/frase|SpreadsheetApp|uf_\(|casaLeer_|casaEjecutar_|nombre:/.test(kx) && /casaDispEjecutar_\('Kindle \(KOReader\) · ' \+ d\.nombre, 'kindle', id, m\[2\]\)/.test(kx) && /\/\^d\(\\d\{1,2\}\)\(\[eamsrzx\]\|c\[0-7\]\)\$\//.test(kx), '9 · kindleacciones.js no toca frases, nombres de Google ni la hoja: solo casaDispEjecutar_ con el id que encontró en su boleto y la letra del control');
  ok(!['SpreadsheetApp', 'CalendarApp', 'PropertiesService', 'CacheService', 'uf_(', 'kdlHola_', 'casaLeer_', 'musicaSonando_', 'kpClima_', 'kpRitmo_'].some(x => km.indexOf(x) >= 0), '9 · kindlemenu.js no lee nada: dibuja lo que le dan');
  const w = sinComentarios(leer(path.join(RAIZ, 'kindle', 'worker', 'pantalla-puente.js')));
  ok(/url\.pathname === '\/accion'/.test(w) && /\^\(casa\|musica\|lectura_temas\|idioma\)\$/.test(w) && /campos\.z = \/\^\[0-9a-f\]\{1,5\}\$\/\.test/.test(w) && /\^\(anterior\|play\|pausa\|siguiente\)\$/.test(w) && /'X-Boleto'/.test(w) && /const CASA_Z_OK = \/\^\(d\\d\{1,2\}\(\[eamsrzx\]\|c\[0-7\]\)\|revisar\|actualizar\)\$\/;/.test(w) && /const CASA_NAV_OK = \/\^\(p\\d\|vista\|pgant\|pgsig\|col\\d\{1,2\}\)\$\/;/.test(w)
    && c.run('CASA_COLORES_').length === 8,
    '9 · Worker: POST /accion solo casa, música o «Listo» de Mis temas (lectura_temas: solo la máscara hexadecimal), con zonas y controles de la lista (los colores, solo c0…c7: los 8 de la paleta), X-Boleto de vuelta, y X-Kindle-Casa solo pestaña, vista, página o abrir colores');
}

/* 10 · Portadas oficiales (kindleportadas.js, 29-nov, Ronda 7): Open Library y Google Books de mentira */
{ const J = { email: JUAN.email }, c = caja({ ahora: SABADO });
  const L = c.run('kindlePantallaCrearApi_(S_, {})', { S_: J }).llave;
  const pedidos = []; let olCaido = false;
  const OL = u => {
    const p = u.searchParams, isbn = p.get('isbn'), t = String(p.get('title') || p.get('q') || '').toLowerCase();
    if (isbn === '9780140441185') return { docs: [{ title: 'Thus Spoke Zarathustra', author_name: ['Friedrich Nietzsche'], cover_i: 4004 }] };
    if (/epicteto/.test(t)) return p.get('q') ? { docs: [{ title: 'Enchiridion', author_name: ['Epictetus'], cover_i: 1001, edition_count: 120, language: ['eng', 'spa'] }] } : { docs: [] };
    if (/meditations/.test(t)) return { docs: [{ title: 'Meditations on First Philosophy', author_name: ['René Descartes'], cover_i: 999 }, { title: 'Meditations', author_name: ['Marcus Aurelius'], cover_i: 1002, edition_count: 300 }] };
    if (/meditaciones/.test(t)) return { docs: [{ title: 'Meditaciones metafísicas', author_name: ['René Descartes'], cover_i: 5 }, { title: 'Meditaciones', author_name: ['Marco Aurelio'], cover_i: 6, language: ['spa'] }] };
    if (/zaratustra/.test(t)) return { docs: [{ title: 'Thus Spoke Zarathustra', author_name: ['Friedrich Nietzsche'], cover_i: 7, edition_count: 500, language: ['eng'] }, { title: 'Así habló Zaratustra', author_name: ['Friedrich Nietzsche'], cover_i: 8, edition_count: 40, language: ['spa'] }] };
    if (/daily stoic/.test(t)) return { docs: [{ title: 'The Daily Stoic Journal', author_name: ['Ryan Holiday'] }] };   // sin portada
    if (/pre[aá]mbulo/.test(t)) return { docs: [{ title: 'Preamble to the Constitution', author_name: ['Nadie'], cover_i: 55 }] };
    return { docs: [] };
  };
  const GB = u => /daily stoic/i.test(u.searchParams.get('q') || '') ? { items: [{ id: 'ZzSinImagen1', volumeInfo: { title: 'The Daily Stoic Journal' } },
    { id: 'AbCdEf123456', volumeInfo: { title: 'The Daily Stoic Journal', subtitle: '366 Days of Writing and Reflection on the Art of Living', authors: ['Ryan Holiday', 'Stephen Hanselman'], imageLinks: { thumbnail: 'http://books.google.com/x' } } }] } : {};
  c.ufAll_ = l => l.map(x => { const u = new URL(x.url); pedidos.push(x.url);
    if (u.hostname === 'openlibrary.org') return olCaido ? { getResponseCode: () => 429, getContentText: () => 'lento' } : { getResponseCode: () => 200, getContentText: () => JSON.stringify(OL(u)) };
    if (u.hostname === 'www.googleapis.com') return { getResponseCode: () => 200, getContentText: () => JSON.stringify(GB(u)) };
    return { getResponseCode: () => 404, getContentText: () => '' }; });
  const FOTO = [{ id: 'p1a2b3c4d5', t: 'Epicteto Enquiridion', a: '' }, { id: 'p2a2b3c4d5', t: "Marcus Aurelius' Meditations", a: '' }, { id: 'p3a2b3c4d5', t: 'The Daily Stoic Journal', a: 'Ryan Holiday' },
    { id: 'p4a2b3c4d5', t: 'Thus Spoke Zarathustra', a: 'Friedrich Nietzsche', isbn: '978-0-14-044118-5' }, { id: 'p5a2b3c4d5', t: 'Preámbulo', a: '' }];
  const OTRAS = [{ id: 'p6a2b3c4d5', t: 'Meditaciones', a: 'Marco Aurelio' }, { id: 'p7a2b3c4d5', t: 'Así habló Zaratustra', a: 'Friedrich Nietzsche' }];
  const entrada = FOTO.concat(OTRAS).map(x => Object.assign({ ruta: '/mnt/us/documents/' + x.t + '.pdf', avance: 0.42, correo: 'ana@prueba.test' }, x))
    .concat([{ id: 'MAL id', t: 'Malo' }, { id: 'p8a2b3c4d5', t: '', a: 'Sin título' }, { id: 'p9a2b3c4d5', t: 'Raro', isbn: '9780140441186' }]);
  const pedir = (lista, o) => post(c, Object.assign({ llave: L, op: 'portadas', libros: JSON.stringify({ libros: lista }) }, o || {}));
  const r1 = pedir(entrada), img = {}; (r1.portadas || []).forEach(p => { img[p.id] = p.img; });
  ok(r1.ok && r1.portadas.length === 8 && img.p1a2b3c4d5 === 'ol:1001' && img.p2a2b3c4d5 === 'ol:1002' && img.p3a2b3c4d5 === 'gb:AbCdEf123456' && img.p4a2b3c4d5 === 'ol:4004',
    '10 · las de la foto: Enquiridion (Epicteto = Epictetus), Meditations (no la de Descartes), The Daily Stoic Journal (de Google: Open Library no tiene imagen) y Zarathustra por su ISBN (' + Object.values(img).filter(Boolean).length + ' de 8)');
  ok(img.p5a2b3c4d5 === '' && !r1.portadas.find(p => p.id === 'p5a2b3c4d5').error, '10 · «Preámbulo» no se parece a nada de lo hallado: sin portada (mejor la de respaldo que una equivocada)');
  ok(img.p6a2b3c4d5 === 'ol:6' && img.p7a2b3c4d5 === 'ol:8', '10 · con el autor manda: «Meditaciones» de Marco Aurelio, no las de Descartes; «Así habló Zaratustra» sale en su edición en español');
  ok(!('p8a2b3c4d5' in img) && !('MAL id' in img), '10 · ids malos o sin título no se buscan');
  const juntos = pedidos.join('\n');
  ok(!/mnt|\.pdf|0\.42|ruta|avance|correo|@|kdl_|p1a2b3c4d5/.test(decodeURIComponent(juntos)) && pedidos.every(u => /^https:\/\/(openlibrary\.org\/search\.json|www\.googleapis\.com\/books\/v1\/volumes)\?/.test(u)), '10 · a Open Library y Google Books van solo título, autor e ISBN (sin rutas, avance, correos, ids ni la llave)');
  ok(pedidos.some(u => /isbn=9780140441185/.test(u)) && !pedidos.some(u => /9780140441186/.test(u)) && !pedidos.some(u => /[?&]key=/.test(u)), '10 · el ISBN va solo si es de verdad (dígito de control); sin GOOGLE_BOOKS_LLAVE, Google sin llave');
  const n1 = pedidos.length, r2 = pedir(entrada);
  ok(pedidos.length === n1 && JSON.stringify(r2.portadas) === JSON.stringify(r1.portadas), '10 · la segunda vez todo sale de la caché del Hub (lo hallado y lo no hallado): ninguna búsqueda nueva');
  const guardadas = JSON.parse(c.props.KINDLE_PORTADAS || '{}');
  ok(Object.keys(guardadas).length === 6 && c.props.KINDLE_PORTADAS.length < 9000 && !/Epicteto|Meditations|Preámbulo/.test(c.props.KINDLE_PORTADAS), '10 · lo hallado queda en la propiedad KINDLE_PORTADAS (huella → img; sin títulos, menos de 9 KB)');
  delete c.cache[Object.keys(c.cache).find(k => /^kpo_/.test(k) && c.cache[k] === 'ol:1001')];
  const n2 = pedidos.length; pedir(FOTO.slice(0, 1));
  ok(pedidos.length === n2, '10 · lo hallado dura más que la caché de 6 h (sale de la propiedad)');
  pedir(FOTO.slice(0, 2), { forzar: '1' });
  ok(pedidos.length > n2, '10 · «Buscar portada otra vez» (forzar) busca de nuevo');
  const treinta = Array.from({ length: 30 }, (_, i) => ({ id: 'f' + String(i).padStart(9, '0'), t: 'Libro ' + i })), vueltas = [];
  for (let i = 0; i < 3; i++) { const n = pedidos.length; pedir(treinta, { forzar: '1' }); vueltas.push(pedidos.length - n); }
  ok(vueltas.join() === '80,80,0', '10 · como mucho 20 libros por pedido (4 búsquedas cada uno sin ISBN), y «forzar» tiene tope: 60 libros cada 10 min, después la caché (' + vueltas.join() + ')');
  /* Open Library no contesta (429): se prueba Google y lo que no se halló vuelve con error (no se guarda «no hay») */
  const c2 = caja({ ahora: SABADO }), L2 = c2.run('kindlePantallaCrearApi_(S_, {})', { S_: J }).llave;
  c2.ufAll_ = c.ufAll_; c2.props.GOOGLE_BOOKS_LLAVE = 'gb-llave-de-mentira'; olCaido = true;
  const n5 = pedidos.length;
  const r3 = post(c2, { llave: L2, op: 'portadas', libros: JSON.stringify({ libros: [FOTO[2], FOTO[4]] }) });
  const p3 = {}; r3.portadas.forEach(p => { p3[p.id] = p; });
  ok(p3.p3a2b3c4d5.img === 'gb:AbCdEf123456' && p3.p5a2b3c4d5.img === '' && p3.p5a2b3c4d5.error === true && !Object.keys(c2.cache).some(k => /^kpo_/.test(k) && c2.cache[k] === ''), '10 · si Open Library no contesta, se busca en Google; lo no hallado vuelve con error y no se anota como «no hay»');
  ok(pedidos.slice(n5).filter(u => /openlibrary/.test(u)).length === 2 && pedidos.slice(n5).filter(u => /googleapis/.test(u)).every(u => /&key=gb-llave-de-mentira$/.test(u)), '10 · tras un 429, Open Library no se vuelve a pedir en esa vuelta; con GOOGLE_BOOKS_LLAVE, Google la usa');
  olCaido = false;
  ok(post(c, { op: 'portadas', libros: JSON.stringify({ libros: FOTO }) }).estado === 401 && pedir('no es json').estado === 400, '10 · sin llave no hay nada; sin libros válidos, 400');
  ok(c.run('kpoPuntaje_({ t: "Cosmos", a: "Carl Sagan" }, { t: "Cosmos", a: ["Carl Sagan"] })') > 0.9 && c.run('kpoPuntaje_({ t: "Cosmos", a: "Carl Sagan" }, { t: "Cosmos", a: ["Otro Autor"] })') === 0
    && c.run('kpoPuntaje_({ t: "Dune", a: "" }, { t: "Dune Messiah", a: ["Frank Herbert"] })') < c.run('kpoPuntaje_({ t: "Dune", a: "" }, { t: "Dune", a: ["Frank Herbert"] })'), '10 · el puntaje: mismo título y autor arriba; otro autor, cero; el título exacto gana al parecido');
}


/* 11 · Perfil de cada llave (kindleperfil.js, 2-dic-2026, #1170 T1) */
{ const J = { email: JUAN.email };
  const post = (cc, x) => { Object.keys(cc.cache).filter(k => /^kp_min_/.test(k)).forEach(k => { delete cc.cache[k]; }); return postHub(cc, x); };   // sin el tope de 60 por minuto
  const LUNES = Date.UTC(2026, 10, 30, 18, 40), c = caja({ ahora: LUNES, dia: '2026-11-30' });
  const sinNombre = c.run('kindlePantallaCrearApi_(S_, { nombre: "K2", perfil: "familia" })', { S_: J }), raro = c.run('kindlePantallaCrearApi_(S_, { perfil: "invitado", perfil_nombre: "X" })', { S_: J });
  ok(!sinNombre.ok && /nombre corto/.test(sinNombre.error) && !raro.ok && !c.props.KINDLE_PANTALLAS, '11 · un Kindle de familia pide su nombre corto; un perfil que no existe no crea llave');
  const P = c.run('kindlePantallaCrearApi_(S_, { nombre: "Sala" })', { S_: J }), F = c.run('kindlePantallaCrearApi_(S_, { nombre: "Cuarto", perfil: "familia", perfil_nombre: "  <b>Mamá</b>  " })', { S_: J });
  const LP = P.llave, LF = F.llave, lista = c.run('kindlePantallaListaApi_(S_)', { S_: J }).pantallas;
  ok(P.pantalla.perfil.tipo === 'principal' && F.pantalla.perfil.tipo === 'familia' && F.pantalla.perfil.nombre === 'bMamá/b' && lista.length === 2 && lista.some(x => x.perfil.tipo === 'familia'),
    '11 · Ajustes → Kindle crea la llave con su perfil (principal, o familia con un nombre corto limpio) y la lista lo muestra');
  /* Lo que lee cada vista: Spacio solo para el principal. */
  let leidas = 0; const sp0 = c.kmSpacio_, sh0 = c.kpSpacioHoy_; c.kmSpacio_ = () => { leidas++; return sp0(); }; c.kpSpacioHoy_ = () => { leidas++; return sh0(); };
  const zonasIds = r => String(r.zonas || '').split(';').filter(Boolean).map(z => z.split(':')[0]);
  const dF = JSON.parse(c.props.KINDLE_PANTALLAS).find(x => x.nombre === 'Cuarto'), txF = (v, extra) => c.run('kpDibujar_(V_, 1024, 758, Date.now(), Object.assign({ horizontal: true, perfil: kpfPerfil_(D_) }, X_))', { V_: v, D_: dF, X_: extra || {} }).textos;
  const fs1 = post(c, { llave: LF, vista: 'spacio', girar: '0', cargando: 1 }), txs = txF('spacio', { mi_tablero: c.run('kmtVista_(D_)', { D_: dF }) }), fsP = fs1.png && leerPng(Buffer.from(fs1.png, 'base64'));
  ok(fs1.ok && fsP && fsP.ancho === 1024 && zonasIds(fs1).slice(0, 10).join() === 'inicio,libros,spacio,casa,musica,lectura,familia,enfoque,ciudades,ajustes' && txs.filter(t => t === 'Mi tablero').length === 1 && txs.includes('MI TABLERO') && txs.includes('con Alma')
    && !txs.includes('Spacio') && !txs.some(t => /LLEGADAS|SALIDAS|LIMPIEZAS|Brunelo|Flor|SPACIO/.test(t)) && leidas === 0,
    '11 · familia: la zona «spacio» del menú abre «Mi tablero» (menú y título; vacío, «Arma tu tablero con Alma»), sin un solo dato de Spacio y sin leerlos');
  const fi = post(c, { llave: LF, vista: 'tablero', girar: '0', cargando: 1 }), fiIds = zonasIds(fi), txi = txF('tablero');
  ok(fi.ok && !fiIds.includes('irspacio') && fiIds.includes('ircasa') && fiIds.includes('irmusica') && txi.includes('Mi tablero') && txi.includes('Casa') && !txi.some(t => /HOY EN SPACIO|LLEGADAS|LIMPIEZAS|^Spacio$/.test(t)) && leidas === 0,
    '11 · familia: el Inicio sin «Hoy en Spacio» (ni su zona) y con «Mi tablero» en el menú; Casa, Música y lo demás iguales');
  for (const v of ['casa', 'musica', 'lectura', 'familia', 'ciudades']) {
    const r = post(c, { llave: LF, vista: v, girar: '0' }), t = txF(v);
    ok(r.ok && t.includes('Mi tablero') && !t.includes('Spacio') && zonasIds(r).includes('spacio'), `11 · familia: ${v} se ve igual, con «Mi tablero» en el menú (misma zona)`);
  }
  /* La pantalla de bloqueo (de pie y con caché por minuto): la imagen del principal nunca le llega a la familia. */
  const bp = post(c, { llave: LP, modo: 'tablero' }), bf = post(c, { llave: LF, modo: 'tablero' }), hp = post(c, { llave: LP, modo: 'horizontal' }), hf = post(c, { llave: LF, modo: 'horizontal' });
  const txH = c.run('kpDibujar_("horizontal", 758, 1024, Date.now(), { perfil: kpfPerfil_(D_) })', { D_: dF }).textos;
  ok(bp.png && bf.png && bp.png !== bf.png && hp.png !== hf.png && txH.includes('TU SEMANA') && !txH.includes('HOY EN SPACIO') && leidas === 2,
    '11 · pantalla de bloqueo: Tablero y Mosaico horizontal de familia sin «Hoy en Spacio», aunque el principal ya dejó la suya en la caché');
  /* Ajustes: «Ver cómo se ve» con el id muestra la del perfil de ese Kindle. */
  const l1 = JSON.parse(c.props.KINDLE_PANTALLAS); l1.find(x => x.nombre === 'Cuarto').id = 'pfamilia'; c.props.KINDLE_PANTALLAS = JSON.stringify(l1);   // el reloj de la prueba está quieto: las dos llaves nacieron en el mismo milisegundo
  const mF = c.run('kindlePantallaMuestraApi_(S_, B_)', { S_: J, B_: { modo: 'tablero', id: 'pfamilia' } }), mP = c.run('kindlePantallaMuestraApi_(S_, B_)', { S_: J, B_: { modo: 'tablero' } });
  ok(mF.ok && mP.ok && mF.png === bf.png && mP.png === bp.png, '11 · Ajustes muestra cada Kindle como lo ve su perfil');
  c.kmSpacio_ = sp0; c.kpSpacioHoy_ = sh0;
  /* Casa y Música: compartidas. Mis temas: no cambia lo del principal. */
  const rc = post(c, { llave: LF, vista: 'casa', girar: '0', nav: 'p1' }), ac = post(c, { llave: LF, op: 'accion', accion: 'casa', z: 'd0e', t: rc.boleto }), am = post(c, { llave: LF, op: 'accion', accion: 'musica', control: 'pausa' });
  ok(/^[a-f0-9]{8}$/.test(rc.boleto) && ac.ok && am.ok && c.casaDispPedidos.length === 1 && c.musicaPedidos.length === 1, '11 · familia: Casa y Música funcionan (son compartidas)');
  c.props.LECTURA_FAVORITOS = JSON.stringify(['politica', 'fe']);
  const mt = post(c, { llave: LF, op: 'accion', accion: 'lectura_temas', z: '3' }), pidF = JSON.parse(c.props.KINDLE_PANTALLAS).find(x => x.nombre === 'Cuarto').id;
  ok(mt.ok && /2 temas/.test(mt.texto) && c.props.LECTURA_FAVORITOS === JSON.stringify(['politica', 'fe']) && JSON.parse(c.props['LECTURA_PERFIL_' + pidF] || '{}').fav.join() === 'renta,ia',
    '11 · familia: «Listo» de Mis temas guarda en SU perfil (#1170 T5) y la Lectura del principal no cambia');
  /* Una llave de familia que no creó el principal de hoy: mira, pero no manda nada. */
  const l2 = JSON.parse(c.props.KINDLE_PANTALLAS); l2.find(x => x.nombre === 'Cuarto').por = 'ana@prueba.test'; c.props.KINDLE_PANTALLAS = JSON.stringify(l2);
  const vf = post(c, { llave: LF, op: 'accion', accion: 'musica', control: 'pausa' });
  ok(!vf.ok && vf.estado === 403 && /principal de hoy/.test(vf.error) && c.musicaPedidos.length === 1 && post(c, { llave: LF, vista: 'casa', girar: '0' }).ok, '11 · una llave que no creó el principal de hoy no manda nada (403), aunque su perfil lo permita');
  /* Una llave vieja (sin perfil) es principal igual que antes. */
  const l3 = JSON.parse(c.props.KINDLE_PANTALLAS); delete l3.find(x => x.nombre === 'Sala').perfil; c.props.KINDLE_PANTALLAS = JSON.stringify(l3);
  const vs = post(c, { llave: LP, vista: 'spacio', girar: '0' }), vi = post(c, { llave: LP, vista: 'tablero', girar: '0' }), dP = l3.find(x => x.nombre === 'Sala');
  const txp = c.run('kpDibujar_("spacio", 1024, 758, Date.now(), { horizontal: true, perfil: kpfPerfil_(D_) })', { D_: dP }).textos, txpi = c.run('kpDibujar_("tablero", 1024, 758, Date.now(), { horizontal: true, perfil: kpfPerfil_(D_) })', { D_: dP }).textos;
  const vm1 = post(c, { llave: LP, op: 'accion', accion: 'musica', control: 'play' });
  ok(vs.ok && txp.includes('Spacio') && txp.includes('LLEGADAS') && !txp.includes('Mi tablero') && zonasIds(vi).includes('irspacio') && txpi.includes('HOY EN SPACIO') && vm1.ok && c.musicaPedidos.length === 2
    && c.run('kpfPerfil_(D_).tipo', { D_: dP }) === 'principal' && c.run('kpfPerfil_(D_).puede("lectura_temas")', { D_: dP }) && c.run('kindlePantallaListaApi_(S_)', { S_: J }).pantallas.find(x => x.nombre === 'Sala').perfil.tipo === 'principal',
    '11 · una llave vieja sin perfil es principal: Spacio, «Hoy en Spacio», Música y Mis temas como antes');
  ok(c.run('kpfPerfil_({ perfil: { tipo: "otro" } }).tipo') === 'familia' && c.run('kpfPerfil_({ perfil: "principal" }).ve("spacio")') === false,
    '11 · un perfil guardado raro cuenta como familia (nunca como principal)');
  /* Que el error no se pueda escribir: los permisos salen solo de kpfPerfil_ y el menú se dibuja siempre con el del perfil. */
  const otros = ['kindlepantalla.js', 'kindleacciones.js', 'kindlemenu.js', 'kindletablero.js', 'kindlerevista.js', 'kindlewidgets.js'].map(f => [f, sinComentarios(leer(path.join(DIR, f)))]);
  const malos = otros.filter(([, t]) => /kdlMusicaDeJuan_|kxDeJuan_|\bd\.perfil\b|\.por\b/.test(t)).map(([f]) => f);
  ok(!malos.length, '11 · solo kindleperfil.js decide quién ve Spacio y quién manda Casa, Música o Mis temas' + (malos.length ? ': también ' + malos.join(', ') + ' (usa kpfPerfil_(d))' : ''));
  let sinMenu = ''; try { c.run('ktMenu_(ktPincel_(kpLienzo_(1024, 758, 0)), "inicio")'); } catch (e) { sinMenu = String(e.message); }
  const anchoMenu = Math.max(c.run('ktPincel_(kpLienzo_(1024, 758, 0)).w("Mi tablero", "negra", 14)'), c.run('ktPincel_(kpLienzo_(1024, 758, 0)).w("Mi tablero", "medio", 14)'));
  ok(/menú del perfil/.test(sinMenu) && anchoMenu <= c.run('KT_MENU_W_') - 8, '11 · el menú no se dibuja sin el del perfil, y «Mi tablero» cabe en su columna (' + Math.round(anchoMenu) + ' px)');
  if (CAPTURAS) { fs.writeFileSync(path.join(CAPTURAS, 'familia-mi-tablero.png'), Buffer.from(fs1.png, 'base64')); fs.writeFileSync(path.join(CAPTURAS, 'familia-inicio.png'), Buffer.from(fi.png, 'base64')); fs.writeFileSync(path.join(CAPTURAS, 'familia-bloqueo-horizontal.png'), Buffer.from(hf.png, 'base64')); }
}

/* 12 · Emparejar el tablero desde el Kindle (kindleemparejar.js, 2-dic-2026, #1170 T2) */
{ const J = { email: JUAN.email }, OTRO = { email: 'otro@prueba.test' };
  const c = caja({ ahora: Date.UTC(2026, 11, 2, 15, 0), dia: '2026-12-02' });
  const sinTopes = () => Object.keys(c.cache).filter(k => /^kp_min_|^kpe_min_/.test(k)).forEach(k => { delete c.cache[k]; });
  const post = x => { sinTopes(); return postHub(c, x); };
  const PARTE = crypto.randomBytes(16).toString('hex');
  const malo = post({ op: 'emparejar_pedir', parte: 'xyz' }), p1 = post({ op: 'emparejar_pedir', parte: PARTE, llave: 'kdl_' + 'b'.repeat(64) });
  const LN = 'kdl_' + PARTE + p1.sal, cacheTxt = JSON.stringify(c.cache);
  ok(malo.estado === 400 && p1.ok && /^\d{6}$/.test(p1.codigo) && /^[a-f0-9]{32}$/.test(p1.sal) && p1.vence === 600 && p1.cada === 5 && !c.props.KINDLE_PANTALLAS && !cacheTxt.includes(PARTE) && !cacheTxt.includes(LN) && !cacheTxt.includes(p1.sal),
    '12 · pedir un código (sin llave): 6 dígitos, la sal de 128 bits una sola vez y 10 min; el Hub guarda solo la huella (ni la parte, ni la sal, ni la llave)');
  const e1 = post({ op: 'emparejar_estado', llave: LN }), e2 = post({ op: 'emparejar_estado', llave: 'kdl_' + 'e'.repeat(64) }), e3 = post({ op: 'emparejar_estado', llave: 'no' });
  const v1 = post({ llave: LN, vista: 'tablero', girar: '0' }), v2 = post({ llave: LN, op: 'accion', accion: 'musica', control: 'pausa' });
  ok(e1.ok && e1.estado === 'esperando' && e1.codigo === p1.codigo && e2.estado === 'vencido' && e3.estado === 401 && v1.estado === 401 && !v1.png && v2.estado === 401 && c.musicaPedidos.length === 0,
    '12 · el Kindle pregunta con la llave que armó: «esperando» (otra llave: «vencido»); hasta que lo aprueban esa llave no ve ni hace nada (401)');
  /* Aprobar: solo el principal, con la consulta antes y con un perfil válido. */
  const a0 = c.run('kindlePantallaAprobarApi_(S_, B_)', { S_: J, B_: { codigo: p1.codigo, perfil: 'familia', perfil_nombre: 'Ana' } });
  const q0 = c.run('kindlePantallaConsultarApi_(S_, B_)', { S_: OTRO, B_: { codigo: p1.codigo } }), q1 = c.run('kindlePantallaConsultarApi_(S_, B_)', { S_: J, B_: { codigo: '000000' } });
  const q2 = c.run('kindlePantallaConsultarApi_(S_, B_)', { S_: J, B_: { codigo: p1.codigo.slice(0, 3) + ' ' + p1.codigo.slice(3) } });
  post({ op: 'emparejar_estado', llave: LN }); post({ op: 'emparejar_estado', llave: LN });   // el Kindle sigue preguntando: no borra la consulta
  const a1 = c.run('kindlePantallaAprobarApi_(S_, B_)', { S_: OTRO, B_: { codigo: p1.codigo, perfil: 'principal' } }), a2 = c.run('kindlePantallaAprobarApi_(S_, B_)', { S_: J, B_: { codigo: p1.codigo, perfil: 'familia' } });
  ok(!a0.ok && a0.consultar && !q0.ok && !q1.ok && /no existe o ya venció/.test(q1.error) && q2.ok && q2.codigo === p1.codigo && /^\d{1,2}:\d\d [ap]\. m\.$/.test(q2.pidio) && q2.esperando === true && !a1.ok && !a2.ok && /nombre corto/.test(a2.error) && !c.props.KINDLE_PANTALLAS,
    '12 · aprobar: solo el principal, con la consulta antes (cuándo lo pidió y si el Kindle espera) y un perfil válido; lo demás no crea nada');
  const a3 = c.run('kindlePantallaAprobarApi_(S_, B_)', { S_: J, B_: { codigo: p1.codigo, nombre: 'Kindle de Ana', perfil: 'familia', perfil_nombre: 'Ana' } });
  const guardadas = JSON.parse(c.props.KINDLE_PANTALLAS || '[]'), dA = guardadas[0] || {};
  const q3 = c.run('kindlePantallaConsultarApi_(S_, B_)', { S_: J, B_: { codigo: p1.codigo } }), a4 = c.run('kindlePantallaAprobarApi_(S_, B_)', { S_: J, B_: { codigo: p1.codigo, perfil: 'principal' } });
  ok(a3.ok && a3.pantalla.perfil.tipo === 'familia' && a3.pantalla.perfil.nombre === 'Ana' && a3.pantalla.nombre === 'Kindle de Ana' && guardadas.length === 1 && dA.huella === c.run('kpHuella_(L_)', { L_: LN }) && dA.por === JUAN.email
    && !c.props.KINDLE_PANTALLAS.includes(LN) && !q3.ok && !a4.ok && !Object.keys(c.cache).some(k => k.includes(p1.codigo)),
    '12 · aprobado: la pantalla queda con su perfil y solo la huella de la llave; el código ya no sirve (ni para consultar ni para aprobar otra vez)');
  const e4 = post({ op: 'emparejar_estado', llave: LN }), v3 = post({ llave: LN, vista: 'spacio', girar: '0', cargando: 1 });
  ok(e4.ok && e4.estado === 'listo' && /(^|;)spacio:Mi%20tablero(;|$)/.test(e4.menu) && /(^|;)musica:M%C3%BAsica(;|$)/.test(e4.menu) && !/marca:/.test(e4.menu) && v3.ok && v3.png && v3.menu === e4.menu,
    '12 · el Kindle oye «listo» con el menú de su perfil («Mi tablero», sin la marca Spacio) y desde ya su llave abre las pantallas (que traen el mismo menú)');
  const PP = crypto.randomBytes(16).toString('hex'), pp = post({ op: 'emparejar_pedir', parte: PP });
  c.run('kindlePantallaConsultarApi_(S_, B_)', { S_: J, B_: { codigo: pp.codigo } });
  const ap = c.run('kindlePantallaAprobarApi_(S_, B_)', { S_: J, B_: { codigo: pp.codigo, nombre: 'Sala' } }), ep = post({ op: 'emparejar_estado', llave: 'kdl_' + PP + pp.sal });
  ok(ap.ok && ap.pantalla.perfil.tipo === 'principal' && ep.estado === 'listo' && /(^|;)spacio:Spacio(;|$)/.test(ep.menu) && /(^|;)marca:Spacio$/.test(ep.menu), '12 · aprobado como «Tuyo»: principal, con Spacio y la marca');
  /* Los topes: el pedido no lleva llave. */
  const c2 = caja({ ahora: Date.UTC(2026, 11, 2, 15, 0) }), pedir2 = () => { Object.keys(c2.cache).filter(k => /^kp_min_/.test(k)).forEach(k => { delete c2.cache[k]; }); return postHub(c2, { op: 'emparejar_pedir', parte: crypto.randomBytes(16).toString('hex') }); };
  const rmin = []; for (let i = 0; i < 13; i++) rmin.push(pedir2());
  Object.keys(c2.cache).filter(k => /^kpe_min_/.test(k)).forEach(k => { delete c2.cache[k]; });
  const resto = pedir2();
  ok(rmin.slice(0, 10).every(r => r.ok) && rmin[10].estado === 429 && /muchos Kindle esperando/.test(rmin[10].error) && rmin[12].estado === 429 && /muchos códigos/.test(rmin[12].error) && resto.estado === 429 && /muchos Kindle esperando/.test(resto.error),
    '12 · topes: 10 códigos esperando a la vez y 12 pedidos por minuto (después, 429 sin guardar nada)');
  const c3 = caja({ ahora: Date.UTC(2026, 11, 2, 15, 0) }), P3 = crypto.randomBytes(16).toString('hex');
  const r3 = postHub(c3, { op: 'emparejar_pedir', parte: P3 }), L3 = 'kdl_' + P3 + r3.sal;
  let ult = null; for (let i = 0; i < 201; i++) { Object.keys(c3.cache).filter(k => /^kp_min_/.test(k)).forEach(k => { delete c3.cache[k]; }); ult = postHub(c3, { op: 'emparejar_estado', llave: L3 }); }
  ok(ult.estado === 'vencido' && !c3.run('kindlePantallaConsultarApi_(S_, B_)', { S_: J, B_: { codigo: r3.codigo } }).ok, '12 · tope de preguntas: a las 200 de un mismo código, el código vence');
  /* 2-dic-2026 · Un Kindle, un lugar: la misma parte que pide otro código deja libre el de antes (nunca llena el cupo sola). */
  const c4 = caja({ ahora: Date.UTC(2026, 11, 2, 15, 0) }), P4 = crypto.randomBytes(16).toString('hex'), pedir4 = parte => { Object.keys(c4.cache).filter(k => /^kp_min_|^kpe_min_/.test(k)).forEach(k => { delete c4.cache[k]; }); return postHub(c4, { op: 'emparejar_pedir', parte }); };
  const r4 = []; for (let i = 0; i < 7; i++) r4.push(pedir4(P4));
  const ult4 = r4[6], vivos4 = c4.run('kpeEsperando_(Date.now())'), otro4 = pedir4(crypto.randomBytes(16).toString('hex'));
  const viejo4 = postHub(c4, { op: 'emparejar_estado', llave: 'kdl_' + P4 + r4[0].sal }), nuevo4 = postHub(c4, { op: 'emparejar_estado', llave: 'kdl_' + P4 + ult4.sal });
  ok(r4.every(r => r.ok) && vivos4.length === 1 && vivos4[0].c === ult4.codigo && otro4.ok && viejo4.estado === 'vencido' && nuevo4.estado === 'esperando' && nuevo4.codigo === ult4.codigo && !JSON.stringify(c4.cache).includes(P4),
    '12 · la misma parte pide otro código 7 veces: ocupa UN lugar (el de antes se olvida), otro Kindle sigue pudiendo pedir y el Hub nunca guarda la parte');
  /* Cualquier código en cualquier tarjeta: el número dice de quién es (kdlCodigoLibre_) y una sola puerta lo manda a su camino. */
  const c5 = caja({ ahora: Date.UTC(2026, 11, 2, 15, 0) }), P5 = crypto.randomBytes(16).toString('hex'), r5 = postHub(c5, { op: 'emparejar_pedir', parte: P5 });
  const vq = c5.run('kindleCodigoConsultarApi_(S_, B_)', { S_: J, B_: { codigo: r5.codigo } });   // escrito en «Aprobar un Kindle»
  const va = c5.run('kindleCodigoAprobarApi_(S_, B_)', { S_: J, B_: { codigo: r5.codigo, nombre: 'Sala', otro_navegador: false } });
  const ve = postHub(c5, { op: 'emparejar_estado', llave: 'kdl_' + P5 + r5.sal });
  ok(vq.ok && vq.tablero === true && vq.equipo === 'Kindle con el tablero' && vq.otro === false && vq.azar === 'crypto' && /^\d{1,2}:\d\d [ap]\. m\.$/.test(vq.pidio) && va.ok && va.tablero === true && va.dispositivo.nombre === 'Sala'
    && va.pantalla.perfil.tipo === 'principal' && ve.estado === 'listo' && c5.navegador.length === 0,
    '12 · el código del tablero escrito en «Aprobar un Kindle»: se consulta y se aprueba (perfil «Tuyo») y el Kindle oye «listo»');
  const NAV = '246802'; c5.cache['kdl_cod_' + NAV] = JSON.stringify({ huella: 'a'.repeat(64), ts: Date.UTC(2026, 11, 2, 14, 59), equipo: 'Kindle', azar: 'crypto' });
  const nq = c5.run('kindleCodigoConsultarApi_(S_, B_)', { S_: J, B_: { codigo: '246 802' } }), na = c5.run('kindleCodigoAprobarApi_(S_, B_)', { S_: J, B_: { codigo: NAV, nombre: 'Cuarto', perfil: 'principal' } });
  const nx = c5.run('kindleCodigoConsultarApi_(S_, B_)', { S_: J, B_: { codigo: '135791' } }), libre = c5.run('kdlCodigoLibre_(kpeCache_(), X_)', { X_: NAV }) === false && c5.run('kdlCodigoLibre_(kpeCache_(), X_)', { X_: r4[0].codigo }) === true;
  ok(nq.ok && nq.tablero === false && na.ok && na.tablero === false && JSON.stringify(c5.navegador) === JSON.stringify([['consultar', '246 802'], ['aprobar', NAV]]) && !nx.ok && /no existe o ya venció/.test(nx.error) && libre,
    '12 · el código del navegador escrito en «Tablero del Kindle» va al camino del navegador; uno que no es de nadie dice «no existe»; un código tomado en un camino no sale en el otro');
  const cod12 = leer(path.join(DIR, 'Código.js')), kdl12 = sinComentarios(leer(path.join(DIR, 'kindle.js'))), kpe12 = sinComentarios(leer(path.join(DIR, 'kindleemparejar.js')));
  ok(/case 'kindleConsultar': return json_\(kindleCodigoConsultarApi_\(ses, body\)\)/.test(cod12) && /case 'kindleAprobar': return json_\(kindleCodigoAprobarApi_\(ses, body\)\)/.test(cod12)
    && /case 'kindlePantallaConsultar': return json_\(kindleCodigoConsultarApi_\(ses, body\)\)/.test(cod12) && /case 'kindlePantallaAprobar': return json_\(kindleCodigoAprobarApi_\(ses, body\)\)/.test(cod12)
    && !/json_\(kindle(Pantalla)?(Consultar|Aprobar)Api_/.test(cod12) && /if \(kdlCodigoLibre_\(cache, x6\)\) nuevo = x6/.test(kdl12) && /if \(kdlCodigoLibre_\(cache, x6\)\) codigo = x6/.test(kpe12),
    '12 · las dos tarjetas de Ajustes → Kindle pasan por la misma puerta (kindleCodigoConsultarApi_ y kindleCodigoAprobarApi_; no llames directo a la de un camino) y los dos caminos eligen el código con kdlCodigoLibre_');
  const fuente = sinComentarios(leer(path.join(DIR, 'kindleemparejar.js')));
  ok(!/e\.parameter|console\.[a-z]+\([^)]*(llave|parte|sal)\b/.test(fuente) && (fuente.match(/put\('kpe_cod_'/g) || []).length === 1 && (fuente.match(/llavesAdmin_\(ses\)/g) || []).length === 2,
    '12 · el código: nunca la URL ni un registro con la llave, la parte o la sal; lo del código se escribe una vez (la pregunta del Kindle no pisa la consulta); Ajustes pide el principal');
}

/* 13 · La configuración en el celular (kindlebienvenida.js, kindleqr.js; 2-dic-2026, #1170 T4) */
{ const J = { email: JUAN.email }, H = Date.UTC(2026, 11, 2, 18, 0), c = caja({ ahora: H, dia: '2026-12-02' });
  const post = x => { Object.keys(c.cache).filter(k => /^kp_min_/.test(k)).forEach(k => { delete c.cache[k]; }); return postHub(c, x); };
  const api = b => { Object.keys(c.cache).filter(k => /^kb_(abrir|n)_/.test(k)).forEach(k => { delete c.cache[k]; }); return c.run('kindleBienvenidaApi_(B_)', { B_: Object.assign({ kindleBienvenida: 1 }, b) }); };
  const sha = m => crypto.createHash('sha256').update(m.map(r => r.join('')).join('\n')).digest('hex').slice(0, 16);
  const bol = hu => (JSON.parse(c.props.KINDLE_BOLETOS || '{}')[hu] || {}).b;   // el boleto sin usar de esa huella (no vence)
  /* El QR: el de la norma (las matrices las leyeron jsQR y ZXing al escribir esto: si cambian, que alguien las vuelva a
     leer). 16-dic-2026: corrección H (todos nuestros QR llevan arte, Decisión 066) y la máscara que no deja un falso
     buscador entre los datos; por eso cambiaron las huellas (antes, corrección M: 850029767ef6f8f9 y 15c53ebe74e54b2f). */
  ok(sha(c.run('kqrMatriz_("https://hub.spacioam.com/alma/kindle-bienvenida.html#b=0123456789abcdef01234567")')) === 'd9376d7df16dbe22' && sha(c.run('kqrMatriz_(X_)', { X_: 'a'.repeat(119) })) === 'bbdb9ee174648467',
    '13 · el QR del Hub es el de siempre (versión 8 y versión 10 con corrección H, leídos con decodificadores de verdad)');
  { let largo = null; try { largo = c.run('kqrMatriz_(X_)', { X_: 'a'.repeat(120) }); } catch (e) {}
    ok(!largo, '13 · un texto de más de 119 bytes no se dibuja en el Kindle (con corrección H no cabe: mejor un error que un QR sin margen)'); }
  let jsqr = null; for (const r of [process.env.JSQR, 'jsqr'].filter(Boolean)) { try { jsqr = require(r); break; } catch (e) {} }
  if (process.env.JSQR && !jsqr) ok(false, 'JSQR apunta a un decodificador que no cargó (' + process.env.JSQR + '): en el trabajo «qr-arte» el QR del Kindle se lee de verdad');
  const P = c.run('kindlePantallaCrearApi_(S_, { nombre: "Sala" })', { S_: J }), F = c.run('kindlePantallaCrearApi_(S_, { nombre: "Cuarto", perfil: "familia", perfil_nombre: "Ana" })', { S_: J }), G = c.run('kindlePantallaCrearApi_(S_, { nombre: "Otro", perfil: "familia", perfil_nombre: "Bea" })', { S_: J });
  const lista = JSON.parse(c.props.KINDLE_PANTALLAS), dF = lista.find(x => x.nombre === 'Cuarto'), dG = lista.find(x => x.nombre === 'Otro');
  ok(new Set(lista.map(x => x.id)).size === 3 && dF.id !== dG.id, '13 · cada pantalla tiene su id (también en el mismo milisegundo): es el pid de su Lectura');
  const vf = post({ llave: F.llave, vista: 'configurar', girar: '0', cargando: 1 }), b1 = bol(dF.huella), img = vf.png && leerPng(Buffer.from(vf.png, 'base64'));
  const mz = c.run('kqrMatriz_(U_)', { U_: c.KB_PAGINA_ + b1 }), n = mz.length, m = Math.floor(368 / (n + 8)), tot = m * (n + 8), x0 = Math.round(830 - tot / 2), y0 = Math.round(372 - tot / 2);
  let iguales = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = img.px[(y0 + (y + 4) * m + (m >> 1)) * img.ancho + x0 + (x + 4) * m + (m >> 1)]; if ((v < 128) === !!mz[y][x]) iguales++; }
  let leido = null; if (jsqr && img) { const rgba = new Uint8ClampedArray(img.ancho * img.alto * 4); for (let i = 0; i < img.px.length; i++) { rgba[4 * i] = rgba[4 * i + 1] = rgba[4 * i + 2] = img.px[i]; rgba[4 * i + 3] = 255; } const q = jsqr(rgba, img.ancho, img.alto); leido = q && q.data; }
  ok(vf.ok && img && img.ancho === 1024 && /^[a-f0-9]{24}$/.test(b1) && iguales === n * n && (!jsqr || leido === 'https://hub.spacioam.com/alma/kindle-bienvenida.html#b=' + b1),
    '13 · un Kindle de familia ve en «configurar» el QR de la página con su boleto (cada módulo en su lugar' + (jsqr ? ', y jsQR lo lee' : '') + ')');
  const tx = c.run('kpDibujar_("configurar", 1024, 758, Date.now(), { horizontal: true, perfil: kpfPerfil_(D_), configurar: kbVista_(D_) })', { D_: dF }).textos.join(' · ');
  const vf2 = post({ llave: F.llave, vista: 'configurar', girar: '0' });
  ok(/Configura tu Kindle/.test(tx) && /Este Kindle: Ana/.test(tx) && !/http|spacio|[a-f0-9]{16}/i.test(tx) && vf2.ok && bol(dF.huella) === b1 && !Object.values(c.cache).some(v => String(v).includes(F.llave)),
    '13 · la pantalla dice qué hacer en 3 pasos, nunca escribe la dirección, el boleto ni «Spacio»; repintar muestra el mismo boleto; la llave no queda en la caché');
  const vp = post({ llave: P.llave, vista: 'configurar', girar: '0' }), txp = c.run('kpDibujar_("configurar", 1024, 758, Date.now(), { horizontal: true, perfil: kpfPerfil_(D_), configurar: kbVista_(D_) })', { D_: lista.find(x => x.nombre === 'Sala') }).textos.join(' ');
  ok(vp.ok && /para un Kindle de familia/.test(txp) && !bol(lista.find(x => x.nombre === 'Sala').huella), '13 · el Kindle del principal no recibe QR (lo suyo se cambia en la app de Alma)');
  /* La página: el boleto una vez → la sesión; nada del negocio */
  const a1 = api({ accion: 'abrir', boleto: b1 }), a2 = api({ accion: 'abrir', boleto: b1 }), a3 = api({ accion: 'abrir', boleto: 'f'.repeat(24) }), a4 = api({ accion: 'abrir', boleto: '../x' });
  const txt = JSON.stringify(a1);
  ok(a1.ok && /^[a-f0-9]{40}$/.test(a1.sesion) && a1.kindle.nombre === 'Ana' && a1.lectura.temas.length >= 10 && Object.keys(a1).sort().join() === 'kindle,lectura,ok,sesion,vence'
    && !/huella|llave|kdl_|@|\bspacio|\bSala\b|\bBea\b/i.test(txt.replace(a1.sesion, '')) && bol(dF.huella) !== b1 && JSON.parse(c.props.KINDLE_BOLETOS)[dF.huella].c > 0 && !Object.values(c.cache).some(v => String(v).includes(a1.sesion)),
    '13 · abrir: el boleto se cambia por una sesión de la página (el Hub guarda solo su huella) y la página ve solo el nombre corto y su Lectura');
  ok(!a2.ok && a2.vencido && /ya se usó\./.test(a2.error) && !/venci/.test(a2.error) && !a3.ok && a3.vencido && !a4.ok, '13 · el boleto es de un solo uso; uno inventado o mal formado no abre nada');
  const vf3 = post({ llave: F.llave, vista: 'configurar', girar: '0' }), b2 = bol(dF.huella);
  const tx3 = c.run('kpDibujar_("configurar", 1024, 758, Date.now(), { horizontal: true, perfil: kpfPerfil_(D_), configurar: kbVista_(D_) })', { D_: dF }).textos;
  ok(vf3.ok && b2 && b2 !== b1 && tx3.includes('Así quedó tu Kindle') && tx3.some(t => /^TUS TEMAS DE LECTURA · \d+$/.test(t)) && tx3.includes('¿Quieres cambiar algo?') && tx3.includes('Escanéalo con el celular. Sirve una vez.')
    && !tx3.some(t => /Configura tu Kindle|venc|http|[a-f0-9]{16}/i.test(t)),
    '13 · usado el boleto, el Kindle muestra «Así quedó tu Kindle» (sus temas, fuentes, libros y Mi tablero) y un QR nuevo de un solo uso para cambiarla');
  { const img3 = leerPng(Buffer.from(vf3.png, 'base64')); let leido3 = null;
    if (jsqr) { const rgba = new Uint8ClampedArray(img3.ancho * img3.alto * 4); for (let i = 0; i < img3.px.length; i++) { rgba[4 * i] = rgba[4 * i + 1] = rgba[4 * i + 2] = img3.px[i]; rgba[4 * i + 3] = 255; } const q = jsqr(rgba, img3.ancho, img3.alto); leido3 = q && q.data; }
    ok(!jsqr || leido3 === 'https://hub.spacioam.com/alma/kindle-bienvenida.html#b=' + b2, '13 · el QR para cambiarla se lee' + (jsqr ? ' (jsQR)' : ' (sin jsQR aquí)')); }
  const reloj = c.run('Date'); c.run('Date = class extends reloj { constructor(...a) { if (a.length) super(...a); else super(' + (H + 40 * 86400000) + '); } static now() { return ' + (H + 40 * 86400000) + '; } }', { reloj });
  const a5 = api({ accion: 'abrir', boleto: b2 }); c.run('Date = reloj', { reloj });
  ok(a5.ok && /^[a-f0-9]{40}$/.test(a5.sesion), '13 · el boleto no vence: 40 días después todavía abre (una vez)');
  /* La sesión cambia solo la Lectura de ESE Kindle */
  c.props.LECTURA_FAVORITOS = JSON.stringify(['politica', 'fe']);
  const t1 = api({ accion: 'temas', sesion: a1.sesion, temas: ['ciencia', 'cultura', 'inventado'] }), t0 = api({ accion: 'temas', sesion: a1.sesion, temas: [] }), sx = api({ accion: 'temas', sesion: 'a'.repeat(40), temas: ['fe'] });
  ok(t1.ok && t1.guardado === 2 && JSON.parse(c.props['LECTURA_PERFIL_' + dF.id]).fav.join() === 'ciencia,cultura' && !c.props['LECTURA_PERFIL_' + dG.id] && c.props.LECTURA_FAVORITOS === JSON.stringify(['politica', 'fe'])
    && t1.lectura.temas.filter(t => t.marcado).length === 2 && !t0.ok && !sx.ok && sx.vencido,
    '13 · con la sesión, «temas» guarda en el perfil de ESE Kindle (ni en otro Kindle de familia ni en la Lectura del principal); sin sesión válida, nada');
  { const vr = post({ llave: F.llave, vista: 'configurar', girar: '0' }), txr = c.run('kpDibujar_("configurar", 1024, 758, Date.now(), { horizontal: true, perfil: kpfPerfil_(D_), configurar: kbVista_(D_) })', { D_: dF }).textos;
    const nombres = t1.lectura.temas.filter(t => t.marcado).map(t => t.nombre);
    ok(vr.ok && txr.includes('TUS TEMAS DE LECTURA · 2') && nombres.every(n => txr.includes(n)) && txr.includes('TUS FUENTES · 0') && txr.includes('Todavía no creas tu carpeta.') && txr.includes('Todavía no lo armas.'),
      '13 · «Así quedó tu Kindle» muestra los temas que eligió (como etiquetas) y lo que le falta');
    if (CAPTURAS) fs.writeFileSync(path.join(CAPTURAS, 'familia-tu-configuracion.png'), Buffer.from(vr.png, 'base64')); }
  { const antes = c.run('kbVista_(D_)', { D_: dG }).configurado, guardado = c.props['LECTURA_PERFIL_' + dG.id];
    c.props['LECTURA_PERFIL_' + dG.id] = JSON.stringify({ fav: ['ciencia'], fuentes: [] });
    const vg = c.run('kbVista_(D_)', { D_: dG });
    ok(!antes && vg.configurado && vg.resumen.temas.length === 1, '13 · un Kindle que ya había elegido temas antes de este cambio (sin código usado) ve «Así quedó tu Kindle»');
    if (guardado === undefined) delete c.props['LECTURA_PERFIL_' + dG.id]; else c.props['LECTURA_PERFIL_' + dG.id] = guardado; }
  const fz = api({ accion: 'fuente', sesion: a1.sesion, url: 'https://sinfeed.prueba.test/' }), ver = api({ accion: 'ver', sesion: a1.sesion });
  ok(!fz.ok && /RSS/.test(fz.error) && ver.ok && ver.lectura.fuentes.length === 0, '13 · una fuente se prueba antes de guardarse: si no es un RSS (ni anuncia uno), no entra');
  c.run('kindlePantallaRevocarApi_(S_, { id: I_ })', { S_: J, I_: dF.id });
  const rv = api({ accion: 'ver', sesion: a1.sesion });
  ok(!rv.ok && rv.vencido && /ya no está aprobado/.test(rv.error), '13 · revocar el Kindle en Ajustes corta la página enseguida');
  /* La página: sin menú ni login del Hub, nada del negocio, el boleto solo después de «#» */
  const pag = leer(path.join(RAIZ, 'alma', 'kindle-bienvenida.html')), visible = pag.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ');
  ok(!/sa-nav\.js|alma-client\.js|sa-chat|login|contraseña|localStorage/i.test(pag) && !/spacio|huésped|reserva/i.test(visible) && /history\.replaceState/.test(pag) && /location\.hash/.test(pag) && !/location\.search/.test(pag)
    && /kindleBienvenida/.test(pag) && [1, 2, 3, 4, 5].every(i => pag.includes('id="paso-' + i + '"')) && pag.includes('Abrir mi carpeta') && !/Muy pronto/.test(pag) && pag.includes('Empezar la asesoría')
    && /body\.kindleBienvenida && !body\.hub/.test(leer(path.join(DIR, 'Código.js'))),
    '13 · la página: 5 pasos, sin menú, login ni nada del negocio; el boleto se lee de «#» y se borra de la dirección; el Hub la atiende sin sesión');
  const kp = sinComentarios(leer(path.join(DIR, 'kindlepantalla.js')));
  ok(/lectura: dib === 'lectura' \? \{ nav: [^}]*perfil: pf \}/.test(kp) && /lecturaParaKindle_\([^\n]*kpfPerfil_\(d\)\)/.test(kp) && /lecturaFotoUrl_\([^\n]*kpfPerfil_\(d\)\)/.test(kp) && /lecturaMapa_\(kpfPerfil_\(d\)\)/.test(kp),
    '13 · la Lectura de cada llave es la de su perfil: tablero, EPUB, fotos y mapa (#1170 T5)');
  if (CAPTURAS) fs.writeFileSync(path.join(CAPTURAS, 'familia-configurar.png'), Buffer.from(vf.png, 'base64'));
}

/* 14 · Mi tablero (kindlemitablero.js; 2-dic-2026, #1170 T6) */
{ const J = { email: JUAN.email }, H = Date.UTC(2026, 11, 2, 18, 0), c = caja({ ahora: H, dia: '2026-12-02', zona: 'America/Guatemala' });
  const post = x => { Object.keys(c.cache).filter(k => /^kp_min_/.test(k)).forEach(k => { delete c.cache[k]; }); return postHub(c, x); };
  const api = b => { Object.keys(c.cache).filter(k => /^kb_(abrir|n)_/.test(k)).forEach(k => { delete c.cache[k]; }); return c.run('kindleBienvenidaApi_(B_)', { B_: Object.assign({ kindleBienvenida: 1 }, b) }); };
  /* Un Google Sheets de mentira: hojas con pestañas, filas, protección y editores; anota qué se abre y qué se crea. */
  const hojas = {}; let nHojas = 0; c.abiertas = []; c.creadas = 0; c.googleCae = false;
  const hojaFalsa = nombre => {
    const id = 'hoja' + (++nHojas) + 'x'.repeat(28), tabs = {}, editores = [];
    const pestana = n => { const t = { n, filas: [], congeladas: 0, prot: null,
      setName(x) { delete tabs[t.n]; t.n = x; tabs[x] = t; return t; }, getLastRow: () => t.filas.length,
      getRange: (r, col, nr, nc) => ({ setValues(v) { v.forEach((f, i) => { t.filas[r - 1 + i] = f.slice(); }); }, getValues: () => t.filas.slice(r - 1, r - 1 + nr).map(f => f.slice(col - 1, col - 1 + nc)) }),
      setFrozenRows(k) { t.congeladas = k; }, clear() { t.filas = []; },
      protect() { t.prot = { desc: '', eds: ['ana@prueba.test'], setDescription(d) { this.desc = d; return this; }, getEditors() { return this.eds; }, removeEditors() { this.eds = []; }, canDomainEdit: () => false }; return t.prot; } };
      tabs[n] = t; return t; };
    pestana('Hoja 1');
    const ss = { id, nombre, tabs, editores, getId: () => id, getUrl: () => 'https://docs.google.com/spreadsheets/d/' + id + '/edit', getSheetByName: n => tabs[n] || null, getSheets: () => Object.values(tabs),
      insertSheet: n => pestana(n), addEditor: e => { if (/rechazo/.test(e)) throw new Error('no'); editores.push(e); }, removeEditor: e => { editores.splice(editores.indexOf(e), 1); }, getSpreadsheetTimeZone: () => 'America/Guatemala' };
    hojas[id] = ss; return ss;
  };
  c.SpreadsheetApp = { create: n => { c.creadas++; return hojaFalsa(n); }, openById: id => { c.abiertas.push(id); if (c.googleCae) throw new Error('Google no contesta'); if (!hojas[id]) throw new Error('no existe'); return hojas[id]; } };
  /* Un Drive de mentira: carpetas con archivos (texto o Docs), editores y mover; anota qué carpeta se abre. El conector de
     su Claude solo CREA archivos: aquí se ponen con poner(). */
  const carpetas = {}, archivos = {}; let nCarp = 0, nArch = 0; c.carpetasAbiertas = []; c.carpetasCreadas = 0; c.exportados = [];
  const carpetaFalsa = nombre => {
    const id = 'carp' + (++nCarp) + 'z'.repeat(26), f = { id, nombre, archivos: [], subs: [], editores: [], getId: () => id, getName: () => nombre,
      createFolder: n => { const s = carpetaFalsa(n); f.subs.push(s); return s; }, addEditor: e => { if (/rechazo/.test(e)) throw new Error('no'); f.editores.push(e); },
      removeEditor: e => { f.editores.splice(f.editores.indexOf(e), 1); },
      getFiles: () => { const l = f.archivos.slice(); let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; } };
    carpetas[id] = f; return f;
  };
  const poner = (carpeta, nombre, texto, op) => {
    op = op || {}; const id = 'arch' + (++nArch) + 'y'.repeat(26), cr = op.cr || Date.now() + nArch * 1000;
    const a = { id, nombre, texto, padre: carpeta.id, getId: () => id, getName: () => nombre, getMimeType: () => op.mime || 'text/plain', getSize: () => Buffer.byteLength(texto || ''),
      getBlob: () => ({ getDataAsString: () => texto }), getDateCreated: () => new Date(cr),
      moveTo: dest => { if (op.noMover) throw new Error('sin permiso para mover'); carpetas[a.padre].archivos = carpetas[a.padre].archivos.filter(x => x !== a); dest.archivos.push(a); a.padre = dest.id; } };
    archivos[id] = a; carpeta.archivos.push(a); return a;
  };
  c.DriveApp = { createFolder: n => { c.carpetasCreadas++; return carpetaFalsa(n); }, getFolderById: id => { c.carpetasAbiertas.push(id); if (!carpetas[id]) throw new Error('no existe'); return carpetas[id]; } };
  c.ScriptApp = { getOAuthToken: () => 'token-de-prueba' };
  const ufAntes = c.uf_;
  c.uf_ = (url, op, canal) => { const m = /^https:\/\/www\.googleapis\.com\/drive\/v3\/files\/([^/?]+)\/export\?mimeType=text%2Fplain$/.exec(url); if (!m) return ufAntes(url, op, canal);
    c.exportados.push(decodeURIComponent(m[1])); const a = archivos[decodeURIComponent(m[1])]; return { getResponseCode: () => (a ? 200 : 404), getContentText: () => (a ? a.texto : '') }; };
  const P = c.run('kindlePantallaCrearApi_(S_, { nombre: "Sala" })', { S_: J }), F = c.run('kindlePantallaCrearApi_(S_, { nombre: "Cuarto", perfil: "familia", perfil_nombre: "Ana" })', { S_: J }), G = c.run('kindlePantallaCrearApi_(S_, { nombre: "Otro", perfil: "familia", perfil_nombre: "Bea" })', { S_: J });
  const lista = JSON.parse(c.props.KINDLE_PANTALLAS), dF = lista.find(x => x.nombre === 'Cuarto'), dG = lista.find(x => x.nombre === 'Otro'), dP = lista.find(x => x.nombre === 'Sala');
  const dibujar = (d, w, h) => c.run('kpDibujar_("spacio", W_, H_, Date.now(), { horizontal: W_ > H_, perfil: kpfPerfil_(D_), mi_tablero: kmtVista_(D_) })', { D_: d, W_: w, H_: h });
  const zonasIds = r => String(r.zonas || '').split(';').filter(Boolean).map(z => z.split(':')[0]);
  /* Vacío → el QR de la asesoría */
  const v0 = post({ llave: F.llave, vista: 'spacio', girar: '0', cargando: 1 }), b0 = (JSON.parse(c.props.KINDLE_BOLETOS || '{}')[dF.huella] || {}).b, img = v0.png && leerPng(Buffer.from(v0.png, 'base64'));
  const url0 = c.KB_PAGINA_ + b0 + '&p=tablero', mz = c.run('kqrMatriz_(U_)', { U_: url0 }), n = mz.length, m = Math.floor(368 / (n + 8)), tot = m * (n + 8), x0 = Math.round(830 - tot / 2), y0 = Math.round(372 - tot / 2);
  let iguales = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = img.px[(y0 + (y + 4) * m + (m >> 1)) * img.ancho + x0 + (x + 4) * m + (m >> 1)]; if ((v < 128) === !!mz[y][x]) iguales++; }
  let jsqr = null; for (const r of [process.env.JSQR, 'jsqr'].filter(Boolean)) { try { jsqr = require(r); break; } catch (e) {} }
  let leido = null; if (jsqr && img) { const rgba = new Uint8ClampedArray(img.ancho * img.alto * 4); for (let i = 0; i < img.px.length; i++) { rgba[4 * i] = rgba[4 * i + 1] = rgba[4 * i + 2] = img.px[i]; rgba[4 * i + 3] = 255; } const q = jsqr(rgba, img.ancho, img.alto); leido = q && q.data; }
  const tx0 = dibujar(dF, 1024, 758).textos.join(' · ');
  ok(v0.ok && img && img.ancho === 1024 && /^[a-f0-9]{24}$/.test(b0) && iguales === n * n && (!jsqr || leido === url0) && /Arma tu tablero · con Alma/.test(tx0) && /Escanea este código/.test(tx0) && /Cuéntale a Alma/.test(tx0) && /Pega en tu Claude/.test(tx0)
    && !/http|spacio|[a-f0-9]{16}/i.test(tx0.replace(/Mi tablero/g, '')) && zonasIds(v0).every(z => /^(inicio|libros|spacio|casa|musica|lectura|familia|enfoque|ciudades|ajustes)$/.test(z)),
    '14 · vacío: «Arma tu tablero con Alma», 3 pasos y el QR grande de la página en la asesoría (#b=<boleto>&p=tablero' + (jsqr ? ', jsQR lo lee' : '') + '); sin dirección ni boleto escritos; solo los toques del menú');
  const ver0 = dibujar(dF, 758, 1024);
  ok(ver0.w === 758 && ver0.h === 1024 && ver0.textos.includes('con Alma'), '14 · vacío también de pie (758 × 1024)');
  const lp = JSON.parse(c.props.KINDLE_PANTALLAS); lp.find(x => x.id === dF.id).por = 'otra@prueba.test'; c.props.KINDLE_PANTALLAS = JSON.stringify(lp);
  const txNo = dibujar(lp.find(x => x.id === dF.id), 1024, 758).textos.join(' ');
  lp.find(x => x.id === dF.id).por = JUAN.email; c.props.KINDLE_PANTALLAS = JSON.stringify(lp);
  ok(/ya no está aprobado/.test(txNo) && !/Escanea este código/.test(txNo), '14 · vacío en una llave que no aprobó el principal de hoy: sin QR, dice qué hacer');
  /* La página abre directo en la asesoría */
  const a1 = api({ accion: 'abrir', boleto: b0 }), S = a1.sesion, t0 = api({ accion: 'tablero', sesion: S });
  ok(a1.ok && t0.ok && t0.tablero.estado === 'vacio' && t0.asesoria.mensajes.length === 0 && t0.asesoria.quedan === 8, '14 · el QR de Mi tablero abre la misma página (sesión de 2 h) y la página ve que su tablero está vacío');
  const pagB = leer(path.join(RAIZ, 'alma', 'kindle-bienvenida.html')), marcadosB = a1.lectura.temas.filter(t => t.marcado).map(t => t.id);
  ok(a1.lectura.de_fabrica === true && marcadosB.join() === 'crianza,ciencia,bienestar,espana-nomadas-nz' && a1.lectura.temas.some(t => t.nombre === 'España, nómadas digitales y Nueva Zelanda')
    && /id="de-fabrica"/.test(pagB) && /\$\('de-fabrica'\)\.hidden = !r\.lectura\.de_fabrica/.test(pagB) && !c.props['LECTURA_PERFIL_' + dF.id],
    '14 · la página muestra la primera vez sus 4 temas de fábrica ya marcados (Crianza, Ciencia, Bienestar y España, nómadas digitales y Nueva Zelanda) y lo dice; nada se guarda hasta que elige');
  const e1 = api({ accion: 'asesoria', sesion: S, empezar: true });
  ok(e1.ok && e1.asesoria.mensajes.length === 1 && /Hola, Ana/.test(e1.asesoria.mensajes[0].texto) && /\?$/.test(e1.asesoria.mensajes[0].texto) && c.llamadasIA.length === 0,
    '14 · la asesoría empieza con el saludo de Alma y una sola pregunta (sin gastar el modelo)');
  /* Una pregunta a la vez; el modelo recibe el prompt en JSON y la conversación */
  c.respuestaIA = () => JSON.stringify({ mensaje: '¡Qué bonito! ¿Y cómo sabrías cada día que vas bien con eso?', propuesta: null });
  const r1 = api({ accion: 'asesoria', sesion: S, mensaje: 'Quiero tomar más agua y leer más <b>libros</b> https://x.prueba.test' });
  const ll = c.llamadasIA[c.llamadasIA.length - 1], sys = JSON.parse(ll.system), us = JSON.parse(ll.user);
  ok(r1.ok && r1.alma === '¡Qué bonito! ¿Y cómo sabrías cada día que vas bien con eso?' && r1.asesoria.mensajes.length === 3 && !r1.asesoria.propuesta && r1.asesoria.quedan === 7
    && ['rol', 'tarea', 'contexto', 'pasos', 'restricciones', 'formato_de_respuesta'].every(k => k in sys) && Object.keys(sys.contexto.tipos_de_bloque).join() === 'numero,progreso,lista,texto,racha'
    && us.conversacion.length === 2 && us.conversacion[1].quien === 'ella' && !/https?:|<b>/.test(us.conversacion[1].texto) && us.nombre === 'Ana' && us.debe_proponer === false,
    '14 · cada mensaje va al modelo con el prompt en JSON (rol, tarea, contexto, pasos, restricciones, formato) y la conversación limpia (sin enlaces ni etiquetas)');
  /* El JSON del modelo inválido no rompe nada */
  const antes = c.llamadasIA.length;
  for (const malo of ['no es json', '{"mensaje": ""}', '```json\n{"propuesta": {"bloques": []}}\n```', '', null]) {
    c.respuestaIA = () => malo;
    const rm = api({ accion: 'asesoria', sesion: S, mensaje: 'Mmm' });
    if (!(rm.ok && /me perdí/.test(rm.alma) && !rm.asesoria.propuesta)) { ok(false, '14 · respuesta inválida del modelo: ' + JSON.stringify(malo)); }
  }
  c.respuestaIA = () => JSON.stringify({ mensaje: 'Te propongo esto.', propuesta: { bloques: [{ titulo: 'Agua', tipo: 'numero' }, { titulo: 'Gráfica', tipo: 'grafica' }] } });
  const rpoco = api({ accion: 'asesoria', sesion: S, mensaje: 'Va' });
  ok(c.llamadasIA.length === antes + 6 && rpoco.ok && !rpoco.asesoria.propuesta && rpoco.alma === 'Te propongo esto.', '14 · el JSON del modelo inválido (o con menos de 3 bloques que sirvan) no rompe nada: Alma pide repetir y no hay propuesta');
  /* La propuesta validada en código */
  c.respuestaIA = () => '```json\n' + JSON.stringify({ mensaje: 'Mira, así se vería. ¿Te gusta o cambiamos algo?', propuesta: { bloques: [
    { titulo: 'Vasos de agua', tipo: 'numero', unidad: 'vasos', como: 'Cuántos vasos tomé en el día' },
    { titulo: 'Libros del año', tipo: 'progreso', unidad: 'libros', meta: 12, como: 'Libros terminados este año' },
    { titulo: 'Minutos de ejercicio al aire libre cada día', tipo: 'Número', unidad: 'minutos al aire libre', como: 'x'.repeat(200) },
    { titulo: 'Meditar', tipo: 'racha', como: 'Si medité ese día' },
    { titulo: 'Gratitud con ana@prueba.test', tipo: 'lista', como: 'Algo por lo que doy gracias' },
    { titulo: 'Vasos de agua', tipo: 'texto' }, { titulo: 'Gráfica', tipo: 'grafica' },
    { titulo: 'Intención', tipo: 'texto', como: 'Mi intención del día' }, { titulo: 'Ahorro', tipo: 'progreso' }] } }) + '\n```';
  const rp = api({ accion: 'asesoria', sesion: S, proponer: true }), pr = rp.asesoria.propuesta || [];
  ok(rp.ok && rp.nueva && pr.length === 6 && pr.every(b => ['numero', 'progreso', 'lista', 'texto', 'racha'].includes(b.tipo) && b.titulo.length <= 22 && /^[a-z0-9-]{2,24}$/.test(b.id))
    && pr.map(b => b.id).join() === 'vasos-de-agua,libros-del-ano,minutos-de-ejercic,meditar,gratitud-con,intencion' && pr[2].titulo === 'Minutos de ejercicio' && pr[2].tipo === 'numero' && pr[2].unidad.length <= 12 && pr[2].como.length <= 90
    && pr[1].meta === 12 && pr[3].meta === null && !/@/.test(JSON.stringify(rp)) && JSON.parse(c.llamadasIA[c.llamadasIA.length - 1].user).debe_proponer === true,
    '14 · la propuesta se valida en código: 3 a 6 bloques de los 5 tipos, títulos de hasta 22 letras, ids únicos, sin correos ni repetidos, progreso con meta');
  /* Topes: turnos y costo */
  const c2 = caja({ ahora: H }); c2.SpreadsheetApp = c.SpreadsheetApp;
  const F2 = c2.run('kindlePantallaCrearApi_(S_, { nombre: "Cuarto", perfil: "familia", perfil_nombre: "Ana" })', { S_: J });
  const d2 = JSON.parse(c2.props.KINDLE_PANTALLAS)[0];
  postHub(c2, { llave: F2.llave, vista: 'spacio', girar: '0' });
  const api2 = b => { Object.keys(c2.cache).filter(k => /^kb_(abrir|n)_/.test(k)).forEach(k => { delete c2.cache[k]; }); return c2.run('kindleBienvenidaApi_(B_)', { B_: Object.assign({ kindleBienvenida: 1 }, b) }); };
  const S2 = api2({ accion: 'abrir', boleto: (JSON.parse(c2.props.KINDLE_BOLETOS || '{}')[d2.huella] || {}).b }).sesion;
  c2.respuestaIA = () => JSON.stringify({ mensaje: '¿Y qué más?', propuesta: null });
  const rs = []; for (let i = 0; i < 9; i++) rs.push(api2({ accion: 'asesoria', sesion: S2, mensaje: 'Respuesta ' + i }));
  ok(rs.slice(0, 8).every(r => r.ok) && !rs[8].ok && /Propón mi tablero/.test(rs[8].error) && c2.llamadasIA.length === 8 && JSON.parse(c2.llamadasIA[7].user).debe_proponer === true,
    '14 · tope de turnos: 8 mensajes suyos (en el último el modelo debe proponer); después solo «Propón mi tablero»');
  const rq = []; for (let i = 0; i < 8; i++) rq.push(api2({ accion: 'asesoria', sesion: S2, proponer: true }));
  ok(c2.llamadasIA.length === 14 && rq.slice(0, 6).every(r => r.ok) && !rq[6].ok && /tope de esta asesoría/.test(rq[6].error) && !rq[7].ok, '14 · tope de costo: 14 llamadas al modelo por sesión');
  c2.cache['kmt_dia_' + c2.run('kmtHoy_()')] = '150';
  const rd = api2({ accion: 'asesoria', sesion: S2, reiniciar: true }), rd2 = api2({ accion: 'asesoria', sesion: S2, mensaje: 'Hola' });
  ok(rd.ok && rd.asesoria.mensajes.length === 1 && !rd2.ok && c2.llamadasIA.length === 14, '14 · tope del día en todo el Hub; reiniciar la asesoría no reinicia los topes');
  /* Crear: la hoja, el correo, el prompt */
  const cm = api({ accion: 'tablero_crear', sesion: S, correo: 'no-es-correo' }), cr = api({ accion: 'tablero_crear', sesion: S, correo: ' Ana.Prueba@Prueba.test ' });
  const cfg = JSON.parse(c.props['KINDLE_MI_TABLERO_' + dF.id] || '{}'), hoja = hojas[cfg.hoja] || { tabs: {}, editores: [] }, blo = hoja.tabs.Bloques, dat = hoja.tabs.Datos;
  ok(!cm.ok && /correo de Google/.test(cm.error) && cr.ok && cr.creado && c.creadas === 1 && /^Mi tablero · Ana$/.test(hoja.nombre) && dat && dat.filas[0].join() === 'fecha,bloque,valor,nota' && dat.congeladas === 1 && !hoja.tabs['Hoja 1']
    && blo && blo.filas.length === 7 && blo.filas[0].slice(0, 6).join() === 'id,título,tipo,unidad,meta,orden' && blo.filas[2].slice(0, 6).join() === 'libros-del-ano,Libros del año,progreso,libros,12,2' && blo.prot && blo.prot.eds.length === 0
    && hoja.editores.join() === 'ana.prueba@prueba.test' && cfg.correo === 'ana.prueba@prueba.test' && cfg.bloques.length === 6,
    '14 · confirmar arma UNA hoja de la cuenta del Hub: «Datos» con su encabezado, «Bloques» protegida con los bloques, compartida con edición a su correo (validado)');
  const carp = carpetas[cfg.carpeta] || { subs: [], editores: [] };
  ok(c.carpetasCreadas === 1 && carp.nombre === 'Mi tablero · anotaciones' && carp.editores.join() === 'ana.prueba@prueba.test' && carp.subs.map(x => x.nombre).join() === 'pasadas,revisar'
    && cfg.pasadas === carp.subs[0].id && cfg.revisar === carp.subs[1].id && carp.archivos.length === 0,
    '14 · junto a la hoja, la carpeta «Mi tablero · anotaciones» (con «pasadas» y «revisar») compartida con edición a su correo; su id queda guardado');
  const pt = cr.tablero.prompt, txtCr = JSON.stringify(cr);
  ok(pt.includes('carpeta (parentId): ' + cfg.carpeta) && pt.includes('título (title): AAAA-MM-DD · id-del-bloque, por ejemplo: 2026-12-02 · vasos-de-agua') && pt.includes('contenido (textContent): valor | nota')
    && pt.includes('contentMimeType): text/plain, con disableConversionToGoogleType: true') && /crea UNA nota nueva/.test(pt) && /nunca borres, cambies ni muevas archivos/.test(pt)
    && pr.every(b => pt.includes('[' + b.id + '] ' + b.titulo)) && !/fila|agrega|pestaña «Bloques»/i.test(pt) && /\(no la edites\):\n/.test(pt) && pt.endsWith('https://docs.google.com/spreadsheets/d/' + cfg.hoja + '/edit')
    && /Ajustes → Conectores/.test(pt) && !/spacio|juan|huésped|reserva|@|alma/i.test(pt) && !txtCr.includes('ana.prueba@prueba.test') && cr.tablero.correo === 'a•••@prueba.test' && cr.tablero.estado === 'listo',
    '14 · el prompt para su Claude: el id de SU carpeta, el título «AAAA-MM-DD · id-del-bloque» y el contenido «valor | nota» de cada nota, el id y el título de cada bloque; nunca pide editar la hoja (su enlace va solo para mirar); nada del negocio; la página ve el correo con máscara');
  /* Con bloques y sin datos */
  const lz1 = dibujar(dF, 1024, 758), tx1 = lz1.textos;
  ok(tx1.includes('Tu Claude todavía no anotó nada') && pr.every(b => tx1.includes(b.titulo)) && tx1.filter(t => t === 'sin datos todavía').length === 6 && !tx1.some(t => /@|http/.test(t)),
    '14 · con bloques y sin datos: los 6 bloques vacíos (cada título entero: cabe en su tarjeta) y «Tu Claude todavía no anotó nada» (sin correo ni enlaces)');
  /* Con datos de cada tipo (fechas de Sheets y de texto, ids raros, días futuros) */
  const fecha = (y, mo, d) => new Date(Date.UTC(y, mo - 1, d, 6, 0));   // medianoche en Guatemala
  [[fecha(2026, 11, 30), 'vasos-de-agua', 4], ['2026-12-02', 'vasos-de-agua', '6 vasos'], ['2026-12-01', 'libros-del-ano', 6], ['2026-12-02', 'libros-del-ano', '7'],
    ['2026-12-02', 'minutos-de-ejercic', '45,5'], ['2026-11-29', 'meditar', 'sí'], ['2026-11-30', 'meditar', 'sí'], ['2026-12-01', 'meditar', 'sí'], ['2026-12-02', 'meditar', 'no'], ['2026-11-28', 'meditar', 'sí'], ['2026-11-25', 'meditar', 'sí'],
    ['2026-12-01', 'gratitud-con', 'El café de la mañana'], ['2026-12-01', 'gratitud-con', 'Mi familia'], ['2026-12-02', 'gratitud-con', 'La lluvia'], ['30/11/2026', 'gratitud-con', 'Una caminata'],
    ['2026-12-02', 'intencion', 'Estar presente y escuchar con calma a quien tengo enfrente'], ['2026-12-09', 'vasos-de-agua', 99], ['2026-12-02', 'otro-bloque', 'USD 350'], ['', 'vasos-de-agua', 8], ['2026-12-02', 'INTENCION ', 'Respirar']]
    .forEach(f => dat.filas.push(f));
  delete c.cache['kmt_f_' + dF.id];
  const abiertas0 = c.abiertas.length, lz2 = dibujar(dF, 1024, 758), tx2 = lz2.textos, abiertas1 = c.abiertas.length;
  const datos = c.run('kmtDatos_(kpfPerfil_(D_))', { D_: dF }), por = id => datos.bloques.find(b => b.id === id);
  ok(datos.estado === 'datos' && por('vasos-de-agua').valor === 6 && por('vasos-de-agua').fecha === '2026-12-02' && por('libros-del-ano').valor === 7 && Math.abs(por('libros-del-ano').parte - 7 / 12) < 1e-9
    && por('minutos-de-ejercic').valor === 45.5 && por('meditar').dias === 4 && por('meditar').semana.join() === 'false,false,true,true,true,true,false'
    && por('gratitud-con').items.join('|') === 'La lluvia|Mi familia|El café de la mañana' && por('intencion').texto === 'Respirar',
    '14 · cada tipo con su último valor: número, progreso contra su meta, racha en días seguidos (hasta ayer si hoy no), lista con los últimos 3 y texto con el último; ignora ids raros, días futuros y filas sin fecha');
  ok(tx2.includes('6') && tx2.includes('vasos') && tx2.includes('7') && tx2.includes('de 12') && tx2.includes('58 %') && tx2.includes('45.5') && tx2.includes('4') && tx2.includes('días') && tx2.includes('La lluvia') && tx2.includes('Respirar')
    && tx2.includes('Lo último que anotó tu Claude') && tx2.includes('hoy') && !tx2.some(t => /USD|350|99|@|http/.test(t)) && abiertas1 === abiertas0 + 1 && c.abiertas.every(id => id === cfg.hoja),
    '14 · el Kindle dibuja los bloques con sus datos (nada de lo que no es un bloque suyo) y abre solo SU hoja');
  const de = dibujar(dF, 758, 1024);
  ok(de.w === 758 && de.h === 1024 && de.textos.includes('La lluvia') && c.abiertas.length === abiertas1, '14 · también de pie (758 × 1024), y la segunda vez sale de la caché (no vuelve a abrir la hoja)');
  /* Google falla: lo último, sin romper */
  delete c.cache['kmt_f_' + dF.id]; c.googleCae = true;
  const vg = post({ llave: F.llave, vista: 'spacio', girar: '0' }), txg = dibujar(dF, 1024, 758).textos; c.googleCae = false;
  ok(vg.ok && vg.png && txg.includes('No pude leer tu hoja ahora: muestro lo último.') && txg.includes('La lluvia'), '14 · si Google no contesta, el Kindle muestra lo último que leyó y lo dice');
  /* Las notas de su Claude → «Datos» (solo de SU carpeta) */
  const otra = carpetaFalsa('Otra carpeta'), ajena = poner(otra, '2026-12-02 · vasos-de-agua', '99');
  const carpA = carpetas[cfg.carpeta], pasA = carpetas[cfg.pasadas], revA = carpetas[cfg.revisar], base = Date.now();
  const nB = [poner(carpA, '2026-12-02 · vasos-de-agua', '8 | después de cenar\n', { cr: base + 2000 }), poner(carpA, '2026-12-02 · vasos-de-agua.txt', '7', { cr: base + 1000 }),
    poner(carpA, '2026-12-01 · gratitud-con', 'El mar | con calma', { mime: 'application/vnd.google-apps.document', cr: base + 3000 }), poner(carpA, '2026-12-02 - intencion', '=1+1', { cr: base + 4000 })];
  const nM = [poner(carpA, '2026-12-02 · no-existe', '5'), poner(carpA, '2026-12-02 · intencion', 'Escribirle a ana@prueba.test'), poner(carpA, '2026-12-02 · intencion', 'Llamar al +502 5555 0123'),
    poner(carpA, '2026-13-40 · meditar', 'sí'), poner(carpA, '2026-12-02 · vasos-de-agua', 'muchos'), poner(carpA, '2026-12-09 · meditar', 'sí'), poner(carpA, 'vasos de agua', '3'), poner(carpA, '2026-12-02 · meditar', 'sí', { mime: 'image/png' })];
  const filas0 = dat.filas.length, ab0 = c.abiertas.length; c.carpetasAbiertas = []; delete c.cache['kmt_f_' + dF.id];
  const dn = c.run('kmtDatos_(kpfPerfil_(D_))', { D_: dF }), nuevasF = dat.filas.slice(filas0), porN = id => dn.bloques.find(b => b.id === id);
  ok(nuevasF.length === 4 && nuevasF.map(f => f[1]).join() === 'gratitud-con,vasos-de-agua,vasos-de-agua,intencion' && nuevasF[1][2] === 7 && nuevasF[2][2] === 8 && nuevasF[2][3] === 'después de cenar' && nuevasF[3][2] === "'=1+1"
    && porN('vasos-de-agua').valor === 8 && porN('gratitud-con').items.join('|') === 'La lluvia|El mar|Mi familia' && c.exportados.join() === nB[2].id,
    '14 · cada nota válida de su carpeta es una fila en «Datos» (en orden de fecha y de creación: la más nueva del día gana; un Docs se lee como texto; nunca una fórmula) y el Kindle la ve enseguida');
  ok(carpA.archivos.length === 0 && nB.every(a => a.padre === pasA.id) && nM.every(a => a.padre === revA.id) && ajena.padre === otra.id && !nuevasF.some(f => f[2] === '99' || f[2] === 99)
    && c.carpetasAbiertas.every(id => [cfg.carpeta, cfg.pasadas, cfg.revisar].includes(id)) && !c.carpetasAbiertas.includes(otra.id) && c.abiertas.slice(ab0).every(id => id === cfg.hoja),
    '14 · las válidas pasan a «pasadas»; las que no sirven (bloque que no existe, correo, teléfono, fecha imposible o futura, valor que no es número, título raro, otro tipo de archivo) a «revisar» y no cuentan; solo se lee SU carpeta y SU hoja; nada se borra');
  const filas1 = dat.filas.length; delete c.cache['kmt_f_' + dF.id]; c.run('kmtDatos_(kpfPerfil_(D_))', { D_: dF });
  const terca = poner(carpA, '2026-12-02 · intencion', 'Respirar hondo', { noMover: true });
  delete c.cache['kmt_f_' + dF.id]; c.run('kmtDatos_(kpfPerfil_(D_))', { D_: dF }); const filas2 = dat.filas.length;
  delete c.cache['kmt_f_' + dF.id]; c.run('kmtDatos_(kpfPerfil_(D_))', { D_: dF });
  ok(filas2 === filas1 + 1 && dat.filas.length === filas2 && terca.padre === carpA.id && JSON.parse(c.props['KINDLE_MI_TABLERO_NOTAS_' + dF.id]).includes(terca.id),
    '14 · leer otra vez no repite filas; una nota que Drive no deja mover se cuenta una sola vez');
  /* Cada 10 minutos desde procesarCola (sin abrir el Kindle) */
  const pq = poner(carpA, '2026-12-02 · meditar', 'sí'), fq = dat.filas.length;
  delete c.cache.kmt_notas_ult; c.run('kmtNotasSiToca_()'); const fq1 = dat.filas.length; poner(carpA, '2026-12-02 · meditar', 'sí'); c.run('kmtNotasSiToca_()');
  ok(fq1 === fq + 1 && pq.padre === pasA.id && dat.filas.length === fq1 && !c.cache['kmt_f_' + dF.id] && /kmtNotasSiToca_\(\)/.test(leer(path.join(DIR, 'Código.js'))),
    '14 · procesarCola recoge las notas cada 10 minutos (kmtNotasSiToca_) y deja que el Kindle lea lo nuevo; antes de los 10 minutos no vuelve');
  const val = (t, x) => c.run('kmtNotaValidar_(T_, X_, B_, "2026-12-02")', { T_: t, X_: x, B_: cfg.bloques });
  ok(val('2026-12-03 · meditar', 'sí').ok && !val('2026-12-04 · meditar', 'sí').ok && val('2026-12-02 · intencion', 'Leer el 2026-12-01 | 3/12/2026').ok && !val('2026-12-02 · intencion', 'x'.repeat(81)).ok
    && val('2026-12-02 · Vasos-De-Agua', '6 vasos').fila.join() === '2026-12-02,vasos-de-agua,6,' && !val('2025-11-01 · meditar', 'sí').ok && !val('2026-12-02 · vasos-de-agua', '').ok,
    '14 · la validación de una nota: hasta mañana (zona), una fecha no es un teléfono, valor corto, id sin mayúsculas, ni de hace más de un año ni vacía');
  /* La sesión solo toca SU tablero */
  const g0 = post({ llave: G.llave, vista: 'spacio', girar: '0' }), SG = api({ accion: 'abrir', boleto: (JSON.parse(c.props.KINDLE_BOLETOS || '{}')[dG.huella] || {}).b }).sesion;
  const vg2 = api({ accion: 'tablero', sesion: SG }), cg = api({ accion: 'tablero_crear', sesion: SG, correo: 'bea@prueba.test', hoja: cfg.hoja, pid: dF.id });
  ok(g0.ok && vg2.ok && vg2.tablero.estado === 'vacio' && !JSON.stringify(vg2).includes(cfg.hoja) && !cg.ok && /Primero arma la propuesta/.test(cg.error) && !c.props['KINDLE_MI_TABLERO_' + dG.id]
    && JSON.parse(c.props['KINDLE_MI_TABLERO_' + dF.id]).correo === 'ana.prueba@prueba.test' && c.run('kmtVista_(D_).estado', { D_: dG }) === 'vacio' && c.run('kmtDatos_(kpfPerfil_(D_)).estado', { D_: dP }) === 'no',
    '14 · la sesión de otro Kindle no ve ni cambia este tablero (aunque mande su hoja o su id); el principal no tiene Mi tablero');
  /* Rehacer: la misma hoja; otro correo: se comparte con el nuevo y se deja de compartir con el anterior */
  c.respuestaIA = () => JSON.stringify({ mensaje: 'Listo, así.', propuesta: { bloques: [{ titulo: 'Vasos de agua', tipo: 'numero', unidad: 'vasos' }, { titulo: 'Meditar', tipo: 'racha' }, { titulo: 'Intención', tipo: 'texto' }] } });
  api({ accion: 'asesoria', sesion: S, mensaje: 'Mejor solo tres' });
  const cr2 = api({ accion: 'tablero_crear', sesion: S, correo: 'ana2@prueba.test' }), cfg2 = JSON.parse(c.props['KINDLE_MI_TABLERO_' + dF.id]);
  ok(cr2.ok && c.creadas === 1 && cfg2.hoja === cfg.hoja && cfg2.bloques.length === 3 && blo.filas.length === 4 && dat.filas.length > 15 && hoja.editores.join() === 'ana2@prueba.test' && !c.cache['kmt_f_' + dF.id]
    && c.carpetasCreadas === 1 && cfg2.carpeta === cfg.carpeta && carp.editores.join() === 'ana2@prueba.test' && carp.subs.length === 2,
    '14 · rehacer usa la misma hoja y la misma carpeta (sin borrar lo que anotó su Claude) y cambia el correo compartido en las dos');
  /* Tope de hojas nuevas por día */
  c.respuestaIA = () => JSON.stringify({ mensaje: 'Así.', propuesta: { bloques: [{ titulo: 'Agua', tipo: 'numero' }, { titulo: 'Leer', tipo: 'racha' }, { titulo: 'Frase', tipo: 'texto' }] } });
  api({ accion: 'asesoria', sesion: SG, empezar: true }); api({ accion: 'asesoria', sesion: SG, proponer: true });
  c.props.KINDLE_MI_TABLERO_HOJAS = JSON.stringify({ d: c.run('kmtHoy_()'), n: 5 });
  const ct = api({ accion: 'tablero_crear', sesion: SG, correo: 'bea@prueba.test' });
  ok(!ct.ok && /muchos tableros/.test(ct.error) && c.creadas === 1 && !c.props['KINDLE_MI_TABLERO_' + dG.id], '14 · tope de hojas nuevas por día en todo el Hub');
  /* Revocar corta la página; la fuente no abre otras hojas ni lee la URL */
  c.run('kindlePantallaRevocarApi_(S_, { id: I_ })', { S_: J, I_: dF.id });
  const rv = api({ accion: 'tablero', sesion: S });
  const src = sinComentarios(leer(path.join(DIR, 'kindlemitablero.js'))), codigo = leer(path.join(DIR, 'Código.js'));
  ok(!rv.ok && rv.vencido && (src.match(/SpreadsheetApp\.openById\(([^)]*)\)/g) || []).every(x => /openById\(hojaId\)/.test(x)) && !/e\.parameter|getActiveSpreadsheet|DriveApp\.getFiles|searchFiles/.test(src)
    && /kmtAsesorar_: 'Kindle · asesoría de Mi tablero'/.test(codigo) && /claude_\(kmtModelo_\(\)/.test(src),
    '14 · revocar corta la página; el Hub abre solo la hoja guardada (nunca una que le manden) y el uso del modelo queda en el registro de IA');
  /* La página del celular */
  const pag = leer(path.join(RAIZ, 'alma', 'kindle-bienvenida.html'));
  ok(/p=tablero/.test(pag) && /accion: 'asesoria'|accion = 'asesoria'/.test(pag) && /tablero_crear/.test(pag) && /navigator\.clipboard/.test(pag) && pag.includes('id="copiar"') && pag.includes('Así se vería en tu Kindle')
    && !/innerHTML/.test(pag) && !/asesoria-pronto/.test(pag) && pag.includes('Ajustes → Conectores → Google Drive'),
    '14 · la página: la asesoría (directa con p=tablero), la vista previa, el correo, el texto con «Copiar» y los pasos para conectar Google Drive; sin innerHTML');
  if (CAPTURAS) {
    fs.writeFileSync(path.join(CAPTURAS, 'mi-tablero-vacio-qr.png'), Buffer.from(v0.png, 'base64'));
    fs.writeFileSync(path.join(CAPTURAS, 'mi-tablero-sin-datos.png'), Buffer.from(c.run('kpBase64_(kpPng_(L_))', { L_: lz1 }), 'base64'));
    fs.writeFileSync(path.join(CAPTURAS, 'mi-tablero-datos.png'), Buffer.from(c.run('kpBase64_(kpPng_(L_))', { L_: lz2 }), 'base64'));
    fs.writeFileSync(path.join(CAPTURAS, 'mi-tablero-datos-de-pie.png'), Buffer.from(c.run('kpBase64_(kpPng_(L_))', { L_: de }), 'base64'));
  }
}

/* 15 · Mis libros (kindlemislibros.js; 2-dic-2026, #1170 T7) */
{ const J = { email: JUAN.email }, H = Date.UTC(2026, 11, 2, 18, 0), c = caja({ ahora: H, dia: '2026-12-02', zona: 'America/Guatemala' });
  const post = x => { Object.keys(c.cache).filter(k => /^kp_min_/.test(k)).forEach(k => { delete c.cache[k]; }); return postHub(c, x); };
  const api = b => { Object.keys(c.cache).filter(k => /^kb_(abrir|n)_/.test(k)).forEach(k => { delete c.cache[k]; }); return c.run('kindleBienvenidaApi_(B_)', { B_: Object.assign({ kindleBienvenida: 1 }, b) }); };
  /* Un Drive de mentira: carpetas con archivos (y subcarpetas, que getFiles no recorre) y editores; anota qué se abre. */
  const carpetas = {}, archivos = {}; let nC = 0, nA = 0; c.abiertas = []; c.creadas = [];
  const carpetaFalsa = nombre => { const id = 'carp' + (++nC) + 'k'.repeat(26), f = { id, nombre, archivos: [], editores: [], getId: () => id, getName: () => nombre,
    addEditor: e => { if (/rechazo/.test(e)) throw new Error('no'); f.editores.push(e); }, removeEditor: e => { f.editores.splice(f.editores.indexOf(e), 1); },
    createFolder: n => carpetaFalsa(n), getFiles: () => { const l = f.archivos.slice(); let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; } }; carpetas[id] = f; return f; };
  const poner = (carpeta, nombre, datos, op) => { op = op || {}; const id = op.id || ('libro' + (++nA) + 'Q'.repeat(22)), b = Buffer.isBuffer(datos) ? datos : Buffer.from(datos);
    const cr = H - 100000 + nA * 1000, a = { id, nombre, b, getId: () => id, getName: () => nombre, getMimeType: () => op.mime || 'application/epub+zip', getSize: () => op.tam || b.length, getDateCreated: () => new Date(cr) };
    archivos[id] = a; carpeta.archivos.push(a); return a; };
  c.DriveApp = { createFolder: n => { const f = carpetaFalsa(n); c.creadas.push(f); return f; }, getFolderById: id => { c.abiertas.push(id); if (!carpetas[id]) throw new Error('no existe'); return carpetas[id]; } };
  c.ScriptApp = { getOAuthToken: () => 'token-de-prueba' };
  c.Utilities.base64Encode = b => Buffer.from(Array.from(b, x => x & 255)).toString('base64');
  c.bajados = []; c.googleSinRango = false;
  const ufAntes = c.uf_;
  c.uf_ = (url, op, canal) => {
    const m = /^https:\/\/www\.googleapis\.com\/drive\/v3\/files\/([^/?]+)\?alt=media$/.exec(url); if (!m) return ufAntes(url, op, canal);
    const id = decodeURIComponent(m[1]), a = archivos[id], r = /^bytes=(\d+)-(\d+)$/.exec((op.headers || {}).Range || '');
    c.bajados.push({ id, rango: (op.headers || {}).Range, auth: (op.headers || {}).Authorization, canal });
    if (!a) return { getResponseCode: () => 404, getContent: () => [] };
    const pedazo = c.googleSinRango || !r ? a.b : a.b.slice(Number(r[1]), Number(r[2]) + 1);
    return { getResponseCode: () => (c.googleSinRango || !r ? 200 : 206), getContent: () => Array.from(pedazo, x => (x > 127 ? x - 256 : x)) };
  };
  const P = c.run('kindlePantallaCrearApi_(S_, { nombre: "Sala" })', { S_: J }), F = c.run('kindlePantallaCrearApi_(S_, { nombre: "Cuarto", perfil: "familia", perfil_nombre: "Ana" })', { S_: J }), G = c.run('kindlePantallaCrearApi_(S_, { nombre: "Otro", perfil: "familia", perfil_nombre: "Bea" })', { S_: J });
  const lista = JSON.parse(c.props.KINDLE_PANTALLAS), dF = lista.find(x => x.nombre === 'Cuarto'), dG = lista.find(x => x.nombre === 'Otro');
  /* El principal: sin Mis libros */
  const rp = post({ llave: P.llave, op: 'libros_mios' }), rpp = post({ llave: P.llave, op: 'libro_parte', libro: 'x'.repeat(30), desde: '0' });
  ok(rp.ok && rp.carpeta === false && rp.libros.length === 0 && !rpp.ok && rpp.estado === 404 && c.abiertas.length === 0, '15 · el Kindle del principal no tiene Mis libros (lista vacía; un libro, 404) y no se abre ninguna carpeta');
  /* La página: sin correo todavía, lo pide; con el de Mi tablero, lo usa */
  post({ llave: F.llave, vista: 'configurar', girar: '0' });
  const S = api({ accion: 'abrir', boleto: (JSON.parse(c.props.KINDLE_BOLETOS || '{}')[dF.huella] || {}).b }).sesion, v0 = api({ accion: 'libros', sesion: S });
  const k0 = post({ llave: F.llave, op: 'libros_mios' });
  ok(v0.ok && v0.libros.estado === 'sin_carpeta' && v0.libros.correo === '' && v0.libros.max_mb === 60 && v0.libros.tipos.join() === 'EPUB,PDF,MOBI' && k0.ok && k0.carpeta === false && k0.libros.length === 0,
    '15 · sin carpeta todavía: la página lo dice (y pide su correo) y el Kindle recibe la lista vacía');
  const c1 = api({ accion: 'libros_crear', sesion: S }), c2 = api({ accion: 'libros_crear', sesion: S, correo: 'no-es-correo' }), c3 = api({ accion: 'libros_crear', sesion: S, correo: ' Ana.Prueba@Prueba.test ' });
  const cfg = JSON.parse(c.props['KINDLE_MIS_LIBROS_' + dF.id] || '{}'), carp = carpetas[cfg.carpeta] || { editores: [] };
  ok(!c1.ok && /correo de Google/.test(c1.error) && !c2.ok && c3.ok && c3.creado && c.creadas.length === 1 && carp.nombre === 'Mis libros · Ana' && carp.editores.join() === 'ana.prueba@prueba.test'
    && cfg.correo === 'ana.prueba@prueba.test' && c3.libros.estado === 'listo' && c3.libros.carpeta === 'https://drive.google.com/drive/folders/' + cfg.carpeta && c3.libros.correo === 'a•••@prueba.test' && !JSON.stringify(c3).includes('ana.prueba@'),
    '15 · «Crear mi carpeta» con su correo (validado): UNA carpeta «Mis libros · Ana» de la cuenta del Hub, compartida con edición a su correo; la página ve el enlace y el correo con máscara');
  c.props['KINDLE_MI_TABLERO_' + dG.id] = JSON.stringify({ hoja: 'h'.repeat(30), carpeta: '', correo: 'bea@prueba.test', bloques: [] });
  post({ llave: G.llave, vista: 'configurar', girar: '0' });
  const SG = api({ accion: 'abrir', boleto: (JSON.parse(c.props.KINDLE_BOLETOS || '{}')[dG.huella] || {}).b }).sesion, vg = api({ accion: 'libros', sesion: SG }), cg = api({ accion: 'libros_crear', sesion: SG });
  const cfgG = JSON.parse(c.props['KINDLE_MIS_LIBROS_' + dG.id] || '{}'), carpG = carpetas[cfgG.carpeta] || { editores: [] };
  ok(vg.libros.estado === 'sin_carpeta' && vg.libros.correo === 'b•••@prueba.test' && cg.ok && carpG.editores.join() === 'bea@prueba.test' && cfgG.carpeta !== cfg.carpeta,
    '15 · si ya dio su correo en Mi tablero, la página lo muestra con máscara y «Crear mi carpeta» lo usa sin pedirlo otra vez');
  /* Lo que hay en su carpeta: solo lo de arriba, solo libros permitidos, nombres limpios */
  const EPUB = Buffer.concat([Buffer.from('504b0304', 'hex'), Buffer.from('e'.repeat(40))]), PDF = Buffer.from('%PDF-1.7\n' + 'p'.repeat(30)), MOBI = Buffer.concat([Buffer.alloc(60), Buffer.from('BOOKMOBI'), Buffer.from('m'.repeat(10))]);
  const e1 = poner(carp, 'Cien años.epub', EPUB), e2 = poner(carp, 'Notas.PDF', PDF, { mime: 'application/pdf' }), e3 = poner(carp, 'Viejo.mobi', MOBI, { mime: 'application/octet-stream' });
  const e4 = poner(carp, '../../etc/pass:wd*.epub', EPUB), e5 = poner(carp, 'Cien años.epub', EPUB);
  const malos = [poner(carp, 'Kindle.azw3', EPUB, { mime: 'application/octet-stream' }), poner(carp, 'foto.epub', EPUB, { mime: 'image/jpeg' }), poner(carp, 'Enorme.pdf', PDF, { mime: 'application/pdf', tam: 61 * 1024 * 1024 }),
    poner(carp, 'Un doc', EPUB, { mime: 'application/vnd.google-apps.document' }), poner(carp, 'Sin tipo.pdf', PDF, { mime: 'application/epub+zip' })];
  const sub = carpetaFalsa('dentro'); poner(sub, 'Escondido.epub', EPUB); const ajeno = poner(carpG, 'De Bea.epub', EPUB);
  delete c.cache['kml_l_' + dF.id]; c.abiertas = [];
  const k1 = post({ llave: F.llave, op: 'libros_mios' }), nombres = k1.libros.map(x => x.n);
  ok(k1.ok && k1.carpeta && nombres.join('|') === 'Cien años.epub|Notas.pdf|Viejo.mobi|etc pass wd.epub|Cien años (2).epub'
    && k1.libros.every(x => /^[A-Za-z0-9_-]{20,80}$/.test(x.id) && Object.keys(x).sort().join() === 'b,id,n') && k1.libros[0].b === EPUB.length && !malos.some(m => k1.libros.some(x => x.id === m.id)) && !k1.libros.some(x => x.id === ajeno.id)
    && c.abiertas.every(id => id === cfg.carpeta),
    '15 · la lista es solo de SU carpeta (ni subcarpetas ni la de otro Kindle), solo EPUB, PDF o MOBI de verdad (extensión y tipo) y de hasta 60 MB, con nombres limpios y sin repetir');
  /* Un libro por partes: solo un id de SU carpeta */
  c.run('KML_PARTE_ = 16');
  const p0 = post({ llave: F.llave, op: 'libro_parte', libro: e1.id, desde: '0' }), p1 = post({ llave: F.llave, op: 'libro_parte', libro: e1.id, desde: '32' }), b0 = c.bajados[0];
  ok(p0.ok && p0.desde === 0 && p0.total === EPUB.length && Buffer.from(p0.parte, 'base64').equals(EPUB.slice(0, 16)) && p1.ok && Buffer.from(p1.parte, 'base64').equals(EPUB.slice(32))
    && b0.id === e1.id && b0.rango === 'bytes=0-15' && b0.auth === 'Bearer token-de-prueba' && c.bajados[1].rango === 'bytes=32-43' && b0.canal === 'Kindle · Mis libros',
    '15 · el Hub baja de Drive solo ese pedazo (Range) con su propio permiso y lo devuelve; la última parte, lo que falta');
  c.googleSinRango = true;
  const p2 = post({ llave: F.llave, op: 'libro_parte', libro: e2.id, desde: '16' }); c.googleSinRango = false;
  ok(p2.ok && Buffer.from(p2.parte, 'base64').equals(PDF.slice(16, 32)), '15 · si Google manda el libro entero (sin Range), el Hub corta el pedazo pedido');
  const nb = c.bajados.length;
  const pa = post({ llave: F.llave, op: 'libro_parte', libro: ajeno.id, desde: '0' }), pb = post({ llave: G.llave, op: 'libro_parte', libro: e1.id, desde: '0' }), pc = post({ llave: F.llave, op: 'libro_parte', libro: malos[0].id, desde: '0' });
  const pd = post({ llave: F.llave, op: 'libro_parte', libro: '../' + e1.id, desde: '0' }), pe = post({ llave: F.llave, op: 'libro_parte', libro: e1.id, desde: '44' }), pf = post({ llave: F.llave, op: 'libro_parte', libro: e1.id, desde: '-1' });
  ok(!pa.ok && pa.estado === 404 && !pb.ok && pb.estado === 404 && !pc.ok && pc.estado === 404 && !pd.ok && !pe.ok && pe.estado === 416 && !pf.ok && c.bajados.length === nb,
    '15 · un libro de otro Kindle (con cualquiera de las dos llaves), uno que no es libro, un id con otra forma o un «desde» fuera del libro: no se baja nada de Drive');
  const nuevo = poner(carp, 'Recién subido.epub', EPUB), pn = post({ llave: F.llave, op: 'libro_parte', libro: nuevo.id, desde: '0' });
  ok(pn.ok && Buffer.from(pn.parte, 'base64').equals(EPUB.slice(0, 16)), '15 · uno recién subido (que la caché todavía no tenía) se encuentra leyendo la carpeta otra vez');
  const falso = poner(carp, 'Falso.epub', Buffer.from('esto no es un zip, es texto plano')), pz = post({ llave: F.llave, op: 'libro_parte', libro: falso.id, desde: '0' });
  ok(!pz.ok && pz.estado === 415 && /EPUB/.test(pz.error) && c.run('kmlFormatoOk_("a.mobi", B_)', { B_: Array.from(MOBI.slice(0, 16)) }) === false && c.run('kmlFormatoOk_("a.mobi", B_)', { B_: Array.from(MOBI) }) === true,
    '15 · la primera parte se revisa por dentro (EPUB = zip, PDF = %PDF, MOBI = BOOKMOBI): un archivo que no es lo que dice no se sirve');
  c.cache['kml_d_' + dF.id + '_' + c.run('kmtHoy_()')] = String(1024 * 1024 * 1024);
  const pt = post({ llave: F.llave, op: 'libro_parte', libro: e1.id, desde: '0' }); delete c.cache['kml_d_' + dF.id + '_' + c.run('kmtHoy_()')];
  ok(!pt.ok && pt.estado === 429, '15 · tope de 1 GB por Kindle por día');
  /* La página: nombres y tamaños; nunca ids */
  const v1 = api({ accion: 'libros', sesion: S }), tv = JSON.stringify(v1);
  ok(v1.ok && v1.libros.lista.length === 7 && v1.libros.lista[0].nombre === 'Cien años.epub' && v1.libros.lista[0].tam === EPUB.length && ![e1, e2, nuevo].some(a => tv.includes(a.id)) && !tv.includes('ana.prueba@'),
    '15 · la página ve la lista de su carpeta con nombre y tamaño (sin ids ni el correo entero)');
  /* Otro correo: se comparte con el nuevo y se deja de compartir con el anterior; la misma carpeta */
  const c4 = api({ accion: 'libros_crear', sesion: S, correo: 'ana2@prueba.test' });
  ok(c4.ok && c.creadas.length === 2 && JSON.parse(c.props['KINDLE_MIS_LIBROS_' + dF.id]).carpeta === cfg.carpeta && carp.editores.join() === 'ana2@prueba.test', '15 · otro correo: la misma carpeta, compartida con el nuevo y ya no con el anterior');
  /* Revocar corta todo; el código no busca ni abre otra cosa */
  c.run('kindlePantallaRevocarApi_(S_, { id: I_ })', { S_: J, I_: dF.id });
  const rv = post({ llave: F.llave, op: 'libros_mios' }), rv2 = api({ accion: 'libros', sesion: S });
  const src = sinComentarios(leer(path.join(DIR, 'kindlemislibros.js')));
  ok(!rv.ok && rv.estado === 401 && !rv2.ok && !/searchFiles|DriveApp\.getFiles|getFoldersByName|e\.parameter|UrlFetchApp/.test(src) && (src.match(/DriveApp\.getFolderById\(([^)]*)\)/g) || []).every(x => /getFolderById\(cfg\.carpeta\)/.test(x))
    && /alt=media/.test(src) && !/\burl\b\s*[:=]\s*[a-z]+\.url/.test(src),
    '15 · revocar el Kindle corta la lista y la página; el Hub solo abre la carpeta guardada (nunca busca ni usa una dirección que le manden)');
  const pag = leer(path.join(RAIZ, 'alma', 'kindle-bienvenida.html'));
  ok(/accion: 'libros'/.test(pag) && /libros_crear/.test(pag) && pag.includes('Abrir mi carpeta') && pag.includes('Los que compras en Amazon no se pueden') && pag.includes('en tu Kindle se queda') && !/Muy pronto/.test(pag),
    '15 · la página: «Tus libros» con su carpeta, cómo subir (EPUB, PDF o MOBI; los de Amazon no), la lista y que borrar en Drive no borra del Kindle');
}

/* 16 · Kindle, 5-dic-2026 (Juan: «al presionar Enfoque se cambia el menú … iconos diferentes»; «al actualizar dice que no tiene
   internet»): la tira del menú para Libros, Enfoque y Ajustes la dibuja el Hub (el mismo ktMenu_), y el Hub guarda el
   diagnóstico que manda el Kindle (X-Kindle-Diag) para verlo con kindle_versiones. */
{ const c = caja({ ahora: SABADO }), J = { email: JUAN.email };
  const post = x => { Object.keys(c.cache).filter(k => /^kp_min_/.test(k)).forEach(k => { delete c.cache[k]; }); return postHub(c, x); };
  const L = c.run('kindlePantallaCrearApi_(S_, { nombre: "Sala" })', { S_: J }).llave;
  const anchoMenu = (w, h) => { const z = String(c.run('ktZonasMenu_(W_, H_)', { W_: w, H_: h })).split(';')[0].split(':')[1].split(',').map(Number); return z[0] + z[2]; };
  for (const [w, h] of [[1024, 758], [1448, 1072], [1236, 1648]]) {
    for (const sel of ['libros', 'enfoque', 'ajustes']) {
      const r = post({ llave: L, vista: 'menu', nav: sel, girar: '0', ancho: Math.min(w, h), alto: Math.max(w, h) }), pg = r.png && leerPng(Buffer.from(r.png, 'base64'));
      const a = Math.max(w, h), b = Math.min(w, h), mw = anchoMenu(a, b);
      ok(r.ok && r.vista === 'menu' && pg && pg.ancho === mw && pg.alto === b && zonasPasan(r.zonas) && String(r.zonas).split(';').length === 10,
        `16 · tira del menú ${sel} en ${a} × ${b}: ${mw} de ancho (el borde de las zonas del menú) y ${b} de alto` + (pg ? ` (llegó ${pg.ancho} × ${pg.alto})` : ''));
    }
  }
  const tx = c.run('kpMenuTira_({ id: "x", nombre: "x" }, 1024, 758, "enfoque").ok') && c.run('kpMenuTira_({ id: "x", nombre: "x" }, 1024, 758, "casa")');
  ok(tx && tx.ok === false && post({ llave: L, vista: 'menu', nav: '../x', girar: '0' }).ok === false, '16 · solo hay tira para libros, enfoque y ajustes');
  /* El mismo dibujo que el menú de las pantallas del Hub: la franja de la izquierda de Spacio es igual pixel a pixel a la tira */
  const rs = post({ llave: L, vista: 'menu', nav: 'ajustes', girar: '0', ancho: 758, alto: 1024 }), ps = leerPng(Buffer.from(rs.png, 'base64'));
  const lz = c.run('(function () { var lz = kpLienzo_(1024, 758, 34); ktMenu_(ktPincel_(lz), "ajustes", kpfPerfil_({ id: "x", nombre: "x" }).menu); return lz; })()');
  let distintos = 0; for (let y = 0; y < ps.alto; y++) for (let x = 0; x < ps.ancho; x++) if (ps.px[y * ps.ancho + x] !== lz.px[y * 1024 + x]) distintos++;
  ok(distintos === 0, '16 · la tira es el mismo ktMenu_ del tablero (0 pixeles distintos; había ' + distintos + ')');
  /* Diagnóstico: se guarda limpio y lo devuelve kindle_versiones */
  post({ llave: L, modo: 'mosaico', ancho: 758, alto: 1024, bateria: 90, cargando: 1, version: 25, diag: 'ota=error sin wifi;red=cm=no ko=si ruta=si por=ko curl=0;t=menu:ajustes@20,700' });
  const v1 = c.run('kpVersionesRobot_({})').kindles.find(k => k.nombre === 'Sala');
  post({ llave: L, modo: 'mosaico', ancho: 758, alto: 1024, bateria: 90, cargando: 1, version: 25, diag: 'ota=<script>' });
  const v2 = c.run('kpVersionesRobot_({})').kindles.find(k => k.nombre === 'Sala');
  ok(v1.diag === 'ota=error sin wifi;red=cm=no ko=si ruta=si por=ko curl=0;t=menu:ajustes@20,700' && v2.diag === v1.diag,
    '16 · el Hub guarda el diagnóstico del Kindle (última búsqueda, red, toques) y kindle_versiones lo muestra; uno con otros caracteres no entra');
  const w = sinComentarios(leer(path.join(RAIZ, 'kindle', 'worker', 'pantalla-puente.js')));
  ok(/X-Kindle-Diag/.test(w) && /diag: /.test(w) && /X-Kindle-Menu/.test(w) && /\|menu\)/.test(w.match(/const VISTAS_OK = [^\n]*/)[0]),
    '16 · el Worker pasa X-Kindle-Diag y la vista «menu» (con X-Kindle-Menu) al Hub');
}

/* 17 · Un Kindle en inglés (kindleidioma_vistas.js, 9-dic-2026, specs/2026-12-09-kindle-ingles T3) */
{ const J = { email: JUAN.email };
  const post = (cc, x) => { Object.keys(cc.cache).filter(k => /^kp_min_/.test(k)).forEach(k => { delete cc.cache[k]; }); return postHub(cc, x); };
  /* Datos en inglés (los del usuario no se traducen: así lo que quede en español es del Hub). */
  const RITMO_EN = [['06:30', '07:00', 'Wake up slowly', 'water, light'], ['07:00', '08:00', 'Breakfast together', 'pack the bags'], ['18:00', '19:00', 'Family dinner', 'cook together'], ['20:00', '21:00', 'Bedtime story', 'lights low']];
  const LUNES = Date.UTC(2026, 10, 30, 18, 40), c = caja({ ahora: LUNES, dia: '2026-11-30', ritmo: RITMO_EN });
  c.casaDisp = [{ id: 'luz_sala', nombre: 'Lamp', etiqueta: 'Lamp', sala: 'Kids room', tipo: 'luz', regulable: true }, { id: 'aire', nombre: 'Heater', etiqueta: 'Heater', sala: 'Kids room', tipo: 'aire' },
    { id: 'bocinas', nombre: 'Speakers', etiqueta: 'Speakers', sala: 'Música', tipo: 'musica' }];
  c.musicaSonando_ = () => ({ avance: 0.4, hay: true, suena: true, titulo: 'Moonlight Sonata', artista: 'Beethoven', dispositivo: 'Speaker', dispositivo_id: 'abc123' });
  const F = c.run('kindlePantallaCrearApi_(S_, { nombre: "Kid", perfil: "familia", perfil_nombre: "Kid" })', { S_: J });
  const lista = JSON.parse(c.props.KINDLE_PANTALLAS); lista[0].idioma = 'en'; c.props.KINDLE_PANTALLAS = JSON.stringify(lista);
  const dE = lista[0], dS = Object.assign({}, dE, { idioma: 'es' }), pfE = c.run('kpfPerfil_(D_)', { D_: dE });
  /* Español que no debe quedar: letras del español o palabras que solo dice el español (Valencia, Guatemala, Spacio y KOReader son nombres). */
  const ESP = /[ñáéíóú¿¡]|\b(de|del|la|las|los|el|que|para|con|sin|una?|hoy|ayer|toca|nada|todavía|aquí|ahora|hasta|semana|mañana|listo|prendid[oa]s?|apagad[oa]s?|casa|música|familia|ajustes|libros|inicio|lectura|ciudades|tablero|temas?|sonando|pausa|actualizado|batería|quedan|amanece|anochece|cuarto|tarjetas|lista|elige|arma|configura)\b/i;
  /* El crédito del QR con arte («Paul Cézanne, c. 1893») es el nombre del artista: no se traduce (Decisión 066). */
  const CREDITOS_QR = c.run('kqaObras_().map(function (o) { return o.artista + ", " + o.anio; })');
  const espanol = tx => tx.filter(t => ESP.test(t) && !/Misa|abuelos/.test(t) && CREDITOS_QR.indexOf(t) < 0);   // MANANA (el día siguiente de la caja) es dato del calendario
  const dib = (v, d, extra) => c.run('kpDibujar_(V_, 1024, 758, Date.now(), Object.assign({ horizontal: true, bateria: 70, perfil: kpfPerfil_(D_) }, X_))', { V_: v, D_: d, X_: extra || {} }).textos;
  ok(pfE.idioma === 'en' && pfE.menu.map(m => m[1]).join() === 'Home,Library,My dashboard,House,Music,Reading,Family,Focus,Cities,Settings' && c.run('kpfMenuTexto_(kpfPerfil_(D_))', { D_: dE }).indexOf('spacio:My%20dashboard') >= 0,
    '17 · inglés: el menú del perfil sale en inglés (Home, Library, My dashboard, House, Music, Reading, Family, Focus, Cities, Settings)');
  const pinc = c.run('ktPincel_(kpLienzo_(1024, 758, 0))'), maxW = c.run('KT_MENU_W_') - 8, tam = t => { let n = 14; while (n > 11 && pinc.w(t, 'negra', n) > maxW) n--; return n; };
  const anchos = pfE.menu.map(m => pinc.w(m[1], 'negra', tam(m[1]))), chicas = pfE.menu.filter(m => tam(m[1]) < 14).map(m => m[1] + ' ' + tam(m[1]) + ' px');
  ok(anchos.every(a => a <= maxW) && c.run('kpfPerfil_(null).menu').every(m => tam(m[1]) === 14), '17 · inglés: cada etiqueta del menú cabe en su columna (la más ancha ' + Math.round(Math.max.apply(null, anchos)) + ' px de ' + maxW + '; más chicas: ' + (chicas.join(', ') || 'ninguna') + '); las del español siguen en 14');
  const VISTAS = { tablero: {}, casa: {}, musica: {}, familia: {}, ciudades: {}, spacio: { mi_tablero: c.run('kmtVista_(D_)', { D_: dE }) }, configurar: { configurar: c.run('kbVista_(D_)', { D_: dE }) } };
  for (const v of Object.keys(VISTAS)) {
    const r = post(c, { llave: F.llave, vista: v, girar: '0' }), tx = dib(v, dE, VISTAS[v]), malos = espanol(tx);
    ok(r.ok && tx.length > 5 && !malos.length, `17 · inglés: ${v === 'spacio' ? 'Mi tablero (vacío)' : v} sin una palabra en español (${tx.length} textos)` + (malos.length ? ': «' + malos.slice(0, 3).join('», «') + '»' : ''));
  }
  for (const m of ['mosaico', 'horizontal', 'tablero', 'reposo', 'familia', 'fecha']) {
    const tx = c.run('kpDibujar_(M_, 758, 1024, Date.now(), { bateria: 70, perfil: kpfPerfil_(D_) })', { M_: m, D_: dE }).textos, malos = espanol(tx);
    ok(!malos.length, `17 · inglés: la pantalla de bloqueo ${m} sin español` + (malos.length ? ': «' + malos.slice(0, 3).join('», «') + '»' : ''));
  }
  const hora = dib('tablero', dE).concat(c.run('kpDibujar_("fecha", 758, 1024, Date.now(), { perfil: kpfPerfil_(D_) })', { D_: dE }).textos);
  ok(hora.some(t => /\b\d{1,2}:\d\d (AM|PM)\b/.test(t)) && !hora.some(t => /[ap]\. m\./.test(t)) && hora.some(t => /Monday|November/.test(t)), '17 · inglés: la hora con AM/PM y la fecha en inglés («Monday, November 30»)');
  /* Lo que llega como dato (el cielo, los avisos de Música y de «Nuestro ritmo», los estados de Casa, los modos): todo tiene su inglés. */
  const dic = c.run('kiDic_()'), datos = [].concat(['Despejado', 'Parcialmente nublado', 'Nublado', 'Niebla', 'Nieve', 'Tormenta', 'Lluvia', 'Clima'],
    c.run('Object.keys(KM_MUSICA_AVISOS_).map(function (k) { return KM_MUSICA_AVISOS_[k]; })'), c.run('[].concat.apply([], Object.keys(KM_RITMO_AVISOS_).map(function (k) { return KM_RITMO_AVISOS_[k]; }))'),
    c.run('Object.keys(KM_CASA_PEND_).map(function (k) { return KM_CASA_PEND_[k]; })'), c.run('Object.keys(KM_CASA_NOMBRE_VISTA_).map(function (k) { return KM_CASA_NOMBRE_VISTA_[k]; })'),
    c.run('Object.keys(KP_MODO_NOMBRE_).map(function (k) { return KP_MODO_NOMBRE_[k]; })'), c.run('KT_MENU_.map(function (m) { return m[1]; })'), c.run('CASA_COLORES_.map(function (x) { return x.etiqueta; })'),
    c.run('Object.keys(KX_HECHO_).map(function (k) { return KX_HECHO_[k]; })'), c.run('Object.keys(KX_MUSICA_HECHO_).map(function (k) { return KX_MUSICA_HECHO_[k]; })'),
    c.run('[KPF_MI_TABLERO_, KP_FRASE_, KB_SIN_KINDLE_, KMT_NO_ANOTO_, KX_LLAVE_VIEJA_, KX_REFRESCAR_]')), sinIngles = datos.filter(t => !Object.prototype.hasOwnProperty.call(dic, t));
  ok(!sinIngles.length, '17 · inglés: cada texto que llega como dato tiene su inglés en KI_EN_VISTAS_ (' + datos.length + ')' + (sinIngles.length ? ': falta «' + sinIngles[0] + '»' : ''));
  /* Los avisos que vuelven al Kindle: en inglés. */
  const rc = post(c, { llave: F.llave, vista: 'casa', girar: '0', nav: 'p0' }), ac = post(c, { llave: F.llave, op: 'accion', accion: 'casa', z: 'd0a', t: rc.boleto }), mal = post(c, { llave: F.llave, op: 'accion', accion: 'nada' });
  ok(ac.ok && ac.texto === 'Done: Lamp, off.' && !mal.ok && mal.error === 'That action does not exist.', '17 · inglés: lo que responde un toque («' + ac.texto + '», «' + mal.error + '»)');
  /* El mismo Kindle en español: igual que siempre (con «es», kiT_ devuelve el mismo texto). */
  const txS = dib('tablero', dS), txSinIdioma = dib('tablero', Object.assign({}, dE, { idioma: undefined }));
  ok(txS.includes('Mi tablero') && txS.includes('Casa') && JSON.stringify(txS) === JSON.stringify(txSinIdioma) && c.run('kpfPerfil_(null).menu.map(function (m) { return m[1]; }).join()') === 'Inicio,Libros,Spacio,Casa,Música,Lectura,Familia,Enfoque,Ciudades,Ajustes',
    '17 · español: con «es» o sin idioma (el principal) todo sale como antes');
  const imgE = post(c, { llave: F.llave, modo: 'tablero' }); lista[0].idioma = 'es'; c.props.KINDLE_PANTALLAS = JSON.stringify(lista);
  const imgS = post(c, { llave: F.llave, modo: 'tablero' });   // en el mismo minuto: la caché no le devuelve la inglesa
  ok(imgS.png && imgE.png && imgS.png !== imgE.png && imgE.nombre === 'Dashboard' && imgS.nombre === 'Tablero', '17 · la imagen guardada en la caché es de cada idioma (cambiar a español no deja la inglesa)');
}

process.exit(fallo);

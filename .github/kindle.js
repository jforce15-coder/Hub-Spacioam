/* Pantallas del Kindle (apps-script/kindle.js, kindle/, alma/kindle.html; #1128), con dobles de Google: sin internet ni
   hojas reales, y con datos INVENTADOS. El Kindle de Juan es un Paperwhite 2 (firmware 5.12): su navegador es un WebKit
   viejo, así que cada pantalla la arma el Hub (HTML sin JavaScript): el Kindle manda la llave en un formulario POST con un
   boleto de un solo uso y recoge la pantalla con <script src="…?kt=boleto">. Revisa:
   1. la llave del dispositivo nunca viaja en la URL: la entrada la manda solo en el cuerpo del formulario y la guarda en
      el navegador; el Hub la lee solo del cuerpo (nunca e.parameter); el boleto se entrega una vez y ninguna pantalla,
      enlace ni respuesta del boleto lleva la llave;
   2. el emparejamiento: el Hub guarda solo la huella (nunca la llave) y solo el administrador principal con su sesión
      aprueba, ve la lista o revoca;
   3. una llave revocada, vencida, inventada o mal escrita no lee nada (tampoco lo que ya estaba en la caché);
   4. cada pantalla sale con su lista cerrada de campos: Hola nunca trae teléfono, correo, código ni monto; Alma no trae el
      texto de los mensajes; Mi solo totales (ni socios ni propiedades por nombre);
   5. e-ink y Kindle viejo: el JavaScript de kindle/ es ES5 (sin flechas, let, const, clases, plantillas, promesas ni
      fetch), las pantallas que arma el Hub son HTML bien cerrado y sin scripts, sin animaciones, solo grises, toques de
      60 px y sin recargarse solas;
   7. la revisión de seguridad de #1129 y #1130: la sal de 128 bits del Hub en la llave; el boleto que no sale del generador de la
      llave; títulos de Alma sin montos, códigos ni nombres completos, y sin Health ni Relaciones; aprobar en dos pasos;
      el aviso la primera vez que un Kindle nuevo lee; sin llave viva no se guarda HTML; el tope por minuto; ?nuevo=1 y
      ?olvidar=1 con confirmación; y las pantallas que ve cada Kindle.
   node .github/kindle.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(f, 'utf8');

/* Funciones de verdad sacadas de su archivo (una declaración de una línea o hasta la llave que cierra en la columna 0). */
const sacar = (archivo, nombres) => { const s = leer(path.join(DIR, archivo)); return nombres.map(n => {
  const m = s.match(new RegExp('function ' + n + '\\([^)]*\\) \\{[^\\n]*\\}\\n|function ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}')); if (!m) throw new Error('no encontré ' + n + ' en ' + archivo); return m[0]; }).join('\n'); };
const vars = (archivo, nombres) => { const s = leer(path.join(DIR, archivo)); return nombres.map(n => { const m = s.match(new RegExp('var ' + n + ' = [^\\n]*')); if (!m) throw new Error('no encontré ' + n + ' en ' + archivo); return m[0]; }).join('\n'); };
const TABLERO = sacar('tarjeta.js', ['tvTxt_', 'tvDia_', 'tvFecha_', 'tvSecreto_', 'tvTapar_', 'tvSinTel_']) + '\n' + sacar('tablero.js', ['tdTxt_']) + '\n'
  + vars('tarjeta.js', ['TV_DIAS_', 'TV_MESES_', 'TV_SECRETO_CAMPO_', 'TV_SECRETO_TEXTO_', 'TV_TEL_', 'TV_CORREO_']).replace(/, TV_LETRA_ = [^;]*;/, ';');
const PRINCIPAL = sacar('paraclaude.js', ['esAdminPrincipal_', 'paraClaudePrincipalSes_']) + '\n' + sacar('llaves.js', ['llavesAdmin_']) + '\n' + leer(path.join(DIR, 'puertaadmin.js'));

const JUAN = { email: 'juan@prueba.test', nombre: 'Juan', principal: true, alternos: [], tels: ['50255550101'] };
const ANA = { email: 'ana@prueba.test', nombre: 'Ana', principal: false, alternos: [], tels: ['50255550102'] };
const UA_KINDLE = 'Mozilla/5.0 (X11; U; Linux armv7l like Android; en-us) AppleWebKit/531.2+ Kindle/3.0+';
const UA_OTRO = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15';
/* Datos inventados con todo lo que NUNCA debe salir: teléfonos, correos, códigos de puerta y montos. */
const HOY = '2026-11-28', MAN = '2026-11-29';
const FICHA = (o) => Object.assign({ codigo: 'HMPRUEBA01', estado: 'reserva', registro: 'completo', pago: 'USD 350.00', canal: 'airbnb', huespedes: '2', entrada: HOY, salida: MAN }, o);
const PAQUETE = { clave: 'llegadas_salidas', hoy: HOY, de: new Date().toISOString(), hecho: new Date().toISOString(), dias: {
  [HOY]: { llegadas: [
    FICHA({ huesped: 'Ana María Prueba', nombre: 'Ana', propiedad: 'Z4 - Rue - 301', hora: '3 p. m.', codigo_puerta: '4821#', telefono: '+502 5555 0123', correo: 'ana@prueba.test' }),
    FICHA({ huesped: 'Beto +502 5555 0199 beto@prueba.test', nombre: 'Beto', propiedad: 'Z10 - Brunelo - 1203', hora: 'código 4821' }),
    FICHA({ huesped: 'Carla', propiedad: 'Z14 - Mónaco - C4', hora: '' })],
    salidas: [FICHA({ huesped: 'Dora Inventada', propiedad: 'Z4 - Rue - 301', hora: '11 a. m.', monto: 'Q 1,200' })] },
  [MAN]: { llegadas: [FICHA({ huesped: 'Eva Prueba López', propiedad: 'Z10 - Brunelo - 1203', hora: '15:00', total: 480 })], salidas: [] } } };
const INBOX = [
  { conv_id: 'res-1', tipo: 'reserva', huesped: 'Fede Inventado', propiedad: 'Z4 - Rue - 301', ultimo_de: 'guest', ultimo_texto: 'El código 4821 no abre, llámame al +502 5555 0177', ultimo_guest_ts: new Date(Date.now() - 2 * 3600e3).toISOString(), no_requiere: '' },
  { conv_id: 'wa:50255550188', tipo: 'whatsapp', huesped: 'Equipo Prueba', propiedad: '', ultimo_de: 'guest', ultimo_texto: 'hola', ultimo_guest_ts: new Date().toISOString() },
  { conv_id: 'res-2', tipo: 'reserva', huesped: 'Gaby', propiedad: 'Z10 - Brunelo - 1203', ultimo_de: 'host', ultimo_texto: 'listo', ultimo_guest_ts: new Date().toISOString() }];
/* Los títulos libres de Pendientes (inventados): montos, un código de puerta, un nombre completo, Health y Relaciones. */
const PEND = { ok: true, atencion: [
  { titulo: 'Llamar a Ana al +502 5555 0144 por el reembolso', area: 'proposito', id: 'p1', telefono: '+502 5555 0144' },
  { titulo: 'Revisar el wifi de Rue 301 (clave 98765432)', area: 'proposito', id: 'p2' },
  { titulo: 'Pagar $350 a la plomería', area: 'finanzas', id: 'p3' },
  { titulo: 'Cobrar Q 1,200 de la limpieza de Bonadiez 1001', area: 'finanzas', id: 'p4' },
  { titulo: 'Decirle a Fede que abre con 4821#', area: 'proposito', id: 'p5' },
  { titulo: 'Llamar a Ana María Prueba López por la reserva', area: 'proposito', id: 'p6' },
  { titulo: 'Cita con el doctor Inventado el martes', area: 'health', id: 'p7' },
  { titulo: 'Cumpleaños de mi tía Inventada', area: 'relaciones', id: 'p8' }] };
const PROPS = { 1: 'Z4 - Rue - 301', 2: 'Z10 - Brunelo - 1203', 3: 'Z14 - Mónaco - C4', 4: 'Z10 - Bonadiez - 1001' };
const FILAS_MI = [
  { usuario: 'socio-secreto-1', prop: 'Z4 - Rue - 301', mes: '2026-10', noches: 26, estadias: 5, bruto: 2000, fee: 400, insumos: 50, reparaciones: 0, neto: 1550, neto2: 1500, adr: 77, ocupAj: 26 / 31 },
  { usuario: 'socio-secreto-2', prop: 'Z10 - Brunelo - 1203', mes: '2026-10', noches: 20, estadias: 4, bruto: 1800, fee: 360, insumos: 40, reparaciones: 10, neto: 1390, neto2: 0, adr: 90, ocupAj: 20 / 31 },
  { usuario: 'socio-secreto-1', prop: 'Z4 - Rue - 301', mes: '2026-09', noches: 22, estadias: 4, bruto: 1700, fee: 340, insumos: 30, reparaciones: 0, neto: 1330, neto2: 1300, adr: 77, ocupAj: 22 / 30 }];

function caja(admins) {
  const props = {}, cache = {}, filas = [], avisos = [];
  const sha = s => Array.from(crypto.createHash('sha256').update(String(s), 'utf8').digest()).map(b => (b > 127 ? b - 256 : b));
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp, isFinite, parseInt, Boolean,
    CFG: { TZ: 'America/Guatemala', TAB_LOG: 'ALMA_LOG' },
    Utilities: { getUuid: () => crypto.randomUUID(), computeDigest: (alg, s) => sha(s), DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      formatDate: (d, tz, f) => { const x = new Date(d).toISOString(); return f === 'yyyy-MM' ? '2026-11' : f === 'H:mm' ? x.slice(11, 16) : x.slice(0, 16).replace('T', ' '); } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    hoja_: () => ({ appendRow: r => filas.push(r) }),
    cupoCanal_: () => {}, cupoFuncion_: () => {},
    ContentService: { MimeType: { JAVASCRIPT: 'js' }, createTextOutput: t => ({ t, setMimeType(m) { this.m = m; return this; } }) },
    adminsOp_: () => admins,
    adminPorEmail_: e => { e = String(e || '').trim().toLowerCase(); return admins.find(a => a.email === e) || (e ? { email: e, nombre: e, tels: [], principal: false } : null); },
    vozWebAdmin_: ses => (!ses ? admins.find(a => a.principal) || null : null),
    AREAS_: [{ k: 'proposito', n: 'Propósito' }, { k: 'relaciones', n: 'Relaciones' }, { k: 'finanzas', n: 'Finanzas' }, { k: 'health', n: 'Health' }],
    pendientesTodo_: () => PEND, hubInbox_: () => INBOX, nombresPropiedades_: () => PROPS,
    avisoPoner_: (adm, tipo, d, id, o) => { avisos.push({ adm, tipo, d, id, o }); return 'ok'; },
    AMLS_CLAVE_: 'llegadas_salidas', amanoLeer_: () => null, amlsUsable_: () => false, amlsArmar_: () => JSON.parse(JSON.stringify(PAQUETE)), amanoGuardar_: () => {},
    sumarDias_: (f, n) => { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); },
    tvLugar_: n => String(n || '').replace(/\s+-\s+/, ' · ').replace(/\s+-\s+/, ' '),
    ahora_: () => new Date('2026-11-28T12:00:00Z')
  };
  vm.createContext(ctx);
  vm.runInContext(TABLERO + '\n' + PRINCIPAL + '\n' + leer(path.join(DIR, 'reportemes.js')) + '\n' + leer(path.join(DIR, 'horapantalla.js')) + '\n' + leer(path.join(DIR, 'kindle.js')), ctx);
  vm.runInContext('rmesFilas_ = function () { return FILAS_MI_; };', Object.assign(ctx, { FILAS_MI_: FILAS_MI }));
  ctx.props = props; ctx.cache = cache; ctx.filas = filas; ctx.avisos = avisos;
  ctx.run = (src, extra) => { Object.assign(ctx, extra || {}); return vm.runInContext(src, ctx); };
  return ctx;
}
/* kdlPagina_: HTML (texto) con la llave viva; si no, una marca (objeto). */
const pagina = (c, campos) => c.run('kdlPagina_(B_)', { B_: Object.assign({ alto: '1024', ancho: '758' }, campos) });
const codigoDe = m => (m && typeof m === 'object' && /^\d{6}$/.test(m.codigo || '') ? m.codigo : '');
const PARTE = n => crypto.createHash('sha256').update('parte-' + n).digest('hex').slice(0, 32);
/* Emparejar como lo hace la entrada: «pedir» con su parte → la marca con el código y la sal; la llave es kdl_ + parte + sal. */
const pedirCodigo = (c, n, extra) => { const m = pagina(c, Object.assign({ op: 'pedir', parte: PARTE(n), azar: 'crypto', equipo: UA_KINDLE }, extra)); return { m, cod: codigoDe(m), L: m && m.sal ? 'kdl_' + PARTE(n) + m.sal : '' }; };
const hub = (c, fn, ses, b) => c.run(fn + '(SES_, B_)', { SES_: ses, B_: b });
/* Aprobar en dos pasos: consultar y aprobar. */
const aprobar = (c, ses, cod, b) => { hub(c, 'kindleConsultarApi_', ses, { codigo: cod }); return hub(c, 'kindleAprobarApi_', ses, Object.assign({ codigo: cod }, b)); };
const LLAVE = n => 'kdl_' + crypto.createHash('sha256').update('prueba-' + n).digest('hex');
const formulario = campos => Object.keys(campos).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(campos[k])).join('&');
const todoTexto = c => JSON.stringify(c.props) + JSON.stringify(c.cache);
const conDatos = html => typeof html === 'string' && /id="k-cuerpo"><div class="(sec|f|vac)"/.test(html) && !/k-sin-permiso|k-par/.test(html);
const claves = (o, out) => { out = out || new Set(); if (Array.isArray(o)) o.forEach(x => claves(x, out)); else if (o && typeof o === 'object') Object.keys(o).forEach(k => { out.add(k); claves(o[k], out); }); return out; };
const permitidas = (c, listas) => new Set([].concat(...listas.map(l => c.run('KDL_CAMPOS_[' + JSON.stringify(l) + ']'))));
const NUNCA = [[/@/, 'un correo'], [/\d{7,}/, 'un teléfono o un número largo'], [/5555/, 'un teléfono inventado'], [/4821/, 'el código de la puerta'], [/98765432/, 'la clave del wifi'],
  [/USD|\$|\bQ\s?\d|1,200|350/, 'un monto'], [/HMPRUEBA/, 'el código de la reserva'], [/llámame|no abre/, 'el texto del mensaje']];


/* HTML bien cerrado (lo que arma el Hub): cada etiqueta abre y cierra, y todo & es una entidad. */
function xhtmlBien(html) {
  const sinDecl = html.replace(/^<\?xml[^>]*\?>\s*/, ''), pila = [], re = /<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g; let m;
  if (/&(?!(amp|lt|gt|quot|#\d+);)/.test(sinDecl)) return 'un & suelto';
  while ((m = re.exec(sinDecl))) { if (m[4]) continue; if (!m[1]) pila.push(m[2]); else if (pila.pop() !== m[2]) return 'cierra </' + m[2] + '> fuera de orden'; }
  return pila.length ? 'quedan abiertas: ' + pila.join(', ') : '';
}
/* ES5: sin acorn (la revisión corre sin instalar nada), se quitan comentarios, textos y expresiones regulares y se buscan
   las piezas de después de 2009. Con acorn a la mano (node_modules), además se compila con ecmaVersion 5. */
function noEs5(src) {
  const limpio = src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/.*$/gm, '$1').replace(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g, '""').replace(/\/(?:\\.|\[[^\]]*\]|[^\/\n\\])+\/[gimy]*/g, '/x/');
  const malos = [[/=>/, 'función flecha'], [/\blet\s/, 'let'], [/\bconst\s/, 'const'], [/\bclass\s/, 'class'], [/`/, 'plantilla con `'], [/\.\.\./, '... (spread)'],
    [/\bfor\s*\([^)]*\bof\b/, 'for…of'], [/\basync\b|\bawait\b/, 'async/await'], [/\bPromise\b/, 'Promise'], [/\bfetch\s*\(/, 'fetch'], [/\bSymbol\b|\bMap\s*\(|\bSet\s*\(/, 'Symbol, Map o Set'], [/\bfunction\s*\w*\s*\([^)]*=/, 'parámetro con valor por omisión']];
  const hay = malos.filter(([re]) => re.test(limpio)).map(([, q]) => q);
  let acorn = null; for (const d of [path.join(RAIZ, 'node_modules'), '/opt/node-tools/node_modules']) { try { acorn = require(path.join(d, 'acorn')); break; } catch (e) {} }
  if (acorn) { try { acorn.parse(src, { ecmaVersion: 5 }); } catch (e) { hay.push('no compila como ES5 (' + e.message + ')'); } }
  return hay;
}

/* La entrada (kindle/kindle.js) corriendo de verdad, con un DOM de mentira: lo que guarda, lo que manda y lo que muestra.
   Cuenta cuántas veces se usa Math.random y crypto.getRandomValues (el boleto no debe usarlos). */
function entrada(o) {
  o = Object.assign({ search: '', guardada: null, conCrypto: true, hora: 1764331200000 }, o);
  class El {
    constructor(id) { this.id = id; this.style = {}; this.hijos = []; this.value = ''; this.parentNode = { removeChild() {} }; this._html = ''; }
    set innerHTML(v) { this._html = String(v); this.hijos = []; } get innerHTML() { return this._html; }
    appendChild(h) { this.hijos.push(h); return h; }
    get texto() { return this.hijos.map(h => (h.t != null ? h.t : h.texto || '')).join(''); }
  }
  const els = {}, el = id => els[id] || (els[id] = new El(id)), cuenta = { random: 0, crypto: 0 }, enviados = [], store = {};
  if (o.guardada) store.kindle_llave = o.guardada;
  const form = el('k-form'); form.action = 'https://script.google.com/macros/s/PRUEBA/exec';
  form.submit = () => { const v = {}; Object.keys(els).filter(k => /^f-/.test(k)).forEach(k => { v[k.slice(2)] = els[k].value; }); enviados.push(v); };
  const ctx = {
    document: { getElementById: el, createElement: () => new El(''), createTextNode: t => ({ t }), getElementsByTagName: () => [el('head')], cookie: '', documentElement: {}, title: '' },
    location: { search: o.search, href: 'https://hub.spacioam.com/kindle/' + o.search },
    history: { replaceState: (a, b, u) => { ctx.location.search = u.replace(/^\.\//, ''); } },
    navigator: { userAgent: UA_KINDLE }, innerHeight: 1024, innerWidth: 758,
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    Math: Object.assign(Object.create(Math), { random: () => { cuenta.random++; return 0.5; } }),
    Date: function () { return { getTime: () => o.hora }; },
    setTimeout: () => 0, RegExp, String, Uint8Array
  };
  if (o.conCrypto) ctx.crypto = { getRandomValues: a => { cuenta.crypto++; crypto.randomFillSync(a); return a; } };
  ctx.window = ctx; ctx.KINDLE_PRUEBA = api => { ctx.api = api; };
  vm.createContext(ctx);
  vm.runInContext(leer(path.join(RAIZ, 'kindle', 'kindle.js')), ctx);
  const visible = id => el(id).style.display === 'block';
  return { ctx, api: ctx.api, els, el, cuenta, enviados, store, visible };
}

/* 1 · La llave nunca en la URL */
{ const js = leer(path.join(RAIZ, 'kindle', 'kindle.js')), html = leer(path.join(RAIZ, 'kindle', 'index.html')), cod = leer(path.join(DIR, 'Código.js')), k = leer(path.join(DIR, 'kindle.js'));
  ok(/<form id="k-form" method="post" target="k-envio" action="https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec"/.test(html) && /<iframe name="k-envio"/.test(html) && /name="llave" id="f-llave"/.test(html) && /name="boleto" id="f-boleto"/.test(html) && /name="parte" id="f-parte"/.test(html) && /name="azar" id="f-azar"/.test(html), '1 · la entrada manda un formulario POST al marco escondido, con la llave (o la parte y el azar al pedir) y el boleto en el cuerpo');
  const conUrl = js.split('\n').filter(l => /llave|\bv\b|\bl\b|guardada|pendiente|\bbase\b/.test(l) && /location\.(href|hash|search)\s*=|\.href\s*=|window\.open|\.src\s*=|replaceState\([^)]*(llave|\bl\b|\bv\b|guardada|pendiente|base)/.test(l.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/g, '')));
  ok(!conUrl.length && !/XMLHttpRequest|\.open\(/.test(js), '1 · ninguna línea pone la llave en la URL, un enlace o el historial, y no hay XHR' + (conUrl.length ? ': ' + conUrl[0].trim().slice(0, 90) : ''));
  ok(/s\.src = HUB \+ '\?kt=' \+ boleto \+ '&n=' \+ intento;/.test(js) && (js.match(/\.src\s*=/g) || []).length === 1, '1 · el único script que se pide lleva solo el boleto');
  ok(/var INTENTOS = \d+/.test(js) && /if \(intento >= INTENTOS\)/.test(js), '1 · si la pantalla no llega, pide unas pocas veces y lo dice (nunca se queda recargando)');
  ok(/history\.replaceState\(null, '', '\.\/\?ver=menu'\)/.test(js), '1 · la dirección que queda en el historial es solo ?ver=menu');
  ok(/localStorage\.setItem\(CLAVE, v\)/.test(js) && (js.match(/document\.cookie = CLAVE \+ '=[^;\n]*/g) || []).every(x => /path=\/kindle\/;[^']*secure/.test(js.slice(js.indexOf(x), js.indexOf(x) + 140))), '1 · se guarda en localStorage; la cookie, solo si no se puede, solo en /kindle/ y solo por https');
  ok(!/sa-sesion\.js|sa-nav\.js|<script src="(?!kindle\.js)/.test(html), '1 · la entrada no carga sa-sesion ni otras librerías: solo kindle.js');
  ok(/const __kdl = typeof kindleFormulario_ === 'function' && kindleFormulario_\(e\); if \(__kdl\) return __kdl;/.test(cod) && cod.indexOf('kindleFormulario_(e)') < cod.indexOf("JSON.parse((e && e.postData"), '1 · doPost atiende el formulario del Kindle antes de leer JSON');
  const fnB = k.slice(k.indexOf('function kindleBoleto_('), k.indexOf('\n}\n', k.indexOf('function kindleBoleto_(')));
  ok(/const __kt = q\.kt && typeof kindleBoleto_ === 'function' && kindleBoleto_\(q\); if \(__kt\) return __kt;/.test(cod) && !/llave|kdlPagina_|kdlDispositivo_/.test(fnB), '1 · doGet (la URL) solo entrega una pantalla ya hecha por su boleto: no lee llaves ni decide nada');
  ok(!/e\.parameter|\.parameter\b|queryString/.test(k.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), '1 · apps-script/kindle.js nunca lee e.parameter');
  const c = caja([JUAN]), B = 'ab'.repeat(16);
  ok(c.run('kindleFormulario_(E_)', { E_: { parameter: { kindle: '1', op: 'pedir', parte: PARTE(1), boleto: B }, postData: undefined } }) === null, '1 · kindle=1, la parte y el boleto en la URL (sin cuerpo) no hacen nada');
  ok(c.run('kindleFormulario_(E_)', { E_: { postData: { type: 'application/json', contents: '{"kindle":1}' } } }) === null, '1 · un JSON no es el formulario del Kindle');
  const sinB = c.run('kindleFormulario_(E_)', { E_: { postData: { type: 'application/x-www-form-urlencoded', contents: formulario({ kindle: 1, op: 'pedir', parte: PARTE(1) }) } } });
  ok(sinB && sinB.t === 'falta el boleto' && !Object.keys(c.cache).some(x => /^kdl_(b|cod)_/.test(x)), '1 · sin boleto no se arma ni se guarda nada');
  const r = c.run('kindleFormulario_(E_)', { E_: { postData: { type: 'application/x-www-form-urlencoded', contents: formulario({ kindle: 1, op: 'pedir', parte: PARTE(1), azar: 'crypto', boleto: B, ver: 'menu', alto: 1024, ancho: 758, equipo: UA_KINDLE }) } } });
  ok(r && r.t === 'ok' && c.cache['kdl_b_' + B], '1 · el POST responde solo «ok» y deja la respuesta bajo su boleto');
  const j = c.run('kindleBoleto_(Q_)', { Q_: { kt: B } });
  let recibido; vm.runInNewContext(j.t, { kindleRecibir: h => { recibido = h; } });
  ok(j.m === 'js' && /^kindleRecibir\(/.test(j.t) && /^\d{6}$/.test((recibido || {}).codigo || '') && /^[a-f0-9]{32}$/.test((recibido || {}).sal || ''), '1 · el script del boleto entrega la marca del código, con la sal (JavaScript que llama a kindleRecibir)');
  ok(j.t.indexOf(PARTE(1)) < 0 && !/[\u2028\u2029]/.test(j.t), '1 · la respuesta del boleto nunca lleva la parte del Kindle');
  let otra; vm.runInNewContext(c.run('kindleBoleto_(Q_)', { Q_: { kt: B } }).t, { kindleRecibir: h => { otra = h; } });
  ok(otra === null, '1 · el boleto sirve una sola vez');
  ok(c.run('kindleBoleto_(Q_)', { Q_: { kt: 'xx' } }) === null && c.run('kindleBoleto_(Q_)', { Q_: { kt: LLAVE(1) } }) === null, '1 · un boleto mal escrito (o una llave en su lugar) no es del Kindle');
  ok(!/callback|\bcb\b/.test(fnB), '1 · el nombre de la función del script es fijo (nunca sale de la URL)');
  ok(c.run('kdlUrl_(O_)', { O_: { ver: 'alma', p: 2, llave: LLAVE(1), fresco: 1 } }) === 'https://hub.spacioam.com/kindle/?ver=alma&p=2&fresco=1' && c.run('kdlUrl_(O_)', { O_: { ver: LLAVE(1) } }) === 'https://hub.spacioam.com/kindle/', '1 · los enlaces de vuelta solo llevan ver, p, fresco, ya, nuevo y olvidar (cortos); la llave no cabe');
  const L1 = 'kdl_' + PARTE(1) + recibido.sal;
  hub(c, 'kindleConsultarApi_', { email: 'juan@prueba.test' }, { codigo: recibido.codigo }); hub(c, 'kindleAprobarApi_', { email: 'juan@prueba.test' }, { codigo: recibido.codigo });
  const B2 = 'cd'.repeat(16);
  c.run('kindleFormulario_(E_)', { E_: { postData: { type: 'application/x-www-form-urlencoded', contents: formulario({ kindle: 1, op: 'ver', llave: L1, boleto: B2, ver: 'menu', alto: 1024, ancho: 758 }) } } });
  let menu; vm.runInNewContext(c.run('kindleBoleto_(Q_)', { Q_: { kt: B2 } }).t, { kindleRecibir: h => { menu = h; } });
  ok(typeof menu === 'string' && /Pantallas/.test(menu) && menu.indexOf(L1) < 0, '1 · con la llave viva, el boleto trae la pantalla (HTML) y nunca la llave');
  const enlaces = ((menu || '').match(/href="([^"]*)"/g) || []);
  ok(enlaces.length && enlaces.every(h => /^href="https:\/\/hub\.spacioam\.com\/kindle\/(\?[a-z0-9=&;]*)?"$/.test(h.replace(/&amp;/g, '&'))), '1 · todos los enlaces de la pantalla vuelven a hub.spacioam.com/kindle'); }

/* 2 · Emparejar: la huella y solo el principal */
{ const c = caja([JUAN, ANA]), { m: p, cod, L } = pedirCodigo(c, 2);
  ok(/^\d{6}$/.test(cod), '2 · pedir muestra un código de 6 dígitos');
  ok(todoTexto(c).indexOf(L) < 0 && todoTexto(c).indexOf(p.sal) < 0 && todoTexto(c).indexOf(PARTE(2)) < 0, '2 · la caché y las Propiedades guardan solo la huella: nunca la llave, la parte ni la sal');
  const otraVez = pagina(c, { op: 'ver', llave: L });
  ok(codigoDe(otraVez) === cod && !otraVez.sal, '2 · ver con la llave en espera muestra el mismo código, ya sin la sal (sale una sola vez)');
  ok(!conDatos(pagina(c, { op: 'ver', ver: 'alma', llave: L })) && codigoDe(pagina(c, { op: 'ver', ver: 'alma', llave: L })) === cod, '2 · antes de aprobar, la llave no lee nada: ve el código');
  ok(pagina(c, { op: 'ver', ver: 'menu', ya: '1', llave: L }).todavia === 1, '2 · «Ya lo aprobé» antes de aprobar: lo dice');
  ok(pagina(c, { op: 'pedir', parte: 'corta' }).aviso === 'no', '2 · una parte mal escrita no pide código');
  for (const [ses, como] of [[null, 'sin sesión (la llave vieja del Hub o un robot)'], [{}, 'con una sesión sin correo'], [{ email: 'ana@prueba.test' }, 'con otro administrador'], [{ email: 'nadie@prueba.test' }, 'con alguien que no es administrador']]) {
    ok(hub(c, 'kindleConsultarApi_', ses, { codigo: cod }).ok === false, '2 · consultar ' + como + ': no');
    const r = hub(c, 'kindleAprobarApi_', ses, { codigo: cod, nombre: 'Sala' });
    ok(r.ok === false && !c.props.KINDLE_DISPOSITIVOS, '2 · aprobar ' + como + ': no');
    ok(hub(c, 'kindleListaApi_', ses).ok === false, '2 · ver la lista ' + como + ': no');
  }
  { const c2 = caja([Object.assign({}, ANA)]); const cod2 = pedirCodigo(c2, 9).cod;
    ok(aprobar(c2, { email: 'ana@prueba.test' }, cod2).ok === false, '2 · sin nadie marcado como principal, un administrador tampoco aprueba'); }
  ok(aprobar(c, { email: 'juan@prueba.test' }, '000000').ok === false, '2 · un código que nadie pidió no aprueba nada');
  const a = aprobar(c, { email: 'juan@prueba.test' }, cod.slice(0, 3) + ' ' + cod.slice(3), { nombre: 'Kindle <b>sala</b>' });
  ok(a.ok && a.dispositivo.estado === 'activo' && a.dispositivo.nombre === 'Kindle bsala/b', '2 · el principal con su sesión lo aprueba (y el nombre va sin < >)');
  ok(!('huella' in a.dispositivo) && todoTexto(c).indexOf(L) < 0, '2 · lo aprobado no devuelve la huella y nada guarda la llave');
  ok(aprobar(c, { email: 'juan@prueba.test' }, cod).ok === false, '2 · el mismo código no sirve dos veces');
  ok(c.filas.length === 1 && /KINDLE/.test(c.filas[0].join(' ')) && c.filas[0].join(' ').indexOf(L) < 0, '2 · queda la huella en ALMA_LOG (quién y cuándo), sin la llave');
  ok(pagina(c, { op: 'ver', ver: 'alma', llave: LLAVE(3) }).aviso === 'codigo', '2 · otro navegador con otra llave no ve nada, aunque sepa el código');
  ok(conDatos(pagina(c, { op: 'ver', ver: 'alma', llave: L })), '2 · aprobado: lee su pantalla');
  const l = hub(c, 'kindleListaApi_', { email: 'juan@prueba.test' });
  ok(l.ok && l.dispositivos.length === 1 && l.dispositivos[0].ultimo && l.dispositivos[0].equipo === 'Kindle' && JSON.stringify(l).indexOf('huella') < 0, '2 · la lista dice cuándo leyó por última vez y no trae la huella');

  /* 3 · Revocada, vencida, inventada */
  ok(hub(c, 'kindleRevocarApi_', { email: 'ana@prueba.test' }, { id: a.dispositivo.id }).ok === false, '3 · otro administrador no revoca');
  ok(c.cache.kdl_p_alma, '3 · (la pantalla Alma quedó en la caché)');
  ok(hub(c, 'kindleRevocarApi_', { email: 'juan@prueba.test' }, { id: a.dispositivo.id }).ok === true, '3 · el principal revoca');
  const rv = pagina(c, { op: 'ver', ver: 'alma', llave: L });
  ok(!conDatos(rv) && rv.aviso === 'revocado', '3 · revocada: no lee nada, ni lo que estaba en la caché');
  const nueva = pedirCodigo(c, 5, { llave: L });
  ok(nueva.cod && c.run('kdlHuella_(L_)', { L_: L }) !== c.run('kdlHuella_(L_)', { L_: nueva.L }), '3 · revocada: pedir de nuevo arma otra llave (la parte nueva + otra sal); la llave vieja que venga en el formulario no cuenta');
  const p4 = pedirCodigo(c, 4); aprobar(c, { email: 'juan@prueba.test' }, p4.cod);
  const lista = JSON.parse(c.props.KINDLE_DISPOSITIVOS); lista[lista.length - 1].vence = Date.now() - 1000; c.props.KINDLE_DISPOSITIVOS = JSON.stringify(lista);
  const vc = pagina(c, { op: 'ver', ver: 'hola', llave: p4.L });
  ok(!conDatos(vc) && vc.aviso === 'vencido', '3 · vencida: no lee nada');
  for (const [ll, como] of [[LLAVE(5), 'inventada'], ['', 'vacía'], [undefined, 'que no llega'], ['kdl_' + 'g'.repeat(64), 'mal escrita'], [p4.L.toUpperCase(), 'en mayúsculas']])
    ok(!conDatos(pagina(c, { op: 'ver', ver: 'todo', llave: ll })), '3 · una llave ' + como + ' no lee nada'); }

/* 4 · Listas cerradas, con datos inventados */
{ const c = caja([JUAN, ANA]), { cod, L } = pedirCodigo(c, 6); aprobar(c, { email: 'juan@prueba.test' }, cod);
  const dat = p => c.run('kdlDatos_(P_, true)', { P_: p }).datos;
  const h = dat('hola'), hs = JSON.stringify(h);
  ok(h.dias.length === 2 && h.dias[0].llegadas.length === 3 && h.dias[0].salidas.length === 1 && h.dias[1].llegadas.length === 1, '4 · Hola: llegadas y salidas de hoy y mañana');
  ok(h.dias[0].llegadas[0].quien === 'Ana P.' && /Rue/.test(h.dias[0].llegadas[0].donde) && h.dias[0].llegadas[0].hora === '3 p. m.', '4 · Hola: nombre de pila con inicial, apartamento y hora («' + JSON.stringify(h.dias[0].llegadas[0]) + '»)');
  ok(h.dias[0].llegadas[1].hora === '' && h.dias[0].llegadas[1].quien === 'Beto', '4 · Hola: una «hora» que no es hora no sale, y el nombre con teléfono y correo sale limpio');
  const hp = pagina(c, { op: 'ver', ver: 'hola', llave: L, alto: '4000' });
  for (const [re, que] of NUNCA) ok(!re.test(hs) && !re.test(hp.replace(/<style[\s\S]*?<\/style>/, '')), '4 · Hola nunca trae ' + que + ' (ni en sus datos ni en la página)');
  const okH = permitidas(c, ['hola', 'hola_dia', 'hola_persona']), extraH = [...claves(h)].filter(k => !okH.has(k));
  ok(!extraH.length, '4 · Hola: solo los campos de su lista cerrada' + (extraH.length ? ' (sobran ' + extraH.join(', ') + ')' : ''));
  const a = dat('alma'), as = JSON.stringify(a);
  ok(a.pendientes === 6 && a.conversaciones === 1 && a.conv[0].quien === 'Fede I.' && /hace 2 h/.test(a.conv[0].hace), '4 · Alma: pendientes (sin Health ni Relaciones) y por responder (sin el WhatsApp del equipo ni lo ya contestado)');
  for (const [re, que] of NUNCA) ok(!re.test(as), '4 · Alma nunca trae ' + que);
  const okA = permitidas(c, ['alma', 'alma_pendiente', 'alma_conv']), extraA = [...claves(a)].filter(k => !okA.has(k));
  ok(!extraA.length, '4 · Alma: solo los campos de su lista cerrada' + (extraA.length ? ' (sobran ' + extraA.join(', ') + ')' : ''));
  const m = dat('mi'), ms = JSON.stringify(m);
  ok(m.mes === 'octubre de 2026' && m.propiedades === 2 && m.socios === 2 && m.noches === 46 && /USD 2,940\.00/.test(m.neto) && m.antes.mes === 'septiembre de 2026', '4 · Mi: los totales del último mes cerrado contra el anterior');
  ok(!/socio-secreto|Rue|Brunelo/.test(ms), '4 · Mi: nada por socio ni por propiedad');
  const okM = permitidas(c, ['mi', 'mi_antes']), extraM = [...claves(m)].filter(k => !okM.has(k));
  ok(!extraM.length, '4 · Mi: solo los campos de su lista cerrada' + (extraM.length ? ' (sobran ' + extraM.join(', ') + ')' : ''));
  const t = dat('todo');
  ok(t.alma.pendientes === 6 && t.hola.llegan_hoy === 3 && t.hola.salen_hoy === 1 && t.hola.llegan_manana === 1 && t.mi.mes === 'octubre de 2026', '4 · Todo: un número por app');
  const okT = permitidas(c, ['todo', 'todo_alma', 'todo_hola', 'todo_mi']), extraT = [...claves(t)].filter(k => !okT.has(k));
  ok(!extraT.length && !/5555|4821|@/.test(JSON.stringify(t)), '4 · Todo: solo números y sus campos');
  ok(/Pantallas/.test(pagina(c, { op: 'ver', ver: 'otra', llave: L })) && !/Piden tu/.test(pagina(c, { op: 'ver', ver: 'otra', llave: L })), '4 · una pantalla que no existe muestra el menú');

  /* 5 · Las páginas que arma el Hub */
  const paginas = ['menu', 'alma', 'mi', 'hola', 'todo'].map(v => [v, pagina(c, { op: 'ver', ver: v, llave: L })]);
  for (const [v, html] of paginas) {
    const mal = xhtmlBien(html);
    ok(!mal, '5 · ' + v + ': HTML bien cerrado' + (mal ? ' (' + mal + ')' : ''));
    ok(!/<script|on(click|load)=|javascript:/i.test(html), '5 · ' + v + ': sin JavaScript');
    ok(!/animation|transition|@keyframes|(^|[^-])transform\s*:|display:\s*(flex|grid)|\bvar\(/.test(html), '5 · ' + v + ': sin animaciones, flexbox, grid ni variables de CSS');
    const col = (html.match(/(?<!&)#[0-9a-f]{3,6}\b/gi) || []).filter(x => { const q = x.length === 4 ? x.slice(1).split('').map(d => d + d) : [x.slice(1, 3), x.slice(3, 5), x.slice(5, 7)]; return !(q[0] === q[1] && q[1] === q[2]); });
    ok(!col.length && !/rgba?\(|hsl/.test(html), '5 · ' + v + ': solo blanco, negro y grises' + (col.length ? ' (' + col.join(', ') + ')' : ''));
    ok(html.indexOf(L) < 0, '5 · ' + v + ': la página nunca lleva la llave');
  }
  const css = c.run('kdlCss_(kdlMedidas_({ alto: "1024", ancho: "758" }))');
  const alto = (sel) => Number(((new RegExp('\\' + sel + '\\{[^}]*height:(\\d+)px')).exec(css) || [])[1] || 0);
  ok(alto('.f') >= 59 && alto('.btn') >= 60 && /\.pie a\{[^}]*min-width:60px/.test(css) && alto('.pie a') >= 50, '5 · filas y botones de 60 px (.f ' + alto('.f') + ', .btn ' + alto('.btn') + ', pie ' + alto('.pie a') + ')');
  const mk = c.run('kdlMedidas_({ alto: "1024", ancho: "758" })'), m10 = c.run('kdlMedidas_({ alto: "2480", ancho: "1860" })');
  ok(mk.filas >= 6 && mk.filas <= 14 && m10.f <= 44, '5 · en 758 × 1024 caben ' + mk.filas + ' filas por página; en 10" la letra no pasa de 44 px');
  const largo = pagina(c, { op: 'ver', ver: 'hola', llave: L, alto: '700' });
  ok(/class="pg">1 \/ \d/.test(largo) && /p=2/.test(largo), '5 · sin scroll: lo que no cabe pasa a la página 2 (‹ ›)'); }

/* 6 · La entrada, ES5 y Ajustes */
{ const js = leer(path.join(RAIZ, 'kindle', 'kindle.js')), css = leer(path.join(RAIZ, 'kindle', 'kindle.css')), html = leer(path.join(RAIZ, 'kindle', 'index.html'));
  for (const f of fs.readdirSync(path.join(RAIZ, 'kindle')).filter(f => /\.js$/.test(f))) { const m = noEs5(leer(path.join(RAIZ, 'kindle', f))); ok(!m.length, '6 · kindle/' + f + ' es ES5 para el navegador del Paperwhite 2' + (m.length ? ': usa ' + m.join(', ') : '')); }
  ok(noEs5('var f = (a) => a;').length && noEs5('let x = 1;').length && noEs5('fetch("/x").then(function(){})').length && !noEs5('var x = "=> let const";').length, '6 · la revisión de ES5 encuentra flechas, let y fetch (y no se confunde con un texto)');
  ok(!/setInterval|location\.reload/.test(js) && (js.match(/setTimeout\(/g) || []).length === 1, '6 · la entrada no se recarga sola (un solo setTimeout: el reintento del boleto, con tope)');
  ok(!/animation|transition|@keyframes|(^|[^-])transform\s*:|display:\s*(flex|grid)|\bvar\(/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')) && /\.btn \{[^}]*height: 72px/.test(css), '6 · la entrada: sin animaciones, flexbox ni variables; botón de 72 px');
  ok(['k-par', 'k-aviso', 'k-cod', 'k-codigo', 'k-vence', 'k-todavia', 'k-seguro', 'k-seguro-t', 'k-seguro-si'].every(id => html.indexOf('id="' + id + '"') > 0), '6 · la entrada trae sus propias pantallas: emparejar, el código y la confirmación');
  const ini = leer(path.join(RAIZ, 'alma', 'inicio.html')), pag = leer(path.join(RAIZ, 'alma', 'kindle.html'));
  ok(/id="p-kindle-f" hidden><a href="kindle\.html"/.test(ini) && /\$\("p-kindle-f"\)\.hidden = \$\("p-health-f"\)\.hidden/.test(ini), '6 · Ajustes → Avanzado → Kindle, solo con el administrador principal');
  ok(/pedir\("kindleConsultar"/.test(pag) && /pedir\("kindleAprobar"/.test(pag) && /pedir\("kindleRevocar"/.test(pag) && /pedir\("kindlePantallas"/.test(pag) && /session: ses/.test(pag) && !/localStorage|sessionStorage/.test(pag), '6 · alma/kindle.html consulta, aprueba, elige pantallas y revoca con la sesión y no guarda nada en el teléfono');
  ok(/id="k-consultar"/.test(pag) && /id="k-aprobar"/.test(pag) && /id="k-otro-si"/.test(pag) && /"Lo pidió: " \+ r\.equipo \+ " · " \+ r\.pidio \+ " · " \+ r\.hace/.test(pag) && /otro_navegador: !!\(consultado\.otro && \$\("k-otro-si"\)\.checked\)/.test(pag) && /"Azar débil"/.test(pag), '6 · Ajustes: «Lo pidió: Kindle · 3:02 p. m. · hace 1 min», el otro navegador con su segunda confirmación y «Azar débil»');
  const cod = leer(path.join(DIR, 'Código.js'));
  ok(/case 'kindleAprobar': return json_\(kindleCodigoAprobarApi_\(ses, body\)\)/.test(cod) && /case 'kindleConsultar': return json_\(kindleCodigoConsultarApi_\(ses, body\)\)/.test(cod) && /case 'kindlePantallas': return json_\(kindlePantallasApi_\(ses, body\)\)/.test(cod) && /case 'kindleRevocar': return json_\(kindleRevocarApi_\(ses, body\)\)/.test(cod) && /case 'kindleLista': return json_\(kindleListaApi_\(ses\)\)/.test(cod), '6 · el Hub pasa la sesión verificada a consultar, aprobar, elegir pantallas, revocar y la lista');
  const glo = leer(path.join(RAIZ, 'docs', 'GLOSARIO.md'));
  ok(['**Kindle**', '**Pantalla del Kindle**', '**Llave del dispositivo**'].every(t => glo.indexOf(t) >= 0), '6 · el glosario tiene Kindle, Pantalla del Kindle y Llave del dispositivo');
  const llaveG = (glo.split('\n').find(l => l.indexOf('| **Llave del dispositivo**') === 0) || '');
  ok(/último recurso/.test(llaveG) && /sal/.test(llaveG) && /azar débil/.test(llaveG), '6 · el glosario dice que la cookie es el último recurso, y explica la sal y el «azar débil»'); }

/* 7 · La revisión de seguridad de #1129 y #1130, con casos INVENTADOS */
{ const k = leer(path.join(DIR, 'kindle.js')), js = leer(path.join(RAIZ, 'kindle', 'kindle.js'));
  /* 7a · La sal del Hub */
  const c = caja([JUAN, ANA]);
  const sales = Array.from({ length: 40 }, () => c.run('kdlSal_()'));
  ok(sales.every(s => /^[a-f0-9]{32}$/.test(s)) && new Set(sales).size === 40 && !sales.every(s => s[12] === '4'), '7 · la sal del Hub: 32 hexadecimales (128 bits) de dos Utilities.getUuid, sin el dígito fijo de versión');
  ok(/function kdlSal_\(\) \{\n  var u = \(Utilities\.getUuid\(\) \+ Utilities\.getUuid\(\)\)/.test(k), '7 · kdlSal_ usa dos Utilities.getUuid');
  const pd = pedirCodigo(c, 70), entrada70 = JSON.parse(c.cache['kdl_cod_' + pd.cod]);
  ok(entrada70.huella === crypto.createHash('sha256').update(pd.L).digest('hex') && entrada70.huella !== crypto.createHash('sha256').update('kdl_' + PARTE(70) + PARTE(70)).digest('hex'), '7 · el Hub guarda la huella de la llave completa (parte del Kindle + sal del Hub)');
  ok(JSON.stringify(c.run('kdlMarca_(M_)', { M_: { codigo: '123456', vence: '15:12', sal: 'zz', huella: 'a'.repeat(64), html: '<b>x</b>' } })) === '{"codigo":"123456","vence":"15:12","todavia":0}' && JSON.stringify(c.run('kdlMarca_(M_)', { M_: { aviso: '<script>' } })) === '{"aviso":"error"}', '7 · una marca solo lleva sus claves cortas (nada de HTML, huellas ni avisos inventados)');
  /* 7b · El boleto no sale del generador de la llave */
  const fnBol = (js.match(/function nuevoBoleto\([^)]*\) \{[^\n]*\}/) || [''])[0];
  ok(fnBol && /sha256\(/.test(fnBol) && !/azar\(|Math\.random|getRandomValues/.test(fnBol), '7 · nuevoBoleto: la huella de la llave + contador + hora; nunca azar() ni Math.random');
  { const E = entrada({}), KEY = 'kdl_' + 'ab'.repeat(32);
    const vecs = ['', 'abc', KEY + '|1|1764331200000', 'x'.repeat(130)];
    ok(vecs.every(v => E.api.sha256(v) === crypto.createHash('sha256').update(v).digest('hex')), '7 · el SHA-256 de la entrada (ES5) da lo mismo que node:crypto');
    const antes = Object.assign({}, E.cuenta), b1 = E.api.nuevoBoleto(KEY), b2 = E.api.nuevoBoleto(KEY);
    ok(E.cuenta.random === antes.random && E.cuenta.crypto === antes.crypto, '7 · armar un boleto no toca Math.random ni crypto.getRandomValues');
    ok(b1 === crypto.createHash('sha256').update(KEY + '|1|1764331200000').digest('hex').slice(0, 32) && b2 !== b1 && /^[a-f0-9]{32}$/.test(b2), '7 · el boleto es la huella de la llave, el contador y la hora (32 hexadecimales, otro en cada toque)');
    const E2 = entrada({ conCrypto: false });
    ok(E2.api.fuenteAzar() === 'debil' && E.api.fuenteAzar() === 'crypto', '7 · sin crypto.getRandomValues el azar es «debil»; con él, «crypto»'); }
  /* 7c · Pedir un código desde la entrada: la parte va en el cuerpo y la sal llega una vez */
  { const E = entrada({ search: '?nuevo=1', conCrypto: false });
    E.api.arrancar();
    const env = E.enviados[0] || {};
    ok(env.op === 'pedir' && /^[a-f0-9]{32}$/.test(env.parte) && env.llave === '' && env.azar === 'debil' && /^[a-f0-9]{32}$/.test(env.boleto) && env.boleto !== env.parte, '7 · ?nuevo=1 sin llave: pide con la parte en el cuerpo, el azar «debil» y un boleto distinto');
    ok(!E.store.kindle_llave, '7 · mientras no llega la sal, la entrada no guarda ninguna llave');
    const SAL = 'cd'.repeat(16); E.ctx.kindleRecibir({ codigo: '123456', vence: '15:12', todavia: 0, sal: SAL });
    ok(E.store.kindle_llave === 'kdl_' + env.parte + SAL && E.visible('k-cod') && /123 456/.test(E.el('k-codigo').texto), '7 · con la marca del código, guarda kdl_ + parte + sal y pinta el código');
    E.ctx.kindleRecibir({ codigo: '123456', vence: '15:12', todavia: 1, sal: 'ef'.repeat(16) });
    ok(E.store.kindle_llave === 'kdl_' + env.parte + SAL && E.visible('k-todavia'), '7 · una sal que llega después (sin pedido en curso) no cambia la llave'); }
  { const E = entrada({});
    E.ctx.kindleRecibir({ aviso: 'revocado' });
    ok(E.visible('k-par') && /se revocó/.test(E.el('k-aviso').texto), '7 · un aviso del Hub (solo su clave) lo escribe la entrada con su propio texto'); }
  /* 7d · ?nuevo=1 y ?olvidar=1 con llave guardada preguntan antes */
  { const KEY = 'kdl_' + '12'.repeat(32), E = entrada({ search: '?nuevo=1', guardada: KEY });
    E.api.arrancar();
    ok(E.store.kindle_llave === KEY && !E.enviados.length && E.visible('k-seguro') && /Sí, pedir otro código/.test(E.el('k-seguro-si').texto), '7 · ?nuevo=1 con llave guardada: pregunta y no borra nada');
    ok(E.el('k-seguro-si').onclick() === false && !E.store.kindle_llave && (E.enviados[0] || {}).op === 'pedir', '7 · al confirmar, borra la llave y pide otro código');
    const O = entrada({ search: '?olvidar=1', guardada: KEY });
    O.api.arrancar();
    ok(O.store.kindle_llave === KEY && O.visible('k-seguro'), '7 · ?olvidar=1 con llave guardada: pregunta y no borra nada');
    O.el('k-seguro-si').onclick();
    ok(!O.store.kindle_llave && O.visible('k-par'), '7 · al confirmar, la olvida');
    const V = entrada({ search: '?ver=alma', guardada: KEY }); V.api.arrancar();
    ok((V.enviados[0] || {}).op === 'ver' && V.enviados[0].llave === KEY && V.enviados[0].parte === '' && V.enviados[0].boleto === crypto.createHash('sha256').update(KEY + '|1|1764331200000').digest('hex').slice(0, 32), '7 · con llave guardada, cada toque manda «ver» con su boleto de la huella'); }
  /* 7e · Títulos de Alma: montos, códigos, nombres completos; sin Health ni Relaciones */
  const T = t => c.run('kdlTexto_(T_, 90)', { T_: t });
  ok(!/350|\$/.test(T('Pagar $350 a la plomería')), '7 · «$350» se tapa («' + T('Pagar $350 a la plomería') + '»)');
  ok(!/1,200|1200|Q\s?\d/.test(T('Cobrar Q 1,200 de la limpieza')), '7 · «Q 1,200» se tapa («' + T('Cobrar Q 1,200 de la limpieza') + '»)');
  ok(!/480|USD/.test(T('Pagar 480 USD a la lavandería')) && !/75/.test(T('Reembolso de 75 dólares')) && !/80/.test(T('Pagar USD 80')), '7 · «480 USD», «75 dólares» y «USD 80» se tapan');
  ok(!/4821/.test(T('Decirle a Fede que abre con 4821#')) && !/#/.test(T('Decirle a Fede que abre con 4821#')), '7 · «abre con 4821#» se tapa («' + T('Decirle a Fede que abre con 4821#') + '»)');
  const nom = T('Llamar a Ana María Prueba López por la reserva');
  ok(/Ana L\./.test(nom) && !/María|Prueba|López/.test(nom), '7 · un nombre completo se acorta («' + nom + '»)');
  ok(T('Revisar la ducha de Rue 301') === 'Revisar la ducha de Rue 301' && /Bonadiez 1001/.test(T('Tarjeta de Bonadiez 1001')) && /Brunelo 1203/.test(T('Revisar Brunelo 1203')), '7 · los apartamentos conocidos se quedan («' + [T('Revisar la ducha de Rue 301'), T('Tarjeta de Bonadiez 1001'), T('Revisar Brunelo 1203')].join('», «') + '»)');
  ok(!/2026|987/.test(T('Renovar el seguro 2026 del 987')), '7 · cualquier otro número de 3 cifras o más se tapa');
  const al = c.run('kdlDatos_("alma", true)').datos, als = JSON.stringify(al);
  ok(!/doctor|Cumpleaños|tía|Health|Relaciones/.test(als) && al.pendientes === 6 && al.lista.every(x => ['Propósito', 'Finanzas', ''].indexOf(x.esfera) >= 0), '7 · la pantalla Alma no trae Health ni Relaciones (ni en la lista ni en la cuenta)');
  ok(/Rue/.test(als) && /Bonadiez 1001/.test(als) && /Ana L\./.test(als) && !/López|4821|350|1,200/.test(als), '7 · en la pantalla Alma: apartamentos sí; montos, códigos y apellidos no');
  /* 7f · Aprobar en dos pasos y el aviso de la primera lectura */
  const JS = { email: 'juan@prueba.test' }, p1 = pedirCodigo(c, 71);
  const sinConsulta = hub(c, 'kindleAprobarApi_', JS, { codigo: p1.cod });
  ok(sinConsulta.ok === false && sinConsulta.consultar === true && !c.props.KINDLE_DISPOSITIVOS, '7 · aprobar sin consultar antes: no');
  hub(c, 'kindleConsultarApi_', { email: 'ana@prueba.test' }, { codigo: p1.cod });
  ok(hub(c, 'kindleAprobarApi_', JS, { codigo: p1.cod }).ok === false, '7 · la consulta de otro administrador no cuenta');
  const q1 = hub(c, 'kindleConsultarApi_', JS, { codigo: p1.cod });
  ok(q1.ok && q1.equipo === 'Kindle' && /^\d{1,2}:\d\d [ap]\. m\.$/.test(q1.pidio) && q1.hace === 'ahora' && q1.otro === false && q1.azar === 'crypto' && !('huella' in q1) && !c.props.KINDLE_DISPOSITIVOS, '7 · consultar dice «Lo pidió: Kindle · ' + q1.pidio + ' · ' + q1.hace + '» y no aprueba nada');
  const pedidosAntes = Number(c.cache.kdl_pedidos || 0);
  const ap1 = hub(c, 'kindleAprobarApi_', JS, { codigo: p1.cod, nombre: 'Sala' });
  ok(ap1.ok && Number(c.cache.kdl_pedidos || 0) === pedidosAntes - 1 && !c.cache['kdl_hcod_' + crypto.createHash('sha256').update(p1.L).digest('hex')] && !c.cache['kdl_cod_' + p1.cod], '7 · consultado, se aprueba, y su código deja libre su lugar en el tope de 20');
  ok(!c.avisos.length, '7 · (aprobar no avisa: avisa la primera lectura)');
  pagina(c, { op: 'ver', ver: 'menu', llave: p1.L });
  ok(c.avisos.length === 1 && c.avisos[0].tipo === 'kindle_nuevo' && c.avisos[0].adm.email === 'juan@prueba.test' && c.avisos[0].d.nombre === 'Sala' && JSON.stringify(c.avisos[0]).indexOf(p1.L) < 0, '7 · la primera vez que el Kindle nuevo lee, a Juan le llega «kindle_nuevo» (sin la llave)');
  c.props.KINDLE_ULTIMO = JSON.stringify(Object.assign(JSON.parse(c.props.KINDLE_ULTIMO), { [ap1.dispositivo.id]: Date.now() - 3600e3 }));
  pagina(c, { op: 'ver', ver: 'alma', llave: p1.L });
  ok(c.avisos.length === 1, '7 · las lecturas siguientes no vuelven a avisar');
  const p2 = pedirCodigo(c, 72, { equipo: UA_OTRO, azar: 'debil' }), q2 = hub(c, 'kindleConsultarApi_', JS, { codigo: p2.cod });
  ok(q2.ok && q2.otro === true && q2.equipo === 'Otro navegador' && q2.azar === 'debil', '7 · si lo pidió otro navegador, la consulta lo dice (para pintarlo en rojo) y trae el azar débil');
  const sinConf = hub(c, 'kindleAprobarApi_', JS, { codigo: p2.cod });
  ok(sinConf.ok === false && sinConf.otro === true, '7 · otro navegador: sin la segunda confirmación no se aprueba');
  const ap2 = hub(c, 'kindleAprobarApi_', JS, { codigo: p2.cod, otro_navegador: true, nombre: 'Prueba' });
  ok(ap2.ok && ap2.dispositivo.azar === 'debil', '7 · con la segunda confirmación se aprueba, y la lista muestra «azar débil»');
  /* 7g · Sin llave viva no se guarda HTML; el tope por minuto */
  const BX = 'ef'.repeat(16);
  c.run('kindleFormulario_(E_)', { E_: { postData: { type: 'application/x-www-form-urlencoded', contents: formulario({ kindle: 1, op: 'ver', llave: LLAVE(77), boleto: BX, ver: 'alma' }) } } });
  const guardado = c.cache['kdl_b_' + BX] || '';
  ok(/^m:\{"aviso":"codigo"\}$/.test(guardado), '7 · sin llave viva, bajo el boleto solo queda una marca corta («' + guardado + '»), nunca HTML');
  const minuto = Math.floor(Date.now() / 60000), BT = '9a'.repeat(16);
  c.cache['kdl_min_' + minuto] = '60'; c.cache['kdl_min_' + (minuto + 1)] = '60';
  const antesTope = Object.keys(c.cache).length;
  const rt = c.run('kindleFormulario_(E_)', { E_: { postData: { type: 'application/x-www-form-urlencoded', contents: formulario({ kindle: 1, op: 'pedir', parte: PARTE(78), boleto: BT }) } } });
  ok(rt && rt.t === 'tope' && !c.cache['kdl_b_' + BT] && Object.keys(c.cache).length === antesTope, '7 · pasado el tope por minuto, el formulario no arma ni guarda nada');
  ok(k.indexOf('if (!kdlDentroDelTope_()) return') < k.indexOf('var c = kdlCampos_(pd.contents)'), '7 · el tope va antes de leer los campos');
  delete c.cache['kdl_min_' + minuto]; delete c.cache['kdl_min_' + (minuto + 1)];
  /* 7h · Las pantallas de cada Kindle */
  const id1 = ap1.dispositivo.id;
  ok(ap1.dispositivo.pantallas.join() === 'alma,mi,hola,todo,musica,casa', '7 · por defecto, un Kindle ve todas las pantallas');
  ok(hub(c, 'kindlePantallasApi_', { email: 'ana@prueba.test' }, { id: id1, pantallas: ['alma'] }).ok === false && hub(c, 'kindlePantallasApi_', null, { id: id1, pantallas: ['alma'] }).ok === false, '7 · elegir pantallas: solo el principal con su sesión');
  ok(hub(c, 'kindlePantallasApi_', JS, { id: id1, pantallas: [] }).ok === false && hub(c, 'kindlePantallasApi_', JS, { id: id1, pantallas: ['otra'] }).ok === false, '7 · queda al menos una pantalla (y solo de las que existen)');
  const sinMi = hub(c, 'kindlePantallasApi_', JS, { id: id1, pantallas: ['todo', 'alma', 'hola'] });
  ok(sinMi.ok && sinMi.dispositivo.pantallas.join() === 'alma,hola,todo', '7 · Juan le quita Mi al Kindle de la sala');
  const menuSin = pagina(c, { op: 'ver', ver: 'menu', llave: p1.L }), verMi = pagina(c, { op: 'ver', ver: 'mi', llave: p1.L }), todoSin = pagina(c, { op: 'ver', ver: 'todo', llave: p1.L });
  ok(!/ver=mi/.test(menuSin) && /ver=alma/.test(menuSin) && !/Ingreso neto|Ocupación/.test(verMi) && /ver=alma/.test(verMi), '7 · sin Mi: el menú no la muestra y pedirla por la dirección da el menú');
  ok(!/neto|ver=mi/.test(todoSin) && /ver=alma/.test(todoSin), '7 · sin Mi: Todo tampoco dice el neto');
  ok(conDatos(pagina(c, { op: 'ver', ver: 'mi', llave: p2.L })), '7 · el otro Kindle sigue viendo Mi (es por Kindle)');
  const lst = hub(c, 'kindleListaApi_', JS);
  ok(lst.ok && lst.dispositivos.some(d => d.id === id1 && d.pantallas.join() === 'alma,hola,todo'), '7 · la lista de Ajustes trae las pantallas de cada Kindle'); }

process.exit(fallo);

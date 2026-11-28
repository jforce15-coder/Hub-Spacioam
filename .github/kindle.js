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
      60 px y sin recargarse solas.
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
const PRINCIPAL = sacar('paraclaude.js', ['esAdminPrincipal_', 'paraClaudePrincipalSes_']) + '\n' + sacar('llaves.js', ['llavesAdmin_']);

const JUAN = { email: 'juan@prueba.test', nombre: 'Juan', principal: true, alternos: [], tels: ['50255550101'] };
const ANA = { email: 'ana@prueba.test', nombre: 'Ana', principal: false, alternos: [], tels: ['50255550102'] };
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
const PEND = { ok: true, atencion: [{ titulo: 'Llamar a Ana al +502 5555 0144 por el reembolso', area: 'proposito', id: 'p1', telefono: '+502 5555 0144' }, { titulo: 'Revisar el wifi de Rue 301 (clave 98765432)', area: 'proposito', id: 'p2' }] };
const FILAS_MI = [
  { usuario: 'socio-secreto-1', prop: 'Z4 - Rue - 301', mes: '2026-10', noches: 26, estadias: 5, bruto: 2000, fee: 400, insumos: 50, reparaciones: 0, neto: 1550, neto2: 1500, adr: 77, ocupAj: 26 / 31 },
  { usuario: 'socio-secreto-2', prop: 'Z10 - Brunelo - 1203', mes: '2026-10', noches: 20, estadias: 4, bruto: 1800, fee: 360, insumos: 40, reparaciones: 10, neto: 1390, neto2: 0, adr: 90, ocupAj: 20 / 31 },
  { usuario: 'socio-secreto-1', prop: 'Z4 - Rue - 301', mes: '2026-09', noches: 22, estadias: 4, bruto: 1700, fee: 340, insumos: 30, reparaciones: 0, neto: 1330, neto2: 1300, adr: 77, ocupAj: 22 / 30 }];

function caja(admins) {
  const props = {}, cache = {}, filas = [];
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
    AREAS_: [{ k: 'proposito', n: 'Propósito' }],
    pendientesTodo_: () => PEND, hubInbox_: () => INBOX,
    AMLS_CLAVE_: 'llegadas_salidas', amanoLeer_: () => null, amlsUsable_: () => false, amlsArmar_: () => JSON.parse(JSON.stringify(PAQUETE)), amanoGuardar_: () => {},
    sumarDias_: (f, n) => { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); },
    tvLugar_: n => String(n || '').replace(/\s+-\s+/, ' · ').replace(/\s+-\s+/, ' '),
    ahora_: () => new Date('2026-11-28T12:00:00Z')
  };
  vm.createContext(ctx);
  vm.runInContext(TABLERO + '\n' + PRINCIPAL + '\n' + leer(path.join(DIR, 'reportemes.js')) + '\n' + leer(path.join(DIR, 'kindle.js')), ctx);
  vm.runInContext('rmesFilas_ = function () { return FILAS_MI_; };', Object.assign(ctx, { FILAS_MI_: FILAS_MI }));
  ctx.props = props; ctx.cache = cache; ctx.filas = filas;
  ctx.run = (src, extra) => { Object.assign(ctx, extra || {}); return vm.runInContext(src, ctx); };
  return ctx;
}
const pagina = (c, campos) => c.run('kdlPagina_(B_)', { B_: Object.assign({ alto: '1024', ancho: '758' }, campos) });
const codigoDe = html => (/data-codigo="(\d{6})"/.exec(html) || [])[1] || '';
const LLAVE = n => 'kdl_' + crypto.createHash('sha256').update('prueba-' + n).digest('hex');
const formulario = campos => Object.keys(campos).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(campos[k])).join('&');
const hub = (c, fn, ses, b) => c.run(fn + '(SES_, B_)', { SES_: ses, B_: b });
const todoTexto = c => JSON.stringify(c.props) + JSON.stringify(c.cache);
const conDatos = html => /id="k-cuerpo"><div class="(sec|f|vac)"/.test(html) && !/k-sin-permiso|k-par/.test(html);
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

/* 1 · La llave nunca en la URL */
{ const js = leer(path.join(RAIZ, 'kindle', 'kindle.js')), html = leer(path.join(RAIZ, 'kindle', 'index.html')), cod = leer(path.join(DIR, 'Código.js')), k = leer(path.join(DIR, 'kindle.js'));
  ok(/<form id="k-form" method="post" target="k-envio" action="https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec"/.test(html) && /<iframe name="k-envio"/.test(html) && /name="llave" id="f-llave"/.test(html) && /name="boleto" id="f-boleto"/.test(html), '1 · la entrada manda un formulario POST al marco escondido, con la llave y el boleto en el cuerpo');
  const conUrl = js.split('\n').filter(l => /llave|\bv\b|\bl\b/.test(l) && /location\.(href|hash|search)\s*=|\.href\s*=|window\.open|\.src\s*=|replaceState\([^)]*(llave|\bl\b|\bv\b)/.test(l.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/g, '')));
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
  ok(c.run('kindleFormulario_(E_)', { E_: { parameter: { kindle: '1', op: 'pedir', llave: LLAVE(1), boleto: B }, postData: undefined } }) === null, '1 · kindle=1, la llave y el boleto en la URL (sin cuerpo) no hacen nada');
  ok(c.run('kindleFormulario_(E_)', { E_: { postData: { type: 'application/json', contents: '{"kindle":1}' } } }) === null, '1 · un JSON no es el formulario del Kindle');
  const sinB = c.run('kindleFormulario_(E_)', { E_: { postData: { type: 'application/x-www-form-urlencoded', contents: formulario({ kindle: 1, op: 'pedir', llave: LLAVE(1) }) } } });
  ok(sinB && sinB.t === 'falta el boleto' && !Object.keys(c.cache).some(x => /^kdl_(b|cod)_/.test(x)), '1 · sin boleto no se arma ni se guarda nada');
  const r = c.run('kindleFormulario_(E_)', { E_: { postData: { type: 'application/x-www-form-urlencoded', contents: formulario({ kindle: 1, op: 'pedir', llave: LLAVE(1), boleto: B, ver: 'menu', alto: 1024, ancho: 758 }) } } });
  ok(r && r.t === 'ok' && c.cache['kdl_b_' + B], '1 · el POST responde solo «ok» y deja la pantalla bajo su boleto');
  const j = c.run('kindleBoleto_(Q_)', { Q_: { kt: B } });
  let recibido; vm.runInNewContext(j.t, { kindleRecibir: h => { recibido = h; } });
  ok(j.m === 'js' && /^kindleRecibir\(/.test(j.t) && /data-codigo="\d{6}"/.test(recibido || ''), '1 · el script del boleto entrega la pantalla del código (JavaScript que llama a kindleRecibir)');
  ok(j.t.indexOf(LLAVE(1)) < 0 && j.t.indexOf(LLAVE(1).slice(4, 20)) < 0 && !/[\u2028\u2029]/.test(j.t), '1 · la respuesta del boleto nunca lleva la llave');
  let otra; vm.runInNewContext(c.run('kindleBoleto_(Q_)', { Q_: { kt: B } }).t, { kindleRecibir: h => { otra = h; } });
  ok(otra === null, '1 · el boleto sirve una sola vez');
  ok(c.run('kindleBoleto_(Q_)', { Q_: { kt: 'xx' } }) === null && c.run('kindleBoleto_(Q_)', { Q_: { kt: LLAVE(1) } }) === null, '1 · un boleto mal escrito (o una llave en su lugar) no es del Kindle');
  ok(!/callback|\bcb\b/.test(fnB), '1 · el nombre de la función del script es fijo (nunca sale de la URL)');
  ok(c.run('kdlUrl_(O_)', { O_: { ver: 'alma', p: 2, llave: LLAVE(1), fresco: 1 } }) === 'https://hub.spacioam.com/kindle/?ver=alma&p=2&fresco=1' && c.run('kdlUrl_(O_)', { O_: { ver: LLAVE(1) } }) === 'https://hub.spacioam.com/kindle/', '1 · los enlaces de vuelta solo llevan ver, p, fresco, ya, nuevo y olvidar (cortos); la llave no cabe');
  const enlaces = ((recibido || '').match(/href="([^"]*)"/g) || []);
  ok(enlaces.length && enlaces.every(h => /^href="https:\/\/hub\.spacioam\.com\/kindle\/(\?[a-z0-9=&;]*)?"$/.test(h.replace(/&amp;/g, '&'))), '1 · todos los enlaces de la pantalla vuelven a hub.spacioam.com/kindle'); }

/* 2 · Emparejar: la huella y solo el principal */
{ const c = caja([JUAN, ANA]), L = LLAVE(2);
  const p = pagina(c, { op: 'pedir', llave: L, equipo: 'Mozilla/5.0 (X11; U; Linux armv7l like Android; en-us) AppleWebKit/531.2+ Kindle/3.0+' }), cod = codigoDe(p);
  ok(/^\d{6}$/.test(cod), '2 · pedir muestra un código de 6 dígitos');
  ok(todoTexto(c).indexOf(L) < 0, '2 · la caché y las Propiedades guardan solo la huella, nunca la llave');
  ok(codigoDe(pagina(c, { op: 'pedir', llave: L })) === cod, '2 · pedir otra vez con la misma llave muestra el mismo código');
  ok(!conDatos(pagina(c, { op: 'ver', ver: 'alma', llave: L })) && /k-par/.test(pagina(c, { op: 'ver', ver: 'alma', llave: L })), '2 · antes de aprobar, la llave no lee nada: ve el código');
  ok(/Todavía no está aprobado/.test(pagina(c, { op: 'ver', ver: 'menu', ya: '1', llave: L })), '2 · «Ya lo aprobé» antes de aprobar: lo dice');
  ok(/k-sin-permiso/.test(pagina(c, { op: 'pedir', llave: 'kdl_corta' })), '2 · una llave mal escrita no pide código');
  for (const [ses, como] of [[null, 'sin sesión (la llave vieja del Hub o un robot)'], [{}, 'con una sesión sin correo'], [{ email: 'ana@prueba.test' }, 'con otro administrador'], [{ email: 'nadie@prueba.test' }, 'con alguien que no es administrador']]) {
    const r = hub(c, 'kindleAprobarApi_', ses, { codigo: cod, nombre: 'Sala' });
    ok(r.ok === false && !c.props.KINDLE_DISPOSITIVOS, '2 · aprobar ' + como + ': no');
    ok(hub(c, 'kindleListaApi_', ses).ok === false, '2 · ver la lista ' + como + ': no');
  }
  { const c2 = caja([Object.assign({}, ANA)]); const cod2 = codigoDe(pagina(c2, { op: 'pedir', llave: LLAVE(9) }));
    ok(hub(c2, 'kindleAprobarApi_', { email: 'ana@prueba.test' }, { codigo: cod2 }).ok === false, '2 · sin nadie marcado como principal, un administrador tampoco aprueba'); }
  ok(hub(c, 'kindleAprobarApi_', { email: 'juan@prueba.test' }, { codigo: '000000' }).ok === false, '2 · un código que nadie pidió no aprueba nada');
  const a = hub(c, 'kindleAprobarApi_', { email: 'juan@prueba.test' }, { codigo: cod.slice(0, 3) + ' ' + cod.slice(3), nombre: 'Kindle <b>sala</b>' });
  ok(a.ok && a.dispositivo.estado === 'activo' && a.dispositivo.nombre === 'Kindle bsala/b', '2 · el principal con su sesión lo aprueba (y el nombre va sin < >)');
  ok(!('huella' in a.dispositivo) && todoTexto(c).indexOf(L) < 0, '2 · lo aprobado no devuelve la huella y nada guarda la llave');
  ok(hub(c, 'kindleAprobarApi_', { email: 'juan@prueba.test' }, { codigo: cod }).ok === false, '2 · el mismo código no sirve dos veces');
  ok(c.filas.length === 1 && /KINDLE/.test(c.filas[0].join(' ')) && c.filas[0].join(' ').indexOf(L) < 0, '2 · queda la huella en ALMA_LOG (quién y cuándo), sin la llave');
  ok(/k-sin-permiso/.test(pagina(c, { op: 'ver', ver: 'alma', llave: LLAVE(3) })), '2 · otro navegador con otra llave no ve nada, aunque sepa el código');
  ok(conDatos(pagina(c, { op: 'ver', ver: 'alma', llave: L })), '2 · aprobado: lee su pantalla');
  const l = hub(c, 'kindleListaApi_', { email: 'juan@prueba.test' });
  ok(l.ok && l.dispositivos.length === 1 && l.dispositivos[0].ultimo && l.dispositivos[0].equipo === 'Kindle' && JSON.stringify(l).indexOf('huella') < 0, '2 · la lista dice cuándo leyó por última vez y no trae la huella');

  /* 3 · Revocada, vencida, inventada */
  ok(hub(c, 'kindleRevocarApi_', { email: 'ana@prueba.test' }, { id: a.dispositivo.id }).ok === false, '3 · otro administrador no revoca');
  ok(c.cache.kdl_p_alma, '3 · (la pantalla Alma quedó en la caché)');
  ok(hub(c, 'kindleRevocarApi_', { email: 'juan@prueba.test' }, { id: a.dispositivo.id }).ok === true, '3 · el principal revoca');
  const rv = pagina(c, { op: 'ver', ver: 'alma', llave: L });
  ok(!conDatos(rv) && /se revocó/.test(rv), '3 · revocada: no lee nada, ni lo que estaba en la caché');
  ok(!codigoDe(pagina(c, { op: 'pedir', llave: L })), '3 · revocada: pedir con la misma llave no le da otro código (el Kindle inventa una llave nueva)');
  const L4 = LLAVE(4); hub(c, 'kindleAprobarApi_', { email: 'juan@prueba.test' }, { codigo: codigoDe(pagina(c, { op: 'pedir', llave: L4 })) });
  const lista = JSON.parse(c.props.KINDLE_DISPOSITIVOS); lista[lista.length - 1].vence = Date.now() - 1000; c.props.KINDLE_DISPOSITIVOS = JSON.stringify(lista);
  const vc = pagina(c, { op: 'ver', ver: 'hola', llave: L4 });
  ok(!conDatos(vc) && /venció/.test(vc), '3 · vencida: no lee nada');
  for (const [ll, como] of [[LLAVE(5), 'inventada'], ['', 'vacía'], [undefined, 'que no llega'], ['kdl_' + 'g'.repeat(64), 'mal escrita'], [L4.toUpperCase(), 'en mayúsculas']])
    ok(!conDatos(pagina(c, { op: 'ver', ver: 'todo', llave: ll })), '3 · una llave ' + como + ' no lee nada'); }

/* 4 · Listas cerradas, con datos inventados */
{ const c = caja([JUAN, ANA]), L = LLAVE(6); hub(c, 'kindleAprobarApi_', { email: 'juan@prueba.test' }, { codigo: codigoDe(pagina(c, { op: 'pedir', llave: L })) });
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
  ok(a.pendientes === 2 && a.conversaciones === 1 && a.conv[0].quien === 'Fede I.' && /hace 2 h/.test(a.conv[0].hace), '4 · Alma: pendientes y por responder (sin el WhatsApp del equipo ni lo ya contestado)');
  for (const [re, que] of NUNCA.filter(([re]) => !/USD/.test(String(re)))) ok(!re.test(as), '4 · Alma nunca trae ' + que);
  const okA = permitidas(c, ['alma', 'alma_pendiente', 'alma_conv']), extraA = [...claves(a)].filter(k => !okA.has(k));
  ok(!extraA.length, '4 · Alma: solo los campos de su lista cerrada' + (extraA.length ? ' (sobran ' + extraA.join(', ') + ')' : ''));
  const m = dat('mi'), ms = JSON.stringify(m);
  ok(m.mes === 'octubre de 2026' && m.propiedades === 2 && m.socios === 2 && m.noches === 46 && /USD 2,940\.00/.test(m.neto) && m.antes.mes === 'septiembre de 2026', '4 · Mi: los totales del último mes cerrado contra el anterior');
  ok(!/socio-secreto|Rue|Brunelo/.test(ms), '4 · Mi: nada por socio ni por propiedad');
  const okM = permitidas(c, ['mi', 'mi_antes']), extraM = [...claves(m)].filter(k => !okM.has(k));
  ok(!extraM.length, '4 · Mi: solo los campos de su lista cerrada' + (extraM.length ? ' (sobran ' + extraM.join(', ') + ')' : ''));
  const t = dat('todo');
  ok(t.alma.pendientes === 2 && t.hola.llegan_hoy === 3 && t.hola.salen_hoy === 1 && t.hola.llegan_manana === 1 && t.mi.mes === 'octubre de 2026', '4 · Todo: un número por app');
  const okT = permitidas(c, ['todo', 'todo_alma', 'todo_hola', 'todo_mi']), extraT = [...claves(t)].filter(k => !okT.has(k));
  ok(!extraT.length && !/5555|4821|@/.test(JSON.stringify(t)), '4 · Todo: solo números y sus campos');
  ok(/Pantallas/.test(pagina(c, { op: 'ver', ver: 'otra', llave: L })) && !/Piden tu/.test(pagina(c, { op: 'ver', ver: 'otra', llave: L })), '4 · una pantalla que no existe muestra el menú');

  /* 5 · Las páginas que arma el Hub */
  const paginas = ['menu', 'alma', 'mi', 'hola', 'todo'].map(v => [v, pagina(c, { op: 'ver', ver: v, llave: L })]).concat([['código', pagina(caja([JUAN]), { op: 'pedir', llave: LLAVE(7) })], ['sin permiso', pagina(c, { op: 'ver', llave: '' })]]);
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
{ const js = leer(path.join(RAIZ, 'kindle', 'kindle.js')), css = leer(path.join(RAIZ, 'kindle', 'kindle.css'));
  for (const f of fs.readdirSync(path.join(RAIZ, 'kindle')).filter(f => /\.js$/.test(f))) { const m = noEs5(leer(path.join(RAIZ, 'kindle', f))); ok(!m.length, '6 · kindle/' + f + ' es ES5 para el navegador del Paperwhite 2' + (m.length ? ': usa ' + m.join(', ') : '')); }
  ok(noEs5('var f = (a) => a;').length && noEs5('let x = 1;').length && noEs5('fetch("/x").then(function(){})').length && !noEs5('var x = "=> let const";').length, '6 · la revisión de ES5 encuentra flechas, let y fetch (y no se confunde con un texto)');
  ok(!/setInterval|location\.reload/.test(js) && (js.match(/setTimeout\(/g) || []).length === 1, '6 · la entrada no se recarga sola (un solo setTimeout: el reintento del boleto, con tope)');
  ok(!/animation|transition|@keyframes|(^|[^-])transform\s*:|display:\s*(flex|grid)|\bvar\(/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')) && /\.btn \{[^}]*height: 72px/.test(css), '6 · la entrada: sin animaciones, flexbox ni variables; botón de 72 px');
  const ini = leer(path.join(RAIZ, 'alma', 'inicio.html')), pag = leer(path.join(RAIZ, 'alma', 'kindle.html'));
  ok(/id="p-kindle-f" hidden><a href="kindle\.html"/.test(ini) && /\$\("p-kindle-f"\)\.hidden = \$\("p-health-f"\)\.hidden/.test(ini), '6 · Ajustes → Avanzado → Kindle, solo con el administrador principal');
  ok(/pedir\("kindleAprobar"/.test(pag) && /pedir\("kindleRevocar"/.test(pag) && /session: ses/.test(pag) && !/localStorage|sessionStorage/.test(pag), '6 · alma/kindle.html aprueba y revoca con la sesión y no guarda nada en el teléfono');
  const cod = leer(path.join(DIR, 'Código.js'));
  ok(/case 'kindleAprobar': return json_\(kindleAprobarApi_\(ses, body\)\)/.test(cod) && /case 'kindleRevocar': return json_\(kindleRevocarApi_\(ses, body\)\)/.test(cod) && /case 'kindleLista': return json_\(kindleListaApi_\(ses\)\)/.test(cod), '6 · el Hub pasa la sesión verificada a aprobar, revocar y la lista');
  const glo = leer(path.join(RAIZ, 'docs', 'GLOSARIO.md'));
  ok(['**Kindle**', '**Pantalla del Kindle**', '**Llave del dispositivo**'].every(t => glo.indexOf(t) >= 0), '6 · el glosario tiene Kindle, Pantalla del Kindle y Llave del dispositivo'); }

process.exit(fallo);

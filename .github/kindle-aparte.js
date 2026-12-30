/* El Kindle en su propio proyecto de Apps Script. Decisión 207 (docs/decisiones/207-kindle-aparte.md). Revisa:
   1. la frontera (traslado/aparte/kindle.json) es exactamente lo que usa el código, y lo que no debe pasar se niega: un archivo de
      Kindle nuevo sin sitio, algo más que cruza, un valor que se cambia desde el otro lado o que se usa al cargar;
   2. los archivos de Kindle que siguen en el Hub no pasan de su tope: Kindle no vuelve a crecer adentro;
   3. lo que se sube, separado, hace LO MISMO que junto: el Hub entero en una caja y el Kindle en otra (como en Google: cada
      proyecto con sus nombres), con los mismos pedidos y dobles de Google; se comparan respuesta, Propiedades y caché;
   4. encender pide la biblioteca creada; apagar deja el Hub igual que siempre; la huella cambia en los dos casos;
   5. cuánto baja el Hub;
   6. el workflow de verdad (los pasos de traslado.yml, con git y curl de mentira): si la biblioteca falla en cualquier punto, o es otra, el
      Hub no se publica; y encendida no sale de otra rama.
   node .github/kindle-aparte.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), zlib = require('zlib');
const RAIZ = path.join(__dirname, '..'), TR = path.join(RAIZ, 'traslado');
const A = require(path.join(TR, 'aparte.js')), { archivos, armar } = require(path.join(TR, 'empacar.js')), { compactarArchivos, bytes_ } = require(path.join(TR, 'compactar.js'));
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const lista = archivos(path.join(RAIZ, 'apps-script')), cfg = A.config('kindle');

/* 1 · La frontera. */
const r = A.separar(lista, 'kindle', { id: 'I'.repeat(40) });
r.errores.forEach(e => ok(false, '1 · ' + e));
ok(!r.errores.length, '1 · la frontera está al día: Kindle usa ' + r.del_hub.length + ' cosas del Hub y el Hub usa ' + r.al_hub.length + ' de Kindle');
const chico = (kindle, hub, c) => A.separar([{ name: 'kindlea', type: 'SERVER_JS', source: kindle }, { name: 'hub', type: 'SERVER_JS', source: hub }, { name: 'appsscript', type: 'JSON', source: '{}' }].concat(c && c.mas || []), 'kindle',
  { cfg: Object.assign({ id: 'kindle', nombre: 'Kindle', simbolo: 'KindleAparte', prefijo: '^kindle', archivos: ['kindlea'], se_quedan: {}, del_hub: [], al_hub: [], servicios: [] }, c && c.cfg) }).errores.join('|');
ok(chico('function a_() { return 1; }', 'var X = 1;') === '', '1 · sin cruces no se queja');
ok(/kindlenuevo\.js es nuevo/.test(chico('', '', { mas: [{ name: 'kindlenuevo', type: 'SERVER_JS', source: '' }] })), '1 · un archivo de Kindle nuevo sin sitio no pasa');
ok(/la frontera creció \(del_hub\): x_/.test(chico('function a_() { return x_(); }', 'function x_() {}')), '1 · usar algo más del Hub no pasa sin anotarlo');
ok(/cambia «X»/.test(chico('function a_() { X = 2; }', 'var X = 1;', { cfg: { del_hub: ['X'] } })), '1 · cambiar un valor del otro lado no pasa');
ok(/al cargar el archivo/.test(chico('var Y = X + 1;', 'var X = 1;', { cfg: { del_hub: ['X'] } })), '1 · usar algo del otro lado al cargar no pasa');
ok(chico('function a_(X) { var x_ = 1; return X + x_; }', 'var X = 1; function x_() {}') === '', '1 · un nombre de adentro igual a uno del otro lado no cuenta');

/* 2 · Lo que se queda no crece. */
Object.entries(cfg.se_quedan).forEach(([n, q]) => { const kb = fs.statSync(path.join(RAIZ, 'apps-script', n + '.js')).size / 1000;
  ok(kb <= q.tope_kb, '2 · ' + n + '.js se queda en el Hub con ' + kb.toFixed(1) + ' KB (tope ' + q.tope_kb + ')' + (kb > q.tope_kb ? ': lo nuevo del Kindle va en un archivo de «archivos» (traslado/aparte/kindle.json); el tope no se sube' : '')); });

/* 3 · Separado hace lo mismo que junto. */
const empacado = l => compactarArchivos(l, { acortar: true }).archivos;
const junto = empacado(lista), hub = empacado(r.hub), kindle = empacado(r.parte);
const sha = s => Array.from(crypto.createHash('sha256').update(typeof s === 'string' ? s : Buffer.from(s)).digest()).map(b => (b > 127 ? b - 256 : b));
const T0 = Date.parse('2026-12-01T09:30:00Z');
function fecha(d, tz, f) {
  const p = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short' }).formatToParts(new Date(d)).forEach(x => { p[x.type] = x.value; });
  const min = Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - Math.floor(new Date(d) / 60000) * 60000) / 60000), z = (min < 0 ? '-' : '+') + String(Math.floor(Math.abs(min) / 60)).padStart(2, '0') + String(Math.abs(min) % 60).padStart(2, '0');
  return f.replace(/'([^']*)'|yyyy|MM|dd|d|HH|H|mm|ss|u|Z/g, (k, t) => t !== undefined ? t : ({ yyyy: p.year, MM: p.month, dd: p.day, d: String(+p.day), HH: p.hour, H: String(+p.hour), mm: p.minute, ss: p.second, u: String(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1), Z: z })[k]);
}
/* Una caja con los dobles de Google. Los del script (Propiedades, caché…) se pasan aparte: los de la biblioteca están vacíos y anotan. */
function google(estado, propios) {
  let n = estado.semilla;
  const F = class extends Date { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } };
  const ev = [['06:30', 'Despertar'], ['12:30', 'Almuerzo'], ['19:45', 'A dormir']].map(([h, t]) => { const a = new Date('2026-12-01T' + h + ':00+01:00'); return { getTitle: () => t, getDescription: () => '', getStartTime: () => a, getEndTime: () => new Date(+a + 1800000), isAllDayEvent: () => false }; });
  const cal = { getId: () => 'ritmo@group.prueba.test', getName: () => 'Nuestro ritmo', getTimeZone: () => 'Europe/Madrid', getEvents: () => ev };
  const resp = (c, t) => ({ getResponseCode: () => c, getContentText: () => t, getHeaders: () => ({}), getAllHeaders: () => ({}), getBlob: () => ({ getBytes: () => [] }) });
  const traer = u => { estado.red.push(String(u && u.url || u).split('?')[0]); return /\/kindle\/letras\.json/.test(u) ? resp(200, fs.readFileSync(path.join(RAIZ, 'kindle', 'letras.json'), 'utf8')) : resp(503, '{}'); };
  return Object.assign({ console: { log() {}, warn() {}, info() {}, error: m => estado.fallas.push(String(m).split('\n')[0]) }, Date: F, Math: Object.assign(Object.create(Math), { random: () => 0.5 }),
    Utilities: { getUuid: () => { estado.uuid++; return crypto.createHash('md5').update('u' + (n + estado.uuid)).digest('hex').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5'); }, computeDigest: (a, s) => sha(s), computeHmacSha256Signature: (a, b) => sha(a + b), DigestAlgorithm: { SHA_256: 's', MD5: 'm' }, Charset: { UTF_8: 'u' }, formatDate: fecha, sleep() {},
      base64Encode: b => Buffer.from(b).toString('base64'), base64Decode: b => Array.from(Buffer.from(b, 'base64')), base64EncodeWebSafe: b => Buffer.from(b).toString('base64url'), base64DecodeWebSafe: b => Array.from(Buffer.from(b, 'base64url')),
      newBlob: b => ({ b, getBytes: () => Array.from(Buffer.from(b)), setContentType() { return this; } }), gzip: o => ({ getBytes: () => Array.from(zlib.gzipSync(Buffer.from(o.b))) }), ungzip: o => ({ getDataAsString: () => zlib.gunzipSync(Buffer.from(o.b)).toString('utf8') }) },
    UrlFetchApp: { fetch: traer, fetchAll: l => l.map(traer) }, CalendarApp: { getCalendarById: id => id === cal.getId() ? cal : null, subscribeToCalendar: () => null, getCalendarsByName: () => [], getAllCalendars: () => [] },
    ContentService: { MimeType: { JSON: 'json', JAVASCRIPT: 'js', TEXT: 'txt' }, createTextOutput: t => ({ t, setMimeType(m) { this.m = m; return this; } }) },
    SpreadsheetApp: { openById() { throw new Error('sin hojas'); }, create() { throw new Error('sin hojas'); }, getActiveSpreadsheet: () => null, flush() {} }, DriveApp: { getFolderById() { throw new Error('sin Drive'); }, createFolder() { throw new Error('sin Drive'); } } }, propios);
}
const propiosDe = e => ({
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in e.props ? e.props[k] : null), setProperty: (k, v) => { e.props[k] = String(v); }, setProperties: o => { Object.keys(o).forEach(k => { e.props[k] = String(o[k]); }); }, deleteProperty: k => { delete e.props[k]; }, getProperties: () => Object.assign({}, e.props), getKeys: () => Object.keys(e.props) }) },
  CacheService: { getScriptCache: () => ({ get: k => (k in e.cache ? e.cache[k] : null), put: (k, v) => { e.cache[k] = String(v); }, putAll: o => { Object.keys(o).forEach(k => { e.cache[k] = String(o[k]); }); }, remove: k => { delete e.cache[k]; }, removeAll: ks => ks.forEach(k => { delete e.cache[k]; }), getAll: ks => { const s = {}; ks.forEach(k => { if (k in e.cache) s[k] = e.cache[k]; }); return s; } }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) },
  ScriptApp: { getOAuthToken: () => 'doble', getProjectTriggers: () => [], getService: () => ({ getUrl: () => 'https://prueba.test/exec' }), newTrigger() { throw new Error('sin activadores'); } },
  Session: { getEffectiveUser: () => ({ getEmail: () => 'hub@prueba.test' }), getScriptTimeZone: () => 'America/Guatemala' }
});
const PROPIAS_ = Object.keys(propiosDe({}));
const trampa = e => Object.fromEntries(PROPIAS_.map(s => [s, new Proxy({}, { get: (o, m) => { e.trampa.push(s + '.' + String(m)); return () => { throw new Error('la biblioteca usó su propio ' + s); }; } })]));
const cargar = (l, ctx) => { vm.createContext(ctx); l.filter(a => a.type === 'SERVER_JS').forEach(a => vm.runInContext(a.source, ctx, { filename: a.name + '.js' })); return ctx; };
/* Los mismos dobles de datos en los dos casos, puestos en el Hub: así también se ve que lo del Hub se lee del Hub. */
const DATOS_ = `adminsOp_ = function () { return [{ email: 'admin@prueba.test', nombre: 'Admin', principal: true, tels: [], alternos: [] }]; };
  llavesAdmin_ = function (s) { return s && s.email === 'admin@prueba.test' ? adminsOp_()[0] : null; };
  claude_ = function () { return ''; }; uf_ = function (u, o) { return UrlFetchApp.fetch(u, o); }; ufAll_ = function (l) { return UrlFetchApp.fetchAll(l); };
  cupoCanal_ = function () {}; cupoFuncion_ = function () {};`;
function caja(separado) {
  const e = { semilla: 0, uuid: 0, red: [], fallas: [], trampa: [], cache: {}, props: { CALENDARIO_ZONA: 'Europe/Madrid', KINDLE_RITMO_CAL: 'ritmo@group.prueba.test' } };
  const c = google(e, propiosDe(e));
  if (separado) { const k = cargar(kindle, google(e, trampa(e))); c.KindleAparte = { conectar: h => k.conectar(h) }; }   // «conectar» no termina en «_»: es lo único que Google deja ver de la biblioteca
  cargar(separado ? hub : junto, c); vm.runInContext(DATOS_, c);
  c.e = e; return c;
}
const SES = { email: 'admin@prueba.test' }, form = o => ({ postData: { type: 'application/x-www-form-urlencoded', contents: Object.entries(Object.assign({ kpant: 1 }, o)).map(x => x.map(encodeURIComponent).join('=')).join('&') } });
/* Un recorrido: del Kindle nuevo a revocarlo, por las puertas de verdad (doPost) y las de Ajustes. */
function recorrido(c) {
  const pasos = [], paso = (n, f) => { let v; try { v = f(); } catch (x) { v = { tiro: String(x && x.message || x) }; } pasos.push([n, JSON.stringify(v && v.t !== undefined ? { t: v.t, m: v.m } : v === undefined ? null : v)]); return v; };
  const post = o => { const s = c.doPost(form(o)); return s; };
  const alta = (n, b) => paso(n, () => c.kindlePantallaCrearApi_(SES, b)) || {};
  paso('sin sesión no se crea', () => c.kindlePantallaCrearApi_({ email: 'otro@prueba.test' }, { nombre: 'X' }));
  const p = alta('crear principal', { nombre: 'Sala' }), f = alta('crear familia', { nombre: 'Cuarto', perfil: 'familia', perfil_nombre: 'Ana' });
  paso('llave mala', () => post({ llave: 'kdl_' + 'a'.repeat(64) }));
  ['mosaico', 'familia', 'fecha'].forEach(m => paso('bloqueo ' + m, () => post({ llave: p.llave, modo: m, ancho: 758, alto: 1024, bateria: 80 })));
  c.vistas.forEach(v => [p, f].forEach((d, i) => paso('vista ' + v + (i ? ' familia' : ' principal'), () => { const s = post({ llave: d.llave, op: 'vista', vista: v, girar: 1, ancho: 1024, alto: 758 }); c.e.cache = {}; return s; })));
  paso('idioma', () => post({ llave: f.llave, op: 'accion', accion: 'idioma', i: 'en' }));
  paso('en inglés', () => post({ llave: f.llave, op: 'vista', vista: 'inicio', ancho: 758, alto: 1024 }));
  paso('música', () => post({ llave: p.llave, op: 'accion', accion: 'musica', control: 'play' }));
  const cod = (JSON.parse((paso('emparejar', () => post({ op: 'emparejar_pedir', parte: 'b'.repeat(32) })) || {}).t || '{}').codigo) || '';
  paso('consultar código', () => c.kindleCodigoConsultarApi_(SES, { codigo: cod }));
  paso('aprobar código', () => c.kindleCodigoAprobarApi_(SES, { codigo: cod, nombre: 'Estudio', perfil: 'familia', perfil_nombre: 'Leo' }));
  paso('bienvenida sin boleto', () => c.doPost({ postData: { type: 'text/plain', contents: JSON.stringify({ kindleBienvenida: 'abrir', boleto: 'x' }) } }));
  paso('muestra', () => c.kindlePantallaMuestraApi_(SES, { modo: 'mosaico' }));
  paso('robot vista', () => c.kpVistaPrueba_('casa'));
  paso('robot versiones', () => c.kpVersionesRobot_({}));
  paso('lista', () => c.kindlePantallaListaApi_(SES));
  paso('revocar', () => c.kindlePantallaRevocarApi_(SES, { id: p.pantalla && p.pantalla.id }));
  paso('revocada no entra', () => post({ llave: p.llave }));
  paso('restaurar', () => c.kpRestaurarRobot_({ id: p.pantalla && p.pantalla.id }));
  paso('notas al minuto', () => c.kmtNotasSiToca_());
  paso('boleto del navegador', () => c.doGet({ parameter: { kt: '0'.repeat(32) } }));
  return pasos;
}
const a = caja(false), b = caja(true);
a.vistas = b.vistas = vm.runInContext('KP_VISTAS_', a);
const pa = recorrido(a), pb = recorrido(b), dif = pa.filter((x, i) => x[1] !== pb[i][1]).map(x => x[0]);
if (process.env.DETALLE) pa.forEach((x, i) => console.log('  ' + (x[1] === pb[i][1] ? '=' : '≠') + ' ' + x[0] + ': ' + x[1].slice(0, 200) + (x[1] === pb[i][1] ? '' : '\n      ' + pb[i][1].slice(0, 200))));
ok(!dif.length, '3 · separado responde igual que junto en ' + pa.length + ' pedidos (puertas de verdad, ' + a.vistas.length + ' vistas, dos perfiles)' + (dif.length ? ': cambia ' + dif.join(', ') : ''));
const img = pa.filter(x => /"png|png\\"/.test(x[1]) && x[1].length > 5000).length;
ok(img >= 10, '3 · y de verdad dibujó: ' + img + ' respuestas con imagen');
ok(JSON.stringify(a.e.props) === JSON.stringify(b.e.props) && Object.keys(a.e.props).length > 3, '3 · las Propiedades quedan iguales, y en el Hub');
ok(JSON.stringify(a.e.cache) === JSON.stringify(b.e.cache), '3 · la caché queda igual, y en el Hub');
ok(JSON.stringify(a.e.red) === JSON.stringify(b.e.red) && JSON.stringify(a.e.fallas) === JSON.stringify(b.e.fallas), '3 · mismas salidas a internet y mismos avisos de error');
ok(!b.e.trampa.length, '3 · la biblioteca nunca usa sus propias Propiedades, caché, candado, permisos ni sesión' + (b.e.trampa.length ? ': ' + [...new Set(b.e.trampa)].join(', ') : ''));
ok(typeof a.kindleBienvenidaApi_ === 'function' && ['kindlePantallaPost_', 'kaCatalogo_', 'kiT_'].every(n => typeof b[n] === 'function'), '3 · en el Hub separado las funciones de Kindle siguen siendo funciones (typeof)');

/* 4 · Encender y apagar. */
const P = JSON.parse(fs.readFileSync(path.join(TR, 'proyectos.json'), 'utf8')), con = (enc, k) => { const q = JSON.parse(JSON.stringify(P)); q.hub.aparte = { kindle: enc }; Object.assign(q.kindle, k); return q; };   // solo el ajuste del Kindle: otra parte (Precios) tiene su prueba, .github/precios-aparte.js
const listo = { biblioteca_id: 'I'.repeat(40), sincronizar: true }, tira = f => { try { f(); return ''; } catch (e) { return e.message; } };
ok(/biblioteca_id/.test(tira(() => A.repartir('hub', lista, con(true, { biblioteca_id: 'PENDIENTE' })))), '4 · encender sin la biblioteca creada no publica');
ok(/sincronizar/.test(tira(() => A.repartir('hub', lista, con(true, Object.assign({}, listo, { sincronizar: false }))))), '4 · encender con la biblioteca sin sincronizar no publica');
ok(A.repartir('hub', lista, con(false)) === lista, '4 · apagado, el Hub sube tal cual, con el Kindle adentro');
const enc = A.repartir('hub', lista, con(true, listo)), libs = JSON.parse(enc.find(x => x.name === 'appsscript').source).dependencies.libraries;
ok(!enc.some(x => cfg.archivos.includes(x.name)) && libs.length === 1 && libs[0].userSymbol === 'KindleAparte' && libs[0].developmentMode === true, '4 · encendido, sube sin el Kindle y con su biblioteca en el manifiesto');
ok(A.marca(P.docs, P) === '' && A.marca(con(false).hub, P) === '' && /^-p[0-9a-f]{12}$/.test(A.marca(con(true).hub, P)), '4 · encender y apagar cambian la huella: se publica solo');
const orden = Object.keys(P).filter(k => k[0] !== '_'); ok(orden.indexOf('kindle') < orden.indexOf('hub') && orden.indexOf('kindle') < orden.indexOf('hub-vivo'), '4 · la biblioteca sube antes que el Hub');
const ped = armar(['publicar', 'kindle', path.join(RAIZ, 'apps-script'), 'abc', '/dev/null'], { MUDADOR_LLAVE: 'x' }).cuerpo;
ok(ped.accion === 'subir' && ped.archivos.length === cfg.archivos.length + 2 && !ped.viejo, '4 · el proyecto Kindle sube como biblioteca, sin versión y sin traer Propiedades');
ok(!lista.some(x => cfg.archivos.includes(x.name) && /newTrigger\(/.test(x.source)), '4 · ningún archivo del Kindle crea activadores (un activador tiene que vivir en el Hub)');

/* 5 · El peso, y lo que falta para que el Kindle viva en un repo abierto: solo puede bajar. */
const mb = l => (bytes_(l) / 1e6).toFixed(2);
/* Lo de otra parte que no sube con el Hub (Precios, «fuera» o encendida) no cuenta aquí: con el Kindle apagado tampoco subiría. */
const otras = Object.keys(P.hub.aparte).filter(p => p !== 'kindle' && P.hub.aparte[p] !== false).reduce((l, p) => l.concat(A.config(p).archivos), []), sinOtras = l => l.filter(x => !otras.includes(x.name));
console.log('  5 · el Hub sube ' + mb(sinOtras(junto)) + ' MB junto y ' + mb(sinOtras(hub)) + ' MB separado (' + Math.round((bytes_(junto) - bytes_(hub)) / 1000) + ' KB menos); el proyecto Kindle, ' + Math.round(bytes_(kindle) / 1000) + ' KB');
if (bytes_(sinOtras(junto)) > 5000000) console.log('::warning::5 · junto pasa de 5 MB: apagar «aparte.kindle» ya no alcanza para volver atrás; habría que sacar antes ' + Math.ceil((bytes_(sinOtras(junto)) - 5000000) / 1000) + ' KB (Decisión 207).');
ok(bytes_(hub) < bytes_(junto) - 200000, '5 · el Hub baja más de 200 KB');
const PRIV_ = /spacio|hospit|juan|@[a-z0-9-]+\.[a-z]{2,}|script\.google\.com|valencia|guatemala/gi, priv = lista.filter(x => cfg.archivos.includes(x.name)).reduce((s, x) => s + (x.source.match(PRIV_) || []).length, 0);
ok(priv <= cfg.marcas_propias, '5 · el código del Kindle nombra ' + priv + ' veces cosas nuestras (tope ' + cfg.marcas_propias + ')' + (priv > cfg.marcas_propias ? ': lo nuestro llega por el puente o por ajustes, no escrito en el código' : ''));

/* 6 · Los pasos de traslado.yml, corridos con bash. */
{ const os = require('os'), cp = require('child_process'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'kaparte-')), yml = fs.readFileSync(path.join(RAIZ, '.github', 'workflows', 'traslado.yml'), 'utf8').split('\n');
  const guion = nombre => { const i = yml.findIndex(l => l.includes('- name: ' + nombre)); let j = i; while (!/^ {8}run: \|/.test(yml[j])) j++; const o = []; for (j++; j < yml.length && (/^ {10}/.test(yml[j]) || !yml[j].trim()); j++) o.push(yml[j].slice(10)); return o.join('\n'); };
  const ID = 'K'.repeat(40), pone = (f, t, m) => { fs.mkdirSync(path.dirname(path.join(T, f)), { recursive: true }); fs.writeFileSync(path.join(T, f), t, { mode: m || 0o644 }); };
  fs.cpSync(TR, path.join(T, 'traslado'), { recursive: true });
  pone('traslado/aparte/kindle.json', JSON.stringify({ id: 'kindle', nombre: 'Kindle', simbolo: 'KindleAparte', prefijo: '^kindle', archivos: ['kindlea'], se_quedan: {}, del_hub: [], al_hub: ['a_'], servicios: [] }));
  for (const d of ['src/apps-script', 'fuente/apps-script']) { pone(d + '/kindlea.js', 'function a_() { return 1; }'); pone(d + '/hub.js', 'function doGet() { return a_(); }'); pone(d + '/appsscript.json', '{}'); }
  /* git: «clone» copia src (la 1.ª vez es el Kindle); curl: anota qué proyecto llegó y contesta como el Mudador. */
  pone('bin/git', '#!/bin/bash\nfor a; do u="$a"; done\ncase " $* " in *" clone "*) n=$(cat "$T/n" 2>/dev/null || echo 0); echo $((n+1)) > "$T/n"; if [ "$n" = 0 ] && [ "$FALLA" = clone ]; then exit 1; fi; cp -r "$T/src" "$u"; if [ "$n" = 0 ] && [ "$FALLA" = check ]; then echo "function (" > "$u/apps-script/kindlea.js"; fi ;; *" rev-parse "*) echo abc ;; *) echo m ;; esac\n', 0o755);
  pone('bin/python3', '#!/bin/bash\nexit 0\n', 0o755);
  pone('bin/curl', '#!' + process.execPath + "\nconst fs=require('fs'),a=process.argv,b=JSON.parse(fs.readFileSync(a.find(x=>x[0]==='@').slice(1),'utf8'));fs.appendFileSync(process.env.T+'/subidos',b.proyecto+' ');const mal=process.env.FALLA==='mudador'&&b.proyecto==='kindle';fs.writeFileSync(a[a.indexOf('-o')+1],JSON.stringify(mal?{ok:false,error:'no'}:{ok:true,scriptId:b.proyecto==='kindle'?process.env.SCRIPT:'H'}));\n", 0o755);
  const correr = (paso, o) => { fs.rmSync(path.join(T, 'n'), { force: true }); fs.rmSync(path.join(T, 'subidos'), { force: true }); fs.mkdirSync(path.join(T, 'tmp'), { recursive: true });
    pone('traslado/proyectos.json', JSON.stringify({ kindle: { repo: 'Hub-Spacioam', carpeta: 'apps-script', sincronizar: true, biblioteca: true, crear: true, parte: 'kindle', biblioteca_id: ID }, hub: { repo: 'Hub-Spacioam', carpeta: 'apps-script', sincronizar: true, aparte: { kindle: o.apagado !== true } } }));
    const r = cp.spawnSync('bash', ['-e', '-c', guion(paso)], { cwd: T, encoding: 'utf8', env: Object.assign({}, process.env, { PATH: path.join(T, 'bin') + ':' + process.env.PATH, T, RUNNER_TEMP: path.join(T, 'tmp'), GITHUB_STEP_SUMMARY: path.join(T, 'resumen'), MUDADOR_URL: 'https://prueba.test', MUDADOR_LLAVE: 'x', GH_LECTURA: 'x', GITHUB_REF_NAME: o.rama || 'main', REF: o.ref || 'main', PROYECTO: o.p || 'sincronizar', CARPETA: 'fuente/apps-script', CREAR: 'false', FORZAR: 'false', FALLA: o.falla || '', SCRIPT: o.script || ID }) });
    const f = path.join(T, 'subidos'); return { st: r.status, subidos: fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim() : '', txt: r.stdout + r.stderr }; };
  const M = 'Mandar al Mudador', bien = correr(M, {});
  ok(bien.st === 0 && bien.subidos === 'kindle hub', '6 · todo bien: sube la biblioteca y después el Hub' + (bien.st ? ': ' + bien.txt.slice(0, 300) : ''));
  for (const [falla, que] of [['clone', 'no se pudo bajar'], ['check', 'su código no se lee'], ['mudador', 'el Mudador la rechazó']]) { const x = correr(M, { falla }); ok(x.st !== 0 && !/hub/.test(x.subidos), '6 · si la biblioteca falla (' + que + '), el Hub no se publica con la vieja'); }
  const otra = correr(M, { script: 'Z'.repeat(40) }); ok(otra.st !== 0 && otra.subidos === 'kindle' && /no es el del proyecto/.test(otra.txt), '6 · si el Mudador dice otro scriptId que biblioteca_id, el Hub no se publica');
  const mano = correr(M, { p: 'hub' }), manoOtra = correr(M, { p: 'hub', script: 'Z'.repeat(40) });
  ok(mano.st === 0 && mano.subidos === 'kindle hub' && manoOtra.st !== 0 && manoOtra.subidos === 'kindle', '6 · el Hub a mano sube antes su biblioteca y revisa lo mismo');
  const Q = 'Una biblioteca encendida sale solo de main';
  ok(['kindle', 'hub'].every(p => correr(Q, { p, ref: 'otra' }).st !== 0 && correr(Q, { p, rama: 'otra' }).st !== 0 && correr(Q, { p }).st === 0), '6 · encendida, a mano sale solo de main');
  ok(correr(Q, { p: 'kindle', ref: 'otra', apagado: true }).st === 0 && correr(Q, {}).st === 0, '6 · apagada, o al sincronizar, esa puerta no estorba');
  fs.rmSync(T, { recursive: true, force: true }); }
process.exit(fallo);

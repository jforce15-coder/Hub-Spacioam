/* Prueba con dobles del lector de hojas y del límite de intentos del login (login/apps-script/03-auth-endpoint.js).
   node .github/lector-hojas.js [carpeta login/apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'login', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const caso = (m, f) => { let r; try { r = f(); } catch (e) { r = false; m += ' (' + e.message + ')'; } ok(r, m); };
const cab = ['nombre', 'email', 'email_alterno', 'telefono', 'estado', 'perm_mi', 'perm_epi', 'perm_grow', 'perm_hola', 'password_hash', 'actualizado'];
const fila = o => cab.map(k => o[k] || '');
let U, cache = {}, pedidas = [], csv = '', codigo = 200, pestanas = {};
const nuevo = () => { cache = {}; pedidas = []; csv = ''; codigo = 200; pestanas = {}; U = [cab,
  fila({ nombre: 'Jefa', email: 'jefa@prueba.test', email_alterno: 'jefa.dos@prueba.test', telefono: '1', estado: 'activo', perm_mi: 'admin_principal', password_hash: 'h1' }),
  fila({ nombre: 'Eva', email: 'eva@prueba.test', estado: 'activo', perm_epi: 'admin_secundario', password_hash: 'h2' }),
  fila({ nombre: 'Ana', email: 'ana@prueba.test', estado: 'activo', perm_epi: 'tecnico_limpieza', password_hash: 'h3' }),
  fila({ nombre: 'Luis', email: 'luis@prueba.test', estado: 'activo', perm_mi: 'socio', password_hash: 'h4' }),
  fila({ nombre: 'Antes', email: 'antes@prueba.test', estado: 'suspendido', perm_mi: 'admin_principal', password_hash: 'h5' })]; };
const hoja = f => ({ getDataRange: () => ({ getValues: () => f().map(r => r.slice()), getDisplayValues: () => f().map(r => r.map(String)) }), getSheetId: () => 7 });
const ctx = {
  console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp, Error, Buffer, isNaN, parseInt, decodeURIComponent, encodeURIComponent,
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, setProperty() {}, deleteProperty() {} }) },
  CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
  ScriptApp: { getOAuthToken: () => 'x' },
  UrlFetchApp: { fetch: u => { pedidas.push(u); return { getResponseCode: () => codigo, getContentText: () => csv }; } },
  Utilities: { getUuid: () => 'u', DigestAlgorithm: {}, Charset: {}, computeDigest: (a, s) => String(s), base64EncodeWebSafe: s => require('crypto').createHash('sha256').update(s).digest('hex'),
    parseCsv: t => t.split('\n').map(l => (l.match(/("[^"]*"|[^,]*)(,|$)/g) || []).slice(0, /,$/.test(l) ? undefined : -1).map(c => c.replace(/,$/, '').replace(/^"|"$/g, ''))) },
  SpreadsheetApp: { openById: id => ({ getSheetByName: n => n === 'Usuarios' ? hoja(() => U) : pestanas[n] ? hoja(() => pestanas[n]) : null, getSheets: () => [hoja(() => U)] }) }
};
vm.createContext(ctx);
const SRC = fs.readFileSync(path.join(DIR, '03-auth-endpoint.js'), 'utf8');
vm.runInContext(SRC, ctx, { filename: '03-auth-endpoint.js' });
vm.runInContext("_verificarSesion = function (t) { var m = /^ses:(.+)$/.exec(t); return m ? { e: m[1], exp: Date.now() + 1e6 } : null; }; _alternosMi = function () { return {}; }; _claveOk = function (h, c) { return h === c; };", ctx);
const LLAVE = /var AUTH_TOKEN = [^\n]*\|\| '([^']+)'/.exec(SRC)[1];
const pedir = b => ctx._handle({ postData: { contents: JSON.stringify(Object.assign({ token: LLAVE }, b)) } });
const leer = (quien, id, q) => pedir({ action: 'hoja', session: quien && 'ses:' + quien, q: id + '/gviz/tq' + q });
const JEFA = 'jefa@prueba.test', EVA = 'eva@prueba.test', ANA = 'ana@prueba.test', LUIS = 'luis@prueba.test';

/* ── 1 ── Hojas de la lista y límite de intentos. */
nuevo();
caso('una hoja fuera de la lista no se lee', () => leer(JEFA, '11V5EoY84H8tDQ6DvZ9jqtIcoBarY7EODqueNmNr71iM', '?tqx=out:csv').error === 'hoja_no_permitida' && !pedidas.length);
caso('el diagnóstico muestra las mismas hojas que la lista', () => { const h = fs.readFileSync(path.join(__dirname, '..', 'diagnostico.html'), 'utf8'), ids = (h.match(/'[A-Za-z0-9_-]{44}'/g) || []).map(x => x.slice(1, -1)).sort();
  return ids.join() === vm.runInContext('Object.keys(HOJAS_PERMITIDAS)', ctx).sort().join(); });
nuevo(); caso('límite de intentos: el mismo correo cuenta igual con espacios o mayúsculas', () => {
  for (const x of [ANA, ' ' + ANA, 'ana @prueba.test', 'ANA@prueba.test', ANA + '\t']) if (pedir({ action: 'login', email: x, password: 'no' }).error !== 'bad_pass') return false;
  return [ANA, '  ' + ANA, 'a na@prueba.test'].every(x => pedir({ action: 'login', email: x, password: 'h3' }).error === 'too_many') && pedir({ action: 'login', email: EVA, password: 'no' }).error === 'bad_pass'; });

/* ── 2 ── Cada hoja: solo las pestañas que una pantalla lee, completas y sin columnas privadas. */
const H = { alma: '1K8_MUCmJ4_Ks4DMKLSCbua1qC7X6QuilRaMvCquZ7kk', hola: '12TF-FO6vld2VkzDr9YlUnHlNjh4d1u9Ss6qWz3F3KeQ', docs: '1-SfKC-evkK24qfOrrvIrcDs6ckGAmRzSLS_IYB8cYZg', mi: '1l9wLH8880NlN9ac2jvne2U6cqej6gycqAD77Z25cLF4' };
const PESTANAS = { alma: { ALMA_COLA: 'message_id', ALMA_LOG: 'pregunta', ALMA_INSTRUCCIONES: 'clave,prompt', ALMA_AUTOMEJORA: 'borrador_ia', ALMA_CONOCIMIENTO: 'tema', ALMA_CORREOS: 'asunto', ALMA_RESUELTAS: 'res_key', ALMA_ESCALAMIENTO: 'email' },
  hola: { Reservas: 'code', PropiedadesInfo: 'property_name,info_json' }, docs: { Reportes: 'propiedad,categoria' } };
for (const h in PESTANAS) for (const p in PESTANAS[h]) { nuevo(); csv = 'fecha,' + PESTANAS[h][p] + '\n1,"a, b",c';
  caso(h + ' · ' + p + ': se lee completa, con una sola consulta', () => { const r = leer(h === 'docs' ? JEFA : EVA, H[h], '?tqx=out:csv&sheet=' + p + '&_=123'); return r.ok && r.csv === csv && pedidas.length === 1 && pedidas[0].endsWith(H[h] + '/gviz/tq?tqx=out:csv&sheet=' + p + '&headers=1'); }); }
for (const [h, p] of [['hola', 'Admins'], ['hola', 'Usuarios'], ['hola', 'Solicitudes'], ['hola', 'PropiedadesInfo_backup_2026'], ['alma', 'ALMA_REUNIONES'], ['alma', 'ALMA_PARA_CLAUDE'], ['docs', 'Config'], ['docs', 'Config_historial'], ['mi', 'Database']]) { nuevo(); csv = 'a,b\n1,2';
  caso(h + ' · ' + p + ': no sale, sin leer nada', () => { const r = leer(JEFA, H[h], '?tqx=out:csv&sheet=' + p); return r.error === 'hoja_no_permitida' && !r.csv && !pedidas.length; }); }
nuevo(); caso('por número de pestaña no se lee', () => Object.values(H).every(id => leer(JEFA, id, '?tqx=out:csv&gid=0').error === 'hoja_no_permitida') && !pedidas.length);
nuevo(); csv = 'code,info_json,message_id,categoria\n1,2,3,4'; caso('lo demás del pedido no cambia la consulta', () => { for (const h of ['hola', 'docs']) for (const x of ['', '?tqx=out:json', '?sheet=' + Object.keys(PESTANAS[h]).pop() + '&tq=select%20A&range=A1:B2&headers=0']) leer(JEFA, H[h], x);
  return pedidas.length && pedidas.every(u => /\/gviz\/tq\?tqx=out:csv&sheet=(PropiedadesInfo|Reportes)&headers=1$/.test(u)); });
nuevo(); csv = 'categoria,propiedad\nx,y'; caso('Mi pide «reportes» en minúsculas o sin pestaña y recibe Reportes', () => ['?tqx=out:csv&sheet=reportes', '?tqx=out:csv'].every(x => leer(JEFA, H.docs, x).csv === csv));
nuevo(); csv = 'code,password_hash,Token,PIN,codigo_puerta,estado\n1,h9,t9,p9,c9,ok'; caso('sin columnas privadas, y lo demás queda igual', () => leer(EVA, H.hola, '?sheet=Reservas').csv === 'code,estado\n1,ok');
nuevo(); csv = 'email,password_hash\nx@prueba.test,h9'; caso('si Google entrega otra pestaña, sale vacío', () => ['Reservas', 'PropiedadesInfo', 'Propiedades', 'PropiedadesInfo_backup'].every(p => { return [EVA, ANA].every(q => { const r = leer(q, H.hola, '?sheet=' + p); return p === 'Reservas' && q === ANA ? !r.ok : r.ok && r.csv === ''; }); }));
nuevo(); csv = 'cabecera rara,,qué hace\nTOGGLE,ON,x\nMODO,AUTO,y'; caso('ALMA_CONTROL: las dos primeras columnas aunque la cabecera esté dañada', () => leer(EVA, H.alma, '?sheet=ALMA_CONTROL').csv === 'cabecera rara,\nTOGGLE,ON\nMODO,AUTO');
nuevo(); codigo = 500; pestanas = { Reservas: [['code', 'password_hash'], ['1', 'h9']] }; caso('el respaldo también sale sin columnas privadas', () => { const r = leer(EVA, H.hola, '?sheet=Reservas'); return r.ok && r.csv === 'code\n1'; });
nuevo(); csv = 'code\n1'; caso('la misma lectura sale de la caché; con otro «_» se lee de nuevo', () => { leer(EVA, H.hola, '?sheet=Reservas'); const c = leer(EVA, H.hola, '?sheet=Reservas'); leer(EVA, H.hola, '?sheet=Reservas&_=9'); return c.cache && c.csv === csv && pedidas.length === 2; });
nuevo(); csv = 'property_name,Clave,User email\nA,c9,x'; caso('la hoja de Mi sigue siendo del administrador principal de Mi', () => leer(JEFA, H.mi, '?sheet=SETUP').csv === 'property_name,User email\nA,x' && leer(EVA, H.mi, '?sheet=SETUP').error === 'hoja_no_permitida');

/* La hoja ALMA y Reservas: de administradores, según su permiso de hoy y antes de la caché. */
const NO = [ANA, LUIS, 'antes@prueba.test', 'nadie@prueba.test'];
for (const [h, p, col] of [...Object.keys(PESTANAS.alma).concat('ALMA_CONTROL').map(p => ['alma', p, PESTANAS.alma[p] || 'TOGGLE']), ['hola', 'Reservas', 'code']]) { nuevo(); csv = col + ',otra\nTOGGLE,1';
  caso(h + ' · ' + p + ': solo administradores, también desde la caché', () => { const q = '?tqx=out:csv&sheet=' + p; if (NO.some(x => leer(x, H[h], q).error !== 'hoja_no_permitida') || pedidas.length) return false;
    return leer(JEFA, H[h], q).csv && leer(JEFA, H[h], q).cache && leer(EVA, H[h], q).csv && NO.every(x => { const r = leer(x, H[h], q); return r.error === 'hoja_no_permitida' && !r.csv; }) && pedidas.length === 2; }); }
nuevo(); csv = 'message_id\n1'; caso('sin pestaña, ALMA tampoco; y si el permiso cambia hoy, deja de leerse', () => { if (leer(ANA, H.alma, '').ok || !leer(EVA, H.alma, '?sheet=ALMA_COLA').ok) return false; U[2][cab.indexOf('perm_epi')] = 'tecnico_limpieza'; return leer(EVA, H.alma, '?sheet=ALMA_COLA').error === 'hoja_no_permitida'; });

/* Las propiedades: completas para administradores; a los demás, el nombre y el wi-fi. Se compara con lo que Epi saca de la ficha entera. */
{ const parse = ctx.Utilities.parseCsv, norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9@.+\s]/g, ' ').replace(/\s+/g, ' ').trim();
  /* copia de wifiDeFicha (Epi, app.jsx) */
  const deFicha = obj => { let red = '', cl = '', nota = ''; (function walk(o, d) { if (!o || typeof o !== 'object' || d > 4) return; Object.keys(o).forEach(k => { const v = o[k], n = norm(k); if (typeof v === 'string') {
    if (!red && /^(wifi ?net|wifi ?name|wifi ?ssid|ssid|wifi ?red|red ?wifi)$/.test(n)) red = v.trim(); else if (!cl && /^(wifi ?pass|wifi ?password|wifi ?clave|clave ?wifi|contrasena ?wifi)$/.test(n)) cl = v.trim(); else if (!nota && /^wifi ?note$/.test(n)) nota = v.trim(); } else walk(v, d + 1); }); })(obj, 0); return [red, cl, nota].join('|'); };
  ctx.Utilities.parseCsv = t => { const f = [[]]; let c = '', q = false; for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x !== '"') c += x; else if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else if (x === '"') q = true; else if (x === ',') { f[f.length - 1].push(c); c = ''; } else if (x === '\n') { f[f.length - 1].push(c); c = ''; f.push([]); } else c += x; } f[f.length - 1].push(c); return f; };
  const FICHAS = [{ wifiNet: ' Red, "1" ', wifiPass: 'clave,1', wifiNote: 'junto a la sala', floor: '14', extra: 'dato' }, { std: { es: { 'Wi Fi': 'x', 'wifi_red': 'Red2', 'Contraseña wifi': 'clave2' } }, extra: 'dato' }, { wifiNet: '', a: { SSID: 'Red3' }, b: { ssid: 'Red4', 'wifi clave': '44' } },
    { a: { b: { c: { d: { ssid: 'Red5' } } } } }, { a: { b: { c: { d: { e: { ssid: 'lejos' } } } } } }, { lista: [{ ssid: 'Red6', 'wifi password': 'c6' }] }, { extra: 'dato' }, null];
  const celda = x => '"' + String(x).replace(/"/g, '""') + '"', hojaProp = c => ['updated_at,' + c + ',info_json,extra'].concat(FICHAS.map((f, i) => ['hoy', 'Casa ' + i, JSON.stringify(f), 'dato'].map(celda).join(',')), 'hoy,Casa 9,{roto,dato').join('\n');
  for (const p of ['PropiedadesInfo', 'Propiedades', 'PropiedadesInfo_backup']) { nuevo(); csv = hojaProp('property_name'); const q = '?tqx=out:csv&sheet=' + p;
    caso('hola · ' + p + ': el administrador la recibe completa', () => leer(EVA, H.hola, q).csv === csv);
    caso('hola · ' + p + ': sin permiso de Epi no, aunque ya esté en la caché', () => { leer(ANA, H.hola, q); const n = pedidas.length; return [LUIS, 'antes@prueba.test', 'nadie@prueba.test'].every(x => { const r = leer(x, H.hola, q); return r.error === 'hoja_no_permitida' && !r.csv; }) && pedidas.length === n; });
    for (const x of [ANA]) caso('hola · ' + p + ': con permiso de Epi, solo el nombre y el wi-fi, con lo mismo que Epi muestra', () => { const r = leer(x, H.hola, q), f = ctx.Utilities.parseCsv(r.csv);
      return r.ok && f[0].join() === 'property_name,info_json' && f.length === FICHAS.length + 2 && !/dato|floor|hoy/.test(r.csv) && FICHAS.every((o, i) => { const w = JSON.parse(f[i + 1][1]); return f[i + 1][0] === 'Casa ' + i && f[i + 1].length === 2 && deFicha(w) === deFicha(o) && Object.keys(w).every(k => ['wifiNet', 'wifiPass', 'wifiNote'].includes(k)); }); });
    caso('hola · ' + p + ': cada uno lo suyo también desde la caché', () => { const a = leer(ANA, H.hola, q), b = leer(EVA, H.hola, q); return a.cache && b.cache && !/dato/.test(a.csv) && b.csv === csv && pedidas.length === 2; }); }
  nuevo(); csv = hojaProp('Propiedad'); caso('la columna del nombre, también con otro título', () => /Casa 0/.test(leer(ANA, H.hola, '?sheet=Propiedades').csv));
  nuevo(); codigo = 500; pestanas = { PropiedadesInfo: ctx.Utilities.parseCsv(hojaProp('property_name')) }; caso('el respaldo, igual', () => { const r = leer(ANA, H.hola, '?sheet=PropiedadesInfo'); return r.ok && /Casa 0/.test(r.csv) && !/dato/.test(r.csv); });
  ctx.Utilities.parseCsv = parse; }

/* Reportes: Mi los muestra solo a su administrador principal. */
nuevo(); csv = 'propiedad,categoria\nx,y'; caso('docs · Reportes: solo el administrador principal de Mi, también desde la caché', () => { const q = '?tqx=out:csv&sheet=reportes'; return leer(JEFA, H.docs, q).ok && NO.concat(EVA).every(x => { const r = leer(x, H.docs, q); return r.error === 'hoja_no_permitida' && !r.csv; }) && pedidas.length === 1; });

/* La marca de la caché: el papel primero, y de «_» solo números. */
nuevo(); csv = 'property_name,info_json,extra\nCasa,{},dato'; caso('un «_» que no es número no cuenta, y nadie recibe lo guardado para otro papel', () => { const q = '?sheet=PropiedadesInfo'; leer(ANA, H.hola, q); const n = pedidas.length;
  if (!leer(ANA, H.hola, q + '&_=admin_principal%7C').cache || !leer(ANA, H.hola, q + '&_=1e9').cache || pedidas.length !== n) return false;
  leer(JEFA, H.hola, q); return ['', 'admin_principal|', '|admin_principal|', 'wifi|', '7'].every(x => !/dato/.test(leer(ANA, H.hola, q + '&_=' + encodeURIComponent(x)).csv)) && /dato/.test(leer(JEFA, H.hola, q).csv); });

/* ── 3 ── Control de usuarios: según quién la pide. */
const UID = vm.runInContext('CONTROL_SHEET_ID', ctx), usuarios = q => leer(q, UID, '?tqx=out:csv&sheet=Usuarios');
const comoCsv = () => U.map(f => f.join(',')).join('\n');
nuevo(); csv = comoCsv(); caso('el administrador principal: la tabla sin contraseña ni correos alternos', () => { const r = usuarios(JEFA); return r.ok && r.csv.split('\n')[0] === 'nombre,email,telefono,estado,perm_mi,perm_epi,perm_grow,perm_hola,actualizado' && r.csv.split('\n').length === U.length && !/,h1|jefa\.dos/.test(r.csv); });
caso('el secundario, justo después: solo nombre, correo, estado y permisos', () => { const r = usuarios(EVA); return r.ok && !r.cache && r.csv.split('\n')[0] === 'nombre,email,estado,perm_mi,perm_epi,perm_grow,perm_hola' && /eva@prueba\.test/.test(r.csv); });
caso('cada uno recibe lo suyo también desde la caché', () => { const a = usuarios(JEFA), b = usuarios(EVA); return a.cache && b.cache && /telefono/.test(a.csv) && !/telefono/.test(b.csv); });
caso('los demás no, aunque ya esté en la caché', () => { const n = pedidas.length; return [ANA, LUIS, 'antes@prueba.test', 'nadie@prueba.test'].every(q => { const r = usuarios(q); return r.error === 'hoja_no_permitida' && !r.csv; }) && usuarios('').error === 'session' && pedidas.length === n; });
nuevo(); csv = comoCsv(); caso('manda el permiso de hoy', () => { if (!usuarios(EVA).ok) return false; U[2][cab.indexOf('perm_epi')] = 'tecnico_limpieza'; return usuarios(EVA).error === 'hoja_no_permitida'; });
nuevo(); codigo = 500; caso('el respaldo también, según quién la pide', () => { const a = usuarios(JEFA), b = usuarios(EVA); return a.ok && b.ok && !/h1|jefa\.dos/.test(a.csv + b.csv) && !/telefono/.test(b.csv); });
process.exit(fallo);

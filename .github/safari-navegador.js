/* Navegador Safari del iPad (apps-script/safari.js y safari/navegador.user.js, #1374). Sin red, con dobles de Google. Revisa:
   1. vincular: el código del chip espera; solo el principal lo aprueba; la llave sale una sola vez y el Hub guarda su huella;
   2. sin llave válida no se toman órdenes; con Safari conectado, la orden va a la cola, el script la toma y el resultado vuelve;
   3. sin Safari a la vista (o en pausa) la herramienta lo dice y no encola;
   4. está conectada en Claudio (claudio.js), en el chat de Alma (agente.js), en el robot y en doPost;
   5. el script respeta las reglas de las Manos de Alma (⚠ pide permiso, lo privado es de Juan) y solo habla con el Hub.
   node .github/safari-navegador.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

let mem = {}, cache = {}, alDormir = null, uuid = 0;
const ctx = vm.createContext({
  console, JSON, Date, Math, String, Number, Object, Array, RegExp,
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); } }) },
  CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
  Utilities: { DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
    computeDigest: (a, t) => [...crypto.createHash('sha256').update(String(t)).digest()].map(b => (b > 127 ? b - 256 : b)),
    getUuid: () => crypto.randomUUID ? crypto.randomUUID() : 'ab12cd34-ef56-ab78-cd90-ef12ab34cd5' + (uuid++ % 10),
    sleep: () => { if (alDormir) alDormir(); } },
  esAdminPrincipal_: a => !!(a && a.principal),
  conCandado_: fn => fn()
});
vm.runInContext(leer('safari.js'), ctx);
const api = b => ctx.safariApi_(JSON.parse(JSON.stringify(b)));
const herr = (adm, b) => ctx.safariHerr_(adm, b);
const JUAN = { principal: true }, ANA = { principal: false };

/* 1. vincular */
ok(api({ action: 'vincular', codigo: '12345', secreto: 'x'.repeat(20) }).ok === false, '1 · un código que no es de 6 números no entra');
ok(api({ action: 'vincular', codigo: '482913', secreto: 's'.repeat(20) }).ok, '1 · el script deja su código esperando');
ok(api({ action: 'vincular', codigo: '482913', secreto: 'o'.repeat(20) }).error === 'codigo_usado', '1 · otro dispositivo no puede usar el mismo código');
ok(api({ action: 'vincular_estado', codigo: '482913', secreto: 's'.repeat(20) }).esperando, '1 · sin aprobar, espera');
ok(herr(ANA, { accion: 'vincular', codigo: '482913' }).ok === false && !mem.SAFARI_DISPOSITIVOS, '1 · otro administrador no puede vincular');
ok(herr(JUAN, { accion: 'vincular', codigo: '000000' }).ok === false, '1 · un código que no espera no vincula');
const v = herr(JUAN, { accion: 'vincular', codigo: '482 913' });
ok(v.ok && JSON.parse(mem.SAFARI_DISPOSITIVOS).length === 1, '1 · Juan lo aprueba (aunque lo diga con espacios)');
ok(api({ action: 'vincular_estado', codigo: '482913', secreto: 'mal'.repeat(8) }).error === 'vencido', '1 · con otro secreto no sale la llave');
const tk = api({ action: 'vincular_estado', codigo: '482913', secreto: 's'.repeat(20) }).token;
ok(tk && tk.length >= 32 && mem.SAFARI_DISPOSITIVOS.indexOf(tk) < 0, '1 · la llave sale al script y el Hub solo guarda su huella');
ok(api({ action: 'vincular_estado', codigo: '482913', secreto: 's'.repeat(20) }).ok === false, '1 · la llave sale una sola vez');

/* 2. órdenes */
ok(api({ action: 'tomar', token: 'f'.repeat(40) }).error === 'token', '2 · sin llave válida no hay órdenes');
ok(api({ action: 'tomar', token: tk, url: 'https://ejemplo.com/', titulo: 'Ejemplo' }).ok, '2 · el script pregunta con su llave');
ok(herr(JUAN, { accion: 'estado' }).conectado === true, '2 · estado: conectado');
alDormir = () => {   // el script toma la orden y contesta mientras la herramienta espera
  const r = api({ action: 'tomar', token: tk }); if (!r.orden) return;
  api({ action: 'resultado', token: tk, id: r.orden.id, resultado: { abierta: 'https://www.google.com/', titulo: 'Google', vio: r.orden } });
};
const ab = herr(JUAN, { accion: 'abrir', url: 'google.com' });
ok(ab.ok && ab.titulo === 'Google' && ab.vio.tipo === 'abrir' && ab.vio.datos.url === 'google.com', '2 · «abre google.com»: la orden llega al script y el resultado vuelve');
const tc = herr(JUAN, { accion: 'tocar', id: '7', confirmado: true });
ok(tc.vio.tipo === 'tocar' && tc.vio.datos.id === '7' && tc.vio.datos.confirmado === true, '2 · tocar lleva el id y el sí de Juan');
ok(herr(JUAN, { accion: 'tocar' }).ok === false, '2 · tocar sin id no encola');
ok(herr(ANA, { accion: 'abrir', url: 'google.com' }).ok === false, '2 · solo el principal maneja el Safari');
alDormir = null;
const sin = herr(JUAN, { accion: 'leer', espera_ms: 1500 });
ok(sin.ok && sin.enviado && /No digas que quedó hecho/.test(sin.nota), '2 · si el script no contesta a tiempo, lo dice sin inventar');

/* 3. sin Safari a la vista o en pausa */
api({ action: 'tomar', token: tk, pausa: true });
ok(/pausa/.test(herr(JUAN, { accion: 'abrir', url: 'x.com' }).error || ''), '3 · en pausa: lo dice y no encola');
cache.saf_visto = JSON.stringify({ t: Date.now() - 60000 });
ok(/no responde/.test(herr(JUAN, { accion: 'leer' }).error || ''), '3 · sin Safari a la vista: lo dice');

/* 4. conectada en todos lados */
const cod = leer('Código.js'), cl = leer('claudio.js'), ag = leer('agente.js');
ok(/body\.safari && !body\.hub\) \{[^\n]*safariApi_\(body\)/.test(cod), '4 · doPost atiende al script (body.safari)');
ok(/case 'safari': return json_\(safariHerr_\(/.test(cod), '4 · el robot (dsBot · safari)');
ok(/'navegador_safari'\]/.test(cl) && /web\('navegador_safari', 'Maneja el Safari/.test(cl) && /herr === 'navegador_safari' \? safariHerr_\(adm, b\)/.test(cl), '4 · Claudio (claudio.js)');
ok(/T\('navegador_safari'/.test(ag) && /case 'navegador_safari': return safariHerr_\(adm, inp\)/.test(ag), '4 · Alma por escrito (agente.js)');
ok(/AG_SOLO_ESCRITO_ = \[[^\]]*'navegador_safari'/.test(ag), '4 · la llamada y el Modo calle no la ven');

/* 5. el script */
const us = fs.readFileSync(path.join(__dirname, '..', 'safari', 'navegador.user.js'), 'utf8');
ok(/@name\s+Navegador · Departamento de Navegación/.test(us) && /@noframes/.test(us) && /@downloadURL\s+https:\/\/hub\.spacioam\.com\/safari\/navegador\.user\.js/.test(us), '5 · se llama como el de Juan, solo en la página principal y se actualiza desde el Hub');
const hosts = (us.match(/https:\/\/[a-z0-9.-]+/g) || []).filter(h => !/hub\.spacioam\.com|script\.google\.com|www\.google\.com/.test(h));
ok(!hosts.length, '5 · solo habla con el Hub (y abre Google para buscar): ' + (hosts.join(', ') || 'nada más'));
ok(/necesita_permiso/.test(us) && /te_toca/.test(us) && /campoPrivado\(el\)\) return \{ te_toca/.test(us), '5 · ⚠ pide permiso y contraseñas, códigos y tarjetas son de Juan');
ok(/visibilityState === 'visible'/.test(us) && /DORMIR_MS/.test(us), '5 · solo pregunta con Safari a la vista y se duerme si nadie lo usa');
process.exit(fallo);

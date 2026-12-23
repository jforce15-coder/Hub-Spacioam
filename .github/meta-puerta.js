/* Prueba de la Puerta de los mensajes de Meta (apps-script/metapuerta.js e infra/cloudflare/meta-puerta.js) con dobles:
   sin Google, sin Cloudflare y sin Meta. La firma se calcula de verdad (HMAC-SHA256 con node:crypto).
   1. Sin META_APP_SECRET nada cambia: lo directo pasa y el sobre de la puerta se abre.
   2. Con el secreto: firma buena → pasa y anota la red; firma mala, de otro cuerpo o sin firma → se ignora.
   3. Lo directo se cierra solo para la red que ya entró firmada; las demás siguen entrando (cambio red por red).
   4. Lo que no es de Meta (hub, voz, Hospitable) no se toca.
   5. El Worker: GET pasa solo hub.*; POST sin firma 401; con firma arma el sobre con el cuerpo exacto; Hub caído 502.
   6. De punta a punta: lo que arma el Worker con un cuerpo con acentos y emojis lo acepta el Hub.
   7. doPost corre la puerta antes que el WhatsApp y las redes.
   Decisión 186 (docs/decisiones/186-puerta-de-los-mensajes-de-meta.md)
   node .github/meta-puerta.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const fuente = fs.readFileSync(path.join(DIR, 'metapuerta.js'), 'utf8');
const SECRETO = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
const firmar = (buf, sec) => 'sha256=' + crypto.createHmac('sha256', sec || SECRETO).update(buf).digest('hex');
const aBytes = buf => Array.from(buf).map(b => b > 127 ? b - 256 : b);   // como Utilities: bytes con signo

function caja(props) {
  const p = Object.assign({}, props), cache = {}, avisos = [];
  const ctx = { console: { log() {}, warn() {}, error() {} }, JSON, Math, Object, String, Number, Array, Date,
    CFG: { WHATSAPP_JUAN: '50255550199' }, notificar_: (wa, asunto, texto) => { avisos.push({ wa, asunto, texto }); return { ok: true }; },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in p ? p[k] : null), setProperty: (k, v) => { p[k] = String(v); } }) },
    Utilities: {
      base64Decode: s => { const b = Buffer.from(String(s), 'base64'); if (String(s) && !b.length) throw new Error('base64'); return aBytes(b); },
      newBlob: x => ({ getBytes: () => aBytes(Buffer.from(String(x), 'utf8')), getDataAsString: () => Buffer.from(x.map(b => (b + 256) % 256)).toString('utf8') }),
      computeHmacSha256Signature: (val, key) => aBytes(crypto.createHmac('sha256', Buffer.from(key.map(b => (b + 256) % 256))).update(Buffer.from(val.map(b => (b + 256) % 256))).digest())
    } };
  vm.createContext(ctx); vm.runInContext(fuente, ctx);
  return { ctx, p, avisos };
}
const WA = { object: 'whatsapp_business_account', entry: [{ id: '1', changes: [{ value: { messages: [{ text: { body: 'Hola, ¿a qué hora es el check-in? 🙂' } }] } }] }] };
const IG = { object: 'instagram', entry: [{ id: '2', messaging: [{ message: { text: 'precio' } }] }] };
const sobre = (obj, firma) => { const buf = Buffer.from(JSON.stringify(obj), 'utf8'); return { puertaMeta: 1, firma: firma === undefined ? firmar(buf) : firma, crudo64: buf.toString('base64') }; };

{ const { ctx, p } = caja({});
  ok(ctx.metaPuertaFiltro_(WA) === null, '1. sin secreto: el WhatsApp directo pasa como hoy');
  const r = ctx.metaPuertaFiltro_(sobre(WA, 'sha256=' + '0'.repeat(64)));
  ok(r && r.cuerpo && r.cuerpo.object === WA.object && !p.META_PUERTA_FIRMADO, '1. sin secreto: el sobre se abre (aunque la firma no cuadre) y no anota nada'); }

{ const { ctx, p, avisos } = caja({ META_APP_SECRET: SECRETO });
  ok(ctx.metaPuertaFiltro_(WA) === null, '3. con secreto y sin ninguna firma buena aún: lo directo sigue entrando (nada se pierde al cambiar la dirección)');
  const bueno = ctx.metaPuertaFiltro_(sobre(WA));
  ok(bueno && bueno.cuerpo && bueno.cuerpo.entry[0].changes[0].value.messages[0].text.body === WA.entry[0].changes[0].value.messages[0].text.body, '2. firma buena: pasa el mensaje exacto, con acentos y emoji');
  ok(JSON.parse(p.META_PUERTA_FIRMADO || '{}').whatsapp_business_account, '2. firma buena: anota que WhatsApp ya entra firmado');
  ok(ctx.metaPuertaFiltro_(sobre(WA, 'sha256=' + '0'.repeat(64))).cerrar === 'ignorado: firma', '2. firma inventada: se ignora');
  ok(ctx.metaPuertaFiltro_(sobre(WA, firmar(Buffer.from(JSON.stringify(IG))))).cerrar === 'ignorado: firma', '2. firma de otro cuerpo: se ignora');
  ok(ctx.metaPuertaFiltro_(sobre(WA, firmar(Buffer.from(JSON.stringify(WA)), 'otro-secreto-0000000000000000000'))).cerrar === 'ignorado: firma', '2. firma con otro secreto: se ignora');
  ok(ctx.metaPuertaFiltro_(sobre(WA, '')).cerrar === 'ignorado: firma', '2. sobre sin firma: se ignora');
  ok(avisos.length === 1 && /WhatsApp/.test(avisos[0].texto) && !avisos[0].texto.includes(SECRETO), '2. a la 3.ª firma mala en una hora: un aviso al principal, sin el secreto');
  ctx.metaPuertaFiltro_(sobre(WA, '')); ctx.metaPuertaFiltro_(sobre(WA, ''));
  ok(avisos.length === 1, '2. el aviso de firmas malas no se repite en 6 h');
  ok(ctx.metaPuertaFiltro_(sobre({ hub: 1, action: 'unir_cambio' })).cerrar === 'ignorado: puerta', '2. por la puerta solo entra lo de Meta (un pedido del Hub firmado no pasa)');
  ok(ctx.metaPuertaFiltro_({ puertaMeta: 1, firma: 'x', crudo64: '%%%' }).cerrar === 'ignorado: puerta', '2. sobre roto: se ignora sin caerse');
  ok(ctx.metaPuertaFiltro_(WA).cerrar === 'ignorado: sin firma', '3. después de la primera firma buena: el WhatsApp directo se ignora');
  ok(ctx.metaPuertaFiltro_(IG) === null, '3. Instagram, que todavía no entró firmado, sigue entrando directo');
  ok(ctx.metaPuertaFiltro_({ hub: 1, action: 'x' }) === null && ctx.metaPuertaFiltro_({ voz: 1 }) === null && ctx.metaPuertaFiltro_({ action: 'message.created', data: {} }) === null, '4. lo que no es de Meta no se toca');
  delete p.META_APP_SECRET;
  ok(ctx.metaPuertaFiltro_(WA) === null, '1. quitar el secreto la apaga: lo directo vuelve a entrar');
  ok(JSON.stringify(ctx.metaPuertaEstado_()) === JSON.stringify({ secreto: false, solo_firmado: JSON.parse(p.META_PUERTA_FIRMADO) }), '1. el estado no dice el secreto, solo si está'); }

// 5 y 6. El Worker, con un fetch doble.
const worker = fs.readFileSync(path.join(RAIZ, 'infra', 'cloudflare', 'meta-puerta.js'), 'utf8').replace('export default', 'module.exports =');
function cargarWorker(fetchDoble) {
  const m = { exports: {} };
  const ctx = { module: m, fetch: fetchDoble, URL, URLSearchParams, Response, Uint8Array, String, JSON, btoa, console };
  vm.createContext(ctx); vm.runInContext(worker, ctx); return m.exports;
}
(async () => {
  const llamadas = [];
  let caido = false;
  const w = cargarWorker(async (u, o) => { llamadas.push({ u, o }); if (caido) throw new Error('red'); return new Response('{"ok":true}', { status: 200 }); });
  let r = await w.fetch(new Request('https://meta-puerta.x/?hub.mode=subscribe&hub.verify_token=t&hub.challenge=123&otra=mala'));
  ok(r.status === 200 && /hub\.challenge=123/.test(llamadas[0].u) && !/otra=/.test(llamadas[0].u), '5. GET de Meta: pasa al Hub solo hub.mode, hub.verify_token y hub.challenge');
  r = await w.fetch(new Request('https://meta-puerta.x/', { method: 'POST', body: JSON.stringify(WA) }));
  ok(r.status === 401 && llamadas.length === 1, '5. POST sin firma: 401 y el Hub ni se entera');
  const buf = Buffer.from(JSON.stringify(WA), 'utf8');
  r = await w.fetch(new Request('https://meta-puerta.x/', { method: 'POST', body: buf, headers: { 'X-Hub-Signature-256': firmar(buf).toUpperCase().replace('SHA256=', 'sha256=') } }));
  const env = JSON.parse(llamadas[1].o.body);
  ok(r.status === 200 && env.puertaMeta === 1 && Buffer.from(env.crudo64, 'base64').equals(buf) && env.firma === firmar(buf), '5. POST firmado: el sobre lleva el cuerpo exacto y la firma');
  r = await w.fetch(new Request('https://meta-puerta.x/', { method: 'PUT', body: 'x' }));
  ok(r.status === 405, '5. otro método: 405');
  r = await w.fetch(new Request('https://meta-puerta.x/', { method: 'POST', body: Buffer.alloc(1024 * 1024 + 1, 32), headers: { 'X-Hub-Signature-256': 'sha256=' + 'a'.repeat(64) } }));
  ok(r.status === 413, '5. más de 1 MB: 413');
  caido = true;
  r = await w.fetch(new Request('https://meta-puerta.x/', { method: 'POST', body: buf, headers: { 'X-Hub-Signature-256': firmar(buf) } }));
  ok(r.status === 502, '5. Hub caído: 502 para que Meta reintente');
  const { ctx } = caja({ META_APP_SECRET: SECRETO });
  const res = ctx.metaPuertaFiltro_(env);
  ok(res && res.cuerpo && res.cuerpo.object === WA.object, '6. de punta a punta: el sobre del Worker lo acepta el Hub');

  const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
  const iP = cod.indexOf('metaPuertaFiltro_(body)'), iWa = cod.indexOf("body.object === 'whatsapp_business_account'"), iHub = cod.indexOf('if (body.hub) return hubApi_(body)');
  ok(iP > 0 && iP < iWa && iP < iHub && /let body = JSON\.parse/.test(cod), '7. doPost corre la puerta antes que el Hub, el WhatsApp y las redes');
  process.exit(fallo);
})().catch(e => { console.log('::error::' + e.stack); process.exit(1); });

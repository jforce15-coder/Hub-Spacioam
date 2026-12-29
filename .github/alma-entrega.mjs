/* Prueba del Worker «alma-entrega» con un KV y un GitHub de mentira: quién entra, qué guarda y que la app salga igual. */
import W, { rango } from '../infra/cloudflare/alma-entrega.js';
import { createHash, webcrypto as wc } from 'node:crypto';
let fallo = 0; const ok = (c, m) => { console.log(c ? '✓ ' + m : '::error::' + m); if (!c) fallo = 1; };
globalThis.FixedLengthStream = class { constructor() { return new TransformStream(undefined, undefined, { highWaterMark: 9 }); } };
const H = t => createHash('sha256').update(t).digest('hex'), O = 'https://x.dev', B = 'b'.repeat(43), I = 'i'.repeat(43), m = new Map();
const K = { get: async (k, t) => { const v = m.get(k); return !v ? null : t === 'json' ? JSON.parse(v.v) : v.v; }, put: async (k, v, o) => { m.set(k, { v, o }); }, delete: async k => { m.delete(k); },
  list: async ({ prefix }) => ({ keys: [...m].filter(([k]) => k.startsWith(prefix)).map(([name, v]) => ({ name, metadata: v.o.metadata })) }) };
const pide = (ruta, o = {}) => W.fetch(new Request(O + ruta, o), { K }, {});
m.set('a:' + H(B), { v: JSON.stringify({ reto: 'R1' }) });
const UD = '00008150-000A1B2C3D4E5F60', cuerpo = (reto, prod = 'iPhone18,1') => Buffer.from(`\x30\x82ruido<?xml version="1.0"?><plist><dict><key>CHALLENGE</key><string>${reto}</string><key>PRODUCT</key>\n<string>${prod}</string><key>UDID</key><string>${UD}</string><key>VERSION</key><string>24A446</string></dict></plist>\xffresto`, 'latin1');
ok((await pide('/a/' + 'z'.repeat(43))).status === 404 && (await pide('/')).status === 404, 'sin boleto no hay nada');
let p = await (await pide(`/a/${B}/perfil`)).text(); ok(/Profile Service/.test(p) && p.includes(`${O}/a/${B}/recibe`) && p.includes('<string>R1</string>'), 'el perfil pide el identificador y trae su reto');
const manda = b => pide(`/a/${B}/recibe`, { method: 'POST', body: b });
ok((await manda(cuerpo('OTRO'))).status === 400 && (await manda(cuerpo('R1', 'iPad8,1'))).status === 400 && (await manda(Buffer.alloc(70000))).status === 413 && !m.has('aparato'), 'otro reto, un iPad o algo enorme: no guarda');
let r = await manda(cuerpo('R1')); ok(r.status === 301 && r.headers.get('location') === O + '/a/listo' && JSON.parse(m.get('aparato').v).udid === UD && m.get('aparato').o.expirationTtl > 0, 'guarda el identificador, con vencimiento, y responde 301');
ok((await manda(cuerpo('R1'))).status === 404 && (await pide('/a/' + B)).status === 404, 'el boleto se gasta');
/* El pase de GitHub */
const par = await wc.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']), jwk = await wc.subtle.exportKey('jwk', par.publicKey);
globalThis.fetch = async () => new Response(JSON.stringify({ keys: [{ ...jwk, kid: 'k1' }] }));
const u8 = x => Buffer.from(x).toString('base64url'), bueno = { iss: 'https://token.actions.githubusercontent.com', aud: 'alma-entrega', repository: 'jforce15-coder/alma-app', event_name: 'workflow_dispatch', ref: 'refs/heads/claude/alma-control', workflow_ref: 'jforce15-coder/alma-app/.github/workflows/version-especial.yml@refs/heads/claude/alma-control', exp: Date.now() / 1000 + 300 };
const pase = async (c = {}, cab = {}) => { const a = u8(JSON.stringify({ alg: 'RS256', kid: 'k1', ...cab })) + '.' + u8(JSON.stringify({ ...bueno, ...c })); return 'Bearer ' + a + '.' + u8(await wc.subtle.sign('RSASSA-PKCS1-v1_5', par.privateKey, Buffer.from(a))); };
const rob = async (ruta, o = {}, c, cab) => pide('/robot/' + ruta, { ...o, headers: { authorization: await pase(c, cab) } });
for (const [c, cab, q] of [[{ repository: 'otro/x' }], [{ event_name: 'pull_request' }], [{ ref: 'refs/heads/main' }], [{ aud: 'otro' }], [{ exp: 1 }], [{ workflow_ref: 'jforce15-coder/alma-app/.github/workflows/otro.yml@refs/heads/claude/alma-control' }], [{}, { alg: 'none' }], [{}, { kid: 'k2' }]]) ok((await rob('aparato', {}, c, cab)).status === 403, 'no pasa: ' + JSON.stringify(c) + JSON.stringify(cab || {}));
ok((await pide('/robot/aparato')).status === 403, 'sin pase no entra');
{ const t = (await pase()).slice(0, -8) + 'AAAAAAAA'; ok((await pide('/robot/aparato', { headers: { authorization: t } })).status === 403, 'una firma cambiada no pasa'); }
ok((await (await rob('aparato')).json()).udid === UD, 'el robot lee el identificador');
/* La app */
const T = [Buffer.from('hola-'), Buffer.from('mundo-'), Buffer.from('fin')], todo = Buffer.concat(T), S = H(todo), ficha = { subida: S, partes: 3, bytes: todo.length, bundle: 'com.x.alma', version: '1.0', titulo: 'Alma <b>' };
for (const n of [0, 1]) ok((await rob(`app/${S}/${n}`, { method: 'PUT', body: T[n] })).status === 200, 'sube el trozo ' + n);
ok((await rob('app', { method: 'POST', body: JSON.stringify(ficha) })).status === 409, 'si falta un trozo, no la da por lista');
await rob(`app/${S}/2`, { method: 'PUT', body: T[2] }); r = await rob('app', { method: 'POST', body: JSON.stringify(ficha) }); ok(r.status === 200 && (await r.text()) === '{"ok":true}', 'queda lista y no devuelve ningún enlace');
ok((await pide('/i/' + I)).status === 404, 'sin su boleto no se instala');
m.set('i:' + H(I), { v: JSON.stringify({ sha: S }) });
p = await (await pide('/i/' + I)).text(); ok(p.includes('itms-services://?action=download-manifest&amp;url=' + encodeURIComponent(`${O}/i/${I}/manifest.plist`)) && !p.includes('<b>'), 'la página instala y no deja pasar etiquetas');
p = await (await pide(`/i/${I}/manifest.plist`)).text(); ok(p.includes(`${O}/i/${I}/alma.ipa`) && p.includes('com.x.alma'), 'el manifiesto apunta a la app');
r = await pide(`/i/${I}/alma.ipa`); ok(r.headers.get('content-length') === String(todo.length) && Buffer.from(await r.arrayBuffer()).equals(todo), 'la app sale igual a como subió');
r = await pide(`/i/${I}/alma.ipa`, { headers: { range: 'bytes=3-7' } }); ok(r.status === 206 && (await r.text()) === todo.toString().slice(3, 8), 'y por pedazos también');
ok(rango('bytes=99-', 14) === false && rango('bytes=-3', 14).join() === '11,13' && rango('', 14) === null, 'rangos raros');
for (const x of ['/a/listo', '/i/' + I, '/nada']) { const q = await pide(x); ok(q.headers.get('cache-control') === 'no-store' && /noindex/.test(q.headers.get('x-robots-tag')) && q.headers.get('referrer-policy') === 'no-referrer', 'sin caché, sin buscadores: ' + x.slice(0, 4)); }
process.exit(fallo);

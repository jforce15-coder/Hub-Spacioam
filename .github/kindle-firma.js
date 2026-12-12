/* kindle-firma (infra/cloudflare/kindle-firma.js) y el Hub que lo llama (apps-script/publicarkindle.js), con dobles.
   Decisión 004 (docs/decisiones/004-kindle-ota-firmada.md). Revisa que:
   1. el Worker arma el aviso y el paquete byte por byte como kindle/ota/empacar.js y la firma se verifica con la pública;
   2. solo baja del commit de main que da GitHub (nunca de otro) y sube primero el paquete y después el aviso;
   3. no publica una versión igual o menor, ni con la huella cambiada, ni con una llave que no es la pareja de Ota.PUBLICA;
   4. el Hub le pide la firma solo cuando main trae una versión mayor que la publicada, una vez, y espera 10 min si falla;
   5. la revisión de publicación (pubSoloRevisar_) lo llama.
   node .github/kindle-firma.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), os = require('os');
const RAIZ = path.join(__dirname, '..'), DIR = process.argv[2] || path.join(RAIZ, 'apps-script');
const E = require(path.join(RAIZ, 'kindle', 'ota', 'empacar.js'));
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kfirma-')), mjs = path.join(tmp, 'w.mjs');
  fs.copyFileSync(path.join(RAIZ, 'infra', 'cloudflare', 'kindle-firma.js'), mjs);
  const W = await import(mjs);

  /* Un repo de mentira: los archivos de verdad, con la pública de una llave de prueba y su huella. */
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 3072, publicExponent: 65537 });
  const pem = privateKey.export({ type: 'pkcs8', format: 'pem' });
  const SHA = 'c'.repeat(40), PLUG = 'kindle/koreader/tablero.koplugin/', EXT = 'kindle/extension/pantalla-spacio/';
  const repo = {};
  for (const f of fs.readdirSync(path.join(RAIZ, PLUG)).filter((f) => !f.startsWith('.'))) repo[PLUG + f] = fs.readFileSync(path.join(RAIZ, PLUG, f));
  for (const f of ['bin/tablero.sh', 'bin/pantalla.sh', 'menu.json']) repo[EXT + f] = fs.readFileSync(path.join(RAIZ, EXT, f));
  repo['README.md'] = Buffer.from('no va');
  repo[PLUG + 'tablero_ota.lua'] = Buffer.from(repo[PLUG + 'tablero_ota.lua'].toString().replace(/(Ota\.PUBLICA = \{\s*n = ")[^"]*(",)/, (m, a, b) => a + E.moduloHex(publicKey) + b));
  const lista = () => Object.keys(repo).filter((k) => k.startsWith(PLUG)).map((k) => k.slice(PLUG.length)).sort().map((f) => ({ ruta: E.PLUG_REL + f, datos: repo[PLUG + f] }))
    .concat(['bin/tablero.sh', 'bin/pantalla.sh', 'menu.json'].map((f) => ({ ruta: E.EXT_REL + f, datos: repo[EXT + f] })));
  const ponerVersion = (v) => { repo[PLUG + 'tablero_version.lua'] = Buffer.from(E.textoVersion(v, E.huella(lista()))); };
  ponerVersion(26);

  let pedidos = [], kv = {}, puestos = [];
  const f = async (url) => {
    pedidos.push(url);
    const r = (st, cuerpo) => ({ ok: st === 200, status: st, json: async () => cuerpo, arrayBuffer: async () => { const b = Buffer.from(cuerpo); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } });
    if (url === 'https://api.github.com/repos/jforce15-coder/Hub-Spacioam/commits/main') return r(200, { sha: SHA });
    if (url === 'https://api.github.com/repos/jforce15-coder/Hub-Spacioam/git/trees/' + SHA + '?recursive=1') return r(200, { truncated: false, tree: Object.keys(repo).map((p) => ({ path: p, type: 'blob' })) });
    const m = /^https:\/\/raw\.githubusercontent\.com\/jforce15-coder\/Hub-Spacioam\/([0-9a-f]{40})\/(.+)$/.exec(url);
    if (m && m[1] === SHA && repo[m[2]]) return r(200, repo[m[2]]);
    return r(404, '');
  };
  const env = { FIRMA: pem, V: 'h1', P: { get: async (k) => (kv[k] ? Buffer.from(kv[k]).toString() : null), put: async (k, v) => { puestos.push(k); kv[k] = Buffer.from(v); } } };

  /* 1 y 2 */
  kv['h1:/kindle/ota/tablero.txt'] = Buffer.from('firma 00\nTABLERO-OTA 1\nproducto tablero-spacio\nversion 25\n');
  let r = await W.publicar(env, f);
  const txt = kv['h1:/kindle/ota/tablero.txt'].toString(), cuerpo = E.cuerpo(26, lista());
  ok(r.ok && r.version === 26 && txt.slice(txt.indexOf('\n') + 1) === cuerpo.texto, '1 · el aviso dice lo mismo, byte por byte, que empacar.js (' + r.archivos + ' archivos)');
  ok(Buffer.compare(kv['h1:/kindle/ota/tablero-26.paq'], cuerpo.paquete) === 0, '1 · el paquete es el mismo de empacar.js');
  ok(crypto.verify('sha256', Buffer.from(cuerpo.texto), { key: publicKey, padding: crypto.constants.RSA_PKCS1_PADDING }, Buffer.from(txt.slice(6, txt.indexOf('\n')), 'hex')), '1 · la firma se verifica con la llave pública (la que lleva el Kindle)');
  ok(pedidos.filter((u) => u.startsWith('https://raw.')).every((u) => u.includes('/' + SHA + '/')) && pedidos[0].endsWith('/commits/main'), '2 · baja todo del commit de main que dio GitHub');
  ok(JSON.stringify(puestos) === JSON.stringify(['h1:/kindle/ota/tablero-26.paq', 'h1:/kindle/ota/tablero.txt']), '2 · sube primero el paquete y después el aviso');
  ok(!txt.includes('README') && !/PRIVATE KEY/.test(txt + kv['h1:/kindle/ota/tablero-26.paq'].toString('latin1')), '2 · solo los archivos del paquete y nunca la llave');

  /* 3 */
  puestos = []; r = await W.publicar(env, f);
  ok(r.ok && r.igual && !puestos.length, '3 · la misma versión ya publicada: no sube nada');
  ponerVersion(27); repo[PLUG + 'main.lua'] = Buffer.concat([repo[PLUG + 'main.lua'], Buffer.from('\n-- cambio a medias\n')]);
  puestos = []; let err = ''; try { await W.publicar(env, f); } catch (e) { err = e.message; }
  ok(/huella/.test(err) && !puestos.length, '3 · con la huella cambiada (main a medias) no firma');
  ponerVersion(27);
  const otra = crypto.generateKeyPairSync('rsa', { modulusLength: 3072, publicExponent: 65537 }).privateKey.export({ type: 'pkcs8', format: 'pem' });
  puestos = []; err = ''; try { await W.publicar(Object.assign({}, env, { FIRMA: otra }), f); } catch (e) { err = e.message; }
  ok(/pareja/.test(err) && !puestos.length, '3 · con una llave que no es la pareja de Ota.PUBLICA no firma');
  r = await W.publicar(env, f);
  ok(r.ok && r.version === 27 && r.antes === 26, '3 · una versión mayor sí sale (26 → 27)');
  const res = await W.default.fetch(new Request('https://k/publicar', { method: 'GET' }), env);
  ok(res.status === 405 && (await W.default.fetch(new Request('https://k/otra'), env)).status === 404, '3 · solo POST /publicar');

  /* 4: el Hub */
  const { armar } = require('./prompts-armados.js');
  const a = armar(DIR), ctx = a._ctx, R = (c) => vm.runInContext(c, ctx);
  let mem = {}, llamadas = [], principal = 27, publicada = 26, respuesta = { ok: true, version: 27 }, ahora = Date.now();
  ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); } }) };
  ctx.pubSoloDueno_ = () => 'duena';
  ctx.paraAlmaGh_ = (m, ruta) => (/tablero_version\.lua\?ref=main$/.test(ruta) ? { code: 200, json: { content: Buffer.from('return { version = ' + principal + ', huella = "x" }').toString('base64') } } : { code: 404 });
  ctx.uf_ = (url, o) => {
    llamadas.push(url);
    if (/tablero\.txt/.test(url)) return { getResponseCode: () => 200, getContentText: () => 'firma 0\nTABLERO-OTA 1\nproducto tablero-spacio\nversion ' + publicada + '\n' };
    return { getResponseCode: () => (respuesta.ok ? 200 : 500), getContentText: () => JSON.stringify(respuesta) };
  };
  ctx.Utilities = { base64Decode: (b) => Array.from(Buffer.from(b, 'base64')), newBlob: (a) => ({ getDataAsString: () => Buffer.from(a).toString() }) };
  ctx.Date = { now: () => ahora };
  const firmas = () => llamadas.filter((u) => /kindle-firma/.test(u)).length;
  let h = R('pubKindleRevisar_()');
  ok(h && h.ok && h.version === 27 && firmas() === 1, '4 · main 27 y publicada 26: le pide la firma una vez');
  h = R('pubKindleRevisar_()');
  ok(h === null && firmas() === 1, '4 · ya publicada: no vuelve a pedir');
  principal = 28; respuesta = { ok: false, error: 'GitHub 403' };
  h = R('pubKindleRevisar_()');
  ok(h && !h.ok && /403/.test(h.error) && firmas() === 2, '4 · si falla, lo dice');
  h = R('pubKindleRevisar_()');
  ok(h === null && firmas() === 2, '4 · y espera antes de volver a pedir');
  ahora += 11 * 60 * 1000; respuesta = { ok: true, version: 28 };
  h = R('pubKindleRevisar_()');
  ok(h && h.ok && firmas() === 3, '4 · a los 10 min vuelve a pedir');
  principal = 29; publicada = 29; h = R('pubKindleRevisar_()');
  ok(h === null && firmas() === 3, '4 · si otro ya la publicó, no pide');

  /* 5 */
  const SOLO = fs.readFileSync(path.join(DIR, 'publicarsolo.js'), 'utf8');
  const fRev = SOLO.slice(SOLO.indexOf('function pubSoloRevisar_('), SOLO.indexOf('function pubSoloAviso_('));
  ok(/pubKindleRevisar_\(\)/.test(fRev) && fRev.indexOf('pubKindleRevisar_()') < fRev.indexOf('if (!cambiaron.length) return'), '5 · pubSoloRevisar_ pide la versión nueva del Kindle antes de salir por «nada que trasladar»');
  fs.rmSync(tmp, { recursive: true, force: true });
  if (fallo) process.exit(1);
  console.log('OK · kindle-firma');
})().catch((e) => { console.log('::error::' + (e && e.stack || e)); process.exit(1); });

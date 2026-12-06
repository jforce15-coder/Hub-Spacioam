/* Publicar páginas (apps-script/publicarkv.js; Juan, 6-dic-2026), con dobles: solo con la llave compartida, sin la llave
   de Cloudflare lo dice, sube solo lo servido que cambió (ni apps-script ni docs ni lo borrado), con su tipo y el prefijo
   del Worker, y la llave de Cloudflare va solo a Cloudflare.
   node .github/publicar-kv.js [carpeta apps-script] */
const path = require('path'), vm = require('vm');
const { armar } = require('./prompts-armados.js');
const a = armar(process.argv[2] || path.join(__dirname, '..', 'apps-script')), ctx = a._ctx, R = (c) => vm.runInContext(c, ctx);
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
let mem = { PARA_ALMA_AVISO_KEY: 'COMPARTIDA' }, gh = [], cf = [];
ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); } }) };
const FILES = [
  { filename: 'alma/inicio.html', status: 'modified', sha: 'b1' }, { filename: 'js/sa-nav.js', status: 'modified', sha: 'b2' },
  { filename: 'apps-script/x.js', status: 'modified', sha: 'b3' }, { filename: 'docs/y.html', status: 'added', sha: 'b4' },
  { filename: 'viejo.html', status: 'removed', sha: 'b5' }, { filename: '.well-known/apple-app-site-association', status: 'modified', sha: 'b6' },
  { filename: 'README.md', status: 'modified', sha: 'b7' }];
ctx.paraAlmaGh_ = (m, ruta) => { gh.push(ruta); if (/\/git\/blobs\//.test(ruta)) return { code: 200, json: { encoding: 'base64', content: 'aG9s\nYQ==' } }; return { code: 200, json: { files: FILES } }; };
ctx.uf_ = (url, o) => { cf.push({ url, o }); return { getResponseCode: () => 200, getContentText: () => '{"success":true}' }; };
const S = 'a'.repeat(40), B = 'b'.repeat(40);
ok(R(`publicarKv_({publicar:'kv',llave:'MAL',sha:'${S}'})`).error === 'llave incorrecta', 'sin la llave compartida no publica');
ok(/Ajustes → Llaves/.test(R(`publicarKv_({llave:'COMPARTIDA',sha:'${S}'})`).error) && !cf.length, 'sin la llave de Cloudflare lo dice y no sube nada');
mem.CLOUDFLARE_KV_TOKEN = 'CF';
const r = R(`publicarKv_({llave:'COMPARTIDA',sha:'${S}',antes:'${B}'})`);
ok(r.ok && r.subidos === 3, 'sube los 3 servidos que cambiaron');
ok(JSON.stringify(r.archivos) === JSON.stringify(['alma/inicio.html', 'js/sa-nav.js', '.well-known/apple-app-site-association']), 'ni apps-script, ni docs, ni lo borrado, ni lo que no se sirve');
ok(gh[0] === '/repos/' + R('PARA_ALMA_REPO_') + '/compare/' + B + '...' + S, 'con varios commits, compara antes...ahora');
const lote = JSON.parse(cf[0].o.payload);
ok(lote[0].key === 'h1:/alma/inicio.html' && lote[0].base64 && lote[0].value === 'aG9sYQ==' && lote[0].metadata.ct === 'text/html; charset=utf-8', 'con el prefijo del Worker, en base64 y su tipo');
ok(lote[2].metadata.ct === 'application/json', 'apple-app-site-association como JSON');
ok(/api\.cloudflare\.com\//.test(cf[0].url) && cf[0].o.headers.Authorization === 'Bearer CF' && !gh.some((g) => /CF/.test(g)), 'la llave de Cloudflare va solo a Cloudflare');
gh = []; R(`publicarKv_({llave:'COMPARTIDA',sha:'${S}',antes:'${'0'.repeat(40)}'})`);
ok(gh[0] === '/repos/' + R('PARA_ALMA_REPO_') + '/commits/' + S, 'rama nueva (antes en ceros): solo ese commit');
ctx.uf_ = () => ({ getResponseCode: () => 403, getContentText: () => '{"success":false}' });
const m = R(`publicarKv_({llave:'COMPARTIDA',sha:'${S}'})`);
ok(!m.ok && m.errores.length === 3, 'si Cloudflare se niega, falla y dice qué no subió');
process.exit(fallo);

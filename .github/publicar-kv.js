/* Publicar páginas (apps-script/publicarkv.js; Juan, 6-dic-2026), con dobles: solo con la llave compartida, sin la llave
   de Cloudflare lo dice, sube solo lo servido que cambió (ni apps-script ni docs ni lo borrado), con su tipo y el prefijo
   del Worker, y la llave de Cloudflare va solo a Cloudflare.
   Sin huecos (11-dic-2026): recuerda el último commit publicado entero y sube desde ese (no desde `antes`), no anota
   nada si algo falló, nunca vuelve atrás, sube listas en tandas, y el workflow reintenta y compara a diario.
   node .github/publicar-kv.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), { spawnSync } = require('child_process');
const { armar } = require('./prompts-armados.js');
const a = armar(process.argv[2] || path.join(__dirname, '..', 'apps-script')), ctx = a._ctx, R = (c) => vm.runInContext(c, ctx);
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
let mem = { PARA_ALMA_AVISO_KEY: 'COMPARTIDA' }, gh = [], cf = [], cache = {};
ctx.CacheService = { getScriptCache: () => ({ get: (k) => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = v; }, remove: (k) => { delete cache[k]; } }) };
ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); } }) };
const FILES = [
  { filename: 'alma/inicio.html', status: 'modified', sha: 'b1' }, { filename: 'js/sa-nav.js', status: 'modified', sha: 'b2' },
  { filename: 'apps-script/x.js', status: 'modified', sha: 'b3' }, { filename: 'docs/y.html', status: 'added', sha: 'b4' },
  { filename: 'viejo.html', status: 'removed', sha: 'b5' }, { filename: '.well-known/apple-app-site-association', status: 'modified', sha: 'b6' },
  { filename: 'README.md', status: 'modified', sha: 'b7' }];
ctx.paraAlmaGh_ = (m, ruta) => { gh.push(ruta); if (/\/git\/blobs\//.test(ruta)) return { code: 200, json: { encoding: 'base64', content: 'aG9s\nYQ==' } }; return { code: 200, json: { status: 'ahead', files: FILES } }; };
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
gh = []; delete mem.PUBLICAR_KV_SHA; R(`publicarKv_({llave:'COMPARTIDA',sha:'${S}',antes:'${'0'.repeat(40)}'})`);
ok(gh[0] === '/repos/' + R('PARA_ALMA_REPO_') + '/commits/' + S, 'rama nueva (antes en ceros): solo ese commit');
ctx.uf_ = () => ({ getResponseCode: () => 403, getContentText: () => '{"success":false}' }); delete mem.PUBLICAR_KV_SHA;
const m = R(`publicarKv_({llave:'COMPARTIDA',sha:'${S}'})`);
ok(!m.ok && m.errores.length === 3, 'si Cloudflare se niega, falla y dice qué no subió');

/* ── Sin huecos (11-dic-2026) ── */
const sha = (c) => c.repeat(40), REPO = R('PARA_ALMA_REPO_'), BUENO = R('PUBLICAR_KV_BUENO_');
const ARBOL = { tree: [{ path: 'alma/inicio.html', type: 'blob', sha: 'n1' }, { path: 'js/sa-nav.js', type: 'blob', sha: 'n2' }, { path: 'js/alma-voz.js', type: 'blob', sha: 'n3' },
  { path: '.clasp.json', type: 'blob', sha: 'n4' }, { path: '.claude/settings.json', type: 'blob', sha: 'n5' }, { path: '.well-known/apple-app-site-association', type: 'blob', sha: 'n6' },
  { path: 'apps-script/x.js', type: 'blob', sha: 'n7' }, { path: 'alma', type: 'tree', sha: 't1' }] };
let estado = {}, cfOk = true;   // estado[base...sha] = status de GitHub
function dobles() {
  gh = []; cf = [];
  ctx.paraAlmaGh_ = (m, ruta) => {
    gh.push(ruta);
    if (/\/git\/blobs\//.test(ruta)) return { code: 200, json: { encoding: 'base64', content: 'aG9sYQ==' } };
    if (/\/git\/trees\//.test(ruta)) return { code: 200, json: ARBOL };
    const c = /\/compare\/(\w+)\.\.\.(\w+)$/.exec(ruta);
    if (c) return { code: 200, json: { status: estado[c[1][0] + c[2][0]] || 'ahead', files: FILES } };
    return { code: 200, json: { files: FILES } };
  };
  ctx.uf_ = (url, o) => { cf.push({ url, o }); return { getResponseCode: () => (cfOk ? 200 : 500), getContentText: () => JSON.stringify({ success: cfOk }) }; };
}
const pub = (o) => R('publicarKv_(' + JSON.stringify(Object.assign({ publicar: 'kv', llave: 'COMPARTIDA' }, o)) + ')');
const subidas = () => cf.reduce((n, x) => n.concat(JSON.parse(x.o.payload).map((k) => k.key)), []);
dobles(); delete mem[BUENO];
let q = pub({ sha: sha('c'), antes: sha('b') });
ok(q.ok && mem[BUENO] === sha('c'), '1 · publicado entero: anota el commit como el último publicado');
dobles(); q = pub({ sha: sha('c'), antes: sha('b') });
ok(q.ok && !cf.length && !gh.length, '2 · el mismo commit otra vez (el reintento tras un tiempo agotado) no sube nada');
dobles(); cfOk = false; q = pub({ sha: sha('d'), antes: sha('c') });
ok(!q.ok && q.errores.length === 3 && mem[BUENO] === sha('c'), '3 · si Cloudflare falla, no anota: el último publicado sigue siendo el anterior');
dobles(); cfOk = true; q = pub({ sha: sha('e'), antes: sha('d') });
ok(q.ok && gh[0] === '/repos/' + REPO + '/compare/' + sha('c') + '...' + sha('e') && q.desde === sha('c') && mem[BUENO] === sha('e'),
  '4 · la corrida siguiente sube desde el último publicado entero (c), no desde su antes (d): lo de la fallida no queda viejo');
dobles(); estado.ea = 'behind'; q = pub({ sha: sha('a'), antes: sha('9') });
ok(q.ok && !cf.length && mem[BUENO] === sha('e'), '5 · un commit más viejo que el publicado no sube nada ni vuelve atrás');
dobles();
const F300 = []; for (let i = 0; i < 300; i++) F300.push({ filename: 'p/' + i + '.html', status: 'modified', sha: 'x' + i });
ctx.paraAlmaGh_ = ((orig) => (m, ruta) => (/\/compare\//.test(ruta) ? (gh.push(ruta), { code: 200, json: { status: 'ahead', files: F300 } }) : orig(m, ruta)))(ctx.paraAlmaGh_);
q = pub({ sha: sha('f') });
ok(q.ok && gh.some((g) => /\/git\/trees\/e+\?/.test(g)) && gh.some((g) => /\/git\/trees\/f+\?/.test(g)) && JSON.stringify(q.archivos) === '[]',
  '6 · con 300 archivos o más (GitHub corta ahí), compara árbol contra árbol');
dobles(); q = pub({ sha: sha('f'), lista: 1 });
ok(q.ok && JSON.stringify(q.archivos) === JSON.stringify(['.well-known/apple-app-site-association', 'alma/inicio.html', 'js/alma-voz.js', 'js/sa-nav.js']),
  '7 · la lista de lo servido sale del árbol, sin ocultos (.clasp.json, .claude/) ni apps-script');
dobles(); q = pub({ sha: sha('f'), archivos: ['js/alma-voz.js', 'apps-script/x.js', 'no/existe.html', 'js/alma-voz.js'] });
ok(q.ok && JSON.stringify(subidas()) === '["h1:/js/alma-voz.js"]' && q.ignorados.length === 2 && mem[BUENO] === sha('f'),
  '8 · una lista sube solo esos archivos tal como están en ese commit, una vez cada uno, y sin marcar no anota');
dobles(); estado.f7 = 'behind'; q = pub({ sha: sha('7'), archivos: [], marcar: true });
ok(q.ok && q.marcado === false && mem[BUENO] === sha('f'), '9 · marcar un commit más viejo que el anotado no lo anota');
dobles(); q = pub({ sha: sha('8'), archivos: ['js/alma-voz.js'], marcar: true });
ok(q.ok && q.marcado === true && mem[BUENO] === sha('8'), '10 · la última tanda (o la comprobación sin diferencias) anota el commit');
dobles(); const plazo = R('PUBLICAR_KV_PLAZO_MS_'); R('PUBLICAR_KV_PLAZO_MS_ = -1');
q = pub({ sha: sha('f'), archivos: ['js/alma-voz.js', 'alma/inicio.html'], marcar: true }); R('PUBLICAR_KV_PLAZO_MS_ = ' + plazo);
ok(!q.ok && q.faltan.length === 2 && !cf.length, '11 · pasado el plazo deja de pedir y devuelve lo que falta (Apps Script corta a los 6 min)');
dobles(); ctx.uf_ = () => { throw new Error('cupo'); }; q = pub({ sha: sha('f'), archivos: ['js/alma-voz.js'] });
ok(!q.ok && q.errores[0] === 'js/alma-voz.js', '12 · si UrlFetch se cae al subir, ese archivo va a errores (no tumba al Hub)');
dobles(); cache.PUBLICAR_KV_EN_CURSO = '1'; q = pub({ sha: sha('1') });
ok(!q.ok && q.ocupado && !cf.length && !gh.length, '13 · con otra subida en curso no sube a la vez: dice ocupado y el workflow espera y reintenta');
delete cache.PUBLICAR_KV_EN_CURSO; dobles(); ctx.uf_ = () => { throw new Error('red'); }; pub({ sha: sha('9'), archivos: ['js/alma-voz.js'] });
ok(!('PUBLICAR_KV_EN_CURSO' in cache) && !/LockService/.test(R('publicarKv_.toString()')), '14 · quita la marca al terminar, aunque algo falle, y no toma el candado del script (lo usan los envíos)');
ok(pub({ estado: 1 }).bueno === sha('8'), '15 · dice cuál es el último publicado entero');

/* El workflow: reintenta, sube en tandas lo que faltó y compara a diario (lo que se sirve contra main, byte a byte). */
const W = fs.readFileSync(path.join(__dirname, 'workflows', 'publicar-paginas.yml'), 'utf8'), PY = fs.readFileSync(path.join(__dirname, 'publicar-paginas.py'), 'utf8');
ok(/schedule:\s*\n\s*- cron:/.test(W) && /comprobar:/.test(W) && /publicar-paginas\.py comprobar/.test(W) && /publicar-paginas\.py publicar/.test(W),
  '16 · el workflow publica en cada empuje y compara lo servido con main cada día y a mano (comprobar)');
ok(!/urlopen/.test(W), '17 · el workflow no llama al Hub a mano: todo pasa por .github/publicar-paginas.py (reintento y tandas)');
ok(/def hub\(cuerpo, intentos=2\)/.test(PY) && /'archivos': tanda, 'marcar'/.test(PY) && /'lista': 1/.test(PY) && /ESPERA_KV/.test(PY),
  '18 · publicar-paginas.py reintenta una vez, manda lo que faltó en tandas, pide la lista y vuelve a mirar tras subir');
const py = spawnSync('python3', ['-c', 'import ast,sys; ast.parse(open(sys.argv[1]).read())', path.join(__dirname, 'publicar-paginas.py')]);
ok(py.status === 0, '19 · publicar-paginas.py es Python válido');
process.exit(fallo);

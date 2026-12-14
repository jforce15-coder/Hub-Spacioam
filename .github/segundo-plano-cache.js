/* Ahorro · Chat operativo (#1701): lo que sigue por detrás usa las herramientas del turno cortado, para que la caché
   de la llamada sirva. Revisa que cortar guarde herr, que vozSeguirPronto use vozSeguirHerr_ y que ésta dé la lista exacta.
   node .github/segundo-plano-cache.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const sacar = (src, n) => { const m = new RegExp('\\nfunction ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + n); return m[0]; };
const AGE = leer('agente.js'), RET = leer('retomar.js');
ok(/var id = vozSeguirGuardar_\(\{[^\n]*msgs: msgs, herr: \(tools \|\| \[\]\)\.map/.test(AGE), 'a · cortar guarda herr: con los nombres de las herramientas del turno (agente.js, opAgenteBucle_)');
const pronto = sacar(RET, 'vozSeguirPronto');
ok(/var tools = vozSeguirHerr_\(o\);/.test(pronto) && !/agHerramientas_\(\)\.filter/.test(pronto), 'b · vozSeguirPronto usa vozSeguirHerr_(o) y no arma su propia lista de herramientas (retomar.js)');
const BUSCA = { type: 'tool_search_tool_bm25_20251119', name: 'tool_search_tool_bm25' };
const web = { type: 'web_search_20250305', name: 'web_search' };
const mk = () => ({ String, Object, Array, JSON, PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) }, CacheService: { getScriptCache: () => ({ get: () => null }) } });
const c = mk(); vm.createContext(c);
Object.assign(c, { AGENTE_APP_: false, AG_SOLO_APP_: ['musica'], AG_NUCLEO_: ['a'], AG_BUSCA_HERR_: BUSCA, agHerramientas_: () => [{ name: 'a' }, { name: 'b' }, { name: 'musica' }, web] });
vm.runInContext(sacar(RET, 'vozSeguirHerr_') + sacar(AGE, 'agHerrDemanda_') + sacar(AGE, 'agTieneBuscaHerr_'), c);
const J = x => JSON.stringify(x);
const r1 = c.vozSeguirHerr_({ herr: ['a', 'b', 'web_search'] });
ok(J(r1) === J([{ name: 'a' }, { name: 'b' }, web]), 'c1 · sin buscador: mismos objetos y orden, sin defer_loading');
const r2 = c.vozSeguirHerr_({ herr: ['a', 'b', 'web_search', BUSCA.name] });
ok(r2[1].defer_loading === true && !r2[0].defer_loading && !r2[2].defer_loading && r2[3].name === BUSCA.name, 'c2 · con buscador: b a demanda, a y web_search no, buscador al final');
ok(J(c.vozSeguirHerr_({})) === J([{ name: 'a' }, { name: 'b' }, web]), 'c3 · pedido viejo (sin herr): la lista de antes, sin las solo-app');
ok(J(c.vozSeguirHerr_({ herr: ['a', 'ya_no_existe'] })) === J([{ name: 'a' }, { name: 'b' }, web]), 'c4 · herramienta que ya no existe: la lista de antes');
process.exit(fallo);

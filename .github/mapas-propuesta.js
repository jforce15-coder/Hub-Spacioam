/* Prueba de las propuestas de mapas (apps-script/mapas.js: mapasPropuestas_, mapasSembrar_; alma/mapas.json «propuesta»).
   Juan, 7-dic-2026: el borrador de mejoras de Alma (lo que adaptamos de Chase AI) tiene que aparecer en Alma, en
   Pendientes › Mapas › Con borrador, sin que él haga nada.
   1. Una propuesta del repo aparece como borrador y queda guardada en la carpeta privada.
   2. Se siembra una sola vez: si Juan la descarta, no vuelve; una propuesta NUEVA (otro id) sí.
   3. Si Juan ya tiene un borrador de ese mapa, no se pisa.
   4. Si mapas.json no se puede leer, nada se rompe (y se reintenta en 5 min, no en 1 h).
   5. Si alma/mapas.json trae propuestas, cada una es válida: id, base igual a la versión del mapa, ajustes y su mapa.
      Sin ninguna publicada (10-dic-2026: la de «alma-conversacion» ya se aplicó), 1-4 se prueban con una de prueba en memoria.
   node .github/mapas-propuesta.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const JSONMAPAS = JSON.parse(fs.readFileSync(path.join(DIR, '..', 'alma', 'mapas.json'), 'utf8'));
const PUBLICADAS = JSONMAPAS.mapas.filter(m => m.propuesta);
if (!PUBLICADAS.length) {   // sin propuestas publicadas: una de prueba sobre el primer mapa, para que 1-4 prueben lo mismo
  const m0 = JSONMAPAS.mapas[0];
  m0.propuesta = { id: 'prueba-propuesta', titulo: 'Prueba', baseVersion: m0.version, cuando: '2026-12-10T12:00:00Z',
    ajustes: [{ texto: 'un ajuste de prueba' }], mapa: { id: m0.id, nodos: m0.nodos, flechas: m0.flechas || [] } };
}
let archivos = {}, props = {}, cache = {}, ttl = {}, red = 200, cuerpo = JSON.stringify(JSONMAPAS), pedidos = 0;
const archivo = (n) => ({ getName: () => n, isTrashed: () => !!archivos[n].basura, getBlob: () => ({ getDataAsString: () => archivos[n].txt }),
  setTrashed: (b) => { archivos[n].basura = b; }, setContent: (t) => { archivos[n] = { txt: t }; } });
const carpeta = { getFiles() { const l = Object.keys(archivos).map(archivo); let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; },
  getFilesByName(n) { const l = archivos[n] && !archivos[n].basura ? [archivo(n)] : []; let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; },
  createFile(n, t) { archivos[n] = { txt: t }; return archivo(n); }, getId: () => 'C' };
const ctx = { console, JSON, Math, String, Number, Object, Array, RegExp, Date, CFG: { HUB_URL: 'https://hub.prueba' },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'MAPAS_CARPETA' ? 'C' : props[k] || null), setProperty: (k, v) => { props[k] = v; } }) },
  DriveApp: { getFolderById: () => carpeta, createFolder: () => carpeta },
  CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v, s) => { cache[k] = v; ttl[k] = s; } }) },
  uf_: (u) => { pedidos++; if (red === 'error') throw new Error('sin red'); return { getResponseCode: () => red, getContentText: () => cuerpo }; } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(DIR, 'mapas.js'), 'utf8'), ctx);
const conProp = JSONMAPAS.mapas.filter(m => m.propuesta), ID = conProp[0] && conProp[0].id;

// 5 · lo publicado
ok(conProp.length >= 1, '5 · hay una propuesta para probar (' + conProp.map(m => m.id).join(', ') + (PUBLICADAS.length ? '' : ', de prueba') + ')');
PUBLICADAS.forEach(m => {
  const p = m.propuesta;
  ok(p.id && p.baseVersion === m.version && Array.isArray(p.ajustes) && p.ajustes.length && p.mapa && Array.isArray(p.mapa.nodos) && p.mapa.nodos.length,
    '5 · «' + m.id + '»: id, base = versión del mapa (' + m.version + '), ' + (p.ajustes || []).length + ' ajustes y su mapa con ' + ((p.mapa || {}).nodos || []).length + ' pasos');
});

// 1 · aparece
let r = ctx.mapasBorradores_();
ok(r.ok && r.borradores[ID] && r.borradores[ID].estado === 'borrador' && r.borradores[ID].propuesta === conProp[0].propuesta.id, '1 · la propuesta aparece como borrador de «' + ID + '»');
ok(archivos['borrador-' + ID + '.json'] && !archivos['borrador-' + ID + '.json'].basura, '1 · quedó en la carpeta privada');
ok(ttl.mapas_propuestas === 3600, '1 · mapas.json en caché 1 h');

// 2 · una vez
ctx.mapasGuardar_({ id: ID, borrador: null });   // Juan la descarta
r = ctx.mapasBorradores_();
ok(!r.borradores[ID], '2 · descartada, no vuelve');
const otro = JSON.parse(cuerpo); otro.mapas.find(m => m.id === ID).propuesta.id = 'otra-propuesta'; cuerpo = JSON.stringify(otro); cache = {};
r = ctx.mapasBorradores_();
ok(r.borradores[ID] && r.borradores[ID].propuesta === 'otra-propuesta', '2 · una propuesta nueva sí aparece');

// 3 · no pisa
const mio = { mapa: { id: ID, nodos: [] }, ajustes: [{ texto: 'lo mío' }], estado: 'borrador', cuando: '2026-12-07T10:00:00Z' };
ctx.mapasGuardar_({ id: ID, borrador: mio }); delete props['MAPAS_SEMBRADO_' + ID];
const tercera = JSON.parse(cuerpo); tercera.mapas.find(m => m.id === ID).propuesta.id = 'tercera'; cuerpo = JSON.stringify(tercera); cache = {};
r = ctx.mapasBorradores_();
ok(r.borradores[ID].ajustes[0].texto === 'lo mío' && !props['MAPAS_SEMBRADO_' + ID], '3 · el borrador de Juan no se pisa (la propuesta espera)');

// 4 · sin red
archivos = {}; props = {}; cache = {}; ttl = {}; red = 'error';
r = ctx.mapasBorradores_();
ok(r.ok && !Object.keys(r.borradores).length && ttl.mapas_propuestas === 300, '4 · sin red: sin propuestas, nada se rompe, reintenta en 5 min');
red = 500; cache = {}; r = ctx.mapasBorradores_();
ok(r.ok && ttl.mapas_propuestas === 300, '4 · un 500: igual');
process.exit(fallo);

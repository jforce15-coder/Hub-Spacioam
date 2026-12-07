/* Un prototipo por tema y la limpieza de Pruebas (Juan, 7-dic-2026: «debemos de actualizar el prototipo original para que
   no estemos teniendo 2, 3 o 4 versiones de un mismo tema… y que hagamos una limpieza para que tengamos únicamente lo
   relevante»; apps-script/pruebavisual.js y pruebahistorial.js), con Drive y propiedades de mentira. Revisa que:
   1. el tema de un prototipo es su nombre sin versiones ni letras de opciones («Roca v9 · A B C» = «Roca v8»);
   2. prueba_visual_subir con el mismo tema actualiza ESE archivo (mismo id y enlace, contenido nuevo, sube arriba);
      con reemplaza:<id> o proyecto:<id con banco> también; un id que no está en la carpeta no se reemplaza;
   3. con un tema parecido se niega, dice cuáles y cómo seguir (reemplaza o nueva:true); con nueva:true sí crea otro;
   4. pruebas_archivar saca de Pruebas sin borrar; si la prueba cambia después vuelve sola; volver:true la regresa;
   5. cuando un proyecto cambia de banco, el viejo se archiva (regUpsert_) y el robot tiene pruebas_archivar.
   node .github/prototipo-uno-solo.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const { armar } = require('./prompts-armados.js');
const a = armar(DIR), ctx = a._ctx, R = c => vm.runInContext(c, ctx);

let reloj = 1000, nId = 0; const mem = {}, cache = {}, archivos = {};
function archivo(fid) { const f = archivos[fid]; return { getId: () => fid, getName: () => f.n, setName: n => { f.n = n; }, setContent: h => { f.html = h; f.mod = ++reloj; },
  setDescription: d => { f.desc = d; }, getDescription: () => f.desc || '', getDateCreated: () => f.creado, getLastUpdated: () => f.mod,
  getBlob: () => ({ getDataAsString: () => f.html }), getParents: () => { let d = false; return { hasNext: () => !d, next: () => { d = true; return { getId: () => f.padre }; } }; } }; }
function carpeta(id) { return { getId: () => id,
  createFile: (n, html) => { const fid = 'archivo' + (++nId) + 'abcdefgh'; reloj++; archivos[fid] = { n, html, padre: id, creado: reloj, mod: reloj }; return archivo(fid); },
  getFiles: () => { const l = Object.keys(archivos).filter(k => archivos[k].padre === id); let i = 0; return { hasNext: () => i < l.length, next: () => archivo(l[i++]) }; } }; }
mem.PV_CARPETA = 'carpetaPV1234';
Object.assign(ctx, {
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); } }) },
  CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
  DriveApp: { getFolderById: id => { if (id !== 'carpetaPV1234') throw new Error('no'); return carpeta(id); }, createFolder: () => carpeta('carpetaPV1234'),
    getFileById: id => { if (!archivos[id]) throw new Error('no existe'); return archivo(id); } },
  MimeType: { HTML: 'text/html' }, Utilities: Object.assign({}, ctx.Utilities || {}, { formatDate: () => '2026-12-07-1300' })
});
const FILAS = []; ctx.microFilasTodas_ = () => FILAS;
const html = n => '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><main data-una-pantalla><div>' + n + '</div></main>';
const T = n => R('pvTema_')(n).join(' ');

/* 1 */
ok(T('Roca v9 · A B C') === T('Roca v8') && T('Roca v8') === 'roca', '1 · «Roca v9 · A B C» y «Roca v8» son el mismo tema');
ok(T('Tablero-ipad-v9') === T('Tablero para iPad (v8)'), '1 · «Tablero-ipad-v9» y «Tablero para iPad (v8)» son el mismo tema');
ok(T('Kindle la roca y el apoyo de lectura a b c d') === T('Kindle la roca y el apoyo de lectura a b c'), '1 · las letras de opciones no cambian el tema');
ok(T('Roca grande en la llamada') !== T('Roca v9'), '1 · «Roca grande en la llamada» es otro tema');

/* 2 */
const r1 = R('pvSubirRobot_')({ nombre: 'Tablero para iPad v8', html: html('v8') });
const r2 = R('pvSubirRobot_')({ nombre: 'Tablero para iPad v9 · A B', html: html('v9') });
ok(r1.ok && !r1.actualizada && r2.ok && r2.actualizada && r2.id === r1.id && archivos[r1.id].html === html('v9') && Object.keys(archivos).length === 1,
  '2 · el mismo tema actualiza ese archivo: mismo id y enlace, contenido nuevo, sin otro archivo');
ok(/reemplaza/.test(r1.uso) && r1.uso.indexOf(r1.id) >= 0, '2 · al subir dice cómo cambiarlo después (reemplaza con su id)');
const lista = R('phPvLista_')(true);
ok(lista.length === 1 && lista[0].ts === archivos[r1.id].mod, '2 · el actualizado sube arriba (su hora es la del cambio)');
/* 3 */
const r5 = R('pvSubirRobot_')({ nombre: 'Tablero oficial iPad 12 horas', html: html('of') });
ok(!r5.ok && r5.parecidas && r5.parecidas[0].id === r1.id && /reemplaza/.test(r5.error) && /nueva/.test(r5.error), '3 · un tema parecido se niega, dice cuál y cómo seguir');
const r6 = R('pvSubirRobot_')({ nombre: 'Tablero oficial iPad 12 horas', html: html('of'), nueva: true });
ok(r6.ok && r6.id !== r1.id && Object.keys(archivos).length === 2, '3 · con nueva:true sí crea otro');
const r7 = R('pvSubirRobot_')({ nombre: 'Subtítulos en la orilla', html: html('s') });
ok(r7.ok && !r7.actualizada, '3 · un tema distinto se crea sin preguntar');

const r3 = R('pvSubirRobot_')({ nombre: 'Otro nombre cualquiera', html: html('v10'), reemplaza: r1.id });
ok(r3.ok && r3.id === r1.id && archivos[r1.id].html === html('v10'), '2 · reemplaza:<id> actualiza ese archivo aunque el nombre cambie');
ok(!R('pvSubirRobot_')({ nombre: 'x', html: html('x'), reemplaza: 'idQueNoExiste123' }).ok, '2 · un id que no está en la carpeta no se reemplaza');
FILAS.push({ id: 'pjproy1', guion: { banco: r1.id, pasos: [] } });
const r4 = R('pvSubirRobot_')({ nombre: 'Nombre nuevo del banco', html: html('p'), proyecto: 'pjproy1' });
ok(r4.ok && r4.id === r1.id && archivos[r1.id].html === html('p'), '2 · proyecto:<id> actualiza el banco que ya tiene ese proyecto');

/* 4 */
FILAS.length = 0; ctx.phDeJuan_ = () => true;
ctx.phDeProyecto_ = m => ({ id: 'pr:' + m.id, titulo: m.nombre, tipo: 'funciona', estado: 'por probar', ts: m.actualizado });
FILAS.push({ id: 'pjviejo', nombre: 'Correcciones de bots', actualizado: 500 });
const ids = () => R('pruebaHistorial_')({ email: 'x' }).map(x => x.id);
ok(ids().indexOf('pr:pjviejo') >= 0 && ids().indexOf('pv:' + r7.id) >= 0, '4 · antes de archivar, salen las dos');
const ar = R('pruebasArchivar_')(['pr:pjviejo', 'pv:' + r7.id]);
ok(ar.ok && ids().indexOf('pr:pjviejo') < 0 && ids().indexOf('pv:' + r7.id) < 0 && archivos[r7.id], '4 · archivadas salen de Pruebas y el archivo no se borra');
reloj = Date.now() + 1000; R('pvSubirRobot_')({ nombre: 'x', html: html('s2'), reemplaza: r7.id });
ok(ids().indexOf('pv:' + r7.id) >= 0, '4 · si el prototipo cambia después, vuelve solo');
R('pruebasArchivar_')(['pr:pjviejo'], true);
ok(ids().indexOf('pr:pjviejo') >= 0, '4 · volver:true la regresa');
ok(!R('pruebasArchivar_')(['cualquiera']).ok, '4 · solo ids de pruebas_lista (pr: o pv:)');

/* 5 */
const reg = fs.readFileSync(path.join(DIR, 'registro.js'), 'utf8'), cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
ok(/bancoViejo[\s\S]{0,400}pruebasArchivar_\(\['pv:' \+ bancoViejo\]\)/.test(reg), '5 · cuando un proyecto cambia de banco, el viejo se archiva (regUpsert_)');
ok(/case 'pruebas_archivar': return json_\(pruebasArchivar_\(body\.ids, body\.volver === true\)\)/.test(cod), '5 · el robot tiene pruebas_archivar');
process.exit(fallo);

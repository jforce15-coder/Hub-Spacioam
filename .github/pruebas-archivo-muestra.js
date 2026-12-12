/* Archivo de pruebas y Muestra (Juan, 7-dic-2026: «7 días» y «Puede ser un video corto o una foto según sea el caso o bien
   no colocar nada si no es necesario»; apps-script/pruebahistorial.js, pruebaguiada.js, pruebavisual.js, js/sa-nav.js,
   js/sa-prueba.js), con hojas, Drive y caché de mentira. Revisa que:
   1. el número 7 vive en UN solo lugar (PH_AUTO_DIAS_, con su comentario) y la pantalla lo recibe del Hub (archivo_dias);
   2. una prueba «Ya en la app» que funcionó o se cerró pasa sola al Archivo a los 7 días de resuelta (antes no); una que
      sigue por probar, o un prototipo, no; lo archivado a mano también va al Archivo; sacada con volver, no vuelve sola;
   3. pruebasHistorial trae el Archivo aparte (archivo, archivo_n, archivo_dias) y la lista sin lo archivado; el robot
      (pruebas_lista) sigue sin lo archivado; sa-nav pinta el Archivo al final, plegado, y abre lo de ahí;
   4. el robot proyecto_upsert acepta guion.muestra { tipo: foto | video, id | url } y se niega con un mensaje claro a un
      tipo raro, a una muestra sin nada que mostrar, a una url sin https, a un id que no está en la carpeta, a un archivo
      de otro tipo y a una muestra en un prototipo (con banco);
   5. prueba_visual_subir con muestra la guarda privada en la carpeta (no sale como prototipo) y pruebaVisual la devuelve;
      la fila dice «Con foto» o «Con video» y abrir la prueba trae la muestra;
   6. sa-prueba la pone arriba de los pasos: foto como imagen, video silenciado, en línea, con controles y sin autoplay;
      sin muestra no pinta nada (ni hueco).
   node .github/pruebas-archivo-muestra.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const { armar } = require('./prompts-armados.js');
const a = armar(DIR), ctx = a._ctx, R = c => vm.runInContext(c, ctx);
const DIA = 864e5;

function hojaFalsa(cab) {
  const rows = [cab.slice()];
  return { rows, getLastRow: () => rows.length, getLastColumn: () => Math.max(...rows.map(r => r.length)),
    getRange: (r, c, nr, nc) => { nr = nr || 1; nc = nc || 1; return {
      getValues: () => { const o = []; for (let i = 0; i < nr; i++) { const row = rows[r - 1 + i] || []; o.push(Array.from({ length: nc }, (_, j) => row[c - 1 + j] === undefined ? '' : row[c - 1 + j])); } return o; },
      setValues: v => v.forEach((vr, i) => { rows[r - 1 + i] = rows[r - 1 + i] || []; vr.forEach((x, j) => { rows[r - 1 + i][c - 1 + j] = x; }); }),
      setValue: x => { rows[r - 1] = rows[r - 1] || []; rows[r - 1][c - 1] = x; } }; },
    appendRow: v => rows.push(v.slice()) };
}
const HOJAS = {}, hoja = (n, cab) => HOJAS[n] || (HOJAS[n] = hojaFalsa(cab));
const JUAN = { email: 'juan@x', nombre: 'Juan Prueba', principal: true, tels: [] };
const mem = {}, cache = {};
/* Drive de mentira: la carpeta de pruebas visuales con una foto y un video ya subidos, y un archivo fuera de ella */
const FOTO = 'fotoMuestra12345', VIDEO = 'videoMuestra12345', AJENO = 'archivoAjeno12345';
const archivos = { [FOTO]: { n: 'muestra-foto.jpg', mime: 'image/jpeg', datos: 'Zm90bw==', dentro: true }, [VIDEO]: { n: 'muestra-video.mp4', mime: 'video/mp4', datos: 'dmlkZW8=', dentro: true },
  [AJENO]: { n: 'otro.jpg', mime: 'image/jpeg', datos: 'eA==', dentro: false } };
let nId = 0;
const archivo = id => { const f = archivos[id]; return { getId: () => id, getName: () => f.n, getMimeType: () => f.mime, setDescription: t => { f.desc = t; }, getBlob: () => ({ getBytes: () => Buffer.from(f.datos, 'base64'), getDataAsString: () => '' }) }; };
Object.assign(ctx, {
  hojaCrear_: (n, cab) => hoja(n, cab), ssAlma_: () => ({ getSheetByName: n => HOJAS[n] || null }),
  candadoTomar_: () => () => {}, retQuitarRef_: () => {}, temaCerrar_: () => {},
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; }, getProperties: () => Object.assign({}, mem), getKeys: () => Object.keys(mem) }) },
  CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; }, putAll: m => { Object.keys(m).forEach(k => { cache[k] = String(m[k]); }); }, getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; } }) },
  Utilities: { formatDate: d => new Date(d).toISOString(), getUuid: () => 'u', DigestAlgorithm: { MD5: 'md5' },
    computeDigest: (alg, s) => Array.from(require('crypto').createHash('md5').update(String(s)).digest()), base64EncodeWebSafe: b => Buffer.from(b).toString('base64url'),
    base64Encode: b => Buffer.from(b).toString('base64'), base64Decode: s => Array.from(Buffer.from(s, 'base64')), newBlob: (bytes, mime, n) => ({ bytes, mime, n }) },
  adminsOp_: () => [JUAN], esAdminPrincipal_: x => !!(x && x.principal), agPrincipal_: () => JUAN, retClave_: () => 'ret_xxxxjuanclave',
  paraClaudePrincipalSes_: ses => (ses && ses.email === 'juan@x' ? JUAN : null), vozWebAdmin_: ses => (ses && ses.email === 'juan@x' ? JUAN : null),
  pcRespuesta_: (acc, adm, v, armarFn) => armarFn(), pcDesarrollo_: () => ({ ok: true, lista: [] }), vigTarjetas_: () => [], vigFiltrar_: (t, l) => l,
  phPvLista_: () => [], pruebaBancoLetras_: () => [],
  pvArchivo_: id => (archivos[id] && archivos[id].dentro ? archivo(id) : null), pvEnCarpeta_: f => !!(archivos[f.getId()] && archivos[f.getId()].dentro),
  pvCarpeta_: () => ({ createFile: blob => { const id = 'subida' + (++nId) + 'abcdefgh'; archivos[id] = { n: blob.n, mime: blob.mime, datos: Buffer.from(blob.bytes).toString('base64'), dentro: true }; return archivo(id); } }),
  DriveApp: { getFileById: id => { if (!archivos[id]) throw new Error('no existe'); return archivo(id); } }
});
const U = b => { ctx.B_ = b; return R('regUpsert_(B_)'); };
const SES = { email: 'juan@x' };
const HIST = b => { ctx.S_ = SES; ctx.HB_ = b || {}; return R('pruebaHistorialApi_(S_, HB_)'); };
const pasos = [{ haces: 'Abre Pruebas', deberia: 'Se ve la lista', donde: 'app' }, { haces: 'Toca una prueba', deberia: 'Se abre', donde: 'app' }];
const tocar = (id, fn) => { ctx.ID_ = id; ctx.FN_ = fn; R('var M_ = microFilasTodas_().filter(function (m) { return m.id === ID_; })[0]; FN_(M_); microGuardar_(M_);'); };
const esperar = ms => { const t = Date.now() + ms; while (Date.now() < t) { /* el reloj avanza */ } };

const PH = fs.readFileSync(path.join(DIR, 'pruebahistorial.js'), 'utf8'), NAV = fs.readFileSync(path.join(RAIZ, 'js/sa-nav.js'), 'utf8'), PRU = fs.readFileSync(path.join(RAIZ, 'js/sa-prueba.js'), 'utf8');
function fuente(src, nombre) {
  const i = src.indexOf('function ' + nombre + '('); if (i < 0 || src.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;
  let j = src.indexOf('{', i), n = 0, k = j; for (; k < src.length; k++) { if (src[k] === '{') n++; else if (src[k] === '}' && --n === 0) break; }
  return src.slice(i, k + 1);
}

/* 1 · el 7, en un solo lugar */
const todoJs = fs.readdirSync(DIR).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n') + NAV + PRU;
ok((todoJs.match(/PH_AUTO_DIAS_\s*=/g) || []).length === 1 && /var PH_AUTO_DIAS_ = 7;\s*\/\/ Juan, 7-dic-2026: 7 días/.test(PH), '1 · PH_AUTO_DIAS_ = 7 una sola vez, con «Juan, 7-dic-2026: 7 días»');
ok(R('PH_AUTO_DIAS_') === 7 && !/\b7\s*\*\s*(864e5|86400000|24\b)/.test(PH), '1 · ningún otro 7 días escrito a mano en pruebahistorial.js');
const fArch = fuente(NAV, 'phArchivo');
ok(!!fArch && /H\.archivo_dias/.test(fArch) && !/\b7\b/.test(fArch), '1 · la pantalla dice los días con lo que manda el Hub (archivo_dias), sin un 7 propio');

/* 2 · la regla, pura */
const AH = Date.now(), de = (x, arch) => { ctx.X_ = x; ctx.AR_ = arch || {}; ctx.AH_ = AH; return R('phArchivoDe_(X_, AR_, AH_)'); };
ok(de({ id: 'pr:a', tipo: 'app', ts: AH - 8 * DIA, resuelta: AH - 8 * DIA }) === 'auto', '2 · «Ya en la app» resuelta hace 8 días → Archivo');
ok(de({ id: 'pr:a', tipo: 'app', ts: AH - 7 * DIA, resuelta: AH - 7 * DIA }) === 'auto', '2 · justo a los 7 días → Archivo');
ok(de({ id: 'pr:a', tipo: 'app', ts: AH - 6 * DIA, resuelta: AH - 6 * DIA }) === '', '2 · resuelta hace 6 días → sigue a la vista');
ok(de({ id: 'pr:a', tipo: 'app', ts: AH - 40 * DIA }) === '', '2 · por probar (sin resolver), aunque sea vieja → sigue a la vista');
ok(de({ id: 'pr:a', tipo: 'funciona', ts: AH - 8 * DIA, resuelta: AH - 8 * DIA }) === 'auto', '2 · Probar que funciona (ya hecha) resuelta hace 8 días → Archivo, igual que Ya en la app');
ok(de({ id: 'pr:a', tipo: 'elegir', ts: AH - 40 * DIA, resuelta: AH - 40 * DIA }) === '' && de({ id: 'pv:a', tipo: 'ver', ts: AH - 40 * DIA }) === '', '2 · un prototipo no se archiva solo');
ok(de({ id: 'pr:a', tipo: 'funciona', ts: AH - DIA }, { 'pr:a': AH }) === 'mano', '2 · archivada a mano → Archivo');
ok(de({ id: 'pr:a', tipo: 'funciona', ts: AH }, { 'pr:a': AH - DIA }) === '', '2 · archivada a mano pero cambió después → vuelve sola');
ok(de({ id: 'pr:a', tipo: 'app', ts: AH - 8 * DIA, resuelta: AH - 8 * DIA }, { 'pr:a': -(AH - DIA) }) === '', '2 · sacada del Archivo (volver) → no vuelve sola');

/* 2 · con el registro de mentira */
const rApp = U({ nombre: 'Lista de pruebas más rápida', esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'por probar', guion: { en_app: true, pasos } });
const rNueva = U({ nombre: 'Botón de compartir', esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'por probar', guion: { en_app: true, pasos } });
const rProto = U({ nombre: 'Colores del tablero', esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'por probar', guion: { banco: 'bancoDePrueba123', pasos, opciones: [{ grupo: 'tono', titulo: 'Tono', opciones: ['A · Cálido', 'B · Frío'] }] } });
ok(rApp.ok && rNueva.ok && rProto.ok, '2 · tres pruebas: dos «Ya en la app» y un prototipo (' + [rApp.error, rNueva.error, rProto.error].filter(Boolean).join(' / ') + ')');
esperar(3);
tocar(rApp.id, m => { m.prueba = { estado: 'funciono', ts: Date.now() - 8 * DIA }; });
tocar(rNueva.id, m => { m.prueba = { estado: 'funciono', ts: Date.now() - 2 * DIA }; });
tocar(rProto.id, m => { m.prueba = { estado: 'funciono', ts: Date.now() - 30 * DIA }; });
let H = HIST();
const enLista = id => H.lista.some(x => x.id === 'pr:' + id), enArch = id => (H.archivo || []).some(x => x.id === 'pr:' + id);
ok(H.ok && !enLista(rApp.id) && enArch(rApp.id) && H.archivo.find(x => x.id === 'pr:' + rApp.id).archivada === 'auto', '2 · la «Ya en la app» que funcionó hace 8 días está en el Archivo, no en la lista');
ok(enLista(rNueva.id) && !enArch(rNueva.id), '2 · la que funcionó hace 2 días sigue en la lista');
ok(enLista(rProto.id) && !enArch(rProto.id), '2 · el prototipo (Elegir diseño) que se resolvió hace 30 días sigue (no está ya hecho)');
esperar(3);
tocar(rApp.id, m => { m.prueba = null; });   // volvió a quedar por probar (un arreglo nuevo)
H = HIST();
ok(enLista(rApp.id) && !enArch(rApp.id), '2 · si vuelve a quedar por probar, sale sola del Archivo');
esperar(3);
tocar(rApp.id, m => { m.prueba = { estado: 'funciono', ts: Date.now() - 8 * DIA }; });
ctx.IDS_ = ['pr:' + rProto.id]; R('pruebasArchivar_(IDS_)');
H = HIST();
ok(enArch(rProto.id) && H.archivo.find(x => x.id === 'pr:' + rProto.id).archivada === 'mano' && !enLista(rProto.id), '2 · lo archivado a mano (pruebas_archivar) va al Archivo');
ctx.IDS_ = ['pr:' + rApp.id]; R('pruebasArchivar_(IDS_, true)');
H = HIST();
ok(enLista(rApp.id) && !enArch(rApp.id), '2 · sacada con volver: vuelve a la lista y el Archivo automático la respeta');

/* 3 · la API, el robot y la pantalla */
ok(H.archivo_dias === 7 && H.archivo_n === H.archivo.length && Array.isArray(H.archivo), '3 · pruebasHistorial trae archivo, archivo_n y archivo_dias');
const P = HIST({ primeros: 10 });
ok(P.ok && Array.isArray(P.archivo) && P.archivo_n === H.archivo_n && P.archivo_dias === 7 && !P.lista.some(x => x.archivada), '3 · con primeros también trae el Archivo aparte, y la lista sin lo archivado');
const RB = R('pruebasListaRobot_()');
ok(RB.ok && !RB.pruebas.some(x => x.id === 'pr:' + rProto.id), '3 · el robot pruebas_lista sigue sin lo archivado');
const fPv = fuente(NAV, 'pvPruebas');
ok(!!fPv && /O\.grupos\.filter[\s\S]*phValidar\(grid, H,[\s\S]*phArchivo\(grid, H\);\s*l\.appendChild\(grid\)/.test(fPv), '3 · sa-nav pinta lo ya hecho (plegado) y el Archivo al final de la lista');
ok(!!fArch && /pvEl\("details"/.test(fArch) && /"Archivo"/.test(fArch) && /if \(PV\.phAb\.archivo\) dt\.open = true/.test(fArch) && /phFila\(x\)/.test(fArch) && /phTodo\(\)/.test(fArch), '3 · el Archivo va plegado (details), con sus filas que se abren y el resto al abrirlo');
ok(/concat\(\(AL\.prHist && AL\.prHist\.archivo\) \|\| \[\]\)/.test(fuente(NAV, 'phIrA') || ''), '3 · ?prueba=<id> también encuentra lo del Archivo');
ok(!/Pendientes/.test(fArch), '3 · el Archivo no dice «Pendientes» (el lugar es el Centro de mando)');

/* 4 · la Muestra en el robot proyecto_upsert */
const conMuestra = mu => U({ nombre: 'Prueba con muestra ' + (++nId), esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'por probar', guion: Object.assign({ en_app: true, pasos }, mu === undefined ? {} : { muestra: mu }) });
const mFoto = conMuestra({ tipo: 'foto', id: FOTO }), mVideo = conMuestra({ tipo: 'video', id: VIDEO }), mNada = conMuestra(undefined);
ok(mFoto.ok && mVideo.ok && mNada.ok, '4 · acepta foto, video y nada (' + [mFoto.error, mVideo.error, mNada.error].filter(Boolean).join(' / ') + ')');
const guion = id => { ctx.ID_ = id; return R('microFilasTodas_().filter(function (m) { return m.id === ID_; })[0].guion'); };
ok(JSON.stringify(guion(mFoto.id).muestra) === JSON.stringify({ tipo: 'foto', id: FOTO }) && JSON.stringify(guion(mVideo.id).muestra) === JSON.stringify({ tipo: 'video', id: VIDEO }) && !('muestra' in guion(mNada.id)), '4 · guarda guion.muestra tal cual; sin muestra, nada');
const mUrl = conMuestra({ tipo: 'foto', url: 'https://hub.spacioam.com/img/ejemplo.png' });
ok(mUrl.ok && guion(mUrl.id).muestra.url === 'https://hub.spacioam.com/img/ejemplo.png', '4 · acepta una url https');
const mDrive = conMuestra({ tipo: 'foto', url: 'https://drive.google.com/file/d/' + FOTO + '/view' });
ok(mDrive.ok && guion(mDrive.id).muestra.id === FOTO && !guion(mDrive.id).muestra.url, '4 · un enlace de Drive se guarda como su id (el archivo es privado: lo lee el Hub)');
const niega = (mu, re, que) => { const r = conMuestra(mu); ok(!r.ok && re.test(r.error || ''), '4 · se niega: ' + que + ' («' + String(r.error || '').slice(0, 90) + '…»)'); };
niega({ tipo: 'gif', id: FOTO }, /«foto» o «video»/, 'un tipo que no es foto ni video');
niega({ tipo: 'foto' }, /no trae qué mostrar/, 'una muestra sin id ni url');
niega({ tipo: 'video', url: 'http://ejemplo.com/v.mp4' }, /https/, 'una url sin https');
niega({ tipo: 'foto', id: AJENO }, /No encuentro esa muestra en la carpeta/, 'un id que no está en la carpeta de pruebas');
niega({ tipo: 'foto', id: VIDEO }, /es un video, no una foto/, 'un video puesto como foto');
niega('foto', /guion\.muestra va como/, 'una muestra que no es un objeto');
const rBanco = U({ nombre: 'Prototipo con muestra', esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'por probar', guion: { banco: 'bancoDePrueba123', pasos, muestra: { tipo: 'foto', id: FOTO } } });
ok(!rBanco.ok && /es para una prueba ya en la app/.test(rBanco.error || ''), '4 · se niega: una muestra en un prototipo (con banco)');

/* 5 · subir y leer la muestra; la fila y el detalle */
const sub = R('pvSubirRobot_')({ nombre: 'Lista de pruebas', muestra: 'video', mime: 'video/mp4', base64: Buffer.from('un video corto').toString('base64') });
ok(sub.ok && archivos[sub.id] && archivos[sub.id].mime === 'video/mp4' && /\.mp4$/.test(archivos[sub.id].n) && /"muestra"/.test(sub.uso), '5 · prueba_visual_subir con muestra la guarda en la carpeta y dice cómo ponerla en el guion');
ok(!/\.html$/.test(archivos[sub.id].n) && /if \(!\/\\\.html\$\/i\.test\(n\)\) continue;/.test(PH), '5 · no sale en Pruebas como prototipo (la lista solo lee .html)');
ok(!R('pvSubirRobot_')({ nombre: 'x', muestra: 'foto', mime: 'video/mp4', base64: 'eA==' }).ok && !R('pvSubirRobot_')({ nombre: 'x', muestra: 'foto', mime: 'image/png', base64: '' }).ok, '5 · se niega a un mime que no es del tipo y a un archivo vacío');
ok(!R('pvSubirRobot_')({ nombre: 'x', muestra: 'video', mime: 'video/mp4', base64: 'A'.repeat(8100000) }).ok, '5 · se niega a un video de más de 6 MB');
const lee = R('pvLeer_')(FOTO);
ok(lee.ok && lee.muestra && lee.muestra.tipo === 'foto' && lee.muestra.mime === 'image/jpeg' && lee.muestra.datos === 'Zm90bw==' && !('html' in lee), '5 · pruebaVisual devuelve la muestra (tipo, mime y datos), no una página');
H = HIST();
const fila = id => H.lista.find(x => x.id === 'pr:' + id) || {};
ok(fila(mFoto.id).muestra === 'foto' && fila(mVideo.id).muestra === 'video' && !('muestra' in fila(mNada.id)), '5 · la fila sabe si lleva foto, video o nada');
ctx.A_ = JUAN; ctx.B_ = { id: 'pr:' + mFoto.id };
const det = R('pruebaDetalle_(A_, B_)');
ok(det.ok && det.prueba.muestra && det.prueba.muestra.id === FOTO, '5 · abrir la prueba trae su muestra');
ctx.B_ = { id: 'pr:' + mNada.id };
ok(R('pruebaDetalle_(A_, B_)').prueba.muestra === null, '5 · sin muestra, abrir trae null');
ok(/muestra: \(ng && ng\.muestra\) \|\| g\.muestra \|\| null/.test(fs.readFileSync(path.join(DIR, 'pruebaguiada.js'), 'utf8')), '5 · empezar la prueba guiada también trae la muestra');
const fFila = fuente(NAV, 'phFila');
ok(!!fFila && /"Con video" : "Con foto"/.test(fFila), '5 · la fila de Pruebas dice «Con foto» o «Con video»');

/* 6 · la pantalla de la prueba en la app */
let esperaVideo = Promise.resolve();
const fMu = fuente(PRU, 'muestraEl'), fApp = fuente(PRU, 'pintarApp');
ok(!!fMu && !!fApp, '6 · una sola muestraEl y una sola pintarApp en sa-prueba.js');
if (fMu) {
  const mk = tag => { const e = { tag, attrs: {}, children: [], classList: { add() {}, remove() {} }, setAttribute(k, v) { this.attrs[k] = v; }, appendChild(c) { this.children.push(c); return c; }, remove() { this.quitado = true; } }; return e; };
  const dd = { createElement: mk };
  const api = { visual: id => Promise.resolve({ ok: true, muestra: { tipo: 'video', mime: 'video/mp4', datos: Buffer.from('v').toString('base64') } }) };
  const S = { vivo: true }, A = { appv: mk('div') };
  const URLf = { createObjectURL: () => 'blob:local' }, Blobf = function () {};
  const muestraEl = new Function('d', 'el', 'api', 'S', 'A', 'URL', 'Blob', 'atob', fMu + '; return muestraEl;')(dd, (t, c) => { const e = mk(t); e.className = c; return e; }, api, S, A, URLf, Blobf, s => Buffer.from(s, 'base64').toString('binary'));
  ok(muestraEl(null) === null && muestraEl(undefined) === null && muestraEl({ tipo: 'gif', id: 'x' }) === null && muestraEl({ tipo: 'foto' }) === null, '6 · sin muestra (o una rara) no pinta nada: ni hueco');
  const ff = muestraEl({ tipo: 'foto', url: 'https://hub.spacioam.com/a.png' });
  ok(ff && ff.tag === 'figure' && ff.children[0].tag === 'img' && ff.children[0].src === 'https://hub.spacioam.com/a.png' && !!ff.children[0].alt, '6 · foto: una imagen con su texto alternativo');
  const fv = muestraEl({ tipo: 'video', id: VIDEO }), v = fv && fv.children[0];
  esperaVideo = new Promise(res => setTimeout(res, 20)).then(() => ok(v && v.tag === 'video' && v.muted === true && 'playsinline' in v.attrs && 'muted' in v.attrs && v.controls === true && v.preload === 'metadata' && !v.autoplay && !('autoplay' in v.attrs) && /^blob:local/.test(v.src || ''),
    '6 · video: silenciado, en línea, con controles, sin autoplay y desde un blob local'));
}
ok(!!fApp && /S\.muEl === undefined\) S\.muEl = muestraEl\(S\.prueba\.muestra\)/.test(fApp) && fApp.indexOf('v.appendChild(S.muEl)') > 0 && fApp.indexOf('v.appendChild(S.muEl)') < fApp.indexOf('var ol = el("ol")'), '6 · pintarApp la arma una vez y la pone arriba de los pasos');
ok(!/autoplay/.test(PRU.slice(PRU.indexOf('function muestraEl('), PRU.indexOf('function pintarApp('))), '6 · nada de autoplay en la muestra');
ok(/URL\.revokeObjectURL\(S\.muUrl\)/.test(PRU), '6 · al cerrar se suelta el blob (memoria del iPhone)');

/* el glosario */
const GLO = fs.readFileSync(path.join(RAIZ, 'docs/GLOSARIO.md'), 'utf8');
ok(/\| \*\*Muestra\*\* \|/.test(GLO) && /\| \*\*Prueba archivada\*\* \|[^\n]*7 días/.test(GLO) && /\| \*\*Archivo de pruebas\*\* \|/.test(GLO), '· el glosario tiene Muestra, Archivo de pruebas y la Prueba archivada con sus 7 días');

esperaVideo.then(() => { console.log(fallo ? 'Archivo y Muestra: FALLA' : 'Archivo y Muestra: OK'); process.exit(fallo); });

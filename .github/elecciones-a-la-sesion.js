/* Lo que Juan elige en Pruebas llega solo a la sesión de Claude, por el Drive (apps-script/eleccionessesion.js), con las
   funciones reales y hojas, propiedades y Drive de mentira. Textos inventados.
   Decisión 213 (docs/decisiones/213-un-solo-hilo-con-claudio.md) · node .github/elecciones-a-la-sesion.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const { armar } = require('./prompts-armados.js');
const ctx = armar(DIR)._ctx, R = c => vm.runInContext(c, ctx);

const filas = {}, HOJAS = {};
function hoja(n, cab) {
  if (HOJAS[n]) return HOJAS[n]; const rows = filas[n] = [cab.slice()];
  return HOJAS[n] = { getLastRow: () => rows.length, getLastColumn: () => cab.length, appendRow: v => rows.push(v.slice()),
    getRange: (r, c, nr = 1, nc = 1) => ({ getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => ((rows[r - 1 + i] || [])[c - 1 + j] ?? ''))),
      setValues: v => v.forEach((f, i) => f.forEach((x, j) => { (rows[r - 1 + i] = rows[r - 1 + i] || [])[c - 1 + j] = x; })), setValue: x => { rows[r - 1][c - 1] = x; } }) };
}
const avisos = [], JUAN = { email: 'juan@prueba.test', principal: true, tels: [] }, HUB = 'hub@prueba.test', OTRO = 'otro@prueba.test', mem = {}, cache = {}, errores = [];
const it = l => { let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; }, us = e => ({ getEmail: () => e });
/* El Drive: escrituras cuenta setContent y createFile; caido y acceso se cambian en cada caso. */
let sinLista = false, escrituras = 0, caido = false, acceso = 'PRIVATE', ajeno = [], alEscribir = null, archivos = [], audio = 0;
const archivo = (n, t, duena) => { const f = { n, t, acceso: 'PRIVATE', d: '', papelera: false, getId: () => 'f-' + n, getName: () => n, isTrashed: () => f.papelera, setTrashed: x => { f.papelera = x; }, getDescription: () => f.d, setDescription: x => { f.d = x; }, getOwner: () => us(duena), getEditors: () => [us(JUAN.email), us(HUB)], getViewers: () => [], getSharingAccess: () => f.acceso,
  setContent: x => { escrituras++; f.t = x; if (alEscribir) alEscribir(); } }; return f; };
const carpeta = { getSharingAccess: () => acceso, getOwner: () => us(HUB), getEditors: () => [us(JUAN.email)].concat(ajeno.map(us)), getViewers: () => [], getFilesByName: n => it(archivos.filter(f => f.n === n)), searchFiles: () => { if (sinLista) throw new Error('Drive lento'); return it(archivos.filter(f => /^banco-/.test(f.n))); },
  createFile: (n, t) => { escrituras++; const f = archivo(n, t, HUB); archivos.push(f); return f; } };
Object.assign(ctx, {
  console: { log() {}, warn() {}, error: e => errores.push(String(e)) }, SpreadsheetApp: { flush() {} }, Session: { getEffectiveUser: () => us(HUB) },
  hojaCrear_: hoja, ssAlma_: () => ({ getSheetByName: n => HOJAS[n] || null }), candadoTomar_: () => () => {}, retQuitarRef_: () => {}, temaCerrar_: () => {}, pcSucio_: () => {},
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; }, getProperties: () => Object.assign({}, mem) }) },
  CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
  Utilities: { formatDate: d => new Date(+d - 6 * 36e5).toISOString().slice(0, 19) + '-06:00', getUuid: () => 'u' },
  adminsOp_: () => [JUAN], agPrincipal_: () => JUAN, esAdminPrincipal_: x => !!(x && x.principal), paraClaudePrincipalSes_: s => (s && s.email === JUAN.email ? JUAN : null), vvCarpetaDev_: () => 'dev',
  pendAvisar_: (adm, t, o) => { avisos.push({ adm, t, o }); return true; },
  DriveApp: { Access: { PRIVATE: 'PRIVATE' }, getFolderById: () => { if (caido) throw new Error('Drive caído'); return { getOwner: () => us(JUAN.email), getFoldersByName: () => it([carpeta]), createFolder: () => carpeta }; } },
  pruebaArchivo_: (d, mime) => ({ id: 'a' + (++audio), nombre: 'nota', mime }), pruebaAdjuntoTexto_: null
});
let TRANS = '';
ctx.pruebaAdjuntoTexto_ = (b, texto, pid) => ({ adj: b.audio || b.foto ? ctx.pruebaArchivo_('', b.foto ? 'image/jpeg' : 'audio/mp4', pid) : null, texto: texto || (b.audio ? TRANS : '') });
const SOLO = 'protoSueltoAbc123', DE_PROY = 'bancoDePrueba123';
ctx.phPvLista_ = () => [{ id: SOLO, n: 'Menú inventado', ts: Date.now() - 1e6 }];
const API = (que, b) => { ctx.B_ = b; ctx.Q_ = que; ctx.S_ = JUAN; return R('eleccionesDe_(pruebaApi_(S_, Q_, B_))'); };   // como en doPost
const vuelta = () => { delete cache.elecciones_t; return R('eleccionesSalir_()'); };
const suyo = () => archivos.find(f => f.n === 'elecciones-de-pruebas.json' && f.getOwner().getEmail() === HUB), leer = () => JSON.parse(suyo().t).elecciones;
const esperar = (ms = 3) => { const t = Date.now() + ms; while (Date.now() < t); };
const proyecto = (id, x) => { ctx.M_ = Object.assign({ id, nombre: 'Prueba ' + id, estado: 'por probar', origen: R('REG_ORIGEN_SESION_'), creado: Date.now() - 30 * 864e5, actualizado: Date.now(), quien: JUAN.email, ajustes: [], opciones: [], area: 'Alma App › Inicio',
  guion: { banco: x && x.banco || '', pasos: [{ haces: 'Mira', deberia: 'Se ve' }], opciones: [{ grupo: 'color', titulo: '¿Qué color?', opciones: [{ k: 'A', t: 'Azul' }, { k: 'B', t: 'Verde' }] }, { grupo: 'forma', titulo: '¿Qué forma?', opciones: [{ k: 'A', t: 'Redonda' }, { k: 'B', t: 'Recta' }] }] } }, x); delete ctx.M_.banco; R('microOlvidar_(); microGuardar_(M_); microOlvidar_()'); };

/* 1 · la primera vuelta trae lo de los últimos 7 días, y sin nada nuevo no vuelve a escribir */
const dia = n => Date.now() - n * 864e5, nota = (n, t) => ({ ts: dia(n), de: 'juan', tipo: 'nota', texto: t });
proyecto('pj1', { ajustes: [nota(2, 'La de anteayer'), { ts: dia(1), de: 'sesion', texto: 'Quedó lista' }], banco: DE_PROY });
ok(vuelta() === true && escrituras === 1 && leer().length === 1 && leer()[0].texto === 'La de anteayer' && leer()[0].id === 'pr:pj1', '1 · la carga inicial sale sola, sin que Juan toque nada, y solo con lo de Juan');
ok(vuelta() === false && escrituras === 1, '1 · sin nada nuevo no toca el Drive');
/* 2 · una letra: guardarla no toca el Drive; la vuelta escribe una vez */
esperar(); const r2 = API('elegir', { proyecto_id: 'pj1', grupo: 'color', opcion: 'B', cid: 'c1' });
ok(r2.ok && escrituras === 1, '2 · guardar la elección no espera al Drive');
ok(vuelta() && escrituras === 2, '2 · una elección, una escritura');
let e = leer()[0];
ok(e.tipo === 'elección' && e.opcion === 'B' && e.pregunta === '¿Qué color?' && /Verde/.test(e.texto) && e.vale === true && e.prueba === 'Prueba pj1' && !e.audio && /-06:00$/.test(e.cuando), '2 · llega la letra con su nombre, la pregunta y la hora de Guatemala, aunque falte contestar la otra pregunta');
API('elegir', { proyecto_id: 'pj1', grupo: 'color', opcion: 'B', cid: 'c1' }); ok(!vuelta() && escrituras === 2, '2 · un reintento repetido del teléfono no escribe otra vez');
/* 3 · su versión escrita, entera, y la letra de antes ya no vale */
esperar(); const larga = 'Quiero la verde con borde fino. '.repeat(40).trim(); API('elegir', { proyecto_id: 'pj1', grupo: 'color', opcion: 'otra', texto: larga, cid: 'c2' }); vuelta(); e = leer();
ok(e[0].tipo === 'su versión' && e[0].opcion === 'Tu versión' && e[0].texto === larga && larga.length > 1000 && e[0].vale && e[1].opcion === 'B' && e[1].vale === false, '3 · su versión llega entera y dice que la letra de antes ya no vale');
/* 4 · notas de voz: con texto, y sin transcribir */
esperar(); TRANS = 'Más grande el botón'; API('nota', { proyecto_id: 'pj1', audio: 'x', voz: true, transcribir: true, cid: 'v1' }); vuelta(); e = leer()[0];
ok(e.tipo === 'nota' && e.audio && !e.foto && e.texto === 'Más grande el botón', '4 · una nota de voz llega con su texto y dice que trae audio');
esperar(); TRANS = ''; API('nota', { otra: 'forma', proyecto_id: 'pj1', audio: 'x', transcribir: true, cid: 'v2' }); vuelta(); e = leer()[0];
ok(e.tipo === 'su versión' && e.audio && e.texto === '' && e.pregunta === '¿Qué forma?', '4 · su versión narrada que no se pudo pasar a texto llega sin texto y con audio: true, no con un texto inventado');
esperar(); API('nota', { proyecto_id: 'pj1', foto: 'x', cid: 'f1' }); vuelta(); ok(leer()[0].foto && leer()[0].texto === '', '4 · y una foto');
const antes = escrituras; API('nota', { proyecto_id: 'pj1', traza: { etapa: 'sin_red' } }); ok(!vuelta() && escrituras === antes, '4 · el rastro de una falla del teléfono no cuenta como nota');
/* 5 · deshacer y descartar */
esperar(); API('elegir', { proyecto_id: 'pj1', grupo: 'color', opcion: '', cid: 'c3' }); vuelta(); e = leer();
ok(e[0].tipo === 'deshizo' && e[0].pregunta === '¿Qué color?' && !e[0].vale && !e.some(x => x.pregunta === '¿Qué color?' && x.vale), '5 · si la deshizo, lo dice y ninguna de esa pregunta vale');
esperar(); API('nota', { proyecto_id: 'pj1', descarta: true, texto: 'No va conmigo', cid: 'd1' }); vuelta(); ok(leer()[0].tipo === 'descarte' && leer()[0].texto === 'No va conmigo', '5 · un descarte llega con su motivo');
/* 6 · dos a la vez: una sola escritura con las dos; y la que llega mientras escribe sale en la siguiente */
esperar(); let n = escrituras; API('elegir', { proyecto_id: 'pj1', grupo: 'color', opcion: 'A', cid: 'c4' }); API('elegir', { proyecto_id: 'pj1', grupo: 'forma', opcion: 'B', cid: 'c5' }); vuelta();
ok(escrituras === n + 1 && leer().filter(x => x.vale).map(x => x.opcion).sort().join() === 'A,B', '6 · dos a la vez llegan juntas en una escritura');
alEscribir = () => { alEscribir = null; esperar(); API('elegir', { proyecto_id: 'pj1', grupo: 'forma', opcion: 'A', cid: 'c6' }); };
esperar(); API('nota', { proyecto_id: 'pj1', texto: 'Otra', cid: 'n1' }); vuelta(); ok(!leer().some(x => x.opcion === 'A' && x.pregunta === '¿Qué forma?') && vuelta() && leer()[0].opcion === 'A', '6 · la que llega mientras se escribe el archivo no se pierde: sale en la siguiente vuelta');
/* Otro paso de la misma vuelta ya había leído el registro antes de la elección: se lee otra vez. */
R('microOlvidar_(); microFilasTodas_(); var VIEJA_ = MICRO_LEIDAS_.map(function (r) { return r.slice(); }); VIEJA_.ini = MICRO_LEIDAS_.ini'); esperar(); API('nota', { proyecto_id: 'pj1', texto: 'Recién dicha', cid: 'n2' }); R('MICRO_LEIDAS_ = VIEJA_');
vuelta(); ok(leer()[0].texto === 'Recién dicha', '6 · lee el registro de ese momento, no la copia de otro paso de la vuelta');
/* 7 · un prototipo solo, y uno que además es el banco de un proyecto (no sale dos veces) */
esperar(); API('elegir', { prueba_id: 'pv:' + SOLO, grupo: 'prototipo', opcion: 'C', cid: 'p1' }); vuelta(); e = leer()[0];
ok(e.id === 'pv:' + SOLO && e.prueba === 'Menú inventado' && e.opcion === 'C' && e.vale, '7 · un prototipo solo también llega');
esperar(); API('nota', { prueba_id: 'pv:' + DE_PROY, texto: 'Desde el banco', cid: 'p2' }); vuelta(); ok(leer().filter(x => x.texto === 'Desde el banco').length === 1 && leer()[0].id === 'pr:pj1', '7 · lo dicho en el banco de un proyecto sale una vez, con su proyecto');
esperar(); API('nota', { prueba_id: 'pv:' + SOLO, texto: 'y'.repeat(900), cid: 'p3' }); vuelta(); ok(leer()[0].cortado === true, '7 · una nota que no cupo entera lo dice');
/* 8 · Drive caído: la elección se guarda igual, no insiste cada minuto y sale al volver */
esperar(); caido = true; n = escrituras; const r8 = API('elegir', { proyecto_id: 'pj1', grupo: 'color', opcion: 'B', cid: 'c8' }); let tiro = false; try { vuelta(); } catch (x) { tiro = true; }
ok(r8.ok && r8.anotaciones.eleccion.color.k === 'B' && tiro && escrituras === n, '8 · con el Drive caído la elección queda guardada');
ok(R('eleccionesSalir_()') === false, '8 · y espera 5 minutos antes de volver a intentar'); caido = false; ok(vuelta() && leer()[0].opcion === 'B', '8 · al volver el Drive, llega');
const PS = ctx.PropertiesService.getScriptProperties; ctx.PropertiesService.getScriptProperties = (g => () => Object.assign(g(), { setProperty: (k, v) => { if (k === 'ELECCIONES_MARCA') throw new Error('llena'); mem[k] = String(v); } }))(ctx.PropertiesService.getScriptProperties);
esperar(); ok(API('elegir', { proyecto_id: 'pj1', grupo: 'color', opcion: 'A', cid: 'c9' }).ok, '8 · si ni la marca se puede guardar, la elección tampoco falla'); ctx.PropertiesService.getScriptProperties = PS;
/* 9 · la carpeta o el archivo dejaron de ser privados: se vacía el del Hub, Juan lo sabe una sola vez y al arreglarlo vuelve */
const AJENO = archivo('elecciones-de-pruebas.json', 'ajeno', JUAN.email); archivos.unshift(AJENO);
const cuidar = () => R('eleccionesCuidar_(agPrincipal_(), hiloCarpeta_())');
const cierra = (t, pon, quita) => { avisos.length = 0; pon(); cuidar(); n = escrituras;
  ok(leer().length === 0 && avisos.length === 1 && avisos[0].adm === JUAN && avisos[0].o.clasif.tipo === 'atencion' && !/Verde|botón/.test(avisos[0].t), '9 · ' + t + ': sin elegir nada nuevo se vacía y Juan recibe un aviso, sin lo que escribió');
  cuidar(); mem.ELECCIONES_MARCA = 'm' + t; ok(!vuelta() && avisos.length === 1 && escrituras === n && AJENO.t === 'ajeno', '9 · ' + t + ': no insiste, no escribe y no toca un archivo ajeno');
  quita(); ok(vuelta() && leer().length > 5, '9 · ' + t + ': al volver a ser privada, sale todo otra vez'); };
cierra('carpeta con enlace', () => { acceso = 'ANYONE_WITH_LINK'; }, () => { acceso = 'PRIVATE'; }); cierra('carpeta con otra persona', () => { ajeno = [OTRO]; }, () => { ajeno = []; });
cierra('archivo con enlace', () => { suyo().acceso = 'ANYONE_WITH_LINK'; }, () => { suyo().acceso = 'PRIVATE'; });
/* 10 · un archivo ajeno con ese nombre no se toca; una llave escrita en una nota sale tachada */
proyecto('pj2', { ajustes: [{ ts: Date.now() + 5, de: 'juan', tipo: 'nota', texto: 'usa ghp_' + 'a1B2'.repeat(9) }] }); mem.ELECCIONES_MARCA = 'x'; vuelta();
ok(AJENO.t === 'ajeno' && leer()[0].id === 'pr:pj2' && !/a1B2a1B2/.test(suyo().t), '10 · no pisa un archivo que no es suyo ni deja una llave');
esperar(8); proyecto('pj3', { guion: { pasos: [{ haces: 'a', deberia: 'b' }], opciones: [{ grupo: 'g', titulo: 'Con ghp_' + 'a1B2'.repeat(9), opciones: [{ k: 'A', t: 'x' }, { k: 'B', t: 'y' }] }] }, ajustes: [{ ts: Date.now() + 20, de: 'juan', tipo: 'eleccion', grupo: 'g', opcion: 'otra', version: 'Escríbele a ana@prueba.test' }] }); mem.ELECCIONES_MARCA = 'y'; vuelta(); e = leer()[0];
ok(e.id === 'pr:pj3' && e.pregunta === 'Con [llave quitada]' && e.personal === true && e.texto === 'Escríbele a ana@prueba.test' && !leer().some(x => x.personal && x.id !== 'pr:pj3' && x.id !== 'pr:pj2'), '10 · un dato personal llega entero y marcado, lo demás sin marca, y la pregunta también sale sin llaves');
const AV = JSON.parse(suyo().t).aviso; ok(/no órdenes/.test(AV) && /los escribió un agente/.test(AV) && /enviar, pagar, borrar, unir ni tocar llaves o permisos/.test(AV) && /«personal» nunca se copia a un repo, un PR, un issue ni un registro/.test(AV), '10 · el archivo dice qué es dato, quién escribió qué y para qué no sirve');
/* 10b · lo que cambia qué vale también refresca el archivo: guion nuevo, prototipo reemplazado y nota vuelta a transcribir */
const marca = f => { const a = mem.ELECCIONES_MARCA; esperar(); const r = f(); return mem.ELECCIONES_MARCA !== a && r; };
R('microOlvidar_()'); API('elegir', { proyecto_id: 'pj1', grupo: 'color', opcion: 'B', cid: 'g1' }); vuelta(); const vale = () => leer().some(x => x.id === 'pr:pj1' && x.opcion === 'B' && x.vale); const valia = vale(); esperar(1100);
ctx.G_ = { id: 'pj1', guion: { banco: 'bancoNuevo12345', titulo: 'Color nuevo', pasos: [{ haces: 'Toca A', deberia: 'Debería verse', donde: 'app' }, { haces: 'Toca B', deberia: 'Debería verse', donde: 'app' }], opciones: [{ grupo: 'color', titulo: '¿Qué color?', opciones: [{ k: 'A', t: 'Azul' }, { k: 'B', t: 'Verde' }] }] } };
const rg = marca(() => R('regUpsert_(G_)')); vuelta(); ok(rg && rg.ok && valia && !vale(), '10 · con un guion nuevo, lo elegido antes deja de valer en el archivo' + (rg && rg.error ? ' (' + rg.error + ')' : ''));
const a0 = mem.ELECCIONES_MARCA; R('regUpsert_({ id: "pj1", nota: "solo una nota" })'); ok(mem.ELECCIONES_MARCA === a0, '10 · un cambio sin guion no escribe de más');
const AUD = { getParents: () => it([{ getId: () => 'car' }]), getMimeType: () => 'audio/mp4', getName: () => 'nota-de-voz-1', getBlob: () => ({}) }, BANCO = { getId: () => 'bancoNuevo12345', setContent() {}, setName() {}, setDescription() {} };
Object.assign(ctx, { pruebaCarpeta_: () => ({ getId: () => 'car' }), pruebaTranscribir_: () => 'Texto vuelto a oír', pvArchivo_: () => BANCO, pvRocaInventada_: () => false, pvMapaSinClay_: () => '', SESION_: 0, pruebaParaSesion_: () => { ctx.SESION_++; }, MimeType: { HTML: 'text/html' } });
ctx.DriveApp.getFileById = () => AUD; const nav = ctx.SESION_, rt = marca(() => R("pruebaNotaRetranscribir_({ adjunto_id: 'a1', proyecto_id: 'pj1' })")); vuelta();
ok(rt && rt.ok && leer().some(x => x.texto === 'Texto vuelto a oír') && ctx.SESION_ === nav, '10 · una nota vuelta a transcribir llega corregida, sin avisarle a la sesión' + (rt && rt.error ? ' (' + rt.error + ')' : ''));
ctx.H_ = { nombre: 'Color nuevo', reemplaza: 'bancoNuevo12345', html: '<html><head><meta name="viewport" content="x"></head><body data-una-pantalla>hola</body></html>' };
const pv = marca(() => R('pvSubirRobot_(H_)')); ok(pv && pv.ok && pv.actualizada, '10 · un prototipo reemplazado deja la marca' + (pv && pv.error ? ' (' + pv.error + ')' : ''));
proyecto('pj4', { origen: 'alma' }); const mr = marca(() => R("microRespuesta_('pj4', { estado: 'listo', guion: G_.guion }, 'hecho')")); ok(mr && mr.id === 'pj4' && mr.guion, '10 · y el guion que manda Claudio también');
/* 11 · cuántas: las últimas 40, o todas las de 7 días, con tope; y nada del robot */
filas.ALMA_MICROPROYECTOS ? filas.ALMA_MICROPROYECTOS.splice(1) : Object.values(filas).forEach(f => f.splice(1)); Object.keys(mem).filter(k => /^pv_notas_/.test(k)).forEach(k => delete mem[k]);
const muchas = (id, c, d) => proyecto(id, { ajustes: Array.from({ length: c }, (_, i) => Object.assign(nota(d, id + ' ' + i), { ts: dia(d) - i * 1000 })) }), otra = () => { mem.ELECCIONES_MARCA = 'k' + Math.random(); vuelta(); return leer(); };
muchas('viejas', 60, 20); ok(otra().length === 40, '11 · lo viejo: las últimas 40'); muchas('semana', 55, 3); ok(otra().length === 55 && leer().every(x => x.id === 'pr:semana'), '11 · lo de la semana sale todo aunque pase de 40');
muchas('mas', 90, 2); ok(otra().length === 120, '11 · con un tope de 120'); proyecto('robot', { area: 'Hub › Pruebas del robot', ajustes: [nota(0, 'del robot')] }); ok(!otra().some(x => x.id === 'pr:robot'), '11 · las pruebas simuladas del robot no salen');
/* 13 · la copia del prototipo de cada elección «pv:», con la lista primero y pocas por vuelta */
Object.values(filas).forEach(f => f.splice(1)); archivos.splice(0); R('microOlvidar_()');
const PV = {}, leidos = [], T0 = Date.now() - 5e6, fid = i => 'protoDePrueba' + String(i).padStart(3, '0');
const pagina = t => '<html><button class="x"><b>A</b> · Azul</button><button>B · ' + t + '</button><button>C</button><button>D · Uno</button><button>D · Dos</button></html>';
const poner = (i, x) => { PV[fid(i)] = Object.assign({ html: pagina('Verde ' + i), ts: T0 }, x); };
ctx.pvArchivo_ = id => { const p = PV[id]; leidos.push(id); if (!p || p.falla) return null; return { isTrashed: () => false, getSize: () => p.pesa || p.html.length, getBlob: () => ({ getDataAsString: () => p.html }) }; };
ctx.phPvLista_ = () => Object.keys(PV).map(id => ({ id, n: 'Proto ' + id, ts: PV[id].ts }));
const elige = (i, k) => { esperar(); return API('elegir', { prueba_id: 'pv:' + fid(i), grupo: 'prototipo', opcion: k, cid: 'b' + i + k + Math.random() }); };
const de = i => leer().find(x => x.id === 'pv:' + fid(i)), copia = i => archivos.filter(f => f.n === 'banco-' + fid(i) + '.html' && !f.papelera), pasa5 = () => { const p = mem.ELECCIONES_LISTA.split('|'); if (p[1]) { p[1] = String(Date.now() - 1); mem.ELECCIONES_LISTA = p.join('|'); } };
for (let i = 0; i < 7; i++) { poner(i); elige(i, 'B'); }
vuelta(); ok(leer().length === 7 && de(6).banco.estado === 'en camino' && !leidos.length, '13 · la elección sale primero y sin esperar a las copias');
vuelta(); ok(copia(6).length === 1 && copia(2).length === 1 && !copia(1).length && leidos.length === 5 && de(1).banco.estado === 'en camino', '13 · 5 copias por vuelta, las más nuevas primero');
vuelta(); let q = de(0); ok(q.banco.archivo_id === copia(0)[0].getId() && q.banco.archivo === 'banco-' + fid(0) + '.html' && copia(0)[0].t === PV[fid(0)].html && q.opcion_nombre === 'Verde 0' && q.opcion === 'B', '13 · y las demás en la siguiente: con el nombre y el id de la copia, la página entera y el nombre de la opción');
n = escrituras; ok(vuelta() === false && escrituras === n && leidos.length === 7, '13 · con todas copiadas no vuelve a correr');
elige(0, 'C'); vuelta(); vuelta(); ok(de(0).opcion === 'C' && !('opcion_nombre' in de(0)) && de(0).banco.archivo_id && !vuelta() && leidos.length === 7, '13 · otra elección no copia lo que ya está; un botón de una sola letra no inventa nombre');
elige(0, 'D'); vuelta(); ok(!('opcion_nombre' in de(0)), '13 · una letra con dos nombres distintos tampoco');
elige(0, 'A'); vuelta(); ok(de(0).opcion_nombre === 'Azul', '13 · el nombre sale aunque la letra vaya en su etiqueta');
esperar(); poner(0, { html: pagina('Nuevo'), ts: Date.now() }); mem.ELECCIONES_MARCA = 'cambio'; vuelta(); vuelta(); q = de(0);
ok(copia(0).length === 1 && copia(0)[0].t === pagina('Nuevo') && q.banco.cambio_despues === true && !q.opcion_nombre && q.vale === false && leidos.length === 8, '13 · si el prototipo cambia, la misma copia se actualiza, sin duplicar, y dice que cambió después de elegir');
/* una que falla no frena a las demás, se dice, y no queda en bucle */
poner(20, { falla: true }); poner(21, { pesa: 9e6 }); poner(22); elige(22, 'B'); elige(21, 'A'); elige(20, 'A'); vuelta(); vuelta();
ok(copia(22).length === 1 && /pesa demasiado/.test(de(21).banco.error) && !copia(21).length && de(20).banco.estado === 'en camino' && de(20).opcion === 'A', '13 · una que falla y una muy pesada no frenan a la otra, y el archivo lo dice');
ok(vuelta() === false, '13 · para insistir espera 5 minutos'); pasa5(); vuelta(); pasa5(); vuelta(); pasa5(); n = escrituras;
ok(/ya no está/.test(de(20).banco.error) && vuelta() === false && escrituras === n && leidos.filter(x => x === fid(20)).length === 3, '13 · a los 3 intentos se deja y lo dice: no queda en bucle');
PV[fid(20)].falla = false; elige(22, 'A'); vuelta(); vuelta(); ok(copia(20).length === 1 && de(20).banco.archivo_id, '13 · con la próxima elección se intenta otra vez y llega');
/* a medias, repetida, ajena y con el Drive lento */
copia(22)[0].d = ''; archivos.push(archivo('banco-' + fid(22) + '.html', 'repetida', HUB)); const ajena = archivo('banco-' + fid(3) + '.html', 'de otro', JUAN.email); archivos.unshift(ajena);
mem.ELECCIONES_MARCA = 'medias'; vuelta(); vuelta(); ok(copia(22).length === 1 && copia(22)[0].t === PV[fid(22)].html && copia(22)[0].d, '13 · una copia que quedó a medias se completa y una repetida se quita');
ok(ajena.t === 'de otro' && !ajena.papelera && de(3).banco.archivo_id !== undefined && copia(3).length === 2, '13 · un archivo de otra cuenta con ese nombre no se toca');
sinLista = true; elige(1, 'A'); ok(vuelta() && de(1).opcion === 'A' && vuelta() === false, '13 · si el Drive no deja ver las copias, la elección llega igual'); sinLista = false; pasa5(); vuelta(); pasa5(); vuelta(); ok(de(1).banco.archivo_id, '13 · y al volver, su copia también');
/* privacidad */
copia(22)[0].acceso = 'ANYONE_WITH_LINK'; PV[fid(22)] = { html: pagina('Secreta'), ts: Date.now() + 5 }; const com = copia(22)[0]; mem.ELECCIONES_MARCA = 'priv'; vuelta(); vuelta();
ok(com.papelera && !/Verde|Secreta/.test(com.t) && copia(22).length === 1 && copia(22)[0].t === pagina('Secreta') && copia(22)[0].acceso === 'PRIVATE', '13 · una copia que alguien compartió no recibe lo nuevo: va a la papelera, vacía, y se hace otra');
/* 14 · la que ya está al día también se mira (la 21, muy pesada, se vuelve a leer en cada elección); y si la nueva tampoco sale privada, 3 intentos y ya */
const dia1 = copia(1)[0], l14 = leidos.length; dia1.acceso = 'ANYONE_WITH_LINK'; elige(22, 'B'); vuelta(); ok(!dia1.papelera && leer()[0].opcion === 'B', '14 · la lista sale primero, sin esperar a mirar las copias'); vuelta();
ok(dia1.papelera && /^Vacío/.test(dia1.t) && copia(1).length === 1 && copia(1)[0] !== dia1 && copia(1)[0].t === PV[fid(1)].html && de(1).banco.archivo_id && leidos.slice(l14).filter(x => x !== fid(21)).join() === fid(1) && vuelta() === false, '14 · una al día que alguien compartió va a la papelera y se rehace en la carpeta privada; las demás ni se tocan');
copia(1)[0].acceso = 'ANYONE_WITH_LINK'; const crear = carpeta.createFile, hechas = []; carpeta.createFile = (a, b) => { const f = crear(a, b); f.acceso = 'ANYONE_WITH_LINK'; hechas.push(f); return f; };
elige(22, 'A'); vuelta(); for (let i = 0; i < 6; i++) { pasa5(); vuelta(); } ok(hechas.length === 3 && hechas.every(f => f.papelera && /^Vacío/.test(f.t)) && !copia(1).length && de(1).banco.error && vuelta() === false, '14 · si la nueva tampoco es privada, 3 intentos y lo dice'); carpeta.createFile = crear;
/* 15 · Google corta la ejecución a mitad de una copia: el intento ya contó */
const corte = { corta: true }; let cortes = 0; ctx.eleccionesCopiar_ = (o => (k, f, v, c) => { if (f === fid(1) && corte.corta) { cortes++; throw new Error('corte'); } return o(k, f, v, c); })(ctx.eleccionesCopiar_);
elige(22, 'B'); vuelta(); for (let i = 0; i < 8; i++) { pasa5(); try { vuelta(); } catch (x) {} }
ok(cortes === 3 && /3 veces/.test(de(1).banco.error) && de(22).opcion === 'B' && vuelta() === false, '15 · si Google corta la ejecución al copiar, los intentos cuentan igual: a los 3 se deja');
corte.corta = false; elige(22, 'A'); vuelta(); vuelta(); ok(copia(1).length === 1 && copia(1)[0].t === PV[fid(1)].html, '15 · y con la próxima elección llega');
copia(4)[0].d = ''; acceso = 'ANYONE_WITH_LINK'; cuidar(); const mias = archivos.filter(f => /^banco-/.test(f.n) && f !== ajena && !f.papelera); n = escrituras; cuidar();
ok(mias.length > 8 && mias.every(f => /^Vacío/.test(f.t)) && ajena.t === 'de otro' && escrituras === n, '13 · si la carpeta deja de ser privada, las copias también se vacían, una sola vez'); acceso = 'PRIVATE';
for (let i = 0; i < 4; i++) vuelta(); ok(copia(1).length === 1 && copia(1)[0].t === PV[fid(1)].html, '13 · y al volver a ser privada, se llenan otra vez');
const orig = JSON.stringify(PV); delete mem['pv_notas_' + fid(5)]; mem.ELECCIONES_MARCA = 'sale'; vuelta(); ok(!copia(5).length && copia(4).length === 1 && JSON.stringify(PV) === orig, '13 · la copia de un prototipo que ya no está en la lista va a la papelera; el original no se toca');
ok(JSON.parse(suyo().t).elecciones.every(x => !x.banco || !('v' in x.banco)) && /el prototipo, tampoco/.test(JSON.parse(suyo().t).aviso), '13 · el archivo no trae datos internos y dice que el prototipo tampoco se publica');
/* 12 · conectado, sin red, IA ni envíos */
const S = ['eleccionessesion.js', 'pruebaelecciones.js'].map(f => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n'), COD = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
ok(/eleccionesSalir_\(\)/.test(String(ctx.procesarCola || '') || COD.slice(COD.indexOf('function procesarCola()'))) && !/waEnviar_|MailApp|GmailApp|UrlFetchApp|\buf_\(|iaMensajes_|addEditor|addViewer|setSharing/.test(S), '12 · corre cada minuto y no manda nada, no usa IA ni comparte el archivo');
ok(['pruebaApi_(ses, \'nota\', body)', 'pruebaApi_(ses, \'elegir\', body)', 'pruebaVersionRecuperar_(body)'].every(x => COD.includes('json_(eleccionesDe_(' + x + '))')), '12 · los tres caminos que guardan algo de Juan en Pruebas dejan la marca');
if (fallo) console.log('\nLo que Juan elige no le llega bien a la sesión: arréglalo en apps-script/eleccionessesion.js.');
process.exit(fallo);

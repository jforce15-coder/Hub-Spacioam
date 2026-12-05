/* Plataforma de pruebas y Revisado (Juan, 4-dic-2026: «Plataforma de prototipos A… las pruebas van a quedarse ahí… las 5 más
   recientes y después todas las demás… por tipo» y «así como pasa en Gmail con el correo, tienen que cambiar de color»;
   apps-script/pruebahistorial.js, js/sa-nav.js, js/sa-prueba.js, alma/inicio.html), con hojas y caché de mentira. Revisa:
   1. Nada se borra al terminarse: una prueba cerrada o probada sigue en el Historial de pruebas con su estado.
   2. El Tipo de prueba sale de los datos: opciones → Elegir diseño; pasos → Probar que funciona; una prueba visual sola →
      Ver en pantalla. Una prueba visual que ya es el banco de una prueba no sale dos veces; las del robot no salen.
   3. De la más nueva a la más vieja, y la lista es perezosa: no trae la página (el html) ni los pasos.
   4. Revisado por administrador y por id: se marca, se lee igual desde otra pantalla y una prueba que cambió después de
      abrirla vuelve a verse nueva. Abrir sin probar trae la página, las opciones y lo anotado.
   5. La pantalla: Recientes (5) y los demás por tipo, plegados (phOrdenar, pura); la vista Pruebas en Pendientes; las filas
      de Pendientes y de las pruebas, revisadas o no; ?prueba=<id> abre esa prueba; lo que sube una sesión aparece solo.
   node .github/pruebas-historial.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const { armar } = require('./prompts-armados.js');
const a = armar(DIR), ctx = a._ctx, R = c => vm.runInContext(c, ctx);

function hojaFalsa(cab) {
  const rows = [cab.slice()];
  return { rows, getLastRow: () => rows.length, getLastColumn: () => Math.max(...rows.map(r => r.length)),
    getRange: (r, c, nr, nc) => { nr = nr || 1; nc = nc || 1; return {
      getValues: () => { const o = []; for (let i = 0; i < nr; i++) { const row = rows[r - 1 + i] || []; o.push(Array.from({ length: nc }, (_, j) => row[c - 1 + j] === undefined ? '' : row[c - 1 + j])); } return o; },
      setValues: v => v.forEach((vr, i) => { rows[r - 1 + i] = rows[r - 1 + i] || []; vr.forEach((x, j) => { rows[r - 1 + i][c - 1 + j] = x; }); }),
      setValue: x => { rows[r - 1] = rows[r - 1] || []; rows[r - 1][c - 1] = x; } }; },
    appendRow: v => rows.push(v.slice()) };
}
const HOJAS = {};
const hoja = (n, cab) => HOJAS[n] || (HOJAS[n] = hojaFalsa(cab));
const JUAN = { email: 'juan@x', nombre: 'Juan Prueba', principal: true, tels: [] };
const mem = {}, cache = {};
Object.assign(ctx, {
  hojaCrear_: (n, cab) => hoja(n, cab), ssAlma_: () => ({ getSheetByName: n => HOJAS[n] || null }),
  candadoTomar_: () => () => {}, retQuitarRef_: () => {}, temaCerrar_: () => {}, pcSucio_: () => {},
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; }, getProperties: () => Object.assign({}, mem), getKeys: () => Object.keys(mem) }) },
  CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; }, getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; } }) },
  Utilities: { formatDate: (d, tz, f) => new Date(d).toISOString(), getUuid: () => 'u' },
  adminsOp_: () => [JUAN], esAdminPrincipal_: x => !!(x && x.principal), agPrincipal_: () => JUAN, retClave_: () => 'ret_xxxxjuanclave',
  paraClaudePrincipalSes_: ses => (ses && ses.email === 'juan@x' ? JUAN : null), vozWebAdmin_: ses => (ses && ses.email === 'juan@x' ? JUAN : null),
  pcRespuesta_: (acc, adm, v, armarFn) => armarFn(), pcDesarrollo_: () => ({ ok: true, lista: [] }), vigTarjetas_: () => [], vigFiltrar_: (t, l) => l
});
/* La carpeta de pruebas visuales, de mentira: un prototipo suelto (nuevo) y uno que ya es el banco de una prueba. */
const SUELTO = 'protoSueltoAbc123', BANCO = 'bancoDePrueba123';
let PV_LISTA = [{ id: SUELTO, n: 'Menú de la roca', ts: Date.now() - 1000 }, { id: BANCO, n: 'Banco', ts: Date.now() - 1e6 }];
ctx.phPvLista_ = () => PV_LISTA.slice();
const U = b => { ctx.B_ = b; return R('regUpsert_(B_)'); };
const SES = { email: 'juan@x' };
const pasos = [{ haces: 'Toca el botón', deberia: 'Se abre el menú', donde: 'app' }, { haces: 'Toca fuera', deberia: 'Se cierra', donde: 'app' }];
const HIST = () => { ctx.S_ = SES; return R('pruebaHistorialApi_(S_)'); };
const esperar = ms => { const t = Date.now() + ms; while (Date.now() < t) { /* el reloj avanza */ } };

/* 1 · nada se borra al terminarse */
let r1 = U({ nombre: 'Colores del tablero', esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'por probar', guion: { banco: BANCO, pasos, opciones: [{ grupo: 'tono', titulo: 'Tono', opciones: ['A · Cálido', 'B · Frío'] }] } });
esperar(5);
let r2 = U({ nombre: 'Menú que se abre', esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'por probar', guion: { banco: 'otroBanco4567', pasos } });
esperar(5);
let r3 = U({ nombre: 'Prueba simulada del robot', esfera: 'Propósito', area: 'Spacio AM › Pruebas del robot', estado: 'por probar', guion: { banco: 'bancoRobot12345', pasos } });
ok(r1.ok && r2.ok && r3.ok, '1 · tres pruebas «por probar» (una del robot)');
ok(/^https:\/\/hub\.spacioam\.com\/alma\/inicio\.html\?prueba=pr:/.test(r1.enlace || ''), '5 · proyecto_upsert devuelve el enlace directo a la prueba');
let H = HIST();
ok(H.ok && H.lista.some(x => x.id === 'pr:' + r1.id) && H.lista.some(x => x.id === 'pr:' + r2.id), '1 · el historial trae las pruebas «por probar»');
esperar(5);
U({ id: r2.id, estado: 'cerrado', nota: 'Se cerró' });
H = HIST();
const cerr = H.lista.find(x => x.id === 'pr:' + r2.id);
ok(cerr && cerr.estado === 'cerrada' && /Cerrada/.test(cerr.linea), '1 · una prueba cerrada NO se borra: sigue en el historial como «Cerrada»');
ctx.ID_ = r1.id; R('var M_ = microFilasTodas_().filter(function (m) { return m.id === ID_; })[0]; M_.prueba = { estado: "funciono", ts: Date.now() }; M_.ajustes.push({ ts: Date.now(), de: "juan", tipo: "eleccion", grupo: "tono", opcion: "B", texto: "Eligió B" }); microGuardar_(M_);');
H = HIST();
const prob = H.lista.find(x => x.id === 'pr:' + r1.id);
ok(prob && prob.estado === 'probada' && /Funcionó/.test(prob.linea) && /Elegiste B/.test(prob.linea), '1 · una prueba que funcionó sigue, con lo que elegiste («Funcionó · Elegiste B»)');
ok(!/function\s+pruebaHistorial_[\s\S]{0,1500}(deleteRow|clearContent|\.splice\()/.test(fs.readFileSync(path.join(DIR, 'pruebahistorial.js'), 'utf8')), '1 · el historial no borra filas');

/* 2 · el tipo, de los datos */
ok(R('pruebaTipo_({ opciones: [{ grupo: "g" }], pasos: [1, 2] })') === 'elegir' && R('pruebaTipo_({ pasos: [1, 2] })') === 'funciona' && R('pruebaTipo_(null)') === 'ver', '2 · pruebaTipo_: opciones → elegir · pasos → funciona · sin guion → ver');
ok(prob.tipo === 'elegir' && cerr.tipo === 'funciona', '2 · cada prueba del registro con su tipo');
const suelta = H.lista.find(x => x.id === 'pv:' + SUELTO);
ok(suelta && suelta.tipo === 'ver' && suelta.titulo === 'Menú de la roca', '2 · un prototipo que subió una sesión aparece solo, como «Ver en pantalla»');
ok(!H.lista.some(x => x.id === 'pv:' + BANCO), '2 · la prueba visual que ya es el banco de una prueba no sale dos veces');
ok(!H.lista.some(x => x.id === 'pr:' + r3.id), '2 · las pruebas simuladas del robot no salen');
ok(Array.isArray(H.tipos) && H.tipos.map(t => t.n).join('|') === 'Elegir diseño|Probar que funciona|Ver en pantalla' && H.recientes === 5, '2 · los tipos con su nombre y las 5 recientes');

/* 3 · orden y carga perezosa */
ok(H.lista.every((x, i) => !i || H.lista[i - 1].ts >= x.ts), '3 · de la más nueva a la más vieja');
ok(H.lista.every(x => !('html' in x) && !('pasos' in x) && !('anotaciones' in x)), '3 · la lista es perezosa: sin la página, los pasos ni las notas');

/* 4 · revisado */
ok(H.lista.every(x => x.revisado === false), '4 · al principio nada está revisado');
ctx.S_ = SES; ctx.B_ = { ids: ['pr:' + r2.id, 'pv:' + SUELTO, 'pend:abc'] };
const mk = R('revisadoApi_(S_, "marcar", B_)');
ok(mk.ok && mk.marcados === 3, '4 · marcar revisado (pruebas y pendientes)');
H = HIST();
ok(H.lista.find(x => x.id === 'pr:' + r2.id).revisado === true && H.lista.find(x => x.id === 'pv:' + SUELTO).revisado === true && H.lista.find(x => x.id === 'pr:' + r1.id).revisado === false, '4 · lo abierto queda revisado; lo demás, no');
const lee = R('revisadoApi_(S_, "leer", {})');
ok(lee.ok && lee.mapa['pend:abc'] > 0 && lee.desde > 0, '4 · desde otra pantalla (iPhone, iPad, web) se lee igual, por administrador');
ok(R('revisadoApi_({ email: "otro@x" }, "leer", {})').ok === false, '4 · nadie más lee lo revisado de Juan');
ok(HOJAS.ALMA_REVISADO && HOJAS.ALMA_REVISADO.rows.length === 2, '4 · una fila por administrador en ALMA_REVISADO');
esperar(1100);
U({ id: r2.id, nota: 'Claudio dejó otro guion' });
H = HIST();
ok(H.lista.find(x => x.id === 'pr:' + r2.id).revisado === false, '4 · una prueba que cambió después de abrirla vuelve a verse nueva (como un correo nuevo)');
ctx.A_ = JUAN; ctx.B_ = { id: 'pr:' + r1.id };
const det = R('pruebaDetalle_(A_, B_)');
ok(det.ok && det.prueba.banco === BANCO && det.prueba.opciones.length === 1 && det.prueba.anotaciones.eleccion.tono.k === 'B' && det.prueba.pasos.length === 2, '4 · abrir sin probar trae el banco, las opciones, lo elegido y los pasos para leer');
ctx.B_ = { id: 'pv:' + SUELTO };
const det2 = R('pruebaDetalle_(A_, B_)');
ok(det2.ok && det2.prueba.banco === SUELTO && !det2.prueba.proyecto_id, '4 · un prototipo suelto se abre con su página (sin elegir ni anotar: no tiene proyecto)');
ctx.B_ = { id: 'pr:' + r3.id };
ok(!R('pruebaDetalle_(A_, B_)').ok, '4 · una prueba que no es de Juan no se abre');

/* 5 · la pantalla */
const NAV = fs.readFileSync(path.join(RAIZ, 'js/sa-nav.js'), 'utf8'), INI = fs.readFileSync(path.join(RAIZ, 'alma/inicio.html'), 'utf8');
const PRU = fs.readFileSync(path.join(RAIZ, 'js/sa-prueba.js'), 'utf8'), PVJ = fs.readFileSync(path.join(DIR, 'pruebavisual.js'), 'utf8'), COD = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
function fuente(src, nombre) {
  const i = src.indexOf('function ' + nombre + '('); if (i < 0 || src.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;
  let j = src.indexOf('{', i), n = 0, k = j; for (; k < src.length; k++) { if (src[k] === '{') n++; else if (src[k] === '}' && --n === 0) break; }
  return src.slice(i, k + 1);
}
const fOrd = fuente(NAV, 'phOrdenar'), fRev = fuente(NAV, 'revEs');
ok(!!fOrd && !!fRev, '5 · una sola phOrdenar y una sola revEs en sa-nav.js');
if (fOrd) {
  const ord = new Function(fOrd + '; return phOrdenar;')();
  const L = [];
  for (let i = 0; i < 9; i++) L.push({ id: 'x' + i, tipo: ['elegir', 'funciona', 'ver'][i % 3], ts: 1000 + i });
  const O = ord(L, [{ k: 'elegir', n: 'Elegir diseño' }, { k: 'funciona', n: 'Probar que funciona' }, { k: 'ver', n: 'Ver en pantalla' }], 5);
  ok(O.recientes.map(x => x.id).join(',') === 'x8,x7,x6,x5,x4', '5 · Recientes: las 5 más nuevas de cualquier tipo, la más nueva arriba');
  ok(O.grupos.map(g => g.k + ':' + g.items.map(x => x.id).join('/')).join(' ') === 'elegir:x3/x0 funciona:x1 ver:x2', '5 · las demás, TODAS, por tipo y de la más nueva a la más vieja (' + O.grupos.map(g => g.k + ':' + g.items.map(x => x.id).join('/')).join(' ') + ')');
  ok(O.recientes.length + O.grupos.reduce((n, g) => n + g.items.length, 0) === L.length, '5 · ninguna se pierde entre Recientes y los grupos');
}
if (fRev) {
  const rv = new Function(fRev + '; return revEs;')();
  ok(rv({ a: 5000 }, 'a', 0) && rv({ a: 5000 }, 'a', 5500) && !rv({ a: 5000 }, 'a', 9000) && !rv({}, 'a', 0), '5 · revEs: abierto = revisado; si cambió después, vuelve a ser nuevo');
}
ok(/\["temas", "Temas"\], \["tareas", "Tareas"\], \["pruebas", "Pruebas"\]/.test(NAV) && /if \(PV\.vista === "pruebas"\) \{ pvPruebas\(l\); pvEntra\(l\); return; \}/.test(NAV), '5 · Pendientes tiene la vista Pruebas (Temas · Tareas · Pruebas)');
const fPv = fuente(NAV, 'pvPruebas');
ok(!!fPv && /phOrdenar\(H\.lista, H\.tipos, H\.recientes\)/.test(fPv) && /"Recientes"/.test(fPv) && /createElement|pvEl\("details"/.test(fPv) && /if \(PV\.phAb\[g\.k\]\) dt\.open = true/.test(fPv), '5 · pvPruebas: Recientes arriba y cada tipo plegado (details)');
ok(/san-pv-fila" \+ \(abierta \? " abierta" : ""\) \+ \(revDe\(x\) \? " rev" : " nuevo"\)/.test(NAV) && /revMarcar\(\[x\.id\], w2\)/.test(NAV), '5 · las filas de Pendientes: no revisadas (nuevo) o revisadas (rev), y se marcan al abrirlas');
ok(/revEs\(REV\.mapa, p\.id, p\.desde\) \? " rev" : " nuevo"/.test(NAV), '5 · las filas de las pruebas en Temas y Tareas también');
ok(/\.san-prh-f\.nuevo b\{font-weight:700;color:#3E3F3F\}/.test(NAV) && /\.san-prh-f b\{[^}]*font:500[^}]*color:#6F6867/.test(NAV) && /\.san-prh-f \.pt\{[^}]*background:#E9826A/.test(NAV), '5 · como Gmail: no revisado en ink y negrita con el punto peach; revisado en graphite');
ok(/prueba: function \(id\) \{[^}]*PV\.irA = String\(id\); pendDesdeBoton\("pruebas"\)/.test(NAV) && /\[\?&\]prueba=\(\[\^&#\]\+\)/.test(INI) && /SANav\.prueba\(decodeURIComponent\(prQ\[1\]\)\)/.test(INI), '5 · ?prueba=<id> en el inicio abre Pendientes › Pruebas con esa prueba (SANav.prueba)');
ok(/historial: ALMA\.pruebasHistorial/.test(INI) && /SAPrueba\.ver\(p,/.test(INI) && /revisado: ALMA\.revisados/.test(INI), '5 · el inicio pasa el historial, ver sin probar y el revisado');
ok(/ver: function \(p, api\) \{ return abrir\(p, api, true\); \}/.test(PRU) && /api\.detalle\(/.test(PRU), '5 · SAPrueba.ver abre sin empezar una prueba guiada');
ok(/phPvRenovar_\(\)/.test(PVJ) && /enlace: 'https:\/\/hub\.spacioam\.com\/alma\/inicio\.html\?prueba=pv:'/.test(PVJ), '5 · lo que sube una sesión aparece solo (renueva la lista) y trae su enlace directo');
['pruebasHistorial', 'pruebaDetalle', 'revisados', 'revisadoMarcar'].forEach(k => ok(new RegExp("case '" + k + "':").test(COD), '5 · la acción ' + k + ' existe en el Hub'));

if (fallo) { console.log('\nPlataforma de pruebas: algo de arriba falló. Arréglalo en apps-script/pruebahistorial.js, js/sa-nav.js (pvPruebas, revEs) o alma/inicio.html; una prueba terminada nunca se borra del historial.'); process.exit(1); }
console.log('\nPlataforma de pruebas: OK');

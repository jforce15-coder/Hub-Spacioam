/* Plataforma de pruebas y Revisado (Juan, 4-dic-2026: «Plataforma de prototipos A… las pruebas van a quedarse ahí… las 5 más
   recientes y después todas las demás… por tipo» y «así como pasa en Gmail con el correo, tienen que cambiar de color»;
   apps-script/pruebahistorial.js, js/sa-nav.js, js/sa-prueba.js, alma/inicio.html), con hojas y caché de mentira. Revisa:
   1. Nada se borra al terminarse: una prueba cerrada o probada sigue en el Historial de pruebas con su estado.
   2. El Tipo de prueba sale de los datos: opciones → Elegir diseño; pasos → Probar que funciona; una prueba visual sola →
      Ver en pantalla. Una prueba visual que ya es el banco de una prueba no sale dos veces; las del robot no salen.
   3. De la más nueva a la más vieja, y la lista es perezosa: no trae la página (el html) ni los pasos.
   4. Revisado por administrador y por id: se marca, se lee igual desde otra pantalla y una prueba que cambió después de
      abrirla vuelve a verse nueva. Abrir sin probar trae la página, las opciones y lo anotado.
   5. La pantalla: Por elegir arriba (lo nuevo primero, luego lo abierto sin elegir) y Ya elegiste aparte, plegada, con
      el chip «Elegiste B» (phOrdenar, pura); la vista Pruebas en el Centro de mando; las filas
      de Pendientes y de las pruebas, revisadas o no; ?prueba=<id> abre esa prueba; lo que sube una sesión aparece solo.
   6. Rápido (Juan, 7-dic-2026: «debería ya estar de hecho precargado… los últimos 10 de cada cosa. Y ya después el resto»):
      el historial sale de la caché mientras nada cambió (un cambio del registro o un prototipo nuevo lo renueva); { primeros }
      trae todo lo Por elegir y las primeras de Ya elegiste con cuántas hay; la copia del teléfono (SACopia.pruebas y .mapas) no
      guarda ids ni textos libres; sa-nav precarga Pruebas y Mapas y pide el resto al abrir un grupo.
   10. Solo pruebas de elegir (Juan, 22-dic-2026: «Solo quiero ver pruebas ABC o de diferentes opciones múltiples en donde yo
      pueda escoger»): un filtro único en el Hub (phEsperaEleccion_) para la pantalla, Novedades y pruebas_para_juan.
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
  candadoTomar_: () => () => {}, retQuitarRef_: () => {}, temaCerrar_: () => {},   // pcSucio_ va el de verdad (pendcache.js): renueva la caché del historial
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; }, getProperties: () => Object.assign({}, mem), getKeys: () => Object.keys(mem) }) },
  CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; }, putAll: m => { Object.keys(m).forEach(k => { cache[k] = String(m[k]); }); }, getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; } }) },
  Utilities: { formatDate: (d, tz, f) => new Date(d).toISOString(), getUuid: () => 'u', DigestAlgorithm: { MD5: 'md5' },
    computeDigest: (alg, s) => Array.from(require('crypto').createHash('md5').update(String(s)).digest()), base64EncodeWebSafe: b => Buffer.from(b).toString('base64url') },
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
const HIST = () => { ctx.S_ = SES; ctx.TODO_ = { todo: 1 }; return R('pruebaHistorialApi_(S_, TODO_)'); };   // el Historial entero (el de Novedades)
const PANT = b => { ctx.S_ = SES; ctx.PB_ = b || {}; return R('pruebaHistorialApi_(S_, PB_)'); };   // lo que ve Juan en Pruebas
const esperar = ms => { const t = Date.now() + ms; while (Date.now() < t) { /* el reloj avanza */ } };

/* 1 · nada se borra al terminarse */
let r1 = U({ nombre: 'Colores del tablero', esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'por probar', guion: { banco: BANCO, pasos, opciones: [{ grupo: 'tono', titulo: 'Tono', opciones: ['A · Cálido', 'B · Frío'] }] } });
esperar(5);
let r2 = U({ nombre: 'Menú que se abre', esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'por probar', guion: { banco: 'otroBanco4567', pasos } });
esperar(5);
let r3 = U({ nombre: 'Prueba simulada del robot', esfera: 'Propósito', area: 'Spacio AM › Pruebas del robot', estado: 'por probar', guion: { banco: 'bancoRobot12345', pasos } });
ok(r1.ok && r2.ok && r3.ok, '1 · tres pruebas «por probar» (una del robot)');
ok(/^https:\/\/hub\.spacioam\.com\/alma\/prueba\.html\?id=pr:/.test(r1.enlace || ''), '5 · proyecto_upsert devuelve el enlace directo a la prueba (alma/prueba.html, sin pasar por el inicio)');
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
ok(prob && prob.estado === 'probada' && /Funcionó/.test(prob.linea) && prob.eligio === 'B' && !/Elegiste/.test(prob.linea), '1 · una prueba que funcionó sigue, con lo que elegiste (línea «Funcionó» y el chip «Elegiste B»: eligio)');
ok(!/function\s+pruebaHistorial_[\s\S]{0,1500}(deleteRow|clearContent|\.splice\()/.test(fs.readFileSync(path.join(DIR, 'pruebahistorial.js'), 'utf8')), '1 · el historial no borra filas');

/* 2 · el tipo, de los datos */
ok(R('pruebaTipo_({ opciones: [{ grupo: "g" }], pasos: [1, 2] })') === 'elegir' && R('pruebaTipo_({ pasos: [1, 2], banco: "b" })') === 'funciona' && R('pruebaTipo_({ pasos: [1, 2] })') === 'app' && R('pruebaTipo_({ pasos: [1, 2], en_app: true })') === 'app' && R('pruebaTipo_(null)') === 'ver', '2 · pruebaTipo_: opciones → elegir · pasos en su banco → funciona · pasos en la app → app · sin guion → ver');
ok(prob.tipo === 'elegir' && cerr.tipo === 'funciona', '2 · cada prueba del registro con su tipo');
const suelta = H.lista.find(x => x.id === 'pv:' + SUELTO);
ok(suelta && suelta.tipo === 'ver' && suelta.titulo === 'Menú de la roca', '2 · un prototipo que subió una sesión aparece solo, como «Ver en pantalla»');
ok(!H.lista.some(x => x.id === 'pv:' + BANCO), '2 · la prueba visual que ya es el banco de una prueba no sale dos veces');
ok(!H.lista.some(x => x.id === 'pr:' + r3.id), '2 · las pruebas simuladas del robot no salen');
ok(Array.isArray(H.tipos) && H.tipos.map(t => t.n + ':' + t.clase).join('|') === 'Elegir diseño:proto|Ver en pantalla:proto|Ya en la app:app|Probar que funciona:app' && H.recientes === 5, '2 · los tipos con su nombre y su clase (prototipos primero, lo ya hecho después) y las 5 recientes');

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
const rD = U({ nombre: 'Decisión que espera', esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'espera a Juan', pregunta: '¿Color A o B?', opciones: ['A', 'B'] });
ctx.B_ = { id: rD.id };
const detD = R('pruebaDetalle_(A_, B_)');
ok(rD.ok && !detD.ok && detD.sin_guion === true && detD.proyecto_id === rD.id, '4 · un proyecto sin guion (una decisión) no es «Ya no encuentro esa prueba»: el Hub dice sin_guion y su id');
ok(/r\.sin_guion[\s\S]{0,120}location\.replace\("proyectos\.html#" \+ encodeURIComponent\(r\.proyecto_id\)\)/.test(fs.readFileSync(path.join(RAIZ, 'alma/prueba.html'), 'utf8')), '4 · alma/prueba.html lleva un proyecto sin guion directo al Centro de mando (proyectos.html#<id>)');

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
  const L = [
    { id: 'v1', tipo: 'ver', ts: 9 }, { id: 'e1', tipo: 'elegir', ts: 8 }, { id: 'e2', tipo: 'elegir', ts: 7, abierta: true },
    { id: 'e3', tipo: 'elegir', ts: 6, abierta: true, eligio: 'B' }, { id: 'e5', tipo: 'elegir', ts: 5, eligio: 'nota' },
    { id: 'e4', tipo: 'elegir', ts: 4, revisado: true, abierta: false }, { id: 'f1', tipo: 'funciona', ts: 3, revisado: true },
    { id: 'f4', tipo: 'app', ts: 0, eligio: 'A' }, { id: 'e6', tipo: 'elegir', ts: 10, revisado: true }];
  const O = ord(L), ids = a => a.map(x => x.id).join(',');
  ok(ids(O.porElegir) === 'e1,e4,e6,e2', '5 · Por elegir: lo que no abriste desde su último guion primero (el más nuevo arriba) y luego lo abierto sin elegir (sin abierta, cuenta revisado) (' + ids(O.porElegir) + ')');
  ok(ids(O.elegidas) === 'e3,e5', '5 · Ya elegiste: lo contestado sale de arriba (' + ids(O.elegidas) + ')');
  ok(!O.porElegir.concat(O.elegidas).some(x => x.tipo !== 'elegir') && Object.keys(O).length === 2, '5 · la pantalla no tiene dónde poner una prueba que no es de elegir (ni la de una copia vieja del teléfono)');
  /* la misma regla en el Hub (phSeccion_) */
  const E = L.filter(x => x.tipo === 'elegir'); ctx.L5_ = E;
  ok(R('L5_.map(function (x) { return phSeccion_(x) === "elegidas"; }).join(",")') === E.map(x => O.elegidas.includes(x)).join(',') && R('phSeccion_({ abierta: true })') === 'abiertas' && R('phSeccion_({ revisado: true, abierta: false })') === 'sin', '5 · phSeccion_ (Hub) y phOrdenar (pantalla) dicen lo mismo');
}
if (fRev) {
  const rv = new Function(fRev + '; return revEs;')();
  ok(rv({ a: 5000 }, 'a', 0) && rv({ a: 5000 }, 'a', 5500) && !rv({ a: 5000 }, 'a', 9000) && !rv({}, 'a', 0), '5 · revEs: abierto = revisado; si cambió después, vuelve a ser nuevo');
}
ok(/\["temas", "Temas", '[^']*'\], \["tareas", "Tareas", '[^']*'\],\s*\["pruebas", "Pruebas", /.test(NAV) && /if \(PV\.vista === "pruebas"\) \{ pvPruebas\(l\); pvEntra\(l\); return; \}/.test(NAV), '5 · Pendientes tiene la vista Pruebas (Temas · Tareas · Pruebas)');
const fPv = fuente(NAV, 'pvPruebas');
ok(!!fPv && /phOrdenar\(H\.lista\)/.test(fPv) && /pvCabeza\(c, "Por elegir"/.test(fPv) && /pvClave\("Ya elegiste"/.test(fPv) && /pvEl\("details"/.test(fPv) && /if \(PV\.phAb\.elegidas\) dt\.open = true/.test(fPv)
  && fPv.indexOf('"Por elegir"') < fPv.indexOf('"Ya elegiste"') && !/Solo validar|"Archivo"|Abiertas, sin elegir/.test(fPv) && !/phValidar|phArchivo/.test(NAV),
  '5 · pvPruebas: Por elegir arriba (siempre abierto) y Ya elegiste (plegada, como la dejaste); nada más (Juan, 22-dic-2026)');
const fEli = fuente(NAV, 'phElegiste'), fFila5 = fuente(NAV, 'phFila');
ok(!!fEli && /"Dejaste una nota"/.test(fEli) && /"Elegiste tu versión"/.test(fEli) && /"Elegiste " \+ e/.test(fEli) && /if \(x\.eligio\) dv\.appendChild\(phElegiste\(x\.eligio\)\)/.test(fFila5 || '') && /\.san-prh-eli\{[^}]*background:#5B3F86;color:#fff;font:700 12\.5px/.test(NAV),
  '5 · cada prueba contestada lleva un chip grande y de color: «Elegiste B», «Elegiste tu versión» o «Dejaste una nota» (no texto gris pequeño)');
ok(/x\.revisado = true; x\.abierta = true;/.test(fuente(NAV, 'phAbrir') || ''), '5 · al abrir una prueba sin elegir, baja en Por elegir');
ok(/x\.eligio \? "Ver ›" : "Elegir ›"/.test(fFila5 || ''), '5c · el botón de la fila dice qué te toca: «Elegir ›» (o «Ver ›» si ya elegiste)');
ok(/san-pv-fila" \+ \(abierta \? " abierta" : ""\) \+ \(revDe\(x\) \? " rev" : " nuevo"\)/.test(NAV) && /revMarcar\(\[x\.id\], w2\)/.test(NAV), '5 · las filas de Pendientes: no revisadas (nuevo) o revisadas (rev), y se marcan al abrirlas');
ok(/revEs\(REV\.mapa, p\.id, p\.desde\) \? " rev" : " nuevo"/.test(NAV), '5 · las filas de las pruebas en Temas y Tareas también');
ok(/\.san-prh-f\.nuevo b\{font-weight:700;color:#3E3F3F\}/.test(NAV) && /\.san-prh-f b\{[^}]*font:500[^}]*color:#6F6867/.test(NAV) && /\.san-prh-f \.pt\{[^}]*background:#E9826A/.test(NAV), '5 · como Gmail: no revisado en ink y negrita con el punto peach; revisado en graphite');
ok(/var PH_ICONO = \{ c: "#7E5FA6"/.test(NAV) && /b\.appendChild\(phIcono\(\)\)/.test(NAV) && !/conTipo/.test(NAV),
  '5b · la marca de cada prueba es un ícono con su color, sin nombre: morado con lápiz (prototipo)');
/* Enlace directo (Juan, 11-dic-2026): ?prueba=<id> abre esa prueba sola, sin el Centro de mando ni la lista de Pruebas de por medio */
const PRUEBA_FN = (NAV.match(/prueba: function \(id\) \{[\s\S]*?\n    \},/) || [''])[0];
ok(/PV\.irA = String\(id\)/.test(PRUEBA_FN) && /phIrA\(\)|prHistCargar\(true\)/.test(PRUEBA_FN) && !/pendDesdeBoton/.test(PRUEBA_FN) && /\[\?&\]prueba=\(\[\^&#\]\+\)/.test(INI) && /SANav\.prueba\(decodeURIComponent\(prQ\[1\]\)\)/.test(INI),
  '5 · ?prueba=<id> en el inicio abre esa prueba directo (SANav.prueba), sin abrir el Centro de mando ni la lista: nunca pendDesdeBoton ahí');
ok(/historial: ALMA\.pruebasHistorial/.test(INI) && /SAPrueba\.ver\(p,/.test(INI) && /revisado: ALMA\.revisados/.test(INI), '5 · el inicio pasa el historial, ver sin probar y el revisado');
ok(/ver: function \(p, api\) \{ return abrir\(p, api, true\); \}/.test(PRU) && /api\.detalle\(/.test(PRU), '5 · SAPrueba.ver abre sin empezar una prueba guiada');
ok(/phPvRenovar_\(\)/.test(PVJ) && /enlace: pruebaEnlace_\('pv:' \+ f\.getId\(\)\)/.test(PVJ), '5 · lo que sube una sesión aparece solo (renueva la lista) y trae su enlace directo');
ok(/location\.replace\("prueba\.html\?id=" \+ m\[1\]\)/.test(INI) && INI.indexOf('location.replace("prueba.html?id=') < INI.indexOf('<style'), '5 · el enlace viejo (inicio.html?prueba=<id>) va a alma/prueba.html antes de cargar el inicio');
['pruebasHistorial', 'pruebaDetalle', 'revisados', 'revisadoMarcar'].forEach(k => ok(new RegExp("case '" + k + "':").test(COD), '5 · la acción ' + k + ' existe en el Hub'));

/* 6 · rápido: caché, primeros y copia */
{
  let armadas = 0; const orig = ctx.pruebaHistorial_;
  ctx.pruebaHistorial_ = function (adm) { armadas++; return orig(adm); };
  H = HIST(); const a0 = armadas; HIST();
  ok(a0 <= 1 && armadas === a0, '6 · la segunda llamada sale de la caché: no vuelve a leer el registro ni la carpeta (' + armadas + ' armadas)');
  esperar(3); U({ id: r1.id, nota: 'Un cambio en el registro' }); esperar(3);
  const tras = HIST();
  ok(armadas === a0 + 1 && tras.lista.find(x => x.id === 'pr:' + r1.id), '6 · un cambio en el registro (microGuardar_) la renueva');
  esperar(3); R('phPvRenovar_()'); esperar(3); PV_LISTA = PV_LISTA.concat([{ id: 'protoNuevo999', n: 'Otro prototipo', ts: Date.now() }]); HIST();
  ok(armadas === a0 + 2 && HIST().lista.some(x => x.id === 'pv:protoNuevo999'), '6 · un prototipo nuevo (prueba_visual_subir → phPvRenovar_) la renueva');
  ctx.pruebaHistorial_ = orig;
  /* primeros: con datos inventados de sobra */
  const L = []; for (let i = 0; i < 90; i++) L.push({ id: 'x' + i, tipo: 'elegir', ts: 100000 - i, revisado: i % 4 === 0, abierta: i % 4 === 0, eligio: i % 3 === 0 ? 'B' : undefined });
  L.forEach(x => { if (!x.eligio) delete x.eligio; });
  ctx.L_ = L; const P = R('phPrimeros_(L_, 50, 10)');
  const sec = x => R('phSeccion_(' + JSON.stringify(x) + ')'), en = k => L.filter(x => sec(x) === k);
  const porIds = en('sin').concat(en('abiertas')).map(x => x.id);
  ok(P.parcial && P.total === 90 && porIds.every(id => P.lista.some(x => x.id === id)) && P.lista.length === porIds.length + 10,
    '6 · primeros: TODO lo Por elegir (nuevo o abierto) y las 10 más nuevas de Ya elegiste (' + P.lista.length + ' de 90)');
  ok(['sin', 'abiertas', 'elegidas'].every(k => P.secciones[k].n === en(k).length && P.secciones[k].nuevas === en(k).filter(x => !x.revisado).length),
    '6 · primeros: cuántas hay en cada sección, para su número');
  ok(R('phPrimeros_(L_, 3, 10)').lista.filter(x => sec(x) === 'sin').length === 3, '6 · lo Por elegir tiene tope (PH_PRIMEROS_MAX_), el resto llega al pedirlo');
  if (fOrd) {
    const ord = new Function(fOrd + '; return phOrdenar;')();
    const todo = ord(L), parte = ord(P.lista), ids = a => a.map(x => x.id).join();
    ok(ids(todo.porElegir) === ids(parte.porElegir) && ids(todo.elegidas.slice(0, 10)) === ids(parte.elegidas),
      '6 · con la parte, la pantalla muestra arriba lo mismo que con la lista entera');
  }
  const P2 = R('phPrimeros_(L_.slice(0, 8), 50, 10)');
  ok(!P2.parcial && P2.lista.length === 8, '6 · si caben todas, no es parcial');
  const AP = PANT({ primeros: 10 });
  ok(AP.ok && typeof AP.parcial === 'boolean' && AP.secciones && AP.total === PANT().lista.length && Array.isArray(AP.tipos) && AP.recientes === 5 && AP.lista.every(x => typeof x.abierta === 'boolean'), '6 · pruebasHistorial { primeros } mantiene { ok, tipos, recientes, lista } y suma parcial, secciones, total y abierta en cada una');
  ok(!('parcial' in PANT()), '6 · sin primeros, todas las de elegir de una');
  /* la copia del teléfono: lista cerrada (js/sa-copia.js) */
  const COPIA = fs.readFileSync(path.join(RAIZ, 'js/sa-copia.js'), 'utf8'), wv = { localStorage: { setItem() {}, getItem() { return null; } } }; wv.window = wv;
  vm.createContext(wv); vm.runInContext(COPIA, wv);
  const cp = wv.SACopia.pruebas({ ok: true, parcial: true, total: 3, recientes: 5, tipos: H.tipos, 
    secciones: { sin: { n: 1, nuevas: 1 }, raro: { n: 9 } },
    lista: [{ id: 'pr:mp1', proyecto_id: 'mp1', titulo: 'Responder a Mariana Quetzal', proyecto: 'Casa de Rodrigo Tzunun', linea: 'Claudio la revisa · algo raro con Inés', tipo: 'elegir', estado: 'por probar', ts: 5, revisado: true, abierta: true, eligio: 'B', banco: true },
      { id: 'pr:mp2', titulo: 'x', tipo: 'ver', ts: 4, eligio: 'Mariana dijo que sí' }] });
  const cps = JSON.stringify(cp);
  ok(cp && cp.copia && cp.lista[0].copia && !/Mariana|Quetzal|Rodrigo|Tzunun|Inés|mp1|"id"|banco/.test(cps) && cp.lista[0].titulo === null && cp.lista[0].estado === 'por probar' && cp.lista[0].tipo === 'elegir' && cp.lista[0].eligio === 'B' && cp.lista[0].abierta === true && cp.lista[1].eligio === 'sí' && cp.secciones.sin.n === 1 && !cp.secciones.raro,
    '6 · SACopia.pruebas: tipo, estado, hora, revisado, abierta y la letra elegida; ni id, ni título, ni proyecto, ni la línea, ni un texto libre en eligio (' + cps.slice(0, 160) + ')');
  const cm = wv.SACopia.mapas({ ok: true, mapas: [{ id: 'm1', titulo: 'Cómo llega un mensaje', esfera: 'Alma', resumen: 'De WhatsApp a Alma', pasos: 7, ajustes: 0, publico: true },
    { id: 'm2', titulo: 'Borrador de Ximena Batz', esfera: 'Alma', resumen: 'lo que dijo Juan', pasos: 3, ajustes: 2 }] });
  ok(cm && cm.mapas[0].titulo === 'Cómo llega un mensaje' && cm.mapas[1].titulo === null && cm.mapas[1].resumen === null && !/Ximena|Batz|lo que dijo|"id"/.test(JSON.stringify(cm)),
    '6 · SACopia.mapas: título y resumen solo del mapa publicado en el repo; el de un borrador, raya; sin id');
  ok(/pruebas: pruebas, mapas: mapas \}/.test(COPIA), '6 · pruebas y mapas pasan por la única puerta (SACopia.guardar)');
  ok(/fotoGuardar\("pruebas", r\)/.test(INI) && /foto: fotoLeer\("pruebas"\)/.test(INI) && /fotoGuardar\("mapas",/.test(INI) && /foto: fotoLeer\("mapas"\)/.test(INI), '6 · el inicio guarda y pasa la copia de Pruebas y de Mapas');
  const fCar = fuente(NAV, 'prHistCargar'), fPre = fuente(NAV, 'pvPrecargar'), fFila = fuente(NAV, 'phFila'), fMf = fuente(NAV, 'mapFila');
  ok(!!fCar && /primeros: PH_PRIMEROS/.test(fCar) && /n !== PV\.phN/.test(fCar), '6 · sa-nav pide primero lo de arriba y la respuesta más nueva gana');
  ok(!!fPre && /requestIdleCallback/.test(fPre) && /prHistCargar\(\)/.test(fPre) && /mapCargar\(\)/.test(fPre) && /pvPrecargar\(400\)/.test(NAV) && /pvPrecargar\(3000\)/.test(NAV), '6 · Pruebas y Mapas se precargan en tiempo libre: al quedar libre el inicio y al abrir Pendientes');
  ok(/phTodo\(\)/.test(fPv || '') || /phTodo\(\)/.test(fuente(NAV, 'pvPruebas') || ''), '6 · el resto llega al abrir un grupo que tiene más');
  ok(!!fFila && /x\.copia \? "div" : "button"/.test(fFila) && !!fMf && /x\.copia \? "div" : "button"/.test(fMf), '6 · las filas de la copia no son botones');
  ok(/if \(!AL\.prHist \|\| AL\.prHist\.copia\) return;/.test(fuente(NAV, 'phIrA') || ''), '6 · ?prueba=<id> espera la lista fresca (la copia no tiene ids)');
}

/* 7 · un prototipo solo también se elige (Juan, 9-dic-2026: «me aparecían las opciones A, B y C, pero no me dejaba seleccionar
   ninguna»; sus notas con la elección se quedaban solo en el archivo): la letra queda con el prototipo y llega a la prueba
   del registro que lo enlaza en «dónde». */
{
  const rp = U({ nombre: 'Tablero que se llena', esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'en trabajo', donde: 'https://hub.spacioam.com/alma/inicio.html?prueba=pv:' + SUELTO });
  ctx.A_ = JUAN; ctx.B_ = { prueba_id: 'pv:' + SUELTO, grupo: 'prototipo', opcion: 'C' };
  const e1 = R('pruebaElegir_(A_, B_)');
  ctx.B_ = { id: 'pv:' + SUELTO }; const d1 = R('pruebaDetalle_(A_, B_)');
  ctx.ID_ = rp.id; const aj = R('microFilasTodas_().filter(function (m) { return m.id === ID_; })[0].ajustes');
  ok(e1.ok && d1.prueba.anotaciones.eleccion.prototipo && d1.prueba.anotaciones.eleccion.prototipo.k === 'C' && !d1.prueba.anotaciones.notas.some(n => /Eligió/.test(n.texto)),
    '7 · prototipo solo: «Elegir C» se guarda y al abrirlo otra vez sale elegida (y no como nota)');
  ok(aj.some(x => x.de === 'juan' && x.tipo === 'eleccion' && x.opcion === 'C'), '7 · prototipo solo: la elección llega a la prueba del registro que lo enlaza en «dónde»');
  ctx.B_ = { prueba_id: 'pv:' + SUELTO, grupo: 'prototipo', opcion: '' }; const e2 = R('pruebaElegir_(A_, B_)');
  ctx.B_ = { prueba_id: 'pv:' + SUELTO, grupo: 'prototipo', opcion: 'Z' }; const e3 = R('pruebaElegir_(A_, B_)');
  ctx.B_ = { prueba_id: 'pv:' + SUELTO, grupo: 'otro', opcion: 'A' }; const e4 = R('pruebaElegir_(A_, B_)');
  ok(e2.ok && !Object.keys(e2.anotaciones.eleccion).length && !e3.ok && !e4.ok, '7 · prototipo solo: «Deshacer» la quita; una letra o un grupo que no existe se niega');
  ctx.B_ = { prueba_id: 'pv:' + SUELTO, texto: 'me gusta la B para las opciones' }; R('pruebaNotaGuardar_(A_, B_)');
  const aj2 = R('microFilasTodas_().filter(function (m) { return m.id === ID_; })[0].ajustes');
  ok(aj2.some(x => x.de === 'juan' && x.tipo === 'nota' && /la B/.test(x.texto)), '7 · prototipo solo: una nota también llega a esa prueba del registro');
}

/* 8 · pruebas_para_juan (Juan, 12-dic-2026: «nunca mandarme una prueba que ya revisé»): los enlaces a Juan salen solo de aquí */
{
  const G = (b, extra) => Object.assign({ banco: b, pasos, opciones: [{ grupo: 'p', titulo: 'Prototipo', opciones: ['A · Uno', 'B · Dos'] }] }, extra || {});   // de elegir: las únicas que van a Juan (Decisión 075)
  const P8 = (nombre, b, extra) => { esperar(5); return U(Object.assign({ nombre, esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'por probar', guion: G(b) }, extra || {})); };
  const pa = P8('Espera de verdad', 'bancoEspera1234'), pb = P8('Ya elegida', 'bancoElegida123', { guion: G('bancoElegida123', { opciones: [{ grupo: 'tono', titulo: 'Tono', opciones: ['A · Cálido', 'B · Frío'] }] }) });
  const pc = P8('Con nota', 'bancoNota123456'), pd = P8('Ya abierta', 'bancoAbierta123'), pe = P8('Espera a la sesión', 'bancoSesion1234', { quien_espera: 'sesión' });
  const pf = P8('Nota en su banco', 'bancoNotaB12345');
  const aj = (id, a) => { ctx.ID_ = id; ctx.AJ_ = Object.assign({ ts: Date.now(), de: 'juan' }, a); R('var M_ = microFilasTodas_().filter(function (m) { return m.id === ID_; })[0]; M_.ajustes.push(AJ_); microGuardar_(M_);'); };
  aj(pb.id, { tipo: 'eleccion', grupo: 'tono', opcion: 'B' });   // eligió sin que el proyecto pasara a la sesión
  aj(pc.id, { tipo: 'nota', texto: 'falta el botón' });
  mem.pv_notas_bancoNotaB12345 = JSON.stringify([{ ts: Date.now(), texto: 'me gusta la A' }]);
  esperar(1100);
  ctx.S_ = SES; ctx.B_ = { ids: ['pr:' + pd.id] }; R('revisadoApi_(S_, "marcar", B_)');
  let PJ = R('pruebasParaJuan_()');
  const ids = () => PJ.pruebas.map(x => x.id), mot = id => (PJ.quitadas.find(x => x.id === id) || {}).motivo || '';
  ok(PJ.ok && ids().includes(pa.id), '8 · pruebas_para_juan trae la que de verdad espera a Juan');
  ok(!ids().includes(pb.id) && mot(pb.id) === 'ya eligió', '8 · la que ya eligió no sale (quitada: «ya eligió»)');
  ok(!ids().includes(pc.id) && mot(pc.id) === 'ya dejó una nota', '8 · la que ya tiene su nota no sale');
  ok(!ids().includes(pf.id) && mot(pf.id) === 'ya dejó una nota en su banco', '8 · la que tiene una nota en su banco (abierto solo) no sale');
  ok(!ids().includes(pd.id) && mot(pd.id) === 'ya la abrió', '8 · la que ya abrió (Revisado) no sale');
  ok(!ids().includes(pe.id) && /espera a sesión/.test(mot(pe.id)), '8 · la que espera a la sesión no sale');
  ok(!ids().includes(r3.id) && !ids().includes(r1.id) && !ids().includes(r2.id), '8 · ni las del robot, ni las probadas, ni las cerradas');
  const pp = P8('De producto', 'bancoProduct123', { guion: { banco: 'bancoProduct123', pasos } }); PJ = R('pruebasParaJuan_()');
  ok(pp.ok && /Prueba de producto/.test(pp.aviso || '') && !ids().includes(pp.id) && /prueba de producto/.test(mot(pp.id)), '8 · una prueba de producto no va a Juan (Decisión 075): proyecto_upsert lo avisa y pruebas_para_juan la quita');
  ok(PJ.pruebas.length && PJ.pruebas.every(x => x.enlace === 'https://hub.spacioam.com/alma/prueba.html?id=' + x.id && x.prueba === 'pr:' + x.id), '8 · cada una con su enlace directo listo (alma/prueba.html?id=<id>)');
  /* 9 · Ya elegiste (Juan, 16-dic-2026): lo contestado desde el último guion lleva eligio y sale de Sin revisar */
  ok(R('phEligio_({ g: { k: "B", ts: 10 } }, [], 5)') === 'B' && R('phEligio_({ g: { k: "B", ts: 4 } }, [], 5)') === '' && R('phEligio_({ g: { k: PRUEBA_OTRA_, ts: 9 } }, [], 5)') === 'tu versión'
    && R('phEligio_({ a: { k: "A", ts: 9 }, b: { k: "B", ts: 9 } }, [], 5)') === 'A · B' && R('phEligio_({}, [{ ts: 7 }], 5)') === 'nota' && R('phEligio_({}, [{ ts: 3 }], 5, [{ ts: 6 }])') === 'nota' && R('phEligio_({}, [{ ts: 3 }], 5, [{ ts: 2 }])') === '',
    '9 · phEligio_: la letra, «tu versión» o «nota», solo de lo contestado desde el último guion (también en su banco)');
  let H9 = HIST(); const h9 = id => H9.lista.find(x => x.id === 'pr:' + id) || {};
  ok(h9(pb.id).eligio === 'B' && h9(pc.id).eligio === 'nota' && h9(pf.id).eligio === 'nota' && !h9(pa.id).eligio && !h9(pd.id).eligio, '9 · el historial dice qué contestaste: «B», «nota», la nota en su banco; nada en las que no contestaste');
  ok(h9(pd.id).abierta === true && h9(pa.id).abierta === false, '9 · abierta: la abriste desde su último guion (la regla de pruebas_para_juan)');
  ok(R('phSeccion_(' + JSON.stringify(h9(pb.id)) + ')') === 'elegidas' && R('phSeccion_(' + JSON.stringify(h9(pa.id)) + ')') === 'sin', '9 · la elegida va a Ya elegiste; la que no abriste, arriba');
  const sv = H9.lista.find(x => x.id === 'pv:' + SUELTO) || {};
  ok(sv.eligio === 'nota', '9 · un prototipo solo con tu nota también dice que contestaste (' + sv.eligio + ')');
  ctx.A_ = JUAN; ctx.B_ = { prueba_id: 'pv:' + SUELTO, grupo: 'prototipo', opcion: 'C' }; R('pruebaElegir_(A_, B_)');
  ok((HIST().lista.find(x => x.id === 'pv:' + SUELTO) || {}).eligio === 'C', '9 · al elegir en un prototipo solo, el historial guardado se renueva al instante: «C»');
  esperar(3); PV_LISTA = PV_LISTA.map(f => f.id === SUELTO ? Object.assign({}, f, { ts: Date.now() + 5 }) : f); R('phPvRenovar_()'); esperar(8);
  ok(!(HIST().lista.find(x => x.id === 'pv:' + SUELTO) || {}).eligio, '9 · un prototipo reemplazado después de elegir vuelve a estar sin elegir (arriba, como nuevo)');
  esperar(1100);
  U({ id: pb.id, guion: G('bancoElegida123', { pasos: pasos.concat([{ haces: 'Mira la versión 2', deberia: 'Debería verse la 2', donde: 'app' }]), opciones: [{ grupo: 'tono', titulo: 'Tono', opciones: ['A · Cálido', 'B · Frío'] }] }) });
  PJ = R('pruebasParaJuan_()');
  ok(ids().includes(pb.id), '8 · con un guion nuevo (otra versión), vuelve a esperar a Juan');
  const nb = HIST().lista.find(x => x.id === 'pr:' + pb.id) || {};
  ok(!nb.eligio && /Antes elegiste B/.test(nb.linea || ''), '9 · con un guion nuevo, sale de Ya elegiste y vuelve arriba; la línea recuerda «Antes elegiste B» (' + nb.linea + ')');
  /* 10 · solo pruebas de elegir en la pantalla */
  const SOLO3 = 'protoConLetras12', LETRAS = { protoNuevo999: {}, [SOLO3]: { A: 1, B: 1, C: 1 }, [SUELTO]: {}, protoSoloUna1234: { A: 1 }, protoSaltado1234: { B: 1, C: 1 } }; let leidas = 0;
  ctx.pruebaBancoBotones_ = id => { leidas++; return LETRAS[id] || null; };
  PV_LISTA = PV_LISTA.concat([SOLO3, 'protoSoloUna1234', 'protoSaltado1234', 'protoIlegible123'].map((id, i) => ({ id, n: 'Solo ' + i, ts: Date.now() - 5000 }))); esperar(3); R('phPvRenovar_()'); esperar(3);
  let T10 = PANT(), H10 = HIST(); const en10 = id => T10.lista.some(x => x.id === id);
  ok(T10.lista.length && T10.lista.every(x => x.tipo === 'elegir' && x.opciones_n >= 2 && (x.elige || x.eligio)), '10 · todo lo que llega a Pruebas trae 2 o más opciones, y espera tu elección o ya la tiene (' + T10.lista.length + ')');
  ok(en10('pr:' + pa.id) && en10('pr:' + pd.id) && T10.lista.find(x => x.id === 'pr:' + pd.id).elige, '10 · la que abriste sin elegir sigue ahí hasta que elijas');
  ok(!en10('pr:' + pp.id) && !en10('pr:' + r2.id) && !en10('pr:' + pe.id), '10 · no salen: una de producto, una cerrada ni una que espera a la sesión');
  ok(en10('pv:' + SOLO3) && !en10('pv:' + SUELTO) && !en10('pv:protoSoloUna1234') && !en10('pv:protoSaltado1234') && !en10('pv:protoIlegible123'), '10 · un prototipo solo sale solo si trae A · B… para escoger');
  ok([pp.id, r2.id, pe.id].every(id => H10.lista.some(x => x.id === 'pr:' + id && x.elige === false)) && H10.lista.some(x => x.id === 'pv:' + SUELTO), '10 · nada se borra: las demás siguen en el Historial entero');
  ok(PJ.pruebas.every(x => en10('pr:' + x.id)), '10 · pruebas_para_juan nunca trae una que la pantalla no muestra (el mismo filtro)');
  /* Descartada con su motivo: sale de la pantalla y de pruebas_para_juan, sigue en el Archivo y vuelve si cambia. Decisión 208 (docs/decisiones/208-descartar-una-prueba-con-su-motivo.md) */
  R('pvNotaGuardar_("' + SOLO3 + '", { ts: Date.now(), de: "juan", tipo: "nota", texto: "No me sirve", descarta: true, cid: "nvd3" })'); esperar(3); R('phPvRenovar_()'); esperar(3);
  ok(!PANT().lista.some(x => x.id === 'pv:' + SOLO3) && (HIST().archivo.find(x => x.id === 'pv:' + SOLO3) || {}).archivada === 'descartada', '11 · un prototipo descartado sale de Pruebas y queda en el Archivo');
  PV_LISTA = PV_LISTA.map(f => f.id === SOLO3 ? Object.assign({}, f, { ts: Date.now() + 5000 }) : f); esperar(3); R('phPvRenovar_()'); esperar(3);
  ok(HIST().lista.some(x => x.id === 'pv:' + SOLO3), '11 · reemplazado después, vuelve');
  const antes10 = leidas; esperar(3); R('phPvRenovar_()'); esperar(3); PANT();
  ok(leidas - antes10 <= 1, '10 · cada prototipo se lee una sola vez (queda anotado en pv_opciones); solo el que falló se intenta otra vez');
  ctx.OL_ = [{ id: SOLO3, ts: 1000 }]; ok(JSON.stringify(R('phOpcionesPv_(OL_, "{}", -1)')) === '{}' && R('phOpcionesPv_(OL_, "{}", 1000)')[SOLO3] === 3, '10 · con el tiempo agotado no adivina: lo deja para la próxima vuelta');
  ok(['x.eligio = "B"', 'x.archivada = "mano"', 'x.opciones_n = 1', 'x.espera = "sesión"', 'x.estado = "cerrada"'].every(m => R('(function () { var x = { opciones_n: 2, estado: "por probar", espera: "Juan" }; if (!phEsperaEleccion_(x)) return true; ' + m + '; return phEsperaEleccion_(x); })()') === false), '10 · phEsperaEleccion_: contestada, archivada, de una sola opción, de la sesión o cerrada, no');
  const PHJ = fs.readFileSync(path.join(DIR, 'pruebahistorial.js'), 'utf8'), NOV = fs.readFileSync(path.join(RAIZ, 'js/sa-novedades.js'), 'utf8'), CLI = fs.readFileSync(path.join(RAIZ, 'js/alma-client.js'), 'utf8');
  ok((PHJ.match(/function phEsperaEleccion_\(/g) || []).length === 1 && /phEsperaEleccion_\(x\)/.test(fuente(PHJ, 'pruebasParaJuan_') || '') && /x\.elige = phEsperaEleccion_\(x\)/.test(PHJ) && /typeof x\.elige === "boolean"\) return x\.elige/.test(NOV), '10 · un solo filtro para la pantalla, pruebas_para_juan y el número de Novedades');
  ok((INI.match(/pruebasHistorial\(\{ todo: 1 \}\)/g) || []).length === 1 && !/todo: 1/.test(NAV) && /o && o\.todo \? \{ todo: 1 \}/.test(CLI), '10 · solo Novedades pide el Historial entero; el Centro de mando, nunca');
  ok(/case 'pruebas_para_juan': return json_\(pruebasParaJuan_\(\)\)/.test(COD), '8 · la acción pruebas_para_juan existe en el robot');
  ok(/pruebaEnlace_\('pr:' \+ m\.id\)/.test(fs.readFileSync(path.join(DIR, 'registro.js'), 'utf8')), '8 · proyecto_upsert arma su enlace con la misma función (pruebaEnlace_)');
}

if (fallo) { console.log('\nPlataforma de pruebas: algo de arriba falló. Arréglalo en apps-script/pruebahistorial.js, js/sa-nav.js (pvPruebas, revEs) o alma/inicio.html; en Pruebas solo entra lo que Juan puede elegir (phEsperaEleccion_) y una prueba terminada nunca se borra del historial.'); process.exit(1); }
console.log('\nPlataforma de pruebas: OK');

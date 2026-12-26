/* Pruebas guiadas (Juan, 26-nov-2026, #1063; apps-script/pruebaguiada.js), con hojas y caché de mentira. Revisa:
   1. proyecto_upsert se niega a guardar un «probar» suelto como «espera a Juan» o «listo» y dice qué hacer; «por probar»
      lleva su guion (2 a 6 pasos con haces y deberia); una prueba con una build más vieja no reemplaza a la nueva;
   2. las pruebas no cuentan: Pendientes las trae aparte (pruebas) y no entran al número, al arco ni a las tarjetas del
      registro; el Panel de Claudio tampoco las cuenta como «espera tu decisión»;
   3. la prueba guiada: empezar, cada paso (con un toque o con lo que oyó la voz), salir a medias y seguir donde quedó;
   4. al terminar: el registro junta solo las trazas de su ventana; todo «funcionó» la cierra sola («Probadas hoy»); un «no»
      o «algo raro» nunca la cierra y va a Claudio con el registro SOLO en lo privado (en lo público, el resumen sin notas);
      si todo funcionó, NO va a Claudio (Juan, 26-nov-2026: «A»);
   5. lo que oye: «funcionó», «no», «algo raro» y lo que dijo después;
   6. el Modo calle: «Alma, hagamos una prueba» elige una que no pide mirar la pantalla, va con la voz local (sin audio de
      ElevenLabs) y calleVoz no le pide audio;
   7. Claudio manda el guion al responder y vuelve como prueba (o como la de volver a probar si había fallado);
   8. banco de prueba (#1213): una prueba nueva se hace ahí mismo: sin «banco» o con un paso «en una llamada» o «caminando»,
      proyecto_upsert se niega y dice qué hacer; con banco, «Probar» lo entrega a la pantalla; las viejas sin banco siguen;
      con banco y otro estado que «por probar» (no saldría en Pruebas) también se niega.
   9. Pruebas v2 (#1220): guion.opciones (A · B · C) se valida; elegir guarda la elección (la última vale) y se niega a
      una opción que no existe; la nota (texto, foto o voz) queda como ajuste, la foto en una carpeta privada (sin
      compartir) y todo vuelve en anotaciones al empezar y en el registro; la pantalla trae la barra y las opciones.
   node .github/pruebas-guiadas.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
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
let pedidos = [];
Object.assign(ctx, {
  hojaCrear_: (n, cab) => hoja(n, cab), ssAlma_: () => ({ getSheetByName: n => HOJAS[n] || null }),
  candadoTomar_: () => () => {}, retQuitarRef_: () => {}, temaCerrar_: () => {}, pcSucio_: () => {},
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; }, getProperties: () => Object.assign({}, mem), getKeys: () => Object.keys(mem) }) },
  CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; }, getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; } }) },
  Utilities: { formatDate: (d, tz, f) => f === 'd' ? String(new Date(d).getDate()) : f === 'M' ? String(new Date(d).getMonth() + 1) : new Date(d).toISOString(), getUuid: () => 'u',
    computeDigest: (alg, s) => Array.from(Buffer.from(String(s))).slice(0, 16), base64EncodeWebSafe: x => Buffer.from(Array.isArray(x) ? x : String(x)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'), DigestAlgorithm: {}, Charset: {} },
  adminsOp_: () => [JUAN], esAdminPrincipal_: x => !!(x && x.principal), agPrincipal_: () => JUAN, retClave_: () => 'ret_xxxxjuanclave',
  paraClaudePrincipalSes_: ses => (ses && ses.email === 'juan@x' ? JUAN : null), vozWebAdmin_: ses => (ses && ses.email === 'juan@x' ? JUAN : null),
  opFilas_: () => [{ ts: new Date(Date.now() - 30000).toISOString(), de: 'yo', canal: 'app', texto: 'Alice, ¿qué hora es?' }, { ts: '2020-01-01T00:00:00Z', de: 'yo', canal: 'app', texto: 'de hace años' }],
  paraClaudeCrear_: (adm, inp) => { pedidos.push(inp); return { ok: true, issue: 'https://github.com/o/Hub-Spacioam/issues/9', micro: { id: inp.micro || 'mpnuevo1' } }; },
  pcRespuesta_: (acc, adm, v, armar) => armar(), pcDesarrollo_: () => ({ ok: true, lista: [] }), vigTarjetas_: () => [], vigFiltrar_: (t, l) => l
});
const U = b => { ctx.B_ = b; return R('regUpsert_(B_)'); };
const SES = { email: 'juan@x' };
const API = (que, b) => { ctx.B_ = b; ctx.Q_ = que; ctx.S_ = SES; return R('pruebaApi_(S_, Q_, B_)'); };
const GUION = { pasos: [{ haces: 'Con los AirPods puestos, di «Alice, ¿qué hora es?»', deberia: 'Alice contesta en menos de 2 segundos', donde: 'llamada', senal: 'voz_local turno' },
  { haces: 'Di «Alice, para»', deberia: 'Se calla al momento', donde: 'calle', senal: 'pasos de la app' }], necesita: 'AirPods', minutos: 3, build: '480' };
/* La prueba nueva, ahí mismo: su banco de prueba y pasos en la pantalla (#1213). */
const BANCO = 'bancoDePrueba123';
const GUION_B = { banco: BANCO, pasos: [{ haces: 'En el banco toca «Pregunta la hora» y escúchala', deberia: 'Alice contesta en menos de 2 segundos', donde: 'app', senal: 'voz_local turno' },
  { haces: 'Toca «Para»', deberia: 'Se calla al momento', donde: 'app', senal: 'pasos de la app' }], necesita: 'AirPods', minutos: 3, build: '480' };
/* Una prueba vieja, guardada antes del banco: se escribe directo en la hoja (proyecto_upsert ya no la acepta). */
const LEGADO = (id, g) => { ctx.G_ = g; R('var M_ = microFilasTodas_().filter(function (m) { return m.id === "' + id + '"; })[0]; M_.guion = pruebaGuion_(G_).guion; microGuardar_(M_);'); };

/* 1 · upsert */
let r = U({ nombre: 'Modo Alice', esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'listo', que_falta: 'Prueba de Juan con AirPods', quien_espera: 'Juan' });
ok(!r.ok && /por probar/.test(r.error) && /guion/.test(r.error), '1 · un «probar» suelto como «listo» se niega y dice que use «por probar» con su guion');
r = U({ nombre: 'Modo Alice', esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'espera a Juan', que_falta: 'Llamada de prueba de Juan' });
ok(!r.ok && /por probar/.test(r.error), '1 · y como «espera a Juan» también');
r = U({ nombre: 'Llave de Meta', estado: 'espera a Juan', que_falta: 'Decidir si se prueba con la llave nueva o la vieja', pregunta: '¿Probamos con la llave nueva o con la vieja?', opciones: ['Con la nueva', 'Con la vieja'] });
ok(r.ok, '1 · lo que pide decidir (aunque diga «prueba») sí queda como «espera a Juan»');
r = U({ nombre: 'Modo Alice', esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'por probar' });
ok(!r.ok && /guion/.test(r.error), '1 · «por probar» sin guion se niega');
r = U({ nombre: 'Modo Alice', esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'por probar', guion: { pasos: [{ haces: 'algo', deberia: '' }] } });
ok(!r.ok && /2 a 6/.test(r.error), '1 · el guion lleva de 2 a 6 pasos con haces y deberia');
r = U({ nombre: 'Modo Alice', esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'por probar', guion: GUION });
ok(!r.ok && /ahí mismo/.test(r.error) && /prueba_visual_subir/.test(r.error) && /banco-prueba\.html/.test(r.error) && /guion\.banco/.test(r.error), '8 · una prueba nueva sin banco se niega y dice cómo armarlo (plantilla, prueba_visual_subir, guion.banco)');
r = U({ nombre: 'Modo Alice', esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'por probar', guion: Object.assign({}, GUION, { banco: BANCO }) });
ok(!r.ok && /paso 1 pide salir de la pantalla/.test(r.error) && /simúlalo en el banco/.test(r.error) && /conversaciones de ejemplo/.test(r.error), '8 · un paso «en una llamada» o «caminando» se niega: se simula en el banco con conversaciones de ejemplo');
r = U({ nombre: 'Modo Alice', esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'por probar', guion: Object.assign({}, GUION_B, { banco: '../x"><script>' }) });
ok(!r.ok && /guion\.banco/.test(r.error), '8 · un banco que no es un id limpio no cuenta');
r = U({ nombre: 'Efectos', esfera: 'Propósito', area: 'Spacio AM', estado: 'espera a Juan', que_falta: 'Juan elige A, B o C', guion: GUION_B });
ok(!r.ok && /por probar/.test(r.error) && /Pruebas/.test(r.error), '8 · una prueba con banco guardada como «espera a Juan» se niega: no saldría en Pruebas');
r = U({ nombre: 'Modo Alice', esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'por probar', guion: GUION_B });
ok(r.ok && r.proyecto.estado === 'por probar' && r.proyecto.quien_espera === 'Juan' && /Probarlo \(2 pasos\)/.test(r.proyecto.que_falta), '1 · «por probar» con su guion: espera a Juan y dice cuántos pasos');
const ALICE = r.id;
const malB = U({ id: ALICE, guion: Object.assign({}, GUION_B, { build: '470' }) });
ok(!malB.ok && /build más nueva/.test(malB.error), '1 · una prueba con una build más vieja no reemplaza a la nueva');
LEGADO(ALICE, GUION);   // «Modo Alice» queda como una prueba de antes del banco (con AirPods, en una llamada y caminando)
r = U({ nombre: 'Registro de proyectos', esfera: 'Propósito', area: 'Spacio AM › Hub', estado: 'por probar',
  guion: { banco: BANCO, pasos: [{ haces: 'Abre alma/proyectos.html', deberia: 'Ves los proyectos por esfera', donde: 'pagina' }, { haces: 'Toca uno', deberia: 'Se abre su historial', donde: 'pagina' }] } });
const REG = r.id;

/* 2 · no cuentan */
ctx.S_ = SES; const P = R('pendientesTodo_(S_, "")');
/* Decisión 075: a Pendientes solo llegan las de elegir; estas dos son de producto (sin opciones). Su camino (Claudio,
   «algo raro», Probadas hoy) se revisa en pruebaTarjetas_, que sigue armándolas para la vista Pruebas. */
const PT = () => R('pruebaTarjetas_(paraClaudePrincipalSes_(S_))');
ok(P.ok && P.pruebas && P.pruebas.total === 0, '2 · Pendientes no trae pruebas de producto (Decisión 075)');
const PT0 = PT(); P.pruebas = PT0;
ok(PT0.total === 2 && PT0.lista.every(p => p.estado === 'por probar'), '2 · las pruebas van aparte (pruebaTarjetas_: total = 2)');
ok(P.total === 1 && P.atencion.length === 1 && P.atencion[0].titulo === 'Llave de Meta', '2 · y no entran al número: solo cuenta lo que pide un sí');
ok(P.areas.every(z => z.total === P.atencion.filter(x => x.area === z.k).length), '2 · ni al arco de esferas');
const al = P.pruebas.lista.find(p => p.proyecto_id === ALICE);
ok(al && al.ruta && / › /.test(al.ruta.texto) && al.proyecto === al.ruta.subproyecto && al.pasos === 2 && /2 pasos · en una llamada · caminando · AirPods/.test(al.linea), '2 · cada prueba con su Proyecto › Subproyecto (nunca la esfera), cuántos pasos, dónde y qué se necesita (' + (al && al.ruta && al.ruta.texto) + ')');
ok(P.proyectos && P.proyectos.length && P.atencion.every(x => x.ruta && x.ruta.k), '2 · Pendientes trae cada cosa con su ruta y la lista de proyectos para agrupar');
ctx.A_ = JUAN; ok(R('regResumen_(A_)').espera === 1 && R('regResumen_(A_)').por_probar === 2, '2 · el Panel de Claudio no las cuenta como «espera tu decisión»');
const nav = fs.readFileSync(path.join(DIR, '..', 'js', 'sa-nav.js'), 'utf8');
ok(/AL\.pend = \[\]\.concat\(r\.atencion \|\| \[\], r\.leer \|\| \[\], r\.listo \|\| \[\]\)/.test(nav), '2 · el globo de Pendientes cuenta atención, leer y listo (las pruebas no)');

/* 3 · la prueba guiada */
mem['ANILLO_APP_xxxxjuanclave'.replace('xxxx', '')] = '[]';
let e = API('empezar', { id: 'pr:' + ALICE, aparato: 'iPhone', build: '481' });
ok(e.ok && e.prueba.pasos.length === 2 && e.prueba.paso === 0 && /^Paso 1 de 2\. Con los AirPods puestos/.test(e.decir) && /dime si funcionó\.$/.test(e.decir) && !/Debería/.test(e.decir), '3 · «Probar» trae el guion y lo que dice Alma en el paso 1');
ok(e.prueba.banco === '', '8 · una prueba vieja sin banco sigue como antes (la pantalla de siempre)');
const PID = e.prueba.id;
ok(HOJAS.ALMA_PRUEBAS && HOJAS.ALMA_PRUEBAS.rows.length === 2, '3 · la prueba queda en la hoja privada ALMA_PRUEBAS');
let p = API('paso', { prueba_id: PID, i: 0, dicho: 'mmm a ver' });
ok(p.ok && p.entendido === false && /Funcionó, no o algo raro/.test(p.decir), '3 · si no entiende, pregunta otra vez');
p = API('paso', { prueba_id: PID, i: 0, respuesta: 'funciono' });
ok(p.ok && p.siguiente === 1 && /^Paso 2 de 2/.test(p.decir), '3 · «Funcionó» con un toque pasa al paso 2');
let t = API('terminar', { prueba_id: PID, salir: true });
ok(t.ok && t.medias && t.paso === 1, '3 · se puede salir a medias');
const P2 = PT().lista.find(x => x.proyecto_id === ALICE);
ok(P2 && P2.medias && /quedó en el paso 2/.test(P2.linea), '3 · y la tarjeta dice dónde quedó');
e = API('empezar', { id: ALICE });
ok(e.ok && e.prueba.id === PID && e.prueba.paso === 1 && /^Seguimos donde quedaste\. Paso 2 de 2/.test(e.decir), '3 · al volver sigue donde quedó');

/* 4 · terminar: falla */
cache.voz_traza = JSON.stringify([{ t: new Date().toISOString(), h: 'secretaria', ms: 900 }, { t: '2020-01-01T00:00:00Z', h: 'vieja' }]);
p = API('paso', { prueba_id: PID, i: 1, dicho: 'algo raro' });
ok(p.ok && p.pide_nota && /Qué pasó/.test(p.decir), '4 · «algo raro» sin más pide qué pasó');
p = API('paso', { prueba_id: PID, i: 1, dicho: 'algo raro, se calló pero tardó como tres segundos' });
ok(p.ok && p.fin && p.respuesta === 'raro' && /tardó como tres segundos/.test(p.nota), '4 · con lo que pasó, queda anotado');
pedidos = [];
t = API('terminar', { prueba_id: PID });
ok(t.ok && t.cerrada === false && /1 de 2 pasos funcionaron; el paso 2 salió raro/.test(t.resumen), '4 · el resumen: «1 de 2 pasos funcionaron; el paso 2 salió raro»');
const x = R('pruebaLeer_("' + PID + '")'), reg = JSON.parse(x.registro);
ok(reg.voz_traza.length === 1 && reg.chat.length === 1 && reg.chat[0].texto.indexOf('Alice') >= 0, '4 · el registro junta solo las trazas de su ventana de tiempo');
ok(pedidos.length === 1, '4 · va a Claudio al terminar');
const ped = pedidos[0], publico = [ped.titulo, ped.que_quiere, ped.resumen].join(' ');
ok(publico.indexOf('tardó como tres segundos') < 0 && publico.indexOf('Alice, ¿qué hora es?') < 0 && /el paso 2 salió raro/.test(ped.resumen), '4 · lo público (issue) lleva el resumen sin notas ni trazas');
ok(/Registro de la prueba \(privado/.test(ped.privado) && ped.privado.indexOf('tardó como tres segundos') >= 0 && ped.privado.indexOf('secretaria') >= 0, '4 · el registro completo va solo en lo privado (la instrucción)');
const pq = JSON.parse(ped.que_quiere);
ok(['rol', 'tarea', 'contexto', 'pasos', 'restricciones', 'formato_de_respuesta'].every(k => pq[k]) && /Une tú tu PR/.test(pq.restricciones.join(' ')), '4 · el pedido a Claudio va en JSON y lo une Claudio con sus reglas (Decisión 212)');
const P3 = PT().lista.find(x => x.proyecto_id === ALICE);
ok(P3 && P3.estado === 'revisa' && P3.linea === 'Algo raro en el paso 2 · Claudio lo revisa', '4 · un «algo raro» nunca la cierra: «Algo raro en el paso 2 · Claudio lo revisa»');
const pc = fs.readFileSync(path.join(DIR, 'paraclaude.js'), 'utf8');
ok(/var instruccion = cuerpo \+ \(pantalla \? '\\n\\n' \+ pantalla : ''\) \+ \(privado \?/.test(pc) && !/cuerpo[^;\n]*privado[^;\n]*paraClaudeIssue_|cuerpo \+= privado/.test(pc), '4 · paraClaudeCrear_ pone lo privado en la instrucción, nunca en el issue');

/* 4 · terminar: todo funcionó → se cierra sola */
e = API('empezar', { id: REG });
ok(e.ok && e.prueba.banco === BANCO, '8 · con banco, «Probar» entrega el banco a la pantalla');
API('paso', { prueba_id: e.prueba.id, i: 0, respuesta: 'funciono' });
API('paso', { prueba_id: e.prueba.id, i: 1, dicho: 'sí funcionó' });
pedidos = [];
t = API('terminar', { prueba_id: e.prueba.id });
ok(t.ok && pedidos.length === 0 && t.claudio === null && R('pruebaLeer_("' + e.prueba.id + '")').claudio === 'no va: todo funcionó', '4 · todo «funcionó»: el registro NO va a Claudio (solo cuando falla)');
const P4 = PT();
ok(t.ok && t.cerrada && !P4.lista.some(x => x.proyecto_id === REG) && P4.probadas.some(x => x.proyecto_id === REG && x.linea === 'Funcionó · cerrada sola'), '4 · todo «funcionó»: se cierra sola y pasa a «Probadas hoy»');
ctx.B_ = { quien_espera: 'Juan' }; const lis = R('regListarRobot_(B_)');
ok(!lis.proyectos.some(x => x.id === REG), '4 · y sale de los abiertos del registro (cerrado)');

ok(U({ id: ALICE, estado: 'cerrado', nota: 'se cierra a mano' }).ok && !PT().lista.some(x => x.proyecto_id === ALICE), '4 · una prueba que falló y luego se cierra a mano ya no sale en Pruebas');
U({ id: ALICE, estado: 'por probar' });

/* 5 · lo que oye */
const oido = s => { ctx.T_ = s; return R('pruebaOido_(T_)'); };
ok(oido('Funcionó').respuesta === 'funciono' && oido('no').respuesta === 'no' && oido('No funcionó, se quedó callada').nota === 'se quedó callada', '5 · «funcionó», «no» y lo que dijo después');
ok(oido('Sí funcionó pero tardó 5 segundos').respuesta === 'raro' && oido('Raro, habló dos veces').nota === 'habló dos veces' && oido('a ver') === null, '5 · «funcionó pero…» es algo raro; lo que no es respuesta no cuenta');

/* 6 · Modo calle */
const prevPed = pedidos.length;
r = U({ nombre: 'Solo pantalla', esfera: 'Propósito', area: 'Spacio AM › Hub', estado: 'por probar', guion: { banco: BANCO, pasos: [{ haces: 'Abre la página', deberia: 'Se ve', donde: 'pagina' }, { haces: 'Toca', deberia: 'Abre', donde: 'app' }] } });
ctx.D_ = 'Alma, hagamos una prueba'; let c = R('pruebaCalle_(A_, D_)');
ok(c && /piden mirar la pantalla: esta, mejor con la app abierta/.test(c.hablar), '6 · si las que hay piden mirar la pantalla, lo dice y no la empieza');
r = U({ nombre: 'Despedida única', esfera: 'Propósito', area: 'Spacio AM › Alma', estado: 'por probar', guion: GUION_B });
LEGADO(r.id, { pasos: [{ haces: 'Llama a Alma y despídete', deberia: 'Se despide una sola vez', donde: 'llamada' }, { haces: 'Cuelga y vuelve a llamar', deberia: 'Saluda una vez', donde: 'calle' }] });   // una vieja, de antes del banco
c = R('pruebaCalle_(A_, D_)');
ok(c && /^Prueba de Despedida única\. Paso 1 de 2\. Llama a Alma y despídete\. Debería pasar: Se despide una sola vez\. Luego dime: Alma, funcionó, no o algo raro\.$/.test(c.hablar), '6 · «hagamos una prueba» elige una que no pide pantalla, dice el paso y cómo responder');
ctx.D_ = 'funcionó'; c = R('pruebaCalle_(A_, D_)');
ok(c && /^Paso 2 de 2/.test(c.hablar), '6 · «Alma, funcionó» pasa al siguiente');
ctx.D_ = '¿quién llega hoy?'; ok(R('pruebaCalle_(A_, D_)') === null, '6 · otra cosa sigue el camino de siempre');
const calle = fs.readFileSync(path.join(DIR, 'calle.js'), 'utf8');
ok(/pruebaCalle_\(adm, dicho\)/.test(calle) && /voz_local: true[^\n]*return|return \{ ok: true, hablar: pgC\.hablar, conversar: false, voz_local: true/.test(calle), '6 · calle_ responde la prueba sin la IA, con la voz local y sin audio de ElevenLabs');
ctx.D_ = 'Paso 2 de 2. x'; R('pruebaFraseLocal_("Hola prueba")');
ok(/pruebaFraseEsLocal_\(texto\)\) return \{ ok: false, error: 'sin audio'/.test(calle) && R('pruebaFraseEsLocal_("Hola prueba")') === true && R('pruebaFraseEsLocal_("otra frase")') === false, '6 · calleVoz no le pide audio a ElevenLabs para lo que dijo una prueba');

/* 7 · el guion de Claudio */
ctx.B_ = { pasos: [{ haces: 'Di Alice, para', deberia: 'Se calla', donde: 'calle' }, { haces: 'Di Alice, sigue', deberia: 'Sigue', donde: 'calle' }] };
R('var MA_ = microFilasTodas_().filter(function (m) { return m.id === "' + ALICE + '"; })[0]; pruebaGuionDeClaudio_(MA_, B_); microGuardar_(MA_);');
const ma = R('microFilasTodas_().filter(function (m) { return m.id === "' + ALICE + '"; })[0]');
ok(ma.prueba && ma.prueba.estado === 'fallo' && ma.prueba.nuevo_guion && ma.prueba.nuevo_guion.pasos.length === 2, '7 · si la prueba había fallado, el guion de Claudio es el de volver a probar');
const mp = fs.readFileSync(path.join(DIR, 'microproyectos.js'), 'utf8');
ok(/manda «guion»/.test(mp) && /pruebaGuionDeClaudio_\(m, b\.guion\)/.test(mp) && /guion: b\.guion/.test(pc), '7 · Claudio sabe mandar el guion al responder y el Hub lo guarda');
const voz = String(a.voz[0]);
ok(!/prueba guiada|pruebaEmpezar|Funcionó, no o algo raro/i.test(voz), '7 · el prompt de voz no crece: el guion es un dato');

/* 9 · Pruebas v2 (#1220): elegir y anotar ahí mismo */
ok(U({ nombre: 'Opciones malas', esfera: 'Propósito', area: 'Spacio AM › Hub', estado: 'por probar', guion: Object.assign({}, GUION_B, { opciones: [{ grupo: 'menu', opciones: ['A'] }] }) }).ok === false, '9 · un grupo de opciones con una sola opción se niega');
r = U({ nombre: 'Efectos A B C', esfera: 'Propósito', area: 'Spacio AM › Hub', estado: 'por probar', guion: Object.assign({}, GUION_B, { opciones: [{ grupo: 'menu', titulo: 'Menú', opciones: ['A · Se desliza', 'B · Se ilumina', 'C · Gajos'] }, { grupo: 'rueda', titulo: 'Rueda', opciones: [{ k: 'A', t: 'Centro' }, { k: 'B', t: 'Esquina' }] }] }) });
const EF = r.id;
let em = API('empezar', { id: EF });
ok(r.ok && em.ok && em.prueba.opciones.length === 2 && em.prueba.opciones[0].opciones[1].k === 'B' && em.prueba.opciones[0].opciones[1].t === 'Se ilumina', '9 · «A · Se desliza» se guarda como { k, t } y llega al empezar');
ok(API('elegir', { proyecto_id: EF, grupo: 'menu', opcion: 'Z' }).ok === false && API('elegir', { proyecto_id: EF, grupo: 'otro', opcion: 'A' }).ok === false, '9 · elegir se niega a una opción o un grupo que no existen');
API('elegir', { proyecto_id: EF, grupo: 'menu', opcion: 'C' });
let el9 = API('elegir', { proyecto_id: EF, grupo: 'menu', opcion: 'A' });
ok(el9.ok && el9.anotaciones.eleccion.menu.k === 'A' && /Eligió Menú: A · Se desliza/.test(el9.texto), '9 · elegir guarda; la última elección del grupo es la que vale');
ok(API('nota', { proyecto_id: EF }).ok === false, '9 · una nota vacía se niega y dice qué mandar');
let nt = API('nota', { proyecto_id: EF, texto: 'Que el menú se ilumine un poco más lento' });
ok(nt.ok && nt.anotaciones.notas.length === 1 && nt.nota.texto === 'Que el menú se ilumine un poco más lento', '9 · la nota de texto queda como ajuste del proyecto');
const creados = [], compartidos = [];
Object.assign(ctx, { DriveApp: { getFolderById: () => { throw new Error('no'); }, createFolder: n => ({ getId: () => 'carpeta1', createFile: bl => { creados.push(bl); return { getId: () => 'arch' + creados.length, setSharing: () => compartidos.push(1) }; } }), Access: {}, Permission: {} } });
ctx.Utilities.newBlob = (bytes, mime, nombre) => ({ bytes, mime, nombre }); ctx.Utilities.base64Decode = x => Buffer.from(x, 'base64');
let fo = API('nota', { proyecto_id: EF, foto: Buffer.from('jpg').toString('base64'), foto_mime: 'image/jpeg' });
ok(fo.ok && creados.length === 1 && !compartidos.length && fo.nota.adjunto.mime === 'image/jpeg' && fo.nota.texto === 'Foto' && mem.PRUEBA_NOTAS_CARPETA_ID === 'carpeta1', '9 · la foto va a la carpeta privada (sin compartir) y queda como ajuste');
ok(API('nota', { proyecto_id: EF, foto: 'eHg=', foto_mime: 'application/pdf' }).ok === false, '9 · solo fotos o notas de voz');
let vz = API('nota', { proyecto_id: EF, texto: 'Me gusta la B', voz: true, audio: 'eHg=', audio_mime: 'audio/mp4;codecs=mp4a' });
ok(vz.ok && vz.nota.voz && vz.nota.adjunto.mime === 'audio/mp4', '9 · la nota de voz guarda el audio y lo que dijo');
let dh = API('elegir', { proyecto_id: EF, grupo: 'menu', opcion: '' });
ok(dh.ok && !dh.anotaciones.eleccion.menu, '9 · «Deshacer» (opción vacía) deja la pregunta sin elegir');
API('elegir', { proyecto_id: EF, grupo: 'menu', opcion: 'A' });
em = API('empezar', { id: EF });
ok(em.prueba.anotaciones.notas.length === 3 && em.prueba.anotaciones.eleccion.menu.k === 'A', '9 · al volver a la prueba trae sus notas y la elección');
ok(R('microAjustesJson_(microFilasTodas_().filter(function (m) { return m.id === "' + EF + '"; })[0].ajustes)').indexOf('"tipo":"eleccion"') >= 0, '9 · el ajuste guardado conserva tipo, grupo y opción');
/* 10 · Descartar con su motivo. Decisión 208 (docs/decisiones/208-descartar-una-prueba-con-su-motivo.md) */
ok(API('nota', { proyecto_id: EF, descarta: 1 }).ok === false && API('nota', { proyecto_id: EF, descarta: 1, foto: 'eHg=', foto_mime: 'image/jpeg' }).ok === false && API('empezar', { id: EF }).ok, '10 · sin motivo (o solo con una foto) no se descarta');
const de10 = API('nota', { proyecto_id: EF, descarta: 1, texto: 'Ya no hace falta', cid: 'nvd1' }), m10 = () => R('microFilasTodas_().filter(function (m) { return m.id === "' + EF + '"; })[0]');
ok(de10.ok && API('nota', { proyecto_id: EF, descarta: 1, texto: 'Ya no hace falta', cid: 'nvd1' }).repetida, '10 · con su motivo sí, y un reintento no lo guarda dos veces');
ok(m10().quien_espera === 'sesión' && /Juan descartó la prueba\. Su motivo: «Ya no hace falta»/.test(m10().que_falta), '10 · la sesión recibe el motivo');
ok(!R('pruebaTarjetas_({ email: "juan@x" })').lista.some(x => x.proyecto_id === EF) && !API('empezar', { id: EF }).ok, '10 · sale de Pendientes y ya no se empieza');
{ const t0 = Date.now(); while (Date.now() - t0 < 1100); }
ctx.pruebaTranscribir_ = () => ''; ctx.DriveApp.getFileById = () => ({ getBlob: () => null });
ok(R('pruebaDescartada_([{ ts: 5, descarta: true }], 6)') === false && R('pruebaDescartada_([{ ts: 7, descarta: true }], 6)') === true && R('pruebaDescartada_([{ ts: 7 }], 6)') === false, '10 · si la prueba cambia después, vuelve; una nota normal no descarta');
ok(API('nota', { proyecto_id: EF, descarta: 1, audio: 'eHg=', audio_mime: 'audio/mp4', transcribir: true, nota_voz: true }).ok, '10 · una nota de voz vale como motivo aunque no se entienda el texto');
const ui = fs.readFileSync(path.join(__dirname, '..', 'js', 'sa-prueba.js'), 'utf8'), ini = fs.readFileSync(path.join(__dirname, '..', 'alma', 'inicio.html'), 'utf8');
ok(/function pintarChat\(\)/.test(ui) && /function pintarOpciones\(gr\)/.test(ui) && /m\.que === "elegir"/.test(ui) && /api\.nota\(/.test(ui) && /api\.elegir\(/.test(ui), '9 · la pantalla trae la barra de chat, las opciones y oye la opción que se toca dentro del banco');
ok(/nota: ALMA\.pruebaNota/.test(ini) && /elegir: ALMA\.pruebaElegir/.test(ini) && /pruebaNota/.test(fs.readFileSync(path.join(__dirname, '..', 'js', 'alma-client.js'), 'utf8')), '9 · inicio.html le pasa nota y elegir a la prueba');

if (fallo) process.exit(1);
console.log('Pruebas guiadas: OK.');

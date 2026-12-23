/* Registro de proyectos (apps-script/registro.js; Juan, 24-nov-2026: «Quiero un listado en conjunto de proyectos donde
   tanto tú como Claudio sepan dónde están los archivos y qué falta»), con una hoja de mentira. Revisa:
   1. una sola hoja: ALMA_MICROPROYECTOS con las columnas nuevas (una hoja vieja se alarga sin perder filas);
   2. proyecto_upsert crea o actualiza (por id o por nombre), nunca borra y deja una línea en el historial; valida esfera,
      estado y quién espera; los enlaces cortos («Hub #994») se vuelven su enlace;
   3. nada personal: correos, teléfonos, códigos de reserva y llaves se rechazan;
   4. lo de Claudio de la app llena solo esfera, área, qué falta y quién espera (Claudio pregunta → espera a Juan), y las
      filas de las sesiones no entran a lo de Claudio (microFilas_, microAbiertos_);
   5. proyectos_listar filtra (abiertos, esfera, quien_espera, origen);
   6. Claudio ve los dos orígenes en claudio_estado sin texto nuevo en el prompt de voz;
   7. la vista agrupa por Proyecto › Subproyecto (proyectoruta.js; nunca por esfera) con «Esperan tu decisión» primero,
      solo el administrador principal; proyecto_upsert acepta ruta (o proyecto y subproyecto) y la esfera es opcional;
   8. Pendientes: una tarjeta por proyecto de una sesión que espera a Juan, sin duplicar las de microproyecto; responder
      y «Ya está» van al proyecto;
   9. el Panel de Claudio (A) trae el cuadro y la página existe;
  10. micro_estado: una sesión deja un microproyecto de Claudio de la app cerrado (con motivo) o esperando a Juan
      (pregunta con opciones que salen como botones en Pendientes); nunca borra y deja historial.
  una pregunta con opciones no se contesta con un «Sí» suelto: el Registro pinta las opciones y pendResponder_ se niega (14-dic-2026).
  11. tarjetas inteligentes (15-dic-2026): cada tarjeta trae su tipo (decidir, revisar, desbloquear, probar, informativo,
      en marcha, hecho) y sus botones salen de él; proyecto_upsert se niega a «espera a Juan» sin pregunta y opciones,
      pasos o qué revisar, y a «listo» que espera a Juan; lo hecho sale de la lista; las cuentas de arriba; la limpieza
      (proyectos_limpiar) primero cuenta y solo archiva lo claramente terminado, con motivo y sin borrar.
   node .github/registro-proyectos.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const { armar } = require('./prompts-armados.js');
const a = armar(DIR), ctx = a._ctx, R = c => vm.runInContext(c, ctx);
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');

/* La hoja de mentira: empieza con la cabecera vieja (17 columnas) y un microproyecto de antes. */
const CAB_VIEJA = ['id', 'nombre', 'estado', 'creado', 'actualizado', 'quien', 'issue', 'pr', 'rama', 'sesion', 'ajustes', 'ultima_pregunta', 'opciones', 'parte', 'unido', 'nivel', 'tema_id'];
function hojaFalsa(cab) {
  const rows = [cab.slice()];
  return { rows, getLastRow: () => rows.length, getLastColumn: () => Math.max(...rows.map(r => r.length)),
    getRange: (r, c, nr, nc) => { nr = nr || 1; nc = nc || 1; return {
      getValues: () => { const o = []; for (let i = 0; i < nr; i++) { const row = rows[r - 1 + i] || []; o.push(Array.from({ length: nc }, (_, j) => row[c - 1 + j] === undefined ? '' : row[c - 1 + j])); } return o; },
      setValues: v => v.forEach((vr, i) => { rows[r - 1 + i] = rows[r - 1 + i] || []; vr.forEach((x, j) => { rows[r - 1 + i][c - 1 + j] = x; }); }),
      setValue: x => { rows[r - 1] = rows[r - 1] || []; rows[r - 1][c - 1] = x; } }; },
    appendRow: v => rows.push(v.slice()) };
}
const AHORA = Date.now();
const H = hojaFalsa(CAB_VIEJA);
H.appendRow(['mpviejo1', 'Botón de facturas', 'Claude pregunta', AHORA - 86400000, AHORA - 3600000, 'juan@x', 'https://github.com/o/Hub-Spacioam/issues/40', '', '', '',
  JSON.stringify([{ ts: AHORA - 86400000, de: 'juan', texto: 'Un botón de facturas' }]), '¿Por propiedad o por día?', JSON.stringify(['Por propiedad', 'Por día']), 1, '', 'complejo', '']);
const JUAN = { email: 'juan@x', nombre: 'Juan Prueba', principal: true, tels: ['50211110000'] };
const ANA = { email: 'ana@x', nombre: 'Ana', principal: false, tels: ['50222220000'] };
let mem = {};
Object.assign(ctx, {
  hojaCrear_: () => H, candadoTomar_: () => () => {}, retQuitarRef_: () => {}, temaCerrar_: () => {}, temaActualId_: () => '', temaCrear_: () => ({ id: '' }),
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; }, getKeys: () => Object.keys(mem) }) },
  adminsOp_: () => [JUAN, ANA], esAdminPrincipal_: x => !!(x && x.principal),
  vozWebAdmin_: ses => (ses && ses.email === 'juan@x' ? JUAN : ses && ses.email === 'ana@x' ? ANA : null),
  paraClaudePrincipalSes_: ses => (ses && ses.email === 'juan@x' ? JUAN : null),
  prsAbiertos_: () => [], escalarEntregas_: () => [], claudioAccPendientes_: () => [], paraClaudePrInfo_: () => null
});
ctx.B_ = null; const U = b => { ctx.B_ = b; return R('regUpsert_(B_)'); };
const L = b => { ctx.B_ = b || {}; return R('regListarRobot_(B_)'); };

/* 1. Una sola hoja, con las columnas nuevas */
const cab = R('MICRO_CAB_');
ok(['esfera', 'area', 'origen', 'que_falta', 'quien_espera', 'donde', 'estado', 'actualizado'].every(k => cab.indexOf(k) >= 0), '1. ALMA_MICROPROYECTOS tiene esfera, area, origen, que_falta, quien_espera y donde (estado y actualizado ya estaban)');
ok(cab.slice(0, CAB_VIEJA.length).join() === CAB_VIEJA.join(), '1. las columnas nuevas van al final: las de siempre no se mueven');
R('microHoja_()');
ok(H.rows[0].length === cab.length && H.rows.length === 2, '1. una hoja vieja se alarga (cabecera nueva) sin perder la fila que tenía');
ok(!/hojaCrear_\('ALMA_PROYECTOS/.test(fs.readFileSync(path.join(DIR, 'registro.js'), 'utf8')), '1. no hay otra hoja: el registro es la de los microproyectos');

/* 2. proyecto_upsert */
let r = U({ nombre: 'Despedida única', esfera: 'proposito', area: 'Spacio AM > Alma', estado: 'listo', que_falta: 'Confirmar el build 429', quien_espera: 'Claudio', donde: 'alma-app #176 #178, Hub #995', nota: 'Listo en el build 429' });
ok(r.ok && r.creado && /^pj/.test(r.id), '2. crea un proyecto nuevo de la sesión');
const p1 = r.proyecto;
ok(p1.esfera === 'Propósito' && p1.area === 'Spacio AM › Alma' && p1.origen === 'sesion_claude_code' && p1.estado === 'listo' && p1.quien_espera === 'Claudio', '2. con su esfera, área, origen, estado y quién espera');
ok(p1.donde.map(d => d.t).join(',') === 'App #176,App #178,Hub #995' && /github\.com\/jforce15-coder\/alma-app\/issues\/176$/.test(p1.donde[0].url), '2. «alma-app #176 #178, Hub #995» se vuelven sus enlaces de GitHub');
const filas0 = H.rows.length;
r = U({ nombre: 'despedida unica', estado: 'unido', donde: 'https://claude.ai/artifact/abc123' });
ok(r.ok && !r.creado && r.id === p1.id && H.rows.length === filas0, '2. el mismo nombre (sin acentos) actualiza, no crea otro');
ok(r.proyecto.estado === 'unido' && r.proyecto.donde.length === 4 && r.proyecto.que_falta === 'Confirmar el build 429', '2. lo que no se manda se queda y los enlaces se suman');
ctx.ID_ = p1.id;
const aj = R('microFilasTodas_().filter(function (m) { return m.id === ID_; })[0].ajustes');
ok(aj.length === 2 && aj.every(x => x.de === 'sesion') && /Creado/.test(aj[0].texto) && /estado: unido/.test(aj[1].texto), '2. cada cambio deja una línea en el historial (de la sesión)');
r = U({ id: p1.id, estado: 'cerrado' });
ok(r.ok && H.rows.length === filas0 && H.rows.some(x => x[0] === p1.id), '2. por id también; cerrar no borra la fila');
ok(U({ id: p1.id }).sin_cambios === true, '2. sin cambios no ensucia el historial');
ok(!U({ nombre: 'X', esfera: 'Trabajo' }).ok && !U({ nombre: 'X', estado: 'casi' }).ok && !U({ nombre: 'X', quien_espera: 'Pedro' }).ok && !U({}).ok, '2. esfera, estado o quién espera no válidos (o sin nombre) no se guardan');
ok(!U({ id: 'pjnoexiste' }).ok, '2. un id que no existe no crea nada');
ok(!/deleteRow|deleteRows|clearContent|\.clear\(/.test(fs.readFileSync(path.join(DIR, 'registro.js'), 'utf8')), '2. registro.js nunca borra filas');

/* 3. Nada personal */
const antes = H.rows.length;
ok(!U({ nombre: 'Llamar a ana@correo.com', esfera: 'Relaciones' }).ok, '3. un correo se rechaza');
ok(!U({ nombre: 'Prueba', que_falta: 'llamar al +502 5555 1234' }).ok && !U({ nombre: 'Prueba', que_falta: 'llamar al 5555 1234' }).ok, '3. un teléfono se rechaza');
ok(!U({ nombre: 'Huésped HM4K2Q9XAB' }).ok && !U({ nombre: 'Llave', nota: 'la llave es sk-abcdefghijklmnop1234' }).ok, '3. un código de reserva o una llave se rechazan');
ok(H.rows.length === antes, '3. y no queda nada en la hoja');
ok(U({ nombre: 'Guía de camino 3D', esfera: 'Propósito', area: 'Personal', estado: 'listo', que_falta: 'etiquetas en la 3D; build 429', donde: 'https://claude.ai/artifact/9mU89WZK9auYGEqr5wwaxC, docs/specs/alma-orquestadora.md' }).ok, '3. builds, números de PR, artifacts y rutas del repo sí pasan');

/* 4. Claudio de la app */
R("var M0 = microFilasTodas_().filter(function (m) { return m.id === 'mpviejo1'; })[0]; microGuardar_(M0);");
const v = R("regVista_(microFilasTodas_().filter(function (m) { return m.id === 'mpviejo1'; })[0])");
const fv = H.rows.filter(x => x[0] === 'mpviejo1')[0];
ok(fv[cab.indexOf('origen')] === 'app_claudio' && fv[cab.indexOf('esfera')] === 'Propósito' && fv[cab.indexOf('quien_espera')] === 'Juan' && /Por propiedad o por día/.test(fv[cab.indexOf('que_falta')]), '4. al guardar un microproyecto se llenan solos origen, esfera, quién espera y qué falta');
ok(v.estado === 'espera a Juan' && v.quien_espera === 'Juan' && v.donde[0].t === 'Hub #40', '4. Claudio pregunta → espera a Juan, con su issue como enlace');
const der = s => { ctx.E_ = s; return R("regEstadoApp_({ estado: E_, ultima_pregunta: '' })"); };
ok(der(R('MICRO_ESTADOS_.listo')).estado === 'listo' && der(R('MICRO_ESTADOS_.trabajo')).estado === 'en trabajo' && der(R('MICRO_ESTADOS_.unido')).estado === 'unido' &&
  R("regEstadoApp_({ estado: MICRO_ESTADOS_.pregunta, ultima_pregunta: 'Claudio no pudo: falta la llave' }).estado") === 'bloqueado', '4. listo para unir → listo; en trabajo; unido; «Claudio no pudo» → bloqueado');
ok(R('microFilas_().every(function (m) { return m.origen !== "sesion_claude_code"; })') && R("microAbiertos_('').every(function (m) { return m.origen !== 'sesion_claude_code'; })") && R("microLeer_(ID_)") === null,
  '4. las filas de las sesiones no entran a lo de Claudio (microFilas_, microAbiertos_, microLeer_)');
r = U({ id: 'mpviejo1', estado: 'cerrado', area: 'Spacio AM › Facturas' });
ok(r.ok && r.proyecto.estado === 'espera a Juan' && r.proyecto.area === 'Spacio AM › Facturas' && /microproyecto/.test(r.nota || ''), '4. a uno de Claudio se le puede poner área y enlaces, pero su estado lo lleva su microproyecto');

/* 5. proyectos_listar */
U({ nombre: 'Gasto de Alma', esfera: 'Finanzas', area: 'Spacio AM', estado: 'espera a Juan', que_falta: 'Hospitable en US$', pregunta: '¿En qué moneda llevo el gasto de Hospitable?', opciones: ['En dólares', 'En quetzales'] });
U({ nombre: 'ElevenLabs', esfera: 'Finanzas', area: 'Spacio AM', estado: 'espera externa', que_falta: 'renovación de créditos el 30-nov' });
U({ nombre: 'Voz local fluida', ruta: 'Alma App › Voz', estado: 'en trabajo' });
const todos = L({ abiertos: false }), abiertos = L({});
ok(todos.total > abiertos.total && abiertos.proyectos.every(p => ['unido', 'cerrado'].indexOf(p.estado) < 0), '5. abiertos (por defecto) deja fuera lo unido y lo cerrado');
ok(L({ esfera: 'finanzas' }).proyectos.map(p => p.nombre).sort().join() === 'ElevenLabs,Gasto de Alma', '5. por esfera');
ok(L({ quien_espera: 'Juan' }).proyectos.every(p => p.quien_espera === 'Juan') && L({ quien_espera: 'Juan' }).total === 2, '5. por quién espera (Juan: uno de la sesión y uno de Claudio)');
ok(L({ quien_espera: 'externo' }).proyectos[0].nombre === 'ElevenLabs' && L({ quien_espera: 'sesion' }).proyectos.some(p => p.nombre === 'Voz local fluida'), '5. quién espera por defecto sale del estado (espera externa → externo, en trabajo → sesión)');
ok(L({ origen: 'app' }).proyectos.every(p => p.origen === 'app_claudio') && L({ origen: 'sesion' }).proyectos.every(p => p.origen === 'sesion_claude_code'), '5. por origen');
ok(abiertos.proyectos[0].quien_espera === 'Juan' && abiertos.espera_juan === 2, '5. lo que espera a Juan va primero');
const gr = L({ agrupar: true }).grupos;
const ordenCat = R('PROYECTOS_.map(function (p) { return p.n; })'), ix = gr.proyectos.map(e => ordenCat.indexOf(e.proyecto));
ok(!gr.esferas && gr.proyectos.length >= 2 && ix.every((v, i) => v >= 0 && (!i || v > ix[i - 1])), '5. agrupar: por proyecto, en el orden del catálogo, nunca por esfera (' + gr.proyectos.map(e => e.proyecto).join() + ')');
ok(L({ proyecto: 'Alma App › Voz' }).proyectos.some(p => p.nombre === 'Voz local fluida') && L({ proyecto: 'Alma App › Voz' }).proyectos.every(p => p.ruta.texto === 'Alma App › Voz') && L({ proyecto: 'alma' }).proyectos.every(p => p.ruta.k === 'alma'), '5. por proyecto (y subproyecto)');
const sinEsf = U({ nombre: 'Kindle sin esfera', ruta: 'alma app > kindle', estado: 'en trabajo' });
ok(sinEsf.ok && sinEsf.proyecto.ruta.texto === 'Alma App › Kindle' && sinEsf.proyecto.area === 'Alma App › Kindle', '5. proyecto_upsert sin esfera: la ruta queda escrita en area con el nombre del catálogo');
const nuevoSub = U({ nombre: 'Algo de socios nuevo', proyecto: 'Spacio AM', subproyecto: 'Portal de socios', estado: 'en trabajo' });
ok(nuevoSub.ok && nuevoSub.proyecto.ruta.texto === 'Spacio AM › Portal de socios', '5. un subproyecto nuevo nace con proyecto_upsert');
ok(!U({ nombre: 'Mal', proyecto: 'Esencia', estado: 'en trabajo' }).ok, '5. una esfera no sirve de proyecto: el robot se niega y dice cuáles son');

/* 6. Claudio ve los dos orígenes */
const est = R("claudioEstado_({ email: 'juan@x', principal: true }, {})");
const nombres = (est.proyectos || []).map(p => p.nombre);
ok(nombres.indexOf('Botón de facturas') >= 0 && nombres.indexOf('Gasto de Alma') >= 0 && nombres.indexOf('Voz local fluida') >= 0, '6. claudio_estado trae los proyectos abiertos de los dos orígenes');
ok(est.proyectos[0].quien_espera === 'Juan' && est.proyectos.every(p => p.estado && / › /.test(p.ruta) && p.origen && !p.area), '6. con estado, Proyecto › Subproyecto, origen y quién espera; lo de Juan primero');
const vozC = a.voz_claudio.join('\n'), voz = a.voz.join('\n');
ok(!/registro de proyectos|proyectos_listar|proyecto_upsert/i.test(vozC + voz), '6. sin texto nuevo en los prompts de voz (Alma y Claudio)');
const clj = fs.readFileSync(path.join(DIR, 'claudio.js'), 'utf8'), desc = (/web\('claudio_estado', '([^']*)'/.exec(clj) || [])[1] || '';
ok(desc && !/proyecto/i.test(desc), '6. la herramienta claudio_estado es la misma (su descripción no cambia): solo devuelve más datos');

/* 7. La vista */
const vista = R("regVerApi_({ email: 'juan@x' }, {})");
ok(vista.ok && vista.cuentas.te_esperan === 2 && vista.tarjetas.filter(p => p.tipo === 'decidir').length === 2 && vista.tarjetas.filter(p => p.tipo === 'decidir').every(p => p.quien_espera === 'Juan' && p.preguntas.length), '7. lo que espera tu decisión trae su tipo y su pregunta');
ok(!vista.esferas && vista.proyectos.length && vista.proyectos.every(g => g.k && g.proyecto && g.tono && g.subs.every(x => x.subproyecto && x.ids.length)) && vista.tarjetas.every(p => vista.proyectos.some(g => g.subs.some(z => z.ids.indexOf(p.id) >= 0))), '7. agrupado por Proyecto › Subproyecto, nunca por esfera (cada tarjeta una vez, los grupos con sus ids)');
ok(!JSON.stringify(vista).includes('juan@x'), '7. la vista no lleva correos');
ok(!R("regVerApi_({ email: 'ana@x' }, {})").ok && !R('regVerApi_(null, {})').ok, '7. solo el administrador principal');
ok(R("regVerApi_({ email: 'juan@x' }, { todos: true })").total > vista.total && vista.tarjetas.every(p => p.tipo !== 'hecho'), '7. lo hecho sale de la lista; «Hecho» (todos) lo trae');

/* 8. Pendientes */
const tj = R("regTarjetas_({ email: 'juan@x', principal: true })");
ok(tj.length === 1 && tj[0].id.indexOf('pj:') === 0 && tj[0].titulo === 'Gasto de Alma' && tj[0].area === 'finanzas' && tj[0].seccion === 'atencion', '8. una tarjeta por proyecto de una sesión que espera a Juan, en su esfera');
ok(tj.every(t => t.titulo !== 'Botón de facturas'), '8. lo de Claudio de la app no se duplica (ya tiene su tarjeta de microproyecto)');
ok(tj[0].acciones[0].url.indexOf('/alma/proyectos.html#') > 0 && tj[0].responder && !tj[0].resolver && tj[0].tarjeta.opciones.join() === 'En dólares,En quetzales' && /En dólares/.test(tj[0].contexto.propone), '8. con su enlace a la página y un botón por opción (la recomendada como propuesta); sin «Ya está» en una decisión');
const pend = fs.readFileSync(path.join(DIR, 'pendientes.js'), 'utf8');
ok(/regTarjetas_\(adm\)/.test(pend) && /\^pj:.*regResponder_/.test(pend) && /\^pj:.*regResolver_/.test(pend), '8. conectado a Pendientes (pendItems_, pendResponder_ y pendResolver_)');
ctx.TJ_ = tj[0].id;
const rr = R("pendResponder_({ email: 'juan@x' }, { id: TJ_, texto: 'Sí, en dólares' })");
const gasto = L({}).proyectos.filter(p => p.nombre === 'Gasto de Alma')[0];
ok(rr.ok && gasto.quien_espera === 'sesión' && gasto.estado === 'en trabajo' && gasto.ultimo.de === 'juan' && /dólares/.test(gasto.ultimo.texto), '8. responder deja la respuesta en el historial y el proyecto pasa a la sesión');
ok(R("regTarjetas_({ email: 'juan@x', principal: true })").length === 0, '8. y la tarjeta se va sola');

/* 9. El Panel de Claudio y la página */
const panel = R("claudioPanelArmar_({ email: 'juan@x', principal: true }, { vista: 'lista' })");
ok(panel.proyectos && panel.proyectos.abiertos > 0 && typeof panel.proyectos.espera === 'number' && panel.proyectos.pagina === 'proyectos.html', '9. Panel de Claudio (A): el cuadro del registro con lo que espera tu decisión');
const ini = leer('alma/inicio.html');
ok(/function proyectosC\(/.test(ini) && /proyectosC\(t\.proyectos/.test(ini) && /Ver todos los proyectos/.test(ini), '9. alma/inicio.html pinta el cuadro con su enlace');
const pag = leer('alma/proyectos.html');
ok(/action: accion/.test(pag) && /"proyectosVer"/.test(pag) && /sa-sesion\.js/.test(pag) && /Te esperan/.test(pag) && /cerrados esta semana/.test(pag) && /Lo más viejo/.test(pag), '9. alma/proyectos.html pide proyectosVer con la sesión y pone los datos arriba (te esperan, cerrados esta semana, lo más viejo)');
ok(!/[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(pag + fs.readFileSync(path.join(DIR, 'registro.js'), 'utf8')), '9. ni la página ni registro.js traen correos');
const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
ok(/case 'proyectos_listar'/.test(cod) && /case 'proyecto_upsert'/.test(cod) && /case 'proyectosVer'/.test(cod), '9. las acciones del robot y del Hub están conectadas');
ok(/\*\*Registro de proyectos\*\*/.test(leer('docs/GLOSARIO.md')), '9. «Registro de proyectos» está en el glosario');

/* 10. micro_estado: revisar lo de Claudio de la app */
const ME = b => { ctx.B_ = b; return R('regMicroEstado_(B_)'); };
H.appendRow(R('MICRO_CAB_').map(k => ({ id: 'mpatascado1', nombre: 'Diseño viejo', estado: 'en trabajo', creado: AHORA - 5 * 86400000, actualizado: AHORA - 5 * 86400000, quien: 'juan@x',
  issue: 'https://github.com/o/Hub-Spacioam/issues/897', ajustes: JSON.stringify([{ ts: AHORA - 5 * 86400000, de: 'juan', texto: 'Integrar el bento' }]), opciones: '[]', parte: 1, nivel: 'complejo', origen: 'app_claudio' })[k] || ''));
H.appendRow(R('MICRO_CAB_').map(k => ({ id: 'mpatascado2', nombre: 'Protección de voz', estado: 'en trabajo', creado: AHORA - 6 * 86400000, actualizado: AHORA - 6 * 86400000, quien: 'juan@x',
  issue: 'https://github.com/o/Hub-Spacioam/issues/826', ajustes: JSON.stringify([{ ts: AHORA - 6 * 86400000, de: 'juan', texto: 'Revisar la protección' }]), opciones: '[]', parte: 1, nivel: 'complejo', origen: 'app_claudio' })[k] || ''));
const filasMe = H.rows.length;
ok(!ME({ id: 'mpatascado1', estado: 'cerrado' }).ok, '10. cerrar sin motivo no se guarda');
ok(!ME({ id: 'mpatascado1', estado: 'borrado', motivo: 'x' }).ok && !ME({ estado: 'cerrado', motivo: 'x' }).ok, '10. solo cerrado o pregunta, y con id');
ok(!ME({ id: p1.id, estado: 'cerrado', motivo: 'x' }).ok, '10. lo de una sesión no se cambia aquí (eso es proyecto_upsert)');
ok(!ME({ id: 'mpatascado1', estado: 'cerrado', motivo: 'escribir a juan@ejemplo.com' }).ok, '10. nada personal en el motivo');
let me = ME({ id: 'mpatascado1', estado: 'cerrado', motivo: 'Ya resuelto por el PR que unió el bento', enlace: 'Hub #900' });
ok(me.ok && me.antes === 'en trabajo' && me.proyecto.estado === 'cerrado' && H.rows.length === filasMe, '10. cerrado con motivo: cambia el estado y no borra ni agrega filas');
ok(me.proyecto.donde.some(d => d.t === 'Hub #900') && me.proyecto.ultimo.de === 'sesion' && /Cerrado en la revisión/.test(me.proyecto.ultimo.texto) && /bento/.test(me.proyecto.ultimo.texto), '10. el historial guarda el motivo y el enlace a lo que lo resolvió');
ok(ME({ id: 'mpatascado1', estado: 'cerrado', motivo: 'otra vez' }).sin_cambios === true, '10. cerrar algo ya cerrado no ensucia el historial');
ok(!ME({ id: 'mpatascado2', estado: 'pregunta', motivo: 'decide Juan', pregunta: '¿La dejamos?', opciones: ['Sí'] }).ok, '10. una pregunta lleva 2 a 5 opciones');
me = ME({ id: 'mpatascado2', estado: 'pregunta', motivo: 'El diagnóstico ya se unió; falta decidir', pregunta: '¿Qué hacemos con la protección?', opciones: ['Dejarla igual y vigilar (recomendada)', 'Bajar su sensibilidad'], enlace: 'Hub #827' });
ok(me.ok && me.proyecto.estado === 'espera a Juan' && me.proyecto.quien_espera === 'Juan' && /protección/.test(me.proyecto.que_falta), '10. pregunta: queda esperando a Juan con la pregunta como «qué falta»');
const tjMe = R("microTarjetas_({ email: 'juan@x', principal: true })").filter(t => t.micro === 'mpatascado2')[0];
ok(tjMe && tjMe.estado === 'pregunta' && tjMe.tarjeta && tjMe.tarjeta.opciones.length === 2 && tjMe.responder, '10. en Pendientes sale su tarjeta con las opciones como botones');
const vistaMe = R("regVista_(microLeer_('mpatascado2'))");
ok(vistaMe.opciones.length === 2 && /protección/.test(vistaMe.pregunta), '10. el Registro trae la pregunta y sus opciones');
const resSi = R("pendResponder_({ email: 'juan@x' }, { id: 'mp:mpatascado2', texto: 'Sí' })");
ok(resSi && resSi.ok === false && /opciones/.test(resSi.error || ''), '10. un «Sí» suelto a una pregunta con opciones se niega');
ok(R("microSiSueltoConOpciones_(microLeer_('mpatascado2'), 'Bajar su sensibilidad')") === false, '10. la opción exacta no la frena el guardia');
ok(/q\.o\.forEach/.test(leer('alma/proyectos.html')) && !/\["Sí"\]/.test(leer('alma/proyectos.html')), '10. la página pinta las opciones (y ningún «Sí» genérico)');
ok(/case 'micro_estado'/.test(cod), '10. micro_estado está conectado al robot');
ok(/micro_estado/.test(leer('docs/GLOSARIO.md')), '10. micro_estado está en el glosario');

/* 11. Tarjetas inteligentes (Juan, 15-dic-2026: «un sí no responde a la pregunta, no es inteligente… quitar los que ya se hicieron») */
ok(!U({ nombre: 'Permiso de la cámara', estado: 'espera a Juan', que_falta: 'Habilitar un permiso' }).ok, '11. «espera a Juan» sin pregunta, pasos ni qué revisar: el robot se niega');
ok(!U({ nombre: 'Fotos viejas', estado: 'espera a Juan', pregunta: '¿Borro las fotos viejas?', opciones: ['Sí'] }).ok, '11. una pregunta con una sola opción no se guarda');
ok(!U({ nombre: 'Fotos viejas', estado: 'espera a Juan', pregunta: '¿Borro las fotos viejas?', opciones: ['Bórralas', 'Déjalas'], recomendada: 'Otra' }).ok, '11. la recomendada tiene que ser una de sus opciones');
ok(!U({ nombre: 'Algo listo', estado: 'listo', quien_espera: 'Juan' }).ok, '11. «listo» nunca espera a Juan');
ok(!U({ nombre: 'Mezcla', estado: 'espera a Juan', pregunta: '¿Cuál canal usamos?', opciones: ['A', 'B'], pasos: ['Abre Ajustes'] }).ok, '11. una tarjeta, un tipo (preguntas o pasos)');
ok(!U({ nombre: 'Archivar sin motivo', estado: 'archivado' }).ok, '11. archivar sin motivo no se guarda');
/* decidir con varias preguntas */
let dv = U({ nombre: 'Fotos corregidas', ruta: 'Spacio AM › Fotos', estado: 'espera a Juan', que_pasa: 'Ya subí las fotos nuevas', si_no: 'Quedan las dos versiones en el anuncio',
  preguntas: [{ pregunta: '¿Borro las fotos viejas del apartamento A?', opciones: ['Bórralas', 'Déjalas'], recomendada: 0 }, { pregunta: '¿Y las del apartamento B?', opciones: ['Bórralas', 'Déjalas'], recomendada: 'Déjalas' }] });
ok(dv.ok && dv.proyecto.tipo === 'decidir' && dv.proyecto.accion.preguntas.length === 2 && dv.proyecto.accion.preguntas[1].r === 1, '11. decidir: varias preguntas, cada una con sus opciones y su recomendada');
let tjs = R("regTarjetas_({ email: 'juan@x', principal: true })").filter(t => t.id.indexOf('pj:' + dv.id) === 0);
ok(tjs.length === 2 && tjs[0].id === 'pj:' + dv.id + '~q1' && tjs[1].id === 'pj:' + dv.id + '~q2' && tjs.every(t => t.tarjeta.opciones.length === 2 && t.responder && !t.resolver) && /Déjalas/.test(tjs[1].contexto.propone) && tjs[0].contexto.pasaba === 'Ya subí las fotos nuevas' && /dos versiones/.test(tjs[0].contexto.no),
  '11. en Pendientes, una tarjeta por pregunta con sus botones, la recomendada como propuesta y su contexto (qué pasa, si no)');
ctx.TJ_ = tjs[0].id;
ok(R("pendResponder_({ email: 'juan@x' }, { id: TJ_, texto: 'Sí' })").ok === false, '11. un «Sí» suelto a una pregunta con opciones se niega');
let rq = R("pendResponder_({ email: 'juan@x' }, { id: TJ_, texto: 'Bórralas' })");
let fv2 = L({ abiertos: false }).proyectos.filter(p => p.id === dv.id)[0];
ok(rq.ok && rq.quedan === 1 && fv2.tipo === 'decidir' && fv2.accion.preguntas.length === 1 && fv2.quien_espera === 'Juan' && /apartamento A/.test(fv2.ultimo.texto), '11. contestar una pregunta la quita y la tarjeta sigue con las demás');
ctx.TJ_ = 'pj:' + dv.id + '~q2';
rq = R("pendResponder_({ email: 'juan@x' }, { id: TJ_, texto: 'Déjalas' })");
fv2 = L({ abiertos: false }).proyectos.filter(p => p.id === dv.id)[0];
ok(rq.ok && fv2.quien_espera === 'sesión' && fv2.estado === 'en trabajo' && !fv2.accion && fv2.tipo === 'en marcha', '11. con todas contestadas pasa a la sesión y sus botones se van');
/* desbloquear */
let db = U({ nombre: 'Canal de avisos', ruta: 'Alma App › Avisos', estado: 'bloqueado', quien_espera: 'Juan', que_falta: 'Habilitar el permiso de avisos', pasos: ['Abre Ajustes › Notificaciones', 'Activa Alma'], url: 'https://hub.spacioam.com/alma/inicio.html' });
ok(db.ok && db.proyecto.tipo === 'desbloquear', '11. desbloquear: los pasos que Juan hace');
let tdb = R("regTarjetas_({ email: 'juan@x', principal: true })").filter(t => t.id === 'pj:' + db.id)[0];
ok(tdb && tdb.pasos.length === 2 && tdb.responder && tdb.resolver && tdb.resolver_texto === 'Ya lo hice' && tdb.acciones[0].texto === 'Ir a hacerlo', '11. su tarjeta trae los pasos, «Ir a hacerlo» y «Ya lo hice»; sus opciones (Ya lo hice · Hazlo tú si se puede · Ya no hace falta) las pone decisionpieza.js, nunca Sí · No');
ctx.TJ_ = db.id;
ok(R("regResponder_({ email: 'juan@x', principal: true }, TJ_, 'Ya lo hice', {})").ok && L({ abiertos: false }).proyectos.filter(p => p.id === db.id).map(p => p.quien_espera === 'sesión' && /Ya lo hice/.test(p.que_falta) && p.estado === 'en trabajo')[0], '11. «Ya lo hice» pasa a la sesión para confirmar');
/* revisar */
let rv = U({ nombre: 'Correo a un proveedor', ruta: 'Spacio AM › Correos', estado: 'espera a Juan', revisar: 'https://mail.google.com/mail/u/0/#drafts' });
let trv = R("regTarjetas_({ email: 'juan@x', principal: true })").filter(t => t.id === 'pj:' + rv.id)[0];
ok(rv.ok && rv.proyecto.tipo === 'revisar' && trv.acciones[0].url === 'https://mail.google.com/mail/u/0/#drafts' && trv.tarjeta.opciones[0] === 'Aprobado, sale así', '11. revisar: «Abrir para revisar» y «Aprobado» · «Necesita cambios»');
ok(U({ id: rv.id, quien_espera: 'sesión', estado: 'en trabajo' }).proyecto.accion === null, '11. si ya no espera a Juan, sus botones se van');
/* filas viejas: listo con su prueba, listo hecho, espera a Juan sin pregunta */
const fila = o => H.appendRow(R('MICRO_CAB_').map(k => (Object.assign({ creado: AHORA - 20 * 864e5, actualizado: AHORA - 20 * 864e5, ajustes: '[]', opciones: '[]', parte: 1, origen: 'sesion_claude_code', area: 'Alma App › Voz' }, o))[k] || ''));
fila({ id: 'pjlistoprueba', nombre: 'Viejo con prueba', estado: 'listo', quien_espera: 'Juan', que_falta: 'Probarlo (3 pasos)', guion: JSON.stringify({ pasos: [{ haces: 'a' }, { haces: 'b' }, { haces: 'c' }] }) });
fila({ id: 'pjlistohecho', nombre: 'Viejo terminado', estado: 'listo', quien_espera: 'sesión', que_falta: '' });
fila({ id: 'pjlistohecho2', nombre: 'Otro terminado', estado: 'listo', quien_espera: '', que_falta: '' });
fila({ id: 'pjsinpregunta', nombre: 'Viejo sin pregunta', estado: 'espera a Juan', quien_espera: 'Juan', que_falta: '1) el sí por apartamento 2) esperar el arreglo 3) mensaje final' });
R('MICRO_LEIDAS_ = null');
const tip = id => L({ abiertos: false }).proyectos.filter(p => p.id === id)[0].tipo;
ok(tip('pjlistoprueba') === 'probar' && tip('pjlistohecho') === 'hecho' && tip('pjsinpregunta') === 'informativo', '11. un «listo» que solo espera su prueba es probar; uno que no espera a nadie, hecho; sin pregunta clara, informativo');
const v11 = R("regVerApi_({ email: 'juan@x' }, {})");
ok(!v11.tarjetas.some(p => p.id === 'pjlistohecho') && v11.tarjetas.some(p => p.id === 'pjlistoprueba' && p.prueba_url.indexOf('inicio.html?prueba=pr:pjlistoprueba') > 0), '11. lo hecho no sale; la prueba trae «Probar ahora» directo a su prueba');
ok(R("regTarjetas_({ email: 'juan@x', principal: true })").every(t => ['pj:pjlistoprueba', 'pj:pjsinpregunta', 'pj:pjlistohecho'].indexOf(t.id) < 0) && !R('regEsperaJuan_(regVista_(microFilasTodas_().filter(function (m) { return m.id === "pjsinpregunta"; })[0]))'),
  '11. ni la prueba, ni lo hecho, ni lo que no trae pregunta clara cuentan como «esperan tu decisión» (ni salen en Pendientes)');
const cu = v11.cuentas;
ok(cu.decidir >= 1 && cu.probar >= 1 && cu.informativo === 1 && cu.te_esperan === cu.decidir + cu.revisar + cu.desbloquear && cu.cerrados_semana >= 1 && cu.mas_viejo && cu.mas_viejo.dias >= 0 && cu.quietos >= 1, '11. las cuentas de arriba: decidir, probar, sin pregunta, cerrados esta semana, el más viejo y los quietos');
ok(U({ id: 'pjsinpregunta', nota: 'Solo una nota' }).ok && !U({ id: 'pjsinpregunta', que_falta: 'otra cosa' }).ok, '11. una fila vieja sin pregunta acepta notas, pero no se toca su espera sin ponerle la pregunta');
ok(L({ tipo: 'juan' }).proyectos.every(p => ['decidir', 'revisar', 'desbloquear'].indexOf(p.tipo) >= 0) && L({ tipo: 'probar' }).proyectos.every(p => p.tipo === 'probar') && L({}).cuentas, '11. proyectos_listar filtra por tipo y trae las cuentas');
/* limpieza */
const LIM = b => { ctx.B_ = b; return R('regLimpiar_(B_)'); };
const filasL = H.rows.length, ens = LIM({});
const idsArch = ens.lista.archivables.map(x => x.id);
ok(ens.ok && ens.ensayo && ens.archivables >= 2 && idsArch.indexOf('pjlistohecho') >= 0 && idsArch.indexOf('pjlistoprueba') < 0 && idsArch.indexOf('pjsinpregunta') < 0 && ens.sin_pregunta === 1 && tip('pjlistohecho') === 'hecho' && L({ abiertos: false }).proyectos.filter(p => p.id === 'pjlistohecho')[0].estado === 'listo',
  '11. limpieza: el ensayo solo cuenta (lo listo que no espera a nadie); lo que espera prueba o pregunta no entra');
ok(LIM({ ensayo: false }).ok === false, '11. sin ensayo y sin ids no archiva nada (cada uno se revisa en el ensayo)');
const hecha = LIM({ ensayo: false, motivo: 'estaba listo y no esperaba a nadie', ids: idsArch.concat(['pjsinpregunta']) });
const arch = L({ abiertos: false }).proyectos.filter(p => p.id === 'pjlistohecho')[0];
ok(hecha.archivados === ens.archivables && arch.estado === 'archivado' && /Archivado en la limpieza/.test(arch.ultimo.texto) && H.rows.length === filasL && tip('pjsinpregunta') === 'informativo' && tip('pjlistoprueba') === 'probar',
  '11. sin ensayo archiva solo lo terminado, con su motivo en el historial y sin borrar filas; lo demás se queda');
ok(L({}).proyectos.every(p => p.estado !== 'archivado') && /case 'proyectos_limpiar'/.test(cod), '11. lo archivado sale de lo abierto; proyectos_limpiar está conectado al robot');
ok(/regEsperaJuan_/.test(fs.readFileSync(path.join(DIR, 'lectura.js'), 'utf8')) && !/p\.quien_espera === 'Juan' && p\.estado !== 'por probar'/.test(fs.readFileSync(path.join(DIR, 'lectura.js'), 'utf8')), '11. la lectura de la semana usa la misma regla (sin copia)');
const pagJ = leer('alma/proyectos.html');
ok(/Probar ahora/.test(pagJ) && /Ya lo probé/.test(pagJ) && /Ver los pasos/.test(pagJ) && /Ya lo hice/.test(pagJ) && /recomendada/.test(pagJ) && /Antigüedad/.test(pagJ) && /Quién espera/.test(pagJ), '11. la página: botones por tipo y filtros (tipo, proyecto, quién espera, antigüedad)');
process.exit(fallo);

/* Toda decisión trae qué pasa, sus opciones y «Tu propia versión»; lo que no, va a Notificaciones (Juan, 22-dic-2026).
   Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md). Uso: node .github/decision-con-opciones.js [apps-script]
   Corre el módulo de verdad (apps-script/decisionpieza.js) con dobles: ni red, ni hojas, ni IA. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..'), DIR = path.resolve(process.argv[2] || path.join(RAIZ, 'apps-script'));
const gs = f => fs.readFileSync(path.join(DIR, f), 'utf8'), js = f => fs.readFileSync(path.join(RAIZ, 'js', f), 'utf8');
let fallo = 0; const ok = (c, m, como) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + (como ? '. ' + como : '')); fallo = 1; } };
const fn = (s, n) => { const i = s.indexOf('function ' + n + '('); if (i < 0) return ''; let k = s.indexOf('{', i), h = 0; for (; k < s.length; k++) { if (s[k] === '{') h++; else if (s[k] === '}' && --h === 0) break; } return s.slice(i, k + 1); };

let dice = '', llamadas = 0, candado = 0, fresca = null; const guardados = [];
const c = { console: { log() {}, error() {} }, CFG: { MODELO_CLASIFICADOR: 'barato' }, MICRO_ESTADOS_: { pregunta: 'pregunta', trabajo: 'trabajo' },
  claude_: () => { llamadas++; return dice; }, 
  MICRO_CAB_: ['id', 'estado', 'ultima_pregunta', 'opciones', 'accion'], candadoTomar_: () => { candado++; return () => { candado--; }; }, microHoja_: () => ({ getRange: (f, col) => ({ setValue: v => { if (!candado) throw new Error('sin candado'); guardados.push([f, c.MICRO_CAB_[col - 1], v]); } }) }), microLeer_: () => fresca };
vm.createContext(c);
vm.runInContext(gs('decisionpieza.js') + '\n' + fn(gs('mensajes.js'), 'decisionContexto_') + '\n' + fn(gs('mensajes.js'), 'mensajeLimpio_'), c);

/* 1. Las tres clases, con los que sí y los que no */
[['desarrollo', { id: 'mp:a', fuente: 'claude', titulo: 'Pago de prueba' }, 'lo que pregunta Claudio, aunque hable de pagos'],
 ['desarrollo', { id: 'pj:a', fuente: 'proyecto', ruta: { k: 'alma', subproyecto: 'Voz' }, titulo: 'Tono' }, 'un proyecto de Alma App'],
 ['operativas', { id: 'pd1', origen: 'promesa', titulo: 'Promesa vencida', resumen: 'pidió la factura' }, 'una promesa a un huésped, aunque hable de factura'],
 ['operativas', { id: 'pd2', titulo: 'Falta una limpieza', resumen: 'nadie asignado mañana' }, 'una limpieza'],
 ['administrativas', { id: 'pd3', titulo: 'Pagar la póliza', resumen: 'vence el viernes' }, 'un pago'],
 ['administrativas', { id: 'pd4', ruta: { k: 'spacio', subproyecto: 'Finanzas' }, titulo: 'Cierre' }, 'lo de Finanzas'],
 ['operativas', { id: 'pd5', titulo: 'Ropa blanca', resumen: 'el satélite del cable' }, '«satélite» no es «SAT»']
].forEach(([g, x, q]) => ok(c.decisionGrupo_(x) === g, '1 · ' + g + ': ' + q));

/* 2. Un fallo técnico no es de Juan; lo que solo él puede dar, sí */
['Claudio no pudo: se acabó el tiempo.', 'Claudio no pudo terminar: una revisión en rojo.'].forEach(t => ok(c.decisionFalloTecnico_(t), '2 · técnico: ' + t));
['Claudio no pudo: falta la llave del banco.', 'Claudio no pudo: necesito tu permiso para el calendario.', 'Claudio no pudo: ¿Borro las filas viejas o las dejo?', '¿Uso el cálido o el blanco?'].forEach(t => ok(!c.decisionFalloTecnico_(t), '2 · sí es de Juan: ' + t));

/* 3. La única puerta */
const pone = x => c.decisionRepartir_([Object.assign({ seccion: 'atencion', id: 'pd9', titulo: 'Algo', ruta: { k: 'spacio', subproyecto: 'x' } }, x)])[0];
const buena = pone({ contexto: { pasaba: 'Hay dos fondos.', necesito: '¿Cuál?', opciones: ['Cálido', 'Blanco'], recomendada: { texto: 'Cálido', porque: 'Se lee mejor.' } } });
ok(buena.seccion === 'atencion' && buena.decision.pasa === 'Hay dos fondos.' && buena.decision.opciones[0].rec && buena.decision.porque === 'Se lee mejor.' && buena.tarjeta.opciones.length === 2 && buena.recomendada === 'Cálido', '3 · con qué pasa y opciones entra a Decidir, con la recomendada y su porqué');
ok(pone({ resumen: 'Tengo una duda.', responder: true }).seccion === 'leer', '3 · sin opciones no entra: va a Notificaciones');
ok(pone({ contexto: { pasaba: 'Algo.', opciones: ['Ver la duda', 'Háblalo con Claudio', 'Sí'] } }).seccion === 'leer', '3 · «Ver la duda» y «Háblalo con Claudio» no cuentan como opciones');
ok(pone({ tipo_tarjeta: 'desbloquear', resumen: 'Renueva la licencia' }).decision.opciones.map(o => o.texto).join() === 'Ya lo hice,Hazlo tú si se puede,Ya no hace falta', '3 · lo que solo él puede hacer también trae sus opciones');
ok(pone({ resumen: 'Un huésped espera.', tarjeta: { tipo: 'pregunta', opciones: ['Sí, mándalo', 'Yo le escribo'], envio: { propuesta: 'Hola, sí hay parqueo.' } } }).decision.texto === 'Hola, sí hay parqueo.', '3 · si con su sí sale un mensaje, la pieza lleva el texto exacto');

{ const largo = 'Hola:\n\n*Entra aquí*: https://ejemplo.test/guia_1\n' + 'x'.repeat(1500), con = en => pone({ resumen: 'Algo.', tarjeta: { tipo: 'pregunta', opciones: ['Sí, mándalo', 'No'], envio: en } }).decision.texto;
  ok(con({ propuesta: largo }) === largo, '3 · el texto exacto es el que sale: con su enlace, su formato y sin cortar', 'decisionPieza_ no limpia ni corta envio.propuesta');
  ok(con({ resena: '1', texto: 'Gracias por venir.\nYa lo vemos.' }) === 'Gracias por venir.\nYa lo vemos.', '3 · una reseña lo guarda en envio.texto y también se ve'); }

/* 4. Armar una vez */
const J = o => JSON.stringify(Object.assign({ decision: true, pasa: 'Un proveedor subió el precio.', problema: 'Vence el viernes.', necesito: '¿Qué hacemos?', opciones: ['Envíale que aceptamos', 'Buscar otro proveedor', 'Más tarde'], recomendada: 'Buscar otro proveedor', porque: 'Hay uno más barato.' }, o));
dice = 'Claro: ' + J(); let r = c.decisionArmar_({ titulo: 'Precio', dijo: 'x', fijas: [] });
ok(r && r.ctx && r.ctx.armada === 1 && r.ctx.opciones.join('|') === 'Prepárame el mensaje y lo apruebo|Buscar otro proveedor', '4 · una opción armada nunca manda un mensaje (pide preparar el texto) y «Más tarde» no cuenta', 'decisionOpcionSegura_ y DECISION_FLOJA_ en apps-script/decisionpieza.js');
dice = J({ recomendada: 'Sí, mándalo' }); r = c.decisionArmar_({ titulo: 'x', dijo: 'x', fijas: ['Sí, mándalo', 'No'] });
ok(r.ctx.opciones.join('|') === 'Sí, mándalo|No' && !r.ctx.armada, '4 · las opciones que ya venían no cambian ni una letra');
dice = '{"decision":false}'; ok(JSON.stringify(c.decisionOrigen_({ titulo: 'Ya quedó', resumen: 'Terminó.' }, {}).marca) === '{"sin_decision":1}', '4 · lo que el modelo dice que no pide nada queda anotado y no se vuelve a preguntar');
llamadas = 0; ok(c.decisionOrigen_({ titulo: 'x', tarjeta: { tipo: 'pregunta', opciones: ['Sí', 'No'] } }, { push: false }).marca === null && llamadas === 0, '4 · lo que ya trae opciones y no avisa no espera a la IA (el chat no se hace lento)');
dice = ''; const sin = c.decisionOrigen_({ titulo: 'x', resumen: 'y' }, {}); ok(!sin.ctx && sin.marca.intentos === 1, '4 · si el modelo no contesta, se anota el intento (no se pierde ni se muestra a medias)');
ok(c.decisionFalta_(null) && c.decisionFalta_({ intentos: 2 }) && !c.decisionFalta_({ intentos: 3 }) && !c.decisionFalta_({ sin_decision: 1 }) && !c.decisionFalta_({ recomendada: {} }), '4 · como mucho 3 intentos y nunca dos veces lo ya armado');
dice = J(); llamadas = 0; const m = { id: 'm1', fila: 7, nombre: 'Recibos', estado: 'pregunta', ultima_pregunta: '¿Cuál fondo?', opciones: [], ajustes: [] }; fresca = Object.assign({}, m);
ok(c.decisionMicroArmar_(m) && c.decisionMicroArmar_(m) && llamadas === 1 && m.opciones.length === 2 && guardados.map(g => g[0] + g[1]).join() === '7accion,7opciones' && candado === 0, '4 · la pregunta de Claudio se arma UNA vez y solo escribe accion y opciones, con el candado');
[{ estado: 'trabajo' }, { ultima_pregunta: '¿Otra?' }].forEach(z => { const q = Object.assign({}, m, { opciones: [], accion: null }); fresca = Object.assign({}, q, z); guardados.length = 0;
  ok(c.decisionMicroArmar_(q) === null && q.ya_no_pide && !guardados.length && candado === 0, '4 · si Juan contestó mientras la IA pensaba (' + Object.keys(z) + '), no se escribe nada encima', 'decisionMicroEscribir_ relee la fila con el candado'); });
{ let abierta = 'abierto', puesto = 0; const p = { hojaPend_: () => ({ getRange: () => ({ getValues: () => [['pd1', abierta, '']], setValue: () => { puesto++; } }) }), PEND_CAB_: ['id', 'estado', 'contexto'] }; Object.assign(c, p);
  c.decisionPendEscribir_({ id: 'pd1', fila: 2 }, {}); abierta = 'resuelto'; c.decisionPendEscribir_({ id: 'pd1', fila: 2 }, {}); c.decisionPendEscribir_({ id: 'pd2', fila: 2 }, {}); ok(puesto === 1, '4 · una tarjeta vieja se completa solo si sigue abierta y es la misma fila'); }
m.ultima_pregunta = 'Otra pregunta'; ok(c.decisionMicroCtx_(m) === null, '4 · con otra pregunta, lo armado antes ya no vale');

/* 5. Los ganchos: el origen, la isla y las tres pantallas */
const PEN = gs('pendientes.js'), PCL = fn(gs('paraclaude.js'), 'paraClaudeRespuesta_'), NAV = js('sa-nav.js'), DES = js('sa-destino.js');
ok(/decisionOrigen_\(c, o/.test(fn(PEN, 'pendCrear_')) && /decisionRepartir_\(items\)/.test(fn(PEN, 'pendItems_')), '5 · pendCrear_ arma en el origen y pendItems_ pasa todo por la única puerta');
ok(PCL.indexOf('soltar(); if (avisar)') > 0 && PCL.indexOf('decisionMicroArmar_(m)') > 0, '5 · la IA corre después de soltar el candado');
ok(!/claude_(pregunta|fallo): \[/.test(gs('mensajes.js')), '5 · la isla no ofrece «Ver la duda» ni «Ver qué pasó» como respuesta');
['pvParaTarjeta', 'pvDecidir', 'pendTarjeta'].forEach(n => ok(/pvDecide\(p\)/.test(fn(NAV, n)) && /TU_VERSION/.test(fn(NAV, n)), '5 · ' + n + ' usa la misma pieza y «Tu propia versión»', 'usa pvDecide y TU_VERSION (js/sa-nav.js)'));
ok(!/Tócale «Háblalo|Otra respuesta/.test(NAV) && /tuVersion\(m, vc\)/.test(DES) && /mensaje_responder", \{ id: m\.id, texto: t \}/.test(DES), '5 · ninguna pantalla manda a chatear para poder decidir, y la isla acepta tu propia versión escrita');
ok(/\["desarrollo", "Desarrollo"\], \["operativas", "Operativas"\], \["administrativas", "Administrativas"\]/.test(NAV) && c.DECISION_GRUPOS_.map(g => g.k + g.n).join() === 'desarrolloDesarrollo,operativasOperativas,administrativasAdministrativas', '5 · las tres clases son las mismas en el Hub y en la pantalla');

/* 6. Una opción armada nunca es su sí a un envío, un pago ni un borrado; lo que él escribe, sí */
{ const ARM = ['Aceptar y avisarle al huésped', 'Escribirle que aceptamos', 'Sí, aceptar la salida tarde', 'Dale el descuento'], juan = { email: 'juan@x.test', principal: true }, turnos = [], cola = {};
  const e = { CacheService: { getScriptCache: () => ({ get: k => cola['c_' + k] || null, put: (k, v) => { cola['c_' + k] = v; } }) }, console: { log() {}, error() {} }, AGENTE_TEXTO_: '', AGENTE_CANAL_: 'app', AGENTE_APP_: false, AGENTE_PERMITIDAS_: null, CONSULTA_APROBADA_: false, IA_COLA_MAX_: 9, IA_COLA_BYTES_: 8500, IA_PEDIDO_MAX_: 1500, iaColaVuelve_: () => 0, iaColaEspera_: m => m, IA_COLA_ESPERA_MIN_: 1, iaHoy_() {}, iaColaProgramar_() {},
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => cola[k] || null, setProperty: (k, v) => { cola[k] = v; } }) }, candadoTomar_: () => () => {},
    paraClaudePrincipalSes_: () => juan, uiNotaPendiente_: () => '', pendResolver_() {}, pcUltimaBorrar_() {}, x: null, pendFilas_: () => [e.x], falla: false,
    opProcesar_: (adm, t, canal, f, nota) => { e.AGENTE_TEXTO_ = nota + '\n\n' + t; e.ENVIO_TURNO_ = t; turnos.push({ freno: e.envioFreno_(juan), preg: e.envioFrenoPregunta_(), directo: e.envioDirecto_(juan), otra: e.envioNotaFreno_('pagar_algo', { confirmado: true }), guarda: e.envioPalabrasTurno_(), cola: e.iaColaPoner_(juan, t, 'app') }); e.AGENTE_TEXTO_ = ''; e.ENVIO_TURNO_ = ''; if (e.falla) throw new Error('se cayó'); return { ok: true, alma: { texto: 'ok' } }; } };
  vm.createContext(e); ['enviodirecto.js', 'envioconfirma.js', 'entregable.js'].forEach(f => vm.runInContext(gs(f), e, { filename: f }));
  vm.runInContext([fn(gs('decisionpieza.js'), 'decisionNorm_'), fn(gs('decisionpieza.js'), 'decisionEsArmada_'), fn(PEN, 'pendResponder_'), fn(gs('ia.js'), 'iaPedidoMarcas_'), fn(gs('ia.js'), 'iaColaPoner_')].join('\n'), e);
  const toca = (texto, armada) => { e.x = { id: 'pd1', origen: 'chat', tipo: 'aviso', titulo: 'Salida tarde', contexto: JSON.stringify({ opciones: ARM, armada: armada ? 1 : undefined }) }; cola.IA_COLA = ''; e.pendResponder_({}, { id: 'pd1', texto }); return turnos.pop(); };
  ARM.forEach(t => { const r = toca(t, true); ok(r.freno === 'opción armada, no es su sí' && r.preg === r.freno && !r.directo && r.otra && r.otra.falta_confirmar, '6 · no envía ni confirma nada: «' + t + '»', 'envioArmadaTurno_ en envioFreno_, envioFrenoPregunta_, envioNotaFreno_ (envioconfirma.js) y envioDirecto_');
    /* por detrás corre en otra ejecución: la frase viaja con sus palabras guardadas y con la cola sin IA */
    [r.guarda, JSON.parse(cola.IA_COLA)[0].pedido].forEach(p => { e.envioFondoPoner_([p]); ok(!!e.envioFreno_(juan) && !!e.envioFrenoPregunta_() && !!e.envioNotaFreno_('pagar_algo', { confirmado: true }), '6 · … tampoco en segundo plano'); e.envioFondoCerrar_({ respuesta: '' }); }); });
  ok(!!toca('A · ' + ARM[0].toUpperCase(), true).freno, '6 · con su letra o en mayúsculas sigue siendo la opción armada');
  ok(!e.ENVIO_ARMADA_TURNO_ && !toca('Sí, mándale que aceptamos', true).freno, '6 · su propia versión sí son sus palabras');
  ok(!toca('Sí, aceptar la salida tarde', false).freno, '6 · una opción que no armó el modelo sigue como siempre');
  /* un turno después: «¿Qué le digo?» y su respuesta no convierten la opción armada en su orden de enviar */
  const antes = o => e.envioOrdenAntes_([{ de: 'yo', texto: o }, { de: 'alma', texto: '¿Qué le digo?', ts: new Date().toISOString() }], 'Que lo esperamos a las tres');
  cola.c_envio_armadas = null; ok(antes(ARM[0]) === ARM[0], '6 · (control) escrita por él sí es su orden de enviar');
  toca(ARM[0], true); ok(antes(ARM[0]) === '' && antes('Respóndele al huésped') === 'Respóndele al huésped', '6 · la opción armada tampoco es su orden un turno después; lo que él pidió, sí', 'envioArmadaRecordar_ en pendResponder_ y envioArmadaReciente_ en envioOrdenAntes_');
  e.x = { id: 'pd1', origen: 'chat', tipo: 'aviso', titulo: 'T', detalle: e.ENVIO_ARMADA_FRASE_ + ' Aceptar', contexto: '{}' }; e.pendResponder_({}, { id: 'pd1', texto: 'Sí, mándalo' }); ok(!turnos.pop().freno, '6 · una marca vieja en el detalle de la tarjeta no frena su sí de verdad');
  e.falla = true; try { toca(ARM[0], true); } catch (x) {} ok(e.ENVIO_ARMADA_TURNO_ === false, '6 · la marca se apaga aunque el turno se caiga'); }

/* 7. pendCrear_ de verdad: lo que el modelo no ve como decisión no se borra en una hora; la red de salidas no depende de él */
{ const filas = [], p = Object.assign(vm.createContext({ console: { log() {}, error() {} }, decisionOrigen_: () => ({ ctx: null, marca: { sin_decision: 1 } }), tituloCorto_: t => t, temaCrear_: () => ({ id: 't' }), candadoTomar_: () => () => {}, pcSucio_() {}, celdaSegura_: x => x, hojaPend_: () => ({ appendRow: r => filas.push(r) }), PEND_CAB_: ['tipo', 'contexto'], PEND_VENCE_H_: { atencion: 720 }, PEND_HORA_: 3600000 }));
  vm.runInContext([fn(PEN, 'pendCrear_'), fn(PEN, 'pendVivo_')].join('\n'), p);
  const f = p.pendCrear_({ email: 'juan@x.test' }, { tipo: 'atencion', titulo: 'Tres llamadas sin contestar', resumen: 'x' }, { origen: 'cerebro' });
  ok(filas[0].join() === 'atencion,{"sin_decision":1}' && p.pendVivo_(f, f.ts + 5 * 3600000), '7 · si el modelo dice que no hay nada que decidir, la tarjeta sigue viva a las 5 horas', 'pendCrear_ no cambia c.tipo');
  const s = vm.createContext({ console }); vm.runInContext(gs('redsalidas.js'), s);
  [{ ok: true, salidas: 3, faltan: [{ propiedad: 'Z1 - Prueba', propuesta: '' }] }, null].forEach(r => { const t = s.redSalidasTarjeta_('noche', '2026-12-23', r, 'HTTP 500').c, cx = c.decisionContexto_(t.contexto);
    ok(cx && !cx.armada && cx.opciones.length === 3 && !cx.opciones.some(o => c.DECISION_MANDA_.test(o)) && pone({ origen: 'red_salidas', resumen: t.resumen, contexto: cx }).seccion === 'atencion', '7 · la red de salidas trae sus opciones fijas, sin IA' + (r ? '' : ' (también si Epi no contesta)')); }); }

/* 8. La opción armada le llega a Claudio con su origen */
{ let va = ''; const q = '¿Borro las filas viejas?', mm = { id: 'm1', nombre: 'Filas', ultima_pregunta: q, accion: { de: q, contexto: { armada: 1, opciones: ['Borrar las viejas', 'Dejarlas'] } } };
  const s = vm.createContext({ microLeer_: () => mm, microEsSubelo_: () => '', paraClaudeCrear_: (a, i) => { va = i.que_quiere; return { ok: true, claude: true }; } });
  vm.runInContext([fn(gs('decisionpieza.js'), 'decisionNorm_'), fn(gs('decisionpieza.js'), 'decisionEsArmada_'), fn(gs('decisionpieza.js'), 'decisionMicroCtx_'), /var MICRO_ARMADA_NOTA_ = [^\n]*/.exec(gs('microproyectos.js'))[0], fn(gs('microproyectos.js'), 'microResponder_')].join('\n'), s);
  s.microResponder_({}, 'm1', 'Borrar las viejas'); ok(/la redactó un modelo/.test(va) && /no aprueba borrar datos, pagar, cambiar llaves/.test(va), '8 · Claudio sabe que la opción la redactó un modelo y que no aprueba borrar, pagar, llaves ni escribir a terceros');
  s.microResponder_({}, 'm1', 'Sí, bórralas todas'); ok(!/la redactó un modelo/.test(va), '8 · lo que Juan escribe le llega como palabra suya'); }
ok(/m\.ya_no_pide && estado === 'pregunta'\) return/.test(PCL), '8 · si Juan ya contestó, la pregunta no se le vuelve a mandar');
ok(/san-dc-tx p\{[^}]*white-space:pre-wrap/.test(NAV), '8 · el texto exacto se ve con sus renglones');
process.exit(fallo);

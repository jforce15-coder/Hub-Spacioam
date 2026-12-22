/* Toda decisión trae qué pasa, sus opciones y «Tu propia versión»; lo que no, va a Notificaciones (Juan, 22-dic-2026).
   Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md). Uso: node .github/decision-con-opciones.js [apps-script]
   Corre el módulo de verdad (apps-script/decisionpieza.js) con dobles: ni red, ni hojas, ni IA. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..'), DIR = path.resolve(process.argv[2] || path.join(RAIZ, 'apps-script'));
const gs = f => fs.readFileSync(path.join(DIR, f), 'utf8'), js = f => fs.readFileSync(path.join(RAIZ, 'js', f), 'utf8');
let fallo = 0; const ok = (c, m, como) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + (como ? '. ' + como : '')); fallo = 1; } };
const fn = (s, n) => { const i = s.indexOf('function ' + n + '('); if (i < 0) return ''; let k = s.indexOf('{', i), h = 0; for (; k < s.length; k++) { if (s[k] === '{') h++; else if (s[k] === '}' && --h === 0) break; } return s.slice(i, k + 1); };

let dice = '', llamadas = 0; const guardados = [];
const c = { console: { log() {}, error() {} }, CFG: { MODELO_CLASIFICADOR: 'barato' }, MICRO_ESTADOS_: { pregunta: 'pregunta', trabajo: 'trabajo' },
  claude_: () => { llamadas++; return dice; }, microGuardar_: m => guardados.push(m.id) };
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
['Claudio no pudo: falta la llave del banco.', 'Claudio no pudo: necesito tu permiso para el calendario.', '¿Uso el cálido o el blanco?'].forEach(t => ok(!c.decisionFalloTecnico_(t), '2 · sí es de Juan: ' + t));

/* 3. La única puerta */
const pone = x => c.decisionRepartir_([Object.assign({ seccion: 'atencion', id: 'pd9', titulo: 'Algo', ruta: { k: 'spacio', subproyecto: 'x' } }, x)])[0];
const buena = pone({ contexto: { pasaba: 'Hay dos fondos.', necesito: '¿Cuál?', opciones: ['Cálido', 'Blanco'], recomendada: { texto: 'Cálido', porque: 'Se lee mejor.' } } });
ok(buena.seccion === 'atencion' && buena.decision.pasa === 'Hay dos fondos.' && buena.decision.opciones[0].rec && buena.decision.porque === 'Se lee mejor.' && buena.tarjeta.opciones.length === 2 && buena.recomendada === 'Cálido', '3 · con qué pasa y opciones entra a Decidir, con la recomendada y su porqué');
ok(pone({ resumen: 'Tengo una duda.', responder: true }).seccion === 'leer', '3 · sin opciones no entra: va a Notificaciones');
ok(pone({ contexto: { pasaba: 'Algo.', opciones: ['Ver la duda', 'Háblalo con Claudio', 'Sí'] } }).seccion === 'leer', '3 · «Ver la duda» y «Háblalo con Claudio» no cuentan como opciones');
ok(pone({ tipo_tarjeta: 'desbloquear', resumen: 'Renueva la licencia' }).decision.opciones.map(o => o.texto).join() === 'Ya lo hice,Hazlo tú si se puede,Ya no hace falta', '3 · lo que solo él puede hacer también trae sus opciones');
ok(pone({ resumen: 'Un huésped espera.', tarjeta: { tipo: 'pregunta', opciones: ['Sí, mándalo', 'Yo le escribo'], envio: { propuesta: 'Hola, sí hay parqueo.' } } }).decision.texto === 'Hola, sí hay parqueo.', '3 · si con su sí sale un mensaje, la pieza lleva el texto exacto');

/* 4. Armar una vez */
const J = o => JSON.stringify(Object.assign({ decision: true, pasa: 'Un proveedor subió el precio.', problema: 'Vence el viernes.', necesito: '¿Qué hacemos?', opciones: ['Envíale que aceptamos', 'Buscar otro proveedor', 'Más tarde'], recomendada: 'Buscar otro proveedor', porque: 'Hay uno más barato.' }, o));
dice = 'Claro: ' + J(); let r = c.decisionArmar_({ titulo: 'Precio', dijo: 'x', fijas: [] });
ok(r && r.ctx && r.ctx.armada === 1 && r.ctx.opciones.join('|') === 'Prepárame el mensaje y lo apruebo|Buscar otro proveedor', '4 · una opción armada nunca manda un mensaje (pide preparar el texto) y «Más tarde» no cuenta', 'decisionOpcionSegura_ y DECISION_FLOJA_ en apps-script/decisionpieza.js');
dice = J({ recomendada: 'Sí, mándalo' }); r = c.decisionArmar_({ titulo: 'x', dijo: 'x', fijas: ['Sí, mándalo', 'No'] });
ok(r.ctx.opciones.join('|') === 'Sí, mándalo|No' && !r.ctx.armada, '4 · las opciones que ya venían no cambian ni una letra');
dice = '{"decision":false}'; ok(c.decisionOrigen_({ titulo: 'Ya quedó', resumen: 'Terminó.' }, {}).no === true, '4 · lo que no pide decidir nada nace como aviso');
llamadas = 0; ok(c.decisionOrigen_({ titulo: 'x', tarjeta: { tipo: 'pregunta', opciones: ['Sí', 'No'] } }, { push: false }).marca === null && llamadas === 0, '4 · lo que ya trae opciones y no avisa no espera a la IA (el chat no se hace lento)');
dice = ''; const sin = c.decisionOrigen_({ titulo: 'x', resumen: 'y' }, {}); ok(!sin.no && !sin.ctx && sin.marca.intentos === 1, '4 · si el modelo no contesta, se anota el intento (no se pierde ni se muestra a medias)');
ok(c.decisionFalta_(null) && c.decisionFalta_({ intentos: 2 }) && !c.decisionFalta_({ intentos: 3 }) && !c.decisionFalta_({ sin_decision: 1 }) && !c.decisionFalta_({ recomendada: {} }), '4 · como mucho 3 intentos y nunca dos veces lo ya armado');
dice = J(); llamadas = 0; const m = { id: 'm1', nombre: 'Recibos', estado: 'pregunta', ultima_pregunta: '¿Cuál fondo?', opciones: [], ajustes: [] };
ok(c.decisionMicroArmar_(m) && c.decisionMicroArmar_(m) && llamadas === 1 && m.opciones.length === 2 && guardados.length === 1, '4 · la pregunta de Claudio se arma UNA vez y queda guardada en su microproyecto');
m.ultima_pregunta = 'Otra pregunta'; ok(c.decisionMicroCtx_(m) === null, '4 · con otra pregunta, lo armado antes ya no vale');

/* 5. Los ganchos: el origen, la isla y las tres pantallas */
const PEN = gs('pendientes.js'), PCL = fn(gs('paraclaude.js'), 'paraClaudeRespuesta_'), NAV = js('sa-nav.js'), DES = js('sa-destino.js');
ok(/decisionOrigen_\(c, o/.test(fn(PEN, 'pendCrear_')) && /decisionRepartir_\(items\)/.test(fn(PEN, 'pendItems_')), '5 · pendCrear_ arma en el origen y pendItems_ pasa todo por la única puerta');
ok(/"armada":1/.test(fn(PEN, 'pendResponder_')), '5 · al contestar una opción armada se recuerda que no es el sí a un texto');
ok(PCL.indexOf('soltar(); if (avisar)') > 0 && PCL.indexOf('decisionMicroArmar_(m)') > 0, '5 · la IA corre después de soltar el candado');
ok(!/claude_(pregunta|fallo): \[/.test(gs('mensajes.js')), '5 · la isla no ofrece «Ver la duda» ni «Ver qué pasó» como respuesta');
['pvParaTarjeta', 'pvDecidir', 'pendTarjeta'].forEach(n => ok(/pvDecide\(p\)/.test(fn(NAV, n)) && /TU_VERSION/.test(fn(NAV, n)), '5 · ' + n + ' usa la misma pieza y «Tu propia versión»', 'usa pvDecide y TU_VERSION (js/sa-nav.js)'));
ok(!/Tócale «Háblalo|Otra respuesta/.test(NAV) && /tuVersion\(m, vc\)/.test(DES) && /mensaje_responder", \{ id: m\.id, texto: t \}/.test(DES), '5 · ninguna pantalla manda a chatear para poder decidir, y la isla acepta tu propia versión escrita');
ok(/\["desarrollo", "Desarrollo"\], \["operativas", "Operativas"\], \["administrativas", "Administrativas"\]/.test(NAV) && c.DECISION_GRUPOS_.map(g => g.k + g.n).join() === 'desarrolloDesarrollo,operativasOperativas,administrativasAdministrativas', '5 · las tres clases son las mismas en el Hub y en la pantalla');
process.exit(fallo);

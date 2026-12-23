/* Un solo contrato para las respuestas (A2UI v1.0, issue #1113; apps-script/ui.js, js/sa-ui.js, ds/ui/catalogo-v1.json).
   Sin internet ni Google, con dobles. Revisa:
   1. el lector del Hub (uiLeerOpciones_) y el del cliente (SAChat.opciones, para los mensajes viejos) leen igual;
   2. texto → superficie válida; fuera del catálogo → rechazo; 6 opciones → sin tarjeta (queda el texto);
   3. ui.js y js/sa-ui.js usan los mismos límites, íconos, acciones, componentes y reglas del catálogo; un solo iconoOpcion;
   4. el punto único (uiAccion_) manda cada action a su lugar con la opción exacta: chat, Decisión del equipo, Pendientes;
   5. formularios (P1 A y P2 A): las reglas @checks dan lo mismo en el Hub y en el cliente, y el Hub rechaza lo vacío;
   6. WhatsApp (P4 de Juan): hasta 3 → botones; 4 a 10 urgente o única → lista; varias no urgentes → 3 botones y «Ver todas»;
      un botón o una fila «ui|…» ya no pierde su id;
   7. voz (Modo calle): la superficie en una frase y «la B», «la segunda», «la última» o el título → la misma action.
   node .github/ui-contrato.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');
const DIR = process.argv[2] || path.join(RAIZ, 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

const llamadas = [];
const ctx = {
  console, JSON, Date, Math, String, Number, Object, Array, RegExp,
  s_: v => (v === null || v === undefined || typeof v === 'object') ? '' : String(v),
  chatSesAdm_: ses => (ses && ses.email ? { email: ses.email, nombre: 'Juan Prueba' } : null),
  opFilas_: () => ctx._filas || [],
  opProcesar_: (adm, texto, canal, fotos, nota) => { llamadas.push({ f: 'opProcesar_', texto, canal, nota }); return { ok: true, yo: { texto }, alma: { texto: 'Listo.' } }; },
  pendResponder_: (ses, b) => { llamadas.push({ f: 'pendResponder_', b }); return { ok: true, a: 'alma', respuesta: 'Listo.' }; },
  pendResponderAnotado_: (ses, b) => ctx.pendResponder_(ses, b),   // la puerta que además la anota para «Ya respondiste» (pendientes.js)
  decisionDesdeAccion_: (adm, a, canal) => { llamadas.push({ f: 'decisionDesdeAccion_', a, canal }); return { ok: true }; },
  adminPorTel_: wa => (wa === '50255550100' ? { email: 'juan@prueba', nombre: 'Juan Prueba' } : null),
  decAlAgente_: (wa, texto, id) => { llamadas.push({ f: 'decAlAgente_', wa, texto, id }); return true; },
  AGENTE_APP_: false
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(DIR, 'ui.js'), 'utf8'), ctx, { filename: 'ui.js' });
const SAUi = require(path.join(RAIZ, 'js', 'sa-ui.js'));
const SAChat = require(path.join(RAIZ, 'js', 'sa-chat.js'));
const CAT = JSON.parse(fs.readFileSync(path.join(RAIZ, 'ds', 'ui', 'catalogo-v1.json'), 'utf8'));
const X = ctx;
const plano = o => JSON.parse(JSON.stringify(o));

/* ── 1 · Un lector: el del Hub y el del cliente leen igual ── */
const TEXTOS = [
  '¿Lo pido?\n• Mándalo\n• Agregar algo\n• No lo envíes',
  'Te paso el resumen.\n\n¿Qué hacemos con el 3B?\n\n- Que espere 30 minutos — en el lobby, con café\n- Pasarlo al 5A — ya está limpio\n- Escribirle a Limpieza\n\nDime y lo hago.',
  'Encontré dos horarios. ¿Cuál te sirve?\n1. Martes 9:00\n2. Jueves 14:00',
  'Elige uno:\n[[opciones]] Sí, confírmalo | No, espera | Cambiar la hora [[/opciones]]',
  '¿Cuál?\n[[opciones]]\nA · Devolver la noche — compensar\nB · Técnico hoy\n[[/opciones]]',
  'Lista larga:\n¿Qué compramos?\n• Café\n• Azúcar\n\n• Leche\n• Pan',
  '¿Seis opciones?\n• uno\n• dos\n• tres\n• cuatro\n• cinco\n• seis',
  'Sin opciones, solo un texto normal con una pregunta al final?',
  '¿Larga?\n• ' + 'x'.repeat(95) + '\n• corta'
];
TEXTOS.forEach((t, i) => {
  const h = X.uiLeerOpciones_(t), c = SAChat.opciones(t);
  const igual = (!h && !c) || (h && c && h.texto === c.texto && JSON.stringify(plano(h.opciones)) === JSON.stringify(c.opciones.map(o => Object.assign({ titulo: o.titulo }, o.detalle ? { detalle: o.detalle } : {}))));
  ok(igual, '1 · texto ' + (i + 1) + ': el Hub y el cliente leen las mismas opciones' + (h ? ' (' + h.opciones.length + ')' : ' (ninguna)'));
});
ok(JSON.stringify(plano(X.chatOpciones_(TEXTOS[0]))) === JSON.stringify({ pregunta: '¿Lo pido?', opciones: ['Mándalo', 'Agregar algo', 'No lo envíes'] }), '1 · chatOpciones_ (Pendientes, Claudio, voz) sigue con su forma de siempre');
const fuentes = ['chat.js', 'pendientes.js', 'pendlimpieza.js', 'calle.js', 'microproyectos.js', 'decisiones.js'].map(f => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n');
ok(!/function chatOpciones_\(/.test(fuentes) && (fs.readFileSync(path.join(DIR, 'ui.js'), 'utf8').match(/function chatOpciones_\(/g) || []).length === 1, '1 · el lector del servidor vive solo en ui.js');

/* ── 2 · Texto → superficie; fuera del catálogo, rechazo ── */
const d1 = X.uiDeTexto_(TEXTOS[1], 'chat:op1');
ok(d1.superficie && X.uiValidar_(d1.superficie) === '' && d1.superficie.version === '1.0' && d1.superficie.createSurface.catalogId === CAT.catalogId, '2 · texto con opciones → superficie A2UI v1.0 válida del catálogo Spacio AM v1');
ok(d1.texto.indexOf('Pasarlo') < 0 && /Dime y lo hago/.test(d1.superficie.createSurface.dataModel.texto), '2 · el texto de la superficie va sin las opciones');
const l1 = X.uiLeer_(d1.superficie);
ok(l1.pregunta === '¿Qué hacemos con el 3B?' && l1.opciones[1].titulo === 'Pasarlo al 5A' && l1.opciones[1].detalle === 'ya está limpio' && l1.opciones[1].accion.name === 'chat.elegir' && l1.opciones[1].accion.context.opcion === 2, '2 · cada opción con su título, detalle y action (chat.elegir, opción 2)');
ok(!X.uiDeTexto_(TEXTOS[6], 'chat:op2').superficie && !X.uiDeTexto_(TEXTOS[7], 'chat:op3').superficie, '2 · 6 opciones o sin opciones → sin tarjeta (queda el texto)');
const mal = (f, m) => { const s = plano(d1.superficie); f(s); ok(X.uiValidar_(s) !== '' && X.uiParse_(JSON.stringify(s)) === null, '2 · rechaza: ' + m); };
mal(s => { s.createSurface.components.push({ id: 'v', component: 'Video', url: 'x' }); }, 'un componente fuera del catálogo');
mal(s => { s.createSurface.components[1].onclick = 'x()'; }, 'un campo que el catálogo no tiene');
mal(s => { s.createSurface.catalogId = 'https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json'; }, 'otro catálogo');
mal(s => { s.createSurface.components[1].titulo = 'x'.repeat(91); }, 'un título de más de 90 letras');
mal(s => { s.createSurface.components[1].action.event.name = 'borrar.todo'; }, 'una acción que no está en el catálogo');
mal(s => { s.createSurface.surfaceId = 'otra:cosa'; }, 'un surfaceId fuera de chat:, dec: o pend:');
mal(s => { const c = s.createSurface.components; for (let i = 4; i <= 6; i++) { c.push(Object.assign(plano(c[1]), { id: 'o' + i })); c[0].children.push('o' + i); } }, 'seis opciones');
mal(s => { s.createSurface.components.push(Object.assign(plano(s.createSurface.components[1]), { id: 'suelto' })); }, 'un componente suelto');
mal(s => { s.createSurface.components[0].children = ['o1']; }, 'una sola opción');
mal(s => { s.createSurface.components[1].action.event.context = { x: { '@call': 'borrar' } }; }, 'un context con una llamada');
mal(s => { s.version = '0.9'; }, 'otra versión del protocolo');

/* ── 3 · Una sola fuente: catálogo, Hub y cliente ── */
ok(JSON.stringify(plano(X.UI_LIM_)) === JSON.stringify(CAT.limites), '3 · ui.js usa los límites del catálogo');
ok(JSON.stringify(plano(X.UI_ICONOS_)) === JSON.stringify(CAT.iconos) && JSON.stringify(Object.keys(SAUi.ICONOS)) === JSON.stringify(CAT.iconos), '3 · los íconos del catálogo, de ui.js y de sa-ui.js son los mismos');
ok(JSON.stringify(plano(X.UI_ACCIONES_)) === JSON.stringify(Object.keys(CAT.acciones)), '3 · las acciones de ui.js son las del catálogo');
ok(JSON.stringify(Object.keys(X.UI_PROPS_)) === JSON.stringify(Object.keys(CAT.components)) && Object.keys(CAT.components).every(k => Object.keys(CAT.components[k].properties).every(p => X.UI_PROPS_[k][p])), '3 · los componentes y sus campos de ui.js son los del catálogo');
ok(JSON.stringify(plano(X.UI_CHECKS_)) === JSON.stringify(CAT.checks), '3 · las reglas @checks de ui.js son las del catálogo');
ok(SAUi.CATALOGO === X.UI_CATALOGO_ && CAT.catalogId === X.UI_CATALOGO_, '3 · el mismo catalogId en el Hub, el cliente y el catálogo');
ok(SAChat.iconoOpcion('Mándalo') === SAUi.iconoOpcion('Mándalo') && SAUi.iconoOpcion('Escribirle a Limpieza') === 'chat' && SAUi.iconoOpcion('No lo envíes') === 'x', '3 · sa-chat usa el iconoOpcion de sa-ui (uno solo, con la regla «chat»)');
const hubHtml = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8'), chatJs = fs.readFileSync(path.join(RAIZ, 'js', 'sa-chat.js'), 'utf8');
ok(!/cancel\|descart\|no,/.test(hubHtml) && !/cancel\|descart\|no,/.test(chatJs) && (fs.readFileSync(path.join(RAIZ, 'js', 'sa-ui.js'), 'utf8').match(/cancel\|descart\|no,/g) || []).length === 1, '3 · las reglas del ícono no están copiadas en index.html ni en sa-chat.js');
['index.html', 'alma/index.html', 'alma/conversaciones.html'].forEach(f => {
  const t = fs.readFileSync(path.join(RAIZ, f), 'utf8'), iu = t.indexOf('js/sa-ui.js?v='), ic = t.indexOf('js/sa-chat.js?v=');
  ok(iu > 0 && ic > iu, '3 · ' + f + ' carga sa-ui.js antes que sa-chat.js');
});
ok(JSON.stringify(SAUi.leer(d1.superficie).opciones.map(o => o.titulo)) === JSON.stringify(l1.opciones.map(o => o.titulo)) && SAUi.leer(d1.superficie).pregunta === l1.pregunta, '3 · el cliente lee la superficie igual que el Hub');

/* ── 4 · El punto único ── */
ctx._filas = [{ id: 'op1', de: 'alma', ts: new Date().toISOString(), ui: d1.superficie }];
const ses = { email: 'juan@prueba' };
const a2 = SAUi.accion(SAUi.leer(d1.superficie), 'o2', SAUi.leer(d1.superficie).opciones[1].evento, {}, '');
llamadas.length = 0; const r2 = X.uiAccion_(ses, { accion: a2, canal: 'app' });
const pc = llamadas.filter(x => x.f === 'opProcesar_')[0];
ok(r2.ok && pc && pc.texto === 'Pasarlo al 5A' && pc.canal === 'app' && /opción 2 \(«Pasarlo al 5A»\)/.test(pc.nota) && /1\. Que espere 30 minutos · 2\. Pasarlo al 5A/.test(pc.nota), '4 · chat.elegir → Alma recibe la opción exacta y las demás (nada de adivinar por el texto)');
const falsa = Object.assign({}, a2, { userMessage: 'Otra cosa', sourceComponentId: 'o3' });
llamadas.length = 0; X.uiAccion_(ses, { accion: falsa, canal: 'hub' });
ok(llamadas[0] && llamadas[0].texto === 'Escribirle a Limpieza', '4 · el texto sale de la superficie guardada, no del que manda la pantalla');
ok(X.uiAccion_(null, { accion: a2 }).error === 'session' && X.uiAccion_(ses, { accion: Object.assign({}, a2, { name: 'borrar' }) }).ok === false, '4 · sin sesión o con una acción fuera del catálogo, no pasa nada');
const sp = X.uiPendiente_('pd77', '¿Lo agendo?', ['Sí, mañana', 'No']);
const ap = SAUi.accion(SAUi.leer(sp), 'o1', SAUi.leer(sp).opciones[0].evento, {}, '');
llamadas.length = 0; X.uiAccion_(ses, { accion: ap, canal: 'app' });
ok(llamadas[0] && llamadas[0].f === 'pendResponder_' && llamadas[0].b.id === 'pd77' && llamadas[0].b.texto === 'Sí, mañana' && llamadas[0].b.accion.context.opcion === 1, '4 · pendiente.responder → pendResponder_ con su id y la opción exacta');
ok(/opción 1: «Sí, mañana»/.test(X.uiNotaPendiente_(llamadas[0].b.accion, 'pd77')) && X.uiNotaPendiente_(llamadas[0].b.accion, 'otro') === '', '4 · la nota de Pendientes lleva la opción exacta (y solo para esa tarjeta)');
const ad = { name: 'decision.elegir', surfaceId: 'dec:dc1', sourceComponentId: 'o2', context: { id: 'dc1', letra: 'B' }, userMessage: 'B · Pasarlo al 5A' };
llamadas.length = 0; X.uiAccion_(ses, { accion: ad, canal: 'hub' });
ok(llamadas[0] && llamadas[0].f === 'decisionDesdeAccion_' && llamadas[0].a.context.letra === 'B', '4 · decision.elegir → la Decisión del equipo con su id y su letra');

/* ── 5 · Formularios (P1 A y P2 A) ── */
const otra = X.uiTarjeta_('dec:dc9', { pregunta: '¿Qué le respondemos?', opciones: [
  { titulo: 'Que espere', letra: 'A', name: 'decision.elegir', context: { id: 'dc9', letra: 'A' }, userMessage: 'A · Que espere' },
  { titulo: 'Otra respuesta…', name: 'decision.otra', context: { id: 'dc9', texto: { '@path': '/otra' } },
    campo: { etiqueta: 'Tu respuesta', ruta: '/otra', checks: [{ condition: { '@call': 'required', args: { value: { '@path': '/otra' } } }, message: 'Falta escribir' }] } }] });
ok(X.uiValidar_(otra) === '', '5 · «Otra respuesta…» con su Campo dentro de la tarjeta es válida');
const lo = X.uiLeer_(otra), lc = SAUi.leer(otra);
ok(lo.opciones[1].campo && lo.opciones[1].campo.ruta === '/otra' && lc.opciones[1].campo && lc.opciones[1].campo.checks.length === 1, '5 · el Hub y el cliente ven el campo y su regla');
const vacia = { name: 'decision.otra', surfaceId: 'dec:dc9', sourceComponentId: 'o2', context: { id: 'dc9', texto: '' }, userMessage: '' };
ok(X.uiRevisarCampos_(lo, Object.assign({}, vacia, { userMessage: ' ' })) === 'Falta escribir' && X.uiRevisarCampos_(lo, Object.assign({}, vacia, { context: { id: 'dc9', texto: 'Que lo lleven a desayunar' }, userMessage: 'Que lo lleven a desayunar' })) === '', '5 · el Hub vuelve a revisar: vacío → «Falta escribir»; con texto, pasa');
const casos = [
  [{ '@call': 'required', args: { value: { '@path': '/a' } } }, { a: '' }], [{ '@call': 'required', args: { value: { '@path': '/a' } } }, { a: 'x' }],
  [{ '@call': 'length', args: { value: { '@path': '/a' }, min: 2, max: 4 } }, { a: 'xyz' }], [{ '@call': 'length', args: { value: { '@path': '/a' }, max: 2 } }, { a: 'xyz' }],
  [{ '@call': 'not', args: { value: { '@call': 'required', args: { value: { '@path': '/a' } } } } }, { a: '' }],
  [{ '@call': 'or', args: { values: [{ '@call': 'required', args: { value: { '@path': '/a' } } }, { '@call': 'required', args: { value: { '@path': '/b' } } }] } }, { a: '', b: ['x'] }],
  [{ '@call': 'and', args: { values: [{ '@call': 'required', args: { value: { '@path': '/a' } } }, { '@call': 'required', args: { value: { '@path': '/b' } } }] } }, { a: 'x', b: [] }]];
ok(casos.every(([c, dm]) => { const ch = [{ condition: c, message: 'mal' }], val = r => dm[r.slice(1)]; return X.uiChecar_(ch, val) === SAUi.checar(ch, val); }), '5 · las reglas @checks dan lo mismo en el Hub y en el cliente (' + casos.length + ' casos)');
const varias = { version: '1.0', createSurface: { surfaceId: 'chat:op9', catalogId: X.UI_CATALOGO_, dataModel: { texto: '¿Qué días le doy al plomero?', elegidas: [], fecha: '', resuelto: '' }, components: [
  { id: 'root', component: 'TarjetaAccion', pregunta: '¿Qué días le doy?', children: ['v'], resuelto: { '@path': '/resuelto' } },
  { id: 'v', component: 'ElegirVarias', opciones: [{ valor: 'ma', titulo: 'Martes 1', detalle: '9 a 12' }, { valor: 'mi', titulo: 'Miércoles 2' }, { valor: 'ju', titulo: 'Jueves 3' }], valor: { '@path': '/elegidas' },
    otro: 'f', otroTitulo: 'Otro día…', boton: 'Listo', action: { event: { name: 'chat.elegir', context: { elegidas: { '@path': '/elegidas' }, fecha: { '@path': '/fecha' } } } } },
  { id: 'f', component: 'Fecha', etiqueta: 'Otro día', valor: { '@path': '/fecha' } }] } };
ok(X.uiValidar_(varias) === '' && SAUi.leer(varias).varias.opciones.length === 3 && SAUi.leer(varias).varias.otro.tipo === 'Fecha', '5 · Elegir varias con «Otro día…» (Fecha dentro de la fila) es válida y el cliente la lee');
const vmal = plano(varias); vmal.createSurface.components[1].opciones = [{ valor: 'a', titulo: 'Uno' }];
ok(X.uiValidar_(vmal) !== '', '5 · Elegir varias con una sola opción se rechaza');
const av = SAUi.accion(SAUi.leer(varias), 'v', SAUi.leer(varias).varias.evento, { elegidas: ['ma', 'ju'], fecha: '' }, 'Martes 1 · Jueves 3');
ok(JSON.stringify(X.uiAccionLimpia_(av).context.elegidas) === '["ma","ju"]' && X.uiAccionLimpia_(av).userMessage === 'Martes 1 · Jueves 3', '5 · «Listo (2)» manda lo marcado y su resumen');

/* ── 6 · WhatsApp ── */
ok(X.uiFormaWa_(3, { pendientes: 5 }) === 'botones' && X.uiFormaWa_(2, {}) === 'botones', '6 · hasta 3 opciones: botones, siempre');
ok(X.uiFormaWa_(5, { urgente: true, pendientes: 4, enlace: 'https://x' }) === 'lista', '6 · urgente (4 a 10): lista interactiva');
ok(X.uiFormaWa_(5, { pendientes: 1, enlace: 'https://x' }) === 'lista' && X.uiFormaWa_(4, {}) === 'lista', '6 · la única pregunta pendiente: lista');
ok(X.uiFormaWa_(5, { pendientes: 3, enlace: 'https://x' }) === 'botones_enlace', '6 · varias pendientes y ninguna urgente: 3 botones y «Ver todas»');
ok(X.uiFormaWa_(11, { urgente: true }) === 'texto' && X.uiFormaWa_(3, { ventana: false }) === 'texto', '6 · más de 10 o fuera de las 24 h: texto (y lo de siempre)');
const cinco = X.uiDeTexto_('¿Qué hacemos?\n• Uno largo de verdad para cortar aquí\n• Dos\n• Tres\n• Cuatro\n• Cinco', 'chat:op5').superficie;
const wl = X.uiAWhatsApp_(cinco, { pendientes: 1 }), wb = X.uiAWhatsApp_(cinco, { pendientes: 2, enlace: 'https://hub.spacioam.com/alma/index.html' });
ok(wl.tipo === 'lista' && wl.filas.length === 5 && wl.filas.every(f => f.titulo.length <= 24 && /^ui\|chat:op5\|o\d$/.test(f.id)), '6 · la lista: 5 filas de 24 letras como mucho, cada una con su id ui|<superficie>|<opción>');
ok(wb.tipo === 'botones' && wb.botones.length === 3 && /Ver todas: https:\/\/hub\.spacioam\.com\/alma\/index\.html/.test(wb.cuerpo) && wb.botones.every(b => b.titulo.length <= 20), '6 · botones + «Ver todas» con el enlace dentro del texto (3 botones de 20 letras)');
const wd = X.uiAWhatsApp_(otra, { sin: ['decision.otra'] });
ok(wd.tipo === 'botones' && wd.botones.length === 1 && wd.botones[0].id === 'dec:dc9:A', '6 · la Decisión del equipo conserva los ids dec:<id>:<letra> y «Otra respuesta» no va como botón');
ctx._filas = [{ id: 'op5', de: 'alma', ts: new Date().toISOString(), ui: cinco }];
llamadas.length = 0;
const entro = X.uiWaEntrante_({ id: 'wamid.1', type: 'interactive', interactive: { type: 'list_reply', list_reply: { id: 'ui|chat:op5|o1', title: 'Uno largo de verdad pa…' } } }, '50255550100');
ok(entro === true && llamadas[0] && llamadas[0].f === 'decAlAgente_' && llamadas[0].texto === 'Uno largo de verdad para cortar aquí', '6 · una fila de lista «ui|…» ya no pierde su id: entra con el título completo de la superficie');
ok(X.uiWaEntrante_({ id: 'w2', type: 'interactive', interactive: { button_reply: { id: 'dec:dc1:A', title: 'A' } } }, '50255550100') === false, '6 · los botones dec: siguen yendo a la Decisión del equipo (decisionWaEntrante_)');
const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
ok(cod.indexOf('uiWaEntrante_(m, wa)') > cod.indexOf('decisionWaEntrante_(m, wa,') && cod.indexOf('uiWaEntrante_(m, wa)') > 0, '6 · el webhook de WhatsApp atiende los ids ui| (después de las decisiones)');

/* ── 7 · Voz (Modo calle) ── */
const sv = X.uiDeTexto_(TEXTOS[0], 'chat:op7').superficie;
ok(X.uiAVoz_(sv) === '¿Lo pido? La A, mándalo. La B, agregar algo. O la C, no lo envíes.', '7 · la superficie en una frase para el oído');
const frases = [['la B', 'o2'], ['Alma, la segunda', 'o2'], ['opción 3', 'o3'], ['la última', 'o3'], ['Mándalo.', 'o1'], ['la de agregar algo', 'o2'], ['La primera, por favor', 'o1'], ['c', 'o3']];
frases.forEach(([f, id]) => { const a = X.uiDeVoz_(f, sv); ok(a && a.sourceComponentId === id && a.name === 'chat.elegir' && a.surfaceId === 'chat:op7', '7 · «' + f + '» → ' + id); });
['Mándale un mensaje a Ana para mañana', 'a', 'la cuarta', 'quiero saber cuántas llegadas hay hoy'].forEach(f => ok(X.uiDeVoz_(f, sv) === null, '7 · «' + f + '» no elige nada (sigue como pedido)'));
ctx._filas = [{ id: 'op7', de: 'alma', ts: new Date().toISOString(), ui: sv }];
llamadas.length = 0; const rv = X.uiCalleAccion_({ email: 'juan@prueba', nombre: 'Juan' }, 'la B');
ok(rv && rv.ok && llamadas[0] && llamadas[0].texto === 'Agregar algo' && llamadas[0].canal === 'calle', '7 · «la B» en el Modo calle cuenta como tocarla');
ctx._filas = [{ id: 'op7', de: 'alma', ts: new Date().toISOString(), ui: sv }, { id: 'op8', de: 'yo', ts: new Date().toISOString(), texto: 'otra cosa' }];
ok(X.uiCalleAccion_({ email: 'juan@prueba' }, 'la B') === null, '7 · si ya contestó otra cosa, «la B» sigue como pedido normal');
const calle = fs.readFileSync(path.join(DIR, 'calle.js'), 'utf8');
ok(/uiCalleAccion_\(adm, dicho\)/.test(calle) && /uiAVoz_\(r\.alma\.ui\)/.test(calle), '7 · el Modo calle usa el adaptador de voz (sin tocar el prompt ni ElevenLabs)');

process.exitCode = fallo;

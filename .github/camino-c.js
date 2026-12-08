/* Camino C en las rutas reales (apps-script/caminoc.js, Juan 8-dic-2026: «sí»), con dobles y sin red:
   · una sola función (caminoC_): el script corre antes y sin IA; con la respuesta completa, a lo más la llamada corta final
     (sin herramientas, system fijo que va a la caché, el modelo rápido); sin ella, UNA llamada sin herramientas con el
     SKILL.md fijo (nada del pedido en el system) y el resultado del script en el mensaje;
   · la llamada corta final nunca cambia un dato: si cambia, quita o inventa un número, una hora, un código o un nombre, si
     falla o contesta vacío, sale el texto del script tal cual; con CAMINOC_CALENTAR = 0 no se llama;
   · las respuestas instantáneas (instAgente_) son su primera ruta real: por escrito se calientan; en la voz (llamada y
     calle), La lista y el código de una puerta, no (0 llamadas);
   · nadie copia el camino: instAgente_ y la prueba A/B (pabCaminoC_) pasan por caminoC_ y nadie más llama con su system.
   Decisión 022 (docs/decisiones/022-camino-c.md).
   node .github/camino-c.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

const props = {}, llamadas = [];
let guion = () => null;
const ctx = { console: { log() {}, error() {}, warn() {} }, JSON, Object, Array, String, Number, Date, RegExp, Math, Boolean, isNaN,
  CFG: { MODELO_REDACTOR: 'modelo-de-siempre', TZ: 'America/Guatemala' },
  rapidoModelo_: () => 'modelo-rapido',
  claudeTools_: (modelo, system, msgs, tools, max, opc) => { llamadas.push({ modelo, system, msgs: JSON.parse(JSON.stringify(msgs)), tools, max, opc }); return guion(system, msgs, tools, opc); },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] == null ? null : props[k], setProperty: (k, v) => { props[k] = String(v); } }) },
  recHoy_: () => '2026-12-08', pendEncolar_: () => {} };
vm.createContext(ctx);
vm.runInContext(leer('caminoc.js'), ctx, { filename: 'caminoc.js' });
vm.runInContext(leer('instantaneas.js'), ctx, { filename: 'instantaneas.js' });
const CAL = vm.runInContext('CAMINOC_CALENTAR_SYSTEM_', ctx);
const resp = t => ({ usage: { input_tokens: 200, output_tokens: 40 }, content: [{ type: 'text', text: t }] });
const nuevas = n => llamadas.slice(n);

/* 1 · La llamada corta final no cambia datos. */
const ORIG = 'Hoy llegan 3: Ana (Prueba 1102, 15:00), Luis (Prueba 1105) y Marta (Mónaco B7). Falta el registro de Luis.';
const M = (a, b) => ctx.caminoCMismosDatos_(a, b);
ok(M(ORIG, 'Hoy te llegan 3 huéspedes: Ana a Prueba 1102 a las 15:00, Luis a Prueba 1105 y Marta a Mónaco B7. Solo a Luis le falta el registro.'), 'datos: la versión cálida con los mismos números, horas y nombres pasa');
ok(!M(ORIG, 'Hoy te llegan 3 huéspedes: Ana a Prueba 1102 a las 15:30, Luis a Prueba 1105 y Marta a Mónaco B7. A Luis le falta el registro.'), 'datos: una hora cambiada (15:00 → 15:30) no pasa');
ok(!M(ORIG, 'Hoy te llegan 3 huéspedes: Ana a Prueba 1102 a las 15:00 y Luis a Prueba 1105, en Mónaco B7. A Luis le falta el registro.'), 'datos: un nombre que se cae (Marta) no pasa');
ok(!M(ORIG, 'Hoy te llegan tres huéspedes: Ana a Prueba 1102 a las 15:00, Luis a Prueba 1105 y Marta a Mónaco B7. A Luis le falta el registro.'), 'datos: un número escrito en letras («tres») no pasa');
ok(!M(ORIG, 'Hoy te llegan 3: Ana a Prueba 1102 a las 15:00 por 2 noches, Luis a Prueba 1105 y Marta a Mónaco B7. A Luis le falta el registro.'), 'datos: un número inventado (2 noches) no pasa');
ok(!M('Sucely no tiene ruta asignada hoy.', 'Hoy no hay ruta asignada para ella.') && M('Sucely no tiene ruta asignada hoy.', 'Hoy Sucely no tiene ninguna ruta asignada.'), 'datos: un nombre al empezar la oración también cuenta');
ok(!M(ORIG, '') && !M(ORIG, ORIG + ' ' + ORIG + ' ' + ORIG), 'datos: vacío o mucho más largo no pasa');
ok(M('Ruta de Ana hoy: 3 limpiezas. 1103 a las 10:00, 905 a las 12:30 y 404 a las 15:00.', 'Hoy Ana tiene 3 limpiezas: la del 1103 a las 10:00, la del 905 a las 12:30 y la del 404 a las 15:00.'),
  'datos: «Ruta», «Reserva» o «Tareas» al empezar no son nombres (8-dic: la versión cálida buena se rechazaba)');

{ const k = llamadas.length;
  const lista = ctx.caminoCCalentar_('Hoy llegan 8: Ana (Prueba 1), Luis (Prueba 2), Marta (Prueba 3), Pedro (Prueba 4), Sara (Prueba 5), Tomás (Prueba 6), Inés (Prueba 7) y Raúl (Prueba 8).', {});
  ok(llamadas.length === k && !lista.calentado, 'una lista larga de nombres no gasta la llamada corta final (vuelve igual: medido el 8-dic)'); }
/* 2 · caminoC_ con la respuesta completa: solo la llamada corta final. */
const plantilla = { id: 'dia', script: e => ({ n: e.n }), completa: r => ({ n: r.n, texto: 'Hoy hay ' + r.n + ' llegadas en Prueba 1102.' }) };
let n0 = llamadas.length;
guion = (system, msgs) => resp('¡Buenas! Hoy tienes ' + JSON.parse(msgs[0].content).texto.match(/\d+/)[0] + ' llegadas en Prueba 1102.');
let c = ctx.caminoC_(plantilla, { n: 4 }, { calentar: true });
let L = nuevas(n0);
ok(c.ok && c.calentado && c.texto === '¡Buenas! Hoy tienes 4 llegadas en Prueba 1102.' && c.salida.texto === c.texto && c.salida.n === 4 && c.llamadas === 1, 'completa + calentar: una llamada y la versión cálida queda en el campo de texto');
ok(L.length === 1 && !L[0].tools.length && L[0].system === CAL && L[0].modelo === 'modelo-rapido' && L[0].opc.sinTemperatura && L[0].opc.esfuerzo === 'low' && L[0].opc.sinPensar,
  'la llamada corta final va sin herramientas, con su system fijo y el modelo rápido (sin temperatura, esfuerzo bajo, sin pensar)');
ok(Object.keys(JSON.parse(L[0].msgs[0].content)).join() === 'texto' && /^Camino C · calentar/.test(L[0].opc.funcion), 'al modelo solo le llega el texto, y en el gasto queda como «Camino C · calentar»');
ok(c.usos.length === 1 && c.usos[0].modelo === 'modelo-rapido', 'el uso de la llamada vuelve con su modelo (para el costo)');
n0 = llamadas.length; ctx.caminoC_(plantilla, { n: 9 }, { calentar: true });
ok(nuevas(n0)[0].system === CAL, 'el system de la llamada corta final es el mismo con otro pedido (va a la caché)');
ok(!/[{}]/.test(JSON.parse(CAL).restricciones.join(' ')) && JSON.parse(CAL).rol && JSON.parse(CAL).formato_de_respuesta, 'el system de la llamada corta final es JSON (rol, tarea, contexto, pasos, restricciones, formato)');
guion = () => resp('Hoy tienes 5 llegadas en Prueba 1102.');
c = ctx.caminoC_(plantilla, { n: 4 }, { calentar: true });
ok(c.ok && !c.calentado && c.texto === 'Hoy hay 4 llegadas en Prueba 1102.' && c.llamadas === 1, 'si la llamada cambia un número, sale el texto del script tal cual');
guion = () => null; c = ctx.caminoC_(plantilla, { n: 4 }, { calentar: true });
ok(c.ok && !c.calentado && c.texto === 'Hoy hay 4 llegadas en Prueba 1102.', 'si la llamada falla, sale el texto del script tal cual');
guion = () => { throw new Error('se cayó'); }; c = ctx.caminoC_(plantilla, { n: 4 }, { calentar: true });
ok(c.ok && !c.calentado && c.texto === 'Hoy hay 4 llegadas en Prueba 1102.', 'si la llamada se cae, sale el texto del script tal cual');
guion = () => resp(''); c = ctx.caminoC_(plantilla, { n: 4 }, { calentar: true });
ok(c.ok && !c.calentado, 'si contesta vacío, sale el texto del script tal cual');
guion = (s, m) => resp(JSON.parse(m[0].content).texto);
n0 = llamadas.length;
ctx.caminoC_(plantilla, { n: 4 }, { calentar: false }); ctx.caminoC_(plantilla, { n: 4 }, {}); ctx.caminoC_(plantilla, { n: 4 }, { calentar: () => false });
ok(nuevas(n0).length === 0, 'sin calentar (o con una función que dice que no), cero llamadas');
props.CAMINOC_CALENTAR = '0'; ctx.caminoC_(plantilla, { n: 4 }, { calentar: true }); delete props.CAMINOC_CALENTAR;
ok(nuevas(n0).length === 0, 'CAMINOC_CALENTAR = 0 apaga la llamada corta final');
ctx.caminoC_({ id: 'x', script: () => 1, completa: () => ({ texto: 'a'.repeat(2000) }) }, {}, { calentar: true });
ok(nuevas(n0).length === 0, 'un texto largo no se manda a calentar');
props.CAMINOC_MODELO = 'otro-modelo'; ctx.caminoC_(plantilla, { n: 4 }, { calentar: true }); delete props.CAMINOC_MODELO;
ok(nuevas(n0).length === 1 && nuevas(n0)[0].modelo === 'otro-modelo', 'CAMINOC_MODELO cambia el modelo de la llamada corta final');
const rapido = leer('rapido.js').match(/var VOZ_RAPIDO_MODELO_ = '([^']+)'/);
ok(rapido && rapido[1] === vm.runInContext('CAMINOC_MODELO_', ctx), 'sin rapidoModelo_, el modelo de respaldo es el mismo modelo rápido (el más barato que ya redacta en el Hub)');

/* 3 · caminoC_ sin respuesta completa: una sola llamada, sin herramientas, el SKILL.md fijo. */
const SKILL = '---\nname: borrador\n---\n# Borrador\n## Reglas\n- Cálido y corto.';
const red = { id: 'borrador', system: SKILL, script: e => ({ temas: ['agua'], idioma: e.idioma }) };
n0 = llamadas.length; guion = () => resp('Hola, el agua del grifo no es potable.');
c = ctx.caminoC_(red, { idioma: 'es', mensaje: 'Pregunta de prueba sobre el agua' }, { pedido: 'Escribe el borrador.', calentar: true });
L = nuevas(n0);
ok(c.ok && L.length === 1 && c.texto === 'Hola, el agua del grifo no es potable.' && L[0].modelo === 'modelo-de-siempre', 'sin respuesta completa: una sola llamada, con el modelo de siempre');
ok(!L[0].tools.length && L[0].system === SKILL && L[0].system.indexOf('Pregunta de prueba') < 0, 'esa llamada no lleva herramientas y su system es el SKILL.md fijo, sin nada del pedido');
const msg = JSON.parse(L[0].msgs[0].content);
ok(msg.pedido === 'Escribe el borrador.' && msg.resultado_script.temas[0] === 'agua' && msg.entrada.idioma === 'es', 'el pedido, la entrada y el resultado del script van en el mensaje');

/* 4 · El script decide si le toca y corre antes. */
n0 = llamadas.length;
c = ctx.caminoC_({ id: 'x', script: () => null, completa: r => ({ texto: 'x' }) }, {}, { calentar: true });
ok(!c.ok && nuevas(n0).length === 0, 'si el script dice que no le toca (null), cero llamadas y la ruta sigue por su camino');
c = ctx.caminoC_({ id: 'x', script: () => { throw new Error('hoja'); }, system: SKILL }, {}, { calentar: true });
ok(!c.ok && /^el script falló/.test(c.error) && nuevas(n0).length === 0, 'si el script falla, cero llamadas');

/* 5 · La primera ruta real: las respuestas instantáneas. */
let inst = null; ctx.instResponder_ = () => inst;
const OPER = { texto: 'Hoy llegan 2: Ana (Prueba 1102) y Luis (Prueba 1105).', acciones: [], tipo: 'operacion', esfera: 'Propósito', subcategoria: 'Operación' };
guion = (s, m) => resp('Hoy te llegan 2: Ana a Prueba 1102 y Luis a Prueba 1105.');
['hub', 'app', 'whatsapp', 'segundo_plano'].forEach(canal => {
  inst = Object.assign({}, OPER); n0 = llamadas.length;
  const r = ctx.instAgente_({ email: 'juan@prueba' }, '¿Quién llega hoy?', canal), L2 = nuevas(n0);
  ok(r && r.respuesta === 'Hoy te llegan 2: Ana a Prueba 1102 y Luis a Prueba 1105.' && r.instantanea === 'operacion' && L2.length === 1 && L2[0].system === CAL && L2[0].opc.funcion === 'Camino C · calentar · instantánea',
    'instantánea por escrito (' + canal + '): sale calentada con una llamada corta');
});
['llamada', 'calle'].forEach(canal => {
  inst = Object.assign({}, OPER); n0 = llamadas.length;
  const r = ctx.instAgente_({ email: 'juan@prueba' }, '¿Quién llega hoy?', canal);
  ok(r && r.respuesta === OPER.texto && nuevas(n0).length === 0, 'instantánea en la voz (' + canal + '): la frase tal cual, cero llamadas');
});
[['lista', 'Siguiente: la limpieza de Prueba 1102.'], ['codigo', 'El código de Prueba 1102 es 4821.']].forEach(([tipo, texto]) => {
  inst = Object.assign({}, OPER, { tipo, texto }); n0 = llamadas.length;
  const r = ctx.instAgente_({ email: 'juan@prueba' }, 'x', 'hub');
  ok(r && r.respuesta === texto && nuevas(n0).length === 0, 'instantánea «' + tipo + '»: no se calienta');
});
inst = Object.assign({}, OPER); guion = () => resp('Hoy te llegan 3: Ana y Luis.'); n0 = llamadas.length;
let ri = ctx.instAgente_({ email: 'juan@prueba' }, '¿Quién llega hoy?', 'hub');
ok(ri && ri.respuesta === OPER.texto, 'instantánea: si la versión cálida cambia un dato, sale la frase del script');
inst = null; n0 = llamadas.length;
ok(ctx.instAgente_({ email: 'juan@prueba' }, 'Escríbele a Ana', 'hub') === null && nuevas(n0).length === 0, 'sin instantánea, null (sigue la IA de siempre) y ninguna llamada aquí');

/* 6 · Nadie copia el camino C (pirámide: una sola función). */
const cuerpo = (f, fn) => { const s = leer(f), i = s.indexOf('function ' + fn + '('), j = s.indexOf('\n}\n', i); return i < 0 ? '' : s.slice(i, j); };
const ia = cuerpo('instantaneas.js', 'instAgente_'), pc = cuerpo('pruebaab.js', 'pabCaminoC_');
ok(/caminoC_\(/.test(ia) && !/claudeTools_|claude_\(/.test(ia), 'instAgente_ pasa por caminoC_ y no llama al modelo por su cuenta');
ok(/caminoC_\(/.test(pc) && !/claudeTools_|claude_\(/.test(pc), 'la prueba A/B mide el camino C con la misma función (pabCaminoC_ → caminoC_)');
const otros = fs.readdirSync(DIR).filter(f => /\.js$/.test(f) && f !== 'caminoc.js').filter(f => /CAMINOC_CALENTAR_SYSTEM_|funcion: *'Camino C/.test(leer(f)));
ok(!otros.length, 'nadie más llama con el system de la llamada corta final ni se anota como «Camino C» (' + otros.join(', ') + ')');
ok(/Decisión 022 \(docs\/decisiones\/022-camino-c\.md\)/.test(leer('caminoc.js')) && /Decisión 022 \(docs\/decisiones\/022-camino-c\.md\)/.test(leer('instantaneas.js')), 'caminoc.js e instantaneas.js apuntan a la Decisión 022');

/* 7 · El system fijo llega con cache_control (el claudeSystem_ real de agente.js). */
const ag = leer('agente.js'), iS = ag.indexOf('function claudeSystem_('), fS = ag.indexOf('\n}\n', iS);
const claudeSystem = new vm.Script('var AG_CORTE_CACHE_ = "\\n\\n═══ ESTE TURNO ═══";' + ag.slice(iS, fS + 3) + ';claudeSystem_').runInNewContext({});
const b = claudeSystem(CAL);
ok(b.length === 1 && b[0].cache_control && b[0].text === CAL, 'el system de la llamada corta final llega como un bloque con cache_control');

process.exit(fallo);

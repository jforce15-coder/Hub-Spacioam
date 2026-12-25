/* Ahorro · Chat operativo (#2002; apps-script/agente.js, agCuerpoCache_): lo de ESTE TURNO va al inicio del mensaje del turno y
   no en el system, para que el historial se lea de la caché en el turno siguiente. Con todo apps-script cargado, dobles de
   Google y sin red, se arma el pedido real de dos turnos seguidos y de un bucle de herramientas, y se revisa:
   1. el turno siguiente empieza, letra por letra, con lo que el anterior dejó marcado al final del historial;
   2. en el bucle, cada vuelta empieza con lo que la anterior marcó al final, y lo del turno no salta a los resultados
      (tampoco con la nota de cierre, que suma texto a un mensaje de resultados);
   3. no se pierde nada: lo fijo, lo del turno y el mensaje llegan una sola vez; la hora nunca queda en lo fijo;
   4. nunca más de 4 marcas; msgs (lo que se guarda para seguir en segundo plano) no cambia;
   5. sin la línea ESTE TURNO o con el corte de la voz rápida, el pedido es igual que antes.
   node .github/turno-al-mensaje.js [carpeta apps-script] */
const path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const ctx = require('./prompts-armados.js').armar(DIR)._ctx, R = c => vm.runInContext(c, ctx);
const cuerpos = [];
ctx.registrarUso_ = () => {};
ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: () => null, setProperty() {}, deleteProperty() {}, getKeys: () => [] }) };
ctx.iaMensajes_ = c => { cuerpos.push(JSON.parse(JSON.stringify(c))); return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ content: [{ type: 'text', text: 'ok' }], usage: {} }) }; };
const pedir = (sys, msgs, opc) => { cuerpos.length = 0; ctx.S_ = sys; ctx.M_ = msgs; ctx.O_ = opc || {}; R('claudeTools_("claude-sonnet-4-6", S_, M_, [], 100, O_)'); return cuerpos[0]; };
const bloques = c => (Array.isArray(c.system) ? c.system : [{ type: 'text', text: String(c.system || '') }]).concat(...c.messages.map(m => Array.isArray(m.content) ? m.content : [{ type: 'text', text: m.content }]));
const sinMarca = b => { const x = Object.assign({}, b); delete x.cache_control; return x; };
const hasta = (c, n) => JSON.stringify(bloques(c).slice(0, n).map(sinMarca));
const marcasEn = c => bloques(c).map((b, i) => b.cache_control ? i : -1).filter(i => i >= 0);
const todo = c => bloques(c).map(b => b.text || JSON.stringify(b.content || '')).join('\n');
const veces = (t, x) => t.split(x).length - 1;

const CORTE = R('AG_CORTE_CACHE_');
const FIJO = 'ALMA FIJA. Reglas que no cambian entre turnos.';
const sys = hora => FIJO + CORTE + '\nADMINISTRADOR: Juan\nENCARGOS: ninguno\n\nHOY: 2026-12-23 (miércoles ' + hora + ', hora de Guatemala).';
const hist = [{ role: 'user', content: 'Primer pedido del día' }, { role: 'assistant', content: 'Listo, ya quedó.' }];

/* 1 · dos turnos seguidos */
const t1msgs = hist.concat([{ role: 'user', content: [{ type: 'text', text: '¿Quién llega hoy?' }] }]);
const copia = JSON.stringify(t1msgs);
const a = pedir(sys('10:05'), t1msgs);
const t2msgs = hist.concat([{ role: 'user', content: '¿Quién llega hoy?' }, { role: 'assistant', content: 'Llegan dos huéspedes.' }, { role: 'user', content: [{ type: 'text', text: '¿Y mañana?' }] }]);
const b = pedir(sys('10:09'), t2msgs);
const mA = marcasEn(a), mB = marcasEn(b);
ok(mA.length === 3 && mB.length === 3, '1 · tres marcas: lo fijo, el final del historial y el final (' + mA.length + ' y ' + mB.length + ')');
ok(hasta(a, mA[1] + 1) === hasta(b, mA[1] + 1), '1 · el turno siguiente empieza con lo que el anterior marcó al final del historial (se lee de la caché)');
ok(hasta(a, mA[0] + 1) === hasta(b, mB[0] + 1) && !/10:05|10:09|HOY/.test(hasta(a, mA[0] + 1)), '1 · lo fijo es igual en los dos turnos y sin la hora');
ok(JSON.stringify(t1msgs) === copia, '4 · msgs no cambia (se guarda para seguir en segundo plano)');

/* 3 · no se pierde nada */
const ta = todo(a);
ok(veces(ta, 'Reglas que no cambian') === 1 && veces(ta, 'ninguno') === 1 && veces(ta, '10:05') === 1 && veces(ta, '¿Quién llega hoy?') === 1 && veces(ta, 'Primer pedido del día') === 1, '3 · lo fijo, lo del turno y los mensajes llegan una sola vez');
const ul = a.messages[a.messages.length - 1].content;
ok(Array.isArray(ul) && /10:05/.test(ul[0].text) && /no lo escribió el administrador/.test(ul[0].text) && ul[ul.length - 1].text === '¿Quién llega hoy?', '3 · lo del turno va primero en el mensaje del turno, con su nota, y el mensaje de Juan al final');
ctx.S_ = sys('10:05');
ok(ul[0].text === R('AG_TURNO_NOTA_ + promptJson_(S_.slice(S_.indexOf(AG_CORTE_CACHE_)))'), '3 · lo del turno es el mismo texto de antes (promptJson_)');

/* 2 · el bucle de herramientas */
const uso = { role: 'assistant', content: [{ type: 'tool_use', id: 't1', name: 'buscar_reservas', input: {} }] };
const res = { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: '{"ok":true}' }] };
const v2 = pedir(sys('10:05'), t1msgs.concat([uso, res]));
ok(hasta(a, mA[2] + 1) === hasta(v2, mA[2] + 1), '2 · la vuelta 2 empieza con lo que la vuelta 1 marcó al final');
ok(!/HOY/.test(JSON.stringify(v2.messages[v2.messages.length - 1].content)), '2 · lo del turno no salta a los resultados de herramientas');
const cierre = { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: '{"ok":true}' }, { type: 'text', text: R('AG_CIERRE_NOTA_') }] };
const v3 = pedir(sys('10:05'), t1msgs.concat([uso, cierre]));
ok(hasta(a, mA[2] + 1) === hasta(v3, mA[2] + 1) && !/HOY/.test(JSON.stringify(v3.messages[v3.messages.length - 1].content)), '2 · con la nota de cierre, lo del turno sigue en su mensaje');
ok([a, b, v2, v3].every(c => marcasEn(c).length <= 4), '4 · nunca más de 4 marcas');

/* Primer mensaje, sin historial */
const solo = pedir(sys('10:05'), [{ role: 'user', content: 'hola' }]);
ok(marcasEn(solo).length === 2 && /10:05/.test(solo.messages[0].content[0].text), '1 · sin historial: dos marcas y lo del turno en el mensaje');

/* 5 · sin la línea o con el corte: como antes */
const antes = (s, m, o) => JSON.stringify({ system: R('claudeSystem_(S2_, C2_)'.replace('S2_', JSON.stringify(s)).replace('C2_', JSON.stringify(o && o.corte || ''))), messages: R('claudeMsgsCache_(' + JSON.stringify(m) + ')') });
const sinLinea = pedir(FIJO + '\nHOY: 10:05', t1msgs);
ok(JSON.stringify({ system: sinLinea.system, messages: sinLinea.messages }) === antes(FIJO + '\nHOY: 10:05', t1msgs), '5 · sin ESTE TURNO: igual que antes');
const conCorte = pedir('Ficha fija' + '§§' + CORTE + 'HOY 10:05', t1msgs, { corte: '§§' });
ok(JSON.stringify({ system: conCorte.system, messages: conCorte.messages }) === antes('Ficha fija' + '§§' + CORTE + 'HOY 10:05', t1msgs, { corte: '§§' }), '5 · con el corte de la voz rápida: igual que antes');

if (fallo) process.exit(1);
console.log('Lo del turno va en su mensaje: OK.');

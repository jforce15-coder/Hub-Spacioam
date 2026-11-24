/* Prueba de apps-script/repregunta.js: una pregunta, una vez (Juan, 23-nov-2026, issue #991: Alma volvió a preguntar por
   los pagos después de «O ISR también. Y todo lo que teníamos antes»). Revisa que:
   1. la misma pregunta con otras palabras cuenta como repetida, y una de un dato distinto no;
   2. el contexto toma las preguntas de las 2 últimas respuestas de Alma (30 min) y lo que Juan contestó después;
   3. la nota que recibe el modelo trae la respuesta de Juan y le pide sumarla y avanzar;
   4. el bucle del agente lo usa una sola vez por turno, mirando el plazo, y la regla c_entendi lo dice.
   node .github/repregunta.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const caja = {}; vm.createContext(caja); vm.runInContext(fs.readFileSync(path.join(DIR, 'repregunta.js'), 'utf8'), caja);
const ahora = Date.parse('2026-11-23T13:20:00Z'), hace = m => new Date(ahora - m * 60000).toISOString();

const previos = [
  { de: 'yo', ts: hace(10), texto: 'Ya pagué el IVA de octubre.' },
  { de: 'alma', ts: hace(9), texto: 'Perfecto. ¿Qué otros pagos ya hiciste este mes?' },
  { de: 'yo', ts: hace(8), texto: 'O ISR también. Y todo lo que teníamos antes.' }
];
const c = caja.repregContexto_(previos, 'Revisa tu lógica', ahora);
ok(c && c.preguntas.length === 1 && /otros pagos/.test(c.preguntas[0]), '2. toma la pregunta de Alma: ' + (c && c.preguntas));
ok(c && /ISR también/.test(c.respuesta) && /Revisa tu lógica/.test(c.respuesta), '2. y lo que Juan contestó después: ' + (c && c.respuesta));
ok(caja.repregRepetida_(c, '¿Qué otros pagos hiciste ya este mes?') !== '', '1. la misma pregunta con otras palabras es repetida');
ok(caja.repregRepetida_(c, 'Entendido. ¿Cuáles otros pagos ya hiciste en el mes?') !== '', '1. con arranque y otro orden, también');
ok(caja.repregRepetida_(c, 'Listo: IVA, ISR y los pagos de antes quedan como hechos.') === '', '1. sin pregunta, no cuenta');
ok(caja.repregRepetida_(c, '¿A qué hora te recuerdo la reunión?') === '', '1. una pregunta de un dato distinto no cuenta');
ok(caja.repregRepetida_(c, '¿Qué?') === '', '1. una pregunta de una palabra no cuenta');
const viejo = [{ de: 'alma', ts: hace(90), texto: '¿Qué otros pagos ya hiciste este mes?' }];
ok(caja.repregContexto_(viejo, 'hola', ahora) === null, '2. lo de hace más de 30 min no cuenta');
const tres = [
  { de: 'alma', ts: hace(20), texto: '¿Pagaste la luz del 1203?' }, { de: 'yo', ts: hace(19), texto: 'sí' },
  { de: 'alma', ts: hace(15), texto: 'Anotado. ¿Y el agua?' }, { de: 'yo', ts: hace(14), texto: 'también' },
  { de: 'alma', ts: hace(10), texto: 'Listo.' }
];
const c3 = caja.repregContexto_(tres, 'ok', ahora);
ok(c3 && c3.preguntas.length === 1 && /agua/.test(c3.preguntas[0]), '2. solo las 2 últimas respuestas de Alma: ' + (c3 && c3.preguntas));
const nota = caja.repregNota_('¿Qué otros pagos ya hiciste?', c.respuesta);
ok(/ISR también/.test(nota) && /súmalo/.test(nota) && /dalo por hecho/.test(nota) && /no la repitas/.test(nota), '3. la nota trae la respuesta de Juan y pide sumarla y avanzar');

const ag = fs.readFileSync(path.join(DIR, 'agente.js'), 'utf8');
ok(/ctx\.repreg = repregContexto_\(previos, textoPedido\)/.test(ag), '4. opAgente_ arma el contexto con lo de antes');
ok(/repregRepetida_\(ctx\.repreg, final\)/.test(ag) && /!ctx\.repregOtra/.test(ag) && /ctx\.repregOtra = true/.test(ag), '4. el bucle vuelve a pensar una sola vez por turno');
ok(/!ctx\.repregOtra && vuelta < 7 && !vencido\(/.test(ag), '4. y solo si cabe en el plazo');
ok(/pregúntalo una vez; su respuesta[^"]*lo cierra/.test(fs.readFileSync(path.join(DIR, '..', 'playbooks', 'alma.json'), 'utf8')), '4. la regla c_entendi dice que su respuesta lo cierra');
process.exit(fallo);

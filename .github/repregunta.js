/* Prueba de apps-script/repregunta.js: una pregunta, una vez (Juan, 23-nov-2026, issue #991: Alma volvió a preguntar por
   los pagos después de «O ISR también. Y todo lo que teníamos antes»). Revisa que:
   1. la misma pregunta con otras palabras cuenta como repetida, y una de un dato distinto no;
   2. el contexto toma las preguntas de las 2 últimas respuestas de Alma (30 min) y lo que Juan contestó después;
   3. la nota que recibe el modelo trae la respuesta de Juan y le pide sumarla y avanzar;
   4. el bucle del agente lo usa una sola vez por turno, mirando el plazo, y la regla c_entendi lo dice;
   5. guardia 18-dic-2026 (#1948, «Entró en un loop»: en conferencia Alma repitió la misma pregunta a cada «vale»): un sí
      suelto cuenta como sí (o la opción recomendada), la pregunta repetida nunca sale otra vez, la respuesta rápida de la
      voz pasa a la secretaria si la repite, un «vale» por voz elige la opción recomendada y una pregunta con viñetas
      cuenta como pregunta en la respuesta rápida.
   node .github/repregunta.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const caja = {}; vm.createContext(caja); vm.runInContext(fs.readFileSync(path.join(DIR, 'repregunta.js'), 'utf8'), caja);
{ const u = fs.readFileSync(path.join(DIR, 'ui.js'), 'utf8'), i = u.indexOf('function uiSinOpcionesDelante_('); let d = 0, j = u.indexOf('{', i);
  for (; j < u.length; j++) { if (u[j] === '{') d++; else if (u[j] === '}' && !--d) break; } vm.runInContext(u.slice(i, j + 1), caja); }   // el lector único de opciones (ui.js)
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

/* 5 · Guardia 18-dic-2026 (#1948) */
ok(caja.repregAfirma_('Vale, vale.') && caja.repregAfirma_('Sí, está bien.') && caja.repregAfirma_('Está bien.') && caja.repregAfirma_('ok, dale (Nota de la app: Modo conferencia, contesta solo lo que te piden.)'),
  '5. «Vale, vale», «Sí, está bien», «Está bien» (y con la nota de la app) son un sí suelto');
ok(!caja.repregAfirma_('Sí, pero que se las mande Gabriela') && !caja.repregAfirma_('No') && !caja.repregAfirma_(''), '5. un sí con más cosas, un no o nada no cuentan');
ok(caja.repregAfirma_('Vale, gracias') && caja.repregAfirma_('Ajá') && caja.repregAfirma_('Alma, sí por favor'), '5. «Vale, gracias», «Ajá» y «Alma, sí por favor» son un sí');
ok(!caja.repregAfirma_('Alma') && !caja.repregAfirma_('Bueno…') && !caja.repregAfirma_('eso') && !caja.repregAfirma_('por favor'), '5. «Alma», «Bueno…», «eso» o «por favor» solos no son un sí');
const lazo = [
  { de: 'alma', ts: hace(3), texto: 'Faltan las respuestas de Gabriel. ¿Quién le manda las preguntas a Gabriel?' },
  { de: 'yo', ts: hace(2), texto: 'Vale, vale.' }
];
const cl = caja.repregContexto_(lazo, 'Sí, está bien.', ahora);
ok(cl && cl.afirma === true, '5. el contexto sabe que Juan solo asintió');
const notaSi = caja.repregNota_('¿Quién le manda las preguntas?', cl.respuesta, true);
ok(/Solo asintió: es un sí/.test(notaSi) && /no elijas tú/.test(notaSi) && !/la primera/.test(notaSi) && !/Solo asintió/.test(nota), '5. la nota: asentir es la recomendada o un sí; sin recomendada no adivina (solo si asintió)');
const otraVez = '¿Quién le manda las preguntas a Gabriel?';
ok(caja.repregRepetida_(cl, otraVez) !== '', '5. la misma pregunta a cada «vale» es repetida');
ok(caja.repregQuitar_(cl, otraVez) === caja.REPREG_CIERRE_, '5. si aun así la repite, no sale: cierra con REPREG_CIERRE_');
const resto = caja.repregQuitar_(cl, 'Claro, le escribo yo a Gabriel con las 10 preguntas. ¿Quién le manda las preguntas a Gabriel?');
ok(/le escribo yo a Gabriel/.test(resto) && !/¿Quién/.test(resto), '5. si dice algo más, sale eso sin la pregunta: «' + resto + '»');
const conVinetas = caja.repregQuitar_(cl, 'Faltan las respuestas de Gabriel. ¿Quién le manda las preguntas a Gabriel?\n• Alma le manda las preguntas (recomendada)\n• Se las mando yo');
ok(!/•/.test(conVinetas) && !/¿Quién/.test(conVinetas), '5. sus viñetas se van con la pregunta: «' + conVinetas + '»');
const conBloque = caja.repregQuitar_(cl, '¿Quién le manda las preguntas a Gabriel? [[opciones]]\nAlma\nYo');
ok(!/opciones/.test(conBloque), '5. y su bloque [[opciones]] también: «' + conBloque + '»');
ok(!/^Listo/.test(caja.REPREG_CIERRE_) && /pendiente/.test(caja.REPREG_CIERRE_), '5. el cierre es honesto (no dice «listo» sin haber hecho nada)');
const hecho = caja.repregQuitar_(cl, 'Ya pagué esto:\n- IVA de octubre\n- ISR\n¿Quién le manda las preguntas a Gabriel?');
ok(/IVA de octubre/.test(hecho) && /ISR/.test(hecho) && !/¿Quién/.test(hecho), '5. las otras viñetas (lo que sí hizo) se quedan: «' + hecho.replace(/\n/g, ' / ') + '»');
ok(caja.repregQuitar_(cl, 'Listo. ¿A qué hora te recuerdo la reunión?') === 'Listo. ¿A qué hora te recuerdo la reunión?', '5. una pregunta de otro dato no se quita');
ok(/final = repregQuitar_\(ctx\.repreg, final\)/.test(ag) && /repregNota_\(rep, ctx\.repreg\.respuesta, ctx\.repreg\.afirma\)/.test(ag), '5. el bucle del agente quita la repetida y pasa el sí a la nota');
const vf = fs.readFileSync(path.join(DIR, 'vozfluida.js'), 'utf8');
ok(/repregRepetida_\(repregContexto_\(histL, pedido\), h\)/.test(vf) && /por: 'repregunta'/.test(vf), '5. la respuesta rápida de la voz pasa a la secretaria si repite la pregunta');
const tv = fs.readFileSync(path.join(DIR, 'turnovivo.js'), 'utf8');
const sacarDe = (src, n) => { const i = src.indexOf('function ' + n + '('); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && !--d) break; } return src.slice(i, j + 1); };
const cajaTv = {}; vm.createContext(cajaTv);
vm.runInContext(sacarDe(tv, 'vivoPreguntaDe_') + `
function chatOpciones_(t) { var m = String(t).match(/([^\\n]*\\?)\\s*\\n(?:\\s*• .*\\n?){2,}/); if (m) return { pregunta: m[1].trim(), opciones: [] };
  return /\\[\\[opciones\\]\\]/.test(t) ? { pregunta: '', opciones: [] } : null; }`, cajaTv);
ok(cajaTv.vivoPreguntaDe_('Faltan datos. ¿Quién le manda las preguntas?\n• Alma (recomendada)\n• Yo') === 'Quién le manda las preguntas', '5. una pregunta con viñetas debajo cuenta como pregunta de Alma (va a la secretaria)');
ok(cajaTv.vivoPreguntaDe_('Elige una. [[opciones]]\nA\nB') === '', '5. unas opciones sin pregunta también esperan respuesta');
ok(cajaTv.vivoPreguntaDe_('Listo, quedó enviado.') === null && cajaTv.vivoPreguntaDe_('¿Algo más?') === 'Algo más', '5. sin pregunta, null; «¿Algo más?» sale tal cual (vivoRespondeAlma_ lo descarta)');
ok(/var q = vivoPreguntaDe_\(u\.texto\)/.test(tv), '5. vivoRespondeAlma_ usa vivoPreguntaDe_');
/* uiDeVoz_ con una opción recomendada: se corre de verdad con lo que necesita de ui.js */
const uiSrc = fs.readFileSync(path.join(DIR, 'ui.js'), 'utf8');
const cajaUi = {}; vm.createContext(cajaUi);
const sacar = n => { const i = uiSrc.indexOf('function ' + n + '('); let d = 0, j = uiSrc.indexOf('{', i); for (; j < uiSrc.length; j++) { if (uiSrc[j] === '{') d++; else if (uiSrc[j] === '}' && !--d) break; } return uiSrc.slice(i, j + 1); };
const varDe = n => (uiSrc.match(new RegExp('var ' + n + ' = [^\\n]*')) || [''])[0];
vm.runInContext(fs.readFileSync(path.join(DIR, 'repregunta.js'), 'utf8'), cajaUi);
vm.runInContext([varDe('UI_ORDINAL_'), "var UI_LETRAS_ = ['A','B','C','D','E'];", sacar('uiVozNorm_'), sacar('uiDeVoz_'),
  'function uiLeer_(s) { return s; }'].join('\n'), cajaUi);
const tarjeta = rec => ({ surfaceId: 'chat:1', resuelto: '', varias: null, opciones: [
  { id: 'o1', n: 1, titulo: 'Alma le manda las preguntas' + (rec ? ' (recomendada)' : ''), accion: { name: 'chat.elegir', context: {} } },
  { id: 'o2', n: 2, titulo: 'Se las mando yo', accion: { name: 'chat.elegir', context: {} } }] });
const e1 = cajaUi.uiDeVoz_('Sí, está bien', tarjeta(true)), e2 = cajaUi.uiDeVoz_('vale vale', tarjeta(true));
ok(e1 && e1.sourceComponentId === 'o1' && e2 && e2.sourceComponentId === 'o1', '5. por voz, «sí, está bien» o «vale» elige la opción recomendada');
ok(cajaUi.uiDeVoz_('vale', tarjeta(false)) === null, '5. sin una recomendada, un «vale» no adivina');
const dec = tarjeta(true); dec.opciones.forEach(o => { o.accion.name = 'decision.elegir'; });
ok(cajaUi.uiDeVoz_('vale', dec) === null, '5. en una Decisión del equipo, un «vale» no elige nada (afecta a otros)');
ok((cajaUi.uiDeVoz_('la B', tarjeta(true)) || {}).sourceComponentId === 'o2', '5. «la B» sigue eligiendo la B');
const siNo = { surfaceId: 'chat:2', resuelto: '', varias: null, opciones: [{ id: 'o1', n: 1, titulo: 'Sí', accion: { name: 'chat.elegir', context: {} } }, { id: 'o2', n: 2, titulo: 'No', accion: { name: 'chat.elegir', context: {} } }] };
ok((cajaUi.uiDeVoz_('sí', siNo) || {}).sourceComponentId === 'o1', '5. «sí» con opciones «Sí / No» elige «Sí» (el título va primero)');
ok(cajaUi.uiDeVoz_('Alma', tarjeta(true)) === null, '5. «Alma» sola no elige la recomendada');
process.exit(fallo);

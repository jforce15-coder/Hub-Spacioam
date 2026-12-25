/* Respuestas que investigan (Juan, 20-dic-2026, #1980): cuando alguien le pregunta a Alma algo para SABER, llega al prompt
   de ese turno la regla de razonar, buscar en internet si el dato cambia y contestar completo. No se enciende con lo de la
   operación, con acciones a otros ni con código. Sin red, con los dobles de prompts-armados.js.
   node .github/investiga.js [carpeta apps-script] */
const path = require('path'), vm = require('vm');
const DIR = path.resolve(process.argv[2] || path.join(__dirname, '..', 'apps-script'));
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const p = require('./prompts-armados.js').armar(DIR), ctx = p._ctx, R = c => vm.runInContext(c, ctx);
const it = R('investigaIntencion_'), bloque = R('investigaBloque_');

/* 1. Lo que la enciende */
[
  ['¿Qué es el leasing financiero?', 'pregunta'],
  ['¿Cómo funciona la factura electrónica en Guatemala?', 'pregunta'],
  ['¿Por qué sube el dólar en diciembre?', 'pregunta'],
  ['Cuánto cuesta un vuelo de Guatemala a Madrid en enero', 'pregunta'],
  ['¿Cuál es la diferencia entre una LLC y una sociedad anónima?', 'pregunta'],
  ['Explícame qué es la inteligencia artificial local', 'pregunta'],
  ['Compara el iPhone 17 con el Pixel 10', 'pregunta'],
  ['Recomiéndame un restaurante para cenar en Antigua', 'pregunta'],
  ['¿Vale la pena comprar un carro eléctrico en Guatemala?', 'pregunta'],
  ['Investiga los requisitos para sacar la visa de Canadá', 'explicito'],
  ['Busca en internet qué pasó con el volcán de Fuego', 'explicito'],
  ['Averigua quién ganó el partido de anoche', 'explicito'],
  ['Dame información sobre el Lago de Atitlán', 'pregunta'],
  ['Las mejores escuelas de surf en El Paredón', 'pregunta'],
  ['Busca un buen dentista en zona 10', 'explicito']
].forEach(([t, por]) => { const r = it(t); ok(r && r.por === por, 'se enciende con «' + t + '» (' + por + ')' + (r && r.por !== por ? ', salió ' + r.por : '')); });

/* 2. Lo que NO la enciende: la operación, acciones, código, charla */
[
  '¿Qué huéspedes llegan hoy?',
  '¿Cuál es el código de la puerta de Bonadiez?',
  'Mándale a Gabriel el horario de la limpieza',
  '¿Cómo va el PR de Claudio?',
  'Arregla el botón de la isla',
  '¿Qué hora es?',
  '¿Cómo estás?',
  'Programa un mensaje para mañana a las 8',
  '¿Qué tengo en mi agenda hoy?',
  'Recuérdame comprar leche',
  'ok gracias',
  '¿Por qué no se mandó el mensaje a Gabriel?',
  'Dame ideas para el cumpleaños de mi hija',
  'Escríbele al huésped de Mónaco cómo llegar desde el aeropuerto',
  '¿Cuánto cuesta la reserva de Inara?'
].forEach(t => ok(!it(t), 'no se enciende con «' + t + '»'));

/* 3. El bloque: escrito vs. oído, y JSON válido */
const b = bloque('¿Qué es el leasing financiero?', 'chat'), bo = bloque('¿Qué es el leasing financiero?', 'llamada');
ok(/^\n\nPREGUNTA DE INFORMACIÓN/.test(b), 'el bloque abre con su rótulo');
let j = null; try { j = JSON.parse(b.replace(/^[\s\S]*?: /, '')); } catch (e) {}
ok(j && Array.isArray(j.pasos) && j.pasos.some(x => /web_search/.test(x)), 'el bloque es JSON y manda buscar con web_search');
ok(/80 a 250 palabras/.test(b) && /Fuentes/.test(b), 'por escrito: respuesta completa y sus fuentes');
ok(/Para el oído/.test(bo) && !/80 a 250/.test(bo), 'por voz: corta, para el oído');
ok(bloque('¿Qué huéspedes llegan hoy?', 'chat') === '', 'sin intención, nada');

/* 4. Llega al turno de la secretaria */
const fs = require('fs'), ag = fs.readFileSync(path.join(DIR, 'agente.js'), 'utf8');
ok(/turno \+= investigaBloque_\(textoPedido, canal\)/.test(ag), 'agente.js suma el bloque al turno');
process.exit(fallo);

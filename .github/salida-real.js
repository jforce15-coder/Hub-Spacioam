/* Prueba de la Salida real del Hub (apps-script/salidareal.js) con dobles: sin internet ni Google. Las frases, los
   apartamentos y las reservas son inventados. Juan, 31-dic-2026: «saber exactamente cuándo el huésped ya salió». Revisa:
   1. qué mensajes cuentan como «ya salió»: solo si todo lo que dicen está en la lista de lo permitido y la hora escrita ya pasó; más casos de «no»;
   2. qué frases dicen que sigue adentro;
   3. apagado de fábrica: ni apunta ni llama;
   4. el turno solo apunta, sin internet; a Epi va una vez por reserva, solo el apartamento, la fecha, la señal y la hora;
   5. si después escribe que sigue adentro o algo que lo desmiente, se corrige; y si luego sale, se vuelve a contar; «sigo adentro» se
      reintenta todo el día; un turno de varios mensajes cuenta solo si el texto junto lo dice; al cambiar el día o apagarla, se borra;
   6. otra fecha de salida, una reserva sin confirmar o un número sin reserva no cuentan;
   7. si Epi no contesta, «ya salió» se intenta hasta 5 veces y no lanza; con Epi apagado, no insiste;
   8. el gancho en Código.js: antes de mirar si el equipo ya contestó, y con su try/catch.
   node .github/salida-real.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const gt = s => Date.parse(s + '-06:00');

function caja(o) {
  o = o || {};
  const S = { props: { SALIDA_REAL: o.apagado ? '0' : '1' }, epi: [], hosp: 0, ahora: gt('2026-12-30T08:10:00'), candado: 0, redConCandado: 0 };
  class D extends Date { constructor(...a) { if (a.length) super(...a); else super(S.ahora); } static now() { return S.ahora; } }
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Date: D, Math, String, Number, Object, Array, RegExp,
    CFG: { TZ: 'America/Guatemala' }, ahora_: () => new D(), s_: v => (v === undefined || v === null ? '' : String(v)),
    Utilities: { formatDate: (d, tz, f) => { const g = new Date(d.getTime() - 6 * 3600000).toISOString(); return f === 'yyyy-MM-dd' ? g.slice(0, 10) : g.slice(0, 10) + ' ' + g.slice(11, 16); } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in S.props ? S.props[k] : null), setProperty: (k, v) => { if (String(v).length > 9000) throw new Error('propiedad de más de 9 KB'); S.props[k] = String(v); const f = S.alGuardar; if (f) { S.alGuardar = null; f(); } }, deleteProperty: k => { delete S.props[k]; }, getKeys: () => Object.keys(S.props) }) },
    conCandado_: (fn, op) => { if (S.ocupado) return typeof op.ocupado === 'function' ? op.ocupado() : op.ocupado; S.candado++; try { return fn(); } finally { S.candado--; } },
    cupoCanal_() {}, reservaEstadoOk_: e => e === 'accepted',
    hosp_: () => { S.hosp++; if (S.candado) S.redConCandado++; return S.reserva || { code: 200, json: { data: { status: 'accepted', check_out: '2026-12-30T11:00:00-06:00', guest: { first_name: 'Prueba' }, code: 'PRUEBA', properties: [{ name: 'Z10 - Ejemplo - 101' }] } } }; },
    epiPost_: (accion, p) => { if (S.candado) S.redConCandado++; S.epi.push({ accion, p }); if (S.epiFalla) throw new Error('Epi HTTP 500'); return { ok: true, data: S.epiDice || { ok: true, modo: 'ensayo' } }; }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'salidareal.js'), 'utf8'), ctx, { filename: 'salidareal.js' });
  return { ctx, S, dice: (t, hora, r) => ctx.salidaRealNotar_(r || 'uuid-1', [{ texto: t, t: gt('2026-12-30T' + (hora || '08:05') + ':00') }]), pasa: () => ctx.salidaRealProcesar_() };
}

/* 1 y 2 · las frases */
const dice = (t, h) => D0.salidaRealDice_(t, gt('2026-12-30T' + (h || '10:45') + ':00')), D0 = caja().ctx;   // salvo que se diga, el mensaje llega a las 10:45
const SI = ['Ya salimos', 'Hola, ya salimos. Muchas gracias por todo!', 'Buenos días, ya salimos del apartamento', 'ya salí', 'Ya salimos, gracias', 'ya salimos hace 10 minutos', 'Ya nos fuimos, todo excelente',
  'Ya entregamos', 'Ya entregamos las llaves en recepción', 'Ya entregamos el apartamento', 'Dejamos las llaves en la garita', 'Ya hicimos el check-out', 'Hicimos check out, gracias por todo', 'Ya desocupamos',
  'ya salimos al aeropuerto', 'Ya salimos, esperamos volver pronto!', 'Ya salimos a las 8', 'Todo excelente, ya salimos y dejamos todo en orden',
  'We just checked out', "We've checked out, thank you!", 'Hi! We already left the apartment. Thanks for everything', 'We left, thanks', "I've just left for the airport", 'We are out of the apartment', 'Just wanted to say we checked out at 9',
  'Sí, ya salimos', 'Si, ya salimos', 'Ahora si ya salimos', 'Já saímos, obrigado',
  'Mi esposa y yo ya salimos', 'My wife and I just left', 'Ya salimos, no queda nadie', 'We checked out, nobody is inside', 'Ya salimos, a mi familia le encantó', 'We just checked out, my family loved the place!', 'We left, hope to come back soon',
  'We left at 9:30 am, thank you', 'Ya salimos a las 9:15 am, gracias', 'Ya salimos, nos regresamos a casa', 'Ya salimos hace 10 min para el aeropuerto', 'Ya salimos todos, gracias'];
SI.forEach(t => ok(dice(t) === 'salio', 'cuenta: «' + t + '»'));
/* Mensajes de salida claros, escritos aparte: cuántos siguen contando con la lista de lo permitido. */
const CLAROS = [
  "Hola, ya salimos del apartamento. Muchas gracias por todo", "Buen día! Ya salimos, dejamos las llaves en la mesa", "Ya salimos, todo quedó en orden. Gracias", "Buenos días, ya hicimos check out. Excelente lugar, gracias",
  "Ya dejamos el apartamento, apagamos todo y cerramos la puerta", "Hola buenas, ya desocupamos. Las llaves quedaron en recepción", "Ya entregamos las llaves en recepción, muchas gracias por la atención", "Ya nos fuimos, gracias por la hospitalidad",
  "Listo, ya salimos! Nos encantó el apartamento", "Hola Alma, ya salí. Todo muy bien, gracias", "Acabamos de salir del apartamento, gracias por todo", "Acabamos de hacer el check out. Todo estuvo perfecto",
  "Les aviso que ya salimos del apto 302", "Ya salimos, vamos camino al aeropuerto. Gracias!", "Buenas tardes, ya entregamos el apartamento. Que tengan un buen día", "Ya salimos a las 10:30. Dejamos la tarjeta en la garita",
  "Muchas gracias por todo, ya salimos. Esperamos volver pronto", "Ya salimos, las luces quedaron apagadas y la puerta cerrada", "Hola! Solo para avisar que ya salimos. Saludos", "Ya hicimos el checkout, gracias por su amabilidad. Bendiciones",
  "Hi, we just checked out. Thank you for everything!", "Good morning! We have left the apartment. The keys are on the table", "We've checked out. Great place, thanks", "We left, keys are on the kitchen counter. Thank you so much",
  "Hello, just letting you know we checked out. Thanks again!", "We are out of the apartment. Everything was perfect", "Just checked out, thanks for hosting us", "We checked out this morning at 9 am. Loved the place!",
  "Hey, we already left. We locked the door and turned off the lights", "Thank you for a wonderful stay! We just left", "Checked out! Thank you", "We left the keys at the front desk. We had a great time",
  "Hi there, we've left. Have a great day", "Bom dia, já saímos. Obrigado por tudo", "Ya salimos 🙏 muchas gracias", "Ya salimos. Dejamos todo limpio y sacamos la basura",
  "Ya me fui, gracias por todo, excelente servicio", "Hemos salido del apartamento, gracias", "Mi esposa y yo ya salimos, muchas gracias",
  "Hola! Ya salimos del apartamento, muchas gracias por su atención, todo estuvo excelente", "Buenos días, ya hicimos el check out, gracias", "Hola, ya salimos. Las llaves están sobre la mesa de la cocina y todo apagado", "Ya nos fuimos del apartamento. Dejamos las llaves en la recepción",
  "Buenas, ya salimos hace como 20 minutos. Gracias", "Hola qué tal, ya salimos del apartamento", "Ya salí del apartamento, dejé la tarjeta en la mesa", "Ya salimos, gracias por hospedarnos. Muy bonito todo",
  "Estimados, ya hemos dejado el apartamento. Gracias", "Ya desocupamos, feliz año nuevo", "Good morning, we just left. Everything was great, thank you", "Hi, we are checked out. Thanks for a great stay",
  "Hello! We have checked out and left the keys on the counter", "We checked out at 8:30 this morning, thanks", "We just left the apartment and locked the door. Thank you for everything", "Hey! We're all checked out. Thanks again, we loved the apartment",
  "Thank you so much for everything. We've already left the building", "We've just checked out. Your place is amazing", "Hi, I have left the apartment. The keys are in the lock box. Thanks", "I checked out this morning, thank you for your help"];
const cuentan = CLAROS.filter(t => dice(t) === 'salio').length;
ok(cuentan === CLAROS.length, 'mensajes de salida claros que cuentan: ' + cuentan + ' de ' + CLAROS.length);
const MAS_NO = [
  "Ya salimos, mi primo está terminando de bañarse", "Ya salí, Marta aún duerme", "We checked out but John needs ten more minutes", "We left, uncle Bob is in the living room",
  "Ya salimos a dar una vuelta", "Ya salimos, déjenos las maletas ahí", "Ya salimos, vuelvo por mi laptop", "We left at 9, be back at 10",
  "We left our passports in the room", "Ya salimos y Pepe sigue", "Ya salimos todos excepto uno", "I left, housekeeping can come after my wife leaves",
  "Ya salí, los gemelos toman siesta", "Ya salí, el técnico está trabajando", "I left, two still upstairs", "Ya salimos los 3, quedan 2",
  "Ya salí. En la sala está Diego", "Ya salí. Todos bien, gracias, Rosa cierra", "We left. Grandpa's on the couch", "Ya salimos. ¿Puede quedarse mi amiga?",
  "Ya entregamos los documentos", "Ya salimos a la piscina", "We left for the pool", "Ya salimos al rooftop",
  "I left the door open", "I left my charger", "We left the lights on", "Ya dejamos todo listo para salir",
  "Ya salí del baño", "Ya salimos del gimnasio"];
/* Una hora escrita que todavía no llega es un plan. */
[['Ya salimos a las 11', '08:00'], ['Buenos días, ya salimos a las 11', '08:00'], ['Ya salimos hoy a las 11, gracias', '08:00'], ['Ya salimos a las 11 a. m.', '08:00'], ['Ya salimos a las 11 de la mañana', '08:00'], ['We left at 11', '08:00'], ['We checked out at 11 am', '10:59'],
  ['Ya salimos a la 1', '11:00'], ['Ya salimos a las 12', '11:30'], ['Ya salimos a las 3', '11:00'], ['Ya salimos a las 9 pm', '10:00'], ['Ya salimos a las 15:00', '14:00'], ['We left around 11', '10:00'], ['Ya salimos a las 11 horas', '10:00'], ['Ya salimos a las 11', '00:30'], ['Ya salimos a las 4', '08:30'],
  ['Ya salimos a las 25', '10:00'], ['Ya salimos a las 9:75', '10:30'], ['Ya salimos a las 9 y a las 11', '10:00'], ['We left at 11 this morning', '10:00'], ['Ya salimos a las 9', '16:30']].forEach(x => ok(dice(x[0], x[1]) === '', 'a las ' + x[1] + ' no cuenta: «' + x[0] + '»'));
[['Ya salimos a las 11', '11:00'], ['Ya salimos a las 11', '11:20'], ['Ya salimos a las 11 a. m.', '11:05'], ['Ya salimos a las 10:30 a.m., gracias', '10:40'], ['Ya salimos a la 1', '13:10'], ['Ya salimos a las 12', '12:05'], ['We left at 9 this morning', '15:00'], ['We checked out at 9 am', '15:00'], ['Ya salimos a las 13:00', '13:05'],
  ['Ya salimos a la 1 pm', '13:10'], ['We checked out about 20 minutes ago', '08:00'], ['We left around 2 hours ago', '08:00'], ['Ya salimos hace 11 minutos', '08:00']].forEach(x => ok(dice(x[0], x[1]) === 'salio', 'a las ' + x[1] + ' cuenta: «' + x[0] + '»'));
ok(D0.salidaRealDice_('Ya salimos a las 9') === '' && D0.salidaRealDice_('Ya salimos') === 'salio', 'sin saber cuándo llegó el mensaje, uno con hora no cuenta');
/* Ni «estamos fuera» ni palabras sueltas después del saludo. */
['Estamos fuera del edificio', 'Ya estamos fuera del apartamento. Gracias', 'Hola quizás ya salimos', 'Hola quizas ya salimos', 'Hola cuando ya salimos', 'Hi if we left', 'Hello maybe we checked out', 'Hola casi ya salimos', 'Hola Pedro, ya salimos', 'Hey when we checked out', 'Hola si ya salimos'].forEach(t => ok(dice(t) !== 'salio', 'no cuenta: «' + t + '»'));
MAS_NO.forEach(t => ok(dice(t) !== 'salio', 'no cuenta: «' + t + '»'));
const NO = ['Ya dejamos el apto. Las toallas están en el baño.', 'Ya salimos. ¿Me pueden mandar la factura?', 'Ya salimos. Se quedó el cargador en el cuarto', 'We left, our bags are still in the apartment', 'Ya salimos, estamos aquí en el lobby',
  'Ya salí. Mi socio termina una llamada en la sala y luego baja', 'Ya salimos, mi yerno está cerrando su maleta', 'Ya me fui, Carla duerme', 'I left, the twins are napping', 'I left. Mike has the key and will drop it off', 'Ya salí. Pedro cierra al salir', 'Ya salí, mi roomie se va al mediodía',
  'Ya salimos pero', 'Ya salimos. 妻はまだ中にいます', 'Ya salí 😴', 'We checked out the place, loved it', 'We left everything clean', 'A las 11 ya salimos', 'Ya salimos, luego les escribo', 'Ya salí. Falta Pedro', 'I left. Ask Sarah for the key', 'Ya salí, el resto del grupo baja', 'Ya salimos, dejamos a la abuela',
  'We left, the plumber is working', 'Ya salí; Lucía termina de bañarse', 'I left, Tom will lock up', 'Ya salí. Gracias, Ana les entrega', 'Ya salí. Las llaves las tiene Luis', 'I left the keys with my cousin',
  'Vamos saliendo', 'Ya vamos saliendo', 'Gracias por todo', 'Ok', 'Muchas gracias, todo excelente', 'Ya casi salimos', 'Salimos en 10 minutos', 'Ya salimos en 10 minutos', 'Ya salimos en un rato', '¿Ya salimos en el sistema?',
  '¿A qué hora salimos?', 'Les aviso cuando ya salimos', 'Cuando ya salimos les escribo', 'Ya salimos a desayunar', 'Ya salimos a caminar un rato', 'Ya salimos de Antigua, llegamos en una hora', 'Ya salimos por un café',
  'Mi esposo ya salió', 'Ya hicimos el check in', 'Ya entregamos el formulario', 'Ya entregamos los documentos', 'Dejamos las llaves adentro y no podemos entrar', 'Dejamos las llaves en la mesa', 'Ya nos fuimos a dormir',
  'Ya salimos pero regresamos por una maleta', 'Ya salimos, volvemos en una hora', 'Ya salimos, pero queda mi hermano', 'Todavía no hacemos check out', 'No hemos hecho el check out', 'Nos vamos mañana',
  "We're leaving now", 'We are checking out', 'On our way out', 'We will let you know when we checked out', 'We left a charger in the apartment', 'We left our bags at reception', 'We left the keys inside', 'We checked out the pool, it is great',
  "We haven't checked out yet", 'Has the previous guest checked out?', 'We are out of towels', "We're out", 'We left for dinner', 'We just left, coming back for our bags', 'Thanks for everything, bye!', 'Thank you for the stay', '¿Cómo hacemos el check out?', '',
  'Hasta pronto, feliz año', 'Ya salimos todos menos mi papá', 'Ya salimos, los demás salen a las 11', 'Avísenme si ya salimos bien del sistema', 'Si ya salimos, ¿podemos dejar las maletas?', '¿Ya salimos?', 'Ya entregamos el apartamento?', 'We checked out?',
  'We left at 9 for breakfast', 'Ya salimos a las 9 a desayunar', 'Ya salimos, vamos por un café', 'Ya salimos, vamos a almorzar y regresamos', 'We left, going for a walk', 'We just left, be back soon', 'Ya salimos, ahorita volvemos', 'Ya salí un rato',
  'Ya salí, mi esposa no', 'Ya salí, falta mi hermano', 'Ya salí. Los demás salen después', 'I left. My friends will drop the keys', 'Ya salí yo solo', 'We checked out, my wife is in the lobby', 'Ya salimos. Mi papá entrega las llaves',
  'Ya salí. Ana está en el apartamento', 'Ya salí. Ana sale a las 11', 'I left. Sarah is upstairs', 'I left. Sarah leaves at 11', "We're out of the apartment, but not everyone", 'Ya salimos, menos mi tío', 'Half of us left', 'Ya hicimos check out pero necesitamos 10 minutos más',
  "We've checked out but still need a few minutes", 'Ya hicimos check out, bajamos en un momento', 'Ya salimos a las 9 para Antigua', 'We left at 9 for a hike', 'We just left to get breakfast'];
NO.forEach(t => ok(dice(t) !== 'salio', 'no cuenta: «' + t + '»'));
const ADENTRO = ['Perdón, todavía estamos aquí', 'Seguimos en el apartamento', 'Aún no hemos salido', 'Todavía no salimos', 'Estamos todavía adentro', 'Seguimos adentro, salimos en 20 minutos', 'Sorry, we are still here', "We're still in the apartment",
  "We haven't left yet", 'Regresamos al apartamento por algo', 'Ya salimos, pero mi hermano sigue adentro', 'Todavía estamos en el apto 302', 'Ainda estamos aqui', 'Ya salimos. Mi papá todavía está en el apartamento', 'We left, my wife is still there',
  'Ya salí, mi esposa sigue durmiendo', 'Ya salí. Mis papás se quedan hasta las 11', 'I left. My wife is in the apartment', 'We just left, the kids are upstairs', 'Ya salimos, mi hermana está en el baño', 'Ya salí, mis amigos están empacando',
  'Ya salí. Queda mi mamá', 'Ya salimos, se queda un amigo', 'I just left, my parents are staying until 11', 'I left, my friend is still sleeping', 'We checked out but two of us are still packing', 'Ya salí. Carlos sigue durmiendo', 'Ya salí, ella se queda ahí',
  'Ya nos fuimos, los niños todavía están adentro', 'I left, the others leave at 11', "I left, my husband hasn't left yet", 'Ya salí; mis papás salen a las 11', 'I checked out. Someone is inside', 'Mi esposa sigue en el cuarto', 'Estamos empacando', "We're packing", 'Ya salí, mi perro está adentro',
  'Ya salí, mi esposo se quedó dormido', 'Ya salí, mi esposa se está bañando', 'Ya hicimos check out en la app, estamos terminando de empacar', 'I just left. She will leave at noon', 'We left, there are two people inside', "I left, wife's asleep", 'Ya salí. Ana se queda hasta las 11', 'Mi esposa y yo seguimos durmiendo', 'Já saí, minha esposa ainda está dormindo'];
ADENTRO.forEach(t => ok(dice(t) === 'adentro', 'sigue adentro: «' + t + '»'));
['Mi maleta sigue ahí', 'Our bags are still there', 'Seguimos aquí en Guatemala hasta el lunes', 'We are still in Guatemala', 'Estamos en el lobby', 'Ya salimos, mi mamá se queda en Guatemala', 'My wife is at the airport', 'Mi hermano se quedó en otro hotel', 'Ya no queda nadie adentro', 'Mis papás se quedaron encantados', 'Ya salimos, no hay nadie en el apartamento', 'Ya salimos', 'Gracias', '¿Todavía estamos a tiempo de pedir la factura?'].forEach(t => ok(dice(t) !== 'adentro', 'no es «sigue adentro»: «' + t + '»'));

(() => {
  const t0 = Date.now(); ['ya salimos ', 'mi esposa y ', 'mi mi mi ', 'my wife is ', 'se queda ', 'esperamos a a ', 'los otros dos ', 'a la ', '2 ', 'volvemos en ', 'ya salimos a las ', 'en una hora ', 'at 9 '].forEach(u => { dice(u.repeat(1500)); D0.salidaRealDesdice_(u.repeat(1500), 1); });
  ok(Date.now() - t0 < 3000, 'un mensaje larguísimo no la vuelve lenta');
})();

/* 3 · apagado */
(() => {
  const c = caja({ apagado: true });
  ok(c.dice('Ya salimos') === 0 && c.pasa() === 0 && c.ctx.salidaRealRobot_().epi === null && !c.S.hosp && !c.S.epi.length && Object.keys(c.S.props).length === 1, 'apagado: no apunta, no guarda y no llama a nadie');
  delete c.S.props.SALIDA_REAL;
  ok(c.dice('Ya salimos') === 0, 'sin la propiedad también está apagado (de fábrica)');
})();

/* 4 · una vez por reserva y solo lo justo */
(() => {
  const c = caja();
  ok(c.pasa() === 0 && !c.S.hosp, 'sin nada apuntado, la pasada no llama a nadie');
  ok(c.dice('Ya salimos, gracias por todo') === 1 && !c.S.hosp && !c.S.epi.length, 'el turno del huésped solo apunta: ninguna llamada a internet');
  ok(!/salimos|gracias/i.test(JSON.stringify(c.S.props)), 'el mensaje no se guarda');
  c.pasa();
  ok(c.S.epi.length === 1 && c.S.epi[0].accion === 'salidaRealAnotar', 'la pasada le avisa a Epi');
  ok(JSON.stringify(c.S.epi[0].p) === JSON.stringify({ propiedad: 'Z10 - Ejemplo - 101', fecha: '2026-12-30', senal: 'salio', ts: gt('2026-12-30T08:05:00') }), 'a Epi van solo el apartamento, la fecha, la señal y la hora en que lo escribió');
  ok(!c.S.redConCandado, 'nunca sale a internet con el candado puesto');
  c.dice('Ya salimos, gracias por todo'); c.dice('Ya salimos', '08:30'); c.pasa();
  ok(c.S.epi.length === 1, 'el mismo mensaje, u otro «ya salimos», no se cuenta dos veces');
  c.S.epiDice = { ok: true, salidas: [{ propiedad: 'Z10 - Ejemplo - 101', estado: 'ya_salio', hora: '08:05' }] };
  const r = c.ctx.salidaRealRobot_(), ult = c.S.epi[c.S.epi.length - 1];
  ok(ult.accion === 'salidaReal' && r.epi.salidas[0].estado === 'ya_salio', 'y cómo ve Epi las salidas de hoy');
  c.S.epiFalla = true; ok(c.ctx.salidaRealRobot_().epi.error === 'sin respuesta', 'si Epi no contesta, el robot lo dice y no falla');
  ok(r.encendido && r.notas.length === 1 && r.notas[0].cuando === '2026-12-30 08:05' && r.notas[0].resultado === 'ensayo' && !/uuid|PRUEBA/.test(JSON.stringify(r)), 'el robot enseña lo anotado, sin la reserva ni el huésped');
})();

/* 5 · la corrección */
(() => {
  const c = caja();
  const van = x => x.S.epi.map(e => e.p.senal).join(), min = (x, m) => { x.S.ahora += m * 60000; };
  const r = caja(); r.dice('Seguimos en el apartamento', '08:00'); r.pasa(); r.dice('Seguimos en el apartamento', '08:00'); r.pasa();
  ok(van(r) === 'adentro', '«sigo adentro» se cuenta aunque no haya escrito antes que salió (quizá lo dijo recepción), y el mismo mensaje no se repite');
  r.dice('Todavía estamos aquí', '08:09'); r.pasa();
  ok(van(r) === 'adentro,adentro', 'y otra vez cada vez que lo vuelve a escribir');
  c.dice('Ya salimos', '08:05'); c.dice('Perdón, todavía estamos adentro', '08:09'); c.pasa();
  ok(van(c) === 'adentro,salio' && c.S.epi[0].p.ts > c.S.epi[1].p.ts, 'si después escribe que sigue adentro, la corrección sale primero, y cada señal lleva la hora de su mensaje');
  min(c, 31); c.dice('Ahora sí, ya salimos', '08:40'); c.pasa(); c.pasa();
  ok(van(c) === 'adentro,salio,salio', 'y cuando ahora sí sale, se vuelve a contar');

  const d = caja(); d.S.epiFalla = true; d.dice('Seguimos adentro', '08:05');
  const horas = []; for (let i = 0; i < 600; i++) { const n = d.S.epi.length; d.pasa(); if (d.S.epi.length > n) horas.push(i); min(d, 1); }
  const pasos = horas.slice(1).map((h, i) => h - horas[i]);
  ok(pasos.slice(0, 6).join() === '1,2,4,8,16,30' && pasos.slice(5).every(x => x === 30) && horas[horas.length - 1] > 560, 'si Epi no contesta, «sigo adentro» se reintenta todo el día, cada vez más espaciado y hasta cada 30 minutos');
  d.S.epiFalla = false; min(d, 30); d.pasa(); min(d, 31); const n = d.S.epi.length; d.pasa();
  ok(JSON.parse(d.S.props.SALIDA_REAL_DIA).q.length === 0 && d.S.epi.length === n, 'y cuando Epi contesta, llega y ya no se repite');
  const e = caja(); e.S.epiFalla = true; e.dice('Seguimos adentro', '08:05'); e.pasa(); min(e, 1); e.pasa(); e.dice('Seguimos adentro', '08:10'); e.S.epiFalla = false; e.pasa(); min(e, 40); e.pasa();
  ok(e.S.epi.length === 3 && e.S.epi[2].p.ts === gt('2026-12-30T08:10:00'), 'si lo repite mientras espera, sale en la siguiente pasada, con la hora nueva y una sola vez');
  const f = caja(); f.S.epiDice = { ok: false, error: 'sin_salida' }; f.dice('Seguimos adentro'); f.pasa(); min(f, 2); f.S.epiDice = null; f.pasa();
  ok(f.S.epi.length === 2, 'si a Epi le falta la reserva, «sigo adentro» se intenta otra vez');
  const g = caja(); g.S.ocupado = true; g.dice('Seguimos adentro', '08:05'); g.dice('Ya salimos', '08:06', 'uuid-2'); g.S.ocupado = false; g.pasa(); g.pasa();
  ok(van(g) === 'adentro,salio' && !Object.keys(g.S.props).some(x => /^SALIDA_REAL_S(\||UELTAS)/.test(x)), 'con el candado ocupado tampoco se pierde: la pasada lo junta');
  const j = caja(); j.S.ocupado = true; j.S.alGuardar = () => j.dice('Seguimos adentro', '08:07', 'uuid-2'); j.dice('Seguimos adentro', '08:05', 'uuid-1'); j.S.ocupado = false; j.pasa();
  ok(j.S.epi.length === 2, 'dos que se apuntan a la vez con el candado ocupado llegan los dos');
  j.S.ocupado = true; for (let i = 10; i < 60; i++) j.dice('Seguimos adentro', '07:' + i, 'uuid-3'); 
  const su = x => Object.keys(x.S.props).filter(y => y.startsWith('SALIDA_REAL_S|'));
  ok(su(j).length === 1 && su(j)[0].includes(String(gt('2026-12-30T07:59:00'))), 'sueltos, de cada reserva queda el último de cada señal');
  for (let i = 0; i < 80; i++) j.dice(i % 2 ? 'Ya salimos' : 'Seguimos adentro', '08:0' + (i % 9), 'otra-' + i);
  ok(su(j).length === 30 && su(j).every(y => /adentro$/.test(y)), 'sueltos, hay un tope en total y lo último que se suelta es «sigo adentro»');
  const m = caja(), id = i => '00000000-0000-4000-8000-' + String(i).padStart(12, '0'); m.S.epiFalla = true;
  for (let i = 0; i < 200; i++) m.dice(i % 4 ? 'Ya salimos' : 'Seguimos adentro', '08:0' + (i % 9), id(i));
  const cola = () => JSON.parse(m.S.props.SALIDA_REAL_DIA);
  ok(m.S.props.SALIDA_REAL_DIA.length <= 8000 && cola().q.length <= 30 && cola().q.every(x => x.que === 'adentro') && Object.keys(cola().s).length <= 40, 'la cola tiene tope y nunca pasa de lo que aguanta una propiedad; «sigo adentro» se queda');
  const o = caja(); o.S.epiFalla = true; for (let i = 10; i < 50; i++) o.dice(i % 2 ? 'Seguimos adentro' : 'Ya salimos', '07:' + i);
  ok(JSON.parse(o.S.props.SALIDA_REAL_DIA).q.length === 2, 'de cada reserva esperan dos como mucho: la última de cada señal');
  const h = caja(); ['1', '2', '3', '4', '5', '6'].forEach(k => h.dice('Ya salimos', '08:01', 'uuid-' + k)); h.dice('Seguimos adentro', '08:05', 'uuid-9'); h.pasa();
  ok(h.S.epi.length === 5 && h.S.epi[0].p.senal === 'adentro', 'con muchas en espera, «sigo adentro» va primero');
})();

/* 5b · el turno completo, y lo que desmiente después de contar */
(() => {
  const h = x => gt('2026-12-30T' + x + ':00'), van = x => x.S.epi.map(e => e.p.senal).join();
  const turno = (x, l, r) => x.ctx.salidaRealNotar_(r || 'uuid-1', l.map(m => ({ texto: m[0], t: h(m[1]) })));
  const a = caja();
  ok(turno(a, [['Ya salimos', '08:00'], ['a desayunar, volvemos en una hora', '08:01']]) === 0 && turno(a, [['Ya salimos', '08:02'], ['¿nos guardan las maletas?', '08:03']]) === 0 && turno(a, [['Ya salimos', '08:04'], ['a las 11', '08:05']]) === 0, 'si el turno completo no dice que salió, «ya salimos» solo no cuenta');
  a.pasa(); ok(!a.S.epi.length, 'y a Epi no llega nada');
  ok(turno(a, [['Buenos días', '08:05'], ['Ya salimos', '08:05'], ['', '08:06'], ['Muchas gracias por todo', '08:06']]) === 1, 'un turno de varios mensajes que sí lo dice cuenta una vez');
  const b = caja(); turno(b, [['Ya salimos', '08:00'], ['Mi esposa sigue en el cuarto', '08:01']]); b.pasa();
  ok(van(b) === 'adentro', '«adentro» sigue mandando en cada mensaje del turno');
  const DESMIENTE = ['a desayunar, volvemos en una hora', 'Volvemos en una hora', 'Regresamos al rato', 'Ahorita volvemos', 'vuelvo por mi laptop', 'Volvemos a las 10', "We'll be back in 20 minutes", 'Be right back', 'Vamos a desayunar', 'Solo salimos a caminar', 'Fuimos por un café', 'We just went to get breakfast', 'Todavía no', 'Aún no terminamos de empacar', 'Not yet, sorry',
    'Salimos a las 11', 'Ya salimos a las 11', 'Nos vamos a las 10:30', 'We are leaving at 11', 'Salimos en 20 minutos', 'Estamos por salir', 'Vamos saliendo', 'Necesitamos 10 minutos más', 'Tenemos que regresar por las maletas', 'Regresamos por el cargador', 'Ya volvimos', 'Todavía estamos adentro', 'Me equivoqué, perdón', 'A la piscina un rato', 'Es solo un rato', 'We are going back to the apartment', 'En un rato regresamos'];
  DESMIENTE.forEach(t => {
    const c = caja(); c.dice('Ya salimos', '08:05'); c.pasa(); c.dice(t, '08:08'); c.pasa();
    ok(van(c) === 'salio,adentro' && c.S.epi[1].p.ts === h('08:08'), 'después de contar se corrige con: «' + t + '»');
  });
  ['Muchas gracias por todo', 'Esperamos volver pronto', 'Volveremos el próximo año', 'We hope to be back soon', 'Volvemos a casa felices', 'Vamos camino al aeropuerto', 'Todavía no me llega la factura', '¿Me mandan la factura?', 'Regresamos a Guatemala en un año', 'Volveremos en unos meses', "We'll be back in a few months", 'Salimos a las 7', 'Vamos saliendo de la ciudad', 'Hasta luego', 'We are going back home at 3', 'Nuestro vuelo sale a las 3'].forEach(t => {
    const c = caja(); c.dice('Ya salimos', '08:05'); c.pasa(); c.dice(t, '08:08'); c.pasa(); ok(van(c) === 'salio', 'no desmiente: «' + t + '»');
  });
  const d = caja(); d.dice('Volvemos en una hora', '08:05'); d.pasa(); ok(!d.S.epi.length && !d.S.props.SALIDA_REAL_DIA, 'sin haber contado antes, «volvemos en una hora» no apunta nada');
  const e = caja(); e.dice('Ya salimos', '08:05'); e.dice('Volvemos en una hora', '08:08'); e.pasa();
  ok(van(e) === 'adentro,salio' && e.S.epi[0].p.ts > e.S.epi[1].p.ts, 'si «ya salió» todavía esperaba, la corrección sale primero y con la hora más nueva');
  e.S.ahora = h('09:30'); e.dice('Ya salimos', '09:28'); e.pasa(); ok(van(e) === 'adentro,salio,salio', 'y cuando ahora sí sale, cuenta otra vez');
  const f = caja(); f.dice('Ya salimos', '08:05'); f.pasa(); f.S.ocupado = true; f.dice('Volvemos en una hora', '08:07'); f.dice('Volvemos en una hora', '08:08');
  ok(Object.keys(f.S.props).filter(k => k.startsWith('SALIDA_REAL_S|')).length === 1, 'suelta, de cada reserva queda la última corrección'); f.S.ocupado = false; f.pasa();
  ok(van(f) === 'salio,adentro', 'con el candado ocupado la corrección tampoco se pierde');
  const g = caja(); g.S.epiFalla = true; g.dice('Ya salimos', '08:05'); for (let i = 0; i < 9; i++) g.pasa(); g.S.epiFalla = false; g.dice('Volvemos en una hora', '08:08'); g.pasa();
  ok(g.S.epi[g.S.epi.length - 1].p.senal === 'adentro', 'también si Epi no había contestado: pudo haberle llegado');
})();

/* 5c · nada se queda guardado de un día para otro ni apagada */
(() => {
  const queda = x => Object.keys(x.S.props).filter(k => /^SALIDA_REAL_(DIA|SUELTAS|S\|)/.test(k)).length;
  const llena = () => { const x = caja(); x.dice('Ya salimos'); x.S.ocupado = true; x.dice('Seguimos adentro', '08:06', 'uuid-2'); x.S.ocupado = false; return x; };
  const a = llena(); ok(queda(a) === 3, 'hay algo en la cola y algo suelto'); a.S.ahora = gt('2026-12-31T00:01:00'); a.pasa();
  ok(!a.S.epi.length && !Object.keys(a.S.props).some(k => /^SALIDA_REAL_S(\||UELTAS)/.test(k)) && !/uuid/.test(JSON.stringify(a.S.props)), 'al cambiar el día se borra lo de ayer, sin mandarlo');
  const b = caja(); b.dice('Ya salimos'); b.S.ahora = gt('2026-12-31T00:01:00'); b.S.props['SALIDA_REAL_S|uuid-7|' + gt('2026-12-30T08:00:00') + '|salio'] = '1'; b.pasa(); ok(queda(b) === 0, 'y no queda ni la propiedad ni una suelta sin su marca');
  const c = llena(); c.S.props.SALIDA_REAL = ''; c.S.ocupado = true; c.pasa(); ok(queda(c) === 3, 'al apagarla con el candado ocupado espera a la siguiente pasada'); c.S.ocupado = false;
  ok(c.pasa() === 0 && queda(c) === 0 && !c.S.epi.length && !c.S.hosp, 'al apagarla se borra todo, sin mandar nada');
  const d = caja(); d.dice('Ya salimos'); d.S.epiFalla = true; d.pasa(); ok(queda(d) === 1 && JSON.parse(d.S.props.SALIDA_REAL_DIA).q.length === 1, 'lo de hoy sigue en su lugar');
})();

/* 6 · lo que no es su salida de hoy */
(() => {
  const c = caja();
  ok(c.dice('Ya salimos', '', 'wa:+50255550100') === 0 && c.dice('Ya salimos', '', 'inq:uuid') === 0, 'una consulta o un número sin reserva no cuentan');
  ok(c.ctx.salidaRealNotar_('uuid-2', [{ texto: 'Ya salimos', t: gt('2026-12-29T23:50:00') }]) === 0, 'un mensaje de ayer no cuenta');
  c.S.reserva = { code: 200, json: { data: { status: 'accepted', check_out: '2026-12-31', properties: [{ name: 'Z10 - Ejemplo - 101' }] } } };
  c.dice('Ya salimos'); c.pasa(); ok(!c.S.epi.length, 'si su salida es otro día, Epi no se entera');
  c.S.reserva = { code: 200, json: { data: { status: 'pending', check_out: '2026-12-30', properties: [{ name: 'Z10 - Ejemplo - 101' }] } } };
  c.dice('Ya salimos', '', 'uuid-3'); c.pasa(); ok(!c.S.epi.length, 'una solicitud sin confirmar tampoco');
  c.S.ahora = gt('2026-12-31T08:00:00'); c.ctx.salidaRealNotar_('uuid-9', [{ texto: 'Ya salimos', t: gt('2026-12-31T07:59:00') }]);
  ok(Object.keys(JSON.parse(c.S.props.SALIDA_REAL_DIA).s).join() === 'uuid-9', 'al día siguiente lo de ayer se suelta');
})();

/* 7 · Epi no contesta */
(() => {
  const c = caja(); c.S.epiFalla = true; c.dice('Ya salimos');
  let lanzo = false; try { for (let i = 0; i < 9; i++) c.pasa(); } catch (e) { lanzo = true; }
  ok(!lanzo && c.S.epi.length === 5, 'si Epi no contesta, reintenta 5 veces y se detiene, sin lanzar');
  ok(c.ctx.salidaRealRobot_().notas[0].resultado === 'sin respuesta', 'y queda anotado que no hubo respuesta');
  c.S.epiFalla = false; c.dice('Ya salimos', '08:09'); c.pasa();
  ok(c.S.epi.filter(x => x.accion === 'salidaRealAnotar').length === 6, 'si lo vuelve a escribir después de agotar los intentos, cuenta otra vez');
  const k = caja(); k.dice('Ya salimos'); const q = JSON.parse(k.S.props.SALIDA_REAL_DIA); q.q[0].n = 5; q.q[0].v = 1; k.S.props.SALIDA_REAL_DIA = JSON.stringify(q);
  ok(k.pasa() === 0 && !k.S.epi.length && !k.S.hosp && k.ctx.salidaRealRobot_().notas[0].resultado === 'sin respuesta', 'el tope se mira antes de mandar: con 5 intentos hechos no sale otra vez, aunque la pasada anterior se haya cortado');
  const a = caja(); a.S.epiDice = { ok: false, error: 'apagado' }; a.dice('Ya salimos'); a.pasa(); a.pasa();
  ok(a.S.epi.length === 1 && a.ctx.salidaRealRobot_().notas[0].resultado === 'Epi: apagado', 'con Epi apagado no insiste: solo lo anota');
  const b = caja(); b.S.epiDice = { ok: false, error: 'ocupado' }; b.dice('Ya salimos'); b.pasa(); b.S.epiDice = null; b.pasa();
  ok(b.S.epi.length === 2 && b.ctx.salidaRealRobot_().notas.length === 1, 'si Epi estaba ocupado, lo repite');
})();

/* 8 · el gancho en Código.js */
(() => {
  const s = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8'), a = s.indexOf('function procesarTurno_('), t = s.slice(a, s.indexOf('\nfunction ', a + 10));
  const i = t.indexOf('salidaRealNotar_(resId'), j = t.indexOf('turnoPendiente_(hilo)');
  ok(i > 0 && j > i && /try \{ salidaRealNotar_\([^\n]*catch/.test(t), 'el turno la apunta antes de mirar si el equipo ya contestó, con su try/catch');
  ok(/try \{ salidaRealProcesar_\(\); \} catch/.test(s), 'la pasada de cada minuto la manda, con su try/catch');
})();
process.exit(fallo);

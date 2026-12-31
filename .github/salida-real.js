/* Prueba de la Salida real del Hub (apps-script/salidareal.js) con dobles: sin internet ni Google. Las frases, los
   apartamentos y las reservas son inventados. Juan, 31-dic-2026: «saber exactamente cuándo el huésped ya salió». Revisa:
   1. qué frases cuentan como «ya salió» y cuáles no, con más casos de «no» (una despedida no prueba que salió);
   2. qué frases dicen que sigue adentro;
   3. apagado de fábrica: ni apunta ni llama;
   4. el turno solo apunta, sin internet; a Epi va una vez por reserva, solo el apartamento, la fecha, la señal y la hora;
   5. si después escribe que sigue adentro, se corrige; y si luego sale, se vuelve a contar;
   6. otra fecha de salida, una reserva sin confirmar o un número sin reserva no cuentan;
   7. si Epi no contesta, reintenta hasta 5 veces y no lanza; con Epi apagado, no insiste;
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
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in S.props ? S.props[k] : null), setProperty: (k, v) => { S.props[k] = String(v); } }) },
    conCandado_: fn => { S.candado++; try { return fn(); } finally { S.candado--; } },
    cupoCanal_() {}, reservaEstadoOk_: e => e === 'accepted',
    hosp_: () => { S.hosp++; if (S.candado) S.redConCandado++; return S.reserva || { code: 200, json: { data: { status: 'accepted', check_out: '2026-12-30T11:00:00-06:00', guest: { first_name: 'Prueba' }, code: 'PRUEBA', properties: [{ name: 'Z10 - Ejemplo - 101' }] } } }; },
    epiPost_: (accion, p) => { if (S.candado) S.redConCandado++; S.epi.push({ accion, p }); if (S.epiFalla) throw new Error('Epi HTTP 500'); return { ok: true, data: S.epiDice || { ok: true, modo: 'ensayo' } }; }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'salidareal.js'), 'utf8'), ctx, { filename: 'salidareal.js' });
  return { ctx, S, dice: (t, hora, r) => ctx.salidaRealNotar_(r || 'uuid-1', [{ texto: t, t: gt('2026-12-30T' + (hora || '08:05') + ':00') }]), pasa: () => ctx.salidaRealProcesar_() };
}

/* 1 y 2 · las frases */
const dice = caja().ctx.salidaRealDice_;
const SI = ['Ya salimos', 'Hola, ya salimos. Muchas gracias por todo!', 'Buenos días, ya salimos del apartamento', 'ya salí', 'Ya salimos, gracias', 'ya salimos hace 10 minutos', 'Ya nos fuimos, todo excelente',
  'Ya entregamos', 'Ya entregamos las llaves en recepción', 'Ya entregamos el apartamento', 'Dejamos las llaves en la garita', 'Ya hicimos el check-out', 'Hicimos check out, gracias por todo', 'Ya desocupamos',
  'Ya dejamos el apto. Las toallas están en el baño.', 'ya salimos al aeropuerto', 'Ya salimos, esperamos volver pronto!', 'Ya salimos a las 8', 'Todo excelente, ya salimos y dejamos todo en orden',
  'We just checked out', "We've checked out, thank you!", 'Hi! We already left the apartment. Thanks for everything', 'We left, thanks', "I've just left for the airport", 'We are out of the apartment', 'Just wanted to say we checked out at 9',
  'Sí, ya salimos', 'Si, ya salimos', 'Ahora si ya salimos', 'Já saímos, obrigado', 'Ya salimos. ¿Me pueden mandar la factura?'];
SI.forEach(t => ok(dice(t) === 'salio', 'cuenta: «' + t + '»'));
const NO = ['Vamos saliendo', 'Ya vamos saliendo', 'Gracias por todo', 'Ok', 'Muchas gracias, todo excelente', 'Ya casi salimos', 'Salimos en 10 minutos', 'Ya salimos en 10 minutos', 'Ya salimos en un rato', '¿Ya salimos en el sistema?',
  '¿A qué hora salimos?', 'Les aviso cuando ya salimos', 'Cuando ya salimos les escribo', 'Ya salimos a desayunar', 'Ya salimos a caminar un rato', 'Ya salimos de Antigua, llegamos en una hora', 'Ya salimos por un café',
  'Mi esposo ya salió', 'Ya hicimos el check in', 'Ya entregamos el formulario', 'Ya entregamos los documentos', 'Dejamos las llaves adentro y no podemos entrar', 'Dejamos las llaves en la mesa', 'Ya nos fuimos a dormir',
  'Ya salimos pero regresamos por una maleta', 'Ya salimos, volvemos en una hora', 'Ya salimos, pero queda mi hermano', 'Todavía no hacemos check out', 'No hemos hecho el check out', 'Nos vamos mañana',
  "We're leaving now", 'We are checking out', 'On our way out', 'We will let you know when we checked out', 'We left a charger in the apartment', 'We left our bags at reception', 'We left the keys inside', 'We checked out the pool, it is great',
  "We haven't checked out yet", 'Has the previous guest checked out?', 'We are out of towels', "We're out", 'We left for dinner', 'We just left, coming back for our bags', 'Thanks for everything, bye!', 'Thank you for the stay', '¿Cómo hacemos el check out?', '',
  'Hasta pronto, feliz año', 'Ya salimos todos menos mi papá', 'Ya salimos, los demás salen a las 11', 'Avísenme si ya salimos bien del sistema', 'Si ya salimos, ¿podemos dejar las maletas?', '¿Ya salimos?', 'Ya entregamos el apartamento?', 'We checked out?'];
NO.forEach(t => ok(dice(t) !== 'salio', 'no cuenta: «' + t + '»'));
const ADENTRO = ['Perdón, todavía estamos aquí', 'Seguimos en el apartamento', 'Aún no hemos salido', 'Todavía no salimos', 'Estamos todavía adentro', 'Seguimos adentro, salimos en 20 minutos', 'Sorry, we are still here', "We're still in the apartment",
  "We haven't left yet", 'Regresamos al apartamento por algo', 'Ya salimos, pero mi hermano sigue adentro', 'Todavía estamos en el apto 302', 'Ainda estamos aqui', 'Ya salimos. Mi papá todavía está en el apartamento', 'We left, my wife is still there'];
ADENTRO.forEach(t => ok(dice(t) === 'adentro', 'sigue adentro: «' + t + '»'));
['Mi maleta sigue ahí', 'Our bags are still there', 'Seguimos aquí en Guatemala hasta el lunes', 'We are still in Guatemala', 'Estamos en el lobby', 'Ya salimos', 'Gracias', '¿Todavía estamos a tiempo de pedir la factura?'].forEach(t => ok(dice(t) !== 'adentro', 'no es «sigue adentro»: «' + t + '»'));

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
  const r = caja(); r.dice('Seguimos en el apartamento', '08:00'); r.dice('Seguimos en el apartamento', '08:09'); r.pasa(); r.pasa();
  ok(r.S.epi.map(x => x.p.senal).join() === 'adentro', '«sigo adentro» se cuenta aunque no haya escrito antes que salió (quizá lo dijo recepción), una sola vez');
  r.S.ahora = gt('2026-12-30T11:21:00'); r.dice('Todavía estamos aquí', '11:20'); r.pasa();
  ok(r.S.epi.length === 2, 'y otra vez si lo repite más tarde, que ya puede ser después de su hora');
  c.dice('Ya salimos', '08:05'); c.dice('Perdón, todavía estamos adentro', '08:09');
  c.pasa(); c.pasa();
  ok(c.S.epi.map(x => x.p.senal).join() === 'salio,adentro', 'si después escribe que sigue adentro, Epi recibe la corrección, en orden');
  c.dice('Ahora sí, ya salimos', '08:40'); c.pasa();
  ok(c.S.epi.map(x => x.p.senal).join() === 'salio,adentro,salio', 'y cuando ahora sí sale, se vuelve a contar');
  const d = caja(); d.ctx.salidaRealNotar_('uuid-1', [{ texto: 'Ya salimos', t: gt('2026-12-30T08:01:00') }, { texto: 'mentira, seguimos aquí', t: gt('2026-12-30T08:02:00') }]);
  d.S.epiFalla = true; d.pasa(); d.S.epiFalla = false; d.pasa(); d.pasa();
  ok(d.S.epi.map(x => x.p.senal).join() === 'salio,salio,adentro', 'con un fallo en medio, la corrección espera su turno');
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

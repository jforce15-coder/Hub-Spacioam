/* Prueba de «Alma no promete horarios que chocan» (apps-script/horarios.js), con dobles y datos de ejemplo.
   5-dic-2026: una consulta pidió uso diurno (llegar a mediodía y salir en la noche) el día en que salía otro huésped. Alma
   no miró el calendario y terminó con «Perfecto, queda anotado: uso diurno hoy, de 12:00 a 20:00». Revisa:
   1. se reconoce el pedido (uso diurno, ingreso temprano, salida tarde, extender) y no se inventa donde no lo hay;
   2. el calendario va primero: con salida de otro huésped ese día, la respuesta es fija (maletas, ingreso a las 15:00),
      sin promesa ni decisión;
   3. sin choque (o sin datos), solo «lo consulto con el equipo», sin frases de confirmación ni el horario pedido, y el
      pedido queda como decisión del equipo (Pendientes);
   4. la red de seguridad quita «queda anotado / perfecto / de 12:00 a 20:00» del texto del modelo y pone el texto fijo;
   5. ningún texto fijo suena a confirmación; late checkout nunca se concede; el ingreso temprano de una reserva sin
      choque va a la revisión de las 21:15 (#1120), sin preguntarle a Juan;
   6. inquiryResponder_ y procesarTurno_ pasan por aquí (el modelo no responde un pedido de horario en una consulta);
   7. early check-in del día (Decisión 073): una reserva que llega hoy sin choque se confirma al momento, sin decisión;
      una consulta o un choque siguen como antes.
   node .github/horarios-alma.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

function caja(disp) {
  const llamadas = { disp: [], dec: [], early: [], hoy: [] };
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp,
    disponibilidad_: (p, ci, co, cod) => { llamadas.disp.push([p, ci, co, cod]); if (disp === 'error') throw new Error('sin hoja'); return disp; },
    decisionCrear_: (c, origen, motivo) => { llamadas.dec.push({ resId: c.resId, origen, motivo }); return { id: 'dc1', ya: false }; },
    earlyRegistrar_: c => { llamadas.early.push(c); },
    earlyHoyLibre_: (c, d) => String(c.checkin).slice(0, 10) === (c.hoy || '') && !/^inq:/.test(String(c.resId || '')) && !c.consulta && !!d && !d.salidaMismoDia && !d.nocheAnteriorOcupada,
    earlyAprobarHoy_: c => { llamadas.hoy.push(c); }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'horarios.js'), 'utf8'), ctx);
  return { ctx, llamadas };
}
const PROM = fs.readFileSync(path.join(DIR, 'promesas.js'), 'utf8').match(/var PROM_RX_ = (\/.*\/i);/);
const PROM_RX = PROM ? eval(PROM[1]) : null;
ok(!!PROM_RX, '0 · se lee PROM_RX_ de promesas.js');

const SALIDA = { salidaMismoDia: true, nocheAnteriorOcupada: false, llegadaMismoDia: false };
const LIBRE = { salidaMismoDia: false, nocheAnteriorOcupada: false, llegadaMismoDia: false };
const LLEGADA = { salidaMismoDia: false, nocheAnteriorOcupada: false, llegadaMismoDia: true };
const CONSULTA = { resId: 'inq:prueba', consulta: true, huesped: 'Huésped', propiedad: 'Z10 - Prueba - 101', checkin: '2026-12-05', checkout: '2026-12-06', codigo: '', idioma: 'Spanish' };
const DIURNO = 'Buen día, ¿podemos reservar hoy y llegar a medio día y retirarnos tipo 8 pm? No queremos pasar la noche, solo tipo day pass.';
const frases = t => String(t).split(/\n\s*\n/).flatMap(p => p.split(/(?<=[.!?])\s+/)).filter(Boolean);

/* 1. Reconocer el pedido */
{ const { ctx } = caja(LIBRE), t = x => (ctx.horarioPedido_(x) || {}).tipo || null;
  ok(t(DIURNO) === 'diurno', '1 · uso diurno en español (day pass, sin pasar la noche)');
  ok(t('Can we just use the apartment for the day? We are not staying the night.') === 'diurno', '1 · uso diurno en inglés');
  ok(t('¿Podemos llegar a las 10?') === 'temprano' && t('Is early check-in possible?') === 'temprano', '1 · ingreso temprano (hora y early check-in)');
  ok(t('¿Podemos hacer late checkout?') === 'tarde' && t('¿Podemos salir más tarde?') === 'tarde', '1 · salida tarde');
  ok(t('Queremos quedarnos una noche más') === 'extension' && t('Can we extend our stay?') === 'extension', '1 · extender la estadía');
  ok(t('¿Hay parqueo?') === null && t('Llegaremos a las 3') === null && t('Llegamos a las 15:00') === null, '1 · sin pedido de horario no se inventa uno');
}
/* 2. Con salida de otro huésped ese día: respuesta fija, sin promesa ni decisión */
{ const { ctx, llamadas } = caja(SALIDA);
  const r = ctx.horarioAtender_(Object.assign({ texto: DIURNO }, CONSULTA));
  ok(r && r.tipo === 'diurno' && r.choque.choca === true, '2 · consultó el calendario y choca');
  ok(llamadas.disp.length === 1 && llamadas.disp[0][1] === '2026-12-05' && llamadas.disp[0][2] === '2026-12-05', '2 · el calendario se mira para ese mismo día (uso diurno)');
  ok(/maletas/.test(r.texto) && /15:00/.test(r.texto) && /12:00/.test(r.texto), '2 · ofrece lo permitido: maletas desde las 12:00 e ingreso a las 15:00');
  ok(!frases(r.texto).some(f => ctx.horarioFraseConfirma_(f)) && !/20:00|8 ?pm|anotad|perfecto/i.test(r.texto), '2 · nada suena a confirmado ni repite el horario pedido');
  ok(!PROM_RX.test(r.texto) && llamadas.dec.length === 0, '2 · no deja promesa abierta ni pregunta a Juan');
}
/* 3. Sin choque o sin datos: solo «lo consulto con el equipo» y decisión del equipo */
for (const [nombre, disp] of [['sin choque', LIBRE], ['sin datos', 'error']]) {
  const { ctx, llamadas } = caja(disp);
  const r = ctx.horarioAtender_(Object.assign({ texto: DIURNO }, CONSULTA));
  ok(r && /consulto al equipo/.test(r.texto) && !frases(r.texto).some(f => ctx.horarioFraseConfirma_(f)) && !/20:00|8 ?pm|anotad|perfecto/i.test(r.texto), '3 · ' + nombre + ': solo dice que lo consulta, sin sonar a confirmado');
  ok(llamadas.dec.length === 1 && llamadas.dec[0].origen === 'horario' && llamadas.dec[0].resId === 'inq:prueba' && /uso diurno/.test(llamadas.dec[0].motivo), '3 · ' + nombre + ': el pedido queda como decisión del equipo');
}
/* 4. Red de seguridad sobre el texto del modelo (el seguimiento «sí, hoy por favor») */
const MALO = 'Perfecto, queda anotado: uso diurno hoy, de 12:00 a 20:00.\n\nEl equipo lo revisa y te escribimos por aquí mismo con la respuesta antes de que llegues.';
{ const { ctx, llamadas } = caja(SALIDA);
  const r = ctx.horarioCuidar_(Object.assign({ texto: 'Sí, hoy por favor', hiloGuest: [DIURNO] }, CONSULTA), MALO);
  ok(r.cambio && !/anotad|perfecto|20:00|el equipo lo revisa/i.test(r.texto) && /maletas/.test(r.texto), '4 · con choque: quita la confirmación y la promesa de revisar, deja lo permitido');
  ok(llamadas.dec.length === 0, '4 · con choque: no se le pregunta a Juan');
}
{ const { ctx, llamadas } = caja(LIBRE);
  const r = ctx.horarioCuidar_(Object.assign({ texto: 'Sí, hoy por favor', hiloGuest: [DIURNO] }, CONSULTA), MALO);
  ok(r.cambio && !/anotad|perfecto|20:00/i.test(r.texto) && /equipo/.test(r.texto), '4 · sin choque: quita la confirmación y deja solo la consulta al equipo');
  ok(llamadas.dec.length === 1 && llamadas.dec[0].origen === 'horario', '4 · sin choque: decisión del equipo');
  const bueno = 'Ese día no es posible el ingreso antes de las 15:00. Con gusto guardamos tus maletas desde las 12:00.';
  ok(!ctx.horarioCuidar_(Object.assign({ texto: '¿Podemos llegar a las 10?' }, CONSULTA), bueno).cambio, '4 · una respuesta correcta del modelo no se toca');
  ok(!ctx.horarioCuidar_(Object.assign({ texto: '¿Hay parqueo?' }, CONSULTA), 'Perfecto, sí hay parqueo en el edificio.').cambio, '4 · sin pedido de horario no se toca nada');
}
/* 5. Ningún texto fijo suena a confirmación; late checkout y early check-in de una reserva */
{ const { ctx } = caja(LIBRE);
  const malos = [];
  for (const tipo of ['diurno', 'temprano', 'tarde', 'extension']) for (const ch of [{ choca: true, motivo: 'salida' }, { choca: true, motivo: 'llegada' }, { choca: true, motivo: 'noche' }, { choca: false, motivo: '' }, { choca: null, motivo: '' }])
    for (const idi of ['es', 'en']) for (const seg of [false, true]) {
      const t = ctx.horarioTexto_(tipo, ch, idi, seg);
      if (frases(t).some(f => ctx.horarioFraseConfirma_(f))) malos.push(tipo + '/' + ch.motivo + '/' + idi + ': ' + t.slice(0, 60));
    }
  ['es', 'en'].forEach(idi => { if (frases(ctx.horarioEarly21Texto_(idi)).some(f => ctx.horarioFraseConfirma_(f))) malos.push('early21/' + idi); });
  ok(!malos.length, '5 · ningún texto fijo suena a confirmación' + (malos.length ? ': ' + malos.join(' | ') : ''));
}
{ const { ctx, llamadas } = caja(LIBRE);
  const r = ctx.horarioAtender_({ resId: 'res-1', huesped: 'Huésped', propiedad: 'Z10 - Prueba - 101', checkin: '2026-12-08', checkout: '2026-12-10', codigo: 'HMPRUEBA', idioma: 'es', hoy: '2026-12-05', texto: '¿Podemos hacer late checkout a la 1?' });
  ok(r && r.tipo === 'tarde' && /11:00/.test(r.texto) && /14:00/.test(r.texto) && llamadas.dec.length === 0, '5 · late checkout: no se concede, maletas hasta las 14:00, sin preguntarle a Juan');
  const e = ctx.horarioAtender_({ resId: 'res-1', huesped: 'Huésped', propiedad: 'Z10 - Prueba - 101', checkin: '2026-12-08', checkout: '2026-12-10', codigo: 'HMPRUEBA', idioma: 'es', hoy: '2026-12-05', texto: '¿Podemos llegar a las 10?' });
  ok(e && /21:00/.test(e.texto) && llamadas.early.length === 1 && llamadas.dec.length === 0, '5 · ingreso temprano de una reserva sin choque: a la revisión de las 21:15, sin decisión');
}
{ const { ctx, llamadas } = caja(LLEGADA);
  const r = ctx.horarioAtender_({ resId: 'res-1', propiedad: 'Z10 - Prueba - 101', checkin: '2026-12-08', checkout: '2026-12-10', codigo: 'HMPRUEBA', idioma: 'es', texto: 'Queremos quedarnos una noche más' });
  ok(r && /ya tiene otra reserva/.test(r.texto) && llamadas.dec.length === 0 && llamadas.disp[0][2] === '2026-12-10', '5 · extender con llegada de otro huésped: no, mirando el día de salida');
}
/* 7. Early check-in del día (Decisión 073) */
const HOY = { resId: 'res-1', huesped: 'Huésped', propiedad: 'Z10 - Prueba - 101', checkin: '2026-12-05', checkout: '2026-12-07', codigo: 'HMPRUEBA', idioma: 'es', hoy: '2026-12-05' };
{ const { ctx, llamadas } = caja(LIBRE);
  const r = ctx.horarioAtender_(Object.assign({ texto: '¿Podemos llegar a las 10?' }, HOY));
  ok(r && r.aprobado && /Hoy sí puedes entrar/.test(r.texto) && llamadas.hoy.length === 1 && llamadas.dec.length === 0 && llamadas.early.length === 0, '7 · reserva que llega hoy sin choque: confirmado al momento, sin decisión ni revisión de las 21:15');
}
{ const { ctx, llamadas } = caja(LIBRE);
  const r = ctx.horarioAtender_(Object.assign({ texto: '¿Podemos llegar a las 10?' }, HOY, { resId: 'inq:prueba', consulta: true }));
  ok(r && !r.aprobado && llamadas.hoy.length === 0 && llamadas.dec.length === 1, '7 · consulta que llega hoy: no se aprueba sola, decide el equipo');
}
{ const { ctx, llamadas } = caja(SALIDA);
  const r = ctx.horarioAtender_(Object.assign({ texto: '¿Podemos llegar a las 10?' }, HOY));
  ok(r && !r.aprobado && /maletas/.test(r.texto) && llamadas.hoy.length === 0, '7 · llegada hoy con salida el mismo día: solo maletas');
}
{ const { ctx, llamadas } = caja(LIBRE);
  const r = ctx.horarioCuidar_(Object.assign({ texto: '¿Podemos llegar a las 10?' }, HOY), 'Lo consulto con el equipo y te escribimos.');
  ok(r.cambio && r.texto.indexOf(ctx.horarioEarlyHoyTexto_('es')) >= 0 && !/consulto con el equipo/.test(r.texto) && llamadas.dec.length === 0 && llamadas.hoy.length === 1, '7 · red de seguridad: llegada hoy sin choque queda con la confirmación fija, sin decisión');
}
/* 8. Qué día y a qué hora (frases y fechas de ejemplo) */
{ const { ctx, llamadas } = caja(SALIDA), R = { resId: 'res-1', propiedad: 'Z10 - Prueba - 101', checkin: '2026-11-10', checkout: '2026-11-13', codigo: 'HMPRUEBA', idioma: 'es', hoy: '2026-11-10', turnoAt: '2026-11-10T16:00:00Z' };
  ctx.CALENDARIO_DIAS_ = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']; ctx.CFG = { TZ: 'America/Guatemala' };
  ctx.Utilities = { formatDate: (d, tz, f) => new Intl.DateTimeFormat('sv-SE', { timeZone: tz, dateStyle: 'short', timeStyle: /HH/.test(f) ? 'short' : undefined }).format(d) };
  const M = 'Claro que sí, pueden entrar a las 9:00. Te esperamos.', c = (texto, o) => ctx.horarioCuidar_(Object.assign({}, R, { texto }, o), M);
  const suelta = ['¿Por qué no puedo entrar temprano el día de mañana?', '¿Podemos llegar temprano mañana?', 'Can we check in early tomorrow morning?'];
  ok(!c(suelta[0]).cambio && !c(suelta[1]).cambio && !c(suelta[2]).cambio && ctx.horarioAtender_(Object.assign({}, R, { texto: suelta[0] })) === null, '8 · llega un día después de su check-in: el apartamento ya es suyo, no se le niega entrar temprano');
  const frena = ['¿Podemos entrar temprano?', '¿Podemos entrar temprano, ya que mañana salimos a Antigua?', '¿Podemos entrar temprano mañana salimos a Antigua', 'Can we do early check in since we leave tomorrow?', 'Can we check in early? We need to arrive before our tour tomorrow',
    '¿Podemos entrar temprano? Mañana vamos al centro.', '¿Podemos entrar temprano? Mañana trabajo mientras mi esposa pasea.', '¿Podemos entrar temprano hoy? Mañana llega mi hermana.', '¿Podemos entrar temprano hoy o mañana?', '¿Podemos entrar temprano? Mi hermano quiere llegar mañana.',
    '¿Podemos entrar temprano? Por las mañanas hay tráfico y queremos entrar antes', '¿Podemos entrar temprano, a las 9 de la mañana?', '¿Podemos entrar temprano? Pasado mañana entregamos el carro.', '[HUÉSPED · 2026-12-30 10:00] ¿Podemos entrar temprano hoy?', '¿Podemos entrar temprano en nuestra próxima reserva, llegar mañana?',
    '¿Podemos pasar antes de las 3? Mi hermano va a llegar mañana.', '¿Se puede tener acceso temprano? Julio va a llegar mañana.', '¿La entrada puede ser antes de las 3? Mi mamá quiere llegar mañana.'].filter(x => !c(x).cambio);
  ok(!frena.length, '8 · un «mañana» que no es del ingreso no suelta la red' + (frena.length ? ': ' + frena.join(' | ') : ''));
  ok(c(suelta[0], { turnoAt: '2026-11-10T05:58:00Z' }).cambio && c(suelta[0], { turnoAt: '' }).cambio && c(suelta[0], { consulta: true }).cambio, '8 · escrito antes de medianoche, sin fecha o en una consulta: la red se queda');
  ok(!c('¿Podemos llegar a las 10?', { turnoAt: '2026-11-11T16:00:00Z' }).cambio && c('¿Podemos entrar temprano en nuestra próxima reserva?', { turnoAt: '2026-11-11T16:00:00Z' }).cambio && c('¿Podemos entrar temprano?', { turnoAt: '2026-11-15T16:00:00Z' }).cambio, '8 · con la estadía empezada no hay ingreso temprano; otra reserva u otra fecha, sí se revisa');
  const t = x => { const p = ctx.horarioPedido_(x); return p ? p.tipo + (p.duda ? '?' : '') : null; }, mal = (l, q) => l.filter(x => t(x) !== q);
  const no = mal(['We land at 6:40 pm and will arrive around 8-8:30 pm', 'Llegaremos a las 8 pm', '¿Podemos llegar a las 9 de la noche?', 'Llegaremos tipo 10 p.m.', 'Llegaremos a las 12 de la noche', 'We arrive tonight around 9', '¿Podemos llegar esta noche a las 10?'], null);
  const si = mal(['¿Podemos llegar a las 9 am?', '¿Podemos llegar a las 10 de la mañana?', 'Can we arrive at 11?', 'Llegaremos a la 1', 'We arrive at 12 pm', '¿Podemos llegar a las 10? Esta noche viajamos en bus.', 'Can we arrive at 11-1pm?', '¿Podemos llegar a las 11 - 12 pm?', 'My wife will arrive at 9 pm, can I arrive at 10?'], 'temprano');
  const du = mal(['Our flight arrives around 6:40 so we will be there around 8-8:30', 'Buenos días, vamos a llegar a las 10, gracias', 'Hi, we will arrive at 10, thanks'], 'temprano?');
  ok(!no.length && !si.length && !du.length, '8 · de noche no es temprano, en la mañana sí, y sin decirlo queda en duda' + [...no, ...si, ...du].map(x => ' | ' + x + ' → ' + t(x)).join(''));
  const D = 'Buenos días, vamos a llegar a las 10, gracias', hilo = { hiloTexto: '[HUÉSPED · 2026-11-10 08:00] ' + D };
  ok(c(D).cambio && /mañana o de la noche/.test(c(D).texto) && !/entrar a las 9|otro huésped/.test(c(D).texto) && /mañana o de la noche/.test(ctx.horarioAtender_(Object.assign({}, R, { texto: D })).texto) && !llamadas.dec.length, '8 · hora dudosa: ni promete ni niega, pregunta, y no molesta al equipo');
  const sigue = ['Buenas tardes, ¿entonces nos esperan?', 'Buenas noches, ¿todo bien con eso?', 'Good evening, is that ok?', '¿Y podemos ir a la piscina a las 5 pm?', 'No de la noche, temprano'].filter(x => !c(x, hilo).cambio);
  ok(!sigue.length && c('Y mi hermana va a llegar mañana, ¿está bien?', { hiloTexto: '[HUÉSPED · 2026-11-10 08:00] ¿Podemos entrar temprano?' }).cambio, '8 · un saludo, otra hora u otra persona no apagan la red que viene del hilo' + sigue.map(x => ' | ' + x).join(''));
  ok(c('¿Podemos entrar temprano en nuestra siguiente reserva?', { turnoAt: '2026-11-11T16:00:00Z' }).cambio && t('Queremos llegar, viajamos esta noche, a las 9 am') === 'temprano' && !c('A las 10 pm, gracias', hilo).cambio, '8 · otra reserva se revisa; «am» manda sobre «esta noche»; «10 pm» aclara');
  ok(!c('De la noche', hilo).cambio && /otro huésped/.test(c('De la mañana', hilo).texto) && !c('¿Hay parqueo?', hilo).texto.includes('entrar a las 9'), '8 · cuando la aclara: de noche sigue, de la mañana vuelve la regla');
  ok(ctx.diaSemana_('2026-12-25') === '2026-12-25 (viernes)' && ctx.diaSemana_('') === '' && ctx.diaSemana_('x') === 'x', '8 · la fecha lleva su día de la semana; vacía o rara, queda igual');
  ok(ctx.hiloFecha_({ created: '2026-12-26T02:58:14Z' }) === ' · 2026-12-25 20:58' && ctx.hiloFecha_({}) === '', '8 · cada mensaje del hilo lleva su fecha de Guatemala');
  const COD8 = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
  ok((COD8.match(/hiloFecha_\(m\)/g) || []).length === 2 && (COD8.match(/FECHAS_REGLA_/g) || []).length === 2 && (COD8.match(/diaSemana_\(ctx\.hoy\)/g) || []).length === 3 && /'HOY \(Guatemala\): ' \+ diaSemana_\(Utilities/.test(COD8) && /turnoAt: turno\.length \? turno\[0\]\.created/.test(COD8), '8 · quien clasifica, escribe, revisa y contesta consultas recibe el día');
}
/* 6. Los caminos que responden a huéspedes pasan por aquí */
{ const COD = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
  const inq = (COD.match(/function inquiryResponder_\([\s\S]*?\n\}/) || [''])[0];
  const iA = inq.indexOf('horarioAtender_('), iE = inq.indexOf("prompt_('INQUIRY_EVALUAR')");
  ok(iA > 0 && iE > iA && /const evalTxt = hor \? '' :/.test(inq), '6 · consulta: el pedido de horario se responde fijo, antes y en lugar del filtro del modelo');
  ok(/horarioCuidar_\(ctxHor, s_\(ev\.respuesta\)\)/.test(inq) && /horarioCuidar_\(ctxHor, nuevo\)/.test(inq), '6 · consulta: la red de seguridad cubre la respuesta del modelo y la fusión con el automático');
  ok(/!hor && inqQuiereReservar_\(pregunta\)/.test(inq), '6 · consulta: con pedido de horario no se agrega «para confirmar, toca Reservar»');
  const pt = (COD.match(/function procesarTurno_\([\s\S]*?\n\}/) || [''])[0];
  ok(/respuestaFija_\(ctx, red\.texto\)[\s\S]{0,400}horarioCuidar_\(ctx, red\.texto\)/.test(pt), '6 · huésped con reserva: la red de seguridad corre antes de guardar el borrador');
}
process.exit(fallo);

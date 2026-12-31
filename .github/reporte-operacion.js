/* Reporte de la operación (Juan, 7-dic-2026; apps-script/reporteoperacion.js). Con dobles y datos inventados:
   1. Cada indicador sale de su propia función y cuenta bien: cancelaciones, sin respuesta (y tarde), preguntas sin contestar,
      promesas (a tiempo, tarde, vencidas, en plazo), problemas para entrar, limpieza para el huésped, equipo de limpieza,
      daños (graves, leves, sin clasificar) y consultas con su % convertido.
   2. Una fuente que no contestó deja su indicador en «sin dato todavía» (n null), nunca un cero.
   3. El análisis de la IA se descarta si trae un número que no está en el reporte; la IA no recibe nombres de huéspedes.
   4. El mes suma los días guardados, cuenta los días con dato y compara con el mes anterior; consultas se recalcula.
   5. La página: una tarjeta por indicador con su detalle plegable, sin scripts, todo escapado.
   6. Cuándo: a las 7 (Guatemala) se programa una vez; a las 8 ya hecho no se repite; antes de las 7, no.
   7. Reportes: Spacio AM › Operación aparece con sus entregas (la del mismo día se reemplaza) y no se vuelve recurrente.
   8. Cableado: aprender, el robot reporte_operacion y el Gasto de Alma; el módulo no le escribe a nadie.
   9. La semana (pedido pc1797453190519): suma los días guardados de un rango, lista los que faltan, compara con el anterior y
      escribe bien · mal · fallas con números que ya están en el reporte; Alma la pide con reporte_operacion.
   node .github/reporte-operacion.js [raíz]   ·   ROP_HTML=archivo.html escribe la página de ejemplo (para la captura). */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.argv[2] && fs.existsSync(path.join(process.argv[2], 'apps-script')) ? process.argv[2] : path.join(__dirname, '..');
const leer = f => fs.readFileSync(path.join(R, f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

const ROP = leer('apps-script/reporteoperacion.js'), REP = leer('apps-script/reportes.js'), COD = leer('apps-script/Código.js');
let ia = { texto: '', recibido: '' };
const ctx = { console, JSON, Object, Array, String, Number, Date, Math, RegExp, encodeURIComponent, isNaN,
  CFG: { TZ: 'America/Guatemala', HUB_URL: 'https://hub.example', MODELO_CLASIFICADOR: 'modelo-barato' },
  claude_: (m, max, sys, user) => { ia.recibido = user; ia.sys = sys; return ia.texto; },
  promTipoNombre_: f => ({ acceso: 'Acceso', wifi: 'WiFi', factura: 'Factura' })[f.tipo] || 'Confirmación' };
vm.createContext(ctx);
vm.runInContext(ROP, ctx, { filename: 'reporteoperacion.js' });
const C = ctx;

/* ── Datos inventados de un día (6-dic-2026, Guatemala = UTC-6). ── */
const DIA = '2026-12-06', AHORA = Date.parse('2026-12-07T07:05:00-06:00');
const g = (hm, d) => (d || DIA) + 'T' + hm + ':00-06:00';
const cancel = { cancelaciones: [
  { codigo: 'HMTEST01', huesped: 'Ana Prueba', propiedad: 'Torre Ejemplo 101', entrada: '2026-12-20', plataforma: 'airbnb' },
  { codigo: 'BKTEST02', huesped: 'Beto Ficticio', propiedad: 'Casa Demo 2', entrada: '2026-12-24', plataforma: 'booking' }], total: 2 };
const U = n => '0000000' + n + '-aaaa-bbbb-cccc-000000000000';
const inbox = [
  { conv_id: U(1), tipo: 'reserva', huesped: 'Carla Inventada', propiedad: 'Torre Ejemplo 101', ultimo_de: 'guest', ultimo_guest_ts: g('22:10'), ultimo_host_ts: g('18:00') },          // sigue sin respuesta
  { conv_id: U(2), tipo: 'reserva', huesped: 'Dani Prueba', propiedad: 'Casa Demo 2', ultimo_de: 'host', ultimo_guest_ts: g('10:00'), ultimo_host_ts: g('12:30') },                     // tarde (2 h 30)
  { conv_id: U(3), tipo: 'reserva', huesped: 'Eva Demo', propiedad: 'Loft Muestra 3', ultimo_de: 'host', ultimo_guest_ts: g('09:00'), ultimo_host_ts: g('09:05') },                      // a tiempo
  { conv_id: U(4), tipo: 'reserva', huesped: 'Fede Test', propiedad: 'Loft Muestra 3', ultimo_de: 'guest', ultimo_guest_ts: g('08:00'), ultimo_host_ts: '', no_requiere: g('08:01') },  // no requiere
  { conv_id: 'wa:50200000000', tipo: 'equipo', huesped: 'Técnico', propiedad: '', ultimo_de: 'guest', ultimo_guest_ts: g('11:00') },                                                     // del equipo: no cuenta
  { conv_id: 'inq:abc', tipo: 'consulta', huesped: 'Gabi Consulta', propiedad: 'Torre Ejemplo 101', ultimo_de: 'host', ultimo_guest_ts: g('13:00'), ultimo_host_ts: g('13:10') },
  { conv_id: U(5), tipo: 'reserva', huesped: 'Hugo Viejo', propiedad: 'Casa Demo 2', ultimo_de: 'guest', ultimo_guest_ts: g('09:00', '2026-12-05'), ultimo_host_ts: '' }               // de otro día
];
const log = [
  { fecha: '2026-12-06 22:10', reservation_id: U(1), propiedad: 'Torre Ejemplo 101', huesped: 'Carla Inventada', pregunta: '¿Dónde dejo la basura?', accion: 'sin respuesta: el equipo está gestionando', nivel: 'AMARILLO' },
  { fecha: '2026-12-06 10:00', reservation_id: U(2), propiedad: 'Casa Demo 2', huesped: 'Dani Prueba', pregunta: 'Hay cabellos en la ducha y el baño está sucio', accion: 'BORRADOR para el equipo', nivel: 'AMARILLO' },
  { fecha: '2026-12-06 09:00', reservation_id: U(3), propiedad: 'Loft Muestra 3', huesped: 'Eva Demo', pregunta: '¿A qué hora es la salida?', accion: 'ENVIADO al huésped', nivel: 'VERDE' },
  { fecha: '2026-12-06 15:20', reservation_id: U(6), propiedad: 'Loft Muestra 3', huesped: 'Iris Llegada', pregunta: '¿Me mandan el código?', accion: 'CÓDIGO pendiente: alerta a ambos administradores · contención · revisión en 20 min', nivel: 'ROJO' },
  { fecha: '2026-12-06 15:45', reservation_id: U(6), propiedad: 'Loft Muestra 3', huesped: 'Iris Llegada', pregunta: '', accion: 'EMERGENCIA: código de limpieza enviado al huésped (epi) · el código de acceso no se había enviado', nivel: 'ROJO' },
  { fecha: '2026-12-06 20:00', reservation_id: U(7), propiedad: 'Torre Ejemplo 101', huesped: 'Juan Ficticio', pregunta: 'No puedo entrar, la cerradura no abre', accion: 'ROJO: contención + alerta', nivel: 'ROJO' },
  { fecha: '2026-12-06 11:00', reservation_id: U(8), propiedad: 'Casa Demo 2', huesped: 'Karla Demo', pregunta: 'Gracias por todo', accion: 'sin respuesta (acuse)', nivel: 'VERDE' },
  { fecha: '2026-12-05 23:00', reservation_id: U(9), propiedad: 'Casa Demo 2', huesped: 'Otro Día', pregunta: '¿Hay plancha?', accion: '', nivel: 'VERDE' },
  { fecha: '2026-12-06 12:00', reservation_id: '', propiedad: 'Casa Demo 2', nivel: 'DATO', pregunta: '¿?', accion: 'DATO actualizado desde el hub' }
];
const prom = [
  { id: 'p1', creada: g('09:00'), conv_id: U(3), huesped: 'Eva Demo', propiedad: 'Loft Muestra 3', que: 'confirmar el WiFi', vence: g('11:00'), estado: 'cumplida', cerrada_ts: g('10:00'), tipo: 'wifi' },
  { id: 'p2', creada: g('10:30'), conv_id: U(2), huesped: 'Dani Prueba', propiedad: 'Casa Demo 2', que: 'mandar la factura', vence: g('12:00'), estado: 'cumplida', cerrada_ts: g('15:00'), tipo: 'factura' },
  { id: 'p3', creada: g('22:15'), conv_id: U(1), huesped: 'Carla Inventada', propiedad: 'Torre Ejemplo 101', que: 'confirmar dónde va la basura', vence: g('23:15'), estado: 'vencida', tipo: 'confirmacion' },
  { id: 'p4', creada: g('15:25'), conv_id: U(6), huesped: 'Iris Llegada', propiedad: 'Loft Muestra 3', que: 'enviar el código de acceso', vence: g('15:40'), estado: 'vencida', tipo: 'acceso' },
  { id: 'p5', creada: g('23:00'), conv_id: U(8), huesped: 'Karla Demo', propiedad: 'Casa Demo 2', que: 'confirmar early check-in', vence: g('12:00', '2026-12-07'), estado: 'abierta', tipo: 'confirmacion' },
  { id: 'p6', creada: g('08:00', '2026-12-04'), conv_id: U(9), huesped: 'Otro Día', propiedad: 'Casa Demo 2', que: 'reponer toallas', vence: g('09:00'), estado: 'vencida', tipo: 'insumo' },
  { id: 'p7', creada: g('08:30'), conv_id: U(10), huesped: 'Lalo', propiedad: 'Casa Demo 2', que: 'x', vence: g('10:00'), estado: 'ya no aplica', tipo: 'confirmacion' }
];
const sched = [
  { fecha: DIA, tipo: 'Limpieza', propiedad: 'Torre Ejemplo 101', vendorId: 'v1', estado: 'confirmada', entradaHoy: true },
  { fecha: DIA, tipo: 'Limpieza', propiedad: 'Casa Demo 2', vendorId: 'v2', estado: 'confirmada', entradaHoy: true },
  { fecha: DIA, tipo: 'Limpieza', propiedad: 'Loft Muestra 3', vendorEmail: 'v1@x', estado: 'confirmada', entradaHoy: false },
  { fecha: DIA, tipo: 'Limpieza', propiedad: 'Estudio Prueba 4', vendorRaw: 'Persona Sin Ficha', estado: 'confirmada', entradaHoy: true },
  { fecha: DIA, tipo: 'Limpieza', propiedad: 'Cancelado 5', vendorId: 'v1', estado: 'cancelada' },
  { fecha: '2026-12-07', tipo: 'Limpieza', propiedad: 'Mañana 6', vendorId: 'v1', estado: 'confirmada' }
];
const vendors = [{ id: 'v1', email: 'v1@x', name: 'Técnica Uno' }, { id: 'v2', email: 'v2@x', name: 'Técnico Dos' }];
const forms = [
  { id: 1, categoria: 'Limpieza', fecha: DIA, propiedad: 'Torre Ejemplo 101', reportadoPor: 'Técnica Uno', createdAt: Date.parse(g('13:30')), qaStatus: 'aprobada' },
  { id: 2, categoria: 'Limpieza', fecha: DIA, propiedad: 'Casa Demo 2', reportadoPor: 'Técnico Dos', createdAt: Date.parse(g('16:20')), qaStatus: 'correccion' },
  { id: 3, categoria: 'Limpieza', fecha: DIA, propiedad: 'Loft Muestra 3', reportadoPor: 'Técnica Uno', createdAt: Date.parse(g('11:00')), qaStatus: 'pendiente' },
  { id: 4, categoria: 'Reporte de Daños', fecha: DIA, propiedad: 'Casa Demo 2', reportadoPor: 'Técnico Dos', createdAt: Date.parse(g('16:21')) },
  { id: 5, categoria: 'Limpieza', fecha: '2026-12-05', propiedad: 'Torre Ejemplo 101', reportadoPor: 'Técnica Uno', createdAt: Date.parse(g('10:00', '2026-12-05')) }
];
const danios = [
  { fecha: DIA, propiedad: 'Casa Demo 2', reportadoPor: 'Técnico Dos', descripcion: 'Daño 1: x | Daño 2: y', danios: [
    { desc: 'Silla con una pata floja', origen: 'No estoy seguro', reparacion: 'Se puede reparar' },
    { desc: 'Televisor con la pantalla rota', origen: 'Lo dejó el huésped', reparacion: 'Hay que reemplazar' },
    { desc: 'Fuga de agua debajo del lavamanos', origen: 'Estaba antes', reparacion: 'No estoy seguro' }] },
  { fecha: DIA, propiedad: 'Torre Ejemplo 101', reportadoPor: 'Técnica Uno', descripcion: 'Daño 1: Rayón en la mesa', danios: null }
];
const msgs = [
  { conv_id: 'inq:abc', created: g('13:00'), tipo: 'guest' }, { conv_id: 'inq:abc', created: g('13:10'), tipo: 'host' },
  { conv_id: U(11), created: g('09:00'), tipo: 'guest' },                 // ya reservó
  { conv_id: 'inq:def', created: g('19:00'), tipo: 'guest' },
  { conv_id: 'inq:viejo', created: g('09:00', '2026-12-01'), tipo: 'guest' }, { conv_id: 'inq:viejo', created: g('10:00'), tipo: 'guest' }   // empezó otro día
];
const F = { cancel, inbox, log, prom, msgs, sched, vendors, forms, danios };
const rep = C.ropDiaCompleto_(F, DIA, AHORA), I = id => rep.ind.find(x => x.id === id), P = (x, k) => (x.partes.find(p => p.k.indexOf(k) === 0) || {}).n;

/* 1 */
ok(rep.ind.length === 9 && ['cancelaciones', 'sin_respuesta', 'preguntas', 'promesas', 'sin_entrar', 'limpieza_huesped', 'equipo_limpieza', 'danios', 'consultas'].every(I), '1 · nueve indicadores, una función cada uno');
ok(I('cancelaciones').n === 2 && P(I('cancelaciones'), 'Airbnb') === 1 && /Torre Ejemplo 101/.test(I('cancelaciones').det[0].p) && /Ana · entraba el 2026-12-20/.test(I('cancelaciones').det[0].t), '1 · cancelaciones: 2, por plataforma, con propiedad y nombre de pila');
const sr = I('sin_respuesta');
ok(sr.n === 1 && P(sr, 'Escribieron ayer') === 5 && P(sr, 'Respondidos tarde') === 1 && /22:10 · sigue sin respuesta/.test(sr.det[0].t) && /2 h 30 min/.test(sr.det[1].t),
  '1 · sin respuesta: 1 sigue esperando, 1 respondido tarde (2 h 30 min); no cuenta al equipo, «no requiere» ni otro día');
const pq = I('preguntas');
ok(pq.n === 2 && P(pq, 'Conversaciones con preguntas') === 3 && P(pq, 'Solo prometimos') === 2 && P(pq, 'Sin ninguna') === 0 && /basura/.test(pq.det[0].t),
  '1 · preguntas: dos solo tuvieron una promesa que venció; la que Alma contestó y una queja sin pregunta no cuentan');
ok(C.ropPreguntas_([{ fecha: '2026-12-06 08:00', reservation_id: 'c1', pregunta: 'Where is the parking?', accion: '' }], [{ conv_id: 'c1', ultimo_host_ts: g('07:00') }], [], DIA).n === 1, '1 · preguntas: sin ningún mensaje nuestro después, «sin ninguna respuesta»');
const pr = I('promesas');
ok(pr.n === 6 && P(pr, 'Cumplidas a tiempo') === 1 && P(pr, 'Cumplidas tarde') === 1 && P(pr, 'Sin cumplir') === 2 && P(pr, 'Todavía en plazo') === 1 && P(pr, 'Ya no aplica') === 1 && P(pr, 'Vencieron ayer') === 3,
  '1 · promesas de ayer: a tiempo, tarde, vencidas, en plazo, no aplica; y las que vencieron ayer de cualquier día');
ok(/venció sin cumplirse/.test(pr.det[0].t) && /Acceso|Confirmación/.test(pr.det[0].t), '1 · promesas: las vencidas primero, con su tipo en palabras');
const se = I('sin_entrar');
ok(se.n === 2 && P(se, 'Alerta roja') === 1 && P(se, 'Se usó el código de emergencia') === 1 && P(se, 'Pidió su código') === 0 && /cerradura|Alerta roja/.test(se.det[0].t) && /afuera/.test(se.nota),
  '1 · problemas para entrar: uno por conversación con el motivo más fuerte; «se quedó afuera» dice sin dato');
const lh = I('limpieza_huesped');
ok(lh.n === 3 && P(lh, 'Se quejaron') === 1 && P(lh, 'Llegaron con la limpieza tarde') === 2 && lh.det.some(d => /16:20/.test(d.t)) && lh.det.some(d => /Estudio Prueba 4/.test(d.p)),
  '1 · limpieza para el huésped: una queja y dos llegadas con la limpieza tarde o sin formulario');
const eq = I('equipo_limpieza');
ok(eq.n === 3 && P(eq, 'Programadas') === 4 && P(eq, 'A tiempo') === 2 && P(eq, 'Faltaron') === 1 && P(eq, 'Calidad aprobada') === 1 && P(eq, 'Con corrección') === 1 &&
  /Persona Sin Ficha/.test(eq.det[0].t) && eq.det.some(d => d.p === 'Técnica Uno' && /2 limpiezas · 2 a tiempo/.test(d.t)),
  '1 · equipo de limpieza: 4 programadas (sin la cancelada), 3 hechas, 2 a tiempo, 1 faltó, calidad y por persona');
const da = I('danios');
ok(da.n === 4 && P(da, 'Graves') === 2 && P(da, 'Leves') === 1 && P(da, 'Sin clasificar') === 1 && P(da, 'Los dejó el huésped') === 1 && /^Grave/.test(da.det[0].t),
  '1 · daños: «Hay que reemplazar» y una fuga son graves, «Se puede reparar» leve, el rayón sin detalle queda sin clasificar');
const co = I('consultas');
ok(co.n === 33 && co.pct && P(co, 'Consultas nuevas') === 3 && P(co, 'Ya reservaron') === 1, '1 · consultas: 3 nuevas ayer, 1 ya reservó (33 %); la que empezó otro día no cuenta');

/* 2 */
const r0 = C.ropDiaCompleto_({ cancel: { error: 'timeout' } }, DIA, AHORA);
ok(r0.ind.every(x => x.n === null && x.sin), '2 · sin ninguna fuente, los nueve dicen «sin dato todavía» (n null), ningún cero');
const r1 = C.ropDiaCompleto_(Object.assign({}, F, { forms: null, danios: null, sched: null }), DIA, AHORA);
ok(r1.ind.find(x => x.id === 'equipo_limpieza').n === null && r1.ind.find(x => x.id === 'danios').n === null && /Epi no contestó/.test(r1.ind.find(x => x.id === 'danios').sin) &&
  r1.ind.find(x => x.id === 'limpieza_huesped').partes.find(p => /^Llegaron/.test(p.k)).n === null, '2 · Epi caído: equipo y daños «sin dato todavía (Epi no contestó)»; las llegadas tarde, sin dato');

/* 3 */
ok(C.ropAnalisisLimpio_('Ayer hubo 2 cancelaciones y 1 huésped sigue sin respuesta.', rep) !== '', '3 · un análisis con números del reporte se queda');
ok(C.ropAnalisisLimpio_('Ayer hubo 7 cancelaciones.', rep) === '' && C.ropAnalisisLimpio_('El 35 % de las consultas reservó.', rep) === '', '3 · un análisis con un número que no está en el reporte se descarta');
ia.texto = '**Ayer** hubo 2 cancelaciones.'; const an = C.ropAnalisis_(rep);
ok(an === 'Ayer hubo 2 cancelaciones.' && !/Carla|Dani|Inventada|basura|cabellos/.test(ia.recibido) && /Torre Ejemplo 101/.test(ia.recibido) && /restricciones/.test(ia.sys),
  '3 · la IA recibe números y propiedades (sin nombres ni lo que escribió el huésped), el prompt va en JSON y el texto sale sin markdown');

/* 4 */
const dia2 = C.ropDiaCompleto_(F, '2026-11-02', AHORA), d = JSON.parse(JSON.stringify(rep));
const nov = [Object.assign({}, d, { periodo: '2026-11-01' }), Object.assign({}, d, { periodo: '2026-11-02' }), JSON.parse(JSON.stringify(r0))];
nov[2].periodo = '2026-11-03';
const oct = [Object.assign({}, d, { periodo: '2026-10-05' })];
const mes = C.ropMesDe_('2026-11', nov, oct, { id: 'consultas', titulo: 'Consultas convertidas en reserva', n: 40, pct: true, partes: [], det: [] }, { n: 30 });
const M = id => mes.ind.find(x => x.id === id);
ok(mes.dias === 3 && mes.diasMes === 30 && M('cancelaciones').n === 4 && M('cancelaciones').conDato === 2 && M('cancelaciones').sinDato === 1 && M('cancelaciones').antes === 2,
  '4 · el mes suma los días con dato (2 de 3), cuenta los días y compara con el anterior');
ok(M('consultas').n === 40 && M('consultas').antes === 30 && (M('promesas').partes.find(p => p.k === 'Cumplidas a tiempo') || {}).n === 2 && /% a tiempo en el mes/.test(M('equipo_limpieza').nota) &&
  mes.top.length && mes.top[0].p, '4 · consultas se recalcula para el mes; las partes se suman; % a tiempo del mes; dónde se repitió');
const mesSin = C.ropMesDe_('2026-11', [JSON.parse(JSON.stringify(r0))], [], null, null);
ok(mesSin.ind.every(x => x.n == null) && mesSin.ind.every(x => x.antes === undefined), '4 · un mes sin datos dice sin dato y sin mes anterior no compara');

/* 5 */
const html = C.ropHtml_(rep, 'Ayer hubo 2 cancelaciones <b>.');
ok((html.match(/<section class="ind/g) || []).length === 9 && /<details><summary>Ver detalle/.test(html) && !/<script/i.test(html) && /&lt;b&gt;/.test(html) && /data-ind="danios"/.test(html),
  '5 · la página: nueve tarjetas, detalle plegable, sin scripts, todo escapado');
ok(/Sin dato todavía/.test(C.ropHtml_(r0, '')) && /El análisis corto no salió/.test(C.ropHtml_(r0, '')), '5 · sin dato y sin análisis se dice en la página');
ok(/Operación del domingo 6 de diciembre de 2026/.test(html) && /Operación de noviembre de 2026/.test(C.ropHtml_(mes, '')) && /antes 30 %/.test(C.ropHtml_(mes, '')), '5 · títulos del día y del mes; el mes muestra el anterior');
if (process.env.ROP_HTML) { fs.writeFileSync(process.env.ROP_HTML, C.ropHtml_(rep, 'Ayer fue un día movido. Hubo 2 cancelaciones y 1 huésped sigue sin respuesta desde la noche. De 6 promesas, 2 vencieron sin cumplirse, una de ellas de acceso, y hubo 2 problemas para entrar. Se encontraron 2 daños graves en Casa Demo 2. Lo más importante hoy: contestar al huésped que espera y revisar las promesas vencidas.')); console.log('  (página de ejemplo en ' + process.env.ROP_HTML + ')'); }

/* 6 */
const h7 = Date.parse('2026-12-07T07:10:00-06:00');
ok(C.ropToca_('2026-12-07', 7, {}, h7) && !C.ropToca_('2026-12-07', 6, {}, h7) && !C.ropToca_('2026-12-07', 8, { dia: '2026-12-07' }, h7 + 3600e3) && !C.ropToca_('2026-12-07', 7, { prog: h7 - 60000 }, h7) &&
  C.ropToca_('2026-12-07', 8, { dia: '2026-12-06', prog: h7 - 3600e3 }, h7 + 3600e3) && !C.ropToca_('2026-12-07', 23, {}, h7),
  '6 · a las 7 se programa una vez; antes no; hecho hoy no se repite; si falló, la hora siguiente lo vuelve a programar; de noche no');
ok(C.ropDiaDe_(h7) === '2026-12-07' && C.ropMasDias_('2026-12-01', -1) === '2026-11-30' && C.ropTs_('2026-12-06 22:10') === Date.parse('2026-12-06T22:10:00-06:00') && C.ropTs_(new Date(5e12)) === 5e12,
  '6 · fechas en Guatemala (también la hora de ALMA_LOG)');

/* 7 · Reportes */
const filas = [], paginas = {};
const rctx = { console, JSON, Object, Array, String, Number, Date, Math, RegExp, encodeURIComponent, isNaN,
  CFG: { TZ: 'America/Guatemala', HUB_URL: 'https://hub.example' },
  Utilities: { getUuid: () => 'u', formatDate: d => new Date(d.getTime() - 6 * 3600e3).toISOString().slice(0, 10) }, progFecha_: t => new Date(t.replace(' ', 'T') + ':00-06:00'),
  hojaCrear_: () => ({}), agFilas_: () => filas.map((f, i) => Object.assign({ fila: i + 2 }, f)),
  agGuardar_: (sh, cab, o) => { const c = {}; cab.forEach(k => { c[k] = o[k] != null ? String(o[k]) : ''; }); if (o.fila) filas[o.fila - 2] = c; else { filas.push(c); o.fila = filas.length + 1; } return o; },
  pagFila_: id => paginas[id] ? Object.assign({ id }, paginas[id]) : null, pagPoner_: (f, c) => Object.assign(paginas[f.id], c) };
vm.createContext(rctx); vm.runInContext(REP, rctx, { filename: 'reportes.js' });
let L0 = rctx.repListaDe_([], []);
ok(!L0.some(x => /^operacion/.test(x.id)), '7 · antes de su primera entrega, Operación no sale en Reportes');
paginas.pgA = { vence: 'x' }; paginas.pgB = { vence: 'x' }; paginas.pgC = { vence: 'x' };
rctx.repEntregar_({ id: 'operacion-dia', titulo: 'Operación de ayer', proyecto: 'Spacio AM', tema: 'Operación', origen: 'sistema', nombre: 'Domingo 6 de diciembre de 2026', periodo: '2026-12-06' }, 'pgB');
rctx.repEntregar_({ id: 'operacion-dia', nombre: 'Sábado 5 de diciembre de 2026', periodo: '2026-12-05' }, 'pgA');   // uno viejo armado después
rctx.repEntregar_({ id: 'operacion-dia', nombre: 'Domingo 6 de diciembre de 2026', periodo: '2026-12-06' }, 'pgC');
const L1 = rctx.repListaDe_(rctx.repFilas_(), []), op = L1.filter(x => x.id === 'operacion-dia');
ok(op.length === 1 && op[0].proyecto === 'Spacio AM' && op[0].tema === 'Operación' && op[0].tipo === 'recurrente' && op[0].entregas.length === 2 && /pgC/.test(op[0].abrir) && op[0].entregas[1].nombre === 'Sábado 5 de diciembre de 2026' && !op[0].fijo && !op[0].puede,
  '7 · Spacio AM › Operación: una sola fila, recurrente, la entrega del mismo día se reemplaza, el día más nuevo primero, con su nombre; marca «nuevo» y sin botón de recurrente');
ok(paginas.pgC.vence === rctx.REP_NUNCA_ && rctx.repRecurrente_('operacion-dia', 'semanal').ok === false && !rctx.repRecurrentesSiToca_(Date.parse('2027-01-01T00:00:00Z')),
  '7 · su página no vence, no se vuelve recurrente y la cola de Alma no lo toma (lo arma el código)');

/* 8 · Cableado */
const apr = (COD.match(/function aprender\(\) \{[\s\S]*?\n\}/) || [''])[0];
ok(/ropSiToca_\(\)/.test(apr) && /case 'reporte_operacion': return json_\(ropRobot_\(body\)\)/.test(COD) && /ropAnalisis_: 'Reporte de la operación · análisis'/.test(COD),
  '8 · aprender lo programa, el robot reporte_operacion lo arma ya y el Gasto de Alma cuenta su análisis');
ok(/function reporteOperacion\(\)/.test(leer('apps-script/reportespuerta.js')) && /newTrigger\('reporteOperacion'\)/.test(leer('apps-script/reportespuerta.js')) && /function ropCorrida_\(\)/.test(ROP) && !/\b(notificar_|enviar[A-Z]\w*_|pushApp\w*_|waEnviar\w*_|hospEnviar\w*_|correo_|pendCrear_|sendEmail|send-reservation-message)\s*\(/.test(ROP),
  '8 · corre en su propio disparador y no le escribe a nadie (sin mensajes, avisos ni tarjetas)');
ok(/claude_\(/.test(ROP) && (ROP.match(/claude_\(/g) || []).length === 1, '8 · una sola llamada a la IA por reporte');

/* 9 · La semana */
const dsem = p => Object.assign(JSON.parse(JSON.stringify(rep)), { periodo: p });
const sem = C.ropSemanaDe_('2026-12-01', '2026-12-07', [dsem('2026-12-01'), dsem('2026-12-03'), dsem('2026-12-05')], [dsem('2026-11-28')],
  { id: 'consultas', titulo: 'Consultas convertidas en reserva', n: 40, pct: true, partes: [], det: [] }, { n: 30 });
const S = id => sem.ind.find(x => x.id === id);
ok(sem.tipo === 'semana' && sem.dias === 3 && sem.diasPeriodo === 7 && sem.faltan.length === 4 && sem.faltan[0] === '2026-12-02' &&
  S('cancelaciones').n === 6 && S('cancelaciones').antes === 2 && S('consultas').antes === 30 && /% a tiempo en la semana/.test(S('equipo_limpieza').nota),
  '9 · la semana suma 3 días de 7, lista los 4 que faltan y compara con el período anterior');
const numsSem = C.ropNumeros_(sem), soloNums = f => (f.match(/\d+/g) || []).every(n => numsSem[String(Number(n))] || /^\d{4}$/.test(n) || Number(n) === sem.dias);
ok(sem.bien.length + sem.mal.length > 0 && sem.bien.concat(sem.mal).every(soloNums) && !sem.bien.concat(sem.mal).some(f => /^Cancelaciones/.test(f)),
  '9 · bien y mal con cifras que están en el reporte; cancelaciones nunca en bien ni mal');
ok(sem.mal.some(f => /^Promesas/.test(f)) && sem.bien.some(f => /^Consultas/.test(f) && /antes 30/.test(f)) && sem.fallas.length <= 13 &&
  sem.fallas.some(f => /Sin reporte guardado: 2026-12-02/.test(f)) && sem.fallas.some(f => /Grave/.test(f)),
  '9 · lo que salió mal (promesas vencidas), lo que salió bien (más consultas que antes) y las fallas con los días sin reporte');
ok(JSON.stringify(sem.top) === JSON.stringify(C.ropTop_(sem.ind)) && JSON.stringify(mes.top) === JSON.stringify(C.ropTop_(mes.ind)), '9 · dónde se repitió: la misma función para la semana y el mes');
const htmlSem = C.ropHtml_(sem, '');
ok(/Operación del 1 al 7 de diciembre/.test(htmlSem) && /Lo que salió bien/.test(htmlSem) && /Lo que salió mal/.test(htmlSem) && /Fallas a revisar/.test(htmlSem) && !/<script/i.test(htmlSem) &&
  /3 de 7 días con reporte/.test(htmlSem) && !/El análisis corto no salió/.test(htmlSem) &&
  C.ropTitulo_({ tipo: 'semana', desde: '2026-11-28', hasta: '2026-12-04' }) === 'Operación del 28 de noviembre al 4 de diciembre',
  '9 · la página de la semana: título del rango, bien · mal · fallas, sin scripts ni análisis de IA');
const AG = leer('apps-script/agente.js'), DC = leer('apps-script/datosclaudio.js');
ok(/T\('reporte_operacion'/.test(AG) && /case 'reporte_operacion': \{ if \(!esAdminPrincipal_\(adm\)\)[^\n]*ropArmarSemana_/.test(AG) && /ropArmarSemana_\(d\.operacion/.test(DC) &&
  /b\.desde \|\| b\.hasta \|\| b\.semana\) return ropArmarSemana_/.test(ROP) && !/claude_\(/.test((ROP.match(/function ropArmarSemana_[\s\S]*?\n\}/) || [''])[0]),
  '9 · cableado: Alma (solo Juan), los datos de Claudio y el robot piden la semana; sin IA');
if (process.env.ROP_HTML_SEM) fs.writeFileSync(process.env.ROP_HTML_SEM, htmlSem);

process.exit(fallo);

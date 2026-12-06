/* Prueba de la función de verdad «¿se envió?» (apps-script/envioverdad.js; Juan, 5-dic-2026: «Alma me dijo 2 veces después
   del envío que el mensaje no se había enviado»). Con dobles, sin Google ni internet. Nombres, unidades y textos de ejemplo.
   El caso: un aviso salió a la huésped por la plataforma (envío de fondo, 17:52 UTC); la app abrió una llamada para contarlo
   («Listo: le llegó a … »); al colgar, la auditoría miró solo esa llamada, no vio ninguna herramienta antes de la frase y
   abrió un Pendiente que decía que no había salido.
   Revisa:
   1. la auditoría al colgar (prometerAuditarLlamada_) consulta la verdad: con el envío en el registro de envíos o en la
      plataforma (huésped y unidad), no hay Pendiente;
   2. la siguiente reserva de la misma unidad (otro huésped) o un envío fallido no cuentan como «salió»;
   3. sin nada que lo pruebe, el aviso dice «no encuentro ese envío», nunca «no salió» ni «no le llegó»;
   4. «¿se envió?» en el chat, la app, la calle, la voz local y la llamada se contesta con la misma función (vivoEstado_ →
      envioVerdad_): «Sí, le salió …» con su fuente; sin hecho, null (nunca «no salió»);
   5. cableado: vozPostCall_ audita, vozSecretaria_ contesta el estado antes del modelo, y la lectura de los envíos del
      registro vive en un solo lugar (envioverdad.js).
   node .github/envio-verdad.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const sacar = (src, nombre) => { const m = new RegExp('\\nfunction ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + nombre); return m[0]; };

const JUAN = { email: 'juan@prueba.test', nombre: 'Juan Prueba', principal: true };
const AHORA = Date.parse('2026-12-05T17:54:35Z');
const UNIDAD = 'Ciudad - centro - 12B';
const ENVIO = { ts: '2026-12-05T17:52:36Z', de: 'alma', canal: 'llamada', texto: 'Listo, le llegó a Ana Prueba · Ciudad 12B.',
  acciones: [{ tipo: 'mensaje', resumen: 'Mensaje al huésped (plataforma) · Ana Prueba Gómez, ' + UNIDAD + ' · Hola Ana, el técnico regresa en un rato', error: '' }] };
const HILO = { conv_id: 'c0ffee00-0000-4000-8000-000000000064', codigo: 'HMPRUEBA64', huesped: 'Ana Prueba Gómez', propiedad: UNIDAD,
  ultimo_de: 'host', ultimo_ts: '2026-12-05T17:52:27Z', ultimo_host_ts: '2026-12-05T17:52:27Z' };
const SIGUIENTE = { conv_id: 'c0ffee00-0000-4000-8000-000000000065', codigo: 'HMPRUEBA65', huesped: 'Luis Siguiente', propiedad: UNIDAD,
  ultimo_de: 'host', ultimo_ts: '2026-12-05T17:40:00Z', ultimo_host_ts: '2026-12-05T17:40:00Z' };
/* La llamada que abrió la app para contar el resultado: la frase sin ninguna herramienta antes. */
const LLAMADA = [{ role: 'agent', message: 'Listo: le llegó a Ana Prueba · Ciudad 12B.', time_in_call_secs: 0 },
  { role: 'user', message: 'Sí, ¿y a qué hora es la reunión?', time_in_call_secs: 9 }];

function caja(o) {
  o = o || {};
  const D = class extends Date { constructor(...a) { if (!a.length) super(AHORA); else super(...a); } static now() { return AHORA; } };
  const pend = [];
  const ctx = { console: { log() {}, warn() {}, error(e) { if (o.verErrores) console.log('  (error) ' + e); } }, JSON, Math, String, Number, Object, Array, RegExp, isNaN, Boolean, Date: D,
    AGENTE_TEXTO_: '', AGENTE_CANAL_: 'hub', VOZ_ENVIO_PREFIJO_: 'Envíaselo (Juan ya lo confirmó en la llamada): ', CONSULTA_APROBADA_: false,
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) },
    opFilas_: () => o.filas || [], hubInbox_: () => o.inbox || [], spEnCurso_: () => o.curso || [], microAbiertos_: () => [],
    reservaBorradorPendiente_: () => o.reserva || null, consultaPendiente_: () => null, equipoBorradorPendiente_: () => null,
    fluidaPedido_: t => String(t || '').replace(/\n?\(Nota de la app:[\s\S]*$/, '').trim(), spNombreCorto_: n => String(n || '').toLowerCase(),
    CONTENCION_BANCO_: { ES: ['Recibido. Ya lo estamos revisando y una persona del equipo te escribe aquí en breve.'] },
    pendAvisar_: (adm, t, x) => { pend.push({ t, x }); return true; } };
  vm.createContext(ctx);
  ['enviodirecto.js', 'envioconfirma.js', 'envioverdad.js', 'turnovivo.js', 'prometer.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
  return { X: ctx, pend };
}

/* ── 1 · La auditoría al colgar consulta la verdad ── */
{ const { X, pend } = caja({ filas: [ENVIO] });
  ok(!X.prometerAuditarLlamada_(JUAN, LLAMADA, 'conv_prueba') && !pend.length, '1 · el envío está en el registro de envíos: la llamada que lo cuenta no abre ningún Pendiente');
}
{ const { X, pend } = caja({ inbox: [HILO] });
  ok(!X.prometerAuditarLlamada_(JUAN, LLAMADA, 'conv_prueba') && !pend.length, '1 · solo está en la plataforma (el hilo de la reserva de esa huésped y esa unidad): tampoco');
}

/* ── 2 · Lo que no cuenta como «salió» ── */
{ const ACUSE = Object.assign({}, HILO, { ultimo_texto: 'Recibido. Ya lo estamos revisando y una persona del equipo te escribe aquí en breve.' });
  const { X, pend } = caja({ inbox: [ACUSE] });
  ok(X.prometerAuditarLlamada_(JUAN, LLAMADA, 'conv_prueba') && pend.length === 1, '2 · el último mensaje del anfitrión es el acuse «Recibido…» de Alma: no cuenta como el envío, se abre el Pendiente');
}
{ const OTRO = Object.assign({}, HILO, { ultimo_texto: 'Hola Ana, el técnico regresa en un rato.' });
  const { X, pend } = caja({ inbox: [OTRO] });
  ok(!X.prometerAuditarLlamada_(JUAN, LLAMADA, 'conv_prueba') && !pend.length, '2 · un mensaje de verdad del anfitrión sí cuenta');
}
{ const { X, pend } = caja({ inbox: [SIGUIENTE] });
  ok(X.prometerAuditarLlamada_(JUAN, LLAMADA, 'conv_prueba') && pend.length === 1, '2 · la siguiente reserva de la misma unidad (otro huésped) no prueba nada: hay Pendiente');
}
{ const fallido = Object.assign({}, ENVIO, { acciones: [Object.assign({}, ENVIO.acciones[0], { error: 'la plataforma no respondió' })] });
  const { X, pend } = caja({ filas: [fallido] });
  ok(X.prometerAuditarLlamada_(JUAN, LLAMADA, 'conv_prueba') && pend.length === 1, '2 · un envío con error no cuenta: hay Pendiente');
}
{ const viejo = Object.assign({}, ENVIO, { ts: '2026-12-05T09:00:00Z' });
  const { X, pend } = caja({ filas: [viejo] });
  ok(X.prometerAuditarLlamada_(JUAN, LLAMADA, 'conv_prueba') && pend.length === 1, '2 · un envío de hace más de 3 h a la misma persona no respalda la frase de ahora');
}

/* ── 3 · Sin pruebas: «no lo encuentro», nunca «no salió» ── */
{ const { X, pend } = caja();
  X.prometerAuditarLlamada_(JUAN, LLAMADA, 'conv_prueba');
  const t = pend.length ? pend[0].t : '';
  ok(/no encuentro ese envío en el registro de envíos ni en la plataforma/.test(t) && !/no sali[oó]|no le haya llegado|sin que hubiera salido|no se envi[oó]/i.test(t + ' ' + pend[0].x.fallo),
    '3 · sin nada que lo pruebe, el aviso dice «no encuentro ese envío» (nunca «no salió»): «' + t.slice(0, 90) + '…»');
}

/* ── 4 · «¿Se envió?» en cualquier canal: la misma función ── */
{ const { X } = caja({ filas: [ENVIO] });
  const v = X.vivoEstado_(JUAN, '¿Se envió el mensaje a Ana Prueba del 12B?');
  ok(v && /^Sí, le salió a Ana/.test(v.hablar) && v.por === 'envío hecho', '4 · con el envío en el registro: «' + (v && v.hablar) + '»');
}
{ const { X } = caja({ inbox: [HILO] });
  const v = X.vivoEstado_(JUAN, '¿Se envió el mensaje a Ana Prueba del 12B?');
  ok(v && /por la plataforma/.test(v.hablar), '4 · solo en la plataforma: «' + (v && v.hablar) + '»');
}
{ const { X } = caja({ inbox: [SIGUIENTE] });
  ok(X.vivoEstado_(JUAN, '¿Se envió el mensaje a Ana Prueba del 12B?') === null, '4 · sin un hecho (solo la reserva siguiente de la unidad): null, sigue el camino de siempre y nunca dice «no salió»');
}
{ const { X } = caja({ filas: [ENVIO] });
  const v = X.envioVerdad_(JUAN, 'Listo: le llegó a Ana Prueba · Ciudad 12B.', { min: 2 });
  ok(v.estado === 'salio' && v.envio.fuente === 'registro' && X.envioVerdad_(JUAN, 'Listo: le llegó a Luis Siguiente · Ciudad 12B.', { min: 2 }).estado === 'sin_registro',
    '4 · envioVerdad_: «salio» con su fuente para esa persona; para otra persona de la misma unidad, «sin_registro»');
}

/* ── 5 · Cableado ── */
const VOZ = leer('voz.js'), sec = sacar(VOZ, 'vozSecretaria_');
ok(/prometerAuditarLlamada_\(admC, d\.transcript, convEL\)/.test(sacar(VOZ, 'vozPostCall_')), '5 · vozPostCall_ audita la llamada al colgar');
ok(/envioVerdad_\(adm, x\.dicho/.test(sacar(leer('prometer.js'), 'prometerAuditarLlamada_')), '5 · la auditoría pregunta a envioVerdad_ antes de abrir un Pendiente');
ok(/envioVerdad_\(adm, pal/.test(sacar(leer('turnovivo.js'), 'vivoEstado_')), '5 · vivoEstado_ (chat, app, calle, voz local) contesta con envioVerdad_');
ok(sec.indexOf('vivoEstado_(adm, pedido)') > 0 && sec.indexOf('vivoEstado_(adm, pedido)') < sec.indexOf('opAgente_('), '5 · en la llamada, vozSecretaria_ contesta el estado con la misma función antes del modelo');
ok(/^function vivoEnvios_\(filas\) \{ return envioVerdadEnvios_\(/m.test(leer('turnovivo.js')), '5 · los envíos del registro se leen en un solo lugar (envioVerdadEnvios_)');

process.exit(fallo);

/* Prueba de la guardia de envíos (apps-script/envioconfirma.js, 25-nov-2026): un envío a terceros sale solo con el sí de
   ESTE turno o con la orden de enviar; una pregunta («¿Qué pasó con …? Cuéntame qué se hizo…») nunca confirma.
   Caso real: 25-nov 12:41 UTC, el texto del botón del tema mandó un borrador a una huésped sin el sí de Juan.
   1. Qué es un sí, qué es una orden y qué es una pregunta (puro, sobre el texto).
   2. Dónde manda (canales con las palabras de Juan) y lo que se salta (llamada de ElevenLabs, aprobado en Pendientes).
   3. agente.js la usa en enviar_a_huesped, escribir_a_equipo, responder_correo, encargar_conversacion y enviar_correo, y
      opProcesar_ le pasa las palabras de Juan sin las notas (ENVIO_TURNO_).
   node .github/envio-confirma.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

function caja() {
  const ctx = { console, JSON, String, Number, Object, Array, RegExp, Date, Math,
    AGENTE_TEXTO_: '', AGENTE_CANAL_: 'app', AGENTE_APP_: false, AGENTE_PERMITIDAS_: null, PARA_ALMA_CANAL_: 'instruccion', CONSULTA_APROBADA_: false,
    VOZ_ENVIO_PREFIJO_: 'Envíaselo (Juan ya lo confirmó en la llamada): ',
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) } };
  vm.createContext(ctx);
  vm.runInContext(leer('enviodirecto.js'), ctx, { filename: 'enviodirecto.js' });
  vm.runInContext(leer('envioconfirma.js'), ctx, { filename: 'envioconfirma.js' });
  return ctx;
}

/* ── 1. El texto ── */
{
  const c = caja();
  ['¿Qué pasó con «Mensaje a Rosa Prueba pendiente de envío»? Cuéntame qué se hizo y en qué estado quedó.',
    '¿Cómo va «Salida anticipada»? Cuéntame qué pasó, qué has hecho y en qué estado está.',
    'Alma, le escribiste al huésped de Brunelo', '¿Le mandaste el mensaje a Rosa?', 'Cuéntame en qué quedó lo de Rosa',
    'ya salió el mensaje', '¿Sí?', '¿Lo envío?', 'Me dicen que ellos se retiraron hoy a las dos de la mañana', 'gracias',
    'Sí, pero cámbiale el saludo', 'Sí. Pero cámbiale el saludo', 'No, todavía no', 'Espera, mejor no', 'Hazme un borrador para Gabriel', ''
  ].forEach(t => ok(!c.envioTurnoConfirma_(t).ok, 'no confirma: «' + t + '»'));
  ['Sí', 'sí, mándalo', 'Si envialo', 'Mándalo', 'Envíalo así', 'Dale', 'Adelante', 'Enviar', 'Sí, hazlo', 'ok mándaselo', 'Perfecto, envíalo tal cual',
    'Respóndele que sí, que puede llegar a las 3', 'Escríbele a Rosa que devuelva la tarjeta de acceso', 'Dile a Flor que ya está el pago',
    'Necesito que le escribas al huésped de Brunelo que deje la tarjeta en recepción',
    'Envíaselo (Juan ya lo confirmó en la llamada): a Rosa el borrador', '¿Qué pasó con el mensaje? Mándalo ya', '¿Cómo va? Escríbele a Axel que pase mañana'
  ].forEach(t => ok(c.envioTurnoConfirma_(t).ok, 'confirma: «' + t + '»'));
  ok(c.envioTurnoConfirma_('¿Qué pasó con «Mensaje a Rosa pendiente de envío»?').por.indexOf('pregunta') >= 0, 'el porqué dice que era una pregunta');
}
/* ── 2. Dónde manda ── */
{
  const juan = { email: 'juan@x.test', principal: true };
  const c = caja(); c.AGENTE_TEXTO_ = '¿Qué pasó con «Mensaje a Rosa pendiente de envío»? Cuéntame qué se hizo y en qué estado quedó.';
  ['app', 'hub', 'calle', 'whatsapp'].forEach(k => { c.AGENTE_CANAL_ = k; ok(!!c.envioFreno_(juan), 'canal ' + k + ': una pregunta frena el envío'); });
  c.AGENTE_CANAL_ = 'segundo_plano'; c.AGENTE_APP_ = true; ok(!!c.envioFreno_(juan), 'lo que la app dejó en segundo plano: también frena');
  c.AGENTE_APP_ = false; ok(!c.envioFreno_(juan), 'segundo plano de la llamada de ElevenLabs: su propia herramienta (enviar_confirmado)');
  c.AGENTE_CANAL_ = 'llamada'; ok(!c.envioFreno_(juan), 'llamada de ElevenLabs: su propia herramienta');
  c.AGENTE_CANAL_ = 'app'; c.CONSULTA_APROBADA_ = true; ok(!c.envioFreno_(juan), 'aprobada en Pendientes: es su sí'); c.CONSULTA_APROBADA_ = false;
  /* Las notas del Hub y de la app no cuentan: solo las palabras de Juan (ENVIO_TURNO_). */
  c.AGENTE_TEXTO_ = 'Juan responde desde Pendientes a esta tarjetaa: «Dile a Rosa que…»\n\n¿Qué pasó con eso?';
  c.ENVIO_TURNO_ = '¿Qué pasó con eso?'; ok(!!c.envioFreno_(juan), 'una nota con «dile a» no vuelve orden una pregunta');
  c.ENVIO_TURNO_ = 'Sí, mándalo\n(Nota de la app: Modo conferencia: … Lo último que se dijo: Juan: ¿qué pasó?)'; ok(!c.envioFreno_(juan), 'la nota de la app no vuelve pregunta un sí');
  c.ENVIO_TURNO_ = '¿Qué pasó con lo de Rosa?\n(Nota de la app: Lo último que se dijo: Juan: escríbele a Rosa)'; ok(!!c.envioFreno_(juan), 'la nota de la app no vuelve orden una pregunta');
  c.ENVIO_TURNO_ = '';
  c.AGENTE_CANAL_ = 'app'; ok(!!c.envioFrenoPregunta_(), 'sin borrador (encargo, correo nuevo): una pregunta frena');
  c.AGENTE_TEXTO_ = 'Encárgale a Flor que confirme la limpieza'; ok(!c.envioFrenoPregunta_(), 'sin borrador: un pedido no se frena');
}
/* ── 3. Cableado ── */
{
  const ag = leer('agente.js'), cod = leer('Código.js');
  const tramo = (ini, fin) => { const i = ag.indexOf(ini), j = ag.indexOf(fin, i + 1); return i >= 0 && j > i ? ag.slice(i, j) : ''; };
  const hu = tramo("case 'enviar_a_huesped':", "case 'escribir_a_equipo':");
  ok(/var frenoH = envioFreno_\(adm\);/.test(hu) && hu.indexOf('envioFreno_') < hu.indexOf('reservaBorradorPendiente_(adm) : null'), 'huésped: la guardia corre antes de tomar el sí del borrador');
  ok(/if \(frenoH && inp\.borrador !== true\) inp\.borrador = true;/.test(hu) && hu.indexOf('inp.borrador = true;') < hu.indexOf('hubResponder_('), 'huésped: sin su sí, queda borrador antes de enviar');
  ok(/&& !frenoH;/.test(hu), 'huésped: sin su sí no hay envío directo');
  const eq = tramo("case 'escribir_a_equipo':", "case 'ruta_del_dia':");
  ok(/siE = !frenoEq && equipoBorradorEsSi_/.test(eq) && /if \(frenoEq && inp\.borrador !== true\) inp\.borrador = true;/.test(eq) && eq.indexOf('frenoEq && inp.borrador') < eq.indexOf('waEnviarAlguien_('), 'equipo: sin su sí, borrador');
  ok(/frenoC = envioFrenoPregunta_\(\)/.test(tramo("case 'encargar_conversacion':", "case 'cerrar_encargo':")), 'encargo: una pregunta no lo lanza');
  ok(/frenoR = envioFreno_\(adm\)/.test(tramo("case 'responder_correo':", "case 'enviar_correo':")), 'correo: sin su sí, borrador');
  ok(/frenoM = envioFrenoPregunta_\(\)/.test(tramo("case 'enviar_correo':", "case 'guardar_familia':")), 'correo nuevo: una pregunta no lo manda');
  ok(/ENVIO_TURNO_ = texto;[\s\S]{0,400}opAgente_\(adm, pedido[\s\S]{0,300}finally \{ ENVIO_TURNO_ = ''; \}/.test(cod), 'opProcesar_: la guardia ve las palabras de Juan, sin notas');
}
process.exit(fallo);

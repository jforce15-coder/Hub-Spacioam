/* Prueba de la guardia de envíos (apps-script/envioconfirma.js, 25-nov-2026): un envío a terceros sale solo con el sí de
   ESTE turno o con la orden de enviar; una pregunta («¿Qué pasó con …? Cuéntame qué se hizo…») nunca confirma.
   Caso real: 25-nov 12:41 UTC, el texto del botón del tema mandó un borrador a una huésped sin el sí de Juan.
   1. Qué es un sí, qué es una orden y qué es una pregunta (puro, sobre el texto).
   2. Dónde manda (canales con las palabras de Juan) y lo que se salta (llamada de ElevenLabs, aprobado en Pendientes).
   3. agente.js la usa en enviar_a_huesped, escribir_a_equipo, responder_correo, encargar_conversacion y enviar_correo, y
      opProcesar_ le pasa las palabras de Juan sin las notas (ENVIO_TURNO_).
   4. La llamada de ElevenLabs: lo último que dijo Juan sale de la transcripción (envioLlamadaTurno_), no de lo que pidió la
      voz; enviar_confirmado no encola nada sin su sí y la secretaria en vivo deja borrador. Sin transcripción, no sale.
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
  c.AGENTE_CANAL_ = 'llamada'; ok(!!c.envioFreno_(juan), 'llamada de ElevenLabs sin poder leer lo que dijo Juan: frena (falla cerrado)');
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
/* ── 4. La llamada de ElevenLabs ── */
{
  const c = caja();
  const U = m => ({ role: 'user', message: m }), A = m => ({ role: 'agent', message: m });
  const H = (n, pedido) => ({ role: 'agent', message: '', tool_calls: [{ tool_name: n, params_as_json: JSON.stringify({ pedido }) }] });
  const P = 'A la huésped Rosa Prueba (Brunelo): el borrador que le leí';
  const T = (tr, p, n) => c.envioLlamadaTurno_(tr, n || 'enviar_confirmado', p === undefined ? P : p);
  const juzga = (tr, p) => { const t = T(tr, p); return !!t.texto && c.envioTurnoConfirma_(t.texto).ok; };
  /* El caso del 25-nov, en la llamada: una pregunta de estado y la voz llama enviar_confirmado igual. */
  ok(!juzga([A('Este es el borrador para Rosa. ¿Lo envío?'), U('¿Qué pasó con el mensaje a Rosa? Cuéntame en qué quedó.'), H('enviar_confirmado', P)]), 'llamada: una pregunta de estado no confirma (25-nov)');
  const b = T([A('¿Lo envío?'), U('Envíalo así.'), A('Entendido, lo envío de inmediato. '), H('enviar_confirmado', P)]);
  ok(b.anclado && b.texto === 'Envíalo así.' && c.envioTurnoConfirma_(b.texto).ok, 'llamada: «Envíalo así.» justo antes de la herramienta sí confirma (caso real del 22-nov)');
  ok(T([U('Sí'), H('enviar_confirmado', P), A('Lo estoy enviando. ¿Algo más?'), U('¿Ya salió?')]).texto === 'Sí', 'llamada: manda lo que dijo antes de ESA herramienta, no lo que dijo después');
  ok(juzga([A('¿Lo envío?'), U('Sí, mándalo')]), 'llamada: si la herramienta todavía no aparece, lo último que dijo');
  const e = T([U('Escríbele a Rosa que devuelva la tarjeta'), A('Este es el borrador: «Hola Rosa…». ¿Lo envío?')]);
  ok(!e.texto && /pregunt/.test(e.por), 'llamada: la voz preguntó «¿Lo envío?» y Juan no ha contestado: no hay sí');
  ok(!juzga([U('Escríbele a Rosa que devuelva la tarjeta'), A('¿Lo envío así?'), H('enviar_confirmado', P)]), 'llamada: la voz preguntó y llamó la herramienta sin esperar: no hay sí');
  ok(!juzga([U('Sí'), H('enviar_confirmado', 'A Gabriel: llego tarde'), A('Lo estoy enviando. ¿Algo más?'), U('¿Qué pasó con lo de Rosa?')], P), 'llamada: el sí de otro envío no vale para este');
  ok(juzga([A('¿Lo envío?'), U('Sí'), U('mándalo')]), 'llamada: sus frases seguidas cuentan juntas');
  ok(!juzga([A('¿Lo envío?'), U('Sí, pero cámbiale el saludo'), H('enviar_confirmado', P)]), 'llamada: «sí, pero…» no confirma');
  ok(juzga([U('Mándale a Gabriel de Narama 633 que mañana llego tarde'), H('enviar_confirmado', 'A Gabriel de Narama 633: mañana llego tarde')], 'A Gabriel de Narama 633: mañana llego tarde'), 'llamada: la orden de enviar sí confirma');
  ok(!T([], P).texto && !T(null, P).texto, 'llamada: sin transcripción no hay palabras de Juan');
  ok(T([U('Sí'), { role: 'agent', message: '', tool_calls: [{ tool_name: 'enviar_confirmado', params_as_json: '{"pedido": "A la huésped Rosa Prueba (Brunelo): el borrador que le leí"}' }] }, U('No, espera')]).texto === 'Sí', 'llamada: reconoce el pedido aunque venga con escapes de JSON');

  /* Leer la llamada: solo una conversación de ElevenLabs con la llave; si algo falla, null (falla cerrado). */
  const d = caja(); let llamadas = 0, respuesta = { code: 200, body: JSON.stringify({ transcript: [U('Sí')] }) };
  d.uf_ = (url) => { llamadas++; ok(/^https:\/\/api\.elevenlabs\.io\/v1\/convai\/conversations\/conv_abc$/.test(url), 'lee la conversación (GET, solo lectura): ' + url); return { getResponseCode: () => respuesta.code, getContentText: () => respuesta.body }; };
  d.Utilities = { sleep() {} };
  ok(d.envioLlamadaLeer_('conv_abc') === null && llamadas === 0, 'sin ELEVENLABS_KEY no se lee: null');
  d.PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k === 'ELEVENLABS_KEY' ? 'k' : null) }) };
  ok(d.envioLlamadaLeer_('') === null && d.envioLlamadaLeer_('conv_local_abc') === null && d.envioLlamadaLeer_('cv1') === null && llamadas === 0, 'sin conversación de ElevenLabs (o Claudio local) no se lee');
  ok(Array.isArray(d.envioLlamadaLeer_('conv_abc')), 'con la llave, la transcripción');
  respuesta = { code: 404, body: '{}' }; ok(d.envioLlamadaLeer_('conv_abc') === null, 'si ElevenLabs no la da: null');
  const j0 = d.envioLlamadaJuzgar_('conv_abc', 'enviar_confirmado', P, true);
  ok(!j0.ok && /no pude leer/.test(j0.por), 'enviar_confirmado sin transcripción: no hay sí (falla cerrado)');
  /* Reintento: la primera lectura todavía no trae la herramienta; la segunda sí. */
  let n = 0; d.envioLlamadaLeer_ = () => (++n === 1 ? [A('¿Lo envío?'), U('¿Qué pasó?')] : [A('¿Lo envío?'), U('¿Qué pasó?'), A('Ok'), U('Sí, envíalo'), H('enviar_confirmado', P)]);
  const j1 = d.envioLlamadaJuzgar_('conv_abc', 'enviar_confirmado', P, true);
  ok(n === 2 && j1.ok && j1.anclado, 'si la herramienta aún no aparece, lee una vez más y juzga lo que Juan dijo antes de ella');

  d.envioLlamadaLeer_ = () => [A('¿Lo envío?'), U('Sí, envíalo'), H('enviar_confirmado', P)];
  const pr = d.envioLlamadaPrueba_({ conv: 'conv_abc', pedido: P });
  ok(pr.confirma && pr.anclado && pr.letras_de_juan === 11 && !('texto' in pr), 'robot envio_llamada_prueba: juzga una llamada real sin enviar ni devolver lo que dijo Juan');
  ok(/case 'envio_llamada_prueba': return json_\(envioLlamadaPrueba_\(body\)\)/.test(leer('Código.js')), 'el robot tiene envio_llamada_prueba');

  /* Secretaria en vivo (canal llamada): lo que dijo Juan antes de ESTA secretaria; se lee una vez por ejecución. */
  const s = caja(), juan = { email: 'juan@x.test', principal: true }; let leidas = 0, tr = [];
  s.envioLlamadaLeer_ = () => { leidas++; return tr; };
  s.AGENTE_CANAL_ = 'llamada'; s.AGENTE_TEXTO_ = 'Envía a Rosa el borrador'; s.AGENTE_PEDIDO_ = 'Envía a Rosa el borrador';
  s.LITERAL_LLAMADA_ = { conv: 'conv_abc', copia: '', hasta: 1 };
  tr = [A('¿Lo envío?'), U('¿Qué pasó con lo de Rosa?'), H('secretaria', 'Envía a Rosa el borrador')];
  ok(!!s.envioFreno_(juan) && !!s.envioFreno_(juan) && leidas === 1, 'secretaria en la llamada: una pregunta de Juan frena el envío (la voz escribió «Envía…»); se lee una vez');
  s.LITERAL_LLAMADA_ = { conv: 'conv_abc', copia: '', hasta: 2 }; tr = [A('¿Lo envío?'), U('Sí, envíalo'), H('secretaria', 'Envía a Rosa el borrador')];
  ok(!s.envioFreno_(juan), 'secretaria en la llamada: con su sí, sale');
  s.LITERAL_LLAMADA_ = { conv: 'conv_abc', copia: '', hasta: 3 }; tr = null;
  ok(!!s.envioFreno_(juan), 'secretaria en la llamada sin transcripción: frena (falla cerrado)');
  s.LITERAL_LLAMADA_ = { conv: 'conv_local_x', dictado: true, texto: 'Escríbele a Rosa que devuelva la tarjeta' };
  ok(!s.envioFreno_(juan), 'Claudio local: su dictado de este turno es lo que dijo Juan');
  s.LITERAL_LLAMADA_ = null; ok(!!s.envioFreno_(juan), 'canal llamada sin conversación: frena');
  s.ENVIO_TURNO_ = 'Sí, mándalo'; ok(!s.envioFreno_(juan), 'si ya están las palabras de Juan (ENVIO_TURNO_), mandan ellas'); s.ENVIO_TURNO_ = '';

  /* Cableado de enviar_confirmado (voz.js): mira el duplicado, juzga, y solo con el sí anota y encola. */
  const voz = leer('voz.js'), i0 = voz.indexOf('function vozEnviarConfirmado_('), f0 = voz.indexOf('\n}', i0), fn = voz.slice(i0, f0);
  const iDup = fn.indexOf('vozEnvioRepetido_(tel, pedido, true)'), iJuez = fn.indexOf("envioLlamadaJuzgar_(b.conv_id, 'enviar_confirmado', pedido, true)"),
    iFreno = fn.indexOf('if (!juez.ok) return vozEnvioSinSi_('), iAnota = fn.indexOf('vozEnvioRepetido_(tel, pedido);'), iCola = fn.indexOf('vozSecEncolar_(');
  ok(iDup > 0 && iDup < iJuez && iJuez < iFreno && iFreno < iAnota && iAnota < iCola, 'enviar_confirmado: duplicado (solo mirar) → juez → sin sí no encola → anota → encola');
  ok(/if \(soloMirar\) return null;/.test(voz), 'un envío frenado no queda anotado como enviado (el sí siguiente sí sale)');
  const sinSi = voz.slice(voz.indexOf('function vozEnvioSinSi_('), voz.indexOf('\n}', voz.indexOf('function vozEnvioSinSi_(')));
  ok(/ok: false/.test(sinSi) && /NO SE ENVIÓ: falta el sí de Juan/.test(sinSi) && /«¿Lo envío\?»/.test(sinSi) && /opGuardar_\(adm, 'alma', 'llamada', 'Borrador sin enviar/.test(sinSi), 'sin sí: «no se envió: falta el sí de Juan; pregúntale» y el borrador queda en su chat');
  const sec = voz.slice(voz.indexOf('function vozSecretaria_('), voz.indexOf("opAgente_(adm, pedido, 'llamada'"));
  ok(/literalLlamadaPoner_\(b\.conv_id/.test(sec) && /AGENTE_PEDIDO_ = pedido/.test(sec), 'secretaria en vivo: la guardia sabe qué conversación leer y qué pedido buscar');
}
process.exit(fallo);

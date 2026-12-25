/* Prueba de la guardia de envíos (apps-script/envioconfirma.js, 25-nov-2026): un envío a terceros sale solo con el sí de
   ESTE turno o con la orden de enviar; una pregunta («¿Qué pasó con …? Cuéntame qué se hizo…») nunca confirma.
   Caso real: 25-nov 12:41 UTC, el texto del botón del tema mandó un borrador a una huésped sin el sí de Juan.
   1. Qué es un sí, qué es una orden y qué es una pregunta (puro, sobre el texto).
   2. Dónde manda (canales con las palabras de Juan) y lo que se salta (llamada de ElevenLabs, aprobado en Pendientes).
   3. agente.js la usa en enviar_a_huesped, escribir_a_equipo, responder_correo, encargar_conversacion y enviar_correo, y
      opProcesar_ le pasa las palabras de Juan sin las notas (ENVIO_TURNO_).
   4. La llamada de ElevenLabs: lo último que dijo Juan sale de la transcripción (envioLlamadaTurno_), no de lo que pidió la
      voz; enviar_confirmado no encola nada sin su sí y la secretaria en vivo deja borrador. Sin transcripción, no sale.
   5. Lo que la voz deja en segundo plano (secretaria con modo segundo_plano, la que se cayó, el turno que no alcanzó el
      plazo): las palabras de Juan se guardan al encolar y, al ejecutar, mandan ellas (ENVIO_FONDO_); sin sí, borrador y
      «¿Lo envío?» en su chat y en su aviso. Un envío confirmado va solo; varios pedidos salen solo si todos traen su sí.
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
  vm.runInContext(leer('entregable.js'), ctx, { filename: 'entregable.js' });   // sin claude_: solo las reglas (el modelo, en la sección 6)
  return ctx;
}

/* ── 1. El texto ── */
{
  const c = caja();
  /* La muletilla antes del sí (5-dic 01:11 UTC: «Bueno, envíalo, envíalo, envíalo.» quedó como borrador). */
  ['Bueno, envíalo, envíalo, envíalo.', 'Bueno, mándalo', 'Pues sí, envíalo', 'Eh, sí', 'A ver, mándalo así', 'Okey, envíalo', 'Este, sí, mándalo', 'Entonces envíalo', 'Ya, mándalo'
  ].forEach(t => ok(c.envioTurnoConfirma_(t).ok, 'con muletilla, sí confirma: «' + t + '»'));
  ['Bueno, no', 'Bueno, espera', 'Pues no, todavía no', 'Bueno, ¿ya salió?', 'Bueno', 'Este mensaje no me gusta', 'Bueno, sí, pero cámbiale el saludo'
  ].forEach(t => ok(!c.envioTurnoConfirma_(t).ok, 'con muletilla, no confirma: «' + t + '»'));
  /* La orden al final del turno (6-dic, llamada: una sola frase sin puntos que termina en «mándalo tú» quedó como borrador). */
  ['Alma qué tal fíjate que estoy sorprendido porque te pedí que le mandaras un mensaje a Rosa Prueba del 9Z y no se ve enviado no quiero ni revisar el borrador ya te dije lo que tenemos que enviarle mándalo tú',
    'ya te dije lo que va en el texto envíaselo ya', 'el texto está bien mándalo por favor', 'ya lo hablamos todo envíalo ahora', 'Bueno ya está claro mándalo tú.'
  ].forEach(t => ok(c.envioTurnoConfirma_(t).ok, 'la orden al final del turno confirma: «' + t.slice(-40) + '»'));
  ['no lo mandes tú', '¿lo mando yo o mándalo tú?', 'mándalo tú pero espera', 'ya te dije lo que va en el texto mándalo tú pero espera', 'todavía no mándalo',
    'cuando llegue el técnico mándalo', 'ya está listo, en cuanto llegue el técnico mándalo', 'ya te dije lo que va en el texto mándalo tú. No, espera', 'no me enseñes nada mándalo tú', 'mándalo tú y luego me dices', 'el borrador que mandaste a Rosa'
  ].forEach(t => ok(!c.envioTurnoConfirma_(t).ok, 'la orden al final no confirma: «' + t + '»'));
  ok(c.envioTurnoConfirma_('Bueno, no, espera').por === 'Juan pide esperar o cambiar algo', '«Bueno, no, espera» es pedir esperar');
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
  /* Lo que viene de «Implementar» en Notas (Decisión 148) no es una orden de Juan en este momento: queda el borrador. */
  ['Implementa esta idea de mis notas (Casa):\nEscríbele al huésped del 1808 que ya está listo', 'Implementa estas ideas de mis notas:\n• Una lámpara\n• Mándalo', 'Implementa esta idea de mis notas:\nSí, envíalo ya\n\nAjuste: hoy'].forEach(t => {
    c.ENVIO_TURNO_ = t; ok(!!c.envioFreno_(juan) && !!c.envioFrenoPregunta_() && !c.envioDirecto_(juan) && c.envioPalabrasTurno_() === '', 'una nota nunca envía sola: «' + t.replace(/\n/g, ' ') + '»');
    c.ENVIO_TURNO_ = ''; c.envioFondoPoner_([t]); ok(!!c.envioFreno_(juan) && !!c.envioFrenoPregunta_(), '… tampoco en segundo plano'); c.envioFondoCerrar_({ respuesta: '' }); });
  const NT = 'Implementa esta idea de mis notas:\nEscríbele a Rosa que ya está listo, ya mismo', HERR = ['mensaje_personal', 'programar_mensaje', 'avisar_aterrizaje', 'cerrar_encargo', 'decidir_propuestas'];
  c.ENVIO_TURNO_ = NT; ok(HERR.every(h => (c.envioNotaFreno_(h, {}) || {}).falta_confirmar) && c.envioNotaFreno_('crear_evento', { confirmado: true }) && !c.envioNotaFreno_('crear_evento', {}) && !c.envioNotaFreno_('buscar_reservas', {}), 'desde una nota, ninguna herramienta que escribe a alguien corre sin preguntar; lo demás sí');
  c.CONSULTA_APROBADA_ = true; ok(!c.envioNotaFreno_('mensaje_personal', {}), 'aprobada en Pendientes, sí corre'); c.CONSULTA_APROBADA_ = false;
  c.ENVIO_ORDEN_ANTES_ = 'Respóndele al huésped del 1808'; ok(!!c.envioFreno_(juan) && !c.envioDirecto_(juan), 'la orden de hace un momento no tapa que es una nota'); c.ENVIO_ORDEN_ANTES_ = '';
  ok(c.envioOrdenAntes_([{ de: 'yo', ts: new Date().toISOString(), texto: 'Respóndele al huésped del 1808' }, { de: 'alma', ts: new Date().toISOString(), texto: '¿Qué le digo?' }], NT) === '', 'una nota no contesta «¿Qué le digo?»');
  const deAntes = c.AGENTE_TEXTO_; c.ENVIO_TURNO_ = ''; ['(Agenda de hoy: nada)\n\n' + NT, 'Ya está publicado el cambio. Hazlo ahora con tus herramientas: ' + NT].forEach(t => { c.AGENTE_TEXTO_ = t; ok(!!c.envioFreno_(juan) && !!c.envioNotaFreno_('mensaje_personal', {}), 'con algo delante (cola sin IA, entrega de un cambio) sigue siendo una nota'); }); c.AGENTE_TEXTO_ = deAntes;
  c.ENVIO_TURNO_ = 'Sí, mándalo'; ok(!c.envioFreno_(juan) && !c.envioNotaFreno_('mensaje_personal', {}), 'su sí de después sí vale');
  ok(/envioEsperaEnvolver_\(adm, nombre, inp, ctx\);\n\s*if \(typeof envioNotaFreno_/.test(require('fs').readFileSync(require('path').join(__dirname, '../apps-script/agente.js'), 'utf8')), 'agEjecutar_: el freno de las notas va antes que cualquier herramienta');
  /* Turno tardío (iaColaRetomar): agEjecutar_ de verdad; cada herramienta que no solo mira se frena o corre sin permiso de enviar. */
  {
    const AG = leer('agente.js'), i0 = AG.indexOf('function agEjecutar_('), cuerpo = AG.slice(i0, AG.indexOf('\n}\n', i0) + 2), sw = cuerpo.indexOf('  switch (nombre) {');
    const todas = [...cuerpo.slice(sw).matchAll(/^    ((?:case '[a-z_0-9]+': ?)+)/gm)].flatMap(m => [...m[1].matchAll(/'([a-z_0-9]+)'/g)].map(x => x[1]));
    const e = caja(), corrio = []; Object.assign(e, { CFG: { TZ: 'x' }, Utilities: { formatDate: () => '2026-12-23' }, ahora_: () => new Date(), CORRE: (n, inp) => { corrio.push(n); return { ok: true, confirmado: inp.confirmado, freno: e.envioFreno_(juan), pregunta: e.envioFrenoPregunta_(), directo: e.envioDirecto_(juan) }; } });
    vm.runInContext(cuerpo.slice(0, sw) + '  return CORRE(nombre, inp);\n}', e);
    const CON_BORRADOR = ['enviar_a_huesped', 'escribir_a_equipo', 'responder_correo', 'enviar_correo', 'encargar_conversacion'];
    const ACTUAN = ['mensaje_personal', 'programar_mensaje', 'cancelar_programado', 'cancelar_programados_reserva', 'avisar_aterrizaje', 'cerrar_encargo', 'grow_agendar_visita', 'grow_crear_proyecto', 'grow_mover_etapa', 'dar_acceso_mi_ayudante', 'decidir_propuestas', 'unir_cambio',
      'pago_enlace', 'codigo_acceso', 'crear_evento', 'mover_evento', 'cancelar_evento', 'preparar_uber', 'enviar_archivo', 'crear_tarea', 'cerrar_tarea', 'agendar_en_epi', 'cambiar_dato_propiedad', 'olvidar_memoria', 'pedir_a_agente', 'mejora_para_claude', 'los_4', 'safari', 'casa_comando', 'envio_en_espera', 'mis_tarjetas', 'guardar_familia', 'marcar_resuelta', 'bloquear_calendario', 'sumar_a_pedido'];
    ok(todas.length > 90 && CON_BORRADOR.concat(ACTUAN).every(h => todas.includes(h)), 'turno tardío: la prueba mira las ' + todas.length + ' herramientas de agEjecutar_');
    e.envioFondoPoner_([''], true);
    const frena = (n, inp) => { corrio.length = 0; const r = e.agEjecutar_(juan, n, inp || {}, { hechas: [] }); return !corrio.length && r.falta_confirmar === true && r.ok === false; };
    const corren = todas.filter(h => !frena(h)), lee = e.HERR_LEE_.concat(['ver_resenas', 'ficha_socio', 'ver_proyecto', 'grow_cuentas']);
    ok(ACTUAN.every(h => frena(h) && frena(h, { confirmado: true }) && frena(h, { aplicar: true })), 'turno tardío: lo que escribe, paga, da un acceso, une o borra no corre, tampoco con confirmado');
    ok(corren.every(h => lee.includes(h) || CON_BORRADOR.includes(h) || h === 'explicar_en_pagina'), 'turno tardío: solo corren las de mirar, las que dejan borrador y la página para Juan' + corren.filter(h => !lee.includes(h) && !CON_BORRADOR.includes(h) && h !== 'explicar_en_pagina').join(', '));
    ok(frena('herramienta_nueva') && frena('ver_resenas', { responder: true }) && frena('ficha_socio', { accion: 'borrar' }) && frena('grow_cuentas', { guardar: [{}] }), 'turno tardío: una herramienta nueva, o una de mirar que escribe según lo que se le pida, también se frena');
    ok(e.HERR_LEE_.every(h => todas.includes(h)), 'turno tardío: la lista de mirar no nombra herramientas que no existen');
    ok(CON_BORRADOR.every(h => { const r = e.agEjecutar_(juan, h, { confirmado: true }, { hechas: [] }); return r.freno && r.pregunta && !r.directo; }), 'turno tardío: las de borrador corren con su freno puesto: queda el borrador');
    e.CONSULTA_APROBADA_ = true; ok(frena('mensaje_personal') && !!e.envioFreno_(juan), 'turno tardío: ni con una aprobación a medias en el mismo turno'); e.CONSULTA_APROBADA_ = false;
    e.envioFondoCerrar_(null); ok(!e.ENVIO_TARDE_ && !frena('mensaje_personal'), 'la marca se apaga al cerrar, también si el turno se cayó');
    e.envioFondoPoner_([''], true); e.envioFondoPoner_(['Sí, mándalo']); ok(!e.ENVIO_TARDE_ && !e.envioFreno_(juan), 'el siguiente pedido no hereda la marca'); e.envioFondoCerrar_(null);
    ok(/finally \{[^\n]*if \(ENVIO_FONDO_ \|\| ENVIO_TARDE_\) envioFondoCerrar_\(r\); \}/.test(leer('ia.js')), 'iaColaRetomar la apaga siempre (finally)');
    ok(['envioEsperaAtajo_', 'cuatroChatAtajo_'].every(a => AG.includes("if (!deCola && !AGENTE_PERMITIDAS_ && typeof " + a)) && /if \(!deCola && !\(fotos && fotos\.length\)\) \{ try \{ memo =/.test(AG), 'un pedido de la cola no usa los atajos que hacen cosas sin pasar por agEjecutar_');
  }
  /* Pedido guardado sin internet (Decisión 175 (docs/decisiones/175-pedido-guardado-una-sola-vez.md)): no le manda nada a nadie, con agEjecutar_ de verdad. */
  {
    const AG = leer('agente.js'), i0 = AG.indexOf('function agEjecutar_('), cuerpo = AG.slice(i0, AG.indexOf('\n}\n', i0) + 2), sw = cuerpo.indexOf('  switch (nombre) {');
    const todas = [...cuerpo.slice(sw).matchAll(/^    ((?:case '[a-z_0-9]+': ?)+)/gm)].flatMap(m => [...m[1].matchAll(/'([a-z_0-9]+)'/g)].map(x => x[1]));
    const e = caja(), corrio = []; Object.assign(e, { CFG: { TZ: 'x' }, Utilities: { formatDate: () => '2026-12-23' }, ahora_: () => new Date(), CORRE: (n, inp) => { corrio.push(n); return { ok: true, freno: e.envioFreno_(juan), pregunta: e.envioFrenoPregunta_(), directo: e.envioDirecto_(juan) }; } });
    vm.runInContext(cuerpo.slice(0, sw) + '  return CORRE(nombre, inp);\n}', e);
    const BORR = ['enviar_a_huesped', 'escribir_a_equipo', 'responder_correo', 'enviar_correo', 'encargar_conversacion'], SUYAS = ['guardar_nota', 'temporizador', 'recordar_en_propiedad', 'calcular_distancia', 'crear_tarea', 'crear_evento', 'explicar_en_pagina'];
    const LEE = e.HERR_LEE_.concat(['ver_resenas', 'ficha_socio', 'ver_proyecto', 'grow_cuentas']);
    const frena = (n, inp) => { corrio.length = 0; const r = e.agEjecutar_(juan, n, inp || {}, { hechas: [] }); return !corrio.length && r.falta_confirmar === true && r.ok === false; };
    const revisa = donde => {
      const corren = todas.filter(h => !frena(h));
      ok(corren.length > 20 && corren.every(h => LEE.includes(h) || BORR.includes(h) || SUYAS.includes(h)), 'guardado (' + donde + '): solo corre lo que mira, lo que deja borrador y lo suyo ' + corren.filter(h => !LEE.includes(h) && !BORR.includes(h) && !SUYAS.includes(h)).join(', '));
      ok(['mensaje_personal', 'programar_mensaje', 'avisar_aterrizaje', 'enviar_archivo', 'preparar_uber', 'pago_enlace', 'codigo_acceso', 'decidir_propuestas', 'unir_cambio', 'herramienta_nueva'].every(h => frena(h) && frena(h, { confirmado: true })), 'guardado (' + donde + '): las otras formas de enviar, y una nueva, se frenan');
      ok(frena('crear_tarea', { texto: 'x', quien: 'Flor' }) && frena('crear_evento', { invitar: 'ana@ejemplo.com' }) && frena('crear_evento', { confirmado: true }) && !frena('crear_tarea', { texto: 'x' }) && !frena('guardar_nota', { texto: 'x' }), 'guardado (' + donde + '): su nota y su tarea sí; con otra persona o una invitación, no');
      ok(BORR.every(h => { const r = e.agEjecutar_(juan, h, { confirmado: true }, { hechas: [] }); return r.freno && r.pregunta && !r.directo; }), 'guardado (' + donde + '): huésped, equipo, correo y encargo corren con su freno: queda el borrador');
    };
    ['Sí, mándalo', 'Escríbele a Rosa que ya está listo', 'Dale'].forEach(t => { e.AGENTE_CANAL_ = 'calle'; e.ENVIO_TURNO_ = t; e.AGENTE_TEXTO_ = t; e.ENVIO_GUARDADO_ = true; revisa('en el turno, «' + t + '»');
      const viaja = e.envioPalabrasTurno_(); e.CONSULTA_APROBADA_ = true; ok(frena('mensaje_personal') && !!e.envioFreno_(juan), 'guardado: ni con una aprobación a medias'); e.CONSULTA_APROBADA_ = false;
      e.ENVIO_GUARDADO_ = false; ok(!e.envioFreno_(juan) && !frena('mensaje_personal'), 'sin la marca, «' + t + '» en vivo sí vale');
      ok(viaja.includes(t) && viaja.includes(e.ENVIO_GUARDADO_FRASE_), 'sus palabras viajan con la marca');
      e.AGENTE_CANAL_ = 'segundo_plano'; e.AGENTE_APP_ = true; e.AGENTE_TEXTO_ = t; e.ENVIO_TURNO_ = ''; e.envioFondoPoner_([viaja]); revisa('por detrás, otra ejecución, «' + t + '»');
      ok(/¿Lo envío\?/.test(e.envioFondoCerrar_({ respuesta: 'Listo.' }).respuesta), 'y al terminar pregunta «¿Lo envío?»'); ok(!e.envioGuardadoTurno_(), 'la marca no pasa al siguiente'); });
    e.ENVIO_GUARDADO_ = true; e.AGENTE_TEXTO_ = ''; ok(e.envioOrdenAntes_([{ de: 'yo', ts: new Date().toISOString(), texto: 'Respóndele al huésped del 1808' }, { de: 'alma', ts: new Date().toISOString(), texto: '¿Qué le digo?' }], 'que ya está listo') === '', 'guardado: no contesta «¿Qué le digo?»'); e.ENVIO_GUARDADO_ = false;
    ok(e.envioSinMarca_(e.ENVIO_GUARDADO_FRASE_ + ' (una nota.)\n\nAnota jabón') === 'Anota jabón', 'la marca y su nota no se le muestran');
    ok(/envioGuardadoTurno_\(\)\) pedido = ENVIO_GUARDADO_FRASE_/.test(leer('ia.js')) && /IA_COLA_ACTUAL_ \|\| typeof envioGuardadoTurno_/.test(AG), 'la cola sin IA conserva la marca, y el agente no usa los atajos que actúan solos');
  }
  c.ENVIO_TURNO_ = 'Escríbele a Rosa que ya está listo'; ok(!c.envioFreno_(juan), 'la orden escrita en el chat sigue siendo su sí');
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
  ok(/frenoR = envioFreno_\(adm(?:, true)?\)/.test(tramo("case 'responder_correo':", "case 'enviar_correo':")), 'correo: sin su sí, borrador');
  ok(/frenoM = envioFrenoPregunta_\(\)/.test(tramo("case 'enviar_correo':", "case 'guardar_familia':")), 'correo nuevo: una pregunta no lo manda');
  ok(/ENVIO_TURNO_ = texto;[\s\S]{0,700}opAgente_\(adm, pedido[\s\S]{0,300}finally \{ ENVIO_TURNO_ = '';/.test(cod), 'opProcesar_: la guardia ve las palabras de Juan, sin notas');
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
  /* La orden sigue viva (Juan, 6-dic-2026, entregable.js): si dio la ORDEN, la pregunta de la voz no la borra; un «sí» suelto sí. */
  const e = T([U('Escríbele a Rosa que devuelva la tarjeta'), A('Este es el borrador: «Hola Rosa…». ¿Lo envío?')]);
  ok(e.texto === 'Escríbele a Rosa que devuelva la tarjeta' && e.tras_pregunta, 'llamada: Juan dio la orden y la voz igual preguntó «¿Lo envío?»: la orden sigue viva');
  ok(juzga([U('Escríbele a Rosa que devuelva la tarjeta'), A('¿Lo envío así?'), H('enviar_confirmado', P)]), 'llamada: la orden con una pregunta de la voz sin contestar: sale (no se pide dos veces)');
  const e2 = T([U('Sí'), A('Este es el borrador: «Hola Rosa…». ¿Lo envío?')]);
  ok(!e2.texto && /pregunt/.test(e2.por), 'llamada: un «sí» suelto antes de la pregunta no sigue vivo: no hay sí');
  ok(!juzga([U('Escríbele a Rosa que devuelva la tarjeta'), A('¿Lo envío así?'), U('No, espera'), H('enviar_confirmado', P)]), 'llamada: la orden y después «No, espera»: no sale');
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
  const iDup = fn.indexOf('vozEnvioRepetido_(tel, envio, true)'), iJuez = fn.indexOf("envioLlamadaJuzgar_(b.conv_id, 'enviar_confirmado', pedido, true)"),
    iFreno = fn.indexOf('if (!juez.ok) { var sinSi = vozEnvioSinSi_('), iAnota = fn.indexOf('vozEnvioRepetido_(tel, envio);'), iCola = fn.indexOf('vozSecEncolar_(');
  ok(iDup > 0 && iDup < iJuez && iJuez < iFreno && iFreno < iAnota && iAnota < iCola, 'enviar_confirmado: duplicado (solo mirar) → juez → sin sí no encola → anota → encola');
  /* 9-dic-2026 (#1140): el 504 no dejaba huella; la llegada se anota primero y el reintento del juez respeta el plazo. */
  ok(fn.indexOf("vozTraza_('enviar_confirmado_llego'") > 0 && fn.indexOf("vozTraza_('enviar_confirmado_llego'") < fn.indexOf('var tel'), 'enviar_confirmado: lo primero es anotar que llegó (vozTraza_ enviar_confirmado_llego)');
  { const ec = leer('envioconfirma.js'), ij = ec.indexOf('function envioLlamadaJuzgar_('), fj = ec.slice(ij, ec.indexOf('\n}', ij));
    ok(/ENVIO_LLAMADA_PLAZO_REINTENTO_MS_/.test(fj), 'envioLlamadaJuzgar_: no reintenta pasado ENVIO_LLAMADA_PLAZO_REINTENTO_MS_ (la herramienta corta a los 20 s)'); }
  ok(/if \(soloMirar\) return null;/.test(voz), 'un envío frenado no queda anotado como enviado (el sí siguiente sí sale)');
  const sinSi = voz.slice(voz.indexOf('function vozEnvioSinSi_('), voz.indexOf('\n}', voz.indexOf('function vozEnvioSinSi_(')));
  ok(/ok: false/.test(sinSi) && /NO SE ENVIÓ: falta el sí de Juan/.test(sinSi) && /«¿Lo envío\?»/.test(sinSi) && /opGuardar_\(adm, 'alma', 'llamada', 'Borrador sin enviar/.test(sinSi), 'sin sí: «no se envió: falta el sí de Juan; pregúntale» y el borrador queda en su chat');
  const sec = voz.slice(voz.indexOf('function vozSecretaria_('), voz.indexOf("opAgente_(adm, pedido, 'llamada'"));
  ok(/literalLlamadaPoner_\(b\.conv_id/.test(sec) && /AGENTE_PEDIDO_ = pedido/.test(sec), 'secretaria en vivo: la guardia sabe qué conversación leer y qué pedido buscar');
}
/* ── 5. Segundo plano de la voz ── */
{
  const juan = { email: 'juan@x.test', principal: true };
  const U = m => ({ role: 'user', message: m }), A = m => ({ role: 'agent', message: m });
  const H = (n, pedido) => ({ role: 'agent', message: '', tool_calls: [{ tool_name: n, params_as_json: JSON.stringify({ pedido }) }] });
  const c = caja();
  c.AGENTE_CANAL_ = 'segundo_plano'; c.AGENTE_APP_ = false; c.AGENTE_TEXTO_ = 'Mándale a Rosa Prueba que devuelva la tarjeta';   // lo que escribió la voz
  const con = (l, fn) => { c.envioFondoPoner_(l); const f = fn(); c.envioFondoCerrar_({ respuesta: '' }); return f; };
  ok(!!con(['¿Qué pasó con lo de Rosa? Cuéntame en qué quedó.'], () => c.envioFreno_(juan)), 'segundo plano: una pregunta de Juan frena el envío aunque la voz escribiera «Mándale…» (25-nov)');
  ok(!con(['Sí, mándalo'], () => c.envioFreno_(juan)), 'segundo plano: con su sí, sale');
  ok(!con(['Escríbele a Rosa que devuelva la tarjeta'], () => c.envioFreno_(juan)), 'segundo plano: con su orden de enviar, sale');
  ok(!!con([''], () => c.envioFreno_(juan)) && !!con([], () => c.envioFreno_(juan)), 'segundo plano sin palabras de Juan: frena (falla cerrado), no le cree a la voz');
  ok(!!con(['Sí, mándalo', '¿Qué pasó con lo de Rosa?'], () => c.envioFreno_(juan)), 'varios pedidos juntos: el sí de uno no vale para el otro');
  ok(!con(['Sí', 'Dile a Flor que ya está el pago'], () => c.envioFreno_(juan)), 'varios pedidos, todos con su sí: sale');
  ok(!con(['Envíaselo (Juan ya lo confirmó en la llamada): a Rosa el borrador'], () => c.envioFreno_(juan)), 'un envío ya confirmado en la llamada (enviar_confirmado): sale');
  ok(!con(['Sí, mándalo\n(Nota de la app: Lo último que se dijo: Juan: ¿qué pasó?)'], () => c.envioFreno_(juan)), 'la nota de la app no cuenta');
  ok(!!con(['Busca el anuncio de Apple y guárdalo'], () => c.envioFrenoPregunta_()), 'segundo plano: un encargo o un correo nuevo también piden su sí o su orden (no solo «no es pregunta»)');
  ok(!con(['Encárgale a Flor que confirme la limpieza'], () => c.envioFrenoPregunta_()), 'segundo plano: «encárgale a…» es la orden');
  ok(c.envioTurnoConfirma_('Encárgale a Flor que confirme la limpieza').ok, '«encárgale a…» confirma (también en el chat)');
  /* Al cerrar: «¿Lo envío?» en el chat y en el aviso; la guardia se apaga. */
  c.SP_SALIDA_ = { texto: 'Te dejé el borrador para Rosa.\n\nHecho: Borrador · Rosa' };
  c.envioFondoPoner_(['¿Qué pasó con lo de Rosa?']); c.envioFreno_(juan);
  const r = c.envioFondoCerrar_({ respuesta: 'Te dejé el borrador para Rosa.' });
  ok(r.sin_si && /¿Lo envío\?$/.test(r.respuesta) && /¿Lo envío\?$/.test(c.SP_SALIDA_.texto) && /faltó tu sí/.test(r.respuesta), 'sin su sí: «Todavía no salió nada… ¿Lo envío?» en su chat (r.respuesta) y en su aviso (SP_SALIDA_)');
  ok(!c.ENVIO_FONDO_ && !c.ENVIO_TURNO_ && !c.envioFreno_(juan), 'al cerrar se apaga: lo demás de segundo plano (vigilancias, encargo después) sigue como siempre');
  c.envioFondoPoner_(['¿Qué pasó?']); c.envioFreno_(juan); const r2 = c.envioFondoCerrar_({ respuesta: 'Este es el borrador. ¿Lo envío?' });
  ok(r2.respuesta.split('¿Lo envío?').length === 2, 'si ya pregunta «¿Lo envío?», no lo repite');
  c.envioFondoPoner_(['Sí']); const r3 = c.envioFondoCerrar_({ respuesta: 'Listo.' }); ok(!r3.sin_si && r3.respuesta === 'Listo.', 'sin freno no se toca la respuesta');
  c.SP_SALIDA_ = null;
  /* Al encolar: las palabras de Juan del turno, sin notas; la llamada, de la transcripción. */
  const e = caja(); e.AGENTE_CANAL_ = 'app'; e.ENVIO_TURNO_ = '¿Qué pasó con lo de Rosa?\n(Nota de la app: Juan: escríbele a Rosa)';
  ok(e.envioPalabrasTurno_() === '¿Qué pasó con lo de Rosa?', 'al cortar (calle, app): sus palabras de este turno, sin la nota');
  let lecturas = 0, tr = [A('¿Lo envío?'), U('Sí, envíalo'), H('secretaria', 'Envía a Rosa el borrador'), A('Lo hago por detrás.'), U('Gracias')];
  e.envioLlamadaLeer_ = () => { lecturas++; return tr; };
  ok(e.envioPalabrasLlamada_('conv_abc', 'Envía a Rosa el borrador') === 'Sí, envíalo', 'secretaria con modo segundo_plano: lo que dijo Juan antes de ESA secretaria (no el «Gracias» de después)');
  tr = null; ok(e.envioPalabrasLlamada_('conv_def', 'Otro pedido') === '', 'sin transcripción: vacío (no hay sí)');
  e.LITERAL_LLAMADA_ = { conv: 'conv_local_x', dictado: true, texto: 'Dile a Flor que ya está el pago' };
  ok(e.envioPalabrasLlamada_('conv_local_x', 'x') === 'Dile a Flor que ya está el pago', 'Claudio local: su dictado');
  e.LITERAL_LLAMADA_ = null;
  e.ENVIO_TURNO_ = 'a'.repeat(3000) + ' Sí, mándalo'; ok(e.envioPalabrasTurno_().length === 1500 && /Sí, mándalo$/.test(e.envioPalabrasTurno_()), 'un dictado largo guarda lo último que dijo');
  /* Robot: textos de prueba, sin enviar. */
  const pr = c.envioFondoPrueba_({ palabras: ['¿Qué pasó con lo de Rosa?'] });
  ok(pr.palabras && pr.palabras.sale === false && pr.palabras.chat_pregunta && pr.envio === 'ninguno (solo prueba)', 'robot envio_fondo_prueba: con una pregunta no sale y pregunta «¿Lo envío?»');
  ok(c.envioFondoPrueba_({ palabras: ['Sí, mándalo'] }).palabras.sale === true && !c.ENVIO_FONDO_, 'robot: con su sí saldría; la guardia queda apagada');
  ok(/case 'envio_fondo_prueba': return json_\(envioFondoPrueba_\(body\)\)/.test(leer('Código.js')), 'el robot tiene envio_fondo_prueba');

  /* La cola de la secretaria (voz.js) con dobles: guarda sus palabras, las usa al ejecutar y un envío confirmado va solo. */
  const VOZ = leer('voz.js'), fn = n => (new RegExp('\\nfunction ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(VOZ) || [''])[0];
  const props = {}, cache = {}, corridas = [], salidas = [];
  const q = caja();
  Object.assign(q, { Date, PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = String(v); } }) },
    ScriptApp: { getProjectTriggers: () => [], newTrigger: () => ({ timeBased: () => ({ after: () => ({ create() {} }) }) }) },
    LockService: { getUserLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {}, hasLock: () => true }), getScriptLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {}, hasLock: () => true }) },
    adminPorTel_: () => juan, orbitaEmpieza_: () => '', vozTrabajando_() {}, opFilas_: () => [], opGuardar_: () => ({ id: 1 }), chatTurnoCerrar_: (a, b, c2, r) => ({ texto: r.respuesta }),
    vozEnvioFallo_() {}, VOZ_ENVIO_TRAS_MS_: 5000, spSalida_: (a, o) => salidas.push(o), AGENTE_CONF_: false, ORBITA_ACTUAL_: null, SP_SALIDA_: null,
    /* El agente intenta mandarle a Rosa: sale solo si la guardia lo deja (como enviar_a_huesped). */
    opAgente_: (adm, pedido, canal) => { q.AGENTE_CANAL_ = canal; q.AGENTE_TEXTO_ = pedido; const f = q.envioFreno_(adm); corridas.push({ pedido, canal, sale: !f }); return { respuesta: f ? 'Te dejé el borrador para Rosa.' : 'Listo, salió a Rosa.', hechas: [] }; } });
  vm.runInContext(fs.readFileSync(path.join(DIR, 'candado.js'), 'utf8') + fn('vozSecEncolar_') + fn('vozSecProcesar_') + (/\nfunction vozSecDeVoz_\([^\n]*/.exec(VOZ) || [''])[0] + '\n' + (/\nvar VOZ_SEC_WA_RX_[\s\S]*?\nfunction vozSecParaMiWhatsApp_[\s\S]*?\n\}/.exec(VOZ) || [''])[0], q);
  const viejo = () => { const l = JSON.parse(props.VOZ_SEC_COLA || '[]'); l.forEach(x => { x.t -= 60000; }); props.VOZ_SEC_COLA = JSON.stringify(l); };
  q.vozSecEncolar_('502555', 'Mándale a Rosa que devuelva la tarjeta', false, false, '¿Qué pasó con lo de Rosa?'); viejo();
  const enCola = JSON.parse(props.VOZ_SEC_COLA)[0];
  ok(enCola.juan === '¿Qué pasó con lo de Rosa?', 'al encolar quedan sus palabras con el pedido');
  q.vozSecProcesar_();
  ok(corridas.length === 1 && !corridas[0].sale && corridas[0].canal === 'segundo_plano', 'el caso del 25-nov en segundo plano: la voz escribió «Mándale…», Juan preguntó; no sale');
  ok(salidas[0] && salidas[0].sin_si && /¿Lo envío\?/.test(salidas[0].r.respuesta), 'su aviso (spSalida_) lleva sin_si y «¿Lo envío?»');
  ok(!q.ENVIO_FONDO_, 'la guardia se apaga al terminar');
  corridas.length = 0; salidas.length = 0;
  q.vozSecEncolar_('502555', 'Mándale a Rosa que devuelva la tarjeta', false, false, 'Escríbele a Rosa que devuelva la tarjeta'); viejo(); q.vozSecProcesar_();
  ok(corridas.length === 1 && corridas[0].sale && !salidas[0].sin_si, 'con su orden de enviar en ese turno: sale');
  corridas.length = 0;
  q.vozSecEncolar_('502555', 'Revisa lo de Rosa', false, false, '¿Qué pasó con lo de Rosa?');
  q.vozSecEncolar_('502555', 'Envíaselo (Juan ya lo confirmó en la llamada): a Gabriel, llego tarde', false, true);
  q.vozSecProcesar_();
  ok(corridas.length === 1 && /^Envíaselo/.test(corridas[0].pedido) && corridas[0].sale, 'un envío confirmado sale solo y enseguida (no se mezcla con la pregunta)');
  ok(JSON.parse(props.VOZ_SEC_COLA).length === 1, 'lo otro sigue en la cola para su pasada');
  viejo(); q.vozSecProcesar_(); ok(corridas.length === 2 && !corridas[1].sale, 'y en su pasada la pregunta no confirma nada');
  corridas.length = 0;
  q.vozSecEncolar_('502555', 'Pasó lo que me pediste vigilar: ahora avísale a Flor'); viejo(); q.vozSecProcesar_();
  ok(corridas.length === 1 && corridas[0].sale, 'lo que Juan dejó antes (vigilancias, encargo después: sin palabras del turno) sigue como siempre');
  q.vozSecEncolar_('502555', 'x', false, false, 'Sí, ' + 'mándalo '.repeat(100)); const kj = JSON.parse(props.VOZ_SEC_COLA)[0];
  ok(!kj.juan && kj.juan_k && cache[kj.juan_k], 'sus palabras largas van a la caché, no a la propiedad');
  props.VOZ_SEC_COLA = '[]';

  /* Cableado */
  const sec = fn('vozSecretaria_'), ag = leer('agente.js'), ret = leer('retomar.js'), ficha = leer('vozficha.js'), sp = leer('segundoplano.js');
  ok(/return vozSecEncolar_\(tel, pedido, conf, false, envioPalabrasLlamada_\(b\.conv_id, pedido\), b\.conv_id\)/.test(sec), 'secretaria con modo segundo_plano: encola con lo que dijo Juan en la llamada');
  ok(/vozSecEncolar_\(tel, String\(b\.pedido\), vozEsConferencia_\(b\.conv_id\), false, envioPalabrasLlamada_\(b\.conv_id/.test(ficha), 'la secretaria que se cayó y pasó a segundo plano, también');
  ok(/vozSeguirGuardar_\(\{[^\n]*juan: typeof envioPalabrasTurno_ === .function. \? envioPalabrasTurno_\(\) : ../.test(ag), 'el turno que no alcanzó el plazo guarda las palabras de Juan');
  const vsp = (/\nfunction vozSeguirPronto\(\) \{[\s\S]*?\n\}/.exec(ret) || [''])[0];
  ok(/envioFondoPoner_\(\[o\.juan !== undefined/.test(vsp) && vsp.indexOf('envioFondoPoner_') < vsp.indexOf('opAgenteBucle_(') && /envioFondoCerrar_\(r\)/.test(vsp) && /if \(ENVIO_FONDO_ \|\| ENVIO_TARDE_\) envioFondoCerrar_\(r\)/.test(vsp) && /sin_si: r && r\.sin_si/.test(vsp), 'vozSeguirPronto: la guardia con sus palabras, se apaga siempre y su aviso pregunta');
  ok(/if \(o\.sin_si\) \{ c\.tipo = 'atencion';/.test(sp), 'la tarjeta de lo que quedó sin su sí pide su atención');
}

/* ── 6. Envío al colgar (envioalcolgar.js, Juan 29-nov «A») ──
   Caso real 29-nov 02:30 UTC (A4 304): en la llamada la transcripción no traía las palabras de Juan y los 3 pedidos se
   frenaron. Al colgar, con la transcripción completa, sale solo el último (el corregido) y con su sí. */
{
  const c = caja(), voz = leer('voz.js');
  const sacar = re => (re.exec(voz) || [''])[0];
  vm.runInContext(sacar(/var VOZ_ENVIO_DUP_MS_[\s\S]*?\nfunction vozEnvioRepetido_/).replace(/\nfunction vozEnvioRepetido_$/, ''), c);
  vm.runInContext(leer('envioalcolgar.js'), c, { filename: 'envioalcolgar.js' });
  const U = m => ({ role: 'user', message: m }), A = m => ({ role: 'agent', message: m });
  const H = pedido => ({ role: 'agent', message: '', tool_calls: [{ tool_name: 'enviar_confirmado', params_as_json: JSON.stringify({ pedido }) }] });
  const P1 = 'A4 apartamento 304: Lamentamos los inconvenientes. Con gusto podemos enviar a alguien mañana para revisar cualquier tema de limpieza y verificar el baño.';
  const P3 = 'A Jonathan Alonso en A4 apartamento 304: Lamentamos los inconvenientes. Con gusto podemos enviar a alguien mañana para revisar cualquier tema de limpieza y verificar el baño.';
  const OTRO = 'A Evelyn de Baldone 1103: tu tarjeta de acceso está en proceso de reposición.';
  const tr = [U('Voy a dar la idea y tú mejóralo…'), A('¿Le confirmo que mañana le enviamos a alguien?'), U('...'), U('Sí.'),
    A('Listo, le escribo a Valdone 304 con el mensaje mejorado.'), H(P1), U('No, no, no. Baldone, no. A4, A4. Edificio A4.'), H(P1),
    A('Corregido. Todavía no lo mandé. ¿Lo envío?'), U('Sí, confírmame, ¿cómo se llama el huésped?'), A('¿Confirmas que le escriba?'),
    U('Sí, Jonathan Alonso se llama el huésped.'), A('Lo estoy enviando. ¿Necesitas algo más?'), H(P3), A('[warmly] Quedó en proceso. ¿Hay algo más en lo que te pueda apoyar?'), H(P3), U('Solamente, muy bien. Hasta luego.')];
  let l = [];
  [P1, P1, P3].forEach((p, i) => { l = c.vozAlColgarSumar_(l, { conv: 'conv_a', tel: '502', pedido: p, t: 1000 + i }, 2000); });
  l = c.vozAlColgarSumar_(l, { conv: 'conv_a', tel: '502', pedido: OTRO, t: 1004 }, 2000);
  l = c.vozAlColgarSumar_(l, { conv: 'conv_b', tel: '502', pedido: P1, t: 1005 }, 2000);
  ok(l.filter(x => x.conv === 'conv_a').length === 2 && l.some(x => x.pedido === P3) && !l.some(x => x.conv === 'conv_a' && x.pedido === P1), 'al colgar: de la misma persona en la misma llamada cuenta solo el último pedido (el corregido)');
  ok(l.some(x => x.conv === 'conv_b'), 'al colgar: otra llamada no borra el pedido de esta');
  const j = c.vozAlColgarJuzgar_([{ conv: 'conv_a', pedido: P3 }], tr)[0].juez;
  ok(j.ok, 'al colgar: «Sí, Jonathan Alonso se llama el huésped» antes de la herramienta confirma aunque Alma dijera «¿Necesitas algo más?» (29-nov)');
  ok(!c.vozAlColgarJuzgar_([{ conv: 'conv_a', pedido: OTRO }], tr)[0].juez.ok, 'al colgar: un pedido que no aparece en la llamada no se confirma con el sí de otro');
  ok(!c.envioJuzgarTr_([U('Sí'), A('¿Lo envío así?'), H(P1)], 'enviar_confirmado', P1).ok, 'una pregunta del envío («¿Lo envío así?») sigue frenando');
  ok(!c.envioJuzgarTr_([U('No, no, no. Baldone, no.'), H(P1)], 'enviar_confirmado', P1).ok, 'al colgar: la corrección de Juan antes de la herramienta no es un sí');
  ok(!c.envioJuzgarTr_([A('¿Lo envío?'), U('...'), H(P1)], 'enviar_confirmado', P1).ok, '«...» (silencio) no es lo que dijo Juan');
  ok(!c.vozAlColgarJuzgar_([{ conv: 'conv_a', pedido: P3 }], [])[0].juez.ok, 'al colgar: sin transcripción no sale (falla cerrado)');
  ok(c.vozAlColgarEspera_('no encontré lo que dijo Juan en la llamada') && !c.vozAlColgarEspera_('no pude leer lo que dijo Juan en la llamada') && !c.vozAlColgarEspera_('el mensaje de Juan es una pregunta, no un sí') && !c.vozAlColgarEspera_('Juan pide esperar o cambiar algo'), 'queda para al colgar solo si la llamada se leyó y faltan sus palabras; sin poder leerla (404, sin llave) o con una pregunta o un «no», no');
  /* Revisión de seguridad (29-nov) */
  const sale = tr2 => c.vozAlColgarJuzgar_([{ conv: 'conv_a', pedido: P3 }], tr2)[0].juez.ok;
  ok(!sale([A('¿Lo envío?'), U('Sí.'), H(P3), A('Lo envío en cuanto colguemos.'), U('No, espera, mejor no se lo mandes.')]), 'al colgar: un «no» de Juan DESPUÉS de pedirlo lo frena');
  ok(!sale([A('¿Lo envío?'), U('Sí.'), H(P3), A('Listo.'), U('Es para otro, no para Jonathan.')]), 'al colgar: una corrección después de pedirlo lo frena');
  ok(sale([A('¿Lo envío?'), U('Sí.'), H(P3), A('Lo estoy enviando. ¿Necesitas algo más?'), U('No, gracias.')]), 'al colgar: «No, gracias» a «¿Necesitas algo más?» no frena el envío');
  /* 5-dic 01:03 UTC: un «no» con una palabra de tiempo delante, a «¿Necesitas algo más?», quedó como un no al envío. */
  ['De momento no.', 'Por ahora no, gracias', 'Ahorita no', 'Por el momento no', 'No, de momento no', 'Gracias, de momento no', 'Eso sería todo'].forEach(t =>
    ok(sale([A('¿Lo envío?'), U('Sí.'), H(P3), A('Lo estoy enviando. ¿Necesitas algo más?'), U(t)]), 'al colgar: «' + t + '» a «¿Necesitas algo más?» es cierre, no frena el envío'));
  ['De momento no lo mandes', 'Ahorita no, espera', 'Por ahora no, cámbiale el saludo'].forEach(t =>
    ok(!sale([A('¿Lo envío?'), U('Sí.'), H(P3), A('Lo estoy enviando. ¿Necesitas algo más?'), U(t)]), 'al colgar: «' + t + '» sí frena el envío'));
  /* 9-dic-2026 18:29 UTC (#1140): «lo tienes que mandar tú, no yo» es la orden, no un freno. */
  ['Lo de Rosa Prueba lo tienes que mandar tú, no yo.', 'Mándalo tú, yo no.', 'Envíaselo tú, no yo', 'No esperes, mándalo ya.', 'No te tardes.'].forEach(t =>
    ok(sale([A('¿Lo envío?'), U('Sí.'), H(P3), A('Lo envío en cuanto colguemos.'), U(t)]), 'al colgar: «' + t + '» es la orden, no frena el envío'));
  ['No.', 'No lo mandes.', 'Espera.', 'Cámbialo.', 'Yo no quiero que lo mandes tú.', 'No lo mandes tú, yo lo mando.', 'Mándalo tú, no yo. Bueno no, espera.', 'Tú no, yo lo mando.'].forEach(t =>
    ok(!sale([A('¿Lo envío?'), U('Sí.'), H(P3), A('Lo envío en cuanto colguemos.'), U(t)]), 'al colgar: «' + t + '» sigue frenando'));
  /* 9-dic-2026 22:44 UTC (#1507): Juan dictó dos mensajes seguidos; los «no» del texto del segundo frenaron el primero. */
  const PD1 = 'A la huésped de 1104: tu pedido va en camino y llega en menos de una hora.', PD2 = 'A la huésped de 1104: la persona de limpieza no pudo volver a ponerlo porque no nos avisó a tiempo.';
  const DICT = 'Eh, necesito que también le expliques que la chica de limpieza no pudo volver a ponerlo, no nos avisó a tiempo.';
  const trD = [A('¿Lo envío?'), U('Sí.'), H(PD1), A('Lo envío en cuanto colguemos.'), U(DICT), A('¿Lo envío?'), H(PD2), A('Lo envío en cuanto colguemos.'), U('Totalmente.')];
  ok(c.vozAlColgarDespues_(trD, PD1) === '' && c.vozAlColgarJuzgar_([{ conv: 'conv_a', pedido: PD1 }], trD)[0].juez.ok, 'al colgar (#1507): los «no» del dictado del segundo mensaje no frenan el primero');
  ok(c.vozAlColgarDespues_(trD, PD2) === '', 'al colgar (#1507): el segundo tampoco se frena');
  ok(c.vozAlColgarDespues_([A('¿Lo envío?'), U('Sí.'), H(PD1), U(DICT), A('¿Lo envío?'), U('Sí.'), H(PD2)], PD1) === '', 'al colgar (#1507): con un «sí» entre el dictado y la segunda herramienta, el primero sigue saliendo');
  ['No.', 'No, mejor dile que llega mañana.', 'Eh, no, mejor no le mandes eso; dile que llega mañana.', 'Espera, cámbialo: dile que llega mañana.', 'En vez de eso dile que llega mañana.', 'Olvídalo, dile que llega mañana.', 'No lo mandes; dile que llega mañana.', 'Mándaselo a Pedro, no a Rosa.', 'Es para otra persona.'].forEach(t =>
    ok(c.vozAlColgarDespues_([A('¿Lo envío?'), U('Sí.'), H(PD1), A('Lo envío en cuanto colguemos.'), U(t), H(PD2)], PD1) !== '', 'al colgar (#1507): «' + t + '» frena el primero aunque venga otro envío'));
  ok(c.vozAlColgarDespues_([A('¿Lo envío?'), U('Sí.'), H(PD1), U('La chica no nos avisó a tiempo.')], PD1) !== '', 'al colgar (#1507): sin otro envío después, el «no» suelto sigue frenando');
  ok(!sale([A('¿Lo envío?'), U('Sí.'), H(P3), A('¿Se lo mando así?'), U('De momento no.')]), 'al colgar: «De momento no» a una pregunta del envío frena');
  ok(sale([U('Bueno, envíalo, envíalo, envíalo.'), H(P3), U('Gracias.')]), 'al colgar: «Bueno, envíalo…» confirma (5-dic 01:11)');
  const PB = 'A Baldone 304: Lamentamos los inconvenientes. Con gusto podemos enviar a alguien mañana.', PA = 'A A4 304: Lamentamos los inconvenientes. Con gusto podemos enviar a alguien mañana.';
  const trB = [U('Sí.'), H(PB), U('No, no. Baldone no. A4, edificio A4.'), A('Corregido. ¿Lo envío?'), U('Sí.'), H(PA), U('Gracias, hasta luego.')];
  const dos = c.vozAlColgarJuzgar_([{ conv: 'conv_a', pedido: PB }, { conv: 'conv_a', pedido: PA }], trB);
  ok(!dos[0].juez.ok && dos[1].juez.ok, 'al colgar: si Juan corrige la persona, la equivocada no sale y la corregida sí');
  /* Tras la ORDEN, la pregunta de la voz no la borra (Juan, 6-dic-2026); tras un «sí» suelto, sigue frenando. */
  ['¿Se lo mando así o le agrego algo más?', '¿Lo envío o prefieres otra cosa?', '¿Quieres que le diga algo más antes de enviarlo?'].forEach(q => {
    ok(c.envioJuzgarTr_([U('Escríbele a Rosa que devuelva la tarjeta'), A(q), H(P1)], 'enviar_confirmado', P1).ok, 'la orden sigue viva tras «' + q + '»');
    ok(!c.envioJuzgarTr_([U('Sí'), A(q), H(P1)], 'enviar_confirmado', P1).ok, 'tras un «sí» suelto sigue frenando: «' + q + '»');
  });
  const proc = (/\nfunction vozAlColgarDesdeApi_\(conv\) \{[\s\S]*?\n\}/.exec(leer('envioalcolgar.js')) || [''])[0];
  ok(/vozAlColgarConversacion_\(conv\)/.test(proc) && /c\.nuestro \? c\.transcript : \[\]/.test(proc) && !/d\.transcript/.test(proc), 'al colgar: la transcripción se lee de ElevenLabs, terminada y de nuestro agente (nunca la del aviso)');
  ok(/vozAlColgarQuitar_\(b\.conv_id, pedido\)/.test((/\nfunction vozEnviarConfirmado_\(b\) \{[\s\S]*?\n\}/.exec(voz) || [''])[0]), 'si sale en vivo, deja de esperar al colgar (no sale dos veces)');
  ok(!c.vozAlColgarJuzgar_([{ conv: 'conv_a', pedido: OTRO }], [A('¿Lo envío?'), U('Sí')])[0].juez.ok, 'al colgar: un «sí» suelto sin esa herramienta en la llamada no envía');
  const f = (/\nfunction vozEnviarConfirmado_\(b\) \{[\s\S]*?\n\}/.exec(voz) || [''])[0], pc = (/\nfunction vozPostCall_\(body\) \{[\s\S]*?\n\}/.exec(voz) || [''])[0];
  ok(/if \(!juez\.ok && vozAlColgarEspera_\(juez\.por\) && \/\^conv_\/[\s\S]*vozAlColgarGuardar_\(b\.conv_id, tel, pedido, envio\)(?: && \(ms\.guardar = Date\.now\(\) - t0, true\))?\)/.test(f) && f.indexOf('vozAlColgarGuardar_') < f.indexOf('vozEnvioSinSi_(adm, envio, juez)'), 'enviar_confirmado: sin el sí en la llamada, queda para al colgar');
  ok(/vozMarcar_\(convEL\)[\s\S]{0,200}vozAlColgarDesdeApi_\(convEL\)/.test(pc) && !/vozAlColgarProcesar_\(convEL, d\.transcript/.test(pc), 'el fin de llamada procesa los envíos que esperaban, una sola vez, sin creerle a la transcripción del aviso');
  const pr = (/\nfunction vozAlColgarProcesar_\(conv, tr\) \{[\s\S]*?\n\}/.exec(leer('envioalcolgar.js')) || [''])[0];
  ok(/if \(!r\.juez\.ok\) \{ vozAlColgarAvisar_\(adm, envio, r\.juez, dijo, conv\); return; \}/.test(pr), 'al colgar: si queda borrador, a Juan le llega un aviso (5-dic: no se enteró)');
  ok(/No salió el mensaje[\s\S]*Pedro: llego tarde[\s\S]*Juan pide esperar[\s\S]*«sí»/.test(c.vozAlColgarAvisoTexto_('A Pedro: llego tarde', { por: 'Juan pide esperar o cambiar algo' })), 'el aviso dice qué no salió, por qué y que con su «sí» sale');
  ok(/if \(!r\.juez\.ok\) \{ vozAlColgarAvisar_/.test(pr) && /vozEnvioRepetido_\(x\.tel, envio, true\)/.test(pr) && /vozSecEncolar_\(x\.tel, VOZ_ENVIO_PREFIJO_ \+ envio, false, true\)/.test(pr) && /envio = x\.envio \|\| x\.pedido/.test(pr), 'al colgar: sin sí queda borrador; con sí sale (el texto del borrador si lo había) por la cola de envíos con el freno de duplicados');
  /* Segunda parte (6-dic-2026 17:37 UTC, conv de 17 s): la voz dijo «ya quedó enviado» en el segundo 1, al colgar se frenó y
     Juan no se enteró. El aviso va también a su chat y dice que la voz se adelantó; la auditoría no abre otro igual. */
  const av = (/\nfunction vozAlColgarAvisar_\([^)]*\) \{[\s\S]*?\n\}/.exec(leer('envioalcolgar.js')) || [''])[0];
  ok(/opGuardar_\(adm, 'alma', 'llamada', txt\)/.test(av) && /pendAvisar_\(adm, txt/.test(av), 'al colgar frenado: el mismo aviso va a su chat y a Pendientes');
  const tDijo = c.vozAlColgarAvisoTexto_('A Rosa (9Z): la tarjeta', { por: 'el mensaje de Juan no es un sí ni una orden de enviar' }, 'Te confirmo que el mensaje ya quedó enviado.');
  ok(/^Ojo: en la llamada te dije «Te confirmo que el mensaje ya quedó enviado\.», pero NO salió\./.test(tDijo) && /Rosa \(9Z\): la tarjeta/.test(tDijo) && /«sí»/.test(tDijo), 'si la voz dijo que salió, el aviso empieza diciéndolo: «te dije …, pero NO salió»');
  ok(/^No salió el mensaje/.test(c.vozAlColgarAvisoTexto_('A Rosa: hola', { por: 'x' }, '')), 'si la voz no dijo que salió, el aviso de siempre');
  {
    const pm = leer('prometer.js'), cp = { console, JSON, String, RegExp, Number }; vm.createContext(cp);
    vm.runInContext([(/\nvar PROMETER_DICHO_RE_ = [^\n]*/.exec(pm) || [''])[0], (/\nvar PROMETER_ACCION_ENVIO_RE_ = [^\n]*/.exec(pm) || [''])[0],
      (/\nfunction prometerResultadoEnvio_\(tr\) \{[\s\S]*?\n\}/.exec(pm) || [''])[0], (/\nfunction prometerSinRespaldo_\(transcript\) \{[\s\S]*?\n\}/.exec(pm) || [''])[0]].join('\n'), cp);
    c.prometerSinRespaldo_ = cp.prometerSinRespaldo_;
    const tr6 = [U('Alma, fíjate que el mensaje de antes no salió, mándalo tú'), A('Te confirmo que el mensaje a Rosa ya quedó enviado.'), H('A Rosa el borrador que se preparó'), A('Lo envío en cuanto colguemos.')];
    ok(/ya quedó enviado/.test(c.vozAlColgarDijoSalio_(tr6)), 'al colgar: encuentra el «ya quedó enviado» dicho antes de la herramienta');
    ok(c.vozAlColgarDijoSalio_([U('Mándalo'), H('A Rosa: hola'), A('Lo estoy enviando.')]) === '', 'al colgar: «Lo estoy enviando» no es decir que salió');
    const aud = (/\nfunction prometerAuditarLlamada_\([^)]*\) \{[\s\S]*?\n\}/.exec(pm) || [''])[0];
    /* «…el borrador que se preparó»: sale el borrador guardado, con su texto; con texto propio, el pedido tal cual. */
    const tv = leer('turnovivo.js'), cb = { console, JSON, String, RegExp, Number, Object }; vm.createContext(cb);
    vm.runInContext([(/\nvar VIVO_VACIAS_ = [\s\S]*?forEach[^\n]*/.exec(tv) || [''])[0], (/\nfunction vivoNorm_\(t\) [^\n]*/.exec(tv) || [''])[0], (/\nfunction vivoPalabras_\(t\) [^\n]*/.exec(tv) || [''])[0],
      (/\nfunction vivoCoincide_\(pal, texto\) \{[\s\S]*?\n\}/.exec(tv) || [''])[0], (/\nfunction vivoBorradorNombrado_\(B, pregunta\) \{[\s\S]*?\n\}/.exec(tv) || [''])[0],
      (/\nvar VOZ_PEDIDO_BORRADOR_RE_ = [^\n]*/.exec(voz) || [''])[0], (/\nfunction vozPedidoBorrador_\(pedido, B\) \{[\s\S]*?\n\}/.exec(voz) || [''])[0]].join('\n'), cb);
    const BR = { tipo: 'huesped', para: 'Rosa Prueba', propiedad: '9Z', texto: 'Hola Rosa, te recordamos dejar la tarjeta de acceso en recepción al salir.' };
    const BE = { tipo: 'equipo', para: 'Flor', propiedad: '', texto: 'Flor, mañana hay limpieza profunda en el 1104.' };
    const r1 = cb.vozPedidoBorrador_('A Rosa Prueba del 9Z, el borrador que se preparó', [BR]);
    ok(/^A Rosa Prueba \(9Z\), el borrador guardado, tal cual: «Hola Rosa, te recordamos dejar la tarjeta/.test(r1), '«el borrador que se preparó» sale con el texto del borrador guardado');
    ok(/tarjeta de acceso/.test(cb.vozPedidoBorrador_('Envíale a Rosa el mensaje que le preparamos', [BE, BR])), 'con varios borradores, sale el que el pedido nombra');
    ok(cb.vozPedidoBorrador_('Envíale el borrador', [BE, BR]) === 'Envíale el borrador', 'con varios borradores y sin nombre, el pedido sigue igual (no se adivina)');
    ok(cb.vozPedidoBorrador_('A Rosa del 9Z: «Hola Rosa, la tarjeta va en recepción, gracias»', [BR]) === 'A Rosa del 9Z: «Hola Rosa, la tarjeta va en recepción, gracias»', 'un pedido con su propio texto no se cambia');
    ok(cb.vozPedidoBorrador_('A Flor: mañana llego tarde', [BR]) === 'A Flor: mañana llego tarde' && cb.vozPedidoBorrador_('A Rosa el borrador', []) === 'A Rosa el borrador', 'sin mención del borrador, o sin borrador guardado, el pedido sigue igual');
    const fv = (/\nfunction vozEnviarConfirmado_\(b\) \{[\s\S]*?\n\}/.exec(voz) || [''])[0], des = (/\nvar VOZ_ENVIO_DESDECIR_ = '([^']*)'/.exec(voz) || [])[1] || '';
    ok(/envio = vozPedidoBorrador_\(pedido, vivoBorradores_\(adm\)\)/.test(fv) && /envioLlamadaJuzgar_\(b\.conv_id, 'enviar_confirmado', pedido, true\)/.test(fv), 'enviar_confirmado: el juez busca lo que la voz pasó; sale el borrador resuelto');
    ok(/Me adelanté: todavía no salió/.test(des) && (fv.match(/VOZ_ENVIO_DESDECIR_/g) || []).length === 2, 'si la voz ya dijo que salió, el resultado (en camino o al colgar) le pide desdecirse primero');
    ok(/VOZ_ALCOLGAR_AVISADOS_\[String\(convId \|\| ''\)\]\) return false/.test(aud) && /VOZ_ALCOLGAR_AVISADOS_\[String\(conv\)\] = true/.test(av), 'la auditoría de la llamada no abre un segundo Pendiente si el aviso del envío frenado ya lo contó');
  }
}
/* ── 7. La orden de Juan basta (2-dic-2026, Brunelo 1808: «necesito que le respondas…», «¿Qué le digo?», el texto,
   «Exacto», «Si», «Si»: el mensaje salió 7 min después) ── */
{
  const juan = { email: 'juan@x.test', principal: true }, MIN = 60000, hace = m => new Date(Date.now() - m * MIN).toISOString();
  const c = caja();
  ['Exacto', 'exactamente', 'Así es', 'Eso es', 'Ándale', 'Afirmativo', 'Si', 'si', 'Sí.', 'dale sí', 'Si, por favor'].forEach(t => ok(c.envioEsSi_(t), 'es un sí: «' + t + '»'));
  ['Exacto, pero cámbiale el saludo', 'Eso es todo lo que no quiero', 'Así es como no'].forEach(t => ok(!c.envioTurnoConfirma_(t).ok, 'un «exacto, pero…» no confirma: «' + t + '»'));
  /* La orden con el texto: envío directo, también con «necesito que le respondas…» (el mismo juez que el freno). */
  c.AGENTE_CANAL_ = 'calle';
  [['Mira, dile que el calentador está debajo del lavamanos y que solo presione el botón de On', true],
    ['Envía al huésped de Brunelo 1808: el calentador está debajo del lavamanos', true],
    ['Necesito que le respondas al huésped del 1808 que el calentador está debajo del lavamanos', true],
    ['Necesito que le respondas al huésped del 1808, pero muéstramelo antes', false], ['¿Le respondiste al huésped del 1808?', false]
  ].forEach(([t, d]) => { c.ENVIO_TURNO_ = t; ok(c.envioDirecto_(juan) === d, (d ? 'directo' : 'no directo') + ': «' + t + '»'); });
  c.ENVIO_TURNO_ = 'Necesito que le respondas al huésped del 1808 que el agua ya está\n(Nota de la app: Modo conferencia: Juan está en una reunión; contesta solo lo que te piden, corto.)';
  ok(c.envioDirecto_(juan), 'la nota de la app no le quita la orden');
  c.ENVIO_TURNO_ = '';
  /* «¿Qué le digo?»: la respuesta de Juan completa su orden de antes. */
  const ORDEN = 'Alma, necesito que le respondas al huésped del 18 08 de Brunello necesito que le digas que el agua caliente\n(Nota de la app: Modo conferencia: Juan está en una reunión.)';
  const filas = [{ de: 'yo', ts: hace(2), texto: ORDEN }, { de: 'alma', ts: hace(1), texto: '¿Qué le digo del agua caliente?' }];
  const TXT = 'El calentador está debajo del lavamanos o en el área de lavandería; solo tiene que presionar el botón de On';
  ok(/^Alma, necesito que le respondas/.test(c.envioOrdenAntes_(filas, TXT)) && !/Nota de la app/.test(c.envioOrdenAntes_(filas, TXT)), 'contesta «¿Qué le digo…?»: su orden de antes sigue viva (sin la nota de la app)');
  ok(c.envioOrdenAntes_(filas, '¿Y qué le dirías tú?') === '' && c.envioOrdenAntes_(filas, 'No, mejor espera') === '', 'una pregunta o un «no» no completan la orden');
  ok(c.envioOrdenAntes_([{ de: 'yo', ts: hace(2), texto: '¿Qué pasó con el huésped del 1808?' }, filas[1]], TXT) === '', 'si lo de antes no era una orden, nada');
  ok(c.envioOrdenAntes_([filas[0], { de: 'alma', ts: hace(20), texto: '¿Qué le digo?' }], TXT) === '', 'una pregunta de Alma de hace 20 min ya no cuenta');
  ok(c.envioOrdenAntes_([filas[0], { de: 'alma', ts: hace(1), texto: 'Listo, quedó anotado.' }], TXT) === '', 'si Alma no pidió el texto, nada');
  ok(c.envioOrdenAntes_([{ de: 'yo', ts: hace(2), texto: 'Escríbele a Flor' }, { de: 'alma', ts: hace(1), texto: '¿Qué quieres que le diga a Flor?\n\n[[conversar]]' }], 'Que mañana llego tarde') === 'Escríbele a Flor', '«¿Qué quieres que le diga…?» también');
  c.ENVIO_TURNO_ = TXT; c.ENVIO_ORDEN_ANTES_ = c.envioOrdenAntes_(filas, TXT);
  ok(!c.envioFreno_(juan) && c.envioDirecto_(juan), 'con la orden de antes: el freno la deja salir y es envío directo (sin borrador)');
  ok(/el agua caliente\n/.test(c.envioPalabrasTurno_()), 'y si pasa a segundo plano, se guarda con su orden');
  c.ENVIO_ORDEN_ANTES_ = ''; ok(!!c.envioFreno_(juan), 'sin la orden de antes, el texto solo no es un sí');
  c.ENVIO_TURNO_ = '';
  /* El modelo no convierte la orden en un borrador en su texto: una vuelta más para que llame la herramienta. */
  const BORR = 'Huésped: Yinghao. Borrador:\n\n«El calentador está debajo del lavamanos.»\n\n¿Lo envío?';
  const busco = [{ role: 'assistant', content: [{ type: 'tool_use', name: 'buscar_reservas', input: {} }] }];
  c.ENVIO_TURNO_ = 'Mira, dile que el calentador está debajo del lavamanos';
  ok(c.envioOrdenSinEnviar_(juan, BORR, busco), 'orden + «¿Lo envío?» sin llamar la herramienta: otra vuelta');
  ok(!c.envioOrdenSinEnviar_(juan, BORR, busco.concat([{ role: 'assistant', content: [{ type: 'tool_use', name: 'enviar_a_huesped', input: {} }] }])), 'si llamó enviar_a_huesped (y la herramienta dejó el borrador), no');
  ok(!c.envioOrdenSinEnviar_(juan, 'Listo, le llegó.', busco), 'sin «¿Lo envío?», no');
  ok(!c.envioOrdenSinEnviar_({ email: 'ines@x.test', principal: false }, BORR, busco), 'otro administrador (sin envío directo): no');
  c.ENVIO_TURNO_ = 'Hazme un borrador para el huésped del 1808'; ok(!c.envioOrdenSinEnviar_(juan, BORR, busco), 'si pidió verlo antes: no');
  c.ENVIO_TURNO_ = '';
  const ag = leer('agente.js'), cod = leer('Código.js');
  ok(/envioOrdenSinEnviar_\(adm, final, msgs\)/.test(ag) && /msgs\.push\(\{ role: 'user', content: \[\{ type: 'text', text: ENVIO_ORDEN_NOTA_ \}\] \}\); final = ''; continue;/.test(ag) && /!ctx\.ordenOtra/.test(ag), 'el bucle da UNA vuelta más con ENVIO_ORDEN_NOTA_');
  ok(/ENVIO_ORDEN_ANTES_ = envioOrdenAntes_\(previos, texto\)/.test(cod) && /finally \{ ENVIO_TURNO_ = ''; ENVIO_ORDEN_ANTES_ = ''; ENVIO_PREVIO_ = ''; \}/.test(cod), 'opProcesar_ pone (y quita) la orden de antes');
}
/* ── 6. El entregable: el modelo razona si sale (Juan, 6-dic-2026: «el problema no es la lista, es un problema de
   razonamiento», entregable.js). Datos inventados; el modelo es un doble sin red. ── */
{
  const c = caja();
  /* El prompt razona con tres criterios, no con listas de palabras ni de acciones. */
  const P = c.ENTREGABLE_SYSTEM_;
  ok(/1\. Resultado final/.test(P) && /2\. Costo/.test(P) && /3\. Retiro/.test(P), 'el prompt del juez: los tres criterios (resultado final, costo, retiro)');
  ok(/dinero o créditos/.test(P) && /no se puede deshacer/.test(P) && /Solo entonces/.test(P), 'criterio 2: confirma solo si gasta dinero o créditos o no se puede deshacer');
  ok(/ya es su instrucción/.test(P) && /aunque Alma le haya preguntado después/.test(P), 'criterio 1: pedir que le llegue a alguien ya es la instrucción, aunque la voz pregunte después');
  ok(/No busques palabras/.test(P) && !/«/.test(P) && !/video|imagen|reembolso|cobro|envíale|mándalo|dile/i.test(P), 'el prompt no enumera frases ni acciones: razona');
  ok(/"por"/.test(P) && /"resultado"/.test(P) && /"costo"/.test(P) && /"retirado"/.test(P), 'el modelo devuelve resultado, costo, retirado y su razonamiento en «por»');
  ok(typeof c.ENTREGABLE_COSTOSO_RE_ === 'undefined' && !/ENTREGABLE_COSTOSO_RE_/.test(leer('entregable.js')), 'no queda la lista de acciones costosas');

  /* El modelo simulado: contesta según la conversación que lee (como lo haría el real con sus criterios). */
  const m = caja(); const vistos = []; const traza = {};
  m.CacheService = { getScriptCache: () => ({ get: k => traza[k] || null, put: (k, v) => { traza[k] = v; } }) };
  const R = (resultado, por, extra) => JSON.stringify(Object.assign({ resultado, costo: false, retirado: false, por }, extra || {}));
  const casos = [
    ['Hazle saber a Rosa Prueba que ya cambiamos la válvula', R('envio', 'pide que el aviso le llegue a Rosa'), true],
    ['Que le llegue hoy a Axel lo del check-out tardío', R('envio', 'quiere que Axel reciba el aviso hoy'), true],
    ['Pásale a Recepción Brunelo el dato del parqueo', R('envio', 'pide pasarle el dato a recepción'), true],
    ['Ponle por escrito a Axel lo que hablamos del ruido', R('envio', 'pide que Axel lo reciba por escrito'), true],
    ['Respóndele al del 9Z con lo que acordamos', R('envio', 'pide responderle al huésped'), true],
    ['Quiero ver cómo le quedaría a Rosa antes de que salga', R('texto', 'quiere revisar el texto antes'), false],
    ['Necesito unas palabras bonitas para Axel, luego yo se las paso', R('texto', 'el resultado es un texto que él pasará'), false],
    ['¿Rosa ya tiene lo de la válvula?', R('consulta', 'pregunta si ya llegó'), false],
    ['Devuélvele a Rosa los 40 dólares y avísale', R('envio', 'el reembolso gasta dinero', { costo: true }), false],
    ['Avísale a Axel que mañana pasa el técnico', R('envio', 'aviso simple, no gasta', { costo: false }), true],
    ['Mándaselo a Rosa. Mejor no, lo vemos mañana', R('envio', 'luego lo retiró', { retirado: true }), false],
  ];
  m.claude_ = (modelo, max, sys, user, temp) => {
    vistos.push(user);
    ok(/haiku-5-5/.test(modelo) && temp === null && sys === m.ENTREGABLE_SYSTEM_, 'el modelo rápido, sin temperatura, con el prompt de criterios');
    const k = casos.find(x => user.includes(x[0])); return k ? k[1] : R('otro', 'no hay pedido de mensaje');
  };
  casos.forEach(([t, , sale]) => { const d = m.envioJuzgar_(t); ok(d.fuente === 'modelo' && d.ok === sale && d.por.length > 10, (sale ? 'sale' : 'no sale') + ' (razonado por el modelo): «' + t + '» → ' + d.por); });
  const costo = m.entregableDe_('Devuélvele a Rosa los 40 dólares y avísale');
  ok(costo.costo && /necesita su sí/.test(costo.por), 'criterio 2: lo que gasta dinero pide su sí, con el porqué');
  ok(m.entregableDe_('Quiero ver cómo le quedaría a Rosa antes de que salga').por.indexOf(m.ENVIO_POR_TEXTO_) === 0, 'redacción: el freno avisa que pidió el texto');
  /* El modelo manda aunque las reglas digan otra cosa: un «Sí» que no aceptaba un envío no sale. */
  m.claude_ = () => R('otro', 'el sí contestaba otra cosa'); ok(!m.envioJuzgar_('Sí, gracias').ok, 'el modelo decide primero: un «sí» a otra cosa no sale');
  const n = vistos.length; m.claude_ = (a, b, s2, u) => { vistos.push(u); return R('envio', 'x'); };
  m.envioJuzgar_('Hazle saber a Rosa Prueba que ya cambiamos la válvula'); ok(vistos.length === n, 'la misma conversación no se le pregunta dos veces');
  m.envioJuzgar_('otra cosa', 'A Rosa: lo de la ducha', 'Juan: dile a Rosa lo de la ducha\nAlma: ¿Quieres que lo envíe ahora?\nJuan: otra cosa');
  const u = vistos[vistos.length - 1];
  ok(/La conversación:\nJuan: dile a Rosa/.test(u) && /Alma: ¿Quieres que lo envíe ahora\?/.test(u) && /El pedido que Alma va a ejecutar: A Rosa/.test(u), 'el modelo lee la conversación entera (Juan y Alma) y el pedido');
  const tz = JSON.parse(traza.envio_juez_traza || '[]');
  ok(tz.length >= casos.length && tz.every(x => x.fuente && 'sale' in x && x.por) && !JSON.stringify(tz).includes('válvula') && !JSON.stringify(tz).includes('Hazle saber'), 'la traza guarda el razonamiento de cada decisión, sin lo que dijo Juan');
  ok(/case 'envio_juez_traza'/.test(leer('Código.js')), 'el robot lee la traza (envio_juez_traza)');

  /* La red: sin modelo (no contesta, falla, no da JSON o está apagado) quedan las reglas. Una pregunta nunca envía, una orden
     clara envía y lo demás pregunta. */
  const LARGA = 'Es para Rosa Prueba del 9Z ella tuvo un problema con la ducha hay que explicarle primero que nada que lamentamos mucho los inconvenientes que fue un tema de una válvula y que vamos a hablar con gerencia para darle una compensación';
  const red = (nombre, fallar) => {
    const r = caja(); fallar(r);
    ['¿Qué pasó con el mensaje a Rosa Prueba?', '¿Ya le escribiste a Axel?'].forEach(t => { const d = r.envioJuzgar_(t); ok(!d.ok && d.fuente === 'reglas', nombre + ': una pregunta nunca envía: «' + t + '»'); });
    [LARGA, 'Explícale a Rosa que el agua ya quedó', 'Envíalo, no necesito borrador', 'Sí'].forEach(t => ok(r.envioJuzgar_(t).ok, nombre + ': la orden clara (o su sí) envía: «' + t.slice(0, 50) + '»'));
    ['lo de la ducha tiene que llegarle hoy a Rosa', 'Prepárame un borrador para Rosa', 'Mándaselo a Rosa. No, espera'].forEach(t => ok(!r.envioJuzgar_(t).ok, nombre + ': lo demás pregunta «¿Lo envío?»: «' + t + '»'));
  };
  red('sin modelo', () => {});
  red('el modelo falla', r => { r.claude_ = () => { throw new Error('sin red'); }; });
  red('el modelo no da JSON', r => { r.claude_ = () => 'no sé'; });
  { const r = caja(), tz2 = {}; r.CacheService = { getScriptCache: () => ({ get: k => tz2[k] || null, put: (k, v) => { tz2[k] = v; } }) }; r.claude_ = () => '';
    r.envioJuzgar_('Sí'); ok(JSON.parse(tz2.envio_juez_traza)[0].falla_modelo === 'el modelo no contestó', 'la traza dice por qué decidieron las reglas (el modelo no contestó)');
    ok(r.ENTREGABLE_TOKENS_ >= 600, 'el modelo tiene tokens para pensar y contestar (con 160 no contestaba)'); }
  red('ENTREGABLE_MODELO = 0', r => { r.claude_ = () => R('envio', 'x'); r.PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k === 'ENTREGABLE_MODELO' ? '0' : null) }) }; });

  /* Las dos llamadas del 6-dic (inventadas con la misma forma): 1) la orden, una nota de la app y la voz pregunta antes de la
     secretaria; 2) todo de corrido y «mándalo tú» al final. */
  const U = t => ({ role: 'user', message: t }), A = t => ({ role: 'agent', message: t });
  const S = p => ({ role: 'agent', message: '', tool_calls: [{ tool_name: 'secretaria', params_as_json: JSON.stringify({ pedido: p }) }] });
  const PS = 'Escribir mensaje a Rosa Prueba del 9Z: lamentamos los inconvenientes';
  const NOTA = '(No me respondiste a lo último que te dije. Si era para ti, respóndelo ahora en corto, sin preguntarme de nuevo.)';
  const tr1 = [A('Aquí estoy, ¿qué necesitas?'), U(LARGA), A('Entiendo. Lamentamos los inconvenientes con la ducha.'), U(NOTA),
    A('Voy a redactar el mensaje para Rosa. ¿Quieres que lo envíe ahora?'), S(PS)];
  const t1 = c.envioLlamadaTurno_(tr1, 'secretaria', PS);
  ok(t1.texto === LARGA && c.envioJuzgarTr_(tr1, 'secretaria', PS).ok, 'llamada 1 (6-dic), red sin modelo: la nota de la app no es Juan y la pregunta de la voz no borra su orden');
  ok(/^Alma: Aquí estoy/.test(t1.conversacion) && /Juan: Es para Rosa/.test(t1.conversacion) && /Alma: Voy a redactar[\s\S]*envíe ahora\?$/.test(t1.conversacion) && !/No me respondiste/.test(t1.conversacion), 'llamada 1: el modelo lee Juan y Alma hasta la herramienta, sin la nota de la app');
  const ml = caja(); let leyo = '';
  ml.claude_ = (a, b, s2, u) => { leyo = u; return R('envio', 'Juan pidió que le explicaran a Rosa: es su instrucción, la pregunta de Alma no la cambia'); };
  const j1 = ml.envioJuzgarTr_(tr1, 'secretaria', PS);
  ok(j1.ok && j1.fuente === 'modelo' && /¿Quieres que lo envíe ahora\?/.test(leyo) && /El pedido que Alma va a ejecutar/.test(leyo), 'llamada 1 con el modelo: razona sobre la conversación y sale');
  ml.claude_ = () => R('texto', 'Juan después pidió verlo antes');
  const tr1b = tr1.slice(0, 5).concat([U('Muéstramelo primero'), S(PS)]);
  ok(!ml.envioJuzgarTr_(tr1b, 'secretaria', PS).ok, 'llamada con el modelo: si Juan después pide verlo, no sale');
  const tr2 = [U('Alma qué tal te pedí que le mandaras un mensaje a Rosa del 9Z y no se ve enviado no quiero ni revisar el borrador ya te dije lo que tenemos que enviarle mándalo tú'), A('Ya quedó.'), { role: 'agent', message: '', tool_calls: [{ tool_name: 'enviar_confirmado', params_as_json: JSON.stringify({ pedido: 'A Rosa: el texto' }) }] }];
  ok(c.envioJuzgarTr_(tr2, 'enviar_confirmado', 'A Rosa: el texto').ok, 'llamada 2 (6-dic), red sin modelo: «…mándalo tú» al final, aunque nombre el borrador: sale');
  /* Al colgar, red sin modelo: la orden al principio, «Vale» sin pregunta antes y «Okey»: la orden sigue viva. */
  ok(c.envioLlamadaOrdenViva_([U(LARGA), A('Te aviso en cuanto lo tenga.'), U('Vale. Hazlo así.'), A('Perfecto.'), U('Okey.')]) === LARGA, 'al colgar: la orden del principio sigue viva tras «Vale» y «Okey»');
  ok(c.envioLlamadaOrdenViva_([U(LARGA), A('Listo.'), U('No, espera, todavía no')]) === '', 'al colgar: si después dijo «no, espera», la orden ya no vale');
  ok(c.envioLlamadaOrdenViva_([U(LARGA), A('Listo.'), U('¿Qué pasó con lo de Axel?')]) === '', 'al colgar: si después preguntó por otra cosa, la orden ya no vale');
  ok(c.envioLlamadaOrdenViva_([U('Prepárame un borrador para Rosa'), A('Listo.'), U('Vale')]) === '', 'al colgar: pedir el texto no es una orden');

  /* El chat: el modelo lee los mensajes de antes (sin notas) y lo que Juan dice ahora. */
  const pv = c.envioPrevio_([{ de: 'yo', texto: 'Dile a Axel lo del ruido\n(Nota de la app: modo calle)' }, { de: 'alma', texto: '¿Qué le digo exactamente? [[boton:x]]' }]);
  ok(pv === 'Juan: Dile a Axel lo del ruido\nAlma: ¿Qué le digo exactamente?', 'chat: lo de antes, Juan y Alma, sin notas de la app');
  c.ENVIO_PREVIO_ = pv; ok(c.envioConversacionTurno_('que bajen la música') === pv + '\nJuan: que bajen la música', 'chat: el modelo lee lo de antes y lo de ahora'); c.ENVIO_PREVIO_ = '';
  ok(/ENVIO_PREVIO_ = envioPrevio_\(previos\)/.test(leer('Código.js')), 'opProcesar_ le pasa al juez los mensajes de antes');

  /* La voz (enviar_confirmado): su orden ya es su sí; «Lo estoy enviando», nunca «enviado». */
  const voz = leer('voz.js'), d = (voz.match(/var VOZ_ENVIAR_DESC_ = '([^']*)'/) || [])[1] || '';
  ok(/su orden ya es su sí/.test(d) && /No le leas un borrador ni le preguntes «¿Lo envío\?»/.test(d) && /nunca «enviado»/.test(d), 'enviar_confirmado: la orden es el sí, sin borrador ni «¿Lo envío?», y nunca «enviado»');
  ok(/espera su respuesta antes de llamarla/.test(d) && /UNA vez por mensaje/.test(d) && !/di solo «Lo estoy enviando» y «Sale en 2 minutos/.test(d), 'enviar_confirmado (#1507): si pregunta, espera; una vez por mensaje; «Sale en 2 minutos» solo si la respuesta lo dice');
  const ec = leer('envioconfirma.js'), ed = leer('enviodirecto.js'), gu = leer('guardia.js');
  ok(/envioJuzgar_\(t\.texto, pedido, t\.conversacion\)/.test(ec) && /envioJuzgar_\(t, '', envioConversacionTurno_\(t\)\)/.test(ec) && /envioJuzgar_\(t, '',/.test(ed), 'el freno, la llamada y el envío directo usan el mismo juez con la conversación (entregable.js)');
  ok(/if \(d\.fuente === 'modelo'\) return !!d\.ok;/.test(ed), 'envío directo: decide el modelo; las reglas solo si no contesta');
  ok((gu.match(/j\.fuente !== 'modelo'/g) || []).length === 2, 'al colgar (guardia.js): las reglas del «sí» y de la orden viva solo de red');
}
process.exit(fallo);

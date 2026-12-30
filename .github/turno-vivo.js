/* Prueba del turno en vivo (apps-script/turnovivo.js, calle.js y js/sa-chat.js; Juan, 25-nov-2026: «Me decía que estaba
   en eso, pero jamás me dio una respuesta»). Con dobles, sin Google.
   1. «¿Qué pasó con «X»?», «¿le escribiste?» se contestan con hechos: el borrador que espera su sí, el envío que salió (de
      las acciones, no del modelo) o lo que sigue en curso; nunca «Sigo en eso» si nada está en curso.
   2. El «sí» justo después de «¿Lo envío?» manda ESE borrador con la herramienta de siempre; sin la pregunta, con dos
      borradores o con otra cosa, no.
   3. La respuesta a lo que Alma acaba de preguntar pasa directo a la secretaria.
   4. Cableado: opProcesar_ y calleRapida antes del modelo; la voz local con su plazo largo; el Modo calle con 15 s.
   5. El chat pinta lo que termina en segundo plano (la vigía de js/sa-chat.js).
   6. «¿Lo tienes listo?» por un pedido para Claudio (guardia 25-nov-2026, el reporte de Mónaco): su estado real, nunca
      «quedó» si sigue en curso.
   7. El pedido para Claudio se empata por su tema entero (guardias 10-dic, 18-dic y 30-dic-2026): cubre al menos la mitad
      de las palabras de la pregunta; una palabra suelta («respuesta») con un huésped y una propiedad que no tiene, no. */
/* (sigue la cabecera)
   node .github/turno-vivo.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const RAIZ = path.resolve(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const MIN = 60000;

function caja(o) {
  o = o || {};
  const ctx = { console, JSON, String, Number, Object, Array, RegExp, Date, Math, isNaN,
    AGENTE_TEXTO_: '', AGENTE_CANAL_: 'calle', AGENTE_APP_: true, AGENTE_PERMITIDAS_: null, PARA_ALMA_CANAL_: 'instruccion', CONSULTA_APROBADA_: false,
    VOZ_ENVIO_PREFIJO_: 'Envíaselo (Juan ya lo confirmó en la llamada): ',
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (o.props || {})[k] || null }) },
    fluidaPedido_: t => String(t || '').replace(/\n?\(Nota de la app:[\s\S]*$/, '').trim(),
    temaNombreCorto_: t => String(t || '').replace(/^.*?(?:con|a|al)\s+/i, '').slice(0, 80),
    reservaBorradorPendiente_: () => o.reserva || null, consultaPendiente_: () => null, equipoBorradorPendiente_: () => o.equipo || null,
    opFilas_: () => o.filas || [], fluidaHistoria_: () => o.historia || [], spEnCurso_: () => o.curso || [],
    microAbiertos_: () => o.micros || [], MICRO_ESTADOS_: { trabajo: 'en trabajo', pregunta: 'Claude pregunta', listo: 'listo para unir', unido: 'unido', cerrado: 'cerrado' },
    spNombreCorto_: n => String(n || '').toLowerCase(), epiSnap_: () => ({}),
    guardados: [], opGuardar_: function (adm, de, canal, texto, acc) { ctx.guardados.push({ de, canal, texto, acc }); return { id: 'op' + ctx.guardados.length, texto }; },
    agEjecutar_: function (adm, nombre, inp, cx) { ctx.llamadas.push({ nombre, inp, turno: ctx.AGENTE_TEXTO_, freno: ctx.envioFreno_(adm) }); (o.hechas || []).forEach(h => cx.hechas.push(h)); return o.res || { ok: true }; },
    llamadas: [] };
  vm.createContext(ctx);
  ['enviodirecto.js', 'envioconfirma.js', 'envioverdad.js', 'turnovivo.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
  return ctx;
}
const JUAN = { email: 'juan@x.test', principal: true, nombre: 'Juan' };
const BORR = { huesped: 'Rosa Prueba', propiedad: 'Z10 - Brunelo - 1001', texto: 'Hola Rosa, gracias por su visita.', conv_id: 'c1' };
const hace = m => new Date(Date.now() - m * MIN).toISOString();
const TOCAR = '¿Qué pasó con «Salida anticipada Brunelo»? Cuéntame qué se hizo y en qué estado quedó.';

/* ── 1. El estado con hechos ── */
{
  let c = caja();
  [TOCAR, 'Alma, le escribiste al huésped de Brunelo', '¿Ya salió el mensaje a Rosa?', '¿Cómo va lo de Rosa?'].forEach(t => ok(c.vivoPideEstado_(t), 'pregunta de estado: «' + t + '»'));
  ['Escríbele a Rosa que devuelva la tarjeta', 'Me dicen que se retiraron a las dos', 'sí, mándalo', '¿Qué pasó con el mensaje? Mándalo ya'].forEach(t => ok(!c.vivoPideEstado_(t), 'no es solo estado: «' + t + '»'));
  c = caja({ reserva: BORR });
  let v = c.vivoEstado_(JUAN, TOCAR);
  ok(v && /^Todavía no salió/.test(v.hablar) && /Rosa/.test(v.hablar) && /¿Lo envío\?/.test(v.hablar) && !/Sigo en eso/.test(v.hablar), 'el tema tocado con un borrador esperando: «Todavía no salió… ¿Lo envío?» (nunca «Sigo en eso»): ' + (v && v.hablar));
  ok(v && v.texto.indexOf(BORR.texto) > 0, 'en el chat, el texto del borrador tal cual');
  v = c.vivoEstado_(JUAN, 'Alma, le escribiste al huésped de Brunelo\n(Nota de la app: Modo conferencia…)');
  ok(v && /Todavía no salió/.test(v.hablar), '«le escribiste…» (con la nota de la app): el mismo hecho');
  c = caja({ filas: [{ de: 'alma', ts: hace(4), acciones: [{ tipo: 'mensaje', resumen: 'Mensaje al huésped (plataforma) · Rosa Prueba, Z10 - Brunelo - 1001 · Hola', error: '' }] }] });
  v = c.vivoEstado_(JUAN, '¿Le escribiste a Rosa?');
  ok(v && /^Sí, le salió a Rosa hace 4 minutos\.$/.test(v.hablar), 'el envío que sí salió (de las acciones): ' + (v && v.hablar));
  c = caja({ filas: [{ de: 'alma', ts: hace(4), acciones: [{ tipo: 'mensaje', resumen: 'Mensaje al huésped (plataforma) · Rosa Prueba, Z10 - Brunelo - 1001 · Hola', error: 'HTTP 500' }] }] });
  ok(!c.vivoEstado_(JUAN, '¿Le escribiste a Rosa?'), 'un envío con error no cuenta como salido');
  c = caja({ curso: [{ nombre: 'Mensaje a Rosa', paso: 'Redactando', desde: Date.now() - 2 * MIN }] });
  v = c.vivoEstado_(JUAN, '¿Qué pasó con el mensaje a Rosa?');
  ok(v && /^Sigo con/.test(v.hablar) && /redactando/.test(v.hablar), '«Sigo con…» solo con algo en curso para ese pedido');
  c = caja();
  ok(c.vivoEstado_(JUAN, TOCAR) === null, 'sin hechos que contar: sigue el camino de siempre (sin inventar)');
  c = caja({ reserva: BORR });
  v = c.vivoEstado_(JUAN, '¿Qué pasó con «Salida anticipada Brunelos»? Cuéntame qué se hizo y en qué estado quedó.');
  ok(v && /Todavía no salió/.test(v.hablar), 'el dictado cambió el nombre (Brunelos): coincide por las primeras letras');
  ok(c.vivoEstado_(JUAN, '¿Qué pasó con «Ingresos de anoche»? Cuéntame qué se hizo y en qué estado quedó.') === null, 'un tema que no es de mensajes no se contesta con el borrador que espera');
  ok(c.vivoEstado_(JUAN, '¿Cómo va la limpieza de Ignacio?') === null && c.vivoEstado_(JUAN, '¿Cómo va?') === null, '«¿cómo va…?» de otra cosa: tampoco');
}
/* ── 2. El sí al borrador que Alma acaba de preguntar ── */
{
  const pide = [{ de: 'alma', ts: hace(2), texto: 'Todavía no salió: el mensaje para Rosa espera tu sí. ¿Lo envío?' }];
  let c = caja({ reserva: BORR, historia: pide, hechas: [{ tipo: 'mensaje', resumen: 'Mensaje al huésped · Rosa', error: '' }] });
  let v = c.vivoSi_(JUAN, 'Sí, mándalo', 'calle');
  ok(v && v.hablar === 'Listo, salió a Rosa.' && c.llamadas.length === 1 && c.llamadas[0].nombre === 'enviar_a_huesped' && c.llamadas[0].inp.confirmado === true, '«Sí, mándalo» tras «¿Lo envío?»: sale ese borrador con enviar_a_huesped');
  ok(c.llamadas[0].turno === 'Sí, mándalo' && c.llamadas[0].freno === '', 'y la guardia de envíos ve el sí de Juan (no lo salta)');
  c = caja({ reserva: BORR, historia: pide, hechas: [{ tipo: 'mensaje', resumen: 'Mensaje al huésped · Rosa', error: 'HTTP 429' }], res: { error: 'NO SE ENVIÓ: HTTP 429' } });
  v = c.vivoSi_(JUAN, 'sí', 'calle');
  ok(v && /^No salió el mensaje para Rosa/.test(v.hablar), 'si no salió, lo dice (nunca «listo»)');
  c = caja({ reserva: BORR, historia: pide });
  ok(!c.vivoSi_(JUAN, 'gracias', 'calle') && !c.vivoSi_(JUAN, '¿Qué pasó con eso?', 'calle') && !c.llamadas.length, 'otra cosa o una pregunta: no manda nada');
  c = caja({ reserva: BORR, historia: [{ de: 'alma', ts: hace(2), texto: '¿Quieres que revise la limpieza?' }] });
  ok(!c.vivoSi_(JUAN, 'sí', 'calle'), 'un «sí» a otra pregunta de Alma no manda el borrador');
  c = caja({ reserva: BORR, historia: [{ de: 'alma', ts: hace(40), texto: '¿Lo envío?' }] });
  ok(!c.vivoSi_(JUAN, 'sí', 'calle'), 'un «¿Lo envío?» de hace 40 min no cuenta');
  const sinNombre = [{ de: 'alma', ts: hace(2), texto: 'El mensaje está listo. ¿Lo envío?' }];
  c = caja({ reserva: BORR, equipo: { destinos: [{ nombre: 'Flor' }], texto: 'Hola Flor' }, historia: sinNombre });
  ok(!c.vivoSi_(JUAN, 'sí', 'calle'), 'con dos borradores y una pregunta que no nombra a nadie, el sí va al modelo (que pregunta cuál)');
  const r2 = c.vivoRapida_(JUAN, 'sí'); ok(!(r2 && r2.por === 'sí a un borrador'), 'con dos borradores sin nombre, la respuesta rápida no lo toma como el sí a uno');
  c = caja({ reserva: BORR, equipo: { destinos: [{ nombre: 'Flor' }], texto: 'Hola Flor' }, historia: [{ de: 'alma', ts: hace(2), texto: '¿Le mando a Rosa o a Flor? ¿Lo envío?' }] });
  ok(!c.vivoSi_(JUAN, 'sí', 'calle'), 'si la pregunta nombra a los dos, tampoco');
  /* 2-dic-2026: un borrador viejo para el equipo esperaba y el «Si» al del huésped iba al modelo (3 min para un mensaje). */
  c = caja({ reserva: { huesped: 'Ying Prueba', propiedad: 'Z10 - Brunelo - 1808', texto: 'El calentador está debajo del lavamanos.', conv_id: 'c18' },
    equipo: { destinos: [{ nombre: 'Gabo Técnico' }], propiedad: 'Z10 - Brunelo - 905', texto: 'Hola Gabo' }, historia: [{ de: 'alma', ts: hace(1), texto: 'Listo para Ying Prueba, 1808. ¿Lo envío?' }],
    hechas: [{ tipo: 'mensaje', resumen: 'Mensaje al huésped · Ying', error: '' }] });
  v = c.vivoSi_(JUAN, 'Si', 'calle');
  ok(v && /^Listo, salió a Ying/.test(v.hablar) && c.llamadas.length === 1 && c.llamadas[0].nombre === 'enviar_a_huesped', 'con dos borradores, el «Si» va al que nombró la pregunta de Alma (el huésped), sin el modelo');
  ok((c.vivoRapida_(JUAN, 'Si') || {}).por === 'sí a un borrador', 'y la respuesta rápida lo pasa como el sí a ese borrador');
  c = caja({ reserva: BORR, historia: pide });
  const rq = c.vivoRapida_(JUAN, 'Sí, envíalo');
  ok(rq && rq.pasar && rq.por === 'sí a un borrador' && !c.llamadas.length, 'en la respuesta rápida el sí pasa a la secretaria (no manda desde ahí)');
}
/* ── 3. La respuesta a lo que Alma acaba de preguntar ── */
{
  const c = caja({ historia: [{ de: 'alma', ts: hace(1), texto: '¿Qué le digo a Rosa (Brunelo 1001)?\n\n[[conversar]]' }] });
  ok(c.vivoRespondeAlma_(JUAN, 'Me dicen que ellos se retiraron hoy a las dos de la mañana'), 'contesta lo que Alma preguntó');
  const r = c.vivoRapida_(JUAN, 'Me dicen que ellos se retiraron hoy a las dos de la mañana');
  ok(r && r.pasar && r.por === 'responde a Alma', 'la respuesta rápida no la intenta: pasa directo a la secretaria');
  ok(!c.vivoRespondeAlma_(JUAN, '¿Quién llega hoy?'), 'otra pregunta no es responderle');
  const c3 = caja({ historia: [{ de: 'alma', ts: hace(1), texto: 'Listo, quedó la tarea. ¿Algo más?' }] });
  ok(!c3.vivoRespondeAlma_(JUAN, 'dime quién llega hoy'), '«¿Algo más?» no cuenta: lo siguiente va por la respuesta rápida');
  const c2 = caja({ historia: [{ de: 'alma', ts: hace(20), texto: '¿Qué le digo?' }] });
  ok(!c2.vivoRespondeAlma_(JUAN, 'que gracias'), 'una pregunta de hace 20 min ya no cuenta');
}
/* ── 4. Cableado ── */
{
  const cod = leer('Código.js'), calle = leer('calle.js'), fl = leer('vozfluida.js');
  const iB = cod.indexOf("chatBorradorTurno_(adm, yo, texto, canal)"), iV = cod.indexOf("vivoTurno_(adm, yo, texto, canal)"), iA = cod.indexOf('opAgente_(adm, pedido, canal');
  ok(iB > 0 && iV > iB && iA > iV, 'opProcesar_: el turno en vivo va antes del modelo');
  const iR = fl.indexOf('vivoRapida_(adm, texto)'), iM = fl.indexOf('fluidaModelo_(adm, texto');
  ok(iR > 0 && iM > iR && /if \(vq && vq\.pasar\) return pasar\('hacer', vq\.por, true\);/.test(fl), 'calleRapida: el estado se dice ya; el sí y la respuesta a Alma pasan sin el modelo rápido');
  ok(/if \(r\.vivo && r\.hablar\) return/.test(calle), 'calleRespuesta_ dice el hecho (no «Sigo en eso»)');
  const c = { console, Number, PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) } };
  vm.createContext(c);
  vm.runInContext(calle.match(/var CALLE_PLAZO_ = \d+;/)[0] + '\n' + calle.match(/var CALLE_PLAZO_LOCAL_ = \d+;\nfunction callePlazo_[\s\S]*?\n\}/)[0], c);
  ok(c.callePlazo_({ app: 'alma', sin_audio: true }) >= 30000, 'la voz local (espera 90 s con frases de espera): plazo largo, el turno se contesta en línea');
  ok(c.callePlazo_({}) === 15000 && c.callePlazo_({ app: 'alma' }) === 15000, 'el Modo calle con «Alma» (su app espera 25 s): 15 s como siempre');
  ok(/var plazoC = callePlazo_\(b\);[\s\S]{0,300}AGENTE_PLAZO_ = t0 \+ plazoC - calleReserva_\(\)/.test(calle), 'calle_ usa ese plazo');
}
/* ── 5. La vigía del chat ── */
{
  const SAChat = require(path.join(RAIZ, 'js', 'sa-chat.js'));
  ok(SAChat.VIG_SIGUE_RE.test('Sigo en eso; te aviso al terminar.') && SAChat.VIG_SIGUE_RE.test('Esto toma un rato: lo sigo trabajando en segundo plano y te aviso cuando esté.'), 'reconoce cuando Alma dice que sigue por detrás');
  const desde = Date.now() - 60000;
  ok(SAChat.vigiaSigue({ id: 'op1', de: 'alma', canal: 'llamada', ts: new Date().toISOString(), texto: 'Borrador listo para Rosa. ¿Lo envío?' }, desde), 'la respuesta del segundo plano (canal llamada, después de esperar) se pinta');
  ok(!SAChat.vigiaSigue({ id: 'op2', de: 'alma', canal: 'calle', ts: new Date().toISOString(), texto: 'Listo.' }, desde), 'lo de la calle ya se pintó por voz: no se repite');
  ok(!SAChat.vigiaSigue({ id: 'op3', de: 'alma', canal: 'llamada', ts: new Date(desde - 60000).toISOString(), texto: 'viejo' }, desde), 'lo de antes de esperar no');
  ok(!SAChat.vigiaSigue({ id: 'op4', de: 'alma', canal: 'llamada', ts: new Date().toISOString(), texto: 'Esto toma un rato: lo sigo trabajando en segundo plano y te aviso cuando esté.' }, desde), 'la frase de «sigue por detrás» no es la respuesta');
  const src = fs.readFileSync(path.join(RAIZ, 'js', 'sa-chat.js'), 'utf8');
  ok(/if \(r\.seguira\) vigilar\(\);/.test(src) && /VIG_SIGUE_RE\.test\(texto\)\) vigilar\(\)/.test(src), 'la vigía arranca con seguira (chat) y con la frase dicha por voz');
}
/* ── 6. El pedido para Claudio: «¿lo tienes listo?» (guardia 25-nov-2026, 15:58 UTC: «También quedó» sin estar listo) ── */
{
  const MONACO = 'Alma te había pedido un documento de Mónaco, lo tienes listo';
  [MONACO, '¿Ya está el reporte de Mónaco?', '¿Ya lo terminaste?', '¿Tienes listo lo de Mónaco?', '¿Está listo el reporte de Mónaco?'].forEach(t => {
    const c = caja(); ok(c.vivoPideEstado_(t), 'pregunta de estado: «' + t + '»');
  });
  ['Listo, gracias', 'Ya está bien así, gracias Alma', 'Cuando lo tengas listo mándamelo por WhatsApp', 'Pídele a Claudio el reporte de Mónaco'].forEach(t => {
    const c = caja(); ok(!c.vivoPideEstado_(t), 'no es pregunta de estado: «' + t + '»');
  });
  const conv = [{ de: 'alma', ts: hace(7), texto: 'Listo, quedó pedido.', acciones: [{ tipo: 'claude', resumen: 'Pedido para Claudio · Revisar y terminar el reporte de Mónaco', error: '' }] }];
  const micro = e => ({ id: 'mp1', nombre: 'Reporte de Mónaco', estado: e, actualizado: Date.now() - 7 * MIN, ultima_pregunta: '¿En PDF o en Word?', ajustes: [{ de: 'juan', texto: 'Revisar y terminar el reporte de Mónaco y mandármelo por WhatsApp' }] });
  const otro = { id: 'mp0', nombre: 'Cocina 1104', estado: 'unido', actualizado: Date.now() - MIN, ajustes: [{ de: 'juan', texto: 'Documento de la cocina' }] };
  let c = caja({ filas: conv, micros: [otro, micro('en trabajo')] });
  let v = c.vivoEstado_(JUAN, MONACO + '\n(Nota de la app: Modo conferencia…)');
  ok(v && /^Todavía no está/.test(v.hablar) && /Mónaco/.test(v.hablar) && !/qued[oó]|listo/i.test(v.hablar.replace(/Te aviso apenas quede/, '')), 'el caso exacto: sigue con Claudio → «Todavía no está…», nunca «También quedó»: ' + (v && v.hablar));
  const r = c.vivoRapida_(JUAN, MONACO);
  ok(r && r.hablar && /^Todavía no está/.test(r.hablar), 'y la respuesta rápida de la voz local lo dice ya, sin el modelo');
  const t = c.vivoTurno_(JUAN, { id: 'yo1' }, MONACO, 'calle');
  ok(t && t.vivo === 'pedido para Claudio en curso' && c.guardados.length === 1 && /^Todavía no está/.test(c.guardados[0].texto), 'opProcesar_ (calle): se guarda el hecho en el chat');
  c = caja({ micros: [micro('Claude pregunta')] });
  v = c.vivoEstado_(JUAN, MONACO);
  ok(v && /Todavía no está/.test(v.hablar) && /pregunta/.test(v.hablar) && /PDF o en Word/.test(v.texto), 'con una pregunta de Claudio: «Todavía no» y la pregunta en el chat');
  c = caja({ micros: [micro('listo para unir')] });
  v = c.vivoEstado_(JUAN, MONACO);
  ok(v && /^Casi/.test(v.hablar) && !/^Sí/.test(v.hablar), 'por unir: «Casi», todavía no «quedó»');
  c = caja({ micros: [micro('cerrado')] });
  v = c.vivoEstado_(JUAN, MONACO);
  ok(v && /^Sí, ya quedó «Reporte de Mónaco»/.test(v.hablar), 'terminado de verdad (respondido): ahora sí «ya quedó»');
  c = caja({ micros: [otro] });
  ok(c.vivoEstado_(JUAN, MONACO) === null, 'sin un pedido que coincida (solo una palabra suelta del pedido de otro): no inventa, sigue el camino de siempre');
}
{
  const FISICA = { id: 'mp9', nombre: 'Revisión de Física', estado: 'listo para unir', actualizado: Date.now() - 3 * MIN, ajustes: [{ de: 'juan', texto: 'Revisar la física de la roca de Alma' }] };
  ['¿Qué pasó con la mala calificación del apartamento? Revisa la reseña', 'Alma, ¿qué pasó con la calificación mala que nos dieron en el 1104? revísalo'].forEach(t => {
    const c = caja({ micros: [FISICA] });
    ok(c.vivoEstado_(JUAN, t) === null && c.vivoRapida_(JUAN, t) === null, 'guardia 10-dic: una pregunta de otro tema no se contesta con «Revisión de Física» (palabra común o 4 letras): «' + t + '»');
  });
  const c = caja({ micros: [FISICA] }); const v = c.vivoEstado_(JUAN, '¿Cómo va la revisión de física?');
  ok(v && /^Casi/.test(v.hablar) && /Física/.test(v.hablar), 'su tema de verdad («física») sí se contesta con su estado: ' + (v && v.hablar));
}
{
  const ONB = { id: 'mp10', nombre: 'Preparar el proceso de onboarding', estado: 'unido', actualizado: Date.now() - 28 * 60 * MIN, ajustes: [{ de: 'juan', texto: 'Preparar el proceso de onboarding de asociados' }] };
  ['¿Cómo va el proceso de mi trámite?', '¿Cómo va el proceso?', '¿Qué pasó con el avance del trámite?'].forEach(t => {
    const c = caja({ micros: [ONB] });
    const v = c.vivoEstado_(JUAN, t);
    ok(!(v && /onboarding/.test(v.hablar)), 'guardia 18-dic: «proceso» o «trámite» solos no empatan con «Preparar el proceso de onboarding»: «' + t + '»');
  });
  const c = caja({ micros: [ONB] }); const v = c.vivoEstado_(JUAN, '¿Cómo va lo del onboarding?');
  ok(v && /onboarding/.test(v.hablar), 'su tema de verdad («onboarding») sí se contesta: ' + (v && v.hablar));
}
{
  const RI = { id: 'mp11', nombre: 'Respuestas interactivas', estado: 'unido', actualizado: Date.now() - 65 * 60 * MIN, ajustes: [{ de: 'juan', texto: 'Respuestas interactivas en el chat de Alma' }] };
  ['¿Qué pasó con Rosa Prueba en Brunelo y qué tipo de respuesta necesita?', '¿Qué pasó con la reserva de Rosa? ¿Ya le contestaste?', '¿Cómo va la consulta del huésped de Brunelo?'].forEach(t => {
    const c = caja({ micros: [RI] });
    const v = c.vivoEstado_(JUAN, t), r = c.vivoRapida_(JUAN, t);
    ok(!(v && /interactivas/.test(v.hablar)) && !(r && /interactivas/.test(r.hablar || '')), 'guardia 30-dic: «respuesta» suelta (con un huésped y una propiedad que el pedido no tiene) no empata con «Respuestas interactivas»: «' + t + '»');
  });
  ['¿Cómo va lo de las respuestas interactivas?', '¿Cómo va lo de las respuestas interactivas del chat?'].forEach(t => {
    const c = caja({ micros: [RI] }); const v = c.vivoEstado_(JUAN, t);
    ok(v && /interactivas/.test(v.hablar), 'su tema de verdad («interactivas», también con una palabra de su pedido original) sí se contesta: «' + t + '» → ' + (v && v.hablar));
  });
}
process.exit(fallo);

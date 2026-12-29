/* Prueba con dobles de la salida al huésped (apps-script/salidahuesped.js; 18-nov-2026). Sin Google, Hospitable ni Meta.
   Un huésped de una consulta recibió el razonamiento interno de Alma («El huésped está pidiendo… Según la base de
   conocimiento, ALMA no puede aprobar… la reserva no está confirmada…», «---» y recién la respuesta). Revisa que:
   1. el caso (anonimizado) sale recortado: solo la respuesta que va después del separador;
   2. sin separador ni rótulo no sale nada (ok = false);
   3. los mensajes normales de Alma y del equipo salen sin tocar ni un carácter (también con «---» decorativo);
   4. hosp_ (Hospitable: reservas, consultas y programados) no llama a la red con un texto así y devuelve 422 «bloqueado»,
      y el aviso a Pendientes sale una sola vez; con el recorte, a Hospitable le llega solo la respuesta;
   5. enviarPendiente_ (la cola) deja la fila en «borrador» sin reintentar;
   6. el cableado: waResponder_, adjEnviarWa_ y redesEnviar_ pasan por salidaHuesped_ y nadie más llama a la API de
      Hospitable sin pasar por hosp_.
   7. pensar en voz alta («Wait, I need to reconsider…») no sale, lo parecido sí, y el borrador se reescribe una vez (Decisión 219).
   node .github/salida-huesped.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const SAL = leer('salidahuesped.js'), COD = leer('Código.js');
const sacar = (src, nombre) => { const m = new RegExp('\\nfunction ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + nombre); return m[0]; };

function caja() {
  const avisos = [], llamadas = [], filas = [], logs = [], cache = {};
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp, isNaN, Error,
    CFG: { HOSPITABLE_API: 'https://hosp.test/v2', MAX_INTENTOS: 3 },
    C: { intentos: 7, datos: 10, estado: 6, reservation_id: 2 },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'tok' }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; } }) },
    Utilities: { sleep() {} },
    avisarAdmins_: (asunto, texto, critico) => avisos.push({ asunto, texto, critico }),
    acortarEnTexto_: t => t,
    uf_: (url, opt) => { llamadas.push({ url, body: JSON.parse(opt.payload || '{}').body }); return { getResponseCode: () => 200, getContentText: () => '{}', getHeaders: () => ({}) }; },
    cacheEnvio_() {}, registrarEnvioInq_() {}, s_: x => (x == null ? '' : String(x)),
    hiloConv_: () => ({ code: 200, hilo: [{ tipo: 'guest', created: 'T1' }] }),
    turnoPendiente_: () => ({ pendiente: true, turno: [{ created: 'T1' }] }),
    observar_() {}, avisarSeguimiento_() {}, earlyRegistrar_() {},
    chicoPrometio_: () => { ctx.esperas = (ctx.esperas || 0) + 1; },
    set_: (sh, f, c) => filas.push(Object.assign({ fila: f.fila }, c)),
    log_: (d, t, accion) => logs.push(accion),
    reintentar_: (sh, f, motivo) => filas.push({ fila: f.fila, reintento: motivo })
  };
  vm.createContext(ctx);
  vm.runInContext(SAL + '\n' + fs.readFileSync(path.join(DIR, 'colareproceso.js'), 'utf8') + '\n' + ['hosp_', 'idiomaDe_', 'limpiarSalida_', 'borradorFuera_', 'textoEnviable_', 'enviarCanal_', 'enviarPendiente_'].map(n => sacar(COD, n)).join('\n'), ctx);
  return { ctx, avisos, llamadas, filas, logs };
}

/* El caso del 18-nov, anonimizado (sin nombre, sin propiedad, sin texto real). */
const RESPUESTA = '¡Hola! Con gusto te ayudo. Para apartar el apartamento, toca «Reservar» en nuestro anuncio con tus fechas. Si algo no te deja, escríbenos por aquí y lo vemos.';
const FUGA = 'El huésped está pidiendo que le confirmemos la estadía de esta noche. Según la base de conocimiento, ALMA no puede aprobar ' +
  'reservas ni garantizar fechas, y la reserva no está confirmada todavía. Debo responderle con amabilidad y explicarle cómo reservar.\n\n---\n\n' + RESPUESTA;
const SIN_CORTE = 'El huésped está pidiendo que le confirmemos la estadía de esta noche. Según la base de conocimiento, ALMA no puede aprobar reservas. ' + RESPUESTA;

const { ctx } = caja();
let r = ctx.salidaHuesped_(FUGA);
ok(r.ok && r.recortado && r.texto === RESPUESTA, '1. el caso del 18-nov sale recortado: solo la respuesta después de «---»');
ok(!/hu[eé]sped est[aá]|base de conocimiento|ALMA/.test(r.texto), '1. el recorte no trae nada del análisis');
r = ctx.salidaHuesped_(SIN_CORTE);
ok(!r.ok && !r.texto && r.motivo, '2. sin separador no sale nada (' + r.motivo + ')');
r = ctx.salidaHuesped_('Análisis: el usuario quiere saber si hay parqueo.\nRespuesta al huésped:\nHola, sí: el edificio tiene un parqueo para ti sin costo.');
ok(r.ok && r.recortado && r.texto === 'Hola, sí: el edificio tiene un parqueo para ti sin costo.', '1. con rótulo «Respuesta al huésped:» sale solo lo que sigue');
r = ctx.salidaHuesped_('The guest is asking about late check-out. According to the knowledge base we can offer it until 1 pm.\n---\nHi! Sure, you can check out at 1 pm at no extra cost.');
ok(r.ok && r.texto === 'Hi! Sure, you can check out at 1 pm at no extra cost.', '1. en inglés también se recorta');
r = ctx.salidaHuesped_('<thinking>El huésped pregunta por el WiFi.</thinking>\nHola, la red y la clave están en la tarjeta junto al router.');
ok(r.ok && r.texto === 'Hola, la red y la clave están en la tarjeta junto al router.', '1. un bloque <thinking> se quita');
r = ctx.salidaHuesped_('Análisis previo de la consulta.\n---\nEl huésped está pidiendo descuento; Alma no puede darlo.');
ok(!r.ok, '2. si después del separador sigue el análisis, no sale');

const NORMALES = [
  RESPUESTA,
  '¡Hola, bienvenida! El check-in es desde las 3:00 p. m. y el check-out hasta las 11:00 a. m.\n\n---\n\nCualquier cosa, aquí estoy. Soy Alma, de Spacio AM.',
  'Hola, la reserva no está confirmada todavía en Airbnb: cuando la confirmes te mando los detalles de acceso.',
  'Hi! The apartment has a fully equipped kitchen and a washer. Let me know if you need anything else.',
  'Hola, Alma te ayuda con lo que necesites. El parqueo es el número que te mandamos el día de llegada.',
  'Claro que sí. En la cocina hay caja de herramientas básica por si la necesitas.',
  'Hola, te escribe el equipo de Spacio AM. Ya revisamos el aire acondicionado y quedó funcionando.'
];
NORMALES.forEach((t, i) => { const x = ctx.salidaHuesped_(t); ok(x.ok && !x.recortado && x.texto === t, '3. mensaje normal ' + (i + 1) + ' sale sin tocar'); });

/* 7. Alma pensando en voz alta (27-dic-2026), con textos inventados: «Wait, I need to reconsider…» salía completo. */
const PIENSA = ['Wait, I need to reconsider. The parking answer should be different.', 'Hi! The pool opens at 8.\n\nWait, I need to reconsider this answer.', 'Hmm, the guest already has the parking number.', 'Let me re-evaluate the reply before sending.', 'I should not mention the discount here.', 'Actually, I misread the dates.', 'Let me draft a warm reply for this.',
  'The guest asked about towels and the guest\'s last message is in English.', 'Espera, debo reconsiderar la respuesta.', 'Déjame releer el mensaje antes de contestar.', 'El huésped preguntó por las toallas.', 'O hóspede está perguntando pela piscina.', 'Preciso reavaliar a resposta.'];
PIENSA.forEach((t, i) => { const x = ctx.salidaHuesped_(t); ok(!x.ok && !x.texto, '7. pensar en voz alta ' + (i + 1) + ' no sale: «' + t.slice(0, 40).replace(/\n/g, ' ') + '…»'); });
r = ctx.salidaHuesped_('Wait, I need to reconsider the tone.\n---\nHi! The pool opens at 8 am.'); ok(r.ok && r.texto === 'Hi! The pool opens at 8 am.', '7. con separador, sale solo la respuesta');
['Hold on, let me check with the team and I will get back to you.', 'Please wait, I am sending the details now.', 'Actually, I can confirm the parking is free.', 'Wait for the green light and then open the door.', 'Un momento, voy a revisar con el equipo.', 'Espera a que la luz se ponga verde y abre.', 'Necesito que me confirmes la hora de llegada.',
  'We asked the guest upstairs to lower the volume.', 'Let me know if you need more towels.', 'Um momento, vou verificar com a equipe.', 'According to the house rules, quiet hours start at 10 pm.', 'I need to check the calendar and will write back.', 'Debo avisarte que el elevador está en mantenimiento.'
].forEach((t, i) => { const x = ctx.salidaHuesped_(t); ok(x.ok && x.texto === t, '7. mensaje parecido ' + (i + 1) + ' sí sale: «' + t.slice(0, 40) + '…»'); });
/* El borrador se reescribe una vez: el huésped recibe su respuesta y no un silencio. */
{ const pedidos = [], X = { console, String, Array, Object, RegExp, JSON, Date, Math, CFG: {}, FECHAS_REGLA_: '', CACHE_1H_: null };
  vm.createContext(X); vm.runInContext(SAL + '\n' + leer('direccion.js') + '\n' + sacar(COD, 'idiomaDe_') + sacar(COD, 'redactar_'), X);
  ['weeboBloque_', 'conocimiento_', 'modeloDe_', 'diaSemana_', 'textoCodigos_', 'textoDisponibilidad_', 'redactorSystem_'].forEach(n => { X[n] = () => ''; });
  Object.assign(X, { s_: x => (x == null ? '' : String(x)), cacheGeneral_: k => ({ general: '', propio: k }), extraerFactura_: t => ({ texto: t }), extraerSeguimiento_: t => ({ texto: t }), limpiarSalida_: t => ({ texto: t }), formatearMensaje_: t => t, fugaSinConfirmar_: () => false });
  const corre = (sale, c) => { pedidos.length = 0; const l = sale.slice(); X.claude_ = (m, n, s, u) => { pedidos.push(u); return l.length > 1 ? l.shift() : l[0]; }; return X.redactar_(Object.assign({ texto: '¿a qué hora abre?', nivel: 'VERDE' }, c)); };
  let t = corre(['Wait, I need to reconsider.', 'Abre a las 8.']); ok(t === 'Abre a las 8.' && pedidos.length === 2 && /REESCRIBE_LIMPIO/.test(pedidos[1]), '7. un borrador que piensa en voz alta se reescribe una vez y sale limpio');
  t = corre(['Wait, I need to reconsider.']); ok(pedidos.length === 2 && !ctx.salidaHuesped_(t).ok, '7. si insiste, no hay tercera vuelta y la puerta lo frena');
  t = corre(['La dirección exacta es Calle Inventada 1.', 'No tengo a mano dónde quedó la tarjeta; lo pregunto al equipo.'], { texto: 'solo me indican dónde la puedo encontrar', previos: ['¿Y la tarjeta de acceso?'] });
  ok(pedidos.length === 2 && /tarjeta/.test(t) && /PREGUNTA POR UNA COSA: «tarjeta»/.test(pedidos[0]) && /¿Y la tarjeta de acceso\?/.test(pedidos[0]), '7. preguntó por la tarjeta en su mensaje anterior: el redactor lo ve, y si contesta con la dirección se reescribe'); }
{ const V = {}; vm.createContext(V); const usados = []; Object.assign(V, { console: { error() {} }, String, normTel_: x => String(x), avisarAdmins_: a => usados.push(a), CacheService: { getScriptCache: () => ({ get: () => null, put() {} }) }, acortarEnTexto_: () => { throw new Error('siguió'); } });
  vm.runInContext(SAL + '\n' + sacar(leer('contacto.js'), 'waEnviarAlguien_'), V); const x = V.waEnviarAlguien_('50255550100', PIENSA[0], {}); ok(!x.ok && x.bloqueado === 'razonamiento' && usados.length === 1, '7. un WhatsApp suelto a un número también se frena y avisa');
  let pasa = 0; try { V.waEnviarAlguien_('50255550100', PIENSA[0], { forzarPlantilla: true }); } catch (e) { pasa = /siguió/.test(e.message); } ok(pasa, '7. y un aviso al equipo que cita el texto retenido sí llega');
  pasa = 0; try { V.waEnviarAlguien_('50255550100', 'El huésped pidió toallas para el 101.', {}); } catch (e) { pasa = /siguió/.test(e.message); } ok(pasa, '7. al equipo se le puede decir qué pidió el huésped'); }

/* 4. hosp_: la puerta de Hospitable. */
let k = caja();
let env = k.ctx.hosp_('post', '/reservations/inq:abc-123/messages', { body: SIN_CORTE });
ok(env.code === 422 && env.bloqueado === 'razonamiento' && !k.llamadas.length, '4. hosp_ no llama a Hospitable con razonamiento y devuelve 422 bloqueado');
k.ctx.hosp_('patch', '/scheduled-messages/9', { body: SIN_CORTE });
ok(k.avisos.length === 1 && k.avisos[0].critico === false && /inquiries\/abc-123/.test(k.avisos[0].texto), '4. un solo aviso a Pendientes (sin WhatsApp) aunque el mismo texto se intente por dos caminos');
k.ctx.hosp_('post', '/reservations/r-9/messages', { body: 'Otro caso. ' + SIN_CORTE });
ok(k.avisos.length === 2 && /r-9/.test(k.avisos[1].texto), '4. otro texto sí abre su aviso');
env = k.ctx.hosp_('post', '/inquiries/abc-123/messages', { body: FUGA });
ok(env.code === 200 && k.llamadas.length === 1 && k.llamadas[0].body === RESPUESTA, '4. con el recorte, a Hospitable le llega solo la respuesta');
env = k.ctx.hosp_('post', '/reservations/r-1/messages', { body: NORMALES[1] });
ok(k.llamadas.length === 2 && k.llamadas[1].body === NORMALES[1], '4. un mensaje normal llega a Hospitable igual');
k.ctx.hosp_('get', '/reservations/r-1/messages');
ok(k.llamadas.length === 3, '4. las lecturas no pasan por la revisión');

/* 5. la cola: la fila queda en revisión, sin reintento. */
k = caja();
const fila = { fila: 77, v: [] }; fila.v[6] = 'esperando_envio'; fila.v[10] = JSON.stringify({ resId: 'inq:abc-123', borrador: SIN_CORTE, ultimoGuestAt: 'T1', nivel: 'VERDE', codigo: '' });
k.ctx.enviarPendiente_({}, fila, { toggle: 'ON', modo: 'AUTO' }, [fila]);
k.filas = k.filas.filter(x => x.estado !== 'enviando');   // la marca de antes de mandar (consultas-atrasadas.js)
ok(k.filas.length === 1 && k.filas[0].estado === 'borrador' && !k.filas[0].reintento && !k.llamadas.length, '5. la cola deja la fila en «borrador» sin reintentar y sin mandar');
ok(/RETENIDO/.test(k.logs[0] || ''), '5. el log dice RETENIDO');
ok(k.ctx.esperas === 1, '5. y queda una espera: si nadie le contesta al huésped, la red insiste (Decisión 219)');
k = caja(); k.ctx.hosp_('post', '/reservations/r-7/messages', { body: PIENSA[0] + ' Tu código es 730915# y el PIN 48 21 55.' });
ok(k.avisos.length === 1 && /Wait, I need to reconsider/.test(k.avisos[0].texto) && /••••/.test(k.avisos[0].texto) && !/730915|48 21 55/.test(k.avisos[0].texto), '5. el aviso del texto retenido no lleva el código de la puerta');

/* 6. cableado. */
const fn = (src, n) => sacar(src, n);
ok(/salidaHuesped_\(/.test(fn(COD, 'waResponder_')), '6. waResponder_ (WhatsApp del huésped) pasa por salidaHuesped_');
ok(/salidaHuesped_\(/.test(fn(leer('adjuntos.js'), 'adjEnviarWa_')), '6. adjEnviarWa_ (fotos con texto) pasa por salidaHuesped_');
ok(/salidaHuesped_\(/.test(fn(leer('redesmeta.js'), 'redesEnviar_')), '6. redesEnviar_ (Instagram y Messenger) pasa por salidaHuesped_');
const h = fn(COD, 'hosp_'); ok(h.indexOf('salidaHuesped_(') > 0 && h.indexOf('salidaHuesped_(') < h.indexOf('uf_('), '6. hosp_ revisa antes de llamar a la red');
const fuera = fs.readdirSync(DIR).filter(f => f.endsWith('.js')).filter(f => {
  const s = leer(f).replace(/\nfunction hosp_\([\s\S]*?\n\}/, '');
  return /uf_\(\s*CFG\.HOSPITABLE_API/.test(s);
});
ok(!fuera.length, '6. nadie llama a la API de Hospitable sin hosp_ (usa hosp_ para que la salida se revise)' + (fuera.length ? ': ' + fuera.join(', ') : ''));

/* 8. «No contestar» es una señal, no un texto. Textos inventados. Decisión 224 (docs/decisiones/224-no-contestar-es-una-senal.md) */
const EXPLICA = ['No hay nada nuevo que responder aquí, el huésped solo está agradeciendo.', 'There is nothing new to add here, they are just acknowledging.', 'No hay nada que contestar.', 'No hace falta responderle, ya quedó resuelto.', 'No es necesario responder porque ya se despidió.', 'No es necesario responder.', 'El huésped solo agradeció la ayuda.',
  'La huésped se despidió.', 'Es solo un acuse de recibo.', 'Guardo silencio.', 'No hay información nueva ni pregunta.', 'No voy a responder.', 'No new question here.', 'No reply needed.', 'No response is needed since they only said thanks.', "I don't need to reply to this.", 'They are just saying thank you.', 'This is just an acknowledgment.',
  'The guest is simply thanking us.', 'The huésped said thanks.', "There's no new information or question.", 'There is nothing to respond to.', 'There are no open questions in this message.', 'Não há nada novo para responder.', 'Que tengas buen viaje. SIN_RESPUESTA',
  'Não é necessário responder, o hóspede só agradeceu.', 'O hóspede apenas agradeceu.', 'No response necessary, guest only said thank you.', 'Guest is only thanking us.', 'Solo agradece, no respondo.', 'Nothing new to add here. The previous message already covered their question about parking.', 'No hay preguntas nuevas, el huésped confirmó la hora.', 'Nothing to add.', 'No answer.', 'Es un simple agradecimiento, no requiere acción.'];
EXPLICA.forEach(t => { const x = ctx.salidaHuesped_(t); ok(!x.ok && !x.texto, '8. explicar por qué no contesta no sale: «' + t.slice(0, 50) + '»'); });
const PARECEN = ['Este es un mensaje automático, no es necesario responder.', 'No es necesario responder a este mensaje.', 'No hace falta que respondas, solo era para avisarte.', 'No reply needed from you, just sharing the details.', 'No reply needed, enjoy your evening!', "There's nothing else to add to the registration form.", 'No hay nada más que agregar al formulario, quedó completo.',
  'El huésped anterior ya salió y estamos limpiando.', 'El huésped está terminando de salir; tu apartamento queda listo a las 3.', 'We have no new information yet about your request.', 'Te pedimos guardar silencio después de las 10 de la noche.', 'Perdona que te quedaras sin respuesta anoche, ya estamos contigo.', 'Sorry you were left with no response last night.', '¡Con gusto! Que disfrutes tu estadía.',
  'No tienes que responder ahora, tómate tu tiempo.', 'No hay ninguna duda de que te va a gustar.', 'The guest book is just next to the door.', 'Gracias a ti por avisar. Buen viaje.', "You're welcome! Enjoy your stay.", 'It is just a five minute walk.', "It's only a thank-you gift from us, enjoy the coffee.", 'No hay más solicitudes pendientes: tu registro está completo.', 'No necesitas responder nada en la puerta, solo entra.', 'Este mensaje no requiere respuesta.', 'Es solo un agradecimiento por quedarte con nosotros.', 'This is just a thank-you note from the team.', 'No hay solicitudes pendientes en tu reserva.', 'This is just a courtesy message before your arrival.',
  'Hola, no hay preguntas nuevas del equipo, todo listo para tu llegada.', 'No new messages or requests from the building yet.', "There's nothing else to answer, you're all set.", 'Mejor no contestar al número anterior, usa este chat.', 'No answer from the building yet, I will write again soon.', 'Tu registro no requiere acción de tu parte.', "I won't answer the phone while driving, I'll text you soon.", 'Prefiero no contestar sin confirmarlo con el equipo: ya pregunté.'];
PARECEN.forEach(t => { const x = ctx.salidaHuesped_(t); ok(x.ok && x.texto === t && ctx.textoEnviable_(t) && ctx.limpiarSalida_(t).texto === t, '8. mensaje normal sale igual: «' + t.slice(0, 50) + '»' + (x.motivo ? ' · ' + x.motivo : '')); });
{ const L = ctx.limpiarSalida_, calla = ['SIN_RESPUESTA', 'sin_respuesta.', 'SIN RESPUESTA', 'Sin respuesta', '[NO_REPLY]', 'No reply.', 'SIN_RESPUESTA — No hay nada nuevo que responder.', 'El huésped solo está agradeciendo.\n\nSIN_RESPUESTA', 'NO_RESPONSE: they are just acknowledging the message.'];
  ok(calla.every(t => { const x = L(t); return x.silencio && !x.texto && !x.mezcla; }), '8. la señal sola, o con su explicación, es silencio y no deja texto');
  ok(['La piscina abre de 7 a 21 horas.\nEl huésped pregunta por la piscina.\nSIN_RESPUESTA', 'No tengo el dato; debe verlo el equipo. SIN_RESPUESTA', 'Sí. SIN_RESPUESTA', 'No voy a responder porque no tengo el dato. SIN_RESPUESTA'].every(t => { const x = L(t); return x.mezcla && !x.silencio && x.texto; }), '8. la señal con cualquier otra cosa no es silencio');
  const m = L('¡Buen viaje, gracias por quedarte!\nSIN_RESPUESTA'); ok(m.mezcla && !m.silencio && m.texto === '¡Buen viaje, gracias por quedarte!', '8. la señal junto a un mensaje de verdad queda marcada como mezcla'); }
/* A quien pide algo no se le calla. */
{ const g = { console }; vm.createContext(g); vm.runInContext(SAL + '\n' + leer('agentechico.js'), g); const pide = t => g.calladoPide_({ texto: t, nivel: 'VERDE' });
  ['necesito toallas', 'no hay agua', 'mándame la clave del wifi', 'dime dónde parqueo', 'need more towels please', 'no puedo entrar', 'quisiera salir más tarde', 'me pueden ayudar con la tele', 'preciso de toalhas', 'explícame cómo llegar'].forEach(t => ok(pide(t), '8. pide algo: «' + t + '»'));
  ['ok, vamos para allá', 'Perfecto, gracias', 'ya llegamos', 'No necesito nada, gracias', 'Hola', 'Thank you!', 'ya salimos, todo bien'].forEach(t => ok(!pide(t), '8. no pide nada: «' + t + '»')); }
/* La puerta: el idioma, y la mezcla. */
{ const ES = 'Hola, la piscina abre de las siete a las nueve y la toalla está en el baño para que la uses.', EN = 'Hi, the pool is open from seven to nine and there are towels in the bathroom for you.', sale = (d, t) => { const q = caja(), e = q.ctx.enviarCanal_(Object.assign({ resId: 'r-1', cola: true, idioma: 'es' }, d), t); return { e, n: q.llamadas.length, q }; };
  let x = sale({ texto: 'hola, ¿a qué hora abre la piscina?' }, EN); ok(x.e.code === 422 && !x.n && x.q.avisos.length === 1 && /otro idioma/.test(x.q.avisos[0].asunto), '8. escribió en español y la respuesta va en inglés: no sale y avisa al equipo');
  x = sale({ texto: 'hi, what time is the pool open?', idioma: 'en' }, ES); ok(x.e.code === 422 && !x.n, '8. y al revés, igual');
  ok(sale({ texto: 'hola, ¿a qué hora abre la piscina?' }, ES).n === 1 && sale({ texto: 'hi, what time is the pool open?', idioma: 'en' }, EN).n === 1, '8. en su idioma, sale');
  ok(sale({ texto: 'hola, ¿me lo puedes mandar en inglés?' }, EN).n === 1, '8. si pide el otro idioma, sale'); ok(sale({ texto: 'hola, ¿a qué hora abre la piscina?' }, ES + '\n\n' + EN).n === 1, '8. un mensaje en los dos idiomas sale');
  ok(sale({ texto: 'ok' }, EN).n === 1 && sale({ texto: 'hola, ¿a qué hora abre?', cola: false }, EN).n === 1, '8. sin señal clara, o si lo escribe una persona del equipo, sale');
  ok(sale({ texto: 'hola, ¿cuál es la dirección?' }, 'The Garden Suites, 5a Avenida 1-23').n === 1, '8. una dirección con nombre en inglés sale');
  x = sale({ texto: 'gracias' }, '¡Buen viaje, gracias por quedarte!\nSIN_RESPUESTA'); ok(x.e.code === 422 && !x.n && x.q.avisos.length === 1, '8. la señal mezclada con un mensaje no sale: queda para el equipo'); }
/* Los otros caminos hacia una persona. */
[['agente.js', 'encargoEntrante_'], ['agente.js', 'correoSimple_'], ['correohilo.js', 'correoResponderEnviar_'], ['contacto.js', 'personalEnviar_']].forEach(([f, n]) => ok(/salidaSueltaMal_\(/.test(fn(leer(f), n)), '8. ' + n + ' revisa el texto antes de mandar'));
ok((leer('contacto.js').match(/salidaSueltaMal_\(/g) || []).length === 2, '8. la respuesta de un encargo personal también se revisa');
ok(ctx.salidaSueltaMal_(PIENSA[0]) && ctx.salidaSueltaMal_('SIN_RESPUESTA') && ctx.salidaSueltaMal_(EXPLICA[0], true) && !ctx.salidaSueltaMal_('El huésped pidió toallas para el 101.') && !ctx.salidaSueltaMal_('Buenas tardes, te confirmo la reunión del lunes.', true), '8. un correo o un encargo: ni pensar en voz alta ni marcadores; hablar del huésped sí se vale');
ok(/salidaSueltaMal_\(t, true\)/.test(leer('correo.js')) && /row\.sola === 'si' && !malo/.test(leer('correo.js')), '8. la respuesta sola de un correo: si no pasa, queda de borrador');
/* El conteo de lo ya enviado: solo números. */
{ const q = caja().ctx, dia = '2026-12-20 10:00', T = [['fecha', 'accion', 'respuesta', 'pregunta', 'huesped'], [dia, 'ENVIADO al huésped', EXPLICA[0], 'gracias', 'Persona Inventada'], [dia, 'ENVIADO al huésped', RESPUESTA, 'hola', 'Persona Inventada'], [dia, 'RETENIDO', EXPLICA[1], '', ''], ['2020-01-01 10:00', 'ENVIADO al huésped', EXPLICA[1], '', '']];
  q.CFG.TAB_LOG = 'x'; q.respConteoDia_ = v => String(v).slice(0, 10); q.Utilities.formatDate = () => '2026-12-01'; q.hoja_ = () => ({ getLastRow: () => T.length, getLastColumn: () => 5, getRange: (f, c, a, b) => ({ getValues: () => T.slice(f - 1, f - 1 + a).map(v => v.slice(c - 1, c - 1 + b)) }) });
  const y = q.salidasRevisar_(30); ok(y.revisadas === 2 && y.detendria === 1 && y.filas.join() === '2' && y.por_dia['2026-12-20'] === 1, '8. el conteo mira solo lo enviado en esos días y dice cuántos y en qué fila');
  ok(!/Persona|agradeciendo|gracias/.test(JSON.stringify(y)), '8. el conteo no trae textos ni nombres'); }

if (fallo) process.exit(1);
console.log('OK salida al huésped');

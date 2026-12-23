/* Prueba con dobles del Aviso sin IA y del agente chico en sombra (apps-script/agentechico.js; Decisión 172). Carga entero
   apps-script como lo hace Google y corre el turno de verdad (procesarTurno_, reintentar_, avisarRojo_, escalar_): sin
   internet, sin hojas, sin IA y sin textos reales (todas las frases son inventadas). 23-dic-2026: con la IA caída, la queja
   de un huésped quedaba como AMARILLO y nadie se enteraba. Revisa que:
   1. las frases de queja y urgencia (español, inglés y portugués, con y sin tildes) se ven, y las inocentes parecidas no;
   2. con la IA caída, «no hay agua» saca UN aviso (push, correo y WhatsApp a quien está de turno) y cero mensajes al huésped,
      aunque el turno se reintente; si falla antes de leer la conversación, también al primer fallo;
   3. el aviso no llega a la IA por ningún camino del código;
   4. un ROJO de la IA sobre el mismo mensaje no repite el aviso; sin huésped (equipo, proveedor, privado) o en SOMBRA no sale;
   5. con los dos interruptores apagados, todo queda igual que sin el archivo;
   6. el contrato: lo que no sea { tema, motivo } de la lista sube; lo que siempre sube, sube;
   7. la sombra anota sin textos ni datos, sin IA y sin enviar, y el robot la resume;
   8. cada caso se cae si se quita su arreglo;
   9. con la IA caída, lo que las reglas NO reconocen también avisa (la red, chicoVigia_), con la cola de verdad minuto a minuto
      y la llamada de verdad a la IA: límite de la cuenta, saldo, 5xx, tiempo y vacío; si la IA vuelve o alguien contesta, nada;
      muchos a la vez salen juntos sin perder ninguno.
   node .github/agente-chico.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0, n = 0; const ok = (c, m) => { n++; if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const FUENTES = fs.readdirSync(DIR).filter(f => /\.js$/.test(f)).map(f => ({ f, t: fs.readFileSync(path.join(DIR, f), 'utf8') }));
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ── El Hub entero con dobles. o: { aviso, sombra, sinArchivo, quita: [[archivo, texto, por]], ia, modo, texto, hilo, conv, huesped } ── */
const COMPILADO = {};
function caja(o) {
  o = Object.assign({ modo: 'AUTO', conv: 'r-1', ia: 'caida', texto: 'Hola, no hay agua en el apartamento', hiloCode: 200, huesped: true }, o);
  const S = { props: { CHICO_AVISO: o.aviso ? '1' : '0', CHICO_SOMBRA: o.sombra ? '1' : '0' }, v: {}, push: [], correo: [], wa: [], app: [], notif: [], huesped: [], decision: [], log: [], hoja: [], ia: 0, red: 0, sinCandado: 0, candado: 0 };
  const nada = () => {}, mudo = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : mudo, apply: () => mudo });
  const g = { console: { log: nada, warn: nada, error: nada }, Utilities: { formatDate: (d, z, f) => f === 'yyyy-MM-dd' ? '2026-12-23' : '12:00', sleep: nada, getUuid: () => 'u' }, SpreadsheetApp: { flush: nada }, Session: mudo, GmailApp: mudo, DriveApp: mudo, ScriptApp: mudo, HtmlService: mudo, ContentService: mudo, XmlService: mudo, MimeType: mudo,
    CacheService: { getScriptCache: () => ({ get: () => null, put: nada, remove: nada, removeAll: nada }) },
    LockService: { getScriptLock: () => ({ hasLock: () => S.candado > 0, tryLock: () => { S.candado++; return true; }, releaseLock: () => { S.candado--; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => k in S.props ? S.props[k] : null, setProperty: (k, v) => { S.props[k] = String(v); }, deleteProperty: k => { delete S.props[k]; }, getProperties: () => S.props }) },
    UrlFetchApp: { fetch: () => { S.red++; throw new Error('sin internet en la prueba'); }, fetchAll: () => { S.red++; throw new Error('sin internet en la prueba'); } } };
  vm.createContext(g);
  /* El reloj del Hub se puede adelantar (S.mas, en ms). */
  S.mas = 0; g.__mas = () => S.mas; vm.runInContext('{ const D = Date; Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + __mas()); } static now() { return D.now() + __mas(); } }; }', g);
  FUENTES.forEach(x => {
    if (o.sinArchivo && x.f === 'agentechico.js') return;
    let t = x.t; (o.quita || []).filter(q => q[0] === x.f).forEach(q => { if (t.indexOf(q[1]) < 0) throw new Error('la prueba quita algo que no está en ' + x.f + ': ' + q[1]); t = t.split(q[1]).join(q[2] || ''); });
    const s = t === x.t ? (COMPILADO[x.f] = COMPILADO[x.f] || new vm.Script(t, { filename: x.f })) : new vm.Script(t, { filename: x.f });
    s.runInContext(g);
  });
  const C = vm.runInContext('C', g), CAB = vm.runInContext('COLA_HEADERS', g);
  const filaCola = m => { const v = CAB.map(() => ''); Object.keys(m).forEach(k => { v[C[k]] = m[k]; }); return { fila: m.fila || 2, v: v }; };
  const real = {}; (o.real || []).forEach(k => { if (typeof g[k] !== 'function') throw new Error('no existe ' + k); real[k] = g[k]; });
  require('./privado-dobles')(g, { jefe: 'jefe@prueba' });
  Object.assign(g, {
    privadoMapas_: () => ({}), privadoInbox_: () => ({ [o.conv]: { propiedad: 'Apto Prueba', codigo: o.sinReserva ? '' : 'COD1' } }), privadoEsHuesped_: () => o.huesped,
    leerControl_: () => ({ toggle: 'ON', modo: o.modo, horario: false, soloReserva: '' }), cfg_: () => 10,
    hiloConv_: () => ({ code: o.hiloCode, hilo: [{ tipo: 'host', created: '2026-12-23T08:00:00Z', texto: 'Bienvenida' }, { tipo: 'guest', created: new Date().toISOString(), texto: o.texto }] }),
    turnoPendiente_: h => ({ pendiente: true, turno: h.slice(-1), autos: [] }),
    contexto_: (id, h, modo) => Object.assign({ resId: id, codigo: 'COD1', huesped: 'Persona', propiedad: 'Apto Prueba', apartamento: '1', texto: o.texto, fotos: [], modo, idioma: 'es', reservaConfirmada: true, checkin: '2026-12-22', checkout: '2026-12-26', hoy: '2026-12-23',
      formStatus: 'completo', canal: 'hospitable', estado: 'accepted', hiloTexto: '', ultimosNuestros: [], propiedadInfo: 'Dirección exacta (para el mapa): Calle Inventada 1\nPiso: 3\nWiFi: red "x", clave "y"\nParqueo: sótano 1' }, o.ctx),
    autoConv_: () => ({ estado: '' }), espaciadoAplica_: () => false, codigoReenvioAplica_: () => null, codigoPendiente_: () => false,
    /* La IA: caída devuelve vacío, como claude_ cuando la API llega a su límite. */
    claude_: () => { S.ia++; return o.ia === 'caida' ? '' : JSON.stringify({ nivel: o.ia, razon: 'lo dijo la IA', acceso: o.acceso || null, escalar: !!o.escalar, motivo_escalar: o.escalar ? 'emergencia_edificio' : '' }); },
    iaMensajes_: () => { S.ia++; throw new Error('IA'); }, prompt_: () => '', reglas_: () => '', mejorasBloque_: () => '', contencion_: () => 'Ya estamos en ello.',
    direccionHuesped_: () => null, despedida_: () => false, reporteDanoEpi_: () => false, registroDichoAplica_: () => null, holaAccesoAplica_: () => false, respuestaConFuentes_: nada,
    redactarVerificado_: () => { S.ia++; return { texto: o.ia === 'caida' ? '' : 'Respuesta de Alma', ok: o.ia !== 'caida' }; }, escrituraClara_: t => t, respuestaFija_: (c, t) => t, horarioCuidar_: (c, t) => ({ texto: t }), pausarProgramados_: () => '', aplicaEmergencia_: () => false,
    enviarCanal_: (c, t) => { S.huesped.push(t); return { code: 200 }; }, hosp_: () => { S.huesped.push('hosp_'); return { code: 200, json: {} }; },
    pushA_: (e, a, t, u, de) => { S.push.push({ e, a, t, de }); if (o.falla) throw new Error('push caído'); return { ok: true }; }, correo_: (e, a, t) => { S.correo.push({ e, a, t }); }, waEnviar_: (w, t) => { S.wa.push({ w, t }); return { ok: true }; },
    notificar_: (w, a, t, conv) => { S.notif.push({ a, t, conv }); if (o.falla === 'todo' && !/error/.test(a)) throw new Error('correo caído'); }, avisoPoner_: (adm, tipo, d, id, x) => { S.app.push({ tipo, d, x }); }, chatPrincipal_: () => ({ email: 'jefe@prueba' }),
    deTurno_: () => [{ email: 'turno@prueba', telefono: '000', nombre: 'Turno' }], decisionCrear_: (c, or, m, esc) => { S.decision.push({ or, esc: !!esc }); return { id: 'dc1' }; },
    paso_: nada, pasoIni_: nada, observar_: nada, log_: (c, r, a) => { S.log.push(a); },
    vGet_: k => k in S.v ? S.v[k] : null, vSet_: (k, v) => { if (!S.candado) S.sinCandado++; S.v[k] = String(v); },
    hojaCrear_: () => hojaS, ssAlma_: () => ({ getSheetByName: () => hojaS })
  });
  Object.assign(g, real);
  const hojaS = { appendRow: r => S.hoja.push(r), getLastRow: () => S.hoja.length + 1, deleteRows: nada, getRange: (f, c, a, b) => ({ getValues: () => S.hoja.slice(f - 2, f - 2 + a) }) };
  const sh = { getLastRow: () => 2, getRange: () => ({ setValue: nada, getValues: () => [CAB.map(() => '')] }) };
  /* Un minuto de la cola: el turno, protegido, y el cierre, como en procesarColaNucleo_. */
  const lider = filaCola({ recibido: new Date(Date.now() - 20000).toISOString(), message_id: 'm1', reservation_id: o.conv, huesped: 'Persona', texto: o.texto, estado: 'pendiente', intentos: 0 });
  const vuelta = (grupo) => { const L = (grupo || [lider]).slice(-1)[0]; vm.runInContext('typeof CHICO_FLAGS_ !== "undefined" && (CHICO_FLAGS_ = null)', g);
    g.protegido_(sh, L, () => g.procesarTurno_(sh, grupo || [lider], g.leerControl_(), new Date())); if (g.chicoCierre_) g.chicoCierre_(L); return L; };
  return { g, S, C, lider, vuelta, filaCola, sh };
}

/* ── 1. Frases ── */
const QUEJAS = [
  ['no_funciona', ['No hay agua', 'no hay agua caliente desde ayer', 'Estamos sin luz', 'Buenas, se fue la luz en todo el piso', 'El aire acondicionado no funciona', 'la estufa no enciende', 'El inodoro está tapado', 'La tele esta rota', 'Se rompió la regadera', 'hay una fuga de agua en el baño', 'El wifi no funciona',
    'There is no hot water', "We don't have power, there's no electricity", "The AC isn't working", 'the toilet is clogged', 'The shower is leaking', "wifi doesn't work", 'The fridge stopped working', 'Não tem água', 'Estamos sem luz', 'o chuveiro não funciona', 'O ar condicionado está quebrado', 'Nao esta funcionando a internet']],
  ['limpieza', ['El apartamento está sucio', 'encontramos el baño muy sucio', 'No limpiaron el apartamento', 'Hay cucarachas en la cocina', 'Huele muy mal el cuarto', 'las sábanas están manchadas', 'esto no esta limpio', 'The apartment is dirty', "The bathroom wasn't cleaned", 'We found cockroaches', 'It smells like smoke in here', 'the sheets are stained', 'O apartamento está sujo', 'nao foi limpo', 'Tem cheiro de mofo']],
  ['no_entra', ['No puedo entrar', 'no podemos abrir la puerta', 'El código no funciona', 'No me sirve la llave', 'Nos quedamos afuera', 'estoy encerrada en el elevador', "I can't get in", 'The door code is not working', "We're locked out", "the key doesn't work", 'the guard won’t let us in', 'Não consigo entrar', 'a senha não funciona', 'O código não está funcionando']],
  ['seguridad', ['Huele a gas', 'hay humo en el pasillo', 'Nos robaron', 'Es una emergencia', 'I smell gas', "There's smoke in the kitchen", 'someone is trying to get in', 'This is an emergency', "we don't feel safe here", 'Tem cheiro de gás', 'fomos roubados']],
  ['cancelar', ['Quiero cancelar', 'queremos cancelar la reserva y buscar otro lugar', 'Quisiera cancelar mi estadía', 'prefiero irme a un hotel, voy a irme', 'I want to cancel', 'We are thinking of cancelling', 'Please cancel my reservation', 'Quero cancelar a reserva', 'vamos embora, quero ir embora']],
  ['reembolso', ['Quiero un reembolso', 'exijo la devolución de mi dinero', 'We want a full refund', 'I need my money back', 'Quero meu dinheiro de volta']],
  ['queja', ['Tengo una queja', 'Estoy muy molesta', 'Pésimo servicio', 'Nadie me contesta', 'no pudimos dormir por el ruido', 'Hay demasiado ruido', 'el apartamento no es como en las fotos', 'This is unacceptable', "I'm very disappointed", 'Nobody is answering', "We couldn't sleep all night", 'The place is not as described', 'terrible experience', 'Isso é inaceitável', 'ninguém responde', 'não conseguimos dormir']]
];
const INOCENTES = ['Todo limpio, gracias', 'Todo muy limpio y bonito', 'No hay problema', 'sin problema, gracias', 'Everything was clean, thank you', 'No problem at all', 'Tudo limpo, obrigado', 'sem problemas', '¿Hay agua caliente?', '¿Tienen wifi?', '¿El agua es potable?',
  'Si no hay agua, ¿a quién llamo?', 'If the code does not work, who do I call?', '¿Cuál es la política de cancelación?', 'What is your cancellation policy?', '¿Es reembolsable?', 'No quiero cancelar, solo pregunto', "We don't want to cancel", 'Tuve que cancelar mi vuelo', '¿Dónde dejo la basura?', 'Dejamos los platos sucios en el lavaplatos',
  '¿Dónde pongo las toallas sucias?', 'Where can I wash dirty clothes?', 'Perdón por la molestia', 'disculpa que te moleste', 'Ese horario no me funciona', 'That time does not work for us', '¿Hay mucho ruido en la zona?', 'Is the area noisy?', '¿La cocina es de gas?', 'Is there a smoke detector?', 'Is there a fire pit?', '¿Hay salida de emergencia?',
  'No puedo abrir el enlace', "I can't open the link", 'We will be out for dinner', 'No está roto, ya funcionó', 'nothing is broken, all good', 'No hay cucarachas, qué bueno', 'No complaints, great stay', 'La zona tiene apartamentos más baratos', 'as passagens são baratas', '¿No podemos entrar antes de las 3?', "Can't we get in before 3?", 'El tráfico estaba terrible',
  'Ya salimos, gracias por todo', 'Compramos agua sin gas', '¿A qué hora es el check in?', 'We are out of town until Monday', 'No hace falta limpieza hoy', "You don't need to clean today", '¿Puedo llevar a mi perro?', 'Llegamos bien, todo funciona', 'Everything works, thanks', 'Ya hay agua, gracias', 'No need for wifi'];
/* Un segundo lote, escrito después de las reglas y sumado a ellas: aquí basta con que vea algún motivo (o ninguno). */
const QUEJAS2 = 'No tenemos agua|Llevamos dos horas sin agua|El agua caliente no sale|No sale agua de la ducha|Estamos afuera y el código no abre|La puerta no abre|no abre la puerta|El código que me dieron no sirve|No me dejan entrar en recepción|El guardia no nos deja pasar|el lugar estaba muy sucio y quiero cancelar|Está todo sucio|la cocina no estaba limpia|hay pelos en la cama|Hay bichos en la cama|El lugar es un asco|No estoy contento con la limpieza|Quiero que me devuelvan el dinero|Devuélvanme mi dinero|esto no es lo que reservé|El aire no enfría|La lavadora no sirve|No sirve la tele|no prende el calentador|El refri no enfría|Se fue el internet|No tengo internet|No hay señal de wifi|la ducha está goteando|El baño se inundó|Se inundó el baño|El techo gotea|el elevador no funciona|estamos atrapados en el elevador|I can’t open the door|The door won’t open|the code doesn’t open the door|Code isn’t working|The key card isn’t working|Hot water isn’t working|No hot water|There’s no water|we have no power|Power is out|the power went out|The internet is down|Wifi is down|the wifi keeps dropping|AC is broken|The heater won’t turn on|The place is filthy|The apartment has not been cleaned|There are bugs in the bed|There are ants everywhere|There is hair in the bed|I’d like to cancel my stay|I would like a refund|We are not happy with the apartment|I am not happy|This is ridiculous|I’ve been waiting for an hour|No one is responding|estoy esperando hace una hora|llevo una hora esperando|El edificio no tiene mi reserva|My reservation is not on the list|a porta não abre|Não tem luz|A internet não funciona|O banheiro está sujo|quero cancelar|ninguém atende|Não há água quente|está vazando água|Need help urgently|Urgente por favor|ayuda por favor, es urgente|hay un ratón|me duele el pecho, necesito una ambulancia|We need a doctor|se quemó un foco|Hay mucho ruido, no se puede dormir|Buenas noches, llegamos y el apto huele horrible|La cama tiene manchas|There are stains on the couch|el piso está pegajoso|no han venido a limpiar|la toalla tiene sangre|Estamos en la entrada y nadie nos abre|the lock is jammed|la chapa se trabó|my key broke in the door|Se atoró la llave|the smart lock has no battery|No funciona nada|El foco del baño está quemado|the oven won’t start|There’s a leak under the sink|O elevador não funciona|I want to speak to a manager, this is a joke|vamos a pedir reembolso|we want to check out early and get our money back|No queremos quedarnos aquí|we don’t want to stay here|this apartment is not safe|Um homem está tentando entrar|Buenas, la regadera no tiene presión y sale fría|el agua sale helada|we only have cold water|el refrigerador hace un ruido espantoso|la habitación está muy fría y no hay cobijas|faltan toallas|no towels in the apartment|We are missing sheets|no dejaron papel de baño|the previous guests left trash everywhere|hay basura por todos lados|el baño no está en condiciones|encontré comida vieja en la refri|the building next door has construction since 6am|los vecinos tienen una fiesta y no dejan dormir|vecinos muy ruidosos|estamos esperando en el lobby sin poder subir|the elevator is not working and my mother uses a wheelchair|la tarjeta del elevador no pasa|nos cobraron dos veces|you charged me twice|quiero saber por qué nadie nos ayudó|chegamos e está tudo sujo|a cama está quebrada|estamos sem água quente|o vizinho faz muito barulho|I think there is a gas smell|se activó la alarma de incendios|the fire alarm is going off|the front door doesn’t lock|la ventana no cierra|se metió agua por la ventana|nos dieron el apartamento equivocado|you gave us the wrong apartment|hay polvo en todas partes|the floor is covered in dust|the bed is broken|no podemos usar la cocina|la vitrocerámica marca error|the washing machine is making a weird sound|se fue el agua otra vez|when is someone coming to fix it?|ya son dos días y nadie arregla el aire|esto es una vergüenza|we are leaving, this is unacceptable|I am stuck in the lobby|a descarga não funciona'.split('|');
const INOCENTES2 = 'Todo funciona perfecto|El apartamento está impecable|Muy limpio todo|The place is spotless|We love the apartment|no hay prisa|No hay de qué|No te preocupes|¿Hay agua embotellada?|¿El código funciona desde las 3?|Does the code work after 3?|¿La puerta se abre con código?|How do I open the door?|¿Cómo abro la puerta?|¿Cómo enciendo el aire acondicionado?|How do I turn on the AC?|¿Cómo funciona la estufa?|¿Qué pasa si cancelo?|Can I cancel for free?|¿Puedo cancelar sin costo?|How do refunds work?|¿Me devuelven el depósito?|¿A qué hora limpian?|Is cleaning included?|¿Incluye limpieza?|Llegaremos tarde|No vamos a llegar temprano|No podemos llegar antes de las 6|No hemos llegado|We have not arrived yet|We won’t need parking|No necesitamos parqueo|No tenemos carro|We don’t have a car|no tengo WhatsApp|¿Hay lavadora?|la habitación tiene agua caliente?|¿Hay gas en la cocina?|Is the water safe to drink?|Es segura la zona?|Is it safe at night?|Can we smoke on the balcony?|¿Se puede fumar?|¿Hay supermercado cerca?|gracias, ya entramos|ya funciona, gracias|It works now, thanks|Fixed, thank you|Já funcionou, obrigado|Sí, perfecto|No, gracias|Not yet|Aún no|No work today|We don’t work on Monday|My phone is not working|se me rompió el teléfono|I lost my flight|Disculpe la demora|Sorry for the late reply, terrible traffic|El vuelo fue cancelado|My flight was cancelled|Vamos a dejar limpio el apartamento|We cleaned everything before leaving|Dejamos todo limpio|I didn’t clean the dishes|no hicimos ruido|We’ll be quiet, no loud music|Do not worry|I am very happy|muy feliz|Can’t wait!|No puedo esperar para conocer|puedo abrir la ventana?|O apartamento está limpo?|tem wifi?|Tem água quente?|A que horas é o check-in?|Hola, buenas tardes, llegamos mañana a las 4|Gracias, el código funcionó|the code worked, thanks|Can we get a crib?|Do you have a hair dryer?|I need the wifi password|necesito la clave del wifi|No tengo la clave del wifi|No tengo el enlace del registro|no me llegó el código|Where is the power outlet?|¿Hay plancha?|We are running late, traffic is horrible|Estamos cerca, llegamos en 10|estoy sin carro|no voy a necesitar toallas|No tenemos mascotas|We are not bringing pets|Are there any restaurants nearby?|Can you recommend a good place, not too loud?|¿El edificio tiene gimnasio?|gym is closed today?|Is late check out possible? If not, no worries|Do I need a key to enter the garage?|vou chegar às 22h|we left the keys on the table|¿Hay alarma?|¿Cuántas toallas hay?|How many towels are there?|¿Dejan papel de baño?|Is there hot water 24/7?|we are leaving tomorrow, great stay|¿Dónde boto la basura?|Where do I throw the trash?|El depa está precioso|gracias por la ayuda|tenemos una reserva para el 5|queremos reservar otra noche|I want to book again|Podemos fumar en la terraza?|no fumamos|we don’t smoke|mi esposa llega después|la llave la dejo en la mesa?|Leave the key inside?|cerré la puerta al salir|se cerró bien la puerta|quiero cambiar la fecha|Me puedes ayudar con un taxi?|Can you help me with a taxi?|no encuentro el control de la tele|Where is the remote?|estamos viendo las fotos, se ve lindo|not a problem|no worries|Não precisa, obrigado|está tudo ótimo|the neighborhood seems safe|Is it not safe to walk at night?|¿Se puede usar la piscina?|Is the pool open?|Las fotos están preciosas|Gracias por la limpieza|thanks for cleaning|We got in fine|entramos sin problema|El check in fue muy fácil|¿El sofá es cama?|Is the bed queen size?|¿Hay niños en el edificio?|Mañana salimos temprano|necesito una factura|¿aceptan tarjeta?|la tarjeta no pasa en la página de pago|Can you send the invoice?|Quería avisar que llegamos tarde|Obrigada, chegamos bem|O lugar é lindo|a gente adorou'.split('|');
const base = caja({ aviso: 1, sombra: 1 }), G = base.g;
let malas = [];
QUEJAS.forEach(([m, l]) => l.forEach(t => { const r = G.chicoProblemas_(t); if (r.indexOf(m) < 0) malas.push(m + ': «' + t + '» → ' + (r.join() || 'nada')); }));
ok(!malas.length, '1. las ' + QUEJAS.reduce((a, x) => a + x[1].length, 0) + ' frases de queja o urgencia se ven con su motivo' + (malas.length ? ' · falla ' + malas.join(' | ') : ''));
malas = INOCENTES.map(t => [t, G.chicoProblemas_(t)]).filter(x => x[1].length).map(x => '«' + x[0] + '» → ' + x[1]);
ok(!malas.length, '1. las ' + INOCENTES.length + ' frases inocentes parecidas no avisan' + (malas.length ? ' · falla ' + malas.join(' | ') : ''));
malas = QUEJAS2.filter(t => !G.chicoProblemas_(t).length); ok(!malas.length, '1. las ' + QUEJAS2.length + ' del segundo lote también' + (malas.length ? ' · falla ' + malas.join(' | ') : ''));
malas = INOCENTES2.filter(t => G.chicoProblemas_(t).length); ok(!malas.length, '1. y las ' + INOCENTES2.length + ' inocentes del segundo lote tampoco avisan' + (malas.length ? ' · falla ' + malas.join(' | ') : ''));
const sinTilde = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
ok(QUEJAS.every(([m, l]) => l.every(t => G.chicoProblemas_(sinTilde(t).toUpperCase()).indexOf(m) >= 0)), '1. igual sin tildes y en mayúsculas');

/* ── 2. IA caída ── */
const unAviso = S => S.push.length === 1 && S.wa.length === 1 && S.correo.length === 1 && S.app.length === 1;
function caida(q) { const k = caja(Object.assign({ aviso: 1 }, q)); k.vuelta(); const primera = unAviso(k.S); k.vuelta(); k.vuelta(); return { k, primera }; }
let r = caida(), S = r.k.S;
ok(r.primera, '2. IA caída + «no hay agua»: el aviso sale en la primera vuelta (push, correo y WhatsApp a quien está de turno, y la app del principal)');
ok(unAviso(S), '2. tres vueltas del mismo turno = un aviso (push ' + S.push.length + ', correo ' + S.correo.length + ', WhatsApp ' + S.wa.length + ', app ' + S.app.length + ')');
ok(S.huesped.length === 0, '2. cero mensajes al huésped');
ok(S.sinCandado === 0 && S.candado === 0, '2. la marca se escribe con el candado puesto y el candado queda suelto');
ok(S.push[0].de.conv === 'r-1' && igual(S.push[0].e, ['turno@prueba']) && /Motivo: algo falta, falla o se dañó/.test(S.correo[0].t) && /no hay agua/.test(S.correo[0].t), '2. va a quien está de turno, con su conversación, el motivo y el mensaje');
ok(S.notif.length === 1 && /ALMA · error/.test(S.notif[0].a), '2. el correo de error del tercer intento sigue igual que hoy');
r = caida({ texto: 'Todo limpio, gracias' }); ok(r.k.S.push.length === 0 && r.k.S.wa.length === 0, '2. IA caída + «todo limpio, gracias» = ningún aviso');
r = caida({ hiloCode: 500 }); ok(r.primera && unAviso(r.k.S), '2. si Hospitable falla antes de leer la conversación, el primer fallo ya avisa, una vez');
{ const k = caja({ aviso: 1, hiloCode: 500 }), a = k.filaCola({ fila: 2, message_id: 'a', reservation_id: 'r-1', texto: 'no hay agua', estado: 'pendiente', recibido: new Date().toISOString() }), b = k.filaCola({ fila: 3, message_id: 'b', reservation_id: 'r-1', texto: '¿hola?', estado: 'pendiente', recibido: new Date().toISOString() });
  k.vuelta([a, b]); ok(unAviso(k.S), '2. en una ráfaga cuenta todo lo que escribió, no solo el último mensaje'); }
{ const k = caja({ aviso: 1 }); k.vuelta(); const otro = (id, t) => { k.g.contexto_ = (x => (i, h, m) => Object.assign(x(i, h, m), { texto: t }))(k.g.contexto_); k.vuelta([k.filaCola({ message_id: id, reservation_id: 'r-1', texto: t, estado: 'pendiente', recibido: new Date().toISOString() })]); };
  otro('m2', 'sigue sin haber agua, no hay agua'); ok(k.S.push.length === 1, '2. otro mensaje del mismo caso en menos de 2 h no vuelve a avisar');
  otro('m3', 'no hay agua y ahora huele a gas'); ok(k.S.push.length === 2, '2. un motivo nuevo sí avisa'); }
r = caida({ falla: 'todo' }); ok(r.k.S.push.length >= 3, '2. si no salió por ningún lado, el siguiente intento lo prueba otra vez');
r = caida({ falla: 'push' }); ok(r.k.S.push.length === 1 && r.k.S.notif.filter(x => /necesita a una persona/.test(x.a)).length === 1, '2. si escalar_ falla, sale por el correo de alertas, una vez');

/* ── 3. Ningún camino del aviso llega a la IA ── */
const FN = {}; FUENTES.forEach(x => { const re = /^(?:async )?function ([\w$]+)\s*\(/gm, L = []; let m; while ((m = re.exec(x.t))) L.push([m[1], m.index]); L.forEach((y, i) => { FN[y[0]] = x.t.slice(y[1], i + 1 < L.length ? L[i + 1][1] : undefined).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/ .*$/gm, ''); }); });
const IA = /api\.anthropic|\biaMensajes_\(|\bclaude_\(|api\.openai|generativelanguage/;
/* Dos puertas que no se siguen, con su condición comprobada: el aviso de cupo agotado de Google (cupoAgotadoMarcar_, otro
   aviso, después de que la llamada ya falló) y la espera para deshacer (envioEsperaRetener_), que fuera de una herramienta
   del chat sale en su primera línea. */
const PUERTAS = { cupoAgotadoMarcar_: 1, envioEsperaRetener_: 1 };
function caminoIA(ini, F) { const p = { [ini]: null }, q = [ini]; while (q.length) { const f = q.shift(), c = F[f] || ''; if (IA.test(c)) { const l = []; for (let k = f; k; k = p[k]) l.unshift(k); return l.join(' > '); }
  for (const m of c.matchAll(/([\w$]+)\s*\(/g)) if (F[m[1]] && !(m[1] in p) && !PUERTAS[m[1]]) { p[m[1]] = f; q.push(m[1]); } } return ''; }
let cam = caminoIA('chicoAvisar_', FN); ok(!cam, '3. desde chicoAvisar_ ningún camino llega a la IA' + (cam ? ': ' + cam : ''));
cam = caminoIA('chicoDecidir_', FN); ok(!cam, '3. la sombra tampoco' + (cam ? ': ' + cam : ''));
ok(/^function envioEsperaRetener_\([^)]*\) \{\s*if \(!ENVIO_ESPERA_ACTIVA_/.test(FN.envioEsperaRetener_) && /var ENVIO_ESPERA_ACTIVA_ = false/.test(FUENTES.find(x => x.f === 'envioespera.js').t), '3. la espera para deshacer no aplica en la cola');
ok(!!caminoIA('chicoAvisar_', Object.assign({}, FN, { chicoAvisar_: FN.chicoAvisar_ + ' clasificar_(d)' })), '3. y la revisión sí lo vería si alguien lo agrega');

/* ── 4. Sin repetir lo que ya escala ── */
const conIA = q => { const k = caja(Object.assign({ aviso: 1 }, q)); k.vuelta(); return k.S; };
S = conIA({ ia: 'ROJO' }); ok(unAviso(S) && S.notif.length === 0 && S.decision.length === 1, '4. la IA lo ve ROJO: un solo aviso, y el caso se abre con sus opciones');
S = conIA({ ia: 'ROJO', escalar: true }); ok(unAviso(S) && S.decision.length === 1 && !S.decision[0].esc, '4. ROJO que escala: el mismo aviso, sin otro WhatsApp de escalamiento');
S = conIA({ ia: 'ROJO', acceso: 'edificio', texto: 'No nos dejan entrar', ctx: { formStatus: 'pendiente' } }); ok(S.wa.length === 1 && S.push.length === 2 && S.push[1].de.nivel === 2 && /^Acceso al .*registro de llegada: PENDIENTE/.test(S.push[1].t) && !/Mensaje:/.test(S.push[1].t), '4. del acceso solo se agrega lo nuevo, sin WhatsApp');
S = conIA({ ia: 'VERDE' }); ok(unAviso(S) && S.huesped.length === 0, '4. aunque la IA lo vea VERDE, la persona ya sabe');
{ const k = caja({ aviso: 1, ia: 'ROJO', texto: 'el agua del baño nos llega al techo' }); k.vuelta(); ok(k.S.notif.length === 1 && k.S.app.length === 1, '4. un ROJO que las reglas no ven avisa como siempre'); }
S = conIA({ huesped: false, conv: 'wa:000' }); ok(S.push.length === 0 && S.wa.length === 0, '4. si no es la conversación de un huésped, no avisa');
S = conIA({ sinReserva: true, conv: 'wa:000' }); ok(S.push.length === 0, '4. un WhatsApp sin reserva espera al router: podría ser privado');
S = conIA({ conv: 'wa:000' }); ok(unAviso(S), '4. un WhatsApp ligado a una reserva sí avisa');
S = conIA({ modo: 'SOMBRA' }); ok(S.push.length === 0 && S.wa.length === 0 && S.app.length === 0, '4. con Alma en SOMBRA no avisa a nadie');

/* ── 5. Apagado = igual que hoy ── */
const foto = q => { const k = caja(q); k.vuelta(); k.vuelta(); k.vuelta(); const x = Object.assign({}, k.S, { props: 0 }); return JSON.stringify([x, k.lider.v.slice(6, 8), String(k.lider.v[9]).replace(/\d+s$/, '')]); };
[{ ia: 'caida' }, { ia: 'ROJO' }, { ia: 'ROJO', escalar: true }, { hiloCode: 500 }, { ia: 'ROJO', modo: 'BORRADOR' }].forEach(q => ok(foto(q) === foto(Object.assign({ sinArchivo: true }, q)), '5. apagado = igual que sin el archivo: ' + JSON.stringify(q)));

/* ── 6. Contrato ── */
const en = { canal: 'hospitable', pregunta: 'x', idioma: 'es', temas: ['direccion', 'wifi', 'piso'], datos: { direccion: true, wifi: false, piso: true } };
[[{ tema: 'direccion', motivo: '' }, 'direccion'], ['{"tema":"piso","motivo":""}', 'piso'], [{ tema: 'wifi', motivo: '' }, 'sube'], [{ tema: 'parqueo', motivo: '' }, 'sube'], [{ tema: 'inventado', motivo: '' }, 'sube'], [{ tema: 'direccion', motivo: '', texto: 'Hola, la clave es…' }, 'sube'], ['La dirección es…', 'sube'], [null, 'sube'], [['direccion'], 'sube'], [{ tema: ['direccion'] }, 'sube'], [{ tema: 'sube', motivo: 'toString' }, 'sube'], [{}, 'sube']]
  .forEach(([s, t]) => { const x = G.chicoValidar_(s, en); ok(x.tema === t && igual(Object.keys(x), ['tema', 'motivo']) && (t !== 'sube' || x.motivo in G.CHICO_MOTIVOS_ && x.motivo !== 'toString'), '6. contrato: ' + JSON.stringify(s) + ' → ' + x.tema + (x.motivo ? ' (' + x.motivo + ')' : '')); });
const de = (t, x) => { const c = G.contexto_('r-1', [], 'AUTO'); return G.chicoDecidir_(Object.assign(c, { texto: t }, x)); };
[['¿Cuál es la dirección?', 'direccion'], ['Cual es la clave del wifi?', 'wifi'], ['Is there parking?', 'parqueo'], ['¿En qué piso está?', 'piso'], ['me mandas el enlace del registro?', 'registro'], ['Ya salimos, gracias por todo', 'despedida'], ['Onde fica o apartamento?', 'direccion']]
  .forEach(([t, k]) => ok(de(t).tema === k, '6. contestaría «' + t + '» → ' + de(t).tema));
[['No hay agua', 'no_funciona'], ['¿Me das el código de la puerta?', 'codigo'], ['¿Puedo hacer late checkout?', 'fechas'], ['¿Puedo llevar a mi perro?', 'mascotas'], ['¿Pueden venir unos amigos?', 'visitas'], ['¿Me hacen un descuento?', 'dinero'], ['Quiero hablar con una persona', 'persona'], ['¿Cuál es la política de cancelación?', 'cancelacion'], ['¿Hay farmacia cerca?', 'salud'], ['¿Cuál es la dirección? ¿Y el wifi?', 'dos_preguntas'], ['¿Cuál es la dirección y el wifi?', 'dos_preguntas'], ['¿Dónde como rico?', 'duda'], ['ok', 'sin_pregunta']]
  .forEach(([t, m]) => { const x = de(t); ok(x.tema === 'sube' && x.motivo === m, '6. sube «' + t + '» (' + x.motivo + ')'); });
ok(de('¿Cuál es la dirección?', { fotos: ['a'] }).motivo === 'fotos' && de('¿Cuál es la dirección?', { reservaConfirmada: false }).motivo === 'sin_reserva' && de('Quelle est l’adresse, address?', { idioma: 'fr' }).motivo === 'idioma' && de('¿Cuál es el wifi?', { formStatus: 'pendiente' }).motivo === 'sin_dato', '6. sube con fotos, sin reserva, en otro idioma y el WiFi sin registro completo');
ok(!/Calle Inventada|clave|"y"/.test(JSON.stringify(G.chicoEntrada_(G.contexto_('r-1', [], 'AUTO')))), '6. la entrada dice qué datos existen, nunca su valor');

/* ── 7. Sombra ── */
const sombra = q => { const k = caja(Object.assign({ sombra: 1, ia: 'VERDE', texto: '¿Cuál es la dirección?' }, q)); k.vuelta(); return k; };
{ const k = sombra(), s = k.S, sin = caja({ ia: 'VERDE', texto: '¿Cuál es la dirección?' }); sin.vuelta();
  ok(s.hoja.length === 1 && s.hoja[0][2] === 'direccion' && s.hoja[0][3] === 'contesta' && s.hoja[0][5] === 'VERDE', '7. anota una fila: tema, qué haría y el nivel de hoy');
  ok(!/Persona|COD1|Apto|r-1|m1|direcci[oó]n\?/.test(JSON.stringify(s.hoja)), '7. sin nombre, código, propiedad, conversación ni texto');
  ok(s.ia === sin.S.ia && !s.push.length && !s.huesped.length && !s.wa.length && !s.red, '7. sin IA de más, sin avisar, sin internet y sin mandar nada');
  ok(s.hoja[0].slice(8).every(x => typeof x === 'number' && x >= 0) && s.hoja[0][8] >= 19, '7. con los tiempos por tramo');
  const x = k.g.chicoSombraRobot_({ dias: 7 }); ok(x.turnos === 1 && x.contestaria === 1 && x.por_tema.direccion === 1 && x.nivel_si_contesta.VERDE === 1 && x.tiempos.espera_s && x.sombra_encendida && !x.aviso_encendido, '7. el robot lo resume'); }
{ const k = sombra({ ia: 'caida', texto: 'no hay agua' }); k.vuelta(); k.vuelta(); ok(k.S.hoja.length === 1 && k.S.hoja[0][3] === 'sube' && !k.S.push.length, '7. un turno que se reintenta cuenta una vez; la sombra sola no avisa'); }
ok(/case 'chico_sombra': return json_\(chicoSombraRobot_\(body\)\)/.test(FN.dsBotApi_) && !/setProperty|appendRow|setValue|deleteRow|vSet_|uf_\(/.test(FN.chicoSombraRobot_), '7. el robot chico_sombra está conectado y solo lee');
ok(/procesarTurno_\(sh, g, ctrl, ahora\)\);\s*if \(typeof chicoCierre_ === 'function'\) chicoCierre_\(lider\);/.test(FN.procesarColaNucleo_), '7. la cola cierra cada turno con chicoCierre_');

/* ── 8. Sin el arreglo, cae ── */
const COD = 'Código.js', CH = 'agentechico.js';
const ANTES = [COD, "if (typeof chicoAntes_ === 'function') chicoAntes_(ctx);"], ENFALLO = [COD, "if (typeof chicoEnFallo_ === 'function') chicoEnFallo_(f, estadoBase);"];
r = caida({ quita: [ANTES, ENFALLO] }); ok(r.k.S.push.length === 0 && r.k.S.wa.length === 0, '8. sin los dos puntos, con la IA caída nadie se entera (lo que pasaba)');
S = conIA({ ia: 'VERDE', quita: [ANTES] }); ok(S.push.length === 0, '8. sin el de antes de clasificar_, una queja que la IA ve VERDE no avisa');
r = caida({ hiloCode: 500, quita: [ENFALLO] }); ok(r.k.S.push.length === 0, '8. sin el de reintentar_, un fallo antes de leer la conversación no avisa');
r = caida({ quita: [[CH, "vSet_('chico_' + conv, JSON.stringify(c));\n    }"  , '}']] }); ok(r.k.S.push.length > 1, '8. sin la reserva, dos pasadas avisan ' + r.k.S.push.length + ' veces');
S = conIA({ ia: 'ROJO', quita: [[COD, 'if (chicoRojoYa_(ctx, texto, sinWa)) return;']] }); ok(S.push.length + S.notif.length > 1, '8. sin chicoRojoYa_, el ROJO repite el aviso');
S = conIA({ huesped: false, conv: 'wa:000', quita: [[CH, 'return privadoEsHuesped_(m, conv, fila) ?', 'return true ?']] }); ok(S.push.length > 0, '8. sin el filtro de huésped, avisaría de una conversación que no lo es');

/* ── 9. La red: con la IA caída, lo que nadie reconoce también avisa ── */
/* Las tres tandas de quejas escritas a ciegas (sin mirar las reglas): 61 se les escaparon al escribirlas. */
const TANDAS = `Buenas noches, llegamos y el apto huele horrible|La cama tiene manchas|There are stains on the couch|el piso está pegajoso|no han venido a limpiar|la toalla tiene sangre|Estamos en la entrada y nadie nos abre|the lock is jammed|la chapa se trabó|my key broke in the door|Se atoró la llave|the smart lock has no battery|No funciona nada|El foco del baño está quemado|the oven won't start|There's a leak under the sink|O elevador não funciona|I want to speak to a manager, this is a joke|vamos a pedir reembolso|we want to check out early and get our money back|No queremos quedarnos aquí|we don't want to stay here|this apartment is not safe|Um homem está tentando entrar|Buenas, la regadera no tiene presión y sale fría|el agua sale helada|we only have cold water|el refrigerador hace un ruido espantoso|la habitación está muy fría y no hay cobijas|faltan toallas|no towels in the apartment|We are missing sheets|no dejaron papel de baño|the previous guests left trash everywhere|hay basura por todos lados|el baño no está en condiciones|encontré comida vieja en la refri|the building next door has construction since 6am|los vecinos tienen una fiesta y no dejan dormir|vecinos muy ruidosos|estamos esperando en el lobby sin poder subir|the elevator is not working and my mother uses a wheelchair|la tarjeta del elevador no pasa|nos cobraron dos veces|you charged me twice|quiero saber por qué nadie nos ayudó|chegamos e está tudo sujo|a cama está quebrada|estamos sem água quente|o vizinho faz muito barulho|I think there is a gas smell|se activó la alarma de incendios|the fire alarm is going off|the front door doesn’t lock|la ventana no cierra|se metió agua por la ventana|el jacuzzi está helado|la caja fuerte está bloqueada|nos dieron el apartamento equivocado|you gave us the wrong apartment|la sala huele a perro|hay polvo en todas partes|the floor is covered in dust|the bed is broken|no podemos usar la cocina|la vitrocerámica marca error|the washing machine is making a weird sound|se fue el agua otra vez|seguimos esperando que alguien venga|when is someone coming to fix it?|ya son dos días y nadie arregla el aire|esto es una vergüenza|we are leaving, this is unacceptable|quiero hablar con alguien YA|I am stuck in the lobby|a descarga não funciona`.split('|');
const LIMITE = 'You have reached your specified API usage limits. You will regain access on 2027-01-01 at 00:00 UTC.';
const IAS = { limite: [400, LIMITE], saldo: [400, 'Your credit balance is too low'], caida500: [500, 'x'], saturada: [529, 'overloaded'], tiempo: null, vacia: [200, ''] };
/* La cola entera: procesarColaPronto minuto a minuto, con claude_ y la escalera de verdad (solo se dobla internet).
   gente: [{ conv, texto, min (a qué minuto escribe), fotos }]. ia: una de IAS o 'bien'. */
const U = c => c.replace(/^r-(\d+)$/, (x, i) => '00000000-0000-4000-8000-' + i.padStart(12, '0'));   // una reserva de Hospitable
function red(gente, o) {
  o = Object.assign({ ia: 'limite', quita: [] }, o); const lista = [].concat(gente).map((x, i) => Object.assign({ conv: 'r-' + (i + 1), min: 0 }, typeof x === 'string' ? { texto: x } : x)).map(x => Object.assign(x, { conv: U(x.conv) }));
  const k = caja({ aviso: o.apagado ? 0 : 1, modo: o.modo || 'AUTO', quita: o.quita, real: ['claude_', 'iaMensajes_', 'turnoPendiente_', 'privadoEsHuesped_', 'redactarVerificado_'] }), S = k.S, g = k.g, C = k.C, filas = [], hilos = {}, cache = {};
  const N = vm.runInContext('COLA_HEADERS', g).length, t0 = Date.now(); S.ia_modo = o.ia; S.props.ALMA_ACTIVO = '1'; S.props.IA_RESPALDO = '0'; S.props.CHICO_AVISO = o.apagado ? '0' : '1';
  const iso = () => new Date(Date.now() + S.mas).toISOString();
  const cola = { getLastRow: () => filas.length + 1, getRange: (f, c, a, b) => ({ getValues: () => filas.slice(f - 2, f - 2 + (a || 1)).map(v => v.slice(c - 1, c - 1 + (b || 1))), setValue: x => { filas[f - 2][c - 1] = x; } }) };
  const ficha = { sin: { }, con: { codigo: 'COD', checkin: '2026-12-22' } };
  Object.assign(g, {
    hoja_: () => cola, CacheService: { getScriptCache: () => ({ get: q => q in cache ? cache[q] : null, put: (q, v) => { cache[q] = String(v); }, remove: q => { delete cache[q]; }, removeAll: () => {} }) },
    uf_: () => { S.ia++; const m = S.ia_modo; if (m === 'bien') return resp(200, null); if (!IAS[m]) throw new Error('Tiempo de espera agotado'); return resp(IAS[m][0], IAS[m][1]); },
    iaLimiteAvisar_: () => true, registrarUso_: () => {}, privadoMapas_: () => ({ marcas: Object.fromEntries(lista.filter(x => x.privada).map(x => [x.conv, { privado: { valor: '1', ts: 1 } }])), equipo: Object.fromEntries(lista.filter(x => x.equipo).map(x => [g.fin8_(x.conv.slice(3)), 1])) }),
    privadoInbox_: () => Object.fromEntries(lista.map(x => [x.conv, Object.assign({ huesped: 'Persona ' + x.conv, propiedad: 'Apto ' + x.conv }, /^(wa|inq):/.test(x.conv) && !x.reserva ? {} : ficha.con)])),
    leerControl_: () => ({ toggle: 'ON', modo: o.modo || 'AUTO', horario: false, soloReserva: '' }),
    hiloConv_: id => S.sinHilo ? { code: 500, hilo: [] } : { code: 200, hilo: (hilos[id] || []).slice() },
    contexto_: (id, h, modo) => ({ resId: id, codigo: 'COD', huesped: 'Persona ' + id, propiedad: 'Apto ' + id, apartamento: '1', texto: g.turnoPendiente_(h).turno.map(m => m.texto).join('\n'), fotos: [], modo, idioma: 'es', reservaConfirmada: true, esWA: /^wa:/.test(id), hoy: '', formStatus: 'completo', canal: 'x', estado: 'accepted', hiloTexto: '', ultimosNuestros: [], propiedadInfo: '', ultimoGuestAt: h.filter(m => m.tipo === 'guest').pop().created }),
    redactarVerificado_: c => { const t = g.claude_('m', 900, '', ''); return { texto: t, ok: !!t }; }, reglasRuta_: () => '', routerPrompt_: () => '',
    inquiryInfo_: id => ({ uuid: String(id).replace(/^inq:/, ''), propiedad: 'Apto', plataforma: 'booking', idioma: 'es' }), inquiryProgramado_: () => null, inqPrevio_: () => false, ocupacionFechas_: () => ({ libre: null, reservas: [] }), horarioAtender_: () => null, infoPropiedad_: () => '', conocimiento_: () => '', distanciaBloque_: () => '',
    promesaAsegurar_: (c, t) => ({ texto: t }), inqSinPrivado_: (a, b, t) => t, registrarEnvioInq_: () => {}, disculpaHoras_: () => 99, socioConsultaAsegurar_: () => '', compacto_: (c, x) => Object.assign({ resId: c.resId, codigo: c.codigo, ultimoGuestAt: c.ultimoGuestAt, nivel: c.nivel }, x),
    enviarCanal_: (c, t) => { S.huesped.push(c.resId); hilos[c.resId].push({ tipo: 'host', texto: t, created: iso() }); return { code: 200 }; }, hosp_: (m, u, b) => { if (m === 'post') S.huesped.push(u); return { code: 200, json: {} }; }
  });
  function resp(c, t) { const pide = resp.max; let x = t; if (t === null) x = pide === 300 ? '{"nivel":"VERDE","razon":"x"}' : pide === 220 ? '{"ruta":"huesped","urgencia":"normal","razon":"x"}' : pide === 500 ? '{"hay_pregunta":true,"puede_responder":true,"pregunta":"x","respuesta":"Sí","idioma":"es"}' : 'Respuesta de Alma';
    return { getResponseCode: () => c, getContentText: () => c === 200 ? JSON.stringify({ content: x ? [{ type: 'text', text: x }] : [] }) : JSON.stringify({ error: { message: x } }) }; }
  const uf = g.uf_; g.uf_ = (u, q) => { resp.max = JSON.parse(q.payload).max_tokens; return uf(); };
  const escribe = x => { x.conv = U(x.conv); const v = Array(N).fill(''), inq = /^inq:/.test(x.conv); Object.entries({ recibido: iso(), message_id: 'm' + filas.length, reservation_id: inq ? '' : x.conv, conversation_id: inq ? x.conv : '', huesped: 'Persona ' + x.conv, texto: x.texto, estado: 'pendiente', intentos: 0, datos: x.fotos ? JSON.stringify({ fotos: x.fotos }) : '' }).forEach(([c, y]) => { v[C[c]] = y; });
    filas.push(v); (hilos[x.conv] = hilos[x.conv] || [{ tipo: 'host', auto: true, texto: 'Bienvenida', created: '2026-12-20T00:00:00Z' }]).push({ tipo: 'guest', texto: x.texto, created: iso(), fotos: x.fotos || [] }); };
  const contesta = conv => hilos[U(conv)].push({ tipo: 'host', texto: 'Ya voy', created: iso() });
  const A = { S, g, filas, contesta, escribe, espera: () => Object.keys(JSON.parse(S.props.CHICO_ESPERA || '{"e":{}}').e), minuto: 0, avisos: () => S.push.length, texto: () => S.correo.map(x => x.t).join('\n') };
  /* Corre n minutos; cada minuto escribe quien le toca, corre la cola y pasa lo de o.en[minuto]. */
  A.corre = n => { for (let i = 0; i < n; i++, A.minuto++) { S.mas = (A.minuto * 60000) - (Date.now() - t0); lista.filter(x => x.min === A.minuto).forEach(escribe); S.mas += 30000; if (o.en && o.en[A.minuto]) o.en[A.minuto](A);
    vm.runInContext('CHICO_FLAGS_ = null; PRIVADO_M_ = null', g); S.props.ALMA_ACTIVO = '1'; g.procesarColaPronto(); } return A; };
  return A;
}
/* Las 76 frases, cada una en su propia caída: siempre alguien se entera, a más tardar a los 5 minutos. */
{ const sinRegla = TANDAS.filter(t => !G.chicoProblemas_(t).length);
  let sin = TANDAS.filter(t => red(t).corre(6).avisos() !== 1); ok(!sin.length, '9. las ' + TANDAS.length + ' quejas de las tres tandas con la IA caída: 0 sin aviso y una sola vez cada una (' + sinRegla.length + ' no las ven las reglas)' + (sin.length ? ' · falla ' + sin.join(' | ') : ''));
  sin = TANDAS.filter(t => red(t, { quita: [[CH, "    return Object.keys(CHICO_MOTIVOS_).filter(function (k) { return vistos[k]; });".trim(), 'return [];']] }).corre(6).avisos() !== 1); ok(!sin.length, '9. y sin ninguna regla, también: la red no depende de ellas' + (sin.length ? ' · falla ' + sin.join(' | ') : ''));
  sin = sinRegla.filter(t => red(t, { quita: [[CH, 'x[2] >= 2 ||', 'false &&']] }).corre(6).avisos()); ok(sin.length === 0 && sinRegla.length > 0, '9. sin la red, esas ' + sinRegla.length + ' quedan sin aviso'); }
const RARO = 'el jacuzzi está helado';
/* El límite de la cuenta, de principio a fin. */
{ const a = red(RARO).corre(1), S = a.S; ok(S.ia > 0 && JSON.parse(S.props.IA_LIMITE).vuelve > Date.now() && a.filas[0][6] === 'pendiente' && !a.avisos(), '9. límite de la cuenta: el primer intento falla, queda anotado con su fecha de regreso y todavía no avisa');
  a.corre(2); ok(unAviso(S) && /Alma no pudo leer este mensaje/.test(S.correo[0].a) && /jacuzzi está helado/.test(S.correo[0].t) && S.push[0].de.conv === U('r-1') && a.minuto <= 3, '9. la cola de huéspedes no espera esa fecha: al segundo intento avisa con el texto, por los canales de siempre');
  a.corre(20); ok(unAviso(S) && a.filas[0][6] === 'error' && !a.espera().length && !S.huesped.length, '9. 20 minutos más con el límite puesto: el mismo aviso único y nada al huésped'); }
Object.keys(IAS).forEach(m => { const a = red(RARO, { ia: m }).corre(6); ok(unAviso(a.S) && !a.S.huesped.length, '9. da igual por qué falla: ' + m); });
{ const a = red(RARO, { en: { 0: x => { x.S.sinHilo = true; } } }).corre(6); ok(unAviso(a.S) && /jacuzzi/.test(a.texto()), '9. si además Hospitable no deja leer el hilo, el texto sale de la cola'); }
{ const a = red('no hay agua').corre(1); ok(unAviso(a.S) && /necesita a una persona/.test(a.S.correo[0].a), '9. lo que la regla reconoce avisa al primer fallo'); a.corre(10); ok(unAviso(a.S), '9. y la red no lo repite'); }
/* Consultas y WhatsApp sin reserva. */
{ const q = { conv: 'inq:abc', texto: '¿la cama aguanta a tres?' }, a = red(q).corre(4); ok(!a.avisos() && a.filas[0][6] === 'omitido', '9. una consulta de Airbnb o Booking se cierra al primer fallo, sin segundo intento'); a.corre(3); ok(unAviso(a.S) && a.S.push[0].de.conv === 'inq:abc' && !a.S.huesped.length, '9. y a los 5 minutos avisa');
  ok(red(q, { quita: [[CH, 'if (perdido) chicoEnFallo_(lider, \'\', true);\n    else ', '']] }).corre(12).avisos() === 0, '9. sin el cierre, esa consulta se pierde en silencio (lo que pasaba)');
  ok(red(q, { ia: 'bien' }).corre(8).avisos() === 0, '9. con la IA bien, la consulta se contesta y no avisa'); }
ok(unAviso(red({ conv: 'wa:50200000001', texto: RARO }).corre(6).S), '9. un WhatsApp sin reserva que Alma iba a contestar avisa');
ok(red({ conv: 'wa:50200000001', texto: RARO, privada: 1 }).corre(8).avisos() === 0 && red({ conv: 'wa:50200000001', texto: RARO, equipo: 1 }).corre(8).avisos() === 0, '9. lo privado y el equipo quedan fuera');
ok(red({ conv: 'wa:50200000001', texto: RARO, privada: 1 }, { quita: [['privado.js', 'if (privadoDe_(m, id, fila).privado) return false;', '']] }).corre(8).avisos() > 0, '9. sin ese filtro, lo privado avisaría');
ok(red(RARO, { modo: 'SOMBRA' }).corre(8).avisos() === 0 && red(RARO, { apagado: 1 }).corre(8).avisos() === 0, '9. en SOMBRA o apagado, nada');
/* La IA vuelve, o contesta una persona. */
{ const vuelve = { en: { 1: a => { a.S.ia_modo = 'bien'; } } }, a = red(RARO, vuelve).corre(12); ok(!a.avisos() && a.S.huesped.length === 1 && !a.espera().length, '9. la IA vuelve antes del segundo intento y contesta: 0 avisos y la espera se borra');
  ok(red([RARO, 'el sofá cama no abre bien', 'la sala huele a perro'], vuelve).corre(12).avisos() === 0, '9. con tres huéspedes, igual');
  ok(red(RARO, Object.assign({ quita: [[CH, "else if (estado !== 'pendiente' || /^equipo gestionando/.test(nota)) chicoResuelto_(chicoConv_(lider));", ''], [CH, 'else if (hilo.some(function (m) { return sale(m) && ms(m) > x[0]; })) return null;', '']] }, vuelve)).corre(12).avisos() > 0, '9. sin borrar la espera, avisaría de algo ya contestado'); }
{ const a = red({ conv: 'inq:abc', texto: '¿la cama aguanta a tres?' }, { en: { 2: x => x.contesta('inq:abc') } }).corre(12); ok(!a.avisos(), '9. si una persona contestó antes, no avisa'); }
/* Lo inocente. */
const CALLADOS = ['gracias', 'Muchas gracias!!', 'ok', 'OK 👍', 'Listo.', '👍', '🙏🏽🙏🏽', '❤️', 'Hola', 'Buenos días', 'hola, buenas tardes', 'Thank you!', 'Obrigada 😊', 'Bom dia'], NO_CALLA = ['¿Hola?', 'hello??', '🆘', '😡', '🤮', '👍?', 'gracias por nada', 'ok pero sigue helado', 'hola, el jacuzzi está helado', 'listo?', '', 'gracias, igual nos vamos'];
{ let m = CALLADOS.filter(t => !G.chicoInocente_([t])).concat(NO_CALLA.filter(t => G.chicoInocente_([t]))); ok(!m.length, '9. solo se callan los ' + CALLADOS.length + ' que enteros son un gracias, un ok, un saludo o un emoji amable' + (m.length ? ' · falla ' + m.join(' | ') : ''));
  ok(['gracias', '👍', 'Hola'].every(t => red(t).corre(8).avisos() === 0) && red('gracias', { quita: [[CH, 'if (!fotos && chicoInocente_(textos)) return null;', '']] }).corre(8).avisos() === 1, '9. con la IA caída no avisan; sin la lista, sí');
  ok(!G.chicoInocente_(['hola', RARO]) && red([{ conv: 'r-1', texto: 'hola' }, { conv: 'r-1', texto: RARO }]).corre(6).avisos() === 1 && red({ texto: 'gracias', fotos: ['f'] }).corre(6).avisos() === 1, '9. un saludo seguido de otra cosa, o un gracias con foto, sí avisan'); }
/* Muchos a la vez. */
const SEIS = [RARO, 'la sala huele a perro', 'la caja fuerte está bloqueada', 'seguimos esperando que alguien venga', 'quiero hablar con alguien YA', 'el sillón está flojo'];
const estan = (a, l) => l.every((x, i) => a.texto().indexOf(typeof x === 'string' ? x : x.texto) >= 0);
{ const sinRegla = SEIS.filter(t => !G.chicoProblemas_(t).length); ok(sinRegla.length === SEIS.length, '9. (las seis frases de prueba no las ven las reglas)');
  const a = red(SEIS).corre(8); ok(a.avisos() === 4 && a.S.wa.length === 4 && /3 conversaciones/.test(a.S.correo[3].a) && estan(a, SEIS) && !a.espera().length, '9. seis huéspedes a la vez: tres avisos sueltos y uno que junta los otros tres, sin perder ninguno');
  ok(a.S.app.length === 4 && a.S.app[3].d.varios === 3, '9. y al principal en su app, los mismos cuatro');
  ok(red(SEIS, { quita: [[CH, 'CHICO_SUELTOS_ = 3', 'CHICO_SUELTOS_ = 99']] }).corre(8).avisos() === 6, '9. sin el tope, seis avisos'); }
{ const muchos = Array.from({ length: 14 }, (x, i) => ({ conv: 'r-' + (i + 1), texto: 'asunto raro número ' + (i + 1) + '.', min: i < 6 ? 0 : i - 4 })), a = red(muchos).corre(9), a1 = a.avisos(); a.corre(20);
  ok(a1 <= 4 && a.avisos() <= 7 && estan(a, muchos) && !a.espera().length && muchos.every(x => a.S.correo.filter(c => c.t.indexOf(x.texto) >= 0).length === 1), '9. 14 huéspedes en 10 minutos: ' + a1 + ' avisos en los primeros 9 y ' + a.avisos() + ' en total, cada conversación una vez');
  const b = red(muchos, { quita: [[CH, "juntos.forEach(function (d) { luego.push(d.conv); }); juntos = [];", "juntos.forEach(function (d) { fuera.push(d.conv); }); juntos = [];"]] }).corre(29); ok(!estan(b, muchos), '9. si los que esperan turno se soltaran, se perderían'); }
{ const mezcla = SEIS.map((t, i) => ({ conv: i < 4 ? 'r-' + i : 'wa:5020000000' + i, texto: t })), a = red(mezcla).corre(8), j = a.S.correo.filter(x => /conversaciones/.test(x.a)); ok(a.avisos() === 4 && j.length === 1 && /Y 2 por WhatsApp o redes sin reserva/.test(j[0].t) && !/flojo/.test(j[0].t), '9. juntos con reserva y sin reserva: los segundos van contados, sin su texto'); }
{ const a = red({ texto: RARO }, {}); a.corre(4); a.escribe({ conv: 'r-1', texto: 'sigue igual de raro' }); a.corre(6); ok(a.avisos() === 1, '9. uno por conversación mientras nadie conteste'); a.contesta('r-1'); a.corre(1); a.escribe({ conv: 'r-1', texto: 'ahora es otra cosa rara' }); a.corre(4); ok(a.avisos() === 2, '9. si ya le contestaron y escribe otra cosa, avisa de nuevo'); }
{ const a = red(RARO); let mal = 1; const e = a.g.escalar_, n = a.g.notificar_; a.g.escalar_ = (...x) => { if (mal) throw new Error('x'); return e(...x); }; a.g.notificar_ = (...x) => { if (mal) throw new Error('x'); return n(...x); }; a.corre(4); mal = 0; a.corre(2); ok(a.avisos() === 1, '9. si el aviso no salió por ningún lado, se prueba al minuto siguiente'); }
/* 7 huéspedes atorados: la cola toma 6 por minuto y los demás no llegan a su primer intento. */
{ const a = red([{ conv: 'r-1', texto: RARO, min: 0 }], { quita: [[COD, 'if (trabajos++ >= CFG.MAX_TURNOS_POR_MINUTO) return;', 'return;']] }); a.g.iaCaido_ = () => true; a.corre(7); ok(a.avisos() === 1, '9. lo que lleva 5 minutos en la cola sin su primer intento también avisa');
  a.g.iaCaido_ = () => false; const b = red(RARO, { quita: [[COD, 'if (trabajos++ >= CFG.MAX_TURNOS_POR_MINUTO) return;', 'return;'], [CH, 'chicoAtrasados_(); }', '}']] }); b.g.iaCaido_ = () => true; b.corre(9); ok(b.avisos() === 0, '9. sin mirar los atrasados, no'); }
ok(/procesarColaNucleo_\(\); \}[^\n]*\n\s*cupoFuncion_\('chicoVigia_'\);[^\n]*chicoVigia_\(\)/.test(FN.procesarCola) && /finally \{[^}]*chicoVigia_\(\)/.test(FN.procesarColaPronto), '9. la red corre cada minuto, aunque la cola esté dormida');
cam = caminoIA('chicoSinLeer_', FN); ok(!cam, '9. desde el aviso de la red ningún camino llega a la IA' + (cam ? ': ' + cam : ''));

console.log(fallo ? 'Falla' : 'OK agente-chico (' + n + ' casos)');
process.exit(fallo);

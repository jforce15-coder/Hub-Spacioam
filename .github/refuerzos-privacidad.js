/* Prueba con dobles de los refuerzos de privacidad. Decisión 220 (docs/decisiones/220-refuerzos-de-privacidad.md). Carga entero apps-script como lo hace Google y corre las
   funciones de verdad; solo se doblan las hojas, la IA y la lectura de la reserva. Datos inventados. Cada punto trae su caso
   con reserva confirmada: no pierde nada.
   node .github/refuerzos-privacidad.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0, n = 0; const ok = (c, m) => { n++; if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const caso = (m, f) => { let r = false; try { r = f(); } catch (e) { m += ' (' + e.message + ')'; } ok(r, m); };
const FUENTES = fs.readdirSync(DIR).filter(f => /\.js$/.test(f)).map(f => new vm.Script(fs.readFileSync(path.join(DIR, f), 'utf8'), { filename: f }));

const PROP = 'Z9 - Prueba - 703', EDIF = 'Z9 - Prueba', DIRE = 'Calle Inventada 45-67', MAPA = 'https://maps.app.goo.gl/PRUEBA';
const FICHA = { unit: '703', floor: '7', address: DIRE, maps: MAPA, waze: 'https://waze.com/ul/PRUEBA', wifiNet: 'RedPrueba', wifiPass: 'claveprincipal', gatePin: '8341',
  std: { es: { arrivalIntro: 'Edificio de ladrillo.', arrivalSteps: ['Sube por la rampa azul.'], wifiNote: 'En la terraza la clave es Terraza77x', parking: 'Hay parqueo de visitas.' } } };
const MANUAL = { items: [{ id: 'a', title: 'Código del portón', intro: 'Márcalo despacio', steps: ['5297 y luego la tecla verde'] }], assign: { a: [PROP] } };
const KB = [['Mascotas', '*', 'Aceptamos mascotas pequeñas. El código llega un día antes.'], ['Amenidades', EDIF, 'La piscina abre de 7 a 21.\nCódigo de la piscina: 6612'], ['Acceso al edificio', EDIF, 'Entra por la reja lateral.']];
const MEM = [['edificio', EDIF, 'La terraza tiene sombra por la tarde'], ['edificio', EDIF, 'Para llegar hay que usar la escalera del fondo'], ['puerta', PROP, 'el código correcto es 9915']];
/* Lo que solo lee quien tiene reserva confirmada. */
const PRIVADO = ['703', DIRE, MAPA, 'waze.com', 'claveprincipal', 'Terraza77x', '8341', '5297', '6612', '9915', 'rampa azul', 'reja lateral', 'escalera del fondo'];
const trae = t => PRIVADO.filter(x => String(t).indexOf(x) >= 0);

/* o: { estado, code, ia(sys, usr), filas (Reservas) } */
function mundo(o) {
  o = Object.assign({ estado: 'accepted', code: 200 }, o);
  const S = { ia: [], hosp: [], avisos: [], sale: [], cache: {} }, nada = () => {};
  const mudo = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : mudo, apply: () => mudo });
  const g = { console: { log: nada, warn: nada, error: nada }, Utilities: { formatDate: (d, z, f) => f === 'yyyy-MM-dd' ? '2026-12-23' : f === 'H' ? '12' : '12:00', sleep: nada, getUuid: () => 'u', computeDigest: () => [1], base64EncodeWebSafe: () => 'k', DigestAlgorithm: {}, Charset: {} },
    SpreadsheetApp: { flush: nada }, Session: mudo, GmailApp: mudo, DriveApp: mudo, ScriptApp: { getProjectTriggers: () => [], newTrigger: () => mudo }, HtmlService: mudo, ContentService: mudo, XmlService: mudo,
    CacheService: { getScriptCache: () => ({ get: k => S.cache[k] || null, put: (k, v) => { S.cache[k] = v; }, remove: nada, removeAll: nada }) }, LockService: { getScriptLock: () => ({ hasLock: () => true, tryLock: () => true, releaseLock: nada }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, setProperty: nada, deleteProperty: nada, getProperties: () => ({}) }) },
    UrlFetchApp: { fetch: () => { throw new Error('sin internet en la prueba'); }, fetchAll: () => { throw new Error('sin internet en la prueba'); } } };
  vm.createContext(g); FUENTES.forEach(x => x.runInContext(g));
  require('./privado-dobles')(g, { jefe: 'jefe@prueba' });
  const T = { ALMA_CONOCIMIENTO: KB.map(k => ({ tema: k[0], aplica_a: k[1], contenido: k[2], activo: 'SI' })), Reservas: o.filas || [],
    PropiedadesInfo: [{ property_name: PROP, info_json: JSON.stringify(FICHA) }, { property_name: '__manual__', info_json: JSON.stringify(MANUAL) }] };
  Object.assign(g, {
    prompt_: k => 'P:' + k, reglas_: () => '', reglasHuespedes_: () => '', estilo_: () => '', modeloDe_: (f, a) => a, almaIdentidad_: () => 'Alma.', cfg_: () => 0,
    leerTabla_: t => T[t] || [], memFilas_: () => MEM.map(m => ({ tema: m[0], aplica_a: m[1], dato: m[2], estado: 'activa', fecha: '2026-12-01' })), amenBloque_: () => '', distanciaBloque_: () => '',
    claude_: (m, max, sys, usr) => { const s = JSON.stringify(sys), u = typeof usr === 'string' ? usr : JSON.stringify(usr); S.ia.push({ s, u }); return o.ia ? o.ia(s, u) : '{"ok":true}'; },
    hosp_: (m, u, b) => { S.hosp.push({ m, u, t: b && b.body }); return m === 'get' ? { code: o.code, json: o.code === 200 ? { data: { status: o.estado, properties: [{ name: PROP }], guest: { first_name: 'Persona' }, code: 'PRUEBA1' } } : null } : { code: 200 }; },
    avisarAdmins_: (a, t, c, conv) => S.avisos.push({ a, t, conv }), autoConv_: () => ({ estado: '' }), hiloConv_: () => ({ code: 200, hilo: [] }), hospEnviarMensaje_: (id, t) => { S.sale.push(t); return { ok: false, error: 'hasta aquí' }; },
    hitoResuelta_: () => 0, disponibilidad_: () => null, vGet_: () => '', equipoActivo_: () => false
  }, o.dobles || {});
  return { S, g };
}
const HILO = [{ tipo: 'guest', texto: '¿Cómo entro?', created: '2026-12-23T10:00:00Z' }];
const ctxDe = o => { const m = mundo(o); m.c = m.g.contexto_('res-1', HILO, 'AUTO'); return m; };
const todo = c => c.propiedadInfo + '\n' + c.conocimiento;

/* ── 1. Consultas ── */
const inq = resp => { const m = mundo({ ia: s => /INQUIRY_EVALUAR/.test(s) ? JSON.stringify({ hay_pregunta: true, puede_responder: true, pregunta: 'x', respuesta: resp, idioma: 'es' }) : '{"ok":true}', dobles: {
  inquiryInfo_: () => ({ uuid: 'u1', propId: 'p1', propiedad: PROP, huesped: 'Persona', idioma: 'es', checkin: '2027-01-10', checkout: '2027-01-12', plataforma: 'booking' }), inquiryProgramado_: () => null, ocupacionFechas_: () => ({ libre: true, reservas: [] }),
  inqPrevio_: () => false, horarioAtender_: () => null, horarioCuidar_: (c, t) => ({ texto: t }), promesaAsegurar_: (c, t) => ({ texto: t }), disculpaHoras_: () => 99, registrarEnvioInq_: () => {} } });
  m.r = m.g.inquiryResponder_('inq:u1', '¿Tienen piscina?', 'Persona', { modo: 'AUTO' }, 0); m.sale = m.S.hosp.filter(x => x.m === 'post').map(x => x.t); return m; };
caso('1a. consulta: quien escribe y quien revisa leen solo lo público', () => { const m = inq('La piscina abre de 7 a 21.'); return m.S.ia.length === 2 && m.S.ia.every(x => !trae(x.u).length); });
caso('1b. consulta: lo público sigue y la respuesta sale', () => { const m = inq('La piscina abre de 7 a 21.'); return /Piso: 7/.test(m.S.ia[0].u) && /piscina abre de 7 a 21/.test(m.S.ia[0].u) && /mascotas pequeñas/.test(m.S.ia[0].u) && m.sale.join() === 'La piscina abre de 7 a 21.'; });
caso('1c. consulta: lo que no es público no sale', () => ['Está en ' + DIRE + '.', 'Mira ' + MAPA, 'Usa Terraza77x en la terraza.', 'Marca 5297.', 'Es 8341.'].every(t => !inq(t).sale.length));

caso('1d. consulta: quien revisa lee la misma base que quien escribe', () => { const base = u => ['mascotas pequeñas', 'llega un día antes', 'piscina abre'].every(x => u.indexOf(x) >= 0); const m = inq('Aceptamos mascotas pequeñas.'); return base(m.S.ia[0].u) && base(m.S.ia[1].u); });

/* ── 2. La cola ── */
caso('2a. sin confirmar: el turno lleva solo lo público', () => { const c = ctxDe({ estado: 'request' }).c; return c.sinConfirmar === true && !trae(todo(c)).length; });
caso('2b. sin confirmar: lo público sigue', () => { const t = todo(ctxDe({ estado: 'request' }).c); return ['Piso: 7', 'mascotas pequeñas', 'piscina abre de 7 a 21', 'terraza tiene sombra', 'llega un día antes'].every(x => t.indexOf(x) >= 0); });
caso('2c. confirmada: no pierde nada', () => ['accepted', 'confirmed', 'checked_in'].every(e => { const c = ctxDe({ estado: e }).c; return !c.sinConfirmar && trae(todo(c)).length === PRIVADO.length; }));

const pub = (sec, gen) => { const g = mundo().g; if (gen) vm.runInContext('KB_GENERAL_ = { secciones: ' + JSON.stringify([sec]) + ' }', g); else vm.runInContext('KB_GENERAL_ = null', g); return g.conocimientoPublico_(sec, PROP, []); };
caso('2d. el recorte vale también en lo general y sin números', () => ['Entra por la reja gris', 'Para subir usa la escalera azul', 'La clave del WiFi es Solymar', 'Red: CasaPrueba', 'La dirección es Avenida Falsa 9-99', 'Estamos en la 6a avenida 1-20', 'La llave está en la maceta', 'Marca el botón verde'].every(l => pub('## Tema\nHay sábanas y toallas.\n' + l + '.', true) === '## Tema\nHay sábanas y toallas.' && pub('## Tema\nHay sábanas y toallas.\n' + l, false) === '## Tema\nHay sábanas y toallas.'));
caso('2e. en un párrafo general se va la frase, no el párrafo', () => pub('## Tema\nHay toallas. Entra por la reja gris. Aceptamos mascotas.', true) === '## Tema\nHay toallas. Aceptamos mascotas.');
caso('2f. las políticas siguen igual', () => ['El código llega un día antes por la plataforma.', 'El check-in es desde las 15:00 y la salida a las 11:00.', 'El WiFi es de 200 Mbps en todo el apartamento.', 'Las visitas, solo de 06:00 a 18:00 y con autorización.', 'Para llegar antes del check-in, escríbenos el día anterior.', 'La dirección se comparte al completar el registro.', 'La red de apartamentos de Spacio AM está en la ciudad.', 'Aceptamos tarjeta de crédito.'].every(l => pub('## Tema\n' + l, true) === '## Tema\n' + l && pub('## Tema\n' + l, false) === '## Tema\n' + l));
const recorta = l => [true, false].every(g => pub('## Tema\nHay toallas.\n' + l, g) === '## Tema\nHay toallas.'), queda = l => [true, false].every(g => pub('## Tema\nHay toallas.\n' + l, g) === '## Tema\nHay toallas.\n' + l);
caso('2f2. el recorte, con otras formas de escribirlo', () => ['WiFi CasaPrueba clave Solymar', 'La clave del WiFi, Solymar', 'Contraseña de la red CasaPrueba Solymar', 'Internet CasaPrueba, contraseña Solymar', 'WiFi network CasaPrueba password Solymar', 'Wi-Fi password Solymar', 'The password for the internet Solymar', 'La clave del WiFi Solymar te llega un día antes', 'WiFi CasaPrueba\nclave la de siempre Solymar'].filter(l => !recorta(l) && !/\n/.test(l) || /Solymar/.test(pub('## Tema\nHay toallas.\n' + l, true) + pub('## Tema\nHay toallas.\n' + l, false))).length === 0);
caso('2f3. con el WiFi, ni la frase que dice cuándo llega; el código de la puerta, sin WiFi, sí', () => ['La clave del WiFi te llega un día antes.', 'Recibes la contraseña del WiFi al completar el registro.', 'WiFi clave enviar', 'La clave del WiFi es siempre llegada', 'Recibes la clave del WiFi: apartamento', 'La clave del WiFi te llega: 83 41', 'La clave del WiFi te llega, es 12-34', 'La clave del WiFi te llega: h.o.l.a', 'La clave del WiFi te llega un dia antes ☀sol☀', 'Te envío la clave: Sol'].every(recorta) && queda('El código llega un día antes por la plataforma.'));
caso('2f4. las frases de todos los días siguen', () => ['Aceptamos pagos con tarjeta en la recepción.', 'El desayuno se sirve en el lobby, baja a las 8.', 'Puedes pagar con tarjeta de crédito en la recepción.', 'Puedes entrar con tu mascota.', 'Para llegar al aeropuerto, pide un taxi con tiempo.', 'Hay WiFi rápido e internet por cable.', 'El desayuno se sirve en la cafetería.', 'El WiFi es gratis y la piscina abre a las 7.', 'Hay un código de vestimenta en el restaurante.', 'Para llegar al centro toma un taxi.'].filter(l => !queda(l)).length === 0);
caso('2f5. y las parecidas que sí son de acceso, no', () => ['La tarjeta está en la caja gris.', 'Entra con la tarjeta por el lobby.', 'Para llegar al apartamento toma el pasillo gris.', 'Las llaves se dejan en la maceta.', 'Paga la tarjeta está en la maceta.', 'Recibimos la tarjeta en la recepción gris.', 'Para llegar al sótano usa la rampa.', 'Para llegar a la garita, camina dos cuadras.', 'Para llegar a la recepción, cruza el patio.', 'Baja al sótano y toma el pasillo.', 'Pasa con el código.', 'Sube con la llave gris.', 'Entra con tu tarjeta.'].every(recorta));
caso('2f6. tampoco con otras palabras ni cuando la frase sigue', () => ['El código es 83 41', 'El código: 8-3-4-1', 'Pide la llave al guardia', 'La llave te la da el guardia', 'Recoge tu tarjeta con el guardia', 'El guardia te entrega las llaves', 'Toma el pasillo gris', 'Toma el ascensor de atrás', 'Toma el elevador', 'Baja al lobby. Pide la llave al guardia.', 'Baja al lobby, la llave está en la maceta', 'Baja al lobby, la llave te la da el guardia', 'Baja al lobby y pide la llave al guardia', 'Baja al lobby y pide tu tarjeta', 'Sube al bar y entra por la puerta gris', 'Sube al bar y entra a la izquierda', 'Sube al lobby y toma el pasillo gris', 'Sube al gimnasio, al fondo queda el apartamento', 'Baja al lobby y cruza a la torre B', 'Baja al spa y usa el elevador de servicio', 'Sube al lobby por la rampa', 'Baja al lobby, el portón se abre con el control', 'Baja al lobby: código 83 41', 'Baja al lobby y luego sube al piso 7', 'Baja al bar por las gradas', 'Sube al barrio', 'Baja al sótano'].every(recorta));
caso('2g. WhatsApp, Instagram y Messenger sin reserva: el mismo recorte y sus textos de siempre', () => ['wa:50200000000', 'ig:1', 'fb:1'].every(id => { const m = mundo({ dobles: { conocimiento_: () => '## Piscina\nAbre de 7 a 21.\nCódigo de la piscina: 6612', redesContexto_: () => {} } }), c = m.g.contexto_(id, HILO, 'AUTO'); return /Abre de 7 a 21/.test(c.conocimiento) && !/6612/.test(c.conocimiento) && !c.sinConfirmar && /no tiene reserva/.test(c.propiedadInfo); }));
const fue = (estado, claro) => { const G = []; const m = mundo({ estado, ia: () => JSON.stringify({ claro: !!claro, respuesta: claro ? 'Sí hay' : '', fuente: 'ficha' }), dobles: { fuentesTema_: () => ({ clave: 'tv', pregunta: '¿Hay TV?', llaves: [] }), fuentesCache_: () => null, fuentesFotosAnuncio_: () => [], fuentesFotosLimpieza_: () => [], fuentesGuardar_: (p, t, r) => G.push(r.estado), fuentesTextoHosp_: () => 'address: ' + DIRE + '\namenities: TV' } });
  m.c = m.g.contexto_('res-1', HILO, 'AUTO'); m.c.nivel = 'VERDE'; m.g.respuestaConFuentes_(m.c); m.G = G; return m; };
caso('2h. con fuentes: sin confirmar no deja guardado un «no hay dato» y lee solo lo público', () => { const m = fue('request'); return !m.G.length && m.S.ia.length === 1 && !trae(m.S.ia[0].u).length && /amenities: TV/.test(m.S.ia[0].u); });
caso('2i. con fuentes, confirmada: guarda y lee lo mismo de siempre', () => { const m = fue('accepted'); return m.G.join() === 'sin_dato' && trae(m.S.ia[0].u).indexOf(DIRE) >= 0 && fue('request', true).G.join() === 'respondida'; });

/* ── 3. Si el recorte falla ── */
caso('3a. si el recorte falla, el turno sigue sin datos', () => { const c = ctxDe({ estado: 'request', dobles: { tokensPrivados_: () => { throw new Error('x'); } } }).c; return c.sinConfirmar === true && c.propiedadInfo === '' && c.conocimiento === '' && c.apartamento === '' && c.propiedadPublica === 'Spacio AM' && c.tokensPrivados.indexOf('703') >= 0; });
caso('3b. confirmada: ese camino no la toca', () => trae(todo(ctxDe({ dobles: { tokensPrivados_: () => { throw new Error('x'); } } }).c)).length === PRIVADO.length);

/* ── 4. Promesas vencidas ── */
const prom = (estado, vivo, conv) => { const m = mundo({ estado: vivo || estado, ia: s => /VERIFICADOR/.test(s) ? '{"ok":true}' : JSON.stringify({ mensaje: 'Gracias por tu paciencia. La piscina abre de 7 a 21.', resuelve: 'todo', falta_dato: '', cortesia_usd: 0, por_que: 'x' }) });
  m.p = m.g.promdPropuesta_(conv || 'res-1', [{ que: 'el horario', propiedad: PROP, huesped: 'Persona' }], HILO, { checkin: '2026-12-22', checkout: '2026-12-26', status: estado, tipo: 'reserva' }, { disponible: 0 }); m.rv = m.g.promdRevisar_(m.p); return m; };
caso('4a. sin confirmar: quien escribe y quien revisa leen solo lo público', () => ['request', 'not accepted', 'cancelled', ''].every(e => { const m = prom(e, e || 'request'); return m.S.ia.length === 2 && m.S.ia.every(x => !trae(x.u).length); }));
caso('4b. sin confirmar: lo privado lo frena el código', () => { const m = prom('request'); m.p.mensaje = 'Marca 5297.'; return m.g.promdRevisar_(m.p).ok === false; });
caso('4c. confirmada: no pierde nada', () => { const m = prom('accepted'); return m.rv.ok && trae(m.S.ia[0].u).length === PRIVADO.length; });
caso('4d. recién aceptada: manda el estado de ahora', () => { const m = prom('request', 'accepted'); return trae(m.S.ia[0].u).length === PRIVADO.length; });

/* ── 5. Lo que reconoce el código ── */
caso('5a. reconoce lo privado escrito en texto libre', () => { const g = mundo().g, t = g.tokensPrivados_(PROP, g.infoPropiedad_(PROP, 'es'), ''); return ['703', 'claveprincipal', 'Terraza77x', '8341', '5297', DIRE, MAPA].every(x => t.indexOf(x) >= 0); });
caso('5b. no confunde palabras comunes', () => { const g = mundo().g, t = g.tokensPrivados_(PROP, 'Piso: 7\nNota WiFi: la contraseña: está en la guía de tu reserva\nCerradura: inteligente. El código NO está aquí: llega por la plataforma un día antes.\nTip: recepción 24hrs y WiFi de 200 Mbps', ''); return t.join() === '703'; });
caso('5c. una fecha o un año no es una clave', () => mundo().g.clavesFicha_('Tip: el código llega el 2026-12-24, desde 2026').length === 0);

/* ── 6. Por teléfono ── */
const voz = (fila, vivo, code) => { const m = mundo({ estado: vivo, code: code || 200, filas: [Object.assign({ code: 'PRUEBA1', property_name: PROP, checkin_date: '2026-12-22', checkout_date: '2026-12-26', reservation_uuid: 'res-1' }, fila)] }); m.r = m.g.vozPropertyInfo_({ code: 'PRUEBA1' }); return m; };
caso('6a. sin confirmar: solo lo general', () => ['request', 'not accepted', 'pending', 'checkpoint', ''].every(e => { const r = voz({ reservation_status: e }, 'request').r; return r.found === false && !!r.decir && !trae(JSON.stringify(r)).length; }));
caso('6b. cancelada, o sin poder comprobarlo: solo lo general', () => voz({ reservation_status: 'cancelled' }, 'accepted').r.found === false && voz({ reservation_status: '' }, '', 500).r.found === false);
caso('6c. confirmada: no pierde nada, sin otra lectura', () => [{ reservation_status: 'accepted' }, { status: 'confirmed' }, { reservation_status: 'Accepted' }].every(f => { const m = voz(f, 'request'); return m.r.found === true && !m.S.hosp.length && trae(m.r.info + m.r.knowledge).length === PRIVADO.length; }));
caso('6d. la hoja atrasada: manda el estado de ahora', () => voz({ reservation_status: 'request' }, 'accepted').r.found === true && voz({}, 'accepted').r.found === true);
caso('6e. sin estado ni conversación en la hoja: se busca por su código', () => { const f = est => { const pedidos = [], m = mundo({ estado: est, filas: [{ code: 'PRUEBA1', property_name: PROP, checkin_date: '2026-12-22', checkout_date: '2026-12-26' }], dobles: { reservaConv_: (c, r, v) => { pedidos.push(c + v); return { conv_id: 'res-1' }; } } }); return [m.g.vozPropertyInfo_({ code: 'PRUEBA1' }).found, pedidos.join()].join(); }; return f('accepted') === 'true,PRUEBA1corto' && f('request') === 'false,PRUEBA1corto'; });
const busca = (fila, vivo) => { const m = mundo({ estado: vivo, filas: [Object.assign({ code: 'PRUEBA1', property_name: PROP, checkin_date: '2026-12-22', checkout_date: '2026-12-26', reservation_uuid: 'res-1', guest_first_name: 'Persona' }, fila)] }); return m.g.vozLookupHuesped_({ code: 'PRUEBA1', usar_telefono: false }); };
caso('6f. al ubicar la reserva: sin confirmar no queda validada; cancelada no aparece', () => { const r = busca({ reservation_status: 'request' }, 'request'); return r.found && r.verified === false && r.reserva_confirmada === false && !!r.decir && busca({ reservation_status: 'cancelled' }, 'accepted').found === false; });
caso('6g. al ubicar la reserva, confirmada: igual que siempre', () => { const r = busca({ reservation_status: 'accepted' }, 'request'); return r.found && r.verified === true && !('reserva_confirmada' in r) && !r.decir; });

/* ── 7. Lo que Alma manda sola ── */
const sola = (o, quien, veces) => { const m = mundo(o); for (let i = 0; i < (veces || 1); i++) m.r = m.g.hubResponder_('res-1', 'Hola', quien || 'Alma (gestión)', 'plataforma'); return m; };
caso('7a. sin poder comprobar el estado: no sale y el equipo lo sabe una vez', () => [{ code: 500 }, { code: 0 }, { estado: '' }, { estado: 'unknown' }].every(o => { const m = sola(o, '', 3); return !m.S.sale.length && !m.r.ok && m.S.avisos.length === 1 && m.S.avisos[0].conv === 'res-1'; }));
caso('7b. si la lectura se cae: tampoco sale', () => { const m = sola({ dobles: { hosp_: () => { throw new Error('x'); } } }); return !m.S.sale.length && m.S.avisos.length === 1; });
caso('7c. una solicitud: no sale y no hace falta avisar', () => { const m = sola({ estado: 'request' }); return !m.S.sale.length && !m.S.avisos.length; });
caso('7d. confirmada: sale igual', () => ['accepted', 'confirmed', 'checked_in', 'cancelled'].every(e => { const m = sola({ estado: e }); return m.S.sale.length === 1 && !m.S.avisos.length; }));
caso('7e. una persona escribe igual', () => sola({ code: 500 }, 'Juan').S.sale.length === 1);
const on = { autoConv_: () => ({ estado: 'on' }) };
caso('7f. Alma activada a mano: lo que sale solo mira el estado; una persona y una confirmada, igual', () => { const e = (estado, q) => sola({ estado, dobles: on }, q).S.sale.length; return e('request') === 0 && e('request', 'Alma (rutina de cada hora)') === 0 && e('request', 'Juan') === 1 && e('accepted') === 1; });
const rut = (estado, dobles, que, msg) => { const m = mundo({ estado, dobles }), f = { conv_id: 'res-1', propiedad: PROP, que: que || 'la clave del wifi', tipo: que ? 'confirmacion' : 'wifi' }; const rv = m.g.rutHRevisar_(f, { mensaje: msg || 'La clave es claveprincipal.', hilo: '' }, [{ respuesta: 'x' }]); m.ok = rv.ok; m.conf = /RESERVA_CONFIRMADA: true/.test(m.S.ia.map(x => x.u).join()); return m; };
caso('7g. la rutina: solicitud (también activada a mano) o cancelada, no', () => !rut('request').ok && !rut('request', on).ok && !rut('cancelled').ok && !rut('cancelled', null, 'el horario', 'Marca 5297.').ok && !rut('', on).ok);
caso('7h. la rutina: confirmada, igual que siempre', () => { const a = rut('accepted'), b = rut('accepted', on); return a.ok && a.conf && b.ok && b.conf; });

console.log((fallo ? '✗ ' : 'OK ') + 'refuerzos de privacidad (' + n + ' casos)');
process.exit(fallo);

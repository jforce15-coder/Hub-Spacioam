/* Prueba con dobles de «respuestas revisadas antes de salir» (Decisión 190). Carga entero apps-script como lo hace Google y corre
   los caminos de verdad que le escriben a un huésped fuera de la cola: la consulta sin reserva (inquiryResponder_, con y sin el
   automático de Hospitable), la consulta en fechas ocupadas (inqOcupada_), la gestión de una promesa vencida (promdGestionar_) y la
   rutina de cada hora (rutinaHora_). Solo se doblan internet (la IA y los envíos) y las hojas. El revisor aprueba, rechaza o no
   contesta, y se mira qué sale. Quitando cada revisión, su caso cae. Sin IA, sin envíos y sin textos reales.
   node .github/fuera-revisado.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0, n = 0; const ok = (c, m) => { n++; if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const FUENTES = fs.readdirSync(DIR).filter(f => /\.js$/.test(f)).map(f => ({ f: f.normalize('NFC'), t: fs.readFileSync(path.join(DIR, f), 'utf8') }));
const COMPILADO = {};
const BIEN = '{"ok":true}', MAL = '{"ok":false,"categoria":1,"problema":"inventa un horario"}', CAIDO = null;
const RESP = 'La piscina abre de 7 a 21 horas, según la ficha.', AUTO = 'Hola, gracias por escribir. Con gusto te recibimos en estas fechas; cualquier duda, aquí estamos.';

/* o: { revisor (texto o null = no contesta), quita: [[archivo, texto, reemplazo]], dobles(S) } */
function mundo(o) {
  o = Object.assign({ revisor: BIEN }, o);
  const S = { rev: [], escribe: [], hosp: [], hub: [], marcas: [], tarjetas: [], props: {} }, nada = () => {};
  const mudo = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : mudo, apply: () => mudo });
  const g = { console: { log: nada, warn: nada, error: nada }, Utilities: { formatDate: (d, z, f) => f === 'yyyy-MM-dd' ? '2026-12-23' : f === 'H' ? '12' : '12:00', sleep: nada, getUuid: () => 'u', computeDigest: () => [1], base64EncodeWebSafe: () => 'k', DigestAlgorithm: {}, Charset: {} },
    SpreadsheetApp: { flush: nada }, Session: mudo, GmailApp: mudo, DriveApp: mudo, ScriptApp: { getProjectTriggers: () => [], newTrigger: () => mudo }, HtmlService: mudo, ContentService: mudo, XmlService: mudo,
    CacheService: { getScriptCache: () => ({ get: () => null, put: nada, remove: nada, removeAll: nada }) }, LockService: { getScriptLock: () => ({ hasLock: () => true, tryLock: () => true, releaseLock: nada }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => k in S.props ? S.props[k] : null, setProperty: (k, v) => { S.props[k] = String(v); }, deleteProperty: nada, getProperties: () => S.props }) },
    UrlFetchApp: { fetch: () => { throw new Error('sin internet en la prueba'); }, fetchAll: () => { throw new Error('sin internet en la prueba'); } } };
  vm.createContext(g);
  FUENTES.forEach(x => {
    let t = x.t; (o.quita || []).filter(q => q[0] === x.f).forEach(q => { if (t.indexOf(q[1]) < 0) throw new Error('la prueba quita algo que no está en ' + x.f + ': ' + q[1]); t = t.split(q[1]).join(q[2] || ''); });
    (t === x.t ? (COMPILADO[x.f] = COMPILADO[x.f] || new vm.Script(t, { filename: x.f })) : new vm.Script(t, { filename: x.f })).runInContext(g);
  });
  require('./privado-dobles')(g, { jefe: 'jefe@prueba' });
  Object.assign(g, {
    /* La IA: el revisor se reconoce por su prompt; los demás, por lo que piden. */
    prompt_: k => 'P:' + k, reglas_: () => '', reglasHuespedes_: () => '', estilo_: () => '', modeloDe_: (f, a) => a, almaIdentidad_: () => 'Alma.',
    claude_: (m, max, sys, usr) => {
      const s = typeof sys === 'string' ? sys : JSON.stringify(sys);
      if (/^P:VERIFICADOR/.test(s)) { S.rev.push(typeof usr === 'string' ? usr : JSON.stringify(usr)); if (o.revisor === CAIDO) throw new Error('Tiempo de espera agotado'); return o.revisor; }
      S.escribe.push(s.slice(0, 40));
      if (/^P:INQUIRY_EVALUAR/.test(s)) return JSON.stringify({ hay_pregunta: true, puede_responder: true, pregunta: 'horario de la piscina', respuesta: o.resp || RESP, idioma: 'es' });
      if (o.fusion && /^P:INQUIRY_FUSIONAR/.test(s)) return o.fusion;
      if (/^P:INQUIRY_FUSIONAR/.test(s)) return RESP + '\n\n' + AUTO;
      if (/fechas que YA ESTÁN RESERVADAS/.test(s)) return 'Hola, te saluda Alma. Esas fechas ya no están libres; ¿tienes flexibilidad?';
      if (/nadie lo hizo/.test(s)) return JSON.stringify({ mensaje: 'Gracias por tu paciencia. La piscina abre de 7 a 21 horas.', resuelve: 'todo', falta_dato: '', cortesia_usd: 0, por_que: 'x' });
      if (/respuestas que el equipo ya dio/.test(s)) return JSON.stringify({ responder: true, mensaje: 'Hola, la piscina abre de 7 a 21 horas.', por_que: 'x' });
      throw new Error('llamada a la IA que la prueba no espera: ' + s.slice(0, 80));
    },
    /* La consulta */
    inquiryInfo_: c => ({ uuid: String(c).replace(/^inq:/, ''), propId: 'p1', propiedad: 'Apto 1', huesped: 'Persona', idioma: 'es', checkin: '2027-01-10', checkout: '2027-01-12', plataforma: o.plataforma || 'airbnb' }),
    inquiryProgramado_: () => o.prog ? { id: 's1', texto: AUTO, envio: '' } : null, ocupacionFechas_: () => ({ libre: o.ocupada ? false : true, reservas: [] }), inqPrevio_: () => false,
    horarioAtender_: () => o.horario ? { tipo: 'early', texto: 'El ingreso temprano depende del calendario.', idioma: 'es' } : null, horarioSaludo_: () => 'Hola.', horarioCuidar_: (c, t) => ({ texto: t, cambio: false }),
    infoPropiedad_: () => 'FICHA: piscina de 7 a 21 horas.\nApartamento / unidad: 1204', conocimiento_: () => '', distanciaBloque_: () => '', inqSinPrivado_: (p, f, t) => t, disculpaHoras_: () => 99, promesaAsegurar_: (c, t) => ({ texto: t, promesa: o.promesa ? { id: 'p9' } : null }), promesaAnular_: id => { S.anuladas = (S.anuladas || []).concat(id); return true; },
    cfg_: () => 0, dispSolicitud_: () => '(sin opciones)', registrarEnvioInq_: nada, cancelarHosp_: () => ({ code: 200 }),
    hosp_: (m, u, b) => { S.hosp.push({ m, u, t: b && b.body }); return { code: 200 }; },
    /* Las promesas */
    leerControl_: () => ({ toggle: 'ON', modo: 'AUTO' }), presDisponible_: () => ({ disponible: 0 }), presUsar_: () => ({ ok: true }), presAnular_: nada,
    hubResponder_: (c, t, q) => { S.hub.push({ c, t, q }); return { ok: true }; }, hiloConv_: () => ({ code: 200, hilo: [{ tipo: 'guest', texto: '¿A qué hora abre la piscina?' }] }),
    promFilas_: () => ({ sh: null, filas: o.filas || [] }), promCerrar_: nada, promdEscGuardar_: (sh, f, e) => { S.marcas.push(e.gestion || ''); f.escalada = JSON.stringify(e); },
    pendFilas_: () => [{ id: 'pd1', estado: 'abierto', detalle: 'Tarjeta', tarjeta: '{}' }], promdTarjetaCambiar_: (x, c, d) => { S.tarjetas.push(d || ''); }, pendCerrarCon_: nada, chatPrincipal_: () => null, vozAvisoPoner_: nada,
    /* La rutina de cada hora: solo su paso 2 */
    vigenciaPasada_: undefined, jornadaRutina_: undefined, regCierreAuto_: undefined, regSeguirSolos_: undefined, regQuietoRevisar_: undefined, promesasRepasar_: nada, vigFiltrar_: undefined,
    rutHFuentes_: () => [{ conv: 'otra', propiedad: 'Apto 1', pregunta: 'horario piscina', respuesta: 'La piscina abre de 7 a 21 horas.' }], rutHParecidas_: (f, fu) => fu, rutHDecisiones_: () => ({ vivas: 0, cerradas: 0 }), rutHHistorial_: nada, rutHResumen_: nada,
    promViva_: f => f.estado !== 'cerrada', promTipo_: () => 'confirmacion', promEsInterna_: () => false, promSinNumeros_: t => t
  }, o.dobles ? o.dobles(S) : {});
  return { S, g };
}
const CD = 'Código.js', PD = 'promesadueno.js', RH = 'rutinahora.js';
const consulta = o => { const m = mundo(o); m.r = m.g.inquiryResponder_('inq:u1', '¿A qué hora abre la piscina?', 'Persona', { modo: o && o.modo || 'AUTO' }, Date.now() - 3600000); return m; };
const enviado = m => m.S.hosp.filter(x => x.m === 'post' || x.m === 'patch').map(x => x.t);

/* ── 1. Consulta sin el automático (respuesta directa) ── */
{ const a = consulta({ plataforma: 'booking' }); ok(a.S.rev.length === 1 && enviado(a).length === 1 && enviado(a)[0] === RESP && a.r.estado === 'respondido', '1a. consulta: con el sí del revisor sale una vez, igual');
  ok(/RESERVA_CONFIRMADA: false/.test(a.S.rev[0]) && /RESERVA SIN CONFIRMAR · datos que SÍ puedes compartir/.test(a.S.rev[0]) && /LIBRES/.test(a.S.rev[0]) && /piscina\?/.test(a.S.rev[0]), '1b. el revisor ve la ficha, el calendario, la pregunta y la reserva sin confirmar');
  const b = consulta({ plataforma: 'booking', revisor: MAL }); ok(!enviado(b).length && b.r.estado === 'borrador' && /revisión frenó/.test(b.r.razon) && b.r.texto === RESP, '1c. consulta: con un rechazo no sale y queda retenida con su borrador');
  const c = consulta({ plataforma: 'booking', revisor: CAIDO }); ok(!enviado(c).length && c.r.sinRevision === true && !c.r.estado, '1d. consulta: si el revisor no contesta no sale y el turno vuelve a la cola');
  const d = consulta({ plataforma: 'booking', modo: 'SOMBRA' }); ok(!enviado(d).length && !d.S.rev.length && d.r.estado === 'sombra', '1e. en sombra no sale nada y no se gasta en revisar');
  const e = consulta({ plataforma: 'booking', revisor: MAL, promesa: true }); ok((e.S.anuladas || []).join() === 'p9', '1g. la promesa de un texto frenado se anula: al huésped no se le dijo nada');
  const f = consulta({ plataforma: 'booking', resp: 'Tu apartamento es el 1204, la piscina abre a las 7.' }); ok(!enviado(f).length && !f.S.rev.length && f.r.estado === 'borrador' && /sin reserva confirmada/.test(f.r.razon), '1h. sin reserva, el número de apartamento de la ficha frena en el código, antes del modelo');
  const fq = consulta({ plataforma: 'booking', resp: 'Tu apartamento es el 1204, la piscina abre a las 7.', quita: [[CD, "if (!o.confirmada && fugaSinConfirmar_(", "if (false && fugaSinConfirmar_("]] }); ok(enviado(fq).length === 1, '1i. (sin ese freno, el revisor lo aprobaría porque está en la ficha: la prueba lo ve)');
  const q = consulta({ plataforma: 'booking', revisor: MAL, quita: [[CD, "if (ia) { const rv = inqRevisar_(inf, s_(ev.respuesta).trim(), fuentes); if (!rv.ok) return inqFrenada_(base, rv, ev, preaprobar, pa); }"]] });
  ok(enviado(q).length === 1, '1f. (sin la revisión de la respuesta directa, el rechazo saldría: la prueba lo ve)'); }

/* ── 2. Consulta con el automático (fusión) ── */
{ const a = consulta({ prog: true }); ok(a.S.rev.length === 1 && enviado(a).length === 1 && a.S.hosp[0].m === 'patch' && /MENSAJE AUTOMÁTICO DE HOSPITABLE/.test(a.S.rev[0]), '2a. fusión: se revisa lo que sale, con el automático como fuente');
  const b = consulta({ prog: true, revisor: MAL }); ok(!enviado(b).length && b.r.estado === 'borrador' && /automático sale tal cual/.test(b.r.razon), '2b. fusión rechazada: no se toca el automático y queda retenida');
  const c = consulta({ prog: true, revisor: CAIDO }); ok(!enviado(c).length && c.r.sinRevision === true, '2c. fusión sin revisor: no sale y vuelve a la cola');
  const q = consulta({ prog: true, revisor: MAL, quita: [[CD, "if (!rvF.ok) return inqFrenada_(base, rvF, ev, ' · el automático sale tal cual', pa);"]] });
  ok(enviado(q).length === 1, '2d. (sin la revisión de la fusión, el rechazo saldría: la prueba lo ve)'); }

/* ── 2b. El idioma de la pregunta. Decisión 224 (docs/decisiones/224-no-contestar-es-una-senal.md) ── */
{ const EN = 'Hi, the pool is open from seven to nine and there are towels in the bathroom for you.', a = consulta({ plataforma: 'booking', resp: EN, promesa: true });
  ok(!enviado(a).length && a.r.estado === 'borrador' && /idioma/.test(a.r.razon) && a.r.texto === EN && (a.S.anuladas || []).join() === 'p9', '2e. consulta en español con la respuesta en inglés: no sale y queda retenida con su borrador');
  const avisos = o => { const l = []; const m = consulta(Object.assign({}, o, { dobles: () => ({ avisarAdmins_: (a, t, c, d) => l.push({ a, t, d }) }) })); m.l = l; return m; };
  const b = avisos({ plataforma: 'booking', resp: EN }); ok(!enviado(b).length && b.l.length === 1 && /otro idioma/.test(b.l[0].a) && b.l[0].d === 'inq:u1' && b.l[0].t.indexOf(EN) > 0, '2g. y el equipo recibe un aviso con el borrador');
  const c = avisos({ prog: true, fusion: EN + ' ' + EN }); ok(!enviado(c).length && c.r.estado === 'borrador' && c.l.length === 1 && /otro idioma/.test(c.l[0].a), '2h. con el automático, igual: no se toca y llega un aviso');
  const d = avisos({ plataforma: 'booking', revisor: MAL }); ok(!enviado(d).length && d.l.length === 1 && /revisión/.test(d.l[0].a) && !/análisis interno/.test(d.l[0].t), '2i. si la frena el revisor, también llega un aviso');
  ok(!avisos({ plataforma: 'booking', revisor: CAIDO }).l.length && !avisos({ plataforma: 'booking' }).l.length, '2j. sin revisor vuelve a la cola y, si sale, no avisa');
  const m = mundo({ plataforma: 'booking', resp: EN }); m.r = m.g.inquiryResponder_('inq:u1', 'Hi, what time is the pool open?', 'Persona', { modo: 'AUTO' }, Date.now() - 3600000); ok(enviado(m)[0] === EN, '2f. y si preguntó en inglés, sale'); }

/* ── 3. Lo que escribe el código no se revisa ── */
{ const a = consulta({ plataforma: 'booking', horario: true }); ok(!a.S.rev.length && enviado(a).length === 1, '3. el texto fijo del pedido de horario sale sin gastar en revisar'); }

/* ── 4. Fechas ocupadas: si no aprueba, sale el texto fijo ── */
{ const a = consulta({ ocupada: true, plataforma: 'booking' }); ok(a.S.rev.length === 1 && enviado(a)[0] === 'Hola, te saluda Alma. Esas fechas ya no están libres; ¿tienes flexibilidad?', '4a. ocupada: con el sí del revisor sale lo que escribió la IA');
  [MAL, CAIDO].forEach((r, i) => { const b = consulta({ ocupada: true, plataforma: 'booking', revisor: r }); ok(enviado(b).length === 1 && /ese apartamento ya está reservado/.test(enviado(b)[0]), '4' + 'bc'[i] + '. ocupada ' + (r ? 'rechazada' : 'sin revisor') + ': sale el texto fijo, no el de la IA'); });
  const q = consulta({ ocupada: true, plataforma: 'booking', revisor: MAL, quita: [[CD, "if (txt && ctrl.modo !== 'SOMBRA' && !inqRevisar_(", "if (false && !inqRevisar_("]] });
  ok(/flexibilidad\?$/.test(enviado(q)[0]), '4d. (sin la revisión de fechas ocupadas, el rechazo saldría: la prueba lo ve)'); }

/* ── 5. La cola: una consulta sin revisión vuelve a intentarse ── */
{ const t = FUENTES.filter(x => x.f === CD)[0].t; ok(/if \(r && r\.sinRevision\) return reintentar_\(sh, lider, r\.nota\);/.test(t), '5. procesarTurno_ devuelve a la cola la consulta sin revisión (reintentar_: al tercero, a una persona)'); }

/* ── 6. La gestión de una promesa vencida ── */
const gestion = o => { const m = mundo(o), venc = [{ id: 'f1', que: 'el horario de la piscina', propiedad: 'Apto 1', huesped: 'Persona', escalada: JSON.stringify({ pd: 'pd1', ts: 1, gestion: '' }) }];
  const prop = m.g.promdPropuesta_('res1', venc, [{ tipo: 'guest', texto: '¿A qué hora abre la piscina?' }], { checkin: '2026-12-22', checkout: '2026-12-26', status: 'accepted' }, { disponible: 0 });
  m.prop = prop; m.r = m.g.promdGestionar_('res1', venc, prop, { sh: null, filas: [] }, Date.now(), {}); return m; };
{ const a = gestion(); ok(a.prop.ok && a.S.rev.length === 1 && a.S.hub.length === 1 && a.r === true && /POLÍTICAS BASE/.test(a.S.rev[0]), '6a. gestión: con el sí del revisor sale sola, y el revisor vio las políticas de la casa');
  const b = gestion({ revisor: MAL }); ok(!b.S.hub.length && b.r === false && /revisión no la aprobó/.test(b.S.marcas.join()) && /Sí, mándalo/.test(b.S.tarjetas.join()), '6b. gestión rechazada: no sale y la tarjeta dice que espera el sí de Juan');
  const c = gestion({ revisor: CAIDO }); ok(!c.S.hub.length && c.r === false && /el revisor no contestó/.test(c.S.marcas.join()), '6c. gestión sin revisor: no sale');
  const q = gestion({ revisor: MAL, quita: [[PD, 'var rv = promdRevisar_(prop);', 'var rv = { ok: true };']] }); ok(q.S.hub.length === 1, '6d. (sin la revisión de la gestión, el rechazo saldría: la prueba lo ve)'); }

/* ── 7. La rutina de cada hora ── */
const rutina = o => { const m = mundo(Object.assign({ filas: [{ id: 'f1', conv_id: 'res1', estado: 'vencida', tipo: 'confirmacion', que: 'confirmar el horario de la piscina', propiedad: 'Apto 1', huesped: 'Persona' }] }, o)); m.r = m.g.rutinaHora_({ ahora: Date.now() }); return m; };
{ const a = rutina(); ok(a.S.rev.length === 1 && a.S.hub.length === 1 && a.r.respondidas === 1 && /RESPUESTA ANTERIOR DEL EQUIPO A OTRO HUÉSPED/.test(a.S.rev[0]) && !/AVISOS INTERNOS:[^]*RESPUESTA ANTERIOR/.test(a.S.rev[0].split('JSON')[0]), '7a. rutina: con el sí del revisor sale, y el revisor vio las respuestas del equipo');
  [MAL, CAIDO].forEach((r, i) => { const b = rutina({ revisor: r }); ok(!b.S.hub.length && !b.r.respondidas && b.r.frenadas === 1, '7' + 'bc'[i] + '. rutina ' + (r ? 'rechazada' : 'sin revisor') + ': no sale y la promesa sigue esperando'); });
  const q = rutina({ revisor: MAL, quita: [[RH, 'var rv = rutHRevisar_(f, r, cand);', 'var rv = { ok: true };']] }); ok(q.S.hub.length === 1, '7d. (sin la revisión de la rutina, el rechazo saldría: la prueba lo ve)'); }

/* ── 8. Nadie nuevo manda sin revisar en estos caminos ── Dentro de rutinaHora_ y promdGestionar_, el envío va después de la revisión. */
{ const cuerpo = (f, fn) => { const t = FUENTES.filter(x => x.f === f)[0].t, i = t.indexOf('function ' + fn + '('); return t.slice(i, t.indexOf('\nfunction ', i + 10)); };
  const antes = (f, fn, rev) => { const c = cuerpo(f, fn), i = c.indexOf(rev), j = c.indexOf('hubResponder_('); return i > 0 && j > i; };
  ok(antes(RH, 'rutinaHora_', 'rutHRevisar_(') && antes(PD, 'promdGestionar_', 'promdRevisar_('), '8a. en la rutina y en la gestión, la revisión va antes de hubResponder_');
  const inq = cuerpo(CD, 'inquiryResponder_'), envios = (inq.match(/hosp_\('(post|patch)'/g) || []).length, revs = (inq.match(/inqRevisar_\(/g) || []).length;
  ok(envios === 3 && revs === 2 && cuerpo(CD, 'inqOcupada_').indexOf('inqRevisar_(') > 0, '8b. la consulta tiene sus 3 envíos y sus 2 revisiones (si se suma un envío, revísalo y actualiza esta cuenta)'); }

console.log((fallo ? '✗ ' : '✓ ') + n + ' casos');
process.exit(fallo);

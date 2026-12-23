/* Prueba con dobles de «sin revisión no sale» (Decisión 176). Carga entero apps-script como lo hace Google y corre la cola de
   verdad minuto a minuto (procesarColaPronto → procesarTurno_ → redactarVerificado_ → verificar_ → claude_ → iaMensajes_ →
   enviarPendiente_, y la red de agentechico.js). Solo se doblan internet, las hojas y la lectura de la reserva: el doble de
   internet contesta según quién pregunta (el clasificador, el redactor o el revisor), así que un fallo del revisor pasa por el
   código de verdad. Sin IA, sin envíos y sin textos reales. 23-dic-2026: con el revisor caído, en VERDE el mensaje salía sin
   revisar.
   node .github/sin-revision.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0, n = 0; const ok = (c, m) => { n++; if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const FUENTES = fs.readdirSync(DIR).filter(f => /\.js$/.test(f)).map(f => ({ f, t: fs.readFileSync(path.join(DIR, f), 'utf8') }));
const COD = FUENTES.filter(x => x.f.normalize('NFC') === 'Código.js')[0].t, COMPILADO = {};

/* Lo que contesta el revisor. null: tiempo agotado; número: ese código HTTP. */
const MALOS = { 'caído (500)': 500, 'saturado (529)': 529, 'sin tiempo': null, 'vacío': '', 'JSON cortado': '{"ok":tr', 'sin JSON': 'Todo bien, se puede enviar.', '«{}»': '{}', 'JSON de otra cosa': '{"nivel":"VERDE"}' };
const BIEN = '{"ok":true}', TEXTO = 'Hola, Persona. La piscina abre de 7 a 21 horas.';
const U = i => '00000000-0000-4000-8000-' + String(i).padStart(12, '0');

/* gente: [{ conv, texto, min }]. o: { revisor (texto, código o función(cuerpo, vez) → eso), nivel, redactor(vez), quita, en: { minuto: fn }, ctx, lento (ms por llamada al revisor) } */
function cola(gente, o) {
  o = Object.assign({ revisor: BIEN, nivel: 'VERDE' }, o);
  const lista = [].concat(gente).map((x, i) => Object.assign({ conv: U(i + 1), min: 0 }, typeof x === 'string' ? { texto: x } : x));
  const S = { props: { ALMA_ACTIVO: '1', IA_RESPALDO: '0' }, v: {}, envios: [], push: [], correo: [], wa: [], notif: [], log: [], rev: [], red: 0, escalado: 0, mas: 0, hilos: {}, revisor: o.revisor }, filas = [], cache = {}, nada = () => {};
  const mudo = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : mudo, apply: () => mudo });
  const g = { console: { log: nada, warn: nada, error: nada }, Utilities: { formatDate: (d, z, f) => f === 'yyyy-MM-dd' ? '2026-12-23' : '12:00', sleep: ms => { S.mas += ms; }, getUuid: () => 'u' }, SpreadsheetApp: { flush: nada }, Session: mudo, GmailApp: mudo, DriveApp: mudo, ScriptApp: { getProjectTriggers: () => [], newTrigger: () => mudo }, HtmlService: mudo, ContentService: mudo, XmlService: mudo, MimeType: mudo,
    CacheService: { getScriptCache: () => ({ get: k => k in cache ? cache[k] : null, put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; }, removeAll: nada }) },
    LockService: { getScriptLock: () => ({ hasLock: () => true, tryLock: () => true, releaseLock: nada }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => k in S.props ? S.props[k] : null, setProperty: (k, v) => { S.props[k] = String(v); }, deleteProperty: k => { delete S.props[k]; }, getProperties: () => S.props }) },
    UrlFetchApp: { fetch: () => { throw new Error('sin internet en la prueba'); }, fetchAll: () => { throw new Error('sin internet en la prueba'); } } };
  vm.createContext(g); g.__mas = () => S.mas;
  vm.runInContext('{ const D = Date; Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + __mas()); } static now() { return D.now() + __mas(); } }; }', g);
  FUENTES.forEach(x => {
    let t = x.t; (o.quita || []).filter(q => q[0] === x.f.normalize('NFC')).forEach(q => { if (t.indexOf(q[1]) < 0) throw new Error('la prueba quita algo que no está en ' + x.f + ': ' + q[1]); t = t.split(q[1]).join(q[2] || ''); });
    (t === x.t ? (COMPILADO[x.f] = COMPILADO[x.f] || new vm.Script(t, { filename: x.f })) : new vm.Script(t, { filename: x.f })).runInContext(g);
  });
  require('./privado-dobles')(g, { jefe: 'jefe@prueba' });
  const C = vm.runInContext('C', g), CAB = vm.runInContext('COLA_HEADERS', g), t0 = Date.now(), iso = () => new Date(Date.now() + S.mas).toISOString();
  const hoja = { getLastRow: () => filas.length + 1, getRange: (f, c, a, b) => ({ getValue: () => filas[f - 2][c - 1], getValues: () => filas.slice(f - 2, f - 2 + (a || 1)).map(v => v.slice(c - 1, c - 1 + (b || 1))), setValue: x => { filas[f - 2][c - 1] = x; } }) };
  const pone = (id, tipo, texto, x) => (S.hilos[id] = S.hilos[id] || []).push(Object.assign({ tipo, texto, created: iso(), auto: false, fotos: [], canal: 'hospitable' }, x));
  const resp = x => { if (x === null) throw new Error('Tiempo de espera agotado'); const c = typeof x === 'number' ? x : 200; return { getResponseCode: () => c, getContentText: () => JSON.stringify(c === 200 ? { content: x ? [{ type: 'text', text: x }] : [] } : { error: { message: 'x' } }) }; };
  Object.assign(g, {
    /* La IA: quién pregunta se ve en su prompt. */
    prompt_: k => 'P:' + k, uf_: (u, q) => { const c = JSON.parse(q.payload), sis = JSON.stringify(c.system || '');
      if (/P:VERIFICADOR/.test(sis)) { S.rev.push({ modelo: c.model, texto: JSON.stringify(c.messages), marca: /cache_control/.test(JSON.stringify(c.messages)) }); S.mas += o.lento || 0; return resp(typeof S.revisor === 'function' ? S.revisor(c, S.rev.length) : S.revisor); }
      if (/P:CLASIFICADOR/.test(sis)) return resp(JSON.stringify({ nivel: o.nivel, razon: 'x' }));
      if (/P:REDACTOR/.test(sis)) return resp(o.redactor ? o.redactor(++S.red, c) : (S.red++, TEXTO));
      throw new Error('llamada a la IA que la prueba no espera: ' + sis.slice(0, 80)); },
    reglas_: () => '', reglasHuespedes_: () => '', mejorasBloque_: () => '', estilo_: () => '', weeboBloque_: () => '', promptJson_: t => t, registrarUso_: nada, iaLimiteAvisar_: () => true,
    leerControl_: () => ({ toggle: 'ON', modo: o.modo || 'AUTO', horario: false, soloReserva: '' }), cfg_: k => ({ ESPERA_ROJO_SEG: 600, DELAY_MAX_SEG: 5, DELAY_MIN_SEG: 1 })[k] || 0, hoja_: () => hoja, leerTabla_: () => [], hojaCrear_: () => hoja, ssAlma_: () => ({ getSheetByName: () => null }),
    hiloConv_: id => ({ code: 200, hilo: (S.hilos[id] || []).slice() }), vGet_: k => k in S.v ? S.v[k] : null, vSet_: (k, v) => { S.v[k] = String(v); },
    contexto_: (id, h, modo) => { const tp = g.turnoPendiente_(h); return Object.assign({ resId: id, codigo: 'COD', huesped: 'Persona ' + id.slice(-2), propiedad: 'Apto ' + id.slice(-2), apartamento: '1', texto: tp.turno.map(m => m.texto).join('\n'), fotos: [], modo, idioma: 'es', reservaConfirmada: true, checkin: '2026-12-22', checkout: '2026-12-26', hoy: '2026-12-23', formStatus: 'completo', canal: 'hospitable', estado: 'accepted',
      hiloTexto: '', ultimosNuestros: [], propiedadInfo: '', codigos: [], ultimoGuestAt: h.filter(m => m.tipo === 'guest').pop().created }, o.ctx); },
    autoConv_: () => ({ estado: '' }), espaciadoAplica_: () => false, codigoReenvioAplica_: () => null, codigoPendiente_: () => false, direccionHuesped_: () => o.direccion || null, reporteDanoEpi_: () => false, registroDichoAplica_: () => null, holaAccesoAplica_: () => false, respuestaConFuentes_: nada, controlRespuesta_: () => [], horarioCuidar_: (c, t) => ({ texto: t }), respuestaFija_: (c, t) => t, formatearMensaje_: t => t, fugaSinConfirmar_: () => false,
    escrituraClara_: t => o.clara ? o.clara(t) : t, textoDisponibilidad_: () => '', textoCodigos_: () => '', textosAlma_: () => [], promesaAsegurar_: (c, t) => ({ texto: t }), socioConsultaAsegurar_: () => '', pausarProgramados_: () => '', aplicaEmergencia_: () => false,
    enviarCanal_: (d, t) => { S.envios.push({ conv: d.resId, t, min: A.minuto }); pone(d.resId, 'host', t, { fuente: 'public_api' }); return { code: 200 }; }, hosp_: () => { throw new Error('envío por fuera de la cola'); },
    privadoMapas_: () => ({}), privadoInbox_: () => Object.fromEntries(lista.map(x => [x.conv, { huesped: 'Persona ' + x.conv.slice(-2), propiedad: 'Apto ' + x.conv.slice(-2), codigo: 'COD', checkin: '2026-12-22' }])),
    pushA_: (e, a, t) => { S.push.push({ a, t }); return { ok: true, id: 'p' }; }, correo_: (e, a, t) => { S.correo.push({ a, t }); return { ok: true }; }, waEnviar_: (w, t) => { S.wa.push({ w, t }); return { ok: true }; }, notificar_: (w, a, t) => { S.notif.push({ a, t }); return { ok: true }; }, avisoPoner_: nada, chatPrincipal_: () => ({ email: 'jefe@prueba' }), deTurno_: () => [{ email: 'turno@prueba', telefono: '000', nombre: 'Turno' }], decisionCrear_: () => null, pushDestino_: (a, q) => ({ url: 'https://hub/?conv=' + q.conv }),
    paso_: nada, pasoIni_: nada, observar_: nada, avisarSeguimiento_: nada, log_: (c, r, a) => { S.log.push({ r, a }); }, limpiezaDiaria_: nada
  }, o.dobles ? o.dobles(S) : {});
  const escribe = x => { filas.push(CAB.map(() => '')); Object.entries({ recibido: iso(), message_id: 'm' + filas.length, reservation_id: x.conv, huesped: 'Persona', texto: x.texto, estado: 'pendiente', intentos: 0 }).forEach(([k, y]) => { filas[filas.length - 1][C[k]] = y; });
    if (!S.hilos[x.conv]) pone(x.conv, 'host', 'Bienvenida', { auto: true, created: '2026-12-20T00:00:00Z' }); pone(x.conv, 'guest', x.texto); };
  const A = { S, g, C, filas, pone, minuto: 0, estado: i => filas[i || 0][C.estado], datos: i => JSON.parse(filas[i || 0][C.datos] || '{}'), avisos: () => S.push.length, texto: () => S.correo.concat(S.notif).map(x => x.a + '\n' + x.t).join('\n') };
  A.corre = k => { for (let i = 0; i < k; i++, A.minuto++) { S.mas = Math.max(S.mas, A.minuto * 60000 - (Date.now() - t0)); lista.filter(x => x.min === A.minuto).forEach(escribe); S.mas += 30000; if (o.en && o.en[A.minuto]) o.en[A.minuto](A);
    vm.runInContext('CHICO_FLAGS_ = null', g); S.props.ALMA_ACTIVO = '1'; g.procesarColaPronto(); } return A; };
  return A;
}
const P = '¿A qué hora abre la piscina?', CD = 'Código.js', CH = 'agentechico.js';

/* ── 1. Con el revisor sano, todo igual ── */
{ const a = cola(P).corre(3); ok(a.S.envios.length === 1 && a.S.envios[0].t === TEXTO && a.S.rev.length === 1 && a.S.red === 1 && !a.avisos() && !a.S.notif.length && a.estado() === 'respondido', '1. revisor sano: sale una vez, con el mismo texto, una sola revisión y ningún aviso');
  ok(a.S.rev[0].modelo === vm.runInContext('CFG.MODELO_CLASIFICADOR', a.g) && a.S.rev[0].marca, '1. la revisión va con el modelo de siempre y su marca de caché');
  const b = cola(P, { revisor: '{"ok":false,"categoria":9,"problema":"tono"}' }).corre(3); ok(b.S.envios.length === 1 && b.S.rev.length === 1, '1. un reparo que no es de los 4 graves no frena, como hoy');
  const c = cola(P, { revisor: (x, v) => v === 1 ? '{"ok":false,"categoria":1,"problema":"inventa la hora"}' : BIEN, redactor: v => v === 1 ? 'Hola, Persona. La piscina abre a las 5.' : TEXTO }).corre(3); ok(c.S.envios.length === 1 && c.S.envios[0].t === TEXTO && c.S.rev.length === 2, '1. un error grave se corrige y se revisa otra vez, como hoy');
  const d = cola(P, { revisor: '{"ok":false,"categoria":2,"problema":"concede"}' }).corre(8); ok(!d.S.envios.length && d.S.notif.length === 1 && /borrador retenido/.test(d.S.notif[0].a) && /concede/.test(d.S.notif[0].t) && d.estado() === 'borrador' && d.S.rev.length === 2, '1. si no pasa la revisión, queda retenido con su aviso y no se reintenta, como hoy');
  const e = cola(P, { revisor: '{"categoria":2,"problema":"concede"}' }).corre(3); ok(!e.S.envios.length && /concede/.test(e.texto()), '1. un reparo grave sin «ok» sigue siendo un reparo'); }

/* ── 2. El revisor falla: no sale nada, en ningún nivel, y una persona recibe el borrador ── */
Object.keys(MALOS).forEach(m => ['VERDE', 'AMARILLO'].forEach(nivel => {
  const a = cola(P, { revisor: MALOS[m], nivel }).corre(12);
  ok(!a.S.envios.length && a.avisos() === 1 && a.estado() === 'borrador' && !a.S.notif.length && a.S.correo[0].t.indexOf(TEXTO) > 0 && a.S.correo[0].t.indexOf(P) > 0 && /no se pudo revisar y no salió/.test(a.S.correo[0].t) && a.S.log.some(l => /^RETENIDO por QA/.test(l.a) && l.r === TEXTO),
    '2. revisor ' + m + ' en ' + nivel + ': 0 envíos, 1 aviso con la pregunta y el borrador, y queda en el Hub (envíos ' + a.S.envios.length + ', avisos ' + a.avisos() + ', ' + a.estado() + ')');
}));
{ const a = cola(P, { revisor: '', lento: 70000 }).corre(1); ok(a.S.rev.length === 1 && a.estado() === 'pendiente' && a.datos().borrador === TEXTO, '2. un revisor lento no se come el turno: tras 70 s no lo intenta otra vez, lo deja en la cola con el borrador guardado');
  const b = cola(P, { revisor: BIEN, lento: 70000 }).corre(4); ok(b.S.envios.length === 1, '2. y si es lento pero contesta, vale'); }
{ const a = cola(P, { dobles: S => ({ claude_: (m, t, sis) => { sis = JSON.stringify(sis); if (/P:VERIFICADOR/.test(sis)) throw new Error('cupo'); return /P:CLASIFICADOR/.test(sis) ? '{"nivel":"VERDE"}' : TEXTO; } }) }).corre(12); ok(!a.S.envios.length && a.S.correo[0].t.indexOf(TEXTO) > 0, '2. si la llamada al revisor lanza un error, igual: no sale y el borrador no se pierde'); }

/* ── 3. El reintento corto y la cola ── */
{ const chico = vm.runInContext('CFG.MODELO_CLASIFICADOR', cola(P).g), a = cola(P, { revisor: c => c.model === chico ? 529 : BIEN }).corre(2);
  ok(a.S.envios.length === 1 && a.S.rev.length === 2 && a.S.rev[1].modelo !== chico && !a.S.rev[1].marca && a.S.rev[1].texto.indexOf(TEXTO) > 0 && a.S.rev[1].texto.indexOf('REGLAS DE ALMA') > 0 && !a.avisos(), '3. si el modelo del revisor falla, revisa el otro en el mismo turno, con el mismo texto, y sale sin avisar a nadie');
  const v = cola(P, { revisor: 500, en: { 1: x => { x.S.revisor = BIEN; } } }).corre(12); ok(v.S.envios.length === 1 && v.S.envios[0].t === TEXTO && !v.avisos() && !v.S.notif.length && v.estado() === 'respondido', '3. el revisor vuelve al minuto: sale una vez, revisado, y nadie recibe un aviso');
  const w = cola([{ conv: U(1), texto: P }, { conv: U(1), texto: '¿y el gimnasio?', min: 1 }], { revisor: 500, en: { 2: x => { x.S.revisor = BIEN; } } }).corre(12); ok(w.S.envios.length === 1 && w.filas.every(f => !/pendiente|esperando/.test(f[w.C.estado])), '3. si el huésped escribe mientras espera, sale una sola respuesta a todo');
  const y = cola(P, { revisor: 500, en: { 1: x => { x.pone(U(1), 'host', 'Ya te contesto', {}); x.S.revisor = BIEN; } } }).corre(12); ok(!y.S.envios.length && y.estado() === 'omitido' && !y.avisos(), '3. si el equipo contesta mientras espera, Alma no manda nada'); }

/* ── 4. Los otros textos de la cola: despedida forzada y Escritura clara ── */
{ const CALLA = { redactor: v => v % 2 ? 'SIN_RESPUESTA' : '¡Buen viaje, Persona! Fue un gusto recibirte.' }, F = 'gracias por todo, ya salimos';
  const a = cola(F, CALLA).corre(3); ok(a.S.envios.length === 1 && a.S.rev.length === 1, '4. la despedida que se pide dos veces sale, ahora revisada');
  const b = cola(F, Object.assign({ revisor: 500 }, CALLA)).corre(12); ok(!b.S.envios.length && b.avisos() === 1 && /Buen viaje/.test(b.S.correo[0].t), '4. y sin revisor no sale: avisa con su borrador');
  const LARGA = 'Hola, Persona. Sí puedes usar la piscina hoy.', c = cola(P, { clara: () => LARGA, revisor: x => JSON.stringify(x.messages).indexOf(LARGA) > 0 ? '{"ok":false,"categoria":2,"problema":"concede"}' : BIEN }).corre(3); ok(c.S.envios.length === 1 && c.S.envios[0].t === TEXTO, '4. lo que reescribe la Escritura clara se revisa otra vez: si no pasa, sale el que ya pasó');
  const d = cola(P, { clara: () => LARGA }).corre(3); ok(d.S.envios[0].t === LARGA && d.S.rev.length === 2, '4. y si pasa, sale el claro');
  const e = cola('¿cuál es la dirección?', { revisor: 500, direccion: { texto: 'Calle Inventada 1', direccion: 'Calle Inventada 1', instruccion: '' } }).corre(3); ok(e.S.envios.length === 1 && e.S.envios[0].t === 'Calle Inventada 1', '4. la dirección de la ficha es un texto fijo, no de la IA: sale igual con el revisor caído'); }

/* ── 5. El volumen, y lo que no avisa ── */
{ const L = Array.from({ length: 40 }, (x, i) => ({ conv: U(i + 1), texto: P + ' (' + (i + 1) + ')', min: Math.floor(i / 2) })), a = cola(L, { revisor: 500 }).corre(60), sueltos = a.S.push.length;
  ok(!a.S.envios.length && L.every(x => a.S.correo.some(c => c.t.indexOf('conv=' + x.conv) > 0)) && !a.S.notif.length, '5. 40 huéspedes en 20 minutos con el revisor caído: 0 envíos y los 40 llegan a una persona');
  ok(a.S.push.filter(x => !/SIN ATENDER/.test(x.a)).length <= 12, '5. en ' + a.S.push.filter(x => !/SIN ATENDER/.test(x.a)).length + ' avisos (y ' + a.S.push.filter(x => /SIN ATENDER/.test(x.a)).length + ' más en una hora porque nadie contestó), no 40');
  ok(a.S.wa.every(x => x.t.length <= 4000) && a.S.correo.some(x => /Alma dejó un borrador sin revisar/.test(x.t)), '5. los juntos caben en WhatsApp y dicen que hay un borrador en el Hub');
  const b = cola('gracias', { revisor: 500 }).corre(12); ok(!b.S.envios.length && !b.avisos() && !b.S.notif.length && b.estado() === 'borrador', '5. un «gracias» no avisa (Decisión 172); su borrador queda en el Hub');
  const c = cola('no puedo entrar', { revisor: 500, nivel: 'AMARILLO' }).corre(1); ok(c.avisos() === 1 && c.S.correo[0].t.indexOf(TEXTO) > 0 && /no puede entrar/.test(c.S.correo[0].t), '5. lo urgente avisa al primer fallo, también con el borrador');
  const d = cola(P, { revisor: 500 }); d.S.props.CHICO_RED = '0'; d.corre(12); ok(!d.S.envios.length && d.S.notif.length === 1 && d.S.notif[0].t.indexOf(TEXTO) > 0, '5. con la red apagada, un correo con el borrador al final');
  const w = q => cola({ conv: 'wa:50200000001', texto: 'necesito el pago' }, { revisor: 500, quita: q, ctx: { esWA: true }, dobles: S => ({ routerWA_: () => ({ ruta: 'proveedor', urgencia: 'urgente', razon: 'x' }), reglasRuta_: () => '', audienciaBloque_: () => '', audienciaDe_: () => '', escalar_: a => { if (/urgente por WhatsApp/.test(a)) S.escalado++; return { ok: true }; } }) }).corre(12);
  ok(w().S.escalado === 1 && w([[CD, ' && !ctx.yaAvisado', '']]).S.escalado === 2, '5. un proveedor urgente avisa una vez aunque el turno se reintente; sin la marca, 2'); }

/* ── 6. Sin el arreglo, cae ── */
{ const VIEJO = [[CD, "return { ok: false, sinRevision: true, problema: SIN_REVISION_ };\n}", "return ctx.nivel === 'VERDE' ? { ok: true, problema: '' } : { ok: false, sinRevision: true, problema: SIN_REVISION_ };\n}"]];
  ok(Object.keys(MALOS).every(m => cola(P, { revisor: MALOS[m], quita: VIEJO }).corre(3).S.envios.length === 1), '6. con la regla de antes, en VERDE salía sin revisar en los ' + Object.keys(MALOS).length + ' fallos');
  ok(cola(P, { revisor: '{}', quita: [[CD, 'if (p.ok !== false && !(Number(p.categoria) >= 1 && Number(p.categoria) <= 4)) continue;', '']] }).corre(3).S.envios.length === 1, '6. sin mirar que sea una revisión, «{}» la aprobaba');
  ok(cola(P, { revisor: 500, quita: [[CD, 'if (red.sinRevision) return sinRevision_(sh, lider, marcarTodos, ctx, borrador);', '']], en: { 1: x => { x.S.revisor = BIEN; } } }).corre(12).S.envios.length === 0, '6. sin la vuelta a la cola, no salía aunque el revisor volviera');
  ok(cola('gracias por todo, ya salimos', { revisor: 500, redactor: v => v % 2 ? 'SIN_RESPUESTA' : '¡Buen viaje!  Fue un gusto recibirte.', quita: [[CD, 'red = textoEnviable_(t2) ? revisado_(ctx, t2) : red;', 'red = textoEnviable_(t2) ? { texto: t2, ok: true } : red;']] }).corre(3).S.envios.length === 1, '6. la despedida pedida dos veces salía sin revisar');
  ok(cola(P, { revisor: 500, quita: [[CH, "return d.sinRevision ? s_(d.borrador) : '';", "return '';"]] }).corre(12).texto().indexOf(TEXTO) < 0, '6. sin leer la fila, el aviso no traería el borrador'); }

/* ── 7. Nadie más manda sin revisar: quién llama a redactar_ ── Uno nuevo pasa por revisado_ o verificar_, o lo manda una persona. */
{ const FN = []; FUENTES.forEach(x => { const re = /^function ([\w$]+)\s*\(/gm, L = []; let m; while ((m = re.exec(x.t))) L.push([m[1], m.index]); L.forEach((y, i) => { const t = x.t.slice(y[1], i + 1 < L.length ? L[i + 1][1] : undefined).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/ .*$/gm, ''); if (/[^\w]redactar_\(/.test(t.slice(9 + y[0].length)) && y[0] !== 'redactar_') FN.push([y[0], t]); }); });
  const REVISAN = ['procesarTurno_', 'redactarVerificado_', 'redactarVerificadoBase_', 'socioNuncaSinRespuesta_'], PERSONA = { hubRedactar_: 'lo lee y lo manda el equipo' }, sin = FN.filter(y => !PERSONA[y[0]] && !(REVISAN.indexOf(y[0]) >= 0 && /verificar_\(|revisado_\(/.test(y[1]))).filter(y => /enviarCanal_|hubResponder_|hosp_\('post'|esperando_envio|return/.test(y[1]) && !/borrador_ia|ALMA habría guardado silencio/.test(y[1])).map(y => y[0]);
  ok(FN.length >= 5 && !sin.length, '7. todo el que escribe con redactar_ lo revisa o se lo da a una persona' + (sin.length ? ' · revisa: ' + sin.join(', ') : '')); }

console.log(fallo ? 'Falla' : 'OK sin-revision (' + n + ' casos)');
process.exit(fallo);

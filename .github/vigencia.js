/* Vigencia (apps-script/vigencia.js, #1036): nada se le dice a Juan sin volver a comprobar si sigue vigente. Con dobles,
   sin internet ni Google. Revisa:
   1. el caso del 25-nov: la decisión del parqueo para una llegada tarde y la promesa de la política de cancelación, creadas
      antes de llegar, ya no son vigentes al día siguiente del check-in (el huésped llegó y se hospedó);
   2. lo que sigue importando no se cierra: un reembolso o depósito después de la salida, algo roto el día de llegada,
      alargar la estadía;
   3. reserva cancelada, estadía terminada y un mensaje posterior que responde también cierran;
   4. vigFiltrar_ (los caminos que le dicen algo a Juan) solo lee la caché: nunca va a internet ni llama al modelo; cierra
      con su motivo («Alma lo cerró: …») y deja la fila, que se puede reabrir y no se vuelve a cerrar sola;
   5. la pasada de cada hora llama al modelo solo con duda y con tope, y en seco no cierra nada;
   6. los avisos de la app no se dicen si su tarjeta se cerró o el caso del huésped ya se resolvió;
   7. todos los caminos llaman a vigFiltrar_ (si alguien la quita, falla aquí).
   node .github/vigencia.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

function hoja(cab) {
  const filas = [cab.slice()];
  return {
    filas,
    getLastRow: () => filas.length, getLastColumn: () => Math.max.apply(null, filas.map(r => r.length)),
    appendRow: r => { filas.push(r.slice()); },
    getRange: (r, c, nr, nc) => ({
      getValues: () => { const out = []; for (let i = 0; i < (nr || 1); i++) { const row = filas[r - 1 + i] || []; out.push(Array.from({ length: nc || 1 }, (_, j) => row[c - 1 + j] === undefined ? '' : row[c - 1 + j])); } return out; },
      setValue: v => { filas[r - 1] = filas[r - 1] || []; filas[r - 1][c - 1] = v; },
      setValues: vs => { vs.forEach((row, i) => row.forEach((v, j) => { filas[r - 1 + i] = filas[r - 1 + i] || []; filas[r - 1 + i][c - 1 + j] = v; })); }
    })
  };
}
const H = 3600000, AHORA = Date.parse('2026-11-25T17:00:00Z');   // 25-nov, 11:00 en Guatemala
const iso = ms => new Date(ms).toISOString();
const hospedado = { checkin: '2026-11-24', checkout: '2026-11-26', status: 'accepted', tipo: 'reserva' };

function caja(o) {
  o = o || {};
  const props = Object.assign({}, o.props || {}), cache = Object.assign({}, o.cache || {}), red = [], modelo = [], cerradasDec = [], tarjetas = [];
  const hojas = {};
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(AHORA); } static now() { return AHORA; } }, Math, String, Number, Object, Array, RegExp, isNaN, decodeURIComponent,
    CFG: { TZ: 'America/Guatemala', MODELO_CLASIFICADOR: 'clasificador', HUB_URL: 'https://hub.prueba' },
    Utilities: { formatDate: (d, tz, f) => { const g = new Date(d.getTime() - 6 * H).toISOString(); return f === 'H' ? String(+g.slice(11, 13)) : g.slice(0, 10); } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), getAll: ks => { const r = {}; ks.forEach(k => { if (k in cache) r[k] = cache[k]; }); return r; }, put: (k, v) => { cache[k] = v; } }) },
    USO_REF_: '', s_: v => (v == null || typeof v === 'object') ? '' : String(v),
    hojaCrear_: (n, cab) => (hojas[n] = hojas[n] || hoja(cab)),
    inboxUpsert_() {}, decisionCrear_: () => null, adminPorTel_: () => null, pcSucio_() {}, cupoFuncion_() {}, cupoPermite_: () => true,
    hiloConv_: id => { red.push('hilo ' + id); return { code: 200, hilo: (o.hilos || {})[id] || [] }; },
    preContexto_: id => { red.push('reserva ' + id); return (o.reservas || {})[id] || {}; },
    claude_: (m, max, sys, usr) => { modelo.push(usr); return typeof o.modelo === 'function' ? o.modelo(usr) : JSON.stringify({ vigente: true, motivo: '' }); },
    decFilas_: () => ({ sh: { getRange: () => ({ setValue() {} }) }, filas: o.decisiones || [] }),
    decGuardar_: (sh, f, c) => Object.assign(f, c),
    decisionCerrar_: (conv, quien) => { cerradasDec.push({ conv, quien }); (o.decisiones || []).forEach(f => { if (f.resId === conv && (f.estado === 'abierta' || f.estado === 'elegida')) { f.estado = 'enviada'; f.quien = quien; } }); },
    decEnlace_: id => 'https://hub.prueba/?conv=' + id,
    pendFilas_: () => o.pends || [], pendCerrarCon_: (x, e, m) => { x.estado = e; x.motivo = m; }, hojaPend_: () => ({ getRange: () => ({ setValue() {} }) }), PEND_CAB_: ['id', 'estado', 'motivo'],
    chatPrincipal_: () => ({ email: 'juan@prueba', principal: true }),
    retLeer_: () => o.rets || [], retResolver_() {}, retCambiar_() {},
    pendAvisar_: (adm, texto, op) => { tarjetas.push({ texto, op }); return true; },
    callePendDeAviso_: (pends, id) => (pends || []).filter(x => String(x.ret_id) === String(id) || String(x.id) === String(id)).pop() || null
  };
  ctx.celdaSegura_ = x => x; vm.createContext(ctx);
  ['horaalma.js', 'promesas.js', 'vigencia.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx, { filename: f }));
  const prom = p => {
    const CAB = ctx.PROM_CAB_, s = ctx.hojaProm_(), id = 'pr' + s.filas.length;
    const v = Object.assign({ id, creada: iso(AHORA - 22 * H), conv_id: 'res-1', huesped: 'Huésped', propiedad: 'Z10 - Prueba - 1', canal: 'texto', que: '', vence: iso(AHORA - 10 * H), estado: 'vencida', origen: 'texto', texto: 'Lo confirmo con el equipo y te escribimos por aquí mismo.' }, p);
    s.appendRow(CAB.map(k => v[k] === undefined ? '' : v[k])); return id;
  };
  const est = id => ctx.promFilas_().filas.filter(f => f.id === id)[0];
  return { ctx, props, cache, red, modelo, cerradasDec, tarjetas, prom, est };
}
const dec = (p) => Object.assign({ id: 'dc1', resId: 'res-1', creado: iso(AHORA - 22 * H), estado: 'abierta', motivo: '', contexto: JSON.stringify({ huesped: 'Huésped', propiedad: 'Z10 - Prueba - 1', texto: '' }) }, p);
const res = (c, r) => Object.assign({ hoy: '2026-11-25' }, r);
const msg = (tipo, horasAntes, texto, auto) => ({ tipo, texto, created: iso(AHORA - horasAntes * H), auto: !!auto });

/* 1 · El caso del 25-nov. */
{ const c = caja();
  const d = c.ctx.vigEl_('decision', dec({ motivo: 'confirmar con el huésped el horario de atención del estacionamiento en centro comercial, en relación a una llegada tarde en la noche' }));
  const v = c.ctx.vigente_(d, { res: res(c, hospedado), ahora: AHORA });
  ok(!v.vigente && /llegó/.test(v.motivo), 'la decisión del parqueo para la llegada tarde, al día siguiente del check-in → no vigente (' + v.motivo + ')');
  const id = c.prom({ que: 'Confirmarle la política de cancelación y reembolso de su reserva' });
  const p = c.ctx.vigEl_('promesa', c.est(id));
  ok(p.tipo === 'confirmacion', 'preguntar la política de cancelación es una confirmación, no dinero por devolver (tipo ' + p.tipo + ')');
  const v2 = c.ctx.vigente_(p, { res: res(c, hospedado), ahora: AHORA });
  ok(!v2.vigente && /se hospedó/.test(v2.motivo), 'la promesa de la política de cancelación, ya hospedado → no vigente (' + v2.motivo + ')');
  const v3 = c.ctx.vigente_(c.ctx.vigEl_('promesa', c.est(c.prom({ que: 'Revisar con el equipo el cambio de fecha de la reserva' }))), { res: res(c, hospedado), ahora: AHORA });
  ok(!v3.vigente, 'el cambio de fecha pedido antes de llegar, ya hospedado → no vigente (' + v3.motivo + ')');
  const v4 = c.ctx.vigente_(d, { res: Object.assign(res(c, hospedado), { hoy: '2026-11-24' }), ahora: Date.parse('2026-11-25T02:00:00Z') });
  ok(v4.vigente, 'el mismo día del check-in (todavía no llega) → sigue vigente');
}
/* 2 · Lo que sigue importando. */
{ const c = caja();
  const salio = { checkin: '2026-11-20', checkout: '2026-11-23', status: 'accepted', tipo: 'reserva' };
  const dep = c.ctx.vigEl_('promesa', c.est(c.prom({ que: 'Confirmar cuando se haya realizado el reembolso del depósito' })));
  ok(!c.ctx.vigente_(dep, { res: res(c, salio), ahora: AHORA }).vigente, 'una promesa de reembolso de depósito después de la salida → ya no vigente (Juan, 9-dic-2026: solo la factura sigue)');
  const roto = c.ctx.vigEl_('decision', dec({ motivo: 'el huésped dice que al llegar el aire acondicionado no funciona' }));
  ok(c.ctx.vigente_(roto, { res: res(c, hospedado), ahora: AHORA }).vigente, 'algo que no funciona, reportado el día de llegada → sigue vigente');
  const mas = c.ctx.vigEl_('decision', dec({ motivo: 'el huésped quiere cambiar la fecha de salida para quedarse más' }));
  ok(c.ctx.vigente_(mas, { res: res(c, hospedado), ahora: AHORA }).vigente, 'alargar la estadía → sigue vigente');
  const tarde = c.ctx.vigEl_('decision', dec({ motivo: 'horario de parqueo para una llegada tarde', creado: iso(AHORA - 2 * H) }));
  ok(c.ctx.vigente_(tarde, { res: res(c, { checkin: '2026-11-27', checkout: '2026-11-29', status: 'accepted' }), ahora: AHORA }).vigente, 'la llegada todavía no pasa → sigue vigente');
}
/* 3 · Cancelada, terminada y respondida. */
{ const c = caja();
  const e = c.ctx.vigEl_('decision', dec({ motivo: 'confirmar si hay secadora de cabello en el apartamento' }));
  ok(!c.ctx.vigente_(e, { res: res(c, Object.assign({}, hospedado, { status: 'cancelled' })), ahora: AHORA }).vigente, 'reserva cancelada → no vigente');
  ok(!c.ctx.vigente_(e, { res: res(c, Object.assign({}, hospedado, { checkout: '2026-11-24' })), ahora: AHORA }).vigente, 'la estadía terminó → no vigente');
  const v = c.ctx.vigente_(e, { res: res(c, hospedado), ahora: AHORA, hilo: [msg('host', 3, 'Sí, en el baño hay una secadora de cabello, en el segundo cajón.')] });
  ok(!v.vigente && /respondi/.test(v.motivo), 'el equipo ya le respondió del mismo tema → no vigente (' + v.motivo + ')');
  const w = c.ctx.vigente_(e, { res: res(c, hospedado), ahora: AHORA, hilo: [msg('guest', 3, 'Ok gracias, otra pregunta: ¿hay plancha?')] });
  ok(w.vigente && w.duda, 'algo nuevo que las reglas no deciden → vigente, con duda (para el modelo)');
  ok(c.ctx.vigente_(e, { res: res(c, hospedado), ahora: AHORA, hilo: [] }).duda === false, 'sin nada nuevo en la conversación → sin duda (no se llama al modelo)');
}
/* 4 · vigFiltrar_: solo caché, cierra con motivo, se puede reabrir. */
{ const c = caja({ cache: { 'pre2_res-1': JSON.stringify(hospedado) } });
  const id = c.prom({ que: 'Confirmarle la política de cancelación y reembolso de su reserva' }), otra = c.prom({ conv_id: 'res-2', que: 'Confirmar si hay plancha' });
  const r = c.ctx.hubPromesas_(false);
  ok(c.red.length === 0 && c.modelo.length === 0, 'mostrar las promesas no va a internet ni al modelo (' + c.red.join(', ') + ')');
  ok(r.promesas.length === 1 && r.promesas[0].id === otra, 'la que ya no es vigente no se muestra; la otra sí');
  const f = c.est(id);
  ok(f.estado === 'ya no aplica' && /^Alma lo cerró: /.test(f.motivo) && f.cerrada_por === 'Alma (vigencia)', 'queda cerrada con su motivo y quién (' + f.estado + ' · ' + f.motivo + ')');
  ok(c.ctx.hubPromesas_(true).promesas.some(p => p.id === id), 'la fila no se borra: está en la lista completa');
  ok(c.ctx.vigReabrir_('promesa', id).ok && c.est(id).estado === 'vencida', 'se puede reabrir (vuelve a vencida)');
  c.ctx.hubPromesas_(false);
  ok(c.est(id).estado === 'vencida', 'lo que Juan reabre no se vuelve a cerrar solo');
  const decs = [dec({ motivo: 'horario del parqueo para una llegada tarde' })];
  const c2 = caja({ cache: { 'pre2_res-1': JSON.stringify(hospedado) }, decisiones: decs });
  c2.ctx.vigFiltrar_('decision', decs);
  ok(c2.cerradasDec.length === 1 && /vigencia/.test(c2.cerradasDec[0].quien), 'la decisión se cierra con quién y por qué (' + (c2.cerradasDec[0] || {}).quien + ')');
  const c3 = caja({ decisiones: [dec({ motivo: 'horario del parqueo para una llegada tarde' })] });
  c3.ctx.vigFiltrar_('decision', c3.ctx.decFilas_().filas);
  ok(c3.cerradasDec.length === 0, 'sin la reserva en la caché no decide nada (lo hace la pasada)');
}
/* 5 · La pasada: modelo solo con duda y con tope; seco no cierra. */
{ const hilo = [msg('guest', 20, '¿La reserva es reembolsable?'), msg('host', 19, 'Lo confirmo con el equipo y te escribimos por aquí mismo.'), msg('guest', 18, 'Ya revisé y me dice que no es reembolsable, gracias')];
  const o = { reservas: { 'res-1': { checkin: '2026-11-20', checkout: '2026-11-30', status: 'accepted', tipo: 'reserva' } }, hilos: { 'res-1': hilo }, modelo: () => JSON.stringify({ vigente: false, motivo: 'el huésped ya lo revisó él mismo' }) };
  const c = caja(o);
  const id = c.prom({ que: 'Confirmar si el depósito de garantía se devuelve', creada: iso(AHORA - 19 * H) });
  const seco = c.ctx.vigenciaPasada_({ seco: true });
  ok(seco.cerrados === 1 && c.est(id).estado === 'vencida', 'seco: dice qué cerraría (1) y no cierra nada');
  ok(!Object.keys(c.cache).some(k => /^vig_/.test(k)), 'seco: no deja veredicto en la caché');
  const r = c.ctx.vigenciaPasada_({});
  ok(r.cerrados === 1 && c.est(id).estado === 'ya no aplica' && /lo revisó/.test(c.est(id).motivo), 'real: el modelo con duda la cierra con su motivo (' + c.est(id).motivo + ')');
  ok(c.tarjetas.length === 1 && c.tarjetas[0].op.push === false && /Cerré 1 caso/.test(c.tarjetas[0].texto), 'una tarjeta «Para leer» sin notificación con lo cerrado');
  const hilos = {}, reservas = {}; for (let i = 0; i < 12; i++) { hilos['c' + i] = hilo; reservas['c' + i] = o.reservas['res-1']; }
  const c2 = caja({ hilos, reservas, modelo: () => JSON.stringify({ vigente: true }) });
  for (let i = 0; i < 12; i++) c2.prom({ conv_id: 'c' + i, que: 'Confirmar si hay plancha número ' + i, creada: iso(AHORA - 19 * H) });
  c2.ctx.vigenciaPasada_({});
  ok(c2.modelo.length === c2.ctx.VIG_IA_MAX_, 'el modelo se llama a lo mucho ' + c2.ctx.VIG_IA_MAX_ + ' veces por pasada (fueron ' + c2.modelo.length + ')');
  const antes = c2.modelo.length; c2.ctx.vigenciaPasada_({});
  ok(c2.modelo.length - antes <= c2.ctx.VIG_IA_MAX_ && c2.modelo.length - antes < 12, 'lo que el modelo ya vio sin cambios no se vuelve a preguntar');
  /* Misma entrada, misma respuesta (Mejora continua, 30-dic-2026): vencida la caché de 6 h, la misma entrada no se pregunta otra vez. */
  Object.keys(c2.cache).filter(k => /^vig_/.test(k)).forEach(k => delete c2.cache[k]);
  const vistos = c2.modelo.length, r3 = c2.ctx.vigenciaPasada_({});
  ok(c2.modelo.length === vistos && r3.repetidas > 0, 'vencida la caché, la misma entrada no vuelve al modelo (repetidas: ' + r3.repetidas + ', nuevas: ' + (c2.modelo.length - vistos) + ')');
  const c4 = caja({ hilos, reservas, modelo: () => JSON.stringify({ vigente: true }) });
  c4.prom({ conv_id: 'c0', que: 'Confirmar si hay plancha', creada: iso(AHORA - 19 * H) });
  c4.ctx.vigenciaPasada_({});
  Object.keys(c4.cache).filter(k => /^vig_/.test(k)).forEach(k => delete c4.cache[k]);
  hilos.c0 = hilo.concat([msg('guest', 1, '¿Y la plancha?')]);
  const n4 = c4.modelo.length; c4.ctx.vigenciaPasada_({});
  ok(c4.modelo.length === n4 + 1, 'con un mensaje nuevo, la entrada cambia y se pregunta como siempre');
  const c5 = caja({ hilos: { c0: hilo }, reservas, modelo: () => JSON.stringify({ vigente: true }) });
  c5.prom({ conv_id: 'c0', que: 'Confirmar si hay plancha', creada: iso(AHORA - 19 * H) });
  c5.ctx.vigenciaPasada_({ seco: true });
  ok(!c5.props.VIG_IA_HUELLAS, 'seco: no deja huella');
}
/* 6 · Avisos de la app. */
{ const c = caja({ decisiones: [dec({ resId: 'res-9', estado: 'enviada' })] });
  const pends = [{ id: 'p1', tipo: 'atencion', estado: 'resuelto', ret_id: 'rt1' }, { id: 'p2', tipo: 'atencion', estado: 'abierto', ret_id: 'rt2' }];
  const rets = [{ id: 'rt2' }];
  const l = c.ctx.vigFiltrar_('aviso', [{ id: 'rt1', texto: 'a' }, { id: 'rt2', texto: 'b' }, { id: 'av3', conv: 'res-9', texto: 'c' }, { id: 'av4', texto: 'd' }], { pends, rets });
  ok(l.map(a => a.id).join() === 'rt2,av4', 'el aviso de una tarjeta cerrada o de un caso ya resuelto no se dice (quedan ' + l.map(a => a.id).join() + ')');
}
/* 7 · Todos los caminos llaman a vigFiltrar_ (o a la pasada). */
{ const cuerpo = (archivo, fn) => {
    const s = fs.readFileSync(path.join(DIR, archivo), 'utf8'), i = s.indexOf('function ' + fn + '(');
    if (i < 0) return null; const j = s.indexOf('\nfunction ', i + 10); return s.slice(i, j < 0 ? undefined : j);
  };
  [['promesas.js', 'hubPromesas_', 'promesas abiertas (herramientas promesas_abiertas y ver_conversacion, tarjeta y tablero de la llamada, el Hub)'],
   ['promesauna.js', 'promUnaCandidatas_', 'la promesa vencida que le llega a Juan, una por mensaje'],
   ['retomar.js', 'retFicha_', 'la ficha al empezar la voz'],
   ['voz.js', 'vozAvisos_', 'la entrega de los avisos de la app'],
   ['avisowa.js', 'avisoWaRespaldo_', 'el respaldo de los avisos por WhatsApp'],
   ['pendientes.js', 'pendItems_', 'Pendientes y Notificaciones'],
   ['bandejaunica.js', 'bandejaPersonas_', 'la bandeja'],
   ['rutinahora.js', 'rutinaHora_', 'la rutina de cada hora']].forEach(([a, fn, que]) => {
    const b = cuerpo(a, fn);
    ok(b && /vigFiltrar_\(/.test(b), fn + ' (' + que + ') revisa la vigencia con vigFiltrar_ antes de decir algo; agrégala si la quitaste');
  });
  ok(/vigenciaPasada_\(/.test(cuerpo('rutinahora.js', 'rutinaHora_') || ''), 'la rutina de cada hora corre la pasada de vigencia (sin disparador nuevo)');
  const v = fs.readFileSync(path.join(DIR, 'vigencia.js'), 'utf8'), filtro = cuerpo('vigencia.js', 'vigFiltrar_') + cuerpo('vigencia.js', 'vigente_') + cuerpo('vigencia.js', 'vigAvisos_');
  ok(!/hiloConv_|preContexto_|promReserva_|claude_|uf_\(|UrlFetchApp/.test(filtro), 'vigFiltrar_ y vigente_ no van a internet ni al modelo (la llamada no espera)');
}
process.exit(fallo);

/* Chats (apps-script/chats.js y js/sa-chats.js; Decisión 226 (docs/decisiones/226-chats-lo-que-espera-a-juan.md)) con dobles: sin Google, internet ni IA. Corre las funciones de verdad y revisa:
   1. solo el administrador principal, por su sesión: otra persona no recibe nada, y el tema de otra persona no viaja;
   2. llegan a Juan una decisión, dinero, alguien que espera o un plazo, 5 a la vista por importancia, cada una con su porqué;
   3. «mañana» se cuenta desde el día en que se escribió, no desde hoy;
   4. el historial es de UN tema, va hacia atrás por páginas y marca «Tú lo pediste» solo en lo primero que Juan dijo;
   5. posponer es el mismo estado de La lista, vuelve antes con algo nuevo y nunca acepta una hora pasada;
   6. lo que no entra a la lista dice por qué; abrir un chat no arma otra vez toda la lista;
   7. en la pantalla: las fechas, lo que se acaba de contestar no vuelve y las páginas no repiten mensajes.
   node .github/chats.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..'), leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const H = 3600000, D = 24 * H, AHORA = Date.parse('2026-12-28T16:24:00Z');   // lunes, 10:24 a. m. en Guatemala
const JUAN = { email: 'juan@prueba', principal: true }, ANA = { email: 'ana@prueba', principal: false };
const local = (ms) => new Date(ms - 6 * H).toISOString();

function caja(o) {
  const props = {}, cache = {}, vence = {}, cuenta = { pend: 0, archivo: 0 };
  const ctx = {
    console: { log() {}, warn() {}, error(e) { ctx._errores.push(String(e)); } }, _errores: [], _ahora: AHORA,
    Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(ctx._ahora); } static now() { return ctx._ahora; } },
    CFG: { TZ: 'America/Guatemala' },
    Utilities: { formatDate: (d, tz, f) => (f === 'XXX' ? '-06:00' : f === 'HH:mm' ? local(+d).slice(11, 16) : local(+d).slice(0, 10)), computeDigest: (a, s) => s, base64EncodeWebSafe: (s) => require('crypto').createHash('md5').update(s).digest('hex'), DigestAlgorithm: { MD5: 1 } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null, setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: (k) => (vence[k] > ctx._ahora ? cache[k] || null : null), getAll: (ks) => { const r = {}; ks.forEach((k) => { if (cache[k] && vence[k] > ctx._ahora) r[k] = cache[k]; }); return r; }, put: (k, v, s) => { cache[k] = String(v); vence[k] = ctx._ahora + s * 1000; }, putAll: (m, s) => Object.keys(m).forEach((k) => { cache[k] = m[k]; vence[k] = ctx._ahora + s * 1000; }), removeAll: (ks) => ks.forEach((k) => delete cache[k]) }) },
    paraClaudePrincipalSes_: (s) => (s && s.email === JUAN.email ? JUAN : null), vivoClave_: (e) => e.replace(/\W/g, ''), chatZona_: () => 'America/Guatemala',
    pendientesTodo_: () => { cuenta.pend++; return { ok: true, atencion: o.atencion || [] }; }, pendFilas_: () => o.filas || [], pendVivo_: (x) => x.estado === 'abierto',
    microFilasTodas_: () => o.micros || [], microLeer_: (id) => (o.micros || []).filter((m) => m.id === id)[0] || null, MICRO_ESTADOS_: { trabajo: 'en trabajo', pregunta: 'Claude pregunta', listo: 'listo para unir', unido: 'unido', cerrado: 'cerrado' },
    REG_ORIGEN_SESION_: 'sesion_claude_code', regIdParte_: (id) => { const m = /^([^~]+)(?:~(q\d+))?$/.exec(id); return m ? { id: m[1], q: m[2] || '' } : { id, q: '' }; }, regEsperaJuan_: () => false, regVista_: (m) => m, regLista_: () => [],
    temaLeer_: (id) => (o.temas || []).filter((t) => t.id === id)[0] || null, temaCorto_: (t) => t.titulo, temaFilas_: () => o.temas || [], tituloCorto_: (t) => t,
    opFilas_: (e) => (o.chat || []).filter((m) => m.usuario === e), cerFilasConArchivo_: () => { cuenta.archivo++; return o.archivo || []; }, chatDicho_: (m) => m,
    vozNotificaciones_: () => ({ ok: true, lista: o.avisos || [] }), notificacionesTodo_: () => ({ ok: true, items: o.noti || [] }), debateLeer_: () => o.debates || [],
    claudioEtapaMicro_: () => ({ etapa: 'escribiendo', i: 1 }), claudioConPasos_: (t, e, p, n) => ({ paso: n[e.i], pasos: n.map((x, k) => ({ t: x, e: k < e.i ? 'hecho' : k === e.i ? 'en_curso' : 'pendiente' })) }), CLAUDIO_PASOS_: ['Pedido recibido', 'Escribiendo el cambio', 'Revisiones', 'Listo para unir']
  };
  vm.createContext(ctx); ['lista.js', 'pendcache.js', 'chats.js'].forEach((f) => vm.runInContext(leer('apps-script/' + f), ctx));
  return { X: ctx, props, cache, cuenta, api: (b, s) => ctx.chatsApi_(s === undefined ? { email: JUAN.email } : s, b) };
}
const dec = (nec, grupo) => ({ grupo: grupo || 'operativas', texto: '', pasa: 'Pasó algo con ' + nec, necesito: nec, opciones: [{ texto: 'Sí', rec: true }, { texto: 'No', rec: false }], porque: 'es lo mejor' });
const tj = (id, nec, x) => Object.assign({ id, fuente: 'alma', titulo: 'Tarjeta ' + id, resumen: '', ts: AHORA - 2 * H, nivel: 2, origen: '', decision: dec(nec, x && x.grupo) }, x || {});
const fila = (id, tema, x) => Object.assign({ id, tema_id: tema, ts: AHORA - 2 * H, email: JUAN.email, tipo: 'atencion', estado: 'abierto', ret_id: '', titulo: 'Tarjeta ' + id }, x || {});
const msj = (id, de, hace, texto, tema, x) => Object.assign({ id, de, ts: new Date(AHORA - hace).toISOString(), texto, tema, canal: 'app', usuario: JUAN.email }, x || {});

/* 1 y 2 · quién y qué */
{
  const c = caja({ atencion: [tj('pd1', '¿Qué color?', { ts: AHORA - 20 * 60000 }), tj('pd2', '¿Renuevo el dominio? Vence mañana', {}), tj('pd3', '¿Pago la factura?', { grupo: 'administrativas' }), tj('pd4', '¿Le contesto?', { origen: 'escalado', nivel: 1 }), tj('mp:mp1', '¿Derecha o abajo?', { fuente: 'claude', ts: 0, grupo: 'desarrollo' }), tj('pd6', '¿Jueves o viernes?', {}), tj('pd7', 'x', { decision: null })],
    filas: ['1', '2', '3', '4', '6'].map((n) => fila('pd' + n, 'tm' + n)), micros: [{ id: 'mp1', tema_id: 'tm5', actualizado: AHORA - 5 * H, estado: 'Claude pregunta', nombre: 'Cámara' }] });
  ok(!c.api({ op: 'lista' }, { email: ANA.email }).ok && !c.api({ op: 'tema', id: 'pd1' }, { email: ANA.email }).ok && !c.api({ op: 'posponer', id: 'pd1', hasta: AHORA + H }, null).ok && c.cuenta.pend === 0, 'solo el administrador principal, y sin leer nada para los demás');
  const r = c.api({ op: 'lista' }), por = {}; if (process.env.VER) console.log(JSON.stringify(r, null, 1), c.X._errores); r.esperan.concat(r.mas).forEach((x) => { por[x.id] = x; });
  ok(r.ok && r.esperan.length === 5 && r.mas.length === 1 && !por.pd7, '5 a la vista, el resto en «mas», y sin decisión no entra');
  ok(r.esperan.map((x) => x.motivo).join() === 'plazo,persona,dinero,trabajo,decision', 'lo más importante hasta arriba: ' + r.esperan.map((x) => x.motivo).join(' · '));
  ok(por.pd2.porque === 'Vence mañana' && por.pd3.porque === 'Es dinero y solo tú lo decides' && por.pd4.porque === 'Alguien espera hace 2 h' && por['mp:mp1'].porque === 'Claudio no sigue hasta que contestes' && por.pd1.porque === 'Espera tu decisión', 'cada una dice por qué llegó');
  ok(por['mp:mp1'].quien === 'claudio' && por['mp:mp1'].tema === 'tm5' && por['mp:mp1'].ts === AHORA - 5 * H && r.fijos.filter((f) => f.k === 'claudio')[0].espera === 1, 'la pregunta de Claudio trae su tema, su hora y cuenta en su chat');
  ok(por.pd1.pide.opciones.length === 2 && por.pd1.pide.porque === 'es lo mejor', 'la tarjeta es la misma pieza de decisión');
  ok(c.api({ op: 'lista', v: r.v }).igual === true, 'si nada cambió, contesta solo { igual }');
  ok(c.api({ op: 'ultima' }).ultima === AHORA, 'la última lista sale al instante');
  /* 5 · posponer */
  ok(!c.api({ op: 'posponer', id: 'pd2', hasta: AHORA - 1 }).ok && !c.api({ op: 'posponer', id: 'pd2', hasta: AHORA + 60 * D }).ok && !c.api({ op: 'posponer', id: '<b>', hasta: AHORA + H }).ok, 'no pospone a una hora pasada, muy lejana ni con un id raro');
  ok(c.api({ op: 'posponer', id: 'pd2', hasta: AHORA + H }).ok && JSON.parse(c.props.LISTA_juanprueba).pos['pd:pd2'].hasta === AHORA + H, 'lo pospuesto queda en el estado de La lista');
  ok(!c.api({ op: 'ultima' }).ok, 'al posponer, la copia vieja ya no se pinta');
  c.X._ahora = AHORA + 1000; let z = c.api({ op: 'lista' });
  ok(!z.esperan.some((x) => x.id === 'pd2') && z.despues[0].id === 'pd2' && z.mas.length === 0, 'sale de la lista y entra la siguiente');
  c.X._ahora = AHORA + H + 1000; z = c.api({ op: 'lista' }); ok(z.esperan.concat(z.mas).some((x) => x.id === 'pd2') && !z.despues.length, 'y vuelve sola a su hora');
  c.X.chatsPosponer_(JUAN, 'mp:mp1', c.X._ahora + H); ok(JSON.parse(c.props.LISTA_juanprueba).pos['dv:mp:mp1'], 'lo de Claudio se pospone con su id de La lista');
}
/* 3 · los plazos */
{
  const { X } = caja({}), v = (t, ts) => X.chatsVence_(t, ts, X.chatsDia_, '-06:00'), hoy = AHORA - H, ayer = AHORA - D;
  ok(X.chatsDia_(v('Vence mañana.', ayer)) === '2026-12-28' && X.chatsDia_(v('vence mañana', hoy)) === '2026-12-29', '«mañana» se cuenta desde que se escribió');
  ok(v('Aparta tu lugar hasta la 1:00 p. m.', hoy) === Date.parse('2026-12-28T19:00:00Z') && v('antes de las 12 a. m.', hoy) === Date.parse('2026-12-28T06:00:00Z'), 'la hora límite, en la zona de Spacio AM');
  ok(v('La entrega es mañana por la mañana', hoy) === 0 && v('Hasta las 25 p. m.', hoy) === 0 && v('vence mañana', 0) === 0, 'sin plazo claro no inventa uno');
  const m = (x) => X.chatsMotivo_(x, AHORA, X.chatsDia_, X.chatsHora_).frase;
  ok(m({ vence: AHORA + 2.6 * H }) === 'Vence hoy a las 1:00 p. m.' && m({ vence: AHORA - 1.4 * H }) === 'Venció a las 9:00 a. m.', 'dice cuándo vence o venció');
}
/* 4 y 6 · el historial de un tema */
{
  const largo = []; for (let i = 0; i < 70; i++) largo.push(msj('a' + i, i % 2 ? 'alma' : 'yo', 9 * D - i * 60000, i ? 'Mensaje ' + i : 'Consigue quién arregle la gotera', 'tm1'));
  const o = { atencion: [tj('pd1', '¿Aparto al plomero?')], filas: [fila('pd1', 'tm1'), fila('pd8', 'tm8', { estado: 'resuelto', detalle: 'Ya quedó.' }), fila('pd9', 'tmA', { email: ANA.email })],
    temas: [{ id: 'tm1', admin: JUAN.email, titulo: 'Fuga', estado: 'abierto', creado: AHORA - 9 * D }, { id: 'tmA', admin: ANA.email, titulo: 'De Ana', estado: 'abierto', creado: AHORA }, { id: 'tm5', admin: JUAN.email, titulo: 'Cámara', estado: 'abierto', creado: AHORA - 6 * D }, { id: 'tmV', admin: JUAN.email, titulo: 'Viejo', estado: 'cerrado', creado: AHORA - 80 * D }],
    chat: largo.concat([msj('b1', 'yo', D, 'Otra cosa', 'tm2'), msj('n1', 'yo', D, 'Lo de Ana', 'tmA', { usuario: ANA.email }), msj('v2', 'alma', 10 * D, 'Listo', 'tmV')]),
    archivo: [{ id: 'v1', usuario: JUAN.email, tema_id: 'tmV', ts: new Date(AHORA - 80 * D).toISOString(), de: 'yo', canal: 'voz', texto: 'Pedido viejo [[nota]]' }, { id: 'v0', usuario: ANA.email, tema_id: 'tmV', ts: new Date(AHORA - 80 * D).toISOString(), de: 'yo', canal: 'voz', texto: 'De otra persona' }],
    micros: [{ id: 'mp1', tema_id: 'tm5', quien: JUAN.email, actualizado: AHORA - 5 * H, creado: AHORA - 6 * D, estado: 'en trabajo', nombre: 'Cámara', ajustes: [{ ts: AHORA - 6 * D, de: 'juan', texto: 'La cámara a pantalla completa' }, { ts: AHORA - 5 * D, de: 'claude', texto: 'Ya la ocupa toda' }] }, { id: 'mpA', quien: ANA.email, tema_id: 'tmA', estado: 'en trabajo', nombre: 'De Ana', ajustes: [{ ts: AHORA, de: 'juan', texto: 'Privado' }] }],
    avisos: [{ id: 'rt9', ts: AHORA - H, texto: 'Ya vi el video', titulo: 'Ya vi el video', pedidos: [] }], debates: [{ id: 'dbx', tema: '¿Subimos precios?', cuando: new Date(AHORA - D).toISOString(), turnos: [{ experto: 'Finanzas', dice: 'Hay espacio' }], cierre: { recomendacion: 'Subir', por_que: ['Va lleno'] } }] };
  const c = caja(o); c.api({ op: 'lista' }); const antes = c.cuenta.pend, p = c.api({ op: 'tema', id: 'pd1' });
  ok(p.ok && p.mensajes.length === 30 && p.hayMas && !p.original && p.item.id === 'pd1' && p.tema.titulo === 'Tarjeta pd1' && c.cuenta.pend === antes, 'abre en lo último, con su decisión, sin armar la lista otra vez');
  ok(p.mensajes.every((m) => /^(a\d+|pasa)$/.test(m.id)) && p.mensajes[29].texto === 'Pasó algo con ¿Aparto al plomero?', 'solo ese tema, y lo último dice qué pasa');
  let a = p.antes, n = p.mensajes.length, q = p, veces = 0; while (q.hayMas && veces++ < 9) { q = c.api({ op: 'tema', id: 'pd1', antes: a }); a = q.antes; n += q.mensajes.length; }
  ok(n === 71 && q.original && q.mensajes[0].id === q.original.id && q.mensajes[0].texto === 'Consigue quién arregle la gotera' && !q.item, 'hacia arriba llega completo hasta «Tú lo pediste»');
  const v = c.api({ op: 'tema', id: 'tmV' }); ok(v.mensajes.length === 2 && v.mensajes[0].texto === 'Pedido viejo' && v.original.id === 'v1' && v.tema.estado === 'terminado', 'lo de más de 45 días sale del archivo, solo lo suyo');
  ok(c.cuenta.archivo === 1, 'el archivo se lee solo para un tema viejo');
  ok(!c.api({ op: 'tema', id: 'tmA' }).ok && !c.api({ op: 'tema', id: 'pd9' }).ok && !c.api({ op: 'tema', id: 'mp:mpA' }).ok && !c.api({ op: 'tema', id: 'x' }).ok, 'lo de otra persona no viaja');
  const m = c.api({ op: 'tema', id: 'mp:mp1' }); ok(m.tema.quien === 'claudio' && m.mensajes[0].de === 'yo' && m.original && m.mensajes[1].de === 'claudio' && m.pasos.length === 4 && m.tema.escribir === 'claudio', 'el trabajo de Claudio trae su pedido, sus respuestas y sus pasos');
  const s = c.api({ op: 'tema', id: 'av:rt9:' + (AHORA - H) }); ok(s.ok && s.mensajes.length === 1 && s.mensajes[0].texto === 'Ya vi el video', 'un aviso sin tema abre con lo que dijo');
  ok(c.api({ op: 'tema', id: 'pd8' }).tema.estado === 'terminado' && c.api({ op: 'tema', id: 'pd8' }).mensajes[0].texto === 'Ya quedó.', 'lo ya resuelto se puede leer');
  o.chat.push(msj('k1', 'yo', D, 'Hola Claudio', '', { canal: 'claudio' })); const con = c.api({ op: 'tema', id: 'con:claudio' }); ok(con.mensajes.length === 1 && con.tema.escribir === 'claudio', 'hablar con Claudio sin tema trae solo lo que no es de un tema'); o.chat.pop();
  const db = c.api({ op: 'tema', id: 'db:dbx' }); ok(db.mensajes.length === 3 && db.mensajes[1].texto === 'Finanzas: Hay espacio' && db.tema.escribir === '', 'el debate del Consejo se lee como un chat');
  const j = c.X.chatsJuntar_([{ id: '1', de: 'yo', ts: AHORA, texto: 'Pon la cámara grande' }], [{ id: '2', de: 'yo', ts: AHORA + 60000, texto: 'Juan pide la cámara a pantalla completa' }, { id: '3', de: 'claudio', ts: AHORA + 90000, texto: 'Va' }]);
  ok(j.map((x) => x.id).join() === '1,3', 'el mismo pedido no sale dos veces: mandan sus palabras');
  const ca = caja({ noti: [{ id: 'pc1', fuente: 'claude', estado: 'publicado', titulo: 'A', texto: 'a', ts: AHORA }, { id: 'pc2', fuente: 'claude', estado: 'en trabajo', titulo: 'B', texto: 'b', ts: AHORA }, { id: 'av:1', fuente: 'aviso', titulo: 'C', texto: 'c', ts: AHORA }, { id: 'av:1', fuente: 'aviso', titulo: 'C', texto: 'c', ts: AHORA }, { id: 'av:2', fuente: 'aviso', titulo: 'D', texto: 'd', ts: AHORA, pendiente: true }, { id: 'av:3', titulo: 'E', texto: 'e', ts: AHORA - 2 * D }] }).api({ op: 'callado' });
  ok(ca.items.map((x) => x.porque).join('|') === 'Ya quedó listo|Es solo un avance|Es solo para que sepas', 'lo que no entró dice por qué, sin repetirse');
  ok(!c.X._errores.length, 'sin errores escondidos' + (c.X._errores[0] ? ': ' + c.X._errores[0] : ''));
}
/* 6b · la tarjeta de un tema sale de la lista al día, y se aprueba el texto que se vio */
{
  const o = { atencion: [tj('pd1', '¿Le mando esto?'), tj('pd2', '¿Jueves?')], filas: [fila('pd1', 'tm1'), fila('pd2', 'tm2')], temas: [{ id: 'tm1', admin: JUAN.email, titulo: 'Fuga', estado: 'abierto', creado: AHORA }, { id: 'tm5', admin: JUAN.email, titulo: 'Cámara', estado: 'abierto', creado: AHORA }, { id: 'tmA', admin: ANA.email, titulo: 'De Ana', estado: 'abierto', creado: AHORA }],
    micros: [{ id: 'mp1', tema_id: 'tm5', quien: JUAN.email, estado: 'en trabajo', nombre: 'Cámara' }, { id: 'mp2', tema_id: 'tmA', quien: JUAN.email, estado: 'en trabajo', nombre: 'Otro' }, { id: 'mp3', tema_id: '', quien: JUAN.email, estado: 'en trabajo', nombre: 'Sin tema' }] };
  o.atencion[0].decision.texto = 'Hola, llego a las 3.'; const c = caja(o), pide = () => c.api({ op: 'tema', id: 'pd1' }).item.pide;
  c.api({ op: 'lista' }); const v1 = pide(); ok(v1.texto === 'Hola, llego a las 3.' && v1.huella, 'un texto por aprobar viaja con su huella');
  c.X._ahora += 30000; o.atencion[0].decision.texto = 'Hola, llego a las 5.'; const v2 = pide(); ok(v2.texto === 'Hola, llego a las 5.' && v2.huella !== v1.huella, 'con un texto por aprobar, la tarjeta sale siempre de la lista al día');
  ok(!c.X.chatsVigente_({ email: JUAN.email }, 'pd1', v1.huella) && c.X.chatsVigente_({ email: JUAN.email }, 'pd1', v2.huella) && !c.X.chatsVigente_({ email: JUAN.email }, 'pd2', v2.huella), 'se aprueba el texto que se vio, de esa tarjeta');
  { const h = c.api({ op: 'tema', id: 'pd2' }).item.pide, antes = o.atencion[1].decision.texto; ok(h.texto === '' && h.huella && c.X.chatsVigente_({ email: JUAN.email }, 'pd2', h.huella), 'sin texto por aprobar, la respuesta también lleva la huella de su tarjeta'); o.atencion[1].decision.texto = 'Hola'; ok(!c.X.chatsVigente_({ email: JUAN.email }, 'pd2', h.huella), 'si apareció un texto, esa huella ya no vale'); o.atencion[1].decision.texto = antes; c.X._ahora += 1000; }
  { /* la huella cubre toda la tarjeta: cuál es, su pregunta, su texto y sus opciones en orden */
    const ses = { email: JUAN.email }, d = o.atencion[1].decision, orig = Object.assign({}, d), h = c.X.chatsHuella_(o.atencion[1]), vale = () => c.X.chatsVigente_(ses, 'pd2', h), con = (x) => { Object.assign(d, x); const r = vale(); Object.assign(d, orig); return r; };
    ok(vale() && h === c.api({ op: 'tema', id: 'pd2' }).item.pide.huella, 'la lista y la comparación usan la misma huella');
    ok(!con({ necesito: '¿Viernes?' }) && !con({ necesito: '', pasa: 'Otra cosa' }), 'la misma tarjeta con otra pregunta se niega');
    ok(!con({ opciones: [{ texto: 'Sí' }, { texto: 'Mañana' }] }) && !con({ opciones: [{ texto: 'No' }, { texto: 'Sí' }] }) && !con({ opciones: [{ texto: 'Sí' }] }), 'con otras opciones, o en otro orden, también');
    ok(vale() && c.X.chatsHuella_(Object.assign({}, o.atencion[1], { id: 'pd3' })) !== h, 'y es de esa tarjeta, no de otra igual');
  }
  c.X._ahora += 1000; c.api({ op: 'lista' }); o.atencion[1].decision.necesito = '¿Viernes?'; ok(c.api({ op: 'tema', id: 'pd2' }).item.pide.necesito === '¿Jueves?', 'sin cambios marcados, abrir un chat no arma la lista otra vez');
  c.X._ahora += 1000; c.X.pcSucio_(); ok(c.api({ op: 'tema', id: 'pd2' }).item.pide.necesito === '¿Viernes?', 'si algo cambió después, la copia guardada ya no vale');
  const s = (id) => c.X.chatsSobre_({ email: JUAN.email }, JUAN, id); ok(s('mp:mp1').tema === 'tm5' && s('mp:mp1').nombre === 'Cámara' && s('mp:mp2') === null && s('mp:mp3') === null && s('tm1') === null && s('<b>') === null, 'el tema se toma de su dueño, y solo si es un trabajo de Claudio');
  ok(c.api({ op: 'tema', id: 'mp:mp3' }).tema.escribir === '', 'un trabajo sin tema se lee, no se escribe');
  const r = leer('apps-script/pendientes.js'), f = r.slice(r.indexOf('function pendResponder_(')), h = f.indexOf('!chatsVigente_(ses, id, b.huella)'); ok(h > 0 && h < f.indexOf('microResponder_(') && h < f.indexOf('regResponder_('), 'la huella se compara antes de hacer nada');
}
/* 7 · la pantalla (js/sa-chats.js) */
{
  const w = {}; vm.runInNewContext(leer('js/sa-hora.js'), { window: w, Intl, Date }); vm.runInNewContext(leer('js/sa-chats.js'), { window: w, document: {}, Intl, Date, console }); const R = w.SAChats.reglas, z = 'America/Guatemala';
  ok(R.cuando(AHORA - H, AHORA, z) .replace(/\u00a0/g, ' ') === '9:24 a. m.' && R.cuando(AHORA - D, AHORA, z) === 'Ayer' && R.diaTexto(AHORA - 6 * D, AHORA, z) === 'Martes 22 de diciembre', 'las fechas, como en cualquier mensajería');
  ok(R.repetida({ q: 'a', t: AHORA }, 'a', AHORA + 5000) && !R.repetida({ q: 'a', t: AHORA }, 'b', AHORA + 5000) && !R.repetida({ q: 'a', t: AHORA }, 'a', AHORA + 121000), 'lo recién contestado no vuelve; otra pregunta sí');
  ok(R.unir([{ id: 1 }, { id: 2 }], [{ id: 2 }, { id: 3 }]).length === 3 && R.luego(AHORA).length >= 2 && R.sigue([{ id: 1 }, { id: 2 }], 1).id === 2, 'las páginas no repiten y siempre hay una siguiente');
  ok(!/innerHTML/.test(leer('js/sa-chats.js')), 'los textos entran con textContent');
}
/* 8 · los datos de un tema para la pantalla del chat (SAChats.tema) */
(async () => {
  const w = {}; vm.runInNewContext(leer('js/sa-hora.js'), { window: w, Intl, Date }); vm.runInNewContext(leer('js/sa-chats.js'), { window: w, document: {}, Intl, Date, console, Promise, setTimeout, Object }); const C = w.SAChats, van = [];
  const q = { id: 'pd1', quien: 'alma', titulo: 'Fuga', frase: '¿Lo aparto?', pide: { necesito: '¿Lo aparto?', opciones: [] } };
  const pag = { '': { mensajes: [{ id: 'c' }, { id: 'd' }], hayMas: true, antes: 'c', item: q, tema: { id: 'pd1', escribir: 'alma', orbita: 'tm1' } }, c: { mensajes: [{ id: 'a', texto: 'Lo que pedí' }, { id: 'b' }], hayMas: false, antes: 'a', original: { id: 'a' } } };
  C.conectar({ llama: (b) => { van.push(b.op + (b.antes ? ':' + b.antes : '')); return Promise.resolve(b.op === 'tema' ? (b.id === 'pd1' ? JSON.parse(JSON.stringify(Object.assign({ ok: true }, pag[b.antes || '']))) : { ok: false, no: true }) : { ok: true }); },
    responder: (x, t) => { van.push('responder:' + x.id + ':' + t); return Promise.resolve(t === 'mal' ? { ok: false, error: 'No salió' } : { ok: true, respuesta: 'Va' }); }, escribir: (t, x) => { van.push('escribir:' + t.escribir + ':' + t.orbita + ':' + x); return Promise.resolve({ ok: true }); } });
  const T = C.tema('pd1'), a = await T.traer(); ok(a.item.id === 'pd1' && a.hayMas && a.mensajes.length === 2, 'un tema trae lo último y su decisión');
  const o = await T.origen(); ok(o && o.id === 'a' && T.d.mensajes.map((m) => m.id).join('') === 'abcd' && van.filter((x) => x === 'tema:c').length === 1, '«Por qué me preguntas esto» llega al pedido original sin repetir mensajes');
  const m = await T.enviar('mal'); ok(!m.ok && T.item, 'si no salió, la decisión sigue ahí');
  const r = await T.enviar('Sí'); ok(r.contestado && !T.item && van.indexOf('responder:pd1:Sí') > 0, 'con una decisión abierta, lo escrito la contesta');
  await T.enviar('Gracias'); ok(van[van.length - 1] === 'escribir:alma:tm1:Gracias', 'ya contestada, lo escrito va a quien lleva ese tema');
  ok((await T.traer()).item === null, 'lo recién contestado no vuelve a pedirse'); ok((await C.tema('otro').traer()).no === true, 'un tema que ya no está lo dice, para abrir lo de siempre');
  ok(C.deAviso('pend', 'pd1') === false, 'sin la pantalla del chat o sin ser el principal, el aviso abre lo de siempre');
  ok(R0(C), 'solo un https se vuelve enlace');
  /* 9 · la respuesta lleva la huella de la tarjeta que se ve */
  {
    const nodo = () => ({ hijos: [], dataset: {}, style: {}, attr: {}, className: '', textContent: '', classList: { add() {}, remove() {} }, setAttribute(k, v) { this.attr[k] = v; }, removeAttribute(k) { delete this.attr[k]; }, scrollIntoView() {},
      appendChild(n) { n.parentNode = this; this.hijos.push(n); return n; }, replaceChild(n, v) { this.hijos[this.hijos.indexOf(v)] = n; n.parentNode = this; v.parentNode = null; }, todos() { return this.hijos.reduce((l, h) => l.concat(h, h.todos()), []); },
      querySelector(s) { return this.todos().filter((n) => (' ' + n.className + ' ').includes(' ' + s.slice(1) + ' '))[0] || null; }, querySelectorAll() { return []; } });
    const head = nodo(), v = { matchMedia: () => ({ matches: true }) }; let hub = 'VIEJO', mandado = [];
    const item = () => ({ id: 'pd9', quien: 'alma', titulo: 'Carta', frase: '¿La mando?', pide: { necesito: '¿La mando?', texto: hub, huella: 'h-' + hub, opciones: [{ texto: 'Sí', rec: true }] } });
    const ALMA = { pendienteResponder: (id, t, h) => { mandado.push(h); return Promise.resolve(h === 'h-' + hub ? { ok: true, respuesta: 'Va' } : { ok: false, cambio: true, error: 'Esto cambió.' }); } };
    vm.runInNewContext(leer('js/sa-hora.js'), { window: v, Intl, Date }); vm.runInNewContext(leer('js/sa-chats.js'), { window: v, ALMA, document: { head, body: nodo(), createElement: nodo, createElementNS: nodo, getElementById: () => null }, Intl, Date, console, Promise, setTimeout, Object });
    v.SAChats.conectar({ llama: () => Promise.resolve({ ok: true, tema: { id: 'pd9', escribir: 'alma' }, mensajes: [], item: item() }) });
    const pinta = async (h) => { hub = 'VIEJO'; mandado = []; const X = v.SAChats.tema('pd9'); await X.traer(); const hilo = nodo(); hilo.appendChild(v.SAChats.tarjeta(X, X.item, h)); return { X, hilo, texto: () => hilo.querySelector('.ch-exacto').textContent, aviso: () => hilo.querySelector('.ch-err') }; };
    const espera = () => new Promise((r) => setTimeout(r, 20));
    let a = await pinta(); const toque = a.hilo.querySelector('.ch-op'); a.hilo.hijos[0].parentNode = null; hub = 'NUEVO'; await a.X.nuevos(); toque.onclick(); await espera();
    ok(mandado.join() === 'h-VIEJO' && a.X.item, 'pintado «VIEJO», llega otro: el toque lleva la huella de «VIEJO» y el Hub se niega');
    a = await pinta(); a.hilo.hijos[0].parentNode = null; hub = 'NUEVO'; await a.X.nuevos(); const e = await a.X.enviar('Sí, mándala'); ok(mandado.join() === 'h-VIEJO' && !e.ok && e.cambio, 'lo escrito a mano también contesta la tarjeta que se ve');
    let con = null; a = await pinta({ alElegir: (s, x) => { con = x; return a.X.enviar(s, x); } }); hub = 'NUEVO'; a.hilo.querySelector('.ch-op').onclick(); await espera(); ok(con && con.pide.texto === 'VIEJO' && mandado.join() === 'h-VIEJO' && a.texto() === 'NUEVO', 'la pantalla del chat recibe la tarjeta tocada; si el Hub se niega, queda la de ahora');
    a = await pinta(); hub = 'NUEVO'; await a.X.nuevos(); ok(a.texto() === 'NUEVO' && !a.aviso().hidden && /Cambió/.test(a.aviso().textContent), 'si llega otro texto, la tarjeta se arma de nuevo y lo dice'); a.hilo.querySelector('.ch-op').onclick(); await espera(); ok(mandado.join() === 'h-NUEVO' && !a.X.item, 'y ahí se decide sobre el que se ve');
  }
  /* 10 · la pantalla con el Hub de verdad: otra pregunta u otras opciones repintan la tarjeta */
  {
    const nodo = () => ({ hijos: [], dataset: {}, style: {}, className: '', textContent: '', classList: { add() {}, remove() {} }, setAttribute() {}, removeAttribute() {}, scrollIntoView() {},
      appendChild(n) { n.parentNode = this; this.hijos.push(n); return n; }, replaceChild(n, v) { this.hijos[this.hijos.indexOf(v)] = n; n.parentNode = this; v.parentNode = null; }, todos() { return this.hijos.reduce((l, h) => l.concat(h, h.todos()), []); },
      querySelector(s) { return this.todos().filter((n) => (' ' + n.className + ' ').includes(' ' + s.slice(1) + ' '))[0] || null; }, querySelectorAll() { return []; } });
    const o = { atencion: [tj('pd1', '¿Jueves?')], filas: [fila('pd1', 'tm1')], temas: [{ id: 'tm1', admin: JUAN.email, titulo: 'Fuga', estado: 'abierto', creado: AHORA }] }, c = caja(o), v = { matchMedia: () => ({ matches: true }) }, ses = { email: JUAN.email }; let hizo = 0;
    const ALMA = { pendienteResponder: (id, t, h) => { if (!h || !c.X.chatsVigente_(ses, id, h)) return Promise.resolve({ ok: false, cambio: true, error: 'Esto cambió.' }); hizo++; return Promise.resolve({ ok: true, respuesta: 'Va' }); } };
    vm.runInNewContext(leer('js/sa-hora.js'), { window: v, Intl, Date }); vm.runInNewContext(leer('js/sa-chats.js'), { window: v, ALMA, document: { head: nodo(), body: nodo(), createElement: nodo, createElementNS: nodo, getElementById: () => null }, Intl, Date, console, Promise, setTimeout, Object });
    v.SAChats.conectar({ llama: (b) => Promise.resolve(JSON.parse(JSON.stringify(c.api(b)))) });
    const cambia = (x) => { c.X._ahora += 1000; Object.assign(o.atencion[0].decision, x); c.X.pcSucio_(); }, X = v.SAChats.tema('pd1'); await X.traer(); const hilo = nodo(); hilo.appendChild(v.SAChats.tarjeta(X, X.item));
    const lee = () => hilo.querySelector('.ch-nec').textContent, ops = () => hilo.todos().filter((n) => /\bch-op\b/.test(n.className)).map((n) => n.todos().map((y) => y.textContent).join('')).join('|'), espera = () => new Promise((r) => setTimeout(r, 20)), ini = ops();
    await X.nuevos(); ok(lee() === '¿Jueves?' && hilo.querySelector('.ch-err').hidden, 'si nada cambió, la tarjeta no se vuelve a pintar');
    cambia({ necesito: '¿Viernes?' }); await X.nuevos(); ok(lee() === '¿Viernes?' && /Cambió/.test(hilo.querySelector('.ch-err').textContent), 'con otra pregunta, la tarjeta se arma de nuevo y lo dice');
    cambia({ opciones: [{ texto: 'A las 3', rec: true }, { texto: 'A las 5', rec: false }] }); await X.nuevos(); ok(ops() !== ini && /A las 3/.test(ops()), 'con otras opciones, también');
    cambia({ necesito: '¿Sábado?' }); hilo.querySelector('.ch-op').onclick(); await espera(); ok(!hizo && X.item && lee() === '¿Sábado?', 'si cambió antes del toque, el Hub se niega y queda la de ahora');
    hilo.querySelector('.ch-op').onclick(); await espera(); ok(hizo === 1 && !X.item, 'y esa sí se contesta');
  }
  process.exit(fallo);
})().catch((e) => { console.log('::error::' + e.stack); process.exit(1); });
function R0(C) { const p = C.reglas.partes('Mira https://a.co/b, y javascript:alert(1) http://x.y'); return p.length === 3 && p[1].url === 'https://a.co/b' && !p[2].url; }

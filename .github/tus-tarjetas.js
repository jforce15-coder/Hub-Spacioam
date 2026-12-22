/* Tus tarjetas en el chat y la Tarjeta de datos (apps-script/tarjetadatos.js, tarjetas.js, ui.js y js/sa-ui.js),
   con dobles, las funciones de verdad y montos INVENTADOS (el repo es público; los mismos de tarjetas-pago.js).
   1. General: cualquier dato con filas (también solo de leer) sale como superficie válida; fuera del contrato, rechazo; el
      Hub y el cliente la leen igual; cuándo amerita; en voz no se lee; en WhatsApp va en texto; las opciones siguen igual.
   2. Tus tarjetas: un bloque por banco, una fila por moneda con lo que se debe, la fecha más cercana en rojo, sin franja de uso.
   3. El camino completo: herramienta → superficie → guardar → pintar → tocar → uiAccion_ → guardado → el aviso se calla.
   4. Por moneda: pagar quetzales deja avisando los dólares; desmarcar los vuelve a recordar; «Pagué todo»; la marca vieja.
   5. Un estado de cuenta nuevo: la tarjeta vieja del chat queda fija con lo que se pagó y no toca el nuevo; el récord queda.
   6. Permiso: solo el dueño, por la herramienta y por el botón; nunca en un issue público; nada paga ni llama al modelo.
   7. El pintor: totales, marcar al instante, volver atrás si no se guardó y no perder lo marcado al repintar.
   8. Enganches: la herramienta, «ui» en cada camino que guarda lo que dijo Alma y las tres pantallas.
   Decisión 146 (docs/decisiones/146-tarjeta-de-datos.md)
   node .github/tus-tarjetas.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8'), plano = o => JSON.parse(JSON.stringify(o));
const SAUi = require(path.join(RAIZ, 'js', 'sa-ui.js'));
/* Una función sola de un archivo grande, tal cual está. */
const sacar = (src, nombre) => { const i = src.indexOf('function ' + nombre + '('); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && !--d) break; } return src.slice(i, j + 1); };

const props = {}, filas = [], puestos = [];
let ahora = Date.parse('2027-01-24T16:42:00Z'), candado = true;
class Reloj extends Date { constructor(...a) { a.length ? super(...a) : super(ahora); } static now() { return ahora; } }
const JUANP = { email: 'juan@x', nombre: 'Juan', principal: true, tels: [] }, OTRA = { email: 'otra@x', nombre: 'Otra', tels: [] };
const ctx = { console: { log() {}, warn() {}, error(m) { ctx._err = String(m); } }, Date: Reloj, CFG: { TZ: 'America/Guatemala' },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; } }) },
  LockService: { getScriptLock: () => ({ tryLock: () => candado, hasLock: () => false, releaseLock() {} }) },
  Utilities: { formatDate: (d, z, f) => { const p = {}; new Intl.DateTimeFormat('en-CA', { timeZone: z, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).forEach(x => { p[x.type] = x.value; }); return f.replace(/yyyy/, p.year).replace(/MM/, p.month).replace(/dd/, p.day).replace(/HH/, p.hour).replace(/\bH\b/, String(+p.hour)).replace(/mm/, p.minute); } },
  agPrincipal_: () => JUANP, chatZona_: () => 'America/Guatemala', chatSesAdm_: s => s && s.email === JUANP.email ? JUANP : s && s.email ? OTRA : null,
  retClave_: a => 'RETOMAR_' + a.email, vozWebAdmin_: s => ctx.chatSesAdm_(s), MENSAJE_LEIDOS_: 'LEIDOS_', MENSAJE_LEIDOS_MAX_: 60, OP_CAB_: [], AGENTE_CANAL_: 'hub', PARA_ALMA_CANAL_: 'instruccion',
  opProcesar_: () => { ctx._agente = 1; return { ok: true }; }, hojaOp_: () => ({ appendRow: r => filas.push(r) }), celdaTexto_: t => t,
  opFilas_: email => filas.filter(r => r[1] === email).map(r => ({ ts: r[0], de: r[3], canal: r[4], texto: r[5], id: r[7], ui: r[12] ? ctx.uiParse_(r[12]) : null })),
  vozAvisoPoner_: (adm, t, id, o) => { const n = { t, id, o }; puestos.push(n); return n; }, vigResueltosLeer_: () => [], callePendDeAviso_: () => null, vigConvRevisable_: () => false };
vm.createContext(ctx);
['candado.js', 'horapantalla.js', 'avisotexto.js', 'ui.js', 'tarjetadatos.js', 'tarjetas.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
const MJ = leer('mensajes.js'), CO = leer('Código.js');
vm.runInContext([sacar(MJ, 'mensajeLeidosK_'), sacar(MJ, 'mensajeLeidos_'), sacar(MJ, 'mensajeLeidoPoner_'), sacar(CO, 'opGuardar_'), sacar(leer('vigencia.js'), 'vigAvisos_')].join('\n'), ctx);
const T = ctx, estado = () => JSON.parse(props.TARJETAS_PAGO), leidos = () => JSON.parse(props['LEIDOS_' + 'RETOMAR_juan@x'.slice(8)] || '[]');

/* ── 1. General ── */
const soloLeer = { titulo: 'Llegadas de mañana', grupos: [{ titulo: 'Brunelo', filas: [{ etiqueta: 'Apto 1', valor: '3:00 p. m.', detalle: 'Código listo' }, { etiqueta: 'Apto 2', valor: '5:00 p. m.' }] }] };
{ const c = {}; ok(T.datosPoner_(c, soloLeer) && T.uiValidar_(c.ui) === '' && T.uiLeer_(c.ui).tabla.grupos[0].filas[1].valor === '5:00 p. m.' && !T.uiLeer_(c.ui).tabla.grupos[0].filas[0].boton, '1 · sirve para otro dato: filas que solo se leen (llegadas)');
  ok(JSON.stringify(plano(T.uiLeer_(c.ui).tabla)) === JSON.stringify(plano(SAUi.leer(c.ui).tabla)), '1 · el Hub y el cliente la leen igual');
  const uno = {}; ok(!T.datosPoner_(uno, { titulo: 'x', grupos: [{ filas: [{ etiqueta: 'a', valor: 'b' }] }] }) && !uno.ui, '1 · un solo dato que no se marca no amerita tarjeta: va en la frase');
  const mal = (f, m) => { const s = plano(c.ui); f(s.createSurface.components, s.createSurface); ok(T.uiValidar_(s) !== '' && !T.uiParse_(s), '1 · rechaza: ' + m); };
  mal(l => { l[2].component = 'Video'; }, 'una pieza fuera del catálogo'); mal(l => { l[2].boton = 'Pagado'; }, 'un botón sin acción');
  mal(l => { l[2].boton = 'x'; l[2].action = { event: { name: 'chat.elegir', context: { fuente: 'a', fila: 'b' }, userMessage: 'x' } }; }, 'una fila con otra acción'); mal(l => { l[1].children = ['f1']; }, 'una fila suelta'); mal((l, c0) => { c0.dataModel.hechos = []; }, 'un estado mal escrito');
  ok(T.uiAVoz_(c.ui) === '' && T.uiDeVoz_('la segunda', c.ui) === null && T.uiPreguntaDe_({ ui: c.ui }) === null && T.uiAWhatsApp_(c.ui, {}) === null, '1 · en voz se dice la frase de Alma (no la lista) y no cuenta como una pregunta sin responder');
  ok(/^Brunelo\n• Apto 1 3:00 p\. m\. · Código listo\n• Apto 2/.test(T.datosTexto_(c.ui)), '1 · en WhatsApp va en texto');
  const op = T.uiDeTexto_('¿Lo pido?\n• Sí\n• No', 'chat:op1').superficie; ok(T.uiLeer_(op).opciones.length === 2 && T.uiLeer_(op).tabla === null && T.datosSellar_(op, 'op9', 'x') === op, '1 · la Tarjeta de acción sigue igual');
  ok(T.uiSinBloque_('Va. [[opciones]] Sí | No [[/opciones]]') === 'Va. • Sí\n• No', '1 · con Tarjeta de datos, un bloque de opciones queda legible'); }
ok(T.uiAccion_({ email: 'juan@x' }, { accion: { name: 'dato.marcar', surfaceId: 'chat:op1', sourceComponentId: 'f1', userMessage: 'x', context: { fuente: 'otra', filas: ['a'], marcar: 1 } } }).ok === false, '1 · una fuente que no existe no marca nada');

/* ── 2. Tus tarjetas ── */
const BAC = { clave: 'bac:9876', banco: 'bac', nombre: 'BAC', ultimos: '9876', qtz: { contado: 3210.45, minimo: 111 }, usd: { contado: 1234.56, minimo: 22 }, corte: '2027-01-05', limite: '2027-01-28', hilo: 'hilobac1', correo: 'm1' };
const PRO = { clave: 'promerica:4321', banco: 'promerica', nombre: 'Promerica', ultimos: '4321', qtz: { contado: 1111.11, minimo: 150 }, usd: { contado: 22.22, minimo: 15 }, corte: '2027-01-02', limite: '2027-01-25', hilo: 'hiloprom1', correo: 'm2' };
const nuevo = l => { delete props.TARJETAS_PAGO; T.tarjGuardar_(T.tarjMezclar_({}, l.map(plano), {}, '2027-01-24')); };
nuevo([BAC, PRO]);
const turno = (adm, inp) => { const c = { hechas: [] }; const r = T.tarjHerramienta_(adm, inp || {}, c); return { r, c }; };
let t0 = turno(JUANP), tb = T.uiLeer_(t0.c.ui).tabla;
ok(t0.r.ok && t0.r.en_tarjeta && tb.grupos.map(g => g.seccion).join() === 'Promerica,BAC' && tb.grupos.every(g => g.filas.map(f => f.etiqueta + ' ' + f.boton).join() === 'Q Pagado,US$ Pagado'), '2 · un bloque por banco (el que vence antes, primero), Q y US$ aparte, cada una con «Pagado»');
ok(tb.grupos[0].detalle === 'Vence mañana' && tb.grupos[0].urgente && tb.grupos[1].detalle === 'Vence el 28 ene' && !tb.grupos[1].urgente && tb.detalle === 'Estados de cuenta de enero' && tb.grupos[1].filas[0].detalle === 'Contado · mínimo 111.00', '2 · la fecha más cercana resalta; cada fila dice contado y mínimo');
ok(!/uso|l[ií]mite de cr/i.test(JSON.stringify(t0.c.ui)), '2 · sin franja de uso: no hay un límite de crédito leído y no se inventa');
ok(/UNA frase/.test(t0.r.nota) && t0.r.tarjetas.map(x => x.dolares.contado).join() === '1,234.56,22.22', '2 · Alma recibe los datos para contestar y la nota de no repetir la lista');
{ nuevo([Object.assign({}, BAC, { usd: { contado: 0, minimo: 0 } })]); const u = T.uiLeer_(turno(JUANP).c.ui).tabla; ok(u.grupos[0].filas.length === 1 && u.totales.length === 1, '2 · la moneda en la que no se debe nada no sale'); }
{ delete props.TARJETAS_PAGO; const v = turno(JUANP); ok(v.r.ok && !v.c.ui && /Aún no hay/.test(v.r.nota), '2 · sin estados de cuenta: lo dice, sin tarjeta'); }

/* ── DOM chico para pintar de verdad ── */
class El { constructor(t) { this.tag = t; this.hijos = []; this.at = {}; this._t = ''; this.className = ''; this.hidden = false; this.disabled = false; const y = this; this.classList = { toggle(c, on) { const s = new Set(y.className.split(' ').filter(Boolean)); on ? s.add(c) : s.delete(c); y.className = [...s].join(' '); }, contains: c => y.className.split(' ').includes(c) }; }
  setAttribute(k, v) { this.at[k] = String(v); } getAttribute(k) { return this.at[k]; } removeAttribute(k) { delete this.at[k]; } appendChild(e) { this.hijos.push(e); return e; }
  set textContent(v) { this.hijos = []; this._t = String(v); } get textContent() { return this._t + this.hijos.map(h => h.textContent).join(''); }
  set innerHTML(v) { this.hijos = []; this._t = ''; if (/<span><\/span>$/.test(v)) this.hijos.push(new El('span')); }
  todos(f) { return this.hijos.reduce((l, h) => l.concat(h.todos ? (f(h) ? [h] : []).concat(h.todos(f)) : []), []); } querySelector(q) { return this.todos(e => e.tag === q)[0]; } }
const doc = { createElement: t => new El(t), createTextNode: t => ({ textContent: t }) };
const cls = (e, c) => e.todos(x => x.className.split(' ').includes(c)), esperar = () => new Promise(r => setImmediate(r));

(async () => {
  /* ── 3. El camino completo ── */
  nuevo([BAC, PRO]);
  const s0 = estado(); T.tarjAvisar_(JUANP, s0, '2027-01-24', 'llego'); T.tarjGuardar_(s0); const av = puestos[puestos.length - 1].id;
  const c3 = turno(JUANP).c, m = T.opGuardar_(JUANP, 'alma', 'app', 'Aquí están, por banco.', c3.hechas, null, '', c3.ui);
  ok(m.ui.createSurface.surfaceId === 'chat:' + m.id && SAUi.leer(m.ui).texto === 'Aquí están, por banco.' && filas[filas.length - 1][12], '3 · el mensaje queda guardado con su tarjeta (columna ui), con su id y la frase');
  const acciones = [], ses = { email: 'juan@x' };
  const pinta = ui => { const e = SAUi.pintar(ui, { doc, alDato: a => { acciones.push(a); return Promise.resolve(plano(T.uiAccion_(ses, { accion: plano(a), canal: 'app' }))); } });
    return { e, btn: cls(e, 'sa-ui-dato-btn'), todo: cls(e, 'sa-ui-datos-todo')[0], tot: cls(e, 'sa-ui-datos-totales')[0].todos(x => x.tag === 'strong').map(x => x.textContent), nota: cls(e, 'sa-ui-datos-nota')[0] }; };
  let p = pinta(m.ui);
  ok(p.btn.length === 4 && p.tot.join('|') === 'Q 4,321.56|US$ 1,256.78' && p.todo.textContent === 'Pagué todo' && cls(p.e, 'sa-ui-datos-seccion').length === 2, '3 · pintada: 4 botones, los totales que faltan y «Pagué todo»');
  p.btn[2].onclick();
  ok(p.btn[2].at['aria-pressed'] === 'true', '7 · se marca al instante, sin esperar al Hub'); await esperar();
  p = pinta(m.ui);
  ok(acciones[0].name === 'dato.marcar' && acciones[0].context.filas.join() === 'bac:9876|2027-01-05|qtz' && !ctx._agente && filas.length === 1, '3 · tocar «Pagado» va directo al Hub: sin mensaje en el chat y sin el modelo');
  ok(/Pagado10:42/.test(p.btn[2].textContent.replace(/\s/g, '')) && p.btn[2].at['aria-pressed'] === 'true' && cls(p.e, 'sa-ui-datos-totales')[0].todos(x => x.tag === 'strong')[0].textContent === 'Q 1,111.11', '7 · con la hora que puso el Hub; al repintar sigue marcada y el total bajó');

  /* ── 4. Por moneda ── */
  let e = estado();
  ok(e.tarjetas['bac:9876'].pagadas.qtz && !e.tarjetas['bac:9876'].pagadas.usd && !e.tarjetas['bac:9876'].pagada && T.tarjFaltan_(e.tarjetas['bac:9876']).join() === 'usd', '4 · pagar los quetzales deja los dólares por pagar');
  const pa = T.tarjParaAviso_(Object.values(e.tarjetas), '2027-01-24').filter(x => /BAC/.test(x.nombre))[0];
  ok(pa.q === '' && pa.minq === '' && pa.usd === '1,234.56' && T.tarjToca_(e.tarjetas['bac:9876'], '2027-01-25') !== '' && !leidos().includes(av), '4 · el recordatorio sigue, solo con los dólares');
  p.btn[2].onclick(); await esperar();
  ok(T.tarjFaltan_(estado().tarjetas['bac:9876']).join() === 'qtz,usd', '4 · tocarlo otra vez lo desmarca y se vuelve a recordar');
  p.todo.onclick(); await esperar(); e = estado();
  ok(Object.values(e.tarjetas).every(x => x.pagada && !T.tarjFaltan_(x).length && T.tarjToca_(x, '2027-01-25') === '') && p.todo.disabled && p.todo.textContent.trim() === 'Todo pagado', '4 · «Pagué todo» marca las 4 y ya no hay recordatorios');
  ok(leidos().includes(av) && T.vigAvisos_([{ id: av, tipo: 'tarjetas_pago', ts: ahora }, { id: 'x', tipo: 'otro', ts: ahora }], {}).map(x => x.id).join() === 'x' && T.tarjAvisar_(JUANP, e, '2027-01-25', 'd1') === '', '3 · el aviso de pago se calla: queda leído, no se dice y no sale otro');
  { const viejo = estado(); viejo.tarjetas['bac:9876'].pagada = 5; delete viejo.tarjetas['bac:9876'].pagadas; T.tarjGuardar_(viejo);
    const mz = T.tarjMezclar_(estado(), [plano(BAC)], {}, '2027-01-24').tarjetas['bac:9876'];
    ok(!T.tarjFaltan_(mz).length && T.tarjPagada_(mz, 'usd') === 5, '4 · una marca de antes (una sola por tarjeta) vale para las dos monedas y no se pierde');
    T.tarjPagar_(mz, 'usd', 0); ok(T.tarjFaltan_(mz).join() === 'usd' && mz.pagadas.qtz === 5, '4 · y se puede desmarcar una sola'); }
  { nuevo([BAC, PRO]); const n = puestos.length, q = turno(JUANP, { pagado: 'BAC en dólares' });
    ok(q.r.ok && T.tarjFaltan_(estado().tarjetas['bac:9876']).join() === 'qtz' && T.tarjFaltan_(estado().tarjetas['promerica:4321']).length === 2 && /dólares de BAC 9876/.test(q.r.hecho) && q.c.hechas.length === 1 && q.c.ui && puestos.length === n, '4 · dicho en el chat o por voz («ya pagué BAC en dólares»): solo esa moneda, y sin otro aviso');
    ok(turno(JUANP, { pagado: 'la de siempre' }).r.ok === false, '4 · si no se sabe cuál, pregunta'); }
  { nuevo([BAC, PRO]); const c = turno(JUANP).c, mm = T.opGuardar_(JUANP, 'alma', 'hub', 'Van.', [], null, '', c.ui); T.tarjYaPague_('Ya pagué BAC', '', JUANP, { chat: true });
    const al = T.uiConSuperficie_(T.opFilas_('juan@x').filter(x => x.id === mm.id))[0];
    ok(SAUi.leer(al.ui).tabla.grupos[1].filas.every(f => /10:42/.test(f.hecho)) && !SAUi.leer(mm.ui).tabla.grupos[1].filas[0].hecho, '3 · marcado en otro lado (el aviso, la voz, el iPad): al leer el chat, la tarjeta sale al día'); }

  /* ── 5. Un estado de cuenta nuevo ── */
  { nuevo([BAC, PRO]); const mm = T.opGuardar_(JUANP, 'alma', 'hub', 'Van.', [], null, '', turno(JUANP).c.ui); T.tarjMarcarFilas_(JUANP, ['bac:9876|2027-01-05|qtz'], true);
    ahora += 15 * 86400000; const otro = Object.assign(plano(BAC), { corte: '2027-02-05', limite: '2027-02-28', correo: 'm3' }); T.tarjGuardar_(T.tarjMezclar_(estado(), [otro], {}, '2027-02-08'));
    const fs2 = SAUi.leer(T.uiConSuperficie_([Object.assign({ de: 'alma' }, mm)])[0].ui).tabla.grupos[1].filas;
    ok(fs2[0].fija && fs2[0].hecho === '24 ene' && fs2[1].fija && !fs2[1].hecho, '5 · la tarjeta vieja del chat queda fija y dice lo que se pagó y cuándo');
    const r = T.tarjMarcarFilas_(JUANP, ['bac:9876|2027-01-05|usd'], true);
    ok(!r.ok && /más nuevo/.test(r.error) && T.tarjFaltan_(estado().tarjetas['bac:9876']).length === 2, '5 · tocarla no marca el estado de cuenta nuevo');
    const rc = turno(JUANP, { record: true }), g = T.uiLeer_(rc.c.ui).tabla.grupos.filter(x => x.seccion === 'BAC')[0].filas.map(f => f.etiqueta + ' ' + f.valor + ' ' + f.detalle);
    ok(g.length === 4 && g[2] === 'enero 2027 Q 3,210.45 Pagado el 24 ene · a tiempo' && g[3] === 'enero 2027 US$ 1,234.56 Sin marcar', '5 · el récord guarda cada estado de cuenta: ' + g.slice(2).join(' | '));
    const lleno = {}; for (let i = 0; i < 60; i++) lleno['bac:9876|p' + i] = { n: 'BAC', u: '9876', c: '', l: '20' + (30 + i) + '-01-01', q: [1, 1, 0], d: [1, 1, 0] };
    props.TARJETAS_RECORD = JSON.stringify(lleno); T.tarjRecordar_(estado()); ok(Object.keys(JSON.parse(props.TARJETAS_RECORD)).length <= 40 && props.TARJETAS_RECORD.length < 9000, '5 · el récord se queda en los 40 más nuevos (cabe en su propiedad)');
    delete props.TARJETAS_RECORD; ahora -= 15 * 86400000; }

  /* ── 6. Permiso ── */
  nuevo([BAC, PRO]);
  { const x = turno(OTRA), y = T.uiAccion_({ email: 'otra@x' }, { accion: acciones[0] });
    ok(!x.r.ok && !x.c.ui && !/3,210|9876/.test(JSON.stringify(x.r)) && !y.ok && !y.estado && T.tarjFaltan_(estado().tarjetas['bac:9876']).length === 2, '6 · otra persona no las ve ni las marca, ni con el botón');
    ok(T.uiAccion_(null, { accion: acciones[0] }).error === 'session', '6 · sin sesión, nada');
    ctx.AGENTE_CANAL_ = 'instruccion'; const z = turno(JUANP); ctx.AGENTE_CANAL_ = 'hub'; ok(!z.r.ok && !z.c.ui, '6 · nunca en la respuesta de un issue público'); }
  const TD = leer('tarjetadatos.js') + leer('tarjetas.js'); ok(!/claude_\(|claudeTools_|sendEmail|waEnviar_|createDraft/.test(TD), '6 · ni la tarjeta ni el botón llaman al modelo, mandan algo o pagan');

  /* ── 7. Cuando no se guarda ── */
  { const c = turno(JUANP).c.ui, casos = [[() => Promise.resolve({ ok: false, error: 'timeout' }), /No se guardó/], [() => Promise.reject(new Error('red')), /No se guardó/], [a => { candado = false; const r = T.uiAccion_(ses, { accion: plano(a) }); candado = true; return Promise.resolve(r); }, /otra vez en un momento/]];
    for (const [f, re] of casos) { const el = SAUi.pintar(c, { doc, alDato: f }), b = cls(el, 'sa-ui-dato-btn')[0]; b.onclick(); await esperar(); await esperar(); ok(b.at['aria-pressed'] === 'false' && re.test(cls(el, 'sa-ui-datos-nota')[0].textContent), '7 · si no se guardó, vuelve a como estaba y lo dice: «' + cls(el, 'sa-ui-datos-nota')[0].textContent + '»'); }
    const sin = SAUi.pintar(c, { doc }); ok(cls(sin, 'sa-ui-dato-btn').every(b => b.hidden) && !cls(sin, 'sa-ui-datos-todo').length, '7 · donde no se puede guardar, solo se lee (ningún botón muerto)'); }

  /* ── 8. Enganches ── */
  const AG = leer('agente.js'), pag = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
  ok(/case 'mis_tarjetas': return tarjHerramienta_\(adm, inp, ctx\)/.test(AG) && /ui: ctx\.ui \|\| null \};/.test(AG) && /ui: ctx\.ui \|\| null, app:/.test(AG), '8 · la herramienta existe, el turno devuelve su ui y no se pierde si sigue en segundo plano');
  const guardan = [['Código.js', /'alma', canal, resp, hechas, turno\.clas, '', uiT\)/], ['vozcierre.js', /r\.hechas, null, '', r\.ui \|\| null\)[\s\S]*tv\.celda : '', r\.ui \|\| null\)/], ['retomar.js', /'', r\.ui \|\| null\)/], ['voz.js', /turno\.clas, '', r\.ui \|\| null\)/]];
  ok(guardan.every(([f, re]) => re.test(leer(f))), '8 · chat, llamada, segundo plano y WhatsApp guardan el mensaje con su tarjeta');
  ok(/alDato:/.test(pag('js/sa-chat.js')) && /m\.datosRef/.test(pag('index.html')) && /it\.datosRef = /.test(pag('index.html')) && /lu\.tabla \? lu\.texto/.test(pag('alma/conversaciones.html')), '8 · la pintan la app (sa-chat.js), el Hub y Conversaciones');

  if (fallo) { console.log('::error::Tus tarjetas: hay fallos'); process.exit(1); }
  console.log('OK tus tarjetas');
})().catch(e => { console.log('::error::' + (e.stack || e)); process.exit(1); });

/* Tus tarjetas en el chat y la Tarjeta de datos (apps-script/tarjetadatos.js, tarjetas.js, ui.js y js/sa-ui.js),
   con dobles, las funciones de verdad y montos INVENTADOS (el repo es público; los mismos de tarjetas-pago.js).
   1. General: cualquier dato con filas (también solo de leer) sale como superficie válida; fuera del contrato, rechazo; el
      Hub y el cliente la leen igual; cuándo amerita; en voz no se lee; en WhatsApp va en texto; las opciones siguen igual.
   2. Tus tarjetas: un bloque por banco, una fila por moneda con lo que se debe, la fecha más cercana en rojo; la franja de uso solo si
      se sabe su límite, y si no, el campo para escribirlo (sección 10).
   3. El camino completo: herramienta → superficie → guardar → pintar → tocar → uiAccion_ → guardado → el aviso se calla.
   4. Por moneda: pagar quetzales deja avisando los dólares; desmarcar los vuelve a recordar; «Pagué todo»; la marca vieja.
   5. Un estado de cuenta nuevo: la tarjeta vieja del chat queda fija con lo que se pagó y no toca el nuevo; el récord queda.
   6. Permiso: solo el dueño, por la herramienta y por el botón; nunca en un issue público; nada paga ni llama al modelo.
   7. El pintor: totales, marcar al instante, volver atrás si no se guardó y no perder lo marcado al repintar.
   8. Lo que revisó el Consejo: «ya pagué» nunca marca otra tarjeta ni un mínimo; desmarcar vuelve a avisar; «a tiempo» en
      Guatemala; los toques hacen cola; «Vence hoy» se recalcula; un banco sin leer se dice; el récord no se pierde; ids raros.
   9. Enganches: la herramienta, «ui» en cada camino que guarda lo que dijo Alma y las tres pantallas.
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
  opProcesar_: () => { ctx._agente = 1; return { ok: true }; }, hojaOp_: () => ({ appendRow: r => filas.push(r) }), celdaSegura_: x => x, celdaTexto_: t => t,
  opFilas_: email => filas.filter(r => r[1] === email).map(r => ({ ts: r[0], de: r[3], canal: r[4], texto: r[5], id: r[7], ui: r[12] ? ctx.uiParse_(r[12]) : null })),
  vozAvisoPoner_: (adm, t, id, o) => { const n = { t, id, o }; puestos.push(n); return n; }, vigResueltosLeer_: () => [], callePendDeAviso_: () => null, vigConvRevisable_: () => false };
vm.createContext(ctx);
if (!ctx.esAdminPrincipal_) ctx.esAdminPrincipal_ = a => !!(a && a.principal);
['telefonobusca.js', 'candado.js', 'horapantalla.js', 'avisotexto.js', 'ui.js', 'tarjetadatos.js', 'tarjetalimite.js', 'tarjetas.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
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
ok(tb.grupos.every(g => !g.uso) && tb.grupos[1].pide.grupo === 'bac:9876' && !tb.grupos[0].pide, '2 · sin un límite de crédito leído ni escrito no hay franja: a BAC se le escribe; Promerica lo trae y no lo pide mientras falte leerlo');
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
    ok(g.length === 4 && g[2] === 'ene 2027 Q 3,210.45 Pagado el 24 ene · a tiempo' && g[3] === 'ene 2027 US$ 1,234.56 Sin marcar', '5 · el récord guarda cada estado de cuenta: ' + g.slice(2).join(' | '));
    const lleno = {}; for (let i = 0; i < 60; i++) lleno['bac:9876|p' + i] = { n: 'BAC', u: '9876', c: '', l: '20' + (30 + i) + '-01-01', q: [1, 1, 0], d: [1, 1, 0] };
    props.TARJETAS_RECORD = JSON.stringify(lleno); T.tarjRecordar_(estado()); ok(Object.keys(JSON.parse(props.TARJETAS_RECORD)).length <= 40 && props.TARJETAS_RECORD.length < 9000, '5 · el récord se queda en los 40 más nuevos (cabe en su propiedad)');
    delete props.TARJETAS_RECORD; ahora -= 15 * 86400000; }

  /* ── 6. Permiso ── */
  nuevo([BAC, PRO]);
  { const x = turno(OTRA), y = T.uiAccion_({ email: 'otra@x' }, { accion: acciones[0] });
    ok(!x.r.ok && !x.c.ui && !/3,210|9876/.test(JSON.stringify(x.r)) && !y.ok && !y.estado && T.tarjFaltan_(estado().tarjetas['bac:9876']).length === 2, '6 · otra persona no las ve ni las marca, ni con el botón');
    ok(T.uiAccion_(null, { accion: acciones[0] }).error === 'session', '6 · sin sesión, nada');
    ctx.AGENTE_CANAL_ = 'instruccion'; const z = turno(JUANP); ctx.AGENTE_CANAL_ = 'hub'; ok(!z.r.ok && !z.c.ui, '6 · nunca en la respuesta de un issue público'); }
  const TD = leer('tarjetadatos.js') + leer('tarjetalimite.js') + leer('tarjetas.js'); ok(!/claude_\(|claudeTools_|sendEmail|waEnviar_|createDraft/.test(TD), '6 · ni la tarjeta ni el botón llaman al modelo, mandan algo o pagan');

  /* ── 7. Cuando no se guarda ── */
  { const c = turno(JUANP).c.ui, casos = [[() => Promise.resolve({ ok: false, error: 'timeout' }), /No se guardó/], [() => Promise.reject(new Error('red')), /No se guardó/], [a => { candado = false; const r = T.uiAccion_(ses, { accion: plano(a) }); candado = true; return Promise.resolve(r); }, /otra vez en un momento/]];
    for (const [f, re] of casos) { const el = SAUi.pintar(c, { doc, alDato: f }), b = cls(el, 'sa-ui-dato-btn')[0]; b.onclick(); await esperar(); await esperar(); ok(b.at['aria-pressed'] === 'false' && re.test(cls(el, 'sa-ui-datos-nota')[0].textContent), '7 · si no se guardó, vuelve a como estaba y lo dice: «' + cls(el, 'sa-ui-datos-nota')[0].textContent + '»'); }
    const sin = SAUi.pintar(c, { doc }); ok(cls(sin, 'sa-ui-dato-btn').every(b => b.hidden) && !cls(sin, 'sa-ui-datos-todo').length, '7 · donde no se puede guardar, solo se lee (ningún botón muerto)'); }

  /* ── 8. Lo que revisó el Consejo ── */
  { const paga = (texto, prep, aviso, o) => { nuevo([BAC, PRO]); const s = estado(); if (prep) prep(s); T.tarjGuardar_(s); const r = T.tarjYaPague_(texto, aviso || '', JUANP, o === undefined ? { chat: true } : o); const e = estado().tarjetas; return { r, bac: T.tarjFaltan_(e['bac:9876']).join(), pro: T.tarjFaltan_(e['promerica:4321']).join() }; };
    const proPagada = s => { ['qtz', 'usd'].forEach(m => T.tarjPagar_(s.tarjetas['promerica:4321'], m, 5)); }, LAS2 = 'qtz,usd';
    let x = paga('ya pagué Promerica', proPagada); ok(x.r.ok && /ya estaba marcada/.test(x.r.respuesta) && x.bac === LAS2, '8 · repetir «Promerica» ya pagada: lo dice y no marca BAC');
    x = paga('ya pagué la 4321', proPagada); ok(/ya estaba marcada/.test(x.r.respuesta) && x.bac === LAS2, '8 · lo mismo por sus 4 dígitos');
    for (const t of ['BAC en quetzales y Promerica en dólares', 'ya pagué los quetzales de BAC y Promerica']) { x = paga(t); ok(!x.r.ok && /una en una/.test(x.r.error) && x.bac === LAS2, '8 · «' + t + '»: pide una por una y no marca nada'); }
    x = paga('ya pagué BAC y Promerica'); ok(x.r.ok && x.bac === '', '8 · «BAC y Promerica», sin moneda: marca las dos');
    x = paga('ya pagué BAC en quetzales y dólares'); ok(x.r.ok && x.bac === '', '8 · una sola tarjeta con las dos monedas: vale para las dos');
    for (const t of ['ya pagué la Visa de Industrial', 'ya pagué la 1111', 'ya pagué todas menos BAC', 'ya pagué el agua']) { x = paga(t, proPagada); ok(!x.r.ok && /¿Cuál pagaste\?/.test(x.r.error) && x.bac === LAS2, '8 · «' + t + '»: pregunta y no marca la única que falta'); }
    for (const t of ['ya pagué', 'ya la pagué', 'ya pagué la tarjeta', 'ya pagué todo']) { x = paga(t, proPagada); ok(x.r.ok && x.bac === '', '8 · «' + t + '» con una sola pendiente: esa'); }
    x = paga('ya pagué en dólares', proPagada); ok(x.r.ok && x.bac === 'qtz', '8 · solo la moneda: los dólares de la única que falta');
    x = paga('ya pagué BAC y Promerica'); ok(x.r.ok && !x.bac && !x.pro, '8 · nombra las dos: las dos');
    for (const t of ['el mínimo de BAC', 'BAC, el pago mínimo', 'una parte de BAC', 'aboné a BAC', 'Q500 a BAC', 'BAC 111.00', 'BAC 9876 con 200 dólares']) { x = paga('ya pagué ' + t); ok(!x.r.ok && x.r.error === '¿Lo dejo como pagado o te sigo recordando el resto?' && x.bac === LAS2, '8 · «' + t + '»: no lo marca y pregunta'); }
    x = paga('ya pagué BAC Q3,210.45'); ok(x.r.ok && x.bac === 'usd', '8 · el monto de contado en quetzales: solo los quetzales');
    const conAviso = k => s => { s.avisos = { a1: { ts: 1, claves: k } }; };
    x = paga('Ya pagué Promerica', conAviso(['bac:9876']), 'a1', null); ok(x.r.ok && x.bac === LAS2 && !x.pro, '8 · responde el aviso de BAC pero nombra Promerica: marca Promerica');
    x = paga('Ya pagué Promerica', s => { conAviso(['bac:9876'])(s); proPagada(s); }, 'a1', null); ok(x.r.sigue === true && x.bac === LAS2, '8 · y si esa ya estaba pagada, el aviso de BAC sigue abierto');
    nuevo([BAC, PRO]); const h = turno(JUANP, { pagado: 'el mínimo de BAC' }); ok(!h.r.ok && /recordando el resto/.test(h.r.error) && /no marques nada/.test(h.r.nota) && h.c.privado === true, '8 · la herramienta le da a Alma la pregunta, y el turno queda privado'); }
  { /* desmarcar vuelve a avisar, en cada ventana y con otro id (el de ese día ya se cerró) */
    const FILAS = ['bac:9876|2027-01-05|qtz', 'bac:9876|2027-01-05|usd'];
    for (const [hoy, w] of [['2027-01-25', 'd3'], ['2027-01-27', 'd1'], ['2027-01-28', 'd0'], ['2027-01-30', 'vencio']]) {
      const antes = ahora; ahora = Date.parse(hoy + 'T16:00:00Z'); nuevo([BAC]); const s = estado(), c = s.tarjetas['bac:9876']; c.avisos = { llego: 1, llego_dias: 20, d3: 1 }; T.tarjMarcar_(c, w, hoy, 2);
      T.tarjAvisar_(JUANP, s, hoy, w); const id1 = puestos[puestos.length - 1].id; T.tarjGuardar_(s);
      T.tarjMarcarFilas_(JUANP, FILAS, true); const callado = T.tarjToca_(estado().tarjetas['bac:9876'], hoy) === '' && leidos().includes(id1);
      T.tarjMarcarFilas_(JUANP, FILAS, false); const e = estado(), toca = T.tarjToca_(e.tarjetas['bac:9876'], hoy); T.tarjAvisar_(JUANP, e, hoy, toca); const id2 = puestos[puestos.length - 1].id;
      ok(callado && toca === w && id2 !== id1 && !leidos().includes(id2), '8 · desmarcar con la ventana ' + w + ' ya avisada: vuelve a salir, con un aviso nuevo'); ahora = antes; }
    nuevo([BAC]); const s = estado(); s.tarjetas['bac:9876'].avisos = { llego: 1, llego_dias: 20, d3: 1, d1: 1 }; T.tarjGuardar_(s); T.tarjMarcarFilas_(JUANP, [FILAS[0]], true); T.tarjMarcarFilas_(JUANP, [FILAS[0]], false);
    ok(estado().tarjetas['bac:9876'].avisos.d1 === 1, '8 · si nunca estuvo pagada del todo, su aviso sigue abierto: no se repite'); }
  { const zona = ctx.chatZona_; ctx.chatZona_ = () => 'Europe/Madrid'; const antes = ahora; ahora = Date.parse('2027-01-29T04:30:00Z');   // 28 ene 10:30 p. m. en Guatemala, 29 ene en Madrid
    nuevo([BAC]); T.tarjMarcarFilas_(JUANP, ['bac:9876|2027-01-05|qtz'], true); const g = T.uiLeer_(turno(JUANP, { record: true }).c.ui).tabla.grupos.filter(x => x.seccion === 'BAC')[0];
    ok(g.filas[0].detalle === 'Pagado el 28 ene · a tiempo', '8 · «a tiempo» con la fecha de Guatemala aunque Juan esté en Madrid: ' + g.filas[0].detalle); ahora = antes; ctx.chatZona_ = zona; delete props.TARJETAS_RECORD; }
  { nuevo([BAC, PRO]); const ui = turno(JUANP).c.ui, libre = [], el = SAUi.pintar(ui, { doc, alDato: a => new Promise(r => libre.push([a, r])) }), b = cls(el, 'sa-ui-dato-btn'), err = () => cls(el, 'sa-ui-datos-nota')[0].textContent, pres = i => b[i].at['aria-pressed'];
    b[0].onclick(); b[1].onclick(); b[2].onclick(); b[2].onclick();
    ok(libre.length === 1 && pres(0) === 'true' && pres(1) === 'true' && pres(2) === 'false' && el.at['aria-busy'] === 'true', '8 · mientras guarda, los otros toques se pintan al instante y hacen cola');
    ok(SAUi.sigueIgual(ui, turno(JUANP).c.ui), '8 · a medio guardar, otra lectura del chat no la repinta');
    const da = async r => { libre.shift()[1](r); await esperar(); }, bien = f => ({ ok: true, estado: { [f]: { hecho: '10:42 a. m.', fija: false } } });
    await da(bien('promerica:4321|2027-01-02|qtz')); await da({ ok: false, error: 'timeout' });
    ok(pres(0) === 'true' && pres(1) === 'false' && /No se guardó/.test(err()) && /Promerica ···4321 US\$/.test(err()), '8 · si una falla, vuelve esa sola y dice cuál: «' + err() + '»');
    await da(bien('bac:9876|2027-01-05|qtz')); ok(pres(2) === 'false' && libre.length === 1 && libre[0][0].context.marcar === 0, '8 · en orden: marcar y luego desmarcar la misma'); await da({ ok: true, estado: { 'bac:9876|2027-01-05|qtz': { hecho: '', fija: false } } });
    ok(!el.at['aria-busy'] && !libre.length && /No se guardó/.test(err()), '8 · termina la cola y el error sigue a la vista'); }
  { nuevo([BAC, PRO]); const a = turno(JUANP).c.ui, b = plano(a); b.createSurface.dataModel.fijas = {}; ok(SAUi.sigueIgual(a, b), '8 · la misma tarjeta en otra copia no se repinta'); b.createSurface.dataModel.hechos = { f1: '10:42 a. m.' }; ok(!SAUi.sigueIgual(a, b), '8 · marcada en otro aparato, sí'); }
  { nuevo([BAC, PRO]); const antes = ahora, mm = T.opGuardar_(JUANP, 'alma', 'hub', 'Van.', [], null, '', turno(JUANP).c.ui); ahora += 86400000; let g = SAUi.leer(T.uiConSuperficie_([Object.assign({ de: 'alma' }, mm)])[0].ui).tabla.grupos;
    ok(g[0].detalle === 'Vence hoy' && g[0].urgente, '8 · «Vence mañana» de ayer hoy dice «Vence hoy»'); T.tarjMarcarFilas_(JUANP, ['promerica:4321|2027-01-02|qtz', 'promerica:4321|2027-01-02|usd'], true); ahora += 3 * 86400000; g = SAUi.leer(T.uiConSuperficie_([Object.assign({ de: 'alma' }, mm)])[0].ui).tabla.grupos;
    ok(g[0].detalle === 'Venció el 25 ene' && g[1].detalle === 'Vence hoy' && g[1].urgente, '8 · y al pagar esa, resalta la siguiente'); ahora = antes; }
  { for (const err of [{ lista: ['Promerica: no encontré los montos'], espera: [] }, { lista: [], espera: ['Promerica'] }]) { nuevo([BAC]); const s = estado(); s.errores = err; T.tarjGuardar_(s); const x = turno(JUANP), t = T.uiLeer_(x.c.ui).tabla;
      ok(t.nota === 'Promerica: aún no pude leer su estado de cuenta' && !/Todo pagado|Pagué todo/.test(JSON.stringify(t)) && /aún no pude leer/.test(T.datosTexto_(x.c.ui)) && x.r.por_leer.length === err.espera.length, '8 · un banco sin leer se dice y nunca queda «Todo pagado» (' + (err.espera.length ? 'en espera' : 'con error') + ')'); } }
  { const pone = ctx.PropertiesService.getScriptProperties; delete props.TARJETAS_RECORD; nuevo([BAC]); delete props.TARJETAS_RECORD; const otro = Object.assign(plano(BAC), { corte: '2027-02-05', limite: '2027-02-28', correo: 'm3' });
    ctx.PropertiesService.getScriptProperties = () => { const p = pone(); return Object.assign({}, p, { setProperty: (k, v) => { if (k === 'TARJETAS_RECORD') throw new Error('lleno'); p.setProperty(k, v); } }); };
    const m1 = T.tarjMezclar_(estado(), [otro], { m3: { ts: 1, clave: 'bac:9876' } }, '2027-02-08'); T.tarjGuardar_(m1); const e = estado();
    ok(e.tarjetas['bac:9876'].corte === '2027-01-05' && !e.vistos.m3 && e.errores.lista.some(x => /^récord/.test(x)), '8 · si el récord no se guarda: queda el estado de cuenta anterior, se vuelve a leer el nuevo y se anota');
    ctx.PropertiesService.getScriptProperties = pone; const m2 = T.tarjMezclar_(estado(), [otro], {}, '2027-02-08'); ok(m2.tarjetas['bac:9876'].corte === '2027-02-05' && JSON.parse(props.TARJETAS_RECORD)['bac:9876|2027-01-05'], '8 · cuando sí se guarda, entra el nuevo y el anterior queda en el récord'); delete props.TARJETAS_RECORD; }
  { nuevo([BAC, PRO]); delete props.TARJETAS_RECORD; const pide = [], todo = SAUi.pintar(turno(JUANP).c.ui, { doc, alPedir: t => pide.push(t), alDato: a => Promise.resolve(plano(T.uiAccion_(ses, { accion: plano(a) }))) }), mas = cls(todo, 'sa-ui-datos-mas')[0];
    const antes = mas.hidden; cls(todo, 'sa-ui-datos-todo')[0].onclick(); await esperar(); mas.onclick(); ok(antes && !mas.hidden && pide.join() === 'Muéstrame el récord de mis tarjetas', '8 · con todo pagado aparece «Ver récord», que lo pide en el chat'); }
  { nuevo([BAC, PRO]); const rec = props.TARJETAS_RECORD, tar = props.TARJETAS_PAGO; const malos = ['__proto__||qtz', 'constructor||usd', '__proto__|x|qtz', 'constructor|2027-01-05|usd', 'bac:9876||qtz', 'bac:9876|2027-01-05|eur', 'bac:9876|2027-01-05|qtz|x', ''];
    ok(malos.every(id => !T.tarjMarcarFilas_(JUANP, [id], true).ok && !T.tarjMarcarFilas_(JUANP, ['bac:9876|2027-01-05|qtz', id], true).ok && T.tarjEstadoFilas_([id])[id].hecho === '' && T.tarjEstadoFilas_([id])[id].fija) && props.TARJETAS_RECORD === rec && props.TARJETAS_PAGO === tar && ({}).pagadas === undefined, '8 · ids raros (__proto__, constructor, sin periodo): no marcan ni escriben nada'); }
  { const f = [{ texto: 'Van.', ui: turno(JUANP).c.ui }, { texto: 'Listo', acciones: [{ tipo: 'tarjetas' }] }, { texto: 'Vence la tarjeta BAC 9876' }, { texto: 'Llegan 3 mañana', acciones: [{ tipo: 'nota' }] }, { texto: 'La limpieza cuesta Q 150' }];
    ok(T.historialSinPrivado_(f).map(x => x.texto).join('|') === 'Llegan 3 mañana|La limpieza cuesta Q 150' && /historialSinPrivado_\(opFilas_\(jefe\.email, 30\)\)/.test(sacar(leer('voz.js'), 'vozFamilia_')) && !/opFilas_\(/.test(leer('paraalma.js')), '8 · la familia recibe el historial sin sus tarjetas y el issue público va sin historial'); }

  /* ── 9. Enganches ── */
  const AG = leer('agente.js'), pag = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
  ok(/case 'mis_tarjetas': return tarjHerramienta_\(adm, inp, ctx\)/.test(AG) && /ui: ctx\.ui \|\| null, privado: !!ctx\.privado \};/.test(AG) && /ui: ctx\.ui \|\| null, privado: !!ctx\.privado, app:/.test(AG), '9 · la herramienta existe, el turno devuelve su ui y no se pierde si sigue en segundo plano');
  const guardan = [['Código.js', /'alma', canal, resp, hechas, turno\.clas, '', uiT\)/], ['vozcierre.js', /r\.hechas, null, '', r\.ui \|\| null\)[\s\S]*tv\.celda : '', r\.ui \|\| null\)/], ['retomar.js', /'', r\.ui \|\| null\)/], ['voz.js', /turno\.clas, '', r\.ui \|\| null\)/]];
  ok(guardan.every(([f, re]) => re.test(leer(f))), '9 · chat, llamada, segundo plano y WhatsApp guardan el mensaje con su tarjeta');
  ok(/alDato:/.test(pag('js/sa-chat.js')) && /m\.datosRef/.test(pag('index.html')) && /it\.datosRef = /.test(pag('index.html')) && /lu\.tabla \? lu\.texto/.test(pag('alma/conversaciones.html')), '9 · la pintan la app (sa-chat.js), el Hub y Conversaciones');

  /* ── 10. El límite y la franja de uso (tarjetalimite.js) ── */
  { const c = (q, d) => ({ clave: 'x:1', corte: '2027-01-05', qtz: { contado: q }, usd: { contado: d } }), uso = (q, d, lq, ld) => { const u = T.tarjUso_(c(q, d), { qtz: lq, usd: ld }); return u && u.pct + ' ' + u.nivel; };
    ok([uso(3000, 0, 10000, 0), uso(3100, 0, 10000, 0), uso(7000, 0, 10000, 0), uso(7100, 0, 10000, 0)].join() === '30 bien,31 medio,70 medio,71 alto', '10 · hasta 30 % es buen uso, hasta 70 % en ámbar y más en rojo');
    ok(uso(2000, 200, 8000, 1000) === '45 medio' && uso(2000, 200, 99000, 1000) === '20 bien', '10 · un límite en dos monedas (al cambio) suma lo usado; dos límites distintos: manda la más usada');
    ok(uso(0, 0, 10000, 0) === '0 bien' && uso(-50, 0, 10000, 0) === '0 bien' && uso(15000, 0, 10000, 0) === '150 alto' && T.tarjUso_(c(1, 1), null) === null && T.tarjUso_(c(1, 1), { qtz: 0, usd: 0 }) === null, '10 · nada que pagar 0 %, pasada del límite se dice, y sin límite no hay franja');
    const s1 = T.tarjUso_(c(3000, 50), { qtz: 10000, usd: 0 }); ok(s1.texto === 'Uso en Q 30 % al corte' && s1.detalle === 'Límite Q 10,000 · buen uso: hasta Q 3,000', '10 · si falta el límite de una moneda en la que se debe, dice de cuál es el uso: ' + s1.texto + ' · ' + s1.detalle);
    const s2 = T.tarjUso_(c(2000, 900), { qtz: 99000, usd: 1000 }), s3 = T.tarjUso_(c(90000, 10), { qtz: 99000, usd: 1000 }); ok(s2.texto === 'Uso en US$ 90 % al corte' && s2.detalle === 'Muy usada: lo ideal es hasta US$ 300 · límite US$ 1,000' && s3.texto === 'Uso en Q 91 % al corte' && /límite Q 99,000/.test(s3.detalle), '10 · con dos límites distintos, el texto, el límite y el buen uso van en la moneda más usada: ' + s2.texto + ' · ' + s2.detalle);
    ok(['50,000', 'Q 50,000', '50.000', '50000', 50000, 'GTQ 50 000'].every(v => T.tarjLimiteNum_(v) === 50000) && T.tarjLimiteNum_('') === undefined && T.tarjLimiteNum_('0') === 0 && ['-5', 'mil', '50', '1,2,3', '99999999999', '5e6', 'NaN'].every(v => T.tarjLimiteNum_(v) === null), '10 · el monto escrito se entiende como venga; lo que no es un límite, no'); }
  { nuevo([BAC, PRO]); delete props.TARJETAS_LIMITES; delete props.TARJETAS_RECORD; const ui = turno(JUANP).c.ui, mandadas = [], el = SAUi.pintar(ui, { doc, alDato: a => { mandadas.push(a); return Promise.resolve(plano(T.uiAccion_(ses, { accion: plano(a), canal: 'app' }))); } });
    const abre = cls(el, 'sa-ui-pide-abre')[0], caja = cls(el, 'sa-ui-pide')[0], campos = caja.todos(x => x.tag === 'input'), b = cls(caja, 'sa-ui-btn')[0], nota = cls(caja, 'sa-ui-pide-nota')[0];
    ok(caja.hidden && campos.length === 2 && cls(el, 'sa-ui-pide-abre').length === 1, '10 · el campo sale cerrado, solo en la tarjeta sin límite'); abre.onclick(); ok(!caja.hidden && abre.at['aria-expanded'] === 'true', '10 · se abre ahí mismo');
    b.onclick(); ok(!mandadas.length && /al menos uno/.test(nota.textContent), '10 · vacío no manda nada');
    campos[0].value = 'poco'; b.onclick(); await esperar(); ok(/solo el monto/.test(nota.textContent) && !b.disabled && !props.TARJETAS_LIMITES, '10 · mal escrito: lo dice y no guarda');
    campos[0].value = '16,000'; campos[1].value = '2,000'; candado = false; b.onclick(); await esperar(); candado = true; ok(/otra vez en un momento/.test(nota.textContent) && campos[0].value === '16,000', '10 · si no se pudo guardar, lo escrito se queda');
    campos[0].onkeydown({ key: 'Enter', preventDefault() {} }); await esperar();
    ok(JSON.parse(props.TARJETAS_LIMITES)['bac:9876'].q === 16000 && !ctx._agente && cls(el, 'sa-ui-pide').length === 1 && cls(el, 'sa-ui-pide')[0].hidden && cls(el, 'sa-ui-pide-abre')[0].textContent === 'Cambiar límite' && cls(el, 'sa-ui-uso-fila')[0].textContent === 'Uso 82 % al corte', '10 · con Enter se guarda en el Hub, sin el modelo, y sale la franja: ' + cls(el, 'sa-ui-uso-fila')[0].textContent);
    const limpia = plano(ui); delete limpia._ocupada; delete limpia._fin; delete limpia._borrador; ok(T.uiValidar_(limpia) === '' && JSON.stringify(plano(T.uiLeer_(limpia).tabla)) === JSON.stringify(plano(SAUi.leer(ui).tabla)) && SAUi.leer(ui).tabla.grupos[1].uso.nivel === 'alto', '10 · al repintar sigue la franja, y el Hub y el cliente la leen igual');
    const u2 = T.uiLeer_(turno(JUANP).c.ui).tabla.grupos[1]; ok(u2.uso.pct === 82 && u2.pide.texto === 'Cambiar límite' && /\nUso 82 % al corte · Muy usada/.test(T.datosTexto_(turno(JUANP).c.ui)), '10 · la próxima vez sale sola, también en WhatsApp');
    const feb = Object.assign(plano(BAC), { corte: '2027-02-05', limite: '2027-02-28', correo: 'm3', qtz: { contado: 1600, minimo: 1 }, usd: { contado: 0, minimo: 0 } }); T.tarjGuardar_(T.tarjMezclar_(estado(), [feb], {}, '2027-02-06'));
    const u3 = T.uiLeer_(turno(JUANP).c.ui).tabla.grupos.filter(g => g.seccion === 'BAC')[0].uso; ok(u3.pct === 10 && u3.meses.join() === 'sin', '10 · el mes siguiente el límite sigue y el mes pasado cuenta como «sin marcar»');
    ok(!T.uiAccion_({ email: 'otra@x' }, { accion: Object.assign({}, mandadas[1], { context: Object.assign({}, mandadas[1].context, { q: '5000' }) }) }).ok && JSON.parse(props.TARJETAS_LIMITES)['bac:9876'].q === 16000 && !T.uiAccion_(ses, { accion: Object.assign({}, mandadas[1], { context: { fuente: 'tarjetas', grupo: '__proto__', q: '5000' } }) }).ok && Object.keys(JSON.parse(props.TARJETAS_LIMITES)).join() === 'bac:9876', '10 · solo el dueño, y solo en una tarjeta que existe'); }
  /* cambiar, borrar, a medio escribir y ya pagada */
  { nuevo([BAC]); props.TARJETAS_LIMITES = JSON.stringify({ 'bac:9876': { q: 16000, d: 2000, ts: 1 } }); const ui = turno(JUANP).c.ui, hub = a => Promise.resolve(plano(T.uiAccion_(ses, { accion: plano(a) }))), pinta10 = u => { const el = SAUi.pintar(u, { doc, alDato: hub }), caja = cls(el, 'sa-ui-pide')[0]; return { el, abre: cls(el, 'sa-ui-pide-abre')[0], caja, i: caja.todos(x => x.tag === 'input'), b: cls(caja, 'sa-ui-btn')[0], uso: () => cls(el, 'sa-ui-uso')[0], L: () => T.tarjLimitesLeer_()['bac:9876'] }; };
    let v = pinta10(ui); v.abre.onclick(); v.i[0].value = '32,000'; v.i[0].oninput();
    const otra = plano(ui); otra.createSurface.components.filter(x => x.component === 'GrupoDatos')[0].detalle = 'Otra cosa'; delete otra._borrador;
    ok(SAUi.sigueIgual(ui, otra), '10 · con algo a medio escribir, otra lectura no cambia la tarjeta');
    v = pinta10(ui); ok(!v.caja.hidden && v.i[0].value === '32,000', '10 · si el chat se repinta, el campo sigue abierto con lo escrito');
    v.abre.onclick(); ok(v.caja.hidden && !SAUi.sigueIgual(ui, otra), '10 · al cerrarlo, vuelve a tomar lo que diga el Hub'); v.abre.onclick(); v.i[0].onfocus(); v.i[0].value = ''; ok(SAUi.sigueIgual(ui, otra), '10 · con el foco puesto tampoco se cambia'); v.i[0].onblur(); ok(!SAUi.sigueIgual(ui, otra), '10 · sin foco ni texto, sí');
    v.i[1].value = '0'; v.b.onclick(); await esperar(); ok(v.L().q === 16000 && v.L().d === 0 && !Object.keys(ui._borrador).length, '10 · un 0 borra el límite de esa moneda y deja el otro');
    v = pinta10(ui); v.abre.onclick(); v.i[0].value = '32,000'; v.b.onclick(); await esperar(); ok(v.L().q === 32000 && /^Uso en Q 10 % al corte/.test(v.uso().textContent), '10 · «Cambiar límite» corrige lo escrito');
    cls(v.el, 'sa-ui-datos-todo')[0].onclick(); await esperar(); ok(/sa-ui-uso--hecho/.test(v.uso().className) && /Pago anotado: este era el uso al corte/.test(v.uso().textContent), '10 · con todo pagado, la franja dice que era lo del corte'); cls(v.el, 'sa-ui-dato-btn')[0].onclick(); await esperar(); ok(!/--hecho/.test(v.uso().className) && /buen uso/.test(v.uso().textContent), '10 · y al desmarcar, vuelve');
    v = pinta10(ui); v.abre.onclick(); v.i[0].value = '0'; v.b.onclick(); await esperar(); ok(!v.L() && !v.uso() && cls(v.el, 'sa-ui-pide-abre')[0].textContent === 'Escribe su límite y ves cuánto usas', '10 · sin ninguno, la franja se va y se puede volver a escribir'); }
  { const di = x => { nuevo([BAC, PRO]); delete props.TARJETAS_LIMITES; return turno(JUANP, x); };
    let x = di({ pagado: 'BAC', limite: { tarjeta: '1234', quetzales: 40000 } }); ok(x.r.ok && /BAC/.test(x.r.hecho) && /De cuál tarjeta/.test(x.r.limite_sin_guardar) && /El pago sí quedó/.test(x.r.nota) && x.c.hechas.length === 1 && !T.tarjFaltan_(estado().tarjetas['bac:9876']).length, '10 · si el límite falla después de anotar un pago, se dicen las dos cosas');
    ok([['BAC 1234', 0], ['1234', 0], ['BAC 4321', 0], ['BAC Visa', 1], ['BAC 9876', 1], ['la 4321', 1]].every(([t, si]) => di({ limite: { tarjeta: t, quetzales: 40000 } }).r.ok === !!si), '10 · unos dígitos que no son de esa tarjeta: pregunta; «BAC Visa» sí se entiende');
    di({}); const lim = l => { turno(JUANP, { limite: Object.assign({ tarjeta: 'BAC' }, l) }); const v = T.tarjLimitesLeer_()['bac:9876']; return v ? v.q + '/' + v.d : ''; };
    ok(lim({ quetzales: 30000, dolares: 2000 }) === '30000/2000' && lim({ quetzales: 40000, dolares: 0 }) === '40000/2000' && lim({ dolares: 0 }) === '40000/0', '10 · con un monto en una moneda, el 0 de la otra no la borra; un 0 solo, sí');
    ctx.AGENTE_CANAL_ = 'whatsapp'; const wa = JSON.stringify(di({}).r.tarjetas); ctx.AGENTE_CANAL_ = 'hub'; const ch = JSON.stringify(di({}).r.tarjetas); ok(/puede decírtelo\./.test(wa) && !/en la tarjeta/.test(wa) && /puede decírtelo o escribirlo en la tarjeta/.test(ch), '10 · fuera del chat no manda a escribirlo en la tarjeta');
    ok(T.historialSinPrivado_([{ texto: 'El límite de la tarjeta es 40k' }, { texto: 'el limite de BAC es cuarenta mil' }, { texto: 'Promérica me subió el límite' }, { texto: 'La hora límite es a las 11' }]).map(x => x.texto).join() === 'La hora límite es a las 11', '10 · el límite de una tarjeta nunca llega a la familia ni a un issue, tampoco en palabras'); }
  { const rec = { 'x:1|2026-09-05': { l: '2026-09-28', q: [5, 1, Date.parse('2026-09-28T23:00:00-06:00')], d: [0, 0, 0] }, 'x:1|2026-10-05': { l: '2026-10-28', q: [5, 1, Date.parse('2026-10-29T08:00:00-06:00')], d: [0, 0, 0] }, 'x:1|2026-11-05': { l: '2026-11-28', q: [5, 1, 1], d: [5, 1, 0] }, 'x:1|2026-08-05': { l: '2026-08-28', q: [5, 1, 1] }, 'x:12|2026-12-05': { l: '2026-12-28', q: [5, 1, 1] } };
    ok(T.tarjMeses_({ clave: 'x:1', corte: '2027-01-05' }, rec).join() === 'bien,tarde,sin', '10 · los 3 meses anteriores: a tiempo con la hora de Guatemala, tarde y sin marcar'); }
  { nuevo([BAC, Object.assign({}, PRO, { credito: { qtz: 99000, usd: 9000 }, recibido: ahora - 5000 })]); delete props.TARJETAS_LIMITES; const di = l => turno(JUANP, { limite: l });
    let x = di({ tarjeta: 'BAC', quetzales: 40000 }); ok(x.r.ok && !/40,?000/.test(x.r.respuesta || x.c.hechas[0].resumen) && x.c.hechas[0].tipo === 'tarjetas' && T.tarjLimitesLeer_()['bac:9876'].q === 40000 && /Uso en Q 8 %/.test(JSON.stringify(x.r.tarjetas)), '10 · dicho a Alma también queda, sin montos en lo hecho');
    di({ tarjeta: '9876', dolares: 5000 }); ok(T.tarjLimitesLeer_()['bac:9876'].q === 40000 && T.tarjLimitesLeer_()['bac:9876'].d === 5000, '10 · el de dólares no borra el de quetzales');
    ok(!di({ tarjeta: 'otro banco', quetzales: 40000 }).r.ok && /De cuál tarjeta/.test(di({ tarjeta: '', quetzales: 40000 }).r.error), '10 · si no se sabe cuál tarjeta es, pregunta');
    di({ tarjeta: 'Promerica', quetzales: 50000 }); const p1 = estado().tarjetas['promerica:4321'], L = T.tarjLimitesLeer_(); ok(T.tarjLimiteDe_(p1, L).qtz === 50000 && T.tarjLimiteDe_(Object.assign({}, p1, { recibido: ahora + 5000 }), L).qtz === 99000, '10 · lo escrito manda hasta que llegue un estado de cuenta más nuevo con su límite'); }
  { const ui = turno(JUANP).c.ui, mal = (f, m) => { const s = plano(ui), g = s.createSurface.components.filter(x => x.component === 'GrupoDatos')[0]; f(g); ok(T.uiValidar_(s) !== '', '10 · rechaza: ' + m); };
    mal(g => { g.uso.pct = '50'; }, 'un uso que no es número'); mal(g => { g.uso.nivel = 'x'; }, 'un nivel que no existe'); mal(g => { g.uso.meses = ['bien', 'bien', 'bien', 'bien']; }, 'cuatro meses'); mal(g => { g.pide = { texto: 'x', boton: 'y', fuente: 'a', grupo: 'b', campos: [{ id: 'fuente', etiqueta: 'z' }] }; }, 'un campo que pisa la fuente'); }

  if (fallo) { console.log('::error::Tus tarjetas: hay fallos'); process.exit(1); }
  console.log('OK tus tarjetas');
})().catch(e => { console.log('::error::' + (e.stack || e)); process.exit(1); });

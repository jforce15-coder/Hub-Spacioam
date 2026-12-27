/* La IA se cae a media tarea y Alma sigue donde quedó (Decisión 183; ia.js, retomar.js, agente.js), con el código de verdad y dobles
   de internet, caché, propiedades y disparadores:
   1. se cae después de una acción y vuelve: la acción corre UNA vez y termina; quitando el paso de la cola, esta prueba cae;
   2. dos caídas seguidas; 3. vuelve por Google Cloud, con y sin razonamiento guardado;
   4. el estado venció o el candado está ocupado; 5. los frenos de envío y Voice ID, iguales que en el turno que se cayó;
   6. cuándo NO se retoma: apagado, vuelve en más de 5 h, herramientas limitadas, una herramienta sin resultado, cola llena;
   7. el mismo pedido otra vez no se trabaja dos veces;
   8. lo que la persona dice mientras espera frena lo que se iba a mandar, y un dato sumado nunca se suelta;
   9. un envío que dio error se pregunta antes de repetirlo;
   10. si Google corta la ejecución al retomar, se avisa una vez y no se repite;
   11. una caída parcial (solo el modelo del turno) no se da por vuelta, y otra caída no manda otro aviso;
   12. lo vencido avisa aunque la IA siga caída, y deja de contar como en curso.
   node .github/retoma-donde-quedo.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const sacar = (src, n) => { const i = src.indexOf('function ' + n + '('); if (i < 0) throw new Error('falta ' + n); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && !--d) break; } return src.slice(i, j + 1); };
const { armar } = require('./prompts-armados.js'), H = 3600000, MIN = 60000, JUAN = { email: 'juan@x', nombre: 'Juan', principal: true, tels: [] };
const uso = (n, input, extra) => ({ stop_reason: 'tool_use', content: (extra || []).concat([{ type: 'tool_use', id: 't_' + n + Math.random(), name: n, input: input || {} }]) });
const fin = t => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: t }] });
const LIM = (v, h) => ({ error: { type: 'invalid_request_error', message: 'You have reached your specified API usage limits.' + (v ? ' You will regain access on ' + v + ' at ' + (h || '00:00') + ' UTC.' : '') } });

/* guion: lo que contesta la IA vuelta por vuelta; 'cae' = no contesta nadie hasta c.vuelve(). o.google: contesta solo Google. */
function mundo(guion, o) {
  o = o || {};
  const c = armar(DIR)._ctx, R = s => vm.runInContext(s, c), props = Object.assign({ ANTHROPIC_KEY: 'k' }, o.props), cache = {}, disp = [], corridas = [], pedidos = [], salidas = [], chat = [], prog = [], filas = [];
  let ahora = Date.parse('2026-12-23T15:00:00Z'), caida = false, caidos = [], ocupado = false, sinDisp = false;
  const cola = guion.slice();
  c.Date = class extends Date { constructor(...a) { if (a.length) super(...a); else super(ahora); } static now() { return ahora; } };
  c.PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; }, getKeys: () => Object.keys(props) }) };
  const vivo = k => cache[k] && cache[k].hasta > ahora ? cache[k].v : null;
  const kc = { get: vivo, put: (k, v, s) => { cache[k] = { v: String(v), hasta: ahora + (s || 600) * 1000 }; }, remove: k => { delete cache[k]; }, putAll: (m, s) => Object.keys(m).forEach(k => kc.put(k, m[k], s)), getAll: ks => { const r = {}; ks.forEach(k => { if (vivo(k) != null) r[k] = vivo(k); }); return r; }, removeAll: ks => ks.forEach(k => delete cache[k]) };
  c.CacheService = { getScriptCache: () => kc };
  c.ScriptApp = { getProjectTriggers: () => disp.map(h => ({ getHandlerFunction: () => h })), deleteTrigger: t => { const i = disp.indexOf(t.getHandlerFunction()); if (i >= 0) disp.splice(i, 1); },
    newTrigger: h => ({ timeBased: () => ({ after: () => ({ create: () => { if (sinDisp && h === 'vozSeguirPronto') throw new Error('demasiados disparadores'); disp.push(h); } }) }) }) };
  vm.runInContext(sacar(leer('agente.js'), 'opAgenteBucle_'), c);
  if (o.muta) o.muta(c);
  Object.assign(c, {
    candadoTomar_: (ms, op) => { if (ocupado && op && op.usuario) { if (op.lanzar) throw new Error('Candado ocupado'); return null; } return () => {}; },
    Utilities: Object.assign({}, c.Utilities, { formatDate: (d, z, f) => new Date(d.getTime() - 6 * H).toISOString().slice(0, 16).replace('T', ' ') }),
    adminsOp_: () => [JUAN], agPrincipal_: () => JUAN, avisoPonerPuesto_: () => ({ puesto: true }), registrarUso_() {}, opFilas_: () => { if (o.sinChat) { if (o.sinChat === 'una') o.sinChat = 0; throw new Error('hoja'); } return filas; }, temaActualId_: () => 'tm1',
    orbitaEmpieza_: (e, p, f, paso, id) => { c.anillo = id; }, orbitaLeer_: () => [], corteReservaGuardar_() {}, complLeer_: () => [], epiSnap_: () => ({}), pendEncolar_() {}, cupoCanal_() {},
    envioJuzgar_: t => c.envioTurnoConfirma_(t), vozIdUltimaOtra_: () => o.otraVoz || null,
    opGuardar_: (a, de, canal, texto) => chat.push({ canal, texto }), spSalida_: (a, x) => salidas.push(x),
    opAgente_: (a, t) => { prog.push(t); return c.opAgenteBucle_(a, 'S', [{ role: 'user', content: [{ type: 'text', text: t }] }], TOOLS, { hechas: [] }, 0, false); },
    cerConfig_: () => (o.google ? { proyecto: 'p', email: 'x', llave: 'y' } : null), cerToken_: () => 'tok',
    agEjecutar_: (a, n, i, ctx) => {
      const freno = c.envioNotaFreno_(n, i); if (freno) { corridas.push('frenada:' + n); return freno; }
      if ((o.noOk || []).includes(n) && !corridas.includes(n)) { corridas.push(n); return { ok: false, nota: 'no contestó' }; }
      if ((o.falla || []).includes(n) && !corridas.includes(n)) { corridas.push(n); return { ok: false, error: 'tiempo agotado' }; }
      if (n === 'enviar_a_huesped') { const por = c.envioFreno_(a); corridas.push((por ? 'borrador:' : 'sale:') + n); if (por) return { ok: false, borrador: true, error: por }; }
      else corridas.push(n);
      if (!c.herrSoloLee_(n, i) && n !== 'grow_agendar_visita') ctx.hechas.push({ tipo: n, resumen: 'hice ' + n }); c.voz_ = c.VOZID_FONDO_VOZ_; c.iaColaActua_(n, i); return { ok: true, dato: n };
    },
    uf_: (url, op) => {
      const g = /aiplatform/.test(url), cuerpo = JSON.parse(op.payload), resp = (k, j) => ({ getResponseCode: () => k, getContentText: () => JSON.stringify(j) });
      if (caidos.includes(cuerpo.model)) return resp(529, {});
      if (cuerpo.messages[0].content === 'Responde: ok') return caida || (o.google && !g) ? resp(529, {}) : resp(200, fin('ok'));
      if (caida) return resp(o.error ? 400 : 529, o.error || {});
      if (cola[0] === 'cae') { cola.shift(); caida = true; return resp(o.error ? 400 : 529, o.error || {}); }
      if (c.soloGoogle && !g) return resp(529, {});
      pedidos.push({ g, cuerpo });
      if (o.alPensar && pedidos.length === o.alPensar[0]) w.dice(o.alPensar[1]);   // le escribe mientras la IA piensa
      if (g && /"(redacted_)?thinking"/.test(JSON.stringify(cuerpo.messages))) return resp(400, { error: { message: 'Invalid `signature` in `thinking` block' } });
      return resp(200, cola.shift() || fin('listo'));
    }
  });
  const TOOLS = R('agHerramientas_()').filter(t => ['crear_tarea', 'enviar_a_huesped', 'buscar_reservas', 'mensaje_personal', 'crear_evento', 'guardar_nota', 'grow_agendar_visita'].includes(t.name));
  const w = { c, props, cache, disp, corridas, pedidos, salidas, chat, prog, TOOLS,
    mover: ms => { ahora += ms; }, vuelve: () => { caida = false; caidos = []; }, cae: (...m) => { caidos = m; }, ocupar: x => { ocupado = x; }, sinDisparador: () => { sinDisp = true; },
    cola: () => JSON.parse(props.IA_COLA || '[]'),
    dice: texto => { ahora += 1000; filas.push({ de: 'yo', texto, ts: new Date(ahora).toISOString() }); ahora += 1000; },
    turno: (texto, t) => { t = t || {}; w.dice(texto); Object.assign(c, { AGENTE_CANAL_: t.canal || 'hub', AGENTE_TEXTO_: texto, AGENTE_PEDIDO_: '', AGENTE_APP_: !!t.app, ENVIO_TURNO_: t.canal === 'llamada' ? '' : texto, AGENTE_PERMITIDAS_: t.permitidas || null });
      if (t.canal === 'llamada') c.envioPalabrasTurno_ = () => t.juan || '';
      const r = c.opAgenteBucle_(JUAN, 'SISTEMA', t.msgs || [{ role: 'user', content: [{ type: 'text', text: texto }] }], TOOLS, { hechas: [] }, 0, false);
      Object.assign(c, { AGENTE_CANAL_: '', AGENTE_TEXTO_: '', ENVIO_TURNO_: '', AGENTE_APP_: false, AGENTE_PERMITIDAS_: null }); return r; },
    /* Corre los disparadores pendientes, como Google: cada uno, una ejecución. */
    corre: () => { for (let i = 0; i < 6 && disp.length; i++) { const h = disp.shift(); ahora += MIN; c.IA_ULTIMO_ = null; c.iaColaRetomar && R(h + '()'); if (h === 'iaColaRetomar' && !w.cola().length && !disp.includes('vozSeguirPronto')) break; } } };
  return w;
}
const veces = (w, n) => w.corridas.filter(x => x === n).length;
const P = 'crea una tarea para revisar el aire del 1104 y luego busca las reservas de mañana';

/* 1 */
const caso1 = muta => { const w = mundo([uso('crear_tarea'), 'cae', uso('buscar_reservas'), fin('Creé la tarea y mañana llegan 2.')], { muta }); w.r = w.turno(P); w.antes = w.cola(); w.vuelve(); w.mover(20 * MIN); w.corre(); return w; };
{
  const w = caso1(), r = w.r;
  ok(r.sin_cerebro === 'cola' && r.respuesta === 'Me quedé a medias. Ya hice: hice crear_tarea. Lo que falta lo sigo en cuanto vuelva; no lo pidas otra vez.', '1 · se cae tras una acción: dice qué hizo y que lo sigue');
  ok(w.antes.length === 1 && /^sg/.test(w.antes[0].sg) && w.antes[0].pedido === P, '1 · queda en la cola con el turno guardado (sg)');
  ok(veces(w, 'crear_tarea') === 1 && veces(w, 'buscar_reservas') === 1 && !w.prog.length, '1 · al volver, la acción corre UNA vez, sigue lo que faltaba y no empieza de cero');
  ok(w.salidas.length === 1 && /mañana llegan 2/.test(w.salidas[0].r.respuesta) && !w.cola().length && !w.props.IA_COLA_CURSO && w.chat[0].canal === 'hub', '1 · termina: una sola salida, en su chat, y no queda nada en la cola');
  const s = w.pedidos[1].cuerpo, sis = JSON.stringify(s.system), m = JSON.stringify(s.messages);
  ok(/dejaste a medias/.test(sis) && !/llamada ya terminó/.test(sis + m) && /YA se hizo: no lo repitas/.test(m) && /ahora es el 23 de diciembre a las 09:/.test(m), '1 · al modelo se le dice que se cayó y qué hora es, nunca «la llamada ya terminó»');
  ok(!Object.keys(w.cache).some(k => /^sg/.test(k)) && w.c.VOZID_FONDO_VOZ_ === false && !w.c.ENVIO_FONDO_, '1 · el estado se saca antes de seguir y no queda ninguna guardia prendida');
  w.disp.push('vozSeguirPronto', 'iaColaRetomar'); w.corre(); ok(veces(w, 'crear_tarea') === 1 && w.salidas.length === 1, '1 · un disparador de más no repite nada');
  let cayo = false; try { const x = caso1(c => { const src = sacar(leer('ia.js'), 'iaColaRetomar'), sin = src.replace('if (it.sg) {', 'if (false) {'); if (sin === src) throw new Error('no encontré el paso'); vm.runInContext(sin, c); }); cayo = !!x.prog.length; } catch (e) { cayo = !/no encontré/.test(e.message); }
  ok(cayo, '1 · sin el paso de la cola (iaColaRetomar con sg), el pedido empezaría de cero: esta prueba lo ve');
  const n = mundo([uso('grow_agendar_visita'), 'cae', fin('ya')]); const rn = n.turno('agenda la visita de Grow del jueves a las diez'); n.vuelve(); n.corre();
  ok(rn.respuesta === 'Me quedé a medias. Lo que falta lo sigo en cuanto vuelva; no lo pidas otra vez.' && veces(n, 'grow_agendar_visita') === 1 && n.salidas.length === 1, '1 · una herramienta que actuó sin anotarlo tampoco se repite');
}
/* 2 */
{
  const w = mundo([uso('crear_tarea'), 'cae', uso('guardar_nota'), 'cae', fin('Todo listo.')]);
  w.turno(P); w.vuelve(); w.corre();
  ok(!w.salidas.length && !w.chat.length && w.cola().length === 1, '2 · se cae otra vez: vuelve a la cola sin otro aviso');
  w.vuelve(); w.mover(16 * MIN); w.corre();
  const u = w.pedidos[w.pedidos.length - 1].cuerpo;
  ok(veces(w, 'crear_tarea') === 1 && veces(w, 'guardar_nota') === 1 && /Todo listo/.test((w.salidas[0] || { r: {} }).r.respuesta) && !w.cola().length, '2 · dos caídas: cada acción una vez y termina');
  ok((JSON.stringify(u.system).match(/CAMBIO DE CANAL/g) || []).length === 1 && (w.salidas[0] || {}).tema === 'tm1', '2 · el aviso al modelo va una vez y conserva su tema');
  const v = mundo([uso('crear_tarea'), 'cae', uso('guardar_nota'), 'cae']); v.turno(P); v.mover(5.5 * H); v.vuelve(); v.corre();
  ok(v.salidas.length === 1 && v.salidas[0].r.sin_cerebro === 'hecho' && !v.cola().length, '2 · las 5 h cuentan desde la primera caída: no espera para siempre');
}
/* 3 */
for (const piensa of [false, true]) {
  const w = mundo([uso('crear_tarea', {}, piensa ? [{ type: 'thinking', thinking: 'x', signature: 's' }] : []), 'cae', fin('Listo por Google.')], { google: true });
  w.turno(P); w.vuelve(); w.c.soloGoogle = true; w.corre();
  const u = w.pedidos[w.pedidos.length - 1];
  ok(u.g && !/"thinking"/.test(JSON.stringify(u.cuerpo.messages)) && /tool_result/.test(JSON.stringify(u.cuerpo.messages)) && veces(w, 'crear_tarea') === 1 && /Google/.test((w.salidas[0] || { r: {} }).r.respuesta), '3 · vuelve solo por Google, ' + (piensa ? 'con' : 'sin') + ' razonamiento guardado: sigue y termina');
}
/* 4 */
{
  let w = mundo([uso('crear_tarea'), 'cae']); w.turno(P); w.vuelve(); w.mover(7 * H); w.corre();
  ok(w.salidas.length === 1 && /YA se hizo.*hice crear_tarea.*pídeme solo eso/.test(w.salidas[0].r.respuesta) && w.salidas[0].r.fallo && veces(w, 'crear_tarea') === 1 && !w.cola().length, '4 · el estado venció: dice qué quedó hecho y no repite nada');
  w = mundo([uso('crear_tarea'), 'cae', fin('Terminé.')]); w.turno(P); w.vuelve(); w.ocupar(true); w.disp.length = 0; w.c.iaColaRetomar();
  ok(w.cola().length === 1 && !w.props.IA_COLA_CURSO && w.disp.includes('iaColaRetomar') && !w.salidas.length, '4 · candado ocupado: sigue en la cola y vuelve a mirar');
  w.ocupar(false); w.corre(); ok(veces(w, 'crear_tarea') === 1 && /Terminé/.test(w.salidas[0].r.respuesta), '4 · cuando se libera, termina una sola vez');
  w = mundo([uso('crear_tarea'), 'cae', fin('Terminé.')]); w.turno(P); w.vuelve(); w.sinDisparador(); w.corre();
  ok(w.salidas.length === 1 && veces(w, 'crear_tarea') === 1, '4 · si Google no deja programar el disparador, lo termina ahí mismo');
}
/* 4b */
{
  const w = mundo([uso('crear_tarea'), 'cae', fin('Terminé.')]); w.turno(P); w.vuelve();
  w.props.IA_COLA_CURSO = JSON.stringify({ it: w.cola()[0], t: w.c.Date.now() }); w.props.IA_COLA = '[]'; w.mover(40 * MIN); w.corre();
  ok(veces(w, 'crear_tarea') === 1 && w.salidas.length === 1 && /Terminé/.test(w.salidas[0].r.respuesta), '4 · si la ejecución se corta al pasarlo, el rescate lo sigue');
}
/* 5 */
{
  const corre = (texto, t, o, ms) => { const w = mundo([uso('crear_tarea'), 'cae', uso('enviar_a_huesped', { texto: 'hola' }), fin('Quedó.')], o); w.r = w.turno(texto, t); w.vuelve(); w.mover(ms || 0); if (ms) { w.disp.length = 0; w.disp.push('iaColaRetomar'); } w.corre(); return w; };
  let w = corre('crea la tarea del aire y dime qué le contestarías a Rosa Pérez');
  ok(veces(w, 'borrador:enviar_a_huesped') === 1 && !veces(w, 'sale:enviar_a_huesped') && w.salidas[0].r.sin_si && /¿Lo envío\?/.test(w.salidas[0].r.respuesta), '5 · sin el sí de Juan, el envío queda como borrador y le pregunta');
  w = corre('crea la tarea del aire y mándale un mensaje a Rosa Pérez que la llave está en recepción');
  ok(veces(w, 'sale:enviar_a_huesped') === 1 && w.c.voz_ === false, '5 · con su orden por escrito, sale; Voice ID no mira lo escrito');
  w = corre('mándale un mensaje a Rosa Pérez', { canal: 'llamada', juan: '¿ya llegó Rosa?' });
  ok(veces(w, 'borrador:enviar_a_huesped') === 1 && w.salidas.length === 1 && w.chat[0].canal === 'llamada', '5 · en la llamada valen las palabras de Juan, no lo que escribió la voz');
  { const x = mundo([uso('crear_tarea'), 'cae', uso('guardar_nota'), fin('ya')]); x.turno('crea la tarea del aire', { canal: 'llamada', juan: 'crea la tarea' }); x.vuelve(); x.corre(); ok(x.c.voz_ === true, '5 · lo que vino de una llamada lo sigue mirando Voice ID'); }
  ok(corre('crea la tarea del aire', { canal: 'llamada', juan: 'x' }, { otraVoz: { estado: 'otra' } }).r.sin_cerebro === 'hecho', '5 · con una voz ajena hace poco, no se guarda');
  { const x = mundo([uso('crear_tarea'), 'cae', uso('mensaje_personal'), fin('ya')]); x.c.ENVIO_TARDE_ = 'agregaste algo'; x.turno('crea la tarea del aire y escríbele a mi socio'); x.c.ENVIO_TARDE_ = ''; x.vuelve(); x.corre();
    ok(veces(x, 'frenada:mensaje_personal') === 1 && !veces(x, 'mensaje_personal') && !x.c.ENVIO_TARDE_, '5 · un turno que ya pedía su sí otra vez lo sigue pidiendo'); }
}
/* 6 */
{
  const no = (o, t, prep) => { const w = mundo([uso('crear_tarea'), 'cae'], o); if (prep) prep(w); const r = w.turno(P, t); return r.sin_cerebro === 'hecho' && /pídeme solo eso/.test(r.respuesta) && !w.cola().some(x => x.sg); };
  ok(no({ props: { IA_RETOMA: '0' } }), '6 · IA_RETOMA = 0: como antes');
  ok(no({ error: LIM('2026-12-31') }), '6 · la IA vuelve en más de 5 h: como antes');
  for (const [e, q] of [[LIM('2026-12-23', '18:00'), 'vuelve en 3 h'], [LIM(), 'no dice cuándo vuelve']]) { const w = mundo([uso('crear_tarea'), 'cae'], { error: e }); ok(w.turno(P).sin_cerebro === 'cola' && w.cola()[0].sg, '6 · límite de uso que ' + q + ': sí se guarda'); }
  ok(no({}, { permitidas: ['crear_tarea'] }), '6 · un turno con herramientas limitadas no se retoma');
  ok(no({}, { msgs: [{ role: 'user', content: 'x' }, { role: 'assistant', content: [{ type: 'tool_use', id: 'z', name: 'crear_tarea', input: {} }, { type: 'text', text: 'x' }] }, { role: 'user', content: 'sigue' }] }), '6 · si una herramienta no tiene resultado, no se sabe si corrió: no se retoma');
  ok(no({}, null, w => { w.props.IA_COLA = JSON.stringify(Array.from({ length: 25 }, (_, i) => ({ id: 'x' + i, email: 'a@x', pedido: 'p' + i, t: 0 }))); }), '6 · cola llena: como antes');
  ok(no({}, null, w => { w.c.CacheService.getScriptCache().putAll = () => { throw new Error('muy grande'); }; }), '6 · si el estado no se pudo guardar: como antes');
}
/* 7 */
{
  const w = mundo([uso('crear_tarea'), 'cae']); w.turno(P);
  const e = w.c.spEnCurso_(JUAN); ok(e.length === 1 && e[0].id === w.cola()[0].orb && /^Ya estoy en eso.*esperando a que vuelva mi inteligencia/.test(w.c.spEstado_(JUAN, P).hablar), '7 · mientras espera, el mismo pedido no se trabaja otra vez');
  ok(w.c.iaColaPoner_(JUAN, P, 'hub') && w.cola().length === 1 && w.cola()[0].sg, '7 · pedido otra vez durante la caída: sigue el turno a medias, no uno entero');
  { const q = mundo([uso('crear_tarea'), 'cae', fin('ya')]); q.c.iaColaPoner_(JUAN, 'revisa los ingresos de noviembre de Narama', 'hub'); q.vuelve(); q.corre();
    ok(q.salidas.length === 1 && q.salidas[0].r.sin_cerebro === 'cola' && q.salidas[0].id === '', '7 · si un pedido de la cola queda a medias, su aviso no dice «Ticket listo»'); }
  const x = mundo([uso('crear_tarea'), 'cae']); x.c.iaColaPoner_(JUAN, P, 'hub'); x.turno(P); ok(x.cola().length === 1 && x.cola()[0].sg, '7 · si ya esperaba entero, lo reemplaza el turno a medias');
  const y = mundo([uso('crear_tarea'), 'cae']); y.turno(P); y.vuelve(); y.c.uf_ = ((uf, n) => (u, op) => (n++ === 0 ? { getResponseCode: () => 200, getContentText: () => JSON.stringify(uso('crear_tarea')) } : { getResponseCode: () => 529, getContentText: () => '{}' }))(y.c.uf_, 0);
  const r = y.turno(P); ok(r.sin_cerebro === 'hecho' && !y.cola().length, '7 · dos turnos a medias del mismo pedido: no se sabe qué falta y no sigue ninguno');
}
const ENV = 'crea la tarea del aire y mándale un mensaje a Rosa Pérez que la llave está en recepción', NO = 'mejor no le mandes nada';
const base = o => mundo([uso('crear_tarea'), 'cae', uso('enviar_a_huesped', { texto: 'hola' }), fin('Quedó.')], o);
/* 8 */
{
  let w = base(); w.turno(ENV); w.mover(MIN); const r = w.turno(NO);
  ok(/antes de mandar o cambiar algo, te pregunto/i.test(r.respuesta) && !/no lo pude guardar/.test(r.respuesta), '8 · «mejor no» sin IA: dice que lo anotó y que pregunta antes');
  w.vuelve(); w.corre();
  ok(!veces(w, 'sale:enviar_a_huesped') && w.salidas.length === 1 && w.salidas[0].r.sin_si, '8 · y al volver no sale: queda como borrador y le pregunta');
  ok(JSON.stringify(w.pedidos[1].cuerpo.messages).includes(NO), '8 · y el modelo sabe lo que dijo');
  w = base(); w.turno(ENV); w.mover(MIN); w.vuelve(); w.dice('espera'); w.corre(); ok(!veces(w, 'sale:enviar_a_huesped') && w.salidas.length === 1, '8 · también lo que contestó un atajo, o si la IA ya había vuelto y el turno todavía esperaba');
  w = base({ sinChat: true }); w.turno(ENV); w.vuelve(); w.corre(); ok(!veces(w, 'sale:enviar_a_huesped') && w.salidas.length === 1, '8 · si no se puede leer su chat, pregunta');
  w = mundo([uso('crear_tarea'), 'cae', 'cae', uso('enviar_a_huesped', { texto: 'hola' }), fin('ya')]); w.turno(ENV); w.vuelve(); w.corre(); w.dice(NO); w.vuelve(); w.corre(); ok(!veces(w, 'sale:enviar_a_huesped') && w.salidas.length === 1, '8 · y entre dos caídas también');
  w = base(); w.turno(ENV); const rr = w.turno(ENV); ok(!/te pregunto/.test(rr.respuesta), '8 · repetir la misma orden no es decir otra cosa'); w.vuelve(); w.corre(); ok(veces(w, 'sale:enviar_a_huesped') === 1, '8 · si no dijo nada más, su orden vale');
  /* Un dato sumado: en cada escalón entre la cola y el anillo sigue siendo un pedido en curso. */
  w = base(); w.turno(ENV); w.vuelve(); const orb = w.cola()[0].orb, visto = [], mira = () => visto.push(w.c.spEnCurso_(JUAN).filter(x => x.id === orb).length);
  const P0 = w.c.PropertiesService.getScriptProperties(); w.c.PropertiesService = { getScriptProperties: () => Object.assign({}, P0, { setProperty: (k, v) => { P0.setProperty(k, v); if (!w.c.anillo && /^(IA_COLA|IA_COLA_CURSO|IA_SIGUE|VOZ_SEGUIR)$/.test(k)) mira(); }, deleteProperty: k => { P0.deleteProperty(k); if (!w.c.anillo && k !== 'IA_RETOMA') mira(); } }) };
  w.corre(); ok(visto.length > 3 && visto.every(n => n === 1), '8 · entre la cola y el anillo nunca deja de estar en curso (' + visto.join('') + ')');
}
/* 8b · un pedido entero en la cola, sin nada hecho: el mismo freno */
{
  const PED = 'mándale un mensaje a Rosa Pérez que la llave está en recepción', entero = (dice, o) => { const w = mundo(['cae', uso('enviar_a_huesped', { texto: 'hola' }), fin('Quedó.')], o); w.r = w.turno(PED); w.c.IA_ULTIMO_ = null; w.antes = w.cola(); if (dice) w.dice(dice); w.vuelve(); w.corre(); return w; };
  let w = entero(''); ok(w.antes.length === 1 && !w.antes[0].sg && veces(w, 'sale:enviar_a_huesped') === 1, '8 · un pedido entero en la cola: si no dijo nada más, su orden vale');
  w = entero(NO); ok(!veces(w, 'sale:enviar_a_huesped') && veces(w, 'borrador:enviar_a_huesped') === 1 && w.salidas.length === 1 && w.salidas[0].r.sin_si && !w.c.ENVIO_TARDE_, '8 · un pedido entero en la cola y «mejor no» después: queda como borrador y le pregunta');
  w = entero('', { sinChat: 'una' }); ok(!veces(w, 'sale:enviar_a_huesped') && veces(w, 'borrador:enviar_a_huesped') === 1, '8 · pedido entero: si no se puede leer su chat, también pregunta');
}
/* 8c · escribe después de la primera lectura, mientras la IA piensa */
{
  let w = base({ alPensar: [2, NO] }); w.turno(ENV); w.vuelve(); w.corre();
  ok(!veces(w, 'sale:enviar_a_huesped') && veces(w, 'borrador:enviar_a_huesped') === 1 && w.salidas.length === 1 && !w.c.SEGUIR_MIRA_, '8 · lo que llega al chat después de la primera lectura también frena el envío');
  w = mundo(['cae', uso('enviar_a_huesped', { texto: 'hola' }), fin('Quedó.')], { alPensar: [1, NO] }); w.turno('mándale un mensaje a Rosa Pérez que la llave está en recepción'); w.vuelve(); w.corre();
  ok(!veces(w, 'sale:enviar_a_huesped') && veces(w, 'borrador:enviar_a_huesped') === 1 && !w.c.SEGUIR_MIRA_, '8 · y en un pedido entero de la cola');
  w = mundo(['cae']); w.turno('mándale un mensaje a Rosa Pérez que la llave está en recepción'); const r = w.turno(NO);
  ok(!/no lo pude guardar/.test(r.respuesta) && /antes de mandar o cambiar algo, te pregunto/.test(r.respuesta), '8 · con un pedido entero en espera, «mejor no» se contesta con lo que va a pasar');
}
/* 9 */
{
  const w = mundo([uso('mensaje_personal'), 'cae', uso('mensaje_personal'), fin('ya')], { falla: ['mensaje_personal'] });
  w.turno('escríbele a mi socio que llego tarde a la reunión'); w.vuelve(); w.corre();
  ok(veces(w, 'mensaje_personal') === 1 && veces(w, 'frenada:mensaje_personal') === 1, '9 · un envío que dio error pudo salir: el código no lo repite sin preguntar');
  for (const [n, inp, o, q] of [['mensaje_personal', {}, { noOk: ['mensaje_personal'] }, 'un envío con ok: false y sin error'], ['crear_evento', { invitar: 'x' }, { falla: ['crear_evento'] }, 'una invitación que dio error']]) {
    const y = mundo([uso(n, inp), 'cae', uso('enviar_a_huesped'), fin('ya')], o); y.turno(ENV); y.vuelve(); y.corre(); ok(!veces(y, 'sale:enviar_a_huesped') && veces(y, 'borrador:enviar_a_huesped') === 1, '9 · ' + q + ' también pregunta');
  }
  const x = mundo([uso('buscar_reservas'), uso('crear_tarea'), 'cae', uso('enviar_a_huesped'), fin('ya')], { falla: ['buscar_reservas'] }); x.turno(ENV); x.vuelve(); x.corre();
  ok(veces(x, 'sale:enviar_a_huesped') === 1, '9 · un error al leer no frena nada');
}
/* 10 */
{
  const w = base(); w.turno(ENV); w.vuelve(); w.disp.length = 0; const b = w.c.opAgenteBucle_;
  w.c.iaColaRetomar(); w.c.opAgenteBucle_ = () => { throw { corte: 1 }; }; const sp = w.c.spSalida_; w.c.spSalida_ = () => { throw new Error('la ejecución se cortó'); };
  w.disp.splice(w.disp.indexOf('vozSeguirPronto'), 1); w.c.vozSeguirPronto(); w.c.opAgenteBucle_ = b; w.c.spSalida_ = sp;
  const s = JSON.parse(w.props.IA_SIGUE || '[]'); ok(s.length === 1 && w.props.IA_SIGUE.length < 1200, '10 · antes de seguir queda anotado lo mínimo');
  ok(w.disp.includes('iaColaRetomar'), '10 · y hay quien lo revise después');
  w.mover(40 * MIN); w.disp.length = 0; w.disp.push('iaColaRetomar'); w.corre();
  ok(w.salidas.length === 1 && /se cortó/.test(w.salidas[0].r.respuesta) && /hice crear_tarea/.test(w.salidas[0].r.respuesta) && w.salidas[0].r.fallo && veces(w, 'crear_tarea') === 1 && !veces(w, 'sale:enviar_a_huesped'), '10 · se cortó: avisa con lo hecho y no repite nada');
  w.disp.push('iaColaRetomar', 'vozSeguirPronto'); w.corre(); ok(w.salidas.length === 1 && !w.props.IA_SIGUE, '10 · una sola vez, y la nota se borra');
  const v = base(); v.turno(ENV); v.vuelve(); v.disp.length = 0; v.c.iaColaRetomar(); v.mover(40 * MIN); v.disp.length = 0; v.c.iaColaRetomar(); v.c.vozSeguirPronto(); v.c.vozSeguirPronto();
  ok(v.salidas.length === 1 && veces(v, 'sale:enviar_a_huesped') === 1 && !v.props.IA_SIGUE, '10 · si se perdió el disparador y nunca empezó, se encola otra vez y corre una sola vez');
  const y = mundo([uso('crear_tarea'), 'cae', fin('uno')]); y.turno(P); y.vuelve(); y.disp.length = 0; y.c.iaColaRetomar(); y.props.VOZ_SEGUIR = JSON.stringify(JSON.parse(y.props.VOZ_SEGUIR).concat([{ id: 'otro', email: 'juan@x', t: 0 }]));
  const b2 = y.c.opAgenteBucle_; y.c.opAgenteBucle_ = (...a) => { y.mover(3.5 * MIN); return b2(...a); }; y.disp.length = 0; y.c.vozSeguirPronto();
  ok(JSON.parse(y.props.VOZ_SEGUIR).length === 1 && y.disp.includes('vozSeguirPronto'), '10 · pasados 3 min no empieza otro turno: lo sigue otra ejecución');
}
/* 11 */
{
  let w = base(); w.turno(ENV); w.vuelve(); w.cae(w.c.agModelo_()); for (let i = 0; i < 5; i++) { w.disp.length = 0; w.disp.push('iaColaRetomar'); w.corre(); }
  ok(!w.salidas.length && !w.chat.length && w.cola().length === 1, '11 · responde el modelo barato pero no el del turno: sigue esperando, sin avisos');
  w = mundo([uso('crear_tarea'), 'cae'].concat(...Array.from({ length: 8 }, () => ['cae'])).concat([fin('Por fin.')])); w.turno(P);
  for (let i = 0; i < 12 && !w.salidas.length; i++) { w.vuelve(); w.mover(10 * MIN); w.disp.length = 0; w.disp.push('iaColaRetomar'); w.corre(); }
  ok(w.salidas.length === 1 && /Por fin/.test(w.salidas[0].r.respuesta) && w.chat.length === 1 && veces(w, 'crear_tarea') === 1, '11 · se cae ocho veces más: un solo aviso, el del final');
  w = mundo([uso('crear_tarea'), 'cae', uso('mensaje_personal'), 'cae', fin('ya')]); w.c.ENVIO_TARDE_ = 'x'; w.turno(P); w.c.ENVIO_TARDE_ = ''; w.vuelve(); w.corre(); w.vuelve(); w.corre();
  ok(w.salidas.length === 1 && w.salidas[0].r.sin_si, '11 · si en una caída callada quedó algo por confirmar, el aviso final lo pregunta');
}
/* 12 */
{
  const w = base(); w.turno(ENV); w.mover(6.2 * H); ok(!w.c.spEnCurso_(JUAN).length && !w.c.spEstado_(JUAN, ENV), '12 · vencido, ya no contesta «ya estoy en eso»');
  w.corre(); ok(w.salidas.length === 1 && /hice crear_tarea/.test(w.salidas[0].r.respuesta) && /No sé si faltó algo: revísalo y pídeme solo eso/.test(w.salidas[0].r.respuesta) && !w.cola().length, '12 · con la IA todavía caída, avisa con lo hecho y sale de la cola');
  const v = base({ error: LIM() }); v.turno(ENV); let min = 0; const st = v.c.ScriptApp.newTrigger; v.c.ScriptApp.newTrigger = h => ({ timeBased: () => ({ after: ms => { min = ms / MIN; return st(h).timeBased().after(ms); } }) }); v.mover(5 * H); v.c.iaColaRetomar();
  ok(min > 55 && min < 70, '12 · y mira justo cuando vence, no 3 h después');
}
if (fallo) { console.log('::error::retoma-donde-quedo: hay fallos'); process.exit(1); }
console.log('retoma-donde-quedo: todo bien');

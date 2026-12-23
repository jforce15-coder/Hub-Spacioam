/* La IA se cae a media tarea y Alma sigue donde quedó (Decisión 180; ia.js, retomar.js, agente.js), con el código de verdad y dobles
   de internet, caché, propiedades y disparadores:
   1. se cae después de una acción y vuelve: la acción corre UNA vez y termina; quitando el paso de la cola, esta prueba cae;
   2. dos caídas seguidas; 3. vuelve por Google Cloud, con y sin razonamiento guardado;
   4. el estado venció o el candado está ocupado; 5. los frenos de envío y Voice ID, iguales que en el turno que se cayó;
   6. cuándo NO se retoma: apagado, vuelve en más de 5 h, herramientas limitadas, una herramienta sin resultado, cola llena;
   7. el mismo pedido otra vez no se trabaja dos veces.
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
  const c = armar(DIR)._ctx, R = s => vm.runInContext(s, c), props = Object.assign({ ANTHROPIC_KEY: 'k' }, o.props), cache = {}, disp = [], corridas = [], pedidos = [], salidas = [], chat = [], prog = [];
  let ahora = Date.parse('2026-12-23T15:00:00Z'), caida = false, ocupado = false, sinDisp = false;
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
    adminsOp_: () => [JUAN], agPrincipal_: () => JUAN, avisoPonerPuesto_: () => ({ puesto: true }), registrarUso_() {}, opFilas_: () => [], temaActualId_: () => 'tm1',
    orbitaEmpieza_: (e, p, f, paso, id) => { c.anillo = id; }, orbitaLeer_: () => [], corteReservaGuardar_() {}, complLeer_: () => [], epiSnap_: () => ({}), pendEncolar_() {}, cupoCanal_() {},
    envioJuzgar_: t => c.envioTurnoConfirma_(t), vozIdUltimaOtra_: () => o.otraVoz || null,
    opGuardar_: (a, de, canal, texto) => chat.push({ canal, texto }), spSalida_: (a, x) => salidas.push(x),
    opAgente_: (a, t) => { prog.push(t); return c.opAgenteBucle_(a, 'S', [{ role: 'user', content: [{ type: 'text', text: t }] }], TOOLS, { hechas: [] }, 0, false); },
    cerConfig_: () => (o.google ? { proyecto: 'p', email: 'x', llave: 'y' } : null), cerToken_: () => 'tok',
    agEjecutar_: (a, n, i, ctx) => {
      const freno = c.envioNotaFreno_(n, i); if (freno) { corridas.push('frenada:' + n); return freno; }
      if (n === 'enviar_a_huesped') { const por = c.envioFreno_(a); corridas.push((por ? 'borrador:' : 'sale:') + n); if (por) return { ok: false, borrador: true, error: por }; }
      else corridas.push(n);
      if (!c.herrSoloLee_(n, i) && n !== 'grow_agendar_visita') ctx.hechas.push({ tipo: n, resumen: 'hice ' + n }); c.voz_ = c.VOZID_FONDO_VOZ_; c.iaColaActua_(n, i); return { ok: true, dato: n };
    },
    uf_: (url, op) => {
      const g = /aiplatform/.test(url), cuerpo = JSON.parse(op.payload), resp = (k, j) => ({ getResponseCode: () => k, getContentText: () => JSON.stringify(j) });
      if (cuerpo.max_tokens === 5) return caida || (o.google && !g) ? resp(529, {}) : resp(200, fin('ok'));
      if (caida) return resp(o.error ? 400 : 529, o.error || {});
      if (cola[0] === 'cae') { cola.shift(); caida = true; return resp(o.error ? 400 : 529, o.error || {}); }
      if (c.soloGoogle && !g) return resp(529, {});
      pedidos.push({ g, cuerpo });
      if (g && /"(redacted_)?thinking"/.test(JSON.stringify(cuerpo.messages))) return resp(400, { error: { message: 'Invalid `signature` in `thinking` block' } });
      return resp(200, cola.shift() || fin('listo'));
    }
  });
  const TOOLS = R('agHerramientas_()').filter(t => ['crear_tarea', 'enviar_a_huesped', 'buscar_reservas', 'mensaje_personal', 'guardar_nota', 'grow_agendar_visita'].includes(t.name));
  const w = { c, props, cache, disp, corridas, pedidos, salidas, chat, prog, TOOLS,
    mover: ms => { ahora += ms; }, vuelve: () => { caida = false; }, ocupar: x => { ocupado = x; }, sinDisparador: () => { sinDisp = true; },
    cola: () => JSON.parse(props.IA_COLA || '[]'),
    turno: (texto, t) => { t = t || {}; Object.assign(c, { AGENTE_CANAL_: t.canal || 'hub', AGENTE_TEXTO_: texto, AGENTE_PEDIDO_: '', AGENTE_APP_: !!t.app, ENVIO_TURNO_: t.canal === 'llamada' ? '' : texto, AGENTE_PERMITIDAS_: t.permitidas || null });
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
  ok(w.salidas.length === 1 && w.salidas[0].r.sin_cerebro === 'cola' && w.salidas[0].id === '' && w.cola().length === 1, '2 · se cae otra vez: vuelve a la cola y su aviso no dice «ticket listo»');
  w.vuelve(); w.mover(16 * MIN); w.corre();
  const u = w.pedidos[w.pedidos.length - 1].cuerpo;
  ok(veces(w, 'crear_tarea') === 1 && veces(w, 'guardar_nota') === 1 && /Todo listo/.test(w.salidas[1].r.respuesta) && !w.cola().length, '2 · dos caídas: cada acción una vez y termina');
  ok((JSON.stringify(u.system).match(/CAMBIO DE CANAL/g) || []).length === 1 && w.salidas[1].tema === 'tm1', '2 · el aviso al modelo va una vez y conserva su tema');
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
  const x = mundo([uso('crear_tarea'), 'cae']); x.c.iaColaPoner_(JUAN, P, 'hub'); x.turno(P); ok(x.cola().length === 1 && x.cola()[0].sg, '7 · si ya esperaba entero, lo reemplaza el turno a medias');
  const y = mundo([uso('crear_tarea'), 'cae']); y.turno(P); y.vuelve(); y.c.uf_ = ((uf, n) => (u, op) => (n++ === 0 ? { getResponseCode: () => 200, getContentText: () => JSON.stringify(uso('crear_tarea')) } : { getResponseCode: () => 529, getContentText: () => '{}' }))(y.c.uf_, 0);
  const r = y.turno(P); ok(r.sin_cerebro === 'hecho' && !y.cola().length, '7 · dos turnos a medias del mismo pedido: no se sabe qué falta y no sigue ninguno');
}
if (fallo) { console.log('::error::retoma-donde-quedo: hay fallos'); process.exit(1); }
console.log('retoma-donde-quedo: todo bien');

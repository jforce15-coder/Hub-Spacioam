/* La escalera de la IA (apps-script/ia.js; Juan, 3-dic-2026), con dobles: sin red, sin Anthropic ni Google de verdad. Revisa:
   1. Claude directo contesta → peldaño 1 y Google ni se toca;
   2. Claude caído, saturado, sin saldo o sin llave → el mismo pedido por Google Cloud (peldaño 2), con el cuerpo de Vertex
      (sin model, con anthropic_version, sin fallbacks, búsqueda web básica, sin web_fetch) y el modelo con @ si lleva fecha;
      un pedido mal armado (400) NO sube: fallaría igual;
   3. 3 fallos en 5 min → desvío: la siguiente va directo a Google; en desvío, si Google falla, Claude directo otra vez;
   4. los dos fallan → peldaño 3 (ia_caido); Google 403/404 → 30 min sin intentarlo; IA_RESPALDO = 0 lo apaga;
   5. la reserva del cupo no es un fallo de Claude: se lanza;
   6. la cola: guarda una vez el mismo pedido, programa el disparador y lo termina cuando vuelve la cabeza;
   8. el límite de uso de la cuenta: sube, un solo aviso por episodio, la cola no vence antes de la fecha de regreso;
   7. nadie llama a api.anthropic.com/v1/messages por fuera de ia.js; el chat usa el peldaño 3; el robot tiene sus acciones.
   node .github/ia-escalera.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

function caja(o) {
  o = o || {};
  const props = Object.assign({ ANTHROPIC_KEY: 'k', BQ_PROYECTO: 'proyecto-hub', BQ_CUENTA: '{}' }, o.props || {});
  const cache = {}, llamadas = [], disparadores = [], esperas = [];
  let ahora = Date.parse('2026-12-03T10:00:00Z');
  const respuestas = { directo: o.directo || [], google: o.google || [] };
  const sacar = (l, def) => (l.length > 1 ? l.shift() : l.length ? l[0] : def);
  const ctx = {
    console: { log() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, Error, unescape, encodeURIComponent, VOZID_FONDO_VOZ_: false, envioSinMarca_: t => t,
    Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(ahora); } static now() { return ahora; } },
    CFG: { MODELO_CLASIFICADOR: 'claude-haiku-4-5-20251001' },
    CUPO_RESERVA_ERROR_: 'reserva del cupo', CUPO_RESERVA_VOZ_ERROR_: 'reserva de voz',
    Utilities: { formatDate: (d, z, f) => (/HH/.test(f) ? new Date(d.getTime() - 6 * 3600000).toISOString().slice(0, 16).replace('T', ' ') : '2026-12-03') },
    CALENDARIO_MESES_: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    cerConfig_: () => (props.BQ_CUENTA ? { proyecto: props.BQ_PROYECTO, email: 'x', llave: 'y' } : null),
    cerToken_: () => 'tok',
    cupoCanalDe_: () => 'IA · Claude',
    candadoTomar_: () => () => {},
    uf_(url, op, canal) {
      const google = /aiplatform\.googleapis\.com/.test(url);
      llamadas.push({ url, google, cuerpo: JSON.parse(op.payload), headers: op.headers, canal });
      const r = sacar(google ? respuestas.google : respuestas.directo, 200);
      if (r instanceof Error) throw r;
      const [codigo, texto] = Array.isArray(r) ? r : [r, codigo => '{}'];
      return { getResponseCode: () => codigo, getContentText: () => (typeof texto === 'string' ? texto : '{"content":[{"type":"text","text":"ok"}]}') };
    },
    ScriptApp: { getProjectTriggers: () => disparadores.map(h => ({ getHandlerFunction: () => h })), deleteTrigger() {},
      newTrigger: h => ({ timeBased: () => ({ after: ms => ({ create: () => { disparadores.push(h); esperas.push(ms / 60000); } }) }) }) }
  };
  vm.createContext(ctx);
  vm.runInContext(leer('ia.js'), ctx);
  const EC = leer('envioconfirma.js'); vm.runInContext(EC.slice(EC.indexOf('var HERR_LEE_ ='), EC.indexOf('var ENVIO_TARDE_CORRE_')), ctx);   // qué herramientas solo miran, la lista de verdad
  Object.assign(ctx, { props, cache, llamadas, disparadores, esperas, mover: ms => { ahora += ms; } });
  return ctx;
}
const CUERPO = { model: 'claude-opus-5-5', max_tokens: 100, fallbacks: 'default', messages: [{ role: 'user', content: 'hola' }],
  tools: [{ type: 'web_search_20260209', name: 'web_search' }, { type: 'web_fetch_20260209', name: 'web_fetch' }, { name: 'buscar_reservas', input_schema: {} }] };

/* 1 */
{
  const c = caja({ directo: [200] });
  const r = c.iaMensajes_(CUERPO);
  ok(r.getResponseCode() === 200 && r.peldano === 1 && c.llamadas.length === 1 && !c.llamadas[0].google, '1. Claude directo contesta: peldaño 1, Google ni se toca');
  ok(c.llamadas[0].headers['x-api-key'] === 'k' && c.llamadas[0].cuerpo.model === 'claude-opus-5-5', '1. el directo va con su llave y el cuerpo igual');
}
/* 2 */
for (const [cod, txt, nombre] of [[529, '{}', 'saturado (529)'], [500, '{}', 'caído (500)'], [401, '{}', 'sin llave (401)'], [429, '{}', 'límite (429)'],
  [400, '{"error":{"message":"Your credit balance is too low"}}', 'sin saldo (400 de crédito)']]) {
  const c = caja({ directo: [[cod, txt]], google: [200] });
  const r = c.iaMensajes_(CUERPO);
  ok(r.getResponseCode() === 200 && r.peldano === 2 && c.llamadas.length === 2 && c.llamadas[1].google, '2. Claude ' + nombre + ' → el mismo pedido por Google (peldaño 2)');
}
{
  const c = caja({ directo: [new Error('Address unavailable')], google: [200] });
  ok(c.iaMensajes_(CUERPO).peldano === 2, '2. sin red hacia Anthropic → Google');
  const g = c.llamadas[1];
  ok(g.url === 'https://aiplatform.googleapis.com/v1/projects/proyecto-hub/locations/global/publishers/anthropic/models/claude-opus-5-5:rawPredict', '2. la URL de Vertex: global, el proyecto del cerebro, el modelo');
  ok(g.headers.Authorization === 'Bearer tok' && !g.headers['x-api-key'], '2. Google va con el token de la cuenta de servicio, nunca con la llave de Anthropic');
  ok(!('model' in g.cuerpo) && g.cuerpo.anthropic_version === 'vertex-2023-10-16' && !('fallbacks' in g.cuerpo), '2. cuerpo de Vertex: sin model, con anthropic_version, sin fallbacks');
  const t = g.cuerpo.tools.map(x => x.type || x.name);
  ok(t.join() === 'web_search_20250305,buscar_reservas', '2. búsqueda web básica, sin web_fetch, las herramientas propias iguales (' + t.join() + ')');
  ok(CUERPO.model === 'claude-opus-5-5' && CUERPO.tools.length === 3, '2. el cuerpo original no se toca');
}
{
  const c = caja({ directo: [[400, '{"error":{"message":"messages: field required"}}']], google: [200] });
  const r = c.iaMensajes_(CUERPO);
  ok(r.getResponseCode() === 400 && r.peldano === 1 && c.llamadas.length === 1, '2. un pedido mal armado (400) no sube: fallaría igual en Google');
}
{
  const c = caja({ props: { IA_VERTEX_MODELOS: '{"claude-sonnet-5-5":"claude-sonnet-5-5@20261001"}' } });
  ok(c.iaModeloVertex_('claude-haiku-4-5-20251001') === 'claude-haiku-4-5@20251001', '2. un modelo con fecha va con @ en Vertex');
  ok(c.iaModeloVertex_('claude-opus-5-5') === 'claude-opus-5-5' && c.iaModeloVertex_('claude-sonnet-5-5') === 'claude-sonnet-5-5@20261001', '2. sin fecha, igual; IA_VERTEX_MODELOS cambia uno sin tocar código');
}
/* 3 */
{
  const c = caja({ directo: [529, 529, 529, 200], google: [200] });
  c.iaMensajes_(CUERPO); c.iaMensajes_(CUERPO); c.iaMensajes_(CUERPO);
  ok(c.iaDesviado_() && JSON.parse(c.props.IA_ESCALERA_HOY).desvios === 1, '3. 3 fallos en 5 min → desvío anotado');
  const n = c.llamadas.length, r = c.iaMensajes_(CUERPO);
  ok(r.peldano === 2 && c.llamadas.length === n + 1 && c.llamadas[n].google, '3. en desvío va directo a Google, sin esperar el fallo de Claude');
}
{
  const c = caja({ directo: [529, 529, 529, 200], google: [200, 200, 200, 503] });
  c.iaMensajes_(CUERPO); c.iaMensajes_(CUERPO); c.iaMensajes_(CUERPO);
  const r = c.iaMensajes_(CUERPO);
  ok(r.peldano === 1 && r.getResponseCode() === 200 && !c.iaDesviado_(), '3. en desvío, si Google falla, Claude directo otra vez (y si contesta, se acaba el desvío)');
}
{
  const c = caja({ directo: [529, 529, 200], google: [200] });
  c.iaMensajes_(CUERPO); c.mover(400000); c.iaMensajes_(CUERPO);
  ok(!c.iaDesviado_(), '3. 2 fallos separados por más de 5 min no prenden el desvío');
}
/* 4 */
{
  const c = caja({ directo: [529], google: [503] });
  const r = c.iaMensajes_(CUERPO);
  ok(r.peldano === 3 && r.getResponseCode() === 529 && c.iaCaido_(), '4. los dos fallan → peldaño 3 (sin cabeza), con el error de Claude');
  ok(c.IA_ULTIMO_.peldano === 3, '4. el chat puede saber que no contestó ninguno (IA_ULTIMO_)');
}
{
  const c = caja({ directo: [529], google: [[404, '{"error":{"message":"Publisher model not found"}}']] });
  c.iaMensajes_(CUERPO); const n = c.llamadas.length; c.iaMensajes_(CUERPO);
  ok(c.cache.ia_vertex_mal && !c.llamadas.slice(n).some(x => x.google), '4. Google 404 (Claude no activado) → 30 min sin intentarlo');
}
{
  const c = caja({ directo: [529], google: [200], props: { IA_RESPALDO: '0' } });
  ok(c.iaMensajes_(CUERPO).peldano === 3 && !c.llamadas.some(x => x.google), '4. IA_RESPALDO = 0 apaga el respaldo');
  const c2 = caja({ directo: [529], google: [200], props: { BQ_CUENTA: '' } });
  ok(c2.iaMensajes_(CUERPO).peldano === 3, '4. sin la cuenta del cerebro, no hay peldaño 2 (y no se rompe)');
}
/* 5 */
{
  const c = caja({ directo: [new Error('reserva del cupo')], google: [200] });
  let lanzo = false; try { c.iaMensajes_(CUERPO); } catch (e) { lanzo = /reserva/.test(e.message); }
  ok(lanzo && !c.llamadas.some(x => x.google), '5. la reserva del cupo se lanza como antes: no es un fallo de Claude');
}
/* 6 */
{
  const c = caja();
  const adm = { email: 'a@x' };
  ok(c.iaColaPoner_(adm, 'revisa los ingresos', 'chat') && c.iaColaPoner_(adm, 'revisa los ingresos', 'chat'), '6. el pedido queda en la cola');
  ok(JSON.parse(c.props.IA_COLA).length === 1 && c.disparadores.includes('iaColaRetomar'), '6. el mismo pedido una sola vez, con su disparador');
  ok(!c.iaColaPoner_({}, 'x') && !c.iaColaPoner_(adm, '  '), '6. sin administrador o sin pedido, no');
}
{
  const c = caja({ directo: [529, 200], google: [503] });
  const hechos = [];
  Object.assign(c, { adminsOp_: () => [{ email: 'a@x' }], ENVIO_TARDE_: false, opFilas_: () => [], opAgente_: (adm, p, canal, fotos, previos) => { if (!Array.isArray(previos)) throw new Error('sin previos'); hechos.push(p); return { respuesta: 'listo', hechas: [] }; },
    envioFondoPoner_() {}, envioFondoCerrar_() {}, ENVIO_FONDO_: null, spSalida_: (adm, o) => hechos.push('tarjeta:' + o.r.respuesta),
    SP_SALIDA_: null, AGENTE_CANAL_: '', AGENTE_TEXTO_: '', AGENTE_PEDIDO_: '' });
  c.iaColaPoner_({ email: 'a@x' }, 'revisa los ingresos', 'chat');
  c.iaColaRetomar();   // la cabeza no volvió (529 y Google 503): vuelve a mirar
  ok(hechos.length === 0 && JSON.parse(c.props.IA_COLA).length === 1, '6. sin cabeza todavía: el pedido sigue en la cola');
  c.iaColaRetomar();   // volvió (200)
  ok(hechos.join('|') === 'revisa los ingresos|tarjeta:listo' && JSON.parse(c.props.IA_COLA).length === 0, '6. volvió la cabeza: lo termina y deja la tarjeta (spSalida_)');
}
/* 8 · el límite de uso de la cuenta (22-dic-2026) */
{
  const LIM = [400, '{"type":"error","error":{"type":"invalid_request_error","message":"You have reached your specified API usage limits. You will regain access on 2027-01-01 at 00:00 UTC."}}'];
  const VUELVE = Date.parse('2027-01-01T00:00:00Z'), H = 3600000, adm = { email: 'a@x' };
  const armar = (directo, google, puesto) => {
    const c = caja({ directo, google: google || [[429, '{}']] }), avisos = [], hechos = [], palabras = [];
    c.mover(Date.parse('2026-12-23T02:26:00Z') - Date.parse('2026-12-03T10:00:00Z'));
    Object.assign(c, { agPrincipal_: () => adm, avisoPonerPuesto_: (a, tipo, d, id, o) => { avisos.push({ tipo, d, id, o }); return { puesto: puesto ? puesto() : true }; },
      adminsOp_: () => [adm], opAgente_: (a, p, canal, fotos, previos) => { if (!Array.isArray(previos)) throw new Error('sin previos'); const j = c.iaMensajes_(CUERPO).getResponseCode() === 200; hechos.push(p); return { respuesta: j ? 'listo' : c.IA_NO_PUDE_, hechas: [], sin_cerebro: j ? '' : 'nada' }; }, opFilas_: () => [], ENVIO_TARDE_: false, tardes: [],
      envioFondoPoner_: (l, tarde) => { palabras.push(l[0]); c.tardes.push(!!tarde); }, envioFondoCerrar_() {}, envioSinMarca_: t => t, ENVIO_FONDO_: null, spSalida_: (a, o) => hechos.push('tarjeta:' + o.r.respuesta), SP_SALIDA_: null, AGENTE_CANAL_: '', AGENTE_TEXTO_: '', AGENTE_PEDIDO_: '' });
    return Object.assign(c, { avisos, hechos, palabras, cola: () => JSON.parse(c.props.IA_COLA || '[]') });
  };
  ok(armar([LIM], [200]).iaMensajes_(CUERPO).peldano === 2, '8. límite de uso (400) → sube a Google como el saldo');
  let c = armar([LIM]);
  for (let i = 0; i < 6; i++) c.iaMensajes_(CUERPO);
  ok(c.IA_ULTIMO_.peldano === 3 && c.avisos.length === 1 && c.avisos[0].tipo === 'ia_limite' && c.avisos[0].d.vuelve === '31 de diciembre a las 18:00' && c.avisos[0].d.desde === '22 de diciembre a las 20:26', '8. sin respaldo → peldaño 3 y UN aviso con desde y hasta cuándo');
  const e = c.iaEscaleraEstado_();
  ok(/límite de uso/.test(e.motivo) && e.limite.vuelve === '2027-01-01T00:00:00.000Z' && !/You have|regain/.test(JSON.stringify(e)), '8. ia_escalera_estado dice el motivo y la fecha, sin el texto de la cuenta');
  c.iaColaPoner_(adm, 'revisa los ingresos', 'chat');
  ok(c.cola()[0].vuelve === VUELVE && c.esperas.pop() === 180, '8. la cola guarda la fecha de regreso y mira cada 3 h, no cada 15 min');
  c.mover(5 * 24 * H); c.iaColaRetomar();
  ok(c.cola().length === 1 && !c.hechos.length && c.avisos.length === 1, '8. a los 5 días sigue en la cola, sin otro aviso');
  c.mover(VUELVE - c.Date.now() - 30 * 60000); c.iaColaRetomar();
  ok(c.esperas.pop() === 32, '8. cerca del regreso mira justo al volver');
  c.uf_ = () => ({ getResponseCode: () => 200, getContentText: () => '{}' });
  c.mover(H); c.iaColaRetomar();
  ok(/^\(Este pedido es del 22 de diciembre[^\n]*\n\nrevisa los ingresos$/.test(c.hechos[0]) && c.tardes[0] && c.hechos[1] === 'tarjeta:listo' && !c.cola().length && c.palabras[0] === '', '8. al volver lo hace (no lo da por vencido) y un envío viejo pide su sí otra vez');
  ok(!c.iaLimiteActivo_() && !c.iaEscaleraEstado_().motivo, '8. Claude contestó: se acabó el episodio');
  c = armar([LIM, LIM, 200]); c.iaMensajes_(CUERPO); c.iaColaPoner_(adm, 'x', 'chat'); c.mover(1000); c.iaMensajes_(CUERPO); c.iaMensajes_(CUERPO);
  ok(!c.iaLimiteActivo_() && c.esperas.pop() === 1, '8. si Juan sube el límite, la primera respuesta suelta la cola en 1 min');
  c = armar([LIM, 200, LIM]); c.iaMensajes_(CUERPO); const d0 = JSON.parse(c.props.IA_LIMITE).desde; c.mover(H); c.iaMensajes_(CUERPO); const libre = !c.iaLimiteActivo_(); c.mover(H); c.iaMensajes_(CUERPO);
  ok(libre && c.iaLimiteActivo_().desde === d0 && c.avisos.length === 1, '8. el mismo «vuelve» es el mismo episodio: conserva desde y no avisa otra vez');
  c = armar([LIM, 200, [400, LIM[1].replace('2027-01-01', '2027-02-01')]]); c.iaMensajes_(CUERPO); c.mover(H); c.iaMensajes_(CUERPO); c.mover(H); c.iaMensajes_(CUERPO);
  ok(c.avisos.length === 2 && c.avisos[0].id !== c.avisos[1].id, '8. otra fecha de regreso, otro episodio y otro aviso');
  c = armar([LIM]); { const uf = c.uf_; c.uf_ = () => { c.uf_ = uf; c.mover(1000); c.iaMensajes_(CUERPO); c.mover(1000); return { getResponseCode: () => 200, getContentText: () => '{}' }; }; c.iaDirecto_(CUERPO, {}); }
  ok(!!c.iaLimiteActivo_(), '8. un 200 que salió antes de ver el límite no borra la marca');
  c = armar([LIM]); { const orig = c.candadoTomar_, esp = []; c.candadoTomar_ = (ms, o) => { esp.push(ms); return orig(ms, o); }; c.iaMensajes_(CUERPO); ok(esp.length && Math.max(...esp) <= 300, '8. dentro de una respuesta, el candado se espera 300 ms como mucho'); }
  let n = 0; c = armar([LIM], null, () => ++n > 1); c.iaMensajes_(CUERPO); c.iaMensajes_(CUERPO); c.mover(11 * 60000); c.iaMensajes_(CUERPO); c.iaMensajes_(CUERPO);
  ok(c.avisos.length === 2, '8. si el aviso no quedó puesto, se intenta otra vez a los 10 min y ya no más');
  c = armar([200, LIM]); c.iaColaPoner_(adm, 'revisa los ingresos', 'chat'); c.iaColaRetomar();
  ok(c.cola().length === 1 && c.cola()[0].vuelve === VUELVE && !c.hechos.some(x => /tarjeta/.test(x)), '8. si se cae a medias sin haber hecho nada, el pedido vuelve a la cola');
  c = armar([529]); c.iaColaPoner_(adm, 'x', 'chat'); c.mover(7 * H); c.uf_ = () => ({ getResponseCode: () => 200, getContentText: () => '{}' }); c.iaColaRetomar();
  ok(/quedó sin hacer/.test(c.hechos[0]), '8. en una caída corriente, a las 6 h vence como siempre');
  c = armar([LIM]); let puestos = 0; for (let i = 0; i < 30; i++) if (c.iaColaPoner_(adm, 'pedido ' + i, 'chat')) puestos++;
  ok(puestos === 25 && c.cola()[0].pedido === 'pedido 0', '8. llena, dice que no: nunca suelta en silencio uno prometido');
  c = armar([LIM]); puestos = 0; for (let i = 0; i < 30; i++) if (c.iaColaPoner_(adm, i + 'ñ'.repeat(1400), 'chat')) puestos++;
  ok(puestos > 0 && Buffer.byteLength(c.props.IA_COLA) <= 8500, '8. la cola nunca pasa del tamaño de una propiedad');
  ok(!c.iaLimiteLeer_(400, '{"error":{"message":"messages: field required"}}') && !c.iaLimiteLeer_(429, '{"error":{"message":"This request would exceed your rate limit"}}') && !c.iaLimiteLeer_(200, LIM[1]) && c.iaLimiteLeer_(400, 'You have reached your specified API usage limits.').vuelve === 0, '8. solo el límite de uso, no otro 400 ni el límite por minuto');

  /* 10 · la ejecución se corta: el pedido en curso no se pierde ni se repite */
  const MIN = 60000, corta = (hace) => { const x = armar([200]); x.iaColaPoner_(adm, 'revisa los ingresos', 'chat'); x.iaColaPoner_(adm, 'revisa las limpiezas', 'chat'); x.programado = [];
    const op = x.opAgente_; x.opAgente_ = () => { x.programado = x.esperas.slice(); if (hace) x.iaColaActua_('escribir_a_equipo', {}); x.congelada = x.congelada || { cola: x.props.IA_COLA, curso: x.props.IA_COLA_CURSO }; return { respuesta: '', hechas: [] }; };
    x.iaColaRetomar(); x.props.IA_COLA = x.congelada.cola; x.props.IA_COLA_CURSO = x.congelada.curso; x.IA_COLA_ACTUAL_ = ''; x.hechos.length = 0; x.opAgente_ = op; return x; };
  c = armar([200]); c.iaColaPoner_(adm, 'revisa los ingresos', 'chat'); c.iaColaRetomar();
  ok(!c.props.IA_COLA_CURSO && !c.cola().length && c.esperas.includes(32), '10. antes de empezar deja puesto el rescate; al terminar bien, no queda nada en curso');
  c = armar([200]); { let k = 0; const op = c.opAgente_; c.opAgente_ = (...a) => { k++; c.mover(3.5 * MIN); return op(...a); }; c.iaColaPoner_(adm, 'uno', 'chat'); c.iaColaPoner_(adm, 'dos', 'chat'); c.iaColaRetomar();
    ok(k === 1 && c.cola().length === 1 && c.esperas.pop() === 1, '10. pasados 3 min no empieza otro: sigue en 1 min en otra ejecución'); }
  { c = armar([LIM]); const ids = new Set(); for (let i = 0; i < 400; i++) { c.props.IA_COLA = '[]'; c.iaColaPoner_(adm, 'p' + i, 'chat'); ids.add(c.cola()[0].id); }
    ok(ids.size === 400, '10. dos pedidos del mismo instante nunca comparten id (el rescate tiraba uno)'); }
  c = corta(false); c.mover(5 * MIN); c.iaColaRetomar();
  ok(!c.hechos.length && c.cola().length === 1 && c.esperas.pop() >= 26, '10. mientras otra ejecución puede seguir con él, no se toca');
  c.mover(30 * MIN); c.iaColaRetomar();
  ok(c.hechos.filter(x => x === 'revisa los ingresos').length === 1 && c.hechos.includes('revisa las limpiezas') && !c.props.IA_COLA_CURSO, '10. si se cortó sin hacer nada, vuelve al frente y se hace');
  c = corta(true); c.mover(40 * MIN); c.iaColaRetomar();
  ok(!c.hechos.includes('revisa los ingresos') && /se cortó a medias.*No lo repito/.test(c.hechos[0]) && c.hechos.includes('revisa las limpiezas'), '10. si ya había hecho algo, no se repite: Juan lo sabe');
  c = armar([200]); c.IA_COLA_ACTUAL_ = 'lee'; let lanzo = false; try { c.iaColaActua_('escribir_a_equipo', {}); } catch (e) { lanzo = true; }
  ok(lanzo, '10. si no se puede anotar que va a hacer algo, la herramienta no corre');
  ok(/iaColaActua_\(nombre, inp\);[\s\S]{0,900}switch \(nombre\)/.test(leer('agente.js')), '10. agEjecutar_ lo anota antes de cualquier herramienta');
}
/* 9 · se cae a medias, en cualquier canal (el bucle de verdad, con dobles) */
{
  const AGE = leer('agente.js'), sacar = n => { const i = AGE.indexOf('function ' + n + '('); let d = 0, k = AGE.indexOf('{', i); for (; k < AGE.length; k++) { if (AGE[k] === '{') d++; else if (AGE[k] === '}' && !--d) break; } return AGE.slice(i, k + 1); };
  const adm = { email: 'a@x' }, uso = n => ({ stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't' + n, name: n, input: {} }] });
  /* o: { usos: herramientas antes de caerse, hace: las que dejan algo hecho, seguir, canal, texto, turno, fondo, voz, msgs } */
  const turno = o => {
    const c = caja({ directo: [529], google: [503] }), corridas = [], usos = (o.usos || []).slice();
    if (o.llena) c.props.IA_COLA = JSON.stringify(Array.from({ length: 25 }, (_, i) => ({ id: 'x' + i, email: 'a@x', pedido: 'p' + i, t: c.Date.now() })));
    Object.assign(c, { CFG: c.CFG || {}, AGENTE_PLAZO_: 0, AGENTE_PLAZO_PRIMERA_: false, AGENTE_MARGEN_VUELTA_: 0, AG_MS_: null, PETICION_T0_: 0, AGENTE_CANAL_: o.canal || 'app', AGENTE_TEXTO_: o.texto || 'revisa los ingresos de noviembre de Narama', AGENTE_PEDIDO_: '', AGENTE_PERMITIDAS_: o.permitidas || null, SEGUIR_TURNO_: null, PARA_ALMA_CANAL_: 'instruccion',
      ENVIO_TURNO_: o.turno || '', ENVIO_FONDO_: !!o.fondo, VOZID_FONDO_VOZ_: !!o.voz, VOZID_CANALES_: { llamada: 1 }, vozIdUltimaOtra_: () => o.otra || null, vozIdMarca_: (a, canal) => !!o.voz || canal === 'llamada', envioPalabrasTurno_: () => o.palabras || c.ENVIO_TURNO_,
      agHerrTarda_: () => 0, agMsHerr_() {}, agEjecutar_: (a, n, i, ctx) => { corridas.push(n); if ((o.hace || []).includes(n)) ctx.hechas.push({ tipo: n, resumen: 'le escribí a Flor' }); return { ok: true }; },
      claudeTools_: () => usos.length ? uso(usos.shift()) : (c.iaMensajes_(CUERPO), null), agCerrarTurno_: (a, f, ctx) => ({ respuesta: f, sin_cerebro: ctx.sinCerebro, hechas: ctx.hechas }) });
    vm.runInContext(sacar('opAgenteBucle_') + sacar('agModelo_'), c);
    const r = c.opAgenteBucle_(adm, 's', o.msgs || [{ role: 'user', content: [{ type: 'text', text: 'x' }] }], [], { hechas: o.hechas || [], llamadas: [] }, 0, !!o.seguir, false);
    return Object.assign(r, { cola: JSON.parse(c.props.IA_COLA || '[]'), c, corridas });
  };
  let r = turno({ usos: ['escribir_a_equipo'], hace: ['escribir_a_equipo'] });
  ok(!r.cola.length && r.sin_cerebro === 'hecho' && /YA se hizo.*le escribí a Flor/.test(r.respuesta) && /pídeme solo eso/.test(r.respuesta), '9.1 con algo hecho, si no se puede guardar el turno: dice qué se hizo y que revise si faltó algo');
  r = turno({ usos: ['escribir_a_equipo'], hace: ['escribir_a_equipo'], llena: true });
  ok(r.cola.length === 25 && /YA se hizo/.test(r.respuesta), '9.1 lo mismo con la cola llena');
  r = turno({ llena: true }); ok(r.respuesta === r.c.IA_SIN_CEREBRO_LLENA_, '9.1 cola llena y nada hecho: lo dice');
  r = turno({ usos: ['otra_que_actua'] });
  ok(!r.cola.length && r.sin_cerebro === 'hecho', '9.1 usó una herramienta que no es de leer (aunque no anotó nada), si no se puede guardar el turno: tampoco se guarda el pedido');
  r = turno({ usos: ['buscar_reservas'], turno: 'revisa los ingresos de noviembre de Narama' });
  ok(r.cola.length === 1 && r.respuesta === r.c.IA_SIN_CEREBRO_, '9.1 si solo leyó, sí se guarda');
  r = turno({ canal: 'segundo_plano', fondo: true, voz: true, turno: '¿Qué pasó con lo de Rosa Pérez?', texto: 'Mándale a Rosa que devuelva la tarjeta de la entrada' });
  ok(r.cola.length === 1 && r.respuesta === r.c.IA_SIN_CEREBRO_ && r.cola[0].juan === '¿Qué pasó con lo de Rosa Pérez?' && r.cola[0].voz === 1, '9.2 segundo plano: a la cola con las palabras de Juan (no las que escribió la voz)');
  r = turno({ canal: 'segundo_plano', fondo: true, seguir: true, turno: 'Escríbele a Flor que llego tarde', texto: 'Escríbele a Flor que llego tarde' });
  ok(r.cola.length === 1 && r.cola[0].juan === undefined, '9.2 seguir = true sin nada hecho: a la cola');
  r = turno({ canal: 'segundo_plano', fondo: true, seguir: true, hechas: [{ tipo: 'x', resumen: 'creé la tarea' }] });
  ok(!r.cola.length && /creé la tarea/.test(r.respuesta), '9.2 seguir = true con algo hecho antes del corte, si no se puede guardar el turno: no se guarda el pedido');
  r = turno({ canal: 'segundo_plano', texto: 'Pasó lo que me pediste vigilar: ahora avísale a Flor que ya llegó el paquete' });
  ok(r.cola.length === 1 && r.cola[0].juan === '', '9.2 sin palabras de Juan (una vigilancia): sin sí, lo que envíe queda en borrador');
  r = turno({ canal: 'instruccion', palabras: 'x', texto: 'Escríbele a Flor que ya llegó el paquete de toallas' });
  ok(r.cola[0].juan === '', '9.2 un issue público no son las palabras de Juan');
  r = turno({ canal: 'llamada', palabras: '¿Ya llegó Rosa Pérez al apartamento?', texto: 'Escríbele a Rosa Pérez que pase por la llave' });
  ok(r.cola[0].juan === '¿Ya llegó Rosa Pérez al apartamento?' && r.cola[0].voz === 1, '9.2 en la llamada también se guardan sus palabras');
  ok(!turno({ canal: 'llamada', otra: { estado: 'otra' }, texto: 'Escríbele a Rosa Pérez que pase por la llave' }).cola.length, '9.2 con una voz ajena hace poco, no se guarda');
  ok(!turno({ canal: 'llamada', permitidas: ['ver_proyecto'], texto: 'Escríbele a Rosa Pérez que pase por la llave' }).cola.length, '9.2 un turno con herramientas limitadas no pasa a la cola, que las tiene todas');
  r = turno({ turno: 'mira la foto y dime qué ves en la cocina', msgs: [{ role: 'user', content: [{ type: 'image', source: {} }, { type: 'text', text: 'x' }] }] });
  ok(!r.cola.length && r.respuesta === r.c.IA_SIN_CEREBRO_SUELTO_, '9.5 con fotos no se promete: que lo pida otra vez');
  const s = r.c.iaPedidoSuelto_;
  ok(['sí, hazlo', 'Mándaselo a Flor', 'haz lo mismo para el martes', 'dile eso a Flor cuando llegue al edificio', 'el segundo', 'cancélalo por favor ya'].every(t => s(t, '')) && s('el martes a las 10 de la mañana', '¿Cuándo la agendo?'), '9.5 lo que depende de lo anterior se reconoce');
  ok(['revisa los ingresos de noviembre de Narama', 'Escríbele a Flor que llego tarde', 'agenda una limpieza en Brunelo 1808 para el jueves', '¿cuántas reservas hay mañana?', 'revisa el calendario de Narama de esta semana'].every(t => !s(t, 'Listo, quedó.')) && !s('Escríbele a Flor que mañana llego una hora tarde al edificio y que me espere en recepción', '¿Algo más?'), '9.5 un pedido completo sí se guarda');
  ok(/sin_cerebro === 'cola'\)\) vozEnvioFallo_/.test(leer('voz.js')), '9.2 un envío confirmado que quedó en la cola no pide además repetirlo');
}
/* 7 */
{
  const otros = fs.readdirSync(DIR).filter(f => /\.js$/.test(f) && f !== 'ia.js').filter(f => /['"`]https:\/\/api\.anthropic\.com\/v1\/messages/.test(leer(f)));
  ok(!otros.length, '7. nadie llama a api.anthropic.com/v1/messages por fuera de ia.js' + (otros.length ? ' (usa iaMensajes_ en: ' + otros.join(', ') + ')' : ''));
  ok(/iaMensajes_\(cuerpo, \{ funcion:/.test(leer('agente.js')) && /if \(!j\) \{ final = iaSinCerebro_\(adm, ctx, msgs, \{ system: system, herr: [^\n]*\}\); break; \}/.test(leer('agente.js')), '7. el chat usa la escalera y, sin cabeza, el peldaño 3');
  const cod = leer('Código.js');
  ok(["case 'ia_escalera_estado'", "case 'ia_escalera_probar'"].every(a => cod.includes(a)), '7. el robot tiene ia_escalera_estado e ia_escalera_probar');
}

if (fallo) { console.log('::error::ia-escalera: hay fallos'); process.exit(1); }
console.log('ia-escalera: todo bien');

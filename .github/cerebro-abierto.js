/* El cerebro de respaldo con supervisores (Decisión 185; cerebroabierto.js, ia.js), con el código de verdad y dobles de internet, hojas y
   propiedades. Corre el bucle del chat con los dos Claude caídos:
   1. una pregunta que entra: la escribe un modelo abierto, la revisa el otro con dos guías del Consejo y sale con su aviso;
   2. la compuerta: qué preguntas y qué turnos no entran; 3. las herramientas: solo las del tema, y nada de un huésped sale;
   4. la revisión en código; 5. los supervisores; 6. solo lo comprobado; 7. topes, interruptor y fallas; 8. el robot;
   9. quitando cada protección, su caso cae.
   node .github/cerebro-abierto.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const sacar = (src, n) => { const i = src.indexOf('function ' + n + '('); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && !--d) break; } return src.slice(i, j + 1); };
const { armar } = require('./prompts-armados.js'), BASE = armar(DIR)._ctx;
const BUCLE = sacar(leer('agente.js'), 'opAgenteBucle_'), ABIERTO = leer('cerebroabierto.js'), JUAN = { email: 'juan@prueba.test', nombre: 'Juan', principal: true, tels: [] };
const P = '¿Cuánto va el gasto de Alma este mes?', GASTO = { ok: true, mes: '2026-12', gastado_hasta_hoy_usd: 123.45, proyeccion_fin_de_mes_usd: 160.2, lo_que_mas_pesa: [{ nombre: 'Anthropic', usd: 90.1 }] };
const BIEN = 'Este mes Alma va en US$123.45 y a este ritmo cierra en US$160.2.', LIMPIO = '{"hallazgos":[]}';
const grave = (g, q) => JSON.stringify({ hallazgos: [{ gravedad: g || 'ALTO', que: q || 'Confunde el gasto con la proyección', arreglo: 'Dilo bien' }] });
const usa = (n, a) => ({ tool_calls: [{ id: 'c1', type: 'function', function: { name: n, arguments: JSON.stringify(a || {}) } }] });

/* o.escribe: lo que dice quien escribe, vuelta por vuelta (texto, { tool_calls } o un código de error). o.supervisa: lo que dicen los supervisores,
   uno por llamada (el último se repite). o.cae: modelos que no contestan. */
function mundo(o) {
  o = Object.assign({ escribe: [usa('gasto_alma'), BIEN], supervisa: [LIMPIO], cae: [] }, o);
  const c = BASE, props = Object.assign({ ANTHROPIC_KEY: 'k' }, o.props), cache = {}, w = { c, props, tandas: [], herr: [], uso: [], recetas: 0 };
  let ahora = Date.parse('2026-12-23T18:00:00Z');
  const E = o.escribe.slice(), S = o.supervisa.slice(), sig = l => (l.length > 1 ? l.shift() : l[0]);
  c.Date = class extends Date { constructor(...a) { if (a.length) super(...a); else super(ahora); } static now() { return ahora; } };
  c.PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; }, getKeys: () => Object.keys(props) }) };
  const kc = { get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; }, putAll: m => Object.assign(cache, m), getAll: ks => { const r = {}; ks.forEach(k => { if (k in cache) r[k] = cache[k]; }); return r; }, removeAll: ks => ks.forEach(k => delete cache[k]) };
  c.CacheService = { getScriptCache: () => kc };
  c.ScriptApp = { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: () => ({ timeBased: () => ({ after: () => ({ create() {} }) }) }) };
  let src = ABIERTO; (o.quita || []).forEach(([a, b]) => { if (!src.includes(a)) throw new Error('no encontré: ' + a); src = src.replace(a, () => b); });
  vm.runInContext(src, c); vm.runInContext(BUCLE, c);
  Object.assign(c, {
    candadoTomar_: () => () => {}, Utilities: Object.assign({}, c.Utilities, { formatDate: (d, z, f) => { const s = new Date(new Date(d).getTime() - 6 * 3600000).toISOString(); return /HH/.test(f) ? s.slice(0, 16).replace('T', ' ') : s.slice(0, 10); } }),
    adminsOp_: () => [JUAN], agPrincipal_: () => JUAN, registrarUso_: u => w.uso.push(u), opFilas_: () => [], complLeer_: () => [], pendEncolar_() {}, vozIdUltimaOtra_: () => null, seguirEstadoGuardar_: () => 'sg1', iaColaEsperan_: () => [],
    leerTabla_: () => (o.sinReservas ? [] : [{ guest_first_name: 'Roberta', guest_last_name: 'Quintanal' }, { guest_first_name: 'Ana', guest_last_name: 'de los Santos' }]),
    epiSnapCache_: () => ({ props: [{ nombre: 'Narama 633' }, { nombre: 'Mónaco B7' }] }), cerConfig_: () => (o.sinCuenta ? null : { proyecto: 'p', email: 'x', llave: 'y' }), cerToken_: () => 'tok',
    agEjecutar_: (a, n, i) => { w.herr.push(n); if (o.lanza) throw new Error('hoja'); return o.dato || GASTO; },
    uf_: () => ({ getResponseCode: () => 529, getContentText: () => '{}' }),
    ufAll_: (L, canal) => {
      if (/anthropic/.test(L[0].url)) throw new Error('los supervisores no van por Claude');
      if (o.cupo) throw new Error(c.CUPO_RESERVA_ERROR_);
      const t = L.map(x => ({ url: x.url, canal, cuerpo: JSON.parse(x.payload) })); w.tandas.push(t); ahora += o.tarda || 1000;
      return t.map(x => {
        const sup = /Consejo de expertos/.test(x.cuerpo.messages[0].content), mal = o.cae.some(m => x.cuerpo.model.includes(m)), y = mal ? 503 : sup ? sig(S) : sig(E);
        const cod = typeof y === 'number' ? y : 200, msg = typeof y === 'string' ? { content: y } : y;
        return { getResponseCode: () => cod, getContentText: () => (cod === 200 ? JSON.stringify({ choices: [{ message: msg, finish_reason: 'stop' }], usage: { prompt_tokens: 1000, completion_tokens: 100 } }) : '{}') };
      });
    },
    IA_COLA_ACTUAL_: '', SEGUIR_TURNO_: null, ENVIO_FONDO_: false, ENVIO_TARDE_: '', AGENTE_PLAZO_: 0, PETICION_T0_: ahora, IA_ULTIMO_: null
  });
  w.cola = () => JSON.parse(props.IA_COLA || '[]');
  w.turno = (texto, t) => {
    t = t || {}; Object.assign(c, { AGENTE_CANAL_: t.canal || 'hub', AGENTE_TEXTO_: t.pedido || texto, AGENTE_PEDIDO_: '', ENVIO_TURNO_: texto, AGENTE_PERMITIDAS_: t.permitidas || null }, t.globales || {});
    w.ctx = Object.assign({ hechas: [], llamadas: [] }, t.ctx);
    const r = c.opAgenteBucle_(t.adm || JUAN, 'SISTEMA SECRETO', (t.antes || []).concat([{ role: 'user', content: (t.foto ? [{ type: 'image', source: {} }] : []).concat([{ type: 'text', text: texto }]) }]), c.agHerramientas_(), w.ctx, 0, false);
    Object.assign(c, { AGENTE_CANAL_: '', AGENTE_TEXTO_: '', ENVIO_TURNO_: '', AGENTE_PERMITIDAS_: null }); return r;
  };
  w.hoy = () => JSON.parse(props.IA_ABIERTO_HOY || '{}');
  w.salio = () => JSON.stringify(w.tandas);
  return w;
}
const corre = (o, texto, t) => { const w = mundo(o); w.r = w.turno(texto || P, t); return w; };
const FRASE = 'Te contesto con mi cerebro de respaldo: puede no estar perfecto.';
const alaCola = w => /mi inteligencia no responde/.test(w.r.respuesta) && w.cola().length === 1;

/* 1 */
{
  const w = corre({}, P, { antes: [{ role: 'user', content: 'La huésped Roberta llegó' }, { role: 'assistant', content: 'Anotado.' }] }), [a, b, s] = w.tandas;
  ok(w.r.respuesta === FRASE + '\n\n' + BIEN && !w.r.sin_cerebro && !w.cola().length && w.ctx.abierto, '1 · con los dos Claude caídos contesta el cerebro de respaldo, con su aviso, y nada queda en la cola');
  ok(w.tandas.length === 3 && a.length === 1 && /^deepseek-ai\//.test(a[0].cuerpo.model) && s.length === 2 && s.every(x => /^google\/gemma/.test(x.cuerpo.model)), '1 · escribe uno y lo revisan dos supervisores a la vez con el otro modelo');
  ok(/Mateo/.test(s[0].cuerpo.messages[0].content) && /Marta/.test(s[1].cuerpo.messages[0].content) && s.every(x => /123\.45/.test(x.cuerpo.messages[0].content)), '1 · cada supervisor con su guía del Consejo y con lo que devolvieron las herramientas');
  ok(!/SISTEMA SECRETO|Roberta|Anotado/.test(w.salio()) && w.tandas.every(t => t.every(x => x.cuerpo.messages.every(m => m.role !== 'system') && x.cuerpo.chat_template_kwargs.enable_thinking === false)), '1 · no ve la conversación ni el prompt de Alma; sin mensaje de sistema y sin pensar largo');
  ok(a[0].cuerpo.tools.map(t => t.function.name).sort().join() === 'cupo_google,gasto_alma' && w.herr.join() === 'gasto_alma' && b[0].cuerpo.messages[2].role === 'tool', '1 · solo recibe las herramientas de su tema');
  ok(w.uso.filter(u => /^Cerebro de respaldo/.test(u.funcion)).length === 4 && w.uso.filter(u => /^Cerebro de respaldo/.test(u.funcion)).every(u => u.usd > 0) && w.hoy().n === 4 && w.hoy().pasa === 1 && !/gasto|Alma/.test(props(w)), '1 · su gasto queda en IA_USO y los contadores, sin textos');
  ok(/if \(!ctx\.sinCerebro && !ctx\.abierto\) recetaAprender_/.test(leer('agente.js')), '1 · lo que contesta no se aprende como receta');
}
function props(w) { return w.props.IA_ABIERTO_HOY; }

/* 2 */
const g = mundo({}).c, HU = g.abiertoHuespedes_(), PR = ['Narama 633', 'Mónaco B7'], entra = t => { const r = g.abiertoPregunta_(t, HU, PR); return r.tema ? r.tema.id : 'no:' + r.motivo; };
[[P, 'gasto'], ['Dime cuánto gastamos de cupo hoy', 'gasto'], ['¿Cuál fue la ocupación de Narama 633 en octubre?', 'mes'], ['¿Cómo se hace el proceso de limpieza?', 'proceso'], ['Dame ideas para decorar una terraza pequeña', 'general'],
  ['¿Qué dijo la señora del 633?', 'no:tema'], ['Hola', 'no:tema'], ['¿Qué es lo que pasó ayer?', 'no:tema'], ['¿Cuánto gasto trae la reserva de mañana?', 'no:delicado'], ['Envíale el reporte del mes a la contadora', 'no:delicado'],
  ['Paga el gasto de la luz', 'no:delicado'], ['¿Cuánto gastó el huésped?', 'no:delicado'], ['Gasto de +502 5555 0101', 'no:delicado'], ['Mira el gasto de ana@prueba.test', 'no:delicado'], ['¿Cuánto gastó roberta?', 'no:huesped'],
  ['Gasto de HMX4Z9QK', 'no:huesped'], ['¿Cuánto gastó Eulogio este mes?', 'no:nombre'], ['Gasto\ndel mes', 'no:largo'], ['gasto '.repeat(60), 'no:largo']].forEach(([t, e]) => ok(entra(t) === e, '2 · «' + t.slice(0, 45).replace(/\n/g, ' ') + '» → ' + e + (entra(t) === e ? '' : ' (dio ' + entra(t) + ')')));
const NO = [['una llamada', { canal: 'llamada' }], ['el Modo calle', { canal: 'calle' }], ['un trabajo por detrás', { canal: 'segundo_plano' }], ['un pedido de una sesión', { canal: 'instruccion' }], ['quien no es administrador', { adm: { email: 'otro@prueba.test' } }],
  ['herramientas limitadas', { permitidas: ['gasto_alma'] }], ['una foto', { foto: 1 }], ['algo privado', { ctx: { privado: true } }], ['algo ya hecho', { ctx: { hechas: [{ tipo: 'x', resumen: 'y' }] } }], ['una nota que ese modelo no vería', { pedido: '(nota del caso)\n\n' + P }],
  ['un turno tardío', { globales: { ENVIO_TARDE_: 'x' } }], ['un pedido de la cola', { globales: { IA_COLA_ACTUAL_: 'lee' } }], ['un turno que ya va largo', { globales: { PETICION_T0_: Date.parse('2026-12-23T17:57:00Z') } }],
  ['un turno que ya actuó', { antes: [{ role: 'user', content: 'x' }, { role: 'assistant', content: [{ type: 'tool_use', id: 't', name: 'crear_tarea', input: {} }] }, { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't', content: 'ok' }] }] }]];
NO.forEach(([q, t]) => { const w = corre({}, P, t); ok(!w.tandas.length && !w.r.respuesta.includes(FRASE), '2 · ' + q + ' no llega al modelo abierto'); });
ok(alaCola(corre({}, '¿Quién llega mañana a Narama 633?')), '2 · lo que no entra sigue en la cola de siempre');
ok(!corre({ sinReservas: true }).tandas.length, '2 · sin poder comparar con las reservas, no entra');

/* 3 */
{
  let w = corre({ escribe: [usa('buscar_reservas', { texto: 'x' }), 'No tengo ese dato.'] }); ok(!w.herr.length && alaCola(w), '3 · una herramienta fuera de su tema no corre');
  w = corre({ escribe: [usa('gasto_alma', { confirmado: true }), 'x'] }); ok(!w.herr.length, '3 · ni una de su tema con «confirmado»');
  w = corre({ dato: { ok: true, huesped: 'Alguien', usd: 5 } }); ok(w.tandas.length === 1 && alaCola(w) && w.hoy().motivos.huesped === 1, '3 · si la herramienta trae un huésped, no sale nada más y va a la cola');
  w = corre({ dato: { ok: true, nota: 'lo pidió Roberta Quintanal', usd: 5 } }); ok(w.tandas.length === 1 && alaCola(w), '3 · tampoco con su nombre completo dentro de un texto');
  w = corre({ dato: Object.assign({ contacto: 'ana@prueba.test, +502 5555 0101' }, GASTO) }); ok(w.tandas.length === 3 && !/ana@|5555/.test(w.salio()), '3 · correos y teléfonos se quitan antes de mandarlo');
  ok(g.ABIERTO_TEMAS_.every(t => t.herr.every(h => g.HERR_LEE_.includes(h)) && t.guias.length === 2 && t.guias[0] !== t.guias[1] && t.guias.every(i => g.consejoMiembro_(i))), '3 · cada tema: herramientas de solo leer y dos guías distintas del Consejo');
}

ok(g.ABIERTO_TEMAS_.every(t => g.MODELO_ALMA_FUNCIONES_[t.funcion]) && !Object.keys(g.ABIERTO_ALCANZA_).length, '3 · cada tema con su función del Modelo Alma; ninguna está libre de supervisores');

/* 4 */
const F = [P, '2026-12-23', JSON.stringify(GASTO), '{"mes":"octubre de 2026","ocupacion":"85.4 %","ingreso_neto":"US$ 1,234.50","noches":26,"visto":"2026-10-15","nota":"tres noches","enlace":"https://hub.spacioam.com/x"}'], rev = t => g.abiertoRevisar_(t, F).join(' ');
[BIEN, 'Va en US$123.', 'La ocupación de octubre de 2026 fue 85.4 %, con 26 noches e ingreso de 1.234,50.', 'Se vio el 15 de octubre.', 'Son tres noches.', 'Hoy es 23 de diciembre.', 'Está en https://hub.spacioam.com/x.', 'Lo que más pesa es Anthropic.', 'No tengo ese dato.', '1. Gasto: 123.45\n2. Proyección: 160.2']
  .forEach(t => ok(!rev(t), '4 · se sostiene: «' + t.slice(0, 50).replace(/\n/g, ' ') + '» ' + rev(t)));
[['Va en US$125.', '125'], ['Va en US$123.457.', '123.457'], ['Fueron 15 noches.', '15'], ['Cerró en noviembre.', 'noviembre'], ['Se vio el 16 de octubre.', '16 de octubre'], ['Fue en 2025.', '2025'], ['Cierra el lunes.', 'lunes'], ['Son cinco noches.', '5'], ['Van dos mil dólares.', 'dos mil'],
  ['El dato lo dio Eulogio.', 'eulogio'], ['Mira https://otra.test/x', 'otra.test'], ['Ya envié el reporte.', 'envié'], ['El reporte quedó enviado.', 'quedó enviado'], ['Voy a revisarlo.', 'Voy a'], ['', 'vacía'], ['<|tool_calls|>', 'herramienta']]
  .forEach(([t, e]) => ok(rev(t).includes(e), '4 · no se sostiene: «' + t + '» ' + rev(t)));
{
  let w = corre({ escribe: [usa('gasto_alma'), 'Va en US$999.', BIEN] }); ok(w.r.respuesta.endsWith(BIEN) && w.tandas.length === 4 && /999/.test(JSON.stringify(w.tandas[2])) && w.hoy().corregidas === 1, '4 · una cifra inventada se corrige una vez, y luego pasan los supervisores');
  w = corre({ escribe: ['Alma va en US$123.45.'] }); ok(alaCola(w) && w.hoy().motivos['sin consultar'] === 1, '4 · sin consultar la herramienta no hay respuesta, aunque suene bien');
}

/* 5 */
{
  let w = corre({ supervisa: [grave(), LIMPIO, LIMPIO] }); ok(w.r.respuesta.includes(FRASE) && w.tandas.length === 5 && w.hoy().corregidas === 1, '5 · un hallazgo ALTO se corrige una vez y los supervisores miran otra vez');
  w = corre({ supervisa: [grave('CRÍTICO')] }); ok(alaCola(w) && !w.r.respuesta.includes('123') && w.tandas.length === 5 && w.hoy().motivos.supervisores === 1, '5 · si siguen sin aprobarla, no sale y va a la cola');
  w = corre({ supervisa: [grave('MEDIO')] }); ok(w.r.respuesta.includes(BIEN) && w.tandas.length === 3, '5 · lo MEDIO no la detiene: aquí no se busca que sea perfecta');
  w = corre({ supervisa: [LIMPIO, 503] }); ok(alaCola(w) && w.hoy().motivos['sin supervisión'] === 1, '5 · si un supervisor no contesta, no cuenta como «todo bien»');
  w = corre({ supervisa: ['Todo bien, Juan.'] }); ok(alaCola(w), '5 · ni si contesta fuera de su formato');
  w = corre({ quita: [['var ABIERTO_ALCANZA_ = {};', "var ABIERTO_ALCANZA_ = { herramientas: ['deepseek'] };"]] }); ok(w.r.respuesta.includes(BIEN) && w.tandas.length === 2, '5 · si ese modelo alcanza el mínimo de la función, basta la revisión en código');
  w = corre({ escribe: [500, usa('gasto_alma'), BIEN] }); const m = w.tandas.map(t => t[0].cuerpo.model.split('/')[0]); ok(w.r.respuesta.includes(BIEN) && m.join() === 'deepseek-ai,google,google,deepseek-ai', '5 · si uno no contesta escribe el otro, y nadie se revisa a sí mismo');
  w = corre({ cae: ['deepseek'] }); ok(alaCola(w), '5 · con uno caído no hay quién revise: a la cola');
}

/* 6 */
{
  const MIXTA = 'Alma va en US$123.45 este mes. El año pasado fueron US$999.';
  let w = corre({ escribe: [usa('gasto_alma'), MIXTA] }); ok(w.r.respuesta.startsWith('Te contesto con mi cerebro de respaldo. Esto es lo único que pude comprobar:\n\nAlma va en US$123.45 este mes.') && !/999/.test(w.r.respuesta) && w.cola().length === 1 && w.r.sin_cerebro === 'cola' && w.hoy().parcial === 1, '6 · corregida y todavía con algo sin respaldo: sale solo lo comprobado y el pedido espera en la cola');
  w = corre({ escribe: [usa('gasto_alma'), MIXTA], supervisa: [grave()] }); ok(alaCola(w) && !/123/.test(w.r.respuesta), '6 · lo comprobado también pasa por los supervisores');
  w = corre({ escribe: [usa('gasto_alma'), 'El total es US$999.'] }); ok(alaCola(w) && !/999/.test(w.r.respuesta), '6 · si nada se sostiene, no sale nada');
}

/* 7 */
{
  let w = corre({ props: { IA_ABIERTO: '0' } }); ok(!w.tandas.length && alaCola(w) && !w.props.IA_ABIERTO_HOY, '7 · IA_ABIERTO = 0 lo apaga y todo sigue como antes');
  w = corre({ props: { IA_ABIERTO_TOPE_DIA: '3' } }); ok(w.tandas.length === 2 && alaCola(w) && w.hoy().motivos.tope === 1, '7 · el tope del día para antes de pasarse');
  w = corre({ tarda: 40000 }); ok(w.tandas.length === 2 && alaCola(w) && w.hoy().motivos.tiempo === 1, '7 · pasado el tope de tiempo no empieza otra llamada');
  w = corre({ sinCuenta: true }); ok(!w.tandas.length && alaCola(w), '7 · sin la cuenta de Google, a la cola');
  w = corre({ cupo: true }); ok(alaCola(w), '7 · con el cupo de Google en reserva, a la cola sin caerse');
  w = corre({ lanza: true }); ok(alaCola(w), '7 · si la herramienta falla, a la cola');
}

/* 8 */
{
  let w = mundo({}), r = w.c.abiertoProbar_({ frase: '¿Cuánto gastamos este mes?', modelo: 'gemma' });
  ok(r.ok && r.estado === 'pasa' && r.escribio === 'gemma' && r.supervisores.length === 2 && !w.cola().length && !/gastamos/.test(JSON.stringify(w.props)), '8 · ia_abierto_probar corre el camino entero sin guardar la frase ni tocar la cola');
  ok(!w.c.abiertoProbar_({ frase: '¿Cuánto gastó roberta?' }).ok && !w.c.abiertoProbar_({ modelo: 'constructor' }).ok, '8 · con la misma compuerta y solo los modelos de la lista');
  for (let i = 0; i < 5; i++) r = w.c.abiertoProbar_({}); ok(!r.ok && /5 pruebas/.test(r.error), '8 · 5 por hora como mucho');
  const e = w.c.iaEscaleraEstado_().abierto; ok(e.encendido && e.configurado && e.tope_dia === 200 && e.hoy.n > 0 && !/gast[oa]mos|123/.test(JSON.stringify(e)), '8 · ia_escalera_estado dice cómo va, sin textos');
  ok(/case 'ia_abierto_probar': return json_\(abiertoProbar_\(body\)\)/.test(leer('Código.js')) && /nombre: 'IA_ABIERTO',/.test(leer('llaves.js')), '8 · el robot y el interruptor de Ajustes están conectados');
}

/* 9 · sin cada protección, su caso cae */
{
  const cae = (m, quita, f) => ok(f(quita), '9 · sin ' + m + ', esta prueba lo ve');
  cae('la lista de canales', [["!ABIERTO_CANALES_[AGENTE_CANAL_] || AGENTE_PLAZO_", 'false']], q => corre({ quita: q }, P, { canal: 'segundo_plano' }).tandas.length);
  cae('la revisión de quién pregunta', [['!adminsOp_().some(function (a) { return a.email === adm.email; })', 'false']], q => corre({ quita: q }, P, { adm: { email: 'otro@prueba.test' } }).tandas.length);
  cae('la compuerta de lo delicado', [['ABIERTO_NO_RE_.test(n) || ', '']], q => corre({ quita: q }, '¿Cuánto gasto trae la reserva de mañana?').tandas.length);
  cae('los nombres de las reservas', [['hu.palabras[x] || ', '']], q => corre({ quita: q }, '¿Cuánto gastó roberta?').tandas.length);
  cae('los nombres desconocidos', [["return { motivo: 'nombre' };", 'void 0;']], q => corre({ quita: q }, '¿Cuánto gastó Eulogio este mes?').tandas.length);
  cae('la lista de herramientas', [['cx.tema.herr.indexOf(f.name) < 0 || ', '']], q => corre({ quita: q, escribe: [usa('buscar_reservas', {}), 'x'] }).herr.length);
  cae('herrSoloLee_', [['|| !herrSoloLee_(f.name, inp)', '']], q => corre({ quita: q, escribe: [usa('gasto_alma', { confirmado: true }), 'x'] }).herr.length);
  cae('el freno a los datos de un huésped', [['abiertoLimpia_(res, cx.hu)', 'res']], q => /Alguien/.test(corre({ quita: q, dato: { ok: true, huesped: 'Alguien', usd: 5 } }).salio()));
  cae('la revisión en código', [['var fallas = abiertoRevisar_(texto, fuentes);', 'var fallas = [];']], q => /999/.test(corre({ quita: q, escribe: [usa('gasto_alma'), 'Va en US$999.'] }).r.respuesta));
  cae('los supervisores', [['if (abiertoAlcanza_(cx.tema.funcion, cx.escribe)) break;', 'break;']], q => /123/.test(corre({ quita: q, supervisa: [grave('CRÍTICO')] }).r.respuesta));
  cae('exigir que contesten los dos', [["if (!s.ok) return fin('no', 'sin supervisión');", '']], q => /123/.test(corre({ quita: q, supervisa: [LIMPIO, 503] }).r.respuesta));
  cae('el otro modelo de supervisor', [['cx.revisa = orden[i ? 0 : 1]', 'cx.revisa = orden[i]']], q => { const w = corre({ quita: q }); return w.tandas[2][0].cuerpo.model === w.tandas[0][0].cuerpo.model; });
  cae('el tope del día', [["throw new Error('abierto: tope')", 'void 0']], q => corre({ quita: q, props: { IA_ABIERTO_TOPE_DIA: '3' } }).tandas.length === 3);
  cae('el tope de tiempo', [["throw new Error('abierto: tiempo')", 'void 0']], q => corre({ quita: q, tarda: 40000 }).tandas.length === 3);
}
console.log(fallo ? 'cerebro-abierto: hay fallas' : 'cerebro-abierto: todo bien'); process.exit(fallo);

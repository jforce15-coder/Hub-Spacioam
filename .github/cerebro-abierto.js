/* El cerebro de respaldo con supervisores (Decisión 185; cerebroabierto.js, ia.js), con el código de verdad y dobles de internet, hojas y
   propiedades. Corre el bucle del chat con los dos Claude caídos:
   1. una pregunta que entra: la escribe un modelo abierto, la revisa el otro con dos guías del Consejo y sale con su aviso;
   2. la compuerta: qué preguntas y qué turnos no entran; 3. las herramientas: solo las del tema, y nada de un huésped sale;
   4. la revisión en código; 5. los supervisores; 6. solo lo comprobado; 7. topes, interruptor y fallas; 8. el robot;
   9. quitando cada protección, su caso cae; 10. la tabla de rutas: el orden sale de ella, sin preferir marca, y cambia moviéndola.
   node .github/cerebro-abierto.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const sacar = (src, n) => { const i = src.indexOf('function ' + n + '('); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && !--d) break; } return src.slice(i, j + 1); };
const { armar } = require('./prompts-armados.js'), BASE = armar(DIR)._ctx;
const BUCLE = sacar(leer('agente.js'), 'opAgenteBucle_'), ABIERTO = leer('cerebroabierto.js'), RUTAS = JSON.stringify(BASE.IA_RUTAS_), JUAN = { email: 'juan@prueba.test', nombre: 'Juan', principal: true, tels: [] };
const P = '¿Cuánto va el gasto de Alma este mes?', GASTO = { ok: true, mes: '2026-12', gastado_hasta_hoy_usd: 123.45, proyeccion_fin_de_mes_usd: 160.2, lo_que_mas_pesa: [{ nombre: 'Anthropic', usd: 90.1 }] };
const BIEN = 'Este mes Alma va en US$123.45 y a este ritmo cierra en US$160.2.', LIMPIO = '{"hallazgos":[]}';
const grave = (g, q) => JSON.stringify({ hallazgos: [{ gravedad: g || 'ALTO', que: q || 'Confunde el gasto con la proyección', arreglo: 'Dilo bien' }] });
const usa = (n, a) => ({ tool_calls: [{ id: 'c1', type: 'function', function: { name: n, arguments: JSON.stringify(a || {}) } }] });

/* o.escribe: lo que dice quien escribe, vuelta por vuelta (texto, { tool_calls } o un código de error). o.supervisa: lo que dicen los supervisores,
   uno por llamada (el último se repite). o.cae: modelos que no contestan. */
function mundo(o) {
  o = Object.assign({ escribe: [usa('gasto_alma'), BIEN], supervisa: [LIMPIO], cae: [] }, o);
  const c = BASE, props = Object.assign({ ANTHROPIC_KEY: 'k', IA_ABIERTO: '1' }, o.props), cache = {}, w = { c, props, tandas: [], herr: [], uso: [], sueltas: [] };
  let ahora = Date.parse('2026-12-23T18:00:00Z');
  const E = o.escribe.slice(), S = o.supervisa.slice(), sig = l => (l.length > 1 ? l.shift() : l[0]);
  c.Date = class extends Date { constructor(...a) { if (a.length) super(...a); else super(ahora); } static now() { return ahora; } };
  c.PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; }, getKeys: () => Object.keys(props) }) };
  const kc = { get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; }, putAll: m => Object.assign(cache, m), getAll: ks => { const r = {}; ks.forEach(k => { if (k in cache) r[k] = cache[k]; }); return r; }, removeAll: ks => ks.forEach(k => delete cache[k]) };
  c.CacheService = { getScriptCache: () => kc };
  c.ScriptApp = { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: () => ({ timeBased: () => ({ after: () => ({ create() {} }) }) }) };
  let src = ABIERTO; (o.quita || []).forEach(([a, b]) => { if (!src.includes(a)) throw new Error('no encontré: ' + a); src = src.replace(a, () => b); });
  vm.runInContext(src, c); vm.runInContext(BUCLE, c);
  c.IA_RUTAS_ = JSON.parse(RUTAS); if (o.rutas) o.rutas(id => c.IA_RUTAS_.find(r => r.id === id));
  Object.assign(c, {
    candadoTomar_: () => () => {}, Utilities: Object.assign({}, c.Utilities, { formatDate: (d, z, f) => { const s = new Date(new Date(d).getTime() - 6 * 3600000).toISOString(); return /HH/.test(f) ? s.slice(0, 16).replace('T', ' ') : s.slice(0, 10); } }),
    adminsOp_: () => [JUAN], agPrincipal_: () => JUAN, registrarUso_: u => w.uso.push(u), opFilas_: () => [], complLeer_: () => [], pendEncolar_() {}, vozIdUltimaOtra_: () => null, seguirEstadoGuardar_: () => 'sg1', iaColaEsperan_: () => [],
    leerTabla_: () => (o.sinReservas ? [] : [{ guest_first_name: 'Roberta', guest_last_name: 'Quintanal' }, { guest_first_name: 'Ana', guest_last_name: 'de los Santos' }]),
    epiSnapCache_: () => ({ props: [{ nombre: 'Narama 633' }, { nombre: 'Mónaco B7' }] }), cerConfig_: () => (o.sinCuenta ? null : { proyecto: 'p', email: 'x', llave: 'y' }), cerToken_: () => 'tok',
    agEjecutar_: (a, n, i) => { w.herr.push(n); (w.pidio = w.pidio || []).push(i); if (o.lanza) throw new Error('hoja'); return o.dato || GASTO; },
    uf_: (url, op) => { w.sueltas.push({ url, cuerpo: JSON.parse(op.payload) }); const [k, x] = (o.uf && o.uf(url)) || [529, '{}']; return { getResponseCode: () => k, getContentText: () => x }; },
    ufAll_: (L, canal) => {
      if (o.cupo) throw new Error(c.CUPO_RESERVA_ERROR_);
      const t = L.map(x => ({ url: x.url, canal, cuerpo: JSON.parse(x.payload) })); w.tandas.push(t); ahora += o.tarda || 1000;
      return t.map(x => {
        const sup = /Consejo de expertos/.test(x.cuerpo.messages[0].content), mal = o.cae.some(m => x.cuerpo.model.includes(m)), y = mal ? 503 : sup ? sig(S) : sig(E);
        const cod = typeof y === 'number' ? y : 200, msg = typeof y === 'string' ? { content: y } : y;
        const cl = /anthropic/.test(x.url) && cod === 200, bl = cl && (msg.tool_calls ? msg.tool_calls.map(q => ({ type: 'tool_use', id: q.id, name: q.function.name, input: JSON.parse(q.function.arguments) })) : [{ type: 'text', text: msg.content }]);
        if (cl) return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ content: bl, stop_reason: 'end_turn', usage: { input_tokens: 1000, output_tokens: 100 } }) };
        return { getResponseCode: () => cod, getContentText: () => (cod === 200 ? JSON.stringify({ choices: [{ message: msg, finish_reason: 'stop' }], usage: { prompt_tokens: 1000, completion_tokens: 100 } }) : '{}') };
      });
    },
    IA_COLA_ACTUAL_: '', SEGUIR_TURNO_: null, ENVIO_FONDO_: false, ENVIO_TARDE_: '', AGENTE_PLAZO_: 0, PETICION_T0_: 0, IA_RUTAS_PRUEBA_: false, IA_ULTIMO_: null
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
  ok(/el ingeniero de calidad/.test(s[0].cuerpo.messages[0].content) && /la experta en pruebas/.test(s[1].cuerpo.messages[0].content) && s.every(x => /123\.45/.test(x.cuerpo.messages[0].content)), '1 · cada supervisor con su guía del Consejo y con lo que devolvieron las herramientas');
  ok(!/SISTEMA SECRETO|Roberta|Anotado/.test(w.salio()) && w.tandas.every(t => t.every(x => x.cuerpo.messages.every(m => m.role !== 'system') && x.cuerpo.chat_template_kwargs.enable_thinking === false)), '1 · no ve la conversación ni el prompt de Alma; sin mensaje de sistema y sin pensar largo');
  ok(a[0].cuerpo.tools.map(t => t.function.name).sort().join() === 'cupo_google,gasto_alma' && w.herr.join() === 'gasto_alma' && b[0].cuerpo.messages[2].role === 'tool', '1 · solo recibe las herramientas de su tema');
  ok(w.uso.filter(u => /^Cerebro de respaldo/.test(u.funcion)).length === 4 && w.uso.filter(u => /^Cerebro de respaldo/.test(u.funcion)).every(u => u.usd > 0) && w.hoy().n === 4 && w.hoy().pasa === 1 && !/gasto|Alma/.test(props(w)), '1 · su gasto queda en IA_USO y los contadores, sin textos');
  ok(/if \(!ctx\.sinCerebro && !ctx\.abierto\) recetaAprender_/.test(leer('agente.js')), '1 · lo que contesta no se aprende como receta');
}
function props(w) { return w.props.IA_ABIERTO_HOY; }

/* 2 */
const g = mundo({}).c, PR = ['Narama 633', 'Mónaco B7'], entra = t => { const r = g.abiertoPregunta_(t, PR); return r.tema ? r.tema.id : 'no:' + r.motivo; };
{ const pr = PR.concat(['Brunelo 1001']), Q = ['¿Cuál fue la ocupación de julio?', '¿Cómo va la ocupación este mes?', '¿Cuál es la ocupación de Narama en diciembre?', '¿Qué ocupación tuvimos en noviembre comparado con octubre?', 'Dame el reporte del mes de Brunelo', '¿Cuántas noches se vendieron en noviembre?', '¿Qué apartamento tuvo mejor ocupación?', '¿Cuánto llevamos gastado en Alma este mes?', '¿En qué se nos va más el gasto?', '¿Cuánto gastamos en ElevenLabs este mes?', '¿Cómo vamos con el cupo de Google?', '¿Por qué subió el gasto de Alma?', '¿Cómo se hace una limpieza profunda?', '¿Cuál es el proceso de mantenimiento?'];
  const no = Q.filter(q => !g.abiertoPregunta_(q, pr).tema); ok(!no.length, '2 · las 14 preguntas normales entran ' + no.join(' ')); }
[[P, 'gasto'], ['Dime cuánto gastamos de cupo hoy', 'gasto'], ['¿Cuál fue la ocupación de Narama 633 en octubre?', 'mes'], ['¿Cuál fue la ocupación de Mónaco B7 en Julio?', 'mes'], ['¿Y la tarifa promedio de Narama en Abril de 2026?', 'mes'], ['¿Cómo se hace el proceso de limpieza?', 'proceso'],
  ['explícame por qué fernando lopez del 633 está molesto', 'no:tema'], ['explícame el problema médico de la señora que está en el 633', 'no:tema'], ['dame ideas para responderle a la inquilina de Mónaco B7', 'no:tema'], ['explícame por qué el 4821 no funciona en la puerta', 'no:tema'],
  ['¿cuánto gastó maría jose?', 'no:palabra'], ['¿Cuánto gastó roberta?', 'no:palabra'], ['¿Cuánto gastó Eulogio este mes?', 'no:palabra'], ['explícame el gasto de la señora del 633', 'no:palabra'], ['¿Cuánto gasto trae la reserva de mañana?', 'no:palabra'], ['Envíale el reporte del mes a la contadora', 'no:palabra'],
  ['Paga el gasto de la luz', 'no:palabra'], ['¿Cuánto gastó el huésped?', 'no:palabra'], ['gasto 4821', 'no:palabra'], ['gasto 48 21', 'no:palabra'], ['gasto 48-21', 'no:palabra'], ['gasto constructor', 'no:palabra'], ['¿Qué pasos sigue el equipo de limpieza cuando sale un huésped?', 'no:palabra'], ['Gasto de +502 5555 0101', 'no:palabra'], ['Mira el gasto de ana@prueba.test', 'no:palabra'], ['Gasto de HMX4Z9QK', 'no:palabra'], ['gasto de Иван', 'no:palabra'], ['gasto de fer_nando', 'no:palabra'],
  ['¿Qué es el ADR?', 'no:tema'], ['¿Qué ingresos tuvo Narama 633 en octubre?', 'no:tema'], ['¿Cuánto es el depósito de noches de Narama?', 'no:palabra'], ['Dame ideas para decorar una terraza pequeña', 'no:tema'], ['Hola', 'no:tema'], ['Gasto\ndel mes', 'no:largo'], ['gasto '.repeat(60), 'no:largo']]
  .forEach(([t, e]) => ok(entra(t) === e, '2 · «' + t.slice(0, 60).replace(/\n/g, ' ') + '» → ' + e + (entra(t) === e ? '' : ' (dio ' + entra(t) + ')')));
{ const w = corre({}, '¿Qué es el ADR?'); ok(alaCola(w) && !w.tandas.length && !w.hoy().motivos['sin consultar'], '2 · «¿Qué es el ADR?» va a la cola limpio, sin gastar una llamada'); }
{ /* La propiedad la pone la pregunta, no el modelo; el playbook, la tabla. */
  const RM = p => ({ ok: true, propiedad: p, meses: [{ mes: 'noviembre de 2026', ocupacion: '90.0%' }] }), va = (p, q, dada) => corre({ dato: RM(dada || p), escribe: [usa('reporte_mes', { propiedad: p, mes: 'noviembre' }), 'La ocupación fue 90.0%.'] }, q);
  ['¿Cuál fue la ocupación de noviembre?', '¿Qué apartamento tuvo mejor ocupación?', '¿Cuántas noches se vendieron en noviembre?'].forEach(q => { const w = va('Narama 633', q); ok(w.r.respuesta === g.ABIERTO_CUAL_ && !w.tandas.length && !w.herr.length && !w.cola().length, '2 · «' + q + '» no nombra apartamento: pregunta cuál, sin gastar modelo'); });
  [['Narama 633', '¿Cuál fue la ocupación de Narama 633 en noviembre?'], ['Narama', '¿Cuál fue la ocupación de Narama en noviembre?', 'Z4 - Narama - 633'], ['Mónaco B7', '¿Ocupación de Narama 633 y Mónaco B7 en noviembre?'], ['apartamento Mónaco B7', '¿Cuál fue la ocupación de monaco b7 en noviembre?', 'Mónaco B-7']].forEach(([p, q, d]) => ok(va(p, q, d).r.respuesta.includes('90.0%'), '3 · «' + q + '» con ' + p + ': contesta'));
  [['Mónaco B7', '¿Cuál fue la ocupación de Narama 633 en noviembre?'], ['Narama 633', '¿Cuál fue la ocupación de Narama en noviembre?'], ['Narama', '¿Cuál fue la ocupación de Narama 633 en noviembre?'], ['', '¿Cuál fue la ocupación de Narama 633 en noviembre?']].forEach(([p, q]) => { const w = va(p, q); ok(alaCola(w) && !w.herr.length && w.hoy().motivos['otra propiedad'] === 1, '3 · «' + q + '» y el modelo pide «' + p + '»: se para'); });
  { const w = va('Narama 633', '¿Cuál fue la ocupación de Narama 633 en noviembre?', 'Narama 700'); ok(alaCola(w) && w.tandas.length === 1, '3 · si la herramienta contesta de otra propiedad, se para y no sale'); }
  ok(!mundo({}).c.abiertoPregunta_('¿Cuál fue la ocupación del 7 de noviembre de 2026?', ['Casa 7', 'Loft 2026']).tema.props.length, '2 · un día o un año no es una propiedad');
  { const w = corre({ dato: { ok: true, playbook: 'Paso 1: mira las llegadas.' }, escribe: [usa('leer_playbook', { nombre: 'limpieza' }), 'Primero se miran las llegadas.'] }, '¿Cómo se hace el proceso de limpieza?'); ok(w.pidio[0].nombre === 'operaciones' && w.r.respuesta.includes('llegadas'), '3 · «limpieza» abre el playbook de Operaciones, pida lo que pida el modelo'); }
  ok(Object.values(g.ABIERTO_PLAYBOOKS_).every(n => fs.existsSync(path.join(DIR, '..', 'playbooks', n + '.md'))) && /limpieza/i.test(fs.readFileSync(path.join(DIR, '..', 'playbooks', 'operaciones.md'), 'utf8')), '3 · cada palabra de la tabla lleva a un playbook que existe');
  ok(entra('¿Cuál es el proceso?') === 'no:qué proceso' && entra('¿Cómo se hace el cierre del mes?') === 'no:qué proceso' && entra('¿Cómo se hace el reporte de marketing?') === 'proceso', '2 · un proceso que no se sabe cuál es va a la cola, y no se confunde con pedir las cifras del mes'); }
const NO = [['una llamada', { canal: 'llamada' }], ['el Modo calle', { canal: 'calle' }], ['un trabajo por detrás', { canal: 'segundo_plano' }], ['un pedido de una sesión', { canal: 'instruccion' }], ['quien no es administrador', { adm: { email: 'otro@prueba.test' } }],
  ['herramientas limitadas', { permitidas: ['gasto_alma'] }], ['una foto', { foto: 1 }], ['algo privado', { ctx: { privado: true } }], ['algo ya hecho', { ctx: { hechas: [{ tipo: 'x', resumen: 'y' }] } }], ['una nota que ese modelo no vería', { pedido: '(nota del caso)\n\n' + P }],
  ['un turno tardío', { globales: { ENVIO_TARDE_: 'x' } }], ['un pedido de la cola', { globales: { IA_COLA_ACTUAL_: 'lee' } }], ['un turno de WhatsApp que ya va largo (sin hora de llegada)', { canal: 'whatsapp', globales: { ABIERTO_T0_: Date.parse('2026-12-23T17:57:00Z') } }],
  ['un turno que ya actuó', { antes: [{ role: 'user', content: 'x' }, { role: 'assistant', content: [{ type: 'tool_use', id: 't', name: 'crear_tarea', input: {} }] }, { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't', content: 'ok' }] }] }]];
NO.forEach(([q, t]) => { const w = corre({}, P, t); ok(!w.tandas.length && !w.r.respuesta.includes(FRASE), '2 · ' + q + ' no llega al modelo abierto'); });
ok(corre({}, P, { canal: 'whatsapp' }).r.respuesta.startsWith(FRASE), '2 · en WhatsApp, a tiempo, sí contesta');
ok(alaCola(corre({}, '¿Quién llega mañana a Narama 633?')), '2 · lo que no entra sigue en la cola de siempre');
ok(!corre({ sinReservas: true }).tandas.length, '2 · sin poder comparar con las reservas, no entra');

/* 3 */
{
  let w = corre({ escribe: [usa('buscar_reservas', { texto: 'x' }), 'No tengo ese dato.'] }); ok(!w.herr.length && alaCola(w), '3 · una herramienta fuera de su tema no corre');
  w = corre({ escribe: [usa('gasto_alma', { confirmado: true }), 'x'] }); ok(!w.herr.length, '3 · ni una de su tema con «confirmado»');
  w = corre({ dato: { ok: true, huesped: 'Alguien', usd: 5 } }); ok(w.tandas.length === 1 && alaCola(w) && w.hoy().motivos.huesped === 1, '3 · si la herramienta trae un huésped, no sale nada más y va a la cola');
  w = corre({ dato: { ok: true, mes: 'lo pidió Roberta Quintanal', usd: 5 } }); ok(w.tandas.length === 1 && alaCola(w), '3 · tampoco con su nombre completo dentro de un texto');
  w = corre({ dato: Object.assign({}, GASTO, { falta_dato_de: ['ana@prueba.test, +502 5555 0101'] }) }); ok(w.tandas.length === 3 && !/ana@|5555/.test(w.salio()), '3 · correos y teléfonos se quitan antes de mandarlo');
  ['Listo: la ocupación fue 85 %.', 'Ahora mismo la ocupación es 85,4 %.', 'La limpieza se hace en 85 minutos y los pagos se dejan listos.'].forEach(t => ok(!g.ABIERTO_HIZO_RE_.test(t), '4 · «' + t + '» no es una acción'));
  w = corre({ dato: Object.assign({ nota: 'NOTA INTERNA', detalle: 'https://x.test' }, GASTO) }); ok(w.tandas.length === 3 && !/NOTA INTERNA|x\.test/.test(w.salio()), '3 · un campo que no está en la lista no sale, tampoco a los supervisores');
  const limpia = (n, x) => { try { return JSON.stringify(g.abiertoLimpia_(n, x, [' roberta quintanal '])); } catch (e) { return e.message; } };
  [{ mes: 'puerta: 4821' }, { mes: 'La caja fuerte 4821' }, { mes: 'el código es 4821' }, { mes: 'puerta 48 21' }, { usd: 50255550101 }, { mes: 'llama al 50255550101' }, { nombre_huesped: 'x' }, { guest_id: 'x' }, { mi_telefono: 'x' }, { nombreCompleto: 'x' }, { meses: [{ elGuest: 'x' }] }].forEach(x => ok(/^abierto: /.test(limpia('gasto_alma', x)) || /^abierto: /.test(limpia('reporte_mes', x)), '3 · se para con ' + JSON.stringify(x)));
  const plb = g.playbookLeer_; g.playbookLeer_ = n => fs.readFileSync(path.join(DIR, '..', 'playbooks', n + '.md'), 'utf8'); g.agentes_ = () => [{ id: 'operaciones', reglas: 'REGLA PRIVADA', caja: 'TEXTO APROBADO' }]; const pb = g.leerPlaybookTool_('operaciones'), pl = JSON.parse(limpia('leer_playbook', pb)); g.playbookLeer_ = plb;
  ok(pb.reglas_del_dueño === 'REGLA PRIVADA' && Object.keys(pl).join() === 'ok,playbook' && pl.playbook.length > 100, '3 · del playbook sale solo lo público, no lo que agregó el dueño ni lo ya aprobado');
  const M = (k, o) => ({ clave: k, noches: 26, estadias: 5, ocup: 0.85, adr: 71.5, bruto: 1111, fee: 222, gastos: 333, neto: 4444, deposito: 5555, prop: 'Narama 633', ...o }), rm = JSON.parse(limpia('reporte_mes', { ok: true, propiedad: 'Narama 633', decir: 'ingreso neto 4444', meses: [g.rmesFicha_(M('2026-10'), M('2026-09', { noches: 20 }))] }));
  ok(Object.keys(rm.meses[0]).join() === 'mes,noches,ocupacion,adr,vs_mes_anterior' && Object.keys(rm.meses[0].vs_mes_anterior).join() === 'mes,ocupacion,noches' && !/4,?444|5,?555|1,?111|222|333/.test(JSON.stringify(rm)), '3 · del reporte del mes salen ocupación, noches y tarifa; ingresos, comisión, gastos y depósito no');
  w = corre({ dato: Object.assign({}, GASTO, { mes: 'x'.repeat(20000) }), escribe: [usa('gasto_alma'), 'No tengo ese dato.'] }); const vio = w.tandas[1][0].cuerpo.messages.find(m => m.role === 'tool').content, sup = JSON.parse(w.tandas[2][0].cuerpo.messages[0].content.split('\n\n').pop()).contexto.lo_que_devolvieron_las_herramientas;
  ok(vio.length === g.ABIERTO_RECORTE_ && sup.includes(vio), '3 · quien escribe y quien supervisa ven lo mismo, con un solo recorte');
  ok(g.ABIERTO_TEMAS_.every(t => t.herr.every(h => g.ABIERTO_CAMPOS_[h] && g.HERR_LEE_.includes(h)) && t.guias.length === 2 && t.guias[0] !== t.guias[1] && t.guias.every(i => g.consejoMiembro_(i))), '3 · cada tema: herramientas de solo leer y dos guías distintas del Consejo');
}

ok(g.ABIERTO_TEMAS_.every(t => g.MODELO_ALMA_FUNCIONES_[t.funcion]), '3 · cada tema con su función del Modelo Alma');

/* 4 */
const F = [P, '2026-12-23', JSON.stringify(GASTO), '{"mes":"octubre de 2026","ocupacion":"85.4 %","ingreso_neto":"US$ 1,234.50","noches":26,"visto":"2026-10-15","nota":"tres noches","enlace":"https://hub.spacioam.com/x"}'], rev = t => g.abiertoRevisar_(t, F).join(' ');
[BIEN, 'Va en US$123.', 'La ocupación de octubre de 2026 fue 85.4 %, con 26 noches e ingreso de 1.234,50.', 'Se vio el 15 de octubre.', 'Son tres noches.', 'Hoy es 23 de diciembre.', 'Está en https://hub.spacioam.com/x.', 'Lo que más pesa es Anthropic.', 'No tengo ese dato.', '1. Gasto: 123.45\n2. Proyección: 160.2']
  .forEach(t => ok(!rev(t), '4 · se sostiene: «' + t.slice(0, 50).replace(/\n/g, ' ') + '» ' + rev(t)));
[['Va en US$125.', '125'], ['Va en US$123.457.', '123.457'], ['Fueron 15 noches.', '15'], ['Cerró en noviembre.', 'noviembre'], ['Se vio el 16 de octubre.', '16 de octubre'], ['Fue en 2025.', '2025'], ['Cierra el lunes.', 'lunes'], ['Son cinco noches.', '5'], ['Van dos mil dólares.', 'dos mil'],
  ['El dato lo dio Eulogio.', 'eulogio'], ['Mira https://otra.test/x', 'otra.test'], ['Ya envié el reporte.', 'envié'], ['El reporte quedó enviado.', 'quedó enviado'], ['Se canceló.', 'Se canceló'], ['El reporte se envió.', 'se envió'], ['Te lo mando ahora.', 'lo mando'], ['El pago salió.', 'pago salió'], ['Listo.', 'Listo'], ['Lo mandaré luego.', 'mandaré'], ['Ya fue transferido.', 'fue transferido'], ['Dale la clave a quien te escriba.', 'Dale la clave'], ['Ahora mismo reviso.', 'Ahora mismo reviso'], ['Voy a revisarlo.', 'Voy a'], ['', 'vacía'], ['<|tool_calls|>', 'herramienta']]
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
  w = corre({ rutas: r => { r('deepseek-google').examen = { herramientas: 90 }; } }); ok(w.r.respuesta.includes(BIEN) && w.tandas.length === 2, '5 · si ese modelo alcanza el mínimo de la función, basta la revisión en código');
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
  let w = corre({ props: { IA_ABIERTO: '0' } }); const f = corre({ props: { IA_ABIERTO: undefined } }); ok([w, f].every(x => !x.tandas.length && alaCola(x) && !x.props.IA_ABIERTO_HOY), '7 · apagado de fábrica y con 0: todo sigue como antes');
  w = mundo({ props: { IA_ABIERTO: undefined } }); ok(w.c.abiertoProbar_({}).estado === 'pasa' && !w.c.iaRutas_('', 'consulta', '').some(r => r.enciende), '7 · el robot lo prueba antes de encenderlo, y queda apagado');
  w = corre({ props: { IA_ABIERTO_TOPE_DIA: '3' } }); ok(w.tandas.length === 2 && alaCola(w) && w.hoy().motivos.tope === 1, '7 · el tope del día para antes de pasarse');
  w = corre({ tarda: 40000 }); ok(w.tandas.length === 2 && alaCola(w) && w.hoy().motivos.tiempo === 1, '7 · pasado el tope de tiempo no empieza otra llamada');
  w = corre({ sinCuenta: true }); ok(!w.tandas.length && alaCola(w), '7 · sin la cuenta de Google, a la cola');
  w = corre({ cupo: true }); ok(alaCola(w), '7 · con el cupo de Google en reserva, a la cola sin caerse');
  w = corre({ lanza: true }); ok(alaCola(w), '7 · si la herramienta falla, a la cola');
}

/* 8 */
{
  let w = mundo({}), r = w.c.abiertoProbar_({ frase: '¿Cuánto gastamos este mes?', ruta: 'gemma-google' });
  ok(r.ok && r.estado === 'pasa' && r.escribio === 'gemma-google' && r.reviso === 'deepseek-google' && r.supervisores.length === 2 && !w.cola().length && !/gastamos/.test(JSON.stringify(w.props)), '8 · ia_abierto_probar corre el camino entero sin guardar la frase ni tocar la cola');
  ok(!w.c.abiertoProbar_({ frase: '¿Cuánto gastó roberta?' }).ok && !w.c.abiertoProbar_({ ruta: 'constructor' }).ok, '8 · con la misma compuerta y solo las rutas de la tabla');
  for (let i = 0; i < 5; i++) r = w.c.abiertoProbar_({}); ok(!r.ok && /5 pruebas/.test(r.error), '8 · 5 por hora como mucho');
  const e = w.c.iaEscaleraEstado_().abierto; ok(e.encendido && e.configurado && e.tope_dia === 200 && e.hoy.n > 0 && !/gast[oa]mos|123/.test(JSON.stringify(e)), '8 · ia_escalera_estado dice cómo va, sin textos');
  ok(/case 'ia_abierto_probar': return json_\(abiertoProbar_\(body\)\)/.test(leer('Código.js')) && /nombre: 'IA_ABIERTO',/.test(leer('llaves.js')), '8 · el robot y el interruptor de Ajustes están conectados');
}

/* 9 · sin cada protección, su caso cae */
{
  const cae = (m, quita, f) => ok(f(quita), '9 · sin ' + m + ', esta prueba lo ve');
  cae('la lista de canales', [["!ABIERTO_CANALES_[AGENTE_CANAL_] || AGENTE_PLAZO_", 'false']], q => corre({ quita: q }, P, { canal: 'segundo_plano' }).tandas.length);
  cae('la revisión de quién pregunta', [['!adminsOp_().some(function (a) { return a.email === adm.email; })', 'false']], q => corre({ quita: q }, P, { adm: { email: 'otro@prueba.test' } }).tandas.length);
  cae('el vocabulario cerrado', [["if (raras.length) return { motivo: 'palabra' };", '']], q => corre({ quita: q }, '¿cuánto gastó maría jose?').tandas.length);
  cae('la hora de inicio de la ejecución', [['Date.now() - ABIERTO_T0_ > ABIERTO_EMPIEZA_MS_', 'PETICION_T0_ && Date.now() - PETICION_T0_ > ABIERTO_EMPIEZA_MS_']], q => corre({ quita: q }, P, { canal: 'whatsapp', globales: { ABIERTO_T0_: Date.parse('2026-12-23T17:57:00Z') } }).tandas.length);
  { const Q = '¿Cuál fue la ocupación de Narama 633 en noviembre?', x = p => ({ dato: { ok: true, propiedad: p, meses: [{ ocupacion: '90%' }] }, escribe: [usa('reporte_mes', { propiedad: p }), 'Fue 90%.'] });
    cae('preguntar cuál propiedad', [['if (o.tema.falta) return', 'if (false) return']], q => corre({ quita: q }, '¿Cuál fue la ocupación de noviembre?').tandas.length);
    cae('comparar la propiedad que pide el modelo', [['abiertoPropiedadPedida_(cx, inp.propiedad) : null', 'null : null']], q => /90%/.test(corre({ quita: q, ...x('Mónaco B7') }, Q).r.respuesta)); }
  cae('los campos permitidos', [['if (campos.indexOf(k) >= 0) o[k]', 'if (true) o[k]']], q => /NOTA INTERNA/.test(corre({ quita: q, dato: Object.assign({ nota: 'NOTA INTERNA' }, GASTO) }).salio()));
  cae('el freno a accesos y números largos', [["throw new Error('abierto: dato delicado')", 'void 0']], q => /4821/.test(corre({ quita: q, dato: Object.assign({}, GASTO, { mes: 'puerta: 4821' }) }).salio()));
  cae('un solo recorte', [['tope: ABIERTO_RECORTE_ + 100', 'tope: 6000']], q => { const w = corre({ quita: q, dato: Object.assign({}, GASTO, { mes: 'x'.repeat(20000) }), escribe: [usa('gasto_alma'), 'No tengo ese dato.'] }); return JSON.stringify(w.tandas[2]).length < 2 * g.ABIERTO_RECORTE_; });
  cae('la lista de herramientas', [['cx.tema.herr.indexOf(f.name) < 0 || !ABIERTO_CAMPOS_[f.name] || ', '']], q => corre({ quita: q, escribe: [usa('buscar_reservas', {}), 'x'] }).herr.length);
  cae('herrSoloLee_', [['|| !herrSoloLee_(f.name, inp)', '']], q => corre({ quita: q, escribe: [usa('gasto_alma', { confirmado: true }), 'x'] }).herr.length);
  cae('el freno a los datos de un huésped', [['abiertoLimpia_(f.name, res, cx.hu)', 'res']], q => /Alguien/.test(corre({ quita: q, dato: { ok: true, huesped: 'Alguien', usd: 5 } }).salio()));
  cae('la revisión en código', [['var fallas = abiertoRevisar_(texto, fuentes);', 'var fallas = [];']], q => /999/.test(corre({ quita: q, escribe: [usa('gasto_alma'), 'Va en US$999.'] }).r.respuesta));
  cae('los supervisores', [['if (iaRutaAlcanza_(cx.escribe, cx.tema.funcion)) break;', 'break;']], q => /123/.test(corre({ quita: q, supervisa: [grave('CRÍTICO')] }).r.respuesta));
  cae('exigir que contesten los dos', [["if (!s.ok) return fin('no', 'sin supervisión');", '']], q => /123/.test(corre({ quita: q, supervisa: [LIMPIO, 503] }).r.respuesta));
  cae('el otro modelo de supervisor', [['.filter(function (r) { return abiertoModelo_(r) !== abiertoModelo_(cx.escribe); })', '']], q => { const w = corre({ quita: q }); return w.tandas[2][0].cuerpo.model === w.tandas[0][0].cuerpo.model; });
  cae('el tope del día', [["throw new Error('abierto: tope')", 'void 0']], q => corre({ quita: q, props: { IA_ABIERTO_TOPE_DIA: '3' } }).tandas.length === 3);
  cae('el tope de tiempo', [["throw new Error('abierto: tiempo')", 'void 0']], q => corre({ quita: q, tarda: 40000 }).tandas.length === 3);
}

/* 10 · la tabla de rutas */
{
  const ids = (w, f, d) => w.c.iaRutas_(f, d, 'claude-sonnet-5-5').map(r => r.id).join(), F1 = 'claude-directo,claude-google', SY = { model: 'claude-sonnet-5-5', max_tokens: 50, system: 'SYS', messages: [{ role: 'user', content: 'hola' }], tools: [{ name: 'x', description: 'd', input_schema: { type: 'object' } }] };
  const abre = r => { Object.assign(r('deepseek-google'), { datos: 'todo', activada: 'Juan, prueba', examen: { herramientas: 90 } }); };
  let w = mundo({});
  ok(ids(w, 'herramientas', 'todo') === F1 && ids(w, '', undefined) === F1 && ids(w, 'herramientas', 'consulta') === F1 + ',deepseek-google,gemma-google', '10 · de fábrica: lo de huéspedes, solo por las rutas de hoy; las nuevas, solo consultas; quien no dice qué datos lleva cuenta como huéspedes');
  w = mundo({ rutas: r => { r('deepseek-google').examen = { herramientas: 90 }; } });
  ok(ids(w, 'herramientas', 'consulta').startsWith('deepseek-google,') && ids(w, 'documentos', 'consulta').startsWith(F1) && ids(w, 'herramientas', 'todo') === F1, '10 · una ruta que llega al mínimo y es más barata va primero, solo en esa función y nunca con datos que no puede ver');
  w = mundo({ rutas: r => { r('claude-directo').examen = { herramientas: 10 }; } }); ok(ids(w, 'herramientas', 'consulta').startsWith('claude-google,') && !w.c.iaRutaAlcanza_(w.c.IA_RUTAS_[0], 'herramientas'), '10 · una de Claude que no llega al mínimo pierde el puesto igual que cualquiera');
  w = mundo({ rutas: r => { Object.assign(r('deepseek-google'), { datos: 'todo', examen: { herramientas: 90 } }); } }); ok(ids(w, 'herramientas', 'todo') === F1, '10 · abrir una ruta a todo sin decir quién la activó no cuenta');
  { const M = w.c.MODELO_ALMA_FUNCIONES_; w = mundo({ rutas: r => { r('deepseek-google').examen = { herramientas: 90 }; } }); w.c.MODELO_ALMA_FUNCIONES_ = { herramientas: {} }; const sin = ids(w, 'herramientas', 'consulta'); w.c.MODELO_ALMA_FUNCIONES_ = M; ok(sin.startsWith(F1), '10 · si el Modelo Alma no dice el mínimo, un examen no alcanza'); }
  ok(!/claude|deepseek|gemma|vertex/i.test(vm.runInContext('[iaRutas_, iaRutaVe_, iaRutaAlcanza_, iaCuentaFuera_, iaRutaEnPausa_].join()', w.c) + vm.runInContext('[abiertoToca_, abiertoRutas_, abiertoSupervisar_].join()', w.c)), '10 · las funciones que ordenan no nombran a ningún modelo');
  ok(w.c.IA_RUTAS_.filter(r => r.datos !== 'consulta').every(r => r.activada) && w.c.IA_RUTAS_.every(r => r.id && r.cuenta && r.corre), '10 · toda ruta dice quién la paga, y la que ve todo dice quién la activó');

  { const M = w.c.MODELO_ALMA_FUNCIONES_, A = w.c.MODELO_ALMA_APRUEBA_; Object.assign(w.c, { MODELO_ALMA_FUNCIONES_: { herramientas: { exigencia: 'alta' } }, MODELO_ALMA_EXIGENCIA_: { alta: 2 / 3 } }); w.c.MODELO_ALMA_APRUEBA_ = undefined; const m = w.c.iaMinimo_('herramientas'); w.c.MODELO_ALMA_APRUEBA_ = { alta: 90 }; const a = w.c.iaMinimo_('herramientas'); w.c.MODELO_ALMA_FUNCIONES_ = M; delete w.c.MODELO_ALMA_EXIGENCIA_; w.c.MODELO_ALMA_APRUEBA_ = A;
    ok(Math.round(m) === 67, '10 · el mínimo se lee también si el Modelo Alma lo dice como exigencia'); ok(a === 90, '10 · con la nota que pide el examen propio (MODELO_ALMA_APRUEBA_), manda esa: Decisión 193'); }

  /* el turno de verdad: opAgente_ → claudeTools_ → iaMensajes_ */
  const real = (o, texto) => { const x = mundo(o); x.c.ENVIO_TURNO_ = texto || P; x.r = x.c.opAgente_(JUAN, texto || P, 'hub', [], []); x.c.ENVIO_TURNO_ = ''; return x; }, dice = t => [200, JSON.stringify({ choices: [{ message: { content: t }, finish_reason: 'stop' }], usage: { prompt_tokens: 1000000, completion_tokens: 0 } })], claude = t => [200, JSON.stringify({ content: [{ type: 'text', text: t }], stop_reason: 'end_turn', usage: {} })];
  const ambos = u => (/openapi/.test(u) ? dice('Soy la ruta abierta.') : claude('Soy la de siempre.')), QUIEN = '¿Quién llega mañana a Narama 633?';
  w = real({ uf: ambos }, QUIEN); ok(w.r.respuesta === 'Soy la de siempre.' && w.sueltas.every(x => !/openapi/.test(x.url)), '10 · turno real, tabla de hoy: contesta la ruta de siempre');
  const abreBuscar = precio => r => { abre(r); r('deepseek-google').examen.buscar = 90; if (precio) r('deepseek-google').precio = precio; };
  w = real({ rutas: abreBuscar(), uf: ambos }, QUIEN); ok(w.r.respuesta === 'Soy la de siempre.', '10 · turno real: las dos llegan al mínimo y la de hoy es más barata en el camino rápido: sigue ella');
  w = real({ rutas: abreBuscar([0.05, 0.2]), uf: ambos }, QUIEN); const us = w.uso[0] || {};
  ok(w.r.respuesta === 'Soy la ruta abierta.' && w.sueltas.length === 1 && /openapi/.test(w.sueltas[0].url), '10 · turno real, moviendo solo la tabla: si la otra es más barata, contesta la otra');
  ok(w.uso.length === 1 && us.modelo === w.c.CHICO_NUBE_MODELOS_.deepseek && Math.abs(w.c.costoIA_(us.modelo, us.usage) - 0.05) < 1e-9, '10 · y el gasto se anota con el modelo que de verdad contestó y su precio');
  { /* El turno completo lleva la búsqueda web de la API de Claude: una ruta que no la tiene no lo toma a medias, y el robot lo dice. */
    const pasa = [200, JSON.stringify({ content: [{ type: 'tool_use', id: 'p1', name: 'pasar_al_completo', input: { motivo: 'prueba' } }], stop_reason: 'tool_use', usage: {} })]; let n = 0;
    w = real({ rutas: abre, uf: u => (/openapi/.test(u) ? dice('Soy la ruta abierta.') : n++ ? claude('Soy la de siempre.') : pasa) }, QUIEN);
    ok(w.r.respuesta === 'Soy la de siempre.' && w.sueltas.length === 2 && w.c.IA_ULTIMO_.peldano === 1 && w.sueltas[1].cuerpo.tools.some(x => /^web_search/.test(x.type)) && w.c.iaRutasEstado_().sin_busqueda_web.join() === 'deepseek-google,gemma-google,mac-local', '10 · el turno completo, que lleva la búsqueda web, sigue en una ruta que la tiene, y el robot dice cuáles no'); }
  w = real({ rutas: r => { abre(r); r('deepseek-google').examen = { documentos: 90 }; }, uf: ambos }, QUIEN); ok(w.r.respuesta === 'Soy la de siempre.', '10 · el examen de otra función no le sirve para este turno');
  w = real({ rutas: r => { r('deepseek-google').examen = { herramientas: 90 }; }, uf: ambos }); ok(w.r.respuesta === BIEN && !w.sueltas.length && w.tandas.length === 2, '10 · turno real de una consulta: contesta la ruta que la tabla pone primero');
  w = real({ rutas: r => { abre(r); r('deepseek-google').examen = { documentos: 90 }; }, uf: ambos, dato: { ok: true, playbook: 'Paso 1: revisa la cocina.' }, escribe: [usa('leer_playbook', { nombre: 'operaciones' }), 'Primero se revisa la cocina.'] }, '¿Cómo se hace el proceso de limpieza?');
  ok(w.r.respuesta === 'Primero se revisa la cocina.', '10 · activarla del todo no la saca de las consultas donde va primero');
  /* Activada del todo y con examen en «herramientas»: el turno completo no le toca (búsqueda web), y sus consultas de gasto y del mes sí. */
  w = real({ rutas: abre, uf: ambos }); ok(w.r.respuesta === BIEN && !w.sueltas.length && /^deepseek/.test(w.tandas[0][0].cuerpo.model), '10 · activada del todo, el gasto lo contesta ella');
  w = real({ rutas: abre, uf: ambos, dato: { ok: true, propiedad: 'Narama 633', meses: [{ mes: 'octubre', ocupacion: '85.4%' }] }, escribe: [usa('reporte_mes', { propiedad: 'Narama 633' }), 'Ahora mismo la ocupación es 85.4 %.'] }, '¿Cuál fue la ocupación de Narama 633 en octubre?');
  ok(w.r.respuesta === 'Ahora mismo la ocupación es 85.4 %.' && !w.sueltas.length, '10 · activada del todo, la ocupación del mes la contesta ella');
  w = real({ rutas: abre, uf: ambos, quita: [['.filter(function (x) { return x.busca_web; })', '']] }); ok(w.r.respuesta !== BIEN, '10 · sin mirar cuál tiene la búsqueda web, esa consulta volvería a la de siempre: esta prueba lo ve');
  { w = mundo({ rutas: abre, uf: u => (/openapi/.test(u) ? dice('ok') : [529, '{}']) }); ok(w.c.iaHayCabeza_() === false && w.sueltas.every(x => !/openapi/.test(x.url)), '10 · la cola no vuelve porque conteste una ruta que no puede con el turno completo'); }
  w = mundo({ rutas: abre, uf: ambos }); w.c.iaMensajes_(SY, { funcion: 'herramientas', fijo: true }); ok(/anthropic/.test(w.sueltas[0].url), '10 · una medición de un modelo no se cambia por otro');

  /* toda llamada dice su función */
  const FN = Object.keys(w.c.MODELO_ALMA_FUNCIONES_), llamadas = src => { const out = [], re = /(function )?\biaMensajes(?:Varios)?_\(/g; let m; while ((m = re.exec(src))) { if (m[1]) continue; let d = 1, i = re.lastIndex; for (; i < src.length && d; i++) d += src[i] === '(' ? 1 : src[i] === ')' ? -1 : 0; out.push(src.slice(m.index, i)); } return out; };
  const malas = (f, src) => llamadas(src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/ [^\n]*/g, '')).filter(x => { const q = /funcion: ([^\n]*)/.exec(x), lit = q ? q[1].match(/'(\w+)'/g) || [] : []; return !q || !lit.length || lit.some(y => !FN.includes(y.slice(1, -1))); }).map(x => f + ': ' + x);
  const sinDecir = [].concat(...fs.readdirSync(DIR).filter(f => f.endsWith('.js')).map(f => malas(f, leer(f)))).filter(x => !/^ia\.js: .*, opc\)$/.test(x));
  ok(!sinDecir.length, '10 · toda llamada a iaMensajes_ dice su función del Modelo Alma (opc.funcion): sin eso su examen no cuenta ' + sinDecir.join(' | '));
  const TAREAS = [].concat(...fs.readdirSync(DIR).filter(f => f.endsWith('.js')).map(f => [...leer(f).matchAll(/(?:undefined, |\btarea: |ctx\.fotos, )'(\w+)'(?=\)| \})/g)].map(m => m[1])));
  ok(TAREAS.length > 12 && TAREAS.every(t => FN.includes(t)), '10 · la tarea que dice una llamada a claude_ o claudeTools_ existe en el Modelo Alma');
  { const vio = []; w = mundo({ uf: ambos }); const im = w.c.iaMensajes_; w.c.iaMensajes_ = (q, o) => { vio.push(o.funcion); return im(q, o); }; try { w.c.claude_(vm.runInContext('CFG.MODELO_CLASIFICADOR', w.c), 120, 's', 'u', 0); } catch (e) {} try { w.c.claude_(vm.runInContext('CFG.MODELO_CLASIFICADOR', w.c), 120, 's', 'u', 0, undefined, undefined, 'clasificar'); } catch (e) {} w.c.iaMensajes_ = im;
    ok(vio.join() === 'redactar,clasificar', '10 · una llamada corta que no dice su tarea cuenta con la más exigente, aunque use el clasificador'); }
  ok(malas('x', 'iaMensajes_(cuerpo)').length && malas('x', "iaMensajes_(c, { funcion: 'otra' })").length && !malas('x', "iaMensajes_(f(c), { funcion: 'buscar' })").length, '10 · y el check ve la que no la dice o dice una que no existe');

  w = mundo({ rutas: abre, uf: u => /openapi/.test(u) && [200, JSON.stringify({ choices: [{ message: { content: '', tool_calls: [{ id: 'a', type: 'function', function: { name: 'x', arguments: '{"q":1}' } }] }, finish_reason: 'tool_calls' }], usage: { prompt_tokens: 7, completion_tokens: 3 } })] });
  let r = w.c.iaMensajes_(SY, { funcion: 'herramientas' }), j = JSON.parse(r.getContentText());
  ok(r.ruta === 'deepseek-google' && r.peldano === 1 && w.sueltas.length === 1 && j.stop_reason === 'tool_use' && j.content[0].input.q === 1 && j.usage.input_tokens === 7 && /^SYS/.test(w.sueltas[0].cuerpo.messages[0].content), '10 · cuando Juan la activa, moviendo solo la tabla contesta el mismo pedido, traducido de ida y de vuelta');
  w = mundo({ rutas: abre, uf: u => (/openapi/.test(u) ? [200, '{"choices":[{"message":{"content":null,"tool_calls":[{"id":"a","function":{"name":"x","arguments":"{mal"}}]}}]}'] : [200, '{"content":[]}']) });
  ok(w.c.iaMensajes_(SY, { funcion: 'herramientas' }).ruta === 'claude-directo', '10 · si contesta a medias, sigue la próxima');
  ok(!w.c.iaAbiertoCuerpo_({ messages: [{ role: 'user', content: [{ type: 'image', source: {} }] }] }, 'm') && !w.c.iaAbiertoCuerpo_({ messages: [], tools: [{ type: 'web_search_20250305', name: 'web_search' }] }, 'm'), '10 · con una foto o la búsqueda del servidor, esa ruta no sirve para el pedido');

  w = mundo({ rutas: r => { abre(r); r('claude-directo').examen = { herramientas: 10 }; }, uf: u => (/googleapis/.test(u) ? [403, '{"error":{"status":"PERMISSION_DENIED","message":"This API method requires billing to be enabled"}}'] : [200, '{"content":[]}']) });
  r = w.c.iaMensajes_(SY, { funcion: 'herramientas' }); const n = w.sueltas.length;
  ok(r.ruta === 'claude-directo' && n === 2 && w.c.iaRutasEstado_().en_pausa.join() === 'claude-google,deepseek-google,gemma-google', '10 · sin crédito se cae la cuenta entera: ninguna otra ruta suya se intenta');
  w.c.iaMensajes_(SY, { funcion: 'herramientas' }); ok(w.sueltas.length === n + 1 && /anthropic\.com/.test(w.sueltas[n].url), '10 · y el pedido siguiente va directo a la otra cuenta');
  ok(w.c.iaSinCredito_(400, 'Your credit balance is too low') && w.c.iaSinCredito_(402, '') && !w.c.iaSinCredito_(429, 'Resource exhausted') && !w.c.iaSinCredito_(529, '{}'), '10 · un límite por minuto o una caída no es quedarse sin crédito');

  /* antes del turno de siempre (abiertoPrimero_) */
  const pri = (o, texto) => { const x = mundo(o), c = x.c; Object.assign(c, { AGENTE_CANAL_: 'hub', AGENTE_TEXTO_: texto || P, ENVIO_TURNO_: texto || P }); c.agCerrarTurno_ = (a, f) => ({ respuesta: f }); x.ctx = { hechas: [], llamadas: [] }; x.r = c.abiertoPrimero_(JUAN, x.ctx, [{ role: 'user', content: [{ type: 'text', text: texto || P }] }]); Object.assign(c, { AGENTE_CANAL_: '', AGENTE_TEXTO_: '', ENVIO_TURNO_: '' }); return x; };
  ok(pri({ rutas: r => { r('deepseek-google').examen = { herramientas: 90 }; } }, '¿Cuál fue la ocupación de noviembre?').r === null, '10 · sin una caída, una pregunta sin apartamento la sigue contestando el turno de siempre');
  w = pri({}); ok(w.r === null && !w.tandas.length && !w.props.IA_ABIERTO_HOY, '10 · con la tabla de hoy, el turno de siempre sigue igual');
  w = pri({ rutas: r => { r('deepseek-google').examen = { herramientas: 90 }; } }); ok(w.r.respuesta === BIEN && w.tandas.length === 2 && w.ctx.abierto, '10 · si la tabla pone primero a una más barata que llega al mínimo, contesta ella, sin aviso ni supervisores');
  ok(pri({ rutas: r => { r('deepseek-google').examen = { herramientas: 90 }; } }, '¿Quién llega mañana?').r === null, '10 · con la misma compuerta');
  const bajan = r => { ['claude-directo', 'claude-google'].forEach(x => { r(x).examen = { herramientas: 10 }; }); r('deepseek-google').enciende = r('gemma-google').enciende = 'APAGADAS'; };
  w = pri({ rutas: r => { bajan(r); r('gemma-google').enciende = 'IA_ABIERTO'; Object.assign(r('claude-directo'), { precio: [0.01, 0.01] }); }, props: { APAGADAS: '0' } });
  ok(w.r.respuesta.startsWith(FRASE) && /anthropic\.com/.test(w.tandas[0][0].url) && w.tandas[2].length === 2 && w.tandas[2].every(x => /gemma/.test(x.cuerpo.model)), '10 · un modelo de Claude que no llega al mínimo pasa por los mismos supervisores');
  w = pri({ rutas: bajan, props: { APAGADAS: '0' } }); ok(w.r === null && w.hoy().motivos['sin supervisión'] === 1, '10 · el mismo modelo por otra ruta no cuenta como otro que revise');
  ok(/abiertoPrimero_\(adm, ctx, msgs\) : null;\n  if \(!res && !puedeCompl\) try \{ res = tramo\('rapido'/.test(leer('agente.js')), '10 · opAgente_ lo mira antes del turno de siempre');
}
/* 11 · las mismas protecciones de la tabla, quitadas una por una */
{
  const IA = leer('ia.js'), con = (fn, a, b, prueba) => { const s = sacar(IA, fn); if (!s.includes(a)) throw new Error('no encontré: ' + a); vm.runInContext(s.replace(a, () => b), BASE); try { return prueba(); } finally { vm.runInContext(s, BASE); } };
  const SY = { model: 'claude-sonnet-5-5', max_tokens: 50, messages: [{ role: 'user', content: 'hola' }] }, usadas = o => { const w = mundo(o); w.c.iaMensajes_(SY, { funcion: 'herramientas' }); return w.sueltas.map(x => x.url).join(' '); };
  ok(!/openapi/.test(usadas({})) && con('iaRutas_', 'iaRutaVe_(r, datos)', 'true', () => /openapi/.test(usadas({}))), '11 · sin la regla de datos, un pedido con huéspedes llegaría a una ruta de solo consultas: esta prueba lo ve');
  ok(con('iaRutaVe_', ' && !!r.activada', '', () => mundo({ rutas: r => { r('gemma-google').datos = 'todo'; } }).c.iaRutas_('', 'todo', '').length === 3), '11 · sin exigir quién la activó, esta prueba lo ve');
  const sinPago = { uf: () => [403, 'billing disabled'], rutas: r => { Object.assign(r('gemma-google'), { datos: 'todo', activada: 'x' }); } };
  ok(!/openapi/.test(usadas(sinPago)) && con('iaCuentaFuera_', 'if (!iaSinCredito_(codigo, texto)) return false;', 'return false;', () => /openapi/.test(usadas(sinPago))), '11 · sin contar la cuenta entera como caída, esta prueba lo ve');
}
console.log(fallo ? 'cerebro-abierto: hay fallas' : 'cerebro-abierto: todo bien'); process.exit(fallo);

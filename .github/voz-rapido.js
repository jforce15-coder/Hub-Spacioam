/* Prueba del camino rápido de la voz (apps-script/rapido.js, #498 T4) con dobles: sin Google, sin Anthropic, sin hojas.
   Corre el opAgente_ de verdad (agente.js) con una API de Claude de mentira que contesta según el modelo.
   1. Un pedido de leer en una llamada va al modelo rápido con SOLO herramientas de leer (y pasar_al_completo), sin
      temperatura y con esfuerzo bajo; contesta él y el de siempre no se llama. El cronómetro y IA_USO dicen qué modelo.
   2. Un pedido que escribe («escríbele…», «programa…», «cancela…») va directo al de siempre, con todas las herramientas.
   3. Si el rápido no puede (falla la API, pide pasar_al_completo, pide una herramienta que no tiene, dice que no sabe o
      que no puede, dice que algo quedó hecho, se niega), el turno pasa al de siempre desde el mismo pedido con lo que el
      rápido ya leyó (sin releerlo); una herramienta que no es de leer nunca corre. Fotos o pantalla: directo al de siempre.
   4. Con el interruptor apagado (VOZ_RAPIDO = 0) todo va por el de siempre. Desde el 5-dic-2026 (tipo de solicitud,
      solicitudtipo.js) el modo búsqueda vale también en el chat del Hub y WhatsApp; la familia y el segundo plano, no.
   5. Si el rápido gastó el plazo de la llamada, el de siempre no empieza otra vuelta: sigue en segundo plano. Una
      herramienta empieza solo si cabe lo que suele tardar; la secretaria tiene 15 s desde que llegó el pedido.
   6. Las herramientas del rápido existen y ninguna escribe; la decisión vive en un solo lugar; vozSecretaria_ lo enciende
      y lo apaga; el precio del modelo rápido está en la tabla.
   7. Jev decide el tipo de solicitud (#498 T5; 5-dic-2026), con una API de Jev de mentira: búsqueda con confianza alta →
      rápido; acción, información o charla → el de siempre; compuesta → el rápido ubica y el de siempre hace; con confianza
      baja, si falla, tarda o contesta raro → las reglas, y tras tardar o 3 fallos seguidos se apaga 10 min; sin JEV_KEY o
      con VOZ_JEV = 0 → las reglas sin llamarlo; Jev se pregunta ANTES que las reglas y, si dice búsqueda pero hay un verbo
      de hacer, es compuesta (nunca la cierra el rápido); a Jev va solo el pedido, sin teléfonos ni correos; la llave nunca
      sale en registros, traza ni respuestas.
   8. Rápido lento que sí contesta + cierre lento: la respuesta sale antes de 15 s y esfera, tema y tarjeta quedan para
      después (vozcierre.js, guardia 22-nov-2026); con tiempo de sobra o un pedido para Claudio, el cierre de siempre.
   9. Lo de antes del modelo (prep) con lecturas lentas: cada paso medido en prep_det; en una llamada los pasos de contexto
      no pasan de 3 s y los que ya se vieron lentos se saltan (prep < 3 s); en el chat corren todos (guardia 23-nov-2026).
   node .github/voz-rapido.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

const SONNET = 'claude-sonnet-4-6', RAPIDO = 'claude-haiku-5-5';
/* Las que escriben o mandan algo: ninguna puede estar en el camino rápido. */
const ESCRIBEN = ['cancelar_programados_reserva', 'crear_evento', 'mover_evento', 'cancelar_evento', 'preparar_uber', 'marcar_resuelta', 'enviar_a_huesped',
  'escribir_a_equipo', 'crear_tarea', 'cerrar_tarea', 'agendar_en_epi', 'cambiar_dato_propiedad', 'encargar_conversacion', 'cerrar_encargo', 'grow_crear_proyecto',
  'grow_mover_etapa', 'grow_agendar_visita', 'grow_presupuesto_pdf', 'grow_cuentas', 'actualizar_dato', 'recordar_en_propiedad', 'olvidar_memoria', 'mensaje_personal',
  'asignar_a_proyecto', 'cerrar_proyecto', 'programar_mensaje', 'cancelar_programado', 'musica', 'pedir_a_agente', 'enviar_archivo', 'unir_cambio',
  'ajustar_playbook', 'decidir_propuestas', 'responder_correo', 'enviar_correo', 'guardar_familia', 'dar_acceso_mi_ayudante', 'guardar_nota', 'vigilar',
  'dejar_de_vigilar', 'avisar_aterrizaje', 'buscar_reuniones', 'buscar_contacto', 'ver_proyecto'];

/* guion[modelo] = lista de respuestas (una por vuelta); una función recibe el cuerpo y devuelve la respuesta. */
function caja(o) {
  o = o || {};
  const props = Object.assign({ ANTHROPIC_KEY: 'k' }, o.props || {}), pedidos = [], usos = [], corridas = [], jevs = [], logs = [], cache = {};
  const jevGuion = (o.jev || []).slice(); let desfase = 0;
  /* El reloj: Jev de mentira puede «tardar» sumando milisegundos sin esperar de verdad. */
  const RealDate = Date;
  const FakeDate = function (...a) { return a.length ? new RealDate(...a) : new RealDate(RealDate.now() + desfase); };
  FakeDate.now = () => RealDate.now() + desfase; FakeDate.UTC = RealDate.UTC; FakeDate.parse = RealDate.parse; FakeDate.prototype = RealDate.prototype;
  /* Jev de mentira: { choice, confianza } · { http } · { raro } · { lanza } · { tarda: ms } (además de contestar). */
  const jevResp = (x) => {
    if (x.tarda) desfase += x.tarda;
    if (x.lanza) throw new Error('Address unavailable');
    if (x.http) return { getResponseCode: () => x.http, getContentText: () => '{"detail":"error"}' };
    if (x.raro) return { getResponseCode: () => 200, getContentText: () => (x.raro === 'json' ? '<html>' : JSON.stringify({ answers: { otra: {} } })) };
    const probs = { busqueda: 0, compuesta: 0, accion: 0, informacion: 0, charla: 0 }; probs[x.choice] = x.confianza;
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ model: 'jev-1.13.0', answers: { tipo: { type: 'choice', choice: x.choice, confidence: x.confianza, probabilities: probs } }, usage: { input_tokens: 180, output_tokens: 12 } }) };
  };
  const guion = { [RAPIDO]: (o.rapido || []).slice(), [SONNET]: (o.sonnet || [{ text: 'Respuesta del de siempre.' }]).slice() };
  const resp = (x, cuerpo) => {
    if (typeof x === 'function') x = x(cuerpo);
    if (x.http) return { getResponseCode: () => x.http, getContentText: () => '{"type":"error"}' };
    const content = (x.thinking ? [{ type: 'thinking', thinking: '', signature: 's' }] : []).concat(x.tools ? x.tools.map((t, i) => ({ type: 'tool_use', id: 'tu' + pedidos.length + i, name: t.name, input: t.input || {} })) : [{ type: 'text', text: x.text }]);
    const j = { content, stop_reason: x.stop || (x.tools ? 'tool_use' : 'end_turn'), usage: { input_tokens: 1000, output_tokens: 50 } };
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify(j) };
  };
  const ctx = {
    console: { log: (...a) => logs.push(a.join(' ')), warn: (...a) => logs.push(a.join(' ')), error: (...a) => logs.push(a.join(' ')) }, JSON, Math, String, Number, Object, Array, RegExp, Error, Date: FakeDate, isNaN, encodeURIComponent,
    CFG: { TZ: 'America/Guatemala', MODELO_REDACTOR: SONNET, MODELO_CLASIFICADOR: 'claude-haiku-4-5-20251001' },
    Utilities: { formatDate: (d, tz, f) => (f === 'yyyy-MM-dd' ? '2026-11-12' : 'jueves 12 nov 10:00'), DigestAlgorithm: { MD5: 'md5' },
      computeDigest: (a, t) => Array.from(require('crypto').createHash('md5').update(String(t)).digest()), base64EncodeWebSafe: (b) => Buffer.from(b.map((x) => x & 255)).toString('base64url') },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: (k) => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: (k) => { delete cache[k]; } }) },
    ahora_: () => new Date(),
    uf_: (url, op) => {
      if (/typesafe\.ai/.test(url)) { const cuerpo = JSON.parse(op.payload); jevs.push({ url, op, cuerpo }); return jevResp(jevGuion.length ? jevGuion.shift() : { choice: 'busqueda', confianza: 0.95 }); }
      const cuerpo = JSON.parse(op.payload); pedidos.push(cuerpo);
      const g = guion[cuerpo.model]; if (!g) throw new Error('modelo inesperado: ' + cuerpo.model);
      if (!g.length) return resp({ text: 'Fin.' }, cuerpo);
      return resp(g.shift(), cuerpo);
    },
    registrarUso_: (u) => usos.push(u),
    /* El turno de alrededor: nada de hojas ni de IA fuera de lo que se prueba. */
    recetaIntentar_: () => null, recetaAprender_: () => {}, instAgente_: () => null, weeboBloque_: () => '', adaptBloque_: () => '', encValores_: () => [],
    audienciaDe_: () => ({ tipo: 'principal' }), encargosTexto_: () => '', encargosPedidosTexto_: () => '', CALLE_REGLA_: 'calle',
    chatClasificarRegla_: () => '', microBloque_: () => '', cerebroHerramientas_: () => [],
    epiSnap_: () => ({ tareas: [], props: [], vendors: [], schedules: [] }), pendEncolar_: () => {},
    microSacarEtiqueta_: (t) => ({ texto: t, micro: '' }), claudeNivelSacarEtiqueta_: (t) => ({ texto: t, nivel: '' }), chatSacarEtiqueta_: (t) => ({ texto: t, esfera: 'Trabajo', subcategoria: '' }),
    vozSeguirGuardar_: () => 'seg-1', imgBloque_: () => null
  };
  vm.createContext(ctx);
  ['promptjson.js', 'recetas.js', 'escalar.js', 'ia.js', 'agente.js', 'rapido.js', 'solicitudtipo.js', 'episnap.js', 'temas.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx, { filename: f }));
  /* Después de cargar: estas viven en los archivos cargados y aquí van de mentira. */
  Object.assign(ctx, { recetaIntentar_: () => null, recetaAprender_: () => {}, secretariaPrompt_: () => '═══ ALMA ═══\nEres Alma, del equipo de Spacio AM.' });
  /* agEjecutar_ de mentira: lee sin tocar nada y cuenta lo que corre. Una de escribir deja una «hecha» (no debe correr en el rápido). */
  ctx.agEjecutar_ = (adm, nombre, inp, c) => {
    corridas.push(nombre);
    if (nombre === 'codigo_acceso') c.hechas.push({ tipo: 'consulta', resumen: 'Código · 9901' });
    if (ESCRIBEN.indexOf(nombre) >= 0) { c.hechas.push({ tipo: 'envio', resumen: 'escribió' }); return { ok: true }; }
    return { ok: true, reservas: [{ codigo: 'HM1', huesped: 'Ana Ruiz', entrada: '2026-11-12' }] };
  };
  const turno = (pedido, x) => {
    x = x || {};
    ctx.AGENTE_RAPIDO_ = x.voz !== false; ctx.AGENTE_PERMITIDAS_ = x.permitidas || null; ctx.SOL_MEMO_ = {};   // cada turno es otra ejecución
    ctx.AGENTE_PLAZO_ = x.plazo || 0; ctx.AG_MS_ = { antes: 0, ia: 0, n: 0, herr: 0, nh: 0, agente: 0, despues: 0 }; const ms = ctx.AG_MS_;
    let r; try { r = ctx.opAgente_({ email: 'juan@x.com', nombre: 'Juan', principal: true }, pedido, x.canal || 'llamada', x.fotos || [], []); }
    finally { ctx.AGENTE_RAPIDO_ = false; ctx.AG_USO_FUNCION_ = ''; ctx.AGENTE_PLAZO_ = 0; ctx.AG_MS_ = null; }
    return { r, ms };
  };
  return { X: ctx, pedidos, usos, corridas, turno, jevs, logs, cache, props, de: (m) => pedidos.filter((p) => p.model === m) };
}
const nombres = (p) => p.tools.map((t) => t.name || t.type);
const LEER = 'Verificar si Ana Ruiz ya llegó';

/* 1 · leer → rápido */
{ const c = caja({ rapido: [{ thinking: 1, tools: [{ name: 'buscar_reservas', input: { texto: 'Ana Ruiz' } }] }, { thinking: 1, text: 'Sí, Ana Ruiz llega hoy y ya tiene su registro completo.' }] });
  const { r, ms } = c.turno(LEER);
  const rp = c.de(RAPIDO);
  ok(rp.length === 2 && c.de(SONNET).length === 0, '1 · un pedido de leer lo contesta el modelo rápido (2 vueltas) y el de siempre no se llama');
  ok(r.respuesta === 'Sí, Ana Ruiz llega hoy y ya tiene su registro completo.', '1 · la respuesta del rápido es la del turno');
  const permitidas = c.X.VOZ_RAPIDO_HERR_.concat(['pasar_al_completo']);
  ok(rp.every((p) => nombres(p).every((n) => permitidas.indexOf(n) >= 0)) && nombres(rp[0]).indexOf('enviar_a_huesped') < 0 && nombres(rp[0]).indexOf('web_search') < 0,
    '1 · el rápido recibe solo herramientas de leer y pasar_al_completo: ' + nombres(rp[0]).join(', '));
  ok(rp.every((p) => !('temperature' in p) && p.output_config && p.output_config.effort === 'low'), '1 · el rápido va sin temperatura (le da 400) y con esfuerzo bajo');
  ok(rp[1].messages.some((m) => m.role === 'assistant' && Array.isArray(m.content) && m.content[0].type === 'thinking'), '1 · los bloques de pensamiento vuelven tal cual en la vuelta siguiente');
  /* El mismo pedido con el interruptor apagado: lo que recibe el de siempre. */
  const c0 = caja({ props: { VOZ_RAPIDO: '0' } }); c0.turno(LEER); const s0 = c0.de(SONNET)[0].system;
  /* Lo de este turno va al inicio del mensaje del turno, después de su nota (ahorro, #2002; agCuerpoCache_ en agente.js). */
  const turnoDe = (p) => { const m = p.messages.filter((x) => x.role === 'user' && Array.isArray(x.content) && !x.content.some((b) => b.type === 'tool_result')).pop(); const t = m && m.content[0].text || ''; return t.indexOf(c.X.AG_TURNO_NOTA_) === 0 ? JSON.parse(t.slice(c.X.AG_TURNO_NOTA_.length)).este_turno : null; };
  const t1 = turnoDe(rp[0]), t0 = turnoDe(c0.de(SONNET)[0]);
  ok(rp[0].system.length === 1 && s0.length === 1 && rp[0].system[0].text === s0[0].text && t1 && t1.camino_rapido && !t0.camino_rapido && JSON.stringify(Object.assign({}, t1, { camino_rapido: undefined })) === JSON.stringify(t0),
    '1 · el rápido recibe el mismo system de Alma (lo fijo igual, en JSON) y solo una línea más en este_turno: camino_rapido');
  ok(c.corridas.join() === 'buscar_reservas', '1 · corrió solo la lectura que pidió');
  ok(ms.via === 'rapido' && ms.modelo === RAPIDO && ms.rapido >= 0 && ms.n === 2 && ms.nh === 1, '1 · el cronómetro dice que contestó el rápido: ' + JSON.stringify({ via: ms.via, modelo: ms.modelo, n: ms.n, nh: ms.nh }));
  ok(c.usos.length === 2 && c.usos.every((u) => u.modelo === RAPIDO && u.funcion === 'Voz · camino rápido'), '1 · IA_USO registra el modelo rápido como «Voz · camino rápido»');
}

/* 2 · escribir → el de siempre (acción); o primero buscar y luego el de siempre (compuesta, 5-dic-2026) */
['Escríbele a Ana Ruiz que su código ya está en el chat', 'Programa un mensaje a Recepción Brunelo para mañana a las 8',
  'Avísale a Lucky cuando aterrice', 'Dile a Sucely que mañana entra a las 9', 'Crea una tarea para revisar el aire del 9901'].forEach((pedido) => {
  const c = caja(); const { r, ms } = c.turno(pedido);
  const s = c.de(SONNET);
  ok(c.de(RAPIDO).length === 0 && s.length === 1 && r.respuesta === 'Respuesta del de siempre.', '2 · «' + pedido + '» va directo al de siempre (' + ms.motivo + ')');
  ok(s[0].temperature === 0.2 && !s[0].output_config && nombres(s[0]).indexOf('enviar_a_huesped') >= 0 && nombres(s[0]).indexOf('pasar_al_completo') < 0, '2 · el de siempre va como hoy: todas sus herramientas y su temperatura');
  ok(ms.via === 'completo' && ms.modelo === SONNET && ms.tipo === 'accion' && c.usos.every((u) => u.funcion === 'Chat operativo'), '2 · el cronómetro dice «completo» (tipo acción) y IA_USO sigue como «Chat operativo»');
});
['Cancela el recordatorio de reseña de la reserva HM1', 'Mándale un mensaje al huésped del apartamento que llega hoy'].forEach((pedido) => {
  const c = caja({ rapido: [{ tools: [{ name: 'buscar_reservas', input: { texto: 'hoy' } }] }, { tools: [{ name: 'pasar_al_completo', input: { motivo: 'ya lo ubiqué' } }] }] });
  const { r, ms } = c.turno(pedido);
  const s = c.de(SONNET), m = s[0] && s[0].messages;
  ok(c.de(RAPIDO).length === 2 && s.length === 1 && r.respuesta === 'Respuesta del de siempre.' && ms.tipo === 'compuesta' && ms.modo === 'compuesta',
    '2 · compuesta «' + pedido + '»: primero el rápido ubica, después el de siempre hace (' + ms.motivo + ')');
  ok(/SOLICITUD COMPUESTA, fase 1/.test(c.de(RAPIDO)[0].system.map((b) => b.text).join('') + JSON.stringify(c.de(RAPIDO)[0].messages)) && nombres(c.de(RAPIDO)[0]).indexOf('enviar_a_huesped') < 0,
    '2 · compuesta: la fase 1 lo sabe y solo tiene herramientas de leer');
  ok(m && m.length === 3 && m[2].content[0].type === 'tool_result' && ms.reuso === 2 && c.corridas.join() === 'buscar_reservas' && s[0].temperature === 0.2 && nombres(s[0]).indexOf('enviar_a_huesped') >= 0,
    '2 · compuesta: el de siempre recibe lo leído (sin releer) con todas sus herramientas y su temperatura');
});
{ const c = caja({ rapido: [{ tools: [{ name: 'buscar_reservas' }] }, { text: 'La reserva es la HM1 de Ana.' }] });
  const { r, ms } = c.turno('Mándale un mensaje al huésped del apartamento que llega hoy');
  ok(c.de(SONNET).length === 1 && r.respuesta === 'Respuesta del de siempre.' && /compuesta/.test(ms.motivo) && ms.reuso === 2,
    '2 · compuesta: aunque el rápido conteste, la fase 1 nunca cierra el turno: el de siempre hace la acción (' + ms.motivo + ')'); }

/* 3 · el rápido no puede → el de siempre, limpio */
[
  ['falla la API', [{ http: 529 }], /falló la API/],
  ['pide pasar_al_completo', [{ tools: [{ name: 'pasar_al_completo', input: { motivo: 'hay que escribirle' } }] }], /pidió el completo/],
  ['pide una herramienta que no tiene', [{ tools: [{ name: 'buscar_reservas' }, { name: 'enviar_a_huesped', input: { texto: 'hola' } }] }], /pidió enviar_a_huesped/],
  ['dice que no sabe', [{ text: 'No lo sé, no estoy segura de eso.' }], /no sabe/],
  ['dice que no puede', [{ text: 'No tengo forma de revisar eso desde aquí.' }], /no pudo/],
  ['dice que lo hizo', [{ text: 'Listo, ya le envié el mensaje a Ana.' }], /dijo que lo hizo/],
  ['dice que ya lo mandó', [{ text: 'Ya le mandé el código a Ana.' }], /dijo que lo hizo/],
  ['se niega', [{ text: '', stop: 'refusal' }], /se negó/],
  ['se queda sin tokens', [{ thinking: 1, text: 'Ana', stop: 'max_tokens' }], /sin tokens/]
].forEach(([caso, rapido, re]) => {
  const c = caja({ rapido });
  const { r, ms } = c.turno(LEER);
  const s = c.de(SONNET);
  ok(s.length === 1 && r.respuesta === 'Respuesta del de siempre.' && ms.via === 'rapido>completo' && re.test(ms.motivo) && ms.modelo === SONNET, '3 · ' + caso + ': pasa al de siempre (' + ms.motivo + ')');
  ok(s.length === 1 && s[0].messages.length === 1 && s[0].messages[0].content.some((b) => b.text === LEER) && !/CAMINO RÁPIDO/.test(s[0].system.map((b) => b.text).join('')),
    '3 · ' + caso + ': el de siempre empieza desde el mismo pedido, sin lo del rápido');
  ok(c.corridas.every((n) => ESCRIBEN.indexOf(n) < 0) && r.hechas.length === 0, '3 · ' + caso + ': nada de escribir corrió y lo que el rápido leyó no queda como hecho');
  ok(c.usos.filter((u) => u.modelo === SONNET).every((u) => u.funcion === 'Voz · completo tras el rápido'), '3 · ' + caso + ': IA_USO lo marca como «Voz · completo tras el rápido»');
});

/* 3b · se le acabaron las vueltas o el tiempo mientras leía → el de siempre sigue con lo ya leído, sin leerlo otra vez
   (guardia 18-nov-2026: «rapido>completo por tiempo», 50 s con las herramientas leídas dos veces) */
{ const c = caja({ rapido: [{ thinking: 1, tools: [{ name: 'buscar_reservas' }] }, { tools: [{ name: 'ver_conversacion' }] }, { tools: [{ name: 'codigo_acceso' }] }] });
  const { r, ms } = c.turno(LEER);
  const s = c.de(SONNET), m = s[0] && s[0].messages;
  ok(s.length === 1 && ms.via === 'rapido>completo' && /muchas vueltas/.test(ms.motivo) && ms.reuso === 6 && r.respuesta === 'Respuesta del de siempre.', '3b · da vueltas: pasa al de siempre con lo leído (reuso ' + ms.reuso + ')');
  ok(m && m.length === 7 && m[1].role === 'assistant' && m[6].role === 'user' && m[6].content[0].type === 'tool_result', '3b · da vueltas: el de siempre recibe el pedido y los 3 pares de lectura, terminando en un resultado');
  ok(m && m.filter((x) => x.role === 'assistant').every((x) => x.content.every((b) => b.type === 'tool_use' || b.type === 'text')), '3b · del rápido no pasa su pensamiento (thinking), solo herramientas y texto');
  ok(c.corridas.join() === 'buscar_reservas,ver_conversacion,codigo_acceso' && !/CAMINO RÁPIDO/.test(s[0].system.map((b) => b.text).join('')), '3b · cada lectura corrió una sola vez y el de siempre no ve la regla del rápido');
  ok(r.hechas.length === 0, '3b · lo leído no queda como hecho');
}
{ const c = caja({ rapido: [{ tools: [{ name: 'buscar_reservas' }] }, { text: 'no debería llegar' }] }), lee = c.X.agEjecutar_;
  c.X.agEjecutar_ = (a, n, i, x) => { const res = lee(a, n, i, x); const ahora = c.X.Date.now(); c.X.Date.now = () => ahora + 20000; return res; };
  const { ms } = c.turno(LEER);
  const s = c.de(SONNET);
  ok(c.de(RAPIDO).length === 1 && s.length === 1 && ms.motivo === 'tiempo' && ms.reuso === 2 && s[0].messages.length === 3 && c.corridas.join() === 'buscar_reservas',
    '3b · se le acabó el tiempo después de leer: el de siempre sigue con esa lectura y no la repite (' + ms.motivo + ', reuso ' + ms.reuso + ')'); }
/* 3c · guardia 19-nov-2026: una vuelta que ya no cabe en el tiempo no empieza (antes se pasaba hasta ~13 s) */
{ const c = caja({ rapido: [{ tools: [{ name: 'buscar_reservas' }] }, { text: 'no debería llegar' }] }), lee = c.X.agEjecutar_;
  c.X.agEjecutar_ = (a, n, i, x) => { const res = lee(a, n, i, x); const ahora = c.X.Date.now(); c.X.Date.now = () => ahora + 6000; return res; };
  const { ms } = c.turno(LEER);
  ok(c.de(RAPIDO).length === 1 && ms.motivo === 'tiempo' && ms.reuso === 2 && c.de(SONNET).length === 1,
    '3c · la primera vuelta tardó 6 s: la segunda no cabe en 9 s, pasa al de siempre con lo leído sin otra vuelta del rápido'); }
{ const c = caja({ rapido: [{ tools: [{ name: 'buscar_reservas' }] }, { text: 'Mañana llegan dos.' }] }), lee = c.X.agEjecutar_;
  c.X.agEjecutar_ = (a, n, i, x) => { const res = lee(a, n, i, x); const ahora = c.X.Date.now(); c.X.Date.now = () => ahora + 2000; return res; };
  const { r, ms } = c.turno(LEER);
  ok(ms.via === 'rapido' && r.respuesta === 'Mañana llegan dos.', '3c · una vuelta corta (2 s) deja tiempo para la siguiente: contesta el rápido'); }
{ const c = caja({ rapido: [{ tools: [{ name: 'buscar_reservas' }] }, { tools: [{ name: 'enviar_a_huesped', input: { texto: 'hola' } }] }] });
  const { ms } = c.turno(LEER);
  ok(/pidió enviar_a_huesped/.test(ms.motivo) && ms.reuso === 2 && c.de(SONNET)[0].messages.length === 3 && c.corridas.join() === 'buscar_reservas',
    '3d · guardia 21-nov-2026: si después pidió otra cosa, lo leído pasa igual al de siempre y no se lee otra vez (reuso ' + ms.reuso + ')'); }
{ const c = caja({ rapido: [{ tools: [{ name: 'buscar_reservas' }] }, { tools: [{ name: 'pasar_al_completo', input: { motivo: 'hay que escribirle' } }] }] });
  const { r, ms } = c.turno(LEER);
  const m = c.de(SONNET)[0].messages;
  ok(/pidió el completo/.test(ms.motivo) && ms.reuso === 2 && m.length === 3 && m[2].content[0].type === 'tool_result' && c.corridas.join() === 'buscar_reservas' && r.respuesta === 'Respuesta del de siempre.',
    '3d · pidió el completo después de leer: el completo sigue con esa lectura, sin el pedido de pasar ni otra lectura'); }
/* 3e · guardia 21-nov-2026: fotos o pantalla van directo al completo (el rápido se rendía tras 3,5-4,9 s) */
['Muéstrame las fotos del 9901', '¿Qué fotos hay de la limpieza de hoy?', 'Pon en pantalla las reservas de mañana'].forEach((pedido) => {
  const c = caja({ rapido: [{ text: 'no debería' }] }); const { ms } = c.turno(pedido);
  ok(c.de(RAPIDO).length === 0 && c.de(SONNET).length === 1 && ms.via === 'completo', '3e · «' + pedido + '» arranca directo con el completo (' + ms.motivo + ')');
});

/* 4 · interruptor y fuera de la voz */
{ const c = caja({ props: { VOZ_RAPIDO: '0' }, rapido: [{ text: 'no debería' }] }); const { ms } = c.turno(LEER);
  ok(c.de(RAPIDO).length === 0 && c.de(SONNET).length === 1 && ms.via === 'completo' && /apagado/.test(ms.motivo), '4 · VOZ_RAPIDO = 0: todo va por el de siempre (' + ms.motivo + ')'); }
{ const c = caja({ props: { VOZ_RAPIDO_MODELO: 'claude-haiku-9' }, rapido: [] }); c.X.uf_ = ((uf) => (u, op) => { const b = JSON.parse(op.payload); if (b.model === 'claude-haiku-9') b.model = RAPIDO; return uf(u, Object.assign({}, op, { payload: JSON.stringify(b) })); })(c.X.uf_);
  c.turno(LEER); ok(c.usos[0] && c.usos[0].modelo === 'claude-haiku-9', '4 · VOZ_RAPIDO_MODELO cambia el modelo rápido sin un PR'); }
[['la familia', { permitidas: ['proyectos_personales'] }], ['una llamada con fotos', { fotos: ['https://x/f.jpg'] }], ['el segundo plano', { voz: false, canal: 'segundo_plano' }]].forEach(([q, x]) => {
  const c = caja({ rapido: [{ text: 'no debería' }] }); c.turno(LEER, x);
  ok(c.de(RAPIDO).length === 0 && c.de(SONNET).length === 1, '4 · ' + q + ': nada cambia, va por el de siempre');
});
/* 4b · desde el 5-dic-2026 el modo búsqueda vale en todos los canales de Juan: en el chat, IA_USO lo dice como «Chat ·». */
[['el Hub', { voz: false, canal: 'hub' }], ['WhatsApp', { voz: false, canal: 'whatsapp' }]].forEach(([q, x]) => {
  const c = caja({ rapido: [{ text: 'Sí, Ana Ruiz llega hoy.' }] }); const { r } = c.turno(LEER, x);
  ok(c.de(RAPIDO).length === 1 && c.de(SONNET).length === 0 && r.respuesta === 'Sí, Ana Ruiz llega hoy.', '4b · ' + q + ': una búsqueda la contesta el modelo rápido');
  ok(c.usos.every((u) => u.funcion === 'Chat · camino rápido'), '4b · ' + q + ': IA_USO la marca «Chat · camino rápido» (la voz sigue con «Voz ·»)');
});

/* 5 · el plazo */
{ const c = caja({ rapido: [{ http: 500 }] }); const { r, ms } = c.turno(LEER, { plazo: Date.now() + 1000 });
  ok(r.seguira === true && c.de(SONNET).length === 0 && ms.via === 'rapido>completo', '5 · si el rápido gastó el plazo, el de siempre no empieza otra vuelta: sigue en segundo plano'); }

/* 5b · guardia 20-nov-2026: tras el rápido, el completo tiene hasta 15 s desde que llegó el pedido (VOZ_T0_), no los 18 s
   de la secretaria, y una vuelta nueva cuenta lo que tardó la anterior (30,9 s pidiendo puntos de referencia). */
{ const c = caja({ rapido: [{ http: 500 }] }), t = c.X.Date.now(); c.X.VOZ_T0_ = t - 10000;
  const { r, ms } = c.turno(LEER, { plazo: t + 8000 });
  ok(r.seguira === true && c.de(SONNET).length === 0 && ms.tope_completo === 15000, '5b · a los 10 s de la llamada, el completo ya no cabe en 15 s: sigue en segundo plano (tope_completo ' + ms.tope_completo + ')'); }
{ const c = caja({ rapido: [{ http: 500 }] }), t = c.X.Date.now(); c.X.VOZ_T0_ = t - 10000; c.X.AGENTE_CONF_ = true;
  const { r, ms } = c.turno(LEER, { plazo: t + 35000 }); c.X.AGENTE_CONF_ = false;
  ok(r.seguira === true && c.de(SONNET).length === 0 && ms.tope_completo === 15000, '5b · en modo conferencia también: el tope de 15 s aplica (guardia 22-nov-2026; antes esperaba hasta 45 s)'); }
{ const c = caja({ rapido: [{ http: 500 }] }); c.X.VOZ_T0_ = 0; const { ms } = c.turno(LEER, { plazo: c.X.Date.now() + 30000 });
  ok(ms.tope_completo === 'sin plazo', '5b · tope_completo sale siempre en la traza (sin plazo: «sin plazo»)'); }
/* 5e · guardia 22-nov-2026: Juan esperó en silencio 22-44 s (rapido 7,4 s > completo, 3 vueltas, sin tope_completo en la
   traza; las llamadas eran de conferencia, con 45 s). Rápido de 7 s + completo de vueltas de 6 s con herramientas: el corte
   llega antes de los 15 s desde que llegó el pedido, en una llamada normal y en conferencia (aunque el plazo diga 45 s). */
[['normal', false, 11500], ['conferencia', true, 45000], ['conferencia con rápido de 2 s', true, 45000, 2000]].forEach(([q, conf, plazo, rapMs]) => {
  const vuelta = () => ({ tools: [{ name: 'buscar_reservas', input: { texto: 'x' } }] });
  const c = caja({ rapido: [{ http: 500 }], sonnet: [vuelta(), vuelta(), vuelta(), { text: 'no debería llegar' }] }), uf = c.X.uf_;
  let extra = 0; const base = c.X.Date.now, t = base(); c.X.Date.now = () => base() + extra;
  c.X.VOZ_T0_ = t; c.X.AGENTE_CONF_ = conf;
  c.X.uf_ = (u, op) => { const m = JSON.parse(op.payload).model; extra += m === SONNET ? 6000 : (rapMs || 7000); return uf(u, op); };
  const { r, ms } = c.turno(LEER, { plazo: t + plazo }); c.X.AGENTE_CONF_ = false;
  const corte = ms.corte ? ms.corte - t : 0;
  ok(r.seguira === true && corte > 0 && corte < 15000 && ms.tope_completo <= 15000,
    '5e · ' + q + ': rápido ' + ((rapMs || 7000) / 1000) + ' s + completo de 6 s por vuelta → pasa a segundo plano a los ' + (corte / 1000) + ' s (menos de 15), tope_completo ' + ms.tope_completo);
});
{ const c = caja({ rapido: [{ http: 500 }], sonnet: [{ tools: [{ name: 'buscar_reservas' }] }, { text: 'no debería llegar' }] }), t = c.X.Date.now(), uf = c.X.uf_;
  c.X.VOZ_T0_ = t - 1000;
  c.X.uf_ = (u, op) => { const res = uf(u, op); if (JSON.parse(op.payload).model === SONNET) { const ahora = c.X.Date.now(); c.X.Date.now = () => ahora + 7500; } return res; };
  const { r } = c.turno(LEER, { plazo: t + 17000 });
  ok(r.seguira === true && c.de(SONNET).length === 1 && c.corridas.join() === 'buscar_reservas', '5b · la vuelta del completo tardó 7,5 s: la siguiente no cabe en lo que queda de los 15 s y sigue en segundo plano'); }

/* 5c · guardia 21-nov-2026: una herramienta empieza solo si cabe lo que suele tardar (agendar_en_epi ~9 s empezaba con
   2,5 s de margen y la secretaria contestaba a los 26-51 s); lo que tarda se aprende de las llamadas. */
{ const c = caja({ sonnet: [{ tools: [{ name: 'agendar_en_epi', input: {} }] }, { text: 'no debería llegar' }] }), t = c.X.Date.now();
  const { r } = c.turno('Agenda en Epi la limpieza del 9901 para mañana', { plazo: t + 7000 });
  ok(r.seguira === true && c.corridas.length === 0, '5c · agendar_en_epi (~9 s) no cabe en 7 s: sigue en segundo plano antes de empezarla'); }
{ const c = caja({ sonnet: [{ tools: [{ name: 'ver_propiedad', input: {} }] }, { text: 'Listo.' }] }), t = c.X.Date.now();
  const { r } = c.turno('Agenda en Epi la limpieza del 9901 para mañana', { plazo: t + 7000 });
  ok(!r.seguira && c.corridas.join() === 'ver_propiedad', '5c · una herramienta rápida sí cabe en 7 s y corre en la llamada'); }
{ const c = caja(); c.X.AG_MS_ = { herr: 0, nh: 0 }; c.X.agMsHerr_('ver_propiedad', 8000, 'c'); c.X.AG_MS_ = null; c.X.AG_HERR_TARDA_MEMO_ = {};
  ok(c.X.agHerrTarda_('ver_propiedad') === 8000 && c.X.agHerrTarda_('agendar_en_epi') === 9500 && c.X.agHerrTarda_('codigo_acceso') === c.X.AGENTE_MARGEN_HERR_,
    '5c · lo que tarda: lo medido en la caché, si no la tabla, y como mínimo el margen de siempre'); }
{ const voz = fs.readFileSync(path.join(DIR, 'voz.js'), 'utf8'), sec = voz.slice(voz.indexOf('function vozSecretaria_('), voz.indexOf('function vozFamilia_('));
  const dur = +(voz.match(/var VOZ_PLAZO_DURO_ = (\d+)/) || [])[1], res = +(voz.match(/VOZ_RESERVA_CORTE_ = (\d+)/) || [])[1];
  ok(!/vozPlazoConferencia_|conf \? t0 \+/.test(sec), '5d · la conferencia no tiene un plazo aparte (guardia 22-nov-2026)');
  ok(/VOZ_MS_\.plazo_fin = /.test(sec), '5d · voz_traza guarda plazo_fin (el plazo que de verdad tuvo la secretaria)');
  /* La reserva aprende (vozReservaCorte_, mínimo VOZ_RESERVA_CORTE_). Decisión 070 (docs/decisiones/070-reserva-del-corte-aprende.md) */
  ok(dur <= 15000 && res >= 3000 && /llego \+ VOZ_PLAZO_DURO_ - reserva/.test(sec) && /reserva = vozReservaCorte_\(\)/.test(sec) && /Math\.max\(VOZ_RESERVA_CORTE_, corteReservaAprendida_\(\)\)/.test(voz) && /llego = VOZ_T0_/.test(sec),
    '5d · la secretaria: 15 s como mucho desde que el pedido llegó al Hub (VOZ_T0_), con reserva para pasar a segundo plano'); }

/* 6 · fijo */
{ const c = caja(); const X = c.X; X.AGENTE_APP_ = true;
  const todas = X.agHerramientas_().map((t) => t.name).filter(Boolean);
  ok(X.VOZ_RAPIDO_HERR_.every((n) => todas.indexOf(n) >= 0), '6 · cada herramienta del rápido existe en agHerramientas_');
  ok(X.VOZ_RAPIDO_HERR_.every((n) => ESCRIBEN.indexOf(n) < 0), '6 · ninguna herramienta del rápido escribe, manda, une ni cambia algo');
  /* Lo que decide va en un solo lugar (rapido.js), para que T5 lo cambie. */
  const otros = fs.readdirSync(DIR).filter((f) => f.endsWith('.js') && f !== 'rapido.js').filter((f) => /VOZ_RAPIDO_HERR_|VOZ_RAPIDO_HACER|function rapidoDecide_/.test(fs.readFileSync(path.join(DIR, f), 'utf8')));
  ok(!otros.length, '6 · la decisión (rapidoDecide_ y sus listas) vive solo en rapido.js' + (otros.length ? ': también en ' + otros.join(', ') : ''));
  const voz = fs.readFileSync(path.join(DIR, 'voz.js'), 'utf8'), sec = voz.slice(voz.indexOf('function vozSecretaria_('), voz.indexOf('function vozFamilia_('));
  ok(/AGENTE_RAPIDO_ = true;[^\n]*\n\s*try \{ r = opAgente_\(adm, pedido, 'llamada'/.test(sec) && /finally \{[^}]*AGENTE_RAPIDO_ = false;[^}]*AG_USO_FUNCION_ = ''/.test(sec), '6 · vozSecretaria_ lo enciende solo para su turno y lo apaga en el finally');
  const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8'), m = cod.match(/function precioIA_\(modelo\) \{[\s\S]*?\n\}/);
  const precio = m && vm.runInContext('(' + m[0] + ')', vm.createContext({ PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) }, JSON, String, Object }));
  ok(precio && JSON.stringify(precio(RAPIDO)) === '[0.1,0.5]' && JSON.stringify(precio('claude-haiku-4-5-20251001')) === '[1,5]' && JSON.stringify(precio(SONNET)) === '[3,15]', '6 · precioIA_: el modelo rápido a 0.10 / 0.50 USD por millón; los demás igual');
  /* Lo que decide, con ejemplos de las llamadas de Juan. */
  X.AGENTE_RAPIDO_ = true;
  ['¿Quién llega hoy?', 'Verificar si Jorge Beteta ya llegó', '¿Qué tareas tengo abiertas?', '¿Hubo cancelaciones ayer?', 'Revisar los mensajes programados de la reserva HM1',
    '¿Qué tengo en la agenda mañana?', '¿Qué dijo el último mensaje de Ana?', '¿Cuál es el código del 9901?', 'Revisa si hay pendientes de los agentes'].forEach((p) => {
    const d = X.rapidoDecide_(p, {}); ok(d.usar, '6 · leer → rápido: «' + p + '»');
  });
  ['Mándale el código a Ana', 'Programar un mensaje para el viernes', 'Une el cambio', 'Llama a Recepción Brunelo', 'Pon música', 'Guarda una nota: el 9901 no tiene plancha',
    'Hola', 'Cuando diga «ruta», dime la ruta de Sucely'].forEach((p) => {
    const d = X.rapidoDecide_(p, { nombrada: /^cuando diga/i.test(p) }); ok(!d.usar, '6 · no es de leer → el de siempre: «' + p + '» (' + d.motivo + ')');
  });
  ['Revisa la reserva de Ana y escríbele que llegue a las 3', 'Mándale un mensaje al huésped del 9901', 'Avísale al 9901 que mañana cortan el agua'].forEach((p) => {
    const d = X.rapidoDecide_(p, {}); ok(d.usar && d.modo === 'compuesta', '6 · compuesta → primero busca: «' + p + '» (' + d.motivo + ')');
  });
}

/* 7 · Jev decide el tipo de solicitud (desde el 5-dic-2026, solicitudtipo.js) */
const LLAVE = 'jev-llave-de-prueba-0123456789abcdef';
const conJev = (jev, extra) => caja(Object.assign({ props: { JEV_KEY: LLAVE }, jev, rapido: [{ text: 'Sí, Ana Ruiz llega hoy.' }] }, extra || {}));
const sinLlave = (c, r, ms) => { const todo = JSON.stringify([r, ms, c.usos, c.logs, c.cache, c.pedidos]); return todo.indexOf(LLAVE) < 0; };
{ const c = conJev([{ choice: 'busqueda', confianza: 0.93 }]); const { r, ms } = c.turno('Las llegadas de mañana en el 9901');
  ok(c.jevs.length === 1 && c.de(RAPIDO).length === 1 && c.de(SONNET).length === 0, '7 · Jev dice búsqueda con 93 %: va al rápido aunque las reglas no vean una pregunta (' + ms.motivo + ')');
  ok(ms.via === 'rapido' && ms.portero === 'jev' && ms.tipo === 'busqueda' && ms.jev_conf === 0.93 && ms.jev_ms >= 0, '7 · el cronómetro dice que decidió Jev, su confianza y sus ms: ' + JSON.stringify({ portero: ms.portero, jev_conf: ms.jev_conf, jev_ms: ms.jev_ms }));
  const j = c.jevs[0], q = j.cuerpo.questions.tipo;
  ok(j.url === 'https://api.typesafe.ai/v1/systemone' && j.op.method === 'post' && j.op.muteHttpExceptions === true && j.op.headers.Authorization === 'Bearer ' + LLAVE && j.cuerpo.model === 'jev-1.13.0',
    '7 · llama a /v1/systemone con la llave en Authorization y el modelo jev-1.13.0');
  ok(q.type === 'choice' && Object.keys(q.criteria).join() === 'busqueda,compuesta,accion,informacion,charla' && JSON.stringify(Object.keys(j.cuerpo.state)) === '["pedido"]' && j.cuerpo.state.pedido === 'Las llegadas de mañana en el 9901',
    '7 · una sola pregunta «tipo» (búsqueda · compuesta · acción · información · charla) y en state solo el pedido');
  const u = c.usos.filter((x) => x.funcion === 'Solicitud · tipo (Jev)');
  ok(u.length === 1 && u[0].modelo === 'jev-1.13.0' && u[0].usage.input_tokens === 180 && u[0].ok === true && /estimado/.test(u[0].detalle), '7 · IA_USO: una fila «Solicitud · tipo (Jev)» con el modelo, sus tokens y el precio marcado como estimado');
  ok(sinLlave(c, r, ms), '7 · la llave no aparece en la respuesta, el cronómetro, IA_USO, los registros ni la caché'); }
[['acción', [{ choice: 'accion', confianza: 0.97 }], /Jev: accion/], ['información', [{ choice: 'informacion', confianza: 0.9 }], /Jev: informacion/], ['charla', [{ choice: 'charla', confianza: 0.9 }], /Jev: charla/]].forEach(([caso, jev, re]) => {
  const c = conJev(jev); const { ms } = c.turno('¿Quién llega hoy?');
  ok(c.jevs.length === 1 && c.de(RAPIDO).length === 0 && c.de(SONNET).length === 1 && ms.via === 'completo' && ms.portero === 'jev' && re.test(ms.motivo), '7 · Jev dice ' + caso + ': va al de siempre aunque las reglas digan leer (' + ms.motivo + ')');
});
/* Guardia #1594 (12-dic-2026): en un turno de voz con plazo, información la contesta primero el rápido (en el chat, igual que antes). */
{ const c = conJev([{ choice: 'informacion', confianza: 0.9 }]); const { ms } = c.turno('¿Cómo se conecta el Joule?', { plazo: (c.X.Date || Date).now() + 11500 });
  ok(c.de(RAPIDO).length === 1 && /vía rápida/.test(ms.motivo), '7 · Jev dice información en voz con plazo: contesta primero el rápido (' + ms.motivo + ')'); }
{ const c = conJev([{ choice: 'busqueda', confianza: 0.6 }]); const { ms } = c.turno('Hola, buenos días');
  ok(c.jevs.length === 1 && c.de(RAPIDO).length === 0 && ms.portero === 'reglas' && ms.tipo === 'charla' && /dudó/.test(ms.jev_error), '7 · Jev duda (60 %): deciden las reglas (' + ms.motivo + ')'); }
{ const c = conJev([{ choice: 'compuesta', confianza: 0.95 }], { rapido: [{ tools: [{ name: 'buscar_reservas' }] }, { tools: [{ name: 'pasar_al_completo' }] }] });
  const { ms } = c.turno('Que la del 9901 sepa lo del agua');
  ok(c.jevs.length === 1 && c.de(RAPIDO).length === 2 && c.de(SONNET).length === 1 && ms.tipo === 'compuesta' && ms.reuso === 2, '7 · Jev dice compuesta aunque las reglas no vean un verbo de hacer: busca y luego el de siempre (' + ms.motivo + ')'); }
{ const c = conJev([{ choice: 'busqueda', confianza: 0.99 }], { rapido: [{ text: 'La reserva HM1 llega a las 3.' }] }); const { r, ms } = c.turno('Revisa la reserva de Ana y escríbele que llegue a las 3');
  ok(c.jevs.length === 1 && ms.portero === 'jev' && ms.tipo === 'compuesta' && c.de(SONNET).length === 1 && r.respuesta === 'Respuesta del de siempre.', '7 · Jev se pregunta ANTES que las reglas; dijo búsqueda pero hay un verbo de hacer: es compuesta y la termina el de siempre (' + ms.motivo + ')'); }
[['sin JEV_KEY', { props: {} }], ['VOZ_JEV = 0', { props: { JEV_KEY: LLAVE, VOZ_JEV: '0' } }]].forEach(([caso, extra]) => {
  const c = conJev([{ choice: 'accion', confianza: 0.99 }], extra); const { ms } = c.turno(LEER);
  ok(c.jevs.length === 0 && c.de(RAPIDO).length === 1 && ms.via === 'rapido' && ms.portero === 'reglas' && ms.motivo === 'reglas: busqueda', '7 · ' + caso + ': deciden las reglas de antes y Jev no se llama (' + (ms.jev_error || '') + ')');
});
[['error HTTP 401', { http: 401 }, /HTTP 401/], ['saturado (529)', { http: 529 }, /HTTP 529/], ['no responde', { lanza: 1 }, /no respondió/], ['JSON raro', { raro: 'json' }, /respuesta rara/], ['sin la respuesta «camino»', { raro: 1 }, /respuesta rara/],
  ['tarda 2 s', { choice: 'busqueda', confianza: 0.99, tarda: 2000 }, /tardó/]].forEach(([caso, jev, re]) => {
  const c = conJev([jev]); const { r, ms } = c.turno(LEER);
  ok(c.jevs.length === 1 && c.de(RAPIDO).length === 1 && ms.via === 'rapido' && ms.portero === 'reglas' && ms.motivo === 'reglas: busqueda' && re.test(ms.jev_error), '7 · Jev ' + caso + ': deciden las reglas de antes (' + ms.jev_error + ')');
  const c2 = conJev([jev]); const t2 = c2.turno('Hola, buenos días');
  ok(c2.de(SONNET).length === 1 && t2.ms.portero === 'reglas' && /charla/.test(t2.ms.motivo), '7 · Jev ' + caso + ': y lo que las reglas no ven de leer sigue al de siempre');
  ok(c.usos.filter((u) => u.funcion === 'Solicitud · tipo (Jev)').every((u) => u.ok === false) && sinLlave(c, r, ms), '7 · Jev ' + caso + ': IA_USO lo marca fallido y la llave no sale en ningún lado');
});
{ const c = conJev([{ choice: 'busqueda', confianza: 0.95, tarda: 1600 }, { choice: 'accion', confianza: 0.99 }]); c.turno(LEER); const { ms } = c.turno(LEER);
  ok(c.jevs.length === 1 && ms.portero === 'reglas' && ms.jev_error === 'en pausa' && c.cache.jev_pausa === '1', '7 · si Jev tardó de más, se apaga solo 10 min y la llamada siguiente no lo espera'); }
{ const c = conJev([{ http: 500 }, { http: 500 }, { choice: 'busqueda', confianza: 0.95 }, { http: 500 }, { http: 500 }, { http: 500 }, { choice: 'accion', confianza: 0.99 }]);
  const malos = () => c.jevs.length;
  c.turno(LEER); c.turno(LEER); const t3 = c.turno(LEER); Object.keys(c.cache).filter((k) => /^soltipo_/.test(k)).forEach((k) => delete c.cache[k]);   // dos fallos y uno bueno: vuelve a contar desde cero (lo que dijo Jev se guarda 5 min: se borra para seguir probando)
  ok(malos() === 3 && t3.ms.portero === 'jev' && !c.cache.jev_pausa && !c.cache.jev_fallos, '7 · un acierto de Jev borra los fallos seguidos');
  c.turno(LEER); c.turno(LEER); c.turno(LEER); const t7 = c.turno(LEER);
  ok(malos() === 6 && t7.ms.portero === 'reglas' && t7.ms.jev_error === 'en pausa' && c.cache.jev_pausa === '1', '7 · tres fallos seguidos lo apagan 10 min: el cuarto pedido ni lo llama');
  ok(c.X.JEV_PAUSA_S_ === 600 && c.X.JEV_FALLOS_MAX_ === 3 && c.X.JEV_MS_MAX_ === 1500 && c.X.JEV_UMBRAL_ === 0.8, '7 · las cifras: umbral 0,8 · 1500 ms · 3 fallos · 10 min'); }
{ const c = conJev([{ choice: 'busqueda', confianza: 0.9 }], { props: { JEV_KEY: LLAVE, JEV_MODELO: 'jev-latest' } }); c.turno('¿Quién llega al 9901? Su número es +00 1234 5678, correo nombre@dominio.test');
  const st = c.jevs[0].cuerpo.state.pedido;
  ok(c.jevs[0].cuerpo.model === 'jev-latest', '7 · JEV_MODELO cambia el modelo de Jev sin un PR');
  ok(!/1234|5678|@|dominio/.test(st) && /\[teléfono\]/.test(st) && /\[correo\]/.test(st) && /9901/.test(st), '7 · a Jev no le llegan teléfonos ni correos (y sí el número del apartamento): «' + st + '»');
  ok(c.X.jevLimpiar_('x'.repeat(2000)).length === 600, '7 · el pedido que va a Jev se corta a 600 letras'); }
{ const c = caja({ props: { JEV_KEY: LLAVE }, jev: [{ choice: 'busqueda', confianza: 0.99 }], rapido: [{ text: 'Sí, llega hoy.' }] }); const { ms } = c.turno(LEER, { voz: false, canal: 'hub' });
  ok(c.jevs.length === 1 && ms.portero === 'jev' && c.de(RAPIDO).length === 1, '7 · en el chat del Hub también decide Jev (antes nunca se llamaba fuera de la voz)'); }
{ const c = conJev([{ choice: 'busqueda', confianza: 0.95 }]); c.turno(LEER); const t2 = c.turno(LEER);
  ok(c.jevs.length === 1 && t2.ms.portero === 'jev', '7 · una sola vez por solicitud: la misma frase en otra petición (la rápida y luego la secretaria) usa lo que ya dijo Jev'); }
{ const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8'), m = cod.match(/function precioIA_\(modelo\) \{[\s\S]*?\n\}/);
  const precio = vm.runInContext('(' + m[0] + ')', vm.createContext({ PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) }, JSON, String, Object }));
  ok(JSON.stringify(precio('jev-1.13.0')) === '[0.042,0]' && JSON.stringify(precio('jev-latest')) === '[0.042,0]', '7 · precioIA_: Jev a 0.042 USD por millón de entrada (estimado) y la salida sin costo');
  const src = fs.readFileSync(path.join(DIR, 'rapido.js'), 'utf8');
  ok(!/console\.[a-z]+\([^)]*\bkey\b/.test(src) && /split\(key\)\.join\('\*\*\*'\)/.test(src), '7 · rapido.js nunca registra la llave (y la tapa si un error la trae)'); }

/* 8 · guardia 22-nov-2026 (pc1795362462984): por el camino rápido la secretaria contestó en 19,3 s (rapido 5950 ms, agente
   12356 ms, despues 5471 ms). Rápido lento que SÍ contesta + un cierre lento (esfera y tema 3 s, tarjeta 1,5 s, guardar
   0,5 s): la respuesta sale antes de 15 s desde que llegó el pedido y la esfera, el tema y lo demás quedan para después
   (vozcierre.js). Con tiempo de sobra, el cierre corre como siempre; un pedido para Claudio nunca se difiere. */
const cierreCaja = (o) => {
  const c = caja({ rapido: [{ text: 'Sí, Ana Ruiz ya llegó y tiene su registro completo.' }] }), uf = c.X.uf_, X = c.X;
  let extra = 0; const base = X.Date.now, t = base(); X.Date.now = () => base() + extra;
  const llamadas = { turno: [], tv: 0, guardar: [], marcar: [], luego: [], triggers: [] };
  Object.assign(X, {
    VOZ_PLAZO_DURO_: 15000, VOZ_SECRETARIA_TIMEOUT_S_: 60, VOZ_MS_: null, TV_CANDIDATA_: { tipo: 'reserva' }, TV_TOCADA_: true,
    chatEsDesarrollo_: (cl) => !!cl && cl.esfera === 'Propósito' && String(cl.subcategoria || '').toLowerCase() === 'desarrollo',
    chatTurnoCerrar_: (adm, ids, ped, ag, op) => { extra += o.cierre || 3000; llamadas.turno.push({ ids, op, tema: X.TEMA_ACT_ && X.TEMA_ACT_.id }); X.TEMA_ACT_ = null; return { texto: ag.respuesta, clas: { esfera: 'Trabajo', subcategoria: 'Huéspedes', tema: 'tm1' } }; },
    tvCerrar_: () => { extra += 1500; llamadas.tv++; return null; },
    opGuardar_: (adm, de, canal, texto) => { extra += 500; llamadas.guardar.push({ de, texto }); return { id: 'op-alma-' + llamadas.guardar.length }; },
    opMarcar_: (ids, cl) => { llamadas.marcar.push({ ids, cl }); return ids.length; }, chatMarcarLuego_: (ids) => llamadas.luego.push(ids),
    prometerEnvioHecho_: () => false, vozSecAvisar_: () => {}, amanoParaSecretaria_: () => { extra += 300; return ''; },
    adminPorEmail_: (e) => ({ email: e, nombre: 'Juan', principal: true }), cupoCanal_: () => {},
    ScriptApp: { getProjectTriggers: () => llamadas.triggers, newTrigger: (h) => ({ timeBased: () => ({ after: () => ({ create: () => llamadas.triggers.push({ getHandlerFunction: () => h }) }) }) }), deleteTrigger: () => {} }
  });
  const props = c.props; X.PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: (k) => { delete props[k]; }, getKeys: () => Object.keys(props) }) };
  ['variar.js', 'vozcierre.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), X, { filename: f }));
  X.recetaIntentar_ = () => { extra += o.prep || 0; return null; };   // lo de antes del modelo (hojas, temas, recetas)
  X.uf_ = (u, op) => { extra += JSON.parse(op.payload).model === RAPIDO ? (o.rapido || 5950) : 6000; return uf(u, op); };
  extra = o.antes || 1269; X.VOZ_T0_ = t;
  const ms = { antes: extra }; X.AGENTE_PLAZO_ = t + 11500; X.AGENTE_RAPIDO_ = true; X.AG_MS_ = ms; X.VOZ_MS_ = ms;
  const r = X.opAgente_({ email: 'juan@x.com', nombre: 'Juan', principal: true }, LEER, 'llamada', [], []);
  X.AGENTE_RAPIDO_ = false; X.AGENTE_PLAZO_ = 0; X.AG_MS_ = null;
  if (o.esfera) { r.esfera = o.esfera; r.subcategoria = o.sub; }
  X.TEMA_ACT_ = { id: 'tm1', email: 'juan@x.com', por: 'reciente' };
  const out = X.vozSecretariaCerrar_({ adm: { email: 'juan@x.com', nombre: 'Juan', principal: true }, b: { conv_id: 'conv1' }, tel: '50200000000', pedido: LEER, r, yoF: { id: 'op-yo' }, previos: [], esApp: true, conf: false, t0: t + (o.antes || 1269), llego: t });
  return { c, X, out, ms, llamadas, total: X.Date.now() - t, props };
};
{ const k = cierreCaja({ prep: 4000 }), { out, ms, llamadas, total, props, X } = k;
  const guardados = Object.keys(props).filter((p) => p.indexOf('VOZCIERRE_') === 0);
  ok(ms.via === 'rapido' && out.ok && /Ana/.test(out.resultado) && total < 15000,
    '8 · rápido de 5,95 s que sí contesta + cierre lento: la respuesta sale a los ' + (total / 1000) + ' s (menos de 15), sin esperar esfera ni tarjeta');
  ok(ms.diferido === 1 && llamadas.turno.length === 0 && llamadas.tv === 0 && llamadas.guardar.length === 1 && llamadas.guardar[0].de === 'alma' && guardados.length === 1 && llamadas.triggers.length === 1 && llamadas.triggers[0].getHandlerFunction() === 'vozCierrePronto',
    '8 · pasado el plazo: guarda la respuesta en el chat (el siguiente turno la ve) y deja esfera, tema y escalar para después, con su disparador');
  ok(typeof ms.prep === 'number' && ms.prep >= 4000 && typeof ms.cierre === 'number' && typeof ms.receta === 'number' && ms.desp && typeof ms.desp.guardar === 'number' && typeof ms.despues === 'number',
    '8 · voz_traza mide prep (' + ms.prep + '), cierre del agente (' + ms.cierre + '), receta y cada parte de lo de después: ' + JSON.stringify(ms.desp));
  ok(X.TEMA_ACT_ === null, '8 · el tema del turno se suelta (va guardado con el cierre)');
  /* El disparador cierra el turno con el tema que tenía, marca la fila de Alma y no se repite. */
  const n = X.vozCierreProcesar_();
  ok(n === 1 && llamadas.turno.length === 1 && llamadas.turno[0].tema === 'tm1' && llamadas.turno[0].ids.join() === 'op-yo' && llamadas.marcar.some((m) => m.ids.join() === 'op-alma-1' && m.cl.esfera === 'Trabajo') && !Object.keys(props).some((p) => p.indexOf('VOZCIERRE_') === 0) && X.vozCierreProcesar_() === 0,
    '8 · después: chatTurnoCerrar_ con el tema del turno, la fila de Alma con su esfera y tema, y nada se cierra dos veces'); }
{ const k = cierreCaja({ prep: 4000, antes: 1269, rapido: 8400 });   // el caso de Juan: el agente volvió a los 13,6 s
  ok(k.total < 15000 && k.ms.diferido === 1, '8 · agente de vuelta a los 13,6 s (como el 22-nov): contesta a los ' + (k.total / 1000) + ' s, no a los 19,3'); }
{ const k = cierreCaja({ prep: 0, rapido: 2000 });
  ok(!k.ms.diferido && k.llamadas.turno.length === 1 && k.llamadas.turno[0].op.diferir === true && k.llamadas.tv === 1 && k.total < 15000 && !Object.keys(k.props).some((p) => p.indexOf('VOZCIERRE_') === 0),
    '8 · con tiempo de sobra (rápido de 2 s) el cierre corre como siempre, tarjeta incluida (' + (k.total / 1000) + ' s)'); }
{ const k = cierreCaja({ prep: 4000, esfera: 'Propósito', sub: 'Desarrollo' });
  ok(!k.ms.diferido && k.llamadas.turno.length === 1, '8 · un pedido para Claudio (Propósito · Desarrollo) nunca se difiere: lo que dice Alma sale de ese cierre'); }
{ const voz = fs.readFileSync(path.join(DIR, 'voz.js'), 'utf8'), sec = voz.slice(voz.indexOf('function vozSecretaria_('), voz.indexOf('function vozFamilia_('));
  const cola = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
  ok(/return vozSecretariaCerrar_\(/.test(sec) && !/chatTurnoCerrar_\(/.test(sec) && /vozCierreProcesar_\(\)/.test(cola.slice(cola.indexOf('function procesarCola()'))),
    '8 · vozSecretaria_ cierra con vozSecretariaCerrar_ (un solo lugar) y procesarCola es el respaldo del disparador'); }

/* 9 · guardia 23-nov-2026 (pc1795448879587): prep tomó 11,8-14,3 s antes de llamar al modelo. Cada lectura de contexto
   tarda 2 s de mentira: en el chat corren todas y quedan medidas; en la llamada siguiente las lentas se saltan y prep queda
   por debajo de 3 s. La primera llamada sin nada medido no pasa de 3 s + un paso. Lo que decide el tema nunca se salta. */
const prepCaja = () => {
  const c = caja({ rapido: [{ text: 'Sí, Ana Ruiz ya llegó.' }, { text: 'Sí, Ana Ruiz ya llegó.' }, { text: 'Sí, Ana Ruiz ya llegó.' }, { text: 'Sí, Ana Ruiz ya llegó.' }] }), X = c.X;
  let extra = 0; const base = X.Date.now; X.Date.now = () => base() + extra;
  const lenta = { v: 2000 }, corrio = [];
  const paso = (n, out) => (...a) => { corrio.push(n); extra += lenta.v; return out; };
  Object.assign(X, { recetaIntentar_: paso('receta', null), instAgente_: paso('inst', null), weeboBloque_: paso('weebo', '\nWEEBO'), adaptBloque_: paso('adapt', '\nADAPT'),
    encValores_: paso('enc', []), temaBloque_: paso('tema_b', '\nTEMAS'), microBloque_: paso('micro', '\nMICRO'), mfBloque_: paso('mf', '\nMF'),
    temaTurno_: () => { corrio.push('tema'); return { id: 'tm1', lista: [] }; } });
  const turno = (canal, plazo) => { corrio.length = 0; X.Date.now = () => base() + extra; return c.turno(LEER, { canal, plazo: plazo ? base() + extra + 11500 : 0 }); };
  return { c, X, turno, corrio, lenta };
};
{ const k = prepCaja(); const { ms } = k.turno('llamada', true);
  ok(ms.prep_det && typeof ms.prep_det.tema === 'number' && typeof ms.prep_det.sistema === 'number' && typeof ms.prep_det.herr === 'number' && ms.prep_det.receta >= 2000,
    '9 · voz_traza trae prep_det con cada paso de prep: ' + JSON.stringify(ms.prep_det));
  ok(ms.prep < 3000 + 2000 + 500 && ms.prep_salto && ms.prep_salto.indexOf('micro') >= 0 && k.corrio.indexOf('tema') >= 0 && ms.via === 'rapido',
    '9 · primera llamada sin nada medido: los pasos de contexto paran al pasar 3 s (prep ' + ms.prep + ' ms, saltó ' + ms.prep_salto.join(', ') + ') y el tema sí se eligió');
  const k2 = prepCaja(); const h = k2.turno('hub', false);
  ok(!h.ms.prep_salto && ['receta', 'inst', 'weebo', 'adapt', 'enc', 'tema_b', 'micro', 'mf'].every((n) => k2.corrio.indexOf(n) >= 0) && h.ms.prep >= 16000,
    '9 · en el chat corren todos los pasos aunque tarden (' + h.ms.prep + ' ms) y quedan medidos');
  const lentos = JSON.parse(k2.c.cache.agprep_lentos || '{}');
  ok(['receta', 'inst', 'weebo', 'adapt', 'enc', 'tema_b', 'micro', 'mf'].every((n) => lentos[n] >= 2000), '9 · los pasos de contexto lentos quedan en la caché agprep_lentos: ' + Object.keys(lentos).join(', '));
  const v = k2.turno('llamada', true);
  ok(v.ms.prep < 3000 && v.ms.prep_salto.length === 7 && k2.corrio.join() === 'tema' && v.ms.via === 'rapido' && /Ana/.test(v.r.respuesta),
    '9 · llamada con lecturas lentas ya medidas: prep ' + v.ms.prep + ' ms (menos de 3 s), salta ' + v.ms.prep_salto.join(', ') + ' y contesta igual');
  k2.lenta.v = 100; k2.turno('hub', false); const f = k2.turno('llamada', true);
  ok(!f.ms.prep_salto && k2.corrio.indexOf('micro') >= 0 && k2.c.cache.agprep_lentos === '{}', '9 · cuando las lecturas vuelven a ser rápidas, el chat las quita de la lista y la llamada las corre otra vez');
  const sp = k2.turno('llamada', false);
  ok(!sp.ms.prep_salto, '9 · sin plazo (no es la secretaria por voz) nada se salta'); }
{ const src = fs.readFileSync(path.join(DIR, 'agente.js'), 'utf8'), op = src.slice(src.indexOf('function opAgente_('), src.indexOf('function opAgenteBucle_('));
  ok(!/\breturn (mc\.salida|memo\.salida|inst);/.test(op) && !/temaPreguntaSalida_/.test(op) && (op.match(/agPrepFin_\(/g) || []).length === 7 && !/tPrep/.test(op),
    '9 · opAgente_ cierra la medición de prep en todas sus salidas (agPrepFin_)'); }

process.exit(fallo);

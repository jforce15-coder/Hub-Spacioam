/* Las conversaciones se hablan entre sí (apps-script/complementos.js, Decisión 170). Con dobles (sin red ni IA) revisa:
   1. el caso del apartamento: el dato de la segunda llamada entra al trabajo que sigue por detrás, no abre otro;
   2. el mismo pedido dicho otra vez con el número se suma (antes: «Ya estoy en eso» y el número se perdía);
   3. un pedido nuevo de verdad sigue su camino; una pregunta también;
   4. un pedido ya terminado devuelve su resultado para seguir desde ahí;
   5. otra persona nunca ve ni toca los pedidos de otro;
   6. nunca se pierde: lo que llega tarde, o a un trabajo que murió, vuelve como pedido; candado o buzón lleno se dicen;
   7. un complemento nunca da el sí de un envío y sí lo puede quitar;
   8. está conectado (turno, bucle, ficha, salida, pasada por minuto) y la ficha crece poco.
   node .github/complementos.js [carpeta apps-script] */
const path = require('path'), fs = require('fs'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const lee = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const { armar } = require('./prompts-armados.js');
const ctx = armar(DIR)._ctx, R = c => vm.runInContext(c, ctx);
const bucleReal = vm.runInContext('(' + sacar(lee('agente.js'), 'opAgenteBucle_') + ')', ctx);   // armar() deja un doble del bucle
function sacar(src, n) { const i = src.indexOf('function ' + n + '('); let d = 0; for (let j = src.indexOf('{', i); j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && !--d) return src.slice(i, j + 1); } throw new Error('falta ' + n); }

/* Dobles: caché, propiedades, reloj, candado y la cola de la llamada. */
let cache, props, reloj, cola, ocupado, lecturas;
const JUAN = { email: 'admin@ejemplo.invalid', nombre: 'Admin', principal: true, tels: ['1'] }, OTRA = { email: 'otra@ejemplo.invalid', nombre: 'Otra', tels: ['2'] };
ctx.CacheService = { getScriptCache: () => ({ get: k => (lecturas++, k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) };
ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) };
ctx.Date = class extends Date { constructor(...a) { if (a.length) super(...a); else super(reloj); } static now() { return reloj; } };
ctx.orbitaClave_ = e => 'orbita_' + e;
ctx.candadoTomar_ = () => ocupado ? null : () => {};
ctx.abrePedido_ = () => {};
ctx.vozSecEncolar_ = (tel, pedido, conf, envio, juan) => { cola.push({ tel, pedido, juan }); };
const limpia = () => { cache = {}; props = {}; reloj = Date.parse('2026-12-23T15:00:00Z'); cola = []; ocupado = false; lecturas = 0; ctx.ORBITA_ACTUAL_ = null; ctx.ENVIO_FONDO_ = false; ctx.ENVIO_TURNO_ = ''; ctx.VOZID_FONDO_VOZ_ = false; };
const empieza = (a, pedido) => ctx.orbitaEmpieza_(a.email, pedido, 'segundo_plano', 'Revisando', '', '', 'llamada');
const buzon = () => JSON.parse(props.COMPLEMENTOS || '[]');
const PED = 'Busca en qué torre queda el apartamento de la señora Ejemplo';

/* 1 · El apartamento: el bucle de verdad, con el modelo de mentira. */
{
  limpia(); const id = empieza(JUAN, PED); reloj += 3 * 60000;
  const b = ctx.complBloque_(JUAN, []);
  ok(b.includes(id) && /EN PROCESO/.test(b) && b.includes('llamada') && b.includes(PED) && /sumar_a_pedido/.test(b), '1 · la segunda llamada ve el pedido en proceso, con su id, su canal y la regla');
  ok(ctx.complPuede_(JUAN, 'El apartamento es el 1204'), '1 · «El apartamento es el 1204» va a quien lo puede sumar, no a un atajo ni al modelo rápido');
  const h = { hechas: [] }; ctx.AGENTE_CANAL_ = 'llamada'; ctx.A_ = JUAN; ctx.H_ = h; ctx.I_ = { id, dato: 'El apartamento es el 1204' };
  const s = R('agEjecutar_(A_, "sumar_a_pedido", I_, H_)');
  ok(s.ok && buzon().length === 1 && h.hechas[0].tipo === 'complemento' && cola.length === 0, '1 · la herramienta lo suma y no abre otro pedido');
  const vistos = []; let n = 0;
  Object.assign(ctx, { ORBITA_ACTUAL_: { email: JUAN.email, ids: [id] }, AGENTE_CANAL_: 'segundo_plano', AGENTE_PLAZO_: 0, agCerrarTurno_: (a, f) => ({ respuesta: f, hechas: [] }), envioOrdenSinEnviar_: () => false, repregRepetida_: () => '', vrSuaveCorta_: () => false, vrVuelta_: () => {},
    claudeTools_: (m, sy, msgs) => { vistos.push(JSON.stringify(msgs)); n++; if (n === 1) ctx.complSumar_(JUAN, id, 'Y es la torre 2', {}); return { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Respuesta ' + n }] }; } });
  const cx = { hechas: [] }, r = bucleReal(JUAN, 'sys', [{ role: 'user', content: PED }], [], cx, 0, false);
  ok(vistos.length === 2 && vistos[0].includes('1204') && !vistos[0].includes('torre 2'), '1 · el trabajo por detrás lo recibe antes de pensar');
  ok(vistos[1].includes('torre 2') && r.respuesta === 'Respuesta 2', '1 · y lo que llegó mientras pensaba, antes de cerrar (piensa otra vez)');
  ok(cx.webBusco === true, '1 · lo hecho con un dato sumado no se aprende como receta');
  ctx.ORBITA_ACTUAL_ = null; ctx.orbitaTermina_(JUAN.email, [id], '', { respuesta: 'Torre 2.' });
  ok(ctx.complSobrante_(JUAN.email, [id]) === 0 && !buzon().length && !cola.length, '1 · al terminar, el buzón queda vacío y nada se repite');
}
/* 2 · El mismo pedido otra vez, con el número. */
{
  limpia(); empieza(JUAN, PED); reloj += 60000;
  let e = ctx.spEstado_(JUAN, PED + ', es el 1204');
  ok(e && /Lo sumé/.test(e.hablar) && buzon().length === 1 && buzon()[0].dato.includes('1204'), '2 · repetido con el número: lo suma y lo dice');
  ctx.spEstado_(JUAN, PED + ', es el 1204'); ok(buzon().length === 1, '2 · oído dos veces (la rápida y la secretaria): una sola');
  e = ctx.spEstado_(JUAN, PED); ok(e && /Ya estoy en eso/.test(e.hablar) && buzon().length === 1, '2 · repetido igual: «Ya estoy en eso», como siempre');
}
/* 3 · Pedido nuevo de verdad. */
{
  limpia(); ok(ctx.complBloque_(JUAN, []) === '' && !ctx.complPuede_(JUAN, 'Es el 1204'), '3 · sin pedidos por detrás, nada cambia (ni texto ni ruta)');
  empieza(JUAN, PED);
  ok(ctx.spEstado_(JUAN, 'Crea una tarea de limpieza para mañana a las 10') === null && !buzon().length, '3 · un pedido nuevo sigue su camino y no se le suma a otro');
  ok(!ctx.complPuede_(JUAN, '¿Qué hora es en Madrid?') && !ctx.complPuede_(JUAN, 'cuánto falta para el vuelo') && !ctx.complPuede_(JUAN, 'gracias'), '3 · una pregunta o un gracias siguen por la ruta rápida');
  ok(/es un pedido nuevo/.test(ctx.complBloque_(JUAN, [])) && /Si dudas, pregunta en una frase/.test(ctx.complBloque_(JUAN, [])), '3 · la regla dice cuándo es nuevo y que pregunte si duda');
}
/* 4 · Ya terminado. */
{
  limpia(); const id = empieza(JUAN, PED); ctx.orbitaTermina_(JUAN.email, [id], '', { respuesta: 'Queda en la torre 2.' });
  const s = ctx.complSumar_(JUAN, id, 'Es el 1204', {});
  ok(!s.ok && s.terminado && /torre 2/.test(s.resultado) && !buzon().length, '4 · terminado: devuelve su resultado para seguir desde ahí');
  ok(/terminado/.test(ctx.complBloque_(JUAN, [])) && /→ Queda en la torre 2/.test(ctx.complBloque_(JUAN, [])), '4 · la lista lo dice terminado y con lo que salió');
}
/* 5 · Otra persona. */
{
  limpia(); const id = empieza(JUAN, PED);
  ok(ctx.complBloque_(OTRA, []) === '' && !ctx.complFicha_(OTRA).includes('señora') && !ctx.complPuede_(OTRA, 'Es el 1204'), '5 · otro administrador no ve el pedido');
  const s = ctx.complSumar_(OTRA, id, 'Es el 1204', {}); ok(s.error && !buzon().length, '5 · ni le puede sumar nada aunque tenga el id');
  props.COMPLEMENTOS = JSON.stringify([{ orb: id, email: OTRA.email, dato: 'x', t: reloj }]);
  ctx.ORBITA_ACTUAL_ = { email: JUAN.email, ids: [id] }; ok(!ctx.complEntra_([{ role: 'user', content: 'a' }], {}), '5 · y un dato de otro correo nunca entra a su trabajo');
}
/* 6 · Nunca perdido. */
{
  limpia(); let id = empieza(JUAN, PED); ctx.complSumar_(JUAN, id, 'Es el 1204', { juan: 'es el 1204' });
  ctx.orbitaTermina_(JUAN.email, [id], '', { respuesta: 'x' });
  ok(ctx.complSobrante_(JUAN.email, [id]) === 1 && cola.length === 1 && cola[0].pedido.includes('1204') && cola[0].pedido.includes(PED) && !buzon().length, '6 · llegó tarde: vuelve como pedido, con el anterior a la vista');
  limpia(); id = empieza(JUAN, PED); ctx.complSumar_(JUAN, id, 'Es el 1204', {});
  ok(ctx.complRevisar_() === 0 && buzon().length === 1, '6 · mientras sigue en proceso, la pasada por minuto no lo toca');
  ctx.ORBITA_ACTUAL_ = { email: JUAN.email, ids: [id] }; ctx.complEntra_([{ role: 'user', content: 'a' }], {});
  reloj += 16 * 60000; ok(ctx.complRevisar_() === 1 && cola.length === 1 && !buzon().length, '6 · el trabajo murió aun después de recogerlo: vuelve como pedido');
  limpia(); id = empieza(JUAN, PED); ctx.complSumar_(JUAN, id, 'Es el 1204', {}); ctx.orbitaTermina_(JUAN.email, [id], '', {});
  const enc = ctx.vozSecEncolar_; ctx.vozSecEncolar_ = () => { throw new Error('candado'); };
  ok(ctx.complSobrante_(JUAN.email, [id]) === 0 && ctx.complRevisar_() === 0 && buzon().length === 1, '6 · si no se puede encolar, se queda en el buzón');
  ctx.vozSecEncolar_ = enc; ok(ctx.complRevisar_() === 1 && !buzon().length, '6 · y sale en la pasada siguiente');
  limpia(); id = empieza(JUAN, PED); ocupado = true; ok(ctx.complSumar_(JUAN, id, 'x', {}).error && !buzon().length, '6 · candado ocupado: lo dice, nunca «sumado»');
  ocupado = false; for (let i = 0; i < 8; i++) ctx.complSumar_(JUAN, id, 'dato ' + i + ' ' + 'x'.repeat(480), { juan: 'y'.repeat(400) });
  ok(ctx.complSumar_(JUAN, id, 'uno más', {}).error && props.COMPLEMENTOS.length < 9216, '6 · buzón lleno: lo dice, y cabe en la propiedad (' + props.COMPLEMENTOS.length + ' de 9216)');
}
/* 7 · El juez de envíos y Voice ID. */
{
  const prueba = (turno, dato, voz) => { limpia(); const id = empieza(JUAN, PED); ctx.complSumar_(JUAN, id, dato, { juan: dato, voz }); ctx.ORBITA_ACTUAL_ = { email: JUAN.email, ids: [id] }; ctx.ENVIO_FONDO_ = true; ctx.ENVIO_TURNO_ = turno; ctx.complEntra_([{ role: 'user', content: 'a' }], {}); return ctx.ENVIO_TURNO_; };
  ok(prueba('', 'sí, mándalo ya') === '', '7 · un complemento nunca da el sí de un envío');
  ok(prueba('sí, mándalo', 'mejor no lo mandes todavía') === '', '7 · «no lo mandes» quita el sí: queda como borrador');
  ok(prueba('sí, mándalo', 'es para el 1204') === 'sí, mándalo' && ctx.VOZID_FONDO_VOZ_ === false, '7 · un dato deja el sí como estaba');
  prueba('sí, mándalo', 'es el 1204', true); ok(ctx.VOZID_FONDO_VOZ_ === true, '7 · si vino de una llamada, Voice ID mira');
}
/* 8 · Conectado, y cuánto pesa en la ficha. */
{
  const ag = lee('agente.js'), vz = lee('voz.js');
  ok(/complBloque_\(adm, ORBITA_ACTUAL_/.test(sacar(ag, 'opAgente_')) && (sacar(ag, 'opAgenteBucle_').match(/complEntra_\(/g) || []).length === 2, '8 · el turno trae la lista y el bucle mira el buzón antes de pensar y antes de cerrar');
  ok(/complFicha_\(admI\)/.test(sacar(vz, 'vozInicio_')) && /complSobrante_\(/.test(sacar(lee('segundoplano.js'), 'spSalida_')) && /complRevisar_\(\)/.test(lee('Código.js')) && /complPuede_\(/.test(sacar(lee('vozfluida.js'), 'calleRapidaNucleo_')) && /complChico_\(/.test(lee('vozchico.js')), '8 · la ficha, la salida, la pasada por minuto, la voz rápida y el Hub chico');
  limpia(); for (let i = 0; i < 9; i++) { const id = empieza(JUAN, 'Pedido de ejemplo número ' + i + ' ' + 'palabra '.repeat(45)); if (i < 6) ctx.orbitaTermina_(JUAN.email, [id], '', { respuesta: 'resultado '.repeat(60) }); reloj += 1000; }
  lecturas = 0; const t = process.hrtime.bigint(), f = ctx.complFicha_(JUAN), ms = Number(process.hrtime.bigint() - t) / 1e6;
  ok((f.match(/\n· /g) || []).length === 5 && f.indexOf('EN PROCESO') < f.indexOf('terminado') && f.length <= 2600 && lecturas <= 3, '8 · como mucho 5 y primero lo que sigue en proceso; la ficha crece ' + f.length + ' caracteres en el peor caso, con ' + lecturas + ' lecturas de caché (' + ms.toFixed(1) + ' ms de cuenta)');
}
if (fallo) process.exit(1);
console.log('Complementos: OK.');

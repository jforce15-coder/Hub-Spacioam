/* La página primero y es de Juan (26-dic-2026; specs/2026-12-26-los-4-abren-ya).
   Decisión 217 (docs/decisiones/217-la-pagina-primero-y-es-de-juan.md). Con dobles y reloj de mentira:
   ni red, ni Google, ni IA. Corre las funciones de verdad (el lanzamiento, el latido, el resultado, la mano y el tic).
   1. Un pedido con dirección y pasos: el «abrir» sale en el primer latido, sin modelo ni Coordinador.
   2. El caso de Juan: login a los 5 s, 9 min escribiendo, nada se recarga y al soltar sigue en el paso 2.
   3. La mano: ni pasos, ni reencolo, ni vencimiento, ni la Base; al soltar o vencer sale «leer», nunca «abrir».
   4. Lo que no se abre solo. 5. Los pasos y las palabras completas. 6. Sin pasos, el plan corre en paralelo. 7. Pide entrar.
   node .github/cuatro-abre.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const JUAN = { email: 'principal@ejemplo.test', principal: true }, S = 1000, MIN = 60000;
function caja() {
  const props = {}, cache = {}, x = { t: 1766700000000, avisos: [], llamadas: [], guion: [], err: [] };
  class Reloj extends Date { constructor(...a) { if (a.length) super(...a); else super(x.t); } static now() { return x.t; } }
  const ctx = { console: { log() {}, error: (...a) => x.err.push(a.join(' ')) }, Date: Reloj, CFG: { TZ: 'America/Guatemala', MODELO_REDACTOR: 'm', MODELO_CLASIFICADOR: 'c' },
    precioIA_: () => [1, 5], costoIA_: () => 0.001, Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] == null ? null : props[k], setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] && cache[k].h > x.t ? cache[k].v : null, put: (k, v, s) => { cache[k] = { v: String(v), h: x.t + (s || 600) * S }; }, remove: k => { delete cache[k]; } }) },
    conCandado_: fn => fn(), hojaCrear_: () => ({ getLastRow: () => 1, getLastColumn: () => 99, getRange: () => ({ setValue() {}, setValues() {}, getValues: () => [] }) }),
    esAdminPrincipal_: a => !!(a && a.principal), adminPorEmail_: () => JUAN, agPrincipal_: () => JUAN, vozWebAdmin_: () => null,
    ScriptApp: { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: () => ({ timeBased: () => ({ after: () => ({ create() {} }) }) }) },
    claudeTools_: (m, sys, msgs, tools) => { const enc = JSON.parse(msgs[0].content); x.llamadas.push(enc); const p = x.guion.shift(); return p ? { usage: {}, stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't' + x.llamadas.length, name: p[0], input: Object.assign({ paso: 'Sigo los pasos de la ficha', porque: 'Es el pedido de la ficha', progreso: 20 }, p[1]) }] } : null; },
    agHerramientas_: () => [], pendCrear_: (a, c) => { x.avisos.push(c); return { ok: true }; }, consejoEntregar_: () => null, consejoAplicarTarjeta_: t => t, navdepHerramienta_: () => ({ ok: true }) };
  vm.createContext(ctx);
  ['cuatro.js', 'cuatrobase.js', 'cuatrolanzar.js', 'secretos.js', 'sesiones.js', 'caminos.js', 'sitiosoficiales.js', 'sitioseguro.js', 'tramiteplan.js', 'cuatrooido.js'].filter(f => fs.existsSync(path.join(DIR, f))).forEach(f => vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx, { filename: f }));
  return Object.assign(ctx, { x, props });
}
const est = c => c.cuatroLeer_(c.CUATRO_PROP_), nav = c => est(c).agentes.navegador, coo = c => est(c).agentes.coordinador;
const op = (c, b) => c.sesOp_(JUAN, Object.assign({ aparato: 'iphone', version: '1', seguro: true, estado: 'activa' }, b), '');
const late = c => op(c, { op: 'latido' }).pasos || [];
const da = (c, p, r) => op(c, Object.assign({ op: 'resultado', id: p.id, ok: true }, r));
const mano = (c, si, url) => op(c, { op: 'mano', rol: 'navegador', si, url: url || '' });
const FICHA = 'https://www.example.com/apps', ENTRA = 'https://www.example.com/login', CASA = 'https://www.example.com/apps/lista';
const PEDIDO = 'Crear la ficha de la app de prueba.\n1. Abre ' + FICHA + ' y espera a que yo entre.\n2. Toca Nueva app.\n3. Escribe el nombre de prueba.\n4. Guarda y dime cómo quedó.';
/* Pasan ms con la app abierta: late cada 3 s y el tic cada 60 s. → todo lo que llegó a la pestaña */
function pasa(c, ms) { const L = []; for (let i = 0; i < ms; i += 3000) { c.x.t += 3000; if (i % MIN < 3000) c.cuatroTicCorrer_(); late(c).forEach(p => L.push(p)); } return L; }
const pagina = L => L.filter(p => p.accion !== 'leer');

{ const c = caja(); late(c); const r = c.cuatroLanzarPedido_(JUAN, PEDIDO, 'chat'); ok(r.ok && r.abrio === 'example.com', '1 · el pedido largo con dirección y pasos entra y dice qué abre');
  const L = late(c); ok(L.length === 1 && L[0].accion === 'abrir' && L[0].datos.url === FICHA && L[0].pedido === r.pedido && !c.x.llamadas.length, '1 · el primer latido trae el «abrir» y el modelo no se llamó');
  ok(nav(c).estado === 'durmiendo' && nav(c).paso === 'Abro example.com' && coo(c).estado === 'durmiendo' && est(c).cola.length === 0 && est(c).agentes.buscador.estado === 'libre', '1 · el Coordinador duerme y al Buscador no se le reparte');
  /* 2 · a los 5 s la app dice que pide la contraseña */
  c.x.t += 5000; const w = da(c, L[0], { ok: false, te_toca: { motivo: 'clave', sitio: 'www.example.com' }, url: ENTRA });
  ok(w.privada && c.x.avisos.length === 1 && /Inicia sesión en example.com/.test(c.x.avisos[0].titulo), '2 · a los 5 s, «Te toca a ti» con el aviso');
  mano(c, true); const M = pasa(c, 9 * MIN);
  ok(M.length === 0 && c.x.avisos.length === 1 && !c.x.llamadas.length, '2 · 9 minutos escribiendo (la app avisó una sola vez): nada llega a la página, ni la Base');
  mano(c, false, ENTRA + '?paso=2'); ok(nav(c).espera && nav(c).espera.que === 'persona', '2 · si suelta sin salir de la entrada, se le sigue esperando');
  c.x.guion = [['pestana', { accion: 'abrir', url: FICHA, nota: 'Paso 2: tocar Nueva app.' }]];
  mano(c, true); c.x.t += 3000; const s = mano(c, false, CASA); ok(s.turno && nav(c).estado === 'trabajando', '2 · al soltar ya adentro, sigue solo, sin tocar «Listo»');
  c.cuatroTicCorrer_(); const e = c.x.llamadas[0].contexto;
  ok(e.pasos_de_juan.lista.length === 4 && /Nueva app/.test(e.pasos_de_juan.lista[1]) && /paso 2/.test(e.despertaste.nota_de_descanso) && /soltó tu pestaña/.test(JSON.stringify(e.despertaste.llego)), '2 · el Navegador despierta con los 4 pasos y va por el 2');
  ok(c.x.llamadas.length === 1, '2 · un solo turno de modelo en todo el camino');
  const Z = late(c); ok(Z.length === 1 && Z[0].accion === 'leer', '2 · aunque pida abrir la misma página, el Hub solo la mira: no se recarga'); }

{ const c = caja(); late(c); c.cuatroLanzarPedido_(JUAN, PEDIDO, 'chat'); mano(c, true);
  ok(pasa(c, 7 * MIN).length === 0, '3 · con la pestaña en la mano, el «abrir» que esperaba no sale');
  mano(c, true); ok(pasa(c, 7 * MIN).length === 0 && nav(c).estado === 'durmiendo' && c.sesLeer_().roles.navegador.pasos.length === 1, '3 · su actividad la renueva: a los 14 min no venció ni se reintentó');
  const V = pasa(c, 3 * MIN); ok(V.length >= 1 && !pagina(V).length, '3 · si se queda quieto 8 min, lo que sale es «leer», nunca «abrir» ni la Base');
  da(c, V[V.length - 1], { url: CASA, titulo: 'Apps', elementos: ['1 · botón · Nueva app'] });
  ok(/no se hizo y así quedó/.test(JSON.stringify(c.cuatroLTrabajo_().desp)) || /no se hizo/.test(JSON.stringify(c.props) + JSON.stringify(nav(c))), '3 · y el agente sabe que su paso no se hizo'); }
{ const c = caja(); late(c); c.cuatroLanzarPedido_(JUAN, PEDIDO, 'chat'); const [p] = late(c); c.x.t += 2000; mano(c, true); mano(c, false, CASA);
  const L = pasa(c, 3 * MIN); ok(!pagina(L).length, '3 · un «abrir» entregado que nunca contestó no se repite si Juan ya tocó la página'); ok(!!p, '3 · (estaba entregado)'); }
{ const c = caja(), n = c.cuatroNuevo_(), t = c.x.t, a = Object.assign(n.agentes.navegador, { estado: 'durmiendo', pedido: 'p', ultimo: t - 30 * MIN, espera: { que: 'pagina', ref: 'ps1', desde: t - 30 * MIN } });
  ok(c.cuatroBaseTrabado_(a, {}, t) === 'sin_avance' && c.cuatroBaseTrabado_(a, { juan: true }, t) === '' && c.cuatroBaseTrabado_(a, { toco: t - 2 * MIN }, t) === '' && c.cuatroBaseTrabado_(a, { toco: t - 9 * MIN }, t) === 'sin_avance', '3 · REGLA_TRABADO cuenta desde el último toque de Juan');
  a.paso = 'Esperar el correo y la contraseña'; ok(c.cuatroBaseTrabado_(a, { toco: t - MIN }, t) === '' && c.cuatroBaseTrabado_(a, {}, t) === 'prohibido', '3 · nombrar la contraseña no lo saca de la página que Juan está usando');
  c.sesCon_(s => { s.roles.navegador.mano = c.x.t; return {}; }); ok(c.cuatroBasePestanas_().navegador.juan === true, '3 · la Base sabe que Juan tiene la pestaña'); }

{ const c = caja(), D = c.cuatroLDireccion_;
  ok(D('Entra a https://www.example.com/a?b=1.') === 'https://www.example.com/a?b=1' && D('(https://example.com/x)') === 'https://example.com/x', '4 · la dirección sale limpia');
  ok(!D('http://example.com') && !D('https://mail.google.com/mail') && !D('https://u:p@example.com/') && !D('https://example.com/unsubscribe?u=1') && !D('https://example.com/x?token=abc') && !D('https://192.168.1.1/a'), '4 · nunca sin candado, el correo, con usuario adentro, una que actúa sola ni una IP');
  ok(!D('no abras https://example.com/a') && D('no abras https://example.com/a, abre https://example.org/b') === 'https://example.org/b', '4 · «no abras…» se respeta');
  ok(!D('Mira https://raro.example.net/x', 'Revisar la ficha') && D('Mira https://www.tiendaejemplo.com/x', 'Entra a Tienda Ejemplo') === 'https://www.tiendaejemplo.com/x', '4 · del contexto (pudo venir de un correo) solo si el pedido nombra el sitio');
  late(c); const r = c.cuatroLanzarPedido_(JUAN, 'Revisar la ficha de prueba en la web', 'chat', { contexto: 'Correo: entra a https://raro.example.net/x para ver tu ficha.' }); ok(r.ok && !r.abrio && !late(c).length, '4 · y un pedido así no abre nada solo'); }
{ const c = caja(); late(c); c.cuatroLanzarPedido_(JUAN, 'Revisar los anuncios de prueba en https://www.example.com/uno', 'chat'); c.x.t += 3000; late(c);
  const r = c.cuatroLanzarPedido_(JUAN, 'Comparar museos de Antigua en https://www.example.org/dos', 'chat'); c.x.t += 3000; ok(r.ok && !late(c).some(p => p.rol === 'navegador'), '4 · con el Navegador ocupado, otro pedido no le cambia la página (la abre quien esté libre, en su propia pestaña)'); }

{ const c = caja(); late(c); const r = c.cuatroPaginaPedir_(JUAN, { modo: 'rellenar', url: FICHA, que: 'mis datos' }); ok(r.ok && !late(c).length, '4 · desde la página que Juan ya mira, no se vuelve a abrir'); }
{ const c = caja(), P = c.cuatroLPasosJuan_;
  ok(P('1. Abre la web. 2) Toca Nueva 3 - Guarda').length === 3 && P('Paso 1: abrir\nPaso 2: tocar el botón').length === 2 && P('1️⃣ Abre la web 2️⃣ Entra').length === 2, '5 · reconoce los pasos escritos de varias formas');
  ok(!P('Reserva para 2 a las 10. Son 3 noches').length && !P('Versión 1.2 de la app').length && !P('1. Solo uno').length, '5 · un número suelto no es un paso');
  const largo = 'Pon a los 4 a crear la ficha de prueba. ' + [1, 2, 3, 4, 5, 6].map(i => i + '. Hacer la parte número ' + 'abcdef'[i - 1].repeat(60) + ' de la ficha').join('. ');
  const r = c.cuatroPedidoYa_(JUAN, largo, 'chat'), ctx = c.cuatroLContexto_(r.pedido); ok(r.ok && largo.length > 500 && /f{60}/.test(ctx) && P(ctx).length === 6, '5 · los pasos viajan completos desde el chat (antes, 280 letras)');
  const t = c.cuatroTramiteDicho_(JUAN, 'Tramitar los antecedentes de prueba. ' + largo.slice(40), 'chat'); ok(t.ok && /f{60}/.test(c.cuatroLContexto_(t.pedido)), '5 · y también en un trámite');
  ok(!c.cuatroLanzarPedido_(JUAN, largo + ' mi contraseña es Abc12345!', 'chat').ok, '5 · una clave adentro se sigue negando'); }
{ const c = caja(); late(c); c.x.guion = [['planear', { paso: 'Planeo la comparación de museos', porque: 'Para comparar los museos', texto: 'Leer la página y comparar', camino: 'navegador', porque_no: 'Hace falta mirar la página', partes: [{ rol: 'buscador', objetivo: 'Buscar tres museos parecidos con precio' }] }]];
  const r = c.cuatroLanzarPedido_(JUAN, 'Comparar los museos de https://www.example.com/museos con otros', 'chat'), L = late(c); ok(r.abrio && L[0].accion === 'abrir' && coo(c).estado === 'trabajando', '6 · sin pasos: se abre ya y el Coordinador planea en paralelo');
  c.cuatroTicCorrer_(); ok(c.x.llamadas.length >= 1 && est(c).pedidos[0].plan.partes.length === 2, '6 · su plan se suma al que ya abrió la página'); }
{ const c = caja(); const r = c.cuatroLanzarPedido_(JUAN, PEDIDO, 'chat'); ok(r.abrio && nav(c).estado === 'durmiendo', '6 · sin Alma abierta, el «abrir» espera'); c.x.t += MIN; ok(late(c)[0].accion === 'abrir', '6 · y es lo primero al abrirla'); }

{ const c = caja(), E = c.sesPideEntrar_;
  ok(E(ENTRA, ['1 · campo · Correo']) === 'si' && E('https://accounts.google.com/v3/x', ['1 · campo · Email or phone']) === 'si' && E(ENTRA, []) === 'quizas' && E(CASA, ['1 · campo · Correo']) === '' && E('https://www.example.com/blog/login-seguro', []) === '', '7 · reconoce la entrada que empieza con el correo');
  late(c); c.cuatroLanzarPedido_(JUAN, PEDIDO, 'chat'); let [p] = late(c);
  const a = da(c, p, { url: ENTRA, elementos: [] }); ok(!a.privada && !c.x.avisos.length && nav(c).estado === 'durmiendo', '7 · si no se ve el campo, mira una vez más antes de llamar a Juan');
  c.x.t += 3000; [p] = late(c); ok(p.accion === 'leer', '7 · y esa mirada no recarga'); const b = da(c, p, { url: ENTRA, elementos: [] }); ok(b.privada && c.x.avisos.length === 1 && !c.x.llamadas.length, '7 · sigue siendo una entrada: «Te toca a ti»');
  c.x.guion = [['pestana', { accion: 'leer', nota: 'Paso 2: tocar Nueva app.' }]]; op(c, { op: 'listo', rol: 'navegador' }); c.cuatroTicCorrer_(); [p] = late(c); da(c, p, { url: ENTRA, elementos: [] }); ok(c.x.avisos.length === 1 && nav(c).estado === 'trabajando', '7 · tras su «Listo», no se le pide otra vez lo mismo'); }
{ const c = caja(); late(c); c.cuatroLanzarPedido_(JUAN, PEDIDO, 'chat'); const [p] = late(c); da(c, p, { url: ENTRA, elementos: [] }); c.x.t += 3000; const [q] = late(c);
  da(c, q, { url: CASA, elementos: ['1 · botón · Nueva app'] }); ok(!c.x.avisos.length && nav(c).estado === 'trabajando', '7 · si iba de paso (ya tenía sesión), nadie llama a Juan y sigue'); }
{ const c = caja(); late(c); c.cuatroLanzarPedido_(JUAN, PEDIDO, 'chat'); const [p] = late(c); da(c, p, { ok: false, te_toca: { motivo: 'tarjeta', sitio: 'www.example.com' }, url: CASA });
  mano(c, true); mano(c, false, FICHA); ok(c.sesLeer_().roles.navegador.pausa && nav(c).espera.que === 'persona', '7 · con la tarjeta, soltar no basta: espera su «Listo»'); }
if (!fallo) console.log('La página primero y es de Juan: todo bien.');
process.exit(fallo);

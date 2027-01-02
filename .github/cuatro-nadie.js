/* Los 4 nunca se quedan callados cuando nadie corre su paso (26-dic-2026; specs/2026-12-26-los-4-sin-aparato). Con dobles y
   reloj de mentira: ni red, ni Google, ni IA. Corre la función de verdad (el tic, el latido y la píldora).
   1. El Navegador pide su pestaña y la app se cierra: a los 2 min la píldora dice la causa y sale UN aviso.
   2. Sin app desde el principio, con la tarea del Safari en la cola: lo mismo; al volver la app, sigue solo.
   3. Lo que NO debe avisar: la app abierta, el Safari trabajando, menos de 90 s, una prueba del robot. Una tarea que ya
      alguien tomó deja de decirlo y no se cancela al abrir Alma.
   4. Esperar un aparato no cuenta como trabado ni despierta al agente; a las 24 h, sí.
   5. La pausa por el límite de Google se dice una vez y nadie se traba por ella.
   node .github/cuatro-nadie.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const JUAN = { email: 'principal@ejemplo.test', principal: true }, MIN = 60000;
function caja() {
  const props = {}, cache = {}, x = { t: 1766700000000, avisos: [], turnos: 0, cupo: true, tarea: 'en_cola', cancel: 0, puesto: true };
  class Reloj extends Date { constructor(...a) { if (a.length) super(...a); else super(x.t); } static now() { return x.t; } }
  const ctx = { console: { log() {}, error: (...a) => x.err = (x.err || []).concat(a.join(' ')) }, Date: Reloj, CFG: { TZ: 'America/Guatemala', MODELO_REDACTOR: 'm', MODELO_CLASIFICADOR: 'c' },
    precioIA_: () => [1, 5], costoIA_: () => 0.001, Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] == null ? null : props[k], setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] && cache[k].h > x.t ? cache[k].v : null, put: (k, v, s) => { cache[k] = { v: String(v), h: x.t + (s || 600) * 1000 }; }, remove: k => { delete cache[k]; } }) },
    celdaSegura_: x => x, conCandado_: fn => fn(), hojaCrear_: () => ({ getLastRow: () => 1, getLastColumn: () => 99, getRange: () => ({ setValue() {}, setValues() {}, getValues: () => [] }) }),
    esAdminPrincipal_: a => !!(a && a.principal), adminPorEmail_: () => JUAN, agPrincipal_: () => JUAN, vozWebAdmin_: () => null,
    ScriptApp: { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: () => ({ timeBased: () => ({ after: () => ({ create() {} }) }) }) },
    cupoCanal_() {}, cupoFuncion_() {}, cupoPermite_: () => x.cupo, claudeTools_: () => { x.turnos++; return null; }, agHerramientas_: () => [],
    avisoPonerPuesto_: (adm, tipo, d) => { if (x.puesto) x.avisos.push({ tipo, d }); return { puesto: x.puesto }; }, avisoPoner_: (adm, tipo, d) => { x.avisos.push({ tipo, d }); },
    navdepHerramienta_: (adm, i) => { if (i.accion === 'cancelar') { x.cancel++; return { ok: true }; } return { ok: true, tarea: ctx.navdepTarea_({ id: i.id, estado: x.tarea }) }; } };
  vm.createContext(ctx);
  ['cuatro.js', 'cuatrobase.js', 'cuatrolanzar.js', 'pideclaro.js', 'secretos.js', 'sesiones.js', 'caminos.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx, { filename: f }));
  const nd = fs.readFileSync(path.join(DIR, 'navegacion.js'), 'utf8');
  vm.runInContext(nd.match(/var NAVDEP_ESTADOS_ = .*;/)[0] + nd.match(/function navdepTarea_\([\s\S]*?\n}/)[0], ctx);
  return Object.assign(ctx, { x, props });
}
/* Un pedido con el Navegador trabajando y el Coordinador dormido esperándolo. */
function arma(c, prueba) {
  c.cuatroLanzarPedido_(JUAN, 'Revisar la ficha de la app de ejemplo', 'chat');
  c.cuatroCon_(c.CUATRO_PROP_, (e, t) => {
    const p = e.pedidos[0]; if (prueba) p.prueba = 1;
    c.cuatroEsperar_(e, t, 'coordinador', { que: 'persona', ref: 'equipo', nota: 'Junta lo del equipo al despertar.' });
    Object.assign(e.agentes.navegador, { estado: 'trabajando', pedido: p.id, objetivo: 'Abrir la ficha', paso: 'Abro la ficha', desde: t, ultimo: t });
    return {};
  });
}
const nav = c => c.cuatroLeer_(c.CUATRO_PROP_).agentes.navegador;
const pild = c => c.cuatroPildora_(c.cuatroLeer_(c.CUATRO_PROP_), c.x.t, c.cuatroTopes_(), {}).agentes.find(a => a.rol === 'navegador').paso;
const late = c => c.sesOp_(JUAN, { op: 'latido', aparato: 'iphone', version: '1', seguro: true, estado: 'activa' }, '');
const pasa = (c, ms, tic) => { c.x.t += ms; if (tic !== false) c.cuatroTicCorrer_(); };
const pide = c => c.cuatroLAfuera_(JUAN, 'navegador', { tipo: 'pestana', pedido: nav(c).pedido }, { accion: 'abrir', url: 'https://www.example.com/ficha', paso: 'Abro la ficha', porque: 'x', nota: 'Leer la ficha al despertar.' });
const safari = c => c.cuatroCon_(c.CUATRO_PROP_, (e, t) => c.cuatroEsperar_(e, t, 'navegador', { que: 'pagina', ref: 't-1', nota: 'Leer la ficha al despertar.' }));
const DICE = /Abre Alma en tu iPhone o iPad/;

{ const c = caja(); arma(c); late(c); const r = pide(c); ok(r.r.ok && nav(c).estado === 'durmiendo', '1 · con la app abierta, su paso entra a la cola y duerme');
  pasa(c, 50000); ok(!c.x.avisos.length && !DICE.test(pild(c)), '1 · antes de 90 s no avisa');
  pasa(c, 70000); ok(c.x.avisos.length === 1 && c.x.avisos[0].tipo === 'cuatro_sin_aparato' && DICE.test(pild(c)), '1 · la app se cerró: a los 2 min la píldora dice la causa y sale el aviso');
  const turnos = c.x.turnos; for (let i = 0; i < 20; i++) pasa(c, 2 * MIN);
  ok(c.x.avisos.length === 1, '1 · 40 min después sigue siendo UN aviso'); ok(c.x.turnos === turnos && nav(c).estado === 'durmiendo', '4 · y no despierta, no gasta y no se traba');
  late(c); ok(nav(c).estado === 'trabajando' && !DICE.test(pild(c)), '1 · al abrir Alma sigue solo (su paso ya había vencido)'); }
{ const c = caja(); arma(c); safari(c); pasa(c, 2 * MIN);
  ok(c.x.avisos.length === 1 && DICE.test(pild(c)), '2 · sin app y con la tarea del Safari en la cola: la causa y un aviso');
  c.x.tarea = 'caducada'; for (let i = 0; i < 10; i++) pasa(c, 2 * MIN); ok(nav(c).estado === 'durmiendo' && c.x.avisos.length === 1, '2 · si esa tarea caduca, sigue esperando sin dar vueltas');
  late(c); ok(nav(c).estado === 'trabajando' && c.x.cancel === 1, '2 · al abrir Alma, sigue desde su pestaña y la tarea del Safari se cancela'); }
{ const c = caja(); arma(c); safari(c); c.x.tarea = 'en_curso'; pasa(c, 3 * MIN); ok(!c.x.avisos.length && !DICE.test(pild(c)), '3 · el Safari trabajando: no avisa'); }
{ const c = caja(); arma(c); safari(c); pasa(c, 2 * MIN); const antes = DICE.test(pild(c)); c.x.tarea = 'en_curso'; pasa(c, MIN);
  ok(antes && !DICE.test(pild(c)), '3 · estaba en la cola y el Safari la tomó: deja de decir que abras Alma');
  late(c); pasa(c, MIN); ok(c.x.cancel === 0 && nav(c).estado === 'durmiendo', '3 · y al abrir Alma no se cancela lo que ya está en marcha');
  c.x.tarea = 'hecha'; pasa(c, MIN); ok(c.x.turnos === 1 && nav(c).estado !== 'durmiendo', '3 · al terminar, despierta y toma su turno'); }
[10, 40].forEach(min => { const c = caja(); arma(c); safari(c); for (let i = 0; i < min; i += 2) pasa(c, 2 * MIN); c.x.tarea = 'en_curso'; for (let i = 0; i < 5; i++) pasa(c, MIN); late(c); pasa(c, MIN);
  ok(c.x.cancel === 0 && nav(c).estado === 'durmiendo' && !DICE.test(pild(c)), '3 · ' + min + ' min en la cola y luego el Safari la toma: no se toma por trabada ni se cancela');
  for (let i = 0; i < 10; i++) pasa(c, MIN); ok(c.x.cancel === 1, '3 · y si ya en marcha pasa mucho sin avanzar, se sigue tomando por trabada'); });
{ const c = caja(); arma(c); late(c); pide(c); for (let i = 0; i < 8; i++) { pasa(c, 15000); late(c); } ok(!c.x.avisos.length && !DICE.test(pild(c)), '3 · la app abierta y latiendo: no avisa'); }
{ const c = caja(); arma(c, true); safari(c); pasa(c, 3 * MIN); ok(!c.x.avisos.length, '3 · una prueba del robot no le avisa a Juan'); }
{ const c = caja(); arma(c); safari(c); c.x.puesto = false; pasa(c, 2 * MIN); c.x.puesto = true; pasa(c, 2 * MIN); ok(c.x.avisos.length === 1, '3 · si el aviso no quedó puesto, el tic siguiente lo intenta otra vez'); }
{ const c = caja(); arma(c); safari(c); pasa(c, 2 * MIN); const a = nav(c); ok(c.cuatroBaseTrabado_(a, {}, c.x.t + 3600000) === '' && c.cuatroBaseTrabado_(a, {}, c.x.t + 25 * 3600000) === 'sin_avance', '4 · esperar un aparato no es estar trabado; pasadas las 24 h, sí'); }
{ const c = caja(); arma(c); c.x.cupo = false; for (let i = 0; i < 4; i++) pasa(c, 9 * MIN);
  ok(c.x.avisos.length === 1 && c.x.avisos[0].tipo === 'cuatro_pausa' && /En pausa/.test(pild(c)), '5 · la pausa por el límite de Google se ve y se avisa una vez'); ok(nav(c).estado === 'trabajando' && !nav(c).reintento, '5 · y en pausa nadie se da por trabado');
  c.x.cupo = true; pasa(c, MIN); ok(!/En pausa/.test(pild(c)), '5 · al bajar, la pausa se quita sola'); }
{ const c = caja(); arma(c); safari(c); pasa(c, 2 * MIN); c.x.tarea = 'en_curso'; c.x.t += 20000; late(c); ok(c.x.cancel === 0 && nav(c).estado === 'durmiendo' && !DICE.test(pild(c)), '3 · el Safari la tomó y Juan abre Alma antes de la siguiente revisión: no se cancela');
  c.x.tarea = 'hecha'; pasa(c, MIN); ok(c.x.turnos === 1 && nav(c).estado !== 'durmiendo', '3 · y al terminar, llega su resultado'); }
{ const c = caja(); arma(c); safari(c); pasa(c, 2 * MIN); c.x.tarea = 'hecha'; c.x.t += 20000; late(c); ok(c.x.cancel === 0 && nav(c).estado === 'durmiendo', '3 · si ya había terminado, abrir Alma no pierde su resultado'); }
if (!fallo) console.log('Los 4 dicen por qué esperan: todo bien.');
process.exit(fallo);

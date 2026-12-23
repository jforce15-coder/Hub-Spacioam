/* Sin ninguna app de Alma abierta, el seguimiento va por Alma (Juan, 20-dic-2026; Decisión 180). Con dobles, sin red:
   1. Un paso de página que vence porque ningún aparato late ya no despierta al agente con un error: espera «Abre Alma».
   2. En un trámite, eso es su «te toca» (toca «app», abre Los 4): sale en la isla y en la notificación, una vez.
   3. Sin trámite, el aviso de Los 4 (Centro de mando y notificación) con el texto «Abre Alma».
   4. Late un aparato (Alma abierta): el agente despierta solo y pide su paso otra vez; «Ya lo hice» no marca el paso hecho.
   5. Si el agente no dormía esperando ese paso, el error de siempre (nada se queda colgado).
   node .github/sin-app.js [carpeta apps-script]
   Decisión 180 (docs/decisiones/180-sin-app-sigue-por-alma.md) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const PRINCIPAL = { email: 'principal@ejemplo.test', nombre: 'Principal', principal: true };

function caja() {
  const props = {}, cache = {}, x = { tarjetas: [], avisos: [], disparadores: [] };
  const ctx = { console, JSON, String, Number, Object, Array, RegExp, Date, Math, isFinite, Error, encodeURIComponent, decodeURIComponent,
    CFG: { TZ: 'America/Guatemala', MODELO_REDACTOR: 'modelo-mediano', MODELO_CLASIFICADOR: 'modelo-chico' },
    precioIA_: () => [1, 5], costoIA_: () => 0.001,
    Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10), base64EncodeWebSafe: s => Buffer.from(String(s)).toString('base64') },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] == null ? null : props[k], setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] == null ? null : cache[k], put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    conCandado_: fn => fn(), agPrincipal_: () => PRINCIPAL, adminPorEmail_: () => PRINCIPAL, esAdminPrincipal_: a => !!(a && a.principal),
    ScriptApp: { getProjectTriggers: () => [], deleteTrigger: () => {}, newTrigger: fn => ({ timeBased: () => ({ after: ms => ({ create: () => { x.disparadores.push({ fn, ms }); } }) }) }) },
    pendCrear_: (adm, c, o) => { x.tarjetas.push({ c, o }); return { ok: true }; },
    vozAvisoPoner_: (adm, texto, id, o) => { x.avisos.push({ texto, id, o }); return { id }; },
    sesBitacora_: () => {} };
  vm.createContext(ctx);
  ['cuatro.js', 'cuatrobase.js', 'cuatrolanzar.js', 'sesiones.js', 'caminos.js', 'sitioseguro.js', 'tramiteplan.js', 'tramitepasos.js', 'avisotexto.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
  ctx.sesBitacora_ = () => {};   // la hoja de la bitácora no hace falta aquí
  ctx.vozAvisoPoner_ = (adm, texto, id, o) => { x.avisos.push({ texto, id, o }); return { id }; };
  Object.assign(ctx, { _x: x, _props: props, _cache: cache });
  return ctx;
}

/* El Navegador de un pedido duerme esperando el paso «abrir» de su pestaña; ningún aparato late desde hace 6 min. */
function armar(c, conTramite) {
  const topes = c.cuatroTopesDe_(() => null);
  let pedido = '';
  c.cuatroCon_(c.CUATRO_PROP_, (e, t) => {
    c.cuatroEncender_(e, t, topes, 'P');
    const pa = c.cuatroPedir_(e, t, 'Quiero sacar la cita del pasaporte', 'pagina'); pedido = pa.pedido;
    c.cuatroPreviosPoner_(e, t, pedido, [{ i: 0, rol: 'navegador', objetivo: 'Paso previo: abrir la sede oficial de citas del pasaporte' }]);
    const w = c.cuatroEsperar_(e, t, 'navegador', { que: 'pagina', ref: 'ps-cita1', nota: 'Espero la sede de citas; al llegar, busco el botón de cita.' });
    if (!w.ok) throw new Error('no durmió: ' + w.error);
    return {};
  });
  if (conTramite) c.tramiteGuardar_({ id: pedido, que: 'Quiero sacar la cita del pasaporte', creado: Date.now(), hechos: {},
    pasos: [{ t: 'Abrir la sede oficial de citas', sitio: 'sede.ejemplo.gob.es', previo: true }, { t: 'Entrar con tu cuenta', sitio: 'sede.ejemplo.gob.es', toca: 'login' }] });
  c.sesCon_((s, t) => {
    const p = c.sesValidarPaso_('navegador', 'abrir', { url: 'https://sede.ejemplo.gob.es/citas' }).paso;
    const r = c.sesEncolar_(s, t - 6 * 60000, 'navegador', p, 'ps-cita1', 'iphone');
    if (!r.ok) throw new Error('no encoló: ' + r.error);
    return {};
  });
  return pedido;
}
const estado = c => c.cuatroCon_(c.CUATRO_PROP_, () => ({})).estado;

/* 1 y 2 · Trámite: espera «Abre Alma», sale su «te toca» una vez */
{
  const c = caja(), pedido = armar(c, true);
  const n = c.sesVencer_(estado(c));
  const nav = estado(c).agentes.navegador;
  ok(n === 1 && nav.estado === 'durmiendo' && nav.espera.que === 'persona' && nav.espera.ref === 'sinapp-navegador' && /Abre Alma/.test(nav.espera.aviso), 'sin ninguna app abierta, el paso vence y el Navegador espera «Abre Alma» (no despierta con un error)');
  ok(c._x.tarjetas.length === 0, 'en un trámite no sale la tarjeta de Los 4: avisa su «te toca»');
  const tr = c.tramiteCargar_(pedido), vi = c.tramiteVista_(tr, c.cuatroPedido_(estado(c), pedido), estado(c).agentes);
  ok(vi.estado === 'te_toca' && vi.te_toca.app === true && vi.te_toca.toca === 'app' && vi.te_toca.abrir === c.TRAMITE_ABRIR_LOS4_ && /Abre Alma/.test(vi.te_toca.porque), 'el trámite dice «Te toca a ti: Abre Alma» y Abrir lleva a Los 4, no al sitio');
  const l = c.tramitesRevisar_(), l2 = c.tramitesRevisar_();
  const av = c._x.avisos.filter(a => a.o && a.o.tipo === 'tramite_te_toca');
  ok(l.length === 1 && l2.length === 1 && av.length === 1 && /^Abre Alma para que Los 4 sigan/.test(av[0].texto) && av[0].o.titulo === 'Abre Alma', 'el aviso «tramite_te_toca» (isla y notificación) sale una sola vez');
  ok(/:app$/.test(Object.keys(c.tramiteCargar_(pedido).avisado)[0] || ''), 'su clave es propia: un «te toca» del mismo paso antes no lo calla');
  const ya = c.tramiteYaLoHice_(PRINCIPAL, pedido, vi.te_toca.i);
  ok(ya.ok && !Object.keys(c.tramiteCargar_(pedido).hechos).length && estado(c).agentes.navegador.estado === 'trabajando', '«Ya lo hice» despierta al Navegador y no marca el paso como hecho');
}

/* 3 y 4 · Sin trámite: el aviso de Los 4; late el iPhone y sigue solo */
{
  const c = caja(); armar(c, false);
  c.sesVencer_(estado(c));
  ok(c._x.tarjetas.length === 1 && /Abre Alma/.test(c._x.tarjetas[0].c.resumen) && c._x.tarjetas[0].o.push === true, 'sin trámite, la tarjeta de Los 4 con notificación: «Abre Alma…»');
  ok(c.sesSinAppEspera_(estado(c).agentes.navegador), 'el Navegador espera a Alma');
  const r = c.sesOp_(PRINCIPAL, { op: 'latido', aparato: 'iphone', version: '1' }, '');
  const nav = estado(c).agentes.navegador;
  ok(r.ok && nav.estado === 'trabajando' && !nav.espera, 'al abrir Alma (late el iPhone), el Navegador despierta solo');
  const t = c.cuatroLTrabajo_().desp.navegador || {};
  ok(t.llego && t.llego.que === 'persona' && /pide otra vez el paso/.test((t.llego.dato || {}).nota || ''), 'despierta con la nota de pedir su página otra vez');
  ok(c.sesSinAppDespertar_(estado(c)) === 0, 'un segundo latido no despierta a nadie más');
  /* vuelve a vencer sin aparato: la tarjeta no se repite (una vez por rol y pedido) */
  c.cuatroCon_(c.CUATRO_PROP_, (e, t) => { c.cuatroEsperar_(e, t, 'navegador', { que: 'pagina', ref: 'ps-cita2', nota: 'Espero la sede de citas otra vez; al llegar, busco el botón.' }); return {}; });
  delete c._cache.ses_lat_iphone;
  c.sesCon_((s, t) => { s.roles.navegador.pasos = []; const p = c.sesValidarPaso_('navegador', 'abrir', { url: 'https://sede.ejemplo.gob.es/citas' }).paso; c.sesEncolar_(s, t - 6 * 60000, 'navegador', p, 'ps-cita2', 'iphone'); return {}; });
  c.sesVencer_(estado(c));
  ok(c.sesSinAppEspera_(estado(c).agentes.navegador) && c._x.tarjetas.length === 1 && !/«/.test(c._x.tarjetas[0].c.resumen), 'al volver a esperar, la tarjeta no se repite y su texto no lleva el pedido');
  /* una pestaña de Safari solo despierta a su rol */
  ok(c.sesSinAppDespertar_(estado(c), { rol: 'buscador' }) === 0 && c.sesSinAppEspera_(estado(c).agentes.navegador), 'la pestaña de Safari de otro rol no despierta al Navegador');
  ok(c.sesSinAppDespertar_(estado(c), { pedido: 'otro-pedido' }) === 0, '«Ya lo hice» de otro trámite no lo despierta');
}

/* 5 · Si no dormía esperando ese paso, el error de siempre */
{
  const c = caja(); armar(c, false);
  c.cuatroCon_(c.CUATRO_PROP_, e => { e.agentes.navegador.espera.ref = 'ps-otro'; return {}; });
  c.sesVencer_(estado(c));
  const nav = estado(c).agentes.navegador;
  ok(!c.sesSinAppEspera_(nav) && c._x.tarjetas.length === 0, 'sin un agente esperando ese paso, no se inventa la espera');
}

/* Estático */
const SES = leer('sesiones.js');
ok(/Decisión 180/.test(SES) && /sinApp: nadie/.test(SES) && /sesSinAppDespertar_\(ce, rolSafari \? \{ rol: rolSafari \} : null\)/.test(SES), 'sesiones.js marca sinApp, cita la Decisión 180 y despierta en el latido');
ok(fs.existsSync(path.join(__dirname, '..', 'docs', 'decisiones', '180-sin-app-sigue-por-alma.md')), 'la Decisión 180 existe');
process.exit(fallo);

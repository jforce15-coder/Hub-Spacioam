/* Prueba de la Tarjeta de Alma (apps-script/tarjetaalma.js; Decisión 071; specs/2026-12-16-tarjeta-alma). Con dobles:
   propiedades, caché, hojas, Mercury y el Libro son de mentira; nada sale a la red ni gasta.
   1. La regla (tjaDecidir_), con montos de prueba (25 al día, 400 al mes; los reales viven en la propiedad TARJETA_ALMA): dentro y con tarea → sola; arriba del día → pide sí; sin tarea → pide sí aunque sea 1; arriba
      del máximo mensual → no, ni con el sí; lo autorizado sin llenar cuenta.
   2. La tarea del dueño (tjaTarea_): solo un pedido en curso, del dueño (no del robot ni de prueba), que pide comprar y
      cuya compra nombra algo del pedido; «sin pagar» no es una tarea de compra.
   3. De punta a punta: llegue_al_pago autoriza (sola) o se detiene en «Aprobar compra»; el sí del dueño autoriza; el paso
      «tarjeta» se niega sin autorización y al Buscador; en el latido la tarjeta va SOLO en la entrega (nunca en el estado,
      la bitácora ni el paso guardado); seco sin llave; Safari, otro sitio o autorización vencida → sin tarjeta; al llenar
      se cuenta una vez y va al Libro.
      Con tarjeta en el aparato (latido tarjeta_local: true): van la compra y local, nunca una tarjeta, y Mercury ni se toca.
   4. Estático: ningún monto de Juan en el código, la llave en llaves.js, nada de la respuesta de Mercury al registro.
   node .github/tarjeta-alma.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const TJA = leer('tarjetaalma.js');
const PRINCIPAL = { email: 'principal@ejemplo.test', nombre: 'Principal', principal: true };
const TARJETA = { cardNumber: '4111111111111111', expirationDate: '2029-07', cvc: '123' };   // número de prueba de Visa

function caja() {
  const props = {}, cache = {}, hojas = {}, x = { fetch: [], libro: [], logs: [] };
  const log = (...a) => x.logs.push(a.map(String).join(' '));
  const ctx = { console: { log, error: log, warn: log }, JSON, String, Number, Object, Array, RegExp, Date, Math, isFinite, Error, encodeURIComponent,
    CFG: { TZ: 'America/Guatemala', MODELO_REDACTOR: 'modelo-mediano', MODELO_CLASIFICADOR: 'modelo-chico' },
    precioIA_: () => [1, 5], costoIA_: () => 0.001, Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] == null ? null : props[k], setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] == null ? null : cache[k], put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    conCandado_: fn => fn(),
    hojaCrear_: (n, cab) => { const f = hojas[n] = hojas[n] || [cab]; return { getLastRow: () => f.length, getLastColumn: () => f[0].length, getRange: (r, c, nr) => ({ setValue: v => { f[r - 1][c - 1] = v; }, setValues: v => { v.forEach((y, i) => { f[r - 1 + i] = y; }); }, getValues: () => f.slice(r - 1, r - 1 + nr) }) }; },
    adminPorEmail_: () => PRINCIPAL, esAdminPrincipal_: a => !!(a && a.principal), vozWebAdmin_: () => null, agPrincipal_: () => PRINCIPAL,
    ScriptApp: { getProjectTriggers: () => [], deleteTrigger: () => {}, newTrigger: () => ({ timeBased: () => ({ after: () => ({ create: () => {} }) }) }) },
    pendCrear_: () => ({ ok: true }), navdepHerramienta_: () => ({ ok: true }),
    uf_: (u, o) => ctx.UrlFetchApp.fetch(u, o),
    libroAnotar_: (adm, inp) => { x.libro.push(inp); return { ok: true }; },
    UrlFetchApp: { fetch: (url, o) => { x.fetch.push({ url, auth: (o.headers || {}).Authorization }); return { getResponseCode: () => 200, getContentText: () => JSON.stringify(TARJETA) }; } } };
  vm.createContext(ctx);
  ['cuatro.js', 'cuatrobase.js', 'cuatrolanzar.js', 'sesiones.js', 'caminos.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
  vm.runInContext(TJA, ctx, { filename: 'tarjetaalma.js' });
  Object.assign(ctx, { _x: x, _props: props, _cache: cache, _hojas: hojas });
  return ctx;
}
const en = (c, src) => vm.runInContext(src, c);

/* 1. La regla */
{
  const c = caja(), cfg = { dia: 25, mes: 400 }, g = (d, m, r) => ({ dia: d, mes: m, res: r || 0 }), T = { ok: true }, NO = { ok: false };
  const d = (gg, usd, t, si) => c.tjaDecidir_(cfg, gg, usd, t, si);
  ok(d(g(0, 0), 12, T) === 'sola', 'Dentro del monto sin preguntar y con tarea del dueño: paga sola');
  ok(d(g(20, 100), 12, T) === 'pide_si', 'Pasa el monto sin preguntar del día: pide sí');
  ok(d(g(0, 0), 1, NO) === 'pide_si', 'Sin tarea del dueño: pide sí aunque sea de 1 US$');
  ok(d(g(0, 0), 1, null) === 'pide_si', 'Sin tarea (null): pide sí');
  ok(d(g(0, 395), 12, T) === 'no' && d(g(0, 395), 12, null, true) === 'no', 'Arriba del máximo mensual: no, ni con el sí del dueño');
  ok(d(g(0, 380), 20, null, true) === 'sola' && d(g(0, 380), 21, null, true) === 'no', 'El máximo mensual se puede tocar, nunca pasar');
  ok(d(g(0, 0, 20), 12, T) === 'pide_si' && d(g(0, 0, 390), 12, null, true) === 'no', 'Lo autorizado sin llenar cuenta para el día y el mes');
  ok(c.tjaDecidir_({ dia: 0, mes: 0 }, g(0, 0), 5, T, true) === 'no', 'Sin configurar: no (paga Juan)');
  ok(d(g(0, 0), 0, T) === 'no' && c.tjaUsd_({ monto: 100, moneda: 'GTQ' }) === 0 && c.tjaUsd_({ monto: 100, moneda: 'GTQ', monto_usd: 13 }) === 13, 'Sin monto en dólares no se puede contar: no');
}
/* 2. La tarea del dueño */
{
  const c = caja(), a = { pedido: 'p1', objetivo: 'compra lo que sea' };
  const ped = o => Object.assign({ id: 'p1', estado: 'en_curso', origen: 'chat', objetivo: 'Pídeme comida de Pollo Campero para la cena' }, o || {});
  ok(c.tjaTarea_(ped(), a, 'Comida de Pollo Campero').ok, '«Pídeme comida…» y la compra es esa comida: tarea del dueño');
  ok(c.tjaTarea_(ped({ objetivo: 'Pídeme un Uber al aeropuerto' }), a, 'Viaje en Uber al aeropuerto').ok, '«Pídeme un Uber»: tarea del dueño');
  ok(!c.tjaTarea_(ped(), a, 'Suscripción de música premium').ok, 'Una compra que no nombra nada del pedido: no es su tarea');
  ok(!c.tjaTarea_(ped({ objetivo: 'Busca hoteles en Antigua para enero' }), a, 'Hotel en Antigua').ok, 'Un pedido que no pide comprar: no respalda la compra');
  ok(!c.tjaTarea_(ped({ objetivo: 'Revisa precios de hoteles en Antigua, solo leyendo y sin pagar' }), a, 'Hotel en Antigua').ok, '«sin pagar» no es una tarea de compra');
  ok(!c.tjaTarea_(ped({ origen: 'robot' }), a, 'Comida de Pollo Campero').ok && !c.tjaTarea_(ped({ prueba: 1 }), a, 'Comida de Pollo Campero').ok, 'Un pedido del robot o de prueba no es del dueño');
  ok(!c.tjaTarea_(ped({ estado: 'hecho' }), a, 'Comida de Pollo Campero').ok && !c.tjaTarea_(ped(), { pedido: 'p2' }, 'Comida de Pollo Campero').ok && !c.tjaTarea_(null, a, 'Comida').ok, 'Pedido cerrado, de otro agente o sin pedido: no');
}
/* 3. De punta a punta */
{
  const c = caja(), P = c._props, ahora = Date.now();
  P.TARJETA_ALMA = JSON.stringify({ dia: 25, mes: 400, tarjeta: 'card-abc-123456' });
  const e = { agentes: { navegador: { estado: 'trabajando', pedido: 'p1', objetivo: 'Pedir la cena', rol: 'navegador' } }, pedidos: [{ id: 'p1', estado: 'en_curso', origen: 'chat', objetivo: 'Pídeme comida de Pollo Campero para la cena' }] };
  const pago = { que: 'Comida de Pollo Campero', sitio: 'https://www.campero.com/checkout', monto: 14, moneda: 'USD' };
  ok(c.tjaAlPago_(e, ahora, 'navegador', { que: 'x', sitio: 'nada' }).error, 'llegue_al_pago sin qué ni sitio: se niega');
  const r1 = c.tjaAlPago_(e, ahora, 'navegador', pago), g1 = JSON.parse(P.TARJETA_ALMA_GASTO);
  ok(r1.como === 'sola' && g1.aut.navegador && g1.aut.navegador.sitio === 'campero.com' && g1.aut.navegador.usd === 14, 'Pedido del dueño dentro del monto: autorizada una compra en campero.com por 14');
  ok(c.tjaAlPago_(e, ahora, 'navegador', Object.assign({}, pago, { monto: 20 })).como === 'pide_si', 'Otra compra que con lo autorizado pasa el monto del día: pide sí');
  ok(c.tjaAlPago_(e, ahora, 'navegador', Object.assign({}, pago, { que: 'Tarjeta de regalo' })).como === 'pide_si', 'Algo que no es del pedido: pide sí');
  ok(c.sesValidarPaso_('navegador', 'tarjeta', { pagar: true }).ok && !c.sesValidarPaso_('buscador', 'tarjeta', {}).ok, 'El paso tarjeta: el Navegador con autorización sí; el Buscador nunca');
  ok(!c.sesValidarPaso_('navegador', 'tarjeta', { numero: '4111111111111111' }).paso.datos.numero, 'El paso tarjeta no lleva datos del agente (solo pagar)');
  // El latido: la tarjeta solo en la entrega
  en(c, "var _s = sesLeer_(); _s.roles.navegador.urls = { iphone: 'https://www.campero.com/checkout/pago' }; _s.roles.navegador.url = 'https://www.campero.com/checkout/pago'; sesGuardar_(_s);");
  en(c, "sesCon_(function (s, t) { return sesEncolar_(s, t, 'navegador', sesValidarPaso_('navegador', 'tarjeta', { pagar: true }).paso, null, 'iphone'); });");
  const seco = en(c, "sesOp_(agPrincipal_(), { op: 'latido', aparato: 'iphone' }, '')").pasos.filter(p => p.accion === 'tarjeta')[0];
  ok(seco && !seco.datos.tarjeta && /Modo seco/.test(seco.datos.no) && !c._x.fetch.length, 'Sin MERCURY_TOKEN: modo seco, sin pedir nada a Mercury');
  P.MERCURY_TOKEN = 'llave-de-prueba';
  en(c, "var _s = sesLeer_(); _s.roles.navegador.pasos.forEach(function (p) { p.a = ''; p.te = 0; }); sesGuardar_(_s);");
  const lat = en(c, "sesOp_(agPrincipal_(), { op: 'latido', aparato: 'iphone' }, '')"), pt = lat.pasos.filter(p => p.accion === 'tarjeta')[0];
  ok(pt && pt.datos.tarjeta && pt.datos.tarjeta.numero === TARJETA.cardNumber && pt.datos.tarjeta.mes === 7 && pt.datos.tarjeta.anio === 2029 && pt.datos.pagar === true, 'Con la llave: la tarjeta va en la entrega del paso (número, mes, año, CVC)');
  ok(c._x.fetch.length === 1 && /vault-api\.mercury\.com\/api\/v1\/cards\/card-abc-123456\/reveal$/.test(c._x.fetch[0].url) && c._x.fetch[0].auth === 'Bearer llave-de-prueba', 'Mercury: Vault API reveal de esa tarjeta, con la llave en el encabezado');
  const todo = JSON.stringify(P) + JSON.stringify(c._cache) + JSON.stringify(c._hojas) + c._x.logs.join('\n');
  ok(todo.indexOf(TARJETA.cardNumber) < 0 && todo.indexOf('"123"') < 0, 'La tarjeta no queda en propiedades, caché, bitácora ni registro');
  ok(en(c, "sesLeer_().roles.navegador.pasos[0].datos.tarjeta") === undefined, 'El paso guardado sigue sin tarjeta');
  const saf = c.tjaEntrega_({ id: 'x', rol: 'navegador', accion: 'tarjeta', datos: {} }, 'https://www.campero.com/', true);
  const otro = c.tjaEntrega_({ id: 'x', rol: 'navegador', accion: 'tarjeta', datos: {} }, 'https://campero.com.evil.test/', false);
  const sub = c.tjaEntrega_({ id: 'x', rol: 'navegador', accion: 'tarjeta', datos: {} }, 'https://pagos.campero.com/', false);
  const nadie = c.tjaEntrega_({ id: 'x', rol: 'buscador', accion: 'tarjeta', datos: {} }, 'https://www.campero.com/', false);
  ok(!saf.datos.tarjeta && !otro.datos.tarjeta && !nadie.datos.tarjeta && sub.datos.tarjeta, 'Safari, otro sitio o sin autorización: sin tarjeta; un subdominio del sitio sí');
  // La tarjeta en el iPhone (Juan, 22-dic-2026): el Hub manda la compra, nunca una tarjeta
  {
    const antes = c._x.fetch.length, rearma = "var _s = sesLeer_(); _s.roles.navegador.pasos.forEach(function (p) { p.a = ''; p.te = 0; }); sesGuardar_(_s);";
    en(c, rearma);
    const loc = en(c, "sesOp_(agPrincipal_(), { op: 'latido', aparato: 'iphone', tarjeta_local: true }, '')").pasos.filter(p => p.accion === 'tarjeta')[0].datos;
    ok(loc.local === true && !loc.tarjeta && !loc.no && loc.sitio === 'campero.com' && loc.usd === 14 && loc.segundos > 0 && loc.segundos <= 900 && loc.pagar === true, 'Con tarjeta en el aparato: van local, el sitio, el monto y los segundos que quedan; ninguna tarjeta');
    ok(c._x.fetch.length === antes, 'Con tarjeta en el aparato no se le pide nada a Mercury, ni con la llave puesta');
    en(c, rearma); delete P.MERCURY_TOKEN;
    const sin = en(c, "sesOp_(agPrincipal_(), { op: 'latido', aparato: 'iphone', tarjeta_local: true }, '')").pasos.filter(p => p.accion === 'tarjeta')[0].datos;
    ok(sin.local === true && !sin.no, 'Con tarjeta en el aparato y sin Mercury: no es modo seco');
    en(c, rearma);
    const raro = en(c, "sesOp_(agPrincipal_(), { op: 'latido', aparato: 'iphone', tarjeta_local: '4242424242424242' }, '')").pasos.filter(p => p.accion === 'tarjeta')[0].datos;
    ok(!raro.local && /Modo seco/.test(raro.no) && (JSON.stringify(P) + JSON.stringify(c._cache) + JSON.stringify(c._hojas)).indexOf('4242424242424242') < 0, 'El latido solo dice que hay una (true): otra cosa no vale ni se guarda');
    P.MERCURY_TOKEN = 'llave-de-prueba';
    const paso = { id: 'x', rol: 'navegador', accion: 'tarjeta', datos: {} };
    const nov = [c.tjaEntrega_(paso, 'https://www.campero.com/', true, true), c.tjaEntrega_(paso, 'https://campero.com.evil.test/', false, true), c.tjaEntrega_(Object.assign({}, paso, { rol: 'buscador' }), 'https://www.campero.com/', false, true)];
    ok(nov.every(x => x.datos.no && !x.datos.local && !x.datos.sitio), 'También con tarjeta en el aparato: Safari, otro sitio o sin autorización, no');
    ok(!c.tjaEnSitio_('https://cualquiera.com.gt/', 'com.gt') && c.tjaEnSitio_('https://pagos.tienda.com.gt/', 'tienda.com.gt'), 'Una terminación compartida (com.gt) no es un sitio');
  }
  // El resultado: se cuenta una vez y va al Libro
  const id = pt.id;
  en(c, "sesOp_(agPrincipal_(), { op: 'resultado', aparato: 'iphone', id: '" + id + "', ok: true }, '')");
  const g2 = JSON.parse(P.TARJETA_ALMA_GASTO);
  ok(g2.dia === 14 && g2.mes === 14 && !g2.aut.navegador && c._x.libro.length === 1 && c._x.libro[0].costo === 14, 'Al llenarla: 14 al día y al mes, la autorización se gasta y va al Libro');
  c.tjaGastar_('navegador', true);
  ok(JSON.parse(P.TARJETA_ALMA_GASTO).mes === 14 && c._x.libro.length === 1, 'Una autorización no se cuenta dos veces');
  ok(!c.sesValidarPaso_('navegador', 'tarjeta', {}).ok, 'Gastada la autorización, otro paso tarjeta se niega');
  // Vence a los 15 min
  c.tjaAlPago_(e, ahora, 'navegador', Object.assign({}, pago, { monto: 5 }));
  const g3 = JSON.parse(P.TARJETA_ALMA_GASTO); g3.aut.navegador.hasta = Date.now() - 1; P.TARJETA_ALMA_GASTO = JSON.stringify(g3);
  ok(!c.sesValidarPaso_('navegador', 'tarjeta', {}).ok, 'La autorización vence (15 min)');
  // Ajustes
  const aj = c.tjaAjustes_({ guardar: { dia: 600, mes: 400 } });
  ok(!aj.ok && /mayor/.test(aj.error) && JSON.parse(P.TARJETA_ALMA).dia === 25, 'Ajustes: el monto del día no puede pasar el del mes (no cambia nada)');
  const aj2 = c.tjaAjustes_({ ver: 1 });
  ok(aj2.ok && aj2.tarjeta === '…3456' && aj2.seco === false && aj2.gasto_mes === 14, 'Ajustes: el id vuelve solo con sus últimos 4');
  // El sí del dueño
  const c2 = caja(); c2._props.TARJETA_ALMA = JSON.stringify({ dia: 25, mes: 400, tarjeta: 'card-abc-123456' });
  en(c2, "cuatroCon_(CUATRO_PROP_, function (e, ahora, topes) { cuatroEncender_(e, ahora, topes, 'prueba'); var p = cuatroPedir_(e, ahora, 'Pídeme comida de Pollo Campero para la cena', 'chat'); var a = e.agentes.navegador; a.estado = 'trabajando'; a.pedido = p.pedido; return cuatroEsperar_(e, ahora, 'navegador', { que: 'pago', ref: 'pago-1', nota: 'Si Juan dice sí, pago con la tarjeta.', pago: { que: 'Comida de Pollo Campero', sitio: 'campero.com', monto: 80, moneda: 'USD', tarjeta: true } }); });");
  const pan = en(c2, "cuatroPanel_(cuatroLeer_(CUATRO_PROP_), Date.now(), cuatroTopes_(), { encendida: false })").agentes.filter(a => a.rol === 'navegador')[0];
  ok(pan.aprobar_pago && pan.aprobar_pago.tarjeta === true, 'El panel le dice a la app que es «Aprobar compra» (tarjeta: true)');
  const vis = en(c2, "sesVista_(sesLeer_(), cuatroLeer_(CUATRO_PROP_), sesLatidos_(), Date.now())").agentes.filter(a => a.rol === 'navegador')[0];
  ok(vis.compra && vis.compra.tarjeta === true && vis.compra.monto === 80, 'La vista de las pestañas también trae la compra (para el botón de la app)');
  const si = en(c2, "sesOp_(agPrincipal_(), { op: 'compra', rol: 'navegador', si: true }, '')");
  ok(si.ok && si.despierto && JSON.parse(c2._props.TARJETA_ALMA_GASTO).aut.navegador.usd === 80, 'El sí del dueño: autoriza esa compra (80) y despierta al agente');
  ok(!en(c2, "sesOp_(agPrincipal_(), { op: 'compra', rol: 'navegador', si: true }, 'navegador')").ok, 'El Safari no aprueba compras');
}
/* 4. Estático */
{
  const L = leer('llaves.js'), S = leer('sesiones.js'), CL = leer('cuatrolanzar.js');
  ok(/dia: Number\(c\.dia\) \|\| 0, mes: Number\(c\.mes\) \|\| 0/.test(TJA) && !/(dia|mes): \d/.test(TJA), 'Los montos salen solo de la propiedad TARJETA_ALMA (ninguno escrito en el código)');
  ok(/nombre: 'MERCURY_TOKEN', para: '[^']*Vault API[^']*'/.test(L), 'MERCURY_TOKEN está en llaves.js con su «para» (Vault API)');
  ok(!/console\.(log|info)|Logger\.log|almaLog|ALMA_LOG/.test(TJA.replace(/\/\*[\s\S]*?\*\//g, '')), 'tarjetaalma.js no registra nada (ni la respuesta de Mercury)');
  ok(/tjaEntrega_\(p, sesUrlDe_/.test(S) && /'tarjeta'\) return \{ ok: false/.test(S), 'sesiones.js: la tarjeta entra solo en la entrega del latido y sesiones_probar no la usa');
  ok(/tjaAlPago_\(e, ahora, rol, pg\)/.test(CL) && /Decisión 071/.test(CL), 'cuatrolanzar.js: llegue_al_pago pasa por la regla (Decisión 071)');
}
process.exit(fallo);

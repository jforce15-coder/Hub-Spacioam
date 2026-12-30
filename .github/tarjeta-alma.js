/* Prueba de la Tarjeta de Alma (apps-script/tarjetaalma.js; Decisión 071; specs/2026-12-16-tarjeta-alma). Con dobles:
   propiedades, caché, hojas, Mercury y el Libro son de mentira; nada sale a la red ni gasta.
   1. La regla (tjaDecidir_), con montos de prueba (25 al día, 400 al mes; los reales viven en la propiedad TARJETA_ALMA): dentro y con tarea → sola; arriba del día → pide sí; sin tarea → pide sí aunque sea 1; arriba
      del máximo mensual → no, ni con el sí; lo autorizado sin llenar cuenta.
   2. La tarea del dueño (tjaTarea_): solo un pedido en curso, del dueño (no del robot ni de prueba), que pide comprar y
      cuya compra nombra algo del pedido; «sin pagar» no es una tarea de compra.
   3. De punta a punta: llegue_al_pago autoriza (sola) o se detiene en «Aprobar compra»; el sí del dueño autoriza; el paso
      «tarjeta» se niega sin autorización y al Buscador; en el latido la tarjeta va SOLO en la entrega (nunca en el estado,
      la bitácora ni el paso guardado); seco sin llave; Safari, otro sitio o autorización vencida → sin tarjeta; se gasta y se
      cuenta al entregar, dentro del candado, solo a un paso de su mismo pedido, y vuelve solo si la app dice que no escribió nada; lo de Mercury va al Libro.
      Con tarjeta en el aparato (latido tarjeta_local: true): van la compra y local, nunca una tarjeta ni pagar, y Mercury ni se toca.
      El «No» de Juan en la hoja se descuenta, no vuelve y ese pedido ya no compra solo; sin respuesta, vuelve una sola vez.
   4. Estático: ningún monto de Juan en el código, la llave en llaves.js, nada de la respuesta de Mercury al registro.
   5. Ajustes: la función que decide si se ve la sección de Mercury, en cualquier orden de llegada.
   node .github/tarjeta-alma.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const TJA = leer('tarjetaalma.js');
const PRINCIPAL = { email: 'principal@ejemplo.test', nombre: 'Principal', principal: true };
const TARJETA = { cardNumber: '4111111111111111', expirationDate: '2029-07', cvc: '123' };   // número de prueba de Visa

function caja() {
  const props = {}, cache = {}, hojas = {}, x = { fetch: [], libro: [], logs: [], fuera: 0 };
  const log = (...a) => x.logs.push(a.map(String).join(' '));
  const ctx = { console: { log, error: log, warn: log }, JSON, String, Number, Object, Array, RegExp, Date, Math, isFinite, Error, encodeURIComponent,
    CFG: { TZ: 'America/Guatemala', MODELO_REDACTOR: 'modelo-mediano', MODELO_CLASIFICADOR: 'modelo-chico' },
    celdaSegura_: v => v, precioIA_: () => [1, 5], costoIA_: () => 0.001, Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] == null ? null : props[k], setProperty: (k, v) => { if (k === 'TARJETA_ALMA_GASTO' && !x.dentro) x.fuera++; props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] == null ? null : cache[k], put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    conCandado_: (fn, op) => { if (x.ocupado && op && 'ocupado' in op) return op.ocupado; if (x.ocupado) throw new Error('ocupado'); x.dentro = true; try { return fn(); } finally { x.dentro = false; } },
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
  ok(d(g(0, 0), 0, T) === 'no' && c.tjaUsd_({ monto: 100, moneda: 'GTQ' }) === 0 && c.tjaUsd_({ monto: 100, moneda: 'GTQ', monto_usd: 13 }) === 0 && c.tjaUsd_({ monto: 14 }) === 0 && ['usd', 'US$', 'us$', ' Usd '].every(m => c.tjaUsd_({ monto: 14, moneda: m }) === 14) && ['$', 'S/', 'USDT', 'MX$', 'Q'].every(m => c.tjaUsd_({ monto: 14, moneda: m }) === 0) && c.tjaUsd_({ monto: 14, moneda: 'USD', monto_usd: 1 }) === 14, 'Otra moneda, o sin moneda: no; el monto_usd del agente nunca cuenta');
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
  ok(c.sesValidarPaso_('navegador', 'tarjeta', { pagar: true }, 'p1').ok && !c.sesValidarPaso_('buscador', 'tarjeta', {}, 'p1').ok, 'El paso tarjeta: el Navegador con autorización sí; el Buscador nunca');
  ok(!c.sesValidarPaso_('navegador', 'tarjeta', { numero: '4111111111111111' }, 'p1').paso.datos.numero, 'El paso tarjeta no lleva datos del agente (solo pagar)');
  // El latido: la tarjeta solo en la entrega
  en(c, "var _s = sesLeer_(); _s.roles.navegador.urls = { iphone: 'https://www.campero.com/checkout/pago' }; _s.roles.navegador.url = 'https://www.campero.com/checkout/pago'; sesGuardar_(_s);");
  en(c, "sesCon_(function (s, t) { return sesEncolar_(s, t, 'navegador', sesValidarPaso_('navegador', 'tarjeta', { pagar: true }, 'p1').paso, null, 'iphone', 'p1'); });");
  const seco = en(c, "sesOp_(agPrincipal_(), { op: 'latido', aparato: 'iphone' }, '')").pasos.filter(p => p.accion === 'tarjeta')[0];
  ok(seco && !seco.datos.tarjeta && /Modo seco/.test(seco.datos.no) && !c._x.fetch.length, 'Sin MERCURY_TOKEN: modo seco, sin pedir nada a Mercury');
  P.MERCURY_TOKEN = 'llave-de-prueba';
  en(c, "var _s = sesLeer_(); _s.roles.navegador.pasos.forEach(function (p) { p.a = ''; p.te = 0; }); sesGuardar_(_s);");
  const lat = en(c, "sesOp_(agPrincipal_(), { op: 'latido', aparato: 'iphone' }, '')"), pt = lat.pasos.filter(p => p.accion === 'tarjeta')[0];
  ok(pt && pt.datos.tarjeta && pt.datos.tarjeta.numero === TARJETA.cardNumber && /^tja/.test(pt.datos.aut) && pt.datos.monto === 14 && pt.datos.moneda === 'USD' && pt.datos.tarjeta.mes === 7 && pt.datos.tarjeta.anio === 2029 && pt.datos.pagar === true, 'Con la llave: la tarjeta va en la entrega del paso (número, mes, año, CVC)');
  ok(c._x.fetch.length === 1 && /vault-api\.mercury\.com\/api\/v1\/cards\/card-abc-123456\/reveal$/.test(c._x.fetch[0].url) && c._x.fetch[0].auth === 'Bearer llave-de-prueba', 'Mercury: Vault API reveal de esa tarjeta, con la llave en el encabezado');
  const todo = JSON.stringify(P) + JSON.stringify(c._cache) + JSON.stringify(c._hojas) + c._x.logs.join('\n');
  ok(todo.indexOf(TARJETA.cardNumber) < 0 && todo.indexOf('"123"') < 0, 'La tarjeta no queda en propiedades, caché, bitácora ni registro');
  ok(en(c, "sesLeer_().roles.navegador.pasos[0].datos.tarjeta") === undefined, 'El paso guardado sigue sin tarjeta');
  // Se gasta y se cuenta al entregar, dentro del candado; el mismo paso no se entrega dos veces
  const PV = P.TARJETA_ALMA_GASTO, ge = JSON.parse(PV);
  ok(ge.dia === 14 && ge.mes === 14 && !ge.aut.navegador && ge.ent[pt.id].au.id === pt.datos.aut && c._x.fuera === 0, 'Al entregarla: la autorización se gasta y se cuenta (14 al día y al mes), dentro del candado');
  const rep = c.tjaEntrega_({ id: pt.id, rol: 'navegador', accion: 'tarjeta', pedido: 'p1', datos: { pagar: true } }, 'https://www.campero.com/', false);
  ok(/ya se entregó/.test(rep.datos.no) && !rep.datos.tarjeta && !rep.datos.aut && c._x.fetch.length === 1, 'El mismo paso otra vez (la respuesta se perdió): no se entrega de nuevo');
  ok(!c.sesValidarPaso_('navegador', 'tarjeta', {}, 'p1').ok, 'Gastada la autorización, otro paso tarjeta se niega');
  // Una autorización nueva para cada caso de abajo
  const rearma = (sitio, ms) => { const g = JSON.parse(P.TARJETA_ALMA_GASTO); g.aut = { navegador: { id: 'tjaprueba', sitio: sitio || 'campero.com', usd: 14, hasta: Date.now() + (ms || 600000), pedido: 'p1', que: 'Comida' } }; g.dia = g.mes = 0; g.ent = {}; P.TARJETA_ALMA_GASTO = JSON.stringify(g); };
  const gasto = () => JSON.parse(P.TARJETA_ALMA_GASTO);
  rearma();
  const saf = c.tjaEntrega_({ id: 'x', rol: 'navegador', accion: 'tarjeta', pedido: 'p1', datos: {} }, 'https://www.campero.com/', true);
  const otro = c.tjaEntrega_({ id: 'x', rol: 'navegador', accion: 'tarjeta', pedido: 'p1', datos: {} }, 'https://campero.com.evil.test/', false);
  const sub = c.tjaEntrega_({ id: 'x', rol: 'navegador', accion: 'tarjeta', pedido: 'p1', datos: {} }, 'https://pagos.campero.com/', false);
  const nadie = c.tjaEntrega_({ id: 'x', rol: 'buscador', accion: 'tarjeta', pedido: 'p1', datos: {} }, 'https://www.campero.com/', false);
  ok(!saf.datos.tarjeta && !otro.datos.tarjeta && !nadie.datos.tarjeta && sub.datos.tarjeta, 'Safari, otro sitio o sin autorización: sin tarjeta; un subdominio del sitio sí');
  // La tarjeta en el iPhone (Juan, 22-dic-2026): el Hub manda la compra, nunca una tarjeta, y nunca pide tocar Pagar
  {
    const antes = c._x.fetch.length, U = 'https://www.campero.com/pago', paso = { id: 'x', rol: 'navegador', accion: 'tarjeta', pedido: 'p1', datos: { pagar: true } };
    const lat2 = extra => { en(c, "var _s = sesLeer_(); _s.roles.navegador.pasos.forEach(function (p) { p.a = ''; p.te = 0; }); sesGuardar_(_s);"); return c.sesOp_(PRINCIPAL, Object.assign({ op: 'latido', aparato: 'iphone' }, extra), '').pasos.filter(p => p.accion === 'tarjeta')[0].datos; };
    rearma();
    const loc = lat2({ tarjeta_local: true });
    ok(loc.local === true && !loc.tarjeta && !loc.no && loc.aut === 'tjaprueba' && loc.sitio === 'campero.com' && loc.usd === 14 && loc.monto === 14 && loc.moneda === 'USD' && loc.segundos >= 60 && loc.segundos <= 900, 'Con tarjeta en el aparato: van local, el id, el sitio, el monto con su moneda y los segundos que quedan; ninguna tarjeta');
    ok(loc.pagar === false, 'Con tarjeta en el aparato nunca se manda pagar, aunque el agente lo pida: solo llena');
    ok(c._x.fetch.length === antes, 'Con tarjeta en el aparato no se le pide nada a Mercury, ni con la llave puesta');
    rearma(); delete P.MERCURY_TOKEN;
    const sin = lat2({ tarjeta_local: true });
    ok(sin.local === true && !sin.no, 'Con tarjeta en el aparato y sin Mercury: no es modo seco');
    rearma();
    const raro = lat2({ tarjeta_local: '4242424242424242' });
    ok(!raro.local && /falta o venció \(Ajustes › Tú › Tarjeta\)/.test(raro.no) && (JSON.stringify(P) + JSON.stringify(c._cache) + JSON.stringify(c._hojas)).indexOf('4242424242424242') < 0, 'El latido solo dice que hay una (true): otra cosa no vale ni se guarda');
    ok(gasto().mes === 0 && gasto().aut.navegador, 'Un no del Hub no gasta la autorización');
    P.MERCURY_TOKEN = 'llave-de-prueba';
    const nov = [c.tjaEntrega_(paso, U, true, true), c.tjaEntrega_(paso, 'https://campero.com.evil.test/', false, true), c.tjaEntrega_(Object.assign({}, paso, { rol: 'buscador' }), U, false, true)];
    ok(nov.every(x => x.datos.no && !x.datos.local && !x.datos.sitio), 'También con tarjeta en el aparato: Safari, otro sitio o sin autorización, no');
    // Los mismos casos que Pruebas/Tarjeta en alma-app
    const NO = 'or.jp ne.jp me.uk co.com in.th k12.ca.us tienda.ca.us com.gt co.uk uk.com us.com com.de asso.fr info.tr blogspot.com.gt t.co jp.net com gt .com a..com'.split(' '), SI = 'campero.com ups.com hm.com tienda.com.gt amazon.co.uk ebay.de rappi.co rakuten.co.jp tienda.me.uk pagos.hbo.com tienda.myshopify.com target.us'.split(' ');
    ok(NO.every(s => !c.tjaSitioVale_(s)) && SI.every(s => c.tjaSitioVale_(s)), 'Una terminación que comparten todos no es un sitio: ' + NO.filter(s => c.tjaSitioVale_(s)).concat(SI.filter(s => !c.tjaSitioVale_(s))).join(' '));
    ok(!c.tjaEnSitio_('https://cualquiera.com.gt/', 'com.gt') && c.tjaEnSitio_('https://pagos.tienda.com.gt/', 'tienda.com.gt'), 'Una terminación compartida (com.gt) no es un sitio');
    ok(['myshopify.com', 'web.app', 'github.io', 'vercel.app'].every(h => !c.tjaEnSitio_('https://mala.' + h + '/', h) && c.tjaAlPago_(e, ahora, 'navegador', Object.assign({}, pago, { sitio: h })).error) && c.tjaEnSitio_('https://tienda.myshopify.com/', 'tienda.myshopify.com'), 'Un alojamiento compartido no se declara como sitio; una tienda completa sí');
    rearma('', 59000);
    ok(/menos de un minuto/.test(c.tjaEntrega_(paso, U, false, true).datos.no), 'Con menos de 60 s no se entrega');
    rearma(); c._x.ocupado = true;
    ok(/ocupado/.test(c.tjaEntrega_(paso, U, false, true).datos.no) && gasto().mes === 0, 'Con el candado ocupado no se entrega ni se gasta');
    c._x.ocupado = false;
    // Vuelve solo con un motivo seguro
    const da = r => { rearma(); c.tjaEntrega_(paso, U, false, true); const d = r.ok ? { ok: true } : { ok: false }; c.tjaResultado_(Object.assign({ id: 'x' }, r), d); return d; };
    [{ ok: false, error: 'Tardó mucho' }, { ok: false }, { te_toca: { motivo: 'pago' } }, { no_disponible: true }, { ok: true, no_escrito: true }, { ok: false, no_escrito: 'si' }].forEach(r => { da(r); ok(gasto().mes === 14 && !gasto().aut.navegador, 'No vuelve con ' + JSON.stringify(r)); });
    da({ ok: false, no_escrito: true });
    ok(gasto().mes === 0 && gasto().dia === 0 && gasto().aut.navegador.id === 'tjaprueba' && c._x.fuera === 0, 'Si la app dice que no escribió nada, vuelve la misma autorización y se descuenta');
    c.tjaResultado_({ id: 'x', ok: false, no_escrito: true }, {}); ok(gasto().mes === 0, 'Y se descuenta una sola vez');
    // Juan tocó «No»: se descuenta, no vuelve, el agente oye la frase del Hub y ese pedido ya no compra solo
    {
      const d = da({ ok: false, no_escrito: true, juan_no: true, error: 'otra cosa' });
      ok(gasto().mes === 0 && gasto().dia === 0 && !gasto().aut.navegador && !gasto().ent.x && c._x.fuera === 0, 'Con el «No» de Juan se descuenta y la autorización no vuelve');
      ok(d.ok === false && d.error === 'Juan dijo que no a la compra: no compres y entrega lo que tienes.', 'Y el agente oye la frase fija del Hub');
      const limpia = () => { const g = gasto(); g.aut = {}; g.dia = g.mes = 0; P.TARJETA_ALMA_GASTO = JSON.stringify(g); }, pide = () => { limpia(); return c.tjaAlPago_(e, ahora, 'navegador', pago); };
      ok(pide().como === 'pide_si' && !gasto().aut.navegador, 'La siguiente compra de ese pedido pide «Aprobar compra»');
      const olvida = () => { const g = gasto(); g.no = {}; P.TARJETA_ALMA_GASTO = JSON.stringify(g); Object.keys(c._cache).forEach(k => { if (/^tja_no_/.test(k)) delete c._cache[k]; }); };
      Object.keys(c._cache).forEach(k => { if (/^tja_no_/.test(k)) delete c._cache[k]; });
      ok(pide().como === 'pide_si', 'Y sigue así cuando la caché ya se vació');
      olvida(); ok(pide().como === 'sola', 'Sin ese no, la misma compra va sola');
      c._x.ocupado = true; try { c.tjaNo_('p1'); } finally { c._x.ocupado = false; }
      ok(!(gasto().no || {}).p1 && pide().como === 'pide_si', 'Con el candado ocupado el no queda igual');
      olvida(); rearma(); c.tjaEntrega_(paso, U, false, true); c.tjaResultado_({ id: 'x', ok: false, no_escrito: true, juan_no: true }, null);
      const tarde = gasto().mes; olvida(); const lt = c.sesOp_(PRINCIPAL, { op: 'resultado', aparato: 'iphone', id: 'x', ok: false, no_escrito: true, juan_no: true }, '');
      ok(!lt.ok && tarde === 14 && gasto().mes === 14 && pide().como === 'pide_si', 'Si el no llega tarde, el pedido tampoco compra solo (y la compra sigue contada)');
      olvida(); rearma(); c.tjaEntrega_(paso, U, false, true); c.tjaResultado_({ id: 'x', ok: false, no_escrito: true }, null);
      ok(gasto().mes === 14 && !gasto().aut.navegador, 'Otro resultado tardío no devuelve nada');
      // Sin respuesta: vuelve una sola vez
      olvida(); da({ ok: false, no_escrito: true, no_contesto: true });
      ok(gasto().mes === 0 && gasto().aut.navegador.id === 'tjaprueba', 'Si nadie contestó la hoja, la autorización vuelve');
      const dos = Object.assign({}, paso, { id: 'x2' }); c.tjaEntrega_(dos, U, false, true); c.tjaResultado_({ id: 'x2', ok: false, no_escrito: true, no_contesto: true }, { ok: false });
      ok(gasto().mes === 0 && !gasto().aut.navegador && pide().como === 'pide_si', 'La segunda vez se descuenta, no vuelve y la siguiente pide «Aprobar compra»');
      olvida(); { const g = gasto(); g.aut = {}; P.TARJETA_ALMA_GASTO = JSON.stringify(g); }
    }
    const antesL = c._x.libro.length, dl = da({ ok: true, pago_tocado: true });
    ok(/NO está pagada/.test(dl.cambio) && c._x.libro.length === antesL, 'Con la del teléfono, el agente oye que NO está pagada y no va al Libro');
    rearma(); const f0 = c.UrlFetchApp.fetch; c.UrlFetchApp.fetch = () => ({ getResponseCode: () => 500, getContentText: () => '' });
    ok(/Mercury no dio/.test(c.tjaEntrega_(paso, U, false, false).datos.no) && gasto().mes === 0 && gasto().aut.navegador, 'Si Mercury no da la tarjeta, la autorización vuelve');
    c.UrlFetchApp.fetch = f0;
  }
  // La del teléfono, de punta a punta: queda puesta, le toca a Juan, y nadie la da por pagada
  {
    P.TARJETA_ALMA_GASTO = PV; const g = gasto(); g.aut = {}; g.dia = g.mes = 0; g.ent = {}; g.ent[pt.id] = { rol: 'navegador', te: Date.now(), d: g.d, m: g.m, local: true, au: { id: 'tjaprueba', usd: 14 } }; P.TARJETA_ALMA_GASTO = JSON.stringify(g);
    const estado = JSON.stringify(c.sesLeer_()), desp = c.sesDespertar_; let nota = '';
    c.sesDespertar_ = (q, r, d) => { nota = d.nota; return { ok: true, estado: { agentes: {} } }; };
    const rl = c.sesOp_(PRINCIPAL, { op: 'resultado', aparato: 'iphone', id: pt.id, te_toca: { motivo: 'pago', sitio: 'campero.com' } }, '');
    const z = c.sesVista_(c.sesLeer_(), null, c.sesLatidos_(), Date.now()).agentes.filter(a => a.rol === 'navegador')[0].pausa;
    ok(rl.ok && rl.privada && z.motivo === 'pago' && /ya está puesta: mira el total y toca Pagar en campero\.com/.test(z.aviso), 'Con la tarjeta puesta, el aviso a Juan dice que mire el total y toque Pagar');
    const li = c.sesOp_(PRINCIPAL, { op: 'listo', rol: 'navegador' }, '');
    ok(li.ok && /abre sus pedidos/.test(nota) && /solo si dice que la compra se confirmó/.test(nota) && c._x.libro.length === 0 && gasto().mes === 0, 'Al «Listo», el agente comprueba antes de decir que está pagada');
    c.sesGuardar_(JSON.parse(estado));
    c.sesOp_(PRINCIPAL, { op: 'resultado', aparato: 'iphone', id: pt.id, te_toca: { motivo: 'pago', sitio: 'campero.com', medias: true } }, '');
    const zm = c.sesVista_(c.sesLeer_(), null, c.sesLatidos_(), Date.now()).agentes.filter(a => a.rol === 'navegador')[0].pausa;
    ok(zm.medias === true && zm.aviso === 'Revisa tu tarjeta en campero.com: faltó algún dato' && gasto().ent[pt.id], 'A medias: el aviso pide revisarla y la compra sigue contada');
    // «Tu tarjeta ya está puesta» solo si lo dijo el paso tarjeta de la app
    {
      const con = (accion, apar) => { const e0 = JSON.parse(estado), q = e0.roles.navegador.pasos.filter(p => p.id === pt.id)[0]; q.accion = accion; q.a = q.ap = apar; c.sesGuardar_(e0);
        const s1 = c.sesLeer_(), r1 = c.sesResultado_(s1, apar, { id: pt.id, te_toca: { motivo: 'pago', sitio: 'campero.com', medias: true } }, Date.now(), []); c.sesGuardar_(s1);
        return { aviso: r1.privada.aviso, z: c.sesVista_(c.sesLeer_(), null, c.sesLatidos_(), Date.now()).agentes.filter(a => a.rol === 'navegador')[0].pausa }; };
      const sinE = gasto(), g0 = JSON.stringify(sinE); sinE.ent = {}; P.TARJETA_ALMA_GASTO = JSON.stringify(sinE); const s0 = con('tarjeta', 'iphone'); P.TARJETA_ALMA_GASTO = g0;
      ok(s0.aviso === 'Aprueba el pago en campero.com' && !s0.z.puesta && !s0.z.medias, 'Y solo si el Hub entregó una compra en ese paso');
      const l = con('leer', 'iphone'), sf = con('tarjeta', 'safari'), t = con('tarjeta', 'iphone');
      ok([l, sf].every(x => x.aviso === 'Aprueba el pago en campero.com' && !x.z.puesta && !x.z.medias) && t.z.puesta && t.z.medias, 'Un «pago» de un paso «leer» o del Safari dice «Aprueba el pago en…»; el del paso tarjeta, que está puesta');
      con('leer', 'iphone'); c.sesOp_(PRINCIPAL, { op: 'listo', rol: 'navegador' }, '');
      ok(!/tarjeta puesta/.test(nota) && /vuelve a leer la página/.test(nota), 'Y al «Listo» de ese pago el agente no oye que la tarjeta estaba puesta');
      c.sesGuardar_(JSON.parse(estado));
    }
    // Del resultado de un paso tarjeta no pasa nada de la página
    {
      const de = r => { c.sesGuardar_(JSON.parse(estado)); return c.sesResultado_(c.sesLeer_(), 'iphone', Object.assign({ id: pt.id, titulo: 'T-pagina', texto: 'X-pagina', cambio: 'C-pagina', que: 'Q-pagina', fila: 'F-pagina', elementos: ['1 · E-pagina'], enlaces: [{ texto: 'L-pagina', url: 'https://www.campero.com/l' }], archivo: { nombre: 'A-pagina' }, archivos: [{ nombre: 'B-pagina' }], tapado_por: 'P-pagina', url: 'https://www.campero.com/pago' }, r), Date.now(), []).dato; };
      ok([{}, { ok: 'true' }, { ok: 1 }, { ok: null }].every(r => de(r).ok === false && de(r).error), 'Y solo cuenta como hecho con un ok: true de la app');
      const si = de({ ok: true }), no = de({ ok: false, error: 'No encuentro los campos' }), pe = de({ ok: true, necesita_permiso: true }), ta = de({ ok: false, tapado: true });
      ok(Object.keys(si).join() === 'ok' && Object.keys(no).sort().join() === 'error,ok' && no.error === 'No encuentro los campos' && Object.keys(pe).join() === 'ok' && Object.keys(ta).sort().join() === 'error,ok' && !/-pagina/.test(JSON.stringify([si, no, pe, ta])), 'Del paso tarjeta al agente solo le llegan ok y error: nada de la página');
      c.sesGuardar_(JSON.parse(estado));
    }
    // Juan tenía la página (Decisión 217 (docs/decisiones/217-la-pagina-primero-y-es-de-juan.md)): el paso vuelve sin escribir y la compra se entrega otra vez, sin contarse doble
    {
      c.sesGuardar_(JSON.parse(estado)); const gj = gasto(); gj.aut = {}; gj.dia = gj.mes = 14; gj.ent = {};
      gj.ent[pt.id] = { rol: 'navegador', te: Date.now(), d: gj.d, m: gj.m, local: true, au: { id: 'tjaprueba', sitio: 'campero.com', usd: 14, hasta: Date.now() + 600000, pedido: 'p1', que: 'Comida' } }; P.TARJETA_ALMA_GASTO = JSON.stringify(gj);
      const rj = c.sesOp_(PRINCIPAL, { op: 'resultado', aparato: 'iphone', id: pt.id, ok: false, no_disponible: true, juan: true, no_escrito: true }, '');
      ok(rj.ok && gasto().mes === 0 && gasto().aut.navegador.id === 'tjaprueba' && !gasto().ent[pt.id], 'Juan tenía la página: no se escribió y la autorización vuelve');
      const sj = c.sesLeer_(); sj.roles.navegador.pasos.forEach(p => { p.nd = 0; }); c.sesGuardar_(sj);   // pasó la espera de lo no disponible
      const otra = c.sesOp_(PRINCIPAL, { op: 'latido', aparato: 'iphone', tarjeta_local: true }, '').pasos.filter(p => p.accion === 'tarjeta')[0];
      ok(otra && otra.id === pt.id && otra.datos.local === true && otra.datos.aut === 'tjaprueba' && !otra.datos.pagar && !otra.datos.tarjeta && gasto().mes === 14, 'Y el mismo paso se entrega otra vez con esa compra, contada una sola vez');
      P.TARJETA_ALMA_GASTO = JSON.stringify(g);
    }
    // El candado ocupado al devolver: el resultado llega igual y el agente se despierta; la compra queda contada
    c.sesGuardar_(JSON.parse(estado)); let desperto = 0, r3 = null, err = console.error; c.sesDespertar_ = () => { desperto++; return { ok: true, estado: { agentes: {} } }; };
    const g3 = gasto(); g3.mes = g3.dia = 14; P.TARJETA_ALMA_GASTO = JSON.stringify(g3); const cand = c.conCandado_; console.error = () => {};
    const dev = c.tjaDevolver_; c.tjaDevolver_ = (f => id => { c._x.ocupado = true; try { return f(id); } finally { c._x.ocupado = false; } })(c.tjaDevolver_);
    try { r3 = c.sesOp_(PRINCIPAL, { op: 'resultado', aparato: 'iphone', id: pt.id, ok: false, no_escrito: true, error: 'x' }, ''); } catch (e) {} console.error = err;
    ok(r3 && r3.ok && desperto === 1 && gasto().mes === 14 && !!gasto().ent[pt.id], 'Con el candado ocupado al devolver, el agente se despierta igual y la compra queda contada');
    c.tjaDevolver_ = dev; c.sesDespertar_ = desp; c.sesGuardar_(JSON.parse(estado));
  }
  // La autorización es de un pedido: ni otro pedido ni un paso sin pedido la reciben, y se va cuando el suyo cierra
  {
    const U = 'https://www.campero.com/pago', pide = p => c.tjaEntrega_({ id: 'y', rol: 'navegador', accion: 'tarjeta', pedido: p, datos: {} }, U, false, true).datos;
    rearma();
    ok(!c.sesValidarPaso_('navegador', 'tarjeta', {}, 'p2').ok && !c.sesValidarPaso_('navegador', 'tarjeta', {}).ok && c.sesValidarPaso_('navegador', 'tarjeta', {}, 'p1').ok, 'Autorizada en el pedido p1: un paso de p2, o sin pedido, no se acepta');
    ok([pide('p2'), pide('')].every(d => d.no && !d.local && !d.aut) && gasto().aut.navegador && gasto().mes === 0, 'Y si uno llegara a la entrega, tampoco la recibe ni la gasta');
    ok(pide('p1').local === true, 'El paso de p1 sí la recibe');
    const vivo = () => en(c, "conCandado_(function () { var e = cuatroLeer_(CUATRO_PROP_); e.pedidos = [{ id: 'p1', estado: 'en_curso', objetivo: 'x', ts: Date.now() }, { id: 'p2', estado: 'en_curso', objetivo: 'x', ts: Date.now() }]; cuatroGuardar_(CUATRO_PROP_, e); })");
    const cierra = id => en(c, "cuatroCon_(CUATRO_PROP_, function (e, ahora) { return " + (id ? "cuatroCancelarPedido_(e, ahora, '" + id + "', 'Juan')" : "{}") + "; })");
    rearma(); vivo(); cierra('');
    ok(gasto().aut.navegador, 'Con su pedido en curso, la autorización sigue');
    cierra('p2');
    ok(gasto().aut.navegador, 'Cierra otro pedido: sigue');
    cierra('p1');
    ok(!gasto().aut.navegador && c._x.fuera === 0, 'Cierra su pedido: se borra, dentro del candado');
    // Al apagar a Los 4 no queda ninguna autorizada, aunque el pedido siga pendiente
    const apaga = f => en(c, "cuatroCon_(CUATRO_PROP_, function (e, ahora, topes) { return " + f + "; })");
    apaga("cuatroEncender_(e, ahora, topes, 'Juan')"); vivo(); rearma(); apaga('{}');
    ok(gasto().aut.navegador, 'Encendidos: la autorización sigue');
    pide('p1'); apaga("cuatroApagar_(e, ahora, 'Juan', 'Lo apagó Juan.')"); const pen = en(c, "cuatroLeer_(CUATRO_PROP_).pedidos.some(function (p) { return p.estado === 'pendiente'; })");
    c.tjaResultado_({ id: 'y', ok: false, no_escrito: true }, { ok: false });
    ok(pen && !gasto().aut.navegador && gasto().mes === 0, 'Apagados con la compra entregada: el pedido queda pendiente y la autorización no vuelve');
    apaga("cuatroEncender_(e, ahora, topes, 'Juan')"); vivo(); rearma(); apaga("cuatroApagar_(e, ahora, 'Juan', 'Lo apagó Juan.')");
    ok(!gasto().aut.navegador && c._x.fuera === 0, 'Al apagar a Los 4 se borra la autorización');
    rearma(); vivo(); pide('p1'); cierra('p1'); c.tjaResultado_({ id: 'y', ok: false, no_escrito: true }, {});
    ok(gasto().mes === 0 && !gasto().aut.navegador, 'Cerrado con la compra ya entregada: si no se escribió, se descuenta y no vuelve');
  }
  // El resultado con Mercury: ya estaba contado; va al Libro una vez
  P.TARJETA_ALMA_GASTO = PV;
  const id = pt.id;
  en(c, "sesOp_(agPrincipal_(), { op: 'resultado', aparato: 'iphone', id: '" + id + "', ok: true, pago_tocado: true }, '')");
  const g2 = gasto();
  ok(g2.dia === 14 && g2.mes === 14 && !g2.aut.navegador && c._x.libro.length === 1 && c._x.libro[0].costo === 14, 'Al volver el resultado no se cuenta otra vez y la compra con Mercury va al Libro');
  const dm = { ok: true }; c.tjaResultado_({ id: id, ok: true }, dm);
  ok(/NO está pagada/.test(dm.cambio), 'Con Mercury y sin tocar Pagar tampoco se dice pagada');
  // Vence a los 15 min
  c.tjaAlPago_(e, ahora, 'navegador', Object.assign({}, pago, { monto: 5 }));
  const g3 = JSON.parse(P.TARJETA_ALMA_GASTO); g3.aut.navegador.hasta = Date.now() - 1; P.TARJETA_ALMA_GASTO = JSON.stringify(g3);
  ok(!c.sesValidarPaso_('navegador', 'tarjeta', {}, 'p1').ok, 'La autorización vence (15 min)');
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
  ok(/no va con la Tarjeta/.test((() => { const c3 = caja(); c3.sesCuatroEstado_ = () => ({ agentes: { navegador: { estado: 'durmiendo', espera: { que: 'pago', pago: { monto: 5, moneda: 'USD', sitio: 'campero.com' } } } } }); return c3.tjaCompra_('navegador', true).error; })()), 'Un «Aprobar pago» sin Tarjeta de Alma no se autoriza con ella');
  ok(si.ok && si.despierto && JSON.parse(c2._props.TARJETA_ALMA_GASTO).aut.navegador.usd === 80, 'El sí del dueño: autoriza esa compra (80) y despierta al agente');
  ok(si.turno === true, 'La compra contesta turno: true: la app pide el turno ya (Decisión 079 (docs/decisiones/079-mapa-del-coordinador.md))');
  ok(!en(c2, "sesOp_(agPrincipal_(), { op: 'compra', rol: 'navegador', si: true }, 'navegador')").ok, 'El Safari no aprueba compras');
  {
    const c4 = caja(); c4._props.TARJETA_ALMA = JSON.stringify({ dia: 25, mes: 400 }); c4.sesDespertar_ = () => ({ ok: true });
    c4.sesCuatroEstado_ = () => ({ agentes: { navegador: { estado: 'durmiendo', pedido: 'p1', espera: { que: 'pago', ref: 'r', pago: Object.assign({ tarjeta: true }, pago) } } } });
    c4.tjaCompra_('navegador', false);
    ok(c4.tjaAlPago_(e, ahora, 'navegador', pago).como === 'pide_si', 'El no a «Aprobar compra» también: ese pedido ya no compra solo');
  }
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
/* 5. Ajustes (alma/inicio.html): una sola función decide si se ve la sección de Mercury, en cualquier orden */
{
  const H = fs.readFileSync(path.join(DIR, '..', 'alma', 'inicio.html'), 'utf8'), fn = n => (H.match(new RegExp('^  function ' + n + '.*\\}$', 'm')) || [''])[0];
  const els = {}, q = vm.createContext({ C4: {}, $: id => els[id] = els[id] || {} });
  vm.runInContext(fn('mostrar\\(on\\) \\{ \\$\\("g-c4') + '\n' + fn('tjaVer'), q);
  const ve = (on, L, T, orden) => { q.C4 = {}; const pasos = { m: () => q.mostrar(on), L: () => { q.C4.tjaL = L; q.tjaVer(); }, T: () => { q.C4.tjaT = T; q.tjaVer(); } }; orden.split('').forEach(k => pasos[k]()); return !els['g-c4-tja'].hidden; };
  const L = { hay: true }, sin = { tarjeta: '' }, merc = { tarjeta: '…3456' };
  ok(['mLT', 'LmT', 'LTm', 'TLm'].every(o => !ve(true, L, sin, o) && ve(true, L, merc, o) && ve(true, null, sin, o) && !ve(false, L, merc, o)), 'Ajustes: la sección de Mercury solo se ve si toca, lleguen como lleguen la app y el Hub');
  const nodo = {}, F = vm.createContext({ C4: {}, principal: () => true, $: id => nodo[id] = nodo[id] || { parentNode: {} } });
  vm.runInContext((H.match(/^  function tjaFila\(\) \{[\s\S]*?^  \}/m) || [''])[0], F);
  const fila = l => { F.C4 = { tjaL: l }; F.tjaFila(); return !nodo['g-tarjeta'].hidden; };
  ok(fila({ hay: false }) && !fila({ hay: false, ajena: true }) && !fila(null), 'Ajustes: con la tarjeta de otra cuenta en el aparato, la fila no sale');
  ok((H.match(/\$\("g-c4-tja"\)\.hidden/g) || []).length === 1, 'Ajustes: nadie más enciende ni apaga esa sección');
}
process.exit(fallo);

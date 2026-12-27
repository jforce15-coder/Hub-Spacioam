/* Pagar a Spacio AM (apps-script/pagar.js y pagar/index.html), con dobles de Google y de Stripe: sin red ni hojas reales.
   Revisa:
   1. el Enlace de pago con monto va firmado: cambiar el concepto, el monto, la moneda o la firma lo invalida;
   2. sin monto, quien paga lo escribe entre el mínimo y el máximo de su moneda;
   3. sin la llave STRIPE_SECRET no hay tarjeta; con ella, el Checkout lleva el monto firmado (nunca otro) y vuelve con
      {CHECKOUT_SESSION_ID};
   4. confirmar pregunta a Stripe, anota UNA vez por sesión (sin datos de tarjeta ni correo) y avisa a Juan una vez; sin
      pagar o de otro origen, no anota;
   5. el concepto llega sin < > ni saltos; los topes cortan el abuso;
   6. la llave está en la lista de Ajustes → Llaves, el Hub enruta { pagar } sin sesión antes que lo del Hub, y la página
      escribe lo que llega con textContent (nunca innerHTML) y no trae números de cuenta.
   node .github/pagar.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(f, 'utf8');
const bytes = b => Array.from(b).map(x => (x > 127 ? x - 256 : x));

function caja(o) {
  o = o || {};
  const props = Object.assign({}, o.props || {}), cache = {}, filas = [], avisos = [], stripe = [], archivos = [];
  const ctx = {
    console: { log() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp, encodeURIComponent, Promise,
    CFG: { TZ: 'America/Guatemala' },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
      DigestAlgorithm: { SHA_256: 'sha256' },
      computeDigest: (alg, s) => bytes(crypto.createHash('sha256').update(String(s), 'utf8').digest()),
      computeHmacSha256Signature: (v, k) => bytes(crypto.createHmac('sha256', k).update(String(v), 'utf8').digest()),
      base64Decode: s => bytes(Buffer.from(s, 'base64')),
      newBlob: (b, t, n) => ({ b, t, n }),
      formatDate: d => new Date(d).toISOString().slice(0, 16)
    },
    uf_: (url, op) => {
      stripe.push({ url, op });
      const r = o.stripe ? o.stripe(url, op) : { code: 500, json: {} };
      return { getResponseCode: () => r.code, getContentText: () => JSON.stringify(r.json) };
    },
    growApi_: () => ({ ok: true, cuentas: [{ banco: 'Banco Ejemplo', tipo: 'Monetaria (Q)', numero: '000-000000-0', nombre: 'Spacio AM S.A.', extra: 'no sale' }] }),
    hojaCrear_: () => ({ appendRow: r => filas.push(r), getLastRow: () => filas.length + 1, getRange: (f, c, n) => ({ getValues: () => filas.slice(f - 2, f - 2 + n).map(x => [x[c - 1]]) }) }),
    adminsOp_: () => [{ email: 'juan@x', nombre: 'Juan', principal: true }],
    pendAvisar_: (adm, texto, op) => { avisos.push({ adm, texto, op }); return true; },
    candadoTomar_: () => () => {},
    acortar_: u => u,
    DriveApp: { getFolderById: () => { throw new Error('no'); }, createFolder: () => ({ getId: () => 'carpeta', createFile: b => { archivos.push(b); return { getUrl: () => 'https://drive.google.com/file/d/x' }; } }) }
  };
  ctx.celdaSegura_ = x => x; vm.createContext(ctx);
  vm.runInContext(leer(path.join(DIR, 'pagar.js')), ctx);
  Object.assign(ctx, { props, cache, filas, avisos, stripe, archivos });
  return ctx;
}
const params = url => { const q = new URL(url).searchParams; return { c: q.get('c'), m: q.get('m'), d: q.get('d'), f: q.get('f') }; };

/* 1 · la firma */
{
  const c = caja();
  const e = c.pagoEnlaceCrear_({ concepto: 'Diseño de interiores · 2 apartamentos', monto: 3000, moneda: 'GTQ' });
  ok(e.ok && /^https:\/\/hub\.spacioam\.com\/pagar\/\?c=.+&m=3000&d=GTQ&f=[0-9a-f]{32}$/.test(e.url_largo), '1 · el enlace con monto trae concepto, monto, moneda y firma');
  ok(c.props.PAGO_FIRMA && c.props.PAGO_FIRMA.length === 64 && e.url_largo.indexOf(c.props.PAGO_FIRMA) < 0, '1 · la clave de la firma se inventa sola y nunca sale en el enlace');
  const p = params(e.url_largo), d = c.pagarDatos_(p);
  ok(d.ok && d.fijo && d.monto === 3000 && d.moneda === 'GTQ' && d.concepto === 'Diseño de interiores · 2 apartamentos', '1 · la página lee el cobro firmado tal cual');
  for (const [que, cambio] of [['el monto', { m: '30' }], ['el concepto', { c: 'Otra cosa' }], ['la moneda', { d: 'USD' }], ['la firma', { f: '0'.repeat(32) }], ['sin moneda', { d: '' }], ['un monto raro', { m: '3e3' }]]) {
    const r = c.pagarDatos_(Object.assign({}, p, cambio));
    ok(!r.ok && /no es válido/.test(r.error), '1 · cambiar ' + que + ' invalida el enlace');
  }
  const t = c.pagarCobro_(Object.assign({}, p, { monto: '1', moneda: 'USD', concepto: 'x' }), true);
  ok(t.ok && t.centavos === 300000 && t.moneda === 'GTQ' && t.concepto.indexOf('Diseño') === 0, '1 · con enlace firmado, lo que manda la página (monto, moneda, concepto) no cuenta');
  ok(!c.pagoEnlaceCrear_({ concepto: '' }).ok && !c.pagoEnlaceCrear_({ concepto: 'x', monto: 'mil' }).ok && !c.pagoEnlaceCrear_({ concepto: 'x', moneda: 'EUR' }).ok, '1 · sin concepto, con monto raro o moneda rara no hay enlace');
}

/* 2 · sin monto */
{
  const c = caja();
  const e = c.pagoEnlaceCrear_({ concepto: 'Abono' });
  const p = params(e.url_largo), d = c.pagarDatos_(p);
  ok(e.ok && !p.m && d.ok && !d.fijo && d.monto === null && d.firmado, '2 · sin monto: el enlace va firmado (concepto) y quien paga escribe el monto');
  const abajo = c.pagarCobro_(Object.assign({}, p, { monto: '10', moneda: 'GTQ' }), true), arriba = c.pagarCobro_(Object.assign({}, p, { monto: '999999', moneda: 'GTQ' }), true), bien = c.pagarCobro_(Object.assign({}, p, { monto: '1,500.50', moneda: 'GTQ' }), true);
  ok(!abajo.ok && /mínimo/.test(abajo.error) && !arriba.ok && /máximo/.test(arriba.error) && bien.ok && bien.centavos === 150050, '2 · mínimo y máximo de la moneda; «1,500.50» es 1500.50');
  const usd = c.pagarCobro_({ monto: '25', moneda: 'USD', concepto: 'Prueba <b>x</b>\n\nfin' }, true);
  ok(usd.ok && usd.moneda === 'USD' && usd.centavos === 2500 && !/[<>\n]/.test(usd.concepto), '5 · enlace abierto: su moneda y el concepto sin < > ni saltos');
}

/* 3 · tarjeta */
{
  const c = caja();
  const e = c.pagoEnlaceCrear_({ concepto: 'Diseño', monto: 3000, moneda: 'GTQ' }), p = params(e.url_largo);
  ok(c.pagarDatos_(p).tarjeta === false && !c.pagarTarjeta_(p).ok && !c.stripe.length && /solo transferencia/.test(e.nota), '3 · sin llave: sin tarjeta y nada va a Stripe');
  const c2 = caja({ props: { STRIPE_SECRET: 'sk_test_' + 'a'.repeat(24), PAGO_FIRMA: c.props.PAGO_FIRMA }, stripe: () => ({ code: 200, json: { id: 'cs_test_abc123456789', url: 'https://checkout.stripe.com/c/pay/cs_test_abc' } }) });
  const r = c2.pagarTarjeta_(Object.assign({}, p, { monto: '1' }));
  const pl = (c2.stripe[0] || { op: {} }).op.payload || {};
  ok(r.ok && r.url.indexOf('https://checkout.stripe.com/') === 0 && c2.pagarDatos_(p).tarjeta === true, '3 · con llave: hay tarjeta y devuelve la dirección de Stripe');
  ok(pl['line_items[0][price_data][unit_amount]'] === '300000' && pl['line_items[0][price_data][currency]'] === 'gtq' && pl.mode === 'payment' && pl['metadata[origen]'] === 'pagar_spacio_am', '3 · el Checkout lleva el monto firmado (300000 centavos GTQ), no el que manda la página');
  ok(/\?pagado=\{CHECKOUT_SESSION_ID\}$/.test(pl.success_url) && pl.cancel_url === e.url_largo && /Bearer sk_test_/.test(c2.stripe[0].op.headers.Authorization), '3 · vuelve con {CHECKOUT_SESSION_ID}; cancelar vuelve al mismo enlace');
  const c3 = caja({ props: { STRIPE_SECRET: 'no es una llave' } });
  ok(c3.pagarDatos_({}).tarjeta === false, '3 · una llave que no parece de Stripe no prende la tarjeta');
}

/* 4 · confirmar */
{
  let estado = 'paid', origen = 'pagar_spacio_am';
  const c = caja({ props: { STRIPE_SECRET: 'sk_live_' + 'b'.repeat(24) }, stripe: url => ({ code: 200, json: { id: 'cs_live_x', payment_status: estado, currency: 'gtq', amount_total: 300000, customer_details: { email: 'socio@x', name: 'Socio' }, metadata: { origen, concepto: 'Diseño', enlace: 'firmado' } } }) });
  const id = 'cs_live_' + 'Z'.repeat(20);
  const r1 = c.pagarConfirmar_({ sesion: id });
  delete c.cache['pagar_ok_' + id];
  const r2 = c.pagarConfirmar_({ sesion: id });
  ok(r1.ok && r1.pagado && r1.monto === 3000 && r1.moneda === 'GTQ' && r2.ok && c.filas.length === 1 && c.avisos.length === 1, '4 · pagado: se anota y se avisa UNA vez aunque vuelva a confirmar');
  ok(!JSON.stringify(c.filas).includes('socio@x') && !JSON.stringify(c.filas).includes('Socio') && c.filas[0][6] === id && c.filas[0][5] === 'pagado', '4 · la fila no lleva correo ni nombre de la tarjeta; sí el id de sesión');
  ok(c.avisos[0].op.clasif.area === 'finanzas' && /Q 3,000\.00/.test(c.avisos[0].texto), '4 · el aviso a Juan dice el monto');
  estado = 'unpaid';
  const r3 = c.pagarConfirmar_({ sesion: 'cs_live_' + 'Y'.repeat(20) });
  origen = 'otra_app'; estado = 'paid';
  const r4 = c.pagarConfirmar_({ sesion: 'cs_live_' + 'W'.repeat(20) });
  ok(r3.ok && !r3.pagado && !r4.ok && c.filas.length === 1, '4 · sin pagar o de otro origen: no se anota');
  ok(!c.pagarConfirmar_({ sesion: '../../v1/charges' }).ok, '4 · un id de sesión raro no va a Stripe');
}

/* 5 · comprobante y topes */
{
  const c = caja();
  const e = c.pagoEnlaceCrear_({ concepto: 'Diseño', monto: 3000, moneda: 'GTQ' }), p = params(e.url_largo);
  const r = c.pagarComprobante_(Object.assign({}, p, { quien: 'Ana <x>', archivo: { tipo: 'image/png', b64: Buffer.from('png').toString('base64') } }));
  ok(r.ok && c.archivos.length === 1 && c.filas[0][1] === 'transferencia' && c.filas[0][8] === 'Ana x' && c.avisos[0].op.clasif.tipo === 'atencion', '5 · el comprobante va a la carpeta privada, se anota y Juan lo revisa');
  ok(!c.pagarComprobante_(Object.assign({}, p, { archivo: { tipo: 'text/html', b64: 'eA==' } })).ok, '5 · solo fotos o PDF');
  const t = caja(); let n = 0; for (let i = 0; i < 70; i++) if (t.pagarApi_({ accion: 'nada' }).error === 'accion') n++;
  ok(n === 60, '5 · tope: 60 pedidos por minuto en todo el Hub');
}

/* 6 · llaves, ruta y página */
{
  const ll = leer(path.join(DIR, 'llaves.js')), cod = leer(path.join(DIR, 'Código.js'));
  ok(/nombre: 'STRIPE_SECRET'/.test(ll), '6 · STRIPE_SECRET se guarda desde Ajustes → Llaves');
  const iP = cod.indexOf('if (body.pagar && !body.hub)'), iH = cod.indexOf('if (body.hub) return hubApi_(body)');
  ok(iP > 0 && iP < iH, '6 · el Hub enruta { pagar } sin sesión, antes que lo del Hub');
  const pg = leer(path.join(RAIZ, 'pagar', 'index.html'));
  ok(!/\.innerHTML\s*=\s*[^;]*(concepto|c\.banco|c\.numero|c\.tipo|c\.nombre|error)/.test(pg) && /\$\("concepto"\)\.textContent = d\.concepto/.test(pg), '6 · la página escribe el concepto y las cuentas con textContent');
  ok(!/\b\d{3}-\d{6}-\d\b/.test(pg.replace(/000-000000-0/g, '')), '6 · la página no trae números de cuenta (viven en 41_CUENTAS de Grow)');
  ok(/AlmaIslaReglas\.forma|REG\.forma\(/.test(pg) && /AlmaCuatroColores|COL\.chispa\(/.test(pg), '6 · la isla liviana usa AlmaIslaReglas.forma y las chispas de AlmaCuatroColores (Decisión 058)');
}

process.exit(fallo);

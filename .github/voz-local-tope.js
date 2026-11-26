/* Guardia 26-nov-2026, «la secretaria tarda 16-20 s en el respaldo de voz local» (apps-script/vozlocaltope.js, agente.js,
   calle.js, Código.js), con dobles: sin Google ni Anthropic. Revisa:
   1. el resto de voz_traza sale desglosado (prep, jev, uso, cierre, receta, post y otro) y suma el resto;
   2. buscar_reservas en voz: lo en vivo solo hasta el tope (3,5 s) y para las 3 primeras; fuera de la voz, como siempre;
   3. ver_conversacion en voz: la copia de respaldo si la bandeja no vio nada más nuevo; con un mensaje nuevo, en vivo;
      las promesas solo de esa conversación;
   4. la adaptación en voz sale de la copia y lo de contar va a la cola; la pasada la vacía y deja la copia al día;
   5. el cableado: agente.js, calle.js y Código.js usan estas funciones y la pasada corre la cola.
   node .github/voz-local-tope.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

function caja() {
  const mem = {}, cache = {};
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, Date, JSON, Math, String, Number, Array, Object, RegExp, Error,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    Utilities: { computeDigest: (a, s) => Array.from(Buffer.from(String(s))), base64EncodeWebSafe: b => Buffer.from(b).toString('base64'), DigestAlgorithm: { MD5: 'md5' } },
    AG_MS_: null, AGENTE_PLAZO_: 0
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'vozlocaltope.js'), 'utf8'), ctx, { filename: 'vozlocaltope.js' });
  return { X: ctx, mem, cache, R: c => vm.runInContext(c, ctx) };
}
const voz = (R) => R('AG_MS_ = { ia: 0, n: 0, herr: 0 }; AGENTE_PLAZO_ = Date.now() + 30000');

/* 1 · el resto, desglosado */
{ const { X } = caja();
  const d = X.vrRestoDet_(6600, { prep: 4100, jev: 0, jev_ms: 300, uso: 700, cierre: 200, receta: 100, post_det: { cerrar: 400, guardar_alma: 500 } });
  ok(d.prep === 4100 && d.jev === 300 && d.uso === 700 && d.post === 900 && d.otro === 300, '1 · el resto sale por tramo: prep, jev, uso, cierre, receta, post y otro');
  const s = Object.keys(d).reduce((a, k) => a + d[k], 0);
  ok(s === 6600, '1 · los tramos suman el resto (6,6 s)');
  ok(X.vrRestoDet_(500, { prep: 900 }).otro === 0, '1 · otro nunca es negativo');
  const { X: Y, R } = caja(); voz(R);
  Y.vrPost_('cerrar', () => 1); Y.vrPost_('cerrar', () => 2);
  ok(Y.AG_MS_.post_det && Y.AG_MS_.post_det.cerrar >= 0 && Y.vrPost_('x', () => 7) === 7, '1 · vrPost_ mide lo de después del agente y devuelve lo mismo');
}

/* 2 · buscar_reservas con tope */
{ const { X, R } = caja();
  const t0 = Date.now();
  ok([0, 1, 2, 3, 4].map(n => X.vrBrVivo_(t0, n, 5)).join() === 'true,true,true,true,true', '2 · fuera de la voz: las 5 primeras en vivo, como siempre');
  voz(R);
  ok([0, 1, 2, 3, 4].map(n => X.vrBrVivo_(t0, n, 5)).join() === 'true,true,true,false,false', '2 · en voz: solo las 3 primeras en vivo');
  ok(X.vrBrVivo_(t0 - X.VR_BR_TOPE_MS_ - 10, 0, 5) === false && X.AG_MS_.br_tope === 1, '2 · en voz: pasado el tope, ya nada en vivo (y queda br_tope en la traza)');
}

/* 3 · ver_conversacion de la copia */
function hilo(ultBandeja) {
  const { X, R, cache } = caja();
  let vivo = 0, guardado = 0;
  const copia = [{ tipo: 'guest', texto: 'hola', created: '2026-11-26T10:00:00Z' }, { tipo: 'host', texto: 'claro', created: '2026-11-26T10:05:00Z' }];
  Object.assign(X, {
    hiloCacheGet_: (id, fresco) => (fresco ? null : copia),
    hiloConv_: () => { vivo++; return { code: 200, hilo: [] }; },
    hiloGuardado_: () => { guardado++; return { code: 200, hilo: copia, cache: true }; },
    hubInbox_: () => [{ conv_id: 'r1', ultimo_ts: ultBandeja, ultimo_auto_ts: '', ultimo_guest_ts: '', ultimo_host_ts: '' }]
  });
  voz(R);
  X.vrHilo_('r1');
  return { vivo, guardado, X };
}
{ const a = hilo('2026-11-26T10:05:20Z');
  ok(a.guardado === 1 && a.vivo === 0 && a.X.AG_MS_.hilo_copia === 1, '3 · en voz, sin mensajes nuevos en la bandeja: la copia, sin ir a Hospitable');
  const b = hilo('2026-11-26T10:30:00Z');
  ok(b.guardado === 0 && b.vivo === 1, '3 · con un mensaje nuevo en la bandeja: en vivo, como siempre');
  const { X } = caja(); let vivo = 0; X.hiloConv_ = () => { vivo++; return { code: 200, hilo: [] }; }; X.hiloCacheGet_ = () => null;
  X.vrHilo_('r1'); ok(vivo === 1, '3 · fuera de la voz: en vivo, como siempre');
  const { X: P, R } = caja(); voz(R); let vigN = -1;
  Object.assign(P, { promFilas_: () => ({ sh: {}, filas: [{ id: 1, conv_id: 'r1', estado: 'abierta', que: 'a', vence: 'x' }, { id: 2, conv_id: 'r2', estado: 'abierta' }, { id: 3, conv_id: 'r1', estado: 'cumplida' }] }),
    vigFiltrar_: (f, l) => { vigN = l.length; return l; }, promViva_: f => f.estado === 'abierta' || f.estado === 'vencida' });
  const pr = P.vrPromesasDe_('r1');
  ok(vigN === 2 && pr.length === 1 && pr[0].que === 'a', '3 · las promesas: la vigencia solo de las de esa conversación');
}

/* 4 · la adaptación después */
{ const { X, R, mem } = caja(); let arma = 0;
  X.adaptBloque_ = (e, r, t) => { arma++; return arma === 1 ? '\nADAPT 5 %' : '\nADAPT 10 %'; };
  voz(R);
  ok(X.vrAdapt_('juan@x', 'admin', 'uno') === '\nADAPT 5 %' && arma === 1, '4 · sin copia: se arma como siempre (y queda la copia)');
  ok(X.vrAdapt_('juan@x', 'admin', 'dos') === '\nADAPT 5 %' && arma === 1 && X.AG_MS_.adapt_copia === 1, '4 · con copia: sale de la copia, sin tocar las hojas');
  ok(JSON.parse(mem.ADAPT_COLA).length === 1 && JSON.parse(mem.ADAPT_COLA)[0].t === 'dos', '4 · lo de contar el mensaje queda en la cola');
  ok(X.vrAdaptCola_() === 1 && !mem.ADAPT_COLA && arma === 2, '4 · la pasada cuenta lo de la cola y la vacía');
  ok(X.vrAdapt_('juan@x', 'admin', 'tres') === '\nADAPT 10 %', '4 · y la copia queda al día');
  for (let i = 0; i < 50; i++) X.vrAdaptEncolar_('juan@x', 'admin', 'x'.repeat(2000));
  ok(mem.ADAPT_COLA.length < 9000, '4 · la cola cabe en una Propiedad (menos de 9 KB)');
  const { X: Y } = caja(); let n = 0; Y.adaptBloque_ = () => { n++; return ''; };
  Y.vrAdapt_('juan@x', 'admin', 'a'); Y.vrAdapt_('juan@x', 'admin', 'b');
  ok(n === 2, '4 · fuera de la voz: se arma cada vez, como siempre');
}

/* 5 · el cableado */
{ const ag = fs.readFileSync(path.join(DIR, 'agente.js'), 'utf8'), ca = fs.readFileSync(path.join(DIR, 'calle.js'), 'utf8'), co = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
  ok(/vrBrVivo_\(tBR0, enVivo\+\+, 3\)/.test(ag) && /vrBrVivo_\(tBR0, vivos\+\+, 5\)/.test(ag), '5 · buscar_reservas usa el tope (vrBrVivo_)');
  ok(/vrHilo_\(rid\)/.test(ag) && /vrPromesasDe_\(rid\)/.test(ag), '5 · ver_conversacion usa la copia y solo sus promesas');
  ok(/vrAdapt_\(adm\.email, 'admin', texto\)/.test(ag), '5 · la adaptación del turno pasa por vrAdapt_');
  ok(/o\.resto_det = vrRestoDet_\(o\.resto, ms\)/.test(ca), '5 · calleMs_ deja resto_det en voz_traza');
  ok(/medirPost\('cerrar'/.test(co) && /medirPost\('guardar_alma'/.test(co), '5 · opProcesar_ mide lo de después del agente');
  ok(/vrAdaptCola_\(\)/.test(co.slice(co.indexOf("cupoFuncion_('chatMarcarCola_')") - 10, co.indexOf("cupoFuncion_('chatMarcarCola_')") + 600)), '5 · la pasada corre la cola de la adaptación');
}
process.exit(fallo);

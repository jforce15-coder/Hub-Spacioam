/* Guardia 26-nov-2026, «la secretaria tarda 16-20 s en el respaldo de voz local» (apps-script/vozlocaltope.js, agente.js,
   calle.js, Código.js), con dobles: sin Google ni Anthropic. Revisa:
   1. el resto de voz_traza sale desglosado (prep, jev, uso, cierre, receta, post y otro) y suma el resto;
   2. buscar_reservas en voz: lo en vivo solo hasta el tope (3,5 s) y para las 3 primeras; fuera de la voz, como siempre;
   3. ver_conversacion en voz: la copia de respaldo si la bandeja no vio nada más nuevo; con un mensaje nuevo, en vivo;
      las promesas solo de esa conversación;
   4. la adaptación en voz sale de la copia y lo de contar va a la cola; la pasada la vacía y deja la copia al día;
   5. el cableado: agente.js, calle.js y Código.js usan estas funciones y la pasada corre la cola.
   Parte 2 (26-nov-2026, «Guardia: la voz de respaldo · segunda parte»):
   6. la hoja Reservas en voz sale de la copia (filas recientes, fechas como Date); sin copia, la hoja y queda la copia;
      sin resultado con la copia, la hoja entera una vez; fuera de la voz, la hoja como siempre; la pasada la renueva;
   7. enviar_a_huesped en el Modo calle: si va a salir, pasa a segundo plano antes de enviarse y Alma dice «Lo estoy
      enviando», nunca «enviado»; un borrador o sin el sí de Juan, aquí mismo;
   8. el cableado de la parte 2.
   node .github/voz-local-tope.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

function caja() {
  const mem = {}, cache = {};
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, Date, JSON, Math, String, Number, Array, Object, RegExp, Error,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; },
      getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; }, putAll: m => { Object.keys(m).forEach(k => { cache[k] = String(m[k]); }); } }) },
    Utilities: { computeDigest: (a, s) => Array.from(Buffer.from(String(s))), base64EncodeWebSafe: b => Buffer.from(b).toString('base64'), DigestAlgorithm: { MD5: 'md5' } },
    AG_MS_: null, AGENTE_PLAZO_: 0
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'vozlocaltope.js'), 'utf8'), ctx, { filename: 'vozlocaltope.js' });
  vm.runInContext(fs.readFileSync(path.join(DIR, 'vozlectura.js'), 'utf8'), ctx, { filename: 'vozlectura.js' });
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
/* 6 · la hoja Reservas de una copia */
function hoja(n) {
  const hoy = Date.now(), filas = [];
  for (let i = 0; i < n; i++) filas.push({ code: 'R' + i, guest_first_name: 'Ana' + i, property_name: 'Torre ' + (i % 7), checkin_date: new Date(hoy - (200.5 - i) * 86400000), checkout_date: new Date(hoy - (197.5 - i) * 86400000), status: 'accepted', guest_count: 2 });
  filas.push({ code: 'SINF', guest_first_name: 'Beto', checkout_date: '' });
  return filas;
}
{ const { X, R, cache } = caja(); let lecturas = 0; const H = hoja(400);
  X.CFG = { TAB_RESERVAS: 'Reservas' }; X.leerTabla_ = () => { lecturas++; return H.map(r => Object.assign({}, r)); };
  ok(X.vozReservas_().length === 401 && lecturas === 1 && !cache.vr_res_n, '6 · fuera de la voz: la hoja entera, sin copia, como siempre');
  voz(R);
  const a = X.vozReservas_();
  ok(lecturas === 2 && a.length === 401 && /^\d+:\d+$/.test(cache.vr_res_n || ''), '6 · en voz sin copia: la hoja y queda la copia');
  R('VOZ_LECTURA_ = { t: 0, inbox: null, reservas: null, parcial: false }'); voz(R);
  const b = X.vozReservas_();
  ok(lecturas === 2 && X.AG_MS_.res_copia === 1 && X.VOZ_LECTURA_.parcial === true, '6 · el turno siguiente: de la copia, sin leer la hoja');
  ok(b.length > 0 && b.length < 401 && b.every(r => !(r.checkout_date instanceof Date) || r.checkout_date.getTime() >= Date.now() - (X.VR_RES_DIAS_ + 1) * 86400000), '6 · la copia trae solo las filas recientes (salida en los últimos ' + 120 + ' días)');
  const r0 = b.filter(r => r.code === 'R399')[0];
  ok(r0 && r0.checkin_date instanceof Date && r0.checkin_date.getTime() === H[399].checkin_date.getTime() && r0.guest_count === 2, '6 · las fechas vuelven a ser Date y los números, números');
  ok(b.some(r => r.code === 'SINF' && r.checkout_date === ''), '6 · una fila sin salida también va en la copia');
  ok(X.vrReservasCompletar_() === true && lecturas === 3 && X.vozReservas_().length === 401 && X.AG_MS_.res_hoja === 1, '6 · sin resultado con la copia: la hoja entera, una vez');
  ok(X.vrReservasCompletar_() === false && lecturas === 3, '6 · y no se vuelve a leer en el mismo turno');
  cache.vr_res_n = cache.vr_res_n.split(':')[0] + ':' + (Date.now() - X.VR_RES_FRESCA_S_ * 1000 - 5);
  ok(X.vrReservasCopia_() === null, '6 · una copia de más de 30 min no vale');
  const n0 = lecturas; ok(X.vrReservasRefrescar_() === true && lecturas === n0 + 1, '6 · la pasada la renueva si la voz la usó');
  ok(X.vrReservasRefrescar_() === false && lecturas === n0 + 1, '6 · y no otra vez antes de 10 min');
  delete cache.vr_res_uso; cache.vr_res_n = '1:1';
  ok(X.vrReservasRefrescar_() === false, '6 · sin la voz en 6 h, la pasada no lee la hoja');
  const { X: G } = caja(); const grande = []; for (let i = 0; i < 4000; i++) grande.push({ code: 'G' + i, notas: 'x'.repeat(400), checkout_date: '' });
  ok(G.vrReservasGuardar_(grande) === -1, '6 · si no cabe en la caché, no se guarda (se lee la hoja como siempre)');
}

/* 7 · enviar a un huésped, por detrás */
{ const { X, R } = caja(); let freno = '';
  X.envioFreno_ = () => freno; const adm = { email: 'juan@x', principal: true };
  ok(X.vrEnvioAlFondo_(adm, { texto: 'hola' }) === false, '7 · fuera de la voz: se envía aquí mismo, como siempre');
  voz(R); X.AGENTE_CANAL_ = 'llamada';
  ok(X.vrEnvioAlFondo_(adm, { texto: 'hola' }) === false, '7 · en la llamada de ElevenLabs: como siempre');
  X.AGENTE_CANAL_ = 'calle';
  ok(X.vrEnvioAlFondo_(adm, { texto: 'hola' }) === true && X.AG_MS_.envio_fondo === 1, '7 · Modo calle con su orden: por detrás (y queda envio_fondo en la traza)');
  ok(X.vrEnvioAlFondo_(adm, { confirmado: true }) === true, '7 · el sí a un borrador: por detrás');
  ok(X.vrEnvioAlFondo_(adm, { texto: 'hola', borrador: true }) === false, '7 · un borrador: aquí mismo, para leerlo en voz');
  freno = 'el mensaje de Juan es una pregunta, no un sí';
  ok(X.vrEnvioAlFondo_(adm, { texto: 'hola' }) === false, '7 · sin su sí: aquí mismo (queda el borrador)');
  ok(/estoy enviando/i.test(X.CALLE_ENVIANDO_) && !/\benviad[oa]\b|sali[oó]\b|listo|ya le/i.test(X.CALLE_ENVIANDO_), '7 · la frase dice «lo estoy enviando», nunca «enviado» ni «listo»');
}

/* 8 · el cableado de la parte 2 */
{ const ag = fs.readFileSync(path.join(DIR, 'agente.js'), 'utf8'), ca = fs.readFileSync(path.join(DIR, 'calle.js'), 'utf8'), co = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8'), vl = fs.readFileSync(path.join(DIR, 'vozlectura.js'), 'utf8'), eh = fs.readFileSync(path.join(DIR, 'enviohuesped.js'), 'utf8');
  ok(/vrReservasCopia_\(\)/.test(vl) && /vrReservasGuardar_\(VOZ_LECTURA_\.reservas\)/.test(vl), '8 · vozReservas_ usa la copia y la deja al día');
  ok(/!hits\.length[^\n]*vrReservasCompletar_\(\)/.test(ag) && /vrReservasCompletar_\(\)/.test(eh), '8 · buscar_reservas y reservaFila_ leen la hoja entera si la copia no lo tenía');
  const iEnv = ag.indexOf("vrEnvioAlFondo_(adm, u.input)"), iEj = ag.indexOf('res = agEjecutar_(adm, u.name, u.input, ctx)');
  ok(iEnv > 0 && iEnv < iEj && /vrEnvioAlFondo_\(adm, u\.input\)\) \{ var cf0 = cortar\(resultados\)/.test(ag), '8 · el bucle corta ANTES de ejecutar el envío');
  ok(/out\.seguira && ms\.envio_fondo\) out\.hablar = CALLE_ENVIANDO_/.test(ca), '8 · el Modo calle dice CALLE_ENVIANDO_ cuando el envío sigue por detrás');
  ok(/o\.res_copia = 1/.test(ca) && /o\.envio_fondo = 1/.test(ca), '8 · voz_traza trae res_copia, res_hoja y envio_fondo');
  ok(/vrReservasRefrescar_\(\)/.test(co.slice(co.indexOf("cupoFuncion_('vrAdaptCola_')"), co.indexOf("cupoFuncion_('vrAdaptCola_')") + 600)), '8 · la pasada renueva la copia de Reservas');
}
process.exit(fallo);

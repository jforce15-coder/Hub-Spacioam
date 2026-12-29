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
   Parte 3 (30-nov-2026, «Guardia: la voz de respaldo», ronda de 15:24-15:35 UTC):
   9. la copia de Reservas va comprimida y ahora cabe lo que antes no cabía;
   10. una búsqueda, una vez por turno: las palabras de cada fila una sola vez, la misma búsqueda se reusa y la misma
       llamada a buscar_reservas devuelve el resultado de hace un momento; fuera de la voz, como siempre;
   11. bqBuscar_ da lo mismo con las palabras ya normalizadas;
   12. opFilas_ en voz no hace la lectura honda si la cola ya trae lo que usa el agente;
   13. el cableado de la parte 3.
   Parte 4 (2-dic-2026, ronda de 14:19-14:34 UTC):
   14. cada vuelta del modelo queda en voz_traza (d.vd) con su segundo, la IA, sus tokens y sus herramientas;
   15. el límite suave de la voz local: 12 s + 5 s de holgura, la propiedad lo cambia o lo apaga, enviar_a_huesped nunca;
   16. los encargos en voz salen de la copia y se olvidan al crear uno; fuera de la voz, como siempre;
   17. recetas: una lectura de la hoja por turno de voz y sin purga en voz; el borrador sin leer el chat; el cableado.
   Parte 5 (3-dic-2026, llamadas de 21:49-21:55 UTC: «otro» de 4,5 s sin nombre, i_jornada de 8 y 14,7 s):
   18. los tramos (entrada, rapido, bucle, respuesta, seguira) cuentan solo lo suyo y salen en resto_det; «otro» baja;
   19. la bandeja de la Jornada en voz sale de la copia de respaldo (minutos al día) y la pasada la renueva; fuera de la
       voz, la bandeja como siempre; la ficha mide cada parte; la frase de espera llega antes de los 25 s; el cableado.
   node .github/voz-local-tope.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib'), crypto = require('crypto');
const blob = b => ({ b, getBytes: () => b, getDataAsString: () => b.toString('utf8') });
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

function caja() {
  const mem = {}, cache = {};
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, Date, JSON, Math, String, Number, Array, Object, RegExp, Error,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; },
      getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; }, putAll: m => { Object.keys(m).forEach(k => { cache[k] = String(m[k]); }); } }) },
    Utilities: { computeDigest: (a, s) => Array.from(Buffer.from(String(s))), base64EncodeWebSafe: b => Buffer.from(b).toString('base64'), DigestAlgorithm: { MD5: 'md5' },
      newBlob: (d) => blob(Buffer.isBuffer(d) ? d : Buffer.from(String(d), 'utf8')), gzip: b => blob(zlib.gzipSync(b.b)), ungzip: b => blob(zlib.gunzipSync(b.b)),
      base64Encode: x => Buffer.from(x).toString('base64'), base64Decode: s => Buffer.from(String(s), 'base64') },
    AG_MS_: null, AGENTE_PLAZO_: 0, Map
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'buscar.js'), 'utf8'), ctx, { filename: 'buscar.js' });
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
  ok(lecturas === 2 && a.length === 401 && /^\d+:\d+:z$/.test(cache.vr_res_n || ''), '6 · en voz sin copia: la hoja y queda la copia');
  R('VOZ_LECTURA_ = { t: 0, inbox: null, reservas: null, parcial: false }'); voz(R);
  const b = X.vozReservas_();
  ok(lecturas === 2 && X.AG_MS_.res_copia === 1 && X.VOZ_LECTURA_.parcial === true, '6 · el turno siguiente: de la copia, sin leer la hoja');
  ok(b.length > 0 && b.length < 401 && b.every(r => !(r.checkout_date instanceof Date) || r.checkout_date.getTime() >= Date.now() - (X.VR_RES_DIAS_ + 1) * 86400000), '6 · la copia trae solo las filas recientes (salida en los últimos ' + 120 + ' días)');
  const r0 = b.filter(r => r.code === 'R399')[0];
  ok(r0 && r0.checkin_date instanceof Date && r0.checkin_date.getTime() === H[399].checkin_date.getTime() && r0.guest_count === 2, '6 · las fechas vuelven a ser Date y los números, números');
  ok(b.some(r => r.code === 'SINF' && r.checkout_date === ''), '6 · una fila sin salida también va en la copia');
  ok(X.vrReservasCompletar_() === true && lecturas === 3 && X.vozReservas_().length === 401 && X.AG_MS_.res_hoja === 1, '6 · sin resultado con la copia: la hoja entera, una vez');
  ok(X.vrReservasCompletar_() === false && lecturas === 3, '6 · y no se vuelve a leer en el mismo turno');
  cache.vr_res_n = cache.vr_res_n.split(':')[0] + ':' + (Date.now() - X.VR_RES_FRESCA_S_ * 1000 - 5) + ':z';
  ok(X.vrReservasCopia_() === null, '6 · una copia de más de 30 min no vale');
  const n0 = lecturas; ok(X.vrReservasRefrescar_() === true && lecturas === n0 + 1, '6 · la pasada la renueva si la voz la usó');
  ok(X.vrReservasRefrescar_() === false && lecturas === n0 + 1, '6 · y no otra vez antes de 10 min');
  delete cache.vr_res_uso; cache.vr_res_n = '1:1';
  ok(X.vrReservasRefrescar_() === false, '6 · sin la voz en 6 h, la pasada no lee la hoja');
  const { X: G } = caja(); const grande = []; for (let i = 0; i < 9000; i++) grande.push({ code: 'G' + i, notas: crypto.randomBytes(300).toString('base64'), checkout_date: '' });   // al azar: ni comprimida cabe
  ok(G.vrReservasGuardar_(grande) === -1, '6 · si no cabe en la caché, no se guarda (se lee la hoja como siempre)');
}

/* 7 · enviar a un huésped, por detrás */
{ const { X, R } = caja(); let freno = '';
  X.envioFreno_ = () => freno; const adm = { email: 'juan@x', principal: true };
  ok(X.vrEnvioAlFondo_(adm, { texto: 'hola' }) === false, '7 · fuera de la voz: se envía aquí mismo, como siempre');
  voz(R); X.AGENTE_CANAL_ = 'llamada';
  ok(X.vrEnvioAlFondo_(adm, { texto: 'hola' }) === false, '7 · en la llamada de ElevenLabs: como siempre');
  X.AGENTE_CANAL_ = 'calle';
  ok(X.vrEnvioAlFondo_(adm, { texto: 'hola' }) === false && !X.AG_MS_.envio_fondo, '7 · Modo calle con su orden y tiempo de sobra: sale aquí mismo (2-dic-2026: el segundo plano tardó 2 min en empezar)');
  R('AGENTE_PLAZO_ = Date.now() + 3000');
  ok(X.vrEnvioAlFondo_(adm, { texto: 'hola' }) === true && X.AG_MS_.envio_fondo === 1, '7 · Modo calle con su orden y el plazo casi vencido: por detrás (y queda envio_fondo en la traza)');
  ok(X.vrEnvioAlFondo_(adm, { confirmado: true }) === true, '7 · el sí a un borrador sin tiempo: por detrás');
  R('AGENTE_PLAZO_ = Date.now() + 30000');
  ok(X.VR_ENVIO_EN_TURNO_MS_ >= 5000 && X.VR_ENVIO_EN_TURNO_MS_ <= 12000, '7 · el envío sale en el turno si quedan al menos VR_ENVIO_EN_TURNO_MS_ (5-12 s)');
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

/* 9 · la copia de Reservas, comprimida */
{ const { X, R, cache } = caja(); const H = [];
  const nombres = ['Ana', 'Beto', 'Carla', 'Diego', 'Elena', 'Fabio', 'Gaby', 'Hugo'], props = ['Z10 - Ignacio - 1105', 'Brunelo 301', 'Monaco 725', 'Kuba 1102'];
  for (let i = 0; i < 3000; i++) { const r = { code: 'HM' + (100000 + i), guest_first_name: nombres[i % 8], guest_last_name: nombres[(i * 3) % 8] + 'son', property_name: props[i % 4], checkin_date: new Date(Date.now() + i * 3600000), checkout_date: new Date(Date.now() + (i + 72) * 3600000), status: 'accepted', guest_count: 2 };
    for (let c = 0; c < 30; c++) r['col' + c] = 'valor de la columna ' + c + ' fila ' + (i % 50); H.push(r); }
  const crudo = JSON.stringify({ f: H }).length;
  ok(crudo > X.VR_RES_TROZOS_MAX_ * 30000 && X.vrReservasGuardar_(H) === 3000, '9 · una copia que sin comprimir no cabía (' + Math.round(crudo / 1000) + ' KB) ahora sí se guarda');
  ok(/^[A-Za-z0-9+/=_-]+$/.test(cache.vr_res_p0) && /:z$/.test(cache.vr_res_n), '9 · va comprimida (gzip + base64)');
  voz(R); const b = X.vrReservasCopia_();
  ok(b && b.length === 3000 && b[5].property_name === props[1] && b[5].checkin_date instanceof Date && b[5].col7 === H[5].col7, '9 · y se lee igual: filas, fechas y columnas');
  cache.vr_res_n = cache.vr_res_n.replace(/:z$/, '');
  ok(X.vrReservasCopia_() === null, '9 · con una cabecera que no corresponde: sin copia (se lee la hoja), sin romperse');
  const { X: G, R: RG } = caja(); RG('AG_MS_ = { ia: 0 }; AGENTE_PLAZO_ = Date.now() + 30000'); G.CFG = { TAB_RESERVAS: 'Reservas' };
  const enorme = []; for (let i = 0; i < 9000; i++) enorme.push({ code: 'G' + i, notas: crypto.randomBytes(300).toString('base64'), checkout_date: '' });
  G.leerTabla_ = () => enorme; G.vozReservas_();
  ok(G.AG_MS_.res_grande === 1, '9 · si ni comprimida cabe, voz_traza dice res_grande');
}

/* 10 · una búsqueda, una vez por turno */
{ const { X, R } = caja(); let n = 0; const filas = [{ code: 'A1', n: 'Claudia Ruiz Brunelo 1105' }, { code: 'B2', n: 'Carlos Pérez Monaco 725' }];
  X.CFG = { TAB_RESERVAS: 'Reservas' }; X.leerTabla_ = () => filas.slice();
  const orig = X.bqPalabras_; X.bqPalabras_ = t => { n++; return orig(t); };
  const fuera = () => X.vozBusqueda_('k', () => [n]);
  ok(fuera().length === 1 && X.vozBusqueda_('k', () => ['otra'])[0] === 'otra', '10 · fuera de la voz: cada búsqueda se hace, como siempre');
  ok(X.vozBrRepetida_({ texto: 'claudia' }) === null && X.vozBrGuardar_({ texto: 'claudia' }, { a: 1 }).a === 1 && X.vozBrRepetida_({ texto: 'claudia' }) === null, '10 · fuera de la voz: buscar_reservas no se reusa');
  voz(R);
  const rows = X.vozReservas_(); n = 0;
  X.vozBqPalabras_(rows[0], rows[0].n); X.vozBqPalabras_(rows[0], rows[0].n); X.vozBqPalabras_(rows[1], rows[1].n);
  ok(n === 2, '10 · en voz: las palabras de cada fila se normalizan una sola vez por turno');
  let corridas = 0; const busca = () => { corridas++; return ['r1', 'r2']; };
  const a = X.vozBusqueda_('k1', busca), b = X.vozBusqueda_('k1', busca);
  ok(corridas === 1 && b.join() === 'r1,r2' && X.AG_MS_.br_memo === 1, '10 · en voz: la misma búsqueda se reusa (br_memo en la traza)');
  b.pop(); ok(X.vozBusqueda_('k1', busca).length === 2, '10 · quien recorta el resultado no toca lo guardado');
  X.vozBrGuardar_({ texto: 'Claudia ' }, { reservas: [{ codigo: 'A1' }], total: 1 });
  const rep = X.vozBrRepetida_({ texto: 'claudia' });
  ok(rep && rep.total === 1 && /misma búsqueda/i.test(rep.repetida) && X.AG_MS_.br_memo === 3, '10 · buscar_reservas con lo mismo: el resultado de hace un momento, con la nota de no repetirla');
  ok(X.vozBrRepetida_({ texto: 'claudia', fecha: '2026-11-30' }) === null, '10 · con otra fecha, se busca de verdad');
  X.vrReservasCompletar_ && (X.VOZ_LECTURA_.parcial = true, X.vrReservasCompletar_());
  ok(X.vozBusqueda_('k1', busca) && corridas === 2, '10 · después de leer la hoja entera, se busca otra vez (la copia no lo tenía)');
}

/* 11 · bqBuscar_ con las palabras ya normalizadas */
{ const { X } = caja(); const items = ['Claudia Ruiz Z10 Ignacio 1105', 'Klaudia Ruis Brunelo 301', 'Carlos Pérez Monaco 725', 'Erika Brunello 1102', 'constructor toString 9'];
  const tx = x => x, a = X.bqBuscar_('claudia 1105', items, tx, 12), b = X.bqBuscar_('claudia 1105', items, tx, 12, (it, t) => X.bqPalabras_(t));
  ok(JSON.stringify(a) === JSON.stringify(b) && a.length > 0, '11 · bqBuscar_ da lo mismo con palabrasDe');
  ok(X.bqBuscar_('ericka brunelo', items, tx, 3)[0].item === items[3] && X.bqSonido_('constructor') === X.bqSonidoCalc_('constructor') && X.bqSonido_('ericka') === 'erika', '11 · el sonido guardado es el mismo (también palabras como «constructor»)');
}

/* 12 · opFilas_ sin la lectura honda en voz */
{ const co = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8'), i0 = co.indexOf('function opFilas_('), i1 = co.indexOf('\n}\n', i0) + 3;
  const filas = (x) => { const { X, R } = caja(); const hoja = [[]]; let leidas = 0;
    for (let i = 0; i < 4000; i++) hoja.push([new Date(Date.now() - (4000 - i) * 60000), i % x === 0 ? 'juan@x' : 'otro@x', 'n', 'yo', 'calle', 't' + i, '', 'op' + i, '', '', '', '', '']);
    X.OP_CAB_ = new Array(13).fill('c'); X.uiParse_ = s => s;
    X.hojaOp_ = () => ({ getLastRow: () => hoja.length, getRange: (d, c, n) => ({ getValues: () => { leidas += n; return hoja.slice(d - 1, d - 1 + n); } }) });
    R(co.slice(i0, i1)); return { X, R, leidas: () => leidas };
  };
  const a = filas(20); a.R('AG_MS_ = { ia: 0 }; AGENTE_PLAZO_ = Date.now() + 30000');
  const ra = a.X.opFilas_('juan@x', 60);
  ok(ra.length === 30 && a.leidas() === 600 && !a.X.AG_MS_.filas_hondo, '12 · en voz, con 30 filas suyas en la cola: sin la lectura honda (600 filas, no 3000)');
  const b = filas(20); const rb = b.X.opFilas_('juan@x', 60);
  ok(rb.length === 60 && b.leidas() > 600, '12 · fuera de la voz: la lectura honda, como siempre');
  const c = filas(200); c.R('AG_MS_ = { ia: 0 }; AGENTE_PLAZO_ = Date.now() + 30000'); c.X.opFilas_('juan@x', 60);
  ok(c.X.AG_MS_.filas_hondo === 1 && c.leidas() > 600, '12 · en voz con pocas filas suyas en la cola: la honda, y queda filas_hondo en la traza');
  ok(ra.every(m => m.usuario === 'juan@x') && ra[ra.length - 1].id === 'op3980', '12 · solo las filas de la persona, las más nuevas al final');
}

/* 13 · el cableado de la parte 3 */
{ const ag = fs.readFileSync(path.join(DIR, 'agente.js'), 'utf8'), ca = fs.readFileSync(path.join(DIR, 'calle.js'), 'utf8');
  const iC = ag.indexOf("case 'buscar_reservas': {"), iRep = ag.indexOf('vozBrRepetida_(inp)', iC), iT = ag.indexOf('var tB = Date.now()', iC);
  ok(iRep > iC && iRep < iT && /vozBrGuardar_\(inp, outR\)/.test(ag), '13 · buscar_reservas mira primero si es la misma búsqueda y guarda su resultado');
  ok(/vozBusqueda_\(JSON\.stringify/.test(ag) && /vozBqPalabras_ : null\)/.test(ag), '13 · agBuscarReservas_ reusa la búsqueda y las palabras de las filas');
  ok(/o\.br_memo = ms\.br_memo/.test(ca) && /o\.res_grande = 1/.test(ca) && /o\.filas_hondo = 1/.test(ca), '13 · voz_traza trae br_n, br_memo, res_grande y filas_hondo');
}
/* 14 · cada vuelta, medida */
{ const { X, R } = caja(); voz(R);
  const t0 = Date.now() - 5000;
  X.vrVuelta_(4200, { input_tokens: 900, cache_read_input_tokens: 41000, output_tokens: 180 }, t0);
  X.vrVueltaHerr_('buscar_reservas', 6200); X.vrVueltaHerr_('ver_conversacion', 1300);
  X.vrVuelta_(9800, { input_tokens: 7000, output_tokens: 600 }, t0);
  const l = X.vrVueltasTexto_(X.AG_MS_.vd);
  ok(l.length === 2 && /^1 @0\.[0-9]s ia 4\.2s \(ent 900 · cache 41000 · sal 180\) → buscar_reservas 6\.2, ver_conversacion 1\.3$/.test(l[0]), '14 · la primera vuelta: su segundo, la IA, sus tokens y sus herramientas (' + l[0] + ')');
  ok(/^2 @\S+ ia 9\.8s \(ent 7000 · cache 0 · sal 600\)$/.test(l[1]), '14 · la segunda vuelta, sin herramientas (' + l[1] + ')');
  for (let i = 0; i < 8; i++) X.vrVuelta_(100, {}, 0);
  ok(X.AG_MS_.vd.length === X.VR_VUELTAS_MAX_ && X.AG_MS_.vd_mas === 4, '14 · como mucho 6 líneas; las demás solo se cuentan');
  const { X: Y } = caja(); Y.vrVuelta_(100, {}, 0); Y.vrVueltaHerr_('x', 1);
  ok(!Y.AG_MS_, '14 · sin cronómetro (fuera de la voz) no hace nada');
}

/* 15 · el límite suave de la voz local */
{ const { X, R, mem } = caja(); voz(R);
  const t0 = Date.now();
  ok(X.vrSuave_({ app: 'alma', sin_audio: true }, t0) === t0 + 12000, '15 · la voz local: 12 s desde que llegó el pedido');
  ok(X.vrSuave_({ app: 'alma' }, t0) === 0 && X.vrSuave_({ sin_audio: true }, t0) === 0, '15 · el Modo calle con audio (plazo de 15 s) no lo usa');
  mem.CALLE_SUAVE_LOCAL_S = '20'; ok(X.vrSuave_({ app: 'alma', sin_audio: true }, t0) === t0 + 20000, '15 · la propiedad CALLE_SUAVE_LOCAL_S lo cambia');
  mem.CALLE_SUAVE_LOCAL_S = '0'; ok(X.vrSuave_({ app: 'alma', sin_audio: true }, t0) === 0, '15 · con 0 se apaga');
  mem.CALLE_SUAVE_LOCAL_S = '99'; ok(X.vrSuave_({ app: 'alma', sin_audio: true }, t0) === t0 + 12000, '15 · fuera de 8-30, los 12 s de fábrica');
  R('AGENTE_SUAVE_ = Date.now() - 1000');   // ya pasaron los 12 s (lleva 13)
  ok(X.vrSuaveCorta_(3000) === false, '15 · un paso que termina dentro de la holgura (16 s) todavía cabe');
  ok(X.vrSuaveCorta_(9000) === true && X.AG_MS_.suave === 1, '15 · uno que termina a los 21 s: «Sigo en eso» ahora, y queda suave en la traza');
  ok(X.vrSuaveCorta_(20000, 'enviar_a_huesped') === false, '15 · enviar_a_huesped nunca se corta aquí (sale en el turno, #1174)');
  R('AGENTE_SUAVE_ = 0'); ok(X.vrSuaveCorta_(60000) === false, '15 · sin límite suave, nada cambia');
  const { X: Y, R: RY } = caja(); RY('AGENTE_SUAVE_ = Date.now() - 9000'); ok(Y.vrSuaveCorta_(60000) === false, '15 · fuera de un turno de voz, nada cambia');
}

/* 16 · los encargos en voz, de la copia */
{ const { X, R, cache } = caja(); const adm = { email: 'Juan@x' }; let n = 0; const armar = () => { n++; return 'ENCARGOS ' + n; };
  ok(X.vrEncTexto_(adm, armar) === 'ENCARGOS 1' && X.vrEncTexto_(adm, armar) === 'ENCARGOS 2' && !Object.keys(cache).length, '16 · fuera de la voz: la hoja cada vez y sin copia');
  voz(R); n = 0;
  const a = X.vrEncTexto_(adm, armar), b = X.vrEncTexto_(adm, armar);
  ok(a === 'ENCARGOS 1' && b === 'ENCARGOS 1' && n === 1 && X.AG_MS_.enc_copia === 1, '16 · en voz: la segunda vez sale de la copia (enc_copia)');
  ok(X.vrEncTexto_({ email: 'otra@x' }, armar) === 'ENCARGOS 2', '16 · la copia es por persona');
  X.vrEncOlvidar_(adm); ok(X.vrEncTexto_(adm, armar) === 'ENCARGOS 3', '16 · al crear un encargo se olvida y el próximo turno lee la hoja');
  n = 0; X.CacheService.getScriptCache().remove(X.vrEncClave_(adm)); X.vrEncTexto_(adm, () => ''); ok(X.vrEncTexto_(adm, armar) === '' && n === 0, '16 · sin encargos («») también vale como copia');
}

/* 17 · recetas, una lectura por turno de voz · el borrador · el cableado */
{ const { X, R } = caja(); let lecturas = 0, purgas = 0, escrituras = 0;
  const filas = [['k1', 'a b', 'a b', '[]', '[]', 'Listo', '', '', new Date().toISOString(), '', 0, '', 'a b']];
  X.RECETAS_HOJA_ = 'R'; X.RECETAS_CAB_ = ['clave', 'palabras', 'molde', 'vars', 'pasos', 'respuesta', 'esfera', 'subcategoria', 'creada', 'usada', 'usos', 'mia', 'pedido'];
  X.celdaSegura_ = x => x; X.hojaCrear_ = () => ({ getRange: (r, c, n) => ({ getValue: () => 'clave', getValues: () => { lecturas++; return filas.slice(0, n); }, setValues: () => { escrituras++; } }),
    getLastRow: () => filas.length + 1, appendRow: () => { escrituras++; }, deleteRow: () => { purgas++; } });
  const re = fs.readFileSync(path.join(DIR, 'recetas.js'), 'utf8'), i0 = re.indexOf('var REC_MEMO_'), i1 = re.indexOf('/* Las que no se usan en 30 días');
  R(re.slice(i0, i1) + '\n' + re.slice(re.indexOf('function recGuardar_'), re.indexOf('/* ── Aprender')));
  X.recFilas_(); X.recFilas_(); const fuera = lecturas;
  voz(R); lecturas = 0; X.recFilas_(); X.recFilas_(); X.recFilas_();
  ok(fuera === 2 && lecturas === 1, '17 · en voz, la hoja de recetas se lee una vez por turno (fuera de la voz, cada vez)');
  X.recGuardar_({ clave: 'k2', vars: [], pasos: [] }); X.recFilas_();
  ok(escrituras === 1 && lecturas === 2, '17 · después de guardar, la siguiente lectura es fresca');
  ok(/if \(!recEnVoz_\(\)\) \{ try \{ recPurgar_\(\); \}/.test(re), '17 · en voz la purga espera a un turno que no sea de voz');
  const ch = fs.readFileSync(path.join(DIR, 'chat.js'), 'utf8'), iB = ch.indexOf('function claudeBorradorResponder_('), iF = ch.indexOf('if (!tras && !b.espera && !claudeNivelPedido_(texto)', iB), iL = ch.indexOf('opFilas_(adm.email, 8)', iB);
  ok(iF > iB && iF < iL, '17 · borrador: sin nada que ver con el borrador, sale antes de leer el chat');
  const ag = fs.readFileSync(path.join(DIR, 'agente.js'), 'utf8'), ca = fs.readFileSync(path.join(DIR, 'calle.js'), 'utf8');
  const iVu = ag.indexOf('vrSuaveCorta_(Math.max(iaUltimaMs, 3000))'), iIa = ag.indexOf('j = claudeTools_(agModelo_(), system, msgs, tools, 1600)');
  ok(iVu > 0 && iVu < iIa && /vuelta > \(desde \|\| 0\) && typeof vrSuaveCorta_/.test(ag), '17 · el bucle mira el límite suave antes de otra vuelta (nunca antes de la primera)');
  ok(/vrSuaveCorta_\(agHerrTarda_\(u\.name\), u\.name\)/.test(ag) && /vrVuelta_\(iaUltimaMs, j && j\.usage/.test(ag) && /vrVueltaHerr_\(u\.name/.test(ag), '17 · y antes de cada herramienta; cada vuelta y herramienta van a d.vd');
  ok(/vrEncTexto_\(adm, armar\)/.test(ag) && /vrEncOlvidar_\(adm\)/.test(ag.slice(ag.indexOf('function encargoCrear_('))), '17 · enc sale de la copia y encargoCrear_ la olvida');
  ok(/AGENTE_SUAVE_ = typeof vrSuave_ === 'function' \? vrSuave_\(b, t0\)/.test(ca) && /AGENTE_SUAVE_ = 0;/.test(ca) && /o\.vd = vrVueltasTexto_/.test(ca) && /o\.suave = 1/.test(ca), '17 · calle.js pone y quita el límite suave y voz_traza trae vd, suave y enc_copia');
}
/* 18 · los tramos sin nombre (parte 5) */
{ const { X, R } = caja(); voz(R);
  const ms = X.AG_MS_, espera = n => { const t = Date.now(); while (Date.now() - t < n) {} };
  const res = X.vrTramo_('bucle', () => { espera(40); ms.ia += 10; ms.herr += 5; X.vrTramo_('respuesta', () => { espera(20); return 1; }); return 'ok'; });
  ok(res === 'ok' && ms.tramos.bucle >= 20 && ms.tramos.bucle < 45 && ms.tramos.respuesta >= 15, '18 · un tramo cuenta solo lo suyo (sin la IA, las herramientas ni el tramo de adentro)');
  const d = X.vrRestoDet_(9000, { prep: 3200, post_det: { cerrar: 300 }, tramos: { entrada: 1500, bucle: 2500, respuesta: 100 } });
  ok(d.entrada === 1500 && d.bucle === 2500 && d.respuesta === 100 && d.otro === 1400, '18 · resto_det trae los tramos por nombre y «otro» es lo que sobra');
  ok(Object.keys(d).reduce((a, k) => a + d[k], 0) === 9000, '18 · y todo suma el resto');
  const { X: Y } = caja(); ok(Y.vrTramo_('x', () => 5) === 5 && !Y.AG_MS_, '18 · sin cronómetro, solo corre');
  const ca = fs.readFileSync(path.join(DIR, 'calle.js'), 'utf8'), ag = fs.readFileSync(path.join(DIR, 'agente.js'), 'utf8'), co = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
  ok(/\.entrada = Math\.max\(0, Date\.now\(\) - tA - \(ms\.par \|\| 0\)\)/.test(ca) && /vrTramo_\('respuesta'/.test(ca), '18 · calle.js mide la entrada y la respuesta');
  ok(/tramo\('rapido'/.test(ag) && /tramo\('bucle'/.test(ag) && /vrTramo_ : \(n, f\) => f\(\)\)\('seguira'/.test(co), '18 · agente.js mide el rápido y el bucle; Código.js, pasar a segundo plano');
}

/* 19 · la bandeja de la Jornada con respaldo (jornada.js) */
{ const { X, R, cache } = caja(); let lecturas = 0;
  X.CFG = { TZ: 'America/Guatemala' }; X.Utilities.formatDate = () => '2026-12-03';
  X.bandejaPersonas_ = () => { lecturas++; return { personas: [{ nombre: 'Ana López', carpeta: 'huesped', carril: 'alma', estado: 'nuevo', minutos: 10, convs: [] }] }; };
  X.chatPrincipal_ = () => null;
  const jo = fs.readFileSync(path.join(DIR, 'jornada.js'), 'utf8');
  R(jo.slice(jo.indexOf('var JORNADA_CACHE_S_'), jo.indexOf('var JORNADA_CUENTA_DIAS_')) + '\n' + jo.slice(jo.indexOf('function jornadaBandeja_'), jo.indexOf('/* Lo que ve cada administrador')));
  X.jornadaBandeja_(); ok(lecturas === 1 && cache.jor_bandeja && cache.jor_bandeja_r, '19 · leer la bandeja deja la copia de 2 min y la de respaldo');
  delete cache.jor_bandeja; const r0 = JSON.parse(cache.jor_bandeja_r); r0.t -= 5 * 60000; cache.jor_bandeja_r = JSON.stringify(r0);
  X.jornadaBandeja_(); ok(lecturas === 2, '19 · fuera de la voz, sin la copia fresca se lee la bandeja como siempre');
  delete cache.jor_bandeja; cache.jor_bandeja_r = JSON.stringify(r0); R('JORNADA_RAPIDA_ = true');
  const rv = X.jornadaBandeja_();
  ok(lecturas === 2 && rv.personas[0].m === 15 && X.JORNADA_RESPALDO_USO_ && cache.jor_bandeja_pide, '19 · en la ficha: la copia de respaldo, con los minutos de espera al día, y pide renovarla');
  R('JORNADA_RAPIDA_ = false'); voz(R); delete cache.jor_bandeja_pide;
  X.jornadaBandeja_(); ok(lecturas === 2 && cache.jor_bandeja_pide, '19 · en un turno de voz también');
  R('AG_MS_ = null; AGENTE_PLAZO_ = 0'); ok(X.jornadaBandejaRefrescar_() === true && lecturas === 3 && !cache.jor_bandeja_pide && cache.jor_bandeja, '19 · la pasada la renueva');
  ok(X.jornadaBandejaRefrescar_() === false && lecturas === 3, '19 · sin que la voz la haya usado, la pasada no lee nada');
  r0.t -= 40 * 60000; delete cache.jor_bandeja; cache.jor_bandeja_r = JSON.stringify(r0); R('JORNADA_RAPIDA_ = true');
  delete cache.jor_bandeja_pide; const rs = X.jornadaBandeja_(); ok(lecturas === 3 && rs.personas.length === 0 && cache.jor_bandeja_pide && X.JORNADA_SIN_COPIA_, '19 · en voz, una copia de más de 30 min ya no vale: no se lee en vivo, sale vacía y la pide (guardia 7-dic-2026, parte 2)');
  R('JORNADA_RAPIDA_ = false'); X.jornadaBandeja_(); ok(lecturas === 4, '19 · fuera de la voz, con la copia vencida se lee la bandeja');
  const vz = fs.readFileSync(path.join(DIR, 'voz.js'), 'utf8'), fc = fs.readFileSync(path.join(DIR, 'fichacache.js'), 'utf8'), co = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
  const vh = fs.readFileSync(path.join(DIR, 'vozhibrida.js'), 'utf8'), pv = fs.readFileSync(path.join(DIR, 'privado.js'), 'utf8');
  ok(/JORNADA_RAPIDA_ = true;/.test(vz) && /finally \{ JORNADA_RAPIDA_ = false; \}/.test(vz), '19 · la ficha de la llamada pide la Jornada con respaldo y lo apaga al terminar');
  ok(/jornadaFicha_\(adm, \{ canal: 'llamada', pasos: o\.pasos/.test(fc) && /mide\('bandeja'/.test(jo) && /P\.j_respaldo = 1/.test(jo), '19 · la ficha trae cada parte de la Jornada (i_j_*)');
  ok(/try \{ jornadaBandejaRefrescar_\(\); \}/.test(co) && /'jor_bandeja', 'jor_bandeja_r'/.test(pv), '19 · la pasada la renueva; cambiar el alcance borra también la de respaldo');
  ok(/var VH_FRASES_TOPE_MS_ = 12000/.test(vh) && /> VH_FRASES_TOPE_MS_\) break/.test(vh), '19 · las frases fijas de la voz híbrida contestan antes de los 25 s de la app');
}
process.exit(fallo);

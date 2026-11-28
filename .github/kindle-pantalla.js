/* La pantalla de bloqueo del Kindle (apps-script/kindlepantalla.js, kindlepintor.js, kindleletras.js; el Worker
   kindle/worker/pantalla-puente.js; la extensión KUAL kindle/extension/pantalla-spacio; #1128 T4-T6), con dobles de
   Google: sin internet ni hojas reales, y con datos INVENTADOS. Revisa:
   1. la imagen es un PNG en escala de grises de 8 bits del tamaño EXACTO que pide el Kindle (758 × 1024 por omisión) y
      se lee entera (zlib de Node la descomprime);
   2. nunca trae datos de huéspedes ni montos: lo dibujado sale de la lista cerrada (fecha, horas, batería y «Nuestro
      ritmo» limpio), el archivo no lee hojas, bandeja, Hospitable ni Mi, y el calendario de trabajo de Juan no se acepta;
   3. la llave nunca va en la URL: el Worker la lee solo del encabezado X-Kindle-Llave y rechaza una URL que la traiga;
      el Hub la lee solo del cuerpo del POST (nunca e.parameter); la extensión la manda solo con -H;
   4. una llave revocada, inventada o del navegador (las del menú «Pantallas») no recibe imagen; solo el principal crea,
      cambia de modo o revoca; la llave se entrega una vez y el Hub guarda solo su huella;
   5. la extensión no lleva llaves (el archivo de ejemplo va vacío) y su shell es POSIX (sh -n).
   node .github/kindle-pantalla.js [carpeta apps-script] [carpeta para guardar las capturas] */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), zlib = require('zlib'), cp = require('child_process');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), RAIZ = path.join(DIR, '..'), CAPTURAS = process.argv[3] || '';
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(f, 'utf8');
const sinComentarios = s => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/.*$/gm, '$1');

/* Utilities.formatDate con los patrones que usa la pantalla (yyyy MM dd HH H mm u Z), con Intl. */
function formatDate(d, tz, f) {
  const t = new Date(d), p = {};
  new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short' })
    .formatToParts(t).forEach(x => { p[x.type] = x.value; });
  const utc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute), off = Math.round((utc - Math.floor(t.getTime() / 60000) * 60000) / 60000);
  const Z = (off < 0 ? '-' : '+') + String(Math.floor(Math.abs(off) / 60)).padStart(2, '0') + String(Math.abs(off) % 60).padStart(2, '0');
  const u = String(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1);
  return f.replace(/yyyy|MM|dd|HH|H|mm|u|Z/g, k => ({ yyyy: p.year, MM: p.month, dd: p.day, HH: p.hour, H: String(+p.hour), mm: p.minute, u, Z })[k]);
}
/* Un día inventado de «Nuestro ritmo», con cosas que NUNCA deben salir (montos, teléfonos, correos, enlaces). */
const RITMO = [['06:30', '07:00', 'Despertar con calma', 'agua, luz, sin pantallas'], ['07:00', '08:00', 'Desayuno juntos', 'Papá cocina · Mamá prepara mochilas'],
  ['08:00', '09:30', 'Juego libre afuera', 'parque o patio'], ['09:30', '10:00', 'Relevo', 'Mamá toma la mañana'], ['12:30', '13:30', 'Almuerzo', 'en la mesa, conversación'],
  ['13:30', '15:00', 'Siesta / tiempo tranquilo', 'cuentos o música suave'], ['15:00', '15:30', 'Pagar $350 al colegio Q1,200', 'llamar al +502 5555 0101 o ana@prueba.test https://pago.prueba.test/x'],
  ['17:30', '18:30', 'Cena', ''], ['18:30', '19:15', 'Baño y pijama', 'Papá'], ['19:15', '19:45', 'Cuento y gratitud', 'tres cosas buenas del día'], ['19:45', '20:30', 'A dormir', 'luces bajas']];
const MANANA = [['10:00', '11:00', 'Misa', ''], ['13:00', '15:00', 'Comida con abuelos', 'USD 80 de la comida']];
function calendario(tz, dia, filas, id) {
  const ev = [];
  const enZona = (fecha, hm) => { const [h, m] = hm.split(':').map(Number), base = Date.UTC(+fecha.slice(0, 4), +fecha.slice(5, 7) - 1, +fecha.slice(8, 10), h, m);
    const off = formatDate(new Date(base), tz, 'Z'), o = (off[0] === '-' ? -1 : 1) * (+off.slice(1, 3) * 60 + +off.slice(3, 5)); return new Date(base - o * 60000); };
  const sig = new Date(Date.UTC(+dia.slice(0, 4), +dia.slice(5, 7) - 1, +dia.slice(8, 10) + 1)).toISOString().slice(0, 10);
  filas.forEach(([a, b, t, s]) => ev.push({ a: enZona(dia, a), b: enZona(dia, b), t, s }));
  MANANA.forEach(([a, b, t, s]) => ev.push({ a: enZona(sig, a), b: enZona(sig, b), t, s }));
  return { getId: () => id || 'ritmo@group.prueba.test', getName: () => 'Nuestro ritmo · Juan', getTimeZone: () => tz,
    getEvents: (a, b) => ev.filter(e => e.a < b && e.b > a).map(e => ({ getTitle: () => e.t, getDescription: () => e.s, getStartTime: () => e.a, getEndTime: () => e.b, isAllDayEvent: () => false })) };
}
const JUAN = { email: 'juan@prueba.test', nombre: 'Juan', principal: true };
function caja(o) {
  o = o || {};
  const props = Object.assign({ CALENDARIO_ZONA: o.zona || 'Europe/Madrid' }, o.sinCal ? {} : { KINDLE_RITMO_CAL: 'ritmo@group.prueba.test' }, o.props || {}), cache = {};
  const sha = s => Array.from(crypto.createHash('sha256').update(String(s), 'utf8').digest()).map(b => (b > 127 ? b - 256 : b));
  const cal = o.sinCal ? null : calendario(o.zona || 'Europe/Madrid', o.dia || '2026-11-28', o.ritmo || RITMO);
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, JSON, Date: o.ahora ? class extends Date { constructor(...a) { if (a.length) super(...a); else super(o.ahora); } static now() { return o.ahora; } } : Date,
    Math, String, Number, Object, Array, RegExp, isFinite, parseInt, Boolean, Uint8Array, Int32Array, Float32Array, Infinity,
    Utilities: { getUuid: () => crypto.randomUUID(), computeDigest: (alg, s) => sha(s), DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' }, formatDate },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { if (String(v).length > 100000) throw new Error('más de 100 KB en la caché'); cache[k] = String(v); }, putAll: o => { Object.keys(o).forEach(k => { if (String(o[k]).length > 100000) throw new Error('más de 100 KB'); cache[k] = String(o[k]); }); }, remove: k => { delete cache[k]; } }) },
    CalendarApp: { getCalendarById: id => (cal && (id === cal.getId() || id === 'ritmo-compartido') ? cal : id === 'juan@prueba.test' || id === 'trabajo@prueba.test' ? calendario('Europe/Madrid', '2026-11-28', [['09:00', '10:00', 'Llega huésped Ana Prueba · USD 350', '+502 5555 0123']], id) : null),
      subscribeToCalendar: () => null, getCalendarsByName: n => (cal && o.porNombre && n === 'Nuestro ritmo' ? [cal] : []), getAllCalendars: () => (cal && o.porNombre ? [cal] : []) },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'hub@prueba.test' }) },
    cupoCanal_: () => {}, cupoFuncion_: () => {},
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ t, setMimeType(m) { this.m = m; return this; } }) },
    adminsOp_: () => [JUAN],
    llavesAdmin_: ses => (ses && ses.email === JUAN.email ? JUAN : null),
    calendarioZonaJuan_: () => props.CALENDARIO_ZONA
  };
  vm.createContext(ctx);
  vm.runInContext(['kindleletras.js', 'kindlepintor.js', 'kindlepantalla.js'].map(f => leer(path.join(DIR, f))).join('\n'), ctx);
  ctx.props = props; ctx.cache = cache;
  ctx.run = (src, extra) => { Object.assign(ctx, extra || {}); return vm.runInContext(src, ctx); };
  return ctx;
}
/* Lee un PNG: { ancho, alto, profundidad, color, px } (descomprime y quita los filtros). */
function leerPng(b) {
  b = Buffer.from(b);
  if (b.slice(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error('no empieza como PNG');
  let p = 8, ihdr = null; const idat = [];
  while (p < b.length) {
    const L = b.readUInt32BE(p), tipo = b.slice(p + 4, p + 8).toString('ascii'), datos = b.slice(p + 8, p + 8 + L);
    const crc = zlib.crc32 ? zlib.crc32(b.slice(p + 4, p + 8 + L)) : null;
    if (crc !== null && (crc >>> 0) !== b.readUInt32BE(p + 8 + L)) throw new Error('CRC malo en ' + tipo);
    if (tipo === 'IHDR') ihdr = { ancho: datos.readUInt32BE(0), alto: datos.readUInt32BE(4), profundidad: datos[8], color: datos[9] };
    if (tipo === 'IDAT') idat.push(datos);
    p += 12 + L;
  }
  const crudo = zlib.inflateSync(Buffer.concat(idat)), w = ihdr.ancho, h = ihdr.alto, px = Buffer.alloc(w * h);
  if (crudo.length !== h * (w + 1)) throw new Error('tamaño descomprimido ' + crudo.length + ' en vez de ' + h * (w + 1));
  for (let y = 0; y < h; y++) {
    const f = crudo[y * (w + 1)];
    for (let x = 0; x < w; x++) {
      const v = crudo[y * (w + 1) + 1 + x], a = x ? px[y * w + x - 1] : 0, u = y ? px[(y - 1) * w + x] : 0;
      px[y * w + x] = f === 0 ? v : f === 1 ? (v + a) & 255 : f === 2 ? (v + u) & 255 : NaN;
    }
  }
  return Object.assign(ihdr, { px });
}
const LLAVE_MALA = 'kdl_' + 'a'.repeat(64);
const formulario = c => Object.keys(c).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(c[k])).join('&');
const post = (c, campos) => { const r = c.run('kindlePantallaPost_(E_)', { E_: { postData: { type: 'application/x-www-form-urlencoded', contents: formulario(Object.assign({ kpant: 1 }, campos)) } } }); return r && JSON.parse(r.t); };
const NUNCA = [[/@/, 'un correo'], [/\d{5,}/, 'un número largo'], [/5555/, 'un teléfono inventado'], [/\$|€|\bQ\s?\d|USD|1,200|\b350\b|\b80\b/, 'un monto'], [/https?:|www\./, 'un enlace'], [/huésped|Ana Prueba/i, 'un dato de huésped']];

/* 1 · El PNG: tamaño exacto, 8 bits, gris, se lee entero */
const SABADO = Date.UTC(2026, 10, 28, 6, 14);   // sábado 28-nov-2026, 07:14 en Madrid, 00:14 en Guatemala
{ const c = caja({ ahora: SABADO, ritmo: RITMO.filter(r => !/Pagar/.test(r[2])) });
  const L = c.run('kindlePantallaCrearApi_(S_, { nombre: "Kindle de la sala" })', { S_: { email: JUAN.email } }).llave;
  for (const [w, h] of [[758, 1024], [1072, 1448], [600, 800]]) {
    for (const modo of ['mosaico', 'familia', 'fecha']) {
      const r = post(c, { llave: L, modo, ancho: w, alto: h, bateria: 82, cargando: 0 });
      let png = null, err = '';
      try { png = leerPng(Buffer.from(r.png, 'base64')); } catch (e) { err = e.message; }
      ok(png && png.ancho === w && png.alto === h && png.profundidad === 8 && png.color === 0, `1 · ${modo} ${w}×${h}: PNG gris de 8 bits del tamaño exacto` + (err ? ' (' + err + ')' : ''));
      if (!png) continue;
      const hist = new Set(png.px); ok(hist.size > 8, `1 · ${modo} ${w}×${h}: tiene dibujo (${hist.size} grises)`);
      if (CAPTURAS && (w === 758 || w === 1072)) { fs.mkdirSync(CAPTURAS, { recursive: true }); fs.writeFileSync(path.join(CAPTURAS, `${modo}_${w}x${h}.png`), Buffer.from(r.png, 'base64')); }
    }
  }
  const def = post(c, { llave: L, modo: 'mosaico', ancho: 'x', alto: '' }), p = leerPng(Buffer.from(def.png, 'base64'));
  ok(p.ancho === 758 && p.alto === 1024, '1 · sin tamaño (o con uno raro) sale 758 × 1024, la pantalla del Paperwhite 2');
  ok(/^\d\d:\d\d$/.test(def.actualizado) && c.run('kpDibujar_("fecha", 758, 1024, Date.now(), {})').textos.some(t => /^actualizado \d\d:\d\d · MAD$/.test(t)), '1 · la imagen dice «actualizado hh:mm» con la zona de Juan');
  ok(def.png.length < 95000, '1 · el PNG pesa poco (' + Math.round(def.png.length * 3 / 4 / 1024) + ' KB): cabe en la caché del Hub');
}

/* 2 · Nunca datos de huéspedes ni montos */
{ const src = leer(path.join(DIR, 'kindlepantalla.js')), limpio = sinComentarios(src);
  const prohibido = ['SpreadsheetApp', 'hoja_(', 'hubInbox_', 'amanoLeer_', 'amlsArmar_', 'rmesFilas_', 'hosp_', 'pendientesTodo_', 'UrlFetchApp', 'uf_(', 'reservas', 'GmailApp', 'DriveApp', 'tvLugar_', 'kdlAlma_', 'kdlHola_', 'kdlMi_'];
  const usa = prohibido.filter(x => limpio.indexOf(x) >= 0);
  ok(!usa.length, '2 · la pantalla de bloqueo no lee hojas, la bandeja, Hospitable, Mi ni internet' + (usa.length ? ': usa ' + usa.join(', ') : ''));
  const c = caja({ ahora: Date.UTC(2026, 10, 28, 14, 10) });   // 15:10 en Madrid: AHORA es el evento con montos
  for (const modo of ['mosaico', 'familia', 'fecha']) {
    const lz = c.run('kpDibujar_(M_, 758, 1024, Date.now(), { bateria: 82 })', { M_: modo }), malos = [];
    lz.textos.forEach(t => NUNCA.forEach(([re, q]) => { if (re.test(t)) malos.push(q + ' en «' + t + '»'); }));
    ok(!malos.length, `2 · ${modo}: nada de montos, teléfonos, correos, enlaces ni huéspedes en lo dibujado` + (malos.length ? ': ' + malos[0] : ''));
  }
  const fam = c.run('kpDibujar_("familia", 758, 1024, Date.now(), {})').textos;
  ok(fam.some(t => /Pagar al colegio/.test(t)) && fam.includes('AHORA') && fam.includes('Nuestro ritmo'), '2 · Familia muestra la rutina limpia («Pagar al colegio», sin el monto) con el bloque AHORA');
  const cSin = caja({ ahora: SABADO, sinCal: true }), sinNada = cSin.run('kpDibujar_("familia", 758, 1024, Date.now(), {})').textos;
  if (CAPTURAS) fs.writeFileSync(path.join(CAPTURAS, 'familia_sin_calendario_758x1024.png'), Buffer.from(cSin.run('kpBase64_(kpPng_(kpDibujar_("familia", 758, 1024, Date.now(), {})))'), 'base64'));
  ok(sinNada.some(t => /Todavía no veo el calendario/.test(t)) && sinNada.some(t => /Compártelo con la cuenta del Hub/.test(t)), '2 · sin el calendario compartido, Familia dice cómo compartirlo');
  const J = { email: JUAN.email }, c2 = caja({ ahora: SABADO, sinCal: true, props: { CALENDARIO_JUAN: 'trabajo@prueba.test' } });
  const r1 = c2.run('kindlePantallaRitmoApi_(S_, { calendario: "trabajo@prueba.test" })', { S_: J }), r2 = c2.run('kindlePantallaRitmoApi_(S_, { calendario: "juan@prueba.test" })', { S_: J });
  ok(!r1.ok && !r2.ok && !c2.props.KINDLE_RITMO_CAL, '2 · el calendario de trabajo de Juan (o su correo) no se acepta como «Nuestro ritmo»');
  c2.props.KINDLE_RITMO_CAL = 'trabajo@prueba.test';
  const t2 = c2.run('kpDibujar_("familia", 758, 1024, Date.now(), {})').textos;
  ok(!t2.some(t => /huésped|Ana/.test(t)), '2 · aunque alguien guarde a mano el calendario de trabajo, Familia no lo lee');
  ok(c.run('kpLimpio_("Pagar $350 · Q 1,200 · 80 dólares · USD 20 · llamar +502 5555-0101 · ana@prueba.test · www.prueba.test · 4821#")') === 'Pagar · · · · llamar · · · #'.replace(/ · · · · /, ' · · · · ') || !/\d/.test(c.run('kpLimpio_("Pagar $350 · Q 1,200 · 80 dólares · USD 20 · llamar +502 5555-0101 · ana@prueba.test · www.prueba.test · 4821#")')),
    '2 · kpLimpio_ quita montos, teléfonos, correos, enlaces y números largos');
}

/* 3 · La llave nunca en la URL */
{ const w = leer(path.join(RAIZ, 'kindle', 'worker', 'pantalla-puente.js')), wl = sinComentarios(w);
  ok(/request\.headers\.get\('X-Kindle-Llave'\)/.test(wl) && !/searchParams\.get\(['"]llave/.test(wl), '3 · el Worker lee la llave solo del encabezado X-Kindle-Llave');
  ok(/kdl_\|llave/.test(wl) && /url\.search\)\) return texto\([^\n]*, 400\)/.test(wl), '3 · el Worker rechaza (400) una URL que traiga la llave');
  ok(/method: 'POST'/.test(wl) && /application\/x-www-form-urlencoded/.test(wl) && /kpant: '1'/.test(wl) && !/\?llave=|&llave=/.test(wl), '3 · el Worker pasa la llave al Hub en el CUERPO de un POST de formulario');
  ok(!/kdl_[a-f0-9]{64}/.test(w) && !/AKfycb[\w-]{20,}\/exec\?[^'"]*llave/.test(w), '3 · el Worker no tiene llaves escritas');
  const k = sinComentarios(leer(path.join(DIR, 'kindlepantalla.js')));
  ok(!/e\.parameter|\.parameter\b|queryString/.test(k), '3 · apps-script/kindlepantalla.js nunca lee e.parameter');
  const cod = leer(path.join(DIR, 'Código.js'));
  ok(/const __kp = typeof kindlePantallaPost_ === 'function' && kindlePantallaPost_\(e\); if \(__kp\) return __kp;/.test(cod) && cod.indexOf('kindlePantallaPost_(e)') < cod.indexOf("JSON.parse((e && e.postData"), '3 · doPost atiende a la pantalla antes de leer JSON');
  const c = caja({ ahora: SABADO }), L = c.run('kindlePantallaCrearApi_(S_, {})', { S_: { email: JUAN.email } }).llave;
  ok(c.run('kindlePantallaPost_(E_)', { E_: { parameter: { kpant: '1', llave: L }, postData: undefined } }) === null, '3 · kpant=1 y la llave en la URL (sin cuerpo) no hacen nada');
  const sh = leer(path.join(RAIZ, 'kindle', 'extension', 'pantalla-spacio', 'bin', 'pantalla.sh'));
  const conLlave = sh.split('\n').filter(l => /\$\{?LLAVE/.test(l) && !/^\s*#/.test(l));
  const malas = conLlave.filter(l => !/-H "X-Kindle-Llave: \$LLAVE"/.test(l) && !/^\s*(LLAVE=|case|\[|if|echo "\$LLAVE" \| grep|.*grep -Eq)/.test(l.trim()));
  ok(conLlave.some(l => /-H "X-Kindle-Llave: \$LLAVE"/.test(l)) && !malas.length && !/https?:\/\/[^"' ]*\$\{?LLAVE/.test(sh) && !/\?[^"' ]*llave=/.test(sh), '3 · la extensión manda la llave solo con -H (nunca en la URL)' + (malas.length ? ': ' + malas[0].trim() : ''));
}

/* 4 · Quién recibe imagen y quién cambia algo */
{ const c = caja({ ahora: SABADO }), J = { email: JUAN.email }, ANA = { email: 'ana@prueba.test' };
  ok(!c.run('kindlePantallaCrearApi_(S_, {})', { S_: ANA }).ok && !c.run('kindlePantallaCrearApi_(S_, {})', { S_: null }).ok, '4 · solo el principal crea la llave de la pantalla');
  const cr = c.run('kindlePantallaCrearApi_(S_, { nombre: "Kindle" })', { S_: J }), L = cr.llave;
  ok(/^kdl_[a-f0-9]{64}$/.test(L) && JSON.stringify(c.props).indexOf(L) < 0 && JSON.stringify(c.props).indexOf(crypto.createHash('sha256').update(L).digest('hex')) >= 0, '4 · la llave se entrega una vez; el Hub guarda solo su huella');
  const lista = c.run('kindlePantallaListaApi_(S_)', { S_: J });
  ok(lista.ok && lista.pantallas.length === 1 && JSON.stringify(lista).indexOf(L) < 0 && !/huella/.test(JSON.stringify(lista)), '4 · la lista no trae la llave ni su huella');
  ok(!c.run('kindlePantallaListaApi_(S_)', { S_: ANA }).ok && !c.run('kindlePantallaModoApi_(S_, B_)', { S_: ANA, B_: { id: cr.pantalla.id, modo: 'fecha' } }).ok, '4 · solo el principal ve la lista y cambia el modo');
  ok(post(c, { llave: LLAVE_MALA }).estado === 401 && post(c, { llave: 'nada' }).estado === 401, '4 · una llave inventada o mal escrita no recibe imagen');
  c.props.KINDLE_DISPOSITIVOS = JSON.stringify([{ id: 'k1', huella: crypto.createHash('sha256').update(LLAVE_MALA).digest('hex'), vence: Date.now() + 864e5, revocado: 0 }]);
  ok(post(c, { llave: LLAVE_MALA }).estado === 401, '4 · la llave del navegador del Kindle (menú Pantallas) no abre la pantalla de bloqueo');
  ok(c.run('kindlePantallaModoApi_(S_, B_)', { S_: J, B_: { id: cr.pantalla.id, modo: 'familia' } }).ok && post(c, { llave: L }).modo === 'familia', '4 · el modo elegido en Ajustes es el que recibe el Kindle');
  const kual = post(c, { llave: L, modo: 'fecha' });
  ok(kual.modo === 'fecha' && c.run('kindlePantallaListaApi_(S_)', { S_: J }).pantallas[0].modo === 'fecha', '4 · el modo elegido en KUAL queda guardado en el Hub (una sola verdad)');
  const por = post(c, { llave: L, modo: 'portada' }), apa = post(c, { llave: L, modo: 'apagado' });
  ok(por.ok && por.png === null && apa.ok && apa.png === null, '4 · Portada del libro y Apagado no llevan imagen (el Kindle deja la suya)');
  ok(!post(c, { llave: L, modo: 'otro' }).png && post(c, { llave: L, modo: 'otro' }).modo === 'apagado', '4 · un modo que no existe no cambia nada');
  ok(c.run('kindlePantallaRevocarApi_(S_, B_)', { S_: J, B_: { id: cr.pantalla.id } }).ok && post(c, { llave: L }).estado === 401, '4 · revocada, ya no recibe imagen');
  const m = c.run('kindlePantallaMuestraApi_(S_, { modo: "mosaico" })', { S_: J });
  ok(m.ok && leerPng(Buffer.from(m.png, 'base64')).ancho === 758 && !c.run('kindlePantallaMuestraApi_(S_, {})', { S_: ANA }).ok, '4 · Ajustes muestra cómo se ve un modo (solo el principal)');
  const L2 = c.run('kindlePantallaCrearApi_(S_, {})', { S_: J }).llave, bo = post(c, { llave: L2, op: 'boleto', modo: 'mosaico' });
  ok(bo.ok && /^[a-f0-9]{32}$/.test(bo.boleto) && !bo.png, '4 · camino B (TRMNL): el Hub deja la imagen bajo un boleto y no la manda con la llave');
  const rec = post(c, { op: 'recoger', boleto: bo.boleto }), otra = post(c, { op: 'recoger', boleto: bo.boleto });
  ok(rec.ok && leerPng(Buffer.from(rec.png, 'base64')).alto === 1024 && !otra.ok && post(c, { op: 'recoger', boleto: 'f'.repeat(32) }).estado === 404, '4 · el boleto entrega la imagen una sola vez; uno inventado no entrega nada');
  const c3 = caja({ ahora: SABADO }); for (let i = 0; i < 60; i++) post(c3, { llave: LLAVE_MALA });
  ok(post(c3, { llave: LLAVE_MALA }).estado === 429, '4 · más de 60 pedidos por minuto se frenan antes de revisar la llave');
}

/* 5 · La extensión KUAL */
{ const base = path.join(RAIZ, 'kindle', 'extension', 'pantalla-spacio');
  const archivos = []; const recorrer = d => fs.readdirSync(d).forEach(f => { const p = path.join(d, f); fs.statSync(p).isDirectory() ? recorrer(p) : archivos.push(p); }); recorrer(path.join(RAIZ, 'kindle'));
  const conLlave = archivos.filter(f => /kdl_[a-f0-9]{64}/.test(leer(f)));
  ok(!conLlave.length, '5 · kindle/ no tiene ninguna llave escrita' + (conLlave.length ? ': ' + conLlave[0] : ''));
  const conf = leer(path.join(base, 'config', 'pantalla.conf.ejemplo'));
  ok(/^LLAVE=$/m.test(conf) && /^PUENTE=https:\/\/[\w.-]+\.workers\.dev\/$/m.test(conf), '5 · el archivo de ejemplo trae LLAVE vacía (Juan la pega al instalar) y la dirección del Worker');
  ok(!archivos.some(f => /pantalla\.conf$/.test(f)), '5 · el archivo de configuración con la llave (pantalla.conf) no está en el repo');
  const gi = fs.existsSync(path.join(base, '.gitignore')) ? leer(path.join(base, '.gitignore')) : '';
  ok(/config\/pantalla\.conf/.test(gi) && /cache\//.test(gi), '5 · .gitignore deja fuera pantalla.conf y la caché');
  const sh = path.join(base, 'bin', 'pantalla.sh');
  let sintaxis = ''; try { cp.execFileSync('sh', ['-n', sh], { stdio: 'pipe' }); } catch (e) { sintaxis = String(e.stderr || e.message).trim(); }
  ok(!sintaxis, '5 · pantalla.sh es shell POSIX válido (sh -n)' + (sintaxis ? ': ' + sintaxis : ''));
  const s = leer(sh);
  ok(!/\bbash\b|\[\[|\bfunction\s|\$\(\(.*\*\*|<<<|\bdeclare\b|\blocal\b/.test(s.replace(/^\s*#.*$/gm, '')), '5 · sin cosas de bash (el Kindle tiene el sh de busybox)');
  ok(/grep -Eq '\^kdl_\[a-f0-9\]\{64\}\$'/.test(s) && /89504e47/.test(s), '5 · revisa la llave antes de usarla y que lo que bajó sea un PNG antes de mostrarlo');
  ok(/eips -f -g/.test(s) && /rtcWakeup/.test(s) && /goingToScreenSaver/.test(s), '5 · muestra con eips, se despierta con el reloj interno y actúa al dormirse');
  const menu = JSON.parse(leer(path.join(base, 'menu.json'))), items = JSON.stringify(menu);
  ok(['Mosaico', 'Familia', 'Solo fecha', 'Portada del libro', 'Apagado'].every(n => items.indexOf('"' + n + '"') >= 0), '5 · el menú de KUAL tiene los cinco modos');
  ok(/<id>pantalla-spacio<\/id>/.test(leer(path.join(base, 'config.xml'))), '5 · config.xml de KUAL con su id');
  ok(fs.existsSync(path.join(base, 'README.md')) && /Cómo instalar/i.test(leer(path.join(base, 'README.md'))), '5 · README de instalación en español');
}

process.exit(fallo);

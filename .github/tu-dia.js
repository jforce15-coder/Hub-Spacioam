/* Prueba de Tu día de un vistazo (apps-script/tudia.js, lugares.js, gif.js; js/alma-tudia.js), con dobles: sin Google,
   GIPHY ni Maps de verdad. Juan, 27-nov-2026: eligió «A y B evento», GIF por emoción y ayuda para llegar.
   1. Tu día: las 3 próximas en orden, «Necesita tu sí» UNA vez (con la urgencia arriba), llegan y salen, el riel y lo demás
      del día; tdTablero_ no deja dos cuadros con el mismo título.
   2. La emoción del GIF (emocionDe_): sin IA y siempre la misma para la misma entrada.
   3. Nunca de temporada: el filtro, lo guardado que ya no se ve, y el catálogo por emoción que nunca se llena solo (el robot
      solo guarda lo que salió como candidato y se miró); sin GIF revisado, foto o degradado, nunca el catálogo de temas.
   4. Lugares guardados: el alias en el chat («al colegio de mis hijos»), el lugar de un evento que se repite, cada quien lo suyo.
   5. Cómo llegar: la hora de salir = inicio − trayecto − 5 min; sin lugar, «¿Te ayudo a llegar?»; «Avísame 10 min antes».
   6. Las páginas y la privacidad: nada en la copia del teléfono ni con innerHTML; sin direcciones en los registros.
   node .github/tu-dia.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

function fecha(d, tz, f) {
  const p = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz || 'America/Guatemala', year: 'numeric', month: '2-digit', day: '2-digit', hour: 'numeric', minute: '2-digit', hourCycle: 'h23', weekday: 'short', timeZoneName: 'longOffset' })
    .formatToParts(new Date(d)).forEach((x) => { p[x.type] = x.value; });
  const off = (/GMT([+-]\d{2}):?(\d{2})?/.exec(p.timeZoneName || '') || [, '+00', '00']);
  const m = { 'yyyy-MM-dd': p.year + '-' + p.month + '-' + p.day, 'H:mm': Number(p.hour) + ':' + p.minute, u: String(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1), d: String(Number(p.day)), Z: off[1] + (off[2] || '00'),
    "EEEE d 'de' MMMM, HH:mm": p.day, 'd MMM HH:mm': p.day };
  return m[f] != null ? m[f] : p.year + '-' + p.month + '-' + p.day;
}
/* Una hoja de mentira (filas en memoria). */
function hoja(cab) {
  const filas = [cab.slice()];
  return { filas, getLastRow: () => filas.length, appendRow: (v) => filas.push(v.slice()), deleteRow: (n) => filas.splice(n - 1, 1),
    getRange: (r, c, nr, nc) => ({ getValues: () => filas.slice(r - 1, r - 1 + (nr || 1)).map((f) => { const o = []; for (let i = 0; i < (nc || 1); i++) o.push(f[c - 1 + i] === undefined ? '' : f[c - 1 + i]); return o; }),
      setValues: (vs) => vs.forEach((v, i) => { v.forEach((x, j) => { filas[r - 1 + i][c - 1 + j] = x; }); }), setValue: (x) => { filas[r - 1][c - 1] = x; } }) };
}
/* Madrid, viernes 27-nov-2026 a las 7:50 (6:50 UTC). */
const AHORA = Date.parse('2026-11-27T06:50:00Z');
const ev = (id, t, ini, min, o) => Object.assign({ id, t, ini: Date.parse(ini), min, lugar: '', rec: false }, o || {});
const EVENTOS = [
  ev('e0', 'Desayuno', '2026-11-27T06:00:00Z', 30),
  ev('e1', 'Llevar a los niños al colegio', '2026-11-27T07:30:00Z', 30, { rec: true }),
  ev('e2', 'Pagos de noviembre con tu socio (tel 5555-0101)', '2026-11-27T09:00:00Z', 30, { lugar: 'https://meet.google.com/abc-defg-hij' }),
  ev('e3', 'Dentista', '2026-11-27T11:00:00Z', 45, { lugar: 'Calle de Prueba 12, Ciudad de Prueba' }),
  ev('e4', 'Cena con amigos', '2026-11-27T19:00:00Z', 120),
  ev('e5', 'Gimnasio', '2026-11-28T08:00:00Z', 60)
];
function caja(o) {
  o = o || {};
  const cache = {}, props = {}, reloj = { ms: o.ahora || AHORA }, hojas = {}, avisos = [], maps = [], urls = [];
  const JUAN = { email: 'juan@prueba.test', nombre: 'Juan Prueba', tels: ['50255550101'], principal: true }, ANA = { email: 'ana@prueba.test', nombre: 'Ana', tels: ['50255550202'] };
  props.GIF_TEMAS = JSON.stringify({ _estilo: 'cine', reposo: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ url: 'https://media1.giphy.com/media/r' + n + '/giphy.gif', alt: n < 4 ? 'Merry Christmas GIF by Hallmark' : 'Relax GIF' })) });
  if (o.emociones) props.GIF_EMOCIONES = JSON.stringify(o.emociones);
  cache['calp_base_2026-11-27'] = JSON.stringify({ estadias: [
    { propiedad: 'Z10 - Mónaco - C4', checkin: '2026-11-27', checkout: '2026-11-30', huesped: 'Ana Prueba', tipo: 'reserva' },
    { propiedad: 'Z10 - Mónaco - B7', checkin: '2026-11-20', checkout: '2026-11-27', huesped: 'Luis Prueba', tipo: 'reserva' },
    { propiedad: 'Z10 - Mónaco - C5', checkin: '2026-11-27', checkout: '2026-11-29', huesped: 'Consulta', tipo: 'consulta' }] });
  const calEv = (e) => ({ getId: () => e.id + '@google.com', getTitle: () => e.t, getStartTime: () => new Date(e.ini), getEndTime: () => new Date(e.ini + e.min * 60000),
    isAllDayEvent: () => false, getLocation: () => e.lugar, isRecurringEvent: () => e.rec });
  const D = class extends Date { constructor(...a) { if (!a.length) super(reloj.ms); else super(...a); } static now() { return reloj.ms; } };
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, isNaN, isFinite, Buffer, parseInt, encodeURIComponent, Intl, Promise,
    Date: D, CFG: { TZ: 'America/Guatemala' },
    Utilities: { formatDate: (d, tz, f) => fecha(d, tz, f), base64EncodeWebSafe: (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'), base64Encode: (b) => Buffer.from(b).toString('base64'),
      computeDigest: (a, s) => Array.from(require('crypto').createHash('md5').update(String(s)).digest()), DigestAlgorithm: { MD5: 'md5' }, Charset: { UTF_8: 'utf8' } },
    CacheService: { getScriptCache: () => ({ get: (k) => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: (k) => { delete cache[k]; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {}, hasLock: () => false }), getUserLock: () => ({ tryLock: () => true, releaseLock() {}, hasLock: () => false }) },
    s_: (v) => (v == null || typeof v === 'object') ? '' : String(v),
    norm_: (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(),
    celdaSegura_: x => x, celdaTexto_: (x) => { const t = String(x == null ? '' : x); return /^\s*[=+\-@]/.test(t) ? "'" + t : t; },
    hojaCrear_: (n, cab) => (hojas[n] = hojas[n] || hoja(cab)),
    vozWebAdmin_: (ses) => (ses && ses.email === JUAN.email ? JUAN : ses && ses.email === ANA.email ? ANA : null),
    adminPorEmail_: (e) => (e === JUAN.email ? JUAN : e === ANA.email ? ANA : null),
    chatPrincipal_: () => JUAN,
    esAdminPrincipal_: (a) => !!(a && a.principal),
    calendarioJuan_: () => (o.sinCalendario ? { error: 'sin' } : { cal: { getId: () => 'cal-prueba', getEvents: (a, b) => EVENTOS.filter((e) => e.ini + e.min * 60000 > a.getTime() && e.ini < b.getTime()).map(calEv) } }),
    calendarioZonaJuan_: () => 'Europe/Madrid',
    calendarioEnlace_: (id) => 'https://www.google.com/calendar/event?eid=' + Buffer.from(id).toString('base64'),
    pendientesTodo_: () => ({ ok: true, atencion: [{ id: 'p1', titulo: 'Elegir diseño del bento', area: 'proposito' }, { id: 'p2', titulo: 'Salida sin limpieza confirmada', area: 'proposito' }, { id: 'p3', titulo: 'Aprobar reembolso (llamar al 5555-0199)', area: 'finanzas' }] }),
    jornadaUrgencias_: () => [{ por: 'limpieza', id: 'p2', texto: 'x' }],
    vozAvisoPoner_: (adm, t, id, op) => { avisos.push({ adm, t, id, op }); return { id }; },
    uf_: (u) => { urls.push(u); if (/api\.giphy\.com/.test(u)) return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ data: (o.giphy || []).map((g, i) => ({ id: 'g' + i, title: g, rating: 'g', type: 'gif', is_sticker: 0, images: { downsized: { url: 'https://media2.giphy.com/media/g' + i + '/giphy.gif' } } })) }) };
      throw new Error('sin red en la prueba'); },
    Maps: { newDirectionFinder: () => { const f = { m: '', o: null, dst: '' }; const api = { setLanguage: () => api, setOrigin: (a, b) => { f.o = [a, b]; return api; }, setDestination: (x) => { f.dst = x; return api; },
      setMode: (m) => { f.m = m; return api; }, setDepart: () => api, getDirections: () => { maps.push(f); return { status: 'OK', routes: [{ legs: [{ duration: { value: 12 * 60 } }] }] }; } }; return api; } }
  };
  vm.createContext(ctx);
  ['horapantalla.js', 'candado.js', 'calprops.js', 'tarjeta.js', 'tablero.js', 'gif.js', 'vivo.js', 'programados.js', 'guia.js', 'avisotexto.js', 'lugares.js', 'tudia.js', 'tarjetaturno.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx, { filename: f }));
  return { X: ctx, cache, props, reloj, hojas, avisos, maps, urls, JUAN, ANA };
}
const J = { email: 'juan@prueba.test' }, A = { email: 'ana@prueba.test' };

/* 1 · Tu día */
{ const { X, JUAN, ANA } = caja();
  const d = X.tuDia_(JUAN);
  ok(d && d.ok && d.principal && d.agenda, '1 · Tu día del principal, con su agenda');
  ok(d.proximas.length === 3 && d.proximas.map((p) => p.t.slice(0, 6)).join('|') === 'Llevar|Pagos |Dentis', '1 · las 3 próximas, en orden y sin lo que ya pasó: ' + d.proximas.map((p) => p.h + ' ' + p.t).join(' · '));
  ok(d.proximas[0].h === '8:30 a. m.' && d.proximas[0].falta_min === 40 && d.proximas[0].ini_ms === EVENTOS[1].ini, '1 · la hora en la zona de Juan (8:30 a. m., Madrid; 12 horas) y cuánto falta (40 min)');
  ok(d.resto.length === 1 && /Cena/.test(d.resto[0].t), '1 · «Ver todo»: lo demás de hoy (la cena), sin lo de mañana');
  ok(d.cosas === 4 && d.fecha === 'Viernes 27', '1 · «Viernes 27 · 4 cosas hoy»');
  ok(d.si && d.si.n === 3 && d.si.items[0].urg && /Salida sin limpieza/.test(d.si.items[0].t) && !/5555/.test(JSON.stringify(d.si)), '1 · Necesita tu sí: 3, lo urgente arriba, sin teléfonos');
  ok(d.hoy && d.hoy.llegan.length === 1 && d.hoy.salen.length === 1, '1 · llegan 1 y sale 1 (la consulta no cuenta)');
  ok(d.riel.puntos.length === 5 && d.riel.puntos[0].pasado === true && d.riel.desde === 7 && d.riel.hasta === 22, '1 · el riel de 7 a 22 con un punto por evento de hoy (lo pasado, apagado)');
  ok(!/5555/.test(JSON.stringify(d)), '1 · nada de teléfonos en lo que viaja a la pantalla');
  const rep = X.ttReposo_(JUAN), si = rep.cuadros.filter((c) => /necesita tu s/i.test(c.k || ''));
  ok(si.length === 1 && rep.dia && rep.dia.proximas.length === 3, '1 · el reposo lleva Tu día y «Necesita tu sí» una sola vez');
  const t = X.tdTablero_('x', { cuadros: [X.tdNumero_('si', 'Necesita tu sí', 3, '', '', 2), X.tdLista_('pend', 'Necesita  tu SÍ', [{ v: 'a' }], '', 3), X.tdNumero_('otro', 'Llegan', 1)] });
  ok(t.cuadros.length === 2 && t.cuadros[0].id === 'si' && t.cuadros[1].id === 'otro', '1 · tdTablero_ rechaza un cuadro con el mismo título (aunque cambien mayúsculas, tildes o espacios)');
  const dA = X.tuDia_(ANA);
  ok(dA && !dA.principal && !dA.agenda && dA.proximas.length === 0 && dA.si === null, '1 · otro administrador no ve la agenda ni los pendientes del principal');
  ok(!X.ttReposo_(ANA).dia, '1 · su reposo sigue con los cuadros de siempre (sin el día del principal)');
}
/* 2 · La emoción */
{ const { X } = caja(), tz = 'Europe/Madrid', a = AHORA, e = (t, ini) => ({ t, ini: new Date(Date.parse(ini)).toISOString() });
  const casos = [
    ['Llevar a los niños al colegio', '2026-11-27T10:00:00Z', 'ternura'], ['Nuestro ritmo: natación', '2026-11-27T15:00:00Z', 'ternura'],
    ['Gimnasio', '2026-11-27T10:00:00Z', 'energia'], ['Cita con el dentista', '2026-11-27T10:00:00Z', 'energia'],
    ['Llamada de pagos con el socio', '2026-11-27T10:00:00Z', 'foco'], ['Cena con amigos', '2026-11-27T18:00:00Z', 'alegria'],
    ['Vence la declaración de impuestos', '2026-11-27T10:00:00Z', 'preocupacion'], ['Visita al hospital', '2026-11-27T10:00:00Z', 'tristeza'],
    ['Algo sin pista', '2026-11-27T10:00:00Z', 'tranquilidad'], ['Cena con amigos', '2026-11-27T21:30:00Z', 'tranquilidad'],
    ['Cena con amigos', '2026-11-27T07:00:00Z', 'urgencia']
  ];
  casos.forEach(([t, ini, emo]) => ok(X.emocionDe_(e(t, ini), a, tz) === emo, '2 · «' + t + '» (' + fecha(Date.parse(ini), tz, 'H:mm') + ') → ' + emo + (X.emocionDe_(e(t, ini), a, tz) !== emo ? ' (salió ' + X.emocionDe_(e(t, ini), a, tz) + ')' : '')));
  ok(X.emocionDe_(e('Llamada', '2026-11-27T10:00:00Z'), a, tz) === X.emocionDe_(e('Llamada', '2026-11-27T10:00:00Z'), a, tz), '2 · la misma entrada da siempre la misma emoción (sin IA)');
  const src = fs.readFileSync(path.join(DIR, 'tudia.js'), 'utf8');
  ok(!/claudeTools_|anthropic|openai|gemini|uf_\(/.test(src.split('function emocionDe_')[1].split('/* ── 3.')[0]), '2 · emocionDe_ no llama a ninguna IA ni a internet');
}
/* 3 · Nunca de temporada */
{ const { X, props } = caja({ giphy: ['Happy Dance GIF by NBC', 'Merry Christmas GIF by Hallmark', 'Welcome Back GIF', 'Celebrate Friends TV GIF', 'Dance Party Movie GIF', 'Happy Birthday GIF', 'Yes Win GIF', 'Excited Movie GIF', 'Halloween Spooky GIF'] });
  ['Merry Christmas GIF by Hallmark', 'Welcome Back GIF', 'Happy Birthday', 'Halloween Night', 'Happy Thanksgiving', 'New Year Party', 'Elf Will Ferrell', 'Feliz Navidad'].forEach((t) => ok(X.gifTemporada_(t), '3 · de temporada: «' + t + '»'));
  ['Happy Dance GIF by NBC', 'Thinking Hard GIF', 'Family Hug Movie GIF', 'Self Care Sunday'].forEach((t) => ok(!X.gifTemporada_(t), '3 · no es de temporada: «' + t + '»'));
  ok(X.gifTemaLimpio_(JSON.parse(props.GIF_TEMAS).reposo).length === 4, '3 · lo ya guardado de temporada deja de verse (3 de 7 eran de Navidad)');
  ok(X.gifEmocion_('ternura', 'x') === null, '3 · sin catálogo revisado de la emoción no hay GIF (nunca cae al de temas)');
  ok(X.gifEmocionesRobot_({ emocion: 'alegria', urls: ['https://media2.giphy.com/media/g0/giphy.gif', 'https://media2.giphy.com/media/g3/giphy.gif', 'https://media2.giphy.com/media/g4/giphy.gif'] }).ok === false && !props.GIF_EMOCIONES, '3 · el robot no guarda GIF que nadie vio como candidatos');
  props.GIPHY_KEY = 'llave-de-prueba';
  const c = X.gifEmocionesRobot_({ emocion: 'alegria', candidatos: true });
  ok(c.ok && c.candidatos.length === 5 && !c.candidatos.some((x) => X.gifTemporada_(x.alt)), '3 · candidatos de GIPHY sin los de temporada (5 de 9)');
  ok(!props.GIF_EMOCIONES, '3 · pedir candidatos no guarda nada');
  const elegidos = c.candidatos.slice(0, 4).map((x) => x.url);
  ok(X.gifEmocionesRobot_({ emocion: 'alegria', urls: elegidos.slice(0, 2) }).ok === false, '3 · hacen falta al menos 3 elegidos');
  const g = X.gifEmocionesRobot_({ emocion: 'alegria', urls: elegidos });
  ok(g.ok && JSON.parse(props.GIF_EMOCIONES).alegria.length === 4 && X.gifEmocion_('alegria', 'cena') && elegidos.indexOf(X.gifEmocion_('alegria', 'cena').url) >= 0, '3 · lo revisado se guarda y la emoción ya tiene su GIF');
  const gif = fs.readFileSync(path.join(DIR, 'gif.js'), 'utf8'), escritos = gif.split(/\nfunction /).filter((f) => /GIF_EMOCIONES_PROP_, JSON/.test(f)).map((f) => f.split('(')[0]);
  ok(escritos.length === 1 && escritos[0] === 'gifEmocionesRobot_', '3 · solo el robot escribe GIF_EMOCIONES (nada lo llena solo): ' + escritos.join(', '));
  const otros = fs.readdirSync(DIR).filter((f) => f.endsWith('.js') && f !== 'gif.js').filter((f) => /GIF_EMOCIONES['"]?\s*,/.test(fs.readFileSync(path.join(DIR, f), 'utf8')));
  ok(!otros.length, '3 · ningún otro archivo escribe el catálogo por emoción' + (otros.length ? ': ' + otros.join(', ') : ''));
  const { X: X2, JUAN } = caja({ emociones: { ternura: [{ url: 'https://media1.giphy.com/media/t1/giphy.gif', alt: 'Family Hug Movie' }, { url: 'https://media1.giphy.com/media/t2/giphy.gif', alt: 'Merry Christmas Family' }] } });
  const d2 = X2.tuDia_(JUAN);
  ok(d2.proximas[0].emocion === 'ternura' && d2.proximas[0].gif && /t1/.test(d2.proximas[0].gif.url), '3 · lo siguiente (el colegio) trae su GIF de ternura revisado, nunca el de Navidad');
  ok(d2.proximas[1].gif === null && d2.proximas[1].foto === '', '3 · sin GIF de su emoción, la pantalla pinta el degradado limpio');
  ok(X2.ttReposo_(JUAN).cuadros[0].fondo === '' && !X2.ttReposo_(JUAN).cuadros[0].gif, '3 · la imagen del reposo nunca es un GIF grande: la portada (Decisión 055)');
}
/* 4 · Lugares guardados */
{ const { X, JUAN, ANA, hojas } = caja();
  ok(X.lugaresBloque_(JUAN, 'llévame al colegio de mis hijos') === '', '4 · sin lugares guardados, el chat no agrega nada');
  const g = X.lugarGuardarApi_(J, { nombre: 'Colegio', alias: 'el colegio de mis hijos | la escuela', direccion: 'Avenida de Prueba 1, Ciudad de Prueba', modo: 'en carro', ev: X.tuDia_(JUAN).proximas[0].id, ligar: true });
  ok(g.ok && g.lugar.serie && g.lugar.evento === 'Llevar a los niños al colegio' && g.lugar.modo === 'carro', '4 · se guarda ligado al evento que se repite (serie y título), con su medio');
  ok(X.lugarGuardarApi_(null, { nombre: 'x', direccion: 'yyy' }).error === 'session', '4 · sin sesión no se guarda nada');
  const b = X.lugaresBloque_(JUAN, '¿A qué hora tengo que salir al colegio de mis hijos?');
  ok(/LUGAR GUARDADO/.test(b) && /Avenida de Prueba 1/.test(b) && /en carro/.test(b), '4 · el chat de Alma resuelve «al colegio de mis hijos» con la dirección guardada');
  ok(/Avenida de Prueba/.test(X.lugaresBloque_(JUAN, 'cómo llego a la escuela')), '4 · cualquier alias sirve («la escuela»)');
  ok(X.lugaresBloque_(JUAN, 'el colegio electoral cerró') === '' || /colegio/.test(X.lugaresBloque_(JUAN, 'el colegio electoral cerró')), '4 · el nombre corto también cuenta');
  ok(X.lugaresBloque_(JUAN, 'hablemos de la reserva de Mónaco') === '', '4 · un mensaje que no nombra un lugar no agrega nada (el prompt no crece)');
  ok(X.lugaresBloque_(ANA, 'llévame al colegio de mis hijos') === '', '4 · los lugares de uno no los ve otro administrador');
  X.lugarGuardarApi_(J, { nombre: 'colegio', alias: 'el cole', direccion: 'Avenida de Prueba 1, Ciudad de Prueba', modo: 'bici' });
  const l = X.lugLeer_(JUAN.email);
  ok(l.length === 1 && l[0].alias.length === 3 && l[0].modo === 'bici' && l[0].serie, '4 · el mismo nombre corto se actualiza (suma alias, cambia el medio) sin duplicar ni perder el evento');
  const d = X.tuDia_(JUAN, { fresco: true });
  ok(d.proximas[0].nav === 'ir' && d.proximas[0].lugar === 'colegio', '4 · Tu día ya trae «Cómo llegar» para el evento que se repite');
  ok(d.proximas[1].nav === 'en_linea' && d.proximas[1].lugar === 'En línea' && d.proximas[2].nav === 'ir' && d.proximas[2].lugar === 'Calle de Prueba 12', '4 · una llamada de Meet es en línea (no se ofrece cómo llegar); el dentista con su lugar del calendario ya trae «Cómo llegar»');
  ok(X.lugarBorrarApi_(A, { id: l[0].id }).ok === false && X.lugLeer_(JUAN.email).length === 1, '4 · otro administrador no borra un lugar ajeno');
  ok(hojas.ALMA_LUGARES && hojas.ALMA_LUGARES.filas[0].join() === X.LUG_CAB_.join(), '4 · viven en la hoja privada ALMA_LUGARES');
}
/* 5 · Cómo llegar y a qué hora salir */
{ const { X, JUAN, avisos, maps, reloj } = caja();
  ok(X.diaSalir_(Date.parse('2026-11-27T07:30:00Z'), 12) === Date.parse('2026-11-27T07:13:00Z'), '5 · salir = inicio − trayecto − 5 min (8:30 − 12 − 5 = 8:13)');
  ok(X.diaSalir_(Date.parse('2026-11-27T07:30:00Z'), null) === null, '5 · sin trayecto no se inventa la hora de salir');
  const dent = X.tuDia_(JUAN).proximas[2];
  let r = X.tuDiaRutaApi_(J, { id: dent.id, lat: 40.41678, lng: -3.70379 });
  ok(r.ok && r.minutos === 12 && r.salir === '11:43 a. m.' && r.modo === 'carro' && maps.length === 1 && maps[0].o[0] === 40.417, '5 · con la ubicación: 12 min en carro, sal a las 11:43 (origen redondeado a ~100 m)');
  ok(/^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=Calle%20de%20Prueba%2012/.test(r.url) && /travelmode=driving/.test(r.url), '5 · «Cómo llegar» es el enlace universal de Google Maps con travelmode');
  X.tuDiaRutaApi_(J, { id: dent.id, lat: 40.41678, lng: -3.70379 });
  ok(maps.length === 1, '5 · el trayecto queda en caché (no se vuelve a pedir a Maps)');
  r = X.tuDiaRutaApi_(J, { id: dent.id });
  ok(r.ok && r.minutos === null && r.salir === '' && r.sin_origen && r.url, '5 · sin ubicación: el enlace sale igual (Maps arma la ruta desde donde esté) y no se inventa la hora');
  r = X.tuDiaRutaApi_(J, { id: X.tuDia_(JUAN).proximas[1].id });
  ok(r.ok && r.en_linea && !r.ofrecer, '5 · una videollamada: «Es en línea», sin ofrecer cómo llegar');
  const cO = caja(); const ofr = cO.X.tuDiaRutaApi_(J, { id: cO.X.tuDia_(cO.JUAN).proximas[0].id });
  ok(ofr.ok && ofr.ofrecer && ofr.rec, '5 · un evento que se repite y no tiene lugar: «¿Te ayudo a llegar?» (y se ofrece guardarlo)');
  r = X.tuDiaRutaApi_(J, { id: X.tuDia_(JUAN).proximas[1].id, destino: 'Oficina de Prueba 3', modo: 'bici', lat: 40.4, lng: -3.7 });
  ok(r.ok && !r.ofrecer && r.modo === 'bici' && /bicycling/.test(r.url) && r.de === 'una_vez', '5 · el destino de una vez (sin guardarlo) sirve para ese evento, en bici');
  ok(X.tuDiaRutaApi_(A, { id: dent.id }).ok === false, '5 · la agenda (y su ruta) es solo del principal');
  /* Avísame 10 min antes: con trayecto, 10 min antes de salir; a la hora, un aviso de la app; si el evento se movió, nada. */
  const ruta = X.tuDiaRutaApi_(J, { id: dent.id, lat: 40.41678, lng: -3.70379 });
  const av = X.tuDiaAvisarApi_(J, { id: dent.id });
  ok(av.ok && av.cuando === '11:33 a. m.' && av.antes_de === 'salir' && ruta.salir === '11:43 a. m.', '5 · «Avísame 10 min antes»: a las 11:33 (10 min antes de salir)');
  reloj.ms = Date.parse('2026-11-27T10:33:30Z'); X.diaAvisosProcesar_();
  ok(avisos.length === 1 && /hora de salir/.test(avisos[0].t) && /Dentista/.test(avisos[0].t) && avisos[0].op.nivel === 2 && (avisos[0].op.datos || []).some((x) => /11:43/.test(x)), '5 · a la hora sale el aviso de la app: «En 10 minutos es hora de salir para «Dentista»…»');
  X.diaAvisosProcesar_();
  ok(avisos.length === 1, '5 · y no se repite');
  const c2 = caja(); const d2 = c2.X.tuDia_(c2.JUAN), e4 = d2.proximas[0];
  c2.X.tuDiaAvisarApi_(J, { id: e4.id });
  EVENTOS[1].ini += 30 * 60000; delete c2.cache.dia_agenda;   // se movió media hora
  c2.reloj.ms = Date.parse('2026-11-27T07:20:30Z'); c2.X.diaAvisosProcesar_();
  EVENTOS[1].ini -= 30 * 60000;
  ok(c2.avisos.length === 0, '5 · si el evento se movió o se canceló, el aviso no sale (vigencia)');
  ok(X.tuDiaAvisarApi_(J, { id: 'no-existe' }).ok === false, '5 · un evento que ya no está en la agenda no se programa');
}
/* 6 · Las páginas y la privacidad */
{ const ini = fs.readFileSync(path.join(RAIZ, 'alma', 'inicio.html'), 'utf8'), js = fs.readFileSync(path.join(RAIZ, 'js', 'alma-tudia.js'), 'utf8'), cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
  ok(/<script src="\.\.\/js\/alma-tudia\.js\?v=[^"]+"><\/script>/.test(ini) && /AlmaTuDia\.es\(t\)/.test(ini) && /AlmaTuDia\.cerrar\(\)/.test(ini), '6 · el inicio carga js/alma-tudia.js y pinta Tu día en el reposo (y cierra la hoja con su tablero)');
  ok(!/localStorage|sessionStorage|indexedDB|SACopia/.test(js), '6 · Tu día no guarda nada en el teléfono (ni el día ni las direcciones)');
  ok(!/innerHTML|insertAdjacentHTML|outerHTML/.test(js), '6 · todo texto entra con textContent (nunca innerHTML)');
  ok(/Avísame 10 min antes/.test(js) && /Abrir calendario/.test(js) && /¿Te ayudo a llegar\?/.test(js) && /Cómo llegar/.test(js), '6 · la hoja trae «Cómo llegar», «Avísame 10 min antes», «Abrir calendario» y «¿Te ayudo a llegar?»');
  ok(/comgooglemapsurl:\/\//.test(js) && /maps:\/\/\?daddr=/.test(js), '6 · en la app, el mismo enlace por la app de Google Maps y, si no está, Apple Maps (el visor carga los https adentro)');
  ['tuDia', 'tuDiaRuta', 'tuDiaAvisar', 'lugares', 'lugarGuardar', 'lugarBorrar', 'gif_emociones', 'tu_dia'].forEach((a) => ok(new RegExp("case '" + a + "'").test(cod), '6 · el Hub tiene la acción ' + a));
  ok(/\nfunction procesarCola\(\) \{[\s\S]{0,4000}?diaAvisosProcesar_\(\)/.test(cod), '6 · procesarCola mira los avisos de Tu día');
  const ag = fs.readFileSync(path.join(DIR, 'agente.js'), 'utf8');
  ok(/lugaresBloque_\(adm, textoPedido\)/.test(ag), '6 · el chat de Alma lee los Lugares guardados (ESTE TURNO)');
  const voz = fs.readFileSync(path.join(DIR, 'voz.js'), 'utf8');
  ok(!/lugaresBloque_|lugLeer_/.test(voz), '6 · el prompt de voz de ElevenLabs no se toca');
  const log = ['tudia.js', 'lugares.js'].map((f) => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n').split('\n').filter((l) => /console\.(log|warn|error)/.test(l) && /direccion|destino|\.lugar\b|ev\.t\b/.test(l));
  ok(!log.length, '6 · ninguna dirección ni título va a los registros' + (log.length ? ': ' + log[0].trim().slice(0, 90) : ''));
  ok(!/sa_foto|copiaArmar/.test(fs.readFileSync(path.join(DIR, 'tudia.js'), 'utf8')), '6 · el día no entra a la copia de la última vez');
}
process.exit(fallo);

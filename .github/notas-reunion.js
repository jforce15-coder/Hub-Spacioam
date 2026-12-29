/* Notas de una reunión (Juan, 27-dic-2026; specs/2026-12-27-notas-de-reunion), con dobles: sin Google, sin IA y sin micrófono. Revisa:
   1. Qué frase las enciende y cuál no (js/notas-reunion.js; las mismas frases de alma-app Pruebas/NotasReunion).
   2. Una reunión la ve solo quien la grabó, y el correo solo sale si la grabó el principal.
   3. Lo que sigue por persona: ni dueño, ni «con», ni «para cuándo» que nadie dijo.
   4. «¿Qué quedamos con…?» trae el momento donde se dijo; sin acentos también encuentra.
   5. Una reunión larga no pierde su principio; el cierre repetido no se suma ni se resume dos veces; sin voz no queda nota vacía.
   6. Ofrecer tomar notas: una vez por evento con enlace, y nunca enciende nada.
   7. La Sala manda toda la reunión de una vez y no se pierde el final.
   8. El audio: solo a una reunión propia y abierta, con tope de tamaño y de partes, y sin repetir una parte.
   9. Un cierre que se cortó se retoma una vez, con un solo correo; dos a la vez no la cierran dos veces.
   10. Los registros dicen qué tipo de error fue, nunca lo que se dijo.
   11. En una llamada de teléfono no van los momentos textuales; en la app, el Hub y el chat, sí.
   12. Una vieja que se guarda sin resumir lleva el día en que fue y no manda correo ni tarjeta.
   13. En un issue público no sale nada de una reunión: se ve en el chat.
   14. Si el correo falla, ni el registro ni la hoja guardan el mensaje del error.
   La corre .github/guardia.js (ya está en estandares.yml).   node .github/notas-reunion.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=apps-script/conferencia.js::' + m); fallo = 1; } };
const lee = (f) => { try { return fs.readFileSync(path.join(RAIZ, f), 'utf8'); } catch (e) { return ''; } };

/* 1 · Las frases */
const N = lee('js/notas-reunion.js') ? require(path.resolve(RAIZ, 'js/notas-reunion.js')) : { pide: () => 'no existe' };
const FRASES = {
  empezar: ["toma notas de esta reunión", "Alma, toma notas de la reunión", "¿Puedes tomar notas de esta reunión, por favor?", "toma nota de esta reunión", "toma notas", "escucha en silencio y toma notas", "quiero que tomes notas de la reunión con Ana", "toma nota de la reunión, y al final me haces un resumen", "Toma notas de la llamada", "ponte en modo conferencia", "graba esta reunión", "toma apuntes de la clase", "take notes for this meeting", "toma notas de lo que se diga"],
  nada: ["toma nota", "toma nota: la reunión es el martes", "toma nota de la reunión de mañana", "no tomes notas de esta reunión", "¿tomaste notas de la reunión?", "toma notas de la reunión y mándaselas a Ana", "apunta que mañana tengo reunión", "escúchame, agenda la junta", "¿qué notas tomaste de la reunión con Ana?", "toma nota de que Ana llega tarde", "borra las notas de la reunión", "mándame las notas de la reunión", "toma notas de la reunión con Ana del jueves", "léeme las notas", "no termines las notas", "¿ya terminó la reunión de Ana?", "termina el reporte", "para la reunión necesito el contrato", "deja las notas en mi correo", "¿cuándo termina la reunión?", "termina de escribir las notas y mándalas"],
  terminar: ["termina las notas", "Alma, termina las notas", "deja de tomar notas", "para las notas de la reunión", "ya terminó la reunión", "apaga el modo conferencia", "deja de escuchar", "stop taking notes"]
};
Object.keys(FRASES).forEach((k) => { const e = k === 'nada' ? '' : k, mal = FRASES[k].filter((f) => N.pide(f) !== e); ok(!mal.length, '1 · ' + FRASES[k].length + ' frases que ' + (e ? 'piden ' + e : 'no piden nada') + (mal.length ? ': fallan ' + mal.join(' | ') : '')); });
ok(FRASES.nada.length >= FRASES.empezar.length, '1 · tantos casos que no como casos que sí');
const PAG = lee('alma/inicio.html');
ok(/<script src="\.\.\/js\/notas-reunion\.js\?v=/.test(PAG) && /SANotasReunion\.pide\(q\.texto\)/.test(PAG) && /Avísales a los demás/.test(PAG), '1 · el inicio la carga, la usa en el chat y recuerda avisarles a los demás');

/* La caja: una hoja en memoria y una IA que contesta lo que se le pone */
function caja(o) {
  o = o || {};
  const filas = [], cache = {}, props = { CONF_RESUMEN_PARA: 'juan@prueba.test' }, correos = [], pend = [], avisos = [], ia = [], borr = [];
  const hacer = (filas) => ({ getLastRow: () => filas.length + 1, getLastColumn: () => 40, appendRow: (r) => filas.push(r.slice()),
    getRange: (f, c, n, m) => ({ getValues: () => Array.from({ length: n || 1 }, (_, i) => Array.from({ length: m || 1 }, (_, j) => (filas[f - 2 + i] || [])[c - 1 + j] ?? '')),
      setValue: (v) => { if (f > 1) filas[f - 2][c - 1] = v; }, setValues: (V) => { if (f > 1) V.forEach((r, i) => r.forEach((v, j) => { filas[f - 2 + i][c - 1 + j] = v; })); } }) });
  const audio = [], hoja = hacer(filas), hojaA = hacer(audio), archivos = [];
  const JUAN = { email: 'principal@prueba.test', nombre: 'Principal', principal: true }, ANA = { email: 'otra@prueba.test', nombre: 'Otra' };
  const ctx = { AGENTE_APP_: false, AGENTE_CANAL_: 'hub', AGENTE_CONV_: '', VOZID_FONDO_VOZ_: false, DriveApp: { getFolderById: () => ctx.DriveApp.createFolder(), createFolder: () => ({ getId: () => 'c', createFile: (b) => { archivos.push(b); return { getId: () => 'a' + archivos.length }; } }) }, console: { log() {}, error: (x) => borr.push(String(x)) }, JSON, String, Math, Array, Date, Number, RegExp, Object, isFinite,
    CFG: { TZ: 'America/Guatemala', MODELO_REDACTOR: 'm', MODELO_CLASIFICADOR: 'c' },
    CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => { cache[k] = String(v); }, remove: (k) => { delete cache[k]; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
    Utilities: { base64Decode: (x) => x, newBlob: (x) => x, formatDate: (d, z, f) => (/\|/.test(f) ? '7|27|12|2026|10:00' : '27 dic'), computeDigest: (a, t) => Array.from(Buffer.from(require('crypto').createHash('md5').update(t).digest())), DigestAlgorithm: { MD5: 1 }, base64EncodeWebSafe: (b) => Buffer.from(b).toString('base64url') },
    Calendar: { Events: { list: () => { ctx.__lecturas = (ctx.__lecturas || 0) + 1; return { items: o.eventos || [] }; } } }, calendarioJuan_: () => ({ cal: { getId: () => 'cal' } }),
    hojaCrear_: (n) => (n === 'ALMA_CONF_AUDIO' ? hojaA : hoja), candadoTomar_: () => () => {}, vozWebAdmin_: (s) => (s === 'ana' ? ANA : JUAN), adminsOp_: () => [JUAN, ANA], adminPorEmail_: (e) => (e === ANA.email ? ANA : JUAN), esAdminPrincipal_: (a) => !!a && !!a.principal,
    horaParaAlma_: (x) => String(x), proyFilas_: () => [], almaIdentidad_: () => 'Eres Alma.', areaOk_: () => true, areaDe_: () => ({ nombre: 'Propósito' }), AREAS_: [], claude_: (m, n, sys, txt) => { ia.push({ m, sys, txt }); return m === 'c' ? 'una' : typeof o.ia === 'function' ? o.ia() : JSON.stringify(o.ia || {}); },
    pendAvisar_: (a, t) => { pend.push([a.email, t]); return true; }, pendCrear_: (a, c, x) => pend.push([a.email, (x || {}).detalle]), avisoPoner_: (a, t, d, id, x) => avisos.push({ email: a.email, t, d, id, x }), proyLog_: () => {}, enviarCorreo_: (x) => correos.push(x), MailApp: { sendEmail: (x) => correos.push(x) }, Session: { getEffectiveUser: () => ({ getEmail: () => 'alma@prueba.test' }) }, GmailApp: { getAliases: () => [], sendEmail: (...x) => correos.push(x) } };
  ctx.celdaSegura_ = x => x; vm.createContext(ctx); vm.runInContext(lee('apps-script/conferencia.js') || fs.readFileSync(path.join(DIR, 'conferencia.js'), 'utf8'), ctx);
  const hc = ctx.hojaConf_; ctx.hojaConf_ = () => { try { return hc(); } catch (e) { return hoja; } };
  const col = (f, k) => filas[f][vm.runInContext('CONF_CAB_', ctx).indexOf(k)];
  return { X: ctx, audio, archivos, filas, cache, props, correos, pend, avisos, ia, borr, col, JUAN, ANA };
}
const intenta = (n, f) => { try { f(); } catch (e) { ok(false, n + ' · se cayó: ' + e.message); } };
const IA = { valida: true, tipo: 'reunion', area: 'proposito', proyecto: '', participantes: ['Marta', 'Beto'], titulo: 'Compra de sábanas', resumen: 'Se habló de sábanas.', acuerdos: ['Comprar sábanas'], para_juan: ['Aprobar el gasto'],
  pasos: [{ quien: 'Marta', que: 'Mandar la cotización', con: 'Beto', cuando_dicho: 'el martes' }, { quien: 'Beto', que: 'Medir las camas', con: 'Ramiro', cuando_dicho: 'el 15 de enero' }, { quien: 'Ramiro', que: 'Pagar', cuando_dicho: '' }, { quien: 'Beto', que: '' }] };
const DICHO = '[10:41] Buenos días, soy Marta, hablemos de las sábanas nuevas\n[10:42] Marta manda la cotización a Beto el martes\n[10:55] Beto mide las camas de los apartamentos';

/* 2, 3 y 4 */
intenta('2', () => {
  const c = caja({ ia: IA }), X = c.X;
  X.conferencia_('ana', { que: 'trozo', id: 'cf1', texto: DICHO, inicio: '2026-12-20T10:40:00Z' }); X.conferencia_('ana', { que: 'fin', id: 'cf1', texto: '' });
  X.conferencia_('juan', { que: 'fin', id: 'cf2', texto: DICHO.replace('Buenos días', 'Toallas') });
  const juan = X.confBuscar_(c.JUAN, 'cotizacion', 5), ana = X.confBuscar_(c.ANA, 'cotización', 5);
  ok(juan.length === 1 && ana.length === 1 && /toallas/i.test(JSON.stringify(X.confBuscar_(c.JUAN, 'toallas', 5))) && X.confBuscar_(c.ANA, 'toallas', 5).length === 0 && X.confBuscar_(c.JUAN, 'buenos dias', 5).length === 0, '2 · cada quien encuentra solo las reuniones que grabó');
  ok(X.confBuscar_(null, 'cotizacion', 5).length === 0, '2 · sin saber quién pregunta, ninguna');
  ok(X.conferencia_('ana', { que: 'trozo', id: 'cf2', texto: 'algo ajeno' }).ok === false && !/ajeno/.test(c.col(1, 'texto')), '2 · nadie escribe en la reunión de otra persona');
  const p = String(c.col(0, 'pasos')).split('\n');
  ok(p[0] === 'Marta: Mandar la cotización · con Beto · el martes', '3 · quién, con quién y para cuándo, cuando se dijo: ' + p[0]);
  ok(p[1] === 'Beto: Medir las camas', '3 · un «con» y una fecha que nadie dijo se quitan: ' + p[1]);
  ok(p[2] === 'Sin dueño: Pagar' && p.length === 3, '3 · una persona que nadie nombró queda sin dueño, y un paso vacío no sale: ' + p[2]);
  ok(c.pend.concat(c.correos).some((x) => /Marta: Mandar la cotización/.test(JSON.stringify(x))), '3 · lo que sigue por persona llega con el resumen');
  const m = ana[0] && ana[0].momentos;
  ok(m && m.length && /^10:42/.test(m[0].momento) && /cotización a Beto/.test(m[0].dicho), '4 · dice en qué momento se dijo: ' + JSON.stringify(m));
  const v = X.confMomentos_('[parte 3 · 02:10] Persona 1: el contrato se firma', ['contrato']);
  ok(v[0].momento === 'minuto 12 (aprox.)', '4 · con voces, el minuto aproximado de la grabación: ' + v[0].momento);
});
intenta('2b', () => {
  const c = caja({ ia: IA }), X = c.X; let n = 0;
  const f = (email, adm) => { c.filas.length = 0; X.conferencia_(adm, { que: 'trozo', id: 'x' + n, texto: DICHO }); X.confCerrar_(X.confFila_('x' + n), adm === 'ana' ? c.ANA : c.JUAN, '[parte 1 · 00:10] Persona 1: ' + DICHO); };
  f('', 'ana'); n++; const a = c.correos.slice(); f('', 'juan'); const j = c.correos.slice(a.length);
  ok(a.length === 0, '2 · lo que grabó otro administrador no sale por correo, ni a esa persona ni al principal: ' + a.length); ok(j.length === 1 && j[0][0] === 'juan@prueba.test' && /Marta: Mandar la cotización/.test(j[0][2]), '2 · lo que grabó el principal, al suyo');
  const d = caja({ ia: IA }); d.X.conferencia_('ana', { que: 'fin', id: 'solo', texto: DICHO }); const h = d.X.confBuscar_(d.ANA, 'sábanas', 5), z = d.X.confBuscar_(d.ANA, '', 5);
  ok(!d.correos.length && h.length === 1 && z.length === 1 && h[0].resumen === IA.resumen && /Marta/.test(h[0].pasos_por_persona) && !d.X.confBuscar_(d.JUAN, 'sábanas', 5).length, '2 · y esa persona la encuentra al preguntar, con su resumen y lo que sigue');
});

/* 5 */
intenta('5', () => {
  const c = caja({ ia: IA }), X = c.X, bloque = (x) => ('[10:00] ' + x + ' ' + 'palabra '.repeat(4990)).slice(0, 40000);
  ['PRINCIPIO', 'MEDIO'].forEach((x) => X.conferencia_('juan', { que: 'trozo', id: 'l', texto: bloque(x) }));
  ok(c.filas[0].every((v) => String(v).length <= 50000) && /PRINCIPIO/.test(String(c.col(0, 'antes'))) && /MEDIO/.test(c.col(0, 'antes') + c.col(0, 'texto')), '5 · dos horas de reunión caben enteras y ninguna celda pasa de 50.000');
  const fin = { que: 'fin', id: 'l', texto: '[11:59] y con eso cerramos la reunión' };
  X.conferencia_('juan', fin); const t = c.ia.filter((x) => x.m === 'm'); ok(t.length === 1 && /PRINCIPIO/.test(t[0].txt) && /cerramos/.test(t[0].txt), '5 · el resumen lee desde el principio hasta el final');
  X.conferencia_('juan', fin); X.conferencia_('juan', fin);
  ok(c.ia.filter((x) => x.m === 'm').length === 1 && (String(c.col(0, 'texto')).match(/cerramos/g) || []).length === 1, '5 · la app reintenta el cierre: no se suma ni se resume dos veces');
  const n = c.filas.length, r = X.conferencia_('juan', { que: 'fin', id: 'vacia', texto: '' }); ok(r.ok && c.filas.length === n, '5 · sin haber oído nada no queda una nota vacía');
  X.conferencia_('juan', { que: 'empieza', id: 'z' }); ok(c.filas.length === n && X.confTomando_(c.JUAN.email) && !X.confTomando_(c.ANA.email), '5 · «empieza» solo avisa que hay notas abiertas, de quien las abrió');
  X.conferencia_('juan', { que: 'fin', id: 'z', texto: '' }); ok(!X.confTomando_(c.JUAN.email), '5 · y al terminar se quita');
});

/* 6 */
intenta('6', () => {
  const en = (min) => ({ dateTime: new Date(Date.now() + min * 60000).toISOString() });
  const E = [{ id: 'a', summary: 'Con enlace', start: en(-1), hangoutLink: 'https://meet.google.com/x' }, { id: 'b', summary: 'Sin enlace', start: en(-1) }, { id: 'c', summary: 'Rechazada', start: en(-1), hangoutLink: 'x', attendees: [{ self: true, responseStatus: 'declined' }] },
    { id: 'd', summary: 'Hace rato', start: en(-40), hangoutLink: 'x' }, { id: 'e', summary: 'Todo el día', start: { date: '2026-12-27' }, hangoutLink: 'x' }, { id: 'f', summary: 'Zoom en el lugar', start: en(0), location: 'https://us02web.zoom.us/j/1' }];
  const c = caja({ eventos: E }), X = c.X; X.confOfrecer_();
  ok(c.avisos.map((a) => a.d.titulo).join('|') === 'Con enlace|Zoom en el lugar' && c.avisos.every((a) => a.email === c.JUAN.email && a.d.notas === true), '6 · lo ofrece en las que empiezan ahora y tienen enlace: ' + c.avisos.map((a) => a.d.titulo).join(', '));
  X.confOfrecer_(); ok(X.__lecturas === 1, '6 · no lee el calendario cada minuto');
  delete c.cache.conf_ofrecer; X.confOfrecer_(); ok(c.avisos.length === 2, '6 · una sola vez por evento');
  const d = caja({ eventos: E }); d.X.conferencia_('juan', { que: 'empieza', id: 'q' }); d.X.confOfrecer_(); ok(!d.avisos.length, '6 · si ya está tomando notas, no lo ofrece');
  ok(!d.filas.length && !c.filas.length, '6 · ofrecer no enciende ni guarda nada');
});
/* 7 */
intenta('7', () => {
  const c = caja({ ia: IA }), X = c.X, t = 'Reunión en la Sala de Alma.\nPRINCIPIO ' + 'palabra '.repeat(8000).slice(0, 55920) + ' EL FINAL', fin = { que: 'fin', id: 'sala-1', texto: t };
  ok(t.length > 55900 && t.length < 56100, '7 · el caso mide unos 56 000 caracteres: ' + t.length);
  X.conferencia_('juan', fin); const todo = c.col(0, 'antes') + c.col(0, 'texto'), v = c.ia.filter((x) => x.m === 'm');
  ok(todo.replace(/\s/g, '') === t.replace(/\s/g, '') && c.filas[0].every((x) => String(x).length <= 50000), '7 · la Sala guarda la reunión entera, principio y final, y cada celda cabe');
  ok(v.length === 1 && /PRINCIPIO/.test(v[0].txt) && /EL FINAL/.test(v[0].txt), '7 · y el resumen lee el final');
  const d = caja({ ia: IA }), l = 'x '.repeat(50000) + 'EL FINAL'; d.X.conferencia_('juan', { que: 'trozo', id: 'g', texto: l }); const n = (d.col(0, 'antes') + d.col(0, 'texto')).length; d.X.conferencia_('juan', { que: 'trozo', id: 'g', texto: l });
  ok(/EL FINAL$/.test(d.col(0, 'texto')) && (d.col(0, 'antes') + d.col(0, 'texto')).length === n && !/EL FINAL/.test(d.col(0, 'antes')), '7 · una más larga que el tope tampoco se repite al reintentar');
});

/* 8 */
intenta('8', () => {
  const c = caja({ ia: IA }), X = c.X, sube = (q, b) => X.conferenciaAudio_(q, Object.assign({ id: 'r', n: 0, audio: 'AAAA' }, b)), nada = (x) => x.ok === false && !c.archivos.length && !c.audio.length;
  ok(nada(sube('juan')), '8 · sin una reunión no se guarda audio');
  X.conferencia_('juan', { que: 'trozo', id: 'r', texto: DICHO });
  ok(nada(sube('ana')), '8 · nadie sube audio a la reunión de otra persona');
  ok(nada(sube('juan', { audio: 'A'.repeat(9e6) })), '8 · un audio enorme se niega antes de abrirlo');
  ok(nada(sube('juan', { n: 5000 })) && nada(sube('juan', { n: -1 })) && nada(sube('juan', { n: 1.5 })), '8 · hay un tope de partes');
  ok(sube('juan').ok && sube('juan', { n: 35, audio: 'A'.repeat(3e6) }).ok && c.audio.length === 2, '8 · las de una reunión de 3 horas sí entran');
  ok(sube('juan').ok && c.audio.length === 2 && c.archivos.length === 2, '8 · la misma parte otra vez no se guarda ni se transcribe dos veces');
  X.conferencia_('juan', { que: 'fin', id: 'r', texto: '' }); ok(sube('juan', { n: 2 }).ok === false && c.audio.length === 2, '8 · a una ya cerrada no se le suma audio que nadie transcribiría');
});

/* 9 */
intenta('9', () => {
  const hace = (m) => new Date(Date.now() - m * 60000).toISOString(), pon = (c, f, k, v) => { c.filas[f][vm.runInContext('CONF_CAB_', c.X).indexOf(k)] = v; };
  const arma = (min, vence, extra) => { const c = caja({ ia: IA }); c.X.confTempLimpiar_ = c.X.confOfrecer_ = () => {}; c.X.conferencia_('juan', { que: 'trozo', id: 'k', texto: DICHO }); pon(c, 0, 'modo', 'reunion'); pon(c, 0, 'estado', 'cerrando'); pon(c, 0, 'actualizado', hace(min)); pon(c, 0, 'vence', vence); (extra || (() => {}))(c); return c; };
  const c = arma(25, ''); c.X.confCerrarViejas_(); ok(c.col(0, 'estado') === 'cerrada' && c.correos.length === 1, '9 · un cierre cortado hace más de 20 min se retoma y manda su correo: ' + c.col(0, 'estado'));
  c.X.confCerrarViejas_(); c.X.conferencia_('juan', { que: 'fin', id: 'k', texto: '' }); ok(c.correos.length === 1 && c.pend.length === 1, '9 · y no lo manda dos veces');
  const j = arma(5, ''); j.X.confCerrarViejas_(); ok(j.col(0, 'estado') === 'cerrando' && !j.correos.length, '9 · con menos de 20 min espera: puede seguir en curso');
  const e = arma(50, new Date(Date.now() + 60000).toISOString()); e.X.confCerrarViejas_(); ok(!e.correos.length, '9 · si las voces tardaron 45 min y el cierre acaba de empezar, tampoco se toca');
  const w = arma(50, '', (x) => { pon(x, 0, 'partes', 1); x.audio.push(['k', 0, 'a1', 'listo', '[parte 1 · 00:10] Persona 1: ' + DICHO, '']); }); w.X.confCerrarViejas_(); ok(/^\[parte 1/.test(w.col(0, 'texto')) && w.correos.length === 1, '9 · al retomarla usa las voces que ya estaban');
  const s = arma(600, ''); s.X.confCerrarViejas_(); ok(s.col(0, 'estado') === 'cerrada' && !s.ia.some((x) => x.m === 'm'), '9 · si lleva horas sin poder, se guarda sin volver a gastar en el resumen');
  const d = caja({ ia: IA }), X = d.X; X.conferencia_('juan', { que: 'trozo', id: 'k', texto: DICHO }); pon(d, 0, 'modo', 'reunion'); const una = X.confFila_('k'), otra = X.confFila_('k'); X.confCerrar_(una, d.JUAN); X.confCerrar_(otra, d.JUAN);
  ok(d.correos.length === 1 && d.pend.length === 1, '9 · dos cierres a la vez: la cierra uno, un solo correo: ' + d.correos.length);
});

/* 10 */
intenta('10', () => {
  const c = caja({ ia: () => '{"titulo": SECRETO dicho en la reunión}' }), X = c.X; X.conferencia_('juan', { que: 'fin', id: 's', texto: DICHO });
  ok(c.borr.length === 1 && !/SECRETO|dicho/.test(c.borr.join()) && /SyntaxError/.test(c.borr[0]) && c.col(0, 'estado') === 'cerrada', '10 · si el resumen llega mal, el registro solo dice el tipo: ' + c.borr.join(' | ').slice(0, 60));
  const d = caja({ ia: IA }); d.X.proyFilas_ = () => []; d.X.pendAvisar_ = () => { throw new Error('SECRETO'); }; d.X.conferencia_('juan', { que: 'fin', id: 's', texto: DICHO });
  ok(d.borr.length === 1 && !/SECRETO/.test(d.borr.join()), '10 · y si falla el cierre, también');
});

/* 11 */
intenta('11', () => {
  const c = caja({ ia: IA }), X = c.X; X.conferencia_('juan', { que: 'fin', id: 'm', texto: DICHO });
  const mira = (o) => { Object.assign(X, { AGENTE_APP_: false, AGENTE_CANAL_: 'hub', AGENTE_CONV_: '', VOZID_FONDO_VOZ_: false }, o); return X.confBuscar_(c.JUAN, 'cotizacion', 5)[0]; }, con = (o) => (mira(o).momentos || []).length > 0; c.cache.vozweb_w = '1';
  ok(!con({ AGENTE_CANAL_: 'llamada', AGENTE_CONV_: 'tel' }) && mira({ AGENTE_CANAL_: 'llamada', AGENTE_CONV_: 'tel' }).resumen === IA.resumen, '11 · por teléfono, el resumen sí y los momentos textuales no');
  ok(!con({ AGENTE_CANAL_: 'segundo_plano', VOZID_FONDO_VOZ_: true }) && !con({ AGENTE_CANAL_: 'llamada' }), '11 · ni en lo que siguió de una llamada, ni si no se sabe de dónde llega');
  ok(['hub', 'app', 'whatsapp', 'calle', ''].every((k) => con({ AGENTE_CANAL_: k })) && con({ AGENTE_CANAL_: 'llamada', AGENTE_APP_: true, AGENTE_CONV_: 'w' }) && con({ AGENTE_CANAL_: 'llamada', AGENTE_CONV_: 'w' }), '11 · en el chat, la app y la voz del Hub, sí');
  const d = caja({ ia: () => 'nada' }); d.X.conferencia_('juan', { que: 'fin', id: 'm', texto: DICHO }); Object.assign(d.X, { AGENTE_CANAL_: 'llamada', AGENTE_CONV_: 'tel' }); ok(!/cotización/.test(JSON.stringify(d.X.confBuscar_(d.JUAN, 'cotizacion', 5))), '11 · una guardada sin resumir tampoco se lee por teléfono');
});

/* 12 */
intenta('12', () => {
  const c = caja({ ia: IA }), X = c.X; X.Utilities.formatDate = (d) => new Date(d).toISOString().slice(0, 10); X.confTempLimpiar_ = X.confOfrecer_ = () => {};
  X.conferencia_('juan', { que: 'trozo', id: 'v', texto: DICHO, inicio: '2026-11-03T16:00:00Z' }); const pon = (k, v) => { c.filas[0][vm.runInContext('CONF_CAB_', X).indexOf(k)] = v; };
  pon('modo', 'reunion'); pon('estado', 'cerrando'); pon('actualizado', '2026-11-03T17:00:00Z'); X.confCerrarViejas_();
  ok(c.col(0, 'estado') === 'cerrada' && c.col(0, 'titulo') === 'Reunión del 2026-11-03', '12 · una vieja se guarda con el día en que fue: ' + c.col(0, 'titulo'));
  ok(!c.correos.length && !c.pend.length && X.confBuscar_(c.JUAN, 'cotizacion', 5).length === 1, '12 · no manda correo ni tarjeta, y se encuentra al preguntar');
});

/* 13 */
intenta('13', () => {
  const c = caja({ ia: IA }), X = c.X; X.PARA_ALMA_CANAL_ = 'instruccion'; X.conferencia_('juan', { que: 'fin', id: 'p', texto: DICHO });
  const pide = (canal) => { X.AGENTE_CANAL_ = canal; return JSON.stringify(X.confHerr_(c.JUAN, { buscar: 'cotizacion' })); }, pub = pide('instruccion');
  ok(/en el chat/.test(pub) && !/reuniones"|sábanas|Marta|cotizaci/i.test(pub) && /sábanas/.test(pide('hub')), '13 · en un issue público dice que se vea en el chat, sin resumen ni frases; en el chat, sí');
  ok(/case 'buscar_reuniones': return confHerr_\(adm, inp\);/.test(fs.readFileSync(path.join(DIR, 'agente.js'), 'utf8')), '13 · y Alma pasa siempre por ahí');
});

/* 14 */
intenta('14', () => {
  const c = caja({ ia: IA }), X = c.X, hojas = []; const antes = X.hojaCrear_; X.hojaCrear_ = (n) => (n === 'ALMA_CORREOS' ? { appendRow: (r) => hojas.push(r) } : antes(n)); X.GmailApp.sendEmail = () => { throw new Error('SECRETO'); };
  X.conferencia_('juan', { que: 'trozo', id: 'e', texto: DICHO }); X.confCerrar_(X.confFila_('e'), c.JUAN, '[parte 1 · 00:10] Persona 1: ' + DICHO);
  ok(hojas.length === 1 && hojas[0].indexOf('error: Error') >= 0 && !/SECRETO/.test(JSON.stringify(hojas) + c.borr.join()), '14 · si el correo falla, solo queda el tipo de error');
});
console.log(fallo ? 'Falla' : 'OK'); process.exit(fallo);

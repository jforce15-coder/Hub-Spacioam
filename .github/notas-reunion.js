/* Notas de una reunión (Juan, 27-dic-2026; specs/2026-12-27-notas-de-reunion), con dobles: sin Google, sin IA y sin micrófono. Revisa:
   1. Qué frase las enciende y cuál no (js/notas-reunion.js; las mismas frases de alma-app Pruebas/NotasReunion).
   2. Una reunión la ve solo quien la grabó, y el correo solo sale si la grabó el principal.
   3. Lo que sigue por persona: ni dueño, ni «con», ni «para cuándo» que nadie dijo.
   4. «¿Qué quedamos con…?» trae el momento donde se dijo; sin acentos también encuentra.
   5. Una reunión larga no pierde su principio; el cierre repetido no se suma ni se resume dos veces; sin voz no queda nota vacía.
   6. Ofrecer tomar notas: una vez por evento con enlace, y nunca enciende nada.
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
  const hoja = { getLastRow: () => filas.length + 1, getLastColumn: () => 40, appendRow: (r) => filas.push(r.slice()),
    getRange: (f, c, n, m) => ({ getValues: () => Array.from({ length: n || 1 }, (_, i) => Array.from({ length: m || 1 }, (_, j) => (filas[f - 2 + i] || [])[c - 1 + j] ?? '')),
      setValue: (v) => { if (f > 1) filas[f - 2][c - 1] = v; }, setValues: (V) => { if (f > 1) V.forEach((r, i) => r.forEach((v, j) => { filas[f - 2 + i][c - 1 + j] = v; })); } }) };
  const JUAN = { email: 'principal@prueba.test', nombre: 'Principal', principal: true }, ANA = { email: 'otra@prueba.test', nombre: 'Otra' };
  const ctx = { console: { log() {}, error: (x) => borr.push(String(x)) }, JSON, String, Math, Array, Date, Number, RegExp, Object, isFinite,
    CFG: { TZ: 'America/Guatemala', MODELO_REDACTOR: 'm', MODELO_CLASIFICADOR: 'c' },
    CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => { cache[k] = String(v); }, remove: (k) => { delete cache[k]; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
    Utilities: { formatDate: (d, z, f) => (/\|/.test(f) ? '7|27|12|2026|10:00' : '27 dic'), computeDigest: (a, t) => Array.from(Buffer.from(require('crypto').createHash('md5').update(t).digest())), DigestAlgorithm: { MD5: 1 }, base64EncodeWebSafe: (b) => Buffer.from(b).toString('base64url') },
    Calendar: { Events: { list: () => { ctx.__lecturas = (ctx.__lecturas || 0) + 1; return { items: o.eventos || [] }; } } }, calendarioJuan_: () => ({ cal: { getId: () => 'cal' } }),
    hojaCrear_: () => hoja, candadoTomar_: () => () => {}, vozWebAdmin_: (s) => (s === 'ana' ? ANA : JUAN), adminsOp_: () => [JUAN, ANA], adminPorEmail_: (e) => (e === ANA.email ? ANA : JUAN), esAdminPrincipal_: (a) => !!a && !!a.principal,
    horaParaAlma_: (x) => String(x), proyFilas_: () => [], almaIdentidad_: () => 'Eres Alma.', areaOk_: () => true, areaDe_: () => ({ nombre: 'Propósito' }), AREAS_: [], claude_: (m, n, sys, txt) => { ia.push({ m, sys, txt }); return m === 'c' ? 'una' : JSON.stringify(o.ia || {}); },
    pendAvisar_: (a, t) => { pend.push([a.email, t]); return true; }, pendCrear_: (a, c, x) => pend.push([a.email, (x || {}).detalle]), avisoPoner_: (a, t, d, id, x) => avisos.push({ email: a.email, t, d, id, x }), proyLog_: () => {}, enviarCorreo_: (x) => correos.push(x), MailApp: { sendEmail: (x) => correos.push(x) }, Session: { getEffectiveUser: () => ({ getEmail: () => 'alma@prueba.test' }) }, GmailApp: { getAliases: () => [], sendEmail: (...x) => correos.push(x) } };
  vm.createContext(ctx); vm.runInContext(lee('apps-script/conferencia.js') || fs.readFileSync(path.join(DIR, 'conferencia.js'), 'utf8'), ctx);
  const hc = ctx.hojaConf_; ctx.hojaConf_ = () => { try { return hc(); } catch (e) { return hoja; } };
  const col = (f, k) => filas[f][vm.runInContext('CONF_CAB_', ctx).indexOf(k)];
  return { X: ctx, filas, cache, props, correos, pend, avisos, ia, borr, col, JUAN, ANA };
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
  ok(a.length === 1 && a[0][0] === c.ANA.email && !/Aprobar el gasto/.test(a[0][2]), '2 · lo que grabó otro administrador va a su propio correo, nunca al del principal'); ok(j.length === 1 && j[0][0] === 'juan@prueba.test' && /Marta: Mandar la cotización/.test(j[0][2]), '2 · lo que grabó el principal, al suyo');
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
console.log(fallo ? 'Falla' : 'OK'); process.exit(fallo);

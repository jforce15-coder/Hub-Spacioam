/* Tipo de solicitud y Vigilante de solicitudes (Juan, 5-dic-2026; apps-script/solicitudtipo.js y vigilantesolicitudes.js),
   con dobles: sin Google, sin Jev ni Anthropic de verdad. Revisa (pirámide: lo que una máquina puede ver):
   1. Un solo clasificador: solicitudTipo_ vive solo en solicitudtipo.js; el portero viejo (JEV_PREGUNTA_, jevPortero_) no
      vuelve; rapidoDecide_ y la respuesta rápida de la voz local (calleRapidaNucleo_) usan solicitudTipo_; fluidaDecide_
      no tiene reglas propias (usa el tipo o solicitudTipoReglas_).
   2. Jev se pregunta ANTES que las reglas: en rapidoDecide_ ninguna regla de verbos va antes de solicitudTipo_, y en
      solicitudTipo_ Jev va antes que las reglas. Con un Jev de mentira: dice búsqueda con un verbo de hacer → compuesta.
   3. La compuesta empieza buscando y nunca la cierra el modelo rápido (rapidoIntentar_).
   4. Las reglas de respaldo, con pedidos inventados (sin nombres ni unidades reales).
   5. El vigilante: junta solicitud y respuesta (tiempo), deja fuera Claudio, lee la respuesta del modelo, tapa datos
      personales en los ejemplos, propone tipos nuevos solo con suficientes casos; está conectado (robot, cada semana,
      IA_USO) y no toca ElevenLabs.
   6. El glosario tiene las palabras nuevas.
   node .github/solicitud-tipo.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const leer = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const cuerpo = (src, nombre) => { const i = src.indexOf('function ' + nombre + '('); if (i < 0) return ''; const j = src.indexOf('\nfunction ', i + 10); return src.slice(i, j < 0 ? undefined : j); };

const ST = leer('solicitudtipo.js'), RAP = leer('rapido.js'), VF = leer('vozfluida.js'), VS = leer('vigilantesolicitudes.js'), COD = leer('Código.js');

/* 1 · un solo clasificador */
const todos = fs.readdirSync(DIR).filter((f) => f.endsWith('.js'));
const definen = todos.filter((f) => /function solicitudTipo_\(|var SOLICITUD_PREGUNTA_/.test(leer(f)));
ok(definen.join() === 'solicitudtipo.js', '1 · solicitudTipo_ y su pregunta a Jev viven solo en solicitudtipo.js' + (definen.length !== 1 ? ': ' + definen.join(', ') : ''));
const viejo = todos.filter((f) => /JEV_PREGUNTA_|function jevPortero_|jevPortero_\(/.test(leer(f)));
ok(!viejo.length, '1 · el portero viejo (leer · hacer · otro) no vuelve: ' + (viejo.join(', ') || 'ninguno'));
const otraPregunta = todos.filter((f) => f !== 'solicitudtipo.js' && /criteria\s*:\s*\{[^}]*\b(?:busqueda|compuesta)\s*:/.test(leer(f)));
ok(!otraPregunta.length, '1 · ningún otro archivo le pregunta a Jev por búsqueda o compuesta' + (otraPregunta.length ? ': ' + otraPregunta.join(', ') : ''));
ok(/solicitudTipo_\(texto\)/.test(cuerpo(RAP, 'rapidoDecide_')), '1 · rapidoDecide_ usa solicitudTipo_');
ok(/solicitudTipo_\(texto\)[\s\S]{0,80}fluidaDecide_\(texto, sTipo\.tipo\)/.test(cuerpo(VF, 'calleRapidaNucleo_')), '1 · la respuesta rápida de la voz local decide con el tipo de solicitudTipo_');
const fd = cuerpo(VF, 'fluidaDecide_');
ok(/solicitudTipoReglas_\(p\)/.test(fd) && !/rapidoPideHacer_|VOZ_RAPIDO_HACER/.test(fd), '1 · fluidaDecide_ no tiene reglas de verbos propias');

/* 2 · Jev primero */
const rd = cuerpo(RAP, 'rapidoDecide_'), iTipo = rd.indexOf('solicitudTipo_(');
ok(!/VOZ_RAPIDO_HACER_RE_|VOZ_RAPIDO_HACER_EXTRA_RE_|rapidoPideHacer_|VOZ_RAPIDO_LEER_RE_/.test(rd.slice(0, iTipo)), '2 · en rapidoDecide_ ninguna regla de verbos decide antes de preguntarle a Jev');
ok(!/AGENTE_RAPIDO_\) return/.test(rd), '2 · rapidoDecide_ ya no se sale fuera de un turno de voz (vale en el chat y WhatsApp)');
const stt = cuerpo(ST, 'solicitudTipo_');
ok(stt.indexOf('solicitudJev_(') > 0 && stt.indexOf('solicitudJev_(') < stt.indexOf('solicitudTipoReglas_('), '2 · en solicitudTipo_ Jev va antes que las reglas');

/* Caja con dobles: rapido.js + solicitudtipo.js + vigilantesolicitudes.js */
function caja(jevGuion, props) {
  props = Object.assign({}, props || {}); const cache = {}, jevs = [], usos = [];
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, Error, Date, Buffer,
    CFG: { TZ: 'America/Guatemala', MODELO_REDACTOR: 'm-siempre', MODELO_CLASIFICADOR: 'm-barato' },
    Utilities: { DigestAlgorithm: { MD5: 'md5' }, computeDigest: (a, t) => Array.from(crypto.createHash('md5').update(String(t)).digest()), base64EncodeWebSafe: (b) => Buffer.from(b.map((x) => x & 255)).toString('base64url'),
      formatDate: () => '2026-12-05' },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: (k) => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: (k) => { delete cache[k]; } }) },
    registrarUso_: (u) => usos.push(u),
    uf_: (url, op) => {
      const c = JSON.parse(op.payload); jevs.push(c); const x = (jevGuion || []).shift() || { choice: 'busqueda', confianza: 0.95 };
      return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ model: 'jev-1.13.0', answers: { tipo: { type: 'choice', choice: x.choice, confidence: x.confianza } }, usage: { input_tokens: 100 } }) };
    },
    AGENTE_PERMITIDAS_: null, AGENTE_CANAL_: 'hub'
  };
  vm.createContext(ctx);
  ['rapido.js', 'solicitudtipo.js', 'vigilantesolicitudes.js'].forEach((f) => vm.runInContext(leer(f), ctx, { filename: f }));
  return { X: ctx, jevs, usos, cache, props };
}
{ const { X, jevs } = caja([{ choice: 'busqueda', confianza: 0.97 }], { JEV_KEY: 'llave-de-prueba-0123456789' });
  const r = X.solicitudTipo_('Mándale un mensaje al huésped que llega hoy');
  ok(jevs.length === 1 && r.por === 'jev' && r.tipo === 'compuesta' && r.red, '2 · Jev dijo búsqueda y hay un verbo de hacer: compuesta (la red va DESPUÉS de Jev): ' + JSON.stringify(r));
  const d = X.rapidoDecide_('Mándale un mensaje al huésped que llega hoy', {});
  ok(d.usar && d.modo === 'compuesta' && jevs.length === 1, '2 · y rapidoDecide_ no le vuelve a preguntar a Jev (una vez por solicitud)'); }
{ const { X, jevs, usos } = caja([{ choice: 'accion', confianza: 0.9 }], { JEV_KEY: 'llave-de-prueba-0123456789' });
  const d = X.rapidoDecide_('¿Quién sale mañana?', {});
  ok(jevs.length === 1 && !d.usar && d.tipo === 'accion' && d.portero === 'jev', '2 · lo que dice Jev manda aunque las reglas vean una pregunta (' + d.motivo + ')');
  ok(usos.length === 1 && usos[0].funcion === 'Solicitud · tipo (Jev)', '2 · IA_USO anota cada pregunta a Jev como «Solicitud · tipo (Jev)»'); }
{ const { X, jevs } = caja([], {});
  const r = X.solicitudTipo_('¿Quién llega hoy?');
  ok(!jevs.length && r.por === 'reglas' && r.tipo === 'busqueda' && /JEV_KEY/.test(r.error), '2 · sin llave: las reglas, sin llamar a Jev'); }
{ const { X } = caja([], {}); X.AGENTE_CANAL_ = 'segundo_plano';
  ok(!X.rapidoDecide_('¿Quién llega hoy?', {}).usar, '2 · en segundo plano no hay modo búsqueda'); }

/* 3 · la compuesta empieza buscando y nunca la cierra el rápido */
const ri = cuerpo(RAP, 'rapidoIntentar_');
ok(/compuesta \? RAPIDO_COMPUESTA_/.test(ri) && /if \(compuesta && fin !== null && !motivo\) \{ motivo = [^;]+; fin = null; \}/.test(ri), '3 · rapidoIntentar_: la fase 1 de la compuesta solo ubica y su respuesta nunca cierra el turno');
ok(/'busqueda' \? 'busqueda' : tipo === 'compuesta' \? 'compuesta' : 'completo'/.test(cuerpo(ST, 'solicitudModo_')), '3 · búsqueda → modo búsqueda; compuesta → búsqueda y luego el de siempre; lo demás, el de siempre');

/* 4 · las reglas de respaldo, con pedidos inventados */
{ const { X } = caja();
  const casos = [
    ['¿Quién llega hoy?', 'busqueda'], ['Busca la reserva que sale mañana', 'busqueda'], ['¿Cuál es el código de la puerta del 9901?', 'busqueda'], ['¿Ya contestó el huésped?', 'busqueda'],
    ['Mándale un mensaje al huésped que llega hoy', 'compuesta'], ['Avísale al 9901 que mañana cortan el agua', 'compuesta'], ['Cancela los mensajes programados de la reserva de mañana', 'compuesta'],
    ['Programa un recordatorio para el viernes a las 8', 'accion'], ['Guarda una nota: el 9901 no tiene plancha', 'accion'], ['Pon música', 'accion'], ['Ya pagué la luz', 'accion'],
    ['Gracias, buenas noches', 'charla'], ['Hola', 'charla']];
  casos.forEach(([p, t]) => { const r = X.solicitudTipoReglas_(p); ok(r === t, '4 · reglas: «' + p + '» → ' + t + (r !== t ? ' (salió ' + r + ')' : '')); }); }

/* 5 · el vigilante */
{ const { X } = caja();
  const t = (min) => new Date(Date.UTC(2026, 11, 1, 12, min)).toISOString();
  const filas = [
    { ts: t(0), usuario: 'p@x', de: 'yo', canal: 'hub', texto: '¿Quién llega hoy?' }, { ts: t(1), usuario: 'p@x', de: 'alma', canal: 'hub', texto: 'Llegan dos.' },
    { ts: t(5), usuario: 'p@x', de: 'yo', canal: 'claudio', texto: 'Arregla el botón' }, { ts: t(6), usuario: 'p@x', de: 'alma', canal: 'claudio', texto: 'Va.' },
    { ts: t(10), usuario: 'otro@x', de: 'yo', canal: 'hub', texto: 'De otro administrador' },
    { ts: t(20), usuario: 'p@x', de: 'yo', canal: 'whatsapp', texto: 'Mándale al huésped que llega hoy el código' }, { ts: t(40), usuario: 'p@x', de: 'alma', canal: 'whatsapp', texto: 'Listo.' },
    { ts: t(50), usuario: 'p@x', de: 'yo', canal: 'llamada', texto: 'ok' }];
  const l = X.vigSolDeFilas_(filas, 'p@x', t(-1), t(60), '');
  ok(l.length === 3 && l[0].s === 60 && l[1].s === null && l[2].s === null && l.every((x) => x.canal !== 'claudio'),
    '5 · junta cada solicitud con la respuesta de Alma (60 s), más de 10 min no cuenta, deja fuera Claudio y a otros administradores: ' + JSON.stringify(l.map((x) => [x.canal, x.s])));
  ok(X.vigSolDeFilas_(filas, 'p@x', t(-1), t(60), t(0)).length === 2, '5 · sigue desde el cursor (lo ya clasificado no se repite)');
  const r = X.vigSolLeerRespuesta_('```json\n{"r":[{"i":1,"t":"busqueda"},{"i":2,"t":"Compuesta"},{"i":3,"t":"otro","n":"Reporte semanal"},{"i":9,"t":"accion"}],"ejemplos":{"busqueda":"busca quién llega"}}\n```', 3);
  ok(r && r.r.length === 3 && r.r[1].t === 'compuesta' && r.r[2].t === 'otro' && r.r[2].n === 'reporte semanal', '5 · lee la respuesta del modelo (tipos conocidos y «otro» con nombre; fuera de rango no)');
  ok(X.vigSolLeerRespuesta_('no sé', 3) === null, '5 · si el modelo no contesta JSON, no avanza');
  const lim = X.vigSolLimpiar_('Escríbele a Ana del 9901 al correo ana@ejemplo.test');
  ok(!/Ana|9901|ana@/.test(lim) && /\[nombre\]/.test(lim) && /#/.test(lim), '5 · los ejemplos van sin nombres, cifras ni correos: «' + lim + '»');
  const e = X.vigSolNuevo_(30);
  X.vigSolSumar_(e, l, { r: [{ i: 1, t: 'busqueda' }, { i: 2, t: 'compuesta' }, { i: 3, t: 'otro', n: 'confirmacion' }], ejemplos: { busqueda: 'Busca quién llega al 9901', 'otro:confirmacion': 'confirma algo corto' } });
  const res = X.vigSolResumen_(e);
  ok(res.total === 3 && res.tipos.length === 3 && res.tipos.find((x) => x.tipo === 'busqueda').tiempo_prom_s === 60 && res.mas_tiempo === 'busqueda' && res.nuevos[0].nombre === 'confirmacion',
    '5 · el resumen: conteos, tiempo promedio, dónde se pierde más tiempo y los nombres nuevos');
  ok(!/9901/.test(JSON.stringify(res)), '5 · ni el resumen ni sus ejemplos llevan unidades');
  ok(X.vigSolPropuestas_({ tipos: [{ tipo: 'otro', pct: 2 }], nuevos: [{ nombre: 'a', solicitudes: 4 }] }).length === 0 &&
    X.vigSolPropuestas_({ tipos: [{ tipo: 'otro', pct: 2 }], nuevos: [{ nombre: 'a', solicitudes: 12 }] }).length === 1 &&
    X.vigSolPropuestas_({ tipos: [{ tipo: 'otro', pct: 15 }], nuevos: [{ nombre: 'a', solicitudes: 4 }] }).length === 1, '5 · propone un tipo nuevo solo con 10 o más casos, o si «otro» pasa del 10 %');
}
ok(/case 'solicitudes_tipos': return json_\(vigSolRobot_\(body\)\)/.test(COD), '5 · el robot lo corre y lo lee (solicitudes_tipos)');
ok(/try \{ vigSolSiToca_\(\); \}/.test(cuerpo(COD, 'aprender')), '5 · corre solo desde aprender() (cada hora sigue lo que quedó a medias; los domingos empieza la semana)');
ok(/vigSolClasificar_: 'Vigilante de solicitudes'/.test(COD), '5 · IA_USO lo anota como «Vigilante de solicitudes»');
ok(/origen: 'mejora'/.test(cuerpo(VS, 'vigSolCerrar_')) && /pendCrear_\(/.test(cuerpo(VS, 'vigSolCerrar_')), '5 · sus propuestas llegan a Pendientes como del equipo de mejora continua');
ok(![ST, VS].some((s) => /elevenlabs|ELEVENLABS/i.test(s)), '5 · no toca ElevenLabs');
ok(!/console\.[a-z]+\([^)]*jevKey_\(\)/.test(VS) && /jev_llave = !!jevKey_\(\)/.test(VS), '5 · del robot sale solo si la llave de Jev está (sí o no), nunca la llave');

/* 6 · glosario */
{ const g = fs.readFileSync(path.join(DIR, '..', 'docs', 'GLOSARIO.md'), 'utf8');
  ['Tipo de solicitud', 'Modo búsqueda', 'Solicitud compuesta', 'Vigilante de solicitudes'].forEach((w) => ok(g.indexOf('| **' + w + '** |') >= 0, '6 · el glosario define «' + w + '»')); }

if (fallo) process.exit(1);
console.log('OK: un solo clasificador de tipo, Jev primero, la compuesta empieza buscando y el vigilante mide sin datos personales');

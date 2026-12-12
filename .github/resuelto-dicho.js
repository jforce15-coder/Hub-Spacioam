/* Prueba de «ya se resolvió», dicho por Juan (apps-script/vigencia.js y sus enganches en voz.js y Código.js) con dobles: sin
   internet ni Google. Pasó el 9-dic-2026: en una llamada Juan dijo «con lo de Maribel ya se resolvió» y después le llegaron
   avisos de Maribel en la app y por WhatsApp. Revisa:
   1. qué frases dan algo por resuelto y qué nombre sacan (con mayúscula, o tras «lo de» en minúscula); «perfecto, ya se
      resolvió» sin nombre no anota nada;
   2. lo vivo que nombra a Maribel y nació antes ya no es vigente, con su motivo; lo de otra persona sí sigue;
   3. lo que nació después (un huésped que escribe de nuevo) sigue vigente; un aviso de la misma llamada (minutos después) no;
   4. pasados VIG_RESUELTO_DIAS_ días no cuenta;
   5. el enganche al colgar (voz.js) y en el chat (opProcesar_).
   Decisión 026 (docs/decisiones/026-resuelto-dicho-por-juan.md)
   node .github/resuelto-dicho.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

const props = {};
const ctx = {
  console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, Date,
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
  CacheService: { getScriptCache: () => ({ getAll: () => ({}), get: () => null, put() {} }) },
  Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10) }, CFG: { TZ: 'UTC' },
  PROM_DESPUES_: { factura: 1 }, PROM_CANCELADA_RX_: /cancel/i, promTipo_: () => '', promEsInterna_: () => false,
  promSinEstadiaVieja_: () => '', promConsultaVieja_: () => '', callePendDeAviso_: () => null, decFilas_: () => ({ filas: [] })
};
vm.createContext(ctx);
vm.runInContext(leer('vigencia.js'), ctx, { filename: 'vigencia.js' });
const X = ctx;

// 1. Frases.
const nom = t => JSON.stringify(X.vigResueltoNombres_(t));
ok(nom('Este, con lo de Maribel ya se resolvió.') === '["maribel"]', '1 · «con lo de Maribel ya se resolvió» → maribel (' + nom('Este, con lo de Maribel ya se resolvió.') + ')');
ok(nom('lo de maribel ya quedó resuelto') === '["maribel"]', '1 · en minúscula tras «lo de» también');
ok(nom('El caso de Brunelo 1808 ya está resuelto') === '["brunelo","1808"]', '1 · un lugar y su número');
ok(nom('Lo de Airbnb ya se resolvió') === '[]', '1 · una palabra que nombra a muchos casos (Airbnb) no cierra todo');
ok(nom('Perfecto, ya se resolvió.') === '[]' && nom('Lo de Javier lo tienes que mandar tú, no yo.') === '[]', '1 · sin nombre, o sin «ya se resolvió», nada');

// 2 a 4. Vigencia.
const T0 = Date.parse('2026-12-09T18:28:45Z');
X.vigResueltoAnotar_('Este, con lo de Maribel ya se resolvió.\nDe momento, sería solo eso.', 'llamada', T0);
const el = (texto, creada) => ({ fuente: 'pendiente', id: 'p' + creada, conv: '', texto, creada, viva: true, tipo: '' });
const v1 = X.vigente_(el('Maribel pregunta por la factura de su estadía', T0 - 3600000), { ahora: T0 + 60000 });
ok(!v1.vigente && /Maribel ya se resolvió/.test(v1.motivo) && /llamada/.test(v1.motivo), '2 · lo de Maribel de antes ya no es vigente: «' + v1.motivo + '»');
ok(X.vigente_(el('Javier pregunta por una reunión', T0 - 3600000), { ahora: T0 + 60000 }).vigente, '2 · lo de otra persona sigue');
ok(X.vigente_(el('Maribel escribió de nuevo: no funciona el agua caliente', T0 + 2 * 3600000), { ahora: T0 + 3 * 3600000 }).vigente, '3 · lo que Maribel escribe después sigue vigente');
const av = [{ id: 'a1', ts: T0 + 10 * 60000, texto: 'En la llamada mencionaste a Maribel: ¿qué necesitas?', origen: 'segundo_plano' },
  { id: 'a2', ts: T0 + 10 * 60000, texto: 'Javier escribió de nuevo', origen: 'huesped', conv: 'x' }];
const quedan = X.vigAvisos_(av, { ahora: T0 + 11 * 60000 }).map(a => a.id).join(',');
ok(quedan === 'a2', '3 · el aviso de Maribel que salió de esa misma llamada no se dice; el de Javier sí (' + quedan + ')');
ok(X.vigente_(el('Maribel pregunta por la factura', T0 - 3600000), { ahora: T0 + 4 * 86400000 }).vigente, '4 · pasados ' + X.VIG_RESUELTO_DIAS_ + ' días ya no cuenta');
ok(X.vigente_(el('Maribel pregunta por la factura', T0 - 3600000), { ahora: T0 + 60000, reabierto: true }).vigente, '4 · lo que Juan reabre sigue vigente');

// 5. Enganches.
ok(/vigResueltoAnotar_\(\(d\.transcript/.test(leer('voz.js')), '5 · al colgar (vozPostCall_) se anota lo que Juan dio por resuelto');
ok(/vigResueltoAnotar_\(texto, 'chat'\)/.test(leer('Código.js')), '5 · en el chat (opProcesar_) también');

if (fallo) { console.log('::error::«Ya se resolvió» dicho por Juan no cierra lo suyo (apps-script/vigencia.js)'); process.exit(1); }
console.log('OK «ya se resolvió» dicho por Juan');

/* La cola del audio de reuniones lee liviano (ronda de la API, 29-dic-2026; apps-script/conferencia.js), con dobles: sin Google
   ni Scribe. confAudioProcesar_ corre en cada vuelta de procesarCola y antes leía la hoja ALMA_CONF_AUDIO entera, con la columna
   texto (hasta 45 000 caracteres por parte, de todas las reuniones). Revisa:
   1. procesarCola transcribe las mismas partes pendientes (las 2 primeras) sin leer los textos de las demás;
   2. confTextoVoces_ junta las voces de UNA reunión en orden, sin leer el texto de las otras;
   3. con partes sin terminar espera (null), forzado junta lo que hay, y una reunión sin voces da vacío.
   4. si las filas se corren entre sus dos lecturas, espera (null) y nunca junta texto de otra reunión.
   La corre .github/guardia.js (ya está en estandares.yml).   node .github/conf-audio-liviano.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=apps-script/conferencia.js::' + m); fallo = 1; } };

function caja() {
  const filas = [], trans = [], leido = { textos: 0 };
  // 15 reuniones de 40 partes (600 filas); la última con sus 10 partes finales pendientes y una con «error» de vez en cuando
  for (let r = 0; r < 600; r++) filas.push(['m' + Math.floor(r / 40), (r * 7) % 40, 'a' + r, r >= 590 ? 'pendiente' : r % 17 === 3 ? 'error' : 'listo', r >= 590 ? '' : 'T' + r + ' ' + 'x'.repeat(5000), 'ts']);
  const sh = { getLastRow: () => filas.length + 1, getRange: (f, c, n, m) => ({
    getValues: () => Array.from({ length: n || 1 }, (_, i) => Array.from({ length: m || 1 }, (_, j) => { const v = filas[f - 2 + i][c - 1 + j]; if (c + j === 5) leido.textos++; return v; })),
    setValues: (V) => V.forEach((r, i) => r.forEach((v, j) => { filas[f - 2 + i][c - 1 + j] = v; })) }) };
  const X = { String, Number, Math, JSON, Array, Date, console: { error() {}, log() {} }, celdaSegura_: (x) => x, registrarUso_() {},
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'k' }) },
    DriveApp: { getFileById: (id) => { trans.push(id); return { getBlob: () => 1, setTrashed() {} }; } },
    uf_: () => ({ getResponseCode: () => 200, getContentText: () => '{"words":[{"text":"hola","start":1,"end":2,"speaker_id":"speaker_0"}]}' }) };
  vm.createContext(X); vm.runInContext(fs.readFileSync(path.join(DIR, 'conferencia.js'), 'utf8'), X); X.hojaConfA_ = () => sh;
  return { X, filas, trans, leido };
}
const intenta = (n, f) => { try { f(); } catch (e) { ok(false, n + ' · se cayó: ' + e.message); } };

intenta('1', () => {
  const c = caja(); c.X.confAudioProcesar_();
  ok(c.trans.join(' ') === 'a590 a591', '1 · transcribe las 2 primeras pendientes: ' + c.trans.join(' '));
  ok(c.filas[590][3] === 'listo' && /Persona 1: hola/.test(c.filas[590][4]) && c.filas[592][3] === 'pendiente', '1 · y deja su texto; la tercera espera a la otra vuelta');
  ok(c.leido.textos === 0, '1 · sin leer los textos de las demás partes (leyó ' + c.leido.textos + ')');
});
intenta('2', () => {
  const c = caja(), mias = c.filas.map((r, i) => ({ r, i })).filter((x) => x.r[0] === 'm3' && x.r[3] === 'listo').sort((a, b) => a.r[1] - b.r[1]);
  const t = c.X.confTextoVoces_('m3', 40, false);
  ok(t === mias.map((x) => x.r[4]).join('\n'), '2 · las voces de una reunión, en el orden de sus partes, sin las que dieron error');
  ok(c.leido.textos <= 40, '2 · solo lee el texto de esa reunión (leyó ' + c.leido.textos + ' de 600)');
});
intenta('3', () => {
  const c = caja();
  ok(c.X.confTextoVoces_('m14', 40, false) === null, '3 · con partes sin transcribir, espera');
  const f = c.X.confTextoVoces_('m14', 40, true); ok(/^T5[6-8]\d /.test(f) && f.split('\n').length >= 25, '3 · forzado, junta lo que ya hay');
  ok(c.X.confTextoVoces_('nadie', 1, true) === '', '3 · una reunión sin voces da vacío');
  /* 4 · si las filas se corren entre las dos lecturas, no junta texto de otra reunión */
  const d = caja(), sh = d.X.hojaConfA_(), gr = sh.getRange; let n = 0;
  d.X.hojaConfA_ = () => ({ getLastRow: sh.getLastRow, getRange: (f, col, a, b) => { if (col === 1 && b === 5 && !n++) d.filas.splice(0, 40); return gr(f, col, a, b); } });
  ok(d.X.confTextoVoces_('m3', 40, false) === null, '4 · filas corridas entre las dos lecturas: espera, sin texto de otra reunión');
});
process.exit(fallo);

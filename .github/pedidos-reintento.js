/* Pedidos a Claudio que no salieron (apps-script/paraclaude.js, 17-nov-2026): con dobles, sin Google ni internet.
   1. Sin cupo de Google, la nota dice la causa real (no «falta CLAUDE_RUTINA_TOKEN»).
   2. paraClaudeReintentar_ manda los «pendiente» de los últimos 10 días sin sesión; deja los viejos y los que ya salieron.
   3. Si Google sigue sin cupo, para en el primero y no cuenta el intento; otro error cuenta y a los 6 se deja.
   4. (28-nov) Sin acceso a GitHub (400 «repository access check failed»): igual que sin cupo, y la nota dice qué hacer.
   5. (22-dic) paraClaudeRelanzar_ devuelve a la espera los que quedaron en «fallo»; nunca lo respondido ni lo que está en marcha.
   node .github/pedidos-reintento.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const CANDADO_ = fs.readFileSync(path.join(DIR, 'candado.js'), 'utf8') + '\n';   // el candado único (apps-script/candado.js)
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const src = fs.readFileSync(path.join(DIR, 'paraclaude.js'), 'utf8');
const sacar = n => { const m = new RegExp('\\nfunction ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + n); return m[0]; };
const varDe = n => { const m = new RegExp('\\nvar ' + n + '[^\\n]*').exec(src); if (!m) throw new Error('no encontré ' + n); return m[0]; };
const CAB = ['id', 'fecha', 'quien', 'app', 'tipo', 'prioridad', 'titulo', 'detalle', 'estado', 'issue', 'sesion', 'respuesta', 'llave', 'simple', 'chat', 'micro', 'nivel', 'lector', 'fecha_lector'];

function caja(filas, disparo, props) {
  props = Object.assign({ CLAUDE_RUTINA_TOKEN: 't', GITHUB_TOKEN: 'g' }, props || {});
  const disparos = [], celdas = {};
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, JSON, Date, Number, String, Object, Math,
    PARA_CLAUDE_CAB_: CAB, HUB_EXEC_DEF_: 'https://hub', MICRO_RESPONDER_: 'responde', MICRO_ESTADOS_: { trabajo: 'en trabajo' },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    Utilities: { getUuid: () => 'a-b' },
    paraClaudeHoja_: () => ({ getLastRow: () => filas.length + 1, getRange: (f, c, nf, nc) => nf ? { getValues: () => filas.map(r => CAB.map(k => r[k] || '')) } : { setValue: v => { celdas[f + ':' + CAB[c - 1]] = v; } } }),
    paraClaudeHuella_: x => 'h' + x.length, paraClaudeIssue_: () => 'https://github.com/x/y/issues/9', claudeNivel_: x => x || 'complejo',
    microLeer_: () => null, bibliotecaParaClaude_: () => '', claudioEnEspera_: e => /^en espera:/.test(String(e || '')),   // apps-script/claudiodonde.js
    paraClaudeDisparar_: (p) => { disparos.push(p); return disparo(disparos.length); }
  };
  vm.createContext(ctx);
  vm.runInContext(CANDADO_ + [varDe('PC_REINTENTO_H_'), sacar('paraClaudeSinCupo_'), sacar('paraClaudeNotaFallo_'), sacar('paraClaudeReintentar_'), sacar('paraClaudeAEspera_'), sacar('paraClaudeRelanzar_')].join('\n'), ctx);
  return { ctx, disparos, celdas, props };
}
const ahora = Date.now(), h = x => 'pc' + (ahora - x * 3600000);
const filas = () => [
  { id: h(300), estado: 'pendiente', detalle: 'viejo' },
  { id: h(3), estado: 'pendiente', detalle: 'A' },
  { id: h(2), estado: 'con Claude', sesion: 'https://s', llave: 'x', detalle: 'ya salió' },
  { id: h(1), estado: 'pendiente', detalle: 'B' }
];
const SIN = 'Exception: Service invoked too many times for one day: urlfetch.';

let c = caja(filas(), () => ({ ok: true, url: 'https://sesion', nivel: 'complejo' }));
ok(/sin cupo/.test(c.ctx.paraClaudeNotaFallo_({ error: SIN }, '')) && !/CLAUDE_RUTINA_TOKEN/.test(c.ctx.paraClaudeNotaFallo_({ error: SIN }, '')), 'sin cupo: la nota dice la causa real');
ok(/falta CLAUDE_RUTINA_TOKEN/.test(c.ctx.paraClaudeNotaFallo_({ error: 'falta CLAUDE_RUTINA_TOKEN' }, '')), 'sin llave: lo dice como antes');
ok(/Sale solo/.test(c.ctx.paraClaudeNotaFallo_({ error: 'en espera: el plan está lleno' }, '')) && !/falló/.test(c.ctx.paraClaudeNotaFallo_({ error: 'en espera: el plan está lleno' }, '')), 'en espera: la nota no dice «falló» (Decisión 129)');
let r = c.ctx.paraClaudeReintentar_();
ok(r.enviados.length === 2 && c.disparos.map(d => d.instruccion.slice(0, 1)).join('') === 'AB', 'manda los dos recientes, del más viejo al más nuevo; no el de 300 h ni el que ya salió');
ok(c.celdas['3:estado'] === 'con Claude' && c.celdas['3:sesion'] === 'https://sesion' && c.celdas['3:issue'], 'la fila queda «con Claude», con su sesión y su issue');

c = caja(filas(), () => ({ ok: false, error: SIN }));
r = c.ctx.paraClaudeReintentar_();
ok(r.sin_cupo && c.disparos.length === 1 && !JSON.parse(c.props.PC_REINTENTOS)[h(3)], 'sin cupo: para en el primero y no cuenta el intento');

c = caja(filas(), () => ({ ok: false, error: 'Claudio respondió 500' }));
for (let i = 0; i < 7; i++) r = c.ctx.paraClaudeReintentar_();
ok(c.disparos.length === 12 && r.dejados.length === 2, 'otro error: cuenta y a los 6 intentos se deja');

const ACC = 'Claudio respondió 400 (GitHub repository access check failed. Either you don\'t have access to this repository, it isn\'t included in the Claude )';
c = caja(filas(), () => ({ ok: false, error: ACC }));
for (let i = 0; i < 7; i++) r = c.ctx.paraClaudeReintentar_();
ok(r.sin_acceso && c.disparos.length === 7 && !r.dejados.length && !JSON.parse(c.props.PC_REINTENTOS)[h(3)], 'sin acceso a GitHub: uno por hora, para en el primero, no cuenta el intento ni deja el pedido');
ok(/perdió el acceso/.test(c.ctx.paraClaudeNotaFallo_({ error: ACC }, '')) && /connect-github/.test(c.ctx.paraClaudeNotaFallo_({ error: ACC }, '')), 'sin acceso a GitHub: la nota dice la causa y qué hacer');
c = caja(filas(), () => ({ ok: false, error: 'en espera: el plan de Claude Code está lleno y el tope del mes de la API también' }));
for (let i = 0; i < 7; i++) r = c.ctx.paraClaudeReintentar_();
ok(r.en_espera && c.disparos.length === 7 && !JSON.parse(c.props.PC_REINTENTOS || '{}')[h(3)], 'en espera (ni el plan ni la API, Decisión 129): para en el primero y no gasta intentos');
c = caja(filas(), () => ({ ok: true }), { CLAUDE_RUTINA_TOKEN: null });
ok(c.ctx.paraClaudeReintentar_().enviados.length === 0 && c.disparos.length === 0, 'sin la llave de Claudio no intenta nada');
/* 5. Los que quedaron en «fallo» vuelven a la espera y salen; lo respondido y lo que está en marcha no se toca. */
const caidas = () => [
  { id: h(90), estado: 'fallo', sesion: 'https://s', llave: 'x', respuesta: 'No se pudo', detalle: 'C' },
  { id: h(80), estado: 'PR listo', sesion: 'https://s', respuesta: 'Listo', detalle: 'D' },
  { id: h(30), estado: 'con Claude', sesion: 'https://s', llave: 'x', detalle: 'E' },
  { id: h(2), estado: 'con Claude', sesion: 'https://s', llave: 'x', detalle: 'F' }
];
const ids = caidas().map(f => f.id);
c = caja(caidas(), () => ({ ok: true }));
r = c.ctx.paraClaudeRelanzar_({ ids });
ok(r.ensayo && r.en_espera.length === 2 && !Object.keys(c.celdas).length, 'relanzar: el ensayo dice cuáles y no escribe nada');
r = c.ctx.paraClaudeRelanzar_({ ids, ensayo: false });
ok(r.en_espera.join() === [ids[0], ids[2]].join() && r.dejados.join() === [ids[1], ids[3]].join(), 'relanzar: el caído y el mudo de más de 24 h; nunca lo respondido ni lo que está en marcha');
ok(c.celdas['2:estado'] === 'pendiente' && c.celdas['2:sesion'] === '' && c.celdas['2:llave'] === '' && c.celdas['2:respuesta'] === '' && !c.celdas['3:estado'] && !c.celdas['5:estado'], 'relanzar: queda «pendiente», sin sesión ni llave vieja');
c = caja([{ id: h(90), estado: 'pendiente', detalle: 'C' }], () => ({ ok: true }));
ok(c.ctx.paraClaudeReintentar_().enviados.length === 1, 'un pedido de hace casi 4 días que esperó el límite semanal sale solo');
ok(c.ctx.paraClaudeRelanzar_({}).ok === false, 'relanzar sin ids se niega');
process.exit(fallo);

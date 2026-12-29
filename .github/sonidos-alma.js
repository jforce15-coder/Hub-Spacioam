/* Sonidos de Alma (Hub specs/2026-12-18-sonidos-de-alma; familia C · Madera tibia, elegida por Juan el 18-dic-2026).
   Decisión 158 (docs/decisiones/158-sonidos-de-alma.md). Revisa, sin red:
   1. Los 9 WAV de assets/alma/sonidos/ son los que hace tools/sonidos-de-alma.py: 48 kHz mono 16 bits, los de barra
      duran menos de 0,3 s (spec R-02) y el generador pasa su --revisar.
   2. Una sola puerta (spec R-01): ningún archivo de js/ fuera de js/sa-nav.js nombra un sonido de barra; todos llaman a
      SANav.sonido(momento).
   2c. El motor propio (Decisión 244 (docs/decisiones/244-motor-propio.md)) pide su audio a la puerta, SANav.sonidoMotor: null en los mismos
      casos en que la puerta calla, 0,25 s después de un sonido de barra y siempre dentro de la app.
   3. Las reglas de calma de la puerta (sonidoAlma en js/sa-nav.js), corridas con dobles: el mismo en 2,5 s calla, otro
      de barra en 0,25 s calla, con llamada o la página al fondo calla, un momento desconocido no suena, y dentro de la app
      se lo pasa a la app con «alma-» delante.
     node .github/sonidos-alma.js */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const raiz = path.join(__dirname, '..');
const BARRA = ['isla-abre', 'isla-cierra', 'arriba-crece', 'arriba-encoge', 'abajo-abre', 'abajo-cierra', 'clave'];
const fallas = [];
const falla = (m) => fallas.push(m);

// 1 · los archivos
for (const n of ['inicio', 'fin'].concat(BARRA)) {
  const f = path.join(raiz, 'assets/alma/sonidos/alma-' + n + '.wav');
  if (!fs.existsSync(f)) { falla(`falta assets/alma/sonidos/alma-${n}.wav: corre python3 tools/sonidos-de-alma.py`); continue; }
  const b = fs.readFileSync(f);
  const sr = b.readUInt32LE(24), ch = b.readUInt16LE(22), bits = b.readUInt16LE(34);
  if (sr !== 48000 || ch !== 1 || bits !== 16) falla(`alma-${n}.wav no es 48 kHz mono 16 bits: vuelve a generarlo con tools/sonidos-de-alma.py`);
  let i = 12, datos = 0;
  while (i + 8 <= b.length) { const id = b.toString('ascii', i, i + 4), t = b.readUInt32LE(i + 4); if (id === 'data') { datos = t; break; } i += 8 + t + (t & 1); }
  const dur = datos / (48000 * 2);
  if (BARRA.includes(n) && dur >= 0.3) falla(`alma-${n}.wav dura ${dur.toFixed(2)} s: un sonido de barra dura menos de 0,3 s; acórtalo en tools/sonidos-de-alma.py`);
}
try { cp.execFileSync('python3', [path.join(raiz, 'tools/sonidos-de-alma.py'), '--revisar'], { stdio: 'pipe' }); }
catch (e) { falla('tools/sonidos-de-alma.py --revisar falló:\n' + String(e.stdout || e.message)); }
// los archivos del repo son, byte a byte, los que hace hoy el generador (si cambias el .py, vuelve a generarlos)
try {
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'sonidos-'));
  cp.execFileSync('python3', [path.join(raiz, 'tools/sonidos-de-alma.py'), '--solo', tmp], { stdio: 'pipe' });
  for (const f of fs.readdirSync(tmp)) {
    const repo = path.join(raiz, 'assets/alma/sonidos', f);
    if (!fs.existsSync(repo) || !fs.readFileSync(repo).equals(fs.readFileSync(path.join(tmp, f))))
      falla(`assets/alma/sonidos/${f} no es el que hace tools/sonidos-de-alma.py: corre python3 tools/sonidos-de-alma.py (y --app ../alma-app para la app)`);
  }
} catch (e) { falla('no pude correr tools/sonidos-de-alma.py: ' + e.message); }

// 2 · una sola puerta
const re = new RegExp('alma-(' + BARRA.join('|') + ')\\.(wav|m4a|mp3)');
const mirar = [];
for (const dir of ['js', 'alma', 'ds']) {
  const abs = path.join(raiz, dir); if (!fs.existsSync(abs)) continue;
  (function rec(a, rel) { for (const e of fs.readdirSync(a, { withFileTypes: true })) {
    if (e.name === 'node_modules') continue;
    if (e.isDirectory()) rec(path.join(a, e.name), rel + '/' + e.name);
    else if (/\.(js|html)$/.test(e.name)) mirar.push(rel + '/' + e.name);
  } })(abs, dir);
}
for (const f of mirar) {
  if (f === 'js/sa-nav.js') continue;
  const s = fs.readFileSync(path.join(raiz, f), 'utf8');
  if (re.test(s)) falla(`${f} toca un sonido de barra («${s.match(re)[0]}»): usa SANav.sonido("${s.match(re)[1]}"), la única puerta`);
}

// 2b · la isla no suena con un paso de Los 4 (Marta, Consejo 22-dic-2026: unas 3 veces por minuto no es «importante»)
const isla = fs.readFileSync(path.join(raiz, 'js/alma-isla.js'), 'utf8');
if (!/S\.sono = a\.tipo !== "paso"; if \(S\.sono\) sonar\("isla-abre"\)/.test(isla) || !/if \(S\.sono\) sonar\("isla-cierra"\)/.test(isla))
  falla('js/alma-isla.js: la isla suena solo con un aviso que importa (no con tipo «paso») y cierra solo si abrió con sonido (S.sono)');

// 3 · las reglas, con dobles
const nav = fs.readFileSync(path.join(raiz, 'js/sa-nav.js'), 'utf8');
const CIERRE = '    } catch (x) { return false; }\n  }\n';
const ini = nav.indexOf('  var SND = {'), fin = nav.indexOf(CIERRE, nav.indexOf('function sonidoAlma(', ini));
async function reglas() {
  if (ini < 0 || fin < 0) { falla('js/sa-nav.js: no encuentro la puerta sonidoAlma (var SND … function sonidoAlma): es la única puerta de los Sonidos de Alma'); return; }
  const codigo = nav.slice(ini, fin + CIERRE.length) + '\nreturn { sonar: sonidoAlma, motor: sonidoMotor, campana: function () { SND.campana = Date.now(); } };';
  const probar = (nombre, ok) => { if (!ok) falla('regla de la puerta: ' + nombre); };
  const armar = (enApp, ua) => {
    const T = { ahora: 100000, mandados: [], tocados: [], toque: null };
    const clases = new Set();
    const attrs = new Set();
    const d = { hidden: false, documentElement: { classList: { contains: (c) => clases.has(c) }, hasAttribute: (a) => attrs.has(a) },
      addEventListener: (ev, f) => { if (ev === 'pointerdown') T.toque = f; if (ev === 'visibilitychange') T.vuelve = f; } };
    function AudioContext() { this.state = 'running'; this.destination = {};
      this.decodeAudioData = (b, ok) => ok({ m: b.m });
      this.createBufferSource = () => ({ connect() {}, start() { T.tocados.push(this.buffer.m); } }); }
    T.reloj = 5000;
    const w = { performance: { now: () => T.reloj }, AudioContext, navigator: { userAgent: ua || 'Mozilla/5.0 (Macintosh)', platform: 'MacIntel', maxTouchPoints: 0 } };
    if (enApp) w.webkit = { messageHandlers: { alma: { postMessage: (m) => T.mandados.push(m) } } };
    const fetch = (u) => Promise.resolve({ ok: true, arrayBuffer: () => ({ m: u.replace(/^.*alma-|\.wav$/g, '') }) });
    const AL = { on: false, min: false, sesTok: '' };
    const DateD = { now: () => T.ahora };
    const p = new Function('w', 'd', 'AL', 'Date', 'performance', 'fetch', codigo)(w, d, AL, DateD, w.performance, fetch);
    return { fn: p.sonar, motor: p.motor, campana: p.campana, T, d, AL, clases, attrs };
  };
  const espera = () => new Promise((r) => setImmediate(r));
  let x = armar(false);
  probar('fuera de la app, antes del primer toque, calla (Safari no deja sonar sin un toque)', x.fn('isla-abre') === false);
  probar('fuera de la app escucha el primer toque', typeof x.T.toque === 'function');
  x.T.toque(); await espera(); await espera();
  probar('el primero suena', x.fn('isla-abre') === true && x.T.tocados.join() === 'isla-abre');
  x.T.ahora += 1000; probar('el mismo en menos de 2,5 s calla', x.fn('isla-abre') === false);
  x.T.ahora += 100; probar('otro de barra en menos de 0,25 s calla', x.fn('clave') === true && x.fn('arriba-crece') === false);
  x.T.ahora += 3000; probar('pasado el tiempo vuelve a sonar', x.fn('arriba-crece') === true);
  x.T.ahora += 3000; x.fn('isla-cierra'); x.T.ahora += 600; probar('avisos en tanda: la isla no vuelve a abrir enseguida', x.fn('isla-abre') === false);
  x.T.ahora += 3000; x.AL.on = true; probar('con la llamada calla', x.fn('abajo-abre') === false);
  x.AL.on = false; x.AL.sesTok = 't'; probar('con la llamada del chat calla', x.fn('abajo-abre') === false);
  x.AL.sesTok = ''; x.campana(); x.T.ahora += 500; probar('junto a la campana de inicio o fin calla', x.fn('abajo-abre') === false);
  x.T.ahora += 3000; x.d.hidden = true; probar('con la página al fondo calla', x.fn('abajo-abre') === false);
  x.d.hidden = false; x.clases.add('sa-calma'); probar('en Modo calma calla', x.fn('abajo-abre') === false);
  x.clases.delete('sa-calma'); x.attrs.add('data-calma'); probar('con data-calma calla', x.fn('abajo-abre') === false);
  x.attrs.delete('data-calma'); x.T.vuelve(); x.T.ahora += 1000; probar('al volver del fondo calla un momento', x.fn('abajo-abre') === false);
  x.T.ahora += 3000; probar('un momento desconocido no suena', x.fn('inicio') === false && x.fn('cualquiera') === false);
  probar('y después sí suena', x.fn('abajo-abre') === true);
  x = armar(false); x.T.reloj = 1000; x.T.toque(); await espera(); await espera();
  probar('el inicio recién abre: nada suena', x.fn('clave') === false);
  x = armar(false, 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0)');
  x.T.toque(); await espera(); await espera();
  probar('en un Safari de iPhone sin sesión de audio «ambient» calla (no corta la música de otra app)', x.fn('clave') === false);
  /* los golpes del motor propio, por la misma puerta */
  x = armar(false); probar('motor: antes del primer toque, null', x.motor() === null);
  x.T.toque(); await espera(); await espera(); probar('motor: con la puerta abierta presta su audio', !!x.motor() && x.motor().state === 'running');
  probar('motor: justo después de un sonido de barra calla', x.fn('clave') === true && x.motor() === null);
  x.T.ahora += 300; probar('motor: 0,25 s después vuelve', !!x.motor()); probar('motor: pedir el audio no calla a las barras', x.fn('arriba-crece') === true); x.T.ahora += 3000;
  for (const [n, pon, quita] of [['con la llamada', () => { x.AL.on = true; }, () => { x.AL.on = false; }], ['con la llamada minimizada', () => { x.AL.min = true; }, () => { x.AL.min = false; }],
    ['con la llamada del chat', () => { x.AL.sesTok = 't'; }, () => { x.AL.sesTok = ''; }], ['con la página al fondo', () => { x.d.hidden = true; }, () => { x.d.hidden = false; }],
    ['en Modo calma', () => { x.clases.add('sa-calma'); }, () => { x.clases.delete('sa-calma'); }], ['con data-calma', () => { x.attrs.add('data-calma'); }, () => { x.attrs.delete('data-calma'); }],
    ['junto a la campana', () => x.campana(), () => { x.T.ahora += 900; }], ['al volver del fondo', () => x.T.vuelve(), () => { x.T.ahora += 3100; }]]) {
    pon(); const callo = x.motor() === null; quita(); probar('motor: ' + n + ' calla, y después vuelve', callo && !!x.motor());
  }
  x = armar(true); probar('motor: dentro de la app calla (decide SonidosReglas)', x.motor() === null);
  x = armar(true);
  probar('dentro de la app se lo pasa a la app', x.fn('clave') === true && x.T.tocados.length === 0 && x.T.toque === null &&
    x.T.mandados.length === 1 && x.T.mandados[0].accion === 'voz' && x.T.mandados[0].que === 'sonido' && x.T.mandados[0].n === 'alma-clave');
}

reglas().then(() => {
if (fallas.length) { for (const f of fallas) console.log('::error::Sonidos de Alma: ' + f); process.exit(1); }
console.log('✓ Sonidos de Alma: 9 sonidos, una sola puerta y sus reglas de calma');
});

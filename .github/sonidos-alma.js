/* Sonidos de Alma (Hub specs/2026-12-18-sonidos-de-alma; familia C · Madera tibia, elegida por Juan el 18-dic-2026).
   Decisión 154 (docs/decisiones/154-sonidos-de-alma.md). Revisa, sin red:
   1. Los 9 WAV de assets/alma/sonidos/ son los que hace tools/sonidos-de-alma.py: 48 kHz mono 16 bits, los de barra
      duran menos de 0,3 s (spec R-02) y el generador pasa su --revisar.
   2. Una sola puerta (spec R-01): ningún archivo de js/ fuera de js/sa-nav.js nombra un sonido de barra; todos llaman a
      SANav.sonido(momento).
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

// 2 · una sola puerta
const re = new RegExp('alma-(' + BARRA.join('|') + ')\\b');
for (const f of fs.readdirSync(path.join(raiz, 'js'))) {
  if (!/\.js$/.test(f) || f === 'sa-nav.js') continue;
  const s = fs.readFileSync(path.join(raiz, 'js', f), 'utf8');
  if (re.test(s)) falla(`js/${f} nombra un sonido de barra («${s.match(re)[0]}»): usa SANav.sonido("${s.match(re)[1]}"), la única puerta`);
}

// 3 · las reglas, con dobles
const nav = fs.readFileSync(path.join(raiz, 'js/sa-nav.js'), 'utf8');
const ini = nav.indexOf('  var SND = {'), fin = nav.indexOf('    } catch (x) { return false; }\n  }\n', ini);
if (ini < 0 || fin < 0) falla('js/sa-nav.js: no encuentro la puerta sonidoAlma (var SND … function sonidoAlma): es la única puerta de los Sonidos de Alma');
else {
  const codigo = nav.slice(ini, fin + '    } catch (x) { return false; }\n  }\n'.length) + '\nreturn sonidoAlma;';
  const probar = (nombre, ok) => { if (!ok) falla('regla de la puerta: ' + nombre); };
  const armar = (enApp) => {
    const T = { ahora: 100000, mandados: [], tocados: [] };
    const clases = new Set();
    const d = { hidden: false, documentElement: { classList: { contains: (c) => clases.has(c) }, hasAttribute: () => false } };
    const w = { performance: { now: () => 5000 } };
    if (enApp) w.webkit = { messageHandlers: { alma: { postMessage: (m) => T.mandados.push(m) } } };
    const AL = { on: false, min: false };
    function Audio(u) { this.play = () => { T.tocados.push(u); return Promise.resolve(); }; }
    const DateD = { now: () => T.ahora };
    const fn = new Function('w', 'd', 'AL', 'Audio', 'Date', 'performance', codigo)(w, d, AL, Audio, DateD, w.performance);
    return { fn, T, d, AL, clases };
  };
  let x = armar(false);
  probar('el primero suena', x.fn('isla-abre') === true && x.T.tocados.length === 1 && /alma-isla-abre\.wav$/.test(x.T.tocados[0]));
  x.T.ahora += 1000; probar('el mismo en menos de 2,5 s calla', x.fn('isla-abre') === false);
  x.T.ahora += 100; probar('otro de barra en menos de 0,25 s calla', x.fn('isla-abre') === false && x.fn('clave') === true && x.fn('arriba-crece') === false);
  x.T.ahora += 3000; probar('pasado el tiempo vuelve a sonar', x.fn('isla-abre') === true);
  x.T.ahora += 3000; x.AL.on = true; probar('con la llamada calla', x.fn('abajo-abre') === false);
  x.AL.on = false; x.d.hidden = true; probar('con la página al fondo calla', x.fn('abajo-abre') === false);
  x.d.hidden = false; x.clases.add('sa-calma'); probar('en Modo calma calla', x.fn('abajo-abre') === false);
  x.clases.delete('sa-calma'); probar('un momento desconocido no suena', x.fn('inicio') === false && x.fn('cualquiera') === false);
  x = armar(true);
  probar('dentro de la app se lo pasa a la app', x.fn('clave') === true && x.T.tocados.length === 0 &&
    x.T.mandados.length === 1 && x.T.mandados[0].accion === 'voz' && x.T.mandados[0].que === 'sonido' && x.T.mandados[0].n === 'alma-clave');
}

if (fallas.length) { for (const f of fallas) console.log('::error::Sonidos de Alma: ' + f); process.exit(1); }
console.log('✓ Sonidos de Alma: 9 sonidos, una sola puerta y sus reglas de calma');

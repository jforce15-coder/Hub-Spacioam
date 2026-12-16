/* El menú siempre vuelve (Juan, 16-dic-2026, en el iPhone: «toda la barra se fue y se borró, y ya no volvió a aparecer la
   barra de abajo»). Decisión 068 (docs/decisiones/068-el-menu-siempre-vuelve.md). Sin navegador, en segundos:
   1. Esconder el menú de verdad mientras el títere lo dibuja (ini-inclina, ini-girando, tbo-inclina, tbo-girando) pasa SOLO
      por menuGuardar(clase, on) de js/alma-tablero.js: nadie más pone ni quita esas clases (ni con fu.inclina).
   2. menuGuardar arma la guardia con su propio reloj (setTimeout → guardiaMenu), que no depende del bucle del títere;
      guardiaMenu pregunta a menuVuelve y cierra el Giro que no terminó; al irse la página al fondo se suelta la inclinación.
   3. menuVuelve (pura) con casos: la pantalla que no gira o el sensor callado → «abre»; la tarea muerta, abrirse que no
      llega, la página al fondo o la clase sin títere → «suelta»; lo normal → «» (sigue).
   4. Los números de MV: cortos (el menú no puede quedarse escondido más de unos segundos).
   node .github/menu-siempre-vuelve.js [raíz]      node .github/menu-siempre-vuelve.js --prueba   (los casos que debe atrapar) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const PRUEBA = process.argv.includes('--prueba');
const R = process.argv.slice(2).find((a) => !a.startsWith('--')) || path.join(__dirname, '..');
const QUE = 'Decisión 068 (docs/decisiones/068-el-menu-siempre-vuelve.md)';
const CLASES = ['ini-inclina', 'ini-girando', 'tbo-inclina', 'tbo-girando'];

function fn(src, nombre) {   // la función entera: en una línea, o hasta su «}» con la sangría de la función
  const m = new RegExp('\\n  function ' + nombre + '\\([^)]*\\) \\{[^\\n]*\\}\\n').exec(src) || new RegExp('\\n  function ' + nombre + '\\([^)]*\\) \\{[^\\n]*\\n[\\s\\S]*?\\n  \\}\\n').exec(src); return m ? m[0] : ''; }

/* 1 · una sola función esconde y devuelve el menú */
function revisarUnaFuncion(tab, otros) {
  const err = [], mg = fn(tab, 'menuGuardar');
  if (!mg) return ['falta function menuGuardar(clase, on) en js/alma-tablero.js: esconder el menú de verdad (ini-inclina, ini-girando, tbo-inclina, tbo-girando) pasa solo por ahí. ' + QUE];
  const fuera = tab.replace(mg, '');
  const malo = /classList\.(add|remove|toggle)\([^)]*(ini-inclina|ini-girando|tbo-inclina|tbo-girando|fu\.inclina|\.inclina\b)/.exec(fuera);
  if (malo) err.push('js/alma-tablero.js: «' + malo[0] + '…» esconde o devuelve el menú por fuera de menuGuardar: usa menuGuardar(clase, on), que arma la guardia que siempre lo devuelve. ' + QUE);
  for (const [n, src] of otros) {
    const m = new RegExp('classList\\.(add|remove|toggle)\\([^)]*(' + CLASES.join('|') + ')').exec(src);
    if (m) err.push(n + ': «' + m[0] + '…» toca las clases del Giro: solo js/alma-tablero.js (menuGuardar) las pone y las quita. ' + QUE);
  }
  return err;
}
/* 2 · la guardia y el fondo */
function revisarGuardia(tab) {
  const err = [], mg = fn(tab, 'menuGuardar'), gm = fn(tab, 'guardiaMenu');
  if (!/setTimeout\(guardiaMenu, MV\.mira_ms\)/.test(mg)) err.push('menuGuardar(clase, true) arma la guardia con su propio reloj (setTimeout(guardiaMenu, MV.mira_ms)): si el bucle del títere se corta, la guardia igual corre. ' + QUE);
  if (!gm) return err.concat(['falta function guardiaMenu() en js/alma-tablero.js. ' + QUE]);
  if (!/menuVuelve\(ahora, \{/.test(gm) || !/r === "suelta"\) \{ inclinaSuelta\(\)/.test(gm) || !/r === "abre"\) \{[^}]*IN\.bloq = true; IN\.obj = 0;/.test(gm))
    err.push('guardiaMenu(): pregunta a menuVuelve y obedece («suelta» → inclinaSuelta(); «abre» → IN.bloq = true; IN.obj = 0 y la tarea que lo abre). ' + QUE);
  if (!/MG\.on\["ini-girando"\][\s\S]*?biGiroFin\(\); menuGuardar\("ini-girando", false\)/.test(gm) || !/MG\.on\["tbo-girando"\][\s\S]*?giroFin\(\); menuGuardar\("tbo-girando", false\)/.test(gm))
    err.push('guardiaMenu(): el Giro (del inicio y del Tablero) que no terminó en MV.giro_tope_ms, o que ya no tiene dueño, se cierra y el menú vuelve. ' + QUE);
  if (!/Object\.keys\(MG\.on\)\.length && !MG\.t\) MG\.t = setTimeout\(guardiaMenu, MV\.mira_ms\)/.test(gm)) err.push('guardiaMenu(): mientras haya una clase puesta, la guardia vuelve a mirar. ' + QUE);
  if (!/d\.addEventListener\("visibilitychange", function \(\) \{ if \(d\.hidden\) \{ inclinaSuelta\(\);/.test(tab) || !/w\.addEventListener\("pagehide", function \(\) \{ inclinaSuelta\(\);/.test(tab) || !/w\.addEventListener\("pageshow", guardiaYa\)/.test(tab))
    err.push('js/alma-tablero.js: al irse la página al fondo (visibilitychange, pagehide) la inclinación se suelta, y al volver (pageshow) la guardia mira. ' + QUE);
  if (!/if \(IN\.bloq\) \{ if \(IN\.p > 0\) \{ IN\.obj = 0; return; \} IN\.bloq = false; \}/.test(fn(tab, 'inclinaOye')))
    err.push('inclinaOye(): ya devuelto por la salida segura, el menú no se vuelve a guardar hasta que el aparato esté derecho (IN.bloq). ' + QUE);
  if (!/IN\.oido = performance\.now\(\)/.test(fn(tab, 'inclinaOye'))) err.push('inclinaOye(): anota cuándo habló el sensor (IN.oido): si se calla, el menú vuelve. ' + QUE);
  return err;
}
/* 3 · menuVuelve con casos */
function revisarDecide(tab) {
  const f = fn(tab, 'menuVuelve'); if (!f) return ['falta function menuVuelve(ahora, x, K) en js/alma-tablero.js. ' + QUE];
  const mv = /\n  var MV = (\{[^}]*\});/.exec(tab); if (!mv) return ['falta var MV = { silencio_ms, espera_ms, abre_ms, giro_tope_ms, mira_ms } en js/alma-tablero.js. ' + QUE];
  const cx = {}; try { vm.runInNewContext(f + '\nthis.f = menuVuelve; this.K = ' + mv[1] + ';', cx); } catch (e) { return ['menuVuelve() no corre: ' + e.message]; }
  const K = cx.K, err = [];
  if (!(K.silencio_ms > 0 && K.silencio_ms <= 1500)) err.push('MV.silencio_ms entre 1 y 1500: con el sensor callado el menú vuelve enseguida. ' + QUE);
  if (!(K.espera_ms > 0 && K.espera_ms <= 4000)) err.push('MV.espera_ms entre 1 y 4000: si la pantalla no gira (bloqueo de rotación), el menú vuelve en segundos. ' + QUE);
  if (!(K.abre_ms > 0 && K.abre_ms <= 3000)) err.push('MV.abre_ms entre 1 y 3000. ' + QUE);
  if (!(K.giro_tope_ms > 0 && K.giro_tope_ms <= 10000)) err.push('MV.giro_tope_ms entre 1 y 10000: un Giro cortado no deja el menú escondido. ' + QUE);
  const t = 100000, base = { titere: true, clase: true, oculta: false, corre: true, cuadro: t - 16, oido: t - 16, desde: t - 500, abre: 0 };
  [[{}, '', 'inclinado hace medio segundo, el sensor habla y la tarea corre: sigue'],
    [{ desde: t - K.espera_ms - 50 }, 'abre', 'inclinado más de MV.espera_ms sin que la pantalla gire (bloqueo de rotación): se abre'],
    [{ oido: t - K.silencio_ms - 50 }, 'abre', 'el sensor se calló (la app al fondo y de vuelta): se abre'],
    [{ cuadro: t - K.silencio_ms - 50 }, 'suelta', 'la tarea del títere dejó de correr (un error la cortó): se suelta'],
    [{ abre: t - K.abre_ms - 50, desde: t - 9000 }, 'suelta', 'se le pidió abrirse y no se abrió: se suelta'],
    [{ abre: t - 200, desde: t - 9000 }, '', 'abriéndose (con el acordeón al revés): sigue'],
    [{ oculta: true }, 'suelta', 'la página se fue al fondo: se suelta'],
    [{ titere: false }, 'suelta', 'la clase puesta sin títere (nadie dibuja el menú): se suelta'],
    [{ titere: false, clase: false }, '', 'nada guardado: nada que hacer']].forEach(([o, quiero, n]) => {
    const r = cx.f(t, Object.assign({}, base, o), K);
    if (r !== quiero) err.push(`menuVuelve: ${n} → debe dar «${quiero}» y dio «${r}». ${QUE}`);
  });
  return err;
}

function todo(tab, otros) { return [].concat(revisarUnaFuncion(tab, otros), revisarGuardia(tab), revisarDecide(tab)); }

const TAB = fs.readFileSync(path.join(R, 'js/alma-tablero.js'), 'utf8');
if (PRUEBA) {
  let mal = 0;
  const debe = (n, src, otros) => { const e = todo(src, otros || []); if (e.length) console.log('✓ atrapa: ' + n); else { console.log('::error::no atrapa: ' + n); mal = 1; } };
  debe('la inclinación esconde el menú por su cuenta (classList.add(fu.inclina))', TAB.replace('menuGuardar(fu.inclina, true);', 'd.documentElement.classList.add(fu.inclina);'));
  debe('el Giro del inicio quita su clase por su cuenta', TAB.replace('    menuGuardar("ini-girando", false);\n', '    d.documentElement.classList.remove("ini-girando");\n'));
  debe('otra página pone ini-girando', TAB, [['alma/inicio.html', 'document.documentElement.classList.add("ini-girando")']]);
  debe('menuGuardar sin guardia', TAB.replace('if (!MG.t) MG.t = setTimeout(guardiaMenu, MV.mira_ms); }', '}'));
  debe('la pantalla que no gira deja el menú guardado (sin espera_ms)', TAB.replace(' || ahora - x.desde > K.espera_ms)', ')'));
  debe('el sensor callado deja el menú guardado', TAB.replace('ahora - x.oido > K.silencio_ms || ', ''));
  debe('la tarea muerta deja el menú guardado', TAB.replace('    if (x.corre && ahora - x.cuadro > K.silencio_ms) return "suelta";', ''));
  debe('sin soltar al irse al fondo', TAB.replace('w.addEventListener("pagehide", function () { inclinaSuelta(); IN.corre = false; });', ''));
  debe('una espera de un minuto', TAB.replace('espera_ms: 2500', 'espera_ms: 60000'));
  debe('el Giro cortado no se cierra', TAB.replace('biGiroFin(); menuGuardar("ini-girando", false); biLugar(); biFoto();', 'biLugar();'));
  if (!mal) console.log('OK: la revisión atrapa los casos'); process.exit(mal);
}
const OTROS = [];
for (const dir of ['js', 'alma']) for (const f of fs.readdirSync(path.join(R, dir))) {
  if (!/\.(js|html)$/.test(f) || (dir === 'js' && f === 'alma-tablero.js')) continue;
  OTROS.push([dir + '/' + f, fs.readFileSync(path.join(R, dir, f), 'utf8')]);
}
const err = todo(TAB, OTROS);
err.forEach((e) => console.log('::error::' + e));
if (err.length) process.exit(1);
console.log('✓ el menú siempre vuelve: una sola función lo esconde (menuGuardar), con su guardia y su salida segura (' + QUE + ')');

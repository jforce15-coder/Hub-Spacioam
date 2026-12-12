/* El Giro del menú (Juan, 11-dic-2026: «Horizontal: la barra pasa a ser una columna vertical a la izquierda… la roca guarda el
   menú, se lo lleva y lo redespliega» y, sobre la A, «los movimientos que tenemos para el sleep mode… aquí debería ser lo
   mismo… aleatoriamente, cada vez que se gire»). Decisión 034 (docs/decisiones/034-giro-del-menu.md). Sin navegador, en segundos:
   1. disposicion(W, H) de js/alma-tablero.js: de pie la barra abajo, acostado la columna a la izquierda, en el teléfono, el
      iPad y la computadora (una sola función, que no mira el aparato).
   2. El CSS: acostado, el menú es una columna a la izquierda (left, de arriba abajo, «‹ Alma» arriba y la roca abajo); de pie,
      una barra abajo (top:auto, en fila, la roca a la izquierda), también en pantalla grande.
   3. El viaje: el Tablero le pide a la roca el Giro (SANav.escena con giro) y js/sa-nav.js lo hace con un movimiento de la
      siesta: rocaGiroCamino elige entre ROCA.siesta.caminos, al azar y nunca el mismo dos veces seguidas, y lo dibuja
      rocaSiestaCamino (ningún motor nuevo). Los números van en ROCA.giro (ds/tokens/roca.json).
   3b. La ida y la vuelta con el mismo movimiento (el modo vertical lleva la cuenta) y 5. el margen de inclinación (ROCA.giro.inclina).
   4. El menú se guarda y se despliega con SAMov.acordeon (ds/movimiento.js, Motion Insignia) y sus tokens; con «reducir
      movimiento» o con Alma ocupada no hay viaje.
   6. El menú del inicio (T6 y T7 de specs/2026-12-11-menu-unico, #1558): el menú único (SAMenu) en todos los aparatos; acostado,
      una columna a la izquierda; el Centro de mando fijo en su esquina; al girar, el menú se guarda en Alma, ELLA viaja a su
      lugar con un movimiento de la siesta (SANav.escena con giro: la vuelta con el de la ida) y lo vuelve a sacar; el mismo
      margen de inclinación.
   7. El Giro sin cortes (Decisión 037): la app avisa, cada bloque viaja desde donde estaba, «listo», el cielo de fondo.
   node .github/giro-menu.js [raíz]      node .github/giro-menu.js --prueba   (los casos que debe atrapar) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const PRUEBA = process.argv.includes('--prueba');
const R = process.argv.slice(2).find((a) => !a.startsWith('--')) || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const QUE = 'Decisión 034 (docs/decisiones/034-giro-del-menu.md)';

function fn(src, nombre) {   // la función entera: en una línea, o hasta su «}» con la sangría de la función
  const m = new RegExp('\\n  function ' + nombre + '\\([^)]*\\) \\{[^\\n]*\\}\\n').exec(src) || new RegExp('\\n  function ' + nombre + '\\([^)]*\\) \\{[^\\n]*\\n[\\s\\S]*?\\n  \\}\\n').exec(src); return m ? m[0] : ''; }
function regla(tab, sel) { const m = new RegExp('"' + sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}').exec(tab); return m ? m[1] : ''; }

/* 1 · la disposición */
function revisarDisposicion(tab) {
  const err = [], f = fn(tab, 'disposicion');
  if (!f) return ['falta function disposicion(W, H) en js/alma-tablero.js: de pie o acostado lo decide una sola función. ' + QUE];
  if (/userAgent|maxTouchPoints|navigator|cabe\(|\btel\b/.test(f)) return ['disposicion(W, H) no mira el aparato: de pie o acostado vale igual en el teléfono, el iPad y la computadora. ' + QUE];
  const cx = {}; try { vm.runInNewContext(f + '\nthis.d = disposicion;', cx); } catch (e) { return ['disposicion() no corre: ' + e.message]; }
  [[390, 844, 'abajo', 'teléfono de pie'], [844, 390, 'lado', 'teléfono acostado'], [1024, 1366, 'abajo', 'iPad de pie'], [1366, 1024, 'lado', 'iPad acostado'],
    [820, 1180, 'abajo', 'iPad chico de pie'], [1440, 900, 'lado', 'computadora'], [700, 1000, 'abajo', 'ventana de pie']].forEach(([W, H, e, n]) => {
    const r = cx.d(W, H); if (r !== e) err.push(`disposicion(${W}, ${H}) (${n}) debe ser «${e}» y dio «${r}»: acostado la columna a la izquierda, de pie la barra abajo. ${QUE}`);
  });
  return err;
}
/* 2 · el CSS de cada disposición */
function revisarCss(tab) {
  const err = [], base = regla(tab, '.tbo-rail'), telLado = regla(tab, '.tbo-tel.tbo-lado .tbo-rail'), granAbajo = regla(tab, '.tbo.tbo-abajo:not(.tbo-tel) .tbo-rail'), telAbajo = regla(tab, '.tbo-tel .tbo-rail');
  if (!/(^|;)left:/.test(base) || !/flex-direction:column/.test(base) || /(^|;)right:/.test(base)) err.push('.tbo-rail (pantalla grande acostada): una columna a la izquierda (left y flex-direction:column, sin right). ' + QUE);
  if (!telLado || !/(^|;)left:/.test(telLado) || !/right:auto/.test(telLado) || !/flex-direction:column-reverse/.test(telLado) || !/width:64px/.test(telLado))
    err.push('.tbo-tel.tbo-lado .tbo-rail (teléfono acostado): una columna de 64 a la izquierda (left, right:auto, flex-direction:column-reverse: la roca abajo, «‹ Alma» arriba). ' + QUE);
  if (!/flex-direction:column-reverse/.test(regla(tab, '.tbo-tel.tbo-lado .tbo-tira')) || !/overflow-y:auto/.test(regla(tab, '.tbo-tel.tbo-lado .tbo-tira')))
    err.push('.tbo-tel.tbo-lado .tbo-tira: los íconos de abajo hacia arriba (column-reverse) y se deslizan de arriba abajo (overflow-y:auto). ' + QUE);
  if (!/top:auto/.test(telAbajo) || !/flex-direction:row/.test(telAbajo)) err.push('.tbo-tel .tbo-rail (teléfono de pie): la barra abajo, en fila. ' + QUE);
  if (!granAbajo || !/top:auto/.test(granAbajo) || !/flex-direction:row/.test(granAbajo)) err.push('.tbo.tbo-abajo:not(.tbo-tel) .tbo-rail (pantalla grande de pie): la barra abajo, en fila, como en el teléfono. ' + QUE);
  if (!/"html\.tbo-girando \.tbo-rail,html\.tbo-inclina \.tbo-rail\{visibility:hidden\}"/.test(tab)) err.push('mientras gira, el menú de verdad no se ve (html.tbo-girando .tbo-rail{visibility:hidden}): lo dibuja el títere. ' + QUE);
  return err;
}
/* 3 · el viaje con la siesta */
function revisarViaje(tab, nav, roca) {
  const err = [], g = fn(tab, 'giro');
  if (!g) return ['falta function giro() en js/alma-tablero.js. ' + QUE];
  if (!/rocaAbajo\(\{ desde:/.test(g)) err.push('giro(): la roca viaja con rocaAbajo({ desde, espera, llega }) (SANav.escena con giro). ' + QUE);
  if (!/giro: true/.test(fn(tab, 'rocaAbajo'))) err.push('rocaAbajo(giro) le pide a la roca el Giro (SANav.escena({ …, giro: true })). ' + QUE);
  if (!/RM \|\|/.test(g) || !/SANav\.libre\(\)/.test(g)) err.push('giro(): con «reducir movimiento» (RM) o con Alma ocupada (SANav.libre) no hay viaje. ' + QUE);
  if (!/SAMov\.acordeon\(/.test(tab)) err.push('el menú se guarda y se despliega con SAMov.acordeon (ds/movimiento.js), no con un movimiento propio. ' + QUE);
  if (/requestAnimationFrame\(/.test(g) || /setInterval\(/.test(g)) err.push('giro() corre en el único bucle del Tablero (tarea), sin requestAnimationFrame ni setInterval propios. ' + QUE);
  const pg = fn(nav, 'piedraGiro'), ga = fn(nav, 'giroArmar');
  if (!pg || !/rocaGiroCamino\(GIRO\.antes, ST,/.test(pg)) err.push('js/sa-nav.js: piedraGiro elige el movimiento con rocaGiroCamino(GIRO.antes, ST, …) (ST = ROCA.siesta). ' + QUE);
  if (!ga || !/rocaSiestaCamino\(gg\.cam,/.test(ga)) err.push('js/sa-nav.js: el viaje del Giro lo dibuja rocaSiestaCamino (el de la siesta), no un motor nuevo. ' + QUE);
  if (!/ROCA\.giro/.test(ga) || !roca.giro || !(roca.giro.min_ms > 0) || !(roca.giro.max_ms >= roca.giro.min_ms)) err.push('los números del Giro van en ROCA.giro (min_ms, max_ms) de ds/tokens/roca.json. ' + QUE);
  if (!/if \(og && !RM && !AL\.on && !stoneDrag && !dragging\) return piedraGiro\(og, tn\);/.test(nav)) err.push('js/sa-nav.js escena(): el Giro solo sin «reducir movimiento», llamada ni arrastre (if (og && !RM && !AL.on && !stoneDrag && !dragging) return piedraGiro(og, tn);). ' + QUE);
  const f = fn(nav, 'rocaGiroCamino');
  if (!f) { err.push('falta function rocaGiroCamino(antes, T, azar) en js/sa-nav.js. ' + QUE); return err; }
  const cx = {}; vm.runInNewContext(f + '\nthis.f = rocaGiroCamino;', cx);
  const L = Object.keys((roca.siesta && roca.siesta.caminos) || {}), vistos = {}; let antes = null, repite = 0, fuera = 0, a = 12345;
  const azar = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
  let noVuelve = 0;   // la ida sortea uno distinto del anterior; la vuelta (a vertical) usa el de la ida
  for (let i = 0; i < 600; i++) { const vuelta = i % 2 === 1, c = cx.f(antes, roca.siesta, azar, vuelta); if (!vuelta && c === antes) repite++; if (vuelta && c !== antes) noVuelve++; if (L.indexOf(c) < 0) fuera++; vistos[c] = 1; antes = c; }
  if (noVuelve) err.push(`rocaGiroCamino: la vuelta a vertical no usó el movimiento de la ida ${noVuelve} veces (Juan: la ida y la vuelta con el mismo). ${QUE}`);
  if (!/vuelta: !T\.lado/.test(g)) err.push('giro(): la vuelta a vertical se avisa a la roca (rocaAbajo({ …, vuelta: !T.lado })) para que use el movimiento de la ida. ' + QUE);
  if (L.length < 2) err.push('ROCA.siesta.caminos necesita al menos 2 movimientos para que el Giro varíe');
  if (fuera) err.push(`rocaGiroCamino eligió ${fuera} veces algo que no es un movimiento de la siesta (${L.join(', ')}). ${QUE}`);
  if (repite) err.push(`rocaGiroCamino repitió en una ida el movimiento del giro anterior ${repite} veces. ${QUE}`);
  if (Object.keys(vistos).length !== L.length) err.push(`rocaGiroCamino no usa todos los movimientos de la siesta (usó ${Object.keys(vistos).join(', ')}). ${QUE}`);
  return err;
}
/* 5 · el margen de inclinación (Juan, 11-dic-2026: «un margen para inclinarlo sin que pase nada») */
function revisarInclina(tab, roca) {
  const err = [], K = roca.giro && roca.giro.inclina, f = fn(tab, 'inclinacion'), o = fn(tab, 'inclinaOye');
  if (!K || !(K.desde_grados > 0) || !(K.hasta_grados > K.desde_grados) || !(K.hasta_grados <= 60) || !(K.sigue > 0)) err.push('ROCA.giro.inclina: desde_grados > 0, hasta_grados mayor y a lo más 60 (iOS gira cerca de ahí), sigue > 0. ' + QUE);
  if (!f) return err.concat(['falta function inclinacion(x, y, acostada, plano) en js/alma-tablero.js. ' + QUE]);
  const cx = {}; vm.runInNewContext(f + '\nthis.f = inclinacion;', cx);
  const r = (x, y, a) => Math.round(cx.f(x, y, a, 4));
  if (r(0, -9.8, false) !== 0 || r(9.8, 0, false) !== 90 || r(-6.93, -6.93, false) !== 45 || r(0, 9.8, true) !== 90 || r(-9.8, 0, true) !== 0 || r(.5, .5, false) !== 0)
    err.push('inclinacion(): 0 derecho, 90 ya del otro lado, sin signo (iOS y Android), y acostado sobre la mesa no cuenta. ' + QUE);
  if (!o || !/desde_grados/.test(o) || !/hasta_grados/.test(o) || !/GI\.corre/.test(o) || !/RM/.test(o) || !/SANav\.libre\(\)/.test(o)) err.push('inclinaOye(): el menú se guarda entre desde_grados y hasta_grados, nunca con «reducir movimiento», con Alma ocupada ni durante un Giro. ' + QUE);
  if (!/requestPermission\(\)/.test(fn(tab, 'inclinaPide')) || !/inclinaPide\(\);/.test(fn(tab, 'abrir'))) err.push('el permiso del sensor (iOS) se pide con el toque que abre el Tablero (inclinaPide en abrir). ' + QUE);
  if (!/ya = inclinaSuelta\(FU_TAB\)/.test(fn(tab, 'giro'))) err.push('giro() sigue desde donde la inclinación dejó el menú (ya = inclinaSuelta(FU_TAB)). ' + QUE);
  return err;
}
/* 6 · el menú del inicio (T6 y T7 de specs/2026-12-11-menu-unico): el menú único en todos los aparatos; acostado, una columna
   a la izquierda; el Centro de mando fijo; al girar, el menú se guarda en Alma, ELLA viaja (SANav.escena con giro) y lo saca */
function cssRegla(t, sel) { const i = t.indexOf(sel + ' {'); if (i < 0) return ''; const j = t.indexOf('}', i); return t.slice(i + sel.length + 2, j); }
function revisarCasa(tab, ini, nav) {
  const err = [];
  const ar = fn(tab, 'biArranca'), bg = fn(tab, 'biGiro'), lu = fn(tab, 'biLugar'), fb = fn(tab, 'fotoBarra');
  if (!/SAMenu\.crear\(fr, \{/.test(ar) || /data-aparato/.test(ar)) err.push('biArranca(): el menú del inicio es SAMenu (el menú único), el mismo en el teléfono, el iPad y la computadora (sin mirar el papel del aparato). ' + QUE);
  if (/function (pliegue|biVidrio|biIr|biMueve|biEspera)\(/.test(tab)) err.push('js/alma-tablero.js: sin la barra plegada de antes (pliegue, biVidrio, biIr, biMueve, biEspera): el menú del inicio es SAMenu. ' + QUE);
  if (!/disposicion\(m\.W, m\.H\)/.test(lu) || !/\.eje\(BI\.lado \? "y" : "x", BI\.lado\)/.test(lu)) err.push('biLugar(): de pie o acostado lo dice disposicion(W, H), la misma función del Giro; acostado el menú es una columna que crece hacia arriba (eje y, invertido). ' + QUE);
  if (!/biAlma\(m\)/.test(fb) || /tb-b-pend/.test(fb)) err.push('fotoBarra(): el menú se guarda en Alma (su centro, biAlma) y el Centro de mando no entra (se queda en su esquina). ' + QUE);
  if (!/SANav\.escena\(\{ giro: true, desde: /.test(bg) || !/espera: true/.test(bg) || !/llega: function/.test(bg) || !/vuelta: !BI\.lado/.test(bg) || !/res\.suelta\(\)/.test(bg))
    err.push('biGiro(): es Alma la que viaja (SANav.escena({ giro: true, desde, espera: true, llega, vuelta: !BI.lado }): el movimiento de la siesta de la roca, la vuelta con el de la ida) y suelta() cuando el menú ya se guardó; nunca el botón Tablero. ' + QUE);
  if (!/RM \|\|/.test(bg) || !/SANav\.libre\(\)/.test(bg) || !/ya = inclinaSuelta\(FU_INI\)/.test(bg) || /requestAnimationFrame\(/.test(bg)) err.push('biGiro(): sin viaje con «reducir movimiento» o Alma ocupada; sigue desde la inclinación (ya = inclinaSuelta(FU_INI)); en el único bucle (tarea). ' + QUE);
  if (!/biInclinable\(\) \? FU_INI/.test(fn(tab, 'inclinaOye'))) err.push('inclinaOye(): el mismo margen de inclinación también guarda el menú del inicio (biInclinable() ? FU_INI). ' + QUE);
  const col = cssRegla(ini, 'html[data-ini-lado][data-tb="b"] .tb-barra');
  if (!/flex-direction: column-reverse/.test(col) || !/right: auto/.test(col)) err.push('alma/inicio.html: acostado (data-ini-lado) el menú es una columna a la izquierda que sube desde la esquina (column-reverse, right: auto), con el Centro de mando arriba. ' + QUE);
  const sueltas = (ini.match(/^\s*html\[data-ini-lado\][^{]*\{/gm) || []).filter((l) => !/\.tb-barra/.test(l));
  if (sueltas.length) err.push('alma/inicio.html: lo de acostado (data-ini-lado) es solo del menú de abajo (.tb-barra): ' + sueltas[0].trim() + ' ' + QUE);
  if (!/html:is\(\.ini-girando, \.ini-inclina\) \.tb-barra \.tb-apps \{ visibility: hidden; \}/.test(ini)) err.push('alma/inicio.html: mientras gira o se inclina, el menú de verdad no se ve (lo dibuja el títere) y el Centro de mando se queda. ' + QUE);
  return err;
}
/* 7 · el Giro sin cortes (Juan, 11-dic-2026, video del Tablero del teléfono: «hay un corte… y hay un gran flash… tiene que
   fluir»; Decisión 037 (docs/decisiones/037-giro-sin-cortes.md)): la app avisa (SAGiro.app) y la página, en el mismo cuadro,
   mueve cada bloque desde donde estaba (SAMov.flip, el resorte del acordeón, solo translate/rotate/scale) y avisa «listo»;
   nada se funde ni aparece de golpe; el fondo es el cielo de la fase (AlmaFondo.cielo → SAGiro.cielo). */
const Q37 = 'Decisión 037 (docs/decisiones/037-giro-sin-cortes.md)';
function revisarSinCortes(tab, mjs, fondo) {
  const err = [];
  if (!/w\.SAGiro = \{/.test(tab) || !/app: function \(o\)/.test(tab) || !/accion: "giro", que: "listo"/.test(tab) || !/accion: "giro", que: "sabe"/.test(tab))
    err.push('js/alma-tablero.js: SAGiro.app (el aviso de la app antes de girar), «sabe» al arrancar y «listo» cuando ya pintó el primer cuadro (la app quita la cubierta). ' + Q37);
  if (!/if \(gira \|\| GC\.espera\) tarea\(function \(\) \{ if \(gira\) contenidosGiro\(\); giroListo\(\); return false; \}\);/.test(tab))
    err.push('js/alma-tablero.js: al girar, los contenidos viajan en el mismo cuadro (tarea con contenidosGiro y giroListo en el resize). ' + Q37);
  if (!/SAMov\.flip\(f, \{ mapa: mapa, gira: dir \* 90/.test(fn(tab, 'contenidosGiro'))) err.push('contenidosGiro(): cada bloque sale de donde estaba en el vidrio y gira con el aparato (SAMov.flip con mapa y gira). ' + Q37);
  if (/tbo-girando \.tbo-pantallas\{animation/.test(tab)) err.push('js/alma-tablero.js: lo de adentro no se funde al girar (html.tbo-girando .tbo-pantallas sin animación): viaja con SAMov.flip. ' + Q37);
  const m = /\n    flip: function \(foto, opts\) \{[\s\S]*?\n    \},\n/.exec(mjs);
  if (!m) err.push('falta SAMov.flip(foto, opts) en ds/movimiento.js. ' + Q37);
  else {
    if (!/SAMov\.acordeon\(1\)/.test(m[0])) err.push('SAMov.flip usa el resorte del acordeón (SAMov.acordeon(1)), no uno propio. ' + Q37);
    if (/transform:|requestAnimationFrame/.test(m[0]) || !/translate:/.test(m[0]) || !/rotate:/.test(m[0])) err.push('SAMov.flip mueve solo translate, rotate y scale con Web Animations (sin pisar el transform ni bucle propio). ' + Q37);
    if (!/quieto\(\)/.test(m[0])) err.push('SAMov.flip respeta «reducir movimiento». ' + Q37);
  }
  if (!/function cielo\(\)/.test(fondo) || !/d\.body\.style\.backgroundColor = c/.test(fondo) || !/SAGiro\.cielo\(c\)/.test(fondo)) err.push('js/alma-fondo.js: el fondo detrás de las capas y el de la app son el cielo de la fase (cielo → body y SAGiro.cielo): nunca el lila de noche. ' + Q37);
  return err;
}
/* 4 · el acordeón */
function revisarAcordeon(mjs, tok) {
  const err = [], m = /\n    acordeon: function \(n\) \{[\s\S]*?\n    \},\n/.exec(mjs);
  if (!m) return ['falta SAMov.acordeon(n) en ds/movimiento.js (el menú que se guarda en la roca y se despliega). ' + QUE];
  ['--resorte-d', '--resorte-rebote', '--acordeon-escalon', '--acordeon-pasa'].forEach((t) => { if (m[0].indexOf('"' + t + '"') < 0) err.push('SAMov.acordeon lee ' + t + ' (token)'); });
  ['--resorte-rebote', '--acordeon-escalon', '--acordeon-pasa'].forEach((t) => { if (!new RegExp(t + '\\s*:').test(tok)) err.push('ds/tokens/motion.css define ' + t); });
  const cx = { w: {} }; vm.runInNewContext('var token = function (n, d) { return d; };\nthis.A = ({' + m[0].replace(/,\n$/, '\n') + '}).acordeon;', cx);
  const A = cx.A(5), g0 = A.en('guarda', 0), d0 = A.en('despliega', 0), gF = A.en('guarda', A.asienta * 3), dF = A.en('despliega', A.asienta * 3), g1 = A.en('guarda', 80);
  if (!(g0.p.every((p) => p === 1) && d0.p.every((p) => p === 0))) err.push('SAMov.acordeon: guardar empieza con todo afuera (1) y desplegar con todo adentro (0)');
  if (!(gF.p.every((p) => Math.abs(p) < .01) && dF.p.every((p) => Math.abs(p - 1) < .01))) err.push('SAMov.acordeon: al final todo queda guardado (0) o desplegado (1)');
  if (!(g1.p[0] < g1.p[4])) err.push('SAMov.acordeon: al guardar, el más cercano a la roca entra primero');
  const d1 = A.en('despliega', 80); if (!(d1.p[4] > d1.p[0])) err.push('SAMov.acordeon: al desplegar, la punta sale primero (como cuando se jala)');
  let mx = 0; for (let t = 0; t < A.asienta * 2; t += 8) mx = Math.max(mx, ...A.en('despliega', t).p); if (mx > 1.03) err.push('SAMov.acordeon: el pase del resorte se ve como mucho un 3 % (salió ' + Math.round((mx - 1) * 1000) / 10 + ' %)');
  return err;
}

if (PRUEBA) {
  const T7 = fs.readFileSync(path.join(R, 'js/alma-tablero.js'), 'utf8'), M7 = fs.readFileSync(path.join(R, 'ds/movimiento.js'), 'utf8'), F7 = fs.readFileSync(path.join(R, 'js/alma-fondo.js'), 'utf8');
  ok(!revisarSinCortes(T7, M7, F7).length, 'prueba · 7 · el Giro sin cortes de ahora pasa');
  ok(revisarSinCortes(T7 + '\n"html.tbo-girando .tbo-pantallas{animation:x 1s}"', M7, F7).some((e) => /no se funde/.test(e)), 'prueba · 7 · volver a fundir lo de adentro al girar falla');
  ok(revisarSinCortes(T7, M7.replace('translate: (x.dx * v)', 'transform: (x.dx * v)'), F7).some((e) => /solo translate/.test(e)), 'prueba · 7 · un flip que pisa el transform falla');
  ok(revisarSinCortes(T7, M7, F7.replace('d.body.style.backgroundColor = c', 'd.body.style.color = c')).some((e) => /cielo de la fase/.test(e)), 'prueba · 7 · el fondo lila de noche falla');
  const bien = '\n  function disposicion(W, H) { return W > H ? "lado" : "abajo"; }\n';
  ok(!revisarDisposicion(bien).length, 'prueba · la disposición por alto contra ancho pasa');
  ok(revisarDisposicion('\n  function disposicion(W, H) { return W >= 900 ? "lado" : "abajo"; }\n').length > 0, 'prueba · decidir por el ancho (el iPad de pie con la columna) falla');
  ok(revisarDisposicion('\n  function disposicion(W, H) { return /iPhone/.test(navigator.userAgent) && W > H ? "lado" : "abajo"; }\n').some((e) => /no mira el aparato/.test(e)), 'prueba · solo en el teléfono falla');
  const cssMal = '".tbo-rail{position:absolute;left:14px;flex-direction:column}","html.tbo-girando .tbo-rail{visibility:hidden}",".tbo-tel .tbo-rail{top:auto;flex-direction:row}",".tbo-tel.tbo-lado .tbo-rail{bottom:8px;height:64px;flex-direction:row}"';
  ok(revisarCss(cssMal).some((e) => /teléfono acostado/.test(e)), 'prueba · el teléfono acostado con la barra abajo falla');
  const nav = '\n  function rocaGiroCamino(antes, T, azar) { return "brincos"; }\n';
  const roca = { giro: { min_ms: 1, max_ms: 2 }, siesta: { caminos: { brincos: {}, bordes: {}, libre: {} } } };
  ok(revisarViaje('\n  function giro() {\n    x();\n  }\n', nav, roca).some((e) => /repitió/.test(e)), 'prueba · el mismo movimiento en cada ida falla');
  const nav2 = '\n  function rocaGiroCamino(antes, T, azar) { var L = ["volar", "girar"]; return L[Math.floor(azar() * 2)]; }\n';
  ok(revisarViaje('\n  function giro() {\n    x();\n  }\n', nav2, roca).some((e) => /no es un movimiento de la siesta/.test(e)), 'prueba · un movimiento que no es de la siesta falla');
  const viejo = '\n  function biGiro() {\n    yo.k = SANav.giroCamino({ vuelta: !BI.lado }, g0.c, f1.c, f1.s / 2);\n  }\n  function pliegue(L, gap) { return 0; }\n';
  const ec = revisarCasa(viejo, '', '');
  ok(ec.some((e) => /es Alma la que viaja/.test(e)) && ec.some((e) => /barra plegada de antes/.test(e)) && ec.some((e) => /columna a la izquierda/.test(e)), 'prueba · el botón Tablero que viaja, la barra plegada de antes y sin columna acostada fallan');
  if (fallo) process.exit(1); console.log('Todo bien.'); process.exit(0);
}

const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const TAB = leer('js/alma-tablero.js'), NAV = leer('js/sa-nav.js'), MJS = leer('ds/movimiento.js'), TOK = leer('ds/tokens/motion.css'), ROCA = JSON.parse(leer('ds/tokens/roca.json'));
const e1 = revisarDisposicion(TAB); e1.forEach((e) => console.log('::error::js/alma-tablero.js: ' + e));
ok(!e1.length, '1 · disposicion(W, H): de pie la barra abajo, acostado la columna a la izquierda (teléfono, iPad y computadora)');
const e2 = revisarCss(TAB); e2.forEach((e) => console.log('::error::js/alma-tablero.js: ' + e));
ok(!e2.length, '2 · acostado el menú es una columna a la izquierda con la roca abajo; de pie, la barra abajo con la roca a la izquierda');
const e3 = revisarViaje(TAB, NAV, ROCA); e3.forEach((e) => console.log('::error::' + e));
ok(!e3.length, '3 · al girar, la roca se lleva el menú con un movimiento de la siesta al azar (' + Object.keys(ROCA.siesta.caminos).join(', ') + '): cada ida uno distinto del anterior y la vuelta a vertical con el de la ida');
const e5 = revisarInclina(TAB, ROCA); e5.forEach((e) => console.log('::error::' + e));
ok(!e5.length, '5 · el margen de inclinación: hasta ' + ((ROCA.giro.inclina || {}).desde_grados) + '° no pasa nada; de ahí a ' + ((ROCA.giro.inclina || {}).hasta_grados) + '° el menú se guarda al paso de la inclinación');
const e6 = revisarCasa(TAB, leer('alma/inicio.html'), NAV); e6.forEach((e) => console.log('::error::' + e));
ok(!e6.length, '6 · el menú del inicio: el menú único en todos los aparatos, acostado una columna a la izquierda, el Centro de mando fijo; al girar se guarda en Alma, ella viaja con un movimiento de la siesta y lo vuelve a sacar');
const e7 = revisarSinCortes(TAB, MJS, leer('js/alma-fondo.js')); e7.forEach((e) => console.log('::error::' + e));
ok(!e7.length, '7 · el Giro sin cortes: la app avisa, cada bloque viaja desde donde estaba con el resorte, la página dice «listo» y el fondo es el cielo de la fase');
const e4 = revisarAcordeon(MJS, TOK); e4.forEach((e) => console.log('::error::ds/movimiento.js: ' + e));
ok(!e4.length, '4 · el menú se guarda y se despliega en acordeón (SAMov.acordeon, con sus tokens)');
if (fallo) process.exit(1);
console.log('Todo bien.');

/* Lo que Juan eligió para la Cocina (12-dic-2026; «no veo ningún lado en donde podamos acceder a lo que acabamos de
   desarrollar»). Revisa, sin navegador, que siga en la app y que se llegue a ello:
   1. Halo temporizador «C · Anillo con manecilla» (registro pjmxkrcn58814): sus números en ds/tokens/roca.json
      (halo.temporizador) y una sola función que lo pinta (rocaTemporizador de js/sa-nav.js, por rocaHalo); el arco, el
      punto en la punta, coral al final, marea, sin señal y latido salen de rocaTjEstado (pura, se prueba aquí).
   2. Pantalla de cocción y Pan de oro «B» (pjmxkvmu3u757): js/alma-coccion.js usa la roca de sa-nav (SANav.roca) y
      esconde la del botón mientras está (nunca dos rocas), lee sus números de los tokens, respeta «reducir movimiento»
      y la píldora de la hora lleva a cocina.html#coccion.
   3. Libro de la Cocina (pjmxktr4ze199): la portada de la Cocina, con la esquina que se dobla siempre, «Volver» y
      «Ver todas las recetas», el look «Documental sutil» y Todas las recetas con el momento del día y para cuántos.
   4. Se llega: la Cocina está en la tabla del menú (APPS de js/alma-tablero.js, Decisión 047), de la que salen la barra del
      inicio y el menú del Tablero, y abre su página (cocina.html).
   node .github/coccion-elegida.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.argv[2] && fs.existsSync(path.join(process.argv[2], 'js')) ? process.argv[2] : path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const NAV = leer('js/sa-nav.js'), CC = leer('js/alma-coccion.js'), LB = leer('js/alma-cocina-libro.js'), CO = leer('alma/cocina.html');
const TK = JSON.parse(leer('ds/tokens/roca.json')).halo;

/* 1 · el halo temporizador */
const T = TK.temporizador;
ok(T && T.tramos && T.fin_oro && T.coccion && T.mano && TK.tine.orden.indexOf('temporizador') >= 0, '1 · roca.json tiene halo.temporizador (tramos, mano, cocción, fin_oro) y su lugar en halo.tine.orden');
ok((NAV.match(/function rocaTemporizador\(/g) || []).length === 1 && /rocaHalo\(el, "temporizador"/.test(NAV), '1 · una sola función pinta el halo temporizador, por rocaHalo');
const cuerpo = NAV.slice(NAV.indexOf('function rocaTjColores('), NAV.indexOf('function rocaTjCss('));
const ROCA = JSON.parse(NAV.match(/var ROCA = (\{.*\});/)[1]);
const ctx = { ROCA, Math, Date, Array, Object, Number, String, JSON };
vm.createContext(ctx);
let tj = null;
try { vm.runInContext(cuerpo + '\nthis.f = rocaTjEstado;', ctx); tj = ctx.f; } catch (e) { tj = null; }
ok(typeof tj === 'function', '1 · rocaTjEstado es pura y corre sola');
if (tj) {
  const ahora = 1000000, base = { activa: true, objetivo: 56, empezo: ahora - 3600 };
  const a = tj(Object.assign({ fase: 'cocinando', fin: ahora + 1800 }, base), ahora);
  const b = tj(Object.assign({ fase: 'cocinando', fin: ahora + 30 }, base), ahora);
  ok(a.tipo === 'arco' && b.tipo === 'arco' && b.p < a.p, '1 · cocinando: un arco que se vacía con el tiempo');
  ok(tj(Object.assign({ fase: 'calentando', agua: 40 }, base), ahora).tipo === 'marea', '1 · calentando: la marea');
  ok(tj(Object.assign({ fase: 'termino', alarma: true }, base), ahora).clase === 'fin', '1 · terminó: late (coral)');
  ok(tj(Object.assign({ fase: 'sin_senal', fin: ahora + 600 }, base), ahora).clase === 'sin', '1 · sin señal: parpadea gris y sigue contando');
  ok(tj(null, ahora).tipo === '', '1 · sin cocción, nada');
}
ok(/san-tj-mano/.test(NAV) && /prefers-reduced-motion:reduce\)\{[^"]*san-tj/.test(NAV), '1 · C: el punto en la punta del arco y quieto con «reducir movimiento»');

/* 2 · Pantalla de cocción y Pan de oro */
ok(/SA(?:Nav|Piezas)\.roca\(V\.roca/.test(CC) && /SANav\.hide\(true\)/.test(CC) && /SANav\.hide\(false\)/.test(CC), '2 · la Pantalla de cocción usa la roca de sa-nav y esconde la del botón mientras está (nunca dos rocas)');
ok(/SANav\.rocaTemporizador\(V\.piedra/.test(CC) && /SANav\.tokens\(\)\.halo\.temporizador/.test(CC), '2 · su halo es el halo temporizador y sus números salen de los tokens');
ok(/a = g - \(p\.arr \/ p\.masa\) \* p\.vy \* Math\.abs\(p\.vy\)/.test(CC) && /!rm && cx \? oro\(cv\)/.test(CC), '2 · Pan de oro: hojas con su peso (la cuenta de AlmaFisica), sin hojas con «reducir movimiento»');
ok(/accion: 'joule', que: 'parar'/.test(CC) && /accion: 'coccion', que: 'parar'/.test(CC), '2 · Parar (el Joule) y Parar alarma van a la app');
ok((CC.match(/requestAnimationFrame\(/g) || []).length <= 2 && /prefers-reduced-motion: reduce\) \{[^}]*\.cc-foto img/.test(CO), '2 · un solo bucle de cuadros (solo durante el Pan de oro) y la foto quieta con «reducir movimiento»');
ok(/cocina\.html#coccion" \+ \(demo \? "-demo" : ""\)/.test(NAV), '2 · la píldora de la hora lleva a la Pantalla de cocción');
ok(/js\/alma-coccion\.js\?v=/.test(CO) && /js\/alma-cocina-libro\.js\?v=/.test(CO), '2 · Cocina carga la Pantalla de cocción y el Libro');

/* 3 · Libro de la Cocina */
ok(/@keyframes lb-dobla/.test(CO) && /\.lb-esquina i::after[^}]*animation: lb-dobla[^}]*infinite/.test(CO), '3 · la esquina se dobla todo el tiempo (cómo pasar la hoja)');
ok(/data-lb="volver">‹ Volver/.test(LB) && /data-lb="todas">Ver todas las recetas/.test(LB), '3 · abajo «Volver» y «Ver todas las recetas»');
ok(/\.lb-foto img[^{]*\{[^}]*filter: contrast\(\.9\) brightness\(1\.04\) saturate\(\.8\) sepia\(\.06\)/.test(CO), '3 · look «A · Documental sutil»');
ok(/desayuno:/.test(LB) && /almuerzo:/.test(LB) && /cena:/.test(LB) && /Para 1 persona/.test(LB) && /Para 3 o más/.test(LB) && /Tipos de cocina/.test(LB), '3 · Todas las recetas: tipos de cocina, momento del día y para cuántos');
ok(/rotateY\(-100deg\)/.test(LB) && /reducido\(\)/.test(LB), '3 · la hoja gira como un libro (sin girar con «reducir movimiento»)');
ok(/R\(\)\.portada\(RE/.test(LB) && /foto_final/.test(LB) && !/R\(\)\.img\(|vid\(/.test(LB), '3 · las portadas son la foto del platillo terminado (Decisión 043)');

/* 4 · se llega */
const INI = leer('alma/inicio.html'), TB = leer('js/alma-tablero.js');
const apps = (/\n  var APPS = \{[\s\S]*?\n  \};/.exec(TB) || [''])[0], orden = (/\n  var ORDEN_MENU = \{[\s\S]*?\n  \};/.exec(TB) || [''])[0];
ok(/cocina: \{ nombre: "Cocina", abre: \{ pagina: "cocina\.html" \}/.test(apps) && (orden.match(/"cocina"/g) || []).length === 2 && /menuBotones\(false\)/.test(TB) && /menuBotones\(true\)/.test(TB),
  '4 · la Cocina está en la tabla del menú (la barra del inicio y el menú del Tablero, en casa y en el teléfono) y abre cocina.html');
process.exit(fallo);

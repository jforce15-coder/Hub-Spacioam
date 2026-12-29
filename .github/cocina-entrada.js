/* La Entrada de Cocina y la Rueda del Joule (Juan, 29-dic-2026; js/alma-cocina-entrada.js).
   Decisión 245 (docs/decisiones/245-entrada-de-cocina-y-rueda-del-joule.md). Sin navegador:
   1. La pregunta según la hora: desayuno, snack rápido, almuerzo, snack y cena (las Comidas del día de Mi cocina).
   2. La rueda elegida (A · Perilla): de 20 a 99, una muesca por grado y los atajos 56, 63, 75 y 93.
   3. Encender y apagar ahí mismo: «iniciar» sin tiempo y «parar» sin confirmar; «Apagar» se puede tocar con una cocción en
      curso aunque el Joule no esté conectado (el paro forzado lo pregunta la app; Decisión 243). Un solo bucle.
   4. Los ganchos en cocina.html: abre primero la Entrada (no con #joule, #volver ni ?jam=), le pasa cada evento del Joule,
      al encender desde la rueda no se va al inicio, y Alma sabe dónde quedó (AlmaCocina: el lugar «entrada»).
   node .github/cocina-entrada.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const src = fs.readFileSync(path.join(R, 'js', 'alma-cocina-entrada.js'), 'utf8');
const pag = fs.readFileSync(path.join(R, 'alma', 'cocina.html'), 'utf8');
const ac = fs.readFileSync(path.join(R, 'js', 'alma-cocina.js'), 'utf8');

// 1 · La pregunta según la hora
const win = { document: {}, addEventListener() {} };
vm.runInContext(src, vm.createContext({ window: win, Math, String, Number, Date }), { filename: 'alma-cocina-entrada.js' });
const CE = win.CocinaEntrada;
ok(!!CE && typeof CE.comidaDe === 'function', '1 · CocinaEntrada se carga sola, sin la página');
const a = (h, m) => CE.comidaDe(new Date(2026, 11, 29, h, m || 0));
ok(a(7) === 'desayuno' && a(10, 20) === 'desayuno', '1 · de 5:00 a 10:29, desayuno');
ok(a(10, 30) === 'snack_rapido' && a(11, 59) === 'snack_rapido', '1 · de 10:30 a 11:59, snack rápido');
ok(a(12) === 'almuerzo' && a(15, 59) === 'almuerzo', '1 · de 12:00 a 15:59, almuerzo');
ok(a(16) === 'snack' && a(18, 29) === 'snack', '1 · de 16:00 a 18:29, snack');
ok(a(18, 30) === 'cena' && a(23) === 'cena' && a(2) === 'cena', '1 · de 18:30 a 4:59, cena');
const mia = fs.readFileSync(path.join(R, 'js', 'alma-cocina-mia.js'), 'utf8');
const claves = (mia.match(/var COMIDAS = (\[[^\n]*\]);/) || [])[1] || '';
ok(['desayuno', 'snack_rapido', 'almuerzo', 'snack', 'cena'].every(k => claves.indexOf("'" + k + "'") > 0), '1 · usa las mismas claves que las Comidas del día de Mi cocina');

// 2 · La rueda elegida
ok(/var MIN = 20, MAX = 99,/.test(src), '2 · la rueda va de 20 a 99 y para ahí');
ok(JSON.stringify(CE.ATAJOS.map(x => x[0])) === '[56,63,75,93]', '2 · los atajos son 56, 63, 75 y 93');
ok(/var encaja = function \(x\) \{ return lim\(Math\.round\(x\), MIN, MAX\); \};/.test(src), '2 · A · Perilla: una muesca por grado');
ok(/class="ce-perilla"/.test(src) && !/ce-arco|ce-regla/.test(src), '2 · solo la elegida (A · Perilla): el Arco y la Regla del banco se tiraron');

// 3 · Encender y apagar ahí mismo
ok(/manda\(\{ que: 'iniciar', temp_c: S\.most, minutos: 0 \}\)/.test(src), '3 · «Encender» le pide a la app «iniciar» a la temperatura de la rueda, sin tiempo');
ok(/S\.pidio = 'parar'; dice\(\); manda\(\{ que: 'parar' \}\);/.test(src) && !/confirm\(/.test(src), '3 · «Apagar» manda «parar» sin confirmar');
ok(/clearTimeout\(S\.tTemp\); S\.tTemp = 0;[^\n]*\n\s*S\.pidio = 'parar';/.test(src), '3 · «Apagar» tira el cambio de temperatura que estaba por salir: nada le llega al Joule después');
ok(/function encendido\(\) \{ return !!E\.activo \|\| !!\(C && C\.activa\) \|\| !!\(E\.coccion && E\.coccion\.activa\); \}/.test(src)
  && /pod\.disabled = !nativa\(\) \|\| \(!on && !con\) \|\| !!S\.pidio;/.test(src),
  '3 · con una cocción en curso «Apagar» se puede tocar aunque el Joule no esté conectado (la app pregunta; Decisión 243)');
ok(!/que: ['"]cerrar['"]/.test(src), '3 · la Entrada nunca cierra la cocción sola: «cerrar» solo sale de la caja del paro forzado');
ok((src.match(/requestAnimationFrame\(/g) || []).length === 2 && (src.match(/setInterval\(/g) || []).length === 1, '3 · un solo bucle (el resorte de la rueda) y un solo reloj (el estado cada 5 s)');
ok(/manda\(\{ que: 'temperatura', temp_c: S\.most \}\)/.test(src) && /setTimeout\(function \(\) \{ S\.tTemp = 0;/.test(src), '3 · con el Joule encendido, girar la rueda le manda la temperatura una vez, al quedarse quieta');

// 4 · Los ganchos en cocina.html
ok(/<script src="\.\.\/js\/alma-cocina-entrada\.js\?v=[^"]+"><\/script>/.test(pag), '4 · cocina.html carga la Entrada');
ok(/if \(!location\.hash && !\/\[\?&\]jam=\/\.test\(location\.search\) && window\.CocinaEntrada\) CocinaEntrada\.abrir\("entrada"\);/.test(pag),
  '4 · al abrir Cocina sale primero la Entrada (no con #joule, #volver ni una Jam)');
ok(/if \(window\.CocinaEntrada\) window\.CocinaEntrada\.joule\(e\);/.test(pag), '4 · cada evento del Joule llega también a la rueda');
ok(/&& !\(window\.CocinaEntrada && window\.CocinaEntrada\.abierta\(\)\) && !e\.delOtro\) alInicio\(\);/.test(pag), '4 · al encender desde la rueda la página se queda ahí (no se va al inicio)');
ok(/if \(o\.pagina === "entrada"\) \{ verJoule\(false\); if \(window\.CocinaEntrada\) CocinaEntrada\.abrir\(o\.paso\); return; \}/.test(pag)
  && /return \{ pagina: "entrada", paso: CocinaEntrada\.estado\(\)\.paso \}/.test(pag), '4 · Dónde quedó la Cocina: guarda y restaura la Entrada en su paso');
ok(/var LUGARES = \{[^}]*entrada: 1[^}]*\};/.test(ac) && /o\.pagina === "entrada"\) return ENTRADA\[o\.paso\]/.test(ac), '4 · AlmaCocina conoce el lugar «entrada» y se lo dice a Alma');
process.exit(fallo);

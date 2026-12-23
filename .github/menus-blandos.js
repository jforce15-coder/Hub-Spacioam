/* Alma empuja los menús (Juan, 12-dic-2026: «Alma pasa por encima o por detrás de los menús de navegación… Alma siempre
   debe empujarlos… se ven rígidos pero son blandos, como un líquido duro»).
   Decisión 040 (docs/decisiones/040-alma-empuja-los-menus.md). Revisa:
     1. El inicio marca sus menús: la barra de arriba es UN objeto (data-fisica-grupo="arriba": su vidrio, el saludo, la
        hora y los botones redondos) y la píldora del menú de abajo (#tb-apps) es un menú (data-fisica="menu").
     2. MATERIAL.liquido dice sus números (resorte, aire, tope, aplastón, ladeo) y su rebote es amortiguado (c / 2√k entre
        0,3 y 0,7).
     3. La física aparta los grupos con su rectángulo (menus, dentro de apartar), no con un círculo; lo de adentro de un
        menú viaja con él; un menú no cae en la apertura, no levita y la roca no lo agarra (cuerpos).
     4. Una roca de mentira que baja sobre la barra de arriba (simularMenu, la misma cuenta de la página): la barra se aparta
        sin encimarse más de lo que cede, se aplasta poco, vuelve a su lugar con un rebote chico y queda quieta.
   node .github/menus-blandos.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const QUE = ' Decisión 040: los menús son data-fisica="menu" (y data-fisica-grupo para juntar varias piezas) y se apartan con MATERIAL.liquido en js/alma-fisica.js; no armes otro motor.';
const INI = fs.readFileSync(path.join(R, 'alma/inicio.html'), 'utf8'), FIS = fs.readFileSync(path.join(R, 'js/alma-fisica.js'), 'utf8');

/* 1 · el inicio marca sus menús */
const tag = (id) => (INI.match(new RegExp('<[a-z]+[^>]*\\sid="' + id + '"[^>]*>')) || [''])[0];
const arriba = ['ini-arriba', 'hola', 'tb-hora', 'b-ajustes', 'b-arch', 'b-notas'].filter((id) => !/\sdata-fisica-grupo="arriba"/.test(tag(id)));
ok(!arriba.length, '1 · la barra de arriba es un solo objeto (data-fisica-grupo="arriba")' + (arriba.length ? ': falta en #' + arriba.join(', #') + '.' + QUE : ''));
const vidrioMenu = ['ini-arriba', 'hola', 'tb-hora', 'tb-apps'].filter((id) => !/\sdata-fisica="menu"/.test(tag(id)));
ok(!vidrioMenu.length, '1 · el vidrio de arriba, el saludo, la hora y la píldora del menú de abajo son menús (data-fisica="menu")' + (vidrioMenu.length ? ': falta en #' + vidrioMenu.join(', #') + '.' + QUE : ''));

/* 2 · el material */
const w = {}; try { new Function('window', 'document', FIS)(w, {}); } catch (e) { console.log('::error::js/alma-fisica.js no carga sin navegador: ' + e.message); process.exit(1); }
const A = w.AlmaFisica, L = (A.estado().material || {}).liquido || {};
const faltan = ['k', 'c', 'aire', 'tope_px', 'aplasta', 'ancho', 'aplasta_k', 'aplasta_c', 'giro', 'giro_k', 'giro_c'].filter((c) => typeof L[c] !== 'number');
ok(!faltan.length, '2 · MATERIAL.liquido dice su resorte, aire, tope, aplastón y ladeo' + (faltan.length ? ': falta ' + faltan.join(', ') + '.' + QUE : ''));
const z = L.c / (2 * Math.sqrt(L.k));
ok(z >= .3 && z <= .7, `2 · el líquido duro vuelve con un rebote amortiguado (c / 2√k = ${z.toFixed(2)}, entre 0,3 y 0,7)`);

/* 3 · la física */
const apartar = (FIS.match(/function apartar\([\s\S]*?\n  \}/) || [''])[0];
ok(/menus\(B, o, dt\)/.test(apartar) && /if \(b\.g \|\| f\.dentro\) return;/.test(apartar), '3 · apartar aparta los menús con su rectángulo (menus) y lo de adentro de un menú viaja con él.' + QUE);
ok(/!fis\(el\)\.menu/.test((FIS.match(/gravedad: function[\s\S]*?\n    \},/) || [''])[0]) && /\(f\.menu \? 0 : 1\)/.test(FIS) && /visible\(el\) && !fis\(el\)\.menu/.test((FIS.match(/cuerpos: function[\s\S]*?\n    \},/) || [''])[0]),
  '3 · un menú no cae en la apertura, no levita y la roca no lo agarra en una escena (gravedad, levitar y cuerpos lo saltan).' + QUE);

/* 4 · la simulación */
if (typeof A.simularMenu !== 'function') ok(false, '4 · AlmaFisica.simularMenu existe (la misma cuenta de la página).' + QUE);
else {
  const casos = [
    ['la barra de arriba (iPhone)', { l: 15, t: 14, r: 375, b: 66 }, (t) => (t > 2.2 ? null : { x: 120, y: t < .4 ? 300 - 600 * t : t < 1.2 ? 60 : 60 + (t - 1.2) * 300, r: 55 }), 'y', -1],
    ['el menú de abajo (iPhone)', { l: 16, t: 770, r: 320, b: 826 }, (t) => (t > 2.2 ? null : { x: 80 + 200 * Math.min(1, t), y: t < .4 ? 560 + 600 * t : 790, r: 55 }), 'y', 1],
    ['la columna acostada', { l: 16, t: 80, r: 74, b: 370 }, (t) => (t > 2.2 ? null : { x: t < .4 ? 300 - 500 * t : 100, y: 220, r: 45 }), 'x', -1]
  ];
  casos.forEach(([nom, rect, roca, eje, lado]) => {
    const fr = A.simularMenu(rect, roca, { s: 3.5 }), con = fr.filter((f) => f.hueco != null);
    const peor = Math.min(...con.map((f) => f.hueco)), mueve = fr.map((f) => (eje === 'y' ? f.y : f.x)), lejos = lado < 0 ? Math.min(...mueve) : Math.max(...mueve);
    const q = Math.max(...fr.map((f) => f.q)), fin = fr[fr.length - 1], vuelta = fr.filter((f) => f.t > 2.3).map((f) => (eje === 'y' ? f.y : f.x) * -lado);
    ok(peor > -12, `4 · ${nom}: la roca no se le encima (lo más: ${(-Math.min(0, peor)).toFixed(1)} px, lo que cede; máximo 12)`);
    ok(lejos * lado > 20, `4 · ${nom}: se aparta hacia ${eje === 'y' ? (lado < 0 ? 'arriba' : 'abajo') : 'el borde'} (${Math.abs(lejos).toFixed(0)} px)`);
    ok(q > .02 && q <= L.aplasta * 1.6, `4 · ${nom}: se aplasta un poco (${(q * 100).toFixed(1)} %)`);
    ok(Math.max(0, ...vuelta) < 16 && Math.abs(fin.x) < .5 && Math.abs(fin.y) < .5 && Math.abs(fin.q) < .003 && Math.abs(fin.rot) < .05,
      `4 · ${nom}: vuelve a su lugar con un rebote chico (se pasa ${Math.max(0, ...vuelta).toFixed(1)} px) y queda quieto`);
  });
}
process.exit(fallo);

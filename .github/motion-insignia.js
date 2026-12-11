/* EL MOTION INSIGNIA (Juan, 10-dic-2026; Decisión 029 (docs/decisiones/029-motion-insignia.md)): el movimiento de marca de Alma para menús, pestañas, cambio de
   selección y paso entre pantallas. Una sola pieza en el sistema de diseño (ds/movimiento.js + ds/movimiento.css +
   ds/tokens/motion.css); el Tablero es el primero que la usa. Sin navegador.
   node .github/motion-insignia.js */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const MJS = leer('ds/movimiento.js'), MCSS = leer('ds/movimiento.css'), TOK = leer('ds/tokens/motion.css'), TAB = leer('js/alma-tablero.js');

/* 1 · la pieza única */
ok(/\binsignia: function \(barra, activo, opts\)/.test(MJS) && /\bpantalla: function \(sale, entra, dir\)/.test(MJS),
  '1 · ds/movimiento.js define SAMov.insignia y SAMov.pantalla (si falta, agrégalas ahí, no en la página)');
ok(/pildora: function \(barra, activo\) \{ return w\.SAMov\.insignia\(barra, activo\); \}/.test(MJS),
  '1 · SAMov.pildora viaja con el Motion Insignia (llama a SAMov.insignia)');
/* 2 · los tokens */
ok(['--insignia-d', '--insignia-estira', '--insignia-rebote', '--insignia-curva'].every((t) => new RegExp(t + '\\s*:').test(TOK)),
  '2 · ds/tokens/motion.css tiene --insignia-d, --insignia-estira, --insignia-rebote y --insignia-curva');
/* 3 · las clases y reducir movimiento */
const rm = (MCSS.match(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\n\}/) || [''])[0];
ok(/\.sa-insignia-nom \{/.test(MCSS) && /\.sa-insignia-entra \{/.test(MCSS) && /\.sa-insignia-nom/.test(rm) && /\.sa-insignia-entra/.test(rm),
  '3 · ds/movimiento.css tiene .sa-insignia-nom y .sa-insignia-entra, y con «reducir movimiento» no se mueven');
/* 4 · el Tablero lo usa */
/* el menú del Tablero es el menú único (SAMenu de js/sa-nav.js, T6 de specs/2026-12-11-menu-unico): su píldora y su nombre
   son de SAMenu (el mismo del inicio y del Centro de mando); las pantallas siguen entrando con SAMov.pantalla */
ok(/SAMenu\.crear\(/.test(TAB) && /SAMov\.pantalla\(/.test(TAB) && !/SAMov\.insignia\(/.test(TAB), '4 · js/alma-tablero.js usa el menú único (SAMenu) y SAMov.pantalla (no un movimiento propio)');
ok(/<span class="sa-menu-nom" aria-hidden="true">/.test(TAB), '4 · los botones del menú del Tablero llevan su nombre en .sa-menu-nom (el de SAMenu)');
ok(!/\.tbo-pantalla\{[^}]*translateX/.test(TAB), '4 · .tbo-pantalla no trae translateX propio: la entrada la pone SAMov.pantalla');
/* 4b · la pantalla que sale de un botón (Juan, 10-dic-2026, #1514): una sola pieza, SAMov.crece */
const crece = (MJS.match(/\bcrece: function \(boton, capa, opts\) \{[\s\S]*?\n    \},/) || [''])[0];
ok(crece && /clipPath/.test(crece) && !/\.style\.(width|height|left|top) =|backdrop-filter|will-change/.test(crece),
  '4b · ds/movimiento.js define SAMov.crece y anima clip-path (no width/height/left/top), sin backdrop-filter ni will-change');
const morf = (TAB.match(/function morf\(abre, listo\) \{[\s\S]*?\n  \}/) || [''])[0];
ok(/SAMov\.crece\(/.test(morf) && !/muelle\(150, 19\)|tbo-funde/.test(TAB),
  '4b · js/alma-tablero.js abre y cierra el Tablero con SAMov.crece (sin un morph propio del botón al menú)');
ok(/\.sa-crece-asienta \{/.test(MCSS) && /\.sa-crece-asienta/.test(rm), '4b · .sa-crece-asienta existe y con «reducir movimiento» no se mueve');
/* 5 · nadie hace su propia píldora */
const propios = [];
(function rec(d) {
  for (const n of fs.readdirSync(path.join(R, d), { withFileTypes: true })) {
    const f = path.join(d, n.name);
    if (n.isDirectory()) { if (!/^(\.|node_modules|trabajos|ds$)/.test(n.name) && !/^ds$/.test(f)) rec(f); continue; }
    if (!/\.(html|js|css)$/.test(n.name) || f === 'ds/movimiento.css') continue;
    if (/\.sa-pildora\s*\{[^}]*transition/.test(fs.readFileSync(path.join(R, f), 'utf8'))) propios.push(f);
  }
})('.');
ok(!propios.length, '5 · ninguna página ni archivo define su propia .sa-pildora con transition' + (propios.length ? ' (' + propios.join(', ') + '): usa SAMov.insignia de ds/movimiento.js en vez de una transición propia' : ''));
/* 6 · la palabra y la decisión */
ok(/\*\*Motion Insignia\*\*/.test(leer('docs/GLOSARIO.md')) && fs.existsSync(path.join(R, 'docs/decisiones/029-motion-insignia.md')),
  '6 · docs/GLOSARIO.md tiene **Motion Insignia** y existe la Decisión 029');
process.exit(fallo);

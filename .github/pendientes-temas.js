/* Pendientes v2 · Todo por temas (Juan diseñó el 3-dic-2026 y lo revisó el 4-dic: «No sé por qué sigue apareciendo esta
   versión si ya tenemos una nueva»). Que la hoja vieja (secciones por esfera, pendListaEsferas) no pueda volver y que la
   nueva quede como Juan la eligió. Revisa, sin navegador:
   1. Una sola pendTemas y pendLista la usa; pendListaEsferas y PEND_SEC ya no existen.
   2. Las cuentas Decidir · Probar · Leer · En curso, la vista Temas · Tareas y Decidir con contexto (Qué pasaba · Qué
      necesito de ti · Qué te propongo · Si dices sí · Si dices no, Sí · No · Nota y «Háblalo con»).
   3. pvJuntar, pvGrupos, pvQuien y pvContexto, puras, con datos inventados y neutros.
   4. El diseño del tablero del iPad (Juan, 4-dic: «igual al diseño que tenemos actualmente en el tablero del iPad»): el
      vidrio líquido vive en un solo lugar (los tokens --san-vidrio-* de sa-nav) y alma/inicio.html y Pendientes lo usan
      con var(); la hoja es el atardecer y el bento va en 2 columnas en el teléfono (data-col 1 o 2).
   5. La roca de Alma nunca queda tapada (Juan, 4-dic: «siempre tiene que estar el botón roca de Alma presente y visible»):
      con Pendientes o Notificaciones abiertas va a su ranura del encabezado, encima de la hoja y tocable, sin cambiar de
      tamaño mientras se mueve.
   6. El inicio le pasa a Pendientes los pedidos en curso (cola).
   node .github/pendientes-temas.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=js/sa-nav.js::' + m); fallo = 1; } };
const NAV = fs.readFileSync(path.join(R, 'js/sa-nav.js'), 'utf8');
const INI = fs.readFileSync(path.join(R, 'alma/inicio.html'), 'utf8');
function fuente(nombre) {
  const i = NAV.indexOf('function ' + nombre + '(');
  if (i < 0 || NAV.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;   // una sola
  let j = NAV.indexOf('{', i), n = 0, k = j;
  for (; k < NAV.length; k++) { if (NAV[k] === '{') n++; else if (NAV[k] === '}' && --n === 0) break; }
  return NAV.slice(i, k + 1);
}
function fn(nombre, deps) {
  const fs0 = [nombre].concat(deps || []).map(fuente);
  if (fs0.some((x) => !x)) return null;
  return new Function(fs0.join('\n') + '; return ' + nombre + ';')();
}

/* 1 · la hoja vieja no vuelve */
const temas = fuente('pendTemas'), lista = fuente('pendLista');
ok(!!temas, '1 · sa-nav.js tiene una sola pendTemas (Todo por temas)');
ok(!!lista && /pendTemas\(lz, AL\.pendData\)/.test(lista), '1 · pendLista pinta Pendientes con pendTemas');
ok(!/function pendListaEsferas\(/.test(NAV) && !/\bPEND_SEC\b/.test(NAV), '1 · la hoja vieja (pendListaEsferas, PEND_SEC) ya no existe: en su lugar va pendTemas');

/* 2 · lo que Juan ve */
ok(/\["decidir",\s*"Decidir"[\s\S]{0,40}\["probar",\s*"Probar"[\s\S]{0,40}\["leer",\s*"Leer"[\s\S]{0,40}\["curso",\s*"En curso"/.test(NAV), '2 · las cuentas: Decidir · Probar · Leer · En curso (PV_TIPOS)');
ok(!!temas && /\["temas", "Temas", '[^']*'\], \["tareas", "Tareas", /.test(NAV) && /pvMenu\(\)/.test(temas) && /data-pv", "cuentas"/.test(temas), '2 · arriba, el menú único (SAMenu, pvMenu: Temas · Tareas…) y las cuentas que filtran');
const dec = fuente('pvDecidir');
ok(!!dec, '2 · una sola pvDecidir (Decidir con contexto)');
if (dec) {
  ['Qué pasaba', 'Qué necesito de ti', 'Qué te propongo', 'Si dices sí', 'Si dices no'].forEach((t) => ok(dec.indexOf('"' + t + '"') >= 0, '2 · Decidir muestra «' + t + '»'));
  ok(/\[\["Sí", "si"\], \["No", "no"\]\]/.test(dec) && /"Nota"/.test(dec), '2 · Decidir contesta con Sí · No · Nota (o las opciones de la tarjeta)');
  ok(/"Háblalo con " \+ nom/.test(dec) && /pvHablar\(/.test(dec), '2 · Decidir tiene «Háblalo con» quien lo pide');
  ok(/san-vidrio/.test(dec), '4 · la tarjeta de Decidir es de vidrio (.san-vidrio)');
}
const hab = fuente('pvHablar');
ok(!!hab && /claudio\.html\?t=/.test(hab) && /chatEn\(/.test(hab) && /Todavía no hagas nada/.test(hab), '2 · Háblalo: con Claudio abre su hilo con el contexto; con Alma, su chat; pide que explique sin hacer nada');

/* 3 · funciones puras, con datos inventados y neutros */
const juntar = fn('pvJuntar'), grupos = fn('pvGrupos'), quien = fn('pvQuien'), ctx = fn('pvContexto');
ok(juntar && grupos && quien && ctx, '3 · una sola pvJuntar, pvGrupos, pvQuien y pvContexto');
if (juntar && grupos) {
  /* Proyecto › Subproyecto (Juan, 8-dic-2026; apps-script/proyectoruta.js): la ruta la pone el Hub; la esfera no cuenta. */
  const rA = { k: 'alma', proyecto: 'Alma App', subproyecto: 'Ejemplo', tono: 'health' }, rS = { k: 'spacio', proyecto: 'Spacio AM', subproyecto: 'Huéspedes', tono: 'proposito' };
  const D = { proyectos: [{ k: 'spacio', n: 'Spacio AM' }, { k: 'alma', n: 'Alma App' }],
    atencion: [{ id: 'a1', titulo: 'Elegir un color', area: 'salud', ruta: rA, ts: 5 }, { id: 'a2', titulo: 'Pagar la muestra', area: 'finanzas', ruta: rS, nivel: 1, ts: 1 }],
    pruebas: { lista: [{ id: 't1', titulo: 'Probar el menú', esfera: 'Salud', ruta: rA }] } };
  const L = juntar(D, [{ id: 'n1', titulo: 'Llegó algo', area: 'finanzas', ruta: rS }, { id: 'n2', titulo: 'Ya está en Decidir', pendiente: true }], [{ id: 'c1', nombre: 'Ordenar fotos' }]);
  ok(L.map((x) => x.tipo + ':' + x.id).join(',') === 'decidir:a2,decidir:a1,probar:t1,leer:n1,curso:c1', '3 · pvJuntar: decidir (urgente primero) · probar · leer (sin lo que ya pide tu sí) · en curso (' + L.map((x) => x.id).join(',') + ')');
  ok(L.filter((x) => x.id === 't1')[0].k === 'alma' && L.filter((x) => x.id === 't1')[0].proyecto === 'Ejemplo', '3 · pvJuntar: una prueba va a su Proyecto › Subproyecto (x.ruta), no a su esfera');
  ok(L.filter((x) => x.id === 'c1')[0].k === 'otros', '3 · pvJuntar: lo que llega sin ruta va a «Sin proyecto»');
  const G = grupos(L, ['alma', 'spacio']);
  ok(G[0].k === 'spacio' && G[0].urgente && G[0].urgente.id === 'a2', '3 · pvGrupos: el proyecto con algo urgente va primero');
  ok(G[1].k === 'alma' && G[1].proyectos.length === 1 && G[1].proyectos[0].nombre === 'Ejemplo' && G[1].proyectos[0].items.length === 2, '3 · pvGrupos: por Proyecto › Subproyecto');
}
if (quien) {
  ok(quien({ fuente: 'alma' }) === 'alma' && quien({ id: 'vg:1' }) === 'alma' && quien({ fuente: 'pr' }) === 'claudio' && quien({ fuente: 'proyecto' }) === 'claudio' && quien({ fuente: 'alma', quien: 'claudio' }) === 'claudio',
    '3 · pvQuien: lo de Alma y sus vigilancias, con Alma; lo de Claude, los cambios y los proyectos, con Claudio');
}
if (ctx) {
  const c1 = ctx({ detalle: 'Lo último de la sesión de Claude Code: se probaron dos tonos. El cálido se lee mejor.', pregunta: '¿Uso el cálido?', tarjeta: { tipo: 'pregunta', opciones: ['Cálido (recomendado)', 'Frío'] } });
  ok(c1.pasaba === 'se probaron dos tonos. El cálido se lee mejor.' && c1.necesito === '¿Uso el cálido?' && c1.propone === 'Cálido (recomendado)' && !c1.poco, '3 · pvContexto: Qué pasaba, Qué necesito de ti y Qué te propongo salen de la tarjeta');
  const c2 = ctx({ resumen: 'Falta tu sí.' });
  ok(c2.poco && c2.necesito === 'Falta tu sí.' && !c2.pasaba, '3 · pvContexto: sin contexto lo dice (poco) y Háblalo lo pide');
  const c3 = ctx({ contexto: { pasaba: 'A', necesito: 'B', propone: 'C', si: 'D', no: 'E' } });
  ok(c3.pasaba === 'A' && c3.si === 'D' && c3.no === 'E', '3 · pvContexto: si la tarjeta trae contexto, se usa tal cual');
  ok(ctx({ detalle: 'x'.repeat(500) }).mas === true, '3 · pvContexto: lo largo se corta y queda «Todo lo que dijo»');
}

/* 4 · el diseño del tablero del iPad: el vidrio en un solo lugar */
ok(/var VIDRIO = "--san-vidrio:linear-gradient\(150deg/.test(NAV) && /--san-vidrio-filtro:blur\(30px\) saturate\(185%\)/.test(NAV) && /" \+ VIDRIO \+ "\}"/.test(NAV), '4 · sa-nav.js pone el vidrio líquido en :root (--san-vidrio, -filtro, -sombra, -brillo)');
ok((NAV.match(/blur\(30px\) saturate\(185%\)/g) || []).length === 1, '4 · los valores del vidrio están una sola vez en sa-nav.js (los demás usan var(--san-vidrio-*))');
ok(!/blur\(30px\) saturate\(185%\)/.test(INI) && /background: var\(--san-vidrio, /.test(INI) && /backdrop-filter: var\(--san-vidrio-filtro\)/.test(INI) && /box-shadow: var\(--san-vidrio-sombra\)/.test(INI) && /var\(--san-vidrio-brillo\)/.test(INI),
  '4 · alma/inicio.html (tablero y bento vivo) usa los tokens del vidrio, sin copiar sus valores');
ok(/\.san-scope \.san-vidrio\{[^}]*var\(--san-vidrio\)[^}]*var\(--san-vidrio-filtro\)[^}]*var\(--san-vidrio-sombra\)/.test(NAV), '4 · .san-vidrio (Pendientes) usa los mismos tokens');
ok(/class="san-pend san-pv-hoja"/.test(NAV) && /\.san-pend\.san-pv-hoja\{background:[^}]*var\(--san-atardecer\)/.test(NAV), '4 · la hoja de Pendientes es el atardecer de Alma');
ok(/\.san-pv-g\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/.test(NAV) && /\.san-pv-g>\[data-col='2'\]\{grid-column:1 \/ -1\}/.test(NAV) && /@media \(min-width:700px\)\{[^"]*\.san-pv-g\{grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/.test(NAV),
  '4 · el bento: 2 columnas en el teléfono (data-col 1 o 2, como .tvb-g.dos) y 4 en el iPad');
const tv = fuente('pvTemasVista');
ok(!!tv && /san-pv-card san-vidrio/.test(tv) && /data-col/.test(tv), '4 · las esferas son tarjetas de vidrio en el bento');
ok(/@keyframes sanPvIn\{from\{opacity:0;transform:scale\(\.94\);filter:blur\(6px\)\}/.test(NAV) && /prefers-reduced-motion:reduce\)\{\.san-scope \.san-pv-in/.test(NAV), '4 · la entrada del bento vivo (de chico y borroso a su lugar), suave con reducir movimiento');

/* 5 · la roca nunca se tapa */
const pt = fuente('rocaHojaPt'), va = fuente('rocaHoja'), st = fuente('stoneTarget');
ok(!!pt && !!va && !!st && /var rh = rocaHojaPt\(\); if \(rh\) return rh;/.test(st), '5 · con Pendientes o Notificaciones abiertas, la roca va a su ranura (stoneTarget → rocaHojaPt)');
ok((NAV.match(/<span class="san-pv-roca" aria-hidden="true"><\/span>/g) || []).length === 2, '5 · Pendientes y Notificaciones tienen la ranura de la roca en su encabezado');
ok(/\.san-ov\.pend \.san-rock,\.san-scope \.san-ov\.noti \.san-rock\{z-index:6\}/.test(NAV) && /\.san-pend\{position:absolute;inset:0;z-index:4/.test(NAV), '5 · la roca queda encima de la hoja (z-index 6 > 4)');
ok(!!va && /aS\.to\(RT\.bandeja[^;]*;\s*alReposo\(\[aS\], function \(\) \{ var t = rocaHojaPt\(\); if \(t\) piedraPorLinea\(\{ x: t\.x, y: t\.y, s: aS\.t \}/.test(va) && /piedraPorLinea\(\{ x: c\.x, y: c\.y, s: aS\.x \}/.test(va),
  '5 · la roca no cambia de tamaño mientras se mueve: se achica en su lugar y viaja; al volver, viaja y crece ya en su lugar');
ok(/else if \(sMov < 12 && rocaEnHoja\(\)\) \{ if \(E\.ov\.classList\.contains\("pend"\)\) pendAbrir\(false\); else notiAbrir\(false\); \}/.test(NAV), '5 · tocar la roca cierra la hoja (la roca vuelve a su lugar)');
const pa = fuente('pendAbrir');
ok(!!pa && /rocaHoja\(on\)/.test(pa), '5 · abrir y cerrar Pendientes mueve la roca');

/* 6 · el inicio pasa los pedidos en curso */
ok(/cola: \{ lista: function \(\) \{ return window\.AlmaOrbita && AlmaOrbita\.lista/.test(INI) && /lista: function \(\) \{/.test(INI.slice(INI.indexOf('window.AlmaOrbita = '))), '6 · alma/inicio.html pasa a Pendientes los pedidos en curso (cola: AlmaOrbita.lista y abrir)');

if (fallo) { console.log('\nPendientes v2: algo de arriba falló. Arréglalo en js/sa-nav.js (pendTemas, pvDecidir, rocaHoja) o en alma/inicio.html; no vuelvas a la hoja vieja.'); process.exit(1); }
console.log('\nPendientes v2: OK');

/* Buscador del Centro de mando (Juan, 11-dic-2026: «El centro de mando tiene que tener un buscador similar al buscador que
   existe en Files de iOS»; js/sa-nav.js, cmbFuentes · cmbBuscar · cmbTrozos · cmbAbrir). Revisa, sin navegador y con datos
   inventados y neutros:
   1. Las funciones existen una sola vez y la hoja del Centro de mando trae el campo «Buscar», «Cancelar» y el alcance.
   2. Sin tildes ni mayúsculas: «decision», «DECISIÓN» y «Decisión» encuentran lo mismo, y lo resaltado es el texto
      original («decisión», con su tilde).
   3. Agrupado por tipo, en el orden de CMB_TIPOS (Decidir · Pruebas · Proyectos · Notificaciones · En curso · Mapas ·
      Reportes), cada grupo solo con lo suyo; la ficha de un tipo y el alcance «la pestaña» filtran.
   4. Tocar un resultado lo abre donde ya vive: hace lo mismo que su fila en su pestaña (Decidir con contexto, el proyecto
      en Temas, la notificación abierta, la prueba guiada o el prototipo, el mapa, el reporte, el pedido en curso).
   5. Busca en lo ya cargado: ninguna llamada nueva al Hub (nada de fetch ni de ALMA.* en el buscador).
   node .github/buscador-centro.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=js/sa-nav.js::' + m); fallo = 1; } };
const NAV = fs.readFileSync(path.join(R, 'js/sa-nav.js'), 'utf8');
function fuente(nombre) {
  const i = NAV.indexOf('function ' + nombre + '(');
  if (i < 0 || NAV.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;
  let j = NAV.indexOf('{', i), n = 0, k = j;
  for (; k < NAV.length; k++) { if (NAV[k] === '{') n++; else if (NAV[k] === '}' && --n === 0) break; }
  return NAV.slice(i, k + 1);
}
const tipos = (NAV.match(/\n  var CMB_TIPOS = [^\n]+;/) || [''])[0];

/* 1 */
const NOMBRES = ['cmbPlano', 'cmbPalabras', 'cmbTrozos', 'cmbFuentes', 'cmbBuscar', 'cmbAbrir', 'cmbPintar', 'cmbEntrar', 'cmbSalir', 'cmbHtml'];
NOMBRES.forEach((n) => ok(!!fuente(n), '1 · una sola ' + n));
ok(!!tipos, '1 · CMB_TIPOS dice los tipos y su orden');
const html = fuente('cmbHtml') || '';
ok(/type="search"/.test(html) && /placeholder="Buscar"/.test(html) && />Cancelar</.test(html) && /data-alc="todo">Todo</.test(html), '1 · el campo «Buscar» con su lupa, «Cancelar» y el alcance Todo · la pestaña');
ok(/cmbHtml\(\) \+ '<div class="san-pend-l">/.test(NAV), '1 · el buscador va en la hoja del Centro de mando, bajo el título');
ok(/⌘F|metaKey \|\| e\.ctrlKey\) && !e\.altKey && \(e\.key === "f"/.test(NAV) && /e\.key === "\/"/.test(NAV), '1 · en el Modo escritorio, ⌘F o / enfoca el buscador');

const pvJuntar = fuente('pvJuntar');
if (fallo || !pvJuntar) { console.log('::error::Faltan piezas del buscador; no sigo.'); process.exit(1); }
const F = new Function(tipos + '\n' + [pvJuntar, 'cmbPlano', 'cmbPalabras', 'cmbTrozos', 'cmbFuentes', 'cmbBuscar'].map((x) => x.startsWith('function') ? x : fuente(x)).join('\n') +
  '; return { cmbPlano, cmbTrozos, cmbFuentes, cmbBuscar, CMB_TIPOS };')();

const RA = { k: 'alma', proyecto: 'Alma App', subproyecto: 'Navegación' }, RS = { k: 'spacio', proyecto: 'Spacio AM', subproyecto: 'Precios' };
const D = { proyectos: [{ k: 'alma', n: 'Alma App' }, { k: 'spacio', n: 'Spacio AM' }],
  atencion: [{ id: 'a1', titulo: 'Elegir la decisión del menú', ruta: RA, ts: 5 }, { id: 'a2', titulo: 'Aprobar el precio', ruta: RS, ts: 9, nivel: 1 }],
  pruebas: { lista: [{ id: 'pr:p1', proyecto_id: 'p1', titulo: 'Probar la decisión rápida', estado: 'por probar', ruta: RA, ts: 3 }] } };
const items = F.cmbFuentes({ D,
  noti: [{ id: 'n1', titulo: 'Publicado', texto: 'Las DECISIONES de la semana', ts: 4, ruta: RS }, { id: 'n2', titulo: 'Copia', copia: true, ruta: RS }],
  cola: [{ id: 'c1', nombre: 'Revisar decisiones viejas', desde: 2 }],
  prHist: { ok: true, tipos: [{ k: 'elegir', n: 'Elegir' }], lista: [{ id: 'pr:p1', proyecto_id: 'p1', titulo: 'Probar la decisión rápida', tipo: 'app' }, { id: 'pv:x1', titulo: 'Menú: qué decisión tomar', tipo: 'elegir', ts: 8 }] },
  mapas: { ok: true, mapas: [{ id: 'm1', titulo: 'Cómo llega una decisión', esfera: 'Desarrollo' }] },
  reportes: { ok: true, reportes: [{ id: 'r1', titulo: 'Decisiones del mes', proyecto: 'Spacio AM', tema: 'Operación', ultima: 7, abrir: 'u' }] } });

/* 2 · sin tildes ni mayúsculas, y lo resaltado es el original */
const ids = (G) => G.map((g) => g.k + ':' + g.items.map((x) => x.id).join(',')).join(' ');
const a = ids(F.cmbBuscar('decision', items)), b = ids(F.cmbBuscar('DECISIÓN', items)), c = ids(F.cmbBuscar('  Decisión ', items));
ok(a && a === b && a === c, '2 · «decision», «DECISIÓN» y «Decisión» encuentran lo mismo (' + a + ')');
ok(/decidir:a1\b/.test(a) && !/a2/.test(a), '2 · encuentra «Elegir la decisión del menú» y no lo que no lo dice');
const tr = F.cmbTrozos('Elegir la decisión del menú', ['decision']);
ok(tr.length === 3 && tr[1][0] === 'decisión' && tr[1][1] === true && !tr[0][1], '2 · resalta «decisión» del texto original, con su tilde');
ok(F.cmbTrozos('Ñandú y ÑANDU', ['nandu']).filter((z) => z[1]).map((z) => z[0]).join('|') === 'Ñandú|ÑANDU', '2 · ñ, tildes y mayúsculas también se resaltan');
ok(ids(F.cmbBuscar('elegir menu', items)).indexOf('a1') >= 0, '2 · varias palabras: cada una tiene que estar (en cualquier orden)');

/* 3 · agrupado por tipo */
const G = F.cmbBuscar('decision', items), orden = F.CMB_TIPOS.map((t) => t[0]);
ok(G.every((g) => g.items.every((x) => x.t === g.k)), '3 · cada grupo solo con lo de su tipo');
ok(G.map((g) => orden.indexOf(g.k)).every((v, i, l) => !i || l[i - 1] < v), '3 · los grupos en el orden de CMB_TIPOS: ' + G.map((g) => g.n).join(' · '));
ok(['decidir', 'prueba', 'noti', 'curso', 'mapa', 'reporte'].every((k) => G.some((g) => g.k === k)), '3 · busca en Decidir, Pruebas, Notificaciones, En curso, Mapas y Reportes');
const gp = G.filter((g) => g.k === 'prueba')[0];
ok(gp && gp.items.filter((x) => x.id === 'pr:p1').length === 1 && gp.items.filter((x) => x.id === 'pr:p1')[0].h, '3 · la prueba que está en Probar y en Pruebas sale una sola vez');
ok(!items.some((x) => x.id === 'n2'), '3 · la copia del teléfono (sin ids) no entra');
ok(ids(F.cmbBuscar('', items, { tipo: 'mapa' })) === 'mapa:m:m1', '3 · la ficha de un tipo (Sugerencias) busca solo ese tipo, aun sin escribir');
ok(ids(F.cmbBuscar('decision', items, { alcance: 'mapas' })) === 'mapa:m:m1', '3 · el alcance «la pestaña» (Mapas) deja solo lo que vive ahí');
ok(F.cmbBuscar('', items).length === 0 && F.cmbBuscar('zzqx', items).length === 0, '3 · sin búsqueda, nada; sin coincidencias, nada (la hoja dice «Sin resultados»)');
const gpr = F.cmbBuscar('precios', items).filter((g) => g.k === 'proyecto')[0];
ok(gpr && gpr.items.some((x) => x.sp === 'Precios' && x.k === 'spacio'), '3 · Proyectos: el proyecto y sus subproyectos (Spacio AM › Precios)');
ok(F.cmbBuscar('precio', [{ t: 'decidir', id: 'x', titulo: 'Otro', sub: 'Precio', ts: 9 }, { t: 'decidir', id: 'y', titulo: 'El precio', ts: 1 }, { t: 'decidir', id: 'z', titulo: 'Precio de enero', ts: 0 }])[0].items.map((x) => x.id).join() === 'z,y,x', '3 · primero lo que empieza con la búsqueda, luego lo que la tiene en el título, luego lo demás');

/* 4 · tocar un resultado abre el elemento donde ya vive */
const llamadas = [];
const PV = { vista: 'temas', apag: { leer: 1 }, dec: null, esfera: null, abierto: null };
const cfg = { cola: { abrir: (id) => llamadas.push('cola:' + id) }, mapas: { abrir: (id) => llamadas.push('mapa:' + id) }, reportes: { abrir: (u) => llamadas.push('reporte:' + u) } };
const abrir = new Function('PV', 'cfg', 'CMB', 'llamadas', [
  'function cmbRecordar() {}', 'function cmbSalir() { llamadas.push("salir"); }', 'function cmbMostrar(a, v, ab) { llamadas.push("mostrar:" + v + (ab ? ":abierta" : "")); }',
  'function revMarcar(l) { llamadas.push("revisado:" + l.join(",")); }', 'function pendLista() { llamadas.push("lista:" + PV.vista + ":" + (PV.dec || PV.esfera || "")); }', 'function pvArriba() {}',
  'function pvVistaGuardada() { return "temas"; }', 'function phAbrir(x) { llamadas.push("phAbrir:" + x.id); }', 'function pruebaAbrir(p) { llamadas.push("pruebaAbrir:" + p.id); }',
  fuente('cmbAbrir'), 'return cmbAbrir;'].join('\n'))(PV, cfg, { q: 'x', vista: 'temas' }, llamadas);
const uno = (t, id) => items.filter((x) => x.t === t && x.id === id)[0];
const paso = (it, espera, m) => { llamadas.length = 0; abrir(it); ok(espera(llamadas.join(' ')), '4 · ' + m + ' (' + llamadas.join(' ') + ')'); };
paso(uno('decidir', 'a1'), (s) => PV.dec === 'a1' && /salir/.test(s) && /lista:temas:a1/.test(s) && !PV.apag.leer, 'Decidir abre Decidir con contexto, como su fila');
PV.dec = null;
paso(uno('noti', 'n1'), (s) => PV.abierto === 'n1' && PV.esfera === 'spacio' && /mostrar:n1/.test(s), 'una notificación se abre en su proyecto, abierta y a la vista');
paso(uno('proyecto', 'p:spacio›Precios'), (s) => PV.esfera === 'spacio' && PV.vista === 'temas' && /mostrar:Precios/.test(s), 'un subproyecto abre su proyecto en Temas, en ese subproyecto');
paso(uno('prueba', 'pr:p1'), (s) => /pruebaAbrir:pr:p1/.test(s) && !/salir/.test(s), 'una prueba por probar abre la prueba guiada (la búsqueda sigue)');
paso(uno('prueba', 'pv:x1'), (s) => /phAbrir:pv:x1/.test(s), 'un prototipo se abre como en Pruebas');
paso(uno('mapa', 'm:m1'), (s) => /mapa:m1/.test(s), 'un mapa abre ese mapa');
paso(uno('reporte', 'r:r1'), (s) => /revisado:rep:r1/.test(s) && /reporte:u/.test(s), 'un reporte abre su última entrega y queda revisado');
paso(uno('curso', 'c1'), (s) => /cola:c1/.test(s), 'un pedido en curso se abre como en su fila');

/* 5 · nada nuevo al Hub */
const todo = NOMBRES.concat(['cmbDatos', 'cmbPreparar', 'cmbInicio', 'cmbFila']).map(fuente).join('\n');
ok(!/\bfetch\(|ALMA\.|XMLHttpRequest/.test(todo), '5 · el buscador no llama al Hub: busca en lo que el Centro de mando ya tiene');
ok(/phTodo\(\)/.test(fuente('cmbEntrar')) && /mapCargar\(\)/.test(fuente('cmbEntrar')) && /repCargar\(\)/.test(fuente('cmbEntrar')) && /CMB\.pedido = true/.test(fuente('cmbEntrar')), '5 · lo que una pestaña carga aparte se pide una vez, con su acción de siempre');

process.exit(fallo);

/* LA CÁMARA BAJA A HEALTH (Juan, 31-dic-2026: «Esas transiciones tienen que ser seamless, como with ease»; A · Baja recta).
   Decisión 263 (docs/decisiones/263-la-camara-baja-a-health.md). Sin navegador: que la página y la app resuelvan el mismo viaje (la misma tabla que
   Pruebas/EscenaSalud de alma-app), que no se pase ni salte al cambiar de rumbo, y que la figura nunca pase por la página.
   node .github/salud-escena.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..'), leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const JS = leer('js/alma-salud-escena.js'), TAB = leer('js/alma-tablero.js'), INI = leer('alma/inicio.html'), T = JSON.parse(leer('.github/salud-escena.tabla.json'));
const codigo = JS.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:"'])\/\/[^\n]*/g, '$1');

/* la pieza corre con una página de mentira: solo lo que usa al cargarse */
const nada = () => {}, w = { addEventListener: nada, webkit: null }, d = { documentElement: { hasAttribute: () => false, toggleAttribute: nada }, addEventListener: nada, querySelector: () => null, getElementById: () => null };
vm.runInNewContext(JS, { window: w, document: d, setTimeout, clearTimeout, Math, Date });
const E = w.AlmaSaludEscena, mal = T.filas.filter((f) => { const p = E.punto(f, f.t); return Math.abs(p.s - f.s) > 1e-6 || Math.abs(p.v - f.v) > 1e-6; });
ok(T.filas.length >= 20 && !mal.length, '1 · la fórmula da lo mismo que la app en las ' + T.filas.length + ' filas de la tabla' + (mal.length ? '. Falla en ' + JSON.stringify(mal[0]) + '. Si cambias el resorte, cámbialo en los dos lados y en las dos tablas' : ''));
const ida = { s0: 0, v0: 0, g0: 0, meta: 1 }; let antes = 0, sube = true;
for (let t = 0; t < 4; t += 1 / 120) { const s = E.punto(ida, t).s; if (s < antes || s > 1) sube = false; antes = s; }
ok(sube && E.punto(ida, 0).v === 0 && E.dura(ida) > 1.6 && E.dura(ida) < 2.8, '1 · baja derecho, arranca suave y llega (' + E.dura(ida).toFixed(2) + ' s hasta quedar quieta)');
let fuera = 0, salto = 0, x = { s0: 0, v0: 0, g0: 0, meta: 1 };
for (let i = 0; i < 300; i++) { const t = .03 + (i * 37 % 90) / 70, p = E.punto(x, t), n = { s0: p.s, v0: p.v, g0: x.meta + (x.g0 - x.meta) * Math.exp(-6.5 * t), meta: 1 - x.meta }, q = E.punto(n, 0); salto = Math.max(salto, Math.abs(q.s - p.s), Math.abs(q.v - p.v)); for (let k = 0; k < 40; k++) { const s = E.punto(n, k / 20).s; fuera = Math.max(fuera, -s, s - 1); } x = n; }
ok(fuera < 1e-9 && salto < 1e-9, '1 · al cambiar de rumbo sigue del mismo lugar, a la misma velocidad, y nunca se sale');

ok(/<script src="\.\.\/js\/alma-salud-escena\.js\?v=[^"]+"><\/script>/.test(INI) && /AlmaSaludEscena\.bandera\(!!e\.saludEnEscena\)/.test(INI), '2 · el inicio la carga y le pasa saludEnEscena de la app');
ok(/salud: \{ nombre: "Health", abre: \{ hace: "salud" \}, solo: "salud" \}/.test(TAB) && /cuerpo: \{ nombre: "Body", abre: \{ hace: "cuerpo" \}, solo: "salud" \}/.test(TAB), '2 · Health y Body van en la tabla del menú, solo en una app que sabe (nadie llega a una pantalla vacía)');
ok((TAB.match(/"salud", "cuerpo"/g) || []).length === 2, '2 · Health y Body van juntos en los dos órdenes del menú');
ok(!/requestAnimationFrame|setInterval/.test(codigo) && /\.animate\(/.test(codigo), '3 · el viaje va en Web Animations, sin un bucle propio');
ok(!/d\.body\.animate|body\.style\.transform/.test(codigo) && /composite: "add"/.test(codigo), '3 · se mueve cada pieza del inicio y no el cuerpo de la página: el menú de verdad se queda quieto');
ok(/t\.n < S\.n/.test(codigo) && /ESPERA_MS\)/.test(codigo) && /accion: "health"/.test(codigo), '4 · un mensaje viejo no manda, y si la app no contesta Health abre como siempre');
ok(/data-salud-calma/.test(codigo) && E.dura({ s0: 0, v0: 0, g0: 1, meta: 1, reducido: true }) <= .3, '4 · con «Reducir movimiento», un cruce corto sin viaje');
/* Body (s = 2): el inicio ya está arriba y no se mueve más; el menú marca la opción que toca */
ok(/Math\.min\(1, i === pasos \? t\.meta : punto\(t, D \* i \/ pasos\)\.s\)/.test(codigo) && /opcion\(meta === 2 \? "cuerpo" : "salud"\)/.test(codigo) && !/S\.meta === 1/.test(codigo), '4 · en Body el inicio se queda arriba, el menú marca Body y se vuelve igual que desde Health');
ok(!/escaneo|malla|figura/i.test(codigo) && !/fetch\(|XMLHttpRequest|localStorage/.test(codigo), '5 · ni la figura ni los datos pasan por la página, y no guarda ni manda nada');
/* Health es solo de Juan: sale() y abrirApp() de verdad, con cada cuenta y cada app */
const trozo = (de, a) => { const i = TAB.indexOf(de), j = TAB.indexOf(a, i); return i < 0 || j < 0 ? "" : TAB.slice(i, j); };
function cuenta(principal, app, sabe) {
  const hechos = [], AlmaAreas = { puede: () => principal }, caja = { AlmaAreas, w: { AlmaAreas, webkit: app ? { messageHandlers: { alma: {} } } : null }, d: { documentElement: { hasAttribute: (x) => x === 'data-salud' && sabe } },
    APPS: Object.fromEntries(['salud', 'cuerpo'].map((k) => [k, { abre: { hace: k }, solo: (TAB.match(new RegExp(k + ': \\{ nombre: "[^"]+", abre: \\{ hace: "' + k + '" \\}, solo: "(\\w+)"')) || [])[1] }])),
    HACE: { salud: () => hechos.push('salud'), cuerpo: () => hechos.push('cuerpo') }, T: { abierto: false } };
  vm.runInNewContext(trozo('  function enApp()', '  /* ¿Sale en el menú?') + trozo('  function sale(k)', '  function ordenMenu()') + trozo('  function abrirApp(', '  /* ── Entretenimiento') +
    ';sale_ = ["salud", "cuerpo"].filter(sale); abre_ = ["salud", "cuerpo"].filter(function (k) { return abrirApp(k); });', caja);
  return [caja.sale_.length, caja.abre_.length, hechos.length].join();
}
ok(cuenta(true, true, true) === '2,2,2', '6 · Juan, en una app que sabe: Health y Body salen y abren');
ok(cuenta(false, true, true) === '0,0,0', '6 · otra cuenta no lo ve: ni sale en el menú ni abre');
ok(cuenta(true, false, true) === '0,0,0' && cuenta(true, true, false) === '0,0,0', '6 · sin la app, o con una que no sabe, tampoco');
process.exit(fallo);

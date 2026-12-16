/* LOS 4 VIVEN EN LA ISLA (Decisión 062, docs/decisiones/062-los-4-viven-en-la-isla.md; Juan, 15-dic-2026: «Siempre que
   tengamos alguna pantalla donde intervienen los 4 fantásticos, salen siempre del Island Bar. Ya cuando descansan van y se
   posicionan en el Island Bar, disponibles» y «Las tareas que están orbitando cuando se resuelven… pum, se va para allá,
   como que se convierte en un destello y Alma se lo manda a los 4 fantásticos para que lo archiven»). Esta revisión cuida:
   1. Dónde viven (AlmaIslaReglas.dondeViven): en la app, la isla de verdad; en el navegador del iPad o la computadora, la
      isla virtual debajo de la barra; en el navegador del iPhone, arriba al centro (nunca dos islas).
   2. Su casa (casa): visibles junto a la isla (la oreja del iPhone, los lados del iPad), los mismos asientos de la isla;
      sin isla, por encima del borde de arriba. asientos sale de casa (una sola función).
   3. Salir y volver: de la casa al trabajo y de vuelta, uno tras otro, en curva, sin pasos atrás; los mismos números que la
      app (alma-app: LosCuatroIslaReglas.Num, en segundos a la base de 0,6).
   3b. El vuelo Weebo y su punto (Juan, 16-dic-2026: «el glow de cada uno fuera un poco más intenso. Los círculos de cada
      uno fueran un poco más pequeños. Me gusta que vayan cambiando su forma dependiendo del movimiento… cuando se mueven
      por la pantalla, todos los 4 fantásticos se deben mover con el movimiento weebo»): weebo se pasa un poquito y vuelve,
      se estira al ir y se aplasta al frenar, llega justo; con reducir movimiento, directo; las mismas muestras que la app
      (LosCuatroIslaReglas.weebo) y el mismo tamaño y halo (LOS4.tamano, LOS4.halo) en la barra y en la isla.
   4. Archivar en la isla (archivar): el plan de cada lugar, como mucho 3 destellos y nunca más de 3 por segundo, el resto
      contado, el puente solo en la app, un fundido con reducir movimiento.
   5. El código: la isla deja a Los 4 en su casa al descansar (solo entran con un aviso) y recibe lo que llega; el inicio
      archiva solo lo que el Hub da por listo, con la física de siempre y el gesto de la roca, sin milisegundos sueltos.
   6. Ninguna pantalla nueva pinta a Los 4 (AlmaCuatroColores) sin pasar por la isla (AlmaIslaReglas o AlmaIsla).
   Decisión 062 (docs/decisiones/062-los-4-viven-en-la-isla.md)
   Uso: node .github/los4-isla.js */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const REG = require(path.join(R, 'js/alma-isla-reglas.js'));
const isla = fs.readFileSync(path.join(R, 'js/alma-isla.js'), 'utf8'), ini = fs.readFileSync(path.join(R, 'alma/inicio.html'), 'utf8');
const cerca = (a, b, e) => Math.abs(a - b) < (e || 0.01), cercaP = (a, b, e) => cerca(a.x, b.x, e) && cerca(a.y, b.y, e);

/* 1 · dónde viven */
const app = REG.dondeViven({ ancho: 393, alto: 852, arriba: 59, app: true }), safTel = REG.dondeViven({ ancho: 393, alto: 852, arriba: 0 });
const safPad = REG.dondeViven({ ancho: 1024, alto: 1366, arriba: 0, barra: 52 }), appPad = REG.dondeViven({ ancho: 1024, alto: 1366, arriba: 24, app: true });
ok(app.modo === 'isla' && app.ap.tipo === 'iphone' && appPad.modo === 'isla' && appPad.ap.tipo === 'ipad', '1 · en la app viven en la isla de verdad (iPhone e iPad)');
ok(safTel.modo === 'arriba' && safTel.ap === null, '1 · en el navegador del iPhone: arriba al centro, sin isla virtual (nunca dos islas)');
ok(safPad.modo === 'virtual' && safPad.ap.virtual && safPad.ap.isla.y >= 52, '1 · en el navegador del iPad o la computadora: la isla virtual, debajo de la barra de arriba');
ok(REG.dondeViven({ ancho: 1024, alto: 1366, arriba: 0, app: true }).modo === 'arriba', '1 · en la app sin isla (un aparato raro): arriba, nunca una isla virtual');

/* 2 · su casa */
const as = REG.asientos(app.ap), c0 = REG.casa(0, app.ap), c3 = REG.casa(3, app.ap);
ok(cercaP(as.coordinador, c0) && cercaP(as.revisor, c3), '2 · los asientos de la isla son su casa (una sola función)');
ok(cerca(c0.x, 133.5 - 39.5) && cerca(c3.x, 133.5 - 39.5 + 3 * 10.5) && c3.x < 133.5, '2 · iPhone: en la oreja (39,5 pt antes de la isla, cada 10,5), nunca encima de la cámara');
const p = [0, 1, 2, 3].map((i) => REG.casa(i, appPad.ap));
ok(p[0].x < p[1].x && p[1].x < 512 && p[2].x > 512 && p[2].x < p[3].x && cerca(p[1].x, 512 - 47) && cerca(p[0].x, 512 - 66), '2 · iPad: dos a cada lado de su isla (15 de aire, 19 entre uno y otro)');
const a0 = REG.casa(0, null, 390), a3 = REG.casa(3, null, 390);
ok(cerca(a0.y, -12) && cerca((a0.x + a3.x) / 2, 195), '2 · sin isla: esperan arriba al centro, por encima del borde');

/* 3 · salir y volver */
const L = REG.LOS4, t = { x: 120, y: 500 };
ok(cerca(L.sale_ms / 0.6, 1100) && cerca(L.vuelve_ms / 0.6, 900) && cerca(L.escalon_ms / 0.6, 150) && L.arco === 40 && L.reposo === 0.55 && L.oreja_desde === 39.5 && L.oreja_paso === 10.5 && L.ipad_aire === 15 && L.ipad_paso === 19 && L.arriba_fuera === 12 && L.arriba_paso === 14,
  '3 · los mismos números que la app (LosCuatroIslaReglas.Num: 1,1 s · 0,9 s · 0,15 s · 40 · 0,55)');
const s0 = REG.salir(0, app.ap, 393, t, 0), s1 = REG.salir(0, app.ap, 393, t, L.sale_ms);
ok(cercaP(s0, c0) && cerca(s0.escala, L.reposo) && cercaP(s1, t) && cerca(s1.escala, 1), '3 · salir: de su casa (chiquito) a su trabajo (de su tamaño)');
ok(REG.salir(3, app.ap, 393, t, 3 * L.escalon_ms).u === 0 && REG.salir(3, app.ap, 393, t, 3 * L.escalon_ms + 60).u > 0, '3 · salir: uno tras otro');
const m = REG.salir(0, app.ap, 393, t, L.sale_ms / 2);
ok(!cercaP(m, { x: (c0.x + t.x) / 2, y: (c0.y + t.y) / 2 }, 1), '3 · salir: en curva, nunca en línea recta');
let antes = -1, sube = true; for (let k = 0; k <= 40; k++) { const u = REG.salir(1, appPad.ap, 1024, t, k * 30).u; if (u < antes) sube = false; antes = u; }
ok(sube, '3 · salir: sin pasos atrás (sin saltos)');
const v1 = REG.volver(2, app.ap, 393, t, L.vuelve_ms + 2 * L.escalon_ms);
ok(cercaP(REG.volver(2, app.ap, 393, t, 0), t) && cercaP(v1, REG.casa(2, app.ap)) && cerca(v1.escala, L.reposo), '3 · volver: a su casa en la isla, chiquito pero visible');

/* 3b · el vuelo Weebo y su punto */
ok(L.tamano === 0.8 && L.halo === 1.6 && L.resorte_z === 0.66 && L.resorte_w === 7.5 && L.pasa === 16 && L.mece === 9 && L.mece_vueltas === 1.5 && L.desfase === 0.9 && L.salto === 10 && L.vuelta === 7 && L.corto === 160 && L.estira === 0.0005 && L.aplasta === 0.00015 && L.estira_min === 0.78 && L.estira_max === 1.4,
  '3b · los mismos números que la app (LosCuatroIslaReglas.Num: tamano 0,8 · halo 1,6 · resorte 0,66/7,5 · se pasa hasta 16 · mece 9 · salto 10 · vuelta 7 · estira 0,78…1,4)');
const W0 = { x: 94, y: 29.67 }, W1 = { x: 300, y: 700 }, wb = (i, f, suave) => REG.weebo(i, W0, W1, f * L.sale_ms + i * L.escalon_ms, L.sale_ms, suave);
/* las mismas muestras en alma-app (Pruebas/LosCuatroIsla/main.swift): si una cambia, cambian las dos */
const MUESTRAS = [[0, 0.45, 310.736, 709.075, 0.78], [2, 0.45, 296.509, 703.618, 0.78], [1, 0.7, 295.915, 714.101, 0.9803], [3, 0.2, 245.108, 248.140, 1.4], [1, 0.3, 261.928, 500.997, 1.1383]];
ok(MUESTRAS.every(([i, f, x, y, e]) => { const c = wb(i, f); return cerca(c.x, x, 0.01) && cerca(c.y, y, 0.01) && cerca(c.estira, e, 0.001); }), '3b · el vuelo: las mismas muestras que la app (una sola cuenta en los dos lados)');
let maxQ = 0, minE = 9, maxE = 0; for (let i = 0; i < 4; i++) for (let k = 0; k <= 200; k++) { const c = wb(i, k / 200); maxQ = Math.max(maxQ, c.llega); minE = Math.min(minE, c.estira); maxE = Math.max(maxE, c.estira); }
let pasa = 0; for (let k = 0; k <= 200; k++) { const c = wb(1, k / 200); pasa = Math.max(pasa, c.y - W1.y); }
ok(maxQ > 1.02 && maxQ < 1.1 && pasa > 4 && pasa <= L.pasa + L.mece, '3b · se pasa un poquito al llegar (' + pasa.toFixed(1) + ' pt) y vuelve con resorte');
ok(maxE > 1.2 && minE < 0.9 && minE >= L.estira_min && maxE <= L.estira_max, '3b · flexible: se estira hacia donde va y se aplasta al frenar, sin pasarse (' + minE.toFixed(2) + '…' + maxE.toFixed(2) + ')');
ok(cercaP(wb(2, 1), W1) && wb(2, 1).estira === 1 && cercaP(wb(0, 0), W0) && wb(0, 0).estira === 1, '3b · sale de donde está y llega justo, redondo (sin estirarse quieto)');
const sv = wb(2, 0.45, true), lado = (sv.x - W0.x) * (W1.y - W0.y) - (sv.y - W0.y) * (W1.x - W0.x);
ok(Math.abs(lado) < 1e-6 && sv.estira === 1, '3b · con reducir movimiento: directo y suave, sin vueltitas ni estirarse');
const corto = REG.weebo(2, { x: 0, y: 0 }, { x: 20, y: 0 }, 0.4 * L.sale_ms + 2 * L.escalon_ms, L.sale_ms);
ok(Math.abs(corto.y) < 6, '3b · un brinco corto no hace piruetas grandes (todo lo de lado escala con la distancia)');
ok(/REG\.weebo\(/.test(isla) && /REG\.estiraCss\(/.test(isla) && /prefers-reduced-motion: reduce\)"\)\.matches/.test(isla) && /REG\.LOS4\.tamano/.test(isla) && /REG\.LOS4\.halo/.test(isla),
  '3b · la isla: Los 4 viajan con weebo (y su deformación), directo con reducir movimiento, con el tamaño y el halo de LOS4');
ok(/L4\.tamano/.test(ini) && /L4\.halo/.test(ini) && /var\(--c4-tam, 1\)/.test(ini) && /var\(--c4-halo, 1\)/.test(ini) && /AlmaCuatroColores\.halo\(r\)/.test(ini),
  '3b · la barra del inicio: el puntito con el tamaño y el halo de LOS4 (y el blanco con su halo frío)');

/* 4 · archivar en la isla */
const T = (n) => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, nombre: ['Revisar la lista del súper de la semana', 'Correo para el banco', 'Informe', 'Mesa', 'Otra', 'Y otra', 'Más'][i] }));
ok(REG.archivar({ ancho: 393, tareas: [] }) === null && REG.archivar(null) === null, '4 · sin tareas, nada');
const u1 = REG.archivar({ ancho: 393, alto: 852, arriba: 59, app: true, tareas: T(1) });
ok(u1.modo === 'isla' && u1.aviso === 'isla' && u1.quien === 'Archivado' && u1.texto.length <= REG.ARCHIVAR.corto && /…$/.test(u1.texto) && cercaP(u1.destino, as.centro), '4 · una en la app: a la isla de verdad, «Archivado» y el nombre corto');
ok(u1.puente && u1.puente.accion === 'archivar' && u1.puente.tareas.length === 1 && u1.puente.resto === 0, '4 · en la app, el puente { accion: "archivar" } para que el iPhone lo sienta');
const u7 = REG.archivar({ ancho: 1024, alto: 1366, arriba: 0, barra: 52, tareas: T(7) });
ok(u7.modo === 'virtual' && u7.fila.length === 3 && u7.resto === 4 && u7.quien === '7 archivadas' && /y 4 más$/.test(u7.texto) && u7.puente === null, '4 · siete en el iPad: 3 destellos, «7 archivadas» y el resto contado; sin puente fuera de la app');
ok(u7.fila.every((f, i) => f.espera_ms === i * REG.ARCHIVAR.fila_ms) && REG.ARCHIVAR.max <= 3 && REG.ARCHIVAR.cada_ms >= 1000, '4 · en fila, como mucho 3 destellos y nunca dos tandas en menos de un segundo (≤ 3 por segundo)');
const tel = REG.archivar({ ancho: 390, alto: 844, arriba: 0, tareas: T(1) });
ok(tel.modo === 'arriba' && tel.aviso === 'pagina' && tel.destino.y < 0 && cerca(tel.destino.x, 195), '4 · el navegador del iPhone: sube bajo la isla de verdad y el aviso sale en la página');
ok(REG.archivar({ ancho: 390, tareas: [{ nombre: 'x', tinte: 'url(javascript:1)' }] }).fila[0].tinte === REG.ARCHIVAR.tinte && REG.archivar({ ancho: 390, tareas: [{ nombre: 'x', tinte: '#abc' }] }).fila[0].tinte === '#abc', '4 · el tinte solo es un color (#rgb o #rrggbb)');
ok(REG.archivar({ ancho: 390, reducir: true, tareas: T(2) }).fundido === true, '4 · con reducir movimiento: un fundido');

/* 5 · el código */
const reg = fs.readFileSync(path.join(R, 'js/alma-isla-reglas.js'), 'utf8');
ok(/R\.asientos = function[\s\S]{0,200}R\.casa\(i, ap\)/.test(reg), '5 · asientos sale de casa');
ok(/var dentro = adentro;/.test(isla) && /REG\.LOS4\.escalon_ms/.test(isla), '5 · la isla: descansando se quedan en su casa (solo entran con un aviso), uno tras otro con LOS4');
ok(/a\.recibe > 0/.test(isla) && /x\.virtual/.test(isla) && /REG\.dondeViven/.test(isla), '5 · la isla recibe lo que llega (recibe) y pone la isla virtual solo para ese aviso (dondeViven)');
const term = (ini.match(/function terminar\(x\) \{[\s\S]*?\n  \}/) || [''])[0];
ok(/x\.estado === "listo" && !x\.archivo/.test(term) && !/archivarPronto/.test((ini.match(/function preguntar\(x\) \{[\s\S]*?\n  \}/) || [''])[0]), '5 · el inicio archiva solo lo que el Hub da por listo (abrirlo no cuenta)');
const arch = (ini.match(/function archivarTanda\(\) \{[\s\S]*?function archivoAviso/) || [''])[0];
ok(/AlmaIslaReglas|REG\.archivar\(/.test(arch) && /AlmaFisica\.llevar\(/.test(arch) && /SANav\.rocaGesto\("listo"\)/.test(arch), '5 · el destello: el plan de archivar, la física de siempre (llevar) y el gesto «listo» de la roca');
ok(!/setTimeout\([^;]*,\s*\d{2,}\s*\)/.test(arch), '5 · sin milisegundos sueltos (todo pasa por rm = SANav.rocaMs)');

/* 6 · ninguna pantalla pinta a Los 4 sin la isla */
const CONOCIDAS = {
  'js/alma-cuatro-colores.js': 'su fuente (los colores y la chispa)',
  'js/alma-organigrama.js': 'Tu equipo: el organigrama dibuja a Los 4 como esferas del mapa, no salen a trabajar',
  'js/sa-esfera.js': 'la esfera de encargo: solo el color del punto de quien la tiene'
};
const fuera = [];
(function andar(dir) {
  for (const n of fs.readdirSync(path.join(R, dir))) {
    if (/^(node_modules|\.git|\.github)$/.test(n)) continue;
    const f = path.join(dir, n), st = fs.statSync(path.join(R, f));
    if (st.isDirectory()) { andar(f); continue; }
    if (!/\.(html|js)$/.test(n)) continue;
    const s = fs.readFileSync(path.join(R, f), 'utf8');
    if (/AlmaCuatroColores/.test(s) && !/AlmaIslaReglas|AlmaIsla\./.test(s) && !CONOCIDAS[f.split(path.sep).join('/')]) fuera.push(f);
  }
})('.');
ok(!fuera.length, '6 · Los 4 salen de la isla: ' + (fuera.length ? fuera.join(', ') + ' los pinta sin AlmaIslaReglas (casa / salir / volver) ni AlmaIsla: ponlos con esa pieza' : 'toda pantalla que los pinta pasa por la isla'));

console.log(fallo ? 'Los 4 en la isla: FALLA' : 'Los 4 viven en la isla: todo bien');
process.exit(fallo);

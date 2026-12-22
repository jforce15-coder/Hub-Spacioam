/* LOS 4 VIVEN EN LA ISLA (Decisión 062, docs/decisiones/062-los-4-viven-en-la-isla.md; Juan, 15-dic-2026: «Siempre que
   tengamos alguna pantalla donde intervienen los 4 fantásticos, salen siempre del Island Bar. Ya cuando descansan van y se
   posicionan en el Island Bar, disponibles» y «Las tareas que están orbitando cuando se resuelven… pum, se va para allá,
   como que se convierte en un destello y Alma se lo manda a los 4 fantásticos para que lo archiven»). Esta revisión cuida:
   1. Dónde viven (AlmaIslaReglas.dondeViven): en la app, la isla de verdad; en el navegador del iPad o la computadora, la
      isla virtual debajo de la barra; en el navegador del iPhone, arriba al centro (nunca dos islas).
   2. Su casa (casa): visibles junto a la isla, los 4 juntos (sin lado, la oreja de la izquierda, también en el iPad), los
      mismos asientos de la isla; sin isla, por encima del borde de arriba. asientos sale de casa (una sola función).
   3. Salir y volver: de la casa al trabajo y de vuelta, uno tras otro, en curva, sin pasos atrás; los mismos números que la
      app (alma-app: LosCuatroIslaReglas.Num, en segundos a la base de 0,6).
   3b. El vuelo Weebo y su punto (Juan, 16-dic-2026: «el glow de cada uno fuera un poco más intenso. Los círculos de cada
      uno fueran un poco más pequeños. Me gusta que vayan cambiando su forma dependiendo del movimiento… cuando se mueven
      por la pantalla, todos los 4 fantásticos se deben mover con el movimiento weebo»): weebo se pasa un poquito y vuelve,
      se estira al ir y se aplasta al frenar, llega justo; con reducir movimiento, directo; las mismas muestras que la app
      (LosCuatroIslaReglas.weebo) y el mismo tamaño y halo (LOS4.tamano, LOS4.halo) en la barra y en la isla.
   3c. Neón y la Espera viva (Juan, 16-dic-2026): los colores en neón desde su única fuente (núcleo casi blanco, peach orange,
      el Revisor amarillo), legibles en claro y en oscuro y sin copias; en espera, cada uno a su manera con piezas que ya
      existían, nunca dos a la vez ni lo mismo, charlas de vecinos cada 3 a 5 ciclos, con reducir movimiento solo respiran;
      las mismas muestras que la app (LosCuatroIslaReglas.espera); animaciones del navegador sin relojes propios.
   4. Archivar en la isla (archivar): el plan de cada lugar, como mucho 3 destellos y nunca más de 3 por segundo, el resto
      contado, el puente solo en la app, un fundido con reducir movimiento.
   4b. La Entrega a Los 4, forma C (Juan, 18-dic-2026: «El Coordinador baja a buscarlo»; Decisión 128): entregaForma, el
      inicio con buscarTanda y la isla con AlmaIsla.buscar (el Coordinador nunca se queda abajo).
   5. El código: la isla deja a Los 4 en su casa al descansar (solo entran con un aviso) y recibe lo que llega; el inicio
      archiva solo lo que el Hub da por listo, con la física de siempre y el gesto de la roca, sin milisegundos sueltos.
   6. (Vive en .github/piezas.js, paso 4: Una pieza por cosa, Decisión 136.) Ninguna pantalla nueva pinta a Los 4 sin la isla.
   7. Adentro y afuera, híbrido, nunca 2 y 2 (Juan, 16-dic-2026: «estén en un lado o estén en el otro o estén abajo… no me
      gusta que estén 2 de un lado y 2 del otro. Eso lo quiero eliminar»): en cada aparato y cada lado (izquierda, derecha,
      debajo) los 4 van juntos en fila; adentro de la isla grande, juntos a un lado de la cámara; ladoAfuera nunca repite
      el lado del bloque anterior y el contexto manda; estado: 30 s adentro al terminar y luego afuera; las mismas
      muestras que la app (LosCuatroIslaReglas: ladoAfuera, estado, casa con lado, casaAdentro); y ningún par [[0, 1], [2, 3]].
   3d. Nunca por encima de la isla (16-dic-2026: al entrar a la isla grande del iPad, de 18 pt de alto, el resorte del vuelo
      se pasaba hasta 16 pt y Los 4 se salían ~100 ms por arriba): en cada aparato y entre todos sus lugares (cada lado,
      adentro de la isla grande, el centro), con techo(ap) el centro de cada uno nunca sube a menos de LOS4.techo del borde
      de arriba de la isla, sin saltos y llegando justo; sin techo el iPad sí se salía (por eso existe); la isla y salir/volver
      lo usan; las mismas muestras que la app (LosCuatroIslaReglas.weebo con techo).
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
ok(p.every((q, i) => q.x < 512 - 32 && (!i || cerca(q.x - p[i - 1].x, 19))) && cerca(p[3].x, 512 - 32 - 15), '2 · iPad: sin lado, los 4 juntos a la izquierda de su isla (15 de aire, 19 entre uno y otro), nunca dos a cada lado');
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
  '3b · la barra del inicio: el puntito con el tamaño y el halo de LOS4 (su halo, el de su fuente)');

/* 3d · nunca por encima de la isla */
ok(L.techo === 5 && L.techo_suave === 6 && REG.techo(null) === null && cerca(REG.techo(appPad.ap), appPad.ap.isla.y + 5),
  '3d · los mismos números que la app (LosCuatroIslaReglas.Num: techo 5 · techo_suave 6) y el techo es el borde de arriba de la isla más 5');
const APS_T = { 'iPhone': app.ap, 'iPhone grande': REG.aparato({ ancho: 430, alto: 932, arriba: 59 }), 'iPad': appPad.ap, 'iPad 820': REG.aparato({ ancho: 820, alto: 1180, arriba: 24 }), 'iPad virtual': safPad.ap };
let salenT = [], sinTechoIpad = 9, malT = [];
Object.keys(APS_T).forEach((n) => {
  const ap = APS_T[n], I = ap.isla, te = REG.techo(ap), lug = [['centro', () => ({ x: I.x + I.w / 2, y: I.y + I.h / 2 })]];
  REG.LADOS.forEach((l) => { lug.push([l, (i) => REG.casa(i, ap, ap.ancho, l)]); lug.push(['adentro ' + l, (i) => REG.casaAdentro(i, ap, l)]); });
  let peor = 9e9;
  lug.forEach(([na, fa]) => lug.forEach(([nb, fb]) => { if (na === nb) return; for (let i = 0; i < 4; i++) {
    let antes = null, salto = 0;
    for (let k = 0; k <= 240; k++) {
      const ms = k / 240 * L.sale_ms + i * L.escalon_ms, c = REG.weebo(i, fa(i), fb(i), ms, L.sale_ms, false, te);
      peor = Math.min(peor, c.y - te); if (antes) salto = Math.max(salto, Math.hypot(c.x - antes.x, c.y - antes.y)); antes = c;
      if (n === 'iPad') sinTechoIpad = Math.min(sinTechoIpad, REG.weebo(i, fa(i), fb(i), ms, L.sale_ms).y - I.y);
    }
    const fin = REG.weebo(i, fa(i), fb(i), L.sale_ms + i * L.escalon_ms, L.sale_ms, false, te), ini0 = REG.weebo(i, fa(i), fb(i), i * L.escalon_ms, L.sale_ms, false, te);
    if (!cercaP(fin, fb(i), 1e-9) || !cercaP(ini0, fa(i), 1e-9) || salto > 6) malT.push(n + ' ' + na + '→' + nb + ' #' + i);
  } }));
  if (peor < 0) salenT.push(n + ' (' + peor.toFixed(1) + ' pt)');
});
ok(!salenT.length, '3d · nunca por encima de la isla: en el iPhone, el iPad y la isla virtual, entre cada lado, adentro y el centro, el centro de cada uno queda a 5 pt o más del borde de arriba' + (salenT.length ? ' (se sale: ' + salenT.join(', ') + ')' : ''));
ok(!malT.length, '3d · con techo, sin saltos, sale de donde está y llega justo' + (malT.length ? ' (falla: ' + malT.slice(0, 4).join(', ') + ')' : ''));
ok(sinTechoIpad < 0, '3d · sin techo, el resorte del iPad sí sacaba a Los 4 por arriba (' + sinTechoIpad.toFixed(1) + ' pt): el techo hace falta');
const sb = REG.weebo(2, REG.casa(2, appPad.ap, 1024, 'debajo'), REG.casaAdentro(2, appPad.ap), 0.45 * L.sale_ms + 2 * L.escalon_ms, L.sale_ms, true, REG.techo(appPad.ap));
ok(sb.estira === 1 && cerca(REG.bajoTecho(40, { y: 30 }, { y: 30 }, 8), 40) && cerca(REG.bajoTecho(-50, { y: 30 }, { y: 30 }, 8), 8, 1e-3) && REG.bajoTecho(-50, { y: 30 }, { y: 30 }, 8) > 8 && REG.bajoTecho(-50, { y: 30 }, { y: 30 }, null) === -50,
  '3d · bajoTecho: igual lejos del techo, se acerca sin llegar nunca, sin techo no toca nada; con reducir movimiento, directo');
/* las mismas muestras en alma-app (Pruebas/LosCuatroIsla/main.swift, iPad 1024 × 1366 con 24 arriba: de debajo a adentro, con techo) */
/* Decisión 087 (17-dic-2026): la isla plegada del iPad mide la barra de estado (y 0, alto 24): muestras nuevas. alma-app las
   toma en su PR de la isla (LosCuatroIslaReglas y AlmaEnIslaReglas, después de alma-app #391). */
const TECHO_MUESTRAS = [[0, 0.45, 499.15, 9.564, 0.8718], [1, 0.5, 508.218, 8.942, 0.9848], [3, 0.6, 522.632, 9.108, 1.0022], [0, 0.7, 501.044, 9.706, 0.9614]];
ok(TECHO_MUESTRAS.every(([i, f, x, y, e]) => { const c = REG.weebo(i, REG.casa(i, appPad.ap, 1024, 'debajo'), REG.casaAdentro(i, appPad.ap, 'izquierda'), f * L.sale_ms + i * L.escalon_ms, L.sale_ms, false, REG.techo(appPad.ap)); return cerca(c.x, x, 0.01) && cerca(c.y, y, 0.01) && cerca(c.estira, e, 0.001); }),
  '3d · con techo: las mismas muestras que la app (una sola cuenta en los dos lados)');
const regSrc = fs.readFileSync(path.join(R, 'js/alma-isla-reglas.js'), 'utf8');
ok(/techo: REG\.techo\(S\.ap\)/.test(isla) && /REG\.weebo\([^)]*v\.techo\)/.test(isla) && (regSrc.match(/suave, R\.techo\(ap\)\)/g) || []).length === 2,
  '3d · la isla vuela con el techo de su aparato (REG.techo(S.ap)) y salir/volver con el suyo');

/* 3c · neón y la Espera viva (Juan, 16-dic-2026: «El color del centro del círculo, más intenso, casi neón… El naranja no es
   naranja: es un peach orange… el blanco: en su lugar va el amarillo… Estado pasivo: no deberían estar rebotando. Tal vez
   rebotar un par de veces, pero nunca al mismo tiempo… A veces interactúan entre ellos… nunca se quedan quietos del todo») */
const colW = { document: { documentElement: { style: { setProperty() {} } } } };
new Function('window', fs.readFileSync(path.join(R, 'js/alma-cuatro-colores.js'), 'utf8'))(colW);
const COL = colW.AlmaCuatroColores;
/* los mismos en alma-app (SesionesReglas.Rol: nucleoHex, colorHex, haloHex; Pruebas/LosCuatroIsla): si uno cambia, cambian los dos */
const NEON = { coordinador: ['#FFF2EA', '#FFA675', '#FF7A45', '#FF9A62'], buscador: ['#EDFFF4', '#4DF59A', '#0FBF5C', '#22DD77'],
  navegador: ['#EEF5FF', '#5EA4FF', '#1F6BFF', '#3D8BFF'], revisor: ['#FFFBE3', '#FFDD3C', '#EA9600', '#FFC800'] };
const rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255);
const lum = (h) => { const c = rgb(h).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const tono = (h) => { const [r, g, b] = rgb(h), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; if (!d) return { h: 0, s: 0 }; let t = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: (t * 60 + 360) % 360, s: d / (1 - Math.abs(M + m - 1)) }; };
ok(JSON.stringify(COL.roles) === JSON.stringify(NEON), '3c · los colores salen de su única fuente (AlmaCuatroColores.roles) y son los mismos de la app');
ok(Object.keys(NEON).every((r) => COL.punto(r) === NEON[r][3] && COL.halo(r) === NEON[r][2] && COL.nucleo(r) === NEON[r][0]), '3c · punto, halo (su borde) y núcleo de cada uno salen de la fuente');
ok(Object.keys(NEON).every((r) => lum(NEON[r][0]) > 0.85 && tono(NEON[r][1]).s > 0.85 && tono(NEON[r][3]).s > 0.7), '3c · como un tubo de neón: núcleo casi blanco, luz y punto saturados');
const tc = tono(NEON.coordinador[3]), tr = tono(NEON.revisor[3]);
ok(tc.h >= 15 && tc.h <= 25 && lum(NEON.coordinador[3]) > lum('#FF8A3D'), '3c · el naranja pasó a peach orange (tono ' + tc.h.toFixed(0) + '°, más claro que el naranja de antes)');
ok(tr.h >= 40 && tr.h <= 55 && tr.s > 0.9 && COL.punto('blanco') === NEON.revisor[3] && COL.punto('cuatro-blanco') === NEON.revisor[3] && COL.punto('amarillo') === NEON.revisor[3], '3c · el Revisor es amarillo (tono ' + tr.h.toFixed(0) + '°); el Hub todavía le dice «blanco» y se lee como su amarillo');
/* los fondos de verdad: la barra de día (el vidrio claro sobre el atardecer), blanco (Pagar) y la barra de noche y la isla */
const CLARO = { 'barra de día': '#E2DAD9', blanco: '#FFFFFF' }, OSCURO = { 'barra de noche': '#2A2425', isla: '#000000' };
const medidas = Object.keys(NEON).map((r) => r + ' ' + Object.keys(CLARO).map((f) => f + ' ' + contraste(NEON[r][2], CLARO[f]).toFixed(2)).join(' · ') + ' | ' + Object.keys(OSCURO).map((f) => f + ' ' + contraste(NEON[r][3], OSCURO[f]).toFixed(2)).join(' · '));
ok(Object.keys(NEON).every((r) => Object.values(CLARO).every((f) => contraste(NEON[r][2], f) >= 1.7)) && Object.keys(NEON).every((r) => Object.values(OSCURO).every((f) => contraste(NEON[r][3], f) >= 4.3)),
  '3c · se ven en claro (su halo ≥ 1,7:1) y en oscuro (su punto ≥ 4,3:1): ' + medidas.join(' ; '));
ok(contraste(NEON.revisor[2], CLARO['barra de día']) > contraste('#C9D2EA', CLARO['barra de día']), '3c · el amarillo se ve en claro mejor que el blanco de antes');
/* su borde en claro (el pedido de seguimiento del 16-dic-2026: en claro la chispa se veía pálida y lavada; el neón tiene que
   leerse en los dos temas): el mismo tono, más saturado y hondo, y el punto llega a 3:1 contra lo claro; el oscuro no cambia */
const BORDE = { coordinador: '#D54E00', buscador: '#008C40', navegador: '#1271FF', revisor: '#A87000' };
const medidasB = Object.keys(BORDE).map((r) => r + ' ' + Object.keys(CLARO).map((f) => f + ' ' + contraste(BORDE[r], CLARO[f]).toFixed(2)).join(' · '));
ok(JSON.stringify(COL.claros) === JSON.stringify(BORDE) && Object.keys(BORDE).every((r) => COL.claro(r) === BORDE[r]) && COL.claro('blanco') === BORDE.revisor, '3c · el borde en claro sale de su única fuente (AlmaCuatroColores.claro) y es el mismo de la app (Rol.claroHex)');
ok(Object.keys(BORDE).every((r) => Object.values(CLARO).every((f) => contraste(BORDE[r], f) >= 3)), '3c · en claro el punto se lee: su borde llega a 3:1 contra la barra de día y el blanco: ' + medidasB.join(' ; '));
ok(Object.keys(BORDE).every((r) => { const a = tono(BORDE[r]).h, b = tono(NEON[r][3]).h, d = Math.min(Math.abs(a - b), 360 - Math.abs(a - b)); return d <= 10 && tono(BORDE[r]).s > 0.9; }), '3c · el borde es su mismo tono, más saturado (no otro color)');
const chB = COL.chispa('revisor');
/* el mini universo con la chispa (B; Juan, 16-dic-2026: «Se miran como que si fueran mini universos», y eligió B en el banco) */
const UNI = COL.universo;
ok(UNI.lado === 4.4 && UNI.R === 2.1 && UNI.nube === 32 && UNI.nucleo === 0.9 && UNI.punta === 0.42 && UNI.valle === 0.2 && UNI.aro === 0.78 && UNI.aroAncho === 0.44 && JSON.stringify(UNI.grupos) === JSON.stringify([{ k: 0.45, phi: 28, s: 11, dir: 1 }, { k: 0.8, phi: -52, s: 8, dir: 1 }, { k: 0.3, phi: 109, s: 15, dir: -1 }]) && JSON.stringify(UNI.titila) === '[1.6,2.2,2.9,1.9,2.5,3.3]' && UNI.borde.n === 14 && UNI.borde.s === 50,
  '3c · el mini universo B con los mismos números que la app (LosCuatroIslaReglas.Chispa): nube de 32 en 3 órbitas, borde de 14, núcleo, estrella y aro');
/* las mismas partículas que la app (el mismo azar con semilla): [k, nube|borde, i, r, th, rad] */
const MUESTRAS_P = [[0, 'nube', 0, 1.146345, 4.462646, 0.230003], [3, 'nube', 31, 0.539123, 3.74092, 0.377356], [1, 'borde', 5, 1.949101, 2.315866, 0.11408], [2, 'nube', 17, 0.873015, 5.537087, 0.287714]];
ok(MUESTRAS_P.every(([k, l, i, r, th, rad]) => { const q = COL.particulas(k)[l][i]; return Math.abs(q.r - r) < 1e-5 && Math.abs(q.th - th) < 1e-5 && Math.abs(q.rad - rad) < 1e-5; }), '3c · las mismas partículas que la app (las muestras de Pruebas/LosCuatroIsla)');
ok(UNI.titila.every((x) => x >= 1.5), '3c · titilan despacio: menos de 1 vez por segundo (nunca más de 3 destellos por segundo)');
const ptsB = (chB.match(/<polygon points="([^"]+)"/) || [])[1] || '', vB = ptsB.split(' ').map((p) => p.split(',').map(Number)), tipB = UNI.punta * UNI.R;
ok(vB.length === 8 && Math.abs(vB[0][1] + tipB) < 0.002 && vB.every((p, i) => Math.abs(Math.hypot(p[0], p[1]) - (i % 2 ? UNI.valle * tipB : tipB)) < 0.002), '3c · en el centro, la estrella de 4 puntas de la chispa (8 vértices, valles a 0,2, la primera punta arriba)');
ok((chB.match(/<circle class="c4-pt"/g) || []).length === 46 && (chB.match(/class="c4-gi/g) || []).length === 4 && /<g class="c4-rim" opacity="0">/.test(chB) && !/filter|blur|<animate/.test(chB), '3c · la nube: 32 partículas en 3 órbitas más su borde de 14 (apagado hasta que crece), sin filtros ni desenfoques: las mueve el navegador');
ok(/<circle class="c4-bo" r="0\.688" fill="none" stroke="#A87000" stroke-width="0\.388" opacity="0"\/>/.test(chB) && /<circle class="c4-bo" r="1\.89" fill="url\(#c4g-revisor-nc\)" opacity="0"\/>/.test(chB) && /--c4-ptc:url\(#c4g-revisor-pc\)/.test(chB) && chB.lastIndexOf('c4-bo') < chB.indexOf('<polygon'),
  '3c · en claro (apagado hasta que lo encienden): su núcleo, sus partículas y el aro de la estrella en su tono hondo');
const colTxt = fs.readFileSync(path.join(R, 'js/alma-cuatro-colores.js'), 'utf8');
ok(/@media \(prefers-reduced-motion: reduce\)\{\.c4-gi,\.c4-ti\{animation:none\}\}/.test(colTxt) && !/requestAnimationFrame|setInterval|setTimeout/.test(colTxt), '3c · con reducir movimiento las partículas quedan quietas; sin bucles propios');
ok(/\.isla4 \.i4-u\[data-e=\\"trabajando\\"\] \.c4-rim \{ opacity: 1; \}/.test(isla) && /\.isla4 \.i4-u\.dentro \.c4-gi, \.isla4 \.i4-u\.dentro \.c4-ti \{ animation: none; \}/.test(isla) && /\.isla4 \.i4-u:not\(\.adentro\) \.c4-pt, \.isla4 \.i4-tar \.ch \.c4-pt \{ fill: var\(--c4-ptc\); \}/.test(isla),
  '3c · la oreja: trabajando enciende su borde, adentro de la isla no anima y en claro sus partículas van en su tono hondo');
ok(/#tb-hora \.c4-m \.c4-pt \{ fill: var\(--c4-ptc\); \}/.test(ini) && /html\.c4-trabaja #tb-hora \.c4-u\[data-e="trabajando"\] \.c4-m \.c4-rim \{ opacity: 1; \}/.test(ini) && /html:not\(\.c4-trabaja\) #tb-hora \.c4-m :is\(\.c4-gi, \.c4-ti\) \{ animation: none; \}/.test(ini),
  '3c · la barra: de día sus partículas en su tono hondo, trabajando su borde y escondida sin animar');
const claroIsla = (isla.match(/@media \(prefers-color-scheme: light\) \{ \.isla4 \.i4-u \.c4-bo \{ opacity: 1; \}[^\n]*\n[^\n]*/) || [''])[0];
ok(claroIsla && /data-e=\\"apagado\\"\] svg \{ opacity: calc\(\.5 \* var\(--i4-halo, 1\)\)/.test(claroIsla) && /data-e=\\"libre\\"\] svg \{ opacity: 1; \}/.test(claroIsla) && !/scale|width|height/.test(claroIsla),
  '3c · la oreja en claro: la chispa descansa con más cuerpo y enciende su borde, sin crecer');
ok(/\[data-e=\\"apagado\\"\] svg \{ opacity: calc\(\.35 \* var\(--i4-halo, 1\)\); transform: scale\(\.55\); \}/.test(isla) && /\[data-e=\\"libre\\"\] svg \{ opacity: calc\(\.55 \* var\(--i4-halo, 1\)\); transform: scale\(\.75\); \}/.test(isla), '3c · en oscuro la oreja queda como estaba');
ok(/--cc:' \+ window\.AlmaCuatroColores\.claro\(r\)/.test(ini) && /:root:not\(\[data-tbo-estilo=a\]\) #tb-hora \.c4-u::before \{ box-shadow: inset 0 0 0 calc\(\.8px \* var\(--c4-tam, 1\)\) var\(--cc/.test(ini) && /:root:not\(\[data-tbo-estilo=a\]\):not\(\.c4-trabaja\) #tb-hora \.c4-u::before \{ opacity: 1; \}/.test(ini) && /:root:not\(\[data-tbo-estilo=a\]\) #tb-hora \.c4-m \.c4-bo \{ opacity: 1; \}/.test(ini),
  '3c · la barra de día: el punto con su borde por dentro (sin crecer), con más cuerpo y la chispa grande con su borde; trabajando se sigue apagando');
const VIEJOS = /#(FF8A3D|3DCB78|4C8DFF|C9D2EA|9AA6CC)\b/i, copias = [];
(function andar(dir) {
  for (const n of fs.readdirSync(path.join(R, dir))) {
    if (/^(node_modules|\.git|\.github|apps-script|docs|specs|pruebas)$/.test(n)) continue;
    const f = path.join(dir, n), st = fs.statSync(path.join(R, f));
    if (st.isDirectory()) { andar(f); continue; }
    if (!/\.(html|js|css)$/.test(n) || f.split(path.sep).join('/') === 'js/alma-cuatro-colores.js') continue;
    const s = fs.readFileSync(path.join(R, f), 'utf8');
    if (VIEJOS.test(s) || Object.values(NEON).concat([Object.values(BORDE)]).some((c) => c.some((h) => s.toUpperCase().includes(h)))) copias.push(f);
  }
})('.');
ok(!copias.length, '3c · nadie copia los colores de Los 4 ni deja los de antes (ni el halo frío del blanco): ' + (copias.length ? copias.join(', ') + ': léelos de AlmaCuatroColores' : 'ninguna copia'));
const L4H = fs.readFileSync(path.join(R, 'alma/los4.html'), 'utf8');
ok(/alma-cuatro-colores\.js\?v=/.test(L4H) && /AlmaCuatroColores\.punto\(/.test(L4H) && !/var COLOR = \{/.test(L4H), '3c · Sesiones de Los 4 (alma/los4.html) lee los colores de su fuente, sin su copia vieja');

/* la Espera viva: la regla pura */
const E = REG.ESPERA, CIC = E.turno_ms * E.turnos;
ok(E.turnos === 4 && E.turno_ms === 1200 && E.descansan_max === 1 && E.charla_racha === 4 && JSON.stringify(E.respira_ms) === '[1900,2240,2560,2080]' && E.respira === 0.04 && E.alto === 3.4 && E.lado === 2.6,
  '3c · los mismos números que la app (LosCuatroIslaReglas.Num: turno 2 s · respira 3,17/3,73/4,27/3,47 s · alto 3,4 · lado 2,6)');
const MUESTRAS_E = [[20261216, 0, 1781, 0, -0.5763, 1.0348, 1.2375, 'despereza'], [20261216, 3, 2603, -0.6164, -0.2094, 1.0107, 1.0358, 'vueltita'], [20261216, 1, 3699, -0.0649, -0.7682, 1.0144, 1, 'pasitos'], [20261216, 3, 5069, 0, -1.2288, 1.0396, 1.0112, 'rebote'], [20261216, 2, 7672, 0, 0.6552, 0.9091, 1, 'dormita'], [20261216, 1, 8768, 0, -0.5416, 0.9616, 1, 'picada'], [20261216, 2, 11097, -0.5168, -0.2203, 1.0252, 1.0308, 'mira'], [20261216, 1, 11782, 1.0307, -0.1077, 1.0123, 1, 'responde'], [20261216, 1, 19591, 1.5341, 0.0784, 0.991, 1.0589, 'carrito'], [20261216, 1, 25482, -0.488, -0.3022, 1.0345, 1.0779, 'empuja'], [20261216, 0, 26167, -2.416, -0.1635, 1.0187, 0.8504, 'empujado'], [20261216, 1, 31510, 0.3053, 0.2739, 0.9687, 1, 'desgano'], [20261216, 0, 43429, -0.817, -0.1119, 0.998, 1, 'mece'], [20261216, 0, 61376, 0.6472, -0.3665, 0.9885, 1, 'pendulo'], [20261216, 0, 63842, -0.2815, -0.6538, 1.04, 1, 'guia'], [20261216, 1, 64253, -0.6366, -0.5059, 1.0064, 1, 'sigue']];
ok(MUESTRAS_E.every(([s, i, t, x, y, k, e, p]) => { const q = REG.espera(i, t, s, { paso: 10.5 }); return cerca(q.x, x, 0.001) && cerca(q.y, y, 0.001) && cerca(q.escala, k, 0.001) && cerca(q.estira, e, 0.001) && q.pieza === p; })
  && (() => { const q = REG.espera(2, 4321, 7, { suave: true }); return cerca(q.y, -0.1363, 0.001) && cerca(q.escala, 1.0156, 0.001); })(),
  '3c · la espera: las mismas muestras que la app (una sola cuenta en los dos lados)');
let igual = 0, juntos = 0, reboteJunto = 0, maxJ = 0;
for (const s of [1, 2, 20261216]) for (let t = 0; t < 600000; t += 20) {
  const ps = [0, 1, 2, 3].map((i) => REG.espera(i, t, s, { paso: 10.5 }).pieza).filter(Boolean);
  if (new Set(ps).size < ps.length) igual++;
  const solos = ps.filter((p) => REG.ESPERA_PIEZAS.indexOf(p) >= 0);
  if (solos.length > 1) juntos++;
  if (ps.indexOf('rebote') >= 0 && ps.length > 1) reboteJunto++;
  maxJ = Math.max(maxJ, ps.length);
}
ok(!igual && !juntos && !reboteJunto && maxJ <= 2, '3c · nunca dos haciendo lo mismo a la vez; fuera de una charla, nunca dos a la vez; el rebote, siempre suelto (10 min × 3 semillas)');
let charlas = [], hueco = 0, maxHueco = 0, gestosMin = 9;
for (let c = 0; c < 450; c++) { const p = REG.esperaPlan(5, c); if (p.charla) charlas.push(c); if (!p.charla) gestosMin = Math.min(gestosMin, p.gestos.length); }
for (let t = 0; t < 1200000; t += 50) { const algo = [0, 1, 2, 3].some((i) => REG.espera(i, t, 5).pieza); hueco = algo ? 0 : hueco + 50; maxHueco = Math.max(maxHueco, hueco); }
const gaps = charlas.slice(1).map((c, i) => c - charlas[i]);
ok(Math.min(...gaps) >= 3 && Math.max(...gaps) <= 5, '3c · una charla entre vecinos cada 3 a 5 ciclos (' + (3 * CIC * 1 / 0.6 / 1000).toFixed(0) + ' a ' + (5 * CIC / 0.6 / 1000).toFixed(0) + ' s a la base)');
ok(gestosMin >= 3 && maxHueco <= 2.5 * E.turno_ms, '3c · siempre se ve algo: al menos 3 hacen algo en cada ciclo y nunca más de ' + (maxHueco / 0.6 / 1000).toFixed(1) + ' s solo respirando');
const sec = (s) => Array.from({ length: 20 }, (_, c) => REG.esperaPlan(s, c).gestos.map((g) => g.i + g.pieza).join()).join('|');
ok(sec(1) !== sec(2) && sec(1) === sec(1), '3c · cada semilla da su propia espera (y la misma semilla, la misma)');
let maxX = 0, maxY = 0, minK = 9, maxK = 0, minE2 = 9, maxE2 = 0, maxPaso = 0, giroMal = 0, ant = null, quietoMal = 0;
for (let i = 0; i < 4; i++) for (let t = 0; t < 240000; t += 10) {
  const q = REG.espera(i, t, 99, { paso: 10.5 });
  maxX = Math.max(maxX, Math.abs(q.x)); maxY = Math.max(maxY, Math.abs(q.y)); minK = Math.min(minK, q.escala); maxK = Math.max(maxK, q.escala); minE2 = Math.min(minE2, q.estira); maxE2 = Math.max(maxE2, q.estira);
  if (ant && t > 0) { maxPaso = Math.max(maxPaso, Math.hypot(q.x - ant.x, q.y - ant.y)); if (Math.abs(q.rumbo - ant.rumbo) > 0.5 && Math.abs(q.estira - 1) > 0.02 && Math.abs(ant.estira - 1) > 0.02) giroMal++; }
  ant = t + 10 < 240000 ? q : null;
}
for (let t = 0; t < 120000; t += 50) { const q = REG.espera(1, t, 99, { suave: true }); if (q.pieza || q.x || Math.abs(q.escala - 1) > 0.025 || Math.abs(q.y) > 0.25) quietoMal++; }
ok(maxX <= 0.45 * 10.5 && maxY <= E.alto + 1 && minK >= 0.84 && maxK <= 1.12 && minE2 >= 0.75 && maxE2 <= 1.3, '3c · tranquilos: en su sitio (hasta ' + maxX.toFixed(1) + ' pt de lado y ' + maxY.toFixed(1) + ' de alto), su tamaño ' + minK.toFixed(2) + '…' + maxK.toFixed(2) + ', flexibles ' + minE2.toFixed(2) + '…' + maxE2.toFixed(2));
ok(maxPaso < 0.6 && !giroMal, '3c · sin saltos: nunca más de ' + maxPaso.toFixed(2) + ' pt en 10 ms y la deformación nunca gira de golpe');
ok(!quietoMal, '3c · con reducir movimiento: casi quietos, solo una respiración lenta');
const cs = REG.esperaCuadros(2, 99, 3, E.bloque, { paso: 10.5, unidad: 2.5 });
ok(cs.ms === E.bloque * CIC && cs.cuadros[0].offset === 0 && cs.cuadros[cs.cuadros.length - 1].offset === 1 && cs.cuadros.every((c, k) => !k || c.offset >= cs.cuadros[k - 1].offset) && cs.cuadros.every((c) => /^translate\(/.test(c.transform) && !('opacity' in c)) && cs.cuadros.length < 900,
  '3c · los cuadros de una animación del navegador: en orden, sin tocar la opacidad (nada de destellos) y livianos (' + cs.cuadros.length + ' por bloque)');
const blq = (b) => REG.esperaCuadros(0, 99, b * E.bloque, E.bloque, {}).cuadros;
ok(blq(0)[blq(0).length - 1].transform === blq(1)[0].transform || (() => { const a = blq(0)[blq(0).length - 1].transform.match(/-?[\d.]+/g).map(Number), b = blq(1)[0].transform.match(/-?[\d.]+/g).map(Number); return a.every((x, k) => Math.abs(x - b[k]) < 0.02); })(), '3c · un bloque termina donde empieza el siguiente (sin salto al encadenar)');
/* el que la pone en la página: animaciones del navegador, sin relojes, en pausa escondida */
const anims = [];
const falso = () => ({ animate(cuadros, op) { const a = { cuadros, op, currentTime: 0, cancelada: false, pausada: false, cancel() { this.cancelada = true; }, pause() { this.pausada = true; }, play() { this.pausada = false; } }; anims.push(a); return a; } });
const els = [falso(), falso(), falso(), falso()];
const viva = REG.esperaViva(els, { semilla: 3, ms: (x) => x / 0.6, paso: 10.5 });
viva.activos((i) => i !== 1);
ok(anims.length === 3 && anims.every((a) => a.op.duration > 0 && a.op.fill === 'forwards'), '3c · esperaViva: una animación del navegador por cada uno que descansa (el que trabaja, no)');
const an0 = anims[0]; an0.onfinish(); ok(anims.length === 4 && an0.cancelada && anims[3].cuadros.length > 10, '3c · al terminar un bloque encadena el siguiente y suelta el anterior');
viva.activos(false); ok(anims.every((a) => a.cancelada || a === anims[0]) && anims.slice(1).every((a) => a.cancelada), '3c · al ponerse a trabajar (o irse la barra), su espera se apaga');
const regTxt = fs.readFileSync(path.join(R, "js/alma-isla-reglas.js"), "utf8"), trozo = regTxt.slice(regTxt.indexOf("LA ESPERA VIVA"), regTxt.indexOf("if (typeof module"));
ok(trozo.length > 1000 && !/setTimeout|setInterval|requestAnimationFrame/.test(trozo) && /visibilitychange/.test(trozo) && /\.pause\(\)/.test(trozo), '3c · sin relojes ni bucles propios; con la pantalla escondida, en pausa');
const PAG = fs.readFileSync(path.join(R, 'pagar/index.html'), 'utf8');
ok(/BAR\.esp = window\.AlmaIslaReglas\.esperaViva\(/.test(ini) && /BAR\.esp\.activos\(!enIsla && !trabaja\)/.test(ini) && /S\.esp = REG\.esperaViva\(/.test(isla) && /function esperar\(\)/.test(isla) && /REG\.esperaViva\(/.test(PAG) && /I\.esp\.activos\(true\)/.test(PAG),
  '3c · la barra del inicio, la oreja de la isla y Pagar esperan con la Espera viva (la barra y la isla, solo los que descansan)');
ok(!/animation: c4-rebota/.test(ini) && !/@keyframes c4-rebota/.test(ini) && !/c4-u:nth-child\(2\)::before \{ animation-delay/.test(ini) && !/i4-a \{ animation: c4-siesta/.test(isla) && !/animation: siesta/.test(PAG),
  '3c · nada de rebote ni respiración en grupo (ni c4-rebota en la barra, ni c4-siesta en la oreja, ni siesta en Pagar)');
ok(/--tam/.test(PAG) && /REG\.LOS4\.tamano/.test(PAG) && /REG\.LOS4\.halo/.test(PAG) && /var\(--tam, 1\)/.test(PAG) && /var\(--halo, 1\)/.test(PAG), '3c · Pagar toma el tamaño y el halo de LOS4 (los de hoy)');
ok(/var\(--cn, var\(--c\)\)/.test(ini) && /AlmaCuatroColores\.nucleo\(r\)/.test(ini) && !/--ch:" \+ halo\(r\)/.test(isla) && !/drop-shadow\(0 0 1\.6px var\(--ch/.test(isla), '3c · el puntito de la barra con su núcleo de neón; la oreja sin el halo frío del blanco');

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

/* 4b · la Entrega a Los 4: la forma C (Juan, 18-dic-2026, eligió C en su prueba: «El Coordinador baja a buscarlo»;
   Decisión 128). Con Los 4 a la vista, el Coordinador baja a buscar el anillo; sin isla, Los 4 tapados o adentro, el
   destello de siempre; con reducir movimiento, el fundido. Nunca se queda abajo. */
const ef = REG.entregaForma;
ok(REG.ENTREGA && REG.ENTREGA.forma === 'busca' && REG.ENTREGA.agarra_ms === REG.ARCHIVAR.encoge_ms, '4b · la forma elegida es C (busca) y el anillo se vuelve destello en lo que tarda en encogerse');
ok(ef({ plan: u1, puede: true }) === 'busca' && ef({ plan: u1, puede: false }) === 'destello' && ef({ plan: tel, puede: false }) === 'destello' && ef({ plan: tel, puede: true }) === 'busca',
  '4b · el Coordinador baja solo si Los 4 se ven; sin isla a la vista (navegador del iPhone) o tapados, el destello de siempre');
ok(ef({ plan: u1, puede: true, reducir: true }) === 'fundido' && ef({ plan: REG.archivar({ ancho: 393, alto: 852, arriba: 59, app: true, reducir: true, tareas: T(1) }), puede: true }) === 'fundido' && ef({ puede: true }) === '' && ef(null) === '',
  '4b · con reducir movimiento, el fundido; sin plan, nada');
const entT = (ini.match(/function entregarTanda\(\) \{[\s\S]*?\n  \}/) || [''])[0], busT = (ini.match(/function buscarTanda\([^)]*\) \{[\s\S]*?\n  \}/) || [''])[0];
ok(/REG\.entregaForma\(/.test(entT) && /AlmaIsla\.puedeBuscar/.test(entT) && /buscarTanda\(/.test(entT) && /entregarDestello\(/.test(entT),
  '4b · el inicio elige la forma con entregaForma y AlmaIsla.puedeBuscar (C o, de respaldo, el destello)');
ok(/AlmaIsla\.buscar\(/.test(busT) && /SANav\.rocaGesto\("listo"\)/.test(busT) && /destello\(x0, plan, f0\)/.test(busT) && /encoger\(x0, f0/.test(busT) && !/setTimeout\([^;]*,\s*\d{2,}\s*\)/.test(busT),
  '4b · buscarTanda: el gesto de la roca, el Coordinador lo busca y, si la isla se tapa, sale el destello; sin milisegundos sueltos');
const buscI = (isla.match(/buscar: function \(o\) \{[\s\S]*?\n    \},/) || [''])[0];
ok(/puedeBuscar: puedeBuscar/.test(isla) && /S\.busca && r === "coordinador"/.test(isla) && /data-ve"\) !== "los4"/.test(buscI) && /S\.busca = null; try \{ sentar\(/.test(buscI) && /tope = setTimeout/.test(buscI) && /ms\(L\.sale_ms\)/.test(buscI),
  '4b · la isla: el Coordinador baja con el vuelo de siempre, pintar no lo devuelve a medio camino y siempre vuelve a su casa (también si se tapa)');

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

/* 6 · ninguna pantalla pinta a Los 4 sin la isla: vive en .github/piezas.js (paso 4, Una pieza por cosa, Decisión 136), con su
   lista cerrada y la pieza de Los 4 que usan todas las pantallas. */

/* 7 · adentro y afuera, híbrido, nunca 2 y 2 */
ok(L.debajo_aire === 9 && cerca(L.adentro_ms / 0.6, 30000) && cerca(L.lado_ms / 0.6, 60000) && cerca(L.cerca_ms / 0.6, 20000) && L.adentro_crece === 54 && L.adentro_ipad === 24 && REG.LADOS.join() === 'izquierda,derecha,debajo',
  '7 · los mismos números que la app (LosCuatroIslaReglas.Num: debajo 9 · adentro 30 s · lado 60 s · cerca 20 s · crece 54 y 24)');
const APS = [app.ap, appPad.ap, safPad.ap, REG.virtual({ ancho: 390, arriba: 0 }), REG.aparato({ ancho: 430, alto: 932, arriba: 59 }), REG.aparato({ ancho: 820, alto: 1180, arriba: 24 })];
const enFila = (cs, paso) => cs.every((q, i) => !i || (cerca(q.x - cs[i - 1].x, paso) && cerca(q.y, cs[0].y)));
let malLado = [];
APS.forEach((ap) => {
  const I = ap.isla, paso = ap.tipo === 'iphone' ? L.oreja_paso : L.ipad_paso;
  REG.LADOS.forEach((l) => {
    const cs = [0, 1, 2, 3].map((i) => REG.casa(i, ap, ap.ancho, l));
    const unLado = l === 'izquierda' ? cs.every((q) => q.x < I.x) : l === 'derecha' ? cs.every((q) => q.x > I.x + I.w) : cs.every((q) => q.y > I.y + I.h && Math.abs(q.x - (I.x + I.w / 2)) < 2 * paso);
    if (!unLado || !enFila(cs, paso)) malLado.push(ap.tipo + (ap.virtual ? ' virtual' : '') + ' ' + l);
  });
  const ad = REG.islaAdentro(ap), ca = (l) => [0, 1, 2, 3].map((i) => REG.casaAdentro(i, ap, l));
  ['izquierda', 'derecha', 'debajo'].forEach((l) => {
    const cs = ca(l), dentro = cs.every((q) => q.x - 6 > ad.x && q.x + 6 < ad.x + ad.w && cerca(q.y, I.y + I.h / 2));
    const unLado = ap.tipo !== 'iphone' || cs.every((q) => q.x + 6 < I.x) || cs.every((q) => q.x - 6 > I.x + I.w);
    if (!dentro || !unLado || !enFila(cs, L.oreja_paso) || !(ad.w > I.w)) malLado.push(ap.tipo + ' adentro ' + l);
  });
});
ok(!malLado.length, '7 · nunca 2 y 2: en el iPhone, el iPad y la isla virtual, a la izquierda, a la derecha, debajo y adentro de la isla grande, los 4 juntos en fila' + (malLado.length ? ' (falla: ' + malLado.join(', ') + ')' : ''));
const iz = REG.casa(3, app.ap, 393, 'izquierda'), de = REG.casa(0, app.ap, 393, 'derecha'), I0 = app.ap.isla;
ok(cerca(I0.x - iz.x, de.x - (I0.x + I0.w)) && cerca(REG.casa(0, app.ap, 393).x, 94) && de.x + 3 * L.oreja_paso < 393 - 90, '7 · iPhone: la derecha es el espejo de la oreja (el mismo hueco junto a la isla) y no llega a la batería; sin lado, la oreja de siempre');
const LADO_MUESTRAS = { 7: 'der deb der izq der izq der izq deb izq deb der', 12345: 'izq deb der deb der izq der izq der izq deb izq', 4000000000: 'izq der izq deb izq deb izq deb der deb der izq' };
ok(Object.keys(LADO_MUESTRAS).every((s) => Array.from({ length: 12 }, (_, b) => REG.ladoAfuera(Number(s), b * 60000 + 59999).slice(0, 3)).join(' ') === LADO_MUESTRAS[s]), '7 · ladoAfuera: las mismas muestras que la app (una sola cuenta en los dos lados)');
let repite = 0, cuenta = {}; for (let b = 0; b < 600; b++) { const l = REG.ladoAfuera(99, b * 60000); cuenta[l] = (cuenta[l] || 0) + 1; if (b && l === REG.ladoAfuera(99, (b - 1) * 60000)) repite++; }
ok(!repite && REG.LADOS.every((l) => cuenta[l] > 150), '7 · sin contexto cambia de lado cada bloque, nunca al mismo, y los tres salen parejo (' + JSON.stringify(cuenta) + ')');
ok(REG.ladoAfuera(7, 0) === REG.ladoAfuera(7, 59999) && REG.ladoAfuera(7, 0, 'debajo') === 'debajo' && REG.ladoAfuera(7, 0, 'arriba') === REG.ladoAfuera(7, 0) && REG.ladoAfuera(7, 120000, null, 120000) === REG.ladoAfuera(7, 60000), '7 · con calma: el mismo lado todo el bloque; el contexto manda; el bloque pasa por el ritmo');
ok(REG.ladoCerca(390, { x: 40, y: 700 }) === 'izquierda' && REG.ladoCerca(390, { x: 350, y: 10 }) === 'derecha' && REG.ladoCerca(390, { x: 195, y: 400 }) === 'debajo' && REG.ladoCerca(390, null) === null, '7 · ladoCerca: el tercio de la pantalla que se toca (izquierda, derecha o en medio: debajo)');
ok(REG.estado(0) === 'adentro' && REG.estado(29999) === 'adentro' && REG.estado(30000) === 'afuera' && REG.estado(null) === 'afuera' && REG.estado(-5) === 'afuera' && REG.estado(40000, 50000) === 'adentro', '7 · estado: adentro los 30 s después de terminar, luego afuera (y nunca adentro sin haber trabajado)');
ok(REG.formaReposo('adentro', app.ap).w === REG.islaAdentro(app.ap).w && REG.formaReposo('afuera', app.ap).w === REG.forma(null, app.ap).w && REG.islaAdentro(null) === null, '7 · la forma sin aviso: la isla grande adentro, la de siempre afuera');
const todo = (f) => fs.readFileSync(path.join(R, f), 'utf8');
ok(!['js/alma-isla.js', 'js/alma-isla-reglas.js', 'alma/inicio.html', 'pagar/index.html'].some((f) => /\[\[0, ?1\], ?\[2, ?3\]\]/.test(todo(f))), '7 · ningún par [[0, 1], [2, 3]] (dos de cada lado): la Espera viva charla en una sola fila');
const rp = (isla.match(/function reposo\(\) \{[\s\S]*?\n  \}/) || [''])[0];
ok(rp && !/setTimeout|despues\(|setInterval|requestAnimationFrame/.test(rp) && /REG\.estado\(/.test(rp) && /REG\.ladoAfuera\(/.test(rp) && /REG\.ladoCerca\(/.test(rp) && /ms\(L\.adentro_ms\)/.test(rp) && /ms\(L\.lado_ms\)/.test(rp),
  '7 · la isla decide adentro o afuera y el lado en reposo(), sin relojes, con el ritmo de la roca');
ok(/REG\.casaAdentro\(i, S\.ap, S\.rep\.lado\) : REG\.casa\(i, S\.ap, S\.ap\.ancho, S\.rep\.lado\)/.test(isla) && /trabajan\) S\.termino = /.test(isla) && /S\.trabajaba = trabajan; reposo\(\);/.test(isla) && /REG\.formaReposo\(S\.rep\.estado, (S\.)?ap\)/.test(isla) && /cerca: function \(x\)/.test(isla),
  '7 · la isla: al terminar entra a la isla grande, cambia de lado con el vuelo Weebo (sentar → volar) y una pantalla puede pedir su lado (AlmaIsla.cerca)');

console.log(fallo ? 'Los 4 en la isla: FALLA' : 'Los 4 viven en la isla: todo bien');
process.exit(fallo);

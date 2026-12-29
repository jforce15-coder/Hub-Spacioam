/* LOS 4 DEL TAMAÑO DE LOS SEMÁFOROS, A LA ALTURA DE LA ISLA (Decisión 077, docs/decisiones/077-los-4-grandes-en-la-isla.md, y
   Decisión 087, docs/decisiones/087-los-4-del-tamano-de-los-semaforos.md). Juan, 17-dic-2026: «el tamaño de los 4 fantásticos
   tiene que ser el mismo tamaño que usa Apple para sus botones cuando están minimizados en las ventanas… El mismo» y «se mira
   borrosa, están como difuminados, están como apagados… deberían de estar justo al lado del island bar. Sobre todo en la
   versión móvil, no deberían estar abajo del island bar». Esta revisión cuida:
   1. El tamaño: AlmaIslaReglas.SEMAFORO es exactamente el de los botones de ventana de Apple (un círculo de 12 pt, 8 pt entre
      uno y otro) y la fila lo usa igual en el iPhone y en el iPad: ni rango ni medida por aparato.
   2. La fila en cada aparato de muestra: solo las 4 esferas, AL LADO de la isla (afuera de lo negro, nunca dentro ni
      debajo), con su mismo centro vertical (±1 pt), sin salirse de la pantalla y con 44 pt o más para el toque. La isla
      plegada vive en la barra de estado y mide su alto exacto (Juan, 17-dic-2026: «el island bar tiene que ser de la misma
      altura que… la batería, el Wi-Fi, la hora»); la Dynamic Island del iPhone la pinta iOS.
   3. Nunca detrás de la barra y sin empujar la página: bandaFila es solo la banda de la isla; la capa de Los 4 (CAPA.los4)
      está por encima de toda barra de la página (inicio y sa-nav).
   4. El código: el dibujo de Los 4 es el de siempre, su mini universo con la chispa (destellos/galaxias con partículas,
      AlmaCuatroColores.chispa; Juan, 17-dic-2026: «ya no son destellos ni son galaxias como lo habíamos diseñado con
      partículas, sino que ahora son círculos… No hicimos ninguno de esos cambios. Lo que cambiamos fue únicamente
      funcionalidad y visibilidad y comportamiento»): nada de esconder su SVG ni de pintar un círculo de color en su lugar.
      Nítidos y encendidos (sin desenfoque, filtro ni vidrio, y opacidad 1 salvo apagados), la isla usa la capa con nombre,
      una sola forma de reposo, tocar abre las Sesiones.
   Decisión 077 (docs/decisiones/077-los-4-grandes-en-la-isla.md)
   Decisión 087 (docs/decisiones/087-los-4-del-tamano-de-los-semaforos.md)
   Uso: node .github/los4-fila.js */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const REG = require(path.join(R, 'js/alma-isla-reglas.js'));
const APPLE = { punto: 12, hueco: 8 };   // los botones de ventana de Apple en reposo (Decisión 087)
const MSG = 'tamaño de los botones de ventana de Apple (Juan, 17-dic-2026)';

// 1. El tamaño, exacto
ok(REG.SEMAFORO && REG.SEMAFORO.punto === APPLE.punto && REG.SEMAFORO.hueco === APPLE.hueco, 'SEMAFORO es ' + APPLE.punto + ' pt con ' + APPLE.hueco + ' pt entre uno y otro: ' + MSG);
ok(REG.FILA4.cara === APPLE.punto && REG.FILA4.hueco === APPLE.hueco, 'FILA4 usa SEMAFORO (cara ' + REG.FILA4.cara + ', hueco ' + REG.FILA4.hueco + '), un solo número para el iPhone y el iPad: ' + MSG);

// 2. La fila en cada aparato
const casos = [
  ['iPhone 15 de pie', REG.isla({ ancho: 393, alto: 852, arriba: 59 })],
  ['iPhone Pro Max de pie', REG.isla({ ancho: 430, alto: 932, arriba: 59 })],
  ['iPhone con muesca (app, inicio)', REG.isla({ ancho: 390, alto: 844, arriba: 47, app: true, casa: true, pantalla: { ancho: 390, alto: 844 } })],
  ['iPhone acostado (app, inicio)', REG.isla({ ancho: 852, alto: 393, arriba: 0, app: true, casa: true, pantalla: { ancho: 393, alto: 852 } })],
  ['iPad de pie', REG.isla({ ancho: 820, alto: 1180, arriba: 24 })],
  ['iPad acostado', REG.isla({ ancho: 1180, alto: 820, arriba: 24 })],
  ['iPad mini de pie', REG.isla({ ancho: 744, alto: 1133, arriba: 24 })],
  ['iPad sin barra de estado (app, inicio)', REG.isla({ ancho: 1180, alto: 820, arriba: 0, app: true, casa: true, pantalla: { ancho: 1180, alto: 820 } })]
];
casos.forEach(([nom, ap]) => {
  ok(!!ap, nom + ': hay isla');
  if (!ap) return;
  const f = REG.fila(ap);
  ok(!!f, nom + ': la fila de Los 4 cabe junto a la isla');
  if (!f) return;
  const fo = f.forma, c = f.cara, I = ap.isla, cy = I.y + I.h / 2;
  ok(c === APPLE.punto, nom + ': cada uno mide ' + APPLE.punto + ' pt (' + c + '): ' + MSG);
  ok(f.puntos.every((p, i) => i === 0 || Math.abs(p.x - f.puntos[i - 1].x - (APPLE.punto + APPLE.hueco)) < 0.01), nom + ': ' + APPLE.hueco + ' pt entre uno y otro: ' + MSG);
  if (REG.barraDeIos(ap)) {
    /* Decisión 211 (docs/decisiones/211-la-barra-real-del-iphone.md): en el iPhone de pie la barra de estado es la de iOS */
    const yb = ap.arriba + REG.FILA_DEBAJO.centro;
    ok(f.debajo && f.puntos.every((p) => p.y === yb && p.y - c / 2 >= I.y + I.h), nom + ': debajo de la isla, en la línea de la barra de arriba, afuera de lo negro (Juan, 25-dic-2026: la batería y la señal van donde las pone el iPhone)');
    ok(f.puntos.every((p) => p.x - c / 2 >= I.x && p.x + c / 2 <= I.x + I.w) && Math.abs((f.puntos[0].x + f.puntos[3].x) / 2 - (I.x + I.w / 2)) < 0.01, nom + ': centrada debajo de la isla: no llega a la hora ni a la señal y la pila de iOS');
    ok(REG.horaVisible({ ap, fila: true }) === true, nom + ': con la fila, la barra de estado de iOS se ve');
  } else {
    ok(f.puntos.every((p) => Math.abs(p.y - cy) <= 1), nom + ': a la altura de la isla (mismo centro vertical, ±1 pt), nunca debajo (Juan, 17-dic-2026)');
    ok(f.puntos.every((p) => p.x - c / 2 >= fo.x + fo.w + APPLE.hueco - 0.01), nom + ': AL LADO de la isla, afuera de lo negro (' + APPLE.hueco + ' pt de aire), nunca dentro ni ocupándola (Juan, 17-dic-2026)');
  }
  ok(fo.x === I.x && fo.y === I.y && fo.w === I.w && fo.h === I.h, nom + ': en reposo la forma es la isla misma: no crece para llevarlos ni cuelga debajo');
  if (ap.es === 'simulada') ok(I.y === 0 && I.h === (ap.arriba >= 18 ? ap.arriba : REG.BARRA_ESTADO), nom + ': la isla plegada vive en la barra de estado y mide su alto exacto (' + I.h + ' pt, barra ' + (ap.arriba >= 18 ? ap.arriba : REG.BARRA_ESTADO) + ' pt), nunca se monta debajo (Juan, 17-dic-2026)');
  ok(fo.x >= REG.MARGEN - 0.01 && fo.x + fo.w <= ap.ancho - REG.MARGEN + 0.01, nom + ': la isla no se sale de la pantalla');
  const t = f.toque;
  ok(t && t.h >= 44 && t.w >= 44 && t.x <= fo.x && t.x + t.w >= fo.x + fo.w && t.y <= fo.y && t.y + t.h >= fo.y + fo.h, nom + ': lo que se toca no se achica (44 pt o más y toda la forma)');
  // 3. Sin empujar la página y nunca detrás de la barra
  ok(Math.abs(REG.bandaFila(ap) - REG.banda(ap)) < 0.01, nom + ': la fila no empuja la página más que la isla (bandaFila = banda)');
  const barra = Math.max(14, ap.arriba + 6) + REG.bandaFila(ap);
  ok(barra >= fo.y + fo.h - 0.01, nom + ': la barra de arriba empieza debajo de la isla (' + barra.toFixed(1) + ' ≥ ' + (fo.y + fo.h).toFixed(1) + ')');
});
ok(REG.fila({ tipo: 'ipad', ancho: 180, arriba: 24, isla: { x: 58, y: 0, w: 64, h: 24 } }) === null, 'si no cabe, fila() da null (Los 4 se quedan en la barra, a la vista)');

// 3b. La capa: por encima de toda barra de la página
const ini = fs.readFileSync(path.join(R, 'alma/inicio.html'), 'utf8'), nav = fs.readFileSync(path.join(R, 'js/sa-nav.js'), 'utf8');
const zDe = (sel) => { const out = []; const re = new RegExp(sel.replace(/[.#[\]"=]/g, '\\$&') + '[^{]*\\{[^}]*?z-index:\\s*(\\d+)', 'g'); let m; while ((m = re.exec(ini))) out.push(+m[1]); return out; };
const barras = ['.ini-arriba', '.tb-barra', '#tb-hora', '.pob-arch', '.ajustes'];
const zs = barras.flatMap(zDe);
ok(zs.length >= barras.length, 'se encontraron las capas de las barras del inicio (' + zs.join(', ') + ')');
const base = +((nav.match(/var CAPA = \{[^}]*base:\s*(\d+)/) || [])[1] || 0);
ok(base > 0, 'se encontró la capa base de sa-nav (' + base + ')');
/* Decisión 108 (docs/decisiones/108-el-aviso-del-ipad-debajo-de-la-hora.md): la isla, encima también de las hojas con la roca encima */
const zEncima = +((nav.match(/var CAPA = \{[^}]*\bz:\s*(\d+)/) || [])[1] || 0);
ok(zEncima > 0 && REG.CAPA.los4 > zEncima + 11, 'la isla va por encima de las hojas de sa-nav con la roca encima (CAPA.z + 11 = ' + (zEncima + 11) + '): el vidrio del Centro de mando no la desenfoca (Decisión 108)');
ok(REG.CAPA && REG.CAPA.los4 > Math.max(...zs, base + 10), 'la capa de Los 4 (CAPA.los4 = ' + (REG.CAPA && REG.CAPA.los4) + ') va por encima de toda barra (' + Math.max(...zs, base + 10) + ')');

// 4. El código
const isla = fs.readFileSync(path.join(R, 'js/alma-isla.js'), 'utf8'), prog = fs.readFileSync(path.join(R, 'alma/progreso.html'), 'utf8');
ok(/var CAPA = REG\.CAPA\.los4;/.test(isla) && /z-index: " \+ CAPA \+ "/.test(isla), 'la isla usa la capa con nombre (REG.CAPA.los4)');
ok(!/\.isla4[^"]*\{[^"]*z-index:\s*\d{3,}/.test(isla), 'ningún z-index suelto en la isla: va CAPA');
ok(/function reposoForma\(\)[^\n]*REG\.fila|filaAhora\(\)[\s\S]{0,80}f\.forma/.test(isla) && !/ponerForma\(REG\.formaReposo/.test(isla), 'una sola forma de reposo (reposoForma, con REG.fila)');
ok(/fi \? fi\.puntos\[i\]/.test(isla), 'Los 4 se sientan en los puntos de REG.fila');
const filaCss = (isla.match(/"\.isla4\.fila(?:[^"\\\n]|\\.)*"/g) || []).join('\n');   // con sus comillas escapadas (\"apagado\")
// El dibujo es de Juan (Decisión 087, corregida el 17-dic-2026): tamaño, lugar o comportamiento sí; el dibujo, nunca.
const DIBUJO = 'el aspecto de Los 4 (destellos/galaxias con partículas) solo lo cambia Juan; cambia tamaño, lugar o comportamiento sin tocar el dibujo';
const colores = fs.readFileSync(path.join(R, 'js/alma-cuatro-colores.js'), 'utf8');
ok(/<span class="i4-a">' \+ chispa\(r\) \+ '<\/span>/.test(isla) && /if \(!u\.querySelector\("svg"\)\) u\.querySelector\("\.i4-a"\)\.innerHTML = chispa\(r\);/.test(isla), 'cada uno de la fila lleva su chispa (AlmaCuatroColores.chispa: su mini universo de partículas): ' + DIBUJO);
ok(!/\.i4-a svg \{[^"]*display:\s*none|\.i4-u svg \{[^"]*display:\s*none|\.i4-[auk] \{[^"]*background:\s*var\(--c\)/.test(filaCss), 'en la fila nada esconde su dibujo ni lo cambia por un círculo de color: ' + DIBUJO);
ok(/--i4-uni/.test(filaCss) && /S\.el\.style\.setProperty\("--i4-uni", \(U\.lado \/ U\.R\)/.test(isla), 'su nube de partículas mide la cara de la fila (--i4-uni = UNI.lado / UNI.R): el tamaño cambia, el dibujo no');
ok(/class="c4-pt"/.test(colores) && /c4-gira/.test(colores) && /<polygon points=/.test(colores) && /"?nube"?: ?32\b/.test(colores), 'el mini universo (AlmaCuatroColores.chispa) sigue con su nube de 32 partículas que giran y su estrella: ' + DIBUJO);
const marca = (isla.match(/'<div class="i4-u[^;]*;/) || [''])[0];
ok(marca && !/i4-es|<span class="i4-(?!a|k)|textContent/.test(marca) && !/\.i4-es\b/.test(isla), 'solo las 4 esferas: nada de texto debajo de cada una (Juan, 17-dic-2026: «No me gusta que tenga el texto de libre abajo»)');
ok(/\.isla4\.fila \.i4-u:not\(\.dentro\) \{ opacity: 1; \}/.test(isla), 'encendidos se ven encendidos: opacidad 1 en la fila (Juan, 17-dic-2026: «están como apagados»)');
ok(!/blur|backdrop|drop-shadow/.test(filaCss), 'en la fila nada de desenfoque, filtro ni vidrio (Juan, 17-dic-2026: «están como difuminados»)');
const opBaja = filaCss.split('\n').filter((l) => /\.i4-(u|a)\b|svg/.test(l) && !/\.aro|dentro|@keyframes/.test(l) && /opacity:\s*0?\.\d/.test(l));
ok(opBaja.length === 0, 'ninguna opacidad menor a 1 en Los 4 de la fila, en ningún estado: tampoco en reposo ni apagados (Juan, 17-dic-2026: «aparecen como difuminados o como dos colores, como apagados… no debería ser así»)' + (opBaja.length ? ': ' + opBaja[0].slice(0, 120) : ''));
ok(/"\.isla4\.fila \.i4-a \{ opacity: 1; filter: none; \} \.isla4\.fila \.i4-u svg, \.isla4\.fila \.i4-u\[data-e\] svg \{ transform: none; opacity: 1; filter: none; \}"/.test(isla), 'en reposo (libre, durmiendo, apagado) la fila no los achica ni los atenúa: su dibujo entero, opacidad 1 y sin filtro');
ok(/\.isla4\.fila \.i4-u \.c4-bo, \.isla4\.fila \.i4-u:not\(\[data-e=\\"trabajando\\"\]\) \.c4-rim \{ opacity: 0; \}/.test(isla) && !/prefers-color-scheme[^"]*\.isla4\.fila/.test(isla), 'sin dos tonos: en la fila nada de su núcleo hondo (.c4-bo) ni del tema del aparato (de noche el cielo es oscuro también en claro); su borde de partículas solo trabajando');
ok(/function fondoFila\(tq\)[\s\S]{0,400}SATinta\.elegir\(w\.SATinta\.detras\(tq, S\.el\)/.test(isla), 'lo claro u oscuro detrás de la fila lo mide SATinta (la luz real), no el tema del aparato');
/* la hora sale de una sola cuenta (horaVisible): Decisión 142 (docs/decisiones/142-o-los-4-o-el-texto.md) */
ok(/S\.el\.classList\.toggle\("crece", grande\);\s*(aparatoPintar\(\);(\s*\/\/[^\n]*)?\s*)?horaPoner\(\);/.test(isla) && REG.horaVisible({ ap: REG.aparato({ ancho: 393, alto: 852, arriba: 59 }), fila: true }) === true, 'en el iPhone, con la fila la barra de estado de iOS se queda a la vista (la fila va debajo de la isla; sentar → horaPoner → AlmaIslaReglas.horaVisible, Decisiones 142 y 211)');
{
  /* FILA_DEBAJO.centro sale de la barra de arriba del inicio: su aire sobre la zona segura y medio botón */
  const m = ini.match(/--arr-boton: calc\((\d+)px \* var\(--ini-k\)\);[^\n]*--arr-top: max\(14px, calc\(env\(safe-area-inset-top\) \+ (\d+)px\)\)/) || [];
  ok(Number(m[2]) + Number(m[1]) / 2 === REG.FILA_DEBAJO.centro, 'en el iPhone la fila queda a la altura de los botones de la barra de arriba (--arr-top: ' + m[2] + ' pt de aire, más medio botón de ' + m[1] + ' = ' + REG.FILA_DEBAJO.centro + ')');
}
ok(!/backdrop-filter|filter:\s*blur/.test(isla), 'la isla no lleva vidrio ni desenfoque');
ok(/if \(!S\.actual && filaAhora\(\) && typeof S\.h\.sesiones === "function"\) \{ try \{ S\.h\.sesiones\(1\); \}/.test(isla) && /sesiones: abrirSesiones/.test(ini), 'tocar a Los 4 (la fila, sin aviso) con toque = 1');
/* Decisión 200 (docs/decisiones/200-los-4-sin-circulos-y-a-su-progreso.md) */
ok(/if \(toque === 1\) \{ location\.href = "progreso\.html"; return; \}/.test(ini), 'tocar a Los 4 abre el Progreso de cada pedido, no el buscador (Juan, 24-dic-2026)');
ok(/id="b-navegar"/.test(prog) && /: \{ accion: "sesiones", toque: 1 \}\)/.test(prog), 'el Progreso tiene «Navegar», que abre el Navegador (Juan, 24-dic-2026)');
ok(/"\.isla4\.fila \.i4-u \.aro \{ display: none; \}"/.test(isla) && !/\.isla4\.fila [^"]*\.aro \{ border-color/.test(isla), 'en la fila, sin círculos alrededor de Los 4 (Juan, 24-dic-2026: «no tiene ningún sentido»)');
ok(/S\.fila = !!\(v && v\.ok\);/.test(isla), 'Los 4 siempre a la vista, también en reposo (Juan, 17-dic-2026: «Los 4 siempre están disponibles»; Decisión 087): la fila no depende de que trabajen');
ok(/html\.isla-libre \{ --arr-top:/.test(ini), 'el inicio baja su barra de arriba con --isla-banda');

// 5. La barra de arriba: la fecha y Los 4 salen de la misma cuenta y no se pueden encimar
// (Juan, 28-dic-2026: «quedan superpuestos encima de la hora»). Decisión 231 (docs/decisiones/231-la-fecha-y-los-4-en-la-barra.md)
{
  const num = (re) => Number((ini.match(re) || [])[1]);
  const boton = num(/--arr-boton: calc\((\d+)px \* var\(--ini-k\)\)/), orilla = num(/--arr-izq: calc\(max\((\d+)px/), aireI = num(/--arr-izq: calc\([^;]*\+ var\(--arr-boton\) \+ (\d+)px\)/), aireD = num(/body:has\(#b-notas\) \{ --arr-der: calc\([^;]*\+ 2 \* var\(--arr-boton\) \+ (\d+)px\)/);
  ok([boton, orilla, aireI, aireD].every((x) => x > 0), '5 · se leyó de alma/inicio.html el lugar de la barra entre los botones (' + [boton, orilla, aireI, aireD].join(', ') + ')');
  /* lo que mide cada pieza en el inicio (sin escala), con el día más largo y con letra más ancha: lo mide la prueba con navegador */
  const MIDE = { valencia: 118, fecha: 60, guate: 76, clima: 66, cocina: 132 };
  const APAR = [];
  for (let w = 375; w <= 440; w++) [[59, 852], [62, 912]].forEach(([a, h]) => APAR.push(['iPhone con isla ' + w, 1, { ancho: w, alto: h, arriba: a, app: true, casa: true, pantalla: { ancho: w, alto: h } }]));
  for (let w = 375; w <= 428; w++) [44, 47, 50].forEach((a) => APAR.push(['iPhone con muesca ' + w, 1, { ancho: w, alto: 844, arriba: a, app: true, casa: true, pantalla: { ancho: w, alto: 844 } }]));
  APAR.push(['iPhone chico 375', 1, { ancho: 375, alto: 667, arriba: 20, app: true, casa: true, pantalla: { ancho: 375, alto: 667 } }]);
  for (let w = 700; w <= 1400; w += 4) [0, 24, 32].forEach((a) => APAR.push(['iPad ' + w, 1.25, { ancho: w, alto: 1000, arriba: a, app: true, casa: true, pantalla: { ancho: w, alto: 1000 } }]));
  for (let w = 812; w <= 956; w += 4) APAR.push(['iPhone acostado ' + w, 1, { ancho: w, alto: 400, arriba: 0, app: true, casa: true, lados: 59, pantalla: { ancho: 400, alto: w } }]);
  const malos = [], sinFecha = [], hora = [];
  /* El clima en el iPad: en la app va sin aire propio a los lados y mide de 45 («9°») a 56 («-12°»), más 1 del redondeo y 1 de holgura.
     Con su aire (de 57 a 68) no cabía en el iPad mini entre el número de Los 4 y Notas: salía o no según la temperatura. */
  const CLIMA_APP = 58, sinClima = [];
  let cuentas = 0;
  APAR.forEach(([nom, k, o]) => {
    const ap = REG.isla(o), f = ap && REG.fila(ap); if (!f) { malos.push(nom + ': sin fila'); return; }
    const lado = Math.max(orilla, o.lados || 0), izq = lado + boton * k + aireI, der = o.ancho - lado - 2 * boton * k - aireD, corta = o.ancho < 500, nativo = REG.relojNativo(o), H = REG.hueco(ap, f);
    if (nativo === /acostado/.test(nom)) hora.push(nom);
    if (corta && !f.debajo) malos.push(nom + ': de pie, Los 4 van en la barra (al lado de la isla quedan sobre Notas)');
    const n = REG.numeroEn(ap, f), suyos = f.puntos.map((p) => [p.x - f.cara / 2, p.x + f.cara / 2]).concat([[f.toque.x, f.toque.x + f.toque.w], [n.x - n.d / 2, n.x - n.d / 2 + 20], [n.toque.x, n.toque.x + n.toque.w]]);
    if (suyos.some(([a, b]) => a < H.x0 - 0.01 || b > H.x1 + 0.01) || (f.debajo && H.x1 > der + aireD - 6 * k)) malos.push(nom + ': el hueco no cubre a Los 4 o llega a Notas');
    if (/^iPad/.test(nom) && o.ancho >= 744) {
      const c = REG.arriba({ izq, der, piezas: ['fecha', 'guate'].map((x) => ({ k: x, w: MIDE[x] * k })).concat([{ k: 'clima', w: CLIMA_APP * k }]), hueco: H, colgada: !!f.debajo, corta }).sitios.clima;
      if (!(c && c.renglon === 0 && c.x >= H.x1 - 0.01 && c.x + c.w <= der + 0.01)) sinClima.push(nom);
    }
    [['fecha'], ['fecha', 'guate'], ['fecha', 'guate', 'clima'], ['cocina', 'fecha', 'guate', 'clima']].forEach((ks) => [false, true].forEach((abierta) => [true, false].forEach((estan) => {
      const ps = ks.concat(nativo ? [] : ['valencia']).map((x) => ({ k: x, w: MIDE[x] * k }));
      const r = REG.arriba({ izq, der, piezas: ps, hueco: estan ? H : null, colgada: !!f.debajo, corta, abierta: corta && abierta }); cuentas++;
      const van = Object.keys(r.sitios).filter((x) => r.sitios[x]).map((x) => Object.assign({ k: x }, r.sitios[x]));
      if (!van.some((v) => v.k === 'fecha' || v.k === 'cocina') || (corta && abierta && van.length < ps.length && ps.length < 4)) sinFecha.push(nom + ' ' + ks.join('+'));
      van.forEach((v, i) => {
        if (v.x < izq - 0.01 || v.x + v.w > der + 0.01) malos.push(nom + ': ' + v.k + ' se sale hacia los botones');
        if (estan && v.renglon === 0 && v.x < H.x1 - 0.01 && v.x + v.w > H.x0 + 0.01) malos.push(nom + ': ' + v.k + ' encima de Los 4');
        van.slice(i + 1).forEach((u) => { if (u.renglon === v.renglon && u.x < v.x + v.w - 0.01 && v.x < u.x + u.w - 0.01) malos.push(nom + ': ' + v.k + ' encima de ' + u.k); });
        if (v.k === 'fecha' && v.w < MIDE.fecha * k - 0.01) malos.push(nom + ': la fecha se corta');
      });
      if (!estan && !(corta && abierta)) { const a = Math.min(...van.map((v) => v.x)), b = Math.max(...van.map((v) => v.x + v.w)); if (Math.abs((a + b) / 2 - (izq + der) / 2) > 0.6) malos.push(nom + ': sin Los 4 (isla tapada) queda un espacio vacío a un lado'); }
    })));
  });
  ok(!malos.length, '5 · en ' + cuentas + ' combinaciones (iPhone de 375 a 440, acostado, iPad de 700 a 1400; con y sin clima, cocción, barra abierta e isla tapada) nada pisa a Los 4, sus botones ni a otra pieza' + (malos.length ? ': ' + malos.length + ' mal, p. ej. ' + [...new Set(malos)].slice(0, 4).join(' | ') : ''));
  ok(!sinFecha.length, '5 · la fecha (o la cocción mientras dura) siempre está' + (sinFecha.length ? ': falta en ' + sinFecha.slice(0, 3).join(' | ') : ''));
  ok(!sinClima.length && /html\.arriba-lugar\[data-arriba\] #tb-hora \.th \.th-clima:not\(\[hidden\]\) \{ padding: 0;/.test(ini), '5 · en el iPad, desde el mini (744 de ancho), el clima siempre sale en la barra, a la derecha de Los 4, con cualquier temperatura (va sin aire propio a los lados: no se lo devuelvas)' + (sinClima.length ? ': falta en ' + [...new Set(sinClima)].slice(0, 3).join(' | ') : ''));
  ok(!hora.length && !REG.relojNativo({ ancho: 1280, alto: 800 }), '5 · nuestra hora se quita donde el aparato ya enseña la suya (la app de pie y el iPad); acostado y en el navegador se queda');
  ok(/colgada: !!\(fi && fi\.debajo\)/.test(isla) && /fi = S\.tapada \? null : filaAhora\(\)/.test(isla) && (isla.match(/setProperty\("--lx"/g) || []).length === 1 && !/--lx:/.test(ini), '5 · el lugar de cada pieza se pone en un solo sitio (acomodar, con AlmaIslaReglas.arriba y el hueco de la fila de verdad)');
  ok(/html\.hora-nativa\[data-arriba\] #tb-hora \.th \.th-val:not\(\[hidden\]\) \{ display: none; \}/.test(ini), '5 · en la app, la barra de arriba va sin nuestra hora (Juan, 28-dic-2026: «para que no repitamos»)');
}

if (fallo) { console.log('Los 4 tienen el tamaño de los botones de ventana de Apple, nítidos y a la altura de la isla (Decisión 087): corrige lo de arriba.'); process.exit(1); }
console.log('OK · Los 4 del tamaño de los semáforos, a la altura de la isla');

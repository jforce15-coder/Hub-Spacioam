/* El inicio en 3D (Decisión 242 (docs/decisiones/242-inicio-en-3d.md)): js/alma-inicio3d.js es una capa opcional que toca los botones de siempre.
   Corre el archivo de verdad con un navegador fingido y comprueba:
   1. Apagado (de fábrica) no baja nada: el Motor propio (js/alma-motor-*.js; Decisión 244) no se pide ni está en alma/inicio.html, y las mallas de antes tampoco.
   2. Prenderlo en Ajustes › Tú › «Inicio en 3D» lo guarda en el aparato y pide solo el Motor propio, con su ?v=; apagarlo lo borra.
   3. En Kindle o con ?vidrio=basico la fila no sale y no se pide nada.
   4. Cada pieza toca su botón de siempre (no copia caminos), esos botones existen en alma/inicio.html y no hay un botón de Alma: su toque es el de la roca de siempre.
   5. La capa sabe cuándo hay algo encima (paneles, velos, la llamada o el chat de Alma) y entonces se aparta. La siesta NO la aparta.
   6. Una sola Alma: la capa no mueve la roca ni copia sus motions; lee su matriz de la roca (SANav.expandida.piedra()).
   7. El solecito (Decisión 246 (docs/decisiones/246-solecito.md)): la luz elegida va por la puerta de la Habitación, se guarda solo en el aparato, vence
      sola (también con la página cerrada), no se pone con el modo apagado y no decide ninguna fase.
   8. Nítido: un aparato fijo a 30 cuadros no pierde puntos, nada baja de 2 puntos por punto, y si ni así alcanza vuelve el inicio de siempre.
   9. La cadena de imagen del motor (Decisión 252 (docs/decisiones/252-imagen-de-cine.md)): apagada de fábrica; prendida, primero baja su nivel y los puntos solo después; con ahorro va en bajo.
   node .github/inicio3d.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.resolve(process.argv[2] || path.join(__dirname, '..')), lee = (f) => fs.readFileSync(path.join(R, f), 'utf8');
let mal = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + ' Decisión 242.'); mal = 1; } };
const JS = lee('js/alma-inicio3d.js'), INI = lee('alma/inicio.html');

function abre(o) {
  o = o || {}; const nada = () => {}, guardado = Object.assign({}, o.guardado), scripts = [], clics = [], llamadas = [], soles = []; let puesto = null;
  const el = (id) => ({ id, hidden: false, checked: false, click: () => clics.push(id), closest: () => fila });
  const fila = { hidden: false }, ids = {}; ['i-3d', 'b-conf', 'tb-b-pend', 'tb-b-tablero', 'b-arch', 'b-notas', 'b-ajustes', 'tb-hora'].forEach((i) => { ids[i] = el(i); });
  const doc = { readyState: 'complete', hidden: false, documentElement: { getAttribute: (a) => (a === 'data-ahorro' && o.ahorro ? '1' : null), hasAttribute: (a) => a === 'data-siesta' && !!o.siesta, classList: { contains: () => false, add: nada, remove: nada, toggle: nada } }, addEventListener: nada,
    getElementById: (i) => ids[i] || null, querySelector: (s) => (/#tb-hora \[data-th=/.test(s) ? el('hora') : o.encima && /\.velo\.on/.test(s) ? {} : null), querySelectorAll: () => [],
    createElement: (t) => ({ tagName: t, style: {}, setAttribute: nada, appendChild: nada, classList: { add: nada, remove: nada } }),
    head: { appendChild: (s) => { if (s.tagName === 'script') scripts.push(s.src); } }, body: { appendChild: nada } };
  const w = { document: doc, navigator: { userAgent: o.ua || 'Mozilla/5.0 (iPhone)' }, location: { search: o.search || '' }, WebGL2RenderingContext: function () {},
    localStorage: { getItem: (k) => (k in guardado ? guardado[k] : null), setItem: (k, v) => { guardado[k] = String(v); }, removeItem: (k) => { delete guardado[k]; } },
    setTimeout: (f, ms) => { if (ms === 0) f(); }, setInterval: () => 1, AlmaHabitacion: { sol: (k) => { soles.push(k); puesto = k; }, estado: () => ({ sol: puesto == null ? .8 : puesto, elegido: puesto }), horaDe: (k) => k }, clearInterval: nada, requestAnimationFrame: () => 1, cancelAnimationFrame: nada, addEventListener: nada, devicePixelRatio: 2,
    AlmaMotorCubo: o.motor, matchMedia: () => ({ matches: false }), fetch: () => new Promise(nada), getComputedStyle: () => ({}), Promise, Math, Date, JSON, Object, Array, Image: function () {},
    SANav: { alma: () => { llamadas.push('alma'); return true; }, silencio: () => { llamadas.push('silencio'); return true; }, expandida: { escribir: () => llamadas.push('escribir') }, chatEstado: () => ({ llamada: !!o.llamada }) } };
  w.window = w; vm.runInNewContext(JS, w); return { soles, A: w.AlmaInicio3D, ids, fila, scripts, clics, llamadas, guardado };
}
const mundo = (l) => l.some((s) => /alma-inicio3d-mundo\.js|alma-motor/.test(s || '')), motor = (l) => l.length === 2 && ['cubo', 'sonido'].every((k) => l.some((s) => new RegExp('js/alma-motor-' + k + '\\.js\\?v=[\\w-]+$').test(s || '')));
{ const x = abre(); ok(!mundo(x.scripts) && !x.A.activo(), '1 · apagado no pide el motor'); }
ok(!/alma-inicio3d-mundo\.js|js\/alma-motor/.test(INI) && !/alma-inicio3d-mundo\.js/.test(JS), '1 · alma/inicio.html no carga el motor (llega solo al prenderlo) y nadie pide las mallas de antes');
ok(/<script defer src="\.\.\/js\/alma-inicio3d\.js\?v=[^"]+"><\/script>/.test(INI), '1 · alma/inicio.html carga js/alma-inicio3d.js con defer');
ok(/<input type="checkbox" id="i-3d" aria-label="Inicio en 3D">/.test(INI), '2 · la fila «Inicio en 3D» está en Ajustes › Tú');
{ const x = abre(); x.ids['i-3d'].checked = true; x.ids['i-3d'].onchange(); ok(x.guardado.alma_inicio3d === '1', '2 · prenderlo lo guarda en el aparato');
  ok(motor(x.scripts), '2 · prenderlo pide el Motor propio (dibujante y sonido), con su ?v='); x.ids['i-3d'].checked = false; x.ids['i-3d'].onchange(); ok(!('alma_inicio3d' in x.guardado) && !x.A.activo(), '2 · apagarlo lo borra y se apaga'); }
{ const x = abre({ guardado: { alma_inicio3d: '1' } }); ok(motor(x.scripts) && x.ids['i-3d'].checked, '2 · guardado prendido: al abrir el inicio se prende solo'); }
for (const [n, o] of [['Kindle', { ua: 'Mozilla/5.0 (Linux; Kindle Fire) Silk/1.0', guardado: { alma_inicio3d: '1' } }], ['?vidrio=basico', { search: '?vidrio=basico', guardado: { alma_inicio3d: '1' } }]]) {
  const x = abre(o); ok(x.fila.hidden && !mundo(x.scripts), '3 · ' + n + ': la fila no sale y no se pide nada'); }
{ const x = abre(), H = x.A.hace; Object.keys(H).forEach((k) => H[k]());
  const SUYOS = ['b-conf', 'tb-b-pend', 'tb-b-tablero', 'b-arch', 'b-notas', 'b-ajustes'], hora = x.clics.filter((i) => !SUYOS.includes(i));
  ok(SUYOS.every((i) => x.clics.filter((c) => c === i).length === 1), '4 · Conferencia, Centro de mando, Tablero, Archivos, Notas y Ajustes tocan su botón de siempre');
  ok(hora.length === 1 && hora[0] === 'hora', '4 · la hora toca la Tarjeta de la hora de siempre');
  ok(x.llamadas.filter((l) => l === 'alma').length === 1 && x.llamadas.includes('silencio') && x.llamadas.includes('escribir'), '4 · Llamar → SANav.alma, En silencio → SANav.silencio, Escribir → SANav.expandida.escribir');
  ok(!('alma' in H), '4 · no hay un botón de Alma en la capa: la roca de siempre recibe su toque, su doble toque y su arrastre');
  SUYOS.concat('tb-hora').forEach((i) => ok(INI.includes('id="' + i + '"'), '4 · #' + i + ' existe en alma/inicio.html')); }
ok(abre().A.reposo() === true, '5 · sin nada encima, la capa se queda');
ok(abre({ encima: true }).A.reposo() === false, '5 · con un panel o velo abierto, se aparta');
ok(abre({ llamada: true }).A.reposo() === false, '5 · en una llamada con Alma, se aparta');
ok(abre({ siesta: true }).A.reposo() === true, '5 · en la siesta la capa se queda: Alma sigue haciendo lo suyo');
{ const sin = JS.replace(/\/\*[\s\S]*?\*\//g, '').replace(/([^:])\/\/.*$/gm, '$1');
  ok(/SN\(\)\.expandida, el = x && x\.piedra && x\.piedra\(\)/.test(sin) && /new DOMMatrix\(q\.transform\)/.test(sin), '6 · el cuerpo sale de la matriz de la roca de siempre');
  ok(!/\.siesta\(\s*\{|SN\(\)\.cara\(|roca\.style\.(transform|width|height|left|top)\s*=|rocaCae|AlmaMotorEscena|alma-motor-escena/.test(sin), '6 · la capa no mueve a Alma, no empieza siestas ni le cambia la cara: eso es de js/sa-nav.js'); }
{ const H = 36e5, L = (k, falta, h) => ({ alma_inicio3d: '1', alma_luz: JSON.stringify({ k, hasta: Date.now() + falta, h }) });
  { const x = abre({ guardado: L(.2, 1.5 * H, 2) }); ok(x.soles.join() === '0.2' && x.A._Z.de.h === 2, '7 · al abrir, la luz elegida que no ha vencido vuelve por AlmaHabitacion.sol'); }
  { const x = abre({ guardado: L(.2, -1, 1) }); ok(!x.soles.length && !('alma_luz' in x.guardado), '7 · si venció con la página cerrada, abre en automática y se borra'); }
  { const x = abre({ guardado: L(.2, 9 * H, 3) }); ok(!x.soles.length && !('alma_luz' in x.guardado), '7 · nunca dura más de 3 horas (un reloj cambiado no la deja puesta)'); }
  { const g = L(.2, H, 1); delete g.alma_inicio3d; const x = abre({ guardado: g }); ok(!x.soles.length, '7 · con el modo apagado no se pone'); }
  { const x = abre({ guardado: L(.2, H, 1) }); x.ids['i-3d'].checked = false; x.ids['i-3d'].onchange(); ok(x.soles[x.soles.length - 1] === null && !('alma_luz' in x.guardado), '7 · apagar el modo devuelve la luz automática y la borra'); }
  ok(!/faseDia|amanecer_min|\.puesta\(|\.amanecer\(|SAVidrio\.hora|\.hora\(ms/.test(JS.replace(/\/\*[\s\S]*?\*\//g, '')) && /A\.sol\(k\)/.test(JS), '7 · la capa no decide la fase ni pone la hora: solo la altura, por la puerta de la Habitación');
  ok(/SN\(\)\.astro\.mano\(\{/.test(JS) && !/san-astro-(sol|luna|v|b)/.test(JS), '7 · no hay otro sol: va al dedo el astro de la roca (SANav.astro)'); }
{ /* la regla de los puntos, con aparatos fingidos: cuánto tarda un cuadro según los puntos que se dibujan */
  const corre = (tarda, dpr, seg) => { const A = abre({ guardado: { alma_inicio3d: '1' } }).A, V = A._V; V.vivo = true; V.piso = Math.min(dpr, 2); V.esc = V.tope = dpr; let t = 1, menos = V.esc, cambios = 0; while (t < seg * 1000 && !V.rendido) { const x = tarda(V.esc), e = V.esc; t += x; A.puntos(x, t); if (V.esc !== e) cambios++; menos = Math.min(menos, V.esc); } return { esc: V.esc, menos, cambios, rendido: !!V.rendido, vivo: A.activo(), t }; };
  const fijo = corre(() => 33.4, 3, 120), carga = corre((e) => 30 * e * e / 9, 3, 60), bien = corre(() => 16.7, 3, 60), pad = corre(() => 33.4, 2, 120), malo = corre(() => 90, 3, 60), uno = corre(() => 33.4, 1, 60);
  ok(fijo.esc === 3 && fijo.cambios <= 2 && !fijo.rendido, '8 · fijo a 30 cuadros (bajo consumo, calor o la app): prueba una sola vez y se queda con sus 3 puntos por punto');
  ok(carga.esc === 2 && !carga.rendido, '8 · si de verdad le pesa, baja a 2 puntos por punto y ahí se queda');
  ok(bien.esc === 3 && !bien.cambios && pad.esc === 2 && !pad.cambios && !pad.rendido && uno.esc === 1, '8 · el que va bien no cambia, un iPad (2 puntos) a 30 cuadros tampoco, y una pantalla de 1 punto se queda en 1');
  ok([fijo, carga, bien, pad, malo].every((x) => x.menos >= 2), '8 · nunca menos de 2 puntos por punto');
  ok(malo.rendido && !malo.vivo && malo.t < 25000, '8 · si ni así alcanza, vuelve solo el inicio de siempre (' + Math.round(malo.t / 1000) + ' s)'); }
{ /* la cadena de imagen, con aparatos fingidos: cuánto tarda un cuadro según el nivel y los puntos */
  const Cubo = require(path.join(R, 'js/alma-motor-cubo.js'));
  ok(/\n  var IMAGEN = 0;\n/.test(JS), '9 · la cadena de imagen va apagada (IMAGEN = 0) hasta que Juan elija mirando el banco «Imagen de cine»');
  const corre = (tarda, seg, o) => { const A = abre({ guardado: { alma_inicio3d: '1' }, motor: Cubo, ...o }).A, V = A._V; V.vivo = true; V.piso = 2; V.esc = V.tope = 3; if (!(o && o.sin)) V.imagen = Cubo.IMAGEN.intenso; let t = 1; const niveles = [V.nivel]; let con = ''; while (t < seg * 1000 && !V.rendido) { const x = tarda(V.nivel, V.esc); t += x; A.puntos(x, t); if (V.nivel !== niveles[niveles.length - 1]) niveles.push(V.nivel); if (!con && V.esc !== 3) con = V.nivel; } return { niveles: niveles.join(), esc: V.esc, con, rendido: !!V.rendido }; };
  const pesa = corre((n) => (n === 'bajo' ? 15 : 30), 60), bien = corre(() => 15, 60), todo = corre((n, e) => 30 * e * e / 9 + (n === 'bajo' ? 0 : 10), 60), ahorro = corre(() => 15, 5, { ahorro: true }), sin = corre(() => 30, 20, { sin: true });
  ok(pesa.niveles === 'alto,medio,bajo' && pesa.esc === 3 && !pesa.rendido, '9 · si lo que pesa es la cadena, baja ella (alto, medio, bajo) y los puntos no se tocan: ' + pesa.niveles + ' con ' + pesa.esc);
  ok(bien.niveles === 'alto' && bien.esc === 3, '9 · el que va bien se queda en alto con sus puntos');
  ok(todo.niveles === 'alto,medio,bajo' && todo.con === 'bajo' && todo.esc === 2 && !todo.rendido, '9 · si le pesa todo, los puntos se prueban solo cuando la cadena ya va en bajo, y nunca menos de 2: ' + todo.niveles + ', puntos con ' + todo.con);
  ok(ahorro.niveles === 'alto,bajo', '9 · con ahorro de batería va en bajo: ' + ahorro.niveles);
  ok(sin.niveles === 'alto', '9 · con la cadena apagada, el nivel ni se mira: la regla de los puntos es la de siempre'); }
process.exit(mal);

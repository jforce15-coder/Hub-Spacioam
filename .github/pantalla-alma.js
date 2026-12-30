/* LA PANTALLA DE ALMA (Juan, 18-dic-2026: eligió A · Una pieza, con píldoras y formas combinadas; registro pjmxsukras783,
   #1970). Decisión 167 (docs/decisiones/167-pantalla-de-alma.md). Sin navegador y en segundos revisa:
   1. las reglas puras (AlmaPantalla.reglas): el orden (lo que te toca → pienso → música → avance → frase), la forma (la
      música es combinada), la vuelta (12 s, ‖ la para, tocar la para 60 s, calma = uno quieto) y la música combinada, que
      sale de AlmaGuia.reglas.botones (una sola fuente: aquí nada de copiar la lógica de la música);
   2. un solo lugar: la Pantalla pinta dentro de #alma-guia (alma-guia.js la ubica y la esconde), sin capa propia
      (nada de position:fixed) y sin reloj propio (nada de setInterval ni requestAnimationFrame: un solo latido);
   3. vidrio líquido con --vid-*, su respaldo sin vidrio, reducir transparencia y reducir movimiento;
   4. los ganchos: inicio.html carga alma-pantalla.js antes de alma-piensa.js y alma-guia.js; Alma guía pinta con
      AlmaPantalla.pintar; «Escucha lo que pienso» entra como widget («piensa»), abre la lista y se va con la roca fuera de
      su lugar (nubeRocaQuieta); sin pedidos en curso, se quita;
   5. las barras que no se van: el chat de voz mide .ini-arriba y .tb-barra antes de encender y viaja (FLIP) hacia .cv-pt y
      .cv-pil; con reducir movimiento, no viaja.
   6. los widgets con lo tuyo (js/alma-widgets.js): la decisión que más urge y el avance, que no sale si la Isla ya lo muestra.
   node .github/pantalla-alma.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const raiz = path.resolve(process.argv[2] || '.');
const leer = (f) => fs.readFileSync(path.join(raiz, f), 'utf8');
const fallas = []; const mal = (m) => fallas.push(m);

const pan = leer('js/alma-pantalla.js'), guia = leer('js/alma-guia.js'), piensa = leer('js/alma-piensa.js'), inicio = leer('alma/inicio.html'), cv = leer('js/alma-chatvoz.js');

/* 1. Reglas */
const w = {};
try { vm.runInNewContext(guia, { window: w, Math, String, Object, Array, Number }); vm.runInNewContext(pan, { window: w, Math, String, Object, Array, Number, Infinity }); }
catch (e) { mal('js/alma-pantalla.js o js/alma-guia.js no cargan sin página: ' + e.message); }
const R = w.AlmaPantalla && w.AlmaPantalla.reglas;
if (!R) mal('js/alma-pantalla.js: AlmaPantalla.reglas no existe sin página.');
else {
  const ids = (l) => R.orden(l.map((id) => ({ id }))).map((x) => x.id).join(',');
  if (ids(['guia', 'avance', 'musica', 'piensa', 'toca']) !== 'toca,piensa,musica,avance,guia') mal('Orden: lo que te toca → Escucha lo que pienso → la música → el avance → la frase de Alma guía (salió ' + ids(['guia', 'avance', 'musica', 'piensa', 'toca']) + ').');
  if (R.forma({ id: 'musica' }) !== 'combinado' || R.forma({ id: 'guia' }) !== 'pildora' || R.forma({ id: 'piensa' }) !== 'pildora') mal('Forma: la música es combinada y casi todo lo demás píldora (Juan: «tipo pill en su mayoría»).');
  if (R.ROTA_MS !== 12000) mal('La vuelta es lenta: 12 s por widget (el público de Alma se distrae fácil).');
  const L = ['piensa', 'musica', 'guia'], t0 = 1000000;
  if (R.siguiente({ ids: L, actual: 'piensa', desde: t0 }, t0 + 11999) !== 'piensa') mal('siguiente(): antes de 12 s no cambia.');
  if (R.siguiente({ ids: L, actual: 'piensa', desde: t0 }, t0 + 12000) !== 'musica') mal('siguiente(): a los 12 s pasa al que sigue.');
  if (R.siguiente({ ids: L, actual: 'guia', desde: t0 }, t0 + 12000) !== 'piensa') mal('siguiente(): después del último vuelve al primero.');
  if (R.siguiente({ ids: L, actual: 'musica', desde: t0, pausa: Infinity }, t0 + 999999) !== 'musica') mal('siguiente(): con ‖ se queda quieto.');
  if (R.siguiente({ ids: L, actual: 'musica', desde: t0, pausa: t0 + R.PAUSA_MS }, t0 + 30000) !== 'musica' || R.PAUSA_MS !== 60000) mal('siguiente(): tocar un widget lo deja quieto 60 s.');
  if (R.siguiente({ ids: L, actual: 'musica', desde: t0, calma: true }, t0 + 99999) !== 'piensa') mal('siguiente(): con reducir movimiento o Modo calma, uno solo y quieto: el de más prioridad.');
  if (R.siguiente({ ids: L, actual: 'avance', desde: t0 }, t0) !== 'piensa') mal('siguiente(): si el que estaba se fue, sale el de más prioridad.');
  if (R.siguiente({ ids: [] }, t0) !== null) mal('siguiente(): sin widgets, nada.');
  const NADA = { ok: true, conectado: true, sonando: { hay: false }, sugerida: { n: 2, titulo: 'Green Onions' } };
  const PAUSA = { ok: true, conectado: true, sonando: { hay: true, suena: false, titulo: 'Chameleon' }, sugerida: NADA.sugerida };
  const SUENA = { ok: true, conectado: true, sonando: { hay: true, suena: true, titulo: 'Cissy Strut' }, sugerida: NADA.sugerida };
  const m = (x) => R.musica(x, w.AlmaGuia.reglas);
  const a = m(SUENA), b = m(PAUSA), c = m(NADA);
  if (!a || a.circulo.id !== 'pausar' || a.circulo.icono !== 'pausa' || a.pildora.id !== 'siguiente') mal('Música sonando: el círculo pausa (‖) y la píldora es «Siguiente».');
  if (!b || b.circulo.id !== 'seguir' || b.circulo.icono !== 'play' || b.pildora.id !== 'sugerida' || b.pildora.t !== 'Música sugerida' || b.pildora.sub !== 'Green Onions') mal('Música en pausa: el círculo ▶ sigue y la píldora es «Música sugerida» con su título (dos opciones).');
  if (!c || c.circulo.id !== 'sugerida' || c.pildora.t !== 'Música sugerida' || c.pildora.sub !== 'Green Onions') mal('Sin música: el círculo ▶ pone la Sugerida y la píldora dice «Música sugerida» y su título.');
  if (m({ ok: false }) !== null || m({ ok: true, conectado: false }) !== null) mal('Sin Spotify o sin permiso (no es el principal): no hay widget de música.');
}
if (!/R\.botones\('ruta', m, false\)/.test(pan)) mal('js/alma-pantalla.js: la música combinada sale de AlmaGuia.reglas.botones (contexto «ruta»): una sola fuente.');
if (/suena\s*\?|s\.suena|sonando\.suena/.test(pan)) mal('js/alma-pantalla.js: no copies la lógica de la música (sonando/suena): pídela a AlmaGuia.reglas.');

/* 2. Un solo lugar, un solo latido */
if (/position:fixed/.test(pan)) mal('js/alma-pantalla.js: sin capa propia (position:fixed): el lugar y la altura los pone #alma-guia en alma/inicio.html.');
if (!/if \(P\.pausa !== Infinity\) pausar\(\)/.test(pan)) mal('js/alma-pantalla.js: tocar un widget no pisa la pausa de ‖ (if (P.pausa !== Infinity) pausar()).');
if (!/b\.closest\('\.apa-w'\)/.test(pan)) mal('js/alma-pantalla.js: el toque va al widget del botón (b.closest(\'.apa-w\')), aunque esté saliendo.');
if (/min-height:(?:[0-3]\d|4[0-3])px/.test(pan)) mal('js/alma-pantalla.js: los botones miden 44 px o más.');
if (/setInterval|requestAnimationFrame|AlmaLatido/.test(pan)) mal('js/alma-pantalla.js: sin reloj propio (setInterval, requestAnimationFrame o AlmaLatido): se pinta en el latido de Alma guía.');

/* 3. Vidrio y movimiento */
if (!/\.apa \.apa-v\{background:var\(--vid-barra[^']*backdrop-filter:var\(--vid-filtro/.test(pan)) mal('js/alma-pantalla.js: los widgets son de vidrio líquido (.apa .apa-v con --vid-barra y --vid-filtro).');
if (!/@supports not \(\(backdrop-filter:blur\(1px\)\) or \(-webkit-backdrop-filter:blur\(1px\)\)\)\{\.apa \.apa-v\{/.test(pan)) mal('js/alma-pantalla.js: sin backdrop-filter, un fondo claro que se lea (@supports not …).');
if (!/@media \(prefers-reduced-transparency:reduce\)\{\.apa \.apa-v\{/.test(pan)) mal('js/alma-pantalla.js: con reducir transparencia, opaco.');
if (!/@media \(prefers-reduced-motion:reduce\)\{\.apa \.apa-pil\{transition:none\}/.test(pan)) mal('js/alma-pantalla.js: con reducir movimiento, la píldora no se estira (solo fundido).');
if (/stroke:(?!none)|border:[1-9]/.test(pan)) mal('js/alma-pantalla.js: sin borde oscuro: solo la orilla de luz (--vid-luz).');
if (!/mask:radial-gradient\(circle 30px/.test(pan)) mal('js/alma-pantalla.js: la píldora de la música abraza al círculo (lado cóncavo con mask:radial-gradient(circle 30px …)).');

/* 4. Ganchos */
const iPan = inicio.indexOf('js/alma-pantalla.js'), iPi = inicio.indexOf('js/alma-piensa.js?'), iGu = inicio.indexOf('js/alma-guia.js?');
if (iPan < 0 || !(iPan < iPi && iPan < iGu)) mal('alma/inicio.html: carga js/alma-pantalla.js antes de js/alma-piensa.js y js/alma-guia.js.');
if (!/var r = P\.pintar\(g\);/.test(guia) || !/P\.poner\('musica'/.test(guia) || !/P\.poner\('guia'/.test(guia)) mal('js/alma-guia.js, pintar(): la frase y la música son widgets de la Pantalla (P.poner(\'guia\'…), P.poner(\'musica\'…), P.pintar(g)).');
if (!/top = lugar\(roca, g\._alto, techo\(\)\)/.test(guia) || !/!oculta\(\)/.test(guia)) mal('js/alma-guia.js: el lugar arriba de la roca y el escondite siguen en Alma guía (lugar, oculta).');
const fn = (piensa.match(/function nube\(g, n\) \{[\s\S]*?\n  \}\n/) || [''])[0];
if (!/Pa\.poner\("piensa", nubeRocaQuieta\(g\) \? \{[^}]*toca: function \(\) \{ lista\(\); \}/.test(fn)) mal('js/alma-piensa.js, nube(): con la Pantalla, «Escucha lo que pienso» es el widget «piensa», abre la lista y se va con la roca fuera de su lugar (nubeRocaQuieta).');
if (!/if \(!g \|\| !n \|\| !g\.capa\) \{[^\n]*Pa\.quitar\("piensa"\)/.test(fn)) mal('js/alma-piensa.js, nube(): sin pedidos en curso, el widget «piensa» se quita.');

/* 4b. Apagada en el inicio (Juan, 30-dic-2026). Decisión 256 (docs/decisiones/256-sin-widget-arriba-de-alma.md): corre Alma
   guía con una página de mentira: escondida y sin preguntarle a Spotify; la muestra (#guia-demo) sí la pinta. */
{
  const prende = (demo) => {
    const g = { hidden: false, pintada: 0, setAttribute() {}, classList: { add() {}, remove() {} }, style: {} }, pide = [], luego = [];
    const doc = { readyState: 'complete', visibilityState: 'visible', body: { matches: () => false }, documentElement: { getAttribute: () => 'casa', hasAttribute: () => false, matches: () => false },
      getElementById: (id) => id === 'alma-guia' ? g : null, querySelector: () => null, addEventListener() {} };
    const win = { addEventListener() {}, AlmaPantalla: { reglas: { musica: () => null }, poner() {}, ocupada: () => false, pintar: () => { g.pintada++; return { hay: true, cambio: false }; } } };
    const corre = (f) => luego.push(f);
    vm.runInNewContext(guia, { window: win, document: doc, location: { hash: demo ? '#guia-demo' : '' }, navigator: {}, setTimeout: corre, setInterval: corre, clearTimeout() {},
      ALMA: win.ALMA = { destino: () => ({ url: 'x', token: 'x' }) }, SAAuth: win.SAAuth = { session: () => 'x' }, fetch: (...a) => { pide.push(a); return Promise.resolve({ json: () => ({}) }); },
      Promise, JSON, Math, String, Object, Array, Number });
    if (!demo) luego.forEach((f) => f());
    return { g, pide: pide.length, en: win.AlmaGuia.enInicio };
  };
  const real = prende(false), muestra = prende(true);
  if (real.en !== false || !real.g.hidden || real.g.pintada || real.pide) mal('Juan quitó el widget de arriba de Alma (30-dic-2026, Decisión 256): en el inicio, Alma guía queda escondida, no pinta y no le pregunta a Spotify (EN_INICIO en js/alma-guia.js).');
  if (!muestra.g.pintada) mal('js/alma-guia.js: la muestra #guia-demo sigue pintando la Pantalla de Alma (la usan los bots).');
}

/* 5. Las barras que no se van */
if (!/caja\("\.ini-arriba"\)/.test(cv) || !/caja\("\.tb-barra"\)/.test(cv)) mal('js/alma-chatvoz.js, mostrar(): mide .ini-arriba y .tb-barra antes de encender el chat de voz.');
if (!/viaja\(\[\[r\.querySelector\("\.cv-pt"\)[^\n]*\[r\.querySelector\("\.cv-pil"\)/.test(cv)) mal('js/alma-chatvoz.js: el encabezado (.cv-pt) y la píldora (.cv-pil) nacen con la caja de las barras y viajan a la suya.');
if (!/function viaja\(pares\) \{\s*if \(RM\) return;/.test(cv)) mal('js/alma-chatvoz.js, viaja(): con reducir movimiento no viaja (solo el fundido).');
if (/style\.transition\s*=/.test((cv.match(/function viaja\(pares\) \{[\s\S]*?\n  \}\n/) || [''])[0])) mal('js/alma-chatvoz.js, viaja(): con la Web Animations API (e.animate), sin pisar style.transition (las barras guardan su fundido y la física su «none»).');

/* 6. Widgets con lo tuyo (js/alma-widgets.js): «lo que te toca» y «avance» */
const wid = leer('js/alma-widgets.js'), ww = {};
vm.runInNewContext(wid, { window: ww, String, Number, Object });
const W = ww.AlmaWidgets && ww.AlmaWidgets.reglas;
if (!W) mal('js/alma-widgets.js: AlmaWidgets.reglas no existe sin página.');
else {
  const A = [{ id: 1, titulo: 'Vieja', ts: 1 }, { id: 2, titulo: 'Nueva', ts: 9 }, { id: 3, titulo: 'Urge', ts: 2, importancia: 3, area: 'finanzas' }];
  if ((W.toca(A) || {}).id !== '3' || W.toca(A).area !== 'finanzas') mal('toca(): primero la que urge.');
  if ((W.toca(A, { 3: 1 }) || {}).id !== '2') mal('toca(): sin la que ya abriste, la más nueva.');
  if (W.toca([]) !== null || W.toca(null) !== null || W.toca([{ id: 5, titulo: ' ' }]) !== null) mal('toca(): sin nada que decidir, no hay widget.');
  const largo = W.toca([{ id: 1, titulo: 'Un título larguísimo que nunca cabría entero en dos renglones del teléfono de nadie' }]).texto;
  if (largo.length > 62 || !/[a-zé]…$/.test(largo)) mal('toca(): un título largo se corta en una palabra entera (salió «' + largo + '»).');
  const F = [{ id: 'a', corto: 'Isla', etapa: { t: 'Listo', hecho: true } }, { id: 'b', corto: 'Menú', etapa: { t: 'Construyendo' } }];
  if ((W.avance(F, false) || {}).texto !== 'Menú: Construyendo') mal('avance(): el primer pedido que se mueve, no el ya hecho.');
  if (W.avance(F, true) !== null) mal('avance(): si la Isla ya lo muestra, no sale dos veces.');
  if (W.avance([], false) !== null) mal('avance(): sin pedidos, no hay widget.');
}
if (/setInterval|setTimeout|requestAnimationFrame|fetch\(|AlmaLatido/.test(wid)) mal('js/alma-widgets.js: sin reloj ni pedidos propios: lee lo que la página ya trajo.');
if (!/AlmaWidgets\.poner\(P\)/.test(guia) || !/AlmaWidgets\.pend\(r\)/.test(inicio)) mal('Los widgets con lo tuyo se ponen en el latido de Alma guía y reciben la lista del Centro de mando (alma/inicio.html).');
if (!(inicio.indexOf('js/alma-widgets.js') > iPan && inicio.indexOf('js/alma-widgets.js') < iGu)) mal('alma/inicio.html: carga js/alma-widgets.js entre alma-pantalla.js y alma-guia.js.');

/* Decisión */
['js/alma-pantalla.js', 'js/alma-widgets.js', 'js/alma-guia.js', 'js/alma-piensa.js', 'js/alma-chatvoz.js'].forEach((f) => { if (!/Decisión 167/.test(leer(f))) mal(f + ': falta la línea «Decisión 167 (docs/decisiones/167-pantalla-de-alma.md)».'); });

if (fallas.length) { fallas.forEach((f) => console.log('::error::' + f)); process.exit(1); }
console.log('✓ La Pantalla de Alma: una pieza (orden, 12 s, ‖, calma), la música combinada desde AlmaGuia.reglas, vidrio líquido, un solo lugar y un solo latido, «Escucha lo que pienso» como widget y las barras que viajan al chat de voz.');

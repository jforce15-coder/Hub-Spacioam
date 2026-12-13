/* LOS 4 FANTÁSTICOS EN LA BARRA DE ARRIBA (specs/2026-12-12-cuatro-fantasticos, T3; banco pjmxkiic0g336, Juan 12-dic-2026:
   «Me tienen que aparecer arriba en la barra de navegación, reemplazando la hora y el día cuando estén activos. Cuando estén
   inactivos también tienen que aparecer arriba, pero solo como puntitos… La barra ya habíamos puesto que estuviera con
   colores y con glow, y no miro nada»). Lo que no se veía: la elección de Juan (brillo C, cada uno independiente, arcoíris
   con los 4, blanco en péndulo) quedó en el registro y la píldora (T3) nunca se construyó. Esta revisión cuida que no se pierda:
   1. alma/inicio.html pinta la barra con barraPintar a partir de lo que dice el Hub (encendido y agentes: rol, estado, progreso).
   2. Encendidos: html.c4-on (los 4 al centro; la hora y el día ultra chiquitos en la esquina); apagados: html.c4-duerme
      (puntitos que respiran); alguien trabaja: html.c4-brilla (el brillo del borde). Lo prueba con un DOM de juguete.
   3. El brillo es el C del banco: el borde que fluye (c4-arco) y el halo afuera (c4-anillo); con los 4 trabajando, el arcoíris;
      con menos, solo los colores de los que trabajan.
   4. Cada uno con su movimiento: naranja pasitos, verde carrito, azul picada, blanco péndulo (B); durmiendo, siesta.
   5. Liviano: sin setInterval ni requestAnimationFrame propios (el movimiento es CSS; los datos, con AlmaLatido), con
      «reducir movimiento» todo quieto y las duraciones por el ritmo de Alma (SANav.rocaMs → --c4-r).
   Uso: node .github/cuatro-barra.js */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const INI = fs.readFileSync(path.join(R, 'alma/inicio.html'), 'utf8');

/* el bloque de Los 4 (el script con window.AlmaCuatro); sus colores, de js/alma-cuatro-colores.js (una sola fuente) */
ok(/<script src="\.\.\/js\/alma-cuatro-colores\.js\?v=[^"]+"><\/script>/.test(INI), '1 · el inicio carga los colores de Los 4 de su única fuente (js/alma-cuatro-colores.js)');
const scripts = [...INI.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const C4 = scripts.find((s) => /window\.AlmaCuatro = \{/.test(s)) || '';
ok(!!C4 && /function barraPintar\(v\)/.test(C4), '1 · el bloque de Los 4 tiene barraPintar (alma/inicio.html)');
ok(/barraPintar\(r\);/.test(C4) && /barra: barraPintar/.test(C4), '1 · se pinta con lo que devuelve el Hub (pintar → barraPintar) y AlmaCuatro.barra queda para el banco');
const ini = C4.indexOf('/* ── T3 · Los 4 en la barra de arriba'), fin = C4.indexOf('window.AlmaCuatro = {');
const T3 = ini >= 0 && fin > ini ? C4.slice(ini, fin) : '';
ok(!!T3, '1 · el tramo T3 está marcado («T3 · Los 4 en la barra de arriba»)');
ok(!/setInterval|requestAnimationFrame|setTimeout/.test(T3), '5 · el tramo T3 no tiene relojes propios (ni setInterval, ni requestAnimationFrame, ni setTimeout)');
ok(/AlmaLatido\(function \(\) \{ if \(C4\.v && C4\.v\.encendido/.test(C4), '5 · encendidos, los datos llegan con AlmaLatido (el reloj único del inicio)');
ok(/SANav\.rocaMs/.test(T3) && /--c4-r/.test(T3), '5 · las duraciones pasan por el ritmo de Alma (SANav.rocaMs → --c4-r)');

/* el CSS */
const css = (INI.match(/<style[^>]*>([\s\S]*?)<\/style>/g) || []).join('\n');
const tiene = (re, m) => ok(re.test(css), m);
tiene(/html\.c4-on #tb-hora \.th \{[^}]*transform: scale\(\.3\)/, '2 · encendidos, la hora y el día se achican a la esquina (scale .3)');
tiene(/html:is\(\.c4-on, \.c4-duerme\) #tb-hora \.c4 \{ display: flex; \}/, '2 · los 4 se ven encendidos y apagados');
tiene(/html\.c4-duerme #tb-hora \.c4-u::before \{[^}]*animation: c4-zz/, '2 · apagados: puntitos que respiran (c4-zz)');
tiene(/\[data-r="coordinador"\] \.c4-a \{ animation: c4-pasitos/, '4 · naranja (Coordinador): pasitos');
tiene(/\[data-r="buscador"\] \.c4-a \{ animation: c4-carrito/, '4 · verde (Buscador): carrito');
tiene(/\[data-r="navegador"\] \.c4-a \{ animation: c4-picada/, '4 · azul (Navegador): picada');
tiene(/\[data-r="revisor"\] \.c4-a \{ animation: c4-pendulo/, '4 · blanco (Revisor): péndulo (Juan eligió B)');
tiene(/\[data-e="durmiendo"\] \.c4-a[^{]*\{ animation: c4-siesta/, '4 · durmiendo: siesta');
tiene(/\.c4-brillo \.c4-arco \{/, '3 · el borde que fluye (c4-arco)');
tiene(/\.c4-brillo \.c4-anillo \{/, '3 · el halo afuera (c4-anillo): el brillo C');
tiene(/@media \(prefers-reduced-motion: reduce\) \{ #tb-hora \.c4 \*[^}]*animation: none/, '5 · con «reducir movimiento», todo quieto');
const medias = [...css.matchAll(/@media([^{]*)\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}/g)].filter((m) => /(width|height)/.test(m[1]) && /\.c4/.test(m[2]));
ok(!medias.length, '5 · ninguna regla de los 4 va dentro de un @media de ancho o alto (solo la escala, --ini-k)');

/* 2 y 3 con un DOM de juguete */
function nodo(tag) {
  const n = { tagName: tag, children: [], attrs: {}, style: { p: {}, setProperty(k, v) { this.p[k] = v; } }, classList: null, parentNode: null, _html: '', listeners: {} };
  const cls = new Set();
  n.classList = { add: (...a) => a.forEach((x) => cls.add(x)), remove: (...a) => a.forEach((x) => cls.delete(x)), toggle: (x, f) => { const on = f === undefined ? !cls.has(x) : !!f; on ? cls.add(x) : cls.delete(x); return on; }, contains: (x) => cls.has(x) };
  n.setAttribute = (k, v) => { n.attrs[k] = String(v); }; n.getAttribute = (k) => (k in n.attrs ? n.attrs[k] : null);
  n.appendChild = (c) => { n.children.push(c); c.parentNode = n; return c; };
  n.addEventListener = (k, f) => { n.listeners[k] = f; };
  Object.defineProperty(n, 'innerHTML', { set(h) { n._html = h; n.children = []; n._units = {}; (h.match(/data-r="(\w+)"/g) || []).forEach((m) => { const r = m.slice(8, -1), u = nodo('span'); u.attrs['data-r'] = r; n._units[r] = u; }); n.firstChild = nodo('button'); }, get() { return n._html; } });
  n.querySelector = (s) => { const m = /\[data-r="(\w+)"\]/.exec(s); if (m) return (n._units || {})[m[1]] || null; if (s === '.th-caja') return n._caja || null; return null; };
  return n;
}
const html = nodo('html'), tb = nodo('div'), ar = nodo('div'); tb._caja = nodo('div');
const doc = { documentElement: html, createElement: nodo, getElementById: (id) => (id === 'tb-hora' ? tb : id === 'ini-arriba' ? ar : nodo('div')) };
const sesion = Buffer.from(JSON.stringify({ p: { apps: { alma: 'admin_principal' } } })).toString('base64url') + '.firma';
let pintar = null;
try {
  const w = { SAAuth: { session: () => sesion } };
  /* lo que T3 usa del bloque: $, principal, abrirSesiones, C4 */
  const pre = 'var $ = function (id) { return document.getElementById(id); }; var C4 = { v: null };' +
    'function principal() { return true; } function abrirSesiones() {}\n';
  /* los colores salen de su única fuente (js/alma-cuatro-colores.js), como en la página */
  new Function('window', fs.readFileSync(path.join(R, 'js/alma-cuatro-colores.js'), 'utf8'))(Object.assign(w, { document: doc }));
  pintar = new Function('document', 'window', 'SANav', 'MutationObserver', pre + T3 + '\nreturn { barraPintar: barraPintar, degradado: degradado };')(doc, w, { rocaMs: (ms) => ms / 0.6 }, function () { return { observe() {} }; });
} catch (e) { ok(false, '2 · el tramo T3 corre en un DOM de juguete: ' + e.message); }
if (pintar) {
  const AG = (est) => ['coordinador', 'buscador', 'navegador', 'revisor'].map((r, i) => ({ rol: r, estado: est[i], progreso: 40 }));
  const clases = () => ['c4-on', 'c4-duerme', 'c4-brilla'].filter((c) => html.classList.contains(c)).join(' ');
  pintar.barraPintar({ ok: true, encendido: false, agentes: AG(['libre', 'libre', 'libre', 'libre']) });
  const c = tb.children[0];
  ok(clases() === 'c4-duerme' && c && c._units.revisor.getAttribute('data-e') === 'apagado', '2 · apagados: html.c4-duerme y cada uno «apagado» (' + clases() + ')');
  pintar.barraPintar({ ok: true, encendido: true, vence_en_min: 40, agentes: AG(['trabajando', 'durmiendo', 'trabado', 'libre']) });
  ok(clases() === 'c4-on c4-brilla' && c._units.buscador.getAttribute('data-e') === 'durmiendo' && c._units.navegador.getAttribute('data-e') === 'trabado', '2 · encendidos con uno trabajando: html.c4-on y c4-brilla; cada uno con su estado (' + clases() + ')');
  const br = ar.children[0], g1 = br && br.style.p['--c4g'] || '';
  ok(/#FF8A3D/.test(g1) && !/#3DCB78|#4C8DFF|#9B6BFF/.test(g1), '3 · con solo el Coordinador trabajando, el brillo es de su color (naranja)');
  pintar.barraPintar({ ok: true, encendido: true, vence_en_min: 40, agentes: AG(['trabajando', 'trabajando', 'trabajando', 'trabajando']) });
  const g4 = br.style.p['--c4g'] || '';
  ok(/#4C7DFF/.test(g4) && /#9B6BFF/.test(g4) && /#FF5C8A/.test(g4) && /#FFB347/.test(g4), '3 · con los 4 trabajando, el arcoíris');
  pintar.barraPintar({ ok: true, encendido: true, vence_en_min: 40, agentes: AG(['durmiendo', 'durmiendo', 'libre', 'terminado']) });
  ok(clases() === 'c4-on', '3 · encendidos sin nadie trabajando: sin brillo (' + clases() + ')');
  const d = pintar.degradado(['#111111', '#222222']);
  ok(/^linear-gradient\(90deg, #111111 0\.00%/.test(d) && /#111111 100\.00%\)$/.test(d), '3 · el degradado empieza y termina en el mismo color (sin costura al deslizarse)');
  pintar.barraPintar(null);
  ok(clases() === '', '1 · sin datos del Hub (o no es el principal), nada en la barra');
}
process.exit(fallo);

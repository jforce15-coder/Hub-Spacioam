/* LOS 4 FANTÁSTICOS EN LA BARRA DE ARRIBA (specs/2026-12-12-cuatro-fantasticos, T3; banco pjmxkiic0g336, Juan 12-dic-2026:
   «Me tienen que aparecer arriba en la barra de navegación, reemplazando la hora y el día cuando estén activos. Cuando estén
   inactivos también tienen que aparecer arriba, pero solo como puntitos… La barra ya habíamos puesto que estuviera con
   colores y con glow, y no miro nada»). Corrección de Juan, 13-dic-2026, al ver la captura: en espera, 4 destellos casi
   puntos a la IZQUIERDA de la hora, que rebotan, sin mover la hora ni la fecha; trabajando, los puntitos crecen y empujan la
   hora y la fecha a la derecha, apiladas (la hora arriba, la fecha abajo) junto a Ajustes, que se lean (nada de la hora
   «ultra chiquita» en la esquina); el brillo con el color de cada uno que trabaja y el arcoíris con los 4; todo suave.
   Esta revisión cuida que no se pierda:
   1. alma/inicio.html pinta la barra con barraPintar a partir de lo que dice el Hub (encendido y agentes: rol, estado, progreso).
   2. Clases: html.c4-puntos (se ven los 4), html.c4-trabaja (alguien trabaja: la disposición apilada), html.c4-brilla (el
      brillo), html.c4-on / c4-duerme (encendidos o no). Dónde queda cada cosa lo mide barraMedir (variables --c4-*): en espera
      los puntitos terminan antes de la hora; trabajando la hora y la fecha quedan apiladas y alineadas a la derecha. Lo prueba
      con un DOM de juguete con medidas.
   3. El brillo es el C del banco: el borde que fluye (c4-arco) y el halo afuera (c4-anillo); con los 4 trabajando, el arcoíris;
      con menos, solo los colores de los que trabajan.
   4. Cada uno con su movimiento: naranja pasitos, verde carrito, azul picada, amarillo péndulo (B); durmiendo, siesta; en
      espera, la Espera viva (16-dic-2026: nunca el rebote en grupo).
   5. Liviano y suave: sin setInterval ni requestAnimationFrame ni setTimeout propios (el movimiento es CSS; los datos, con
      AlmaLatido), transiciones de transform y width con la misma curva (nada salta), con «reducir movimiento» todo quieto y
      las duraciones por el ritmo de Alma (SANav.rocaMs → --c4-r).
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
ok(/function barraMedir\(trabaja\)/.test(T3) && /barraMedir\(trabaja\);[^\n]*\n\s*h\.classList\.add\("c4-puntos"\)/.test(T3), '2 · barraMedir pone las medidas ANTES de cambiar las clases (la transición sale de donde está)');
const vs = Number((/var VS = ([\d.]+);/.exec(T3) || [])[1]);
ok(vs >= 0.7 && vs <= 1, '2 · trabajando, la hora queda a ' + vs + ' de su tamaño: que se lea (nunca ultra chiquita, Juan 13-dic)');
ok(/addEventListener\("resize", barraOtraVez\)/.test(T3) && /attributeFilter: \["data-arriba"\]/.test(T3), '2 · se vuelve a medir al cambiar el tamaño o la forma de la barra');

/* el CSS */
const css = (INI.match(/<style[^>]*>([\s\S]*?)<\/style>/g) || []).join('\n');
const tiene = (re, m) => ok(re.test(css), m);
const noTiene = (re, m) => ok(!re.test(css), m);
tiene(/html\.c4-puntos #tb-hora \.c4 \{ display: flex; \}/, '2 · los 4 se ven encendidos y apagados (html.c4-puntos)');
tiene(/#tb-hora \.c4 \{[^}]*left: 0;[^}]*width: var\(--c4-fin[^}]*justify-content: flex-end/, '2 · los puntitos viven a la IZQUIERDA de la hora: de la orilla hasta --c4-fin, pegados a la derecha');
/* Juan, 16-dic-2026: «Estado pasivo: no deberían estar rebotando. Tal vez rebotar un par de veces, pero nunca al mismo
   tiempo»: en espera ya no rebotan juntos (c4-rebota), esperan con la Espera viva (AlmaIslaReglas.esperaViva; la regla la
   revisa .github/los4-isla.js, 3c). Decisión 062 */
noTiene(/c4-rebota/, '2 · en espera ya no rebotan todos juntos (sin c4-rebota)');
ok(/BAR\.esp = window\.AlmaIslaReglas\.esperaViva\(/.test(T3) && /BAR\.esp\.activos\(!enIsla && !trabaja\)/.test(T3), '2 · en espera, la Espera viva: cada uno a su manera, nunca dos a la vez (AlmaIslaReglas.esperaViva)');
noTiene(/html\.c4-duerme #tb-hora \.c4 \{[^}]*top:/, '2 · apagados ya no van abajo al centro de la barra (Juan 13-dic: a la izquierda de la hora)');
noTiene(/#tb-hora \.th \{[^}]*transform: scale\(\.3\)/, '2 · la hora ya no se achica «ultra chiquita» a la esquina');
noTiene(/html\.c4-(on|puntos|trabaja)[^{]*#tb-hora[^{]*\{[^}]*display: none/, '2 · nada de la barra se quita con display: none al cambiar (salta); se desvanece');
tiene(/html\.c4-trabaja #tb-hora \.c4-u \{ width: calc\(14px/, '2 · trabajando, los puntitos crecen y ocupan más espacio');
tiene(/html\.c4-trabaja:not\(\.arriba-crece\) #tb-hora:not\(\.th-abierta\) \[data-th="valencia"\] \{ transform: translate\(var\(--c4-vx[^)]*\), var\(--c4-vy[^)]*\)\) scale\(var\(--c4-vs/, '2 · trabajando, la hora se desliza a la derecha y arriba (--c4-vx, --c4-vy, --c4-vs)');
tiene(/html\.c4-trabaja:not\(\.arriba-crece\) #tb-hora:not\(\.th-abierta\) \.th-fe \{ transform: translate\(var\(--c4-fx[^)]*\), var\(--c4-fy/, '2 · trabajando, la fecha va debajo de la hora (--c4-fx, --c4-fy)');
tiene(/#tb-hora \[data-th="valencia"\] \{[^}]*transition: transform \.8s var\(--c4-curva\)/, '5 · la hora se desliza con transición (nada salta)');
tiene(/#tb-hora \.th-fe \{[^}]*transition: transform \.8s var\(--c4-curva\)/, '5 · la fecha se desliza con la misma curva');
tiene(/#tb-hora \.c4 \{[^}]*transition: width \.8s var\(--c4-curva\)/, '5 · el lugar de los puntitos crece con la misma curva');
tiene(/#tb-hora \.c4-u \{[^}]*transition: width \.8s var\(--c4-curva\)/, '5 · cada puntito crece con la misma curva');
tiene(/#tb-hora \.c4-m \{[^}]*transition: opacity \.6s ease, transform \.8s var\(--c4-curva\)/, '5 · el puntito se vuelve chispa con transición');
tiene(/\[data-r="coordinador"\] \.c4-a \{ animation: c4-pasitos/, '4 · naranja (Coordinador): pasitos');
tiene(/\[data-r="buscador"\] \.c4-a \{ animation: c4-carrito/, '4 · verde (Buscador): carrito');
tiene(/\[data-r="navegador"\] \.c4-a \{ animation: c4-picada/, '4 · azul (Navegador): picada');
tiene(/\[data-r="revisor"\] \.c4-a \{ animation: c4-pendulo/, '4 · amarillo (Revisor): péndulo (Juan eligió B)');
tiene(/\[data-e="durmiendo"\], \[data-e="libre"\]\) \.c4-a \{ animation: c4-siesta/, '4 · durmiendo: siesta');
tiene(/\.c4-brillo \.c4-arco \{/, '3 · el borde que fluye (c4-arco)');
tiene(/\.c4-brillo \.c4-anillo \{/, '3 · el halo afuera (c4-anillo): el brillo C');
tiene(/@media \(prefers-reduced-motion: reduce\) \{ #tb-hora \.c4 \*[^}]*animation: none[^]*?\[data-th="valencia"\][^}]*transition: none/, '5 · con «reducir movimiento», todo quieto y sin deslizarse');
noTiene(/:is\([^)]*::before/, '5 · ningún ::before dentro de :is() (el navegador tira la regla entera)');
const medias = [...css.matchAll(/@media([^{]*)\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}/g)].filter((m) => /(width|height)/.test(m[1]) && /\.c4/.test(m[2]));
ok(!medias.length, '5 · ninguna regla de los 4 va dentro de un @media de ancho o alto (solo la escala, --ini-k, y las medidas)');

/* 2 y 3 con un DOM de juguete (con medidas: una barra de teléfono, 262 px, la tarjeta sin escala) */
function nodo(tag) {
  const n = { tagName: tag, children: [], attrs: {}, style: { p: {}, setProperty(k, v) { this.p[k] = v; } }, classList: null, parentNode: null, _html: '', listeners: {}, _q: {} };
  const cls = new Set();
  n.classList = { add: (...a) => a.forEach((x) => cls.add(x)), remove: (...a) => a.forEach((x) => cls.delete(x)), toggle: (x, f) => { const on = f === undefined ? !cls.has(x) : !!f; on ? cls.add(x) : cls.delete(x); return on; }, contains: (x) => cls.has(x) };
  n.setAttribute = (k, v) => { n.attrs[k] = String(v); }; n.getAttribute = (k) => (k in n.attrs ? n.attrs[k] : null);
  n.appendChild = (c) => { n.children.push(c); c.parentNode = n; return c; };
  n.addEventListener = (k, f) => { n.listeners[k] = f; };
  Object.defineProperty(n, 'innerHTML', { set(h) { n._html = h; n.children = []; n._units = {}; (h.match(/data-r="(\w+)"/g) || []).forEach((m) => { const r = m.slice(8, -1), u = nodo('span'); u.attrs['data-r'] = r; n._units[r] = u; }); n.firstChild = nodo('button'); }, get() { return n._html; } });
  n.querySelector = (s) => { const m = /\[data-r="(\w+)"\]/.exec(s); if (m) return (n._units || {})[m[1]] || null; return n._q[s] || null; };
  return n;
}
const caja = (o, el) => Object.assign(el, o);
const html = nodo('html'), tb = nodo('div'), ar = nodo('div'), cj = nodo('div'), V = nodo('button'), fl = nodo('span'), fe = nodo('b');
/* #tb-hora de 64 a 326 (262 px); la tarjeta centrada, 180 px: la hora (V) de 4 a 120 con sus paletas de 29 px; la fecha (fe) en 150 */
caja({ getBoundingClientRect: () => ({ left: 64, top: 12, width: 262, height: 44 }) }, tb);
caja({ offsetWidth: 180, getBoundingClientRect: () => ({ left: 64 + 41, top: 12, width: 180, height: 44 }) }, cj);
caja({ offsetLeft: 4, offsetTop: 0, offsetWidth: 116 }, V); caja({ offsetTop: 7.5, offsetHeight: 29 }, fl); caja({ offsetLeft: 150, offsetTop: 22, offsetWidth: 31, offsetHeight: 14 }, fe);
tb._q['.th-caja'] = cj; cj._q['[data-th="valencia"]'] = V; cj._q['.th-fe'] = fe; V._q['.tbo-flip'] = fl;
const doc = { documentElement: html, createElement: nodo, getElementById: (id) => (id === 'tb-hora' ? tb : id === 'ini-arriba' ? ar : nodo('div')) };
let pintar = null, colores = null;
try {
  const w = { SAAuth: { session: () => 'x' }, addEventListener() {} };
  /* lo que T3 usa del bloque: $, principal, abrirSesiones, C4 */
  const pre = 'var $ = function (id) { return document.getElementById(id); }; var C4 = { v: null };' +
    'function principal() { return true; } function abrirSesiones() {}\n';
  /* los colores salen de su única fuente (js/alma-cuatro-colores.js), como en la página */
  new Function('window', fs.readFileSync(path.join(R, 'js/alma-cuatro-colores.js'), 'utf8'))(Object.assign(w, { document: doc })); colores = w.AlmaCuatroColores;
  pintar = new Function('document', 'window', 'SANav', 'MutationObserver', pre + T3 + '\nreturn { barraPintar: barraPintar, degradado: degradado };')(doc, w, { rocaMs: (ms) => ms / 0.6 }, function () { return { observe() {} }; });
} catch (e) { ok(false, '2 · el tramo T3 corre en un DOM de juguete: ' + e.message); }
if (pintar) {
  const AG = (est) => ['coordinador', 'buscador', 'navegador', 'revisor'].map((r, i) => ({ rol: r, estado: est[i], progreso: 40 }));
  const clases = () => ['c4-puntos', 'c4-on', 'c4-duerme', 'c4-trabaja', 'c4-brilla'].filter((c) => html.classList.contains(c)).join(' ');
  const px = (k) => parseFloat(tb.style.p[k]);
  pintar.barraPintar({ ok: true, encendido: false, agentes: AG(['libre', 'libre', 'libre', 'libre']) });
  const c = tb.children[0];
  ok(clases() === 'c4-puntos c4-duerme' && c && c._units.revisor.getAttribute('data-e') === 'apagado', '2 · apagados: los 4 puntitos (c4-puntos), cada uno «apagado» (' + clases() + ')');
  const horaIzq = 41 + 4 + 6;   // en px de #tb-hora: la tarjeta empieza en 41 y la hora (sin su aire de 6) en 4
  ok(px('--c4-fin') > 0 && px('--c4-fin') <= horaIzq, '2 · en espera, los puntitos terminan antes de la hora (fin ' + px('--c4-fin') + ' ≤ ' + horaIzq + ')');
  pintar.barraPintar({ ok: true, encendido: true, vence_en_min: 40, agentes: AG(['durmiendo', 'libre', 'durmiendo', 'libre']) });
  ok(clases() === 'c4-puntos c4-on', '2 · encendidos sin nadie trabajando: en espera, sin brillo y sin mover la hora (' + clases() + ')');
  pintar.barraPintar({ ok: true, encendido: true, vence_en_min: 40, agentes: AG(['trabajando', 'durmiendo', 'trabado', 'libre']) });
  ok(clases() === 'c4-puntos c4-on c4-trabaja c4-brilla' && c._units.buscador.getAttribute('data-e') === 'durmiendo' && c._units.navegador.getAttribute('data-e') === 'trabado', '2 · uno trabajando: c4-trabaja y c4-brilla; cada uno con su estado (' + clases() + ')');
  /* dónde queda: la hora (escalada desde su orilla izquierda, a 6 px del botón) y la fecha, alineadas a la derecha de #tb-hora */
  const vsN = parseFloat(tb.style.p['--c4-vs']), vx = px('--c4-vx'), vy = px('--c4-vy'), fx = px('--c4-fx'), fy = px('--c4-fy');
  const horaDer = 41 + (4 + 6 + vx) + (116 - 12) * vsN, fechaDer = 41 + 150 + fx + 31, horaAbajo = 7.5 + vy + 29 * vsN, fechaArriba = 22 + fy;
  ok(Math.abs(horaDer - (262 - 10)) < 0.6 && Math.abs(fechaDer - (262 - 10)) < 0.6, '2 · trabajando, la hora y la fecha quedan a la derecha, junto a Ajustes (' + horaDer.toFixed(1) + ' y ' + fechaDer.toFixed(1) + ' de 262)');
  ok(fechaArriba >= horaAbajo && fechaArriba + 14 <= 44 && 7.5 + vy >= 0, '2 · apiladas dentro de la barra: la hora arriba y la fecha abajo (hora termina en ' + horaAbajo.toFixed(1) + ', fecha empieza en ' + fechaArriba.toFixed(1) + ')');
  const pilaIzq = 41 + Math.min(4 + 6 + vx, 150 + fx);
  ok(px('--c4-fin') < pilaIzq && px('--c4-fin') > horaIzq, '2 · trabajando, los puntitos ocupan más espacio y terminan antes de la pila (fin ' + px('--c4-fin') + ' < ' + pilaIzq.toFixed(1) + ')');
  const br = ar.children[0], g1 = br && br.style.p['--c4g'] || '';
  const P4 = (r) => colores.punto(r);   // los colores, de su fuente (no se copian aquí)
  ok(g1.includes(P4('coordinador')) && !g1.includes(P4('buscador')) && !g1.includes(P4('navegador')) && !/#9B6BFF/.test(g1), '3 · con solo el Coordinador trabajando, el brillo es de su color (peach orange)');
  pintar.barraPintar({ ok: true, encendido: true, vence_en_min: 40, agentes: AG(['trabajando', 'trabajando', 'trabajando', 'libre']) });
  const g3 = br.style.p['--c4g'] || '';
  ok(g3.includes(P4('coordinador')) && g3.includes(P4('buscador')) && g3.includes(P4('navegador')) && !/#9B6BFF/.test(g3), '3 · con tres trabajando, los colores de los tres');
  pintar.barraPintar({ ok: true, encendido: true, vence_en_min: 40, agentes: AG(['trabajando', 'trabajando', 'trabajando', 'trabajando']) });
  const g4 = br.style.p['--c4g'] || '';
  ok(/#4C7DFF/.test(g4) && /#9B6BFF/.test(g4) && /#FF5C8A/.test(g4) && /#FFB347/.test(g4), '3 · con los 4 trabajando, el arcoíris');
  pintar.barraPintar({ ok: true, encendido: true, vence_en_min: 40, agentes: AG(['durmiendo', 'durmiendo', 'libre', 'terminado']) });
  ok(clases() === 'c4-puntos c4-on', '3 · encendidos sin nadie trabajando: sin brillo y en espera (' + clases() + ')');
  const d = pintar.degradado(['#111111', '#222222']);
  ok(/^linear-gradient\(90deg, #111111 0\.00%/.test(d) && /#111111 100\.00%\)$/.test(d), '3 · el degradado empieza y termina en el mismo color (sin costura al deslizarse)');
  /* iPhone SE (y 390 px sin isla): #tb-hora de 193 px y la tarjeta casi del mismo ancho; en espera los puntitos (36 px) no
     caben antes de la hora: tapaban el botón de Archivos. Ahí la hora y la fecha se apilan igual que trabajando (c4-apila). */
  caja({ getBoundingClientRect: () => ({ left: 64, top: 12, width: 193, height: 44 }) }, tb);
  caja({ offsetWidth: 188, getBoundingClientRect: () => ({ left: 64 + 2.5, top: 12, width: 188, height: 44 }) }, cj);
  pintar.barraPintar({ ok: true, encendido: false, agentes: AG(['libre', 'libre', 'libre', 'libre']) });
  const finSE = px('--c4-fin'), pilaSE = 2.5 + Math.min(4 + 6 + px('--c4-vx'), 150 + px('--c4-fx'));
  ok(html.classList.contains('c4-apila') && !html.classList.contains('c4-trabaja'), '2 · en espera, si los puntitos no caben antes de la hora, la hora y la fecha se apilan (c4-apila, sin trabajar)');
  ok(finSE >= 36 && finSE < pilaSE, '2 · apiladas en espera, los 4 puntitos caben enteros antes de la pila (fin ' + finSE.toFixed(1) + ' entre 36 y ' + pilaSE.toFixed(1) + ')');
  /* trabajando en el iPhone SE: las 4 chispas (14 px y su aire) no cabían en --c4-fin y se salían por la izquierda: el naranja
     caía encima del botón de Archivos (ronda del Equipo Los 4, 31-dic-2026). barraMedir achica el aire (--c4-aire). */
  pintar.barraPintar({ ok: true, encendido: true, vence_en_min: 40, agentes: AG(['trabajando', 'trabajando', 'trabajando', 'trabajando']) });
  const finT = px('--c4-fin'), aireT = px('--c4-aire'), anchoT = 4 * (14 + 2 * aireT);
  ok(/margin: 0 var\(--c4-aire/.test(INI) && aireT >= 2 && aireT <= 10 && anchoT <= finT + 0.5, '2 · trabajando en el iPhone SE, las 4 chispas caben enteras antes de la pila, sin tapar Archivos (' + anchoT.toFixed(1) + ' ≤ ' + finT.toFixed(1) + ', aire ' + aireT.toFixed(1) + ')');
  /* en 320 px ni con el aire mínimo caben: se achican juntos hacia la hora (--c4-esc), sin pasar de la mitad */
  caja({ getBoundingClientRect: () => ({ left: 64, top: 12, width: 150, height: 44 }) }, tb);
  caja({ offsetWidth: 146, getBoundingClientRect: () => ({ left: 64 + 2, top: 12, width: 146, height: 44 }) }, cj);
  pintar.barraPintar({ ok: true, encendido: true, vence_en_min: 40, agentes: AG(['trabajando', 'trabajando', 'trabajando', 'trabajando']) });
  const fin3 = px('--c4-fin'), esc3 = parseFloat(tb.style.p['--c4-esc']), ancho3 = 4 * (14 + 2 * px('--c4-aire')) * esc3;
  ok(/transform: scale\(var\(--c4-esc/.test(INI) && esc3 >= 0.5 && esc3 < 1 && (ancho3 <= fin3 + 0.5 || esc3 === 0.5), '2 · trabajando en 320 px, las 4 chispas se achican juntas y caben antes de la pila (' + ancho3.toFixed(1) + ' ≤ ' + fin3.toFixed(1) + ', escala ' + esc3 + ')');
  caja({ getBoundingClientRect: () => ({ left: 64, top: 12, width: 262, height: 44 }) }, tb);
  caja({ offsetWidth: 180, getBoundingClientRect: () => ({ left: 64 + 41, top: 12, width: 180, height: 44 }) }, cj);
  pintar.barraPintar({ ok: true, encendido: false, agentes: AG(['libre', 'libre', 'libre', 'libre']) });
  ok(!html.classList.contains('c4-apila'), '2 · con lugar, en espera la hora no se mueve (sin c4-apila)');
  pintar.barraPintar(null);
  ok(clases() === '', '1 · sin datos del Hub (o no es el principal), nada en la barra');
}
process.exit(fallo);

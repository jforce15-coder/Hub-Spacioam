/* LAS MICROANIMACIONES (Juan, 28-dic-2026: «Tenemos que implementar estos en diferentes partes del app de Alma. Donde
   corresponda»; ds/movimiento.md, reglas 9 a 14): aplastar y estirar, el texto que se transforma, el cambio de ícono, el
   odómetro, la tarjeta que se traga su botón (en arco) y del anillo a la casilla. Una sola pieza por cada una, en
   ds/movimiento.js y ds/movimiento.css (SAMov); las páginas la usan, nadie hace la suya.
   Sin navegador (corre en cada PR):
   1. SAMov.letras (pura) dice qué letras se quedan, cuáles salen y cuáles entran; se corre con casos.
   2. Con «reducir movimiento», cada pieza hace el cambio sin viaje (se corren con una página de mentira): el texto y el
      número quedan puestos, el ícono cambiado, listo() llamado una vez y la casilla en su estado.
   3. Los números viven en ds/tokens/motion.css y el valor de respaldo escrito en ds/movimiento.css y ds/movimiento.js es el
      mismo (el inicio no carga esa hoja: si difieren, el inicio se mueve distinto que las demás páginas).
   4. Solo transform y opacity: los cuadros clave de las piezas no tocan otra propiedad, el interruptor ya no cambia su
      ancho, y nada de filter, will-change ni bucles propios en esas funciones. Todas se apagan con «reducir movimiento».
   5. Cada lugar usa la pieza (con su camino sin SAMov): el número del Centro de mando y la hora de Guatemala (odómetro), el
      detalle de la Tarjeta de la hora (se lo traga su pieza), el botón «En silencio / Con voz» de la llamada (ícono y
      texto), «Avísame 10 min antes» de Tu día y los pasos de la Prueba guiada (anillo a casilla), los interruptores de
      Ajustes y el pop de sa-nav (aplastar y estirar, con los mismos números).
   6. Los efectos de Alma (Juan, 1-ene-2027: A · Sutil; reglas 15 a 20; Decisión 272 (docs/decisiones/272-efectos-sutiles.md)): cada uno
      en su pantalla y con su verdad (la onda solo después del «sí» del Hub, los puntos solo con señal de verdad), un solo reloj
      que se apaga, y nada con «reducir movimiento». Con navegador: .github/efectos-alma-navegador.js
   Con navegador (a mano): node .github/microanimaciones-navegador.js [--capturas <carpeta>]
   node .github/microanimaciones.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const MJS = leer('ds/movimiento.js'), MCSS = leer('ds/movimiento.css'), TOK = leer('ds/tokens/motion.css');
const INI = leer('alma/inicio.html'), TAB = leer('js/alma-tablero.js'), NAV = leer('js/sa-nav.js'), TUD = leer('js/alma-tudia.js'), PRU = leer('js/sa-prueba.js');

/* ── Una página de mentira: lo justo para cargar ds/movimiento.js y correr sus piezas con «reducir movimiento» ── */
function Nodo(nombre) {
  const n = { nodeName: nombre, nodeType: nombre === '#text' ? 3 : 1, childNodes: [], parentNode: null, attrs: {}, style: { setProperty() {} }, data: '', isConnected: true,
    classList: { l: new Set(), add(c) { this.l.add(c); }, remove(c) { this.l.delete(c); }, contains(c) { return this.l.has(c); }, toggle(c, si) { if (si === undefined ? !this.l.has(c) : si) this.l.add(c); else this.l.delete(c); } },
    setAttribute(k, v) { n.attrs[k] = String(v); }, getAttribute(k) { return k in n.attrs ? n.attrs[k] : null; }, removeAttribute(k) { delete n.attrs[k]; },
    appendChild(h) { h.parentNode = n; n.childNodes.push(h); return h; }, removeChild(h) { n.childNodes = n.childNodes.filter((x) => x !== h); h.parentNode = null; return h; },
    replaceChild(nuevo, viejo) { const i = n.childNodes.indexOf(viejo); n.childNodes[i] = nuevo; nuevo.parentNode = n; viejo.parentNode = null; return viejo; },
    insertBefore(h, ref) { const i = n.childNodes.indexOf(ref); h.parentNode = n; n.childNodes.splice(i < 0 ? n.childNodes.length : i, 0, h); return h; },
    getClientRects() { return [{}]; }, getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 20, right: 100, bottom: 20 }; } };
  Object.defineProperty(n, 'textContent', { get() { return n.nodeType === 3 ? n.data : n.childNodes.map((x) => x.textContent).join(''); }, set(t) { n.childNodes.forEach((x) => { x.parentNode = null; }); n.childNodes = []; if (t !== '') { const x = Nodo('#text'); x.data = String(t); n.appendChild(x); } } });
  Object.defineProperty(n, 'firstChild', { get() { return n.childNodes[0] || null; } });
  Object.defineProperty(n, 'children', { get() { return n.childNodes.filter((x) => x.nodeType === 1); } });
  Object.defineProperty(n, 'firstElementChild', { get() { return n.children[0] || null; } });
  Object.defineProperty(n, 'className', { get() { return [...n.classList.l].join(' '); }, set(t) { n.classList.l = new Set(String(t).split(/\s+/).filter(Boolean)); } });
  /* lo único que SAMov.icono le pide a innerHTML: un elemento con ese contenido */
  Object.defineProperty(n, 'innerHTML', { set(h) { n.childNodes = []; const x = Nodo((/^<(\w+)/.exec(h) || [0, 'span'])[1]); x.html = h; n.appendChild(x); }, get() { return n.childNodes.map((x) => x.html || x.textContent).join(''); } });
  return n;
}
function cargar(quieto) {
  const d = { documentElement: Nodo('html'), body: Nodo('body'), createElement: (t) => Nodo(t), createTextNode: (t) => { const x = Nodo('#text'); x.data = t; return x; }, createRange: () => ({}) };
  const w = { matchMedia: () => ({ matches: quieto }), document: d };
  w.window = w; vm.runInNewContext(MJS, Object.assign(w, { getComputedStyle: () => ({ getPropertyValue: () => '', position: 'static' }), setTimeout, clearTimeout }));
  return { M: w.SAMov, d };
}
let M = null, D = null; try { const c = cargar(true); M = c.M; D = c.d; } catch (e) { console.log('::error::ds/movimiento.js no carga: ' + e.message); }
const PIEZAS = ['letras', 'texto', 'icono', 'odometro', 'traga', 'casilla', 'nace', 'luz', 'puntos', 'cadena', 'lugar', 'onda'];
ok(!!M && PIEZAS.every((p) => typeof M[p] === 'function'), '0 · ds/movimiento.js define SAMov.' + PIEZAS.join(', SAMov.') + ' (si falta una, agrégala ahí, no en la página)');
if (!M) process.exit(1);

/* 1 · qué letras se quedan */
const junta = (a, b) => { const P = M.letras(a, b); return { queda: P.quedan.map((q) => a[q[0]]).join(''), igual: P.quedan.every((q) => a[q[0]] === b[q[1]]), sale: P.salen.map((i) => a[i]).join(''), entra: P.entran.map((j) => b[j]).join(''),
  orden: P.quedan.every((q, k) => !k || (q[0] > P.quedan[k - 1][0] && q[1] > P.quedan[k - 1][1])), todas: P.quedan.length + P.salen.length === a.length && P.quedan.length + P.entran.length === b.length }; };
const c1 = junta('Copiar', 'Copiado');
ok(c1.queda === 'Copia' && c1.sale === 'r' && c1.entra === 'do' && c1.igual && c1.orden && c1.todas, '1 · «Copiar» → «Copiado»: se queda «Copia», sale la «r» y entran «d» y «o»');
const c2 = junta('En silencio', 'Con voz');
ok(c2.queda.length === 3 && c2.igual && c2.orden && c2.todas, '1 · «En silencio» → «Con voz»: se quedan 3 letras («' + c2.queda + '»), en su orden, y ninguna se pierde ni se repite');
const c3 = junta('Listo', 'Listo'), c4 = junta('', 'Hola'), c5 = junta('Hola', ''), c6 = junta('abc', 'xyz');
ok(c3.queda === 'Listo' && !c3.sale && !c3.entra, '1 · el mismo texto: todas se quedan');
ok(c4.entra === 'Hola' && !c4.queda && c5.sale === 'Hola' && !c5.queda && !c6.queda && c6.sale === 'abc' && c6.entra === 'xyz', '1 · de vacío, a vacío y sin letras en común: nada se queda');

/* 2 · con «reducir movimiento», el cambio sin viaje */
const el = (t) => { const e = D.createElement('span'); e.textContent = t; return e; };
const e1 = el('Copiar'); M.texto(e1, 'Copiado');
ok(e1.textContent === 'Copiado' && e1.childNodes.length === 1 && e1.firstChild.nodeType === 3, '2 · reducir movimiento: SAMov.texto pone el texto solo, sin letras sueltas');
const e2 = el('9'); M.odometro(e2, '10');
ok(e2.textContent === '10' && e2.children.length === 0, '2 · reducir movimiento: SAMov.odometro pone el número sin columnas');
const boton = D.createElement('button'), viejo = D.createElement('svg'); boton.appendChild(viejo);
const nuevo = M.icono(viejo, '<svg class="n"></svg>');
ok(!!nuevo && boton.childNodes.length === 1 && boton.firstChild === nuevo && !viejo.parentNode, '2 · reducir movimiento: SAMov.icono cambia el ícono en el acto y no deja el de antes');
let listos = 0; const tg = M.traga(D.createElement('div'), D.createElement('button'), () => { listos++; }); tg.fin(); tg.fin();
ok(listos === 1, '2 · reducir movimiento: SAMov.traga llama a listo() en el acto y una sola vez (aunque se pida terminar otra vez)');
let sinBoton = 0; M.traga(D.createElement('div'), null, () => { sinBoton++; });
ok(sinBoton === 1, '2 · sin botón a dónde volver, SAMov.traga igual llama a listo() (la tarjeta nunca se queda abierta)');
const hj = D.createElement('div'); hj.textContent = 'menú'; const nc = M.nace(hj, D.createElement('button')); nc.fin(); nc.fin(); let vuelto = 0; M.nace(hj, D.createElement('button'), { vuelve: true, listo: () => { vuelto++; } }).fin();
ok(vuelto === 1 && hj.textContent === 'menú' && !D.body.childNodes.length, '2 · reducir movimiento: SAMov.nace deja el menú puesto, sin íconos sueltos y al volver avisa una sola vez');
const cas = D.createElement('span'); M.casilla(cas, 'carga');
const partes = cas.children.map((x) => x.className).join(' | ');
ok(cas.classList.contains('sa-casilla') && cas.getAttribute('data-estado') === 'carga' && cas.getAttribute('aria-hidden') === 'true' && cas.children.length === 5 && cas.children.every((x) => x.nodeName === 'sa-i'), '2 · SAMov.casilla arma el anillo, el tramo, la casilla y los dos trazos (' + partes + '), fuera del lector de pantalla');
M.casilla(cas, 'hecho'); const h1 = cas.getAttribute('data-estado') + cas.children.length; M.casilla(cas, 'cualquiera');
ok(h1 === 'hecho5' && cas.getAttribute('data-estado') === 'espera', '2 · SAMov.casilla cambia de estado sin armarla otra vez; un estado que no existe vuelve a «espera»');
M.casilla(cas, 'hecho', { ya: true }); ok(cas.classList.contains('sa-cas-ya'), '2 · { ya: true } la pinta hecha sin el dibujo (lo que ya estaba hecho al abrir)');

/* 3 · los números: el token y su valor de respaldo, iguales */
const TOKENS = ['--micro-d', '--micro-escalon', '--odometro-d', '--odometro-viaje', '--aplasta-x', '--aplasta-y', '--traga-d', '--traga-arco', '--nace-d', '--casilla-d', '--casilla-gira', '--luz-d', '--luz-cola', '--puntos-lado', '--cadena-px', '--onda-d', '--onda-px', '--onda-cresta'];
const num = (t) => String(t).trim().replace(/^0\./, '.').replace(/ms$/, '');
const TOKS = TOK.replace(/\/\*[\s\S]*?\*\//g, '');   // sin los comentarios: ahí se nombran los tokens, no se definen
for (const t of TOKENS) {
  const def = (new RegExp(t + '\\s*:\\s*([^;]+);').exec(TOKS) || [])[1];
  const usos = [...MCSS.matchAll(new RegExp('var\\(' + t + ',\\s*([^)]+)\\)', 'g'))].map((m) => m[1]).concat([...MJS.matchAll(new RegExp('token\\("' + t + '",\\s*([^)]+)\\)', 'g'))].map((m) => m[1]),
    [...INI.matchAll(new RegExp('var\\(' + t + ',\\s*([^)]+)\\)', 'g'))].map((m) => m[1]));
  const mal = usos.filter((u) => num(u) !== num(def || ''));
  ok(!!def && usos.length > 0 && !mal.length, '3 · ' + t + ': ' + (def ? def.trim() : 'falta en ds/tokens/motion.css') + (usos.length ? ', y su respaldo es el mismo en ' + usos.length + ' lugares' : ' · nadie lo usa') + (mal.length ? ' · distinto: ' + mal.join(', ') : ''));
}

/* 4 · solo transform y opacity, y quietas con «reducir movimiento» */
const MICRO = MCSS.slice(MCSS.indexOf('/* ── Microanimaciones'));
const cuadros = [...MCSS.matchAll(/@keyframes (sa-(?:odo|cas|pop)[\w-]*) \{((?:[^{}]|\{[^{}]*\})*)\}/g)];
const otras = [];
cuadros.forEach((k) => { [...k[2].matchAll(/([a-z-]+)\s*:/g)].forEach((p) => { if (p[1] !== 'transform' && p[1] !== 'opacity') otras.push(k[1] + ': ' + p[1]); }); });
ok(cuadros.length >= 8 && !otras.length, '4 · los ' + cuadros.length + ' @keyframes de las microanimaciones solo cambian transform y opacity' + (otras.length ? ' · sobran: ' + otras.join(', ') : ''));
const reglaInt = (css, sel) => [...css.matchAll(new RegExp(sel.replace(/[.:+]/g, '\\$&') + '[^{]*\\{[^}]*\\}', 'g'))].map((m) => m[0]).join('\n');
const intDS = reglaInt(MCSS, '.sa-interruptor'), intIni = reglaInt(INI, '  .interruptor');
ok(!/transition:[^;]*\bwidth\b/.test(intDS) && !/:active[^{]*\{[^}]*\bwidth\s*:/.test(intDS) && /scale\(var\(--aplasta-x/.test(intDS), '4 · .sa-interruptor se estira y se aplasta con transform (scale con --aplasta-x y --aplasta-y), ya no con su ancho');
ok(!/transition:[^;]*\bwidth\b/.test(intIni) && !/:active[^{]*\{[^}]*\bwidth\s*:/.test(intIni) && /scale\(var\(--aplasta-x, 1\.18\), var\(--aplasta-y, \.9\)\)/.test(intIni), '4 · los interruptores de Ajustes (alma/inicio.html) hacen lo mismo, con los mismos números');
const FUN = MJS.slice(MJS.indexOf('/* ── Microanimaciones'));
ok(FUN.length > 2000 && !/requestAnimationFrame|setInterval|will-change|willChange|\bfilter\b|backdrop/.test(FUN), '4 · las funciones no llevan bucle propio, filter, backdrop-filter ni will-change (corren con Web Animations o una clase)');
const clavesJs = [...FUN.matchAll(/\{\s*((?:offset|opacity|transform)\b[^{}]*)\}/g)].length, ajenas = [...FUN.matchAll(/\.animate\(\[?\{[^\]]*?\b(width|height|left|top|clipPath|backgroundColor)\s*:/g)].map((m) => m[1]);
ok(clavesJs >= 6 && !ajenas.length, '4 · sus cuadros clave en JS solo llevan transform y opacity' + (ajenas.length ? ' · sobran: ' + ajenas.join(', ') : ''));
const rm = [...MCSS.matchAll(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\n\}/g)].map((m) => m[0]).join('\n');
ok(/sa-c > sa-n/.test(rm) && /\.sa-casilla > sa-i/.test(rm) && /\.sa-interruptor input:active \+ span::after \{ transform: none; \}/.test(rm) && /\.sa-pop/.test(rm), '4 · con «reducir movimiento»: el odómetro no rueda, la casilla no se dibuja, el interruptor no se deforma y el pop no salta');
ok(/@media \(prefers-reduced-motion: reduce\) \{ \.interruptor span::after \{ transition: none; \} \.interruptor input:active \+ span::after \{ transform: none; \}/.test(INI), '4 · con «reducir movimiento», los interruptores de Ajustes tampoco se deforman');
ok((FUN.match(/quieto\(\)/g) || []).length >= 4, '4 · texto, icono, odometro y traga preguntan por «reducir movimiento» antes de moverse');
ok(/sa-tx \{/.test(MICRO) && /createElement\("sa-tx"\)/.test(FUN) && /createElement\("sa-odo"\)/.test(FUN) && !/createElement\("(span|i)"\)/.test(FUN.slice(FUN.indexOf('texto: function'), FUN.indexOf('icono: function'))),
  '4 · las letras y los dígitos van en etiquetas propias (<sa-tx>, <sa-l>, <sa-odo>…): una regla de la página sobre span o i no les cae');

/* 5 · cada lugar usa la pieza */
ok(/function pintar\(\) \{ var n = cuenta\('\[data-a="pend"\]'\); if \(window\.SAMov && SAMov\.odometro\) SAMov\.odometro\(\$\("tb-n"\), n\); else \$\("tb-n"\)\.textContent = n; \}/.test(INI) && /\.tb-barra \.tb-n \{[^}]*overflow: hidden;/.test(INI),
  '5 · el número del Centro de mando (#tb-n) rueda con SAMov.odometro dentro de su insignia (overflow: hidden), y sin SAMov se pone directo');
ok(/@starting-style \{ \.tb-barra \.tb-n \{ transform: scale\(\.3\); opacity: 0; \} \}/.test(INI) && /\.tb-barra \.tb-n \{ transition: transform var\(--resorte-d\) var\(--resorte\)/.test(INI) && /@media \(prefers-reduced-motion: reduce\) \{ \.tb-barra \.tb-n \{ transition: none; \} \}/.test(INI),
  '5 · de nada a un número (el odómetro no rueda: no hay número de antes), la insignia del Centro de mando nace con el resorte de ds/movimiento.css y, con «reducir movimiento», en su lugar');
ok(/if \(anima && w\.SAMov && SAMov\.odometro\) SAMov\.odometro\(q\("\.th-gt"\), H\.texto\(ahora, ZG\)\); else pon\(q\("\.th-gt"\), H\.texto\(ahora, ZG\)\);/.test(TAB), '5 · la hora de Guatemala de la Tarjeta de la hora rueda con SAMov.odometro solo con la tarjeta a la vista');
ok(/M\.traga\(det, pz0\.getClientRects\(\)\.length \? pz0 : ar\.querySelector\("\.th"\), esconde, \{ desde: r0 \}\)/.test(TAB) && /if \(!pz0 \|\| !M \|\| !M\.traga\) \{ esconde\(\); return; \}/.test(TAB) && /if \(TH\.traga\) TH\.traga\.fin\(\);/.test(TAB),
  '5 · al cerrar, al detalle de la hora se lo traga la pieza que lo abrió (SAMov.traga, desde donde se veía); sin SAMov se esconde en el acto y, si se vuelve a abrir, termina ya');
ok(/M\.icono\(ic0, svg\(mu \? P_VOZ_NO : P_VOZ_SI, 21\)\); M\.texto\(tx0, mu \? "Con voz" : "En silencio"\);/.test(NAV) && /else b\.innerHTML = svg\(mu \? P_VOZ_NO : P_VOZ_SI, 21\) \+ "<span>"/.test(NAV),
  '5 · el botón «En silencio / Con voz» de la llamada cambia con SAMov.icono y SAMov.texto; la primera vez o sin SAMov, directo');
const popDS = (/@keyframes sa-pop \{([^\n]*)\}\n/.exec(MCSS) || ['', ''])[1].replace(/\s+/g, ''), popNav = (/@keyframes sanPop\{([^"]*)\}",/.exec(NAV) || ['', ''])[1].replace(/\s+/g, '');
ok(!!popNav && popDS.replace('0%{transform:scale(1);}', '').replace(/;\}/g, '}') === popNav, '5 · el pop de sa-nav (sanPop) se aplasta y se estira con los mismos cuadros que sa-pop de ds/movimiento.css');
ok(/M\.casilla\(el\("span"\), "carga"\)/.test(TUD) && /M\.casilla\(cas, "hecho"\); M\.texto\(tx, "Te aviso a las " \+ x\.cuando\)/.test(TUD) && /else b\.textContent = "Guardando…";/.test(TUD),
  '5 · «Avísame 10 min antes» (Tu día): anillo mientras guarda y casilla con palomita solo cuando el Hub dijo que sí; sin SAMov, el texto solo');
ok(/if \(es === "funciono"\) pasoCirculo\(k, "carga"\);/.test(PRU) && /if \(r\.respuesta === "funciono"\) pasoCirculo\(k, "hecho"\);/.test(PRU) && /if \(S\.resp\[k\] !== "funciono"\) pasoCirculo\(k, ""\);/.test(PRU) && /setAttribute\("aria-label", estado === "hecho" \? "Funcionó" : "Guardando"\)/.test(PRU),
  '5 · los pasos de la Prueba guiada: anillo mientras se guarda, casilla al guardarse, su número de vuelta si falla, y lo dice a quien escucha la pantalla');
ok(/SAMov\.texto\(b, t\)/.test(INI) && /SAMov\.texto\(x, "Copiado"\)/.test(INI), '5 · «Copiar» → «Copiado» (Ajustes y el panel de Claudio) cambia con SAMov.texto');

/* 6 · los efectos de Alma (reglas 15 a 20) */
const CHAT = leer('js/sa-chat.js'), COMP = leer('js/sa-compositor.js'), FOR = leer('js/alma-cocina-formas.js'), LIB = leer('js/alma-cocina-libro.js'), COC = leer('alma/cocina.html');
const EF = MJS.slice(MJS.indexOf('/* ── Efectos de Alma'), MJS.indexOf('/* 7 · Motion Insignia en acordeón')), RELOJ = MJS.slice(MJS.indexOf('/* ── El reloj de los efectos'), MJS.indexOf('w.SAMov = {'));
ok(/HALO\.length/.test(RELOJ) && JSON.parse(leer('ds/tokens/roca.json')) && (RELOJ.match(/requestAnimationFrame\(tic\)/g) || []).length === 1 && /if \(vivos\.length\) anda\(\); else ult = 0;/.test(RELOJ) && !/requestAnimationFrame\((?!function \(\) \{ el\.classList\.add\("on"\); \}\))/.test(EF) && !/setInterval|will-change|willChange|\bfilter\s*:|backdrop/.test(EF),
  '6 · los efectos comparten un solo reloj, que se apaga cuando nada se mueve; sin filter, backdrop-filter ni will-change');
const caja = D.createElement('div'); M.luz(caja, true); M.luz(caja, true);
ok(caja.children.length === 1 && caja.firstChild.classList.contains('quieta') && !caja.firstChild.children.length, '6 · reducir movimiento: SAMov.luz solo tiñe la orilla (sin luz que corra) y pedirla dos veces no la repite');
M.luz(caja, false); ok(!caja._saLuz && !caja.firstChild.classList.contains('on'), '6 · SAMov.luz(caja, false) la apaga');
const pv = D.createElement('div'); pv.textContent = '...'; ok(M.puntos(pv, 'escribe') === false && pv.textContent === '...', '6 · SAMov.puntos dice false si no puede dibujar y deja los tres puntos');
ok(M.lugar(D.createElement('button'), null) === undefined && M.onda(D.createElement('div'), D.createElement('button')) === undefined, '6 · reducir movimiento: SAMov.lugar y SAMov.onda no hacen nada');
ok(/<div class="sa-chat-puntos"><i><\/i><i><\/i><i><\/i><\/div>/.test(CHAT) && /q && M\.puntos\(q, que\)/.test(CHAT) && /a\.estado === "leyendo" \? "trabaja" : ""/.test(NAV) && /M\.puntos\(v, "escucha"\)/.test(COMP),
  '6 · los puntos vivos: «escribe» en la burbuja (sin SAMov, los tres puntos), «trabaja» solo mientras lee tu archivo y «escucha» solo mientras pasa tu Nota de voz a texto');
ok(/querySelectorAll\("\.cv-pil,\.san-pil"\), function \(x\) \{ SAMov\.luz\(x, !!on && x\.getClientRects\(\)\.length > 0\); \}/.test(NAV), '6 · la luz va en el cuadro de escribir que se ve, mientras Alma prepara su respuesta');
const mandaSi = NAV.slice(NAV.indexOf('var manda = function (b, t) {'), NAV.indexOf('if (!opsEl) { [["Sí", "si"]'));
ok(mandaSi.indexOf('if (!r || !r.ok)') > 0 && mandaSi.indexOf('if (!r || !r.ok)') < mandaSi.indexOf('SAMov.onda(c, b)') && /t === "Sí" && w\.SAMov && SAMov\.onda/.test(mandaSi) && (NAV.match(/SAMov\.onda\(/g) || []).length === 1, '6 · la onda del Sí sale solo cuando el Hub ya lo recibió, nunca antes');
ok(/button\.sa-env\[aria-disabled=true\]::after,button\.sa-env:disabled::after\{opacity:0\}/.test(NAV) && /button\.sa-env,button\.sa-env::after\{transition:none\}/.test(NAV), '6 · el filo de Enviar se ve solo con algo escrito y con «reducir movimiento» no gira');
ok(/SAMov\.cadena\(todasEl, '\.lb-fila > \.filaH'\)/.test(LIB) && /scrollSnapType \|\| "none"\) !== "none"\) return;/.test(EF) && !/\.lb-fila[^{]*\{[^}]*scroll-snap/.test(COC), '6 · llega después: las filas de «Todas las recetas»; nunca una con scroll-snap');
ok(/M\.lugar\(m\.querySelector\('\[aria-pressed="true"\]'\)/.test(FOR) && /op\.forma\(v\); abrirFoto\(el, antes\);/.test(FOR) && /\.rc \.fm-t\[aria-pressed="true"\] \{ flex-basis: \d+px;/.test(COC), '6 · la foto que se abre: la tarjeta de la forma elegida');

console.log(fallo ? '\nLas microanimaciones fallan: revisa las líneas ::error.' : '\nOK: las microanimaciones usan sus piezas únicas, con sus tokens, solo transform y opacity, y quietas con «reducir movimiento».');
process.exit(fallo);

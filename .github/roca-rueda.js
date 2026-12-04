/* La rueda de la roca (Hub #1209 T6, docs/specs/roca-lenguaje-corporal.md §1): fuera de una llamada, mantener presionada la
   roca abre la rueda para elegir Alma, Claudio, Maricarmen, Creator o Mover deslizando el dedo y soltando. En el centro,
   rueda completa; en el borde, un abanico hacia adentro. Revisa, sin navegador:
   1. rocaRuedaOpciones: solo lo que el lugar y la persona pueden abrir (Claudio y Creator, el principal; Maricarmen, el
      principal y solo en la app), en orden; rocaMantener: en la llamada no hay rueda; con una sola opción, mover como antes.
   2. rocaRuedaGeometria: en iPhone, iPhone SE, iPhone girado e iPad, en las 9 posiciones y con 2 a 5 opciones: cada opción
      entera dentro del área segura, a 52 px o más de las demás, sin tapar la roca; en el borde, el abanico va hacia adentro;
      en el centro, alrededor de la roca.
   3. rocaRuedaElige: el dedo en el centro (zona muerta) o fuera no elige nada; hacia una opción, esa.
   4. El cableado: mantener el botón o la piedra quieta abre la rueda (en la llamada, minimizar y mover siguen igual), el dedo
      resalta y soltar abre, soltar sin moverse la deja abierta, tocar fuera o Escape la cierra, Mover entra al arrastre de
      hoy, reducir movimiento sin animación, cada opción un botón con aria-label, sin sonido, y la elección va a la app por el
      puente de siempre (la página: «alma»; el navegador: «almaRoca», que deja tocar toda la pantalla con la rueda abierta).
   node .github/roca-rueda.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=js/sa-nav.js::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const NAV = leer('js/sa-nav.js');
function fuente(nombre) {
  const i = NAV.indexOf('function ' + nombre + '(');
  if (i < 0 || NAV.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;   // una sola
  let j = NAV.indexOf('{', i), n = 0, k = j;
  for (; k < NAV.length; k++) { if (NAV[k] === '{') n++; else if (NAV[k] === '}' && --n === 0) break; }
  return NAV.slice(i, k + 1);
}
function fn(nombre, deps) {
  const fs0 = [nombre].concat(deps || []).map(fuente);
  if (fs0.some((x) => !x)) return null;
  return new Function(fs0.join('\n') + '; return ' + nombre + ';')();
}
const T = JSON.parse(leer('ds/tokens/roca.json')), RU = T.rueda || {};
const TODAS = ['alma', 'claudio', 'maricarmen', 'creator', 'mover'];

/* 0 · los números en los tokens */
ok(JSON.stringify(RU.orden) === JSON.stringify(TODAS), '0 · roca.json → rueda.orden: Alma, Claudio, Maricarmen, Creator, Mover');
ok(RU.separa >= 52 && RU.radio >= 96 && RU.muerta >= 24 && RU.velo > 0 && RU.velo < 0.7 && RU.ms > 0 && RU.ms <= 400, '0 · roca.json → rueda: separación ≥ 52 px, radio, zona muerta, velo y duración');
ok(TODAS.every((k) => RU.opciones && RU.opciones[k] && RU.opciones[k].nombre && RU.opciones[k].aria && /^#[0-9A-F]{6}$/i.test(RU.opciones[k].color)), '0 · cada opción tiene nombre, color y lo que dice el lector de pantalla');
ok(/\"rueda\":\{/.test(NAV) && /var RUT = ROCA\.rueda/.test(NAV), '0 · sa-nav lee la rueda de los tokens (ROCA.rueda)');

/* 1 · las opciones */
const opciones = fn('rocaRuedaOpciones'), mantener = fn('rocaMantener');
ok(typeof opciones === 'function' && typeof mantener === 'function', '1 · sa-nav.js tiene una sola rocaRuedaOpciones y una sola rocaMantener');
if (opciones && mantener) {
  const casos = [
    [{ alma: true, app: true }, { principal: true }, TODAS, 'el principal en la app: las cinco'],
    [{ alma: true, app: false }, { principal: true }, ['alma', 'claudio', 'creator', 'mover'], 'el principal en la web: sin Maricarmen (es la voz local de la app)'],
    [{ alma: true, app: true }, { principal: false }, ['alma', 'mover'], 'otra persona en la app: Alma y Mover'],
    [{ alma: true, app: false }, { principal: false }, ['alma', 'mover'], 'otra persona en la web: Alma y Mover'],
    [{ alma: false, app: false }, { principal: false }, ['mover'], 'sin Alma en la página ni permiso: solo Mover'],
    [{ alma: true, app: true, mover: false }, { principal: true }, ['alma', 'claudio', 'maricarmen', 'creator'], 'la piedra que no se puede mover: sin Mover'],
    [{ alma: true, app: true }, { principal: true, sin: ['creator'] }, ['alma', 'claudio', 'maricarmen', 'mover'], 'la página quita Creator (rueda: { sin })']
  ];
  casos.forEach(([l, p, q, txt]) => { const r = opciones(l, p, RU); ok(JSON.stringify(r) === JSON.stringify(q), '1 · ' + txt + ' → ' + r.join(', ')); });
  ok(JSON.stringify(opciones({ alma: true, app: true }, { principal: true })) === JSON.stringify(TODAS), '1 · sin tokens, el mismo orden');
  ok(mantener(true, TODAS) === 'llamada' && mantener(true, ['alma', 'mover']) === 'llamada', '1 · en una llamada no hay rueda (mantener minimiza o mueve como hoy)');
  ok(mantener(false, ['alma', 'mover']) === 'rueda' && mantener(false, TODAS) === 'rueda', '1 · fuera de la llamada, con Alma + Mover o más: la rueda');
  ok(mantener(false, ['mover']) === 'mover' && mantener(false, []) === 'mover', '1 · con una sola opción (Mover), se mueve como antes, sin rueda');
}

/* 2 · la geometría */
const geo = fn('rocaRuedaGeometria'), lugar = fn('rocaLugar');
ok(typeof geo === 'function' && typeof lugar === 'function', '2 · sa-nav.js tiene una sola rocaRuedaGeometria');
const NUEVE = ['tl', 'tc', 'tr', 'ml', 'mr', 'bl', 'bc', 'br', 'cc'];
const inward = (a) => { let x = a[1] === 'l' ? 1 : a[1] === 'r' ? -1 : 0, y = a[0] === 't' ? 1 : a[0] === 'b' ? -1 : 0; const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
if (geo && lugar) {
  const PANTALLAS = [[390, 844, { l: 0, t: 47, r: 390, b: 810 }, 'iPhone 390×844'], [375, 667, { l: 0, t: 20, r: 375, b: 667 }, 'iPhone SE 375×667'],
    [844, 390, { l: 47, t: 0, r: 797, b: 369 }, 'iPhone girado'], [1024, 1366, { l: 0, t: 24, r: 1024, b: 1346 }, 'iPad 1024×1366']];
  const SUB = [TODAS, ['alma', 'claudio', 'creator', 'mover'], ['alma', 'claudio', 'mover'], ['alma', 'mover']];
  PANTALLAS.forEach(([W, H, A, nom]) => {
    const K = Math.min(1, (Math.min(W, H) - 20) / (2 * 202)), m = 60 * K;
    let fuera = [], juntas = [], tapa = [], afuera = [], alrededor = [];
    NUEVE.forEach((a) => SUB.forEach((ops) => [37 * K, a === 'cc' ? Math.min(W * T.tamanos.inicio.ancho, H * T.tamanos.inicio.alto, T.tamanos.inicio.max) / 2 : 37 * K].forEach((rr) => {   // la piedra del inicio: su tamaño en esa pantalla (stoneTarget)
      const c = lugar(a, A, m), g = geo(a, ops, W, H, A, { x: c.x, y: c.y, roca: rr }, RU);
      if (g.puntos.length !== ops.length || g.ancla !== a) { fuera.push(a + ' (no salen todas)'); return; }
      g.puntos.forEach((p, i) => {
        if (p.k !== ops[i]) fuera.push(a + ' orden');
        /* el círculo (24 px de radio) entero y su nombre abajo (~18 px) dentro del área segura */
        if (p.x - 24 < A.l || p.x + 24 > A.r || p.y - 24 < A.t || p.y + 24 + 18 > A.b) fuera.push(a + '/' + p.k + ' (' + Math.round(p.x) + ',' + Math.round(p.y) + ')');
        if (Math.hypot(p.x - c.x, p.y - c.y) < rr + 20) tapa.push(a + '/' + p.k);
        g.puntos.forEach((q, j) => { if (j > i && Math.hypot(p.x - q.x, p.y - q.y) < 52) juntas.push(a + ' ' + p.k + '-' + q.k + ' ' + Math.round(Math.hypot(p.x - q.x, p.y - q.y)) + ' px'); });
        if (a !== 'cc') { const v = inward(a); if ((p.x - c.x) * v[0] + (p.y - c.y) * v[1] <= 0) afuera.push(a + '/' + p.k); }
      });
      if (a === 'cc' && ops.length >= 3) {   // rueda completa: las opciones rodean la roca (su promedio cae cerca del centro)
        const mx = g.puntos.reduce((s, p) => s + p.x - c.x, 0) / ops.length, my = g.puntos.reduce((s, p) => s + p.y - c.y, 0) / ops.length;
        if (Math.hypot(mx, my) > g.r * 0.35) alrededor.push(ops.length + ' opciones');
      }
    })));
    ok(!fuera.length, '2 · ' + nom + ': en las 9 posiciones, cada opción entera dentro del área segura' + (fuera.length ? ': ' + fuera.slice(0, 6).join(' · ') : ''));
    ok(!juntas.length, '2 · ' + nom + ': dos opciones nunca a menos de 52 px' + (juntas.length ? ': ' + juntas.slice(0, 6).join(' · ') : ''));
    ok(!tapa.length, '2 · ' + nom + ': ninguna opción tapa la roca (ni la piedra grande del inicio)' + (tapa.length ? ': ' + tapa.slice(0, 6).join(' · ') : ''));
    ok(!afuera.length, '2 · ' + nom + ': en cada borde, el abanico se abre hacia adentro de la pantalla' + (afuera.length ? ': ' + afuera.slice(0, 6).join(' · ') : ''));
    ok(!alrededor.length, '2 · ' + nom + ': en el centro, la rueda completa alrededor de la roca' + (alrededor.length ? ': ' + alrededor.join(' · ') : ''));
  });
  /* en una esquina, un cuarto de círculo en diagonal; en el medio de un borde, medio círculo */
  const A = { l: 0, t: 47, r: 390, b: 810 }, c = lugar('tl', A, 55), g = geo('tl', TODAS, 390, 844, A, { x: c.x, y: c.y, roca: 37 }, RU);
  const ang = g.puntos.map((p) => Math.atan2(p.y - c.y, p.x - c.x) * 180 / Math.PI);
  ok(Math.min(...ang) >= -5 && Math.max(...ang) <= 95 && Math.max(...ang) - Math.min(...ang) >= 70, '2 · arriba a la izquierda: un cuarto de círculo en diagonal (de ' + Math.round(Math.min(...ang)) + '° a ' + Math.round(Math.max(...ang)) + '°)');
  const cb = lugar('bc', A, 55), gb = geo('bc', TODAS, 390, 844, A, { x: cb.x, y: cb.y, roca: 37 }, RU);
  ok(gb.puntos.every((p) => p.y < cb.y) && Math.max(...gb.puntos.map((p) => p.x)) - Math.min(...gb.puntos.map((p) => p.x)) > 150, '2 · abajo al centro: medio círculo hacia arriba');
  ok(geo('zz', ['alma', 'mover'], 390, 844, A, {}, RU).ancla === 'cc', '2 · una posición que no es del borde vale el centro (rueda completa)');
}

/* 3 · elegir con el dedo */
const elige = fn('rocaRuedaElige');
ok(typeof elige === 'function', '3 · sa-nav.js tiene una sola rocaRuedaElige');
if (elige && geo && lugar) {
  const A = { l: 0, t: 47, r: 390, b: 810 };
  ['cc', 'bc', 'tl', 'mr'].forEach((a) => {
    const c = lugar(a, A, 55), g = geo(a, TODAS, 390, 844, A, { x: c.x, y: c.y, roca: 37 }, RU);
    ok(elige(g, c.x, c.y, RU) === null && elige(g, c.x + 12, c.y - 10, RU) === null, '3 · ' + a + ': en el centro de la roca (zona muerta) no elige nada');
    ok(g.puntos.every((p) => elige(g, p.x, p.y, RU) === p.k), '3 · ' + a + ': el dedo sobre cada opción la elige');
    ok(g.puntos.every((p) => elige(g, c.x + (p.x - c.x) * 0.6, c.y + (p.y - c.y) * 0.6, RU) === p.k), '3 · ' + a + ': deslizar hacia una opción (a medio camino) ya la resalta');
    ok(elige(g, c.x + 2000, c.y + 2000, RU) === null, '3 · ' + a + ': soltar muy afuera no elige nada');
    if (a !== 'cc') { const v = inward(a); ok(elige(g, c.x - v[0] * 70, c.y - v[1] * 70, RU) === null, '3 · ' + a + ': hacia el borde (donde no hay opciones) no elige nada'); }
  });
  ok(elige(null, 0, 0, RU) === null && elige({ c: { x: 0, y: 0 }, r: 100, puntos: [] }, 50, 0, RU) === null, '3 · sin rueda no elige nada');
}

/* 4 · el cableado */
const cuerpo = (n) => fuente(n) || '';
const abre = cuerpo('ruedaAbre');
ok(/rocaMantener\(AL\.on \|\| AL\.min, ops\) !== "rueda"\) return false;/.test(abre), '4 · ruedaAbre: en una llamada (al centro o minimizada) no hay rueda');
ok(/rocaRuedaGeometria\(an, ops, VW\(\), VH\(\), areaSegura\(\)/.test(abre) && /ruedaOpciones\(de\)/.test(abre), '4 · ruedaAbre: las opciones de este lugar y la geometría dentro del área segura');
ok(/rocaRuedaOpciones\(\{ alma: almaOk\(\) \|\| pu, app: pu, mover: de === "piedra" \? escSuelta\(\) : true \}, \{ principal: ruedaPrincipal\(\)/.test(cuerpo('ruedaOpciones')), '4 · las opciones salen de rocaRuedaOpciones con el puente de la app y si eres el principal');
ok(/a\[k\] === "admin_principal"/.test(cuerpo('ruedaPrincipal')), '4 · el principal se lee de la sesión (admin_principal)');
ok(/if \(ruedaAbre\("boton", downAt\)\) return;\s*startDrag\(\);/.test(cuerpo('mantener')), '4 · mantener el botón: la rueda; si no sale (llamada o solo Mover), mover como siempre');
ok(/lpT = setTimeout\(mantener, LONG_MS\)/.test(NAV) && !/setTimeout\(startDrag, LONG_MS\)/.test(NAV), '4 · el botón espera LONG_MS y llama a mantener (no directo a mover)');
ok(/AL\.esc && !AL\.on && !AL\.chat && ruedaAbre\("piedra"/.test(cuerpo('piedraMantener')) && /startStoneDrag\(\)/.test(cuerpo('piedraMantener')), '4 · la piedra quieta del inicio abre la rueda; en la llamada, mantener minimiza como siempre');
ok(/sLp = setTimeout\(piedraMantener, LONG_MS\)/.test(NAV) && !/setTimeout\(startStoneDrag, LONG_MS\)/.test(NAV), '4 · la piedra espera LONG_MS y llama a piedraMantener');
ok((NAV.match(/if \(RD\.on && RD\.dedo\) \{ ruedaMueve\(e\.clientX, e\.clientY\); return; \}/g) || []).length === 2, '4 · con el dedo abajo, moverlo resalta la opción (botón y piedra)');
ok(/if \(RD\.on && RD\.dedo\) \{ ruedaSuelta\(cancel\); return; \}/.test(NAV) && /if \(RD\.on && RD\.dedo\) \{ ruedaSuelta\(!!e && e\.type === "pointercancel"\); return; \}/.test(NAV), '4 · soltar el dedo abre lo resaltado (botón y piedra)');
const suelta = cuerpo('ruedaSuelta');
ok(/if \(RD\.lejos < 12\) \{ ruedaFoco\(\); return; \}/.test(suelta) && /var k = RD\.sel; ruedaCierra\(\); if \(k\) ruedaHaz\(k\);/.test(suelta), '4 · soltar sin moverse la deja abierta (para tocar); en el centro o fuera, cierra sin hacer nada');
ok((NAV.match(/if \(RD\.on\) \{ ruedaCierra\(\); return; \}/g) || []).length === 2 && /velo\.addEventListener\("click", function \(\) \{ ruedaCierra\(\); \}\)/.test(abre), '4 · tocar fuera o la roca con la rueda abierta la cierra');
ok(/function onKey\(e\) \{ if \(e\.key !== "Escape" \|\| !root\) return; if \(RD\.on\) \{ ruedaCierra\(true\); return; \}/.test(NAV) && /e\.key === "Escape"\) \{ e\.preventDefault\(\); e\.stopPropagation\(\); ruedaCierra\(true\)/.test(cuerpo('ruedaTecla')), '4 · Escape la cierra (y el foco vuelve a la roca)');
ok(/e\.key === "ContextMenu" \|\| \(e\.shiftKey && e\.key === "F10"\)\) \{ e\.preventDefault\(\); ruedaAbre\("boton"\)/.test(NAV) && /f\.addEventListener\("contextmenu", function \(e\) \{ e\.preventDefault\(\); if \(!downAt && !RD\.on\) ruedaAbre\("boton"\)/.test(NAV), '4 · también se abre con el teclado (tecla de menú, Mayús+F10) o clic derecho; el foco va a la primera opción');
ok(/b\.type = "button"/.test(abre) && /b\.setAttribute\("aria-label", o\.aria \|\| o\.nombre\)/.test(abre) && /setAttribute\("role", "dialog"\)/.test(abre) && /setAttribute\("aria-label", "Rueda de la roca/.test(abre), '4 · accesible: cada opción es un botón con aria-label, dentro de un diálogo con nombre');
ok(/if \(RM\) el\.classList\.add\("on"\)/.test(abre) && /RM \? "0ms"/.test(abre) && /prefers-reduced-motion:reduce\)\{\.san-scope \.san-ru-op/.test(NAV) && /\.san-rueda\.rm \.san-ru-op/.test(NAV), '4 · con reducir movimiento aparece y se va sin animación');
const bloque = ['ruedaAbre', 'ruedaMueve', 'ruedaSuelta', 'ruedaCierra', 'ruedaHaz', 'ruedaMover', 'mantener', 'piedraMantener'].map(cuerpo).join('\n');
ok(!/new Audio|\.play\(|AudioContext|sonido\(/.test(bloque), '4 · sin sonido');
ok((bloque.match(/navigator\.vibrate\((\d+)\)/g) || []).every((v) => +v.match(/\d+/)[0] <= 10), '4 · vibración solo corta (navigator.vibrate de 10 ms o menos)');
const haz = cuerpo('ruedaHaz');
ok(/if \(k === "mover"\) \{ ruedaMover\(\); return true; \}/.test(haz) && /if \(RD\.mover\) \{ ruedaMoverFin\(\); startDrag\(\); \}/.test(NAV) && /if \(RD\.mover && escSuelta\(\)\) \{ ruedaMoverFin\(\); startStoneDrag\(\); \}/.test(NAV), '4 · Mover entra al arrastre de hoy: el próximo toque arrastra la roca a los puntos');
ok(/if \(almaOk\(\)\) \{ if \(AL\.esc\)[^\n]*escActivar\(false\); \} else almaOpen\(\); return true; \}/.test(haz) && /return pu \? pu\("alma"\) : false;/.test(haz), '4 · Alma se abre como siempre (o la app, si la página no tiene su voz)');
ok(/if \(pu\) return pu\(k\);/.test(haz) && /alma\/claudio\.html/.test(haz) && /alma\/creator\.html/.test(haz), '4 · en la app, Claudio, Maricarmen y Creator van directo por el puente; en la web, sus páginas');
const pu = cuerpo('ruedaPuente');
ok(/m\.alma\.postMessage\(\{ accion: "rueda", que: k \}\)/.test(pu) && /m\.almaRoca\.postMessage\(\{ tipo: "rueda", que: k \}\)/.test(pu), '4 · el puente de siempre: «alma» (accion rueda) y «almaRoca» (tipo rueda)');
const ROCAH = leer('alma/roca.html');
ok(/san-rueda-on/.test(ROCAH) && /sa-sesion\.js/.test(ROCAH) && /d\.documentElement\.classList\.add\("san-rueda-on"\)/.test(abre), '4 · la roca del navegador de la app deja tocar toda la pantalla con la rueda abierta y sabe si eres el principal');
ok(/rocaRueda: function \(abrir\)/.test(NAV) && /rocaAgente: function \(a\)[\s\S]{0,200}data-voz-agente/.test(NAV), '4 · SANav.rocaRueda(abrir) para probarla y SANav.rocaAgente para que la app diga cuándo la llamada es con Claudio');
ok(/\.san-scope\.san-escena>:not\(\.san-ov\):not\(\.san-ph\):not\(\.san-rueda\)(:not\(\.[\w-]+\))*\{display:none/.test(NAV), '4 · la rueda también se ve sobre la piedra del inicio (la escena esconde lo demás, no la rueda)');
ok(/function onResize\(\) \{ if \(!root\) return; medir\(\); if \(RD\.on && RD\.tam !== VW\(\) \+ "x" \+ VH\(\)\) ruedaCierra\(\);/.test(NAV) && /RD\.tam = VW\(\) \+ "x" \+ VH\(\);/.test(abre), '4 · al girar o cambiar de tamaño de verdad, la rueda se cierra (las medidas de rutina no la cierran)');

/* 5 · nombres neutros y docs */
ok(TODAS.every((k) => /^[A-ZÁÉÍÓÚ][a-záéíóúñ]+$/.test(RU.opciones[k].nombre)), '5 · los nombres de la rueda son los de siempre (Alma, Claudio, Maricarmen, Creator, Mover)');
const SPEC = leer('docs/specs/roca-lenguaje-corporal.md'), GLO = leer('docs/GLOSARIO.md');
ok(/T6/.test(SPEC) && /rocaRuedaGeometria/.test(SPEC) && /por decidir/i.test(SPEC), '5 · el spec dice que la rueda está construida (T6) y que dónde va en la llamada está por decidir');
ok(/Rueda de la roca/.test(GLO), '5 · el glosario tiene «Rueda de la roca»');

if (fallo) process.exit(1);
console.log('La rueda: fuera de la llamada, mantener abre lo que puedes abrir; dentro de la pantalla, sin encimarse y accesible.');

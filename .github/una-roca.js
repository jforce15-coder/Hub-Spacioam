/* UNA SOLA ROCA (Juan, 16-nov y 26-nov-2026, Hub #1067): «que en todos lados donde usemos el botón roca se use exactamente
   el mismo […] siempre debería haber solo uno». Revisa, sin navegador:
   0. Los números: el bloque ROCA de js/sa-nav.js es exactamente el que sale de ds/tokens/roca.json (tools/roca-generar.js).
      Quien cambie un número de la roca a mano en un solo lado ve fallar esto.
   1. Un solo dibujo: piedraHTML() de js/sa-nav.js. El botón de las web apps (san-bt, encajado y en la ranura), la llamada (al
      centro y en el pie del chat), el portal y la roca suelta (SANav.roca, tamaños con nombre) lo usan. sa-nav no tiene otra
      cara de botón (san-stone, san-glow, san-led desaparecieron). Ninguna otra página, script ni CSS de ds/ (también el CSS
      que inyecta un .js) arma su piedra, pinta una roca, orbe, esfera, stone o piedra con degradado, copia el alabastro o el
      degradado del halo, ni usa el avatar de Alma (sa-chat-avatar--alma).
   2. Nunca dos a la vez: el portal quita el anterior y esconde el botón; el chat (sa-nav, «Alma aquí», el Hub, sa-chat.js)
      no lleva mini piedra; los tutoriales, el Buscador y el organigrama tampoco; la sa-chat-roca sin encajar va vacía.
   3. El pulso y la voz salen de los tokens (ciclo, curva, gelatina); la roca suelta y el botón respiran; «reducir movimiento»
      la deja quieta con el halo fijo.
   4. El logo ΛLMΛ / «ΛL» (ROCA.logo) siempre, también cuando Alma hace algo (san-hace); la piedra nunca lleva el destello
      (Juan, 4-dic-2026: solo es la ✕ del menú; lo revisa a fondo .github/llamada-roca.js).
   5. Nunca sin roca: las páginas del equipo cargan sa-nav (o montan la roca de siempre con SANav.pagina).
   6. Las 9 posiciones (Juan, 2-dic-2026: «siempre debe estar en alguna de las 9 posiciones […] 8 alrededor de la pantalla y 1
      al centro»; salía cortada arriba a la derecha, encima de la barra de estado): rocaLugar da el punto de cada una dentro
      del área segura, rocaEncaje deja la roca entera dentro (render y stoneRender pintan solo eso, salvo con el dedo o
      yendo y viniendo de su lugar en la isla, Decisión 059) y una
      ranura o el botón donde se encaja solo cuentan si la roca cabe ahí entera (rocaCabe).
   7. Un solo objeto: todas las capas crecen, se estiran y se aplastan juntas.
   8. Un solo brillo interno (Juan, 4-dic-2026: «nunca los glow internos van a ser adicionales: siempre el del botón roca, el
      oficial»): la única luz dentro de la piedra es la capa san-st-lit (ROCA.material.luz: blanco cálido con tono melocotón,
      más suave); solo rocaBrillo cambia su color o su fuerza (una expresión la tiñe: enojo roja, ¡hurra! amarilla…) y
      nadie pinta otra luz dentro de la roca (pseudo-elementos, degradados, sombras o filtros sobre sus capas).
   9. Un solo halo (Juan, 4-dic-2026: «implementemos los de un solo halo para los avisos»): el halo de afuera es el brillo
      san-st-glow y su anillo san-st-ring, con el degradado de su estado (Alma, Claudio o la esfera). Solo rocaHalo lo tiñe
      (--san-halo) o le sube la luz (--halo-mas): una expresión o un aviso (suave, importante, urgente, de Claudio) lo llaman
      y nadie pinta otra capa de color en el halo o el anillo (pseudo-elementos, sombras de color, otra máscara del halo).
  10. Una sola cara (Juan, 17-dic-2026: «Tenemos que siempre usar el oficial. No podemos tener pantallas como esta con un alma
      distinta»): la cara de toda roca es la del inicio (los ojos redondos de ROCA.cara.robot, o lisa); la roca suelta la
      lleva, la app y el Kindle usan los mismos números (ojosRoca) y nadie dibuja las Λ ni su propia Alma.
   (En la app de iPhone lo mismo lo revisa su robot: Alma/RocaTokens.swift sale de roca.json y solo RocaAlma.swift dibuja,
   con OjosAlma como cara.)
   node .github/una-roca.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const existe = (f) => fs.existsSync(path.join(R, f));
function archivos(d, out, conDs) {
  for (const f of fs.readdirSync(path.join(R, d), { withFileTypes: true })) {
    const r = path.posix.join(d, f.name);
    if (f.name.startsWith('.') || f.name === 'node_modules' || /^(apps-script|pruebas|assets|tools|ds\/fonts|ds\/tokens)$/.test(r)) continue;
    if (!conDs && r === 'ds') continue;
    if (f.isDirectory()) archivos(r, out, conDs); else if (/\.(html|js|css)$/.test(f.name)) out.push(r);
  }
  return out;
}
const NAV = leer('js/sa-nav.js');

/* 0 · los números salen de roca.json */
const GEN = require(path.resolve(R, 'tools', 'roca-generar.js'));
const T = GEN.tokens(path.resolve(R, 'ds', 'tokens', 'roca.json'));
let alDia = false; try { alDia = GEN.conBloque(NAV, T) === NAV; } catch (e) { alDia = false; }
ok(alDia, '0 · el bloque ROCA de sa-nav.js es el de ds/tokens/roca.json (cámbialo en roca.json y corre «node tools/roca-generar.js»)');
for (const k of ['material', 'halo', 'pulso', 'gelatina', 'resortes', 'sombras', 'tamanos', 'anclas', 'estados', 'logo', 'destello'])
  ok(T[k] && typeof T[k] === 'object', '0 · roca.json tiene ' + k);
ok(T.logo && T.logo.completo && T.logo.monograma && T.logo.trazo_min_px >= 1.15 && T.logo.grande_desde === 120, '0 · roca.json: logo ΛLMΛ (desde 120 px), monograma (los dos ojos Λ) y trazo óptico ≥ 1,15 px');
/* el trazo del logo nunca baja del mínimo en el tamaño más chico donde va (encajada/chat) */
const trazoPx = (g, D, frac) => g.trazo * D * frac / g.viewBox[2];   // el svg mide frac × D y su caja, viewBox[2] unidades
const L = T.logo, Dch = T.tamanos.chat;
ok(trazoPx(L.monograma, Dch, L.monograma.ancho_chico) >= L.trazo_min_px * .98 && trazoPx(L.completo, L.grande_desde, L.completo.ancho) >= L.trazo_min_px * .98,
  '0 · el trazo del logo no baja de ' + L.trazo_min_px + ' px (monograma en ' + Dch + ' px, logo en ' + L.grande_desde + ' px)');
ok(/PULSE = ROCA\.pulso\.ciclo_s \* 1000/.test(NAV) && /var GJ = ROCA\.gelatina/.test(NAV) && !/2 \* Math\.PI \/ \.34/.test(NAV) && !/J\.v > \.2\)/.test(NAV),
  '0 · el pulso y la gelatina leen ROCA (sin números sueltos)');
ok(/var RS = ROCA\.resortes, RT = ROCA\.tamanos/.test(NAV) && !/aX\.to\([^)]*, \.\d+, \.\d+/.test(NAV) && !/aS\.to\([^)]*, \.\d+, \.\d+/.test(NAV),
  '0 · los resortes de la roca tienen nombre (ROCA.resortes)');

/* 1 · un solo dibujo */
ok((NAV.match(/function piedraHTML\(/g) || []).length === 1, '1 · sa-nav.js tiene una sola función que dibuja la piedra (piedraHTML)');
ok((NAV.match(/class="san-st-body"/g) || []).length === 1 && /function piedraHTML[\s\S]{0,400}class="san-st-body"/.test(NAV), '1 · el marcado de la piedra aparece una sola vez, dentro de piedraHTML');
ok(/piedraHTML\("san-rock san-bt"/.test(NAV) && /ov\.innerHTML = [\s\S]{0,4000}?piedraHTML\("san-rock", \' aria-label="Alma"\'/.test(NAV) && /pv\.innerHTML = piedraHTML\("san-rock san-pp"/.test(NAV) && /piedraHTML\("san-rock san-rs"/.test(NAV),
  '1 · el botón, la llamada (centro y chat), el portal y la roca suelta usan piedraHTML');
ok(!/san-stone|san-glowb|"san-glow\b|\.san-glow\{|san-led|san-g-spark/.test(NAV), '1 · sa-nav no tiene otra cara de botón (san-stone, san-glow, san-led)');
const faceCss = (NAV.match(/"\.san-scope \.san-face\{[^\n]*/) || [''])[0];
ok(faceCss && !/gradient/.test(faceCss) && /background:transparent/.test(faceCss), '1 · el botón (san-face) es transparente: lo que se ve es la piedra');
ok(!/san-glow-suave|\.san-ov\.chat \.san-st-glow\{|\.san-ov\.chat \.san-st-ring\{|\.san-dockhost \.san-(glow|ring)/.test(NAV), '1 · encajada y chat sin receta de halo propia (halo y anillo proporcionales a --d)');
ok(/inset:calc\(" \+ kd\(-AN\.afuera\)/.test(NAV) && /inset:calc\(" \+ kd\(-BR\.afuera\)/.test(NAV) && /s\.setProperty\("--d", D\.toFixed\(1\) \+ "px"\)/.test(NAV), '1 · halo y anillo proporcionales al diámetro (--d)');
ok(/roca: function \(el, o\)[\s\S]{0,600}RT\[o\.tam\]/.test(NAV), '1 · SANav.roca pide tamaños con nombre (ROCA.tamanos)');

const otros = archivos('', [], true).filter((f) => f !== 'js/sa-nav.js');
const propia = otros.filter((f) => /class=["']san-(rock|st-body|st-glow)|["']san-rock san-|san-st-body["']/.test(leer(f)));
ok(!propia.length, '1 · ninguna otra página ni script arma su propia piedra (usa SANav.roca)' + (propia.length ? ': ' + propia.join(', ') : ''));
/* CSS de cada archivo: <style> de las páginas, los .css (también ds/) y el CSS que inyecta un .js en cadenas */
function cssDe(f) {
  const t = leer(f).replace(/\/\*[\s\S]*?\*\//g, '');
  if (f.endsWith('.css')) return t;
  if (f.endsWith('.html')) return (t.match(/<style[\s\S]*?<\/style>/g) || []).join('\n') + '\n' + (t.match(/["'][^"'\n]*\{[^"'\n]*\}[^"'\n]*["']/g) || []).join('\n');
  return (t.match(/["'][^"'\n]*\{[^"'\n]*\}[^"'\n]*["']/g) || []).join('\n');
}
const ROCA_SEL = /(^|[\s.#"'-])(roca|orbe|esfera|stone|piedra)(\b|[-_])|avatar--alma/i;
const esferas = [];
otros.forEach((f) => {
  (cssDe(f).match(/[^{}"']+\{[^{}]*\}/g) || []).forEach((regla) => {
    const sel = regla.slice(0, regla.indexOf('{'));
    if (f === 'alma/inicio.html' && /^\s*\.(esf|pob-s|eo-)/.test(sel)) return;   // las esferas del inicio no son roca (#21): llevan su color
    if (ROCA_SEL.test(sel) && /radial-gradient/.test(regla)) esferas.push(f + ' → ' + sel.trim().slice(0, 60));
  });
});
ok(!esferas.length, '1 · nadie pinta una roca, orbe, esfera, stone o piedra con degradado (usa SANav.roca o quítale la piedra)' + (esferas.length ? ': ' + esferas.join(' · ') : ''));
const ALAB = T.material.alabastro.paradas.map((p) => p[0]).concat(T.material.esfera.paradas.map((p) => p[0]));
const HALO = T.halo.estados.alma.map((p) => p[0]);
/* dentro de un mismo degradado: 3 colores del alabastro, o el halo del atardecer (o el de Claudio) en su orden */
const degradados = (t) => t.match(/(radial|linear)-gradient\((?:[^()]|\([^()]*\))*\)/gi) || [];
const HALO_RE = new RegExp(HALO.join('[^)]{0,30}'), 'i');
const copias = otros.filter((f) => degradados(leer(f)).some((g) => ALAB.filter((c) => g.toUpperCase().includes(c.toUpperCase())).length >= 3 || HALO_RE.test(g) || /#FFB25E[^)]{0,30}#FF9A3C[^)]{0,30}#F5821F/i.test(g)));
ok(!copias.length, '1 · nadie copia el alabastro ni el degradado del halo de la roca (usa SANav.roca, SANav.halo o var(--san-esfera))' + (copias.length ? ': ' + copias.join(', ') : ''));
const av = otros.filter((f) => /avatar--alma/.test(leer(f)));
ok(!av.length, '1 · nadie usa el avatar de Alma (sa-chat-avatar--alma): quítale la piedra' + (av.length ? ': ' + av.join(', ') : ''));

/* 2 · nunca dos a la vez */
ok(/portalBarrer\(true\);[^\n]*nunca dos piedras/.test(NAV) && /if \(tengo\) hideCore\(true\)/.test(NAV), '2 · el portal quita el anterior y esconde el botón mientras pasa');
ok(/function hideCore\(h\)/.test(NAV) && /viejos\[vi\]\.remove\(\)/.test(NAV), '2 · un solo menú montado por página (la piedra del botón no se duplica)');
ok(!/sa-chat-avatar/.test(NAV) && !/avatar\(\)/.test(leer('js/sa-chat.js')), '2 · el chat de la roca y sa-chat.js no llevan mini piedra (la única es la del pie)');
ok(!/sat-stone/.test(leer('js/sa-tutoriales.js')), '2 · los tutoriales no tienen piedra propia');
ok(!/fila\.preguntar \.ic\{[^"]*gradient/.test(leer('js/alma-escritorio.js')), '2 · el Buscador usa el ícono del chat, sin mini piedra');
ok(!/class="piedra"/.test(leer('alma/agentes.html')), '2 · el organigrama no tiene piedra propia');
const sinEncajar = [['index.html', /<button class="sa-chat-roca"[^>]*>(?!<\/button>)/], ['alma/index.html', /class="sa-chat-roca"[^>]*>(?!<\/button>)/]].filter(([f, re]) => re.test(leer(f)));
ok(!sinEncajar.length && /var roca = botonRedondo\("", "", "Alma"\)/.test(leer('index.html')), '2 · la sa-chat-roca sin encajar va vacía (nada de estrella coral)' + (sinEncajar.length ? ': ' + sinEncajar.map((x) => x[0]).join(', ') : ''));

/* 3 · el pulso */
ok(/if \(!isFinite\(lv\)\) lv = 0;/.test(NAV) && /J\.p = \(1 - Math\.cos\(2 \* Math\.PI \* \(\(t % PULSE\) \/ PULSE\)\)\) \/ 2/.test(NAV), '3 · la roca respira con su ciclo y una voz inválida no la congela');
ok(/\.san-rock\.san-rs\{[^\n]*animation:san-core " \+ PULSO_S/.test(NAV) && /\.san-rock\.san-bt \.san-st-glow,\.san-scope \.san-rock\.san-rs \.san-st-glow\{animation:san-halo/.test(NAV),
  '3 · la roca suelta y el botón respiran (la piedra y el halo) con el ciclo de los tokens');
ok(/prefers-reduced-motion:reduce\)\{\.san-scope \.san-core,\.san-scope \.san-st-rim[^"]*--halo:" \+ ROCA\.halo\.opacidad\.reducir/.test(NAV) && /prefers-reduced-motion:reduce\)\{\.san-scope \.san-st-glow\{animation:none!important\}/.test(NAV),
  '3 · «reducir movimiento»: quieta y con el halo fijo');
const INI = leer('alma/inicio.html');
ok(!/setProperty\("--dl"/.test(INI), '3 · inicio: las esferas y los anillos en órbita no tienen desfases propios');
ok(/window\.SAPulso = \{/.test(INI) && /a\.startTime = 0/.test(INI) && /SAPulso\.enFase\(o\)/.test(INI) && /SAPulso\.enFase\(el\)/.test(INI), '3 · inicio: las esferas y los anillos respiran en la fase de la roca');
ok(/html:has\(#sa-nav-root \.san-ov\.on:not\(\.quieta\)\) \.pob-s \.resp[^{]*\{ animation: none; \}/.test(INI) && /html:has\(#sa-nav-root \.san-ov\.on:not\(\.quieta\)\) \.esf \.resp/.test(INI), '3 · inicio: con una llamada, solo la roca pulsa (esferas y órbitas quietas)');
ok(!/data-esfera="proposito"\] \{ --san-halo/.test(INI) && /HALOS = Object\.keys\(ROCA\.halo\.esferas\)/.test(NAV) && /SANav\.halo\("claudio"\)|w\.SANav\.halo\("claudio"\)/.test(leer('js/alma-voz.js')),
  '3 · los halos por esfera y el de Claudio salen de los tokens');

/* 4 · logo y destello */
ok(/function piedraHTML[\s\S]{0,500}<div class="san-st-spark">' \+ LOGO \+ '<\/div>'/.test(NAV) && /var LOGO = glifo\(ROCA\.logo\.completo/.test(NAV) && !/san-st-dest/.test(NAV), '4 · la piedra lleva el logo de los tokens y ningún destello');
ok(!/\.san-hace[^"]*\.san-lg[^{]*\{[^}]*opacity:0/.test(NAV) && /function haceUpd\(\)/.test(NAV) && /hace\("pensando", on\)/.test(NAV) && /hace\("mejorando", true\)/.test(NAV) && /hace: function \(on\)/.test(NAV),
  '4 · cuando Alma hace algo (pensando, mejorando, hablando, escuchando, SANav.hace) la cara no se esconde');
ok(/@container \(min-width:" \+ LG\.grande_desde/.test(NAV), '4 · ΛLMΛ desde 120 px; «ΛL» más chica');

/* 5 · nunca sin roca: la lista de las pantallas sin la roca de sa-nav (y su razón) vive en .github/roca-siempre.js (la roca
   siempre visible, Juan 4-dic-2026), que también revisa todas las demás páginas. */
const { EXCEPCIONES: NO_ROCA, ROCA_SUELTA } = require('./roca-siempre.js');
const paginas = archivos('', [], false).filter((f) => f.endsWith('.html') && (/^alma\//.test(f) || !/\//.test(f)) && !NO_ROCA[f]);
const sinRoca = paginas.filter((f) => !/sa-nav\.js/.test(leer(f)));
ok(!sinRoca.length, '5 · las páginas del equipo cargan sa-nav (la roca nunca falta; SANav.pagina si no tienen menú)' + (sinRoca.length ? ': ' + sinRoca.join(', ') : ''));
ok(Object.keys(ROCA_SUELTA).every((f) => existe(f)), '5 · las páginas con la roca en su contenido están anotadas en roca-siempre.js');
ok(/pagina: function \(o\)[\s\S]{0,300}w\.top !== w/.test(NAV), '5 · SANav.pagina solo monta en la ventana de arriba (en un marco, la roca es la de afuera)');

/* 6 · las 9 posiciones */
function fnNav(nombre) {
  const i = NAV.indexOf('function ' + nombre + '(');
  if (i < 0 || NAV.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;   // una sola
  let n = 0, k = NAV.indexOf('{', i);
  for (; k < NAV.length; k++) { if (NAV[k] === '{') n++; else if (NAV[k] === '}' && --n === 0) break; }
  try { return new Function(NAV.slice(i, k + 1) + '; return ' + nombre + ';')(); } catch (e) { return null; }
}
const lugar = fnNav('rocaLugar'), encaje = fnNav('rocaEncaje'), cabe = fnNav('rocaCabe');
ok(lugar && encaje && cabe, '6 · sa-nav.js tiene una sola rocaLugar, rocaEncaje y rocaCabe (puras)');
if (lugar && encaje && cabe) {
  /* iPhone 390 × 844: la barra de estado (47) arriba y la raya de inicio (34) abajo; iPhone SE 375 × 667 sin muesca (20 arriba) */
  [[{ l: 0, t: 47, r: 390, b: 810 }, 'iPhone 390×844'], [{ l: 0, t: 20, r: 375, b: 667 }, 'iPhone SE 375×667'], [{ l: 47, t: 0, r: 797, b: 369 }, 'iPhone girado']].forEach(([A, nom]) => {
    const r = 37, m = 55, nueve = ['tl', 'tc', 'tr', 'ml', 'mr', 'bl', 'bc', 'br', 'cc'];
    const dentro = nueve.every((a) => { const p = lugar(a, A, m); return p.a === a && p.x - r >= A.l && p.x + r <= A.r && p.y - r >= A.t && p.y + r <= A.b; });
    ok(dentro, '6 · ' + nom + ': las 9 posiciones quedan enteras dentro del área segura');
  });
  const A = { l: 0, t: 47, r: 390, b: 810 };
  ok(lugar('zz', A, 55).a === 'bc' && lugar(undefined, A, 55).a === 'bc', '6 · un nombre que no es de las 9 vale «bc»');
  const arriba = encaje(370, 10, 37, A);
  ok(arriba.y - 37 >= A.t && arriba.x + 37 <= A.r, '6 · cortada arriba a la derecha, encima de la barra de estado → entra entera (' + Math.round(arriba.x) + ', ' + Math.round(arriba.y) + ')');
  const p = lugar('br', A, 55), q = encaje(p.x, p.y, 37, A);
  ok(q.x === p.x && q.y === p.y, '6 · en su lugar no se mueve');
  const g = encaje(500, 900, 135, A);
  ok(g.x + 135 <= A.r && g.y + 135 <= A.b && g.x - 135 >= A.l, '6 · la piedra grande tampoco sale de la pantalla');
  ok(!cabe({ left: 300, right: 382, top: 20, bottom: 70 }, A) && cabe({ left: 300, right: 382, top: 60, bottom: 110 }, A), '6 · una ranura bajo la barra de estado no cuenta; entera dentro, sí');
}
ok(/var q = dragging \? \{ x: px\.x, y: py\.x \} : rocaEncaje\(px\.x, py\.x, faceD\(\) \/ 2, areaSegura\(\)\);/.test(NAV) && /E\.nav\.style\.transform = "translate\(" \+ q\.x \+ "px," \+ \(fb \? q\.y - fbTop : q\.y\)/.test(NAV),
  '6 · el botón se pinta encajado (render → rocaEncaje), salvo con el dedo');
ok(/function stonePt\(\) \{ return stoneDrag \|\| AL\.aIsla \? \{ x: aX\.x, y: aY\.x \} : rocaEncaje\(/.test(NAV) && /var sp = stonePt\(\);[^\n]*\n\s*s\.transform = "translate\(" \+ \(sp\.x \+ dx\)/.test(NAV),
  '6 · la piedra se pinta encajada (stoneRender → stonePt → rocaEncaje), salvo con el dedo o yendo y viniendo de su lugar en la isla (Decisión 059)');
ok((NAV.match(/transform = "translate\(" \+ \(?(px|aX)\.x/g) || []).length === 0, '6 · nadie pinta la roca con su resorte crudo (px.x, aX.x)');
ok(/var q = rocaLugar\(a, areaSegura\(\), 60 \* K\(\)\);/.test(NAV), '6 · cada posición sale de rocaLugar (anchorPt)');
ok(/function slotFor\(a\)[\s\S]{0,500}rocaCabe\(/.test(NAV) && /function dockTarget\(\)[\s\S]{0,900}rocaCabe\(r, areaSegura\(\)\)/.test(NAV), '6 · la ranura y el botón donde se encaja cuentan solo si la roca cabe ahí entera');
ok(/function onResize\(\) \{ if \(!root\) return; medir\(\);/.test(NAV) && /visualViewport\.addEventListener\("scroll", onVV\)/.test(NAV) && /d\.addEventListener\("visibilitychange", function \(\) \{ if \(d\.visibilityState === "visible"\) back\(\); \}\)/.test(NAV),
  '6 · al girar, cambiar de tamaño, abrir el teclado o volver de otra app se mide otra vez el área');
ok(/function moveTo\(a, vx, vy, abrir, depaso\) \{\n\s*if \(ANCH\.indexOf\(a\) < 0\) a = "bc";/.test(NAV), '6 · el botón solo se mueve a una de las 8 de alrededor');

/* 7 · Un solo objeto (Juan, 4-dic-2026): halo de afuera, anillo, piedra, luz de adentro y cara (ojos, nariz, M o accesorio,
   marcas de la expresión) son una sola pieza: crecen, se achican, se estiran y se aplastan juntos con el transform de la
   roca. Las capas no llevan tamaño ni transform propio (en la app lo revisa «Probar una sola roca»). */
const PH = (NAV.match(/function piedraHTML\([^)]*\) \{\n\s*return '([^\n]*)/) || [])[1] || '';
ok(['san-st-glow', 'san-st-ring', 'san-st-body', 'san-st-lit', 'san-st-rim', 'san-st-spark'].every((c) => PH.indexOf('class="' + c + '"') > 0) && /^<div class="' \+ cls/.test(PH),
  '7 · piedraHTML arma halo, anillo, piedra, luz, borde y cara dentro de la misma roca');
const capas = /san-st-(glow|ring|body|lit|rim|spark)/;
const sueltas = NAV.split('\n').filter((l) => capas.test(l) && /(\b(gl|ri|li|sp|rg)\.style\.(transform|width|height)\s*=)|querySelector\("\.san-st-(glow|ring|spark)"\)\.style\.(transform|width|height)/.test(l));
ok(!sueltas.length, '7 · ninguna capa de la roca (halo, anillo, cara) cambia de tamaño o forma por su cuenta' + (sueltas.length ? ': ' + sueltas[0].trim().slice(0, 120) : ''));
ok(/\.san-st-ring\{inset:calc\(" \+ kd\(/.test(NAV) && /\.san-st-glow\{inset:calc\(" \+ kd\(/.test(NAV), '7 · el halo y el anillo se miden con el diámetro de la roca (kd), no en píxeles fijos');
ok(/E\.stone\.contains\(sv\)/.test(NAV) && /viajeTf\(\) \+ gestoTf\(\) \+ siestaTf\(\) \+ escenaTf\(\) \+ caraTf\(\)/.test(NAV), '7 · las marcas de la expresión van dentro de la roca y el estirón, la gelatina, el viaje, el gesto, la siesta, la escena juguetona de la apertura y el saludo van en un solo transform');

/* 8 · Un solo brillo interno (Juan, 4-dic-2026: «el glow interno… muy fuerte… muy naranja… un poquito más blanco, pero
   siempre con un tono anaranjado»; «cuando haya una animación como la de enojo, que el glow interno del botón roca, el
   oficial, se ponga rojo… nunca adicionales»). */
const LZ = T.material.luz, rgbDe = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
ok(LZ.nucleo.length === 3 && LZ.tinte.length === 3 && LZ.fuerza > 0 && LZ.fuerza <= 0.7 && LZ.tine_nucleo >= 0 && LZ.tine_nucleo <= 1 && LZ.expresion > 0 && LZ.fundido_ms >= 200,
  '8 · roca.json: el brillo interno tiene núcleo, tinte, fuerza (≤ 0,7: más suave que antes), tine_nucleo, expresion y fundido_ms');
ok(LZ.tinte.every((h) => { const [r, g, b] = rgbDe(h); return r > g && g > b && b >= 0x90 && r - b <= 0x70; }),
  '8 · roca.json: el tinte del brillo es blanco cálido con tono anaranjado (rojo > verde > azul, azul ≥ 0x90; nada de naranja saturado)');
ok((NAV.match(/function rocaBrillo\(/g) || []).length === 1 && (NAV.match(/function rocaBrilloMezcla\(/g) || []).length === 1, '8 · sa-nav.js tiene una sola rocaBrillo (el cableado) y una sola rocaBrilloMezcla (pura)');
const fBr = (() => { const i = NAV.indexOf('function rocaBrillo('); if (i < 0) return ''; let n = 0, k = NAV.indexOf('{', i); for (; k < NAV.length; k++) { if (NAV[k] === '{') n++; else if (NAV[k] === '}' && --n === 0) break; } return NAV.slice(i, k + 1); })();
const fuera = NAV.replace(fBr, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n"]*$/gm, '');
ok(fBr && /setProperty\("--san-luz-"/.test(fBr) && /setProperty\("--brillo-mas"/.test(fBr) && !/--san-luz-|--brillo-mas/.test(fuera.replace(/"var\(--san-luz-" \+ i|var\(--brillo-mas,0\)/g, '')),
  '8 · solo rocaBrillo cambia el color (--san-luz-0…5) o la fuerza (--brillo-mas) del brillo interno: usa rocaBrillo(el, color, tine, fuerza, ms)');
ok(!/--ex-luz|--ex-k\b|san-st-body::after/.test(NAV), '8 · sin la luz aparte de las expresiones (--ex-luz, --ex-k, .san-st-body::after): la expresión tiñe el brillo oficial con rocaBrillo');
const capaPseudo = (NAV.match(/\.san-st-(body|lit|rim|spark)::?(after|before)\{[^"\n]*/g) || []).filter((r) => !/^\.san-st-body::before\{content:'';position:absolute;inset:0;background-image:$/.test(r));
ok(!capaPseudo.length, '8 · ninguna capa de la roca lleva un pseudo-elemento de luz (solo el grano de la piedra); tiñe el brillo con rocaBrillo' + (capaPseudo.length ? ': ' + capaPseudo[0].slice(0, 80) : ''));
ok((NAV.match(/background:" \+ LUZ \+ "/g) || []).length === 1 && /\.san-scope \.san-st-lit\{[^\n]*background:" \+ LUZ \+ "/.test(NAV) && /var LUZ_V = function \(i\) \{ return "var\(--san-luz-" \+ i/.test(NAV) && /var LUZ = [^\n]*LUZ_V\(0\)[^\n]*LUZ_V\(5\)/.test(NAV) && !/var LUZ = [^\n]*--san-t[0-9]/.test(NAV) && /var LUZ_OP = \.5 \* ROCA\.material\.luz\.fuerza;/.test(NAV),
  '8 · la luz (LUZ) se pinta una sola vez, en san-st-lit, con los colores de rocaBrillo y la fuerza de los tokens (ya no la tiñe SANav.update({ tint }))');
ok(/function caraEx\(p\) \{[\s\S]{0,700}rocaBrillo\(E\.stone, X\.luz, k, k \* X\.luz_k \* MAT\.luz\.expresion, 0\)[\s\S]{0,200}rocaBrillo\(E\.stone, null, 0, 0\)/.test(NAV),
  '8 · cada expresión tiñe el brillo oficial con su color (rocaBrillo) y al terminar vuelve a su color de reposo con fundido');
/* dentro de la roca nada más brilla: ni en sa-nav ni en otra página o script (marcas sin filtros ni blur) */
const brillaDentro = (css) => (css.match(/[^{}"']*\.san-(st-[a-z]+|ex|lg|lp|ojo|acc)[^{}"']*\{[^{}]*\}/g) || []).filter((r) => /(radial-gradient\((?!white,black)|box-shadow:\s*inset|drop-shadow\(0 0 |brightness\(|feGaussianBlur|filter:\s*blur)/.test(r) && !/san-st-(ring|glow)[^{]*\{/.test(r));
const navCss = (NAV.match(/"[^"\n]*\{[^"\n]*\}[^"\n]*"/g) || []).join('\n');
const dentroNav = brillaDentro(navCss), dentroOtros = otros.flatMap((f) => brillaDentro(cssDe(f)).map((r) => f + ' → ' + r.trim().slice(0, 60)));
ok(!dentroNav.length && !dentroOtros.length && !/feGaussianBlur/.test(NAV), '8 · nadie pinta luz dentro de la roca con degradados, sombras inset o filtros (tiñe el brillo oficial con rocaBrillo)' + (dentroNav.concat(dentroOtros).length ? ': ' + dentroNav.concat(dentroOtros)[0].trim().slice(0, 90) : ''));
const tocaBrillo = otros.filter((f) => /--san-luz-|--brillo-mas|--ex-luz|san-st-lit/.test(leer(f)));
ok(!tocaBrillo.length, '8 · ninguna otra página ni script toca el brillo interno de la roca' + (tocaBrillo.length ? ': ' + tocaBrillo.join(', ') : ''));
const mezcla = fnNav('rocaBrilloMezcla');
ok(!!mezcla, '8 · rocaBrilloMezcla es pura');
if (mezcla) {
  const hexA = (h) => rgbDe(h).join(','), base = LZ.nucleo.concat(LZ.tinte).map(hexA), roja = T.cara.expresiones.enojo.luz;
  const m0 = mezcla(LZ, null, 1), m1 = mezcla(LZ, roja, 1), mh = mezcla(LZ, roja, .5);
  ok(m0.join(';') === base.join(';') && mezcla(LZ, roja, 0).join(';') === base.join(';'), '8 · sin expresión, el brillo vuelve exacto a su color de reposo');
  ok(m1.slice(3).every((c) => c === hexA(roja)) && rgbDe('#' + m1[0].split(',').map((v) => (+v).toString(16).padStart(2, '0')).join(''))[1] < rgbDe(LZ.nucleo[0])[1],
    '8 · con enojo el brillo oficial se pone rojo (el tinte entero; el núcleo, en parte)');
  ok(mh.slice(3).every((c, i) => c !== base[3 + i] && c !== hexA(roja)), '8 · a media expresión, a medio camino (el fundido no salta)');
}

/* 9 · Un solo halo (Juan, 4-dic-2026: «implementemos los de un solo halo para los avisos»; del brillo: «nunca van a ser
   adicionales: siempre el del botón roca, el oficial»). */
const TH = (T.halo || {}).tine || {};
ok(JSON.stringify(TH.orden) === '["fase","modo","temporizador","expresion","aviso"]' && TH.mas_max > 0 && TH.mas_max <= 1.2,
  '9 · roca.json → halo.tine: las fuentes que tiñen el halo, en orden (la fase del día abajo, luego el modo de la pantalla, el temporizador del Joule, la expresión y el aviso encima) y lo más que le suben la luz (mas_max ≤ 1,2)');
/* el halo de un modo (Juan, 12-dic-2026, Modo Alice en el inicio: «un color azul marino oscuro»): la fuente «modo» de rocaHalo
   con los 5 colores de ROCA.halo.modos (y su versión de noche); nadie pinta otro halo para un modo */
const HM = (T.halo || {}).modos || {}, hex5 = (l) => Array.isArray(l) && l.length === 5 && l.every((c) => /^#[0-9A-F]{6}$/i.test(c));
ok(hex5(HM.alice) && hex5(HM.alice_noche) && /rocaHalo\(rocas\[i\], "modo", col, col \? Math\.max\(0, Math\.min\(1, \+k \|\| 0\)\) : 0, 0\)/.test(NAV) && /haloModo: function \(nombre, k\) \{ haloModo\(nombre, k\); \}/.test(NAV),
  '9 · el halo de un modo (Modo Alice: azul marino) tiñe el halo oficial con rocaHalo (fuente «modo», ROCA.halo.modos.alice y alice_noche, 5 colores) por SANav.haloModo');
/* la fase del día (Decisión 035): el brillo por fase es la fuente «fase» de rocaHalo, con los colores de ROCA.halo.fases */
ok(/rocaHalo\(rocas\[i\], "fase", c && c\.colores, c \? c\.tine \* q : 0, 0\)/.test(NAV) && ['amanecer', 'atardecer', 'anochecer', 'noche'].every((k) => ((T.halo || {}).fases || {})[k] && T.halo.fases[k].length === 5) && !((T.halo || {}).fases || {}).dia,
  '9 · el brillo por fase del día tiñe el halo oficial con rocaHalo (fuente «fase»): amanecer, atardecer y noche con sus 5 colores; el Día, el de siempre');
ok(['rocaHalo', 'rocaHaloMezcla', 'rocaHaloBase'].every((n) => (NAV.match(new RegExp('function ' + n + '\\(', 'g')) || []).length === 1),
  '9 · sa-nav.js tiene una sola rocaHalo (el cableado), una sola rocaHaloMezcla (pura) y una sola rocaHaloBase');
const fHa = (() => { const i = NAV.indexOf('function rocaHalo('); if (i < 0) return ''; let n = 0, k = NAV.indexOf('{', i); for (; k < NAV.length; k++) { if (NAV[k] === '{') n++; else if (NAV[k] === '}' && --n === 0) break; } return NAV.slice(i, k + 1); })();
const sinHa = NAV.replace(fHa, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n"]*$/gm, '');
const tinen = (sinHa.match(/[^\n]{0,40}(--san-halo|--halo-mas)[^\n]{0,40}/g) || []).filter((l) =>
  !/var\(--san-halo,|var\(--halo-mas,0\)|\]\{--san-halo:" \+ degr\(ROCA\.halo\.esferas\[k\]\)|;--san-halo:" \+ GRAD \+ ";/.test(l));
ok(fHa && /setProperty\("--san-halo", g\)/.test(fHa) && /setProperty\("--halo-mas", m\)/.test(fHa) && !tinen.length,
  '9 · solo rocaHalo tiñe el halo (--san-halo) o le sube la luz (--halo-mas); usa rocaHalo(el, quien, colores, tine, fuerza)' + (tinen.length ? ': ' + tinen[0].trim() : ''));
const capasHalo = (NAV.match(/"[^"\n]*(\.san-st-(glow|ring)|\.san-rock[^"{\s,]*)::?(before|after)\{[^"\n]*/g) || []);
ok(!capasHalo.length && !/san-av::|san-av \.san-st-ring|--av-halo|--av-tinte|--san-av-g/.test(NAV),
  '9 · ni la roca, ni su halo, ni su anillo llevan otra capa (pseudo-elementos): un aviso o una expresión tiñe el halo oficial con rocaHalo' + (capasHalo.length ? ': ' + capasHalo[0].slice(0, 90) : ''));
ok((NAV.match(/;mask:" \+ GLOW_MASK/g) || []).length === 1 && (NAV.match(/;mask:" \+ RING_MASK/g) || []).length === 1 &&
  (NAV.match(/class="san-st-glow"/g) || []).length === 1 && (NAV.match(/class="san-st-ring"/g) || []).length === 1,
  '9 · un solo brillo de afuera (san-st-glow, su máscara) y un solo anillo (san-st-ring), los de piedraHTML');
const reglasHalo = NAV.split('\n').filter((l) => /^\s*"/.test(l)).join('\n').match(/[^{}"]*\.san-st-(glow|ring)[^{}"]*\{[^{}]*\}/g) || [];
const pintaHalo = reglasHalo.filter((r) => /(background|box-shadow|filter|border(-color)?|outline)\s*:/.test(r.slice(r.indexOf('{'))) && !/^\s*\.san-scope \.san-st-ring,\.san-scope \.san-st-glow\{position:absolute;border-radius:50%;pointer-events:none;background:var\(--san-halo," \+ GRAD \+ "\)\}/.test(r.replace(/^[\s,]*/, '')));
ok(reglasHalo.length >= 3 && !pintaHalo.length, '9 · el color del halo y del anillo se pone en una sola regla (var(--san-halo)): nadie les pone otro fondo, sombra, filtro ni borde' + (pintaHalo.length ? ': ' + pintaHalo[0].trim().slice(0, 90) : ''));
ok(/\.san-st-glow\{inset:[^\n]*opacity:calc\(var\(--halo\) \+ var\(--halo-mas,0\) \* max\(0, 1 - var\(--halo\)\)\)/.test(NAV) && /"@keyframes san-halo\{" \+ ROCA\.halo\.opacidad\.respira\.map\([^\n]*opacity:calc\(var\(--halo\) \* " \+ r \+ " \+ var\(--halo-mas,0\) \* max\(0, 1 - var\(--halo\) \* " \+ r \+ "\)\)/.test(NAV),
  '9 · la luz que suben un aviso o una expresión (--halo-mas) va en el mismo brillo, también mientras respira, sin pasarse de 1 (el pulso no se aplana)');
ok(/rocaHalo\(E\.stone, "expresion", X\.color, k, 0\)/.test(NAV) && /rocaHalo\(E\.stone, "expresion", null, 0, 0\)/.test(NAV), '9 · una expresión tiñe el halo oficial con rocaHalo y al terminar lo deja en su color de reposo');
ok(/rocaHalo\(el, "aviso", avisoColores\(AV\.mostrado\), v\.tinte \* k, v\.halo \* k\)/.test(NAV) && /rocaHalo\(R0, "aviso", avisoColores\(av\.k\), cv\.tinte \* f, cv\.halo \* f\)/.test(NAV),
  '9 · los avisos (suave, importante, urgente, de Claudio), también en «Probar la roca», tiñen el halo oficial con rocaHalo');
/* fuera de sa-nav: nadie tiñe el halo de la roca ni le pone capas; solo el estado de Claudio (alma-voz.js) cambia su degradado */
const otrosHalo = otros.filter((f) => f !== 'js/alma-voz.js' && /--san-halo|--halo-mas|san-st-glow|san-st-ring/.test(leer(f).replace(/\/\*[\s\S]*?\*\//g, '')));
const capasFuera = otros.flatMap((f) => (cssDe(f).match(/[^{}"']*\.san-(rock|st-glow|st-ring|bt|face)[^{}"']*::?(before|after)[^{}"']*\{[^{}]*\}/g) || []).map((r) => f + ' → ' + r.trim().slice(0, 60)));
ok(!otrosHalo.length && !capasFuera.length, '9 · ninguna otra página ni script tiñe el halo de la roca ni le suma una capa (usa SANav.rocaAviso o SANav.halo)' + (otrosHalo.concat(capasFuera).length ? ': ' + otrosHalo.concat(capasFuera)[0] : ''));
const hMez = (() => { const a = fnNav('rocaHaloEx'), i = NAV.indexOf('function rocaHaloMezcla('); if (!a || i < 0) return null; let n = 0, k = NAV.indexOf('{', i); for (; k < NAV.length; k++) { if (NAV[k] === '{') n++; else if (NAV[k] === '}' && --n === 0) break; }
  try { return new Function('rocaHaloEx', NAV.slice(i, k + 1) + '; return rocaHaloMezcla;')(a); } catch (e) { return null; } })();
ok(!!hMez, '9 · rocaHaloMezcla es pura');
if (hMez) {
  const base = T.halo.estados.alma, urg = T.halo.esferas.proposito, enojo = T.cara.expresiones.enojo.color, J = JSON.stringify;
  ok(J(hMez(base, [])) === J(base) && J(hMez(base, [{ colores: urg, tine: 0 }, { colores: null, tine: 1 }])) === J(base), '9 · sin tinte, el halo queda exacto en su color de reposo');
  const u1 = hMez(base, [{ colores: urg, tine: 1 }]);
  ok(u1.length === base.length && u1.every((p, i) => p[1] === base[i][1]) && u1[0][0].toUpperCase() === urg[0][0].toUpperCase() && u1[u1.length - 1][0].toUpperCase() === urg[urg.length - 1][0].toUpperCase(),
    '9 · con el urgente entero, el halo y el anillo toman su color (sus mismas paradas, nada encima)');
  ok(J(hMez(base, [{ colores: enojo, tine: 1 }, { colores: urg, tine: 1 }])) === J(u1), '9 · el aviso va encima de la expresión (con el aviso entero, se ve el aviso)');
  const h5 = hMez(base, [{ colores: urg, tine: .5 }]);
  ok(h5.every((p, i) => p[0] !== base[i][0] || base[i][0] === u1[i][0]) && h5.some((p, i) => p[0] !== u1[i][0]), '9 · a medio fundido, a medio camino (sin saltos)');
}

/* Health */
const H = leer('health/index.html');
ok(/sa-nav\.js\?v=/.test(H) && /SANav\.roca\(document\.querySelector\("\.conexion \.orbe"\), \{ tam: "salud" \}\)/.test(H) && /SANav\.roca\(\$\("esfera"\), \{ tam: "salud" \}\)/.test(H), '4 · Health usa la roca de Alma (tamaño «salud») al conectar el anillo y en Respira');

/* 10 · UNA SOLA CARA (Juan, 17-dic-2026, con la captura de Ordenar el teléfono: «no estás usando Alma Roca, el oficial, el
   que está en la pantalla de inicio. Tenemos que siempre usar el oficial. No podemos tener pantallas como esta con un alma
   distinta»). La cara de la roca oficial es la del inicio: los ojos redondos de ROCA.cara.robot (o lisa cuando se fueron);
   las dos Λ sueltas (el monograma) y el logo ΛLMΛ fijo eran otra Alma. Revisa:
   a. la roca suelta (SANav.roca) lleva la cara de siempre: se anota en SUELTAS y ojosPaso la pinta con el botón;
   b. ojosRoca (tools/roca-generar.js: la app, el Kindle y la roca quieta) da los mismos ojos que rocaCaraPose en reposo;
   c. nadie copia las dos Λ como cara (solo viven en roca.json y en su bloque de sa-nav, para la apertura del día);
   d. el Kindle, la roca quieta de los bancos y su copia en Ajustes del inicio llevan los ojos;
   e. ninguna página ni script dibuja su propia Alma: una regla con «alma» en el selector, redonda y con degradado (usa
      SANav.roca; si ya hay una roca en la pantalla, nada: nunca dos). Lista cerrada de excepciones, cada una con su razón. */
const fnTxt = (n) => { const i = NAV.indexOf('function ' + n + '('); if (i < 0 || NAV.indexOf('function ' + n + '(', i + 1) >= 0) return ''; let q = 0, k = NAV.indexOf('{', i); for (; k < NAV.length; k++) { if (NAV[k] === '{') q++; else if (NAV[k] === '}' && --q === 0) break; } return NAV.slice(i, k + 1); };
const rocaFn = (NAV.match(/roca: function \(el, o\) \{[\s\S]*?\n    \},/) || [''])[0], ojosP = fnTxt('ojosPaso');
ok(/SUELTAS\.push\(\{ el: rs, txt: \{\} \}\)/.test(rocaFn) && /rs\.classList\.add\("san-cara"\)/.test(rocaFn) && /ojosPaso\(\)/.test(rocaFn) &&
  /SUELTAS\.forEach\(function \(s\) \{ ojosPinta\(s\.el, p, s\.txt\); \}\)/.test(ojosP) && !/\|\| !E\.bt\) return;/.test(ojosP),
  '10 · la roca suelta (SANav.roca: la isla, Health, Lo que pienso, la lista, la Sala) lleva la cara del inicio: ojosPaso la pinta con el botón (nunca las Λ ni el logo fijo)');
let ojosIgual = false, detalle = '';
try {
  const poseF = new Function(fnTxt('rocaCaraPose') + ';' + fnTxt('rocaExCurva') + '; return rocaCaraPose;')();
  const CT = T.cara, t3 = (CT.espera_s + CT.forma_s + CT.saludo_s) * 1000, p = poseF(t3 + CT.mira.ciclo_s * 1000, CT, false, {});
  const OJ = GEN.ojosRoca(T), VB = T.logo.completo.viewBox, Rr = VB[2] / T.logo.completo.ancho / 2, cx = VB[0] + VB[2] / 2, cy = VB[1] + VB[3] / 2;
  const a1 = p.ojos.a1, a2 = p.ojos.a2, x = ((a2.cx - cx) - (a1.cx - cx)) / 2 / Rr, y = (a1.cy - cy) / Rr, r = Math.min(a1.w, a1.h) / 2 / Rr;
  detalle = ' (x ' + x.toFixed(3) + ' / ' + OJ.x.toFixed(3) + ', y ' + y.toFixed(3) + ' / ' + OJ.y.toFixed(3) + ', r ' + r.toFixed(3) + ' / ' + OJ.r.toFixed(3) + ')';
  ojosIgual = a1.o > .99 && Math.abs(x - OJ.x) < 1e-3 && Math.abs(y - OJ.y) < 1e-3 && Math.abs(r - OJ.r) < 1e-3 && Math.abs(OJ.medio) < 1e-3 && OJ.color === T.logo.color && OJ.parpadeo_cierra > 0 && OJ.parpadeo_cierra < 1;
} catch (e) { detalle = ': ' + e.message; }
ok(ojosIgual, '10 · ojosRoca (la app, el Kindle, la roca quieta) da los mismos ojos que rocaCaraPose en reposo' + detalle);
ok(/cierra = T\.parpadeo_cierra \* sin\(PI \* ph \/ T\.parpadeo_ms\)/.test(fnTxt('rocaCaraPose')), '10 · el parpadeo sale de los tokens (cara.parpadeo_cierra), el mismo en la web y en la app');
const MONO = T.logo.monograma.d.split(/(?=M)/)[0].trim();
const todos = archivos('', [], true).concat(['kindle/roca.svg', 'docs/plantillas/roca-quieta.svg', 'docs/plantillas/roca-quieta-grande.svg', 'docs/plantillas/banco-prueba.html']).filter((f, i, a) => a.indexOf(f) === i && existe(f));
const conLambdas = todos.filter((f) => f !== 'js/sa-nav.js' && leer(f).indexOf(MONO) >= 0);
ok(!conLambdas.length, '10 · nadie dibuja las dos Λ como cara de Alma (usa SANav.roca o la roca quieta: la cara son los ojos redondos)' + (conLambdas.length ? ': ' + conLambdas.join(', ') : ''));
const conOjos = (t) => (t.match(/<circle [^>]*r="(?:4\.4\d*|4\.43)"/g) || []).length >= 2;
const ajustes = (leer('alma/inicio.html').match(/<svg data-roca-quieta[\s\S]*?<\/svg>(?=<\/button>)/) || [''])[0];
ok(conOjos(leer('kindle/roca.svg')) && conOjos(leer('docs/plantillas/roca-quieta.svg')) && ajustes === leer('docs/plantillas/roca-quieta.svg').trim().replace(/\n/g, ''),
  '10 · el Kindle, la roca quieta de los bancos y su copia en Ajustes del inicio llevan los ojos (corre «node tools/roca-generar.js» y pega roca-quieta.svg sin saltos de línea en #aj-alma)');
/* e · nadie dibuja su propia Alma. Lista cerrada: cada excepción con su razón (no es una roca ni una cara). */
const ALMA_PROPIA_OK = {
  'alma/agentes.html .ov-alma-luz': 'el organigrama: Alma es la luz del centro, no una piedra (paso 2: el organigrama no tiene piedra propia; la roca es la del botón)',
  'js/alma-cuatro-mapa.js .c4m-alma i': 'Los 4, Mapa del Coordinador: el punto de 14 px del rótulo «Alma», como el de cada agente (no es una roca). La pantalla de Los 4 se rehace con la pieza oficial (equipo-los-4): al quitarlo, borra esta línea',
};
const ALMA_SEL = /(^|[\s.#"'-])(alma|almita)(\b|[-_])/i, propias = [];
otros.forEach((f) => {
  (cssDe(f).match(/[^{}"']+\{[^{}]*\}/g) || []).forEach((regla) => {
    const sel = regla.slice(0, regla.indexOf('{')).trim();
    if (!ALMA_SEL.test(sel) || !/border-radius:\s*(50%|999px)/.test(regla) || !/gradient\(/.test(regla)) return;
    if (sel.split(',').every((x) => ALMA_PROPIA_OK[f + ' ' + x.trim().replace(/^\.ov-mini /, '')])) return;
    propias.push(f + ' → ' + sel.slice(0, 60));
  });
});
const usadas = {};
otros.forEach((f) => (cssDe(f).match(/[^{}"']+\{/g) || []).forEach((r) => r.slice(0, -1).split(',').forEach((x) => { usadas[f + ' ' + x.trim().replace(/^\.ov-mini /, '')] = 1; })));
Object.keys(ALMA_PROPIA_OK).filter((k) => !usadas[k]).forEach((k) => console.log('::notice::10 · la excepción «' + k + '» ya no se usa: bórrala de ALMA_PROPIA_OK en .github/una-roca.js (la lista es cerrada).'));
ok(!propias.length, '10 · ninguna página ni script dibuja su propia Alma (una bola con degradado que hace de Alma): usa SANav.roca o, si ya hay una roca en la pantalla, ninguna (nunca dos)' + (propias.length ? ': ' + propias.join(' · ') : ''));

if (fallo) process.exit(1);
console.log('Una sola roca.');

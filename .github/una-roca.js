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
   4. Logo y destello: el logo ΛLMΛ / «ΛL» (ROCA.logo) en reposo, el destello (ROCA.destello) cuando Alma hace algo (san-hace).
   5. Nunca sin roca: las páginas del equipo cargan sa-nav (o montan la roca de siempre con SANav.pagina).
   (En la app de iPhone lo mismo lo revisa su robot: Alma/RocaTokens.swift sale de roca.json y solo RocaAlma.swift dibuja.)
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
ok(T.logo && T.logo.completo && T.logo.monograma && T.logo.trazo_min_px >= 1.15 && T.logo.grande_desde === 120, '0 · roca.json: logo ΛLMΛ (desde 120 px), monograma «ΛL» y trazo óptico ≥ 1,15 px');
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
ok(/piedraHTML\("san-rock san-bt"/.test(NAV) && /ov\.innerHTML = [^\n]*piedraHTML\("san-rock"/.test(NAV) && /pv\.innerHTML = piedraHTML\("san-rock san-pp"/.test(NAV) && /piedraHTML\("san-rock san-rs"/.test(NAV),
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
ok(/function piedraHTML[\s\S]{0,500}LOGO \+ DEST/.test(NAV) && /var LOGO = glifo\(ROCA\.logo\.completo/.test(NAV) && /ROCA\.destello\.d/.test(NAV), '4 · la piedra lleva el logo y el destello de los tokens');
ok(/\.san-scope\.san-hace \.san-st-spark>\.san-lg\{opacity:0/.test(NAV) && /function haceUpd\(\)/.test(NAV) && /hace\("pensando", on\)/.test(NAV) && /hace\("mejorando", true\)/.test(NAV) && /hace: function \(on\)/.test(NAV),
  '4 · destello cuando Alma hace algo (pensando, mejorando, hablando, escuchando, SANav.hace); al terminar, el logo');
ok(/@container \(min-width:" \+ LG\.grande_desde/.test(NAV), '4 · ΛLMΛ desde 120 px; «ΛL» más chica');

/* 5 · nunca sin roca */
/* alma/kindle-bienvenida (#1170 T4): la configuración en el celular de un Kindle de familia, para alguien que no es del
   equipo: sin roca, sin menú del Hub y sin login (el boleto basta). */
const NO_ROCA = /^(404|alma\/creator-prueba(-detalle)?|alma\/google|alma\/instalar|alma\/roca|alma\/kindle-bienvenida|privacidad|diagnostico|design-system|anillo\/index)\.html$/;
const paginas = archivos('', [], false).filter((f) => f.endsWith('.html') && (/^alma\//.test(f) || !/\//.test(f)) && !NO_ROCA.test(f));
const sinRoca = paginas.filter((f) => !/sa-nav\.js/.test(leer(f)));
ok(!sinRoca.length, '5 · las páginas del equipo cargan sa-nav (la roca nunca falta; SANav.pagina si no tienen menú)' + (sinRoca.length ? ': ' + sinRoca.join(', ') : ''));
ok(/pagina: function \(o\)[\s\S]{0,300}w\.top !== w/.test(NAV), '5 · SANav.pagina solo monta en la ventana de arriba (en un marco, la roca es la de afuera)');

/* Health */
const H = leer('health/index.html');
ok(/sa-nav\.js\?v=/.test(H) && /SANav\.roca\(document\.querySelector\("\.conexion \.orbe"\), \{ tam: "salud" \}\)/.test(H) && /SANav\.roca\(\$\("esfera"\), \{ tam: "salud" \}\)/.test(H), '4 · Health usa la roca de Alma (tamaño «salud») al conectar el anillo y en Respira');

if (fallo) process.exit(1);
console.log('Una sola roca.');

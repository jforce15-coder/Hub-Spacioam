/* Una sola disposición del inicio (Juan, 11-dic-2026: «En el iPad la posición de todo la pantalla de inicio, los botones,
   la barra de navegación, todo debe ser exactamente igual que la versión móvil… De ahora en adelante, cualquier cambio que
   pase en el menú de navegación o en la pantalla de inicio de la versión móvil debe tener su cambio equivalente en la
   versión desktop y viceversa»). Decisión 030 (docs/decisiones/030-una-sola-disposicion-inicio.md)
   El inicio (alma/inicio.html) y su barra son UNA sola disposición: el teléfono, el iPad y la computadora tienen los mismos
   botones en el mismo lugar relativo; en pantalla grande solo cambia la escala (--ini-k). Sin navegador, en segundos:
   1. CSS de alma/inicio.html y js/sa-nav.js: ninguna regla dentro de un @media por tamaño (ancho, alto, orientación o
      proporción) toca una pieza del inicio o de la barra con algo que no sea escala (tamaño, letra, espacios).
   2. JS de alma/inicio.html y js/sa-nav.js: ninguna rama por ancho o alto de pantalla (matchMedia de ancho, comparar el
      ancho o el alto con un número, .ancho(), cabe()), salvo PERMITIDOS, cada uno con su motivo (no es el inicio).
   3. La barra: Tablero · franja de apps · Centro de mando, y ningún botón suelto que exista en un solo tamaño.
      3b. El orden del menú depende del papel del aparato (calle: el teléfono; casa: el iPad y la computadora), nunca del
      ancho, y vive en UNA tabla (APPS y ORDEN_MENU de js/alma-tablero.js, Decisión 047) de la que salen el menú del inicio y
      el del Tablero: la franja del HTML no trae botones de apps; los dos papeles tienen las mismas apps (Juan, 12-dic-2026:
      en casa Cocina, Música y Lectura primero; en el teléfono Música y Navegación) y papelAparato() sale del userAgent, los
      toques y el puntero.
   4. lugares() (dónde va cada botón chico): la misma cuenta en el teléfono, el iPad y la computadora; cada botón queda
      igual respecto de su ancla (Ajustes, «Pregúntale a Alma», «Iniciar llamada»). Sin rieles.
   node .github/una-disposicion.js [raíz]      node .github/una-disposicion.js --prueba   (los casos que debe atrapar) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const PRUEBA = process.argv.includes('--prueba');
const R = process.argv.slice(2).find((a) => !a.startsWith('--')) || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const QUE_HACER = 'cámbialo en las dos versiones: el inicio y la barra son una sola disposición (en pantalla grande solo cambia la escala, --ini-k). Decisión 030 (docs/decisiones/030-una-sola-disposicion-inicio.md)';

/* Las piezas del inicio y de la barra (selectores). Lo demás (Ajustes, el Tablero, la llamada, el chat) puede cambiar con el ancho. */
const PIEZAS = /#b-(?:ajustes|arch|nav|calle|conf|mudo)\b|#comp-ind\b|\.ajustes(?![\w-])|\.lado-riel\b|\.tb-barra\b|\.tb-apps\b|#tb-(?:b-[\w-]+|menu|apps|hora|n)\b|\.hola(?![\w-])|#hola\b|\.san-ov-(?:ui|st|cap|btns)\b|\.san-ob(?![\w-])|\.san-rock\b|\.san-pendb\b|\.san-notib\b|\.calle-linea\b|\.riel-[id]\b|\.en-riel\b/;
/* Lo único que puede cambiar con el tamaño en una pieza del inicio: la escala. */
const ESCALA = /^(?:--ini-k|width|height|min-width|max-width|min-height|max-height|font|font-size|font-weight|line-height|letter-spacing|gap|row-gap|column-gap|padding(?:-[a-z]+)?|border-radius|-webkit-line-clamp|line-clamp)$/;
const MEDIA_TAMANO = /\b(?:min-|max-)?(?:device-)?(?:width|height|aspect-ratio|orientation)\b/;

/* Ramas por ancho que NO son del inicio (cada una con su motivo). «archivo» y un texto de la línea. */
const PERMITIDOS = [
  { archivo: 'alma/inicio.html', linea: /function ajAncho\(\)/, motivo: 'Ajustes (#panel): en pantalla ancha la lista y la página van lado a lado; no es el inicio' },
  { archivo: 'alma/inicio.html', linea: /var mq = matchMedia\("\(min-width: 900px\)"\); var cambio = function \(\) \{ if \(!mq\.matches && AJ\.pag !== "raiz"\) ajAtras\(\)/, motivo: 'Ajustes (#panel): al pasar de ancho a angosto vuelve a la lista; no es el inicio' },
  { archivo: 'alma/inicio.html', linea: /function vivoUsar\(t\) \{ return !!\(t && window\.AlmaBento && AlmaBento\.ancho\(\)\); \}/, motivo: 'Bento vivo: tarjetas alrededor de la roca solo durante una llamada en pantalla ancha (#810). Pregunta abierta a Juan: ¿también en el teléfono, o se quita del iPad?' },
  { archivo: 'alma/inicio.html', linea: /if \(!x\.tarjeta \|\| !x\.tarjeta\.id \|\| !window\.AlmaBento \|\| !AlmaBento\.ancho\(\)\) return;/, motivo: 'Bento vivo (la tarjeta del chat en pantalla ancha, #810): la misma pregunta abierta' },
  { archivo: 'js/sa-nav.js', linea: /return Math\.min\(w\.screen\.width \|\| 9999, w\.screen\.height \|\| 9999\) < 600 \|\| w\.matchMedia\("\(max-width: 640px\)"\)\.matches;/, motivo: 'convLiviana: decide a qué dirección va el enlace de una conversación (vista liviana en el teléfono); no mueve nada del inicio' }
];

/* ── 1 · CSS ── */
function cerrar(t, i) {   // i apunta a «{»: devuelve el índice de su «}»
  let n = 0;
  for (let k = i; k < t.length; k++) { if (t[k] === '{') n++; else if (t[k] === '}' && --n === 0) return k; }
  return t.length;
}
function linea(t, i) { return t.slice(0, i).split('\n').length; }
function revisarCss(archivo, t) {
  const err = [], re = /@media\s*([^{;]*)\{/g; let m;
  while ((m = re.exec(t))) {
    const cond = m[1], a = m.index + m[0].length - 1, b = cerrar(t, a);
    if (!MEDIA_TAMANO.test(cond)) continue;
    const cuerpo = t.slice(a + 1, b), rr = /([^{}]+)\{([^{}]*)\}/g; let r;
    while ((r = rr.exec(cuerpo))) {
      const sel = r[1].replace(/\/\*[\s\S]*?\*\//g, '').trim(); if (!PIEZAS.test(sel)) continue;
      const malas = r[2].split(';').map((d) => d.split(':')[0].trim().toLowerCase()).filter((p) => p && !ESCALA.test(p));
      if (malas.length) err.push(`${archivo}:${linea(t, a + 1 + r.index + r[1].length - r[1].trimStart().length)}: «@media ${cond.trim()}» cambia ${malas.join(', ')} de «${sel.replace(/\s+/g, ' ').slice(0, 80)}» solo en un tamaño: ${QUE_HACER}`);
    }
    re.lastIndex = b;
  }
  return err;
}

/* ── 2 · JS ── */
const RAMAS = [
  /matchMedia\(\s*["'][^"']*\b(?:min-|max-)(?:device-)?(?:width|height)\b/,
  /matchMedia\(\s*["'][^"']*\b(?:orientation|aspect-ratio)\b/,
  /(?:^|[^\w.])(?:\w+\.)?(?:innerWidth|innerHeight|clientWidth|clientHeight|W|H|ancho|alto)\s*(?:<=?|>=?)\s*\d{3,4}\b/,
  /\b\d{3,4}\s*(?:<=?|>=?)\s*(?:\w+\.)?(?:innerWidth|innerHeight|clientWidth|clientHeight|W|H|ancho|alto)\b/,
  /\.ancho\(\)|(?:^|[^\w.])cabe\(\)|\bAlmaTablero\.cabe\(/,
  /\bancha\s*:\s*W\b/
];
function revisarJs(archivo, t, permitidos) {
  const err = [];
  t.split('\n').forEach((l, i) => {
    if (/^\s*(?:\/\*|\*|\/\/)/.test(l)) return;   // comentarios
    if (!RAMAS.some((re) => re.test(l))) return;
    if (permitidos.some((p) => p.archivo === archivo && p.linea.test(l))) return;
    err.push(`${archivo}:${i + 1}: una rama por ancho o alto de pantalla («${l.trim().slice(0, 90)}»): ${QUE_HACER}. Si de verdad no es del inicio ni de la barra, agrégala a PERMITIDOS en .github/una-disposicion.js con su motivo.`);
  });
  return err;
}

function partes(html, tag) { const out = []; const re = new RegExp('<' + tag + '\\b[^>]*>([\\s\\S]*?)</' + tag + '>', 'g'); let m; while ((m = re.exec(html))) out.push(m[1]); return out; }
function revisarPagina(html, sanav, permitidos) {
  /* el CSS va con sus líneas reales: se blanquea lo que no es <style> para que los números de línea sean los del archivo */
  const soloCss = html.replace(/<style\b[^>]*>([\s\S]*?)<\/style>|[^\n]/g, (x, css) => (css != null ? x : x === '\n' ? '\n' : ' '));
  const soloJs = html.replace(/<script\b[^>]*>([\s\S]*?)<\/script>|[^\n]/g, (x, js) => (js != null ? x : x === '\n' ? '\n' : ' '));
  return [].concat(revisarCss('alma/inicio.html', soloCss), revisarJs('alma/inicio.html', soloJs, permitidos),
    revisarCss('js/sa-nav.js', sanav), revisarJs('js/sa-nav.js', sanav, permitidos));
}

/* ── 3 · la barra ── */
function revisarBarra(html) {
  const nav = (/<nav class="tb-barra"[\s\S]*?<\/nav>/.exec(html) || [''])[0].replace(/<svg[\s\S]*?<\/svg>/g, '');
  const franja = (/<div class="tb-apps"[^>]*>([\s\S]*?)<\/div>/.exec(nav) || ['', ''])[1];
  const sinFranja = nav.replace(/<div class="tb-apps"[\s\S]*?<\/div>/, '<div class="tb-apps"></div>');
  const ids = [...sinFranja.matchAll(/<(button|div)\b[^>]*?(?:class="(tb-apps)"|id="([^"]+)")/g)].map((x) => x[2] || x[3]);
  /* el menú único (T6 de specs/2026-12-11-menu-unico): el Tablero es su primera opción; el Centro de mando va aparte */
  return { ids, ok: ids.join(' · ') === 'tb-apps · tb-b-pend' && /^<button type="button" id="tb-b-tablero"/.test(franja) };
}

/* ── 3b · el orden de la franja por papel del aparato ── */
function revisarFranja(html, tab) {
  const err = [];
  const nav = (/<nav class="tb-barra"[\s\S]*?<\/nav>/.exec(html) || [''])[0];
  const deHtml = [...nav.matchAll(/data-app="([a-z]+)"/g)].map((m) => m[1]);
  if (deHtml.length) err.push('la franja del HTML trae botones de apps (' + deHtml.join(', ') + '): el menú sale de la tabla única (APPS y ORDEN_MENU de js/alma-tablero.js, menuBotones). Decisión 047 (docs/decisiones/047-menu-una-tabla.md)');
  if (/ORDEN_FRANJA/.test(html)) err.push('ORDEN_FRANJA en alma/inicio.html: el orden va en ORDEN_MENU de js/alma-tablero.js (una sola tabla para los dos menús, Decisión 047)');
  const am = /\n  var APPS = (\{[\s\S]*?\n  \});/.exec(tab), om = /\n  var ORDEN_MENU = (\{[\s\S]*?\n  \});/.exec(tab);
  let A = null, O = null; try { A = am && vm.runInNewContext('(' + am[1] + ')'); O = om && vm.runInNewContext('(' + om[1] + ')'); } catch (e) {}
  if (!A || !O || !Array.isArray(O.calle) || !Array.isArray(O.casa)) err.push('falta la tabla del menú en js/alma-tablero.js: var APPS = { … } y var ORDEN_MENU = { casa: [...], calle: [...] } (Decisión 047)');
  else {
    const todas = Object.keys(A).sort().join();
    if ([...O.casa].sort().join() !== todas || [...O.calle].sort().join() !== todas) err.push('ORDEN_MENU.casa y ORDEN_MENU.calle tienen las mismas apps que APPS, cada una una vez (solo cambia el orden; lo que no sale se decide en APPS, igual en los dos)');
    /* Juan, 12-dic-2026: casa Cocina, Música y Lectura primero; calle Música y Navegación primero. Regla nueva (Juan,
       14-dic-2026: «La Cámara debería estar en el menú de navegación a la par de Música»): la Cámara, si está en la tabla,
       va justo después de Música en los dos. */
    const sinCam = (l) => l.filter((k) => k !== 'camara'), conCam = 'camara' in A;
    if (sinCam(O.casa).slice(0, 3).join() !== 'cocina,musica,lectura') err.push('ORDEN_MENU.casa: Cocina, Música y Lectura primero (Juan, 12-dic-2026)');
    if (sinCam(O.calle).slice(0, 2).join() !== 'musica,nav') err.push('ORDEN_MENU.calle: Música y Navegación primero (Juan, 12-dic-2026)');
    if (conCam && (O.casa[O.casa.indexOf('musica') + 1] !== 'camara' || O.calle[O.calle.indexOf('musica') + 1] !== 'camara')) err.push('ORDEN_MENU: la Cámara va justo después de Música, en casa y en calle (Juan, 14-dic-2026: «a la par de Música»)');
  }
  const fm = /\n  function papelAparato\(n, mm\) \{[\s\S]*?\n  \}\n/.exec(html);
  if (!fm) err.push('falta papelAparato(n, mm) en alma/inicio.html: el papel del aparato (calle o casa) sale del aparato, en una sola función');
  else {
    if (/innerWidth|innerHeight|clientWidth|screen\.|width|height/.test(fm[0])) err.push('papelAparato() no puede mirar el ancho ni el alto: el papel sale del aparato (userAgent, toques, puntero). ' + QUE_HACER);
    const papel = (ua, t, fino) => { const cx = {}; vm.runInNewContext(fm[0] + '\nthis.r = papelAparato(' + JSON.stringify({ userAgent: ua, maxTouchPoints: t }) + ', function () { return { matches: ' + !!fino + ' }; });', cx); return cx.r; };
    const casos = [['Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15', 5, false, 'casa', 'iPad'],
      ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15', 5, false, 'casa', 'iPad (se presenta como Mac con pantalla táctil)'],
      ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120', 0, true, 'casa', 'computadora Mac'],
      ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120', 10, true, 'casa', 'computadora con pantalla táctil y ratón'],
      ['Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148', 5, false, 'calle', 'iPhone'],
      ['Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120 Mobile Safari/537.36', 5, false, 'calle', 'teléfono Android']];
    casos.forEach(([ua, t, f, esp, n]) => { let r; try { r = papel(ua, t, f); } catch (e) { r = 'error: ' + e.message; } if (r !== esp) err.push('papelAparato(): ' + n + ' debe ser «' + esp + '» (salió «' + r + '»)'); });
  }
  return err;
}

/* ── 4 · lugares() en el teléfono y en pantalla grande ── */
function lugaresEn(fn, W, H) {
  const rect = (left, top, w, h) => ({ left, top, width: w, height: h, right: left + w, bottom: top + h });
  const el = { chat: rect(W / 2 - 71, H * .686, 56, 56), start: rect(W / 2 + 15, H * .686, 56, 56), aj: rect(W - 56, 14, 40, 40) };
  const doc = { querySelector: (s) => (s.includes('chat') ? { k: 'chat' } : s.includes('start') ? { k: 'start' } : null), querySelectorAll: () => ({ forEach() {} }) };
  const cx = { document: doc, innerWidth: W, innerHeight: H, Math, $: (id) => (id === 'b-ajustes' ? { k: 'aj' } : null),
    AlmaCaja: (e) => (!e ? null : el[e.k] || null) };
  vm.createContext(cx); vm.runInContext(fn + '\nthis.L = lugares();', cx);
  const L = cx.L; if (!L || !L.p) return { L, rel: null };
  const p = new Proxy(L.p, { get: (o, k) => o[k] || [NaN, NaN] }), c = el.chat, s = el.start, a = el.aj, r = (v) => (isNaN(v) ? 'falta' : Math.round(v));
  /* cada botón respecto de su ancla: la Carpeta en espejo de Ajustes, el Navegador junto a Ajustes, el Silencio y el Compañero
     junto a «Pregúntale a Alma», Conferencia y Modo calle junto a «Iniciar llamada» */
  const rel = { 'b-arch': [r(p['b-arch'][0] - (W - a.right)), r(p['b-arch'][1] - a.top)], 'b-notas': [r(p['b-notas'][0] - a.left), r(p['b-notas'][1] - a.top)],
    'b-mudo': [r(p['b-mudo'][0] - c.left), r(p['b-mudo'][1] - c.top)], 'comp-ind': [r(p['comp-ind'][0] - c.left), r(p['comp-ind'][1] - c.top)],
    'b-conf': [r(p['b-conf'][0] - s.right), r(p['b-conf'][1] - s.top)], 'b-calle': [r(p['b-calle'][0] - s.right), r(p['b-calle'][1] - s.top)] };
  return { L, rel };
}

if (PRUEBA) {
  const bienCss = '<style>\n:root { --ini-k: 1; }\n@media (min-width: 700px) and (min-height: 600px) { :root { --ini-k: 1.25; } }\n@media (min-width: 900px) { #panel .aj-raiz { display: none; } }\n@media (min-width: 700px) { .tb-barra #tb-b-tablero { width: 96px; height: 96px; } }\n</style>';
  const malCss = '<style>\n@media (min-width: 900px) and (min-height: 600px) {\n  .tb-barra #tb-b-tablero { position: fixed; top: calc(72% - 64px); }\n}\n</style>';
  const malJs = '<script>\nfunction lugares() { var L = { ancha: W >= 700 && H >= 500 };\n if (L.ancha) {} }\n</script>';
  ok(!revisarPagina(bienCss, '', PERMITIDOS).length, 'prueba · la escala (--ini-k, tamaños) y lo que no es del inicio (#panel) pasan');
  const e1 = revisarPagina(malCss, '', PERMITIDOS);
  ok(e1.length === 1 && /position, top/.test(e1[0]) && /una sola disposición/.test(e1[0]) && /:3:/.test(e1[0]), 'prueba · mover el Tablero solo en el iPad falla, con su línea y qué hacer en su lugar');
  const e2 = revisarPagina(malJs, '', PERMITIDOS);
  ok(e2.length === 1 && /rama por ancho/.test(e2[0]) && /PERMITIDOS/.test(e2[0]), 'prueba · una rama por ancho en el JS (W >= 700) falla');
  ok(!revisarPagina('<script>\n  function ajAncho() { return window.matchMedia && matchMedia("(min-width: 900px)").matches; }\n</script>', '', PERMITIDOS).length, 'prueba · lo permitido con su motivo (Ajustes) pasa');
  ok(revisarPagina('', '"@media (min-width:900px){.san-scope .san-ob{display:none}}",', PERMITIDOS).length === 1, 'prueba · js/sa-nav.js: esconder «Pregúntale a Alma» solo en pantalla ancha falla');
  ok(!revisarBarra('<nav class="tb-barra"><div class="tb-apps"><button type="button" id="tb-b-tablero"></button><button data-app="x"></button></div><button id="tb-b-pend"></button><button id="tb-b-musica"></button></nav>').ok, 'prueba · un botón suelto de más en la barra falla');
  ok(revisarBarra('<nav class="tb-barra"><div class="tb-apps" id="tb-apps"><button type="button" id="tb-b-tablero"></button><button data-app="x"></button></div><button id="tb-b-pend"></button></nav>').ok, 'prueba · el menú (con el Tablero primero) y el Centro de mando aparte pasan');
  ok(!revisarBarra('<nav class="tb-barra"><button type="button" id="tb-b-tablero"></button><div class="tb-apps"><button data-app="x"></button></div><button id="tb-b-pend"></button></nav>').ok, 'prueba · el Tablero suelto fuera del menú falla');
  const viejo = 'function lugares() { var W = innerWidth, H = innerHeight, p = {}, L = { ancha: W >= 700 && H >= 500, p: p }; if (L.ancha) { ["b-arch","b-notas","comp-ind","b-mudo","b-conf","b-calle"].forEach(function (id, k) { p[id] = [38, 300 + k * 74]; }); return L; } ["b-arch","b-notas","comp-ind","b-mudo","b-conf","b-calle"].forEach(function (id) { p[id] = [16, 14]; }); return L; }';
  const t = lugaresEn(viejo, 390, 844), i = lugaresEn(viejo, 1180, 820);
  ok(JSON.stringify(t.rel) !== JSON.stringify(i.rel), 'prueba · unos rieles en el iPad (otra cuenta) se notan: los lugares no coinciden');
  const franjaBien = '<nav class="tb-barra"><div class="tb-apps" id="tb-apps"><button type="button" id="tb-b-tablero"></button></div></nav><script>\n  function papelAparato(n, mm) {\n    var ua = n.userAgent, t = n.maxTouchPoints;\n    if (/iPad/.test(ua) || (/Macintosh/.test(ua) && t > 1)) return "casa";\n    if (/iPhone|Android.*Mobile/.test(ua)) return "calle";\n    return !t || mm("(pointer: fine)").matches ? "casa" : "calle";\n  }\n</script>';
  const tabBien = '\n  var APPS = {\n    cocina: {}, musica: {}, lectura: {}, nav: {}\n  };\n  var ORDEN_MENU = {\n    casa: ["cocina", "musica", "lectura", "nav"],\n    calle: ["musica", "nav", "cocina", "lectura"]\n  };\n';
  ok(!revisarFranja(franjaBien, tabBien).length, 'prueba · 3b · el menú con su orden por papel del aparato, en una sola tabla, pasa');
  ok(revisarFranja(franjaBien.replace('if (/iPad/.test(ua) ||', 'if (innerWidth >= 700 ||'), tabBien).some((e) => /ancho/.test(e)), 'prueba · 3b · decidir el papel por el ancho falla');
  ok(revisarFranja(franjaBien, tabBien.replace('calle: ["musica", "nav", "cocina", "lectura"]', 'calle: ["musica", "nav", "cocina"]')).some((e) => /mismas apps/.test(e)), 'prueba · 3b · esconder una app solo en el teléfono falla');
  ok(revisarFranja(franjaBien.replace('</button></div>', '</button><button data-app="musica"></button></div>'), tabBien).some((e) => /tabla única/.test(e)), 'prueba · 3b · un botón de app escrito en el HTML (otra lista) falla');
  ok(revisarFranja(franjaBien, tabBien.replace('casa: ["cocina", "musica"', 'casa: ["musica", "cocina"')).some((e) => /Cocina, Música y Lectura/.test(e)), 'prueba · 3b · otro orden en casa falla');
  const tabCam = '\n  var APPS = {\n    cocina: {}, musica: {}, camara: {}, lectura: {}, nav: {}\n  };\n  var ORDEN_MENU = {\n    casa: ["cocina", "musica", "camara", "lectura", "nav"],\n    calle: ["musica", "camara", "nav", "cocina", "lectura"]\n  };\n';
  ok(!revisarFranja(franjaBien, tabCam).length, 'prueba · 3b · la Cámara justo después de Música (casa y calle) pasa');
  ok(revisarFranja(franjaBien, tabCam.replace('calle: ["musica", "camara", "nav"', 'calle: ["musica", "nav", "camara"')).some((e) => /Cámara va justo después de Música/.test(e)), 'prueba · 3b · la Cámara lejos de Música en el teléfono falla');
  ok(revisarFranja(franjaBien, tabCam.replace('casa: ["cocina", "musica", "camara", "lectura"', 'casa: ["cocina", "musica", "lectura", "camara"')).some((e) => /Cámara va justo después de Música/.test(e)), 'prueba · 3b · la Cámara lejos de Música en el iPad falla');
  if (fallo) process.exit(1); console.log('Todo bien.'); process.exit(0);
}

const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const INI = leer('alma/inicio.html'), NAV = leer('js/sa-nav.js'), TAB = leer('js/alma-tablero.js');
const errores = revisarPagina(INI, NAV, PERMITIDOS);
errores.forEach((e) => console.log('::error::' + e));
ok(!errores.length, '1-2 · alma/inicio.html y js/sa-nav.js: ninguna regla ni rama por tamaño de pantalla mueve, esconde o cambia una pieza del inicio o de la barra (' + PERMITIDOS.length + ' permitidas con su motivo)');
const vivos = PERMITIDOS.filter((p) => !(p.archivo === 'js/sa-nav.js' ? NAV : INI).split('\n').some((l) => p.linea.test(l)));
ok(!vivos.length, '2 · cada permitido sigue en su archivo (si se fue, quítalo de PERMITIDOS)' + (vivos.length ? ': ' + vivos.map((p) => p.motivo.slice(0, 40)).join(' | ') : ''));
const ba = revisarBarra(INI);
ok(ba.ok, '3 · la barra: el menú único (el Tablero primero y las apps) · el Centro de mando, y ningún botón suelto de un solo tamaño (hoy: ' + ba.ids.join(' · ') + ')');
const ef = revisarFranja(INI, TAB);
ef.forEach((e) => console.log('::error::alma/inicio.html: ' + e));
ok(!ef.length, '3b · el orden del menú sale del papel del aparato (calle: el teléfono · casa: el iPad y la computadora), nunca del ancho, en una sola tabla (ORDEN_MENU de js/alma-tablero.js); las mismas apps en los dos');
ok(!/lado-riel|\briel-[id]\b|en-riel/.test(INI), '3 · sin rieles de vidrio en el inicio (la Carpeta, el Navegador y los botones de abajo van en su lugar del teléfono)');
const fn = (INI.match(/\n  function lugares\(\) \{[\s\S]*?\n  \}\n/) || [''])[0];
ok(!!fn, '4 · lugares() está en alma/inicio.html');
if (fn) {
  const tamanos = [[390, 844, 'teléfono'], [820, 1180, 'iPad vertical'], [1180, 820, 'iPad horizontal'], [1440, 900, 'computadora']].map(([W, H, n]) => Object.assign({ n }, lugaresEn(fn, W, H)));
  const base = JSON.stringify(tamanos[0].rel);
  ok(tamanos.every((x) => x.rel) && tamanos.every((x) => JSON.stringify(x.rel) === base),
    '4 · lugares(): cada botón chico queda igual respecto de su ancla en ' + tamanos.map((x) => x.n).join(', ') + (tamanos.every((x) => JSON.stringify(x.rel) === base) ? '' : ' — difieren: ' + tamanos.map((x) => x.n + ' ' + JSON.stringify(x.rel)).join(' | ')));
  ok(tamanos.every((x) => x.L && !('ancha' in x.L) && !('i' in x.L) && !('d' in x.L)), '4 · lugares() no tiene rama de pantalla ancha (ni rieles izquierdo y derecho)');
}
if (fallo) process.exit(1);
console.log('Todo bien.');

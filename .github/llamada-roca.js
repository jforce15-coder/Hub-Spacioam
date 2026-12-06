/* LA PANTALLA DE LA LLAMADA Y LA ROCA (Juan, 4-dic-2026: «la caja de los subtítulos, cuando va incrementando el número
   de filas, se sobrepone en Alma. Nunca debe ni siquiera tocar Alma… ponerle un espacio fijo», «el texto de te escucho
   sigue apareciendo aún con la caja de subtítulos», «cuando iniciamos la llamada, los ojos se esconden y aparece el
   sparkle… la única vez que va a aparecer el icono del sparkle es en el estado 2, el botón roca en modo menú, como una X…
   iniciar la llamada no debe interrumpir lo que se está mostrando ya en el botón roca»). Revisa, sin navegador y en segundos:
   1. El destello solo es la ✕ del menú: su trazo (ROCA.destello) sale solo en SPARK y SPARK solo en la ✕ del botón
      (san-g-x, el estado 2); ninguna piedra (piedraHTML) lo lleva, nada lo muestra cuando Alma hace algo y ninguna página
      ni script usa la clase san-st-dest.
   2. Los subtítulos nunca tocan la roca (rocaSubZona): en 390×844, 375×667, 430×932 y los iPad, el espacio empieza debajo
      de la roca más grande que puede ponerse, calculada aquí aparte desde los tokens (el borde de su halo con la voz al
      tope, el bamboleo, el gesto que más la estira y flotando con toda la energía); cabe al menos un renglón y los botones
      caben en la pantalla.
   3. El espacio es fijo: la clase san-sub pone lo de debajo de la roca en --san-pie (gana a la página), el estado y los
      subtítulos comparten una sola fila de --san-sub-alto, la caja no pasa de ahí (overflow oculto, el renglón nuevo
      abajo y el viejo se desvanece) y subLugar corre en cada cuadro de la piedra.
   4. «Te escucho» (o «Alma habla») y los subtítulos nunca a la vez.
   5. Iniciar la llamada no cambia la cara (rocaCaraDespierta): la llamada sola nunca trae ni quita la cara; un comando
      (el chat, el menú, tocarla) sí abre los ojos; en la llamada los ojos se expresan con ROCA.cara.llamada, solo los ojos
      (sin color, sin marcas) y a medias.
   La parte con navegador (abre el inicio, llama, pone subtítulos de 1, 3 y 6 renglones mientras la roca late con la voz y
   mide; la cara antes y al iniciar) es .github/llamada-roca-navegador.js: tarda, la corren los bots al unir.
   node .github/llamada-roca.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m, f) => { if (c) console.log('✓ ' + m); else { console.log('::error file=' + (f || 'js/sa-nav.js') + '::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const NAV = leer('js/sa-nav.js'), T = JSON.parse(leer('ds/tokens/roca.json'));
function fuente(nombre) {
  const i = NAV.indexOf('function ' + nombre + '(');
  if (i < 0 || NAV.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;
  let j = NAV.indexOf('{', i), n = 0, k = j;
  for (; k < NAV.length; k++) { if (NAV[k] === '{') n++; else if (NAV[k] === '}' && --n === 0) break; }
  return NAV.slice(i, k + 1);
}
/* las reglas de CSS de sa-nav (cada una es una cadena del arreglo CSS) */
const css = NAV.split('\n').filter((l) => /^\s*"(@|\.san-scope|\.san-)/.test(l)).join('\n');

/* 1 · el destello solo en la ✕ del menú */
const usosD = NAV.match(/ROCA\.destello\.d/g) || [];
ok(usosD.length === 1 && /var SPARK = '<svg[^\n]*ROCA\.destello\.d/.test(NAV), '1 · el trazo del destello sale una sola vez, en SPARK (hay ' + usosD.length + ')');
const usosS = (NAV.match(/\+ SPARK \+/g) || []).length;
ok(usosS === 1 && /<span class="san-g san-g-x">' \+ SPARK \+ '/.test(NAV), '1 · SPARK solo es la ✕ del botón (san-g-x, el estado 2 del menú)');
ok(/\[data-mode='close'\] \.san-g-x\{color:#E9826A\}/.test(NAV) && /\[data-mode='close'\] \.san-st-spark/.test(NAV), '1 · en el estado 2 (close) se ve la ✕ y se esconde la cara del botón');
const piedra = fuente('piedraHTML') || '';
ok(/<div class="san-st-spark">' \+ LOGO \+ '<\/div>'/.test(piedra) && !/DEST|destello|SPARK/.test(piedra), '1 · la piedra (piedraHTML) lleva su cara y ningún destello');
ok(!/san-st-dest/.test(NAV) && !/\bvar DEST\b/.test(NAV), '1 · ya no existe el destello de la piedra (san-st-dest)');
ok(!/san-hace[^"\n]*\.san-lg[^{\n]*\{[^}\n]*opacity:0/.test(css) && !/san-hace[^"\n]*san-ojo/.test(css), '1 · cuando Alma hace algo (san-hace) nada esconde el logo ni los ojos');
const otros = [];
(function andar(d) {
  for (const f of fs.readdirSync(path.join(R, d), { withFileTypes: true })) {
    const r = d ? d + '/' + f.name : f.name;
    if (/^(\.|node_modules|apps-script|tools|pruebas)/.test(f.name) || /^\.github/.test(r)) continue;
    if (f.isDirectory()) andar(r); else if (/\.(html|js|css)$/.test(f.name) && r !== 'js/sa-nav.js' && /san-st-dest/.test(fs.readFileSync(path.join(R, r), 'utf8'))) otros.push(r);
  }
})('');
ok(!otros.length, '1 · ninguna página ni script pinta el destello en la roca (san-st-dest)' + (otros.length ? ': ' + otros.join(', ') : ''));

/* 2 · los subtítulos nunca tocan la roca */
const fz = fuente('rocaSubZona'), ff = fuente('rocaFlotePx'), mS = NAV.match(/var SUB = (\{[^}]*\})/);
ok(!!(fz && ff && mS), '2 · rocaSubZona, rocaFlotePx y SUB existen una sola vez');
if (fz && ff && mS) {
  const zona = new Function(ff + ';' + fz + '; return rocaSubZona;')(), SUB = new Function('return ' + mS[1])();
  /* la roca más grande, calculada aquí aparte */
  const G = T.gelatina, GS = T.gestos, A = T.halo.anillo, EN = T.viajes.energia;
  const est = Math.max(0, ...Object.values(GS).filter((g) => g && typeof g === 'object').map((g) => +g.estira || 0));
  const baja = Math.max(0, ...Object.values(GS).filter((g) => g && typeof g === 'object').map((g) => +g.baja || 0));
  const PANT = [[390, 844, 47, 34], [375, 667, 20, 0], [430, 932, 59, 34], [820, 1180, 24, 20], [1024, 1366, 24, 20], [744, 1133, 24, 20]];
  for (const [W, H, st, sb] of PANT) {
    const TI = T.tamanos.inicio, c = { x: W * T.anclas.inicio[0], y: H * T.anclas.inicio[1], s: Math.min(W * TI.ancho, H * TI.alto, TI.max) };
    const Ar = { l: 0, t: st, r: W, b: H - sb }, z = zona(c, Ar, T, SUB);
    const rMax = (c.s / 2) * (1 + A.afuera + A.banda) * (1 + T.pulso.llamada + G.tope) * (1 + G.bamboleo_max) * (1 + est);
    const abajo = c.y + rMax + Math.max(EN.flote_px[3], c.s * EN.flote_pct[3]) + baja * c.s / 190;
    ok(z.pie >= abajo + 8, `2 · ${W}×${H}: los subtítulos empiezan en ${z.pie} px, debajo de la roca más grande (${Math.round(abajo)} px) con aire`);
    ok(z.alto >= 39 && z.pie + z.alto + SUB.hueco + SUB.botones <= Ar.b, `2 · ${W}×${H}: caben ${z.alto} px de subtítulos (al menos un renglón) y los botones dentro de la pantalla`);
    ok(z.alto <= SUB.max, `2 · ${W}×${H}: el espacio tiene alto máximo (${z.alto} ≤ ${SUB.max})`);
  }
  ok(SUB.max >= 86, '2 · el espacio grande da para los dos renglones del karaoke (' + SUB.max + ' px)');
}

/* 3 · el espacio es fijo */
const sub = (sel) => new RegExp('"\\.san-scope \\.san-ov\\.san-sub ' + sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}').exec(css);
const ui = sub('.san-ov-ui'), cap = sub('.san-ov-cap'), kar = sub('.san-ov-cap.kar');
ok(!!ui && /top:var\(--san-pie\)!important/.test(ui[1]) && /bottom:auto!important/.test(ui[1]) && /display:grid!important/.test(ui[1]) && /grid-template-rows:var\(--san-sub-alto\) auto/.test(ui[1]),
  '3 · en la llamada, lo de debajo de la roca empieza en --san-pie (gana a la página) con una fila fija de --san-sub-alto');
ok(/\.san-sub \.san-ov-st,\.san-scope \.san-ov\.san-sub \.san-ov-cap\{grid-area:1\/1/.test(css), '3 · el estado y los subtítulos comparten esa misma fila');
ok(!!cap && /max-height:100%/.test(cap[1]) && /overflow:hidden/.test(cap[1]) && /min-height:0!important/.test(cap[1]), '3 · la caja nunca pasa de su espacio (alto máximo, lo que sobra se oculta)');
ok(!!kar && /justify-content:flex-end/.test(kar[1]) && /\.san-sub \.san-ov-cap\.kar>\*\{flex:none\}/.test(css) && /\.san-sub \.san-ov-cap\.kar \.ka\{[^}]*mask-image/.test(css), '3 · el renglón nuevo queda abajo; si no cabe, se recorre hacia arriba y el viejo se desvanece');
ok(/function stoneRender\(\) \{\s*caraPinta\(\); subLugar\(\);/.test(NAV) && /function subLugar\(\)[\s\S]{0,700}rocaSubZona\(c, areaSegura\(\), ROCA, SUB\)/.test(NAV) && /classList\.toggle\("san-sub", !!z\)/.test(NAV),
  '3 · subLugar acomoda el espacio en cada cuadro de la piedra (solo con la roca grande al centro en la llamada)');

/* 4 · el estado y los subtítulos nunca a la vez */
ok(/\.san-ov-ui:has\(>\.san-ov-cap:not\(:empty\)\)>\.san-ov-st\{display:none\}/.test(css), '4 · con subtítulos, «Te escucho» / «Alma habla» se va');

/* 4b · el cuadro de subtítulos es un botón de vidrio más (Juan, 4-dic-2026: «las mismas características que tienen los
   botones como el botón de mute… diseño, brillos, color… y en el tema físico y de motions»): el fondo, el esmerilado y el
   filo de luz de .ajustes (alma/inicio.html) son los mismos, y lleva la física de vidrio (js/alma-fisica.js) */
{
  const INI = leer('alma/inicio.html'), aj = /\n  \.ajustes \{([^}]*)\}/.exec(INI), kc = /"\.san-scope \.san-ov-cap\.kar\{([^}]*)\}/.exec(css);
  const prop = (txt, p) => { const m = new RegExp('(?:^|[;\\s])' + p + ':\\s*([^;]+)').exec(txt || ''); return m ? m[1].replace(/\s+/g, ' ').trim() : null; };
  ['background', 'backdrop-filter', 'box-shadow'].forEach((p) => ok(!!aj && !!kc && prop(aj[1], p) && prop(aj[1], p) === prop(kc[1], p),
    '4b · el cuadro de subtítulos lleva el mismo ' + p + ' que los botones de vidrio (.ajustes: ' + (aj ? prop(aj[1], p) : '?') + '); cambia los dos juntos'));
  ok(/class="san-ov-cap" data-fisica="bloque" data-material="vidrio"/.test(NAV), '4b · el cuadro de subtítulos flota, pesa y cae como los botones de vidrio (data-fisica="bloque" data-material="vidrio")');
  const cb = /"\.san-scope \.san-ov-cap\{([^}]*)\}/.exec(css);
  ok(!!cb && !/transition:[^;]*scale/.test(cb[1]), '4b · sin transición de scale en el cuadro: la física escribe scale en cada cuadro (con transición se arrastra)');
}

/* 5 · la cara al iniciar la llamada */
const fd = fuente('rocaCaraDespierta'), fe = fuente('rocaCaraLlamadaEx');
ok(!!(fd && fe), '5 · rocaCaraDespierta y rocaCaraLlamadaEx existen una sola vez');
if (fd && fe) {
  const desp = new Function(fd + '; return rocaCaraDespierta;')(), ex = new Function(fe + '; return rocaCaraLlamadaEx;')();
  ['logo', 'forma', 'saludo', 'se_va', 'lisa'].forEach((f) => ok(desp(f, 'llamada') === 'nada', '5 · iniciar la llamada con la cara en «' + f + '» no la cambia'));
  ok(desp('cara', 'llamada') === 'sigue', '5 · con ojos, la llamada los deja (no se van mientras hablas)');
  ok(desp('lisa', 'comando') === 'abre' && desp('se_va', 'comando') === 'abre', '5 · un comando (el chat, el menú, tocarla) sí abre los ojos («Alma vuelve»)');
  const LL = T.cara.llamada;
  ok(!!LL && (LL.habla === null || !!T.cara.expresiones[LL.habla]) && (LL.escucha === null || !!T.cara.expresiones[LL.escucha]) && LL.k > 0 && LL.k <= 1, '5 · roca.json → cara.llamada: las expresiones existen y k va de 0 a 1', 'ds/tokens/roca.json');
  ok(ex(true, T.cara) === LL.habla && ex(false, T.cara) === LL.escucha, '5 · en la llamada los ojos se expresan al hablar y al escuchar');
}
ok(/if \(activo\) caraDespierta\(now, caraMotivo\(\)\)/.test(NAV) && /function caraMotivo\(\) \{ return AL\.chat \|\| stoneDrag \|\| st\.S === 3 \|\| st\.S === 4 \? "comando" : "llamada"; \}/.test(NAV),
  '5 · caraPinta le dice a la cara qué activó a Alma (la llamada sola o un comando)');
ok(/, q = rocaCaraDespierta\(p \? p\.fase : "", motivo\)/.test(fuente('caraDespierta') || ''), '5 · caraDespierta decide con rocaCaraDespierta');
ok(/CA\.ex = \{ nombre: n, t0: now, dura: Infinity, llamada: true, solo: true/.test(NAV) && /var x = p\.ex, X = x && !x\.solo && CT\.expresiones/.test(NAV), '5 · la expresión de la llamada es solo de ojos: sin color ni marcas');
ok(/caraTf\(\) \{\s*var p = CA\.pose; if \(!p \|\| !\(AL\.esc && !AL\.on\)\) return ""/.test(NAV), '5 · en la llamada la cara no mueve el cuerpo de la roca');

if (fallo) { console.log('La pantalla de la llamada: revisa los ::error de arriba (Juan, 4-dic-2026).'); process.exit(1); }
console.log('La pantalla de la llamada: la caja del karaoke en su espacio, sin destello en la roca y la cara sigue igual.');

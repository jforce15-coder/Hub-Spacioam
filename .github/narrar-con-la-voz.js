/* Narrar con la voz que suena (Juan, 8-dic-2026: «el botón roca empieza a tener movimiento antes de que empiece a salir la
   voz […] Siempre tiene que estar sincronizado con la voz, no con la lectura del texto. Eso es una regla esencial»).
   Decisión 019 (docs/decisiones/019-narrar-con-la-voz.md). Revisa, sin navegador:
   1. UNA pieza narra: SAPrueba.narrar (js/sa-prueba.js, narrador + sonar). La roca habla (vozRoca / rocaVoz), las ondas de la
      prueba (clase «habla») y o.empieza solo se encienden dentro de empezo_, cuando el audio EMPEZÓ a sonar.
   2. Nadie más hace hablar a una voz local ni escribe lo narrado por su cuenta: speechSynthesis.speak solo en sonar() y en la
      plantilla del banco; nada de SAPrueba.voz.decir (la copia vieja); nada de Promise.all([voz, escribir]); el nivel
      sintético de la roca (vozFuera sintetica) solo en vozRoca.
   3. El banco de prueba resalta la línea cuando suena («empieza» de la prueba u onstart), no cuando la pide.
   4. Simulación: una voz de mentira que tarda 800 ms en sonar → ni la roca ni el texto antes; el texto avanza con las
      palabras y queda entero al fin; la roca se calla al fin. Una voz que no suena → solo el texto, sin roca. Cortada →
      la frase entera al momento. Con duración (la app) → el texto avanza con el tiempo del audio.
   node .github/narrar-con-la-voz.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0;
const ok = (c, m, que) => { if (c) console.log('✓ ' + m); else { console.log('::error file=js/sa-prueba.js::' + m + ' — ' + (que || 'narra con SAPrueba.narrar (js/sa-prueba.js): la roca y el texto se encienden solo cuando la voz empieza a sonar (Decisión 019)')); fallo = 1; } };
const leer = f => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (e) { return ''; } };
function fuente(nombre, src) {
  const i = src.indexOf('function ' + nombre + '(');
  if (i < 0 || src.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;   // una sola
  let j = src.indexOf('{', i), n = 0, k = j;
  for (; k < src.length; k++) { if (src[k] === '{') n++; else if (src[k] === '}' && --n === 0) break; }
  return src.slice(i, k + 1);
}
const cuenta = (s, re) => (s.match(re) || []).length;
const SAP = leer('js/sa-prueba.js');

/* 1 · una pieza */
const NAR = fuente('narrador', SAP), SON = fuente('sonar', SAP), EMP = NAR && fuente('empezo_', NAR), VR = fuente('vozRoca', SAP);
ok(NAR && SON && EMP && VR, '1 · js/sa-prueba.js tiene una sola narrador, sonar, empezo_ y vozRoca');
if (NAR && EMP) {
  ok(cuenta(NAR, /\brocaVoz\(/g) === 1 && cuenta(EMP, /\brocaVoz\(/g) === 1, '1 · la roca habla solo en empezo_ (cuando el audio empezó a sonar)');
  ok(cuenta(NAR, /o\.empieza\(\)/g) === 1 && /o\.empieza\(\)/.test(EMP), '1 · o.empieza (las ondas, «empieza» al banco) solo en empezo_');
  ok(cuenta(NAR, /setInterval\(avanza/g) === 1 && /setInterval\(avanza/.test(EMP), '1 · el texto avanza solo desde empezo_');
  ok(cuenta(SAP, /\bvozRoca\(/g) === 2, '1 · vozRoca se llama solo desde el narrador (rocaVoz)');
  ok(cuenta(SAP, /\bsonar\(/g) === 3, '1 · sonar (la voz local) solo la usa el narrador');
  ok(/narrar: narrar/.test(SAP) && !/\bdecir\s*:\s*function/.test(SAP), '1 · SAPrueba.narrar es la puerta; la voz ya no tiene decir');
}
const habla = SAP.split('\n').filter(l => /classList\.add\("habla"\)/.test(l));
ok(habla.length >= 2 && habla.every(l => /empieza: function \(\) \{[^}]*classList\.add\("habla"\)/.test(l)), '1 · las ondas de la prueba (habla) se encienden en empieza, no al pedir la voz');
ok(/que: "empieza", id: idf/.test(SAP) && /que: "hola", ok: true, voces: VOCES, empieza: true/.test(SAP), '1 · la página del banco recibe «empieza» cuando suena');
ok(/eventos: \["empieza", "va"\]/.test(SAP) && /e\.tipo !== "empieza" && e\.tipo !== "va"/.test(SAP), '1 · la app avisa «empieza» y «va» sin cerrar la espera');

/* 2 · nadie más */
const archivos = [];
const ver = (dir, re) => { let l = []; try { l = fs.readdirSync(path.join(R, dir)); } catch (e) {} l.forEach(f => { if (re.test(f)) archivos.push(path.posix.join(dir, f)); }); };
ver('js', /\.js$/); ver('alma', /\.html$/); ver('.', /\.html$/); ver('docs/plantillas', /\.html$/); ver('apps-script', /\.html$/);
for (const f of archivos) {
  const s = leer(f);
  if (f !== 'js/sa-prueba.js' && f !== 'docs/plantillas/banco-prueba.html') ok(!/speechSynthesis\.speak/.test(s), '2 · ' + f + ' no hace hablar a la voz del navegador por su cuenta');
  ok(!/SAPrueba(\s*&&\s*SAPrueba)?\.voz\.decir|SAPrueba\.voz;[\s\S]{0,80}\.decir\(/.test(s), '2 · ' + f + ' no usa SAPrueba.voz.decir (la copia vieja)');
  ok(!/Promise\.all\(\[[^\]]*\b(decir|narrar|habla|sonar)\b[^\]]*\bescrib/.test(s) && !/Promise\.all\(\[[^\]]*\bescrib[^\]]*\b(decir|narrar|habla|sonar)\b/.test(s), '2 · ' + f + ' no escribe lo narrado a la par de pedir la voz (Promise.all([voz, escribir]))');
  if (f !== 'js/sa-prueba.js') ok(!/vozFuera\([^)]*sintetica/.test(s), '2 · ' + f + ' no mueve la roca con un nivel inventado');
}
ok(cuenta(SAP, /vozFuera\([^)]*sintetica/g) === 2 && cuenta(VR || '', /vozFuera\([^)]*sintetica/g) === 2, '2 · el nivel inventado de la roca solo en vozRoca');
const PIE = leer('js/alma-piensa.js');
ok(!PIE || /SAPrueba\.narrar/.test(PIE), '2 · Lo que pienso narra con SAPrueba.narrar');

/* 3 · el banco */
const B = leer('docs/plantillas/banco-prueba.html');
ok(/m\.que === 'empieza'/.test(B) && /u\.onstart = alEmpezar/.test(B), '3 · el banco sabe cuándo empieza a sonar (empieza de la prueba u onstart)', 'docs/plantillas/banco-prueba.html: resalta la línea en alEmpezar');
ok(/decir\(l\[i\]\[0\], l\[i\]\[1\], function \(\) \{ if \(mio === E\.token\) resaltar\(i\); \}\)/.test(B) && cuenta(B, /\bresaltar\(i\);/g) === 1, '3 · el banco resalta la línea cuando suena, no cuando la pide', 'docs/plantillas/banco-prueba.html');

/* 4 · la simulación */
if (!NAR) { console.log('Narrar con la voz: FALLA.'); process.exit(1); }
const NARRA = (() => { const m = SAP.match(/var NARRA = (\{[\s\S]*?\});/); return m ? Function('return ' + m[1])() : null; })();
ok(NARRA && NARRA.sin_voz_ms > 0 && NARRA.cada_ms > 0, '4 · los tiempos del narrador son tokens (NARRA)');
const narrador = Function('return ' + NAR)();
const T0 = Date.now(), ahora = () => Date.now() - T0;
const TX = 'Hola Juan, ya revisé el calendario y quedó en orden.';
function caso(nombre, voz, opc) {
  const r = { roca: [], calla: [], texto: [], empieza: [], fin: 0 }, t0 = Date.now(), t = () => Date.now() - t0;
  const N = narrador((tx, q, ev) => voz(tx, ev, t), () => { r.roca.push(t()); return () => r.calla.push(t()); }, NARRA, () => Date.now());
  const p = N.narrar(TX, Object.assign({ quien: 'alma', escribir: (x, fin) => r.texto.push([t(), x, fin]), empieza: () => r.empieza.push(t()) }, opc || {}));
  if (opc && opc.cortarA) setTimeout(() => { N.cortar(); voz.corta && voz.corta(); }, opc.cortarA);
  return p.then(x => { r.fin = t(); r.res = x; r.nombre = nombre; return r; });
}
const espera = ms => new Promise(ok => setTimeout(ok, ms));
/* la voz del navegador: tarda 800 ms en sonar, una palabra cada 90 ms */
const lenta = (tx, ev) => { ev.espera(NARRA.sin_voz_ms); return espera(800).then(() => { ev.empieza({}); const pal = tx.split(' '); let ci = 0, i = 0;
  return new Promise(fin => { (function paso() { if (i >= pal.length) return setTimeout(fin, 90); ev.va(ci); ci += pal[i].length + 1; i++; setTimeout(paso, 90); })(); }); }); };
/* la de la app: arma el audio 800 ms y suena 600 ms (con su duración, sin palabras) */
const app = (tx, ev) => { ev.espera(NARRA.sin_voz_ms); return espera(800).then(() => { ev.empieza({ duracion: 0.6 }); return espera(600); }); };
/* una voz que nunca suena */
const muda = (tx, ev) => { ev.espera(200); return espera(400); };
/* cortada a media frase */
let suelta = null; const cortable = (tx, ev) => { ev.espera(NARRA.sin_voz_ms); return espera(300).then(() => { ev.empieza({}); return new Promise(f => { suelta = f; }); }); };
cortable.corta = () => suelta && suelta();
const TITULO = 'Revisé el calendario';
Promise.all([caso('lenta', lenta), caso('app', app), caso('muda', muda), caso('cortada', cortable, { cortarA: 500 }), caso('entera', lenta, { entero: true }), caso('titulo', lenta, { texto: TITULO })]).then(([a, b, c, d, e, f]) => {
  const conTexto = r => r.texto.filter(x => x[1].length > 0);
  ok(a.roca.length === 1 && a.roca[0] >= 790, '4 · voz que tarda 800 ms: la roca no se mueve antes (' + a.roca[0] + ' ms)');
  ok(a.empieza.length === 1 && a.empieza[0] >= 790, '4 · voz que tarda 800 ms: las ondas tampoco (' + a.empieza[0] + ' ms)');
  ok(conTexto(a).length && conTexto(a)[0][0] >= 790, '4 · voz que tarda 800 ms: el texto no se escribe antes (' + (conTexto(a)[0] || [])[0] + ' ms)');
  const mitad = conTexto(a).filter(x => x[0] >= 1000 && x[0] <= 1300), pasos = new Set(conTexto(a).map(x => x[1].length)).size;
  ok(mitad.length && mitad.every(x => x[1].length < TX.length) && pasos >= 5, '4 · el texto avanza palabra por palabra con la voz, no todo de golpe (' + pasos + ' pasos)');
  ok(a.texto.length && a.texto[a.texto.length - 1][1] === TX && a.texto[a.texto.length - 1][2] === true, '4 · al fin real queda la frase entera');
  ok(a.calla.length === 1 && a.calla[0] >= a.fin - 30, '4 · la roca se calla con el fin real de la voz');
  ok(b.roca[0] >= 790 && conTexto(b)[0][0] >= 790, '4 · la voz de la app (arma el audio 800 ms): ni roca ni texto antes');
  const bMedio = conTexto(b).filter(x => x[0] >= 1000 && x[0] <= 1200).pop();
  ok(bMedio && bMedio[1].length > TX.length * 0.2 && bMedio[1].length < TX.length * 0.8, '4 · con la duración del audio, el texto va al paso del audio (' + (bMedio ? bMedio[1].length : '-') + ' de ' + TX.length + ')');
  ok(c.roca.length === 0 && c.empieza.length === 0, '4 · una voz que no suena: la roca no habla');
  ok(conTexto(c).length && conTexto(c)[0][1] === TX && conTexto(c)[0][0] < 400, '4 · una voz que no suena: queda solo el texto, entero');
  ok(c.res && c.res.sono === false && c.fin >= 400 + NARRA.lectura_min_ms - 30, '4 · una voz que no suena: la frase dura lo que tarda en leerse');
  ok(d.texto.length && d.texto[d.texto.length - 1][1] === TX && d.fin < 560 && d.calla.length === 1, '4 · cortada: la frase entera al momento y la roca se calla');
  ok(conTexto(e).length && conTexto(e)[0][1] === TX && conTexto(e)[0][0] >= 790, '4 · con reducir movimiento (entero): la frase de una vez, cuando suena');
  ok(conTexto(f).length && conTexto(f)[0][0] >= 790 && conTexto(f).every(x => TITULO.startsWith(x[1])) && f.texto[f.texto.length - 1][1] === TITULO && new Set(conTexto(f).map(x => x[1])).size >= 3, '4 · un título distinto de lo dicho (los pasos de Lo que pienso) se escribe al paso de la voz');
  console.log(fallo ? 'Narrar con la voz: FALLA.' : 'Narrar con la voz: OK.');
  process.exit(fallo);
});

/* El anillo no se traga el toque de un pulgar y su pausa no queda pegada (guardia, 11-dic-2026, #1550).
   En una llamada desde el iPhone, los toques de Juan en un prototipo se tomaban como del anillo: un pulgar apoyado de lleno
   mide 60-70 px de ancho y la firma aceptaba 60. La página se tragaba el toque y cada uno alternaba la pausa del micrófono,
   que quedó pegada y la llamada murió sola. Decisión 032 (docs/decisiones/032-firma-del-anillo-y-pausa-con-limite.md).
   Revisa (sin navegador):
   1. anilloFirma(e, p) de js/sa-nav.js: un pulgar de 62, 70 o 79 px no es anillo; el anillo (93 px) sí; un dedo con ancho
      que cae en el punto aprendido no es anillo; un toque sin ancho en el punto sí; el ratón nunca.
   2. La pausa del anillo solo pasa por anilloPausa, que tiene límite (setTimeout con RING_PAUSA_MS <= 60 s), y almaEnd
      limpia su temporizador.
   3. pointerdown usa anilloFirma(e, anilloPunto()) y ya no existe anilloInicio.
   4. alma/inicio.html manda el motivo de la pausa a la app (para el registro).
   node .github/anillo-toque.js [raíz]      node .github/anillo-toque.js --prueba   (los casos que debe atrapar) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const PRUEBA = process.argv.includes('--prueba');
const R = process.argv.slice(2).find((a) => !a.startsWith('--')) || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

const P = { x: 100, y: 500 };
const CASOS = [
  ['pulgar 62 px fuera del punto', { pointerType: 'touch', width: 62, clientX: 300, clientY: 300 }, P, ''],
  ['pulgar 70 px', { pointerType: 'touch', width: 70, clientX: 300, clientY: 300 }, P, ''],
  ['pulgar 79 px', { pointerType: 'touch', width: 79, clientX: 300, clientY: 300 }, P, ''],
  ['anillo 93 px', { pointerType: 'touch', width: 93, clientX: 300, clientY: 300 }, P, 'ancho 93 px'],
  ['dedo 24 px justo en el punto aprendido', { pointerType: 'touch', width: 24, clientX: 100, clientY: 500 }, P, ''],
  ['sin ancho en el punto aprendido', { pointerType: 'touch', width: 0, clientX: 100.5, clientY: 520 }, P, 'punto aprendido'],
  ['sin ancho lejos del punto', { pointerType: 'touch', width: 0, clientX: 160, clientY: 500 }, P, ''],
  ['ratón de 93 px', { pointerType: 'mouse', width: 93, clientX: 300, clientY: 300 }, P, ''],
  ['sin punto aprendido y sin ancho', { pointerType: 'touch', width: 0, clientX: 100, clientY: 500 }, null, '']
];

function cuerpo(nav, nombre) {
  const m = new RegExp('\\n  function ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}\\n').exec(nav);
  return m ? m[0] : '';
}

function revisar(nav, inicio, decir) {
  const err = [];
  const cte = /\n  var RING_ANCHO = [^\n]*;\n/.exec(nav);
  const firma = cuerpo(nav, 'anilloFirma');
  if (!cte || !firma) err.push('js/sa-nav.js: falta «var RING_ANCHO = …;» o «function anilloFirma(e, p)» (la firma del anillo vive en una sola función; Decisión 032)');
  else {
    CASOS.forEach(([n, e, p, esp]) => {
      let r; try { const cx = {}; vm.runInNewContext(cte[0] + firma + '\nthis.r = anilloFirma(' + JSON.stringify(e) + ', ' + JSON.stringify(p) + ');', cx); r = cx.r; } catch (x) { r = 'error: ' + x.message; }
      if (r !== esp) err.push('anilloFirma(): ' + n + ' debe dar «' + esp + '» (salió «' + r + '»): un pulgar (hasta 79 px) o un dedo con ancho nunca es el anillo; el anillo mide ~93 px. No bajes RING_ANCHO de 80');
      else if (decir) decir('caso · ' + n + ' → «' + esp + '»');
    });
    const ra = /RING_PAUSA_MS = (\d+)/.exec(cte[0]);
    if (!ra || +ra[1] > 60000) err.push('js/sa-nav.js: RING_PAUSA_MS debe existir y ser 60000 o menos: la pausa del anillo siempre se abre sola');
  }
  const acc = cuerpo(nav, 'anilloAccion');
  if (/AL\.mudo = !AL\.mudo/.test(acc) || !/anilloPausa\(/.test(acc)) err.push('js/sa-nav.js: anilloAccion() pausa el micrófono solo con anilloPausa(…), nunca con «AL.mudo = !AL.mudo» (sin límite, la pausa queda pegada)');
  const pau = cuerpo(nav, 'anilloPausa');
  if (!/setTimeout/.test(pau) || !/RING_PAUSA_MS/.test(pau)) err.push('js/sa-nav.js: anilloPausa() debe abrir el micrófono sola con setTimeout(…, RING_PAUSA_MS)');
  const fin = /\n  function almaEnd\(remote\) \{\n[\s\S]{0,400}/.exec(nav), cierra = /\n  function llamadaCierra\(\) \{\n[\s\S]{0,300}/.exec(nav);   // el cierre común (Decisión 135)
  const limpia = fin && (/clearTimeout\(RING\.pausaT\)/.test(fin[0]) || (/^\n  function almaEnd\(remote\) \{\n    llamadaCierra\(\);/.test(fin[0]) && cierra && /clearTimeout\(RING\.pausaT\)/.test(cierra[0])));
  if (!limpia) err.push('js/sa-nav.js: almaEnd() debe empezar limpiando la pausa del anillo («clearTimeout(RING.pausaT)»): un temporizador viejo no toca otra llamada');
  if (!/anilloFirma\(e, anilloPunto\(\)\)/.test(nav)) err.push('js/sa-nav.js: el pointerdown del anillo decide con «anilloFirma(e, anilloPunto())» (una sola firma)');
  if (/function anilloInicio/.test(nav)) err.push('js/sa-nav.js: anilloInicio volvió; el punto aprendido vive en anilloFirma (solo sin ancho de dedo)');
  if (!/mute: function \(on, motivo\) \{[^\n]*motivo:/.test(inicio)) err.push('alma/inicio.html: el adaptador mute de la voz nativa debe mandar «motivo» a la app (el registro dice qué puso la pausa)');
  return err;
}

const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const nav = leer('js/sa-nav.js'), inicio = leer('alma/inicio.html');

if (PRUEBA) {
  ok(!revisar(nav, inicio).length, 'prueba · el código de hoy pasa');
  ok(revisar(nav.replace(/RING_ANCHO = \d+/, 'RING_ANCHO = 60'), inicio).some((e) => /pulgar 62/.test(e)), 'prueba · bajar RING_ANCHO a 60 falla');
  const acc = cuerpo(nav, 'anilloAccion');
  ok(revisar(nav.replace(acc, acc.replace(/anilloPausa\([^;]*;/, 'AL.mudo = !AL.mudo;')), inicio).some((e) => /anilloAccion/.test(e)), 'prueba · volver a «AL.mudo = !AL.mudo» falla');
  const pau = cuerpo(nav, 'anilloPausa');
  ok(revisar(nav.replace(pau, pau.replace(/setTimeout/g, 'noTimeout')), inicio).some((e) => /anilloPausa/.test(e)), 'prueba · quitar el setTimeout de la pausa falla');
  ok(revisar(nav, inicio.replace(/mute: function \(on, motivo\)/, 'mute: function (on)')).some((e) => /motivo/.test(e)), 'prueba · no mandar el motivo a la app falla');
  if (fallo) process.exit(1); console.log('Todo bien.'); process.exit(0);
}

const e = revisar(nav, inicio, (m) => console.log('✓ ' + m));
e.forEach((x) => console.log('::error::' + x));
ok(!e.length, 'el anillo no se traga el toque de un pulgar y su pausa siempre se abre sola (Decisión 032)');
if (fallo) process.exit(1);
console.log('Todo bien.');

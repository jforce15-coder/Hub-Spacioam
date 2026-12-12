/* El estilo clay de los mapas (Juan, 7-dic-2026, con el video de referencia; ratificado 12-dic-2026; Decisión 042
   (docs/decisiones/042-mapas-estilo-clay.md)), con Drive de mentira. Revisa:
   1. una sola fuente: ds/tokens/mapa.json → tools/mapa-generar.js escribe mapa.css, apps-script/mapaclay.js y el bloque
      MAPA de la plantilla y de las páginas; nada está viejo; la calle es la base 5 % más honda y las líneas, 16 % hacia blanco;
   2. la plantilla docs/plantillas/banco-mapa.html: una sola pantalla, data-estilo-mapa="clay", sin nada de fuera, un solo
      bucle de animación, los colores de WebGL leídos de --mapa-* (ningún color de ciudad escrito a mano) y
      prueba_visual_subir la acepta;
   3. la herramienta se niega: un banco con un mapa plano beige, uno que dice clay pero cambia un valor, uno sin
      data-estilo-mapa; y el error dice qué hacer (banco-mapa.html, data-sin-mapa). Lo que no es un mapa pasa («Modo calle»,
      data-sin-mapa, la plantilla general);
   4. las páginas del Hub con mapa (la tarjeta del inicio y la hoja de Tu día) llevan el bloque y pintan el mapa de Google
      con var(--mapa-filtro-google) y sus colores con var(--mapa-…).
   node .github/mapa-clay.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = path.resolve(process.argv[2] || path.join(__dirname, '..', 'apps-script'));
const RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');

/* 1 · Una sola fuente */
const gen = require(path.join(RAIZ, 'tools', 'mapa-generar.js'));
const t = gen.tokens(path.join(RAIZ, 'ds', 'tokens', 'mapa.json')), v = gen.variables(t);
ok(v['--mapa-base'] === '#2E2D2C' && v['--mapa-fondo'] === '#F2F1EF' && v['--mapa-spec'] === '0.16' && v['--mapa-rim'] === '0.12', '1 · el tema elegido: negro #2E2D2C sobre #F2F1EF, brillo suave (spec 0.16, rim 0.12)');
ok(v['--mapa-calle'] === '#2C2B2A' && v['--mapa-linea'] === '#4F4F4E', '1 · la calle es la base 5 % más honda y las líneas, la base 16 % hacia blanco');
ok(v['--mapa-ruta'] === '#3D6FE0' && v['--mapa-tu'] === '#F8F6F3' && v['--mapa-alma'] === '#E07A5F', '1 · tu ruta azul y tu medio blanco con el coral de Alma');
const css = gen.css(t);
['ds/tokens/mapa.css', 'docs/plantillas/banco-mapa.html', 'alma/inicio.html', 'js/alma-tudia.js'].forEach(f => {
  const s = leer(f); ok(s.indexOf(css) >= 0 || s.indexOf(JSON.stringify(css)) >= 0, '1 · ' + f + ' trae el bloque MAPA al día (si no: node tools/mapa-generar.js)');
});
ok(leer('apps-script/mapaclay.js').indexOf(JSON.stringify(v)) >= 0, '1 · apps-script/mapaclay.js trae MAPA_TOKENS_ al día');

/* 2 · La plantilla */
const PL = leer('docs/plantillas/banco-mapa.html');
ok(/\sdata-una-pantalla\b/.test(PL) && /<meta[^>]+name=["']viewport["']/i.test(PL) && /main\.banco\s*\{[^}]*height:\s*100%/.test(PL), '2 · una sola pantalla (data-una-pantalla, viewport, alto del recuadro)');
ok(/\sdata-estilo-mapa="clay"/.test(PL), '2 · declara data-estilo-mapa="clay"');
ok(!/<script[^>]+src=|<link[^>]+href=["']https?:|src=["']https?:|url\(\s*["']?https?:/i.test(PL), '2 · sin nada de fuera');
ok((PL.match(/requestAnimationFrame\(/g) || []).length <= 3 && /function dibujar\(/.test(PL), '2 · un solo bucle de animación (dibujar)');
const js = (PL.match(/<script>([\s\S]*?)<\/script>/) || [])[1] || '';
ok(/getPropertyValue\('--mapa-' \+ n\)/.test(js) && /function mapaColores\(/.test(js), '2 · los colores de la escena se leen de --mapa-* (mapaColores)');
ok(!/#[0-9A-Fa-f]{6}\b|0x[0-9A-Fa-f]{6}\b/.test(js), '2 · ningún color de la ciudad escrito a mano en el script');

const { armar } = require('./prompts-armados.js');
const a = armar(DIR), ctx = a._ctx, R = c => vm.runInContext(c, ctx);
const archivos = {}; let nId = 0;
Object.assign(ctx, {
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'carpetaPV1234', setProperty: () => {} }) },
  DriveApp: { getFolderById: id => ({ getId: () => id, createFile: (n, h) => { const fid = 'archivo' + (++nId) + 'abcdefgh'; archivos[fid] = h; return { getId: () => fid }; } }), createFolder: () => { throw new Error('no'); } },
  MimeType: { HTML: 'text/html' }, Utilities: Object.assign({}, ctx.Utilities || {}, { formatDate: () => '2026-12-12-1300' }),
  phPvLista_: () => [], phPvRenovar_: () => {}
});
const subir = (nombre, html) => R('pvSubirRobot_')({ nombre, html, nueva: true });
let r = subir('Navegación en estilo clay', PL);
ok(r.ok, '2 · prueba_visual_subir acepta la plantilla del mapa' + (r.ok ? '' : ' (' + r.error + ')'));

/* 3 · La herramienta se niega */
const caja = c => '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><main data-una-pantalla' + c + '</main>';
r = subir('Mandados: llévame a casa', caja('><svg id="mapa" aria-label="Mapa de ejemplo"><rect fill="#EFE8DF"/><path id="ruta" stroke="#B3553E"/></svg>'));
ok(!r.ok && /estilo clay/.test(r.error) && /docs\/plantillas\/banco-mapa\.html/.test(r.error) && /data-sin-mapa/.test(r.error), '3 · un banco con un mapa plano beige no se guarda y el error dice qué hacer');
const conBloque = (bloque, attr) => caja((attr || ' data-estilo-mapa="clay"') + '><style>' + bloque + ' .x{background:var(--mapa-base)}</style><canvas aria-label="La calle en 3D"></canvas>');
ok(subir('Guía de camino', conBloque(css)).ok, '3 · con el bloque MAPA tal cual, data-estilo-mapa="clay" y var(--mapa-…) se guarda');
r = subir('Guía de camino', conBloque(css.replace('--mapa-base: #2E2D2C', '--mapa-base: #EFE8DF')));
ok(!r.ok && /--mapa-base: #EFE8DF/.test(r.error), '3 · si dice clay pero cambia un valor (base beige), no se guarda y dice cuál');
r = subir('Guía de camino', conBloque(css, ' '));
ok(!r.ok && /data-estilo-mapa="clay"/.test(r.error), '3 · sin data-estilo-mapa="clay" no se guarda');
r = subir('Ruta del pedido', caja('><style>' + css + '</style><div data-estilo-mapa="clay"></div>'));
ok(!r.ok && /var\(--mapa-…\)/.test(r.error), '3 · con el bloque pero sin pintar con var(--mapa-…) no se guarda');
r = subir('Tu transporte', caja('><p>Uber</p>'));
ok(!r.ok, '3 · también cuando lo dice la página (Uber) aunque el nombre no');
ok(subir('Modo calle: avisos', caja('><p>En el Modo calle Alma avisa al final.</p>')).ok, '3 · «Modo calle» no es un mapa: pasa');
ok(subir('Avisos en la calle', caja(' data-sin-mapa><p>Lo que oyes en la calle.</p>')).ok, '3 · un banco que solo habla de la calle lo dice con data-sin-mapa y pasa');
ok(subir('Banco de prueba', leer('docs/plantillas/banco-prueba.html')).ok, '3 · la plantilla general (su comentario nombra la calle) pasa');
const pv = fs.readFileSync(path.join(DIR, 'pruebavisual.js'), 'utf8');
ok(/var sinClay = pvMapaSinClay_\(b\.nombre, html\);\s*if \(sinClay\) return \{ ok: false, error: sinClay \};/.test(pv), '3 · prueba_visual_subir pasa todo banco por pvMapaSinClay_ antes de guardarlo');

/* 4 · Las páginas del Hub con mapa */
const ini = leer('alma/inicio.html'), td = leer('js/alma-tudia.js');
ok(/\.tvb-mapa iframe \{[^}]*filter: var\(--mapa-filtro-google\)/.test(ini) && /\.tvb-mapa \{[^}]*var\(--mapa-base\)/.test(ini) && /\.tvb-pin \{[^}]*var\(--mapa-alma\)/.test(ini), '4 · la tarjeta de mapa del inicio: Google en clay y sus colores de --mapa-*');
ok(/\.td-mapa\{[^}]*background:var\(--mapa-base\)/.test(td) && /\.td-mapa iframe\{[^}]*filter:var\(--mapa-filtro-google\)/.test(td) && /stroke:var\(--mapa-ruta\)/.test(td), '4 · la hoja de Tu día: Google en clay y el boceto con tu ruta azul');
process.exitCode = fallo;

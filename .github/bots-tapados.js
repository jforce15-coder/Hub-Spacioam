/* LOS BOTS AVISAN DE UN BOTÓN TAPADO (Hub #1856). pruebas/revisar.mjs espera un rato antes de avisar solo si hay una capa
   bajada por la física o si algo se está desvaneciendo. Esta revisión corre ese mismo revisar() en una página de ejemplo:
   1. tapado siempre por algo opaco → avisa;
   2. tapado por algo opaco y quieto que se va solo a los 2 s → avisa (a una persona también la frena);
   3. tapado por una capa que se desvanece y se va → no avisa;
   4. con una capa bajada (AlmaFisica bajas > 0) que sube a los 5 s → no avisa;
   5. la excusa no es para siempre: una capa medio transparente que se queda, o una capa bajada que sube y deja algo opaco
      encima → avisa; y un botón libre nunca sale.
   node .github/bots-tapados.js  (necesita playwright en pruebas/; CHROMIUM_PATH=<chromium> usa otro navegador) */
const path = require('path'), { pathToFileURL } = require('url');
const P = path.join(__dirname, '..', 'pruebas');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=pruebas/revisar.mjs::' + m); fallo = 1; } };
const B = (id, i) => '<button id="' + id + '" style="top:' + (20 + i * 100) + 'px">' + id + '</button>';
const T = (id, i, css) => '<div class="tapa" id="t-' + id + '" style="top:' + (10 + i * 100) + 'px;' + (css || '') + '"></div>';
const pagina = (cuerpo, js) => '<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0;height:800px}button{position:absolute;left:20px;width:160px;height:60px}' +
  '.tapa{position:absolute;left:10px;width:200px;height:80px;background:#345}@keyframes irse{to{opacity:0}}</style>' + cuerpo + '<script>' + js + '</script>';
const QUITAR = 'function quitar(id, ms) { setTimeout(function () { document.getElementById("t-" + id).remove(); }, ms); }';
(async () => {
  const { chromium } = await import(pathToFileURL(path.join(P, 'node_modules', 'playwright', 'index.mjs')).href);
  const { revisar } = await import(pathToFileURL(path.join(P, 'revisar.mjs')).href);
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const mirar = async (html) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 800 } }); await page.setContent(html);
    const r = await revisar(page, true); await page.close(); return r.tapados.map((x) => (x.match(/^button#([\w-]+)/) || [])[1]);
  };
  const [a, b] = await Promise.all([
    mirar(pagina(B('libre', 0) + B('siempre', 1) + T('siempre', 1) + B('opaco2s', 2) + T('opaco2s', 2) + B('desvanece', 3) + T('desvanece', 3, 'animation:irse 1.5s linear forwards') + B('media', 4) + T('media', 4, 'opacity:.6'),
      QUITAR + 'quitar("opaco2s", 2000); quitar("desvanece", 1500);')),
    mirar(pagina(B('baja', 0) + T('baja', 0) + B('queda', 1) + T('queda', 1),
      QUITAR + 'var bajas = 1; window.AlmaFisica = { estado: function () { return { bajas: bajas }; } }; setTimeout(function () { bajas = 0; document.getElementById("t-baja").remove(); }, 5000);'))
  ]);
  await browser.close();
  ok(a.includes('siempre'), '1 · un botón tapado siempre se avisa');
  ok(a.includes('opaco2s'), '2 · uno tapado por algo opaco que se va a los 2 s se avisa');
  ok(!a.includes('desvanece'), '3 · uno tapado por una capa que se desvanece no se avisa');
  ok(!b.includes('baja'), '4 · con una capa bajada que sube a los 5 s no se avisa');
  ok(a.includes('media') && b.includes('queda') && !a.includes('libre'), '5 · la excusa se acaba: lo que sigue tapado se avisa, y lo libre no sale');
  process.exit(fallo);
})().catch((e) => { console.log('::error::Botones tapados: ' + e.message); process.exit(1); });

/* JAM STUDIO EN SU APP APARTE · la parte con navegador (Juan, 16-dic-2026; Decisión 065). La parte sin navegador es
   .github/jam-aparte.js y corre en cada PR; esta abre la página de verdad y tarda, así que no frena el PR (CLAUDE.md §6):
   se corre a mano (los bots de prueba no cambian su agente; docs/mapa-funciones.json, «jam-studio-app-aparte»).
   Abre alma/musica-estudio.html dos veces, a 390 × 844 (teléfono) y a 1024 × 1366 (iPad):
   · Como hoy (navegador o dentro de Alma): con la roca, «Volver a Música» y «Voz».
   · Como la abre la Cáscara de alma-app: con «JamStudioApp» en el agente y dejando pasar solo lo que deja pasar
     JamReglas.contenido (la misma lista de .github/jam-aparte.js). Ahí: sin la roca ni el menú, sin «Volver» ni «Voz», la
     tapa usa todo el ancho, ningún error de la página, el pedal y un personaje funcionan, y nada sale a otro lado.
   Uso:  node .github/jam-aparte-navegador.js [--capturas <carpeta>]
   Necesita playwright (npm i playwright; npx playwright install chromium). Nada sale a internet salvo las letras. */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const { AGENTE, carga } = require('./jam-aparte.js');
const R = path.join(__dirname, '..');
const ARG = process.argv.slice(2), FOTOS = ARG.includes('--capturas') ? ARG[ARG.indexOf('--capturas') + 1] : '';
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.otf': 'font/otf', '.woff2': 'font/woff2' };
function servir() {
  return new Promise((listo) => {
    const s = http.createServer((q, r) => {
      const f = path.join(R, decodeURIComponent(q.url.split('?')[0]));
      if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('no existe'); }
      r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    });
    s.listen(0, '127.0.0.1', () => listo({ s, base: 'http://127.0.0.1:' + s.address().port + '/' }));
  });
}
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';

async function abrir(browser, base, vp, aparte) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-GT', userAgent: UA + (aparte ? ' ' + AGENTE : ' Mobile/15E148 Safari/604.1'), serviceWorkers: 'block' });
  const pedidos = [], errores = [];
  await ctx.route('**/*', (route) => {
    const u = route.request().url();
    // La dirección de verdad de cada archivo (el Hub publicado), para pasarla por la lista de la Cáscara.
    const real = u.indexOf(base) === 0 ? 'https://hub.spacioam.com/' + u.slice(base.length) : u;
    if (aparte && !carga(real)) { pedidos.push({ u: real, paso: false }); return route.abort('blockedbyclient'); }
    pedidos.push({ u: real, paso: true });
    if (/^https:\/\/hub\.spacioam\.com\//.test(u)) {   // sa-sesion.js va con su dirección completa: se contesta con el archivo de aquí
      const f = path.join(R, decodeURIComponent(u.replace('https://hub.spacioam.com/', '').split('?')[0]));
      return fs.existsSync(f) ? route.fulfill({ status: 200, contentType: TIPOS[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : route.fulfill({ status: 404, body: 'no existe' });
    }
    if (/script\.google(usercontent)?\.com/.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":false}' });
    return route.continue();
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errores.push(String(e && e.message || e)));
  await page.goto(base + 'alma/musica-estudio.html', { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.Estudio, null, { timeout: 15000 });
  await page.waitForTimeout(1200);
  return { ctx, page, pedidos, errores };
}
const visible = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && r.width > 0 && r.height > 0; }, sel);

(async () => {
  const { s, base } = await servir();
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
  for (const [nombre, vp] of [['telefono', { width: 390, height: 844 }], ['ipad', { width: 1024, height: 1366 }]]) {
    // Como hoy: en el navegador y dentro de Alma
    const hoy = await abrir(browser, base, vp, false);
    ok(await visible(hoy.page, '#sa-nav-root .san-arm'), nombre + ' · como hoy: está la roca de Alma');
    ok(await visible(hoy.page, '#volver') && await visible(hoy.page, '#voz'), nombre + ' · como hoy: están «Volver a Música» y «Voz»');
    ok(!(await hoy.page.evaluate(() => document.documentElement.classList.contains('aparte'))), nombre + ' · como hoy: sin la marca de la app aparte');
    const tapaHoy = await hoy.page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.tapa')).paddingRight));
    ok(tapaHoy >= 90, nombre + ' · como hoy: la tapa le guarda su lugar a la roca (' + tapaHoy + ' px)');
    ok(hoy.errores.length === 0, nombre + ' · como hoy: sin errores de la página' + (hoy.errores.length ? ': ' + hoy.errores.join(' | ') : ''));
    if (FOTOS) await hoy.page.screenshot({ path: path.join(FOTOS, nombre + '-dentro-de-alma.png') });
    await hoy.ctx.close();

    // Como la abre la Cáscara
    const ap = await abrir(browser, base, vp, true);
    ok(await ap.page.evaluate(() => document.documentElement.classList.contains('aparte')), nombre + ' · app aparte: <html> lleva la clase «aparte»');
    ok(!(await ap.page.evaluate(() => !!document.querySelector('#sa-nav-root'))) && !(await ap.page.evaluate(() => !!window.SANav)), nombre + ' · app aparte: sin el menú ni la roca de Alma (sa-nav.js no se carga)');
    ok(!(await ap.page.evaluate(() => !!window.AlmaActividad || !!window.SASesion || !!window.__saSesion)), nombre + ' · app aparte: sin la sesión compartida ni las Actividades en vivo');
    ok(!(await visible(ap.page, '#volver')) && !(await visible(ap.page, '#voz')), nombre + ' · app aparte: sin «Volver a Música» ni «Voz»');
    ok(await visible(ap.page, '#sigue') && await visible(ap.page, '#sugiere') && await visible(ap.page, '#canta') && await visible(ap.page, '#escuchar') && await visible(ap.page, '#pboton'), nombre + ' · app aparte: lo de Jam Studio sigue (Alma sigue, Sugiere, Canta, Escuchar, el pedal)');
    const tapa = await ap.page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.tapa')).paddingRight));
    ok(tapa === 12, nombre + ' · app aparte: la tapa usa todo el ancho (' + tapa + ' px)');
    const fuera = await ap.page.evaluate(() => { const w = innerWidth; return [...document.querySelectorAll('.tapa > *')].filter((e) => getComputedStyle(e).display !== 'none').some((e) => { const r = e.getBoundingClientRect(); return r.right > w + 0.5 || r.left < -0.5; }); });
    ok(!fuera, nombre + ' · app aparte: nada de la tapa se sale de la pantalla');
    // Funciona: un personaje y el transporte
    await ap.page.evaluate(() => { window.Estudio.meterPj('tumba'); });   // con todo parado, el personaje arranca el compás
    await ap.page.waitForTimeout(700);
    const est = await ap.page.evaluate(() => window.Estudio.estado());
    ok(est.pjs === 1 && est.corriendo && est.ctx === 'running', nombre + ' · app aparte: suma un personaje y suena (' + JSON.stringify(est) + ')');
    await ap.page.tap('#transporte'); await ap.page.waitForTimeout(250);
    ok(!(await ap.page.evaluate(() => window.Estudio.estado().corriendo)), nombre + ' · app aparte: el botón de parar lo para');
    await ap.page.tap('#ayuda-abrir'); await ap.page.waitForTimeout(250);
    ok(!(await ap.page.evaluate(() => /<b>Voz:<\/b>/.test(document.getElementById('hoja-in').innerHTML))), nombre + ' · app aparte: la ayuda no habla de la voz');
    await ap.page.evaluate(() => { const c = document.querySelector('#hoja-in .cerrar'); if (c) c.click(); });
    ok(ap.errores.length === 0, nombre + ' · app aparte: sin errores de la página' + (ap.errores.length ? ': ' + ap.errores.join(' | ') : ''));
    const pasaron = ap.pedidos.filter((p) => p.paso).map((p) => p.u), cerrados = ap.pedidos.filter((p) => !p.paso).map((p) => p.u.split('?')[0]);
    ok(pasaron.every((u) => /^https:\/\/(hub\.spacioam\.com\/(alma\/musica-estudio\.html|js\/|ds\/|assets\/)|fonts\.(googleapis|gstatic)\.com\/)/.test(u)), nombre + ' · app aparte: solo se cargó lo estático de Jam Studio y sus letras (' + pasaron.length + ' archivos)');
    ok(['js/sa-sesion.js', 'js/sa-nav.js', 'js/alma-actividad.js'].every((f) => cerrados.includes('https://hub.spacioam.com/' + f)), nombre + ' · app aparte: la Cáscara no dejó cargar lo de Alma (' + cerrados.map((u) => u.replace('https://hub.spacioam.com/', '')).join(', ') + ')');
    if (FOTOS) { await ap.page.waitForTimeout(300); await ap.page.screenshot({ path: path.join(FOTOS, nombre + '-app-aparte.png') }); }
    await ap.ctx.close();
  }
  await browser.close(); s.close();
  process.exit(fallo);
})().catch((e) => { console.log('::error::' + (e && e.stack || e)); process.exit(1); });

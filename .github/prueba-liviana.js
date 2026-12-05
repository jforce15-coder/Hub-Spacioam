/* ¿La prueba es liviana? (Juan, 5-dic-2026: «la prueba del tablero hace crash, por eso no he podido decidir»). Un prototipo
   que pinta demasiado a la vez (decenas de tarjetas de vidrio con backdrop-filter, capas fijas con will-change, varios
   bucles de requestAnimationFrame) deja sin memoria al iPhone o al iPad: el sistema mata la página y la app se reabre.
   Este revisor abre la prueba en la vista REAL de la app (alma/inicio.html?prueba=…, con el Hub simulado, nada sale a
   internet), en el teléfono y en el iPad, cambia cada opción del guion, pone pantalla completa y mide DENTRO del prototipo:
     · vidrio: elementos con backdrop-filter o filter: blur() que existen a la vez (aunque estén transparentes: su capa vive);
     · capas fijas: elementos con will-change (el armazón ya las quita; aquí se comprueba);
     · bucles: pedidos de requestAnimationFrame por cuadro (cada bucle de animación vivo es uno);
     · memoria de JavaScript del prototipo.
   Si pasa un tope, dice cuál y qué hacer en su lugar. Úsalo ANTES de subir una prueba con prueba_visual_subir:
     node .github/prueba-liviana.js <archivo.html> [guion.json]
   Lo usa también .github/armazon-prueba-navegador.js (paso 8) para comprobar que el tope atrapa una prueba pesada. */
const fs = require('fs'), path = require('path'), http = require('http');
const RAIZ = path.join(__dirname, '..');
const TOPE = { vidrio: 24, capasFijas: 0, bucles: 4, memoriaMB: 120 };
const TAMANOS = [[390, 844], [1180, 820], [820, 1180]];
const QUE_HACER = {
  vidrio: 'pinta el vidrio solo en lo que se ve: lo que terminó de desvanecerse pasa a visibility: hidden (con transition de visibility para que el fundido siga igual) y un fondo liso no necesita blur',
  capasFijas: 'quita will-change (el armazón ya lo quita: revisa js/sa-prueba.js, adaptador)',
  bucles: 'junta las animaciones en un solo bucle de requestAnimationFrame y apágalo cuando no se ve',
  memoriaMB: 'no guardes copias de pantallas ni imágenes grandes en JavaScript'
};
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.otf': 'font/otf', '.woff2': 'font/woff2', '.wav': 'audio/wav' };

/* Cuenta los pedidos de requestAnimationFrame (va en cada marco, también en el del prototipo) */
function contador() {
  const w = window; if (w.__pl) return; const c = w.__pl = { pedidos: 0, cuadros: 0 };
  const raf = w.requestAnimationFrame.bind(w);
  w.requestAnimationFrame = function (f) { c.pedidos++; return raf(f); };
  (function tic() { c.cuadros++; raf(tic); })();
}
/* Lo que el prototipo pinta ahora mismo (se corre dentro de su marco) */
function foto() {
  let vidrio = 0, fijas = 0;
  for (const e of document.querySelectorAll('*')) {
    const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') continue;
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    if ((s.backdropFilter || s.webkitBackdropFilter || 'none') !== 'none' || /blur\(/.test(s.filter || '')) vidrio++;
    if (s.willChange && s.willChange !== 'auto') fijas++;
  }
  const m = performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0;
  return { vidrio, capasFijas: fijas, memoriaMB: Math.round(m), pedidos: window.__pl ? window.__pl.pedidos : 0, cuadros: window.__pl ? window.__pl.cuadros : 0 };
}

/* Mide una prueba: html del prototipo, su guion (opciones) y el tamaño. → { max: {vidrio, capasFijas, bucles, memoriaMB}, pasa, falla: [..], errores } */
async function medir(browser, html, guion, W, H) {
  guion = guion || {};
  const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(l => srv.listen(0, '127.0.0.1', l)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };
  const pasos = (guion.pasos && guion.pasos.length ? guion.pasos : [{ haces: 'Mira el prototipo', deberia: 'Debería verse' }]).map(x => ({ haces: x.haces, deberia: x.deberia, donde: x.donde || 'app' }));
  const PR = { id: 't1', proyecto_id: 'p1', nombre: 'Prueba', paso: 0, banco: 'b1', opciones: guion.opciones || [], anotaciones: { notas: [], eleccion: {} }, pasos };
  const RESP = { verify: { ok: true, profile: PERFIL }, pruebaEmpezar: { ok: true, prueba: PR, decir: '' }, pruebaDetalle: { ok: true, prueba: PR }, pruebaVisual: { ok: true, nombre: 'prueba', html }, revisados: { ok: true, mapa: {} } };
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript(x => { try { localStorage.setItem('sa_auth', x); } catch (e) {} }, ses);
  await ctx.addInitScript(contador);
  await ctx.route('**/*', route => {
    const q = route.request(), u = q.url(), m = q.method();
    if (/script\.google(usercontent)?\.com/.test(u)) { let bd = {}; try { bd = JSON.parse(q.postData() || '{}'); } catch (e) {} return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(RESP[bd.action] || { ok: true }) }); }
    if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    return u.startsWith(base) ? route.continue() : route.abort();
  });
  const p = await ctx.newPage(); const errores = []; p.on('pageerror', e => { if (!/serviceWorker/.test(e.message)) errores.push(e.message); });
  const max = { vidrio: 0, capasFijas: 0, bucles: 0, memoriaMB: 0 };
  const marco = () => p.frames().find(f => f !== p.mainFrame() && /^about:srcdoc/.test(f.url()));
  /* El vidrio se mira en plena transición (600 ms) y ya quieta; los bucles, ya quieta (un contador que sube 1 s no es un
     bucle que se queda). */
  const mirar = async (espera) => {
    const f = marco(); if (!f) return;
    const pon = x => { if (!x) return; max.vidrio = Math.max(max.vidrio, x.vidrio); max.capasFijas = Math.max(max.capasFijas, x.capasFijas); max.memoriaMB = Math.max(max.memoriaMB, x.memoriaMB); };
    await p.waitForTimeout(600); pon(await f.evaluate(foto).catch(() => null));
    await p.waitForTimeout(Math.max(0, espera - 600));
    const a = await f.evaluate(foto).catch(() => null); await p.waitForTimeout(1200); const b = await f.evaluate(foto).catch(() => null);
    pon(a); pon(b); if (a && b) max.bucles = Math.max(max.bucles, +((b.pedidos - a.pedidos) / Math.max(1, b.cuadros - a.cuadros)).toFixed(1));
  };
  try {
    await p.goto(base + 'alma/inicio.html?prueba=pr:p1', { waitUntil: 'load' });
    await p.waitForSelector('.sap .sap-esc iframe', { timeout: 25000 });
    await mirar(2500);
    for (const g of guion.opciones || []) {
      const bt = await p.$('.sap-tira button[data-k="d:' + g.grupo + '"]'); if (!bt) continue;
      await bt.click(); await p.waitForTimeout(300);
      for (const o of g.opciones.slice(1).concat(g.opciones.slice(0, 1))) {
        const todas = await p.$$('.sap-panel .sap-op'); let hit = null;
        for (const x of todas) { const t = (await x.textContent()).trim(); if (t.indexOf(o.t) === 0 || t.indexOf(o.k + ' ·') === 0) { hit = x; break; } }
        if (hit) { await hit.click(); await mirar(2500); }
      }
    }
    const gr = await p.$('.sap-grande'); if (gr) { await gr.click(); await mirar(1500); const li = await p.$('.sap-fbar button:has-text("Listo")'); if (li) await li.click(); }
  } catch (e) { errores.push('No pude recorrer la prueba: ' + e.message.split('\n')[0]); }
  await ctx.close(); srv.close();
  const falla = Object.keys(TOPE).filter(k => max[k] > TOPE[k]).map(k => k + ' ' + max[k] + ' (tope ' + TOPE[k] + '): ' + QUE_HACER[k]);
  return { max, falla, pasa: !falla.length && !errores.length, errores };
}

module.exports = { medir, TOPE, TAMANOS };

if (require.main === module) (async () => {
  const [archivo, gArch] = process.argv.slice(2);
  if (!archivo) { console.log('uso: node .github/prueba-liviana.js <archivo.html> [guion.json]'); process.exit(2); }
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { try { ({ chromium } = require(path.join(RAIZ, 'pruebas', 'node_modules', 'playwright'))); } catch (e2) { console.log('::error::Falta playwright: npm i playwright && npx playwright install chromium'); process.exit(1); } }
  const html = fs.readFileSync(archivo, 'utf8'), guion = gArch ? JSON.parse(fs.readFileSync(gArch, 'utf8')) : {};
  const b = await chromium.launch({ args: ['--enable-precise-memory-info'] }); let fallo = 0;
  for (const [W, H] of TAMANOS) {
    const r = await medir(b, html, guion, W, H);
    console.log((r.pasa ? '✓ ' : '::error::') + W + ' × ' + H + ' · vidrio ' + r.max.vidrio + ' · capas fijas ' + r.max.capasFijas + ' · bucles por cuadro ' + r.max.bucles + ' · memoria ' + r.max.memoriaMB + ' MB');
    r.falla.forEach(x => console.log('::error::  ' + x)); r.errores.slice(0, 3).forEach(x => console.log('::error::  error: ' + x));
    if (!r.pasa) fallo = 1;
  }
  await b.close();
  console.log(fallo ? 'La prueba pesa demasiado para el iPhone o el iPad: arréglala antes de subirla.' : 'Prueba liviana: OK.');
  process.exit(fallo);
})();

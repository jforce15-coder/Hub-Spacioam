/* ¿La prueba es liviana? (Juan, 5-dic-2026: «la prueba del tablero hace crash, por eso no he podido decidir»). Un prototipo
   que pinta demasiado a la vez (decenas de tarjetas de vidrio con backdrop-filter, capas fijas con will-change, varios
   bucles de requestAnimationFrame) deja sin memoria al iPhone o al iPad: el sistema mata la página y la app se reabre.
   Este revisor abre la prueba en la vista REAL de la app (alma/prueba.html?id=…, la página directa de la prueba, con el Hub simulado, nada sale a
   internet), en el teléfono y en el iPad, cambia cada opción del guion, recorre el prototipo como Juan (cada herramienta
   y cada botón, 11-dic-2026), pone pantalla completa y mide DENTRO del prototipo:
     · vidrio: elementos con backdrop-filter o filter: blur() que existen a la vez (aunque estén transparentes: su capa vive);
     · capas fijas: elementos con will-change (el armazón ya las quita; aquí se comprueba);
     · bucles: pedidos de requestAnimationFrame por cuadro (cada bucle de animación vivo es uno);
     · temporizadores: setInterval vivos a la vez (los que un botón arranca y nadie para);
     · memoria de JavaScript del prototipo;
     · capas de TODA la página (la app, el armazón y el prototipo, en el mismo proceso) a la escala del aparato (3x el
       teléfono, 2x el iPad), medidas también EN PLENO movimiento, justo después de cada toque: su memoria y la capa más
       grande, en pantallas de iPad (1180 × 820: un prototipo de iPad se pinta a ese tamaño aunque se vea en el teléfono). (5-dic-2026: la prueba del tablero se caía al tocar A, B o C: la sombra de cada tarjeta crecía
       con su altura y en la caída cada tarjeta era una capa de ~7 700 × 7 600 px, unas 60 pantallas de iPad; en WebKit la página
       pasaba de 1 GB a 3,5 GB en el iPad y a 6 GB en el iPhone).
   Si pasa un tope, dice cuál y qué hacer en su lugar. Úsalo ANTES de subir una prueba con prueba_visual_subir:
     node .github/prueba-liviana.js <archivo.html> [guion.json]
   Lo usa también .github/armazon-prueba-navegador.js (paso 8) para comprobar que el tope atrapa una prueba pesada. */
const fs = require('fs'), path = require('path'), http = require('http');
const RAIZ = path.join(__dirname, '..');
/* Topes (11-dic-2026, Juan: «Tablero oficial: el teléfono (menú)» pasaba con los de antes y la app del iPhone se apagaba
   al usarla). Medido con el recorrido de Juan (todas las herramientas y botones), el tablero pesado llegó a vidrio 22-27,
   bucles 5-10 por cuadro, 6 temporizadores vivos, capas 4 900-11 000 MB y una capa de 63 pantallas de iPad; las pruebas
   que funcionan en el iPhone (barra de vidrio, encabezado, el tablero liviano) quedaron en vidrio 0-1, bucles 0,
   temporizadores 0-1, capas 55-257 MB y la capa más grande 0,3-1,9 pantallas. Antes: vidrio 24, bucles 4, capaMayor 4,
   capasMB 450 (demasiado anchos: dejaban pasar el doble de lo que una prueba buena usa). El procesador se muestra pero no
   tiene tope: en Chromium varía demasiado de una corrida a otra (11-35 %). */
const TOPE = { vidrio: 12, capasFijas: 0, bucles: 2, temporizadores: 3, memoriaMB: 120, capaMayor: 3, capasMB: 300 };
const TOQUES = 100, TIEMPO_MS = 80000;   // el recorrido de Juan, por tamaño
/* [ancho, alto, escala]: la escala de la pantalla del aparato (iPhone 3x, iPad 2x): la memoria de una capa crece con su cuadrado */
const TAMANOS = [[390, 844, 3], [1180, 820, 2], [820, 1180, 2]];
const PANTALLA = 1180 * 820;   // la unidad de capaMayor: una pantalla de iPad
const QUE_HACER = {
  vidrio: 'pinta el vidrio solo en lo que se ve: lo que terminó de desvanecerse pasa a visibility: hidden (con transition de visibility para que el fundido siga igual) y un fondo liso no necesita blur',
  capasFijas: 'quita will-change (el armazón ya lo quita: revisa js/sa-prueba.js, adaptador)',
  bucles: 'junta las animaciones en un solo bucle de requestAnimationFrame y apágalo cuando no se ve',
  temporizadores: 'cada demo que arranca un setInterval lo deja andando y se suman: usa uno solo para todo el prototipo (o ninguno: una animación CSS) y páralo con clearInterval cuando su pestaña o su pantalla ya no se ve',
  memoriaMB: 'no guardes copias de pantallas ni imágenes grandes en JavaScript',
  capaMayor: 'una sola capa mide varias pantallas: casi siempre es una sombra (box-shadow) o un desenfoque (blur) que crece con el movimiento (p. ej. la sombra que sigue la altura de una tarjeta en la caída). Ponle un máximo a su tamaño y, más allá, desvanécela',
  capasMB: 'demasiadas capas a la vez: lo que terminó de desvanecerse pasa a visibility: hidden, las pantallas que no se ven no se pintan y lo que se mueve no lleva vidrio ni sombras grandes'
};
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.otf': 'font/otf', '.woff2': 'font/woff2', '.wav': 'audio/wav' };

/* Cuenta los pedidos de requestAnimationFrame (va en cada marco, también en el del prototipo) */
function contador() {
  const w = window; if (w.__pl) return; const c = w.__pl = { pedidos: 0, cuadros: 0 };
  const raf = w.requestAnimationFrame.bind(w);
  w.requestAnimationFrame = function (f) { c.pedidos++; return raf(f); };
  /* los temporizadores que se repiten (setInterval) vivos a la vez: cada demo que arranca uno y no lo para se suma */
  const si = w.setInterval.bind(w), ci = w.clearInterval.bind(w); c.iv = new Set();
  w.setInterval = function () { const id = si.apply(null, arguments); c.iv.add(id); return id; };
  w.clearInterval = function (id) { c.iv.delete(id); return ci(id); };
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
  return { vidrio, capasFijas: fijas, memoriaMB: Math.round(m), pedidos: window.__pl ? window.__pl.pedidos : 0, cuadros: window.__pl ? window.__pl.cuadros : 0, temporizadores: window.__pl && window.__pl.iv ? window.__pl.iv.size : 0 };
}

/* El siguiente botón del prototipo que Juan tocaría (se corre dentro de su marco): el primero que se ve, que el dedo
   alcanza (nada lo tapa) y que no se tocó todavía. Se salta lo que sale del prototipo: enlaces a otra página, descargas,
   archivos. → el elemento, o null si ya no queda nada nuevo a la vista. */
function siguiente() {
  const w = window, T = w.__plT || (w.__plT = new WeakSet()), W = w.innerWidth, H = w.innerHeight;
  const SEL = 'button,[role="button"],[role="tab"],[role="switch"],[role="menuitem"],[role="radio"],[role="checkbox"],[onclick],a[href],summary,input[type="checkbox"],input[type="radio"]';
  for (const e of document.querySelectorAll(SEL)) {
    if (T.has(e) || e.disabled || e.closest('[aria-disabled="true"]')) continue;
    if (e.tagName === 'A' && (!/^#/.test(e.getAttribute('href') || '') || e.target === '_blank' || e.hasAttribute('download'))) continue;
    const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue;
    const x = Math.min(W - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(H - 1, Math.max(0, r.top + r.height / 2));
    if (r.bottom <= 0 || r.right <= 0 || r.top >= H || r.left >= W) continue;
    const h = document.elementFromPoint(x, y); if (!h || !(h === e || e.contains(h))) continue;
    T.add(e); return e;
  }
  return null;
}

/* Mide una prueba: html del prototipo, su guion (opciones) y el tamaño. → { max: {vidrio, capasFijas, bucles, memoriaMB}, pasa, falla: [..], errores } */
async function medir(browser, html, guion, W, H, ESC) {
  guion = guion || {}; ESC = ESC || (W < 700 ? 3 : 2);
  const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(l => srv.listen(0, '127.0.0.1', l)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };
  const pasos = (guion.pasos && guion.pasos.length ? guion.pasos : [{ haces: 'Mira el prototipo', deberia: 'Debería verse' }]).map(x => ({ haces: x.haces, deberia: x.deberia, donde: x.donde || 'app' }));
  const PR = { id: 't1', proyecto_id: 'p1', nombre: 'Prueba', paso: 0, banco: 'b1', opciones: guion.opciones || [], anotaciones: { notas: [], eleccion: {} }, pasos };
  const RESP = { verify: { ok: true, profile: PERFIL }, pruebaEmpezar: { ok: true, prueba: PR, decir: '' }, pruebaDetalle: { ok: true, prueba: PR }, pruebaVisual: { ok: true, nombre: 'prueba', html }, revisados: { ok: true, mapa: {} } };
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: ESC, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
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
  const max = { vidrio: 0, capasFijas: 0, bucles: 0, temporizadores: 0, ocupado: 0, memoriaMB: 0, capaMayor: 0, capasMB: 0 }; let mayorEs = '', ultimo = 'abrir la prueba';
  /* el valor más alto de cada medida y lo último que se tocó antes de llegar a él (para decir dónde mirar) */
  const donde = {}, sube = (k, v) => { if (v > max[k]) { max[k] = v; donde[k] = ultimo; } };
  const marco = () => p.frames().find(f => f !== p.mainFrame() && /^about:srcdoc/.test(f.url()));
  /* Las capas de toda la página (el árbol de capas de Chromium): su memoria a la escala del aparato y la más grande, en pantallas */
  const cdp = await ctx.newCDPSession(p); let arbol = [];
  cdp.on('LayerTree.layerTreeDidChange', e => { if (e.layers) arbol = e.layers; });
  const capas = async () => {
    await cdp.send('LayerTree.disable').catch(() => {}); await cdp.send('LayerTree.enable').catch(() => {}); await p.waitForTimeout(40);
    let tot = 0, mayor = null; for (const l of arbol) { if (!l.drawsContent) continue; const a = l.width * l.height; tot += a; if (!mayor || a > mayor.width * mayor.height) mayor = l; }
    const mb = Math.round(tot * ESC * ESC * 4 / 1048576), pant = mayor ? +(mayor.width * mayor.height / PANTALLA).toFixed(1) : 0;
    sube('capasMB', mb);
    if (mayor && pant > max.capaMayor) {
      sube('capaMayor', pant); mayorEs = Math.round(mayor.width) + ' × ' + Math.round(mayor.height) + ' px';
      try { const n = (await cdp.send('DOM.describeNode', { backendNodeId: mayor.backendNodeId })).node, at = n.attributes || [], cl = [];
        for (let i = 0; i < at.length; i += 2) if (at[i] === 'id') cl.push('#' + at[i + 1]); else if (at[i] === 'class') cl.push('.' + at[i + 1].trim().split(/\s+/).join('.'));
        mayorEs = n.nodeName.toLowerCase() + cl.join('') + ', ' + mayorEs; } catch (e) {}
    }
  };
  /* El vidrio se mira en plena transición (600 ms) y ya quieta; los bucles, ya quieta (un contador que sube 1 s no es un
     bucle que se queda). */
  const mirar = async (espera) => {
    const f = marco(); if (!f) return;
    /* las capas, en pleno movimiento (lo que cae, se desliza o se desvanece justo después del toque) */
    const t0 = Date.now(); let vio = false;
    while (Date.now() - t0 < 1500) { await capas(); if (!vio && Date.now() - t0 >= 600) { vio = true; pon(await f.evaluate(foto).catch(() => null)); } await p.waitForTimeout(80); }
    await p.waitForTimeout(Math.max(0, espera - (Date.now() - t0)));
    await quieta();
  };
  const pon = x => { if (!x) return; for (const k of ['vidrio', 'capasFijas', 'memoriaMB']) sube(k, x[k]); };
  /* Ya quieta: los bucles de animación y los temporizadores que siguen vivos (lo que se acumula mientras Juan toca), y
     cuánto trabaja el procesador sin que nadie toque nada (% de un núcleo). */
  await cdp.send('Performance.enable').catch(() => {});
  const tarea = async () => { try { const m = (await cdp.send('Performance.getMetrics')).metrics; return (m.find(x => x.name === 'TaskDuration') || {}).value || 0; } catch (e) { return 0; } };
  const quieta = async () => {
    const f = marco(); if (!f) return;
    const a = await f.evaluate(foto).catch(() => null), ta = await tarea(), t0 = Date.now(); await p.waitForTimeout(1200);
    const b = await f.evaluate(foto).catch(() => null), tb = await tarea(), dt = (Date.now() - t0) / 1000;
    pon(a); pon(b);
    if (a && b) { sube('bucles', +((b.pedidos - a.pedidos) / Math.max(1, b.cuadros - a.cuadros)).toFixed(1)); sube('temporizadores', b.temporizadores); }
    if (tb > ta) sube('ocupado', Math.round((tb - ta) / dt * 100));
  };
  /* Justo después de un toque y durante el movimiento que provoca: las capas tres veces y lo que pinta el prototipo */
  const pulso = async () => {
    const f = marco(); await p.waitForTimeout(60); await capas();
    await p.waitForTimeout(150); if (f) pon(await f.evaluate(foto).catch(() => null)); await capas();
    await p.waitForTimeout(220); await capas();
  };
  /* El recorrido de Juan (11-dic-2026: «Tablero oficial: el teléfono (menú)» pasaba aquí y en el iPhone la app se apagaba
     al usarla): antes solo se cambiaban las opciones del guion; Juan toca TODO lo demás. Ahora se recorre como él:
     1) cada herramienta de la tira del armazón (las pestañas del banco) y cada botón de su panel (lo que el armazón le
        pasa al prototipo: GIF, modo dormido, movimiento, estilo, batería…);
     2) cada botón del prototipo mismo que se ve y el dedo alcanza (menús, tarjetas, interruptores), lo que aparece al
        tocar también.
     Nada se reinicia entre toques: lo que un botón deja andando (un bucle, un setInterval) se suma, como en el iPhone.
     Con tope de toques y de tiempo; lo que no alcanza a tocar se dice (sin falla). */
  const tocados = new Set(), tIni = Date.now(); let toques = 0, sinTocar = 0;
  const queda = () => toques < TOQUES && Date.now() - tIni < TIEMPO_MS;
  const recorrer = async () => {
    const tira = await p.$$eval('.sap-tira button[data-k]', bs => bs.map(b => b.dataset.k)).catch(() => []);
    const porHerr = Math.max(4, Math.floor(TOQUES * 0.7 / Math.max(1, tira.length)) - 1);
    for (const k of tira) {
      if (!queda()) { sinTocar++; continue; }
      const bt = await p.$('.sap-tira button[data-k="' + k + '"]'); if (!bt) continue;
      const hq = ((await bt.textContent().catch(() => '')) || k).trim().slice(0, 40); ultimo = 'tocar la herramienta «' + hq + '»';
      await bt.click({ timeout: 1500 }).catch(() => {}); toques++; await pulso(); await p.waitForTimeout(120);
      for (let i = 0, n = 0; n < porHerr; i++) {
        const ops = await p.$$('.sap-panel .sap-op:not(.sap-otra)'); if (i >= ops.length) break;
        const key = k + '#' + i; if (tocados.has(key) || await ops[i].isDisabled().catch(() => true)) continue;
        if (!queda()) { sinTocar += ops.length - i; break; }
        tocados.add(key); n++; ultimo = 'tocar «' + ((await ops[i].textContent().catch(() => '')) || '').replace(/\s+/g, ' ').trim().slice(0, 40) + '» (en «' + hq + '»)'; await ops[i].click({ timeout: 1500 }).catch(() => {}); toques++; await pulso();
      }
    }
    await quieta();
    for (let n = 0; n < TOQUES; n++) {
      const f = marco(); if (!f) break;
      const h = await f.evaluateHandle(siguiente).catch(() => null), e = h && h.asElement(); if (!e) break;
      if (!queda()) { sinTocar++; break; }
      const bb = await e.boundingBox().catch(() => null); if (!bb) continue;
      const x = bb.x + bb.width / 2, y = bb.y + bb.height / 2;
      /* en la página, ese punto tiene que ser el prototipo (no la barra del armazón ni «Atrás») */
      if (!(await p.evaluate(([x, y]) => { const q = document.elementFromPoint(x, y); return !!(q && q.tagName === 'IFRAME' && q.closest('.sap-esc')); }, [x, y]).catch(() => false))) continue;
      ultimo = 'tocar «' + (await e.evaluate(q => (q.getAttribute('aria-label') || q.textContent || q.id || q.className || q.tagName).replace(/\s+/g, ' ').trim().slice(0, 40)).catch(() => '?')) + '» (en el prototipo)';
      await p.mouse.click(x, y); toques++; await pulso();
    }
    await quieta();
  };
  try {
    await p.goto(base + 'alma/prueba.html?id=pr:p1', { waitUntil: 'load' });
    await p.waitForSelector('.sap .sap-esc iframe', { timeout: 25000 });
    await mirar(2500);
    for (const g of guion.opciones || []) {
      /* Pruebas v2 (Juan, 16-dic-2026): las decisiones van pegadas debajo del prototipo (.sap-dec); con varias preguntas,
         cada una tiene su chip */
      const bt = await p.$('.sap-dec .sap-q[data-k="d:' + g.grupo + '"]'); if (bt) { await bt.click(); await p.waitForTimeout(300); }
      for (const o of g.opciones.slice(1).concat(g.opciones.slice(0, 1))) {
        const todas = await p.$$('.sap-dec .sap-op'); let hit = null;
        for (const x of todas) { const t = (await x.textContent()).trim(); if (t.indexOf(o.t) === 0 || t.indexOf(o.k + ' ·') === 0) { hit = x; break; } }
        if (hit) { ultimo = 'tocar la opción «' + o.k + '» del guion'; await hit.click(); await mirar(2500); }
      }
    }
    await recorrer();
    const gr = await p.$('.sap-grande'); if (gr) { ultimo = 'poner pantalla completa'; await gr.click(); await mirar(1500); const li = await p.$('.sap-fbar button:has-text("Listo")'); if (li) await li.click(); }
  } catch (e) { errores.push('No pude recorrer la prueba: ' + e.message.split('\n')[0]); }
  await ctx.close(); srv.close();
  const falla = Object.keys(TOPE).filter(k => max[k] > TOPE[k]).map(k => k + ' ' + max[k] + (k === 'capaMayor' && mayorEs ? ' pantallas de iPad (' + mayorEs + ')' : '') + (donde[k] ? ', después de ' + donde[k] : '') + ' (tope ' + TOPE[k] + '): ' + QUE_HACER[k]);
  return { max, falla, pasa: !falla.length && !errores.length, errores, toques, sinTocar };
}

module.exports = { medir, TOPE, TAMANOS };

if (require.main === module) (async () => {
  const [archivo, gArch] = process.argv.slice(2);
  if (!archivo) { console.log('uso: node .github/prueba-liviana.js <archivo.html> [guion.json]'); process.exit(2); }
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { try { ({ chromium } = require(path.join(RAIZ, 'pruebas', 'node_modules', 'playwright'))); } catch (e2) { console.log('::error::Falta playwright: npm i playwright && npx playwright install chromium'); process.exit(1); } }
  const html = fs.readFileSync(archivo, 'utf8'), guion = gArch ? JSON.parse(fs.readFileSync(gArch, 'utf8')) : {};
  const b = await chromium.launch({ args: ['--enable-precise-memory-info'] }); let fallo = 0;
  for (const [W, H, ESC] of TAMANOS) {
    const r = await medir(b, html, guion, W, H, ESC);
    console.log((r.pasa ? '✓ ' : '::error::') + W + ' × ' + H + ' (' + ESC + 'x) · vidrio ' + r.max.vidrio + ' · capas fijas ' + r.max.capasFijas + ' · bucles por cuadro ' + r.max.bucles + ' · temporizadores ' + r.max.temporizadores + ' · procesador ' + r.max.ocupado + ' %' + ' · memoria ' + r.max.memoriaMB + ' MB · capas ' + r.max.capasMB + ' MB · capa más grande ' + r.max.capaMayor + ' pantallas de iPad · ' + r.toques + ' toques' + (r.sinTocar ? ' (' + r.sinTocar + ' sin tocar: tope de toques o de tiempo)' : ''));
    r.falla.forEach(x => console.log('::error::  ' + x)); r.errores.slice(0, 3).forEach(x => console.log('::error::  error: ' + x));
    if (!r.pasa) fallo = 1;
  }
  await b.close();
  console.log(fallo ? 'La prueba pesa demasiado para el iPhone o el iPad: arréglala antes de subirla.' : 'Prueba liviana: OK.');
  process.exit(fallo);
})();

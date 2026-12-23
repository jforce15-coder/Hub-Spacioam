/* LA APARICIÓN DEL INICIO SIN CAMBIOS DE CAPA (Juan, 18-dic-2026: «Algunos botones en la barra superior se están quedando
   cuando aparecen, como que aparecen en el layer de atrás y después se pasan adelante… en la esquina superior izquierda
   sigue apareciendo un objeto como blanco por unos momentos y después se quita… tiene que ser muy fina, sin errores»).
   La regla (capaVuelo de js/alma-fisica.js, Decisión 141, docs/decisiones/141-un-grupo-baja-entero.md): mientras algo vuela,
   un grupo con vidrio (data-vidrio: la barra de arriba) baja ENTERO a la capa de vuelo y queda encima de todo lo que vuela y
   no es suyo; lo demás va un escalón más abajo, siempre detrás del vidrio; la roca, encima de todo.
   Abre el inicio de verdad (sesión simulada, con el puente de la app o como navegador) con cada apertura (?apertura=), en
   iPhone 390×844 y acostado 844×390, iPhone 393×852, iPad 820×1180 y acostado 1180×820, con Conferencia y Modo calle a la
   vista, cambiando el tamaño de la pantalla a mitad de la caída, con «reducir movimiento» y de vuelta desde otra página
   (la isla es la simulada, html.isla-libre; Chromium no simula la zona segura del iPhone). Si hay WebKit de Playwright,
   repite los casos del iPhone en WebKit; si no, lo dice. En cada cuadro de la aparición, para cada vidrio visible:
   1. Ningún cuerpo del grupo que se ve y toca su vidrio queda pintado DEBAJO de él (eso era la mancha blanca).
   2. Ningún cuerpo de OTRO grupo se ve (opacidad > 0,05) tocando el rectángulo del vidrio (detrás del vidrio desenfocado
      sería una mancha blanca), ni queda pintado ENCIMA de un botón del grupo que toca.
   3. Nada de eso cambia de lado mientras se ve (eso era el salto de capa).
   Y que se midió de verdad: más de 10 cuadros y al menos un cruce mirado; menos de 30 cuadros por segundo (la mediana del
   tiempo entre cuadros) es un aviso, no un fallo, porque depende de la máquina y al menos un cruce mirado. Termina cuando nada vuela (con tope).
   Tarda unos minutos, así que no frena el PR (CLAUDE.md §6): se corre a mano y la repiten los bots después de unir.
   5. Un botón de la barra que ya se veía no se vuelve a esconder (al girar se toleran 3: se muda de lugar).
   4. Si la roca agarra un botón de la barra (AlmaFisica.llevar y soltar), se ve todo el tiempo: va con su grupo.
   Uso: node .github/aparicion-capas-navegador.js   (APARICION_CUADROS=<carpeta> guarda los cuadros de la pantalla)
   Necesita playwright (npm i playwright; npx playwright install chromium). */
const fs = require('fs'), path = require('path'), http = require('http');
let pw;
try { pw = require('playwright'); } catch (e) { try { pw = require(path.join(__dirname, '..', 'pruebas', 'node_modules', 'playwright')); } catch (e2) { console.log('::error::Falta playwright (npm i playwright; npx playwright install chromium)'); process.exit(1); } }
const R = path.join(__dirname, '..');
const TOPE = 12000, MIN = 2500, FPS = 30;
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2' };
function servir() {
  return new Promise((listo) => {
    const s = http.createServer((q, r) => {
      let f = path.join(R, decodeURIComponent(q.url.split('?')[0]));
      if (!f.startsWith(R)) { r.writeHead(403); return r.end(); }
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!fs.existsSync(f)) { r.writeHead(404); return r.end('no existe'); }
      r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    });
    s.listen(0, '127.0.0.1', () => listo({ s, base: 'http://127.0.0.1:' + s.address().port + '/' }));
  });
}
const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };
/* Lo que corre en la página: la lista de cuerpos y su capa se guarda al empezar (y se refresca cada medio segundo, por lo que
   aparece después); por cuadro solo se leen el z de cada capa, la opacidad y el rectángulo. */
function enPagina([s, app, conf, TOPE, MIN, agarra]) {
  try { localStorage.setItem('sa_auth', s); } catch (e) {}
  if (app) window.webkit = { messageHandlers: { alma: { postMessage: () => {} } } };   // la app (nada sale a internet)
  if (!/inicio\.html$/.test(location.pathname)) return;
  if (conf) document.addEventListener('DOMContentLoaded', () => { const c = document.getElementById('b-calle'); if (c) c.hidden = false; });   // Conferencia la muestra la app (NATIVA); el Modo calle, a la vista también
  const t0 = performance.now(), A = window.__ap = { debajo: [], encima: [], velo: [], salta: [], apaga: [], cuadros: 0, vistos: 0, ms: 0, fin: '', dt: [] };
  let previo = 0;
  const nombre = (e) => { const c = String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className || '').trim().split(/\s+/)[0]; const a = e.getAttribute('aria-label'); return e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (c ? '.' + c : '') + (a ? ' «' + a + '»' : ''); };
  let C = [], V = [], ultima = -1e9, quietos = 0;
  const lista = () => {
    const capa = (e) => { let c = e; for (let p = e; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).position === 'fixed') c = p; return c; };
    C = [...document.querySelectorAll('[data-fisica]')].map((e) => ({ e, c: capa(e), g: e.getAttribute('data-fisica-grupo') || '', n: nombre(e), vid: e.hasAttribute('data-vidrio') }));
    V = C.filter((x) => x.vid); ultima = performance.now();
  };
  const op = (e) => { let o = 1; for (let a = e; a && a !== document.body; a = a.parentElement) { const k = getComputedStyle(a); if (k.display === 'none' || k.visibility === 'hidden') return 0; o *= +k.opacity; } return o; };
  const toca = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
  /* ¿x se pinta debajo de y? Por el z de sus capas o, con el mismo, por el orden del DOM. */
  const debajo = (x, y, z) => x.c !== y.c && (z.get(x.c) < z.get(y.c) || (z.get(x.c) === z.get(y.c) && !!(x.c.compareDocumentPosition(y.c) & Node.DOCUMENT_POSITION_FOLLOWING)));
  const lado = {}, visto = new Set(), apagado = new Set();
  const mira = () => {
    const ahora = performance.now(), t = Math.round(ahora - t0); A.cuadros++; if (previo) A.dt.push(ahora - previo); previo = ahora;
    if (ahora - ultima > 500) lista();
    const z = new Map(), vis = new Map(), rect = new Map();
    const zDe = (c) => { if (!z.has(c)) { const v = parseInt(getComputedStyle(c).zIndex, 10); z.set(c, isNaN(v) ? 0 : v); } };
    const ve = (x) => { if (!vis.has(x.e)) vis.set(x.e, op(x.e)); return vis.get(x.e) > .05; };
    const rc = (x) => { if (!rect.has(x.e)) rect.set(x.e, x.e.getBoundingClientRect()); return rect.get(x.e); };
    V.forEach((v) => {
      if (!ve(v)) return;
      const suyos = C.filter((x) => x.g && x.g === v.g && x !== v), rv = rc(v);
      /* 5. un botón del grupo que ya se veía no se vuelve a esconder mientras su vidrio se ve */
      suyos.forEach((x) => { if (x.e.getAttribute('data-fisica') === 'menu') return; const o = vis.has(x.e) ? vis.get(x.e) : (ve(x), vis.get(x.e));
        if (o >= .9) visto.add(x.e); else if (o < .1 && visto.has(x.e) && !apagado.has(x.e)) { apagado.add(x.e); A.apaga.push([t, x.n]); } else if (o >= .9) apagado.delete(x.e); });
      C.forEach((b) => {
        if (b === v || b.e.contains(v.e) || v.e.contains(b.e) || !ve(b)) return;
        const rb = rc(b), mio = !!b.g && b.g === v.g;
        if (rb.width < 1 || rb.height < 1) return;   // no pinta nada (el rótulo vacío de la escena de la roca, 0 × 0)
        if (mio) {
          if (b.e.getAttribute('data-fisica') === 'menu' || !toca(rb, rv)) return;
          A.vistos++; zDe(b.c); zDe(v.c);
          const mal = debajo(b, v, z), k = b.n + '|' + v.n;
          if (mal) A.debajo.push([t, b.n, v.n, z.get(b.c), z.get(v.c)]);
          if (k in lado && lado[k] !== mal) A.salta.push([t, b.n, v.n, lado[k] ? 'detrás → delante' : 'delante → detrás']);
          lado[k] = mal;
        } else {
          if (toca(rb, rv)) { A.vistos++; A.velo.push([t, b.n, v.n, +vis.get(b.e).toFixed(2)]); }   // detrás del vidrio desenfocado sería una mancha blanca
          const contra = suyos.filter((x) => ve(x)).filter((x) => toca(rb, rc(x)));
          contra.forEach((x) => {
            A.vistos++; zDe(b.c); zDe(x.c);
            const mal = !debajo(b, x, z), k = b.n + '|' + x.n;
            if (mal) A.encima.push([t, b.n, x.n, z.get(b.c), z.get(x.c)]);
            if (k in lado && lado[k] !== mal) A.salta.push([t, b.n, x.n, lado[k] ? 'encima → detrás' : 'detrás → encima']);
            lado[k] = mal;
          });
        }
      });
    });
    /* termina cuando nada vuela: ningún cuerpo en vuelo ni capa bajada (AlmaFisica.estado), la apertura terminada, 20 cuadros seguidos (con tope) */
    let bajas = 0; try { const E = window.AlmaFisica && AlmaFisica.estado ? AlmaFisica.estado() : null; bajas = E && E.corre ? E.bajas + (E.vuelan || 0) : 0; } catch (e) {}
    const abriendo = document.body && /\b(abriendo|abre|llegando)\b/.test(document.body.className);
    quietos = !bajas && !abriendo && t > MIN ? quietos + 1 : 0;
    if (quietos >= 20 && agarra && !A.agarro) {   // la roca agarra la Carpeta, la lleva y la suelta (como en la siesta)
      const el = document.getElementById('b-arch'); A.agarro = 1; quietos = 0;
      if (el && window.AlmaFisica && AlmaFisica.llevar) { const r0 = el.getBoundingClientRect(); A.agarrada = el; AlmaFisica.llevar(el, r0.left + r0.width / 2 + 30, r0.top + r0.height / 2 + 160, { ms: 900 }).then(() => setTimeout(() => { AlmaFisica.soltar(el); A.agarrada = null; }, 300)); }
    }
    if (A.agarrada) { A.vistos++; const o = op(A.agarrada); A.minAg = Math.min(A.minAg == null ? 1 : A.minAg, o); }
    if (quietos >= 20) { A.ms = t; A.fin = 'quieto'; return; }
    if (t >= TOPE) { A.ms = t; A.fin = 'tope'; return; }
    requestAnimationFrame(mira);
  };
  requestAnimationFrame(mira);
}
async function abrir(browser, base, caso) {
  const { W, H, app, reducir, vuelta, apertura, conf, gira } = caso;
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: browser._esWebkit ? undefined : Math.min(W, H) < 500, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block', reducedMotion: reducir ? 'reduce' : 'no-preference' });
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript(enPagina, [ses, app, !!conf, TOPE, MIN, !!caso.agarra]);
  await ctx.route('**/*', (route) => {
    const q = route.request(), u = q.url(), m = q.method();
    if (/script\.google(usercontent)?\.com/.test(u)) {
      let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(b.action === 'verify' ? { ok: true, profile: PERFIL } : { ok: true, prueba: true }) });
    }
    if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"prueba":true}' });
    if (!u.startsWith(base) && !/fonts\.(googleapis|gstatic)\.com/.test(u)) return route.abort();
    return route.continue();
  });
  const p = await ctx.newPage(), q = apertura ? '?apertura=' + apertura : '';
  if (vuelta) {   // de vuelta desde otra página: el inicio, luego otra, y el inicio otra vez
    await p.goto(base + 'alma/inicio.html' + q, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
    await p.goto(base + 'alma/proyectos.html', { waitUntil: 'domcontentloaded' }).catch(() => {}); await p.waitForTimeout(1000);
  }
  let cdp = null; const cuadros = [];
  if (process.env.APARICION_CUADROS && !browser._esWebkit) { cdp = await ctx.newCDPSession(p); cdp.on('Page.screencastFrame', (f) => { cuadros.push(Buffer.from(f.data, 'base64')); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); }); await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 }); }
  await p.goto(base + 'alma/inicio.html' + q, { waitUntil: 'domcontentloaded' });
  if (gira) { await p.waitForTimeout(gira.ms); await p.setViewportSize({ width: gira.W, height: gira.H }); }   // la pantalla cambia de tamaño a mitad de la caída
  await p.waitForFunction(() => window.__ap && window.__ap.fin, null, { timeout: TOPE + 15000, polling: 200 }).catch(() => {});
  const r = await p.evaluate(() => window.__ap);
  if (cdp) { await cdp.send('Page.stopScreencast').catch(() => {}); const dir = path.join(process.env.APARICION_CUADROS, caso.nom.replace(/[^a-z0-9]+/gi, '-')); fs.mkdirSync(dir, { recursive: true }); cuadros.forEach((b, i) => fs.writeFileSync(path.join(dir, String(i).padStart(3, '0') + '.png'), b)); }
  await ctx.close();
  return r;
}
function revisar(r, nom, caso) {
  /* el ritmo de los cuadros: la mediana del tiempo entre cuadros (la carga de la página, un tirón al empezar, no la mueve) */
  const dts = (r.dt || []).slice().sort((a, b) => a - b), med = dts.length ? dts[dts.length >> 1] : 1e9, fps = 1000 / med, media = r.ms ? r.cuadros / (r.ms / 1000) : 0;
  const d = r.debajo[0], e = r.encima[0], x = r.salta[0];
  if (fps < FPS) console.log('· aviso · ' + nom + ': ' + fps.toFixed(0) + ' cuadros por segundo de mediana, menos de ' + FPS + ' (depende de la máquina: no falla; con pocos cuadros se ve menos)');
  ok(r.cuadros > 10, '0 · ' + nom + ': ' + r.cuadros + ' cuadros en ' + r.ms + ' ms (' + fps.toFixed(0) + ' por segundo de mediana; ' + media.toFixed(0) + ' de media; terminó ' + (r.fin || 'sin terminar') + ')');
  ok(r.vistos > 0, '0 · ' + nom + ': se miraron ' + r.vistos + ' cruces de un cuerpo con un vidrio');
  ok(!r.debajo.length, '1 · ' + nom + ': ningún botón del grupo se ve debajo de su vidrio' + (d ? ': ' + d[1] + ' (z ' + d[3] + ') debajo de ' + d[2] + ' (z ' + d[4] + ') a los ' + d[0] + ' ms, en ' + r.debajo.length + ' cuadros. El grupo baja de capa entero: capaVuelo en js/alma-fisica.js (Decisión 141).' : ''));
  const vv = r.velo[0];
  /* al girar la pantalla a mitad de la caída, la página mueve sus botones en el resize (confUbicar), fuera del bucle de la física:
     la física se entera en el cuadro siguiente. Ese único cuadro se tolera solo en ese caso (y se dice). */
  const tolera = caso && caso.gira ? 1 : 0;
  if (tolera && r.velo.length && r.velo.length <= tolera) console.log('· ' + nom + ': ' + r.velo.length + ' cuadro tolerado justo después de girar (' + r.velo[0][1] + ' a los ' + r.velo[0][0] + ' ms)');
  ok(r.velo.length <= tolera, '2 · ' + nom + ': nada de fuera del grupo se ve tocando el vidrio (opacidad 0,05 o menos)' + (vv ? ': ' + vv[1] + ' (opacidad ' + vv[3] + ') toca ' + vv[2] + ' a los ' + vv[0] + ' ms, en ' + r.velo.length + ' cuadros. Detrás del vidrio se vería como una mancha blanca: el velo junto al vidrio (veloVidrio en js/alma-fisica.js, Decisión 141).' : ''));
  ok(!r.encima.length, '2 · ' + nom + ': nada de fuera del grupo pasa por delante de los botones del grupo' + (e ? ': ' + e[1] + ' (z ' + e[3] + ') encima de ' + e[2] + ' (z ' + e[4] + ') a los ' + e[0] + ' ms, en ' + r.encima.length + ' cuadros. Lo que vuela y no es del grupo va un escalón debajo (capaVuelo, Decisión 141).' : ''));
  if (caso && caso.agarra) ok(r.agarro && r.minAg > .9, '4 · ' + nom + ': la Carpeta agarrada se ve todo el tiempo (opacidad mínima ' + (r.minAg == null ? '—' : r.minAg.toFixed(2)) + '): va con su grupo, delante de su vidrio y debajo de la roca');
  const ap = r.apaga[0], tolAp = caso && caso.gira ? 3 : 0;
  ok(r.apaga.length <= tolAp, '5 · ' + nom + ': ningún botón de la barra se esconde después de verse' + (ap ? ': ' + ap[1] + ' a los ' + ap[0] + ' ms (' + r.apaga.length + ' veces). Lo que mira si la escena se ve usa AlmaApertura.seVe en alma/inicio.html (lo que el velo del vidrio esconde un momento sigue en escena; Decisión 141).' : ''));
  ok(!r.salta.length, '3 · ' + nom + ': nada cambia de capa mientras se ve' + (x ? ': ' + x[1] + ' pasó ' + x[3] + ' de ' + x[2] + ' a los ' + x[0] + ' ms (' + r.salta.length + ' veces).' : ''));
}
(async () => {
  const { s, base } = await servir();
  const CASOS = [];
  for (const a of ['cae', 'aparece', 'flota', 'decidido', 'globo']) CASOS.push({ W: 390, H: 844, app: true, apertura: a, nom: 'iPhone 390×844 (en la app), apertura ' + a });
  CASOS.push({ W: 393, H: 852, app: true, apertura: 'globo', nom: 'iPhone 393×852 con la isla simulada (en la app), apertura globo' });
  CASOS.push({ W: 844, H: 390, app: true, apertura: 'cae', nom: 'iPhone acostado 844×390 (en la app), apertura cae' });
  CASOS.push({ W: 820, H: 1180, app: true, apertura: 'cae', nom: 'iPad 820×1180 (en la app), apertura cae' });
  CASOS.push({ W: 820, H: 1180, app: true, apertura: 'decidido', nom: 'iPad 820×1180 (en la app), apertura decidido' });
  CASOS.push({ W: 1180, H: 820, app: true, apertura: 'flota', nom: 'iPad acostado 1180×820 (en la app), apertura flota' });
  CASOS.push({ W: 390, H: 844, app: false, apertura: 'flota', nom: 'iPhone 390×844 (en el navegador), apertura flota' });
  CASOS.push({ W: 390, H: 844, app: true, apertura: 'cae', conf: true, nom: 'iPhone 390×844 (en la app), con Conferencia y Modo calle a la vista, apertura cae' });
  CASOS.push({ W: 390, H: 844, app: true, apertura: 'cae', gira: { ms: 1400, W: 844, H: 390 }, nom: 'iPhone 390×844 que se acuesta a mitad de la caída (en la app), apertura cae' });
  CASOS.push({ W: 390, H: 844, app: true, apertura: 'aparece', agarra: true, nom: 'iPhone 390×844 (en la app), la roca agarra la Carpeta y la suelta' });
  CASOS.push({ W: 390, H: 844, app: true, reducir: true, nom: 'iPhone 390×844 (en la app), reducir movimiento' });
  CASOS.push({ W: 390, H: 844, app: true, vuelta: true, nom: 'iPhone 390×844 (en la app), de vuelta desde otra página' });
  try {
    const cr = await pw.chromium.launch();
    try { for (const c of CASOS) if (!process.env.APARICION_SOLO || c.nom.includes(process.env.APARICION_SOLO)) revisar(await abrir(cr, base, c), c.nom, c); } finally { await cr.close(); }
    let wk = null; try { wk = await pw.webkit.launch(); wk._esWebkit = true; } catch (e) { console.log('· WebKit de Playwright no está en esta máquina: no se probó en WebKit (npx playwright install webkit).'); }
    if (wk) try { for (const c of CASOS.filter((c) => c.W === 390 && c.app && !c.gira)) revisar(await abrir(wk, base, c), c.nom + ' · WebKit', c); } finally { await wk.close(); }
  } finally { s.close(); }
  process.exit(fallo);
})();

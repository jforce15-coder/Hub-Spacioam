/* LA ESQUINA LIMPIA AL CARGAR EL INICIO (Juan, 18-dic-2026: «En la esquina de arriba a la izquierda, al cargar la pantalla
   de inicio, aparece por un momento un objeto blanco. Es un error de código»). Lo típico: algo que se pinta en (0, 0) antes
   de recibir su lugar (un elemento fijo con left: 0; top: 0 que se ve un cuadro antes de que su código lo mueva).
   Abre el inicio de Alma de verdad, como en la app (con el puente webkit simulado) y como en el navegador, en un iPhone de
   390×844 y un iPad de 820×1180, y durante la carga (ESPERA ms) revisa en cada cuadro (requestAnimationFrame, ~16 ms):
   1. Ningún elemento visible y pintado (fondo, borde, imagen, svg o texto propio; opacidad > 0,05) tiene su esquina en
      (0, 0) ni se sale por el borde de la izquierda junto a la esquina (lo de pantalla completa no cuenta; lo que cae desde
      arriba en la apertura sí entra por el borde de arriba).
   2. En los cuadros de la pantalla (screencast) no aparece «por un momento» una mancha blanca en la esquina (ESQ px): ningún
      cuadro tiene MANCHA puntos blancos más que el último, ya quieto (lo que se queda, como el borde de vidrio de un botón,
      no cuenta), salvo el cuadro en blanco de antes de pintar la página.
   Tarda ~1 min, así que no frena el PR (CLAUDE.md §6): se corre a mano y la repiten los bots después de unir.
   Si falla, el mensaje dice qué elemento era y en qué milisegundo: dale su lugar antes de mostrarlo (o escóndelo hasta
   entonces). Uso: node .github/esquina-limpia-navegador.js
   Necesita playwright (npm i playwright; npx playwright install chromium). */
const fs = require('fs'), path = require('path'), http = require('http');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { try { ({ chromium } = require(path.join(__dirname, '..', 'pruebas', 'node_modules', 'playwright'))); } catch (e2) { console.log('::error::Falta playwright (npm i playwright; npx playwright install chromium)'); process.exit(1); } }
const R = path.join(__dirname, '..');
const ESPERA = 4000, ESQ = { w: 44, h: 60 }, BLANCO = 225, MANCHA = 40;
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
async function cargar(browser, base, W, H, app) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: W < 500, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript(([s, app, ESPERA]) => {
    try { localStorage.setItem('sa_auth', s); } catch (e) {}
    if (app) window.webkit = { messageHandlers: { alma: { postMessage: () => {} } } };   // la app (sin nada que salga a internet)
    const t0 = performance.now(); window.__esq = [];
    const pinta = (e, c) => {
      if (/^(img|svg|canvas|video|picture)$/i.test(e.tagName)) return true;
      if (c.backgroundImage !== 'none') return true;
      if (!/rgba\([^)]*, 0\)|transparent/.test(c.backgroundColor)) return true;
      if (parseFloat(c.borderTopWidth) > 0 && !/rgba\([^)]*, 0\)|transparent/.test(c.borderTopColor)) return true;
      for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent.trim()) return true;
      return false;
    };
    const mira = () => {
      const t = Math.round(performance.now() - t0);
      if (document.body) for (const e of document.body.querySelectorAll('*')) {
        const r = e.getBoundingClientRect();
        if (r.width < 4 || r.height < 4 || r.right <= 0 || r.bottom <= 0 || r.width > innerWidth * .6 || r.height > innerHeight * .6) continue;
        if (!((Math.abs(r.left) < 2 && Math.abs(r.top) < 2) || (r.left < -1 && r.top < 60))) continue;   // lo que cae desde arriba (la apertura) sí puede salir por el borde de arriba
        const c = getComputedStyle(e); if (!pinta(e, c)) continue;
        let o = 1, v = true; for (let a = e; a && a.nodeType === 1; a = a.parentElement) { const k = a === e ? c : getComputedStyle(a); if (k.display === 'none' || k.visibility === 'hidden') { v = false; break; } o *= +k.opacity; }
        if (!v || o <= .05) continue;
        const cls = String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).trim().split(/\s+/).slice(0, 3).join('.');
        window.__esq.push([t, e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (cls ? '.' + cls : ''), Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), +o.toFixed(2)]);
      }
      if (t < ESPERA) requestAnimationFrame(mira);
    };
    requestAnimationFrame(mira);
  }, [ses, app, ESPERA]);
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
  const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p), cuadros = [];
  cdp.on('Page.screencastFrame', (f) => { cuadros.push(Buffer.from(f.data, 'base64')); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });
  await p.goto(base + 'alma/inicio.html', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(ESPERA + 300);
  const lista = await p.evaluate(() => window.__esq);
  await cdp.send('Page.stopScreencast').catch(() => {});
  const manchas = await manchasBlancas(browser, cuadros, W);
  if (process.env.ESQ_GUARDAR) cuadros.forEach((b, i) => { fs.mkdirSync(process.env.ESQ_GUARDAR + '/' + W + (app ? '-app' : '-web'), { recursive: true }); fs.writeFileSync(process.env.ESQ_GUARDAR + '/' + W + (app ? '-app' : '-web') + '/' + String(i).padStart(3, '0') + '.png', b); });
  await ctx.close();
  return { lista, manchas, n: cuadros.length };
}
/* Cuenta los puntos blancos de la esquina de cada cuadro, leyéndolos en un canvas (sin otra dependencia). */
async function manchasBlancas(browser, cuadros, W) {
  if (!cuadros.length) return [];
  const ctx = await browser.newContext(), p = await ctx.newPage(), out = [];
  for (let i = 0; i < cuadros.length; i++) {
    const r = await p.evaluate(async ([src, ESQ, BLANCO, W]) => {
      const im = new Image(); im.src = src; await im.decode();
      const k = im.naturalWidth / W, c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      const todo = g.getImageData(0, 0, c.width, c.height).data; let blancos = 0; for (let j = 0; j < todo.length; j += 4 * 97) if (todo[j] > 250 && todo[j + 1] > 250 && todo[j + 2] > 250) blancos++;
      if (blancos > todo.length / 4 / 97 * .95) return -1;   // el cuadro en blanco de antes de pintar
      const d = g.getImageData(0, 0, Math.round(ESQ.w * k), Math.round(ESQ.h * k)).data; let n = 0;
      for (let j = 0; j < d.length; j += 4) if (d[j] > BLANCO && d[j + 1] > BLANCO && d[j + 2] > BLANCO) n++;
      return Math.round(n / (k * k));
    }, ['data:image/png;base64,' + cuadros[i].toString('base64'), ESQ, BLANCO, W]);
    if (r >= 0) out.push([i, r]);
  }
  await ctx.close();
  return out;
}
(async () => {
  const { s, base } = await servir();
  const browser = await chromium.launch();
  try {
    for (const [W, H, nom] of [[390, 844, 'iPhone 390×844'], [820, 1180, 'iPad 820×1180']]) {
      for (const app of [true, false]) {
        const { lista, manchas, n } = await cargar(browser, base, W, H, app), donde = nom + (app ? ' (en la app)' : ' (en el navegador)');
        const primero = lista[0];
        ok(!lista.length, '1 · ' + donde + ': nada visible se pinta en la esquina (0, 0) ni se sale por ella al cargar el inicio' +
          (primero ? ': ' + primero[1] + ' en (' + primero[2] + ', ' + primero[3] + '), ' + primero[4] + '×' + primero[5] + ', opacidad ' + primero[6] + ', a los ' + primero[0] + ' ms (' + lista.length + ' cuadros). Dale su lugar antes de mostrarlo.' : ''));
        const fin = manchas.length ? manchas[manchas.length - 1][1] : 0, peor = manchas.reduce((a, m) => (m[1] - fin > a[1] ? [m[0], m[1] - fin] : a), [0, 0]);
        ok(n > 10 && manchas.length > 10 && peor[1] < MANCHA, '2 · ' + donde + ': ninguna mancha blanca en la esquina de arriba a la izquierda (' + n + ' cuadros)' + (peor[1] >= MANCHA ? ': ' + peor[1] + ' puntos blancos de más (que luego se van) en el cuadro ' + peor[0] + ' de ' + n : ''));
      }
    }
  } finally { await browser.close(); s.close(); }
  process.exit(fallo);
})();

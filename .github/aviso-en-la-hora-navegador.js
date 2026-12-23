/* EL AVISO DEL INICIO VA DENTRO DE LA TARJETA DE LA HORA · la parte con navegador (Juan, 18-dic-2026, con la captura del
   iPhone: el aviso «Huésped escalado · toca para decidir» quedaba encima de la Barra de arriba y tapaba la hora y los
   botones: «el botón de archivo, settings y browser se quedan fijos, y toda la parte de la hora, el día… cuando entra una
   notificación, eso se va a cambiar y ahí se va a desplegar la notificación… y después se quita con animación y vuelve»).
   La parte sin navegador es .github/notif-ajustes.js (bloque 15) y corre en cada PR; esta abre el inicio de verdad y tarda
   (~2 min), así que no frena el PR (CLAUDE.md §6): se corre a mano y la repiten los bots al unir (.github/workflows/bots-prueba.yml) (docs/mapa-funciones.json,
   «aviso-en-la-hora»).
   En el iPhone (390×844, como la app: window.webkit), el iPhone acostado (844×390), el iPhone chico (320×568) y el iPad
   (820×1180) abre el inicio, hace que el Hub devuelva una decisión de ejemplo (mensajes_sin_leer, sin datos reales) y comprueba:
   1. El aviso sale dentro del lugar del aviso (#aviso-hora, el centro de la Barra de arriba): su rectángulo cabe en él, y
      no se estira de más (en el iPad y acostado, centrado y con su ancho tope).
   2. Carpeta, Navegador y Ajustes no se mueven (menos de MUEVE px: lo que flotan solos) ni quedan tapados.
   3. Mientras está, la hora y el saludo ceden (no se ven ni se tocan); el aviso mide 44 px o más de alto; el título se
      lee entero (no se corta).
   4. Al irse solo (BANNER_S), el aviso ya no está y la hora vuelve a verse.
   5. Tocarlo abre la decisión y vuelve la hora; deslizarlo hacia arriba lo recoge y vuelve la hora.
   6. Con la barra apartada (html.san-ocupada: el chat o una hoja), cuelga de la isla; si la barra vuelve antes de que se
      vaya, se muda a la hora y nunca queda encima de los botones.
   7. Dos decisiones a la vez: un solo aviso a la vista.
   Decisión 144 (docs/decisiones/144-el-aviso-va-en-la-hora.md)
   Uso:  node .github/aviso-en-la-hora-navegador.js [carpeta-de-cuadros]
   Necesita playwright (npm i playwright; npx playwright install chromium). */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const R = path.join(__dirname, '..');
const CUADROS = process.argv[2] || '';
const MUEVE = 4;   // los botones flotan solos 1 a 2 px (la barra está viva); el aviso de antes los empujaba más con la roca
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.otf': 'font/otf', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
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
/* Una decisión de ejemplo (nada real): pide algo, con sus respuestas rápidas y «Más tarde». */
const DECISION = { id: 'av:ejemplo-1', ts: Date.now(), decide: true, isla: 'accion', titulo: 'Huésped escalado', cara: { titulo: 'Huésped escalado', de: 'Alma' },
  contexto: { opciones: [{ texto: 'Lo veo yo', recomendada: true }, { texto: 'Más tarde', despues: true }] } };
async function pagina(browser, base, W, H) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript((s) => {
    try { localStorage.setItem('sa_auth', s); localStorage.removeItem('sad_vistos'); localStorage.removeItem('sad_callado'); } catch (e) {}
    window.webkit = { messageHandlers: { alma: { postMessage: () => {} } } };   // como la app de iPhone
  }, ses);
  await ctx.route('**/*', (route) => {
    const q = route.request(), u = q.url(), m = q.method();
    if (/script\.google(usercontent)?\.com/.test(u)) {
      let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
      const r = b.action === 'verify' ? { ok: true, profile: PERFIL } : b.action === 'mensajes_sin_leer' ? { ok: true, mensajes: ctx._dar || [] } : { ok: true, prueba: true };
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(r) });
    }
    if (/^https:\/\/hub\.spacioam\.com\//.test(u)) {
      let f = path.join(R, decodeURIComponent(new URL(u).pathname));
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!f.startsWith(R) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'no existe' });
      return route.fulfill({ status: 200, contentType: TIPOS[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    }
    if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"prueba":true}' });
    if (/onesignal|firebase|googletagmanager|google-analytics|elevenlabs/.test(u)) return route.abort();
    return route.continue();
  });
  ctx._dar = null; const p = await ctx.newPage(); p._errores = []; p.on('pageerror', (e) => p._errores.push(e.message));
  await p.goto(base + 'alma/inicio.html', { waitUntil: 'load' });
  await p.waitForTimeout(6500);   // el saludo se vuelve la hora (~2,5 s) y la barra queda quieta
  return { p, ctx };
}
/* Los botones de la barra: su rectángulo y si lo que hay en su centro son ellos (nadie los tapa). */
const botones = (p) => p.evaluate(() => ['b-arch', 'b-notas', 'b-ajustes'].map((id) => {
  const e = document.getElementById(id); if (!e || e.hidden) return null;
  const r = e.getBoundingClientRect(); if (!r.width) return null;
  const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return { id, x: r.left, y: r.top, w: r.width, h: r.height, libre: !!(t && (t === e || e.contains(t))), encima: t && !(t === e || e.contains(t)) ? (t.id || t.className || t.tagName) : '' };
}).filter(Boolean));
const DECISION2 = Object.assign({}, DECISION, { id: 'av:ejemplo-2', titulo: 'Llegada sin limpieza', cara: { titulo: 'Llegada sin limpieza', de: 'Alma' } });
const estado = (p) => p.evaluate(() => {
  const bs = document.querySelectorAll('.sa-destino-banner:not(.sale)'), b = bs[0], l = document.getElementById('aviso-hora'), h = document.getElementById('tb-hora');
  const rr = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
  const ti = b && b.querySelector('.ti');
  const entero = !ti || (b.classList.contains('angosto') ? ti.scrollHeight <= ti.clientHeight + 1 : ti.scrollWidth <= ti.clientWidth + 1);
  const det = document.querySelector('#tb-hora .th-p'), tocable = det ? getComputedStyle(det).pointerEvents !== 'none' : false;
  return { n: bs.length, banner: rr(b), lugar: rr(l), dentro: !!(b && l && l.contains(b)), enBody: !!(b && b.parentNode === document.body), entero, angosto: !!(b && b.classList.contains('angosto')),
    hora: h ? +getComputedStyle(h).opacity : 0, horaVis: h ? getComputedStyle(h).visibility : '', horaTocable: tocable, cede: document.documentElement.classList.contains('sad-en-hora'),
    decision: !!document.querySelector('.sa-destino-mensaje') };
});
const tapa = (a, b) => a && b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
async function cuadros(p, nombre, ms) {
  if (!CUADROS) return; fs.mkdirSync(CUADROS, { recursive: true });
  for (let t = 0; t < ms; t += 100) { await p.screenshot({ path: path.join(CUADROS, nombre + '-' + String(t).padStart(5, '0') + '.png'), clip: { x: 0, y: 0, width: p.viewportSize().width, height: 160 } }); await p.waitForTimeout(60); }
}
const llega = async (ctx, p, lista) => { ctx._dar = lista || [DECISION]; await p.evaluate(() => SADestino.sinLeer()); await p.waitForSelector('.sa-destino-banner', { timeout: 8000 }).catch(() => {}); };
const seFue = (p, ms) => p.waitForFunction(() => !document.querySelector('.sa-destino-banner'), null, { timeout: ms || 14000 }).then(() => true).catch(() => false);
(async () => {
  const { s, base } = await servir(); const b = await chromium.launch();
  try {
    /* 1 a 4: el camino de siempre, en cada tamaño */
    for (const [nom, W, H] of [['iphone', 390, 844], ['ipad', 820, 1180], ['acostado', 844, 390], ['chico', 320, 568]]) {
      const { p, ctx } = await pagina(b, base, W, H);
      const antes = await botones(p);
      await llega(ctx, p);
      await cuadros(p, nom + '-1-entra', 800); await p.waitForTimeout(CUADROS ? 200 : 1200);   // que termine de entrar
      if (CUADROS) await p.screenshot({ path: path.join(CUADROS, nom + '-2-aviso.png'), clip: { x: 0, y: 0, width: W, height: 160 } });
      const e = await estado(p), con = await botones(p);
      ok(!!e.banner, nom + ' · sale el aviso de la decisión de ejemplo');
      ok(e.dentro && e.lugar && e.banner.x >= e.lugar.x - 1 && e.banner.x + e.banner.w <= e.lugar.x + e.lugar.w + 1 && e.banner.y >= e.lugar.y - 8 && e.banner.y + e.banner.h <= e.lugar.y + e.lugar.h + 8,
        nom + ' · el aviso queda dentro de la Tarjeta de la hora (' + JSON.stringify(e.banner) + ' en ' + JSON.stringify(e.lugar) + ')');
      ok(e.banner && e.banner.w <= 420 * 1.25 + 1 && (!e.lugar || Math.abs((e.banner.x + e.banner.w / 2) - (e.lugar.x + e.lugar.w / 2)) < 2), nom + ' · no se estira de más y va centrado en el eje de la hora');
      ok(e.banner && e.banner.h >= 44, nom + ' · el aviso mide 44 px o más de alto');
      ok(e.entero, nom + ' · el título se lee entero' + (e.angosto ? ' (angosto: en dos renglones)' : ''));
      ok(e.hora < 0.1 && !e.horaTocable, nom + ' · la hora cede su lugar mientras está el aviso (opacidad ' + e.hora + ', sus partes no se tocan)');
      for (const a of antes) {
        const c = con.find((x) => x.id === a.id), bien = c && Math.abs(c.x - a.x) < MUEVE && Math.abs(c.y - a.y) < MUEVE && c.libre;
        ok(bien, nom + ' · ' + a.id + ' no se mueve ni queda tapado' + (bien ? '' : ' (' + JSON.stringify(a) + ' → ' + JSON.stringify(c) + ')'));
      }
      /* Espera a que se vaya solo; con carpeta, guarda los cuadros del último segundo y del que sigue (la salida). */
      const ultimos = [], t0 = Date.now();
      while (Date.now() - t0 < 14000 && await p.$('.sa-destino-banner')) {
        if (CUADROS) { ultimos.push(await p.screenshot({ clip: { x: 0, y: 0, width: W, height: 160 } })); if (ultimos.length > 4) ultimos.shift(); }
        await p.waitForTimeout(CUADROS ? 40 : 200);
      }
      if (CUADROS) ultimos.forEach((png, i) => fs.writeFileSync(path.join(CUADROS, nom + '-3-sale-a' + i + '.png'), png));
      await cuadros(p, nom + '-3-sale-b', 600);
      await p.waitForTimeout(900);
      const f = await estado(p);
      ok(!f.banner && f.hora > 0.9 && f.horaVis === 'visible' && !f.cede, nom + ' · al irse el aviso vuelve la hora (opacidad ' + f.hora + ')');
      ok(!p._errores.length, nom + ' · sin errores en la página' + (p._errores.length ? ': ' + p._errores.slice(0, 3).join(' | ') : ''));
      await ctx.close();
    }
    /* 5: tocarlo y deslizarlo hacia arriba */
    {
      const { p, ctx } = await pagina(b, base, 390, 844);
      await llega(ctx, p); await p.waitForTimeout(700);
      const c = await estado(p);
      await p.touchscreen.tap(c.banner.x + c.banner.w / 2, c.banner.y + c.banner.h / 2);
      await p.waitForTimeout(1200);
      const t = await estado(p);
      ok(t.decision && !t.banner && !t.cede, 'tocar · abre la decisión y el aviso se va de la hora');
      await ctx.close();
    }
    {
      const { p, ctx } = await pagina(b, base, 390, 844);
      await llega(ctx, p); await p.waitForTimeout(700);
      await p.evaluate(() => { const x = document.querySelector('.sa-destino-banner'), r = x.getBoundingClientRect(), o = { bubbles: true, pointerId: 1, clientX: r.left + 40 };
        x.dispatchEvent(new PointerEvent('pointerdown', Object.assign({ clientY: r.top + 30 }, o))); x.dispatchEvent(new PointerEvent('pointerup', Object.assign({ clientY: r.top - 20 }, o))); });
      const fue = await seFue(p, 2000); await p.waitForTimeout(700);
      const t = await estado(p);
      ok(fue && !t.cede && t.hora > 0.9 && !t.decision, 'deslizar hacia arriba · lo recoge y vuelve la hora');
      await ctx.close();
    }
    /* 6: con la barra apartada (el chat o una hoja) y la barra que vuelve antes de que se vaya */
    {
      const { p, ctx } = await pagina(b, base, 390, 844);
      const btn = await botones(p);
      await p.evaluate(() => document.documentElement.classList.add('san-ocupada')); await p.waitForTimeout(1000);
      await llega(ctx, p); await p.waitForTimeout(600);
      const a = await estado(p);
      ok(a.banner && a.enBody && !a.dentro, 'barra apartada · el aviso cuelga de la isla');
      await p.evaluate(() => document.documentElement.classList.remove('san-ocupada'));
      let peor = null;
      for (let t = 0; t < 1600; t += 100) {
        const e = await estado(p), bb = await botones(p);
        if (e.banner && !e.dentro) for (const x of bb) if (tapa(e.banner, x)) peor = peor || (t + ' ms: ' + x.id);
        await p.waitForTimeout(100);
      }
      const z = await estado(p);
      ok(z.dentro && z.n === 1, 'barra que vuelve · el aviso se muda a la hora (' + JSON.stringify(z.banner) + ')');
      ok(!peor, 'barra que vuelve · el aviso nunca queda encima de Carpeta, Navegador o Ajustes' + (peor ? ' (' + peor + ')' : ''));
      await p.evaluate(() => document.documentElement.classList.add('san-ocupada')); await p.waitForTimeout(1300);
      const y = await estado(p);
      ok(!y.banner || (y.enBody && !y.dentro), 'barra que se aparta · el aviso no se queda escondido con ella (cuelga de la isla o ya se fue)');
      ok(!p._errores.length, 'barra apartada · sin errores en la página');
      await ctx.close();
    }
    /* 7: dos decisiones a la vez */
    {
      const { p, ctx } = await pagina(b, base, 390, 844);
      await llega(ctx, p, [DECISION, DECISION2]); await p.waitForTimeout(500);
      await p.evaluate(() => SADestino.sinLeer()); await p.waitForTimeout(1500);
      const e = await estado(p);
      ok(e.n === 1 && e.dentro, 'dos decisiones · un solo aviso a la vista, en la hora');
      await ctx.close();
    }
  } finally { await b.close(); s.close(); }
  process.exit(fallo);
})();

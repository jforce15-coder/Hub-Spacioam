/* LA ROCA SIEMPRE VISIBLE · la parte con navegador (Juan, 4-dic-2026: «en cualquier pantalla siempre tiene que estar el
   botón roca de Alma presente, visible. Si se pone una notificación, nunca tapa al botón roca»). La parte sin navegador
   (cada página la carga, ningún z-index pasa el tope) es .github/roca-siempre.js y corre en cada PR; esta abre las
   pantallas de verdad y tarda (unos minutos), así que no frena el PR (CLAUDE.md §6): la corren los bots después de unir
   (.github/workflows/bots-prueba.yml, trabajo «armazon»; docs/mapa-funciones.json, «roca-siempre»).
   A 390 × 844 abre el inicio de Alma y cada hoja que encuentra (Ajustes, Pendientes, el Tablero, el chat, una hoja de
   pantalla completa y un aviso puestos encima a propósito) y comprueba con elementFromPoint, en el centro de la roca,
   que lo de arriba es la roca. Con una hoja encima, además, que la roca se fue a una esquina y no cambió de tamaño
   mientras viajaba. Después, lo mismo en otras páginas (una hoja y un aviso encima) y que las páginas que antes no
   tenían roca ahora la muestran.
   Antes, la apertura cuadro a cuadro (a 390 × 844 y a 1024 × 1366) y unas escenas de la siesta que llevan botones: en cada
   cuadro, en el centro de la roca y en cuatro puntos de su borde, ningún botón con física (lo que cae, lo que la roca lleva)
   está antes que la roca en elementsFromPoint (la capa de vuelo de js/alma-fisica.js y el orden de la escena de sa-nav).
   Uso:  node .github/roca-siempre-navegador.js [--capturas <carpeta>] [--partes 1,2b]   (sin partes, todas: 0 la apertura ·
   1 el inicio, sus hojas y su chat · 2 otras páginas · 2b los botones de una hoja · 2c las órbitas · 3 las de antes sin roca · 4 el Kindle)
   Necesita playwright (npm i playwright; npx playwright install chromium). Todo lo que iría al servidor se contesta aquí
   con datos de prueba: nada sale a internet salvo las fuentes. */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const R = path.join(__dirname, '..');
const ARG = process.argv.slice(2), FOTOS = ARG.includes('--capturas') ? ARG[ARG.indexOf('--capturas') + 1] : '';
const PARTES = ARG.includes('--partes') ? ARG[ARG.indexOf('--partes') + 1].split(',') : [], va = (n) => !PARTES.length || PARTES.includes(n);
if (PARTES.some((n) => !['0', '1', '2', '2b', '2c', '3', '4'].includes(n))) { console.log('::error::--partes: 0, 1, 2, 2b, 2c, 3 o 4'); process.exit(1); }
const { EXCEPCIONES } = require('./roca-siempre.js');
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
async function contexto(browser, vp) {
  const ctx = await browser.newContext({ viewport: vp || { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript((s) => { try { localStorage.setItem('sa_auth', s); } catch (e) {} }, ses);
  await ctx.route('**/*', (route) => {
    const q = route.request(), u = q.url(), m = q.method();
    if (/script\.google(usercontent)?\.com/.test(u)) {
      let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
      const j = b.action === 'verify' ? { ok: true, profile: PERFIL } : { ok: true, prueba: true };
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(j) });
    }
    if (/^https:\/\/hub\.spacioam\.com\//.test(u)) {   // esta copia, no la publicada
      let f = path.join(R, decodeURIComponent(new URL(u).pathname));
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!f.startsWith(R) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'no existe' });
      return route.fulfill({ status: 200, contentType: TIPOS[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    }
    if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"prueba":true}' });
    if (/onesignal|firebase|googletagmanager|google-analytics|elevenlabs/.test(u)) return route.abort();
    return route.continue();
  });
  return ctx;
}

/* Lo de arriba en el centro de la roca: ¿es la roca? (la piedra o el botón de sa-nav) */
const arriba = (page) => page.evaluate(() => {
  const S = window.SANav; if (!S || !S.tapada) return { sinNav: true };
  const t = S.tapada(); if (!t.roca) return { sinRoca: true, t };
  const e = document.elementFromPoint(t.roca.x, t.roca.y), roca = e && e.closest('#sa-nav-root .san-rock, #sa-nav-root .san-face, .san-dockhost .san-face, .san-slothost .san-face');
  const n = (x) => x ? x.tagName.toLowerCase() + (x.id ? '#' + x.id : '') + (typeof x.className === 'string' && x.className ? '.' + x.className.trim().split(/\s+/).slice(0, 2).join('.') : '') : '(nada)';
  return { es: !!roca, top: n(e), t, W: innerWidth, H: innerHeight };
});
/* Sigue el centro y el diámetro de la roca cuadro a cuadro durante ms: ¿cambió de tamaño mientras se movía? */
const viaje = (page, ms) => page.evaluate((ms) => new Promise((fin) => {
  const L = [], t0 = performance.now();
  (function paso() { const t = window.SANav.tapada(); if (t.roca) L.push(t.roca); if (performance.now() - t0 < ms) requestAnimationFrame(paso); else fin(L); })();
}), ms);
function sinCrecerAndando(L) {
  for (let i = 1; i < L.length; i++) {
    /* tam: el tamaño de la roca sin la respiración (la piedra respira igual quieta o andando) */
    const mueve = Math.hypot(L[i].x - L[i - 1].x, L[i].y - L[i - 1].y) > 1.5, crece = Math.abs(L[i].tam - L[i - 1].tam) > 1;
    if (mueve && crece) return { i, de: { d: L[i - 1].tam }, a: { d: L[i].tam } };
  }
  return null;
}
const esquina = (a) => a.t.roca && ((a.t.roca.x < a.W * .3 || a.t.roca.x > a.W * .7) && (a.t.roca.y < a.H * .3 || a.t.roca.y > a.H * .7));
async function foto(page, nombre) { if (!FOTOS) return; fs.mkdirSync(FOTOS, { recursive: true }); await page.screenshot({ path: path.join(FOTOS, nombre + '.png') }); }
const espera = (page, ms) => page.waitForTimeout(ms);

/* Lo que tiene física (js/alma-fisica.js) y pasa por delante de la roca en el centro y en 4 puntos de su borde (60 % del
   radio). Solo cuenta un punto donde de verdad está la roca (debajo de todo, en elementsFromPoint). Los cuerpos reciben
   toques solo para esta prueba (pointer-events: none los esconde de elementsFromPoint, no de la vista). */
function porDelante() {
  const rock = document.querySelector('#sa-nav-root .san-ov .san-rock'), S = window.SANav, t = S && S.tapada ? S.tapada() : null;
  if (!rock || !t || !t.roca || document.body.classList.contains('abriendo')) return null;
  const r = rock.getBoundingClientRect(); if (!r.width) return null;
  const c = { x: r.left + r.width / 2, y: r.top + r.height / 2 }, rr = r.width / 2 * .6, out = [];
  for (const p of [[0, 0], [rr, 0], [-rr, 0], [0, rr], [0, -rr]]) {
    const L = document.elementsFromPoint(c.x + p[0], c.y + p[1]), k = L.findIndex((e) => e === rock || rock.contains(e));
    if (k < 0) continue;
    for (let i = 0; i < k; i++) {
      const fi = L[i].closest('[data-fisica], .pob-s .an, #orbita > *');
      if (fi && getComputedStyle(fi).opacity !== '0') { out.push(fi.id || fi.getAttribute('data-a') || String(fi.className).split(' ')[0]); break; }
    }
  }
  return out;
}
const tocables = () => { const st = document.createElement('style'); st.id = 'prueba-tocables'; st.textContent = '[data-fisica], .pob-s .an, #orbita > * { pointer-events: auto !important; }'; (document.head || document.documentElement).appendChild(st); };
/* La apertura cuadro a cuadro, desde que se carga la página hasta ms después. */
const grabarApertura = ({ ms, porDelanteTxt }) => {
  const fn = new Function('return (' + porDelanteTxt + ')')();
  window.__apertura = []; const t0 = performance.now();
  (function paso() {
    if (document.head && !document.getElementById('prueba-tocables')) { const st = document.createElement('style'); st.id = 'prueba-tocables'; st.textContent = '[data-fisica], .pob-s .an, #orbita > * { pointer-events: auto !important; }'; document.head.appendChild(st); }
    const d = document.body ? fn() : null; if (d) window.__apertura.push({ t: Math.round(performance.now() - t0), d });
    if (performance.now() - t0 < ms) requestAnimationFrame(paso);
  })();
};
const resumen = (L) => { const q = {}; L.filter((c) => c.d.length).forEach((c) => c.d.forEach((n) => { q[n] = q[n] || [c.t, c.t]; q[n][1] = c.t; })); return Object.keys(q).map((n) => n + ' (' + q[n][0] + '–' + q[n][1] + ' ms)').join(', '); };

/* Una hoja de pantalla completa y un aviso puestos encima a propósito, en el z-index más alto que permite el tope. */
const ponerHoja = (page) => page.evaluate(() => {
  const h = document.createElement('div'); h.id = 'prueba-hoja'; h.setAttribute('role', 'dialog');
  h.style.cssText = 'position:fixed;inset:0;z-index:var(--sa-capa-tope);background:#F3EFEA;display:flex;flex-direction:column;justify-content:space-between;padding:60px 20px 40px;font:500 15px Montserrat,system-ui';
  h.innerHTML = '<b style="font:500 26px Montserrat,system-ui">Hoja de prueba</b><p>Una hoja de pantalla completa con el z-index más alto que puede usar una página.</p><div style="display:flex;justify-content:center"><button style="width:160px;height:48px;border-radius:24px;border:0;background:#3E3F3F;color:#fff">Listo</button></div>';
  document.body.appendChild(h);
});
const quitarHoja = (page) => page.evaluate(() => { const h = document.getElementById('prueba-hoja'); if (h) h.remove(); });
const ponerAviso = (page) => page.evaluate(() => {
  const t = window.SANav.tapada(); if (!t.roca) return false;
  const a = document.createElement('div'); a.id = 'prueba-aviso'; a.setAttribute('role', 'status'); a.textContent = 'Aviso de prueba: se guardó';
  a.style.cssText = 'position:fixed;left:50%;top:' + (t.roca.y - 22) + 'px;transform:translateX(-50%);z-index:var(--sa-capa-tope);padding:12px 18px;border-radius:22px;background:#3E3F3F;color:#fff;font:500 13px Montserrat,system-ui;white-space:nowrap';
  document.body.appendChild(a); return true;
});
const avisoFuera = (page) => page.evaluate(() => {
  const a = document.getElementById('prueba-aviso'), t = window.SANav.tapada(); if (!a || !t.roca) return null;
  const r = a.getBoundingClientRect(), c = t.roca, rr = c.d / 2;
  return !(r.left < c.x + rr && r.right > c.x - rr && r.top < c.y + rr && r.bottom > c.y - rr);
});

(async () => {
  const srv = await servir();
  const browser = await chromium.launch();
  const ctx = await contexto(browser);
  const page = await ctx.newPage();
  const errores = []; page.on('pageerror', (e) => errores.push(e.message));
  /* También los errores anotados en la consola (el cuadro de las órbitas anota el suyo y sigue): menos los de red. */
  const consola = (pg, que) => pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_/.test(m.text())) errores.push(que + 'consola: ' + m.text()); });
  consola(page, '');

  /* 0 · la apertura cuadro a cuadro: lo que cae pasa por debajo de la roca (la capa de vuelo), en el iPhone y en el iPad */
  for (const vp of va('0') ? [{ width: 390, height: 844 }, { width: 1024, height: 1366 }] : []) {
    const c0 = await contexto(browser, vp); await c0.addInitScript(grabarApertura, { ms: 7000, porDelanteTxt: porDelante.toString() });
    const p0 = await c0.newPage(); p0.on('pageerror', (e) => errores.push('apertura: ' + e.message)); consola(p0, 'apertura: ' + '');
    await p0.goto(srv.base + 'alma/inicio.html', { waitUntil: 'load' }); await espera(p0, 7500);
    const L = await p0.evaluate(() => window.__apertura || []), mal = L.filter((c) => c.d.length);
    const cayo = await p0.evaluate(() => { const e = window.AlmaFisica && AlmaFisica.estado(); return !!(e && e.plan && e.plan.cuerpos.length); });
    ok(L.length > 60 && cayo && !mal.length, 'apertura ' + vp.width + '×' + vp.height + ': en ' + L.length + ' cuadros ningún botón pasa por delante de la roca' +
      (!cayo ? ' (no hubo caída: AlmaFisica.gravedad no corrió)' : '') + (mal.length ? ' — en ' + mal.length + ' cuadros: ' + resumen(L) : ''));
    ok(await p0.evaluate(() => ![...document.querySelectorAll('[style*="z-index"]')].some((e) => e.style.zIndex === String(window.SANav.capa().vuelo))), 'apertura ' + vp.width + '×' + vp.height + ': al terminar, cada capa volvió a la suya (nada se queda en la capa de vuelo)');
    if (vp.width === 390) {
      /* las escenas de la siesta que llevan o tocan un botón: lo que la roca tiene o toca va debajo de ella */
      await p0.evaluate(tocables);
      for (const e of [{ invitado: 'noel', escena: 'regalo' }, { invitado: 'noel', escena: 'regalo', variante: 1, espejo: true }, { invitado: 'brinco', escena: 'aplasta' }, { invitado: 'duende', escena: 'envuelve', variante: 1, espejo: true }]) {
        const r = await p0.evaluate(([e, txt]) => new Promise((fin) => {
          const fn = new Function('return (' + txt + ')')(), h = window.SANav.siesta({ probar: e }); if (!h.hecho) return fin(null);
          const L = [], t0 = performance.now();
          (function paso() { const S = window.SANav.siesta(), d = fn(); if (d) L.push({ t: Math.round(performance.now() - t0), d }); if ((S.escena || S.vuelve) && performance.now() - t0 < 15000) requestAnimationFrame(paso); else fin(L); })();
        }), [e, porDelante.toString()]);
        if (!r) { ok(false, 'siesta ' + e.invitado + '/' + e.escena + ': no salió (SANav.siesta probar)'); continue; }
        const m = r.filter((c) => c.d.length);
        ok(r.length > 30 && !m.length, 'siesta ' + e.invitado + '/' + e.escena + (e.espejo ? ' (espejo)' : '') + ': en ' + r.length + ' cuadros nada de lo que la roca lleva o toca pasa por delante' + (m.length ? ' — ' + resumen(r) : ''));
        await espera(p0, 1200);
      }
      await foto(p0, '0-apertura-reposo');
    }
    await c0.close();
  }

  /* 1 · el inicio de Alma */
  if (va('1')) {
  await page.goto(srv.base + 'alma/inicio.html', { waitUntil: 'load' }); await espera(page, 4500);
  let a = await arriba(page);
  ok(a.es, 'inicio: la roca se ve y nada la tapa (arriba: ' + a.top + ')');
  const antes = a.t.roca;
  await foto(page, '1-inicio');

  /* Las hojas del inicio: se abren como las abre una persona (o, si su botón no está a la vista, con su clase) */
  const hojas = [
    { n: 'Ajustes', hueco: '#aj-alma', abre: async () => { await page.locator('#b-ajustes').click({ timeout: 3000, force: true }); }   /* force: el botón levita (nunca está «quieto» para Playwright) */, cierra: async () => { await page.keyboard.press('Escape'); await page.evaluate(() => { const v = document.getElementById('velo'); if (v) v.click(); }); } },
    { n: 'Pendientes', abre: async () => { await page.evaluate(() => window.SANav.pendientes && window.SANav.pendientes()); }, cierra: async () => { await page.evaluate(() => { const x = document.querySelector('#sa-nav-root .san-pend-x'); if (x) x.click(); }); } },
    { n: 'Tablero', abre: async () => { await page.evaluate(() => window.AlmaTablero && AlmaTablero.abrir()); await page.waitForTimeout(1500); }, cierra: async () => { await page.evaluate(() => { const x = document.querySelector('.tbo-volver'); if (x) x.click(); }); await page.waitForTimeout(1500); } },
    { n: 'Hoja de pantalla completa (prueba)', abre: () => ponerHoja(page), cierra: () => quitarHoja(page) }
  ];
  for (const h of hojas) {
    try { await h.abre(); } catch (e) { ok(false, 'inicio · ' + h.n + ': no se pudo abrir (' + e.message.split('\n')[0] + ')'); continue; }
    const L = await viaje(page, 2400);
    a = await arriba(page);
    ok(a.es, 'inicio · ' + h.n + ' abierta: lo de arriba en el centro de la roca es la roca (arriba: ' + a.top + ')');
    /* Una hoja con hueco (Ajustes: #aj-alma, data-sa-hueco): la roca viva se sienta en él y la quieta de adentro no se dibuja.
       Una sola Alma (Juan, 15-dic-2026: «Debería estar solo la del menú»): antes el velo la mandaba a una esquina. */
    if (h.hueco) {
      const hu = await page.evaluate((sel) => { const b = document.querySelector(sel), r = b && b.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2, viva: b.classList.contains('viva') } : null; }, h.hueco);
      const en = hu && a.t.roca && a.t.lugar === 'hueco' && Math.hypot(a.t.roca.x - hu.x, a.t.roca.y - hu.y) < 6;
      ok(en && hu.viva, 'inicio · ' + h.n + ': una sola Alma, la roca viva en su hueco del menú (' + h.hueco + ') y sin la copia quieta' + (en && hu.viva ? '' : ' (' + JSON.stringify({ lugar: a.t.lugar, roca: a.t.roca, hueco: hu }) + ')'));
    } else if (a.t.hoja) ok(esquina(a), 'inicio · ' + h.n + ': la roca se fue a una esquina (' + Math.round(a.t.roca.x) + ', ' + Math.round(a.t.roca.y) + ')');
    const mal = sinCrecerAndando(L);
    ok(!mal, 'inicio · ' + h.n + ': la roca no cambia de tamaño mientras se mueve' + (mal ? ' (cuadro ' + mal.i + ': ' + Math.round(mal.de.d) + ' → ' + Math.round(mal.a.d) + ' px)' : ''));
    await foto(page, '2-inicio-' + h.n.split(' ')[0].toLowerCase());
    await h.cierra(); await espera(page, 2600);
  }
  a = await arriba(page);
  ok(a.es && !a.t.on && antes && Math.hypot(a.t.roca.x - antes.x, a.t.roca.y - antes.y) < 12, 'inicio: cerradas las hojas, la roca vuelve a su lugar y baja a su capa' + (a.es && !a.t.on && antes && Math.hypot(a.t.roca.x - antes.x, a.t.roca.y - antes.y) < 12 ? '' : ' (' + JSON.stringify({ es: a.es, top: a.top, t: a.t, antes }) + ')'));

  /* El aviso encima de la roca: se aparta */
  ok(await ponerAviso(page), 'inicio: se pone un aviso (role=status) justo encima de la roca');
  await espera(page, 600);
  a = await arriba(page);
  ok(a.es, 'inicio · aviso: la roca sigue arriba (arriba: ' + a.top + ')');
  ok(await avisoFuera(page), 'inicio · aviso: el aviso se apartó del rectángulo de la roca');
  await foto(page, '3-inicio-aviso');
  await page.evaluate(() => { const x = document.getElementById('prueba-aviso'); if (x) x.remove(); });

  /* El chat de Alma: la roca va al pie, junto al cuadro */
  try {
    await page.locator('#sa-nav-root [data-a=chat]').first().click({ timeout: 3000 }); await espera(page, 1400);
    /* La roca viva es la hija directa de .san-ov. Desde el 29-dic-2026 (#2354) el Tablero deja guardada ahí adentro otra, quieta y sin
       verse (.tbo-ent-roca, el buscador de Entretenimiento): con «.san-ov .san-rock» se medía esa y no la del pie. */
    const chat = await page.evaluate(() => {
      const s = document.querySelector('#sa-nav-root .san-ov>.san-rock'), r = s && s.getBoundingClientRect(); if (!r || !r.width) return null;
      const x = r.left + r.width / 2, y = r.top + r.height / 2, e = document.elementFromPoint(x, y);
      return { es: !!(e && (s === e || s.contains(e) || e.closest('.san-send'))), top: e ? e.tagName + '.' + e.className : '', ve: s.checkVisibility({ opacityProperty: true, visibilityProperty: true }), pie: y > innerHeight * .8 && x > innerWidth / 2, x: Math.round(x), y: Math.round(y) };
    });
    ok(chat && chat.es && chat.ve && chat.pie, 'inicio · chat: la roca del pie se ve' + (chat ? ' (en ' + chat.x + ', ' + chat.y + '; arriba: ' + chat.top + ')' : ''));
    await foto(page, '4-inicio-chat');
  } catch (e) { ok(false, 'inicio · chat: no se pudo abrir (' + e.message.split('\n')[0] + ')'); }
  }
  await ctx.close();

  /* 2 · otras páginas con la roca de siempre: una hoja y un aviso encima */
  for (const pag of va('2') ? ['alma/proyectos.html', 'alma/claudio.html', 'usuarios.html'] : []) {
    const c2 = await contexto(browser), p2 = await c2.newPage(); p2.on('pageerror', (e) => errores.push(pag + ': ' + e.message)); consola(p2, pag + ': ' + '');
    await p2.goto(srv.base + pag, { waitUntil: 'load' }); await espera(p2, 2500);
    let b = await arriba(p2);
    if (b.sinNav || b.sinRoca) { ok(false, pag + ': no tiene la roca'); await c2.close(); continue; }
    ok(b.es, pag + ': la roca se ve (arriba: ' + b.top + ')');
    await ponerHoja(p2); const L = await viaje(p2, 1500); b = await arriba(p2);
    ok(b.es && b.t.encima, pag + ' · hoja encima: la roca sube a su capa (arriba: ' + b.top + ')');
    const mal = sinCrecerAndando(L); ok(!mal, pag + ' · hoja encima: la roca no cambia de tamaño mientras se mueve');
    if (pag === 'alma/proyectos.html') await foto(p2, '5-proyectos-hoja');
    await quitarHoja(p2); await espera(p2, 1500);
    b = await arriba(p2); ok(b.es && !b.t.encima, pag + ': sin la hoja, la roca baja a su capa de siempre');
    await c2.close();
  }

  /* 2b · La roca no tapa los botones de una hoja (Juan, 18-dic-2026, captura de Progreso de cada pedido; Decisión 140):
     la hoja de la página queda debajo de la roca (z-index más bajo) y la roca se aparta de sus botones; al cerrarla, vuelve.
     Decisión 140 (docs/decisiones/140-la-roca-no-tapa-los-botones-de-una-hoja.md) */
  if (va('2b')) {
    const c5 = await contexto(browser);
    await c5.addInitScript(() => {
      window.ALMA_PROGRESO = (a) => a !== 'progreso_lista' ? { ok: true } : { ok: true, max: 5, fijados: [], linea: ['recibido', 'analizando', 'construyendo', 'probando', 'unido', 'publicado', 'en_app'], etapas: [], roles: {},
        pedidos: [{ id: 'p1', nombre: 'Pedido de prueba', etapa: { n: 6, t: 'En tu app', quien: 'Navegador', rol: 'navegador', frase: 'Ya está en tu app', tono: 'listo', hecho: true },
          log: [{ k: 'recibido', t: 'Recibido', frase: 'Lo recibí', ts: Date.now() - 3e6 }, { k: 'en_app', t: 'En tu app', frase: 'Ya está', ts: Date.now() - 1e6 }], prs: ['https://github.com/o/r/pull/1'] }] };
    });
    const p5 = await c5.newPage(); p5.on('pageerror', (e) => errores.push('progreso: ' + e.message)); consola(p5, 'progreso: ' + '');
    await p5.goto(srv.base + 'alma/progreso.html', { waitUntil: 'load' }); await espera(p5, 2500);
    const antes5 = (await arriba(p5)).t.roca;
    /* La lista llena el ancho: la roca vive en su ranura del encabezado y, bajando, nunca queda sobre una tarjeta a la vista
       (Juan, 22-dic-2026, foto del Progreso; Decisión 155 (docs/decisiones/155-el-progreso-dice-la-verdad.md)). */
    await p5.evaluate(() => { const f = document.querySelector('button.fila'); for (let i = 0; i < 24; i++) f.parentNode.appendChild(f.cloneNode(true)).classList.add('de-prueba'); });
    const sobre = [];
    for (const y of [0, 500, 1100, 1e6]) {
      await p5.evaluate((v) => window.scrollTo(0, v), y); await espera(p5, 900);
      const q = await p5.evaluate(() => { const t = window.SANav.tapada().roca, cab = document.getElementById('cab').getBoundingClientRect().bottom; if (!t) return 'sin roca';
        const hay = [...document.querySelectorAll('.fila, .fil, .redondo, #titulo, #por-que-espera')].filter((e) => { const b = e.getBoundingClientRect(), arr = e.classList.contains('fila') ? Math.max(b.top, cab) : b.top; if (!b.width || b.bottom <= arr) return false;
          const x = Math.max(b.left, Math.min(t.x, b.right)), yy = Math.max(arr, Math.min(t.y, b.bottom)); return Math.hypot(x - t.x, yy - t.y) < t.d / 2 - 1; });
        return hay.length ? hay[0].textContent.slice(0, 40) || hay[0].className : ''; });
      if (q) sobre.push(y + ': ' + q);
    }
    ok(!sobre.length, 'progreso · lista larga, arriba, en medio y al final: la roca no tapa ninguna tarjeta' + (sobre.length ? ' (' + sobre.join(' · ') + ')' : ''));
    await foto(p5, '5a-progreso-lista');
    await p5.evaluate(() => { document.querySelectorAll('.de-prueba').forEach((e) => e.remove()); window.scrollTo(0, 0); }); await espera(p5, 900);
    await p5.evaluate(() => document.querySelector('button.fila').click()); await espera(p5, 2500);
    const bajo = await p5.evaluate(() => {
      const t = window.SANav.tapada(); if (!t.roca) return ['sin roca'];
      const r = t.roca.d / 2;
      return [...document.querySelectorAll('#det-bot .boton')].filter((b) => { const q = b.getBoundingClientRect(), x = Math.max(q.left, Math.min(t.roca.x, q.right)), y = Math.max(q.top, Math.min(t.roca.y, q.bottom)); return Math.hypot(x - t.roca.x, y - t.roca.y) < r; }).map((b) => b.textContent);
    });
    ok(!bajo.length, 'progreso · hoja con botones: la roca no tapa ninguno' + (bajo.length ? ' (tapa: ' + bajo.join(', ') + ')' : ''));
    await foto(p5, '5b-progreso-hoja');
    await p5.evaluate(() => document.getElementById('det-cerrar').click()); await espera(p5, 2500);
    const desp5 = (await arriba(p5)).t.roca;
    ok(antes5 && desp5 && Math.hypot(antes5.x - desp5.x, antes5.y - desp5.y) < 12, 'progreso · hoja cerrada: la roca vuelve a su lugar');
    /* Una hoja de abajo (la mitad de la pantalla, sin fondo, como la de health/): la roca se aparta y se QUEDA en su esquina
       (antes iba y venía cada segundo: la hoja no cubre la esquina); al quitarla, vuelve. */
    await p5.evaluate(() => {
      const h = document.createElement('div'); h.id = 'prueba-media'; h.setAttribute('role', 'dialog');
      h.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:50vh;z-index:5;background:#fff;border-radius:24px 24px 0 0;padding:20px;display:flex;align-items:flex-end;justify-content:center';
      h.innerHTML = '<button style="width:220px;height:48px;margin-bottom:40px">Botón de la hoja</button>'; document.body.appendChild(h);
      const b = h.querySelector('button'), t = window.SANav.tapada().roca; b.style.position = 'fixed'; b.style.left = (t.x - 110) + 'px'; b.style.top = (t.y - 24) + 'px';
    });
    await espera(p5, 2500); const m1 = (await arriba(p5)).t.roca; await espera(p5, 2000); const m2 = (await arriba(p5)).t.roca;
    const lejos = (q) => q && antes5 && Math.hypot(q.x - antes5.x, q.y - antes5.y) > 40;
    ok(lejos(m1) && lejos(m2) && Math.hypot(m1.x - m2.x, m1.y - m2.y) < 6, 'progreso · hoja de abajo (50 %): la roca se aparta y se queda en la misma esquina (no va y viene)' + (m1 && m2 ? ' (' + Math.round(m1.x) + ',' + Math.round(m1.y) + ' → ' + Math.round(m2.x) + ',' + Math.round(m2.y) + ')' : ''));
    await p5.evaluate(() => document.getElementById('prueba-media').remove()); await espera(p5, 2500);
    const m3 = (await arriba(p5)).t.roca;
    ok(m3 && Math.hypot(antes5.x - m3.x, antes5.y - m3.y) < 12, 'progreso · hoja de abajo quitada: la roca vuelve a su lugar');
    /* Una hoja corta (30 %: una confirmación en el iPhone): también cuenta; la roca no se queda sobre su botón. */
    await p5.evaluate(() => {
      const h = document.createElement('div'); h.id = 'prueba-corta'; h.setAttribute('role', 'alertdialog');
      h.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:30vh;z-index:5;background:#fff;border-radius:24px 24px 0 0';
      h.innerHTML = '<button style="position:fixed;width:200px;height:48px">Confirmar</button>'; document.body.appendChild(h);
      const b = h.querySelector('button'), t = window.SANav.tapada().roca; b.style.left = (t.x - 100) + 'px'; b.style.top = (t.y - 24) + 'px';
    });
    await espera(p5, 2500);
    const corta = await p5.evaluate(() => { const t = window.SANav.tapada().roca, q = document.querySelector('#prueba-corta button').getBoundingClientRect(); if (!t) return false;
      const x = Math.max(q.left, Math.min(t.x, q.right)), y = Math.max(q.top, Math.min(t.y, q.bottom)); return Math.hypot(x - t.x, y - t.y) >= t.d / 2; });
    ok(corta, 'progreso · hoja corta (30 %): la roca no tapa su botón');
    await p5.evaluate(() => document.getElementById('prueba-corta').remove()); await espera(p5, 2500);
    await c5.close();
  }
  /* 2c · Las órbitas sin la roca a la vista (una escena, la apertura): el cuadro sigue y los nombres no se congelan encima
     de lo que nace después (Juan, 18-dic-2026: «Moment» debajo de «Imagen de cabañas»; Decisión 140). */
  if (va('2c')) {
    const c6 = await contexto(browser), p6 = await c6.newPage(); p6.on('pageerror', (e) => errores.push('órbitas sin roca: ' + e.message)); consola(p6, 'órbitas sin roca: ' + '');
    await p6.goto(srv.base + 'alma/inicio.html', { waitUntil: 'load' }); await espera(p6, 4500);
    await p6.evaluate(() => window.AlmaOrbita && AlmaOrbita.probar([{ id: 'mp1', nombre: 'Pedido de prueba', paso: 'En desarrollo', fuente: 'desarrollo', estado: 'en_curso', fase: 'plan', desde: Date.now() }]));
    await espera(p6, 2500);
    const sigue = await p6.evaluate(() => new Promise((fin) => {
      const st = document.createElement('style'); st.textContent = '#sa-nav-root .san-rock { visibility: hidden !important; }'; document.head.appendChild(st);
      setTimeout(() => { st.remove(); const s = document.querySelector('.pob-s'), t1 = s && s.style.transform; setTimeout(() => fin(!!s && s.style.transform !== t1), 1500); }, 800);
    }));
    ok(sigue, 'inicio · órbitas: sin la roca a la vista un momento, los anillos y sus nombres siguen andando');
    await c6.close();
    /* Con Alma guía encendida (#guia-demo cambia sus botones cada 4 s): ningún nombre de la órbita se queda encima de su
       frase o de sus botones más de 0,8 s (lo que tarda el nombre en apartarse), ni cuando un botón nace justo encima. */
    const c7 = await contexto(browser), p7 = await c7.newPage(); p7.on('pageerror', (e) => errores.push('órbitas y Alma guía: ' + e.message)); consola(p7, 'órbitas y Alma guía: ' + '');
    await p7.goto(srv.base + 'alma/inicio.html#guia-demo', { waitUntil: 'load' }); await espera(p7, 4500);
    await p7.evaluate(() => window.AlmaOrbita && AlmaOrbita.probar([{ id: 'mp1', nombre: 'Imagen de cabañas', paso: 'En desarrollo', fuente: 'desarrollo', estado: 'en_curso', fase: 'plan', desde: Date.now() },
      { id: 'ob2', nombre: 'Revisa los pagos', paso: 'Revisando', fuente: 'segundo_plano', estado: 'en_curso', fase: 'procesando', desde: Date.now() }]));
    await espera(p7, 2000);
    const choques = await p7.evaluate(() => new Promise((fin) => {
      const letras = (e) => { if (e.tagName === 'BUTTON') return e.getBoundingClientRect(); const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
      const toca = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      const desde = {}, malos = [], t0 = performance.now(); let puesto = false;
      (function paso() { try {
        const t = performance.now() - t0, g = document.getElementById('alma-guia');
        /* El botón va en #alma-guia: por dentro hoy es la Pantalla de Alma (Decisión 167, docs/decisiones/167-pantalla-de-alma.md), ya sin .ag-fila */
        /* a los 6 s, un botón de Alma guía nace justo encima del primer nombre que se vea */
        if (!puesto && t > 6000 && g && g.classList.contains('ag-on')) {
          const et = [...document.querySelectorAll('.pob-s .et')].find((e) => +getComputedStyle(e).opacity > .5);
          if (et) { const a = et.getBoundingClientRect(), G = g.getBoundingClientRect(), b = document.createElement('button'); b.className = 'ag-b ag-vidrio'; b.textContent = 'Moment';
            b.style.cssText = 'position:absolute;left:' + (a.left - 10 - G.left) + 'px;top:' + (a.top - 6 - G.top) + 'px;width:100px;height:44px'; g.appendChild(b); puesto = true; }
        }
        const vis = g && g.classList.contains('ag-on') && getComputedStyle(g).visibility !== 'hidden';
        document.querySelectorAll('.pob-s .et').forEach((et, i) => {
          const a = et.getBoundingClientRect(), op = +getComputedStyle(et).opacity;
          const hay = vis && op > .1 && [...g.querySelectorAll('.ag-b, .ag-frase')].some((x) => toca(a, letras(x)));
          if (!hay) { delete desde[i]; return; }
          if (desde[i] == null) desde[i] = t; else if (t - desde[i] > 800 && malos.length < 3) { malos.push(Math.round(t) + ' ms: ' + et.textContent.slice(0, 30)); desde[i] = t; }
        });
        if (t < 16000) requestAnimationFrame(paso); else fin({ malos, puesto });
        } catch (e) { fin({ malos: ['la prueba tropezó: ' + e.message], puesto }); }   // sin esto, un tropiezo la dejaba esperando para siempre
      })();
    }));
    ok(choques.puesto && !choques.malos.length, 'inicio · órbitas y Alma guía: ningún nombre se queda encima de su frase o sus botones' + (choques.puesto ? '' : ' (no se pudo poner el botón encima)') + (choques.malos.length ? ' — ' + choques.malos.join(' · ') : ''));
    await c7.close();
  }

  /* 3 · las páginas que antes no tenían roca */
  for (const pag of va('3') ? ['404.html', 'privacidad.html', 'diagnostico.html', 'design-system.html', 'alma/instalar.html', 'anillo/index.html', 'alma/creator-prueba.html'] : []) {
    if (EXCEPCIONES[pag]) continue;
    const c3 = await contexto(browser), p3 = await c3.newPage(); p3.on('pageerror', (e) => errores.push(pag + ': ' + e.message)); consola(p3, pag + ': ' + '');
    try { await p3.goto(srv.base + pag, { waitUntil: 'load', timeout: 20000 }); } catch (e) {}
    await espera(p3, 2500);
    const b = await arriba(p3);
    ok(b.es, pag + ': ahora tiene la roca y se ve' + (b.top ? ' (arriba: ' + b.top + ')' : b.sinNav ? ' (no carga sa-nav)' : ' (sin roca)'));
    if (pag === 'privacidad.html' || pag === '404.html') await foto(p3, '6-' + pag.replace(/\W+/g, '-'));
    await c3.close();
  }
  /* 4 · el Kindle de tinta: la roca quieta dibujada */
  if (va('4')) { const c4 = await contexto(browser), p4 = await c4.newPage(); await p4.goto(srv.base + 'kindle/', { waitUntil: 'load' }); await espera(p4, 800);
    const k = await p4.evaluate(() => { const i = document.querySelector('.k-roca'); if (!i) return null; const r = i.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { w: r.width, es: !!(e && (e === i || i.contains(e))), anim: getComputedStyle(i).animationName }; });
    ok(k && k.w > 20 && k.es && (!k.anim || k.anim === 'none'), 'kindle: la roca quieta (gris, sin pulso) se ve' + (k ? ' (' + Math.round(k.w) + ' px)' : ''));
    await foto(p4, '7-kindle'); await c4.close(); }

  ok(!errores.length, 'sin errores de JavaScript' + (errores.length ? ': ' + errores.slice(0, 3).join(' · ') : ''));
  await browser.close(); srv.s.close();
  if (fallo) process.exit(1);
  console.log('La roca siempre visible (navegador).');
})().catch((e) => { console.log('::error::' + e.message); process.exit(1); });

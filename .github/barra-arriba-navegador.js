/* LA BARRA DE ARRIBA EN LA APP: LA FECHA Y LOS 4, CADA UNO EN SU LUGAR · con navegador (Juan, 28-dic-2026: «Los 4… quedan
   superpuestos encima de la hora que tenemos ahí arriba en la barra» y «quitemos la hora de esta barra superior, para que no
   repitamos… solo dejemos la fecha… y después dejemos esa barra a los 4 fantásticos»).
   Decisión 231 (docs/decisiones/231-la-fecha-y-los-4-en-la-barra.md)
   La cuenta, sin navegador y en cada PR, la revisa .github/los4-fila.js (bloque 5). Esta abre el inicio de verdad, como la
   app (window.webkit y la zona segura del aparato), y mide los rectángulos ya pintados: ni Los 4, ni su número, ni lo que se
   toca de ellos pisa la fecha, el clima o los botones, en ningún tamaño ni estado. Tarda, así que no frena el PR: la corren
   los bots al unir (.github/workflows/bots-prueba.yml).
   Uso: node .github/barra-arriba-navegador.js [--fotos=carpeta] [--solo=iphone] (necesita playwright) */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const R = path.join(__dirname, '..');
const arg = (n) => (process.argv.find((a) => a.startsWith('--' + n + '=')) || '').split('=')[1] || '';
const FOTOS = arg('fotos'), SOLO = arg('solo');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.otf': 'font/otf', '.woff2': 'font/woff2' };
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
const IPAD = 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
/* nombre, ancho, alto, zona segura, quién, ¿el reloj del aparato está a la vista? */
const TAMANOS = [
  ['iphone-430x932', 430, 932, { top: 59 }, IPHONE, true],
  ['iphone-390x844', 390, 844, { top: 47 }, IPHONE, true],
  ['iphone-375x812', 375, 812, { top: 44 }, IPHONE, true],
  ['iphone-375x667', 375, 667, { top: 20 }, IPHONE, true],
  ['iphone-acostado', 932, 430, { top: 0, left: 59, right: 59 }, IPHONE, false],
  ['ipad-de-pie', 820, 1180, { top: 24 }, IPAD, true],
  ['ipad-acostado', 1180, 820, { top: 24 }, IPAD, true],
  ['ipad-mini', 744, 1133, { top: 24 }, IPAD, true]
].filter((t) => !SOLO || SOLO.split(',').some((x) => t[0].includes(x)));
const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };
const CLIMA = { ciudad: 'Valencia', temp: 17, cielo: 'Despejado', icono: 'sol', dia: 1, max: 19, min: 9, lluvia: 10, horas: [[15, 18], [18, 16], [21, 13]], amanece: 490, anochece: 1043 };
const CUATRO = (est) => ({ ok: true, encendido: true, vence_en_min: 40, hasta: Date.now() + 24e5, agentes: ['coordinador', 'buscador', 'navegador', 'revisor'].map((rol, i) => ({ rol, estado: est[i], progreso: 40 })) });
const ESPERA = ['libre', 'libre', 'libre', 'libre'], TRABAJA = ['trabajando', 'trabajando', 'durmiendo', 'libre'];
const DECISION = { id: 'av:ejemplo-1', ts: Date.now(), decide: true, isla: 'accion', titulo: 'Huésped escalado', cara: { titulo: 'Huésped escalado', de: 'Alma' }, contexto: { opciones: [{ texto: 'Lo veo yo', recomendada: true }, { texto: 'Más tarde', despues: true }] } };
function servir() {
  return new Promise((listo) => {
    const s = http.createServer((q, r) => {
      const f = path.join(R, decodeURIComponent(q.url.split('?')[0]));
      if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    });
    s.listen(0, '127.0.0.1', () => listo({ s, base: 'http://127.0.0.1:' + s.address().port + '/' }));
  });
}
async function abrir(browser, base, [, W, H, zona, ua]) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, screen: ua === IPHONE ? { width: Math.min(W, H), height: Math.max(W, H) } : { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: ua, locale: 'es-GT', timezoneId: 'Europe/Madrid', serviceWorkers: 'block',
    reducedMotion: 'reduce' });   // sin la física: la roca, al pasar, empuja la barra entera un momento (Decisión 132) y no se mediría su lugar
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript((s) => {
    try { localStorage.setItem('sa_auth', s); localStorage.removeItem('sad_vistos'); localStorage.removeItem('sad_callado'); } catch (e) {}
    window.webkit = { messageHandlers: { alma: { postMessage: () => {} } } };   // como la app
  }, ses);
  ctx._cuatro = CUATRO(ESPERA); ctx._dar = [];
  await ctx.route('**/*', (route) => {
    const q = route.request(), u = q.url(), m = q.method();
    if (/script\.google(usercontent)?\.com/.test(u)) {
      let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
      const r = b.action === 'verify' ? { ok: true, profile: PERFIL } : b.action === 'cuatro' ? ctx._cuatro : b.action === 'mensajes_sin_leer' ? { ok: true, mensajes: ctx._dar } :
        b.action === 'tablero' ? { ok: true, v: 'x', principal: true, clima: CLIMA, spacio: null, casa: null, musica: null } : { ok: true, prueba: true };
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(r) });
    }
    if (m !== 'GET' && m !== 'HEAD') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    if (!u.startsWith(base) && !/fonts\.(googleapis|gstatic)\.com/.test(u) && !u.startsWith('data:') && !u.startsWith('blob:')) return route.abort();
    return route.continue();
  });
  const p = await ctx.newPage(); p.setDefaultTimeout(60000); p._errores = []; p.on('pageerror', (e) => p._errores.push(e.message));
  const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: Object.assign({ top: 0, left: 0, right: 0, bottom: 0 }, zona) });
  await p.goto(base + 'alma/inicio.html', { waitUntil: 'domcontentloaded' });
  return { p, ctx };
}
/* Lo que se ve y lo que se toca en la barra, ya pintado. */
const medir = (p) => p.evaluate(() => {
  const op = (e) => { let o = 1; for (let n = e; n && n !== document; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden') return 0; o *= +c.opacity; } return o; };
  const rr = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
  const uno = (k, e) => (e && op(e) > 0.05 && e.getBoundingClientRect().width ? [Object.assign({ k }, rr(e))] : []);
  const todos = (k, s) => [...document.querySelectorAll(s)].flatMap((e, i) => uno(k + (i ? i + 1 : ''), e));
  const vivo = (e) => e && getComputedStyle(e).pointerEvents !== 'none';
  const isla = document.querySelector('.isla4'), ve = isla && !isla.hidden;
  const toca = ve ? ['.i4-toque', '.i4-num', '.i4-pasos'].flatMap((s) => { const e = isla.querySelector(s); return vivo(e) ? uno('toque ' + s, e) : []; }) : [];
  const piezas = [...document.querySelectorAll('#tb-hora .th-p')].filter((e) => op(e) > 0.05 && e.getBoundingClientRect().width);
  const barra = piezas.flatMap((e) => uno(e.getAttribute('data-th') || 'cocina', e)).concat(uno('saludo', document.querySelector('#hola.on')), todos('aviso', '.sa-destino-banner:not(.sale)'));
  return { los4: ve ? todos('los4-', '.isla4 .i4-u') : [], nums: ve ? todos('número', '.isla4 .i4-num b') : [], toca, barra,
    bot: ['b-arch', 'b-notas', 'b-ajustes'].flatMap((id) => uno(id, document.getElementById(id))),
    texto: piezas.map((e) => (e.textContent || '').trim()), caben: piezas.every((e) => e.scrollWidth <= e.clientWidth + 1) };
});
const pisa = (a, b) => a.x < b.x + b.w - .5 && b.x < a.x + a.w - .5 && a.y < b.y + b.h - .5 && b.y < a.y + a.h - .5;
const cruces = (A, B) => A.flatMap((a) => B.filter((b) => pisa(a, b)).map((b) => a.k + ' × ' + b.k));
const n1 = (r) => r.k + ' [' + Math.round(r.x) + '–' + Math.round(r.x + r.w) + ']';
/* La barra de estado de iOS no la pinta la página: en las fotos se dibuja encima para ver el conjunto. */
const estadoIos = (p, t, isla) => p.evaluate(({ t, isla }) => {
  if (t < 18) return;
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:0;right:0;top:0;height:' + t + 'px;z-index:2147483600;pointer-events:none;color:#fff;font:600 ' + (isla ? 16 : 12) + 'px Inter,Arial,sans-serif;';
  d.innerHTML = '<span style="position:absolute;left:' + (isla ? 44 : 14) + 'px;top:50%;transform:translateY(-50%)">9:41</span><span style="position:absolute;right:' + (isla ? 34 : 14) + 'px;top:50%;transform:translateY(-50%)">5G ▮</span>' +
    (isla && t >= 51 ? '<i style="position:absolute;left:50%;top:11px;width:126px;height:37px;margin-left:-63px;border-radius:19px;background:#000"></i>' : '');
  document.body.appendChild(d);
}, { t, isla });
async function foto(p, nombre) { if (!FOTOS) return; fs.mkdirSync(FOTOS, { recursive: true }); const v = p.viewportSize(); await p.screenshot({ path: path.join(FOTOS, nombre + '.png'), clip: { x: 0, y: 0, width: v.width, height: 190 }, timeout: 60000 }); }
(async () => {
  const { s, base } = await servir(), b = await chromium.launch();
  try {
    for (const T of TAMANOS) {
      const [nom, , , zona, ua, nativo] = T, { p, ctx } = await abrir(b, base, T);
      const mira = async (estado) => {
        const m = await medir(p), chispas = m.los4.concat(m.nums), txt = cruces(chispas, m.barra.concat(m.bot)), dedo = cruces(m.toca, m.barra.concat(m.bot)), entre = cruces(m.barra, m.bot);
        ok(!txt.length, `${nom} · ${estado}: Los 4 no pisan nada de la barra` + (txt.length ? ' (' + [...new Set(txt)].join(', ') + ')' : ': ' + m.barra.concat(chispas.slice(0, 1), chispas.slice(-1), m.bot).map(n1).join(' ')));
        ok(!dedo.length, `${nom} · ${estado}: lo que se toca de Los 4 no tapa la fecha ni los botones` + (dedo.length ? ' (' + dedo.join(', ') + ')' : ''));
        ok(!entre.length && m.caben, `${nom} · ${estado}: nada de la barra pisa los botones ni se corta` + (entre.length ? ' (' + entre.join(', ') + ')' : ''));
        await foto(p, nom + '-' + estado.replace(/\s+/g, '-'));
        return m;
      };
      await p.waitForFunction(() => document.querySelector('#hola.on') && document.querySelector('.isla4') && !document.querySelector('.isla4').hidden, null, { timeout: 40000 }).catch(() => {});
      await estadoIos(p, zona.top || 0, ua === IPHONE); await p.waitForFunction(() => document.querySelector('.isla4.fila'), null, { timeout: 40000 }).catch(() => {});
      /* el saludo dura poco y en una máquina lenta ya se fue: se vuelve a poner para medirlo */
      await p.evaluate(() => { const h = document.getElementById('hola'); h.textContent = 'Hola, Guadalupe'; h.classList.remove('sale'); h.classList.add('on'); }); await p.waitForTimeout(1100);
      const hola = await mira('saludo'); ok(hola.barra.some((x) => x.k === 'saludo'), `${nom} · el saludo está en la barra`);
      await p.evaluate(() => document.getElementById('hola').classList.remove('on'));
      await p.waitForFunction(() => !document.querySelector('#hola.on') && document.querySelector('#tb-hora .th-fe') && document.querySelector('.isla4.fila'), null, { timeout: 40000 }).catch(() => {});
      await p.waitForTimeout(3000);
      const m = await mira('en espera');
      ok(m.los4.length === 4, `${nom} · Los 4 están a la vista (${m.los4.length})`);
      const ks = m.barra.map((x) => x.k);
      const dePie = /^iphone-\d/.test(nom); ok(ks.includes('clima') !== dePie && ks.includes('guate') !== dePie, `${nom} · Guatemala y el clima, ${dePie ? 'fuera de la barra (salen al abrirla)' : 'en la barra: caben'} (${ks.join(', ')})`);
      ok(ks.includes('fecha') && ks.includes('valencia') === !nativo, `${nom} · ${nativo ? 'sin nuestra hora (la del aparato ya está arriba), con la fecha' : 'el aparato no enseña su reloj: la hora se queda'} (${m.texto.join(' · ')})`);
      ctx._cuatro = CUATRO(TRABAJA); await p.evaluate((v) => AlmaCuatro.barra(v), ctx._cuatro); await p.waitForTimeout(2200); await mira('trabajando');
      /* la línea del trámite (Decisión 124, B · Línea de pasos): la isla se ensancha y nada de la barra queda debajo */
      await p.evaluate(() => AlmaIsla.estado({ id: 'prueba-tramite', avance: [{ rol: 'navegador' }], dicho: 'Trámite', linea: { quien: 'Trámite de ejemplo', texto: 'Paso 3 de 5 · Navegador', pasos: [{ e: 'l', r: 'buscador' }, { e: 'l', r: 'navegador' }, { e: 'w', r: 'navegador' }, { e: 't', r: 'coordinador' }, { e: '4', r: 'coordinador' }] } }));
      await p.waitForTimeout(1500); const tr = await mira('con el trámite'), muesca = ['iphone-390x844', 'iphone-375x812', 'iphone-375x667'].includes(nom);
      ok(tr.toca.some((x) => x.k === 'toque .i4-pasos') !== muesca, `${nom} · con un trámite, la isla ${muesca ? 'no se ensancha (taparía la hora de iOS)' : 'enseña sus pasos'}`);
      await p.evaluate(() => AlmaIsla.quitar('prueba-tramite')); await p.waitForTimeout(1200);
      await p.evaluate(() => { for (let i = 0; i < 3; i++) AlmaIsla.estado({ id: 'prueba-' + i, quien: 'Alma', texto: 'Algo de ejemplo ' + i, decide: true }); });
      await p.waitForTimeout(1500); await mira('palabra corta');
      await p.waitForFunction(() => !document.querySelector('.isla4.avisa'), null, { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(1500);
      const c = await mira('con el número'); ok(c.nums.length === 1, `${nom} · el número de la isla está a la vista`);
      await p.evaluate(() => document.querySelector('#tb-hora [data-th="fecha"]').click()); await p.waitForTimeout(1800); await mira('barra abierta');
      await p.evaluate(() => document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await p.waitForTimeout(1500);
      ctx._dar = [DECISION]; await p.evaluate(() => { SADestino.sinLeer(); }); await p.waitForSelector('.sa-destino-banner', { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(1200);
      const a = await mira('con un aviso'); ok(a.barra.some((x) => x.k === 'aviso'), `${nom} · sale el aviso de ejemplo`);
      ctx._dar = []; await p.waitForFunction(() => !document.querySelector('.sa-destino-banner'), null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1500);
      await p.evaluate(() => { AlmaIsla.tapada(true); }); await p.waitForTimeout(1800);
      const t = await mira('isla tapada'); ok(!t.los4.length, `${nom} · tapada, Los 4 no se ven`);
      const io = t.barra.length ? [Math.min(...t.barra.map((x) => x.x)), Math.max(...t.barra.map((x) => x.x + x.w))] : [0, 0], lugar = await p.evaluate(() => { const e = document.getElementById('tb-hora'); return e.offsetLeft + e.offsetWidth / 2; });
      ok(Math.abs((io[0] + io[1]) / 2 - lugar) < 4, `${nom} · tapada, lo que queda va al centro: ningún espacio vacío a un lado (${Math.round((io[0] + io[1]) / 2)} y ${Math.round(lugar)})`);
      await p.evaluate(() => { AlmaIsla.tapada(false); }); await p.waitForTimeout(1800); await mira('de vuelta');
      ok(!p._errores.length, `${nom} · sin errores de la página` + (p._errores.length ? ': ' + p._errores[0] : ''));
      await ctx.close();
    }
  } finally { await b.close(); s.close(); }
  process.exit(fallo);
})();

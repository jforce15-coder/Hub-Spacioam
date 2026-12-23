/* CONTRASTE Y JERARQUÍA EN UN NAVEGADOR DE VERDAD (Juan, 15-dic-2026, captura de la Prueba guiada: el título y las líneas en
   blanco sobre un fondo gris claro con un halo oscuro casi no se leían; la píldora de arriba con el título desalineado y
   grande; en Los 4, avisos negros con texto negro. «Tenemos que empezar a usar lo que ya tenemos como base visual para tener
   nuestro tema insignia»). Abre las pantallas principales con datos de ejemplo (nada sale a internet, nada se guarda), a
   390 × 844 y 1024 × 1366, en claro y en oscuro donde la pantalla cambia, y revisa:
     1. CONTRASTE: cada texto visible contra su fondo REAL. Se toma una captura con el texto escondido (lo que hay detrás:
        color, degradado, foto, halo, vidrio) y se mide la tinta del texto contra cada píxel de detrás (WCAG 2.1); cuenta
        el 10 % peor del área. Texto normal ≥ 4.5:1; grande (≥ 24 px, o ≥ 18.66 px en negrita) ≥ 3:1.
     2. TÍTULOS DE PÍLDORA (.sa-titulo-pildora): el texto cabe dentro de su píldora y queda centrado a lo alto (y a lo ancho
        si va centrado) con 2 px de tolerancia; si no cabe, se corta con «…», nunca se sale.
     3. TÍTULOS DE PANTALLA (.sa-titulo-pantalla): en 390 px caben en 2 líneas.
   Qué usar en su lugar (el mensaje de cada error lo repite): SATinta.aplicar(el) de js/sa-nav.js para un texto sobre un
   fondo que cambia (foto, halo, vidrio, la fase del día), las parejas --sa-sobre-claro / --sa-sobre-oscuro (y sus -suave)
   para un fondo fijo, .sa-aviso para un aviso o notificación, .sa-titulo-pildora para el título de una píldora y
   .sa-titulo-pantalla (--sa-t-titulo) para el título grande. Tema insignia: ds/readme.md.
   PENDIENTES: una pantalla que otro trabajo está rehaciendo se anota abajo con su fecha; hasta esa fecha se informa sin
   fallar y después falla.
   Necesita playwright (npm i playwright; npx playwright install chromium). Corre en estandares.yml (job «contraste»).
     node .github/contraste.js                          todas las escenas
     node .github/contraste.js --escena prueba-app      solo una (o varias separadas por coma)
     node .github/contraste.js --capturas <carpeta>     deja la captura de cada escena (para la Evidencia del PR)
     node .github/contraste.js --informe                cuenta lo que encuentra sin fallar (antes y después) */
const fs = require('fs'), path = require('path'), http = require('http');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { try { ({ chromium } = require(path.join(__dirname, '..', 'pruebas', 'node_modules', 'playwright'))); } catch (e2) { console.log('::error::Falta playwright: cd pruebas && npm i && npx playwright install chromium'); process.exit(1); } }
const RAIZ = path.join(__dirname, '..');
const ARG = process.argv.slice(2), arg = (k) => { const i = ARG.indexOf(k); return i >= 0 ? ARG[i + 1] : ''; };
const SOLO = arg('--escena').split(',').filter(Boolean), CAPTURAS = arg('--capturas'), INFORME = ARG.includes('--informe');
const LIMITE = { normal: 4.5, grande: 3, centro_px: 2, peor: 0.1 };
const QUE_USAR = 'usa SATinta.aplicar(el) de js/sa-nav.js si el fondo cambia (foto, halo, vidrio, fase del día) o la pareja --sa-sobre-claro / --sa-sobre-oscuro (y su -suave) si el fondo es fijo; un aviso, .sa-aviso (Tema insignia, ds/readme.md)';
/* Pantallas que otro trabajo está rehaciendo: se informan sin fallar hasta la fecha. Nada de quitar una escena para pasar. */
const PENDIENTES = [
  { escena: /^sala/, hasta: '2026-12-22', por: 'otro trabajo rehace sala/index.html (pantalla completa); la Sala entra a esta revisión cuando se una' }
];
/* Lo que Juan vio y eligió dejar así: se informa siempre, sin fallar. Solo estos rótulos, en su elemento y su escena; otro texto
   que no se lea falla igual. No se agrega nada aquí sin su decisión escrita. Decisión 169 (docs/decisiones/169-rotulos-del-inicio-como-estan.md) */
const DECIDIDOS = [
  { escena: /^inicio(-noche)?$/, por: 'Juan eligió dejarlos como están (22-dic-2026)',
    rotulos: { 'Toca a Alma': /\.san-ov-st$/, 'Pregúntale a Alma': /button\.san-ob > span$/, 'Iniciar llamada': /button\.san-ob\.start > span$/,
      'En silencio': /button\.san-ob\.silencio > span$/ } }
];
const decidido = (id, texto, que) => DECIDIDOS.find((d) => d.escena.test(id) && Object.prototype.hasOwnProperty.call(d.rotulos, texto) && d.rotulos[texto].test(que));
const hoy = new Date().toISOString().slice(0, 10);
const pendiente = (id, que) => PENDIENTES.find((p) => p.escena.test(id) && (!p.que || (que != null && p.que.test(que))) && hoy <= p.hasta);

/* ── Datos de ejemplo (sin datos de nadie) ── */
const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };
const PASOS = [{ haces: 'Abre el inicio y toca la roca', deberia: 'Debería salir una sola Alma, la de siempre', donde: 'app' },
  { haces: 'Entra a Ordenar desde el menú', deberia: 'Debería verse la roca oficial arriba, sin otra piedra', donde: 'app' },
  { haces: 'Vuelve al inicio', deberia: 'Debería quedar la roca en su lugar', donde: 'app' }];
const PR_APP = { id: 't1', proyecto_id: 'p1', nombre: 'Alma App › Una sola Alma y roca oficial en Ordenar', paso: 0, en_app: true, minutos: 6, puede_probar: true, anotaciones: { notas: [], eleccion: {} }, pasos: PASOS };
const BANCO = '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;height:100vh;display:grid;place-items:center;background:#EDE9E4;font:16px Montserrat,sans-serif"><main data-una-pantalla><p>Banco de ejemplo</p></main></body></html>';
const PR_BANCO = Object.assign({}, PR_APP, { en_app: false, banco: 'b1', nombre: 'Alma App › Banco de ejemplo con un nombre largo para ver la píldora', pasos: PASOS.map((x) => Object.assign({}, x, { visual: 'b1' })) });
const AGENTES = [
  { rol: 'coordinador', estado: 'trabajando', progreso: 40, paso: 'Ordena las fotos del anuncio de ejemplo', espera: '' },
  { rol: 'buscador', estado: 'durmiendo', progreso: 0, paso: '' },
  { rol: 'navegador', estado: 'trabajando', progreso: 70, paso: 'Abre la página de anuncios de prueba', espera: 'aprobacion' },
  { rol: 'revisor', estado: 'terminado', progreso: 100, paso: 'Revisó el texto del anuncio' }];
function respuestas(pr) {
  return { verify: { ok: true, profile: PERFIL }, pruebaDetalle: { ok: true, prueba: pr }, pruebaEmpezar: { ok: true, prueba: pr, decir: '' },
    pruebaVisual: { ok: true, nombre: 'banco', html: BANCO }, revisados: { ok: true, mapa: {} },
    sesiones: { ok: true, vista: { ok: true, encendido: true, agentes: AGENTES } }, cuatro: { ok: true, encendido: true, agentes: AGENTES } };
}

/* El arnés de la isla (Los 4 en la isla, js/alma-isla.js): Chromium no tiene isla, así que se le presta la de un iPhone */
const ISLA = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/ds/tokens/fonts.css"><style>html,body{margin:0;height:100%;background:#F4F2EF;font:15px Montserrat,sans-serif}
@media (prefers-color-scheme:dark){html,body{background:#141312}}</style></head><body>
<script src="/js/sa-nav.js"></script><script src="/js/alma-isla-reglas.js"></script><script>
var R=AlmaIslaReglas,ap0=R.aparato;R.aparato=function(o){var w=o&&o.ancho||innerWidth;return w<600?ap0({ancho:w,alto:o&&o.alto||innerHeight,arriba:59}):ap0({ancho:w,alto:o&&o.alto||innerHeight,arriba:24})};
</script><script src="/js/alma-isla.js"></script></body></html>`;

/* El cielo del inicio en su fase, sin el fundido de 9 s de la apertura (js/alma-fondo.js): se mide el cielo que queda */
async function cieloQuieto(p) {
  await p.addStyleTag({ content: '.alma-fondo{transition:none!important}' });
  await p.evaluate(() => { try { if (window.AlmaFondo) AlmaFondo.probar(null); } catch (e) {} });
  await p.waitForTimeout(600);
}
/* ── Las escenas: la pantalla, con qué datos y qué hacer antes de medir ── */
const TEL = { width: 390, height: 844 }, IPAD = { width: 1024, height: 1366 };
const ESCENAS = [
  { id: 'prueba-app', titulo: 'Prueba guiada en la app (día)', url: 'alma/prueba.html?id=pr:p1&vidrio=dia', pr: PR_APP, esperar: '.sap.app .sap-appv h2' },
  { id: 'prueba-app-noche', titulo: 'Prueba guiada en la app (noche)', url: 'alma/prueba.html?id=pr:p1&vidrio=noche', pr: PR_APP, esperar: '.sap.app .sap-appv h2' },
  { id: 'prueba-banco', titulo: 'Prueba guiada con banco', url: 'alma/prueba.html?id=pr:p1', pr: PR_BANCO, esperar: '.sap .sap-esc iframe' },
  { id: 'isla-los4', titulo: 'Aviso de Los 4 (la tarjeta de la isla)', html: ISLA, esquemas: ['light', 'dark'], esperar: 'body',
    preparar: async (p) => { await p.evaluate((ag) => { AlmaIsla.pintar({ ok: true, encendido: true, agentes: ag }, { chispa: () => '' }); }, AGENTES);
      await p.waitForTimeout(400); await p.evaluate(() => AlmaIsla.avisar({ rol: 'navegador', tipo: 'pide', texto: 'Necesita tu sí para seguir', fijo: true })); await p.waitForTimeout(1600);
      await p.evaluate(() => AlmaIsla.tocar()); await p.waitForTimeout(900); } },
  { id: 'los4', titulo: 'Los 4 en Safari', url: 'alma/los4.html', pr: PR_APP, esperar: '#los4' },
  { id: 'inicio', titulo: 'Inicio (día)', url: 'alma/inicio.html?vidrio=dia', pr: PR_APP, esquemas: ['light', 'dark'], esperar: 'body', espera_ms: 6000, preparar: cieloQuieto },
  { id: 'inicio-noche', titulo: 'Inicio (noche)', url: 'alma/inicio.html?vidrio=noche', pr: PR_APP, esperar: 'body', espera_ms: 6000, preparar: cieloQuieto },
  { id: 'proyectos', titulo: 'Pendientes y Pruebas (Centro de mando)', url: 'alma/proyectos.html', pr: PR_APP, esperar: 'body', espera_ms: 2500 },
  { id: 'chat', titulo: 'Chat de Alma', url: 'alma/index.html', pr: PR_APP, esperar: 'body', espera_ms: 2500 }
];

/* ── Lo que se mide dentro de la página ── */
function recoger() {
  const W = innerWidth, H = innerHeight, out = [];
  const rgba = (s) => { const m = String(s).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const nombre = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  const ruta = (e) => { const L = []; for (let x = e; x && x !== document.body && L.length < 3; x = x.parentElement) L.unshift(nombre(x)); return L.join(' > '); };
  /* Lo que se ve del texto dentro de sus contenedores que recortan (overflow o clip): un texto solo para lectores de pantalla
     (1 × 1 px recortado) no se ve y no cuenta; uno cortado con «…» cuenta lo que se ve. */
  const recorte = (e, r) => {
    let v = { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    for (let x = e; x && x !== document.documentElement; x = x.parentElement) {
      const s = getComputedStyle(x); if (s.overflowX === 'visible' && s.overflowY === 'visible' && s.clip === 'auto' && s.clipPath === 'none') continue;
      const c = x.getBoundingClientRect();
      v = { left: Math.max(v.left, c.left), right: Math.min(v.right, c.right), top: Math.max(v.top, c.top), bottom: Math.min(v.bottom, c.bottom) };
      if (v.right - v.left < 1 || v.bottom - v.top < 1) return null;
    }
    return { left: v.left, right: v.right, top: v.top, bottom: v.bottom, width: v.right - v.left, height: v.bottom - v.top };
  };
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.nodeValue.trim().length ? 1 : 2) });
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    const el = n.parentElement; if (!el || el.closest('script,style,noscript,template,title,textarea,select,option,iframe,svg')) continue;
    const cs = getComputedStyle(el); if (cs.visibility !== 'visible' || cs.display === 'none') continue;
    let op = 1, oculto = false;
    for (let x = el; x && x.nodeType === 1; x = x.parentElement) { const s = getComputedStyle(x); op *= +s.opacity; if (s.display === 'none' || x.hidden) oculto = true; }
    if (oculto || op < 0.15) continue;
    let c = rgba(cs.webkitTextFillColor && !/currentcolor/i.test(cs.webkitTextFillColor) ? cs.webkitTextFillColor : cs.color) || rgba(cs.color);
    if (!c || c[3] * op < 0.15) continue;
    const rg = document.createRange(); rg.selectNodeContents(n);
    const rects = [...rg.getClientRects()].map((r) => recorte(el, r)).filter((r) => r && r.width >= 3 && r.height >= 6 && r.right > 0 && r.bottom > 0 && r.left < W && r.top < H).slice(0, 4);
    const vis = rects.filter((r) => { const x = Math.min(W - 1, Math.max(0, r.left + Math.min(r.width / 2, 12))), y = Math.min(H - 1, Math.max(0, r.top + r.height / 2)), t = document.elementFromPoint(x, y);
      return t && (t === el || el.contains(t) || t.contains(el)); });
    if (!vis.length) continue;
    const fs = parseFloat(cs.fontSize), fw = parseInt(cs.fontWeight, 10) || 400;
    out.push({ que: ruta(el), texto: n.nodeValue.trim().replace(/\s+/g, ' ').slice(0, 48), color: [c[0], c[1], c[2], c[3] * op], fs, fw, grande: fs >= 24 || (fs >= 18.66 && fw >= 700),
      rects: vis.map((r) => ({ x: Math.max(0, r.left), y: Math.max(0, r.top), w: Math.min(W, r.right) - Math.max(0, r.left), h: Math.min(H, r.bottom) - Math.max(0, r.top) })) });
  }
  /* Títulos de píldora y de pantalla */
  const pil = [...document.querySelectorAll('.sa-titulo-pildora')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility === 'visible').map((e) => {
    const t = e.querySelector('.sa-titulo-pildora-tx') || e, rg = document.createRange(); rg.selectNodeContents(t);
    const rr = rg.getBoundingClientRect(), pr = e.getBoundingClientRect(), s = getComputedStyle(t), ps = getComputedStyle(e);
    const caja = { l: pr.left + parseFloat(ps.paddingLeft) + parseFloat(ps.borderLeftWidth), r: pr.right - parseFloat(ps.paddingRight) - parseFloat(ps.borderRightWidth) };
    const tb = t.getBoundingClientRect();
    return { que: ruta(e), texto: (t.textContent || '').trim().slice(0, 40), dy: (rr.top + rr.bottom) / 2 - (pr.top + pr.bottom) / 2,
      dx: s.textAlign === 'center' && ![t, ...t.querySelectorAll('*')].some((x) => x.scrollWidth > x.clientWidth + 1) ? (rr.left + rr.right) / 2 - (caja.l + caja.r) / 2 : 0,
      fuera: tb.left < pr.left - 1 || tb.right > pr.right + 1 || tb.top < pr.top - 1 || tb.bottom > pr.bottom + 1,
      sinCorte: t.scrollWidth > t.clientWidth + 1 && s.textOverflow !== 'ellipsis', fs: parseFloat(s.fontSize) };
  });
  const tit = [...document.querySelectorAll('.sa-titulo-pantalla')].filter((e) => e.getClientRects().length).map((e) => {
    const s = getComputedStyle(e), lh = parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.2;
    return { que: ruta(e), texto: e.textContent.trim().slice(0, 40), lineas: Math.round(e.getBoundingClientRect().height / lh), fs: parseFloat(s.fontSize) };
  });
  return { textos: out, pil, tit, W, H };
}
const ESCONDER = '*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important;text-decoration-color:transparent!important}::placeholder{color:transparent!important}';

/* Medir en la captura de fondo: se hace en una página aparte (un lienzo), sin tocar la escena */
function medirFondo(arg) {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
      const px = cx.getImageData(0, 0, cv.width, cv.height).data;
      const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      const res = arg.textos.map((t) => {
        const cs = [], a = t.color[3];
        for (const r of t.rects) {
          const paso = Math.max(1, Math.floor(Math.min(r.w, r.h) / 6));
          for (let y = Math.floor(r.y + 1); y < r.y + r.h - 1; y += paso) for (let x = Math.floor(r.x + 1); x < r.x + r.w - 1; x += paso) {
            if (x < 0 || y < 0 || x >= cv.width || y >= cv.height) continue;
            const i = (y * cv.width + x) * 4, br = px[i], bg = px[i + 1], bb = px[i + 2];
            const tr = t.color[0] * a + br * (1 - a), tg = t.color[1] * a + bg * (1 - a), tb = t.color[2] * a + bb * (1 - a);
            const L1 = lum(tr, tg, tb), L2 = lum(br, bg, bb);
            cs.push((Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05));
          }
        }
        if (!cs.length) return null;
        cs.sort((x, y) => x - y);
        return Math.round(cs[Math.min(cs.length - 1, Math.floor(cs.length * arg.peor))] * 100) / 100;
      });
      ok(res);
    };
    img.src = 'data:image/png;base64,' + arg.png;
  });
}

(async () => {
  const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.otf': 'font/otf', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.mp4': 'video/mp4' };
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/__isla.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end(ISLA); }
    let f = path.join(RAIZ, u); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((l) => srv.listen(0, '127.0.0.1', l)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const medidor = await (await b.newContext()).newPage();
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  let fallo = 0, total = 0, malos = 0, pendientesN = 0, decididosN = 0; const resumen = [];
  const esc = ESCENAS.filter((e) => !SOLO.length || SOLO.includes(e.id));
  for (const E of esc) for (const vp of [TEL, IPAD]) for (const esquema of E.esquemas || ['light']) {
    const nom = E.titulo + ' · ' + vp.width + '×' + vp.height + (esquema === 'dark' ? ' · oscuro' : '');
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: vp.width < 700, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block', colorScheme: esquema, reducedMotion: 'reduce' });
    await ctx.addInitScript((x) => { try { localStorage.setItem('sa_auth', x); } catch (e) {}
      window.speechSynthesis && Object.defineProperty(window, 'speechSynthesis', { value: { speak() {}, cancel() {}, getVoices: () => [], speaking: false }, configurable: true }); }, ses);
    const RESP = respuestas(E.pr || PR_APP);
    await ctx.route('**/*', (route) => {
      const q = route.request(), u = q.url(), m = q.method();
      if (/script\.google(usercontent)?\.com/.test(u)) { let bd = {}; try { bd = JSON.parse(q.postData() || '{}'); } catch (e) {} return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(RESP[bd.action] || { ok: true, prueba: true }) }); }
      if (/^https:\/\/hub\.spacioam\.com\//.test(u)) { const f = path.join(RAIZ, decodeURIComponent(new URL(u).pathname)); if (f.startsWith(RAIZ) && fs.existsSync(f) && fs.statSync(f).isFile()) return route.fulfill({ status: 200, contentType: TIPOS[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); return route.fulfill({ status: 404, body: '' }); }
      if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
      if (u.startsWith(base) || /fonts\.(googleapis|gstatic)\.com/.test(u)) return route.continue();
      return route.abort();
    });
    const p = await ctx.newPage();
    let abrio = true;
    try { await p.goto(base + (E.html ? '__isla.html' : E.url), { waitUntil: 'load', timeout: 30000 }); await p.waitForSelector(E.esperar, { timeout: 25000, state: 'attached' }); } catch (e) { abrio = false; }
    if (!abrio) { console.log('::error::' + nom + ' · no abrió (' + E.esperar + ')'); fallo = 1; await ctx.close(); continue; }
    try { await p.evaluate(() => document.fonts && document.fonts.ready); } catch (e) {}
    await p.waitForTimeout(E.espera_ms || 1800);
    if (E.preparar) { try { await E.preparar(p); } catch (e) { console.log('::error::' + nom + ' · no pude prepararla: ' + e.message); fallo = 1; } }
    const datos = await p.evaluate(recoger);
    if (CAPTURAS) { fs.mkdirSync(CAPTURAS, { recursive: true }); await p.screenshot({ path: path.join(CAPTURAS, E.id + '-' + vp.width + (esquema === 'dark' ? '-oscuro' : '') + '.png') }); }
    await p.addStyleTag({ content: ESCONDER }); await p.waitForTimeout(120);
    const png = (await p.screenshot()).toString('base64');
    const ratios = await medidor.evaluate(medirFondo, { textos: datos.textos, png, peor: LIMITE.peor });
    const pend = pendiente(E.id), malosAqui = [], anotados = [], decididos = [];
    datos.textos.forEach((t, i) => {
      const r = ratios[i]; if (r == null) return; total++;
      const lim = t.grande ? LIMITE.grande : LIMITE.normal;
      if (r >= lim) return;
      const m = '«' + t.texto + '» ' + r + ':1 (pide ' + lim + ':1, ' + (t.grande ? 'grande' : 'normal') + ' ' + Math.round(t.fs) + ' px) en ' + t.que, pq = pendiente(E.id, t.que);
      const dec = decidido(E.id, t.texto, t.que);
      if (dec) decididos.push(m + ' · ' + dec.por); else if (pq && pq.que) anotados.push(m + ' · pendiente hasta ' + pq.hasta + ': ' + pq.por); else malosAqui.push(m);
    });
    if (anotados.length) { console.log('::warning::' + nom + ' · ' + anotados.length + ' texto(s) anotados en PENDIENTES (no fallan hasta su fecha):'); anotados.forEach((m) => console.log('   · ' + m)); }
    if (decididos.length) { console.log('::warning::' + nom + ' · ' + decididos.length + ' rótulo(s) que Juan decidió dejar así (Decisión 169, no fallan):'); decididos.forEach((m) => console.log('   · ' + m)); }
    pendientesN += anotados.length; decididosN += decididos.length;
    datos.pil.forEach((x) => {
      if (x.fuera || x.sinCorte) malosAqui.push('el título de píldora «' + x.texto + '» se sale de su píldora (' + x.que + '): usa .sa-titulo-pildora con su .sa-titulo-pildora-tx, que corta con «…»');
      if (Math.abs(x.dy) > LIMITE.centro_px || Math.abs(x.dx) > LIMITE.centro_px) malosAqui.push('el título de píldora «' + x.texto + '» queda descentrado ' + x.dy.toFixed(1) + ' px a lo alto y ' + x.dx.toFixed(1) + ' px a lo ancho (' + x.que + '): usa .sa-titulo-pildora, que lo centra');
    });
    if (vp.width <= 430) datos.tit.forEach((x) => { if (x.lineas > 2) malosAqui.push('el título «' + x.texto + '» ocupa ' + x.lineas + ' líneas en ' + vp.width + ' px (' + x.que + '): usa .sa-titulo-pantalla (tope --sa-t-titulo con clamp)'); });
    malos += malosAqui.length;
    resumen.push({ escena: nom, textos: datos.textos.length, malos: malosAqui.length });
    if (!malosAqui.length) console.log('✓ ' + nom + ' · ' + datos.textos.length + ' textos legibles' + (datos.pil.length ? ', ' + datos.pil.length + ' título(s) de píldora en su lugar' : ''));
    else {
      const tipo = INFORME || pend ? '::warning::' : '::error::';
      console.log(tipo + nom + ' · ' + malosAqui.length + ' de ' + datos.textos.length + ' textos no se leen o no caben' + (pend ? ' (pendiente hasta ' + pend.hasta + ': ' + pend.por + ')' : '') + '. Qué hacer: ' + QUE_USAR + '.');
      malosAqui.slice(0, 25).forEach((m) => console.log('   · ' + m));
      if (malosAqui.length > 25) console.log('   · …y ' + (malosAqui.length - 25) + ' más');
      if (!INFORME && !pend) fallo = 1;
    }
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log('Contraste: ' + malos + ' problema(s) en ' + total + ' textos medidos, ' + resumen.length + ' vistas' + (pendientesN ? '; ' + pendientesN + ' anotado(s) en PENDIENTES' : '') + (decididosN ? '; ' + decididosN + ' por decisión de Juan' : '') + '.');
  if (ARG.includes('--json')) console.log(JSON.stringify(resumen));
  process.exit(fallo);
})().catch((e) => { console.log('::error::' + (e && e.stack || e)); process.exit(1); });

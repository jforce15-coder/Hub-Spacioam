/* LA ESQUINA LIMPIA AL CARGAR EL INICIO (Juan, 18-dic-2026: «En la esquina de arriba a la izquierda, al cargar la pantalla
   de inicio, aparece por un momento un objeto blanco. Es un error de código»). Lo típico: algo que se pinta en (0, 0) antes
   de recibir su lugar (un elemento fijo con left: 0; top: 0 que se ve un cuadro antes de que su código lo mueva).
   Abre el inicio de Alma de verdad, como en la app (con el puente webkit simulado) y como en el navegador, en un iPhone de
   390×844 y un iPad de 820×1180, y durante la carga (ESPERA ms) revisa en cada cuadro (requestAnimationFrame, ~16 ms):
   1. Ningún elemento visible y pintado (fondo, borde, imagen, svg o texto propio; opacidad > 0,05) tiene su esquina en
      (0, 0) ni se sale por el borde de la izquierda junto a la esquina (lo de pantalla completa no cuenta; lo que cae desde
      arriba en la apertura sí entra por el borde de arriba).
   2. En los cuadros de la pantalla (screencast) no aparece «por un momento» una mancha blanca en la esquina (ESQ px): ningún
      cuadro del inicio tiene MANCHA puntos blancos más que el último, ya quieto. Dos cosas blancas no son una mancha, y se
      reconocen por lo que son, no por cuántos puntos tienen (1-ene-2027; las dos hacían fallar la prueba a ratos):
      · La pestaña vacía (about:blank) de antes de abrir el inicio: un cuadro es del inicio solo desde su primer pintado
        (first-paint). Desde ahí cuenta todo, también un destello blanco de pantalla entera.
      · El ícono de la Carpeta (#b-arch svg), que cae a su lugar en la apertura y vive en la esquina: su trazo blanco de
        1,6 px da entre 0 y 60 puntos según cómo caiga en los píxeles. Aquí se pinta de azul: lo blanco que quede es de otro.
        Su borde de vidrio también (1-ene-2027): de noche no llega a blanco, pero de día, con el cielo claro, sí, y la prueba
        fallaba solo a ciertas horas.
   3. Como la Carpeta no cuenta en 2, se revisa su recorrido: entra una sola vez, por su columna y solo acercándose a
      su lugar (desde arriba o desde abajo, según la apertura; REBOTE deja el rebote), y la página no la esconde. Así se encontró el objeto
      blanco de verdad: en Globo y Flotan la Carpeta empezaba a verse, la página la escondía y volvía después, porque «Pregúntale»
      e «Iniciar llamada» todavía estaban entrando (AlmaFisica.velado). La página revisa sus botones en cualquier momento (un
      reloj, un cambio de tamaño): aquí lo hace cada 5 cuadros de la entrada, para no depender de la suerte.
   El inicio elige su apertura al azar: aquí se abre con cada una (APERTURAS), en el iPhone y en el iPad.
   Tarda ~2 min, así que no frena el PR (CLAUDE.md §6): se corre a mano y la repiten los bots después de unir.
   Si falla, el mensaje dice qué elemento era y en qué milisegundo, y los cuadros quedan en pruebas/salida/esquina (o en
   ESQ_GUARDAR): dale su lugar antes de mostrarlo (o escóndelo hasta entonces). Uso: node .github/esquina-limpia-navegador.js
   Necesita playwright (npm i playwright; npx playwright install chromium). */
const fs = require('fs'), path = require('path'), http = require('http');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { try { ({ chromium } = require(path.join(__dirname, '..', 'pruebas', 'node_modules', 'playwright'))); } catch (e2) { console.log('::error::Falta playwright (npm i playwright; npx playwright install chromium)'); process.exit(1); } }
const R = path.join(__dirname, '..');
const ESPERA = 4000, ESQ = { w: 44, h: 60 }, BLANCO = 225, MANCHA = 40, COLUMNA = 12, REBOTE = 24 /* px: cayendo se mece hasta 10 de lado y al llegar rebota hasta 16 */, APERTURAS = ['cae', 'aparece', 'flota', 'decidido', 'globo'];
const GUARDAR = process.env.ESQ_GUARDAR || path.join(R, 'pruebas', 'salida', 'esquina');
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
async function cargar(browser, base, W, H, app, apertura) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: W < 500, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript(([s, app, ESPERA, ESQ]) => {
    try { localStorage.setItem('sa_auth', s); } catch (e) {}
    if (app) window.webkit = { messageHandlers: { alma: { postMessage: () => {} } } };   // la app (sin nada que salga a internet)
    const t0 = performance.now(); window.__esq = []; window.__quien = []; window.__carpeta = [];
    const azul = new CSSStyleSheet(); azul.replaceSync('#b-arch svg { stroke: #0000FF !important; } #b-arch { box-shadow: inset 0 0 0 1px #0000FF !important; }'); document.adoptedStyleSheets = [azul];   // el ícono y el borde de la Carpeta, reconocibles (2)
    const pinta = (e, c) => {
      if (/^(img|svg|canvas|video|picture)$/i.test(e.tagName)) return true;
      if (c.backgroundImage !== 'none') return true;
      if (!/rgba\([^)]*, 0\)|transparent/.test(c.backgroundColor)) return true;
      if (parseFloat(c.borderTopWidth) > 0 && !/rgba\([^)]*, 0\)|transparent/.test(c.borderTopColor)) return true;
      for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent.trim()) return true;
      return false;
    };
    /* Nombre, lugar y opacidad de un elemento, solo si se pinta y se ve. */
    const visto = (e) => {
      const c = getComputedStyle(e); if (c.visibility === 'hidden' || !pinta(e, c)) return null;
      let o = 1; for (let a = e; a && a.nodeType === 1; a = a.parentElement) { const k = a === e ? c : getComputedStyle(a); if (k.display === 'none' || (a === e && k.visibility === 'hidden')) return null; o *= +k.opacity; }
      if (o <= .05) return null;
      const r = e.getBoundingClientRect(), cls = String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).trim().split(/\s+/).slice(0, 3).join('.');
      return [e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (cls ? '.' + cls : ''), Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), +o.toFixed(2)];
    };
    let cuadro = 0;
    const mira = () => {
      if (++cuadro % 5 === 0 && window.AlmaApertura && AlmaApertura.abierta() && window.AlmaColUbicar) AlmaColUbicar();   // la página, revisando sus botones a media entrada (3)
      const t = Math.round(performance.now() - t0), quien = [];
      if (document.body) for (const e of document.body.querySelectorAll('*')) {
        const r = e.getBoundingClientRect();
        if (r.width >= 1 && r.height >= 1 && r.left < ESQ.w && r.top < ESQ.h && r.right > 0 && r.bottom > 0) { const k = visto(e); if (k) quien.push(k); }   // para decir quién era, si aparece una mancha
        if (r.width < 4 || r.height < 4 || r.right <= 0 || r.bottom <= 0 || r.width > innerWidth * .6 || r.height > innerHeight * .6) continue;
        if (!((Math.abs(r.left) < 2 && Math.abs(r.top) < 2) || (r.left < -1 && r.top < 60))) continue;   // lo que cae desde arriba (la apertura) sí puede salir por el borde de arriba
        const k = visto(e); if (k) window.__esq.push([t].concat(k));
      }
      const ca = document.getElementById('b-arch'), cv = ca && visto(ca); if (ca) window.__carpeta.push(!cv ? [t] : cv[2] + cv[4] > 0 ? [t, Math.round(cv[1] + cv[3] / 2), Math.round(cv[2] + cv[4] / 2)] : null);   // su centro; todavía arriba de la pantalla no se ve: no cuenta
      if (ca && window.__tapa == null && window.AlmaApertura && AlmaApertura.abierta() && ca.style.visibility === 'hidden') window.__tapa = t;
      window.__quien.push([Date.now() / 1000, t, document.body ? document.body.className : '(sin body)', quien]);
      if (t < ESPERA) requestAnimationFrame(mira);
    };
    requestAnimationFrame(mira);
  }, [ses, app, ESPERA, ESQ]);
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
  cdp.on('Page.screencastFrame', (f) => { cuadros.push({ t: f.metadata.timestamp, png: Buffer.from(f.data, 'base64') }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });
  await p.goto(base + 'alma/inicio.html?apertura=' + apertura, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(ESPERA + 300);
  const { lista, quien, carpeta, tapa, pinto } = await p.evaluate(() => { const e = performance.getEntriesByName('first-paint')[0]; return { lista: window.__esq, quien: window.__quien, carpeta: window.__carpeta, tapa: window.__tapa, pinto: e ? (performance.timeOrigin + e.startTime) / 1000 : 0 }; });
  await cdp.send('Page.stopScreencast').catch(() => {});
  const suyos = pinto ? cuadros.filter((c) => c.t >= pinto) : [], blancos = await puntosBlancos(browser, suyos, W);
  await ctx.close();
  return { lista, quien, carpeta, tapa, cuadros: suyos, blancos };
}
/* Solo si falla: guarda el cuadro con los de al lado y el último, y dice quién estaba en la esquina en ese momento. */
function guardar(cuadros, k, quien, nombre) {
  const d = path.join(GUARDAR, nombre), n = cuadros.length; fs.mkdirSync(d, { recursive: true });
  for (const i of new Set([k - 2, k - 1, k, k + 1, k + 2, n - 1])) if (cuadros[i]) fs.writeFileSync(path.join(d, String(i).padStart(3, '0') + '.png'), cuadros[i].png);
  const q = quien.reduce((a, b) => (Math.abs(b[0] - cuadros[k].t) < Math.abs(a[0] - cuadros[k].t) ? b : a), quien[0]);
  return 'En la esquina, a los ' + q[1] + ' ms (body «' + q[2] + '»): ' + (q[3].map((e) => e[0] + ' en (' + e[1] + ', ' + e[2] + ') de ' + e[3] + '×' + e[4]).join(', ') || 'nadie: es el fondo') + '. Cuadros en ' + d;
}
/* 3. El recorrido de la Carpeta: por qué está mal, o «» si entra una vez, por su columna y sin alejarse de su lugar. */
function malaCarpeta(v) {
  v = v.filter(Boolean);
  const i = v.findIndex((m) => m.length > 1); if (i < 0) return 'nunca se vio';
  const fin = v[v.length - 1]; let cerca = 1e9;
  for (const m of v.slice(i)) {
    if (m.length < 2) return 'ya se veía y se escondió a los ' + m[0] + ' ms';
    if (Math.abs(m[1] - fin[1]) > COLUMNA) return 'pasó por x ' + m[1] + ' a los ' + m[0] + ' ms y su lugar es x ' + fin[1];
    const falta = Math.abs(m[2] - fin[2]);
    if (falta > cerca + REBOTE) return 'ya estaba a ' + cerca + ' px de su lugar y se alejó a ' + falta + ' px a los ' + m[0] + ' ms';
    cerca = Math.min(cerca, falta);
  }
  return '';
}
/* Cuenta los puntos blancos de la esquina de cada cuadro, leyéndolos en un canvas (sin otra dependencia). */
async function puntosBlancos(browser, cuadros, W) {
  if (!cuadros.length) return [];
  const ctx = await browser.newContext(), p = await ctx.newPage(), out = [];
  for (let i = 0; i < cuadros.length; i++) {
    out.push(await p.evaluate(async ([src, ESQ, BLANCO, W]) => {
      const im = new Image(); im.src = src; await im.decode();
      const k = im.naturalWidth / W, c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, Math.round(ESQ.w * k), Math.round(ESQ.h * k)).data; let n = 0;
      for (let j = 0; j < d.length; j += 4) if (d[j] > BLANCO && d[j + 1] > BLANCO && d[j + 2] > BLANCO) n++;
      return Math.round(n / (k * k));
    }, ['data:image/png;base64,' + cuadros[i].png.toString('base64'), ESQ, BLANCO, W]));
  }
  await ctx.close();
  return out;
}
(async () => {
  const { s, base } = await servir();
  const browser = await chromium.launch();
  try {
    for (const [W, H, nom] of [[390, 844, 'iPhone 390×844'], [820, 1180, 'iPad 820×1180']]) {
      for (const [k, apertura] of APERTURAS.entries()) {
        const app = (k + (W > 500)) % 2 === 0;   // en la app y en el navegador, por turnos: cada apertura pasa por los dos
        const { lista, quien, carpeta, tapa, cuadros, blancos } = await cargar(browser, base, W, H, app, apertura), n = cuadros.length, donde = nom + (app ? ' (en la app' : ' (en el navegador') + ', ' + apertura + ')';
        const primero = lista[0];
        ok(!lista.length, '1 · ' + donde + ': nada visible se pinta en la esquina (0, 0) ni se sale por ella al cargar el inicio' +
          (primero ? ': ' + primero[1] + ' en (' + primero[2] + ', ' + primero[3] + '), ' + primero[4] + '×' + primero[5] + ', opacidad ' + primero[6] + ', a los ' + primero[0] + ' ms (' + lista.length + ' cuadros). Dale su lugar antes de mostrarlo.' : ''));
        const fin = blancos[n - 1] || 0, peor = blancos.reduce((a, b, i) => (b - fin > a[1] ? [i, b - fin] : a), [0, 0]), mancha = peor[1] >= MANCHA;
        ok(n > 10 && !mancha, '2 · ' + donde + ': ninguna mancha blanca en la esquina de arriba a la izquierda (' + n + ' cuadros)' + (mancha ? ': ' + peor[1] + ' puntos blancos de más (que luego se van) en el cuadro ' + peor[0] + ' de ' + n + '. ' + guardar(cuadros, peor[0], quien, W + '-' + apertura) : ''));
        const mal = malaCarpeta(carpeta) || (tapa == null ? '' : 'la página la escondió a los ' + tapa + ' ms, a media entrada (AlmaApertura.seVe)');
        ok(!mal, '3 · ' + donde + ': la Carpeta entra una sola vez, derecho a su lugar, y la página no la esconde' + (mal ? ': ' + mal : ''));
      }
    }
  } finally { await browser.close(); s.close(); }
  process.exit(fallo);
})();

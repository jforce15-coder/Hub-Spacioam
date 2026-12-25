/* EL INICIO DE ALMA, LIVIANO (#aligerar-inicio, Juan eligió A el 6-dic-2026). La caja negra de la app decía «proceso_muerto»
   con la app a la vista en el inicio: el iPhone la cerraba por memoria (vidrio cerrado que guardaba su capa, 17 relojes,
   y cada conversación cargaba otra página completa encima). Esta revisión cuida que no vuelva:
   Sin navegador (corre en cada PR):
   1. alma/inicio.html tiene un solo setInterval: el de AlmaLatido; todo reloj del inicio va por AlmaLatido(fn, ms), que no
      corre con la app escondida ni con Conversaciones encima. js/alma-bento.js y js/alma-tablero.js también lo usan.
   2. El vidrio cerrado suelta su capa: .panel, #panel, .soltar, .aviso, .nv-miga, .ajustes y .entrar.fuera pasan a
      visibility: hidden al terminar de cerrarse (con su retraso, así la animación se ve igual).
   3. Las conversaciones se abren dentro del inicio: sa-nav (convIr) pregunta primero a cfg.abrirConv, el inicio se lo da
      (AlmaConv), y Conversaciones cambia de página sin dejar paso en el historial cuando está dentro (irPagina).
   Con navegador (a mano y los bots después de unir; ~40 s):  node .github/inicio-liviano.js --navegador
   4. En un iPhone de 390×844 con datos de ejemplo: el inicio tiene como mucho TOPE.relojes relojes y TOPE.capasMB de capas.
   5. Abrir una conversación: un iframe en la capa, el inicio de abajo escondido y sin vidrio a la vista; cambiar de página
      adentro no suma pasos al historial; «atrás» la cierra y su iframe ya no existe; la casita de adentro también la cierra;
      inicio.html?conv=… (una notificación) cae ahí mismo.
   Necesita playwright para la parte del navegador (npm i playwright; npx playwright install chromium). */
const fs = require('fs'), path = require('path'), http = require('http');
const R = path.join(__dirname, '..');
const TOPE = { relojes: 5, capasMB: 70 };
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const INI = leer('alma/inicio.html'), NAV = leer('js/sa-nav.js'), CONV = leer('alma/conversaciones.html');

/* 1 · un solo reloj */
/* los de mientras algo está abierto (guardados para su clearInterval: AVISOS.t = setInterval(…)) sí valen */
const sueltos = INI.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => /\bsetInterval\s*\(/.test(l) && !/[\w.\]]\s*=\s*setInterval\s*\(/.test(l));
ok(!sueltos.length && /window\.AlmaLatido = \(function \(\) \{[\s\S]{0,900}?if \(!id\) id = setInterval\(tic, PASO\)/.test(INI),
  '1 · alma/inicio.html no tiene setInterval sueltos: todo reloj va con AlmaLatido(fn, ms) (el único setInterval de siempre es el suyo)' + (sueltos.length ? '; sueltos en ' + sueltos.map((x) => 'línea ' + x[0]).join(', ') + ' (uno de mientras algo está abierto se guarda para su clearInterval)' : ''));
['js/alma-bento.js', 'js/alma-tablero.js'].forEach((f) => {
  const t = leer(f), n = (t.match(/\bsetInterval\s*\(/g) || []).length - (t.match(/return setInterval\(f, ms\)/g) || []).length;
  ok(n === 0 && /var cada = w\.AlmaLatido \|\|/.test(t), '1 · ' + f + ' usa el latido del inicio (cada = w.AlmaLatido || setInterval), sin setInterval sueltos (' + n + ')');
});
/* 2 · el vidrio cerrado suelta su capa */
['.soltar:not(.on)', '.panel:not(.on)', '#panel:not(.on)', '.nv-miga:not(.on)', '.aviso:not(.on)', '.ajustes:not(.on)'].forEach((s) => {
  const i = INI.indexOf('  ' + s + ' {'), r = i >= 0 ? INI.slice(i, INI.indexOf('}', i)) : '';
  ok(/visibility: hidden/.test(r) && /visibility 0s linear \.\d+s/.test(r), '2 · ' + s + ' pasa a visibility: hidden al terminar de cerrarse (con su retraso en transition)');
});
ok(/\.entrar\.fuera \{[^}]*visibility: hidden[^}]*visibility 0s linear/.test(INI), '2 · .entrar.fuera pasa a visibility: hidden al terminar de irse');
ok(/html\.conv-dentro body > :not\(#conv-capa\):not\(#sa-nav-root\)/.test(INI), '2 · con Conversaciones encima, el inicio de abajo se esconde (html.conv-dentro)');
/* 3 · conversaciones dentro */
ok(/function convIr\(url\) \{ convCerrar\(\); if \(cfg && cfg\.abrirConv\)/.test(NAV), '3 · js/sa-nav.js convIr pregunta primero a cfg.abrirConv');
ok(/abrirConv: function \(u\) \{ return !!\(window\.AlmaConv && AlmaConv\.abrir\(u\)\); \}/.test(INI) && /window\.AlmaConv = \(function/.test(INI), '3 · alma/inicio.html le da a sa-nav abrirConv (AlmaConv)');
ok(!/location\.href = "(bandeja|conversaciones)\.html/.test(CONV) && /var irPagina = function/.test(CONV), '3 · alma/conversaciones.html cambia de página con irPagina (dentro de la capa, sin paso en el historial)');

if (!process.argv.includes('--navegador')) { if (fallo) process.exit(1); console.log('OK · inicio liviano (sin navegador; la parte del navegador: --navegador)'); return; }

const { chromium } = require('playwright');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.gif': 'image/gif' };
const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };
function archivo(u) {
  let f = path.join(R, decodeURIComponent(new URL(u).pathname));
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  return f.startsWith(R) && fs.existsSync(f) ? f : null;
}
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript((s) => {
    try { localStorage.setItem('sa_auth', s); } catch (e) {}
    const vivos = new Map(), sI = window.setInterval, cI = window.clearInterval;
    window.setInterval = function (f, ms) { const id = sI.apply(window, arguments); vivos.set(id, ms); return id; };
    window.clearInterval = function (id) { vivos.delete(id); return cI.call(window, id); };
    window.__relojes = () => vivos.size;
  }, ses);
  await ctx.route('**/*', (route) => {
    const q = route.request(), u = q.url(), m = q.method();
    if (/script\.google(usercontent)?\.com/.test(u)) {
      let bd = {}; try { bd = JSON.parse(q.postData() || '{}'); } catch (e) {}
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(bd.action === 'verify' ? { ok: true, profile: PERFIL } : { ok: true, prueba: true }) });
    }
    if (/^(https:\/\/hub\.spacioam\.com|http:\/\/sitio\.local)\//.test(u)) {
      const f = archivo(u); if (!f) return route.fulfill({ status: 404, body: 'no existe' });
      return route.fulfill({ status: 200, contentType: TIPOS[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    }
    if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"prueba":true}' });
    if (/onesignal|firebase|googletagmanager|google-analytics|elevenlabs/.test(u)) return route.abort();
    return route.continue();
  });
  const p = await ctx.newPage(), err = []; p.on('pageerror', (e) => err.push(e.message));
  const cdp = await ctx.newCDPSession(p);
  await p.goto('http://sitio.local/alma/inicio.html', { waitUntil: 'load' });
  await p.waitForTimeout(6000);
  const capasMB = async () => { let arbol = []; const h = (e) => { if (e.layers) arbol = e.layers; }; cdp.on('LayerTree.layerTreeDidChange', h); await cdp.send('LayerTree.enable'); await p.waitForTimeout(400); await cdp.send('LayerTree.disable'); cdp.off('LayerTree.layerTreeDidChange', h); return Math.round(arbol.filter((l) => l.drawsContent).reduce((t, l) => t + l.width * l.height, 0) * 9 * 4 / 1048576); };
  /* 4 */
  const rel = await p.evaluate(() => window.__relojes()), mb = await capasMB();
  ok(rel <= TOPE.relojes, '4 · el inicio tiene ' + rel + ' relojes (tope ' + TOPE.relojes + ')');
  ok(mb <= TOPE.capasMB, '4 · las capas del inicio pesan ~' + mb + ' MB a 3x (tope ' + TOPE.capasMB + ')');
  /* 5 */
  const largo0 = await p.evaluate(() => history.length);
  ok(await p.evaluate(() => AlmaConv.abrir('https://hub.spacioam.com/alma/conversaciones.html?vista=todas')), '5 · AlmaConv.abrir abre Conversaciones');
  await p.waitForTimeout(2500);
  const dentro = await p.evaluate(() => {
    let vidrio = 0; for (const e of document.querySelectorAll('body > :not(#conv-capa):not(#sa-nav-root) *')) { const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none') continue; const r = e.getBoundingClientRect(); if (r.width > 1 && (s.backdropFilter || 'none') !== 'none') vidrio++; }
    const f = document.querySelector('#conv-capa iframe');
    return { iframe: !!f, ruta: f ? f.contentWindow.location.pathname : '', escondido: document.documentElement.classList.contains('conv-dentro'), vidrio };
  });
  ok(dentro.iframe && /conversaciones\.html$/.test(dentro.ruta), '5 · la capa tiene el iframe de Conversaciones (' + dentro.ruta + ')');
  ok(dentro.escondido && dentro.vidrio === 0, '5 · el inicio de abajo está escondido, sin vidrio a la vista (' + dentro.vidrio + ')');
  /* un enlace de adentro a otra conversación (como «Responder en la Bandeja →»): la capa lo cambia sin paso en el historial */
  await p.evaluate(() => { const dc = document.querySelector('#conv-capa iframe').contentDocument, a = dc.createElement('a'); a.href = 'bandeja.html?p=prueba'; a.textContent = 'ir'; dc.body.appendChild(a); a.click(); });
  await p.waitForTimeout(1500);
  const tras = await p.evaluate(() => ({ largo: history.length, ruta: document.querySelector('#conv-capa iframe').contentWindow.location.pathname }));
  ok(/bandeja\.html$/.test(tras.ruta) && tras.largo === largo0 + 1, '5 · cambiar de página adentro no suma pasos al historial (' + largo0 + ' → ' + tras.largo + ')');
  await p.evaluate(() => history.back()); await p.waitForTimeout(900);
  ok(await p.evaluate(() => !AlmaConv.abierta() && !document.querySelector('#conv-capa iframe') && !document.documentElement.classList.contains('conv-dentro')), '5 · «atrás» cierra la capa y su iframe ya no existe');
  await p.evaluate(() => AlmaConv.abrir('/alma/bandeja.html?p=prueba')); await p.waitForTimeout(2500);
  await p.evaluate(() => { const a = document.querySelector('#conv-capa iframe').contentDocument.querySelector('a.volver'); a.click(); });
  await p.waitForTimeout(900);
  ok(await p.evaluate(() => !AlmaConv.abierta() && !document.querySelector('#conv-capa iframe') && /inicio\.html$/.test(location.pathname)), '5 · la casita de adentro cierra la capa sin cargar otro inicio');
  /* una notificación: inicio.html?conv=… cae en la capa y la dirección queda limpia (recargar no la vuelve a abrir) */
  await p.goto('http://sitio.local/alma/inicio.html?conv=' + encodeURIComponent('bandeja.html?p=prueba'), { waitUntil: 'load' });
  await p.waitForTimeout(2500);
  ok(await p.evaluate(() => AlmaConv.abierta() && /bandeja\.html$/.test(document.querySelector('#conv-capa iframe').contentWindow.location.pathname) && !/conv=/.test(location.search)), '5 · inicio.html?conv=… abre la conversación ahí mismo y limpia la dirección');
  /* solo el id o el código HM (SANav.convUrl en el teléfono y la app; la app cuando iOS mató la raíz): bandeja.html?p=<id> */
  await p.goto('http://sitio.local/alma/inicio.html?conv=HM00000000', { waitUntil: 'load' });
  await p.waitForTimeout(400);
  ok(await p.evaluate(() => AlmaConv.abierta() && /bandeja\.html\?p=HM00000000$/.test(document.querySelector('#conv-capa iframe').contentWindow.location.pathname + document.querySelector('#conv-capa iframe').contentWindow.location.search)), '5b · inicio.html?conv=<id> abre esa conversación en bandeja.html');
  ok(!err.length, 'sin errores en la página' + (err.length ? ': ' + err.slice(0, 3).join(' | ') : ''));
  await b.close();
  if (fallo) process.exit(1); console.log('OK · inicio liviano (con navegador)');
})().catch((e) => { console.log('::error::' + e.message); process.exit(1); });

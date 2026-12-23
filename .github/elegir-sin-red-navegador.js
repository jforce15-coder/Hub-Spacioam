/* Elegir sin red, en un navegador de verdad (Juan, 18-dic-2026: «al momento de seleccionar ya quisiera salir de esa pantalla…
   si no pudo guardar por algún error de conexión, seguimos intentando y se queda guardado en el dispositivo. Esa elección
   nunca la perdemos»; Decisión 137 (docs/decisiones/137-elegir-se-guarda-primero-en-el-aparato.md)). Abre alma/prueba.html?id=pr:p1 (la página directa de la prueba) servida de este repo, con un DOBLE del
   Hub (nada sale a internet; guarda como el de verdad: no repite un cid), y revisa:
     1. sin red, «Elegir B» la marca en el acto (sin esperar al Hub) y queda guardada en el aparato (alma-cola-envios);
     2. Atrás se ilumina (.invita) para invitar a volver al inicio; se puede cerrar la pantalla enseguida;
     3. al volver a abrir sin red, la prueba ya dice B (lo que espera en el aparato cuenta como elegido);
     4. con red otra vez, cualquier página de Alma la manda sola: llega UNA vez al Hub, con su cid, y el aparato queda vacío;
     5. si el Hub la guarda pero la respuesta se pierde, el reintento lleva el mismo cid y el Hub no la guarda dos veces;
     6. si B falla en camino y mientras tanto se deshace, queda Deshacer: B nunca sale después (el orden de la cola).
   Necesita playwright. La corren los bots al unir (bots-prueba.yml) y a mano: node .github/elegir-sin-red-navegador.js */
const fs = require('fs'), path = require('path'), http = require('http');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { try { ({ chromium } = require(path.join(__dirname, '..', 'pruebas', 'node_modules', 'playwright'))); } catch (e2) { console.log('::error::Falta playwright: npm i playwright && npx playwright install chromium'); process.exit(1); } }
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + ' (la cola está en js/alma-client.js, ALMA.cola; el toque en confirmar() de js/sa-prueba.js)'); fallo = 1; } };

const BANCO = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
html,body{height:100%;margin:0}main.banco{height:100%;display:grid;place-items:center}.tel{width:200px;height:400px;border-radius:30px;background:#222}</style></head><body>
<main class="banco" data-una-pantalla><div class="tel" id="tel"></div></main></body></html>`;
const OPCIONES = [{ grupo: 'forma', titulo: 'Dónde va el botón', opciones: [{ k: 'A', t: 'A · Abajo' }, { k: 'B', t: 'B · Arriba' }] }];
const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };

(async () => {
  const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.otf': 'font/otf', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(l => srv.listen(0, '127.0.0.1', l)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  /* El doble del Hub: la última elección de cada grupo vale y un cid repetido no se guarda otra vez (pruebaElegir_) */
  const HUB = { caido: false, pierde: 0, guardadas: [], intentos: [], eleccion: {} };
  const prueba = () => ({ id: 'pr:p1', proyecto_id: 'p1', nombre: 'Prueba inventada', banco: 'b1', opciones: OPCIONES, puede_probar: false, pasos: [], anotaciones: { notas: [], eleccion: JSON.parse(JSON.stringify(HUB.eleccion)) } });
  const responder = (bd) => {
    if (bd.action === 'verify') return { ok: true, profile: PERFIL };
    if (bd.action === 'pruebaDetalle') return { ok: true, prueba: prueba() };
    if (bd.action === 'pruebaVisual') return { ok: true, nombre: 'banco', html: BANCO };
    if (bd.action === 'pruebaElegir') {
      HUB.intentos.push(bd.cid || '');
      if (!(bd.cid && HUB.guardadas.some(x => x.cid === bd.cid))) { HUB.guardadas.push({ cid: bd.cid, grupo: bd.grupo, opcion: bd.opcion }); if (bd.opcion) HUB.eleccion[bd.grupo] = { k: bd.opcion }; else delete HUB.eleccion[bd.grupo]; }
      return { ok: true, anotaciones: prueba().anotaciones };
    }
    return { ok: true };
  };
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript(x => { try { if (!localStorage.getItem('sa_auth')) localStorage.setItem('sa_auth', x); } catch (e) {} window.webkit = { messageHandlers: { alma: { postMessage: () => {} } } };
    const V = { speaking: false, getVoices: () => [], speak(u) { setTimeout(() => { if (u.onend) u.onend(); }, 10); }, cancel() {} };
    Object.defineProperty(window, 'speechSynthesis', { value: V, configurable: true }); window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  }, ses);
  await ctx.route('**/*', route => {
    const q = route.request(), u = q.url(), m = q.method();
    if (/script\.google(usercontent)?\.com/.test(u)) {
      if (HUB.caido) return route.abort('internetdisconnected');
      let bd = {}; try { bd = JSON.parse(q.postData() || '{}'); } catch (e) {}
      if (bd.action === 'pruebaElegir' && HUB.retener) { HUB.retenida = route; return; }   // en camino: ni guarda ni contesta todavía
      const r = responder(bd);
      if (bd.action === 'pruebaElegir' && HUB.pierde > 0) { HUB.pierde--; return route.abort('connectionreset'); }   // guardó, pero la respuesta no llegó
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(r) });
    }
    if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    return u.startsWith(base) ? route.continue() : route.abort();
  });
  const abrir = async () => {
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => { if (!/serviceWorker/.test(e.message)) p.errs.push(e.message); });
    await p.goto(base + 'alma/prueba.html?id=pr:p1', { waitUntil: 'load' });
    await p.waitForSelector('.sap .sap-dec .sap-op', { timeout: 25000 });
    return p;
  };
  const cola = p => p.evaluate(() => { try { return JSON.parse(localStorage.getItem('alma-cola-envios') || '[]'); } catch (e) { return null; } });

  /* 1 y 2 · sin red: Elegir B se marca al instante, queda en el aparato y Atrás invita a volver */
  let p = await abrir();
  HUB.caido = true; await ctx.setOffline(true);
  await p.click('.sap-dec .sap-op:has-text("B · Arriba")'); await p.waitForTimeout(300);
  const t0 = Date.now(); await p.click('.sap-elige.si');
  await p.waitForSelector('.sap-op.elegida', { timeout: 1500 }).catch(() => null);
  const marca = await p.evaluate(() => ({ elegida: !!document.querySelector('.sap-op.elegida[aria-label^="B"]'), deshacer: !!document.querySelector('.sap-elige.no[aria-pressed="true"]'), invita: !!document.querySelector('.sap-atras.invita'), aviso: (document.querySelector('.sap-aviso') || {}).textContent || '' }));
  const ms = Date.now() - t0;
  ok(marca.elegida && marca.deshacer && ms < 1000 && !/Guardando/.test(marca.aviso), '1 · sin red, «Elegir B» la marca en el acto (' + ms + ' ms, ' + JSON.stringify(marca) + ')');
  const c1 = await cola(p);
  ok(c1 && c1.length === 1 && c1[0].action === 'pruebaElegir' && c1[0].body.opcion === 'B' && c1[0].body.cid === c1[0].cid, '1 · queda guardada en el aparato con su cid (' + JSON.stringify(c1) + ')');
  ok(marca.invita, '2 · Atrás se ilumina para invitar a volver al inicio');
  if (process.env.CAPTURAS) await p.screenshot({ path: path.join(process.env.CAPTURAS, 'elegida-sin-red.png') });   // la Evidencia del PR
  ok(!HUB.guardadas.length, '1 · sin red, nada llegó al Hub todavía');
  ok(!p.errs.length, '1 · sin errores (' + p.errs.slice(0, 2).join(' · ') + ')');
  await p.close();   // cerrar la pantalla (o la app) en cualquier momento

  /* 3 · volver a abrir sin red: ya dice B */
  HUB.caido = false; await ctx.setOffline(false);
  const soloDetalle = HUB.guardadas.length;
  /* Abre con el Hub de pie para el detalle pero sin dejar salir la elección: la cola espera 1,5 s al cargar */
  p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => { if (!/serviceWorker/.test(e.message)) p.errs.push(e.message); });
  await p.addInitScript(() => { const f = window.fetch; window.__colaQuieta = true; window.fetch = function (u, o) { try { if (window.__colaQuieta && o && /"action":"pruebaElegir"/.test(String(o.body))) return Promise.reject(new TypeError('sin red')); } catch (e) {} return f.apply(this, arguments); }; });
  await p.goto(base + 'alma/prueba.html?id=pr:p1', { waitUntil: 'load' }); await p.waitForSelector('.sap .sap-dec .sap-op', { timeout: 25000 });
  const ya = await p.evaluate(() => !!document.querySelector('.sap-op.elegida[aria-label^="B"]'));
  ok(ya && HUB.guardadas.length === soloDetalle, '3 · al volver a abrir, la prueba ya dice B aunque el Hub todavía no la tiene');

  /* 4 · con red: la manda sola, una vez, y el aparato queda vacío */
  await p.evaluate(() => { window.__colaQuieta = false; window.dispatchEvent(new Event('online')); });
  for (let i = 0; i < 40 && !HUB.guardadas.length; i++) await p.waitForTimeout(250);
  await p.waitForTimeout(800);
  const c2 = await cola(p);
  ok(HUB.guardadas.length === 1 && HUB.guardadas[0].opcion === 'B' && HUB.guardadas[0].cid === c1[0].cid, '4 · con red otra vez llega UNA vez al Hub, con su cid (' + JSON.stringify(HUB.guardadas) + ')');
  ok(c2 && c2.length === 0, '4 · y el aparato queda vacío (' + JSON.stringify(c2) + ')');

  /* 5 · el Hub guarda pero la respuesta se pierde: el reintento lleva el mismo cid y no se duplica */
  await p.click('.sap-elige.no'); await p.waitForTimeout(150);   // Deshacer
  for (let i = 0; i < 40 && HUB.guardadas.length < 2; i++) await p.waitForTimeout(250);
  HUB.pierde = 1; await p.click('.sap-dec .sap-op:has-text("A · Abajo")'); await p.waitForTimeout(250); await p.click('.sap-elige.si');
  for (let i = 0; i < 80 && (await cola(p)).length; i++) await p.waitForTimeout(250);
  const cidA = HUB.guardadas.filter(x => x.opcion === 'A').map(x => x.cid);
  ok(cidA.length === 1 && HUB.intentos.filter(c => c === cidA[0]).length === 2 && HUB.eleccion.forma && HUB.eleccion.forma.k === 'A', '5 · una respuesta perdida se reintenta con el mismo cid y el Hub la guarda una sola vez (' + JSON.stringify({ guardadas: HUB.guardadas.map(x => x.opcion), intentos: HUB.intentos.length }) + ')');
  /* 6 · ORDEN: B en camino falla y mientras tanto Deshacer → queda Deshacer; B nunca sale después */
  await p.click('.sap-elige.no'); for (let i = 0; i < 40 && (await cola(p)).length; i++) await p.waitForTimeout(250);   // suelta A
  const n0 = HUB.guardadas.length; HUB.retener = true; HUB.retenida = null;
  await p.click('.sap-dec .sap-op:has-text("B · Arriba")'); await p.waitForTimeout(250); await p.click('.sap-elige.si');
  for (let i = 0; i < 40 && !HUB.retenida; i++) await p.waitForTimeout(100);
  await p.click('.sap-elige.no'); await p.waitForTimeout(200);   // Deshacer mientras B va en camino
  const enCamino = (await cola(p)).map(x => x.body.opcion);
  HUB.retener = false; if (HUB.retenida) await HUB.retenida.abort('connectionreset');   // B falla en camino (el Hub no la guardó)
  for (let i = 0; i < 80 && (await cola(p)).length; i++) await p.waitForTimeout(250);
  await p.waitForTimeout(2500);
  const despues = HUB.guardadas.slice(n0).map(x => x.opcion), ui = await p.evaluate(() => !!document.querySelector('.sap-op.elegida'));
  ok(JSON.stringify(enCamino) === '["B",""]' && JSON.stringify(despues) === '[""]' && !HUB.eleccion.forma && !ui, '6 · B falla en camino tras Deshacer: queda Deshacer y B no vuelve a salir (' + JSON.stringify({ enCamino, despues, ui }) + ')');
  ok(!p.errs.length, '5 y 6 · sin errores (' + p.errs.slice(0, 2).join(' · ') + ')');
  await b.close(); srv.close();
  if (fallo) process.exit(1);
  console.log('Elegir sin red en el navegador: OK.');
})().catch(e => { console.log('::error::' + (e && e.stack || e)); process.exit(1); });

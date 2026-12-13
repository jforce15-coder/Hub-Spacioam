/* Versión nueva sin cerrar la app (js/sa-nav.js · SAVersion, 4-dic-2026): Juan veía una versión vieja de Pendientes, los
   avisos y Pruebas porque la app deja la página abierta días. Con dobles del navegador: al volver a la página recarga si el
   servidor tiene otra (otro ?v= u otro código dentro de la página; el tamaño no cuenta: Cloudflare le suma bytes), nunca en una llamada, con la voz, con audio o con un borrador; sin
   bucles; y tirar hacia abajo (sa-tirar.js) también lo revisa. Vigía 13-dic-2026 (Juan: «ninguno lo veo aplicado»): al volver
   tras 20 s, al volver de la memoria del navegador (pageshow) y, a la vista, cada 4 min; como mucho cada 3 min.
   node .github/version-nueva.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const NAV = fs.readFileSync(path.join(__dirname, '..', 'js', 'sa-nav.js'), 'utf8');
const i0 = NAV.indexOf('/* ── Versión nueva sin cerrar la app'); if (i0 < 0) { console.log('::error::falta SAVersion en js/sa-nav.js'); process.exit(1); }
const CODIGO = NAV.slice(i0);
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const PAG = (v, cod) => '<html><script src="../js/sa-nav.js?v=' + v + '"></script><script>' + (cod || 'pintarPendientes()') + '</script><p>Pendientes</p></html>';
/* Un «documento» mínimo con lo que mira SAVersion: scripts con src y scripts con código. */
function docDe(html) {
  const src = [], cod = []; let m; const re = /<script(?:\s+src="([^"]*)")?>([\s\S]*?)<\/script>/g;
  while ((m = re.exec(html))) { const s1 = m[1], t2 = m[2]; if (s1) src.push({ getAttribute: k => k === 'src' ? s1 : null }); else cod.push({ textContent: t2 }); }
  return { src, cod, querySelectorAll: s => s === 'script[src],link[href]' ? src : s === 'script:not([src])' ? cod : [] };
}
function caja(o) {
  o = o || {};
  const st = { recargas: 0, pedidos: 0, ahora: 1e12, timers: [], ses: {}, oyentes: {} };
  const el = (n, attrs, extra) => Object.assign({ nodeName: n, getAttribute: k => (attrs || {})[k] || null, offsetParent: {} }, extra || {});
  const doc = {
    visibilityState: 'visible', activeElement: null, cargada: docDe(PAG('a') + '<script>cloudflare()</script>'), ov: null, textareas: [], media: [],
    querySelectorAll: s => s === 'audio,video' ? doc.media : s === 'textarea' ? doc.textareas : doc.cargada.querySelectorAll(s),
    querySelector: s => s === '#sa-nav-root .san-ov' ? doc.ov : null,
    addEventListener: (k, f) => { st.oyentes[k] = f; }
  };
  const win = {
    fetch: () => { st.pedidos++; return Promise.resolve({ ok: true, text: () => Promise.resolve(o.servidor || PAG('a')) }); },
    DOMParser: function () { this.parseFromString = t => { st.armados = (st.armados || 0) + 1; return docDe(t); }; }, sessionStorage: { getItem: k => st.ses[k] || null, setItem: (k, v) => { st.ses[k] = v; } }, SAOcupada: null, AlmaVozAqui: null,
    SARecarga: { recargar: () => { st.recargas++; } },   // la única recarga (js/sa-sesion.js)
    addEventListener: (k, f) => { st.oyentes['w:' + k] = f; }
  };
  const ctx = { window: win, document: doc, location: { hostname: o.host || 'hub.spacioam.com', href: 'https://hub.spacioam.com/alma/inicio.html#x', reload: () => { st.recargas++; } },
    Date: { now: () => st.ahora }, setTimeout: (f, ms) => { st.timers.push(f); st.esperas = (st.esperas || []).concat(ms); return st.timers.length; }, clearTimeout: () => {}, sessionStorage: win.sessionStorage,
    TextEncoder, Promise, String, Array, console };
  vm.createContext(ctx); vm.runInContext(CODIGO, ctx);
  const volver = async (seg) => { doc.visibilityState = 'hidden'; st.oyentes.visibilitychange(); st.ahora += seg * 1000; doc.visibilityState = 'visible'; st.oyentes.visibilitychange(); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r)); };
  const correrTimers = () => { const t = st.timers; st.timers = []; t.forEach(f => f()); };
  return { st, doc, win, volver, correrTimers };
}
(async () => {
  let c = caja();
  await c.volver(120);
  ok(c.st.pedidos === 1 && c.st.recargas === 0, 'la misma versión: pregunta al servidor y no recarga (lo que agregó Cloudflare no cuenta)');
  c = caja({ servidor: PAG('b') }); await c.volver(10);
  ok(c.st.pedidos === 0, 'menos de 20 s fuera: ni pregunta');
  c = caja({ servidor: PAG('b') }); await c.volver(25);
  ok(c.st.recargas === 1, 'volver tras 25 s ya pregunta (antes hacían falta 60 s: el cambio publicado no llegaba)');
  c = caja({ servidor: PAG('b') }); await c.volver(90);
  ok(c.st.recargas === 1, 'otra ?v= en el servidor: al volver a la página, recarga');
  c = caja({ servidor: PAG('a', 'pintarPendientes(); pintarPruebas()') }); await c.volver(90);
  ok(c.st.recargas === 1, 'mismo ?v= pero otro código dentro de la página: también recarga');
  c = caja({ servidor: PAG('a') + '<p>texto nuevo</p>  ' }); await c.volver(90);
  ok(c.st.recargas === 0, 'otros bytes sin otro código ni otro ?v= no recargan');

  c = caja({ servidor: PAG('b') }); c.doc.ov = { classList: { contains: k => k === 'on' || k === 'escena' || k === 'quieta' } }; await c.volver(90);
  ok(c.st.recargas === 1, 'en el inicio, la escena de la roca quieta (sin llamada) no cuenta como ocupada');
  c = caja({ servidor: PAG('b') }); c.doc.ov = { classList: { contains: k => k === 'on' } }; await c.volver(90);
  ok(c.st.recargas === 0, 'en la llamada de Alma no recarga');
  c.doc.ov = null; c.correrTimers();
  ok(c.st.recargas === 1, 'al colgar, recarga sola');
  c = caja({ servidor: PAG('b') }); c.win.AlmaVozAqui = () => true; await c.volver(90);
  ok(c.st.recargas === 0, 'con la voz de la página activa no recarga');
  c = caja({ servidor: PAG('b') }); c.doc.media = [{ paused: false, ended: false }]; await c.volver(90);
  ok(c.st.recargas === 0, 'con un audio sonando no recarga');
  c = caja({ servidor: PAG('b') }); c.doc.textareas = [{ offsetParent: {}, readOnly: false, value: 'hola Alma, mañana' }]; await c.volver(90);
  ok(c.st.recargas === 0, 'con un borrador sin mandar no recarga');
  c = caja({ servidor: PAG('b') }); c.win.SAOcupada = () => true; await c.volver(90);
  ok(c.st.recargas === 0, 'una página puede decir que está ocupada (SAOcupada)');

  c = caja({ servidor: PAG('b') }); await c.volver(90); const ses = Object.assign({}, c.st.ses);
  const c2 = caja({ servidor: PAG('b') }); Object.assign(c2.st.ses, ses); await c2.volver(90);
  ok(c.st.recargas === 1 && c2.st.recargas === 0, 'si tras recargar sigue «distinta», no recarga otra vez (sin bucles)');
  c = caja(); await c.volver(90); await c.volver(90);
  ok(c.st.pedidos === 1, 'pregunta como mucho cada 3 min al volver');
  c = caja(); await c.volver(90); c.st.ahora += 200000; await c.volver(30);
  ok(c.st.pedidos === 2, 'pasados 3 min, al volver pregunta otra vez');

  /* Vigía (13-dic-2026): la página a la vista (el iPad en casa) también se entera, sin esconderse nunca */
  c = caja({ servidor: PAG('b') });
  ok((c.st.esperas || []).indexOf(240000) >= 0, 'a la vista arma un solo vigía de 4 min al cargar');
  c.st.ahora += 250000; c.correrTimers(); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r));
  ok(c.st.pedidos === 1 && c.st.recargas === 1, 'el vigía pregunta sin que la página se esconda y recarga si hay versión nueva');
  c = caja({ servidor: PAG('b') }); c.doc.visibilityState = 'hidden'; c.st.ahora += 250000; c.correrTimers(); await new Promise(r => setImmediate(r));
  ok(c.st.pedidos === 0, 'escondida, el vigía no pregunta (ni se vuelve a armar)');
  c = caja({ servidor: PAG('b') }); c.st.oyentes['w:pageshow']({ persisted: true }); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r));
  ok(c.st.recargas === 1, 'al volver de la memoria del navegador (pageshow), pregunta y recarga');
  c = caja({ servidor: PAG('b') }); await c.win.SAVersion.revisar(true); await c.win.SAVersion.revisar(true);
  ok(c.st.recargas >= 1 && c.st.pedidos === 2, 'al tirar hacia abajo pregunta siempre');

  /* Guardia 5-dic-2026: la recarga caía encima de la conversación que Juan abría desde una notificación. */
  c = caja({ servidor: PAG('b') }); c.doc.visibilityState = 'hidden'; c.st.oyentes.visibilitychange(); c.st.ahora += 90000;
  c.doc.visibilityState = 'visible'; c.st.oyentes.pointerdown(); c.st.oyentes.visibilitychange(); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r));
  ok(c.st.recargas === 0, 'si la estás tocando (menos de 20 s) no recarga');
  c.st.ahora += 25000; c.correrTimers();
  ok(c.st.recargas === 1, 'cuando la dejas quieta, recarga');
  c = caja({ servidor: PAG('b') }); c.win.SAOcupada = () => true; await c.volver(90);
  ok(c.st.recargas === 0, 'la página dice que está en uso (el Hub en una conversación o en Epi): no recarga');
  c = caja(); await c.volver(700); await c.volver(700);
  ok(c.st.pedidos === 2 && c.st.armados === 1, 'el mismo HTML que ya se vio igual no se vuelve a armar (memoria al volver)');
  const HUB = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  ok(/window\.SAOcupada = function \(\) \{ var st = self\.state; return st\.vista !== "hub" \|\| !!self\._appAbierta/.test(HUB), 'el Hub solo se deja recargar en el bento, sin una app abierta (SAOcupada)');
  const SW = fs.readFileSync(path.join(__dirname, '..', 'OneSignalSDKWorker.js'), 'utf8');
  ok(!/return m \|\| caches\.match\("\.\/"\)/.test(SW) && /raiz \? caches\.match\("\.\/"\)/.test(SW), 'con la red lenta, una página sin copia espera a la red: nunca muestra el inicio del Hub en su lugar (service worker)');
  ok(/if \(r && r\.ok === false && r\.error === 'session' && !expirando && global\.SASesion && global\.SASesion\.verificar\) return r;/.test(fs.readFileSync(path.join(__dirname, '..', 'js', 'sa-auth-client.js'), 'utf8')), 'un «session» del servidor no saca a nadie sin preguntarle al login (sa-auth-client deja que decida sa-sesion)');
  ok(/lugarUrl\(\) \{/.test(HUB) && /u\.searchParams\.set\("conv", k\)/.test(HUB) && /this\.lugarUrl\(\);/.test(HUB), 'el Hub guarda en la dirección la conversación abierta (?conv=), así una recarga vuelve a ella');
  c = caja({ host: 'hola.spacioam.com' });
  ok(!c.win.SAVersion, 'fuera de hub.spacioam.com no hace nada');
  const T = fs.readFileSync(path.join(__dirname, '..', 'js', 'sa-tirar.js'), 'utf8');
  ok(/function refrescar[\s\S]{0,300}SAVersion\.revisar\(true\)/.test(T), 'sa-tirar.js: tirar hacia abajo también revisa la versión');
  process.exit(fallo);
})();

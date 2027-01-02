/* La app de Alma se entera de todo cierre de sesión (31-dic-2026): salir desde el Hub o desde Alma (en esta pestaña, en otra o en un marco), una sesión vencida o rechazada, y
   abrir el inicio sin sesión. Un solo aviso ({accion:"voz",que:"salir"}) y una sola función, avisarApp en js/sa-sesion.js. Corre los
   archivos de verdad con dobles del navegador.   node .github/sesion-app.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const R = path.join(__dirname, '..'), lee = (f) => fs.readFileSync(path.join(R, f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const firma = (exp) => Buffer.from(JSON.stringify({ p: { email: 'uno@ejemplo.com', apps: {} }, exp })).toString('base64url') + '.firma';
const BUENA = firma(Date.now() + 864e5), VENCIDA = firma(Date.now() - 1000), AVISO = '{"accion":"voz","que":"salir"}';

/* Una página del Hub dentro de la app: `ses` es la sesión guardada y `login`, lo que contesta el login. */
function pagina({ ses = null, ruta = '/alma/inicio.html', host = 'hub.spacioam.com', app = true, marco = false, login = { ok: true }, viejas = {}, cliente = true }) {
  const dijo = [], oyen = {}, guarda = (o) => { const d = { ...o }; return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; } }; };
  const oye = (k, f) => (oyen[k] = oyen[k] || []).push(f);
  const w = { localStorage: guarda({ ...viejas, ...(ses ? { sa_auth: ses } : {}) }), sessionStorage: guarda({}), addEventListener: oye, dispatchEvent() {}, matchMedia: () => ({ matches: false }), setInterval: () => 1, clearInterval() {},
    setTimeout: (f) => { if (String(f).includes('recargar')) return 1; return setTimeout(f, 0); }, clearTimeout, navigator: {}, indexedDB: { deleteDatabase() {} }, console, URLSearchParams, Event: function () {}, Blob, Response,
    atob: (s) => Buffer.from(s, 'base64').toString('binary'), escape, performance: { getEntriesByType: () => [] }, history: { replaceState() {} },
    location: { host, hostname: host, pathname: ruta, search: '', href: 'https://' + host + ruta, protocol: 'https:', reload() {}, replace() {} },
    document: { cookie: '', visibilityState: 'visible', addEventListener: oye, querySelector: () => null, getElementById: () => null, getElementsByTagName: () => [], createElement: () => ({}), head: { appendChild() {} } },
    fetch: async (u, i) => new Response(JSON.stringify(JSON.parse(i.body).action === 'verify' ? login : { ok: false, error: 'session' })) };
  w.window = w; w.self = w; w.top = marco ? {} : w;
  if (app) w.webkit = { messageHandlers: { alma: { postMessage: (m) => dijo.push(JSON.stringify(m)) } } };
  vm.createContext(w); vm.runInContext(lee('js/sa-sesion.js'), w);
  if (cliente) { vm.runInContext(lee('js/sa-auth-client.js'), w); vm.runInContext(lee('js/sa-session.js'), w); }
  (oyen.DOMContentLoaded || []).forEach((f) => f());
  return { w, oyen, salidas: () => dijo.filter((m) => m === AVISO).length, otros: () => dijo.filter((m) => m !== AVISO).length };
}
const espera = (ms) => new Promise((f) => setTimeout(f, ms));
const HUB = 'https://script.google.com/macros/s/x/exec', pide = (p) => p.w.fetch(HUB, { method: 'POST', body: '{"action":"algo"}' });

(async () => {
  let p = pagina({ ses: BUENA }); ok(p.salidas() === 0, '1 · con sesión, abrir el inicio no avisa nada');
  for (const [que, hace] of [['SA.logout', (x) => x.SA.logout()], ['SAAuth.clearSession', (x) => x.SAAuth.clearSession()], ['SASesion.borrar', (x) => x.SASesion.borrar()]]) {
    p = pagina({ ses: BUENA }); hace(p.w); ok(p.salidas() === 1 && p.w.SASesion.leer() === null, '2 · ' + que + ' borra la sesión y le avisa a la app');
  }
  const TRAMO = lee('index.html').match(/\n      salir: function \(\) \{([\s\S]*?)\n      \},/);
  p = pagina({ ses: BUENA, ruta: '/' }); p.w.self2 = { fotoBorrar() {}, copiasBorrar: () => Promise.resolve(), APPS: { home: '/' } };
  if (TRAMO) vm.runInContext('(function (self) {' + TRAMO[1] + '\n})(self2)', p.w);
  ok(!!TRAMO && p.salidas() >= 1 && p.w.SASesion.leer() === null, '2 · «Cerrar sesión» del Hub (index.html) le avisa a la app');
  const INI = lee('alma/inicio.html'), SALIR = INI.match(/\n  function salir\(\) \{([\s\S]*?)\n  \}/);
  p = pagina({ ses: BUENA }); Object.assign(p.w, { confirm: () => true, fotoBorrar() {}, NATIVA: false, nativa() {} });
  if (SALIR) vm.runInContext('(function () {' + SALIR[1] + '\n})()', p.w);
  ok(!!SALIR && p.salidas() >= 1 && p.w.SASesion.leer() === null, '2 · «Cerrar sesión» de Alma (alma/inicio.html) le avisa a la app');

  p = pagina({ ses: BUENA, login: { ok: false, error: 'session' } }); await pide(p); await espera(30);
  ok(p.salidas() >= 1 && p.w.SASesion.leer() === null, '3 · el servidor la rechaza y el login lo confirma: avisa');
  p = pagina({ ses: BUENA, login: { ok: true, profile: { apps: {} } } }); await pide(p); await espera(30);
  ok(p.salidas() === 0 && p.w.SASesion.leer() === BUENA, '3 · el login dice que vale: nadie sale y no avisa');
  p = pagina({ ses: BUENA, login: { ok: false, error: 'suspended' } }); p.w.SASesion.confirmar('hub'); await espera(30);
  ok(p.salidas() === 1, '3 · una cuenta suspendida al abrir: avisa');
  p = pagina({ viejas: { 'sa-session': '1' }, ruta: '/alma/gasto.html' }); await pide(p); await espera(30);
  ok(p.salidas() === 1, '3 · una sesión de antes, sin la firmada: avisa');
  p = pagina({ ruta: '/alma/gasto.html' }); await pide(p); await espera(30);
  ok(p.salidas() === 1, '3 · el servidor pide sesión y aquí no queda nada guardado: avisa');
  p = pagina({ viejas: { 'sa-session': '1' }, ruta: '/alma/gasto.html' }); p.w.sessionStorage.setItem('sa_sin_pulsera', String(Date.now())); await pide(p); await espera(30);
  ok(p.salidas() === 1, '3 · y también si ya se recargó por eso hace un momento');

  /* Otra pestaña o un marco cerró la sesión: la cookie y lo guardado se borran allá, y aquí solo llega «storage». */
  const llega = (x, e) => (x.oyen.storage || []).forEach((f) => f(e)), quita = { key: 'sa_auth', oldValue: BUENA, newValue: null };
  for (const ruta of ['/alma/inicio.html', '/alma/gasto.html', '/alma/proyectos.html']) {
    p = pagina({ ses: BUENA, ruta }); p.w.localStorage.removeItem('sa_auth'); llega(p, quita);
    ok(p.salidas() === 1, '3 · con ' + ruta + ' abierta, otra pestaña o un marco cierra la sesión: avisa');
  }
  p = pagina({ ses: BUENA }); p.w.localStorage.removeItem('sa_auth'); llega(p, { key: null, newValue: null }); ok(p.salidas() === 1, '3 · si se borra todo lo guardado: avisa');
  p = pagina({ ses: BUENA }); p.w.document.cookie = 'sa_auth=' + BUENA; p.w.localStorage.removeItem('sa_auth'); llega(p, quita); ok(p.salidas() === 0, '3 · si la sesión sigue en la cookie, no avisa');
  p = pagina({ ses: BUENA }); llega(p, { key: 'sa_auth', newValue: BUENA }); llega(p, { key: 'otra', newValue: null }); ok(p.salidas() === 0, '3 · si se renueva, o cambia otra cosa, no avisa');
  p = pagina({ ses: BUENA, marco: true }); p.w.localStorage.removeItem('sa_auth'); llega(p, quita); ok(p.salidas() === 0, '3 · un marco no avisa por su cuenta: lo hace la principal');

  for (const ruta of ['/', '/index.html', '/alma/', '/alma/index.html', '/alma/inicio.html']) {
    ok(pagina({ ruta, cliente: false }).salidas() === 1 && pagina({ ruta, ses: VENCIDA, cliente: false }).salidas() === 1, '4 · abrir ' + ruta + ' sin sesión, o con una vencida: avisa');
  }
  ok(pagina({ ses: 'algo-raro' }).salidas() === 0, '4 · una sesión que no se entiende la decide el login, no esta cuenta');
  ok(pagina({ ruta: '/privacidad.html' }).salidas() === 0 && pagina({ marco: true }).salidas() === 0 && pagina({ host: 'epi.spacioam.com', ruta: '/' }).salidas() === 0, '4 · una página suelta, un marco u otra app no avisan al abrir');
  p = pagina({ app: false }); p.w.SASesion.borrar(); ok(p.salidas() === 0, '4 · en el navegador, sin la app, todo sigue igual');

  /* Una sola función: nadie más manda el aviso ni borra la sesión por su lado. */
  const sueltos = execFileSync('git', ['grep', '-nE', 'accion["\']?: *["\']voz["\'], *["\']?que["\']?: *["\']salir["\']', '--', '*.js', '*.html', ':!.github'], { cwd: R, encoding: 'utf8' }).trim().split('\n');
  ok(sueltos.length === 1 && /^js\/sa-sesion\.js:\d+: +function avisarApp\(\)/.test(sueltos[0]), '5 · el aviso sale de un solo lugar (js/sa-sesion.js, avisarApp): ' + sueltos.map((l) => l.split(':').slice(0, 2).join(':')).join(', '));
  process.exit(fallo);
})();

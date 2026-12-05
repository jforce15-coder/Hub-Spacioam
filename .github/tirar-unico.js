/* Prueba de «Desliza para actualizar» único, con dobles (sin navegador). Repite el 27-nov-2026: en el iPhone, al bajar
   la Bandeja del Hub salían DOS íconos de actualizar encimados: el de todas las páginas (js/sa-tirar.js en el navegador,
   o el nativo de la app de Alma) y una flecha propia que el Hub dibujaba aparte (ptrInit en index.html). Revisa que:
   1. ninguna página ni script (fuera de js/sa-tirar.js) arma su propio gesto de bajar para actualizar: dice qué
      actualizar con window.saRefrescar;
   2. el Hub define window.saRefrescar: en ALMA relee lo vivo y los hilos (ptrRefrescar); en lo demás devuelve false;
   3. sa-tirar.js usa saRefrescar y, si devuelve false, toca el botón Actualizar de esa pantalla o recarga, como antes;
   4. sa-tirar.js no se arma dentro de una ventana (role="dialog"): ahí bajar el dedo la cierra;
   5. sa-sesion.js carga la versión nueva de sa-tirar.js (otra ?v=).
   node .github/tirar-unico.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');

/* 1 · un solo gesto: un listener de toque que termina en refrescar/recargar es un gesto propio */
const PROPIO = /addEventListener\(\s*["']touch(start|move)["'][\s\S]{0,2500}?(saRefrescar|ptrRefrescar|location\.reload|\.refrescar)\s*\(/;
let archivos = [];
try { archivos = cp.execSync('git ls-files "*.html" "js/*.js" "alma/*.js"', { cwd: RAIZ }).toString().trim().split('\n').filter(Boolean); } catch (e) { archivos = ['index.html', 'alma/bandeja.html']; }
const propios = archivos.filter((f) => f !== 'js/sa-tirar.js' && fs.existsSync(path.join(RAIZ, f)) && PROPIO.test(leer(f)));
ok(propios.length === 0, '1 · ninguna página arma su propio «Desliza para actualizar» (usa window.saRefrescar y js/sa-tirar.js): ' + (propios.join(', ') || 'ninguna'));
ok(PROPIO.test('document.addEventListener("touchstart", function (e) { d = {}; }); var soltar = function () { self.ptrRefrescar().then(function () {}); };'), '1 · la revisión reconoce el gesto viejo del Hub (ptrInit)');

/* 2 · el Hub dice qué actualizar */
const HUB = leer('index.html');
ok(!/ptrInit\s*\(/.test(HUB), '2 · el Hub ya no tiene ptrInit (su flecha propia)');
const sr = /window\.saRefrescar = function \(\) \{ ([^\n]*) \};/.exec(HUB);
ok(!!sr && /vista === "alma" \? self\.ptrRefrescar\(\) : false/.test(sr[1]), '2 · window.saRefrescar: en ALMA, ptrRefrescar; en lo demás, false');
ok(/\n  ptrRefrescar\(\) \{/.test(HUB), '2 · ptrRefrescar sigue (relee lo vivo y los hilos abiertos)');

/* 3 y 4 · sa-tirar.js con un documento de mentira */
const SRC = leer('js/sa-tirar.js');
function correr(o) {
  const L = {}, clicks = [], body = { nodeType: 1, tagName: 'BODY', appendChild() {}, hasAttribute: () => false, getAttribute: () => null, classList: { contains: () => false }, scrollTop: 0 };
  const boton = { disabled: false, parentElement: { getClientRects: () => [1] }, click: () => clicks.push('boton') };
  const de = { documentElement: { hasAttribute: () => false, classList: { add() {} }, scrollTop: 0 }, body, head: { appendChild() {} },
    createElement: () => ({ setAttribute() {}, classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, style: {}, set innerHTML(v) {}, firstChild: { style: {} } }),
    addEventListener: (t, f) => { L[t] = f; }, querySelectorAll: () => (o.boton ? [boton] : []) };
  body.parentElement = null; de.documentElement.querySelectorAll = de.querySelectorAll; body.querySelectorAll = de.querySelectorAll;
  let recargas = 0;
  const w = { matchMedia: () => ({ matches: true }), getComputedStyle: () => ({ touchAction: 'auto', overflowY: 'visible' }), scrollY: 0, location: { reload: () => { recargas++; } }, SARecarga: { recargar: () => { recargas++; } } };
  if (o.saRefrescar) w.saRefrescar = o.saRefrescar;
  const ctx = { window: w, document: de, navigator: { userAgent: 'iPhone Safari', vibrate() {} }, location: w.location, Promise, setTimeout: (f) => f(), String, Math };
  vm.createContext(ctx); vm.runInContext(SRC, ctx, { filename: 'sa-tirar.js' });
  return { w, L, clicks, recargas: () => recargas, objetivo: (rol) => ({ nodeType: 1, tagName: 'DIV', parentElement: body, hasAttribute: () => false, getAttribute: (k) => (k === 'role' ? rol || null : null), classList: { contains: () => false }, scrollTop: 0, isContentEditable: false, querySelectorAll: de.querySelectorAll }) };
}
const tirar = (c, rol) => { c.L.touchstart({ touches: [{ clientY: 10, clientX: 50 }], target: c.objetivo(rol) }); c.L.touchmove({ touches: [{ clientY: 400, clientX: 52 }] }); c.L.touchend(); };
{ let n = 0; const c = correr({ saRefrescar: () => { n++; return Promise.resolve(); }, boton: true }); tirar(c);
  ok(n === 1 && c.clicks.length === 0 && c.recargas() === 0, '3 · con saRefrescar (ALMA): actualiza la página, sin tocar el botón ni recargar'); }
{ let n = 0; const c = correr({ saRefrescar: () => { n++; return false; }, boton: true }); tirar(c);
  ok(n === 1 && c.clicks.length === 1 && c.recargas() === 0, '3 · saRefrescar devuelve false: toca el botón Actualizar de la pantalla'); }
{ const c = correr({ saRefrescar: () => false }); tirar(c);
  ok(c.recargas() === 1, '3 · saRefrescar devuelve false y no hay botón: recarga'); }
{ let n = 0; const c = correr({ saRefrescar: () => { n++; return Promise.resolve(); } }); tirar(c, 'dialog');
  ok(n === 0 && c.recargas() === 0, '4 · dentro de una ventana (role="dialog") no se arma'); }
{ const c = correr({}); ok(c.w.SATirar && typeof c.w.SATirar.refrescar === 'function', '3 · la app de iPhone sigue teniendo SATirar.refrescar para su gesto nativo'); }

/* 5 · versión nueva */
const ses = leer('js/sa-sesion.js'), v = (/sa-tirar\.js\?v=([\w-]+)/.exec(ses) || [])[1] || '';
let vMain = ''; try { vMain = (/sa-tirar\.js\?v=([\w-]+)/.exec(cp.execSync('git show origin/main:js/sa-sesion.js', { cwd: RAIZ, stdio: ['ignore', 'pipe', 'ignore'] }).toString()) || [])[1] || ''; } catch (e) {}
ok(!!v && v >= '2026-11-27a', '5 · sa-sesion.js carga sa-tirar.js con su ?v= nueva (' + v + (vMain && vMain !== v ? ', antes ' + vMain : '') + ')');
process.exit(fallo);

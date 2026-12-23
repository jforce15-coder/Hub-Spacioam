/* LOS ANILLOS DE LA ÓRBITA SE PUEDEN TOCAR SIEMPRE (Juan, 8-dic-2026: «Arregla los anillos»). Cuando un anillo vuela (cae
   en la apertura, la roca lo lleva o lo aparta), js/alma-fisica.js (capaVuelo) baja su capa entera (#pob, con todos los
   anillos) a la capa de vuelo, debajo de la escena de la roca (.san-ov de sa-nav), para que lo que vuela pase por debajo
   de la roca (Juan, 4-dic-2026). Los anillos quietos quedaban debajo del fondo de la escena: el toque se lo llevaba el
   fondo y su chat no se abría.
   El diseño (escalón 1 de docs/PIRAMIDE.md) está en js/alma-fisica.js (reenvio): un toque en el fondo encima de algo
   quieto de una capa bajada le llega entero (apretar, soltar, clic) a eso; la capa nunca sube a la vista.
   Esta revisión, sin navegador y en segundos: corre js/alma-fisica.js de verdad sobre una página de mentira (la escena de
   la roca con su fondo, la roca y #pob con tres anillos y sus nombres; quién recibe un toque se decide por las capas, como
   en el navegador) y, en el iPhone (390 × 844) y en el iPad (820 × 1180), 3 corridas seguidas (otro anillo vuela y la
   órbita va girada), comprueba con un anillo en vuelo:
   1. #pob bajó a la capa de vuelo (si no, la prueba no prueba nada) y nunca vuelve a subir por un toque;
   2. tocar un anillo quieto (y el nombre de otro) abre su chat una sola vez y el fondo no se entera;
   3. tocar el fondo vacío sigue llegando al fondo; tocar la roca, a la roca; el anillo que vuela no abre nada;
   4. con el ratón (computadora) también.
   La parte con navegador (Playwright, toques de verdad en el inicio) es .github/anillos-tocables-navegador.js: se corre a
   mano y la repiten los bots después de unir.
   node .github/anillos-tocables.js [raíz] */
const fs = require('fs'), path = require('path');
const raiz = path.resolve(process.argv[2] || '.');
const FIS = fs.readFileSync(path.join(raiz, 'js/alma-fisica.js'), 'utf8');
const NAV = fs.readFileSync(path.join(raiz, 'js/sa-nav.js'), 'utf8');
const fallas = [];
const mal = (m) => { if (fallas.indexOf(m) < 0) fallas.push(m); };

/* Las alturas de verdad: la escena de la roca (CAPA.base + 10), la capa de vuelo (CAPA.base + 9) y #pob (alma/inicio.html). */
const base = +((NAV.match(/var CAPA = \{[^}]*base:\s*(\d+)/) || [])[1]);
const zEsc = +((NAV.match(/\.san-scope \.san-ov\{position:fixed;inset:0;z-index:calc\(var\(--san-z\) \+ (\d+)\)/) || [])[1]);
const zVuelo = +((NAV.match(/vuelo: CAPA\.base \+ (\d+)/) || [])[1]);
const zPob = +((fs.readFileSync(path.join(raiz, 'alma/inicio.html'), 'utf8').match(/\.pob \{[^}]*z-index:\s*(\d+)/) || [])[1]);
if (!base || !zEsc || !zVuelo || !zPob) { console.log('::error::No pude leer las capas (CAPA, .san-ov y vuelo en js/sa-nav.js; .pob en alma/inicio.html): actualiza esta revisión si cambiaron.'); process.exit(1); }

/* ── Una página de mentira: lo justo para que la física corra y para decidir quién recibe un toque ── */
function pagina(W, H) {
  let orden = 0;
  const listeners = (o) => { o._l = []; o.addEventListener = (t, f, c) => o._l.push({ t, f, c: c === true || !!(c && c.capture) }); o.removeEventListener = (t, f) => { o._l = o._l.filter((x) => x.t !== t || x.f !== f); }; };
  class Ev {
    constructor(type, o) { Object.assign(this, o || {}); this.type = type; this.defaultPrevented = false; this._alto = false; this._ya = false; }
    stopPropagation() { this._alto = true; } stopImmediatePropagation() { this._alto = this._ya = true; } preventDefault() { if (this.cancelable !== false) this.defaultPrevented = true; }
  }
  class MouseEvent extends Ev {} class PointerEvent extends MouseEvent {}
  const w = { innerWidth: W, innerHeight: H, MouseEvent, PointerEvent, matchMedia: () => ({ matches: false }), _raf: [] };
  w.requestAnimationFrame = (f) => w._raf.push(f);
  const d = { _todos: [] }; listeners(w); listeners(d);
  function despachar(t, ev) {
    ev.target = t; const camino = []; for (let p = t; p; p = p.parentElement) camino.push(p); camino.push(d, w);
    const llamar = (n, fase) => { for (const l of n._l.slice()) { if (l.t !== ev.type || (fase === 1 && !l.c) || (fase === 3 && l.c)) continue; ev.currentTarget = n; l.f.call(n, ev); if (ev._ya) return; } };
    for (let i = camino.length - 1; i > 0 && !ev._alto; i--) llamar(camino[i], 1);
    if (!ev._alto) llamar(t, 2);
    for (let i = 1; i < camino.length && !ev._alto; i++) llamar(camino[i], 3);
    return !ev.defaultPrevented;
  }
  function el(padre, o) {
    const e = { tagName: (o.tag || 'div').toUpperCase(), id: o.id || '', parentElement: padre, hijos: [], css: o.css || {}, caja: o.caja, attrs: o.attrs || {}, isConnected: true, _orden: orden++, style: {} };
    e.className = (o.cls || ''); e.classList = { contains: (c) => e.className.split(/\s+/).indexOf(c) >= 0 };
    listeners(e); e.dispatchEvent = (ev) => despachar(e, ev);
    e.getAttribute = (n) => (n in e.attrs ? String(e.attrs[n]) : null);
    e.contains = (x) => { for (let p = x; p; p = p.parentElement) if (p === e) return true; return false; };
    e.matches = (s) => coincide(e, s);
    e.closest = (s) => { for (let p = e; p; p = p.parentElement) if (coincide(p, s)) return p; return null; };
    e.getBoundingClientRect = () => {
      let dx = 0, dy = 0; for (let p = e; p; p = p.parentElement) { const m = /(-?[\d.]+)px (-?[\d.]+)px/.exec(p.style.translate || ''); if (m) { dx += +m[1]; dy += +m[2]; } }
      const c = e.caja || { x: 0, y: 0, w: W, h: H }; return { left: c.x + dx, top: c.y + dy, right: c.x + c.w + dx, bottom: c.y + c.h + dy, width: c.w, height: c.h, x: c.x + dx, y: c.y + dy };
    };
    e.getClientRects = () => [e.getBoundingClientRect()];
    Object.defineProperty(e, 'offsetWidth', { get: () => (e.caja ? e.caja.w : W) }); Object.defineProperty(e, 'offsetHeight', { get: () => (e.caja ? e.caja.h : H) });
    if (padre) padre.hijos.push(e); d._todos.push(e); return e;
  }
  /* selectores simples: «a, b», descendiente con espacio, tag · .clase · #id · [attr] · [attr=valor] (y compuestos) */
  function simple(e, s) {
    const partes = s.match(/(^[a-z]+)|(\.[\w-]+)|(#[\w-]+)|(\[[^\]]+\])/gi) || [];
    if (!partes.length) return false;
    return partes.every((p) => {
      if (p[0] === '.') return e.classList.contains(p.slice(1));
      if (p[0] === '#') return e.id === p.slice(1);
      if (p[0] === '[') { const m = /^\[([\w-]+)(?:=["']?([^"'\]]*)["']?)?\]$/.exec(p); return !!m && (m[2] == null ? m[1] in e.attrs : String(e.attrs[m[1]]) === m[2]); }
      return e.tagName === p.toUpperCase();
    });
  }
  function coincide(e, sel) {
    if (!e || !e.attrs) return false;
    return sel.split(',').some((uno) => {
      const L = uno.trim().split(/\s+/); if (!simple(e, L[L.length - 1])) return false;
      let p = e.parentElement; for (let i = L.length - 2; i >= 0; i--) { while (p && !simple(p, L[i])) p = p.parentElement; if (!p) return false; p = p.parentElement; }
      return true;
    });
  }
  d.documentElement = el(null, { tag: 'html' }); d.body = el(d.documentElement, { tag: 'body', css: { pointerEvents: 'none' } });
  d.querySelectorAll = (s) => d._todos.filter((e) => coincide(e, s));
  d.getElementById = (id) => d._todos.find((e) => e.id === id) || null;
  w.getComputedStyle = (e) => {
    let pe = 'auto'; for (let p = e; p; p = p.parentElement) if (p.css.pointerEvents) { pe = p.css.pointerEvents; break; }
    return { position: e.css.position || 'static', zIndex: e.style.zIndex || (e.css.zIndex != null ? String(e.css.zIndex) : 'auto'), pointerEvents: pe };
  };
  /* quién recibe el toque: lo que acepta toques bajo el punto, en la capa fija (de más afuera) más alta y, en ella, lo último del DOM */
  d.elementFromPoint = (x, y) => {
    let mejor = null, clave = null;
    for (const e of d._todos) {
      if (!e.caja || w.getComputedStyle(e).pointerEvents === 'none') continue;
      const r = e.getBoundingClientRect(); if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      let z = 0; for (let p = e; p; p = p.parentElement) if (p.css.position === 'fixed') z = parseInt(w.getComputedStyle(p).zIndex, 10) || 0;
      const k = [z, e._orden]; if (!clave || k[0] > clave[0] || (k[0] === clave[0] && k[1] > clave[1])) { mejor = e; clave = k; }
    }
    return mejor;
  };
  w.cuadros = (n) => { for (let i = 0; i < n; i++) { const L = w._raf.splice(0); L.forEach((f) => f(performance.now())); } };
  /* un toque con el dedo: apretar, soltar y el clic, los tres al que estaba debajo al apretar (el navegador captura el dedo) */
  w.tocar = (x, y, raton) => {
    const t = d.elementFromPoint(x, y); if (!t) return null;
    const o = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: raton ? 1 : 7, pointerType: raton ? 'mouse' : 'touch', isPrimary: true };
    despachar(t, new PointerEvent('pointerdown', o)); despachar(raton ? d.elementFromPoint(x, y) || t : t, new PointerEvent('pointerup', o)); despachar(t, new MouseEvent('click', o));
    return t;
  };
  return { w, d, el };
}

/* ── El inicio de mentira: la escena de la roca (fondo, roca) y #pob con tres anillos (cada uno con su nombre) ── */
function inicio(W, H, roca, giro, vuela) {
  const P = pagina(W, H), { w, d, el } = P, toques = [];
  w.SANav = { capa: () => ({ tope: 2147483600, roca: 2147483623, vuelo: base + zVuelo }), rocaRitmo: () => ({ k: 1 }) };
  const raizNav = el(d.body, { id: 'sa-nav-root', cls: 'san-scope', css: { pointerEvents: 'none' } });
  const ov = el(raizNav, { cls: 'san-ov on escena', css: { position: 'fixed', zIndex: base + zEsc, pointerEvents: 'auto' }, caja: { x: 0, y: 0, w: W, h: H } });
  const fondo = el(ov, { cls: 'san-ov-bg', caja: { x: 0, y: 0, w: W, h: H } });
  const piedra = el(ov, { cls: 'san-rock', caja: { x: roca.x - roca.r, y: roca.y - roca.r, w: 2 * roca.r, h: 2 * roca.r } });
  fondo.addEventListener('click', () => toques.push('fondo')); fondo.addEventListener('pointerdown', () => toques.push('fondo:apreta'));
  piedra.addEventListener('pointerdown', () => toques.push('roca'));
  const pob = el(d.body, { id: 'pob', cls: 'pob orbita', css: { position: 'fixed', zIndex: zPob, pointerEvents: 'none' }, caja: { x: 0, y: 0, w: W, h: H } });
  const A = [-52, -128, 52].map((g, i) => {
    const a = (g + giro) * Math.PI / 180, x = roca.x + roca.R * Math.cos(a), y = roca.y + roca.R * Math.sin(a);
    const s = el(pob, { cls: 'pob-s', caja: { x, y, w: 0, h: 0 } });
    const an = el(s, { cls: 'an', attrs: { role: 'button', tabindex: 0 }, css: { pointerEvents: 'auto' }, caja: { x: x - 17, y: y - 17, w: 34, h: 34 } });
    const et = el(s, { cls: 'et', css: { pointerEvents: 'auto' }, caja: { x: x - 50, y: y + 22, w: 100, h: 28 } });
    const id = 'p' + (i + 1), abre = (e) => { toques.push('abre:' + id); e.stopPropagation(); };
    an.addEventListener('click', abre); et.addEventListener('click', abre);
    return { an, et, id, x, y };
  });
  try { new Function('window', 'document', FIS)(w, d); } catch (e) { mal('js/alma-fisica.js no carga en la página de mentira: ' + e.message); return null; }
  const AF = w.AlmaFisica;
  if (!AF || !AF.iniciar({ selector: '[data-fisica], .pob-s .an' })) { mal('js/alma-fisica.js: AlmaFisica.iniciar no arrancó en la página de mentira.'); return null; }
  w.cuadros(3);
  const v = A[vuela]; AF.agarrar(v.an); AF.mover(v.an, v.x + 70, v.y + 45); w.cuadros(4);   // ese anillo vuela (la roca lo lleva)
  return { w, d, pob, A, toques, v, roca };
}

const PANTALLAS = [
  { nom: 'iPhone 390 × 844', W: 390, H: 844, roca: { x: 196, y: 355, r: 127, R: 183 } },
  { nom: 'iPad 820 × 1180', W: 820, H: 1180, roca: { x: 410, y: 496, r: 133, R: 193 } }
];
for (const p of PANTALLAS) for (let corrida = 0; corrida < 3; corrida++) {
  const nom = p.nom + ', corrida ' + (corrida + 1), I = inicio(p.W, p.H, p.roca, corrida * 17, corrida % 3);
  if (!I) break;
  const { w, pob, A, toques, v, roca } = I, quietos = A.filter((a) => a !== v);
  if (String(pob.style.zIndex) !== String(base + zVuelo - 1)) { mal(nom + ': con un anillo en vuelo, #pob no bajó a la capa de vuelo de lo que no es de un grupo (' + (base + zVuelo - 1) + ', vuelo − 1: Decisión 141); la prueba no prueba nada. ¿Cambió capaVuelo?'); continue; }
  const caso = (que, x, y, espera, raton) => {
    toques.length = 0; w.tocar(x, y, raton); w.cuadros(1);
    const hay = toques.slice();
    if (String(pob.style.zIndex) !== String(base + zVuelo - 1)) mal(nom + ', ' + que + ': #pob quedó con z-index ' + pob.style.zIndex + ' después del toque: la capa solo sube un instante para preguntar quién está debajo (nada por encima de la roca).');
    if (JSON.stringify(hay) !== JSON.stringify(espera)) mal(nom + ', ' + que + ': llegó ' + JSON.stringify(hay) + ' y debía llegar ' + JSON.stringify(espera) + '.');
  };
  caso('toque en un anillo quieto', quietos[0].x, quietos[0].y, ['abre:' + quietos[0].id]);
  caso('toque en el nombre de otro anillo quieto', quietos[1].x, quietos[1].y + 36, ['abre:' + quietos[1].id]);
  caso('clic con el ratón en un anillo quieto', quietos[1].x, quietos[1].y, ['abre:' + quietos[1].id], true);
  caso('toque en el fondo vacío', 10, p.H - 10, ['fondo:apreta', 'fondo']);
  caso('toque en la roca', roca.x, roca.y, ['roca']);
  const rv = v.an.getBoundingClientRect();
  caso('toque en el anillo que vuela (pasa por debajo de la escena, como antes)', (rv.left + rv.right) / 2, (rv.top + rv.bottom) / 2, ['fondo:apreta', 'fondo']);
}

/* Y en el archivo: se registra en window y en captura (antes que la siesta y los demás de la página) */
if (!/\["pointerdown", "pointerup", "pointercancel", "click"\]\.forEach\(function \(t\) \{ w\.addEventListener\(t, reenvio, true\); \}\)/.test(FIS))
  mal('js/alma-fisica.js: el reenvío del toque va en window y en captura para pointerdown, pointerup, pointercancel y click (así ningún otro de la página, como la siesta, ve el toque en el fondo).');

if (fallas.length) { fallas.forEach((f) => console.log('::error::' + f)); console.log('✗ Los anillos de la órbita se pueden tocar siempre: ' + fallas.length + ' falla(s).'); process.exit(1); }
console.log('✓ Los anillos de la órbita se pueden tocar siempre: con un anillo en vuelo, los quietos y sus nombres abren su chat (iPhone e iPad, 3 corridas); el fondo, la roca y lo que vuela, como antes.');

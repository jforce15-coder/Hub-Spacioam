/* Aviso de logro: C y luego A (Juan, 17-dic-2026, banco «Aviso de logro», registro Alma App › Cocina: «Debería salir C y
   después pasan algunos segundos y sale en la parte de arriba A… Similar a como pasa en los videojuegos»).
   Corre js/sa-logros.js con un documento de mentira y un reloj de mentira y revisa:
   1. Primero el sello (C) abajo, con el Nivel avanzando en su barra; se va solo.
   2. Después, unos segundos sin nada en pantalla.
   3. Luego A arriba, una sola línea «Desbloqueaste · …»; se va sola. Nunca dos avisos a la vez.
   4. Tres logros juntos: UN solo C («y 2 logros más») y UN solo A, no una cadena de ventanitas (Decisión 099).
   5. Con la isla de Alma (AlmaIsla.activa), A va a la isla (AlmaIsla.avisar) y no sale la píldora.
   6. alVisto recibe todos los ids al terminar.
   7. El sello no tapa los botones de abajo de la página (el pie, las pestañas, la roca de Alma). */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'sa-logros.js'), 'utf8');
let fallas = 0;
function ok(c, m) { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fallas++; }

function mundo(conIsla, pie) {
  let ahora = 0, tid = 0; const timers = [];
  const setTimeout = (f, ms) => { timers.push({ id: ++tid, t: ahora + (ms || 0), f }); return tid; };
  const clearTimeout = (id) => { const i = timers.findIndex((x) => x.id === id); if (i >= 0) timers.splice(i, 1); };
  const avanzar = (ms) => { const fin = ahora + ms; for (;;) { timers.sort((a, b) => a.t - b.t); const x = timers[0]; if (!x || x.t > fin) break; timers.shift(); ahora = x.t; x.f(); } ahora = fin; };
  const body = { hijos: [], appendChild(e) { e.padre = body; this.hijos.push(e); } };
  function el(tag) {
    const e = { tag, className: '', style: {}, attrs: {}, innerHTML: '', textContent: '', id: '',
      setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k]; },
      remove() { const i = body.hijos.indexOf(this); if (i >= 0) body.hijos.splice(i, 1); },
      querySelector(q) { if (q === 'button') return /<button/.test(this.innerHTML) ? { onclick: null, focus() {} } : null; if (/barra em/.test(q)) { const m = this.innerHTML.match(/data-a="(\d+)" style="width:(\d+)%"/); return m ? (this._em = this._em || { a: m[1], style: { width: m[2] + '%' }, getAttribute() { return m[1]; } }) : null; } return null; },
      appendChild() {} };
    e.classList = { add(c) { if (!e.className.split(' ').includes(c)) e.className = (e.className + ' ' + c).trim(); }, remove(c) { e.className = e.className.split(' ').filter((x) => x !== c).join(' '); } };
    return e;
  }
  const head = { appendChild() {} };
  const document = { body, head, createElement: el, getElementById: () => null };
  /* pie: el top de un botón de abajo de la página (p. ej. «Ver todas las recetas»), para ver que el sello no lo tape */
  if (pie) document.elementsFromPoint = (x, y) => (y >= pie ? [{ closest: (q) => (/slg/.test(q) ? null : { getBoundingClientRect: () => ({ top: pie }) }) }] : []);
  const isla = [];
  const w = { document, setTimeout, clearTimeout, requestAnimationFrame: (f) => setTimeout(f, 16), innerWidth: 390, innerHeight: 844 };
  if (conIsla) w.AlmaIsla = { activa: () => true, avisar: (x) => { isla.push({ t: ahora, x }); return 'id-' + isla.length; } };
  w.window = w;
  vm.createContext(w); vm.runInContext(SRC, w);
  const avisos = () => body.hijos.filter((e) => /\bslg\b/.test(e.className));
  return { w, avanzar, avisos, isla, reloj: () => ahora };
}

/* 1 · 2 · 3 · 6: un logro, sin isla */
{
  const m = mundo(false), vistos = [];
  m.w.SALogros.configurar({ nivel: () => ({ n: 2, nombre: 'Ayudante', puntos: 12, desde: 8, siguiente: 18, faltan: 6 }) });
  m.w.SALogros.avisar([{ id: 'l1', titulo: 'Ahora cocinas con el microondas', texto: 'Tu primera receta.', puntos: 3 }], (ids) => vistos.push(...ids));
  m.avanzar(100);
  let a = m.avisos();
  ok(a.length === 1 && /\bsello\b/.test(a[0].className) && /\bon\b/.test(a[0].className), '1. primero sale C: el sello abajo');
  ok(/Desbloqueaste/.test(a[0].innerHTML) && /Nivel 2 · Ayudante/.test(a[0].innerHTML), '1. el sello dice «Desbloqueaste» y el Nivel');
  const em = a[0].querySelector('.barra em[data-a]');
  ok(em && Number(em.a) === 40 && em.style.width === '40%', '1. la barra avanza hasta donde quedó el Nivel (de 10 % a 40 %)');
  ok(/data-a="40" style="width:10%"/.test(a[0].innerHTML), '1. la barra arranca con los puntos de antes del logro');
  m.avanzar(4500 + 420 + 10);
  ok(m.avisos().length === 0, '1. C se va solo');
  m.avanzar(1000);
  ok(m.avisos().length === 0, '2. pasan unos segundos sin nada en pantalla');
  m.avanzar(1000);
  a = m.avisos();
  ok(a.length === 1 && /\binsignia\b/.test(a[0].className) && /Desbloqueaste/.test(a[0].innerHTML) && /microondas/.test(a[0].innerHTML), '3. luego A arriba: «Desbloqueaste · …»');
  ok(!vistos.length, '6. mientras se ve, no se marca visto todavía');
  m.avanzar(4000 + 420 + 10);
  ok(m.avisos().length === 0, '3. A se va sola');
  ok(vistos.join() === 'l1', '6. al terminar, alVisto recibe el logro');
}
/* 3 · nunca dos a la vez, y 4 · tres logros juntos */
{
  const m = mundo(false), vistos = []; let max = 0, sellos = 0, insignias = 0, antes = '';
  m.w.SALogros.avisar([1, 2, 3].map((i) => ({ id: 'x' + i, titulo: 'Logro ' + i, texto: 't', puntos: 1 })), (ids) => vistos.push(...ids));
  for (let t = 0; t < 20000; t += 50) {
    m.avanzar(50); const a = m.avisos(); max = Math.max(max, a.length);
    const k = a.map((e) => e.className.split(' ')[1]).join();
    if (k !== antes) { if (k === 'sello') sellos++; if (k === 'insignia') insignias++; antes = k; }
  }
  ok(max === 1, '3. nunca hay dos avisos a la vez');
  ok(sellos === 1 && insignias === 1, '4. tres logros juntos: un solo C y un solo A (no una cadena de ventanitas)');
  ok(vistos.sort().join() === 'x1,x2,x3', '4. los tres quedan vistos');
}
{
  const m = mundo(false);
  m.w.SALogros.avisar([1, 2, 3].map((i) => ({ id: 'y' + i, titulo: 'Logro ' + i, texto: 't' })));
  m.avanzar(100);
  ok(/y 2 logros más/.test(m.avisos()[0].innerHTML), '4. el sello dice «y 2 logros más»');
  m.avanzar(4500 + 420 + 1800 + 100);
  ok(/Logro 1 · y 2 más/.test(m.avisos()[0].innerHTML), '4. A dice «Logro 1 · y 2 más» en una línea');
}
/* Nada que tape: el sello sube arriba de los botones de abajo */
{
  const m = mundo(false, 700);
  m.w.SALogros.avisar([{ id: 'p1', titulo: 'Logro', texto: 't' }]);
  m.avanzar(100);
  ok(m.avisos()[0].style.bottom === '154px', '7. el sello se pone encima de los botones de abajo de la página (no los tapa): bottom ' + m.avisos()[0].style.bottom);
}
/* 5 · con la isla de Alma */
{
  const m = mundo(true);
  m.w.SALogros.avisar([{ id: 'z1', titulo: 'Aprendiste: punto de nieve', texto: 't' }]);
  m.avanzar(100);
  ok(m.avisos().length === 1 && /\bsello\b/.test(m.avisos()[0].className) && !m.isla.length, '5. con la isla, C sale igual abajo y la isla espera');
  m.avanzar(4500 + 420 + 1800 + 100);
  ok(m.isla.length === 1 && m.isla[0].x.quien === 'Desbloqueaste' && /punto de nieve/.test(m.isla[0].x.texto) && !m.avisos().length, '5. luego A va a la isla de Alma (AlmaIsla.avisar) y no sale la píldora');
}
/* Lo demás sigue: las otras maneras se pueden pedir y la de fábrica es C y luego A */
ok(/estilo: 'sello-insignia'/.test(SRC) && /sello-insignia\|insignia\|tarjeta\|sello/.test(SRC), 'la manera de fábrica es «sello-insignia» (C y luego A); insignia, tarjeta y sello siguen');

if (fallas) { console.error(fallas + ' fallas'); process.exit(1); }
console.log('OK aviso de logro: C y luego A');

/* Los botones de abajo del inicio no se enciman (Juan, 27-nov-2026: «el botón de silenciar queda encimado sobre otro círculo
   abajo a la izquierda: dos botones sobrepuestos»). Sin navegador, con la función pura de alma/inicio.html (mudoLugar):
   1. En el inicio de siempre («Chat» al centro) el Silencio sigue a la izquierda de «Chat», donde estaba.
   2. En la llamada («Chat» y «Terminar» pegados al borde izquierdo, la captura de Juan en un iPhone de 430 px) el Silencio
      no toca a «Chat» ni a «Terminar» ni a la píldora «en curso» ni a la roca.
   3. En un teléfono angosto (375 px), con la píldora cerca, tampoco toca nada y no se sale de la pantalla.
   4. mudoUbicar usa mudoLugar con los botones de abajo, la píldora y la roca (no la cuenta vieja «r.left - 70»).
   5. La Carpeta de archivos va en la fila de Ajustes (Juan, 6-dic-2026: «el botón de archivos está mal ubicado»): sin campana
      arriba (Pendientes abajo) toma la altura de Ajustes, no un 14 fijo que en el iPhone la subía a la zona de la hora.
   node .github/botones-abajo.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const INICIO = fs.readFileSync(path.join(R, 'alma/inicio.html'), 'utf8');
const m = INICIO.match(/\n  function mudoLugar\([\s\S]*?\n  \}\n/);
ok(!!m, 'mudoLugar está en alma/inicio.html');
const ctx = {}; vm.createContext(ctx); if (m) vm.runInContext(m[0], ctx);
const rect = (left, top, w, h) => ({ left, top, width: w, height: h, right: left + w, bottom: top + h });
const toca = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const mudo = p => rect(p[0], p[1], 40, 40);
function caso(nombre, W, chat, fila, obst) {
  const p = ctx.mudoLugar(chat, fila, W, obst), r = mudo(p);
  const choques = fila.concat(obst).filter(o => toca(r, o));
  ok(!choques.length && r.left >= 16 && r.right <= W - 16 && r.top >= 0, nombre + ': el Silencio en [' + p.map(Math.round) + '] no toca ningún botón y cabe en la pantalla');
  return p;
}
if (m) {
  /* 1 · el inicio de siempre: Chat e Iniciar llamada al centro (430 px) */
  const chat1 = rect(117, 700, 56, 56), ini1 = rect(195, 700, 56, 56);
  const p1 = caso('1 · inicio de siempre', 430, chat1, [chat1, ini1], []);
  ok(p1[0] === chat1.left - 70 && p1[1] === chat1.top + 18, '1 · sigue en su lugar de siempre, a la izquierda de «Chat»');
  /* 2 · en la llamada (la captura: Chat en 16, Terminar en 90; píldora «1 en curso» y roca a la derecha) */
  const chat2 = rect(16, 760, 56, 56), fin2 = rect(90, 760, 56, 56), pild2 = rect(233, 774, 74, 28), roca2 = rect(312, 742, 114, 114);
  const p2 = caso('2 · en la llamada (430 px)', 430, chat2, [chat2, fin2], [pild2, roca2]);
  ok(p2[0] > fin2.right, '2 · va a la derecha de «Terminar», en la misma fila');
  /* 3 · teléfono angosto (375 px): la píldora queda cerca de «Terminar» */
  const pild3 = rect(178, 774, 74, 28), roca3 = rect(257, 742, 114, 114);
  caso('3 · en la llamada (375 px, píldora cerca)', 375, chat2, [chat2, fin2], [pild3, roca3]);
  /* 3b · sin píldora en 375 px */
  caso('3b · en la llamada (375 px, sin píldora)', 375, chat2, [chat2, fin2], [roca3]);
}
/* 4 · mudoUbicar usa la función con los botones de abajo, la píldora y la roca */
const u = (INICIO.match(/function mudoUbicar\(\) \{[\s\S]*?\n  \}/) || [''])[0];
ok(/mudoLugar\(r, fila, innerWidth, obst\)/.test(u) && /\.san-ov-btns \.san-ob/.test(u) && /pob-n\.on/.test(u) && /san-rock/.test(u) && !/r\.left - 30 - 40/.test(u),
  '4 · mudoUbicar pone el Silencio con mudoLugar (botones de abajo, píldora «en curso» y roca)');
/* 5 · la Carpeta, en la fila de Ajustes (con la zona de la hora del iPhone: Ajustes en top 65) */
const lu = INICIO.match(/\n  function lugares\(\) \{[\s\S]*?\n  \}\n/);
ok(!!lu, '5 · lugares está en alma/inicio.html');
if (lu) {
  const prueba = (W, izq) => {
    const el = { chat: rect(126, 487, 56, 56), start: rect(212, 487, 56, 56), aj: rect(W - 56, 65, 40, 40) };
    const c = { W, H: 852, izq, el };
    const doc = {
      querySelector: s => s.includes('chat') ? { k: 'chat' } : s.includes('start') ? { k: 'start' } : null,
      querySelectorAll: () => ({ forEach: f => izq.forEach(r => f({ k: r })) })
    };
    const cx = { document: doc, innerWidth: W, innerHeight: 852, Math, $: id => id === 'b-ajustes' ? { k: 'aj' } : null,
      AlmaCaja: e => !e ? null : typeof e.k === 'object' ? e.k : e.k === 'chat' ? el.chat : e.k === 'start' ? el.start : e.k === 'aj' ? el.aj : null };
    vm.createContext(cx); vm.runInContext(lu[0] + '\nthis.L = lugares();', cx); return [cx.L, el];
  };
  const [L1, e1] = prueba(393, []);
  ok(L1 && L1.p['b-arch'][1] === e1.aj.top && L1.p['b-nav'][1] === e1.aj.top, '5 · sin campana: la Carpeta y el Navegador a la altura de Ajustes (' + (L1 && L1.p['b-arch']) + ')');
  ok(L1 && L1.p['b-arch'][0] === 393 - e1.aj.right, '5 · sin campana: la Carpeta en espejo de Ajustes, en el borde izquierdo');
  const [L2] = prueba(393, [rect(16, 65, 40, 40)]);
  ok(L2 && L2.p['b-arch'][0] === 70 && L2.p['b-arch'][1] === 65, '5 · con campana: la Carpeta a su derecha, en la misma fila');
}
if (fallo) process.exit(1);
console.log('Todo bien.');

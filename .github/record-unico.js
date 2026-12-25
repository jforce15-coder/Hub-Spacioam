/* EL BOTÓN RECORD ÚNICO. Decisión 159 (docs/decisiones/159-boton-record-unico.md). Juan eligió el banco A · Consola (la tecla
   física con LED del área de música) y lo quiso redondo: chico, mediano y grande son círculos y la píldora es una píldora
   completa con ícono + «Record»; mientras graba se mueve con la voz (la gelatina de la roca). Una sola pieza en todas las
   pantallas: js/sa-record.js. Esta revisión cuida:
   1. La fuente: los números de la pieza salen de ds/tokens/piezas.json › record (bloque PIEZAS de js/sa-record.js).
   2. La forma: en la pieza, todo borde es redondo (50%) o de píldora (999px); nunca un cuadrado de esquinas redondeadas.
   3. La pieza corre (con un DOM de mentira): cada tamaño da su botón, la píldora dice «Record», grabando prende el LED rojo y
      el estado pendiente (ámbar) existe; se mueve con SANav.gelatina (nunca otra fórmula) y el LED no parpadea.
   4. Las pantallas que ya la usan: las pruebas (sa-prueba), el dictado (sa-compositor) y Contestar con voz (sa-destino);
      cada página que carga sa-prueba carga antes sa-record.js. En los chats manda el trío (Decisión 162).
   5. Nadie dibuja otro micrófono: el dibujo del ícono solo puede estar en js/sa-record.js. Lista cerrada con su tope por
      archivo: los que NO son Record (silenciar la llamada, la marca de oyendo) y los que todavía muestran su dibujo viejo
      hasta que cargue la pieza o esperan pasar a ella (siguiente micro). La lista solo puede bajar. Con dobles: una copia
      de mentira tiene que fallar y la pieza tiene que pasar.
   6. El nivel de la voz que mueve el botón se cuenta en un solo lugar (SARecord.nivel).
   Uso: node .github/record-unico.js */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m, que) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + (que ? ' → ' + que : '')); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const GEN = require(path.join(R, 'tools/piezas-generar.js'));
const T = GEN.tokens(), REC = T.record || {};
const PIEZA = 'js/sa-record.js', src = leer(PIEZA);

/* 1 · la fuente */
let gen = false; try { gen = GEN.conBloque(src, T, PIEZA) === src; } catch (e) { gen = false; }
ok(gen && GEN.ARCHIVOS.includes(PIEZA), '1 · los números del Botón Record salen de ds/tokens/piezas.json › record', 'cámbialos en piezas.json y corre «node tools/piezas-generar.js»');
ok(REC.chico < REC.mediano && REC.mediano < REC.grande && REC.toque === 44 && REC.pildora_alto >= 44 && REC.mediano >= 44 && /sar-chico::before\{content:\\"\\";position:absolute;inset:" \+ \(-\(Math\.max\(0, R\.toque - R\.chico\) \/ 2\)\)/.test(src),
  '1 · tamaños: chico ' + REC.chico + ' (con su área invisible hasta 44) < mediano ' + REC.mediano + ' < grande ' + REC.grande + ', píldora de ' + REC.pildora_alto + ' y 44 de toque');

/* 2 · la forma */
function radiosMalos(css) { return (css.match(/border-radius:\s*[^;"}]+/g) || []).map((x) => x.replace(/border-radius:\s*/, '').trim()).filter((v) => !/^(50%|999px)$/.test(v)); }
const css = src.slice(src.indexOf('function css()'), src.indexOf('function clase('));
const malos = radiosMalos(css);
ok(css.length > 100 && !malos.length, '2 · la pieza es redonda: círculos (50%) y píldora completa (999px)' + (malos.length ? ' (no: ' + malos.join(', ') + ')' : ''), 'Juan la quiso redonda: nunca un cuadrado de esquinas redondeadas');
ok(radiosMalos('button.sar{border-radius:12px}').length === 1 && !radiosMalos('a{border-radius:50%}b{border-radius:999px}').length, '2 · dobles: una píldora cuadrada de mentira falla y la redonda pasa');
ok(!/animation\s*:/.test(css), '2 · el LED no parpadea (nada de animation en la pieza)');

/* 3 · la pieza corre */
function falsoDoc() {
  const hechos = {};
  const nodo = (tag) => {
    const clases = new Set();
    const n = { tagName: tag, attrs: {}, innerHTML: '', textContent: '', style: {}, hijos: [],
      get className() { return [...clases].join(' '); }, set className(v) { clases.clear(); String(v).split(/\s+/).filter(Boolean).forEach((c) => clases.add(c)); },
      classList: { add: (c) => clases.add(c), remove: (c) => clases.delete(c), contains: (c) => clases.has(c), toggle: (c, on) => { if (on === undefined ? !clases.has(c) : on) clases.add(c); else clases.delete(c); } },
      setAttribute(k, v) { n.attrs[k] = String(v); }, getAttribute(k) { return k in n.attrs ? n.attrs[k] : null; },
      appendChild(h) { n.hijos.push(h); if (h.id) hechos[h.id] = h; return h; } };
    return n;
  };
  return { createElement: nodo, getElementById: (id) => hechos[id] || null, head: nodo('head'), documentElement: nodo('html') };
}
const doc = falsoDoc(); let pasos = 0;
const w = { document: doc, SANav: { gelatina: () => ({ paso: (t, nivel) => { pasos++; return { sx: 1 + nivel * 0.2, sy: 1 + nivel * 0.18 }; } }) } };
let corre = true; try { new Function('window', src)(w); } catch (e) { corre = false; console.log(e.message); }
const S = w.SARecord || {}, P = w.SAPiezas || {};
ok(corre && P.record === S.record && doc.getElementById('sar-css'), '3 · SAPiezas.record es la pieza y su estilo se pone una sola vez');
const tams = ['chico', 'mediano', 'grande', 'pildora'].map((t) => [t, P.record ? P.record({ tam: t }) : null]);
ok(tams.every(([t, b]) => b && b.classList.contains('sar') && b.classList.contains('sar-' + t) && b.type === 'button'), '3 · cada tamaño da su botón (sar-chico · sar-mediano · sar-grande · sar-pildora)');
const pil = tams[3][1];
ok(pil && /class="sar-t">Record</.test(pil.innerHTML) && /sar-mi-m/.test(pil.innerHTML) && /sar-mi-p/.test(pil.innerHTML), '3 · la píldora lleva el ícono y «Record»; el ícono pasa al cuadrado de detener');
const b = tams[1][1];
if (b && S.estado) { S.estado(b, 'graba'); }
const graba = b && b.classList.contains('on') && b.getAttribute('aria-pressed') === 'true' && b.getAttribute('data-sar') === 'graba';
if (b && S.estado) S.estado(b, 'pendiente');
const pend = b && !b.classList.contains('on') && b.getAttribute('data-sar') === 'pendiente';
ok(graba && pend && /led_graba/.test(css) && /led_pendiente/.test(css), '3 · grabando prende el LED rojo; guardada sin llegar, el ámbar');
const v = S.vivo ? S.vivo(b) : null; if (v) { v.paso(16, 0.8); }
ok(v && pasos === 1 && /^1\.16/.test(String(b.style.scale)) && /w\.SANav\.gelatina\(\)/.test(src) && !/jPaso|stiffness|rigidez/.test(src), '3 · se mueve con la voz con la gelatina de la roca (SANav.gelatina), sin copiar su fórmula');

/* 4 · las pantallas que ya la usan */
const usa = [
  ['js/sa-prueba.js', /w\.SARecord\.clase\(tam\)/, 'las pruebas (barra píldora y pantalla completa)'],
  ['js/sa-compositor.js', /w\.SARecord && o\.boton/, 'el dictado (SAComp.dictar con boton)'],
  ['js/sa-destino.js', /SAPiezas\.record\(\{ tam: "pildora", etiqueta: "Record"/, 'Contestar con voz (píldora «Record»)'],
];
usa.forEach(([f, re, que]) => ok(re.test(leer(f)), '4 · ' + que + ' usa la pieza (' + f + ')', 'usa SAPiezas.record / SARecord.vestir; no dibujes otro'));
const paginas = Object.keys(todasLasPaginas()).filter((pg) => /sa-prueba\.js\?v=/.test(leer(pg)));
function todasLasPaginas() { const o = {}; ['', 'alma'].forEach((dir) => fs.readdirSync(path.join(R, dir)).filter((f) => f.endsWith('.html')).forEach((f) => { o[(dir ? dir + '/' : '') + f] = 1; })); return o; }
ok(paginas.length >= 2, '4 · hay ' + paginas.length + ' páginas con las pruebas');
paginas.forEach((pg) => {
  const h = leer(pg), r = h.indexOf('sa-record.js?v='), p = h.indexOf('sa-prueba.js?v=');
  ok(r > 0 && r < p, '4 · ' + pg + ' carga sa-record.js antes de quien lo usa');
});

/* 5 · nadie dibuja otro micrófono (el rect del micrófono, 6 × 11, con sus atributos en cualquier orden) */
const ICONO = /<rect\b[^>]*?(?:\bwidth="6"[^>]*?\bheight="11"|\bheight="11"[^>]*?\bwidth="6")[^>]*>/g;
const TOPE = {
  'js/sa-record.js': 1,
  /* no son Record: silenciar la llamada y la marca de oyendo */
  'alma/inicio.html': 2, 'js/alma-chatvoz.js': 1,
  /* su dibujo viejo hasta que carga la pieza (sa-record.js lo viste) */
  'js/sa-prueba.js': 1,
  /* los chats: la Nota de voz del trío (Decisión 162), hasta su propio banco */
  'js/sa-compositor.js': 1, 'js/sa-nav.js': 4,
  /* esperan pasar a la pieza (siguiente micro de la Decisión 159) */
  'index.html': 1, 'js/alma-notas.js': 1, 'js/sa-perfil-oficio.js': 1, 'alma/creador.html': 1, 'alma/director.html': 1, 'alma/mapas.html': 2, 'sala/index.html': 2,
};
/* el tope es exacto: si un archivo dibuja de más, falla; si ya dibuja menos, hay que bajar su tope (la lista solo baja) */
function copias(archivos, tope) {
  const mal = [];
  Object.keys(archivos).forEach((f) => {
    const n = (archivos[f].match(ICONO) || []).length, t = tope[f] || 0;
    if (n > t) mal.push(f + ' dibuja ' + n + (t ? ' (su tope es ' + t + ')' : ''));
    else if (n < t) mal.push(f + ': baja su tope de ' + t + ' a ' + n + ' en .github/record-unico.js');
  });
  Object.keys(tope).forEach((f) => { if (!(f in archivos) && tope[f]) mal.push(f + ' ya no existe: quítalo de la lista'); });
  return mal;
}
const todos = {};
(function andar(dir) {
  fs.readdirSync(path.join(R, dir), { withFileTypes: true }).forEach((e) => {
    const rel = dir ? dir + '/' + e.name : e.name;
    if (e.isDirectory()) { if (!/^(\.git|node_modules|\.github|docs|specs|kits|tools|apps-script|\.claude|\.agents)$/.test(e.name)) andar(rel); }
    else if (/\.(js|html)$/.test(e.name)) todos[rel] = fs.readFileSync(path.join(R, rel), 'utf8');
  });
})('');
const mal = copias(todos, TOPE);
ok(!mal.length, '5 · nadie dibuja otro micrófono: solo la pieza y la lista cerrada' + (mal.length ? ' (' + mal.join(' · ') + ')' : ''), 'usa SAPiezas.record({ tam }) o SARecord.vestir(boton, tam) de js/sa-record.js');
const t1 = { 'js/sa-record.js': 1 };
ok(copias({ 'js/sa-record.js': src, 'js/nuevo.js': '<svg><rect x="9" y="3" width="6" height="11" rx="3"/></svg>' }, t1).length === 1 &&
   copias({ 'js/sa-record.js': src, 'js/nuevo.js': '<rect rx="3.5" height="11" y="3" x="9" width="6"/>' }, t1).length === 1 &&
   !copias({ 'js/sa-record.js': src }, t1).length &&
   copias({ 'js/sa-record.js': src, 'js/alma-notas.js': '<rect x="9" y="3" width="6" height="11" rx="3"/>'.repeat(2) }, { 'js/sa-record.js': 1, 'js/alma-notas.js': 1 }).length === 1 &&
   copias({ 'js/sa-record.js': src, 'js/alma-notas.js': '' }, { 'js/sa-record.js': 1, 'js/alma-notas.js': 1 }).length === 1,
  '5 · dobles: una copia de mentira falla (también con los atributos en otro orden), la pieza pasa, la lista no puede crecer y un tope de más obliga a bajarlo');

/* 6 · una sola cuenta del nivel de la voz para mover el botón */
const cuenta = Object.keys(todos).filter((f) => /\*\s*6\s*\/\s*2\.6/.test(todos[f]) && f !== PIEZA && f !== 'sala/index.html');
ok(!cuenta.length && /function nivel\(an, buf\)/.test(src), '6 · el nivel de la voz (RMS × 6 / 2,6) se cuenta solo en la pieza (SARecord.nivel)' + (cuenta.length ? ' (también en: ' + cuenta.join(', ') + ')' : ''), 'usa SARecord.nivel(an, buf); la Sala (sala/index.html) es la llamada, no un Record');

if (fallo) process.exit(1);
console.log('Botón Record único: OK.');

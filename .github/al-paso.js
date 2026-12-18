/* Al paso de Alma: todo reacciona cuando la roca pasa (Juan, 18-dic-2026: «que todo nuestro ecosistema sepa reaccionar a
   Alma y que donde vaya pasando Alma, su entorno vaya reaccionando»; la isla líquida y las barras squishy).
   Decisión 132 (docs/decisiones/132-alma-y-su-entorno.md). Revisa:
     1. En el inicio, cada cuerpo de la física (data-fisica) dice su material: los botones con data-material (rígido: se
        apartan con un leve empuje) y las barras con data-al-paso (blando o sigue); ningún data-al-paso desconocido.
     2. Las piezas que nacen en JS lo dicen también: la isla (.i4-f, agua) y su tarjeta (.i4-tar, blando), el aviso bajito
        de la página (.pob-arch, agua), el aviso de decisión (.sa-destino-banner, blando); los avisos con data-sa-aviso
        toman el de defecto de TOCA (blando).
     3. Nadie deforma por su cuenta: la orilla solo la recorta js/alma-fisica.js (tocaPinta); las páginas y piezas que
        marcan data-al-paso no escriben clip-path en JS.
     4. La simulación (AlmaFisica.simularToca, la misma cuenta de la página): blando se hunde leve y solo donde toca y
        vuelve con un rebote suave; agua ondula (la onda viaja y tiembla) y se queda quieta; en lo delgado (la isla) se
        hunde poco; con «reducir movimiento» la física no corre.
   node .github/al-paso.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const QUE = ' Decisión 132: cada pieza dice su material al paso de Alma (data-al-paso="blando|agua|sigue", o data-material en un botón) y la deformación la hace solo js/alma-fisica.js (MATERIAL.blando / MATERIAL.agua, tocaPaso); no la escribas aparte.';
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const INI = leer('alma/inicio.html'), FIS = leer('js/alma-fisica.js');

const w = {}; try { new Function('window', 'document', FIS)(w, {}); } catch (e) { console.log('::error::js/alma-fisica.js no carga sin navegador: ' + e.message); process.exit(1); }
const A = w.AlmaFisica, E = A.estado(), T = E.tocaTabla || {}, MAT = T.materiales || [];
const hay = ['rigido', 'blando', 'agua', 'sigue'].every((m) => MAT.includes(m));
ok(hay, '0 · TOCA dice los materiales al paso de Alma (rigido, blando, agua, sigue).' + (hay ? '' : QUE));

/* 1 · el inicio */
const tags = INI.match(/<[a-z]+\s[^>]*data-fisica=[^>]*>/g) || [];
const sin = [], raros = [];
tags.forEach((t) => {
  const id = (t.match(/\sid="([^"]+)"/) || [, t.slice(0, 40)])[1], ap = (t.match(/\sdata-al-paso="([^"]*)"/) || [])[1], mat = (t.match(/\sdata-material="([^"]*)"/) || [])[1];
  const menu = /\sdata-fisica="menu"/.test(t);
  if (ap != null && !MAT.includes(ap)) raros.push(id + ' (' + ap + ')');
  if (menu ? !ap : !(mat || ap)) sin.push(id);
});
ok(!sin.length, '1 · cada cuerpo del inicio dice su material (los menús con data-al-paso; los botones con data-material)' + (sin.length ? ': falta en #' + sin.join(', #') + '.' + QUE : ''));
ok(!raros.length, '1 · ningún data-al-paso desconocido' + (raros.length ? ': ' + raros.join(', ') + ' (usa ' + MAT.join(', ') + ').' : ''));

/* 2 · lo que nace en JS */
const ISLA = leer('js/alma-isla.js'), DES = leer('js/sa-destino.js');
/* el aviso bajito, por comportamiento: se arma avisoPagina con un document de mentira y se mira lo que le queda puesto */
function avisoBajito() {
  const f = (INI.match(/function avisoPagina\([\s\S]*?\n  \}\n/) || [''])[0]; if (!f) return null;
  const hechos = [];
  const nodo = () => { const a = {}; const n = { attrs: a, style: {}, classList: { add() {}, remove() {} }, setAttribute(k, v) { a[k] = String(v); }, getAttribute(k) { return a[k]; }, addEventListener() {}, appendChild() {}, remove() {}, querySelector: () => nodo(), getBoundingClientRect: () => ({ height: 0, bottom: 0 }), offsetWidth: 1, set innerHTML(x) {}, textContent: '' }; return n; };
  const doc = { createElement: () => { const n = nodo(); hechos.push(n); return n; }, body: { appendChild() {} } };
  try {
    new Function('document', 'window', '$', 'rm', 'setTimeout', 'innerHeight', f + '; avisoPagina({ quien: "Alguien", texto: "Algo", fila: [{ tinte: "#fff" }] }, "Archivado", function () {}, 0);')(
      doc, { AlmaIslaReglas: { ARCHIVAR: { aviso_ms: 1 } } }, () => nodo(), (x) => x, (fn, ms) => { if (ms !== 1) fn(); }, 800);
  } catch (e) { return { error: e.message }; }
  return hechos.find((n) => n.className === 'pob-arch') || hechos[0] || null;
}
const ab = avisoBajito();
ok(ab && !ab.error && ab.attrs['data-al-paso'] === 'agua', '2 · el aviso bajito de la página (.pob-arch) dice agua (armado de verdad con avisoPagina)' + (ab && ab.error ? ': ' + ab.error : '') + '.' + (ab && ab.attrs && ab.attrs['data-al-paso'] === 'agua' ? '' : QUE));
ok(ab && ab.attrs && /Archivado/.test(ab.attrs['aria-label'] || ''), '2 · y conserva su aria-label (lo que lee el lector de pantalla): ningún comentario se lo traga.');
const piezas = [
  ['la isla (.i4-f) es agua', /<div class="i4-f"[^>]*\sdata-al-paso="agua"/.test(ISLA)],
  ['la tarjeta de la isla (.i4-tar) es blanda', /<div class="i4-tar[^"]*"[^>]*\sdata-al-paso="blando"/.test(ISLA)],
  ['el aviso de decisión (.sa-destino-banner) es blando', /className = "sa-destino-banner";\s*b\.setAttribute\("data-al-paso", "blando"\)/.test(DES)],
  ['los avisos con data-sa-aviso, y los header, nav y role=banner fijos, toman blando de defecto (TOCA.defecto)',
    ['[data-sa-aviso]', 'header', 'nav', '[role=banner]'].every((q) => (T.defecto || []).some((p) => p[0] === q && p[1] === 'blando'))]
];
piezas.forEach(([m, c]) => ok(c, '2 · ' + m + '.' + (c ? '' : QUE)));
/* lo fijo que se ve arriba o abajo y no dice su material: aviso (no falla), para que la próxima pieza lo diga */
const fijos = new Set(); (INI.match(/<style[\s\S]*?<\/style>/g) || []).join('\n').replace(/([^{}]+)\{([^{}]*)\}/g, (_, sel, cuerpo) => {
  if (/position:\s*fixed/.test(cuerpo)) sel.split(',').forEach((x) => { const m = x.trim().match(/^[#.]([\w-]+)$/); if (m) fijos.add(m[1]); }); return '';
});
const sinMat = (INI.match(/<(header|nav|div|section|aside)\s[^>]*>/g) || []).filter((t) => {
  const id = (t.match(/\sid="([^"]+)"/) || [])[1], cl = ((t.match(/\sclass="([^"]+)"/) || [])[1] || '').split(/\s+/);
  const nombre = [id, ...cl].filter(Boolean); if (!nombre.some((n) => fijos.has(n))) return false;
  const tipo = /^<(header|nav)\b/.test(t) || /\srole="banner"/.test(t) || nombre.some((n) => /barra|menu|aviso|isla|cabecera|header/i.test(n));
  return tipo && !/\sdata-(al-paso|material)=/.test(t) && !/\shidden\b/.test(t);
}).map((t) => (t.match(/\sid="([^"]+)"/) || t.match(/\sclass="([^"]+)"/) || [, t.slice(0, 30)])[1]);
if (sinMat.length) console.log('::warning::al paso de Alma · piezas fijas del inicio sin material (data-al-paso), revísalas: ' + sinMat.join(', ') + '. Si no es una superficie que Alma toca, déjalo así.');

/* 3 · nadie deforma por su cuenta (y con «reducir movimiento», nada) */
const mal = [['js/alma-isla.js', ISLA], ['js/sa-destino.js', DES], ['alma/inicio.html', INI]]
  .filter(([, s]) => /\.style\.(webkitC|c)lipPath\s*=|setProperty\(\s*["'](-webkit-)?clip-path["']/.test(s)).map(([f]) => f);
ok(!mal.length, '3 · nadie más recorta la orilla (clip-path en JS solo en js/alma-fisica.js)' + (mal.length ? ': ' + mal.join(', ') + '.' + QUE : ''));
{
  let raf = 0; const wr = { matchMedia: () => ({ matches: true }), requestAnimationFrame: () => { raf++; }, addEventListener() {} };
  const dr = { addEventListener() {}, querySelectorAll: () => [] };
  let corre = null; try { new Function('window', 'document', FIS)(wr, dr); corre = wr.AlmaFisica.iniciar({}); } catch (e) { corre = 'error: ' + e.message; }
  ok(corre === false && !raf && wr.AlmaFisica.pasoPrueba('arriba') === false, '3 · con «reducir movimiento» la física no arranca (iniciar da false, ningún cuadro, sin paso de prueba): nada se hunde' + (corre === false ? '' : ' (dio ' + corre + ')'));
}
{
  /* la pinta, por comportamiento: una pieza tocada recibe UN clip-path evenodd (su sombra entera), solo si cambió */
  const W = {}, el = { style: {}, isConnected: true, getClientRects: () => [1], closest: () => null, getAttribute: (k) => (k === 'data-al-paso' ? 'blando' : null), hasAttribute: (k) => k === 'data-al-paso',
    getBoundingClientRect: () => ({ left: 15, top: 14, right: 375, bottom: 66, width: 360, height: 52 }), offsetWidth: 360, offsetHeight: 52, contains: () => false, appendChild() {} };
  let escribe = 0; const st = el.style; Object.defineProperty(st, 'clipPath', { set(v) { escribe++; this._c = v; }, get() { return this._c || ''; } });
  const fr = []; const wv = { matchMedia: () => ({ matches: false }), requestAnimationFrame: (f) => fr.push(f), addEventListener() {}, innerHeight: 844, innerWidth: 390,
    getComputedStyle: () => ({ borderTopLeftRadius: '26px', position: 'fixed', getPropertyValue: () => '', boxShadow: '0 14px 30px -16px rgba(0,0,0,.5)' }) };
  const dv = { addEventListener() {}, querySelectorAll: (q) => (q === '[data-al-paso]' ? [el] : []), createElementNS: () => ({ setAttribute() {}, style: {}, set innerHTML(x) {}, firstChild: { setAttribute() {} } }) };
  let roca = null; let pinta = '';
  try {
    new Function('window', 'document', FIS)(wv, dv);
    global.performance = global.performance || { now: () => Date.now() };
    wv.AlmaFisica.iniciar({ obstaculo: () => roca });
    let t = performance.now(); const cuadro = () => { t += 1000 / 60; const f = fr.shift(); if (f) f(t); };
    for (let i = 0; i < 70; i++) { roca = { x: 195, y: 66 + 42 + 8, r: 42, fuera: true }; cuadro(); }
    pinta = st.clipPath; const antes = escribe; roca = null; for (let i = 0; i < 150; i++) cuadro();
    ok(/^polygon\(evenodd,/.test(pinta), '3 · la física pinta el hundimiento con un hueco evenodd (la sombra queda entera)' + (pinta ? '' : ': no pintó nada') + '.' + QUE);
    ok(!/-?\d+\.\d*[1-46-9]px/.test(pinta), '3 · los puntos van redondeados a medio px (menos texto nuevo en cada cuadro)');
    ok(st.clipPath === '' && escribe - antes < 150, `3 · al irse la roca vuelve sin recorte, y solo escribe cuando cambia (${escribe} escrituras en 220 cuadros)`);
  } catch (e) { ok(false, '3 · la física corre con un document de mentira: ' + e.message); }
}

/* 4 · la simulación */
const centro = 12, lejos = 22;
const barra = { l: 15, t: 14, r: 375, b: 66 }, isla = { l: 132, t: 11, r: 258, b: 48 };
const pasa = (y, x0, x1, hasta) => (t) => (t > hasta ? null : { x: x0 + (x1 - x0) * Math.min(1, t / hasta), y, r: 42 });
const sim = (m, rect, roca, s) => A.simularToca(m, rect, roca, { s });
{
  const M = E.material.blando, fr = sim('blando', barra, (t) => (t > 1 ? null : { x: 195, y: 66 + 42 + 10, r: 42 }), 2.6);
  const mx = Math.max(...fr.map((f) => f.n[centro])), lej = Math.max(...fr.map((f) => Math.abs(f.n[2]))), neg = -Math.min(...fr.map((f) => Math.min(...f.n)));
  const quieta = fr.find((f) => f.t > 1 && f.quieta);
  ok(mx > M.hunde_px * .6 && mx <= M.hunde_px * 1.2, `4 · blando: se hunde leve donde lo toca (${mx.toFixed(1)} px; su hunde_px es ${M.hunde_px})`);
  ok(lej < mx * .1, `4 · blando: solo donde toca (lejos: ${lej.toFixed(2)} px)`);
  ok(neg < mx * .25, `4 · blando: vuelve con un rebote suave (se pasa ${neg.toFixed(2)} px)`);
  ok(quieta && quieta.t < 2.2, `4 · blando: queda quieto ${quieta ? (quieta.t - 1).toFixed(2) + ' s' : 'nunca'} después de que la roca se va (máximo 1,2 s)`);
  const z = M.c / (2 * Math.sqrt(M.k)); ok(z >= .7, `4 · blando: vuelve sin temblar (c / 2√k = ${z.toFixed(2)}, al menos 0,7: la regla de calma, ds/movimiento.md)`);
}
{
  const fr = sim('agua', barra, pasa(66 + 42 + 4, 120, 200, 1), 4);
  const mx = Math.max(...fr.map((f) => Math.max(...f.n))), lej = Math.max(...fr.map((f) => Math.abs(f.n[lejos])));
  let cambia = 0; for (let i = 1; i < fr.length; i++) if (Math.sign(fr[i].n[8]) !== Math.sign(fr[i - 1].n[8]) && fr[i].t > 1) cambia++;
  const quieta = fr.find((f) => f.t > 1 && f.quieta);
  ok(lej > mx * .06, `4 · agua: la onda viaja por la orilla (lejos llega a ${lej.toFixed(2)} px de ${mx.toFixed(2)})`);
  ok(cambia >= 1, `4 · agua: rebota como una gota al soltarla (${cambia} vaivenes)`);
  ok(quieta && quieta.t < 1.9, `4 · agua: y se queda quieta en menos de 0,9 s (${quieta ? (quieta.t - 1).toFixed(2) + ' s' : 'nunca'})`);
  const Ma = E.material.agua, z = Ma.c / (2 * Math.sqrt(Ma.k)); ok(z >= .35 && z <= .4, `4 · agua: una onda y un rebote corto (c / 2√k = ${z.toFixed(2)}, entre 0,35 y 0,4: ds/movimiento.md)`);
}
{
  const fr = sim('agua', isla, (t) => (t > 1 ? null : { x: 195, y: 48 + 42 + 4, r: 42 }), 3), mx = Math.max(...fr.map((f) => Math.max(...f.n))), tope = (isla.b - isla.t) * T.grueso_max;
  ok(mx <= tope * 1.25, `4 · la isla (delgada) se hunde poco: ${mx.toFixed(1)} px (tope ${tope.toFixed(1)}, grueso_max)`);
}
process.exit(fallo);

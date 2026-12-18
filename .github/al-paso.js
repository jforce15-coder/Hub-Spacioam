/* Al paso de Alma: todo reacciona cuando la roca pasa (Juan, 18-dic-2026: «que todo nuestro ecosistema sepa reaccionar a
   Alma y que donde vaya pasando Alma, su entorno vaya reaccionando»; la isla líquida y las barras squishy).
   Decisión 130 (docs/decisiones/130-alma-y-su-entorno.md). Revisa:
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
const QUE = ' Decisión 130: cada pieza dice su material al paso de Alma (data-al-paso="blando|agua|sigue", o data-material en un botón) y la deformación la hace solo js/alma-fisica.js (MATERIAL.blando / MATERIAL.agua, tocaPaso); no la escribas aparte.';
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
const piezas = [
  ['la isla (.i4-f) es agua', /class="i4-f"[^>]*data-al-paso="agua"/.test(ISLA)],
  ['la tarjeta de la isla (.i4-tar) es blanda', /class="i4-tar[^"]*"[^>]*data-al-paso="blando"/.test(ISLA)],
  ['el aviso bajito de la página (.pob-arch) es agua', /className = "pob-arch";[^\n]*setAttribute\("data-al-paso", "agua"\)/.test(INI)],
  ['el aviso de decisión (.sa-destino-banner) es blando', /className = "sa-destino-banner";[^\n]*setAttribute\("data-al-paso", "blando"\)/.test(DES)],
  ['los avisos con data-sa-aviso toman blando de defecto (TOCA.defecto)', (T.defecto || []).some((p) => p[0] === '[data-sa-aviso]' && p[1] === 'blando')]
];
piezas.forEach(([m, c]) => ok(c, '2 · ' + m + '.' + (c ? '' : QUE)));

/* 3 · nadie deforma por su cuenta */
const mal = [['js/alma-isla.js', ISLA], ['js/sa-destino.js', DES], ['alma/inicio.html', INI]]
  .filter(([, s]) => /\.style\.(webkitC|c)lipPath\s*=|setProperty\(\s*["'](-webkit-)?clip-path["']/.test(s)).map(([f]) => f);
ok(!mal.length, '3 · nadie más recorta la orilla (clip-path en JS solo en js/alma-fisica.js)' + (mal.length ? ': ' + mal.join(', ') + '.' + QUE : ''));
const unBucle = /function tocaPinta\(t\)[\s\S]*?polygon\(evenodd/.test(FIS) && /tocaCuadro\(o, dt\)/.test(FIS) && /F\.toca\.forEach\(tocaPinta\)/.test(FIS);
ok(unBucle, '3 · la física lee, mueve y pinta la orilla en su único bucle (tocaCuadro, tocaPinta con un hueco evenodd: la sombra queda entera).' + (unBucle ? '' : QUE));
ok(/if \(RM \|\| F\.corre\) return !RM;/.test(FIS), '3 · con «reducir movimiento» la física no corre (nada se hunde).');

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
}
{
  const fr = sim('agua', barra, pasa(66 + 42 + 4, 120, 200, 1), 4);
  const mx = Math.max(...fr.map((f) => Math.max(...f.n))), lej = Math.max(...fr.map((f) => Math.abs(f.n[lejos])));
  let cambia = 0; for (let i = 1; i < fr.length; i++) if (Math.sign(fr[i].n[8]) !== Math.sign(fr[i - 1].n[8]) && fr[i].t > 1) cambia++;
  const quieta = fr.find((f) => f.t > 1 && f.quieta);
  ok(lej > mx * .06, `4 · agua: la onda viaja por la orilla (lejos llega a ${lej.toFixed(2)} px de ${mx.toFixed(2)})`);
  ok(cambia >= 2, `4 · agua: tiembla como una gota al soltarla (${cambia} vaivenes)`);
  ok(quieta && quieta.t < 4, `4 · agua: y se queda quieta (${quieta ? (quieta.t - 1).toFixed(2) + ' s' : 'nunca'})`);
}
{
  const fr = sim('agua', isla, (t) => (t > 1 ? null : { x: 195, y: 48 + 42 + 4, r: 42 }), 3), mx = Math.max(...fr.map((f) => Math.max(...f.n))), tope = (isla.b - isla.t) * T.grueso_max;
  ok(mx <= tope * 1.25, `4 · la isla (delgada) se hunde poco: ${mx.toFixed(1)} px (tope ${tope.toFixed(1)}, grueso_max)`);
}
process.exit(fallo);

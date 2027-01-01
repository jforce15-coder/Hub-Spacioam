/* Formas de hacer una receta (Juan, 31-dic-2026: eligió «B · Tarjetas de formas»; Decisión 265 (docs/decisiones/265-formas-de-hacer-una-receta.md)). Sin navegador, con dobles:
   1. Seguridad: SEGURO es la única tabla del centro (molida 71, ave 74, huevo 71); ningún paso la escribe suelta; toda forma nueva
      lleva su fuente (https); la que lleva carne molida pasa por el termómetro; la que no llega a la temperatura lo avisa; ninguna
      forma de hamburguesa al horno (sin fuente para tortas sueltas) y el sous vide se lee del Recetario, sin copiarlo.
   2. Cambiar de forma cambia pasos, utensilios y tiempo; cada paso apunta a uno que existe; a media receta no repite lo hecho.
   3. Se recuerda en el aparato (y una copia rota o sin permiso no tumba nada); con la lista de herramientas, la primera que cuadre.
   4. Si falta un utensilio, con qué se reemplaza; si nada lo reemplaza, otra forma.
   5. En los dos motores: el Recetario (paso directo con una forma de menos escenas, el Joule vuelve al sous vide, la Jam) y Mi cocina.
   6. Sin red: nada viaja al Hub. Sin marcas de aparatos ni letra escrita a mano.
   node .github/cocina-formas.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(R, f), 'utf8');
const F = leer('js/alma-cocina-formas.js'), REC = leer('js/alma-recetario.js'), LIS = leer('js/alma-cocina-recetas.js'), MIA = leer('js/alma-cocina-mia.js'), JAM = leer('js/alma-cocina-jam.js'), PAG = leer('alma/cocina.html');
const sinCom = t => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/([^:])\/\/ .*$/gm, '$1');
function mundo(guardado, roto) {
  const g = Object.assign({}, guardado), w = { document: {}, localStorage: { getItem: k => { if (roto) throw new Error('no'); return k in g ? g[k] : null; }, setItem: (k, v) => { if (roto) throw new Error('no'); g[k] = String(v); } } };
  w.window = w; vm.createContext(w); [LIS, F, REC].forEach(t => vm.runInContext(t, w)); w.g = g; return w;
}
const w = mundo(), C = w.CocinaFormas, IDS = Object.keys(C.FORMAS), HAMB = 'hamburguesa-sous-vide';
const base = id => id === HAMB ? w.Recetario.RECETA.pasos : w.CocinaRecetas.de(id).pasos;

/* ── 1 · la seguridad de la comida ── */
ok(C.SEGURO.molida === 71 && C.SEGURO.ave === 74 && C.SEGURO.huevo === 71 && C.SEGURO.huevo_carne === 74, '1 · el centro: carne molida 71 °C, ave 74 °C, huevo 71 °C');
ok(!/7[14] ?°C/.test(sinCom(F)), '1 · ninguna temperatura del centro escrita suelta: sale de SEGURO (g(…))');
IDS.forEach(id => C.de(id).forEach((f, i) => {
  const L = id + ' · ' + f.n + ': ';
  ok(i === 0 ? f.original === true : !f.original && f.fuente && f.fuente.n && /^https:\/\//.test(f.fuente.u), '1 · ' + L + (i ? 'forma nueva con su fuente' : 'la original va primero'));
  if (f.aviso) ok(/no llega/.test(f.aviso) && C.dato(id, f.k).indexOf('<em>') > 0, '1 · ' + L + 'avisa que no llega a la temperatura segura');
}));
C.de(HAMB).filter(f => !f.original).forEach(f => {
  const p = C.pasos(HAMB, f.k, base(HAMB)), im = p.findIndex(x => x.id === 'mide'), is = p.findIndex(x => x.id === 'sirve');
  ok(f.seguro === 'molida' && im > 0 && im < is && /71 °C/.test(p[im].d) && f.usa.indexOf('termometro') >= 0, '1 · hamburguesa ' + f.n + ': se mide 71 °C en el centro antes de servir');
});
ok(!C.forma(HAMB, 'horno') && !C.forma(HAMB, 'microondas'), '1 · la hamburguesa no se ofrece al horno: no hay tiempo oficial para tortas sueltas');
const hz = C.pasos('huevitos-joule', 'horno', base('huevitos-joule')); ok(hz.some(p => p.id === 'mide' && /74 °C/.test(p.d)), '1 · los huevitos al horno llevan jamón: se miden a 74 °C');
/* Los tiempos, como los dice su fuente (leída el 31-dic-2026). Para cambiar uno, cambia también la fuente. */
[[HAMB, 'sarten', /5 a 7 minutos[\s\S]*5 a 7 minutos/], [HAMB, 'plancha', /5 a 7 minutos[\s\S]*5 a 7 minutos/], [HAMB, 'freidora', /200 °C por 12 minutos/], ['huevo-poche-joule', 'olla', /5 minutos, hasta que la clara y la yema estén firmes/],
  ['huevitos-joule', 'horno', /200 °C[\s\S]*15 a 18 minutos/], ['tostadas-francesas', 'sarten', /Fuego medio[\s\S]*2 minutos/], ['tostadas-francesas', 'horno', /190 °C[\s\S]*10 minutos[\s\S]*10 a 15 minutos/], ['panqueques-esponjosos', 'horno', /220 °C[\s\S]*15 a 17 minutos/],
  ['avena-cremosa', 'olla', /10 minutos/], ['pan-gratinado', 'horno', /200 °C[\s\S]*5 minutos[\s\S]*8 a 10 minutos/]]
  .forEach(x => ok(x[2].test(C.pasos(x[0], x[1], base(x[0])).map(p => p.t + ' ' + p.d).join(' ')), '1 · ' + x[0] + ' · ' + x[1] + ': el tiempo de su fuente'));
ok(IDS.reduce((n, id) => n + C.de(id).filter(f => !f.original).length, 0) === 10, '1 · 10 formas nuevas, todas con su tiempo revisado aquí');
const s = w.Recetario.sousvide();
ok(!/5[0-9] ?°C|60 ?°C/.test(sinCom(F)) && C.tiempo(HAMB, C.forma(HAMB, 'sousvide')) === (s.minutos >= 60 ? Math.floor(s.minutos / 60) + ' h' + (s.minutos % 60 ? ' ' + s.minutos % 60 + ' min' : '') : s.minutos + ' min'), '1 · el tiempo del sous vide es el del Recetario, sin copiarlo');

/* ── 2 · cambiar de forma ── */
IDS.forEach(id => {
  const B = base(id), firmas = {};
  C.de(id).forEach(f => {
    const p = C.pasos(id, f.k, B), usados = {}; p.forEach(x => ((x && x.usa) || []).forEach(u => { usados[u] = 1; }));
    firmas[JSON.stringify(p.map(x => x && x.d)) + f.usa.join()] = 1;
    ok(p.every(x => x && x.t && (x.d || x.tipo)) && f.usa.every(u => C.UTENSILIOS[u.split('@')[0]]), '2 · ' + id + ' · ' + f.n + ': ' + p.length + ' pasos completos y utensilios con nombre');
    const sueltos = Object.keys(usados).filter(u => f.usa.indexOf(u) < 0); ok(!sueltos.length, '2 · ' + id + ' · ' + f.n + ': lo que pide un paso está en «Lo que usas»' + (sueltos.length ? ' (falta ' + sueltos + ')' : ''));
    const fotos = [f.foto].concat(p.map(x => x.src && path.basename(x.src, '.webp')), f.usa.map(u => C.UTENSILIOS[u.split('@')[0]].foto)).filter(Boolean).filter(k => !fs.existsSync(path.join(R, 'assets/cocina/formas', k + '.webp')));
    ok(!fotos.length, '2 · ' + id + ' · ' + f.n + ': sus fotos existen' + (fotos.length ? ' (faltan ' + fotos + ')' : ''));
    if (id !== HAMB) ok(p.every(x => x.acc), '2 · ' + id + ' · ' + f.n + ': cada paso con su dibujo');
  });
  ok(Object.keys(firmas).length === C.de(id).length, '2 · ' + id + ': cada tarjeta cambia los pasos y los utensilios');
});
ok(C.mover(HAMB, 'sarten', 1, 'freidora') === 1 && C.mover(HAMB, 'sarten', 4, 'freidora') === 2 && C.mover(HAMB, 'sarten', 5, 'plancha') === 5, '2 · a media receta: el mismo paso si lo tiene, si no el primero sin hacer');
const rp = w.CocinaRecetas.de('huevo-poche-joule'), ra = C.aplicar(rp, 'olla');
ok(ra.nombre === 'Huevos poché' && !ra.joule && !ra.nota && ra.herramientas[0] === 'induccion' && rp.joule && rp.pasos.length === 5, '2 · la receta con su forma: sin el Joule ni su nota, y la de siempre queda intacta');

/* ── 3 · se recuerda en el aparato ── */
C.elegir(HAMB, 'plancha'); ok(JSON.parse(w.g.cocina_formas)[HAMB] === 'plancha' && mundo(w.g).CocinaFormas.elegida(HAMB).k === 'plancha', '3 · la forma elegida se recuerda al volver a abrir');
ok(!C.elegir(HAMB, 'horno') && mundo({ cocina_formas: '{"' + HAMB + '":"horno"}' }).CocinaFormas.elegida(HAMB).k === 'sousvide', '3 · una forma que no existe no se guarda ni se abre');
ok(['[1]', '{mal', '"x"', '5'].every(x => mundo({ cocina_formas: x, cocina_sin: x }).CocinaFormas.elegida(HAMB).k === 'sousvide') && mundo({}, true).CocinaFormas.elegida(HAMB).k === 'sousvide', '3 · con la copia rota o sin permiso para guardar, la original');
ok(mundo({ cm_tipos: '["gas","air-fryer"]' }).CocinaFormas.elegida(HAMB).k === 'sarten' && mundo({ cm_tipos: '["sous-vide"]' }).CocinaFormas.elegida(HAMB).k === 'sousvide', '3 · sin haber elegido, la primera que cuadra con sus herramientas');
ok(C.elegida('huevo-jamon-queso') === null && C.mazo('huevo-jamon-queso') === '' && C.aplicar(w.CocinaRecetas.de('huevo-jamon-queso')).id === 'huevo-jamon-queso', '3 · una receta de una sola forma sale igual que siempre');

/* ── 4 · lo que falta ── */
C.marcar('espatula', true); ok(/pinzas/.test(C.nota(HAMB, 'sarten', 4)) && JSON.parse(w.g.cocina_sin).join() === 'espatula', '4 · sin espátula, el paso dice con qué, también al abrirlo directo');
C.marcar('pinzas', true); ok(/dos cucharas/.test(C.nota(HAMB, 'sarten', 4)), '4 · sin espátula ni pinzas, dos cucharas');
C.marcar('termometro', true); ok(!C.reemplazo('termometro').sirve && C.mejor(HAMB, 'sarten').k === 'sousvide' && /data-v="sousvide">Mejor sous vide/.test(C.uso(HAMB, 'sarten')) && /Te falta el termómetro/.test(C.mazo(HAMB)), '4 · nada reemplaza al termómetro: propone una forma que no lo necesita');
C.marcar('sarten', true); ok(!C.faltantes(C.forma(HAMB, 'sousvide')).length && /plancha/.test(C.reemplazo('sarten@sellar').t) && C.faltantes(C.forma(HAMB, 'sarten')).join() === 'sarten,termometro', '4 · sin sartén: el sous vide se sella en la plancha; la forma en sartén no se puede');
['espatula', 'pinzas', 'termometro', 'sarten'].forEach(u => C.marcar(u, false)); ok(w.g.cocina_sin === '[]' && / hidden>/.test(C.nota(HAMB, 'sarten', 4)), '4 · «Ya tengo» lo quita');

/* ── 5 · los dos motores ── */
ok(/PASOS = forma === SV \? BASE : \[null\]\.concat\(C\.pasos\(/.test(REC) && /E\.paso = Math\.max\(1, Math\.min\(N, n\)\)/.test(REC), '5 · Recetario: las escenas son las de la forma, y abrir directo una que no tiene abre la última');
ok(/ponerJ\('calentando'\); abrirJoule\(5\)/.test(REC) && /ponerJ\('cocinando'\); abrirJoule\(6\)/.test(REC) && /a === 'joule'\) abrirJoule\(/.test(REC) && /function abrirJoule\(n\) \{ ponForma\(SV\);/.test(REC), '5 · Recetario: lo del Joule abre siempre las escenas del sous vide');
ok(w.Recetario.forma() === 'sousvide' && w.Recetario.PASOS === w.Recetario.RECETA.pasos && w.Recetario.nombre() === 'Hamburguesa sous vide', '5 · Recetario: sin elegir, el sous vide de siempre');
ok(/receta: conForma\(\)/.test(JAM) && /Recetario\.formaDeNombre\(jam\.receta\)/.test(JAM) && /puede: function \(\) \{ if \(!jamViva\(\)\)/.test(REC), '5 · Jam: el invitado va con la forma del anfitrión y no se cambia a media Jam');
ok(/E\.base = r; E\.receta = conForma\(r\)/.test(MIA) && /C\.mazo\(r\.id, r\.forma\)/.test(MIA) && /C\.uso\(r\.id, r\.forma\)/.test(MIA) && (MIA.match(/C\.nota\(r\.id, r\.forma/g) || []).length === 2, '5 · Mi cocina: tarjetas, «Lo que usas» y el reemplazo en la Ficha y en las Historias');
ok(PAG.indexOf('js/alma-cocina-formas.js?v=') > 0 && PAG.indexOf('js/alma-cocina-formas.js?v=') < PAG.indexOf('js/alma-recetario.js?v='), '5 · Cocina la carga antes del Recetario');
{ const x = { document: {} }; x.window = x; vm.createContext(x); vm.runInContext(REC, x); ok(x.Recetario.PASOS.length === 9 && x.Recetario.forma() === 'sousvide', '5 · si no carga, el Recetario sigue como antes'); }

/* ── 6 · sin red, sin marcas, sin letra a mano ── */
ok(!/fetch\(|XMLHttpRequest|o\.hub|sendBeacon/.test(F), '6 · nada viaja al Hub: ni la forma ni lo que falta');
ok(!/l[eé]ku[eé]|westmark|cosori|siemens|\bsage\b|instant ?pot|dunavox|breville/i.test(F) && !fs.readdirSync(path.join(R, 'assets/cocina/formas')).some(f => !/^[a-z]+-\d\.webp$/.test(f)), '6 · sin marcas en el código ni en las fotos');
const css = PAG.split('Las formas de hacer una receta')[1].split('.fm-velo, .fm-hoja { animation: none')[0]; ok(!/Valky|Montserrat|Georgia/.test(css) && /var\(--dis\)/.test(css), '6 · la letra es la de la página (--dis, --cue): si cambia, cambia aquí también');

if (fallo) process.exit(1); else console.log('OK · Formas');

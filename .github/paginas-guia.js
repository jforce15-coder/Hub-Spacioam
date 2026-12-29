/* Páginas que te guían (Decisión 239 (docs/decisiones/239-paginas-que-te-guian.md)), sin red. Corre los archivos de verdad:
   1. cada página de la lista existe, tiene su celda en el muro y «abre X» la encuentra; una frase con algo más le toca a Alma;
   2. cada camino se recorre entero, sus fotos existen y termina en una página o un correo de verdad;
   3. Conocer Alma pregunta solo por lo que hay y nunca enseña un ejemplo;
   4. lo elegido no sale del aparato: un solo pedido al Hub (los correos, con la sesión) y ningún teléfono ni precio.
   node .github/paginas-guia.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.resolve(process.argv[2] || path.join(__dirname, '..')), lee = f => fs.readFileSync(path.join(R, f), 'utf8'), hay = f => fs.existsSync(path.join(R, f));
let mal = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + ' Decisión 239.'); mal = 1; } };
const G = lee('js/paginas-guia.js'), C = lee('js/paginas-caminos.js'), H = lee('alma/guia.html'), NAV = lee('js/sa-nav.js');
const w = { encodeURIComponent, VIVO: { falta: () => [] } }; w.window = w; vm.createContext(w);
vm.runInContext(lee('js/alma-paginas.js'), w); vm.runInContext(C + ';window.CAMINOS=CAMINOS', w);
const A = w.AlmaPaginas, K = w.CAMINOS;

/* 1 · la lista */
const rotas = A.lista.filter(p => p.url && !/^https:\/\/[a-z]+\.spacioam\.com\/$/.test(p.url) && !hay('alma/' + p.url)).map(p => p.n);
ok(!rotas.length, '1 · cada página de la lista existe' + (rotas.length ? ': falta ' + rotas : ''));
ok(new Set(A.lista.map(p => p.c)).size === A.lista.length && A.lista.every(p => p.c >= 0 && p.c < 16), '1 · cada una tiene su celda en el muro (0 a 15)');
ok(A.lista.every(p => p.url ? A.orden('Abre ' + p.w.split(' ')[0]) === p && A.halla(p.w.split(' ')[0]) === p : K[p.ir] && A.halla(p.n) === p), '1 · «abre X» y el buscador encuentran cada página');
const ajenas = ['abre los correos de Ana', 'abre la puerta', 'abre el chat y dile que voy', 'los chats', 'no abras los chats', 'abre', 'quiero ver los correos del banco'].filter(t => A.orden(t));
ok(!ajenas.length && A.orden('Alma, abre los chats por favor.') === A.lista[2], '1 · en el chat, solo la orden limpia; lo demás le toca a Alma' + (ajenas.length ? ': ' + ajenas : ''));
ok(/!enLlamada\(\) && w\.AlmaPaginas && w\.AlmaPaginas\.orden\(v\)/.test(NAV), '1 · el chat del inicio la usa y en una llamada no saca a nadie de la página');

/* 2 · los caminos */
const foto = f => /^(negro|caoba)$/.test(f) ? hay(`assets/alma/guia/${f}.jpg`) && hay(`assets/alma/guia/${f}-t.jpg`) : hay(`assets/alma/fotos/${f}.jpg`);
const sin = []; const val = (x, a, e) => typeof x === 'function' ? x(a, e) : x;
for (const [k, c] of Object.entries(K)) {
  const e = { ord: { ritmos: [{ k: 'dia', t: 'Cada día' }] }, correos: {} };
  if (!foto(c.foto)) sin.push(k + ' ' + c.foto);
  for (let v = 0; v < 6; v++) {
    const a = {};
    for (const p of c.pasos) {
      if (p.foto && !foto(p.foto)) sin.push(p.foto);
      if (p.tipo === 'vivo') continue; if (p.tipo === 'num') { a[p.id] = 1 + v; continue; }
      const op = val(p.op, a, e); if (!op || !op.length || !val(p.q, a, e)) { sin.push(k + ' › ' + p.id); continue; }
      const o = op[v % op.length]; if (p.tipo === 'fotos' && !foto(o[0])) sin.push(o[0]);
      a[p.id] = p.tipo === 'fotos' ? o[1] : p.tipo === 'multi' ? op.slice(0, v % (op.length + 1)) : o;
    }
    const f = c.fin(a, [], e), u = f.si[1];
    if (!f.q || !f.p || /undefined|null|NaN/.test(f.q + f.p + (f.copia || '')) || !foto(f.foto)) sin.push(k + ' › final');
    if (!(u.startsWith('mailto:hola@spacioam.com?') || hay('alma/' + u.split(/[?#]/)[0]))) sin.push(k + ' › ' + u);
  }
}
ok(!sin.length, '2 · los caminos se recorren enteros, con sus fotos, y terminan en algo que existe' + (sin.length ? ': ' + [...new Set(sin)] : ''));

/* 3 · Conocer Alma */
const o = (a, e) => K.alma.orden(a, e).join();
ok(o({ pesa: 'Las fotos' }, { correos: null, ord: null }) === 'fotos,archivos' && o({ pesa: 'El correo' }, { correos: {}, ord: { ritmos: [{}] } }) === 'correo,fotos,archivos,ritmo', '3 · Conocer Alma no pregunta por el correo ni por el ritmo si no los puede ver');
ok(/VIVO\.carga\(\); if \(VIVO\.e\.ses\) return true;/.test(G) && !/sa-sesion|sa-auth|sa-nav/.test(H), '3 · la sesión se carga solo al entrar en Conocer Alma, y la página no trae el menú del Hub');

ok(/addEventListener\('pageshow', e => \{ if \(e\.persisted\) \{ \$\('muro'\)\.classList\.remove\('va'\); abre\(\);/.test(G), '3 · volver con «atrás» sigue donde estaba, no empieza de cero');

/* 4 · nada sale */
ok((G.match(/fetch\(/g) || []).length === 1 && /action: 'archivosOrbita', que: 'correos'/.test(G) && !/fetch\(|sendBeacon|XMLHttp|postMessage/.test(C + lee('js/paginas-muro.js') + H), '4 · un solo pedido al Hub, el de los correos, y no lleva lo que la persona eligió');
ok(!/\+?\d[\d\s-]{7,}\d|[$€]\s?\d|\bQ\s?\d/.test(C), '4 · los caminos no llevan teléfonos ni precios');
ok(['atlas.jpg', 'roca.svg'].every(f => hay('assets/alma/guia/' + f)) && lee('assets/alma/guia/roca.svg').replace('data-roca-quieta=""', 'data-roca-quieta') === lee('docs/plantillas/roca-quieta.svg'), '4 · la roca es la oficial quieta (docs/plantillas/roca-quieta.svg con data-roca-quieta="")');
process.exit(mal);

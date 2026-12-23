/* TODOS NUESTROS QR LLEVAN ARTE Y SOLO SALEN SI SE LEYERON (Juan, 16-dic-2026)
   Juan: «todos nuestros QR codes… que sea con arte… que no tenga nada de derechos de autor», «que siempre sean artes
   distintos» y «asegurarnos que el código QR funcione con la imagen».
   Decisión 066 (docs/decisiones/066-qr-con-arte.md)
   Revisa, sin red:
   1. La colección (arte/qr/obras.json): de 12 a 20 obras, cada una con su número del Art Institute of Chicago, título,
      artista, año, licencia CC0, enlace, su imagen (chica) y su «nivel»; la ola está; arte/qr/CREDITOS.md nombra a cada una.
   2. La lista de js/sa-qr.js es la misma de obras.json, y las obras del Kindle (kindleqrarte.js) son las marcadas «kindle».
   3. Una sola matriz: kqrMatriz_ (Kindle) y SAQR.matriz (web) dan lo mismo, con corrección H; los tipos de módulo también.
   4. Rotación: nunca la misma obra dos veces seguidas y la bolsa se gasta entera antes de repetir.
   5. Nadie más dibuja un QR: ninguna librería ni servicio de QR en las páginas; la Sala usa SAQR.dibujar; kbQr_ pinta con
      kqaDibujar_.
   6. El QR liso (más contraste) y un texto largo (corrección M, sin arte) se leen con el lector propio.
   Con --lectores (en GitHub, trabajo «qr-arte»: los decodificadores son obligatorios; se instalan de .github/qr-arte/):
   7. Cada obra, con textos de las versiones 2, 4, 6, 8 y 10, a 120, 200 y 360 px, en color y en 16 grises: el lector
      propio la lee; en limpio la leen jsQR y ZXing siempre que lean el QR liso; con desenfoque y girada 5°, al menos uno de
      los dos en cada caso, y en total no menos del 95 % de lo que leen del liso. También un escalón antes de su nivel (el
      margen; prueba corta, piso 85 %) y con enlaces de Sala al azar.
   8. El Kindle: cada obra suya, con boletos al azar y módulos de 5, 6 y 8 px: sale con arte, la leen los dos en limpio y
      con desenfoque no lee menos que el liso; su miniatura es la de arte/qr/.
   node .github/qr-arte.js              lo rápido (1 a 6)
   node .github/qr-arte.js --lectores   todo (reparte el trabajo en procesos)
   node .github/qr-arte.js --tabla      además imprime la tabla de lectura por obra (para la Evidencia del PR) */
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib'), cp = require('child_process'), os = require('os');
const RAIZ = path.join(__dirname, '..');
const args = process.argv.slice(2), LECTORES = args.includes('--lectores') || args.includes('--tabla'), TABLA = args.includes('--tabla');
const PARTE = (() => { const i = args.indexOf('--parte'); return i < 0 ? null : args[i + 1].split('/').map(Number); })();
let fallo = 0; const ok = (c, m) => { if (c) { if (!PARTE) console.log('✓ ' + m); } else { console.log('::error::' + m); fallo = 1; } return !!c; };
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');

const SAQR = require(path.join(RAIZ, 'js', 'sa-qr.js'));
const obras = JSON.parse(leer('arte/qr/obras.json'));

/* El Kindle: kindleqr.js y kindleqrarte.js en una caja, con un lienzo gris de verdad */
function kindle() {
  const ctx = { Math, String, Number, Object, Array, RegExp, JSON, Date, Uint8Array, Int32Array, Float32Array, parseInt, console: { error() {}, log() {} },
    Utilities: { base64Decode: s => Buffer.from(s, 'base64'), newBlob: b => b, ungzip: b => ({ getDataAsString: () => zlib.gunzipSync(Buffer.from(b)).toString('utf8') }) },
    kpCaja_: (lz, x0, y0, x1, y1, r, c) => { for (let y = Math.max(0, y0); y < Math.min(lz.h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(lz.w, x1); x++) lz.px[y * lz.w + x] = c; } };
  vm.createContext(ctx);
  for (const f of ['kindleqr.js', 'kindleqrarte.js']) vm.runInContext(leer('apps-script/' + f), ctx, { filename: f });
  return ctx;
}
const K = kindle();
let sem = 20261216; const azar = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647; };
const letras = (n, abc) => { let s = ''; for (let i = 0; i < n; i++) s += abc[Math.floor(azar() * abc.length)]; return s; };
const enlaceSala = () => 'https://hub.spacioam.com/sala/?s=' + letras(3, 'abcdefghijkmnopqrstuvwxyz') + '-' + letras(4, 'abcdefghijkmnopqrstuvwxyz') + '-' + letras(3, 'abcdefghijkmnopqrstuvwxyz') + '&rol=control';
const enlaceKindle = (tablero) => 'https://hub.spacioam.com/alma/kindle-bienvenida.html#b=' + letras(24, '0123456789abcdef') + (tablero ? '&p=tablero' : '');
/* Un texto de la versión v (el largo que cae justo ahí con corrección H) */
const LARGOS = { 2: 14, 3: 24, 4: 34, 5: 44, 6: 58, 7: 64, 8: 84, 9: 98, 10: 119 };
const textoV = v => 'https://hub.spacioam.com/sala/?s=abc-defg-hij&rol=control&x=0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789abcdefghijk'.slice(0, LARGOS[v]);

function rapido() {
  /* 1 · la colección */
  ok(Array.isArray(obras) && obras.length >= 12 && obras.length <= 20 && obras.some(o => o.id === 'ola'), '1 · la colección tiene de 12 a 20 obras y la ola está (' + obras.length + ')');
  const creditos = leer('arte/qr/CREDITOS.md'), ids = new Set();
  for (const o of obras) {
    const f = path.join(RAIZ, 'arte', 'qr', String(o.archivo)), hay = fs.existsSync(f), peso = hay ? fs.statSync(f).size : 0, jpg = hay && fs.readFileSync(f).slice(0, 3).toString('hex') === 'ffd8ff';
    const campos = /^[a-z0-9-]{2,24}$/.test(o.id) && !ids.has(o.id) && Number.isInteger(o.aic) && o.titulo && o.artista && o.anio && /^CC0 1\.0/.test(o.licencia || '') && o.enlace === 'https://www.artic.edu/artworks/' + o.aic
      && /^[0-9a-f-]{36}$/.test(o.imagen || '') && o.dominio_publico === true && [o.tinta, o.luz].every(c => Array.isArray(c) && c.length === 3 && c.every(x => x >= 0 && x <= 255))
      && Number.isInteger(o.nivel) && o.nivel >= 1 && o.nivel < SAQR.PASOS.length && typeof o.kindle === 'boolean';
    ids.add(o.id);
    ok(campos && jpg && peso <= 90000 && creditos.includes(o.titulo) && creditos.includes(o.artista) && creditos.includes(o.enlace),
      '1 · ' + o.id + ': número del museo, título, artista, año, CC0, enlace, dominio público, nivel con margen, su imagen (JPEG de ' + Math.round(peso / 1000) + ' KB, tope 90) y su crédito en CREDITOS.md');
  }
  const sobran = fs.readdirSync(path.join(RAIZ, 'arte', 'qr')).filter(f => /\.(jpe?g|png|webp|gif)$/i.test(f) && !obras.some(o => o.archivo === f));
  ok(!sobran.length, '1 · en arte/qr/ no hay imágenes sin ficha' + (sobran.length ? ': ' + sobran.join(', ') : ''));
  /* 2 · una sola lista */
  const corta = o => ({ id: o.id, titulo: o.titulo, artista: o.artista, anio: o.anio, archivo: o.archivo, tinta: o.tinta, luz: o.luz, nivel: o.nivel, kindle: o.kindle });
  ok(JSON.stringify(SAQR.obras()) === JSON.stringify(obras.map(corta)), '2 · la lista de js/sa-qr.js es la de arte/qr/obras.json (se arma con node .github/qr-arte/armar.js)');
  const kq = K.kqaObras_(), deK = obras.filter(o => o.kindle);
  ok(kq.length >= 4 && kq.length === deK.length && kq.every((k, i) => k.id === deK[i].id && k.artista === deK[i].artista && k.anio === deK[i].anio && k.px.length === 64 * 64),
    '2 · las obras del Kindle (kindleqrarte.js, ' + kq.length + ') son las marcadas «kindle» en obras.json, con su autor y su año');
  /* 3 · una sola matriz */
  const muestras = ['a', 'x'.repeat(119), 'Ñandú ünïcödé 日本', enlaceSala(), enlaceKindle(false), enlaceKindle(true)].concat([2, 3, 4, 5, 6, 7, 8, 9, 10].map(textoV));
  ok(muestras.every(t => JSON.stringify(K.kqrMatriz_(t)) === JSON.stringify(SAQR.matriz(t).m)), '3 · kqrMatriz_ (Kindle) y SAQR.matriz (web) dan la misma matriz');
  ok([2, 3, 4, 5, 6, 7, 8, 9, 10].every(v => { const M = SAQR.matriz(textoV(v)); return M.v === v && M.correccion === 'H' && JSON.stringify(K.kqaTipos_(M.n)) === JSON.stringify(M.tipo); }) && SAQR.matriz('a').correccion === 'H',
    '3 · corrección H en las versiones 1 a 10 y el mismo tipo de módulo en el Kindle y en la web');
  let largo = null; try { largo = SAQR.matriz('x'.repeat(214)); } catch (e) {}
  ok(SAQR.matriz('x'.repeat(120)).correccion === 'M' && SAQR.matriz('x'.repeat(213)).v === 10 && !largo, '3 · un texto de más de 119 bytes va con corrección M (sin arte) y uno de más de 213 no se dibuja');
  /* 4 · la rotación */
  const mem = {}; globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
  const serie = []; for (let i = 0; i < obras.length * 4; i++) serie.push(SAQR.siguiente().id);
  const seguidas = serie.some((id, i) => i && id === serie[i - 1]), bolsas = [0, 1, 2, 3].every(b => new Set(serie.slice(b * obras.length, (b + 1) * obras.length)).size === obras.length);
  const serieK = []; for (let i = 0; i < 12; i++) serieK.push(SAQR.siguiente(true));
  ok(!seguidas && bolsas && serieK.every(o => o && o.kindle), '4 · rotación: nunca la misma obra dos veces seguidas, la bolsa se gasta entera antes de repetir y «kindle» solo da las del Kindle');
  ok(new Set([0, 1, 2, 3, 4, 5, 6, 7].map(d => { const mz = K.kqrMatriz_(enlaceKindle(false)); return K.kqaTurno_(mz, kq.length); })).size > 1, '4 · en el Kindle la obra cambia con el boleto');
  /* 5 · nadie más dibuja un QR */
  const AJENO = /qrcode(?:js)?(?:\.min)?\.js|\bqrcodejs\b|\bqrious\b|\bkjua\b|qr-code-styling|qrcode-generator|\bnew\s+(?:window\.)?QRCode\b|api\.qrserver\.com|chart\?[^"'\s]*cht=qr|quickchart\.io\/qr/i;
  const paginas = []; const andar = d => { for (const e of fs.readdirSync(path.join(RAIZ, d), { withFileTypes: true })) { const r = d ? d + '/' + e.name : e.name;
    if (e.isDirectory()) { if (!/^(\.git|\.github|node_modules|docs|specs|kits|pruebas|traslado|vendor)$/.test(e.name)) andar(r); } else if (/\.(html|js)$/.test(e.name) && r !== 'js/sa-qr.js') paginas.push(r); } };
  andar('');
  const conLib = paginas.filter(f => leer(f).split('\n').some(l => !/^\s*(\/\/|\/\*|\*|<!--)/.test(l) && AJENO.test(l)));
  ok(!conLib.length, '5 · ninguna página ni archivo del Hub carga una librería o un servicio de QR' + (conLib.length ? ': ' + conLib.join(', ') + ' (usa SAQR.dibujar)' : ''));
  const sala = leer('sala/index.html'), kb = leer('apps-script/kindlebienvenida.js'), cuerpoKb = (/function kbQr_\([\s\S]*?\n\}/.exec(kb) || [''])[0];
  ok(/<script src="\.\.\/js\/sa-qr\.js\?v=[\w.-]+"><\/script>/.test(sala) && /SAQR\.dibujar\(box, enlace\('&rol=control'\)/.test(sala), '5 · la Sala dibuja el QR del enlace de control con SAQR.dibujar');
  ok(/kqaDibujar_\(L\.lz, x0, y0, m, mz\)/.test(cuerpoKb) && /obra\.artista/.test(cuerpoKb) && !/kpCaja_\([^)]*,\s*0,\s*0\)/.test(cuerpoKb), '5 · en el Kindle, kbQr_ pinta con kqaDibujar_ (leído) y pone el crédito; ya no arma el QR con cajas');
  /* 6 · el liso y el largo */
  const t = enlaceSala(), liso = SAQR.componer(null, t, 5, {}), larg = SAQR.componer(null, 'x'.repeat(180), 4, {});
  ok(liso.ok && liso.lectura.nitido === 0 && larg.ok, '6 · el estilo de más contraste (liso) y un texto largo se leen con el lector propio');
}

/* ── Con decodificadores de verdad ── */
function lectores() {
  const DEC = process.env.QR_ARTE_DEC || path.join(__dirname, 'qr-arte', 'node_modules');
  let jsQR, ZX, JPEG;
  try { jsQR = require(path.join(DEC, 'jsqr')); ZX = require(path.join(DEC, '@zxing/library')); JPEG = require(path.join(DEC, 'jpeg-js')); }
  catch (e) { ok(false, '7 · faltan los decodificadores (jsqr, @zxing/library, jpeg-js): (cd .github/qr-arte && npm ci), o QR_ARTE_DEC=<node_modules>'); return null; }
  const zxing = (d, w) => { const l = new Uint8ClampedArray(w * w); for (let i = 0; i < w * w; i++) l[i] = (d[4 * i] * 299 + d[4 * i + 1] * 587 + d[4 * i + 2] * 114) / 1000;
    try { return new ZX.QRCodeReader().decode(new ZX.BinaryBitmap(new ZX.HybridBinarizer(new ZX.RGBLuminanceSource(l, w, w))), new Map([[ZX.DecodeHintType.TRY_HARDER, true]])).getText(); } catch (e) { return null; } };
  const jsqr = (d, w) => { const a = jsQR(d, w, w, { inversionAttempts: 'dontInvert' }); return a ? a.data : null; };
  const arte = o => { const j = JPEG.decode(fs.readFileSync(path.join(RAIZ, 'arte', 'qr', o.archivo)), { useTArray: true, formatAsRGBA: true }); return { d: j.data, w: j.width, h: j.height }; };
  /* «Cámara»: desenfoque gaussiano y ruido fijo · «girado»: 5° y 1,5 veces más cerca */
  const camara = (d, W, sigma, ruido) => {
    const rad = Math.max(1, Math.ceil(sigma * 2.5)), k = []; let t = 0;
    for (let i = -rad; i <= rad; i++) { const v = Math.exp(-i * i / (2 * sigma * sigma)); k.push(v); t += v; }
    const a = new Float32Array(W * W * 3), b = new Float32Array(W * W * 3), out = new Uint8ClampedArray(W * W * 4);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) { let s = 0; for (let i = -rad; i <= rad; i++) s += k[i + rad] * d[(y * W + Math.max(0, Math.min(W - 1, x + i))) * 4 + c]; a[(y * W + x) * 3 + c] = s / t; }
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) { let s = 0; for (let i = -rad; i <= rad; i++) s += k[i + rad] * a[(Math.max(0, Math.min(W - 1, y + i)) * W + x) * 3 + c]; b[(y * W + x) * 3 + c] = s / t; }
    let se = 7;
    for (let i = 0; i < W * W; i++) { se = (se * 16807) % 2147483647; const r = (se / 2147483647 - 0.5) * ruido; out[4 * i] = b[3 * i] + r; out[4 * i + 1] = b[3 * i + 1] + r; out[4 * i + 2] = b[3 * i + 2] + r; out[4 * i + 3] = 255; }
    return out;
  };
  const girar = (d, W, grados, escala) => {
    const W2 = Math.round(W * 1.15 * Math.max(1, escala)), out = new Uint8ClampedArray(W2 * W2 * 4).fill(255), a = grados * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), c = W / 2, c2 = W2 / 2;
    for (let y = 0; y < W2; y++) for (let x = 0; x < W2; x++) {
      const dx = (x + 0.5 - c2) / escala, dy = (y + 0.5 - c2) / escala, sx = co * dx + si * dy + c - 0.5, sy = -si * dx + co * dy + c - 0.5;
      if (sx < 0 || sy < 0 || sx > W - 1 || sy > W - 1) continue;
      const ix = Math.min(W - 2, Math.floor(sx)), iy = Math.min(W - 2, Math.floor(sy)), tx = sx - ix, ty = sy - iy, o = (y * W2 + x) * 4, p = (iy * W + ix) * 4;
      for (let ch = 0; ch < 3; ch++) out[o + ch] = (d[p + ch] * (1 - tx) + d[p + 4 + ch] * tx) * (1 - ty) + (d[p + W * 4 + ch] * (1 - tx) + d[p + W * 4 + 4 + ch] * tx) * ty;
    }
    return { d: out, W: W2 };
  };
  const COND = { limpio: im => ({ d: im.d, W: im.W }), camara: im => ({ d: camara(im.d, im.W, 0.28 * im.s, 30), W: im.W }),
    girado: im => { const g = girar(im.d, im.W, 5, 1.5); return { d: camara(g.d, g.W, 0.25 * im.s * 1.5, 16), W: g.W }; } };
  /* Las celdas de una obra (o del liso): versión × lado × color/grises × condición → { 'v4 200 gris camara': [jsQR, ZXing] } */
  const celdas = (art, obra, nivel, versiones, lados) => {
    const out = {}, propio = []; let firmes = 0, n = 0;
    for (const v of versiones) { const t = textoV(v), M = SAQR.matriz(t);
      for (const lado of lados) { const md = SAQR.medidas(M, lado, 1);
        for (const gr of [false, true]) {
          const c = SAQR.componer(art, t, md.s, { obra, nivel, grises: gr }); n++; firmes += c.firmes / (M.n * M.n);
          if (!c.ok) propio.push('v' + v + ' ' + lado + (gr ? ' gris' : ' color'));
          for (const k of Object.keys(COND)) { const x = COND[k](c.img); out['v' + v + ' ' + lado + (gr ? ' gris ' : ' color ') + k] = [jsqr(x.d, x.W) === t, zxing(x.d, x.W) === t]; }
        } } }
    return { celdas: out, propio, firmes: n ? firmes / n : 0 };
  };
  /* La vara: el QR liso. → { fallos, limpio: [leídas, de], cam: [obra, liso] } */
  const comparar = (r, liso) => {
    const fallos = r.propio.map(p => p + ': el lector propio no lo leyó'); let cam = 0, cam0 = 0, lim = 0, lim0 = 0;
    for (const k of Object.keys(r.celdas)) { const a = r.celdas[k], b = liso[k];
      if (/limpio$/.test(k)) { lim0 += (b[0] ? 1 : 0) + (b[1] ? 1 : 0); lim += (a[0] && b[0] ? 1 : 0) + (a[1] && b[1] ? 1 : 0); if (b[0] && !a[0]) fallos.push(k + ': jsQR no'); if (b[1] && !a[1]) fallos.push(k + ': ZXing no'); }
      else { cam += (a[0] ? 1 : 0) + (a[1] ? 1 : 0); cam0 += (b[0] ? 1 : 0) + (b[1] ? 1 : 0); if ((b[0] || b[1]) && !a[0] && !a[1]) fallos.push(k + ': ninguno de los dos'); } }
    const piso = cam0 >= 60 ? 0.95 : 0.85;   // con pocas lecturas (la prueba corta del margen) una sola pesa más del 5 %
    if (cam < piso * cam0) fallos.push('con desenfoque y girada lee ' + cam + ' de ' + cam0 + ' del liso (menos del ' + piso * 100 + ' %)');
    return { fallos, limpio: [lim, lim0], cam: [cam, cam0] };
  };
  return { zxing, jsqr, arte, COND, celdas, comparar };
}
const VERS = [2, 4, 6, 8, 10], LADOS = [120, 200, 360];

/* Una obra de la web → su fila */
function obraWeb(L, o, lisos) {
  const art = L.arte(o), r = L.comparar(L.celdas(art, o, o.nivel, VERS, LADOS), lisos.todo), m = L.comparar(L.celdas(art, o, o.nivel - 1, [4, 8], [200]), lisos.margen);
  let sala = 0, salaN = 0; const fs2 = [];
  for (const t of lisos.salas) for (const [s, esc] of [[5, 1], [11, 2]]) { const c = SAQR.componer(art, t, s, { obra: o, escala: esc }), a = L.jsqr(c.img.d, c.img.W) === t, b = L.zxing(c.img.d, c.img.W) === t; salaN += 2; sala += (a ? 1 : 0) + (b ? 1 : 0);
    if (!c.ok) fs2.push('Sala ' + s + ' px: el lector propio no'); if (!a) fs2.push('Sala ' + s + ' px: jsQR no'); if (!b) fs2.push('Sala ' + s + ' px: ZXing no'); }
  return { id: o.id, nivel: o.nivel, limpio: r.limpio, cam: r.cam, margen: m.fallos.length === 0, sala: [sala, salaN], fallos: r.fallos.concat(m.fallos.map(f => 'un escalón antes · ' + f), fs2) };
}
/* Una obra del Kindle → su fila */
function obraKindle(L, o, textos) {
  const kq = K.kqaObras_().filter(x => x.id === o.id)[0], r = { id: o.id, n: 0, arte: 0, limpio: 0, cam: 0, cam0: 0, fallos: [], miniatura: true };
  /* su miniatura sale de la imagen de arte/qr/ (no de otra parte): se parece píxel a píxel */
  const a = L.arte(o); let dif = 0;
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { let s = 0, c = 0; const b = a.w / 64;
    for (let yy = Math.floor(y * b); yy < Math.floor((y + 1) * b); yy++) for (let xx = Math.floor(x * b); xx < Math.floor((x + 1) * b); xx++) { const i = (yy * a.w + xx) * 4; s += 0.299 * a.d[i] + 0.587 * a.d[i + 1] + 0.114 * a.d[i + 2]; c++; }
    dif += Math.abs(s / c - kq.px[y * 64 + x]); }
  r.miniatura = dif / 4096 < 14; if (!r.miniatura) r.fallos.push('su miniatura no sale de arte/qr/' + o.archivo + ' (diferencia ' + (dif / 4096).toFixed(1) + ')');
  const todas = K.kqaObras_.v;
  for (const m of [5, 6, 8]) for (const t of textos) {
    const mz = K.kqrMatriz_(t), n = mz.length, W = (n + 8) * m, pinta = (lista) => { const lz = { w: W, h: W, px: new Uint8Array(W * W).fill(255) }; K.kqaObras_.v = lista; const u = K.kqaDibujar_(lz, 0, 0, m, mz);
      const d = new Uint8ClampedArray(W * W * 4); for (let i = 0; i < W * W; i++) { d[4 * i] = d[4 * i + 1] = d[4 * i + 2] = lz.px[i]; d[4 * i + 3] = 255; } return { u, im: { d, W, s: m } }; };
    const p = pinta([kq]), l = pinta([]); K.kqaObras_.v = todas; r.n++;
    if (p.u) r.arte++;
    const a1 = L.jsqr(p.im.d, W) === t, a2 = L.zxing(p.im.d, W) === t; if (a1 && a2) r.limpio++; else r.fallos.push('módulo de ' + m + ' px, en limpio: ' + (a1 ? '' : 'jsQR no ') + (a2 ? '' : 'ZXing no'));
    const c = L.COND.camara(p.im), c0 = L.COND.camara(l.im);
    r.cam += (L.jsqr(c.d, c.W) === t ? 1 : 0) + (L.zxing(c.d, c.W) === t ? 1 : 0); r.cam0 += (L.jsqr(c0.d, c0.W) === t ? 1 : 0) + (L.zxing(c0.d, c0.W) === t ? 1 : 0);
  }
  if (r.arte < 0.75 * r.n) r.fallos.push('sale con arte solo ' + r.arte + ' de ' + r.n + ' veces');
  if (r.cam < 0.9 * r.cam0) r.fallos.push('con desenfoque lee ' + r.cam + ' de ' + r.cam0 + ' del liso');
  return r;
}

function trabajos() { return obras.map(o => ['web', o.id]).concat(obras.filter(o => o.kindle).map(o => ['kindle', o.id])); }
function parte(i, n) {
  const L = lectores(); if (!L) return process.exit(1);
  const mios = trabajos().filter((t, k) => k % n === i), out = [];
  const salas = [0, 1, 2, 3].map(enlaceSala), kt = [0, 1, 2, 3, 4, 5].map(k => enlaceKindle(k % 2 === 1));
  let lisos = null;
  for (const [tipo, id] of mios) { const o = obras.filter(x => x.id === id)[0];
    if (tipo === 'web') { if (!lisos) lisos = { todo: L.celdas(null, null, 9, VERS, LADOS).celdas, margen: L.celdas(null, null, 9, [4, 8], [200]).celdas, salas }; out.push(['web', obraWeb(L, o, lisos)]); }
    else out.push(['kindle', obraKindle(L, o, kt)]); }
  process.stdout.write('\n@@' + JSON.stringify(out) + '\n');
}

async function todo() {
  rapido();
  if (!LECTORES) return;
  if (!lectores()) return;
  const n = Math.max(1, Math.min(4, os.cpus().length)), filas = [];
  await Promise.all(Array.from({ length: n }, (_, i) => new Promise(fin => {
    const h = cp.spawn(process.execPath, [__filename, '--parte', i + '/' + n], { env: process.env }); let s = '';
    h.stdout.on('data', d => { s += d; }); h.stderr.on('data', d => { s += d; });
    h.on('close', code => { const m = /@@(\[.*\])/.exec(s); if (code !== 0 || !m) ok(false, '7 · la parte ' + i + ' no terminó: ' + s.slice(-400)); else filas.push(...JSON.parse(m[1])); fin(); });
  })));
  const web = filas.filter(f => f[0] === 'web').map(f => f[1]), kin = filas.filter(f => f[0] === 'kindle').map(f => f[1]);
  for (const o of obras) { const r = web.filter(x => x.id === o.id)[0]; if (!r) { ok(false, '7 · ' + o.id + ': no se probó'); continue; }
    ok(!r.fallos.length, '7 · ' + o.id + ' (nivel ' + r.nivel + '): en limpio ' + r.limpio[0] + ' de ' + r.limpio[1] + ' lecturas del liso; con desenfoque y girada ' + r.cam[0] + ' (el liso ' + r.cam[1] + '); un escalón antes ' + (r.margen ? 'también' : 'NO') + '; enlaces de Sala ' + r.sala[0] + ' de ' + r.sala[1]
      + (r.fallos.length ? ' · FALLA: ' + r.fallos.slice(0, 6).join(' | ') : '')); }
  for (const o of obras.filter(x => x.kindle)) { const r = kin.filter(x => x.id === o.id)[0]; if (!r) { ok(false, '8 · Kindle · ' + o.id + ': no se probó'); continue; }
    ok(!r.fallos.length, '8 · Kindle · ' + o.id + ': con arte ' + r.arte + ' de ' + r.n + '; en limpio la leen los dos ' + r.limpio + ' de ' + r.n + '; con desenfoque ' + r.cam + ' (el liso ' + r.cam0 + '); miniatura de arte/qr/'
      + (r.fallos.length ? ' · FALLA: ' + r.fallos.slice(0, 6).join(' | ') : '')); }
  if (TABLA) {
    console.log('\n| Obra | Nivel | En limpio (jsQR + ZXing) | Desenfoque y girada (obra / liso) | Un escalón antes | Enlaces de Sala | Kindle (con arte · limpio · desenfoque obra/liso) |\n|---|---|---|---|---|---|---|');
    for (const o of obras) { const r = web.filter(x => x.id === o.id)[0], k = kin.filter(x => x.id === o.id)[0]; if (!r) continue;
      console.log('| ' + o.titulo + ' · ' + o.artista + ' | ' + r.nivel + ' | ' + r.limpio[0] + ' / ' + r.limpio[1] + ' | ' + r.cam[0] + ' / ' + r.cam[1] + ' | ' + (r.margen ? 'pasa' : 'no') + ' | ' + r.sala[0] + ' / ' + r.sala[1] + ' | ' + (k ? k.arte + '/' + k.n + ' · ' + k.limpio + '/' + k.n + ' · ' + k.cam + '/' + k.cam0 : 'no va') + ' |'); }
  }
}

if (PARTE) parte(PARTE[0], PARTE[1]);
else todo().then(() => { process.exitCode = fallo; });

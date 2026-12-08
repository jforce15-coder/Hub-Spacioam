/* LA NUBE «ESCUCHA LO QUE PIENSO» SE PUEDE TOCAR (Juan, 8-dic-2026: «si yo hago clic encima de eso no pasa nada, no abre
   ninguna otra pantalla»). La nube del inicio iba suelta en el body con z-index 40: la escena de la roca de sa-nav
   (.san-ov, CAPA.base + 10, con un fondo que recibe los toques) la tapaba entera. Y la capa de las órbitas (#pob) tampoco
   sirve: cuando un anillo vuela, js/alma-fisica.js (capaVuelo) la baja a la capa de vuelo, debajo de la escena.
   El diseño (escalón 1 de docs/PIRAMIDE.md): la nube vive en su propia capa (#pob-nube), sin z-index propio y sin nada con
   física al lado. Esta revisión, sin navegador y en segundos:
   1. js/alma-piensa.js pone la nube en g.capa (nunca en el body) y su regla .ap-nubecita no lleva position:fixed ni z-index.
   2. alma/inicio.html le da #pob-nube; #pob-nube está vacía en el HTML, la física (AlmaFisica.iniciar) no la nombra y su
      z-index queda encima de la escena de la roca (CAPA.base + 10 de js/sa-nav.js) y debajo de CAPA.tope.
   3. Los dibujos de adentro son propios (SVG en el archivo, nada de imágenes ni direcciones de fuera) y con reducir
      movimiento se apagan (solo el texto, quieta).
   4. nubeLugar (dónde va), con dobles: en el iPhone y en el iPad no tapa los botones ni el saludo, no toca la roca, no se
      sale de la pantalla; en el iPad cabe sin tocar la órbita; la cola baja hacia la roca y se achica.
   node .github/nube-piensa.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const raiz = path.resolve(process.argv[2] || '.');
const leer = (f) => fs.readFileSync(path.join(raiz, f), 'utf8');
const fallas = [];
const mal = (m) => fallas.push(m);

const piensa = leer('js/alma-piensa.js'), inicio = leer('alma/inicio.html'), nav = leer('js/sa-nav.js');

/* 1. La nube en su capa */
const fn = (piensa.match(/function nube\(g, n\) \{[\s\S]*?\n  \}\n/) || [''])[0];
if (!fn) mal('js/alma-piensa.js: no encuentro function nube(g, n). Si la cambiaste de nombre, actualiza esta revisión.');
else {
  if (!/g\.capa\.appendChild\(A\.nube\)/.test(fn)) mal('js/alma-piensa.js, nube(): la nube va dentro de la capa que le da el inicio (g.capa.appendChild(A.nube)), no suelta en el body: ahí la escena de la roca la tapa y el toque no le llega.');
  if (/body\.appendChild\(A\.nube\)/.test(fn)) mal('js/alma-piensa.js, nube(): no la pongas en el body (la tapa la escena de la roca de sa-nav). Usa g.capa.');
  if (!/!g\.capa/.test(fn)) mal('js/alma-piensa.js, nube(): sin g.capa la nube no se muestra (así nadie la pone en otra capa por accidente).');
}
const regla = (piensa.match(/"\.ap-nubecita\{[^"]*\}"/) || [''])[0];
if (!regla) mal('js/alma-piensa.js: falta la regla ".ap-nubecita{…}".');
else if (/position:fixed|z-index/.test(regla)) mal('js/alma-piensa.js: la regla .ap-nubecita no lleva position:fixed ni z-index: la altura se la da su capa (#pob-nube en alma/inicio.html).');

/* 2. La capa del inicio */
if (!/capa:\s*\$\("pob-nube"\)/.test(inicio)) mal('alma/inicio.html: la nube se pide con capa: $("pob-nube") (su capa propia; #pob baja a la capa de vuelo cuando un anillo vuela).');
const div = inicio.match(/<div class="pob-nube" id="pob-nube">([\s\S]*?)<\/div>/);
if (!div) mal('alma/inicio.html: falta <div class="pob-nube" id="pob-nube"></div> (la capa de la nube).');
else if (div[1].trim()) mal('alma/inicio.html: #pob-nube va vacía en el HTML: nada con física (data-fisica) puede ir en la capa de la nube.');
const fis = (inicio.match(/AlmaFisica\.iniciar\(\{\s*selector:\s*"([^"]*)"/) || [])[1];
if (fis == null) mal('alma/inicio.html: no encuentro AlmaFisica.iniciar({ selector: "…" }): actualiza esta revisión si cambió.');
else if (/pob-nube|ap-nubecita/.test(fis)) mal('alma/inicio.html: la física no toma la nube ni su capa (capaVuelo bajaría la capa debajo de la escena de la roca).');
const zN = +((inicio.match(/\.pob-nube\s*\{[^}]*z-index:\s*(\d+)/) || [])[1]);
const base = +((nav.match(/var CAPA = \{[^}]*base:\s*(\d+)/) || [])[1]), tope = +((nav.match(/var CAPA = \{[^}]*tope:\s*(\d+)/) || [])[1]);
const zEsc = +((nav.match(/\.san-scope \.san-ov\{position:fixed;inset:0;z-index:calc\(var\(--san-z\) \+ (\d+)\)/) || [])[1]);
if (!zN || !base || !tope || !zEsc) mal('No pude leer los z-index (.pob-nube en alma/inicio.html; CAPA y .san-ov en js/sa-nav.js): actualiza esta revisión si cambiaron.');
else if (!(zN > base + zEsc && zN < tope)) mal('alma/inicio.html: .pob-nube va con z-index ' + zN + '; debe quedar encima de la escena de la roca (' + (base + zEsc) + ') y debajo de CAPA.tope (' + tope + ').');

/* 3. Los dibujos y reducir movimiento */
const dib = (piensa.match(/var DIBUJOS = \[([\s\S]*?)\n  \];/) || [])[1];
if (!dib) mal('js/alma-piensa.js: falta var DIBUJOS = [ … ] (los dibujitos de la nube).');
else {
  if (/<image|<img|url\(|https?:|\.gif|\.png|\.webp/i.test(dib)) mal('js/alma-piensa.js, DIBUJOS: solo SVG propio en el archivo; nada de imágenes, GIF ni direcciones de fuera (el repo es público y la nube debe pesar poco).');
  const n = (dib.match(/<svg /g) || []).length;
  if (n < 5) mal('js/alma-piensa.js, DIBUJOS: Juan pidió varios dibujitos (mariposa, bombillo…); hay ' + n + '.');
}
if (!/@media \(prefers-reduced-motion:reduce\)\{\.ap-nubecita \.dib\{display:none\}[^"]*\.ap-nubecita \.flota\{animation:none\}/.test(piensa)) mal('js/alma-piensa.js: con reducir movimiento la nube muestra solo el texto y no flota (.ap-nubecita .dib{display:none} … .ap-nubecita .flota{animation:none}).');

/* 4. Dónde va (con dobles) */
const caja = { window: { matchMedia: () => ({ matches: false }) }, document: {} };
caja.window.window = caja.window;
try { vm.runInNewContext(piensa, Object.assign(caja, { window: caja.window, document: caja.document }), { filename: 'alma-piensa.js' }); }
catch (e) { mal('js/alma-piensa.js no carga sin página: ' + e.message); }
const AP = caja.window.AlmaPiensa;
if (!AP || typeof AP.nubeLugar !== 'function') mal('js/alma-piensa.js: AlmaPiensa.nubeLugar no existe (la prueba lo necesita).');
else {
  const W = 144, H = 76;
  const toca = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const tocaRoca = (c, g) => { const nx = Math.max(c.left, Math.min(g.cx, c.right)), ny = Math.max(c.top, Math.min(g.cy, c.bottom)); return Math.hypot(nx - g.cx, ny - g.cy) < g.r; };
  const orbita = (c, g) => { const dx = g.cx >= c.left && g.cx <= c.right ? 0 : Math.min(Math.abs(c.left - g.cx), Math.abs(c.right - g.cx)); return dx >= g.rx ? Infinity : g.cy - g.R * Math.sqrt(1 - dx * dx / (g.rx * g.rx)); };
  const casos = [
    { nom: 'iPhone 390 × 844', g: { cx: 196, cy: 355, r: 127, R: 183, rx: 174, W: 390, H: 844 },
      ev: [{ left: 125, top: 64, right: 265, bottom: 101 }, { left: 16, top: 13, right: 56, bottom: 53 }, { left: 334, top: 15, right: 374, bottom: 55 }] },
    { nom: 'iPad 820 × 1180', g: { cx: 410, cy: 496, r: 133, R: 193, rx: 193, W: 820, H: 1180 }, sinOrbita: true,
      ev: [{ left: 340, top: 64, right: 480, bottom: 101 }, { left: 765, top: 14, right: 805, bottom: 54 }, { left: 37, top: 496, right: 81, bottom: 541 }] },
    { nom: 'iPad con un aviso a la izquierda de la roca', g: { cx: 512, cy: 574, r: 133, R: 193, rx: 193, W: 1024, H: 1366 }, sinOrbita: true, derecha: true,
      ev: [{ left: 200, top: 250, right: 500, bottom: 400 }] }
  ];
  for (const c of casos) {
    const l = AP.nubeLugar(c.g, W, H, c.ev), k = l && l.caja;
    if (!k) { mal(c.nom + ': nubeLugar no devolvió su caja.'); continue; }
    if (k.left < 0 || k.top < 0 || k.right > c.g.W || k.bottom > c.g.H) mal(c.nom + ': la nube se sale de la pantalla ' + JSON.stringify(k) + '.');
    c.ev.forEach((e) => { if (toca(k, e)) mal(c.nom + ': la nube tapa un botón o un texto ' + JSON.stringify(e) + ' (caja ' + JSON.stringify(k) + ').'); });
    if (tocaRoca(k, c.g)) mal(c.nom + ': la nube toca la roca ' + JSON.stringify(k) + '.');
    if (c.sinOrbita && k.bottom > orbita(k, c.g)) mal(c.nom + ': aquí cabe arriba de la órbita lejana sin tocarla; nubeLugar la puso en ' + JSON.stringify(k) + '.');
    if (c.derecha && k.left < c.g.cx - W / 2) mal(c.nom + ': con la izquierda ocupada, la nube va a la derecha de la roca ' + JSON.stringify(k) + '.');
    const cola = l.cola || [];
    if (cola.length !== 3) { mal(c.nom + ': la cola son tres burbujitas.'); continue; }
    const d = (p) => Math.hypot(k.left + p[0] - c.g.cx, k.top + p[1] - (c.g.cy - c.g.r));
    if (!(cola[0][2] > cola[1][2] && cola[1][2] > cola[2][2])) mal(c.nom + ': las burbujitas de la cola se achican hacia la roca.');
    if (!(d(cola[0]) > d(cola[1]) && d(cola[1]) > d(cola[2]))) mal(c.nom + ': la cola baja hacia la roca (cada burbujita más cerca).');
  }
  if (typeof AP.nubeRitmo !== 'function' || typeof AP.nubeVer !== 'function') mal('js/alma-piensa.js: AlmaPiensa.nubeRitmo y nubeVer los usa el banco de prueba.');
}

if (fallas.length) { fallas.forEach((f) => console.log('::error::' + f)); console.log('✗ La nube «Escucha lo que pienso»: ' + fallas.length + ' falla(s).'); process.exit(1); }
console.log('✓ La nube «Escucha lo que pienso»: en su capa (se puede tocar), dibujos propios, quieta con reducir movimiento y en su lugar sin tapar nada.');

/* LA NUBE «ESCUCHA LO QUE PIENSO» DEL INICIO.
   v2 (Juan, 8-dic-2026: «si yo hago clic encima de eso no pasa nada, no abre ninguna otra pantalla»): la nube iba suelta en
   el body con z-index 40 y la escena de la roca de sa-nav (.san-ov, CAPA.base + 10, con un fondo que recibe los toques) la
   tapaba entera; la capa de las órbitas (#pob) tampoco sirve: cuando un anillo vuela, js/alma-fisica.js (capaVuelo) la baja
   a la capa de vuelo, debajo de la escena. Ahora vive en su propia capa (#pob-nube), sin z-index propio y sin física al lado.
   v3 (Juan, 8-dic-2026): «La nube tiene que estar al lado izquierdo debajo de las carpetas … Cuando hayan procesos activos,
   aparece la nube; cuando no hay procesos activos, desaparece … no me gustan los bordes negros … tal vez estilo clay …
   o es la nube o es el GIF cuadrado que tenemos, no los dos al mismo tiempo … si Alma se mueve por alguna animación, la
   nube desaparece; cuando vuelve a estar en el centro, vuelve a aparecer con un fade suave.»
   Esta revisión, sin navegador y en segundos:
   1. js/alma-piensa.js pone la nube en g.capa (nunca en el body), su regla .ap-nubecita no lleva position:fixed ni z-index
      y al tocarla abre la lista.
   2. alma/inicio.html le da #pob-nube; #pob-nube está vacía en el HTML, la física (AlmaFisica.iniciar) no la nombra y su
      z-index queda encima de la escena de la roca (CAPA.base + 10 de js/sa-nav.js) y debajo de CAPA.tope.
   3. Los dibujos de adentro son propios (SVG en el archivo, nada de imágenes ni direcciones de fuera); con reducir
      movimiento se apagan (solo el texto, quieta). Arcilla: sin borde oscuro, con sus filtros de luz y sombra.
   4. nubeLugar, con dobles: en el iPhone y en el iPad va a la izquierda, debajo de la Carpeta (y de su riel), sin tapar
      botones, la hora ni el saludo, sin tocar la roca ni cruzar la órbita, dentro de la pantalla; la cola va hacia la roca.
   5. Solo con pedidos EN CURSO (nubeEnCurso de alma/inicio.html, con dobles): los terminados, los que se van y los archivos
      no cuentan; sin ninguno, la nube se va.
   6. La roca de paseo (nubeRocaQuieta y nube() con una página de mentira y un reloj): con la siesta, una escena, un viaje o
      la roca lejos de su lugar, la nube se va al instante (.fuera); de vuelta, espera NUBE.calma_s y reaparece.
   7. O la nube o el GIF: la ventana del GIF (js/alma-bento.js, lugar()) no sale mientras AlmaPiensa.nubePresente(); una sola
      regla, sin otra bandera.
   node .github/nube-piensa.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const raiz = path.resolve(process.argv[2] || '.');
const leer = (f) => fs.readFileSync(path.join(raiz, f), 'utf8');
const fallas = [];
const mal = (m) => fallas.push(m);

const piensa = leer('js/alma-piensa.js'), inicio = leer('alma/inicio.html'), nav = leer('js/sa-nav.js'), bento = leer('js/alma-bento.js');

/* 1. La nube en su capa */
const fn = (piensa.match(/function nube\(g, n\) \{[\s\S]*?\n  \}\n/) || [''])[0];
if (!fn) mal('js/alma-piensa.js: no encuentro function nube(g, n). Si la cambiaste de nombre, actualiza esta revisión.');
else {
  if (!/g\.capa\.appendChild\(A\.nube\)/.test(fn)) mal('js/alma-piensa.js, nube(): la nube va dentro de la capa que le da el inicio (g.capa.appendChild(A.nube)), no suelta en el body: ahí la escena de la roca la tapa y el toque no le llega.');
  if (/body\.appendChild\(A\.nube\)/.test(fn)) mal('js/alma-piensa.js, nube(): no la pongas en el body (la tapa la escena de la roca de sa-nav). Usa g.capa.');
  if (!/!g\.capa/.test(fn)) mal('js/alma-piensa.js, nube(): sin g.capa la nube no se muestra (así nadie la pone en otra capa por accidente).');
  if (!/A\.nube\.onclick = function \(\) \{ lista\(\); \}/.test(fn)) mal('js/alma-piensa.js, nube(): al tocar la nube se abre la lista (A.nube.onclick = function () { lista(); }).');
  if (!/nubeRocaQuieta\(g\)/.test(fn)) mal('js/alma-piensa.js, nube(): la nube se va cuando la roca sale de su lugar (nubeRocaQuieta(g)).');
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
const reglasNube = (piensa.match(/"\.ap-nubecita[^"]*"/g) || []).join('\n');
if (/stroke:(?!none)/.test(reglasNube.replace(/\.ap-nubecita \.dib[^"]*|\.ap-nubecita \.(?:m-a|m-v|b-luz|e|c|a-v|g1|g2)[^"]*/g, ''))) mal('js/alma-piensa.js: la nube de arcilla no lleva borde (Juan, 8-dic-2026: «no me gustan los bordes negros»): stroke:none en .forma .cuerpo y .cola.');
if (!/\.ap-nubecita \.forma \.cuerpo>\*,\.ap-nubecita \.forma \.cola>\*\{fill:url\(#ap-arcilla-g\);stroke:none\}/.test(piensa) || !/filtro\("ap-arcilla", \[/.test(piensa) || !/filter:url\(#ap-arcilla\)/.test(piensa)) mal('js/alma-piensa.js: la nube es de arcilla: relleno con su degradado (#ap-arcilla-g), sin borde y con el filtro de luz y sombra (#ap-arcilla).');
if (!/\.ap-nubecita\.on\.fuera\{opacity:0;pointer-events:none;transition:opacity var\(--ap-n-sale/.test(piensa)) mal('js/alma-piensa.js: con la roca fuera de su lugar la nube se va rápido y no se toca (.ap-nubecita.on.fuera{opacity:0;pointer-events:none;transition:opacity var(--ap-n-sale…)}).');
if (!/@media \(prefers-reduced-motion:reduce\)\{\.ap-nubecita \.dib\{display:none\}[^"]*\.ap-nubecita \.flota\{animation:none\}/.test(piensa)) mal('js/alma-piensa.js: con reducir movimiento la nube muestra solo el texto y no flota (.ap-nubecita .dib{display:none} … .ap-nubecita .flota{animation:none}).');

/* 4. Dónde va (con dobles) */
const caja = { window: { matchMedia: () => ({ matches: false }) }, document: {} };
caja.window.window = caja.window;
try { vm.runInNewContext(piensa, Object.assign(caja, { window: caja.window, document: caja.document }), { filename: 'alma-piensa.js' }); }
catch (e) { mal('js/alma-piensa.js no carga sin página: ' + e.message); }
const AP = caja.window.AlmaPiensa;
const W0 = 144, H0 = 76;
const toca = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const tocaRoca = (c, g) => { const nx = Math.max(c.left, Math.min(g.cx, c.right)), ny = Math.max(c.top, Math.min(g.cy, c.bottom)); return Math.hypot(nx - g.cx, ny - g.cy) < g.r; };
/* el cuerpo de la nube (su elipse, sin las puntas de la caja) ¿cruza la órbita lejana? */
const cruzaOrbita = (c, g) => {
  const ex = (c.right - c.left) / 2 - 6, ey = (c.bottom - c.top) / 2 - 6, mx = (c.left + c.right) / 2, my = (c.top + c.bottom) / 2;
  for (let i = 0; i < 72; i++) { const a = i * Math.PI / 36, x = mx + ex * Math.cos(a), y = my + ey * Math.sin(a); if (((x - g.cx) / g.rx) ** 2 + ((y - g.cy) / g.R) ** 2 < 1) return true; }
  return false;
};
if (!AP || typeof AP.nubeLugar !== 'function') mal('js/alma-piensa.js: AlmaPiensa.nubeLugar no existe (la prueba lo necesita).');
else {
  const hora = (W) => ({ left: W / 2 - 143, top: 64, right: W / 2 + 143, bottom: 95 });   // «3:45 p. m. Martes 8 de diciembre» (#tb-hora)
  const casos = [
    { nom: 'iPhone 390 × 844', g: { cx: 196, cy: 355, r: 127, R: 183, rx: 174, W: 390, H: 844, carpeta: { left: 16, top: 13, right: 56, bottom: 53, width: 40, height: 40 } },
      ev: [hora(390), { left: 16, top: 13, right: 56, bottom: 53 }, { left: 334, top: 14, right: 374, bottom: 54 }] },
    { nom: 'iPhone con el saludo', g: { cx: 196, cy: 355, r: 127, R: 183, rx: 174, W: 390, H: 844, carpeta: { left: 16, top: 13, right: 56, bottom: 53, width: 40, height: 40 } },
      ev: [{ left: 125, top: 64, right: 265, bottom: 101 }, hora(390), { left: 16, top: 13, right: 56, bottom: 53 }, { left: 334, top: 14, right: 374, bottom: 54 }] },
    { nom: 'iPad 820 × 1180', g: { cx: 410, cy: 496, r: 133, R: 193, rx: 193, W: 820, H: 1180, carpeta: { left: 38, top: 497, right: 83, bottom: 541, width: 45, height: 44 } }, riel: true,
      ev: [hora(820), { left: 28, top: 487, right: 92, bottom: 551 }, { left: 38, top: 497, right: 83, bottom: 541 }, { left: 764, top: 14, right: 805, bottom: 54 }] },
    { nom: 'Sin Carpeta a la vista', g: { cx: 196, cy: 355, r: 127, R: 183, rx: 174, W: 390, H: 844, carpeta: null }, sinCarpeta: true,
      ev: [hora(390), { left: 334, top: 14, right: 374, bottom: 54 }] }
  ];
  for (const c of casos) {
    const l = AP.nubeLugar(c.g, W0, H0, c.ev), k = l && l.caja, cp = c.g.carpeta;
    if (!k) { mal(c.nom + ': nubeLugar no devolvió su caja.'); continue; }
    if (k.left < 0 || k.top < 0 || k.right > c.g.W || k.bottom > c.g.H) mal(c.nom + ': la nube se sale de la pantalla ' + JSON.stringify(k) + '.');
    if ((k.left + k.right) / 2 >= c.g.W / 2 || k.left > 40) mal(c.nom + ': la nube va al lado izquierdo, pegada al margen (Juan: «al lado izquierdo debajo de las carpetas») ' + JSON.stringify(k) + '.');
    if (cp && (k.top < cp.bottom || Math.abs(k.left - cp.left) > 12)) mal(c.nom + ': la nube va justo debajo de la Carpeta ' + JSON.stringify(cp) + ' (caja ' + JSON.stringify(k) + ').');
    if (cp && k.top - cp.bottom > (c.riel ? 30 : 60)) mal(c.nom + ': la nube quedó lejos de la Carpeta (' + (k.top - cp.bottom) + ' px).');
    c.ev.forEach((e) => { if (toca(k, e)) mal(c.nom + ': la nube tapa un botón o un texto ' + JSON.stringify(e) + ' (caja ' + JSON.stringify(k) + ').'); });
    if (tocaRoca(k, c.g)) mal(c.nom + ': la nube toca la roca ' + JSON.stringify(k) + '.');
    if (cruzaOrbita(k, c.g)) mal(c.nom + ': el cuerpo de la nube cruza la órbita lejana ' + JSON.stringify(k) + '.');
    const cola = l.cola || [];
    if (cola.length !== 3) { mal(c.nom + ': la cola son tres burbujitas.'); continue; }
    const d = (p) => Math.hypot(k.left + p[0] - c.g.cx, k.top + p[1] - c.g.cy);
    if (!(cola[0][2] > cola[1][2] && cola[1][2] > cola[2][2])) mal(c.nom + ': las burbujitas de la cola se achican hacia la roca.');
    if (!(d(cola[0]) > d(cola[1]) && d(cola[1]) > d(cola[2]))) mal(c.nom + ': la cola apunta hacia la roca (cada burbujita más cerca).');
    if (d(cola[2]) - cola[2][2] < c.g.r) mal(c.nom + ': la cola no se mete en la roca.');
  }
  ['nubeRitmo', 'nubeVer', 'nubeEstilo', 'nubeRocaQuieta', 'nubePresente'].forEach((k) => { if (typeof AP[k] !== 'function') mal('js/alma-piensa.js: falta AlmaPiensa.' + k + ' (la usan el banco de prueba, el inicio o esta revisión).'); });
}

/* 5. Solo con pedidos en curso */
const enc = (inicio.match(/function nubeEnCurso\(s\) \{[\s\S]*?\n  \}/) || [''])[0];
if (!enc) mal('alma/inicio.html: falta function nubeEnCurso(s) (cuántos pedidos siguen en curso: solo ellos sacan la nube).');
else {
  const f = vm.runInNewContext('(' + enc.replace(/^function nubeEnCurso/, 'function') + ')');
  const P = { a: { estado: 'en_curso' }, b: { estado: 'listo' }, c: { estado: 'fallo' }, d: { estado: 'en_curso', sale: true }, e: { estado: 'en_curso', archivo: 'doc' }, f: { estado: 'en_curso' } };
  if (f(P) !== 2) mal('alma/inicio.html, nubeEnCurso: cuenta solo los pedidos en curso (ni los terminados, ni los que se van, ni los archivos): dio ' + f(P) + ' y son 2.');
  if (f({ b: { estado: 'listo' }, e: { estado: 'en_curso', archivo: 'pdf' } }) !== 0) mal('alma/inicio.html, nubeEnCurso: sin pedidos en curso es 0 (la nube se va).');
}
if (!/var enCurso = nubeEnCurso\(P\.s\)[\s\S]{0,120}nubecita\(modo === "orbita" && enCurso \? \{[^}]*capa: \$\("pob-nube"\), carpeta: nubeCarpeta\(\)[^}]*\} : null, enCurso\)/.test(inicio))
  mal('alma/inicio.html: la nube se pide con los pedidos en curso (nubecita(modo === "orbita" && enCurso ? { …, capa: $("pob-nube"), carpeta: nubeCarpeta(), … } : null, enCurso)).');
if (!/vis: g\.vis/.test(inicio)) mal('alma/inicio.html: el inicio le pasa a la nube la roca como se ve (vis: g.vis) para que se vaya cuando la roca sale de su lugar.');

/* 6. La roca de paseo: nubeRocaQuieta y nube() con una página de mentira y un reloj */
function pagina() {
  let T = 1000;
  const attrs = {};
  const html = { hasAttribute: (k) => k in attrs, getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute: (k, v) => { attrs[k] = String(v); }, removeAttribute: (k) => { delete attrs[k]; } };
  const nodo = (tag) => {
    const cl = new Set(), at = {}, hijos = {};
    const e = { tagName: String(tag).toUpperCase(), parentNode: null, style: { setProperty() {}, transform: '' }, offsetWidth: 144, textContent: '', id: '', type: '',
      classList: { add: (...a) => a.forEach((x) => cl.add(x)), remove: (...a) => a.forEach((x) => cl.delete(x)), contains: (x) => cl.has(x), toggle: (x, v) => { const on = v === undefined ? !cl.has(x) : !!v; if (on) cl.add(x); else cl.delete(x); return on; } },
      setAttribute: (k, v) => { at[k] = String(v); }, removeAttribute: (k) => { delete at[k]; }, getAttribute: (k) => (k in at ? at[k] : null),
      querySelector: (q) => hijos[q] || (hijos[q] = nodo('circle')), appendChild: (h) => { h.parentNode = e; return h; } };
    Object.defineProperty(e, 'className', { set: (v) => { cl.clear(); String(v).split(/\s+/).filter(Boolean).forEach((x) => cl.add(x)); }, get: () => [...cl].join(' ') });
    Object.defineProperty(e, 'innerHTML', { set: () => {}, get: () => '' });
    return e;
  };
  const porId = {};
  const doc = { documentElement: html, head: nodo('head'), hidden: false, createElement: nodo, getElementById: (k) => porId[k] || null, addEventListener() {} };
  doc.head.appendChild = (h) => { if (h.id) porId[h.id] = h; h.parentNode = doc.head; return h; };
  const win = { matchMedia: () => ({ matches: false }), performance: { now: () => T } };
  win.window = win;
  const cx = { window: win, document: doc };
  vm.runInNewContext(piensa, cx, { filename: 'alma-piensa.js' });
  return { AP: win.AlmaPiensa, html, nodo, paso: (ms) => { T += ms; } };
}
let PG = null;
try { PG = pagina(); } catch (e) { mal('js/alma-piensa.js no corre con la página de mentira de esta revisión: ' + e.message); }
if (PG && PG.AP && typeof PG.AP.nubeRocaQuieta === 'function') {
  const { AP: A2, html, nodo, paso } = PG, capa = nodo('div');
  const roca = { cx: 196, cy: 355, r: 127, R: 183, rx: 174, W: 390, H: 844, capa, html, carpeta: { left: 16, top: 13, right: 56, bottom: 53, width: 40, height: 40 }, evitar: [] };
  const en = (vis) => Object.assign({}, roca, { vis });
  const casa = { x: 196, y: 355, d: 254 };
  const Q = A2.nubeRocaQuieta;
  if (!Q(en(casa))) mal('nubeRocaQuieta: la roca en su lugar está quieta.');
  if (!Q(en({ x: 196, y: 355, d: 300 }))) mal('nubeRocaQuieta: crecer con la voz no es salir de su lugar.');
  if (Q(en({ x: 120, y: 300, d: 254 }))) mal('nubeRocaQuieta: la roca lejos de su lugar (una escena, un paseo) no está quieta.');
  if (Q(en({ x: 196, y: 355, d: 120 }))) mal('nubeRocaQuieta: la roca chiquita (la siesta la achica) no está quieta.');
  [['data-siesta', ''], ['data-apertura', 'atorado'], ['data-roca-lugar', 'tl']].forEach(([k, v]) => { html.setAttribute(k, v); if (Q(en(casa))) mal('nubeRocaQuieta: con ' + k + '="' + v + '" la roca no está en su lugar.'); html.removeAttribute(k); });
  html.setAttribute('data-roca-lugar', 'cc'); if (!Q(en(casa))) mal('nubeRocaQuieta: data-roca-lugar="cc" es su lugar.');
  /* la nube viva: sale, la roca pasea, vuelve */
  const nb = () => capa._nube;
  capa.appendChild = (h) => { h.parentNode = capa; capa._nube = h; return h; };
  let caja2 = null;
  try { caja2 = A2.nube(en(casa), 2); } catch (e) { mal('nube() se cae con la página de mentira: ' + e.message); }
  const n = nb();
  if (!n) mal('nube(): con pedidos en curso y su capa, la nube sale en su capa.');
  else {
    const c = n.classList;
    if (!c.contains('on') || c.contains('fuera')) mal('nube(): con la roca en su lugar la nube se ve (on, sin fuera).');
    if (!caja2 || caja2.left > 40) mal('nube(): devuelve su caja, a la izquierda: ' + JSON.stringify(caja2));
    if (!A2.nubePresente()) mal('nubePresente(): con la nube a la vista dice que sí (la ventana del GIF se aparta).');
    html.setAttribute('data-siesta', ''); paso(16); A2.nube(en({ x: 150, y: 300, d: 200 }), 2);
    if (!c.contains('fuera')) mal('nube(): la roca salió de su lugar (siesta) y la nube no se fue al instante (.fuera).');
    if (!A2.nubePresente()) mal('nubePresente(): mientras la roca pasea la nube sigue «presente» (el GIF no aprovecha el hueco).');
    html.removeAttribute('data-siesta'); paso(16); A2.nube(en(casa), 2);
    if (!c.contains('fuera')) mal('nube(): la roca acaba de volver; la nube espera a que se quede quieta (NUBE.calma_s) antes de reaparecer.');
    paso(2000); A2.nube(en(casa), 2);
    if (c.contains('fuera') || !c.contains('on')) mal('nube(): la roca volvió quieta a su lugar y la nube no reapareció.');
    A2.nube(en(casa), 0);
    if (c.contains('on')) mal('nube(): sin pedidos en curso (n = 0) la nube se va.');
    if (A2.nubePresente()) mal('nubePresente(): sin nube dice que no (el GIF vuelve como antes).');
    A2.nube(null, 3);
    if (c.contains('on') || A2.nubePresente()) mal('nube(null): fuera del inicio (otro modo, el chat) la nube no está.');
  }
}

/* 7. O la nube o el GIF: la única regla, en la ventana del GIF */
const lug = (bento.match(/function lugar\(\) \{\n([^\n]*)/) || [])[1] || '';
if (!/^\s*if \(nubeManda\(\)\) return null;/.test(lug)) mal('js/alma-bento.js, lugar(): lo primero es «if (nubeManda()) return null;» (o la nube o el GIF: con la nube en el inicio la ventana del GIF no sale, ni para la broma).');
if (!/function nubeManda\(\) \{[^\n]*AlmaPiensa\.nubePresente\(\)/.test(bento)) mal('js/alma-bento.js: nubeManda() pregunta a la nube (AlmaPiensa.nubePresente()); nada de banderas propias.');
if (/ap-nubecita/.test(bento)) mal('js/alma-bento.js: no mires la nube por su clase (.ap-nubecita): pregúntale a AlmaPiensa.nubePresente() (una sola regla).');
if (!/gifCabe: function \(\) \{ return !!\(capaRaiz\(\) && \(celdaGif\(\) \|\| lugar\(\)\)/.test(bento)) mal('js/alma-bento.js: gifCabe usa lugar() (así la broma también respeta a la nube); si cambió, actualiza esta revisión.');

if (fallas.length) { fallas.forEach((f) => console.log('::error::' + f)); console.log('✗ La nube «Escucha lo que pienso»: ' + fallas.length + ' falla(s).'); process.exit(1); }
console.log('✓ La nube «Escucha lo que pienso»: en su capa (se toca y abre la lista), de arcilla, a la izquierda debajo de la Carpeta sin tapar nada, solo con pedidos en curso, se va con la roca de paseo y vuelve, y o la nube o el GIF.');

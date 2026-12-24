/* EL BOTÓN DE INICIO (la casita) · Juan, 24-dic-2026: «deberíamos tener siempre un botón para regresar a la pantalla de inicio…
   el mismo botón en todas las páginas, en la misma posición». Antes cada página volvía a su manera (✕, ‹, «Volver») y varias no
   tenían cómo. Sin red ni navegador:
   1. toda página de alma/*.html y health/index.html, menos las de EXENTAS, trae escrita en su HTML (no puesta por un script,
      para que no parpadee) la misma casita: mismo dibujo, mismo nombre, a alma/inicio.html;
   2. es lo primero de su encabezado (arriba a la izquierda) y hay una sola (las de VARIAS tienen un encabezado por tamaño y
      solo uno se ve a la vez);
   3. mide 44 px o más y se ve el foco (la línea CSS de abajo, idéntica en todas);
   4. ningún otro enlace fijo de la página va al inicio: el ‹ queda solo para un paso anterior propio (Volver a Reportes).
   Uso:  node .github/boton-inicio.js */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.4 12 4l8 6.4V20h-5.5v-5.6h-5V20H4z"/></svg>';
const CSS = '.sa-inicio { flex: none; min-width: 44px; min-height: 44px; } .sa-inicio:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }';
const VARIAS = { 'alma/bandeja.html': 3 };   // columna de carpetas · iPad parado · teléfono
const EXENTAS = {
  'alma/inicio.html': 'es el inicio',
  'alma/index.html': 'Alma aquí: un panel sobre otra página, se cierra ahí',
  'alma/google.html': 'paso de entrada con Google, vuelve sola a la app',
  'alma/instalar.html': 'instrucciones para quien aún no tiene a Alma',
  'alma/pagina.html': 'la abre cualquiera con su enlace, sin sesión',
  'alma/prueba.html': 'la prueba va a pantalla completa y trae su salida; sin prueba, ya dice «Volver al inicio»',
  'alma/roca.html': 'solo la roca, encima del Navegador de la app',
  'alma/base-los4.html': 'la pestaña de fondo de Los 4',
  'alma/creator-prueba.html': 'ejemplo que se ve dentro del Modo Creator',
  'alma/creator-prueba-detalle.html': 'ejemplo que se ve dentro del Modo Creator',
  'alma/kindle-bienvenida.html': 'la abre quien estrena su Kindle, sin Alma'
};
const QUE = 'Copia la casita de alma/casa.html como lo primero del encabezado (docs/GLOSARIO.md, «Botón de Inicio»).';

function revisar(f, html) {
  const err = [], casa = f.startsWith('alma/') ? 'inicio.html' : '../alma/inicio.html';
  const s = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<script\b[\s\S]*?<\/script>/g, ''), cuerpo = s.slice(Math.max(0, s.search(/<body\b/)));
  const RE = /<a\b[^>]*\bclass="[^"]*\bsa-inicio\b[^"]*"[^>]*>[\s\S]*?<\/a>/g, L = [...cuerpo.matchAll(RE)], n = VARIAS[f] || 1;
  if (L.length !== n) err.push(`${f}: tiene ${L.length} botones de Inicio escritos en su HTML y lleva ${n}. ${QUE}`);
  L.forEach((m) => {
    if (m[0].replace(/class="[^"]*"/, 'class=""') !== `<a class="" href="${casa}" aria-label="Inicio de Alma">${SVG}</a>`) err.push(`${f}: su botón de Inicio no es igual a los demás (dibujo, nombre o enlace). ${QUE}`);
    if (!/<(body|main|header|nav|div)\b[^>]*>\s*$/.test(cuerpo.slice(0, m.index))) err.push(`${f}: la casita no es lo primero de su encabezado. ${QUE}`);
  });
  if (!html.includes(CSS)) err.push(`${f}: falta la línea CSS de .sa-inicio (44 px y foco visible), igual a la de alma/casa.html.`);
  if (new RegExp('<a\\b[^>]*href="' + casa.replace(/\./g, '\\.') + '"').test(cuerpo.replace(RE, ''))) err.push(`${f}: otro enlace fijo va al inicio; deja solo la casita.`);
  return err;
}

/* Con dobles: la buena pasa y cada mala cae. */
const B = `<style>${CSS}</style><body><header><a class="redondo sa-inicio" href="inicio.html" aria-label="Inicio de Alma">${SVG}</a><h1>X</h1></header>`;
const malas = { 'sin casita': B.replace(/<a class[\s\S]*?<\/a>/, ''), 'otro dibujo': B.replace('M4 10.4', 'M5 10.4'), 'otro nombre': B.replace('Inicio de Alma', 'Volver'), 'otro enlace': B.replace('href="inicio.html"', 'href="../"'),
  'no es lo primero': B.replace('<header>', '<header><h2>Y</h2>'), 'dos': B.replace('<h1>', '<div></div>' + (B.match(/<a class[\s\S]*?<\/a>/)[0]) + '<h1>'), 'puesta por script': B.replace(/(<a class[\s\S]*?<\/a>)/, '<script>x=`$1`</script>'),
  'sin 44 px': B.replace(CSS, ''), 'otro volver': B.replace('<h1>', '<a href="inicio.html">✕</a><h1>') };
const err = [];
if (revisar('alma/z.html', B).length) err.push('la revisión no deja pasar una página buena: ' + revisar('alma/z.html', B)[0]);
Object.keys(malas).forEach((k) => { if (!revisar('alma/z.html', malas[k]).length) err.push('la revisión deja pasar una página mala: ' + k); });

const pags = fs.readdirSync(path.join(R, 'alma')).filter((f) => f.endsWith('.html')).map((f) => 'alma/' + f).concat('health/index.html');
Object.keys(EXENTAS).forEach((f) => { if (!pags.includes(f)) err.push(`${f} ya no existe: quítala de EXENTAS`); });
const van = pags.filter((f) => !EXENTAS[f]);
van.forEach((f) => err.push(...revisar(f, fs.readFileSync(path.join(R, f), 'utf8'))));
err.forEach((e) => console.log('::error::' + e));
if (!err.length) console.log(`✓ el mismo botón de Inicio en ${van.length} páginas (${Object.keys(EXENTAS).length} exentas)`);
process.exit(err.length ? 1 : 0);

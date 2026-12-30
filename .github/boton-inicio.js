/* EL BOTÓN DE INICIO (la casita) · Juan, 24-dic-2026: «deberíamos tener siempre un botón para regresar a la pantalla de inicio…
   el mismo botón en todas las páginas, en la misma posición». Antes cada página volvía a su manera (✕, ‹, «Volver») y varias no
   tenían cómo. Sin red ni navegador:
   1. toda página de alma/*.html y health/index.html, menos las de EXENTAS, trae escrita en su HTML (no puesta por un script,
      para que no parpadee) la misma casita: mismo dibujo, mismo nombre, a alma/inicio.html;
   2. es lo primero de su encabezado (arriba a la izquierda) y hay una sola (las de VARIAS tienen un encabezado por tamaño y
      solo uno se ve a la vez);
   3. mide 44 px o más y se ve el foco (la línea CSS de abajo, idéntica en todas);
   4. ningún otro enlace fijo de la página va al inicio: el ‹ queda solo para un paso anterior propio (Volver a Reportes);
   5. se queda a la vista al deslizar (Juan, 24-dic-2026): su encabezado lleva .sa-fija (pegado arriba, con la línea FIJA de
      abajo, idéntica en todas), salvo las de QUIETAS, donde el encabezado ya no se va (pantalla fija o ya sticky/fixed).
   Uso:  node .github/boton-inicio.js */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.4 12 4l8 6.4V20h-5.5v-5.6h-5V20H4z"/></svg>';
const CSS = '.sa-inicio { flex: none; min-width: 44px; min-height: 44px; } .sa-inicio:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }';
const FIJA = '.sa-fija { position: sticky; top: env(safe-area-inset-top, 0px); z-index: 20; padding-block: 6px; background: var(--sa-fondo, #FAF8F6); box-shadow: 0 calc(-1 * env(safe-area-inset-top, 0px)) 0 var(--sa-fondo, #FAF8F6); }';
/* Donde el encabezado ya no se va al deslizar (medido con 4000 px de contenido debajo, 25-dic-2026). */
const QUIETAS = {
  'alma/bandeja.html': 'pantalla fija: cada columna desplaza por dentro, bajo su encabezado',
  'alma/conversaciones.html': 'pantalla fija: la lista desplaza por dentro, bajo el encabezado',
  'alma/creador.html': 'pantalla fija del Modo creador', 'alma/director.html': 'pantalla fija del Modo creador',
  'alma/creator.html': 'pantalla fija del Modo Creator', 'alma/musica-estudio.html': 'pantalla fija del estudio', 'alma/musica-aprender.html': 'pantalla fija de Aprender',
  'alma/vivo.html': 'pantalla fija (.rv): el gráfico y la lista se mueven por dentro, bajo el encabezado',
  'alma/precios.html': 'pantalla fija (.rv), la misma pieza de vivo.html: el gráfico y la lista se mueven por dentro, bajo el encabezado',
  'alma/guia.html': 'pantalla fija: una sola pregunta a la vez, sin bajar (Decisión 239)',
  'alma/wearables.html': 'pantalla fija (la gafa y la cámara llenan la pantalla)',
  'alma/claudio.html': 'su encabezado ya es fixed', 'alma/cocina.html': 'la casita ya es fixed', 'health/index.html': 'su firma ya es fixed',
  'alma/los4.html': 'su encabezado ya es sticky', 'alma/modelo3d.html': 'su encabezado ya es sticky', 'alma/progreso.html': 'su encabezado ya es sticky',
  'alma/proyectos.html': 'su encabezado ya es sticky', 'alma/mapas.html': 'su encabezado ya es sticky'
};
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

function revisar(f, html, quieta) {
  const err = [], casa = f.startsWith('alma/') ? 'inicio.html' : '../alma/inicio.html';
  const s = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<script\b[\s\S]*?<\/script>/g, ''), cuerpo = s.slice(Math.max(0, s.search(/<body\b/)));
  const RE = /<a\b[^>]*\bclass="[^"]*\bsa-inicio\b[^"]*"[^>]*>[\s\S]*?<\/a>/g, L = [...cuerpo.matchAll(RE)], n = VARIAS[f] || 1;
  if (L.length !== n) err.push(`${f}: tiene ${L.length} botones de Inicio escritos en su HTML y lleva ${n}. ${QUE}`);
  L.forEach((m) => {
    if (m[0].replace(/class="[^"]*"/, 'class=""') !== `<a class="" href="${casa}" aria-label="Inicio de Alma">${SVG}</a>`) err.push(`${f}: su botón de Inicio no es igual a los demás (dibujo, nombre o enlace). ${QUE}`);
    const antes = cuerpo.slice(0, m.index).match(/<(body|main|header|nav|div)\b[^>]*>\s*$/);
    if (!antes) err.push(`${f}: la casita no es lo primero de su encabezado. ${QUE}`);
    else if (!quieta && !/\bclass="[^"]*\bsa-fija\b/.test(antes[0])) err.push(`${f}: la casita se va al deslizar: pon class="sa-fija" en su encabezado y la línea CSS de .sa-fija de alma/casa.html (o, si el encabezado ya no se va, anótala en QUIETAS con el porqué).`);
  });
  if (!quieta && !html.includes(FIJA)) err.push(`${f}: falta la línea CSS de .sa-fija (la casita a la vista al deslizar), igual a la de alma/casa.html.`);
  if (!html.includes(CSS)) err.push(`${f}: falta la línea CSS de .sa-inicio (44 px y foco visible), igual a la de alma/casa.html.`);
  if (new RegExp('<a\\b[^>]*href="' + casa.replace(/\./g, '\\.') + '"').test(cuerpo.replace(RE, ''))) err.push(`${f}: otro enlace fijo va al inicio; deja solo la casita.`);
  return err;
}

/* Con dobles: la buena pasa y cada mala cae. */
const B = `<style>${CSS} ${FIJA}</style><body><header class="sa-fija"><a class="redondo sa-inicio" href="inicio.html" aria-label="Inicio de Alma">${SVG}</a><h1>X</h1></header>`;
const malas = { 'sin casita': B.replace(/<a class[\s\S]*?<\/a>/, ''), 'otro dibujo': B.replace('M4 10.4', 'M5 10.4'), 'otro nombre': B.replace('Inicio de Alma', 'Volver'), 'otro enlace': B.replace('href="inicio.html"', 'href="../"'),
  'no es lo primero': B.replace('<header class="sa-fija">', '<header class="sa-fija"><h2>Y</h2>'), 'dos': B.replace('<h1>', '<div></div>' + (B.match(/<a class[\s\S]*?<\/a>/)[0]) + '<h1>'), 'puesta por script': B.replace(/(<a class[\s\S]*?<\/a>)/, '<script>x=`$1`</script>'),
  'sin 44 px': B.replace(CSS, ''), 'se va al deslizar': B.replace(' class="sa-fija"', ''), 'sin la línea fija': B.replace(FIJA, ''), 'otro volver': B.replace('<h1>', '<a href="inicio.html">✕</a><h1>') };
const err = [];
if (revisar('alma/z.html', B).length) err.push('la revisión no deja pasar una página buena: ' + revisar('alma/z.html', B)[0]);
Object.keys(malas).forEach((k) => { if (!revisar('alma/z.html', malas[k]).length) err.push('la revisión deja pasar una página mala: ' + k); });

const pags = fs.readdirSync(path.join(R, 'alma')).filter((f) => f.endsWith('.html')).map((f) => 'alma/' + f).concat('health/index.html');
Object.keys(EXENTAS).forEach((f) => { if (!pags.includes(f)) err.push(`${f} ya no existe: quítala de EXENTAS`); });
Object.keys(QUIETAS).forEach((f) => { if (!pags.includes(f) || EXENTAS[f]) err.push(`${f} ya no existe o está exenta: quítala de QUIETAS`); });
if (revisar('alma/z.html', B.replace(' class="sa-fija"', '').replace(FIJA, ''), true).length) err.push('la revisión no deja pasar una página QUIETA sin .sa-fija');
const van = pags.filter((f) => !EXENTAS[f]);
van.forEach((f) => err.push(...revisar(f, fs.readFileSync(path.join(R, f), 'utf8'), !!QUIETAS[f])));
err.forEach((e) => console.log('::error::' + e));
if (!err.length) console.log(`✓ el mismo botón de Inicio en ${van.length} páginas (${Object.keys(EXENTAS).length} exentas), a la vista al deslizar`);
process.exit(err.length ? 1 : 0);

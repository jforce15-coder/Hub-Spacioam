/* JAM STUDIO EN SU APP APARTE (Juan, 16-dic-2026: «Sí, empieza con Jam Studio como primera app aparte»; Decisión 065).
   Jam Studio (alma/musica-estudio.html) vive dentro de Alma y también es una app aparte: una Cáscara de alma-app (target
   JamStudio) abre ESTA misma página a pantalla completa y pone «JamStudioApp» en el agente del navegador. La Cáscara solo
   deja cargar lo estático del Hub (/js/, /ds/, /assets/) y las letras; nunca carga lo que es de Alma (la sesión compartida,
   el menú y la roca, las Actividades en vivo) ni Apps Script (alma-app JamStudio/JamReglas.swift, contenido). Aquí se revisa
   el lado de la página, para que un cambio de la página no rompa su app aparte sin que nadie se entere:
   1. La marca: con «JamStudioApp» en el agente, <html> queda con la clase «aparte» antes de pintar.
   2. En la app aparte no se ve lo de Alma: sin el menú ni la roca (SANav.pagina no corre), sin «Volver a Música», sin
      «Voz» (la app aparte solo pide el micrófono) y sin el lugar que se le guarda a la roca.
   3. La página funciona sin los tres archivos de Alma: cada uso pregunta antes si existe.
   4. Todo lo que la página carga es de lo que la Cáscara deja pasar. Si agregas un archivo de otro lado, la app aparte no
      lo cargaría: tráelo al Hub (/js/, /ds/ o /assets/) o agrégalo en JamReglas.contenido de alma-app y aquí.
   5. Jam Studio no pide sesión, rol ni datos del negocio para funcionar (Decisión 065).
   La parte con navegador (abre la página como la abre la Cáscara) es .github/jam-aparte-navegador.js: se corre a mano.
   node .github/jam-aparte.js [archivo.html] */
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const PAGINA = 'https://hub.spacioam.com/alma/musica-estudio.html';

/* Lo mismo que JamReglas.contenido de alma-app (gana la última que toca): lo que la Cáscara deja cargar y lo que no. */
const AGENTE = 'JamStudioApp';
const DE_ALMA = ['js/sa-sesion.js', 'js/sa-nav.js', 'js/alma-actividad.js'];
const CONTENIDO = [
  ['^https?://', false], ['^wss?://', false],
  ['^https://hub\\.spacioam\\.com/alma/musica-estudio\\.html', true],
  ['^https://hub\\.spacioam\\.com/js/', true], ['^https://hub\\.spacioam\\.com/ds/', true], ['^https://hub\\.spacioam\\.com/assets/', true],
  ['^https://fonts\\.googleapis\\.com/css2\\?', true], ['^https://fonts\\.gstatic\\.com/s/', true]
].concat(DE_ALMA.map((f) => ['^https://hub\\.spacioam\\.com/' + f.replace(/\./g, '\\.'), false]));
function carga(u) { let deja = true; CONTENIDO.forEach(([f, d]) => { if (new RegExp(f, 'i').test(u)) deja = d; }); return deja; }
module.exports = { AGENTE, DE_ALMA, CONTENIDO, carga, PAGINA };
if (require.main !== module) return;
const HTML = fs.readFileSync(process.argv[2] || path.join(RAIZ, 'alma/musica-estudio.html'), 'utf8');

// 1. La marca
const MARCA = "<script>if (/\\b" + AGENTE + "\\b/.test(navigator.userAgent)) document.documentElement.classList.add('aparte');</script>";
const iMarca = HTML.indexOf(MARCA);
ok(iMarca > 0 && iMarca < HTML.indexOf('<style>') && iMarca < HTML.indexOf('</head>'),
  'la marca de la app aparte está en el <head>, antes de los estilos: con «' + AGENTE + '» en el agente, <html> queda con la clase «aparte» (la pone la Cáscara de alma-app, JamReglas.agente)');
ok(HTML.split(AGENTE).length === 3, 'la marca «' + AGENTE + '» se lee en un solo lugar (el <head>) y lo demás mira la clase «aparte»');

// 2. Lo de Alma no se ve en la app aparte
ok(HTML.includes("<script>if (window.SANav && !document.documentElement.classList.contains('aparte')) SANav.pagina({ posFija: \"tr\", libre: false });</script>"),
  'el menú y la roca de Alma (SANav.pagina) no corren en la app aparte, y la página no se cae si sa-nav.js no cargó');
ok((HTML.match(/SANav\./g) || []).length === 1, 'SANav se usa en un solo lugar (el que pregunta por la app aparte)');
ok(/\.aparte \.volver, \.aparte #voz \{ display: none; \}/.test(HTML),
  'en la app aparte no se ven «Volver a Música» (es de Alma) ni «Voz» (pediría otro permiso: la app aparte solo pide el micrófono)');
ok(/\.aparte \.tapa, \.aparte \.est\.vert\.tel \.tapa \{ padding-right: 12px; \}/.test(HTML),
  'en la app aparte la tapa no le guarda lugar a la roca');
ok(/id="volver" href="inicio\.html#tablero-musica"/.test(HTML) && /id="voz"/.test(HTML),
  'dentro de Alma y en el navegador siguen «Volver a Música» y «Voz»');

// 3. La página funciona sin los tres archivos de Alma
const JS = HTML.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
const usosAA = JS.split('\n').filter((l) => /AlmaActividad/.test(l));
ok(usosAA.length > 0 && usosAA.every((l) => /window\.AlmaActividad/.test(l)),
  'cada uso de AlmaActividad (las Actividades en vivo de Alma) pregunta antes si existe: en la app aparte no se carga');
ok(!/\bSASesion\b|\bSAAuth\b|sa_auth|alma-client\.js|almaApi\b/.test(JS),
  'Jam Studio no usa la sesión de Alma (SASesion, sa_auth) ni su cliente: en la app aparte no existen');
ok(/window\.SAMicrofono \? SAMicrofono\.pedir/.test(JS), 'el micrófono pasa por SAMicrofono.pedir, que funciona fuera de Alma (js/sa-microfono.js)');

// 4. Todo lo que carga es de lo que la Cáscara deja pasar
const recursos = [...HTML.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"/g)].map((m) => new URL(m[1], PAGINA).href);
ok(recursos.length >= 6, 'la página nombra sus archivos (' + recursos.length + ')');
const deAlma = recursos.filter((u) => DE_ALMA.some((f) => u.split('?')[0] === 'https://hub.spacioam.com/' + f));
ok(deAlma.length === DE_ALMA.length, 'la página sigue cargando los tres archivos de Alma dentro de Alma y en el navegador (' + DE_ALMA.join(', ') + '): la Cáscara es la que no los deja pasar');
recursos.filter((u) => !deAlma.includes(u)).forEach((u) => ok(carga(u),
  u.replace('https://hub.spacioam.com/', '') + ' es de lo que la Cáscara de Jam Studio deja cargar. Si no: tráelo al Hub (/js/, /ds/, /assets/) o agrégalo en JamReglas.contenido de alma-app y en CONTENIDO de este archivo'));
deAlma.forEach((u) => ok(!carga(u), u.replace('https://hub.spacioam.com/', '').split('?')[0] + ' (de Alma) no entra en la app aparte'));
ok(carga(PAGINA) && !carga('https://script.google.com/macros/s/x/exec') && !carga('https://hub.spacioam.com/alma/inicio.html'),
  'entra la página; no entran Apps Script ni el inicio de Alma');

// 5. Sin sesión, rol ni datos del negocio
ok(!/script\.google(usercontent)?\.com|docs\.google\.com|\bfetch\(|XMLHttpRequest|new WebSocket|sendBeacon/.test(JS),
  'Jam Studio no llama a nada de la red (ni Apps Script ni hojas): todo suena y se guarda en el aparato. Si un día necesita algo, que no pida sesión, rol ni datos del negocio (Decisión 065), y agrégalo en JamReglas.contenido de alma-app');
ok(/localStorage\.setItem\(LLAVE/.test(JS), 'lo que se toca se guarda en el aparato (localStorage)');
ok(/navigator\.audioSession\.type = 'playback'/.test(JS), 'suena con el teléfono en silencio (la sesión de audio en reproducción)');

// 6. El En vivo de Jam Studio (Decisión 122 (docs/decisiones/122-en-vivo-de-jam-studio.md)) es de Alma: nunca en la app aparte (usa la sesión de Alma, Apps Script y PeerJS)
const iVivo = JS.indexOf("../js/jam-vivo.js"), iReglasV = JS.indexOf("../js/jam-vivo-reglas.js");
const cargaVivo = JS.slice(Math.max(0, JS.lastIndexOf('<script>', iVivo)), JS.indexOf('</script>', iVivo));
ok(iVivo > 0 && iReglasV > 0 && /if \(document\.documentElement\.classList\.contains\('aparte'\)\) return;/.test(cargaVivo) && /createElement\('script'\)/.test(cargaVivo),
  'js/jam-vivo.js y js/jam-vivo-reglas.js se cargan solo cuando <html> NO tiene la clase «aparte» (con createElement, después de preguntar): en la app aparte no hay En vivo');
ok(!/<script[^>]+src="[^"]*jam-vivo/.test(HTML), 'el En vivo no se carga con un <script src> fijo (correría también en la app aparte): cárgalo desde el script que pregunta por la clase «aparte»');
ok(/\.aparte \.vivo-abrir \{ display: none; \}/.test(HTML), 'en la app aparte no se ve el botón «● En vivo» (.aparte .vivo-abrir { display: none; })');

process.exit(fallo);

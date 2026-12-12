/* EL MODO ALICE EN EL INICIO (Juan, 12-dic-2026: «no quiero que se abra una nueva pantalla, sino que la pantalla de inicio se
   transforme en modo Alice… el halo de alma… azul marino oscuro… una opción para finalizar… como un morphism»; banco «Inicio
   se vuelve Modo Alice», A · La píldora se vuelve Alice). Sin navegador: revisa que la pieza esté cableada como se pactó con la
   app (alma-app ModoAlice.swift) y que use las piezas únicas (SAMov.morph, SANav.haloModo, SANav.cuadro, SANav.vozFuera).
   node .github/alice-inicio.js */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (e) { return ''; } };
const AL = leer('js/alma-alice.js'), INI = leer('alma/inicio.html'), MJS = leer('ds/movimiento.js'), NAV = leer('js/sa-nav.js'), TAB = leer('js/alma-tablero.js');
const sinComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:"'])\/\/[^\n]*/g, '$1');
const codigo = sinComentarios(AL);

/* 1 · la página lo carga y Traducción lo usa solo con la bandera de la app (si no, la pantalla de la app, como antes) */
ok(/<script src="\.\.\/js\/alma-alice\.js\?v=[^"]+"><\/script>/.test(INI), '1 · alma/inicio.html carga js/alma-alice.js');
/* lo que hace Traducción vive en la tabla del menú (HACE de js/alma-tablero.js, Decisión 047): un solo lugar para los dos menús */
ok(/alice: function \(\) \{ if \(w\.AlmaAlice && AlmaAlice\.puede\(\)\) \{ AlmaAlice\.abrir\(\); return; \} nativa\(\{ accion: "alice" \}\); \}/.test(TAB),
  '1 · Traducción transforma el inicio solo si AlmaAlice.puede() (la app mandó aliceEnLinea); si no, manda { accion: "alice" } como antes');
ok(/AlmaAlice\.bandera\(!!e\.aliceEnLinea\)/.test(INI), '1 · el «estado» de la app pasa aliceEnLinea a AlmaAlice.bandera');

/* 2 · lo pactado con la app: lo que la página manda y lo que recibe */
const ques = ['encender', 'apagar', 'pausa', 'destino', 'estado', 'lista', 'ajustes'];
ok(/accion: "alice"/.test(codigo) && ques.every((q) => new RegExp('que: "' + q + '"|dataset\\.que = "' + q + '"').test(codigo)),
  '2 · la página manda { accion: "alice", que } con ' + ques.join(', '));
ok(['estado', 'linea', 'oyendo', 'nivel'].every((t) => new RegExp('e\\.tipo === "' + t + '"').test(codigo)) && /w\.AlmaAlice = \{\s*evento: evento/.test(codigo),
  '2 · window.AlmaAlice.evento(e) entiende estado, linea, oyendo y nivel');
ok(/e\.activo && !A\.abierto && A\.enLinea\) abrir\(\{ directo: true, sinAvisar: true \}\)/.test(codigo) && /A\.abierto && \(e\.activo === false \|\| e\.estado === "apagado"\)\) cerrar\(\{ desdeApp: true \}\)/.test(codigo),
  '2 · con el modo encendido al cargar entra directo; si la app lo apaga, vuelve al inicio (sin volver a avisarle)');

/* 3 · las piezas únicas: el morph es el Motion Insignia (Web Animations), el halo es el oficial, la voz va por la roca */
ok(!/requestAnimationFrame|setInterval/.test(codigo), '3 · js/alma-alice.js no abre un bucle propio (ni requestAnimationFrame ni setInterval): el halo va en SANav.cuadro y el viaje en Web Animations');
ok(/w\.SAMov\.morph\(P, opts\)/.test(codigo) && /S\.haloModo\("alice", k\)/.test(codigo) && /S\.cuadro\(function \(t\)/.test(codigo) && /w\.SANav\.vozFuera\(/.test(codigo),
  '3 · usa SAMov.morph (el viaje), SANav.haloModo y SANav.cuadro (el halo en el bucle de la roca) y SANav.vozFuera (la voz)');
ok(!/#(13284D|0E1F3D|1B3560|2C4A80)/i.test(AL) && !/--san-halo|--halo-mas/.test(codigo), '3 · el azul marino sale de ROCA.halo.modos (roca.json): js/alma-alice.js no lo copia ni pinta otro halo');
const morph = (MJS.match(/\bmorph: function \(piezas, opts\) \{[\s\S]*?\n    \},/) || [''])[0];
ok(morph && /\.animate\(/.test(morph) && /SAMov\.acordeon\(1\)/.test(morph) && !/requestAnimationFrame|will-change|blur|backdrop/.test(morph),
  '3 · SAMov.morph (ds/movimiento.js) anima con Web Animations y el resorte del acordeón, sin bucle, will-change ni blur');
ok(/cuadro: function \(f\) \{ if \(typeof f === "function"\) \{ CU\.push\(f\); almaLoopOn\(\); \} \}/.test(NAV) && /cuadroPasos\(t\);/.test(NAV), '3 · SANav.cuadro corre en el bucle de la roca (almaLoop)');

/* 4 · una roca, un plano: nada de la capa tapa la roca (si la tapara, la roca se va a una esquina) y su toque pausa */
ok(!/al-roca|\.al-fondo\{[^}]*inset:0/.test(codigo), '4 · la capa del Modo Alice no pone nada encima de la roca (la franja para deslizar va debajo de ella)');
ok(/t\.closest\("#sa-nav-root \.san-ov \.san-rock"\)/.test(codigo) && /nativa\(\{ que: "pausa" \}\)/.test(codigo), '4 · tocar la roca manda pausa (la roca de sa-nav, tomada en captura)');

/* 5 · reducir movimiento y la vuelta exacta */
ok((codigo.match(/quieto\(\)/g) || []).length >= 2 && /--d-fast/.test(codigo), '5 · con «reducir movimiento», sin morph: un fundido corto (--d-fast)');
ok(/mn\.elegir\(i, \{ animar: false \}\)/.test(codigo) && /h\.removeAttribute\("data-alice"\)/.test(codigo) && /apagarInicio\(false, 0\)/.test(codigo),
  '5 · Terminar deja el inicio como estaba: el menú con su opción de antes, lo de la página sin animaciones encima');
process.exit(fallo);

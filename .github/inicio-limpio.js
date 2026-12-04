/* El inicio limpio (Juan, 4-dic-2026). Sin navegador: lee los archivos y, para la caída, corre los números de verdad.
   1. La apertura: primero solo el fondo; lo demás espera escondido hasta que la página está lista (fuentes, fondo, sa-nav,
      datos, física; tope 2,5 s) y entra una sola vez con la caída. Nada entra por su cuenta después (ni el drop a los 900 ms
      ni el portal gigante de la roca ni el fundido tarde de «Pregúntale a Alma» e «Iniciar llamada»).
   2. La caída con gravedad: ningún botón se pinta en su lugar antes de caer (mientras espera su turno no se ve); al tocar el
      piso se aplasta (sy ≈ 0,9, sx ≈ 1,05) y da 1 o 2 rebotes cortos; después todos orbitan un poco (un óvalo de pocos px,
      cada uno a su ritmo) y la roca flota en su lugar. Con reducir movimiento, nada de eso.
   3. Con la roca minimizada (tarjeta, tablero bento o Tu día) la barra Tablero/Pendientes se esconde y los botones redondos
      no se enciman con la roca ni con la píldora «en curso».
   4. Notificaciones vive dentro de Pendientes (una pestaña) y su número se suma al de Pendientes: sin botón suelto.
   5. Tablero y Pendientes de la barra abren al soltar el dedo (pointerup), como la burbuja de Pendientes.
   6. Bento real en el teléfono: 2 columnas; la tarjeta del GIF siempre en 1 columna, nunca la fila completa.
   node .github/inicio-limpio.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const INI = leer('alma/inicio.html'), NAV = leer('js/sa-nav.js'), FIS = leer('js/alma-fisica.js'), BEN = leer('js/alma-bento.js'), TUD = leer('js/alma-tudia.js');

/* 1 · la apertura */
ok(/<body class="[^"]*\babriendo\b[^"]*">/.test(INI) && /body\.abriendo > \*, body\.abriendo > \* \* \{ visibility: hidden !important; \}/.test(INI),
  '1 · la página empieza con solo el fondo (body.abriendo esconde todo lo demás)');
const tope = +((INI.match(/TOPE = (\d+)/) || [])[1] || 0);
ok(tope > 0 && tope <= 2500 && /falta = \{ fuentes: 1, fondo: 1, nav: 1, datos: 1, fisica: 1 \}/.test(INI), `1 · se abre cuando están fuentes, fondo, sa-nav, datos y física, o a los ${tope} ms como mucho (≤ 2500)`);
ok(/function abrir\(\) \{[\s\S]{0,120}AlmaFisica\.gravedad\(\)[\s\S]{0,200}requestAnimationFrame\(function \(\) \{ requestAnimationFrame\(function \(\) \{\s*b\.classList\.remove\("abriendo"/.test(INI),
  '1 · la caída se arma antes de mostrar (los botones ya están arriba cuando se quita abriendo)');
ok(/AlmaApertura\.marca\("fisica"\)/.test(INI) && !/AlmaFisica\.iniciar\(\{[^}]*gravedad:/.test(INI), '1 · el drop ya no sale solo a los 900 ms: lo da la apertura');
ok(!/SANav\.portal\("in"/.test(INI), '1 · sin el portal gigante de la roca al entrar al inicio');
ok(/body:is\(\.abriendo, \.abre\) #sa-nav-root \.san-ov-ui \{ transition: none !important; \}/.test(INI), '1 · «Pregúntale a Alma» e «Iniciar llamada» no hacen su propio fundido tarde: entran con todo');
ok(/@media \(prefers-reduced-motion: reduce\) \{ body\.abre > \*:not\(script\) \{ animation-duration: \.25s; \} \}/.test(INI), '1 · con reducir movimiento, solo un fundido corto');

/* 2 · la caída, el aplastón, el rebote y la órbita */
const CAE = (() => { try { return eval('(' + FIS.match(/var CAE = (\{[\s\S]*?\});/)[1] + ')'); } catch (e) { return null; } })();
const ORB = (() => { try { return eval('(' + FIS.match(/var ORBITA = (\{[\s\S]*?\});/)[1] + ')'); } catch (e) { return null; } })();
ok(CAE && ORB, '2 · los números de la caída (CAE) y de la órbita (ORBITA) están juntos en js/alma-fisica.js');
if (CAE) {
  /* la misma cuenta que paso(): cae desde CAE.alto, rebota y se aplasta */
  let f = { y: -CAE.alto, v: 0, q: 0, vq: 0, caida: true }, h = 1 / 240, golpes = [], maxq = 0;
  for (let k = 0; k < 240 * 2; k++) {
    if (f.caida) { f.v += CAE.g * h; f.y += f.v * h; if (f.y >= 0) { f.y = 0; golpes.push(f.v); f.vq += Math.min(CAE.aplasta_max, f.v * CAE.aplasta) * CAE.golpe; if (f.v > CAE.v_min) f.v = -f.v * CAE.rebote; else { f.v = 0; f.caida = false; } } }
    const aq = -CAE.aplasta_k * f.q - CAE.aplasta_c * f.vq; f.vq += aq * h; f.q += f.vq * h; maxq = Math.max(maxq, f.q);
  }
  const rebotes = golpes.length - 1, sy = 1 - maxq, sx = 1 + maxq * CAE.ancho;
  ok(rebotes >= 1 && rebotes <= 2 && CAE.rebote > 0 && CAE.rebote < .5, `2 · al llegar rebota poco (${rebotes} rebote(s), devuelve ${CAE.rebote}): material poco elástico`);
  ok(sy >= .86 && sy <= .95 && sx > 1.02 && sx < 1.08, `2 · al tocar el piso se aplasta (sy ${sy.toFixed(3)}, sx ${sx.toFixed(3)})`);
  ok(!f.caida && Math.abs(f.q) < .005, '2 · y en menos de 2 s queda quieto en su lugar');
  ok(CAE.espera * 20 <= .6, '2 · el desfase entre botones es chico (20 botones caen en menos de 0,6 s)');
}
ok(/var velo = f\.espera > 0;[^\n]*b\.el\.style\.opacity = velo \? "0" : ""/.test(FIS), '2 · ningún botón se pinta en su lugar (ni colgado en el aire) antes de empezar a caer: mientras espera no se ve');
ok(/if \(!f\.visto\) \{ f\.visto = true; if \(F\.entra && now - F\.entra < CAE\.tarde_ms/.test(FIS), '2 · lo que aparece en los primeros segundos (un botón que llega después) también entra cayendo');
ok(/sy = f\.s \* \(1 - q\)/.test(FIS) && /b\.el\.style\.scale = p\[2\]/.test(FIS) && /sx\.toFixed\(4\) \+ " " \+ sy\.toFixed\(4\)/.test(FIS), '2 · el aplastón se dibuja (scale x y)');
ok(ORB && ORB.amp > 0 && ORB.amp <= 3 && ORB.x > 0 && /f\.fx = A \* ORBITA\.x \* Math\.cos\(t \* ww \+ f\.ph\)/.test(FIS) && /\(f\.px \+ f\.fx\)\.toFixed\(2\)/.test(FIS),
  '2 · en reposo cada botón orbita un poco (un óvalo de pocos px, su propio ritmo y fase)');
ok(/if \(RM \|\| F\.corre\) return !RM;/.test(FIS), '2 · con reducir movimiento la física no corre: sin caída, rebote ni órbita');
ok(/flota: true/.test((INI.match(/SANav\.mount\(\{[^\n]*/) || [''])[0]) && /var casa = !!\(cfg && cfg\.flota\) && !AL\.on && AL\.vis && !SI\.esc;/.test(NAV) &&
  /var vivo = \(\(AL\.on && !V\.quieta\) \|\| casa\) && [^\n]*!RM;/.test(NAV) && /rocaEncaje\(aX\.x, aY\.x \+ V\.flote,/.test(NAV),
  '2 · la roca levita en su lugar del inicio (toda junta, sin cambiar de tamaño) y no con reducir movimiento');

/* 3 · la roca minimizada */
ok(/html\[data-tb="b"\]:is\(\.tv-on, \.tvb-on, \[data-roca-lugar\]:not\(\[data-roca-lugar="cc"\]\)\) \.tb-barra,\n[^\n{]*\{ opacity: 0; \}/.test(INI) &&
  /html\[data-tb="b"\]:is\(\.tv-on, \.tvb-on, \[data-roca-lugar\]:not\(\[data-roca-lugar="cc"\]\)\) \.tb-barra button,\n[^\n{]*\{ pointer-events: none; \}/.test(INI),
  '3 · con la roca minimizada (tarjeta, bento o Tu día) la barra Tablero/Pendientes se esconde');
ok(/html\.tvb-on :is\(#b-comp, #b-calle, #b-conf\) \{ opacity: 0 !important; pointer-events: none !important; \}/.test(INI), '3 · y en el teléfono los redondos que caerían encima de la roca o de la píldora también');
ok(/classList\.contains\("tvb-on"\) && g\.W < 700\) x = -1;/.test(INI), '3 · la píldora «en curso» va arriba de la roca de la esquina, nunca encima de «Pregúntale a Alma»');

/* 4 · Notificaciones dentro de Pendientes */
ok(/function notiUnida\(\) \{ return !!\(cfg && cfg\.pendientes && cfg\.notificaciones\); \}/.test(NAV) && /b\.hidden = notiUnida\(\);/.test(NAV), '4 · con Pendientes en la página no hay botón suelto de Notificaciones');
ok(/tabs\.push\(\["noti", "Notificaciones"/.test(NAV) && /function pendNoti\(l\)/.test(NAV), '4 · Notificaciones es una pestaña de Pendientes');
ok(/n = n0 \+ nn/.test(NAV), '4 · lo nuevo de Notificaciones se suma al número de Pendientes');

/* 5 · la barra abre al soltar el dedo */
ok(/function toque\(b, fn\)[\s\S]{0,600}pointerup/.test(INI) && /toque\(\$\("tb-b-tablero"\), abrir\)/.test(INI) && /toque\(\$\("tb-b-pend"\), function \(\) \{[^\n]*SANav\.pendientes\(\)/.test(INI),
  '5 · Tablero y Pendientes de la barra abren al soltar el dedo (no dependen del click que iOS pierde con botones que flotan)');

/* 6 · bento real */
ok(/\.tvb-gif \{ display: none; position: relative; min-width: 0; grid-column: span 1; grid-row: span 2; \}/.test(INI) &&
  /\.tvb-g\.dos \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/.test(INI), '6 · el tablero del teléfono es de 2 columnas y la celda del GIF ocupa 1');
ok(/"\.td\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/.test(TUD) && /"\.td>\.td-big,\.td>\.tvb-gif\{grid-column:span 1;grid-row:span 2\}"/.test(TUD), '6 · Tu día también: lo siguiente (su GIF) y el GIF de Alma en 1 de las 2 columnas');
const gifFila = [INI, TUD].join('\n').split('\n').filter((l) => /(tvb-gif|td-big)[^{\n]*\{[^}]*grid-column:\s*(1\s*\/\s*-1|span 2)/.test(l));
ok(!gifFila.length, '6 · la tarjeta del GIF nunca ocupa la fila completa' + (gifFila.length ? ': ' + gifFila[0].trim().slice(0, 100) : ''));
ok(/function celdaGif\(\) \{ return telefono\(\) && !chatAbierto\(\) \? d\.querySelector\("#sa-nav-root \.san-ov \.tvb\.on \.tvb-gif"\)/.test(BEN) &&
  /if \(!sinAcciones\) g\.appendChild\(el\("div", "tvb-gif"\)\);/.test(INI) && /sec\.appendChild\(el\("div", "tvb-gif"\)\)/.test(TUD),
  '6 · en el teléfono la ventana del GIF va dentro de su celda del bento (no flota encima de la roca)');

process.exit(fallo);

/* El inicio limpio (Juan, 4-dic-2026). Sin navegador: lee los archivos y, para la caída, corre los números de verdad.
   1. La apertura: primero solo el fondo; lo demás espera escondido hasta que la página está lista (fuentes, fondo, sa-nav,
      datos, física; tope 2,5 s) y entra una sola vez con la caída. Nada entra por su cuenta después (ni el drop a los 900 ms
      ni el portal gigante de la roca ni el fundido tarde de «Pregúntale a Alma» e «Iniciar llamada»).
   2. La caída con gravedad (su cuenta, el orden y el azar: .github/caida-con-peso.js): empieza arriba del borde de la
      pantalla (nunca desde su lugar ni desde el centro); ningún
      botón se pinta en su lugar antes de caer (mientras espera su turno no se ve); al tocar el piso se aplasta y da 1 o 2
      rebotes cortos. Dos materiales: los sólidos (chat, llamada, Tablero, Pendientes) pesan, caen más rápido y en reposo
      no levitan; los de vidrio caen más suave y levitan apenas (≤ 1,5 px), sin saltos (la fase avanza sola y los que se
      ubican junto a otro miden su lugar sin la física). La roca flota en su lugar. Con reducir movimiento, nada de eso.
   3. Con la roca minimizada (tarjeta, tablero bento o Tu día) la barra Tablero/Pendientes se esconde y los botones redondos
      no se enciman con la roca ni con la píldora «en curso».
   4. Notificaciones vive dentro de Pendientes (una pestaña), sin botón suelto; su número ya no suma al de Pendientes (Decisión 075).
   5. Tablero y Pendientes de la barra abren al soltar el dedo (pointerup), como la burbuja de Pendientes.
   6. Bento real en el teléfono: 2 columnas; la tarjeta del GIF siempre en 1 columna, nunca la fila completa.
   node .github/inicio-limpio.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const INI = leer('alma/inicio.html'), NAV = leer('js/sa-nav.js'), FIS = leer('js/alma-fisica.js'), BEN = leer('js/alma-bento.js'), TUD = leer('js/alma-tudia.js'), TAB = leer('js/alma-tablero.js');

/* 1 · la apertura */
ok(/<body class="[^"]*\babriendo\b[^"]*">/.test(INI) && /body\.abriendo > \*:not\(\.sa-destino-mensaje\), body\.abriendo > \*:not\(\.sa-destino-mensaje\) \* \{ visibility: hidden !important; \}/.test(INI),
  '1 · la página empieza con solo el fondo (body.abriendo esconde todo lo demás, menos el aviso que Juan tocó)');
const tope = +((INI.match(/TOPE = (\d+)/) || [])[1] || 0);
ok(tope > 0 && tope <= 2500 && /falta = \{ fuentes: 1, fondo: 1, nav: 1, datos: 1, fisica: 1 \}/.test(INI), `1 · se abre cuando están fuentes, fondo, sa-nav, datos y física, o a los ${tope} ms como mucho (≤ 2500)`);
ok(/function abrir\(\) \{[\s\S]{0,900}AlmaFisica\.gravedad\(\)[\s\S]{0,200}requestAnimationFrame\(function \(\) \{ requestAnimationFrame\(function \(\) \{\s*b\.classList\.remove\("abriendo"/.test(INI),
  '1 · la caída se arma antes de mostrar (los botones ya están arriba cuando se quita abriendo)');
ok(/AlmaApertura\.marca\("fisica"\)/.test(INI) && !/AlmaFisica\.iniciar\(\{[^}]*gravedad:/.test(INI), '1 · el drop ya no sale solo a los 900 ms: lo da la apertura');
ok(!/SANav\.portal\("in"/.test(INI), '1 · sin el portal gigante de la roca al entrar al inicio');
/* El arranque de la app (Decisión 105 (docs/decisiones/105-arranque-aterriza-en-la-roca.md)): el portal nativo aterriza en la roca del inicio. La página le dice dónde quedó su
   roca (centro y diámetro de la piedra, SANav.aterriza: la misma medida que SANav.tapada) en el mismo cuadro en que empieza
   su fundido, y en la app la roca no hace su propia entrada (si no, se verían dos rocas). Los tiempos son ROCA.arranque. */
ok(/b\.classList\.add\("abre"\); aterriza\(\);/.test(INI) && /var r = SANav\.aterriza && SANav\.aterriza\(\); if \(r\) webkit\.messageHandlers\.alma\.postMessage\(\{ accion: "arranque", que: "listo", roca: r \}\)/.test(INI) &&
  /SANav\.apertura\(APP \? \{ aterriza: true \} : null\)/.test(INI) && /AF\.entradaRoca && !op\.aterriza \? es : null/.test(NAV) &&
  /aterriza: function \(\) \{ return rocaAterriza\(\); \}/.test(NAV) && /RMq \? A\.quieto_ms : A\.aterriza_ms/.test(NAV) && /transition:opacity " \+ ROCA\.arranque\.cruce_ms \+ "ms/.test(NAV),
  '1 · en la app el portal aterriza en la roca del inicio: la página dice dónde quedó (centro y diámetro) al empezar su fundido y la roca no hace su propia entrada (Decisión 105)');
ok(/body:is\(\.abriendo, \.abre\) #sa-nav-root \.san-ov-ui, body:is\(\.abriendo, \.abre\) \.ajustes \{ transition: none !important; \}/.test(INI), '1 · «Pregúntale a Alma», «Iniciar llamada» y los redondos de vidrio no hacen su propio fundido tarde: entran con todo');
ok(/@media \(prefers-reduced-motion: reduce\) \{ body\.abre > \*:not\(script\):not\(\.sa-destino-mensaje\) \{ animation-duration: \.25s; \} \}/.test(INI), '1 · con reducir movimiento, solo un fundido corto');

/* 2 · la caída, el aplastón, el rebote y la órbita (Juan, 4-dic-2026: «los objetos no caen desde arriba de la pantalla,
   sino desde el centro […] Los sólidos deben tener peso […] los semitransparentes flotan, ligeramente nada más, y que no
   haga glitch») */
const num = (n) => { try { return eval('(' + FIS.match(new RegExp('var ' + n + ' = (\\{[\\s\\S]*?\\});'))[1] + ')'); } catch (e) { return null; } };
const CAE = num('CAE'), ORB = num('ORBITA'), MAT = (() => { try { return eval('(' + FIS.match(/var MATERIAL = (\{[\s\S]*?\n  \});/)[1] + ')'); } catch (e) { return null; } })();
ok(CAE && ORB && MAT && MAT.solido && MAT.vidrio, '2 · los números de la caída (CAE), de cada material (MATERIAL: solido y vidrio) y del levitar (ORBITA) están juntos en js/alma-fisica.js');
/* la cuenta de la caída (peso, aire, rebote, aplastón), el orden y el azar se revisan corriendo la física de verdad en
   .github/caida-con-peso.js; aquí, que empiece arriba de la pantalla */
if (CAE) ok(CAE.margen > 0 && /base = Math\.max\(0, b\.fondo\) \+ CAE\.margen;/.test(FIS) && /function lanzar\(f, p\) \{ f\.y = -p\.alto;/.test(FIS) &&
  /function lugar\(el\) \{ var c = w\.AlmaFisica\.caja\(el\);/.test(FIS) && !/CAE\.alto\b/.test(FIS),
  `2 · la caída empieza arriba de la pantalla: todo su alto encima del borde de arriba y ${CAE.margen} px más (nunca desde su lugar, el centro ni la roca)`);
ok(/var velo = f\.espera > 0( \|\| f\.oculto)?;[^\n]*b\.el\.style\.opacity = velo \? "0" : ""/.test(FIS), '2 · ningún botón se pinta en su lugar (ni colgado en el aire) antes de empezar a caer: mientras espera no se ve');
ok(/if \(!f\.visto\) \{ f\.visto = true; if \(F\.entra && now - F\.entra < CAE\.tarde_ms/.test(FIS), '2 · lo que aparece en los primeros segundos (un botón que llega después) también entra cayendo');
ok(/sy = f\.s \* \(1 - q\)/.test(FIS) && /b\.el\.style\.scale = p\[2\]/.test(FIS) && /sx\.toFixed\(4\) \+ " " \+ sy\.toFixed\(4\)/.test(FIS), '2 · el aplastón se dibuja (scale x y)');
/* los materiales en la página: sólidos (blancos) y vidrio (semitransparentes) */
const solidos = [[NAV, /class="san-ob" data-a="chat" data-fisica="bloque" data-material="solido"/, 'Pregúntale a Alma'], [NAV, /class="san-ob start" data-a="start" data-fisica="bloque" data-material="solido"/, 'Iniciar llamada'],
  [INI, /id="tb-b-tablero" data-fisica="bloque" data-material="solido"/, 'Tablero'], [INI, /id="tb-b-pend" data-fisica="bloque" data-material="solido"/, 'Pendientes']];
const faltan = solidos.filter((x) => !x[1].test(x[0])).map((x) => x[2]);
ok(!faltan.length, '2 · chat, llamada, Tablero y Pendientes son sólidos (data-material="solido")' + (faltan.length ? ': falta ' + faltan.join(', ') : ''));
const vidSin = (INI.match(/<button[^>]*class="ajustes[^"]*"[^>]*data-fisica="bloque"[^>]*>/g) || []).filter((t) => !/data-material="vidrio"/.test(t)).concat((NAV.match(/<button type="button" class="san-pendb[^>]*>/g) || []).filter((t) => !/data-material="vidrio"/.test(t)));
ok(!vidSin.length, '2 · los botones de vidrio (los .ajustes del inicio y las burbujas de sa-nav) dicen data-material="vidrio"' + (vidSin.length ? ': ' + vidSin[0].slice(0, 90) : ''));
ok(/function material\(el\) \{ return el\.getAttribute\("data-material"\) === "solido" \? MATERIAL\.solido : MATERIAL\.vidrio; \}/.test(FIS) && /var A = F\.amp \* M\.levita \*/.test(FIS) && MAT && MAT.solido.levita === 0,
  '2 · el sólido no levita en reposo: solo lo mueve la gravedad (MATERIAL.solido.levita = 0)');
/* el levitar del vidrio: sutil y sin saltos. La fase avanza sola (nunca t × ritmo: al entrar en reposo o con cualquier toque
   cambiaba el ritmo y todos los botones saltaban hasta 7 px en un cuadro) */
ok(/th = f\.fase = \(f\.fase \+ dt \* 6\.2832 \/ f\.T \* F\.lento\) % 6\.2832/.test(FIS) && !/t \* ww/.test(FIS) && /F\.lento \+= \(objL - F\.lento\) \* Math\.min\(1, dt \* 1\.2\)/.test(FIS),
  '2 · la fase del levitar avanza cuadro a cuadro y el ritmo cambia suave (sin saltos al entrar en reposo ni al tocar)');
if (MAT && ORB) {
  const A = MAT.vidrio.levita * ORB.reposo;
  ok(MAT.vidrio.levita > 0 && A <= 1.5 && ORB.T >= 5, `2 · el vidrio levita apenas: ${MAT.vidrio.levita} px de día, ${A.toFixed(2)} px como mucho en reposo (≤ 1,5), vueltas de ${ORB.T} a ${ORB.T + ORB.T_mas} s`);
  /* simulado a 60 cuadros por segundo, con reposo y toques de por medio: el salto más grande entre dos cuadros */
  let amp = 1, lento = 1, fase = 1.1, T = ORB.T, prev = null, peor = 0, dt = 1 / 60;
  for (let k = 0; k < 60 * 120; k++) {
    const reposo = (k > 60 * 30 && k < 60 * 70) || k > 60 * 90, objA = reposo ? ORB.reposo : 1, objL = reposo ? ORB.lento : 1;
    amp += (objA - amp) * Math.min(1, dt * 1.2); lento += (objL - lento) * Math.min(1, dt * 1.2);
    const a = amp * MAT.vidrio.levita, th = fase = (fase + dt * 6.2832 / T * lento) % 6.2832;
    const p = [a * ORB.x * Math.cos(th), a * (Math.sin(th) + .35 * Math.sin(1.9 * th + 1.1)) / 1.35];
    if (prev) peor = Math.max(peor, Math.hypot(p[0] - prev[0], p[1] - prev[1])); prev = p;
  }
  ok(peor < .25, `2 · el levitar es suave: el salto más grande entre dos cuadros es de ${peor.toFixed(3)} px (< 0,25), con reposo y toques de por medio`);
}
/* ubicar un botón junto a otro midiendo el que flota lo hacía saltar cada 1,2 s (colUbicar y confUbicar escribían left/top
   con la posición del momento): se mide su lugar sin la física (AlmaCaja → AlmaFisica.caja) */
const LUG = (INI.match(/function lugares\(\) \{[\s\S]*?\n  \}\n/) || [''])[0], CONFU = (INI.match(/function confUbicar\(\) \{[\s\S]*?\n  \}\n/) || [''])[0], MUDOU = (INI.match(/function mudoUbicar\(\) \{[\s\S]*?\n  \}\n/) || [''])[0];
ok(/caja: function \(el\)/.test(FIS) && /window\.AlmaCaja = function \(el\)/.test(INI) && LUG && CONFU && MUDOU &&
  !/\b(c|i|b|aj)\s*&&\s*\w+\.getBoundingClientRect\(\)|var r = b\.getBoundingClientRect\(\)/.test(LUG) && /AlmaCaja\(c\)/.test(CONFU) && /AlmaCaja\(c\)/.test(MUDOU) && /function visible\(c\) \{ var r = AlmaCaja\(c\);/.test(INI),
  '2 · los botones que se ubican junto a otros (Compañero, Carpeta, Navegador, Conferencia, Modo calle, Silencio) miden su lugar sin la física: no saltan');
ok(/antes\.forEach\(function \(fn\) \{ try \{ fn\(\); \} catch \(e\) \{\} \}\);\s*(\/\*[\s\S]{0,600}?\*\/\s*)?try \{ if \(!\(window\.SANav && SANav\.apertura && SANav\.apertura\((APP \? \{ aterriza: true \} : null)?\)\)\) \{ if \(window\.AlmaFisica\) AlmaFisica\.gravedad\(\); \}/.test(INI) && /AlmaApertura\.antes\(colUbicar\)/.test(INI) && /AlmaApertura\.antes\(confUbicar\)/.test(INI),
  '2 · antes de caer, cada botón ya está en su lugar (nunca cae en la esquina y salta después)');
ok(/if \(RM \|\| F\.corre\) return !RM;/.test(FIS), '2 · con reducir movimiento la física no corre: sin caída, rebote ni levitación');
/* Juan, 7-dic-2026: en su lugar del inicio la roca se queda quieta, lista para usarse (antes levitaba con cfg.flota).
   Decisión 015 (docs/decisiones/015-inicio-quieto.md); lo demás de la quietud lo revisa .github/alma-tranquila.js (7). */
ok(!/flota: true/.test((INI.match(/SANav\.mount\(\{[^\n]*/) || [''])[0]) && !/cfg\.flota/.test(NAV) &&
  /var vivo = AL\.on && !V\.quieta && [^\n]*!RM;/.test(NAV) && /rocaEncaje\(aX\.x, aY\.x \+ V\.flote,/.test(NAV),
  '2 · la roca no levita en su lugar del inicio: solo flota en la conversación (y no con reducir movimiento). Si alguien vuelve a pedir flota en el inicio, mira la Decisión 015');

/* 3 · la roca minimizada */
ok(/html\[data-tb="b"\]:is\(\.tv-on, \.tvb-on, \[data-roca-lugar\]:not\(\[data-roca-lugar="cc"\]\)\) \.tb-barra,\n[^\n{]*\{ opacity: 0; \}/.test(INI) &&
  /html\[data-tb="b"\]:is\(\.tv-on, \.tvb-on, \[data-roca-lugar\]:not\(\[data-roca-lugar="cc"\]\)\) \.tb-barra button,\n[^\n{]*\{ pointer-events: none; \}/.test(INI),
  '3 · con la roca minimizada (tarjeta, bento o Tu día) la barra Tablero/Pendientes se esconde');
ok(/\n  html\.tvb-on :is\(#comp-ind, #b-calle, #b-conf\) \{ opacity: 0 !important; pointer-events: none !important; \}/.test(INI), '3 · y los redondos que caerían encima de la roca o de la píldora también, en todos los tamaños (Decisión 030)');
ok(/classList\.contains\("tvb-on"\)\) x = -1;/.test(INI), '3 · la píldora «en curso» va arriba de la roca de la esquina, nunca encima de «Pregúntale a Alma» (en todos los tamaños)');

/* 4 · Notificaciones dentro de Pendientes */
ok(/function notiUnida\(\) \{ return !!\(cfg && cfg\.pendientes && cfg\.notificaciones\); \}/.test(NAV) && /b\.hidden = notiUnida\(\);/.test(NAV), '4 · con Pendientes en la página no hay botón suelto de Notificaciones');
ok(/pvJuntar\(D, un \? notiTodas\(\) : \[\]/.test(NAV) && /leer: un,/.test(NAV) && !/function (pendPestanas|pendNoti)\(/.test(NAV), '4 · lo de Notificaciones vive dentro del Centro de mando (Temas y Tareas), sin una pestaña ni una lista aparte (Decisión 199)');
ok(/n = pendNumero\(\)/.test(NAV) && !/n = n0 \+ nn/.test(NAV), '4 · el número de Pendientes es solo lo que espera a Juan; lo nuevo de Notificaciones ya no suma (Decisión 075)');

/* 5 · la barra abre al soltar el dedo */
ok(/function toque\(b, fn\)[\s\S]{0,600}pointerup/.test(INI) && /function boton\(\) \{ return d\.getElementById\("tb-b-tablero"\); \}/.test(TAB) && /toque\(boton\(\), abrir\)/.test(TAB) && /toque\(\$\("tb-b-pend"\), function \(\) \{[^\n]*SANav\.pendientes\(\)/.test(INI),
  '5 · Tablero y Pendientes de la barra abren al soltar el dedo (no dependen del click que iOS pierde con botones que flotan)');

/* 6 · bento real */
ok(/\.tvb-gif \{ display: none; position: relative; min-width: 0; grid-column: span 1; grid-row: span 2; \}/.test(INI) &&
  /\.tvb-g\.dos \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/.test(INI), '6 · el tablero del teléfono es de 2 columnas y la celda del GIF ocupa 1');
ok(/"\.td\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/.test(TUD) && /"\.td>\.td-big,\.td>\.tvb-gif\{grid-column:span 1;grid-row:span 2\}"/.test(TUD), '6 · Tu día también: lo siguiente (su GIF) y el GIF de Alma en 1 de las 2 columnas');
const gifFila = [INI, TUD].join('\n').split('\n').filter((l) => /(tvb-gif|td-big)[^{\n]*\{[^}]*grid-column:\s*(1\s*\/\s*-1|span 2)/.test(l));
ok(!gifFila.length, '6 · la tarjeta del GIF nunca ocupa la fila completa' + (gifFila.length ? ': ' + gifFila[0].trim().slice(0, 100) : ''));
ok(/function celdaGif\(\) \{ return telefono\(\) && !chatAbierto\(\) \? d\.querySelector\("#sa-nav-root \.san-ov \.tvb\.on \.tvb-gif(, #sa-nav-root \.san-ov \.bvm\.on \.tvb-gif)?"\)/.test(BEN) &&
  /if \(!sinAcciones\) g\.appendChild\(el\("div", "tvb-gif"\)\);/.test(INI) && /sec\.appendChild\(el\("div", "tvb-gif"\)\)/.test(TUD),
  '6 · en el teléfono la ventana del GIF va dentro de su celda del bento (no flota encima de la roca)');

process.exit(fallo);

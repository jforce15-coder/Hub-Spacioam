/* Chat de voz (Juan eligió C · Píldora y burbujas, 17-dic-2026; prueba pjmxs2ugpw668). Sin navegador:
   1. Las reglas (js/alma-chatvoz.js, AlmaChatVoz.reglas): lo que llega de la llamada se limpia (sin [marcas] ni «…»), el
      tema sale de la tarjeta, la isla dice conectando/pausa, lo que Alma hace o el estado (nunca el tema), el eco de lo que escribiste no se
      pinta dos veces, el último turno llena la pantalla, Alma va abajo a la derecha (encima del teclado) y el chat de voz se
      ve solo con la llamada a la vista (no con el chat escrito, minimizada ni hojas).
   2. El freno por pedido (el scroll de Shorts): el hilo con scroll-snap-type y mandatory, cada turno con scroll-snap-align
      start y scroll-snap-stop always; con «reducir movimiento», sin freno.
   3. Una sola fuente para la piel: las burbujas, el velo y las nubes salen de AlmaPiensa.piel (js/alma-piensa.js); el chat
      de voz no copia sus colores. Y una sola roca: no dibuja otra (usa SANav.escena).
   4. alma/inicio.html lo carga después de Escucha lo que pienso y del bento, le pasa los avisos de la llamada
      (AlmaChatVoz.envolver en vozNativa().start) y, mientras manda, la tarjeta del tema va a sus burbujas ricas y no al
      tablero ni al bento vivo.
   5. Voz y texto son UNA pantalla (Decisión 230; antes, dos con las mismas piezas, Decisión 135): no hay otra capa, ni otro
      hilo, ni otra burbuja, ni otro cuadro; lo que cambia es el modo de la cabeza y de la píldora. Colgar la deja en texto
      (SANav.chatAccion «colgar» → colgarAlChat → almaChat(true)) y el hilo no se borra al llamar ni al colgar.
      Que se vean iguales (los estilos ya calculados) lo mide .github/chat-unico-navegador.js.
   6. La isla dice lo que Alma hace de verdad: la frase sale de la herramienta que usa (la que corre, o la que el Hub dice que usa
      la secretaria en ESTE pedido y hace poco); si no se sabe, «Trabajando en eso…». Cada frase cabe y no lleva datos, cada
      herramienta de la tabla existe en el Hub, y la voz de la página y la de la app avisan por la misma puerta.
   Decisión 230 (docs/decisiones/230-un-solo-chat.md)
   node .github/chat-voz.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const CV = leer('js/alma-chatvoz.js'), PIENSA = leer('js/alma-piensa.js'), INICIO = leer('alma/inicio.html');

/* el módulo en una caja: sin DOM (solo se cargan sus reglas y sus estilos) */
const MARCA = { velo: 'VELO_X', burbuja: 'BURBUJA_X', claro: 'CLARO_X', claroLiviano: 'LIVIANO_X', yo: 'YO_X', cabeza: 'CABEZA_X', punto: 'PUNTO_X', texto: 'TEXTO_X', cursor: 'CURSOR_X', nube: 'NUBE_X' };
const ctx = { window: { matchMedia: () => ({ matches: false }), addEventListener() {}, AlmaPiensa: { piel: MARCA } }, document: {}, setTimeout, clearTimeout, Date, Math, JSON, String, Number, Object, Array, RegExp };
ctx.window.window = ctx.window; vm.createContext(ctx); vm.runInContext(CV, ctx);
const A = ctx.window.AlmaChatVoz, G = A && A.reglas;
ok(!!(A && G), '0 · js/alma-chatvoz.js carga y da AlmaChatVoz.reglas');
if (!G) process.exit(1);

/* 1 · las reglas */
ok(G.limpio('[risa] Claro,  aquí está.') === 'Claro, aquí está.' && G.limpio('…') === '' && G.limpio(' . . ') === '' && G.limpio(null) === '', '1 · lo que llega de la llamada se limpia: sin [marcas] ni la señal de silencio «…»');
const t = G.tema({ tipo: 'reserva', titulo: 'Lucía F.', sub: 'Casa Olivo 2B · jue 18 a dom 21' });
ok(t && t.titulo === 'Lucía F.' && t.corto === 'Reserva · Lucía F.' && t.sub.indexOf('Casa Olivo') === 0 && G.tema(null) === null && G.tema({}) === null, '1 · el tema sale de la tarjeta: título y línea');
ok(G.pildora('Conectando…', 'Leyendo mensajes…') === 'Conectando…' && G.pildora('En pausa', 'Leyendo mensajes…') === 'En pausa' && G.pildora('Alma habla', 'Leyendo mensajes…') === 'Leyendo mensajes…' && G.pildora('Te escucho', '') === 'Te escucho' && G.pildora('', '') === 'En llamada',
  '1 · la isla: conectando y en pausa mandan; si no, lo que Alma hace; si no hace nada, lo que pasa');
ok(G.fijo(t, 'alma', true).titulo === 'Reserva · Lucía F.' && G.fijo(t).sub === t.sub && G.fijo(null, 'alma', true).titulo === 'Llamada con Alma' && G.fijo(null, 'claudio', true).titulo === 'Llamada con Claudio' && G.fijo(null, 'alma', false).titulo === 'Chat con Alma', '1 · el Tema fijo: de qué hablan; antes del primer tema, con quién');
ok(G.late('Alma habla') && G.late('Claudio habla') && G.late('Conectando…') && G.late('Buscando la reserva…') && !G.late('Te escucho'), '1 · el pulso late cuando Alma o Claudio hablan, trabajan o se conecta');
ok(G.alto(700) === 636 && G.alto(100) === 200, '1 · el último turno llena el hilo (menos un respiro): lo viejo sube y se esconde');
ok(G.duracion('') === 1400 && G.duracion('x'.repeat(50)) === 3100 && G.duracion('x'.repeat(900)) === 12000, '1 · Alma se escribe al ritmo de su voz (62 ms por letra, de 1,4 a 12 s)');
const g = G.roca(390, 844, 74, 34, 12), gt = G.roca(390, 844, 74, 34 + 300, 12);
ok(Math.abs(g.x * 390 - (390 - 12 - 37)) < .5 && Math.abs(g.y * 844 - (844 - 34 - 12 - 37)) < .5 && gt.y < g.y && g.s === 74, '1 · Alma va abajo a la derecha, entera dentro del área segura, y sube con el teclado');
ok(G.aLaVista('san-ov on escena', true) && !G.aLaVista('san-ov on escena', false) && !G.aLaVista('san-ov on escena chat', true) && !G.aLaVista('san-ov on escena min', true) &&
  !G.aLaVista('san-ov on pend', true) && !G.aLaVista('san-ov escena', true) && !G.aLaVista('san-ov on escena quieta', true),
  '1 · se ve solo con la llamada a la vista: no con el chat escrito, minimizada, Pendientes ni sin llamada');

ok(G.colgo('san-ov on escena quieta', 4000) && G.colgo('san-ov escena', 4000) && !G.colgo('san-ov on escena quieta', 600) && !G.colgo('san-ov on escena', 4000) && !G.colgo('san-ov on escena min', 4000),
  '1 · si la página cuelga (la roca quieta en su escena), el chat de voz termina; no en el arranque ni minimizada');
ok(!G.colgo('san-ov escena', 4000, true) && !G.colgo('san-ov on escena quieta', 4000, true) && G.colgo('san-ov escena', 4000, false) && /REGLAS\.colgo\(o\.className, Date\.now\(\) - S\.desde, llamadaViva\(\)\)/.test(CV),
  '1 · con la llamada viva en la isla (Decisión 059) el chat de voz no termina: al volver sigue ahí');

ok(G.dice({}, 'Alma habla', false) === 'Alma habla' && G.dice({ estado: 'Alma habla · en silencio' }, 'Alma habla') === 'Alma habla · en silencio' && G.dice({ silencio: true }, 'Te escucho') === 'En llamada · en silencio' &&
  G.dice({}, 'Te escucho', true) === 'Micrófono en silencio' && G.dice({ estado: 'Conectando…' }, '') === 'Conectando…', '1 · lo que pasa en la llamada se dice igual si empezó en el inicio o desde el chat');
ok(G.pildora('Alma habla · en silencio', '') === 'Alma habla · en silencio' && G.pildora('Micrófono en silencio', '') === 'Micrófono en silencio', '1 · el silencio se sigue diciendo');
ok(G.hablando(true, {}) && G.hablando(false, { llamada: true }) && !G.hablando(false, {}) && !G.hablando(false, null), '1 · en voz: la llamada que se vio empezar o la que dice sa-nav dentro del chat');

/* 2 · el freno por pedido: los tramos se miden sobre los mensajes de SAChat, sin tocarlos */
const css = A.estilos();
const regla = (sel) => { const m = css.match(new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}')); return m ? m[1] : ''; };
const HILO = '#sa-nav-root .san-chat.cvt .san-msgs';
ok(/scroll-snap-type:y mandatory/.test(regla(HILO)), '2 · el hilo frena por pedido: scroll-snap-type y mandatory');
ok(/scroll-snap-align:start/.test(regla('.cv-freno')) && /scroll-snap-stop:always/.test(regla('.cv-freno')), '2 · cada tramo (cada pedido) se detiene: scroll-snap-align start y scroll-snap-stop always');
ok(css.split('\n').some((l) => l.indexOf('@media (prefers-reduced-motion:reduce){') === 0 && l.indexOf(HILO + '{scroll-snap-type:none}') > 0), '2 · con «reducir movimiento», sin freno ni animaciones');
ok(/^scroll-snap-type:none$/.test(regla(HILO + ':has(:is(input,textarea,select):focus)')), '2 · escribiendo en una tarjeta del hilo el freno espera: si no, devuelve el hilo a la medida vieja y el campo queda debajo del teclado');
const tr = G.tramos([{ y: 40, a: 60 }, { yo: true, y: 110, a: 50 }, { y: 170, a: 80 }, { yo: true, y: 260, a: 50 }, { yo: true, y: 320, a: 50 }, { y: 380, a: 100 }], 700);
ok(tr.tramos.map((x) => x.y).join() === '40,110,260' && tr.tramos[1].a === 150 && tr.hueco === G.alto(700) - (480 - 260) && tr.tramos[2].a === G.alto(700), '2 · un tramo por pedido (los tuyos seguidos son uno), lo de antes aparte, y el último llena la pantalla del hilo');
ok(G.tramos([], 700).tramos.length === 0 && G.tramos([{ y: 40, a: 60 }], 700).hueco === 0 && G.tramos([{ yo: true, y: 40, a: 900 }], 700).hueco === 0, '2 · sin pedidos, o con uno más alto que la pantalla, no sobra espacio');
ok(/::after\{[^}]*height:var\(--cv-hueco/.test(css), '2 · ese espacio lo pone el hilo (--cv-hueco)');

/* 3 · una sola fuente para la piel, una sola roca */
ok(['VELO_X', 'BURBUJA_X', 'LIVIANO_X', 'YO_X', 'CABEZA_X', 'PUNTO_X', 'TEXTO_X', 'CURSOR_X', 'NUBE_X'].every((k) => css.indexOf(k) >= 0), '3 · las burbujas, el velo y las nubes salen de AlmaPiensa.piel (js/alma-piensa.js)');
const COPIAS = ['rgba(250,248,246,.8)', 'rgba(250,248,246,.9)', 'rgba(62,63,63,.82)', 'rgba(60,42,44,.28)', 'rgba(255,250,246,.55)'];
ok(COPIAS.every((c) => CV.indexOf(c) < 0), '3 · el chat de voz no copia los colores de Escucha lo que pienso');
ok(/var PIEL = \{/.test(PIENSA) && /piel: PIEL/.test(PIENSA) && /"\.ap-b\{[^"]*" \+ PIEL\.burbuja/.test(PIENSA) && /"\.ap-velo\{position:absolute;inset:0;" \+ PIEL\.velo/.test(PIENSA),
  '3 · Escucha lo que pienso usa su misma piel (PIEL) y la da (AlmaPiensa.piel)');
ok(!/piedraHTML|data-roca-quieta|class=\\?"san-rock|<svg[^>]*roca/i.test(CV) && /SANav\.escena\(/.test(CV), '3 · una sola roca: el chat de voz no dibuja otra; pone la de siempre con SANav.escena');

/* 4 · alma/inicio.html */
const iP = INICIO.indexOf('js/alma-piensa.js'), iB = INICIO.indexOf('js/alma-bento.js'), iC = INICIO.indexOf('js/alma-chatvoz.js');
ok(iC > 0 && iC > iP && iC > iB, '4 · el inicio carga js/alma-chatvoz.js después de Escucha lo que pienso y del bento');
ok(/start: function \(h(?:, op)?\) \{[\s\S]{0,400}if \(window\.AlmaChatVoz\) h = AlmaChatVoz\.envolver\(h\);[\s\S]{0,80}if \(!VN\.soporta\) return web\.start\(h(?:, op)?\);/.test(INICIO),
  '4 · los avisos de la llamada (la de la app y la de la página) llegan al chat de voz: AlmaChatVoz.envolver en vozNativa().start');
ok(/addMsg\(v, "u", v\); chatPensando\(true\);[\s\S]{0,200}AL\.ses\.sendText\(v\)/.test(leer('js/sa-nav.js')) && !/createElement\("form"\)|el\("form"/.test(CV), '4 · lo que escribes en voz entra a la misma llamada por el cuadro de siempre (chatEnviar → sendText); no hay otro formulario');
ok(/if \(e\.tipo !== "tarjeta"\) return;[\s\S]{0,200}if \(chatVoz\(e\.tarjeta\)\) return;/.test(INICIO) && /function chatVoz\(t\) \{ return !!\(t && window\.AlmaChatVoz && AlmaChatVoz\.manda\(\) && AlmaChatVoz\.tarjeta\(t\)\); \}/.test(INICIO),
  '4 · mientras el chat de voz manda, la tarjeta del tema va a sus burbujas ricas y no al tablero');
ok(/addEventListener\("sa-voz-tarjeta"[\s\S]{0,300}AlmaChatVoz\.manda\(\)\) return;/.test(INICIO), '4 · tampoco el bento vivo de la llamada de la página (sa-voz-tarjeta)');
ok(/AlmaBento\.piezas\(t, r\)/.test(CV) && /piezas: function \(t, r\) \{ return t \? piezasTema\(t, r \|\| \{\}\) : null; \}/.test(leer('js/alma-bento.js')), '4 · las burbujas ricas son las piezas del bento (AlmaBento.piezas), una por una');

/* 5 · el chat escrito es la réplica (Decisión 135) */
const NAV = leer('js/sa-nav.js');
const baja = new Function((NAV.match(/function mcapBaja\(c, fila, aire\) \{[\s\S]*?\n  \}/) || [''])[0] + '\nreturn typeof mcapBaja === "function" ? mcapBaja : function () {};')(), CAJA = { left: 16, right: 374, top: 62, alto: 64 };
ok(baja(CAJA, [{ left: 159, right: 171, top: 79, bottom: 91 }, { left: 334, right: 374, top: 65, bottom: 106 }], 14) === 58 && baja(CAJA, [], 14) === 0 && baja(CAJA, [{ left: 380, right: 420, top: 65, bottom: 106 }], 14) === 0,
  '5 · minimizada, la caja de lo que dice Alma baja justo debajo de Los 4 y Ajustes; sin fila o sin tocarla, se queda en su lugar');
ok(/if \(AL\.esc && AL\.min && !AL\.on\) \{ AL\.escO = o \|\| null;[^\n]*return \{/.test(NAV) && /enLlamada: function \(\) \{ return enLlamada\(\); \}/.test(NAV) && /function almaOpen\(\)[\s\S]{0,400}classList\.remove\("chat", "quieta"\)/.test(NAV),
  '5 · minimizada, un cambio de lugar de la página no trae otra Alma grande al centro, y al volver el inicio no queda «quieto» a media llamada');
const P = A.piezas || {};
ok(['fondo', 'cabeza', 'pildora', 'modo'].every((k) => typeof P[k] === 'function'), '5 · AlmaChatVoz.piezas da fondo, cabeza, píldora y modo');
const una = (re) => (CV.match(re) || []).length === 1;
ok(una(/function fondo\(/g) && una(/function cabeza\(/g) && una(/function pildora\(/g) && una(/function vestir\(/g), '5 · cada pieza se define una sola vez');
ok(!/cv-hilo\b(?!-tema)|cv-turno|"cv-in"|"cv-b[ "]|"cv"\)|function (hilo|burbuja|burbujaPieza|sembrar|construir)\(/.test(CV), '5 · no hay otra capa, otro hilo ni otra burbuja para la voz: el hilo es el de SAChat (.san-msgs)');
ok(una(/enviarHTML\("cv-env"/g) && una(/class="cv-pb cv-mic"/g) && una(/class="cv-redondo cv-colgar"/g) && una(/class="cv-pt"/g), '5 · Enviar, el micrófono, colgar y la píldora de la cabeza están en un solo lugar (la píldora y la cabeza)');
ok((CV.match(/[= ]cabeza\("texto"\)/g) || []).length === 1 && (CV.match(/pildora\("texto", campo\)/g) || []).length === 1 && /fondo\(\), c\.firstChild/.test(CV), '5 · la pantalla se viste una sola vez (vestir); la voz no arma otra');
ok(/ponModo\(S\.cab, k\.modo\); ponModo\(S\.pil, k\.modo\);/.test(CV) && !/data-modo='(llamada|texto)'[^"\n]*(san-msgs|sa-chat-burbuja|san-pie)/.test(css), '5 · de voz a texto solo cambia el modo de la cabeza y la píldora: ninguna regla del hilo, la burbuja o el pie depende del modo');
const cab = G.cabezaChat;
ok(!!cab && cab({ llamada: true, estado: 'Alma habla' }).modo === 'llamada' && cab({ llamada: true, estado: 'Alma habla' }).late && cab({}).modo === 'texto' && cab({ escribe: true }).texto === 'Alma · Escribiendo…', '5 · la cabeza del chat cambia de modo en la misma pantalla (texto ⇄ llamada)');
ok(/function colgar\(\) \{\s*if \(!accion\("colgar"\)\)/.test(CV) && /w\.SANav\.chatAccion\(n, ancla\)/.test(CV) && /colgar: function \(\) \{ if \(AL\.chat\) \{ if \(!AL\.sesTok\) return false; chatColgar\(\); return true; \} return colgarAlChat\(\); \}/.test(NAV) && /function colgarAlChat\(\) \{[\s\S]{0,300}chatColgar\(\);[\s\S]{0,80}almaChat\(true\);/.test(NAV),
  '5 · colgar (en la llamada del inicio o en el chat) lleva al chat escrito');
const cuerpo = (n) => (NAV.match(new RegExp('function ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}')) || [''])[0];
const caminos = ['almaOpen', 'almaMini', 'escActivar'].map(cuerpo);
ok(caminos.every((c) => c && /empezarLlamada\(\)/.test(c)) && !/chatVaciar/.test(NAV), '5 · los tres caminos a la voz (almaOpen, almaMini, escActivar) usan empezarLlamada y nada vacía el hilo del chat (no existe chatVaciar)');
ok(!/vaciar|innerHTML/.test(cuerpo('empezarLlamada')), '5 · empezarLlamada solo limpia los subtítulos, nunca el hilo');
ok(!/chatUltimos/.test(CV) && /S\.base = msgs/.test(CV), '5 · un solo hilo: la llamada no copia los últimos turnos, sigue en el mismo');
ok(/\.san-chat\.cvt:not\(\.cv-ve\) \.cv-nube\{animation:none\}/.test(css) && /visibility:hidden;pointer-events:none/.test(regla('#sa-nav-root .san-chat.cvt')), '5 · con la pantalla cerrada (sin .cv-ve) no se ve, no se toca y las nubes no gastan');
ok(/function llamadaCierra\(\)/.test(NAV) && /function almaEnd\(remote\) \{\n    llamadaCierra\(\);/.test(NAV) && /llamadaCierra\(\); chatColgar\(\)/.test(NAV), '5 · almaEnd y colgarAlChat cierran la llamada con el mismo llamadaCierra');
ok(/sa-chat-estado/.test(NAV) && /addEventListener\("sa-chat-estado"/.test(CV), '5 · el estado del chat (llamada, Escribiendo, silencio) llega a las piezas por «sa-chat-estado»');

ok(G.renglon(true, 65000) === 'En llamada · 1:05' && G.renglon(true, 0) === 'En llamada · 0:00' && G.renglon(true, null) === 'En llamada' && G.renglon(false, 5000) === 'Por escrito', '1 · su renglón chico: cuánto lleva la llamada, y sin inventarlo si no la vio empezar');

/* 6 · la isla dice lo que Alma hace de verdad */
const NOSE = 'Trabajando en eso…', T0 = 1e6, sec = [{ n: 'secretaria', t: T0 }];
ok(G.hace([], null, T0) === '' && G.hace([{ n: 'lookup_reservation', t: T0 }], null, T0 + 100) === 'Buscando la reserva…', '6 · sin herramienta no dice nada; con una, su frase');
ok(G.hace(sec, null, T0 + 500) === NOSE && G.hace(sec, { n: 'ver_conversacion', t: T0 + 2000 }, T0 + 3000) === 'Leyendo mensajes…', '6 · con la secretaria: «Trabajando en eso…» hasta que el Hub dice cuál usa');
ok(G.hace(sec, { n: 'ver_conversacion', t: T0 - 5000 }, T0 + 500) === NOSE, '6 · lo del pedido anterior no se cuenta como de este');
ok(G.hace(sec, { n: 'ver_conversacion', t: T0 + 1000 }, T0 + 14000) === NOSE, '6 · lo que usó hace más de 12 s ya no se dice: está en otra cosa');
ok(G.hace([{ n: 'herramienta_nueva', t: T0 }], null, T0) === NOSE && G.hace(sec, { n: 'herramienta_nueva', t: T0 + 100 }, T0 + 200) === NOSE, '6 · una herramienta que no conoce: «Trabajando en eso…», nunca su nombre');
ok(G.hace(sec, null, T0 + 61000) === '', '6 · una que nunca contestó sale sola al minuto');
ok(G.haciendo('skip_turn') === '' && G.haciendo('mostrar_gif') === '' && G.haciendo('nivel_weebo') === '' && G.hace(sec, { n: 'mostrar_gif', t: T0 + 100 }, T0 + 200) === NOSE, '6 · lo que no es trabajo (callar, un GIF) no se cuenta');
{ const i0 = CV.indexOf('HACE = ['), tabla = CV.slice(i0, CV.indexOf('\n  ];', i0)), filas = [...tabla.matchAll(/\[\/\^\(?([^/]*?)\)?\$\/, "([^"]*)"\]/g)].map((m) => [m[1].split('|'), m[2]]);
  const hub = fs.readdirSync(path.join(R, 'apps-script')).filter((f) => /\.js$/.test(f)).map((f) => leer('apps-script/' + f)).join('\n');
  const frases = filas.filter((f) => f[1]), nombres = [].concat(...frases.map((f) => f[0])), faltan = nombres.filter((n) => !hub.includes("'" + n + "'"));
  ok(frases.length >= 20 && frases.every((f) => /^\p{Lu}\p{Ll}+ndo?\b[^\d]*…$/u.test(f[1]) && f[1].length <= 24 && f[1].replace('…', '').split(' ').every((p) => p.length <= 12)), '6 · cada frase dice una acción, cabe en la isla y no lleva cifras (' + frases.length + ')');
  ok(!faltan.length, '6 · cada herramienta de la tabla existe en el Hub' + (faltan.length ? ': sobran ' + faltan.join(', ') : ''));
  ok(new Set(nombres).size === nombres.length && nombres.every((n) => G.haciendo(n) === frases.find((f) => f[0].includes(n))[1]), '6 · ninguna herramienta está en dos frases'); }
{ const VOZ = leer('js/alma-voz.js');
  ok(/onAgentToolRequest: function \(r\) \{[^\n]*avisoHerr\(r, true\)/.test(VOZ) && /onAgentToolResponse: function \(r\) \{[^\n]*avisoHerr\(r\)/.test(VOZ) && /onInterruption: function \(\) \{[^\n]*avisoHerr\(\)/.test(VOZ) && /e\.tipo === "herramienta"[^\n]*"sa-voz-herramienta"/.test(INICIO) && /addEventListener\("sa-voz-herramienta"/.test(CV),
    '6 · la voz de la página y la de la app avisan por la misma puerta (sa-voz-herramienta)'); }
ok(!/S\.tema/.test((CV.match(/estado: REGLAS\.pildora\([^\n]*/) || ['S.tema'])[0]), '6 · el tema (que puede llevar un nombre) nunca va en la isla');
ok(/\.cv-fijo b\{font:[^}]*var\(--letra-alma/.test(css) && !/Valky/.test(CV), '6 · el título usa la letra de los títulos (--letra-alma), no una escrita a mano');
process.exit(fallo);

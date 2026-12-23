/* Un solo armazón para toda prueba de Alma › Pruebas (Juan, 5-dic-2026: «está demasiado pequeña la visualización del mock. Ni
   siquiera se pueden percibir los detalles», «en todas las pruebas debemos usar este diseño; lo único que va a cambiar es el
   archivo a mostrar y las opciones», «seleccionar una opción necesita un botón adicional»; 10-dic-2026: «el micrófono y el
   iconito de texto ya no lo vamos a tener en la parte de arriba, sino que va a aparecer como una opción»). Sin navegador; la parte del navegador es .github/armazon-prueba-navegador.js (la corren los bots al unir).
   Revisa en js/sa-prueba.js:
     1. DISEÑO: una sola función dibuja una prueba (armazon) y abrir y ver pasan por ella; no vuelven los dibujos viejos
        (pintarSolo, pintarBanco, pintarVer, verVisual) y ninguna otra página pide la prueba visual para dibujarla aparte;
     2. TAMAÑO: el escenario mide en 390 × 844 al menos el 60 % del alto (PROTO.telefono, nunca menos de PROTO.minimo px) y
        en 820 × 1180 la mitad del ancho o más (PROTO.lado es lo que queda para el guion); nada más le cambia la altura;
     3. MICRÓFONO: ya NO está en la barra de arriba (Juan, 10-dic-2026); vive en la barra píldora (pildora: «Otra» de cada
        pregunta y «Anotar un ajuste») y en pantalla completa, y ninguna regla lo esconde; MIENTRAS GRABA se
        ve que graba (Juan, 5-dic-2026: «algún indicador que se perciba que está grabando… las mismas propiedades que el botón
        roca»): suena el inicio de Alma, se mueve con la voz con la gelatina de la roca (SANav.gelatina, no una copia) y el
        ícono pasa del micrófono al cuadrado de detener; nada de barras de nivel ni parpadeo;
     4. ELEGIR: tocar una píldora solo la muestra (también en el banco); solo «Elegir» (confirmar) manda api.elegir y «Deshacer»
        manda la opción vacía; las píldoras y la tira envuelven, nunca se cortan; una pregunta y su pestaña del banco son una;
     5. EL BANCO se reúsa: el archivo va tal cual con su adaptador, que esconde su cabecera, su dock y su «Comenta».
     7. TU VERSIÓN («Otra», Juan, 10-dic-2026): cada pregunta trae «Otra · Tu versión» después de las letras; abre la barra
        píldora (la misma pieza que «Anotar un ajuste»); mandar texto la elige (confirmar con opcion OTRA) y el audio va por la
        cola sin pérdidas de las notas de voz (NV); el Hub la guarda como elección «otra» y UNA función (pruebaParaSesion_)
        decide si avisa a la sesión de Claude (quien_espera «sesión», sin cambiar el estado), usada por los tres caminos.
     6. DESLIZAR PARA REGRESAR (Juan, 7-dic-2026: «A», solo desde la barra de arriba; y «C», como en Mi): sap-top sale y la
        de pantalla completa vuelve; la prueba sigue al dedo y deslizaBaja cierra con un cuarto de pantalla o un tirón, más
        hacia abajo que de lado; los botones de la barra siguen siendo toques y nada más de la prueba cierra al deslizar.
   node .github/armazon-prueba.js */
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m, hacer) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + (hacer ? ' → ' + hacer : '')); fallo = 1; } };
const UI = fs.readFileSync(path.join(RAIZ, 'js', 'sa-prueba.js'), 'utf8');
const cuerpo = nombre => { const i = UI.indexOf('function ' + nombre + '('); if (i < 0) return ''; let n = 0, j = UI.indexOf('{', i); for (let k = j; k < UI.length; k++) { if (UI[k] === '{') n++; else if (UI[k] === '}' && --n === 0) return UI.slice(i, k + 1); } return ''; };
const USAR = 'dibuja la prueba dentro de armazon() de js/sa-prueba.js (cada prueba solo aporta su archivo, su aparato y sus opciones)';

/* 1 · Diseño: un solo armazón */
ok((UI.match(/function armazon\(/g) || []).length === 1 && (UI.match(/= armazon\(/g) || []).length === 1, '1 · una sola función dibuja la prueba (armazon) y se llama una vez', USAR);
ok(/ver: function \(p, api\) \{ return abrir\(p, api, true\); \}/.test(UI) && /var A = armazon\(/.test(cuerpo('abrir')), '1 · SAPrueba.abrir y SAPrueba.ver pasan por el mismo armazón', USAR);
const viejos = ['pintarSolo', 'pintarBanco', 'pintarVer', 'verVisual'].filter(f => UI.indexOf('function ' + f + '(') >= 0).concat(['"sap-bn"', '"sap-pg"', '"sap-vis"'].filter(c => UI.indexOf(c) >= 0));
ok(!viejos.length, '1 · no vuelven los dibujos viejos de la prueba (' + (viejos.join(', ') || 'ninguno') + ')', USAR);
const otros = [];
const recorrer = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const f = path.join(d, e.name); if (e.isDirectory()) { if (!/^(node_modules|\.git|apps-script|pruebas|docs)$/.test(e.name)) recorrer(f); } else if (/\.(js|html)$/.test(e.name)) otros.push(f); });
['js', 'alma'].forEach(d => recorrer(path.join(RAIZ, d)));
const aparte = otros.filter(f => !/sa-prueba\.js$|alma-client\.js$/.test(f)).filter(f => { const t = fs.readFileSync(f, 'utf8'); return /\.pruebaVisual\(/.test(t) && !/SAPrueba\.(abrir|ver)\(/.test(t); });
ok(!aparte.length, '1 · ninguna otra página pide la prueba visual para dibujarla aparte (' + (aparte.map(f => path.relative(RAIZ, f)).join(', ') || 'ninguna') + ')', USAR);

/* 2 · Tamaño */
let PROTO = null; try { PROTO = Function('return ' + (UI.match(/var PROTO = (\{[^}]*\});/) || [])[1])(); } catch (e) { PROTO = null; }
ok(PROTO && PROTO.telefono >= 0.6 && PROTO.minimo >= 320, '2 · en el teléfono el escenario mide al menos el 60 % del alto (PROTO.telefono = ' + (PROTO && PROTO.telefono) + ', mínimo ' + (PROTO && PROTO.minimo) + ' px)', 'sube PROTO.telefono a 0.6 o más');
ok(PROTO && Math.max(PROTO.minimo, 844 * PROTO.telefono) / 844 >= 0.6, '2 · en 390 × 844 el prototipo mide ' + (PROTO ? Math.round(Math.max(PROTO.minimo, 844 * PROTO.telefono)) : '?') + ' px de alto (60 % o más)', 'sube PROTO.telefono');
const ipad = PROTO ? (820 - 2 * 16 - 18 - PROTO.lado) / 820 : 0;
ok(PROTO && ipad >= 0.5, '2 · en 820 × 1180 el prototipo ocupa el ' + Math.round(ipad * 100) + ' % del ancho (la mitad o más) con el guion al lado (PROTO.lado = ' + (PROTO && PROTO.lado) + ' px)', 'baja PROTO.lado');
ok(/"\.sap-esc\{flex:none;position:relative;height:" \+ Math\.round\(PROTO\.telefono \* 100\) \+ "vh;height:" \+ Math\.round\(PROTO\.telefono \* 100\) \+ "dvh;min-height:" \+ PROTO\.minimo \+ "px/.test(UI) && /grid-template-columns:minmax\(0,1fr\) " \+ PROTO\.lado \+ "px/.test(UI), '2 · la altura del escenario y el ancho del guion salen de PROTO (no de un número suelto)', 'usa PROTO en el CSS de .sap-esc y del iPad');
const alturas = (UI.match(/\.sap-esc\{[^}]*\bheight:[^}]*\}/g) || []).filter(r => !/height:" \+ Math\.round\(PROTO|height:auto/.test(r));
ok(!alturas.length, '2 · ninguna otra regla le cambia la altura al escenario (' + (alturas.join(' · ') || 'ninguna') + ')', 'quita esa regla; el tamaño se cambia en PROTO');
ok(/f\.style\.cssText = "width:" \+ a\.w \+ "px;height:" \+ a\.h \+ "px;transform:scale\(" \+ s \+ "\)"/.test(UI) && /Math\.min\(\(W - 2 \* a\.b\) \/ a\.w, \(H - 2 \* a\.b\) \/ a\.h\)/.test(UI), '2 · una pantalla sola va en el marco de su aparato, a su tamaño real y escalada para llenar el escenario');

/* 3 · Micrófono: en la barra píldora, ya no arriba (Juan, 10-dic-2026: «va a aparecer como una opción») */
const arm = cuerpo('armazon'), pil = cuerpo('pildora');
ok(!/boton\(acc, "sap-mic"/.test(arm) && !/\bA\.mic\b/.test(UI), '3 · arriba ya no hay micrófono (Juan, 10-dic-2026: «ya no lo vamos a tener en la parte de arriba»)', 'no pongas el micrófono en la barra de arriba (acc): va en la barra píldora, pildora()');
ok(/"sap-chat"/.test(pil) && /mic\.innerHTML = micIco\(20\)/.test(pil) && /op\.grabar\(\)/.test(pil) && /op\.mandar\(/.test(pil), '3 · la barra píldora (pildora) trae el campo, el micrófono y mandar', 'arma la barra en pildora() de js/sa-prueba.js; no copies otra');
ok(/pildora\(\{/.test(cuerpo('pintarChat')) && !/createElement\("textarea"\)|el\("textarea"\)/.test(cuerpo('pintarChat')), '3 · «Anotar un ajuste» usa la misma barra píldora (una prueba sin preguntas sigue teniendo su nota)', 'en pintarChat() usa pildora({ … })');
ok(/boton\(fb, "sap-mic"/.test(arm), '3 · el micrófono también está en pantalla completa');
const esconde = (UI.match(/\.sap-(mic|acc|top)[^{"]*\{[^}]*(display:\s*none|visibility:\s*hidden|opacity:\s*0[;}])/g) || []);
ok(!esconde.length, '3 · ninguna regla esconde el micrófono ni la barra de arriba (' + (esconde.join(' · ') || 'ninguna') + ')', 'el micrófono no se esconde: ni por foco, ni por teclado, ni por herramienta, ni por tamaño');
const grab = cuerpo('grabar'), vivo = cuerpo('micVivo');
ok(/sonido\("alma-inicio"\)/.test(grab) && /micVivo\(flujo, ctx\)/.test(grab) && /micQuieto\(\)/.test(grab), '3 · al grabar suena el inicio de Alma y el micrófono queda vivo; al terminar vuelve a quieto', 'en grabar(): sonido("alma-inicio"), micVivo(flujo, ctx) al empezar y micQuieto() al parar');
ok(/w\.SANav\.gelatina\(\)/.test(vivo) && /gel\.paso\(t, nivel\)/.test(vivo) && /b\.style\.scale = /.test(vivo) && /micPara\(true\)/.test(vivo), '3 · mientras graba se mueve con la voz con la gelatina de la roca (SANav.gelatina) y pasa al cuadrado', 'usa SANav.gelatina() en micVivo(); no inventes otro movimiento');
ok(/function micIco\(/.test(UI) && /cls === "sap-mic" \? micIco\(21\)/.test(UI) && /mic\.innerHTML = micIco\(20\)/.test(UI) && /parar: '<rect/.test(UI), '3 · los micrófonos (barra píldora y pantalla completa) tienen el micrófono y el cuadrado de detener', 'dibuja el ícono con micIco()');
const nav = fs.readFileSync(path.join(RAIZ, 'js', 'sa-nav.js'), 'utf8');
ok(/function jStep\(t, lv\) \{ jPaso\(J, t, lv\); \}/.test(nav) && /gelatina: function \(\) \{/.test(nav) && /jPaso\(g, /.test(nav), '3 · la gelatina del micrófono es la de la roca (una sola fórmula: jPaso en js/sa-nav.js)', 'no copies la fórmula: SANav.gelatina usa jPaso');
const barras = (UI.match(/\.sap-mic[^{"]*\{[^}]*animation:/g) || []).concat(/createAnalyser[\s\S]{0,400}style\.height/.test(UI) ? ['barras de nivel'] : []);
ok(!barras.length, '3 · el micrófono no parpadea ni dibuja barras de nivel (' + (barras.join(' · ') || 'nada') + ')', 'se mueve con la gelatina (style.scale), no con una animación fija ni barras');
const nota = cuerpo('guardarNota');
ok(/proyecto_id: S\.prueba\.proyecto_id \|\| ""/.test(nota) && /prueba_id: String\(S\.prueba\.id/.test(nota) && /donde: contexto\(\)/.test(nota), '3 · la nota va con su proyecto o, sin proyecto, con el id de la prueba, y con lo que estaba viendo');

/* 4 · Elegir: tocar solo muestra */
const ops = cuerpo('pintarOpciones'), conf = cuerpo('confirmar'), oir = cuerpo('montarPagina');
ok(ops && !/api\.elegir/.test(ops) && /confirmar\(gr, o\.k, bE\)/.test(ops) && /confirmar\(gr, "", bD\)/.test(ops) && /"Deshacer"/.test(ops), '4 · tocar una opción solo la muestra; «Elegir» y «Deshacer» son botones aparte', 'la píldora solo llama S.pagina.elegir (mostrar); api.elegir va solo en confirmar()');
ok(/Object\.assign\(pv \? \{ prueba_id: S\.prueba\.id, grupo: g, opcion: k \} : \{ proyecto_id: S\.prueba\.proyecto_id, grupo: g, opcion: k \}, extra\)/.test(conf) && /elegirGuardar\(cuerpo, /.test(conf) && (UI.match(/= elegirGuardar\(cuerpo, /g) || []).length === 1 && (UI.match(/api\.elegir\(/g) || []).length === 1 && /api\.elegir\(cuerpo\)/.test(cuerpo('elegirGuardar')), '4 · solo confirmar() manda la elección al registro (o, en un prototipo solo, con su id pv:), por elegirGuardar (la cola sin pérdidas)', 'toda elección, también tu versión escrita, pasa por confirmar() → elegirGuardar()');
ok(oir && !/confirmar\(|api\.elegir/.test(oir), '4 · lo que se toca dentro del banco solo se muestra (no se manda)');

const regla = sel => (UI.match(new RegExp('"\\' + sel + '\\{[^"]*"')) || [''])[0];
ok(/flex-wrap:wrap/.test(regla('.sap-ops')) && !/overflow-x/.test(regla('.sap-ops')) && /white-space:normal/.test(regla('.sap-op')), '4 · las píldoras envuelven: ninguna queda cortada a la derecha (Juan, 5-dic-2026: solo se veía la A)', 'deja .sap-ops con flex-wrap:wrap y .sap-op con white-space:normal; nada de overflow-x');
ok(/display:grid/.test(regla('.sap-tira')) && !/overflow-x/.test(regla('.sap-tira')), '4 · la tira de herramientas no se corta: si no caben, va otra fila', 'deja .sap-tira en grid con auto-fill; nada de overflow-x');
ok(/function parear\(/.test(UI) && /S\.parTab\[i\] != null\) return;/.test(cuerpo('lista')) && /function sincronizar\(/.test(UI), '4 · una pregunta del guion y la pestaña del banco que la muestra son una sola herramienta, y tocar B la muestra en el prototipo', 'usa parear() y sincronizar() de js/sa-prueba.js');

/* 7 · Tu versión («Otra»): en cada pregunta, la barra píldora, mandar ES elegir y el audio por la cola sin pérdidas */
{
  const grab = cuerpo('grabar'), nvl = cuerpo('notaVozLista');
  ok(/var OTRA = "otra";/.test(UI) && /"Otra · "/.test(ops) && /"Tu versión"/.test(ops) && /S\.ver\[g\] = OTRA/.test(ops), '7 · cada pregunta trae «Otra · Tu versión» después de las letras (Juan, 10-dic-2026)', 'agrega «Otra» en pintarOpciones() con su clave OTRA');
  ok(/pildora\(\{ ph: "Escribe o narra tu versión"/.test(ops) && /confirmar\(gr, OTRA, env, \{ texto: t \}\)/.test(ops) && /grabar\(gr\)/.test(ops), '7 · «Otra» abre la barra píldora «Escribe o narra tu versión»: mandar texto la elige y el micrófono la narra', 'en pintarOpciones(): pildora({ ph: "Escribe o narra tu versión", mandar → confirmar(gr, OTRA, env, { texto: t }), grabar → grabar(gr) })');
  ok(/dest\.otra = gr\.grupo/.test(grab) && /notaVoz\(dest, b64, mime\)/.test(grab) && /o\.otra/.test(nvl), '7 · tu versión narrada va por la misma cola sin pérdidas de las notas de voz (NV: reintentos y cid), no por un envío aparte', 'en grabar(gr): dest.otra = gr.grupo y notaVoz(); nada de api.elegir con audio');
  const PG = fs.readFileSync(path.join(RAIZ, 'apps-script', 'pruebaguiada.js'), 'utf8'), PH = fs.readFileSync(path.join(RAIZ, 'apps-script', 'pruebahistorial.js'), 'utf8');
  const cu = (T, n) => { const i = T.indexOf('function ' + n + '('); if (i < 0) return ''; let k = 0, j = T.indexOf('{', i); for (let x = j; x < T.length; x++) { if (T[x] === '{') k++; else if (T[x] === '}' && --k === 0) return T.slice(i, x + 1); } return ''; };
  ok(/b\.otra \? pruebaElegir_\(adm, Object\.assign\(\{\}, b, \{ grupo: String\(b\.otra\), opcion: PRUEBA_OTRA_ \}\)\)/.test(cu(PG, 'pruebaNota_')) && /pruebaAdjuntoTexto_\(/.test(cu(PG, 'pruebaElegir_')) && /pruebaAdjuntoTexto_\(/.test(cu(PG, 'pruebaNotaGuardar_')),
    '7 · el Hub guarda tu versión como elección «otra», con el audio en Drive y su texto por la misma regla que una nota (pruebaAdjuntoTexto_)', 'apps-script/pruebaguiada.js: pruebaNota_ → pruebaElegir_ con b.otra');
  const avisan = [[PG, 'pruebaElegir_'], [PG, 'pruebaNotaGuardar_'], [PH, 'pvAlProyecto_']].filter(([T, n]) => /pruebaParaSesion_\(m, a?j?\); microGuardar_\(m\)/.test(cu(T, n)));
  const otros = (PG + PH).replace(cu(PG, 'pruebaParaSesion_'), '').match(/quien_espera = 'sesi[oó]n'/g) || [];
  ok(avisan.length === 3 && !otros.length && /m\.quien_espera = 'sesión'/.test(cu(PG, 'pruebaParaSesion_')) && !/m\.estado\s*=/.test(cu(PG, 'pruebaParaSesion_')) && /regPersonal_\(/.test(cu(PG, 'pruebaParaSesion_')),
    '7 · UNA función (pruebaParaSesion_) le avisa a la sesión desde los tres caminos (elegir, nota, prototipo solo), sin cambiar el estado y sin datos personales (' + avisan.map(x => x[1]).join(', ') + ')', 'llama pruebaParaSesion_(m, a) antes de microGuardar_(m); no pongas quien_espera «sesión» en otro lado');
}

/* 5 · El banco se reúsa */
ok(/f\.srcdoc = conAdaptador\(r\.html\)/.test(UI) && /main\.banco>\.cab,main\.banco>\.dock[^"]*main\.banco>\.comenta/.test(UI), '5 · el archivo va tal cual con su adaptador, que esconde su cabecera, su dock y su «Comenta»');
ok(/tipo !== "alma-armazon"/.test(cuerpo('adaptador')) && /m\.tipo === "alma-armazon"\) \{ delBanco\(m\)/.test(UI) && /svgDe\(/.test(UI) && !/innerHTML = [^;]*\bm\./.test(UI), '5 · el adaptador habla solo con postMessage y el armazón dibuja su ícono con lista blanca (nada de su HTML entra)');
const ini = fs.readFileSync(path.join(RAIZ, 'alma', 'inicio.html'), 'utf8'), v = (ini.match(/js\/sa-prueba\.js\?v=([\w-]+)/) || [])[1] || '';
ok(/armazon/.test(v), '5 · inicio.html carga la versión del armazón (sa-prueba.js?v=…-armazon…)', 'sube el ?v= de js/sa-prueba.js en alma/inicio.html');


/* 6 · Deslizar hacia abajo para regresar, solo desde la barra de arriba (A), siguiendo al dedo como en Mi (C) */
{
  const f = cuerpo('deslizaBaja'), m = UI.match(/var DESLIZA = \{ parte: ([\d.]+), tiron: ([\d.]+), min: (\d+), ms: (\d+) \}/) || [];
  const D = { parte: +m[1], tiron: +m[2], min: +m[3], ms: +m[4] }, H = 844;
  const baja = f ? new Function('DESLIZA', f + '; return deslizaBaja;')(D) : null;
  ok(!!baja && D.parte >= 0.15 && D.parte <= 0.4 && D.tiron >= 0.3 && D.tiron <= 1.2 && D.min >= 10 && D.min <= 60 &&
    baja(H * D.parte, 0, 0, H) && !baja(H * D.parte - 1, 0, 0, H) && baja(50, 5, D.tiron + .1, H) && !baja(D.min - 1, 0, 2, H) &&
    !baja(H * .5, H * .6, 0, H) && !baja(-200, 0, -2, H) && !baja(40, 0, 0.1, H),
    '6 · deslizaBaja: cierra con ' + Math.round(D.parte * 100) + ' % de la pantalla o un tirón de ' + D.tiron + ' px/ms (' + D.min + ' px mínimo); de lado, hacia arriba o poquito y lento no', 'js/sa-prueba.js');
  const usos = UI.match(/deslizarCierra\(\w+, root, function/g) || [];
  ok(usos.length === 2 && /deslizarCierra\(top, root, function \(\) \{ salir\(\); \}, \{ asoma: asoma \}\)/.test(UI) && /deslizarCierra\(fb, root, function \(\) \{ completa\(false\); \}, \{ vuelve: true, asoma: asoma \}\)/.test(UI),
    '6 · solo las dos barras de arriba escuchan el deslizar y mueven la prueba (sap-top sale; la de pantalla completa vuelve); nada más cierra al deslizar (B no)', 'usa deslizarCierra solo en la barra de arriba');
  const dc = cuerpo('deslizarCierra');
  ok(/closest\("button,a,input,\[role=button\]"\)\) \{ p = null; return; \}/.test(dc), '6 · en la barra, los botones siguen siendo toques (Atrás, la píldora, Listo)');
  ok(/pointermove/.test(dc) && /translateY\(/.test(dc) && /prefers-reduced-motion/.test(dc) && /regresa\(\)/.test(dc), '6 · C: la prueba sigue al dedo, regresa a su lugar si no cierra, y con «reducir movimiento» no se mueve');
}

/* 7 · Pruebas v2 (Juan, 16-dic-2026): solo dos pestañas, Instrucciones (los pasos que Alma narra, nunca el «Debería») y
   Ajustes (todas las pestañas del banco juntas); las decisiones pegadas debajo del prototipo; tocarlo lo agranda */
const li = cuerpo('lista'), ni = cuerpo('narrarInstr'), pd = cuerpo('pintarDec'), pi = cuerpo('pintarInstr');
ok(/t: "Instrucciones"/.test(li) && /t: "Ajustes"/.test(li) && (li.match(/L\.push\(/g) || []).length === 2, '7 · la tira tiene solo «Instrucciones» y «Ajustes»', 'no agregues pestañas en lista(): lo del banco va junto en Ajustes (pintarBOps)');
ok(ni && !/deberia/i.test(ni) && /"Paso " \+ \(k \+ 1\)/.test(ni) && /narrar\(/.test(ni) && /marcarDice\(k\)/.test(ni), '7 · Alma narra «Paso 1», «Paso 2»… con lo que haces (nunca el «Debería») y resalta el que dice', 'usa narrarInstr()');
ok(/botonVoz\(\)/.test(pi) && /"sap-callar"/.test(cuerpo('botonVoz')) && /if \(S\.callado\)/.test(cuerpo('hablar')), '7 · un botón calla a Alma (o la vuelve a escuchar) y se recuerda', 'usa botonVoz() y S.callado');
ok(/pintarOpciones\(gr\)/.test(pd) && /A\.dec/.test(pd) && !/pintarOpciones\(/.test(cuerpo('pintarPanel')), '7 · las decisiones van pegadas debajo del prototipo (A.dec), no en una pestaña', 'pinta las tarjetas con pintarDec()');
ok(/m\.que === "toque"\) \{ if \([^)]*\) plegar\(true\)/.test(UI) && /manda\(\{ que: "toque" \}\)/.test(cuerpo('adaptador')) && /if \(S\.min\) plegar\(false\)/.test(UI), '7 · tocar el prototipo lo agranda (los Ajustes se minimizan) y tocarlos los abre', 'usa plegar()');
ok(PROTO && PROTO.ajustes > 0.3 && PROTO.ajustes < 0.5 && /height:" \+ Math\.round\(PROTO\.ajustes \* 100\) \+ "dvh/.test(UI), '7 · Instrucciones y Ajustes ocupan un poco menos de la mitad (PROTO.ajustes = ' + (PROTO && PROTO.ajustes) + ')', 'deja PROTO.ajustes entre 0.3 y 0.5');

if (fallo) process.exit(1);
console.log('Armazón de las pruebas: OK.');

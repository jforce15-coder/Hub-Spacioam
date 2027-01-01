/* La física de los botones y los bloques (Juan, 4-dic-2026: «las mismas propiedades que le acabamos de poner a los bloques
   del dashboard tienen que tener los botones de la pantalla de inicio. Exactamente los mismos»). Un solo archivo para el
   inicio del teléfono, el tablero del iPad y el escritorio. Cada elemento con data-fisica («bloque» o «pieza»; las piezas
   se mueven menos) es un cuerpo:
     · material (data-material, Juan, 4-dic-2026): «solido» (chat, llamada, Tablero, Pendientes: blancos) pesa, cae más
       rápido, rebota poco y en reposo no levita; «vidrio» (los semitransparentes, y lo que no lo dice) es liviano, cae
       más suave (el aire lo frena) y en reposo levita apenas (MATERIAL, abajo);
     · flotar: el vidrio sube y baja muy poco (~1 px), cada uno a su ritmo (su fase, que avanza sola: nunca salta);
     · peso: al apretarlo se hunde un poco y rebota;
     · levitar: si lo dejas apretado se eleva; al soltarlo cae con gravedad y rebota hasta quedarse quieto;
     · gravedad: AlmaFisica.gravedad() los deja caer desde arriba de la pantalla (encima del borde de arriba, nunca desde
       su lugar ni desde la roca), con orden y azar (planear, abajo), cada uno según su peso, y rebotan (la entrada). Un
       toque mientras cae lo asienta al instante en su lugar;
     · reposo: sin toques por reposo_s, flotan un poco más y más despacio; un toque los despierta;
     · empujar: si la roca pasa cerca (o.obstaculo() → { x, y, r, fuera }), se apartan con un empujón suave y vuelven con
       resorte. Nunca uno encima de otro: si al apartarse dos se tocarían, se separan entre ellos.
     · los menús (Juan, 12-dic-2026: «Alma siempre debe empujarlos… se ven rígidos pero son blandos, como un líquido duro»):
       data-fisica="menu" es un cuerpo que no cae en la entrada, no levita, no se hunde al tocarlo (el menú tiene su propio
       toque) y la roca nunca lo agarra; data-fisica-grupo="<nombre>" junta varios elementos en UN objeto (la barra de
       arriba: su vidrio, la hora, el saludo y sus botones redondos). Cuando la roca de paseo pasa o sube, el menú (o el
       grupo entero) se aparta de ella con el material líquido duro (MATERIAL.liquido): lo que haga falta para no tocarla,
       medido con su rectángulo (no con un círculo: es largo), se aplasta un poco del lado del golpe, se ladea si lo
       empuja de una punta y vuelve con un rebote amortiguado. Mientras está fuera de su lugar va debajo de la roca
       (capaVuelo). Lo que está dentro de un menú (los botones del menú de abajo) viaja con él: no se aparta solo.
       Decisión 040 (docs/decisiones/040-alma-empuja-los-menus.md)
     · al paso de Alma (Juan, 18-dic-2026: la isla líquida, las barras squishy y «que donde vaya pasando Alma, su entorno
       vaya reaccionando»): cada pieza dice su material (data-al-paso="blando|agua|sigue"; los botones, data-material) y
       aquí, y solo aquí, la orilla que toca la roca se hunde (MATERIAL.blando, MATERIAL.agua, TOCA; tocaPaso y tocaPinta).
       Decisión 132 (docs/decisiones/132-alma-y-su-entorno.md)
   Usa las propiedades translate, rotate y scale (no transform): se suma a lo que ya mueve la página sin pisarlo.
   Con «reducir movimiento» no corre. AlmaFisica.iniciar({ selector, obstaculo, reposo_s, gravedad }) una vez;
   AlmaFisica.estado() → { cuerpos, empujados, reposo }. Lo que entra por el selector sin data-fisica (p. ej. los
   satélites de la órbita) es una pieza. AlmaFisica.caja(el) → dónde está en su lugar, sin lo que le suma la física
   (para ubicar un botón junto a otro: medir el que flota con getBoundingClientRect lo haría saltar cada vez).
   Para que la roca agarre cosas (las escenas de la siesta):
     · AlmaFisica.cuerpos() → [{ el, id, rect, casa: { x, y } (su centro sin lo que le sumamos), agarrado }];
     · AlmaFisica.agarrar(el) lo suelta de su resorte: sigue al punto que le digas, sin rebote;
     · AlmaFisica.llevar(el, x, y, { ms, arco, lado }) → Promise: lo lleva (agarrado) a ese punto de la pantalla en ms, con
       un arco de arco px hacia arriba y, con lado, que se abre lado px hacia un lado (+ derecha, − izquierda: el destello
       que Alma manda a la isla, AlmaIslaReglas.archivar, nunca va en línea recta; Decisión 062 (docs/decisiones/062-los-4-viven-en-la-isla.md));
     · AlmaFisica.mover(el, x, y) lo lleva ya a ese punto (agarrado; cuadro por cuadro, como la mano de la roca);
     · AlmaFisica.sacudir(px) un golpe en el piso: todos saltan px y caen con rebote (los agarrados no);
     · AlmaFisica.soltar(el, { volver: true, ms }) lo suelta: con volver, regresa a su lugar levitando (ms) con el mismo
       resorte y al llegar cae y rebota; con volver: false se queda donde lo dejaron (su nueva casa, hasta recargar).
   Mientras uno va agarrado los demás le abren paso: nunca se enciman dos cuerpos.
   Para las escenas juguetonas de la apertura (js/sa-nav.js, ROCA.apertura):
     · AlmaFisica.gravedad({ menos: [el] }) deja caer a todos menos esos: se quedan en su lugar, escondidos, hasta que la
       escena los mueve (mover);
     · AlmaFisica.mover(el, x, y, { ya: true }) lo pone ahí sin viajar (la primera vez que la escena lo saca);
     · AlmaFisica.pose(el, { rot (grados), sx, tiembla (grados, a 13 Hz), fija }) su giro y su ancho extra: fija lo sostiene;
       sin fija, el giro vuelve a 0 con un resorte (un bamboleo);
     · AlmaFisica.golpe(el, k) el aplastón de un choque (como al caer); AlmaFisica.soltar(el, { cae: true }) cae desde donde
       está a su lugar con su peso y rebota; { salto: px } un saltito y a su lugar; { giro: grados/s } sale girando; { ya:
       true } a su lugar exacto, ya.
   El Ritmo de Alma (SANav.rocaRitmo, la única que lo calcula): lo que cae en la entrada o lo que suelta una escena va con el
   reloj de la roca (su paso de tiempo × k): a la base de 0,6 cae más lento y CAE.tope_s se alarga con él. Lo que haces con
   el dedo (apretar, levitar) va a tiempo real.
   La capa de vuelo (Juan, 4-dic-2026: «el botón roca siempre está visible en todas las pantallas»): lo que vuela (cae en la
   entrada, va agarrado, vuelve a su lugar o se aparta de la roca) pasa siempre por debajo de la roca, nunca por delante. Su
   capa (lo que se apila: el ancestro fijo más de afuera) baja a SANav.capa().vuelo mientras vuela y vuelve a la suya al
   quedarse quieto (capaVuelo); lo de la escena de la roca (sa-nav) ya va debajo de la piedra por el orden del DOM. Un toque
   donde va cayendo lo asienta aunque otra capa lo tape, y un toque en el fondo encima de algo quieto de una capa bajada
   (un anillo de la órbita mientras otro vuela) le llega a eso (reenvio; Juan, 8-dic-2026). */
(function (w, d) {
  "use strict";
  if (w.AlmaFisica) return;
  var RM = !!(w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches);
  /* Los números de la caída y de la órbita (Juan, 4-dic-2026: «al caer y llegar a su posición, un pequeño rebote, no
     demasiado porque no es un material demasiado elástico […] y la suficiente compresión […] Luego todos se quedan
     orbitando levemente, sutilmente, con movimiento estilo Weebo»; y «hoy por hoy están cayendo exactamente todos a la
     misma velocidad […] algunos tienen más peso, otros tienen menos […] que primero no caigan todos exactamente al mismo
     tiempo. Y después que haya un factor de randomness»). Más rígido que la gelatina de la roca (ROCA.gelatina).
     La cuenta de verdad, con el paso de tiempo real (dt), nunca una fórmula fija por duración:
       aceleración = g − (arrastre / masa) · v · |v|   →   velocidad terminal = √(g · masa / arrastre)
     El pesado casi no siente el aire (llega antes y más rápido); el liviano llega a su velocidad terminal y baja planeando.
     Todo en px de una pantalla de pantalla_ref px de alto: en otra pantalla g, el aire, el rebote y v_min se escalan con
     su alto, así la caída (y su rebote) dura lo mismo en el iPhone y en el iPad.
     Lo común a todos (CAE):
     · g: la gravedad (px/s²); margen: cuántos px arriba del borde de arriba de la pantalla empieza cada uno (todo su alto
       afuera); tarde_ms: lo que aparece hasta ese tiempo después de la entrada también entra cayendo;
     · el orden (planear): orden «roca» = sale primero lo más cerca de la roca y luego hacia afuera («arriba» = de arriba
       abajo); escalon_s: del primero al último; y el azar de cada apertura (semilla nueva cada vez): azar_s (± en su
       salida), azar_alto (px de más arriba), deriva (px de lado al salir, se cierra al llegar); hueco_s: nunca más que esto
       entre dos salidas seguidas (sin huecos raros); tope_s: la apertura entera (salir, caer, rebotar y asentarse) dura
       como mucho esto: si uno no alcanza, sale antes o desde más abajo;
     · cierre: px antes de su lugar en que se apagan el vaivén y el giro del vidrio (llega derecho a su lugar);
     · golpe: vuelve el aplastón un empujón del resorte; aplasta_k / aplasta_c: el resorte que lo devuelve (se apaga en
       2 oscilaciones); ancho: cuánto se ensancha por lo que se aplasta.
     Lo de cada material (MATERIAL; Juan, 4-dic-2026: «los que son sólidos deben tener peso y ser afectados más por la
     gravedad […] los semitransparentes […] flotan; ligeramente nada más»):
     · masa y arrastre: su peso y cuánto lo frena el aire (ver la cuenta de arriba);
     · rebote: la restitución del piso, hasta rebote_max px/s (caiga de donde caiga, rebotes cortos); v_min: por debajo
       se asienta; posa: 1 = al asentarse sigue con su velocidad y lo recibe su resorte (el vidrio entra a levitar sin
       salto); 0 = se queda en seco (el sólido); aplasta: cuánto se aplasta por cada px/s del golpe, hasta aplasta_max;
     · deriva: cuánto de CAE.deriva le toca (el pesado casi no se desvía); vaiven (px) a vaiven_hz y giro (grados): el
       vaivén de lado y el ladeo al bajar planeando (0 = cae derecho);
     · levita: px que sube y baja en reposo (0 = quieto: solo la gravedad lo mueve).
     ORBITA, lo común del levitar: reposo (cuánto más, sin toques), lento (cuánto más despacio, sin toques), x (lo ancho
     del óvalo frente a lo alto), T / T_mas (segundos de cada vuelta: cada uno el suyo, lento). */
  var CAE = { g: 3400, pantalla_ref: 844, margen: 24, tarde_ms: 5000, orden: "roca", escalon_s: .24, azar_s: .08, azar_alto: 70, deriva: 16, hueco_s: .1, tope_s: 1.6,
    cierre: 240, golpe: 50, aplasta_k: 900, aplasta_c: 30, ancho: .55 };
  var MATERIAL = {
    solido: { masa: 3, arrastre: .0016, rebote: .15, rebote_max: 150, v_min: 230, posa: 0, aplasta: .00005, aplasta_max: .095, deriva: .25, vaiven: 0, vaiven_hz: 0, giro: 0, levita: 0 },
    vidrio: { masa: 1, arrastre: .0036, rebote: .34, rebote_max: 250, v_min: 110, posa: 1, aplasta: .00008, aplasta_max: .06, deriva: 1, vaiven: 9, vaiven_hz: .9, giro: 5, levita: 1 },
    /* Los menús y la barra de arriba (data-fisica="menu" y data-fisica-grupo): el «líquido duro» (Juan, 12-dic-2026). No
       caen ni levitan; solo se apartan de la roca. k y c: el resorte con que se apartan y vuelven (c / 2√k ≈ 0,6: un rebote
       amortiguado); aire: los px que dejan entre ellos y la roca; tope_px: lo más que se apartan (en la pantalla de
       referencia); aplasta: cuánto se aplastan del lado del golpe al apartarse su propio grueso (ancho: cuánto se
       ensanchan por eso) con su resorte aplasta_k / aplasta_c (blando: tiembla un poco y se asienta); giro: los grados que
       se ladean si la roca los empuja de una punta, con giro_k / giro_c. Decisión 040 */
    liquido: { k: 170, c: 15, aire: 10, tope_px: 220, aplasta: .08, ancho: .5, aplasta_k: 240, aplasta_c: 9, giro: 3, giro_k: 160, giro_c: 9 },
    /* Al paso de Alma (Juan, 18-dic-2026: «que todo nuestro ecosistema sepa reaccionar a Alma y que donde vaya pasando Alma,
       su entorno vaya reaccionando»): la orilla que la roca toca se hunde ahí mismo, según su material (data-al-paso; la tabla,
       TOCA abajo). Es una cuerda de TOCA.nodos puntos a lo largo de esa orilla: cada punto vuelve con su resorte (k, c) y
       tira de sus vecinos (tension: con poca, el hundimiento se queda donde toca; con mucha, viaja como una onda). La roca
       la empuja con una campana del ancho de su radio por ancho, hasta hunde_px (en la pantalla de referencia); sigue: lo
       que va dentro o junto a esa orilla (los botones de la barra, el saludo, la hora) baja esa parte del hundimiento.
       · blando (squishy; Juan: «es un sólido, pero cuando lo toca Alma… se presiona un poco»): un hundimiento leve, local,
         que vuelve sin temblar (c / 2√k ≈ 0,72: la regla de calma de ds/movimiento.md).
       · agua (la isla; Juan: «el Island Bar va a ser líquido»): más ancha y viva: una onda corre por la orilla y da un
         rebote corto antes de quedarse quieta (c / 2√k ≈ 0,38; quieta en menos de 0,9 s).
       Decisión 132 (docs/decisiones/132-alma-y-su-entorno.md) */
    blando: { hunde_px: 4, ancho: .55, k: 520, c: 33, tension: 60, sigue: .7 },
    agua: { hunde_px: 5, ancho: .7, k: 140, c: 9, tension: 2600, sigue: .7 }
  };
  /* Alma y su entorno (Decisión 132): qué hace cada cosa del inicio cuando la roca pasa. Cada pieza lo dice con data-al-paso
     (o, en un cuerpo, con data-material); lo que no lo dice toma el de defecto (los avisos, data-sa-aviso: la misma marca
     con que sa-nav los reconoce). La cuenta es una sola, aquí (tocaPaso); nadie más deforma su orilla.
     · rigido: los botones y los bloques (data-fisica con data-material solido o vidrio): se apartan con un leve empuje.
     · blando: las barras (la de arriba, la del menú de abajo, la guía), los avisos y los header, nav y role=banner fijos
       (defecto: [selector, material, solo si es fijo]; nunca el que tiene o está dentro de una pieza que ya lo dice): se
       hunden donde los toca.
     · agua: la isla (y el aviso bajito que la reemplaza): ondula como una gota.
     · sigue: lo que va junto a una orilla blanda en su grupo (el saludo, la hora): baja con su hundimiento.
     alcance_px: desde cuánto antes de tocarla empieza a hundirse; lleno_px: a esa distancia ya se hunde del todo (el aire
     que deja el líquido duro al apartarse: la barra que se aparta también se hunde). margen_px: lo que el recorte sobra
     por los otros lados además de su sombra (que se mide de su box-shadow en cada escaneo). grueso_max: lo más que se hunde,
     por su grueso (la isla es delgada: siempre leve). cerca_px: lejos de la roca más que esto (desde su caja de antes) no se
     vuelve a medir hasta el próximo escaneo. prueba: el paso de prueba (AlmaFisica.pasoPrueba, ?paso=prueba): radio_px de
     la huella, aire_px entre ella y la pieza, y en segundos espera_s (antes del primero), llega_s, pasa_s y sale_s. */
  var TOCA = { materiales: ["rigido", "blando", "agua", "sigue"], defecto: [["[data-sa-aviso]", "blando"], ["header", "blando", 1], ["nav", "blando", 1], ["[role=banner]", "blando", 1]],
    nodos: 25, alcance_px: 24, lleno_px: 10, margen_px: 4, grueso_max: .16, cerca_px: 60,
    prueba: { radio_px: 42, aire_px: 6, espera_s: 2.5, llega_s: .5, pasa_s: 1.1, sale_s: .6 } };
  var ORBITA = { reposo: 1.3, lento: .7, x: .75, T: 7, T_mas: 4 };
  /* Las otras aperturas (Juan, 7-dic-2026: «hoy tenemos la animación donde los botones caen, pero tenemos que tener 3 o 4
     aperturas alternativas: una donde los botones aparecen con fade, otra donde flotan…»). La caída (CAE) es una; estas son
     las demás, con nombres nuestros (solo la cualidad del movimiento, nunca un personaje: regla PERSONAJE). Cuál toca la
     elige sa-nav (rocaAperturaEstilo, ROCA.apertura.estilos) y llega en AlmaFisica.gravedad({ estilo }). Una sola cuenta
     para todas: entrada(c, t, e) → la pose de un botón t segundos después de salir (pura: la usan la página, el banco y
     .github/caida-con-peso.js). Los tiempos van en segundos del reloj de la roca (el Ritmo de Alma: a la base de 0,6 duran
     1/0,6 más) y los px en la pantalla de referencia (CAE.pantalla_ref); el orden es el de la caída (de la roca hacia
     afuera) con escalon_s del primero al último y azar_s de azar. resorte(t, hz, amort): un resorte que llega de 0 a 1.
     · aparece: un fundido suave, desde escala y sube_px más abajo; dur_s.
     · flota: sube desde sube_px más abajo, flotando (su resorte: hz, amort), con vaivén de lado y un ladeo que se apagan;
       aparece en la primera parte (aparece, de dur_s).
     · decidido: entra derecho desde la orilla más cercana, rápido (px_s, entre min_s y max_s), sin dudar, frena en seco
       (se aplasta aplasta), se pasa pasa_px, rebota corto y nervioso (hz, amort) y se queda (frena_s); inclinado inclina
       grados hacia donde va.
     · globo: blando y lento: baja baja_px inflándose desde escala (su resorte: hz, amort; inflar: infla_hz, infla_amort),
       se bambolea (bambolea grados a bambolea_hz) y se aplasta suave al asentarse (aplasta, por su aceleración).
     pesado: lo sólido (chat, llamada, Tablero, Centro de mando) va con su peso: su resorte más lento (hz_x) y más
     amortiguado (amort_mas) y se pasa menos (pasa_x). Al final de cada una, lo que queda se apaga en el último fin de la
     duración: llega a su lugar exacto, sin salto.
     roca: la roca entra en sintonía con el estilo (Juan, 7-dic-2026: «con el botón roca debería de tener una animación de
     inicio que vaya en sintonía a la animación de inicio que se está reproduciendo»); su pose sale de entradaRoca(estilo,
     t, e), con el mismo reloj (el de la roca) y la misma escala de pantalla. La roca es lo más pesado: nunca se ladea y no
     cambia de tamaño (solo su aplastón, como mucho aplasta; y aparece, que crece desde escala mientras se funde).
     · cae: cae alto_px con la gravedad de CAE (sólida: sin aire), rebota una vez (rebote, la restitución) y se aplasta
       aplasta en cada golpe durante golpe_s.
     · aparece: crece desde escala a su tamaño en dur_s y se funde en la primera parte (aparece) de la duración.
     · flota: sube desde sube_px más abajo con su resorte (hz, amort) y se asienta.
     · decidido: baja derecho y rápido dist_px en va_s, frena en seco (se aplasta aplasta), se pasa pasa_px, rebota corto
       (hz, amort) y se queda (frena_s).
     · globo: baja blanda baja_px con su resorte (hz, amort), se bambolea de lado (bambolea_px a bambolea_hz; sin ladearse)
       y se aplasta suave al asentarse (aplasta, por su aceleración). Es la apertura misma: al terminar, la roca queda quieta
       en su lugar exacto (solo late). Decisión 015 (docs/decisiones/015-inicio-quieto.md) */
  var ENTRADA = { estilos: {
    aparece: { dur_s: .6, escalon_s: .32, azar_s: .05, escala: .92, sube_px: 10 },
    flota: { dur_s: 1.5, escalon_s: .42, azar_s: .08, sube_px: 64, hz: 1.05, amort: .5, aparece: .3, vaiven_px: 3, vaiven_hz: .7, giro: 2.5 },
    decidido: { px_s: 1700, min_s: .18, max_s: .42, escalon_s: .36, azar_s: .03, frena_s: .42, pasa_px: 8, hz: 5.5, amort: .3, inclina: 8, aplasta: .1 },
    globo: { dur_s: 1.6, escalon_s: .46, azar_s: .1, baja_px: 42, escala: .74, hz: 1.05, amort: .42, infla_hz: 1.3, infla_amort: .32, bambolea: 5, bambolea_hz: .8, aplasta: .07, aparece: .3 } },
    pesado: { hz_x: .85, amort_mas: .15, pasa_x: .7 },
    fin: .2,
    /* grupo_s: entre un botón y el siguiente de un grupo con vidrio (la barra de arriba), en el reloj de la roca: a la base de
       0,6 es un cuadro (~17 ms). La barra es UN objeto: sus botones llegan juntos, ninguno flota solo (Consejo, 18-dic-2026). */
    grupo_s: .01,
    roca: {
      cae: { alto_px: 150, rebote: .22, aplasta: .07, golpe_s: .1 },
      aparece: { dur_s: .7, escala: .9, aparece: .6 },
      flota: { dur_s: 1.7, sube_px: 48, hz: .9, amort: .55 },
      decidido: { dist_px: 120, va_s: .16, frena_s: .45, pasa_px: 7, hz: 5.5, amort: .3, aplasta: .06 },
      globo: { dur_s: 1.9, baja_px: 44, hz: .95, amort: .42, bambolea_px: 5, bambolea_hz: .8, aplasta: .06 }
    }
  };
  var F = { esc: 1, semilla: 0, plan: null, sel: "[data-fisica]", obst: null, reposo_s: 45, els: [], corre: false, amp: 1, lento: 1, reposo: false, quieto: false, ultimo: Date.now(), t0: 0, prev: 0, escaneo: 0, empujados: 0, bajas: [], gr: {}, toca: [] };
  /* La velocidad del reloj de la roca (el Ritmo de Alma): la calcula SOLO rocaRitmo de js/sa-nav.js; aquí nunca se multiplica
     un tiempo por otra cosa. Sin sa-nav (o con reducir movimiento, que aquí no corre), 1. */
  function ritmo() { try { var r = w.SANav && w.SANav.rocaRitmo ? w.SANav.rocaRitmo() : null; return r && r.k > 0 ? +r.k : 1; } catch (e) { return 1; } }
  function material(el) { return el.getAttribute("data-material") === "solido" ? MATERIAL.solido : MATERIAL.vidrio; }
  /* La escala de la pantalla: g y las velocidades van en px de una pantalla de CAE.pantalla_ref px de alto. */
  function escala(alto) { return Math.max(.6, Math.min(2, (+alto || CAE.pantalla_ref) / CAE.pantalla_ref)); }
  function azar(semilla) { var a = semilla >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  /* Un cuerpo nuevo, en reposo en su lugar (el mismo para la página y para simular). */
  function nuevo(p) {
    var ph = Math.random() * 6.28;
    return { y: 0, v: 0, s: 1, vs: 0, q: 0, vq: 0, px: 0, py: 0, vx: 0, vy: 0, cx: 0, cr: 0, d0: 0, dx0: 0, vf: 0, caida: false, espera: 0, apr: false, lev: false, pieza: p, ag: null, lleva: null, fijo: null,
      rit: false, oculto: false, ent: null, ey: 0, er: 0, erv: 0, erFija: false, esx: 1, etb: 0, et: 0,
      ph: ph, fase: ph, T: ORBITA.T + Math.random() * ORBITA.T_mas, R: (p ? .3 : 1) * (.12 + Math.random() * .2) * (Math.random() < .5 ? -1 : 1) };
  }
  /* Cuánto tarda en asentarse (s) si cae desde d0 px arriba de su lugar: la misma cuenta de paso(). */
  function llegada(M, d0, e) { var f = nuevo(false), h = 1 / 240, t = 0; f.y = -d0; f.caida = true; while (f.caida && t < 5) { caer(f, h, M, e, 0); t += h; } return t; }
  function estiloDe(id) { return typeof id === "string" && Object.prototype.hasOwnProperty.call(ENTRADA.estilos, id) ? ENTRADA.estilos[id] : null; }
  function suave(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  /* Un resorte que va de 0 a 1 en t s (hz: su frecuencia; amort < 1: se pasa un poco y vuelve) y su aceleración entre ω². */
  function resorte(t, hz, z) {
    if (!(t > 0)) return { x: 0, a: t === 0 ? 1 : 0 };
    var om = 2 * Math.PI * hz, zz = Math.min(.95, Math.max(.05, z)), wd = om * Math.sqrt(1 - zz * zz), s = zz * om, ex = Math.exp(-s * t), c = Math.cos(wd * t), sn = Math.sin(wd * t);
    return { x: 1 - ex * (c + s / wd * sn), a: ex * (c - s / wd * sn) };
  }
  /* La pose de un botón en las otras aperturas (ENTRADA): c es su parte del plan (planear con estilo: { estilo, dur, lado,
     dist, fase, solido }), t los segundos desde que sale (del reloj de la roca) y e la escala de la pantalla.
     → { x, y (px desde su lugar), rot (grados), sx, sy, o (opacidad), fin (ya llegó: todo en su lugar exacto) }. */
  function entrada(c, t, e) {
    var E = c && estiloDe(c.estilo), P = { x: 0, y: 0, rot: 0, sx: 1, sy: 1, o: 1, fin: true };
    if (!E) return P; e = e || 1; t = Math.max(0, +t || 0);
    var dur = c.dur || E.dur_s, u = Math.min(1, t / dur), apaga = 1 - suave((u - (1 - ENTRADA.fin)) / ENTRADA.fin), pes = c.solido ? ENTRADA.pesado : null, k;
    if (u >= 1) return P;
    P.fin = false;
    if (c.estilo === "aparece") {
      k = 1 - Math.pow(1 - u, 3); P.o = suave(u / .8); P.sx = P.sy = E.escala + (1 - E.escala) * k; P.y = E.sube_px * e * (1 - k);
    } else if (c.estilo === "flota") {
      var rf = resorte(t, E.hz * (pes ? pes.hz_x : 1), E.amort + (pes ? pes.amort_mas : 0)), q = (1 - u) * (1 - u);
      P.y = E.sube_px * e * (1 - rf.x) * apaga; P.o = suave(u / E.aparece);
      P.x = E.vaiven_px * e * Math.sin(2 * Math.PI * E.vaiven_hz * t + c.fase) * q; P.rot = E.giro * Math.sin(2 * Math.PI * E.vaiven_hz * .8 * t + c.fase + 1.3) * q;
    } else if (c.estilo === "decidido") {
      var T = c.va || E.min_s, dir = -c.lado, a = .2;
      if (t < T) {   // derecho y rápido: acelera en el primer a del camino y sigue parejo, sin frenar antes de llegar
        var v = t / T, p = v < a ? v * v / (a * (2 - a)) : (2 * v - a) / (2 - a);
        if (c.lado) { P.x = c.lado * c.dist * (1 - p); P.rot = dir * E.inclina * Math.min(1, v / a); } else P.y = -c.dist * (1 - p);   // lado 0: derecho desde arriba
      } else {   // frena en seco: se aplasta, se pasa un poco, rebota corto y nervioso y se queda
        var tau = t - T, om = 2 * Math.PI * E.hz, wd = om * Math.sqrt(1 - E.amort * E.amort), dec = Math.exp(-E.amort * om * tau) * apaga, sn = Math.sin(wd * tau);
        if (c.lado) {
          P.x = dir * E.pasa_px * (pes ? pes.pasa_x : 1) * e * dec * sn;
          P.rot = dir * E.inclina * dec * (Math.cos(wd * tau) + 1.2 * sn);
          P.sx = 1 - E.aplasta * dec * Math.abs(sn); P.sy = 1 + E.aplasta * .6 * dec * Math.abs(sn);
        } else { P.y = E.pasa_px * (pes ? pes.pasa_x : 1) * e * dec * sn; P.sy = 1 - E.aplasta * dec * Math.abs(sn); P.sx = 1 + E.aplasta * .6 * dec * Math.abs(sn); }   // desde arriba: se pasa hacia abajo y se aplasta a lo ancho
      }
    } else if (c.estilo === "globo") {
      var hz = E.hz * (pes ? pes.hz_x : 1), rb = resorte(t, hz, E.amort + (pes ? pes.amort_mas : 0)), ri = resorte(t, E.infla_hz, E.infla_amort), sq = E.aplasta * rb.a * apaga;
      var s = E.escala + (1 - E.escala) * ri.x; s = 1 + (s - 1) * apaga;
      P.y = -E.baja_px * e * (1 - rb.x) * apaga; P.o = suave(u / E.aparece);
      P.sx = s * (1 - .6 * sq); P.sy = s * (1 + sq);   // bajando acelera: se estira; al asentarse frena: se aplasta
      P.rot = E.bambolea * Math.sin(2 * Math.PI * E.bambolea_hz * t + c.fase) * Math.exp(-1.2 * t) * suave(t / .25) * apaga;
    }
    return P;
  }
  /* La entrada de la roca (ENTRADA.roca): su pose t segundos (del reloj de la roca) después de empezar la apertura, con el
     estilo de los botones. e: la escala de la pantalla (sin ella, la de esta ventana). → { x, y (px desde su lugar; + es
     abajo), sx, sy (su aplastón: quien la dibuje lo apoya en su borde de abajo), o (opacidad propia: solo aparece), dur
     (s), fin (ya está en su lugar exacto) }. Sin estilo conocido (o con reducir movimiento, que no la llama), en su lugar. */
  function entradaRoca(estilo, t, e) {
    var R = typeof estilo === "string" && Object.prototype.hasOwnProperty.call(ENTRADA.roca, estilo) ? ENTRADA.roca[estilo] : null, P = { x: 0, y: 0, sx: 1, sy: 1, o: 1, dur: 0, fin: true };
    if (!R) return P; e = e > 0 ? e : escala(w.innerHeight); t = Math.max(0, +t || 0);
    var dur, q = 0, g, h, tf, v1, tb;
    if (estilo === "cae") { g = CAE.g * e; h = R.alto_px * e; tf = Math.sqrt(2 * h / g); v1 = R.rebote * g * tf; tb = 2 * v1 / g; dur = tf + tb + R.golpe_s; }
    else if (estilo === "decidido") dur = R.va_s + R.frena_s;
    else dur = R.dur_s;
    P.dur = dur; if (t >= dur) return P;
    P.fin = false;
    var u = t / dur, apaga = 1 - suave((u - (1 - ENTRADA.fin)) / ENTRADA.fin);
    if (estilo === "cae") {   // cae con peso, un rebote corto y se asienta; se aplasta en cada golpe
      var gol = function (tau, k) { return tau > 0 && tau < R.golpe_s ? k * Math.sin(Math.PI * tau / R.golpe_s) : 0; };
      if (t < tf) P.y = -h + .5 * g * t * t;
      else if (t < tf + tb) { var tau = t - tf; P.y = -(v1 * tau - .5 * g * tau * tau); }
      q = R.aplasta * (gol(t - tf, 1) + gol(t - tf - tb, R.rebote));
    } else if (estilo === "aparece") {
      var k = 1 - Math.pow(1 - u, 3); P.sx = P.sy = R.escala + (1 - R.escala) * k; P.o = suave(u / R.aparece);
      return P;
    } else if (estilo === "flota") {
      P.y = R.sube_px * e * (1 - resorte(t, R.hz, R.amort).x) * apaga;
    } else if (estilo === "decidido") {
      if (t < R.va_s) { var v = t / R.va_s, a = .2, p = v < a ? v * v / (a * (2 - a)) : (2 * v - a) / (2 - a); P.y = -R.dist_px * e * (1 - p); }
      else {   // frena en seco: se aplasta, se pasa un poco hacia abajo, rebota corto y se queda
        var ta = t - R.va_s, om = 2 * Math.PI * R.hz, wd = om * Math.sqrt(1 - R.amort * R.amort), dec = Math.exp(-R.amort * om * ta) * apaga, sn = Math.sin(wd * ta);
        P.y = R.pasa_px * e * dec * sn; q = R.aplasta * dec * Math.max(0, sn);
      }
    } else if (estilo === "globo") {
      var rb = resorte(t, R.hz, R.amort), sq = R.aplasta * rb.a * apaga;
      P.y = -R.baja_px * e * (1 - rb.x) * apaga;
      P.x = R.bambolea_px * e * Math.sin(2 * Math.PI * R.bambolea_hz * t) * Math.exp(-1.2 * t) * suave(t / .25) * apaga;
      P.sx = 1 - .6 * sq; P.sy = 1 + sq;   // bajando acelera: se estira; al asentarse frena: se aplasta
      return P;
    }
    P.sx = 1 + q * CAE.ancho; P.sy = 1 - q;
    return P;
  }
  /* El plan de las otras aperturas: el orden de la caída (de la roca hacia afuera), su azar y lo de cada uno (de qué orilla
     entra el decidido y cuánto camina). */
  function planearEstilo(L, op, sem, rnd, e, c) {
    var E = estiloDe(op.estilo), W = +op.ancho || 390, n = L.length;
    var P = L.map(function (b, i) {
      var lado = b.arriba ? 0 : Math.abs(b.x - W / 2) < 4 ? (i % 2 ? 1 : -1) : b.x < W / 2 ? -1 : 1, ancho = b.ancho || 0;   // lado 0: entra desde arriba (lugar: arriba)
      var dist = !lado ? (b.fondo || b.y) + CAE.margen : lado < 0 ? b.x + ancho / 2 + CAE.margen : W - b.x + ancho / 2 + CAE.margen;
      var p = { estilo: op.estilo, solido: !!b.solido, lado: lado, dist: dist, fase: rnd() * 6.2832, azar: (rnd() * 2 - 1) * E.azar_s, alto: 0, deriva: 0,
        clave: CAE.orden === "arriba" ? b.y : Math.hypot(b.x - c.x, b.y - c.y) };
      if (op.estilo === "decidido") { p.va = Math.max(E.min_s, Math.min(E.max_s, dist / (E.px_s * e))); p.dur = p.va + E.frena_s; } else p.dur = E.dur_s;
      return p;
    });
    P.slice().sort(function (a, b) { return a.clave - b.clave; }).forEach(function (p, k) { p.espera = Math.max(0, E.escalon_s * (n > 1 ? k / (n - 1) : 0) + p.azar); });
    var m = Infinity; P.forEach(function (p) { m = Math.min(m, p.espera); }); P.forEach(function (p) { p.espera -= m; });   // uno sale ya
    var total = 0; P.forEach(function (p) { total = Math.max(total, p.espera + p.dur); });
    return { semilla: sem, estilo: op.estilo, total: total, cuerpos: P.map(function (p) { return { estilo: p.estilo, espera: p.espera, dur: p.dur, va: p.va, lado: p.lado, dist: p.dist, fase: p.fase, solido: p.solido, alto: 0, deriva: 0, llega: p.dur }; }) };
  }
  /* El plan de la entrada (puro: lo usan la página y la revisión .github/caida-con-peso.js). L: [{ x, y, fondo, solido }]
     (su centro y su borde de abajo en su lugar, en px de la pantalla); op: { semilla, alto, ancho, centro: { x, y } }.
     → { semilla, total, cuerpos: [{ espera (s), alto (px que cae), deriva (px), fase, llega (s, desde que sale) }] }. */
  function planear(L, op) {
    op = op || {}; var sem = op.semilla == null ? (Math.random() * 4294967296) >>> 0 : op.semilla >>> 0, rnd = azar(sem), e = escala(op.alto);
    var H = +op.alto || CAE.pantalla_ref, c = op.centro || { x: (+op.ancho || 390) / 2, y: H * .42 }, n = L.length;
    if (estiloDe(op.estilo)) return planearEstilo(L, op, sem, rnd, e, c);   // las otras aperturas
    var P = L.map(function (b, i) {
      var M = b.solido ? MATERIAL.solido : MATERIAL.vidrio, base = Math.max(0, b.fondo) + CAE.margen;
      var p = { i: i, M: M, base: base, clave: CAE.orden === "arriba" ? b.y : Math.hypot(b.x - c.x, b.y - c.y),
        alto: base + rnd() * CAE.azar_alto * e, deriva: (rnd() * 2 - 1) * CAE.deriva * M.deriva, fase: rnd() * 6.2832, azar: (rnd() * 2 - 1) * CAE.azar_s };
      p.llega = llegada(M, p.alto, e); return p;
    });
    P.slice().sort(function (a, b) { return a.clave - b.clave; }).forEach(function (p, k) { p.espera = Math.max(0, CAE.escalon_s * (n > 1 ? k / (n - 1) : 0) + p.azar); });
    function huecos() {   // que salga uno ya, y nunca más de hueco_s entre dos salidas seguidas
      var S = P.slice().sort(function (a, b) { return a.espera - b.espera; }), t = 0;
      S.forEach(function (p, k) { p.espera = k ? Math.min(p.espera, t + CAE.hueco_s) : 0; t = p.espera; });
    }
    huecos();
    P.forEach(function (p) {   // el tope: si no alcanza, sale antes; y si ni así, desde más abajo (su lugar justo afuera de la pantalla)
      if (p.espera + p.llega > CAE.tope_s) p.espera = Math.max(0, CAE.tope_s - p.llega);
      if (p.llega > CAE.tope_s) { p.alto = p.base; p.llega = llegada(p.M, p.alto, e); }
    });
    huecos();
    var total = 0; P.forEach(function (p) { total = Math.max(total, p.espera + p.llega); });
    return { semilla: sem, total: total, cuerpos: P.map(function (p) { return { espera: p.espera, alto: p.alto, deriva: p.deriva, fase: p.fase, llega: p.llega }; }) };
  }
  /* Dónde está en su lugar (sin lo que le suma la física), para planear su caída. */
  /* arriba: es de un grupo con vidrio (data-vidrio: la barra de arriba). En Decidido entra derecho desde ARRIBA, no desde la
     orilla del lado: por la orilla, la Carpeta cruzaba la esquina de arriba a la izquierda (Juan, 18-dic-2026: «un objeto
     como blanco por unos momentos»; .github/esquina-limpia-navegador.js). Decisión 141 (docs/decisiones/141-un-grupo-baja-entero.md) */
  function conVidrio(el) { var g = el.getAttribute("data-fisica-grupo"); return !!(g && d.querySelector('[data-vidrio][data-fisica-grupo="' + g.replace(/["\\]/g, "") + '"]')); }
  /* Los de un grupo con vidrio llegan juntos: cada uno LLEGA a su lugar ENTRADA.grupo_s después del anterior (su salida se
     corre lo que haga falta según lo que tarda: llega), ninguno se asienta solo antes que los demás. Decisión 141 (docs/decisiones/141-un-grupo-baja-entero.md) */
  function juntarGrupo(V, C) {
    var G = {};
    V.forEach(function (el, i) { if (!conVidrio(el)) return; var g = el.getAttribute("data-fisica-grupo"); (G[g] = G[g] || []).push(i); });
    Object.keys(G).forEach(function (g) {
      var fin = function (i) { return C[i].espera + (C[i].llega || C[i].dur || 0); };   // cuándo llega a su lugar (reloj de la roca)
      var I = G[g].slice().sort(function (a, b) { return fin(a) - fin(b); }), a0 = fin(I[0]);
      I.forEach(function (i, k) { C[i].espera = a0 + k * ENTRADA.grupo_s - (C[i].llega || C[i].dur || 0); });   // llegan uno tras otro, a un cuadro
      var m = Math.min.apply(null, I.map(function (i) { return C[i].espera; })); if (m < 0) I.forEach(function (i) { C[i].espera -= m; });   // nadie antes de empezar
    });
  }
  function lugar(el) { var c = w.AlmaFisica.caja(el); return { x: c.x, y: c.y, fondo: c.bottom, ancho: c.width, solido: material(el) === MATERIAL.solido, arriba: conVidrio(el) }; }
  /* Que caiga según el plan: arriba de la pantalla (todo su alto afuera), escondido mientras espera su turno. */
  function lanzar(f, p) { f.y = -p.alto; f.d0 = p.alto; f.v = 0; f.q = f.vq = 0; f.caida = true; f.espera = p.espera; f.dx0 = p.deriva; f.vf = p.fase; f.visto = true; f.rit = true; f.oculto = false;
    f.ent = p.estilo ? { c: p, t: 0, p: entrada(p, 0, F.esc) } : null; if (f.ent) { f.y = f.d0 = 0; f.caida = false; }   // las otras aperturas: en su lugar, con su pose (entrada)
  }
  /* Un toque mientras cae: se asienta al instante en su lugar (y se puede usar ya). */
  function asentar(f) { f.y = 0; f.v = 0; f.caida = false; f.espera = 0; f.d0 = 0; f.cx = f.cr = 0; f.q = f.vq = 0; f.rit = false; f.oculto = false; f.ent = null; }
  /* ── La capa de vuelo ── */
  /* Lo que se apila de un cuerpo: su ancestro fijo más de afuera (o él mismo). null si es de sa-nav (la escena de la roca
     ordena lo suyo con el DOM) o si no está en una capa fija. Se averigua al escanear (la parte de leer, una vez por
     segundo: capaLeer) y en cada cuadro solo se usa lo guardado: capaVuelo no llama a getComputedStyle después de escribir
     las poses (Hugo, Consejo del 18-dic-2026). La página puede volver fija una capa después (la barra del tablero): el
     siguiente escaneo la encuentra. */
  function capaDe(el) { if (el._fiCapa === undefined) capaLeer(el); return el._fiCapa || null; }
  function capaLeer(el) {
    var c = null;
    for (var p = el; p && p !== d.body && p !== d.documentElement; p = p.parentElement) {
      if (p.id === "sa-nav-root" || (p.classList && p.classList.contains("san-scope"))) { c = null; break; }
      if (w.getComputedStyle(p).position === "fixed") c = p;
    }
    el._fiCapa = c; el._fiVid = el.getAttribute("data-vidrio") != null;
    if (c && c._fiZb == null) { var zc = parseInt(w.getComputedStyle(c).zIndex, 10); c._fiZ0 = isNaN(zc) ? null : zc; }   // su capa de siempre (nunca la bajada)
  }
  /* ¿Vuela? Espera su turno o cae (la entrada), va agarrado o llevado, o está lejos de su lugar (vuelve, o se aparta de la
     roca). Lejos con histéresis: entra a más de 3 px y sale a menos de 1,5 px (un resorte que tiembla en el borde no sube y
     baja de capa a cada cuadro). */
  function vuela(f) { var x0 = f.fijo ? f.fijo.x : 0, y0 = f.fijo ? f.fijo.y : 0, h = Math.hypot(f.px - x0, f.py - y0); f.lejos = f.lejos ? h > 1.5 : h > 3; return f.espera > 0 || !!f.d0 || !!f.ent || !!f.ag || !!f.lleva || f.lejos; }
  /* ¿La roca, de paseo (la siesta: o.fuera), lo tiene en la escena o lo toca? Entonces también va debajo de ella. */
  function conRoca(b, o) {
    if (!o || !o.fuera) return false;
    if (o.ignora && o.ignora.indexOf(b.el) >= 0) return true;
    if (b.g) return b.g.toca;   // un menú: lo dice su rectángulo (apartar)
    var f = b.f; return Math.hypot(b.cx + f.px + (f.cx || 0) - o.x, b.cy + f.py + f.y - o.y) < o.r + b.r + 12;
  }
  /* EL VELO JUNTO AL VIDRIO (Juan, 18-dic-2026: «en la esquina superior izquierda sigue apareciendo un objeto como blanco por
     unos momentos»; la presidencia del Consejo, ronda 2): lo que vuela y no es del grupo de un vidrio ([data-vidrio], la barra
     de arriba) pasa detrás de él (capaVuelo), y detrás de un vidrio desenfocado un botón claro se vuelve una mancha blanca sin
     forma. Así que mientras su rectángulo toca el del vidrio no se ve (opacidad 0, al instante) y, al salir por el borde, aparece en
     VIDRIO.aparece_s (reloj de la roca: ~50 ms a la base de 0,6). El recorrido y el dibujo no cambian; al terminar vuelve su
     opacidad propia. Con «reducir movimiento» la física no corre: nada cambia. El rectángulo es el de este cuadro (su lugar
     más la pose que se va a escribir), no el del cuadro anterior: no se ve ni un cuadro detrás del vidrio.
     Decisión 141 (docs/decisiones/141-un-grupo-baja-entero.md). Lo revisa .github/aparicion-capas-navegador.js (2). */
  var VIDRIO = { aparece_s: .03, margen_px: 2 };
  function vidrios(B) { var V = []; B.forEach(function (b) { if (b.el._fiVid) V.push({ g: b.f.grupo, r: b.rc }); }); return V; }
  /* k: cuánto se ve (0 a 1) este cuadro; x, y: su centro con la pose nueva; hw, hh: medio ancho y medio alto. */
  function veloVidrio(b, V, x, y, hw, hh, dtR) {
    var f = b.f, k = f.vk == null ? 1 : f.vk, m = VIDRIO.margen_px, toca = false;
    if (V.length && !b.el._fiVid && vuela(f)) V.forEach(function (v) {
      if (toca || (f.grupo && f.grupo === v.g) || !v.r) return;   // lo suyo (también lo agarrado) va delante de su vidrio
      toca = x + hw > v.r.left - m && x - hw < v.r.right + m && y + hh > v.r.top - m && y - hh < v.r.bottom + m;
    });
    k = toca ? 0 : Math.min(1, k + dtR / VIDRIO.aparece_s);
    /* esconder es al instante: mientras está escondido, sin la transición de la página (la de opacidad de .ajustes, 0,8 s, lo
       dejaría a la vista detrás del vidrio); al soltarlo vuelve la suya. visibility no se toca: es de la página (mudoUbicar). */
    var oc = k === 0, el = b.el; if (oc !== !!el._fiVidOc) { el._fiVidOc = oc; if (oc) { el._fiTr = el.style.transition; el.style.transition = "none"; } else { el.style.transition = el._fiTr || ""; el._fiTr = null; } }
    return (f.vk = k);
  }
  /* Las capas de lo que vuela (o de lo que la roca de paseo tiene o toca) bajan debajo de la roca; las demás vuelven a la
     suya. Nunca sube nada.
     UNA SOLA REGLA DE CAPAS MIENTRAS ALGO VUELA (Juan, 18-dic-2026: «algunos botones de la barra superior aparecen en el layer
     de atrás y después se pasan adelante… en la esquina superior izquierda aparece un objeto como blanco por unos
     momentos»; la regla, de la presidencia del Consejo): un grupo con su vidrio (data-fisica-grupo: la barra de arriba, su
     vidrio, el saludo, la hora y sus botones; Decisión 040) queda ENCIMA de todo lo que vuela y no es suyo, y lo que no es
     suyo pasa SIEMPRE detrás de su vidrio. La roca, encima de todo.
     · Lo de un grupo que solo vuela (la apertura, la vuelta a su lugar) NO baja: va en la capa de su grupo, delante de su
       vidrio. Antes bajaba solo el botón (a la capa de vuelo, 889) y la barra se quedaba en 891: caía debajo de su propia
       barra (el desenfoque lo volvía una mancha blanca, la Carpeta arriba a la izquierda) y al aterrizar saltaba adelante.
       No se puede bajar el grupo entero en la apertura: los botones de la escena de la roca (Pregúntale, la llamada) vuelan
       en la escena (890, con la roca) y pasarían por delante de la barra; ningún z queda debajo de la roca y encima de su
       escena. Lo de la barra no cruza la roca al entrar (y si la roca queda tapada, sa-nav la sube: tapaCheck).
     · Cuando la roca de paseo toca o tiene al grupo (conRoca), el grupo baja ENTERO a la capa de vuelo
       (SANav.capa().vuelo), debajo de la roca; su vidrio va primero en el DOM, así que queda detrás de sus botones (el
       orden del saludo y de la Carpeta puede cambiar mientras baja, pero no se tocan). Si la roca agarra un botón del grupo
       (f.ag), el grupo baja entero con él: el botón sigue delante de su vidrio y debajo de la roca, sin esconderse ni
       parpadear (para la física deja su grupo, Decisión 040; para las capas, no).
     · Todo lo demás que vuela baja un escalón más (vuelo − 1, encima del velo de la escena): detrás de los vidrios, esté
       el grupo bajado o en su capa; así nada cambia de lado cuando el grupo aterriza.
     Decisión 141 (docs/decisiones/141-un-grupo-baja-entero.md). Lo revisa .github/aparicion-capas-navegador.js. */
  function capaVuelo(B, o) {
    var z = null; try { z = w.SANav && w.SANav.capa ? +w.SANav.capa().vuelo : null; } catch (x) {}
    var bajan = [], grupos = {}, abajo = [];
    if (z) B.forEach(function (b) {
      var c = vuela(b.f) || conRoca(b, o) ? capaDe(b.el) : null; if (!c) return;
      if (b.f.grupo) { if (conRoca(b, o) || b.f.ag) grupos[b.f.grupo] = 1; return; }   // de un grupo: baja solo con la roca (también si lo agarra), y entero
      if (abajo.indexOf(c) < 0) abajo.push(c);
    });
    if (z) B.forEach(function (b) { var c = b.f.grupo && grupos[b.f.grupo] ? capaDe(b.el) : null; if (c && bajan.indexOf(c) < 0) bajan.push(c); });   // el grupo entero
    abajo = abajo.filter(function (c) { return bajan.indexOf(c) < 0; });
    F.bajas = F.bajas.filter(function (c) { if (bajan.indexOf(c) >= 0 || abajo.indexOf(c) >= 0) return true; c.style.zIndex = c._fiZ || ""; c._fiZ = c._fiZb = null; return false; });
    [[bajan, z], [abajo, z - 1]].forEach(function (L) { L[0].forEach(function (c) { bajar(c, L[1]); }); });
  }
  function bajar(c, z) {
    if (c._fiZb === z) return;
    var zc = c._fiZ0; if (!(zc > z)) return;   // ya va debajo (o sin z-index): se queda como está
    if (c._fiZb == null) { c._fiZ = c.style.zIndex; F.bajas.push(c); }
    c._fiZb = z; c.style.zIndex = String(z);
  }
  /* Un toque donde va cayendo un cuerpo lo asienta, aunque otra capa lo tape mientras vuela. */
  function toqueVuelo(e) {
    F.els.forEach(function (el) {
      var f = el._fi; if (!f || !(f.d0 || f.espera > 0 || f.ent) || el.contains(e.target)) return;   // si lo tocaste a él, lo asienta su propio toque
      var r = el.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) asentar(f);
    });
  }
  /* Lo quieto de una capa bajada se puede tocar (Juan, 8-dic-2026: «Arregla los anillos»). capaVuelo baja la capa entera
     (el ancestro fijo: en el inicio, #pob con todos los anillos y sus nombres) cuando UNO de sus cuerpos vuela, y los
     quietos quedaban debajo de la escena de la roca (.san-ov de sa-nav), cuyo fondo se llevaba el toque: tocabas un anillo
     quieto y su chat no se abría. Bajar solo lo que vuela no se puede sin sacarlo de su capa (una capa fija apila a todos
     sus hijos juntos, y moverlo a otra en el DOM reinicia su pulso y su halo: se vería un salto). Así que el toque se
     reenvía: si cae en el fondo (nada que se toca por sí mismo: ni un botón ni la roca, NO_FONDO) y, con esa capa a su
     altura de siempre, debajo del dedo hay algo suyo que no vuela, el toque entero (apretar, soltar y el clic) le llega a
     eso y no al fondo (ni a la siesta, que con un toque en el vacío empezaría una escena). La capa sube solo para preguntar
     elementFromPoint y vuelve en el mismo instante, sin pintarse: nada pasa por encima de la roca («lo que vuela pasa
     siempre por debajo de la roca», Juan, 4-dic-2026). Va en window y en captura, antes que todos los de la página.
     Lo revisa .github/anillos-tocables.js. */
  var NO_FONDO = "button,a,input,textarea,select,label,summary,[role=button],[role=link],[tabindex],[onclick],[data-a],[data-k],.san-rock,.san-face";
  function debajo(e) {
    var t = e.target, i, c; if (!F.bajas.length || !t || !t.closest || t.closest(NO_FONDO)) return null;
    for (i = 0; i < F.bajas.length; i++) if (F.bajas[i].contains(t)) return null;   // ya le llega a su capa
    for (i = 0; i < F.bajas.length; i++) {
      c = F.bajas[i]; var z = c.style.zIndex, h = null; c.style.zIndex = c._fiZ || "";
      try { h = d.elementFromPoint(e.clientX, e.clientY); } catch (x) {} c.style.zIndex = String(z);   // de vuelta a la capa de vuelo, en el mismo instante
      if (h && h !== c && c.contains(h) && !F.els.some(function (el) { return el._fi && vuela(el._fi) && el.contains(h); })) return h;   // lo que vuela sigue debajo
    }
    return null;
  }
  var RE = null;   // el toque reenviado: { id, el, x, y, clic }
  function reenviarA(el, tipo, e) {
    var C = tipo === "click" || !w.PointerEvent ? w.MouseEvent : w.PointerEvent, ev;
    try { ev = new C(tipo, { bubbles: true, cancelable: true, composed: true, view: w, clientX: e.clientX, clientY: e.clientY, screenX: e.screenX, screenY: e.screenY,
      button: 0, buttons: tipo === "pointerdown" ? 1 : 0, detail: tipo === "click" ? 1 : 0, pointerId: e.pointerId, pointerType: e.pointerType || "touch", isPrimary: e.isPrimary !== false }); } catch (x) { return; }
    ev._fiReenvio = true; el.dispatchEvent(ev);
  }
  function corta(e) { e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); }
  function reenvio(e) {
    if (e._fiReenvio) return;
    if (e.type === "pointerdown") {
      var h = debajo(e); RE = h ? { id: e.pointerId, el: h, x: e.clientX, y: e.clientY, clic: 0 } : null;
      if (h) { corta(e); reenviarA(h, "pointerdown", e); }
      return;
    }
    if (!RE) return;
    if (e.type === "click") { if (RE.clic && Date.now() - RE.clic < 1000) { corta(e); e.preventDefault(); } RE = null; return; }   // el clic del fondo: ya se lo dimos al cuerpo
    if (e.pointerId !== RE.id || RE.clic) return;
    corta(e); reenviarA(RE.el, e.type, e);
    if (e.type === "pointerup" && RE.el.isConnected && Math.hypot(e.clientX - RE.x, e.clientY - RE.y) <= 14) { RE.clic = Date.now(); reenviarA(RE.el, "click", e); }   // un toque, no un arrastre
    else RE = null;
  }
  var GN = 0;
  function fis(el) {
    if (!el._fi) {
      var a = el.getAttribute("data-fisica");
      el._fi = nuevo(a === "pieza" || a == null);
      el._fi.menu = el._fi.visto = a === "menu"; /* un menú nunca entra cayendo */ el._fi.grupo = el.getAttribute("data-fisica-grupo") || (a === "menu" ? "menu" + (++GN) : "");   // un menú: su grupo (o él solo)
      tocable(el, el._fi);
    }
    return el._fi;
  }
  function tocable(el, f) {
    var tm = null;
    el.addEventListener("pointerdown", function (e) {
      if (f.menu) return;   // un menú tiene su propio toque (SAMenu): no se hunde ni levita
      if (f.d0 || f.espera > 0 || f.ent) { asentar(f); return; }   // cayendo en la entrada: un toque lo asienta ya
      if (!f.pieza && e._fiPieza) return;   // apretaste una pieza: se hunde ella, no todo el bloque
      if (f.pieza) e._fiPieza = true;
      f.apr = true; clearTimeout(tm); tm = setTimeout(function () { if (f.apr) f.lev = true; }, 380);
    });
    var suelta = function () { f.apr = false; clearTimeout(tm); if (f.lev) { f.lev = false; f.caida = true; f.v = 0; } };
    el.addEventListener("pointerup", suelta); el.addEventListener("pointercancel", suelta); el.addEventListener("pointerleave", suelta);
  }
  function escanear() {
    var L = Array.prototype.slice.call(d.querySelectorAll(F.sel));
    L.forEach(fis);
    F.els.forEach(function (el) { if (L.indexOf(el) < 0) limpiar(el); });
    F.els = L;
    L.forEach(capaLeer);   // la capa de cada uno y su z de siempre: aquí, en la parte de leer (capaVuelo solo compara y escribe)
    tocaEscanear();   // lo que se hunde al paso de Alma (Decisión 132)
  }
  function limpiar(el) { el.style.translate = el.style.rotate = el.style.scale = ""; el._fiTxt = ""; el._fiOp = ""; if (el._fiVidOc) { el._fiVidOc = false; el.style.transition = el._fiTr || ""; el._fiTr = null; } if (el._fiVelo) { el._fiVelo = false; el.style.opacity = ""; } }
  function visible(el) { return !!(el.isConnected && el.getClientRects().length && !el.closest("[hidden],[data-fisica-off]")); }   // data-fisica-off: una hoja cerrada, un panel escondido
  /* La caída de un paso h: gravedad menos el aire (según su masa), el piso con su rebote y su aplastón. */
  function caer(f, h, M, e, obj) {
    f.v += (CAE.g * e - M.arrastre / (M.masa * e) * f.v * Math.abs(f.v)) * h; f.y += f.v * h;
    if (f.y >= obj) {   // tocó el piso: se aplasta según el golpe y rebota poco (material poco elástico)
      f.y = obj; f.vq += Math.min(M.aplasta_max, f.v / e * M.aplasta) * CAE.golpe;   // velocidades en px de la pantalla de referencia
      if (f.v > M.v_min * e) f.v = -Math.min(M.rebote_max * e, f.v * M.rebote);
      else { if (!M.posa) f.v = 0; f.caida = false; f.d0 = 0; f.rit = false; }   // se asienta: el sólido en seco; el vidrio sigue y lo recibe su resorte
    }
  }
  /* El paso de un cuerpo: resorte hacia su altura (o caída con gravedad y rebote), peso al apretar y el empujón (px, py).
     e: la escala de la pantalla. En la entrada (d0), el vidrio va de lado y se ladea (vaivén) y la deriva del azar se cierra
     al llegar: los dos se apagan con el cuadrado de lo que le falta (llega a su lugar sin velocidad de lado). */
  function paso(f, dt, ox, oy, M, e) {
    var obj = f.lev ? (f.pieza ? -6 : -14) : 0, sObj = f.lev ? (f.pieza ? 1.04 : 1.025) : (f.apr ? (f.pieza ? .94 : .965) : 1), n = Math.ceil(dt * 240), h = dt / n;
    for (var k = 0; k < n; k++) {   // pasos chicos: estable a cualquier ritmo de pantalla
      if (f.espera > 0) { f.espera -= h; continue; }
      if (f.caida) caer(f, h, M, e, obj);
      else { var a = 420 * (obj - f.y) - 22 * f.v; f.v += a * h; f.y += f.v * h; }
      var as = 700 * (sObj - f.s) - 26 * f.vs; f.vs += as * h; f.s += f.vs * h;
      var aq = -CAE.aplasta_k * f.q - CAE.aplasta_c * f.vq; f.vq += aq * h; f.q += f.vq * h;   // el aplastón vuelve con resorte
      var kk = f.ag ? 900 : f.ek || 260, cc = f.ag ? 60 : f.ec || 17;   // agarrado: lo sigue de cerca, sin rebote; un menú, con el resorte del líquido duro
      var ax = kk * (ox - f.px) - cc * f.vx, ay = kk * (oy - f.py) - cc * f.vy;   // el empujón: resorte con un rebote chico
      f.vx += ax * h; f.px += f.vx * h; f.vy += ay * h; f.py += f.vy * h;
    }
    if (f.d0 && f.espera <= 0) {
      f.vf += dt * 6.2832 * M.vaiven_hz;
      var falta = Math.max(0, obj - f.y), u = Math.min(1, falta / f.d0), z = Math.min(1, falta / (CAE.cierre * e));
      f.cx = f.dx0 * u * u + M.vaiven * z * z * Math.sin(f.vf); f.cr = M.giro * z * z * Math.sin(.8 * f.vf + 1.3);
    } else if (!f.d0) f.cx = f.cr = 0;
  }
  /* Las otras aperturas, en la página: cuando le toca (espera), su reloj avanza con el de la roca (dtR) y su pose sale de
     entrada(); al llegar queda en su lugar exacto. → la pose o null; f.ey: lo que la pose lo sube o lo baja. */
  function entrando(f, dtR) {
    if (!f.ent) { f.ey = 0; return null; }
    if (f.espera <= 0) { f.ent.t += dtR; f.ent.p = entrada(f.ent.c, f.ent.t, F.esc); }
    if (f.ent.p.fin) { f.ent = null; f.rit = false; f.ey = 0; return null; }
    f.ey = f.ent.p.y; return f.ent.p;
  }
  /* Los menús, el líquido duro (Decisión 040): cada grupo (data-fisica-grupo, o un data-fisica="menu" solo) es UN objeto
     con el rectángulo de todos sus elementos en su lugar. Se aparta de la roca de paseo en su eje corto (la barra de arriba
     y el menú de pie, arriba o abajo; la columna del menú acostado, de lado), hacia el lado de donde no viene la roca (el
     mismo mientras la toca: nunca salta al otro lado), lo justo para no tocar el círculo de la roca (con aire). Al
     apartarse, su aplastón y su ladeo siguen con su resorte (MATERIAL.liquido). → b.g en cada elemento del grupo. */
  function menus(B, o, dt) {
    var L = MATERIAL.liquido, G = {}, e = F.esc, P = null;
    /* se adelanta a la roca lo que su resorte tarda en seguirla (c / k s): así llega a tiempo y no la deja encimarse */
    if (o && o.fuera && F.ro && dt > 0) { var vx = (o.x - F.ro.x) / dt, vy = (o.y - F.ro.y) / dt; F.rv = F.rv ? { x: F.rv.x + (vx - F.rv.x) * .35, y: F.rv.y + (vy - F.rv.y) * .35 } : { x: vx, y: vy }; }
    else if (!o || !o.fuera) F.rv = null;
    F.ro = o && o.fuera ? { x: o.x, y: o.y } : null;
    if (F.ro && F.rv) P = { x: o.x + F.rv.x * L.c / L.k, y: o.y + F.rv.y * L.c / L.k };
    B.forEach(function (b) {
      var f = b.f; b.g = null;
      if (f.dentro == null) { var pa = b.el.parentElement; f.dentro = !!(pa && pa.closest && pa.closest('[data-fisica="menu"]')); }   // viaja con su menú
      if (!f.grupo || f.ag) return;   // agarrado por una escena: ya no es parte de su grupo
      if (o && o.ignora && o.ignora.indexOf(b.el) >= 0) return;   // lo que el paso no debe mover (el paso de prueba por la isla no aparta la barra de arriba)
      var g = G[f.grupo] || (G[f.grupo] = { l: 1e9, t: 1e9, r: -1e9, b: -1e9, bs: [] });
      g.l = Math.min(g.l, b.cx - b.w / 2); g.r = Math.max(g.r, b.cx + b.w / 2); g.t = Math.min(g.t, b.cy - b.h / 2); g.b = Math.max(g.b, b.cy + b.h / 2); g.bs.push(b);
    });
    Object.keys(F.gr).forEach(function (k) { if (!G[k]) delete F.gr[k]; });
    Object.keys(G).forEach(function (k) {
      var g = G[k], s = F.gr[k] || (F.gr[k] = { q: 0, vq: 0, rot: 0, vrot: 0, sg: 0 }), W = g.r - g.l, H = g.b - g.t, y = W >= H;
      var gx = (g.l + g.r) / 2, gy = (g.t + g.b) / 2, m = 0, u = 0;
      if (o && o.fuera && W > 0 && H > 0) {
        var rr = o.r + L.aire * e, a0 = y ? g.l : g.t, a1 = y ? g.r : g.b, n0 = y ? g.t : g.l, n1 = y ? g.b : g.r;
        [o, P].forEach(function (p, i) {   // donde está la roca y donde va a estar: lo que pida más
          if (!p) return;
          var oc = y ? p.x : p.y, on = y ? p.y : p.x, hx = Math.max(0, a0 - oc, oc - a1); if (hx >= rr) return;
          var c = Math.sqrt(rr * rr - hx * hx), sg = s.sg || ((y ? gy : gx) >= (y ? o.y : o.x) ? 1 : -1);
          var mm = sg > 0 ? on + c - n0 : n1 - (on - c);   // lo justo para que su borde quede fuera del círculo de la roca
          if (mm > m) { m = mm; s.sg = sg; if (!i) u = ((Math.max(a0, Math.min(a1, oc)) - (a0 + a1) / 2) / Math.max(1, (a1 - a0) / 2)); }
        });
        m = Math.min(m, L.tope_px * e);
      }
      if (!m && Math.abs(s.q) < .002 && Math.abs(s.rot) < .05) s.sg = 0;   // ya volvió: la próxima vez elige su lado otra vez
      var sg2 = s.sg || 1, grueso = y ? H : W, k1 = Math.min(1, m / Math.max(1, grueso));
      var qT = L.aplasta * k1, rT = (y ? 1 : -1) * L.giro * u * sg2 * k1;   // empujado de una punta: esa punta se va más (se ladea)
      var n = Math.ceil(dt * 240), h = dt / n;
      for (var i = 0; i < n; i++) {
        s.vq += (L.aplasta_k * (qT - s.q) - L.aplasta_c * s.vq) * h; s.q += s.vq * h;
        s.vrot += (L.giro_k * (rT - s.rot) - L.giro_c * s.vrot) * h; s.rot += s.vrot * h;
      }
      /* se aplasta contra su lado de afuera (el que no toca la roca) */
      var A = y ? { x: gx, y: sg2 > 0 ? g.b : g.t } : { x: sg2 > 0 ? g.r : g.l, y: gy }, gg = { toca: m > 0, y: y, q: s.q, rot: s.rot, ax: A.x, ay: A.y };
      g.bs.forEach(function (b) { b.g = gg; if (m) { if (y) b.oy += sg2 * m; else b.ox += sg2 * m; } });
    });
  }
  /* ── Al paso de Alma (Decisión 132): la orilla que la roca toca se hunde según su material (MATERIAL.blando o
     MATERIAL.agua). F.toca: lo que tiene data-al-paso (o el material de defecto de TOCA) y se puede hundir. La deformación es
     un clip-path de su caja (nada se mueve de lugar ni cambia el diseño) y una línea de luz que sigue la orilla hundida;
     con «reducir movimiento» la física no corre. */
  function tocaMat(el) { var m = (el && (el.getAttribute("data-al-paso") || el._tocaDef)) || ""; return m === "blando" || m === "agua" ? m : ""; }
  function tocaNueva(el) { return { el: el, n: [], v: [], lado: 0, u: 0, largo: 1, eje: "y", quieta: true, grupo: (el && el.getAttribute("data-fisica-grupo")) || "", r: null, W: 0, H: 0, rad: 0, S: TOCA.margen_px, luz: "", pos: false, svg: null, txt: "", dl: "" }; }
  /* lo que solo cambia de vez en cuando (en el escaneo, cada segundo): su caja, su radio, su sombra y su luz */
  function tocaMedir(t) {
    var el = t.el, cs = w.getComputedStyle ? w.getComputedStyle(el) : null;
    t.r = el.getBoundingClientRect(); t.W = el.offsetWidth; t.H = el.offsetHeight;
    if (!cs) return;
    t.rad = parseFloat(cs.borderTopLeftRadius) || 0; t.pos = cs.position !== "static"; t.oculta = cs.opacity === "0";
    t.luz = /\binset\b/.test(String(cs.boxShadow || "")) ? (cs.getPropertyValue("--vid-luz") || "").trim() : "";   // la luz, solo si la pieza tiene su orilla de luz (el vidrio); la isla negra, no
    var S = 0; String(cs.boxShadow || "").split(/,(?![^(]*\))/).forEach(function (sh) {
      if (/\binset\b/.test(sh)) return;
      var nums = (sh.replace(/rgba?\([^)]*\)|#[0-9a-f]+/gi, "").match(/-?[\d.]+px/g) || []).map(parseFloat);
      if (nums.length >= 2) S = Math.max(S, Math.abs(nums[0]) + (nums[2] || 0) + Math.max(0, nums[3] || 0), Math.abs(nums[1]) + (nums[2] || 0) + Math.max(0, nums[3] || 0));
    });
    t.S = S + TOCA.margen_px;
  }
  function tocaEscanear() {
    var L = Array.prototype.slice.call(d.querySelectorAll("[data-al-paso]")), dichas = L.slice();
    TOCA.defecto.forEach(function (p) {
      Array.prototype.forEach.call(d.querySelectorAll(p[0]), function (el) {
        if (L.indexOf(el) >= 0 || el.hasAttribute("data-al-paso")) return;
        if (dichas.some(function (x) { return x.contains(el) || el.contains(x); })) return;   // la pieza de adentro (o de afuera) ya dice su material
        if (p[2] && !(w.getComputedStyle && w.getComputedStyle(el).position === "fixed")) return;   // solo los fijos
        el._tocaDef = p[1]; L.push(el);
      });
    });
    L = L.filter(tocaMat);
    F.toca.forEach(function (t) { if (L.indexOf(t.el) < 0) tocaSuelta(t); });
    F.toca = L.map(function (el) { var t = el._toca || (el._toca = tocaNueva(el)); if (visible(el)) tocaMedir(t); return t; });
  }
  /* quitar el recorte y la luz (la única que los quita) */
  function tocaSinRecorte(t) { var el = t.el; if (!el) return; if (t.txt) { el.style.clipPath = ""; t.txt = ""; } if (t.svg && t.dl) { t.svg.style.display = "none"; t.dl = ""; } }
  /* volver a quieta, en su forma de siempre */
  function tocaReinicia(t) { tocaSinRecorte(t); t.n = []; t.v = []; t.quieta = true; t.lado = 0; }
  /* soltarla: ya no es de la física (salió del inicio o perdió su material) */
  function tocaSuelta(t) { tocaReinicia(t); if (t.svg) { t.svg.remove(); t.svg = null; } if (t.el) t.el._toca = null; }
  /* Lo que la roca o le hace a una orilla en la caja r (en px de la pantalla): por qué lado la toca (-1: por arriba o por
     la izquierda; 1: por abajo o por la derecha; el mismo mientras dura), dónde a lo largo (u, px) y con qué fuerza (0 a 1:
     desde TOCA.alcance_px antes de tocarla hasta tocarla de lleno). */
  function tocaContacto(t, r, o, e) {
    var y = r.width >= r.height, largo = y ? r.width : r.height, a0 = y ? r.left : r.top, oc = y ? o.x : o.y, on = y ? o.y : o.x, n0 = y ? r.top : r.left, n1 = y ? r.bottom : r.right;
    var lado = t.lado || (on < (n0 + n1) / 2 ? -1 : 1), dn = lado < 0 ? n0 - on : on - n1, hx = Math.max(0, a0 - oc, oc - (a0 + largo));
    var dist = dn > 0 ? Math.hypot(dn, hx) : hx, al = TOCA.alcance_px * e;
    return { eje: y ? "y" : "x", lado: lado, u: oc - a0, largo: largo, grueso: n1 - n0, fuerza: Math.max(0, Math.min(1, (o.r + al - dist) / Math.max(1, al - TOCA.lleno_px * e))), r: o.r };
  }
  /* Un cuadro de la cuerda de una orilla (pura: la usan la página y simularToca). M: su material; c: tocaContacto (o
     fuerza 0: ya no la toca) en px del tramo recto de la orilla (largo; u desde donde empieza); e: la escala de la
     pantalla. Cada punto vuelve con su resorte y tira de sus vecinos; las dos puntas del tramo quedan en su lugar. */
  function tocaPaso(t, M, c, dt, e) {
    var N = TOCA.nodos, n = t.n, v = t.v, i, k, mx = 0;
    if (n.length !== N) { t.n = n = []; t.v = v = []; for (i = 0; i < N; i++) { n.push(0); v.push(0); } }
    if (c.fuerza > 0) { t.lado = c.lado; t.eje = c.eje; t.u = c.u; t.largo = c.largo; }
    var dx = t.largo / (N - 1), sigma = Math.max(6, Math.min(t.largo / 3, (c.r || 0) * M.ancho)), meta = c.fuerza > 0 ? Math.min(M.hunde_px * e, (c.grueso || 1e9) * TOCA.grueso_max) * c.fuerza : 0, G = [];
    for (i = 0; i < N; i++) { var q = (i * dx - t.u) / sigma; G.push(meta ? M.k * meta * Math.exp(-.5 * q * q) : 0); }
    var pasos = Math.ceil(dt * 240), h = dt / pasos;
    for (k = 0; k < pasos; k++) {
      for (i = 1; i < N - 1; i++) v[i] += (G[i] - M.k * n[i] + M.tension * (n[i - 1] + n[i + 1] - 2 * n[i]) - M.c * v[i]) * h;
      for (i = 1; i < N - 1; i++) n[i] += v[i] * h;
    }
    for (i = 0; i < N; i++) mx = Math.max(mx, Math.abs(n[i]), Math.abs(v[i]) * .05);
    t.quieta = !meta && mx < .04;
    if (t.quieta) { for (i = 0; i < N; i++) n[i] = v[i] = 0; t.lado = 0; }
    return t;
  }
  /* El cuadro de todas, en la parte de leer del bucle (mide antes de que nadie escriba). Lo que está lejos de la roca y
     quieto no se vuelve a medir: basta su caja del último escaneo. */
  function tocaCuadro(o, dt) {
    var hay = !!(o && o.fuera), e = F.esc;
    F.toca.forEach(function (t) {
      if (t.quieta) {
        if (!hay || !t.r) return;
        var R0 = t.r, lejos = Math.max(0, R0.left - o.x, o.x - R0.right, R0.top - o.y, o.y - R0.bottom);
        if (lejos > o.r + (TOCA.alcance_px + TOCA.cerca_px) * e) return;
      }
      var el = t.el;
      if (t.oculta || !visible(el)) { if (!t.quieta) tocaReinicia(t); return; }   // con opacidad 0 (la isla del iPhone sin aviso) ni se mide ni se pinta
      if (hay && o.ignora && o.ignora.indexOf(el) >= 0 && t.quieta) return;
      var r = el.getBoundingClientRect(); t.r = r; t.W = el.offsetWidth; t.H = el.offsetHeight;
      var y = r.width >= r.height, L0 = y ? t.W : t.H, G0 = y ? t.H : t.W; if (!r.width || !r.height || !L0) { if (!t.quieta) tocaReinicia(t); return; }
      if (w.getComputedStyle) t.rad = parseFloat(w.getComputedStyle(el).borderTopLeftRadius) || 0;   // su radio de ahora (la barra de arriba lo anima al crecer)
      var rad = Math.min(t.rad, G0 / 2, L0 / 2 - 1), c = hay && !(o.ignora && o.ignora.indexOf(el) >= 0) ? tocaContacto(t, r, o, e) : { fuerza: 0 };
      if (c.fuerza > 0) { var k = L0 / c.largo; c.u = c.u * k - rad; c.r *= k; c.largo = Math.max(1, L0 - 2 * rad); c.grueso = G0; t.rr = rad; }   // solo el tramo recto: las puntas redondas no se achatan
      tocaPaso(t, MATERIAL[tocaMat(el)], c, dt, e);
    });
  }
  /* Lo que va junto a una orilla que se hunde (en su grupo, data-al-paso="sigue", o dentro de ella) baja esa parte del
     hundimiento (MATERIAL[..].sigue). → { x, y } en px o null. */
  function tocaSigue(b) {
    var x = 0, y = 0, hay = false;
    F.toca.forEach(function (t) {
      if (t.quieta || !t.r || t.el === b.el || !((t.grupo && b.f.grupo === t.grupo) || t.el.contains(b.el))) return;
      var M = MATERIAL[tocaMat(t.el)], yy = t.eje === "y", N = t.n.length, L = yy ? t.r.width : t.r.height, k = L / Math.max(1, yy ? t.W : t.H), a0 = (yy ? t.r.left : t.r.top) + (t.rr || 0) * k;
      var p = ((yy ? b.cx + b.f.px : b.cy + b.f.py) - a0) / Math.max(1, t.largo * k) * (N - 1); if (p < 0 || p > N - 1) return;
      var i = Math.min(N - 2, Math.floor(p)), hd = Math.max(0, t.n[i] + (t.n[i + 1] - t.n[i]) * (p - i)) * M.sigue * -t.lado;
      if (yy) y += hd; else x += hd; hay = true;
    });
    return hay ? { x: x, y: y } : null;
  }
  /* La pinta (en la parte de escribir, con lo medido en tocaCuadro): un recorte de su caja (con su sombra de sobra por
     todos lados) con un hueco (evenodd) solo donde se hunde, entre su orilla y la cuerda: su sombra queda entera y nada se
     corta en recto. Con su luz (--vid-luz), una línea de 1 px que sigue la orilla hundida: se ve apretada, no mordida. Solo
     se escribe si cambió (en medios px). a: a lo largo de la orilla; n: hacia adentro desde la orilla tocada. */
  function tocaPinta(t) {
    var el = t.el; if (!el) return;
    if (t.quieta) { tocaSinRecorte(t); return; }
    var W = t.W, H = t.H, N = t.n.length, S = t.S, yy = t.eje === "y", L = yy ? W : H, G = yy ? H : W, a0 = t.rr || 0, dx = t.largo / (N - 1), i0 = -1, i1 = -1, i;
    if (!W || !H || !N) return;
    for (i = 0; i < N; i++) if (t.n[i] > .05) { if (i0 < 0) i0 = i; i1 = i; }
    if (i0 < 0) { tocaSinRecorte(t); return; }
    i0 = Math.max(0, i0 - 1); i1 = Math.min(N - 1, i1 + 1);
    function m(x) { return Math.round(x * 2) / 2; }
    function pt(a, n) { var q = t.lado < 0 ? n : G - n; return yy ? m(a) + "px " + m(q) + "px" : m(q) + "px " + m(a) + "px"; }
    var p = [pt(-S, -S), pt(L + S, -S), pt(L + S, G + S), pt(-S, G + S), pt(-S, -S)], luz = [], hondo = 0;
    for (i = i0; i <= i1; i++) p.push(pt(a0 + i * dx, 0));
    for (i = i1; i >= i0; i--) { var hd = Math.max(0, t.n[i]); hondo = Math.max(hondo, hd); p.push(pt(a0 + i * dx, hd)); luz.push(pt(a0 + i * dx, hd + .5).replace(/px/g, "")); }
    p.push(pt(a0 + i0 * dx, 0), pt(-S, -S));
    var txt = "polygon(evenodd," + p.join(",") + ")";
    if (txt !== t.txt) { el.style.clipPath = txt; t.txt = txt; }
    if (t.luz && t.pos) {
      var dl = "M" + luz.join("L"), op = Math.min(1, hondo / 1.5).toFixed(1);   // casi plana, casi sin luz extra
      if (!t.svg) { t.svg = d.createElementNS("http://www.w3.org/2000/svg", "svg"); t.svg.setAttribute("aria-hidden", "true"); t.svg.setAttribute("class", "al-paso-luz"); t.svg.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none;display:none"; t.svg.innerHTML = '<path fill="none" stroke-width="1" stroke-linecap="round"/>'; el.appendChild(t.svg); }
      if (t.svg.parentNode !== el) { el.appendChild(t.svg); t.dl = ""; }   // alguien reescribió su contenido
      if (dl + op !== t.dl) { var pa = t.svg.firstChild; pa.setAttribute("d", dl); pa.setAttribute("stroke", t.luz); pa.setAttribute("stroke-opacity", op); t.svg.style.display = ""; t.dl = dl + op; }
    }
  }
  /* El paso de prueba (para Juan y los bots, sin esperar la siesta): una huella del tamaño de la roca (un aro punteado, no
     otra roca) llega a la pieza por su lado abierto, pasa a lo largo y se va. que: «arriba» (la barra de arriba), «abajo»
     (el menú de abajo), «isla», o un elemento. Sus tiempos y tamaños, en TOCA.prueba. → true si arrancó. */
  function pruebaPieza(que) {
    if (que && que.nodeType === 1) return que;
    return d.querySelector(que === "abajo" ? "#tb-apps" : que === "isla" ? ".i4-f" : "#ini-arriba");
  }
  function pruebaEmpieza(que) {
    var el = pruebaPieza(que); if (!el || !visible(el)) return false;
    var r = el.getBoundingClientRect(); if (!r.width || !r.height) return false;
    var P = TOCA.prueba, e = F.esc, R = P.radio_px * e, abajo = r.top + r.height / 2 > w.innerHeight / 2, y0 = abajo ? r.top - R - P.aire_px * e : r.bottom + R + P.aire_px * e;
    var hu = F.huella || (F.huella = d.createElement("div"));
    hu.style.cssText = "position:fixed;left:0;top:0;width:" + (2 * R) + "px;height:" + (2 * R) + "px;border-radius:50%;border:2px dashed rgba(233,130,106,.75);box-sizing:border-box;pointer-events:none;z-index:2147483000;opacity:.9";
    if (!hu.isConnected) d.body.appendChild(hu);
    var ign = que === "isla" ? Array.prototype.slice.call(d.querySelectorAll('[data-fisica-grupo="arriba"]')) : [];   // por la isla: la barra de arriba no se aparta
    F.prueba = { ign: ign, t0: performance.now(), R: R, x0: r.left + r.width * .25, x1: r.left + r.width * .75, y0: y0, yLejos: abajo ? y0 - 200 * e : y0 + 200 * e };
    return true;
  }
  function pruebaRoca(now) {
    var Q = F.prueba, P = TOCA.prueba, t = (now - Q.t0) / 1000, x, y;
    if (t > P.llega_s + P.pasa_s + P.sale_s) { F.prueba = null; if (F.huella) F.huella.remove(); return null; }
    if (t < P.llega_s) { x = Q.x0; y = Q.yLejos + (Q.y0 - Q.yLejos) * (t / P.llega_s); }
    else if (t < P.llega_s + P.pasa_s) { x = Q.x0 + (Q.x1 - Q.x0) * ((t - P.llega_s) / P.pasa_s); y = Q.y0; }
    else { x = Q.x1; y = Q.y0 + (Q.yLejos - Q.y0) * ((t - P.llega_s - P.pasa_s) / P.sale_s); }
    F.huella.style.translate = (x - Q.R).toFixed(1) + "px " + (y - Q.R).toFixed(1) + "px";
    return { x: x, y: y, r: Q.R, fuera: true, ignora: Q.ign };
  }
  /* A dónde se apartan: lejos de la roca lo que haga falta para no tocarla (con aire), y entre ellos sin encimarse. */
  function apartar(B, o, dt) {
    var i, j, q;
    B.forEach(function (b) { var f = b.f; b.ox = f.fijo ? f.fijo.x : 0; b.oy = f.fijo ? f.fijo.y : 0; b.ag = !!f.ag; });
    menus(B, o, dt);   // los menús, con su rectángulo
    B.forEach(function (b) {
      var f = b.f;
      if (f.ag) { b.ox = f.ag.x - b.cx; b.oy = f.ag.y - b.cy; return; }   // agarrado: va a donde lo llevan
      if (b.g || f.dentro) return;   // un menú ya se apartó (menus); lo de adentro de un menú viaja con él
      if (!o || !o.fuera || (o.ignora && o.ignora.indexOf(b.el) >= 0)) return;   // lo que la escena tiene en la mano no huye de ella
      var dx = b.cx - o.x, dy = b.cy - o.y, dist = Math.hypot(dx, dy) || .01, rr = o.r + b.r + 10;
      if (dist < rr) { var m = Math.min(140, rr - dist); b.ox += dx / dist * m; b.oy += dy / dist * m; }
    });
    for (q = 0; q < 3; q++) for (i = 0; i < B.length; i++) for (j = i + 1; j < B.length; j++) {
      var a = B[i], b = B[j]; if (!a.ox && !a.oy && !b.ox && !b.oy) continue; if (a.ag && b.ag) continue;
      if (a.g || b.g || a.f.dentro || b.f.dentro) continue;   // los menús se apartan como un solo objeto (menus)
      var d0 = Math.hypot(a.cx - b.cx, a.cy - b.cy), min = Math.min(a.r + b.r + 4, d0);   // si ya estaban más juntos, no se separan más de lo que estaban
      var ex = (a.cx + a.ox) - (b.cx + b.ox), ey = (a.cy + a.oy) - (b.cy + b.oy), dd = Math.hypot(ex, ey) || .01;
      if (dd < min) { var e = min - dd, ka = a.ag ? 0 : b.ag ? 1 : .5, kb = 1 - ka; a.ox += ex / dd * e * ka; a.oy += ey / dd * e * ka; b.ox -= ex / dd * e * kb; b.oy -= ey / dd * e * kb; }   // el agarrado no se mueve: los demás le abren paso
    }
  }
  function bucle(now) {
    if (!F.corre) return;
    var dt = Math.min(.05, (now - F.prev) / 1000); F.prev = now; F.esc = escala(w.innerHeight);
    var k = ritmo(), dtR = dt * k;   // el reloj de la roca: la entrada y lo que suelta una escena (el Ritmo de Alma)
    if (now - F.escaneo > 1000) { F.escaneo = now; escanear(); }
    if (!F.reposo && Date.now() - F.ultimo > F.reposo_s * 1000) F.reposo = true;
    /* cuánto levitan y a qué ritmo: los dos cambian suave (al entrar en reposo o con un toque nada salta) */
    var objA = F.quieto ? 0 : F.reposo ? ORBITA.reposo : 1, objL = F.reposo ? ORBITA.lento : 1;
    F.amp += (objA - F.amp) * Math.min(1, dt * 1.2); F.lento += (objL - F.lento) * Math.min(1, dt * 1.2);
    if (!F.prueba && F.pruebaCola && F.pruebaCola.length && now - F.t0 > TOCA.prueba.espera_s * 1000) pruebaEmpieza(F.pruebaCola.shift());   // ?paso=prueba: una pieza tras otra
    var o = null; try { o = F.prueba ? pruebaRoca(now) : F.obst ? F.obst() : null; } catch (x) {}
    /* primero leer (dónde está cada uno sin lo que le sumamos), después escribir: sin forzar el diseño a cada paso */
    var B = [];
    F.els.forEach(function (el) {
      if (!visible(el)) { if (el._fiTxt) limpiar(el); return; }
      var f = fis(el);
      /* lo que aparece en los primeros segundos de la entrada (un botón que la app nativa muestra después) también cae */
      if (!f.visto) { f.visto = true; if (F.entra && now - F.entra < CAE.tarde_ms && !f.caida) lanzar(f, planear([lugar(el)], { alto: w.innerHeight, ancho: w.innerWidth, estilo: F.estilo }).cuerpos[0]); }
      var r = el.getBoundingClientRect(), lx = f.px + (f.fx || 0) + (f.cx || 0), ly = f.py + f.y + (f.fy || 0) + (f.ey || 0);
      el._fiCasa = { x: r.left + r.width / 2 - lx, y: r.top + r.height / 2 - ly };
      B.push({ el: el, f: f, rc: r, cx: r.left + r.width / 2 - lx, cy: r.top + r.height / 2 - ly, r: Math.max(r.width, r.height) / 2, w: el.offsetWidth || r.width, h: el.offsetHeight || r.height });
    });
    tocaCuadro(o, dt);   // al paso de Alma: las orillas que toca (leer y mover; la pinta va al final)
    B.forEach(function (b) {   // lo que va de viaje (llevar): el punto avanza con su curva y un arco
      var L = b.f.lleva; if (!L) return;
      var u = Math.min(1, (now - L.t0) / L.ms), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      b.f.ag = { x: L.x0 + (L.x1 - L.x0) * e + L.lado * Math.sin(Math.PI * u), y: L.y0 + (L.y1 - L.y0) * e - L.arco * Math.sin(Math.PI * u) };
      if (u >= 1) { b.f.lleva = null; L.listo(); }
    });
    apartar(B, o, dt);
    var emp = 0, VV = vidrios(B);   // los vidrios de este cuadro (el velo junto al vidrio)
    B.forEach(function (b) {
      var f = b.f, M = material(b.el), G = b.g; f.ek = G ? MATERIAL.liquido.k : 0; f.ec = G ? MATERIAL.liquido.c : 0; paso(f, f.rit || f.espera > 0 ? dtR : dt, b.ox, b.oy, M, F.esc); if (Math.hypot(f.px, f.py) > 2) emp++;
      /* la pose de una escena: giro y ancho extra; sin fija, el giro vuelve con resorte (un bamboleo) */
      f.et += dtR; if (!f.erFija && (f.er || f.erv)) { var ar = -170 * f.er - 11 * f.erv; f.erv += ar * dtR; f.er += f.erv * dtR; if (Math.abs(f.er) < .01 && Math.abs(f.erv) < .1) f.er = f.erv = 0; }
      var tj = f.etb ? f.etb * Math.sin(f.et * 2 * Math.PI * 13) : 0;
      /* levitar: la fase avanza sola (nunca t × ritmo: al cambiar el ritmo con el reposo o un toque, todos saltaban) */
      var A = F.amp * M.levita * (f.pieza ? .55 : 1) * (f.menu ? 0 : 1), th = f.fase = (f.fase + dt * 6.2832 / f.T * F.lento) % 6.2832;
      f.fx = A * ORBITA.x * Math.cos(th); f.fy = A * (Math.sin(th) + .35 * Math.sin(1.9 * th + f.ph)) / 1.35;   // un óvalo chico, cada uno a su ritmo
      var rk = Math.min(1, 80 / Math.max(40, b.r * 2));   // lo ancho (una tarjeta) se ladea menos que un botón
      var en = entrando(f, dtR); if (en) { f.cx = en.x; f.cr = en.rot * rk; }   // las otras aperturas: su pose (entrada)
      var rot = rk * (A * f.R * Math.sin(.77 * th + f.ph) + (G ? 0 : Math.max(-8, Math.min(8, f.vx * .02)))) + f.cr + f.er + tj;   // al empujarlo se ladea un poco; al bajar planeando, el vaivén; la pose de la escena
      var q = Math.max(-M.aplasta_max, Math.min(M.aplasta_max, f.q)), sx = f.s * (1 + q * CAE.ancho) * f.esx * (en ? en.sx : 1), sy = f.s * (1 - q) * (en ? en.sy : 1);
      var mx = 0, my = 0;
      if (G) {   // un menú: su aplastón y su ladeo, del grupo entero (alrededor de su lado de afuera), sin abrirse entre sus partes
        var gq = Math.max(0, G.q), gsx = G.y ? 1 + gq * MATERIAL.liquido.ancho : 1 - gq, gsy = G.y ? 1 - gq : 1 + gq * MATERIAL.liquido.ancho, ga = G.rot * Math.PI / 180;
        var vx0 = b.cx - G.ax, vy0 = b.cy - G.ay, sx0 = vx0 * gsx, sy0 = vy0 * gsy;
        mx = sx0 * Math.cos(ga) - sy0 * Math.sin(ga) - vx0; my = sx0 * Math.sin(ga) + sy0 * Math.cos(ga) - vy0;
        rot += G.rot; sx *= gsx; sy *= gsy;
      }
      var sgu = F.toca.length ? tocaSigue(b) : null; if (sgu) { mx += sgu.x; my += sgu.y; }   // junto a una orilla que se hunde: baja con ella
      var tx = (f.px + f.fx + f.cx + tj * .35) + mx, ty = (f.y + f.py + f.fy + f.ey) + my;
      var vk = veloVidrio(b, VV, b.cx + tx, b.cy + ty, b.w * Math.abs(sx) / 2, b.h * Math.abs(sy) / 2, dtR);   // detrás de un vidrio no se ve
      tx = tx.toFixed(2) + "px " + ty.toFixed(2) + "px|" + rot.toFixed(3) + "|" + sx.toFixed(4) + " " + sy.toFixed(4);
      var velo = f.espera > 0 || f.oculto; if (velo !== !!b.el._fiVelo) { b.el._fiVelo = velo; b.el.style.opacity = velo ? "0" : ""; }   // aún no cae: no se ve
      var oe = (en ? en.o : 1) * vk, op = !velo && oe < .999 ? oe.toFixed(3) : ""; if (op !== (b.el._fiOp || "")) { b.el._fiOp = op; if (!velo) b.el.style.opacity = op; }   // aparece (las otras aperturas)
      if (b.el._fiTxt !== tx) { b.el._fiTxt = tx; var p = tx.split("|"); b.el.style.translate = p[0]; b.el.style.rotate = p[1] + "deg"; b.el.style.scale = p[2]; }
    });
    F.empujados = emp;
    F.toca.forEach(tocaPinta);
    capaVuelo(B, o);   // lo que vuela, debajo de la roca
    w.requestAnimationFrame(bucle);
  }
  function despierta() { F.ultimo = Date.now(); F.reposo = false; }
  w.AlmaFisica = {
    iniciar: function (o) {
      o = o || {}; if (o.selector) F.sel = o.selector; if (o.obstaculo) F.obst = o.obstaculo; if (o.reposo_s > 0) F.reposo_s = +o.reposo_s;
      if (RM || F.corre) return !RM;
      d.addEventListener("pointerdown", despierta, true); d.addEventListener("keydown", despierta, true); d.addEventListener("pointerdown", toqueVuelo, true);
      ["pointerdown", "pointerup", "pointercancel", "click"].forEach(function (t) { w.addEventListener(t, reenvio, true); });   // lo quieto de una capa bajada (reenvio)
      F.corre = true; F.t0 = F.prev = performance.now(); escanear();
      try { if (/[?&]paso=prueba\b/.test(w.location.search)) F.pruebaCola = ["arriba", "abajo", "isla"]; } catch (x) {}
      if (o.gravedad) setTimeout(w.AlmaFisica.gravedad, +o.gravedad || 0);
      w.requestAnimationFrame(bucle); return true;
    },
    /* La entrada: caen desde arriba de la pantalla, con orden y azar (planear; semilla nueva cada vez), cada uno según su
       peso, y rebotan. op: { semilla, centro: { x, y } (de dónde sale el orden; sin él, el centro de la roca del inicio) }. */
    gravedad: function (op) {
      if (!F.corre) return false; op = op || {}; escanear(); F.entra = performance.now(); F.estilo = estiloDe(op.estilo) ? op.estilo : null;   // la apertura que toca (ENTRADA; sin estilo, la caída)
      var menos = op.menos || [], V = F.els.filter(function (el) { return visible(el) && menos.indexOf(el) < 0 && !fis(el).menu; }), H = w.innerHeight, W = w.innerWidth;
      F.plan = planear(V.map(lugar), { semilla: op.semilla, alto: H, ancho: W, centro: op.centro, estilo: F.estilo }); F.semilla = F.plan.semilla;
      juntarGrupo(V, F.plan.cuerpos);
      V.forEach(function (el, i) { lanzar(fis(el), F.plan.cuerpos[i]); });
      menos.forEach(function (el) { if (!el) return; var f = fis(el); asentar(f); f.visto = true; f.oculto = true; });   // los de la escena: escondidos en su lugar hasta que la escena los saca
      return true;
    },
    planear: planear,
    /* Las otras aperturas (ENTRADA): la pose pura de un cuerpo de un plan con estilo (para la revisión y el banco). */
    entrada: entrada,
    /* La roca entra en sintonía con el estilo (ENTRADA.roca): su pose pura (la dibuja sa-nav; la usan el banco y la revisión). */
    entradaRoca: entradaRoca,
    /* Dónde se ve un cuerpo ahora y dónde es su lugar, sin medir el diseño (para que los ojos de la roca sigan a lo que
       vuelve a su lugar: la siesta de js/sa-nav.js). → { el, x, y, casa: { x, y } (su lugar, con su nueva casa si la
       tiene), lejos (px de su lugar), agarrado } o null; sin el, la lista de todos los cuerpos que ya se dibujaron. */
    donde: function (el) {
      if (!el) return F.els.filter(function (e) { return !(e._fi && e._fi.menu); }).map(function (e) { return w.AlmaFisica.donde(e); }).filter(Boolean);
      var f = el._fi, c = el._fiCasa; if (!f || !c || !el._fiTxt) return null;
      var x = c.x + f.px + (f.fx || 0) + (f.cx || 0), y = c.y + f.py + f.y + (f.fy || 0) + (f.ey || 0), cx = c.x + (f.fijo ? f.fijo.x : 0), cy = c.y + (f.fijo ? f.fijo.y : 0);
      return { el: el, x: x, y: y, casa: { x: cx, y: cy }, lejos: Math.hypot(x - cx, y - cy), agarrado: !!f.ag };
    },
    /* Simula la caída de un cuerpo con la misma cuenta (para la revisión y los prototipos): cuadro por cuadro a fps,
       → [{ t, x, y, rot, q, v, cae }]. op: { pantalla (px de alto), deriva, fase, fps, s }. */
    simular: function (mat, alto, op) {
      op = op || {}; var M = MATERIAL[mat] || MATERIAL.vidrio, e = escala(op.pantalla), f = nuevo(false), dt = 1 / (op.fps || 60), out = [];
      lanzar(f, { alto: +alto, espera: 0, deriva: +op.deriva || 0, fase: +op.fase || 0 });
      for (var t = dt; t <= (op.s || 3) + 1e-9; t += dt) { paso(f, dt, 0, 0, M, e); out.push({ t: t, x: f.cx, y: f.y, rot: f.cr, q: f.q, v: f.v, cae: f.caida }); }
      return out;
    },
    /* Simula un menú (Decisión 040) con la misma cuenta (para la revisión): un rectángulo { l, t, r, b } en su lugar y el
       camino de la roca, roca(t) → { x, y, r } (o null: no pasea), cuadro por cuadro a fps → [{ t, x, y, q, rot, hueco }]
       (hueco: px entre el borde de la roca y el menú donde está; negativo = se enciman). */
    simularMenu: function (rect, roca, op) {
      op = op || {}; var dt = 1 / (op.fps || 60), f = nuevo(false), guarda = [F.gr, F.ro, F.rv, F.esc], out = [], L = MATERIAL.liquido;
      F.gr = {}; F.ro = F.rv = null; F.esc = 1; f.menu = true; f.grupo = "prueba"; f.dentro = false;
      var b = { el: null, f: f, cx: (rect.l + rect.r) / 2, cy: (rect.t + rect.b) / 2, w: rect.r - rect.l, h: rect.b - rect.t };
      try {
        for (var t = dt; t <= (op.s || 3) + 1e-9; t += dt) {
          var o = roca(t); b.ox = b.oy = 0;
          menus([b], o ? { x: o.x, y: o.y, r: o.r, fuera: true } : null, dt);
          f.ek = L.k; f.ec = L.c; paso(f, dt, b.ox, b.oy, MATERIAL.vidrio, 1);
          var hueco = null;
          if (o) { var qx = Math.max(rect.l + f.px, Math.min(o.x, rect.r + f.px)), qy = Math.max(rect.t + f.py, Math.min(o.y, rect.b + f.py)); hueco = Math.hypot(o.x - qx, o.y - qy) - o.r; }
          out.push({ t: t, x: f.px, y: f.py, q: b.g ? b.g.q : 0, rot: b.g ? b.g.rot : 0, hueco: hueco });
        }
      } finally { F.gr = guarda[0]; F.ro = guarda[1]; F.rv = guarda[2]; F.esc = guarda[3]; }
      return out;
    },
    /* El paso de prueba (Decisión 132): AlmaFisica.pasoPrueba("arriba" | "abajo" | "isla" | un elemento) hace pasar una huella
       del tamaño de la roca por esa pieza, sin esperar la siesta. Con «reducir movimiento» (la física no corre), false. */
    pasoPrueba: function (que) { return F.corre ? pruebaEmpieza(que) : false; },
    /* Simula una orilla al paso de Alma (Decisión 132) con la misma cuenta (para la revisión y el banco): mat («blando» o
       «agua»), rect { l, t, r, b } (quieto) y el camino de la roca, roca(t) → { x, y, r } (o null), cuadro por cuadro a
       fps → [{ t, n: [hundimiento de cada punto, px], lado, fuerza }]. */
    simularToca: function (mat, rect, roca, op) {
      op = op || {}; var dt = 1 / (op.fps || 60), t = tocaNueva(null), M = MATERIAL[mat], out = [], r = { left: rect.l, top: rect.t, right: rect.r, bottom: rect.b, width: rect.r - rect.l, height: rect.b - rect.t };
      if (!M || !M.hunde_px) return out;
      for (var s = dt; s <= (op.s || 3) + 1e-9; s += dt) {
        var o = roca(s), c = o ? tocaContacto(t, r, { x: o.x, y: o.y, r: o.r, fuera: true }, 1) : { fuerza: 0 };
        tocaPaso(t, M, c, dt, 1);
        out.push({ t: s, n: t.n.slice(), lado: t.lado, fuerza: c.fuerza, quieta: t.quieta });
      }
      return out;
    },
    caja: function (el) {
      var r = el && el.getBoundingClientRect(); if (!r) return null;
      var f = el._fiTxt ? el._fi : null, w0 = el.offsetWidth || r.width, h0 = el.offsetHeight || r.height;
      var cx = r.left + r.width / 2 - (f ? f.px + (f.fx || 0) + (f.cx || 0) : 0), cy = r.top + r.height / 2 - (f ? f.py + f.y + (f.fy || 0) + (f.ey || 0) : 0);
      return { left: cx - w0 / 2, top: cy - h0 / 2, right: cx + w0 / 2, bottom: cy + h0 / 2, width: r.width ? w0 : 0, height: r.height ? h0 : 0, x: cx, y: cy };
    },
    reposo: function (s) { F.reposo = !!s; F.ultimo = s ? 0 : Date.now(); return F.reposo; },
    quieto: function (s) { F.quieto = !!s; return F.quieto; },
    levitar: function (el, ms) { if (!el || !F.corre) return; var f = fis(el); f.lev = true; setTimeout(function () { f.lev = false; f.caida = true; f.v = 0; }, ms || 1600); },
    cuerpos: function () {
      if (!F.corre) escanear();
      return F.els.filter(function (el) { return visible(el) && !fis(el).menu; }).map(function (el) {   // un menú nunca es algo que la roca agarre
        var f = fis(el), r = el.getBoundingClientRect();
        return { el: el, id: el.id || el.getAttribute("data-a") || el.getAttribute("data-fisica-id") || el.className.toString().split(" ")[0], rect: r,
          casa: el._fiCasa || { x: r.left + r.width / 2, y: r.top + r.height / 2 }, agarrado: !!f.ag };
      });
    },
    /* ¿Lo esconde la física por un momento? El velo del vidrio (veloVidrio) o la entrada: espera su turno, lo saca una escena
       (oculto) o está apareciendo (ent). Para la página sigue en escena: quien mide si un botón «se ve» por su opacidad lo
       cuenta como visible (inicio.html, AlmaApertura.seVe). Si no, a media apertura la página creía que no estaban «Pregúntale»
       ni «Iniciar llamada» y escondía la Carpeta, que ya se veía: un objeto blanco, por un momento, arriba a la izquierda
       (Juan, 18-dic-2026; en Globo y Flotan; .github/esquina-limpia-navegador.js, 3).
       Decisión 141 (docs/decisiones/141-un-grupo-baja-entero.md) */
    velado: function (el) { var f = el && el._fi; return !!(f && (f.espera > 0 || f.oculto || f.ent || (f.vk != null && f.vk < 1))); },
    agarrar: function (el) {
      if (!el || !F.corre) return false; var f = fis(el), r = el.getBoundingClientRect();
      f.ag = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; f.lev = false; f.caida = false; f.lleva = null; return true;
    },
    llevar: function (el, x, y, op) {
      op = op || {}; if (!el || !F.corre) return Promise.resolve(false);
      var f = fis(el); if (!f.ag) w.AlmaFisica.agarrar(el);
      if (f.lleva) f.lleva.listo();
      return new Promise(function (ok) {
        f.lleva = { x0: f.ag.x, y0: f.ag.y, x1: +x, y1: +y, t0: performance.now(), ms: Math.max(60, op.ms || 900), arco: op.arco == null ? 30 : +op.arco, lado: +op.lado || 0, listo: function () { ok(true); } };
      });
    },
    mover: function (el, x, y, op) {
      if (!el || !F.corre || !(isFinite(x) && isFinite(y))) return false; var f = fis(el);
      if (!f.ag) w.AlmaFisica.agarrar(el);
      if (f.lleva) { f.lleva.listo(); f.lleva = null; }
      f.ag = { x: +x, y: +y }; f.oculto = false;
      if (op && op.ya) { var c = el._fiCasa || w.AlmaFisica.caja(el); if (c) { f.px = +x - c.x; f.py = +y - c.y; f.vx = f.vy = 0; f.y = 0; f.v = 0; f.caida = false; f.d0 = 0; } }   // ahí, sin viajar
      return true;
    },
    pose: function (el, o) {
      if (!el || !F.corre) return false; var f = fis(el); o = o || {};
      if (o.rot != null && isFinite(o.rot)) { f.er = +o.rot; f.erv = 0; }
      if (o.sx != null && isFinite(o.sx)) f.esx = +o.sx;
      if (o.tiembla != null && isFinite(o.tiembla)) f.etb = +o.tiembla;
      if (o.fija != null) f.erFija = !!o.fija;
      return true;
    },
    golpe: function (el, k) { if (!el || !F.corre) return false; var f = fis(el), M = material(el); f.vq += Math.min(M.aplasta_max, +k || 0) * CAE.golpe; return true; },
    sacudir: function (px) {
      if (!F.corre) return false; px = +px || 6;
      F.els.filter(visible).forEach(function (el) { var f = fis(el); if (f.ag || f.menu) return; f.y = Math.min(f.y, -px * (f.pieza ? .6 : 1)); f.v = 0; f.caida = true; });
      return true;
    },
    soltar: function (el, op) {
      op = op || {}; if (!el || !el._fi) return false; var f = el._fi, c = el._fiCasa;
      if (f.lleva) { f.lleva.listo(); f.lleva = null; }
      if (op.ya || op.cae || op.salto) {   // las escenas de la apertura: a su lugar ya, o cayendo con su peso desde donde está
        f.ag = null; f.fijo = null; f.erFija = false; f.etb = 0; f.esx = 1; f.oculto = false; f.lev = false;
        if (op.giro) f.erv = +op.giro;
        if (op.ya) { asentar(f); f.px = f.py = f.vx = f.vy = 0; f.er = f.erv = 0; return true; }
        if (op.cae) { f.y += f.py; f.py = 0; f.vy = 0; f.v = 0; f.caida = f.y < 0; f.rit = true; }   // cae a su lugar con su peso y rebota (la física de verdad)
        if (op.salto) { f.y = Math.min(f.y, -Math.abs(+op.salto)); f.v = 0; f.caida = true; f.rit = true; }   // un saltito y a su lugar
        return true;
      }
      if (op.volver === false && f.ag && c) f.fijo = { x: f.ag.x - c.x, y: f.ag.y - c.y };   // su nueva casa
      else if (op.volver !== false) f.fijo = null;
      f.ag = null;
      if (op.volver !== false) { f.lev = true; setTimeout(function () { f.lev = false; f.caida = true; f.v = 0; }, op.ms || 900); }   // vuelve levitando y al llegar cae
      return true;
    },
    estado: function () { return { corre: F.corre, cuerpos: F.els.length, empujados: F.empujados, reposo: F.reposo, rm: RM, cae: CAE, material: MATERIAL, orbita: ORBITA, entrada: ENTRADA, estilo: F.estilo || "cae", semilla: F.semilla, plan: F.plan, bajas: F.bajas.length, vuelan: F.els.filter(function (el) { var f = el._fi; return f && (f.espera > 0 || !!f.d0 || !!f.ent || !!f.ag || !!f.lleva || !!f.lejos); }).length,
      toca: F.toca.map(function (t) { return { que: t.el.id || t.el.className, material: tocaMat(t.el), lado: t.lado, quieta: t.quieta, hunde: +Math.max.apply(null, t.n.concat([0])).toFixed(2) }; }), tocaTabla: TOCA,
      menus: Object.keys(F.gr).map(function (k) { var g = F.gr[k]; return { grupo: k, lado: g.sg, aplasta: +g.q.toFixed(4), giro: +g.rot.toFixed(3) }; }) }; }
  };
  /* Una pantalla viva a la vez (Juan, 5-dic-2026: «la prueba se cae cada vez que toco una opción»): con una prueba abierta
     encima (js/sa-prueba.js avisa «sa-tapa»), la física de lo que quedó debajo se detiene; al cerrarla sigue donde estaba. */
  if (w.addEventListener) w.addEventListener("sa-tapa", function (e) {
    var on = !!(e && e.detail && e.detail.on);
    if (on && F.corre) { F.tapada = true; F.corre = false; }
    else if (!on && F.tapada) { F.tapada = false; if (!F.corre) { F.corre = true; F.prev = performance.now(); w.requestAnimationFrame(bucle); } }
  });
})(window, document);

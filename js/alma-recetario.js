/* ═══ RECETARIO DE ALMA (Juan, 12-dic-2026; specs/2026-12-12-recetario) ════════════════════════════════════════════════
   El Recetario vive en Cocina (alma/cocina.html), arriba del control del Joule. Juan eligió mirando el banco de prueba:
   «Quería el A en modo horizontal (iPad). En modo vertical quería el modo historias, B. Y el C lo utilizáramos cada vez que
   en el B se presione el botón Cocinar esta: que se abra hacia arriba con estilo documental.»
     · Pantalla horizontal → la biblioteca A (como Netflix): la receta destacada con su video, «Nuevas esta semana», «Tus
       favoritas» y una fila por categoría.
     · Pantalla vertical → la biblioteca B (historias): círculos de categorías, el feed a pantalla completa que se sube con el
       dedo y la rueda del término.
     · «Cocinar esta» (B) y «Cocinar» (A) → el documental C sube desde abajo: «Capítulo · La hamburguesa» sobre el video, los
       pasos como escenas en una línea de tiempo y el término en un mosaico de 3 con solo el elegido corriendo.
   Video solo en los pasos de acción (meter la bolsa, sellar) y uno por término; los demás pasos con foto. Las recetas usan
   solo DATOS de otras fuentes (temperaturas, tiempos, orden) con palabras de Alma; nunca su texto, fotos ni videos.
   «Cocinar con el Joule» usa el mismo puente que Ajustes del Joule (webkit.messageHandlers.alma, accion "joule"); sin la app
   (en el navegador o en el banco de prueba) el Joule se simula, más rápido, y lo dice.
   Las favoritas se guardan en el usuario (Hub: recetarioFavoritas · recetarioFavorita, apps-script/recetario.js) con una
   copia en el aparato para pintar al instante. UN solo lugar arma cada pantalla: pintarBib (A o B) y pintarDoc (C).
   Chef del día (H7, apps-script/recetariochef.js): un renglón en A y un círculo en B con el chef de hoy (Chef's Table, con
   palabras de Alma) y sus últimos 7; al tocarlo sube su ficha por el mismo documental (E.dpant 'chef'): historia, receta,
   crédito con el enlace a la fuente y el clip solo si está aceptado (si no, la foto o el color). «Cocinar esta» pide los
   demás clips (recetarioChefCocinar), solo entonces. Lo que llega del Hub se pinta siempre escapado (esc).
   Juan, 12-dic-2026 (al probarlo en el iPhone): «En la vista vertical solo aparecen 2 historias, pero no aparecen con el
   círculo de miniatura… La del chef de la semana siempre debería estar como la principal… en horizontal no se ve nada
   bien». Por eso: cada círculo de B lleva su miniatura (la foto final, o un dibujo de su categoría, o el monograma del chef con su
   color: nunca un disco liso) y su nombre corto; el Chef del día va primero y más grande, con el anillo coral, y guarda su
   lugar mientras llega del Hub. En horizontal (A) el Chef del día es la portada a pantalla completa y abajo se desliza un
   estante con la receta destacada y las nuevas; lo demás, bajando. Sin Chef del día, la portada es la receta destacada.
   LA PORTADA ES LA FOTO FINAL (Juan, 12-dic-2026): «El producto final tiene que verse al principio y al final. La foto de
   portada de cada receta tiene que ser la foto final: esa última foto que muestra el producto o el platillo.» La foto final
   de una receta es la de su ÚLTIMO paso (su foto, o la portada de su video) y la da solo fotoFinal(); toda portada (la
   tarjeta, el círculo, la portada de A, la de la historia en B y la del documental C) se pinta con portada(). Sin foto final
   se ve el dibujo de su categoría y la receta queda en sinFotoFinal(); nunca la foto de un paso a medias. El Chef del día usa
   su foto_final (chefFinal) cuando la tiene. Decisión 043 (docs/decisiones/043-portada-foto-final.md).
   LAS FORMAS DE HACERLA (Juan, 31-dic-2026; Decisión 265 (docs/decisiones/265-formas-de-hacer-una-receta.md)): en la portada del
   documental, una tarjeta por forma (sous vide, sartén, plancha, freidora de aire); al tocarla cambian las escenas, los utensilios
   y el tiempo. Los datos y las tarjetas son de js/alma-cocina-formas.js; aquí solo cambia PASOS (ponForma). Término y Joule son del
   sous vide: cualquier botón del Joule vuelve a esa forma sin cambiar la que se recuerda.
   Check: .github/recetario.js, .github/recetario-chef.js y .github/cocina-formas.js. */
(function (w) {
  'use strict';
  var d = w.document;

  /* ── LA ÚNICA TABLA de temperatura y tiempo de la carne molida (31-dic-2026, por seguridad). min: los minutos desde que la bolsa entra
     al agua ya caliente, para una torta de hasta 2,5 cm que sale de la refri (Baldwin, Sous Vide, Tabla 5.1, fila de 25 mm:
     https://douglasbaldwin.com/sous-vide.html). Nunca menos de 56 °C ni menos minutos que esa fila: 52 °C queda
     fuera de su tabla (con su modelo, casi 8 h) y 1 h a 58 °C es poco. La fuente no trae tiempos desde congelada: con su mismo
     modelo salen de 16 a 25 min más, y aquí se suma 1 h (CONGELADA). Todo lo demás (los chips, el Joule, los atajos de Ajustes del
     Joule y lo que sabe Alma) lee de aquí. Lo cuida .github/hamburguesa-segura.js.
     Decisión 261 (docs/decisiones/261-carne-molida-segura.md) ── */
  var CONGELADA = 60;
  var TERM = [
    { c: 56, min: 135, n: 'Rosada pareja', d: 'Rosada de orilla a orilla y muy jugosa.', clip: 'termino_56', fav: true },
    { c: 58, min: 105, n: 'Término medio', d: 'Apenas rosada al centro.', clip: 'termino_58' },
    { c: 60, min: 90, n: 'Bien cocida', d: 'Sin rosado, pero sigue jugosa.', clip: 'termino_60' }
  ];
  var RIESGO = 'Niños, embarazadas, mayores o defensas bajas: 71 °C en el centro.';
  var PASOS = [
    null,
    { t: 'Forma las tortas', c: 'Formar', d: 'Tortas de 2 cm de alto, sin apretar la carne. Un hoyito al centro con el pulgar para que no se inflen.', img: 'f1' },
    { t: 'Sal y pimienta', c: 'Sazonar', d: 'Por los dos lados, justo antes de embolsar.', img: 'f2' },
    { t: 'Embolsa sin aire', c: 'Embolsar', d: 'Una torta por bolsa, en una sola capa. Mete la bolsa abierta en agua para que salga el aire y ciérrala.', img: 'f3' },
    { t: 'Elige el término', c: 'Término', tipo: 'termino' },
    { t: 'Mete la bolsa al agua', c: 'Al agua', d: 'Cuando el Joule diga que el agua está lista, mete la bolsa con cuidado. Que quede toda bajo el agua.', clip: 'meter_bolsa', tipo: 'bolsa' },
    { t: 'Espera', c: 'Esperar', tipo: 'joule' },
    { t: 'Seca', c: 'Secar', d: 'Saca la torta de la bolsa y sécala bien con papel. Seca, la costra sale mejor.', img: 'f4' },
    { t: 'Sella', c: 'Sellar', d: 'Sartén muy caliente con un poco de aceite: 45 a 60 segundos por lado, nada más.', clip: 'sellar' }
  ];
  var N = PASOS.length - 1;
  var RECETA = { id: 'hamburguesa-sous-vide', nombre: 'Hamburguesa sous vide', cat: 'Hamburguesas', k: 'hamb', pasos: PASOS, capitulo: 'La hamburguesa',
    desc: 'Jugosa de orilla a orilla. El agua hace el trabajo; la sartén pone la costra.', lema: 'El agua hace el trabajo. La sartén pone la costra.' };
  /* La forma de ahora: PASOS y N son los de esa forma. Sin js/alma-cocina-formas.js, el sous vide de siempre. */
  var SV = 'sousvide', forma = SV, BASE = PASOS;
  function CF() { return w.CocinaFormas && w.CocinaFormas.forma(RECETA.id, forma) ? w.CocinaFormas : null; }
  function ponForma(k) { var C = w.CocinaFormas; forma = C && C.forma(RECETA.id, k) ? k : SV; PASOS = forma === SV ? BASE : [null].concat(C.pasos(RECETA.id, forma, BASE)); N = PASOS.length - 1; }
  function formaDe() { return forma === SV ? null : w.CocinaFormas.forma(RECETA.id, forma); }
  function nombreForma() { var f = formaDe(); return (f && f.nombre) || RECETA.nombre; }
  /* Los videos (públicos, por su dirección; no van al repo). Para cambiar uno, cambia solo su url. */
  var CLIPS = {
    termino_56: { url: 'https://d8j0ntlcm91z4.cloudfront.net/user_3Ea6vBfkJfUdpC9fvMdek39SfGS/hf_20261212_123856_65808ba6-efa7-4c8b-b3b0-208858e2597d.mp4', poster: 'p56' },
    termino_58: { url: 'https://d8j0ntlcm91z4.cloudfront.net/user_3Ea6vBfkJfUdpC9fvMdek39SfGS/hf_20261212_123857_ce11d189-7a77-45ec-a2ee-5731270c3cfc.mp4', poster: 'p58' },
    termino_60: { url: 'https://d8j0ntlcm91z4.cloudfront.net/user_3Ea6vBfkJfUdpC9fvMdek39SfGS/hf_20261212_123859_ce6b3516-b715-48e8-9123-7607b6bd503b.mp4', poster: 'p60' },
    meter_bolsa: { url: 'https://d8j0ntlcm91z4.cloudfront.net/user_3Ea6vBfkJfUdpC9fvMdek39SfGS/hf_20261212_123856_f4372ee0-ac41-49c7-8dee-621dfadad313.mp4', poster: 'pbolsa' },
    sellar: { url: 'https://d8j0ntlcm91z4.cloudfront.net/user_3Ea6vBfkJfUdpC9fvMdek39SfGS/hf_20261212_123857_6c3c66ce-66eb-4eb7-88a2-f602c66ab2b6.mp4', poster: 'psellar' }
  };
  /* Tarjetas de relleno: el agente que busca recetas las llena después (spec, T2). Tocarlas dice «Pronto». */
  var CATS = [
    { k: 'carne', n: 'Carne', col: '#4A1F1A', r: ['Ojo de bife', 'Bife de chorizo', 'Costillas 24 h', 'Lomo de cerdo'] },
    { k: 'hamb', n: 'Hamburguesas', col: '#5C3218', r: ['*', 'Con queso fundido', 'De cordero', 'Doble'] },
    { k: 'huevos', n: 'Huevos', col: '#7E6024', r: ['Huevo a 63 °C', 'Revueltos suaves', 'Yemas curadas', 'Pochados'] },
    { k: 'pollo', n: 'Pollo', col: '#6E4222', r: ['Pechuga jugosa', 'Muslos crujientes', 'Pollo al limón', 'Alitas'] },
    { k: 'pescado', n: 'Pescado', col: '#1F3A4A', r: ['Salmón a 50 °C', 'Bacalao', 'Atún sellado', 'Pulpo tierno'] },
    { k: 'verduras', n: 'Verduras', col: '#2E4A2A', r: ['Zanahorias glaseadas', 'Espárragos', 'Papas cremosas', 'Remolacha'] },
    { k: 'postres', n: 'Postres', col: '#4A2440', r: ['Crème brûlée en frasco', 'Flan', 'Peras al vino', 'Dulce de leche'] }
  ];
  var NUEVAS = [['*'], ['Huevo a 63 °C', '#7E6024'], ['Salmón a 50 °C', '#1F3A4A'], ['Zanahorias glaseadas', '#2E4A2A'], ['Pechuga jugosa', '#6E4222']];
  var FEED = [['Huevo a 63 °C', '#7E6024', 'Huevos'], ['Salmón a 50 °C', '#1F3A4A', 'Pescado'], ['Ojo de bife', '#4A1F1A', 'Carne']];

  var o = {}, raiz = null, bib = null, doc = null, toastEl = null;
  var E = { term: 56, cong: false, dpant: 'portada', paso: 1, abierto: false, favs: {}, chefDia: '' };
  var CH = { hoy: null, ultimos: [], cargando: false };   // el Chef del día (recetarioChef): hoy y hasta 7 días antes
  var J = { st: 'apagado', temp: 0, t0: 20, obj: 0, total: 0, rest: 0, iv: 0, sim: false, ignora: {} };
  var Jn = {};   // lo último que dijo el Joule real (AlmaJoule.evento)
  var vistaBib = '', mq = null, ioBib = null, quitarBib = [], quitarDoc = [], tt = 0;

  /* ── Ayudas ── */
  function iFav() { for (var i = 0; i < TERM.length; i++) if (TERM[i].fav) return i; return 0; }
  function iDe(c) { for (var i = 0; i < TERM.length; i++) if (TERM[i].c === c) return i; return iFav(); }
  function tDe(c) { return TERM[iDe(c)]; }
  /* Los minutos mínimos de la carne molida a esa temperatura (la fila de TERM de esa o de la de abajo); null si es menos que el
     término más bajo: eso ya queda fuera de la tabla. */
  function minimoDe(t, cong) {
    var m = null; TERM.forEach(function (x) { if (x.c <= t) m = x.min; });
    return m == null ? null : m + (cong ? CONGELADA : 0);
  }
  function minutos() { return minimoDe(E.term, E.cong); }
  function nota() { return 'Tortas de hasta 2,5 cm, desde que entran al agua.' + (E.cong ? ' Ya suma 1 h por congelada.' : ''); }
  /* La hamburguesa que ya está en el Joule (de esta página, de Ajustes o del otro aparato) con menos temperatura o menos tiempo
     del seguro, p. ej. una que empezó a 52 °C antes del 31-dic-2026: dice cómo terminarla. '' si va bien o si no es la hamburguesa. */
  function poca() {
    var c = Jn.coccion, t = J.obj || (c && c.objetivo) || 0; if (J.st === 'apagado' || J.sim || !c || !c.activa || c.receta !== RECETA.nombre || !t) return '';
    var m = minimoDe(t), va = +c.minutos || 0;
    if (m != null && (!va || va >= m)) return '';
    return (m == null ? gr(t) + ' °C es poco para carne molida.' : fmt(va) + ' a ' + gr(t) + ' °C es poco para carne molida.') + ' Termínala en la sartén hasta 71 °C en el centro.';
  }
  function fmt(min) { min = Math.max(0, Math.round(min)); var h = Math.floor(min / 60), m = min % 60; return (h ? h + ' h' : '') + (h && m ? ' ' : '') + (m || !h ? m + ' min' : ''); }
  /* «Lista a las 7:40 p. m.»: en 12 horas con SAHora (js/sa-hora.js: Cocina lo carga en <head> y el banco de prueba lo trae adentro). */
  function aLas(min) { var x = new Date(Date.now() + min * 60000); return w.SAHora ? w.SAHora.texto(x) : ''; }
  function gr(t) { var m = Math.round(t * 2) / 2; return m % 1 ? Math.floor(m) + ',5' : String(m); }
  function agua(t) { return (Math.round(t * 10) / 10).toFixed(1).replace('.', ',').replace(',0', ''); }
  /* La temperatura a la que va el Joule: la suya mientras trabaja, si no la del término elegido. */
  function meta() { return J.st !== 'apagado' && J.obj ? J.obj : E.term; }
  function img(k) { return o.img ? o.img(k) : ''; }
  function esFav() { return !!E.favs[RECETA.id]; }
  function horizontal() { return o.orient === 'A' ? true : o.orient === 'B' ? false : !!(mq && mq.matches); }
  function vid(k, extra) {
    var c = CLIPS[k];
    return '<video muted playsinline loop preload="metadata" poster="' + img(c.poster) + '" data-src="' + c.url + '" data-clip="' + k + '"' + (extra || '') + '></video>';
  }
  function foto(k) { return '<img class="foto" alt="" src="' + img(k) + '">'; }
  function media(p) { return p.clip ? vid(p.clip) : p.src ? '<img class="foto" alt="" src="' + p.src + '">' : foto(p.img); }
  /* ── La portada: la foto del platillo terminado (Decisión 043) ──
     fotoFinal(r): la foto del ÚLTIMO paso de la receta (su foto, o la portada de su video); si el último paso no tiene, ''
     (nunca la de un paso anterior: un paso a medias no es el platillo). portada(r, clase): esa foto, o el dibujo de su
     categoría sobre su color. Ninguna portada pide img() ni vid() por su cuenta (lo revisa .github/recetario.js). */
  function fotoFinal(r) {
    var l = (r && r.pasos) || [], p = l[l.length - 1], c = p && p.clip && CLIPS[p.clip];
    return (p && (p.img || (c && c.poster))) || '';
  }
  function portada(r, clase) {
    var k = fotoFinal(r), cls = clase ? ' class="' + clase + '"' : '';
    if (k) return '<img' + cls + ' alt="" src="' + img(k) + '">';
    var col = '#4A1F1A'; CATS.forEach(function (x) { if (x.k === r.k) col = x.col; });
    return '<span' + cls + ' style="position:absolute;inset:0;display:grid;place-items:center;color:#F6E7D3;background:radial-gradient(100% 100% at 30% 25%,' + col + ',#0B0A09 115%)">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:34%;max-width:96px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round">' + (DIBUJO[r.k] || DIBUJO.carne) + '</svg></span>';
  }
  /* Las recetas con pasos que todavía no tienen foto final (se ven con su dibujo): quedan anotadas aquí y en el check. */
  function sinFotoFinal() { return [RECETA].filter(function (r) { return !fotoFinal(r); }).map(function (r) { return r.id; }); }
  function chips() { return '<div class="chips"><span class="chip" data-t="hchip">' + fmt(minutos()) + '</span><span class="chip" data-t="gchip">' + E.term + ' °C</span><span class="chip">' + (BASE.length - 1) + ' pasos</span></div>'; }
  function tarj(nom, col) {
    if (nom === '*') return '<button type="button" class="tarj con" data-acc="receta">' + portada(RECETA) + '<span>' + RECETA.nombre + '</span></button>';
    return '<button type="button" class="tarj" data-acc="relleno" style="background:linear-gradient(160deg,' + col + ',#141110)"><em>Pronto</em><span>' + nom + '</span></button>';
  }
  /* ── Chef del día ── */
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function color(c) { return /^#[0-9A-Fa-f]{6}$/.test(c && c.color || '') ? c.color : '#4A1F1A'; }
  function dosD(n) { return (n < 10 ? '0' : '') + n; }
  function hoyLocal() { var x = new Date(); return x.getFullYear() + '-' + dosD(x.getMonth() + 1) + '-' + dosD(x.getDate()); }
  function diaCorto(dia) {
    var x = new Date(dia + 'T12:00:00'), ay = new Date(); ay.setDate(ay.getDate() - 1);
    if (dia === hoyLocal()) return 'hoy';
    if (dia === ay.getFullYear() + '-' + dosD(ay.getMonth() + 1) + '-' + dosD(ay.getDate())) return 'ayer';
    return ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'][x.getDay()] + ' ' + x.getDate();
  }
  /* «Massimo Bottura» → «Bottura» y «MB»; «Norma Listman y Saqib Keval» → «Listman y Keval» y «LK»; sin apodos «…». */
  function chefPartes(n) { return String(n || '').replace(/«[^»]*»\s*/g, '').trim().split(/\s+y\s+/).map(function (p) { return p.trim().split(/\s+/); }); }
  function chefCorto(n) { return chefPartes(n).map(function (w) { return w[w.length - 1]; }).join(' y '); }
  function iniciales(n) {
    var ps = chefPartes(n), w = ps[0] || [''];
    return (ps.length > 1 ? ps.map(function (x) { return x[x.length - 1].charAt(0); }).join('') : w[0].charAt(0) + (w.length > 1 ? w[w.length - 1].charAt(0) : '')).toUpperCase().slice(0, 2);
  }
  /* El fondo del chef: su color y su monograma. Va siempre debajo del clip o de la foto: si tardan o fallan, se ve esto. */
  function chefFondo(c) { return '<span class="cfondo" style="background:radial-gradient(120% 90% at 30% 20%,' + color(c) + ',#0B0A09 92%)"><b class="mono">' + esc(iniciales(c.chef)) + '</b></span>'; }
  function chefDe(dia) { var l = CH.hoy ? [CH.hoy].concat(CH.ultimos) : []; for (var i = 0; i < l.length; i++) if (l[i].dia === dia) return l[i]; return CH.hoy; }
  /* La foto final del Chef del día (la del platillo terminado; Decisión 043): la única que lee foto_final. */
  function chefFinal(c) { return /^https:\/\//.test((c && c.foto_final) || '') ? c.foto_final : ''; }
  /* La portada de A: la foto final si la tiene; si no, el clip aceptado (el Hub solo manda esos); si no, el color del chef. */
  function chefPortada(c) {
    var f = chefFinal(c);
    return f ? chefFondo(c) + '<img class="foto" alt="" src="' + esc(f) + '">' : chefMedia(c);
  }
  /* La ficha: el clip si está aceptado, con la foto final de portada; si no, la foto final; si no, el color del chef. */
  function chefMedia(c) {
    var u = /^https:\/\//.test(c.clip_url || '') ? c.clip_url : '', f = chefFinal(c);
    if (u) return chefFondo(c) + '<video class="sobre" muted playsinline loop preload="metadata"' + (f ? ' poster="' + esc(f) + '"' : '') + ' data-src="' + esc(u) + '" data-clip="chef"></video>';
    if (f) return chefFondo(c) + '<img class="foto" alt="" src="' + esc(f) + '">';
    return chefFondo(c);
  }
  /* La tarjeta de un chef de los días anteriores: su foto o su monograma, el día arriba y el nombre abajo. */
  function tarjChef(u) {
    var f = chefFinal(u);
    return '<button type="button" class="tarj con tchef" data-acc="chef" data-v="' + esc(u.dia) + '" aria-label="' + esc(u.chef) + '">' + chefFondo(u) + (f ? '<img alt="" src="' + esc(f) + '">' : '') + '<em>' + diaCorto(u.dia) + '</em><span>' + esc(chefCorto(u.chef)) + '</span></button>';
  }
  /* La portada de A: el Chef del día a pantalla completa (su clip, su foto o su monograma), al frente. */
  function portadaChef(c) {
    return '<div class="hvid">' + chefPortada(c) + '</div><div class="hvelo"></div>' +
      '<div class="txt"><span class="cap">Chef del día · ' + esc(c.ciudad) + '</span><h2>' + esc(c.chef) + '</h2><p class="rest">' + esc(c.restaurante) + '</p><p class="hist">' + esc(c.historia) + '</p>' +
      '<div class="acc"><button type="button" class="btn" data-acc="chef" data-v="' + esc(c.dia) + '">Ver la receta</button><span class="de">de Chef’s Table, contado por Alma</span></div></div>';
  }
  /* Los chefs de los días anteriores, en su fila (más abajo en A). */
  function filaChef(fila) {
    if (!CH.hoy || !CH.ultimos.length) return '';
    return fila('Chef del día', 'los días anteriores', CH.ultimos.map(tarjChef).join(''));
  }
  function corazon(cls) { return '<button type="button" class="corazon ' + (cls || 'btn borde') + '" data-acc="fav" aria-pressed="' + esFav() + '" aria-label="Favorita">' + (esFav() ? '♥' : '♡') + '</button>'; }

  /* ── El Joule en la pantalla ── */
  function jTxt() {
    if (J.st === 'calentando') return 'calentando · <b>' + agua(J.temp) + ' °C</b> de ' + gr(meta()) + ' °C';
    if (J.st === 'listo') return 'agua lista a <b>' + gr(meta()) + ' °C</b> · mete la bolsa';
    if (J.st === 'cocinando') return gr(meta()) + ' °C · faltan <b>' + fmt(J.rest) + '</b>';
    if (J.st === 'terminado') return '<b>¡lista!</b> Aguanta hasta 1 h más en el agua';
    return '';
  }
  function jbar() { return J.st === 'apagado' ? '' : '<button type="button" class="jbar" data-acc="joule"><i></i><span>Joule' + (J.sim ? ' simulado' : '') + ' · <span data-j="bar">' + jTxt() + '</span></span></button>'; }
  function jchipTxt() { return J.st === 'calentando' ? agua(J.temp) + ' °C de ' + gr(meta()) + ' °C' : J.st === 'listo' ? 'agua lista' : J.st === 'cocinando' ? 'faltan ' + fmt(J.rest) : '¡lista!'; }
  function jchip() { return J.st === 'apagado' || (E.paso === 6 && forma === SV) ? '' : '<button type="button" class="jchip" data-acc="joule"><i></i>Joule · <span data-j="chip">' + jchipTxt() + '</span></button>'; }
  function pildora() {
    if (J.st !== 'apagado') return jchipTxt();
    if (!o.nativo) return 'Joule';
    return Jn.listo ? 'Joule conectado' : 'Joule';
  }
  function tiempoCtl() {
    return '<div class="tiempo"><div><b data-t="horas">' + fmt(minutos()) + '</b> <span data-t="grados">a ' + E.term + ' °C</span><small data-t="nota">' + nota() + '</small></div>' +
      '<button type="button" class="sw" data-acc="cong" aria-pressed="' + E.cong + '"><i></i>Congelada</button></div>';
  }
  function cocinarBtn() {
    if (J.st !== 'apagado') return '<button type="button" class="btn ambar ancho" data-acc="joule">Ver el Joule</button>';
    return '<button type="button" class="btn ambar ancho" data-acc="cocinar" data-t="cocinar">Cocinar con el Joule · ' + E.term + ' °C</button>';
  }
  function bolsaBtn() {
    if (J.st === 'apagado') return '<button type="button" class="btn ambar ancho" data-acc="cocinar" data-t="cocinar">Cocinar con el Joule · ' + E.term + ' °C</button>';
    if (J.st === 'calentando') return '<button type="button" class="btn ancho" disabled data-j="espera">Calentando el agua… ' + agua(J.temp) + ' °C</button>';
    if (J.st === 'listo') return '<button type="button" class="btn ambar ancho" data-acc="meti">Ya metí la comida</button>';
    return '<button type="button" class="btn borde ancho" data-acc="ir" data-v="6">Ver el Joule</button>';
  }
  function progreso() {
    if (J.st === 'calentando') return Math.max(0, Math.min(1, (J.temp - J.t0) / Math.max(1, meta() - J.t0)));
    if (J.st === 'cocinando') return 1 - J.rest / Math.max(1, J.total);
    return J.st === 'apagado' ? 0 : 1;
  }
  function jPeq() { return { calentando: 'calentando el agua', listo: 'agua lista', cocinando: 'faltan ' + fmt(J.rest), terminado: 'lista' }[J.st] || 'apagado'; }
  function anilloHtml() {
    var r = 44, L = 2 * Math.PI * r;
    return '<div class="anillo"><svg viewBox="0 0 100 100"><circle class="fondo" cx="50" cy="50" r="' + r + '"/><circle class="prog" data-j="anillo" cx="50" cy="50" r="' + r + '" stroke-dasharray="' + L.toFixed(1) + '" stroke-dashoffset="' + (L * (1 - progreso())).toFixed(1) + '"/></svg>' +
      '<div class="centro"><b data-j="grande">' + (J.st === 'calentando' ? agua(J.temp) : gr(meta())) + ' °C</b><small data-j="peq">' + jPeq() + '</small></div></div>';
  }
  function jouleHtml() {
    var h, p, b = '';
    if (J.st === 'apagado') { h = 'El Joule está apagado'; p = 'Elige el término en la escena 4 y toca «Cocinar con el Joule».'; b = '<button type="button" class="btn ambar" data-acc="ir" data-v="4">Ir a elegir el término</button>'; }
    else if (J.st === 'calentando') { h = 'Calentando el agua'; p = 'Te aviso cuando llegue a ' + gr(meta()) + ' °C. Mientras, embolsa la carne.'; }
    else if (J.st === 'listo') { h = 'El agua está lista'; p = 'Mete la bolsa y toca el botón.'; b = '<button type="button" class="btn ambar" data-acc="meti">Ya metí la comida</button>'; }
    else if (J.st === 'cocinando') { h = 'Cocinando'; p = 'Lista a las <span data-j="hora">' + aLas(J.rest) + '</span>. Puedes dejar el teléfono: el Joule sigue solo.'; }
    else { h = '¡Lista!'; p = 'Puede quedarse hasta 1 h más en el agua sin pasarse.'; b = '<button type="button" class="btn ambar" data-acc="ir" data-v="7">Siguiente: secar</button>'; }
    return '<div class="joule"><span class="cap">Joule' + (J.sim ? ' simulado' : '') + ' · ' + gr(meta()) + ' °C' + (tDe(E.term).c === Math.round(meta()) ? ' · ' + tDe(E.term).n : '') + '</span>' + anilloHtml() + '<h3>' + h + '</h3><p>' + p + '</p>' + (poca() ? '<p class="rc-poca" role="alert">' + poca() + '</p>' : '') + b +
      (J.st !== 'apagado' && J.st !== 'terminado' ? '<button type="button" class="detener" data-acc="detener">Detener el Joule</button>' : '') + '</div>';
  }
  function arriba() {
    return '<div class="rc-top"><span class="rc-tt">Cocina<small>Recetario de Alma</small></span>' +
      '<button type="button" class="rc-jl' + (J.st !== 'apagado' || Jn.listo ? ' vivo' : '') + '" data-acc="ajustes" aria-label="El Joule"><i></i><span data-j="pill">' + pildora() + '</span></button></div>';
  }

  /* ── A · biblioteca horizontal (como Netflix) ── */
  /* La receta destacada como tarjeta ancha del estante (cuando la portada es del Chef del día). */
  function tarjDestacada() {
    return '<button type="button" class="tarj con ancha" data-acc="receta">' + portada(RECETA) + '<em>Destacada · ' + RECETA.cat + '</em>' +
      '<span><b>' + RECETA.nombre + '</b><small><small data-t="hchip">' + fmt(minutos()) + '</small> · <small data-t="gchip">' + E.term + ' °C</small> · ' + N + ' pasos</small><i class="ir">▶ Cocinar</i></span></button>';
  }
  /* A: la portada llena la pantalla (el Chef del día, o la receta destacada si no hay chef) con el estante abajo, que se
     desliza de lado; lo demás (los chefs anteriores, Tus favoritas, las categorías) sigue bajando. */
  function bibA() {
    var c = CH.hoy, h = '<div class="vA' + (J.st !== 'apagado' ? ' conj' : '') + '">' + arriba() + '<div class="desliza scroll"><section class="portada' + (c ? ' conchef' : '') + '">';
    if (c) h += portadaChef(c);
    else h += '<div class="hvid">' + portada(RECETA, 'foto') + '</div><div class="hvelo"></div>' +
      '<div class="txt"><span class="cap">Destacada de la semana · ' + RECETA.cat + '</span><h2>' + RECETA.nombre + '</h2><p>' + RECETA.desc + '</p>' + chips() +
      '<div class="acc"><button type="button" class="btn" data-acc="receta">▶ Cocinar</button>' + corazon() + '</div></div>';
    h += '<div class="estante">' + fila('Nuevas esta semana', 'se renuevan cada lunes', (c ? tarjDestacada() : '') + NUEVAS.filter(function (x) { return !c || x[0] !== '*'; }).map(function (x) { return tarj(x[0], x[1]); }).join('')) + '</div></section>';
    h += filaChef(fila);
    h += fila('Tus favoritas', 'se quedan para siempre', esFav() ? tarj('*') : '<div class="tvacia">Toca ♡ en una receta y se queda aquí.</div>');
    CATS.forEach(function (k) { h += fila(k.n, '', k.r.map(function (n) { return tarj(n, k.col); }).join('')); });
    return h + '</div>' + jbar() + '</div>';
    function fila(t, s, cont) { return '<div class="grupo"><div class="fila-t"><b>' + t + '</b><small>' + s + '</small></div><div class="filaH">' + cont + '</div></div>'; }
  }

  /* ── B · biblioteca vertical (historias) ── */
  /* Las miniaturas de las historias: la portada (foto final) donde hay receta; si no, el dibujo de su categoría sobre su color. */
  var DIBUJO = {
    fav: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    carne: '<path d="M6 8.5C7.5 5.5 10.5 4 14 4.5c4 .6 6.5 3.6 6 7.2-.5 3.4-3.6 4.6-6 5.4-2.2.8-3 3-5.6 2.9C5.6 19.8 3.6 17 4 14c.3-2.2 1-3.5 2-5.5z"/><circle cx="14.2" cy="10.4" r="2.2"/>',
    huevos: '<path d="M12 3.5c-3.6 0-6.5 5.6-6.5 9.6a6.5 6.5 0 0 0 13 0c0-4-2.9-9.6-6.5-9.6z"/><path d="M9.2 13.5a2.8 2.8 0 0 0 2.8 2.8" opacity=".7"/>',
    pollo: '<path d="M15 3.5a5.5 5.5 0 0 0-5.3 7l-3.6 3.6a2.1 2.1 0 1 0-1.4 3.2 2.1 2.1 0 1 0 3.2-1.4l3.6-3.6A5.5 5.5 0 1 0 15 3.5z"/>',
    pescado: '<path d="M6 12c2.6-3.6 5.8-5.5 9.2-5.5 2.6 0 4.6 1.9 5.8 5.5-1.2 3.6-3.2 5.5-5.8 5.5-3.4 0-6.6-1.9-9.2-5.5z"/><path d="M6 12 2.5 8.5v7z"/><circle cx="16.6" cy="11" r=".9"/>',
    verduras: '<path d="M5 19C5 10.5 10.6 5.2 20 4.5 19.3 13.9 14 19 5 19z"/><path d="M5 19 14.5 9.5"/>',
    postres: '<path d="M8.2 8.5h7.6l3.2 10H5z"/><path d="M8.2 8.5c1-2.4 6.6-2.4 7.6 0"/><path d="M12 6.2V4"/>'
  };
  function miniatura(k, col, hay) {
    if (hay) return '<i>' + portada(RECETA) + '</i>';
    return '<i style="background:radial-gradient(100% 100% at 30% 25%,' + col + ',#0B0A09 115%)"><svg viewBox="0 0 24 24" aria-hidden="true">' + (DIBUJO[k] || DIBUJO.carne) + '</svg></i>';
  }
  /* B: las historias. El Chef del día primero, más grande y con el anillo coral; mientras llega del Hub guarda su lugar. */
  function circulos() {
    var circ = [['Favoritas', '#6B2C2C', 'fav'], ['Nuevas', '#7E6024', 'nuevas']].concat(CATS.map(function (c) { return [c.n, c.col, c.k]; }));
    var c = CH.hoy, chef = c ? '<button type="button" class="circ chef" data-acc="circ" data-v="chef" aria-label="Chef del día: ' + esc(c.chef) + '"><i>' + chefFondo(c) +
      (chefFinal(c) ? '<img alt="" src="' + esc(chefFinal(c)) + '">' : '') + '</i><span class="nom">' + esc(chefCorto(c.chef)) + '<small>Chef del día</small></span></button>'
      : CH.cargando ? '<button type="button" class="circ chef espera" data-acc="circ" data-v="chef"><i></i><span class="nom">Chef<small>Chef del día</small></span></button>' : '';
    return '<div class="circulos"><div class="filaH">' + chef + circ.map(function (x) {
      var hay = x[2] === 'hamb' || x[2] === 'nuevas' || (x[2] === 'fav' && esFav());
      return '<button type="button" class="circ' + (hay ? '' : ' pronto') + '" data-acc="circ" data-v="' + x[2] + '">' + miniatura(x[2], x[1], hay) + '<span class="nom">' + x[0] + '</span></button>';
    }).join('') + '</div></div>';
  }
  function bibB() {
    var h = '<div class="vB' + (J.st !== 'apagado' ? ' conj' : '') + '">' + arriba() + circulos();
    /* La portada de la historia es la foto final; el video del término sale encima solo cuando giras la rueda (refrescarTerm). */
    h += '<div class="stack" id="rc-stack"><div class="pg" data-pg="receta">' + portada(RECETA, 'foto') + '<video muted playsinline loop preload="metadata" id="rc-vterm" data-io="1" style="opacity:0"></video><div class="velo"></div>' +
      '<div class="lado">' + corazon(' ') + '</div>' +
      '<div class="abajo"><span class="cap">Nueva esta semana · ' + RECETA.cat + '</span><h2>' + RECETA.nombre + '</h2>' + chips() +
      '<div class="rueda-caja"><div class="rueda" id="rc-rueda">' + TERM.map(function (x) { return '<button type="button" data-acc="term" data-v="' + x.c + '" aria-pressed="' + (x.c === E.term) + '"><b>' + x.c + ' °C</b>' + x.n + (x.fav ? ' <span class="fav">la favorita</span>' : '') + '</button>'; }).join('') + '</div></div>' +
      '<button type="button" class="btn ambar ancho" data-acc="receta">Cocinar esta</button><span class="sube">↑ desliza para la siguiente receta</span></div></div>';
    FEED.forEach(function (r) {
      h += '<div class="pg"><div class="color" style="background:linear-gradient(170deg,' + r[1] + ',#0B0A09 80%)"></div><div class="abajo"><span class="cap">' + r[2] + ' · pronto</span><h2>' + r[0] + '</h2><button type="button" class="btn borde ancho" data-acc="relleno">Cocinar esta</button><span class="sube">↑ desliza para la siguiente receta</span></div></div>';
    });
    return h + '</div>' + jbar() + '</div>';
  }

  /* ── C · el documental (sube desde abajo) ── */
  function docPortada() {
    var C = CF(), f = formaDe(), dt = C ? C.mazo(RECETA.id, forma) + C.dato(RECETA.id, forma) : '';
    return '<div class="dportada' + (dt ? ' con-formas' : '') + '"><div class="dvid">' + portada(RECETA, 'foto') + '</div><div class="dvelo"></div>' + cerrar() +
      '<div class="txt"><span class="cap">Capítulo · ' + RECETA.cat + '</span><h2>' + RECETA.capitulo + '</h2><q>' + ((f && f.lema) || RECETA.lema) + '</q>' + dt +
      '<div class="chips"><span class="chip">' + N + ' escenas</span>' + (f ? '<span class="chip">' + f.tiempo + '</span>' : '<span class="chip" data-t="hchip">' + fmt(minutos()) + '</span><span class="chip" data-t="gchip">' + E.term + ' °C</span>') + '</div>' +
      '<div class="fila-b"><button type="button" class="btn" data-acc="empezar">▶ Empezar el capítulo</button>' + corazon() + '</div>' + (C ? C.renglon(RECETA.id, forma) : '') + '</div></div>' + jbarDoc();
  }
  /* La ficha del Chef del día: sube por el mismo documental. */
  function docChef() {
    var c = chefDe(E.chefDia); if (!c) return cerrar();
    var r = c.receta || {}, ing = r.ingredientes || [], pas = r.pasos || [], ch = [], f = c.fuente || {};
    if (r.temp_c) ch.push(gr(r.temp_c) + ' °C'); if (r.minutos) ch.push(fmt(r.minutos)); ch.push(pas.length + ' pasos');
    var li = function (l) { return l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join(''); };
    return '<div class="dchef"><div class="cmedia">' + chefMedia(c) + '</div><div class="cvelo"></div>' + cerrar() +
      '<div class="ctxt scroll"><span class="cap">Chef del día · ' + diaCorto(c.dia) + ' · ' + esc(c.ciudad) + '</span><h2>' + esc(c.chef) + '</h2><p class="rest">' + esc(c.restaurante) + '</p><p class="hist">' + esc(c.historia) + '</p>' +
      '<h3>' + esc(r.titulo || 'La receta') + '</h3><div class="chips">' + ch.map(function (x) { return '<span class="chip">' + x + '</span>'; }).join('') + '</div>' +
      '<button type="button" class="btn ambar ancho" data-acc="chefCocinar" data-v="' + esc(c.dia) + '">Cocinar esta</button>' +
      '<div class="cbloque" id="rc-cpasos"><b class="cap">Ingredientes</b><ul>' + li(ing) + '</ul><b class="cap">Pasos</b><ol>' + li(pas) + '</ol></div>' +
      (/^https:\/\//.test(f.url || '') ? '<p class="credito">Receta original: <a href="' + esc(f.url) + '" target="_blank" rel="noopener">' + esc(f.nombre || 'la fuente') + ' ↗</a> · contada con palabras de Alma.</p>' : '') + '</div></div>';
  }
  /* «Cocinar esta» del chef: lleva a los pasos y, solo entonces, pide los demás clips de esa receta (una vez por día). */
  function chefCocinar(dia) {
    var c = chefDe(dia), p = doc.querySelector('#rc-cpasos');
    if (p && p.scrollIntoView) { try { p.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { p.scrollIntoView(); } }
    if (!c || c.pedido_clips) return;
    if (!o.hub) { toast('En la app esto pide los videos de los pasos.'); return; }
    c.pedido_clips = true;
    o.hub('recetarioChefCocinar', { dia: c.dia }).then(function (r) {
      if (r && r.ok && r.pedido) toast(r.ya ? 'Los videos de los pasos ya están pedidos.' : 'Pedí los videos de los pasos: llegan en un rato.');
      else if (!r || !r.ok) c.pedido_clips = false;
    }, function () { c.pedido_clips = false; });
  }
  function chefCargar() {
    if (!o.hub) return;
    CH.cargando = true;
    var listo = function (r) {
      CH.cargando = false;
      var antes = CH.hoy ? CH.hoy.dia + CH.ultimos.length : '';
      if (r && r.ok) { CH.hoy = r.hoy && r.hoy.dia ? r.hoy : null; CH.ultimos = Array.isArray(r.ultimos) ? r.ultimos : []; }
      if (o.chef) o.chef(CH);   // el Libro de la Cocina pinta su portada con el Chef del día
      if (E.abierto) { if (E.dpant === 'chef') pintarDoc(); return; }
      /* En B solo los círculos (el feed no salta); en A la portada cambia, solo si el chef cambió. */
      if (vistaBib === 'B') { var ci = bib.querySelector('.circulos'); if (ci) ci.outerHTML = circulos(); return; }
      if ((CH.hoy ? CH.hoy.dia + CH.ultimos.length : '') !== antes) pintarBib();
    };
    o.hub('recetarioChef', { dia: hoyLocal() }).then(listo, function () { listo(null); });
  }
  function jbarDoc() { return J.st === 'apagado' ? '' : jbar(); }
  function cerrar() { return '<button type="button" class="atras" data-acc="cerrar" aria-label="Cerrar la receta">⌄</button>'; }
  function docPaso() {
    var n = E.paso, p = PASOS[n], arr, aba;
    if (p.tipo === 'termino') {
      arr = '<div class="media"><div class="mosaico">' + TERM.map(function (t) {
        var on = t.c === E.term;
        return '<button type="button" class="tile" data-acc="term" data-v="' + t.c + '" aria-pressed="' + on + '">' + (on ? vid(t.clip) : '<img alt="" src="' + img(CLIPS[t.clip].poster) + '">') + '<span class="lbl">' + t.c + '°<small>' + t.n + (t.fav ? ' · la favorita' : '') + '</small></span></button>';
      }).join('') + '</div>' + jchip() + cerrar() + '</div>';
      aba = '<div class="sub term-ctl"><span class="cap">Escena 4 · Elige el término</span><q>' + tDe(E.term).d + '</q>' + tiempoCtl() + cocinarBtn() + faltaBtn() +
        '<p class="rc-seg">' + RIESGO + ' <button type="button" data-acc="quees">Qué es</button></p></div>';
      return '<div class="escenaC termino">' + arr + aba + linea(n) + '</div>';
    }
    if (p.tipo === 'joule') return '<div class="escenaC joulev"><div class="media">' + jouleHtml() + cerrar() + '</div>' + faltaBtn() + linea(n) + '</div>';
    arr = '<div class="media">' + media(p) + jchip() + cerrar() + '</div>';
    aba = '<div class="sub"><span class="cap">Escena ' + n + ' de ' + N + '</span><h3>' + p.t + '</h3><p>' + p.d + '</p>' + (CF() ? CF().nota(RECETA.id, forma, n - 1) : '') + (p.tipo === 'bolsa' ? '<div class="mas">' + bolsaBtn() + '</div>' : '') +
      faltaBtn() + (n === N ? '<p class="fin">¡Buen provecho!</p>' : '') + '</div>';
    return '<div class="escenaC">' + arr + aba + linea(n) + '</div>';
  }
  /* «Me falta algo»: en cualquier escena, con qué se reemplaza o de qué otra forma se termina (js/alma-cocina-formas.js). */
  function faltaBtn() { return CF() ? '<div class="fm-pasa">' + CF().boton(RECETA.id) + '</div>' : ''; }
  /* «Qué es», en la pantalla del término: por qué estos tiempos y de dónde salen. */
  function queEs() {
    var f = function (u, t) { return '<a href="' + u + '" target="_blank" rel="noopener">' + t + '</a>'; }, q = raiz.querySelector('.rc-quees');
    q.innerHTML = '<h3>Por qué estos tiempos</h3><p>La carne molida puede traer bacterias también por dentro. Las matan la temperatura y el tiempo juntos: con el agua más baja, más rato.</p>' +
      '<ul>' + TERM.map(function (t) { return '<li><b>' + t.c + ' °C</b><span>' + fmt(t.min) + '</span></li>'; }).join('') + '<li><b>Congelada</b><span>1 h más</span></li></ul>' +
      '<p>Es para tortas de hasta 2,5 cm. Para niños, embarazadas, personas de 65 o más o con defensas bajas, después del agua termínala en la sartén hasta 71 °C en el centro, medido con termómetro. Es lo que la CDC pide para la carne molida.</p>' +
      '<p class="fu">Fuentes: ' + f('https://douglasbaldwin.com/sous-vide.html', 'Baldwin, Sous Vide, Tabla 5.1') + ' · ' + f('https://www.cdc.gov/restaurant-food-safety/php/practices/ground-beef-handling.html', 'CDC, carne molida') + ' · ' + f('https://www.cdc.gov/food-safety/risk-factors/index.html', 'CDC, quién se cuida más') + '</p>' +
      '<button type="button" class="btn ancho" autofocus data-acc="queescierra">Entendido</button>';
    if (q.showModal) q.showModal(); else q.setAttribute('open', '');
  }
  function linea(n) {
    var l = '<div class="linea"><div class="filaH">';
    for (var i = 1; i <= N; i++) l += '<button type="button" class="nodo' + (i === n ? ' on' : i < n ? ' ya' : '') + (PASOS[i].clip || PASOS[i].tipo === 'termino' ? ' vid' : '') + '" data-acc="ir" data-v="' + i + '" aria-label="Escena ' + i + ': ' + PASOS[i].c + '"' + (i === n ? ' aria-current="step"' : '') + '><i>' + i + '</i><span class="nom">' + PASOS[i].c + '</span></button>';
    return l + '</div></div>';
  }
  /* Los nombres bajo los números, solo si caben todos sin tocarse; si no, el del paso de ahora (los demás lo dicen en su
     aria-label). El de ahora nunca se sale de la línea: en las puntas se corre hacia adentro. Se mide de nuevo al girar. */
  function nombres() {
    var L = doc && doc.querySelector('.linea'); if (!L) return;
    L.classList.remove('solo');
    var b = L.getBoundingClientRect(), R = [].map.call(L.querySelectorAll('.nom'), function (e) { e.style.translate = ''; return e.getBoundingClientRect(); });
    L.classList.toggle('solo', R.some(function (r, i) { return r.width && (r.left < b.left || r.right > b.right || (R[i + 1] && R[i + 1].width && r.right + 4 > R[i + 1].left)); }));
    var n = L.querySelector('.nodo.on .nom'); if (!n) return;
    var r = n.getBoundingClientRect(), x = Math.max(b.left + 6 - r.left, Math.min(0, b.right - 6 - r.right));
    if (Math.abs(x) > .5) n.style.translate = Math.round(x) + 'px 0';
  }

  /* ── Pintar: solo existe la pantalla de ahora; los videos de antes se sueltan ── */
  function play(v) { if (!v) return; v.muted = true; if (!v.getAttribute('src') && v.dataset.src) v.src = v.dataset.src; try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  function pause(v) { try { v.pause(); } catch (e) {} }
  function videos(el) { return el ? Array.prototype.slice.call(el.querySelectorAll('video')) : []; }
  function soltar(el) { videos(el).forEach(function (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} }); }
  function pintarBib() {
    if (ioBib) { ioBib.disconnect(); ioBib = null; }
    quitarBib.forEach(function (f) { f(); }); quitarBib = [];
    soltar(bib);
    vistaBib = horizontal() ? 'A' : 'B';
    raiz.setAttribute('data-vista', vistaBib);
    bib.innerHTML = vistaBib === 'A' ? bibA() : bibB();
    if (E.abierto) return;   // con el documental arriba, la biblioteca queda quieta
    correrBib();
  }
  function correrBib() {
    if (o.tapada && o.tapada()) return;   // el Libro de la Cocina la tapa (js/alma-cocina-libro.js): nada corre debajo
    videos(bib).forEach(function (v) { if (!v.dataset.io) play(v); });
    var vv = bib.querySelectorAll('video[data-io]');
    if (vv.length && 'IntersectionObserver' in w) {
      ioBib = new IntersectionObserver(function (ents) { ents.forEach(function (e) { if (e.isIntersecting && e.intersectionRatio >= 0.6) play(e.target); else pause(e.target); }); }, { root: bib.querySelector('#rc-stack'), threshold: [0, 0.6] });
      Array.prototype.forEach.call(vv, function (v) { ioBib.observe(v); });
    } else Array.prototype.forEach.call(vv, play);
    var rueda = bib.querySelector('#rc-rueda');
    if (rueda) {
      var t2 = 0;
      rueda.scrollTop = iDe(E.term) * 44;
      var g = function () { clearTimeout(t2); t2 = setTimeout(function () { var i = Math.round(rueda.scrollTop / 44); if (TERM[i] && TERM[i].c !== E.term) { E.term = TERM[i].c; refrescarTerm(); } }, 110); };
      rueda.addEventListener('scroll', g, { passive: true });
      quitarBib.push(function () { rueda.removeEventListener('scroll', g); clearTimeout(t2); });
    }
  }
  function pintarDoc() {
    quitarDoc.forEach(function (f) { f(); }); quitarDoc = [];
    soltar(doc);
    doc.innerHTML = (E.dpant === 'portada' ? docPortada() : E.dpant === 'chef' ? docChef() : docPaso());
    doc.setAttribute('data-pant', E.dpant === 'paso' ? String(E.paso) : E.dpant);
    if (E.abierto) videos(doc).forEach(play);
    nombres();
    var n = doc.querySelector('.nodo.on'); if (n && n.scrollIntoView) { try { n.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) {} }
    if (o.cambio) o.cambio(estadoPublico());
  }
  function abrirDoc(n) {
    if (n === 'chef') E.dpant = 'chef'; else if (n) { E.dpant = 'paso'; E.paso = Math.max(1, Math.min(N, n)); }   // cada forma tiene sus escenas: una que no existe es la última
    else E.dpant = 'portada';
    var ya = E.abierto;
    E.abierto = true;
    if (!ya) { if (ioBib) { ioBib.disconnect(); ioBib = null; } videos(bib).forEach(pause); }
    pintarDoc();
    doc.removeAttribute('aria-hidden'); doc.removeAttribute('inert'); bib.setAttribute('aria-hidden', 'true');
    raiz.classList.add('doc-on');
    var b = doc.querySelector('.atras'); if (b && !ya) { try { b.focus({ preventScroll: true }); } catch (e) {} }
  }
  function cerrarDoc() {
    if (!E.abierto) return;
    E.abierto = false;
    raiz.classList.remove('doc-on');
    doc.setAttribute('aria-hidden', 'true'); doc.setAttribute('inert', ''); bib.removeAttribute('aria-hidden');
    videos(doc).forEach(pause);
    setTimeout(function () { if (!E.abierto) { soltar(doc); doc.innerHTML = ''; } }, 520);
    pintarBib();
    if (o.cambio) o.cambio(estadoPublico());
  }
  function estadoPublico() { return { vista: vistaBib, abierto: E.abierto, pant: E.abierto ? (E.dpant === 'paso' ? E.paso : E.dpant) : 'biblioteca', term: E.term, joule: J.st, fav: esFav(), dia: E.abierto && E.dpant === 'chef' ? E.chefDia : '' }; }

  /* El término cambió: lo de alrededor se actualiza sin volver a pintar (en B el video sigue en su lugar). */
  function refrescarTerm() {
    Array.prototype.forEach.call(raiz.querySelectorAll('[data-acc="term"]'), function (b) { b.setAttribute('aria-pressed', String(Number(b.dataset.v) === E.term)); });
    tiempoTxt();
    Array.prototype.forEach.call(raiz.querySelectorAll('[data-t="cocinar"]'), function (c) { c.textContent = 'Cocinar con el Joule · ' + E.term + ' °C'; });
    var v = bib.querySelector('#rc-vterm'), k = CLIPS[tDe(E.term).clip];
    if (v) { v.poster = img(k.poster); v.dataset.src = k.url; v.src = k.url; v.style.opacity = ''; if (!E.abierto) play(v); }
  }
  function tiempoTxt() {
    var q = function (s, f) { Array.prototype.forEach.call(raiz.querySelectorAll(s), f); };
    q('[data-t="horas"]', function (x) { x.textContent = fmt(minutos()); });
    q('[data-t="hchip"]', function (x) { x.textContent = fmt(minutos()); });
    q('[data-t="gchip"]', function (x) { x.textContent = E.term + ' °C'; });
    q('[data-t="grados"]', function (x) { x.textContent = 'a ' + E.term + ' °C'; });
    q('[data-t="nota"]', function (x) { x.textContent = nota(); });
    q('[data-acc="cong"]', function (x) { x.setAttribute('aria-pressed', String(E.cong)); });
  }

  /* ── El Joule: el de verdad (por la app) o simulado (sin la app). Un solo reloj, vivo solo en la simulación. ── */
  function mandar(m) { if (o.joule) o.joule(m); }
  function reloj(on) { if (on && !J.iv) J.iv = setInterval(tic, 1000); if (!on && J.iv) { clearInterval(J.iv); J.iv = 0; } }
  function tic() {
    if (!J.sim) return reloj(false);
    if (J.st === 'calentando') { J.temp = Math.min(meta(), J.temp + 5); if (J.temp >= meta()) { J.temp = meta(); return ponerJ('listo'); } }
    else if (J.st === 'cocinando') { J.rest = Math.max(0, J.rest - 4); if (J.rest <= 0) return ponerJ('terminado'); }
    else return reloj(false);
    refrescarJ();
  }
  /* El paso del Joule cambió: se pinta otra vez lo que se ve. Si solo cambió el número, refrescarJ. */
  function ponerJ(st) {
    var antes = J.st; J.st = st;
    if (J.sim) reloj(st === 'calentando' || st === 'cocinando');
    if (antes === st) return refrescarJ();
    pintarBib();
    if (E.abierto) pintarDoc();
  }
  function refrescarJ() {
    var q = function (s) { return raiz.querySelectorAll('[data-j="' + s + '"]'); }, cada = function (s, f) { Array.prototype.forEach.call(q(s), f); };
    cada('bar', function (x) { x.innerHTML = jTxt(); });
    cada('chip', function (x) { x.textContent = jchipTxt(); });
    cada('pill', function (x) { x.textContent = pildora(); });
    cada('espera', function (x) { x.textContent = 'Calentando el agua… ' + agua(J.temp) + ' °C'; });
    cada('anillo', function (x) { var L = 2 * Math.PI * 44; x.setAttribute('stroke-dashoffset', (L * (1 - progreso())).toFixed(1)); });
    cada('grande', function (x) { x.textContent = (J.st === 'calentando' ? agua(J.temp) : gr(meta())) + ' °C'; });
    cada('peq', function (x) { x.textContent = jPeq(); });
    cada('hora', function (x) { x.textContent = aLas(J.rest); });
  }
  /* Lo que manda la app (AlmaJoule.evento en alma/cocina.html): el paso del Joule → el del Recetario. */
  var PASO_J = { reposo: 'apagado', precalentando: 'calentando', esperando_comida: 'listo', cocinando: 'cocinando', listo: 'terminado' };
  function jouleEvento(e) {
    if (!e || !raiz) return;
    if (e.tipo === 'estado' || e.tipo === 'vivo') {
      Jn = e; J.sim = false; reloj(false);
      if (typeof e.agua === 'number') J.temp = e.agua;
      if (typeof e.objetivo === 'number') J.obj = e.objetivo;
      if (typeof e.restante === 'number') J.rest = e.restante / 60;
      if (typeof e.minutos === 'number' && e.minutos > 0) J.total = Math.max(J.total, e.minutos, J.rest);
      var st = PASO_J[e.paso];
      if (!e.listo || !st) return refrescarJ();   // sin conexión o un paso raro (error, actualizando): queda lo último
      if (J.ignora[st] && Date.now() < J.ignora[st]) return refrescarJ();   // la orden recién salió: el Joule todavía no se entera
      if (st === 'calentando' && J.st !== 'calentando') J.t0 = Math.min(typeof e.agua === 'number' ? e.agua : 20, (J.obj || E.term) - 1);
      var oc = Math.round(J.obj || 0);   // el Joule va a un término de la receta: ese queda elegido
      if (st !== 'apagado' && TERM.some(function (x) { return x.c === oc; })) E.term = oc;
      return ponerJ(st);
    }
    if (e.tipo === 'orden' && e.ok === false) toast(e.mensaje || 'El Joule no hizo caso. Intenta de nuevo.');
    else if (e.tipo === 'desconectado') { Jn.listo = false; refrescarJ(); toast('Se desconectó el Joule. Sigue cocinando solo; se reconecta cuando esté cerca.'); }
    else if (e.tipo === 'sin_conexion') toast('El Joule no está conectado.');
  }
  /* La receta elegida, para el encabezado de Ajustes del Joule («qué estamos cocinando») y la cocción que cuida la app. */
  function elegida() { return { nombre: RECETA.nombre, temp: E.term, minutos: minutos(), congelada: E.cong }; }
  /* Lo del Joule es del sous vide: sus escenas, sin cambiar la forma que se recuerda. */
  function abrirJoule(n) { ponForma(SV); abrirDoc(n); }
  /* Otra forma: la misma pantalla, o la escena que sigue sin repetir lo ya hecho. sinDecir: la puso la Jam. */
  function cambiarForma(k, sinDecir) {
    var antes = forma, C = w.CocinaFormas, m; ponForma(k); if (forma === antes || !C) return;
    if (!E.abierto) return;
    if (E.dpant === 'paso') E.paso = C.mover(RECETA.id, antes, E.paso - 1, forma) + 1;
    m = doc.querySelector('.fm-mazo'); m = m ? m.scrollLeft : 0;
    pintarDoc();
    var m2 = doc.querySelector('.fm-mazo'); if (m2) { m2.scrollLeft = m; C.enfocar(m2.querySelector('[aria-pressed="true"]')); } else C.enfocar(doc.querySelector('[data-fm="abrir"]'));
    if (!sinDecir && E.dpant === 'paso') toast(C.forma(RECETA.id, forma).n + ': sigue en «' + PASOS[E.paso].t + '»');   // en la portada ya se ve
  }
  function jamViva() { try { var j = w.CocinaJam && w.CocinaJam.estado(); return !!(j && j.estado === 'viva'); } catch (e) { return false; } }
  function cocinar() {
    if (o.nativo) {
      if (!Jn.listo) { toast('Primero conecta el Joule.'); if (o.ajustes) setTimeout(function () { o.ajustes(elegida()); }, 600); return; }
      J.sim = false; J.obj = E.term; J.t0 = Math.min(typeof Jn.agua === 'number' ? Jn.agua : 20, E.term - 1); J.temp = typeof Jn.agua === 'number' ? Jn.agua : J.t0;
      J.total = minutos(); J.rest = J.total;
      J.ignora = { apagado: Date.now() + 8000 };
      mandar({ que: 'iniciar', temp_c: E.term, minutos: minutos(), receta: RECETA.nombre });
    } else {
      J.sim = true; J.obj = E.term; J.t0 = 38; J.temp = 38; J.total = minutos(); J.rest = J.total;
      toast('Joule simulado: en la app de Alma esto prende tu Joule.');
    }
    J.st = 'apagado'; ponerJ('calentando'); abrirJoule(5);
  }
  function meti() {
    if (o.nativo) { J.ignora = { listo: Date.now() + 8000 }; mandar({ que: 'comida' }); } else { J.total = minutos(); J.rest = J.total; }
    ponerJ('cocinando'); abrirJoule(6);
  }
  function detener() {
    if (w.confirm && !w.confirm('¿Detener el Joule? Deja de calentar el agua.')) return;
    if (o.nativo) { var t = Date.now() + 8000; J.ignora = { calentando: t, listo: t, cocinando: t }; mandar({ que: 'parar' }); }
    J.sim = false; reloj(false); ponerJ('apagado');
  }

  /* ── Favoritas: en el usuario (Hub) con una copia en el aparato ── */
  var FAV_LOCAL = 'recetario_favoritas';
  function favLocal(l) {
    try { if (l) localStorage.setItem(FAV_LOCAL, JSON.stringify(l)); else return JSON.parse(localStorage.getItem(FAV_LOCAL) || '[]') || []; } catch (e) {}
    return [];
  }
  function favPoner(l) { E.favs = {}; (Array.isArray(l) ? l : []).forEach(function (id) { E.favs[String(id)] = true; }); }
  function favLista() { return Object.keys(E.favs); }
  function favPintar() {
    Array.prototype.forEach.call(raiz.querySelectorAll('[data-acc="fav"]'), function (x) { x.setAttribute('aria-pressed', String(esFav())); x.textContent = esFav() ? '♥' : '♡'; });
    if (vistaBib === 'A' && !E.abierto) pintarBib();
  }
  function favCargar() {
    if (!o.hub) return;
    o.hub('recetarioFavoritas').then(function (r) {
      if (!r || !r.ok || !Array.isArray(r.favoritas)) return;
      var antes = favLista().sort().join(','); favPoner(r.favoritas); favLocal(r.favoritas);
      if (favLista().sort().join(',') !== antes) favPintar();
    }, function () {});
  }
  function favCambiar() {
    var on = !esFav();
    if (on) E.favs[RECETA.id] = true; else delete E.favs[RECETA.id];
    favLocal(favLista()); favPintar();
    toast(on ? 'Guardada en Favoritas: se queda para siempre.' : 'Quitada de Favoritas.');
    if (!o.hub) return;
    o.hub('recetarioFavorita', { id: RECETA.id, on: on }).then(function (r) {
      if (r && r.ok && Array.isArray(r.favoritas)) { favPoner(r.favoritas); favLocal(r.favoritas); favPintar(); return; }
      if (r && r.sinSesion) return;   // sin usuario: se queda en este aparato
      if (on) delete E.favs[RECETA.id]; else E.favs[RECETA.id] = true;
      favLocal(favLista()); favPintar();
      toast((r && r.error) || 'No pude guardarla. Intenta de nuevo.');
    }, function () {});
  }

  function toast(t) {
    if (!toastEl) return;
    toastEl.textContent = t; toastEl.classList.add('on');
    clearTimeout(tt); tt = setTimeout(function () { toastEl.classList.remove('on'); }, 2200);
  }

  /* ── Lo que se toca ── */
  function tocar(ev) {
    var b = ev.target.closest('[data-acc]'); if (!b || b.disabled || !raiz.contains(b)) return;
    var a = b.dataset.acc, v = b.dataset.v;
    if (a === 'receta') abrirDoc();
    else if (a === 'relleno') toast('Pronto: Alma está buscando esta receta.');
    else if (a === 'circ') circulo(v);
    else if (a === 'empezar') abrirDoc(1);
    else if (a === 'cerrar') cerrarDoc();
    else if (a === 'ir') abrirDoc(Number(v));
    else if (a === 'term') {
      E.term = Number(v);
      if (E.abierto) { pintarDoc(); refrescarTerm(); }
      else { var r = bib.querySelector('#rc-rueda'); if (r) { try { r.scrollTo({ top: iDe(E.term) * 44, behavior: 'smooth' }); } catch (e) { r.scrollTop = iDe(E.term) * 44; } } refrescarTerm(); }
    }
    else if (a === 'cong') { E.cong = !E.cong; tiempoTxt(); }
    else if (a === 'quees') queEs();
    else if (a === 'queescierra') { var qe = raiz.querySelector('.rc-quees'); if (qe.close) qe.close(); else qe.removeAttribute('open'); }
    else if (a === 'cocinar') cocinar();
    else if (a === 'meti') meti();
    else if (a === 'detener') detener();
    else if (a === 'joule') abrirJoule(J.st === 'calentando' || J.st === 'listo' ? 5 : 6);
    else if (a === 'fav') favCambiar();
    else if (a === 'chef') { E.chefDia = v || (CH.hoy && CH.hoy.dia) || ''; abrirDoc('chef'); }
    else if (a === 'chefCocinar') chefCocinar(v);
    else if (a === 'ajustes') { if (o.ajustes) o.ajustes(E.abierto ? elegida() : null); }
  }
  function circulo(k) {
    if (k === 'chef' && CH.hoy) { E.chefDia = CH.hoy.dia; abrirDoc('chef'); return; }
    if (k === 'chef') { toast('El Chef del día llega en un momento.'); return; }
    var s = bib.querySelector('#rc-stack'), hay = k === 'hamb' || k === 'nuevas' || (k === 'fav' && esFav());
    if (hay && s) { try { s.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { s.scrollTop = 0; } return; }
    toast(k === 'fav' ? 'Toca ♡ en una receta y se queda en Favoritas.' : 'Pronto: Alma está buscando recetas de esta categoría.');
  }
  /* Deslizar de lado en el documental: escena anterior o siguiente. */
  function gestos() {
    var x0 = 0, y0 = 0, on = false;
    w.addEventListener('resize', nombres); if (d.fonts && d.fonts.ready) d.fonts.ready.then(nombres);
    doc.addEventListener('touchstart', function (e) { if (E.dpant === 'chef' || e.target.closest('.linea, .rueda, .tile, .fm-mazo')) { on = false; return; } on = true; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    doc.addEventListener('touchend', function (e) {
      if (!on) return; on = false;
      var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      if (dx < 0) { if (E.dpant === 'portada') abrirDoc(1); else if (E.paso < N) abrirDoc(E.paso + 1); }
      else if (E.dpant === 'paso') { if (E.paso > 1) abrirDoc(E.paso - 1); else abrirDoc(); }
    }, { passive: true });
  }

  /* montar(el, { img(k) → dirección de la foto, nativo, joule(m), hub(accion, extra) → Promise, ajustes(receta|null),
     orient: 'auto' | 'A' | 'B', cambio(estado), tapada() → true si otra vista tapa la biblioteca, chef(CH) al llegar el Chef del día }) */
  function montar(el, op) {
    o = op || {}; raiz = el;
    raiz.classList.add('rc');
    raiz.innerHTML = '<div class="rc-bib"></div><div class="rc-doc" role="dialog" data-sa-libre="h2, h3, .cap" aria-modal="true" aria-label="La receta" aria-hidden="true" inert></div><dialog class="rc-quees" aria-label="Por qué estos tiempos"></dialog><div class="rc-toast" role="status" aria-live="polite"></div>';
    bib = raiz.querySelector('.rc-bib'); doc = raiz.querySelector('.rc-doc'); toastEl = raiz.querySelector('.rc-toast');
    favPoner(favLocal());
    if (w.CocinaFormas) {
      ponForma(w.CocinaFormas.elegida(RECETA.id).k);
      w.CocinaFormas.conectar(raiz, { id: function () { return E.abierto && E.dpant !== 'chef' ? RECETA.id : ''; }, k: function () { return forma; }, forma: function (k) { cambiarForma(k); },
        puede: function () { if (!jamViva()) return true; toast('En una Jam todos van con la misma forma.'); return false; } });
    }
    raiz.addEventListener('click', tocar);
    gestos();
    if (w.matchMedia) {
      mq = w.matchMedia('(orientation: landscape)');
      var g = function () { if ((horizontal() ? 'A' : 'B') !== vistaBib) pintarBib(); };
      if (mq.addEventListener) mq.addEventListener('change', g); else if (mq.addListener) mq.addListener(g);
    }
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && E.abierto && !raiz.querySelector('.rc-quees[open]')) cerrarDoc(); });
    /* El video que no se ve no corre: si la página se esconde, todo en pausa. */
    d.addEventListener('visibilitychange', function () {
      if (d.hidden) { videos(raiz).forEach(pause); return; }
      if (E.abierto) videos(doc).forEach(play); else if (!(o.tapada && o.tapada())) videos(bib).forEach(function (v) { if (!v.dataset.io) play(v); });
    });
    CH.cargando = !!o.hub;   // el círculo del Chef del día guarda su lugar desde el primer cuadro
    pintarBib();
    favCargar();
    chefCargar();
  }
  /* Para el banco de prueba y para Cocina: ir a una pantalla (ir('chef', dia) abre la ficha de ese día), forzar la vista, pausar todo.
     op.term: el término con que quedó (volver donde quedó la Cocina, js/alma-cocina.js); uno que no es de la receta no cambia nada. */
  function ir(k, dia, op) {
    /* la rueda del término ya pintada se suelta y se pinta otra vez con el nuevo (si no, su scroll lo devolvía al de antes) */
    if (op && op.term !== E.term && TERM.some(function (x) { return x.c === op.term; })) { E.term = op.term; pintarBib(); }
    if (k === 'biblioteca') cerrarDoc(); else if (k === 'portada') abrirDoc();
    else if (k === 'chef') { var c = chefDe(dia); if (c) { E.chefDia = c.dia; abrirDoc('chef'); } }
    else abrirDoc(Number(k));
  }
  function orientar(k) { o.orient = k; pintarBib(); }
  function quieto(si) {
    if (si) { if (ioBib) { ioBib.disconnect(); ioBib = null; } videos(raiz).forEach(pause); return; }
    if (E.abierto) videos(doc).forEach(play); else pintarBib();
  }
  w.Recetario = { montar: montar, joule: jouleEvento, ir: ir, orientar: orientar, quieto: quieto, estado: estadoPublico, aviso: toast, elegida: elegida, RECETA: RECETA, TERM: TERM, CONGELADA: CONGELADA, RIESGO: RIESGO, minimoDe: minimoDe, get PASOS() { return PASOS; },
    /* Las formas: la de ahora, su nombre («Hamburguesa en sartén»), ponerla por su nombre (la Jam) y lo que lleva el sous vide. */
    forma: function () { return forma; }, nombre: nombreForma, sousvide: function () { var e = elegida(); return { temp: e.temp, minutos: e.minutos }; },
    formaDeNombre: function (t) { var C = w.CocinaFormas; (C ? C.de(RECETA.id) : []).forEach(function (f) { if (f.nombre === t) cambiarForma(f.k, true); }); }, fotoFinal: fotoFinal, portada: portada, CATS: CATS, DIBUJO: DIBUJO, sinFotoFinal: sinFotoFinal, chef: function () { return CH; }, chefCorto: chefCorto, iniciales: iniciales };
})(window);

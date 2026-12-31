/* ═══ PRUEBAS GUIADAS (Juan, 26-nov-2026, #1063) ═══════════════════════════════════════════════════════════════════
   «En los pendientes hay muchas pruebas […] no deberían contar en el conteo de pendientes. […] Quiero que sean pruebas
   guiadas, porque entre tantos cambios el usuario pierde contexto […] y hay que mandar inmediatamente el log a Claudio.»
   Tinta (comentarios del #1063): Pendientes con pestañas «Necesita tu sí N | Pruebas N» (prototipo C) y la prueba guiada
   como el prototipo A; guía la voz LOCAL de Alma (nada de ElevenLabs; el guion es dato del Hub, el prompt de voz no crece);
   si sale «no» o «algo raro», Claudio revisa el registro, deja sus conclusiones y prepara un PR corto que espera el «une»
   de Juan (nunca une solo); si todos los pasos dijeron «funcionó», se cierra sola («Probadas hoy»).

   · Prueba: un proyecto del Registro de proyectos (registro.js) en estado «por probar» con su guion (columna «guion» de
     ALMA_MICROPROYECTOS): de 2 a 6 pasos { haces, deberia, donde, senal }, lo que se necesita, los minutos y la build.
     Espera a Juan, pero no pide un sí: ni el número de Pendientes, ni el arco de esferas, ni el globo la cuentan.
     Un microproyecto de Claudio de la app que se une con su guion (Claudio lo manda al responder) queda «por probar» solo.
   · Prueba guiada: «Probar» en la pestaña Pruebas (js/sa-prueba.js) o «Alma, hagamos una prueba» en el Modo calle.
     Acciones pruebaEmpezar · pruebaPaso · pruebaTerminar (sesión del principal). Lo que dice Alma en cada paso sale de aquí
     (pruebaFrase_) y lo dice la voz local de la app.
   · Registro de la prueba: hoja privada ALMA_PRUEBAS (la prueba, la build, el aparato, cada paso con su respuesta, lo que
     dijo Juan y la hora) y, al terminar, en UNA lectura, las trazas de esa ventana de tiempo (pruebaRegistro_). El robot
     prueba_ver lo devuelve a las sesiones de Claude Code.
   · Al terminar CON UN FALLO («no» o «algo raro»), el registro va a Claudio como pedido del mismo microproyecto (o uno nuevo
     para un proyecto de una sesión). Si todo funcionó, no va (Juan, 26-nov-2026: «A», solo cuando la prueba falla; ahorra
     Claudio y le deja solo lo que hay que arreglar). pruebaClaudio_ se niega sola si no hubo fallo.
     el registro completo SOLO en la instrucción (inp.privado, como pantallaParaClaude_); en el issue público, solo
     «3 de 4 pasos funcionaron; el paso 2 salió raro».
   · El estado de la tarjeta sale de la columna «prueba» del proyecto y del microproyecto de Claudio que la revisa
     (pruebaEstadoDe_): por probar · a medias · Claudio lo revisa · arreglo listo (espera tu «une») · vuelve con el
     arreglo (solo lo que falló) · probada.
   El Registro de pruebas del Modo inicio (pruebas.js, #764) es una prueba guiada más: mientras hay una prueba guiada en
   curso, la página del inicio anota y sus eventos entran al registro de la prueba.
   · Banco de prueba (Juan, 3-dic-2026, #1213: «estamos pidiéndole al usuario que se salga de esa pantalla… por eso no se
     están haciendo»): toda prueba se hace AHÍ MISMO. El guion de una prueba nueva lleva «banco» (el id de una prueba visual,
     pruebavisual.js, hecha desde docs/plantillas/banco-prueba.html): la escena arriba, las opciones y las conversaciones de
     ejemplo abajo, y el paso con Funcionó · No · Algo raro pegado debajo (js/sa-prueba.js). proyecto_upsert se niega a un
     guion sin banco y a un paso «en una llamada» o «caminando»: eso se simula en el banco. Las pruebas ya guardadas sin
     banco siguen como antes.
   · Prueba en la app (Juan, 7-dic-2026: «hay pruebas que realmente no son pruebas, sino cosas que ya se implementaron y que
     el usuario tiene que probar… no es necesario cargar el prototipo»; eligió el diseño A, como «Lo que pienso»): el guion
     lleva «en_app»: true y NINGÚN banco (proyecto_upsert se niega a juntarlos: un banco ajeno pegado a una prueba de la app
     es justo lo que Juan vio). La pantalla (js/sa-prueba.js, pintarApp) explica los pasos, Juan sale, prueba y vuelve a
     decir Funcionó · No · Algo raro. */

var PRUEBA_HOJA_ = 'ALMA_PRUEBAS';
var PRUEBA_CAB_ = ['id', 'proyecto', 'nombre', 'email', 'inicio', 'fin', 'estado', 'build', 'aparato', 'pasos', 'registro', 'resumen', 'claudio'];
var PRUEBA_DONDE_ = { app: 'en la app', pagina: 'en la página', llamada: 'en una llamada', calle: 'caminando', ipad: 'en el iPad', otro: '' };
var PRUEBA_PANTALLA_ = ['app', 'pagina', 'ipad'];   // pasos que piden mirar la pantalla: no van en el Modo calle
var PRUEBA_SALE_ = ['llamada', 'calle', 'otro'];     // pasos que piden salir de la pantalla: en una prueba nueva se simulan en el banco (#1213)
var PRUEBA_BANCO_PLANTILLA_ = 'docs/plantillas/banco-prueba.html';
var PRUEBA_RESP_TX_ = { funciono: 'funcionó', no: 'no', raro: 'algo raro' };
var PRUEBA_OTRA_ = 'otra';                         // «Otra» de una pregunta: Tu versión (Juan, 10-dic-2026; OTRA en js/sa-prueba.js)
var PRUEBA_ACTIVA_S_ = 6 * 3600;                     // una prueba en curso sigue «activa» (Modo calle, Modo inicio) hasta 6 h
var PRUEBA_REGISTRO_MAX_ = 40000;                    // lo que cabe en la celda del registro (50 000 por celda)

/* ── El guion: lo valida y lo deja en su forma (una sola función para el robot, Claudio y la migración) ── */
function pruebaDonde_(x) {
  var n = regNorm_(x).replace(/^en (la |el |una )?/, '');
  if (!n) return 'app';
  if (/^(app|aplicacion|iphone|telefono)/.test(n)) return 'app';
  if (/^(pagina|hub|web|navegador)/.test(n)) return 'pagina';
  if (/^(llamada|voz|telefono en llamada)/.test(n)) return 'llamada';
  if (/^(calle|modo calle|caminando|airpods)/.test(n)) return 'calle';
  if (/^ipad/.test(n)) return 'ipad';
  return PRUEBA_DONDE_.hasOwnProperty(n) ? n : 'otro';
}
/* ── EL TÍTULO CORTO, para todo lo que Juan lee como título de una tarjeta o de una prueba (Juan, 17-dic-2026: «tenemos que
   asegurarnos que sean títulos que quepan en el espacio… ponerlo como regla para que esos títulos siempre tengan 4 palabras»;
   y vale también para las tarjetas del Centro de mando). Una sola función para validar (tituloValidar_: el robot se niega con un mensaje que dice
   qué hacer) y una para mostrar lo viejo que no la cumple (tituloEnCuatro_: recorta por palabras, sin cortar a la mitad). No confundir con tituloCorto_ (pendientes.js), que solo corta por letras. Las
   usan la prueba (arriba, junto a Alma: js/sa-prueba.js .sap-h), prueba_visual_subir, proyecto_upsert con guion,
   prueba_titulo y Pendientes. Lo revisa .github/titulo-prueba.js.
   Para ti la usa en titulo_corto: Decisión 075 (docs/decisiones/075-para-ti-lo-que-necesito-de-ti.md). ── */
var TITULO_MAX_PALABRAS_ = 4;   // Juan
var TITULO_MAX_LETRAS_ = 24;    // lo que cabe en la cápsula de la prueba a 390 px de ancho con la letra de 14 px
var TITULO_FORMA_ = 'Pon un título de ' + TITULO_MAX_PALABRAS_ + ' palabras o menos (hasta ' + TITULO_MAX_LETRAS_ + ' letras), en español simple, como «Ícono de Alma» o «Correo: deslizar»: es lo que Juan ve como título, en una sola línea.';
function tituloPalabras_(t) { return String(t || '').split(/\s+/).filter(function (w) { return /[0-9A-Za-zÀ-ÿ]/.test(w); }).length; }
function tituloValidar_(t) {
  var x = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(), n = tituloPalabras_(x);
  if (!x) return { ok: false, error: 'Falta el título. ' + TITULO_FORMA_ };
  if (n > TITULO_MAX_PALABRAS_ || x.length > TITULO_MAX_LETRAS_) return { ok: false, error: 'El título «' + x + '» no cabe (' + n + ' palabras, ' + x.length + ' letras). ' + TITULO_FORMA_ };
  return { ok: true, titulo: x };
}
/* Para mostrar: el final del nombre (lo de después de «›»), y si no cabe, recortado por palabras. Nunca termina en una palabra
   débil (Juan, 17-dic-2026: «Mañana: 2 salidas sin» queda cojo): se quitan del final las de TITULO_DEBIL_ hasta que
   termina en una que dice algo («Mañana: 2 salidas»). Decisión 076 (docs/decisiones/076-para-ti-agrupado.md). */
var TITULO_DEBIL_ = /\s+(de|del|sin|con|para|por|a|al|el|la|los|las|lo|le|y|e|o|u|ni|en|un|una|que|se|no|su|sus)$/i;
function tituloEnCuatro_(nombre) {
  var n = String(nombre || '').split('›').pop().replace(/\s+/g, ' ').trim(), o = [];
  if (tituloValidar_(n).ok) return n;
  var ws = n.split(' ');
  for (var i = 0; i < ws.length && tituloValidar_(o.concat([ws[i]]).join(' ')).ok; i++) o.push(ws[i]);
  var t = o.join(' '), a = '';
  while (t !== a) { a = t; t = t.replace(/[\s·:,—–-]+$/, '').replace(TITULO_DEBIL_, ''); }
  return t || (ws[0] || '').slice(0, TITULO_MAX_LETRAS_) || 'Sin título';
}
/* El de una prueba: su guion.titulo; lo viejo sin título, tituloEnCuatro_ del nombre. */
function pruebaTituloDe_(g, nombre) { return g && g.titulo && tituloValidar_(g.titulo).ok ? String(g.titulo) : tituloEnCuatro_(nombre); }
/* Robot dsBot · prueba_titulo { id: "<proyecto>" | "pr:<proyecto>" | "pv:<prueba visual>", titulo }: le pone (o le cambia) el
   título a una prueba que ya existe, sin tocar su guion ni su banco. */
function pruebaTituloRobot_(b) {
  b = b || {}; var tt = tituloValidar_(b.titulo); if (!tt.ok) return tt;
  var id = String(b.id || '').trim(); if (!id) return { ok: false, error: 'Falta id: el del proyecto (o pr:<id>) o pv:<id de la prueba visual>.' };
  var malo = regPersonal_(tt.titulo); if (malo) return { ok: false, error: 'Nada personal en el título: trae ' + malo + '.' };
  if (/^pv:/.test(id)) {
    var f = pvArchivo_(id.slice(3)); if (!f) return { ok: false, error: 'No encuentro esa prueba visual.' };
    f.setDescription(tt.titulo); phPvRenovar_(); return { ok: true, id: id, titulo: tt.titulo };
  }
  var soltar = null; try { soltar = candadoTomar_(10000, { lanzar: true }); } catch (e) { return { ok: false, error: String(e.message || e) }; }
  try {
    microOlvidar_();
    var pid = id.replace(/^pr:/, ''), m = microFilasTodas_().filter(function (x) { return x.id === pid; })[0];
    if (!m) return { ok: false, error: 'No existe ese id.' };
    if (!m.guion) return { ok: false, error: 'Ese proyecto no tiene prueba (guion): el título es solo de las pruebas.' };
    var antes = m.guion.titulo || ''; m.guion.titulo = tt.titulo;
    m.ajustes = (m.ajustes || []).concat([{ ts: Date.now(), de: 'sesion', texto: 'Título de la prueba: «' + tt.titulo + '»' + (antes ? ' (antes «' + antes + '»)' : '') }]);
    microGuardar_(m);
    return { ok: true, id: m.id, titulo: tt.titulo };
  } finally { try { if (soltar) soltar(); } catch (e) {} }
}
/* op.banco (proyecto_upsert, #1213): la prueba nueva se hace ahí mismo: lleva su banco y ningún paso pide salir de la
   pantalla. Sin op (lo guardado, el guion de Claudio): como antes; el banco, si viene, se guarda igual. */
function pruebaGuion_(g, op) {
  op = op || {};
  if (typeof g === 'string') { try { g = JSON.parse(g); } catch (e) { return { ok: false, error: 'El guion no es JSON.' }; } }
  if (!g || typeof g !== 'object') return { ok: false, error: 'Falta el guion.' };
  var pasos = (Array.isArray(g.pasos) ? g.pasos : []).map(function (p) {
    p = p || {};
    return { haces: String(p.haces || p.que_haces || '').replace(/\s+/g, ' ').trim().slice(0, 300), deberia: String(p.deberia || p.debería || p.deberia_pasar || '').replace(/\s+/g, ' ').trim().slice(0, 300),
      donde: pruebaDonde_(p.donde), senal: String(p.senal || p.señal || '').replace(/\s+/g, ' ').trim().slice(0, 200), visual: pvId_(p.visual) };   // visual: la prueba visual de ese paso (pruebavisual.js)
  });
  if (pasos.length < 2 || pasos.length > 6) return { ok: false, error: 'El guion lleva de 2 a 6 pasos.' };
  var falta = pasos.filter(function (p) { return !p.haces || !p.deberia; });
  if (falta.length) return { ok: false, error: 'Cada paso lleva «haces» (qué hace Juan) y «deberia» (lo que debería pasar).' };
  var banco = pvId_(g.banco), enApp = g.en_app === true || g.en_app === 'true';
  if (enApp) {
    if (banco) return { ok: false, error: 'Una prueba en la app (en_app) no lleva banco: Juan la hace en la app misma, sin prototipo. Quita guion.banco, o quita en_app si de verdad se prueba en un banco.' };
    var otro = pasos.map(function (p, k) { return p.donde === 'app' || p.donde === 'ipad' ? -1 : k; }).filter(function (k) { return k >= 0; });
    if (otro.length) return { ok: false, error: 'El paso ' + (otro[0] + 1) + ' no es en la app: en una prueba en la app (en_app) cada paso va con «donde» app o ipad.' };
  } else if (op.banco) {
    if (!banco) return { ok: false, error: 'La prueba se hace ahí mismo: sube un banco de prueba (prueba_visual_subir, parte de ' + PRUEBA_BANCO_PLANTILLA_ + ') y ponlo en guion.banco.' };
    var sale = pasos.map(function (p, k) { return PRUEBA_SALE_.indexOf(p.donde) >= 0 ? k : -1; }).filter(function (k) { return k >= 0; });
    if (sale.length) return { ok: false, error: 'El paso ' + (sale[0] + 1) + ' pide salir de la pantalla (' + (PRUEBA_DONDE_[pasos[sale[0]].donde] || 'fuera de la app') + '): simúlalo en el banco de prueba con conversaciones de ejemplo (' + PRUEBA_BANCO_PLANTILLA_ + '). «donde» va solo app, pagina o ipad; lo que solo se prueba en la vida real no es un paso.' };
  }
  var o = { pasos: pasos, necesita: String(g.necesita || '').replace(/\s+/g, ' ').trim().slice(0, 120), minutos: Math.max(1, Math.min(60, Math.round(Number(g.minutos) || pasos.length * 2))),
    build: String(g.build || '').replace(/[^\w .#-]/g, '').trim().slice(0, 30) };
  if (banco) o.banco = banco;   // el banco de prueba (una prueba visual): la escena y sus opciones, arriba de la prueba guiada
  /* La intro de Alma (Pruebas v2, Juan 16-dic-2026: «que me hablara de la prueba… que me diera contexto»): dos frases de
     para qué es el prototipo, atadas a su vida. Se dice al abrir, antes de orientar y despedirse (js/sa-prueba.js bienvenida). */
  var intro = String(g.intro || '').replace(/\s+/g, ' ').trim().slice(0, 320); if (intro) o.intro = intro;
  /* El título (arriba, junto a Alma): de TITULO_MAX_PALABRAS_ palabras o menos o no se guarda. Sin él, regUpsert_ le pone
     tituloEnCuatro_ del nombre del proyecto y lo avisa en la respuesta (así nunca se ve uno largo). */
  if (g.titulo != null && String(g.titulo).trim()) { var tt = tituloValidar_(g.titulo); if (!tt.ok) return { ok: false, error: tt.error.replace('El título', 'guion.titulo: el título') }; o.titulo = tt.titulo; }
  if (enApp) o.en_app = true;   // se hace en la app misma: la pantalla de instrucciones, sin prototipo (pintarApp)
  var mu = pruebaMuestra_(g.muestra, op); if (mu.error) return { ok: false, error: mu.error };
  if (mu.muestra) {
    if (banco) return { ok: false, error: 'La muestra (foto o video) es para una prueba ya en la app: un prototipo ya se ve en su banco. Pon "en_app": true y quita guion.banco, o quita guion.muestra.' };
    o.muestra = mu.muestra;   // la Muestra: foto o video corto de lo que cambió, arriba de los pasos (pintarApp)
  }
  var ops = pruebaOpciones_(g.opciones); if (ops.error) return { ok: false, error: ops.error };
  /* Pirámide, escalón 1 (Juan, 7-dic-2026: «me deja visualizar las opciones pero no veo ninguna opción para seleccionarla»):
     el botón Elegir sale solo de guion.opciones. Un banco que muestra A · B · C sin sus opciones en el guion no se guarda. */
  if (op.banco && banco && !ops.lista.length) { var abc = pruebaBancoLetras_(banco); if (abc.length >= 2) return { ok: false, error: 'El banco muestra opciones ' + abc.join(' · ') + ' pero el guion no trae guion.opciones: sin ellas Juan las ve y no las puede elegir. Agrega [{"grupo","titulo","opciones":[{"k":"A","t":"…"},…]}].' }; }
  /* Escalón 1 (Juan, 10-dic-2026: «si escojo un diseño, debería mostrarse en el prototipo»): el armazón muestra la opción
     tocando el botón del banco que empieza con su letra («B · Tinta», js/sa-prueba.js sincronizar). Sin ese botón, Juan
     elige y el prototipo no cambia: no se guarda. */
  if (op.banco && banco && ops.lista.length) {
    var hay = pruebaBancoBotones_(banco), sinBoton = [];
    if (hay) ops.lista.forEach(function (gr) { gr.opciones.forEach(function (x) { if (!hay[x.k]) sinBoton.push(x.k + ' (' + (gr.titulo || gr.grupo) + ')'); }); });
    if (sinBoton.length) return { ok: false, error: 'Lo que Juan elige tiene que verse en el prototipo: el banco no tiene un botón para ' + sinBoton.join(', ') + '. Ponle a cada opción su botón en el banco con su letra al inicio («A · Papel», «B · Tinta»…) que cambie la escena: el armazón lo toca cuando Juan elige abajo.' };
  }
  if (ops.lista.length) o.opciones = ops.lista;   // lo que Juan elige ahí mismo (A · B · C u otras), Pruebas v2 (#1220)
  var malo = regPersonal_(JSON.stringify(o)); if (malo) return { ok: false, error: 'Nada personal en el guion: trae ' + malo + '.' };
  return { ok: true, guion: o };
}
/* ── La Muestra (Juan, 7-dic-2026: «Puede ser un video corto o una foto según sea el caso o bien no colocar nada si no es
   necesario»): una prueba «Ya en la app» puede llevar guion.muestra = { tipo: 'foto' | 'video', id } (el id que dio
   prueba_visual_subir con muestra, privado en la carpeta de pruebas visuales) o { tipo, url: 'https://…' }. Se ve arriba de
   los pasos (js/sa-prueba.js, muestraEl); sin muestra no se pinta nada. Con op.banco (el robot proyecto_upsert) el id se
   busca en la carpeta y su archivo tiene que ser de ese tipo. → { muestra: {…} | null } o { error }. ── */
var PRUEBA_MUESTRA_FORMA_ = '{"tipo":"foto"|"video","id":"<id de prueba_visual_subir con muestra>"} o {"tipo":"foto"|"video","url":"https://…"}';
function pruebaMuestra_(x, op) {
  if (x == null || x === '' || x === false) return { muestra: null };
  if (typeof x !== 'object' || Array.isArray(x)) return { error: 'guion.muestra va como ' + PRUEBA_MUESTRA_FORMA_ + '; si no hace falta, no la pongas.' };
  var tipo = String(x.tipo || '').trim().toLowerCase();
  if (!PV_MUESTRA_TIPOS_[tipo]) return { error: 'guion.muestra.tipo va «foto» o «video» (llegó «' + String(x.tipo || '').slice(0, 20) + '»). Forma: ' + PRUEBA_MUESTRA_FORMA_ + '.' };
  var url = String(x.url || '').trim(), dr = /^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=|thumbnail\?id=)([\w-]{10,80})/.exec(url);
  var id = pvId_(x.id) || (dr ? dr[1] : '');   // un enlace de Drive es su id: el archivo es privado y lo lee el Hub
  if (!id && !url) return { error: 'La muestra no trae qué mostrar: pon "id" (súbela con prueba_visual_subir {"nombre","muestra":"' + tipo + '","mime","base64"}) o "url" (https). Forma: ' + PRUEBA_MUESTRA_FORMA_ + '.' };
  if (!id && !/^https:\/\/[^\s"'<>]{4,500}$/.test(url)) return { error: 'La url de la muestra va completa y con https:// (sin espacios ni comillas).' };
  if (id && op && op.banco) {
    var f = pvArchivo_(id); if (!f) return { error: 'No encuentro esa muestra en la carpeta de pruebas visuales: súbela con prueba_visual_subir {"nombre","muestra":"' + tipo + '","mime","base64"} y pon el id que te da.' };
    var es = PV_MUESTRA_MIME_[String(f.getMimeType ? f.getMimeType() : '').toLowerCase()];
    var art = { foto: 'una foto', video: 'un video' };
    if (es !== tipo) return { error: 'Esa muestra es ' + (art[es] || 'otro tipo de archivo') + ', no ' + art[tipo] + ': pon tipo «' + (es || tipo) + '» o sube el archivo correcto.' };
  }
  return { muestra: id ? { tipo: tipo, id: id } : { tipo: tipo, url: url } };
}
/* Las letras A · B · C… de los botones de un banco («A · Como Lo que pienso», data-op="A"): sus opciones para elegir. */
function pruebaBancoLetras_(banco) {
  var r = null; try { r = pvLeer_(banco); } catch (e) {} if (!r || !r.ok) return [];
  var vistas = {}, re = /<button\b([^>]*)>\s*(?:<[^>]+>\s*)*([A-F])\s*[·.:)\u2013\u2014-]\s/g, m;
  while ((m = re.exec(r.html))) vistas[m[2]] = 1;
  return Object.keys(vistas).sort();
}
/* Las claves de los botones del banco que el armazón sabe tocar: los que empiezan con su letra o número y un separador
   («B · Tinta», «2. Lista»), igual que letra() y sola() de js/sa-prueba.js, o los de una sola letra de la A a la F («C»). → { A: 1, B: 1, … }, o null si no se pudo leer */
function pruebaBancoBotones_(banco) {
  var r = null; try { r = pvLeer_(banco); } catch (e) {} return r && r.ok ? pruebaBancoBotonesDe_(r.html) : null;   // sin leerlo, no se juzga
}
function pruebaBancoBotonesDe_(html) {
  var hay = {}, re = /<button\b[^>]*>\s*(?:<[^>]+>\s*)*(?:([A-Z0-9]{1,2})\s*[·.:)–—-]\s|([A-F])\s*<\/button>)/g, m;
  while ((m = re.exec(html))) hay[m[1] || m[2]] = 1;
  return hay;
}
/* «Prueba de Juan», «Llamada de prueba de Juan», «Pruébalo»…: lo que falta es SOLO probar (sin decidir, sin una llave,
   sin una fecha). proyecto_upsert se niega a guardarlo como «espera a Juan» o «listo» (pirámide, escalón 1). */
function pruebaSoloProbar_(t) {
  var n = regNorm_(t); if (!n) return false;
  if (!/\b(prueba|probar|pruebalo|pruebala|probarlo|probarla|probando)\b/.test(n)) return false;
  return !/\b(decid|decision|elegir|elige|escoge|responde|llave|token|clave|secreto|fecha|pagar|comprar|aprueb|discutir)/.test(n) && n.indexOf('?') < 0;
}
function pruebaBuildNum_(b) { var m = /(\d{2,5})/.exec(String(b || '')); return m ? Number(m[1]) : 0; }

/* ── La hoja ALMA_PRUEBAS ── */
function pruebaHoja_() {
  var sh = hojaCrear_(PRUEBA_HOJA_, PRUEBA_CAB_);
  if (sh.getLastColumn() < PRUEBA_CAB_.length) sh.getRange(1, 1, 1, PRUEBA_CAB_.length).setValues([PRUEBA_CAB_]);
  return sh;
}
function pruebaDe_(r, fila) {
  var o = { fila: fila }; PRUEBA_CAB_.forEach(function (k, j) { o[k] = Object.prototype.toString.call(r[j]) === '[object Date]' ? r[j].toISOString() : String(r[j] == null ? '' : r[j]); });
  try { o.pasos = JSON.parse(o.pasos || '[]') || []; } catch (e) { o.pasos = []; }
  return o;
}
/* Las últimas 200 filas bastan (una prueba vieja ya terminó); una sola lectura. */
function pruebaFilas_() {
  var sh = pruebaHoja_(), n = sh.getLastRow(); if (n < 2) return [];
  var ini = Math.max(2, n - 199);
  return sh.getRange(ini, 1, n - ini + 1, PRUEBA_CAB_.length).getValues().map(function (r, i) { return pruebaDe_(r, ini + i); });
}
function pruebaLeer_(id) { id = String(id || ''); return id ? pruebaFilas_().filter(function (x) { return x.id === id; })[0] || null : null; }
function pruebaGuardarFila_(x) {
  var v = PRUEBA_CAB_.map(function (k) { return k === 'pasos' ? JSON.stringify(x.pasos || []) : x[k] == null ? '' : String(x[k]).slice(0, 45000); });
  var sh = pruebaHoja_();
  if (x.fila) sh.getRange(x.fila, 1, 1, PRUEBA_CAB_.length).setValues(celdaSegura_([v], true));
  else { sh.appendRow(celdaSegura_(v)); x.fila = sh.getLastRow(); }
  return x;
}

/* ── Lo que dice Alma y lo que oye: una sola función para cada cosa (pantalla, voz de la app y Modo calle) ── */
/* Lo que Alma dice en cada paso. Con la pantalla a la vista NO lee el «Debería…» (Juan, 16-dic-2026: «lo que Alma narra no
   tiene sentido»): ya está escrito debajo del paso. Solo en Modo calle, sin pantalla, lo dice. */
function pruebaFrase_(paso, i, n, calle) {
  var punto = function (s) { s = String(s || '').trim().replace(/\.+$/, ''); return /[?!»)]$/.test(s) ? s + ' ' : s + '. '; };
  return 'Paso ' + (i + 1) + ' de ' + n + '. ' + punto(paso.haces) + (calle ? 'Debería pasar: ' + punto(paso.deberia) + 'Luego dime: Alma, funcionó, no o algo raro.' : 'Cuando lo veas, dime si funcionó.');
}
/* «funcionó», «no», «algo raro» (con lo que siguió, si dijo qué pasó). null si no es una respuesta. */
function pruebaOido_(texto) {
  var orig = String(texto || '').replace(/\s+/g, ' ').trim(); if (!orig) return null;
  var n = orig.split('').map(function (c) { return c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() || ' '; }).join('');   // misma largura: el índice sirve en el original
  var resto = function (fin) { return orig.slice(fin).replace(/^[\s,.:;!¡¿?–—-]*(?:(?:porque|pero|que|y|pues|bueno)\b[\s,]*)?/i, '').trim().slice(0, 600); };
  var m;
  if ((m = /\b(algo raro|algo extrano|raro|rara|extrano|extrana|mas o menos|medio raro|casi)\b/.exec(n))) return { respuesta: 'raro', nota: resto(m.index + m[0].length) };
  if ((m = /\b(funciono|funciona|sirvio|si|jalo)\b[^.]*?\bpero\b/.exec(n)) && !/\bno (funciono|funciona|sirvio|jalo)\b/.test(n)) return { respuesta: 'raro', nota: resto(m.index + m[0].length) };
  if ((m = /\bno (funciono|funciona|sirvio|jalo|paso|salio|anda|sono)\b|\bfallo\b|^no\b|^nada\b|^mal\b/.exec(n))) return { respuesta: 'no', nota: resto(m.index + m[0].length) };
  if ((m = /\b(si funciono|funciono|funciona|si sirvio|sirvio|todo bien|bien|perfecto|correcto|si|listo|jalo)\b/.exec(n))) return { respuesta: 'funciono', nota: resto(m.index + m[0].length) };
  return null;
}
function pruebaQuiereSalir_(texto) { return /^(para|parar|salir|sal|deja la prueba|dejemos la prueba|luego seguimos|despues seguimos|terminemos|cancela|cancelar)\b/.test(regNorm_(texto)); }
function pruebaPide_(texto) { return /\b(hagamos|haz|empecemos|empieza|vamos a hacer|quiero hacer|arranca) (una |la )?prueba\b|\bprueba guiada\b|\bvamos a probar\b/.test(regNorm_(texto)); }

/* ── El estado de cada prueba (para la tarjeta, la página y el Modo calle) ──
   m: la fila del proyecto (microDe_); porId: las filas por id (para el microproyecto de Claudio que la revisa). */
function pruebaPasos_(m, pr) {
  var g = m.guion || {}, todos = (g.pasos || []).map(function (p, i) { return Object.assign({ i: i }, p); });
  if (pr && pr.nuevo_guion && pr.nuevo_guion.pasos) return pr.nuevo_guion.pasos.map(function (p, i) { return Object.assign({ i: i }, p); });
  if (pr && Array.isArray(pr.solo) && pr.solo.length) return todos.filter(function (p) { return pr.solo.indexOf(p.i) >= 0; });
  return todos;
}
function pruebaUltimoClaudio_(c, desde) {
  var a = (c && c.ajustes || []).filter(function (x) { return x.de === 'claude' && Number(x.ts) >= desde; }).slice(-1)[0];
  return a ? String(a.texto || '').replace(/\s+/g, ' ').trim().slice(0, 500) : '';
}
function pruebaEstadoDe_(m, porId) {
  var g = m.guion; if (!g || !g.pasos || !g.pasos.length || pruebaDescartada_(m.ajustes, phDesde_(m))) return null;
  var pr = m.prueba || {}, app = m.origen !== REG_ORIGEN_SESION_, E = MICRO_ESTADOS_;
  /* Un proyecto de una sesión que se cerró o se unió a mano ya no es una prueba (salvo la que funcionó: «Probadas hoy»). */
  if (!app && REG_FIN_.indexOf(regEstadoNorm_(m.estado)) >= 0 && pr.estado !== 'funciono') return null;
  if (pr.estado === 'funciono') return { k: 'probada', ts: Number(pr.ts) || 0, pasos: pruebaPasos_(m, null) };
  if (pr.estado === 'fallo') {
    var c = (porId || {})[pr.micro] || (pr.micro === m.id ? m : null), desde = Number(pr.ts) || 0;
    var con = c ? pruebaUltimoClaudio_(c, desde) : '', fall = (pr.fallidos || []).map(function (i) { return i + 1; });
    var base = { fallidos: pr.fallidos || [], conclusiones: con, pr: c && c.pr ? c.pr : '', ts: desde, raro: pr.raro || 'algo raro' };
    var unidoDespues = c && c.estado === E.unido && Date.parse(c.unido || '') > desde;
    if (unidoDespues) return Object.assign(base, { k: 'por probar', vuelve: true, pasos: pruebaPasos_(m, { solo: pr.fallidos, nuevo_guion: pr.nuevo_guion }) });
    if (c && c.estado === E.listo) return Object.assign(base, { k: 'arreglo' });
    if (c && c.estado === E.pregunta) return Object.assign(base, { k: 'pregunta' });
    if (c && (c.estado === E.cerrado || c.estado === E.unido) && con) return Object.assign(base, { k: 'revisado', pasos: pruebaPasos_(m, { solo: pr.fallidos }) });
    return Object.assign(base, { k: 'revisa', pasos_fallidos: fall });
  }
  var lista = app ? m.estado === E.unido : regEstadoNorm_(m.estado) === 'por probar';
  if (!lista) return null;
  if (pr.estado === 'a medias') return { k: 'por probar', medias: true, paso: Number(pr.paso) || 0, id: pr.id, pasos: pruebaPasos_(m, pr) };
  return { k: 'por probar', pasos: pruebaPasos_(m, pr) };
}

/* ── Pendientes, pestaña «Pruebas»: agrupadas por Proyecto › Subproyecto (proyectoruta.js; nunca por esfera), y «Probadas hoy» (las de las últimas 36 h; la app
   las corta en su día). No suman a nada: van aparte de atencion, areas y total (pendientes.js). ── */
function pruebaTarjetas_(adm) {
  var todas = microFilasTodas_(), porId = {}, email = String(adm && adm.email || '').toLowerCase(), ahora = Date.now();
  todas.forEach(function (m) { porId[m.id] = m; });
  var lista = [], probadas = [];
  todas.forEach(function (m) {
    if (m.origen !== REG_ORIGEN_SESION_ && email && String(m.quien).toLowerCase() !== email) return;
    var e = pruebaEstadoDe_(m, porId); if (!e) return;
    var v = regVista_(m), g = m.guion || {}, n = (e.pasos || g.pasos || []).length;
    var donde = []; (e.pasos || g.pasos || []).forEach(function (p) { var d = PRUEBA_DONDE_[p.donde]; if (d && donde.indexOf(d) < 0) donde.push(d); });
    var o = { id: 'pr:' + m.id, proyecto_id: m.id, titulo: m.nombre, titulo_corto: pruebaTituloDe_(g, m.nombre), esfera: v.esfera, area: REG_ESFERA_K_[v.esfera] || 'proposito', proyecto: v.ruta.subproyecto, ruta: v.ruta, estado: e.k,
      pasos: n, donde: donde.slice(0, 2).join(' · '), necesita: g.necesita || '', minutos: g.minutos || 0, build: g.build || '', ts: e.ts || Number(m.actualizado) || 0,
      desde: Number(m.actualizado) || 0 };
    if (e.medias) { o.medias = true; o.paso = e.paso; }
    if (e.vuelve) o.vuelve = true;
    if (e.conclusiones) o.conclusiones = e.conclusiones;
    if (e.pr) o.pr = e.pr;
    if (e.fallidos) o.fallidos = e.fallidos.map(function (i) { return i + 1; });
    if (e.raro) o.raro = e.raro;
    o.linea = pruebaLinea_(o);
    if (e.k === 'probada') { if (ahora - o.ts < 36 * 3600000) probadas.push(o); return; }
    lista.push(o);
  });
  var orden = { 'por probar': 0, revisa: 1, pregunta: 1, arreglo: 1, revisado: 2 };
  var ordenP = PROYECTOS_.map(function (x) { return x.k; });
  lista.sort(function (a, b) { return ordenP.indexOf(a.ruta.k) - ordenP.indexOf(b.ruta.k) || a.proyecto.localeCompare(b.proyecto, 'es') || (orden[a.estado] - orden[b.estado]) || b.desde - a.desde; });
  probadas.sort(function (a, b) { return b.ts - a.ts; });
  return { lista: lista, probadas: probadas, total: lista.length };
}
/* La línea de debajo del título: «3 pasos · en una llamada · con AirPods», «Algo raro en el paso 2 · Claudio lo revisa». */
function pruebaLinea_(o) {
  var pasos = o.fallidos && o.fallidos.length ? (o.fallidos.length === 1 ? 'el paso ' + o.fallidos[0] : 'los pasos ' + o.fallidos.join(' y ')) : '';
  var ok = o.raro === 'no' ? 'No funcionó ' : 'Algo raro en ';
  if (o.estado === 'revisa') return ok + pasos + ' · Claudio lo revisa';
  if (o.estado === 'pregunta') return ok + pasos + ' · Claudio te preguntó algo';
  if (o.estado === 'arreglo') return 'Claudio dejó un arreglo · espera tu «une»';
  if (o.estado === 'revisado') return ok + pasos + ' · Claudio lo revisó';
  if (o.estado === 'probada') return 'Funcionó · cerrada sola';
  var p = [o.pasos + (o.pasos === 1 ? ' paso' : ' pasos')];
  if (o.vuelve) p.push('vuelve con el arreglo');
  if (o.medias) p.push('quedó en el paso ' + ((o.paso || 0) + 1));
  if (o.donde) p.push(o.donde);
  if (o.necesita) p.push(o.necesita);
  return p.join(' · ');
}

/* ── La prueba guiada: empezar, cada paso y terminar (acciones pruebaEmpezar · pruebaPaso · pruebaTerminar) ── */
function pruebaClave_(adm) { return 'prueba_activa_' + vivoClave_(adm.email); }
function pruebaActiva_(adm) { try { return JSON.parse(CacheService.getScriptCache().get(pruebaClave_(adm)) || 'null'); } catch (e) { return null; } }
function pruebaActivaPoner_(adm, a) { try { var c = CacheService.getScriptCache(); if (a) c.put(pruebaClave_(adm), JSON.stringify(a), PRUEBA_ACTIVA_S_); else c.remove(pruebaClave_(adm)); } catch (e) {} }

function pruebaApi_(ses, que, b) {
  var adm = paraClaudePrincipalSes_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal.' };
  b = b || {};
  if (que === 'empezar') return pruebaEmpezar_(adm, b);
  if (que === 'paso') return pruebaPaso_(adm, b);
  if (que === 'terminar') return pruebaTerminar_(adm, b);
  if (que === 'visual') return pvLeer_(b.id);   // la prueba visual del paso (pruebavisual.js)
  if (que === 'detalle') return pruebaDetalle_(adm, b);   // abrir sin probar: lo ya probado, lo de elegir, un prototipo (pruebahistorial.js)
  if (que === 'nota') return pruebaNota_(adm, b);       // la barra de chat de la prueba: texto, foto o nota de voz → ajuste (#1220)
  if (que === 'elegir') return pruebaElegir_(adm, b);   // elegir A · B · C ahí mismo → ajuste (#1220)
  return { ok: false, error: 'accion' };
}
function pruebaEmpezar_(adm, b) {
  var id = String(b.id || '').replace(/^pr:/, ''), todas = microFilasTodas_(), porId = {};
  todas.forEach(function (x) { porId[x.id] = x; });
  var m = porId[id]; if (!m) return { ok: false, error: 'Ya no encuentro esa prueba.' };
  var e = pruebaEstadoDe_(m, porId);
  if (!e || (e.k !== 'por probar' && e.k !== 'revisado')) return { ok: false, error: e && e.k === 'probada' ? 'Esa prueba ya funcionó.' : 'Esa prueba espera a Claudio.' };
  var pasos = e.pasos || [], n = pasos.length; if (!n) return { ok: false, error: 'La prueba no tiene pasos.' };
  var x = null, desde = 0;
  if (e.medias && e.id) { x = pruebaLeer_(e.id); if (x && x.estado !== 'a medias') x = null; }
  if (x) { desde = Math.max(0, Math.min(n - 1, x.pasos.filter(function (p) { return p.respuesta; }).length)); x.estado = 'en curso'; pruebaGuardarFila_(x); }
  else {
    x = { id: 'pg' + Date.now().toString(36) + Math.floor(Math.random() * 1e3), proyecto: m.id, nombre: m.nombre, email: adm.email, inicio: new Date().toISOString(), fin: '', estado: 'en curso',
      build: String(b.build || '').slice(0, 30), aparato: String(b.aparato || '').replace(/[^\w .,()-]/g, '').slice(0, 60),
      pasos: pasos.map(function (p) { return { i: p.i, haces: p.haces, deberia: p.deberia, donde: p.donde, senal: p.senal, visual: p.visual || '', respuesta: '', nota: '', ts: 0 }; }), registro: '', resumen: '', claudio: '' };
    if (b.canal === 'calle') x.aparato = (x.aparato ? x.aparato + ' · ' : '') + 'Modo calle';
    pruebaGuardarFila_(x);
  }
  pruebaActivaPoner_(adm, { id: x.id, proyecto: m.id, desde: x.inicio, paso: desde, n: n, canal: b.canal === 'calle' ? 'calle' : 'app' });
  var g = m.guion || {}, ng = m.prueba && m.prueba.nuevo_guion;
  return { ok: true, prueba: { id: x.id, proyecto_id: m.id, nombre: m.nombre, titulo: pruebaTituloDe_(ng && ng.titulo ? ng : g, m.nombre), sub: pruebaSub_(m, e), necesita: g.necesita || '', minutos: g.minutos || 0, paso: desde,
    banco: (ng && ng.banco) || g.banco || '',   // el banco de prueba: la pantalla lo pone arriba y el paso debajo (#1213)
    en_app: !!((ng && ng.en_app) || g.en_app),   // se hace en la app misma: instrucciones, sin prototipo
    muestra: (ng && ng.muestra) || g.muestra || null,   // la Muestra (foto o video) arriba de los pasos; sin ella, nada
    opciones: (ng && ng.opciones) || g.opciones || [], anotaciones: pruebaAnotaciones_(m),   // Pruebas v2 (#1220)
    intro: (ng && ng.intro) || g.intro || '',   // lo que Alma cuenta al abrir (pruebaGuion_)
    pasos: x.pasos.map(function (p) { return { haces: p.haces, deberia: p.deberia, donde: p.donde, donde_tx: PRUEBA_DONDE_[p.donde] || '', visual: p.visual || '', respuesta: p.respuesta || '' }; }) },
    decir: (desde ? 'Seguimos donde quedaste. ' : '') + pruebaFrase_(x.pasos[desde], desde, n, b.canal === 'calle') };
}
function pruebaSub_(m, e) {
  var f = Number(m.creado) || 0, d = f ? new Date(f) : null;
  var cu = d ? 'Lo pediste el ' + Utilities.formatDate(d, CFG.TZ, 'd') + '-' + ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][Number(Utilities.formatDate(d, CFG.TZ, 'M')) - 1] : '';
  return [cu, e && e.vuelve ? 'vuelve con el arreglo: solo lo que falló' : 'ya está en la app'].filter(Boolean).join(' · ');
}
/* { prueba_id, i, respuesta?: funciono|no|raro, dicho?: lo que oyó la app, nota? } */
function pruebaPaso_(adm, b) {
  var r = null, resp = String(b.respuesta || ''), nota = String(b.nota || '').replace(/\s+/g, ' ').trim().slice(0, 600);
  if (!PRUEBA_RESP_TX_[resp] && b.dicho) { r = pruebaOido_(b.dicho); if (!r) return { ok: true, entendido: false, decir: 'No te entendí. ¿Funcionó, no o algo raro?' }; resp = r.respuesta; if (!nota) nota = r.nota; }
  if (!PRUEBA_RESP_TX_[resp]) return { ok: false, error: 'Falta la respuesta: funciono, no o raro.' };
  var x = pruebaLeer_(b.prueba_id); if (!x || x.email.toLowerCase() !== String(adm.email).toLowerCase()) return { ok: false, error: 'Ya no encuentro esa prueba.' };
  var i = Math.max(0, Math.min(x.pasos.length - 1, Number(b.i) || 0)), n = x.pasos.length;
  if (resp !== 'funciono' && !nota && !b.sin_nota) return { ok: true, entendido: true, respuesta: resp, pide_nota: true, decir: '¿Qué pasó? Dímelo en una frase.' };
  x.pasos[i].respuesta = resp; x.pasos[i].nota = nota; x.pasos[i].ts = Date.now();
  pruebaGuardarFila_(x);
  var sig = i + 1 < n ? i + 1 : -1, a = pruebaActiva_(adm);
  if (a && a.id === x.id) { a.paso = sig < 0 ? i : sig; a.nota = false; pruebaActivaPoner_(adm, a); }
  var out = { ok: true, entendido: true, respuesta: resp, nota: nota, i: i, fin: sig < 0 };
  if (sig >= 0) { out.siguiente = sig; out.decir = pruebaFrase_(x.pasos[sig], sig, n, b.canal === 'calle'); }
  return out;
}
/* { prueba_id, salir?: true (a medias: lo hecho se guarda), seco?: true (no se lo manda a Claudio: el robot de prueba) } */
function pruebaTerminar_(adm, b) {
  var x = pruebaLeer_(b.prueba_id); if (!x || x.email.toLowerCase() !== String(adm.email).toLowerCase()) return { ok: false, error: 'Ya no encuentro esa prueba.' };
  var todas = microFilasTodas_(), m = todas.filter(function (r) { return r.id === x.proyecto; })[0];
  pruebaActivaPoner_(adm, null);
  var hechos = x.pasos.filter(function (p) { return p.respuesta; });
  if (b.salir || hechos.length < x.pasos.length) {
    x.estado = 'a medias'; pruebaGuardarFila_(x);
    if (m) { m.prueba = Object.assign({}, m.prueba || {}, { estado: 'a medias', id: x.id, paso: hechos.length, ts: Date.now() }); microGuardar_(m); }
    return { ok: true, medias: true, paso: hechos.length, decir: hechos.length ? 'Listo, guardé lo que hicimos. Sigue en Pruebas, en el paso ' + (hechos.length + 1) + '.' : 'Listo, la prueba sigue en Pruebas.' };
  }
  x.fin = new Date().toISOString(); x.estado = 'terminada';
  var reg = pruebaRegistro_(adm, Date.parse(x.inicio), Date.now()), regTxt = JSON.stringify(reg);
  while (regTxt.length > PRUEBA_REGISTRO_MAX_ && pruebaRecortar_(reg)) regTxt = JSON.stringify(reg);
  x.registro = regTxt;
  var res = pruebaResumen_(x); x.resumen = res.texto;
  var fallo = res.fallidos.length > 0, envio = null;
  if (m) {
    m.prueba = { estado: fallo ? 'fallo' : 'funciono', id: x.id, ts: Date.now(), fallidos: res.fallidos.map(function (k) { return x.pasos[k].i; }), raro: res.raro,
      nuevo_guion: null, micro: '', solo: [] };
    try { envio = pruebaClaudio_(adm, m, x, res, { seco: !!b.seco }); } catch (e) { console.error('pruebaClaudio_: ' + (e.stack || e)); envio = { ok: false, error: String(e) }; }
    if (envio && envio.micro) m.prueba.micro = envio.micro;
    x.claudio = envio ? (envio.seco ? 'seco' : envio.ok ? 'enviado · ' + (envio.micro || '') : 'no salió: ' + String(envio.error || '').slice(0, 100)) : (fallo ? '' : 'no va: todo funcionó');
    var linea = 'Prueba guiada: ' + res.texto;
    if (m.origen === REG_ORIGEN_SESION_) {
      if (fallo) { m.estado = 'por probar'; m.quien_espera = 'Claudio'; m.que_falta = 'Claudio revisa la prueba'; }
      else { m.estado = 'cerrado'; m.quien_espera = ''; m.que_falta = ''; linea += ' Probada el ' + Utilities.formatDate(new Date(), CFG.TZ, 'd-MM') + '.'; }
      m.ajustes = (m.ajustes || []).concat([{ ts: Date.now(), de: 'juan', texto: linea }]);
    }
    /* El microproyecto de Claudio de la app recibe la línea con su propio pedido (paraClaudeCrear_): aquí solo la prueba. */
    var fresco = m.origen === REG_ORIGEN_SESION_ || !envio || !envio.micro || envio.micro !== m.id ? m : null;
    if (fresco) microGuardar_(fresco);
    else { var mm = microFilasTodas_().filter(function (r) { return r.id === m.id; })[0]; if (mm) { mm.prueba = m.prueba; microGuardar_(mm); } }
  }
  pruebaGuardarFila_(x);
  return { ok: true, cerrada: !fallo, resumen: res.texto, claudio: envio ? { ok: !!envio.ok, seco: !!envio.seco, micro: envio.micro || '', issue: envio.issue || '' } : null,
    decir: fallo ? 'Listo: ' + res.texto + ' Queda en revisión; lo ves en Pruebas.' : 'Listo: todo funcionó. Quedó probada.' };
}
/* «3 de 4 pasos funcionaron; el paso 2 salió raro»: sin notas ni trazas (es lo único que va al issue público). */
function pruebaResumen_(x) {
  var n = x.pasos.length, ok = x.pasos.filter(function (p) { return p.respuesta === 'funciono'; }).length, fallidos = [], partes = [], raro = 'algo raro';
  x.pasos.forEach(function (p, k) { if (p.respuesta && p.respuesta !== 'funciono') { fallidos.push(k); partes.push('el paso ' + (k + 1) + (p.respuesta === 'no' ? ' no funcionó' : ' salió raro')); } });
  if (fallidos.length && fallidos.every(function (k) { return x.pasos[k].respuesta === 'no'; })) raro = 'no';
  var t = ok === n ? (n === 1 ? 'El paso funcionó.' : 'Los ' + n + ' pasos funcionaron.') : ok + ' de ' + n + ' pasos funcionaron; ' + partes.join(' y ') + '.';
  return { texto: t, ok: ok, n: n, fallidos: fallidos, raro: raro };
}

/* ── El registro de la prueba: las trazas de su ventana de tiempo, en UNA lectura al terminar (no gasta cupo mientras se
   prueba). Todas las propiedades del script de una vez, la caché de una vez, el Chat con Alma y el Modo inicio. ── */
function pruebaTs_(e) {
  if (!e || typeof e !== 'object') return 0;
  var v = e.ts != null ? e.ts : e.t != null ? e.t : e.f != null ? e.f : e.fecha != null ? e.fecha : e.cuando;
  if (v == null || v === '') return 0;
  var n = typeof v === 'number' ? v : /^\d{10,13}$/.test(String(v)) ? Number(v) : Date.parse(String(v));
  return n && n < 1e11 ? n * 1000 : n || 0;
}
function pruebaEnVentana_(l, desde, hasta) {
  return (Array.isArray(l) ? l : []).filter(function (e) { var t = pruebaTs_(e); return t && t >= desde - 60000 && t <= hasta + 60000; });
}
function pruebaRegistro_(adm, desde, hasta) {
  var out = { desde: new Date(desde).toISOString(), hasta: new Date(hasta).toISOString() };
  var props = {}; try { props = PropertiesService.getScriptProperties().getProperties(); } catch (e) {}
  var js = function (s, d) { try { return JSON.parse(s || '') || d; } catch (e) { return d; } };
  var clave = ''; try { clave = retClave_(adm).slice(8); } catch (e) {}
  out.pasos_app = pruebaEnVentana_(js(props['ANILLO_APP_' + clave], []), desde, hasta).map(function (x) { return x.paso; });
  out.cierres_llamada = pruebaEnVentana_(js(props['ANILLO_CORTE_' + clave], []), desde, hasta);
  out.voz_local_tiempos = pruebaEnVentana_(js(props.VOZ_LOCAL_TIEMPOS, []), desde, hasta);
  out.voz_local_registro = pruebaEnVentana_(js(props.VOZ_LOCAL_REGISTRO, []), desde, hasta);
  out.voz_caidas = pruebaEnVentana_(js(props.VOZ_CAIDAS, []), desde, hasta);
  var cache = {}; try { cache = CacheService.getScriptCache().getAll(['voz_traza', 'sp_traza']); } catch (e) {}
  out.voz_traza = pruebaEnVentana_(js(cache.voz_traza, []), desde, hasta);
  out.segundo_plano = pruebaEnVentana_(js(cache.sp_traza, []), desde, hasta);
  try {
    /* Sin lo de su iPhone. Decisión 260 (docs/decisiones/260-alma-busca-en-tu-telefono.md) */
    out.chat = telbSinHallado_(opFilas_(adm.email, 80)).filter(function (m) { var t = Date.parse(m.ts); return t >= desde - 60000 && t <= hasta + 60000; })
      .map(function (m) { return { ts: m.ts, de: m.de === 'yo' ? 'Juan' : 'Alma', canal: m.canal, texto: String(m.texto || '').slice(0, 600) }; });
  } catch (e) { out.chat = []; }
  try {
    var sh = ssAlma_().getSheetByName(PRUEBAS_HOJA_), n = sh ? sh.getLastRow() : 0;
    out.modo_inicio = n < 2 ? [] : sh.getRange(Math.max(2, n - 199), 1, Math.min(200, n - 1), PRUEBAS_CAB_.length).getValues()
      .map(function (f) { return { ts: Object.prototype.toString.call(f[0]) === '[object Date]' ? f[0].toISOString() : String(f[0]), que: String(f[1]), detalle: String(f[2] || ''), ms: Number(f[3]) || 0 }; })
      .filter(function (e) { var t = Date.parse(e.ts); return t >= desde - 60000 && t <= hasta + 60000; });
  } catch (e) { out.modo_inicio = []; }
  return out;
}
/* Si no cabe en la celda: primero se acortan las listas más largas (lo más viejo sale primero). */
function pruebaRecortar_(reg) {
  var k = Object.keys(reg).filter(function (x) { return Array.isArray(reg[x]) && reg[x].length > 1; }).sort(function (a, b) { return JSON.stringify(reg[b]).length - JSON.stringify(reg[a]).length; })[0];
  if (!k) return false;
  reg[k] = reg[k].slice(Math.ceil(reg[k].length / 3)); return true;
}

/* ── A Claudio: el registro completo SOLO en la instrucción (inp.privado); en el issue, el resumen sin datos ── */
function pruebaClaudio_(adm, m, x, res, o) {
  o = o || {};
  var fallo = res.fallidos.length > 0;
  if (!fallo) return null;   /* Juan, 26-nov-2026 («A»): a Claudio solo lo que falló; lo que funcionó se cierra sin pedido. */
  var pedido = {
    rol: 'Claudio, revisor de las pruebas guiadas de Juan en Spacio AM',
    tarea: 'Revisa el registro de la prueba guiada de «' + m.nombre + '» y deja tus conclusiones; prepara un PR corto de arreglo de lo que falló.',
    contexto: { prueba: x.id, proyecto: m.id, resultado: res.texto, build: x.build || '', aparato: x.aparato || '', registro: 'Está en la instrucción privada («Registro de la prueba»): pasos con la respuesta y lo que dijo Juan, y las trazas de esos minutos.' },
    pasos: ['Compara cada paso con su señal en las trazas del registro.', 'Escribe en «voz» y «detalle» qué funcionó, qué falló y por qué, y qué se puede pulir.',
      'Prepara un PR corto de arreglo.',
      'Si dejas algo que Juan tiene que probar otra vez, manda «guion» al responder: solo los pasos que fallaron.'],
    /* Decisión 212 (docs/decisiones/212-un-solo-chat-de-desarrollo.md) */
    restricciones: ['El repo es público: nada del registro (lo que dijo Juan, el chat, las trazas) en el issue, el PR ni los commits.', AG_UNE_CLAUDIO_],
    formato_de_respuesta: 'La respuesta de siempre a Alma (estado, voz, detalle, enlaces, rama) y «guion» si hay que volver a probar.'
  };
  var privado = '### Registro de la prueba (privado: no va al issue ni al PR)\n```json\n' + JSON.stringify({ prueba: x.id, nombre: m.nombre, inicio: x.inicio, fin: x.fin, build: x.build, aparato: x.aparato,
    pasos: x.pasos.map(function (p, k) { return { n: k + 1, haces: p.haces, deberia: p.deberia, donde: p.donde, senal: p.senal, respuesta: PRUEBA_RESP_TX_[p.respuesta] || '', lo_que_dijo: p.nota, hora: p.ts ? new Date(p.ts).toISOString() : '' }; }),
    trazas: JSON.parse(x.registro || '{}') }, null, 1).slice(0, PRUEBA_REGISTRO_MAX_ + 8000) + '\n```';
  var inp = { titulo: 'Prueba guiada · ' + m.nombre, que_quiere: JSON.stringify(pedido), resumen: 'Prueba guiada de «' + m.nombre + '»: ' + res.texto, app: 'Alma', tipo: 'mejora', prioridad: 'normal',
    privado: privado, sinChat: true, nombre: 'Prueba · ' + m.nombre };
  if (m.origen !== REG_ORIGEN_SESION_) inp.micro = m.id;
  if (o.seco) return { ok: true, seco: true, publico: inp.resumen, pedido: pedido, privado_caracteres: privado.length, micro: m.origen !== REG_ORIGEN_SESION_ ? m.id : '' };
  var r = paraClaudeCrear_(adm, inp);
  if (!r || !r.ok) return { ok: false, error: (r && r.error) || 'no salió' };
  var mid = r.micro && r.micro.id || '';
  /* Un proyecto de una sesión: el microproyecto nuevo de Claudio sabe de qué prueba es (su guion vuelve al proyecto). */
  if (mid && m.origen === REG_ORIGEN_SESION_) { try { var f = microLeer_(mid); if (f) { f.prueba = { de: m.id }; microGuardar_(f); } } catch (e) { console.error('pruebaClaudio_ enlace: ' + e); } }
  return { ok: true, micro: mid, issue: r.issue || '' };
}
/* Claudio respondió con un «guion» (microRespuesta_): si la prueba había fallado, es el de volver a probar; si no, es la
   prueba nueva del microproyecto. Un microproyecto que revisa la prueba de un proyecto de una sesión lo deja en ese proyecto. */
function pruebaGuionDeClaudio_(m, g) {
  var v = pruebaGuion_(g); if (!v.ok) return false;
  var dest = m;
  if (m.prueba && m.prueba.de) { dest = microFilasTodas_().filter(function (r) { return r.id === m.prueba.de; })[0] || null; if (!dest) return false; }
  if (dest.prueba && dest.prueba.estado === 'fallo') dest.prueba.nuevo_guion = v.guion;
  else { dest.guion = v.guion; dest.prueba = null; }
  if (dest !== m) microGuardar_(dest);
  return true;
}

/* ── El Modo calle: «Alma, hagamos una prueba» y luego «Alma, funcionó» (calle.js, sin la IA). Solo pasos que no piden
   mirar la pantalla; la voz es la local de la app (voz_local: el Hub no pide audio a ElevenLabs). null: no es de la prueba. ── */
function pruebaCalle_(adm, dicho) {
  var a = pruebaActiva_(adm);
  if (a && a.canal === 'calle') {
    if (pruebaQuiereSalir_(dicho)) { var rs = pruebaTerminar_(adm, { prueba_id: a.id, salir: true }); return { hablar: rs.decir || 'Listo, la dejamos aquí.' }; }
    var r = pruebaPaso_(adm, a.nota ? { prueba_id: a.id, i: a.paso, respuesta: a.nota, nota: dicho, canal: 'calle', sin_nota: true } : { prueba_id: a.id, i: a.paso, dicho: dicho, canal: 'calle' });
    if (!r.ok) { pruebaActivaPoner_(adm, null); return { hablar: r.error || 'Se me perdió la prueba.' }; }
    if (!r.entendido) return pruebaPide_(dicho) ? { hablar: 'Ya estamos en una prueba. ' + r.decir } : null;   // otra cosa: sigue el camino de siempre
    if (r.pide_nota) { a.nota = r.respuesta; pruebaActivaPoner_(adm, a); return { hablar: '¿Qué pasó? Dime: Alma, y en una frase.' }; }
    if (!r.fin) return { hablar: r.decir };
    var t = pruebaTerminar_(adm, { prueba_id: a.id });
    return { hablar: t.decir || 'Listo.' };
  }
  if (!pruebaPide_(dicho)) return null;
  var l = pruebaTarjetas_(adm).lista.filter(function (p) { return p.estado === 'por probar'; });
  if (!l.length) return { hablar: 'No tienes pruebas pendientes.' };
  var todas = microFilasTodas_(), porId = {}; todas.forEach(function (x) { porId[x.id] = x; });
  var sirve = l.filter(function (p) { var e = pruebaEstadoDe_(porId[p.proyecto_id], porId); return e && (e.pasos || []).every(function (s) { return PRUEBA_PANTALLA_.indexOf(s.donde) < 0; }); })[0];
  if (!sirve) return { hablar: 'Las que tienes piden mirar la pantalla: esta, mejor con la app abierta.' };
  var e0 = pruebaEmpezar_(adm, { id: sirve.proyecto_id, canal: 'calle', aparato: 'iPhone' });
  if (!e0.ok) return { hablar: e0.error || 'No pude empezarla.' };
  return { hablar: 'Prueba de ' + sirve.titulo + '. ' + e0.decir };
}

/* ── Robots (dsBot): prueba_ver (el registro para las sesiones de Claude Code) y prueba_simular (de punta a punta, sin
   mandar nada: seco, marcada como prueba y borrada al final) ── */
function pruebaVerRobot_(b) {
  b = b || {};
  var l = pruebaFilas_().filter(function (x) { return (!b.id || x.id === b.id) && (!b.proyecto || x.proyecto === b.proyecto); }).slice(-(Math.min(20, Number(b.n) || 5)));
  return { ok: true, pruebas: l.map(function (x) {
    var o = { id: x.id, proyecto: x.proyecto, nombre: x.nombre, inicio: x.inicio, fin: x.fin, estado: x.estado, build: x.build, aparato: x.aparato, resumen: x.resumen, claudio: x.claudio,
      pasos: x.pasos.map(function (p, k) { return { n: k + 1, haces: p.haces, deberia: p.deberia, donde: p.donde, senal: p.senal, respuesta: p.respuesta, nota: p.nota, hora: p.ts ? new Date(p.ts).toISOString() : '' }; }) };
    if (b.registro !== false) { try { o.registro = JSON.parse(x.registro || '{}'); } catch (e) { o.registro = {}; } }
    return o;
  }) };
}
function pruebaSimularRobot_(b) {
  b = b || {};
  var adm = agPrincipal_(); if (!adm || !adm.email) return { ok: false, error: 'sin administrador principal' };
  var out = { ok: true, pasos: [] }, nombre = 'Prueba simulada del robot ' + Utilities.formatDate(new Date(), CFG.TZ, 'HH:mm');
  var g = { pasos: [{ haces: 'Abre el Centro de mando y toca la pestaña Pruebas', deberia: 'Ves esta prueba agrupada en Propósito', donde: 'app', senal: 'pendientes' },
    { haces: 'Toca Probar', deberia: 'Se abre la prueba guiada y Alma lee el paso', donde: 'app', senal: 'pruebaEmpezar' }], necesita: '', minutos: 2, build: 'simulada', titulo: 'Prueba simulada', banco: 'banco-simulado-del-robot' };
  var u = regUpsert_({ nombre: nombre, ruta: 'Alma App › Centro de mando', estado: 'por probar', guion: g, nota: 'Prueba simulada del robot (se cierra sola al final)' });
  out.upsert = { ok: u.ok, error: u.error || '', estado: u.proyecto && u.proyecto.estado };
  if (!u.ok) return out;
  var pid = u.id, t0 = pruebaTarjetas_(adm), vista = t0.lista.filter(function (p) { return p.proyecto_id === pid; })[0];
  out.tarjeta = vista ? { estado: vista.estado, linea: vista.linea } : null;
  var e = pruebaEmpezar_(adm, { id: pid, aparato: 'robot', build: 'simulada' }); out.empezar = { ok: e.ok, decir: e.decir, error: e.error || '', banco: e.prueba ? e.prueba.banco : '' };
  if (!e.ok) return out;
  var pid2 = e.prueba.id;
  var r1 = pruebaPaso_(adm, { prueba_id: pid2, i: 0, dicho: b.paso1 || 'funcionó' }); out.pasos.push({ oido: b.paso1 || 'funcionó', respuesta: r1.respuesta, siguiente: r1.decir });
  var r2 = pruebaPaso_(adm, { prueba_id: pid2, i: 1, dicho: b.paso2 || 'algo raro, tardó como diez segundos en hablar' }); out.pasos.push({ oido: b.paso2 || 'algo raro, tardó como diez segundos en hablar', respuesta: r2.respuesta, nota: r2.nota });
  var t = pruebaTerminar_(adm, { prueba_id: pid2, seco: true }); out.terminar = { ok: t.ok, cerrada: t.cerrada, resumen: t.resumen, claudio: t.claudio, decir: t.decir };
  var x = pruebaLeer_(pid2); out.registro_claves = x ? Object.keys(JSON.parse(x.registro || '{}')) : [];
  out.publico_sin_notas = !!(x && t.resumen && x.pasos.every(function (p) { return !p.nota || t.resumen.indexOf(p.nota) < 0; }));
  /* Lo que iría a Claudio, sin mandarlo (seco): el resumen público y el tamaño de lo privado. */
  var mm = microFilasTodas_().filter(function (r) { return r.id === pid; })[0];
  out.envio_seco = mm ? pruebaClaudio_(adm, mm, x, pruebaResumen_(x), { seco: true }) : null;
  if (b.dejar !== true) { regUpsert_({ id: pid, estado: 'cerrado', nota: 'Prueba simulada del robot: cerrada al terminar.' }); out.cerrada_al_final = true; }
  return out;
}

/* Lo que dijo una prueba guiada en el Modo calle queda marcado 10 min: calleVoz no le pide audio a ElevenLabs (una app vieja
   que no conoce voz_local lo dice con la voz local o la del iPhone). */
function pruebaFraseClave_(t) { return 'prueba_frase_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(t || '').trim().slice(0, 400), Utilities.Charset.UTF_8)).slice(0, 22); }
function pruebaFraseLocal_(t) { try { CacheService.getScriptCache().put(pruebaFraseClave_(t), '1', 600); } catch (e) {} }
function pruebaFraseEsLocal_(t) { try { return !!CacheService.getScriptCache().get(pruebaFraseClave_(t)); } catch (e) { return false; } }

/* ── Pruebas v2 (Juan, 3-dic-2026, #1220): anotar y elegir ahí mismo ──────────────────────────────────────────────
   La barra de chat de la prueba (texto, foto o nota de voz dictada) y la elección entre opciones (A · B · C u otras)
   se guardan como AJUSTES del proyecto (de: juan, tipo nota | eleccion): así le llegan a la sesión de Claude
   (proyectos_listar → anotaciones) o a Claudio, y la prueba los muestra al volver a abrirla.
   guion.opciones = [{ grupo, titulo?, opciones: [{ k, t }] }]: hasta 3 grupos, de 2 a 6 opciones cada uno. */
function pruebaOpciones_(x) {
  if (x == null || x === '') return { lista: [] };
  if (!Array.isArray(x)) x = [x];
  if (x.length > 3) return { error: 'guion.opciones lleva como mucho 3 grupos.' };
  var limpio = function (t, n) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, n); }, lista = [], malo = '';
  x.forEach(function (gr, i) {
    if (malo) return; gr = gr || {};
    var grupo = limpio(gr.grupo || gr.id || ('g' + (i + 1)), 30).replace(/[^\wáéíóúñü -]/gi, ''), ops = Array.isArray(gr.opciones) ? gr.opciones : [];
    ops = ops.map(function (o) {
      if (typeof o === 'string') { var m = /^\s*([A-Za-z0-9]{1,3})\s*[·:.)-]?\s*(.*)$/.exec(o); return { k: limpio(m ? m[1] : o, 12), t: limpio(m ? m[2] : '', 60) }; }
      o = o || {}; return { k: limpio(o.k || o.letra || o.id, 12), t: limpio(o.t || o.texto || o.nombre, 60) };
    }).filter(function (o) { return o.k; });
    if (ops.length < 2 || ops.length > 6) { malo = 'Cada grupo de guion.opciones lleva de 2 a 6 opciones ({ k, t }).'; return; }
    lista.push({ grupo: grupo || ('g' + (i + 1)), titulo: limpio(gr.titulo || gr.grupo || '', 60), opciones: ops });
  });
  return malo ? { error: malo } : { lista: lista };
}
function pruebaAnotaciones_(m) {
  var aj = (m && m.ajustes) || [], notas = [], eleccion = {}, vistas = {};
  aj.forEach(function (a) {
    if (a.de !== 'juan') return;
    /* La misma nota de voz que llegó varias veces (antes de que el cid se guardara, 7-dic-2026) se muestra una vez */
    if (a.tipo === 'nota' && a.voz) { var tx = String(a.texto || '').trim(), k = a.cid ? 'c:' + a.cid : (tx && tx !== 'Nota de voz' ? 't:' + tx : ''); if (k && vistas[k]) return; if (k) vistas[k] = 1; }
    if (a.tipo === 'eleccion' && a.grupo) {
      if (a.opcion === PRUEBA_OTRA_) eleccion[a.grupo] = { k: PRUEBA_OTRA_, texto: String(a.version || ''), adjunto: a.adjunto || null, ts: Number(a.ts) || 0 };   // Tu versión (10-dic-2026)
      else if (a.opcion) eleccion[a.grupo] = { k: a.opcion, ts: Number(a.ts) || 0 }; else delete eleccion[a.grupo];   // sin opción: la deshizo (5-dic-2026)
    }
    else if (a.tipo === 'nota') notas.push({ ts: Number(a.ts) || 0, texto: String(a.texto || ''), adjunto: a.adjunto || null, voz: !!a.voz, descarta: !!a.descarta });
  });
  return { notas: notas.slice(-20), eleccion: eleccion };
}
/* Pura. ¿Juan la descartó desde su último guion? Decisión 208 (docs/decisiones/208-descartar-una-prueba-con-su-motivo.md) */
function pruebaDescartada_(notas, desde) { return (notas || []).some(function (n) { return n && n.descarta && (Number(n.ts) || 0) >= desde; }); }
/* Los grupos de opciones de la prueba (los del guion nuevo de Claudio si lo hay) */
function pruebaGrupos_(m) { var g = (m && m.guion) || {}, ng = m && m.prueba && m.prueba.nuevo_guion; return (ng && ng.opciones) || g.opciones || []; }
/* ── QUE LE LLEGUE A LA SESIÓN (Juan, 10-dic-2026: mandó notas de voz en dos pruebas explicando una mezcla de opciones; la de
   «Loops» llegó a las anotaciones del proyecto, pero nadie la leyó: una nota o una elección no avisaba a nadie). UNA función
   para todos los caminos que dejan algo de Juan en la prueba de un proyecto (pruebaElegir_, pruebaNotaGuardar_ y, desde un
   prototipo solo, pvAlProyecto_ en pruebahistorial.js): recibe el proyecto y el ajuste que se acaba de agregar y decide.
   Avisa con una nota, con «Tu versión» o con una elección que deja elegidas TODAS las preguntas del guion (sin preguntas,
   cualquier elección); «Deshacer» no avisa. Al avisar, el proyecto pasa a quien_espera «sesión» SIN cambiar su estado (la
   prueba sigue en Pruebas) y que_falta dice lo que eligió o escribió, sin datos personales (regPersonal_, registro.js): la
   sesión lo lee con proyectos_listar quien_espera=sesion. Solo los proyectos de una sesión (origen sesion_claude_code): los de
   Claudio de la app sacan quién espera de su estado (regDerivar_). No guarda: quien llama hace microGuardar_. → true si avisó. */
function pruebaParaSesion_(m, a) {
  if (!m || !a || m.origen !== REG_ORIGEN_SESION_ || a.de !== 'juan') return false;
  var corto = function (t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); if (regPersonal_(t)) return '(trae un dato personal: léelo en anotaciones)'; return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  var grupos = pruebaGrupos_(m), el = pruebaAnotaciones_(m).eleccion, linea = '';
  var cual = function (gr, e) {
    if (e.k === PRUEBA_OTRA_) return 'su versión ' + (e.texto ? '«' + corto(e.texto, 160) + '»' : '(nota de voz)');
    var op = ((gr && gr.opciones) || []).filter(function (o) { return o.k === e.k; })[0], t = op && op.t ? String(op.t) : '';
    if (t.indexOf(e.k) === 0) t = t.slice(e.k.length).replace(/^\s*[·.:)–—-]\s*/, '');   // «A · Papel» o solo «Papel»
    return e.k + (t ? ' · ' + corto(t, 50) : '');
  };
  if (a.descarta) linea = 'Juan descartó la prueba. Su motivo: ' + (a.texto && a.texto !== 'Nota de voz' ? '«' + corto(a.texto, 220) + '»' : '(escúchalo en anotaciones)');
  else if (a.tipo === 'nota') linea = 'Juan dejó ' + (a.voz ? 'una nota de voz' : 'una nota') + ' en la prueba: ' + (a.texto && a.texto !== 'Nota de voz' ? '«' + corto(a.texto, 220) + '»' : '(escúchala en anotaciones)');
  else if (a.tipo === 'eleccion' && a.opcion === PRUEBA_OTRA_) {
    var gO = grupos.filter(function (x) { return x.grupo === a.grupo; })[0];
    linea = 'Juan eligió ' + cual(gO, { k: PRUEBA_OTRA_, texto: a.version }) + (gO && gO.titulo ? ' en «' + corto(gO.titulo, 60) + '»' : '');
  } else if (a.tipo === 'eleccion' && a.opcion && grupos.every(function (x) { return el[x.grupo] && el[x.grupo].k; })) {
    linea = 'Juan eligió todo en la prueba: ' + (grupos.length ? grupos.map(function (x) { return corto(x.titulo || x.grupo, 50) + ': ' + cual(x, el[x.grupo]); }).join('; ') : a.opcion);
  }
  if (!linea) return false;
  m.quien_espera = 'sesión'; m.que_falta = (linea + '. Léelo y sigue.').slice(0, 300);
  return true;
}
function pruebaProyecto_(id) {
  id = String(id || '').replace(/^pr:/, ''); if (!id) return null;
  microOlvidar_();   // lectura fresca: se escribe con el candado
  return microFilasTodas_().filter(function (x) { return x.id === id; })[0] || null;
}
/* La foto o el audio de una nota: en una carpeta PRIVADA del Drive de alma@ (no se comparte con enlace: puede traer
   capturas con datos). Foto hasta ~4 MB (la pantalla la achica antes), audio hasta ~12 MB (el teléfono graba a 32 kbps). */
var PRUEBA_ARCH_MIME_ = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'audio/mp4': '.m4a', 'audio/webm': '.webm', 'audio/mpeg': '.mp3' };
function pruebaCarpeta_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('PRUEBA_NOTAS_CARPETA_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { console.error('PRUEBA_NOTAS_CARPETA_ID inválida: ' + e); } }
  var f = DriveApp.createFolder('Pruebas · notas de Juan (privado)'); p.setProperty('PRUEBA_NOTAS_CARPETA_ID', f.getId()); return f;
}
function pruebaArchivo_(data, mime, proyecto) {
  mime = String(mime || '').split(';')[0].toLowerCase(); if (mime === 'audio/x-m4a') mime = 'audio/mp4';
  if (!PRUEBA_ARCH_MIME_[mime]) return { error: 'Solo fotos (JPG, PNG) o notas de voz.' };
  data = String(data || '').replace(/^data:[^,]*,/, ''); if (!data) return { error: 'El archivo está vacío.' };
  if (data.length > (/^audio/.test(mime) ? 16000000 : 5600000)) return { error: /^audio/.test(mime) ? 'La nota de voz es muy larga (más de 10 minutos); divídela en dos.' : 'El archivo es muy grande.' };   // audio: hasta ~12 MB (Juan, 7-dic-2026: ninguna nota de voz llegó)
  var nombre = (/^audio/.test(mime) ? 'nota-de-voz-' : 'foto-') + proyecto + '-' + Date.now() + PRUEBA_ARCH_MIME_[mime];
  var f = pruebaCarpeta_().createFile(Utilities.newBlob(Utilities.base64Decode(data), mime, nombre));
  return { id: f.getId(), nombre: nombre, mime: mime };
}
/* { proyecto_id, texto?, foto?: base64, foto_mime?, audio?: base64, audio_mime?, voz?: true (texto dictado), donde? (lo que estaba
   viendo: herramienta · opción · paso) }. Un prototipo solo (prueba_id pv:<archivo>, sin proyecto) guarda su nota con su id
   (pvNotaGuardar_, pruebahistorial.js): el micrófono sirve en toda prueba (Juan, 5-dic-2026).
   Nota de voz sin perderse (Juan, 7-dic-2026: «dice que se está guardando y se guarda en teoría, no debería de pasar esto»):
   el teléfono manda el audio UNA vez con transcribir: true y su cid. Primero queda el audio en Drive; después se pasa a texto
   (si falla, la nota queda igual como «Nota de voz» con su audio); el mismo cid que vuelve (reintento) no se guarda dos veces.
   Cada intento deja su rastro sin texto ni audio (notaTraza_, robot notas_voz_diag); { traza } lo manda el teléfono cuando
   falla de su lado (sin permiso del micrófono, nada grabado, sin red). */
function pruebaNota_(adm, b) {
  if (b.traza) {
    notaTraza_(Object.assign({ de: 'telefono' }, notaTrazaBase_(b), { etapa: String(b.traza.etapa || '').slice(0, 30), error: String(b.traza.error || '').slice(0, 160), audio: Number(b.traza.bytes) || 0, intentos: Number(b.traza.intentos) || 0 }));
    return b.traza.etapa === 'rendida' ? pruebaNotaRendida_(adm, b) : { ok: true };
  }
  var r = null;
  /* Tu versión NARRADA (b.otra = el grupo): viaja por la misma cola sin pérdidas de las notas de voz (NV, js/sa-prueba.js),
     con su cid y sus reintentos, y se guarda como la elección «otra» de esa pregunta (pruebaElegir_), no como nota. */
  try { r = b.otra ? pruebaElegir_(adm, Object.assign({}, b, { grupo: String(b.otra), opcion: PRUEBA_OTRA_ })) : pruebaNotaGuardar_(adm, b); } catch (e) { r = { ok: false, error: String(e.message || e) }; }
  notaTraza_(Object.assign({ de: 'hub' }, notaTrazaBase_(b), { ok: !!(r && r.ok), error: r && !r.ok ? String(r.error || '').slice(0, 160) : '', repetida: !!(r && r.repetida), con_texto: !!(r && r.nota && r.nota.voz && r.nota.texto && r.nota.texto !== 'Nota de voz'), archivo: r && r.nota && r.nota.adjunto ? r.nota.adjunto.id : '' }));
  return r;
}
/* ── Una nota de voz que ya no llega sola se le pasa a Claudio (Juan, 7-dic-2026: «tiene que salir algún error, y
   automáticamente debe mandársele a Claudio para que Claudio lo resuelva»). El teléfono la cuenta una vez por nota cuando
   el Hub la rechazó 4 veces o tras 8 fallas de red o de tiempo (traza «rendida», nvRendida en js/sa-prueba.js). Sale como
   mucho un pedido cada 6 h y unificar.js lo junta con uno abierto de lo mismo. Va sin audio ni texto (el issue es público):
   solo el error, cuántos intentos y el tamaño; la traza completa la lee Claudio con notas_voz_diag. ── */
function pruebaNotaRendida_(adm, b) {
  var t = b.traza || {}, cache = CacheService.getScriptCache();
  if (cache.get('nv_rendida')) return { ok: true, ya_pedido: true };
  if (!esAdminPrincipal_(adm)) return { ok: true, sin_pedido: true };
  var n = Number(t.intentos) || 0, err = String(t.error || 'sin respuesta').replace(/[\u0000-\u001F]/g, ' ').slice(0, 160), kb = Math.round((Number(t.bytes) || 0) * 3 / 4 / 1024);
  var desde = Number(t.desde) ? Utilities.formatDate(new Date(Number(t.desde)), CFG.TZ, 'd MMM HH:mm') : '';
  var json = { rol: 'Claudio, desarrollo del Hub de Spacio AM', tarea: 'Una nota de voz de una prueba no llega al Hub después de ' + n + ' intentos automáticos. Encuentra la causa y arréglala para que llegue sola en su próximo reintento.',
    contexto: { ultimo_error: err, intentos: n, audio_kb: kb, grabada: desde, cid: String(b.cid || '').replace(/[^\w-]/g, '').slice(0, 40),
      codigo: 'js/sa-prueba.js (NV: nvMandar, nvAgenda) y apps-script/pruebaguiada.js (pruebaNota_, pruebaNotaGuardar_, pruebaArchivo_)', diagnostico: 'robot {"action":"notas_voz_diag","n":40}: la traza del teléfono y del Hub' },
    pasos: ['Lee la traza con notas_voz_diag y ubica dónde se corta (teléfono, envío, Drive, transcripción).', 'Reprodúcelo con un audio del mismo tamaño.', 'Arréglalo en un PR corto con su prueba.'],
    restricciones: ['La nota sigue guardada en el teléfono y se vuelve a mandar sola cada 5 min: no le pidas a Juan que la grabe otra vez.', 'Repo público: nada de audio, texto de la nota ni datos personales en el issue ni en el PR.'],
    formato_de_respuesta: 'PR con la causa, la prueba y «Debería…» en Cómo probarlo.' };
  var r = null;
  try { r = paraClaudeCrear_(adm, { titulo: 'Una nota de voz no llega al Hub', app: 'Hub', tipo: 'error', prioridad: 'alta', nivel: 'complejo', sinChat: true, que_quiere: JSON.stringify(json, null, 2),
    resumen: 'Una nota de voz de una prueba no llega al Hub tras ' + n + ' intentos (' + err + ').', unificar: true, canal: 'app' }); } catch (e) { r = { ok: false, error: String(e.message || e) }; }
  if (r && r.ok) cache.put('nv_rendida', '1', 6 * 3600);
  notaTraza_(Object.assign({ de: 'hub' }, notaTrazaBase_(b), { etapa: 'a_claudio', ok: !!(r && r.ok), error: r && !r.ok ? String(r.error || '').slice(0, 160) : '' }));
  return { ok: !!(r && r.ok), pedido: !!(r && r.ok), error: r && !r.ok ? String(r.error || '') : '' };
}
/* LA TRANSCRIPCIÓN DE LAS NOTAS DE VOZ DE PRUEBAS (Juan, 11-dic-2026: tres notas quedaron sin texto o cortadas porque el
   idioma no se forzaba). La ÚNICA función que pasa a texto una nota de voz de Pruebas (una nota, «Tu versión» o el robot
   prueba_nota_retranscribir): siempre en español (ElevenLabs Scribe con language_code 'spa', como conferencia.js; si falla,
   las otras vías también en español) y sin cortar (hasta PRUEBA_VOZ_MAX_ letras, los 10 minutos que acepta una nota). Lo revisa
   .github/pruebas-transcripcion.js: nadie en Pruebas llama a transcribir_ ni a transcribirDiag_ por su cuenta. */
var PRUEBA_VOZ_MAX_ = 10000;
function pruebaTranscribir_(blob) { return String(transcribirDiag_(blob, { idioma: 'es', max: PRUEBA_VOZ_MAX_ }).texto || '').trim(); }
/* Robot prueba_nota_retranscribir { adjunto_id, proyecto_id } (solo con el token del robot): vuelve a pasar a texto, con
   pruebaTranscribir_, una nota de voz que ya está guardada en la carpeta de Pruebas y deja el texto entero donde estaba esa
   nota: «Tu versión» de la elección o la nota del proyecto con ese audio (si no está en ninguna, la anexa como nota de voz)
   y, si está, la nota del banco de la prueba (notas_banco: el prototipo solo que usa, pruebahistorial.js). No le avisa a
   nadie (pruebaParaSesion_ no corre): quien lo pide lee el texto en la respuesta. Nada sale de Drive ni del Hub. */
function pruebaNotaRetranscribir_(b) {
  b = b || {};
  var aid = String(b.adjunto_id || '').replace(/[^\w-]/g, '').slice(0, 80), pid = String(b.proyecto_id || '').replace(/^pr:/, '').replace(/[^\w-]/g, '').slice(0, 40);
  if (!aid || !pid) return { ok: false, error: 'Faltan adjunto_id y proyecto_id.' };
  var f = null; try { f = DriveApp.getFileById(aid); } catch (e) { return { ok: false, error: 'No encuentro ese audio.' }; }
  var car = pruebaCarpeta_().getId(), ps = f.getParents(), dentro = false; while (ps.hasNext()) if (ps.next().getId() === car) dentro = true;
  if (!dentro) return { ok: false, error: 'Ese audio no es de la carpeta de Pruebas.' };
  if (!/^audio\//.test(String(f.getMimeType() || '')) && !/^nota-de-voz-/.test(f.getName())) return { ok: false, error: 'Ese archivo no es una nota de voz.' };
  var texto = pruebaTranscribir_(f.getBlob());
  if (!texto) return { ok: false, error: 'No se pudo pasar a texto (mira el robot stt_estado).' };
  var donde = [], m = null, soltar = null;
  try { soltar = candadoTomar_(10000, { lanzar: true }); } catch (e) { return { ok: false, error: String(e.message || e), texto: texto }; }
  try {
    m = pruebaProyecto_(pid); if (!m) return { ok: false, error: 'Ya no encuentro esa prueba.', texto: texto };
    m.ajustes = m.ajustes || [];
    m.ajustes.forEach(function (a) {
      if (!a || a.de !== 'juan' || !a.adjunto || a.adjunto.id !== aid) return;
      if (a.tipo === 'eleccion' && a.opcion === PRUEBA_OTRA_) {
        var gr = pruebaGrupos_(m).filter(function (x) { return x.grupo === a.grupo; })[0] || {};
        a.version = texto; a.texto = 'Eligió su versión' + (gr.titulo ? ' en ' + gr.titulo : '') + ': «' + texto.slice(0, 400) + '»'; donde.push('eleccion:' + a.grupo);
      } else { a.texto = texto; a.voz = true; donde.push('nota'); }
    });
    if (!donde.length) {
      m.ajustes.push({ ts: Date.now(), de: 'juan', tipo: 'nota', texto: texto, voz: true, donde: 'nota de voz vuelta a transcribir', adjunto: { id: aid, nombre: f.getName(), mime: String(f.getMimeType() || 'audio/mp4') } });
      donde.push('nota nueva');
    }
    microGuardar_(m);
    /* notas_banco: la misma nota en el banco de la prueba (lo que pruebas_lista muestra), con el tope de su propiedad */
    var g = phGuion_(m) || {}, banco = String(g.banco || '').replace(/[^\w-]/g, '');
    if (banco) {
      var l = pvNotasCrudas_(banco), cambio = false;
      l.forEach(function (e) { if (e && e.adjunto && e.adjunto.id === aid) { if (e.tipo === 'eleccion') e.version = texto.slice(0, 600); else e.texto = texto.slice(0, 600); cambio = true; } });
      if (cambio) {
        var sj = JSON.stringify(l); while (sj.length > 8500 && l.length > 1) { l.shift(); sj = JSON.stringify(l); }
        PropertiesService.getScriptProperties().setProperty(PV_NOTAS_ + banco, sj); donde.push('notas_banco');
      }
    }
  } finally { if (soltar) soltar(); }
  eleccionesMarcar_();   // el archivo toma el texto nuevo; a la sesión no le avisa
  return { ok: true, proyecto_id: pid, adjunto_id: aid, largo: texto.length, donde: donde, texto: texto };
}
/* RECUPERAR «TU VERSIÓN» (Juan, 17-dic-2026: «había mandado una respuesta de una versión personalizada, pero después la quité
   por error»). «Deshacer» no borra nada: agrega una elección vacía al historial (m.ajustes) y la versión sigue ahí. El robot
   prueba_version_recuperar { proyecto_id, grupo?, restaurar? } busca la ÚLTIMA «Tu versión» de Juan (de ese grupo, o de
   cualquiera) y devuelve su texto entero y su audio; con restaurar:true la vuelve a dejar como su elección (una copia con la
   hora de ahora y restaurada:true; pruebaAnotaciones_ la toma como la vigente). No avisa a la sesión: quien lo pide ya la lee. */
function pruebaVersionRecuperar_(b) {
  b = b || {};
  var pid = String(b.proyecto_id || '').replace(/^pr:/, '').replace(/[^\w-]/g, '').slice(0, 40), grupo = String(b.grupo || '').replace(/[^\w-]/g, '').slice(0, 40);
  if (!pid) return { ok: false, error: 'Falta proyecto_id.' };
  var es = function (a) { return a && a.de === 'juan' && a.tipo === 'eleccion' && a.opcion === PRUEBA_OTRA_ && (!grupo || a.grupo === grupo); };
  var ultima = function (m) { var l = ((m && m.ajustes) || []).filter(es); return l.length ? l[l.length - 1] : null; };
  var m = pruebaProyecto_(pid); if (!m) return { ok: false, error: 'Ya no encuentro esa prueba.' };
  var v = ultima(m); if (!v) return { ok: false, error: 'Esa prueba no tiene ninguna «Tu versión» de Juan' + (grupo ? ' en ese grupo' : '') + '.' };
  var vigente = (pruebaAnotaciones_(m).eleccion || {})[v.grupo] || null, ya = !!(vigente && vigente.k === PRUEBA_OTRA_ && Number(vigente.ts) === Number(v.ts));
  var out = { ok: true, proyecto_id: pid, grupo: v.grupo, ts: Number(v.ts) || 0, version: String(v.version || ''), adjunto_id: v.adjunto && v.adjunto.id || '', vigente: ya, restaurada: false };
  if (!(b.restaurar === true || b.restaurar === 'true') || ya) return out;
  var soltar = null; try { soltar = candadoTomar_(10000, { lanzar: true }); } catch (e) { out.error = String(e.message || e); return out; }
  try {
    m = pruebaProyecto_(pid); v = ultima(m); if (!v) return out;
    var c = Object.assign({}, v, { ts: Date.now(), restaurada: true, cid: undefined }); delete c.cid;
    m.ajustes.push(c); microGuardar_(m); out.restaurada = true; out.ts = c.ts;
  } finally { if (soltar) soltar(); }
  return out;
}
/* La foto o el audio de una nota o de «Tu versión»: primero a Drive (pruebaArchivo_) y, si se pide y no hay texto, después a
   texto (si eso falla, queda el audio). Una sola regla para los dos caminos. → { adj, texto } | { error } */
function pruebaAdjuntoTexto_(b, texto, pid) {
  var adj = null;
  if (b.foto || b.audio) {
    var ar = b.foto ? pruebaArchivo_(b.foto, b.foto_mime || 'image/jpeg', pid) : pruebaArchivo_(b.audio, b.audio_mime, pid);
    if (ar.error) return { error: ar.error }; adj = ar;
  }
  if (adj && /^audio/.test(adj.mime) && !texto && (b.transcribir === true || b.transcribir === 'true')) {   // el audio ya está en Drive: pasarlo a texto no lo arriesga
    try { texto = pruebaTranscribir_(DriveApp.getFileById(adj.id).getBlob()); } catch (e) { texto = ''; }
  }
  return { adj: adj, texto: texto };
}
function pruebaTextoLimpio_(t) { return String(t || '').replace(/[\u0000-\u0008\u000B-\u001F]/g, '').trim().slice(0, 1500); }
function pruebaNotaGuardar_(adm, b) {
  var texto = pruebaTextoLimpio_(b.texto), adj = null;
  if (b.descarta && !texto && !b.audio) return { ok: false, error: 'Dime por qué la descartas: escríbelo o mándalo en una nota de voz.' };
  if (!texto && !b.foto && !b.audio) return { ok: false, error: 'Escribe algo, o manda una foto o una nota de voz.' };
  var pv = !b.proyecto_id && /^pv:/.test(String(b.prueba_id || '')) ? pvId_(String(b.prueba_id).slice(3)) : '';
  var donde = String(b.donde || '').replace(/[\u0000-\u001F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);
  var cid = String(b.cid || '').replace(/[^\w-]/g, '').slice(0, 40);
  var ya = cid ? pruebaNotaPorCid_(b.proyecto_id, pv, cid) : null;
  if (ya) return { ok: true, repetida: true, nota: { ts: ya.ts, texto: ya.texto, adjunto: ya.adjunto || null, voz: !!ya.voz } };
  var at = pruebaAdjuntoTexto_(b, texto, String(b.proyecto_id || pv || '').replace(/[^\w-]/g, '').slice(0, 40));
  if (at.error) return { ok: false, error: at.error }; adj = at.adj; texto = at.texto;
  var soltar = null; try { soltar = candadoTomar_(10000, { lanzar: true }); } catch (e) { return { ok: false, error: String(e.message || e) }; }
  try {
    var a = { ts: Date.now(), de: 'juan', tipo: 'nota', texto: texto || (adj ? (/^audio/.test(adj.mime) ? 'Nota de voz' : 'Foto') : '') };
    if (adj) a.adjunto = adj; if (b.voz || b.nota_voz) a.voz = true; if (donde) a.donde = donde; if (cid) a.cid = cid; if (b.descarta) a.descarta = true;
    if (pv) return pvNotaGuardar_(pv, a);
    var m = pruebaProyecto_(b.proyecto_id); if (!m) return { ok: false, error: 'Ya no encuentro esa prueba.' };
    m.ajustes = m.ajustes || []; m.ajustes.push(a); pruebaParaSesion_(m, a); microGuardar_(m);   // la nota le llega a la sesión
    return { ok: true, nota: { ts: a.ts, texto: a.texto, adjunto: adj, voz: !!a.voz }, anotaciones: pruebaAnotaciones_(m) };
  } finally { if (soltar) soltar(); }
}
/* La nota que ya llegó con ese cid (un reintento del teléfono tras perder la respuesta) */
function pruebaNotaPorCid_(proyecto_id, pv, cid) {
  var l = [];
  try { if (pv) l = pvNotasCrudas_(pv); else { var m = pruebaProyecto_(proyecto_id); l = (m && m.ajustes) || []; } } catch (e) { l = []; }
  return l.filter(function (x) { return x && x.cid === cid; })[0] || null;
}
var NOTA_TRAZA_ = 'nota_traza', NOTA_TRAZA_MAX_ = 40;
function notaTrazaBase_(b) {
  return { prueba: String(b.prueba_id || '').slice(0, 60), proyecto: String(b.proyecto_id || '').slice(0, 40), cid: String(b.cid || '').slice(0, 40),
    audio: b.audio ? String(b.audio).length : 0, mime: String(b.audio_mime || '').split(';')[0].slice(0, 30) };
}
function notaTraza_(e) {
  try {
    var pp = PropertiesService.getScriptProperties(), l = []; try { l = JSON.parse(pp.getProperty(NOTA_TRAZA_) || '[]'); } catch (x) { l = []; }
    e.ts = Date.now(); l.push(e); l = l.slice(-NOTA_TRAZA_MAX_); var s = JSON.stringify(l);
    while (s.length > 8500 && l.length > 1) { l.shift(); s = JSON.stringify(l); }
    pp.setProperty(NOTA_TRAZA_, s);
  } catch (x) {}
}
/* Robot notas_voz_diag: el rastro de las últimas notas (sin texto ni audio) y los últimos archivos de la carpeta de notas
   (nombre, tamaño, fecha): dice si el audio llegó al Hub aunque la nota no haya quedado. */
function notasVozDiag_(n) {
  var traza = []; try { traza = JSON.parse(PropertiesService.getScriptProperties().getProperty(NOTA_TRAZA_) || '[]'); } catch (e) {}
  var archivos = [];
  try {
    var it = pruebaCarpeta_().getFiles(), todos = [];
    while (it.hasNext() && todos.length < 400) { var f = it.next(); todos.push({ nombre: f.getName(), bytes: f.getSize(), ts: f.getDateCreated().getTime() }); }
    todos.sort(function (a, b) { return b.ts - a.ts; }); archivos = todos.slice(0, Math.min(40, Number(n) || 15));
  } catch (e) { archivos = [{ error: String(e.message || e).slice(0, 160) }]; }
  return { ok: true, traza: traza.slice(-(Number(n) || 15)), archivos: archivos };
}
/* { proyecto_id, grupo, opcion } → se guarda, y la última elección de cada grupo es la que vale. opcion "" = «Deshacer»: la
   pregunta vuelve a quedar sin elegir (Juan, 5-dic-2026: elegir es un botón aparte y se puede deshacer).
   opcion «otra» = TU VERSIÓN (Juan, 10-dic-2026: «queda guardado en la prueba como que no se eligió ni A, ni B, ni C, sino
   que se eligió una opción alternativa»): con texto (hasta 1500) y/o audio (las mismas reglas, Drive y transcripción que una
   nota: pruebaAdjuntoTexto_), y su cid para que un reintento no la guarde dos veces. Llega por aquí (texto) o por pruebaNota_
   (audio, por la cola sin pérdidas). pruebaParaSesion_ decide si le avisa a la sesión.
   Toda elección trae su cid (la cola sin pérdidas del aparato, js/alma-client.js; Decisión 137 (docs/decisiones/137-elegir-se-guarda-primero-en-el-aparato.md)): si ya llegó, no se guarda
   otra vez ni se le avisa dos veces a la sesión (se mira antes y, en el proyecto, otra vez dentro del candado). */
function pruebaElegir_(adm, b) {
  var pv = !b.proyecto_id && /^pv:/.test(String(b.prueba_id || '')) ? pvId_(String(b.prueba_id).slice(3)) : '';
  var k = String(b.opcion || ''), otra = k === PRUEBA_OTRA_, version = '', adj = null, cid = String(b.cid || '').replace(/[^\w-]/g, '').slice(0, 40);
  /* creada: cuándo la eligió en el aparato. Si la pregunta ya tiene una elección más nueva, esta llegó tarde (un reintento
     viejo): ok con vieja, sin guardarla (el orden también se cuida aquí; Decisión 137) */
  var creada = Math.max(0, Number(b.creada) || 0);
  var repetida = function (m) { return { ok: true, repetida: true, anotaciones: pv ? { notas: pvNotas_(pv), eleccion: pvEleccion_(pv) } : pruebaAnotaciones_(m || pruebaProyecto_(b.proyecto_id)) }; };
  if (cid && pruebaNotaPorCid_(b.proyecto_id, pv, cid)) return repetida();
  if (otra) {
    version = pruebaTextoLimpio_(b.texto);
    if (!version && !b.audio) return { ok: false, error: 'Escribe o narra tu versión.' };
    var at = pruebaAdjuntoTexto_({ audio: b.audio, audio_mime: b.audio_mime, transcribir: b.transcribir }, version, String(b.proyecto_id || pv || '').replace(/[^\w-]/g, '').slice(0, 40));
    if (at.error) return { ok: false, error: at.error }; adj = at.adj; version = at.texto;
  }
  if (pv) return pvElegir_(pv, otra ? { grupo: b.grupo, opcion: k, version: version, adjunto: adj, cid: cid, creada: creada } : { grupo: b.grupo, opcion: k, cid: cid, creada: creada });   // un prototipo solo (pruebahistorial.js)
  var soltar = null; try { soltar = candadoTomar_(10000, { lanzar: true }); } catch (e) { return { ok: false, error: String(e.message || e) }; }
  try {
    var m = pruebaProyecto_(b.proyecto_id); if (!m) return { ok: false, definitivo: true, error: 'Ya no encuentro esa prueba.' };   // definitivo: la cola del aparato la suelta (Decisión 137)
    if (cid && (m.ajustes || []).some(function (x) { return x && x.cid === cid; })) return repetida(m);   // llegó dos veces a la vez
    var gr = pruebaGrupos_(m).filter(function (x) { return x.grupo === String(b.grupo || ''); })[0]; if (!gr) return { ok: false, definitivo: true, error: 'Esa prueba no tiene ese grupo de opciones.' };
    var op = k && !otra ? gr.opciones.filter(function (o) { return o.k === k; })[0] : null; if (k && !otra && !op) return { ok: false, definitivo: true, error: 'Esa opción no existe.' };
    if (creada && (m.ajustes || []).some(function (x) { return x && x.tipo === 'eleccion' && x.grupo === gr.grupo && (Number(x.creada) || 0) > creada; })) return { ok: true, vieja: true, anotaciones: pruebaAnotaciones_(m) };
    var a = otra ? { ts: Date.now(), de: 'juan', tipo: 'eleccion', grupo: gr.grupo, opcion: PRUEBA_OTRA_, version: version, texto: 'Eligió su versión' + (gr.titulo ? ' en ' + gr.titulo : '') + ': ' + (version ? '«' + version.slice(0, 400) + '»' : 'nota de voz sin texto') }
      : op ? { ts: Date.now(), de: 'juan', tipo: 'eleccion', grupo: gr.grupo, opcion: op.k, texto: 'Eligió ' + (gr.titulo ? gr.titulo + ': ' : '') + op.k + (op.t ? ' · ' + op.t : '') }
      : { ts: Date.now(), de: 'juan', tipo: 'eleccion', grupo: gr.grupo, opcion: '', texto: 'Deshizo su elección' + (gr.titulo ? ' en ' + gr.titulo : '') + ': vuelve a estar sin elegir' };
    if (adj) { a.adjunto = adj; a.voz = true; } if (cid) a.cid = cid; if (creada) a.creada = creada;
    m.ajustes = m.ajustes || []; m.ajustes.push(a); pruebaParaSesion_(m, a); microGuardar_(m);   // la elección le llega a la sesión
    return { ok: true, texto: a.texto, anotaciones: pruebaAnotaciones_(m) };
  } finally { if (soltar) soltar(); }
}

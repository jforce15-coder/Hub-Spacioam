/* ═══ ANTIALGORITMO (Juan, 18-dic-2026; Decisión 109 (docs/decisiones/109-antialgoritmo-ideas-fuera-de-la-caja.md)) ═══
   «Cada vez que le pidamos a Alma que piense fuera de la caja o que busque, por ejemplo, 10 ideas de algo, 10 ideas de un
   logo, de negocios, de nombres, o si le pedimos específicamente que piense diferente, deberíamos de usar este repo o lo que
   hace para pensar en ideas disruptivas y diferentes.»
   El método viene de mankidev/antialgorithm (licencia MIT, © 2026 mankidev): nombrar lo obvio y alejarse por una razón del
   caso, sembrar desde afuera cuando el pedido es pobre (sin repetir semillas), opciones distintas en especie con UNA
   recomendación, y un registro de jugadas para que la escapatoria no se vuelva el nuevo cliché.
   Una sola pieza: antiIntencion_ decide si el pedido deja una elección creativa abierta; antialgoritmoBloque_ suma el método,
   una semilla y las últimas jugadas al prompt de ESE turno de la secretaria (opAgente_, agente.js), sin otra llamada a la IA;
   antiSacarJugada_ quita la etiqueta [[jugada: …]] de la respuesta (agCerrarTurno_) y guarda la jugada (sin datos del caso).
   Las reglas de la casa ganan sobre el método: no aplica a código, arreglos, textos con forma fija (README, commits, mensajes
   a huéspedes o al equipo) ni cuando Juan pide la versión normal. La voz (ElevenLabs) no se toca: si en una llamada Alma le
   pasa el pedido a la secretaria, el mismo bloque viaja ahí. Las sesiones de Claude usan la misma pieza con
   .claude/skills/antialgoritmo/semilla.js. Check: .github/antialgoritmo.js */
var ANTI_PROP_SEMILLAS_ = 'ANTI_SEMILLAS', ANTI_PROP_JUGADAS_ = 'ANTI_JUGADAS';
var ANTI_RECIENTES_ = 12, ANTI_JUGADAS_VER_ = 8, ANTI_JUGADAS_GUARDA_ = 30;

/* Las semillas (seed.py del repo, en español y más cortas). Por tipo de pedido, y lo común a todos. */
var ANTI_EJES_ = {
  idea: {
    verbo: ['intercambiar', 'esconder', 'construir', 'reparar', 'ordenar', 'seguir', 'atrapar', 'crecer', 'repartir', 'prestar', 'escuchar', 'apilar', 'equilibrar', 'lavar', 'adivinar', 'arrear', 'hacer fila', 'regatear', 'cocinar', 'cavar', 'señalar', 'esperar', 'medir', 'perder', 'rescatar', 'copiar', 'compartir'],
    restriccion: ['un solo intento', 'empeora si esperas', 'no se puede ver de frente', 'otro controla la mitad', 'todo es prestado y se devuelve', 'solo funciona en un lugar', 'dos reglas que pelean', 'la herramienta se gasta con el uso', 'la gente decide', 'eres demasiado pequeño para eso', 'nadie habla el mismo idioma', 'el premio también es el costo', 'se hace en silencio', 'le pasa a muchos a la vez'],
    escala: ['una persona', 'una familia', 'una calle', 'un pueblo entero', 'una multitud de desconocidos', 'una máquina', 'un animal', 'un solo cuarto', 'dos rivales', 'un equipo que no se lleva bien'],
    presion: ['un plazo', 'un rival', 'una deuda', 'el clima', 'una regla que cambia', 'el ruido', 'el hambre', 'una promesa', 'un rumor', 'se acaba el espacio', 'un invitado que no se va', 'el cansancio']
  },
  texto: {
    voz: ['un testigo en primera persona', 'instrucciones en segunda persona', 'una lista simple', 'una carta corta', 'un diálogo oído al pasar', 'una sola frase larga', 'fragmentos cortos', 'pregunta y respuesta', 'una nota que se le deja a alguien', 'la reseña de alguien cansado', 'un niño explicándolo', 'alguien que no está de acuerdo', 'una voz del futuro mirando atrás', 'un rumor que se pasa'],
    entrada: ['un sonido', 'un olor', 'un solo objeto', 'un error', 'una regla', 'un lugar', 'el final', 'algo del cuerpo', 'algo que falta', 'una queja', 'una costumbre', 'un malentendido', 'un gesto', 'una pregunta que nadie contesta'],
    registro: ['simple', 'formal', 'seco', 'cálido', 'directo', 'juguetón', 'escueto', 'cuidadoso', 'nervioso', 'orgulloso']
  },
  visual: {
    tecnica: ['grabado en madera', 'serigrafía', 'sello de goma', 'esténcil con spray', 'collage de papel cortado', 'fanzine fotocopiado', 'pincel de tinta', 'boceto en bolígrafo', 'bordado', 'rótulo de tienda pintado a mano', 'tiza en la acera', 'matriz de LED', 'pantalla CRT vieja', 'impresora de tickets', 'videojuego 3D antiguo', 'tablero de salidas de aeropuerto', 'pantalla de tinta electrónica', 'plano CAD', 'foto con flash', 'rayos X', 'cámara térmica', 'imagen de satélite', 'microscopio', 'cámara de seguridad', 'mapa de radar del clima', 'tubos de neón', 'vitral', 'mosaico', 'cerámica esmaltada', 'maqueta de barro', 'papel doblado', 'hilo y alfileres', 'relieve tallado en madera', 'sombras chinescas', 'acrílico esmerilado con luz atrás'],
    color: ['una sola tinta', 'blanco y negro con un acento', 'dos colores que chocan', 'los colores del material del tema', 'a todo color con un tono que manda', 'muy pálido y luminoso', 'muy oscuro', 'fluorescente', 'solo colores de tierra', 'metálico', 'los colores de un lugar a una hora', 'gris con un punto cálido', 'solo fríos', 'solo cálidos', 'colores de comida'],
    composicion: ['el tema enorme y cortado por los bordes', 'el tema diminuto en un campo vacío', 'visto desde arriba', 'visto desde muy abajo', 'un detalle muy de cerca', 'una cosa repetida muchas veces', 'partido en dos mitades', 'el texto es la imagen', 'una diagonal fuerte', 'bajo y descentrado', 'capas de adelante hacia atrás', 'una multitud de partes pequeñas', 'una sola línea que cruza', 'enmarcado por algo delante', 'de cabeza o girado', 'una sola forma grande y nada más'],
    letra: ['rotulada a mano', 'letras recortadas', 'letras de esténcil', 'alta y condensada', 'muy ancha', 'serif antigua', 'máquina de escribir', 'manuscrita fluida', 'palabras apiladas', 'texto en curva', 'solo letra pequeña', 'una palabra gigante', 'letras hechas con el tema', 'letras encontradas mezcladas', 'texto vertical']
  }
};
var ANTI_COMUNES_ = {
  escenario: ['una azotea', 'un parqueo después del cierre', 'una gasolinera de carretera', 'un bus nocturno', 'el patio de un edificio de viviendas', 'el sótano de un centro comercial', 'la orilla industrial de la ciudad', 'un estadio después del partido', 'una estación de tren', 'un mercado bajo la lluvia', 'un barrio que todavía se construye', 'un aeropuerto de noche', 'un autolavado', 'una lavandería', 'una boda', 'el pasillo de un hospital', 'un gimnasio de colegio', 'la cocina de un hotel', 'una peluquería', 'una radio local', 'un taller mecánico', 'un supermercado a la hora de cerrar', 'la escalera de un edificio', 'un parque al atardecer', 'una piscina pública', 'una oficina de correos', 'un puesto de reparar teléfonos', 'el lugar más alto cerca', 'el agua más cercana al pueblo'],
  region: ['Georgia (el país)', 'el norte de Chile', 'Kerala', 'Hokkaido', 'las Tierras Altas de Escocia', 'Anatolia', 'Sicilia', 'Ghana', 'Mongolia', 'Quebec', 'Java', 'las Islas Feroe', 'Oaxaca', 'Marruecos', 'la Laponia finlandesa', 'Filipinas', 'la Patagonia', 'Kenia', 'Vietnam', 'Islandia', 'Baviera', 'Polonia', 'Sri Lanka', 'los Andes del Perú', 'Portugal', 'Nigeria', 'Corea', 'el nordeste de Brasil', 'Etiopía', 'Gales', 'Nepal', 'Senegal', 'Cerdeña', 'Kazajistán', 'el País Vasco', 'Tasmania', 'Cuba', 'el Medio Oeste de Estados Unidos', 'Croacia', 'Colombia', 'Taiwán', 'Egipto', 'Noruega', 'Bolivia', 'Uzbekistán'],
  ancla: ['escalera', 'bicicleta', 'guante', 'espejo', 'pan', 'imán', 'brújula', 'bisagra', 'niebla', 'abeja', 'cobre', 'hilo', 'lámpara', 'tambor', 'esponja', 'tijeras', 'hielo', 'cactus', 'radio', 'puente', 'llave', 'pluma', 'ladrillo', 'naranja', 'tren', 'moneda', 'hueso', 'nube', 'botón', 'hongo', 'alambre', 'ventilador', 'campana', 'ventana', 'cometa', 'ceniza', 'miel', 'clavo', 'polilla', 'carpa', 'ascensor', 'paraguas', 'casete', 'dados', 'cuchara', 'vela', 'candado', 'batería', 'manguera', 'patineta', 'ropa tendida', 'cono de tráfico', 'boleto', 'despertador', 'caracol', 'globo', 'nudo', 'grúa', 'máscara', 'código de barras', 'llanta', 'peine', 'paracaídas', 'silla de plástico', 'charco', 'humo', 'chile', 'arroz', 'arena', 'limón', 'cabra', 'bambú', 'farol', 'paloma', 'tinaco', 'mango', 'antena', 'botella de vidrio', 'girasol', 'caja de cartón', 'audífonos', 'alfombra', 'bus']
};

/* ── ¿Este pedido deja una elección creativa abierta? ── */
function antiNorm_(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }
/* Lo pide de forma explícita: «fuera de la caja», «piensa diferente», o se queja de lo genérico. */
var ANTI_EXPLICITO_RE_ = /fuera de la caja|out of the box|think different|piensa (?:diferente|distinto|raro|en otra cosa)|piensa algo (?:diferente|distinto|nuevo)|(?:dame|propon(?:me)?|quiero|busca(?:me)?|necesito|ocurre(?:te)?|se te ocurre|inventa(?:me)?) algo (?:diferente|distinto|original|disruptivo|nunca visto|que nadie haya)|disruptiv|(?:muy|demasiado|super|bien|tan) (?:generic|predecible|aburrid|trillad|tipic|obvi|plan[oa])|(?:es|son|suena|suenan|eso es|muy) (?:lo (?:mismo )?de siempre|un cliche|cliche|trillad)|(?:no (?:me des|quiero|sea|sean)) (?:lo (?:mismo )?de siempre|lo tipico|lo obvio|lo generico)|ya (?:lo he )?visto mil veces|suena a (?:ia|chatgpt|robot|plantilla)|tipico de (?:ia|chatgpt)|(?:mas|muy|se|sea|seas|ponte) creativ|sorprendeme|lluvia de ideas|brainstorm/;
/* Pide varias ideas, nombres, logos, eslóganes, negocios… (un número o «unas», «varias»). */
var ANTI_COSAS_ = '(?:ideas?|nombres?|logos?|logotipos?|esloganes?|eslogans?|slogans?|lemas?|titulos?|taglines?|conceptos?|negocios?|marcas?|frases?|campanas?|nombres? comerciales?|opciones de (?:nombre|logo|eslogan|titulo|marca))';
var ANTI_PEDIDO_N_RE_ = new RegExp('(?:\\b\\d{1,2}|\\b(?:dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|doce|quince|veinte|unas?|varias|algunas|otras|mas))\\s+(?:buenas?\\s+|nuevas?\\s+|posibles\\s+|mejores\\s+)?' + ANTI_COSAS_ + '\\b');
var ANTI_PEDIDO_RE_ = /\bideas (?:de|para|sobre)\b|\bidea para\b|\b(?:dame|danos|se te ocurren?|ocurrete|propon(?:me)?|busca(?:me)?|piensa(?:me)?|inventa(?:me)?|necesito) (?:unas? |algunas? |varias? |buenas? )?ideas?\b|\bcomo (?:le |lo |la )?(?:pongo|pondrias|llamo|llamarias|bautizo)\b|\bcomo se (?:podria|puede) llamar\b|\b(?:un |el |otro )?nombre (?:para|bonito para|original para)\b|\bponle (?:un )?nombre\b|\bbautiza(?:r|lo|la)?\b|\b(?:un |el |otro )?(?:logo|logotipo|eslogan|slogan|lema) (?:para|de)\b|\bdisen(?:a|ar|ame|o) (?:un |el )?(?:logo|logotipo|isotipo)\b/;
/* Nunca: código y arreglos, textos con forma fija, mensajes que salen a otros, datos que se leen (los nombres de los huéspedes). */
var ANTI_EXCLUIR_RE_ = /\b(?:arregl|bug|codigo|funcion|variable|commit|readme|pull request|release notes|notas de (?:la )?version|licencia|contrato|factura|recibo|app store|ficha de (?:la )?(?:app|tienda)|plantilla)|\bpr\b|\b(?:mensaje|whatsapp|correo|respuesta) (?:al|a la|a los|para el|para la|para los) (?:huesped|equipo|limpieza|recepcion|socio|propietario)|\b(?:escribele|mandale|enviale|respondele|contestale)\b|\bnombres? (?:de|del) (?:los|las|mis|tus|sus|el|la|este|esta|ese|esa|huesped|reserva|contacto)\b|\ba nombre de\b/;
/* Juan pide la versión normal: se le da (el método es para lo que deja abierto). */
var ANTI_ESTANDAR_RE_ = /\b(?:dame|quiero|hazlo|hazla|prefiero|solo|mejor) (?:lo|la|algo|una version|la version|uno|una) (?:normal|estandar|clasic[oa]|tipic[oa]|convencional|de siempre|tradicional|segur[oa]|sencill[oa])\b/, ANTI_NO_ESTANDAR_RE_ = /\bno (?:quiero|me des|prefiero)\b/;
var ANTI_VISUAL_RE_ = /logo|logotipo|isotipo|portada|poster|cartel|paleta|colores|disen|tipografia|ilustracion|icono|imagen|empaque|mural|fachada|look/;
var ANTI_TEXTO_RE_ = /eslogan|slogan|lema|tagline|frase|titulo|texto|copy|poema|cuento|historia|descripcion|anuncio|post\b|caption|cancion|brindis|discurso/;

/* { tipo: 'idea' | 'texto' | 'visual', por: 'explicito' | 'pedido' } o null. */
function antiIntencion_(texto) {
  var t = antiNorm_(texto); if (!t || t.length > 1500) return null;
  if (ANTI_EXCLUIR_RE_.test(t)) return null;
  var explicito = ANTI_EXPLICITO_RE_.test(t);
  if (!explicito && ANTI_ESTANDAR_RE_.test(t) && !ANTI_NO_ESTANDAR_RE_.test(t)) return null;
  if (!explicito && !ANTI_PEDIDO_N_RE_.test(t) && !ANTI_PEDIDO_RE_.test(t)) return null;
  return { tipo: ANTI_VISUAL_RE_.test(t) ? 'visual' : ANTI_TEXTO_RE_.test(t) ? 'texto' : 'idea', por: explicito ? 'explicito' : 'pedido' };
}

/* ── La semilla, sin repetir las recientes (seed.py: evita la mitad de los valores recién usados de cada eje) ── */
function antiPropsLeer_(clave) { try { var v = PropertiesService.getScriptProperties().getProperty(clave); var o = v ? JSON.parse(v) : []; return Array.isArray(o) ? o : []; } catch (e) { console.error('antiPropsLeer_: ' + e); return []; } }
function antiPropsPoner_(clave, lista) { try { PropertiesService.getScriptProperties().setProperty(clave, JSON.stringify(lista)); } catch (e) { console.error('antiPropsPoner_: ' + e); } }
function antiRecientes_(semillas) {
  var rec = {};
  semillas.slice(-ANTI_RECIENTES_).reverse().forEach(function (s) {   // la más nueva primero
    Object.keys(s || {}).forEach(function (eje) { var v = s[eje]; if (typeof v !== 'string') return; rec[eje] = rec[eje] || []; if (rec[eje].indexOf(v) < 0) rec[eje].push(v); });
  });
  return rec;
}
function antiElegir_(eje, lista, rec, azar) {
  var evitar = (rec[eje] || []).slice(0, Math.floor(lista.length / 2));
  var frescas = lista.filter(function (x) { return evitar.indexOf(x) < 0; }), de = frescas.length ? frescas : lista;
  return de[Math.floor((azar || Math.random)() * de.length) % de.length];
}
/* o.guardar === false: no la anota (para mirar sin gastar el historial). o.azar: un doble del azar para la prueba. */
function antiSemilla_(tipo, o) {
  o = o || {};
  var ejes = ANTI_EJES_[tipo] || ANTI_EJES_.idea, guardadas = antiPropsLeer_(ANTI_PROP_SEMILLAS_), rec = antiRecientes_(guardadas), s = {};
  Object.keys(ejes).forEach(function (eje) { s[eje] = antiElegir_(eje, ejes[eje], rec, o.azar); });
  if (tipo === 'visual') { s.verbo = antiElegir_('verbo', ANTI_EJES_.idea.verbo, rec, o.azar); s.escala = antiElegir_('escala', ANTI_EJES_.idea.escala, rec, o.azar); }
  Object.keys(ANTI_COMUNES_).forEach(function (eje) { s[eje] = antiElegir_(eje, ANTI_COMUNES_[eje], rec, o.azar); });
  if (o.guardar !== false) antiPropsPoner_(ANTI_PROP_SEMILLAS_, guardadas.concat([s]).slice(-ANTI_RECIENTES_));
  return s;
}

/* ── Las jugadas (moves.py): la jugada principal de cada respuesta, para no volverla costumbre ── */
function antiJugadas_(n) { return antiPropsLeer_(ANTI_PROP_JUGADAS_).filter(function (j) { return j && typeof j.m === 'string'; }).slice(-(n || ANTI_JUGADAS_VER_)).reverse(); }
function antiJugadaGuardar_(texto) {
  var m = String(texto || '').replace(/[\[\]\n\r]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120); if (!m) return false;
  var f = ''; try { f = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd'); } catch (e) { f = new Date().toISOString().slice(0, 10); }
  antiPropsPoner_(ANTI_PROP_JUGADAS_, antiPropsLeer_(ANTI_PROP_JUGADAS_).concat([{ f: f, m: m }]).slice(-ANTI_JUGADAS_GUARDA_));
  return true;
}
/* Quita [[jugada: …]] de la respuesta (nadie la ve ni la oye) y la guarda. Sin etiqueta, el texto tal cual. */
var ANTI_JUGADA_RE_ = /\[\[\s*jugada\s*:?\s*([^\]]*?)\s*\]\]/gi;
function antiSacarJugada_(texto) {
  var s = String(texto || ''); if (s.indexOf('[[') < 0) return s;
  var vista = '';
  var limpio = s.replace(ANTI_JUGADA_RE_, function (_, adentro) { if (!vista) vista = adentro; return ''; });
  if (limpio === s) return s;
  if (vista) antiJugadaGuardar_(vista);
  return limpio.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
}

/* ── El bloque del turno: '' si el pedido no deja una elección creativa abierta ── */
function antialgoritmoBloque_(texto, canal, o) {
  var it = null; try { it = antiIntencion_(texto); } catch (e) { console.error('antiIntencion_: ' + e); }
  if (!it) return '';
  var semilla = antiSemilla_(it.tipo, o), jugadas = o && o.sinJugadas ? [] : antiJugadas_().map(function (j) { return j.m; });
  var oral = canal === 'llamada' || canal === 'calle';
  var regla = {
    por_que: it.por === 'explicito' ? 'Juan pidió pensar fuera de la caja (o que no sea lo genérico).' : 'Juan pide ideas, nombres o algo creativo y deja la elección abierta.',
    pasos: [
      'Antes de escribir, nombra para ti en una línea lo obvio («lo obvio aquí es X») y no lo uses salvo que el caso de verdad lo pida.',
      'Parte de lo concreto del pedido (el lugar, la persona, el propósito, lo raro del caso). Si el pedido es pobre, parte de la semilla y átala al tema con una razón; si trae contexto real, la semilla solo empuja lo que queda abierto.',
      'No cambies un cliché por su opuesto conocido («oscuro en vez de claro», «minimalista en vez de recargado»). Raro sin razón tampoco: cada opción con una razón sacada del caso.',
      'Opciones distintas en especie, no variaciones de una sola idea. Puede ir una segura, pero dilo.',
      'Nada de nombres hechos con las dos palabras más obvias del rubro, del primer referente famoso ni de lo que un turista diría primero del lugar.',
      'Una sola recomendación y su porqué en una frase, con un hecho del caso.',
      'Antes de mostrar: ¿serviría para otro proyecto? ¿es lo primero que haría cualquiera? ¿puedo decir por qué encaja aquí? Si falla, cámbialo.'
    ],
    semilla: semilla,
    jugadas_recientes: jugadas.length ? jugadas : '(ninguna todavía)',
    restricciones: [
      'Tus reglas de siempre ganan: español simple, tu tono con esta persona, el número y el formato que pidió.',
      'No inventes datos que pasen por reales (precios, cifras, que un nombre o dominio está libre).',
      'Si tu jugada principal se parece a una de jugadas_recientes, cambia de tipo de jugada: la escapatoria repetida es el nuevo cliché.',
      'Sin ofrecer rehacerlo al final, sin cierre con exclamación y sin explicar el método.'
    ],
    formato_de_respuesta: (oral ? 'Para el oído: 3 opciones como mucho, la recomendada primero, sin listas. ' : '') +
      'Al final, antes de la etiqueta de esfera, una línea aparte: [[jugada: <tu jugada principal en pocas palabras, sin nombres de personas ni datos del caso>]]. Nadie la ve: el sistema la quita.'
  };
  return '\n\nANTIALGORITMO (Decisión 109; método de mankidev/antialgorithm, MIT): ' + JSON.stringify(regla);
}

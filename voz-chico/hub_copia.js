/* GENERADO por tools/voz-chico-copiar.js: copia EXACTA de reglas puras del Hub (apps-script/). No lo edites aquí:
   cambia el original en apps-script/ y corre «node tools/voz-chico-copiar.js». El check .github/voz-chico.js falla si se desfasa. */

/* ── de apps-script/calle.js ── */
var CALLE_CLAUDIO_RE_ = /(?:^|\s)(?:hablar|habla|hablo|hablemos|platicar|platica|conversar|pasame|pasas|pasar|pasarme|comunicame|comunicas|comunicar|comunicarme|conectame|conectas|conectar|conectarme|ponme|pones|llama|llamale|llamar|marca|marcale)(?:\s+\S+){0,3}?\s+(?:con|a|al)\s+(?:el\s+|los\s+de\s+)?(?:claudio|equipo\s+de\s+desarrollo|desarrollo)(?:\s|$)/;
var CALLE_CLAUDIO_NO_RE_ = /(?:^|\s)no\s+(?:quiero\s+|necesito\s+|me\s+)?(?:hablar|habla|pases|pasar|pasame|comuniques|conectes|llames|llamar)(?:\s|$)/;
function calleNorm_(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
function calleClaudio_(texto) { var t = calleNorm_(texto); return !!t && CALLE_CLAUDIO_RE_.test(t) && !CALLE_CLAUDIO_NO_RE_.test(t); }
var CALLE_CHARLA_ = [
  { re: /^(?:(?:hola|oye|bueno) )?(?:alma )?(?:(?:estoy|estamos|solo estoy|nada mas estoy) )?(?:probando|haciendo una prueba)(?: (?:el|la|esto|este|alma|modo|calle|app|voz|microfono|boton|uno|dos|tres|otra|vez))*$/, hablar: 'Te escucho bien.' },
  { re: /^(?:(?:es|solo es) )?(?:una )?prueba(?: (?:uno|dos|tres))*$/, hablar: 'Te escucho bien.' },
  { re: /^(?:(?:hola|oye) )?(?:alma )?(?:me (?:escuchas|oyes)|estas ahi|sigues ahi)$/, hablar: 'Sí, te escucho.' }
];
function calleCharla_(texto) {
  var t = calleNorm_(texto); if (!t || t.split(' ').length > 8) return '';
  for (var i = 0; i < CALLE_CHARLA_.length; i++) if (CALLE_CHARLA_[i].re.test(t)) return CALLE_CHARLA_[i].hablar;
  return '';
}
function calleLimpiar_(t) {
  var s = String(t == null ? '' : t).replace(/\r\n?/g, '\n')
    .replace(/\[\[[\s\S]*?\]\]/g, ' ')                                    // [[esfera: …]], [[opciones]], [[conversar]]
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]\n]+)\]\([^)\s]+\)/g, '$1')                           // [texto](enlace) → texto
    .replace(/https?:\/\/\S+|www\.\S+/gi, '')
    .replace(/^\s*(?:[-•·*]|\d+[.)])\s+/gm, '')                            // viñetas y listas numeradas
    .replace(/^\s*#+\s*/gm, '').replace(/^\s*>\s?/gm, '')
    .replace(/\*\*|__|[*`~|]/g, '')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '');
  s = s.split('\n').map(function (l) { return l.trim(); }).filter(Boolean)
    .map(function (l) { return /[.!?…:;,»"”)]$/.test(l) ? l : l + '.'; }).join(' ');
  try { s = vozSinNotas_(s); } catch (e) {}
  return s.replace(/\s{2,}/g, ' ').replace(/\s+([,.;:!?…])/g, '$1').replace(/([.!?])\.+/g, '$1').trim();
}
function calleCorto_(s, n) {
  s = String(s || '').trim(); if (!s) return '';
  var frases = s.match(/[^.!?…]+[.!?…]+["»”)]*|[^.!?…]+$/g) || [s], out = '', cuenta = 0;
  for (var i = 0; i < frases.length; i++) {
    var f = frases[i].trim(), w = f.split(/\s+/).filter(Boolean).length;
    if (cuenta + w > n) break;
    out += (out ? ' ' : '') + f; cuenta += w;
  }
  if (!out) out = s.split(/\s+/).slice(0, n).join(' ').replace(/[,;:.\-–—]+$/, '') + '…';
  return out;
}
var CALLE_CONFIRMA_RE_ = /^(?:listo|copiado|confirmado|entendido|hecho|anotado|perfecto|claro|ok|okay|de acuerdo|recibido)(?:\s+(?:listo|copiado|confirmado|entendido|hecho|anotado|perfecto|claro|ok|okay|de acuerdo|recibido))*$/;
function calleUnaVez_(s) {
  var frases = String(s || '').match(/[^.!?…]+[.!?…]+["»”)]*|[^.!?…]+$/g); if (!frases) return String(s || '');
  var out = [], normas = [];
  frases.forEach(function (f) {
    f = f.trim(); var n = calleNorm_(f); if (!n) return;
    if (normas.length && normas[normas.length - 1] === n) return;                                    // la misma frase otra vez
    var prev = normas[normas.length - 1];
    if (prev && CALLE_CONFIRMA_RE_.test(prev) && CALLE_CONFIRMA_RE_.test(n.split(' ')[0])) { out.pop(); normas.pop(); }   // «Copiado.» + «Listo, …»: queda la segunda
    out.push(f); normas.push(n);
  });
  return out.join(' ');
}

/* ── de apps-script/voz.js ── */
var VOZ_HERRAMIENTA_RX_ = /(^|[\s«"'(¿¡])[A-Za-z]+(?:_[A-Za-z0-9]+)+(?:\s*\([^)\n]{0,80}\))?(?=$|[\s,.;:!?…»"')])/g;
var VOZ_HERRAMIENTA_HABLADA_RX_ = /(^|[\s«"'(¿¡])(?:nivel[\s_-]+weebo|skip(?:[\s_-]+turn)?|end[\s_-]+call|mostrar[\s_-]+gif)(?:\s*[:=]?\s*(?:\d|cero|uno|dos|tres)\b)?(?:\s*\([^)\n]{0,80}\))?(?=$|[\s,.;:!?…»"')])/gi;
function vozSinNotas_(t) { return String(t || '').replace(/\[[^\]\n]{1,40}\]/g, '').replace(VOZ_HERRAMIENTA_RX_, '$1').replace(VOZ_HERRAMIENTA_HABLADA_RX_, '$1').replace(/\s{2,}/g, ' ').replace(/\s+([,.;:!?…])/g, '$1').replace(/,([.;:!?…])/g, '$1').replace(/^[\s,.;:]+/, '').trim(); }

/* ── de apps-script/rapido.js ── */
var VOZ_RAPIDO_HACER_ = '(?:envi|mand|escrib|contest|respond|reenvi|avis|program|cancel|borr|elimin|quit|olvid|cambi|actualiz|' +
  'corrig|correg|guard|anot|apunt|recuerd|record|aprueb|aprob|marc|asign|encarg|llam|apag|enciend|prend|paus|vigil|cobr|compart|prepar|ajust|' +
  'mejor|agreg|anad|bloque|desbloque|redact|solicit|notific|coordin|reprogram|organiz|gestion)';
var VOZ_RAPIDO_HACER_RE_ = new RegExp('\\b' + VOZ_RAPIDO_HACER_ + '(?:a|e|o|as|es|ar|er|ir|ale|ales|ele|eles|alo|ala|ame|elo|ela|eme|' +
  'arle|erle|irle|arlo|erlo|irlo|aselo|eselo|ate|ete|ite|amos|emos|aron|ieron)\\b');
var VOZ_RAPIDO_HACER_EXTRA_RE_ = /\b(?:dile|diles|decirle|decirles|haz|hazme|hazlo|pon|ponle|ponme|poner|une|unelo|unir|abre|abrele|abrir|cierra|cierrala|cerrar|mueve|muevela|mover|crea|crear|creale|pide|pidele|pedir|pedirle|sube|subir|paga|pagar|deja|dejale|dejar|recuerdame|ten en cuenta|agendar|agendale|agendalo|agendala|agendame|preguntale|preguntales|preguntarle|preguntarles|borrador|borradores)\b|\b(?:necesito|quiero|ocupo) que (?:me |le |les |nos |lo |la )?(?!digas|dices|revises|busques|veas|confirmes|cuentes|leas|consultes|verifiques|expliques)[a-z]{3,}/;
var VOZ_RAPIDO_COMPLETO_RE_ = /\b(?:foto|fotos|fotografia|fotografias|imagen|imagenes|video|videos|pantalla|muestrame|muestramelo|muestramela|muestramelas|muestramelos|ensename|ensenamelo|ensenamelas)\b/;
var VOZ_RAPIDO_HECHO_RE_ = /\b(?:listo|ya esta hecho|ya (?:lo |la |le |les )?(?:envie|mande|escribi|programe|agende|cree|cancele|cambie|guarde|anote|avise|uni|marque)|(?:quedo|queda|quedaron) (?:enviad|programad|agendad|cread|cancelad|guardad|anotad|cambiad|marcad|unid|listo))/;
var VOZ_RAPIDO_NO_SABE_RE_ = /\bno (?:lo |la )?se\b|\bno estoy segura\b|\bno tengo (?:esa|ese) (?:informacion|dato)\b|\bno (?:tengo|cuento con) (?:acceso|herramienta)/;
var RAPIDO_PASAR_ = { name: 'pasar_al_completo', description: 'Pasa este pedido al modelo completo, que tiene todas las herramientas. Úsala en vez de responder si el pedido pide hacer algo (enviar, escribir, programar, crear, cambiar, cancelar, guardar, unir), si necesitas una herramienta que no tienes o si no puedes contestarlo con seguridad con lo que leíste.',
  input_schema: { type: 'object', properties: { motivo: { type: 'string', description: 'Por qué, en pocas palabras' } }, required: [] } };
function rapidoPideHacer_(texto) { var n = rapidoNorm_(texto); return VOZ_RAPIDO_HACER_RE_.test(n) || VOZ_RAPIDO_HACER_EXTRA_RE_.test(n); }
function rapidoNorm_(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9?\s]/g, ' ').replace(/\s+/g, ' ').trim(); }

/* ── de apps-script/guia.js ── */
var GUIA_PIDE_RX_ = /(c[oó]mo (llego|me voy|se llega|puedo llegar|hago para llegar) (a|al|hasta|para)\b|ll[eé]vame (a|al|hasta)\b|gu[ií]ame (a|al|hasta)\b|(dame|necesito) (las )?(direcciones|indicaciones)|direcciones (a|al|para|hasta)\b|indicaciones para llegar)/i;
function guiaPideCamino_(texto) { return GUIA_PIDE_RX_.test(String(texto || '')); }

/* ── de apps-script/escalar.js ── */
var ESCALAR_A_ = '(?:claude|claudio|desarrollo|equipo tecnico|programador|(?:el |mi |tu |al )?agente de [a-z]+)';
var ESCALAR_VERBO_ = '(?:pido|pida|pidas|pidiendo|pedir|pedirle|pedirselo|pedirsela|pedire|pediria|mando|mandar|mandarle|mandarselo|mandare|paso|pasar|pasarle|pasarselo|pasare|' +
  'consulto|consultar|consultarle|consultare|derivo|derivar|derivarlo|derivarle|escalo|escalar|escalarlo)';
var ESCALAR_PROMESA_RE_ = new RegExp('\\b' + ESCALAR_VERBO_ + '\\b[^.?!\\n]{0,45}\\b' + ESCALAR_A_ + '\\b|\\b' + ESCALAR_A_ +
  '\\b[^.?!\\n]{0,30}\\b(?:lo|la|los|las) (?:saque|exporte|arme|haga|revise|programe|agregue|consiga)\\b');
var ESCALAR_PREGUNTA_RE_ = /¿\s*(?:te parece (?:que|si)|quieres que|prefieres que|lo|se lo|le)\s+(?:lo |se lo |la )?(?:pid[ao]|pase|mande|haga en segundo plano|derive)\b/;
var ESCALAR_CAPACIDAD_RE_ = /\bno tengo (?:la |una |esa |ninguna )?(?:capacidad|herramienta|forma|manera|como|acceso)\b|\bno (?:lo |la |los |las )?puedo (?:hacer|sacar|generar|armar|exportar|leer|consultar|acceder|calcular|procesar|cruzar)\b|\bmis herramientas no\b|\bfuera de mi alcance\b/;
function escalarNorm_(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[ \t]+/g, ' ').trim(); }
function escalarNoPudo_(respuesta, ag) {
  if ((ag && ag.noPudo || []).length) return 'herramienta';
  var t = escalarNorm_(respuesta); if (!t) return '';
  if (ESCALAR_PREGUNTA_RE_.test(t)) return 'pregunta';
  if (ESCALAR_PROMESA_RE_.test(t)) return 'promesa';
  if (ESCALAR_CAPACIDAD_RE_.test(t)) return 'capacidad';
  return '';
}

/* ── de apps-script/maricarmen.js ── */
function maricarmenAlter_(b, principal) {
  return !!principal && String((b && b.alter) || '').toLowerCase() === 'maricarmen' ? 'maricarmen' : '';
}

/* ── de apps-script/instantaneas.js ── */
var INST_VOZ_MAX_ = 5, INST_CHAT_MAX_ = 10, INST_MAX_LARGO_ = 160;
var INST_NO_NOMBRE_ = 'y|e|o|u|ni|que|si|ya|no|hoy|manana|pasado|ayer|tiene|tienen|ruta|rutas|para|de|del|la|el|los|las|con|a|al|en|le|les|lo|' +
  'me|mi|mis|su|sus|tu|ella|el|ellos|ellas|esta|este|eso|esto|ese|esa|dile|dime|escribe|escribele|escribirle|avisa|avisale|manda|mandale|' +
  'pregunta|preguntale|tambien|ademas|verificar|verifica|revisar|revisa|ver|confirmar|confirma|buscar|busca|reserva|codigo|tareas|pendientes|' +
  'lunes|martes|miercoles|jueves|viernes|sabado|domingo|como|cuando|llego|llega|sale|entra|asignada|asignado|por|favor|tengo|hay|sus|fechas|estado|' +
  'quien|quienes|cual|cuales|donde|limpieza|limpiezas|trabajo|trabajos|hora|horas|todos|todas|equipo|alguien|nadie';
var INST_V_ = '(?:(?:verificar|verifica|revisar|revisa|revisame|consultar|consulta|confirmar|confirma|ver|checar|chequear|buscar|busca|buscame|' +
  'dime|decime|dame|averiguar|averigua|necesito saber|quiero saber|me dices|me puedes decir|puedes decirme|me podrias decir|puedes revisar|podrias revisar|' +
  'puedes ver|podrias ver|quisiera saber|sabes)\\s+)?';
var INST_DIA_ = '(?:\\s+(?:(?:para|de|del|el|este|esta|en|dia|al|por)\\s+)*(?<dia>hoy|pasado manana|manana|ayer|lunes|martes|miercoles|jueves|viernes|sabado|domingo))?';
function instNorm_(t) {
  var s = String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/check[\s-]*(in|out)s?/g, 'check $1').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  /* Lo que no cambia el pedido, al principio y al final. */
  var antes;
  do { antes = s; s = s.replace(/^(?:alma|oye|hola|buenas|buenos dias|buenas tardes|porfa|por favor|porfavor|una pregunta|pregunta|ok|okay|bueno|a ver|mira|oye alma|disculpa)\s+/, ''); } while (s !== antes);
  do { antes = s; s = s.replace(/\s+(?:por favor|porfa|porfavor|gracias|alma|please)$/, ''); } while (s !== antes);
  return s;
}
function instRe_(s) {
  var tok = '(?:(?!(?:' + INST_NO_NOMBRE_ + ')\\b)[a-z0-9]+)', nombre = tok + '(?:\\s+' + tok + '){0,3}';
  return new RegExp('^' + s.replace('{V}', INST_V_).replace('{N}', '(?<n>' + nombre + ')').replace('{P}', '(?<p>' + nombre + ')').replace('{DIA}', INST_DIA_) + '$');
}
var INST_REGLAS_ = null;
function instReglas_() {
  if (INST_REGLAS_) return INST_REGLAS_;
  var R = function (tipo, s, extra) { return { tipo: tipo, re: instRe_(s), extra: extra || {} }; };
  /* 6 · estado de los equipos (equipos.js): va primero para que «resumen de operaciones» no caiga en otra regla */
  var EQW = '(?:operaciones|finanzas|desarrollo)', EQL = '(?<eq>' + EQW + '(?: (?:y |de |del |el |equipo |equipos )*' + EQW + ')*)';
  var EQG = '(?:los |mis |todos los |cada )?(?:equipos|departamentos|agentes)', EQS = '(?:estado|resumen|reporte|informe)(?: y (?:el )?(?:estado|resumen))?';
  var EQT = '(?: (?:sus |con |y |de )*(?:tareas|limitaciones|problemas|pendientes)(?: (?:y |sus )*(?:tareas|limitaciones|problemas|pendientes))*)?';
  INST_REGLAS_ = [
    /* «¿En qué está trabajando el equipo?» (#990): todas las áreas en esferas alrededor de la roca (equipos.js, recorrido) */
    R('equipos', '{V}(?:en )?(?:que|como) (?:esta|estan|anda|andan|va|van) (?:trabajando|haciendo|avanzando)(?: (?:ahora|hoy))? (?:el |mi |todo el |mis |los |todos los )?(?:equipo|equipos|agentes|bots)(?: de (?:bots|agentes|alma|trabajo))?(?: (?:ahora|hoy))?', { recorrido: true }),
    R('equipos', '{V}(?:en )?que (?:trabaja|trabajan|hace|hacen) (?:el |mi |todo el |mis |los |todos los )?(?:equipo|equipos|agentes|bots)(?: de (?:bots|agentes|alma|trabajo))?(?: (?:ahora|hoy))?', { recorrido: true }),
    R('equipos', '{V}(?:que|cuales) (?:decisiones|cosas|propuestas) (?:del equipo |de los agentes |de mi equipo )?(?:esperan|estan esperando|espera|me esperan) (?:mi|tu) (?:respuesta|si|decision|aprobacion)', { recorrido: true }),
    R('equipos', '{V}como (?:van|estan|andan|va|esta|anda) ' + EQG + '(?: de ' + EQL + ')?' + EQT),
    R('equipos', '{V}(?:el |un )?' + EQS + ' de ' + EQG + '(?: de ' + EQL + ')?' + EQT),
    R('equipos', '{V}como (?:van|va|esta|estan|anda|andan) (?:el equipo de |los equipos de |el departamento de )?' + EQL + EQT),
    R('equipos', '{V}(?:el |un )?' + EQS + ' (?:de|del) (?:el equipo de |los equipos de |equipo de |departamento de )?' + EQL + EQT),
    /* 1 · ruta de todos (antes que la de una persona: «ruta de hoy» no es una persona) */
    R('ruta', '{V}(?:si )?(?:quien|quienes) (?:limpia|limpian|trabaja|trabajan|tiene ruta|tienen ruta|va a limpiar|van a limpiar|esta de turno|estan de turno)(?: asignad[ao]s?)?{DIA}', { todos: true }),
    R('ruta', '{V}(?:las |la )?rutas?(?: del dia| del equipo| de limpieza)?{DIA}', { todos: true }),
    R('ruta', '{V}(?:que|como) (?:rutas hay|estan las rutas|esta la ruta|hay en la ruta)(?: del dia)?{DIA}', { todos: true }),
    R('ruta', '{V}(?:que |cuales |cuantas )?limpiezas (?:hay|tenemos)(?: programadas)?{DIA}', { todos: true }),
    /* 1 · ruta de una persona */
    R('ruta', '{V}(?:que|cual) (?:es la )?ruta (?:tiene|lleva|le toca a|le toca|de) {N}{DIA}'),
    R('ruta', '{V}(?:si )?{N} tiene (?:ruta|trabajos?|limpiezas?)(?: asignad[ao]s?)?{DIA}'),
    R('ruta', '{V}(?:si )?tiene (?:ruta|trabajos?|limpiezas?)(?: asignad[ao]s?)? {N}{DIA}'),
    R('ruta', '{V}(?:la )?ruta (?:de|del dia de) {N}{DIA}'),
    R('ruta', '{V}(?:que|cuales|cuantas|cuantos) (?:trabajos|limpiezas|casas|apartamentos) tiene {N}{DIA}'),
    R('ruta', '{V}a donde (?:va|le toca ir a|le toca a) {N}{DIA}'),
    /* 2 · llegadas y salidas */
    R('operacion', '{V}(?:quien|quienes) (?:llega|llegan|entra|entran|hace check in|hacen check in) y (?:quien |quienes )?(?:sale|salen|se va|se van){DIA}', { modo: 'ambas' }),
    R('operacion', '{V}(?:quien|quienes) (?:llega|llegan|entra|entran|hace check in|hacen check in|tiene check in|tienen check in){DIA}', { modo: 'llegadas' }),
    R('operacion', '{V}(?:quien|quienes) (?:sale|salen|se va|se van|hace check out|hacen check out|tiene check out|tienen check out){DIA}', { modo: 'salidas' }),
    R('operacion', '{V}(?:(?:que|cuales|cuantas|cuantos) )?(?:las |los |hay )?(?:llegadas|check ins?|check in|entradas) y (?:(?:cuantas|cuantos) )?(?:las |los )?(?:salidas|check outs?|check out)(?: hay| tenemos)?{DIA}', { modo: 'ambas' }),
    R('operacion', '{V}(?:(?:que|cuales|cuantas|cuantos) )?(?:las |los |hay )?(?:llegadas|check ins?|check in|entradas)(?: hay| tenemos)?{DIA}', { modo: 'llegadas' }),
    R('operacion', '{V}(?:(?:que|cuales|cuantas|cuantos) )?(?:las |los |hay )?(?:salidas|check outs?|check out)(?: hay| tenemos)?{DIA}', { modo: 'salidas' }),
    R('operacion', '{V}(?:(?:que|cuantas|cuantos) )?(?:reservas|huespedes) (?:llegan|entran){DIA}', { modo: 'llegadas' }),
    R('operacion', '{V}(?:el |un )?resumen(?: de (?:la )?operacion| del dia| de la operacion del dia)?{DIA}(?: (?:cuant[ao]s )?(?:llegadas|salidas)(?: y)?(?: cuant[ao]s)? (?:llegadas|salidas)(?: hubo| hay)?)?', { modo: 'ambas' }),
    R('operacion', '{V}como (?:esta|va|viene) (?:la operacion|el dia)(?: de)?{DIA}', { modo: 'ambas' }),
    /* 3 · una reserva (por nombre o código) */
    R('reserva', '{V}(?:la )?reserva (?:de|del huesped|de la huesped|a nombre de|del|de la) {N}(?: y)?(?: (?:verificar|verifica|revisar|revisa|ver|confirmar|confirma|dime|decime))?(?: si)?(?: (?<cola>ya llego|ya entro|ya hizo check in|sus fechas|las fechas|fechas|como esta|su estado|el estado|cuando llega|cuando sale))?'),
    R('reserva', '{V}(?:la )?reserva (?<n>hm[a-z0-9]{4,})(?: y)?(?: (?:verificar|revisar|ver|dime))?(?: si)?(?: (?<cola>ya llego|ya entro|sus fechas|fechas|como esta|su estado))?'),
    R('reserva', '{V}(?:si )?{N} ya (?<cola>llego|entro|hizo check in)'),
    R('reserva', '{V}(?:si )?ya (?<cola>llego|entro|hizo check in) {N}'),
    R('reserva', '{V}como (?:esta|va) la reserva (?:de|del|de la) {N}'),
    R('reserva', '{V}(?:el )?estado de la reserva (?:de|del|de la) {N}'),
    R('reserva', '{V}(?:que |cuales son las |las )?fechas (?:tiene |de |de la reserva de |trae )?{N}'),
    R('reserva', '{V}cuando (?<cola>llega|sale|entra|se va) {N}'),
    /* 4 · código de acceso */
    R('codigo', '{V}(?:cual es |me das |me pasas |pasame |necesito |el )?(?:el )?codigo(?: de acceso| de la puerta| de entrada| de la cerradura| del equipo)? (?:del|de|de la|para|para el|para la|en|en el) (?:apartamento |apto |depa |departamento |propiedad )?{P}{DIA}'),
    R('codigo', '{V}(?:el )?codigo de acceso {P}{DIA}'),
    /* 5 · tareas y pendientes */
    R('tareas', '{V}(?:que|cuales|cuantas) (?:son las |son mis )?tareas (?:tengo|hay|tenemos|quedan|estan)(?: abiertas| pendientes| activas| urgentes)?(?: hoy)?', { modo: 'tareas' }),
    R('tareas', '{V}(?:si hay )?(?:que |cuales |las |mis )?tareas(?: abiertas| pendientes| activas| urgentes)(?: activas)?(?: hay| tengo| tenemos)?(?: hoy)?', { modo: 'tareas' }),
    R('tareas', '{V}(?:mis|las) tareas', { modo: 'tareas' }),
    R('tareas', '{V}(?:que|cuales|cuantos) (?:son (?:los |mis )?)?pendientes (?:hay|tengo|tenemos|quedan)(?: abiertos| urgentes)?(?: hoy)?', { modo: 'pendientes' }),
    R('tareas', '{V}(?:mis |los )?pendientes(?: abiertos| urgentes)?(?: de hoy)?', { modo: 'pendientes' }),
    R('tareas', '{V}que (?:tengo|hay|tenemos) pendientes?(?: hoy)?', { modo: 'pendientes' }),
    R('tareas', '{V}si hay (?:pendientes|tareas)(?: urgentes)?(?: o (?:tareas|pendientes)(?: urgentes)?)?(?: activ[ao]s| abiert[ao]s)?', { modo: 'pendientes' })
  ];
  return INST_REGLAS_;
}
function instReconocer_(texto) {
  var t = String(texto || '');
  if (!t.trim() || t.length > INST_MAX_LARGO_ || /\n/.test(t) || /\?.+\?/.test(t)) return null;   // dos preguntas: IA
  var s = instNorm_(t); if (!s) return null;
  var reglas = instReglas_();
  for (var i = 0; i < reglas.length; i++) {
    var m = reglas[i].re.exec(s); if (!m) continue;
    var g = m.groups || {};
    return { tipo: reglas[i].tipo, extra: reglas[i].extra, n: g.n || '', p: g.p || '', dia: g.dia || '', cola: g.cola || '', eq: g.eq || '', norm: s };
  }
  return null;
}

/* ── de apps-script/vozfluida.js ── */
var FLUIDA_PALABRAS_ = 40;      // lo más largo que se dice (dos frases cortas)
var FLUIDA_HISTORIA_ = 8;       // mensajes recientes del Chat con Alma que ve el modelo rápido (de las últimas 6 h)
var FLUIDA_SISTEMA_ = 'Ahora hablas por voz con un administrador. ' +
  'Habla en español simple, cálida y directa, como en una plática: 1 o 2 frases cortas (25 palabras como mucho), sin listas, sin markdown, sin enlaces ni emojis. ' +
  'Para datos del negocio usa tus herramientas de leer y di solo lo que leíste; si el dato tiene hora, di de cuándo es. ' +
  'Si te pide HACER algo (enviar, escribir, programar, crear, cambiar, cancelar, guardar, avisar, llamar), si necesitas otra herramienta o si no estás segura, llama pasar_al_completo y no respondas. ' +
  'Nunca digas que hiciste algo. No te presentes ni saludes en cada turno.';
var FLUIDA_PUENTES_ = {
  hacer: ['Claro, ya lo hago.', 'Perfecto, déjame hacerlo.', 'Claro, en eso estoy.', 'Dame un momento y lo hago.'],
  leer: ['Déjame revisar.', 'A ver, déjame ver.', 'Dame un segundo, lo busco.', 'Ya lo reviso.']
};
function fluidaPedido_(texto) { return String(texto || '').replace(/\n?\(Nota de la app:[\s\S]*$/, '').trim(); }
function fluidaDecide_(texto) {
  var p = fluidaPedido_(texto); if (!p) return 'completo';
  if (typeof calleClaudio_ === 'function' && calleClaudio_(p)) return 'completo';
  if (typeof guiaPideCamino_ === 'function' && guiaPideCamino_(p)) return 'completo';
  if (rapidoPideHacer_(p)) return 'hacer';
  if (VOZ_RAPIDO_COMPLETO_RE_.test(rapidoNorm_(p))) return 'completo';
  return 'rapida';
}
function fluidaPuente_(tipo, semilla, anterior) {
  var l = FLUIDA_PUENTES_[tipo === 'hacer' ? 'hacer' : 'leer'], i = Math.abs(Number(semilla) || 0) % l.length;
  if (l[i] === anterior) i = (i + 1) % l.length;
  return l[i];
}
function fluidaRespuesta_(txt) {
  var t = String(txt || '').trim(); if (!t) return '';
  var n = rapidoNorm_(t);
  if (VOZ_RAPIDO_HECHO_RE_.test(n) || VOZ_RAPIDO_NO_SABE_RE_.test(n)) return '';
  if (typeof escalarNoPudo_ === 'function') { try { if (escalarNoPudo_(t, null)) return ''; } catch (e) {} }
  return calleCorto_(calleUnaVez_(calleLimpiar_(t)), FLUIDA_PALABRAS_);
}

/* ═══ SALIDA AL HUÉSPED: el razonamiento interno de Alma nunca sale (18-nov-2026) ═══════════════════════════════════════
   Un huésped de una consulta recibió el análisis interno de Alma («El huésped está pidiendo… Según la base de conocimiento,
   ALMA no puede aprobar… la reserva no está confirmada…», luego «---» y recién la respuesta). El modelo escribió su análisis
   en el campo de la respuesta y nada lo revisaba antes de mandarlo.
   Por la pirámide (docs/PIRAMIDE.md, escalón 1) la revisión no vive en cada camino que redacta, sino en la puerta por la que
   sale TODO mensaje a un huésped: hosp_ (Hospitable: reservas, consultas y programados), waResponder_ y adjEnviarWa_
   (WhatsApp del huésped) y redesEnviar_ (Instagram y Messenger). Un camino nuevo que redacte para un huésped pasa solo.
   · salidaHuesped_(texto) → { ok, texto, recortado, motivo }.
     - Sin señales de razonamiento: sale igual, sin tocar ni un carácter.
     - Con análisis antes de un separador («---», «***», «___», «===») o de un rótulo («Respuesta al huésped:») y la parte
       final limpia: sale SOLO la parte final (recorte limpio).
     - Si no se puede separar: no sale (ok = false). Quien llama recibe { code: 422, bloqueado: 'razonamiento' }; la cola
       deja la fila en «borrador» (revisión) y el aviso va a Pendientes (salidaHuespedAvisar_).
   · Las señales son frases que Alma nunca le diría a un huésped: habla de él en tercera persona («el huésped está
     pidiendo», «el usuario quiere»), cita sus fuentes o reglas («según la base de conocimiento», «mis instrucciones»,
     «system prompt»), habla de sí misma en tercera persona («ALMA no puede»), nombra herramientas o trae rótulos de análisis
     («Análisis:», «Razonamiento:», <thinking>). Prueba: .github/salida-huesped.js. */
/* Un bloque de razonamiento con etiqueta (<thinking>…</thinking>), o abierto y sin cierre hasta el final. Lo comparten la
   salida al huésped y lo que se ve en el chat (chatdicho.js): una sola regla para las dos puertas. */
var RAZONAMIENTO_BLOQUE_RX_ = /<(thinking|analysis|reasoning|scratchpad)>[\s\S]*?(?:<\/\1>|$)\s*/gi;
function razonamientoSinBloques_(t) { return String(t == null ? '' : t).replace(new RegExp(RAZONAMIENTO_BLOQUE_RX_.source, 'gi'), '').trim(); }
var SALIDA_H_SEP_ = /^[ \t]*(?:-{3,}|\*{3,}|_{3,}|={3,}|—{2,}|–{3,})[ \t]*$/m;
var SALIDA_H_ROTULO_ = /^[ \t]*(?:\*\*)?(?:respuesta(?: final)?(?: (?:al|para el) (?:hu[eé]sped|cliente|interesad[oa]))?|mensaje (?:al|para el) (?:hu[eé]sped|cliente)|borrador(?: final)?|texto (?:a enviar|final)|final (?:answer|response|reply)|reply|response(?: to (?:the )?guest)?|message to (?:the )?guest)(?:\*\*)?[ \t]*:[ \t]*(?:\*\*)?[ \t]*(?:\n|$)/im;
/* Alma pensando en voz alta: se corrige («Wait, I need to reconsider…»), relee sus reglas o cuenta lo que hizo el huésped
   (27-dic-2026). Van aparte porque las que se corrigen también frenan un WhatsApp suelto a un número (waEnviarAlguien_).
   «Hold on, let me check with the team» y «un momento, voy a revisar» son mensajes normales: pasan.
   Decisión 219 (docs/decisiones/219-lo-que-alma-dice-tiene-una-persona.md) */
var SALIDA_H_PIENSA_ = [
  { m: 'se corrige en voz alta', rx: /\b(?:(?:I|let me)\s+(?:(?:really\s+|actually\s+)?(?:need|have|ought)\s+to\s+|should\s+|must\s+)?(?:actually\s+|first\s+)?(?:reconsider|re-?think|re-?evaluate|re-?assess|re-?analy[sz]e|re-?draft|start over|think (?:this|it) through)|I\s+(?:need to|should|must)\s+(?:re-?read|re-?check (?:my|the) (?:rules|instructions|response|reply|draft)|rewrite|rephrase|not (?:mention|reveal|disclose|promise)))\b|\blet me (?:draft|craft|compose) (?:a|the|my)\b/i },
  { m: 'se corrige en voz alta', rx: /(?:^|[\n.!?…]\s*)(?:(?:oh|ok|okay|no|hmm+),?\s+)?(?:wait|hmm+|hold on|actually)\b[\s,.…!—–-]+(?:actually,?\s+|but\s+|so\s+|no,?\s+)?(?:(?:the|this) (?:guest|user|customer|instructions?|rules)\b|I (?:misread|made a mistake|was wrong|missed)\b|that(?:'|’)?s (?:not right|wrong|incorrect)\b)/i },
  { m: 'se corrige en voz alta', rx: /(?:^|[^\wáéíóúñ])(?:debo|necesito|tengo que|deber[ií]a|d[eé]jame|voy a|perm[ií]teme)\s+(?:reconsiderar|replantear\w*|releer|repensar\w*|reevaluar|reanalizar|reescribir\w*|volver a (?:leer|pensar)|(?:corregir|rehacer|redactar) (?:mi|la) (?:respuesta|borrador))(?![\wáéíóúñ])/i },
  { m: 'se corrige en voz alta', rx: /(?:^|[^\wáéíóúãõç])(?:preciso|devo|tenho que|deixe-me|vou)\s+(?:reconsiderar|repensar|reler|reavaliar|reescrever)(?![\wáéíóúãõç])/i },
  { m: 'habla del huésped en tercera persona', rx: /\bthe\s+(?:guest|user|customer)\s+(?:said|asked|wrote|mentioned|replied|requested|just|already|hasn['’]t|didn['’]t|has (?:already|not|been))\b|\bthe\s+(?:guest|user|customer)['’]s\s+(?:last |latest |previous )?(?:message|question|request|language|tone)\b/i },
  { m: 'habla del huésped en tercera persona', rx: /(?:^|[^\wáéíóúñ])(?:el|la)\s+(?:hu[eé]sped|usuari[oa]|cliente)\s+(?:dijo|pregunt[oó]|pidi[oó]|escribi[oó]|mencion[oó]|respondi[oó]|solicit[oó]|acaba de)(?![\wáéíóúñ])|\bmensaje del (?:hu[eé]sped|usuario|cliente)\b/i },
  { m: 'habla del huésped en tercera persona', rx: /(?:^|[^\wáéíóúãõç])(?:o|a)\s+(?:h[oó]spede|usu[aá]ri[oa]|cliente)\s+(?:est[aá]\s+(?:perguntando|pedindo|dizendo|querendo|solicitando)|pergunta|pede|quer|diz|disse|perguntou|pediu|escreveu|precisa)(?![\wáéíóúãõç])/i },
  { m: 'cita su base de conocimiento o sus reglas', rx: /\b(?:according to|based on|per) my (?:instructions|guidelines|rules|prompt)\b/i }
];
/* suelto: un WhatsApp a un número puede ser para el equipo, y ahí «el huésped pidió toallas» es lo normal: solo cuenta lo demás. */
function salidaHuespedPiensa_(t, suelto) {
  t = String(t || '');
  for (var i = 0; i < SALIDA_H_PIENSA_.length; i++) if (!(suelto && /tercera persona/.test(SALIDA_H_PIENSA_[i].m)) && SALIDA_H_PIENSA_[i].rx.test(t)) return SALIDA_H_PIENSA_[i].m;
  return '';
}
/* Alma explica por qué no contesta, en vez de dar la señal (SIN_RESPUESTA). Una frase suelta no basta («no hay preguntas nuevas del
   equipo, todo listo para tu llegada» es un mensaje normal): frena si, al quitar esas frases, casi no queda mensaje, o si además
   cuenta la conversación desde fuera. Son frases enteras; salidaSinExplicar_ devuelve lo que queda al quitarlas.
   Decisión 224 (docs/decisiones/224-no-contestar-es-una-senal.md) */
var SALIDA_H_NOCONTESTA_RX_ = (function () {
  var N = '(?:informaci[oó]n|pregunta|solicitud|petici[oó]n|duda)(?:es|s)?', Q = '(?:information|info|question|request|message)s?', SOLO = '(?:s[oó]lo|solamente|simplemente|[uú]nicamente)', JUST = '(?:just|simply|only|merely)', FIN = "(?: (?:here|again|further|now|yet|at this (?:point|time)))*";
  return new RegExp('(?<![\\p{L}\\p{N}])(?:' + [
    'no hay nada (?:nuevo |m[aá]s |pendiente )?(?:aqu[ií] )?(?:que|por|para|a) (?:responder|contestar)(?:le)?(?: aqu[ií])?',
    'no hay nada nuevo que (?:agregar|a[ñn]adir|aportar|decir)(?:le)?(?: aqu[ií])?',
    'no hay (?:ninguna? )?' + N + '(?: nuevas?)? (?:ni|o) (?:ninguna? )?' + N + '(?: nuevas?)?',
    'no hay (?:ninguna? )?' + N + ' (?:nuevas?|que (?:responder|contestar|atender))',
    'no (?:hace falta|es necesari[oa]|se necesita|se requiere|requiere|amerita) (?:(?:una |m[aá]s |otra |ninguna )?respuesta|(?:responder|contestar|escribir)(?:le)?)(?: al hu[eé]sped)?(?: nada)?(?: aqu[ií])?',
    '(?:no (?:necesito|debo|tengo que|voy a)|prefiero no|mejor no) (?:responder|contestar)(?:le)?(?: nada)?(?: aqu[ií])?',
    'no (?:le )?(?:respondo|contesto)(?: nada)?', '(?:guardo|guardar[eé]|me quedo en|mantengo(?: el)?) silencio', 'ya (?:qued[oó]|est[aá]) (?:todo )?(?:resuelto|respondido|contestado)',
    '(?:(?:esto|este mensaje|su mensaje|el mensaje) )?es (?:' + SOLO + ' un|un simple) (?:acuse(?: de recibo)?|agradecimiento|cierre|mensaje de (?:agradecimiento|cierre))',
    '(?:(?:el|la|este|esta) hu[eé]sped (?:(?:' + SOLO + '|ya|nos|me|se|tambi[eé]n) ){0,3}|(?:' + SOLO + '|ya) (?:(?:nos|me|se) )?)(?:est[aá] (?:(?:' + SOLO + '|nos) )*(?:agradeciendo|despidi[eé]ndo(?:se)?|acusando(?: de)? recibo)|agradec(?:e|i[oó])|(?:dio|da) las gracias|dijo gracias|despide|despidi[oó])(?: (?:por )?(?:la|el|su|tu|nuestra) (?:ayuda|mensaje|atenci[oó]n|informaci[oó]n|respuesta|apoyo))?',
    "(?:there(?:'s| is) )?nothing (?:new |else |more |further )?(?:here )?(?:to|that needs? to be) (?:respond(?:ed)?(?: to)?|repl(?:y|ied)(?: to)?|answer(?:ed)?|address(?:ed)?)" + FIN,
    "(?:there(?:'s| is) )?nothing (?:new |else |more |further )?to (?:add|say)" + FIN,
    "(?:(?:there(?:'s| is| are)|i see) )?no new " + Q + '(?:,? (?:or|and|nor) (?:new )?' + Q + ')?(?: in (?:the|this|their) (?:last )?message)?' + FIN,
    "(?:there(?:'s| is| are)|i see) no (?:open |pending |further )?(?:question|request)s?(?: to (?:answer|address|respond to)| in (?:the|this|their) (?:last )?message)?" + FIN,
    'no (?:further )?(?:reply|response|answer|action)(?: (?:is |was )?(?:needed|required|necessary|warranted))?' + FIN, 'no (?:requiere|amerita|necesita) (?:ninguna )?acci[oó]n',
    "(?:there(?:'s| is) )?no (?:need|reason) (?:for me )?to (?:reply|respond|answer)" + FIN,
    "i (?:don't|do not|shouldn't|should not|won't|will not) (?:need to |have to )?(?:reply|respond|answer)(?: to (?:this|that|them))?" + FIN,
    "(?:(?:the |this )?(?:guest|hu[eé]sped)|they|he|she)(?:'re|'s| are| is| was| were| has| have)? (?:" + JUST + ' |already )?(?:(?:said|saying|say) (?:thanks|thank you|ok|okay|goodbye)|thank(?:ing|ed)(?: us| me)?|acknowledg(?:ing|ed)(?: (?:the|our|my) (?:message|reply|info|information))?|being polite)',
    "(?:this|it|this message|their message)(?:'s| is| was) " + JUST + ' an? (?:acknowledge?ment|thank[- ]you (?:message|note|reply)|closing (?:message|remark))',
    'n[aã]o h[aá] nada (?:de novo |novo |mais )?(?:para|a|que) (?:responder|acrescentar)(?: aqui)?',
    'n[aã]o (?:[eé] necess[aá]rio|[eé] preciso|precisa|preciso|vou|devo|h[aá] necessidade de) responder(?: aqui)?',
    '(?:(?:o|a) h[oó]spede )?(?:s[oó]|apenas|somente|j[aá]) (?:agradeceu|est[aá] agradecendo|se despediu)'
  ].join('|') + ')(?![\\p{L}\\p{N}])', 'giu');
})();
/* Además de no contestar, habla de la conversación desde fuera. */
var SALIDA_H_DESDE_FUERA_RX_ = /\b(?:el|la) hu[eé]sped\b|\bthe guest\b|\b[oa] h[oó]spede\b|\btheir (?:last )?(?:question|message|request|reply)s?\b|\bthey (?:already|only|just|said|asked)\b|\balready (?:answered|covered|addressed|replied)\b|\bprevious (?:message|reply|answer) (?:already|covers)\b|\b(?:el|nuestro|mi) (?:mensaje|respuesta) anterior ya\b|\bya (?:se )?le (?:respond|contest|expli|inform)|\bla conversaci[oó]n (?:ya )?(?:est[aá]|qued[oó]) (?:cerrada|resuelta|completa)|\bconversation is (?:closed|complete|over)\b/i;
function salidaSinExplicar_(t) { return String(t || '').replace(/’/g, "'").replace(SALIDA_H_NOCONTESTA_RX_, ' '); }
/* Cuántas letras dicen algo: sin signos ni conectores sueltos. */
function salidaLetras_(t) { return String(t || '').replace(/(?<![\p{L}\p{N}])(?:y|e|porque|pues|ya que|as[ií] que|aqu[ií]|and|so|since|because|as|here|pois|nota)(?![\p{L}\p{N}])/giu, ' ').replace(/[^\p{L}\p{N}]/gu, '').length; }
function salidaNoContesta_(t) {
  t = String(t || ''); var queda = salidaSinExplicar_(t); if (queda === t.replace(/’/g, "'")) return '';
  return salidaLetras_(queda) < 8 || SALIDA_H_DESDE_FUERA_RX_.test(queda) ? 'explica por qué no contesta' : '';
}
/* La señal «no hace falta contestar» (SIN_RESPUESTA): con guion bajo, en mayúsculas o sola. «Te quedaste sin respuesta» es texto normal. */
var SENAL_SILENCIO_ = { baja: /\[?\s*\b(?:sin_respuesta|no_(?:responder|contestar|reply|response))\b\s*\]?\.?/i, alta: /\[?\s*\b(?:SIN[ \t-]*RESPUESTA|NO[ \t-]*(?:RESPONDER|REPLY|RESPONSE))\b\s*\]?\.?/, sola: /^\W*(?:sin[\s_-]*respuesta|no[\s_-]*(?:responder|reply|response)|silencio)\W*$/i };
function senalSilencio_(t) { t = String(t || ''); return SENAL_SILENCIO_.baja.test(t) || SENAL_SILENCIO_.alta.test(t) || SENAL_SILENCIO_.sola.test(t); }
function senalSilencioQuitar_(t) { t = String(t || ''); return SENAL_SILENCIO_.sola.test(t) ? '' : t.replace(new RegExp(SENAL_SILENCIO_.baja.source, 'gi'), '').replace(new RegExp(SENAL_SILENCIO_.alta.source, 'g'), ''); }
/* En qué idioma está, con margen de sobra ('es' · 'en'), o '' si es corto, mezcla los dos o es otro idioma. */
function salidaIdioma_(t) {
  var w = String(t || '').toLowerCase().replace(/https?:\/\/\S+|«[^»]*»|"[^"]*"|“[^”]*”/g, ' ').split(/[^a-záéíóúñü'’]+/), n = { es: 0, en: 0 };
  w.forEach(function (x) {
    if (/^(?:el|la|los|las|que|qué|de|del|en|un|una|por|para|con|es|está|están|te|tu|tus|y|si|sí|se|su|nos|puedes|hola|gracias|al|más|como|cuando)$/.test(x)) n.es++;
    else if (/^(?:the|and|is|are|you|your|to|of|it|we|our|for|with|this|that|will|have|has|at|from|can|be|there|they|if|when|hi|thanks|i|i'm|we're|there's|you're)$/.test(x)) n.en++;
  });
  return n.es >= 6 && n.es >= 5 * n.en ? 'es' : n.en >= 6 && n.en >= 5 * n.es ? 'en' : '';
}
/* ¿El texto está en otro idioma que lo que escribió la persona? Solo entre español e inglés y con las dos partes claras. */
function salidaOtroIdioma_(texto, pregunta, idioma) {
  if (/\b(?:ingl[eé]s|english|espa[ñn]ol|spanish|castellano)\b/i.test(String(pregunta || ''))) return '';   // habla de un idioma: puede pedir el otro
  var suyo = idiomaDe_(pregunta), sale = salidaIdioma_(texto);
  return sale && (suyo === 'es' || suyo === 'en') && suyo !== sale && (!idioma || idioma === suyo) ? SALIDA_H_IDIOMA_ : '';
}
var SALIDA_H_IDIOMA_ = 'no está en el idioma de la conversación';
/* Un WhatsApp de un encargo o un correo que no va por la conversación de un huésped: '' o el motivo para no mandarlo.
   externo: lo escribió el modelo para esa persona, así que tampoco puede explicar por qué no contesta. */
function salidaSueltaMal_(texto, externo) { return salidaHuespedPiensa_(texto, true) || (senalSilencio_(texto) ? 'trae un marcador interno' : '') || (externo ? salidaNoContesta_(texto) : ''); }
/* Alma dio la señal de no contestar, pero el mensaje pide algo (trae una pregunta o un pedido, cuenta un problema o quedó en AMARILLO) o ella había escrito algo más
   junto a la señal: no es silencio, lo ve el equipo. Lo que entero es un «gracias» o un saludo no cuenta para lo segundo. */
var CALLADO_PIDE_RX_ = /(?<![\p{L}\p{N}])(?<!\b(?:no|ya no|don't|not|n[aã]o) )(?:necesit(?:o|amos|a|aba|ar[ií]a)|quisi[eé]ra(?:mos)?|quiero|queremos|me gustar[ií]a|nos gustar[ií]a|(?:m[aá]nda|env[ií]a|da|d[ií]|p[aá]sa|ay[uú]da|av[ií]sa|conf[ií]rma|ind[ií]ca|expl[ií]ca|mu[eé]stra)(?:me|nos)(?:l[oa]s?)?|(?:me|nos) (?:puede[ns]?|podr[ií]a[ns]?|ayuda[ns]?|manda[ns]?|env[ií]a[ns]?|regala[ns]?)|por favor|need|please|could you|can you|would like|preciso|precisamos|quero|queria|gostaria|me manda|poderia)(?![\p{L}\p{N}])/iu;
function calladoPide_(ctx) {
  var t = String((ctx && ctx.texto) || '');
  if (/[?¿]/.test(t) || ctx.nivel === 'AMARILLO' || CALLADO_PIDE_RX_.test(t.replace(/’/g, "'")) || (typeof chicoMotivos_ === 'function' && chicoMotivos_(t, true).length)) return true;
  return (!!ctx.mezclaTexto && !(typeof chicoInocente_ === 'function' && chicoInocente_(t.split('\n').filter(function (x) { return x.trim(); }))));
}
var SALIDA_H_SENALES_ = [
  { m: 'habla del huésped en tercera persona', rx: /\b(?:el|la|este|esta)\s+(?:hu[eé]sped|usuario|usuaria|cliente|interesad[oa]|prospecto)\s+(?:est[aá]\s+(?:pidiendo|preguntando|solicitando|diciendo|escribiendo|consultando|buscando|intentando|confirmando|reclamando)|pide|pregunta|solicita|quiere|dice|escribe|menciona|consulta|necesita|indica|plantea|busca|desea|parece|ya\s+(?:tiene|pag[oó]|reserv[oó]))\b/i },
  { m: 'habla del huésped en tercera persona', rx: /(?:^|[^\wáéíóúñ])(?:el|la|este|esta)\s+(?:hu[eé]sped|usuario|usuaria|cliente)\s+(?:(?:solo|solamente|simplemente|[uú]nicamente|ya|no|nos|me|se|tambi[eé]n)\s+){0,3}(?:est[aá]\s+(?:solo\s+|solamente\s+|simplemente\s+)?(?:nos\s+)?(?:agradeciendo|despidi[eé]ndo(?:se)?|acusando|respondiendo|contestando)|agradec(?:e|i[oó])|dio las gracias|da las gracias|despide|despidi[oó]|contest[oó]|pregunt[oó]|pidi[oó])(?![\wáéíóúñ])/i },
  { m: 'habla del huésped en tercera persona', rx: /\bthe\s+hu[eé]sped(?:es)?\b|\bthe\s+(?:guest|user|customer)\s+(?:(?:is|was|has been)\s+(?:(?:just|simply|only|merely|already|now)\s+)?(?:thanking|acknowledging|confirming|expressing|responding|replying|saying)|thanked|acknowledged|responded|appears to|did not)\b|\bguest\s+(?:is\s+|was\s+)?(?:only|just|simply|merely)\s+(?:said|saying|thank(?:ed|ing)|acknowledg(?:ed|ing))\b/i },
  { m: 'habla del huésped en tercera persona', rx: /(?:^|[^\wáéíóúãõç])(?:o|a)\s+h[oó]spede\s+(?:(?:s[oó]|apenas|somente|j[aá])\s+)?(?:agradeceu|agradece|est[aá]\s+agradecendo|se\s+despediu|confirmou)(?![\wáéíóúãõç])/i },
  { m: 'habla del huésped en tercera persona', rx: /\bthe\s+(?:guest|user|customer)\s+(?:is\s+(?:asking|requesting|saying|writing|trying|looking)|asks|wants|says|mentions|needs|requests|seems)\b/i },
  { m: 'cita su base de conocimiento o sus reglas', rx: /\b(?:seg[uú]n|de acuerdo (?:con|a)|conforme a)\s+(?:la|mi|mis|las|nuestra|nuestras|el)\s+(?:base de conocimiento|instrucciones|reglas|prompt|pol[ií]tica interna)\b|\bbase de conocimiento\b|\bknowledge base\b|\b(?:mis|las) instrucciones (?:dicen|indican|del sistema|me piden)\b|\bsystem prompt\b|\b(?:el|mi) prompt\b|\b(?:my|the) instructions (?:say|state|tell)\b/i },
  { m: 'habla de sí misma en tercera persona', rx: /\bALMA\b|\bAlma\s+(?:no\s+(?:puede|debe|deber[ií]a|tiene que)|debe|deber[ií]a)\b/ },
  { m: 'decide qué responder en voz alta', rx: /\b(?:debo|deber[ií]a|tengo que|voy a|conviene)\s+(?:responder(?:le)?|contestar(?:le)?|escribir(?:le)?|decirle|explicarle|aclararle)\b|\b(?:I|we)\s+(?:should|need to|must|will)\s+(?:reply|respond|answer|tell (?:him|her|them))\b/i },
  { m: 'nombra una herramienta o un marcador interno', rx: /\b(?:SIN_RESPUESTA|NO_RESPONDER|NO_CONTESTAR|NO_REPLY|NO_RESPONSE|REESCRIBE_LIMPIO)\b|\b(?:usar|uso|llamo|llamar|invoco|invocar|con)\s+la\s+herramienta\b|\btool[_ ](?:use|call|result)\b|\bfunction[_ ]call\b|<\/?(?:thinking|analysis|reasoning|scratchpad)>/i },
  { m: 'trae un rótulo de análisis', rx: /^[ \t]*(?:\*\*)?(?:an[aá]lisis|razonamiento|pensamiento|nota interna|notas internas|contexto interno|reasoning|analysis|thinking|internal note)(?:\*\*)?[ \t]*:/im }
];
function salidaHuespedSenal_(t) {
  t = String(t || '');
  for (var i = 0; i < SALIDA_H_SENALES_.length; i++) if (SALIDA_H_SENALES_[i].rx.test(t)) return SALIDA_H_SENALES_[i].m;
  return salidaHuespedPiensa_(t) || salidaNoContesta_(t);
}
function salidaHuespedLimpio_(t) { t = String(t || '').trim(); return t.replace(/[\s.,;:·—\-–()\[\]"'«»*_]/g, '').length >= 12 && !salidaHuespedSenal_(t); }
function salidaHuesped_(texto) {
  var t = String(texto == null ? '' : texto), motivo = salidaHuespedSenal_(t);
  if (!motivo) return { ok: true, texto: t, recortado: false, motivo: '' };
  /* 1) <thinking>…</thinking> (o abierto hasta el final): se quita el bloque. */
  var sinBloque = razonamientoSinBloques_(t);
  if (sinBloque !== t.trim() && salidaHuespedLimpio_(sinBloque)) return { ok: true, texto: sinBloque, recortado: true, motivo: motivo };
  /* 2) Análisis + separador + respuesta: sale lo que queda después del último separador. */
  var partes = t.split(new RegExp(SALIDA_H_SEP_.source, 'gm'));
  if (partes.length > 1) {
    var ultima = partes[partes.length - 1].trim();
    ultima = ultima.replace(new RegExp('^' + SALIDA_H_ROTULO_.source.slice(1), 'i'), '').trim();
    if (salidaHuespedLimpio_(ultima)) return { ok: true, texto: ultima, recortado: true, motivo: motivo };
  }
  /* 3) Análisis + rótulo («Respuesta al huésped:»): sale lo que sigue al último rótulo. */
  var rx = new RegExp(SALIDA_H_ROTULO_.source, 'gim'), m, corte = -1;
  while ((m = rx.exec(t))) { corte = m.index + m[0].length; if (!m[0].length) rx.lastIndex++; }
  if (corte > 0) {
    var tras = t.slice(corte).trim();
    if (salidaHuespedLimpio_(tras)) return { ok: true, texto: tras, recortado: true, motivo: motivo };
  }
  return { ok: false, texto: '', recortado: false, motivo: motivo };
}
/* La puerta: lo que devuelve el envío cuando no sale. Mismo formato que hosp_ ({ code, error }) y que WhatsApp ({ ok, code, error }). */
function salidaHuespedBloqueo_(motivo, destino, texto) {
  try { salidaHuespedAvisar_(destino, motivo, texto); } catch (e) { console.error('salidaHuespedAvisar_: ' + e); }
  console.error('salida al huésped bloqueada (' + motivo + ') · ' + destino);
  var error = motivo === SALIDA_H_IDIOMA_ ? 'no se mandó: el texto ' + motivo + '. Quedó en revisión.' : 'no se mandó: el texto traía razonamiento interno de Alma (' + motivo + '). Quedó en revisión.';
  return { ok: false, code: 422, bloqueado: 'razonamiento', error: error, json: { message: error } };
}
/* Aviso a Pendientes (no a WhatsApp: nada salió y nadie corre), uno por texto cada 30 min: el mismo borrador que se intenta
   por dos caminos (el programado y el mensaje directo de una consulta) avisa una sola vez. */
function salidaHuespedClave_(texto) {
  var t = String(texto || '').replace(/\s+/g, ' ').slice(0, 600), h = 0;
  for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
  return 'salidah_' + (h >>> 0).toString(36) + '_' + t.length;
}
/* revision: la frenó el revisor, no el análisis interno. */
function salidaHuespedAvisar_(destino, motivo, texto, revision) {
  var cache = null, k = salidaHuespedClave_(texto);
  try { cache = CacheService.getScriptCache(); if (cache.get(k)) return; cache.put(k, '1', 1800); } catch (e) {}
  var copia = ''; try { copia = borradorFuera_(String(texto || '').slice(0, 1500)); } catch (e) { console.error('salidaHuespedAvisar_: ' + e); }   // sin códigos ni teléfonos: el aviso va por push y correo
  var otroIdioma = motivo === SALIDA_H_IDIOMA_;
  avisarAdmins_(otroIdioma ? 'ALMA · respuesta retenida (otro idioma)' : revision ? 'ALMA · respuesta retenida (revisión)' : 'ALMA · respuesta retenida (razonamiento interno)',
    'No le mandé este mensaje al huésped porque ' + (otroIdioma ? motivo : revision ? 'no pasó la revisión: ' + borradorFuera_(motivo, false) : 'traía mi análisis interno (' + motivo + ') y no pude separar la respuesta') + '.\n' +
    'Conversación: ' + destino + '\nRevísalo y respóndele tú desde el Hub.\n\nTexto retenido:\n' + (copia || 'No lo pude copiar aquí.'), false, destino);
}

/* ═══ El mismo mensaje no sale dos veces (21-nov-2026) ═══════════════════════════════════════════════════════════════════
   Al reprocesar consultas atrasadas, un huésped recibió el mismo texto dos veces con 3 s de diferencia (dos POST a
   Hospitable). La puerta de salida (hosp_) toma una marca por conversación + texto ANTES de mandar: si ya estaba, no
   manda y devuelve 200 con duplicado (ya le llegó). Si el envío falla (4xx/5xx o sin respuesta), la marca se suelta: el
   reintento de la cola relee el hilo antes de volver a mandar. */
var SALIDA_REPETIDA_MIN_ = 15;
function salidaRepetidaClave_(destino, texto) {
  var d = String(destino || '').replace(/^\/reservations\/inq:/, '/inquiries/').replace(/\/messages.*$/, '');
  var t = String(texto || '').toLowerCase().replace(/\s+/g, ' ').trim();
  return 'srep_' + salidaHuespedClave_(d + '|' + t).slice(8);
}
/* Devuelve la clave tomada (para soltarla si falla), 'repetido' si ya salió, o '' si no hay caché (sale igual). */
function salidaRepetidaTomar_(destino, texto) {
  var k = salidaRepetidaClave_(destino, texto), cache = null;
  try { cache = CacheService.getScriptCache(); } catch (e) { return ''; }
  try { if (cache.get(k)) { console.error('salida repetida bloqueada · ' + destino); return 'repetido'; } cache.put(k, String(Date.now()), SALIDA_REPETIDA_MIN_ * 60); } catch (e) { return ''; }
  return k;
}
function salidaRepetidaSoltar_(k) { try { if (k && k !== 'repetido') CacheService.getScriptCache().remove(k); } catch (e) {} }

/* ═══ ¿Pasó otras veces? Lo que ya salió, visto con la puerta de hoy ═══
   Lee del Log lo que Alma le mandó a huéspedes y cuenta lo que hoy no saldría. Solo números y el número de fila de la hoja: ni
   textos, ni nombres, ni reservas. Puede contar de más: cada fila se mira en la hoja. Robot: { action: 'salidas_revisar', dias: 30 }. */
var SALIDAS_REVISAR_FILAS_ = 6000;
function salidasRevisar_(dias) {
  dias = Math.min(Math.max(Number(dias) || 30, 1), 90);
  var sh = hoja_(CFG.TAB_LOG), n = sh.getLastRow() - 1, desdeDia = Utilities.formatDate(new Date(Date.now() - (dias - 1) * 86400000), CFG.TZ, 'yyyy-MM-dd');
  var out = { ok: true, desde: desdeDia, revisadas: 0, recortadas: 0, detendria: 0, otro_idioma: 0, por_motivo: {}, por_dia: {}, filas: [], incompleto: false };
  if (n < 1) return out;
  var cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (x) { return String(x).trim().toLowerCase(); });
  var k = Math.min(n, SALIDAS_REVISAR_FILAS_), ini = n - k + 2, col = function (c) { var i = cab.indexOf(c); return i < 0 ? null : sh.getRange(ini, i + 1, k, 1).getValues(); };
  var F = col('fecha'), A = col('accion'), R = col('respuesta'), P = col('pregunta');
  if (!F || !A || !R) return { ok: false, error: 'el Log no tiene las columnas fecha, accion y respuesta' };
  out.incompleto = k < n && respConteoDia_(F[0][0]) >= desdeDia;
  for (var i = 0; i < k; i++) {
    var dia = respConteoDia_(F[i][0]), acc = String(A[i][0] || ''), t = String(R[i][0] || '');
    if (dia < desdeDia || !t || !/^ENVIADO/i.test(acc) || /equipo|llamada atendida/i.test(acc)) continue;
    out.revisadas++;
    var s = salidaHuesped_(t), mot = s.motivo || salidaOtroIdioma_(t, P ? P[i][0] : '', '');
    if (!mot) continue;
    if (s.motivo && s.ok) { out.recortadas++; } else if (s.motivo) out.detendria++; else out.otro_idioma++;
    out.por_motivo[mot] = (out.por_motivo[mot] || 0) + 1; out.por_dia[dia] = (out.por_dia[dia] || 0) + 1;
    if (out.filas.length < 50) out.filas.push(ini + i);
  }
  return out;
}

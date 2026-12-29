/* ═══ AVISO SIN IA Y AGENTE CHICO (Juan, 23-dic-2026) ══════════════════════════════════════════════════════════════════
   Qué pasaba: cuando la IA se cae o llega a su límite, clasificar_ devuelve AMARILLO por defecto. Una queja o una urgencia
   dejaba de verse como tal, el turno se reintentaba tres veces y solo salía un correo de error: nadie se enteraba.
   Tres partes, cada una con su interruptor (Ajustes: 1 enciende, 0 apaga):

   1. CHICO_RED · la IA no contesta. ENCENDIDA de fábrica (0 la apaga). Al primer fallo de un turno avisa lo que las reglas
      (chicoProblemas_) reconocen como queja o urgencia. Las reglas no entienden todo, así que no son la red: TODO lo que Alma no
      pudo leer y sigue sin respuesta en el segundo intento, o a los CHICO_ESPERA_MS_, avisa con su texto (chicoVigia_, cada
      minuto). Solo se queda callado un mensaje que entero es un gracias, un ok, un saludo o un emoji amable (chicoInocente_).
   1b. CHICO_AVISO = 1 · con la IA sana. APAGADO de fábrica. Seguridad y acceso (CHICO_YA_) avisan ANTES de clasificar_ y antes de
      aplazar el turno porque el equipo está gestionando; los demás motivos esperan a la IA.
   Los avisos van a quien está de turno por escalar_ (push, correo y WhatsApp) y al principal en su app. Se reservan antes de
   mandar, se repiten si ningún canal confirmó que salió, e insisten mientras el huésped siga escribiendo y nadie conteste. Al huésped no se le
   manda nada desde aquí.
   2. CHICO_SOMBRA = 1 · el agente chico mirando. En cada turno anota qué tema habría contestado o si habría subido a una
      persona, el nivel que dio la IA de hoy y cuánto tardó cada tramo. No llama a la IA, no manda nada y no guarda textos,
      nombres, códigos ni la conversación (ALMA_CHICO_SOMBRA). Robot chico_sombra { dias }: el resumen, solo lectura.

   El contrato del agente chico: recibe { canal, pregunta, idioma, temas, datos } (datos dice qué existe, nunca su valor) y
   devuelve { tema, motivo }, con tema de la lista o «sube». chicoValidar_ rechaza todo lo demás. Nunca devuelve texto para
   el huésped: ese lo escribe el código con la ficha.
   Decisión 172 (docs/decisiones/172-una-queja-avisa-sin-ia.md). Prueba: .github/agente-chico.js. */

var CHICO_CASO_MS_ = 2 * 3600000;   // el mismo motivo en la misma conversación no vuelve a avisar en 2 h (como codigoaviso.js)
var CHICO_TEMAS_ = ['direccion', 'wifi', 'parqueo', 'piso', 'registro', 'despedida'];
var CHICO_YA_ = ['seguridad', 'no_entra', 'alfabeto'];   // lo que nunca espera; con la IA sana, lo único que avisa antes de ella
var CHICO_IDIOMAS_ = ['es', 'en', 'pt'];
/* Por qué sube. avisa: además de subir, es queja o urgencia y llama a una persona ya. En orden de gravedad. */
var CHICO_MOTIVOS_ = {
  seguridad: { avisa: true, dice: 'seguridad o salud' },
  no_entra: { avisa: true, dice: 'no puede entrar' },
  alfabeto: { avisa: true, dice: 'está en otro alfabeto: puede ser urgente' },
  agua: { avisa: true, dice: 'agua' }, luz: { avisa: true, dice: 'luz' }, gas: { avisa: true, dice: 'gas' },   // cada uno el suyo: «no hay agua» no puede callar «se fue la luz»
  no_funciona: { avisa: true, dice: 'algo falta, falla o se dañó' },
  limpieza: { avisa: true, dice: 'limpieza' },
  cancelar: { avisa: true, dice: 'quiere cancelar o irse' },
  reembolso: { avisa: true, dice: 'pide un reembolso' },
  queja: { avisa: true, dice: 'queja' },
  persona: {}, codigo: {}, cancelacion: {}, dinero: {}, fechas: {}, visitas: {}, mascotas: {}, salud: {},
  fotos: {}, dos_preguntas: {}, sin_reserva: {}, idioma: {}, sin_dato: {}, sin_pregunta: {}, duda: {}, contrato: {}
};

/* ── Interruptores ── */
var CHICO_FLAGS_ = null;   // leídos una vez por ejecución
function chicoOn_(cual) {
  if (!CHICO_FLAGS_) {
    CHICO_FLAGS_ = {};
    try { var p = PropertiesService.getScriptProperties(); CHICO_FLAGS_ = { red: p.getProperty('CHICO_RED') !== '0', aviso: p.getProperty('CHICO_AVISO') === '1', sombra: p.getProperty('CHICO_SOMBRA') === '1' }; } catch (e) { console.error('chicoOn_: ' + e); }
  }
  return !!CHICO_FLAGS_[cual];
}

/* ── Las reglas (puras: sin hojas, sin internet y sin IA) ── */
function chicoNorm_(t) { return String(t || '').toLowerCase().replace(/[’‘`´]/g, "'").normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[ \t]+/g, ' '); }
/* El texto en partes: la negación o la condición («si no hay agua, ¿a quién llamo?») solo cuentan en su parte. */
function chicoPartes_(t) {
  var out = [], re = /([^.?!\n;,]+)([.?!\n;,]*)/g, m, n = chicoNorm_(t);
  while ((m = re.exec(n))) {
    m[1].split(/\s(?:pero|but|mas|aunque|porem|although)\s/).forEach(function (x) { x = x.replace(/^[\s¿¡]+|\s+$/g, ''); if (x) out.push({ t: x, pregunta: /\?/.test(m[2]) }); });
  }
  return out;
}
/* Una suposición o una pregunta de reglas, no algo que está pasando. */
var CHICO_SUPONE_RX_ = /^(y |and |e |entonces |so |but )?(si |if |se (eu|nos|nao|houver|acontecer|precisar)|en caso|in case|em caso|caso |what if|que pasa si|what happens if|e se )/;
var CHICO_NIEGA_RX_ = /\b(no|not|sin|without|never|nunca|nada|nothing|nao|nenhum\w*|sem|zero|cero|isn't|wasn't|aren't|ningun\w*)\b/;

/* rx: lo que se busca. fuera: si la parte trae esto, no cuenta. afirma: una negación justo antes («no está roto», «no hay
   cucarachas») la anula. sinPregunta: en una pregunta no cuenta («¿hay mucho ruido en la zona?»). */
var CHICO_REGLAS_ = [
  /* Seguridad y salud */
  { m: 'seguridad', afirma: 1, rx: /\b(hay|sale|salio|veo|huele a|olor a|tem|cheiro de|there is|there's|we have|i smell|smells? like|smell of) (mucho |un poco de |a lot of |some |muito )?(humo|fuego|incendio|quemado|smoke|fire|burning|fumaca|fogo|queimado)\b|\b(huele|olor|cheiro|smell|smells) (\w+ ){0,2}gas\b/, fuera: /fire ?(pit|place|extinguisher|alarm|exit)|smoke (detector|alarm|free)|estufa|stove|gas station|gasolinera|detector|extintor|chimenea/ },
  { m: 'seguridad', rx: /\b(fuga de gas|gas leak|vazamento de gas|me robaron|nos robaron|robaron|(was|were|been|got) (robbed|stolen)|someone (broke|stole)|fui roubad\w|fomos roubad\w+|asaltaron|assaulted|alguien (entro|intenta entrar|trata de entrar)|someone is trying to (get|come) in|intrus[oa]|intruder|llam(en|e|a|ar) a la (policia|ambulancia)|necesit\w+ (una ambulancia|un (medico|doctor))|need (an ambulance|a doctor)|preciso de (uma ambulancia|um medico)|call (the police|an ambulance|911)|chamem? a (policia|ambulancia))\b/ },
  { m: 'seguridad', sinPregunta: 1, afirma: 1, rx: /\b(gas smell|alarma (\w+ )?(de incendios? )?(esta )?(sonando|suena|activada)|(se activo|suena|esta sonando) la alarma|alarm (is )?(\w+ )?(going off|ringing|sounding)|alarme (\w+ )?(tocando|disparou))\b/ },
  { m: 'seguridad', afirma: 1, rx: /\b((es|tengo|tenemos|hay|this is|it's|have|e|temos|tenho) (una|an|uma)? ?(emergencia|emergency))\b/, fuera: /emergencia (familiar|en (mi|la) (casa|familia|trabajo))|family emergency|emergency (at|back) (home|work)/ },
  { m: 'seguridad', rx: /\b(me cai|se cayo (mi|una persona|un nino)|(esta|estoy|estamos|is|am|i'm) (herid[oa]|sangrando|injured|bleeding|ferid[oa])|got (hurt|injured|electrocuted)|me (corte|queme|electrocute)|se desmayo|no (despierta|reacciona|respira|responde al hablarle)|inconsciente|unconscious|(not|isn't|won't|can't) (breathe?|breathing|wake up|waking up|responding to me)|convulsion\w*|seizure|fainted|desmaiou|dio (un )?toque|descarga electrica|electric shock|no (me|nos) siento segur[oa]|no nos sentimos segur[oa]s|don't feel safe|do not feel safe|nao me sinto segur[oa])\b/ },
  { m: 'seguridad', rx: /\b((not|isn't|doesn't feel|don't feel) safe|no es segur[oa]|nao e segur[oa]|(alguien|un hombre|um homem|alguem|a man|somebody|someone) (\w+ ){0,3}(tratando de|intentando|tentando|trying to) (\w+ )?(entrar|abrir|enter|open|break|come|get))\b/, sinPregunta: 1 },
  /* No puede entrar */
  { m: 'no_entra', rx: /\b(llave|chapa|cerradura|puerta|key|lock|door|keypad|smart lock|chave|fechadura|porta) (\w+ ){0,2}(se (trabo|atoro|atasco|rompio|quebro|cerro)|jammed|stuck|broke|broken|is dead|has no battery|no tiene bateria|sin bateria|emperrou|quebrou|travou)\b|\bse (me |nos )?(trabo|atoro|atasco|rompio|quebro) (la|el) (llave|chapa|cerradura|puerta)\b/, fuera: /ducha|shower|refri|fridge|horno|oven|closet|armario/ },
  { m: 'no_entra', rx: /\bno (lo |la )?(puedo|podemos|pude|pudimos|logro|logramos|logre|consigo|conseguimos|(me|nos) deja[n]?) (entrar|ingresar|abrir|pasar|subir|acceder)\b|\bsin poder (entrar|subir|ingresar|abrir)\b/, fuera: /\b(dpi|pasaporte|documento|cedula|identificacion|licencia)\b|enlace|link|formulario|form\b|registro|hola\.|pagina|web|mapa|archivo|pdf|foto|mensaje|antes de|mas temprano|ventana|piscina|gimnasio|lata|botella/ },
  { m: 'no_entra', rx: /\b(codigo|clave|contrasena|pin|llave|tarjeta|puerta|cerradura|chapa|teclado|porton) (de la (puerta|entrada) |del (edificio|apartamento|elevador|ascensor) )?(ya )?no (me |nos )?(sirve|funciona|abre|jala|agarra|responde|entra|pasa)\b/, fuera: /wi-?fi|internet|\b(pago|pagar|pagina|banco|credito)\b/ },
  { m: 'no_entra', rx: /\bno (me |nos )?(sirve|funciona|abre|agarra|jala) (el |la )?(codigo|clave|pin|llave|tarjeta|puerta|cerradura|chapa|teclado|porton)\b/, fuera: /wi-?fi|internet/ },
  { m: 'no_entra', rx: /\b(encerrad[oa]s?|atrapad[oa]s?|nos quedamos (afuera|fuera)|me quede (afuera|fuera)|locked (out|in)|stuck (outside|inside|in the (elevator|lift|lobby))|trancad[oa]s? (do lado de )?(fora|dentro)|pres[oa]s? (no elevador|do lado de fora|la fora))\b/ },
  { m: 'no_entra', rx: /\b((edificio|recepcion|porteria|guardia|seguridad) no (\w+ )?(tiene|tienen|encuentra|encuentran|aparece) (mi|nuestra|la) (reserva|registro)|no (aparezco|aparecemos|estoy|estamos) en la lista|(not|isn't) on the list|(reception|front desk|guard|security) (doesn't|does not|can't) (have|find) (my|our|the) (reservation|booking|name))\b/ },
  { m: 'no_entra', rx: /\b(can't|cant|cannot|can not|couldn't|could not|unable to|not able to) (get in(?! touch)(?!to)|get inside|get into|enter|access|open|unlock)\b/, fuera: /\b(link|form|page|website|email|map|file|pdf|message|window|bottle|before|earlier|early|pool|gym|app)\b/ },
  { m: 'no_entra', rx: /\b(code|key|keys|card|door|lock|keypad|gate|pin) (is |are |does |do |did |will |has )?(not|isn't|aren't|doesn't|dont|doesnt|don't|didn't|won't|wont|never) (\w+ )?(work|working|worked|open|opening|unlock|unlocking)\b/, fuera: /wi-?fi|internet/ },
  { m: 'no_entra', rx: /\b(won't|wont|will not|doesn't|didn't|not) (let|letting) (me|us) (in|through|enter|up)\b/, fuera: /\b(link|form|page|website|site|app|portal|account)\b/ },
  { m: 'no_entra', rx: /\bnao (consigo|conseguimos|posso|podemos|(me|nos) deixam?) (entrar|abrir|acessar|subir)\b/, fuera: /link|formulario|pagina|site|mapa|arquivo|janela|antes|mais cedo/ },
  { m: 'no_entra', rx: /\b(codigo|senha|chave|porta|fechadura|cartao) nao (esta )?(funciona|funcionando|abre|abrindo)\b/, fuera: /wi-?fi|internet/ },
  /* Algo falta, falla o se dañó */
  { m: 'no_funciona', rx: /\b(no hay|no tenemos|no tengo|(estamos|estoy|seguimos|sigo|quedamos|quede|llevamos|llevo) (\w+ ){0,3}sin|se fue|se corto|no sale|no llega|no va|nao tem|nao ha|nao temos|estamos sem|estou sem|ficamos sem|acabou) (nada de )?(el |la |a |o )?(agua|luz|electricidad|energia|corriente|gas|internet|wi-?fi|senal|ducha)\b/, fuera: /luz natural|agua (embotellada|con gas|mineral)|agua sin gas|estufa de/ },
  { m: 'no_funciona', rx: /\b((there is|there's|we have|i have|have|we've had|still|got|with) no|(are|is|been|be|am|i'm|we're) without|(there )?isn't any|ran out of|lost) (more |any )?(hot |running )?(water|power|electricity|wi-?fi|internet|gas|heat|heating)\b/, fuera: /outlet|adapter|bottled/ },
  { m: 'no_funciona', rx: /^no (hot |running )?(water|power|electricity|wi-?fi|internet|heat)\b/, sinPregunta: 1, fuera: /need|necessary|worr|outlet/ },
  { m: 'no_funciona', rx: /\bno (me |nos |se )?(funciona|funcionan|sirve|sirven|enciende|encienden|prende|prenden|apaga|calienta|enfria|carga|jala|drena|conecta|cierra)\b/, fuera: /\b(fecha|fechas|horario|hora|precio|opcion|dia|dias|plan|idea|para (mi|nosotros)|enlace|link|cupon|de nada|mi (telefono|celular|movil|tarjeta|carro|computadora))\b/ },
  { m: 'no_funciona', rx: /\b(dejo|dejaron|paro|parou) de (funcionar|servir|calentar|enfriar)\b|\bfuera de servicio\b|\bout of (order|service)\b/ },
  { m: 'no_funciona', afirma: 1, rx: /\b(esta|estan|estaba|estaban|llego|vino|quedo|hay|tiene|se ve|is|are|was|were|it's|got|completely|estao|estava|tem) (\w+ ){0,3}(rot[oa]s?|danad[oa]s?|quebrad[oa]s?|descompuest[oa]s?|averiad[oa]s?|malograd[oa]s?|tapad[oa]s?|atascad[oa]s?|inundad[oa]s?|broken|damaged|clogged|flooded|leaking|cracked|estragad[oa]s?|entupid[oa]s?|alagad[oa]s?|vazando)\b/ },
  { m: 'no_funciona', afirma: 1, rx: /\b(quemad[oa]s?|(there's|there is|we have) (a |an )?(\w+ )?leak|se (me |nos )?(trabo|atoro)|se (me |nos )?(rompio|quebro|dano|descompuso|inundo|desprendio|tapo|atasco|esta saliendo el agua|sale el agua)|fuga de agua|gotera|goteras|goteando|gotea|inundacion|filtracion|water leak|leaks|leaking|flooding|vazamento|goteira|broke down|stopped (working|heating|cooling)|se (me )?quemo (un|el|la) (foco|bombill\w*|enchufe|aparato))\b/, fuera: /\b(telefono|celular|movil|maleta|phone|laptop|suitcase|car|huele|olor|piel|sol)\b/ },
  { m: 'no_funciona', rx: /\b(water|power|electricity|internet|wi-?fi|heat|lights?|elevator|ac|a\/c) (is |are |was |went |has been |keeps? |kept )(\w+ )?(out|down|off|dropping|cutting out|disconnecting)\b/, fuera: /check ?out/ },
  { m: 'no_funciona', rx: /\b(agua caliente|agua|luz|gas|internet|wi-?fi) no (\w+ )?(sale|llega|hay|funciona|conecta)\b/ },
  { m: 'no_funciona', rx: /\b(not|isn't|aren't|doesn't|doesnt|don't|won't|wont|didn't) (\w+ )?(work|working|works|turn on|turning on|start|starting|heat|heating|cool|cooling|flush|flushing|drain|draining|connect|connecting|charge)\b/, fuera: /\b(date|dates|time|times|price|option|schedule|plan|for (us|me)|that day|link|coupon|today|tomorrow|out|on (mon|tues|wednes|thurs|fri|satur|sun)days?|my (phone|cell|car|laptop|card))\b/ },
  { m: 'no_funciona', rx: /\bnao (esta |estao )?(funciona|funcionam|funcionando|liga|ligando|esquenta|esquentando|gela|gelando|conecta|conectando)\b/, fuera: /\b(data|datas|horario|preco|para (mim|nos)|link)\b/ },
  { m: 'no_funciona', rx: /\b((falta|faltan|faltaban|no dejaron|no hay|no tenemos|no encontramos|missing|there (is|are) no|we have no|didn't leave (any|us)|faltam|nao tem) (\w+ )?(toallas?|sabanas?|cobijas?|almohadas?|papel( de bano| higienico)?|jabon|towels?|sheets|blankets?|pillows?|toilet paper|soap|toalhas?|lencois))\b|^no (towels|sheets|blankets|pillows|toilet paper)\b/, sinPregunta: 1 },
  { m: 'no_funciona', rx: /\b((agua|regadera|ducha) (\w+ ){0,5}(fria|helada)|(only|just) (have |has |get )?cold water|sin presion|no tiene presion|no (water )?pressure|(ruido|noise|sonido) (\w+ )?(espantoso|horrible|fuerte|weird|awful)|se (metio|mete) (el )?agua|entra agua|(puerta|ventana|door|window) (\w+ )?(no cierra|doesn't (lock|close)|won't (lock|close)))\b/, sinPregunta: 1 },
  { m: 'no_funciona', rx: /\b(nadie (\w+ )?(arregla|repara|soluciona)|(come|coming|someone) (\w+ )?to (fix|repair)|(can|could|please) (\w+ )?(fix|repair) (it|this|the)|no podemos usar (la|el|los) \w+|marca error|(making|hace) (a |un )?(weird|strange|loud|ruido) \w+|(wrong|equivocado) (apartment|room|unit)|(apartamento|cuarto|habitacion) equivocad[oa])\b/ },
  /* Limpieza */
  { m: 'limpieza', sinPregunta: 1, afirma: 1, rx: /\b((hay|dejaron|left|there is|there's|tem) (\w+ ){0,2}(basura|trash|garbage|lixo)|comida (vieja|podrida|descompuesta)|(old|rotten) food|guests? left (\w+ )?(trash|garbage|a mess|food)|huespedes anteriores dejaron)\b/, fuera: /\b(donde|where|onde)\b/ },
  { m: 'limpieza', afirma: 1, rx: /\b(suci[oa]s?|cochin[oa]s?|cochinada|asqueros[oa]s?|mugr[eo]\w*|mugrient[oa]s?|dirty|filthy|disgusting|unclean|suj[oa]s?|nojent[oa]s?|imund[oa]s?)\b/, fuera: /\b(ropa|platos|trastes|vajilla|toallas|dishes|laundry|clothes|roupas?|loucas?|pratos)\b.*\b(suci|dirty|suj)|\b(suci[oa]s?|dirty|suj[oa]s?) (ropa|clothes|laundry|dishes|towels|platos|toallas|pratos|roupa)|dejamos|we left|deixamos/ },
  { m: 'limpieza', rx: /\bno (lo |la |nos |me |han |habian |ha |hicieron |venido |vinieron |vino |pasado |pasaron |a )*(limpi\w+|aseo|(esta|estaba|estan|fue|quedo|vino|vinieron a|parece) (\w+ )?limpi\w+|(la )?limpieza)\b|\bsin limpiar\b|\bfalta(ba)? (\w+ )?(limpieza|limpiar)\b/, fuera: /no (hace falta|es necesario|necesit\w+|quer\w+|quier\w+|limpiamos|limpie\b)|hace falta/ },
  { m: 'limpieza', rx: /\b(not|wasn't|isn't|never|hasn't been|weren't|(they|nobody|staff) didn't) (\w+ ){0,2}(clean|cleaned|cleaning)\b|\bnao (\w+ ){0,2}(limp[oa]s?|limparam)\b/, fuera: /need|necessary|have to|precis/ },
  { m: 'limpieza', afirma: 1, rx: /\b((tiene|tienen|hay|con|has|have|are|with|tem) (\w+ ){0,2}(manchas?|sangre|vomito|pelos|cabellos|stains?|blood|hairs? in|sangue|cabelos)|mucho polvo|polvo en (todo|toda|todas|todos|la|el|los|las)|(covered in|full of|lots of) dust|pegajos[oa]s?|sticky|cucarachas?|chinches?|raton(es)?|ratas?|bichos|plaga|cockroach(es)?|roach(es)?|bed ?bugs?|rats?|mice|a mouse|infestation|ants|bugs (in|on)|un asco|percevejos?|formigas|hormigas|baratas (no|na|pel\w+)|uma barata|moho|mold|mouldy|moldy|mofo)\b/, fuera: /(^| )(sao|mais|muy|mas) baratas/ },
  { m: 'limpieza', rx: /\b(huele (muy |horrible|fatal|feo|mal)|mal olor|olor (feo|horrible|a (humedad|cigarro|tabaco|cano|orina))|huele a (humedad|cigarro|tabaco|cano|orina)|smells? (really |so |very )?(bad|terrible|awful|horrible|disgusting|like (smoke|mold|sewage|urine|cigarettes))|cheiro (ruim|horrivel|forte|de (mofo|cigarro|esgoto))|(pelos|cabellos|cabelos|hairs?) (en|in|on|na|no) (la |the )?(cama|sabanas?|ducha|bed|sheets|shower|cama)|(sabanas|toallas|sheets|towels) (\w+ )?(manchad\w+|usad\w+|stained|used))\b/ },
  { m: 'limpieza', rx: /\b(no (esta|estaba|estan) en (buenas )?condiciones)\b/ },
  /* Quiere cancelar o irse */
  { m: 'cancelar', rx: /\b(quiero|queremos|quisiera|quisieramos|necesito|necesitamos|voy a|vamos a|deseo|deseamos|tengo que|tenemos que|prefiero|preferimos|pensando en|pensamos|ganas de|mejor|want to|need to|like to|going to|have to|thinking (of|about)|considering|decided to|quero|preciso|precisamos|vou|gostaria de|gostariamos de) cancel\w*/, fuera: /\b(vuelo|tour|cita|taxi|uber|cena|excursion|flight|dinner|restaurant|car|trip to|voo|passeio)\b|\b(no|don't|do not|nao) (quiero|queremos|quisiera|voy a|vamos a|want|quero)/ },
  { m: 'cancelar', sinPregunta: 1, rx: /\b(cancel(en|e|a|ame|enme|em)? (mi|la|nuestra|my|our|the|this|minha|nossa|a) (reserva|reservacion|estadia|reservation|booking|stay))\b/, fuera: /\b(can i|could i|how (do|can)|puedo|podria|se puede|posso|don't|do not|no quiero|nao quero)\b/ },
  { m: 'cancelar', rx: /\b((quiero|queremos|prefiero|preferimos|voy a|vamos a) (irme|irnos|ir a otro|ir a un hotel|buscar (otro|un hotel))|(want|going|have) to (leave (right )?(now|today|this)|find (another|a hotel)|move to another)|(quero|queremos|vou|vamos) (ir embora|procurar outro))\b/ },
  { m: 'cancelar', rx: /\b(no (quiero|queremos|vamos a|voy a|podemos|puedo) (quedarnos|quedarme|seguir) (aqui|en este|en el)|(don't|do not|can't|cannot|won't) (want to )?stay (here|in this|another)|nao (quero|queremos|vamos) ficar (aqui|neste))\b/ },
  /* Reembolso */
  { m: 'reembolso', rx: /\b(quiero|queremos|quisiera|exijo|exigimos|necesito|necesitamos|solicito|solicitamos|pido|pedimos|pedir|espero|dame|denme|want|need|demand|like|request|requesting|expect|asking for|get|quero|preciso|exigimos) (\w+ ){0,4}(reembols\w+|devoluci\w+|devolu?cao|(me )?devuelv\w+|(mi|nuestro|el|meu|nosso|my|our) (dinero|plata|dinheiro|money)( back| de volta)?|refund|money back|compensation|compensacion)\b|\bdevuelv(an|e|en)(me|nos)? (el|mi|nuestro) dinero\b|\bdevuelvan(me|nos) /, fuera: /deposit|deposito|llaves|maleta/ },
  /* Queja */
  { m: 'queja', afirma: 1, rx: /\b(una queja|un reclamo|me quejo|quejarme|reclamar|poner (una )?denuncia|make a complaint|file a complaint|complaint|complain|uma reclamacao|inaceptable|unacceptable|inaceitavel|es una estafa|me estafaron|nos enganaron|(it's|is|this is) a scam|e um golpe|falta de respeto|desrespeito|this is (ridiculous|a joke)|es una burla|(una|que) verguenza|(shameful|a shame)|esto es ridiculo)\b/ },
  { m: 'queja', afirma: 1, rx: /\b(estoy|estamos|sigo|seguimos|muy|i'm|i am|we are|we're|very|really|so|estou|muito) (\w+ )?(molest[oa]s?|enojad[oa]s?|decepcionad[oa]s?|indignad[oa]s?|insatisfech[oa]s?|frustrad[oa]s?|disappointed|disappointing|upset|angry|unhappy|frustrated|chatead[oa]s?|irritad[oa]s?)\b/, fuera: /unlock|si (es|no es) molest/ },
  { m: 'queja', rx: /\b(no (estoy|estamos|quede|quedamos) (\w+ )?(content|satisfech|conform|feliz|felices)\w*|(not|isn't|aren't) (\w+ )?(happy|satisfied|pleased|acceptable)|nao (estou|estamos) (\w+ )?(feliz|felizes|satisfeit\w+|contente\w*))\b/ },
  { m: 'queja', rx: /\b((llevo|llevamos|llevo mas de) (\w+ ){0,3}(hora|horas|rato|minutos) esperando|esperando (hace|desde hace) (\w+ ){0,3}(hora|horas|rato)|(been|still) waiting (\w+ ){0,3}(hours?|minutes|long|ages)|esperando ha (\w+ ){0,2}(hora|horas))\b/ },
  { m: 'queja', rx: /\b((es|muy|is|very|e) urgente?|urgente por favor|urgently|urgentemente|urgent (help|please)|(ayuda|help|ajuda) (\w+ ){0,3}(urgente?|asap))\b|^(por favor )?urgente?$/, sinPregunta: 1, afirma: 1 },
  { m: 'queja', rx: /\b(pesim[oa]|horrible|terrible|malisim[oa]|awful|worst|horrivel|terrivel) (\w+ )?(servicio|atencion|experiencia|apartamento|lugar|estadia|service|experience|apartment|place|stay|atendimento|experiencia|estadia)\b|\b(servicio|atencion|experiencia|apartamento|estadia|service|experience|apartment|stay|atendimento) (\w+ ){0,3}(pesim[oa]|horrible|terrible|malisim[oa]|awful|horrivel|terrivel)\b/ },
  { m: 'queja', rx: /\b(no (es|esta|se parece) (\w+ )?(como|a|lo que) (\w+ ){0,3}(fotos?|anuncio|decia|descri\w+|prometi\w+|reserv\w+)|not (as|what|like) (\w+ ){0,3}(described|advertised|photos|pictures|listing|promised|booked|expected)|nao (e|esta) como (\w+ ){0,2}(fotos|anuncio|descri\w+))\b/ },
  { m: 'queja', rx: /\b(nadie (me |nos )?(contesta|responde|atiende|ayuda|abre|ayudo|viene|vino|ha venido|ha respondido|llego)|no (me|nos) (contestan|responden|han respondido|han contestado|atienden)|(nobody|no one|no-one) (is |has |has been )?(answer\w*|respond\w*|repl\w+|help\w*|came|come|coming|here|showed)|ninguem (me |nos )?(responde|respondeu|atende|ajuda|veio))\b/ },
  { m: 'queja', rx: /\b(no (pude|pudimos|puedo|podemos|hemos podido|he podido) (dormir|descansar)|(can't|cannot|couldn't|could not|unable to) (sleep|rest)|nao (consigo|conseguimos|consegui|deu para) dormir|no (nos |me )?(dejan|deja|dejaron) dormir|(cobraron|charged) (\w+ ){0,2}(dos veces|doble|twice|double))\b/ },
  { m: 'queja', sinPregunta: 1, afirma: 1, rx: /\b((mucho|demasiado|muchisimo|too much|so much|a lot of|muito) (ruido|noise|barulho)|(too|so|very|extremely) (loud|noisy)|(muy|muito) (ruidos|barulhent)[oa]s?|construction (since|at|all|noise))\b/ },
  { m: 'queja', rx: /\b((mala|pesima|bad|negative|1 star|one star|ma) (resena|calificacion|review|avaliacao))\b/ }
];
function chicoReglaVe_(r, parte) {
  var m = r.rx.exec(parte.t); if (!m) return false;
  if (r.sinPregunta && parte.pregunta) return false;
  if (r.fuera && r.fuera.test(parte.t)) return false;
  /* La negación de las tres palabras de antes o de adentro («no está roto», «nothing is broken»). */
  if (r.afirma && CHICO_NIEGA_RX_.test(parte.t.slice(0, m.index).split(' ').slice(-4).join(' ') + ' ' + m[0])) return false;
  return true;
}
var CHICO_SERVICIOS_ = { agua: /\b(agua|water)\b/, luz: /\b(luz|electricidad|energia|corriente|power|electricity|eletricidade)\b/, gas: /\bgas\b/ };
/* Los motivos de queja o urgencia que trae el texto, del más grave al menos. [] si no hay. */
function chicoProblemas_(texto) {
  var partes = chicoPartes_(texto).filter(function (p) { return !CHICO_SUPONE_RX_.test(p.t); }), vistos = {};
  CHICO_REGLAS_.forEach(function (r) { partes.forEach(function (p) {
    if (r.m !== 'no_funciona') { if (!vistos[r.m] && chicoReglaVe_(r, p)) vistos[r.m] = 1; return; }
    if (!chicoReglaVe_(r, p)) return;
    var s = Object.keys(CHICO_SERVICIOS_).filter(function (k) { return CHICO_SERVICIOS_[k].test(p.t); }); (s.length ? s : ['no_funciona']).forEach(function (k) { vistos[k] = 1; });
  }); });
  return Object.keys(CHICO_MOTIVOS_).filter(function (k) { return vistos[k]; });
}

/* La lista ANCHA: solo con la IA caída (chicoMotivos_ con ancha), cuando nadie más lee el mensaje. Suma otras formas, errores de
   escritura y lo básico en portugués, francés, alemán e italiano. Marca de más a propósito: un aviso de más cuesta una mirada; una
   urgencia en el resumen, 10 minutos. Con la IA sana no se usa, así que no agrega ni un aviso. Los mismos campos que
   CHICO_REGLAS_, más ubica: en una pregunta de ubicación («¿dónde paran las ambulancias?») no cuenta. */
var CHICO_WEB_RX_ = /enlace|\blinks?\b|formulario|\bform\b|registro|pagina|\bpages?\b|\bweb|website|\bsites?\b|\bapp\b|mapa|archivo|arquivo|\bpdf|foto|mensaje|email|\b(dpi|pasaporte|passport|documento|cedula|identificacion|licencia|cuenta|account)\b|wi-?fi|internet|\b(pago|pagar|banco|credito|cupon|coupon|descuento|discount|promo|sofa|cama|closet|armario|gaveta|cajon|refri\w*|fridge|horno|oven|ducha|shower|persiana|cortina|caja fuerte|safe box|netflix)\b/;
var CHICO_ANCHA_ = [
  /* Salud */
  { m: 'seguridad', rx: /\b((not|isn'?t|can'?t|cannot|cant|stopped|doesn'?t|trouble|hard to|difficulty) (\w+ )?breath?\w*|(no|nao|non|n) (\w+ )?respir\w*|atmet (\w+ )?nicht|respire (pas|plus|mal)|respira mal|(dejo|deixou|paro) de respirar|(falta|sin|sem) (el )?(aire|ar)|se (me |nos )?(esta |estan )?(ahog\w+|asfixi\w+)|ahogando|ahogandose|chok(e|es|ed|ing)|drown\w*|afog\w+|soffoc\w+|etouffe\w*|erstick\w*|ertrink\w*)\b/ },
  { m: 'seguridad', rx: /\b(se (me |le |nos )?(trago|tragaron)|swallow(ed|s)?|engoliu|avale|ingoiat[oa]|ha ingerito|verschluckt|ingirio|ingested|se (comio|tomo|bebio) (\w+ ){0,3}(pila|bateria|cloro|veneno|detergente|pastillas))\b/, fuera: /cajero|atm\b|tarjeta/ },
  { m: 'seguridad', rx: /\b(chest (\w+ )?(pain|hurts?)|duele (\w+ )?(el |la )?(pecho|corazon|cabeza muchisimo)|(cierra|cerrando|hinch\w+) (\w+ )?(la )?(garganta|lengua|cara)|throat (is )?(closing|swelling)|(mucha|muchisima|much) fiebre|muy mal (mi|de salud)|dolor (\w+ ){0,3}pecho|dor no peito|infart\w*|heart attack|derrame cerebral|stroke|ataque (al|de|do|epilep\w*)|asthma|(allergic|alergica|allergique|allergica) (reaction|reaccion)|(reaccion|reacao|reaction|reazione) (alergica|allergi\w+)|anafil\w+|anaphyl\w+|epipen|convuls\w*|seizures?|overdose|sobredosis|intoxic\w+|envenen\w+|poison(ed|ing)|fiebre (\w+ )?alta|high fever|(se|me) (esta )?desmay\w*|faint(ed|ing)|passed out|unconscious|inconscien\w+|incosciente|inconscient|bewusstlos|desmai\w+|evanoui\w*|svenut\w|de parto|in labor|going into labor|rompio (la )?fuente|water broke)\b/ },
  { m: 'seguridad', rx: /\b(hij[oa]s?|beb[ea]s?|nin[oa]s?|nen[ea]|espos[oa]|marido|mujer|novi[oa]|mama|papa|madre|padre|abuel[oa]|amig[oa]|sobrin[oa]|herman[oa]|son|daughter|baby|wife|husband|mother|father|mom|dad|kid|child|friend|filh[oa]|kind|fils|fille|figli[oa]) (\w+ ){0,4}(no (se mueve|responde|reacciona|despierta|contesta)|not (moving|responding|responsive|waking)|(won't|doesn't|can't) (move|wake|respond)|morad[oa]|azul|blue|purple|((esta|is) )?(muy )?mal|very sick|grave|se (murio|muere)|dying|muriendo)\b/ },
  { m: 'seguridad', afirma: 1, rx: /\b(sangr(e|a|ando|ado)|blood|bleed\w*|sangue|blut\w*|saigne\w*|herid[oa]s?|injur\w+|got hurt|is hurt|ferid[oa]s?|verletzt|blesse\w*|ferit[oa]|fractur\w+|(se|me) (rompio|rompi|quebro|quebre|broke) (el |la |un |una )?(dedo|tobillo|brazo|pierna|pie|mano|cabeza)|broke (my|his|her) (arm|leg|foot|hand|ankle|wrist)|(golpeo|pego|hit) (en )?(la|his|her|my) (cabeza|head)|quemadura|electrocut\w+)\b/, fuera: /blood type|tipo de sangre/ },
  { m: 'seguridad', rx: /\b(se (me |nos )?(esta )?(cayo|caio|cayendo|cae|derrumb\w+)|me cai|nos caimos|fell (down|off|from|in|on|and)|(is|has) fallen|slipped|caiu|gestuerzt|gestürzt|est tombee?|e cadut[oa]|temblor|terremoto|sismo|earthquake|derrumbe|collaps\w+)\b/, fuera: /in love|(cayo|cae|cayendo) (el |la |un |una |mi )?(wi-?fi|internet|senal|sistema|llamada|pagina|luz|vaso|plato|copa|cuadro|cortina|toalla|jabon|reserva|celular|telefono|agua|cafe|vino)|(glass|plate|cup|picture|curtain|phone|towel) fell/ },
  { m: 'seguridad', rx: /\b((necesit\w*|ocupo|urge|preciso|precisamos|busco|quiero|llev\w+|need\w*|want|see|call\w*|send|get|llam\w+|pid\w+|mand\w+|chame?m?|brauche\w*|besoin d'?u?n?|bisogno di) (\w+ ){0,4}(doctor\w*|medic[oa]?s?|ambulanc\w*|ambulanza|hospital|paramedic\w*|arzt|krankenwagen|medecin|police|policia|polizia|polizei|bomberos|firefighters|bombeiros)|krankenwagen|notarzt|911|(me siento|se siente|estoy|feel|feeling|sinto) (\w+ )?(muy |very |really |molto )?(mal|sick|enferm[oa]|terrible))\b/, ubica: 1 },
  { m: 'seguridad', rx: /\b(ambulanc\w*|ambulanza|hospital|emergency room|urgencias|sala de emergencias?|krankenhaus|hopital|ospedale)\b/, ubica: 1 },
  /* Gas y fuego */
  { m: 'seguridad', afirma: 1, rx: /\b([hgw]?u?ele|huelo|oliendo|olemos|olor|olores|oler|siente|sentimos|smell\w*|riecht|sent|odore|odeur|odor|cheir\w+) (\S+ ){0,5}(gas|gaz|gass|quemad\w+|chamuscad\w+|jumo|humo|burn\w*|smoke|fumo|fumee|brule|rauch|verbrannt|bruciato|queimad\w+)\b/, fuera: /cigar|tabaco|bill\b|estufa de/ },
  { m: 'seguridad', afirma: 1, rx: /\b((gas|gaz) (\w+ ){0,2}(smell|leak\w*|fuga|escap\w+|abiert[oa])|(fuga|escap\w+|leak\w*|tirando|vazamento|fuite|perdita|sale) (\w+ ){0,2}(gas|gaz)|gasleck|carbon monoxide|monoxido|co (alarm|detector) (\w+ )?(going|beep\w*|is|son\w+))\b/ },
  { m: 'seguridad', afirma: 1, rx: /\b(fuego|incendi\w*|fire|en llamas|in flames|se (esta |estan )?quem(a|ando)|(is|are|started|kitchen|outlet|smells?|something) (\w+ )?burning|humo|jumo|smoke|smoking|chisp\w+|sparks?|sparking|explo(to|ta|sion|ded|diu)|fumaca|fogo|feuer|brennt|rauch|feu|fumee|incendie|fuoco|brucia|(del|c'e|molto) fumo|cortocircuito|corto circuito|short circuit|faiscas?)\b/, fuera: /(fuego|fire) (de|en|on) (la|the) (estufa|stove|cocina)$|fire ?(pit|place|extinguisher|exit|escape|works|wood|tv|stick|station|side)|fuegos artificiales|fuego (lento|bajo)|smok(e|ing) (detector|alarm|free|area|weed|allowed|cigar\w*|outside|on the)|(can|may|could|allowed|ok|okay|want|like|don't|do not|i|we|to|no|non) (to )?smok(e|ing)|smoked|(detector|sensor)(es)? de humo|extintor|chimenea|fogata|barbecue|bbq|asado|parrilla|para (hacer|prender)|fire(place|works|wood)/ },
  { m: 'seguridad', rx: /\b(alarm\w*|sirena|siren|detector\w*|allarme|rauchmelder) (\w+ ){0,5}(son(ar|ando|o)|suen\w+|pit(a|ando)|no para|beep\w*|going off|ringing|won't stop|sounding|toc(a|ando)|sonne|klingelt|suona)\b/, fuera: /reloj|clock|telefono|celular|phone|despert/ },
  { m: 'seguridad', afirma: 1, rx: /\b(inund\w+|flood\w*|alag(ou|ando|ado)|allagat\w|inonde\w*|uberschwemm\w*|(agua|water) (por todos? (lados|partes)|everywhere|cayendo del techo|(\w+ )?(pouring|coming|dripping|cayendo|saliendo|cae|sale) (\w+ )?(from|through|del|por el|de) (the )?(\w+ )?(ceiling|techo|light|lampara)))\b/ },
  /* Alguien que asusta */
  { m: 'seguridad', rx: /\b((golpe\w+|patea\w+|toc(a|an|ando)|forz\w+|bang\w*|knock\w*|pound\w*|kick\w*|batendo) (\w+ ){0,3}(puerta|door|porta|ventana|window)|(alguien|un hombre|hombres|desconocid[oa]s?|extran[oa]s?|ladron(es)?|someone|somebody|a man|men|strangers?|thief|thieves|burglar\w*|alguem|um homem|jemand|quelqu'?un|qualcuno) (\w+ ){0,5}(puerta|door|porta|pasillo|hallway|corredor|ventana|window|adentro|inside|siguiendo|following|entro|entrando|entrar|metio|meterse|broke|breaking|gritando|screaming|fighting|peleando))\b/, fuera: /alguien (que |nos |me )?(puede|podria|pueda|me)|(can|could) (someone|somebody)|(someone|somebody) (can|could|to (open|let|help|meet))/ },
  { m: 'seguridad', rx: /\b((tengo|tenemos|tiene|con|muito|estou com) (\w+ )?(miedo|medo)|(i'm|i am|we are|we're|is|so|very) (\w+ )?(scared|frightened|terrified)|asustad[oa]s?|me amenaz\w+|nos amenaz\w+|threaten\w*|pistola|(un|con|una) arma|(persona|hombre|gente|tipo|sujeto|alguien)s? (\w+ )?armad[oa]s?|gun|gunshots?|(con|with) (un |a )?(cuchillo|knife) (en la mano|in)|disparos?|balazos|tiros|shots fired|rob(o|aron|ado|ada|ando)|asalt\w+|robb(ed|ery|ing)|ladron(es)?|burglars?|thief|thieves|forzo|forzaron|(me|nos) (sigue|siguen|siguio|estan siguiendo)|following (me|us)|stole|stolen|burglary|roub\w+|assalt\w+|rubat\w|vole\b|gestohlen|(me|nos) (acosa\w*|ataco|atacaron|agred\w+|pego|pegaron)|harass\w*|attack(ed|ing)|violad\w|(not|don'?t|no|nao|nicht) (\w+ ){0,3}(safe|segur[oa]s?|sicher))\b/, fuera: /no (estoy|estamos|es|esta) (muy |tan |del todo )?segur[oa]s? (de|si|que|cual|a que)|not (\w+ )?safe to (say|assume|walk)/ },
  { m: 'seguridad', rx: /\b(emergenc\w+|emergenza|notfall|urgence)\b/, fuera: /emergencia (familiar|en (mi|la) (casa|familia|trabajo))|family emergency|emergency (at|back) (home|work)|(salida|exit|escalera|contact\w*|numeros?|number|luz|luces|light) .*emerg|emerg\w+ (exit|contact|number|light)/, sinPregunta: 1 },
  /* Pide auxilio, sin decir para qué */
  { m: 'seguridad', rx: /^((bitte|por favor|porfavor|porfa|please|pls|plz|hola|ola|hi|hello|hey|necesito|necesitamos|ocupo|we need|i need|need|preciso de|precisamos de|ich brauche|ho bisogno di|j'ai besoin d'|me|nos|pueden|can you|somebody|someone|alguien) ?)*((ayuda+|ayudame|ayudenme|ayudenos|ayudanos|ayudeme|he+lp+|helfen sie( uns| mir)?|auxilio+|socorro+|so+s|s o s|ajuda|ajudem?|aiuto|aiutatemi|hilfe|au secours|a l'aide|aidez[ -](moi|nous))( |$)+)+(me|us|por favor|porfavor|porfa|please|pls|urgente?|ya|now|asap|rapido|s'?il ?vous plait|bitte|per favore|\p{Extended_Pictographic}|\ufe0f| )*$/u },
  { m: 'seguridad', rx: /\b(auxilio+|socorro+|(police|policia) (please|por favor|now|ya)|au secours|help (me|us) (now|please)|ayud(enos|enme|ame) (ya|por favor|rapido))\b|[\u{1F198}\u{1F6A8}\u{1F691}\u{1F692}]/u, fuera: /primeros auxilios/ },
  /* No puede entrar */
  { m: 'no_entra', rx: /\b(n|no|nose|non|nao|sin) (\w+ )?(\w+ )?(pued\w*|pud\w*|pod\w*|poss\w*|logr\w*|consig\w*|consegu\w*|riesc\w*|riusc\w*|riusiamo|m?e deja\w*|nos deja\w*) (\w+ )?(a )?(ent\w{0,2}r\w*|entar|ingres\w+|h?abri?r|aprire|sub(ir|o)|pasar|acced\w+|acessar)\b/, fuera: 'web', antes: 1 },
  { m: 'no_entra', rx: /\b(cann?'?t|cannot|can not|couldn'?t|unable to|not able to|won'?t let (me|us)) (\w+ )?((get|got|go|come) (in+|inside|into|upstairs)|acc?es\w*|enter|op[en]\w*)\b(?! touch)|n't been able to (get in|enter|open)\b/, fuera: 'web', antes: 1 },
  { m: 'no_entra', rx: /\b(peu[xt]|pouvons|arrive\w*|reussi\w*) (\w+ )?pas (\w+ )?(a )?(entrer|ouvrir|rentrer|monter|acceder)\b|\b(komm\w*|kann|konnen) (\w+ ){0,4}(nicht|nich) (\w+ )?(rein|hinein|herein|offnen|aufmachen|ins? \w+)\b|\b(ausgesperrt|eingesperrt|enferme\w* (dehors|dedans)|chius\w (fuori|dentro))\b/, fuera: 'web' },
  { m: 'no_entra', rx: /\b(cod\w{0,2}go|codig|codice|code|clave|pin|llaves?|yave|keys?|keycard|puerta|prta|puert|door|tur|porte|porta|porton|gate|cle|schlussel|chiave|serratura|cerradura|lock|chapa|keypad|teclado|senha|chave) (\S+ ){0,3}(no|n|not|nicht|pas|non|nao|isn'?t|doesn'?t|don'?t|didn'?t|won'?t) (\w+ ){0,2}(fun[czks]\w*|fonc\w*|sir[bv]\w*|h?abr\w*|jal\w*|work\w*|op[en]\w*|gir\w*|turn\w*|respond\w*|vira|ouvr\w*|march\w*|geht|funktion\w*|apr\w*|agarra|entra|pasa|acept\w*|accept\w*|va|unlock\w*)\b|\b(code|cle|porte|serrure|tur|schlussel|schloss|badge|carte|karte) (\w+ ){0,3}(s')?(ouvre|marche|fonctionne|funktioniert|geht|offnet) (\w+ )?(pas|nicht)\b|\b(wrong|invalid|incorrect) (code|pin|key)|(codigo|clave|pin|code) (\w+ ){0,2}(incorrect\w*|equivocad[oa]|invalid\w*|mal[oa]?|wrong|falsch|errato|faux)\b/, fuera: 'web' },
  { m: 'no_entra', rx: /\b(nadie|nobody|no one|no-one|noone|ninguem|personne|nessuno|niemand) (\w+ ){0,3}(h?abre\w*|abri\w*|open\w*|ouvre|apre|offnet|(is )?(answer\w*|contest\w+) (the|el|la)? ?(door|bell|buzzer|intercom|timbre|puerta)|let\w* (me|us) in|(at|in) (the )?(reception|front desk|door)|en (la )?(recepcion|porteria|puerta))\b|\b(n|no|nao) (\w+ )?(me |nos )?h?abren?\b/, fuera: 'web', antes: 1 },
  { m: 'no_entra', rx: /\b((estoy|estamos|sigo|seguimos|esperando|quede|quedamos|dejaron|aqui|parad[oa]s?) (\w+ ){0,2}(afuera|fuera|en la calle|en la puerta|(en|bajo) la lluvia|frente a la puerta)|(llevo|llevamos) (\w+ ){0,3}(en la calle|afuera)|(calle|afuera|fuera|lluvia) con (\w+ )?(\w+ )?(nin\w+|bebe\w*|hij\w+|malet\w+)|(i'?m|am|we'?re|are|still|stuck|standing|waiting|been) (\w+ ){0,3}(outside|in the (rain|street|cold)|at the (door|gate))|(estou|estamos) (\w+ )?(do lado de fora|la fora|na (rua|porta|chuva))|(suis|sommes|est) (\w+ )?(dehors|devant la porte)|(steh\w*|sind|bin) (\w+ ){0,2}(drau(ss|ß)en|vor der tur)|(siamo|sono) (\w+ )?(fuori|davanti alla porta))\b/,
    fuera: /(fuera|afuera|outside) (de|of) (la ciudad|servicio|town|the city|casa)|de viaje|hasta (el|la|manana|las)|until|por el dia|todo el dia|cenando|comiendo|almorzando|paseando|desayunando|dinner|lunch|eating|regres\w+|volvemos|be back|parque\w+|estacionad\w+|parked|fumando|smoking|aeropuerto|airport/ },
  { m: 'no_entra', rx: /\b(elevador|elevator|ascensor\w*|lift|aufzug|ascenseur)\b.{0,40}\b(stuck|atrapad\w*|atorad\w*|trabad\w*|adentro|dentro|encerrad\w*|inside|se paro|stopped|pres[oa]s?|bloque\w*|bloccat\w*|steck\w*|coince\w*)\b|\b(stuck|trapped|atrapad\w*|atorad\w*|encerrad\w*|pres[oa]s?|steck\w*|coince\w*|bloque\w*|bloccat\w*)\b.{0,30}\b(elevador|elevator|ascensor\w*|lift|aufzug|ascenseur|room|cuarto|bano|bathroom|balcon|balcony)\b|\btrapped\b/ },
  { m: 'no_entra', rx: /\b(lock(ed)? (me|us|myself|ourselves) (out|in)|left (the|my|our) (keys?|card) (inside|in the)|(deje|dejamos|olvide|olvidamos|quedaron|quedo) (\w+ )?(las?|mis?) llaves? (\w+ )?(adentro|dentro)|(perdi|perdimos|lost) (\w+ )?(las?|mis?|the|my|our) (llaves?|keys?|tarjeta de (acceso|entrada))|olvide (el|mi) codigo|forgot (the|my) code)\b/ }
];
/* Lo que se escribe en otro alfabeto las reglas no lo leen: con la IA caída cuenta como urgente. */
var CHICO_ALFABETO_RX_ = /(?!\p{Script=Latin})\p{L}/u;
function chicoAnchaVe_(r, p) {
  if (r.sinPregunta && p.pregunta) return false;
  if (r.ubica && p.pregunta && /\b(donde|onde|where|wo|ou est|dove|cerca|near\w*|queda|lejos|far|direccion|address)\b/.test(p.t) && !/\b(necesit|need|urg|herid|hurt|sangr|bleed)/.test(p.t)) return false;
  var t = p.t.replace(/\b(no (para|paran|deja|dejan) de|(won'?t|doesn'?t|don'?t) stop)\b/g, 'sigue'), m = r.rx.exec(t); if (!m) return false;   // «no para de salir humo» no es una negación
  if (r.fuera && (r.fuera === 'web' ? CHICO_WEB_RX_ : r.fuera).test(t)) return false;
  if (r.antes && /antes de|before|earlier|early|mas temprano|mais cedo|\b(piscina|pool|gym|gimnasio|botella|bottle|ventana|window|lata|restaurante?|super|tienda|store|mall|domingos?|lunes|sundays?|mondays?)\b/.test(t)) return false;
  return !(r.afirma && CHICO_NIEGA_RX_.test(t.slice(0, m.index).split(' ').slice(-4).join(' ')));
}
/* Los motivos del texto. ancha: con la IA caída, también la lista ancha. */
function chicoMotivos_(texto, ancha) {
  var l = chicoProblemas_(texto); if (!ancha) return l;
  var v = {}; l.forEach(function (k) { v[k] = 1; });
  if (CHICO_ALFABETO_RX_.test(String(texto || ''))) v.alfabeto = 1;
  var pregunta = /\?/.test(String(texto || '')), partes = chicoPartes_(texto).filter(function (p) { return !(pregunta && CHICO_SUPONE_RX_.test(p.t)); });   // sin pregunta, «si huele a gas» es un sí
  CHICO_ANCHA_.forEach(function (r) { if (!v[r.m] && partes.some(function (p) { return chicoAnchaVe_(r, p); })) v[r.m] = 1; });
  return Object.keys(CHICO_MOTIVOS_).filter(function (k) { return v[k]; });
}
function chicoYa_(l) { return l.filter(function (k) { return CHICO_YA_.indexOf(k) >= 0; }); }

/* Lo demás que siempre sube a una persona, sin ser queja ni urgencia: no avisa, solo el agente chico no lo contesta. */
var CHICO_SUBE_RX_ = [
  ['persona', /\b(hablar con|comunicar\w* con|pas\w+ con|talk to|speak (to|with)|falar com) (\w+ ){0,3}(persona|alguien|humano|encargad\w+|gerente|dueno|anfitrion|person|someone|human|manager|owner|host|somebody|pessoa|alguem|humano|responsavel)\b|\b(real person|persona real|agente humano)\b/],
  ['cancelacion', /\bcancel\w*/],
  ['dinero', /\b(reembols\w+|refund\w*|devoluci\w+|descuentos?|discounts?|descontos?|precios?|price\w*|prec[oa]s?|cost|costs|cuesta|cuestan|cobr\w+|charge[ds]?|pag(o|os|ar|ue|amento)|pay|payment|factura|invoice|deposito|deposit|tarifa|money|dinero|dinheiro|how much|cuanto (vale|sale)|quanto custa)\b/],
  ['codigo', /\b(codigos?|codes?|passcode|pin|clave de (la )?(puerta|entrada)|llaves?|keys?|keypad|cerradura|lock|chaves?|senha da porta)\b/],
  ['fechas', /\b(early|late|check ?-?in|check ?-?out|checkin|checkout|mas temprano|mas tarde|antes de las|despues de las|horario|a que hora|what time|que horas|extender|extend|una noche mas|another night|extra night|cambiar (la|las|mi) (fecha|fechas|reserva)|change (the|my|our) (date|dates|reservation|booking)|maletas|equipaje|luggage|bags|malas|bagagem|mais cedo|mais tarde)\b/],
  ['visitas', /\b(visitas?|visitors?|invitad[oa]s?|guests? over|amig[oa]s?|friends?|fiesta|party|una persona mas|extra (person|guest)|convidad[oa]s?|festa)\b/],
  ['mascotas', /\b(mascotas?|perr[oa]s?|perrit[oa]|gat[oa]s?|pets?|dogs?|cats?|cachorr[oa]s?|animal(es)?)\b/],
  ['salud', /\b(medic[oa]s?|doctor|hospital|farmacia|pharmacy|enferm[oa]s?|sick|alergi\w+|allerg\w+|emergenc\w+|policia|police|segur[oa] la zona|doente)\b/]
];
var CHICO_TEMA_RX_ = {
  direccion: /\b(direccion|ubicacion|address|location|endereco|localizacao|google maps|waze|mapa|map|como (llego|llegamos|chego|chegamos)|how (do|can) (i|we) get there|donde (queda|esta el (edificio|apartamento))|where is the (building|apartment|place)|onde fica)\b/,
  wifi: /\b(wi-?fi|internet)\b/,
  parqueo: /\b(parqueo|parquear|parqueadero|estacionamiento|estacionar|parking|park|garage|garaje|garagem|vaga)\b/,
  piso: /\b(que|cual|en que|cual es el|what|which|em que|qual) (piso|nivel|floor|level|andar)\b/,
  registro: /\b((enlace|link|formulario|form) (\w+ ){0,3}(registro|registration|llegada|check ?-?in|cadastro)|formulario|registration form|(donde|como|where|how|onde) (\w+ ){0,3}(registro|registrarme|registrarnos|register|cadastro))\b/,
  despedida: /\b(ya (salimos|nos vamos|me voy|nos fuimos|dejamos el (apartamento|lugar))|gracias por todo|thanks? (you )?for everything|we (just|have|'ve) (left|checked out)|(just|already) checked out|obrigad[oa] por tudo|ja saimos)\b/
};

/* La pregunta sin correos, teléfonos ni códigos (avisoSinDatos_): es lo único del huésped que recibe el agente chico. */
function chicoEntrada_(ctx) {
  ctx = ctx || {};
  var conReserva = !!ctx.reservaConfirmada && !ctx.sinReserva, info = String(ctx.propiedadInfo || ''), tiene = function (rx) { return rx.test(info); };
  return {
    canal: String(ctx.canal || 'hospitable'),
    pregunta: avisoSinDatos_(String(ctx.texto || '')).slice(0, 1000),
    idioma: String(ctx.idioma || '').slice(0, 2).toLowerCase(),
    temas: conReserva ? CHICO_TEMAS_.slice() : [],
    datos: {
      direccion: tiene(/^(Dirección exacta|Google Maps)/m), wifi: ctx.formStatus === 'completo' && tiene(/^WiFi: /m),
      parqueo: tiene(/^Parqueo: (?!sin dato)/m), piso: tiene(/^Piso: /m), registro: true, despedida: true
    }
  };
}
/* Lo que el código decide antes de preguntarle a nadie: { tema: 'sube', motivo } o null (se puede seguir). */
function chicoVeto_(ctx, en) {
  var sube = function (m) { return { tema: 'sube', motivo: m }; };
  var p = chicoProblemas_(ctx && ctx.texto); if (p.length) return sube(p[0]);
  if (!en.temas.length) return sube('sin_reserva');
  if (ctx && ctx.fotos && ctx.fotos.length) return sube('fotos');
  if (CHICO_IDIOMAS_.indexOf(en.idioma) < 0) return sube('idioma');
  var t = chicoNorm_(en.pregunta);
  for (var i = 0; i < CHICO_SUBE_RX_.length; i++) if (CHICO_SUBE_RX_[i][1].test(t)) {
    /* «El formulario de check-in» es el registro, no un cambio de horario. */
    if (CHICO_SUBE_RX_[i][0] === 'fechas' && CHICO_TEMA_RX_.registro.test(t) && !/early|late|hora|time|tempran|tarde|extend|maleta|luggage/.test(t)) continue;
    return sube(CHICO_SUBE_RX_[i][0]);
  }
  if ((t.match(/\?+/g) || []).length > 1) return sube('dos_preguntas');
  return null;
}
/* Lo que devuelve el agente chico pasa por aquí SIEMPRE: solo { tema, motivo }, con un tema permitido cuyo dato existe, o
   «sube» con un motivo de la lista. Cualquier otra cosa (un texto, un campo de más, un tema inventado) sube. */
function chicoValidar_(salida, en) {
  var mal = { tema: 'sube', motivo: 'contrato' };
  if (typeof salida === 'string') { try { salida = JSON.parse(salida); } catch (e) { return mal; } }
  if (!salida || typeof salida !== 'object' || Array.isArray(salida)) return mal;
  var ks = Object.keys(salida);
  if (ks.some(function (k) { return k !== 'tema' && k !== 'motivo'; }) || typeof salida.tema !== 'string' || (salida.motivo != null && typeof salida.motivo !== 'string')) return mal;
  if (salida.tema === 'sube') return { tema: 'sube', motivo: Object.prototype.hasOwnProperty.call(CHICO_MOTIVOS_, salida.motivo || '') ? salida.motivo : 'duda' };
  if (CHICO_TEMAS_.indexOf(salida.tema) < 0 || (en.temas || []).indexOf(salida.tema) < 0) return mal;
  if (!en.datos || en.datos[salida.tema] !== true) return { tema: 'sube', motivo: 'sin_dato' };
  return { tema: salida.tema, motivo: '' };
}
/* El agente chico hecho solo con reglas (la sombra no llama a ninguna IA). */
function chicoReglas_(en) {
  var t = chicoNorm_(en.pregunta), hay = CHICO_TEMAS_.filter(function (k) { return CHICO_TEMA_RX_[k].test(t); });
  if (hay.length > 1) return { tema: 'sube', motivo: 'dos_preguntas' };
  if (hay.length === 1) return { tema: hay[0], motivo: '' };
  return { tema: 'sube', motivo: /\?/.test(t) ? 'duda' : 'sin_pregunta' };
}
function chicoDecidir_(ctx) {
  var en = chicoEntrada_(ctx);
  return chicoVeto_(ctx, en) || chicoValidar_(chicoReglas_(en), en);
}

/* ── El aviso ── */
/* ¿Es la conversación de un huésped? El criterio de privado.js y, por WhatsApp o redes, además ligada a una reserva: lo que
   entra sin reserva todavía no pasó por el router y podría ser privado (routerWA_ lo marca con la IA). De ella salen la propiedad y el código si el turno no llegó a leerlos. */
function chicoHuesped_(conv) {
  var m = privadoMapas_(), fila = null;
  try { fila = privadoInbox_(m)[String(conv)] || null; } catch (e) { console.error('chicoHuesped_: ' + e); }
  if (/^(wa|ig|fb):/.test(conv) && !(fila && (fila.codigo || fila.checkin))) return null;
  return privadoEsHuesped_(m, conv, fila) ? { fila: fila || {} } : null;
}
function chicoCasoLeer_(conv) { try { return JSON.parse(vGet_('chico_' + conv) || '{}') || {}; } catch (e) { return {}; } }
/* Reserva los motivos con el candado, antes de mandar nada. → { nuevos, delTurno }: delTurno = TODOS los mensajes de este turno
   ya avisaron. Uno nuevo en el mismo turno («no hay agua» y luego «mi hijo está mal») no cuenta como avisado: si la IA lo ve
   ROJO, su texto sale. otra: los motivos que avisan otra vez aunque sigan vivos. null = candado ocupado: no se manda sin reservar (saldría dos veces); queda en la red. */
var CHICO_REPITE_MS_ = 170000;       // 3 min (menos lo que tarda la vuelta): antes, el mismo motivo urgente de la misma conversación no se repite; espera en la red
function chicoReservar_(conv, motivos, ids, otra) {
  return conCandado_(function () {
    var c = chicoCasoLeer_(conv), ahora = Date.now(), vivo = function (k) { return c[k] && ahora - c[k].t < CHICO_CASO_MS_; };
    var avisado = function (x) { return Object.keys(c).some(function (k) { return (c[k].ids || []).indexOf(x) >= 0; }); };
    otra = (otra || []).filter(function (k) { return c[k] && ahora - Math.max(c[k].t, (c.red || {}).t || 0) >= CHICO_REPITE_MS_; });
    var delTurno = ids.length > 0 && ids.every(avisado), nuevos = delTurno ? [] : motivos.filter(function (k) { return !vivo(k) || otra.indexOf(k) >= 0; });
    if (nuevos.length) {
      Object.keys(c).forEach(function (k) { if (!vivo(k) && !(c[k].ids || []).some(function (x) { return ids.indexOf(x) >= 0; })) delete c[k]; });
      nuevos.forEach(function (k) { c[k] = { t: ahora, ids: (vivo(k) ? c[k].ids || [] : []).concat(ids).slice(-20), h: chicoHasta_() }; });
      vSet_('chico_' + conv, JSON.stringify(c));
    }
    return { nuevos: nuevos, delTurno: delTurno };
  }, { espera: 5000, ocupado: null });
}
/* Hasta qué mensaje llega lo avisado: lo que entró mientras la IA pensaba no iba en ese aviso. */
function chicoHasta_() { return (CHICO_TURNO_ && CHICO_TURNO_.recibido) || Date.now(); }
function chicoTurnoAvisado_(conv, ids) {
  var c = chicoCasoLeer_(conv), l = []; Object.keys(c).forEach(function (k) { if (Date.now() - c[k].t < CHICO_CASO_MS_) l = l.concat(c[k].ids || []); });
  return ids.length > 0 && ids.every(function (x) { return l.indexOf(x) >= 0; });
}
function chicoSoltar_(conv, motivos) {
  conCandado_(function () { var c = chicoCasoLeer_(conv); motivos.forEach(function (k) { delete c[k]; }); vSet_('chico_' + conv, JSON.stringify(c)); }, { espera: 5000, ocupado: null });
}
/* Push, correo y WhatsApp a quien está de turno (escalar_) y, al principal, en su app (nivel 1), igual que en un ROJO
   (avisarRojo_): con él WhatsApp es solo conversación. respaldo: además, el WhatsApp de respaldo. → true solo si un canal
   confirmó que salió: escalar_ no falla cuando un canal devuelve { ok: false }, y sin esto el aviso se daba por hecho. La nota
   en la app del principal no cuenta como canal; su clave (caso) evita que un reintento la repita. */
function chicoEscalar_(asunto, texto, conv, o) {
  o = o || {}; var r = null;
  try { r = escalar_(asunto, texto, { conv: conv, enlace: chicoEnlace_(conv) }); } catch (e) { console.error('chicoEscalar_ escalar_: ' + e); }
  var ok = !!(r && r.ok);
  if (!ok) { try { ok = !!(notificar_(CFG.WHATSAPP_NOCTURNO, asunto, texto, conv) || {}).ok; } catch (e) { console.error('chicoEscalar_ notificar_: ' + e); } }
  if (o.respaldo) {
    try {
      var tel = CFG.WHATSAPP_RESPALDO, ya = deTurno_().some(function (p) { return privadoPuedeVer_(p, conv) && fin8_(p.telefono) === fin8_(tel); });
      if (tel && !ya && privadoWa_(conv, tel) && chicoSalioWa_(waEnviar_(tel, asunto + '\n\n' + texto))) ok = true;
    } catch (e) { console.error('chicoEscalar_ respaldo: ' + e); }
  }
  try { var jefe = chatPrincipal_(); if (jefe) avisoPoner_(jefe, 'huesped_espera', Object.assign({ escalado: true }, o.app), o.caso ? 'chico:' + o.caso : '', { nivel: 1, conv: conv }); } catch (e) { console.error('chicoEscalar_ app: ' + e); }
  return ok;
}
function chicoSalioWa_(r) { return !!(r && r.ok && !r.omitido); }
/* Un WhatsApp o una red sin reserva abre el Hub y no la conversación: su dirección lleva el teléfono y el enlace corto la
   entregaría sin sesión. */
function chicoEnlace_(conv) {
  if (/^(wa|ig|fb):/.test(conv) && !chicoHuesped_(conv)) return CFG.HUB_URL;
  return pushDestino_('', { conv: conv }).url;
}
function chicoCorta_(t, n) { t = String(t || ''); return t.length > n ? t.slice(0, n - 1).replace(/\s+$/, '') + '…' : t; }
/* Una charla larga: el primer mensaje y los últimos que quepan. Lo de ahora nunca se corta por lo viejo. */
function chicoJunta_(t) {
  var l = String(t || '').split('\n'), u = l.slice(1), corto = false; while (u.length > 1 && l[0].length + u.join('\n').length > 1450) { u.shift(); corto = true; }
  return chicoCorta_((corto ? [chicoCorta_(l[0], 700), '…'] : l.slice(0, 1)).concat(u).join('\n'), 1500);
}
function chicoFin_(conv) { return '\n\nContéstale tú: ' + chicoEnlace_(conv); }
/* Alma sí escribió una respuesta, pero no salió: nadie la revisó (sinRevision_, Código.js) o el revisor la rechazó dos veces
   (retenido: su reparo). Va en el aviso y en la conversación (bandejaHilo_) para que la persona la use o la cambie. El borrador vive
   en la fila de la cola. → { t, por: el reparo o '' } o null. Decisión 177 (docs/decisiones/177-sin-revision-no-sale.md). */
/* conCallado: también lo que Alma no contestó sin dejar texto. Decisión 224 (docs/decisiones/224-no-contestar-es-una-senal.md) */
function chicoBorradorFila_(v, conCallado) {
  if (!/^(pendiente|borrador)$/.test(s_(v[C.estado]))) return null;
  try { var d = JSON.parse(v[C.datos] || '{}'); if (conCallado && d.callado) return { t: s_(d.borrador), por: s_(d.retenido), callado: true }; return (d.sinRevision || d.retenido) && s_(d.borrador) ? { t: s_(d.borrador), por: s_(d.retenido) } : null; } catch (e) { return null; }
}
function chicoBorradores_(ds) {
  var out = {}; if (!ds.some(function (d) { return d.conocido; })) return out;
  try {
    chicoFilasCola_().forEach(function (f) { var conv = chicoConv_(f), d = ds.filter(function (x) { return x.conocido && x.conv === conv; })[0];
      if (d && new Date(f.v[C.recibido]).getTime() >= d.e - 1000) { var t = chicoBorradorFila_(f.v, true); if (t) out[conv] = { t: t.t, por: t.por, callado: t.callado, hub: s_(f.v[C.estado]) === 'borrador' }; } });
  } catch (e) { console.error('chicoBorradores_: ' + e); }
  return out;
}
function chicoBorradorTexto_(b) {
  if (b.callado) return '\n\nAlma no contestó este mensaje.' + (b.t ? ' Dejó este texto; léelo antes de usarlo:\n' + borradorFuera_(chicoCorta_(b.t, 1200)) : '');
  return '\n\nAlma escribió esta respuesta, pero ' + (b.por ? 'no pasó la revisión y no salió. Reparo: ' + borradorFuera_(chicoCorta_(b.por, 300), false).replace(/\.$/, '') : 'no se pudo revisar y no salió') + '. Léela antes de usarla:\n' + borradorFuera_(chicoCorta_(b.t, 1200));
}
/* El texto de lo que una regla reconoció. d.sinIA: Alma no está contestando ahora. */
function chicoTextoRegla_(d, motivos) {
  return { asunto: '🔴 ALMA · un huésped necesita a una persona' + (d.prop ? ' · ' + d.prop : ''),
    texto: 'Huésped: ' + (d.quien || 'sin nombre') + (d.prop ? '\nPropiedad: ' + d.prop + (d.apartamento ? ' (' + d.apartamento + ')' : '') : '') + (d.cod ? '\nCódigo: ' + d.cod : '') +
      '\nMotivo: ' + motivos.map(function (k) { return CHICO_MOTIVOS_[k].dice; }).join(' · ') + '\n\nMensaje:\n' + chicoJunta_(d.texto) +
      (d.bor ? chicoBorradorTexto_(d.bor) : d.sinIA ? '\n\nAlma no puede contestar ahora.' : '') + chicoFin_(d.conv) };
}
/* d: { conv, texto, ids, filas: [[id, texto]], huesped, propiedad, apartamento, codigo, modo, sinIA, escribio }. sinIA: valen todos los motivos; con
   la IA sana solo los que no pueden esperar (CHICO_YA_). → true si todo este turno ya tiene su aviso. */
function chicoAvisar_(d) {
  var conv = String((d && d.conv) || ''), motivos = conv ? chicoMotivos_(d.texto, d.sinIA).filter(function (k) { return d.sinIA ? CHICO_MOTIVOS_[k].avisa : CHICO_YA_.indexOf(k) >= 0; }) : [];
  if (!motivos.length || d.modo === 'SOMBRA') return false;   // en SOMBRA Alma no avisa a nadie, tampoco un ROJO (manejarRojo_)
  var h = chicoHuesped_(conv); if (!h) return false;
  var ids = (d.ids || []).map(String).filter(Boolean), solo = chicoYa_(motivos).length > 0;
  if (!solo && chicoGoteo_(chicoEsperaLeer_(), Date.now(), 1)) return false;   // la caída ya está avisada: va en el resumen de la red
  /* Con la IA caída, un mensaje NUEVO que por sí solo es urgente avisa ya, aunque el caso ya lo fuera. */
  var c = d.sinIA && solo ? chicoCasoLeer_(conv) : {}, otra = d.sinIA && solo ? chicoYa_(chicoMotivos_((d.filas || []).filter(function (f) { return !Object.keys(c).some(function (k) { return (c[k].ids || []).indexOf(f[0]) >= 0; }); }).map(function (f) { return f[1]; }).join('\n'), true)) : [];
  var r = chicoReservar_(conv, motivos, ids, otra);
  if (!r) { chicoNoLeyo_(conv, d.escribio, { n: 2, q: solo, r: 1 }); return false; }
  if (!r.nuevos.length) return r.delTurno;
  chicoAvisado_(conv, d.escribio, solo);   // antes de mandar: si la ejecución se corta aquí, el segundo aviso sale igual
  var t = chicoTextoRegla_({ conv: conv, quien: s_(d.huesped) || s_(h.fila.huesped), prop: s_(d.propiedad) || s_(h.fila.propiedad), apartamento: d.apartamento, cod: s_(d.codigo) || s_(h.fila.codigo), texto: d.texto, sinIA: d.sinIA, bor: d.bor }, motivos);
  if (!chicoEscalar_(t.asunto, t.texto, conv, { app: { propiedad: s_(d.propiedad) || s_(h.fila.propiedad) }, caso: conv + ':' + (d.escribio || '') + ':0' })) {   // no salió por ningún canal: la red lo prueba cada minuto
    chicoSoltar_(conv, r.nuevos); chicoEspera_(function (E) { delete E.e[conv]; if (!solo) E.i.pop(); }); chicoNoLeyo_(conv, d.escribio, { n: 2, q: solo, r: 1 }); return false;
  }
  return true;
}

/* ── La red: lo que Alma no pudo leer, y que alguien conteste ──
   Da igual por qué falló: el límite de la cuenta, el saldo, un 5xx, el tiempo o una respuesta vacía llegan aquí como un turno
   sin contestar. La cola de huéspedes NO espera a la fecha de regreso del límite (esa es IA_COLA, los pedidos del chat): se
   reintenta al minuto. Las consultas sin reserva no se reintentan, y por eso esta lista tiene su propio reloj.
   Una caída larga no es una lluvia: el primer momento avisa suelto; mientras siga, un resumen cada 10 min junta los casos nuevos y
   las insistencias. Seguridad, acceso y quien ya tuvo un ROJO nunca esperan ese resumen: salen siempre solos y ya.
   Un aviso no cierra el caso: la conversación sigue en la lista hasta que alguien contesta. Sin respuesta en ESPERA_ROJO_SEG
   sale el segundo, «sin atender», también al respaldo (lo que no es urgente, junto, cada hora o cuando son 10); y si el huésped
   vuelve a escribir y pasa otro rato igual, el tercero. Desde el cuarto, solo si volvió a escribir: cada 10 min lo urgente y cada 30 lo demás, sin tope.
   Lo que Alma ya atendió no cuenta, salvo que sea urgente por sí solo (chicoCierreRed_). */
var CHICO_ESPERA_MS_ = 5 * 60000;     // sin respuesta desde que escribió: avisa aunque no haya segundo intento
var CHICO_SEGUNDO_MS_ = 90000;        // pero si acaba de fallar por primera vez, se deja pasar su segundo intento
var CHICO_TOMADO_MS_ = 7 * 60000;     // lo tomó una ejecución que se cortó: otra lo retoma (duran 6 min como mucho)
var CHICO_AVISOS_MAX_ = 3;            // desde aquí lo que no es urgente insiste tres veces más despacio, y vuelve el correo «ALMA · error»
var CHICO_JUNTOS_MS_ = 10 * 60000, CHICO_SUELTOS_ = 3, CHICO_JUNTOS_N_ = 50, CHICO_GRUPO_N_ = 10;   // hasta 3 sueltos en el primer momento de una caída; lo demás, junto, cada 10 min, en mensajes de 10 para que se lean
var CHICO_MOMENTO_MS_ = 2 * 60000;    // lo que dura ese primer momento
var CHICO_RESPALDO_MS_ = 60 * 60000, CHICO_RESPALDO_OTRA_MS_ = 5 * 60000;   // al respaldo, lo sin atender junto: cada hora o cuando son 10; si no salió, otra vez en 5 min
var CHICO_URGE_MS_ = 60000;           // lo urgente que la cola no ha alcanzado a mirar en un minuto
var CHICO_LISTA_MAX_ = 55;            // lo que cabe holgado en una propiedad. Si se pasa, salen de la lista las ya avisadas más viejas; nunca una sin avisar

/* Lo único que se queda callado con la IA caída: el mensaje ENTERO es una de estas frases o solo emojis amables. Una pregunta
   («¿hola?») o un emoji de enojo o de ayuda no están. */
var CHICO_INOCENTES_ = ('gracias|muchas gracias|mil gracias|ok|okay|okey|vale|listo|perfecto|entendido|ok gracias|listo gracias|perfecto gracias|gracias perfecto|' +
  'thanks|thank you|thank you so much|thanks a lot|got it|perfect|ok thanks|ok thank you|perfect thanks|perfect thank you|obrigado|obrigada|muito obrigado|muito obrigada|ok obrigado|ok obrigada|perfeito|' +
  'hola|buenas|buen dia|buenos dias|buenas tardes|buenas noches|hola buenas|hola buen dia|hola buenos dias|hola buenas tardes|hola buenas noches|hi|hello|good morning|good afternoon|good evening|ola|oi|bom dia|boa tarde|boa noite').split('|');
var CHICO_EMOJI_RX_ = /[\u{1F44D}\u{1F44C}\u{1F64F}\u{1F64C}\u{1F44F}\u{1F44B}\u{1F91D}\u{1F917}\u{1F60A}\u{1F642}\u{1F600}\u{1F603}\u{1F604}\u{1F601}\u{1F609}\u{1F60D}\u{1F970}\u{1F618}\u{263A}\u{2764}\u{1F9E1}\u{1F49B}\u{1F49A}\u{1F499}\u{1F49C}\u{1F90D}\u{2728}\u{1F389}\u{1F3FB}-\u{1F3FF}\u{FE0F}\u{200D}]/gu;
/* textos: cada mensaje sin respuesta. Todos tienen que ser inocentes. */
function chicoInocente_(textos) {
  return textos.length > 0 && textos.every(function (t) {
    if (!String(t || '').trim()) return false;
    var x = chicoNorm_(t).replace(CHICO_EMOJI_RX_, ' ').replace(/[.!¡,\s]+/g, ' ').trim();
    return !x || CHICO_INOCENTES_.indexOf(x) >= 0;
  });
}

/* CHICO_ESPERA: { e: { conversación: caso }, i: [avisos sueltos], g: último junto, b: último al respaldo }. Sin textos. Un caso (lo que vale 0 no se
   guarda): e cuándo escribió · f primer fallo · n intentos · s sin otro intento · t tomado · a avisos · u último aviso ·
   w volvió a escribir · l, o otra promesa mientras esperaba (chicoPrometioSobre_) · k el último mensaje que ya iba en un aviso, si no es e · q solo cuenta la respuesta del equipo · r se reservó y no salió · v ya mirado ·
   b falta decirle al respaldo que sigue sin atender · h la espera es de una promesa (chicoPrometio_), no de algo que Alma no pudo leer · j el revisor la rechazó (chicoRetenido_). */
function chicoEsperaLeer_() {
  var E = null; try { E = JSON.parse(PropertiesService.getScriptProperties().getProperty('CHICO_ESPERA') || 'null'); } catch (e) {}
  E = E || {}; return { e: E.e || {}, i: E.i || [], g: E.g || 0, b: E.b || 0 };
}
function chicoUltimo_(E) { return Math.max.apply(null, [E.g].concat(E.i)); }
/* ¿La caída ya está avisada? Hubo un aviso no urgente hace menos de 20 min y ya pasó el primer momento: lo nuevo va junto.
   suelto: además, si ya salieron los 3 sueltos. */
function chicoGoteo_(E, ahora, suelto) {
  if (ahora - chicoUltimo_(E) >= 2 * CHICO_JUNTOS_MS_) return false;
  return ahora - E.g < 2 * CHICO_JUNTOS_MS_ || ahora - Math.min.apply(null, E.i) >= CHICO_MOMENTO_MS_ || (!!suelto && E.i.length >= CHICO_SUELTOS_);
}
/* Los que tocan ahora. Lo que espera el resumen no se toma ni se lee en Hospitable hasta que toque. */
function chicoTocan_(E, ahora) {
  var espera = chicoGoteo_(E, ahora) && ahora - chicoUltimo_(E) < CHICO_JUNTOS_MS_;
  var cupo = chicoCupo_(E, ahora) > 0; return Object.keys(E.e).filter(function (k) { return (E.e[k].q || !espera || (cupo && E.e[k].j)) && chicoToca_(E.e[k], ahora); });
}
/* Un rechazo es de UNA conversación, no una caída: no espera el resumen mientras no pasen de 3 avisos en 20 min (el resumen cuenta
   como uno). Si esperan más de los que caben, ninguno se adelanta: un suelto correría la hora del resumen de los demás. */
function chicoCupo_(E, ahora) {
  var n = CHICO_SUELTOS_ - E.i.concat(E.g).filter(function (t) { return ahora - t < 2 * CHICO_JUNTOS_MS_; }).length;
  return Object.keys(E.e).filter(function (k) { return E.e[k].f && !E.e[k].q; }).length > n ? 0 : Math.max(0, n);
}
/* Todo cambio de la lista pasa por aquí, con el candado: sin él no se guarda ni se borra nada. → true si quedó guardado. */
function chicoEspera_(fn, espera) {
  return !!conCandado_(function () {
    var p = PropertiesService.getScriptProperties(), E = chicoEsperaLeer_(), ahora = Date.now(), buzon = chicoBuzonLeer_(p, E); fn(E, ahora);
    E.i = E.i.filter(function (t) { return ahora - t < 2 * CHICO_JUNTOS_MS_; });
    Object.keys(E.e).forEach(function (k) { var x = E.e[k]; if (x.a && ahora - x.u >= CHICO_CASO_MS_ && !x.f) delete E.e[k]; else Object.keys(x).forEach(function (c) { if (!x[c]) delete x[c]; }); });
    var ks = Object.keys(E.e); if (ks.length > CHICO_LISTA_MAX_) {
      ks.filter(function (k) { return E.e[k].a; }).sort(function (a, b) { return E.e[a].u - E.e[b].u; }).slice(0, ks.length - CHICO_LISTA_MAX_).forEach(function (k) { delete E.e[k]; });
      E.i = []; E.g = Math.min(E.g || ahora, ahora - CHICO_JUNTOS_MS_);   // y lo que espera su resumen sale ya
    }
    p.setProperty('CHICO_ESPERA', JSON.stringify(E));
    buzon.forEach(function (b) { if (p.getProperty(b[0]) === b[1]) p.deleteProperty(b[0]); });   // después de guardar, y solo si nadie lo cambió
    return true;
  }, { espera: espera || 5000, ocupado: false });
}
/* Con el candado ocupado, la espera se deja en su propia propiedad (no pisa la lista) y la siguiente pasada la junta. */
var CHICO_BUZON_ = 'CHICO_N_';
function chicoBuzonLeer_(p, E) {
  if (p.getProperty('CHICO_BUZON') !== '1') return [];
  p.deleteProperty('CHICO_BUZON');   // primero la marca: lo que llegue mientras tanto la vuelve a poner
  var todas = p.getProperties(), l = [];
  Object.keys(todas).filter(function (k) { return k.indexOf(CHICO_BUZON_) === 0; }).forEach(function (k) {
    try { chicoSumar_(E, k.slice(CHICO_BUZON_.length), JSON.parse(todas[k])); l.push([k, todas[k]]); } catch (e) { console.error('chicoBuzonLeer_: ' + e); }
  });
  return l;
}
function chicoSumar_(E, conv, y) {
  var x = E.e[conv] || { e: y.e };
  if (y.h && E.e[conv]) { chicoPrometioSobre_(E, conv, y); return; }
  if (y.a && !y.q) E.i.push(y.u);
  if (y.a) { E.e[conv] = { e: x.e, a: 1, u: y.u, q: y.q || x.q, h: y.h }; return; }   // salió un aviso por las reglas: queda para insistir
  if (x.h) x = { e: y.e, q: 1 };   // solo esperaba una promesa: lo que Alma no pudo leer es un caso nuevo y avisa ya, no a los 10 min del último aviso
  /* Un mensaje nuevo urgente: caso nuevo y avisa ya, si el motivo es otro o pasaron 3 min. Si no, sale al cumplirlos (y). */
  var z = String(y.z || ''), m = String(x.m || '');
  if (z && x.a && (y.f - x.u >= CHICO_REPITE_MS_ || z.split('').some(function (k) { return m.indexOf(k) < 0; }))) x = { e: y.e };
  if (z) x.m = z.split('').reduce(function (l, k) { return l.indexOf(k) < 0 ? l + k : l; }, m);
  if (x.a && y.y > x.u) x.y = 1;
  x.f = x.f || y.f; x.n = Math.max(x.n || 0, y.n || 0); if (y.s) x.s = 1; if (y.q) x.q = 1; if (y.r) x.r = 1; x.j = y.j ? 1 : 0; if (x.a) x.w = Math.max(x.w || 0, y.e);
  E.e[conv] = x;
}
/* o: { n: intentos, s: no habrá otro intento, q: solo cuenta el equipo, r: se reservó y no salió, z: los motivos urgentes de un
   mensaje nuevo sin reserva (su lugar en CHICO_YA_), y: cuándo escribió algo urgente por sí solo }. */
function chicoNoLeyo_(conv, escribio, o) { chicoPoner_(conv, Object.assign({ e: escribio || Date.now(), f: Date.now() }, o)); }
function chicoAvisado_(conv, escribio, solo) { chicoPoner_(conv, { e: escribio || Date.now(), a: 1, u: Date.now(), q: solo ? 1 : 0 }); }
/* Alma le dijo que el equipo lo atiende (promesas.js, promesaEspera_) o un aviso quedó sin respuesta: el siguiente sale a los
   ESPERA_ROJO_SEG, o en hasta si es después, y solo lo calla una persona. → true si va a avisar. Decisión 219 (docs/decisiones/219-lo-que-alma-dice-tiene-una-persona.md) */
function chicoPrometio_(conv, escribio, hasta) {
  conv = String(conv || ''); if (!conv || !chicoOn_('red')) return false;
  escribio = escribio || Date.now(); var x = chicoEsperaLeer_().e[conv]; if (x && !chicoAvisara_(x) && escribio <= (x.k || x.e)) return false;   // ese mismo mensaje ya se avisó
  chicoPoner_(conv, { e: escribio, a: 1, u: Math.max(Date.now(), (hasta || 0) - chicoEsperaRojoMs_()), q: 1, h: 1 }); return true;
}
/* ¿Ese caso todavía va a avisar aunque el huésped no escriba más? p y no w: w se borra al cerrar un turno que Alma atendió. */
function chicoAvisara_(x) { return !!x.f || x.a === 1 || !!x.y || (x.p || 0) > (x.u || 0); }
/* Una promesa sobre un caso que ya existe. Lo que aún no ha salido no se toca: solo suma que nada más lo cierra una persona. Si
   su aviso está por salir, no se corre (cada mensaje lo alejaría), pero se anota la promesa (l cuándo, o el mensaje): si a la
   primera ya le contestaron, chicoMirar_ sigue con esta. Si ya avisó, es un caso nuevo. */
function chicoPrometioSobre_(E, conv, y) {
  var x = E.e[conv];
  if (x.f) { x.q = 1; return; }
  if (!chicoAvisara_(x)) { if (y.e > (x.k || x.e)) E.e[conv] = { e: y.e, a: 1, u: y.u, q: 1, h: 1 }; return; }
  x.q = 1; x.l = Math.min(y.u, Date.now()); x.o = y.e;
}
function chicoPoner_(conv, y) {
  if (chicoEspera_(function (E) { chicoSumar_(E, conv, y); })) return;
  var p = PropertiesService.getScriptProperties(), E = { e: {}, i: [] }; try { var ya = JSON.parse(p.getProperty(CHICO_BUZON_ + conv) || 'null'); if (ya) E.e[conv] = ya; } catch (e) {}
  chicoSumar_(E, conv, y); p.setProperty(CHICO_BUZON_ + conv, JSON.stringify(E.e[conv])); p.setProperty('CHICO_BUZON', '1');
}
function chicoResuelto_(conv) { if (conv && chicoEsperaLeer_().e[conv]) chicoEspera_(function (E) { delete E.e[conv]; }); }
function chicoConv_(f) { var c = s_(f.v[C.conversation_id]); return s_(f.v[C.reservation_id]) || (c ? 'inq:' + c.replace(/^inq:/, '') : ''); }
/* ¿La IA está caída ahora? Lo último que se vio, o el límite de la cuenta sin respaldo. */
function chicoSinCabeza_() { return iaCaido_() || !!(iaLimiteActivo_() && !iaVertexConfig_()); }

/* ¿Alma la iba a contestar? El mismo criterio de privado.js (fuera lo privado, la familia, el equipo y los contactos con ficha);
   un WhatsApp sin reserva entra, salvo que el router ya lo hubiera puesto en otra ruta. */
function chicoAtiende_(conv) {
  var m = privadoMapas_(), fila = privadoInbox_(m)[conv] || {}, red = /^(wa|ig|fb):/.test(conv);
  if (red) { var ruta = vGet_('waruta_' + fin8_(conv.slice(3))); if (ruta && ruta !== 'huesped' && !fila.codigo && !fila.checkin) return null; }
  if (!privadoEsHuesped_(m, conv, red ? Object.assign({}, fila, { tipo: 'huesped' }) : fila)) return null;
  return { fila: fila, conocido: !red || !!(fila.codigo || fila.checkin) };
}
function chicoEsperaRojoMs_() { return Math.max(60, Number(cfg_('ESPERA_ROJO_SEG')) || 600) * 1000; }
/* ¿Toca el siguiente aviso de un caso ya avisado? El segundo, por tiempo; los demás, si además volvió a escribir.
   Algo urgente que llegó a menos de 3 min del aviso anterior (y), al cumplirlos. */
function chicoInsiste_(x, ahora) { return !!x.a && (!!x.y && ahora - x.u >= CHICO_REPITE_MS_ ||
  ahora - x.u >= chicoEsperaRojoMs_() * (x.a < CHICO_AVISOS_MAX_ || x.q ? 1 : 3) && (x.a === 1 || (x.w || 0) > x.u)); }
function chicoToca_(x, ahora) {
  if (x.t && ahora - x.t < CHICO_TOMADO_MS_) return false;
  return chicoInsiste_(x, ahora) || (!!x.f && ((x.n || 0) >= 2 || (ahora - x.e >= CHICO_ESPERA_MS_ && (!!x.s || ahora - x.f >= CHICO_SEGUNDO_MS_))));
}
/* Qué hacer con un caso: { que: 'fuera' (contestado, inocente, apagado a mano o no es de un huésped) | 'otra' (sigue con la promesa siguiente) | 'guardar' (ya avisado y
   todavía no toca insistir) | 'avisar', d }. ver: solo saber si sigue sin respuesta (para el respaldo). */
function chicoMirar_(conv, x, ver) {
  var fuera = { que: 'fuera' }, h = chicoAtiende_(conv); if (!h || autoConv_(conv).estado === 'off') return fuera;
  var ms = function (m) { return new Date(m.created).getTime() || 0; }, r = {}, hilo = [], msgs = null, contesto = 0, otro = false, desde = x.e - 120000;
  try { r = hiloConv_(conv); } catch (e) { console.error('chicoMirar_ hilo: ' + e); }
  if (r.code === 200) hilo = r.hilo || [];
  if (hilo.length) {
    /* Quién cuenta como respuesta: cualquiera que no sea un automático ni la contención; en seguridad y acceso, solo una
       persona, con la misma regla que el código de emergencia (contestoPersona_, codigoaviso.js). */
    var registro = chicoRegistro_(conv, s_(h.fila.codigo));
    var resp = hilo.filter(function (m) { return x.q ? contestoPersona_(m, registro) : m.tipo !== 'guest' && !m.auto && !esContencion_(m.texto); }).map(ms);
    contesto = Math.max.apply(null, [0].concat(resp)); otro = !!x.a && contesto > x.u;   // ya le contestaron después del aviso: lo de ahora es otro caso
    var tp = turnoPendiente_(hilo);
    if (x.q) { msgs = hilo.filter(function (m) { return m.tipo === 'guest' && ms(m) >= desde && ms(m) > contesto; }); if (!msgs.length) { if (contesto > x.e) return fuera; msgs = null; } }
    else if (tp.pendiente) { msgs = tp.turno.filter(function (m) { return ms(m) >= Math.max(desde, otro ? contesto : 0); }); if (!msgs.length) msgs = tp.turno; }
    else if (hilo.some(function (m) { return m.tipo !== 'guest' && ms(m) > x.e; })) return fuera;
  }
  if (!ver && otro && !x.f && x.l > contesto) return { que: 'otra' };   // le contestaron la primera promesa y Alma hizo otra después
  if (otro && !x.f) return fuera;
  if (!ver && x.a && !otro && !chicoInsiste_(x, Date.now())) return { que: 'guardar' };
  if (!msgs) msgs = chicoDeLaCola_(conv, x.e);   // el hilo no se pudo leer o todavía no trae su mensaje
  var fotos = msgs.some(function (m) { return (m.fotos || []).length; }), textos = msgs.map(function (m) { return s_(m.texto); }), van = otro ? 0 : x.a || 0;
  if (!van) {
    if (!fotos && chicoInocente_(textos)) return fuera;
    /* Un ROJO sin contestar calla lo escrito ANTES de su aviso, mirando el ÚLTIMO mensaje pendiente y no el más viejo. Lo que
       escribió después sí avisa: verificarRojo_ insiste una vez y cierra la fila. */
    var c = chicoCasoLeer_(conv), ultimo = Math.max.apply(null, [x.e].concat(msgs.map(ms)));
    if (!x.r && Object.keys(c).some(function (k) { return c[k].t > contesto && (c[k].h || c[k].t) >= ultimo && Date.now() - c[k].t < CHICO_CASO_MS_; })) return fuera;
  }
  return { que: 'avisar', d: { conv: conv, k: Math.max.apply(null, [x.e].concat(msgs.map(ms))), conocido: h.conocido, van: van, solo: !!x.q, e: otro ? Math.min.apply(null, msgs.map(ms).filter(Boolean).concat(Date.now())) : x.e, sinIA: chicoSinCabeza_(),
    prom: hilo.some(function (m) { return m.tipo !== 'guest' && !m.auto && ms(m) >= desde && ms(m) > contesto && promEquipo_(m.texto); }),   // le dijo que el equipo le escribe
    alma: hilo.some(function (m) { return m.tipo !== 'guest' && !m.auto && !m.llamada && !esContencion_(m.texto) && ms(m) > Math.max(x.e, contesto); }),   // Alma le escribió, pero el caso es del equipo
    quien: s_(h.fila.huesped) || 'sin nombre', prop: s_(h.fila.propiedad), cod: s_(h.fila.codigo), texto: textos.filter(Boolean).join('\n') || (fotos ? '(mandó una foto)' : '(mensaje sin texto)') } };
}
function chicoFilasCola_() {
  var sh = hoja_(CFG.TAB_COLA), n = sh.getLastRow(), de = Math.max(2, n - 499);
  return n < 2 ? [] : sh.getRange(de, 1, n - de + 1, COLA_HEADERS.length).getValues().map(function (v, i) { return { fila: de + i, v: v }; });
}
/* registro(m): ¿ese mensaje que salió por la API lo mandó el equipo desde el Hub? Lo dice su fila en ALMA_LOG, que se lee una
   vez y solo si hace falta. Una fila de antes del mensaje es de otro igual. */
function chicoRegistro_(conv, cod) {
  var filas = null, plano = function (t) { return s_(t).replace(/^(📷|📄.*?)?\s*\[\d+ fotos?\]$/, '').replace(/\s*\[\d+ fotos?\]$/, '').replace(/^(📷|📄).*$/, '').replace(/\s+/g, ' ').trim().slice(0, 1200); };
  return function (m) {
    if (!filas) {
      filas = []; try { filas = leerTabla_(CFG.TAB_LOG).filter(function (r) { return (s_(r.reservation_id) === conv || (cod && s_(r.codigo) === cod)) && /por el equipo desde el hub/i.test(s_(r.accion)); }); } catch (e) { console.error('chicoRegistro_: ' + e); }
    }
    var t = plano(m.texto), ms = new Date(m.created).getTime(); if (!t && !(m.fotos || []).length) return false;
    return filas.some(function (r) {
      var f = r.fecha ? new Date(isoDe_(r.fecha)).getTime() : NaN;
      return plano(r.respuesta) === t && !(f < ms - 10 * 60000) && !emergenciaAutorSolo_(s_(r.accion).split(/desde el hub\s*·?\s*/i)[1]);
    });
  };
}
function chicoDeLaCola_(conv, desde) {
  try {
    return chicoFilasCola_().filter(function (f) { return chicoConv_(f) === conv && new Date(f.v[C.recibido]).getTime() >= desde - 1000; })
      .map(function (f) { var d = {}; try { d = JSON.parse(f.v[C.datos] || '{}'); } catch (e) {} return { texto: s_(f.v[C.texto]), fotos: d.fotos || [], created: f.v[C.recibido] }; });
  } catch (e) { console.error('chicoDeLaCola_: ' + e); return []; }
}
/* Con la IA caída, lo que lleva 5 min en la cola sin su primer intento (lo urgente, 1 min) también entra: muchos a la vez, una consulta que espera
   el automático de Hospitable, o un turno aplazado porque el equipo está gestionando. Sin la IA caída solo mira la caché. */
function chicoAtrasados_() {
  if (!chicoOn_('red') || !chicoSinCabeza_()) return;
  var ct = leerControl_(), ahora = Date.now(); if (!chicoPermite_(ct, '') || ct.horario && !ct.soloReserva && !enVentana_(new Date())) return;
  var E = chicoEsperaLeer_().e, visto = {}, cache = iaCache_();
  chicoFilasCola_().forEach(function (f) {
    var t = new Date(f.v[C.recibido]).getTime(), conv = chicoConv_(f), x = E[conv] || {};
    if (f.v[C.estado] !== 'pendiente' || Number(f.v[C.intentos] || 0) || !t || ahora - t < CHICO_URGE_MS_ || !conv || visto[conv]) return;
    var urge = chicoUrge_(f.v[C.texto], conv, true); if (!urge && ahora - t < CHICO_ESPERA_MS_) return;   // con la cola llena, lo urgente no espera su turno
    if (x.f || t <= Math.max(x.u || 0, x.v || 0) || (!x.a && x.e)) return;   // ya está en la lista o ya se miró
    if (!/^($|⏳|inquiry: esperando|esperando primer|equipo gestionando)/.test(s_(f.v[C.nota])) || !chicoPermite_(ct, conv)) return;
    if (cache && Number(cache.get('chico_no_' + conv) || 0) >= t) return;   // ya se miró y no hacía falta
    visto[conv] = 1; chicoNoLeyo_(conv, t, urge ? { n: 2, q: 1, y: chicoUrge_(f.v[C.texto], '', true) ? t : 0 } : { s: 1 });
  });
}
/* Lo que nunca espera el resumen: seguridad, acceso, o cualquier cosa de quien tuvo un ROJO o uno de esos avisos en 2 h. */
function chicoUrge_(texto, conv, ancha) {
  if (chicoYa_(chicoMotivos_(texto, ancha)).length) return true;
  var c = conv ? chicoCasoLeer_(conv) : {}; return ['rojo'].concat(CHICO_YA_).some(function (k) { return c[k] && Date.now() - c[k].t < CHICO_CASO_MS_; });
}
/* Cuándo escribió lo último que es urgente por sí solo (0: nada). Va fila por fila: un «gracias» no vuelve nuevo lo de antes. */
function chicoUrgeCuando_(filas) {
  var l = filas.filter(function (f) { return chicoUrge_(f[1], '', true); }); if (!l.length && chicoUrge_(filas.map(function (f) { return f[1]; }).join('\n'), '', true)) l = filas;
  return Math.max.apply(null, [0].concat(l.map(function (f) { return f[2] || 0; })));
}
function chicoPermite_(ct, conv) { return ct.toggle === 'ON' && ct.modo !== 'SOMBRA' && !(conv && ct.soloReserva && conv.toUpperCase() !== ct.soloReserva); }

/* Cada minuto, después de la cola (procesarCola y procesarColaPronto). Sin nada pendiente solo lee dos propiedades y la caché.
   Reserva antes de mandar: el caso queda como avisado (a, u) con el candado puesto y, si no salió, se devuelve. Si la ejecución
   se corta entre las dos cosas, el segundo aviso sale a los ESPERA_ROJO_SEG; nunca se pierde ni sale doble. */
function chicoVigia_() {
  if (!chicoOn_('red') && !chicoOn_('aviso')) return;
  try { chicoAtrasados_(); } catch (e) { console.error('chicoAtrasados_: ' + e); }
  if (PropertiesService.getScriptProperties().getProperty('CHICO_BUZON') === '1' && !chicoEspera_(function () {})) return;
  var vistos = {}; try { chicoPasada_(vistos); } finally { chicoRespaldo_(vistos); }
}
function chicoPasada_(vistos) {
  if (!chicoTocan_(chicoEsperaLeer_(), Date.now()).length) return;
  var mios = {}, inicio = Date.now();
  if (!chicoEspera_(function (E, ahora) { chicoTocan_(E, ahora).forEach(function (k) { E.e[k].t = ahora; mios[k] = Object.assign({}, E.e[k]); }); })) return;
  var fuera = [], guardar = [], luego = [], lista = [], otras = [];
  /* Primero lo urgente, luego quien todavía no tiene ningún aviso, luego las insistencias. */
  var orden = function (x) { return x.q ? 0 : x.a ? 2 : 1; }, n = 0;
  Object.keys(mios).sort(function (a, b) { return orden(mios[a]) - orden(mios[b]) || mios[a].e - mios[b].e; }).forEach(function (k) {
    if (Date.now() - inicio > 150000 || n >= CHICO_SUELTOS_ + CHICO_JUNTOS_N_) return luego.push(k);   // Hospitable lento o no caben más: el resto, en la próxima
    try { var m = chicoMirar_(k, mios[k]); if (m.que === 'avisar') { m.d.j = !!mios[k].j && !m.d.van; lista.push(m.d); if (!m.d.solo) n++; } else (m.que === 'fuera' ? fuera : m.que === 'otra' ? otras : guardar).push(k); } catch (e) { console.error('chicoMirar_: ' + e); luego.push(k); }
  });
  /* Seguridad y acceso salen siempre solos y ya; el tope es para lo demás. */
  var sueltos = [], juntos = [], ya = lista.filter(function (d) { return d.solo; }), resto = lista.filter(function (d) { return ya.indexOf(d) < 0; });
  var antes = 0, quedo = chicoEspera_(function (E, ahora) {
    var goteo = chicoGoteo_(E, ahora), libres = goteo ? 0 : Math.max(0, CHICO_SUELTOS_ - E.i.length); antes = E.g;
    sueltos = goteo ? resto.filter(function (d) { return d.j; }).slice(0, chicoCupo_(E, ahora)) : resto.slice(0, libres); juntos = resto.filter(function (d) { return sueltos.indexOf(d) < 0; });
    var tarde = goteo && ahora - chicoUltimo_(E) < CHICO_JUNTOS_MS_ ? juntos : juntos.slice(CHICO_JUNTOS_N_);   // siguen en la lista: salen en el próximo resumen
    tarde.forEach(function (d) { luego.push(d.conv); }); juntos = juntos.filter(function (d) { return tarde.indexOf(d) < 0; });
    sueltos.forEach(function () { E.i.push(ahora); }); if (juntos.length) E.g = ahora;
    fuera.forEach(function (k) { delete E.e[k]; }); luego.forEach(function (k) { if (E.e[k]) E.e[k].t = 0; });
    otras.forEach(function (k) { var x = E.e[k]; if (x && !x.f && x.l && x.o) E.e[k] = { e: x.o, a: 1, u: x.l, q: 1, h: 1 }; else if (x) x.t = 0; });   // otra ejecución lo cambió mientras se leía: se queda como está
    guardar.forEach(function (k) { var x = E.e[k]; if (x) { x.t = x.f = x.n = x.s = x.j = 0; x.v = ahora; } });
    ya.concat(sueltos, juntos).forEach(function (d) { E.e[d.conv] = { e: d.e, a: d.van + 1, u: ahora, q: d.solo, b: d.van && !d.solo ? 1 : 0, m: (E.e[d.conv] || {}).m || '', k: d.k > d.e ? d.k : 0, h: d.van ? (E.e[d.conv] || {}).h : 0 }; });
  }, 20000);
  if (!quedo) return;   // sin candado no se manda nada: las tomó esta ejecución y otra las retoma
  lista.forEach(function (d) { if (d.van && !d.solo) vistos[d.conv] = d; });
  var cache = iaCache_(); if (cache) fuera.forEach(function (k) { cache.put('chico_no_' + k, String(mios[k].e), 3600); });
  ya.concat(sueltos).map(function (d) { return [d]; }).concat(juntos.length ? chicoPorPermiso_(juntos) : []).forEach(function (ds) {
    /* También reserva los motivos: si el turno se reintenta en este mismo minuto, chicoAvisar_ no lo manda otra vez. Uno suelto
       lleva el texto entero, así que anota además sus mensajes: un ROJO posterior sobre ellos no repite el WhatsApp. */
    var puestos = ds.map(function (d) { var m = d.conocido ? chicoMotivos_(d.texto, d.sinIA).filter(function (k) { return CHICO_MOTIVOS_[k].avisa; }) : []; var ids = ds.length === 1 && d.conocido ? chicoIds_(d) : []; if (!m.length && ids.length) m = ['red']; return m.length ? (chicoReservar_(d.conv, m, ids, d.van ? chicoYa_(m) : []) || {}).nuevos || [] : []; });
    var salio = false; try { salio = chicoSinLeer_(ds); } catch (e) { console.error('chicoSinLeer_: ' + e); }
    if (salio) return;
    ds.forEach(function (d, i) { if (puestos[i].length) chicoSoltar_(d.conv, puestos[i]); });
    chicoEspera_(function (E) {   // no salió por ningún canal: vuelve a como estaba y la próxima vuelta lo prueba otra vez
      ds.forEach(function (d) { var x = mios[d.conv]; E.e[d.conv] = Object.assign({}, x, { t: 0, r: 1, e: d.e, a: d.van, u: d.van ? x.u : 0, b: d.van && !d.solo ? 1 : 0 }); });
      if (juntos.indexOf(ds[0]) >= 0) E.g = antes; else if (sueltos.indexOf(ds[0]) >= 0) E.i.pop();
    }, 20000);
  });
}
/* Los mensajes de la cola cuyo texto entero va en este aviso. */
function chicoIds_(d) {
  try {
    var plano = function (t) { return t.replace(/\s+/g, ' ').trim(); }, todo = plano(chicoJunta_(d.texto));
    return chicoFilasCola_().filter(function (f) { var t = plano(s_(f.v[C.texto])); return chicoConv_(f) === d.conv && new Date(f.v[C.recibido]).getTime() >= d.e - 1000 && t && todo.indexOf(t) >= 0; })
      .map(function (f) { return s_(f.v[C.message_id]) || 'fila' + f.fila; });
  } catch (e) { console.error('chicoIds_: ' + e); return []; }
}
/* El WhatsApp de respaldo: lo que sigue sin atender, junto: cada hora o cuando son 10 (lo urgente ya le llegó al momento, por
   chicoEscalar_). Antes de mandar mira otra vez cada caso: lo contestado no va. vistos: los que se acaban de leer. */
function chicoRespaldo_(vistos) {
  var E0 = chicoEsperaLeer_(), ks = Object.keys(E0.e).filter(function (k) { return E0.e[k].b; }), tel = CFG.WHATSAPP_RESPALDO;
  /* Una vez por hora o, si ya son 10, los grupos completos (el resto espera la hora). */
  var hace = Date.now() - E0.b, hora = hace >= CHICO_RESPALDO_MS_; if (!ks.length || !hora && (ks.length < CHICO_GRUPO_N_ || hace < CHICO_RESPALDO_OTRA_MS_)) return;
  if (ks.length > CHICO_GRUPO_N_) ks = ks.sort(function (a, b) { return E0.e[a].u - E0.e[b].u; }).slice(0, ks.length - ks.length % CHICO_GRUPO_N_);
  var ds = [], fuera = [], inicio = Date.now(), turno = tel ? deTurno_() : [];
  var todos = ks.length; ks = ks.filter(function (k) {
    if (Date.now() - inicio > 60000 || ds.length >= CHICO_JUNTOS_N_) return false;   // no caben más: el resto, en 5 min
    try {
      var d = vistos[k]; if (!d) { var m = chicoMirar_(k, E0.e[k], true); if (m.que === 'fuera') { fuera.push(k); return true; } d = m.d; }
      var ya = turno.some(function (p) { return privadoPuedeVer_(p, k) && fin8_(p.telefono) === fin8_(tel); });
      if (tel && d.van && !ya && privadoWa_(k, tel)) ds.push(d);
      return true;
    } catch (e) { console.error('chicoRespaldo_: ' + e); return false; }
  });
  if (!chicoEspera_(function (E, ahora) { if (ds.length) E.b = ks.length < todos ? ahora - CHICO_RESPALDO_MS_ + CHICO_RESPALDO_OTRA_MS_ : ahora; ks.forEach(function (k) { if (E.e[k]) E.e[k].b = 0; }); fuera.forEach(function (k) { if (E.e[k] && !E.e[k].f) delete E.e[k]; }); }) || !ds.length) return;
  var mal = []; chicoDeADiez_(ds.filter(function (d) { return d.conocido; }).concat(ds.filter(function (d) { return !d.conocido; }))).forEach(function (l) {
    var t = chicoTextoRed_(l), ok = false; try { ok = chicoSalioWa_(waEnviar_(tel, t.asunto + '\n\n' + t.texto)); } catch (e) { console.error('chicoRespaldo_: ' + e); }
    if (!ok) mal = mal.concat(l);
  });
  if (mal.length) chicoEspera_(function (E, ahora) { E.b = ahora - CHICO_RESPALDO_MS_ + CHICO_RESPALDO_OTRA_MS_; mal.forEach(function (d) { if (E.e[d.conv]) E.e[d.conv].b = 1; }); }, 20000);
}
/* Un aviso junto lleva solo conversaciones que pueden ver las MISMAS personas: el permiso se mira en cada una (privado.js),
   no en la primera. Las de sin reserva van sin nombre ni texto y se cuentan en el primer grupo. */
function chicoDeADiez_(ds) { var l = []; for (var i = 0; i < ds.length; i += CHICO_GRUPO_N_) l.push(ds.slice(i, i + CHICO_GRUPO_N_)); return l; }
function chicoPorPermiso_(ds) {
  var gente = (privadoMapas_().admins || []).concat(deTurno_()), g = {}, sin = ds.filter(function (d) { return !d.conocido; });
  ds.filter(function (d) { return d.conocido; }).forEach(function (d) { var k = gente.map(function (p) { return privadoPuedeVer_(p, d.conv) ? 1 : 0; }).join(''); (g[k] = g[k] || []).push(d); });
  var l = Object.keys(g).reduce(function (l, k) { return l.concat(chicoDeADiez_(g[k])); }, []); if (!l.length) return [sin];
  l[0] = l[0].concat(sin); return l;
}
/* Un aviso de una conversación o uno que junta varias. Quien escribió sin reserva sale siempre sin nombre ni texto: con la IA
   caída nadie revisó si es algo personal, y waCategoria_ lo da por «reserva». */
function chicoSinLeer_(ds) {
  var t = chicoTextoRed_(ds), d = ds[0], uno = ds.length === 1;
  return chicoEscalar_(t.asunto, t.texto, d.conv, { app: uno ? { propiedad: d.conocido ? d.prop : '' } : { varios: ds.length }, respaldo: uno && d.solo && !!d.van,
    caso: uno ? d.conv + ':' + d.e + ':' + d.van : 'varios:' + d.conv + ':' + d.e + ':' + ds.length + ':' + ds.reduce(function (n, x) { return n + x.van; }, 0) });
}
function chicoTextoRed_(ds) {
  var bor = chicoBorradores_(ds), tarde = ds.every(function (d) { return d.van; }) ? 'SIN ATENDER · ' : '';
  if (ds.length === 1) {
    var d = ds[0];
    if (!d.conocido && d.prom) return { asunto: tarde + 'Alma le dijo a alguien que el equipo le escribe', texto: 'Alma le dijo a alguien sin reserva que el equipo le escribe, y nadie del equipo le ha contestado.\n\nÁbrelo en el Hub: ' + chicoEnlace_(d.conv) };
    if (!d.conocido) return { asunto: tarde + 'Alma no pudo ' + (d.van && !d.sinIA ? 'contestar' : 'leer') + ' un mensaje', texto: 'Alguien sin reserva escribió y Alma no pudo ' + (d.van && !d.sinIA ? 'contestarle' : 'leerlo') + '.' + (d.van ? ' Nadie del equipo le ha contestado.' : '') + '\n\nÁbrelo en el Hub: ' + chicoEnlace_(d.conv) };
    var m = chicoMotivos_(d.texto, d.sinIA || d.van).filter(function (k) { return CHICO_MOTIVOS_[k].avisa; }), b = bor[d.conv] || null, t = d.solo && m.length ? chicoTextoRegla_(Object.assign({}, d, { bor: b }), m) :
      { asunto: (d.alma ? 'Un huésped necesita a una persona' : b ? (b.callado ? 'Alma no contestó este mensaje' : b.por ? 'La respuesta de Alma quedó retenida' : 'Alma no pudo revisar su respuesta') : 'Alma no pudo leer este mensaje') + (d.prop ? ' · ' + d.prop : ''), texto: 'Huésped: ' + d.quien + (d.prop ? '\nPropiedad: ' + d.prop : '') + (d.cod ? '\nCódigo: ' + d.cod : '') + '\n\nMensaje:\n' + chicoJunta_(d.texto) + (b ? chicoBorradorTexto_(b) : d.alma ? '' : '\n\nAlma no pudo leerlo ni contestar.') + chicoFin_(d.conv) };
    if (d.van) t = { asunto: 'SIN ATENDER · ' + t.asunto, texto: (d.prom ? 'Alma le dijo que el equipo le escribe y nadie le ha contestado.' : 'Ya se avisó y nadie del equipo le ha contestado.') + (d.alma && !d.prom ? ' Alma le escribió, pero esto lo tiene que ver una persona.' : '') + '\n\n' + t.texto };
    return t;
  }
  var si = ds.filter(function (d) { return d.conocido; }), no = ds.length - si.length, largo = si.length ? Math.max(160, Math.floor(3700 / si.length) - 155 - (Object.keys(bor).length ? 50 : 0)) : 0;   // cabe en los 4000 de WhatsApp
  return { asunto: tarde + (ds.every(function (d) { return (bor[d.conv] || {}).callado; }) ? 'Alma no contestó ' + ds.length + ' mensajes' : ds.every(function (d) { return (bor[d.conv] || {}).por; }) ? 'Alma dejó ' + ds.length + ' respuestas retenidas' : 'Alma no pudo leer ' + ds.length + ' conversaciones'), texto: si.map(function (d, i) {
    return (i + 1) + '. ' + (d.van ? 'Sin atender · ' : '') + (d.quien + (d.prop ? ' · ' + d.prop : '')).slice(0, 60) + '\n«' + chicoCorta_(d.texto.replace(/\s+/g, ' '), largo) + '»' + ((bor[d.conv] || {}).callado ? '\nAlma no contestó este mensaje.' : (bor[d.conv] || {}).hub ? '\nAlma dejó un borrador ' + (bor[d.conv].por ? 'que no pasó la revisión.' : 'sin revisar.') : '') + '\nContéstale tú: ' + chicoEnlace_(d.conv); }).join('\n\n') +
    (no ? (si.length ? '\n\nY ' : '') + no + (no > 1 ? ' personas sin reserva escribieron' : ' persona sin reserva escribió') + ': ábrelas en el Hub: ' + CFG.HUB_URL : '') };
}

/* ── Los puntos donde entra (Código.js). Ninguno puede tumbar el turno. ── */
var CHICO_TURNO_ = null;   // el turno que se está procesando
function chicoTurno_(grupo) {
  CHICO_TURNO_ = null;
  if (!chicoOn_('aviso') && !chicoOn_('red') && !chicoOn_('sombra')) return;
  var lider = grupo[grupo.length - 1];
  var T = CHICO_TURNO_ = { fila: lider.fila, texto: grupo.map(function (f) { return s_(f.v[C.texto]); }).join('\n'), ids: grupo.map(function (f) { return s_(f.v[C.message_id]) || 'fila' + f.fila; }), filas: grupo.map(function (f) { return [s_(f.v[C.message_id]) || 'fila' + f.fila, s_(f.v[C.texto]), new Date(f.v[C.recibido]).getTime() || 0]; }),
    desde: Math.min.apply(null, grupo.map(function (f) { return new Date(f.v[C.recibido]).getTime() || Date.now(); })),
    recibido: Math.max.apply(null, grupo.map(function (f) { return new Date(f.v[C.recibido]).getTime() || 0; })), t0: Date.now(), aviso: false };
  try {   // volvió a escribir y nadie le ha contestado desde el aviso: cuenta para el siguiente aviso
    var conv = chicoConv_(lider), x = conv ? chicoEsperaLeer_().e[conv] : null;
    if (x && x.a && T.recibido > Math.max(x.u, x.w || 0)) chicoEspera_(function (E) { if (E.e[conv]) E.e[conv].w = T.recibido; });
  } catch (e) { console.error('chicoTurno_: ' + e); }
}
function chicoDatos_(ctx, T, sinIA) { return { conv: ctx.resId, texto: ctx.texto, ids: T.ids, filas: T.filas, huesped: ctx.huesped, propiedad: ctx.propiedad, apartamento: ctx.apartamento, codigo: ctx.codigo, modo: ctx.modo, sinIA: sinIA, escribio: T.desde }; }
/* Antes de aplazar el turno porque el equipo está gestionando: lo que no puede esperar avisa ya (con la IA caída, aunque
   CHICO_AVISO esté apagado); lo demás, con la IA caída, queda en la red y avisa si el equipo no contesta ESE mensaje. */
function chicoEquipo_(ctx) {
  var T = CHICO_TURNO_; if (!T) return;
  try {
    var caida = chicoOn_('red') && chicoSinCabeza_(); if (!caida && !chicoOn_('aviso')) return;
    if (chicoUrge_(ctx.texto, '', caida)) { T.aviso = chicoAvisar_(chicoDatos_(ctx, T, caida)); if (T.aviso) return; }
    if (caida && ctx.modo !== 'SOMBRA') chicoNoLeyo_(String(ctx.resId), T.desde, { s: 1, q: chicoUrge_(ctx.texto, String(ctx.resId), true) ? 1 : 0, y: chicoUrgeCuando_(T.filas) });
  } catch (e) { console.error('chicoEquipo_: ' + e); }
}
/* Justo antes de clasificar_: con la IA sana solo seguridad y acceso (CHICO_YA_); lo demás espera a la IA y avisa si falla. */
function chicoAntes_(ctx) {
  var T = CHICO_TURNO_; if (!T) return;
  T.tCtx = Date.now(); if (s_(ctx.texto)) T.texto = ctx.texto;   // lo que de verdad escribió (una fila reactivada a mano no lo trae)
  if (chicoOn_('aviso')) { try { ctx.chicoAviso = T.aviso = chicoAvisar_(chicoDatos_(ctx, T, chicoOn_('red') && chicoSinCabeza_())); } catch (e) { console.error('chicoAvisar_: ' + e); } }
  /* Con CHICO_AVISO apagado también: si todo este turno ya avisó cuando la IA falló, el ROJO de ahora no lo repite. */
  if (!T.aviso && chicoOn_('red')) { try { ctx.chicoAviso = T.aviso = chicoTurnoAvisado_(String(ctx.resId), T.ids); } catch (e) { console.error('chicoTurnoAvisado_: ' + e); } }
  if (chicoOn_('sombra')) { try { T.canal = String(ctx.canal || ''); T.dice = chicoDecidir_(ctx); } catch (e) { console.error('chicoDecidir_: ' + e); } }
  /* El cerebro chico en la nube mira lo mismo, fuera del turno : aquí solo se aparta su entrada limpia (chiconube.js). Decisión 178 (docs/decisiones/178-cerebro-chico-en-la-nube.md) */
  if (T.dice && typeof chicoNubeOn_ === 'function' && chicoNubeOn_()) { try { T.nube = chicoNubeEntrada_(ctx); } catch (e) { console.error('chicoNubeEntrada_: ' + e); } }
  T.tIA = Date.now();
}
/* Justo después de clasificar_. */
function chicoDespues_(nivel) { if (CHICO_TURNO_) { CHICO_TURNO_.nivel = String(nivel || ''); CHICO_TURNO_.tCls = Date.now(); } }
/* claude_ no trajo nada en este turno (límite, saldo, 5xx, tiempo o respuesta vacía). */
function chicoSinIA_() { if (CHICO_TURNO_) CHICO_TURNO_.sinIA = true; }
/* reintentar_ con un turno sin contestar. Con la IA caída, lo que las reglas reconocen avisa al primer fallo, aunque el turno no
   haya llegado a leer la reserva; con la IA sana (Hospitable falló un momento), solo seguridad y acceso. Lo demás, a la red. */
function chicoEnFallo_(f, estadoBase, sinOtro) {
  if (!chicoOn_('red') || /^esperando_/.test(String(estadoBase || ''))) return;   // esperando_*: ese caso ya se le avisó a una persona o ya tiene respuesta
  try {
    var T = CHICO_TURNO_ && CHICO_TURNO_.fila === f.fila ? CHICO_TURNO_ : null, conv = chicoConv_(f); if (!conv) return;
    if (T) T.fallo = true;
    var ct = leerControl_(); if (!chicoPermite_(ct, conv)) return;   // modo prueba: el resto va en SOMBRA
    var escribio = T ? T.desde : new Date(f.v[C.recibido]).getTime();
    var caida = !!(T && T.sinIA) || chicoSinCabeza_(), texto = T ? T.texto : s_(f.v[C.texto]), urge = chicoUrge_(texto, conv, caida);
    var filas = T ? T.filas : [[s_(f.v[C.message_id]) || 'fila' + f.fila, s_(f.v[C.texto]), escribio]], solas = caida ? chicoYa_(chicoMotivos_(filas.map(function (x) { return x[1]; }).join('\n'), true)) : [];
    var ya = chicoAvisar_({ filas: filas, conv: conv, texto: texto, ids: T ? T.ids : [s_(f.v[C.message_id]) || 'fila' + f.fila], huesped: s_(f.v[C.huesped]), modo: ct.modo, sinIA: caida, escribio: escribio, bor: chicoBorradorFila_(f.v, true) });
    if (ya) { if (T) T.aviso = true; return; }
    chicoNoLeyo_(conv, escribio, { n: urge ? 2 : Number(f.v[C.intentos] || 0) + 1, s: sinOtro ? 1 : 0, q: urge ? 1 : 0, y: caida ? chicoUrgeCuando_(filas) : 0,
      z: Number(f.v[C.intentos] || 0) || chicoHuesped_(conv) ? '' : solas.map(function (k) { return CHICO_YA_.indexOf(k); }).join('') });   // z: quien no tiene reserva no pasa por chicoAvisar_
  } catch (e) { console.error('chicoEnFallo_: ' + e); }
}
/* ¿La red ya lleva esta conversación? Entonces el correo «ALMA · error» sobra. Se mira antes de chicoEnFallo_ (que la apunta). Lo
   que la red no va a avisar (no es de un huésped o está apagada a mano), o avisa más despacio (ya van tres), conserva su correo. */
function chicoSigue_(f) {
  try {
    var conv = chicoConv_(f), x = conv ? chicoEsperaLeer_().e[conv] : null; if (!x) return false;
    return x.a ? x.a < CHICO_AVISOS_MAX_ : !!(x.f && chicoAtiende_(conv) && autoConv_(conv).estado !== 'off');
  } catch (e) { console.error('chicoSigue_: ' + e); return false; }
}
/* El revisor leyó el borrador y lo rechazó dos veces (procesarTurno_): entra a la red para que avise ya (n: 2) e insista si nadie
   contesta. Lo urgente que todavía no avisó sale primero por las reglas (chicoAvisar_), como en chicoEnFallo_. Si la conversación ya
   tenía su aviso y nadie contestó, no sale otro: cuenta para el siguiente. De quien escribe sin reserva la red no dice
   nada de lo escrito, así que el primer aviso es el de siempre (avisar) y ella solo insiste. → false: la red no lo atiende (apagada,
   privada, un «gracias») y avisa quien llama. Decisión 177 (docs/decisiones/177-sin-revision-no-sale.md). */
function chicoRetenido_(f, ctx, avisar) {
  try {
    var conv = chicoConv_(f), T = CHICO_TURNO_ && CHICO_TURNO_.fila === f.fila ? CHICO_TURNO_ : null, texto = String(ctx.texto || '');
    if (!conv || !chicoOn_('red') || !chicoPermite_(leerControl_(), conv) || autoConv_(conv).estado === 'off') return false;
    if (!(ctx.fotos || []).length && chicoInocente_(texto.split('\n').filter(function (x) { return x.trim(); }))) return false;
    var h = chicoAtiende_(conv); if (!h) return false;
    var escribio = T ? T.desde : new Date(f.v[C.recibido]).getTime(), id = s_(f.v[C.message_id]) || 'fila' + f.fila, filas = T ? T.filas : [[id, texto, escribio]];
    var caida = !!(T && T.sinIA) || chicoSinCabeza_(), q = chicoUrge_(texto, conv, caida) ? 1 : 0, x = chicoEsperaLeer_().e[conv];
    var solas = chicoYa_(chicoMotivos_(filas.map(function (y) { return y[1]; }).join('\n'), caida));
    if (h.conocido && chicoAvisar_({ filas: filas, conv: conv, texto: texto, ids: T ? T.ids : [id], huesped: ctx.huesped, propiedad: ctx.propiedad, apartamento: ctx.apartamento, codigo: ctx.codigo, modo: ctx.modo, sinIA: caida, escribio: escribio, bor: chicoBorradorFila_(f.v, true) })) { if (T) T.aviso = true; }
    else if (h.conocido || (x && x.a)) chicoNoLeyo_(conv, escribio, { n: 2, s: 1, q: q, j: 1, z: h.conocido ? '' : solas.map(function (k) { return CHICO_YA_.indexOf(k); }).join('') });   // z: sin reserva, lo urgente nuevo es un caso nuevo
    else { chicoAvisado_(conv, escribio, q); avisar(); }
    if (T) T.fallo = true;   // chicoCierreRed_ no lo saca de la lista
    return true;
  } catch (e) { console.error('chicoRetenido_: ' + e); return false; }
}
/* Cómo terminó el turno: lo que se cerró sin contestar por culpa de la IA y no se reintenta entra a la red; lo que Alma atendió
   sale de ella. Un caso de seguridad o acceso se queda hasta que conteste el equipo, salvo que un ROJO ya lo siga (verificarRojo_). */
function chicoCierreRed_(T, lider) {
  if (T.fallo || (!chicoOn_('red') && !chicoOn_('aviso'))) return;
  try {
    var estado = s_(lider.v[C.estado]), nota = s_(lider.v[C.nota]), consulta = !s_(lider.v[C.reservation_id]), conv = chicoConv_(lider);
    var perdido = (consulta && estado === 'omitido' && (T.sinIA || nota === 'inquiry sin conversación')) || (estado === 'borrador' && T.sinIA && /retenido por QA/.test(nota));
    if (perdido) return chicoEnFallo_(lider, '', true);
    if (estado === 'pendiente') return;
    var x = chicoEsperaLeer_().e[conv]; if (!x) return;
    if (estado !== 'esperando_rojo' && (x.q || (x.a && /^(borrador|escalado)$/.test(estado)))) {
      /* Lo que Alma ya atendió no cuenta como «volvió a escribir»: una charla normal no insiste. Si lo que dijo es urgente por
         sí solo («sigo sin poder entrar»), sí cuenta (p: cuándo), aunque Alma le haya contestado y luego diga otra cosa. */
      if (x.a && x.w && !/^(borrador|escalado|error)$/.test(estado)) {
        var sola = chicoUrgeCuando_(T.filas);
        chicoEspera_(function (E) { var y = E.e[conv]; if (!y || !y.a) return; y.p = Math.max(y.p || 0, sola); y.w = y.p; });
      }
      return;
    }
    chicoResuelto_(conv);
  } catch (e) { console.error('chicoCierreRed_: ' + e); }
}
/* avisarRojo_: si todo este turno ya avisó (y un canal lo confirmó), el ROJO no repite el WhatsApp ni la nota en la app. El push
   general y el correo de alertas salen como siempre, y el caso se abre con sus opciones. → true si ya quedó atendido aquí. */
function chicoRojoYa_(ctx, asunto, texto, seguimiento) {
  if (!ctx || !ctx.chicoAviso || seguimiento) return false;   // un seguimiento ya es solo el push: sale igual
  var conv = String(ctx.resId || '');
  try { decisionCrear_(ctx, ctx.escalar ? 'escalado' : 'rojo', ctx.motivoEscalar || ctx.razon || ''); } catch (e) { console.error('chicoRojoYa_: ' + e); }
  chicoRojoAnotar_(ctx);
  notificar_('', asunto, texto, conv);
  pushA_(null, asunto, texto, '', { origen: 'rojo', nivel: 1, conv: conv });
  return true;
}
/* Un ROJO que avisó por su camino: el mismo motivo no vuelve a avisar por este en 2 h, y lo siguiente que escriba es urgente. */
function chicoRojoAnotar_(ctx) {
  if ((!chicoOn_('aviso') && !chicoOn_('red')) || !ctx || !ctx.resId) return;
  try {
    var conv = String(ctx.resId), ids = CHICO_TURNO_ ? CHICO_TURNO_.ids : [], m = chicoProblemas_(ctx.texto);
    if (m.length) chicoReservar_(conv, m, ids);
    conCandado_(function () { var c = chicoCasoLeer_(conv); c.rojo = { t: Date.now(), ids: ids.slice(-10), h: chicoHasta_() }; vSet_('chico_' + conv, JSON.stringify(c)); }, { espera: 5000, ocupado: null });
  } catch (e) { console.error('chicoRojoAnotar_: ' + e); }
}

/* ── La sombra ── una fila por turno que llegó a clasificarse, sin nada del huésped. */
var CHICO_SOMBRA_TAB_ = 'ALMA_CHICO_SOMBRA', CHICO_SOMBRA_MAX_ = 4000;
var CHICO_SOMBRA_CAB_ = ['fecha', 'canal', 'tema', 'haria', 'motivo', 'nivel', 'estado', 'aviso', 'espera_s', 'contexto_ms', 'reglas_ms', 'ia_ms', 'resto_ms'];
function chicoCierre_(lider) {
  var T = CHICO_TURNO_; if (T) chicoCierreRed_(T, lider);
  CHICO_TURNO_ = null;
  if (!T || !T.dice || !chicoOn_('sombra')) return;
  try {
    var estado = s_(lider.v[C.estado]); if (estado === 'pendiente') return;   // se va a reintentar: cuenta una vez, al terminar
    var fin = Date.now(), sh = hojaCrear_(CHICO_SOMBRA_TAB_, CHICO_SOMBRA_CAB_), sube = T.dice.tema === 'sube';
    sh.appendRow([new Date(fin).toISOString(), T.canal, sube ? '' : T.dice.tema, sube ? 'sube' : 'contesta', T.dice.motivo, T.nivel || '', estado, T.aviso ? 1 : '',
      T.recibido ? Math.max(0, Math.round((T.t0 - T.recibido) / 1000)) : '', T.tCtx - T.t0, T.tIA - T.tCtx, T.tCls ? T.tCls - T.tIA : '', fin - (T.tCls || T.tIA)]);
    if (sh.getLastRow() > CHICO_SOMBRA_MAX_) sh.deleteRows(2, 1000);
  } catch (e) { console.error('chicoCierre_: ' + e); }
  if (T.nube) chicoNubeEncolar_({ t: Date.now(), canal: T.canal, reglas: T.dice.tema === 'sube' ? 'sube' : T.dice.tema, nivel: T.nivel || '', estado: s_(lider.v[C.estado]), en: T.nube });   // Decisión 178 (docs/decisiones/178-cerebro-chico-en-la-nube.md)
}
/* Robot chico_sombra { dias?: 7 }: solo lectura y solo números. */
function chicoSombraRobot_(body) {
  var dias = Math.min(60, Math.max(1, Number(body && body.dias) || 7)), sh = ssAlma_().getSheetByName(CHICO_SOMBRA_TAB_), n = sh ? sh.getLastRow() : 0;
  var out = { ok: true, dias: dias, aviso_encendido: chicoOn_('aviso'), sombra_encendida: chicoOn_('sombra'), turnos: 0, contestaria: 0, subiria: 0, avisos: 0,
    por_tema: {}, por_motivo: {}, nivel_si_contesta: {}, nivel_si_sube: {}, por_canal: {}, tiempos: {} };
  if (typeof chicoNubeResumen_ === 'function') { try { out.nube = chicoNubeResumen_(Date.now() - dias * 86400000); } catch (e) { out.nube = { error: String(e).slice(0, 120) }; } }   // el cerebro chico en la nube (chiconube.js). Decisión 178 (docs/decisiones/178-cerebro-chico-en-la-nube.md)
  if (n < 2) return out;
  var lim = Date.now() - dias * 86400000, k = {}; CHICO_SOMBRA_CAB_.forEach(function (c, i) { k[c] = i; });
  var F = sh.getRange(2, 1, n - 1, CHICO_SOMBRA_CAB_.length).getValues().filter(function (v) { return new Date(v[k.fecha]).getTime() >= lim; });
  var mas = function (o, x) { x = String(x || 'sin dato'); o[x] = (o[x] || 0) + 1; };
  F.forEach(function (v) {
    var c = v[k.haria] === 'contesta'; out.turnos++; out[c ? 'contestaria' : 'subiria']++; if (Number(v[k.aviso]) === 1) out.avisos++;
    mas(c ? out.por_tema : out.por_motivo, c ? v[k.tema] : v[k.motivo]); mas(c ? out.nivel_si_contesta : out.nivel_si_sube, v[k.nivel]); mas(out.por_canal, v[k.canal]);
  });
  ['espera_s', 'contexto_ms', 'reglas_ms', 'ia_ms', 'resto_ms'].forEach(function (c) {
    var l = F.map(function (v) { return v[k[c]]; }).filter(function (x) { return x !== '' && !isNaN(Number(x)); }).map(Number).sort(function (a, b) { return a - b; });
    if (l.length) out.tiempos[c] = { mitad: l[Math.floor((l.length - 1) / 2)], casi_todos: l[Math.ceil(l.length * 0.9) - 1] };
  });
  return out;
}

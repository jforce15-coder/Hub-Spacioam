/* ═══ AVISO SIN IA Y AGENTE CHICO (Juan, 23-dic-2026) ══════════════════════════════════════════════════════════════════
   Qué pasaba: cuando la IA se cae o llega a su límite, clasificar_ devuelve AMARILLO por defecto. Una queja o una urgencia
   dejaba de verse como tal, el turno se reintentaba tres veces y solo salía un correo de error: nadie se enteraba.
   Dos partes, cada una con su interruptor (Ajustes › Llaves: 1 enciende, 0 apaga), apagadas de fábrica:

   1. CHICO_AVISO = 1 · el Aviso sin IA. Reglas fijas (chicoProblemas_) leen lo que escribió el huésped ANTES de
      clasificar_ y también al primer fallo de reintentar_. Si ven una queja o una urgencia, avisan a quien está de turno por
      escalar_ (push, correo y WhatsApp) y al principal en su app, como un ROJO. Una vez por conversación y motivo cada
      CHICO_CASO_MS_. Al huésped no se le manda nada desde aquí. Lo que ese mismo turno iba a avisar después no se repite
      (chicoRojoYa_).
      Las reglas no entienden todo, así que con la IA caída no son la red: TODO lo que Alma no pudo leer y sigue sin respuesta
      en el segundo intento, o a los CHICO_ESPERA_MS_, avisa a una persona con su texto (chicoVigia_, cada minuto). Solo se
      queda callado un mensaje que entero es un gracias, un ok, un saludo o un emoji amable (chicoInocente_).
   2. CHICO_SOMBRA = 1 · el agente chico mirando. En cada turno anota qué tema habría contestado o si habría subido a una
      persona, el nivel que dio la IA de hoy y cuánto tardó cada tramo. No llama a la IA, no manda nada y no guarda textos,
      nombres, códigos ni la conversación (ALMA_CHICO_SOMBRA). Robot chico_sombra { dias }: el resumen, solo lectura.

   El contrato del agente chico: recibe { canal, pregunta, idioma, temas, datos } (datos dice qué existe, nunca su valor) y
   devuelve { tema, motivo }, con tema de la lista o «sube». chicoValidar_ rechaza todo lo demás. Nunca devuelve texto para
   el huésped: ese lo escribe el código con la ficha.
   Decisión 172 (docs/decisiones/172-una-queja-avisa-sin-ia.md). Prueba: .github/agente-chico.js. */

var CHICO_CASO_MS_ = 2 * 3600000;   // el mismo motivo en la misma conversación no vuelve a avisar en 2 h (como codigoaviso.js)
var CHICO_TEMAS_ = ['direccion', 'wifi', 'parqueo', 'piso', 'registro', 'despedida'];
var CHICO_IDIOMAS_ = ['es', 'en', 'pt'];
/* Por qué sube. avisa: además de subir, es queja o urgencia y llama a una persona ya. En orden de gravedad. */
var CHICO_MOTIVOS_ = {
  seguridad: { avisa: true, dice: 'seguridad o salud' },
  no_entra: { avisa: true, dice: 'no puede entrar' },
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
    try { var p = PropertiesService.getScriptProperties(); CHICO_FLAGS_ = { aviso: p.getProperty('CHICO_AVISO') === '1', sombra: p.getProperty('CHICO_SOMBRA') === '1' }; } catch (e) { console.error('chicoOn_: ' + e); }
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
  { m: 'seguridad', afirma: 1, rx: /\b((es|tengo|tenemos|hay|this is|it's|have|e|temos|tenho) (una|an|uma)? ?(emergencia|emergency))\b/ },
  { m: 'seguridad', rx: /\b(me cai|se cayo (mi|una persona|un nino)|(esta|estoy|estamos|is|am|i'm) (herid[oa]|sangrando|injured|bleeding|ferid[oa])|got (hurt|injured|electrocuted)|me (corte|queme|electrocute)|se desmayo|fainted|desmaiou|dio (un )?toque|descarga electrica|electric shock|no (me|nos) siento segur[oa]|no nos sentimos segur[oa]s|don't feel safe|do not feel safe|nao me sinto segur[oa])\b/ },
  { m: 'seguridad', rx: /\b((not|isn't|doesn't feel|don't feel) safe|no es segur[oa]|nao e segur[oa]|(alguien|un hombre|um homem|alguem|a man|somebody|someone) (\w+ ){0,3}(tratando de|intentando|tentando|trying to) (\w+ )?(entrar|abrir|enter|open|break|come|get))\b/, sinPregunta: 1 },
  /* No puede entrar */
  { m: 'no_entra', rx: /\b(llave|chapa|cerradura|puerta|key|lock|door|keypad|smart lock|chave|fechadura|porta) (\w+ ){0,2}(se (trabo|atoro|atasco|rompio|quebro|cerro)|jammed|stuck|broke|broken|is dead|has no battery|no tiene bateria|sin bateria|emperrou|quebrou|travou)\b|\bse (me |nos )?(trabo|atoro|atasco|rompio|quebro) (la|el) (llave|chapa|cerradura|puerta)\b/, fuera: /ducha|shower|refri|fridge|horno|oven|closet|armario/ },
  { m: 'no_entra', rx: /\bno (lo |la )?(puedo|podemos|pude|pudimos|logro|logramos|logre|consigo|conseguimos|(me|nos) deja[n]?) (entrar|ingresar|abrir|pasar|subir|acceder)\b|\bsin poder (entrar|subir|ingresar|abrir)\b/, fuera: /enlace|link|formulario|form\b|registro|hola\.|pagina|web|mapa|archivo|pdf|foto|mensaje|antes de|mas temprano|ventana|piscina|gimnasio|lata|botella/ },
  { m: 'no_entra', rx: /\b(codigo|clave|contrasena|pin|llave|tarjeta|puerta|cerradura|chapa|teclado|porton) (de la (puerta|entrada) |del (edificio|apartamento|elevador|ascensor) )?(ya )?no (me |nos )?(sirve|funciona|abre|jala|agarra|responde|entra|pasa)\b/, fuera: /wi-?fi|internet|\b(pago|pagar|pagina|banco|credito)\b/ },
  { m: 'no_entra', rx: /\bno (me |nos )?(sirve|funciona|abre|agarra|jala) (el |la )?(codigo|clave|pin|llave|tarjeta|puerta|cerradura|chapa|teclado|porton)\b/, fuera: /wi-?fi|internet/ },
  { m: 'no_entra', rx: /\b(encerrad[oa]s?|atrapad[oa]s?|nos quedamos (afuera|fuera)|me quede (afuera|fuera)|locked (out|in)|stuck (outside|inside|in the (elevator|lift|lobby))|trancad[oa]s? (do lado de )?(fora|dentro)|pres[oa]s? (no elevador|do lado de fora|la fora))\b/ },
  { m: 'no_entra', rx: /\b((edificio|recepcion|porteria|guardia|seguridad) no (\w+ )?(tiene|tienen|encuentra|encuentran|aparece) (mi|nuestra|la) (reserva|registro)|no (aparezco|aparecemos|estoy|estamos) en la lista|(not|isn't) on the list|(reception|front desk|guard|security) (doesn't|does not|can't) (have|find) (my|our|the) (reservation|booking|name))\b/ },
  { m: 'no_entra', rx: /\b(can't|cant|cannot|can not|couldn't|could not|unable to|not able to) (get in(?! touch)(?!to)|get inside|get into|enter|access|open|unlock)\b/, fuera: /\b(link|form|page|website|email|map|file|pdf|message|window|bottle|before|earlier|early|pool|gym|app)\b/ },
  { m: 'no_entra', rx: /\b(code|key|keys|card|door|lock|keypad|gate|pin) (is |are |does |do |did |will |has )?(not|isn't|aren't|doesn't|dont|doesnt|don't|didn't|won't|wont|never) (\w+ )?(work|working|worked|open|opening|unlock|unlocking)\b/, fuera: /wi-?fi|internet/ },
  { m: 'no_entra', rx: /\b(won't|wont|will not|doesn't|didn't|not) (let|letting) (me|us) (in|through|enter|up)\b/ },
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
/* Los motivos de queja o urgencia que trae el texto, del más grave al menos. [] si no hay. */
function chicoProblemas_(texto) {
  var partes = chicoPartes_(texto).filter(function (p) { return !CHICO_SUPONE_RX_.test(p.t); }), vistos = {};
  CHICO_REGLAS_.forEach(function (r) { if (!vistos[r.m] && partes.some(function (p) { return chicoReglaVe_(r, p); })) vistos[r.m] = 1; });
  return Object.keys(CHICO_MOTIVOS_).filter(function (k) { return vistos[k]; });
}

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
/* Reserva los motivos con el candado, antes de mandar nada. → { nuevos, delTurno }: delTurno = este mismo mensaje ya avisó. */
function chicoReservar_(conv, motivos, ids) {
  var fn = function () {
    var c = chicoCasoLeer_(conv), ahora = Date.now(), vivo = function (k) { return c[k] && ahora - c[k].t < CHICO_CASO_MS_; };
    var mio = function (k) { return !!c[k] && (c[k].ids || []).some(function (x) { return ids.indexOf(x) >= 0; }); };
    var delTurno = motivos.some(mio), nuevos = motivos.filter(function (k) { return !vivo(k) && !mio(k); });
    if (nuevos.length) {
      Object.keys(c).forEach(function (k) { if (!vivo(k) && !mio(k)) delete c[k]; });
      nuevos.forEach(function (k) { c[k] = { t: ahora, ids: ids.slice(-10) }; });
      vSet_('chico_' + conv, JSON.stringify(c));
    }
    return { nuevos: nuevos, delTurno: delTurno };
  };
  /* Con el candado ocupado se avisa igual: una urgencia repetida es mejor que una perdida. */
  return conCandado_(fn, { espera: 5000, ocupado: function () { console.warn('chicoReservar_: candado ocupado'); return { nuevos: motivos, delTurno: false }; } });
}
function chicoSoltar_(conv, motivos) {
  conCandado_(function () { var c = chicoCasoLeer_(conv); motivos.forEach(function (k) { delete c[k]; }); vSet_('chico_' + conv, JSON.stringify(c)); }, { espera: 5000, ocupado: null });
}
/* Push, correo y WhatsApp a quien está de turno (escalar_) y, al principal, en su app (nivel 1), igual que en un ROJO
   (avisarRojo_): con él WhatsApp es solo conversación. → false si no salió nada. */
function chicoEscalar_(asunto, texto, conv, app) {
  try { escalar_(asunto, texto, { conv: conv }); }
  catch (e) {
    console.error('chicoEscalar_ escalar_: ' + e);
    try { notificar_(CFG.WHATSAPP_NOCTURNO, asunto, texto, conv); } catch (e2) { console.error('chicoEscalar_ notificar_: ' + e2); return false; }
  }
  try { var jefe = chatPrincipal_(); if (jefe) avisoPoner_(jefe, 'huesped_espera', Object.assign({ escalado: true }, app), '', { nivel: 1, conv: conv }); } catch (e) { console.error('chicoEscalar_ app: ' + e); }
  return true;
}
/* d: { conv, texto, ids, huesped, propiedad, apartamento, codigo, modo }. → true si este turno ya tiene su aviso. */
function chicoAvisar_(d) {
  if (!chicoOn_('aviso')) return false;
  var conv = String((d && d.conv) || ''), motivos = conv ? chicoProblemas_(d.texto).filter(function (k) { return CHICO_MOTIVOS_[k].avisa; }) : [];
  if (!motivos.length || d.modo === 'SOMBRA') return false;   // en SOMBRA Alma no avisa a nadie, tampoco un ROJO (manejarRojo_)
  var h = chicoHuesped_(conv); if (!h) return false;
  var r = chicoReservar_(conv, motivos, (d.ids || []).map(String).filter(Boolean));
  if (!r.nuevos.length) return r.delTurno;
  var prop = s_(d.propiedad) || s_(h.fila.propiedad), cod = s_(d.codigo) || s_(h.fila.codigo), quien = s_(d.huesped) || s_(h.fila.huesped);
  var asunto = '🔴 ALMA · un huésped necesita a una persona' + (prop ? ' · ' + prop : '');
  var texto = 'Huésped: ' + (quien || 'sin nombre') + (prop ? '\nPropiedad: ' + prop + (d.apartamento ? ' (' + d.apartamento + ')' : '') : '') + (cod ? '\nCódigo: ' + cod : '') +
    '\nMotivo: ' + motivos.map(function (k) { return CHICO_MOTIVOS_[k].dice; }).join(' · ') + '\n\nMensaje:\n' + String(d.texto || '').slice(0, 1500) +
    '\n\nEste aviso sale al llegar el mensaje, antes de que Alma conteste.';
  if (!chicoEscalar_(asunto, texto, conv, { propiedad: prop })) { chicoSoltar_(conv, r.nuevos); return false; }   // no salió nada: el siguiente intento avisa
  return true;
}

/* ── La red: lo que Alma no pudo leer ──
   Da igual por qué falló: el límite de la cuenta, el saldo, un 5xx, el tiempo o una respuesta vacía llegan aquí como un turno
   sin contestar. La cola de huéspedes NO espera a la fecha de regreso del límite (esa es IA_COLA, los pedidos del chat): se
   reintenta al minuto. Las consultas sin reserva no se reintentan, y por eso esta lista tiene su propio reloj. */
var CHICO_ESPERA_MS_ = 5 * 60000;     // sin respuesta desde que escribió: avisa aunque no haya segundo intento
var CHICO_SEGUNDO_MS_ = 90000;        // pero si acaba de fallar por primera vez, se deja pasar su segundo intento
var CHICO_TOMADO_MS_ = 7 * 60000;     // lo tomó una ejecución que se cortó: otra lo retoma (duran 6 min como mucho)
var CHICO_JUNTOS_MS_ = 10 * 60000, CHICO_SUELTOS_ = 3;   // hasta 3 avisos sueltos cada 10 min; del cuarto en adelante, uno que los junta
var CHICO_LISTA_MAX_ = 70;            // lo que cabe holgado en una propiedad; más que eso sale ya, junto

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

/* CHICO_ESPERA: { e: { conversación: [escribió, primer fallo, intentos, sin otro intento, tomado] }, i: [avisos sueltos], g: último junto }. Sin textos. */
function chicoEsperaLeer_() {
  var E = null; try { E = JSON.parse(PropertiesService.getScriptProperties().getProperty('CHICO_ESPERA') || 'null'); } catch (e) {}
  E = E || {}; return { e: E.e || {}, i: E.i || [], g: E.g || 0 };
}
/* Con el candado ocupado, anotar se hace igual (perder una espera es peor); tomar para avisar no (soloConCandado). */
function chicoEspera_(fn, soloConCandado) {
  var hacer = function () {
    var E = chicoEsperaLeer_(), ahora = Date.now(); fn(E, ahora);
    E.i = E.i.filter(function (t) { return ahora - t < CHICO_JUNTOS_MS_; });
    PropertiesService.getScriptProperties().setProperty('CHICO_ESPERA', JSON.stringify(E)); return true;
  };
  return conCandado_(hacer, { espera: 5000, ocupado: soloConCandado ? false : hacer });
}
function chicoNoLeyo_(conv, escribio, intentos, sinOtro) {
  chicoEspera_(function (E, ahora) {
    var x = E.e[conv] || [escribio || ahora, ahora, 0, 0, 0];
    E.e[conv] = [x[0], x[1], Math.max(x[2], intentos), sinOtro || x[3] ? 1 : 0, x[4]];
    if (Object.keys(E.e).length >= CHICO_LISTA_MAX_) E.g = 0;
  });
}
function chicoResuelto_(conv) { if (conv && chicoEsperaLeer_().e[conv]) chicoEspera_(function (E) { delete E.e[conv]; }); }
function chicoConv_(f) { var c = s_(f.v[C.conversation_id]); return s_(f.v[C.reservation_id]) || (c ? 'inq:' + c.replace(/^inq:/, '') : ''); }

/* ¿Alma la iba a contestar? El mismo criterio de privado.js (fuera lo privado, la familia, el equipo y los contactos con ficha);
   un WhatsApp sin reserva entra, salvo que el router ya lo hubiera puesto en otra ruta. */
function chicoAtiende_(conv) {
  var m = privadoMapas_(), fila = privadoInbox_(m)[conv] || {}, red = /^(wa|ig|fb):/.test(conv);
  if (red) { var ruta = vGet_('waruta_' + fin8_(conv.slice(3))); if (ruta && ruta !== 'huesped' && !fila.codigo && !fila.checkin) return null; }
  if (!privadoEsHuesped_(m, conv, red ? Object.assign({}, fila, { tipo: 'huesped' }) : fila)) return null;
  return { fila: fila, conocido: !red || !!(fila.codigo || fila.checkin) };
}
/* Lo que se avisa de una espera, o null si ya no hace falta (contestada, inocente, ya avisada, apagada a mano o no es de un huésped). */
function chicoMirar_(conv, x) {
  var h = chicoAtiende_(conv); if (!h || autoConv_(conv).estado === 'off') return null;
  var ms = function (m) { return new Date(m.created).getTime() || 0; }, sale = function (m) { return m.tipo !== 'guest'; };
  var r = {}, hilo = [], msgs = null, salio = 0;
  try { r = hiloConv_(conv); } catch (e) { console.error('chicoMirar_ hilo: ' + e); }
  if (r.code === 200) hilo = r.hilo || [];
  if (hilo.length) {
    var tp = turnoPendiente_(hilo); salio = Math.max.apply(null, [0].concat(hilo.filter(function (m) { return sale(m) && !m.auto; }).map(ms)));
    if (tp.pendiente) { msgs = tp.turno.filter(function (m) { return ms(m) >= x[0] - 120000; }); if (!msgs.length) msgs = tp.turno; }
    else if (hilo.some(function (m) { return sale(m) && ms(m) > x[0]; })) return null;
  }
  if (!msgs) msgs = chicoDeLaCola_(conv, x[0]);   // el hilo no se pudo leer o todavía no trae su mensaje
  var fotos = msgs.some(function (m) { return (m.fotos || []).length; }), textos = msgs.map(function (m) { return s_(m.texto); });
  if (!fotos && chicoInocente_(textos)) return null;
  var c = chicoCasoLeer_(conv);
  if (Object.keys(c).some(function (k) { return c[k].t > salio && Date.now() - c[k].t < CHICO_CASO_MS_; })) return null;   // una persona ya sabe y nadie ha contestado desde entonces
  return { conv: conv, conocido: h.conocido, quien: s_(h.fila.huesped) || 'sin nombre', prop: s_(h.fila.propiedad), cod: s_(h.fila.codigo), texto: textos.filter(Boolean).join('\n') || (fotos ? '(mandó una foto)' : '(mensaje sin texto)') };
}
function chicoFilasCola_() {
  var sh = hoja_(CFG.TAB_COLA), n = sh.getLastRow(), de = Math.max(2, n - 499);
  return n < 2 ? [] : sh.getRange(de, 1, n - de + 1, COLA_HEADERS.length).getValues().map(function (v, i) { return { fila: de + i, v: v }; });
}
function chicoDeLaCola_(conv, desde) {
  try {
    return chicoFilasCola_().filter(function (f) { return chicoConv_(f) === conv && new Date(f.v[C.recibido]).getTime() >= desde - 1000; })
      .map(function (f) { var d = {}; try { d = JSON.parse(f.v[C.datos] || '{}'); } catch (e) {} return { texto: s_(f.v[C.texto]), fotos: d.fotos || [] }; });
  } catch (e) { console.error('chicoDeLaCola_: ' + e); return []; }
}
/* Con la IA caída, lo que lleva 5 min en la cola sin su primer intento (muchos a la vez, o una consulta que espera el
   automático de Hospitable) también entra. Sin la IA caída solo mira la caché. */
function chicoAtrasados_() {
  if (!iaCaido_()) return;
  var ct = leerControl_(), ahora = Date.now(); if (!chicoPermite_(ct, '') || ct.horario && !ct.soloReserva && !enVentana_(new Date())) return;
  var E = chicoEsperaLeer_().e, cabe = CHICO_LISTA_MAX_ - Object.keys(E).length, visto = {};
  chicoFilasCola_().forEach(function (f) {
    var t = new Date(f.v[C.recibido]).getTime(), conv = chicoConv_(f);
    if (f.v[C.estado] !== 'pendiente' || Number(f.v[C.intentos] || 0) || !t || ahora - t < CHICO_ESPERA_MS_ || !conv || E[conv] || visto[conv]) return;
    if (!/^($|⏳|inquiry: esperando|esperando primer)/.test(s_(f.v[C.nota])) || !chicoPermite_(ct, conv)) return;
    visto[conv] = 1; var y = chicoCasoLeer_(conv).sin_leer; if (y && ahora - y.t < CHICO_CASO_MS_) return;
    if (cabe-- > 0) chicoNoLeyo_(conv, t, 0, true);
  });
}
function chicoPermite_(ct, conv) { return ct.toggle === 'ON' && ct.modo !== 'SOMBRA' && !(conv && ct.soloReserva && conv.toUpperCase() !== ct.soloReserva); }

/* Cada minuto, después de la cola (procesarCola y procesarColaPronto). Sin esperas solo lee una propiedad y la caché. */
function chicoVigia_() {
  if (!chicoOn_('aviso')) return;
  try { chicoAtrasados_(); } catch (e) { console.error('chicoAtrasados_: ' + e); }
  var toca = function (x, ahora) { return !(x[4] && ahora - x[4] < CHICO_TOMADO_MS_) && (x[2] >= 2 || (ahora - x[0] >= CHICO_ESPERA_MS_ && (!!x[3] || ahora - x[1] >= CHICO_SEGUNDO_MS_))); };
  var E0 = chicoEsperaLeer_().e; if (!Object.keys(E0).some(function (k) { return toca(E0[k], Date.now()); })) return;
  var mios = {}, inicio = Date.now();
  if (!chicoEspera_(function (E, ahora) { Object.keys(E.e).forEach(function (k) { if (toca(E.e[k], ahora)) { E.e[k][4] = ahora; mios[k] = E.e[k]; } }); }, true)) return;
  var fuera = [], luego = [], lista = [];
  Object.keys(mios).sort(function (a, b) { return mios[a][0] - mios[b][0]; }).forEach(function (k) {
    if (Date.now() - inicio > 150000) return luego.push(k);   // Hospitable lento: el resto, en la próxima vuelta
    try { var d = chicoMirar_(k, mios[k]); if (d) lista.push(d); else fuera.push(k); } catch (e) { console.error('chicoMirar_: ' + e); luego.push(k); }
  });
  var sueltos = [], juntos = [];
  chicoEspera_(function (E, ahora) {
    var libres = Math.max(0, CHICO_SUELTOS_ - E.i.filter(function (t) { return ahora - t < CHICO_JUNTOS_MS_; }).length);
    if (lista.length > 1 && ahora - E.g >= CHICO_JUNTOS_MS_ && ahora - E.g < 2 * CHICO_JUNTOS_MS_) libres = 0;   // la caída sigue: los que esperaban turno salen juntos, no sueltos otra vez
    sueltos = lista.slice(0, libres); juntos = lista.slice(libres);
    if (juntos.length && ahora - E.g < CHICO_JUNTOS_MS_) { juntos.forEach(function (d) { luego.push(d.conv); }); juntos = []; }   // siguen en la lista: salen en el próximo aviso junto
    sueltos.forEach(function () { E.i.push(ahora); }); if (juntos.length) E.g = ahora;
    fuera.forEach(function (k) { delete E.e[k]; }); luego.forEach(function (k) { if (E.e[k]) E.e[k][4] = 0; });
  });
  sueltos.map(function (d) { return [d]; }).concat(juntos.length ? [juntos] : []).forEach(function (ds) {
    var salio = chicoSinLeer_(ds);
    if (salio) ds.forEach(function (d) { chicoReservar_(d.conv, ['sin_leer'], []); });
    chicoEspera_(function (E) {
      ds.forEach(function (d) { if (salio) delete E.e[d.conv]; else if (E.e[d.conv]) E.e[d.conv][4] = 0; });
      if (!salio) { if (ds === juntos) E.g = 0; else E.i.pop(); }   // no salió nada: la próxima vuelta lo prueba otra vez
    });
  });
}
/* Un aviso de una conversación o uno que junta varias. Si se mezclan huéspedes con reserva y WhatsApp sin reserva, los segundos
   van contados y sin su texto: quien solo ve huéspedes también lo recibe (alcance, privado.js). */
function chicoSinLeer_(ds) {
  var fin = '\n\nAlma no pudo leerlo ni contestar. Contesta tú.', dato = function (d) { return d.quien + (d.prop ? ' · ' + d.prop : '') + (d.cod ? ' · ' + d.cod : ''); };
  if (ds.length === 1) {
    var d = ds[0];
    return chicoEscalar_('Alma no pudo leer este mensaje' + (d.prop ? ' · ' + d.prop : ''), 'Huésped: ' + d.quien + (d.prop ? '\nPropiedad: ' + d.prop : '') + (d.cod ? '\nCódigo: ' + d.cod : '') + '\n\nMensaje:\n' + d.texto.slice(0, 1500) + fin, d.conv, { propiedad: d.prop });
  }
  var si = ds.filter(function (d) { return d.conocido; }), no = ds.filter(function (d) { return !d.conocido; }); if (!si.length) { si = no; no = []; }
  var largo = Math.max(40, Math.floor(2400 / si.length));
  return chicoEscalar_('Alma no pudo leer ' + ds.length + ' conversaciones', si.map(function (d, i) { return (i + 1) + '. ' + dato(d) + '\n«' + d.texto.replace(/\s+/g, ' ').slice(0, largo) + '»'; }).join('\n\n') +
    (no.length ? '\n\nY ' + no.length + ' por WhatsApp o redes sin reserva: ábrelas en el Hub.' : '') + '\n\nEstán esperando: Alma no pudo leerlas ni contestar. Contesta tú.', si[0].conv, { varios: ds.length });
}

/* ── Los puntos donde entra (Código.js). Ninguno puede tumbar el turno. ── */
var CHICO_TURNO_ = null;   // el turno que se está procesando
function chicoTurno_(grupo) {
  CHICO_TURNO_ = null;
  if (!chicoOn_('aviso') && !chicoOn_('sombra')) return;
  var lider = grupo[grupo.length - 1];
  CHICO_TURNO_ = { fila: lider.fila, texto: grupo.map(function (f) { return s_(f.v[C.texto]); }).join('\n'), ids: grupo.map(function (f) { return s_(f.v[C.message_id]) || 'fila' + f.fila; }),
    desde: Math.min.apply(null, grupo.map(function (f) { return new Date(f.v[C.recibido]).getTime() || Date.now(); })),
    recibido: Math.max.apply(null, grupo.map(function (f) { return new Date(f.v[C.recibido]).getTime() || 0; })), t0: Date.now(), aviso: false };
}
/* Justo antes de clasificar_. */
function chicoAntes_(ctx) {
  var T = CHICO_TURNO_; if (!T) return;
  T.tCtx = Date.now(); if (s_(ctx.texto)) T.texto = ctx.texto;   // lo que de verdad escribió (una fila reactivada a mano no lo trae)
  try { ctx.chicoAviso = T.aviso = chicoAvisar_({ conv: ctx.resId, texto: ctx.texto, ids: T.ids, huesped: ctx.huesped, propiedad: ctx.propiedad, apartamento: ctx.apartamento, codigo: ctx.codigo, modo: ctx.modo }); } catch (e) { console.error('chicoAvisar_: ' + e); }
  if (chicoOn_('sombra')) { try { T.canal = String(ctx.canal || ''); T.dice = chicoDecidir_(ctx); } catch (e) { console.error('chicoDecidir_: ' + e); } }
  T.tIA = Date.now();
}
/* Justo después de clasificar_. */
function chicoDespues_(nivel) { if (CHICO_TURNO_) { CHICO_TURNO_.nivel = String(nivel || ''); CHICO_TURNO_.tCls = Date.now(); } }
/* claude_ no trajo nada en este turno (límite, saldo, 5xx, tiempo o respuesta vacía). */
function chicoSinIA_() { if (CHICO_TURNO_) CHICO_TURNO_.sinIA = true; }
/* reintentar_ con un turno sin contestar: el primer fallo ya avisa, aunque el turno no haya llegado a leer la reserva. */
function chicoEnFallo_(f, estadoBase, sinOtro) {
  if (!chicoOn_('aviso') || /^esperando_/.test(String(estadoBase || ''))) return;   // esperando_*: ese caso ya se le avisó a una persona o ya tiene respuesta
  try {
    var T = CHICO_TURNO_ && CHICO_TURNO_.fila === f.fila ? CHICO_TURNO_ : null, conv = chicoConv_(f); if (!conv) return;
    if (T) T.fallo = true;
    var ct = leerControl_(); if (!chicoPermite_(ct, conv)) return;   // modo prueba: el resto va en SOMBRA
    var ya = chicoAvisar_({ conv: conv, texto: T ? T.texto : f.v[C.texto], ids: T ? T.ids : [s_(f.v[C.message_id]) || 'fila' + f.fila], huesped: s_(f.v[C.huesped]), modo: ct.modo });
    if (ya) { if (T) T.aviso = true; return chicoResuelto_(conv); }
    chicoNoLeyo_(conv, T ? T.desde : new Date(f.v[C.recibido]).getTime(), Number(f.v[C.intentos] || 0) + 1, sinOtro);   // las reglas no lo reconocen: la red (chicoVigia_)
  } catch (e) { console.error('chicoEnFallo_: ' + e); }
}
/* Cómo terminó el turno: lo que se cerró sin contestar por culpa de la IA y no se reintenta entra a la red; lo demás sale de ella. */
function chicoCierreRed_(T, lider) {
  if (T.fallo || !chicoOn_('aviso')) return;
  try {
    var estado = s_(lider.v[C.estado]), nota = s_(lider.v[C.nota]), consulta = !s_(lider.v[C.reservation_id]);
    var perdido = (consulta && estado === 'omitido' && (T.sinIA || nota === 'inquiry sin conversación')) || (estado === 'borrador' && T.sinIA && /retenido por QA/.test(nota));
    if (perdido) chicoEnFallo_(lider, '', true);
    else if (estado !== 'pendiente' || /^equipo gestionando/.test(nota)) chicoResuelto_(chicoConv_(lider));
  } catch (e) { console.error('chicoCierreRed_: ' + e); }
}
/* avisarRojo_: si este mismo mensaje ya avisó, el ROJO no repite push, correo ni WhatsApp. Se abre el caso con sus opciones,
   como siempre, y del acceso sale solo lo que el primer aviso no traía. → true si ya quedó atendido aquí. */
function chicoRojoYa_(ctx, texto, seguimiento) {
  if (!ctx || !ctx.chicoAviso) return false;
  if (seguimiento) return true;
  try { decisionCrear_(ctx, ctx.escalar ? 'escalado' : 'rojo', ctx.motivoEscalar || ctx.razon || ''); } catch (e) { console.error('chicoRojoYa_: ' + e); }
  var i = String(texto || '').indexOf('⚠️ Acceso');
  if (i >= 0) { var conv = String(ctx.resId || ''); escalar_('ALMA · acceso · ' + s_(ctx.propiedad), String(texto).slice(i + 3), { sinWa: true, conv: conv }); }
  return true;
}
/* Un ROJO que avisó por su camino: el mismo motivo no vuelve a avisar por este en 2 h. */
function chicoRojoAnotar_(ctx) {
  if (!chicoOn_('aviso') || !ctx || !ctx.resId) return;
  try { var m = chicoProblemas_(ctx.texto); if (m.length) chicoReservar_(String(ctx.resId), m, CHICO_TURNO_ ? CHICO_TURNO_.ids : []); } catch (e) { console.error('chicoRojoAnotar_: ' + e); }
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
}
/* Robot chico_sombra { dias?: 7 }: solo lectura y solo números. */
function chicoSombraRobot_(body) {
  var dias = Math.min(60, Math.max(1, Number(body && body.dias) || 7)), sh = ssAlma_().getSheetByName(CHICO_SOMBRA_TAB_), n = sh ? sh.getLastRow() : 0;
  var out = { ok: true, dias: dias, aviso_encendido: chicoOn_('aviso'), sombra_encendida: chicoOn_('sombra'), turnos: 0, contestaria: 0, subiria: 0, avisos: 0,
    por_tema: {}, por_motivo: {}, nivel_si_contesta: {}, nivel_si_sube: {}, por_canal: {}, tiempos: {} };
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

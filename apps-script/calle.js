/* ═══ MODO CALLE (alma-app #50) ═══════════════════════════════════════════════════════════════════════════
   Juan va caminando: teléfono bloqueado y audífonos. Dice «Alma», la app capta UNA frase en el teléfono y llama a la
   acción «calle» con su sesión. Lo que pide pasa por el mismo Chat con Alma (opProcesar_, canal «calle»: queda guardado
   con su esfera) y vuelve una frase corta para decirla al oído:
     · lo que no necesita respuesta (anotar, recordar, mandar un mensaje, contactar a alguien) se hace y se confirma
       con «Listo, …» (1 o 2 segundos);
     · una pregunta, una respuesta corta;
     · si hace falta elegir o conversar, conversar = true y la app abre la llamada de ElevenLabs.
   La frase corta sale de la misma respuesta de Alma (CALLE_REGLA_ en el prompt, sin otra llamada a la IA) y
   calleHablar_ le quita lo que no se puede decir (markdown, listas, enlaces, etiquetas [[…]]).
   TÁCTICA Y UNA SOLA CONFIRMACIÓN (Juan, 17-nov-2026): «Copiado», «Confirmado», «Listo», sin rodeos y cálida; nunca dos
   confirmaciones seguidas ni la misma frase dos veces (CALLE_REGLA_ y, por si el modelo igual la repite, calleUnaVez_).
   COMANDOS CORTOS (Juan, 17-nov-2026, «listo Llorens»): la respuesta a un pedido es un comando, como en un radio: «Listo.»,
   «Listo, anotado.», «Tres llegadas hoy.»; sin saludos, sin repetir el pedido ni explicar. Lo que pase de 12 palabras
   (CALLE_COMANDO_PALABRAS_) se corta en la última frase entera. Los avisos hablados y los errores siguen con 20.
   Plazo duro (CALLE_PLAZO_, 15 s): si no alcanza, el agente lo sigue en segundo plano (retomar.js) y Alma dice
   «Sigo en eso; te aviso al terminar» (nunca «Listo»: todavía no está hecho).
   LOS 15 S SON DE JUAN (guardia 20-nov-2026, Maricarmen: la voz de respaldo anotó 20.3 s y 17.7 s para oír «toma un rato»):
   el plazo se cuenta desde que el pedido llega al Hub (PETICION_T0_, la primera línea de doPost), no desde calle_, y el
   agente se corta CALLE_RESERVA_CORTE_ antes, porque dejarlo en segundo plano también tarda (guardarlo en la cola con su
   disparador, el tema, la fila del chat). ms.tras_corte dice cuánto tardó eso.
   GUARDIA 24-NOV-2026 (voz de respaldo en conferencia: «¿en qué está trabajando el equipo?» oyó «toma un rato» a los
   19 s): la reserva fija de 3,5 s no alcanzaba y lo de antes del agente no tenía tope en la calle. Ahora:
     · la reserva aprende (calleReserva_): la más larga de los últimos 5 cortes (ms.tras_corte) más medio segundo, entre
       CALLE_RESERVA_CORTE_ y CALLE_RESERVA_MAX_;
     · más CALLE_LLEGADA_: lo que pasa fuera de doPost y que Juan igual espera (Apps Script despierta antes de la primera
       línea y la respuesta vuelve por una redirección);
     · lo de antes del agente se mide paso por paso desde opProcesar_ (ms.prep, ms.prep_det, ms.prep_salto) y lo opcional
       se salta si no cabe (agPrep_, agente.js), como en la llamada; una pregunta de estado ya no lee la órbita tres veces
       (orbitaContexto_ con el pedido ya leído) y, con prisa, ni la lee (estado_busca).
   NUNCA EN SILENCIO (Juan, 4-nov-2026): la app espera la respuesta 25 s; si no llega, Alma dice «No me llegó la respuesta,
   ¿me lo repites?» y el porqué queda en el diagnóstico. Por eso el audio se deja de pedir a los 20 s (CALLE_AUDIO_PLAZO_).
   audio: la frase con la voz de Alma (ElevenLabs, eleven_flash_v2_5). Si ElevenLabs tarda, el audio igual se manda (ya se
   esperó: tirarlo solo hacía que hablara la voz del iPhone, una voz de hombre en el teléfono de Juan, 3-nov-2026). Las
   frases repetidas («Listo.», «Sigo en eso…») quedan 6 h en caché. Cuenta en el cupo como «Voz» (nunca se pausa).
   calleVoz { texto }: solo la voz de Alma para una frase que la app dice sin audio (sus propios avisos de error, la
   respuesta del chat); la voz del iPhone (femenina, elegida por la app) queda solo para cuando no hay internet.
   POR QUÉ NO HUBO VOZ (Juan, 3-nov-2026, TestFlight 142: «el Hub no mandó la voz» y nadie sabía por qué): calleAudio_
   deja el motivo en CALLE_VOZ_MOTIVO_ (sin llave, apagada, sin permiso «Text to Speech» en la llave, sin créditos, la voz
   no existe, ElevenLabs falló…) y calleVoz lo devuelve en `motivo`: la app lo pone en el diagnóstico («el Hub no mandó la
   voz: <motivo>»). Si ElevenLabs dice que la llave no tiene permiso o no hay créditos, no se le vuelve a preguntar en 5 min
   (calle_voz_no, en caché): contesta al instante con el mismo motivo. Si rechaza el modelo rápido para esta voz (400/422),
   se intenta una vez con VOZ_TTS_MODELO (o eleven_multilingual_v2). Nunca se escribe la llave: solo si falta.

   NOTIFICACIÓN HABLADA: la app dice al oído los avisos importantes (los que piden algo de Juan) y escucha 8 s.
   vozAvisos (voz.js) trae en cada aviso su frase corta (hablar) e importante; avisoHablar { aviso_id } da además el
   audio. Si contesta, la app llama a «calle» con { texto, aviso_id }: la respuesta va a esa tarjeta de Pendientes
   (pendResponder_: entra al Chat con Alma y la tarjeta se cierra).
   LA VOZ LISTA ANTES (#509 T1, 13-nov-2026: «a veces sale la voz del iPhone»): el audio se armaba en la misma petición
   en que la app lo pedía (Apps Script + hojas + ElevenLabs, en fila hasta 3 avisos) y la app esperaba 12 s (avisoHablar) u
   8 s (calleVoz); el plazo de 20 s se compartía entre los 3 avisos de una vuelta, una frase de más de ~8 s de audio no
   cabía en la caché (cada reintento volvía a empezar) y un 429 de ElevenLabs no se reintentaba. Ahora: al nacer el aviso
   se encola y un disparador (avisoVozPronto) arma su audio en segundo plano; la caché guarda audios largos en partes; lo
   que ya está en la caché se manda aunque haya pasado el plazo; un 429 se reintenta una vez. Cada vez que no hubo voz de
   Alma, el porqué queda en VOZ_CAIDAS (sin textos ni datos personales: dónde, motivo y ms), que la app también llena con
   sus propias caídas (acción vozCaida) y que se lee con vozCaidas (solo el principal).

   SUEÑO (Juan, 3-nov-2026): la llamada que abre el Modo calle (por «Alma» o por un aviso) la cuelga la app sola, rápido,
   para no gastar créditos de ElevenLabs: tras calle_silencio_s de silencio de Juan después de que Alma habló, si dice
   «espera», «luego» o «es todo», a los calle_tope_s sin que Alma hable, o si otra llamada, Siri o los audífonos cortan el
   audio. Luego vuelve a esperar «Alma» solo con el detector del teléfono. Los segundos van en la ficha (calleSueno_).

   calleUso: una fila por salida en ALMA_CALLE_USO (cuánto duró, batería, cuántas veces despertó y cuántas fueron falsas,
   y los segundos de llamada con ElevenLabs y cuántas colgó el sueño); calleUsoLeer las muestra en Ajustes → Uso de la app.

   RÁPIDO (Juan, 16-nov-2026: «Estoy probando el modo» tardó 28 s y la app ya se había rendido a los 25 s). Lo que costaba:
     · opProcesar_ le pedía a Epi su configuración en CADA pedido (otra web app de Apps Script: varios segundos; la
       completa tarda de 20 a 35 s) aunque el agente no la usa (la lee él solo si una herramienta la necesita, de la caché
       episnap): ahora solo sin el agente;
     · cada frase iba al modelo de siempre (de 3 a 8 s por vuelta): ahora una pregunta de leer va primero por el camino
       rápido de la voz (rapido.js, el mismo de la llamada) y una frase de prueba («probando», «¿me escuchas?») se contesta
       sin la IA (calleCharla_);
     · el plazo de 15 s no se miraba antes de la primera vuelta: si lo de antes ya se comió el tiempo, ahora sigue en segundo
       plano («Sigo en eso…») en vez de empezar otra vuelta que termina a los 25 s (AGENTE_PLAZO_PRIMERA_, agente.js);
     · la esfera del turno se marca en la próxima pasada (chatMarcarLuego_), no mientras Juan espera;
     · la voz: lo que ya se sabe que falla (sin permiso «Text to Speech», sin créditos, sin llave) va con vozPausa y la app
       ya no la vuelve a pedir con calleVoz (otra vuelta de 2 a 4 s antes de hablar); los reintentos de ElevenLabs también
       miran el plazo.
   La respuesta trae `ms` (total, antes, agente, voz, via): la app lo pone en el diagnóstico para ver en qué se fue el tiempo.

   HABLAR CON CLAUDIO DESDE LA CALLE (Juan, 16-nov-2026): «quiero hablar con Claudio» (o «con el equipo de desarrollo»)
   abre la llamada de voz con Claudio. La app lo reconoce sola (AgenteVoz.pideClaudio) y pide vozClaudio; si una frase
   igual llega aquí (una app vieja), calleClaudio_ contesta sin la IA { claudio: true, conversar: true } en vez de volverla
   un pedido de desarrollo. Solo el administrador principal, igual que en la llamada; con los demás sigue como pedido. */

var CALLE_PLAZO_ = 15000;          // el plazo duro de una frase (ms), desde que el pedido llegó al Hub
/* EN LÍNEA CON LA VOZ LOCAL (Juan, 25-nov-2026: «me decía que estaba en eso, pero jamás me dio una respuesta»): la voz local
   de la app (ClaudioLocal, en conferencia o en la llamada; pide con app = "alma" y sin_audio) espera la secretaria hasta
   90 s con el tecleo y sus frases de espera (alma-app VozFluidaReglas.esperaCompleto). Con 15 s, la reserva dejaba ~7 s y
   lo de antes del modelo se comía 2-5 s: el 25-nov los cuatro turnos de la conferencia pasaron a segundo plano sin una
   sola vuelta del modelo (voz_traza: vueltas 0) y su respuesta llegó 30-70 s después por un aviso que nadie oyó. Con la voz
   local el plazo es CALLE_PLAZO_LOCAL_ (la propiedad CALLE_PLAZO_LOCAL_S lo cambia, de 15 a 75 s): lo que cabe, se contesta
   en la misma conversación; solo lo de verdad largo sigue en segundo plano. El Modo calle con «Alma» (su app espera 25 s)
   sigue con CALLE_PLAZO_. */
var CALLE_PLAZO_LOCAL_ = 40000;
function callePlazo_(b) {
  b = b || {};
  if (!(b.app === 'alma' && b.sin_audio)) return CALLE_PLAZO_;
  var s = NaN; try { s = Number(PropertiesService.getScriptProperties().getProperty('CALLE_PLAZO_LOCAL_S')); } catch (e) {}
  return s >= 15 && s <= 75 ? s * 1000 : CALLE_PLAZO_LOCAL_;
}
var CALLE_RESERVA_CORTE_ = 3500;   // el agente se corta esto antes del plazo: pasar a segundo plano también tarda (cola, tema, chat)
var PETICION_T0_ = 0;              // cuándo llegó el pedido a doPost (Código.js); 0 fuera de una petición
var CALLE_RESERVA_MAX_ = 6000;     // la reserva aprendida no pasa de esto (un corte raro, como un candado ocupado, no deja al agente sin tiempo)
var CALLE_LLEGADA_ = 3000;         // lo que Juan espera fuera de doPost: Apps Script despierta y la respuesta vuelve por la redirección (la app midió 3-4,4 s solo para llegar, 24-nov-2026; con t_envio se aprende: calleLlegada_, vozsecretaria.js)
/* La reserva para pasar a segundo plano: aprende de los últimos cortes (calleMs_ guarda ms.tras_corte en la caché). */
/* La parte aprendida de la reserva (la usan el Modo calle y la secretaria de la llamada: las dos pasan por vozSeguirGuardar_). Decisión 070 (docs/decisiones/070-reserva-del-corte-aprende.md) */
/* Guardia 18-dic-2026 (llamada del 18-dic 04:23 UTC, 17,2 s): la caché vive 6 h y, al vencer, la reserva volvía al mínimo.
   Los cortes se copian a la propiedad CORTE_TRAS_ULT fuera de la llamada (corteReservaGuardar_, en vozSeguirPronto) y
   vuelven de ahí solo cuando la caché no está. Decisión 070 (docs/decisiones/070-reserva-del-corte-aprende.md) */
var CORTE_TRAS_PROP_ = 'CORTE_TRAS_ULT';
function corteReservaAprendida_() {
  var l = [], c = null, crudo = null; try { c = CacheService.getScriptCache(); crudo = c.get('calle_tras_corte'); } catch (e) {}
  if (crudo == null) {
    try { var pr = PropertiesService.getScriptProperties().getProperty(CORTE_TRAS_PROP_); if (pr) { var lp = JSON.parse(pr); if (Array.isArray(lp) && lp.length) { crudo = JSON.stringify(lp.slice(-5)); if (c) c.put('calle_tras_corte', crudo, 21600); } } } catch (e) {}
  }
  try { l = JSON.parse(crudo || '[]') || []; } catch (e) {}
  var mayor = l.length ? Math.max.apply(null, l.map(Number).filter(function (n) { return n >= 0; }).concat([0])) + 500 : 0;
  return Math.min(CALLE_RESERVA_MAX_, Math.max(CALLE_RESERVA_CORTE_, mayor));
}
function calleReserva_() { return calleLlegada_() + corteReservaAprendida_(); }
function calleReservaAprender_(ms) {
  if (!(ms >= 0)) return;
  try { var c = CacheService.getScriptCache(), l = []; try { l = JSON.parse(c.get('calle_tras_corte') || '[]') || []; } catch (e) {}
    l.push(Math.round(ms)); c.put('calle_tras_corte', JSON.stringify(l.slice(-5)), 21600); } catch (e) {}
}
/* Copia los últimos cortes a la propiedad (fuera de la llamada: lo llama vozSeguirPronto). Decisión 070 */
function corteReservaGuardar_() {
  try {
    var v = CacheService.getScriptCache().get('calle_tras_corte'); if (!v) return;
    var p = PropertiesService.getScriptProperties(); if (p.getProperty(CORTE_TRAS_PROP_) !== v) p.setProperty(CORTE_TRAS_PROP_, v);
  } catch (e) { console.error('corteReservaGuardar_: ' + e); }
}
var CALLE_AUDIO_PLAZO_ = 20000;    // con más de esto desde que llegó el pedido ya no se pide el audio (la app espera 25 s y dice «No me llegó la respuesta…»)
var CALLE_VOZ_MAX_ = 400;          // calleVoz: lo más largo que se convierte en voz (caracteres)
var CALLE_PALABRAS_ = 20;          // lo más largo que se dice al oído (avisos y errores)
var CALLE_COMANDO_PALABRAS_ = 12;  // la respuesta a un pedido: un comando corto (Juan, 17-nov-2026: «listo Llorens»)
var CALLE_GUARDADO_PALABRAS_ = 60;  // lo que quedó esperando su sí de un pedido guardado sin internet
var CALLE_SIGUE_ = 'Sigo en eso; te aviso al terminar.';   // todavía no está hecho: nada de «Listo» (Juan, 3-nov-2026)
var CALLE_VOZ_RESPALDO_ = 'qpGRZJK2msOprnlnBj0M';   // la voz del agente, por si VOZ_VOICE_ID todavía no está guardada
var CALLE_TTS_MODELO_ = 'eleven_flash_v2_5';   // el modelo rápido (la Propiedad CALLE_TTS_MODELO lo cambia)
var CALLE_VOZ_NO_MIN_ = 5;         // sin permiso o sin créditos: minutos sin volver a preguntarle a ElevenLabs
var CALLE_VOZ_MOTIVO_ = '';        // por qué la última frase salió sin audio ('' si salió bien)
var CALLE_VOZ_PAUSA_ = false;      // y si es algo que no se arregla solo en un rato (sin llave, apagada, sin permiso, sin créditos): la app no la vuelve a pedir
var CALLE_VOZ_CACHE_ = false;      // la última frase salió de la caché (no cuenta como una llamada a ElevenLabs)
var CALLE_VOZ_PARTE_ = 90000;      // la caché guarda hasta 100 KB por clave: un audio largo va en partes de esto
var CALLE_VOZ_PARTES_ = 4;         // y en 4 partes como mucho (~30 s de audio)
var AVISO_AUDIO_PLAZO_ = 30000;    // vozAvisos: la app espera 40 s, así que se arma audio hasta los 30 s
var CALLE_SILENCIO_S_ = 6;         // sueño: segundos de silencio de Juan, después de que Alma habló, para colgar
var CALLE_TOPE_S_ = 45;            // sueño: segundos sin que Alma hable para colgar aunque haya ruido o gente cerca
/* La regla del canal (agente.js, opAgente_): la respuesta ya sale corta y para decirla. */
var CALLE_REGLA_ = 'MODO CALLE: va caminando con el teléfono bloqueado y audífonos; tu respuesta se dirá al oído. ' +
  'Responde TÁCTICO: sin saludos, sin repetir el pedido ni explicar. ' +
  'Lo que no necesita respuesta (anotar, recordar, mandar un mensaje), hazlo y confirma UNA sola vez con 1 a 4 palabras: «Copiado.», «Listo, le escribí a Flor». ' +
  'Si pregunta algo, solo el dato, 12 palabras como mucho. Sin listas, markdown, enlaces ni emojis. ' +
  'Si tiene que elegir entre opciones o hace falta conversar, escribe una sola frase corta que lo introduzca y termina con una línea aparte: [[conversar]].';

/* calle { texto, aviso_id?, puede_callar?, sin_audio?, instruccion? (Modo instrucción: sin audio, vozmodo.js), persona?, alter? } (persona o alter "maricarmen" = el alter ego de voz: su nombre, identidad.js; su Weebo 3, maricarmen.js) → { ok, hablar, conversar, audio?, seguira?, claudio?, silencio?, vozMotivo?, vozPausa?, ms } */
function calle_(ses, b) {
  b = b || {};
  var t0 = PETICION_T0_ && Date.now() - PETICION_T0_ < 60000 ? PETICION_T0_ : Date.now();   // desde que llegó al Hub: lo de doPost también cuenta
  var adm = chatSesAdm_(ses); if (!adm) return { ok: false, error: 'session' };
  var texto = String(b.texto || '').trim().slice(0, 2000);
  if (!texto) return { ok: false, error: 'falta el texto', hablar: 'No te escuché bien. ¿Me lo repites?', conversar: false };
  var ms = { ia: 0, n: 0, herr: 0, nh: 0 }, r, tA = Date.now(), out = null;
  var llega = calleLlegadaMedir_(b.t_envio); if (llega != null) ms.llega = llega;   // la llegada real, si la app manda t_envio (vozsecretaria.js)
  /* La secretaria en paralelo (vozparalelo.js, guardia 26-nov-2026): la app la pidió junto con la respuesta rápida; espera su
     veredicto sin la IA ni escribir nada. Si la rápida contestó, se va sin hacer nada (y sin anotarse en voz_traza). */
  if (b.en_paralelo && !b.aviso_id) {
    var par = calleParEsperar_(adm, b.en_paralelo, b.t_envio); ms.par = par.espera; ms.par_que = par.que;
    if (par.que === 'tiempo') { try { calleParTomar_(adm, b.en_paralelo); } catch (e) { console.error('calleParTomar_: ' + e); } }   // sigue sin el veredicto: si la rápida contesta después, no guarda otra vez lo que dijo Juan
    /* La rápida tardía (vozparalelo.js, parte 2): contestó cuando la app ya no la esperaba; su respuesta sale aquí. */
    var tarde = par.que === 'contesto' && typeof calleParTarde_ === 'function' ? calleParTarde_(par, b.t_envio) : null;
    if (par.que === 'contesto' && !tarde) return { ok: true, omitido: true, hablar: '', conversar: false, ms: { total: Date.now() - t0, par: par.espera, par_que: par.que, llega: ms.llega } };
    if (tarde) { out = { ok: true, hablar: tarde.hablar, conversar: false }; if (tarde.gif) out.gif = tarde.gif; ms.via = 'rápida tardía'; calleGuardarCharla_(adm, (typeof fluidaPedido_ === 'function' ? fluidaPedido_(texto) : '') || texto, tarde.hablar, b.en_paralelo); }   // lo que dijo Juan sin la nota de la app, como el { guardar } de la app
    if (par.ya && !b.ya_rapida) b.ya_rapida = par.ya;   // el Hub chico ya probó el modelo rápido: la secretaria no lo repite
  }
  /* Lo que Juan dijo, sin la nota que agrega la app («(Nota de la app: Modo conferencia…)»): la nota no decide la ruta
     (25-nov-2026: su «contesta solo lo que te piden» mandaba un «revisa…» al completo como «pide hacer algo»). */
  var dicho = (typeof fluidaPedido_ === 'function' ? fluidaPedido_(texto) : '') || texto;
  var guardadoC = !!b.guardado && typeof ENVIO_GUARDADO_ !== 'undefined' && ENVIO_GUARDADO_;   // la cola de la app: ni atajos ni elegir opciones (pedidounavez.js). Decisión 175 (docs/decisiones/175-pedido-guardado-una-sola-vez.md)
  if (!b.aviso_id && !out && !guardadoC) {
    /* Prueba guiada (#1063, pruebaguiada.js): «Alma, hagamos una prueba» y luego «Alma, funcionó / no / algo raro», sin la
       IA. Lo dice la voz local de la app (voz_local): ni aquí ni en calleVoz se pide audio a ElevenLabs. */
    var pgC = null; if (esAdminPrincipal_(adm) && typeof pruebaCalle_ === 'function') { try { pgC = pruebaCalle_(adm, dicho); } catch (e) { console.error('pruebaCalle_: ' + (e.stack || e)); } }
    if (pgC) { ms.via = 'prueba guiada'; pruebaFraseLocal_(pgC.hablar); return { ok: true, hablar: pgC.hablar, conversar: false, voz_local: true, vozMotivo: 'prueba guiada: voz local', ms: calleMs_(t0, tA, ms, 0) }; }
    /* Hablar con Claudio (solo el principal) y las frases de prueba: sin la IA. */
    if (calleClaudio_(dicho) && esAdminPrincipal_(adm)) out = { ok: true, hablar: CLAUDIO_FRASE_, conversar: true, claudio: true, motivo: texto.slice(0, 300) };
    else if (guiaPideCamino_(dicho)) out = { ok: true, hablar: 'Claro, te guío.', conversar: true };   // Guía de camino: la llamada sigue con guiar_camino (guia.js)
    else { var ch = calleCharla_(dicho); if (ch) { out = { ok: true, hablar: ch, conversar: false }; calleGuardarCharla_(adm, texto, ch); } }
    if (!out && esAdminPrincipal_(adm) && calleAjusteVoz_(dicho)) out = { ok: true, hablar: calleAjusteVozPedir_(adm, dicho), conversar: false };   // «Alma, más grave» (guardia 24-nov-2026)
    if (out) ms.via = 'sin IA';
    /* «¿Alguna noticia?» mientras algo sigue por detrás, o el mismo pedido otra vez: su estado, sin otro trabajo igual
       (segundoplano.js; 25-nov-2026 se lanzó un segundo trabajo y los dos tardaron ~5 min). */
    if (!out) { var spE = null; try { spE = spEstado_(adm, texto); } catch (e) { console.error('spEstado_: ' + e); } if (spE) { out = { ok: true, hablar: spE.hablar, conversar: false, seguira: true }; ms.via = 'estado de segundo plano'; ms.motivo = spE.por; calleGuardarCharla_(adm, texto, spE.hablar); } }
  }
  /* ¿Le contestó el aviso? (Juan, 17-nov-2026, avisorespuesta.js): si lo que se oyó tras el aviso es otra plática o ruido,
     Alma no dice nada. Solo con la app que sabe callar (puede_callar); la de antes diría «Listo.». */
  if (!out && b.aviso_id && b.puede_callar) {
    var av0 = null; try { av0 = calleAvisoHist_(adm, String(b.aviso_id)); } catch (e) {}
    var jz = avisoEsRespuesta_(texto, av0 ? av0.texto : '');
    if (!jz.es) { ms.via = 'juez del aviso'; ms.motivo = 'no respondía al aviso: ' + jz.por; return { ok: true, hablar: '', conversar: false, silencio: true, por: jz.por, ms: calleMs_(t0, tA, ms, 0) }; }
  }
  if (!out) {
    var plazoC = callePlazo_(b); ms.plazo = plazoC;   // la voz local espera hasta 90 s con sus frases de espera: su turno se contesta en línea (CALLE_PLAZO_LOCAL_)
    AGENTE_PLAZO_ = t0 + plazoC - calleReserva_(); AGENTE_PEDIDO_ = texto; AGENTE_APP_ = true;   // viene de la app de Alma
    AGENTE_SUAVE_ = typeof vrSuave_ === 'function' ? vrSuave_(b, t0) : 0;   // la voz local: «Sigo en eso» si lo que sigue pasa de 12 s (vozlocaltope.js, parte 4)
    AGENTE_CONF_ = /\(Nota de la app:[^)]*Modo conferencia/i.test(texto);   // pedido en conferencia: si sigue por detrás, su resultado va al oído como nivel 1 (pendientes.js)
    if (!b.persona && b.alter) b.persona = b.alter;   // la app de Alma manda alter: "maricarmen" (alma-app #109); persona, la de #671
    AGENTE_PLAZO_PRIMERA_ = true; AGENTE_RAPIDO_ = true; AG_MS_ = ms; IDENTIDAD_VOZ_ = typeof identidadVozDe_ === 'function' ? identidadVozDe_(b.persona, adm) : '';   // Maricarmen: su nombre solo en la voz (identidad.js); el plazo también antes de la primera vuelta; el camino rápido de la voz (rapido.js)
    var usoAntes = USO_LUEGO_; USO_LUEGO_ = true;   // el uso de la IA se anota después, como en la rápida (anotarlo en la hoja: 0,26-0,36 s por turno; #1325 T4)
    WEEBO_ALTER_ = maricarmenAlter_({ alter: b.persona }, esAdminPrincipal_(adm));   // Maricarmen (maricarmen.js): el alter ego de Alma, Weebo 3
    CALLE_YA_RAPIDA_ = b.aviso_id ? '' : (calleYaRapida_(adm, texto) || (b.ya_rapida ? String(b.ya_rapida).slice(0, 60) : '')); if (CALLE_YA_RAPIDA_) ms.ya_rapida = CALLE_YA_RAPIDA_;   // la respuesta rápida ya lo intentó: no se repite (vozsecretaria.js)
    /* «La B», «la segunda» o el título, justo después de una pregunta con opciones: cuenta como tocarla (uiCalleAccion_, ui.js). */
    var porVoz = null;
    try {
      if (!b.aviso_id && !guardadoC) { try { porVoz = uiCalleAccion_(adm, dicho); } catch (e) { console.error('uiCalleAccion_: ' + (e.stack || e)); } }
      if (porVoz) ms.via = 'opción por voz';
      (ms.tramos || (ms.tramos = {})).entrada = Math.max(0, Date.now() - tA - (ms.par || 0));   // lo de calle_ antes del agente (vozlocaltope.js, parte 5)
      r = porVoz || (b.aviso_id ? calleAviso_(ses, adm, texto, String(b.aviso_id)) : opProcesar_(adm, texto, 'calle', [], guardadoC ? pedidoNota_(b, Date.now()) : ''));
    }
    catch (e) { console.error('calle_: ' + (e.stack || e)); r = { ok: false, error: String(e) }; }
    finally { USO_LUEGO_ = usoAntes; AGENTE_PLAZO_ = 0; AGENTE_SUAVE_ = 0; AGENTE_PEDIDO_ = ''; AGENTE_APP_ = false; AGENTE_CONF_ = false; AGENTE_PLAZO_PRIMERA_ = false; AGENTE_RAPIDO_ = false; AG_USO_FUNCION_ = ''; AG_MS_ = null; IDENTIDAD_VOZ_ = ''; WEEBO_ALTER_ = ''; AG_PREP_ = null; CALLE_YA_RAPIDA_ = ''; }
    if (!r || !r.ok) return { ok: false, error: (r && r.error) || 'error', hablar: 'Tuve un problema. ¿Lo intentas otra vez?', conversar: false, hizo: ms.nh > 0, ms: calleMs_(t0, tA, ms, 0) };
    out = typeof vrTramo_ === 'function' ? vrTramo_('respuesta', function () { return calleRespuesta_(adm, r); }, ms) : calleRespuesta_(adm, r);
    /* La disculpa no es un resultado: pedidoUnaVez_ no la anota como hecha. «hecho»: alcanzó a usar algo; «nada»: se puede repetir. Decisión 175 (docs/decisiones/175-pedido-guardado-una-sola-vez.md) */
    if (r.sin_cerebro === 'cola') { if (guardadoC) out.seguira = true; }
    else if (r.sin_cerebro || r.fallo) out.fallo = (r.sin_cerebro ? r.sin_cerebro === 'hecho' : ms.nh > 0) ? 'hecho' : 'nada';
    /* Lo pidió hace rato: la pregunta va con lo que se haría, no cortada a un comando. */
    if (guardadoC && ENVIO_GUARDADO_FRENOS_ > 0 && !out.seguira && r.alma && r.alma.texto) out.hablar = calleCorto_(calleLimpiar_(r.alma.texto), CALLE_GUARDADO_PALABRAS_);
    if (guardadoC && ((r.alma && r.alma.acciones) || []).some(function (a) { return a && a.error; })) out.incierto = true;   // algo no se pudo: la app no lo cuenta como hecho
    if (out.seguira && ms.envio_fondo) out.hablar = CALLE_ENVIANDO_;   // el envío al huésped sigue por detrás: «Lo estoy enviando», nunca «enviado» (vozlocaltope.js)
    if (r.vivo) { ms.via = 'en vivo'; ms.motivo = r.vivo; }   // turnovivo.js
  }
  /* El GIF de la emoción (gif.js, Juan 5-dic-2026): a veces la respuesta trae gif { emocion, idea }; la app lo pasa a la página. */
  if (!b.aviso_id && typeof vozGifPoner_ === 'function' && !out.gif) vozGifPoner_(adm, out, dicho);   // la rápida tardía ya trae el suyo
  /* Modo instrucción (vozmodo.js, Juan 5-dic-2026: «Alma ya no responde: escucha, transcribe y ejecuta… tiene que ser
     silencio»): lo mismo de arriba, pero sin voz. La app lo pone como notificación y en el chat; nada de ElevenLabs. */
  if (b.instruccion) { out.instruccion = true; out.ms = calleMs_(t0, tA, ms, 0); return out; }
  /* La voz de respaldo de Alma (alma-app, VozRespaldo; Juan, 17-nov-2026, #657) pide sin_audio: la dice la voz del iPhone,
     así con poca señal no se espera ni se baja el audio de ElevenLabs. */
  if (b.sin_audio) {
    /* Voz híbrida (vozhibrida.js, #1012): oye la app, piensa el Hub y aquí se agrega la voz de Alma de ElevenLabs (PCM 24 kHz). */
    if (b.voz_hibrida && !(b.alter || b.persona)) { var tH = Date.now(); vozHibridaPoner_(adm, out, t0); out.ms = calleMs_(t0, tA, ms, Date.now() - tH); return out; }
    /* Maricarmen con su voz de ElevenLabs, a prueba (maricarmen.js): la app la pide con voz_maricarmen = "a_proposito" (interruptor encendido a propósito); si no sale, su voz local. */
    if (maricarmenVozPedida_(b) && maricarmenAlter_({ alter: b.alter || b.persona }, esAdminPrincipal_(adm))) {
      var tM = Date.now(), am = maricarmenAudio_(out.hablar, t0);
      if (am) { out.audio = am; out.hz = MARICARMEN_VOZ_HZ_; } else out.vozMotivo = CALLE_VOZ_MOTIVO_ || 'sin la voz de Maricarmen';
      out.ms = calleMs_(t0, tA, ms, Date.now() - tM); return out;
    }
    out.ms = calleMs_(t0, tA, ms, 0); return out;
  }
  var tV = Date.now(), audio = calleAudio_(out.hablar, t0, { donde: 'calle' });
  if (audio) out.audio = audio; else { out.vozMotivo = CALLE_VOZ_MOTIVO_; if (CALLE_VOZ_PAUSA_) out.vozPausa = true; }
  out.ms = calleMs_(t0, tA, ms, Date.now() - tV);
  return out;
}
/* El cronómetro de un pedido (para el diagnóstico de la app): en qué se fueron los segundos. Sin textos. */
function calleMs_(t0, tA, ms, voz) {
  var total = Date.now() - t0, o = { total: total, antes: tA - t0, agente: Math.max(0, total - (tA - t0) - voz), voz: voz };
  if (ms) {
    o.ia = ms.ia || 0; o.vueltas = ms.n || 0; o.herr = ms.herr || 0; o.resto = Math.max(0, o.agente - o.ia - o.herr - (ms.par || 0));   // resto: hojas, Epi y lo demás (sin la espera en paralelo)
    if (ms.par != null) { o.par = ms.par; o.par_que = String(ms.par_que || ''); }   // la secretaria en paralelo: lo que esperó a la rápida y qué le dijo (vozparalelo.js)
    if (ms.via) o.via = String(ms.via); if (ms.motivo) o.motivo = String(ms.motivo).slice(0, 80);
    if (ms.corte) { o.tras_corte = Math.max(0, Date.now() - ms.corte - voz); calleReservaAprender_(o.tras_corte); }   // pasar a segundo plano: lo que tardó después del corte (y la reserva aprende)
    if (ms.prep != null) { o.prep = ms.prep; if (ms.prep_det) o.prep_det = ms.prep_det; if (ms.prep_salto) o.prep_salto = ms.prep_salto; if (ms.tema_det) o.tema_det = ms.tema_det; }   // lo de antes del modelo, paso por paso (agente.js)
    if (ms.llega != null) o.llega = ms.llega; if (ms.ya_rapida) o.ya_rapida = String(ms.ya_rapida).slice(0, 60); if (ms.plazo) o.plazo = ms.plazo;
    if (ms.lentas) o.lentas = ms.lentas; if (ms.rapido != null) o.rapido = ms.rapido; if (ms.cierre != null) o.cierre = ms.cierre;
    if (typeof vrRestoDet_ === 'function') o.resto_det = vrRestoDet_(o.resto, ms); if (ms.post_det) o.post_det = ms.post_det; if (ms.br) o.br = ms.br; if (ms.bc) o.bc = ms.bc; if (ms.bc_copia) o.bc_copia = 1;   // bc: las partes de buscar_contacto (vozcontactos.js) · el resto, por tramo (guardia 26-nov-2026, vozlocaltope.js)
    if (ms.br_tope) o.br_tope = 1; if (ms.hilo_copia) o.hilo_copia = ms.hilo_copia; if (ms.adapt_copia) o.adapt_copia = 1;
    if (ms.res_copia) o.res_copia = 1; if (ms.res_hoja) o.res_hoja = 1; if (ms.envio_fondo) o.envio_fondo = 1;   // Reservas de la copia, la hoja entera de respaldo y el envío por detrás (parte 2)
    if (ms.vd && typeof vrVueltasTexto_ === 'function') o.vd = vrVueltasTexto_(ms.vd); if (ms.vd_mas) o.vd_mas = ms.vd_mas; if (ms.suave) o.suave = 1; if (ms.enc_copia) o.enc_copia = 1;   // cada vuelta, el límite suave y la copia de los encargos (parte 4)
    if (ms.hosp_err) o.hosp_err = String(ms.hosp_err).slice(0, 100);   // ver_conversacion sin Hospitable: por qué (parte 2, 4-dic-2026)
    if (ms.br_n) o.br_n = ms.br_n; if (ms.br_memo) o.br_memo = ms.br_memo; if (ms.res_grande) o.res_grande = 1; if (ms.filas_hondo) o.filas_hondo = 1;   // búsquedas del turno, las reusadas, la copia que no cupo y el historial hondo (parte 3)
  }
  try { console.log('calle ms ' + JSON.stringify(o)); } catch (e) {}
  calleTraza_('calle', o);   // cada turno de la voz local en voz_traza, por tramo (guardia 24-nov-2026, vozsecretaria.js)
  return o;
}

/* «Quiero hablar con Claudio», «pásame con el equipo de desarrollo»: la misma regla que la app (AgenteVoz.pideClaudio).
   Sobre el texto normalizado (sin acentos ni signos). «Dile a Claudio que…» no: eso es un pedido. «No quiero hablar…» no. */
var CALLE_CLAUDIO_RE_ = /(?:^|\s)(?:hablar|habla|hablo|hablemos|platicar|platica|conversar|pasame|pasas|pasar|pasarme|comunicame|comunicas|comunicar|comunicarme|conectame|conectas|conectar|conectarme|ponme|pones|llama|llamale|llamar|marca|marcale)(?:\s+\S+){0,3}?\s+(?:con|a|al)\s+(?:el\s+|los\s+de\s+)?(?:claudio|equipo\s+de\s+desarrollo|desarrollo)(?:\s|$)/;
var CALLE_CLAUDIO_NO_RE_ = /(?:^|\s)no\s+(?:quiero\s+|necesito\s+|me\s+)?(?:hablar|habla|pases|pasar|pasame|comuniques|conectes|llames|llamar)(?:\s|$)/;
function calleNorm_(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
function calleClaudio_(texto) { var t = calleNorm_(texto); return !!t && CALLE_CLAUDIO_RE_.test(t) && !CALLE_CLAUDIO_NO_RE_.test(t); }
/* Una frase de prueba o de «¿me escuchas?», corta y sola: se contesta sin la IA (era una vuelta entera del modelo). */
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
/* AJUSTE DE VOZ (guardia 24-nov-2026): «Alma más grave», dicho 3 veces en la calle, fue a la secretaria como si fuera un
   pedido de trabajo («Esto toma un rato: lo sigo en segundo plano» y luego nada). Cómo suena Alma (más grave, más aguda,
   más lenta, más rápida, más baja) no lo cambia la secretaria: es un cambio del sistema. Se reconoce sin IA y va al
   instante como pedido para Claudio (paraClaudeVozEncolar_, como «Mejora para Claude» en la llamada); si lo repite en
   CALLE_AJUSTE_VOZ_S_, no se pide otra vez. Solo el principal (los cambios del sistema son de Juan). */
var CALLE_AJUSTE_VOZ_S_ = 1800;
var CALLE_AJUSTE_VOZ_RE_ = /^(?:(?:oye|ey|alma|por favor|porfa|ponte|pon|tu voz|la voz|tu tono|el tono|habla|hablame|hablas|habla un|un|poco|tantito|mas|que suene|suena|quiero|tu|voz|tono)\s+)*(?:mas|menos)\s+(?:grave|graves|agud[oa]s?|lent[oa]|despacio|rapid[oa]|bajo|baja|alto|alta|suave|fuerte|grueso|gruesa|delgad[oa])(?:\s+(?:la voz|tu voz|el tono|alma|por favor|porfa|la voz alma))*$/;
function calleAjusteVoz_(texto) {
  var t = calleNorm_(texto); if (!t || t.split(' ').length > 9) return false;
  return CALLE_AJUSTE_VOZ_RE_.test(t) && /\b(grave|agud|lent|despacio|rapid|bajo|baja|alto|alta|suave|fuerte|grues|delgad)/.test(t) && (/\b(alma|voz|tono|habla|hablame|hablas|suene|suena)\b/.test(t) || /\b(grave|agud|grues|delgad)/.test(t));
}
function calleAjusteVozPedir_(adm, texto) {
  var c = CacheService.getScriptCache(), k = 'calle_ajvoz_' + String(adm.email || '').toLowerCase(), ya = false;
  try { ya = !!c.get(k); } catch (e) {}
  var hablar = 'Ya está pedido; Claudio ajusta mi voz.';
  if (!ya) {
    var pedido = 'Ajuste de la voz de Alma. En el Modo calle Juan dijo: «' + String(texto).trim().slice(0, 200) + '». Que la voz de Alma (la de ElevenLabs y la voz local de la app) suene así.';
    var okP = false; try { okP = paraClaudeVozEncolar_(adm, pedido, 'sencillo'); } catch (e) { console.error('calleAjusteVozPedir_: ' + e); }
    hablar = okP ? 'Copiado; Claudio ajusta mi voz.' : 'No pude pedirlo; dímelo otra vez en un momento.';
    if (okP) { try { c.put(k, '1', CALLE_AJUSTE_VOZ_S_); } catch (e) {} }
  }
  try { opGuardar_(adm, 'yo', 'calle', texto, [], CHAT_DESARROLLO_); opGuardar_(adm, 'alma', 'calle', hablar, [], CHAT_DESARROLLO_); } catch (e) { console.error('calleAjusteVozPedir_ chat: ' + e); }
  return hablar;
}
/* Quedan en el Chat con Alma, como todo lo de la calle. turno (la respuesta rápida en paralelo, vozparalelo.js): si la
   secretaria ya tomó ese turno, ella guardó lo que dijo Juan y aquí va solo lo que dijo Alma (sin su mensaje dos veces). */
function calleGuardarCharla_(adm, texto, hablar, turno) {
  /* Una sola vez por turno: la rápida tardía la guarda la secretaria y, si la app igual la usó, también manda { guardar }. */
  var kg = turno && typeof calleParClave_ === 'function' ? calleParClave_(adm, turno) : '';
  if (kg) { try { var cg = CacheService.getScriptCache(); if (cg.get(kg + '_g')) return; cg.put(kg + '_g', '1', CALLE_PAR_TTL_S_); } catch (e) {} }
  var soloAlma = false; try { soloAlma = !!turno && typeof calleParTomada_ === 'function' && calleParTomada_(adm, turno); } catch (e) {}
  try { if (!soloAlma) opGuardar_(adm, 'yo', 'calle', texto); opGuardar_(adm, 'alma', 'calle', hablar); } catch (e) { console.error('calleGuardarCharla_: ' + e); }
}

/* Lo que devuelve opProcesar_ (o pendResponder_) → la frase para el oído. */
function calleRespuesta_(adm, r) {
  if (r.seguira) return { ok: true, hablar: CALLE_SIGUE_, conversar: false, seguira: true };
  if (r.vivo && r.hablar) return { ok: true, hablar: calleCorto_(calleLimpiar_(r.hablar), CALLE_PALABRAS_), conversar: false, vivo: r.vivo };   // el estado o el sí, con hechos (turnovivo.js)
  var texto = String((r.alma && r.alma.texto) || ''), acc = (r.alma && r.alma.acciones) || [];
  var falla = acc.filter(function (a) { return a && a.error; })[0];
  if (falla) return { ok: true, hablar: calleCorto_('No se pudo: ' + calleLimpiar_(falla.resumen || falla.tipo || 'lo que pediste'), CALLE_PALABRAS_), conversar: false };
  /* Un borrador viejo (del 1 al 3-nov) que sigue esperando: solo la pregunta, sin leerlo. Los pedidos nuevos salen solos. */
  if (r.borrador && (typeof r.borrador === 'object' || r.borrador === 'agregar')) {
    var bc = null; try { bc = claudeBorradorLeer_(adm.email); } catch (e) {}
    if (bc) {
      var nm = '«' + (bc.microNombre || '') + '»';   // microproyecto (#374): a cuál va, o la duda
      var h = bc.microDuda ? '«' + claudeBorradorCorto_(bc, 90) + '». ¿Es parte de ' + nm + ' o es nuevo?'
        : bc.micro ? '¿Lo sumo a ' + nm + ' y lo pido?' : '¿Lo pido?';   // sin leer el pedido de vuelta (Juan, 3-nov-2026)
      return { ok: true, hablar: h, conversar: false };
    }
  }
  /* Con su superficie (ui.js): las opciones dichas en una frase («¿Lo pido? La A, mándalo. O la B, …»); «la B» después las elige. */
  var voz = ''; try { voz = r.alma && r.alma.ui ? uiAVoz_(r.alma.ui) : ''; } catch (e) {}
  if (voz) return { ok: true, hablar: voz, conversar: true };
  if (r.conversar || calleTieneOpciones_(texto)) return { ok: true, hablar: calleEntrada_(texto), conversar: true };
  return { ok: true, hablar: calleHablar_(texto) || 'Listo.', conversar: false };
}

/* Quita [[conversar]] del texto (opProcesar_ lo llama antes de guardar). */
function calleSacarConversar_(t) {
  var s = String(t || ''), si = /\[\[\s*conversar\s*\]\]/i.test(s);
  return { texto: s.replace(/\[\[\s*conversar\s*\]\]/gi, '').replace(/[ \t]+$/gm, '').trim(), conversar: si };
}
/* ¿Trae opciones para elegir? La tarjeta de acción del chat ([[opciones]] o una pregunta con 2 a 5 viñetas). */
function calleTieneOpciones_(t) {
  if (/\[\[\s*opciones\s*\]\]/i.test(String(t || ''))) return true;
  try { return !!chatOpciones_(t); } catch (e) { return false; }
}
/* Texto → algo que se puede decir: sin etiquetas [[…]], markdown, viñetas, enlaces ni emojis; las líneas, frases. */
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
/* Las primeras frases enteras que caben en n palabras; si la primera ya es más larga, se corta con «…». */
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
function calleHablar_(t) { return calleCorto_(calleUnaVez_(calleLimpiar_(t)), CALLE_COMANDO_PALABRAS_); }
/* UNA SOLA CONFIRMACIÓN (Juan, 17-nov-2026: Alma repetía la misma frase de confirmación): se quita una frase igual a la
   anterior («Listo. Listo.») y una confirmación suelta seguida de otra («Copiado. Listo, anotado.» → «Listo, anotado.»). */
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
/* Con opciones: una sola frase que lo introduce (la pregunta de la tarjeta o la primera frase); la llamada sigue. */
function calleEntrada_(t) {
  var op = null; try { op = chatOpciones_(t); } catch (e) {}
  var antes = String(t || '').split(/\[\[\s*opciones\s*\]\]/i)[0];
  var base = calleLimpiar_(op && op.pregunta ? op.pregunta : antes);
  var una = (base.match(/[^.!?…]+[.!?…]+["»”)]*|[^.!?…]+$/) || [''])[0].trim();
  return calleCorto_(una || base, CALLE_COMANDO_PALABRAS_) || 'Mejor lo hablamos.';
}

/* La frase con la voz de Alma (base64 mp3) o '' si no hay llave, si ya pasó el plazo o si ElevenLabs falló; el porqué
   queda en CALLE_VOZ_MOTIVO_ y en VOZ_CAIDAS (vozCaidaAnotar_). La caché (6 h) va primero: lo que ya está listo se manda
   aunque haya pasado el plazo (antes se miraba el plazo antes que la caché y un audio ya hecho se tiraba). Un audio largo
   se guarda en partes (calleVozCacheGuardar_). o: { plazo (ms desde t0; CALLE_AUDIO_PLAZO_ si no viene), donde (para el
   registro: «calle», «vozAvisos», «avisoHablar», «calleVoz», «al nacer»), voz (otra voz que la de Alma), pcm (hz: PCM 16 bits
   en vez de mp3) }. */
function calleAudio_(hablar, t0, o) {
  o = o || {};
  CALLE_VOZ_MOTIVO_ = ''; CALLE_VOZ_CACHE_ = false; CALLE_VOZ_PAUSA_ = false;
  var ini0 = Date.now(), donde = String(o.donde || '');
  var falla = function (m, pausa) { CALLE_VOZ_MOTIVO_ = m; if (pausa) CALLE_VOZ_PAUSA_ = true; vozCaidaAnotar_(donde, m, Date.now() - ini0); return ''; };
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ELEVENLABS_KEY');
  var texto = ''; try { texto = vozSinNotas_(hablar); } catch (e) { texto = String(hablar || ''); }
  texto = String(texto || '').trim();
  if (!texto) { CALLE_VOZ_MOTIVO_ = 'la frase venía vacía'; return ''; }
  if (!key) return falla('falta ELEVENLABS_KEY en las Propiedades del script', true);
  if (p.getProperty('CALLE_AUDIO') === '0') return falla('la voz está apagada (Propiedad CALLE_AUDIO = 0)', true);
  var voz = '', c = CacheService.getScriptCache(), k = '';
  try {
    voz = o.voz || vozVozId_() || CALLE_VOZ_RESPALDO_;   // o.voz: otra voz (Maricarmen, maricarmen.js)
    k = 'callevoz_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, voz + '|' + (o.pcm ? 'pcm' + o.pcm + '|' : '') + texto, Utilities.Charset.UTF_8));
    var ya = calleVozCacheLeer_(c, k); if (ya) { CALLE_VOZ_CACHE_ = true; return ya; }
  } catch (e) { console.error('calleAudio_ caché: ' + e); }
  var plazo = Number(o.plazo) > 0 ? Number(o.plazo) : CALLE_AUDIO_PLAZO_;
  if (t0 && Date.now() - t0 > plazo) return falla('la respuesta tardó más de ' + Math.round(plazo / 1000) + ' s');   // la app está por dejar de esperar
  try { var no = c.get('calle_voz_no'); if (no) { CALLE_VOZ_MOTIVO_ = no; CALLE_VOZ_PAUSA_ = true; return ''; } } catch (e) {}   // sin permiso o sin créditos: no se insiste (ya quedó anotado)
  if (typeof vozLocalSinEleven_ === 'function' && vozLocalSinEleven_()) { CALLE_VOZ_MOTIVO_ = 'sin créditos de ElevenLabs: habla la voz local'; CALLE_VOZ_PAUSA_ = true; return ''; }   // Respaldo de voz local (vozlocal.js)
  voz = voz || CALLE_VOZ_RESPALDO_;
  var rapido = p.getProperty('CALLE_TTS_MODELO') || CALLE_TTS_MODELO_, otro = p.getProperty('VOZ_TTS_MODELO') || 'eleven_multilingual_v2';
  var modelos = otro !== rapido ? [rapido, otro] : [rapido], ocupada = 0;
  for (var i = 0; i < modelos.length; i++) {
    /* Otra vuelta (el otro modelo o tras un 429) solo si todavía hay tiempo: la app está esperando (16-nov-2026). */
    if ((i > 0 || ocupada) && t0 && Date.now() - t0 > plazo) return falla(CALLE_VOZ_MOTIVO_ ? CALLE_VOZ_MOTIVO_ + '; ya no había tiempo para otro intento' : 'la respuesta tardó más de ' + Math.round(plazo / 1000) + ' s');
    var ini = Date.now(), r;
    try {
      r = uf_('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(voz) + '?output_format=' + (o.pcm ? 'pcm_' + o.pcm : 'mp3_44100_64'), {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'xi-api-key': key },
        payload: JSON.stringify({ text: texto, model_id: modelos[i], voice_settings: { stability: 0.6, similarity_boost: 0.8, speed: 1.05 } }) }, 'Voz');
    } catch (e) { console.error('calleAudio_: ' + e); return falla('no pude llamar a ElevenLabs (' + String(e).slice(0, 90) + ')'); }
    var ms = Date.now() - ini, code = r.getResponseCode();
    if (code === 200) {
      if (ms > 3000) console.warn('calleAudio_: ElevenLabs tardó ' + ms + ' ms (el audio igual se manda)');
      if (i > 0) console.warn('calleAudio_: ' + modelos[0] + ' no sirvió con la voz ' + voz + '; salió con ' + modelos[i]);
      var b64 = Utilities.base64Encode(r.getBlob().getBytes());
      if (k) calleVozCacheGuardar_(c, k, b64);
      return b64;
    }
    var cuerpo = String(r.getContentText() || '').slice(0, 400), m = calleVozMotivo_(code, cuerpo, voz, modelos[i]);
    console.error('calleAudio_ ' + code + ' (' + modelos[i] + '): ' + cuerpo.slice(0, 200));
    /* 429 (ElevenLabs ocupada: p. ej. una llamada y una notificación a la vez): una sola vez más, después de un respiro. */
    if (code === 429 && !ocupada++) { try { Utilities.sleep(1500); } catch (e) {} i--; continue; }
    if (m.pausar) { try { c.put('calle_voz_no', m.motivo, CALLE_VOZ_NO_MIN_ * 60); } catch (e) {} }
    if (!m.otroModelo || i === modelos.length - 1) return falla(m.motivo, m.pausar);
    CALLE_VOZ_MOTIVO_ = m.motivo;
  }
  return falla(CALLE_VOZ_MOTIVO_ || 'ElevenLabs no mandó audio');
}
/* La caché de la voz: una clave hasta CALLE_VOZ_PARTE_ caracteres; más larga, «n:<partes>» y cada parte en <k>_<i>. */
function calleVozCacheLeer_(c, k) {
  var v = c.get(k); if (!v) return '';
  var m = /^n:(\d+)$/.exec(v); if (!m) return v;
  var ks = []; for (var i = 0; i < Number(m[1]); i++) ks.push(k + '_' + i);
  var todo = c.getAll ? c.getAll(ks) : ks.reduce(function (o, x) { o[x] = c.get(x); return o; }, {});
  var partes = ks.map(function (x) { return todo[x] || ''; });
  return partes.every(Boolean) ? partes.join('') : '';
}
function calleVozCacheGuardar_(c, k, b64) {
  try {
    if (b64.length <= CALLE_VOZ_PARTE_) { c.put(k, b64, 21600); return true; }
    var n = Math.ceil(b64.length / CALLE_VOZ_PARTE_); if (n > CALLE_VOZ_PARTES_) return false;
    var o = {}; for (var i = 0; i < n; i++) o[k + '_' + i] = b64.slice(i * CALLE_VOZ_PARTE_, (i + 1) * CALLE_VOZ_PARTE_);
    if (c.putAll) c.putAll(o, 21600); else Object.keys(o).forEach(function (x) { c.put(x, o[x], 21600); });
    c.put(k, 'n:' + n, 21600);   // la cabecera al final: nunca apunta a partes que todavía no están
    return true;
  } catch (e) { console.error('calleVozCacheGuardar_: ' + e); return false; }
}

/* ── VOZ_CAIDAS: por qué no sonó la voz de Alma (#509 T1) ──
   Una fila por caída, las últimas VOZ_CAIDAS_MAX_: { ts, donde, motivo, ms, de } (de: «hub» o «app»). Nunca el texto de la
   frase ni datos personales: el motivo pasa por vozCaidaLimpiar_ (sin correos, números largos ni llaves). */
var VOZ_CAIDAS_MAX_ = 40;
function vozCaidaLimpiar_(s) {
  return String(s == null ? '' : s).replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[correo]').replace(/\+?\d[\d\s().-]{5,}\d/g, '[número]')
    .replace(/\b(sk|xi|key)[-_][A-Za-z0-9_-]{8,}/gi, '[llave]').replace(/\s+/g, ' ').trim().slice(0, 160);
}
function vozCaidaAnotar_(donde, motivo, ms, de) {
  try {
    var p = PropertiesService.getScriptProperties(), l = []; try { l = JSON.parse(p.getProperty('VOZ_CAIDAS') || '[]'); } catch (e) {}
    l.push({ ts: new Date().toISOString(), donde: vozCaidaLimpiar_(donde).slice(0, 40), motivo: vozCaidaLimpiar_(motivo), ms: Math.round(Number(ms) || 0), de: de === 'app' ? 'app' : 'hub' });
    p.setProperty('VOZ_CAIDAS', JSON.stringify(l.slice(-VOZ_CAIDAS_MAX_)));
  } catch (e) { console.error('vozCaidaAnotar_: ' + e); }
}
/* vozCaida { donde, motivo, ms } — la app cuenta que habló con la voz del iPhone y por qué. */
function vozCaida_(ses, b) {
  b = b || {};
  var adm = chatSesAdm_(ses); if (!adm) return { ok: false, error: 'session' };
  if (!String(b.motivo || '').trim()) return { ok: false, error: 'falta el motivo' };
  vozCaidaAnotar_(String(b.donde || 'app'), String(b.motivo), b.ms, 'app');
  return { ok: true };
}
/* vozCaidas { n? } → { ok, caidas: [...] } la más nueva primero (solo el principal). */
function vozCaidas_(ses, b) {
  var adm = chatSesAdm_(ses); if (!adm) return { ok: false, error: 'session' };
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal.' };
  var n = Math.max(1, Math.min(VOZ_CAIDAS_MAX_, Number(b && b.n) || 20)), l = [];
  try { l = JSON.parse(PropertiesService.getScriptProperties().getProperty('VOZ_CAIDAS') || '[]'); } catch (e) {}
  return { ok: true, caidas: l.slice(-n).reverse() };
}
/* Lo que contestó ElevenLabs → { motivo, pausar, otroModelo }: el motivo en palabras simples para el diagnóstico,
   si conviene dejar de preguntar unos minutos (permiso o créditos) y si vale la pena intentar con otro modelo. */
function calleVozMotivo_(code, cuerpo, voz, modelo) {
  var d = {}; try { d = (JSON.parse(cuerpo || '{}') || {}).detail || {}; } catch (e) {}
  if (typeof d === 'string') d = { message: d };
  var st = String(d.status || d.code || '').toLowerCase(), msg = String(d.message || d.msg || (Array.isArray(d) && d[0] && d[0].msg) || '').slice(0, 120);
  var todo = (st + ' ' + msg + ' ' + String(cuerpo || '')).toLowerCase();
  if (/missing_permissions|permission/.test(todo)) return { motivo: 'la llave de ElevenLabs no tiene el permiso «Text to Speech» (actívalo en ElevenLabs → API keys)', pausar: true, otroModelo: false };
  if (/quota_exceeded|credits|insufficient/.test(todo) || code === 402) return { motivo: 'se acabaron los créditos de ElevenLabs', pausar: true, otroModelo: false };
  if (/invalid_api_key|api key/.test(todo) || code === 401) return { motivo: 'ElevenLabs no acepta la llave ELEVENLABS_KEY (401' + (st ? ' ' + st : '') + ')', pausar: true, otroModelo: false };
  if (code === 429) return { motivo: 'ElevenLabs está ocupada (429: demasiadas a la vez)', pausar: false, otroModelo: false };
  if (/voice_not_found/.test(todo) || code === 404) return { motivo: 'ElevenLabs no encuentra la voz ' + voz, pausar: false, otroModelo: false };
  if (code === 400 || code === 422) return { motivo: 'ElevenLabs rechazó ' + modelo + ' con la voz ' + voz + ' (' + code + (msg ? ': ' + msg : st ? ': ' + st : '') + ')', pausar: false, otroModelo: true };
  return { motivo: 'ElevenLabs respondió ' + code + (msg ? ': ' + msg : st ? ': ' + st : ''), pausar: false, otroModelo: false };
}

/* calleVoz { texto } → { ok, audio } — la voz de Alma para una frase que la app iba a decir sin audio. Sin audio
   (sin llave o ElevenLabs falló): { ok: false, motivo, pausa? } y la app usa la voz del iPhone y anota el motivo. */
function calleVoz_(ses, b) {
  b = b || {};
  var adm = chatSesAdm_(ses); if (!adm) return { ok: false, error: 'session' };
  var texto = String(b.texto || '').trim().slice(0, CALLE_VOZ_MAX_);
  if (!texto) return { ok: false, error: 'falta el texto' };
  /* Lo que dice una prueba guiada va con la voz local (#1063): una app vieja que pide su audio no gasta ElevenLabs. */
  if (typeof pruebaFraseEsLocal_ === 'function' && pruebaFraseEsLocal_(texto)) return { ok: false, error: 'sin audio', motivo: 'Prueba guiada: la dice la voz local' };
  /* El saludo y la despedida de Maricarmen con su voz de ElevenLabs (maricarmen.js): { texto, voz_maricarmen, alter } → { audio, hz }. */
  var mari = maricarmenVozPedida_(b) && maricarmenAlter_({ alter: b.alter || b.persona }, esAdminPrincipal_(adm));
  /* Maricarmen sin el interruptor a propósito (la build 328 lo mandaba encendido de fábrica): su voz local, sin ElevenLabs. */
  if (b.voz_maricarmen && !mari) return { ok: false, error: 'sin audio', motivo: 'Maricarmen habla con su voz local (la de ElevenLabs está apagada)' };
  var audio = mari ? maricarmenAudio_(texto, 0) : calleAudio_(texto, 0, { donde: b.donde === 'aviso' ? 'calleVoz (aviso)' : 'calleVoz' });
  if (audio) return mari ? { ok: true, audio: audio, hz: MARICARMEN_VOZ_HZ_ } : { ok: true, audio: audio };
  var out = { ok: false, error: 'sin audio', motivo: CALLE_VOZ_MOTIVO_ || 'ElevenLabs no mandó audio' };
  if (CALLE_VOZ_PAUSA_) out.pausa = true;   // no se arregla solo en un rato: la app deja de pedirla unos minutos
  return out;
}

/* Los segundos del sueño para la ficha de la llamada (vozWebInicio_). Se ajustan sin otra versión con las Propiedades del
   script CALLE_SILENCIO_S (3 a 30) y CALLE_TOPE_S (15 a 180). */
function calleSueno_() {
  var p = PropertiesService.getScriptProperties();
  var num = function (k, d, min, max) { var n = Number(p.getProperty(k)); return n > 0 ? Math.max(min, Math.min(max, n)) : d; };
  return { silencio: num('CALLE_SILENCIO_S', CALLE_SILENCIO_S_, 3, 30), tope: num('CALLE_TOPE_S', CALLE_TOPE_S_, 15, 180) };
}

/* ── Notificación hablada ── */
/* La tarjeta de Pendientes de un aviso: el aviso lleva el id del tema por retomar (ret_id) o el de la tarjeta. */
function callePendDeAviso_(pends, avisoId) {
  avisoId = String(avisoId || ''); if (!avisoId) return null;
  return (pends || []).filter(function (x) { return String(x.ret_id) === avisoId || String(x.id) === avisoId; }).pop() || null;
}
/* NIVEL DE NOTIFICACIONES: 1 urgente (un huésped espera al equipo: rojo o escalado, promesas vencidas) · 2 acción (pide
   algo de Juan: tarjeta «Necesita tu sí» abierta o tema por retomar) · 3 aviso (no pide nada). El que trae el aviso manda;
   si no trae, sale de su tarjeta de Pendientes o de los temas por retomar. Sin IA. */
var CALLE_ORIGEN_URGENTE_ = ['rojo', 'escalado', 'promesa'];
function avisoNivel_(a, rets, pends) {
  var n = Number(a && a.nivel); if (n >= 1 && n <= 3) return n;
  var pd = callePendDeAviso_(pends, a && a.id);
  if (pd) return pd.tipo === 'atencion' && pendVivo_(pd, Date.now()) ? (CALLE_ORIGEN_URGENTE_.indexOf(String(pd.origen)) >= 0 ? 1 : 2) : 3;
  return (rets || []).some(function (x) { return x && String(x.id) === String(a && a.id); }) ? 2 : 3;
}
/* La frase de un aviso (#509 T2; Juan, 13-nov-2026: «como parte de una conversación… que tenga toda la información pero
   como un humano diciéndolo»): empieza con su nombre, como Alma le hablaría, y sigue con el texto del aviso, que ya trae
   la entrada humana (avisotexto.js). Hasta AVISO_PALABRAS_ palabras, sin enlaces. Termina con UNA sola pregunta:
     · si el aviso ya trae la suya al final («¿quieres que le escriba?»), esa;
     · si pide algo de él (nivel 1 o 2), «¿Lo vemos ahora?» (nivel 1 empieza con «esto es urgente»);
     · si terminó algo de segundo plano, ninguna: dice la respuesta completa, «Listo: …» (avisoRespuestaDe_, 27-nov-2026).
   Lo de nivel 3 no pregunta nada. nombre: el de quien la escucha (el primero); sin él, como antes, sin saludo. Sin IA. */
var AVISO_PALABRAS_ = 42;          // la notificación hablada: toda la información, en unos 15 s
var AVISO_INICIO_MINUSCULA_ = /^(Ya|No|Un|Una|Unos|Hay|Te|Le|Lo|La|Las|El|Los|Revisé|Uní|Dejé|Terminé|Ojo|Listo|Lista|Tengo|Tenemos|Quedó|Pasó|Sobre|Necesito|Se|Algo|Esto|Me|Mañana|Hoy|Intenté|Hice|Encontré|Pude|Sigo|Falta|Faltan|Llegó|Avisé|Compré|Mandé|Escribí|Tu|Tus|Les|Nadie|Todo|Todavía)(?=[\s,;:.]|$)/;
/* sinPregunta (Juan, 25-nov-2026): en el Modo calle el aviso se dice y sigue, sin esperar respuesta: sin la pregunta final. */
function avisoHablarDe_(a, rets, pends, nombre, sinPregunta) {
  a = a || {};
  var pd = callePendDeAviso_(pends, a.id), nivel = avisoNivel_(a, rets, pends), importante = nivel <= 2;
  var base = calleLimpiar_((a.texto || (pd && (pd.resumen || pd.titulo)) || '') + (a.voz ? ' ' + a.voz : ''));   // voz: el detalle (avisotexto.js)
  var frases = base.match(/[^.!?…]+[.!?…]+["»”)]*|[^.!?…]+$/g) || [];
  var esPreg = function (f) { return /\?\s*["»”)]*\s*$/.test(f); };
  var suya = frases.length && esPreg(frases[frases.length - 1]) ? frases[frases.length - 1].trim() : '';   // su propia pregunta, al final
  var cuerpo = frases.filter(function (f) { return !esPreg(f); }).join(' ').trim();
  var resultado = a.resultado && (!importante || a.conferencia);   // si pide algo de él, gana su pregunta (una sola, nunca dos)
  if (resultado) return { hablar: avisoRespuestaDe_(a, pd), importante: importante, nivel: nivel };   // la respuesta lista, completa y sin preguntar
  var cierre = sinPregunta ? '' : suya || (importante ? '¿Lo vemos ahora?' : '');
  var max = AVISO_PALABRAS_ - (cierre ? cierre.split(/\s+/).length : 0) - 3;
  cuerpo = calleCorto_(cuerpo || (suya ? '' : base), max).replace(/[\s.!?…,;:]+$/, '');
  if (nivel === 1 && cuerpo) cuerpo = 'esto es urgente: ' + cuerpo.charAt(0).toLowerCase() + cuerpo.slice(1);
  var hablar = ((cuerpo ? cuerpo + (cierre ? '. ' : '.') : '') + cierre).trim(), n = String(nombre || '').trim().split(/\s+/)[0];
  if (hablar) hablar = n ? n + ', ' + (AVISO_INICIO_MINUSCULA_.test(hablar) ? hablar.charAt(0).toLowerCase() + hablar.slice(1) : hablar)
    : hablar.charAt(0).toUpperCase() + hablar.slice(1);
  return { hablar: hablar || calleCorto_(base, CALLE_PALABRAS_), importante: importante, nivel: nivel };
}
/* LA RESPUESTA LISTA (Juan, 27-nov-2026: «cuando esté listo… Alma simplemente dice la respuesta. No pregunta si quieres que lo
   revisemos. Simplemente da la respuesta a lo que se le había pedido: aquí está, ya hablé, ya hice, ya investigué, aquí están
   los números»). Lo que terminó en segundo plano (resultado) se dice completo y arranca con el resultado: «Listo: …». Nada
   de «¿Quieres que te cuente?». La respuesta sale de su tarjeta (pd.detalle: lo que contestó, sin la lista de lo hecho); sin
   tarjeta, del aviso y su detalle. Hasta AVISO_RESPUESTA_PALABRAS_ (unos 35 s), por frases enteras. Solo queda una pregunta
   si la respuesta pide su sí (la tarjeta «Necesita tu sí» o un borrador sin enviar: «¿lo envío?»). Si no se pudo, lo dice
   tal cual, sin «Listo». Sin nombre delante: empieza por el resultado. Sin IA. Check: .github/avisos-humanos.js. */
var AVISO_RESPUESTA_PALABRAS_ = 90;
/* La pregunta que sí queda: pide su sí para algo que no salió (envioconfirma.js: «¿lo envío?», «¿lo mando?»). */
var AVISO_PIDE_SI_RE_ = /¿\s*(?:te |se |le )?(?:lo|la|los|las) (?:env[ií]o|mando|apruebo|confirmo|pago)\b/i;
var AVISO_NO_SE_PUDO_RE_ = /^(?:no\s+(?:pude|se\s+pudo|logr[eé]|encontr[eé]|hay)|intent[eé]|fall[oó]|hubo\s+un\s+(?:error|problema))/i;
function avisoRespuestaDe_(a, pd) {
  a = a || {};
  var crudo = (pd && pd.detalle) ? String(pd.detalle).replace(/\r\n?/g, '\n').replace(/\n\s*Hecho:[\s\S]*$/, '')
    : (a.texto || (pd && (pd.resumen || pd.titulo)) || '') + (a.voz ? ' ' + a.voz : '');
  var base = calleLimpiar_(crudo);
  var frases = base.match(/[^.!?…]+[.!?…]+["»”)]*|[^.!?…]+$/g) || [];
  var esPreg = function (f) { return /\?\s*["»”)]*\s*$/.test(f); };
  /* «…quedó como borrador, no salió nada: ¿lo envío?»: lo de antes de «¿» es respuesta; la pregunta, aparte */
  frases = frases.reduce(function (l, f) { var i = f.lastIndexOf('¿'); if (esPreg(f) && i > 0) { l.push(f.slice(0, i).trim().replace(/[\s,;:]+$/, '') + '.'); l.push(f.slice(i).trim().replace(/^¿\s*(\S)/, function (m, c) { return '¿' + c.toUpperCase(); })); } else l.push(f); return l; }, []);
  var ultima = frases.length ? frases[frases.length - 1].trim() : '';
  var pideSi = (pd && pd.tipo === 'atencion') || AVISO_PIDE_SI_RE_.test(ultima);
  var suya = esPreg(ultima) && pideSi ? ultima : '';
  var max = AVISO_RESPUESTA_PALABRAS_ - (suya ? suya.split(/\s+/).length : 0);
  var cuerpo = calleCorto_(frases.filter(function (f) { return !esPreg(f); }).join(' ').trim(), max).replace(/[\s.!?…,;:]+$/, '');
  if (!cuerpo) return 'Listo, ya terminé lo que me pediste.' + (suya ? ' ' + suya : '');
  if (AVISO_NO_SE_PUDO_RE_.test(cuerpo)) cuerpo = cuerpo.charAt(0).toUpperCase() + cuerpo.slice(1);
  else if (/^list[oa]\b[\s,:;.]*/i.test(cuerpo)) cuerpo = 'Listo: ' + cuerpo.replace(/^list[oa]\b[\s,:;.]*/i, '');
  else cuerpo = 'Listo: ' + (AVISO_INICIO_MINUSCULA_.test(cuerpo) ? cuerpo.charAt(0).toLowerCase() + cuerpo.slice(1) : cuerpo);
  return (cuerpo.replace(/:\s*$/, '') + '.' + (suya ? ' ' + suya : '')).trim();
}
/* La respuesta en la notificación (Juan, 3-nov: «muy escueta»): hasta n líneas cortas del resultado, sin markdown, enlaces,
   etiquetas [[…]], la lista de lo hecho ni textos internos. Sin IA. */
var AVISO_LINEA_MAX_ = 110;
function avisoLineas_(texto, n) {
  var s = String(texto == null ? '' : texto).replace(/\r\n?/g, '\n').replace(/\n\s*Hecho:[\s\S]*$/, '')
    .replace(/\[\[[\s\S]*?\]\]/g, ' ').replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]\n]+)\]\([^)\s]+\)/g, '$1').replace(/https?:\/\/\S+|www\.\S+/gi, '')
    .replace(/\*\*|__|[*`~]/g, '');
  var ls = s.split('\n').map(function (l) {
    return l.replace(/^\s*(?:[-•·]|\d+[.)])\s+/, '').replace(/^\s*#+\s*/, '').replace(/^\s*>\s?/, '').replace(/\|/g, ' ').replace(/\s+/g, ' ').trim();
  }).filter(function (l) {
    return l.length > 2 && !/^[-:\s]+$/.test(l) && !/^[{\[]/.test(l) && !/\b(secretaria|end_call|segundo_plano|skip_turn|mostrar_en_chat|TARDA MÁS)\b/i.test(l);
  });
  if (ls.length === 1) ls = (ls[0].match(/[^.!?…]+[.!?…]+["»”)]*|[^.!?…]+$/g) || ls).map(function (f) { return f.trim(); }).filter(Boolean);   // un solo párrafo: sus frases
  return ls.slice(0, n || 3).map(function (l) { return l.length <= AVISO_LINEA_MAX_ ? l : l.slice(0, AVISO_LINEA_MAX_ - 1).replace(/\s+\S*$/, '') + '…'; });
}
/* avisoHablar { aviso_id, resultado? } → { ok, id, nivel, hablar, importante, audio? }. Busca en el historial de avisos
   (3 días). resultado: la app sabe que terminó algo de segundo plano (lo de nivel 3 no entra al historial). Solo arma la
   frase: no responde el aviso (eso es «calle» con { texto, aviso_id }). */
function avisoHablar_(ses, b) {
  b = b || {};
  var adm = chatSesAdm_(ses); if (!adm) return { ok: false, error: 'session' };
  var id = String(b.aviso_id || b.id || ''); if (!id) return { ok: false, error: 'falta aviso_id' };
  var t0 = Date.now(), a = calleAvisoHist_(adm, id) || avisoEnCola_(adm, id), pends = pendFilas_();
  if (!a) { var pd = callePendDeAviso_(pends, id); if (pd) a = { id: id, texto: pd.resumen || pd.titulo }; }
  if (!a) return { ok: false, error: 'Ya no encuentro ese aviso.' };
  if (b.resultado) a = Object.assign({}, a, { resultado: true });
  var h = avisoHablarDe_(a, retLeer_(adm), pends, adm.nombre);
  var out = { ok: true, id: id, nivel: h.nivel, hablar: h.hablar, importante: h.importante };
  /* La app espera 30 s (antes 12): hasta 25 s se arma el audio; lo de la caché sale siempre. */
  var audio = calleAudio_(h.hablar, t0, { plazo: 25000, donde: 'avisoHablar' }); if (audio) out.audio = audio; else out.vozMotivo = CALLE_VOZ_MOTIVO_;
  return out;
}
/* LA VOZ CON EL AVISO (Juan, 6-nov-2026: «con la voz de Alma, no la del iPhone, sobre todo con la app abierta»): vozAvisos
   trae, junto con el texto, el audio de ElevenLabs de lo que la app va a decir, así suena sin otra vuelta al Hub (antes la
   app pedía avisoHablar al momento y, si tardaba más de 12 s, terminaba la voz del iPhone). La app dice si ahora puede
   hablar (b.ahora: Modo calle, conferencia o la app abierta), hasta qué nivel se dicen («Habladas», b.hablado 1–3) y si
   está en conferencia (b.conf: ahí lo que terminó en segundo plano se dice sea cual sea su nivel). Solo los que se van a
   decir, AVISO_AUDIO_MAX_ como mucho por vuelta (el resto lo pide la app con avisoHablar); sin audio va vozMotivo, que la
   app pone en el diagnóstico. Una app vieja no manda b.ahora: no se gasta ElevenLabs. */
var AVISO_AUDIO_MAX_ = 3;
function avisosConVoz_(lista, b) {
  b = b || {};
  var hablado = Number(b.hablado);
  if (b.ahora !== true || !(hablado >= 1) || !(lista || []).length) return lista;
  var t0 = Date.now(), n = 0;
  (lista || []).forEach(function (a) {
    var dice = a && a.hablar && (Number(a.nivel) <= hablado || (b.conf === true && a.resultado));
    if (!dice) return;
    /* Lo que ya armó el disparador al nacer el aviso (avisoVozPronto) sale de la caché y no cuenta en los 3. */
    var c = CacheService.getScriptCache(), k = '';
    try { k = 'callevoz_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, (vozVozId_() || CALLE_VOZ_RESPALDO_) + '|' + String(vozSinNotas_(a.hablar) || '').trim(), Utilities.Charset.UTF_8)); } catch (e) {}
    var yaListo = k ? calleVozCacheLeer_(c, k) : '';
    if (yaListo) { a.audio = yaListo; return; }
    if (n >= AVISO_AUDIO_MAX_) return;
    n++;
    var audio = calleAudio_(a.hablar, t0, { plazo: AVISO_AUDIO_PLAZO_, donde: 'vozAvisos' });   // la caché de 6 h sirve también para avisoHablar y calleVoz
    if (audio) a.audio = audio; else a.vozMotivo = CALLE_VOZ_MOTIVO_ || 'ElevenLabs no mandó audio';
  });
  return lista;
}

/* ── La voz lista antes (#509 T1): al nacer un aviso que se puede decir, su audio se arma en segundo plano ──
   vozAvisoPoner_ (voz.js) llama a avisoVozEncolar_: queda en AVISO_VOZ_COLA y un disparador de una vez (avisoVozPronto,
   a los 2 s) arma la frase (avisoHablarDe_, con el nombre) y su audio, que queda 6 h en la caché. Cuando la app pregunta
   (vozAvisos, cada 45 s) o lo pide (avisoHablar), el audio ya está y suena sin esperar. Solo lo que se dice casi siempre:
   lo de nivel 1 o 2 y lo que terminó en segundo plano (lo de nivel 3 suelto se arma, como antes, cuando la app lo va a
   decir). AVISO_VOZ_PREVIA = 0 lo apaga. */
var AVISO_VOZ_COLA_MAX_ = 20;
function avisoVozEncolar_(adm, a) {
  try {
    if (!adm || !adm.email || !a || !a.id) return false;
    var p = PropertiesService.getScriptProperties();
    if (String(p.getProperty('AVISO_VOZ_PREVIA') || '') === '0' || !p.getProperty('ELEVENLABS_KEY')) return false;
    if (Number(a.nivel) === 3 && !a.resultado) return false;
    var cola = []; try { cola = JSON.parse(p.getProperty('AVISO_VOZ_COLA') || '[]'); } catch (e) {}
    if (cola.some(function (x) { return x.email === adm.email && String(x.id) === String(a.id); })) return false;
    cola.push({ email: adm.email, id: String(a.id), t: Date.now() });
    p.setProperty('AVISO_VOZ_COLA', JSON.stringify(cola.slice(-AVISO_VOZ_COLA_MAX_)));
    var ya = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'avisoVozPronto'; });
    if (!ya) ScriptApp.newTrigger('avisoVozPronto').timeBased().after(2000).create();
    return true;
  } catch (e) { console.error('avisoVozEncolar_: ' + e); return false; }
}
/* El disparador: saca la cola (con el candado del usuario, como las colas de la llamada) y arma cada audio. Un aviso que
   la app ya recogió y ya tiene su audio en la caché no gasta nada (calleAudio_ mira la caché primero). */
function avisoVozPronto() {
  cupoCanal_('Voz');
  try { ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'avisoVozPronto'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); }); } catch (e) {}
  var p = PropertiesService.getScriptProperties(), cola = [];
  var soltar = candadoTomar_(5000, { usuario: true }); if (!soltar) return;
  try { try { cola = JSON.parse(p.getProperty('AVISO_VOZ_COLA') || '[]'); } catch (e) {} p.setProperty('AVISO_VOZ_COLA', '[]'); } finally { soltar(); }
  avisoVozPreparar_(cola, adminsOp_());
}
function avisoVozPreparar_(cola, admins) {
  var hechos = 0, pends = null, rets = {}, ini = Date.now();
  (cola || []).forEach(function (x) {
    if (Date.now() - ini > 240000 || Date.now() - Number(x.t || 0) > 6 * 3600000) return;   // 4 min por pasada; lo de más de 6 h ya se borró de la cola de avisos
    var adm = (admins || []).filter(function (m) { return m && m.email === x.email; })[0]; if (!adm) return;
    var a = avisoEnCola_(adm, x.id) || calleAvisoHist_(adm, x.id); if (!a) return;
    try {
      if (pends === null) pends = pendFilas_();
      if (!rets[adm.email]) rets[adm.email] = retLeer_(adm);
    } catch (e) { pends = pends || []; rets[adm.email] = rets[adm.email] || []; }
    var h = avisoHablarDe_(a, rets[adm.email], pends, adm.nombre);
    if (calleAudio_(h.hablar, 0, { donde: 'al nacer' })) hechos++;
  });
  return hechos;
}
/* Un aviso que sigue en la cola de la app (VOZ_AVISOS): lo de nivel 3 de segundo plano no entra al historial. */
function avisoEnCola_(adm, id) {
  var t = {}; try { t = JSON.parse(PropertiesService.getScriptProperties().getProperty('VOZ_AVISOS') || '{}'); } catch (e) {}
  return (t[adm.email] || []).filter(function (a) { return a && String(a.id) === String(id); }).pop() || null;
}
function calleAvisoHist_(adm, id) {
  var h = []; try { h = JSON.parse(PropertiesService.getScriptProperties().getProperty('VOZ_AVISOS_H_' + retClave_(adm).slice(8)) || '[]'); } catch (e) {}
  return h.filter(function (a) { return a && String(a.id) === String(id); }).pop() || null;
}
/* La respuesta hablada a un aviso: si tiene su tarjeta abierta en Pendientes, la responde (entra al Chat con Alma y
   la tarjeta se cierra); si no, va al chat con el aviso como contexto y el tema por retomar se da por atendido. */
function calleAviso_(ses, adm, texto, avisoId) {
  var lid = /^ls:/.test(String(avisoId)) ? String(avisoId).slice(3).replace(/:\d+$/, '') : '';   // La lista de Alma (lista.js): ls:<id>:<tanda>
  if (/^pd:/.test(lid)) avisoId = lid.slice(3);   // una tarjeta de Pendientes: su respuesta va a la tarjeta, como siempre
  var pd = esAdminPrincipal_(adm) ? callePendDeAviso_(pendFilas_(), avisoId) : null;
  if (pd && pendVivo_(pd, Date.now())) {
    var r = pendResponderAnotado_(ses, { id: pd.id, texto: texto, canal: 'calle' });
    if (!r.ok) return r;
    return { ok: true, alma: { texto: r.respuesta || '', acciones: [] }, conversar: !!r.conversar, seguira: !!r.seguira, borrador: r.borrador, pendiente: pd.id };
  }
  if (lid && typeof listaRapida_ === 'function') {   // «Tenemos pendiente X. ¿Lo retomamos?» (lista.js)
    var itL = null; try { itL = listaRapida_(adm).items.filter(function (x) { return x.id === lid; })[0] || null; } catch (e) {}
    var notaL = 'Juan responde por voz a lo que le dijiste de La lista de Alma: «Tenemos pendiente ' + (itL ? itL.titulo + '» (' + String(itL.detalle || '').slice(0, 300) + ')' : 'algo»') + '. Si dice que sí, retómalo con tus herramientas; si dice que no o «luego», no insistas.';
    return opProcesar_(adm, texto, 'calle', [], notaL);
  }
  var av = calleAvisoHist_(adm, avisoId);
  var nota = av ? 'Juan responde por voz, de camino, a este aviso que le diste: «' + String(av.texto).slice(0, 600) + '». Atiende su respuesta como siguiente paso de ese tema.' : '';
  var ro = opProcesar_(adm, texto, 'calle', [], nota);
  if (ro.ok && av) { try { retResolver_(adm, [String(avisoId)]); } catch (e) {} }
  return ro;
}

/* ── calleUso: una fila por salida en ALMA_CALLE_USO ──
   La app manda { usos: [{ inicio, fin, minutos, gatillos, despertares, descartes, falsos, pedidos, llamadas, avisos,
   errores, despertaresHora, falsosHora, gatillosHora, bateriaInicio?, bateriaFin?, bateriaGastada?, bateriaHora?,
   detector, llamadaSeg?, llamadasSleep?, llamadasCorte?, diag? }] } con las que todavía no llegaron (la batería en %). Se acepta también la forma vieja, plana:
   { inicio, fin, bateria_ini, bateria_fin, despertares, falsos } (batería de 0 a 1 → se guarda en %).
   `diag` (3-nov-2026): el diagnóstico de la salida en una línea (micrófono, cuántas veces el detector oyó «Alma», el
   último veredicto del dictado y el último error), para saber por qué no respondió sin tener el teléfono en la mano.
   La app reintenta lo que no recibió «ok»: una salida que ya está (mismo usuario e inicio) no se repite. */
var CALLE_USO_CAB_ = ['ts', 'usuario', 'inicio', 'fin', 'minutos', 'bateria_ini', 'bateria_fin', 'bateria_gastada', 'despertares', 'falsos',
  'bateria_hora', 'despertares_hora', 'falsos_hora', 'gatillos', 'gatillos_hora', 'descartes', 'pedidos', 'llamadas', 'avisos', 'errores', 'detector',
  'llamada_seg', 'llamadas_sleep', 'llamadas_corte',   // lo que se gasta en ElevenLabs (al final: lo de antes no se mueve)
  'diagnostico'];
function calleUsoHoja_() {
  var sh = hojaCrear_('ALMA_CALLE_USO', CALLE_USO_CAB_), n = CALLE_USO_CAB_.length;
  /* Una hoja hecha con una cabecera vieja (10 o 21 columnas): las nuevas van al final, lo de antes no se mueve. */
  if (sh.getLastColumn() < n) {
    if (sh.getMaxColumns() < n) sh.insertColumnsAfter(sh.getMaxColumns(), n - sh.getMaxColumns());
    sh.getRange(1, 1, 1, n).setValues([CALLE_USO_CAB_]);
  }
  return sh;
}
function calleUsoFecha_(x) {
  if (x === '' || x == null) return null;
  var d = new Date(typeof x === 'number' || /^\d+$/.test(String(x)) ? Number(x) : String(x));
  return isNaN(d.getTime()) ? null : d;
}
function calleUsoNum_(x) { return x === '' || x == null || isNaN(Number(x)) ? '' : Number(x); }
/* Una salida (forma nueva o vieja) → la fila, o null si no trae inicio. */
function calleUsoFila_(email, u) {
  u = u || {};
  var num = calleUsoNum_, ini = calleUsoFecha_(u.inicio), fin = calleUsoFecha_(u.fin);
  if (!ini) return null;
  var plana = u.bateriaInicio == null && u.bateriaFin == null && (u.bateria_ini != null || u.bateria_fin != null);
  var pct = function (x) { x = num(x); return x === '' ? '' : (plana && x <= 1 ? Math.round(x * 1000) / 10 : x); };
  var bi = pct(plana ? u.bateria_ini : u.bateriaInicio), bf = pct(plana ? u.bateria_fin : u.bateriaFin);
  var min = num(u.minutos); if (min === '' && fin) min = Math.round((fin.getTime() - ini.getTime()) / 6000) / 10;
  var horas = min !== '' && min > 0 ? Math.max(min / 60, 1 / 60) : 0;
  var porHora = function (n, dado) { dado = num(dado); if (dado !== '') return dado; n = num(n); return n === '' || !horas ? '' : Math.round(n / horas * 10) / 10; };
  var gastada = num(u.bateriaGastada); if (gastada === '' && bi !== '' && bf !== '') gastada = Math.round((bi - bf) * 10) / 10;
  return [new Date().toISOString(), email, ini.toISOString(), fin ? fin.toISOString() : '', min, bi, bf, gastada,
    num(u.despertares), num(u.falsos), porHora(gastada, u.bateriaHora), porHora(u.despertares, u.despertaresHora), porHora(u.falsos, u.falsosHora),
    num(u.gatillos), porHora(u.gatillos, u.gatillosHora), num(u.descartes), num(u.pedidos), num(u.llamadas), num(u.avisos), num(u.errores),
    String(u.detector || '').slice(0, 60), num(u.llamadaSeg), num(u.llamadasSleep), num(u.llamadasCorte),
    celdaTexto_(String(u.diag || '').slice(0, 1800))];
}
function calleUso_(ses, b) {
  b = b || {};
  var adm = chatSesAdm_(ses); if (!adm) return { ok: false, error: 'session' };
  var lista = Array.isArray(b.usos) ? b.usos.slice(0, 60) : [b];
  var filas = lista.map(function (u) { return calleUsoFila_(adm.email, u); }).filter(Boolean);
  if (!filas.length) return { ok: false, error: 'falta inicio' };
  var sh = calleUsoHoja_(), ya = {};
  if (sh.getLastRow() > 1) sh.getRange(2, 2, sh.getLastRow() - 1, 2).getValues().forEach(function (r) { ya[r[0] + '|' + (r[1] instanceof Date ? r[1].toISOString() : String(r[1]))] = true; });
  var nuevas = filas.filter(function (f) { var k = f[1] + '|' + f[2]; if (ya[k]) return false; ya[k] = true; return true; });
  if (nuevas.length) sh.getRange(sh.getLastRow() + 1, 1, nuevas.length, CALLE_USO_CAB_.length).setValues(celdaSegura_(nuevas));
  return { ok: true, guardadas: nuevas.length };
}
/* calleUsoLeer { n? } → { ok, usos: [{ inicio, minutos, bateriaGastada, bateriaHora, despertares, falsos, despertaresHora,
   falsosHora, pedidos, llamadas, llamadaSeg, llamadasSleep, llamadasCorte }] }: las últimas salidas del principal, la más nueva primero (Ajustes → Uso de la app). Solo lee la hoja. */
function calleUsoLeer_(ses, b) {
  var adm = chatSesAdm_(ses); if (!adm) return { ok: false, error: 'session' };
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal.' };
  var n = Math.max(1, Math.min(30, Number(b && b.n) || 8));
  var sh = ssAlma_().getSheetByName('ALMA_CALLE_USO');
  if (!sh || sh.getLastRow() < 2) return { ok: true, usos: [] };
  var cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String), col = {};
  cab.forEach(function (c, i) { col[c] = i; });
  var mios = [adm.email].concat(adm.alternos || []);
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, cab.length).getValues().filter(function (r) { return mios.indexOf(String(r[col.usuario])) >= 0; });
  var de = function (r, k) { return col[k] == null || r[col[k]] === '' ? null : r[col[k]]; };
  var usos = v.slice(-n).reverse().map(function (r) {
    var ini = de(r, 'inicio');
    return { inicio: ini instanceof Date ? ini.toISOString() : String(ini || ''), minutos: de(r, 'minutos'), bateriaGastada: de(r, 'bateria_gastada'),
      bateriaHora: de(r, 'bateria_hora'), despertares: de(r, 'despertares'), falsos: de(r, 'falsos'),
      despertaresHora: de(r, 'despertares_hora'), falsosHora: de(r, 'falsos_hora'), pedidos: de(r, 'pedidos'),
      llamadas: de(r, 'llamadas'), llamadaSeg: de(r, 'llamada_seg'), llamadasSleep: de(r, 'llamadas_sleep'), llamadasCorte: de(r, 'llamadas_corte') };
  });
  return { ok: true, usos: usos };
}

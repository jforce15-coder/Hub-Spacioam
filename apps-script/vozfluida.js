/* ═══ VOZ LOCAL FLUIDA (Juan, 24-nov-2026) ═══════════════════════════════════════════════════════════════════════════
   «La voz local de Alma funciona bien, pero con todas las voces locales hay un problema: después de que hablo se escucha
   el typing y tardan muchísimo en responder. No funciona como una conversación fluida y es molesto.»
   Medido en llamadas reales (22 al 24-nov, canal calle, el que usa la voz local): cada turno pasaba por la secretaria
   completa y tardaba de 10 a 22 s; las 7 terminaron en «Esto toma un rato…» (el plazo de 15 s), hasta un «Perdón, me
   repites». Con el agente de prueba, una charla simple tarda 19-20 s. Apps Script no puede mandar la respuesta en partes
   (streaming), así que la app hace dos pasos y Alma habla en cuanto tiene la primera frase:
     1. calleRapida (esta acción, ~1-3 s): la charla de prueba sin IA (calleCharla_), las 5 preguntas instantáneas sin IA
        (instantaneas.js), y lo demás con el modelo rápido (VOZ_RAPIDO_MODELO_), un prompt corto, A la mano, la conversación
        reciente y SOLO herramientas de leer (las del camino rápido: rapidoSoloLeer_) más pasar_al_completo.
        Si contesta: { hablar } y la app lo dice (queda en el Chat con Alma como todo lo de la calle).
        Si pide hacer algo (enviar, programar, cambiar…: rapidoPideHacer_), fotos, a Claudio o la Guía de camino, o si el
        modelo rápido no puede: { pasar: true, puente } sin guardar nada. La app dice el puente («Claro, ya lo hago.»)
        con su voz local mientras pide la acción calle de siempre (la secretaria completa, con su plazo de 15 s).
     2. La app de Alma (alma-app VozFluidaReglas.swift): sin tecleo; si la respuesta tarda más de 1,5 s, una frase de espera (Decisión 044 (docs/decisiones/044-tecleo-solo-trabajando.md): el tecleo de la app solo suena cuando trabaja.)
        corta con la misma voz local (variada, nunca la misma seguida); el fin del turno de Juan más rápido.
   El tiempo de cada tramo de cada turno queda en VOZ_LOCAL_TIEMPOS (vozlocal.js, evento «turno»; robot voz_local).
   Check con dobles: .github/voz-fluida.js. FLUIDA_ON = 0 en las Propiedades lo apaga (todo va a la acción calle).
   SIN ESPERAS (Juan, 24-nov-2026, build 443: «Alma saluda y luego nunca responde»; la respuesta rápida tardaba 9-10 s y la
   app lo tomaba como «sin internet»): calleRapida no espera ningún candado (la sesión se comprueba aquí sin el candado del
   usuario: sesionRapida_; la cuenta de la voz híbrida no espera), lee la conversación reciente de la caché (fluidaHistoria_,
   al día con cada opGuardar_) y, si la app lo pide (guardar_aparte), no escribe en la hoja: la app manda { guardar } después.
   ms.p trae el tiempo de cada paso (robot voz_rapida_medir). Check: .github/voz-rapida-sin-candado.js. */
var FLUIDA_MS_ = 6000;          // tope del modelo rápido aquí: pasado esto, pasa a la secretaria completa (la app ya dijo su puente)
var FLUIDA_VUELTAS_ = 2;        // vueltas del modelo rápido (leer y contestar)
var FLUIDA_PALABRAS_ = 40;      // lo más largo que se dice (dos frases cortas)
var FLUIDA_HISTORIA_ = 8;       // mensajes recientes del Chat con Alma que ve el modelo rápido (de las últimas 6 h)
/* La segunda vuelta (leer y contestar) empieza solo si lo que va, la herramienta (lo que suele tardar) y otra vuelta del
   modelo como la que acaba de tardar caben en FLUIDA_MS_ menos este margen. Compuerta 30-nov (segunda ronda): antes era
   un tope fijo de 4 s para EMPEZAR la vuelta; con el modelo en 2-3,6 s casi nunca cabía y se pasaba a la secretaria, que
   tarda 8-26 s más. Pasar tarde cuesta mucho más que contestar en 5 s: la app ya dijo su frase de espera a los 1,5 s. */
var FLUIDA_MARGEN_MS_ = 500;
var FLUIDA_MAX_TOKENS_ = 1024;  // antes 600: el modelo rápido pensaba y se quedaba sin tokens («¿qué día cae el 8?», p11)
var FLUIDA_CORTE_ = '\n\n═══ ESTE TURNO (fuera de la caché) ═══\n';   // lo de antes va en la caché del system (claudeSystem_, agente.js)
var FLUIDA_HIST_TTL_ = 600;     // la conversación reciente en la caché (s); cada opGuardar_ la deja al día
var FLUIDA_SIN_CANDADO_ = false; // true mientras corre calleRapida: lo que cuenta algo de paso no espera el candado (vhContar_)
var FLUIDA_SES_MS_ = null;      // lo que tardó la sesión de esta petición (sesionRapida_), para ms.p
/* El prompt corto (el de siempre tiene ~40 000 caracteres y con él una charla tarda lo de una vuelta completa).
   Compuerta 30-nov (segunda ronda): Juan quiere que conteste ella misma lo simple. Antes decía «si no estás segura, pasa»
   y pasaba hasta un «vale, gracias» o una aclaración de lo que se acababa de decir; y una vez contestó con un pendiente
   de otro tema y una fecha inventada (p08). Ahora: contesta con lo que tiene, despídete si se despide, y pasa solo si
   pide hacer algo o si lo que pregunta no está en lo que tiene. */
var FLUIDA_SISTEMA_ = 'Ahora hablas por voz con un administrador. ' +
  'Habla en español simple, cálida y directa, como en una plática: 1 o 2 frases cortas (25 palabras como mucho), sin listas, sin markdown, sin enlaces, sin paréntesis, sin códigos ni emojis. ' +
  'Contesta tú lo que se responde con la FICHA DE LA LLAMADA, A LA MANO, LOS PRÓXIMOS DÍAS, lo que ya se dijo en esta plática o tus herramientas de leer: cómo vamos, los pendientes, qué día cae una fecha, aclarar o repetir algo. Di solo lo que leíste; si el dato tiene hora, di de cuándo es. ' +
  'Si solo agradece o se despide, despídete en una frase corta y no preguntes nada más. ' +
  'Si confirma o aclara lo que ya se dijo («me refiero a…, ¿verdad?»), contesta tú con sí o no y la aclaración, aunque sea de algo que está haciendo la secretaria. ' +
  'Si pregunta cómo usar algo o por qué falla el teléfono o el audio (audífonos, Bluetooth, volumen), da tú un consejo práctico corto. ' +
  'Si pregunta si alguien contestó o respondió, empieza diciendo claro si respondió y qué dijo, o que no ha respondido; nunca empieces con un sí o un no suelto. ' +
  'Si el dato tiene varias partes (un reembolso, un pago, un mensaje, una respuesta), dilas todas; si te falta una parte, no lo cuentes a medias: llama pasar_al_completo. ' +
  'Nunca contestes con un dato de otro tema ni inventes fechas, nombres o cifras: si lo que pregunta no está en lo que tienes, llama pasar_al_completo. ' +
  'Si te pide HACER algo (enviar, escribir, programar, crear, cambiar, cancelar, guardar, avisar, llamar), llama pasar_al_completo y no respondas. ' +
  'Nunca digas que hiciste algo. No te presentes ni saludes en cada turno.';
/* pasar_al_completo para la voz (el mismo nombre que RAPIDO_PASAR_, rapido.js; la descripción de la voz no dice «si no estás
   segura»: con ella el modelo rápido pasaba lo que sí podía contestar). */
var FLUIDA_PASAR_ = { name: 'pasar_al_completo', description: 'Pasa este pedido a la secretaria, que tiene todas las herramientas. Úsala solo si pide hacer algo (enviar, escribir, programar, crear, cambiar, cancelar, guardar, avisar) o si el dato que pide no está en lo que tienes ni lo da una de tus herramientas de leer. No la uses para agradecimientos, despedidas, confirmar o aclarar lo que ya se dijo, fechas del calendario ni consejos de cómo usar el teléfono o el audio.',
  input_schema: { type: 'object', properties: { motivo: { type: 'string', description: 'Por qué, en pocas palabras' } } } };
/* Despedida sin IA (compuerta 30-nov, p20: «vale, gracias» fue a la secretaria). Solo palabras de cierre y al menos una de
   gracias o adiós; si Alma acaba de proponer HACER algo («¿se lo mando?»), un «vale, gracias» puede ser un sí: entonces no. */
var FLUIDA_DESPEDIDAS_ = ['Con gusto. Aquí estoy cuando me necesites.', 'De nada. Aquí estoy para lo que necesites.', 'Con gusto. Que te vaya muy bien.'];
var FLUIDA_DESP_PALABRAS_RE_ = /^(?:no|vale|ok|okay|bueno|perfecto|listo|genial|excelente|super|sale|va|de|momento|por|ahora|el|nada|mas|eso|es|era|seria|todo|ya|muchas|muchisimas|mil|gracias|muy|amable|te|lo|agradezco|hasta|luego|pronto|manana|adios|bye|chao|chau|nos|vemos|igualmente|alma|entonces|asi|esta|bien|cuidate|que|descanses|buenas|noches|tardes|hablamos|y|tu|tambien)$/;
var FLUIDA_DESP_CIERRE_RE_ = /\b(?:gracias|adios|bye|chao|chau|nos vemos|hasta luego|hasta pronto|hasta manana|eso es todo|eso seria todo|es todo|nada mas|cuidate|que descanses|buenas noches|hablamos)\b/;
function fluidaDespedida_(pedido, ultimaAlma, semilla) {
  var n = rapidoNorm_(pedido).replace(/\?/g, ' ').trim(); if (!n) return '';
  var ps = n.split(/\s+/); if (ps.length > 10 || !FLUIDA_DESP_CIERRE_RE_.test(n) || !ps.every(function (w) { return FLUIDA_DESP_PALABRAS_RE_.test(w); })) return '';
  var u = String(ultimaAlma || '');
  if (/\?\s*$/.test(u) && rapidoPideHacer_(u) && /^(?:vale|ok|okay|bueno|perfecto|listo|genial|excelente|super|sale|va)\b/.test(n)) return '';
  return FLUIDA_DESPEDIDAS_[Math.abs(Number(semilla) || 0) % FLUIDA_DESPEDIDAS_.length];
}
/* Los próximos días con su día de la semana (sin IA ni pensar: «¿qué día cae el 8?», p11). hoy: 'yyyy-MM-dd'. */
var FLUIDA_DIAS_N_ = 21, FLUIDA_DIA_NOMBRE_ = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  FLUIDA_MES_NOMBRE_ = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
function fluidaDias_(hoy, n) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(hoy || '')); if (!m) return '';
  var out = [];
  for (var i = 0; i < (n || FLUIDA_DIAS_N_); i++) {
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + i));
    /* Hoy y mañana, en letras (fechahablada.js; guardia 25-dic-2026, #2232: con «25» la voz dijo «quince»). */
    var hab = i < 2 && typeof fechaHablada_ == 'function' ? fechaHablada_(d.toISOString().slice(0, 10), { sinAnio: i }) : '';
    out.push((i === 0 ? 'hoy ' : i === 1 ? 'mañana ' : '') + (hab || FLUIDA_DIA_NOMBRE_[d.getUTCDay()] + ' ' + d.getUTCDate() + ' de ' + FLUIDA_MES_NOMBRE_[d.getUTCMonth()]));
  }
  return 'LOS PRÓXIMOS DÍAS: ' + out.join(', ') + '.';
}
/* «¿Qué día cae el 8?» / «¿qué día es el ocho o el nueve?» / «ocho o nueve, ¿qué día cae?»: el día de la semana, exacto y
   sin IA (p11 de la compuerta: el modelo se iba por las ramas y, sin la regla, dijo «el ocho de noviembre es sábado»: era
   domingo). Solo días del 1 al 31 (en número o en letra), con o sin «de <mes>»; si la pregunta trae otra cosa (una
   reserva, un nombre, «quién»), no contesta y sigue el camino normal.
   Compuerta 30-nov, tercera ronda: la pregunta real era «Ocho o nueve, ¿qué, qué día cae?» (los días ANTES de «qué día
   cae») y la regla solo leía «qué día cae el 8»; y Alma acababa de decir «regresar el ocho o nueve» de noviembre.
   El mes: el de la pregunta; si no trae, el único mes que nombró Alma en lo último que dijo (ultimaAlma); si tampoco,
   la fecha más cercana desde hoy. Con mes, el año más cercano a hoy (y «cayó» si ya pasó). hoy: 'yyyy-MM-dd'. */
var FLUIDA_NUM_ = { uno: 1, primero: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12,
  trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiuno: 21, veintiun: 21,
  veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29,
  treinta: 30, treintayuno: 31 };
/* LA FECHA DE HOY, en toda ficha de llamada (vozInicio_). Juan, 25-dic-2026: la ficha solo traía la hora, Alma dijo «viernes
   quince» en Navidad y la repitió dos veces después de corregida. El número va también en palabras: la voz lo adivinaba. */
function vozFechaHoy_(adm, ms) {
  var z = CFG.TZ; try { if (adm) z = jornadaZona_(adm) || z; } catch (e) {}
  var d = new Date(Utilities.formatDate(new Date(ms || Date.now()), z, 'yyyy-MM-dd') + 'T12:00:00Z'), n = d.getUTCDate();
  if (!n) return '';
  return '\n\nHOY ES ' + CALENDARIO_DIAS_[d.getUTCDay()] + ' ' + n + ' (' + Object.keys(FLUIDA_NUM_).filter(function (k) { return FLUIDA_NUM_[k] === n; })[0].replace('tay', 'ta y ') + ') de ' + CALENDARIO_MESES_[d.getUTCMonth()] + ' de ' + d.getUTCFullYear() + '. Si te corrigen la fecha, vuelve a leerla aquí: nunca repitas la que dijiste.';
}
var FLUIDA_FECHA_RE_ = /^(?:y |pero |oye |alma |entonces |una pregunta )*(?:que|cual|en que) dia (?:de la semana )?(?:cae|caen|es|son|seria|serian|sera|seran|toca|tocan|queda|quedan) (?:el |los )?(.+?)$/;
var FLUIDA_FECHA_ANTES_RE_ = /^(?:y |pero |oye |alma |entonces |una pregunta |el |los )*(.+?) (?:que |y |en )*(?:que|cual) dias? (?:de la semana )?(?:cae|caen|es|son|seria|serian|sera|seran|toca|tocan|queda|quedan)$/;
var FLUIDA_MES_RE_ = /\b(?:de )?(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\b/g;
function fluidaMesIdx_(m) { return m === 'setiembre' ? 8 : FLUIDA_MES_NOMBRE_.indexOf(m); }
/* El pedido → { dias: [8, 9], mes: 10 } (mes -1 si no lo dice) o null si no es esta pregunta. Pura. */
function fluidaFechaPartes_(pedido) {
  var n = rapidoNorm_(pedido).replace(/[?¿!.,]/g, ' ').replace(/treinta y uno/g, 'treintayuno').replace(/\s+/g, ' ').trim();
  var m = FLUIDA_FECHA_RE_.exec(n) || FLUIDA_FECHA_ANTES_RE_.exec(n); if (!m) return null;
  var resto = m[1], meses = [];
  resto = resto.replace(FLUIDA_MES_RE_, function (x, mes) { meses.push(fluidaMesIdx_(mes)); return ' '; });
  if (meses.some(function (k) { return k !== meses[0]; })) return null;   // dos meses distintos: que lo conteste el camino normal
  var partes = resto.replace(/\b(?:de este mes|este mes|del mes|que viene|proximo|dia)\b/g, ' ').trim().split(/\s+(?:o|y|u|e)\s+(?:el\s+)?|\s*,\s*/).map(function (x) { return x.trim(); }).filter(Boolean);
  if (!partes.length || partes.length > 3) return null;
  var dias = [];
  for (var i = 0; i < partes.length; i++) {
    var t = partes[i].replace(/^el\s+/, ''), k = /^\d{1,2}$/.test(t) ? Number(t) : FLUIDA_NUM_[t];
    if (!k || k < 1 || k > 31) return null;   // cualquier otra palabra (un nombre, una reserva): no es esta pregunta
    dias.push(k);
  }
  return { dias: dias, mes: meses.length ? meses[0] : -1 };
}
/* El único mes que nombra un texto (lo último que dijo Alma) → su índice, o -1 si no nombra ninguno o nombra varios. Pura. */
function fluidaMesUnico_(texto) {
  var vistos = []; String(rapidoNorm_(texto)).replace(FLUIDA_MES_RE_, function (x, mes) { var k = fluidaMesIdx_(mes); if (vistos.indexOf(k) < 0) vistos.push(k); return x; });
  return vistos.length === 1 ? vistos[0] : -1;
}
function fluidaFecha_(pedido, hoy, ultimaAlma) {
  var m0 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(hoy || '')); if (!m0) return '';
  var q = fluidaFechaPartes_(pedido); if (!q) return '';
  var mes = q.mes >= 0 ? q.mes : fluidaMesUnico_(ultimaAlma), base = Date.UTC(+m0[1], +m0[2] - 1, +m0[3]), dichos = [];
  q.dias.forEach(function (k, j) {
    var f = null, d = 0;
    if (mes >= 0) {
      [-1, 0, 1].forEach(function (dy) {   // el año más cercano a hoy (el 8 de noviembre, a fin de noviembre: el que acaba de pasar)
        var c = new Date(Date.UTC(+m0[1] + dy, mes, k)); if (c.getUTCDate() !== k) return;
        var dd = Math.round((c.getTime() - base) / 86400000); if (!f || Math.abs(dd) < Math.abs(d)) { f = c; d = dd; }
      });
    } else {
      for (var i = 0; i < 62 && !f; i++) { var c2 = new Date(base + i * 86400000); if (c2.getUTCDate() === k) { f = c2; d = i; } }
    }
    if (!f) return;
    var cuando = d === 0 ? ' (hoy)' : d === 1 ? ' (mañana)' : d === -1 ? ' (ayer)' : '';
    dichos.push(j ? k + ', ' + FLUIDA_DIA_NOMBRE_[f.getUTCDay()] + cuando : 'El ' + k + (mes >= 0 ? ' de ' + FLUIDA_MES_NOMBRE_[mes] : '') + (d < 0 ? ' cayó en ' : ' cae en ') + FLUIDA_DIA_NOMBRE_[f.getUTCDay()] + cuando);
  });
  if (dichos.length !== q.dias.length) return '';
  return dichos.length === 1 ? dichos[0] + '.' : dichos.slice(0, -1).join(', ') + ' y el ' + dichos[dichos.length - 1] + '.';
}
/* Lo que se contesta sin pasar (compuerta 30-nov, tercera ronda: p12 y p13 «pasa a la secretaria sin responder»):
   · 'aclara': Juan confirma o aclara lo que se está diciendo («con facturas me refiero a las que tenemos que emitir,
     ¿verdad?»). El modelo veía que el tema era algo que la secretaria estaba haciendo y pasaba.
   · 'ayuda': cómo usar o por qué falla el audio del teléfono («¿por qué el audio no sale por mis audífonos?»): un consejo
     práctico, sin datos del negocio. El modelo pasaba porque «no está en lo que tienes».
   En esos dos el modelo rápido va SIN pasar_al_completo (no puede pasar: contesta); si aun así no sabe o dice que lo hizo,
   fluidaRespuesta_ lo frena y pasa igual. → 'aclara' | 'ayuda' | ''. Pura. */
var FLUIDA_ACLARA_RE_ = /\b(?:me refiero|te refieres|se refiere|nos referimos|quise decir|quiero decir|quieres decir|hablas de|hablamos de|estamos hablando de)\b/;
var FLUIDA_AYUDA_RE_ = /\b(?:por que|como)\b.*\b(?:audio|sonido|auriculares?|audifonos?|cascos|bluetooth|volumen|altavoz|bocina|microfono)\b/;
var FLUIDA_SOLO_CONTESTA_ = {
  aclara: 'ESTE TURNO: confirma o aclara lo que ya se dijo. Contesta tú en una frase: sí o no y la aclaración, con lo que ya se dijo en esta plática. No digas que hiciste nada.',
  ayuda: 'ESTE TURNO: pregunta cómo usar o por qué falla el audio del teléfono. Da tú un consejo práctico corto (por ejemplo: revisar en el centro de control a dónde sale el audio, o reconectar el Bluetooth). No digas que revisaste nada.'
};
function fluidaSoloContesta_(pedido) {
  var n = rapidoNorm_(pedido);
  if (/\?/.test(n) && FLUIDA_ACLARA_RE_.test(n)) return 'aclara';
  if (FLUIDA_AYUDA_RE_.test(n)) return 'ayuda';
  return '';
}
/* El motivo de pasar (en «por»: voz_traza y la compuerta lo muestran; así se ve POR QUÉ el modelo pidió el completo). */
function fluidaPorPasar_(u) { return 'pidió el completo' + (u && u.input && u.input.motivo ? ': ' + String(u.input.motivo).slice(0, 60) : ''); }
/* El modelo rápido de la voz piensa solo si VOZ_RAPIDO_PENSAR = 1 (de fábrica no: ver claudeTools_, agente.js). */
function fluidaPensar_() { try { return String(PropertiesService.getScriptProperties().getProperty('VOZ_RAPIDO_PENSAR') || '') === '1'; } catch (e) { return false; } }
/* Lo que la app dice mientras la secretaria trabaja (el puente): corto, natural, distinto cada vez. */
var FLUIDA_PUENTES_ = {
  hacer: ['Claro, ya lo hago.', 'Perfecto, déjame hacerlo.', 'Claro, en eso estoy.', 'Dame un momento y lo hago.'],
  leer: ['Déjame revisar.', 'A ver, déjame ver.', 'Dame un segundo, lo busco.', 'Ya lo reviso.']
};
/* Los puentes son fijos: la app de Alma los guarda con la voz de Alma (VozHibridaReglas.puentes) y uno nuevo sonaría con la
   voz local en plena llamada híbrida. Si cambias esta lista, cámbiala también en la app. */

function fluidaOn_() { try { return String(PropertiesService.getScriptProperties().getProperty('FLUIDA_ON') || '1') !== '0'; } catch (e) { return true; } }
/* Sin la nota que agrega la app («(Nota de la app: …)», p. ej. en conferencia): decide solo lo que dijo Juan. */
function fluidaPedido_(texto) { return String(texto || '').replace(/\n?\(Nota de la app:[\s\S]*$/, '').trim(); }

/* ¿Por dónde va? → 'rapida' (el modelo rápido) · 'hacer' (la secretaria completa) · 'completo' (fotos, Claudio, la Guía).
   Pura: la prueba el check. Compuerta de la voz híbrida (30-nov-2026), tres caminos equivocados que se arreglan aquí, en
   el único lugar (la voz local y la híbrida usan este mismo):
     · «Activar navegación hacia…» iba al modelo rápido: ahora la Guía de camino lo reconoce (guiaPideCamino_, guia.js).
     · «¿Te contestó?» iba a la secretaria como «hacer»: un verbo de hacer en pasado (él o ellos) dentro de una pregunta
       es leer (rapidoSinPasado_, rapido.js). Sin signo de pregunta sigue siendo hacer (en la duda, la secretaria).
     · «Los pagos ya se hicieron» iba al modelo rápido: Juan avisa que algo ya pasó y hay que anotarlo (rapidoAvisaHecho_).
     · «Muéstrame los pendientes» iba como fotos: por voz, «muéstrame» solo es ver algo si nombra fotos, video o pantalla
       (RAPIDO_VER_RE_); lo demás es leer y lo contesta ella. */
/* Tipo de solicitud (Juan, 5-dic-2026; solicitudtipo.js): tipo es el que decidió solicitudTipo_ (Jev primero); sin tipo,
   las reglas de respaldo (solicitudTipoReglas_), así la función sigue pura para la compuerta y el check. Acción y compuesta
   van a la secretaria (la compuesta empieza ahí buscando con el modelo rápido); búsqueda, información y charla, aquí. */
function fluidaDecide_(texto, tipo) {
  var p = fluidaPedido_(texto); if (!p) return 'completo';
  if (typeof calleClaudio_ === 'function' && calleClaudio_(p)) return 'completo';
  if (typeof guiaPideCamino_ === 'function' && guiaPideCamino_(p)) return 'completo';
  tipo = tipo || solicitudTipoReglas_(p);
  if (tipo === 'accion' || tipo === 'compuesta') return 'hacer';
  if (RAPIDO_VER_RE_.test(rapidoNorm_(p))) return 'completo';
  return 'rapida';
}
/* El puente para lo que va a la secretaria: el de su tipo, distinto del anterior (semilla = la hora o la prueba). */
function fluidaPuente_(tipo, semilla, anterior) {
  var l = FLUIDA_PUENTES_[tipo === 'hacer' ? 'hacer' : 'leer'], i = Math.abs(Number(semilla) || 0) % l.length;
  if (l[i] === anterior) i = (i + 1) % l.length;
  return l[i];
}
/* Lo que dijo el modelo rápido → la frase para decir, o '' si no sirve (pasa a la secretaria). pedido: lo que dijo Juan.
   Compuerta 30-nov, tercera ronda:
   · p07: contaba un dato a medias («No veo más detalle. ¿Quieres que lo revise con calma?») y el reembolso se quedaba
     fuera. Si dice que no tiene el resto u ofrece ir a revisarlo, no lo tiene completo: pasa (FLUIDA_A_MEDIAS_RE_).
   · p10: a «¿te contestó?» abrió con «Sí, Gabriel está en la lista…»: un sí que no decía si hubo respuesta. A esa
     pregunta, la primera frase tiene que hablar de la respuesta (contestó, respondió, no ha respondido…); si no, pasa. */
var FLUIDA_A_MEDIAS_RE_ = /\bno (?:veo|tengo|encuentro|aparece|sale)(?: aqui)?(?: (?:mas|el|los|la|las|su|sus))? (?:detalles?|texto|informacion|datos|respuesta)\b|\bno tengo aqui\b|\bno veo mas\b|\b(?:quieres|te parece|deseas) que (?:lo |la |los |las |le |te )?(?:revise|busque|confirme|cheque|verifique|averigue)\b/;
var FLUIDA_PREG_RESPUESTA_RE_ = /\b(?:contesto|respondio|contestaron|respondieron|ha contestado|ha respondido|han contestado|han respondido)\b/;
var FLUIDA_DICE_RESPUESTA_RE_ = /respond|contest|respuesta|escribi|silencio/;
function fluidaRespuesta_(txt, pedido) {
  var t = String(txt || '').trim(); if (!t) return '';
  /* Sin pensar, el modelo a veces escribe la llamada a una herramienta o una etiqueta en el texto: eso no se dice. */
  if (/pasar_al_completo|<\/?[a-z_]+[^>]*>|\b[a-z]+_[a-z_]+\s*\(/i.test(t)) return '';
  var n = rapidoNorm_(t);
  if (VOZ_RAPIDO_HECHO_RE_.test(n) || VOZ_RAPIDO_NO_SABE_RE_.test(n) || FLUIDA_A_MEDIAS_RE_.test(n)) return '';
  var pn = rapidoNorm_(pedido);
  if (/\?/.test(pn) && FLUIDA_PREG_RESPUESTA_RE_.test(pn) && !FLUIDA_DICE_RESPUESTA_RE_.test(rapidoNorm_((/^[^.!?]*[.!?]?/.exec(t) || [''])[0]))) return '';
  if (typeof escalarNoPudo_ === 'function') { try { if (escalarNoPudo_(t, null)) return ''; } catch (e) {} }
  return calleCorto_(calleUnaVez_(calleLimpiar_(t)), FLUIDA_PALABRAS_);
}

/* calleRapida { texto, alter?, especulativo?, puente_anterior? } → { ok, hablar } o { ok, pasar: true, puente, por } · siempre
   ms { total, ia, via }. PENSAR ANTES (Duplex A, Juan 24-nov-2026): con especulativo la app la pide con el texto parcial del
   dictado, antes de que Juan termine; aquí nada se guarda (solo lee: el modelo rápido no tiene herramientas que escriban).
   Si el texto final coincide, la app usa esa respuesta y manda { guardar: { texto, hablar } } para dejarla en el chat. */
function calleRapida_(ses, b) {
  var antes = FLUIDA_SIN_CANDADO_, antesUso = USO_LUEGO_;
  FLUIDA_SIN_CANDADO_ = true;   // nada de aquí espera un candado (Juan, 24-nov-2026)
  USO_LUEGO_ = true;            // el uso de la IA se anota después (usoLuegoVolcar_), no abre la hoja en el turno
  try {
    var o = calleRapidaNucleo_(ses, b);
    if (b && b.turno) { try { calleParMarcarDe_(ses, b, o); } catch (e) { console.error('calleParMarcarDe_: ' + e); } }   // la secretaria en paralelo espera esto (vozparalelo.js)
    if (o && typeof calleParOn_ === 'function') o.paralelo = calleParOn_() ? 1 : 0;   // la app pide la secretaria a la vez solo si el Hub lo dice (vozparalelo.js)
    if (o && typeof vozChicoUrlApp_ === 'function') o.chico = vozChicoUrlApp_();   // la app pide primero al Hub chico de la voz ('' = aquí) (vozchico.js)
    return o;
  } finally { FLUIDA_SIN_CANDADO_ = antes; USO_LUEGO_ = antesUso; }
}
function calleRapidaNucleo_(ses, b) {
  b = b || {};
  var t0 = PETICION_T0_ && Date.now() - PETICION_T0_ < 60000 ? PETICION_T0_ : Date.now();
  var ms = { ia: 0, n: 0, p: {} }, tP = Date.now(), paso = function (k) { var n = Date.now(); ms.p[k] = (ms.p[k] || 0) + n - tP; tP = n; };
  if (FLUIDA_SES_MS_ != null) ms.p.ses = FLUIDA_SES_MS_;
  var llega = b.especulativo ? null : calleLlegadaMedir_(b.t_envio); if (llega != null) ms.llega = llega;   // red + arranque del Hub (y se aprende para el plazo de la secretaria, vozsecretaria.js)
  var adm = chatSesAdm_(ses); paso('adm'); if (!adm) return { ok: false, error: 'session' };
  if (b.guardar && typeof b.guardar === 'object') {
    var gt = String(b.guardar.texto || '').trim().slice(0, 2000), gh = String(b.guardar.hablar || '').trim().slice(0, 600);
    if (b.turno) calleParMarcar_(adm, b.turno, 'contesto', '');   // la rápida (Hub chico o pensada antes) ya contestó: la secretaria en paralelo se va (vozparalelo.js)
    if (gt && gh) calleGuardarCharla_(adm, gt, gh, b.turno);   // con turno: si la secretaria ya lo tomó, sin el mensaje de Juan dos veces (vozparalelo.js)
    return { ok: true, guardado: !!(gt && gh) };
  }
  if (b.senal && typeof b.senal === 'object') return calleParSenal_(adm, b.senal);   // la app avisa el veredicto de una rápida que no fue de este Hub (vozparalelo.js)
  /* En especulativo no se guarda nada; con guardar_aparte (la app nueva) tampoco aquí: la app manda { guardar } en cuanto
     tiene la respuesta, en otra petición, y así esta no espera a la hoja. */
  var porGuardar = false;
  var guardar = b.especulativo ? function () {} : b.guardar_aparte ? function () { porGuardar = true; } : function (a, t, h) { var tG = Date.now(); calleGuardarCharla_(a, t, h, b.turno); ms.p.guardar = Date.now() - tG; tP = Date.now(); };
  var texto = String(b.texto || '').trim().slice(0, 2000), pedido = fluidaPedido_(texto);
  var fin = function (o, via) {
    if (o.hablar && typeof vozGifPoner_ === 'function') vozGifPoner_(adm, o, pedido);   // el GIF de la emoción (gif.js; Juan, 5-dic-2026)
    if (o.hablar && b.voz_hibrida && !b.especulativo && typeof vozHibridaPoner_ === 'function') { var tH = Date.now(); vozHibridaPoner_(adm, o, t0); ms.voz = Date.now() - tH; }   // voz híbrida (#1012)
    if (porGuardar && o.hablar) o.por_guardar = true;
    ms.via = via; ms.total = Date.now() - t0; o.ms = ms; try { console.log('calleRapida ms ' + JSON.stringify(ms)); } catch (e) {}
    if (!b.especulativo) calleTraza_('calle_rapida', ms, o.ok !== false);   // en voz_traza (vozsecretaria.js); lo especulativo no
    return o; };
  var pasar = function (tipo, por, marcar) { if (marcar) calleYaRapidaMarcar_(adm, texto, por); return fin({ ok: true, pasar: true, puente: fluidaPuente_(tipo, Date.now() / 1000 | 0, b.puente_anterior), por: por }, 'pasa: ' + por); };
  if (!pedido) return { ok: false, error: 'falta el texto', hablar: 'No te escuché bien. ¿Me lo repites?' };
  if (!fluidaOn_()) return pasar('leer', 'apagado (FLUIDA_ON = 0)');
  if (b.alter && maricarmenAlter_({ alter: b.alter }, esAdminPrincipal_(adm))) return pasar('leer', 'Maricarmen');   // su Weebo 3 y su nombre: la secretaria
  /* La charla de prueba, sin IA (como la acción calle). */
  var ch = calleCharla_(pedido); paso('charla');
  if (ch) { guardar(adm, texto, ch); return fin({ ok: true, hablar: ch }, 'sin IA'); }
  /* «¿Alguna noticia?» con algo por detrás (o el mismo pedido otra vez): su estado, sin IA y sin otro trabajo (segundoplano.js). */
  var spE = null; if (!b.especulativo) { try { spE = spEstado_(adm, texto); } catch (e) { console.error('spEstado_: ' + e); } } paso('estado');
  if (spE) { guardar(adm, texto, spE.hablar); return fin({ ok: true, hablar: spE.hablar }, 'estado de segundo plano'); }
  /* En vivo (turnovivo.js): el estado de un envío o un tema con hechos, ya; el «sí» a un borrador y la respuesta a lo que Alma
     acaba de preguntar pasan directo a la secretaria (el modelo rápido no tiene con qué y se comía hasta 16 s). */
  var vq = null; if (!b.especulativo) { try { vq = vivoRapida_(adm, texto); } catch (e) { console.error('vivoRapida_: ' + e); } } paso('vivo');
  if (vq && vq.pasar) return pasar('hacer', vq.por, true);
  if (vq && vq.hablar) { guardar(adm, texto, vq.hablar); return fin({ ok: true, hablar: vq.hablar }, 'en vivo: ' + vq.por); }
  /* Una despedida o un «gracias» solo: se despide sin IA (nunca a la secretaria). Lo último que dijo Alma: de la historia
     de la compuerta o del Chat con Alma (caché), solo si suena a despedida. */
  var ua = null, ultimaAlma = function () {   // lo último que dijo Alma (solo se lee si hace falta: puede abrir la hoja del chat)
    if (ua === null) { ua = ''; var hd = b.especulativo && Array.isArray(b.historia) ? b.historia : null; try { ua = ((hd || fluidaHistoria_(adm) || []).filter(function (m) { return m && m.de !== 'yo'; }).pop() || {}).texto || ''; } catch (e) {} }
    return ua; };
  if (FLUIDA_DESP_CIERRE_RE_.test(rapidoNorm_(pedido))) {
    var desp = fluidaDespedida_(pedido, ultimaAlma(), Date.now() / 1000 | 0); paso('despedida');
    if (desp) { guardar(adm, texto, desp); return fin({ ok: true, hablar: desp }, 'despedida'); }
  }
  /* «¿Qué día cae el 8?» / «ocho o nueve, ¿qué día cae?»: exacto, sin IA, con el mes del que se venía hablando. */
  var fch = ''; try { if (fluidaFechaPartes_(pedido)) fch = fluidaFecha_(pedido, Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd'), ultimaAlma()); } catch (e) {} paso('fecha');
  if (fch) { guardar(adm, texto, fch); return fin({ ok: true, hablar: fch }, 'fecha'); }
  var sTipo = solicitudTipo_(texto), camino = fluidaDecide_(texto, sTipo.tipo); paso('decide');   // el tipo, una vez (Jev primero; solicitudtipo.js)
  ms.tipo = sTipo.tipo; ms.portero = sTipo.por; if (sTipo.ms != null) ms.jev_ms = sTipo.ms;
  if (camino !== 'rapida') return pasar(camino === 'hacer' ? 'hacer' : 'leer', camino);
  if (typeof complPuede_ === 'function' && complPuede_(adm, pedido)) return pasar('hacer', 'puede completar un pedido en proceso', !b.especulativo);   // la secretaria sí lo puede sumar (complementos.js). Decisión 176 (docs/decisiones/176-las-conversaciones-se-hablan.md)
  /* Las preguntas instantáneas (ruta, operación, una reserva, un código, tareas), sin IA. */
  try {
    var inst = instResponder_(adm, pedido, 'calle', b.compuerta ? { soloLeer: true } : null); paso('inst');   // la compuerta no mueve La lista
    if (inst && inst.texto) { var hi = calleCorto_(calleLimpiar_(inst.texto), FLUIDA_PALABRAS_); if (hi) { guardar(adm, texto, hi); instUsada_(inst.tipo); return fin({ ok: true, hablar: hi }, 'instantánea'); } }
  } catch (e) { console.error('calleRapida inst: ' + (e.stack || e)); }
  paso('inst');
  /* El modelo rápido, con lo reciente del chat y A la mano. */
  var res = '', por = '';
  if (b.turno && !b.especulativo && typeof calleParCurso_ === 'function') { try { calleParCurso_(adm, b.turno, t0); } catch (e) {} paso('curso'); }   // la secretaria en paralelo la espera mientras piensa (vozparalelo.js, parte 2)
  try {
    AG_MS_ = ms;
    /* historia: la compuerta de la voz híbrida (vozhibrida.js) manda lo que se dijo antes en ESA llamada, como lo tendría
       una llamada real (antes iba sin nada y las preguntas que dependen de lo anterior, «¿y alguno de esos…?», no tenían
       con qué). Solo en especulativo (no guarda nada). */
    var hist = b.especulativo && Array.isArray(b.historia) ? b.historia.slice(-FLUIDA_HISTORIA_) : b.especulativo && b.sin_historia ? [] : null;
    var r = fluidaModelo_(adm, texto, pedido, t0, { historia: hist, armarFicha: !!(b.especulativo && b.compuerta) }, ms.p);
    res = r.hablar; por = r.por;
  } catch (e) { console.error('calleRapida_: ' + (e.stack || e)); por = 'error'; }
  finally { AG_MS_ = null; tP = Date.now(); }
  if (!res) return pasar('leer', por || 'no pudo', true);   // ya probó instantáneas y el modelo rápido: la secretaria no lo repite (vozsecretaria.js)
  guardar(adm, texto, res);
  return fin({ ok: true, hablar: res }, 'rapida');
}

/* Una o dos vueltas del modelo rápido → { hablar } o { hablar: '', por }. p: el tiempo de cada paso (ms.p).
   o: { historia: [{ de, texto }] (en vez del Chat con Alma; [] = sin nada), armarFicha (la compuerta: si la Ficha de la
   llamada no está en la caché, se arma aquí) }. */
function fluidaModelo_(adm, texto, pedido, t0, o, p) {
  o = o && typeof o === 'object' ? o : {}; p = p || {}; var tP = Date.now(), paso = function (k) { var n = Date.now(); p[k] = (p[k] || 0) + n - tP; tP = n; };
  var hoy = Utilities.formatDate(ahora_(), CFG.TZ, 'EEEE d MMM yyyy, HH:mm');
  var quien = ''; try { quien = almaIdentidad_() + '\n'; } catch (e) {}   // la identidad, de la fuente única (playbooks/alma.json)
  /* Lo fijo en la llamada primero (el prompt corto, quién habla y la Ficha de la llamada) y con la marca de caché; después
     del corte, lo que cambia en cada turno (la hora, los próximos días, La lista de la caché y A la mano del pedido).
     Compuerta 30-nov (segunda ronda): la hora iba antes de la ficha y A la mano depende del pedido, así que la caché del
     prompt nunca servía y cada turno pagaba leer todo otra vez. */
  var sys = quien + FLUIDA_SISTEMA_ + '\nADMINISTRADOR: ' + adm.nombre + (adm.principal ? ' (administrador principal)' : '');
  paso('sistema');
  /* La Ficha de la llamada (la Conversación del día y A la mano, lo mismo que recibe el agente al empezar): la guarda la
     ficha de inicio (vozInicio_) y aquí solo se lee de la caché. Con ella contesta lo simple sin herramientas. */
  sys += fluidaFichaBloque_(adm, !!o.armarFicha);
  paso('ficha');
  var dia = ''; try { dia = Utilities.formatDate(ahora_(), CFG.TZ, 'yyyy-MM-dd'); } catch (e) {}
  /* La fecha en letras (fechahablada.js, #2232): «Friday 25 Dec» en cifras y en inglés se leía mal; la hora sigue igual. */
  var hoyL = typeof fechaHoyLinea_ == 'function' && fechaHoyLinea_();
  sys += FLUIDA_CORTE_ + (hoyL ? hoyL + ' HORA: ' + hoy.slice(-5) + '.' : 'HOY: ' + hoy + ' (hora de Guatemala).') + (dia ? '\n' + fluidaDias_(dia) : '');
  if (typeof listaVozResumen_ === 'function') { try { sys += listaVozResumen_(adm) || ''; } catch (e) {} }   // La lista, solo si ya está en la caché (lista.js)
  if (typeof amanoBloque_ === 'function') { try { sys += amanoBloque_(adm, pedido) || ''; } catch (e) {} }
  if (typeof complChico_ === 'function') { try { sys += complChico_(adm); } catch (e) {} }   // lo que sigue en proceso: un dato para eso, a la secretaria (complementos.js)
  var solo = fluidaSoloContesta_(pedido); if (solo) sys += '\n\n' + FLUIDA_SOLO_CONTESTA_[solo];   // después del corte: la caché no cambia
  paso('amano');
  /* La conversación reciente (Chat con Alma, últimas 6 h): así «¿me repites?» o «¿y mañana?» tienen sentido. */
  var corte = Date.now() - 6 * 3600000, msgs = [];
  var histL = (Array.isArray(o.historia) ? o.historia.map(function (m) { return { ts: new Date().toISOString(), de: m.de, texto: m.texto }; }) : fluidaHistoria_(adm) || [])
    .filter(function (m) { return new Date(m.ts).getTime() >= corte; }).slice(-FLUIDA_HISTORIA_);
  histL.forEach(function (m) {
    var rol = m.de === 'yo' ? 'user' : 'assistant', t = String(m.texto || '').slice(0, 600) || '…';
    if (msgs.length && msgs[msgs.length - 1].role === rol) msgs[msgs.length - 1].content += '\n\n' + t; else msgs.push({ role: rol, content: t });
  });
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (msgs.length && msgs[msgs.length - 1].role === 'user') msgs.push({ role: 'assistant', content: '(continúo)' });
  msgs.push({ role: 'user', content: texto });
  paso('historia');
  var herr = rapidoSoloLeer_(agHerramientas_()), nombres = herr.map(function (t) { return t.name; });
  if (!solo) herr = herr.concat([FLUIDA_PASAR_]);   // en lo que se contesta (aclarar, ayuda del audio) no puede pasar: contesta
  var ctx = { adm: adm, hechas: [], llamadas: [], _cfg: null, cfg: function () { if (!this._cfg) this._cfg = epiSnap_(false); return this._cfg; } };
  var limite = t0 + FLUIDA_MS_;
  paso('herramientas');
  for (var v = 0; v < FLUIDA_VUELTAS_; v++) {
    if (v && Date.now() > limite) return { hablar: '', por: 'tiempo' };
    var tM = Date.now();
    var j = claudeTools_(rapidoModelo_(), sys, msgs, herr, FLUIDA_MAX_TOKENS_, { sinTemperatura: true, esfuerzo: 'low', sinPensar: !fluidaPensar_(), corte: FLUIDA_CORTE_, funcion: 'Voz local · rápida' });
    var modeloMs = Date.now() - tM;
    paso('modelo' + (v + 1));
    if (!j || j.stop_reason === 'refusal' || j.stop_reason === 'max_tokens') return { hablar: '', por: !j ? 'falló la API' : j.stop_reason };
    var bloques = j.content || [], usos = bloques.filter(function (x) { return x.type === 'tool_use'; });
    msgs.push({ role: 'assistant', content: bloques });
    if (!usos.length) {
      var h = fluidaRespuesta_(bloques.filter(function (x) { return x.type === 'text'; }).map(function (x) { return x.text; }).join(' '), pedido);
      /* Una pregunta, una vez (repregunta.js; Juan, 18-dic-2026, #1948: en conferencia repitió la misma pregunta a cada
         «vale»): si vuelve a preguntar lo que ya preguntó, pasa a la secretaria, que tiene el guardia completo. */
      var rpF = ''; try { rpF = h && typeof repregRepetida_ === 'function' ? repregRepetida_(repregContexto_(histL, pedido), h) : ''; } catch (e) { console.error('fluida repregunta: ' + e); }
      if (rpF) return { hablar: '', por: 'repregunta' };
      return h ? { hablar: h } : { hablar: '', por: 'no supo' };
    }
    var pide = usos.map(function (u) { return u.name; }).join(', ');   // en «por»: qué quería leer (voz_traza y la compuerta)
    var pasa = usos.filter(function (u) { return u.name === FLUIDA_PASAR_.name; })[0];
    if (pasa) return { hablar: '', por: fluidaPorPasar_(pasa) };
    if (usos.some(function (u) { return nombres.indexOf(u.name) < 0; })) return { hablar: '', por: 'otra herramienta: ' + pide };
    var tope = FLUIDA_MS_ - FLUIDA_MARGEN_MS_, ya = Date.now() - t0;
    if (v + 1 >= FLUIDA_VUELTAS_ || ya + modeloMs > tope) return { hablar: '', por: 'tiempo: ' + pide };
    /* Una herramienta lenta (buscar_reservas lee la hoja: 4-10 s, robot voz_rapida_medir 24-nov-2026) no se corre aquí:
       después se pasaba igual a la secretaria y se perdían esos segundos. Pasa ya, con su puente. */
    var lenta = usos.filter(function (u) { return ya + fluidaHerrTarda_(u.name) + modeloMs > tope; })[0];
    if (lenta) return { hablar: '', por: 'lenta: ' + lenta.name };
    msgs.push({ role: 'user', content: usos.map(function (u) {
      var x, tH = Date.now(); try { x = agEjecutar_(adm, u.name, u.input, ctx); } catch (e) { x = { error: String(e.message || e).slice(0, 200) }; }
      var tardo = Date.now() - tH; p['h_' + u.name] = (p['h_' + u.name] || 0) + tardo;   // qué herramienta corrió y cuánto tardó (voz_traza p.h_<nombre>)
      if (typeof agHerrAprender_ === 'function') agHerrAprender_(u.name, tardo);   // lo que tardó, para la próxima
      if (x && x._imgs) delete x._imgs;
      return { type: 'tool_result', tool_use_id: u.id, content: JSON.stringify(x).slice(0, 8000), is_error: !!(x && x.error) };
    }) });
    paso('leer');
  }
  return { hablar: '', por: 'muchas vueltas' };
}

/* El uso de la IA de la voz rápida se anota después (Juan, 24-nov-2026): abrir la hoja IA_USO costaba 0,2-0,9 s por turno
   (robot voz_rapida_medir, ms.uso). registrarUso_ deja la fila en la caché (un lugar libre del minuto, sin candado) y
   procesarCola la pasa a la hoja cada minuto (usoLuegoVolcar_). Si no hay lugar, se anota como siempre. */
var USO_LUEGO_ = false, USO_LUEGO_LUGARES_ = 30, USO_LUEGO_MIN_ = 10;
function usoLuegoClave_(min, i) { return 'usoq_' + min + '_' + i; }
function usoLuegoGuardar_(fila) {
  try {
    var c = CacheService.getScriptCache(), min = Math.floor(Date.now() / 60000), i0 = Math.floor(Math.random() * USO_LUEGO_LUGARES_), claves = [];
    for (var k = 0; k < 4; k++) claves.push(usoLuegoClave_(min, (i0 + k) % USO_LUEGO_LUGARES_));
    /* Una sola lectura para los 4 lugares (antes una por lugar: ~120 ms por turno, robot voz_rapida_medir 30-nov). */
    var hay = c.getAll(claves) || {}, libre = claves.filter(function (x) { return !hay[x]; })[0];
    if (libre) { c.put(libre, JSON.stringify(fila), 21600); return true; }
  } catch (e) {}
  return false;
}
function usoLuegoVolcar_() {
  var c = CacheService.getScriptCache(); if (c.get('usoq_volcando')) return 0;
  var ahora = Math.floor(Date.now() / 60000), claves = [];
  for (var m = ahora - USO_LUEGO_MIN_; m <= ahora; m++) for (var i = 0; i < USO_LUEGO_LUGARES_; i++) claves.push(usoLuegoClave_(m, i));
  var hay = c.getAll(claves) || {}, ks = Object.keys(hay); if (!ks.length) return 0;
  c.put('usoq_volcando', '1', 50);
  try {
    c.removeAll(ks);   // primero se quitan: si otra pasada llega a la vez, no se anota dos veces
    var filas = ks.map(function (k) { try { return JSON.parse(hay[k]); } catch (e) { return null; } }).filter(function (f) { return Array.isArray(f) && f.length; });
    if (!filas.length) return 0;
    var sh = hojaCrear_('IA_USO', USO_CAB_), ancho = Math.max.apply(null, filas.map(function (f) { return f.length; }));
    filas = filas.map(function (f) { while (f.length < ancho) f.push(''); return f; }).sort(function (a, b) { return String(a[0]).localeCompare(String(b[0])); });
    sh.getRange(sh.getLastRow() + 1, 1, filas.length, ancho).setValues(filas);
    return filas.length;
  } finally { c.remove('usoq_volcando'); }
}

/* Cuánto suele tardar una herramienta (ms): lo aprendido (agHerrAprender_, caché de 6 h), lo conocido (AG_HERR_TARDA_) o, si
   no se sabe, FLUIDA_HERR_NUEVA_MS_ (antes 800: guardia 25-nov-2026, una herramienta sin tiempo aprendido tardó 10,3 s y la
   app esperó 19 s; con 3 s, una desconocida solo empieza si ella y otra vuelta del modelo caben en FLUIDA_MS_).
   Las de AG_HERR_TARDA_ nunca bajan de su tabla (parte 5, 10-dic-2026). */
var FLUIDA_HERR_NUEVA_MS_ = 3000;
function fluidaHerrMs_(nombre) {
  var n = 0; try { n = Number(CacheService.getScriptCache().get('herr_ms_' + nombre)) || 0; } catch (e) {}
  var t = (typeof AG_HERR_TARDA_ === 'object' && AG_HERR_TARDA_ && Object.prototype.hasOwnProperty.call(AG_HERR_TARDA_, nombre)) ? Number(AG_HERR_TARDA_[nombre]) || 0 : 0;
  return Math.max(n, t);
}
function fluidaHerrTarda_(nombre) { return fluidaHerrMs_(nombre) || FLUIDA_HERR_NUEVA_MS_; }

/* La conversación reciente para el modelo rápido: de la caché (al día con cada opGuardar_: fluidaHistoriaSumar_) y, si no
   está, de la hoja una vez (luego queda FLUIDA_HIST_TTL_ s). Así cada turno no abre la hoja del chat. */
function fluidaHistoriaClave_(email) { return 'fh_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(email || '').toLowerCase())).slice(0, 22); }
function fluidaHistoriaFila_(m) { return { ts: String(m.ts || ''), de: m.de === 'yo' ? 'yo' : 'alma', texto: String(m.texto || '').slice(0, 600) }; }
function fluidaHistoria_(adm) {
  var c = null, k = ''; try { c = CacheService.getScriptCache(); k = fluidaHistoriaClave_(adm.email); var h = c.get(k); if (h) return JSON.parse(h); } catch (e) {}
  var filas = (opFilas_(adm.email, FLUIDA_HISTORIA_ * 2) || []).slice(-FLUIDA_HISTORIA_ * 2).map(fluidaHistoriaFila_);
  try { if (c && k) c.put(k, JSON.stringify(filas), FLUIDA_HIST_TTL_); } catch (e) {}
  return filas;
}
/* opGuardar_ la llama con cada fila nueva: si la caché de esa persona existe, la suma (si no, la próxima vez se lee la hoja). */
function fluidaHistoriaSumar_(email, fila) {
  try {
    var c = CacheService.getScriptCache(), k = fluidaHistoriaClave_(email), h = c.get(k); if (!h) return;
    var l = JSON.parse(h) || []; l.push(fluidaHistoriaFila_(fila));
    c.put(k, JSON.stringify(l.slice(-FLUIDA_HISTORIA_ * 2)), FLUIDA_HIST_TTL_);
  } catch (e) {}
}

/* ── La Ficha de la llamada para el modelo rápido (compuerta de la voz híbrida, 30-nov-2026) ──
   El agente de ElevenLabs contestaba «¿cómo vamos?», «el listado de pendientes» o «¿cuál es el pendiente?» con lo que
   le dio la ficha al empezar la llamada (la Conversación del día y A la mano); el modelo rápido no la tenía, buscaba con
   una herramienta lenta y pasaba a la secretaria. Ahora vozInicio_ (voz.js) la guarda por administrador en la caché
   (FLUIDA_FICHA_S_) y el modelo rápido la lee en cada turno (una lectura de la caché, sin hojas). */
var FLUIDA_FICHA_S_ = 2700, FLUIDA_FICHA_MAX_ = 2400;
function fluidaFichaClave_(email) { return 'ffi_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(email || '').toLowerCase())).slice(0, 22); }
function fluidaFichaGuardar_(adm, texto) {
  texto = String(texto || '').trim(); if (!adm || !adm.email || !texto) return;
  try { CacheService.getScriptCache().put(fluidaFichaClave_(adm.email), JSON.stringify({ t: texto.slice(0, FLUIDA_FICHA_MAX_), de: new Date().toISOString() }), FLUIDA_FICHA_S_); } catch (e) { console.error('fluidaFichaGuardar_: ' + e); }
}
/* La ficha de un administrador → el bloque para el prompt corto ('' si no hay). armar: si no está, se arma ahora (la
   compuerta; en una llamada real nunca, porque leería hojas en el turno). */
function fluidaFichaBloque_(adm, armar) {
  if (!adm || !adm.email) return '';
  var f = null;
  try { var v = CacheService.getScriptCache().get(fluidaFichaClave_(adm.email)); f = v ? JSON.parse(v) : null; } catch (e) { f = null; }
  if (!f && armar) {
    var t = '';
    try { var jf = typeof jornadaFicha_ === 'function' ? jornadaFicha_(adm, { canal: 'llamada' }) : null; if (jf) t += jf.texto; } catch (e) { console.error('fluidaFichaBloque_ jornada: ' + e); }
    try { if (typeof amanoFicha_ === 'function') t += amanoFicha_(adm) || ''; } catch (e) { console.error('fluidaFichaBloque_ amano: ' + e); }
    if (t.trim()) { fluidaFichaGuardar_(adm, t); f = { t: t.trim().slice(0, FLUIDA_FICHA_MAX_), de: new Date().toISOString() }; }
    /* La lista para la voz: la llamada real la arma al empezar (retFicha_ → listaFicha_, voz.js); la compuerta, aquí. */
    try { if (typeof listaParaVoz_ === 'function') listaParaVoz_(adm); } catch (e) { console.error('fluidaFichaBloque_ lista: ' + e); }
  }
  if (!f || !f.t) return '';
  var hora = ''; try { hora = Utilities.formatDate(new Date(f.de), CFG.TZ, 'H:mm'); } catch (e) {}
  return '\n\nFICHA DE LA LLAMADA (la preparó el Hub al empezar' + (hora ? ', a las ' + hora + ' de Guatemala' : '') + '; lo que diga «sin verificar», dilo así): si la pregunta ' +
    'se contesta con esto (cómo vamos, los pendientes, lo de hoy), contesta ya, sin herramientas.\n' + f.t;
}

/* La sesión de calleRapida, sin candado: la caché del login; si no está, la firma aquí (sesionLocal_, sin red) y, si no se
   puede, el login (sin el candado del usuario, que es el mismo de la cola de la voz y podía hacerla esperar hasta 15 s). */
function sesionRapida_(session) {
  var t = Date.now();
  try {
    session = String(session || ''); if (session.indexOf('.') < 1 || session.length > 4000) return null;
    var cache = CacheService.getScriptCache();
    var k = 'ses_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, session)).slice(0, 40);
    var hit = cache.get(k);
    if (hit) { try { return hit === '-' ? null : JSON.parse(hit); } catch (e) {} }
    var loc = typeof sesionLocal_ === 'function' ? sesionLocal_(session) : null;
    if (loc) { try { cache.put(k, JSON.stringify(loc), 600); } catch (e) {} return loc; }
    return sesionLoginRemota_(session, k);
  } finally { FLUIDA_SES_MS_ = Date.now() - t; }
}

/* Robot voz_rapida_medir { textos?, t_envio? }: corre calleRapida como el principal, en especulativo (no guarda nada) y
   devuelve solo los tiempos de cada paso, sin lo que contestó (el repo es público; la respuesta puede traer datos). */
function fluidaMedir_(b) {
  b = b || {};
  var adm = (adminsOp_() || []).filter(function (a) { return a.principal; })[0]; if (!adm) return { ok: false, error: 'sin principal' };
  var textos = (Array.isArray(b.textos) && b.textos.length ? b.textos : ['probando', '¿Cómo va todo?']).slice(0, 4);
  var out = textos.map(function (t, i) {
    if (i) PETICION_T0_ = Date.now();   // cada vuelta mide desde su inicio
    /* vivo (turnovivo.js): como un turno real pero sin guardar (guardar_aparte): mide el estado con hechos y lo que pasa
       directo a la secretaria. Nada se envía desde aquí (el sí solo «pasa»). */
    var r = calleRapida_({ email: adm.email }, b.vivo ? { texto: String(t).slice(0, 300), guardar_aparte: true } : { texto: String(t).slice(0, 300), especulativo: true, t_envio: i ? 0 : b.t_envio });
    return { texto_largo: String(t).length, via: r.ms && r.ms.via, pasar: !!r.pasar, hablo: !!r.hablar, ms: r.ms };
  });
  return { ok: true, medidas: out };
}

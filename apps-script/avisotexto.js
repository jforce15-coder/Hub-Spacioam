/* ═══ NOTIFICACIONES HUMANAS (#509 T2) ════════════════════════════════════════════════════════════════════════════
   Juan, 13-nov-2026: «hacer las notificaciones más humanas, como parte de una conversación… que tenga toda la información
   pero como un humano diciéndolo; estructurada cuando sea texto». Las notificaciones que nacen en el Hub con un texto fijo
   (sin IA) salen de aquí, todas con la misma forma:
     · texto: UNA frase de entrada, como Alma se lo contaría en una conversación: qué pasó y qué necesita de él, en simple
       («Revisé lo que me pediste de «X» y tengo una duda antes de seguir; necesito tu respuesta.»). Hasta 120 letras, que
       es lo que la app muestra arriba cuando hay datos. Sin su nombre: la frase hablada lo pone (avisoHablarDe_, calle.js).
     · datos: debajo, hasta 3 líneas «Qué: valor» con lo concreto (el pedido, la causa, qué falta y dónde); la app las pone
       con viñetas, como las líneas de una tarjeta de Pendientes (vozAvisoPoner_ con o.datos).
     · titulo: 2 a 4 palabras para el título de la notificación («Alma · Cambio por unir»).
     · voz (si hace falta): el detalle que la frase hablada agrega después de la entrada, para que al oído también vaya
       toda la información («El motivo: no se considera seguro borrar sin respaldo.»; si es una pregunta, cierra la frase).
   Nunca teléfonos, correos ni códigos (avisoSinDatos_); nunca «Claudio» ni lo interno («PR», «secretaria»): el resultado,
   ya hecho. Las que escribe la IA (Pendientes, temas por retomar) siguen la misma regla en su prompt. Check con dobles:
   .github/avisos-humanos.js. */
/* Quita lo que no puede ir en una notificación: correos, teléfonos, números largos (códigos de acceso, PIN, tarjetas) y
   llaves. Los enlaces se quedan: la app los quita al decirlo y en el texto sirven (el enlace de un cambio por unir). */
function avisoSinDatos_(s) {
  return String(s == null ? '' : s)
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '')                                   // correos
    .replace(/(^|[^\w/=.-])(?!\d{4}-\d{2}-\d{2}\b)\+?\d(?:[\s().-]?\d){7,}(?![\w/])/g, '$1')   // teléfonos y números largos (no fechas ni enlaces)
    .replace(/(^|[^\wáéíóúñ])(c[oó]digos?|code|pin|clave|contrase[nñ]a|password|wifi)((?:\s+(?:de|del|la|el|al|para|acceso|puerta|caja|wifi|edificio|port[oó]n|entrada|nuevo|temporal|es|son|is|the|door|for|to))*)\s*[:=]?\s*(?=[A-Za-z#*-]*\d)[A-Za-z0-9#*-]{3,}/gi, '$1$2$3')   // «código 4821#», «el código de la puerta es 4821»
    .replace(/(^|[^\w])\d{3,8}#(?!\w)/g, '$1')                                   // «entra con 4821#»
    .replace(/\b(sk|xi|key|ghp|github_pat)[-_][A-Za-z0-9_-]{8,}/gi, '')
    .replace(/\(\s*\)/g, '').replace(/\s+([,.;:])/g, '$1').replace(/\s{2,}/g, ' ').trim();
}
/* Un monto, como se escriba: Q450, Q.450.00, q450, Q 1 250, 450 Q, 20 US$, $450MXN, 1200 pesos, £30, Q450mil, 2 mil dólares, 450 al mes, 1.2 millones.
   «Q4» solo es un trimestre, salvo que diga lo que cuesta. */
var AVISO_MONTO_ = (function () {
  var num = '(?:\\d{1,3}(?:\\s\\d{3})+(?:[.,]\\d{1,2})?(?!\\d)|\\d(?:[\\d.,]{0,24}\\d)?)', cod = '[Uu][Ss]\\$|US(?=\\s\\d)|[Uu][Ss][Dd]|[Gg][Tt][Qq]|[Mm][Xx][Nn]|[Ee][Uu][Rr]|[Gg][Bb][Pp]|\\$|€|£|¢', mil = '(?:\\s?(?:mil|mill[oó]n(?:es)?))?';
  var suf = '\\s?(?:de\\s)?(?:' + cod + '|Q|[Qq]uetzal(?:es)?|[Dd][oó]lar(?:es)?|[Dd]l{1,2}s|[Ee]uros?|[Pp]esos?)';
  var cada = '(?=\\s(?:al|por|cada|a\\sla)\\s(?:mes|año|semana|d[ií]a|noche)(?![\\wáéíóúñ]))';
  var solo = '\\d{1,3}(?:,\\d{3})+\\.\\d{2}|\\d[\\d.,]{0,24}\\d' + cada + '|Q\\s?[1-4]' + cada + '|\\d(?:[\\d.,]{0,24}\\d)?\\s?mill[oó]n(?:es)?|\\d[\\d.,]{0,24}\\d\\s?[kK]|(?<=(?:[Cc]uestan?|[Vv]alen?|[Cc]obran?|[Pp]ag(?:o|a|ar|amos))\\s)Q\\s?[1-4]';
  return '(?:(?:[Qq]\\.?\\s?-?(?![1-4](?![\\d.,]{0,24}\\d|\\s\\d{3}(?!\\d)|\\s?mil))|(?:' + cod + ')\\s?)' + num + mil + '(?:' + suf + ')?|' + num + mil + suf + '|' + solo + ')(?![\\wáéíóúñ])';
})();
/* LO QUE SALE DE ALMA en una notificación, local (vozAvisos) o push (pushAppCuerpo_): la única limpieza. s: vozAvisoSalida_; a: el
   aviso. Sin correos, teléfonos ni códigos; lo de tarjetas (Decisión 131), además, sin título, líneas ni los 4 dígitos. Lo completo
   se lee en la ventanita (mensajeVestir_). Decisión 150 (docs/decisiones/150-el-aviso-dice-lo-que-paso.md) */
function avisoFuera_(s, a) {
  var priv = !!(a && a.privado) || /^tarjetas_/.test(String((a && a.tipo) || ''));
  /* Lo que firma Claudio o el Consejo va sin montos: «¿Lo aparto por Q450?» → «¿Lo aparto?»; en lo demás, «un monto». Decisión 226 (docs/decisiones/226-chats-lo-que-espera-a-juan.md) */
  var sinMonto = function (x) { return s.quien ? x.replace(new RegExp('\\spor\\s+' + AVISO_MONTO_, 'g'), '').replace(new RegExp('(^|[^\\w/=])' + AVISO_MONTO_, 'g'), '$1un monto') : x; };
  var l = function (x) { x = sinMonto(avisoSinDatos_(x)); return priv ? x.replace(/\s*\b\d{4}\b/g, '').replace(/\s+/g, ' ').trim() : x; };
  var o = Object.assign({}, s, { texto: l(s.texto) || 'Alma te dejó un mensaje' });
  delete o.reservado;
  if (priv) { delete o.quien; delete o.tema; delete o.titulo; delete o.lineas; return o; }
  if (s.reservado) { delete o.tema; delete o.titulo; delete o.lineas; o.texto = chatsReservado_(a, s.reservado); return o; }
  var dicho = s.quien ? l(chatsDicho_(a)) : '';   // firmado, el texto es lo que dijo (chats.js)
  if (dicho) o.texto = dicho;
  if (s.titulo) o.titulo = l(s.titulo);
  if (s.tema) o.tema = l(s.tema);
  if (s.lineas) o.lineas = s.lineas.map(l).filter(Boolean);
  return o;
}
/* Lo que el usuario o un sistema escribió, cortado en una línea limpia. */
function avisoCorto_(s, n) {
  s = avisoSinDatos_(String(s == null ? '' : s).replace(/\s+/g, ' ')).replace(/[\s.]+$/, '');
  return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…';
}
/* El primer nombre de quien escribió un correo (sin la dirección): «Ana Pérez <ana@…>» → «Ana Pérez»; solo correo → ''. */
function avisoQuien_(nombre, de) {
  var n = String(nombre || '').replace(/<[^>]*>/g, '').replace(/["']/g, '').trim();
  if (n && !/@/.test(n)) return avisoCorto_(n, 40);
  var m = /<?([\w.+-]+)@([\w-]+)\./.exec(String(de || n || ''));
  return m ? 'alguien de ' + m[2].charAt(0).toUpperCase() + m[2].slice(1) : 'alguien';
}

/* tipo + d → { texto, datos, titulo }. Un tipo que no está aquí devuelve el texto de d.texto, limpio. */
function avisoTexto_(tipo, d) {
  d = d || {};
  var q = function (x) { return '«' + avisoCorto_(x, 44) + '»'; };
  var det = d.detalle ? avisoCorto_(d.detalle, 100) : '';
  var lin = function (k, v) { return v ? k + ': ' + avisoCorto_(v, 104 - k.length) : ''; };
  var out;
  switch (tipo) {
    /* Lo que respondió el desarrollo (paraclaude.js). Sin «Claudio»: lo dice Alma, como trabajo suyo. */
    case 'claude_pregunta': out = { titulo: 'Necesito tu respuesta',
      texto: 'Revisé lo que me pediste de ' + q(d.titulo) + ' y tengo una duda antes de seguir; necesito tu respuesta.',
      datos: [lin('Pedido', d.titulo), lin('La duda', det), d.opciones ? 'Dónde: aquí mismo, elige una' : 'Dónde: en el Centro de mando, con las opciones'], voz: det }; break;
    /* Claudio une y publica solo (Juan, 17-nov-2026, pc1794936657400): no se le pide a Juan que lo una. */
    case 'claude_listo': out = { titulo: 'Cambio listo',
      texto: 'Ya quedó el cambio para ' + q(d.titulo) + '; se publica solo en cuanto pasa sus revisiones.',
      datos: [lin('Pedido', d.titulo), 'Qué falta: nada de tu parte', 'Dónde: en tu chat con Alma'] }; break;
    case 'claude_fallo': out = { titulo: 'No se pudo',
      texto: 'Intenté ' + q(d.titulo) + ', pero no se pudo terminar. No tienes nada que decidir.',
      datos: [lin('Pedido', d.titulo), lin('Qué pasó', det || 'no quedó terminado'), 'Qué falta: nada que decidir'], voz: det ? 'El motivo: ' + det : '' }; break;
    /* Un paso de un trámite de Los 4 le toca a Juan (tramitepasos.js): qué paso, qué hace él y dónde.
       Decisión 124 (docs/decisiones/124-tramites-con-paso-previo.md) */
    case 'tramite_te_toca': out = { titulo: 'Te toca a ti',
      texto: 'En ' + q(d.titulo) + ' ya te toca a ti: ' + avisoCorto_(d.paso, 60) + '.',
      datos: [lin('Tu paso', d.paso), lin('Qué haces', d.que), d.sitio ? lin('Dónde', d.sitio) : 'Dónde: en Los 4, en la app'], voz: d.que ? 'Lo que haces: ' + avisoCorto_(d.que, 100) : '' }; break;
    /* Los 4 esperan un aparato (sesNadie_, sesiones.js) o están en pausa por el límite de Google (cuatroLPausa_). */
    case 'cuatro_sin_aparato': out = { titulo: 'Los 4 te esperan',
      texto: 'Los 4 necesitan que abras Alma en tu iPhone o iPad para seguir con ' + q(d.titulo) + '.',
      datos: [lin('Pedido', d.titulo), 'Por qué: las páginas se abren en tu aparato, y ahora no hay ninguno con Alma abierta', 'Qué sigue: al abrir Alma, siguen solos'] }; break;
    case 'cuatro_pausa': out = { titulo: 'Los 4 en pausa',
      texto: 'Los 4 están en pausa: Google llegó a su límite de hoy. Siguen solos cuando baje.',
      datos: ['Por qué: guardo lo que queda para tus huéspedes', 'Qué falta: nada de tu parte'] }; break;
    case 'claude_unido': out = { titulo: 'Cambio unido',
      texto: 'Ya quedó unido el cambio de ' + q(d.titulo) + '; en unos minutos está publicado.',
      datos: [lin('Pedido', d.titulo), 'Estado: unido'] }; break;
    case 'claude_consulta': out = { titulo: 'Ya tengo la respuesta',
      texto: 'Ya tengo la respuesta a lo que preguntaste de ' + q(d.titulo) + '.',
      datos: [lin('Pedido', d.titulo), lin('Respuesta', det), 'Dónde: en tu chat con Alma'], voz: det ? 'En corto: ' + det : '' }; break;
    /* Ver video (vervideo.js): «Ya vi el video» no es una notificación (Juan, 18-dic-2026; AVISO_TIPOS_FUERA_, voz.js).
       Solo existe «no pude verlo» cuando lo pidió Juan. */
    /* «Avísame 10 min antes» de Tu día (tudia.js): sale 10 min antes de la hora de salir (o de empezar, sin trayecto). */
    /* notas: al empezar una reunión con enlace, Alma ofrece tomar notas (confOfrecer_, conferencia.js). */
    case 'agenda_salir': out = d.notas ? { titulo: '¿Tomo notas?',
      texto: 'Empieza ' + q(d.titulo) + '. ¿Tomo notas? Si quieres, dime «toma notas de esta reunión» y avísales a los demás.',
      datos: [lin('Evento', d.titulo), 'Cómo: dímelo o toca el botón de la reunión, junto a «Iniciar llamada»', 'Dónde: el teléfono cerca de la bocina donde suena'] } : { titulo: d.salir ? 'Hora de salir' : 'Ya casi empieza',
      texto: d.salir ? 'En 10 minutos es hora de salir para ' + q(d.titulo) + '; empieza a las ' + avisoCorto_(d.hora, 8) + '.' : 'En 10 minutos empieza ' + q(d.titulo) + '.',
      datos: [lin('Evento', d.titulo), d.salir ? 'Sal a las: ' + avisoCorto_(d.salir, 8) : lin('Empieza', d.hora), lin('Lugar', d.lugar)].filter(Boolean) }; break;
    case 'video_fallo': out = { titulo: 'No pude ver el video',
      texto: 'No pude ver el video que me pasaste; en el hilo de desarrollo te digo por qué.',
      datos: [lin('Qué pasó', det || 'no se pudo bajar'), 'Qué falta: súbelo a la carpeta de desarrollo y dime «mira lo nuevo»'] }; break;
    /* Escalar sola (escalar.js): lo que hizo falta cambiar para cumplir un pedido de Juan. */
    case 'escalar_entregado': out = { titulo: 'Ya está lo que pediste',
      texto: 'Ya está lo que me pediste de ' + q(d.nombre) + ': hizo falta un cambio, lo uní y te dejé el resultado en tu chat.',
      datos: [lin('Pedido', d.nombre), 'Estado: unido y entregado', 'Dónde: en tu chat con Alma'] }; break;
    case 'escalar_no_unido': out = { titulo: 'Todavía no está',
      texto: 'Todavía no pude terminar ' + q(d.nombre) + ': el cambio no se pudo unir porque ' + avisoCorto_(d.causa, 50) + ': ' + d.url,
      datos: [lin('Pedido', d.nombre), lin('Por qué', d.causa), 'Qué falta: nada de tu parte'] }; break;
    case 'escalar_no_publico': out = { titulo: 'Falló la publicación',
      texto: 'Uní el cambio para ' + q(d.nombre) + ', pero falló al publicarse; hay que revisarlo: ' + d.url,
      datos: [lin('Pedido', d.nombre), 'Estado: unido, sin publicar', 'Qué falta: revisar la publicación'] }; break;
    /* Huéspedes (Código.js, promesas.js). */
    case 'huesped_espera': if (Number(d.varios) > 1) { out = { titulo: 'Huéspedes sin leer', texto: 'Hay ' + Number(d.varios) + ' conversaciones de huéspedes que Alma no pudo leer: alguien tiene que contestarlas ya.', datos: ['Estado: escalado', 'Qué falta: que alguien del equipo les responda'] }; break; }
      out = { titulo: d.escalado ? 'Huésped escalado' : 'Huésped en rojo',
      texto: 'Hay un huésped' + (d.propiedad ? ' en ' + avisoCorto_(d.propiedad, 40) : '') + ' esperando al equipo' + (d.escalado ? ': su caso está escalado' : ': está en rojo') + '; alguien tiene que responderle ya.',
      datos: [lin('Propiedad', d.propiedad), 'Estado: ' + (d.escalado ? 'escalado' : 'en rojo'), 'Qué falta: que alguien del equipo le responda'] }; break;
    /* UNA promesa vencida sin dueño (promesauna.js): quién, qué le prometimos, cuándo y por qué sigue viva. Nunca un conteo
       (Juan, 17-dic-2026: «Esos mensajes de que hay 16 no me sirven de nada»): con n o sin la promesa, se niega.
       Decisión 094 (docs/decisiones/094-una-promesa-por-mensaje.md) */
    case 'promesa_vencida':
      if (d.n != null || !String(d.que || '').trim() || !(d.huesped || d.propiedad)) throw new Error('promesa_vencida: va UNA promesa con sus datos (huesped o propiedad, que, cuando), nunca un conteo');
      out = { titulo: 'Promesa sin cumplir' + (Number(d.quedan) > 0 ? ' · quedan ' + Number(d.quedan) : ''),
        texto: 'Le prometimos algo a ' + avisoCorto_(d.huesped || 'un huésped', 22) + (d.propiedad ? ' de ' + avisoCorto_(d.propiedad, 24) : '') + (d.hace ? ' ' + avisoCorto_(d.hace, 14) : '') + ' y nadie lo ha cumplido.',
        datos: [lin('Qué prometimos', d.que), d.cuando ? lin('Cuándo', 'el ' + d.cuando + (d.hace ? ', ' + d.hace : '')) : '', lin('Sigue viva porque', d.porque)],
        voz: 'Le prometimos: ' + avisoCorto_(d.que, 120) }; break;
    /* Una promesa con dueño que venció (promesadueno.js): una por conversación, con lo que preguntó y si hay respuesta lista. */
    case 'promesa_sube': out = { titulo: 'Un huésped espera',
      texto: 'Le dijimos a ' + avisoCorto_(d.huesped || 'un huésped', 22) + (d.propiedad ? ' de ' + avisoCorto_(d.propiedad, 24) : '') + ' que le escribíamos y nadie lo ha hecho.' + (d.propuesta ? ' Hay respuesta lista.' : ' Me falta un dato.'),
      datos: [lin('Preguntó', d.pregunta), lin('Le prometimos', d.que), d.propuesta ? 'Qué falta: tu sí a la respuesta' : 'Qué falta: el dato que no tengo'] }; break;
    /* Vigilancias (vigilancias.js). */
    case 'vigilancia_paso': out = { titulo: 'Pasó lo que vigilaba',
      texto: 'Ya pasó lo que me pediste vigilar: ' + avisoCorto_(d.resumen, 70) + '.' + (d.avisar ? ' ' + avisoCorto_(d.avisar, 120) + (/[.!?]$/.test(avisoCorto_(d.avisar, 120)) ? '' : '.') : ''),
      datos: [lin('Qué vigilaba', d.resumen), lin('Qué cambió', det)], voz: det }; break;
    case 'vigilancia_error': out = { titulo: 'Dejé de vigilar',
      texto: 'Dejé de vigilar ' + avisoCorto_(d.resumen, 60) + ' porque tres veces seguidas no pude leerlo.',
      datos: [lin('Qué vigilaba', d.resumen), lin('Por qué', d.error)] }; break;
    case 'vigilancia_vencio': out = { titulo: 'Terminé de vigilar',
      texto: 'Terminé de vigilar ' + avisoCorto_(d.resumen, 60) + ': se cumplió el plazo y no cambió nada.',
      datos: [lin('Qué vigilaba', d.resumen), 'Resultado: no pasó nada'] }; break;
    /* Avisos de aterrizaje (avisovuelo.js). d.quienes: «Lucky y Ana». */
    case 'vuelo_sin_hora': out = { titulo: 'Sin hora de llegada',
      texto: 'No supe a qué hora aterrizó tu vuelo ' + d.vuelo + ', así que no le avisé a ' + avisoCorto_(d.quienes, 50) + '.',
      datos: [lin('Vuelo', d.vuelo), lin('A quién', d.quienes), 'Estado: sin avisar'] }; break;
    case 'vuelo_cancelado': out = { titulo: 'Vuelo cancelado',
      texto: 'Ojo, el proveedor dice que se canceló tu vuelo ' + d.vuelo + ' y no le he dicho nada a ' + avisoCorto_(d.quienes, 30) + '; ¿quieres que le escriba?',
      datos: [lin('Vuelo', d.vuelo), 'Estado: cancelado', lin('A quién', d.quienes)] }; break;
    case 'vuelo_aterrizo': out = { titulo: 'Avisé que aterrizaste',
      texto: 'Listo, ya le avisé a ' + avisoCorto_(d.quienes, 50) + ' que aterrizaste en ' + avisoCorto_(d.lugar, 40) + '.',
      datos: [lin('A quién', d.quienes), lin('Dónde', d.lugar), d.esperan ? 'Falta: ' + avisoCorto_(d.esperan, 40) + ' (no ha escrito en 24 h; le llega cuando conteste)' : ''] }; break;
    case 'vuelo_fallo': out = { titulo: 'No pude avisar',
      texto: 'No le pude avisar a ' + avisoCorto_(d.nombre, 40) + ' de tu vuelo ' + d.vuelo + '; ese mensaje no le llegó.',
      datos: [lin('Vuelo', d.vuelo), lin('A quién', d.nombre), lin('Por qué', d.error)] }; break;
    /* Correos (correo.js). Nunca la dirección: el nombre de quien escribió o «alguien de <dominio>». */
    case 'correo_autorizacion': out = { titulo: 'Correo por autorizar',
      texto: 'Te llegó un correo de ' + avisoQuien_(d.de_nombre, d.de) + ' que necesita tu autorización.',
      datos: [lin('Asunto', d.asunto), lin('De', avisoQuien_(d.de_nombre, d.de)), 'Qué falta: tu autorización'] }; break;
    case 'correo_respuesta': out = { titulo: 'Respuesta lista',
      texto: 'Ya te dejé lista la respuesta al correo ' + q(d.asunto) + '; si te parece, la mando con un toque.',
      datos: [lin('Asunto', d.asunto), 'Qué falta: que la revises', 'Dónde: Tus correos'] }; break;
    /* Pendientes limpios (pendlimpieza.js, #567): una pregunta sin respuesta, vuelta a preguntar una sola vez. */
    case 'pend_repregunta': out = { titulo: 'Sigo esperando',
      texto: 'Te pregunté por ' + q(d.titulo) + ' y sigo esperando; con un toque me contestas.',
      datos: [lin('Pregunta', d.pregunta), (d.opciones || []).length ? lin('Opciones', d.opciones.join(' · ')) : '', 'Dónde: en el Centro de mando'],
      voz: d.pregunta ? avisoCorto_(d.pregunta, 160) : '' }; break;
    /* Respaldo de voz local (vozlocal.js): el uso de ElevenLabs y cuándo Alma pasó a su voz local. Una vez por periodo. */
    case 'voz_uso_80': out = { titulo: 'Créditos de voz al ' + d.pct + ' %',
      texto: 'Ya usamos el ' + d.pct + ' % de los créditos de voz de ElevenLabs de este mes; al llegar al tope, sigo con mi voz local.',
      datos: [lin('Uso', d.usados + ' de ' + d.tope + ' créditos'), d.renueva ? 'Se renuevan: el ' + d.renueva : '', 'Qué falta: nada; si quieres otro tope, cámbialo en ELEVENLABS_TOPE_CREDITOS'] }; break;
    case 'voz_local': out = { titulo: 'Sigo con mi voz local',
      texto: 'Se acabaron los créditos de voz de ElevenLabs; sigo hablando contigo con mi voz local del teléfono.',
      datos: [d.voz ? lin('Voz', d.voz) : '', d.renueva ? 'Vuelvo a mi voz de siempre: el ' + d.renueva : 'Vuelvo a mi voz de siempre: cuando haya créditos', 'Qué falta: nada de tu parte'] }; break;
    /* Voz local conversacional (vozlocal.js): la voz del iPhone habló más de una vez en 7 días (la neural falló o no está). */
    case 'voz_iphone': out = { titulo: 'Mi voz local falló',
      texto: 'Esta semana hablé ' + (d.veces || 2) + ' veces con la voz del iPhone porque mi voz local falló. Abre Alma con internet.',
      datos: [d.motivo ? lin('Por qué', d.motivo) : '', 'Dónde ver: Ajustes → Voces locales', 'Qué falta: abrir la app con internet'] }; break;
    /* Voz híbrida (vozhibrida.js, #1012): la primera semana contra el agente completo, con su página de gráficas. */
    case 'voz_hibrida_reporte': out = { titulo: 'Así va la voz híbrida',
      texto: 'Ya va una semana con la voz híbrida: te dejo el reporte con gráficas del gasto, el ahorro y la calidad.',
      datos: [lin('Ahorro', '$' + d.usd), lin('Créditos por minuto', d.hibrida + ' (antes ' + d.agente + ')'), 'Reporte: ' + d.enlace] }; break;
    /* Un Kindle nuevo leyó por primera vez (kindle.js, kdlAvisoPrimera_): por si no fue Juan. */
    case 'kindle_nuevo': out = { titulo: 'Kindle nuevo',
      texto: 'Tu Kindle ' + q(d.nombre || 'Kindle') + ' acaba de leer tus pantallas por primera vez; si no fuiste tú, revócalo.',
      datos: [lin('Kindle', d.nombre), lin('Equipo', [d.equipo, d.hora].filter(Boolean).join(' · ')), 'Dónde: Ajustes → Avanzado → Kindle'] }; break;
    /* La cola de sesión (colasesion.js, Decisión 098 (docs/decisiones/098-cola-de-sesion-cada-3-horas.md)): lo que retomó sola; nombra el pedido, no un conteo suelto. */
    case 'cola_sesion': { var ns = (d.nombres || []).map(function (x) { return avisoCorto_(x, 36); }).filter(Boolean);
      out = { titulo: 'Pedidos retomados',
        texto: 'Retomé ' + q(ns[0] || 'un pedido') + (ns.length > 1 ? ' y ' + (ns.length - 1) + (ns.length === 2 ? ' pedido más' : ' pedidos más') : '') + ' que esperaban; te aviso cuando cada uno quede.',
        datos: [lin('Pedidos', ns.join(' · ')), 'Qué falta: nada de tu parte', 'Dónde: en tu chat con Alma'] }; break; }
    /* La cadena de respaldo de Claudio (claudiodonde.js, Decisión 129 (docs/decisiones/129-cadena-de-respaldo-de-claudio.md)):
       un pedido cambió de nivel (avance, va en la línea de tiempo) o no tiene dónde trabajar (pide algo, una vez al día). */
    case 'claudio_nivel': out = { titulo: 'Cambió de camino',
      texto: 'Tu pedido ' + q(avisoCorto_(d.titulo, 40)) + ' sigue por ' + (d.nivel || 'otro camino') + '.',
      datos: [lin('Por qué', avisoCorto_(d.por, 90)), 'Qué falta: nada de tu parte', 'Dónde: en tu chat con Alma'] }; break;
    /* Los 4 no pudieron pensar en Claude Code: ese turno y las próximas 3 h van por la API (cuatrocerebro.js,
       Decisión 218 (docs/decisiones/218-los-4-con-dos-cerebros.md)). Avance, uno por episodio: el pedido no se frena. */
    case 'cuatro_cerebro': out = { titulo: 'Los 4 por la API',
      texto: 'Los 4 siguen por la API: Claude Code no respondió. Tu pedido no se frena.',
      datos: [lin('Por qué', avisoCorto_(d.por, 90)), 'Qué falta: nada de tu parte; vuelve a Claude Code en 3 h', 'Dónde: Ajustes → Los 4 Fantásticos'] }; break;
    case 'claudio_espera': out = { titulo: 'Pedidos en espera',
      texto: 'Tus pedidos de desarrollo esperan: ni tu plan ni la API tienen cupo. Salen solos cuando vuelva uno.',
      datos: [lin('Por qué', avisoCorto_(d.por, 90)), /límite de uso/.test(String(d.por || '')) ? 'Qué falta: esperar, o subir el límite de tu cuenta de Claude' : 'Qué falta: subir el tope del mes o esperar',
        /límite de uso/.test(String(d.por || '')) ? 'Dónde: platform.claude.com › Settings › Limits' : 'Dónde: Ajustes → Gasto de Alma'] }; break;
    /* La cuenta de Claude llegó a su límite de uso (ia.js, iaLimiteAnotar_): una vez por episodio, sin IA. */
    case 'ia_limite': out = { titulo: 'Límite de Claude',
      texto: 'Tu cuenta de Claude llegó a su límite de uso; ' + (d.vuelve ? 'vuelve sola el ' + d.vuelve + ' (hora de Guatemala).' : 'no dice cuándo vuelve.'),
      datos: [lin('Desde', d.desde + ' (cuando lo noté)'), 'Qué falta: esperar (mientras, puedo no contestar) o subir el límite', 'Dónde: platform.claude.com › Settings › Limits'] }; break;
    /* Claude retiró un modelo que usa Alma (ia.js, iaRetiradoAvisar_): una vez por modelo, sin IA. Decisión 184 (docs/decisiones/184-modelo-retirado.md) */
    case 'ia_modelo_retirado': out = { titulo: 'Modelo de Claude retirado',
      texto: 'Claude retiró un modelo que uso; ya sigo con su reemplazo y nada se detuvo. Puede cambiar un poco cómo escribo.',
      datos: ['Antes: ' + String(d.viejo).replace(/-\d{8}$/, ''), 'Ahora: ' + d.nuevo, 'Qué falta: nada de tu parte'] }; break;
    /* Pago de tarjetas (tarjetas.js): las que faltan por pagar, la más urgente primero; por tarjeta el contado en Q y en US$
       (la moneda en 0 no sale), el mínimo y la fecha límite. Si ya venció, lo dice claro. Solo el banco y los últimos 4
       dígitos. Sin montos en la voz: al oído solo cuántas son y cuál vence primero.
       Decisión 131 (docs/decisiones/131-tarjetas-sin-ia.md) */
    case 'tarjetas_pago': { var tj = (d.tarjetas || []).slice(0, 3), t0 = tj[0] || {};
      var cuando = function (x) { return x.dias < 0 ? 'venció el ' + x.dia : x.dias === 0 ? 'vence hoy' : x.dias === 1 ? 'vence mañana' : 'vence el ' + x.dia; };
      var par = function (q, u) { return [q ? 'Q ' + q : '', u ? 'US$ ' + u : ''].filter(Boolean).join(' + '); };
      out = { titulo: tj.some(function (x) { return x.dias < 0; }) ? 'Tarjeta vencida' : 'Pago de tarjetas',
        texto: t0.dias < 0 ? 'La tarjeta ' + avisoCorto_(t0.nombre, 20) + ' venció el ' + t0.dia + ' y no me has dicho que la pagaste.'
          : (tj.length > 1 ? 'Tienes ' + tj.length + ' tarjetas por pagar; la ' : 'Tienes que pagar la tarjeta ') + avisoCorto_(t0.nombre, 20) + ' ' + cuando(t0) + '.',
        datos: tj.map(function (x) { var mn = par(x.minq, x.minusd); return lin(avisoCorto_(x.nombre, 20), 'contado ' + par(x.q, x.usd) + (mn ? ' · mínimo ' + mn : '') + ' · ' + cuando(x)); }) }; break; }
    /* El estado de cuenta más nuevo de un banco no se pudo leer dos veces seguidas (tarjetas.js): Juan lo revisa él. */
    case 'tarjetas_error': out = { titulo: 'No pude leer tu tarjeta',
      texto: 'No pude leer el estado de cuenta de ' + avisoCorto_(d.banco, 20) + ' dos veces seguidas; revísalo tú en el correo.',
      datos: [lin('Banco', d.banco), lin('Qué pasó', d.error || 'no encontré los montos'), 'Dónde: en tu correo, con «Ver el estado de cuenta»'] }; break;
    /* La reserva de cupo para huéspedes en peligro (cupodonde.js, Decisión 133 (docs/decisiones/133-reserva-de-huespedes-y-fondo-en-github.md)):
       pide algo (mirar qué gasta), una vez al día como mucho. */
    case 'cupo_huespedes': out = { titulo: 'Cupo de Google',
      texto: 'El cupo de Google va en ' + (Number(d.pct) || 0) + ' %; cuido lo último para responder a huéspedes.',
      datos: [lin('Desde', (Number(d.desde) || 94) + ' %: esperan lo de fondo, lo pedido y el Modo inicio; huéspedes, la voz y el chat siguen'),
        d.hora ? lin('A este ritmo', 'se llega cerca de las ' + d.hora) : (d.dura !== '' && d.dura != null ? lin('A este ritmo', 'la reserva dura ' + d.dura + ' h') : ''), 'Dónde: Centro de mando → Reportes → Cupos de Google e IA'] }; break;
    /* El Resumen de la isla (resumenisla.js): dos veces al día, callado; la frase y sus renglones. Decisión 154 (docs/decisiones/154-el-resumen-de-la-isla.md) */
    case 'resumen_isla': out = { titulo: d.franja === 'tarde' ? 'Resumen de la tarde' : 'Resumen de la mañana',
      texto: 'Tu resumen de la ' + (d.franja === 'tarde' ? 'tarde' : 'mañana') + ': ' + (Number(d.n) === 1 ? '1 cosa.' : (Number(d.n) || 0) + ' cosas.'),
      datos: (d.lineas || []).map(function (x) { return lin(x && x.k, x && x.v); }) }; break;
    /* Nada se queda callado 24 h (registroquieto.js; Decisión 170 (docs/decisiones/170-nada-se-queda-callado-24-h.md)): UN aviso al día con lo
       que alguien estaba haciendo y lleva 24 h sin avance; pide Ver · Reintentar · Cerrar (mensajes.js). */
    case 'proyecto_quieto': { var nq = (d.nombres || []).map(function (x) { return avisoCorto_(x, 36); }).filter(Boolean), tq = Math.max(Number(d.total) || 0, nq.length), mq = tq - 1;
      out = { titulo: 'Sin avance en 24 h',
        texto: 'Sin avance en 24 h: ' + q(nq[0] || 'un trabajo') + (mq > 0 ? ' y ' + mq + ' más' : '') + '. ¿Lo reintento o lo cierro?',
        datos: [lin('Trabajos', nq.join(' · ')), lin('Quieto', 'el más viejo lleva ' + (d.dias || 1) + (Number(d.dias) > 1 ? ' días' : ' día')), d.enlace ? 'Dónde: ' + d.enlace : ''] }; break; }
    default: out = { titulo: '', texto: avisoCorto_(d.texto, 400), datos: [] };
  }
  out.texto = avisoSinDatos_(out.texto);
  out.voz = out.voz ? avisoSinDatos_(out.voz).replace(/([^.!?…])$/, '$1.') : '';
  out.datos = (out.datos || []).filter(Boolean).slice(0, 3);
  /* Lo que firma Claudio o el Consejo: ¿es reservado? Se decide con los datos enteros, antes de cortarlos (chats.js). */
  if (typeof chatsQuien_ === 'function' && chatsQuien_(tipo)) out.reservado = chatsReserva_(Object.keys(d).filter(function (k) { return k !== 'url' && typeof d[k] === 'string'; }).map(function (k) { return d[k]; }).join(' · '));
  out.tipo = tipo || '';   // Alma abre (almaabre.js): qué resultado es, por su tipo
  return out;
}
/* Pone la notificación con su forma humana: vozAvisoPoner_ (voz.js) con el texto, los datos y el título. o: lo de siempre
   (nivel, resultado, historial…). Devuelve el texto, para quien lo usa también en otro lado (tema por retomar, chat). */
function avisoPoner_(adm, tipo, d, retId, o) {
  var a = avisoTexto_(tipo, d);
  vozAvisoPoner_(adm, a.texto, retId, Object.assign({}, o || {}, { datos: a.datos, titulo: a.titulo, voz: a.voz, tipo: tipo, reservado: a.reservado }));
  return a.texto;
}
/* Igual que avisoPoner_, pero dice si el aviso de verdad quedó puesto (vozAvisoPoner_ lo niega sin contexto, por tipo fuera,
   privado…): quien marca «ya avisé» solo lo marca si quedó. → { texto, puesto } */
function avisoPonerPuesto_(adm, tipo, d, retId, o) {
  var a = avisoTexto_(tipo, d);
  var r = vozAvisoPoner_(adm, a.texto, retId, Object.assign({}, o || {}, { datos: a.datos, titulo: a.titulo, voz: a.voz, tipo: tipo, reservado: a.reservado }));
  return { texto: a.texto, puesto: !!r };
}

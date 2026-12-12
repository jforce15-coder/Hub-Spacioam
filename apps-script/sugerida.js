/* ═══ PREGUNTA SUGERIDA (Juan, 12-dic-2026; specs/2026-12-12-chat-sugerida) ═══════════════════════════════════════════
   «Me gustan estas preguntas sugeridas que aparecen ahora en Claude… Siempre hablando de los temas relevantes de la
   conversación. Eso lo quiero integrar al chat de Alma con el usuario. De momento solo con usuarios como el mío.»
   · Debajo de cada respuesta de Alma en el chat de texto sale UNA ficha con una pregunta que la persona podría hacer a
     continuación; tocarla la manda como si la hubiera escrito (js/sa-chat.js, SAChat.unico).
   · La pregunta sale de la MISMA respuesta del modelo, sin otra llamada: Alma escribe al final [[sugerida: …]] y el código
     la quita antes de guardar o decir nada (agCerrarTurno_, agente.js), igual que [[esfera: …]] (chat.js).
   · Solo usuarios internos: el administrador principal y el equipo interno (audiencias «principal» y «equipo»: los
     administradores del Control de usuarios, que ya deja fuera a propietarios, socios, técnicos y proveedores). Nunca
     huéspedes, asociados ni externos: esos no llegan a este chat, y aunque el modelo la escriba, no sale (sugeridaDelTurno_).
   · Solo en el chat de texto (canal hub o app). En la llamada, el Modo calle y WhatsApp, no.
   · Con el Modo clásico prendido (clasico.js: «sin sugerencias»), no sale con Juan.
   · Corta (SUGERIDA_MAX_ caracteres como mucho), una línea, sin enlaces. Si no hay una buena, no sale nada. */
var SUGERIDA_MAX_ = 60;
var SUGERIDA_AUDIENCIAS_ = ['principal', 'equipo'];
/* Corta a propósito: cada carácter va en cada turno del chat (.github/presupuesto-prompts.json, chat_texto). Que la etiqueta
   no se ve ya lo dice la regla de la esfera (chat.js). */
var SUGERIDA_REGLA_ = '\n\nPREGUNTA SUGERIDA: agrega una línea [[sugerida: <pregunta>]] con lo que esta persona querría preguntarte después, escrito como si ella lo preguntara, en su idioma, de ' + SUGERIDA_MAX_ + ' caracteres como mucho y sobre algo concreto de esta conversación que puedas contestar con tus herramientas. Si no hay una buena, no la pongas.';

/* ¿Esta persona, en este canal, ve la pregunta sugerida? adm: el administrador de la sesión (chatSesAdm_). */
function sugeridaPermitida_(adm, canal) {
  if (!adm || (canal !== 'hub' && canal !== 'app')) return false;
  if (typeof AGENTE_PERMITIDAS_ !== 'undefined' && AGENTE_PERMITIDAS_) return false;   // la familia (herramientas limitadas)
  var aud = ''; try { aud = audienciaDe_({ adm: adm }); } catch (e) { return false; }
  if (SUGERIDA_AUDIENCIAS_.indexOf(aud) < 0) return false;
  if (aud === 'principal' && typeof clasicoActivo_ === 'function' && clasicoActivo_()) return false;   // Modo clásico: sin sugerencias
  return true;
}

/* La regla para el prompt del turno (agente.js): solo si la persona la ve. */
function sugeridaRegla_(adm, canal) { return sugeridaPermitida_(adm, canal) ? SUGERIDA_REGLA_ : ''; }

/* La pregunta, limpia, o '' si no sirve (larga, vacía, con enlace o con otra etiqueta adentro). Pura. */
function sugeridaLimpia_(x) {
  var t = String(x || '').replace(/[«»"“”]/g, '').replace(/\s+/g, ' ').trim().replace(/^[-–—·•:]\s*/, '');
  if (t.length < 4 || t.length > SUGERIDA_MAX_) return '';
  if (/https?:|www\.|[\[\]<>{}]/i.test(t)) return '';
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/* Quita [[sugerida: …]] del texto (todas; vale la última) y devuelve { texto, sugerida }. Pura. */
function sugeridaSacar_(texto) {
  var sug = '';
  var limpio = String(texto || '').replace(/\[\[\s*sugerida\s*:?\s*([^\]]*?)\s*\]\]/gi, function (_, adentro) {
    sug = sugeridaLimpia_(adentro);
    return '';
  }).replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
  return { texto: limpio, sugerida: sug };
}

/* Lo que va en la respuesta de opEnviar (opProcesar_, Código.js): la pregunta, solo si la persona la ve y el turno terminó
   como una respuesta normal (no un pedido a Claude ni algo que se le pasó a Juan). '' si no. */
function sugeridaDelTurno_(adm, canal, ag, turno) {
  var s = ag && ag.sugerida ? String(ag.sugerida) : '';
  if (!s || !sugeridaPermitida_(adm, canal)) return '';
  if (turno && (turno.borrador || turno.claude || turno.paraJuan)) return '';
  return sugeridaLimpia_(s);
}

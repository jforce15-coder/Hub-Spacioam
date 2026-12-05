/* ═══ MODO CONVERSACIÓN Y MODO INSTRUCCIÓN (Juan, 5-dic-2026) ═══════════════════════════════════════════════════════
   «Esa forma de comunicación con notas de voz es eficiente. A veces el usuario no necesita una conversación, solo dar una
   instrucción… El conversacional es lo que tenemos ahora: Alma escucha, responde, trabaja. En el otro… Alma ya no responde:
   escucha, transcribe y ejecuta. Las respuestas y notificaciones se siguen dando. Ya no hay conversación durante la
   solicitud; si hay problemas, Alma regresa a preguntar, pero después de haber intentado y procesado… Tiene que ser
   silencio. Pero el sonido del inicio de la llamada de Alma tiene que seguir».
     · Un ajuste por usuario (Ajustes › Voz y modos › «Cómo trabaja Alma»): «conversacion» (de fábrica, lo de siempre) o
       «instruccion». Se guarda aquí, en UN SOLO LUGAR: la propiedad VOZ_MODO ({ correo: "instruccion" }; lo que no está es
       conversación). La página lo lee al abrir (vozModo) y se lo pasa a la app de iPhone (puente «modoVoz»).
     · En Modo instrucción, al despertar a Alma («Alma, …», la roca, el botón del caminante) la roca pierde los ojos, muestra
       el micrófono, se mueve con la voz de quien habla y pasa al cuadrado de detener (js/sa-nav.js rocaInstruccion; en la
       app, ModoVozReglas.swift). Suena el inicio de Alma; al terminar de oír, el sonido de fin y una vibración. Alma no habla.
     · Lo dicho va a «calle» con instruccion: true (calle.js): el mismo Chat con Alma, las mismas herramientas y reglas
       (nada sale a terceros sin el sí de Juan), sin audio de ElevenLabs. Lo que conteste (un «Listo, …», un dato o la
       pregunta cuando hace falta elegir) llega como notificación y queda en el chat.
     · Las llamadas de teléfono (ElevenLabs) siguen conversacionales: este ajuste no las toca.
   Check: .github/modo-instruccion.js. */
var VOZ_MODO_PROP_ = 'VOZ_MODO';
var VOZ_MODOS_ = ['conversacion', 'instruccion'];
function vozModoLimpio_(m) { m = String(m || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); return VOZ_MODOS_.indexOf(m) >= 0 ? m : 'conversacion'; }
function vozModoTodos_() { var t = {}; try { t = JSON.parse(PropertiesService.getScriptProperties().getProperty(VOZ_MODO_PROP_) || '{}') || {}; } catch (e) {} return t; }
/* El modo de un correo: conversación si nunca lo cambió. */
function vozModoDe_(email) { return vozModoLimpio_(vozModoTodos_()[String(email || '').trim().toLowerCase()]); }

/* Acción vozModo: el modo de quien tiene la sesión (el mismo «quién» que los ajustes de notificaciones). */
function vozModoApi_(ses) {
  var email = notifQuien_(ses); if (!email) return { ok: false, error: 'Entra con tu usuario para ver cómo trabaja Alma.' };
  return { ok: true, modo: vozModoDe_(email), modos: VOZ_MODOS_ };
}
/* Acción vozModoGuardar { modo }: lo guarda (con el candado) y devuelve el que quedó. Conversación borra la fila. */
function vozModoGuardarApi_(ses, b) {
  var email = notifQuien_(ses); if (!email) return { ok: false, error: 'Entra con tu usuario para cambiar cómo trabaja Alma.' };
  var m = vozModoLimpio_(b && b.modo), p = PropertiesService.getScriptProperties();
  var soltar = candadoTomar_(10000, { lanzar: true });
  try {
    var todos = vozModoTodos_();
    if (m === 'conversacion') delete todos[email]; else todos[email] = m;
    p.setProperty(VOZ_MODO_PROP_, JSON.stringify(todos));
  } finally { soltar(); }
  return { ok: true, modo: m };
}

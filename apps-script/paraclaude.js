/* ═══ 22 · DE ALMA PARA CLAUDE: pedidos de mejora que el equipo le dicta a ALMA ═════════════════════════════════
   Juan (o un administrador) le dice a ALMA, por WhatsApp, en el Hub o en una llamada, cómo debería funcionar algo o
   qué está fallando. ALMA lo ordena (qué pasa, qué se quiere, un ejemplo) y lo deja:
     1. en la hoja ALMA_PARA_CLAUDE (siempre), y
     2. como issue en GitHub (jforce15-coder/Hub-Spacioam, etiqueta «alma-mejora») si existe GITHUB_TOKEN en las
        propiedades del script. Claude revisa esos issues, programa el cambio y abre un PR para que Juan lo una.
   El token es de GitHub (fine-grained, solo ese repositorio, permiso Issues: lectura y escritura).

   CONEXIÓN DIRECTA (Alma → Claude Code → Alma). Solo el administrador principal.
     3. Dispara la tarea de Claude Code «Alma → Claude · mejoras del sistema» (CLAUDE_RUTINA_ID) con el pedido ya ordenado,
        si existe CLAUDE_RUTINA_TOKEN en las propiedades del script (lo genera Juan en claude.ai/code/routines → la tarea →
        Editar → Agregar disparador → API → Generar token; nunca va en el chat ni en GitHub).
     4. Claude programa el cambio en una rama con su PR y responde al Hub (paraClaudeRespuesta_) con una llave de un solo uso
        que viaja dentro del pedido: el Hub guarda solo su huella SHA-256.
     5. La respuesta queda en el chat con Alma de quien lo pidió (chat único, #334: canal «claude», Propósito · Desarrollo),
        le llega por WhatsApp en una línea y Alma se la cuenta en voz corta en la próxima llamada (paraClaudeNovedades_).

   NIVEL DEL PEDIDO (sencillo · complejo), para cuidar el uso: hay DOS tareas de Claude Code, cada una con su llave.
     · complejo → la tarea de siempre con Opus (CLAUDE_RUTINA_TOKEN · CLAUDE_RUTINA_ID): cambios con lógica, funciones
       nuevas, errores, lo de varias partes o delicado, y las consultas o análisis complejos.
     · sencillo → la tarea con Sonnet (CLAUDE_RUTINA_TOKEN_SENCILLO · CLAUDE_RUTINA_ID_SENCILLO): preguntas simples,
       leer o revisar datos, análisis cortos, cambios chicos y claros (un texto, un color, una línea obvia). Si resulta
       difícil, responde «fallo» y le dice a Juan «dime "súbelo"».
   Alma lo clasifica (con duda, complejo) y se lo dice a Juan al preguntar; Juan lo cambia con «con Opus» / «con Sonnet»,
   y «súbelo» vuelve a mandar el último microproyecto como complejo, con su historial (chat.js). Nunca sube solo.
   Un ajuste hereda el nivel de su microproyecto salvo que Juan o Alma digan otro. Sin la llave de la sencilla, va a la
   compleja y se avisa (así nada se rompe antes de que Juan la pegue en hub.spacioam.com/claude.html). */

var PARA_CLAUDE_CAB_ = ['id', 'fecha', 'quien', 'app', 'tipo', 'prioridad', 'titulo', 'detalle', 'estado', 'issue', 'sesion', 'respuesta', 'llave', 'simple', 'chat', 'micro', 'nivel', 'lector', 'fecha_lector'];   // lector: la llave de solo leer la Biblioteca de Claudio (biblioteca.js)
var PARA_CLAUDE_REPO_ = 'jforce15-coder/Hub-Spacioam';
var CLAUDE_RUTINA_DEF_ = 'trig_01VrusYxvHrU1MBz4x39RVEm';
var CLAUDE_RUTINA_SENCILLO_DEF_ = 'trig_01Vdg8SQEvDKV2aywfmBtQ1X';
var CLAUDE_MODELO_NIVEL_ = { sencillo: 'Sonnet', complejo: 'Opus' };
/* La regla para clasificar (la usan la herramienta mejora_para_claude, la etiqueta [[nivel: …]] del chat y la voz). */
var CLAUDE_NIVEL_REGLA_ = 'sencillo (va con Sonnet): una pregunta simple, leer o revisar datos, un análisis corto, un cambio chico y claro (un texto, un color, una línea obvia). ' +
  'complejo (va con Opus): cambios con lógica, funciones nuevas, errores, lo que toca varias partes o es delicado, y las consultas o análisis complejos. Con duda, complejo.';
/* DERIVAR A CLAUDIO (pedido de Juan, microproyecto «Modo conferencia: no repetir pedido», parte 3; Juan, 12-nov-2026):
   cuando Alma choca con un límite suyo, el pedido a Claudio sale en ese mismo turno, sin preguntarle ni ofrecerlo
   («¿lo pido?»). Si igual lo dice o lo ofrece sin pedirlo, el código lo pide al cerrar el turno (escalar.js).
   La usan la voz (voz.js) y el chat (chat.js). */
var CLAUDE_DERIVAR_REGLA_ = 'DERIVAR A CLAUDIO (solo con el administrador principal): Claudio es desarrollo y el cerebro de la operación. ' +
  'Si para cumplir lo que te pide chocas con un límite tuyo (no tienes la herramienta o el dato, una búsqueda en internet que no alcanza, procesar muchos datos, ' +
  'un reporte o cualquier consulta externa que tus herramientas no resuelven), no lo alargues, no improvises, no digas que no se puede y no le preguntes si lo pides: ' +
  'en ese mismo turno pásalo como pedido para Claudio, con lo que necesita y para qué (tú solo di el resultado). ' +
  'Lo que tus herramientas sí resuelven rápido lo haces tú.';
/* Filas viejas (sin nivel) y cualquier cosa rara: complejo. */
function claudeNivel_(x) { return String(x || '').trim().toLowerCase() === 'sencillo' ? 'sencillo' : 'complejo'; }
function claudeNivelTexto_(n) { n = claudeNivel_(n); return n + ' (' + CLAUDE_MODELO_NIVEL_[n] + ')'; }
/* Lo que Juan pide al hablar: «con Opus» / «con Sonnet» (o «como complejo» / «como sencillo»). Devuelve el nivel o ''. */
var CLAUDE_NIVEL_FRASE_ = /\b(?:con|en|a|por)\s+(opus|sonnet)\b|\bcomo\s+(complejo|sencillo)\b/i;
function claudeNivelPedido_(texto) {
  var m = CLAUDE_NIVEL_FRASE_.exec(chatNorm_(texto)); if (!m) return '';
  return (m[1] || m[2]) === 'opus' || m[2] === 'complejo' ? 'complejo' : 'sencillo';
}
function claudeNivelQuitar_(texto) { return String(texto || '').replace(new RegExp(CLAUDE_NIVEL_FRASE_.source, 'gi'), ' ').replace(/\s+/g, ' ').replace(/^[\s,.;:]+|[\s,.;:]+$/g, '').trim(); }
/* La etiqueta [[nivel: sencillo|complejo]] que Alma pone en su respuesta (agente.js): sale del texto antes de que nadie la vea. */
function claudeNivelSacarEtiqueta_(texto) {
  var nivel = '';
  var limpio = String(texto || '').replace(/\[\[\s*nivel\s*:?\s*([^\]]*?)\s*\]\]/gi, function (_, adentro) { var a = chatNorm_(adentro); nivel = /sencill/.test(a) ? 'sencillo' : /complej/.test(a) ? 'complejo' : nivel; return ''; })
    .replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
  return { texto: limpio, nivel: nivel };
}
var HUB_EXEC_DEF_ = 'https://script.google.com/macros/s/AKfycbycTV0MsPWym02-ZcbpBBtwg9-WLw8dK9SAEDBslPd_9mgmizPQJS4-B_Q4uEkTWFqQ/exec';
/* El antiguo chat aparte «Desarrollo» (usuario «desarrollo» en ALMA_OPERATIVO). Desde el chat único (#334) ya no se
   escribe aquí: chatMigrarDesarrollo_ (chat.js) pasa sus filas al chat del principal. Queda para reconocer lo viejo. */
var DESARROLLO_ = { email: 'desarrollo', nombre: 'Desarrollo · mejoras del sistema', tels: [], principal: false };

function paraClaudeHoja_() {
  var sh = hojaCrear_('ALMA_PARA_CLAUDE', PARA_CLAUDE_CAB_);
  if (sh.getLastColumn() < PARA_CLAUDE_CAB_.length) sh.getRange(1, 1, 1, PARA_CLAUDE_CAB_.length).setValues([PARA_CLAUDE_CAB_]);
  return sh;
}
function paraClaudeHuella_(t) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(t), Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}
function esAdminPrincipal_(adm) { return !!(adm && (adm.principal || adm.por_perfil)); }   // su ficha; por_perfil: sin lista, hubAdmSes_ (puertaadmin.js, Decisión 222)

function paraClaudeCrear_(adm, inp) {
  var freno = typeof envioGuardadoFrena_ === 'function' ? envioGuardadoFrena_() : '';   // un pedido en GitHub es público. Decisión 175 (docs/decisiones/175-pedido-guardado-una-sola-vez.md)
  if (freno) return { ok: false, error: freno };
  inp = inp || {};
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal puede pedir cambios al sistema. Dile que se lo pida a Juan.' };
  var titulo = String(inp.titulo || '').trim().slice(0, 100); if (!titulo || !String(inp.que_quiere || '').trim()) return { ok: false, error: 'Falta el título o qué se quiere.' };
  var quien = (adm && adm.nombre) || 'Equipo', id = 'pc' + Date.now(), fecha = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HH:mm');
  /* Microproyecto (#374): un ajuste se suma al suyo (mismo issue como comentario, misma rama y PR, historial completo);
     si su PR ya se unió, es la «segunda parte» (PR nuevo, mismo historial). Un pedido nuevo abre uno. */
  var m = null; try { m = inp.micro ? microLeer_(inp.micro) : null; } catch (e) { console.error('microLeer_: ' + e); }
  /* Un pedido de Juan sin microproyecto (llamada, WhatsApp, Maricarmen, Claudio, chat) busca antes si ya hay uno abierto
     de lo mismo (unificar.js, #715). Un reintento mientras Claude trabaja no abre otra sesión. */
  var uni = null, canal = String(inp.canal || (typeof AGENTE_CANAL_ !== 'undefined' && AGENTE_CANAL_) || '');
  if (!m && inp.unificar) {
    var textoUni = String(inp.literal || inp.resumen || '').trim() || titulo;
    var tU = Date.now();
    try { uni = microUnificar_(adm, textoUni); m = uni ? microLeer_(uni.id) : null; } catch (e) { console.error('microUnificar_: ' + e); uni = null; m = null; }
    pcMs_('unificar', tU);   // cronómetro (claudiofondo.js)
    if (!m) uni = null;
    else if (uni.por === 'reintento' && unifEnCurso_(m)) return unifAnotarReintento_(adm, m, textoUni, canal);
  }
  var ajuste = !!m, segunda = false, prAnterior = '', sesionAnterior = m ? m.sesion : '';
  var sp = m ? microSegundaParte_(m) : null; if (sp) { segunda = true; prAnterior = sp.pr; }
  if (!m) m = microCrear_(adm, inp.nombre || titulo);
  var queQuiere = String(inp.que_quiere).trim();
  /* Pedido entre agentes en JSON (Juan, 12-nov-2026): Claude lo recibe tal cual; en el issue va como bloque json y en el
     historial y el chat de Juan, en simple (inp.resumen o su «tarea»): el JSON es lenguaje interno. */
  var pedJson = null; if (/^\{/.test(queQuiere)) { try { pedJson = JSON.parse(queQuiere); } catch (e) { pedJson = null; } }
  /* Sus palabras tal cual (literal.js, Juan 17-nov-2026): arriba del pedido y en el historial, antes que cualquier resumen. */
  var lit = String(inp.literal || '').trim();
  var queSimple = String(lit || inp.resumen || (pedJson && pedJson.tarea) || queQuiere).trim();
  var queCuerpo = pedJson ? '```json\n' + queQuiere + '\n```' : queQuiere;
  /* Nivel: lo que dijeron Juan o Alma (inp.nivel); si no, un ajuste hereda el de su microproyecto; si no, complejo. */
  var nivel = inp.nivel ? claudeNivel_(inp.nivel) : ajuste ? claudeNivel_(m.nivel) : 'complejo';
  var notaUni = uni ? unifNota_(uni, canal) : '';
  m.ajustes.push({ ts: Date.now(), de: 'juan', texto: (ajuste ? '' : titulo + ': ') + (notaUni ? notaUni + ' ' : '') + queSimple });
  var como = microComoSeguir_(m, segunda, prAnterior);
  var cuerpo = (ajuste ? '**' + (segunda ? 'Segunda parte' : 'Ajuste') + ' de ' + quien + ' a través de ALMA** · ' + fecha + ' (hora de Guatemala)\n\n' + (notaUni ? '_' + notaUni + '_\n\n' : '') + literalBloque_(lit) + '### Lo nuevo\n' + queCuerpo + '\n\n'
    : '**Pedido de ' + quien + ' a través de ALMA** · ' + fecha + ' (hora de Guatemala)\n\n' +
    '**Dónde:** ' + (inp.app || 'Otro') + ' · **Tipo:** ' + String(inp.tipo || 'mejora').replace('_', ' ') + ' · **Prioridad:** ' + (inp.prioridad || 'normal') + '\n\n' + literalBloque_(lit) +
    (String(inp.que_pasa || '').trim() ? '### Qué pasa hoy\n' + String(inp.que_pasa).trim() + '\n\n' : '') +
    (pedJson ? '### Pedido (JSON)\n' : '### Cómo debería funcionar\n') + queCuerpo + '\n\n' +
    (String(inp.ejemplo || '').trim() ? '### Ejemplo\n' + String(inp.ejemplo).trim() + '\n\n' : '')) +
    '**Microproyecto:** «' + m.nombre + '» (' + m.id + (m.parte > 1 ? ' · parte ' + m.parte : '') + '). ' + como + '\n\n' +
    '**Nivel:** ' + claudeNivelTexto_(nivel) + '\n\n' +
    '---\n_Lo dictó ' + quien + ' a ALMA. Claude: sigue el método de CLAUDE.md (glosario, pregunta primero lo que es decisión de Juan, prototipos si es visual, spec y tickets si es grande, dos revisiones, evidencia en el PR). ' +
    (ajuste ? 'Es parte de un trabajo que ya empezó: lee el historial completo antes de tocar nada.' : 'Trabájalo en una rama nueva, abre un PR y enlázalo aquí.') + ' No incluyas datos personales de huéspedes._';
  var issue = m.issue || '', tI = Date.now();
  var pg = PropertiesService.getScriptProperties(), tok = pg.getProperty('GITHUB_TOKEN') || pg.getProperty('GITHUB_PRS');   // la llave de Conexiones también sirve
  if (tok && issue) { try { microComentar_(issue, cuerpo); } catch (e) { console.error('paraClaude comentario: ' + e); } }   // el ajuste va como comentario, no otro issue
  else if (tok) issue = paraClaudeIssue_(tok, inp.app, ajuste ? m.nombre : titulo, cuerpo, inp.tipo, inp.prioridad);
  m.issue = issue; pcMs_('issue', tI);
  /* La instrucción lleva el historial completo: cada disparo abre una sesión nueva de Claude, sin memoria. */
  /* La Biblioteca de Claudio (biblioteca.js) va en la instrucción, no en el issue: la lista y cómo leer o pedir uno. */
  var hubUrl = PropertiesService.getScriptProperties().getProperty('HUB_URL') || HUB_EXEC_DEF_, biblio = '';
  try { biblio = bibliotecaParaClaude_(hubUrl); } catch (e) { console.error('bibliotecaParaClaude_: ' + e); }
  var pantalla = ''; try { pantalla = pantallaParaClaude_(adm.email); } catch (e) { console.error('pantallaParaClaude_: ' + e); }   // la captura que acaba de mandar (pantalla.js): solo aquí, nunca en el issue
  /* inp.privado: lo que es solo para Claudio (el registro de una prueba guiada, pruebaguiada.js): como la pantalla, solo en
     la instrucción; nunca en el issue (cuerpo), que es público. */
  var privado = String(inp.privado || '').trim();
  var instruccion = cuerpo + (pantalla ? '\n\n' + pantalla : '') + (privado ? '\n\n' + privado : '') + (m.ajustes.length > 1 ? '\n\n### Historial del microproyecto (lo más viejo primero)\n' + microHistorialTexto_(m).slice(-40000) : '') + (biblio ? '\n\n' + biblio : '') + '\n\n' + MICRO_RESPONDER_;
  var llave = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  var lector = biblio ? Utilities.getUuid().replace(/-/g, '') : '';   // solo leer la biblioteca; distinta de la llave de responder
  var tL = Date.now(), disparo = paraClaudeDisparar_({ id: id, llave: llave, respuesta_url: hubUrl, biblioteca: lector ? { lector: lector } : undefined,
    quien: quien, app: inp.app || 'Otro', tipo: inp.tipo || 'mejora', prioridad: inp.prioridad || 'normal', titulo: ajuste ? m.nombre + ' · ' + (segunda ? 'segunda parte' : 'ajuste') : titulo,
    instruccion: instruccion, issue: issue, micro: microParaClaude_(m, { ajuste: ajuste, segunda: segunda, como: como, sesionAnterior: sesionAnterior }) }, nivel);
  pcMs_('lanzar', tL);
  if (disparo.ok) nivel = claudeNivel_(disparo.nivel);   // sin la llave de la sencilla corrió la compleja: el chip dice la verdad
  m.nivel = nivel; var tH = Date.now();
  if (disparo.ok) { m.estado = MICRO_ESTADOS_.trabajo; m.ultima_pregunta = ''; m.opciones = []; if (disparo.url) m.sesion = disparo.url; }
  else if (!ajuste) m.estado = MICRO_ESTADOS_.trabajo;   // quedó en la lista (y en el issue); la tarjeta lo muestra igual
  try { microGuardar_(m); } catch (e) { console.error('microGuardar_: ' + e); }
  if (m.fila) { try { abrePedido_(adm && adm.email, m.id); } catch (e) { console.error('abrePedido_: ' + e); } }   // uno de sus pedidos recientes (almaabre.js)
  /* chat: en qué chat con Alma caen sus respuestas (el de quien lo pidió). micro: su microproyecto. */
  try { paraClaudeHoja_().appendRow(celdaSegura_([id, fecha, quien, inp.app || 'Otro', inp.tipo || 'mejora', inp.prioridad || 'normal', ajuste ? m.nombre : titulo, cuerpo.slice(0, 45000), disparo.ok ? 'con Claude' : 'pendiente', issue, disparo.url || '', '', disparo.ok ? paraClaudeHuella_(llave) : '', '', (adm && adm.email) || '', m.id, nivel, disparo.ok && lector ? paraClaudeHuella_(lector) : '', disparo.ok && lector ? Date.now() : ''])); }
  catch (e) { return { ok: false, error: 'No pude guardarlo: ' + e }; }
  /* Lo que no salió de un mensaje suyo (rondas de los agentes, bots de prueba, Pendientes) queda anotado en su chat.
     Lo que sí salió de su chat (sinChat) ya está ahí: su mensaje y la respuesta de Alma. */
  if (!inp.sinChat && adm && adm.email) {
    try { opGuardar_(adm, 'alma', 'claude', 'Pedido para Claudio · ' + (ajuste ? m.nombre : titulo) + '\n\n' + queSimple.slice(0, 1500) + (disparo.ok ? '' : '\n\n(No se pudo enviar directo a Claudio: ' + disparo.error + '. Quedó en la lista de pedidos.)'), [], CHAT_DESARROLLO_); } catch (e) { console.error('Pedido en el chat: ' + e); }
  }
  pcMs_('hoja', tH);
  eqDesarrolloSuave_();   // el estado de Desarrollo, al día (equipos.js)
  return { ok: true, id: id, issue: issue || undefined, claude: disparo.ok, nivel: nivel, nivelNota: disparo.ok ? (disparo.nota || '') : '', micro: { id: m.id, nombre: m.nombre, ajuste: ajuste, segunda: segunda, parte: m.parte, nivel: nivel, unido: uni ? uni.por : '' },
    nota: disparo.ok ? 'Listo, quedó pedido.' : paraClaudeNotaFallo_(disparo, issue) };
}
/* El issue del pedido en GitHub. Devuelve su enlace o '' (sin cupo de Google, GitHub caído…): nunca rompe el pedido. */
function paraClaudeIssue_(tok, app, titulo, cuerpo, tipo, prioridad) {
  try {
    var r = uf_('https://api.github.com/repos/' + PARA_CLAUDE_REPO_ + '/issues', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      payload: JSON.stringify({ title: '[' + (app || 'Otro') + '] ' + titulo, body: cuerpo, labels: ['alma-mejora', String(tipo || 'mejora'), 'prioridad-' + (prioridad || 'normal')] }) });
    if (r.getResponseCode() < 300) return JSON.parse(r.getContentText()).html_url || '';
    console.error('GitHub issue ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 200));
  } catch (e) { console.error('paraClaude GitHub: ' + e); }
  return '';
}

/* ═══ PEDIDOS QUE NO SALIERON (17-nov-2026) ═══════════════════════════════════════════════════════════════════════
   El 17-nov se acabó el cupo diario de llamadas a internet de la cuenta de Google (cupo.js) y dos pedidos de Juan a
   Claudio se quedaron en la hoja como «pendiente», sin issue ni sesión. Alma le dijo «falta CLAUDE_RUTINA_TOKEN», que no
   era cierto: la llave estaba; lo que faltaba era cupo. Ahora:
   · La nota dice la causa real (paraClaudeNotaFallo_): sin cupo, «se lo mando solo en cuanto vuelva el cupo».
   · aprender() (cada hora) vuelve a mandar los pedidos «pendiente» de las últimas PC_REINTENTO_H_ horas que nunca
     llegaron a Claudio (sin sesión), del más viejo al más nuevo, como mucho PC_REINTENTO_TANDA_ por hora. Si Google sigue
     sin cupo, para en el primero (no gasta más) y no cuenta como intento; otro error cuenta, y a los PC_REINTENTO_MAX_
     intentos se deja (queda en la lista, como antes). No es «fondo»: es un pedido de Juan, corre aunque el cupo esté en
     pausa. Un pedido que ya salió no se toca. */
var PC_REINTENTO_H_ = 240, PC_REINTENTO_MAX_ = 6, PC_REINTENTO_TANDA_ = 3;
/* De vuelta a la espera: el pedido queda «pendiente», sin sesión ni llave (la que salió deja de valer: si esa rutina despierta
   tarde, no responde dos veces), y sale solo con el reintento de cada hora. Del 18 al 22-dic-2026, con el plan y el tope de
   la API llenos a la vez, 60 pedidos quedaron en «fallo» y nada los volvía a mandar. La ventana PC_REINTENTO_H_ cubre un
   límite semanal entero. solo(estado, fila): si no se cumple, no se toca. Decisión 129 (docs/decisiones/129-cadena-de-respaldo-de-claudio.md) */
function paraClaudeAEspera_(ids, solo, o) {
  o = o || {}; solo = solo || function (estado) { return estado === 'con Claude'; };   // de fábrica: nunca toca lo respondido ni lo cerrado
  var out = { ok: false, en_espera: [], dejados: [], no_encontrados: [] };
  var soltar = candadoTomar_(20000); if (!soltar) { out.error = 'candado ocupado'; return out; }
  try {
    var sh = paraClaudeHoja_(), n = sh.getLastRow(), C = {}; PARA_CLAUDE_CAB_.forEach(function (k, i) { C[k] = i; });
    var ini = Math.max(2, n - 300), v = n < 2 ? [] : sh.getRange(ini, 1, n - ini + 1, PARA_CLAUDE_CAB_.length).getValues(), vistos = {};
    var desde = Date.now() - PC_REINTENTO_H_ * 3600000;
    v.forEach(function (r, i) {
      var id = String(r[C.id]); if (ids.indexOf(id) < 0) return; vistos[id] = true;
      if (!(Number(id.replace(/^pc/, '')) > desde) || !solo(String(r[C.estado]), r, C, v)) { out.dejados.push(id); return; }   // más viejo que la ventana: el reintento no lo tomaría nunca
      out.en_espera.push(id); if (o.ensayo) return;
      ['sesion', 'llave', 'respuesta'].forEach(function (k) { sh.getRange(ini + i, C[k] + 1).setValue(''); });
      sh.getRange(ini + i, C.estado + 1).setValue('pendiente');
      paraClaudeMicroEnEspera_(String(r[C.micro] || ''));
    });
    out.no_encontrados = ids.filter(function (id) { return !vistos[id]; }); out.ok = true; out.ensayo = !!o.ensayo;
    if (o.ensayo || !o.de_cero || !out.en_espera.length) return out;
    var p = PropertiesService.getScriptProperties(), reg = {}; try { reg = JSON.parse(p.getProperty('PC_REINTENTOS') || '{}') || {}; } catch (e) { reg = {}; }
    out.en_espera.forEach(function (id) { delete reg[id]; }); p.setProperty('PC_REINTENTOS', JSON.stringify(reg));
  } finally { soltar(); }
  try { pcSucio_(true); } catch (e) {}
  return out;
}
/* El microproyecto no le pide a Juan que responda un «Claudio no pudo» de un pedido que volvió a la espera. */
function paraClaudeMicroEnEspera_(id) {
  try {
    var m = id ? microLeer_(id) : null;
    if (!m || m.estado !== MICRO_ESTADOS_.pregunta || !/^Claudio no pudo/.test(String(m.ultima_pregunta || ''))) return;
    m.estado = MICRO_ESTADOS_.trabajo; m.ultima_pregunta = ''; m.opciones = []; microGuardar_(m);
  } catch (e) { console.error('paraClaudeMicroEnEspera_: ' + e); }
}
/* Robot para_claude_relanzar { ids, ensayo: true por defecto }: los que quedaron en «fallo», o «con Claude» hace más de 24 h sin
   respuesta, vuelven a la espera. No se toca lo respondido, lo que está en marcha, un microproyecto ya listo, unido o cerrado,
   ni el que ya tiene un pedido más nuevo vivo (saldría dos veces). */
function paraClaudeRelanzar_(b) {
  var ids = (Array.isArray(b && b.ids) ? b.ids : []).map(String).filter(function (id) { return /^pc\d{6,20}$/.test(id); }).slice(0, 20);
  if (!ids.length) return { ok: false, error: 'faltan los ids' };
  return paraClaudeAEspera_(ids, paraClaudeSirveRelanzar_(Date.now()), { ensayo: b.ensayo !== false, de_cero: true });
}
/* La regla de «trabado», una sola vez: la usan el robot de relanzar y las tandas. (estado, fila, C, filas) → sí o no. */
function paraClaudeSirveRelanzar_(ahora) {
  var num = function (x) { return Number(String(x).replace(/^pc/, '')); };
  return function (estado, r, C, v) {
    if (!/^fallo/.test(estado) && !(estado === 'con Claude' && !String(r[C.respuesta]) && ahora - num(r[C.id]) > 24 * 3600000)) return false;
    var mid = String(r[C.micro] || ''); if (!mid) return true;
    if (v.some(function (x) { return String(x[C.micro]) === mid && num(x[C.id]) > num(r[C.id]) && !/^fallo/.test(String(x[C.estado])); })) return false;
    var m = null; try { m = microLeer_(mid); } catch (e) {}
    return !m || [MICRO_ESTADOS_.listo, MICRO_ESTADOS_.unido, MICRO_ESTADOS_.cerrado].indexOf(m.estado) < 0;
  };
}
/* Tandas de relanzar (22-dic-2026, Hub #2061): los pedidos trabados del 18 al 22-dic vuelven solos, de 5 en 5 cada 3 h desde el
   23-dic 00:10 UTC, errores primero (tipo «error», luego prioridad alta o urgente, luego el más viejo), para no llenar otra vez
   el plan. Corre con aprender() (cada hora, aunque el cupo esté en pausa): la tanda queda «pendiente» y sale con el reintento
   de la hora siguiente (3 por hora como mucho). Nunca lanza un error: aprender() sigue.
   Una tanda espera, sin contar, si todavía quedan 5 «pendiente» sin salir; sin trabados, el programa termina. Su avance vive en
   la Propiedad PC_RELANZAR_TANDAS; el robot para_claude_tandas lo muestra o lo pausa. Decisión 129 (docs/decisiones/129-cadena-de-respaldo-de-claudio.md) */
var PC_TANDAS_FABRICA_ = { desde: Date.UTC(2026, 11, 23, 0, 10), cada_h: 3, tanda: 5, tandas: 10 };
function paraClaudeTandasEstado_() {
  var e = {}; try { e = JSON.parse(PropertiesService.getScriptProperties().getProperty('PC_RELANZAR_TANDAS') || '{}') || {}; } catch (x) { e = {}; }
  return Object.assign({}, PC_TANDAS_FABRICA_, { hechas: 0, ultima: 0, ids: [], terminado: false, pausado: false }, e);
}
function paraClaudeTandasGuardar_(e) {
  PropertiesService.getScriptProperties().setProperty('PC_RELANZAR_TANDAS', JSON.stringify(Object.assign({}, e, { ids: (e.ids || []).slice(-60) })));
}
/* Las últimas 300 filas de la hoja (como el reintento), sin escribir nada. */
function paraClaudeTandaFilas_() {
  var sh = paraClaudeHoja_(), n = sh.getLastRow(), C = {}; PARA_CLAUDE_CAB_.forEach(function (k, i) { C[k] = i; });
  var ini = Math.max(2, n - 300);
  return { C: C, v: n < 2 ? [] : sh.getRange(ini, 1, n - ini + 1, PARA_CLAUDE_CAB_.length).getValues() };
}
/* Los n trabados que salen primero: dentro de la ventana del reintento, con la misma regla del robot, errores primero. */
function paraClaudeTandaCandidatos_(n) {
  var t = paraClaudeTandaFilas_(), C = t.C, v = t.v, ahora = Date.now(), sirve = paraClaudeSirveRelanzar_(ahora), desde = ahora - PC_REINTENTO_H_ * 3600000;
  var num = function (r) { return Number(String(r[C.id]).replace(/^pc/, '')); };
  var peso = function (r) { return (String(r[C.tipo]) === 'error' ? 0 : 2) + (/^(alta|urgente)$/i.test(String(r[C.prioridad])) ? 0 : 1); };
  return v.filter(function (r) { return /^pc\d{6,20}$/.test(String(r[C.id])) && num(r) > desde && sirve(String(r[C.estado]), r, C, v); })
    .sort(function (a, b) { return peso(a) - peso(b) || num(a) - num(b); })
    .slice(0, n).map(function (r) { return String(r[C.id]); });
}
/* Cuántos «pendiente» esperan todavía su salida (sin sesión ni llave, dentro de la ventana), con el criterio del reintento. */
function paraClaudePendientesSinSalir_() {
  var t = paraClaudeTandaFilas_(), C = t.C, desde = Date.now() - PC_REINTENTO_H_ * 3600000;
  return t.v.filter(function (r) { return String(r[C.estado]) === 'pendiente' && !String(r[C.sesion]) && !String(r[C.llave]) && Number(String(r[C.id]).replace(/^pc/, '')) > desde; }).length;
}
function paraClaudeTandaSiToca_(ahoraMs) {
  try { return paraClaudeTandaCorrer_(ahoraMs); } catch (x) { console.error('paraClaudeTandaSiToca_: ' + x); return { ok: false, error: String(x) }; }
}
function paraClaudeTandaCorrer_(ahoraMs) {
  var ahora = ahoraMs || Date.now(), e = paraClaudeTandasEstado_();
  if (e.terminado || e.pausado || e.hechas >= e.tandas) return { ok: true, nada: e.pausado ? 'pausado' : 'terminado' };
  var toca = e.desde + e.hechas * e.cada_h * 3600000;
  if (ahora < toca) return { ok: true, nada: 'todavía no', proxima: new Date(toca).toISOString() };
  if (paraClaudePendientesSinSalir_() >= e.tanda) return { ok: true, nada: 'quedan pendientes de la anterior' };
  var ids = paraClaudeTandaCandidatos_(e.tanda);
  if (!ids.length) { e.terminado = true; paraClaudeTandasGuardar_(e); return { ok: true, nada: 'sin trabados', terminado: true }; }
  var r = paraClaudeRelanzar_({ ids: ids, ensayo: false });
  if (!r.ok) return r;   // candado ocupado: a la hora siguiente, no cuenta
  e.hechas++; e.ultima = ahora; e.ids = (e.ids || []).concat(r.en_espera); paraClaudeTandasGuardar_(e);
  console.log('Tanda ' + e.hechas + '/' + e.tandas + ': ' + r.en_espera.join(', '));
  return { ok: true, tanda: e.hechas, en_espera: r.en_espera, dejados: r.dejados };
}
/* Robot para_claude_tandas { pausar | seguir }: cómo van las tandas y los 5 que saldrían en la próxima. */
function paraClaudeTandas_(b) {
  b = b || {}; var e = paraClaudeTandasEstado_();
  if (b.pausar || b.seguir) { e.pausado = !!b.pausar; paraClaudeTandasGuardar_(e); }
  var fin = e.terminado || e.hechas >= e.tandas;
  return { ok: true, hechas: e.hechas, tandas: e.tandas, pausado: !!e.pausado, terminado: !!fin, ids: e.ids || [],
    proxima: fin ? '' : new Date(e.desde + e.hechas * e.cada_h * 3600000).toISOString(), candidatos: fin ? [] : paraClaudeTandaCandidatos_(e.tanda) };
}
/* Al reenviar un pedido que nació del Registro, vuelve su parte privada (lo que Juan eligió, sus notas, el historial y «no le
   escribas a nadie de fuera»): la fila solo guarda el texto público. Va solo en la instrucción, nunca en el issue. */
function paraClaudePrivado_(microId, publico) {
  try {
    if (!microId) return '';
    var m = microFilasTodas_().filter(function (x) { return x.origen === REG_ORIGEN_SESION_ && x.sesion === 'mp:' + microId; })[0]; if (!m) return '';
    var falta = /Lo que falta: ([\s\S]*?)\. Constrúyelo con el método/.exec(publico);
    m = Object.assign({}, m, { que_falta: falta ? falta[1] : '' });
    return (/^Proyecto del Registro que esperaba/.test(publico) ? colaSesionPedido_(m) : regSeguirPedido_(m)).privado;
  } catch (e) { console.error('paraClaudePrivado_: ' + e); return ''; }
}
function paraClaudeSinCupo_(e) { return /too many times|Bandwidth quota|urlfetch/i.test(String((e && e.message) || e || '')); }
/* Sin acceso a GitHub (28-nov-2026, pc1795924113707): desde el 28-nov la rutina de Claudio responde 400 «GitHub repository
   access check failed» (la corrida queda ACCESS_DENIED): la cuenta de GitHub de Claude perdió el acceso. Es de la cuenta,
   no del pedido: como sin cupo, el reintento para en el primero y no cuenta el intento (antes gastaba los 6 intentos de
   cada pedido en unas horas y los dejaba aunque el acceso volviera), y la nota le dice a Juan la causa y qué hacer. */
function paraClaudeSinAcceso_(e) { return /repository access check failed|ACCESS_DENIED/i.test(String((e && e.message) || e || '')); }
/* El pedido completo de una fila de ALMA_PARA_CLAUDE, listo para salir (lo usan el reintento de cada hora y el respaldo de
   GitHub, claudiodonde.js): su issue si faltaba, el historial del microproyecto, la Biblioteca y una llave nueva de un
   solo uso. Nada sale de aquí: quien lo manda guarda la huella de la llave en la fila. */
function paraClaudeArmarFila_(r, C, hubUrl, sh, fila, tok) {
  if (tok === undefined) { var P = PropertiesService.getScriptProperties(); tok = P.getProperty('GITHUB_TOKEN') || P.getProperty('GITHUB_PRS'); }
  var id = String(r[C.id]), m = null; try { m = r[C.micro] ? microLeer_(String(r[C.micro])) : null; } catch (e) { m = null; }
  var cuerpo = String(r[C.detalle]), issue = String(r[C.issue] || (m && m.issue) || ''), ajuste = /^\*\*(Ajuste|Segunda parte) /.test(cuerpo);
  if (!issue && tok) {
    issue = paraClaudeIssue_(tok, String(r[C.app]), String(r[C.titulo]), cuerpo, String(r[C.tipo]), String(r[C.prioridad]));
    if (issue) { sh.getRange(fila, C.issue + 1).setValue(issue); if (m) m.issue = issue; }
  }
  /* Mientras esperaba, el PR pudo unirse o nacer: se dice cómo seguir HOY, no como cuando Juan lo pidió. */
  var COMO = /(\*\*Microproyecto:\*\* «[^\n]*?» \([^)\n]*\)\. )([^\n]*)/, sp = m ? microSegundaParte_(m, id) : null, viejo = (COMO.exec(cuerpo) || [])[2] || '';
  var segunda = !!sp || (!!m && !m.pr && !m.rama && /^\*\*Segunda parte /.test(cuerpo));
  var como = !m ? '' : sp ? microComoSeguir_(m, true, sp.pr) : segunda && viejo ? viejo : microComoSeguir_(m, segunda, '');
  if (como) cuerpo = cuerpo.replace(COMO, function (_, a) { return a + como; });
  var biblio = ''; try { biblio = bibliotecaParaClaude_(hubUrl); } catch (e) {}
  var privado = paraClaudePrivado_(String(r[C.micro] || ''), cuerpo);
  var instruccion = cuerpo + (privado ? '\n\n' + privado : '') + (m && m.ajustes.length > 1 ? '\n\n### Historial del microproyecto (lo más viejo primero)\n' + microHistorialTexto_(m).slice(-40000) : '') + (biblio ? '\n\n' + biblio : '') + '\n\n' + MICRO_RESPONDER_;
  var llave = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''), lector = biblio ? Utilities.getUuid().replace(/-/g, '') : '';
  var titulo = String(r[C.titulo]) + (ajuste ? ' · ajuste' : '');
  var pedido = { id: id, llave: llave, respuesta_url: hubUrl, biblioteca: lector ? { lector: lector } : undefined, quien: String(r[C.quien]),
    app: String(r[C.app]), tipo: String(r[C.tipo]), prioridad: String(r[C.prioridad]), titulo: titulo, instruccion: instruccion, issue: issue, reenviado: true,
    micro: m ? microParaClaude_(m, { ajuste: ajuste, segunda: segunda, como: como, sesionAnterior: m.sesion }) : undefined };
  if (m && m.relevo && claudioRelevoConPlan_(m, id)) pedido.modo = 'ejecutar';   // ya está pensado: el plan se lo da «empecé» (claudiorelevo.js)
  return { pedido: pedido, llave: llave, lector: lector, m: m };
}
function paraClaudeNotaFallo_(disparo, issue) {
  var err = String((disparo && disparo.error) || '');
  if (paraClaudeSinCupo_(err)) return 'Quedó guardado, pero Google se quedó sin cupo de llamadas por hoy y no pude mandárselo a Claudio. Se lo mando solo en cuanto vuelva el cupo.';
  if (paraClaudeSinAcceso_(err)) return 'Quedó guardado en la lista de pedidos, pero Claudio no pudo arrancar: su cuenta de GitHub perdió el acceso a los repositorios. ' +
    'Se lo mando solo en cuanto vuelva el acceso. Para arreglarlo: entra a claude.ai/connect-github y vuelve a conectar GitHub.';
  /* Ni el plan ni la API pueden ahora (claudiodonde.js): no es un error, es una espera. Decisión 129 (docs/decisiones/129-cadena-de-respaldo-de-claudio.md) */
  if (/^en espera:/.test(err)) return 'Quedó guardado en la lista de pedidos: ' + err.replace(/^en espera:\s*/, '') + '. Sale solo en cuanto uno vuelva.';
  if (/^ocupado:/.test(err)) return 'Quedó guardado: Claudio sigue con lo anterior de este mismo trabajo y toma esto en cuanto termine.';
  if (/falta CLAUDE_RUTINA_TOKEN/.test(err)) return 'Quedó guardado en la lista de pedidos, pero no arrancó: falta CLAUDE_RUTINA_TOKEN.';
  return (issue ? 'Quedó pedido en la lista (' : 'Quedó guardado en la lista de pedidos (') + 'el arranque directo falló: ' + err.slice(0, 120) + '). Lo vuelvo a intentar solo en la próxima hora.';
}
function paraClaudeReintentar_() {
  var p = PropertiesService.getScriptProperties(), out = { ok: true, enviados: [], sin_cupo: false, sin_acceso: false, dejados: [] };
  if (!p.getProperty('CLAUDE_RUTINA_TOKEN')) return out;
  var soltar = candadoTomar_(1000); if (!soltar) { out.ocupado = true; return out; }
  try {
    var sh = paraClaudeHoja_(), n = sh.getLastRow(); if (n < 2) return out;
    var C = {}; PARA_CLAUDE_CAB_.forEach(function (k, i) { C[k] = i; });
    var ini = Math.max(2, n - 300), v = sh.getRange(ini, 1, n - ini + 1, PARA_CLAUDE_CAB_.length).getValues();
    var reg = {}; try { reg = JSON.parse(p.getProperty('PC_REINTENTOS') || '{}') || {}; } catch (e) { reg = {}; }
    var desde = Date.now() - PC_REINTENTO_H_ * 3600000, tok = p.getProperty('GITHUB_TOKEN') || p.getProperty('GITHUB_PRS'), hubUrl = p.getProperty('HUB_URL') || HUB_EXEC_DEF_;
    var tanda = claudioPlanEnDuda_() ? 1 : PC_REINTENTO_TANDA_;   // tras el plan lleno, uno de prueba; con su «empecé» vuelve la tanda
    for (var i = 0; i < v.length && out.enviados.length < tanda; i++) {
      var r = v[i], id = String(r[C.id]), t = Number(id.replace(/^pc/, ''));
      if (String(r[C.estado]) !== 'pendiente' || String(r[C.sesion]) || String(r[C.llave]) || !(t > desde)) continue;
      if ((reg[id] || 0) >= PC_REINTENTO_MAX_) { out.dejados.push(id); continue; }
      var fila = ini + i, armado = paraClaudeArmarFila_(r, C, hubUrl, sh, fila, tok), m = armado.m, llave = armado.llave, lector = armado.lector;
      var d = paraClaudeDisparar_(armado.pedido, String(r[C.nivel]));
      if (!d.ok) {
        if (paraClaudeSinCupo_(d.error)) { out.sin_cupo = true; break; }   // sigue sin cupo: no gasta más ni cuenta el intento
        if (paraClaudeSinAcceso_(d.error)) { out.sin_acceso = true; break; }   // la cuenta sigue sin acceso a GitHub: igual
        if (/^ocupado:/.test(String(d.error || ''))) continue;   // lo tiene otro cerebro: no es un intento, y los demás pedidos siguen
        if (claudioEnEspera_(d.error)) { out.en_espera = true; break; }   // ni el plan ni la API pueden (claudiodonde.js): esperar no es un intento
        reg[id] = (reg[id] || 0) + 1; continue;
      }
      sh.getRange(fila, C.estado + 1).setValue('con Claude');
      sh.getRange(fila, C.sesion + 1).setValue(celdaSegura_(d.url || ''));
      sh.getRange(fila, C.llave + 1).setValue(paraClaudeHuella_(llave));
      sh.getRange(fila, C.nivel + 1).setValue(claudeNivel_(d.nivel));
      if (lector) { sh.getRange(fila, C.lector + 1).setValue(paraClaudeHuella_(lector)); sh.getRange(fila, C.fecha_lector + 1).setValue(Date.now()); }
      if (m) { m.estado = MICRO_ESTADOS_.trabajo; if (d.url) m.sesion = d.url; try { microGuardar_(m); } catch (e) { console.error('microGuardar_: ' + e); } }
      delete reg[id]; out.enviados.push(id);
    }
    Object.keys(reg).forEach(function (k) { if (!(Number(k.replace(/^pc/, '')) > desde)) delete reg[k]; });
    p.setProperty('PC_REINTENTOS', JSON.stringify(reg));
  } finally { soltar(); }
  if (out.enviados.length) console.log('paraClaudeReintentar_: reenviados ' + out.enviados.join(', '));
  return out;
}
/* Apps viejas que todavía responden en la conversación «Desarrollo» (resId op:desarrollo): el mensaje entra al chat del
   principal como Propósito · Desarrollo. Como en todo el chat (chat.js), queda de borrador y Alma pregunta
   «¿Se lo mando a Claude?»; si el mensaje es la respuesta a esa pregunta, se resuelve. Solo el principal, con su sesión. */
function paraClaudeDesdeChat_(ses, texto) {
  texto = String(texto || '').trim(); if (!texto) return { ok: false, error: 'faltan datos' };
  var adm = paraClaudePrincipalSes_(ses);
  if (!adm) return { ok: false, error: 'Solo el administrador principal puede pedirle cambios a Claudio.' };
  var rb = chatBorradorTurno_(adm, null, texto, 'hub');
  if (rb) return rb.claude && !rb.claude.ok ? { ok: false, error: rb.alma.texto, alma: rb.alma } : rb;
  var yo = opGuardar_(adm, 'yo', 'hub', texto, [], CHAT_DESARROLLO_);
  var d = chatDesarrollo_(adm, texto, '', [], { canal: 'hub' });
  var alma = opGuardar_(adm, 'alma', 'hub', d.texto, [], CHAT_DESARROLLO_);
  return { ok: true, yo: yo, alma: alma, borrador: d.borrador };
}
/* hub.spacioam.com/alma/conexiones.html: las llaves de las conexiones de Alma (Claude, Spotify, AirLabs, Google Home). Solo el admin
   principal con su sesión; las llaves nunca se devuelven, solo si están puestas. */
function conexiones_(ses, b) {
  var adm = ses && ses.email ? adminPorEmail_(ses.email) : null;
  if (adm && !adm.principal) { try { adm = vozWebAdmin_(ses) || adm; } catch (e) {} }
  if (!adm || !esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal puede ver las conexiones.' };
  var p = PropertiesService.getScriptProperties(), g = b.guardar || {};
  if (g.claude) { if (!/^sk-ant-oat01-[\w-]{20,}$/.test(String(g.claude).trim())) return { ok: false, error: 'La llave de Claude empieza con sk-ant-oat01-' }; p.setProperty('CLAUDE_RUTINA_TOKEN', String(g.claude).trim()); }
  if (g.spotifyId) p.setProperty('SPOTIFY_CLIENT_ID', String(g.spotifyId).trim());
  if (g.spotifySecret) p.setProperty('SPOTIFY_CLIENT_SECRET', String(g.spotifySecret).trim());
  if (g.github) p.setProperty('GITHUB_PRS', String(g.github).trim());
  /* AirLabs (vuelovivo.js): la llave del plan gratis, para la puerta y el embarque al día. Es la principal. */
  if (g.airlabs) { var al = String(g.airlabs).trim(); if (!/^[A-Za-z0-9-]{20,64}$/.test(al)) return { ok: false, error: 'Esa no parece la llave de AirLabs: son letras, números y guiones, sin espacios.' }; p.setProperty('AIRLABS_KEY', al); }
  if (b.desconectar === 'airlabs') p.deleteProperty('AIRLABS_KEY');
  /* FlightAware AeroAPI (vuelovivo.js), opcional: solo se usa si AirLabs no tiene llave o no encuentra el vuelo. */
  if (g.flightaware) { var fa = String(g.flightaware).trim(); if (!/^[A-Za-z0-9]{20,64}$/.test(fa)) return { ok: false, error: 'Esa no parece la llave de FlightAware: son letras y números, sin espacios (unas 32).' }; p.setProperty('FLIGHTAWARE_KEY', fa); }
  if (b.desconectar === 'flightaware') p.deleteProperty('FLIGHTAWARE_KEY');
  /* Respaldo del inicio de sesión (issue #318): el SESSION_SECRET del login, para comprobar la sesión aquí si el login no
     contesta (sin cupo de Google). Nunca se devuelve: solo si está puesto. */
  if (g.loginSecreto) { var ls = String(g.loginSecreto).trim(); if (ls.length < 32 || /\s/.test(ls)) return { ok: false, error: 'Esa no parece la llave: SESSION_SECRET es un texto largo, sin espacios (32 letras o más).' }; p.setProperty('LOGIN_SECRETO', ls);
    try { loginSecretoRepartir_(false); } catch (e) { console.warn('loginSecretoRepartir_: ' + e); } }   // y a Docs, Epi, Grow y Mi (entrarsincupo.js)
  /* El cerebro de Alma (BigQuery): el id del proyecto y la llave JSON de la cuenta de servicio. Se revisa que sea una
     llave de cuenta de servicio de verdad; nunca se devuelve, solo el correo de la cuenta (no es secreto). */
  if (g.bqProyecto) { if (!/^[a-z][a-z0-9-]{4,29}$/.test(String(g.bqProyecto).trim())) return { ok: false, error: 'El ID del proyecto va en minúsculas, con números y guiones (p. ej. alma-cerebro-123456).' }; p.setProperty('BQ_PROYECTO', String(g.bqProyecto).trim()); }
  if (g.bqCuenta) {
    var cj = null; try { cj = JSON.parse(String(g.bqCuenta)); } catch (e) {}
    if (!cj || cj.type !== 'service_account' || !cj.private_key || !cj.client_email) return { ok: false, error: 'Ese no es el archivo de la cuenta de servicio: es un JSON que dice "type": "service_account".' };
    p.setProperty('BQ_CUENTA', JSON.stringify(cj));
  }
  if (b.desconectar === 'spotify') p.deleteProperty('SPOTIFY_REFRESH');
  var canje = b.spotifyCodigo ? spotifyCanjear_(b.spotifyCodigo) : null;
  var out = { ok: true, claude: !!p.getProperty('CLAUDE_RUTINA_TOKEN'), claudeSencillo: !!p.getProperty('CLAUDE_RUTINA_TOKEN_SENCILLO'), spotify: spotifyEstado_(), github: !!(p.getProperty('GITHUB_PRS') || p.getProperty('GITHUB_TOKEN')), bigquery: conexBq_(p), loginSecreto: !!p.getProperty('LOGIN_SECRETO'), airlabs: vueloVivoEstado_(p, 'airlabs'), flightaware: vueloVivoEstado_(p, 'flightaware') };
  if (canje) out.canje = canje;
  if (b.vueloPrueba) out.vueloPrueba = vueloPrueba_(b.vueloPrueba);   // ¿el plan gratis de AirLabs da la puerta? (vuelovivo.js)
  /* El cerebro: «Cargar ahora» instala el activador y corre una tanda; con BigQuery puesto, siempre su estado. */
  if (out.bigquery.proyecto && out.bigquery.cuenta) {
    try {
      if (b.cerebro === 'cargar') { cerebroAsegurarActivador_(); out.carga = cerebroSincronizar_({ ahora: true }); }
      if (b.cerebro === 'probar') out.prueba = cerebroProbar_({ origen: 'conexiones' });           // la prueba del cerebro (cerebro_prueba.js)
      if (b.cerebro === 'umbral') out.umbral = cerUsarUmbralSugerido_();                          // solo cuando Juan lo toca
      /* Fuentes del cerebro: agregar o quitar una carpeta de Drive por su enlace (cerebro_fuentes.js) */
      if (b.cerebroFuente) out.fuente = b.cerebroFuente.quitar ? cerFuenteQuitar_(b.cerebroFuente.quitar) : cerFuenteAgregar_(b.cerebroFuente);
      out.cerebro = cerebroEstado_();
    } catch (e) { out.cerebro = { ok: false, error: String(e.message || e).slice(0, 200) }; }
  }
  if (b.conectar === 'spotify') { var a = spotifyAutorizar_(); if (!a.ok) return a; out.url = a.url; }
  return out;
}
function conexBq_(p) { var c = null; try { c = JSON.parse(p.getProperty('BQ_CUENTA') || 'null'); } catch (e) {} return { proyecto: p.getProperty('BQ_PROYECTO') || '', cuenta: c && c.client_email ? c.client_email : '' }; }
/* hub.spacioam.com/claude.html: el admin principal pega ahí las llaves de las dos tareas (la pantalla de Propiedades del
   script no deja agregar más de 50): la compleja (Opus, CLAUDE_RUTINA_TOKEN) y la sencilla (Sonnet,
   CLAUDE_RUTINA_TOKEN_SENCILLO). Con llaves vacías solo dice si ya hay; nunca las devuelve, solo sus 4 últimas letras.
   llave: la de la compleja (como siempre) · sencilla: la de la sencilla. */
function paraClaudeLlave_(ses, llave, sencilla) {
  var adm = ses && ses.email ? adminPorEmail_(ses.email) : null;
  if (adm && !adm.principal) { try { adm = vozWebAdmin_(ses) || adm; } catch (e) {} }   // también con su correo alterno
  if (!adm || !esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal puede guardar esta llave.' };
  var p = PropertiesService.getScriptProperties(); llave = String(llave || '').trim(); sencilla = String(sencilla || '').trim();
  var valida = /^sk-ant-oat01-[\w-]{20,}$/;
  if (llave && !valida.test(llave)) return { ok: false, error: 'Esa no parece la llave de la tarea compleja: empieza con sk-ant-oat01-' };
  if (sencilla && !valida.test(sencilla)) return { ok: false, error: 'Esa no parece la llave de la tarea sencilla: empieza con sk-ant-oat01-' };
  if (llave) p.setProperty('CLAUDE_RUTINA_TOKEN', llave);
  if (sencilla) p.setProperty('CLAUDE_RUTINA_TOKEN_SENCILLO', sencilla);
  var t = p.getProperty('CLAUDE_RUTINA_TOKEN') || '', ts = p.getProperty('CLAUDE_RUTINA_TOKEN_SENCILLO') || '';
  return { ok: true, guardada: !!t, termina: t ? t.slice(-4) : '', sencilla: { guardada: !!ts, termina: ts ? ts.slice(-4) : '' } };
}
/* Dispara la tarea de Claude Code del nivel (sencillo → Sonnet, complejo → Opus). Devuelve { ok, url, nivel, nota } o
   { ok:false, error, nivel }. nivel = el que de verdad corrió: sin la llave de la sencilla va a la compleja y nota lo dice.
   Sin reintentos: cada disparo abre una sesión. Las llaves nunca se registran ni se devuelven. */
/* Repos que la ejecución por API sí puede escribir (Juan, 14-dic-2026: tres vueltas de «Claudio no tiene permiso en Mi»).
   El secreto CLAUDIO_GH_TOKEN de .github/workflows/claudio.yml solo tiene Hub-Spacioam y alma-app. Un pedido de otra app
   (Mi, Hola, Epi, Grow, Docs, Spacio-am, Gentle Stoic) no va en «orquestar»: lo hace completo la rutina de Claude Code,
   que sí tiene esos repos. Si algún día se agregan al token, quítalos de esta lista.
   Decisión 011 (docs/decisiones/011-claudio-tres-modos.md). */
var CLAUDIO_FUERA_TOKEN_RE_ = /\b(mi|hola|epi|grow|docs)-spacioam\b|\b(mi|hola|epi|grow|docs)\.spacioam\.com\b|\[(Mi|Hola|Epi|Grow|Docs)\]|Desarrollo · (Mi|Hola|Epi|Grow|Docs)\b|\bspacio-am\b|gentle[- ]stoic/i;
function claudioFueraDelToken_(pedido) {
  pedido = pedido || {};
  var app = String(pedido.app || '').trim();
  if (/^(Mi|Hola|Epi|Grow|Docs|Gentle Stoic Parent|Spacio AM web)$/i.test(app)) return true;
  var m = pedido.micro || {}, hist = (m.historial || []).map(function (h) { return h && h.texto || ''; }).join('\n');
  var txt = [pedido.titulo, m.nombre, String(pedido.instruccion || '').slice(0, 20000), hist].join('\n');
  return CLAUDIO_FUERA_TOKEN_RE_.test(txt);
}
function paraClaudeDisparar_(pedido, nivel) {
  nivel = claudeNivel_(nivel);
  /* Dónde trabaja Claudio (Juan, 6-dic-2026, claudioapi.js): tokens → todo por la API; hibrido → la rutina del plan solo
     piensa (modo «orquestar») y la API ejecuta; claude_code → todo en la rutina.
     Decisión 011 (docs/decisiones/011-claudio-tres-modos.md). */
  /* Respaldo con tokens (Juan, 6-dic-2026, A): con el plan lleno, a la API sin esperar; si la rutina falla, también.
     El nivel lo decide UNA función, claudioDonde_ (claudiodonde.js): con el tope de la API lleno, el pedido lo hace completo
     la rutina del plan en vez de quedarse en «No se pudo»; con los dos llenos, queda en espera y Juan lo sabe.
     Una app fuera de CLAUDIO_GH_TOKEN no va en «orquestar»: la ejecución por API no puede escribir en su repo (claudioFueraDelToken_).
     Decisión 129 (docs/decisiones/129-cadena-de-respaldo-de-claudio.md) */
  var original = pedido, nivel0 = nivel, respaldo = function (motivo) {
    var r = claudioRespaldo_(original, nivel0, motivo); if (r && r.ok) return r;
    var d = claudioDonde_(claudioDondeEstado_('pedido', original));   // la rutina dijo 429 y el tope está lleno: es una espera, no gasta intentos
    return d.nivel === 'espera' ? { ok: false, nivel: nivel0, error: 'en espera: ' + d.por } : r;
  };
  /* Un trabajo, un solo cerebro a la vez: si otro lo tiene vivo, este pedido espera (claudiorelevo.js). Decisión 149 (docs/decisiones/149-un-solo-claudio.md) */
  if (claudioRelevoOcupado_(pedido)) return { ok: false, nivel: nivel, error: 'ocupado: Claudio sigue con lo anterior de este mismo trabajo' };
  var pensado = pedido.modo === 'ejecutar';   // su plan ya está en el relevo: con la API libre lo ejecuta ella; sin ella, claudioDonde_ nunca dice «orquestar»
  var donde = claudioDonde_(claudioDondeEstado_(pensado && claudioApiLibre_() ? 'ejecutar' : 'pedido', pedido));
  claudioNivelAvisar_(pedido, donde);
  if (donde.nivel === 'espera') return { ok: false, nivel: nivel, error: 'en espera: ' + donde.por };
  if (donde.nivel === 'api') return donde.cambio ? respaldo(donde.por) : claudioApiDisparar_(pedido, nivel);
  if (donde.forma === 'orquestar') pedido = Object.assign({}, pedido, { modo: 'orquestar' });
  else if (donde.cambio) pedido = Object.assign({}, pedido, { respaldo: donde.por });
  try { claudioApiGuardarPedido_(pedido, nivel); } catch (e) { console.error('claudioApiGuardarPedido_: ' + e); }
  var lz = claudioRutinaLanzar_(pedido, nivel);
  if (!lz.ok) return respaldo(lz.motivo);
  try { claudioRutinaEsperar_(pedido.id, nivel0); } catch (e) { console.error('claudioRutinaEsperar_: ' + e); }
  return { ok: true, url: lz.url, nivel: lz.nivel, nota: lz.nota };
}
/* Lanzar una sesión de la rutina del plan (Claude Code) con un pedido: la ÚNICA llamada a /routines/…/fire del Hub. La usan
   Claudio (paraClaudeDisparar_) y Los 4 (nivel «cuatro»: su rutina propia, sin repositorios ni más red que el Hub; cuatrocerebro.js,
   Decisión 218 (docs/decisiones/218-los-4-con-dos-cerebros.md); su llave nunca cae en la de Claudio).
   nivel «sencillo» usa su rutina si tiene llave; si no, la compleja. Un 429 o «límite» marca el plan lleno (claudioPlanLlenoMarcar_).
   → { ok, url, nivel, nota } · { ok:false, motivo, lleno } */
function claudioRutinaLanzar_(pedido, nivel) {
  var p = PropertiesService.getScriptProperties(), tok = '', rutina = '', nota = '';
  var los4 = nivel === 'cuatro'; if (!los4) nivel = claudeNivel_(nivel);
  if (los4) { tok = p.getProperty('CUATRO_RUTINA_TOKEN'); rutina = p.getProperty('CUATRO_RUTINA_ID'); if (!rutina) tok = ''; }
  if (nivel === 'sencillo') {
    tok = p.getProperty('CLAUDE_RUTINA_TOKEN_SENCILLO'); rutina = p.getProperty('CLAUDE_RUTINA_ID_SENCILLO') || CLAUDE_RUTINA_SENCILLO_DEF_;
    if (!tok) { nivel = 'complejo'; nota = 'Fue con Opus: la tarea sencilla todavía no tiene su llave.'; console.log('claudioRutinaLanzar_: sin llave de la tarea sencilla, va a la compleja'); }
  }
  if (nivel === 'complejo') { tok = p.getProperty('CLAUDE_RUTINA_TOKEN'); rutina = p.getProperty('CLAUDE_RUTINA_ID') || CLAUDE_RUTINA_DEF_; }
  if (!tok) return { ok: false, motivo: 'la rutina del plan no tiene su llave' };
  pedido = Object.assign({}, pedido, { nivel: nivel });
  try {
    var r = uf_('https://api.anthropic.com/v1/claude_code/routines/' + rutina + '/fire', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + tok, 'anthropic-version': '2023-06-01', 'anthropic-beta': 'experimental-cc-routine-2026-04-01' },
      payload: JSON.stringify({ text: JSON.stringify(pedido).slice(0, 65000) }) });
    var c = r.getResponseCode(), j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) {}
    if (c >= 300) {
      console.error('Rutina Claude (' + nivel + ') ' + c + ': ' + r.getContentText().slice(0, 300));
      var lleno = c === 429 || /limit|usage|quota/i.test(String((j.error && j.error.message) || ''));
      if (lleno && !los4) claudioPlanLlenoMarcar_();   // el límite por hora de Los 4 no frena a Claudio
      return { ok: false, motivo: 'la rutina del plan respondió ' + c, lleno: lleno };
    }
    return { ok: true, url: j.claude_code_session_url || '', nivel: nivel, nota: nota };
  } catch (e) { console.error('claudioRutinaLanzar_: ' + e); return { ok: false, motivo: 'la rutina del plan no se pudo lanzar' }; }
}
/* Claude responde (doPost con {mejora:1, action:'respuesta'}). La llave es de un solo uso: se borra al aceptarla. */
function paraClaudeRespuesta_(b) {
  b = b || {};
  var sh = ssAlma_().getSheetByName('ALMA_PARA_CLAUDE'); if (!sh || sh.getLastRow() < 2 || !b.id || !b.llave) return { ok: false, error: 'pedido' };
  sh = paraClaudeHoja_();   // con la columna «chat» (las filas viejas la tienen vacía)
  var soltar = candadoTomar_(20000, { lanzar: true }), avisar = null;
  try {
    var v = sh.getRange(2, 1, sh.getLastRow() - 1, PARA_CLAUDE_CAB_.length).getValues(), i = -1;
    for (var k = 0; k < v.length; k++) if (String(v[k][0]) === String(b.id)) { i = k; break; }
    if (i < 0 || !v[i][12] || String(v[i][12]) !== paraClaudeHuella_(b.llave)) return { ok: false, error: 'llave' };
    var estado = /^(listo|pregunta|fallo)$/.test(String(b.estado)) ? String(b.estado) : 'listo', titulo = String(v[i][6]);
    var voz = String(b.voz || '').replace(/\s+/g, ' ').trim().slice(0, 240);
    var enlaces = (Array.isArray(b.enlaces) ? b.enlaces : []).map(String).filter(function (u) { return /^https:\/\/github\.com\//.test(u); }).slice(0, 6);
    var cuerpoR = (voz ? voz + '\n\n' : '') + String(b.detalle || '').trim().slice(0, 3000);
    /* Claudio pide un skill o documento (biblioteca.js): queda arriba en Ajustes → Biblioteca de Claudio y en su chat. */
    var pide = String(b.pide || '').replace(/\s+/g, ' ').trim().slice(0, 300);
    if (pide && v[i][15]) { try { if (biblioPedir_(String(v[i][15]), String(v[i][6]), pide)) cuerpoR += '\n\nClaudio necesita: ' + pide + '. Compártelo en Ajustes › Biblioteca de Claudio y le llega solo.'; } catch (e) { console.error('biblioPedir_: ' + e); } }
    /* Su microproyecto (#374): la respuesta entra al historial y cambia el estado (pregunta, listo para unir…). */
    /* Lo que Juan tiene que hacer él (claudioacciones.js): tarjetas con botón en el hilo de Claudio y en su panel. */
    var accs = null;
    if (Array.isArray(b.acciones) && b.acciones.length) {
      try { var dAcc = (v[i][14] && adminPorEmail_(String(v[i][14]))) || chatPrincipal_(); if (dAcc) accs = claudioAccCrear_(dAcc, b.acciones, { micro: String(v[i][15] || ''), origen: 'claude' }); } catch (e) { console.error('claudioAccCrear_: ' + e); }
      if (accs && accs.ok && accs.creadas.length) cuerpoR += '\n\nTe dejé ' + accs.creadas.length + (accs.creadas.length === 1 ? ' acción' : ' acciones') + ' en el hilo de Claudio: hub.spacioam.com/alma/claudio.html';
    }
    var m = null; if (v[i][15]) { try { m = microRespuesta_(String(v[i][15]), { estado: estado, voz: voz, detalle: b.detalle, enlaces: enlaces, rama: b.rama, guion: b.guion }, cuerpoR); } catch (e) { console.error('microRespuesta_: ' + e); } }
    if (v[i][15]) { try { claudioRelevoResponder_(String(v[i][15]), String(b.id), estado); } catch (e) { console.error('claudioRelevoResponder_: ' + e); } }   // suelta el trabajo
    if (m) titulo = m.nombre;
    var texto = (estado === 'pregunta' ? 'Pregunta · ' : estado === 'fallo' ? 'No se pudo · ' : 'Listo · ') + titulo + '\n\n' +
      cuerpoR + (enlaces.length ? '\n\n' + enlaces.join('\n') : '');
    var conPr = enlaces.some(function (u) { return /\/pull\/\d+/.test(u); }) || !!(m && m.estado === MICRO_ESTADOS_.listo);
    /* Pedido que Alma escaló porque no podía (escalar.js): si trae PR, Alma lo une sola con las revisiones en verde y
       entrega el resultado (Juan, 12-nov-2026); entonces ni «Unir el PR» ni «para que lo unas». */
    var esc = ''; try { esc = escalarAlResponder_(String(v[i][15] || ''), estado, enlaces, cuerpoR); } catch (e) { console.error('escalarAlResponder_: ' + e); }
    /* Sin «Unir el PR» en Acciones: Claudio une y publica solo (Juan, 17-nov-2026, pc1794936657400). */
    sh.getRange(i + 2, 9).setValue(celdaSegura_(estado === 'listo' ? (conPr ? 'PR listo' : 'respondido') : estado));
    sh.getRange(i + 2, 12, 1, 2).setValues(celdaSegura_([[texto.slice(0, 45000), '']]));   // la llave ya no sirve
    /* Pendientes y Notificaciones lo ven en su próxima consulta, con su PR nuevo (pendcache.js; la lista de PR se vuelve a pedir). */
    try { pcSucio_(true); } catch (e) {} if (enlaces.some(function (u) { return /\/pull\/\d+/.test(u); })) { try { CacheService.getScriptCache().remove('prs_abiertos'); } catch (e) {} }
    if (v[i][17]) sh.getRange(i + 2, 18).setValue('');                         // ni el lector de la biblioteca
    /* En el chat con Alma de quien lo pidió (o del principal, para los pedidos viejos); cada mensaje empieza con la fecha. */
    var dest = (v[i][14] && adminPorEmail_(String(v[i][14]))) || chatPrincipal_() || DESARROLLO_;
    /* El resumen de pasos de ese pedido va con el mensaje, con su «Seguir» (pasosresumen.js, Decisión 147). */
    var pasosC = []; try { if (typeof pasosDeClaudio_ === 'function') pasosC = pasosDeClaudio_(dest, String(v[i][15] || ''), estado); } catch (e) { console.error('pasosDeClaudio_: ' + e); }
    /* La pregunta llega al chat y a la isla con sus opciones; si Claudio no las trajo, se arman una vez (decisionpieza.js), ya
       sin el candado: es una llamada a la IA. Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md) */
    avisar = function () {
      var ctx = null, faltaban = !!m && (m.opciones || []).length < 2;
      if (m && typeof decisionMicroArmar_ === 'function') { try { ctx = decisionMicroArmar_(m); } catch (e) { console.error('decisionMicroArmar_: ' + e); } }
      var es = ctx ? 'pregunta' : estado;
      if (m && m.ya_no_pide && estado === 'pregunta') return;   // Juan ya contestó mientras se armaban las opciones: no se le pregunta otra vez
      opGuardar_(dest, 'alma', 'claude', paraClaudeFecha_() + ' · ' + texto + (ctx && faltaban ? '\n\n' + ctx.necesito + '\n[[opciones]]\n' + ctx.opciones.join('\n') + '\n[[/opciones]]' : ''), pasosC, CHAT_DESARROLLO_);
      if (esc !== 'unir') paraClaudeAvisar_(titulo, voz || cuerpoR, es === 'listo' && !conPr ? 'consulta' : es, String(v[i][15] || ''), ctx);
    };
    return { ok: true };
  } finally { soltar(); if (avisar) { try { avisar(); } catch (e) { console.error('paraClaudeRespuesta_ avisar: ' + e); } } eqDesarrolloSuave_(); }   // el estado de Desarrollo, al día (equipos.js)
}
/* Fecha legible en hora de Guatemala, ej. «28 Oct 2026». */
function paraClaudeFecha_() {
  var d = new Date(), m = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  var dia = Utilities.formatDate(d, 'America/Guatemala', 'd'), mes = Number(Utilities.formatDate(d, 'America/Guatemala', 'M')) - 1;
  return dia + ' ' + m[mes] + ' ' + Utilities.formatDate(d, 'America/Guatemala', 'yyyy');
}
/* Avisos de Claude (decisión de Juan, #374): solo lo que sirve, nunca un acuse («se lo mandé», «lo recibió»). Los textos,
   humanos y con sus datos debajo, están en avisotexto.js (#509 T2):
     pregunta → nivel 2 «Revisé lo que me pediste de «X» y tengo una duda antes de seguir…» (las opciones, en Pendientes)
     listo    → nivel 3 «Ya quedó el cambio para «X»; se publica solo…» (hay un PR: Claudio lo une, Juan no hace nada;
                17-nov-2026, pc1794936657400)
     fallo    → nivel 2 «Intenté «X», pero no se pudo terminar; necesito que lo revises…»
   Sin «Claudio» en lo que se dice: el resultado, ya hecho (Juan, 3-nov-2026).
     consulta → nivel 3 «Ya tengo la respuesta a lo que preguntaste de «X»» (respondió sin PR: solo para leer)
     unido    → nivel 3 «Ya quedó unido el cambio de «X»…» (microUnido_)
   Lo de nivel 2 también queda como tema por retomar. Además, novedad para su próxima llamada con Alma. */
/* Notificaciones humanas (#509 T2, avisotexto.js): la entrada como Alma lo diría y los datos debajo. */
function paraClaudeAvisoTipo_(estado) { return { pregunta: 'claude_pregunta', fallo: 'claude_fallo', unido: 'claude_unido', consulta: 'claude_consulta' }[estado] || 'claude_listo'; }
/* En una sola línea (la ficha de la llamada, el tema por retomar y el WhatsApp): la entrada y el detalle. */
function paraClaudeAvisarTexto_(titulo, voz, estado) {
  var a = avisoTexto_(paraClaudeAvisoTipo_(estado), { titulo: titulo, detalle: voz });
  var mas = a.datos.filter(function (d) { return !/^(Pedido|Dónde|Estado):/.test(d); });
  return a.texto + (mas.length ? ' ' + mas.join('. ') + '.' : '');
}
/* micro: su microproyecto, el pedido de la fila del que esto es resultado (Alma abre, almaabre.js). */
function paraClaudeAvisar_(titulo, voz, estado, micro, ctx) {
  var p = PropertiesService.getScriptProperties(), nov = [], texto = paraClaudeAvisarTexto_(titulo, voz, estado), nivel = estado === 'pregunta' ? 2 : 3;   // un fallo técnico no le pide nada a Juan (Decisión 166)
  try { nov = JSON.parse(p.getProperty('DESARROLLO_NOVEDADES') || '[]'); } catch (e) {}
  nov.push({ ts: new Date().toISOString(), titulo: titulo, voz: texto, estado: estado });
  p.setProperty('DESARROLLO_NOVEDADES', JSON.stringify(nov.slice(-5)));
  try {
    var jefe = adminsOp_().find(function (a) { return a.principal; });
    /* tema por retomar (solo lo que pide algo de Juan) y notificación en la app de iPhone */
    try { var it = nivel === 2 ? retPoner_(jefe, { texto: texto, importancia: 2, origen: 'claude', ref: micro ? String(micro) : '' }) : null; avisoPoner_(jefe, paraClaudeAvisoTipo_(estado), { titulo: titulo, detalle: voz, opciones: !!ctx }, it && it.id, Object.assign({ nivel: nivel, pedidos: micro ? [String(micro)] : [] }, ctx ? { contexto: ctx } : {})); } catch (e) {}
    /* lo de Claude ya aparece en Pendientes (Propósito · Desarrollo): al principal no se le manda por WhatsApp */
    if (jefe && jefe.tels.length && !esAdminPrincipal_(jefe) && nivel === 2) waEnviar_(jefe.wa || jefe.tels[0], texto + '\n\nEl detalle está en tu chat con Alma (Propósito · Desarrollo).');
  } catch (e) { console.error('paraClaudeAvisar_: ' + e); }
}
/* Para la ficha de la llamada del principal: lo que Claude respondió desde la última llamada (y lo marca como contado). */
function paraClaudeNovedades_(adm) {
  if (!adm || !adm.principal) return '';
  var p = PropertiesService.getScriptProperties(), nov = [];
  try { nov = JSON.parse(p.getProperty('DESARROLLO_NOVEDADES') || '[]'); } catch (e) {}
  if (!nov.length) return '';
  p.deleteProperty('DESARROLLO_NOVEDADES');
  return '\nNOVEDADES DEL SISTEMA (lo que terminó Claude, el desarrollador; nómbralo «Claudio» solo si Juan pregunta por él): cuéntaselas SOLO si pregunta qué hay nuevo o por desarrollo (#607: plática directa), en una frase cada una, sin leer detalles:\n' +
    nov.map(function (n) { return '· ' + n.voz; }).join('\n');
}
/* Robot: los pedidos (por defecto los pendientes) y marcar uno como hecho. */
function paraClaudeLista_(todos) {
  var sh = ssAlma_().getSheetByName('ALMA_PARA_CLAUDE'); if (!sh || sh.getLastRow() < 2) return { ok: true, pedidos: [] };
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, PARA_CLAUDE_CAB_.length).getValues();
  return { ok: true, pedidos: v.map(function (r) { var o = {}; PARA_CLAUDE_CAB_.forEach(function (k, i) { if (k !== 'llave') o[k] = String(r[i]); }); return o; }).filter(function (o) { return todos || o.estado === 'pendiente'; }) };
}
function paraClaudeMarcar_(id, estado, nota) {
  var sh = ssAlma_().getSheetByName('ALMA_PARA_CLAUDE'); if (!sh || sh.getLastRow() < 2) return { ok: false, error: 'sin hoja' };
  var ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(function (r) { return String(r[0]); }), i = ids.indexOf(String(id));
  if (i < 0) return { ok: false, error: 'no existe' };
  sh.getRange(i + 2, 9).setValue(celdaSegura_(String(estado || 'hecho') + (nota ? ' · ' + String(nota).slice(0, 300) : '')));
  try { pcSucio_(true); } catch (e) {}
  return { ok: true };
}

/* ═══ ACCIONES PENDIENTES DEL USUARIO ═══════════════════════════════════════════════════════════════════════════
   Cuando Claude deja algo que Juan debe hacer a mano (unir un PR, aprobar, abrir un enlace), queda aquí como una
   acción con título, instrucción y enlace. El Hub muestra un botón «Acciones pendientes (N)» solo si hay alguna.
   Si el enlace es un PR de GitHub, el Hub la da por hecha sola cuando el PR ya se unió o se cerró. */
var ACCIONES_CAB_ = ['id', 'fecha', 'titulo', 'instruccion', 'enlace', 'estado', 'origen'];
function accionesHoja_() {
  var sh = hojaCrear_('ALMA_ACCIONES', ACCIONES_CAB_);
  if (sh.getLastColumn() < ACCIONES_CAB_.length) sh.getRange(1, 1, 1, ACCIONES_CAB_.length).setValues([ACCIONES_CAB_]);
  return sh;
}
/* Crea una acción pendiente. Solo enlaces https. Si ya hay una pendiente con el mismo enlace, no la repite. */
function accionCrear_(titulo, instruccion, enlace, origen) {
  titulo = String(titulo || '').trim().slice(0, 120); if (!titulo) return { ok: false, error: 'titulo' };
  enlace = /^https:\/\//.test(String(enlace || '')) ? String(enlace).slice(0, 500) : '';
  var sh = accionesHoja_(), soltar = candadoTomar_(20000, { lanzar: true });
  try {
    if (enlace && sh.getLastRow() > 1) {
      var v = sh.getRange(2, 1, sh.getLastRow() - 1, ACCIONES_CAB_.length).getValues();
      for (var k = 0; k < v.length; k++) if (String(v[k][4]) === enlace && String(v[k][5]) === 'pendiente') return { ok: true, id: String(v[k][0]), repetida: true };
    }
    var id = 'ac' + Date.now();
    sh.appendRow(celdaSegura_([id, Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HH:mm'), titulo, String(instruccion || '').trim().slice(0, 2000), enlace, 'pendiente', String(origen || '').slice(0, 60)]));
    return { ok: true, id: id };
  } finally { soltar(); }
}
/* ¿El PR de GitHub ya se unió o se cerró? true/false, o null si no se pudo saber. Repos públicos o con GITHUB_TOKEN. */
function accionPrCerrado_(enlace) {
  var m = /^https:\/\/github\.com\/(jforce15-coder\/[\w.-]+)\/pull\/(\d+)/i.exec(String(enlace)); if (!m) return null;
  try {
    var tok = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN'), h = { Accept: 'application/vnd.github+json' };
    if (tok) h.Authorization = 'Bearer ' + tok;
    var r = uf_('https://api.github.com/repos/' + m[1] + '/pulls/' + m[2], { headers: h, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return null;
    var pr = JSON.parse(r.getContentText()); return pr.state === 'closed' || !!pr.merged;
  } catch (e) { return null; }
}
/* Lista las pendientes; antes revisa las de PR (como mucho una vez por minuto) y marca como hechas las ya unidas. */
function accionesLista_() {
  var sh = accionesHoja_(); if (sh.getLastRow() < 2) return { ok: true, acciones: [] };
  var cache = CacheService.getScriptCache(), v = sh.getRange(2, 1, sh.getLastRow() - 1, ACCIONES_CAB_.length).getValues(), lista = [];
  v.forEach(function (r, i) {
    if (String(r[5]) !== 'pendiente') return;
    var ck = 'acc_' + r[0];
    if (/\/pull\/\d+/.test(String(r[4])) && !cache.get(ck)) {
      cache.put(ck, '1', 60);
      if (accionPrCerrado_(r[4]) === true) { sh.getRange(i + 2, 6).setValue('completada'); return; }
    }
    lista.push({ id: String(r[0]), fecha: String(r[1]), titulo: String(r[2]), instruccion: String(r[3]), enlace: String(r[4]) });
  });
  return { ok: true, acciones: lista };
}
function accionMarcar_(id) {
  var sh = accionesHoja_(); if (sh.getLastRow() < 2) return { ok: false, error: 'no existe' };
  var ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(function (r) { return String(r[0]); }), i = ids.indexOf(String(id));
  if (i < 0) return { ok: false, error: 'no existe' };
  sh.getRange(i + 2, 6).setValue('completada'); return { ok: true };
}

/* ═══ PENDIENTES DE CLAUDE (app de Alma) ═══════════════════════════════════════════════════════════════════
   El botón «Pendientes» del inicio de la app de Alma: lo que Claude está haciendo o dejó listo para Juan, con sus
   instrucciones y el cambio para unir. Cada uno desaparece solo cuando su PR se une (con GITHUB_PRS o GITHUB_TOKEN:
   un token de GitHub de solo lectura de pull requests) o cuando Juan lo marca como hecho. */
var PEND_ABIERTOS_ = /^(con Claude|PR listo|pregunta|fallo|pendiente|publicado)/;
function paraClaudePrincipalSes_(ses) {
  var adm = ses && ses.email && hubEsAdmin_(ses) ? hubAdmSes_(ses) : null;
  if (adm && !adm.principal) { try { adm = vozWebAdmin_(ses) || adm; } catch (e) {} }
  return adm && esAdminPrincipal_(adm) ? adm : null;
}
/* El estado de un PR en GitHub: abierto, unido o cerrado; si se unió, su commit (para seguir sus revisiones). */
function paraClaudeGh_(ruta) {
  var p = PropertiesService.getScriptProperties(), tok = p.getProperty('GITHUB_PRS') || p.getProperty('GITHUB_TOKEN'); if (!tok) return null;
  try {
    var r = uf_('https://api.github.com' + ruta, { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } });
    return r.getResponseCode() === 200 ? JSON.parse(r.getContentText()) : null;
  } catch (e) { return null; }
}
function paraClaudePrInfo_(url) {
  var m = /github\.com\/([^\/]+)\/([^\/]+)\/pull\/(\d+)/.exec(String(url || '')); if (!m) return null;
  var c = CacheService.getScriptCache(), k = 'prinf_' + m[1] + '_' + m[2] + '_' + m[3], h = c.get(k); if (h) return JSON.parse(h);
  var j = paraClaudeGh_('/repos/' + m[1] + '/' + m[2] + '/pulls/' + m[3]); if (!j) return null;
  var o = { url: url, repo: m[1] + '/' + m[2], estado: j.merged_at ? 'unido' : j.state === 'closed' ? 'cerrado' : 'abierto', unido: j.merged_at || '', sha: j.merge_commit_sha || '' };
  c.put(k, JSON.stringify(o), o.estado === 'abierto' ? prsCacheSeg_() : 3600); return o;   // abierto: lo mismo que la lista de cambios (unir.js), antes 45 s
}
/* Las revisiones de GitHub sobre el commit del Merge (Actions, Pages, TestFlight…): cuántas van y si alguna falló. */
function paraClaudeChecks_(repo, sha) {
  var c = CacheService.getScriptCache(), k = 'prck_' + repo + '_' + sha, h = c.get(k); if (h) return JSON.parse(h);
  var cr = paraClaudeGh_('/repos/' + repo + '/commits/' + sha + '/check-runs?per_page=100'), st = paraClaudeGh_('/repos/' + repo + '/commits/' + sha + '/status');
  if (!cr && !st) return null;
  var o = { total: 0, ok: 0, corriendo: 0, fallas: 0 };
  ((cr && cr.check_runs) || []).forEach(function (x) {
    o.total++;
    if (x.status !== 'completed') o.corriendo++;
    else if (/^(success|skipped|neutral)$/.test(x.conclusion)) o.ok++;
    else if (x.conclusion === 'action_required') o.corriendo++;
    else o.fallas++;
  });
  ((st && st.statuses) || []).forEach(function (x) { o.total++; if (x.state === 'pending') o.corriendo++; else if (x.state === 'success') o.ok++; else o.fallas++; });
  /* En verde no cambia (un commit nuevo es otra clave): 3 h. Con fallas, 10 min (alguien puede volver a correrlas). */
  c.put(k, JSON.stringify(o), o.corriendo ? 15 : o.fallas ? 600 : 10800); return o;
}
/* Alma traduce a Claude: de lo técnico a lo simple, como para un niño. Se guarda en la columna «simple» (una vez por respuesta). */
function paraClaudeSimple_(titulo, estado, resp) {
  var sys = almaIdentidad_() + ' Claude (el programador; a Juan dile siempre «Claudio») le dejó un pendiente. Tradúcelo para Juan como si se lo explicaras a un niño de 10 años: palabras de todos los días, cero términos técnicos (nada de PR, Apps Script, commit, branch, código, archivo, merge: di «unir el cambio»). ' +
    'Responde SOLO un JSON: {"titulo":"máx. 6 palabras, claro","que_es":"1 frase corta: qué cambia para él o qué está pasando","pasos":["1 a 3 pasos cortísimos que Juan debe hacer, ej. «Toca Ver cambio y luego el botón verde Merge»; vacío si no tiene que hacer nada"],"pregunta":"si Claude le pregunta algo, la pregunta en simple; si no, vacío"}';
  var txt = 'Título del pedido: ' + titulo + '\nEstado: ' + estado + '\nLo que respondió Claude:\n' + String(resp || '(todavía no responde: está trabajando)').slice(0, 4000);
  try {
    var t = String(claude_(CFG.MODELO_REDACTOR, 400, sys, txt, 0.2) || ''), m = /\{[\s\S]*\}/.exec(t), j = m ? JSON.parse(m[0]) : null;
    if (j && j.titulo) return { titulo: String(j.titulo).slice(0, 60), que_es: String(j.que_es || '').slice(0, 240), pasos: (j.pasos || []).map(String).slice(0, 3), pregunta: String(j.pregunta || '').slice(0, 240) };
  } catch (e) { console.error('paraClaudeSimple_: ' + e); }
  return null;
}
function paraClaudePendientes_(ses) {
  if (!paraClaudePrincipalSes_(ses)) return { ok: false, error: 'Solo el administrador principal.' };
  /* Microproyectos (#374): una tarjeta por microproyecto, no una por pedido o respuesta. */
  var micros = []; try { micros = microTarjetas_(paraClaudePrincipalSes_(ses)); } catch (e) { console.error('microTarjetas_: ' + e); }
  var sh = ssAlma_().getSheetByName('ALMA_PARA_CLAUDE'); if (!sh || sh.getLastRow() < 2) return { ok: true, lista: pendientesPrs_(micros) };
  var n = Math.min(60, sh.getLastRow() - 1), ini = sh.getLastRow() - n + 1;
  if (sh.getLastColumn() < PARA_CLAUDE_CAB_.length) sh.getRange(1, 1, 1, PARA_CLAUDE_CAB_.length).setValues([PARA_CLAUDE_CAB_]);
  var v = sh.getRange(ini, 1, n, PARA_CLAUDE_CAB_.length).getValues(), lista = [], corte = Date.now() - 21 * 86400000, traducidos = 0;
  v.forEach(function (r, i) {
    var estado = String(r[8] || ''); if (!PEND_ABIERTOS_.test(estado) || String(r[15] || '')) return;   // lo de un microproyecto va en su tarjeta
    var f = r[1] instanceof Date ? r[1].getTime() : new Date(String(r[1]).replace(' ', 'T') + ':00-06:00').getTime(); if (f && f < corte) return;
    var resp = String(r[11] || ''), enlaces = resp.match(/https:\/\/github\.com\/[^\s)]+\/pull\/\d+/g) || [];
    /* «PR listo» sin ningún PR: era una consulta que Claudio ya contestó (la respuesta llegó al chat y al aviso).
       No hay nada que unir: se cierra sola en vez de quedarse como «Unir» para siempre. */
    if (/^PR listo/.test(estado) && !enlaces.length) { try { sh.getRange(ini + i, 9).setValue('hecho · consulta respondida'); } catch (e) {} return; }
    var prs = enlaces.map(function (u) { return paraClaudePrInfo_(u) || { url: u, estado: null }; });
    /* Después del Merge: la lista sigue la publicación (las revisiones de GitHub) hasta que queda en verde. */
    var pub = null;
    if (prs.length && prs.every(function (x) { return x.estado === 'unido' || x.estado === 'cerrado'; })) {
      var unidos = prs.filter(function (x) { return x.estado === 'unido'; });
      if (!unidos.length) { try { sh.getRange(ini + i, 9).setValue('cerrado'); } catch (e) {} return; }
      var listoDesde = /^publicado · (\S+)/.exec(estado);
      if (listoDesde) { if (Date.now() - new Date(listoDesde[1]).getTime() > 20 * 60000) return; pub = { est: 'publicado' }; }
      else {
        var ultimo = Math.max.apply(null, unidos.map(function (x) { return new Date(x.unido).getTime() || 0; }));
        if (Date.now() - ultimo > 3 * 3600000) { try { sh.getRange(ini + i, 9).setValue('unido'); } catch (e) {} return; }   // unido hace mucho: ya no se sigue
        var t = { total: 0, ok: 0, corriendo: 0, fallas: 0 };
        unidos.forEach(function (x) { var ck = x.sha && paraClaudeChecks_(x.repo, x.sha); if (ck) { t.total += ck.total; t.ok += ck.ok; t.corriendo += ck.corriendo; t.fallas += ck.fallas; } else t.corriendo++; });
        if (t.fallas) pub = { est: 'fallo_pub', t: t };
        else if (t.corriendo || (!t.total && Date.now() - ultimo < 180000)) pub = { est: 'publicando', t: t };
        else { pub = { est: 'publicado' }; try { sh.getRange(ini + i, 9).setValue('publicado · ' + new Date().toISOString()); } catch (e) {} }
      }
      pub.app = unidos.some(function (x) { return /alma-app/i.test(x.repo); });
    }
    var cuerpo = resp.split(/\n\n/).slice(1).join('\n\n').replace(/https:\/\/github\.com\/\S+/g, '').trim();   // sin el encabezado «Claude terminó · …»
    var est = /^PR listo/.test(estado) ? 'listo' : /^pregunta/.test(estado) ? 'pregunta' : /^fallo/.test(estado) ? 'fallo' : 'trabajando';
    /* la traducción simple: se guarda con la huella de la respuesta (si Claude responde de nuevo, se vuelve a traducir) */
    var simple = null, huella = String(resp.length) + ':' + est; try { var sv = JSON.parse(String(r[13] || '{}')); if (sv.h === huella) simple = sv; } catch (e) {}
    if (!simple && traducidos < 4) { traducidos++; simple = paraClaudeSimple_(String(r[6] || ''), est, resp); if (simple) { simple.h = huella; try { sh.getRange(ini + i, 14).setValue(JSON.stringify(simple)); } catch (e) {} } }
    simple = simple || { titulo: String(r[6] || ''), que_es: est === 'trabajando' ? 'Claudio está trabajando en esto.' : (cuerpo.split(/\n\n/)[0] || ''), pasos: [], pregunta: '' };
    if (pub) {   // estados de la publicación: textos fijos y simples
      var tt = pub.t || {}, de = tt.total ? ' (' + tt.ok + ' de ' + tt.total + ' listos)' : '';
      var tx = { publicando: ['Ya se unió. GitHub lo está revisando y publicando' + de + '.', []],
        publicado: [pub.app ? '¡Listo! Ya está publicado. La versión nueva llega a TestFlight en unos minutos.' : '¡Listo! Ya está publicado.', [pub.app ? 'Actualiza Alma en TestFlight y pruébalo.' : 'Pruébalo.']],
        fallo_pub: ['Se unió, pero algo falló al publicarlo.', ['Escríbele a Alma en tu chat: «falló la publicación de ' + simple.titulo + '».']] }[pub.est];
      lista.push({ id: String(r[0]), titulo: simple.titulo, fecha: '', estado: pub.est, resumen: tx[0], pasos: tx[1], pregunta: '', original: cuerpo, instrucciones: '',
        progreso: tt.total ? tt.ok / tt.total : 0, enlaces: pub.est === 'fallo_pub' ? prs.map(function (x) { return x.url; }) : [] });
      return;
    }
    lista.push({ id: String(r[0]), titulo: simple.titulo, fecha: String(r[1] instanceof Date ? Utilities.formatDate(r[1], CFG.TZ, 'd MMM') : String(r[1]).slice(0, 10)),
      estado: est, resumen: simple.que_es, pasos: simple.pasos || [], pregunta: simple.pregunta || '', original: cuerpo, instrucciones: '',
      enlaces: prs.filter(function (x) { return x.estado !== 'unido' && x.estado !== 'cerrado'; }).map(function (x) { return x.url; }) });
  });
  return { ok: true, lista: pendientesPrs_(micros.concat(lista.reverse())) };
}
/* Todos los cambios abiertos de GitHub (también los que Claude abrió fuera del Hub) entran a la lista; los que ya
   están en un pendiente de Claude no se repiten: ese pendiente recibe su botón «Unir» (unir.js). */
function pendientesPrs_(lista) {
  var prs = null; try { prs = prsAbiertos_(false); } catch (e) { console.error('pendientesPrs_: ' + e); }
  if (!prs) return lista;
  var porUrl = {}; prs.forEach(function (x) { porUrl[x.url] = x; });
  var vistos = {};
  lista.forEach(function (p) {
    (p.enlaces || []).forEach(function (u) { vistos[u] = 1; });
    p.unir = (p.enlaces || []).filter(function (u) { return porUrl[u] && porUrl[u].estado === 'listo'; });
  });
  var TX = { listo: 'Pasó sus revisiones; se une y se publica solo.', revisando: 'GitHub lo está revisando; en un momento queda listo.',
    fallo: 'Algo falló en sus revisiones; lo arregla Claudio.', choque: 'Choca con lo último que se unió; lo pone al día Claudio.', borrador: 'Todavía es un borrador.' };
  var EST = { listo: 'listo', revisando: 'revisando', fallo: 'fallo', choque: 'fallo', borrador: 'trabajando' };
  var nuevos = prs.filter(function (x) { return !vistos[x.url]; }).map(function (x) {
    return { id: 'pr:' + x.repo + '#' + x.numero, pr: true, titulo: x.titulo, fecha: x.app + ' #' + x.numero, estado: EST[x.estado] || 'listo', resumen: TX[x.estado] || '',
      pasos: [], pregunta: '', original: '', instrucciones: '',
      enlaces: [x.url], unir: x.estado === 'listo' ? [x.url] : [] };
  });
  return nuevos.concat(lista);
}
function paraClaudeHecho_(ses, id) {
  if (!paraClaudePrincipalSes_(ses)) return { ok: false, error: 'Solo el administrador principal.' };
  if (/^mp:/.test(String(id))) return microCerrar_(String(id).slice(3));   // «Ya lo hice» en la tarjeta de un microproyecto
  return paraClaudeMarcar_(id, 'hecho', 'lo marcó Juan en la app');
}

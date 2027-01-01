/* ═══ MICROPROYECTOS (issue #374): cada pedido para Claude agrupa sus ajustes ═════════════════════════════════════
   Antes, cada cosa que Juan le decía a Alma para Claude salía como un pedido nuevo: otro issue y otra sesión de Claude,
   sin contexto («Si» llegó solo como #367). Ahora cada pedido nuevo abre un MICROPROYECTO con un nombre corto
   («Uber con Alma») y lo que sigue se suma a ese mismo microproyecto:
     · mismo issue de GitHub (como comentario, no otro issue);
     · misma rama y mismo PR mientras sigan abiertos; si el PR ya se unió, «segunda parte» (PR nuevo, mismo historial);
     · cada disparo de la rutina de Claude lleva el historial completo (pedido, ajustes y respuestas de Claude).
   A qué microproyecto va cada pedido lo decide Alma en el MISMO turno, sin otra llamada a la IA: el prompt de la
   secretaria lleva la lista de los abiertos y ella termina su respuesta con [[micro: …]] (microBloque_). Sin etiqueta
   (llamada, segundo plano, voz), una comparación de palabras barata (microElegir_). Si tiene duda, pregunta con botones
   «A <nombre>» · «Es nuevo» (chat.js, borrador para Claude).
   Estados: en trabajo → Claude pregunta → listo para unir → unido (o cerrado). Los cambian las respuestas de Claude
   (paraClaudeRespuesta_), el «Unir» (unir.js) y una revisión de fondo cada 10 min (microRevisar_, respeta el cupo).
   El borrador (antes del «mándalo») vive en el borrador para Claude (chat.js), no en esta hoja.
   Pendientes muestra una tarjeta por microproyecto (microTarjetas_), con sus ajustes y, si Claude pregunta, botones.
   Nivel (sencillo · complejo, paraclaude.js): la columna «nivel» guarda con qué tarea corrió lo último (Sonnet u Opus);
   los ajustes lo heredan salvo que Juan o Alma digan otro, y la tarjeta lo muestra como chip. Filas viejas: complejo.
   «Súbelo» (microSubir_) vuelve a mandar el más reciente como complejo, con su historial, como ajuste del mismo. */

var MICRO_CAB_ = ['id', 'nombre', 'estado', 'creado', 'actualizado', 'quien', 'issue', 'pr', 'rama', 'sesion', 'ajustes', 'ultima_pregunta', 'opciones', 'parte', 'unido', 'nivel', 'tema_id', 'esfera', 'area', 'origen', 'que_falta', 'quien_espera', 'donde', 'guion', 'prueba', 'accion', 'relevo'];   // relevo: por dónde va Claudio y qué cerebro lo tiene (claudiorelevo.js) · accion: lo que se le pide a Juan en una tarjeta inteligente (pregunta con opciones, pasos o qué revisar; registro.js, 15-dic-2026); tema_id: temas.js (#526); esfera…donde: Registro de proyectos (registro.js; Juan, 24-nov-2026); guion y prueba: Pruebas guiadas (pruebaguiada.js, #1063)
var MICRO_ABIERTO_DIAS_ = 7;   // un microproyecto unido o cerrado sigue «abierto» para ajustes 7 días
var MICRO_ESTADOS_ = { trabajo: 'en trabajo', pregunta: 'Claude pregunta', listo: 'listo para unir', unido: 'unido', cerrado: 'cerrado' };
var MICRO_VACIAS_ = ('para como esta este esto estos estas tambien ademas cuando donde porque quiero quieres puedes puede ' +
  'deberia debe tiene tienen hacer haga hagas algo cosa cosas favor gracias claude claudio alma agregale agrega anade anadele ' +
  'sumale pedido borrador cambio cambia cambiale ponle quita quitale mejor mismo misma ahora luego despues siempre nunca solo ' +
  'sobre entre desde hasta pero todo toda todos todas cada otro otra otros unas unos sean sera seria esos esas ellos ella ' +
  'mandalo mandale dile digale hola bien bueno buena listo').split(' ');

/* microHoja_ es para escribir: deja vieja la lectura de esta ejecución (MICRO_LEIDAS_). Para leer, microFilas_. */
function microHoja_() { MICRO_LEIDAS_ = null; return microHojaAbrir_(); }
function microHojaAbrir_() {
  var sh = hojaCrear_('ALMA_MICROPROYECTOS', MICRO_CAB_);
  if (sh.getLastColumn() < MICRO_CAB_.length) sh.getRange(1, 1, 1, MICRO_CAB_.length).setValues([MICRO_CAB_]);
  return sh;
}
function microDe_(r, fila) {
  var o = { fila: fila }; MICRO_CAB_.forEach(function (k, j) { o[k] = r[j]; });
  ['id', 'nombre', 'estado', 'quien', 'issue', 'pr', 'rama', 'sesion', 'ultima_pregunta', 'unido', 'tema_id', 'esfera', 'area', 'origen', 'que_falta', 'quien_espera', 'donde'].forEach(function (k) { o[k] = String(o[k] == null ? '' : o[k]); });
  try { o.ajustes = JSON.parse(String(o.ajustes || '[]')) || []; } catch (e) { o.ajustes = []; }
  try { o.opciones = JSON.parse(String(o.opciones || '[]')) || []; } catch (e) { o.opciones = []; }
  try { o.guion = o.guion ? JSON.parse(String(o.guion)) : null; } catch (e) { o.guion = null; }   // la prueba: { pasos, necesita, minutos, build } (pruebaguiada.js)
  try { o.prueba = o.prueba ? JSON.parse(String(o.prueba)) : null; } catch (e) { o.prueba = null; }   // cómo le fue: { estado, id, paso, fallidos, micro, … }
  try { o.accion = o.accion ? JSON.parse(String(o.accion)) : null; } catch (e) { o.accion = null; }   // tarjeta inteligente: { preguntas, pasos, url, revisar, pasa, si_no } (registro.js · regAccion_)
  try { o.relevo = o.relevo ? JSON.parse(String(o.relevo)) : null; } catch (e) { o.relevo = null; }
  o.parte = Number(o.parte) || 1;
  o.nivel = claudeNivel_(o.nivel);   // filas viejas (sin nivel): complejo
  o.creado = Number(o.creado) || 0; o.actualizado = Number(o.actualizado) || o.creado;
  return o;
}
/* La hoja guarda los microproyectos de Claudio de la app y los proyectos que anota una sesión de Claude Code (origen
   «sesion_claude_code», registro.js). Lo de Claudio (unir, temas, Pendientes, el panel) usa microFilas_(), que deja
   fuera lo de las sesiones: esas filas no son pedidos para Claudio y nunca reciben ajustes de la app. Todas: (true). */
/* Una lectura por ejecución (Pendientes arma el registro y las pruebas con la misma hoja): microGuardar_ la invalida. */
var MICRO_LEIDAS_ = null;
/* Deja vieja la lectura de esta ejecución sin abrir la hoja. Para quien vive en otro proyecto (Pruebas: no puede cambiar un valor de este). */
function microOlvidar_() { MICRO_LEIDAS_ = null; }
function microFilas_(todas) {
  if (!MICRO_LEIDAS_) {
    var sh = microHojaAbrir_(), n = sh.getLastRow(); if (n < 2) return [];
    var ini = Math.max(2, n - 299);   // los últimos 300 bastan: lo viejo ya se cerró
    MICRO_LEIDAS_ = sh.getRange(ini, 1, n - ini + 1, MICRO_CAB_.length).getValues();
    MICRO_LEIDAS_.ini = ini;
  }
  var base = MICRO_LEIDAS_.ini, l = MICRO_LEIDAS_.map(function (r, i) { return microDe_(r, base + i); });   // copias nuevas: quien las cambia no toca la lectura
  return todas === true ? l : l.filter(function (m) { return m.origen !== 'sesion_claude_code'; });
}
function microFilasTodas_() { return microFilas_(true); }
function microLeer_(id) { id = String(id || ''); if (!id) return null; return microFilas_().filter(function (m) { return m.id === id; })[0] || null; }
/* Una celda guarda 50 000 caracteres: el historial se corta por en medio (el pedido original siempre se queda). */
function microAjustesJson_(aj) {
  aj = (aj || []).map(function (a) {
    var o = { ts: Number(a.ts) || Date.now(), de: a.de === 'claude' || a.de === 'sesion' ? a.de : 'juan', texto: String(a.texto || '').slice(0, a.voz ? 10000 : 1500) };   // sesion: una sesión de Claude Code (registro.js); una nota de voz, entera (PRUEBA_VOZ_MAX_, pruebaguiada.js)
    if (a.tipo === 'nota' || a.tipo === 'eleccion') { o.tipo = a.tipo; if (a.grupo) o.grupo = String(a.grupo).slice(0, 30); if (a.opcion) o.opcion = String(a.opcion).slice(0, 12); if (a.voz) o.voz = true; if (a.descarta) o.descarta = true; if (a.donde) o.donde = String(a.donde).slice(0, 160);   // Pruebas v2 (#1220); donde: lo que veía (5-dic-2026)
      if (a.version) o.version = String(a.version).slice(0, 10000);   // «Tu versión» (su texto o su nota de voz transcrita): sin esto se perdía al guardar y la elección quedaba sin texto
      if (a.cid) o.cid = String(a.cid).replace(/[^\w-]/g, '').slice(0, 40);   // el reintento del teléfono no la repite (pruebaNotaPorCid_, pruebaguiada.js)
      if (a.adjunto && a.adjunto.id) o.adjunto = { id: String(a.adjunto.id).slice(0, 80), nombre: String(a.adjunto.nombre || '').slice(0, 80), mime: String(a.adjunto.mime || '').slice(0, 60) }; }
    return o;
  });
  var s = JSON.stringify(aj);
  while (s.length > 45000 && aj.length > 2) { aj.splice(1, 1); s = JSON.stringify(aj); }
  return s;
}
function microGuardar_(m) {
  m.actualizado = Date.now();
  try { regDerivar_(m); } catch (e) { console.error('regDerivar_: ' + e); }   // esfera, área, qué falta y quién espera (registro.js)
  var v = MICRO_CAB_.map(function (k) {
    if (k === 'ajustes') return microAjustesJson_(m.ajustes);
    if (k === 'opciones') return JSON.stringify((m.opciones || []).slice(0, 5));
    if (k === 'relevo') return '';
    if (k === 'ultima_pregunta') return String(m.ultima_pregunta || '').slice(0, 3000);
    if (k === 'guion' || k === 'prueba' || k === 'accion') return m[k] ? JSON.stringify(m[k]).slice(0, 45000) : '';
    return m[k] == null ? '' : m[k];
  });
  var sh = microHoja_();
  /* «relevo» es la última columna y aquí no se toca: esta fila pudo leerse antes de que otro cerebro anotara por dónde va. La escribe
     solo claudioRelevoEscribir_ (claudiorelevo.js). Decisión 149 (docs/decisiones/149-un-solo-claudio.md) */
  var sinRelevo = MICRO_CAB_.indexOf('relevo');
  if (m.fila) sh.getRange(m.fila, 1, 1, sinRelevo).setValues(celdaSegura_([v.slice(0, sinRelevo)], true));
  else { sh.appendRow(celdaSegura_(v)); m.fila = sh.getLastRow(); }
  try { pcSucio_(true); } catch (e) {}   // Pendientes y Notificaciones lo ven en su próxima consulta (pendcache.js)
  /* Unido (o cerrado) es su resultado: su tema se cierra con eso (temas.js). */
  if (m.estado === MICRO_ESTADOS_.unido || m.estado === MICRO_ESTADOS_.cerrado) { try { retQuitarRef_(m.id); } catch (e) { console.error('retQuitarRef_: ' + e); } }   // su tema por retomar ya no hace falta (retomar.js, #607)
  if (m.tema_id && (m.estado === MICRO_ESTADOS_.unido || m.estado === MICRO_ESTADOS_.cerrado)) { try { temaCerrar_(m.tema_id, (m.estado === MICRO_ESTADOS_.unido ? 'Cambio unido' + (m.pr ? ': ' + m.pr : '') : 'Microproyecto cerrado') + ' («' + m.nombre + '»)'); } catch (e) { console.error('microGuardar_ tema: ' + e); } }
  return m;
}
/* Nombre corto: 2 a 5 palabras del título, sin cortar a media palabra («Uber con Alma»). Con la misma limpieza del tema
   (temaNombreCorto_, temas.js; #583 T2): sin «Juan pregunta…» ni «cómo estamos con» y sin un conector al final. */
function microNombre_(t) { return temaNombreCorto_(t, 5, 40) || 'Pedido para Claudio'; }
function microCrear_(adm, nombre) {
  var m = { id: 'mp' + Date.now().toString(36) + Math.floor(Math.random() * 1e3), nombre: microNombre_(nombre), estado: MICRO_ESTADOS_.trabajo,
    creado: Date.now(), actualizado: Date.now(), quien: (adm && adm.email) || '', issue: '', pr: '', rama: '', sesion: '', ajustes: [],
    ultima_pregunta: '', opciones: [], parte: 1, unido: '', nivel: '', tema_id: '' };
  try { m.tema_id = temaActualId_(adm) || temaCrear_(adm, { tipo: 'micro', titulo: m.nombre, origen: 'micro', origen_id: m.id }).id; } catch (e) { console.error('microCrear_ tema: ' + e); }   // temas.js
  return m;   // se guarda al disparar (paraClaudeCrear_): un pedido que no sale no deja fila
}
/* Abiertos para sumar ajustes: los que no han terminado, o terminaron (unido o cerrado) hace menos de 7 días. */
function microAbiertos_(email, ahora) {
  ahora = ahora || Date.now(); email = String(email || '').toLowerCase();
  return microFilas_().filter(function (m) {
    if (email && String(m.quien).toLowerCase() !== email) return false;
    var fin = m.estado === MICRO_ESTADOS_.unido || m.estado === MICRO_ESTADOS_.cerrado;
    return !fin || ahora - m.actualizado < MICRO_ABIERTO_DIAS_ * 86400000;
  }).sort(function (a, b) { return b.actualizado - a.actualizado; });
}

/* ── Elegir el microproyecto de un pedido nuevo ─────────────────────────────────────────────────────────────────
   sugerido: lo que dijo Alma en su turno ([[micro: mp…]], [[micro: nuevo · Nombre]], [[micro: duda mp…]]) o la
   herramienta mejora_para_claude. Devuelve { id, nombre, seguro } (sumar a uno), o { nuevo: true, nombre? }. */
function microElegir_(adm, texto, sugerido) {
  var abiertos = microAbiertos_(adm && adm.email);
  var s = String(sugerido || '').trim();
  if (s) {
    var duda = /^duda\b/i.test(s), cuerpo = s.replace(/^duda\s*[:·\-]?\s*/i, '').trim();
    if (/^nuevo\b/i.test(cuerpo)) return { nuevo: true, nombre: cuerpo.replace(/^nuevo\s*[:·\-]?\s*/i, '').trim().slice(0, 40) };
    var id = (/\bmp[a-z0-9]{6,}\b/i.exec(cuerpo) || [])[0], nc = chatNorm_(cuerpo.replace(/\bmp[a-z0-9]{6,}\b/i, '').replace(/[·:\-]/g, ' '));
    var m = abiertos.filter(function (x) { return (id && x.id === id) || (nc && chatNorm_(x.nombre) === nc); })[0];
    if (m) return { id: m.id, nombre: m.nombre, seguro: !duda };
  }
  if (!abiertos.length) return { nuevo: true };
  var pal = microPalabras_(texto), puntos = abiertos.map(function (m) {
    var nom = microPalabras_(m.nombre), aj = microPalabras_(m.ajustes.filter(function (a) { return a.de === 'juan'; }).slice(-6).map(function (a) { return a.texto; }).join(' '));
    var p = 0, k = 0; Object.keys(pal).forEach(function (w) { if (nom[w]) { p += 3; k++; } else if (aj[w]) { p += 1; k++; } });
    return { m: m, p: p, k: k };
  }).sort(function (a, b) { return b.p - a.p; });
  /* Una sola palabra en común («botón») no basta: hacen falta 2 o más. Seguro: varias y muy por delante del segundo. */
  var mejor = puntos[0], segundo = puntos[1] || { p: 0 };
  if (mejor.k >= 2 && mejor.p >= 5 && mejor.p >= 2 * segundo.p) return { id: mejor.m.id, nombre: mejor.m.nombre, seguro: true };
  if (mejor.k >= 2) return { id: mejor.m.id, nombre: mejor.m.nombre, seguro: false };
  /* Un seguimiento corto («sí», «agrégale que…», «y que también…») sin palabras en común: el más reciente de las
     últimas 6 h. Si Claude le está preguntando algo en ese, es su respuesta; si no, se pregunta. */
  var n = chatNorm_(texto), corto = n.split(' ').filter(Boolean).length <= 8, sigue = /^(si|no|y |tambien|ademas|agregale|anadele|sumale|quitale|cambiale|ponle|une|unelo|dale|ok|va)\b/.test(n);
  var reciente = abiertos.filter(function (m) { return Date.now() - m.actualizado < 6 * 3600000 && m.estado !== MICRO_ESTADOS_.cerrado; })[0];
  if (reciente && (corto || sigue)) {
    var preguntan = abiertos.filter(function (m) { return m.estado === MICRO_ESTADOS_.pregunta; });
    return { id: reciente.id, nombre: reciente.nombre, seguro: corto && reciente.estado === MICRO_ESTADOS_.pregunta && preguntan.length === 1 };
  }
  return { nuevo: true };
}
/* Las palabras que cuentan para comparar (sin acentos, sin las vacías, cortadas a 5 letras: «botones» = «botón»). */
function microPalabras_(t) {
  var o = {};
  chatNorm_(t).replace(/[^a-z0-9ñ ]/g, ' ').split(' ').forEach(function (w) {
    if (w.length < 4 || MICRO_VACIAS_.indexOf(w) >= 0) return; o[w.slice(0, 5)] = 1;
  });
  return o;
}
/* Para el prompt de la secretaria (agente.js, mismo turno, sin otra llamada a la IA): los abiertos y la etiqueta. */
function microBloque_(adm) {
  if (!adm || !esAdminPrincipal_(adm)) return '';
  var L = []; try { L = microAbiertos_(adm.email).slice(0, 8); } catch (e) { return ''; }
  if (!L.length) return '';
  return '\n\nMICROPROYECTOS ABIERTOS PARA CLAUDE (id · nombre · estado · nivel · lo último):\n' + L.map(function (m) {
    var u = m.ajustes[m.ajustes.length - 1]; return '· ' + m.id + ' · ' + m.nombre + ' · ' + m.estado + ' · ' + m.nivel + (u ? ' · ' + String(u.texto).replace(/\s+/g, ' ').slice(0, 110) : '');
  }).join('\n') +
    '\nSOLO cuando el turno sea Propósito · Desarrollo, agrega antes de la etiqueta de esfera otra línea: [[micro: <id>]] si es un ajuste o seguimiento de uno de esos ' +
    '(«agrégale…», «sí», «también que…», responde a lo que Claude preguntó), [[micro: nuevo · <nombre corto de 2 a 4 palabras>]] si es otra cosa, o [[micro: duda <id>]] si no estás segura. ' +
    'Nadie la ve: el sistema la quita. No digas tú a qué microproyecto va: lo dice el sistema.';
}
/* Quita [[micro: …]] del texto de Alma. Devuelve { texto, micro } (micro = lo que venía adentro o ''). */
function microSacarEtiqueta_(texto) {
  var micro = '';
  var limpio = String(texto || '').replace(/\[\[\s*micro\s*:?\s*([^\]]*?)\s*\]\]/gi, function (_, adentro) { micro = String(adentro).trim(); return ''; })
    .replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
  return { texto: limpio, micro: micro };
}

/* ── Lo que recibe Claude: el historial completo, la rama y el PR ── */
function microHistorialTexto_(m) {
  var f = function (ts) { try { return Utilities.formatDate(new Date(Number(ts)), CFG.TZ, 'd MMM HH:mm'); } catch (e) { return ''; } };
  return m.ajustes.map(function (a, i) { return (i + 1) + '. ' + f(a.ts) + ' · ' + (a.de === 'claude' ? 'Claude' : a.de === 'sesion' ? 'Sesión de Claude Code' : 'Juan') + ': ' + String(a.texto).trim(); }).join('\n\n');
}
/* Cómo sigue Claude con este microproyecto: la frase que va al principio de la instrucción. */
function microComoSeguir_(m, segunda, prAnterior) {
  if (segunda) return 'Esta es la «segunda parte» del microproyecto: el PR anterior (' + prAnterior + ') ya se unió. Abre una rama nueva desde main y un PR nuevo; enlaza el PR anterior en la descripción.';
  if (m.pr && m.rama) return 'Continúa en la rama ' + m.rama + ' y en el mismo PR (' + m.pr + '). No abras otro PR ni otro issue.';
  if (m.pr) return 'Continúa en el mismo PR (' + m.pr + ') y en su rama. No abras otro PR ni otro issue.';
  if (m.rama) return 'Continúa en la rama ' + m.rama + ' (todavía sin PR). No abras otro issue.';
  if (m.ajustes.length > 1) return 'Claude ya empezó este microproyecto pero todavía no dejó rama ni PR: búscalos por el issue antes de empezar otra rama. No abras otro issue.';
  return 'Es un microproyecto nuevo: trabájalo en una rama nueva con su PR.';
}
/* Cómo le responde Claudio a Juan: la misma lista, palabra por palabra, que la sección 5 de claudio/CLAUDIO.md (la fuente; lo
   revisa .github/un-solo-claudio.js). Aquí la usa el hilo de Claudio en la app, que no puede leer el repo.
   Decisión 149 (docs/decisiones/149-un-solo-claudio.md) */
var CLAUDIO_FORMA_JUAN_ = 'FORMA DE RESPONDER A JUAN: ' +
  '1) Solo lo nuevo: trae únicamente lo que cambió; nunca repitas tarjetas, listas ni enlaces que no cambiaron. ' +
  '2) Sin lista «En cola»: lo abierto vive en el registro de proyectos (hub.spacioam.com/alma/proyectos.html). ' +
  '3) Pedido nuevo: una línea «Anotado: X»; se vuelve a nombrar solo cuando avanza, se traba o necesita a Juan. ' +
  '4) Cada decisión se pregunta UNA vez y queda en el Centro de mando; como mucho una pregunta abierta por respuesta. ' +
  '5) De 5 a 10 líneas si no hay nada grande; tarjetas «Proyecto › Subproyecto» breves: Qué pasaba → Qué hice → Qué necesito. ' +
  '6) Nunca prometas «va en un PR» sin lanzarlo en ese mismo turno. ' +
  '7) Cada enlace abre justo donde se hace la acción. Al final, siempre «Acciones».';
var MICRO_RESPONDER_ = 'Si al avisar «empecé» Alma responde que la llave no vale, espera 1 minuto y prueba otra vez; si sigue igual, para sin cambiar nada: otra sesión ya tomó este pedido. ' +
  'Al responder a Alma (respuesta_url) manda también «rama» (el nombre de tu rama) y el enlace del PR en «enlaces»: ' +
  'así el siguiente ajuste sigue en el mismo PR. Si preguntas algo, pon las opciones como viñetas «• » debajo de la pregunta (2 a 5, cortas): Juan las toca como botones. ' +
  'Si Juan tiene que hacer algo él (abrir una página, copiar o pegar algo, tocar Permitir, ir a una pantalla de la app, elegir entre diseños con capturas, revisar una captura), mándalo en «acciones» (hasta 5, en orden): ' +
  '[{"tipo":"abrir_enlace|copiar_texto|pegar_en|elegir_opcion|aprobar|ver_captura|ir_a_pantalla","titulo":"corto, en imperativo","detalle":"una frase","enlace":"https://…","texto":"lo que copia","opciones":[{"t":"A · …","imagen":"https://…"}],"pantalla":"llaves|ajustes|biblioteca|conexiones|…","espera":true}]. ' +
  'Le salen como tarjetas con botón en el hilo de Claudio; con «espera» (o si es elegir_opcion), cuando toca «Hecho» te llega como ajuste y sigues. Nunca le pidas una llave ni una contraseña en el chat: usa pegar_en con «destino»: «llaves» (Ajustes → Llaves) o «github_secretos». ' +
  'Si dejas algo que Juan tiene que probar, manda «guion» (le sale como prueba guiada, con la voz de Alma): {"pasos":[{"haces":"qué hace Juan","deberia":"lo que debería pasar","donde":"app|pagina|ipad" (todo se prueba ahí mismo, en la pantalla: nada de llamadas ni de salir a la calle),"senal":"lo que lo confirma en las trazas"}] (2 a 6 pasos), "necesita":"AirPods, iPad…","minutos":3,"build":"la build mínima"}.';
function microParaClaude_(m, o) {
  return { id: m.id, nombre: m.nombre, parte: m.parte, ajuste: !!o.ajuste, segunda_parte: !!o.segunda, issue: m.issue, pr: m.pr, rama: m.rama,
    sesion_anterior: o.sesionAnterior || '', como_seguir: o.como, como_responder: MICRO_RESPONDER_,
    historial: m.ajustes.slice(-30).map(function (a) { return { ts: new Date(Number(a.ts)).toISOString(), de: a.de, texto: String(a.texto).slice(0, 1500) }; }) };
}
/* Comentario en el issue del microproyecto (no otro issue). true si quedó. */
function microComentar_(issueUrl, cuerpo) {
  var mi = /github\.com\/([^\/]+\/[^\/]+)\/issues\/(\d+)/.exec(String(issueUrl || '')); if (!mi) return false;
  var pg = PropertiesService.getScriptProperties(), tok = pg.getProperty('GITHUB_TOKEN') || pg.getProperty('GITHUB_PRS'); if (!tok) return false;
  try {
    var r = uf_('https://api.github.com/repos/' + mi[1] + '/issues/' + mi[2] + '/comments', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, payload: JSON.stringify({ body: pedidoPublico_(cuerpo).slice(0, 60000) }) });
    if (r.getResponseCode() < 300) return true;
    console.error('GitHub comentario ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 200));
  } catch (e) { console.error('microComentar_: ' + e); }
  return false;
}
/* Antes de sumar un ajuste: ¿el PR ya se unió (o se cerró)? Entonces es «segunda parte». Una consulta, en caché. */
function microPrTermino_(m) {
  if (m.estado === MICRO_ESTADOS_.unido) return true;
  if (!m.pr) return false;
  var i = null; try { i = paraClaudePrInfo_(m.pr); } catch (e) {}
  return !!(i && (i.estado === 'unido' || i.estado === 'cerrado'));
}

/* Su PR ya se unió: lo nuevo es la «segunda parte», con rama y PR nuevos. Lo usan el pedido recién hecho y el que esperó su turno
   (paraClaudeArmarFila_). Devuelve el PR anterior, o null si no toca. */
function microSegundaParte_(m, id) {
  if (!microPrTermino_(m)) return null;
  var pr = m.pr; m.parte = (Number(m.parte) || 1) + 1; m.pr = ''; m.rama = ''; m.unido = ''; m.estado = MICRO_ESTADOS_.trabajo;
  try { claudioRelevoNuevaParte_(m.id, id); } catch (e) { console.error('claudioRelevoNuevaParte_: ' + e); }
  return { pr: pr };
}

/* ── Claude respondió (paraClaudeRespuesta_): su respuesta entra al historial y cambia el estado ── */
function microRespuesta_(id, b, texto) {
  var m = microLeer_(id); if (!m) return null;
  var estado = String(b.estado || 'listo'), enlaces = (b.enlaces || []).map(String);
  var pr = enlaces.filter(function (u) { return /\/pull\/\d+/.test(u); })[0];
  if (pr) m.pr = pr;
  if (/^[\w.\/-]{1,120}$/.test(String(b.rama || ''))) m.rama = String(b.rama);
  if (b.sesion) m.sesion = String(b.sesion).slice(0, 300);
  if (b.guion) { try { pruebaGuionDeClaudio_(m, b.guion); } catch (e) { console.error('pruebaGuionDeClaudio_: ' + e); } }   // lo que Juan tiene que probar (pruebaguiada.js)
  m.ajustes.push({ ts: Date.now(), de: 'claude', texto: String(texto || '').slice(0, 1500) });
  if (estado === 'pregunta' || estado === 'fallo') {
    var cuerpo = String(b.detalle || '').trim(), op = chatOpciones_(cuerpo) || chatOpciones_(String(b.voz || '') + '\n' + cuerpo);
    m.estado = MICRO_ESTADOS_.pregunta;
    m.ultima_pregunta = (estado === 'fallo' ? 'Claudio no pudo: ' : '') + (op && op.pregunta ? op.pregunta : String(b.voz || cuerpo).trim()).slice(0, 600);
    m.opciones = op && op.opciones.length >= 2 ? op.opciones.slice(0, 5) : [];
    if (m.opciones.length >= 2) m.ultima_pregunta = m.ultima_pregunta.replace(/^Claudio no pudo: /, '');   // trae opciones: es una pregunta, no un fallo. Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md)
  } else {
    m.ultima_pregunta = ''; m.opciones = [];
    m.estado = m.pr && !microPrTermino_(m) ? MICRO_ESTADOS_.listo : m.pr ? MICRO_ESTADOS_.unido : MICRO_ESTADOS_.cerrado;
  }
  microGuardar_(m); if (b.guion) eleccionesMarcar_();   // con otro guion, lo elegido antes ya no vale (eleccionessesion.js)
  return m;
}
/* Se unió un PR («Unir», unir_cambio o la revisión de fondo): su microproyecto queda «unido». */
function microUnido_(url) {
  var n = 0; url = String(url || '').replace(/\/+$/, ''); if (!url) return 0;
  microFilas_().forEach(function (m) {
    if (String(m.pr).replace(/\/+$/, '') !== url || m.estado === MICRO_ESTADOS_.unido) return;
    m.estado = MICRO_ESTADOS_.unido; m.unido = new Date().toISOString(); m.opciones = []; m.ultima_pregunta = '';
    microGuardar_(m); n++;
    try { paraClaudeAvisar_(m.nombre, '', 'unido', m.id); } catch (e) { console.error('aviso unido: ' + e); }   // nivel 3, corto
  });
  return n;
}
/* De fondo (procesarCola, solo si el cupo deja lo de fondo): cada 10 min mira en GitHub los PR de lo «listo para unir»
   (Juan también une desde GitHub). Una consulta por PR, en caché (paraClaudePrInfo_). */
function microRevisar_() {
  var c = CacheService.getScriptCache(); if (c.get('micro_revisar')) return 0;
  c.put('micro_revisar', '1', 600);
  var n = 0;
  /* También lo que pregunta con su PR: si Juan lo unió o lo cerró en GitHub, la pregunta ya no espera (#567). Lo que sigue
     en trabajo no: Claudio puede estar sumando al mismo PR y su respuesta pone el estado. */
  microFilas_().filter(function (m) { return m.pr && (m.estado === MICRO_ESTADOS_.listo || m.estado === MICRO_ESTADOS_.pregunta); }).slice(0, 10).forEach(function (m) {
    var i = null; try { i = paraClaudePrInfo_(m.pr); } catch (e) {}
    if (!i) return;
    if (i.estado === 'unido' && m.estado === MICRO_ESTADOS_.listo) n += microUnido_(m.pr);
    else if (i.estado === 'unido') { microFinPr_(m, i); n++; }
    else if (i.estado === 'cerrado') { m.estado = MICRO_ESTADOS_.cerrado; m.opciones = []; m.ultima_pregunta = ''; microGuardar_(m); n++; }
  });
  return n;
}
/* Su PR se unió mientras Claudio preguntaba: queda unido sin otro aviso (Juan ya lo unió) y sin pregunta abierta. */
function microFinPr_(m, info) { m.estado = MICRO_ESTADOS_.unido; m.unido = (info && info.unido) || new Date().toISOString(); m.opciones = []; m.ultima_pregunta = ''; microGuardar_(m); }
/* Cerrar a mano (Juan o una sesión): también su escalación, si la tiene (escalarDescartar_), para que no siga en la órbita. */
function microCerrar_(id, motivo) {
  var m = microLeer_(id); if (!m) return { ok: false, error: 'no existe' };
  m.estado = MICRO_ESTADOS_.cerrado; m.opciones = []; m.ultima_pregunta = ''; microGuardar_(m);
  try { escalarDescartar_(m.id, motivo || 'Microproyecto cerrado'); } catch (e) { console.error('microCerrar_ escalar: ' + e); }
  return { ok: true };
}

/* Un «Sí» o «No» suelto a una pregunta con opciones no dice cuál eligió (#1576: llegó dos veces como «Sí»): se niega. */
function microSiSueltoConOpciones_(m, texto) {
  var ops = (m && m.estado === MICRO_ESTADOS_.pregunta && m.opciones) || [];
  if (ops.length < 2) return false;
  var t = chatNorm_(texto).replace(/[^a-z0-9 ]/g, '').trim();
  if (!/^(si|no|ok|dale|va)$/.test(t)) return false;
  return !ops.some(function (o) { return chatNorm_(o) === chatNorm_(texto); });
}
var MICRO_ARMADA_NOTA_ = '\n(Juan tocó esta opción, pero la redactó un modelo: dice qué camino seguir, pero no aprueba borrar datos, pagar, cambiar llaves o permisos ni escribirle a terceros. Si hace falta algo de eso, pregúntaselo con sus palabras.)';
/* Juan responde a lo que Claude preguntó (botón de opción o «Responder» en Pendientes, o la opción en su chat):
   es un ajuste del mismo microproyecto y sale directo a Claude con el historial (el toque ya es su «sí»). */
function microResponder_(adm, id, texto, o) {
  o = o || {};
  var m = microLeer_(id); if (!m) return { ok: false, error: 'Ya no encuentro ese microproyecto.' };
  texto = String(texto || '').trim(); if (!texto) return { ok: false, error: 'faltan datos' };
  if (microEsSubelo_(texto)) return microSubir_(adm, m, o);   // «Súbelo» en la tarjeta: lo mismo, pero con Opus
  var q = m.ultima_pregunta;
  /* La opción que redactó un modelo no le llega a Claudio como palabra de Juan. Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md) */
  var armada = typeof decisionEsArmada_ === 'function' && decisionEsArmada_(decisionMicroCtx_(m), texto);
  var r = paraClaudeCrear_(adm, { micro: m.id, titulo: m.nombre, app: 'Otro', tipo: 'mejora', prioridad: 'normal', sinChat: !!o.sinChat, nivel: o.nivel || '',
    que_quiere: (q ? 'Juan responde a tu pregunta: ' : '') + texto + (armada ? MICRO_ARMADA_NOTA_ : ''), privado: q ? 'Tu pregunta era: «' + q + '»' : '' });
  if (!r.ok) return r;
  return { ok: true, a: 'claude', micro: m.id, respuesta: r.claude ? 'Listo, quedó tu respuesta en «' + m.nombre + '».' : r.nota };
}
/* «Súbelo»: Juan pide que el último pedido lo haga Claudio con Opus (la tarea sencilla dijo que era más complejo, o él
   lo quiere así). Nunca pasa solo. Entra como ajuste del mismo microproyecto (mismo issue, rama y PR; segunda parte si ya
   se unió), con el historial completo. m: el microproyecto (si no, el más reciente de Juan). */
var MICRO_SUBIR_TEXTO_ = 'Juan lo sube a complejo (Opus): lee el historial completo y resuelve lo que se pidió (la tarea sencilla no alcanzó o Juan lo quiere con Opus).';
/* '' (no es), 'solo' («súbelo» a secas) o 'explicito' («súbelo a Opus», «súbeselo a Claudio», «pásalo a Opus»). */
function microEsSubelo_(texto) {
  var n = chatNorm_(texto).replace(/[¡!¿?.,;:«»"()]/g, ' ').replace(/\s+/g, ' ').trim();
  var m = /^(?:si |ok |va |dale |entonces )?(subelo|subeselo|subelo a claudio|subeselo a claudio|subelo a (?:opus|complejo)|subelo con opus|pasalo a opus|pasaselo a opus)(?: porfa| por favor)?$/.exec(n);
  return !m ? '' : /^sube(lo|selo)$/.test(m[1]) ? 'solo' : 'explicito';
}
function microSubir_(adm, m, o) {
  o = o || {};
  if (!m) m = microAbiertos_(adm && adm.email)[0] || null;   // el más reciente (aunque ya haya respondido: una consulta queda «cerrado»)
  if (!m) return { ok: false, error: 'No encuentro ningún pedido reciente para Claudio que pueda subir.' };
  var r = paraClaudeCrear_(adm, { micro: m.id, titulo: m.nombre, app: 'Otro', tipo: 'mejora', prioridad: 'normal', sinChat: !!o.sinChat, nivel: 'complejo', que_quiere: MICRO_SUBIR_TEXTO_ });
  if (!r.ok) return r;
  return { ok: true, a: 'claude', micro: m.id, nombre: m.nombre, claude: !!r.claude,
    respuesta: r.claude ? 'Listo, «' + m.nombre + '» quedó con Opus.' : r.nota };
}
/* En el chat, tocar una opción de la pregunta de Claude (su mensaje trae «• » opciones): va directo a ese microproyecto.
   Solo si el texto es exactamente una de las opciones del que está preguntando (el más reciente). */
function microOpcionChat_(adm, texto) {
  if (!adm || !esAdminPrincipal_(adm)) return null;
  var n = chatNorm_(texto); if (!n || n.length > 90) return null;
  var m = microAbiertos_(adm.email).filter(function (x) { return x.estado === MICRO_ESTADOS_.pregunta && (x.opciones || []).some(function (op) { return chatNorm_(op) === n; }); })[0];
  return m || null;
}

/* ── Pendientes: una tarjeta por microproyecto (pendientes.js → paraClaudePendientes_) ── */
function microTarjetas_(adm) {
  var out = [], ahora = Date.now(), prVisto = {};
  microAbiertos_(adm && adm.email, ahora).forEach(function (m) {
    if (m.estado === MICRO_ESTADOS_.cerrado) return;
    /* Un PR, una tarjeta: dos microproyectos con el mismo PR (Juan pidió «une» dos veces) muestran solo el más reciente (#567). */
    var prK = String(m.pr || '').replace(/\/+$/, ''); if (prK && m.estado !== MICRO_ESTADOS_.unido) { if (prVisto[prK]) return; prVisto[prK] = 1; }
    /* Unido hace más de 3 h: su tarjeta ya no se muestra, así que tampoco se le pregunta a GitHub (cupo, 24-nov-2026: ~120
       unidos de la semana se volvían a pedir cada hora desde Pendientes y Notificaciones, ~2 900 llamadas al día). */
    if (m.estado === MICRO_ESTADOS_.unido && ahora - (new Date(m.unido || m.actualizado).getTime() || Number(m.actualizado) || 0) > 3 * 3600000) return;
    var info = null;
    if (m.pr && m.estado !== MICRO_ESTADOS_.trabajo) { try { info = paraClaudePrInfo_(m.pr); } catch (e) {} }
    /* Claudio preguntaba y Juan ya unió o cerró su PR: la pregunta ya no espera (#567). */
    if (info && info.estado === 'unido' && m.estado === MICRO_ESTADOS_.pregunta) { microFinPr_(m, info); return; }
    if (info && info.estado === 'unido' && m.estado !== MICRO_ESTADOS_.unido) { microUnido_(m.pr); m.estado = MICRO_ESTADOS_.unido; m.unido = info.unido || new Date().toISOString(); }
    if (info && info.estado === 'cerrado' && (m.estado === MICRO_ESTADOS_.listo || m.estado === MICRO_ESTADOS_.pregunta)) { m.estado = MICRO_ESTADOS_.cerrado; m.opciones = []; m.ultima_pregunta = ''; microGuardar_(m); return; }
    var ajustes = m.ajustes.slice(-12).map(function (a) { return { ts: a.ts, de: a.de, texto: String(a.texto).slice(0, 400) }; });
    var base = { id: 'mp:' + m.id, micro: m.id, titulo: m.nombre, nivel: m.nivel, modelo: CLAUDE_MODELO_NIVEL_[m.nivel], fecha: m.parte > 1 ? 'Parte ' + m.parte : '', ajustes: ajustes, pasos: [], pregunta: '', instrucciones: '', hecho: true,
      original: (m.ajustes.filter(function (a) { return a.de === 'claude'; }).pop() || {}).texto || '', enlaces: [], ts: m.actualizado };
    if (m.estado === MICRO_ESTADOS_.unido) {
      /* Unido: sigue la publicación un rato y la tarjeta se cierra sola (sin pregunta abierta). */
      var t0 = new Date(m.unido || (info && info.unido) || m.actualizado).getTime() || m.actualizado;
      if (ahora - t0 > 3 * 3600000) return;
      var ck = info && info.sha ? paraClaudeChecks_(info.repo, info.sha) : null;
      var est = ck && ck.fallas ? 'fallo_pub' : (!ck || ck.corriendo || (!ck.total && ahora - t0 < 180000)) ? 'publicando' : 'publicado';
      if (est === 'publicado' && ahora - t0 > 30 * 60000) return;
      out.push(Object.assign(base, { estado: est, progreso: ck && ck.total ? ck.ok / ck.total : 0, resumen: est === 'publicando' ? 'Ya se unió. GitHub lo está revisando y publicando.' : est === 'publicado' ? '¡Listo! Ya está publicado.' : 'Se unió, pero algo falló al publicarlo.',
        pasos: est === 'publicado' ? ['Pruébalo.'] : est === 'fallo_pub' ? ['Escríbele a Alma en tu chat: «falló la publicación de ' + m.nombre + '».'] : [], enlaces: est === 'fallo_pub' ? [m.pr] : [] }));
      return;
    }
    /* «Claudio no pudo» por algo técnico no es una decisión de Juan. Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md) */
    if (m.estado === MICRO_ESTADOS_.pregunta && typeof decisionFalloTecnico_ === 'function' && decisionFalloTecnico_(m.ultima_pregunta)) {
      out.push(Object.assign(base, { estado: 'fallo', resumen: m.ultima_pregunta, enlaces: m.pr ? [m.pr] : [] })); return;
    }
    if (m.estado === MICRO_ESTADOS_.pregunta) {
      var cxM = typeof decisionMicroCtx_ === 'function' ? decisionMicroCtx_(m) : null; if (cxM && cxM.recomendada) base.contexto = cxM;
      out.push(Object.assign(base, { estado: 'pregunta', resumen: m.ultima_pregunta || 'Claudio te pregunta algo.', responder: true,
        tarjeta: (m.opciones || []).length >= 2 ? { tipo: 'pregunta', esfera: 'Propósito', subcategoria: 'Desarrollo', opciones: m.opciones } : null,
        pregunta: (m.opciones || []).length >= 2 ? '' : m.ultima_pregunta, enlaces: m.pr ? [m.pr] : [] }));
      return;
    }
    if (m.estado === MICRO_ESTADOS_.listo) {
      out.push(Object.assign(base, { estado: 'listo', resumen: 'Claudio lo dejó listo; se une y se publica solo.', pasos: [], enlaces: m.pr ? [m.pr] : [] }));
      return;
    }
    var n = m.ajustes.filter(function (a) { return a.de === 'juan'; }).length;
    out.push(Object.assign(base, { estado: 'trabajando', resumen: 'Claudio está trabajando en esto' + (n > 1 ? ' (' + n + ' pedidos juntos)' : '') + '.', enlaces: m.pr ? [m.pr] : [] }));
  });
  return out;
}

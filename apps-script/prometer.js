/* ═══ VERIFICAR ANTES DE PROMETER (#583 T4) ═══════════════════════════════════════════════════════════════════════════
   13-nov: Juan pidió escribirle al socio de Narama 633. Alma dijo «Aquí va el borrador» y luego «Listo, con ese cambio:
   — Hola …», pero NUNCA salió nada a ese número: escribir_a_equipo no guardaba borradores (los huéspedes sí), el «sí» no
   tenía a qué ligarse y nada impedía decir «listo» sin envío. En una llamada dijo «Listo, le llegó» 26 s antes de llamar
   a la herramienta. Aquí:
     1. el borrador para el equipo, un socio o un contacto se guarda con su destinatario y su fuente; el «sí» siguiente
        lo manda a ESE destinatario (equipoBorrador*_);
     2. el freno al cerrar el turno (prometerFreno_): si la respuesta dice que salió y en este turno no hubo un envío sin
        error, se cambia por «Todavía no salió: …». Un «Listo» de otra cosa que sí se hizo no se toca;
     3. al colgar una llamada (prometerAuditarLlamada_): si la voz dijo «le llegó / ya salió / le mandé» sin que la
        secretaria devolviera antes un envío hecho y la función de verdad (envioVerdad_) tampoco lo encuentra, se abre un
        Pendiente para Juan. */

/* Los hechos que son un envío de verdad (agente.js: ctx.hechas). «programado» todavía no sale; «Encargo cumplido» no es envío. */
var PROMETER_ENVIO_TIPOS_ = { mensaje: 1, encargo: 1, archivo: 1, correo: 1, uber: 1, calendario: 1 };   // calendario: la invitación sale al crear el evento
/* Decir que salió (fuerte): eso solo con un envío hecho. «Listo» solo (débil): se corrige solo si hubo un borrador o un envío fallido. */
var PROMETER_DICHO_RE_ = /\b(le lleg[óo]|ya (le |se )?(sali[óo]|lleg[óo]|envi[óo])|ya (se )?(lo |la |le |les )?(envi[ée]|mand[ée])|(se lo|se la|se los|lo|la|le|les) (envi[ée]|mand[ée]|escrib[íi])\b|(mensaje|whatsapp|correo|borrador)( ya)? (fue |est[áa] |qued[óo] )?(enviad[oa]|mandad[oa])|qued[óo] enviad[oa]|ya est[áa] enviad[oa]|sali[óo] (el|tu|su) mensaje)/i;
var PROMETER_LISTO_RE_ = /^\W*(listo|hecho|perfecto)\b[,.:!]?\s*/i;
/* Herramientas que leen el estado real de un envío: si el turno las usó, «le llegó» puede venir de Meta (buscar_contacto). */
var PROMETER_LEE_ESTADO_ = ['buscar_contacto', 'ver_conversacion', 'ver_conversacion_personal', 'mensajes_programados', 'historial_reserva'];

/* Guardia 19-nov-2026: Juan pidió el contexto de un problema escalado (solo leer) y el freno cambió la respuesta por «Todavía
   no salió: en este turno no hice ningún envío», porque contaba lo que otro mandó antes. «Ya salió» sin envío solo se frena
   si el pedido del turno era mandar algo (o no se sabe cuál era); un borrador o un envío fallido se corrigen siempre. */
var PROMETER_PIDE_ENVIO_RE_ = new RegExp('\\b(?:(?:re)?envi(?:a|ale|ales|alo|ala|alos|alas|aselo|aselos|aselas|ar|arle|arles|arlo|arla|aste|e|es)|' +
  'mand(?:a|ale|ales|alo|ala|alos|alas|aselo|aselos|aselas|ar|arle|arles|arlo|arla|aste|e|es)|escrib(?:e|ele|eles|ir|irle|irles|iste|a|as)|' +
  'avis(?:a|ale|ales|ar|arle|arles|aste|e|es)|contest(?:a|ale|ar|arle|e)|respond(?:e|ele|er|erle|a)|compart(?:e|elo|ela|ir|irlo|irla|a)|' +
  'notific(?:a|ale|ar|arle)|dile|diles|decirle|decirles|digale|digales|pasale|pasales|pasarle|pasarles)\\b');
function prometerPideEnvio_(texto) {
  var t = String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  return !t || PROMETER_PIDE_ENVIO_RE_.test(t) || EQUIPO_SI_RE_.test(String(texto));   // sin pedido conocido o un «sí»: como antes, se frena
}
function prometerEnvioHecho_(hechas) { return (hechas || []).some(function (h) { return h && PROMETER_ENVIO_TIPOS_[h.tipo] && !h.error && !/^Encargo cumplido/.test(String(h.resumen || '')); }); }
/* El texto final del turno, revisado contra lo que de verdad se hizo. Devuelve el texto (igual, o corregido). */
function prometerFreno_(texto, ctx) {
  var t = String(texto || ''), hechas = (ctx && ctx.hechas) || []; if (!t.trim()) return t;
  if (prometerEnvioHecho_(hechas) || (ctx && ctx.duplicado)) return t;
  var leyo = ((ctx && ctx.llamadas) || []).some(function (l) { return PROMETER_LEE_ESTADO_.indexOf(l.tool) >= 0 && l.ok; });
  var pide = prometerPideEnvio_(typeof AGENTE_TEXTO_ === 'undefined' ? '' : AGENTE_TEXTO_);
  var fuerte = PROMETER_DICHO_RE_.test(t) && !leyo && pide, borr = ctx && ctx.borrador, fallo = hechas.filter(function (h) { return PROMETER_ENVIO_TIPOS_[h.tipo] && h.error; })[0];
  var debil = PROMETER_LISTO_RE_.test(t) && (borr || fallo);
  if (!fuerte && !debil) return t;
  var otras = hechas.filter(function (h) { return !h.error && !PROMETER_ENVIO_TIPOS_[h.tipo]; }).map(function (h) { return h.resumen || h.tipo; });
  var motivo = fallo ? 'el envío a ' + (fallo.nombre || 'esa persona') + ' falló (' + String(fallo.error).slice(0, 160) + ').'
    : borr ? 'es un borrador para ' + borr.para + '. Con tu sí lo mando a ese mismo número.' + (borr.texto ? '\n\n«' + String(borr.texto).slice(0, 900) + '»' : '')
    : 'en este turno no hice ningún envío. ¿Lo mando ahora?';
  console.log('prometerFreno_: «' + t.slice(0, 120) + '» → todavía no salió');
  if (ctx) ctx.frenado = true;
  return 'Todavía no salió: ' + motivo + (otras.length ? '\n\nLo que sí quedó: ' + otras.join('; ') + '.' : '');
}

/* ── Borrador para el equipo, un socio o un contacto (escribir_a_equipo con borrador = true) ── */
var EQUIPO_BORRADOR_SEG_ = 3 * 3600;
var EQUIPO_SI_RE_ = /^[^\p{L}\p{N}]*(s[ií]|sip|dale|ok|okay|claro|perfecto|adelante|m[aá]nd[ae]lo|m[aá]ndaselo|env[ií]a(lo|selo)?|enviar|de acuerdo|correcto|as[ií] est[aá] bien)(?![\p{L}\p{N}_])/iu;   // \b no ve la í: con \b, «sí» no contaba como sí
function equipoBorradorClave_(adm) { return 'EQUIPO_BORR_' + String((adm && adm.email) || '').toLowerCase(); }
function equipoBorradorPendiente_(adm) { try { var b = JSON.parse(CacheService.getScriptCache().get(equipoBorradorClave_(adm)) || 'null'); return typeof borradorVale_ !== 'function' || borradorVale_(b) ? b : null; } catch (e) { return null; } }   // desde «Seguir», solo el de esa solicitud (Decisión 147)
function equipoBorradorGuardar_(adm, destinos, texto, o) {
  o = o || {};
  var b = { destinos: destinos.map(function (c) { return { tel: c.tel, nombre: c.nombre, rol: c.rol || '', propiedad: c.propiedad || '', fuente: c.fuente || '' }; }),
    texto: String(texto || ''), propiedad: o.propiedad || '', al_responder: o.al_responder || '', turno: String(typeof AGENTE_TEXTO_ === 'undefined' ? '' : AGENTE_TEXTO_ || ''), ts: Date.now(), tema: typeof borradorTemaTurno_ === 'function' ? borradorTemaTurno_(adm) : '' };
  if (o.adjuntos && o.adjuntos.length) b.adjuntos = o.adjuntos;   // [{ id, nombre }] del chat con Alma (adjuntos.js)
  try { CacheService.getScriptCache().put(equipoBorradorClave_(adm), JSON.stringify(b), EQUIPO_BORRADOR_SEG_); } catch (e) { console.error('equipoBorradorGuardar_: ' + e); }
  return b;
}
function equipoBorradorBorrar_(adm) { try { CacheService.getScriptCache().remove(equipoBorradorClave_(adm)); } catch (e) {} }
/* ¿Este llamado es el «sí» al borrador? Sí, si llega en otro mensaje de Juan, con confirmado = true o un «sí» claro, y no
   nombra a otra persona (un número distinto o un nombre que no es el del borrador). */
function equipoBorradorEsSi_(b, inp) {
  if (!b || !b.destinos || !b.destinos.length || inp.borrador === true) return false;
  var turno = String(typeof AGENTE_TEXTO_ === 'undefined' ? '' : AGENTE_TEXTO_ || '');
  if (b.turno && b.turno === turno) return false;
  if (inp.confirmado !== true && !EQUIPO_SI_RE_.test(turno)) return false;
  var num = normTel_(inp.numero || ''); if (num) return b.destinos.some(function (d) { return fin8_(d.tel) === fin8_(num); });
  var pal = destinoPalabras_(inp.persona || '', []); if (!pal.length) return true;
  return b.destinos.some(function (d) { return destinoCoincide_(pal, d.nombre) || destinoCoincide_(pal, d.rol + ' ' + destinoPropTexto_(d.propiedad)); });
}
function equipoBorradorDecir_(b) { return 'Borrador para ' + b.destinos.map(destinoDecir_).join(' y ') + (b.adjuntos && b.adjuntos.length ? ' con ' + adjAlmaNombres_(b.adjuntos) : '') + '. Todavía no salió.'; }

/* ── Al colgar (voz.js, vozPostCall_): lo que la voz dijo contra lo que la secretaria devolvió ── */
var PROMETER_ACCION_ENVIO_RE_ = /^(WhatsApp a|Mensaje al huésped|Personal ·|Encargo · |Archivo enviado|Uber listo|Correo a|Respuesta en el hilo)/;
function prometerResultadoEnvio_(tr) {
  var j = null; try { j = typeof tr.result_value === 'string' ? JSON.parse(tr.result_value) : tr.result_value; } catch (e) { return false; }
  if (!j || j.ok === false) return false;
  if (j.envio_hecho === true) return true;
  return (j.acciones || []).some(function (a) { return PROMETER_ACCION_ENVIO_RE_.test(String(a)) && /\(hecho\)\s*$/.test(String(a)); });
}
/* transcript de ElevenLabs: [{ role, message, time_in_call_secs, tool_calls, tool_results }]. Lo dicho en un turno cuenta
   solo con un resultado de turnos anteriores (el de su mismo turno llegó después de hablar). Devuelve lo sin respaldo. */
function prometerSinRespaldo_(transcript) {
  var respaldo = false, pantalla = false, sin = [];
  (transcript || []).forEach(function (m) {
    var txt = String((m && m.message) || '');
    if (m && m.role === 'agent' && txt && PROMETER_DICHO_RE_.test(txt) && !respaldo) sin.push({ seg: Number(m.time_in_call_secs || 0), dicho: txt.replace(/\s+/g, ' ').slice(0, 160) });
    else if (m && m.role === 'agent' && txt && !pantalla && typeof PROMETER_PANTALLA_RE_ !== 'undefined' && PROMETER_PANTALLA_RE_.test(txt)) sin.push({ seg: Number(m.time_in_call_secs || 0), dicho: txt.replace(/\s+/g, ' ').slice(0, 160), pantalla: true });
    ((m && m.tool_results) || []).forEach(function (tr) { if (prometerResultadoEnvio_(tr)) respaldo = true; if (typeof prometerPantallaAbierta_ === 'function' && prometerPantallaAbierta_(tr)) pantalla = true; });
  });
  return sin;
}
/* Guardia 1-ene-2027 (conv_0301mb8rv7ksf3q9men19q7rgzss): Juan pidió abrir Entretenimiento y la voz dijo «Ya te dejé la
   pantalla lista» sin una sola herramienta. Decir que abrió una pantalla de Alma cuenta solo con un abrir_pantalla que
   contestó abierta (manos.js; la app: alma-app PantallaAlmaReglas). Check: .github/prometer.js (parte 6). */
var PROMETER_PANTALLA_RE_ = /\b(?:te|se|la|lo)\s+(?:dej[ée]|abr[íi])\s+(?:(?:la|el|tu|tus)\s+)?(?:pantalla|[áa]rea|entretenimiento|lectura|cocina|tablero)\b|\bpantalla\s+(?:ya\s+)?(?:est[áa]\s+|qued[óo]\s+)?(?:lista|abierta)\b/i;
function prometerPantallaAbierta_(tr) {
  if (!tr || String(tr.tool_name || '') !== 'abrir_pantalla') return false;
  var j = null; try { j = typeof tr.result_value === 'string' ? JSON.parse(tr.result_value) : tr.result_value; } catch (e) { return false; }
  return !!(j && j.abierta === true);
}
/* Antes del Pendiente, la verdad (envioverdad.js; Juan, 5-dic-2026): la frase sin respaldo en ESTA llamada puede contar un
   envío que salió antes (el de fondo de otra llamada, que la app abrió para contarlo). Si el registro de envíos o la
   plataforma lo tienen de las últimas PROMETER_AUDITA_H_ horas (huésped y unidad: 2 palabras), no hay nada que avisar. Si
   no, el aviso dice «no lo encuentro», nunca «no salió». */
var PROMETER_AUDITA_H_ = 3;
function prometerAuditarLlamada_(adm, transcript, convId) {
  /* El envío que esperaba al colgar ya avisó, con lo que dijo la voz (envioalcolgar.js): no otro Pendiente igual. */
  if (typeof VOZ_ALCOLGAR_AVISADOS_ !== 'undefined' && VOZ_ALCOLGAR_AVISADOS_[String(convId || '')]) return false;
  var sin = prometerSinRespaldo_(transcript); if (!sin.length || !adm) return false;
  var desde = Date.now() - PROMETER_AUDITA_H_ * 3600000;
  sin = sin.filter(function (x) {
    if (x.pantalla) return true;   // una pantalla no deja registro de envíos: sin su abrir_pantalla, no se abrió
    var v = envioVerdad_(adm, x.dicho, { desde: desde, min: 2 });
    if (v.estado === 'en_espera') return false;   // en la ventana para deshacer: sale en 2 min (envioespera.js). Decisión 013 (docs/decisiones/013-ventana-para-deshacer.md)
    if (v.estado !== 'salio') return true;
    console.log('prometerAuditarLlamada_: «' + x.dicho.slice(0, 80) + '» sí salió (' + v.envio.fuente + ', ' + new Date(v.envio.ts).toISOString() + ')');
    return false;
  });
  if (!sin.length) return false;
  if (sin[0].pantalla) {
    var tp = 'En una llamada dije «' + sin[0].dicho + '» (al segundo ' + Math.round(sin[0].seg) + ') y no abrí ninguna pantalla: no usé abrir_pantalla. Si la quieres, pídemela otra vez.';
    try { return !!pendAvisar_(adm, tp, { origen: 'entrega', tipo: 'atencion', fallo: 'dijo que abrió una pantalla sin abrir_pantalla', pedido: 'llamada ' + String(convId || '') }); } catch (e) { console.error('prometerAuditarLlamada_: ' + e); return false; }
  }
  var txt = 'En una llamada dije «' + sin[0].dicho + '» (al segundo ' + Math.round(sin[0].seg) + ') y no encuentro ese envío en el registro de envíos ni en la plataforma. Revísalo: ¿lo mando?';
  try { return !!pendAvisar_(adm, txt, { origen: 'entrega', tipo: 'atencion', fallo: 'dijo que salió y el envío no está en el registro ni en la plataforma', pedido: 'llamada ' + String(convId || '') }); } catch (e) { console.error('prometerAuditarLlamada_: ' + e); return false; }
}

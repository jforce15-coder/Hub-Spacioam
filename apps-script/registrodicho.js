/* ═══ «YA LLENÉ EL REGISTRO» Y HOLA NO LO TIENE: ALMA NO LO CONFIRMA (Juan, 12-dic-2026) ════════════════════════════════
   11-dic-2026: un huésped escribió «ya llené la form». En Hola no había ningún registro: había llenado un formulario viejo
   de Google que todavía trae la plantilla de check-in de Hospitable de esa propiedad. Alma respondió sola «qué bueno que
   ya lo tienes listo. El equipo recibe el registro y con eso el edificio queda notificado…». Al día siguiente recepción
   no lo dejó pasar: el edificio nunca supo de su llegada.
   Regla en código, en dos pasos (docs/PIRAMIDE.md, escalón 1):
   · registroDiceLleno_(texto): el huésped AFIRMA que ya llenó, completó o envió el formulario o registro (español e
     inglés). Si FORM_STATUS=pendiente, Alma no manda nada: pasa al equipo como AMARILLO con REG_DICHO_NOTA_.
   · registroConfirmado_(texto): red de seguridad sobre el borrador del redactor. Si confirma el registro («recibimos tu
     registro», «el edificio queda notificado», «your registration is complete») con FORM_STATUS=pendiente, tampoco sale:
     va igual al equipo.
   · registroDichoAplica_(ctx, borrador): une las dos con el estado de Hola. Antes de frenar, vuelve a leer Hola sin la
     copia de 5 min (formsOk_): si el huésped acaba de enviarlo, ya aparece y Alma sigue como siempre.
   · registroDichoAlEquipo_(ctx, msgId): el caso queda AMARILLO y va al equipo como decisión (decisionCrear_, el mismo
     canal del Centro de mando y del WhatsApp de turno). Ningún texto nuevo para el huésped: el equipo decide qué decirle.
   Decisión 045 (docs/decisiones/045-registro-dicho-no-se-confirma.md).
   Prueba: .github/registro-dicho.js. */

var REG_DICHO_NOTA_ = 'Dice que ya llenó el registro, pero en Hola no aparece. Puede que haya llenado otro formulario (el viejo de Google). Revisar y pedirle que lo llene en hola.spacioam.com.';

function regDichoNorm_(t) { return String(t || '').toLowerCase().replace(/[’‘`´]/g, "'").normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[ \t]+/g, ' '); }

/* Frases (.?! y saltos de línea) y, dentro de cada una, sus partes (comas, punto y coma, «pero», «but»): la negación
   («pero no me llegó nada») solo cuenta en su parte; el formulario puede estar en otra parte de la misma frase
   («el formulario, ya lo llené»). */
function regDichoFrases_(t) {
  var out = [], re = /([^.?!\n]+)([.?!\n]*)/g, m;
  while ((m = re.exec(t))) { if (m[1].trim()) out.push({ texto: m[1], pregunta: /\?/.test(m[2]) || /^\s*¿/.test(m[1]) }); if (!m[0]) break; }
  return out;
}
function regDichoPartes_(frase) { return frase.split(/[,;]|\s(?:pero|but|aunque|though)\s/); }

var REG_DICHO_OBJETO_RX_ = /\b(forms?|formu|formularios?|registros?|registration|pre-?registro|check ?-?in|checkin|hola\.spacioam(\.com)?)\b/;
var REG_DICHO_NEG_RX_ = /\b(no|nunca|todavia|aun|not|never|yet|cant|cannot|havent|didnt|couldnt|wasnt|isnt)\b|n't\b/;
/* Lo que afirma el huésped. Las formas que en español sirven igual para el pasado y el subjuntivo sin tilde («llene»,
   «complete», «envie») piden «ya» delante; con tilde («llené») bastan solas. */
var REG_DICHO_DICE_TILDE_RX_ = /(^|[^a-záéíóúñ])(llené|completé|envié|mandé|terminé|rellené|registré)(?![a-záéíóúñ])/;
var REG_DICHO_DICE_RX_ = [
  /\bya\s+((lo|la|los|las|le|les|me|nos|te)\s+)?(llene|llenamos|complete|completamos|envie|enviamos|mande|mandamos|termine|terminamos|rellene|rellenamos|hice|hicimos|registre|registramos)\b/,
  /\b(hice|hicimos)\b/,
  /\b(he|hemos|ya)\s+((lo|la|los|las)\s+)?(llenado|completado|enviado|mandado|hecho|terminado|rellenado)\b/,
  /\b(i|we|i've|we've|i ve|we ve|i have|we have|already|just)\s+((already|just|also)\s+)?(filled|completed|submitted|sent|did|done|finished|registered)\b/
];
/* Sin verbo propio: «el formulario ya está lleno», «the form is done». En una pregunta («¿ya está listo mi registro?») no cuenta. */
var REG_DICHO_ESTADO_RX_ = [
  /\b(ya\s+)?(esta|estan|quedo|quedaron|queda)\s+(ya\s+)?(llen[oa]s?|llenad[oa]s?|complet[oa]s?|completad[oa]s?|list[oa]s?|enviad[oa]s?|hech[oa]s?)\b/,
  /\b(is|was|are|were|has been|have been|'s)\s+(already\s+)?(filled|completed|complete|done|submitted|sent|finished)\b/
];
/* «ya lo llené», «I filled it out»: en el chat de una reserva, llenar algo es el formulario; no necesitan la palabra. */
var REG_DICHO_LLENAR_TILDE_RX_ = /(^|[^a-záéíóúñ])(lo|la) (llené|rellené)(?![a-záéíóúñ])/;
var REG_DICHO_LLENAR_RX_ = /\bya (lo|la) (llene|llenamos|rellene|rellenamos)\b|\b(lo|la) (he|hemos) (llenado|rellenado)\b|\b(filled|completed|submitted) it\b/;
/* «ya me registré», «I already registered»: no necesitan la palabra formulario. */
var REG_DICHO_SOLO_RX_ = /\b(ya\s+(me|nos)\s+registr(e|amos)|(i|we)\s+(have\s+)?(already\s+|just\s+)?registered)\b/;

function registroDiceLleno_(texto) {
  var bruto = String(texto || '').toLowerCase(), t = regDichoNorm_(texto);
  if (!t.trim()) return false;
  var frasesB = regDichoFrases_(bruto), frases = regDichoFrases_(t);
  for (var i = 0; i < frases.length; i++) {
    var f = frases[i], hayObjeto = REG_DICHO_OBJETO_RX_.test(f.texto), partes = regDichoPartes_(f.texto), partesB = frasesB[i] ? regDichoPartes_(frasesB[i].texto) : [];
    for (var j = 0; j < partes.length; j++) {
      var p = partes[j]; if (REG_DICHO_NEG_RX_.test(p)) continue;
      if (REG_DICHO_SOLO_RX_.test(p) || (partesB[j] && /registré/.test(partesB[j]) && !REG_DICHO_NEG_RX_.test(regDichoNorm_(partesB[j])))) return true;
      if (REG_DICHO_LLENAR_RX_.test(p) || (partesB[j] && REG_DICHO_LLENAR_TILDE_RX_.test(partesB[j]))) return true;
      if (!hayObjeto) continue;
      if ((partesB[j] && REG_DICHO_DICE_TILDE_RX_.test(partesB[j])) || REG_DICHO_DICE_RX_.some(function (r) { return r.test(p); })) return true;
      if (!f.pregunta && REG_DICHO_ESTADO_RX_.some(function (r) { return r.test(p); })) return true;
    }
  }
  return false;
}

/* Lo que no puede decir el borrador mientras Hola no tiene el registro. Una frase condicional («una vez lo envíes, el
   equipo lo recibe y el edificio queda notificado», la instrucción correcta de la sección 9) no es confirmación. */
var REG_DICHO_CONDICION_RX_ = /\b(una vez|cuando|en cuanto|apenas|al (llenar|completar|enviar|terminar)(lo|la)?|si (lo|la|ya lo|ya la)|once|when you|after you|as soon as|if you)\b/;
var REG_DICHO_CONFIRMA_RX_ = [
  /\b(recibimos|recibi|recibio|recibieron|tenemos|ya tenemos|nos llego|ya nos llego|llego)\s+(tu|su|el|tus|sus)\s+(registro|formulario|form|check ?-?in)\b/,
  /\b(tu|su|el)\s+(registro|formulario|form|check ?-?in)\s+(ya\s+)?(esta|quedo|queda|fue|ha sido)\s+(ya\s+)?(list[oa]|complet[oa]|completad[oa]|recibid[oa]|registrad[oa]|enviad[oa]|llen[oa]|confirmad[oa])\b/,
  /\bel equipo\s+(ya\s+)?(recibe|recibio|tiene|ya tiene)\s+(el|tu|su)\s+(registro|formulario)\b/,
  /\b(el\s+)?edificio\s+(ya\s+)?(queda|quedo|esta|fue|ha sido)\s+(ya\s+)?(notificad|avisad|informad)/,
  /\b(ya\s+)?(avisamos|notificamos|le avisamos|le notificamos|les avisamos)\s+(a\s+)?(al edificio|la recepcion|recepcion|porteria|el edificio)\b/,
  /\b(ya\s+)?(estas|quedaste|esta|quedo|quedaron|estan)\s+(ya\s+)?registrad[oa]s?\b/,
  /\bgracias por\s+(llenar|completar|enviar|mandar|hacer|rellenar)\s+(el|tu|su)\s+(registro|formulario|form|check ?-?in)\b/,
  /\bque bueno que ya\s+((lo|la)\s+)?(llenaste|completaste|enviaste|mandaste|hiciste|tienes|tengas)\b/,
  /\b(ya\s+)?(lo|la)\s+tienes\s+(ya\s+)?list[oa]\b/,
  /\b(we|we've|we have|the team has|team has)\s+(already\s+)?(received|got|have)\s+(your|the)\s+(registration|form|check-?in)\b/,
  /\byour\s+(registration|form|check-?in)\s+(is|was|has been)\s+(already\s+)?(complete|completed|received|done|submitted|all set|ready|confirmed)\b/,
  /\bthanks?( you)? for\s+(completing|filling|submitting|sending)\s+((out|in)\s+)?(the|your)\s+(registration|form|check-?in)\b/,
  /\b(the\s+)?building\s+(has been|was|is|has already been)\s+(already\s+)?(notified|informed)\b/,
  /\byou('re| are)\s+(all\s+)?registered\b/,
  /\bglad you('ve| have)?\s+(already\s+)?(filled|completed|submitted)\b/
];
function registroConfirmado_(texto) {
  var t = regDichoNorm_(texto); if (!t.trim()) return false;
  var frases = regDichoFrases_(t);
  for (var i = 0; i < frases.length; i++) {
    if (REG_DICHO_CONDICION_RX_.test(frases[i].texto)) continue;
    var partes = regDichoPartes_(frases[i].texto);
    for (var j = 0; j < partes.length; j++) {
      if (REG_DICHO_NEG_RX_.test(partes[j])) continue;
      if (REG_DICHO_CONFIRMA_RX_.some(function (r) { return r.test(partes[j]); })) return true;
    }
  }
  return false;
}

/* ¿Hola tiene el registro? Se lee otra vez sin la copia de 5 min de formsOk_ (el huésped pudo enviarlo hace un momento). */
function registroDichoEnHola_(ctx) {
  var cod = String((ctx && ctx.codigo) || '').toUpperCase(); if (!cod) return false;
  try { CacheService.getScriptCache().remove('forms_ok'); } catch (e) {}
  try { return formsOk_().indexOf(cod) >= 0; } catch (e) { return false; }
}

/* null si Alma sigue como siempre; si no, { motivo: 'dice' | 'confirma', nota }. Sin borrador mira lo que dice el
   huésped; con borrador mira lo que iba a salir. Solo para reservas (no WhatsApp sin reserva) con FORM_STATUS=pendiente. */
function registroDichoAplica_(ctx, borrador) {
  ctx = ctx || {};
  if (ctx.sinReserva || ctx.esWA || String(ctx.formStatus || '') !== 'pendiente' || ctx.nivel === 'ROJO') return null;
  var motivo = borrador === undefined ? (registroDiceLleno_(ctx.texto) ? 'dice' : '') : (registroConfirmado_(borrador) ? 'confirma' : '');
  if (!motivo) return null;
  if (registroDichoEnHola_(ctx)) { ctx.formStatus = 'completo'; return null; }
  return { motivo: motivo, nota: REG_DICHO_NOTA_ };
}

/* El caso queda AMARILLO para el equipo, sin texto al huésped. En SOMBRA solo se anota (no se crea la decisión). */
function registroDichoAlEquipo_(ctx, msgId) {
  ctx.nivel = 'AMARILLO';
  ctx.razon = REG_DICHO_NOTA_ + (ctx.razon ? ' (antes: ' + String(ctx.razon).slice(0, 120) + ')' : '');
  if (ctx.modo === 'SOMBRA') return { decision: null };
  var d = null;
  try { d = decisionCrear_(Object.assign({}, ctx, { msgId: msgId || '' }), 'registro', REG_DICHO_NOTA_); } catch (e) { console.error('registroDicho decisionCrear_: ' + e); }
  return { decision: d };
}

/* Cierra el turno en procesarTurno_ (Código.js): al equipo, nada al huésped. borrador = lo que el redactor iba a mandar. */
function registroDichoCerrar_(ctx, lider, marcarTodos, pKey, borrador) {
  registroDichoAlEquipo_(ctx, lider && lider.v ? String(lider.v[C.message_id] || '') : '');
  try { paso_(pKey, 'Dice que ya llenó el registro y Hola no lo tiene · lo pasa al equipo, sin responderle', true); } catch (e) {}
  marcarTodos(ctx.modo === 'SOMBRA' ? 'sombra' : 'borrador', 'AMARILLO · registro no aparece en Hola');
  return log_(ctx, borrador || '', (borrador ? 'RETENIDO (confirmaba un registro que Hola no tiene) · ' : 'AL EQUIPO sin responder · ') + REG_DICHO_NOTA_);
}

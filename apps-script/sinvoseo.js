/* Sin voseo (Juan, 3-dic-2026): Alma habla de tú (playbooks/alma.json, «simple»), pero el modelo a veces se va al voseo
   («¿Te referís…?», «¿qué pensás vos?», «¿Tenés fe?»). Una regla más en el prompt no alcanzaba: aquí el texto que sale
   del agente (agCerrarTurno_) y el que va a un huésped (limpiarSalida_) se pasan a tú con una lista cerrada de palabras
   que solo existen en voseo (con su tilde), así nunca toca palabras normales como «además», «inglés» o «país».
   Prueba con dobles: .github/sin-voseo.js. */
var SIN_VOSEO_FRASES_ = [
  [/\bcon vos\b/gi, 'contigo'], [/\b(a|para|de|por|sin|en|entre) vos\b/gi, '$1 ti'], [/\bvos\b/gi, 'tú']
];
var SIN_VOSEO_PALABRAS_ = {
  'sos': 'eres', 'tenés': 'tienes', 'querés': 'quieres', 'podés': 'puedes', 'sabés': 'sabes', 'creés': 'crees',
  'pensás': 'piensas', 'sentís': 'sientes', 'decís': 'dices', 'referís': 'refieres', 'preferís': 'prefieres',
  'necesitás': 'necesitas', 'hacés': 'haces', 'venís': 'vienes', 'vivís': 'vives', 'entendés': 'entiendes',
  'conocés': 'conoces', 'recordás': 'recuerdas', 'acordás': 'acuerdas', 'contás': 'cuentas', 'buscás': 'buscas',
  'mirás': 'miras', 'hablás': 'hablas', 'llamás': 'llamas', 'pedís': 'pides', 'seguís': 'sigues', 'elegís': 'eliges',
  'escribís': 'escribes', 'tomás': 'tomas', 'usás': 'usas', 'gustás': 'gustas', 'opinás': 'opinas',
  'imaginás': 'imaginas', 'parecés': 'pareces', 'volvés': 'vuelves', 'empezás': 'empiezas', 'dormís': 'duermes',
  'contame': 'cuéntame', 'decime': 'dime', 'mirá': 'mira', 'fijate': 'fíjate', 'avisame': 'avísame', 'escribime': 'escríbeme',
  'llamame': 'llámame', 'pasame': 'pásame', 'mandame': 'mándame', 'vení': 'ven', 'esperá': 'espera', 'probá': 'prueba',
  'pensá': 'piensa', 'tranquilizate': 'tranquilízate', 'acordate': 'acuérdate', 'imaginate': 'imagínate'
};
var SIN_VOSEO_RX_ = new RegExp('(^|[^A-Za-zÁÉÍÓÚáéíóúÑñÜü])(' + Object.keys(SIN_VOSEO_PALABRAS_).join('|') + ')(?=$|[^A-Za-zÁÉÍÓÚáéíóúÑñÜü])', 'gi');
/* Francés o portugués: el texto no se toca. */
var SIN_VOSEO_OTRO_IDIOMA_ = /\b(vous|votre|nous|avec|bonjour|merci|est-ce|você|obrigad[oa]|não)\b/i;
function sinVoseoCaso_(orig, nuevo) { return orig.charAt(0) === orig.charAt(0).toUpperCase() && orig.charAt(0) !== orig.charAt(0).toLowerCase() ? nuevo.charAt(0).toUpperCase() + nuevo.slice(1) : nuevo; }
function sinVoseo_(t) {
  var s = String(t == null ? '' : t);
  if (!s || SIN_VOSEO_OTRO_IDIOMA_.test(s)) return s;   // en francés «vos» es «sus» (vos réservations): no se toca
  SIN_VOSEO_FRASES_.forEach(function (f) {
    s = s.replace(f[0], function (m, g1) { return m === m.toUpperCase() ? m : sinVoseoCaso_(m, f[1].replace('$1', typeof g1 === 'string' ? g1.toLowerCase() : '')); });
  });
  /* En mayúsculas (SOS, siglas) no se toca. */
  return s.replace(SIN_VOSEO_RX_, function (m, antes, w) { return w === w.toUpperCase() ? m : antes + sinVoseoCaso_(w, SIN_VOSEO_PALABRAS_[w.toLowerCase()]); });
}

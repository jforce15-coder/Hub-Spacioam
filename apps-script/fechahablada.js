/* ═══ LA FECHA DE HOY, EN LETRAS (guardia 25-dic-2026, pedido pc1798235319482, #2232) ═══════════════════════════════
   Llamada de Juan por la app (25-dic-2026, 21:44 UTC): pidió la ocupación de hoy y Alma dijo tres veces «hoy es viernes
   quince de diciembre»; Juan la corrigió dos veces y, por la discusión, habló encima de la secretaria y colgó sin el dato.
   Causa: la ficha de la llamada de Juan y del equipo no traía la fecha (solo «HORA: …»), y la voz rápida la recibía en cifras
   («hoy viernes 25 de diciembre») y en inglés («Friday 25 Dec 2026»). Ahora la fecha de hoy y la de mañana van ESCRITAS EN
   LETRAS, en una sola pieza:
   · fechaHablada_('2026-12-25') → «viernes veinticinco de diciembre de dos mil veintiséis» (o sin el año);
   · fechaHoyLinea_() → la línea HOY de la ficha de toda llamada (vozInicio_) y de la voz rápida (vozfluida.js), con la
     regla de no cambiarla.
   Así el modelo de voz no tiene un número que leer mal. Check con dobles: .github/fecha-hablada.js. */
/* Los nombres de días y meses son los de la voz rápida (FLUIDA_DIA_NOMBRE_, FLUIDA_MES_NOMBRE_ en vozfluida.js). */
var FH_UNO_ = ('-uno-dos-tres-cuatro-cinco-seis-siete-ocho-nueve-diez-once-doce-trece-catorce-quince-dieciséis-diecisiete-dieciocho-' +
  'diecinueve-veinte-veintiuno-veintidós-veintitrés-veinticuatro-veinticinco-veintiséis-veintisiete-veintiocho-veintinueve').split('-'),
  FH_DECENA_ = '---treinta-cuarenta-cincuenta-sesenta-setenta-ochenta-noventa'.split('-');
/* 1 a 99 en letras (entero). */
function fhNumero_(n) {
  return n < 30 ? FH_UNO_[n] : FH_DECENA_[Math.floor(n / 10)] + (n % 10 ? ' y ' + FH_UNO_[n % 10] : '');
}
/* 'yyyy-MM-dd' → «viernes veinticinco de diciembre de dos mil veintiséis»; o.sinAnio quita el año. '' si no tiene esa forma.
   El día 1 es «primero», como se dice en Guatemala. Solo años de 2000 a 2099. */
function fechaHablada_(ymd, o) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || '')); if (!m) return '';
  var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  var dia = +m[3] === 1 ? 'primero' : fhNumero_(+m[3]), a = +m[1] - 2000;
  var txt = FLUIDA_DIA_NOMBRE_[d.getUTCDay()] + ' ' + dia + ' de ' + FLUIDA_MES_NOMBRE_[d.getUTCMonth()];
  if (o && o.sinAnio) return txt;
  return txt + ' de dos mil' + (a ? ' ' + fhNumero_(a) : '');
}
/* La línea HOY para la ficha de una llamada (hora de Guatemala). '' si falla. */
function fechaHoyLinea_() {
  try {
    var t = ahora_(), hoy = Utilities.formatDate(t, CFG.TZ, 'yyyy-MM-dd'),
      man = Utilities.formatDate(new Date(t.getTime() + 24 * 3600000), CFG.TZ, 'yyyy-MM-dd'), f = fechaHablada_(hoy);
    if (!f) return '';
    return 'HOY ES ' + f + ' (hora de Guatemala); mañana es ' + fechaHablada_(man, { sinAnio: true }) + '. Dila tal cual.';
  } catch (e) { return ''; }
}

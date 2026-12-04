/* ═══ LA HORA QUE LEE ALMA (4-dic-2026) ═══════════════════════════════════════════════════════════════════════════
   Caso: un huésped escribió por Airbnb a las 17:50 UTC (11:50 en Guatemala) y Alma, en Modo calle, le dijo a Juan
   «le escribió a las 5:50 p.m.». ver_conversacion le pasaba «2026-12-04 17:50»: la hora UTC de Hospitable recortada,
   sin zona, que el modelo lee como hora local.
   Por eso toda hora que llega al modelo (un prompt o el resultado de una herramienta) pasa por horaParaAlma_: la hora
   local con su zona escrita, «vie 4 dic, 11:50 a.m. hora de Guatemala». Las propiedades están en Guatemala (CFG.TZ);
   quien conozca otra zona la pasa como segundo argumento. Nunca String(x.created).slice(0, 16) ni la hora ISO cruda en
   un texto para el modelo: la revisión «hora-cruda» de .github/correcciones.js lo detiene.
   Acepta un texto ISO (con Z o con desfase), una fecha de la hoja (Date) o milisegundos. Un texto sin zona se lee como
   hora de Guatemala (la del proyecto). Vacío → ''. */
var HORA_ALMA_DIAS_ = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
var HORA_ALMA_MESES_ = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function horaParaAlma_(v, zona) {
  if (v === null || v === undefined || v === '') return '';
  var ms = v instanceof Date ? v.getTime() : typeof v === 'number' ? v : Date.parse(String(v).trim());
  if (isNaN(ms)) return String(v);
  var tz = zona || CFG.TZ, d = new Date(ms);
  var p = Utilities.formatDate(d, tz, 'yyyy|M|d|H|mm').split('|'), anio = Number(p[0]), mes = Number(p[1]), dia = Number(p[2]), h = Number(p[3]);
  var hoyAnio = Number(Utilities.formatDate(new Date(), tz, 'yyyy').split('|')[0]);
  var semana = HORA_ALMA_DIAS_[new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay()];
  var nombre = typeof calendarioZonaNombre_ === 'function' ? calendarioZonaNombre_(tz) : tz === 'America/Guatemala' ? 'hora de Guatemala' : 'hora de ' + tz;
  return semana + ' ' + dia + ' ' + HORA_ALMA_MESES_[mes - 1] + (anio !== hoyAnio ? ' ' + anio : '') + ', ' +
    (h % 12 || 12) + ':' + p[4] + (h < 12 ? ' a.m. ' : ' p.m. ') + nombre;
}

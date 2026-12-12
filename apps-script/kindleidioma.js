/* ═══ KINDLE · EL IDIOMA DE CADA KINDLE (Juan, 9-dic-2026, specs/2026-12-09-kindle-ingles) ═════════════════════════════
   Juan: «que el idioma del tablero para el Kindle de Christine sea en inglés» (eligió A: todo, menú, pantallas, Lectura y
   configuración en el celular) y «se debe poder cambiar en la configuración del tablero».
   · El idioma es de la LLAVE (cada Kindle), no del perfil: d.idioma en KINDLE_PANTALLAS, «es» (de siempre) o «en». Lo
     cambia el Kindle desde Ajustes del tablero (POST /accion {accion: idioma, i}) y kpfPerfil_ lo devuelve como pf.idioma.
   · UN solo lugar traduce: kiT_(idioma o pf, 'texto en español', vars). El texto en español es la clave de KI_EN_; si no
     hay inglés, sale el español (nunca vacío). {nombre} en el texto se cambia por vars.nombre en los dos idiomas.
     El check .github/kindle-idioma.js revisa que cada kiT_ con un texto escrito tenga su inglés en KI_EN_.
   · Fechas: kiFecha_(idioma, fecha, 'dia' | 'larga') con los nombres de días y meses de cada idioma.
   Nombres con ki. */
var KI_IDIOMAS_ = ['es', 'en'];

/* El idioma de una llave guardada (o de un pf de kpfPerfil_): «en» o «es». */
function kiIdioma_(d) {
  var i = d && (d.idioma != null ? d.idioma : null);
  return KI_IDIOMAS_.indexOf(String(i)) >= 0 ? String(i) : 'es';
}

/* Español → inglés de lo común (el idioma y sus avisos). Lo de cada parte va en su diccionario (kiDic_). */
var KI_EN_ = {
  'Listo: el tablero queda en español.': 'Done: the dashboard is now in English.',
  'Ese idioma no existe: español o inglés.': 'That language does not exist: Spanish or English.'
};

/* Cada parte trae su diccionario en su propio archivo (sin pisarse): KI_EN_VISTAS_ (las pantallas del Kindle),
   KI_EN_LECTURA_ (la Lectura) y KI_EN_CELULAR_ (la configuración en el celular). kiDic_ los junta una vez. */
function kiDic_() {
  if (kiDic_.c) return kiDic_.c;
  var d = {}, partes = [KI_EN_,
    typeof KI_EN_VISTAS_ !== 'undefined' ? KI_EN_VISTAS_ : null,
    typeof KI_EN_LECTURA_ !== 'undefined' ? KI_EN_LECTURA_ : null,
    typeof KI_EN_CELULAR_ !== 'undefined' ? KI_EN_CELULAR_ : null];
  partes.forEach(function (p) { if (p) Object.keys(p).forEach(function (k) { d[k] = p[k]; }); });
  kiDic_.c = d;
  return d;
}

/* El texto en el idioma pedido. idioma: «es», «en», una llave o un pf. vars: { nombre: valor } para {nombre}. */
function kiT_(idioma, es, vars) {
  var i = typeof idioma === 'string' ? idioma : kiIdioma_(idioma);
  var t = String(es == null ? '' : es), dic = i === 'en' ? kiDic_() : null;
  if (dic && Object.prototype.hasOwnProperty.call(dic, t)) t = dic[t];
  if (vars) t = t.replace(/\{(\w+)\}/g, function (m, k) { return Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m; });
  return t;
}

var KI_DIAS_ = { es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
var KI_MESES_ = { es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
/* Una fecha en palabras (los números ya en la zona que corresponda: dia = 0-6, d = día del mes, m = 0-11).
   'dia' → «martes 9» / «Tuesday 9»; 'larga' → «martes 9 de diciembre» / «Tuesday, December 9»; 'mes' → «diciembre» / «December». */
function kiFecha_(idioma, f, forma) {
  var i = kiIdioma_({ idioma: typeof idioma === 'string' ? idioma : kiIdioma_(idioma) });
  var dia = KI_DIAS_[i][f.dia], mes = KI_MESES_[i][f.m];
  if (forma === 'mes') return mes;
  if (forma === 'dia') return dia + ' ' + f.d;
  return i === 'en' ? dia + ', ' + mes + ' ' + f.d : dia + ' ' + f.d + ' de ' + mes;
}

/* Cambia el idioma de una llave (por su id) → la llave guardada o null. */
function kiCambiar_(id, idioma) {
  if (KI_IDIOMAS_.indexOf(String(idioma)) < 0) return null;
  var l = kpPantallas_(), d = l.filter(function (x) { return x.id === id && !x.revocado; })[0];
  if (!d) return null;
  if (d.idioma !== idioma) { d.idioma = String(idioma); kpGuardar_(KP_PROP_, l); }
  return d;
}

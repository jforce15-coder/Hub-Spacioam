/* ── Sitio seguro (Find by ALMA; Juan, 17-dic-2026: «siempre navegamos en ambientes seguros, y si vamos a ir a páginas no
   seguras, pedimos la autorización especial del usuario para seguir y le hacemos ver los riesgos») ──
   Decisión 097 (docs/decisiones/097-sitio-no-seguro-pide-permiso.md)
   UNA sola función decide si un sitio es seguro: sitioSeguro_(url). La usan la pestaña de agente de Los 4 (sesiones.js,
   sesEncolar_: un «abrir» a un sitio no seguro se niega si Juan no dio su sí para ese sitio) y el Plan del trámite
   (tramiteplan.js: la fuente de cada paso). En la app la misma regla vive en alma-app Alma/SitioSeguroReglas.swift, con
   los mismos casos de prueba (.github/navegacion-ideal.js y Pruebas/NavegacionIdeal).
   Niveles: «oficial» (un dominio del gobierno o autorizado por él) · «confiable» (https y sin señales de riesgo) ·
   «no_seguro» (alguna señal: sin https, una IP, letras disfrazadas, se hace pasar por el gobierno, una terminación que
   usan las estafas). Sin red: no consulta listas de sitios peligrosos (eso es niebla, specs/2026-12-17-navegacion-ideal). */

/* Terminaciones del gobierno: la penúltima o la última parte del dominio (sede.seg-social.gob.es, irs.gov, gov.uk,
   service-public.gouv.fr). Igual que NavegadorVozReglas.oficial de la app. */
var SITIO_GOB_ = ['gob', 'gov', 'gouv', 'govt', 'go', 'gub', 'admin'];
/* Sitios oficiales que no terminan en .gob (Juan, 17-dic-2026: «las páginas oficiales del gobierno como principal, o las
   autorizadas por el gobierno para ese trámite»). Lista corta y fija; quién la amplía es una pregunta abierta. */
var SITIO_OFICIALES_ = ['europa.eu', 'agenciatributaria.es', 'seg-social.es', 'boe.es', 'sepe.es', 'dgt.es', '060.es', 'policia.es'];
var SITIO_AUTORIZADOS_ = { 'cervantes.es': 'el examen DELE y CCSE de la nacionalidad española' };
/* Terminaciones que casi solo usan las estafas (baratas o que se confunden con un archivo). */
var SITIO_TLD_RIESGO_ = ['zip', 'mov', 'top', 'xyz', 'click', 'gq', 'tk', 'ml', 'cf', 'ga', 'work', 'loan', 'rest', 'country', 'kim', 'cam', 'buzz', 'icu'];
/* Palabras de gobierno: en un dominio que no es oficial, se hace pasar por uno. */
var SITIO_PARECE_GOB_ = ['gob', 'gobierno', 'gov', 'hacienda', 'tributaria', 'segsocial', 'seguridadsocial', 'extranjeria', 'mjusticia',
  'migracion', 'renap', 'pasaporte', 'pasaportes', 'nacionalidad', 'policia'];

/* El sitio de una dirección, en minúsculas y sin «www.»; '' si no tiene. */
function sitioHost_(url) {
  var m = String(url || '').trim().match(/^([a-z][a-z0-9+.-]*):\/\/([^\/?#]*)/i);
  if (!m) return '';
  var h = m[2].replace(/^[^@]*@/, '').replace(/:\d+$/, '').replace(/^\[|\]$/g, '').toLowerCase();
  return h.replace(/^www\./, '');
}
/* ¿El dominio es oficial (del gobierno) o autorizado por él? → '' · 'oficial' · 'autorizado' */
function sitioOficial_(host) {
  var h = String(host || '').toLowerCase().replace(/^www\./, ''), p = h.split('.');
  if (p.length < 2) return '';
  var es = function (d) { return h === d || h.slice(-(d.length + 1)) === '.' + d; };
  if (SITIO_GOB_.indexOf(p[p.length - 1]) >= 0 || SITIO_GOB_.indexOf(p[p.length - 2]) >= 0) return 'oficial';
  for (var i = 0; i < SITIO_OFICIALES_.length; i++) if (es(SITIO_OFICIALES_[i])) return 'oficial';
  for (var k in SITIO_AUTORIZADOS_) if (es(k)) return 'autorizado';
  return '';
}
/* LA regla. → { sitio, nivel: 'oficial'|'confiable'|'no_seguro', oficial: ''|'oficial'|'autorizado', para: '', riesgos: [frases simples] } */
function sitioSeguro_(url) {
  var u = String(url || '').trim(), sitio = sitioHost_(u), riesgos = [];
  var esquema = (u.match(/^([a-z][a-z0-9+.-]*):/i) || [])[1];
  esquema = esquema ? esquema.toLowerCase() : '';
  if (!sitio) return { sitio: '', nivel: 'no_seguro', oficial: '', para: '', riesgos: ['No es una dirección web.'] };
  if (esquema !== 'https') riesgos.push('No tiene candado (https): lo que escribas viaja sin protección y alguien en la red lo puede leer.');
  if (/^[^\/?#]*:\/\/[^\/?#]*@/.test(u)) riesgos.push('La dirección esconde otro sitio antes de la @: es un truco para engañar.');
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(sitio) || sitio.indexOf(':') >= 0) riesgos.push('Es un número (una IP), no un nombre: los sitios serios no se ven así.');
  if (/(^|\.)xn--/.test(sitio)) riesgos.push('Tiene letras disfrazadas: puede imitar el nombre de otro sitio.');
  var partes = sitio.split('.'), tld = partes[partes.length - 1], of = sitioOficial_(sitio);
  if (SITIO_TLD_RIESGO_.indexOf(tld) >= 0) riesgos.push('Termina en .' + tld + ', que usan mucho las estafas.');
  if (partes.length > 5) riesgos.push('Tiene demasiadas partes en el nombre: así se esconden los sitios falsos.');
  if (!of) {
    var palabras = [];
    partes.forEach(function (l) { palabras.push(l, l.replace(/-/g, '')); palabras = palabras.concat(l.split('-')); });
    if (palabras.some(function (w) { return SITIO_PARECE_GOB_.indexOf(w) >= 0; })) riesgos.push('Se parece a un sitio del gobierno, pero no lo es: puede cobrarte de más o robar tus datos.');
  }
  var nivel = riesgos.length ? 'no_seguro' : of ? 'oficial' : 'confiable';
  return { sitio: sitio, nivel: nivel, oficial: riesgos.length ? '' : of, para: of === 'autorizado' ? sitioAutorizadoPara_(sitio) : '', riesgos: riesgos };
}
function sitioAutorizadoPara_(host) {
  for (var k in SITIO_AUTORIZADOS_) if (host === k || host.slice(-(k.length + 1)) === '.' + k) return SITIO_AUTORIZADOS_[k];
  return '';
}
/* La frase para pedir el sí de Juan (lo que ve en «¿Sigo?»): el sitio y sus riesgos, en simple. */
function sitioPermisoTexto_(s) {
  return 'Abrir ' + s.sitio + ', que no es seguro: ' + s.riesgos.join(' ') + ' No escribas ahí contraseñas, tarjetas ni datos personales.';
}

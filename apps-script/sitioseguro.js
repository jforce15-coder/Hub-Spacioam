/* ── Sitio seguro (Find by ALMA; Juan, 17-dic-2026: «siempre navegamos en ambientes seguros, y si vamos a ir a páginas no
   seguras, pedimos la autorización especial del usuario para seguir y le hacemos ver los riesgos») ──
   Decisión 097 (docs/decisiones/097-sitio-no-seguro-pide-permiso.md)
   UNA sola función decide si un sitio es seguro: sitioSeguro_(url). La usan la pestaña de agente de Los 4 (sesiones.js,
   sesEncolar_: un «abrir» a un sitio no seguro se niega si Juan no dio su sí para ese sitio) y el Plan del trámite
   (tramiteplan.js: la fuente de cada paso). En la app la misma regla vive en alma-app Alma/SitioSeguroReglas.swift, con
   los mismos casos de prueba (.github/navegacion-ideal.js y Pruebas/NavegacionIdeal).
   Niveles: «oficial» (un dominio del gobierno o autorizado por él) · «confiable» (https y sin señales de riesgo) ·
   «no_seguro» (alguna señal: sin https, una IP, letras disfrazadas, se hace pasar por el gobierno, una terminación que
   usan las estafas). sitioSeguro_ no usa la red; sitioSeguroRed_ (abajo) le suma la lista de sitios peligrosos de Google y es
   la que usa la pestaña de agente. Decisión 180 (docs/decisiones/180-lista-de-sitios-peligrosos.md) */

/* Terminaciones del gobierno: la penúltima o la última parte del dominio (sede.seg-social.gob.es, irs.gov, gov.uk,
   service-public.gouv.fr). Igual que NavegadorVozReglas.oficial de la app. */
var SITIO_GOB_ = ['gob', 'gov', 'gouv', 'govt', 'go', 'gub', 'admin'];
/* Sitios oficiales que no terminan en .gob (Juan, 17-dic-2026: «las páginas oficiales del gobierno como principal, o las
   autorizadas por el gobierno para ese trámite»). Lista corta y fija; la que crece sola es SITIO_EXTRA_PROP_ (Decisión 180). */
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
  var ex = sitioOficialesExtra_();
  for (var j = 0; j < ex.length; j++) if (es(ex[j].s)) return 'oficial';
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

/* ── La lista de afuera y la lista que crece (Juan, 20-dic-2026, P2 del spec 2026-12-17-navegacion-ideal: «A · Google Safe
   Browsing y lista corta que crece»). Decisión 180 (docs/decisiones/180-lista-de-sitios-peligrosos.md)
   - Sitios peligrosos: Google Safe Browsing (Lookup API v4) con la llave GOOGLE_SAFE_BROWSING_KEY (Ajustes → Llaves).
     Sin llave o si Google no contesta, quedan solo las reglas de sitioSeguro_ (como antes): nunca se frena a Los 4 por la red.
   - Lista que crece: cuando Los 4 hallan la página oficial de un trámite (el Plan del trámite) y ese sitio es https, sin
     señales de riesgo y Google lo revisó limpio, entra a SITIO_EXTRA_PROP_ y desde ahí cuenta como «oficial». Nunca entra
     uno que se parece al gobierno sin serlo (ya es no seguro) ni uno sin revisar en Google (sin llave no se aprende nada).
     El principal la ve y quita uno en la app (cuatroApi_ con sitios_oficiales / quitar_oficial). */
var SITIO_LISTA_LLAVE_ = 'GOOGLE_SAFE_BROWSING_KEY';
var SITIO_EXTRA_PROP_ = 'SITIO_OFICIALES_EXTRA';   // [{ s: sitio, t: ms, de: 'plan' }]
var SITIO_EXTRA_MAX_ = 200;
var SITIO_EXTRA_MEMO_ = null;   // una lectura por ejecución
var SITIO_PELIGRO_FRASE_ = {
  SOCIAL_ENGINEERING: 'Google lo tiene en su lista de sitios peligrosos: es una estafa que imita a otro sitio para robar tus datos.',
  MALWARE: 'Google lo tiene en su lista de sitios peligrosos: puede meter virus en el aparato.',
  UNWANTED_SOFTWARE: 'Google lo tiene en su lista de sitios peligrosos: instala programas que no pediste.',
  POTENTIALLY_HARMFUL_APPLICATION: 'Google lo tiene en su lista de sitios peligrosos: ofrece apps dañinas.'
};

function sitioOficialesExtra_() {
  if (SITIO_EXTRA_MEMO_) return SITIO_EXTRA_MEMO_;
  var l = [];
  try { l = JSON.parse(PropertiesService.getScriptProperties().getProperty(SITIO_EXTRA_PROP_) || '[]') || []; } catch (e) { l = []; }
  SITIO_EXTRA_MEMO_ = Array.isArray(l) ? l.filter(function (x) { return x && typeof x.s === 'string' && x.s.indexOf('.') > 0; }) : [];
  return SITIO_EXTRA_MEMO_;
}
function sitioExtraGuardar_(l) {
  SITIO_EXTRA_MEMO_ = l.slice(-SITIO_EXTRA_MAX_);
  PropertiesService.getScriptProperties().setProperty(SITIO_EXTRA_PROP_, JSON.stringify(SITIO_EXTRA_MEMO_));
}

/* ¿Google tiene esta dirección en su lista de sitios peligrosos? → { revisado: bool, peligro: ''|'SOCIAL_ENGINEERING'|… }
   Guarda la respuesta 30 min (limpio) o 6 h (peligroso) para no gastar el cupo. Sin llave o con error: revisado false.
   soloGuardado: solo lo que ya está guardado, sin internet (dentro de un candado: se pregunta antes, con sitioPrevio_). */
function sitioPeligroso_(url, soloGuardado) {
  var u = String(url || '').trim().slice(0, 2000);
  if (!/^https?:\/\//i.test(u) || typeof uf_ !== 'function') return { revisado: false, peligro: '' };
  var llave = typeof llave_ === 'function' ? llave_(SITIO_LISTA_LLAVE_) : '';
  if (!llave) return { revisado: false, peligro: '' };
  var c = CacheService.getScriptCache(), k = 'sgsb_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, u));
  var g = c.get(k); if (g != null) return { revisado: true, peligro: g === '-' ? '' : g };
  if (soloGuardado) return { revisado: false, peligro: '' };
  try {
    /* La llave va en la cabecera, no en la dirección: así un error que repite la dirección nunca la muestra. */
    var r = uf_('https://safebrowsing.googleapis.com/v4/threatMatches:find', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'X-Goog-Api-Key': llave },
      payload: JSON.stringify({ client: { clientId: 'spacioam-hub', clientVersion: '1.0' }, threatInfo: {
        threatTypes: Object.keys(SITIO_PELIGRO_FRASE_), platformTypes: ['ANY_PLATFORM'], threatEntryTypes: ['URL'], threatEntries: [{ url: u }] } }) });
    if (r.getResponseCode() !== 200) { console.error('Safe Browsing respondió ' + r.getResponseCode()); return { revisado: false, peligro: '' }; }
    var m = (JSON.parse(r.getContentText() || '{}').matches || [])[0], peligro = m ? String(m.threatType || 'MALWARE') : '';
    c.put(k, peligro || '-', peligro ? 21600 : 1800);
    return { revisado: true, peligro: peligro };
  } catch (e) { console.error('Safe Browsing no contestó: ' + String(e && e.message || e).split(llave).join('…').slice(0, 160)); return { revisado: false, peligro: '' }; }
}

/* LA regla con la lista de afuera: sitioSeguro_ + Google. Un sitio en la lista de Google es «no seguro» aunque sea
   oficial, y su primer riesgo lo dice. Agrega lista: 'peligroso' | 'limpio' | 'sin_revisar'. */
function sitioSeguroRed_(url, soloGuardado) {
  var s = sitioSeguro_(url);
  if (!s.sitio) { s.lista = 'sin_revisar'; return s; }
  var p = sitioPeligroso_(url, soloGuardado);
  s.lista = !p.revisado ? 'sin_revisar' : p.peligro ? 'peligroso' : 'limpio';
  if (p.peligro) {
    s.riesgos.unshift(SITIO_PELIGRO_FRASE_[p.peligro] || SITIO_PELIGRO_FRASE_.MALWARE);
    s.nivel = 'no_seguro'; s.oficial = ''; s.para = '';
  }
  return s;
}

/* Antes del candado de la pestaña de agente: pregunta a Google por la dirección de un paso «abrir» o «descargar» (o la de
   un permiso), para que adentro sitioSeguroRed_(url, true) la lea guardada sin internet. */
function sitioPrevio_(paso) {
  var u = paso && (paso.accion === 'abrir' || paso.accion === 'descargar') ? (paso.datos || {}).url : paso && paso.sitio;
  if (u) sitioPeligroso_(u);
}

/* Los 4 hallaron la página oficial de un trámite: si es https, sin riesgos y Google la revisó limpia, entra a la lista
   que crece. → el juicio (sitioSeguroRed_) con nivel 'oficial' si ya lo era o si entró; aprendido: true si entró ahora. */
function sitioOficialAprender_(host, de) {
  var h = String(host || '').trim().replace(/^https?:\/\//i, '').split(/[\/?#]/)[0].toLowerCase().replace(/^www\./, '');
  var s = sitioSeguroRed_('https://' + h + '/');
  if (s.nivel !== 'confiable' || s.lista !== 'limpio' || s.sitio.split('.').length < 2) return s;
  var l = sitioOficialesExtra_().slice();
  if (!l.some(function (x) { return x.s === s.sitio; })) {
    l.push({ s: s.sitio, t: Date.now(), de: String(de || 'plan').slice(0, 20) });
    sitioExtraGuardar_(l);
    s.aprendido = true;
  }
  s.nivel = 'oficial'; s.oficial = 'oficial';
  return s;
}
/* La lista que crece, para la app (el principal): [{ sitio, desde, de }] · quitar uno: → { ok, quitado } */
function sitioOficialesVer_() {
  return sitioOficialesExtra_().map(function (x) {
    return { sitio: x.s, desde: x.t && typeof llaveFecha_ === 'function' ? llaveFecha_(x.t) : '', de: x.de || '' };
  });
}
function sitioOficialQuitar_(host) {
  var h = String(host || '').trim().toLowerCase().replace(/^www\./, ''), l = sitioOficialesExtra_();
  var r = l.filter(function (x) { return x.s !== h; });
  if (r.length === l.length) return { ok: false, error: 'Ese sitio no está en la lista que crece.' };
  sitioExtraGuardar_(r);
  return { ok: true, quitado: h, lista: sitioOficialesVer_() };
}

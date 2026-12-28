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
  /* La lista que crece cuenta solo con el sitio exacto (nunca sus subdominios) y como «aprendido»: no apaga la señal de
     «se parece al gobierno» (Decisión 180). */
  var ex = sitioOficialesExtra_();
  for (var j = 0; j < ex.length; j++) if (h === ex[j].s) return 'aprendido';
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
  if (!of || of === 'aprendido') {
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

/* ── La lista de afuera y la lista que crece (Juan, 20-dic-2026, P2 del spec 2026-12-17-navegacion-ideal: «A», la lista
   de Google y la lista corta que crece). Decisión 180 (docs/decisiones/180-lista-de-sitios-peligrosos.md)
   - Sitios peligrosos: Google Web Risk (uris:search) con la llave GOOGLE_WEB_RISK_KEY (Ajustes → Llaves). Es la misma lista
     de Safe Browsing, pero la que Google da a las empresas: Safe Browsing es solo para uso no comercial.
     Sin llave o si Google no contesta, quedan solo las reglas de sitioSeguro_ (como antes): nunca se frena a Los 4 por la red.
   - Lista que crece: el Plan del trámite propone la página oficial que hallaron Los 4 (sitioOficialCandidato_: https,
     sin señales de riesgo, limpia en Google y que no es un alojamiento compartido), el plan se lo dice a Juan con su nombre y
     entra a SITIO_EXTRA_PROP_ solo cuando él aprueba ESE plan con «Empezar» y el paso sigue ahí (sitioOficialAprender_). Cuenta como oficial solo el sitio exacto, y la señal de
     «se parece al gobierno» sigue valiendo. Sin llave no se aprende nada. El principal la ve y quita uno en la app
     (cuatroApi_ con sitios_oficiales / quitar_oficial); uno que quitó no vuelve a entrar solo. */
var SITIO_LISTA_LLAVE_ = 'GOOGLE_WEB_RISK_KEY';
var SITIO_TOPE_6H_ = 750;   // consultas a Google cada 6 h: 3,000 al día, 93,000 en un mes de 31, bajo las 100,000 gratis
var SITIO_EXTRA_PROP_ = 'SITIO_OFICIALES_EXTRA';   // { l: [{ s: sitio, t: ms, de: 'plan' }], q: [sitios que Juan quitó] }
var SITIO_EXTRA_MAX_ = 80;   // ~60 bytes cada uno: cabe holgado en los 9 KB de una propiedad, con los quitados
var SITIO_QUITADOS_MAX_ = 40;
/* Alojamientos compartidos y plataformas: cualquiera publica ahí, así que nunca son «oficiales» por sí solos. */
var SITIO_COMPARTIDOS_ = ['github.io', 'gitlab.io', 'blogspot.com', 'google.com', 'goo.gl', 'netlify.app', 'pages.dev', 'workers.dev',
  'r2.dev', 'web.app', 'firebaseapp.com', 'appspot.com', 'vercel.app', 'herokuapp.com', 'onrender.com', 'fly.dev', 'glitch.me',
  'azurewebsites.net', 'cloudfront.net', 'amazonaws.com', 'wordpress.com', 'wixsite.com', 'wix.com', 'weebly.com', 'squarespace.com',
  'webflow.io', 'framer.website', 'carrd.co', 'notion.site', 'canva.site', 'godaddysites.com', '000webhostapp.com', 'medium.com',
  'substack.com', 'facebook.com', 'instagram.com', 'youtube.com', 'wikipedia.org', 'linktr.ee', 'bit.ly', 'forms.gle', 'typeform.com',
  'blogspot.com.es', 'netlify.com', 'duckdns.org', 'neocities.org', 'surge.sh', 'replit.app', 'ngrok-free.app', 'myshopify.com', 'surveymonkey.com', 't.co'];
var SITIO_EXTRA_MEMO_ = null;   // una lectura por ejecución
var SITIO_PELIGRO_FRASE_ = {
  SOCIAL_ENGINEERING: 'Google lo tiene en su lista de sitios peligrosos: es una estafa que imita a otro sitio para robar tus datos.',
  MALWARE: 'Google lo tiene en su lista de sitios peligrosos: puede meter virus en el aparato.',
  UNWANTED_SOFTWARE: 'Google lo tiene en su lista de sitios peligrosos: instala programas que no pediste.'
};

function sitioExtraLeer_() {
  var o = null;
  try { o = JSON.parse(PropertiesService.getScriptProperties().getProperty(SITIO_EXTRA_PROP_) || 'null'); } catch (e) { o = null; }
  o = o && typeof o === 'object' ? o : {};
  return { l: (Array.isArray(o.l) ? o.l : []).filter(function (x) { return x && typeof x.s === 'string' && x.s.indexOf('.') > 0; }),
    q: (Array.isArray(o.q) ? o.q : []).filter(function (x) { return typeof x === 'string'; }) };
}
function sitioOficialesExtra_() {
  if (!SITIO_EXTRA_MEMO_) SITIO_EXTRA_MEMO_ = sitioExtraLeer_();
  return SITIO_EXTRA_MEMO_.l;
}
/* Cambiar la lista: bajo un candado corto, sin internet adentro, releyendo la propiedad. fn(o) cambia o y devuelve el resultado. */
function sitioExtraCambiar_(fn) {
  var hacer = function () {
    var o = sitioExtraLeer_(), r = fn(o);
    o.l = o.l.slice(-SITIO_EXTRA_MAX_); o.q = o.q.slice(-SITIO_QUITADOS_MAX_);
    try { PropertiesService.getScriptProperties().setProperty(SITIO_EXTRA_PROP_, JSON.stringify(o)); }
    catch (e) { console.error('No pude guardar la lista de sitios oficiales: ' + e); return { ok: false, error: 'No pude guardar la lista ahora.' }; }
    SITIO_EXTRA_MEMO_ = o;
    return r;
  };
  return typeof conCandado_ === 'function' ? conCandado_(hacer, { espera: 5000 }) : hacer();
}
/* El sitio de lo que llegue (dirección, dominio o con www), en minúsculas y con un largo sano; '' si no sirve. */
function sitioLimpio_(host) {
  var h = String(host || '').trim().replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').split(/[\/?#]/)[0].replace(/^[^@]*@/, '').replace(/:\d+$/, '').toLowerCase().replace(/^www\./, '');
  return h.length > 253 || !/^[a-z0-9.-]+\.[a-z0-9-]+$/.test(h) ? '' : h;
}
function sitioCompartido_(h) {
  return SITIO_COMPARTIDOS_.some(function (d) { return h === d || h.slice(-(d.length + 1)) === '.' + d; });
}

/* Lo que se le pregunta a Google: el sitio y solo la parte pública de la ruta. La ruta se corta en el primer tramo que no
   sea una palabra simple (SITIO_TRAMO_RE_) o que nombre algo de una persona (SITIO_TRAMO_CORTA_): ni ese tramo ni lo que
   sigue se mandan. Decisión 180 (docs/decisiones/180-lista-de-sitios-peligrosos.md) */
var SITIO_TRAMO_RE_ = /^[a-z][a-z._-]{0,29}$/;
var SITIO_TRAMO_CORTA_ = ['reset', 'invite', 'invitation', 'invitacion', 'verify', 'verificar', 'confirm', 'confirmar', 'confirmacion', 'token', 'magic',
  'activate', 'activar', 'code', 'codigo', 'password', 'clave', 'auth', 'session', 'sesion', 'share', 'compartir', 'account', 'cuenta', 'perfil', 'profile',
  'profiles', 'user', 'users', 'usuario', 'usuarios', 'guest', 'huesped', 'reserva', 'reservas', 'reservation', 'reservations', 'booking', 'bookings'];
function sitioPregunta_(url) {
  var m = /^(https?):\/\/([^\/?#\s]+)([^?#\s]*)/i.exec(String(url || '').trim());
  var h = m ? m[2].replace(/^.*@/, '').split(/[;%\\,&=]/)[0].toLowerCase() : '';
  if (!h) return '';
  var tramos = m[3].split('/').slice(1), ruta = '/';
  for (var i = 0; i < tramos.length; i++) {
    var t = tramos[i];
    if (!SITIO_TRAMO_RE_.test(t) || t.split(/[._-]/).some(function (w) { return SITIO_TRAMO_CORTA_.indexOf(w) >= 0; })) break;
    ruta += t + (i < tramos.length - 1 ? '/' : '');
  }
  return (m[1].toLowerCase() + '://' + h + ruta).slice(0, 1500);
}
/* ¿Cabe otra consulta en estas 6 h? Pasado el tope no se pregunta más y quedan las reglas: la lista casi nunca cobra
   (al crear la llave se le pone además un tope a su cuota en Google Cloud). */
function sitioCabe_(c) {
  var k = 'sgtope_' + Math.floor(Date.now() / 21600000), n = Number(c.get(k)) || 0;
  if (n > SITIO_TOPE_6H_) return false;
  c.put(k, String(n + 1), 21600);
  if (n === SITIO_TOPE_6H_) { console.error('Web Risk: tope de consultas de estas 6 h; quedan las reglas.'); return false; }   // una vez
  return true;
}
/* ¿Google tiene esta dirección en su lista de sitios peligrosos? → { revisado: bool, peligro: ''|'SOCIAL_ENGINEERING'|… }
   Guarda la respuesta 30 min (limpio) o hasta que Google diga, máximo 6 h (peligroso). Sin llave, sin cupo o con error:
   revisado false. soloGuardado: solo lo que ya está guardado, sin internet (dentro de un candado: se pregunta antes, con
   sitioPrevio_). */
function sitioPeligroso_(url, soloGuardado) {
  var u = sitioPregunta_(url), nada = { revisado: false, peligro: '' };
  if (!u || typeof uf_ !== 'function') return nada;
  var llave = typeof llave_ === 'function' ? llave_(SITIO_LISTA_LLAVE_) : '';
  if (!llave) return nada;
  var c = CacheService.getScriptCache(), k = 'sgwr_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, u));
  var g = c.get(k); if (g != null) return { revisado: true, peligro: g === '-' ? '' : g };
  if (soloGuardado) return nada;
  if (!sitioCabe_(c)) return nada;
  try {
    var r = uf_('https://webrisk.googleapis.com/v1/uris:search?' + Object.keys(SITIO_PELIGRO_FRASE_).map(function (x) { return 'threatTypes=' + x; }).join('&') + '&uri=' + encodeURIComponent(u),
      { muteHttpExceptions: true, headers: { 'X-Goog-Api-Key': llave } });   // la llave, en la cabecera: nunca en la dirección
    if (r.getResponseCode() !== 200) { console.error('Web Risk respondió ' + r.getResponseCode()); return nada; }
    var a = JSON.parse(r.getContentText() || '{}').threat, tipos = a ? [].concat(a.threatTypes || []) : [];
    var peligro = a ? String(tipos[0] || 'MALWARE') : '', hasta = a ? Math.floor((Date.parse(a.expireTime) - Date.now()) / 1000) : 0;
    /* Google pide no guardar un peligro más allá de su expireTime. */
    c.put(k, peligro || '-', peligro ? Math.max(60, Math.min(21600, hasta || 300)) : 1800);
    return { revisado: true, peligro: peligro };
  } catch (e) { console.error('Web Risk no contestó.'); return nada; }   // sin el detalle: trae la dirección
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

/* El Plan del trámite halló la página oficial: si es https, sin riesgos, limpia en Google y no es un alojamiento compartido,
   queda propuesta 2 h para ese trámite (que): se aprende si Juan aprueba ese plan. → el juicio, con candidato: true si quedó
   propuesta. */
function sitioOficialCandidato_(host, que) {
  var h = sitioLimpio_(host);
  if (!h) return sitioSeguro_('');
  var s = sitioSeguroRed_('https://' + h + '/');
  if (que && s.nivel === 'confiable' && s.lista === 'limpio' && !sitioCompartido_(h) && sitioExtraLeer_().q.indexOf(h) < 0) {
    CacheService.getScriptCache().put('sgcand_' + h, sitioMarca_(que), 7200);
    s.candidato = true;
  }
  return s;
}
/* La marca de una propuesta: el trámite para el que Juan la vio (su huella, nunca el texto). */
function sitioMarca_(que) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(que || '').replace(/\s+/g, ' ').trim().slice(0, 280)));
}
/* Juan tocó «Empezar» en un plan con ese sitio: si estaba propuesto PARA ESE trámite (la marca de sitioOficialCandidato_)
   y sigue limpio, entra a la lista que crece. → true si entró ahora. */
function sitioOficialAprender_(host, de, que) {
  var h = sitioLimpio_(host), c = CacheService.getScriptCache(), marca = h ? c.get('sgcand_' + h) : '';
  if (!h || !que || !marca || marca !== sitioMarca_(que)) return false;
  var s = sitioSeguroRed_('https://' + h + '/');
  if (s.nivel !== 'confiable' || s.lista !== 'limpio') return false;
  c.remove('sgcand_' + h);
  return sitioExtraCambiar_(function (o) {
    if (o.q.indexOf(h) >= 0 || o.l.some(function (x) { return x.s === h; })) return false;
    o.l.push({ s: h, t: Date.now(), de: String(de || 'plan').slice(0, 20) });
    return true;
  }) === true;
}
/* La lista que crece, para la app (el principal): [{ sitio, desde, de }] · quitar uno: → { ok, quitado, lista } */
function sitioOficialesVer_() {
  return sitioOficialesExtra_().map(function (x) {
    return { sitio: x.s, desde: x.t && typeof llaveFecha_ === 'function' ? llaveFecha_(x.t) : '', de: x.de || '' };
  });
}
function sitioOficialQuitar_(host) {
  var h = sitioLimpio_(host);
  if (!h) return { ok: false, error: 'Dime el sitio (por ejemplo, sede.ejemplo.es).' };
  var r = sitioExtraCambiar_(function (o) {
    var n = o.l.length; o.l = o.l.filter(function (x) { return x.s !== h; });
    if (o.l.length === n) return { ok: false, error: 'Ese sitio no está en la lista que crece.' };
    if (o.q.indexOf(h) < 0) o.q.push(h);   // uno que Juan quitó no vuelve a entrar solo
    return { ok: true, quitado: h };
  });
  if (r && r.ok) r.lista = sitioOficialesVer_();
  return r;
}

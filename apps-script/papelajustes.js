/* ═══ PAPEL PARA CAMBIAR AJUSTES DE ALMA ═══
   Lo que cambia los ajustes, las instrucciones o el conocimiento de Alma pide en el servidor el mismo papel que la pantalla:
     · principal: solo se ve con SA.rolDePerfil «admin» (Centro de control y Quién atiende en index.html, y design-system.html).
     · admin: lo usa también el secundario (Mejoras y auto mejora guardan instrucciones, conocimiento y datos).
   El papel sale del perfil que comprueba el login, nunca de lo que manda la página. Sin sesión no se cambia nada.
   Para guardar, el login la comprueba en ese momento (hubAjusteEs_ → sesionFresca_), como los accesos en el teléfono
   (hojitaaccesos.js); lo demás del Hub sigue con la hora de caché. Si el login no contesta, no se guarda y se dice.
   Solo apagar a Alma (TOGGLE OFF) o ponerla a no enviar (MODO SOMBRA) vale con la sesión guardada: frenarla nunca espera al login.
   Un ajuste nuevo que se guarde desde hubApi_ se anota aquí (.github/papel-ajustes.js lo pide). */
var HUB_AJUSTES_PAPEL_ = {
  setControl: 'principal', setEscalamiento: 'principal', dsDecidir: 'principal',
  setPrompt: 'admin', setConocimiento: 'admin', setPropiedadDato: 'admin', automejora: 'admin', purgarAutomejora: 'admin',
  mejoraEditar: 'admin', mejoraEliminar: 'admin', mejoraVerificar: 'admin',
  mapaPasar: 'admin'   // pasar un trabajo de Epi a otra persona (mapadeldia.js): no es un ajuste, pero cambia la ruta de alguien
};
/* El mismo cálculo de SA.rolDePerfil (js/sa-session.js): 'admin' (principal), 'admin2' (secundario) o ''. */
function hubPapelPerfil_(ses) {
  if (!ses || typeof ses !== 'object') return '';
  var norm = function (v) { v = String(v || '').toLowerCase().trim(); return v === 'admin_principal' ? 'admin' : v === 'admin_secundario' ? 'admin2' : v; };
  var apps = {}, src = ses.apps || ses.perms;
  if (src && typeof src === 'object') Object.keys(src).forEach(function (k) { if (src[k]) apps[k.replace(/^perm_/, '')] = norm(src[k]); });
  Object.keys(ses).forEach(function (k) { if (/^perm_/.test(k) && ses[k]) apps[k.replace(/^perm_/, '')] = norm(ses[k]); });
  if (apps.hub === 'admin' || apps.hub === 'admin2') return apps.hub;
  var roles = Object.keys(apps).map(function (k) { return apps[k]; });
  return roles.indexOf('admin') >= 0 ? 'admin' : roles.indexOf('admin2') >= 0 ? 'admin2' : '';
}
/* ¿La acción cambia un ajuste? Entonces hubApi_ comprueba la sesión en el momento. */
function hubAjusteEs_(accion) { return Object.prototype.hasOwnProperty.call(HUB_AJUSTES_PAPEL_, String(accion || '')); }
/* ¿El pedido solo frena a Alma? Cada valor que trae tiene que ser uno de los que frenan; uno más y ya no cuenta. */
var HUB_AJUSTE_FRENA_ = { TOGGLE: 'OFF', MODO: 'SOMBRA' };
function hubAjusteApaga_(body) {
  var v = body && body.action === 'setControl' && body.valores;
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  var ks = Object.keys(v);
  return ks.length > 0 && ks.every(function (k) {
    var K = k.toUpperCase();
    return Object.prototype.hasOwnProperty.call(HUB_AJUSTE_FRENA_, K) && typeof v[k] === 'string' && v[k].trim().toUpperCase() === HUB_AJUSTE_FRENA_[K];
  });
}
var HUB_AJUSTE_SIN_LOGIN_ = 'No se guardó: el login no contesta y no pude comprobar tu sesión. Prueba otra vez en unos minutos.';
/* null = sigue; si no, la respuesta de hubApi_. ses = el perfil que dio el login (en un ajuste, el de sesionFresca_). */
function hubAjustePapelNo_(ses, accion, apaga) {
  accion = String(accion || '');
  if (!Object.prototype.hasOwnProperty.call(HUB_AJUSTES_PAPEL_, accion)) return null;
  if (!ses || !ses.email) return { ok: false, error: 'session' };
  if (ses.firma_local && !apaga) return { ok: false, error: HUB_AJUSTE_SIN_LOGIN_, sin_login: true };   // solo con la firma no se cambia un ajuste; nunca «session»: la página no saca a nadie
  var papel = hubPapelPerfil_(ses), pide = HUB_AJUSTES_PAPEL_[accion];
  if (papel === 'admin' || (papel === 'admin2' && pide === 'admin')) return null;
  return { ok: false, error: pide === 'admin' ? 'Solo un administrador cambia esto.' : 'Solo el administrador principal cambia esto.' };
}
/* Las instrucciones que se pueden guardar: las que trae el código (con texto base o con su nota). */
function hubPromptClaveOk_(clave) {
  return Object.prototype.hasOwnProperty.call(NOTAS_PROMPTS, clave) || Object.prototype.hasOwnProperty.call(promptsRespaldo_(), clave);
}
/* Quién cambió un ajuste, para ALMA_LOG y el aviso: su papel y su número de administrador en Accesos; nunca su correo. */
function hubAjusteQuien_(ses) {
  var papel = { admin: 'administrador principal', admin2: 'administrador secundario' }[hubPapelPerfil_(ses)] || 'sin papel', n = -1;
  var correo = String((ses && ses.email) || '').toLowerCase().trim();
  try { adminsOp_().forEach(function (a, i) { if (n < 0 && correo && [a.email].concat(a.alternos || []).some(function (x) { return String(x || '').toLowerCase().trim() === correo; })) n = i; }); } catch (e) {}
  return papel + (n >= 0 ? ' n.º ' + (n + 1) : '') + (ses && ses.firma_local ? ' (con el login sin responder)' : '');
}
/* Alguien frenó a Alma: aviso en el momento al principal, por correo y en su app. El freno ya quedó guardado: si el aviso falla, no se pierde. */
function hubFrenoAvisar_(cambios, quien) {
  var titulo = 'ALMA quedó frenada', texto = 'La frenó ' + (quien || 'alguien desde el Hub') + ' desde el Centro de control (' + cambios.join(' · ') + '), a las ' + Utilities.formatDate(new Date(), CFG.TZ, 'HH:mm') +
    '. Mientras siga así, Alma no les contesta a los huéspedes. Si no lo pediste tú, enciéndela en Alma › Centro de control.';
  try { notificar_(CFG.WHATSAPP_JUAN, titulo, texto); } catch (e) { console.error('hubFrenoAvisar_ correo: ' + e); }   // sin conv: es de Alma, no de una conversación
  try { var jefe = chatPrincipal_(); if (jefe && jefe.email) pushA_([jefe.email], titulo, texto, '', { origen: 'vigia', nivel: 1, ver: 'noti' }); } catch (e) { console.error('hubFrenoAvisar_ app: ' + e); }   // sin conv: es de Alma, no de una conversación
}

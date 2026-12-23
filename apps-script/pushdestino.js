/* ═══ A DÓNDE LLEVA UNA NOTIFICACIÓN (Juan, 17-dic-2026) ═════════════════════════════════════════════════════════════
   «Si hago tap sobre alguna de estas notificaciones, me gustaría que me llevase directamente a una página donde yo pueda ver
   el contexto y tomar una decisión. Ahorita, al tocar la notificación, simplemente me abre la aplicación pero no me muestra
   nada en pantalla; lo tengo que buscar.» (las de «Spacio AM»: «Alma pide un código para una extensión», su recordatorio).
   Qué pasaba: pushA_ (el push del Hub web, Código.js) mandaba url = '' en 13 lugares; OneSignal abría la raíz del Hub y la
   conversación que venía en de.conv se perdía.
   La regla única: TODA push del Hub web sale con el destino que arma pushDestino_ (pushA_ y pushNuevo_ la llaman; ninguna
   arma su propia dirección). De lo más concreto a lo más general:
     · de.pend   la tarjeta que pide su decisión en el Centro de mando (?ver=pend:<id>; si ya se resolvió, dice por quién)
     · de.noti   su renglón en Notificaciones (?ver=noti:<id>)
     · url       la página que el que avisa ya sabe (uso, pruebas, una conversación armada)
     · de.conv   la conversación del huésped (?conv=<id>)
     · de.prueba la prueba (alma/prueba.html?id=<id>)
     · de.ver    la lista: 'pend' (lo que espera tu decisión) o 'noti'
   Sin nada de eso, la lista de lo que espera tu decisión (nunca la raíz vacía) y queda anotado «sin destino propio» en el
   registro de push. La revisión «push-sin-destino» (.github/correcciones.js) no deja agregar una llamada a pushA_ sin url ni
   destino. La página lee ?ver= con SADestino (js/sa-destino.js). En la notificación solo viajan ids: nunca un código, una
   llave ni un dato del huésped en la dirección. */
/* Decisión 089 (docs/decisiones/089-toda-notificacion-lleva-a-su-decision.md). */
var PUSH_DESTINO_ID_RE_ = /^[A-Za-z0-9:_.-]{1,120}$/;

function pushDestino_(url, de) {
  de = de || {};
  var hub = String(CFG.HUB_URL || 'https://hub.spacioam.com').replace(/\/+$/, '');
  var limpio = function (x) { x = String(x == null ? '' : x).trim(); return PUSH_DESTINO_ID_RE_.test(x) ? x : ''; };
  var pend = limpio(de.pend), noti = limpio(de.noti), conv = limpio(de.conv), prueba = limpio(de.prueba);
  var u = String(url || '').trim(), propia = /^https:\/\//.test(u);
  /* Directo al inicio de Alma: por la raíz el teléfono bajaba primero una página de más de 1 MB solo para saltar aquí.
     Decisión 150 (docs/decisiones/150-el-aviso-dice-lo-que-paso.md) */
  var ini = hub + '/alma/inicio.html?ver=';
  if (pend) return { url: ini + encodeURIComponent('pend:' + pend), tipo: 'pend', id: pend, propio: true };
  if (noti) return { url: ini + encodeURIComponent('noti:' + noti), tipo: 'noti', id: noti, propio: true };
  if (propia) return { url: u, tipo: 'url', id: '', propio: true };
  if (conv) return { url: hub + '/?conv=' + encodeURIComponent(conv), tipo: 'conv', id: conv, propio: true };
  if (prueba) return { url: hub + '/alma/prueba.html?id=' + encodeURIComponent(prueba), tipo: 'prueba', id: prueba, propio: true };
  var lista = de.ver === 'noti' ? 'noti' : 'pend';
  return { url: ini + lista, tipo: lista, id: '', propio: de.ver === 'pend' || de.ver === 'noti' };
}

/* ¿Sigue abierta la tarjeta que abre una notificación? (SADestino, al tocarla): si ya se resolvió, quién y cuándo. Solo el
   principal, como Pendientes. */
function pushDestinoEstado_(ses, id) {
  if (!paraClaudePrincipalSes_(ses)) return { ok: false, error: 'Solo el administrador principal.' };
  id = String(id || '').trim(); if (!PUSH_DESTINO_ID_RE_.test(id)) return { ok: false, error: 'id' };
  if (!/^pd/.test(id)) return { ok: true, estado: 'abierto' };   // las de otro origen (proyectos, vigilancias) las abre su hoja
  var x = pendFilas_().filter(function (r) { return String(r.id) === id; })[0];
  if (!x) return { ok: true, estado: 'no_existe' };
  var abierto = pendVivo_(x, Date.now());
  return { ok: true, estado: abierto ? 'abierto' : (String(x.estado) === 'abierto' ? 'vencido' : 'resuelto'), titulo: String(x.titulo || ''), motivo: abierto ? '' : String(x.motivo || '') };
}

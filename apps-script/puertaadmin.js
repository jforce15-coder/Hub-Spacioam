/* ═══ PUERTA DE ADMINISTRADORES: el Hub es del equipo administrador, y lo comprueba el servidor ══════════════════════
   El login de Spacio AM es uno para todas las apps: un técnico de Epi, un socio de Mi o una familia de The Gentle Stoic
   Parent también tienen una sesión firmada válida. hubApi_ pregunta aquí, una sola vez y antes de cualquier acción, si la
   sesión es de un administrador. Cada acción sigue con sus propias reglas (solo el principal, lo privado…): esta puerta va antes.
   Decisión 222 (docs/decisiones/222-una-sola-puerta-de-administradores.md)

   Administrador = la misma regla que la página (js/sa-session.js, SA.rolDePerfil): un rol admin_principal, admin,
   admin_secundario o admin2 en cualquier app de su perfil verificado, o su correo entre los
   administradores de Control de usuarios (adminsOp_, también como alterno). Con una de las dos basta: si la hoja no se puede leer, el perfil
   firmado alcanza, y al revés.

   Invitados: unas pocas acciones son, a propósito, para cuentas que no son administradoras, y cada una comprueba sola a
   quién deja pasar (la reunión con su llave, el Mini estudio con su lista de invitados, el En vivo con su aprobación, la Jam de la Cocina con su enlace)
   o solo le da lo suyo (sus recetas favoritas, sus herramientas, sus logros). La regla: la puerta cierra lo que es del
   administrador y no le quita a nadie lo que ya usa a propósito.
   Solo esas pasan sin ser administrador. Una acción nueva para invitados se agrega aquí y su función debe revisar quién
   llama (lo cuida .github/puerta-admin.js).
   Apagado de emergencia: el robot { action: 'puerta_admin', valor: '0' } (puertaAdminRobot_; '1' la enciende) y queda en el
   registro. Solo lo pide una persona: ningún otro código la apaga. */

var HUB_PUERTA_INVITADOS_ = [
  'cajaNegra',        // por qué se recargó una página: solo conteos, sin ids ni textos (cajanegra.js)
  'jamVivoUnirse',    // En vivo de Jam Studio: una cuenta de Alma pide entrar y el principal la aprueba (jamvivo.js)
  'jamCocinaAbrir',   // Jam session de la Cocina: cualquier cuenta de Alma la abre y es su anfitrión (jamcocina.js, Decisión 123)
  'jamCocinaPaso',    // solo el anfitrión de esa Jam (jamcocina.js)
  'jamCocinaTemporizador', // solo el anfitrión de esa Jam (jamcocina.js)
  'jamCocinaEntrar',  // Jam session de la Cocina: una cuenta de Alma entra con el enlace y acepta que se graba (jamcocina.js, Decisión 123)
  'jamCocinaLatido',  // solo quien ya entró en esa Jam (jamcocina.js)
  'jamCocinaMoment',  // solo quien ya entró en esa Jam (jamcocina.js)
  'jamCocinaTerminar', // el anfitrión, o el último que queda dentro (jamcocina.js)
  'reunionGuardar',   // la reunión con su propia llave (reunion.js)
  'reunionGrabar',    // la grabación de esa reunión, con la misma llave (reunion.js)
  'estudio',          // Mini estudio: el principal y quien él invitó (estudio.js, estudioQuien_)
  'estudioSubir',     // un trozo de la grabación del Mini estudio, con la misma regla (estudio.js)
  'recetarioFavoritas', // las recetas favoritas de quien tiene la sesión (recetario.js)
  'recetarioFavorita', // guarda o quita una favorita suya (recetario.js)
  'recetarioChef',    // el Chef del día, igual para toda cuenta (recetariochef.js)
  'perfil_oficio',    // su propio Perfil de oficio: logros y estilo (perfiloficio.js, Decisión 088)
  'cocina',           // sus propias herramientas y su Nivel de cocina (cocinamia.js, Decisión 086)
  'logros',           // sus propios Logros (logros.js)
  'dockLeer',         // su propio Dock del escritorio (dock.js)
  'dockGuardar',      // guarda su Dock (dock.js)
  'notifAjustes',     // sus propias notificaciones por tipo (notifajustes.js)
  'notifAjustesGuardar', // guarda las suyas (notifajustes.js)
  'vozModo',          // cómo trabaja Alma con esa cuenta (vozmodo.js)
  'vozModoGuardar'    // guarda el suyo (vozmodo.js)
];

/* ¿Ese rol es de administrador? (admin_principal · admin · admin_secundario · admin2, como SA.normRol). */
function hubRolAdmin_(v) {
  return /^admin(_principal|_secundario|2)?$/.test(String(v == null ? '' : v).trim().toLowerCase());
}

/* El rol de administrador que trae el perfil del login: 'principal' (su rol del Hub es admin_principal), 'admin' (cualquier
   rol de administrador en cualquier app, como SA.rolDePerfil: entra al Hub, no es el principal) o ''.
   Con { algunaApp: true }, admin_principal cuenta en cualquier app: solo para cuando no hay lista (hubAdmSes_). */
function hubRolSes_(ses, o) {
  if (!ses || typeof ses !== 'object') return '';
  var apps = ses.apps || ses.perms || {}, roles = [];
  if (apps && typeof apps === 'object') Object.keys(apps).forEach(function (k) { roles.push([k, apps[k]]); });
  Object.keys(ses).forEach(function (k) { if (/^perm_/.test(k)) roles.push([k.slice(5), ses[k]]); });
  roles = roles.filter(function (r) { return hubRolAdmin_(r[1]); });
  return !roles.length ? '' : roles.some(function (r) { return (r[0] === 'hub' || !!(o && o.algunaApp)) && String(r[1]).trim().toLowerCase() === 'admin_principal'; }) ? 'principal' : 'admin';
}

/* LA REGLA, una sola: las fichas de administrador de una sesión entre las de Control de usuarios (lista = adminsOp_).
   Primero la que tiene su correo como principal; luego las que lo tienen como alterno en Control de usuarios. Otro correo de
   su perfil solo le sirve al principal, para encontrar la suya. Sin excepciones. Sin leer nada: también la usa el Hub chico de la voz (voz-chico/hub_copia.js). Decisión 222 (docs/decisiones/222-una-sola-puerta-de-administradores.md) */
function hubFichasDe_(ses, lista) {
  var limpio = function (x) { return String(x || '').trim().toLowerCase(); }, correo = limpio(ses && ses.email);
  if (!correo || !Array.isArray(lista)) return [];
  var es = function (a, c) { return limpio(a.email) === c || (a.alternos || []).indexOf(c) >= 0; };
  var suyas = lista.filter(function (a) { return limpio(a.email) === correo; });
  suyas = suyas.concat(lista.filter(function (a) { return suyas.indexOf(a) < 0 && es(a, correo); }));
  if (hubRolSes_(ses) !== 'principal' && !suyas.some(function (a) { return a.principal; })) return suyas;
  var otros = String(ses.email_alterno || '').split(/[\s,;]+/).map(limpio).filter(Boolean);
  return suyas.concat(lista.filter(function (a) { return suyas.indexOf(a) < 0 && a.principal && otros.some(function (c) { return es(a, c); }); }));
}
/* Las fichas de la sesión, con la lista que ya está en caché (adminsOp_). Si no se puede leer: ninguna. */
function hubFichas_(ses) {
  var lista = []; try { lista = adminsOp_() || []; } catch (e) { lista = []; }
  return hubFichasDe_(ses, lista);
}

/* Quién es la sesión: su ficha o, si no tiene, una con solo su correo. Sin ninguna lista (la hoja no se pudo leer), pasa
   esAdminPrincipal_ únicamente quien trae admin_principal en su perfil (por_perfil); lo que pide su ficha (las llaves) espera a la lista. */
function hubAdmSes_(ses) {
  if (!ses || !ses.email) return null;
  var a = hubFichas_(ses)[0] || adminPorEmail_(ses.email);
  if (!a || a.principal || adminsOp_().length || hubRolSes_(ses, { algunaApp: true }) !== 'principal') return a;
  return { email: a.email, nombre: a.nombre, tels: a.tels || [], principal: false, por_perfil: true };
}

/* ¿La sesión verificada es de un administrador? ses = el perfil que devuelve sesionLogin_ (o sesionRapida_).
   Con el rol del perfil basta; si no, por su ficha. */
function hubEsAdmin_(ses) { return !!hubRolSes_(ses) || hubFichas_(ses).length > 0; }

/* La puerta. null = sigue; si no, la respuesta que da hubApi_ sin hacer nada más.
   La puerta revisa las llamadas con sesión. */
function hubPuertaAdmin_(ses, body) {
  if (!ses) return null;
  var accion = String((body && body.action) || '');
  if (HUB_PUERTA_INVITADOS_.indexOf(accion) >= 0) return null;
  if (hubEsAdmin_(ses)) return null;
  if (String(PropertiesService.getScriptProperties().getProperty('HUB_PUERTA_ADMIN') || '') === '0') {
    console.warn('hubPuertaAdmin_: apagada; deja pasar «' + accion.slice(0, 40) + '» sin ser administrador');
    return null;
  }
  console.warn('hubPuertaAdmin_: no es administrador; «' + accion.slice(0, 40) + '» rechazada');
  return { ok: false, error: 'admin', texto: 'Este Hub es del equipo administrador. Tu cuenta no tiene acceso aquí.' };
}

/* El apagado de emergencia, con la llave del robot (como solo_sesion): la pantalla de Propiedades no deja agregar otra. */
function puertaAdminRobot_(body) {
  var p = PropertiesService.getScriptProperties(), v = body && body.valor, on = function () { return p.getProperty('HUB_PUERTA_ADMIN') !== '0'; }, antes = on();
  if (v === '0' || v === '1') { p.setProperty('HUB_PUERTA_ADMIN', v); if (on() !== antes) p.setProperty('HUB_PUERTA_ADMIN_FECHA', new Date().toISOString()); console.warn('puertaAdminRobot_: ' + (v === '0' ? 'apagada' : 'encendida')); }
  return { ok: true, puerta_admin: on(), cambio: p.getProperty('HUB_PUERTA_ADMIN_FECHA') || '' };   // cambio = la fecha del último cambio ('' = nunca)
}

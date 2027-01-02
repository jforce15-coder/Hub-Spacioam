/* ═══ REVISIÓN DE PERMISOS (temporal): compara dos versiones de la regla de permisos, y solo cuenta ═══
   No cambia ningún permiso ni guarda correos, nombres o textos: números por día y nombres de acciones, en la propiedad
   SOMBRA_PERMISOS. No lee hojas (usa la lista de administradores que ya está en memoria o en caché) y, si algo falla,
   la llamada sigue igual. Cuenta una vez cada 6 h cada perfil o cada acción de un perfil.
   Se ve en Ajustes › Diagnóstico y Alma lo dice (revision_permisos): solo el principal.
   Para quitarla: este archivo, .github/sombra-permisos.js y su paso, y las líneas que dicen sombrapermisos.js. La frase
   de la Puerta de administradores apagada (hubPuertaAviso_, puertaadmin.js) no es temporal: al quitar esto, se queda en Ajustes. */
var SOMBRA_INVITADOS_ = ' cajaNegra jamVivoUnirse jamCocinaAbrir jamCocinaPaso jamCocinaTemporizador jamCocinaEntrar jamCocinaLatido jamCocinaMoment jamCocinaTerminar reunionGuardar reunionGrabar estudio estudioSubir recetarioFavoritas recetarioFavorita recetarioChef perfil_oficio cocina logros dockLeer dockGuardar notifAjustes notifAjustesGuardar vozModo vozModoGuardar ';
/* Las demás acciones de hubApi_ que no están en CUPO_ACCIONES_ (cupo.js): para contar solo nombres conocidos. */
var SOMBRA_OTRAS_ = ' acortar reportes reporteRecurrente paginaVer redDispositivos escritorioPedir escritorioEstado gasto claudioModo gastoPlanFijar consejoDebate personalidad personalidadFijar gif gifTemas setControl llaveClaude kindleLista kindleConsultar kindleAprobar kindlePantallas kindleRevocar kindlePantallaLista kindlePantallaCrear kindlePantallaConsultar kindlePantallaAprobar kindlePantallaModo kindlePantallaRevocar kindlePantallaRestaurar kindlePantallaRitmo kindlePantallaMuestra casaLista casaGuardar casaComando casaAutorizar casaVida reunionAbrir jamVivoAbrir jamVivoEstado jamVivoAprobar jamVivoCerrar creador creadorDescribir creadorGuardar creadorFicha creadorPrompts creadorHojas creadorHojaAprobar creadorPrecio creadorSi estudioInvitar mensaje_posponer mensaje_responder pendientes_ultima pruebaEmpezar pruebaPaso pruebaTerminar pruebaNota pruebaElegir pruebaVisual pruebaDetalle mapasBorradores mapasGuardar mapasAjustar mapasImplementar pruebasHistorial revisados revisadoMarcar tecladoFicha fichaMia cuatro esfera sesiones inicio tablero tablero_lectura entretenimiento_buscar entretenimiento_mios entretenimiento_portadas fotosContacto pedidoPensamientos vozId musica_estado musica_control musica_autorizar progreso_lista progreso_fijar progreso_reintentar progreso_visto respuestas_conteo resumen_isla hojita proyectosVer modelo3dVer creatorAprobar vozSaludosGrabados vozSecCortada vozSigue vozTurno tuDia tuDiaRuta tuDiaAvisar lugares lugarGuardar lugarBorrar vozTarjeta vivoPublicar vivoLeer vivoTelefono temporizador vivoColgar vozPantalla acciones accionHecha lista adjuntoDescartar probarPush pushLog setEscalamiento votar notas avisoRespuesta guiaCamino transporteUber recorridoHoja macroGuardada macroCorrida macroMejoras navVozElegir aliceVoz aliceTraducir aliceToken ';

/* Copia exacta de la regla nueva (hubRolAdmin_, hubRolSes_, hubFichasDe_ y hubEsAdmin_), con otro nombre y con la lista en la mano. */
function sombraRolAdmin_(v) {
  return /^admin(_principal|_secundario|2)?$/.test(String(v == null ? '' : v).trim().toLowerCase());
}
function sombraRolSes_(ses) {
  if (!ses || typeof ses !== 'object') return '';
  var apps = ses.apps || ses.perms || {}, roles = [];
  if (apps && typeof apps === 'object') Object.keys(apps).forEach(function (k) { roles.push(apps[k]); });
  Object.keys(ses).forEach(function (k) { if (/^perm_/.test(k)) roles.push(ses[k]); });
  roles = roles.filter(sombraRolAdmin_);
  return !roles.length ? '' : roles.some(function (r) { return String(r).trim().toLowerCase() === 'admin_principal'; }) ? 'principal' : 'admin';
}
function sombraFichasDe_(ses, lista) {
  var limpio = function (x) { return String(x || '').trim().toLowerCase(); }, correo = limpio(ses && ses.email);
  if (!correo || !Array.isArray(lista)) return [];
  var es = function (a, c) { return limpio(a.email) === c || (a.alternos || []).indexOf(c) >= 0; };
  var suyas = lista.filter(function (a) { return limpio(a.email) === correo; });
  suyas = suyas.concat(lista.filter(function (a) { return suyas.indexOf(a) < 0 && es(a, correo); }));
  if (!suyas.some(function (a) { return a.principal; })) return suyas;
  var otros = String(ses.email_alterno || '').split(/[\s,;]+/).map(limpio).filter(Boolean);
  return suyas.concat(lista.filter(function (a) { return suyas.indexOf(a) < 0 && a.principal && otros.some(function (c) { return es(a, c); }); }));
}
function sombraEsAdmin_(ses, lista) { return !!sombraRolSes_(ses) || sombraFichasDe_(ses, lista).length > 0; }

/* Pura. Hoy contra la nueva: { e: cambiaría la entrada, p: cambiaría ser el principal, f: cambiaría la ficha }. */
function sombraComparar_(ses, lista, accion) {
  var tel = function (l) { return l.filter(function (a) { return a.tels && a.tels.length; })[0] || {}; }, uno = function (l) { return l[0] || {}; }, ppal = function (a) { return !!a.principal; };
  var cs = [ses.email].concat(String(ses.email_alterno || '').split(/[\s,;]+/)).map(function (x) { return String(x || '').trim().toLowerCase(); }).filter(Boolean);
  var hoy = lista.filter(function (a) { return cs.some(function (c) { return c === a.email || (a.alternos || []).indexOf(c) >= 0; }); }), nueva = sombraFichasDe_(ses, lista);
  var pHoy = hoy.some(function (a) { return a.principal && a.email === cs[0]; }) || ppal(uno(hoy)) || ppal(tel(hoy)) || !lista.some(ppal), pNueva = ppal(uno(nueva)) || ppal(tel(nueva));
  return { sigue: pHoy && pNueva, e: !sombraEsAdmin_(ses, lista) && SOMBRA_INVITADOS_.indexOf(' ' + accion + ' ') < 0, p: pHoy && !pNueva, f: uno(hoy).email !== uno(nueva).email || tel(hoy).email !== tel(nueva).email };
}

/* Desde hubApi_, con la sesión ya comprobada. Nunca lanza ni espera. */
function sombraPermisos_(ses, accion) {
  try {
    if (!ses || !ses.email) return;
    var c = CacheService.getScriptCache(), k = 'smb_' + paraClaudeHuella_(JSON.stringify([ses.email, ses.email_alterno, ses.apps || ses.perms])).slice(0, 24), hay = c.getAll([k, 'op_admins3']); if (hay[k]) return;
    var lista = OP_ADM_ || JSON.parse(hay.op_admins3 || '[]'); if (!lista.length) return;
    var admin = sombraEsAdmin_(ses, lista); if (!admin) { accion = sombraAccion_(accion); k += accion; if (c.get(k)) return; }
    var r = sombraComparar_(ses, lista, accion), soltar = candadoTomar_(0); if (!soltar) return;
    try {
      var d = sombraLeer_(), hoy = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd'), x = d.dias[hoy] = d.dias[hoy] || { igual: 0, principal_igual: 0, admin_igual: 0, cambian: 0, entra: 0, principal: 0, ficha: 0 };
      d.desde = d.desde || hoy;
      if (r.e || r.p || r.f) { x.cambian++; d.cambian = (d.cambian || 0) + 1; } else { x.igual++; d.igual = (d.igual || 0) + 1; if (r.sigue) x.principal_igual++; else if (admin) x.admin_igual++; }
      if (r.e) { x.entra++; d.acciones[accion] = (d.acciones[accion] || 0) + 1; }
      if (r.p) x.principal++;
      if (r.f) x.ficha++;
      Object.keys(d.dias).sort().slice(0, -31).forEach(function (q) { delete d.dias[q]; });
      PropertiesService.getScriptProperties().setProperty('SOMBRA_PERMISOS', JSON.stringify(d));
      c.put(k, '1', 21600);
    } finally { soltar(); }
  } catch (e) { console.warn('sombraPermisos_: no se contó'); }
}
/* El nombre de la acción si está en una lista; si no, «otra». */
function sombraAccion_(a) { return /^\w{1,40}$/.test(a = String(a || '')) && (SOMBRA_INVITADOS_ + SOMBRA_OTRAS_ + Object.keys(CUPO_ACCIONES_).map(function (k) { return ' ' + CUPO_ACCIONES_[k] + ' '; }).join('')).indexOf(' ' + a + ' ') >= 0 ? a : 'otra'; }
function sombraLeer_() {
  var d = {}; try { d = JSON.parse(PropertiesService.getScriptProperties().getProperty('SOMBRA_PERMISOS') || '{}') || {}; } catch (e) {}
  d.dias = d.dias || {}; d.acciones = d.acciones || {}; return d;
}

/* Los principales de Control de usuarios, con el perfil como lo arma el login (APP_KEYS: mi, epi, grow y hola). Solo al abrir
   Ajustes (nunca en la voz), como mucho una vez por hora. Solo números. */
function sombraContar_() {
  var c = CacheService.getScriptCache(); if (c.get('smb_n')) return;
  var norm = function (x) { return String(x).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_'); }, filas = {};
  SpreadsheetApp.openById(SHEET_ACCESOS_ID).getSheets().forEach(function (sh) {
    var v = sh.getDataRange().getDisplayValues(), cab = (v[0] || []).map(norm), col = function (re) { return cab.findIndex(function (x) { return re.test(x); }); }, ce = col(/^(email|correo|usuario|mail)/), ca = col(/alterno/);
    if (ce < 0 || col(/^perm_|^(rol|role|perfil|tipo_usuario)$/) < 0) return;
    v.slice(1).forEach(function (r) {
      var em = String(r[ce] || '').trim().toLowerCase(); if (!em || filas[em]) return;
      var s = filas[em] = { email: em, email_alterno: ca >= 0 ? r[ca] : '', apps: {}, roles: cab.map(function (x, i) { return /^perm_|^(rol|role|perfil|tipo_usuario)$/.test(x) ? norm(r[i]) : ''; }).join(' ') };
      ['mi', 'epi', 'grow', 'hola'].forEach(function (a) { var i = cab.indexOf('perm_' + a); if (i >= 0 && r[i]) s.apps[a] = r[i]; });
    });
  });
  var lista = adminsOp_(), P = lista.filter(function (a) { return a.principal; }), n = function (f) { return P.filter(f).length; }; if (!lista.length) return;
  var soltar = candadoTomar_(2000); if (!soltar) return;
  try {
    var d = sombraLeer_();
    d.principales = { hay: P.length, solo_por_admin: n(function (a) { return filas[a.email] && !/principal/.test(filas[a.email].roles); }), con_telefono: n(function (a) { return a.tels && a.tels.length; }),
      siguen: n(function (a) { var s = filas[a.email]; return s && sombraEsAdmin_(s, lista) && !sombraComparar_(s, lista, '').p; }) };
    PropertiesService.getScriptProperties().setProperty('SOMBRA_PERMISOS', JSON.stringify(d)); c.put('smb_n', '1', 3600);
  } finally { soltar(); }
}

/* La línea de Ajustes. */
function sombraLinea_(d) {
  var p = d.principales, n = (d.igual || 0) + (d.cambian || 0), suma = function (k) { return Object.keys(d.dias).reduce(function (s, q) { return s + (Number(d.dias[q][k]) || 0); }, 0); };
  var t = 'Revisión de permisos: ' + (d.cambian ? d.cambian + (d.cambian === 1 ? ' entrada cambiaría' : ' entradas cambiarían') + ' de ' + n + ' (entrar al Hub, ' + suma('entra') + '; ser el principal, ' + suma('principal') + '; su ficha, ' + suma('ficha') + ')' : n ? 'todo igual' : 'todavía sin entradas') + (d.desde ? ', desde el ' + d.desde.split('-').reverse().slice(0, 2).join('/') : '') + '.';
  return t + (p ? ' Principales: ' + p.hay + (p.siguen === p.hay ? ', ' + (p.hay === 1 ? 'sigue igual' : 'siguen igual') : ', ' + (p.hay - p.siguen) + ' cambiaría' + (p.hay - p.siguen > 1 ? 'n' : '')) + (p.solo_por_admin ? '; ' + p.solo_por_admin + ' solo por «admin»' : '') + '; con teléfono, ' + p.con_telefono + '.' : '');
}
/* Si el modo «solo con sesión» está encendido (HUB_SOLO_SESION, lo que lee hubApi_). Solo sí o no, nunca un valor. */
function sombraSesion_() {
  try { return ' Modo «solo con sesión»: ' + (PropertiesService.getScriptProperties().getProperty('HUB_SOLO_SESION') === '1' ? 'encendido' : 'apagado') + '.'; } catch (e) { return ''; }
}
/* Si la Puerta de administradores está apagada a mano, su frase (puertaadmin.js); encendida, nada. */
function sombraPuerta_() { try { return typeof hubPuertaAviso_ === 'function' ? hubPuertaAviso_() : ''; } catch (e) { return ''; } }
function sombraAjustes_() { try { sombraContar_(); } catch (e) { console.warn('sombraContar_: no se pudo'); } try { return sombraLinea_(sombraLeer_()) + sombraSesion_() + sombraPuerta_(); } catch (e) { return sombraPuerta_().trim(); } }
/* Para Alma (revision_permisos): lo guardado, sin leer hojas. Nunca en un issue público; de ahí también se va del historial (historialSinPrivado_). */
function sombraParaAlma_(adm) {
  if (!adm || !adm.principal) return { ok: false, error: 'Solo el administrador principal ve la revisión de permisos.' };
  if (AGENTE_CANAL_ === PARA_ALMA_CANAL_) return { ok: false, error: 'La revisión de permisos no sale en un issue público. Que la pida en su chat.' };
  var d = sombraLeer_(); return { ok: true, resumen: sombraLinea_(d), por_dia: d.dias, acciones_que_cambiarian: d.acciones, principales: d.principales || 'Se cuentan al abrir Ajustes › Diagnóstico.', nota: 'Solo cuenta: ningún permiso cambió. Dilo en una frase que empiece con «Revisión de permisos».' };
}

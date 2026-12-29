/**********************************************************************
 * SPACIO AM · CONTROL DE USUARIOS UNIFICADO
 * 03 · AUTH — endpoint compartido (login + perfil + escritura + equipo)
 * --------------------------------------------------------------------
 * Este es el ÚNICO punto por el que las 4 apps hablan con la hoja.
 * Pégalo en el Apps Script de la hoja «Control de usuarios» y publícalo
 * como App Web:  Implementar › Nueva implementación › App web
 *   · Ejecutar como: **yo (la cuenta del administrador principal)**
 *   · Con acceso a:  Cualquier usuario
 * Copia la URL /exec resultante: es SA_AUTH_URL para las apps.
 *
 * Protocolo: POST con JSON { action, token, ... }.
 * Token compartido para evitar llamadas anónimas de terceros. verify no lo pide: basta la sesión firmada (Decisión 221).
 *
 * Acciones:
 *   login        { email, password }        -> perfil + apps permitidas
 *   profile      { email }                   -> el propio perfil (sin hash); el de otra persona, solo para
 *                                               un administrador principal o el robot. El correo alterno va solo para la propia persona, un
 *                                               administrador principal o el robot (igual en owners y addUser)
 *   users        { app }                     -> equipo con permiso en esa app (Grow lo usa como única fuente):
 *                                               completo para administradores, sin propietarios para el equipo de Grow
 *   owners       { }                         -> propietarios/socios de TODA la hoja (es_dueno o es_socio),
 *                                               sin importar en qué app tengan permiso; para un administrador
 *                                               principal o el robot (los demás, solo su propia fila)
 *   addUser      { by, email, nombre, app, rol } -> crea (o da permiso a) un usuario desde la app; solo un
 *                                               Administrador principal de esa app puede hacerlo
 *   setInitialPassword { email, next }       -> fija contraseña en el primer ingreso
 *   setPassword  { email, current, next }    -> cambia contraseña (todas las apps)
 *   setEmail     { email, next }             -> cambia correo; solo un administrador principal, con su sesión (si es el suyo, devuelve la nueva)
 *   setPhoto     { email, url }              -> guarda link de foto
 *   googleLogin  { credential }              -> entra con la cuenta de Google (correo principal o alterno)
 *   faceEnroll   { session }                 -> llave de este dispositivo para entrar con Face ID
 *   faceLogin    { email, llave }            -> entra con esa llave (el teléfono la libera solo tras Face ID)
 *   accesoAyudanteMi { robot|session, socio_email, ayudante_email, nombre, aplicar }
 *                                            -> usuario propio para el ayudante de un socio (ve las propiedades del socio en Mi)
 *
 * La respuesta SIEMPRE incluye { ok:true/false }. Nunca devuelve el hash.
 **********************************************************************/

// Llave compartida con las apps. Se puede cambiar sin tocar el código con la propiedad AUTH_TOKEN (fase 3).
var AUTH_TOKEN = PropertiesService.getScriptProperties().getProperty('AUTH_TOKEN') || 'SpacioAM2026!';
var ROLES_ADMIN = ['admin_principal', 'admin_secundario'];
var SHEET_TAB  = 'Usuarios';
var APP_KEYS   = ['mi','epi','grow','hola'];
var ROL_EXTERNO = /due(n|ñ)o|propiet|owner|socio/i;   // roles que no son del equipo
// ID de la hoja «Control de usuarios» (proyecto independiente → openById).
var CONTROL_SHEET_ID = '1r5LYE-YZw2_1JCt6919jZlcBf7AkHk5Hf2eIsP_wX2U';

function doPost(e){
  var __p = {}; try { __p = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) {}
  var __mud = trasladoEntregar_(__p); if (__mud) return __mud;   // traslado a Workspace: Propiedades solo a alma@ (traslado.js)
  var out = _handle(e);
  return ContentService.createTextOutput(JSON.stringify(out))
    .setMimeType(ContentService.MimeType.JSON);
}
// GET solo para prueba rápida de que la implementación responde
function doGet(e){
  var t = e && e.parameter && e.parameter.confirmar;   // enlace del correo «Confirma tu contraseña»
  if (t) return _paginaConfirmar(_confirmarClave(String(t)));
  return ContentService.createTextOutput(JSON.stringify({ok:true, service:'sa-auth'}))
    .setMimeType(ContentService.MimeType.JSON);
}

function _handle(e){
  try{
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if(body.action === 'diagLector') return _diagLector(body.robot);
    if(body.action === 'diagClaves') return _diagClaves(body.robot);
    if(body.action === 'diagAlternos') return _diagAlternos(body.robot);
    if(body.action === 'diagCorreos') return _diagCorreos(body.robot);
    if(body.action === 'diagTraslado') return _diagTraslado(body.robot);   // prueba de humo del traslado (04-traslado-diag.js)
    if(body.action === 'resolverSocios') return _resolverSocios(body.robot, body.aplicar === true);
    if(body.action === 'crearContador') return _crearContador(body.robot, body.email, body.alternos, body.nombre, body.aplicar === true);
    if(body.action === 'accesoAyudanteMi'){   // robot (el Hub) o la sesión firmada de un admin principal
      var sesAyu = body.session ? _verificarSesion(body.session) : null;
      if(!_esRobot(body.robot) && !(sesAyu && _esAdminPrincipal(sesAyu))) return {ok:false, error:'token'};
      return _accesoAyudanteMi(body.socio_email, body.ayudante_email, body.nombre, body.aplicar === true);
    }
    /* verify no pide la llave compartida (23-dic-2026): la prueba es la sesión firmada misma (HMAC con SESSION_SECRET), y
       la llave compartida está escrita en las páginas públicas de todas las apps. Así los backends (Hola, Mi, Epi, Grow,
       Docs) le preguntan al login sin llevar ninguna llave escrita en su código ni depender de una propiedad que se
       quede vieja. No la vuelvas a exigir aquí: dejaría afuera a quien no tenga LOGIN_TOKEN al día.
       Decisión 221 (docs/decisiones/221-verify-sin-llave.md). */
    if(body.action === 'verify') return _verify(body.session);
    /* Reiniciar una contraseña (16-nov-2026): solo con la sesión firmada y vigente de quien HOY es administrador
       principal en Control de usuarios. La llave compartida está en el código público de todas las apps: para esto ni
       hace falta ni alcanza, así que se decide antes de mirarla y la página de usuarios ya no la lleva escrita. */
    if(body.action === 'resetPassword') return _resetPassword(body.session ? _verificarSesion(body.session) : null, body.email);
    /* addUser y profile ya exigen la sesión firmada o la llave del robot (abajo): con una de las dos no piden además la llave
       compartida, para que Grow dé de alta dueños y un backend pida un perfil sin llave de reserva escrita. Decisión 221 (docs/decisiones/221-verify-sin-llave.md). */
    if(body.token !== AUTH_TOKEN && !((body.action === 'addUser' || body.action === 'profile') && (body.session || body.robot))) return {ok:false, error:'token'};
    var ses = body.session ? _verificarSesion(body.session) : null;   // sesión firmada (si la app ya la envía)
    switch(body.action){
      case 'login':       return _login(body.email, body.password);
      case 'hoja':        return _hoja(ses, body.q);
      /* Fase 1c: la llave compartida (AUTH_TOKEN) está en el código público de todas las apps; sola ya no basta
         para ver el equipo ni para dar de alta usuarios. Hace falta sesión firmada o la llave del robot. */
      case 'profile':     if(!ses && !_esRobot(body.robot)) return {ok:false, error:'session'}; return _profile(body.email, ses, body.robot);
      case 'users':       if(!ses && !_esRobot(body.robot)) return {ok:false, error:'session'}; return _users(body.app, ses, body.robot);
      case 'owners':      if(!ses && !_esRobot(body.robot)) return {ok:false, error:'session'}; return _sinAlternos(_owners(ses, body.robot), ses, body.robot);
      case 'addUser':     if(!ses && !_esRobot(body.robot)) return {ok:false, error:'session'}; if(ses && !_filaSesion(ses)) return {ok:false, error:'no_user'}; return _sinAlternos(_addUser(ses ? ses.e : body.by, body.email, body.nombre, body.app, body.rol, !!ses), ses, body.robot);
      case 'setInitialPassword': return _setInitialPassword(body.email, body.next);
      case 'setPassword': return _setPassword(body.email, body.current, body.next);
      case 'setEmail':    if(!ses) return {ok:false, error:'session'};
                          if(!_esAdminPrincipal(ses)) return {ok:false, error:'forbidden', message:'El correo de acceso lo cambia un administrador. Pídeselo a tu contacto en Spacio AM.'};
                          return _setEmail(body.email, body.next, ses);
      case 'setPhoto':    if(!_puedeEditar(ses, body.email)) return {ok:false, error:'session'}; return _setPhoto(body.email, body.url);
      case 'googleLogin': return _googleLogin(body.credential);
      case 'faceEnroll':  return _faceEnroll(ses);
      case 'faceLogin':   return _faceLogin(body.email, body.llave);
      case 'faceOff':     return _faceOff(ses, body.llave);
      default:            return {ok:false, error:'action'};
    }
  }catch(err){ return {ok:false, error:String(err)}; }
}

// ---- fase 1c: confirmar la primera contraseña desde el correo ----
var LOGIN_URL_ = 'https://script.google.com/macros/s/AKfycbyX_ON7wF0Logs2EfL-K13MJXPDAGADWizVxJt_DP2ZAvSscS1qirYeZYOP5n-zfhnO/exec';
function _esRobot(token){ return !!token && _diagLector(token).ok; }
function _pedirConfirmacion(row, H, next){
  var email = String(row[H.email]||'').trim().toLowerCase(), c = CacheService.getScriptCache();
  var aviso = {ok:false, error:'check_email', message:'Te mandamos un correo a ' + email + '. Ábrelo, toca «Confirmar mi contraseña» y después entra con tu nueva contraseña.'};
  if (c.get('conf_env_' + email)) return aviso;   // como mucho un correo por minuto
  var tok = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  c.put('conf_' + tok, JSON.stringify({ e: email, h: _hashClave(next) }), 3600);
  var url = LOGIN_URL_ + '?confirmar=' + tok, nombre = String(row[H.primer_nombre] || row[H.nombre] || '').split(/\s+/)[0];
  try {
    MailApp.sendEmail({ to: email, name: 'Spacio AM', subject: 'Confirma tu contraseña · Spacio AM',
      htmlBody: '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#222">' +
        '<p>Hola' + (nombre ? ' ' + nombre : '') + ',</p><p>Alguien (seguramente tú) creó la contraseña de tu cuenta de Spacio AM. ' +
        'Para activarla, toca el botón. El enlace vale 1 hora.</p>' +
        '<p><a href="' + url + '" style="display:inline-block;background:#222;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none">Confirmar mi contraseña</a></p>' +
        '<p style="color:#777;font-size:13px">Si no fuiste tú, ignora este correo: sin tu confirmación la contraseña no se activa.</p></div>' });
  } catch (err) {
    console.error('_pedirConfirmacion: ' + err);
    return {ok:false, error:'mail', message:'No pudimos mandarte el correo de confirmación. Escríbenos a hola@spacioam.com.'};
  }
  c.put('conf_env_' + email, '1', 60);
  return aviso;
}
function _confirmarClave(tok){
  var c = CacheService.getScriptCache(), raw = /^[0-9a-f]{64}$/.test(tok) ? c.get('conf_' + tok) : null;
  if (!raw) return {ok:false, msg:'Este enlace ya venció o ya se usó. Vuelve a crear tu contraseña en la app.'};
  var x = JSON.parse(raw), f = _findRow(x.e);
  if (!f) return {ok:false, msg:'No encontramos tu cuenta. Escríbenos a hola@spacioam.com.'};
  var row = f.d.data[f.i], H = f.d.H;
  if (String(row[H.password_hash]||'')) { c.remove('conf_' + tok); return {ok:true, msg:'Tu cuenta ya tenía contraseña. Entra con ella.'}; }
  f.d.sh.getRange(f.i+1, H.password_hash+1).setValue(x.h);
  _touch(f.d.sh, H, f.i);
  c.remove('conf_' + tok);
  return {ok:true, msg:'¡Listo! Tu contraseña quedó activa. Vuelve a la app y entra con tu correo y tu nueva contraseña.'};
}
function _paginaConfirmar(r){
  return HtmlService.createHtmlOutput('<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<div style="font-family:Arial,sans-serif;max-width:420px;margin:60px auto;padding:0 20px;text-align:center;color:#222">' +
    '<div style="font-size:42px">' + (r.ok ? '✓' : '⚠︎') + '</div><h2 style="font-weight:600">Spacio AM</h2><p style="font-size:16px;line-height:1.5">' + r.msg + '</p></div>')
    .setTitle('Spacio AM · Contraseña');
}
/* Ejecútala UNA vez desde el editor para autorizar el envío de correos (te llega una prueba). */
function autorizarCorreo(){
  // Sin Session.getEffectiveUser(): pediría otro permiso (userinfo.email). La prueba va a hola@.
  MailApp.sendEmail('hola@spacioam.com', 'Spacio AM · correo del login autorizado', 'Listo: el login ya puede mandar el correo para confirmar contraseñas.');
  Logger.log('Correo autorizado. Quedan ' + MailApp.getRemainingDailyQuota() + ' envíos hoy.');
}

// ---- lectura ----
function _sheet(){ return SpreadsheetApp.openById(CONTROL_SHEET_ID).getSheetByName(SHEET_TAB); }
function _all(){
  var sh=_sheet(), data=sh.getDataRange().getValues(), head=data[0], H={};
  head.forEach(function(c,i){ H[String(c).trim()]=i; });
  return {sh:sh, data:data, H:H};
}
/* Un correo se compara siempre igual (principal, alterno o secundario de Mi): sin espacios y en minúsculas. */
function _correoClave(x){ return String(x==null?'':x).replace(/\s+/g,'').toLowerCase(); }
/* Lo único que se escribe como correo en la hoja: un solo correo con forma válida, ya limpio. Si no lo es, ''.
   Empieza con letra, número o guion bajo, así la hoja nunca lo toma como otra cosa que texto. */
function _correoLimpio(x){
  var c=_correoClave(x);
  return c.length<=254 && c.indexOf('..')<0 && /^[a-z0-9_][a-z0-9._%+'&-]*@([a-z0-9-]+\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(c) ? c : '';
}
/* Texto que escribe una persona (nombre, foto): sin los signos con los que la hoja empieza una fórmula. */
function _textoHoja(x){ return String(x==null?'':x).trim().replace(/^[=+@\-\s]+/,''); }
function _findRow(email){
  var d=_all(), key=_correoClave(email); if(!key) return null;
  for(var i=1;i<d.data.length;i++){
    if(_correoClave(d.data[i][d.H.email])===key) return {i:i, d:d};
  }
  // Correo alterno (personas con varios correos, p. ej. la contadora): entra con cualquiera de ellos. El principal siempre gana.
  if(d.H.email_alterno!=null){
    for(var j=1;j<d.data.length;j++){
      var alt=String(d.data[j][d.H.email_alterno]||'').toLowerCase().split(/[\s,;]+/);
      if(alt.indexOf(key)>=0) return {i:j, d:d};
    }
  }
  // Correos secundarios que el socio guardó en Mi (SETUP · «secondary user email»): llevan a su correo principal.
  var prin=_correoClave(_alternosMi()[key]);
  if(prin && prin!==key){
    for(var q=1;q<d.data.length;q++){ if(_correoClave(d.data[q][d.H.email])===prin) return {i:q, d:d}; }
  }
  return null;
}
function _publicProfile(row, H){
  var apps={};
  APP_KEYS.forEach(function(a){ var v=row[H['perm_'+a]]; if(v) apps[a]=v; });
  return {
    user_id: row[H.user_id], nombre: row[H.nombre], email: row[H.email],
    primer_nombre: row[H.primer_nombre] || "", segundo_nombre: row[H.segundo_nombre] || "",
    primer_apellido: row[H.primer_apellido] || "", segundo_apellido: row[H.segundo_apellido] || "",
    email_alterno: row[H.email_alterno]||'', foto: row[H.foto]||'',
    estado: row[H.estado], es_dueno: row[H.es_dueno]==='sí',
    es_socio: row[H.es_socio]==='sí', apps: apps
  };
}

/* El correo alterno es de la propia persona: lo ve ella, un administrador principal o el robot. Los demás reciben ''. */
function _sinAlternos(r, ses, robot){
  var ps=((r && r.owners)||[]).concat((r && r.profile)||[]).filter(function(p){ return p.email_alterno && !(ses && _correoClave(ses.e)===_correoClave(p.email) && (!_idSesion(ses) || _idSesion(ses)===String(p.user_id||'').trim())); });
  if(!ps.length || _esRobot(robot) || (ses && _esAdminPrincipal(ses))) return r;
  ps.forEach(function(p){ p.email_alterno=''; });
  return r;
}

function _login(email, password){
  if(_bloqueado(email)) return {ok:false, error:'too_many', detail:'Demasiados intentos. Espera 15 minutos.'};
  var f=_findRow(email); if(!f){ _fallo(email); return {ok:false, error:'no_user'}; }
  var row=f.d.data[f.i], H=f.d.H;
  if(row[H.estado]==='suspendido') return {ok:false, error:'suspended'};
  var hash=String(row[H.password_hash]||'');
  // password_hash vacío → primer ingreso: la app debe pedir crear contraseña
  if(!hash) return _sinAlternos({ok:false, error:'needs_password', profile:_publicProfile(row, H)});
  // Contraseña reiniciada por un admin: entra con el código temporal y la app le pide crear una nueva.
  if(_esReinicio(hash)){
    var rp=String(hash).split('|');
    if(Number(rp[1]) < Date.now()) return {ok:false, error:'reset_expired', detail:'El código temporal venció. Pide uno nuevo al administrador.'};
    if(!_claveOk(rp[2], String(password||'').trim().toUpperCase())){ _fallo(email); return {ok:false, error:'bad_pass'}; }
    _limpiarFallos(email);
    CacheService.getScriptCache().put(_permisoReinicio(email), '1', 900);   // 15 min para crear la nueva
    return {ok:false, error:'needs_password', reset:true, profile:_publicProfile(row, H)};
  }
  if(!_claveOk(hash, password)){ _fallo(email); return {ok:false, error:'bad_pass'}; }
  _limpiarFallos(email);
  if(!_esHashNuevo(hash) || Number(String(hash).split('$')[2]) !== VUELTAS){   // hash antiguo o con otras vueltas: se actualiza
    try{ f.d.sh.getRange(f.i+1, H.password_hash+1).setValue(_hashClave(password)); }catch(e){}
  }
  var prof=_publicProfile(row, H);
  return {ok:true, profile:prof, session:_firmarSesion(prof)};
}
function _verify(session){
  var s=_verificarSesion(session); if(!s) return {ok:false, error:'session'};
  var f=_filaSesion(s); if(!f) return {ok:false, error:'no_user'};
  var row=f.d.data[f.i]; if(row[f.d.H.estado]==='suspendido') return {ok:false, error:'suspended'};
  var prof=_publicProfile(row, f.d.H);
  // Renueva la sesión (perfil al día, 30 días más) solo si es del formato anterior, le falta el user_id o tiene más de un día:
  // así no cambia en cada comprobación y los backends aprovechan su caché.
  var renovar = !s.p || (!_idSesion(s) && !!prof.user_id) || (Date.now() - (s.iat||0) > 86400000);
  return {ok:true, profile:prof, exp:s.exp, session: renovar ? _firmarSesion(prof) : undefined};
}
/* Cada quien ve su perfil; el de otra persona, un administrador principal (Grow: alta de usuario) o el robot. */
function _profile(email, ses, robot){
  var f=_findRow(email);
  if(!_esSuFila(ses, f) && !_veATodos(ses, robot)) return {ok:false, error:'forbidden'};
  if(!f) return {ok:false, error:'no_user'};
  return _sinAlternos({ok:true, profile:_publicProfile(f.d.data[f.i], f.d.H)}, ses, robot);
}

function _veATodos(ses, robot){ return _esRobot(robot) || !!(ses && _esAdminPrincipal(ses)); }
/* La fila de quien tiene la sesión: la de su correo, y con el mismo user_id. Las sesiones sin user_id (formato anterior) valen por el
   correo, y _verify las renueva con él. Todo lo que busque a la persona de una sesión pasa por aquí. */
function _idSesion(ses){ return String((ses && ses.p && ses.p.user_id)||'').trim(); }
function _filaSesion(ses){
  var f=_findRow(ses && ses.e), id=_idSesion(ses); if(!f) return null;
  return !id || id===String(f.d.data[f.i][f.d.H.user_id]||'').trim() ? f : null;
}
/* La fila es de quien pide: por su user_id, que sigue igual aunque el correo cambie. Si ese user_id está en más de una fila, o la
   sesión no lo trae, además por el correo: la misma regla de _filaSesion. */
function _esSuFila(ses, f){
  if(!ses || !f) return false;
  var id=_idSesion(ses), es=function(row){ return String(row[f.d.H.user_id]||'').trim()===id; };
  if(id && !es(f.d.data[f.i])) return false;
  if(id && f.d.data.slice(1).filter(es).length===1) return true;
  var yo=_filaSesion(ses); return !!yo && yo.i===f.i;
}

// Lista de usuarios con permiso en una app (por defecto grow). Es la única
// fuente del equipo para Grow: miembros de proyecto, asignación de visitas,
// responsables y menciones. Nunca devuelve el hash. Omite suspendidos.
// Los administradores reciben a todos; el equipo de Grow, al equipo (sin propietarios); los demás, solo a sí mismos.
function _users(app, ses, robot){
  app = String(app || 'grow').toLowerCase();
  if (APP_KEYS.indexOf(app) < 0) return {ok:false, error:'app'};
  var d = _all(), users = [], esRobot = _esRobot(robot), todos = esRobot || !!_papelUsuarios(ses);
  var yo = _filaSesion(ses), miRol = yo && yo.d.data[yo.i][yo.d.H.estado] !== 'suspendido' ? String(yo.d.data[yo.i][yo.d.H['perm_' + app]] || '').trim() : '';
  var equipo = app === 'grow' && !!miRol && !ROL_EXTERNO.test(miRol);
  for (var i = 1; i < d.data.length; i++){
    var row = d.data[i], H = d.H;
    var email = String(row[H.email] || '').trim().toLowerCase();
    if (!email) continue;
    if (row[H.estado] === 'suspendido') continue;
    var rol = String(row[H['perm_' + app]] || '').trim();
    if (!rol) continue;                       // sin acceso a esta app
    if (!todos && !(equipo && !ROL_EXTERNO.test(rol)) && !(yo && yo.i === i)) continue;
    var p = _publicProfile(row, H), u = { user_id: p.user_id, email: email, nombre: p.nombre, foto: p.foto, rol: rol, apps: {} };
    u.apps[app] = rol; if (esRobot) { u.apps = p.apps; u.es_dueno = p.es_dueno; }
    users.push(u);
  }
  return {ok:true, users: users};
}

// Alta de usuario desde una app (Grow: «Equipo del proyecto»). Si el correo ya
// existe solo se le da/actualiza el permiso en esa app; si no, se crea la fila con
// estado activo y sin contraseña (la fija en su primer ingreso). Quien lo pide
// debe ser Administrador principal de la misma app.
function _addUser(by, email, nombre, app, rol, conSesion){
  app = String(app || 'grow').toLowerCase();
  if (APP_KEYS.indexOf(app) < 0) return {ok:false, error:'app'};
  rol = String(rol || '').trim();
  if (!rol) return {ok:false, error:'rol'};
  // La columna perm_* tiene validación de datos con códigos fijos; las etiquetas legibles se traducen.
  var ROL_MAP = { 'administrador principal':'admin_principal', 'admin principal':'admin_principal', 'admin. principal':'admin_principal', 'principal':'admin_principal',
                  'administrador secundario':'admin_secundario', 'admin secundario':'admin_secundario', 'admin. secundario':'admin_secundario', 'secundario':'admin_secundario',
                  'técnico':'personal_campo', 'tecnico':'personal_campo', 'personal de campo':'personal_campo',
                  'compras y montaje':'compras_montaje', 'compras':'compras_montaje', 'dueño':'dueno', 'propietario':'dueno' };
  var codigo = ROL_MAP[rol.toLowerCase()] || rol.toLowerCase().replace(/\s+/g, '_');
  var ok = ['admin_principal','admin_secundario','personal_campo','compras_montaje','dueno'];
  if (ok.indexOf(codigo) < 0) return {ok:false, error:'rol'};
  rol = codigo;
  // Dar acceso de administrador exige una sesión firmada de un admin principal: sin ella, cualquiera que
  // conozca la llave compartida (está en el código público) podía hacerse administrador.
  if (ROLES_ADMIN.indexOf(rol) >= 0 && !conSesion) return {ok:false, error:'session_required'};
  var solicitante = _findRow(by);
  if (!solicitante) return {ok:false, error:'no_user'};
  var permBy = String(solicitante.d.data[solicitante.i][solicitante.d.H['perm_' + app]] || '');
  // Administradores: solo un admin principal. Técnicos, compras y dueños: cualquier admin de esa app (fase 1c:
  // ahora es quien tiene la sesión; antes bastaba con escribir el correo de un principal en «by»).
  var esPrincipal = /principal/i.test(permBy), esAdmin = esPrincipal || /secundario/i.test(permBy);
  if (ROLES_ADMIN.indexOf(rol) >= 0 ? !esPrincipal : !esAdmin) return {ok:false, error:'forbidden'};
  email = _correoLimpio(email); nombre = _textoHoja(nombre);
  if (!email) return {ok:false, error:'bad_email'};
  var f = _findRow(email), sh, H, i;
  if (f){
    // Ya existe: solo se da/actualiza el permiso. El nombre se conserva tal como está.
    sh = f.d.sh; H = f.d.H; i = f.i;
    var prev = String(f.d.data[i][H['perm_' + app]] || '');
    // Un acceso de equipo (principal/secundario/campo/compras) no se degrada a 'dueno'.
    if (!conSesion && ROLES_ADMIN.indexOf(prev) >= 0) return {ok:false, error:'session_required'};   // sin sesión no se toca a un admin
    if (!(rol === 'dueno' && prev && prev !== 'dueno')) sh.getRange(i+1, H['perm_' + app]+1).setValue(rol);
    if (rol === 'dueno' && String(f.d.data[i][H.es_dueno] || '') !== 'sí') sh.getRange(i+1, H.es_dueno+1).setValue('sí');
    if (nombre && !String(f.d.data[i][H.nombre] || '').trim()) sh.getRange(i+1, H.nombre+1).setValue(String(nombre).trim());
    if (String(f.d.data[i][H.estado] || '') === 'suspendido') sh.getRange(i+1, H.estado+1).setValue('activo');
    _touch(sh, H, i);
    return {ok:true, created:false, kept: (rol === 'dueno' && prev && prev !== 'dueno') ? prev : '', profile:_publicProfile(sh.getRange(i+1,1,1,sh.getLastColumn()).getValues()[0], H)};
  }
  if (!String(nombre || '').trim()) return {ok:false, error:'needs_name'};
  var d = _all(); sh = d.sh; H = d.H;
  nombre = String(nombre || '').trim() || email.split('@')[0];
  var partes = nombre.split(/\s+/);
  var row = [];
  for (var k = 0; k < sh.getLastColumn(); k++) row.push('');
  var set = function(col, v){ if (H[col] != null) row[H[col]] = v; };
  set('user_id', 'U-' + Utilities.getUuid().slice(0, 8).toUpperCase());
  set('nombre', nombre); set('email', email);
  set('primer_nombre', partes[0] || ''); set('primer_apellido', partes.length > 1 ? partes[partes.length - 1] : '');
  set('estado', 'activo'); set('es_dueno', rol === 'dueno' ? 'sí' : 'no'); set('es_socio', 'no');
  set('perm_' + app, rol); set('password_hash', ''); set('actualizado', new Date());
  sh.appendRow(row);
  return {ok:true, created:true, profile:_publicProfile(row, H)};
}

// Propietarios y socios de toda la hoja. A diferencia de _users, NO filtra por permiso
// de app: un dueño suele tener acceso solo al dashboard (perm_mi) y aun así debe poder
// vincularse a un proyecto en Grow. Vincular es del administrador principal: los demás reciben solo su propia fila.
function _owners(ses, robot){
  var d = _all(), out = [], todos = _veATodos(ses, robot), yo = todos ? null : _filaSesion(ses);
  for (var i = 1; i < d.data.length; i++){
    var row = d.data[i], H = d.H;
    var email = String(row[H.email] || '').trim().toLowerCase();
    if (!email) continue;
    if (row[H.estado] === 'suspendido') continue;
    if (row[H.es_dueno] !== 'sí' && row[H.es_socio] !== 'sí') continue;
    if (!todos && !(yo && yo.i === i)) continue;
    var p = _publicProfile(row, H);
    out.push({ user_id: p.user_id, email: email, nombre: p.nombre, primer_nombre: p.primer_nombre, primer_apellido: p.primer_apellido,
               foto: p.foto, es_dueno: p.es_dueno, es_socio: p.es_socio, email_alterno: p.email_alterno });
  }
  return {ok:true, owners: out};
}

// ---- escritura (aplica a TODAS las apps a la vez) ----
function _touch(sh, H, i){ sh.getRange(i+1, H.actualizado+1).setValue(new Date()); }

// Primer ingreso: fija la contraseña SOLO si el hash está vacío.
function _setInitialPassword(email, next){
  var f=_findRow(email); if(!f) return {ok:false, error:'no_user'};
  var row=f.d.data[f.i], H=f.d.H, sh=f.d.sh;
  var hActual=String(row[H.password_hash]||''), porReinicio=_esReinicio(hActual) && CacheService.getScriptCache().get(_permisoReinicio(email));
  if(hActual && !porReinicio) return {ok:false, error:'already_set'};
  if(!next || String(next).length<8 || _claveDebil(next)) return {ok:false, error:'weak'};
  /* Primer ingreso (sin reinicio del admin): antes bastaba saber el correo para ponerle contraseña a una cuenta
     nueva y entrar como esa persona. Ahora la contraseña queda pendiente hasta que la confirme desde su correo. */
  if(!porReinicio) return _pedirConfirmacion(row, H, next);
  sh.getRange(f.i+1, H.password_hash+1).setValue(_hashClave(next));
  _touch(sh,H,f.i);
  if(porReinicio) CacheService.getScriptCache().remove(_permisoReinicio(email));
  var prof=_publicProfile(row, H);
  return {ok:true, profile:prof, session:_firmarSesion(prof)};
}

function _setPassword(email, current, next){
  var f=_findRow(email); if(!f) return {ok:false, error:'no_user'};
  var row=f.d.data[f.i], H=f.d.H, sh=f.d.sh;
  if(_bloqueado(email)) return {ok:false, error:'too_many'};
  if(!_claveOk(String(row[H.password_hash]||''), current)){ _fallo(email); return {ok:false, error:'bad_current'}; }
  if(!next || String(next).length<8 || _claveDebil(next)) return {ok:false, error:'weak'};
  sh.getRange(f.i+1, H.password_hash+1).setValue(_hashClave(next));
  _touch(sh,H,f.i);
  _faceBorrarTodo(row[H.email]);   // cambiar la contraseña desactiva Face ID en todos los dispositivos
  return {ok:true};
}
// ---- Reinicio de contraseña (respaldo) ----
// Un administrador principal (con su sesión firmada) reinicia la contraseña de un usuario: se genera un código
// temporal de 8 caracteres válido 48 h. El usuario entra con su correo + ese código y la app le pide crear una
// contraseña nueva (mismo flujo que el primer ingreso). Hasta entonces la contraseña anterior deja de valer.
var REINICIO_HORAS = 48;
function _esReinicio(h){ return /^reset\|/.test(String(h||'')); }
function _permisoReinicio(email){ return 'rp_'+String(email||'').toLowerCase().slice(0,200); }
function _esAdminPrincipal(ses){
  var f=_filaSesion(ses); if(!f) return false;
  var row=f.d.data[f.i], H=f.d.H;
  if(row[H.estado]==='suspendido') return false;
  return APP_KEYS.some(function(a){ return String(row[H['perm_'+a]]||'')==='admin_principal'; });
}
function _puedeEditar(ses, email){
  if(!ses) return false;
  return _esSuFila(ses, _findRow(email)) || _esAdminPrincipal(ses);
}
function _resetPassword(ses, email){
  if(!ses) return {ok:false, error:'session'};
  if(!_esAdminPrincipal(ses)) return {ok:false, error:'forbidden'};
  var f=_findRow(email); if(!f) return {ok:false, error:'no_user'};
  var ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789', bytes=Utilities.getUuid().replace(/-/g,'') + Utilities.getUuid().replace(/-/g,''), codigo='';
  for(var k=0;k<8;k++) codigo+=ABC.charAt(parseInt(bytes.substr(k*4,4),16) % ABC.length);
  var vence=Date.now()+REINICIO_HORAS*3600000, sh=f.d.sh, H=f.d.H;
  sh.getRange(f.i+1, H.password_hash+1).setValue('reset|'+vence+'|'+_hashClave(codigo));
  _touch(sh,H,f.i);
  _faceBorrarTodo(f.d.data[f.i][H.email]);
  _limpiarFallos(email);
  return {ok:true, codigo:codigo, vence:new Date(vence).toISOString(), email:String(f.d.data[f.i][H.email]||'')};
}
/* Quien cambia SU PROPIO correo recibe una sesión con el nuevo, para seguir dentro; al cambiar el de otra persona, no va ninguna. */
function _setEmail(email, next, ses){
  var f=_findRow(email); if(!f) return {ok:false, error:'no_user'};
  next=_correoLimpio(next); if(!next) return {ok:false, error:'bad_email'};
  if(_findRow(next)) return {ok:false, error:'email_taken'};
  var yo=_filaSesion(ses), propio=!!yo && yo.i===f.i;
  var sh=f.d.sh, H=f.d.H;
  sh.getRange(f.i+1, H.email+1).setValue(next);
  _touch(sh,H,f.i);
  [f.d.data[f.i][H.email], next].forEach(_faceBorrarTodo);   // Face ID va por correo: se activa de nuevo con el nuevo
  if(!propio) return {ok:true};
  var row=f.d.data[f.i].slice(); row[H.email]=next;
  return {ok:true, session:_firmarSesion(_publicProfile(row, H))};
}
function _setPhoto(email, url){
  var f=_findRow(email); if(!f) return {ok:false, error:'no_user'};
  var sh=f.d.sh, H=f.d.H;
  sh.getRange(f.i+1, H.foto+1).setValue(_textoHoja(url));
  _touch(sh,H,f.i);
  return {ok:true};
}

// mismo hash que el importador
function sha256(txt){
  var raw=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(txt), Utilities.Charset.UTF_8);
  return raw.map(function(b){ return ('0'+(b&0xFF).toString(16)).slice(-2); }).join('');
}

/* ═══ SEGURIDAD (fase 1, oct 2026) ═══════════════════════════════════════════
   · Contraseñas con sal: 'v2$<sal>$<hash>' = HMAC-SHA256 iterado (200 vueltas; cada vuelta en Apps Script es lenta). Las antiguas (SHA-256 sin
     sal, 64 hex) siguen valiendo y se convierten solas en el siguiente ingreso correcto.
   · Sesión firmada: el login devuelve "session" = base64url(datos) + '.' + base64url(HMAC-SHA256) con una
     clave secreta (propiedad SESSION_SECRET, se crea sola). No se puede fabricar desde el navegador.
     verify { session } la comprueba y devuelve el perfil vigente; las demás apps la usarán en la fase 1b.
   · Intentos: 5 contraseñas erróneas seguidas bloquean ese correo 15 minutos.
   ════════════════════════════════════════════════════════════════════════ */
var SESION_DIAS = 30, VUELTAS = 200;
function _hex(bytes){ return bytes.map(function(b){ return ('0'+(b&0xFF).toString(16)).slice(-2); }).join(''); }
function _b64u(bytes){ return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/,''); }
// Contraseñas que no se aceptan como nuevas (las iniciales que se repartían y las obvias).
function _claveDebil(x){ x=String(x||'').toLowerCase(); return /^(\d)\1*$/.test(x) || /^(0?123456789?0?|12345678|87654321|password|contrase(n|ñ)a|qwerty\w*|spacio\s*am\d*|spacioam\d*|epi\d*)$/.test(x); }
function _esHashNuevo(h){ return /^v2\$/.test(String(h)); }
function _derivar(clave, sal, vueltas){
  var k=Utilities.computeHmacSha256Signature(String(clave), String(sal), Utilities.Charset.UTF_8), acc=k.slice();
  for (var i=1; i<vueltas; i++){
    k=Utilities.computeHmacSha256Signature(k, Utilities.newBlob(String(sal)).getBytes());
    for (var j=0; j<acc.length; j++) acc[j]^=k[j];
  }
  return _hex(acc);
}
function _hashClave(clave){
  var sal=Utilities.getUuid().replace(/-/g,'').slice(0,16);
  return 'v2$'+sal+'$'+VUELTAS+'$'+_derivar(clave, sal, VUELTAS);
}
function _iguales(a, b){ a=String(a); b=String(b); if(a.length!==b.length) return false; var r=0; for(var i=0;i<a.length;i++) r|=a.charCodeAt(i)^b.charCodeAt(i); return r===0; }
function _claveOk(hash, clave){
  hash=String(hash||''); if(!hash) return false;
  if(_esHashNuevo(hash)){ var p=hash.split('$'); return _iguales(_derivar(clave, p[1], Number(p[2])||VUELTAS), p[3]); }
  return _iguales(hash, sha256(clave));
}
function _secreto(){
  var p=PropertiesService.getScriptProperties(), s=p.getProperty('SESSION_SECRET');
  if(!s){ s=Utilities.getUuid()+Utilities.getUuid(); p.setProperty('SESSION_SECRET', s); }
  return s;
}
function _firmarSesion(prof){
  // p: perfil público completo, para que las apps puedan entrar al instante y comprobar la firma en segundo plano.
  var datos={ e:String(prof.email||'').toLowerCase(), n:prof.nombre||'', apps:prof.apps||{}, p:prof, iat:Date.now(), exp:Date.now()+SESION_DIAS*86400000 };
  var cuerpo=_b64u(Utilities.newBlob(JSON.stringify(datos)).getBytes());
  return cuerpo+'.'+_b64u(Utilities.computeHmacSha256Signature(cuerpo, _secreto()));
}
function _verificarSesion(tok){
  tok=String(tok||''); var i=tok.lastIndexOf('.'); if(i<1) return null;
  var cuerpo=tok.slice(0,i), firma=tok.slice(i+1);
  if(!_iguales(firma, _b64u(Utilities.computeHmacSha256Signature(cuerpo, _secreto())))) return null;
  try{
    var d=JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(cuerpo+'==='.slice((cuerpo.length+3)%4))).getDataAsString());
    if(!d.e || !d.exp || d.exp<Date.now()) return null;
    return d;
  }catch(e){ return null; }
}
function _claveFallos(email){ return 'fail_'+_correoClave(email).slice(0,200); }
function _bloqueado(email){ return Number(CacheService.getScriptCache().get(_claveFallos(email))||0) >= 5; }
function _fallo(email){ var c=CacheService.getScriptCache(), k=_claveFallos(email); c.put(k, String(Number(c.get(k)||0)+1), 900); }
function _limpiarFallos(email){ CacheService.getScriptCache().remove(_claveFallos(email)); }

/* ═══ LECTOR SEGURO DE HOJAS (fase 2, oct 2026) ═══════════════════════════════════════
   Las apps leían las hojas de Google directo desde el navegador (gviz CSV), por eso tenían que ser
   públicas. Ahora sa-sesion.js envía esas lecturas aquí: solo con sesión firmada válida y solo para las
   hojas de Spacio AM. Este script corre como el dueño, así que puede leer hojas PRIVADAS.
   · q: lo que va después de /spreadsheets/d/ en la URL original (id + /gviz/tq?…).
   · La hoja «Control de usuarios» es solo de administradores, y nunca salen password_hash ni email_alterno.
   · De cada hoja salen solo las pestañas de PESTANAS_LECTOR, completas y sin columnas privadas.
   · La hoja ALMA y la pestaña Reservas son de administradores. De las propiedades, quien tiene permiso de Epi recibe el nombre y el wi-fi.
   · Reportes y la hoja de Mi, del administrador principal de Mi.
   · Caché de 30 s por consulta (si el CSV cabe), para no repetir lecturas al abrir varias pantallas.
   ════════════════════════════════════════════════════════════════════════════ */
var HOJAS_PERMITIDAS = {
  '1r5LYE-YZw2_1JCt6919jZlcBf7AkHk5Hf2eIsP_wX2U': 'usuarios',   // Control de usuarios
  '1K8_MUCmJ4_Ks4DMKLSCbua1qC7X6QuilRaMvCquZ7kk': 'alma',       // ALMA (Hub)
  '12TF-FO6vld2VkzDr9YlUnHlNjh4d1u9Ss6qWz3F3KeQ': 'hola',       // Hola / reservas
  '1l9wLH8880NlN9ac2jvne2U6cqej6gycqAD77Z25cLF4': 'epi',        // Mi (Spacio AM 2025): solo el admin principal de Mi (_leeHojaMi)
  '1-SfKC-evkK24qfOrrvIrcDs6ckGAmRzSLS_IYB8cYZg': 'docs'        // Epi / reportes
};
/* Las pestañas de cada hoja que una pantalla lee hoy, con una columna que siempre traen (así se sabe que es esa pestaña).
   La primera es la que sale si no se pide ninguna. Una pantalla que necesite otra la agrega aquí, con su caso en
   .github/lector-hojas.js. */
var PESTANAS_LECTOR = {
  alma: { ALMA_CONTROL:'', ALMA_COLA:'message_id', ALMA_LOG:'pregunta', ALMA_INSTRUCCIONES:'prompt', ALMA_AUTOMEJORA:'borrador_ia',
          ALMA_CONOCIMIENTO:'tema', ALMA_CORREOS:'asunto', ALMA_RESUELTAS:'res_key', ALMA_ESCALAMIENTO:'email' },   // Hub (js/alma-client.js)
  hola: { PropiedadesInfo:'info_json', Reservas:'code', Propiedades:'info_json', PropiedadesInfo_backup:'info_json' },   // Hub y Epi (wi-fi)
  docs: { Reportes:'categoria' },   // Mi (reportes-import.js)
  epi:  { SETUP:'' }                // diagnóstico del lector
};
var COLUMNAS_PRIVADAS = /^(pass|password|contrase(n|ñ)a|pwd|pin|hash|sesi(o|ó)n|session|token|llave|secreto|secret)$|[_ ](hash|token|pin|secret|secreto|llave)$|^(codigo|código|clave|pin)[_ ](de[_ ])?(la[_ ])?(puerta|acceso|cerradura)$|^(door|lock|access)[_ ]?code$/i;
function _hoja(ses, q){
  if(!ses) return {ok:false, error:'session'};
  q=String(q||'');
  var m=/^([A-Za-z0-9_-]{30,60})\/gviz\/tq(\?[^#]*)?$/.exec(q);
  if(!m) return {ok:false, error:'consulta'};
  var id=m[1], tipo=HOJAS_PERMITIDAS[id];
  if(!tipo) return {ok:false, error:'hoja_no_permitida'};
  /* Quién pide, según Control de usuarios hoy y antes de mirar la caché. Reportes los muestra Mi a su administrador principal; las
     propiedades de Hola, a los administradores y a quien tiene permiso de Epi (wi-fi). */
  var yo=_filaSesion(ses), fila=yo && yo.d.data[yo.i], papel=_papelDe(yo);
  var puede=!!fila && fila[yo.d.H.estado]!=='suspendido' && (tipo==='epi' || tipo==='docs' ? _leeHojaMi(yo) : !!papel || (tipo==='hola' && !!String(fila[yo.d.H.perm_epi]||'').trim()));
  if(!puede) return {ok:false, error:'hoja_no_permitida'};
  /* Control de usuarios se lee siempre con una sola consulta, la pestaña completa: la que usan usuarios.html y el Hub. */
  if(tipo==='usuarios'){ q=id+'/gviz/tq?tqx=out:csv&sheet='+SHEET_TAB+'&headers=1'; m=[q, id, '?tqx=out:csv&sheet='+SHEET_TAB]; }
  /* Las demás, igual: la pestaña completa y solo si está en la lista. El «_» del Hub (pedir lo de ahora) solo separa la caché. */
  var pest='', extra='|'+(papel||'equipo')+'|';   // la marca de la caché: el papel siempre primero
  if(tipo!=='usuarios'){
    var pedido=_pedidoHoja(m[2]); pest=_pestanaLector(tipo, pedido); if(!pest || (pest==='Reservas' && !papel)) return {ok:false, error:'hoja_no_permitida'};
    var qs='?tqx=out:csv&sheet='+encodeURIComponent(pest); q=id+'/gviz/tq'+qs+'&headers=1'; m=[q, id, qs]; extra+=/^\d{1,20}$/.test(pedido._||'') ? pedido._ : '';
  }
  var cache=CacheService.getScriptCache(), ck='h_'+Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, q+extra)).slice(0,40);
  var hit=cache.get(ck); if(hit!=null) return {ok:true, csv:hit, cache:true};
  var t0=Date.now(), code=0, csv='';
  try{
    var r=UrlFetchApp.fetch('https://docs.google.com/spreadsheets/d/'+q, { muteHttpExceptions:true, followRedirects:true,
      headers:{ Authorization:'Bearer '+ScriptApp.getOAuthToken() } });
    code=r.getResponseCode(); csv=r.getContentText();
  }catch(e){ code=-1; csv=''; _lectorError(q, 'fetch: '+e, Date.now()-t0); }
  if(code>=300 || code<0 || /^\s*</.test(csv)){
    // Respaldo: si gviz falla (límite de Google, error temporal), se lee la pestaña directo con SpreadsheetApp.
    // Solo para lecturas de pestaña completa (sin consulta tq), que es lo que piden casi todas las apps.
    _lectorError(q, 'gviz '+code, Date.now()-t0);
    var alt=_hojaDirecta(id, m[2]||'');
    if(alt==null) return {ok:false, error:'google_'+code};
    csv=alt;
  }
  if(tipo==='usuarios') csv=_usuariosPara(csv, papel);
  else csv=_soloPestana(csv, tipo, pest);
  if(tipo==='hola' && !papel) csv=_soloWifi(csv);
  if(csv.length<90000){ try{ cache.put(ck, csv, 30); }catch(e){} }
  return {ok:true, csv:csv};
}
/* La hoja de Mi es privada (14-nov-2026): tiene SETUP (correos de los socios) y los números del negocio. Mi la lee por su
   propio Apps Script (leerHojas), que le da a cada quien solo lo suyo, y Epi pide solo nombre + enlace al suyo. Por aquí
   la lee entera solo el administrador principal de Mi (hoy, el diagnóstico del lector); antes la leía cualquier sesión
   firmada, de cualquier app y de cualquier socio. Se mira su permiso de hoy en Control de usuarios, no el de la sesión. */
function _leeHojaMi(f){
  if(!f) return false;
  var row=f.d.data[f.i], H=f.d.H;
  return row[H.estado]!=='suspendido' && H.perm_mi!=null && String(row[H.perm_mi]||'')==='admin_principal';
}
function _lectorError(q, err, ms){
  try{ var c=CacheService.getScriptCache(), l=[]; try{ l=JSON.parse(c.get('lector_err')||'[]'); }catch(e){}
    l.unshift({ t:new Date().toISOString(), q:String(q).replace(/^[^\/]+/, function(x){ return (HOJAS_PERMITIDAS[x]||'?'); }).slice(0,120), err:String(err).slice(0,120), ms:ms });
    c.put('lector_err', JSON.stringify(l.slice(0,40)), 21600); }catch(e){}
}
/* Control de usuarios: el administrador principal lee la tabla sin contraseñas ni correos alternos; el secundario, solo correo,
   nombre, estado y permisos (lo que usa el Hub); los demás, nada. Se mira su permiso de hoy en la hoja, no el de la sesión. */
function _papelUsuarios(ses){
  return _papelDe(_filaSesion(ses));
}
function _papelDe(f){
  if(!f) return '';
  var row=f.d.data[f.i], H=f.d.H; if(row[H.estado]==='suspendido') return '';
  var roles=APP_KEYS.map(function(a){ var i=H['perm_'+a]; return i==null ? '' : String(row[i]||''); });
  return ROLES_ADMIN.filter(function(r){ return roles.indexOf(r)>=0; })[0]||'';
}
function _usuariosPara(csv, papel){
  var filas=Utilities.parseCsv(csv); if(!filas.length) return '';
  var van=filas[0].map(function(h){ h=String(h).trim().toLowerCase(); return papel==='admin_principal' ? h!=='email_alterno' && !COLUMNAS_PRIVADAS.test(h) : /^(email|nombre|estado|perm_[a-z0-9]+)$/.test(h); });
  return _csv(filas.map(function(f){ return f.filter(function(c,i){ return van[i]; }); }));
}
function _pedidoHoja(qs){
  var p={}; String(qs||'').replace(/^\?/,'').split('&').forEach(function(kv){ if(!kv) return; var i=kv.indexOf('='), t=function(x){ try{ return decodeURIComponent(x.replace(/\+/g,' ')); }catch(e){ return x; } };
    p[t(kv.slice(0,i<0?kv.length:i))]=t(i<0?'':kv.slice(i+1)); });
  return p;
}
/* El nombre de la pestaña como está en la lista, o '' si no está. */
function _pestanaLector(tipo, p){
  var l=Object.keys(PESTANAS_LECTOR[tipo]||{}); if(p.gid) return '';
  if(!p.sheet) return l[0]||'';
  return l.filter(function(n){ return n.toLowerCase()===String(p.sheet).trim().toLowerCase(); })[0]||'';
}
/* Si lo que llegó no es esa pestaña (no existe o está vacía), sale vacío. ALMA_CONTROL se lee por posición: sus dos primeras columnas. */
function _soloPestana(csv, tipo, pest){
  var filas=Utilities.parseCsv(csv); if(!filas.length) return '';
  var cab=filas[0].map(function(h){ return String(h).trim().toLowerCase(); }), marca=PESTANAS_LECTOR[tipo][pest];
  if(marca && cab.indexOf(marca)<0) return '';
  if(pest==='ALMA_CONTROL') return filas.some(function(f){ return /(^|\s)TOGGLE(\s|$)/i.test(String(f[0])); }) ? _csv(filas.map(function(f){ return f.slice(0,2); })) : '';
  var van=cab.map(function(h){ return !COLUMNAS_PRIVADAS.test(h) && !(tipo!=='alma' && h==='clave'); });
  return van.every(Boolean) ? csv : _csv(filas.map(function(f){ return f.filter(function(c,i){ return van[i]; }); }));
}
/* De las pestañas de propiedades, a quien no es administrador: el nombre y el wi-fi (red, contraseña y nota), buscados igual que en Epi
   (wifiDeFicha en app.jsx): el primero que aparece, a cualquier profundidad hasta 4 y con sus otros nombres. */
var CAMPOS_WIFI = { wifiNet:/^(wifi ?net|wifi ?name|wifi ?ssid|ssid|wifi ?red|red ?wifi)$/, wifiPass:/^(wifi ?pass|wifi ?password|wifi ?clave|clave ?wifi|contrasena ?wifi)$/, wifiNote:/^wifi ?note$/ };
function _soloWifi(csv){
  var filas=csv ? Utilities.parseCsv(csv) : []; if(!filas.length) return '';
  var cab=filas[0].map(function(h){ return String(h).trim().toLowerCase(); }), j=cab.indexOf('info_json'); if(j<0) return '';
  var n=cab.map(function(h){ return /^(property[ _]?name|propiedad|apartamento|nombre|property|unidad)$/.test(h); }).indexOf(true); if(n<0) n=1;
  return _csv([['property_name','info_json']].concat(filas.slice(1).map(function(f){
    var o=null, w={}; try{ o=JSON.parse(f[j]||'{}'); }catch(e){}
    (function ve(x, d){
      if(!x || typeof x!=='object' || d>4) return;
      Object.keys(x).forEach(function(k){
        var v=x[k], t=k.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9@.+\s]/g,' ').replace(/\s+/g,' ').trim();
        if(typeof v!=='string') return ve(v, d+1);
        var c=Object.keys(CAMPOS_WIFI).filter(function(q){ return !w[q] && CAMPOS_WIFI[q].test(t); })[0]; if(c) w[c]=v.trim();
      });
    })(o, 0);
    return [f[n], JSON.stringify(w)];
  })));
}
function _csv(filas){ return filas.map(function(f){ return f.map(function(c){ c=String(c); return /[",\n\r]/.test(c) ? '"'+c.replace(/"/g,'""')+'"' : c; }).join(','); }).join('\n'); }
function _hojaDirecta(id, qs){
  try{
    var p=_pedidoHoja(qs);
    if(p.tq || (p.tqx && !/out:csv/.test(p.tqx))) return null;      // consultas gviz: no se emulan
    var ss=SpreadsheetApp.openById(id), sh=p.sheet ? ss.getSheetByName(p.sheet) : (p.gid ? ss.getSheets().filter(function(x){ return String(x.getSheetId())===String(p.gid); })[0] : ss.getSheets()[0]);
    if(!sh) return null;
    var v=sh.getDataRange().getDisplayValues();
    return v.map(function(row){ return row.map(function(x){ return '"'+String(x).replace(/"/g,'""')+'"'; }).join(','); }).join('\n');
  }catch(e){ _lectorError(id, 'directa: '+e, 0); return null; }
}
// Diagnóstico para el robot: por app, cuántos usuarios activos tienen contraseña, cuántos no y cuántos en reinicio.
// Solo cuentas, sin correos ni nombres.
function _diagClaves(token){
  if(!_diagLector(token).ok) return {ok:false, error:'token'};
  var d=_all(), out={};
  for(var i=1;i<d.data.length;i++){
    var row=d.data[i], H=d.H; if(!row[H.email] || row[H.estado]==='suspendido') continue;
    var h=String(row[H.password_hash]||''), tipo=!h?'sin_clave':(_esReinicio(h)?'reinicio':'con_clave');
    APP_KEYS.forEach(function(a){ if(!row[H['perm_'+a]]) return; out[a]=out[a]||{con_clave:0,sin_clave:0,reinicio:0}; out[a][tipo]++; });
  }
  return {ok:true, apps:out};
}
// Diagnóstico para el robot (llave por hash): últimos errores del lector.
function _diagLector(token){
  var h=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(token||''), Utilities.Charset.UTF_8).map(function(b){ return ('0'+(b&0xff).toString(16)).slice(-2); }).join('');
  if(h!=='b0d3ca9d3adb76025e4b4289181cb6300d7769a1d53a2a0c91636df9e0c65ed5') return {ok:false, error:'token'};
  return {ok:true, errores: JSON.parse(CacheService.getScriptCache().get('lector_err')||'[]')};
}
/* Ejecútala UNA vez desde el editor tras publicar esta versión: concede el permiso nuevo de leer hojas
   y conectarse a Google (UrlFetch). Sin esto el lector responde error de autorización. */
function autorizarLectorHojas(){
  var r=UrlFetchApp.fetch('https://docs.google.com/spreadsheets/d/1r5LYE-YZw2_1JCt6919jZlcBf7AkHk5Hf2eIsP_wX2U/gviz/tq?tqx=out:csv&tq=select%20A%20limit%201',
    { headers:{ Authorization:'Bearer '+ScriptApp.getOAuthToken() }, muteHttpExceptions:true });
  console.log('Lector de hojas: HTTP '+r.getResponseCode()+(r.getResponseCode()===200?' · listo':' · revisa permisos'));
}

// ---- Correos secundarios de los socios (Mi) ----
// Mi guarda en SETUP, por propiedad, «User email» (principal) y «secondary user email» (varios, separados por coma).
// Mapa secundario → principal, en caché 10 min. Así el socio entra al login unificado con cualquiera de sus correos.
var MI_SETUP_ID = '1l9wLH8880NlN9ac2jvne2U6cqej6gycqAD77Z25cLF4';
function _alternosMi(){
  var c=CacheService.getScriptCache(), v=c.get('alt_mi'); if(v){ try{ return JSON.parse(v); }catch(e){} }
  var out={};
  try{
    var sh=SpreadsheetApp.openById(MI_SETUP_ID).getSheetByName('SETUP'), data=sh.getDataRange().getValues();
    var h=data[0].map(function(x){ return String(x).trim().toLowerCase(); }), cp=h.indexOf('user email'), cs=h.indexOf('secondary user email');
    if(cp>=0 && cs>=0) for(var i=1;i<data.length;i++){
      var p=String(data[i][cp]||'').trim().toLowerCase(); if(p.indexOf('@')<0) continue;
      String(data[i][cs]||'').toLowerCase().split(/[\s,;]+/).forEach(function(a){ if(a.indexOf('@')>0 && a!==p && !out[a]) out[a]=p; });
    }
  }catch(e){ console.error('alternosMi: '+e); return {}; }
  try{ c.put('alt_mi', JSON.stringify(out), 600); }catch(e){}
  return out;
}
// Robot: cuántos secundarios hay en Mi, cuántos llevan a un usuario existente, y conflictos (sin datos personales).
function _diagAlternos(token){
  if(!_diagLector(token).ok) return {ok:false, error:'token'};
  CacheService.getScriptCache().remove('alt_mi');
  var m=_alternosMi(), d=_all(), prin={}, alt={};
  for(var i=1;i<d.data.length;i++){
    prin[String(d.data[i][d.H.email]).toLowerCase()]=1;
    if(d.H.email_alterno!=null) String(d.data[i][d.H.email_alterno]||'').toLowerCase().split(/[\s,;]+/).forEach(function(a){ if(a) alt[a]=1; });
  }
  var r={secundarios:0, socios:0, llevan_a_usuario:0, principal_sin_usuario:0, ya_en_alterno:0, es_principal_de_otro:0}, vistos={};
  Object.keys(m).forEach(function(a){
    r.secundarios++; if(!vistos[m[a]]){ vistos[m[a]]=1; r.socios++; }
    if(prin[a]) r.es_principal_de_otro++;
    else if(prin[m[a]]) r.llevan_a_usuario++; else r.principal_sin_usuario++;
    if(alt[a]) r.ya_en_alterno++;
  });
  // Socios cuyo correo principal de Mi no existe en el login: código de socio y propiedades (sin correos).
  var sinUsuario=[];
  try{
    var data=SpreadsheetApp.openById(MI_SETUP_ID).getSheetByName('SETUP').getDataRange().getValues(), h=data[0].map(function(x){ return String(x).trim().toLowerCase(); });
    var cp=h.indexOf('user email'), cu=h.indexOf('usuario id'), cn=h.indexOf('property_name'), porSocio={};
    if(cn<0) cn=h.indexOf('property name');
    for(var i=1;i<data.length;i++){
      var p=String(data[i][cp]||'').trim().toLowerCase(); if(p.indexOf('@')<0 || prin[p]) continue;
      var k=String(data[i][cu]||'').trim()||'(sin código)'; porSocio[k]=porSocio[k]||{socio:k, propiedades:[], tiene_secundario:false};
      var pn=String(data[i][cn]||'').trim(); if(pn && porSocio[k].propiedades.indexOf(pn)<0) porSocio[k].propiedades.push(pn);
      if(Object.keys(m).some(function(a){ return m[a]===p; })) porSocio[k].tiene_secundario=true;
    }
    sinUsuario=Object.keys(porSocio).map(function(k){ return porSocio[k]; });
  }catch(e){ sinUsuario=[{error:String(e)}]; }
  return {ok:true, mi:r, socios_sin_usuario:sinUsuario};
}

// Robot, solo lectura: cómo están los correos de Control de usuarios. Solo cantidades y sí/no, sin correos ni nombres.
function _diagCorreos(token){
  if(!_diagLector(token).ok) return {ok:false, error:'token'};
  var d=_all(), H=d.H, formulas=d.sh.getDataRange().getFormulas(), mi=_alternosMi(), prin={}, alt={};
  var lista=function(x){ return String(x||'').toLowerCase().split(/[\s,;]+/).filter(String); };
  var suma=function(m, k, i){ m[k]=m[k]||[]; if(m[k].indexOf(i)<0) m[k].push(i); };
  var alternos=function(i){ return H.email_alterno!=null ? lista(d.data[i][H.email_alterno]) : []; };
  var esFormula=function(i, c){ return c!=null && (!!(formulas[i]||[])[c] || /^\s*[=+@\-]/.test(String(d.data[i][c]||''))); };
  var r={filas:0, sin_correo:0, principal_es_alterno_de_otra:0, principales_repetidos:0, alternos_repetidos:0, con_formula:0,
         principales_mal_formados:0, alternos_mal_formados:0, administradores:0, administradores_con_alterno:0, correos_de_administradores_sin_fila:0, user_id_repetidos:0, user_id_vacios:0}, ids={};
  for(var i=1;i<d.data.length;i++){
    if(!d.data[i].some(function(v){ return String(v)!==''; })) continue;
    r.filas++;
    var uid=String(d.data[i][H.user_id]||'').trim(); if(uid) suma(ids, uid, i); else r.user_id_vacios++;
    var k=_correoClave(d.data[i][H.email]);
    if(!k) r.sin_correo++; else { suma(prin, k, i); if(!_correoLimpio(k)) r.principales_mal_formados++; }
    alternos(i).forEach(function(a){ suma(alt, a, i); if(!_correoLimpio(a)) r.alternos_mal_formados++; });
    if(esFormula(i, H.email) || esFormula(i, H.email_alterno)) r.con_formula++;
  }
  Object.keys(prin).forEach(function(k){
    if(prin[k].length>1) r.principales_repetidos++;
    prin[k].forEach(function(i){ if((alt[k]||[]).some(function(j){ return j!==i; })) r.principal_es_alterno_de_otra++; });
  });
  Object.keys(alt).forEach(function(k){ if(alt[k].length>1) r.alternos_repetidos++; });
  Object.keys(ids).forEach(function(k){ if(ids[k].length>1) r.user_id_repetidos++; });
  // Los demás correos de cada administrador (alternos de aquí y secundarios de Mi) que no tienen una fila propia.
  var sueltos={};
  for(var j=1;j<d.data.length;j++){
    if(!APP_KEYS.some(function(a){ return ROLES_ADMIN.indexOf(String(d.data[j][H['perm_'+a]]||''))>=0; })) continue;
    var suyo=_correoClave(d.data[j][H.email]), otros=alternos(j);
    r.administradores++; if(otros.length) r.administradores_con_alterno++;
    otros.concat(Object.keys(mi).filter(function(a){ return suyo && _correoClave(mi[a])===suyo; })).forEach(function(a){ if(!prin[a]) sueltos[a]=1; });
  }
  r.correos_de_administradores_sin_fila=Object.keys(sueltos).length;
  r.hay_que_revisar=!!(r.principal_es_alterno_de_otra || r.principales_repetidos || r.alternos_repetidos || r.con_formula || r.principales_mal_formados || r.alternos_mal_formados || r.user_id_repetidos);
  return {ok:true, correos:r};
}

// ---- Socios de Mi sin usuario por correo (robot) ----
// Control de usuarios manda: si el socio ya existe ahí (user_id = su código «Socio_###»), su correo es el bueno y se
// escribe en Mi (SETUP · User email), dejando el correo viejo de Mi como secundario para que siga sirviendo.
// Si no existe, se da de alta con el correo de Mi como socio de Mi (sin contraseña: la crea en su primer ingreso).
// aplicar=false (por defecto) solo informa, sin datos personales.
function _resolverSocios(token, aplicar){
  if(!_diagLector(token).ok) return {ok:false, error:'token'};
  var d=_all(), H=d.H, porCorreo={}, porId={};
  var norm=function(x){ return String(x||'').replace(/\s+/g,'').toLowerCase(); };
  var lista=function(x){ return String(x||'').toLowerCase().split(/[\s,;]+/).map(norm).filter(function(e){ return e.indexOf('@')>0; }); };
  for(var i=1;i<d.data.length;i++){
    lista(d.data[i][H.email]).forEach(function(e){ porCorreo[e]=porCorreo[e]!=null?porCorreo[e]:i; });
    if(H.email_alterno!=null) lista(d.data[i][H.email_alterno]).forEach(function(e){ if(porCorreo[e]==null) porCorreo[e]=i; });
    var uid=norm(d.data[i][H.user_id]); if(uid) porId[uid]=i;
  }
  var ms=SpreadsheetApp.openById(MI_SETUP_ID).getSheetByName('SETUP'), md=ms.getDataRange().getValues(), mh=md[0].map(function(x){ return String(x).trim().toLowerCase(); });
  var cp=mh.indexOf('user email'), cs=mh.indexOf('secondary user email'), cu=mh.indexOf('usuario id');
  var socios={};
  for(var r=1;r<md.length;r++){
    var code=String(md[r][cu]||'').trim(), ps=lista(md[r][cp]); if(!code || !ps.length) continue;
    if(String(md[r][cp]).trim().toLowerCase()===ps[0] && ps.length===1 && porCorreo[ps[0]]!=null && norm(d.data[porCorreo[ps[0]]][H.email])===ps[0]) continue;   // ya cuadra exacto
    var s=(socios[code]=socios[code]||{code:code, correos:{}, filas:[]}); s.filas.push(r);
    ps.concat(cs>=0?lista(md[r][cs]):[]).forEach(function(e){ s.correos[e]=1; });
  }
  var out=[];
  Object.keys(socios).forEach(function(code){
    var s=socios[code], k=null, via='';
    if(porId[norm(code)]!=null){ k=porId[norm(code)]; via='código de socio'; }
    else Object.keys(s.correos).some(function(e){ if(porCorreo[e]!=null){ k=porCorreo[e]; via=norm(d.data[k][H.email])===e?'correo (con espacios o mayúsculas distintas, o un secundario de Mi)':'correo alterno de Control'; return true; } return false; });
    if(k!=null){
      var correo=String(d.data[k][H.email]||'').trim();
      out.push({socio:code, existe:true, encontrado_por:via, accion:'escribir en Mi el correo de Control de usuarios', filas_mi:s.filas.length});
      if(aplicar) s.filas.forEach(function(r){
        var viejo=lista(md[r][cp]), sec=(cs>=0?lista(md[r][cs]):[]).concat(viejo).filter(function(x,i,a){ return x!==norm(correo) && a.indexOf(x)===i; });
        ms.getRange(r+1, cp+1).setValue(correo);
        if(cs>=0) ms.getRange(r+1, cs+1).setValue(sec.join(', '));
      });
    } else {
      var correoMi=_correoLimpio(lista(md[s.filas[0]][cp])[0]);
      if(!correoMi){ out.push({socio:code, existe:false, accion:'nada: el correo de Mi no tiene forma válida', filas_mi:s.filas.length}); return; }
      out.push({socio:code, existe:false, accion:'dar de alta con el correo de Mi', filas_mi:s.filas.length});
      if(aplicar){
        var fila=d.data[0].map(function(){ return ''; }), put=function(c,v){ if(H[c]!=null) fila[H[c]]=v; };
        put('user_id', code); put('nombre', code); put('email', correoMi); put('estado','activo'); put('es_dueno','sí'); put('es_socio','sí'); put('perm_mi','socio');
        put('creado', new Date()); put('actualizado', new Date());
        d.sh.appendRow(fila);
      }
    }
  });
  if(aplicar) CacheService.getScriptCache().remove('alt_mi');
  return {ok:true, aplicado:!!aplicar, socios:out};
}

/* Robot: usuario de contabilidad de Mi (perm_mi = contador → Mi solo le muestra Contabilidad). Entra con el correo
   principal o con cualquiera de los alternos. Sin contraseña: en su primer ingreso Mi le pide crearla.
   Sin aplicar, solo dice qué haría. */
function _crearContador(token, email, alternos, nombre, aplicar){
  if(!_diagLector(token).ok) return {ok:false, error:'token'};
  email=_correoLimpio(email); if(!email) return {ok:false, error:'bad_email'};
  var alt=[].concat(alternos||[]).map(_correoLimpio).filter(function(x){ return x && x!==email; });
  var d=_all(), sh=d.sh, H=d.H, f=_findRow(email);
  if(H.perm_mi==null) return {ok:false, error:'sin columna perm_mi'};
  if(f){
    var prev=String(f.d.data[f.i][H.perm_mi]||'');
    if(ROLES_ADMIN.indexOf(prev)>=0) return {ok:false, error:'ese correo ya es administrador; no se cambia'};
    if(!aplicar) return {ok:true, existe:true, perm_mi_actual:prev||'(ninguno)', haria:'perm_mi = contador y agregar alternos'};
    sh.getRange(f.i+1, H.perm_mi+1).setValue('contador');
    if(H.email_alterno!=null && alt.length){ var ya=String(f.d.data[f.i][H.email_alterno]||'').toLowerCase().split(/[\s,;]+/).filter(Boolean); sh.getRange(f.i+1, H.email_alterno+1).setValue(ya.concat(alt).filter(function(x,i,a){ return a.indexOf(x)===i; }).join(', ')); }
    if(String(f.d.data[f.i][H.estado]||'')==='suspendido') sh.getRange(f.i+1, H.estado+1).setValue('activo');
    return {ok:true, actualizado:true};
  }
  if(!aplicar) return {ok:true, existe:false, haria:'crear usuario contador', alternos:alt.length, columna_alterno:H.email_alterno!=null};
  nombre=_textoHoja(nombre)||'Contabilidad';
  var row=[]; for(var k=0;k<sh.getLastColumn();k++) row.push('');
  var set=function(col, v){ if(H[col]!=null) row[H[col]]=v; };
  set('user_id', 'U-' + Utilities.getUuid().slice(0, 8).toUpperCase()); set('nombre', nombre); set('email', email);
  set('primer_nombre', nombre.split(/\s+/)[0]||''); set('estado', 'activo'); set('es_dueno', 'no'); set('es_socio', 'no');
  set('perm_mi', 'contador'); set('password_hash', ''); set('actualizado', new Date());
  if(H.email_alterno!=null) set('email_alterno', alt.join(', '));
  sh.appendRow(row);
  CacheService.getScriptCache().remove('alt_mi');
  return {ok:true, creado:true};
}

/* Ayudante de socio (nov 2026): la persona que ayuda a un socio (p. ej. a subir facturas) entra a Mi con SU usuario
   (su correo y su contraseña) y ve las mismas propiedades del socio. No es un correo secundario del socio: ese entra
   a la fila del socio, con la contraseña del socio. Dos pasos, en este orden:
   1) su fila en Control de usuarios (perm_mi socio, es_socio no, sin contraseña: la crea en su primer ingreso);
   2) su correo en «secondary user email» de cada fila de SETUP del socio (así Mi la liga al socio por correo).
   El orden importa: _findRow busca primero el correo directo; si el correo llegara a SETUP sin fila propia, entraría
   como el socio. No toca a un administrador, a un socio o dueño, ni el correo alterno de otro usuario.
   Sin aplicar, solo dice qué haría. */
function _accesoAyudanteMi(socioEmail, ayudanteEmail, nombre, aplicar){
  var norm=function(x){ return String(x||'').replace(/\s+/g,'').toLowerCase(); };
  var lista=function(x){ return String(x||'').toLowerCase().split(/[\s,;]+/).map(norm).filter(function(e){ return e.indexOf('@')>0; }); };
  var socio=norm(socioEmail), ayu=_correoLimpio(ayudanteEmail); nombre=_textoHoja(nombre).replace(/\s+/g,' ');
  if(socio.indexOf('@')<1 || !ayu) return {ok:false, error:'bad_email'};
  if(!nombre) return {ok:false, error:'needs_name'};
  var d=_all(), sh=d.sh, H=d.H;
  if(H.perm_mi==null) return {ok:false, error:'sin columna perm_mi'};
  // Todos los correos y el código del socio: así sirve cualquiera de sus correos (principal, alterno o secundario de Mi).
  var correosSocio={}, codigosSocio={}, fs=_findRow(socio), alt=_alternosMi();
  correosSocio[socio]=1; if(alt[socio]) correosSocio[alt[socio]]=1;
  if(fs){
    var rs=fs.d.data[fs.i];
    lista(rs[H.email]).concat(H.email_alterno!=null ? lista(rs[H.email_alterno]) : []).forEach(function(e){ correosSocio[e]=1; });
    if(norm(rs[H.user_id])) codigosSocio[norm(rs[H.user_id])]=1;
  }
  if(correosSocio[ayu]) return {ok:false, error:'ese correo es del mismo socio'};
  // El ayudante: su fila directa (si ya existe) y que su correo no sea de otro usuario.
  var fila=-1;
  for(var i=1;i<d.data.length;i++){
    var r=d.data[i];
    if(norm(r[H.email])===ayu){ fila=i; continue; }
    if(H.email_alterno!=null && lista(r[H.email_alterno]).indexOf(ayu)>=0) return {ok:false, error:'ese correo ya es el correo alterno de otro usuario'};
  }
  var permPrev='';
  if(fila>=0){
    var ra=d.data[fila];
    if(APP_KEYS.some(function(a){ return ROLES_ADMIN.indexOf(String(ra[H['perm_'+a]]||''))>=0; })) return {ok:false, error:'ese correo es de un administrador; no se cambia'};
    if(ra[H.es_socio]==='sí' || ra[H.es_dueno]==='sí') return {ok:false, error:'ese correo es de un socio o dueño; no se cambia'};
    permPrev=String(ra[H.perm_mi]||'');
    if(permPrev && permPrev!=='socio') return {ok:false, error:'ese usuario ya tiene otro acceso a Mi ('+permPrev+'); no se cambia'};
  }
  // Las filas del socio en Mi (SETUP): por cualquiera de sus correos principales o por su código de socio.
  var ms=SpreadsheetApp.openById(MI_SETUP_ID).getSheetByName('SETUP'), md=ms.getDataRange().getValues(), mh=md[0].map(function(x){ return String(x).trim().toLowerCase(); });
  var cp=mh.indexOf('user email'), cs=mh.indexOf('secondary user email'), cu=mh.indexOf('usuario id'), cn=mh.indexOf('property_name');
  if(cn<0) cn=mh.indexOf('property name');
  if(cp<0 || cs<0) return {ok:false, error:'SETUP de Mi sin columnas de correo'};
  var filasMi=[], deOtro=false;
  for(var m=1;m<md.length;m++){
    var ps=lista(md[m][cp]), code=cu>=0 ? norm(md[m][cu]) : '';
    if(ps.some(function(e){ return correosSocio[e]; }) || (code && codigosSocio[code])) filasMi.push(m);
    else if(ps.indexOf(ayu)>=0 || lista(md[m][cs]).indexOf(ayu)>=0) deOtro=true;
  }
  if(!filasMi.length) return {ok:false, error:'no encontré propiedades de ese socio en Mi'};
  if(deOtro) return {ok:false, error:'ese correo ya está en las propiedades de otro socio en Mi'};
  var faltan=filasMi.filter(function(m){ return lista(md[m][cs]).indexOf(ayu)<0; });
  var propiedades=cn<0 ? [] : filasMi.map(function(m){ return String(md[m][cn]||'').trim(); }).filter(function(p, k, a){ return p && a.indexOf(p)===k; });
  var plan={ usuario: fila<0 ? 'crear' : (permPrev==='socio' ? 'ya existe' : 'ya existe; se le da acceso a Mi'),
             propiedades: propiedades, filas_mi: filasMi.length, filas_por_agregar: faltan.length };
  if(!aplicar) return {ok:true, aplicado:false, plan:plan};
  // 1) Su fila primero (ver arriba por qué).
  var nota='Ayudante de socio: '+(fs ? String(fs.d.data[fs.i][H.email]||socio) : socio)+' ('+Utilities.formatDate(new Date(), 'America/Guatemala', 'yyyy-MM-dd')+')';
  if(fila<0){
    var row=[]; for(var k=0;k<sh.getLastColumn();k++) row.push('');
    var set=function(col, v){ if(H[col]!=null) row[H[col]]=v; }, partes=nombre.split(' ');
    set('user_id', 'U-' + Utilities.getUuid().slice(0, 8).toUpperCase()); set('nombre', nombre); set('email', ayu);
    set('primer_nombre', partes[0]||''); set('primer_apellido', partes.length>1 ? partes[partes.length-1] : '');
    set('estado', 'activo'); set('es_dueno', 'no'); set('es_socio', 'no'); set('perm_mi', 'socio'); set('password_hash', '');
    set('notas', nota); set('creado', new Date()); set('actualizado', new Date());
    sh.appendRow(row);
  } else {
    if(!permPrev) sh.getRange(fila+1, H.perm_mi+1).setValue('socio');
    if(String(d.data[fila][H.estado]||'')==='suspendido') sh.getRange(fila+1, H.estado+1).setValue('activo');
    if(H.notas!=null && String(d.data[fila][H.notas]||'').indexOf(nota.split(' (')[0])<0) sh.getRange(fila+1, H.notas+1).setValue([String(d.data[fila][H.notas]||'').trim(), nota].filter(String).join(' · '));
    _touch(sh, H, fila);
  }
  SpreadsheetApp.flush();
  // 2) Su correo como secundario en las filas del socio en Mi, sin repetir y sin tocar lo que ya había.
  faltan.forEach(function(m){
    var prev=String(md[m][cs]||'').trim().replace(/[\s,;]+$/,'');
    ms.getRange(m+1, cs+1).setValue(prev ? prev+', '+ayu : ayu);
  });
  CacheService.getScriptCache().remove('alt_mi');
  return {ok:true, aplicado:true, plan:plan};
}


/* ═══ ENTRAR CON GOOGLE Y CON FACE ID (oct 2026) ═══════════════════════════════════════
   Formas alternativas de entrar: la contraseña sigue igual. El usuario es el mismo de siempre, el de esta hoja
   (correo principal o alterno), así que la misma persona entra igual en todas las apps.
   · Google: la app manda el ID token de Google; se verifica con Google y que sea de nuestro Client ID
     (propiedad GOOGLE_CLIENT_IDS, separados por coma; por defecto el de The Gentle Stoic Parent).
   · Face ID: con la sesión abierta, el dispositivo pide una llave larga y la guarda; el teléfono solo la usa
     después de pasar Face ID (passkey del dispositivo). Aquí se guarda solo su huella. Cambiar o reiniciar la
     contraseña borra todas las llaves de esa persona.
   ════════════════════════════════════════════════════════════════════════════ */
var GOOGLE_CLIENT_ID_GSP = '946315464909-i0uptgcvbpqnspnjp5a0o4a7dnpi0ngi.apps.googleusercontent.com';
function _googleIds(){ return String(PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_IDS') || GOOGLE_CLIENT_ID_GSP).split(/[\s,;]+/).filter(String); }
function _entrarComo(email){
  var f=_findRow(email); if(!f) return {ok:false, error:'no_user'};
  var row=f.d.data[f.i], H=f.d.H;
  if(row[H.estado]==='suspendido') return {ok:false, error:'suspended'};
  var prof=_publicProfile(row, H);
  return {ok:true, profile:prof, session:_firmarSesion(prof)};
}
function _googleLogin(credential){
  credential=String(credential||''); if(!credential) return {ok:false, error:'google'};
  var t;
  try{
    var r=UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token='+encodeURIComponent(credential), {muteHttpExceptions:true});
    if(r.getResponseCode()!==200) return {ok:false, error:'google'};
    t=JSON.parse(r.getContentText()||'{}');
    _googleLlavesRefrescar();
  }catch(e){
    /* Sin llamadas a internet (cupo diario de Google agotado, 17-nov-2026): se comprueba la firma del token aquí. */
    t=_googleTokenLocal(credential); if(!t) return {ok:false, error:'google'};
  }
  if(_googleIds().indexOf(String(t.aud))<0) return {ok:false, error:'google_client'};
  if(String(t.email_verified)!=='true' || !t.email || Number(t.exp)*1000<Date.now()) return {ok:false, error:'google'};
  return _entrarComo(String(t.email).toLowerCase());
}
/* Comprobación local del ID token de Google (RS256), para cuando Google no deja llamar a internet (cupo diario agotado).
   Usa las llaves PÚBLICAS de Google (googleapis.com/oauth2/v3/certs): las guardadas en GOOGLE_LLAVES (se renuevan cada
   6 h cuando sí hay cupo) y, si no hay, las de GOOGLE_LLAVES_SEMILLA. Revisa firma, emisor; aud, correo verificado y
   vencimiento los revisa _googleLogin igual que con tokeninfo. Un token sin firma válida o con llave desconocida: null. */
var GOOGLE_LLAVES_SEMILLA=[   // públicas, 17-nov-2026
  {kid:'943a3a5d7d919625a454e489b75c29adab57acba', e:'AQAB', n:'pIpnzA2ezyEERJSxiqpLBmMeIqATH-V6iuBtKIibXEyYovujrx8niqTeO6RIyXT6uDUUv0V2kJ8V_iWYFxzXY1BqK9IfcAmjg0XUDoyTVkoyLsF0gj299LH-zw5vCvy8jmamFIZKAbKcQ5hpHvSittM1vl-6vVL-i2GxyGbMA9aY6Hq15NylS1t7ELTYfQimlnvxcb7_DM0cuS5U1SfbCZMCpKhh0nrSlYds240oxpCJOV2rBahs_Ea5c7tezS1nwVC9W_E-bR9TF6BHkC_fv-E8DcWfkI_6geaJzBhINNxBfjx-w1-WUp2Jz3YYFWEfeQjxMqu-Fg6cGxwk7V16uQ'},
  {kid:'9e7b714e8bfb4ef03bac2570eb322bfb7d686ee9', e:'AQAB', n:'7O_xgke58DhpSDJRmIMm-u4fcgxyybcqhkKLHesjVvRuhcxYWFUDkb4elTCgEZGH35JXHK0BDZzA1IDuNdum6wnHFC9emCtE0j781ZPVdpK40qBB_tCk05iJrBaeL92Ep4AznwgCUI0ETQkZHnRcHDn2u-XDlABu1a9nfi3ZNL-JYZEBioielRWvIST64Q7EADp8VglvLQTTNcIYXYSoySBlI4YLipMwJYlw49Skac2IunodvJB6z8Z8VcZKvM87uC00CZMfi6ZuIN7Qjval66BIgamM4sJ6W6aUHDFfCiDOuEQtsXo5ItWg70fItLeTpss1_pJdxkM0nzfx6ccmQQ'}
];
function _googleLlaves(){
  var g=[]; try{ g=JSON.parse(PropertiesService.getScriptProperties().getProperty('GOOGLE_LLAVES')||'{}').keys||[]; }catch(e){}
  return g.concat(GOOGLE_LLAVES_SEMILLA);
}
function _googleLlavesRefrescar(){
  try{
    var p=PropertiesService.getScriptProperties(), v=JSON.parse(p.getProperty('GOOGLE_LLAVES')||'{}');
    if(v.t && Date.now()-v.t < 6*3600000) return;
    var r=UrlFetchApp.fetch('https://www.googleapis.com/oauth2/v3/certs', {muteHttpExceptions:true});
    if(r.getResponseCode()!==200) return;
    var k=(JSON.parse(r.getContentText()||'{}').keys||[]).filter(function(x){ return x && x.kty==='RSA' && x.kid && x.n && x.e; })
      .map(function(x){ return {kid:x.kid, n:x.n, e:x.e}; });
    if(k.length) p.setProperty('GOOGLE_LLAVES', JSON.stringify({t:Date.now(), keys:k}));
  }catch(e){}
}
function _b64uBytes(s){ s=String(s||''); return Utilities.base64DecodeWebSafe(s+'==='.slice((s.length+3)%4)); }
function _bigDe(bytes){ var h=_hex([].slice.call(bytes)); return BigInt('0x'+(h||'0')); }
function _rsaSha256Ok(datos, firma, nBytes, eBytes){
  var n=_bigDe(nBytes), e=_bigDe(eBytes), s=_bigDe(firma), uno=BigInt(1), cero=BigInt(0);
  if(n<=uno || s>=n) return false;
  var r=uno, b=s%n; while(e>cero){ if((e&uno)===uno) r=r*b%n; e=e>>uno; b=b*b%n; }
  var nh=n.toString(16), k=Math.ceil(nh.length/2), em=r.toString(16);
  while(em.length<2*k) em='0'+em;
  var hash=_hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, datos, Utilities.Charset.UTF_8));
  var relleno=2*k-2*(3+19+32); if(relleno<16) return false;
  var esperado='0001'+new Array(relleno/2+1).join('ff')+'00'+'3031300d060960864801650304020105000420'+hash;
  return _iguales(em, esperado);
}
function _googleTokenLocal(jwt){
  try{
    var p=String(jwt||'').split('.'); if(p.length!==3) return null;
    var h=JSON.parse(Utilities.newBlob(_b64uBytes(p[0])).getDataAsString());
    if(!h || h.alg!=='RS256' || !h.kid) return null;
    var k=_googleLlaves().filter(function(x){ return x.kid===h.kid; })[0]; if(!k) return null;
    if(!_rsaSha256Ok(p[0]+'.'+p[1], _b64uBytes(p[2]), _b64uBytes(k.n), _b64uBytes(k.e))) return null;
    var t=JSON.parse(Utilities.newBlob(_b64uBytes(p[1])).getDataAsString());
    if(['accounts.google.com','https://accounts.google.com'].indexOf(String(t.iss))<0) return null;
    return t;
  }catch(e){ return null; }
}
function _faceClave(email){ return 'face_'+String(email||'').toLowerCase().slice(0,200); }
function _faceLista(email){ try{ return JSON.parse(PropertiesService.getScriptProperties().getProperty(_faceClave(email))||'[]'); }catch(e){ return []; } }
function _faceHuella(llave){ return _hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(llave), Utilities.Charset.UTF_8)); }
function _faceEnroll(ses){
  if(!ses) return {ok:false, error:'session'};
  var f=_filaSesion(ses); if(!f) return {ok:false, error:'no_user'};
  var email=String(f.d.data[f.i][f.d.H.email]||ses.e).toLowerCase();
  var llave=Utilities.getUuid().replace(/-/g,'')+Utilities.getUuid().replace(/-/g,'');
  var l=_faceLista(email); l.push({h:_faceHuella(llave), t:Date.now()});
  PropertiesService.getScriptProperties().setProperty(_faceClave(email), JSON.stringify(l.slice(-6)));   // hasta 6 dispositivos
  return {ok:true, email:email, llave:llave};
}
function _faceLogin(email, llave){
  email=String(email||'').toLowerCase();
  if(_bloqueado(email)) return {ok:false, error:'too_many'};
  var h=_faceHuella(llave||''), ok=_faceLista(email).some(function(x){ return _iguales(x.h, h); });
  if(!ok){ _fallo(email); return {ok:false, error:'face'}; }
  return _entrarComo(email);
}
function _faceOff(ses, llave){
  if(!ses) return {ok:false, error:'session'};
  var f=_filaSesion(ses); if(!f) return {ok:false, error:'no_user'};
  var email=String(f.d.data[f.i][f.d.H.email]||ses.e).toLowerCase(), h=_faceHuella(llave||'');
  PropertiesService.getScriptProperties().setProperty(_faceClave(email), JSON.stringify(_faceLista(email).filter(function(x){ return x.h!==h; })));
  return {ok:true};
}
function _faceBorrarTodo(email){ try{ PropertiesService.getScriptProperties().deleteProperty(_faceClave(email)); }catch(e){} }

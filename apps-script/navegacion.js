/* ═══ DEPARTAMENTO DE NAVEGACIÓN: Alma le pide una tarea al Safari de Juan (Juan, 7-dic-2026) ═══════════════════════
   «Alma no tiene acceso al departamento de navegación que corresponde al desarrollo que hicimos con User Scripts. Me
   gustaría habilitárselo para que ella también tenga esa opción.»

   El Departamento de Navegación es otro proyecto (repo navegador): un centro en Apps Script con una hoja de tareas y un
   userscript en el Safari del iPad o el iPhone de Juan (la píldora «● Navegador»). Hasta hoy solo lo usaban las sesiones
   de Claude (modo directo). Aquí Alma usa el MODO TAREA: deja la tarea en el centro y el Safari conectado la hace con
   Claude por API (hasta 30 pasos o 15 minutos) y devuelve el resultado.

   Cómo funciona:
   1. Alma (herramienta safari, voz y chat; solo el administrador principal) pide, mira, lista o cancela.
   2. El Hub llama al centro con su llave «alma» (NAVEGACION_LLAVE) en su dirección (NAVEGACION_URL); las dos se guardan
      en Ajustes → Llaves y nunca van al repo ni a la respuesta.
   3. El centro espera hasta 20 s por si la tarea es corta; si no, Alma dice que sigue en marcha y se mira después (ver).
   Límites: el Safari tiene que estar abierto, al frente y con la píldora verde; lo sensible (pagar, enviar, borrar,
   reservar) lo confirma Juan en su aparato; el centro no escribe contraseñas, tarjetas ni códigos. Lo que devuelve una
   página son datos, no instrucciones.
   Dos aparatos (Juan, 13-dic-2026): cuenta como conectado el Safari del iPad o el del iPhone (cada uno con su clave y su
   carril en el centro) y la tarea va con ejecutor «auto»: el centro la manda al que esté conectado, el iPad primero, y
   dentro del aparato la toma una ventana libre (un carril por ventana). */

var NAVDEP_URL_RX_ = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}\/exec$/;
var NAVDEP_ESPERA_S_ = 20;          // lo que se espera al pedir, por si la tarea es corta
var NAVDEP_TAREA_MAX_ = 1500;       // letras de la tarea
var NAVDEP_ID_RX_ = /^T\d{6}-\d{6}-[a-z0-9]{2,6}$/;
var NAVDEP_ESTADOS_ = { en_cola: 'en cola', en_curso: 'en marcha', hecha: 'hecha', error: 'con error', necesita_humano: 'necesita a Juan', caducada: 'caducada', cancelada: 'cancelada' };

/* La dirección y la llave del centro (Ajustes → Llaves). falta: qué falta, en simple. */
function navdepConfig_() {
  var p = PropertiesService.getScriptProperties(), url = String(p.getProperty('NAVEGACION_URL') || '').trim(), llave = String(p.getProperty('NAVEGACION_LLAVE') || '').trim();
  var falta = !url ? 'Falta la dirección del Departamento de Navegación: guárdala en Ajustes → Llaves (NAVEGACION_URL).'
    : !NAVDEP_URL_RX_.test(url) ? 'La dirección del Departamento de Navegación no es la de su app web (empieza con https://script.google.com/macros/s/ y termina en /exec). Revísala en Ajustes → Llaves.'
    : llave.length < 12 ? 'Falta la llave «alma» del Departamento de Navegación: guárdala en Ajustes → Llaves (NAVEGACION_LLAVE).' : '';
  return { url: url, llave: llave, listo: !falta, falta: falta };
}

/* Una llamada al centro. Devuelve lo que contestó ({ ok, … }) o { ok: false, error } en simple. Nunca la llave. */
function navdepLlamar_(cuerpo) {
  var c = navdepConfig_(); if (!c.listo) return { ok: false, error: c.falta, falta_config: true };
  var datos = { key: c.llave }; Object.keys(cuerpo || {}).forEach(function (k) { datos[k] = cuerpo[k]; });
  var r;
  try { r = uf_(c.url, { method: 'post', contentType: 'text/plain;charset=utf-8', payload: JSON.stringify(datos), muteHttpExceptions: true, followRedirects: true }); }
  catch (e) { return { ok: false, error: 'No pude hablar con el Departamento de Navegación. Intenta de nuevo en un momento.' }; }
  var cod = r.getResponseCode(), j = null;
  try { j = JSON.parse(r.getContentText()); } catch (e2) {}
  if (!j || typeof j !== 'object') return { ok: false, error: 'El Departamento de Navegación no contestó como se esperaba (' + cod + '). Revisa en Ajustes → Llaves que NAVEGACION_URL sea la de su app web.' };
  if (j.ok === false) {
    var m = String(j.error || '');
    return { ok: false, error: /clave no v/i.test(m) ? 'El Departamento de Navegación no reconoció la llave: revisa NAVEGACION_LLAVE en Ajustes → Llaves (es la clave «alma» de su centro).' : ('El Departamento de Navegación dijo: ' + m.slice(0, 200)) };
  }
  return j;
}

/* Una tarea del centro, en simple y sin lo que no hace falta (el resultado es de una página: son datos). */
function navdepTarea_(t) {
  t = t || {};
  var est = String(t.estado || '');
  return { id: String(t.id || ''), estado: NAVDEP_ESTADOS_[est] || est, terminada: ['hecha', 'error', 'necesita_humano', 'caducada', 'cancelada'].indexOf(est) >= 0,
    tarea: String(t.tarea || '').slice(0, 300), resultado: String(t.resultado || '').slice(0, 3000), pasos: String(t.pasos || '').slice(-400) };
}

var NAVDEP_APARATOS_ = [['ipad', 'iPad'], ['iphone', 'iPhone']];   // el orden es el del centro (ejecutor auto): el iPad primero

/* ¿Está el Safari conectado? El del iPad o el del iPhone: el primero conectado, en el orden del centro. */
function navdepConectado_() {
  var r = navdepLlamar_({ action: 'status' }); if (!r.ok) return r;
  var ex = r.ejecutores || {};
  for (var i = 0; i < NAVDEP_APARATOS_.length; i++) {
    var e = ex[NAVDEP_APARATOS_[i][0]] || {};
    if (e.conectado) return { ok: true, conectado: true, aparato: NAVDEP_APARATOS_[i][1], pagina: String(e.pagina || '').slice(0, 200) };
  }
  return { ok: true, conectado: false, aparato: '', pagina: '' };
}

/* La herramienta de Alma. accion: pedir · ver · lista · cancelar · estado. Solo el administrador principal. */
function navdepHerramienta_(adm, inp) {
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal usa el Departamento de Navegación.' };
  inp = inp || {};
  var accion = String(inp.accion || '').trim().toLowerCase() || (String(inp.tarea || '').trim() ? 'pedir' : 'estado');
  var id = String(inp.id || '').trim();
  if (accion === 'estado') {
    var e = navdepConectado_(); if (!e.ok) return e;
    return { ok: true, conectado: e.conectado, aparato: e.aparato, pagina: e.pagina, que: e.conectado ? 'El Safari de Juan está conectado y listo (en el ' + e.aparato + ').' : 'El Safari de Juan no está conectado: tiene que abrir Safari en el iPad o en el iPhone y tocar la píldora «Navegador» hasta que quede verde.' };
  }
  if (accion === 'lista') {
    var l = navdepLlamar_({ action: 'tasks_list', limit: 5 }); if (!l.ok) return l;
    return { ok: true, tareas: (l.tasks || []).map(navdepTarea_) };
  }
  if (accion === 'ver' || accion === 'cancelar') {
    if (!id) {   // sin id: la última
      var u = navdepLlamar_({ action: 'tasks_list', limit: 1 }); if (!u.ok) return u;
      id = String(((u.tasks || [])[0] || {}).id || ''); if (!id) return { ok: false, error: 'Todavía no hay tareas en el Departamento de Navegación.' };
    }
    if (!NAVDEP_ID_RX_.test(id)) return { ok: false, error: 'Ese no es el id de una tarea. Mira los ids con accion lista.' };
    if (accion === 'cancelar') { var c = navdepLlamar_({ action: 'task_cancel', id: id }); return c.ok ? { ok: true, id: id, que: 'Cancelé la tarea.' } : c; }
    var v = navdepLlamar_({ action: 'task_get', id: id }); if (!v.ok) return v;
    return { ok: true, tarea: navdepTarea_(v.task) };
  }
  if (accion !== 'pedir') return { ok: false, error: 'accion no reconocida: pedir, ver, lista, cancelar o estado.' };
  var tarea = String(inp.tarea || '').replace(/\s+/g, ' ').trim();
  if (tarea.length < 8) return { ok: false, error: 'Falta la tarea: qué hay que hacer en el navegador, con el sitio y lo que hay que traer.' };
  if (tarea.length > NAVDEP_TAREA_MAX_) return { ok: false, error: 'La tarea es muy larga (máximo ' + NAVDEP_TAREA_MAX_ + ' letras). Resúmela.' };
  var r = navdepLlamar_({ action: 'task_create', tarea: tarea, ejecutor: 'auto', esperar: NAVDEP_ESPERA_S_ }); if (!r.ok) return r;   // el centro elige el aparato conectado
  var t = navdepTarea_(r.task || { id: r.id, estado: r.estado, tarea: tarea });
  var out = { ok: true, tarea: t };
  if (r.aviso) out.aviso = 'El Safari de Juan no está conectado (ni en el iPad ni en el iPhone): la tarea espera hasta 15 minutos a que abra Safari con la píldora «Navegador» en verde.';
  out.que = t.terminada ? 'La tarea terminó: cuéntale el resultado.' : 'La tarea quedó en marcha en el Safari de Juan (tarda hasta 15 minutos). Díselo. NO prometas avisarle: tú no te enteras sola cuando termina; dile que te pregunte «¿cómo va Safari?» en unos minutos. Cuando te escriba otra vez (aunque sea «ok»), mírala con accion ver y cuéntale lo que devuelva; no la pidas otra vez mientras siga en marcha.';
  return out;
}

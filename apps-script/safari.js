/* ═══ Navegador Safari del iPad (#1374) ═══════════════════════════════════════════════════════════════════════════
   Juan (6-dic-2026): «ya tengo el plugin instalado y necesito que controles el navegador» (Safari del iPad, modo escritorio,
   con la extensión Userscripts y el script «Navegador · Departamento de Navegación»). El script vive en
   safari/navegador.user.js (hub.spacioam.com/safari/navegador.user.js) y habla con este archivo:
   · Vincular: el script muestra un código de 6 números en su chip; Juan se lo dice a Alma o a Claudio («vincula el código
     482913») y la herramienta navegador_safari (accion vincular) lo aprueba. Solo el principal. El script recoge su llave de
     dispositivo una vez (vincular_estado) y la guarda en el iPad; el Hub guarda solo su huella (SAFARI_DISPOSITIVOS, máx. 3).
   · Órdenes: Alma por escrito (agente.js: navegador_safari, a demanda), Claudio (claudio.js: herramienta navegador_safari, por voz y por chat) o el robot (dsBot · «safari») dejan una orden en la cola (caché, 5 min);
     el script la toma («tomar», cada 2 s si hubo algo hace poco, cada 8 s si no, solo con Safari a la vista y sin pausa) y
     devuelve el resultado («resultado»). La herramienta espera el resultado hasta ~20 s.
   · Las mismas reglas que las Manos de Alma (manos.js): lo que compra, paga, envía, borra o confirma (⚠) pide el sí de Juan
     (necesita_permiso → repetir con confirmado); contraseñas, códigos, tarjetas y captchas son de Juan (te_toca: el script
     no lee esa página). Juan ve en el chip cuándo está conectada y lo pausa con un toque.
   Llamadas del script (doPost, body.safari): vincular · vincular_estado · tomar · resultado. Sin sesión del Hub: la llave
   del dispositivo es la entrada; sin ella, solo puede pedir vincularse (y eso no hace nada hasta que el principal aprueba). */
var SAF_TIPOS_ = ['abrir', 'leer', 'tocar', 'escribir', 'bajar', 'atras'];
var SAF_COLA_SEG_ = 300;       // una orden que nadie tomó en 5 min ya no vale
var SAF_VINCULO_SEG_ = 600;    // el código del chip vale 10 min
var SAF_VIVO_MS_ = 30000;      // conectado = el script preguntó hace menos de 30 s
var SAF_ESPERA_MS_ = 20000;    // cuánto espera la herramienta el resultado
var SAF_MAX_DISP_ = 3;

function safariHash_(t) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(t), Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}
function safariDisp_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('SAFARI_DISPOSITIVOS') || '[]'); } catch (e) { return []; } }
function safariDispGuardar_(l) { PropertiesService.getScriptProperties().setProperty('SAFARI_DISPOSITIVOS', JSON.stringify(l.slice(-SAF_MAX_DISP_))); }
function safariTokenOk_(t) {
  t = String(t || ''); if (t.length < 32) return false;
  var h = safariHash_(t); return safariDisp_().some(function (d) { return d.h === h; });
}
function safariLeer_(c, k) { try { var v = c.get(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }

/* ── Lo que llama el script de Safari ── */
function safariApi_(b) {
  var c = CacheService.getScriptCache(), a = String(b.action || '');
  if (a === 'vincular') {
    var cod = String(b.codigo || ''), sec = String(b.secreto || '');
    if (!/^\d{6}$/.test(cod) || sec.length < 16) return { ok: false, error: 'codigo' };
    var ya = safariLeer_(c, 'saf_v_' + cod);
    if (ya && ya.s !== safariHash_(sec)) return { ok: false, error: 'codigo_usado' };   // otro dispositivo ya tiene ese código: el script saca otro
    if (!ya) c.put('saf_v_' + cod, JSON.stringify({ s: safariHash_(sec), nombre: String(b.nombre || 'Safari').slice(0, 40), t: Date.now() }), SAF_VINCULO_SEG_);
    return { ok: true };
  }
  if (a === 'vincular_estado') {
    var v = safariLeer_(c, 'saf_v_' + String(b.codigo || ''));
    if (!v || v.s !== safariHash_(String(b.secreto || ''))) return { ok: false, error: 'vencido' };
    if (!v.token) return { ok: true, esperando: true };
    c.remove('saf_v_' + String(b.codigo));   // la llave sale una sola vez
    return { ok: true, token: v.token };
  }
  if (!safariTokenOk_(b.token)) return { ok: false, error: 'token' };
  if (a === 'tomar') {
    c.put('saf_visto', JSON.stringify({ t: Date.now(), url: String(b.url || '').slice(0, 300), titulo: String(b.titulo || '').slice(0, 120), pausa: !!b.pausa }), 3600);
    if (b.pausa) return { ok: true };
    return conCandado_(function () {   // candado.js: nadie toma la misma orden dos veces
      var cola = (safariLeer_(c, 'saf_cola') || []).filter(function (o) { return Date.now() - o.t < SAF_COLA_SEG_ * 1000; });
      var orden = cola.shift() || null;
      c.put('saf_cola', JSON.stringify(cola), SAF_COLA_SEG_);
      return { ok: true, orden: orden };
    }, { espera: 3000, ocupado: { ok: true } });
  }
  if (a === 'resultado') {
    var id = String(b.id || ''); if (!/^s[a-z0-9]{6,20}$/.test(id)) return { ok: false, error: 'id' };
    c.put('saf_r_' + id, JSON.stringify(b.resultado || {}).slice(0, 90000), SAF_COLA_SEG_);
    return { ok: true };
  }
  return { ok: false, error: 'accion' };
}

/* ── La herramienta (Alma por escrito, Claudio y el robot) ── */
function safariEstado_() {
  var v = safariLeer_(CacheService.getScriptCache(), 'saf_visto'), n = safariDisp_().length;
  var vivo = !!(v && Date.now() - v.t < SAF_VIVO_MS_);
  return { vinculado: n > 0, dispositivos: n, conectado: vivo && !v.pausa, en_pausa: !!(vivo && v.pausa),
    pagina: vivo ? { url: v.url, titulo: v.titulo } : null, visto_hace_seg: v ? Math.round((Date.now() - v.t) / 1000) : null };
}
var SAF_COMO_ = 'Para conectarlo: en el iPad abre Safari (con la extensión Userscripts encendida y el script «Navegador · Departamento de Navegación» instalado desde hub.spacioam.com/safari/navegador.user.js) y deja una página a la vista.';
function safariHerr_(adm, inp) {
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal maneja su Safari.' };
  inp = inp || {};
  var acc = String(inp.accion || 'estado').toLowerCase(), c = CacheService.getScriptCache();
  if (acc === 'estado') { var e = safariEstado_(); e.ok = true; if (!e.vinculado) e.nota = 'No hay Safari vinculado. ' + SAF_COMO_ + ' Su chip muestra un código de 6 números: pídeselo a Juan y vincula con accion vincular.'; else if (!e.conectado) e.nota = e.en_pausa ? 'Juan lo tiene en pausa (chip del Safari): que toque el chip para seguir.' : 'El Safari no está a la vista o el script está dormido. ' + SAF_COMO_; return e; }
  if (acc === 'vincular') {
    var cod = String(inp.codigo || '').replace(/\D/g, '');
    var v = safariLeer_(c, 'saf_v_' + cod);
    if (!/^\d{6}$/.test(cod) || !v) return { ok: false, error: 'Ese código no está esperando (o venció). Pídele a Juan el número que muestra ahora el chip del Safari.' };
    if (v.token) return { ok: true, hecho: 'Ya estaba aprobado; el Safari se conecta en unos segundos.' };
    var token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    var l = safariDisp_(); l.push({ h: safariHash_(token), nombre: v.nombre, desde: new Date().toISOString() }); safariDispGuardar_(l);
    v.token = token; c.put('saf_v_' + cod, JSON.stringify(v), SAF_VINCULO_SEG_);
    return { ok: true, hecho: 'Vinculado. En unos segundos el chip del Safari dice «Alma · conectada».' };
  }
  if (acc === 'desvincular') { safariDispGuardar_([]); return { ok: true, hecho: 'Ningún Safari queda vinculado.' }; }
  var tipo = acc === 'buscar' ? 'abrir' : acc;
  if (SAF_TIPOS_.indexOf(tipo) < 0) return { ok: false, error: 'accion desconocida: usa estado, vincular, abrir, leer, tocar, escribir, bajar o atras.' };
  var est = safariEstado_();
  if (!est.vinculado) return { ok: false, error: 'No hay Safari vinculado. ' + SAF_COMO_ + ' Pídele a Juan el código de 6 números del chip y vincula.' };
  if (!est.conectado) return { ok: false, error: est.en_pausa ? 'Juan tiene el Safari en pausa: que toque el chip «Alma» en la página.' : 'El Safari del iPad no responde (no está a la vista o el script se durmió). Que Juan abra Safari y toque el chip «Alma».' };
  var datos = {};
  ['url', 'para', 'id', 'texto', 'cuanto'].forEach(function (k) { if (inp[k] !== undefined && inp[k] !== '') datos[k] = String(inp[k]).slice(0, 2000); });
  if (inp.enter === true || inp.enter === 'true') datos.enter = true;
  if (inp.confirmado === true || inp.confirmado === 'true') datos.confirmado = true;
  if (tipo === 'abrir' && !datos.url) return { ok: false, error: 'Falta la dirección o lo que hay que buscar.' };
  if ((tipo === 'tocar' || tipo === 'escribir') && !datos.id) return { ok: false, error: 'Falta el id del elemento (de leer).' };
  var id = 's' + Utilities.getUuid().replace(/-/g, '').slice(0, 10).toLowerCase();
  var puesta = conCandado_(function () {
    var cola = (safariLeer_(c, 'saf_cola') || []).filter(function (o) { return Date.now() - o.t < SAF_COLA_SEG_ * 1000; });
    cola.push({ id: id, tipo: tipo, datos: datos, t: Date.now() });
    c.put('saf_cola', JSON.stringify(cola.slice(-10)), SAF_COLA_SEG_);
    return true;
  }, { espera: 5000, ocupado: false });
  if (!puesta) return { ok: false, error: 'La cola del Safari está ocupada; intenta otra vez.' };
  var espera = Math.min(Number(inp.espera_ms) || SAF_ESPERA_MS_, 25000), t0 = Date.now();
  while (Date.now() - t0 < espera) {
    Utilities.sleep(500);
    var r = safariLeer_(c, 'saf_r_' + id);
    if (r) { c.remove('saf_r_' + id); r.ok = r.ok !== false; return r; }
  }
  return { ok: true, enviado: true, nota: 'La orden llegó a la cola pero el Safari no contestó a tiempo. No digas que quedó hecho: pide leer la página para ver cómo quedó.' };
}

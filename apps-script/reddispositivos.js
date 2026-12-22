/* ═══ RED DE DISPOSITIVOS DE ALMA Decisión 151 (docs/decisiones/151-red-de-dispositivos.md) ══════════════════════════
   Juan, 22-dic-2026 (nota «Red de dispositivos de Alma», veredicto): «La idea es buena, pero no para abrirla al público
   todavía. Funciona con computadoras conectadas a la corriente, y casi nada con celulares. Conviene empezar con nuestros
   propios equipos.» Ajuste: «El tema del cifrado es importante, y sí hagámoslo mientras tanto con nuestros equipos, pero
   preparemos la infraestructura para que podamos hacer un rollout, eventualmente».

   Qué es: la lista de equipos que le prestan trabajo a Alma (hoy, la cola del Puente de escritorio, escritorio.js). Cada
   equipo tiene su propia llave y habla con el Hub por el protocolo v1, firmado y cifrado. Lo que no hace: abrir puertos
   (el equipo pregunta, como la Mac del puente) ni reemplazar ESCRITORIO_LLAVE (ese camino sigue igual).

   1. Alta (una vez por equipo): el equipo crea su llave (64 letras hex, en su Llavero), la manda UNA vez por HTTPS con
      op «solicitar» y muestra una huella de 6 letras. Juan la aprueba desde su sesión (redDispositivos op «aprobar» con
      el id y esas 6 letras: si no coinciden, no entra). Sin aprobar, el equipo no recibe nada. Pendientes: 3 como mucho,
      vencen a las 24 h.
   2. Cada mensaje después del alta: la llave nunca viaja. Va firmado (HMAC-SHA256 sobre versión, sentido, equipo, hora,
      nonce, operación y contenido) y el contenido va cifrado (flujo HMAC-SHA256 en modo contador con una llave derivada
      solo para cifrar; cifrar y luego firmar). Hora a ±5 min y un nonce que no se repite: lo grabado no se puede volver a
      mandar. La respuesta del Hub vuelve sellada igual, con el sentido «responde» (no se puede rebotar una pregunta).
      El cliente de Python (instalar/mac-ia-local/puente/alma_red.py) hace lo mismo; la revisión cruza los dos.
   3. Quién trabaja: solo computadoras (y servidores) conectadas a la corriente. Un celular o una tableta se puede dar de
      alta para verse en la lista, pero nunca recibe una tarea; una computadora con batería tampoco, hasta que se enchufe.
   4. Despliegue por anillos: propios → equipo → asociados → público. RED_DISPOSITIVOS_ANILLO (Ajustes › Llaves; de
      fábrica «propios») abre hasta dónde se aceptan equipos; un equipo de un anillo que no está abierto no recibe nada.
      «público» además está cerrado en el código (RDIS_PUBLICO_LISTO_): abrirlo es un PR que Juan une, nunca una propiedad.
   5. Apagada de fábrica: RED_DISPOSITIVOS_ENCENDIDA = 1 (Ajustes › Llaves). Las tareas siguen las reglas de la cola de
      escritorio (secretos fuera, el sí de Juan para lo que envía, paga, borra o compra, nada se repite solo).
   ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */
var RDIS_VERSION_ = 1;
var RDIS_ENCENDIDA_PROP_ = 'RED_DISPOSITIVOS_ENCENDIDA';
var RDIS_ANILLO_PROP_ = 'RED_DISPOSITIVOS_ANILLO';
var RDIS_EQUIPOS_PROP_ = 'RDIS_EQUIPOS';             // la lista (sin llaves); cada llave en RDIS_LLAVE_<id>
var RDIS_LLAVE_PROP_ = 'RDIS_LLAVE_';
var RDIS_ANILLOS_ = ['propios', 'equipo', 'asociados', 'publico'];
var RDIS_PUBLICO_LISTO_ = false;                    // Decisión 151: el público solo se abre con un PR que Juan une
var RDIS_TIPOS_ = ['computadora', 'servidor', 'telefono', 'tableta'];
var RDIS_TIPOS_TRABAJAN_ = ['computadora', 'servidor'];   // Juan: «casi nada con celulares»
var RDIS_MAX_PENDIENTES_ = 3;
var RDIS_VENCE_PENDIENTE_MS_ = 24 * 3600000;
var RDIS_MAX_EQUIPOS_ = 20;
var RDIS_RELOJ_MS_ = 5 * 60000;                     // la hora del mensaje, a ±5 min de la del Hub
var RDIS_NONCE_S_ = 900;                            // un nonce visto se recuerda 15 min (más que la ventana del reloj)
var RDIS_HUELLA_ABC_ = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // sin 0/O, 1/I/L: se lee y se escribe sin dudas

/* ¿Encendida? Solo con RED_DISPOSITIVOS_ENCENDIDA = 1 (o sí/true). */
function rdisEncendida_() {
  var v = ''; try { v = String(PropertiesService.getScriptProperties().getProperty(RDIS_ENCENDIDA_PROP_) || '').trim(); } catch (e) {}
  return /^(1|si|sí|true)$/i.test(v);
}
/* El anillo abierto: el de la propiedad si existe; «publico» solo si el código lo deja (si no, se queda en «asociados»). */
function rdisAnilloAbierto_(valor) {
  var a = String(valor == null ? '' : valor).trim().toLowerCase().replace('público', 'publico');
  if (RDIS_ANILLOS_.indexOf(a) < 0) a = 'propios';
  if (a === 'publico' && !RDIS_PUBLICO_LISTO_) a = 'asociados';
  return a;
}
function rdisAnilloHoy_() {
  var v = ''; try { v = PropertiesService.getScriptProperties().getProperty(RDIS_ANILLO_PROP_); } catch (e) {}
  return rdisAnilloAbierto_(v);
}
/* ¿Este anillo está abierto? (propios ≤ equipo ≤ asociados ≤ público). Pura. */
function rdisAnilloDeja_(anillo, abierto) {
  var i = RDIS_ANILLOS_.indexOf(String(anillo || '')), j = RDIS_ANILLOS_.indexOf(rdisAnilloAbierto_(abierto));
  return i >= 0 && i <= j;
}
/* ¿Este equipo puede recibir tareas ahora? '' si sí; si no, por qué. Pura. */
function rdisPuedeTrabajar_(equipo, estado, abierto) {
  equipo = equipo || {}; estado = estado || {};
  if (equipo.estado !== 'activo') return 'Este equipo todavía no está aprobado.';
  if (!rdisAnilloDeja_(equipo.anillo, abierto)) return 'El anillo «' + equipo.anillo + '» todavía no está abierto (hoy: «' + rdisAnilloAbierto_(abierto) + '»).';
  if (RDIS_TIPOS_TRABAJAN_.indexOf(equipo.tipo) < 0) return 'Los celulares y las tabletas no reciben tareas: se ven en la lista, pero el trabajo lo hacen las computadoras.';
  if (estado.corriente !== true) return 'Solo trabaja conectado a la corriente: enchúfalo y vuelve a preguntar.';
  return '';
}

/* ── Cifrado v1 (bytes con signo, como los da Apps Script; se normalizan con & 255 donde importa) ── */
function rdisHex_(bytes) { return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function rdisDeHex_(hex) { var o = []; for (var i = 0; i < hex.length; i += 2) { var v = parseInt(hex.substr(i, 2), 16); o.push(v > 127 ? v - 256 : v); } return o; }
function rdisUtf8_(s) { return Utilities.newBlob(String(s)).getBytes(); }
function rdisHmac_(valorBytes, llaveBytes) { return Utilities.computeHmacSha256Signature(valorBytes, llaveBytes); }
/* Dos llaves derivadas de la del equipo: una solo cifra y otra solo firma. */
function rdisLlaves_(llaveHex) {
  var k = rdisDeHex_(String(llaveHex || ''));
  return { cifra: rdisHmac_(rdisUtf8_('alma-red-v1|cifrar'), k), firma: rdisHmac_(rdisUtf8_('alma-red-v1|firmar'), k), huella: rdisHmac_(rdisUtf8_('alma-red-v1|huella'), k) };
}
/* El flujo: HMAC(cifra, nonce|0), HMAC(cifra, nonce|1)… y XOR con el contenido. Sirve para cifrar y para descifrar. */
function rdisXor_(cifra, nonce, bytes) {
  var out = [], bloque = [];
  for (var i = 0; i < bytes.length; i++) {
    if (i % 32 === 0) bloque = rdisHmac_(rdisUtf8_(nonce + '|' + (i / 32)), cifra);
    var v = (bytes[i] ^ bloque[i % 32]) & 255; out.push(v > 127 ? v - 256 : v);
  }
  return out;
}
function rdisFirmaDe_(firma, partes) { return rdisHex_(rdisHmac_(rdisUtf8_(partes.join('|')), firma)); }
/* La huella de 6 letras que el equipo muestra y Juan escribe al aprobarlo. */
function rdisHuella_(llaveHex) {
  var h = rdisLlaves_(llaveHex).huella, s = '';
  for (var i = 0; i < 6; i++) s += RDIS_HUELLA_ABC_.charAt((h[i] & 255) % RDIS_HUELLA_ABC_.length);
  return s;
}
/* Sella un objeto: { v, disp, t, n, op, c, m }. sentido = 'pide' (del equipo) o 'responde' (del Hub). t y n, para pruebas. */
function rdisSellar_(llaveHex, sentido, disp, op, objeto, t, n) {
  var k = rdisLlaves_(llaveHex);
  t = Number(t || Date.now()); n = String(n || Utilities.getUuid().replace(/-/g, ''));
  var c = Utilities.base64Encode(rdisXor_(k.cifra, n, rdisUtf8_(JSON.stringify(objeto == null ? {} : objeto))));
  return { v: RDIS_VERSION_, disp: String(disp), t: t, n: n, op: String(op), c: c, m: rdisFirmaDe_(k.firma, ['v1', sentido, disp, t, n, op, c]) };
}
/* Abre un sobre: { ok, objeto } o { ok: false, error }. Revisa la firma ANTES de descifrar. ahora, para pruebas. */
function rdisAbrir_(llaveHex, sentido, sobre, ahora) {
  sobre = sobre || {};
  if (Number(sobre.v) !== RDIS_VERSION_) return { ok: false, error: 'versión del protocolo: ' + RDIS_VERSION_ };
  var t = Number(sobre.t), n = String(sobre.n || ''), c = String(sobre.c || '');
  if (!/^[0-9a-f]{32}$/.test(n)) return { ok: false, error: 'nonce' };
  if (!isFinite(t) || Math.abs(Number(ahora || Date.now()) - t) > RDIS_RELOJ_MS_) return { ok: false, error: 'hora: el reloj del equipo está a más de 5 min del Hub' };
  var k = rdisLlaves_(llaveHex);
  var esperada = rdisFirmaDe_(k.firma, ['v1', sentido, String(sobre.disp || ''), t, n, String(sobre.op || ''), c]);
  if (!sesLlaveIgual_(String(sobre.m || ''), esperada)) return { ok: false, error: 'firma' };
  try { return { ok: true, objeto: JSON.parse(Utilities.newBlob(rdisXor_(k.cifra, n, c ? Utilities.base64Decode(c) : [])).getDataAsString('UTF-8') || '{}') }; }
  catch (e) { return { ok: false, error: 'contenido' }; }
}

/* ── La lista de equipos (Propiedades; nunca con la llave adentro) ── */
function rdisEquipos_() {
  var l = []; try { l = JSON.parse(PropertiesService.getScriptProperties().getProperty(RDIS_EQUIPOS_PROP_) || '[]') || []; } catch (e) {}
  var ahora = Date.now(), p = PropertiesService.getScriptProperties();
  return l.filter(function (q) {
    var viejo = q.estado === 'pendiente' && ahora - q.alta_t > RDIS_VENCE_PENDIENTE_MS_;
    if (viejo) p.deleteProperty(RDIS_LLAVE_PROP_ + q.id);
    return !viejo;
  });
}
function rdisGuardar_(l) { PropertiesService.getScriptProperties().setProperty(RDIS_EQUIPOS_PROP_, JSON.stringify(l)); }
function rdisNombre_(s) { return String(s || '').replace(/[^\w .\-áéíóúñÁÉÍÓÚÑ]/g, '').trim().slice(0, 40); }
function rdisPublico_(q, latidos) {
  var o = { id: q.id, nombre: q.nombre, tipo: q.tipo, anillo: q.anillo, estado: q.estado, alta: q.alta_t };
  var l = latidos && latidos[q.id];
  if (l) { o.visto_hace_min = Math.round((Date.now() - l.t) / 60000); o.corriente = l.corriente === true; }
  return o;
}
function rdisLatidos_() { try { return JSON.parse(CacheService.getScriptCache().get('rdis_latidos') || '{}') || {}; } catch (e) { return {}; } }

/* doPost { redDispositivos: 1, … }: el equipo. «solicitar» va sin sello (todavía no hay llave en el Hub); lo demás, sellado. */
function rdisPuenteApi_(b) {
  b = b || {};
  if (!rdisEncendida_()) return { ok: false, apagado: true, error: 'La Red de dispositivos está apagada (' + RDIS_ENCENDIDA_PROP_ + ').' };
  if (b.op === 'solicitar') return rdisSolicitar_(b);
  var id = String(b.disp || '');
  var q = rdisEquipos_().filter(function (x) { return x.id === id; })[0];
  if (!q) return { ok: false, error: 'Este equipo no está en la red: pide el alta otra vez.' };
  if (q.estado !== 'activo') return { ok: false, pendiente: true, error: 'Falta que Juan apruebe este equipo con la huella que muestra.' };
  var llave = llave_(RDIS_LLAVE_PROP_ + id);
  if (llave.length !== 64) return { ok: false, error: 'Este equipo perdió su llave en el Hub: pide el alta otra vez.' };
  var a = rdisAbrir_(llave, 'pide', b);
  if (!a.ok) return { ok: false, error: 'sello: ' + a.error };
  var c = CacheService.getScriptCache();
  if (c.get('rdisn_' + b.n)) return { ok: false, error: 'sello: este mensaje ya llegó (nonce repetido)' };
  c.put('rdisn_' + b.n, '1', RDIS_NONCE_S_);
  var r = rdisOperar_(q, String(b.op || ''), a.objeto || {});
  return { ok: true, sobre: rdisSellar_(llave, 'responde', id, b.op, r) };
}
function rdisSolicitar_(b) {
  var llave = String(b.llave || '').toLowerCase(), tipo = String(b.tipo || ''), nombre = rdisNombre_(b.nombre);
  if (Number(b.v) !== RDIS_VERSION_) return { ok: false, error: 'versión del protocolo: ' + RDIS_VERSION_ };
  if (!/^[0-9a-f]{64}$/.test(llave)) return { ok: false, error: 'La llave del equipo son 64 letras hex (openssl rand -hex 32).' };
  if (RDIS_TIPOS_.indexOf(tipo) < 0) return { ok: false, error: 'tipo: ' + RDIS_TIPOS_.join(', ') };
  if (!nombre) return { ok: false, error: 'Falta el nombre del equipo.' };
  return conCandado_(function () {
    var l = rdisEquipos_();
    if (l.filter(function (q) { return q.estado === 'pendiente'; }).length >= RDIS_MAX_PENDIENTES_) return { ok: false, error: 'Ya hay ' + RDIS_MAX_PENDIENTES_ + ' equipos esperando a Juan; vuelve a probar mañana.' };
    if (l.length >= RDIS_MAX_EQUIPOS_) return { ok: false, error: 'La red ya tiene ' + RDIS_MAX_EQUIPOS_ + ' equipos.' };
    var ahora = Date.now(), id = 'd' + ahora.toString(36) + Math.floor(Math.random() * 1296).toString(36);
    var q = { id: id, nombre: nombre, tipo: tipo, anillo: 'propios', estado: 'pendiente', alta_t: ahora, huella: rdisHuella_(llave) };
    PropertiesService.getScriptProperties().setProperty(RDIS_LLAVE_PROP_ + id, llave);
    l.push(q); rdisGuardar_(l);
    return { ok: true, id: id, huella: q.huella, trabaja: RDIS_TIPOS_TRABAJAN_.indexOf(tipo) >= 0 };
  }, { espera: 10000, ocupado: { ok: false, error: 'El Hub está ocupado; prueba de nuevo en unos segundos.' } });
}
/* Lo que pide un equipo ya sellado. La cola es la del Puente de escritorio: el equipo aparece como «red:<id>». */
function rdisOperar_(q, op, o) {
  var abierto = rdisAnilloHoy_();
  var c = CacheService.getScriptCache(), lat = rdisLatidos_(), antes = lat[q.id] || {};
  /* Sin «corriente» en el mensaje (una entrega vieja), se queda lo del último latido; para tomar, sin dato es «no». */
  var corriente = o.corriente == null ? antes.corriente === true && op !== 'tomar' : o.corriente === true;
  var estado = { corriente: corriente, bateria: Math.max(0, Math.min(100, Math.round(Number(o.bateria) || 0))), t: Date.now(), version: String(o.version || '').slice(0, 10) };
  lat[q.id] = estado;
  try { c.put('rdis_latidos', JSON.stringify(lat), 21600); } catch (e) {}
  var no = rdisPuedeTrabajar_(q, estado, abierto);
  if (op === 'latido') return { ok: true, trabaja: !no, por_que: no, anillo_abierto: abierto };
  if (op === 'tomar') { if (no) return { ok: true, tarea: null, por_que: no, espera: 300 }; return escTomar_('red:' + q.id); }
  if (op === 'entregar') return escEntregar_('red:' + q.id, o);
  return { ok: false, error: 'op: latido, tomar o entregar' };
}

/* Hub (app de Juan): redDispositivos { op: lista | aprobar {id, huella, anillo} | quitar {id} }. Solo el principal. */
function rdisHubApi_(ses, b) {
  var adm = typeof llavesAdmin_ === 'function' ? llavesAdmin_(ses) : null;
  if (!adm) return { ok: false, error: 'La Red de dispositivos es solo del administrador principal.' };
  b = b || {};
  var op = String(b.op || 'lista');
  if (op === 'lista') return rdisEstado_();
  return conCandado_(function () {
    var l = rdisEquipos_(), q = l.filter(function (x) { return x.id === String(b.id || ''); })[0];
    if (!q) return { ok: false, error: 'Ese equipo no está en la red.' };
    if (op === 'aprobar') {
      if (String(b.huella || '').toUpperCase().replace(/\s/g, '') !== q.huella) return { ok: false, error: 'La huella no coincide con la que muestra el equipo: no lo apruebo.' };
      var anillo = String(b.anillo || 'propios');
      if (!rdisAnilloDeja_(anillo, rdisAnilloHoy_())) return { ok: false, error: 'El anillo «' + anillo + '» todavía no está abierto.' };
      q.estado = 'activo'; q.anillo = anillo; q.aprobado_t = Date.now();
    } else if (op === 'quitar') {
      PropertiesService.getScriptProperties().deleteProperty(RDIS_LLAVE_PROP_ + q.id);
      l = l.filter(function (x) { return x !== q; });
    } else return { ok: false, error: 'op: lista, aprobar o quitar' };
    rdisGuardar_(l);
    return rdisEstado_();
  }, { espera: 10000, ocupado: { ok: false, error: 'El Hub está ocupado; prueba de nuevo en unos segundos.' } });
}
/* El estado: encendida, el anillo abierto y la lista (sin llaves). También lo ve el robot (red_dispositivos_estado). */
function rdisEstado_() {
  var lat = rdisLatidos_();
  return { ok: true, encendida: rdisEncendida_(), anillo_abierto: rdisAnilloHoy_(), publico_listo: RDIS_PUBLICO_LISTO_, version: RDIS_VERSION_,
    equipos: rdisEquipos_().map(function (q) { return rdisPublico_(q, lat); }) };
}

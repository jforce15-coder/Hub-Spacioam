/* ═══ RESPALDO DIARIO (copia de las Propiedades del script) ═══════════════════════════════════════════
   Juan, 3-dic-2026 («implementemos esto»: el paso 5 del video de NetworkChuck, «copias del estado: si algo se rompe,
   vuelves atrás»). El código vive en GitHub y en las versiones de Apps Script; las hojas tienen el historial de versiones
   de Google. Lo único sin historia eran las Propiedades del script: los Kindle emparejados (KINDLE_PANTALLAS), los
   boletos, los ajustes de la voz, de WhatsApp, del cupo… Un error que las borra o las pisa no tenía vuelta atrás.
   - Una vez al día (de las 3:00 de Valencia en adelante, desde aprender): un JSON con todas las propiedades en la carpeta
     privada «Respaldos del Hub» del Drive de alma@. Se guardan los últimos RSP_DIAS_ días; los más viejos van a la papelera.
   - Nunca las llaves: ni las de LLAVES_PERMITIDAS_ (llaves.js), ni un nombre que diga KEY, TOKEN, SECRET, LLAVE, CLAVE,
     PASSWORD, REFRESH, COOKIE o termine en _URL, ni un valor con forma de llave (sk-…, ghp_…, AIza…). Una llave perdida se
     vuelve a pegar en Ajustes → Llaves; una llave copiada en Drive es una llave de más que cuidar.
   - Robot: respaldo_estado (fechas y cuántas propiedades, nunca valores), respaldo_hacer (uno ahora) y
     respaldo_restaurar { fecha, clave } (vuelve UNA propiedad a como estaba ese día; antes guarda el valor de ahora en un
     archivo «antes-…», así el cambio también tiene vuelta atrás). */
var RSP_CARPETA_PROP_ = 'RESPALDO_CARPETA_ID', RSP_DIA_PROP_ = 'RESPALDO_DIA', RSP_ZONA_ = 'Europe/Madrid', RSP_HORA_ = 3,
  RSP_DIAS_ = 30, RSP_PREFIJO_ = 'propiedades-', RSP_CARPETA_NOMBRE_ = 'Respaldos del Hub';
var RSP_NOMBRE_SECRETO_ = /KEY|TOKEN|SECRET|LLAVE|CLAVE|PASSWORD|REFRESH|COOKIE|_URL$/i;
var RSP_VALOR_SECRETO_ = /sk-ant-|sk-[A-Za-z0-9]{20}|ghp_|github_pat_|AIza[0-9A-Za-z_-]{20}|xox[abp]-|EAA[A-Za-z0-9]{20}|kdl_[a-f0-9]{64}/;

/* ¿Esta propiedad se queda fuera del respaldo? (y por lo tanto, nunca se restaura) */
function rspEsSecreta_(nombre, valor) {
  nombre = String(nombre || '');
  if (RSP_NOMBRE_SECRETO_.test(nombre) || /^PEDIDOS_HECHOS_/.test(nombre)) return true;   // lo segundo no es secreto: dura 30 días y restaurarlo haría repetir o negar pedidos (pedidounavez.js)
  if (typeof LLAVES_PERMITIDAS_ !== 'undefined' && LLAVES_PERMITIDAS_.some(function (l) { return l.nombre === nombre; })) return true;
  return RSP_VALOR_SECRETO_.test(String(valor == null ? '' : valor));
}
function rspFecha_(d) { return Utilities.formatDate(d || new Date(), RSP_ZONA_, 'yyyy-MM-dd'); }
function rspCarpeta_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty(RSP_CARPETA_PROP_);
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var c = DriveApp.createFolder(RSP_CARPETA_NOMBRE_); p.setProperty(RSP_CARPETA_PROP_, c.getId()); return c;
}
/* Los archivos de respaldo, del más nuevo al más viejo: [{ fecha, archivo }]. */
function rspArchivos_(carpeta) {
  var l = [], it = carpeta.getFiles();
  while (it.hasNext()) {
    var f = it.next(), m = String(f.getName()).match(/^propiedades-(\d{4}-\d{2}-\d{2})\.json$/);
    if (m) l.push({ fecha: m[1], archivo: f });
  }
  return l.sort(function (a, b) { return a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0; });
}

/* Hace el respaldo de hoy (si ya hay uno de hoy, lo reemplaza) y borra los de más de RSP_DIAS_ días. */
function rspHacer_() {
  var p = PropertiesService.getScriptProperties(), todas = p.getProperties(), props = {}, omitidas = 0, hoy = rspFecha_();
  Object.keys(todas).sort().forEach(function (k) {
    if (rspEsSecreta_(k, todas[k])) omitidas++; else props[k] = todas[k];
  });
  var carpeta = rspCarpeta_(), nombre = RSP_PREFIJO_ + hoy + '.json', lista = rspArchivos_(carpeta);
  lista.filter(function (x) { return x.fecha === hoy; }).forEach(function (x) { x.archivo.setTrashed(true); });
  carpeta.createFile(nombre, JSON.stringify({ fecha: hoy, hecho: new Date().toISOString(), propiedades: props }), 'application/json');
  /* Lo de más de RSP_DIAS_ días (los diarios y los «antes-» de una restauración) va a la papelera. */
  var limite = Date.now() - RSP_DIAS_ * 86400000, borrados = 0, it = carpeta.getFiles();
  while (it.hasNext()) {
    var f = it.next();
    if (/^(propiedades|antes)-.*\.json$/.test(String(f.getName())) && f.getDateCreated().getTime() < limite) { f.setTrashed(true); borrados++; }
  }
  p.setProperty(RSP_DIA_PROP_, hoy);
  return { ok: true, fecha: hoy, propiedades: Object.keys(props).length, omitidas: omitidas, borrados: borrados };
}

/* Desde aprender (cada hora): una vez al día, de las 3:00 de Valencia en adelante. Ligero: no es fondo, corre con el cupo en pausa. */
function rspSiToca_() {
  var ahora = new Date(), hoy = rspFecha_(ahora);
  if (PropertiesService.getScriptProperties().getProperty(RSP_DIA_PROP_) === hoy) return;
  if (typeof pedidoLimpiar_ === 'function') { try { pedidoLimpiar_(Date.now()); } catch (e) { console.error('pedidoLimpiar_: ' + e); } }
  if (Number(Utilities.formatDate(ahora, RSP_ZONA_, 'H')) < RSP_HORA_) return;
  var r = rspHacer_();
  console.log('Respaldo diario: ' + r.propiedades + ' propiedades (' + r.omitidas + ' llaves fuera), ' + r.borrados + ' viejos a la papelera');
}

/* Robot respaldo_estado: qué días hay y cuántas propiedades; nunca un nombre ni un valor. */
function rspEstado_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty(RSP_CARPETA_PROP_);
  if (!id) return { ok: true, respaldos: [], ultimo_dia: p.getProperty(RSP_DIA_PROP_) || '', nota: 'Todavía no hay respaldos.' };
  var lista = rspArchivos_(rspCarpeta_());
  return { ok: true, ultimo_dia: p.getProperty(RSP_DIA_PROP_) || '', dias_que_guarda: RSP_DIAS_,
    respaldos: lista.map(function (x) { return { fecha: x.fecha, kb: Math.round(x.archivo.getSize() / 102.4) / 10 }; }) };
}

/* Robot respaldo_restaurar { fecha, clave }: vuelve UNA propiedad a como estaba ese día. Nunca una llave. Antes guarda el
   valor de ahora en «antes-<día>-<hora>-<clave>.json» (no pisa el respaldo del día). No devuelve el valor. */
function rspRestaurar_(b) {
  b = b || {};
  var fecha = String(b.fecha || ''), clave = String(b.clave || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return { ok: false, error: 'Falta la fecha (aaaa-mm-dd).' };
  if (!/^[A-Za-z0-9_]{1,100}$/.test(clave)) return { ok: false, error: 'Falta la clave (el nombre de la propiedad).' };
  if (rspEsSecreta_(clave, '')) return { ok: false, error: 'Las llaves no se respaldan ni se restauran: pégala otra vez en Ajustes → Llaves.' };
  if (clave === 'CLAUDIO_API_TOPE_JUAN') return { ok: false, error: 'El tope de Claudio lo cambia Juan en Ajustes → Gasto de Alma.' };
  if (clave === 'HUB_PUERTA_ADMIN' || clave === 'HUB_PUERTA_ADMIN_FECHA') return { ok: false, error: 'La puerta de administradores solo se apaga a mano, con el robot puerta_admin.' };   // Decisión 222 (docs/decisiones/222-una-sola-puerta-de-administradores.md)
  if (clave === RSP_CARPETA_PROP_ || clave === RSP_DIA_PROP_) return { ok: false, error: 'Esa propiedad es del propio respaldo.' };
  var x = rspArchivos_(rspCarpeta_()).filter(function (a) { return a.fecha === fecha; })[0];
  if (!x) return { ok: false, error: 'No hay respaldo del ' + fecha + '.' };
  var datos; try { datos = JSON.parse(x.archivo.getBlob().getDataAsString()) || {}; } catch (e) { return { ok: false, error: 'El respaldo del ' + fecha + ' no se puede leer.' }; }
  var props = datos.propiedades || {};
  if (!Object.prototype.hasOwnProperty.call(props, clave)) return { ok: false, error: 'Ese día no había ' + clave + '.' };
  if (rspEsSecreta_(clave, props[clave])) return { ok: false, error: 'Ese valor parece una llave: no se restaura.' };
  var p = PropertiesService.getScriptProperties(), actual = p.getProperty(clave);
  if (actual === props[clave]) return { ok: true, clave: clave, fecha: fecha, cambio: false };
  var nombre = 'antes-' + Utilities.formatDate(new Date(), RSP_ZONA_, 'yyyy-MM-dd-HHmmss') + '-' + clave + '.json';
  if (!rspEsSecreta_(clave, actual)) rspCarpeta_().createFile(nombre, JSON.stringify({ clave: clave, valor: actual, restaurado_desde: fecha }), 'application/json');
  p.setProperty(clave, props[clave]);
  return { ok: true, clave: clave, fecha: fecha, cambio: true, guardado_antes: nombre };
}

/* Robot propiedades_tamano { top? }: cuánto pesan las Propiedades del script (Google deja 500 KB en total). Solo nombres y
   bytes (nombre + valor, en UTF-8), nunca un valor; las llaves cuentan en el total pero salen como «(llave)». Bajo pedido:
   nunca en un camino de cada minuto (lee el almacén entero). */
function rspTamanos_(b) {
  var todas = PropertiesService.getScriptProperties().getProperties(), total = 0, lista = [];
  Object.keys(todas).forEach(function (k) {
    var n = Utilities.newBlob(k + String(todas[k])).getBytes().length;
    total += n; lista.push({ nombre: rspEsSecreta_(k, todas[k]) ? '(llave)' : k, bytes: n });
  });
  lista.sort(function (x, y) { return y.bytes - x.bytes; });
  var top = Math.max(1, Math.min(60, Number(b && b.top) || 25));
  return { ok: true, propiedades: lista.length, total_kb: Math.round(total / 102.4) / 10, tope_kb: 500, mas_grandes: lista.slice(0, top) };
}

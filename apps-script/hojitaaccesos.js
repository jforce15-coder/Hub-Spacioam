/* ═══ ACCESOS EN EL TELÉFONO (Juan, 23-dic-2026: «WiFi y códigos permanentes o de emergencia sí debe tener… al igual que
   los códigos del equipo de limpieza») ═══════════════════════════════════════════════════════════════════════
   La otra respuesta de la acción «hojita»: { que: 'accesos', sobre } → { ok, sobre }, y adentro del sobre
   { v, hecho_a, borrar_h, casas, sin_clasificar }.
   Nunca va dentro de lo de hoy (hojita.js): la app la guarda en el Llavero y pide Face ID (docs/specs/hojita-sin-internet.md).
   Por casa, y solo de su fuente:
     · wifi        red y clave de la ficha (PropiedadesInfo: wifiNet/wifiPass y sus dos alternas);
     · permanente  el código que Epi tiene marcado permanente (es también el de emergencia, codigoEmergencia_);
     · equipo      el código del equipo de limpieza que Epi rota cada quincena: el de hoy y, si ya está, el que sigue.
   Lo que no dice qué es no sale ni se adivina: va en sin_clasificar con la casa y cuántos son. Los códigos de los huéspedes
   viven en sus conversaciones y en los trabajos de Epi (codigoAcceso): aquí no se leen.
   · Solo desde un equipo de la Red de dispositivos que Juan aprobó con su huella (reddispositivos.js, Decisión 164): el pedido
     y la respuesta van sellados con la llave de ese equipo, y tiene que ser un teléfono o una tableta. Quitarlo de la Red lo corta en el siguiente pedido.
   · Solo quien es admin_principal en Epi, según el perfil que el login da en ese momento, y además administrador
     principal en el Hub (llavesAdmin_). La lista guardada (op_admins3, 30 min) solo puede negar, nunca alcanza sola. De fábrica, apagada: HOJITA_ACCESOS.
   · Ningún valor en la caché, los registros, los errores ni una huella. Por eso los catch no escriben el error: el de un JSON
     dañado trae un pedazo del texto.
   · Antes de leer se anota quién, cuándo y desde qué equipo (ALMA_LOG); si no se pudo anotar, no sale nada.
   Decisión 173 (docs/decisiones/173-lo-de-hoy-en-el-telefono.md) · Prueba: .github/hojita.js */
var HOJITA_ACC_POR_HORA_ = 6, HOJITA_ACC_TIPOS_ = ['telefono', 'tableta'];
var HOJITA_ACC_BORRAR_H_ = 168;   // 7 días sin refrescarse: la app los borra
var HOJITA_COD_RX_ = /^[0-9A-Za-z#*]{3,12}$/;   // la misma forma que acepta Epi (epiCodigoPermanente_)
var HOJITA_WIFI_ = [['principal', 'wifiNet', 'wifiPass'], ['alterna', 'wifiNetBk', 'wifiPassBk'], ['alterna 2', 'wifiNetBk2', 'wifiPassBk2']];
/* Un campo de la ficha que parece un código y nadie dijo de qué es. */
var HOJITA_CAMPO_COD_RX_ = /code|c[oó]digo|clave|passw|combinac|keypad|teclado/i, HOJITA_CAMPO_ENTRADA_RX_ = /puerta|acceso|access|door|gate|entrada|^lock/i, HOJITA_CAMPO_PIN_RX_ = /(?:^|[_\s])(?:pin|PIN|Pin)(?:$|[_\s])|[a-z](?:Pin|PIN)(?:$|[A-Z_])|^pin[A-Z]/;
var HOJITA_CAMPO_NO_RX_ = /^wifi(?:Net|Pass)(?:Bk2?)?$|zip|postal|country|currency|lang|area|^qr/i;
/* El NOMBRE de una red que trae un código («Puerta 4821») o una clave escrita («Casa clave gatoazul»): no sale. Una red que
   se llama «Huéspedes», «Guest» o «Puerta Verde» sí. Pura. */
var HOJITA_RED_PUERTA_RX_ = /puerta|porton|\bdoor|\bgate\b|codigo|\bcod(?:\b|(?=\d))|\bcode|\bcaja|lockbox|keypad|teclado|cerradura|\bacceso|\baccess|\bentra/;
var HOJITA_RED_CLAVE_RX_ = /\bclave|contrasen|passw|\bpsw|\bpass\b|\bpin\b/;
function hojitaRedConCodigo_(red) {
  var p = hojitaPlano_(red).replace(/[_\-]+/g, ' ').replace(/\b(?:2[.,]?4|5)\s*g(?:hz)?\b/g, ' ');   // «2.4G» y «5G» son la banda
  return HOJITA_RED_CLAVE_RX_.test(p) || (HOJITA_RED_PUERTA_RX_.test(p) && (/\d\D{0,3}\d/.test(p) || HOJITA_NUMS_RX_.test(p)));
}

function hojitaAccTexto_(v, n) { return (typeof v === 'string' || typeof v === 'number') ? String(v).trim().slice(0, n) : ''; }
/* Cuántos campos de la ficha parecen un código sin decir su tipo. Solo cuenta. */
function hojitaCodigosSueltos_(o, nivel) {
  var n = 0; if (!o || typeof o !== 'object' || (nivel || 0) > 5) return 0;
  Object.keys(o).forEach(function (k) {
    var v = o[k];
    if (v && typeof v === 'object') n += hojitaCodigosSueltos_(v, (nivel || 0) + 1);
    else if ((HOJITA_CAMPO_COD_RX_.test(k) || HOJITA_CAMPO_PIN_RX_.test(k)) && !HOJITA_CAMPO_NO_RX_.test(k) && hojitaAccTexto_(v, 40)) n++;
    else if (HOJITA_CAMPO_ENTRADA_RX_.test(k) && HOJITA_TRES_RX_.test(hojitaAccTexto_(v, 400))) n++;   // «lock» es el tipo de cerradura; con números, alguien escribió ahí un código
  });
  return n;
}
/* Pura: filas de PropiedadesInfo + la tabla de códigos de Epi + el día → { casas, sin_clasificar }. */
function hojitaAccesosArmar_(filas, tabla, hoy) {
  var casas = [], sin = [], vistas = {}, cfg = tabla.__cfg || {};
  var suma = function (casa, n) { if (n) sin.push({ casa: hojitaCasa_(casa) || 'Sin nombre', n: n }); };
  var bueno = function (c) { return !!c && HOJITA_COD_RX_.test(c); };
  filas.forEach(function (f) {
    var nombre = String(f.property_name || '').trim(), casa = hojitaCasa_(nombre), k = cdNorm_(nombre), n = 0;
    if (!casa || !k || nombre.indexOf('__') >= 0 || vistas[k]) return;
    vistas[k] = 1;
    var j = null; try { j = JSON.parse(String(f.info_json || '{}')); } catch (e) {}
    j = j && typeof j === 'object' ? j : {};
    var o = { casa: casa };
    var w = HOJITA_WIFI_.map(function (x) { return { cual: x[0], red: hojitaAccTexto_(j[x[1]], 80), clave: hojitaAccTexto_(j[x[2]], 80) }; }).filter(function (x) {
      if (hojitaRedConCodigo_(x.red)) { n++; return false; }
      return x.red || x.clave;
    });
    if (w.length) o.wifi = w;
    n += hojitaCodigosSueltos_(j);
    var g = cfg[k] || {}, perm = hojitaAccTexto_(g.permCode, 40);
    if (perm && g.mode !== 'permanent') n++;   // quedó guardado, pero Epi ya no lo usa como permanente
    if (g.mode === 'permanent' && perm) { if (bueno(perm)) o.permanente = perm; else n++; }
    else if (g.mode !== 'none') {
      var eq = [], dia = hoy;
      for (var i = 0; i < 2; i++) {
        var q = cdQuincena_(dia), r = codigoEquipo_(nombre, dia, null, tabla);
        if (r && r.codigo && (r.tipo === 'quincena' || r.tipo === 'semana')) {
          var lun = cdLunes_(dia);
          if (bueno(r.codigo)) eq.push(r.tipo === 'quincena' ? { codigo: r.codigo, desde: q.key, hasta: q.hasta } : { codigo: r.codigo, desde: lun, hasta: sumarDias_(lun, 6) }); else n++;
        }
        dia = sumarDias_(q.hasta, 1);
      }
      if (eq.length) o.equipo = eq;
    }
    suma(nombre, n);
    if (o.wifi || o.permanente || o.equipo) casas.push(o);
  });
  /* Códigos de Epi con un nombre que ninguna ficha tiene: no se les busca una casa parecida. */
  var win = tabla[cdQuincena_(hoy).key] || {}, huerf = {};
  Object.keys(win).forEach(function (k) { if (!vistas[k] && hojitaAccTexto_(win[k], 40)) huerf[k] = (huerf[k] || 0) + 1; });
  Object.keys(cfg).forEach(function (k) { if (!vistas[k] && cfg[k] && hojitaAccTexto_(cfg[k].permCode, 40)) huerf[k] = (huerf[k] || 0) + 1; });
  Object.keys(huerf).forEach(function (k) { suma(k, huerf[k]); });
  return { casas: casas, sin_clasificar: sin };
}
/* ¿Es admin_principal en Epi? Solo ahí: serlo en otra app no abre puertas. Pura. */
function hojitaAccRol_(perfil) { return String((perfil && perfil.apps && perfil.apps.epi) || '').trim().toLowerCase() === 'admin_principal'; }
/* Robot: cuántas personas activas cumplen esa regla en el Control de usuarios. Solo el número. */
function hojitaAccesosCuantos_() {
  var n = 0, vistos = {};
  try {
    SpreadsheetApp.openById(SHEET_ACCESOS_ID).getSheets().forEach(function (sh) {
      var v = sh.getDataRange().getDisplayValues(), cab = (v[0] || []).map(function (x) { return hojitaPlano_(x).trim().replace(/\s+/g, '_'); });
      var ce = cab.findIndex(function (x) { return /^(email|correo|usuario|mail)/.test(x); }), cp = cab.indexOf('perm_epi'), cs = cab.findIndex(function (x) { return /^(estado|activo|active)$/.test(x); });
      if (ce < 0 || cp < 0) return;
      v.slice(1).forEach(function (r) {
        var em = String(r[ce]).trim().toLowerCase(); if (!em || vistos[em] || (cs >= 0 && /inactiv|baja|bloque|suspend|^no$|false/.test(hojitaPlano_(r[cs]).trim()))) return;
        if (hojitaAccRol_({ apps: { epi: r[cp] } })) { vistos[em] = 1; n++; }
      });
    });
  } catch (e) { return { ok: false, error: 'No pude leer el Control de usuarios.' }; }
  return { ok: true, cumplen: n };
}
function hojitaAccesosApi_(ses, b) {
  b = b || {};
  if (!ses || !ses.email) return { ok: false, error: 'session' };
  if (!hojitaEncendida_('HOJITA_ACCESOS')) return { ok: false, apagado: true, error: 'Los accesos en el teléfono están apagados.' };
  var no = { ok: false, error: 'No se pudieron preparar los accesos. Prueba en un rato.' };
  try {
    if (!rdisEncendida_()) return { ok: false, error: 'red_apagada' };
    var s = b.sobre || {}, x = rdisSobre_(s);
    if (x.no) return { ok: false, error: x.no.pendiente ? 'equipo' : 'sello' };
    if (s.op !== 'accesos' || x.q.etapa !== 'propios' || HOJITA_ACC_TIPOS_.indexOf(x.q.tipo) < 0) return { ok: false, error: 'equipo' };
    /* Otra vez, y sin la hora de caché del login: una sesión cerrada, o un rol quitado hace un minuto, ya no sirve aquí. */
    var f = sesionFresca_(b.session);
    if (!f || String(f.email).toLowerCase() !== String(ses.email).toLowerCase()) return { ok: false, error: 'session' };
    if (f.firma_local) return no;   // el login no contestó: con solo la firma no se entregan, y la app no borra lo suyo
    if (!hojitaAccRol_(f) || !llavesAdmin_(f)) return { ok: false, error: 'rol' };
    var cupo = hojitaCupo_('hojacc', f, HOJITA_ACC_POR_HORA_); if (cupo) return hojitaCupoNo_(cupo);
    hoja_(CFG.TAB_LOG).appendRow([Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HH:mm:ss'), '', '', 'ACCESOS', 'Accesos pedidos desde la app', '', '', '', '',
      celdaTexto_('equipo: ' + x.q.nombre + ' (' + x.q.id + ') · por ' + f.email)]);
    var filas = leerTabla_(CFG.TAB_PROPIEDADES), tabla = cdTablaLeer_();
    if (!filas.length || !tabla) return no;
    var r = hojitaAccesosArmar_(filas, tabla, cdHoy_());
    /* Sellada para ese equipo y para este pedido (s.n): ni un registro del camino ni otra sesión la pueden leer. */
    var dentro = { v: HOJITA_V_, hecho_a: new Date().toISOString(), borrar_h: HOJITA_ACC_BORRAR_H_, casas: r.casas, sin_clasificar: r.sin_clasificar };
    return { ok: true, sobre: rdisSellar_(x.llave, 'responde', x.q.id, 'accesos', dentro, s.n) };
  } catch (e) { console.error('hojita: no se pudieron preparar los accesos'); return no; }
}

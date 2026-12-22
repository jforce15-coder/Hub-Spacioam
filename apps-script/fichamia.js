/* ═══ FICHA DE MIS DATOS (Juan, 20-dic-2026) ═══════════════════════════════════════════════════════════════════════════
   «Tenemos que encontrar la manera más eficiente de obtener los datos. Ya tenemos acceso al correo, a las fotografías, al
   usuario… deberíamos empezar a crear una ficha ordenada del usuario. Si tiene mal alguno de los datos (bien en el teléfono,
   mal en su correo) deberíamos sugerirle el cambio… cuando se está haciendo un trámite el usuario revisa sus datos… y
   después decirle: “tienes en tu correo tu nombre incompleto, ¿quieres que lo corrijamos o lo dejamos como está?”».

   Qué hace:
     · ARMA la ficha sola desde las fuentes que ya tenemos: tu usuario de Alma (Control de usuarios: nombre, correo,
       teléfono) y tu correo (cómo sale tu nombre en lo que mandas y tus cuentas conectadas). La app suma lo suyo (tus
       fotos, un documento, tu teléfono) con { sugerir }. Por campo gana lo que tú confirmaste; si no, el dato más completo
       y, a la par, la fuente más confiable (FICHA_MIA_ORDEN_).
     · Lo que tú corriges queda CONFIRMADO (fuente «tú») y manda sobre todo.
     · Compara: si una fuente dice otra cosa (tu nombre incompleto en el correo), sale una SUGERENCIA: «¿Lo corregimos o lo
       dejamos como está?». «Dejarlo así» no vuelve a preguntar por ese mismo valor; «Corregir» dice dónde se cambia (Alma
       no cambia tu cuenta de Google ni Control de usuarios por su cuenta) y calla 3 días.
     · «Rellenar mis datos» de Los 4 (cuatrolanzar.js) pasa la ficha en el contexto del pedido (fichaMiaContexto_): lo
       privado lo trae Alma (Decisión 080). Cada línea pasa por cuatroSecreto_: lo que parece tarjeta (un DPI de 13
       dígitos también) no va y queda «Te toca a ti». Nunca contraseñas, códigos, llaves ni tarjeta.
   Se guarda en las Propiedades del script (FICHA_MIA), nunca en una hoja ni en el repo. Solo el administrador principal.
   Página: alma/mis-datos.html (acción «fichaMia»). Prueba: .github/ficha-mia.js. ══════════════════════════════════════ */
var FICHA_MIA_PROP_ = 'FICHA_MIA';
var FICHA_MIA_PAGINA_ = 'https://hub.spacioam.com/alma/mis-datos.html';
var FICHA_MIA_CAMPOS_ = [
  { id: 'nombre', t: 'Nombre completo', el: 'tu nombre' },
  { id: 'documento', t: 'Documento (DPI o pasaporte)', el: 'tu documento' },
  { id: 'nacimiento', t: 'Fecha de nacimiento', el: 'tu fecha de nacimiento' },
  { id: 'nacionalidad', t: 'Nacionalidad', el: 'tu nacionalidad' },
  { id: 'direccion', t: 'Dirección', el: 'tu dirección' },
  { id: 'telefono', t: 'Teléfono', el: 'tu teléfono' },
  { id: 'correo', t: 'Correo', el: 'tu correo' }];
/* De dónde salió cada dato (la Fuente del glosario), de la más confiable a la menos. */
var FICHA_MIA_FUENTES_ = { tu: 'lo que tú escribiste', documento: 'un documento tuyo', fotos: 'tus fotos', usuario: 'tu usuario de Alma', telefono: 'tu teléfono', correo: 'tu correo' };
var FICHA_MIA_ORDEN_ = ['tu', 'documento', 'fotos', 'usuario', 'telefono', 'correo'];
var FICHA_MIA_DE_APP_ = ['documento', 'fotos', 'telefono'];   // lo que la app puede sumar con { sugerir }
/* Teléfono y correo pueden ser varios y todos buenos: no se sugiere cambiarlos. */
var FICHA_MIA_SIN_SUGERIR_ = { telefono: 1, correo: 1 };
var FICHA_MIA_CORREGIR_ = {
  correo: { como: 'Gmail usa el nombre de tu cuenta de Google: cámbialo en Información personal › Nombre.', enlace: 'https://myaccount.google.com/personal-info' },
  usuario: { como: 'Cámbialo en tu fila de Control de usuarios; Alma lo toma de ahí.', enlace: '' },   // el enlace sale de SHEET_ACCESOS_ID (fichaMiaApi_)
  telefono: { como: 'En el iPhone: Contactos › tu tarjeta (arriba de todo) › Editar.', enlace: '' }
};
var FICHA_MIA_CALLA_MS_ = 3 * 24 * 3600 * 1000;

function fichaMiaCampo_(id) { return FICHA_MIA_CAMPOS_.filter(function (c) { return c.id === id; })[0] || null; }
function fichaMiaLimpio_(v) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim(); }
/* Para comparar: sin acentos ni mayúsculas; el teléfono por sus últimos 8 dígitos. */
function fichaMiaNorm_(campo, v) {
  var t = fichaMiaLimpio_(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (campo === 'telefono') return t.replace(/\D/g, '').slice(-8);
  if (campo === 'documento') return t.replace(/[^a-z0-9]/g, '');
  return t.replace(/[.,;]/g, ' ').replace(/\s+/g, ' ').trim();
}
function fichaMiaPalabras_(campo, v) { return fichaMiaNorm_(campo, v).split(' ').filter(Boolean); }
/* a trae todo lo de b y algo más (b está incompleto respecto de a). */
function fichaMiaCubre_(campo, a, b) {
  var A = fichaMiaPalabras_(campo, a), B = fichaMiaPalabras_(campo, b);
  return A.length > B.length && B.every(function (w) { return A.indexOf(w) >= 0; });
}
/* Un valor que se puede guardar: corto, sin claves ni tarjetas. → { ok, v } o { ok:false, error } */
function fichaMiaValidar_(campo, v) {
  var c = fichaMiaCampo_(campo); if (!c) return { ok: false, error: 'Campo: ' + FICHA_MIA_CAMPOS_.map(function (x) { return x.id; }).join(', ') + '.' };
  var t = fichaMiaLimpio_(v);
  if (t.length > 160) return { ok: false, error: 'Es muy largo (máximo 160 letras).' };
  if (campo === 'correo' && t && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return { ok: false, error: 'Ese correo no se ve bien.' };
  var dig = t.replace(/\D/g, '');
  if (campo === 'documento' && dig.length >= 15) return { ok: false, error: 'Eso parece un número de tarjeta: en tu ficha nunca van tarjetas.' };
  var s = typeof cuatroSecreto_ === 'function' ? cuatroSecreto_(t) : '';
  if (s && !(campo === 'documento' && /tarjeta/.test(s) && dig.length < 15)) return { ok: false, error: s };
  return { ok: true, v: t };
}
function fichaMiaLeer_() {
  var g = null; try { g = JSON.parse(PropertiesService.getScriptProperties().getProperty(FICHA_MIA_PROP_) || 'null'); } catch (e) {}
  g = g && typeof g === 'object' ? g : {};
  return { campos: g.campos && typeof g.campos === 'object' ? g.campos : {}, dejar: Array.isArray(g.dejar) ? g.dejar : [], callar: g.callar && typeof g.callar === 'object' ? g.callar : {}, app: Array.isArray(g.app) ? g.app : [] };
}
function fichaMiaEscribir_(g) { PropertiesService.getScriptProperties().setProperty(FICHA_MIA_PROP_, JSON.stringify(g)); }

/* Lo que ya sabe el Hub, sin pedirle nada a Juan: su usuario y su correo. → [{ campo, v, fuente }] */
function fichaMiaFuentesHub_(adm) {
  var L = [];
  if (adm) {
    if (adm.nombre && !/@/.test(adm.nombre)) L.push({ campo: 'nombre', v: adm.nombre, fuente: 'usuario' });
    if (adm.email) L.push({ campo: 'correo', v: adm.email, fuente: 'usuario' });
    if (adm.tels && adm.tels[0]) L.push({ campo: 'telefono', v: adm.tels[0], fuente: 'usuario' });
  }
  try { L = L.concat(fichaMiaDelCorreo_(adm)); } catch (e) { console.error('fichaMiaDelCorreo_: ' + e); }
  return L;
}
/* Tu correo: cómo sale tu nombre en lo que tú mandas (el nombre que más se repite) y tus cuentas conectadas. Solo lee las
   últimas 400 filas de la bandeja; nunca el cuerpo. */
function fichaMiaDelCorreo_(adm) {
  if (typeof correoCuentas_ !== 'function' || typeof hojaCorreos_ !== 'function') return [];
  var cuentas = correoCuentas_().map(function (c) { return String(c.cuenta || '').toLowerCase(); }).filter(Boolean);
  var mias = cuentas.concat(adm && adm.email ? [String(adm.email).toLowerCase()] : []).concat((adm && adm.alternos) || []);
  var sh = hojaCorreos_(), n = sh.getLastRow(), L = [];
  if (n >= 2) {
    var desde = Math.max(2, n - 399), cab = CORREOS_CAB_, iDe = cab.indexOf('de'), iNom = cab.indexOf('de_nombre');
    var v = sh.getRange(desde, 1, n - desde + 1, cab.length).getValues(), cuenta = {};
    v.forEach(function (r) {
      var de = String(r[iDe] || '').toLowerCase(), nom = fichaMiaLimpio_(String(r[iNom] || '').replace(/^["']|["']$/g, ''));
      if (nom && !/@/.test(nom) && mias.indexOf(de) >= 0) cuenta[nom] = (cuenta[nom] || 0) + 1;
    });
    var top = Object.keys(cuenta).sort(function (a, b) { return cuenta[b] - cuenta[a]; })[0];
    if (top) L.push({ campo: 'nombre', v: top, fuente: 'correo' });
  }
  cuentas.slice(0, 3).forEach(function (c) { L.push({ campo: 'correo', v: c, fuente: 'correo' }); });
  return L;
}
function fichaMiaClave_(campo, fuente, v) { return campo + '|' + fuente + '|' + fichaMiaNorm_(campo, v); }
/* EL armado (sin red): lo guardado + los candidatos → { campos, sugerencias }. ahora: ms (para lo que calla 3 días). */
function fichaMiaArmar_(g, cands, ahora) {
  var orden = function (f) { var i = FICHA_MIA_ORDEN_.indexOf(f); return i < 0 ? 99 : i; };
  var campos = [], sugerencias = [];
  FICHA_MIA_CAMPOS_.forEach(function (c) {
    var mios = (cands || []).filter(function (x) { return x.campo === c.id && fichaMiaLimpio_(x.v); });
    var vistos = {}; mios = mios.filter(function (x) { var k = x.fuente + '|' + fichaMiaNorm_(c.id, x.v); if (vistos[k]) return false; vistos[k] = 1; return true; });
    var conf = g.campos[c.id] && fichaMiaLimpio_(g.campos[c.id].v) ? g.campos[c.id] : null, el = null;
    if (conf) el = { v: conf.v, fuente: 'tu', confirmado: true, ts: conf.ts || 0 };
    else if (mios.length) {
      /* el más completo (trae a los otros) y, a la par, la fuente más confiable */
      var gana = mios.slice().sort(function (a, b) {
        var ca = mios.filter(function (o) { return fichaMiaCubre_(c.id, a.v, o.v); }).length, cb = mios.filter(function (o) { return fichaMiaCubre_(c.id, b.v, o.v); }).length;
        return cb - ca || orden(a.fuente) - orden(b.fuente);
      })[0];
      el = { v: fichaMiaLimpio_(gana.v), fuente: gana.fuente, confirmado: false };
    }
    campos.push({ id: c.id, t: c.t, v: el ? el.v : '', fuente: el ? el.fuente : '', fuente_t: el ? FICHA_MIA_FUENTES_[el.fuente] || el.fuente : '', confirmado: !!(el && el.confirmado) });
    if (!el || FICHA_MIA_SIN_SUGERIR_[c.id]) return;
    mios.forEach(function (x) {
      if (x.fuente === el.fuente || fichaMiaNorm_(c.id, x.v) === fichaMiaNorm_(c.id, el.v)) return;
      var clave = fichaMiaClave_(c.id, x.fuente, x.v);
      if (g.dejar.indexOf(clave) >= 0 || (g.callar[clave] && ahora - g.callar[clave] < FICHA_MIA_CALLA_MS_)) return;
      var inc = fichaMiaCubre_(c.id, el.v, x.v), donde = FICHA_MIA_FUENTES_[x.fuente] || x.fuente;
      sugerencias.push({ clave: clave, campo: c.id, fuente: x.fuente, tiene: fichaMiaLimpio_(x.v), valor: el.v, incompleto: inc, se_corrige: !!FICHA_MIA_CORREGIR_[x.fuente],
        texto: inc ? 'En ' + donde + ' tienes ' + c.el + ' incompleto: «' + fichaMiaLimpio_(x.v) + '». ¿Lo corregimos o lo dejamos como está?'
          : 'En ' + donde + ', ' + c.el + ' dice «' + fichaMiaLimpio_(x.v) + '» y en tu ficha «' + el.v + '». ¿Lo corregimos o lo dejamos como está?' });
    });
  });
  return { campos: campos, sugerencias: sugerencias.slice(0, 6) };
}
function fichaMiaVista_(adm) {
  var g = fichaMiaLeer_(), cands = fichaMiaFuentesHub_(adm).concat(g.app.map(function (x) { return { campo: x.campo, v: x.v, fuente: x.fuente }; }));
  var a = fichaMiaArmar_(g, cands, Date.now());
  return { ok: true, campos: a.campos, sugerencias: a.sugerencias, pagina: FICHA_MIA_PAGINA_ };
}
/* Para «Rellenar mis datos»: la ficha como texto del contexto del pedido. Lo que no pasa cuatroSecreto_ (un DPI de 13
   dígitos parece tarjeta) no va: lo escribe Juan («Te toca a ti»). '' si no hay nada. */
function fichaMiaContexto_(adm) {
  var v; try { v = fichaMiaVista_(adm); } catch (e) { console.error('fichaMiaContexto_: ' + e); return ''; }
  var L = [], juan = [];
  v.campos.forEach(function (c) {
    if (!c.v) return;
    var l = c.t + ': ' + c.v + ' (' + (c.confirmado ? 'Juan lo confirmó' : 'de ' + c.fuente_t) + ')';
    if (typeof cuatroSecreto_ === 'function' && cuatroSecreto_(l)) juan.push(c.t); else L.push('- ' + l);
  });
  if (!L.length && !juan.length) return '';
  return 'Ficha de mis datos (la armó Alma con lo que ya sabe; úsala para los campos):\n' + L.join('\n') +
    (juan.length ? '\n- ' + juan.join(', ') + ': lo escribe Juan («Te toca a ti»).' : '');
}
/* La API (acción «fichaMia», solo el principal):
   {} → la ficha y las sugerencias · { guardar: { campo, v } } → queda confirmado (v vacío lo quita) ·
   { decidir: { clave, que: 'dejar'|'corregir' } } · { sugerir: [{ campo, v, fuente: documento|fotos|telefono }] } (la app). */
function fichaMiaApi_(ses, b) {
  b = b || {};
  var adm = typeof cuatroPrincipal_ === 'function' ? cuatroPrincipal_(ses) : null;
  if (!adm) return { ok: false, error: 'Tu ficha es solo del administrador principal.' };
  var r = conCandado_(function () {
    var g = fichaMiaLeer_();
    if (b.guardar && typeof b.guardar === 'object') {
      var val = fichaMiaValidar_(String(b.guardar.campo || ''), b.guardar.v); if (!val.ok) return val;
      if (val.v) g.campos[b.guardar.campo] = { v: val.v, ts: Date.now() }; else delete g.campos[b.guardar.campo];
      fichaMiaEscribir_(g); return { ok: true, que: val.v ? 'Guardado: ahora manda lo que tú escribiste.' : 'Lo quité de tu ficha.' };
    }
    if (b.decidir && typeof b.decidir === 'object') {
      var clave = String(b.decidir.clave || '').slice(0, 260), que = String(b.decidir.que || '');
      if (!/^[a-z]+\|[a-z]+\|/.test(clave)) return { ok: false, error: 'Falta la sugerencia.' };
      if (que === 'dejar') { g.dejar = g.dejar.filter(function (x) { return x !== clave; }).concat([clave]).slice(-100); fichaMiaEscribir_(g); return { ok: true, que: 'Lo dejamos como está: no te lo vuelvo a preguntar.' }; }
      if (que !== 'corregir') return { ok: false, error: 'que: dejar o corregir.' };
      var fuente = clave.split('|')[1], cmo = FICHA_MIA_CORREGIR_[fuente];
      if (!cmo) return { ok: false, error: 'Eso sale de ' + (FICHA_MIA_FUENTES_[fuente] || fuente) + ': no se corrige; si no te sirve, déjalo como está.' };
      g.callar[clave] = Date.now(); fichaMiaEscribir_(g);
      var enl = cmo.enlace || (fuente === 'usuario' && typeof SHEET_ACCESOS_ID !== 'undefined' ? 'https://docs.google.com/spreadsheets/d/' + SHEET_ACCESOS_ID : '');
      return { ok: true, que: cmo.como + ' Cuando lo cambies, esta sugerencia ya no sale.', enlace: enl };
    }
    if (Array.isArray(b.sugerir)) {
      var n = 0;
      b.sugerir.slice(0, 10).forEach(function (x) {
        if (!x || FICHA_MIA_DE_APP_.indexOf(String(x.fuente)) < 0) return;
        var val = fichaMiaValidar_(String(x.campo || ''), x.v); if (!val.ok || !val.v) return;
        var k = fichaMiaClave_(x.campo, x.fuente, val.v);
        g.app = g.app.filter(function (o) { return fichaMiaClave_(o.campo, o.fuente, o.v) !== k; }).concat([{ campo: x.campo, v: val.v, fuente: x.fuente, ts: Date.now() }]).slice(-30); n++;
      });
      fichaMiaEscribir_(g); return { ok: true, que: n ? 'Sumé ' + n + (n === 1 ? ' dato' : ' datos') + ' a tu ficha.' : 'No sumé nada: nada se veía bien.' };
    }
    return { ok: true };
  });
  if (!r || r.ok === false) return r;
  var v = fichaMiaVista_(adm); if (r.que) v.que = r.que; if (r.enlace) v.enlace = r.enlace;
  return v;
}

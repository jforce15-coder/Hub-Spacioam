/* ═══ LUGARES GUARDADOS (Juan, 27-nov-2026: «Si es un evento recurrente, por ejemplo recoger a los niños de la escuela, esa
   ubicación la deberíamos guardar para futuras referencias. Cada vez que hablemos, por ejemplo, del colegio de mis hijos,
   ya deberíamos saber exactamente a dónde ir o de qué estoy hablando») ═══════════════════════════════════════════════════
   Un lugar guardado es un sitio al que el administrador va seguido: su nombre corto («Colegio»), cómo le dice («el colegio
   de mis hijos», «la escuela»), la dirección y cómo va (carro, bici, a pie o en bus, los medios de la Guía de camino).
   · Dónde vive: la hoja privada ALMA_LUGARES del Hub, una fila por lugar y por administrador. Nunca en el repo, en un issue
     ni en la copia del teléfono (SACopia no la conoce): las direcciones son de la vida personal.
   · Quién: cada administrador ve y cambia solo los suyos (su sesión del Hub).
   · Un lugar puede quedar ligado a un evento que se repite (serie: la huella del evento de Google Calendar, y su título):
     la próxima vez que salga ese evento en Tu día ya trae su destino.
   · El chat de Alma los conoce sin preguntar (lugaresBloque_ en opAgente_): si el mensaje nombra un alias, la línea
     LUGAR GUARDADO va en ESTE TURNO con la dirección y el medio. Sin alias en el mensaje no se agrega nada (el prompt no
     crece). La voz de ElevenLabs no se toca: si pide cómo llegar, su sistema (la secretaria) pasa por el mismo chat.
   Check: .github/tu-dia.js. */

var LUG_CAB_ = ['id', 'admin', 'nombre', 'alias', 'direccion', 'modo', 'serie', 'evento', 'creado', 'actualizado'];
var LUG_CACHE_S_ = 21600, LUG_MAX_ = 40, LUG_ALIAS_MAX_ = 6;
/* Palabras que no hacen único a un alias: «el colegio» y «colegio» son lo mismo. */
var LUG_ARTICULO_RX_ = /^(el|la|los|las|al|del|a|de|mi|mis)\s+/;

function lugHoja_() { return hojaCrear_('ALMA_LUGARES', LUG_CAB_); }
function lugClave_(email) { return 'lug_' + vivoClave_(email); }
/* «Al colegio de mis hijos» → «colegio de mis hijos»: minúsculas, sin tildes ni signos y sin el artículo del principio. */
function lugNorm_(t) {
  var s = norm_(t).replace(/[^a-z0-9ñ]+/g, ' ').replace(/\s+/g, ' ').trim();
  for (var i = 0; i < 3 && LUG_ARTICULO_RX_.test(s); i++) s = s.replace(LUG_ARTICULO_RX_, '');
  return s;
}
function lugModo_(m) { var x = typeof guiaModo_ === 'function' ? guiaModo_(m) : ''; return x || (GUIA_MODOS_ && GUIA_MODOS_[m] ? m : ''); }

/* Los lugares de un administrador (caché de 6 h por persona; se borra al guardar). → [{ id, nombre, alias[], direccion, modo, serie, evento }] */
function lugLeer_(email) {
  email = String(email || '').toLowerCase(); if (!email) return [];
  var c = CacheService.getScriptCache(), k = lugClave_(email), x = null;
  try { x = JSON.parse(c.get(k) || 'null'); } catch (e) {}
  if (Array.isArray(x)) return x;
  var sh = lugHoja_(), n = sh.getLastRow(), out = [];
  if (n >= 2) sh.getRange(2, 1, n - 1, LUG_CAB_.length).getValues().forEach(function (v) {
    if (String(v[1]).toLowerCase() !== email || !String(v[4]).trim()) return;
    out.push({ id: String(v[0]), nombre: String(v[2]).replace(/^'/, ''), alias: String(v[3] || '').split('|').map(function (a) { return a.replace(/^'/, '').trim(); }).filter(Boolean),
      direccion: String(v[4]).replace(/^'/, ''), modo: lugModo_(v[5]), serie: String(v[6] || ''), evento: String(v[7] || '').replace(/^'/, '') });
  });
  try { c.put(k, JSON.stringify(out), LUG_CACHE_S_); } catch (e) {}
  return out;
}

/* Las formas de llamarlo, ya normalizadas y sin repetir (el nombre también cuenta). Solo las de 4 letras o más. */
function lugFormas_(l) {
  var vistos = {}, out = [];
  [l.nombre].concat(l.alias || []).forEach(function (a) { var s = lugNorm_(a); if (s.length >= 4 && !vistos[s]) { vistos[s] = 1; out.push(s); } });
  return out;
}
/* ¿El texto nombra un lugar guardado? → { lugar, forma } con la forma más larga que aparece entera, o null. */
function lugEnTexto_(lugares, texto) {
  var q = ' ' + lugNorm_(texto) + ' ', mejor = null;
  if (q.length < 6) return null;
  (lugares || []).forEach(function (l) {
    lugFormas_(l).forEach(function (f) {
      if (q.indexOf(' ' + f + ' ') >= 0 && (!mejor || f.length > mejor.forma.length)) mejor = { lugar: l, forma: f };
    });
  });
  return mejor;
}
/* El lugar de un evento: el que quedó ligado a su serie, el que se guardó con su mismo título o el que nombra su título. */
function lugDeEvento_(lugares, ev) {
  if (!ev) return null;
  var l = (lugares || []), t = lugNorm_(ev.t);
  return l.filter(function (x) { return ev.serie && x.serie === ev.serie; })[0] ||
    l.filter(function (x) { return x.evento && lugNorm_(x.evento) === t; })[0] ||
    ((lugEnTexto_(l, ev.t) || {}).lugar) || ((ev.lugar && lugEnTexto_(l, ev.lugar)) || {}).lugar || null;
}

/* Guardar o cambiar uno. o: { id?, nombre, alias (texto o lista), direccion, modo, serie?, evento? } → { ok, lugar } | { ok: false, error } */
function lugGuardar_(adm, o) {
  o = o || {};
  if (!adm || !adm.email) return { ok: false, error: 'session' };
  var dir = String(o.direccion || '').replace(/\s+/g, ' ').trim().slice(0, 200), nombre = String(o.nombre || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  if (dir.length < 3) return { ok: false, error: 'Falta la dirección o el nombre del lugar.' };
  if (!nombre) nombre = dir.split(',')[0].slice(0, 40);
  var alias = (Array.isArray(o.alias) ? o.alias : String(o.alias || '').split(/[|;\n]+/)).map(function (a) { return String(a || '').replace(/\s+/g, ' ').trim().slice(0, 60); })
    .filter(function (a) { return lugNorm_(a).length >= 4; }).slice(0, LUG_ALIAS_MAX_);
  var modo = lugModo_(o.modo) || 'carro', serie = String(o.serie || '').replace(/[^a-z0-9]/gi, '').slice(0, 20), evento = String(o.evento || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  var email = String(adm.email).toLowerCase(), ahora = new Date().toISOString(), id = '';
  var soltar = candadoTomar_(8000, { usuario: true }); if (!soltar) return { ok: false, error: 'Otra cosa se estaba guardando; prueba otra vez.' };
  try {
    var sh = lugHoja_(), n = sh.getLastRow(), v = n >= 2 ? sh.getRange(2, 1, n - 1, LUG_CAB_.length).getValues() : [], fila = -1, mios = 0;
    v.forEach(function (r, i) {
      if (String(r[1]).toLowerCase() !== email) return;
      mios++;
      /* El mismo lugar: su id, o el mismo nombre corto (se actualiza en vez de duplicarse). */
      if ((o.id && String(r[0]) === String(o.id)) || (!o.id && lugNorm_(r[2]) === lugNorm_(nombre))) fila = i;
    });
    if (fila < 0 && mios >= LUG_MAX_) return { ok: false, error: 'Ya tienes ' + LUG_MAX_ + ' lugares guardados; borra uno primero.' };
    var vieja = fila >= 0 ? v[fila] : null;
    id = vieja ? String(vieja[0]) : 'lg' + Date.now();
    /* Lo que ya tenía y no se cambió se queda (un alias nuevo se suma a los de antes). */
    if (vieja) {
      String(vieja[3] || '').split('|').map(function (a) { return a.replace(/^'/, '').trim(); }).filter(Boolean).forEach(function (a) {
        if (alias.length < LUG_ALIAS_MAX_ && !alias.some(function (b) { return lugNorm_(b) === lugNorm_(a); })) alias.push(a);
      });
      if (!serie) serie = String(vieja[6] || ''); if (!evento) evento = String(vieja[7] || '').replace(/^'/, '');
    }
    var datos = [id, email, celdaTexto_(nombre), celdaTexto_(alias.join(' | ')), celdaTexto_(dir), modo, serie, celdaTexto_(evento), vieja ? vieja[8] : ahora, ahora];
    if (fila >= 0) sh.getRange(fila + 2, 1, 1, LUG_CAB_.length).setValues(celdaSegura_([datos], true)); else sh.appendRow(celdaSegura_(datos));
  } finally { soltar(); }
  try { CacheService.getScriptCache().remove(lugClave_(email)); } catch (e) {}
  try { if (typeof guiaPrefGuardar_ === 'function') guiaPrefGuardar_(email, dir, modo); } catch (e) {}   // el medio queda también para la Guía de camino
  return { ok: true, lugar: { id: id, nombre: nombre, alias: alias, direccion: dir, modo: modo, serie: serie, evento: evento } };
}
function lugBorrar_(adm, id) {
  if (!adm || !adm.email || !id) return { ok: false, error: 'Falta cuál.' };
  var email = String(adm.email).toLowerCase(), hecho = false;
  var soltar = candadoTomar_(8000, { usuario: true }); if (!soltar) return { ok: false, error: 'Otra cosa se estaba guardando; prueba otra vez.' };
  try {
    var sh = lugHoja_(), n = sh.getLastRow(); if (n < 2) return { ok: false, error: 'No encontré ese lugar.' };
    var v = sh.getRange(2, 1, n - 1, 2).getValues();
    for (var i = v.length - 1; i >= 0; i--) if (String(v[i][0]) === String(id) && String(v[i][1]).toLowerCase() === email) { sh.deleteRow(i + 2); hecho = true; break; }
  } finally { soltar(); }
  try { CacheService.getScriptCache().remove(lugClave_(email)); } catch (e) {}
  return hecho ? { ok: true } : { ok: false, error: 'No encontré ese lugar.' };
}

/* ESTE TURNO del chat (agente.js): si el mensaje nombra un lugar guardado, Alma ya sabe a dónde es. '' si no nombra ninguno. */
function lugaresBloque_(adm, texto) {
  if (!adm || !adm.email || !String(texto || '').trim()) return '';
  var l = []; try { l = lugLeer_(adm.email); } catch (e) { return ''; }
  if (!l.length) return '';
  var m = lugEnTexto_(l, texto); if (!m) return '';
  var x = m.lugar, modo = GUIA_MODOS_[x.modo] ? GUIA_MODOS_[x.modo].texto : '';
  return '\nLUGAR GUARDADO (de su lista privada; ya sabes a dónde es, no le preguntes): «' + m.forma + '» = ' + x.nombre + ', ' + x.direccion +
    (modo ? '; suele ir ' + modo : '') + '. Para cómo llegar, usa esa dirección como destino.';
}

/* ── Acciones de la página (solo con la sesión de un administrador; cada quien lo suyo) ── */
function lugAdm_(ses) { return ses && ses.email ? vozWebAdmin_(ses) : null; }
function lugaresApi_(ses) {
  var adm = lugAdm_(ses); if (!adm) return { ok: false, error: 'session' };
  return { ok: true, lugares: lugLeer_(adm.email), modos: Object.keys(GUIA_MODOS_) };
}
/* lugarGuardar { id?, nombre, alias, direccion, modo, ev?, ligar? }: con ev y ligar, queda ligado a ese evento (su serie y su
   título) y la próxima vez que salga ya sabe a dónde va. */
function lugarGuardarApi_(ses, b) {
  b = b || {};
  var adm = lugAdm_(ses); if (!adm) return { ok: false, error: 'session' };
  var o = { id: b.id, nombre: b.nombre, alias: b.alias, direccion: b.direccion, modo: b.modo };
  if (b.ev && b.ligar && typeof diaEvento_ === 'function' && tvPrincipal_(adm)) { var ev = diaEvento_(String(b.ev)); if (ev) { o.serie = ev.serie; o.evento = ev.t; } }
  var r = lugGuardar_(adm, o);
  try { if (r.ok) CacheService.getScriptCache().remove('dia_' + vivoClave_(adm.email)); } catch (e) {}   // Tu día lo ve enseguida
  return r;
}
function lugarBorrarApi_(ses, b) {
  var adm = lugAdm_(ses); if (!adm) return { ok: false, error: 'session' };
  return lugBorrar_(adm, String((b || {}).id || ''));
}

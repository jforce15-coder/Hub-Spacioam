/* ═══ CASA · LOS DISPOSITIVOS (Juan, 29-nov-2026, Ronda 6 · Casa C) ══════════════════════════════════════════════════
   La pantalla Casa del Kindle va por DISPOSITIVO y con su estado (un botón por dispositivo: tocar = prender, otra vez =
   apagar; − y + para el brillo, la temperatura o el volumen), no por comando suelto. Este archivo es el modelo:
   · Dispositivo de Casa: { id, nombre (como se llama en Google Home), etiqueta (lo que se ve), sala, tipo luz|aire|musica|
     enchufe, regulable (luz con brillo), toda (musica: el grupo de toda la casa, solo «parar») } en la hoja privada
     CASA_DISPOSITIVOS. Si está vacía, se arma sola UNA vez con la lista de comandos de la hoja CASA (casaDispSemilla_ lee
     sus frases: «enciende X», «pon X a 22 grados», «pon X al 50 %», «… la música en X»…). La hoja CASA no cambia: Alma
     (casa_comando), Ajustes → Casa y el Kindle del navegador siguen con sus comandos.
   · Las frases salen SOLO de plantillas fijas por tipo (CASA_PLANTILLAS_) con el nombre de la hoja y un número acotado
     (brillo 10–100 de 10 en 10, temperatura 16–30, volumen 0–100); cada una pasa casaFraseMotivo_ y va por casaMandar_
     (el mismo freno de 1 s, tope por hora, firma y registro que los comandos). El Kindle nunca manda una frase, un nombre
     de Google ni un id: manda el número del dispositivo en su boleto y una letra de control (kindleacciones.js).
   · El estado de cada dispositivo (propiedad CASA_ESTADO): on, brillo, temp, vol, t (cuándo cambió), conf (lo confirmó
     Google), ct (cuándo), pend (la orden que va en camino, para pintar «Prendiendo…»), err (no respondió). Se ve al
     instante el último conocido; casaDispRevisar_ lo corrige en segundo plano preguntándole a Google por el puente
     (POST /estado, solo preguntas de plantilla). Si el puente todavía no tiene /estado, queda el recordado «sin confirmar».
   · Colores de la luz (Juan, 29-nov-2026, Ronda 7): una luz con «color» (sí/no, columna «color» de la hoja) cambia de
     color con una PALETA FIJA de 8 (CASA_COLORES_: blanco cálido, blanco frío, amarillo, naranja, rojo, rosa, morado y
     azul) y una sola plantilla, «pon {n} en {c}». El Kindle manda el NÚMERO del color en la paleta («d3c4» = el
     dispositivo 3 de su boleto, color 4), nunca un texto. Luces del Playroom (Playroom Lights) lo trae de fábrica
     (CASA_COLOR_DE_FABRICA_: en la semilla y en una hoja de antes, sin la columna «color»). El estado recuerda el color
     (color: su número); el puente /estado no lo pregunta.
   Check: .github/casa.js (sección 8) y .github/kindle-pantalla.js (sección 9). Nombres con casaDisp / CASA_DISP. */

/* «color» va al final: una hoja de antes (sin esa columna) se sigue leyendo igual. */
var CASA_DISP_TAB_ = 'CASA_DISPOSITIVOS', CASA_DISP_CAB_ = ['id', 'nombre', 'etiqueta', 'sala', 'tipo', 'regulable', 'toda', 'actualizado', 'por', 'color'];
var CASA_DISP_MAX_ = 16, CASA_DISP_CACHE_K_ = 'casa_disp_v1', CASA_DISP_ID_RX_ = /^[a-z0-9_]{2,24}$/;
var CASA_DISP_TIPOS_ = ['luz', 'aire', 'musica', 'enchufe'];
/* El nombre en Google Home: letras, números, espacios y . ' - (el mismo NOMBRE_RX del puente, main.py). */
var CASA_NOMBRE_RX_ = /^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ .'\-]{2,40}$/;
/* Las únicas frases que salen de un dispositivo ({n} = su nombre, {v} = el número ya acotado).
   Decisión 003 (docs/decisiones/003-casa-plantillas-fijas.md). */
var CASA_PLANTILLAS_ = {
  encender: 'enciende {n}', apagar: 'apaga {n}', brillo: 'pon {n} al {v} %', temperatura: 'pon {n} a {v} grados',
  volumen: 'pon el volumen de {n} al {v} %', reanudar: 'reanuda la música en {n}', pausa: 'pausa la música en {n}', parar: 'para la música en {n}',
  color: 'pon {n} en {c}'
};
/* La paleta fija de los colores de la luz ({c} de la plantilla «color»): frase (lo que oye el Asistente), etiqueta (lo
   que se ve en el Kindle) y gris (el tono de su muestra en la pantalla de tinta, de 0 negro a 255 blanco: más claro =
   más luz, de 34 en 34 para que se distingan en los 16 grises del Kindle). El Kindle solo manda el número (0 a 7); el Worker y kindleacciones.js aceptan solo c0…c7. */
var CASA_COLORES_ = [
  { frase: 'blanco cálido', etiqueta: 'Blanco cálido', gris: 221 }, { frase: 'blanco frío', etiqueta: 'Blanco frío', gris: 255 },
  { frase: 'amarillo', etiqueta: 'Amarillo', gris: 187 }, { frase: 'naranja', etiqueta: 'Naranja', gris: 119 },
  { frase: 'rojo', etiqueta: 'Rojo', gris: 85 }, { frase: 'rosa', etiqueta: 'Rosa', gris: 153 },
  { frase: 'morado', etiqueta: 'Morado', gris: 51 }, { frase: 'azul', etiqueta: 'Azul', gris: 17 }
];
/* Las luces que cambian de color de fábrica (su nombre en Google Home, sin tildes ni mayúsculas). */
var CASA_COLOR_DE_FABRICA_ = ['playroom lights'];
/* La letra de control que manda el Kindle (zona «d<número><letra>») → qué hace. */
var CASA_CONTROLES_ = { e: 'encender', a: 'apagar', m: 'menos', s: 'mas', r: 'reanudar', z: 'pausa', x: 'parar', c: 'color' };
/* − y +: qué campo, de cuánto en cuánto, entre qué números y el de partida si no se sabe. */
var CASA_PASOS_ = {
  luz: { campo: 'brillo', plantilla: 'brillo', paso: 10, min: 10, max: 100, def: 50 },
  aire: { campo: 'temp', plantilla: 'temperatura', paso: 1, min: 16, max: 30, def: 22 },
  musica: { campo: 'vol', plantilla: 'volumen', paso: 10, min: 0, max: 100, def: 30 }
};
/* Qué se le pregunta a Google por cada tipo (PREGUNTAS de trabajos/puente-casa/main.py). La música no se pregunta. */
var CASA_PREGUNTAS_ = { luz: 'encendida', enchufe: 'encendida', aire: 'temperatura' };
var CASA_ESTADO_K_ = 'CASA_ESTADO', CASA_PEND_MS_ = 90000, CASA_ERR_MS_ = 600000, CASA_REVISAR_MIN_ = 5, CASA_DEJAR_MS_ = 30000, CASA_SIN_ESTADO_S_ = 21600;

/* ── El modelo ── */
function casaDispHoja_() { return hojaCrear_(CASA_DISP_TAB_, CASA_DISP_CAB_); }
/* Qué controles tiene un dispositivo (letras de CASA_CONTROLES_). */
function casaDispControles_(x) {
  if (!x) return [];
  if (x.tipo === 'musica') return x.toda ? ['x'] : ['r', 'z', 'm', 's'];
  if (x.tipo === 'aire') return ['e', 'a', 'm', 's'];
  if (x.tipo === 'luz') return ['e', 'a'].concat(x.regulable ? ['m', 's'] : [], x.color ? ['c'] : []);
  return ['e', 'a'];
}
/* La frase de una plantilla para ese dispositivo, o '' si no pasa las reglas de Casa. En «color», valor es el número
   del color en CASA_COLORES_ (otro número no arma frase). */
function casaDispFrase_(x, plantilla, valor) {
  var t = CASA_PLANTILLAS_[plantilla]; if (!t || !x) return '';
  var col = plantilla === 'color' ? casaDispColor_(valor) : null;
  if (plantilla === 'color' && !col) return '';
  var f = t.replace('{n}', String(x.nombre || '')).replace('{v}', String(valor == null ? '' : Math.round(Number(valor)))).replace('{c}', col ? col.frase : '');
  return casaFraseMotivo_(f) ? '' : f;
}
/* El color número k de la paleta, o null. */
function casaDispColor_(k) { return /^[0-9]$/.test(String(k)) && CASA_COLORES_[Number(k)] ? CASA_COLORES_[Number(k)] : null; }
/* ¿Sí? (true, «si», «sí», 1, «true»). */
function casaDispSi_(v) { var t = String(v == null ? '' : v).trim().toLowerCase(); return v === true || t === 'si' || t === 'sí' || t === '1' || t === 'true'; }
/* Las plantillas que usa ese dispositivo (para revisar su nombre al guardarlo). */
function casaDispPlantillas_(x) {
  var p = CASA_PASOS_[x.tipo];
  return casaDispControles_(x).map(function (l) { var c = CASA_CONTROLES_[l]; return c === 'menos' || c === 'mas' ? p.plantilla : c; });
}
/* ¿Esa plantilla arma frase con ese dispositivo? (con el número de partida; en «color», con los 8 de la paleta). */
function casaDispPlantillaVale_(d, pl) {
  if (pl === 'color') return CASA_COLORES_.every(function (c, k) { return !!casaDispFrase_(d, 'color', k); });
  return !!casaDispFrase_(d, pl, (CASA_PASOS_[d.tipo] || {}).def);
}
/* Un dispositivo limpio y revisado → { ok, d } o { ok: false, error } (cual: «Fila 3: »). */
function casaDispValidar_(x, cual) {
  x = x || {}; cual = cual || '';
  var nombre = String(x.nombre == null ? '' : x.nombre).trim().replace(/\s+/g, ' '), et = casaTexto_(x.etiqueta || nombre, 30), sala = casaSala_(x.sala) || 'Casa';
  var tipo = String(x.tipo || '').toLowerCase();
  if (!CASA_NOMBRE_RX_.test(nombre)) return { ok: false, error: cual + 'el nombre en Google Home lleva de 2 a 40 letras, números o espacios.' };
  if (CASA_DISP_TIPOS_.indexOf(tipo) < 0) return { ok: false, error: cual + 'el tipo es luz, aire, musica o enchufe.' };
  var d = { id: CASA_DISP_ID_RX_.test(String(x.id || '')) ? String(x.id) : casaId_('', et).slice(0, 24), nombre: nombre, etiqueta: et || nombre, sala: sala, tipo: tipo,
    regulable: tipo === 'luz' && casaDispSi_(x.regulable), toda: tipo === 'musica' && casaDispSi_(x.toda), color: tipo === 'luz' && casaDispSi_(x.color) };
  var mala = casaDispPlantillas_(d).filter(function (pl) { return !casaDispPlantillaVale_(d, pl); })[0];
  if (mala) return { ok: false, error: cual + 'con el nombre «' + nombre + '» la frase de ' + mala + ' no pasa las reglas de Casa (nada de puertas, cerraduras, alarmas, cámaras, llamadas ni mensajes).' };
  return { ok: true, d: d };
}
/* La lista (10 min en la caché; fresco = desde la hoja). Vacía la primera vez: se arma con los comandos de la hoja CASA. */
function casaDispLeer_(fresco) {
  var c = CacheService.getScriptCache();
  if (!fresco) { try { var g = JSON.parse(c.get(CASA_DISP_CACHE_K_) || 'null'); if (Array.isArray(g)) return g; } catch (e) {} }
  var sh = casaDispHoja_(), n = sh.getLastRow(), out = [], vistos = {}, todo = n >= 2 ? sh.getRange(1, 1, n, CASA_DISP_CAB_.length).getValues() : [];
  /* Una hoja de antes, sin la columna «color»: las luces de color de fábrica (CASA_COLOR_DE_FABRICA_) la traen en sí. */
  var sinColor = n >= 2 && String(todo[0][9] || '').trim().toLowerCase() !== 'color';
  todo.slice(1).forEach(function (v) {
    var nombre = String(v[1] || '').replace(/^'/, '');
    var r = casaDispValidar_({ id: String(v[0] || '').trim(), nombre: nombre, etiqueta: String(v[2] || '').replace(/^'/, ''), sala: String(v[3] || '').replace(/^'/, ''),
      tipo: String(v[4] || '').trim(), regulable: v[5], toda: v[6], color: sinColor ? casaDispColorDeFabrica_(nombre) : v[9] });
    if (!r.ok || vistos[r.d.id] || out.length >= CASA_DISP_MAX_) return;
    vistos[r.d.id] = 1; out.push(r.d);
  });
  if (!out.length && n < 2) {
    var semilla = []; try { semilla = casaDispSemilla_(casaLeer_(true)); } catch (e) { console.error('casaDispSemilla_: ' + e); }
    if (semilla.length) { casaDispEscribir_(semilla, 'la lista de comandos de Casa'); out = semilla; }
  }
  try { c.put(CASA_DISP_CACHE_K_, JSON.stringify(out), CASA_CACHE_S_); } catch (e) {}
  return out;
}
function casaDispEscribir_(l, quien) {
  var sh = casaDispHoja_(), n = sh.getLastRow(), ahora = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HH:mm');
  sh.getRange(1, 1, 1, CASA_DISP_CAB_.length).setValues([CASA_DISP_CAB_]);   // una hoja de antes recibe la columna «color»
  if (n >= 2) sh.getRange(2, 1, n - 1, CASA_DISP_CAB_.length).clearContent();
  if (l.length) sh.getRange(2, 1, l.length, CASA_DISP_CAB_.length).setValues(celdaSegura_(l.map(function (x) {
    return [x.id, celdaTexto_(x.nombre), celdaTexto_(x.etiqueta), celdaTexto_(x.sala), x.tipo, x.regulable ? 'si' : '', x.toda ? 'si' : '', ahora, celdaTexto_(quien || ''), x.color ? 'si' : ''];
  }), true));
  try { CacheService.getScriptCache().remove(CASA_DISP_CACHE_K_); } catch (e) {}
}
/* La migración: los comandos sueltos (comando_id, etiqueta, frase, sala) → los dispositivos que nombran sus frases.
   «enciende/apaga X» = se prende y apaga; «pon X a N grados» = aire; «pon X al N %» = luz con brillo; «… la música en X»,
   «… el volumen de X» = música; un grupo que solo aparece en «para la música en X» = toda la casa; «pon X en rojo» (un
   color de la paleta) o una luz de CASA_COLOR_DE_FABRICA_ = luz que cambia de color. */
function casaDispColorDeFabrica_(nombre) { return CASA_COLOR_DE_FABRICA_.indexOf(casaNormal_(String(nombre || '').trim().replace(/\s+/g, ' '))) >= 0; }
function casaDispSemilla_(comandos) {
  var por = {}, orden = [];
  var de = function (nombre, cmd) {
    nombre = String(nombre || '').trim(); var k = casaNormal_(nombre);
    if (!por[k]) { por[k] = { nombre: nombre, salas: [], etiquetas: [], onoff: 0, grados: 0, brillo: 0, musica: 0, parar: 0, color: 0 }; orden.push(k); }
    if (cmd.sala) por[k].salas.push(cmd.sala);
    por[k].etiquetas.push(String(cmd.etiqueta || ''));
    return por[k];
  };
  var colores = CASA_COLORES_.map(function (c) { return casaNormal_(c.frase); });
  (comandos || []).forEach(function (cmd) {
    var f = String(cmd.frase || '').trim(), m;
    if ((m = /^(?:para|det[eé]n) la m[uú]sica en (.+)$/i.exec(f))) de(m[1], cmd).parar++;
    else if ((m = /^(?:sube|baja|pon) el volumen de (.+?)(?: al \d+ ?%)?$/i.exec(f))) de(m[1], cmd).musica++;
    else if (/^(?:pon|pausa|reanuda)\b/i.test(f) && /m[uú]sica|\bjazz\b|\bplaylist\b|\bradio\b/i.test(f) && (m = / en (.+)$/i.exec(f))) de(m[1], cmd).musica++;
    else if ((m = /^(?:pon|cambia) (.+?) (?:en|a) (?:color )?([a-záéíóú ]+)$/i.exec(f)) && colores.indexOf(casaNormal_(m[2].trim())) >= 0) de(m[1], cmd).color++;
    else if ((m = /^pon (.+) a \d{2} grados$/i.exec(f))) de(m[1], cmd).grados++;
    else if ((m = /^pon (.+) al \d{1,3} ?%$/i.exec(f))) de(m[1], cmd).brillo++;
    else if ((m = /^(?:enciende|prende|apaga) (.+)$/i.exec(f))) de(m[1], cmd).onoff++;
  });
  var limpia = function (e) { return String(e || '').replace(/\s*[:·-]\s*(encender|apagar|prender|prendido|apagado)\s*$/i, '').replace(/\s+(a|al)\s+\d+\s*(°|%|grados).*$/i, '')
    .replace(/\s+(en|a)\s+(color\s+)?(blanco c[aá]lido|blanco fr[ií]o|amarillo|naranja|rojo|rosa|morado|azul)\s*$/i, '').trim(); };
  var out = [], ids = {};
  orden.forEach(function (k) {
    var x = por[k], color = x.color > 0 || casaDispColorDeFabrica_(x.nombre);
    var tipo = x.grados ? 'aire' : x.musica ? 'musica' : x.parar ? 'musica' : x.brillo || color ? 'luz' : /luz|luces|l[aá]mpara|foco|light|lamp/i.test(x.nombre + ' ' + x.etiquetas.join(' ')) ? 'luz' : 'enchufe';
    var toda = tipo === 'musica' && !x.musica && x.parar > 0;
    var et = tipo === 'musica' ? (toda ? 'Toda la casa' : x.nombre) : x.etiquetas.map(limpia).filter(function (e) { return e && !/^(subir|bajar|poner|pausar|seguir)/i.test(e); }).sort(function (a, b) { return a.length - b.length; })[0] || x.nombre;
    var r = casaDispValidar_({ nombre: x.nombre, etiqueta: et, sala: tipo === 'musica' ? 'Música' : (x.salas[0] || 'Casa'), tipo: tipo, regulable: !!x.brillo, toda: toda, color: color });
    if (!r.ok || out.length >= CASA_DISP_MAX_) return;
    var id = r.d.id, base = id; for (var n = 2; ids[id]; n++) id = base.slice(0, 21) + '_' + n;
    ids[id] = 1; r.d.id = id; out.push(r.d);
  });
  return out;
}

/* ── El estado ── */
function casaDispEstados_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(CASA_ESTADO_K_) || '{}') || {}; } catch (e) { return {}; } }
/* Cambia el estado de uno o más dispositivos ({ id: cambios }) de una vez, con el candado único (candado.js) si se puede:
   si está ocupado más de 4 s, se escribe igual (un estado recordado de más no manda nada a la casa). */
function casaDispEstadoPoner_(cambios) {
  var soltar = null; try { soltar = typeof candadoTomar_ === 'function' ? candadoTomar_(4000) : null; } catch (e) { soltar = null; }
  try {
    var m = casaDispEstados_(), validos = {}; (casaDispLeer_() || []).forEach(function (x) { validos[x.id] = 1; });
    Object.keys(cambios || {}).forEach(function (id) { m[id] = Object.assign(m[id] || {}, cambios[id]); });
    Object.keys(m).forEach(function (id) { if (!validos[id]) delete m[id]; });
    PropertiesService.getScriptProperties().setProperty(CASA_ESTADO_K_, JSON.stringify(m));
    return m;
  } finally { if (soltar) soltar(); }
}

/* ── Mandar: un dispositivo y una letra de control → su frase de plantilla → el puente ──
   letra: e a m s r z x, o «c<k>» (el color k de CASA_COLORES_: «c4» = rojo). */
function casaDispEjecutar_(quien, canal, id, letra) {
  var l = casaDispLeer_(), dv = l.filter(function (x) { return x.id === id; })[0];
  if (!dv) return { ok: false, error: 'Ese dispositivo no está en la lista de Casa.' };
  letra = String(letra || '');
  var mc = /^c([0-9])$/.exec(letra), color = mc ? casaDispColor_(mc[1]) : null;
  if (casaDispControles_(dv).indexOf(letra.charAt(0)) < 0 || letra.length !== (mc ? 2 : 1) || (letra.charAt(0) === 'c' && !color)) return { ok: false, etiqueta: dv.etiqueta, error: 'Ese botón no es de ' + dv.etiqueta + '.' };
  var est = casaDispEstados_()[dv.id] || {}, ctl = CASA_CONTROLES_[letra.charAt(0)], plantilla = ctl, valor = mc ? Number(mc[1]) : null, p = CASA_PASOS_[dv.tipo];
  if (ctl === 'menos' || ctl === 'mas') {
    var cur = isFinite(est[p.campo]) && est[p.campo] !== null ? Number(est[p.campo]) : p.def;
    valor = Math.min(p.max, Math.max(p.min, Math.round(cur / p.paso) * p.paso + (ctl === 'mas' ? p.paso : -p.paso)));
    plantilla = p.plantilla;
  }
  var frase = casaDispFrase_(dv, plantilla, valor);
  if (!frase) return { ok: false, etiqueta: dv.etiqueta, error: 'Esa frase no pasa las reglas de Casa.' };
  var ahora = Date.now(), cm = {}; cm[dv.id] = { pend: letra.charAt(0), pt: ahora }; casaDispEstadoPoner_(cm);
  var r = casaMandar_(quien, canal, { comando_id: ('dv_' + dv.id + '_' + plantilla).slice(0, 40), etiqueta: dv.etiqueta, sala: dv.sala, frase: frase });
  var cambio = { pend: '', pt: 0 }, todos = {};
  if (r.ok && r.resultado !== 'no_cumplido') {
    if (ctl === 'encender' || ctl === 'reanudar') cambio.on = true;
    if (ctl === 'apagar' || ctl === 'pausa') cambio.on = false;
    if (ctl === 'color') cambio.color = valor;
    else if (valor !== null) cambio[p.campo] = valor;
    if (valor !== null && dv.tipo === 'luz') cambio.on = true;
    Object.assign(cambio, { conf: false, t: ahora, err: '', et: 0 });
    if (ctl === 'parar') l.forEach(function (x) { if (x.tipo === 'musica') todos[x.id] = { on: false, conf: false, t: ahora }; });
  } else if (r.ok || r.comando_id) Object.assign(cambio, { err: r.ok ? 'no pudo' : 'no respondió', et: ahora });
  todos[dv.id] = Object.assign(todos[dv.id] || {}, cambio);
  casaDispEstadoPoner_(todos);
  return Object.assign({}, r, { dispositivo: dv.id, etiqueta: dv.etiqueta, sala: dv.sala, tipo: dv.tipo, control: ctl, valor: valor }, color ? { color: color.etiqueta } : {});
}

/* ── Corregir el estado preguntándole a Google (POST /estado del puente) ── */
/* ¿Hace falta preguntar por estos dispositivos? (el puente listo y con /estado, y alguno sin confirmar hace un rato; a uno
   que acaba de recibir una orden se le deja medio minuto, así Google ya tiene el estado nuevo). */
function casaDispRevisarToca_(ids) {
  try {
    if (!casaConfig_().listo) return false;
    var cache = CacheService.getScriptCache(); if (cache.get('casa_sin_estado') || cache.get('casa_rev')) return false;
    var est = casaDispEstados_(), ahora = Date.now();
    return casaDispLeer_().some(function (x) {
      var s = est[x.id] || {};
      return (ids || []).indexOf(x.id) >= 0 && CASA_PREGUNTAS_[x.tipo] && !(s.pend && ahora - (s.pt || 0) < CASA_PEND_MS_)
        && !(s.t && ahora - s.t < CASA_DEJAR_MS_) && (!s.ct || ahora - s.ct > CASA_REVISAR_MIN_ * 60000);
    });
  } catch (e) { return false; }
}
/* ids: los dispositivos que se ven (los de la pestaña elegida). forzar: «Actualizar» (salta la espera de 2 min).
   → { ok, cambio (algo cambió: vale la pena volver a dibujar), sabidos, sin_estado (el puente todavía no tiene /estado) }. */
function casaDispRevisar_(ids, forzar) {
  var cfg = casaConfig_(); if (!cfg.listo) return { ok: false, error: cfg.falta };
  var cache = CacheService.getScriptCache(), SIN = { ok: true, cambio: false, sin_estado: true, texto: 'Google Home todavía no dice el estado: se ve el último conocido.' };
  if (cache.get('casa_sin_estado') && !forzar) return SIN;
  if (cache.get(forzar ? 'casa_rev_f' : 'casa_rev')) return { ok: true, cambio: false, espera: true, texto: 'Estado de hace un momento.' };
  cache.put('casa_rev', '1', 120); cache.put('casa_rev_f', '1', 15);
  var l = casaDispLeer_().filter(function (x) { return (ids || []).indexOf(x.id) >= 0 && CASA_PREGUNTAS_[x.tipo]; }).slice(0, 4);
  if (!l.length) return { ok: true, cambio: false, sabidos: 0, texto: 'Aquí no hay nada que preguntarle a Google.' };
  var preguntas = l.map(function (x) { return { id: x.id, nombre: x.nombre, pregunta: CASA_PREGUNTAS_[x.tipo] }; });
  var partes = []; preguntas.forEach(function (q) { partes.push(q.id, q.nombre, q.pregunta); });
  var ts = Math.floor(Date.now() / 1000), n = casaNonce_(), r;
  try { r = casaPedir_(cfg, '/estado', { v: 1, ts: ts, nonce: n, preguntas: preguntas, firma: casaFirma_(cfg.token, ['consulta', ts, n].concat(partes)) }); }
  catch (e) { r = { code: 0, json: { error: 'red' } }; }
  var j = r.json || {};
  if (r.code === 404) { cache.put('casa_sin_estado', '1', CASA_SIN_ESTADO_S_); return SIN; }
  if (!(r.code === 200 && j.ok && Array.isArray(j.respuestas))) return { ok: false, error: CASA_ERRORES_[j.error] || (r.code ? 'El puente respondió ' + r.code + '.' : 'No pude hablar con el puente de la casa.') };
  cache.remove('casa_sin_estado');
  var est = casaDispEstados_(), ahora = Date.now(), cambios = {}, cambio = false, sabidos = 0;
  l.forEach(function (x) {
    var a = j.respuestas.filter(function (q) { return q && q.id === x.id; })[0], s = est[x.id] || {}, c = {};
    if (!a) return;
    if (a.encendido === true || a.encendido === false) c.on = a.encendido;
    if (x.tipo === 'aire' && isFinite(a.temperatura) && a.temperatura !== null && a.temperatura >= 10 && a.temperatura <= 35) c.temp = Math.round(a.temperatura);
    if (x.tipo === 'luz' && isFinite(a.brillo) && a.brillo !== null && a.brillo >= 0 && a.brillo <= 100) c.brillo = Math.round(a.brillo);
    if (!Object.keys(c).length) return;
    sabidos++;
    if (Object.keys(c).some(function (k) { return s[k] !== c[k]; }) || !s.conf) cambio = true;
    cambios[x.id] = Object.assign(c, { conf: true, ct: ahora, err: '' });
  });
  if (sabidos) casaDispEstadoPoner_(cambios);
  return { ok: true, cambio: cambio, sabidos: sabidos, texto: sabidos ? 'Listo: estado al día.' : 'Google Home no dijo el estado: se ve el último conocido.' };
}

/* ── Robot: casa_dispositivos (leer) y casa_dispositivos_guardar (la lista entera, con las mismas reglas) ── */
function casaDispRobot_() {
  var l = casaDispLeer_(true), est = casaDispEstados_();
  return { ok: true, max: CASA_DISP_MAX_, tipos: CASA_DISP_TIPOS_, colores: CASA_COLORES_.map(function (c) { return c.etiqueta; }),
    dispositivos: l.map(function (x) { return Object.assign({}, x, { estado: est[x.id] || null }); }) };
}
function casaDispGuardarRobot_(b) {
  var adm = casaPrincipal_(); if (!adm) return { ok: false, error: 'sin principal' };
  var l = b && Array.isArray(b.dispositivos) ? b.dispositivos : null;
  if (!l) return { ok: false, error: 'Falta la lista (dispositivos).' };
  if (l.length > CASA_DISP_MAX_) return { ok: false, error: 'Caben ' + CASA_DISP_MAX_ + ' dispositivos como mucho.' };
  var out = [], ids = {};
  for (var i = 0; i < l.length; i++) {
    var r = casaDispValidar_(l[i], 'Fila ' + (i + 1) + ': '); if (!r.ok) return r;
    var id = r.d.id, base = id; for (var k = 2; ids[id]; k++) id = base.slice(0, 21) + '_' + k;
    ids[id] = 1; r.d.id = id; out.push(r.d);
  }
  casaDispEscribir_(out, adm.nombre || adm.email);
  return casaDispRobot_();
}

/* ═══ UNIDAD: de «edificio + unidad», el nombre de la propiedad o la unidad sola a UNA propiedad ═══════════════════
   Juan, 4-dic-2026: «yo le digo, Alma, mándame un mensaje para el huésped de <edificio> <unidad>, dile esto. Y lo que
   no puedo creer es que no lo identifique». Las propiedades se llaman «Z10 - Edificio - 1808» (zona · edificio ·
   unidad); Juan las dice como «Edificio 1808», «el 1808», «edificio A cuatro 304» o «la de <edificio>», y el dictado las
   cambia («EU» por «EON», «V» por «B»). La búsqueda por parecido (bqBuscar_) pedía que TODAS las palabras coincidieran:
   «huésped», una letra dicha («a cuatro») o un edificio mal oído la dejaban sin resultado o «aproximada».
   unidadResolver_(texto, nombres) es el ÚNICO lugar que convierte lo que dice Juan en una propiedad:
   · La unidad manda: si el número (o «B7», «8F») es de una sola propiedad, es esa, aunque el edificio se oyera mal.
     Si se dijo otro edificio que SÍ existe (y no tiene esa unidad), no adivina: da opciones.
   · Si la unidad está en varios edificios, el edificio (por sonido, bqPalabraSim_) o la zona desempatan; si no, opciones.
   · Sin unidad: el edificio; si tiene una sola unidad, es esa; si tiene varias, opciones (las unidades de ese edificio).
   · Letra + número dicho («a cuatro» → a4, «be siete» → b7, «pe catorce» → p14) y palabras de relleno («huésped»,
     «apartamento», «edificio», «del»…) no estorban.
   · resto: las palabras que no fueron ni unidad, ni edificio, ni relleno (el nombre del huésped, si lo dijo).
   Devuelve { propiedad, por, resto } (por: 'unidad' | 'edificio' | 'edificio y unidad'), { opciones: [...], resto } o null.
   Dos nombres con el mismo edificio y unidad («Z4 - Rue - 301» en Hospitable, «Rue 301» en Epi) son la misma unidad
   (unidadClave_). Lo usan agBuscarReservasEn_ (buscar_reservas y enviar_a_huesped) y formularioLimpieza_ (ruta_del_dia
   con propiedad). Prueba: .github/unidad-huesped.js. */

var UN_RELLENO_ = ['huesped', 'huespedes', 'huespeda', 'del', 'de', 'la', 'el', 'los', 'las', 'en', 'al', 'a', 'y', 'o', 'que', 'esta', 'estan',
  'hospedado', 'hospedada', 'apartamento', 'apto', 'apt', 'depto', 'departamento', 'unidad', 'edificio', 'propiedad', 'numero', 'num', 'nro',
  'no', 'para', 'con', 'alma', 'mensaje', 'reserva', 'actual', 'ahora', 'hoy', 'por', 'favor', 'un', 'una', 'le', 'lo', 'su', 'sus'];
var UN_DIGITOS_ = { cero: '0', uno: '1', una: '1', dos: '2', tres: '3', cuatro: '4', cinco: '5', seis: '6', siete: '7', ocho: '8', nueve: '9',
  diez: '10', once: '11', doce: '12', trece: '13', catorce: '14', quince: '15', dieciseis: '16', diecisiete: '17', dieciocho: '18', diecinueve: '19', veinte: '20' };
/* Cómo se dice cada letra en español (solo cuenta si con el número forma una unidad o un edificio que existe). */
var UN_LETRAS_ = { a: 'a', be: 'b', b: 'b', ce: 'c', c: 'c', de: 'd', d: 'd', e: 'e', efe: 'f', f: 'f', ge: 'g', g: 'g', hache: 'h', h: 'h', i: 'i',
  jota: 'j', ka: 'k', ele: 'l', eme: 'm', ene: 'n', o: 'o', pe: 'p', p: 'p', cu: 'q', erre: 'r', ese: 's', te: 't', u: 'u', ve: 'v', uve: 'v', v: 'v' };
var UN_PREFIJOS_ = /^(edificio|edif|torre|residencial|condominio|casa)(?=[a-z0-9])/;

function unNorm_(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ''); }

/* «Z10 - Edificio - 1808» → { nombre, zona: 'z10', edificio: 'Edificio', claves: ['edificio'], unidad: '1808' }.
   Sin unidad («Casa del lago», «Lago»): el nombre entero es el edificio. */
function unidadPartes_(nombre) {
  var n = String(nombre || '').trim(), p = n.split(/\s+[-–]\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
  var zona = '', edif = '', unidad = '';
  if (p.length >= 3) { zona = p[0]; edif = p.slice(1, -1).join(' '); unidad = p[p.length - 1]; }
  else if (p.length === 2) { if (/\d/.test(p[1]) && unNorm_(p[1]).length <= 6) { edif = p[0]; unidad = p[1]; } else { zona = p[0]; edif = p[1]; } }
  else {
    /* «Rue 301» (como los nombra Epi): la última palabra con número es la unidad. */
    var m = n.match(/^(.*\S)\s+([A-Za-z]?\d+[A-Za-z]?)$/);
    if (m) { edif = m[1]; unidad = m[2]; } else edif = n;
  }
  var e = unNorm_(edif), claves = [e];
  var sin = e.replace(UN_PREFIJOS_, ''); if (sin && sin !== e) claves.push(sin);
  var zn = unNorm_(zona).replace(/^zona/, 'z');
  return { nombre: n, zona: zn, edificio: edif, claves: claves.filter(Boolean), unidad: unNorm_(unidad) };
}
function unidadClave_(nombre) { var p = unidadPartes_(nombre); return (p.claves[p.claves.length - 1] || '') + '|' + p.unidad; }

/* Lo que dijo Juan → palabras normalizadas, con los números dichos en dígitos y «zona 10» → «z10». */
function unidadPalabras_(texto) {
  var t = String(texto == null ? '' : texto).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\bzona\s*(\d+)/g, 'z$1');
  return t.split(/[^a-z0-9]+/).filter(Boolean).map(function (w) { return UN_DIGITOS_[w] || w; });
}

function unidadResolver_(texto, nombres) {
  var ws = unidadPalabras_(texto); if (!ws.length) return null;
  /* Una propiedad por edificio y unidad (dos anuncios con el mismo nombre, o el mismo apartamento en dos sistemas). */
  var props = [], vistas = {};
  (nombres || []).forEach(function (n) { var p = unidadPartes_(n); if (!p.nombre) return; var k = unidadClave_(n); if (vistas[k]) return; vistas[k] = 1; props.push(p); });
  if (!props.length) return null;
  var unidades = {}, edificios = {};
  props.forEach(function (p) { if (p.unidad) unidades[p.unidad] = 1; p.claves.forEach(function (c) { edificios[c] = 1; }); });
  /* Fichas: cada palabra sola y cada par pegado («a 4» → a4, «64 b» → 64b, «be 7» → b7, «p 14» → p14). */
  var fichas = [];
  ws.forEach(function (w, i) {
    fichas.push({ txt: w, idx: [i] });
    var sig = ws[i + 1]; if (sig === undefined) return;
    var l1 = UN_LETRAS_[w], l2 = UN_LETRAS_[sig];
    var pares = [w + sig];
    if (l1 && /^\d+$/.test(sig)) pares.push(l1 + sig);
    if (l2 && /^\d+$/.test(w)) pares.push(w + l2);
    pares.forEach(function (x) { if (unidades[x] || edificios[x]) fichas.push({ txt: x, idx: [i, i + 1] }); });
    var ter = ws[i + 2]; if (ter !== undefined && edificios[w + sig + ter]) fichas.push({ txt: w + sig + ter, idx: [i, i + 1, i + 2] });
  });
  var relleno = function (i) { return UN_RELLENO_.indexOf(ws[i]) >= 0; };
  var simEdif = function (f, p) {
    var mejor = 0;
    p.claves.forEach(function (c) {
      if (f.txt === c) { mejor = 1; return; }
      if (/^\d+$/.test(f.txt) || f.txt.length < 3 || c.length < 3 || f.idx.every(relleno)) return;
      var s = typeof bqPalabraSim_ === 'function' ? bqPalabraSim_(f.txt, c) : 0; if (s > mejor) mejor = s;
    });
    return mejor;
  };
  var info = props.map(function (p) {
    var u = p.unidad ? fichas.filter(function (f) { return f.txt === p.unidad; })[0] : null;
    var b = null, bs = 0;
    fichas.forEach(function (f) { if (u && f.idx.some(function (i) { return u.idx.indexOf(i) >= 0; })) return; var s = simEdif(f, p); if (s > bs) { bs = s; b = f; } });
    var z = p.zona ? fichas.filter(function (f) { return f.txt === p.zona; })[0] : null;
    return { p: p, u: u, b: bs >= 0.8 ? b : null, bs: bs, z: z };
  });
  var resto = function (x) {
    var usados = {}; [x.u, x.b, x.z].forEach(function (f) { if (f) f.idx.forEach(function (i) { usados[i] = 1; }); });
    return ws.filter(function (w, i) { return !usados[i] && !relleno(i); }).join(' ');
  };
  var restoComun = function (lista) {
    var usados = {}; lista.forEach(function (x) { [x.u, x.b, x.z].forEach(function (f) { if (f) f.idx.forEach(function (i) { usados[i] = 1; }); }); });
    return ws.filter(function (w, i) { return !usados[i] && !relleno(i); }).join(' ');
  };
  var conU = info.filter(function (x) { return x.u; });
  if (conU.length) {
    var conB = conU.filter(function (x) { return x.b; }), conZ = conU.filter(function (x) { return x.z; });
    var cand = conB.length ? conB : conZ.length ? conZ : conU;
    if (cand.length === 1) {
      var x = cand[0];
      /* Dijo un edificio que existe (fuerte) y no tiene esa unidad: no se adivina por la unidad sola. */
      if (!x.b) {
        var otro = info.filter(function (y) { return y !== x && y.bs >= 0.9 && y.b && !y.b.idx.some(function (i) { return x.u.idx.indexOf(i) >= 0; }); })[0];
        if (otro) return { opciones: [x.p.nombre].concat(info.filter(function (y) { return y.bs >= 0.9 && y.p.claves[0] === otro.p.claves[0]; }).map(function (y) { return y.p.nombre; })).slice(0, 6), resto: restoComun([x, otro]), conflicto: true };
      }
      return { propiedad: x.p.nombre, por: x.b ? 'edificio y unidad' : 'unidad', resto: resto(x) };
    }
    return { opciones: cand.map(function (y) { return y.p.nombre; }).slice(0, 6), resto: restoComun(cand) };
  }
  var conE = info.filter(function (x) { return x.b; });
  if (!conE.length) return null;
  var tope = Math.max.apply(null, conE.map(function (x) { return x.bs; }));
  var mejores = conE.filter(function (x) { return x.bs >= tope - 0.05; });
  if (mejores.length === 1) return { propiedad: mejores[0].p.nombre, por: 'edificio', resto: resto(mejores[0]) };
  return { opciones: mejores.map(function (y) { return y.p.nombre; }).slice(0, 8), resto: restoComun(mejores), edificio: mejores[0].p.edificio };
}

/* Los nombres de todas las propiedades (hoja Propiedades del Hub), una vez por ejecución. */
var UN_NOMBRES_ = null;
function unidadNombres_() {
  if (UN_NOMBRES_) return UN_NOMBRES_;
  var out = [];
  try { out = leerTabla_(CFG.TAB_PROPIEDADES).map(function (r) { return String(r.property_name || '').trim(); }).filter(Boolean); } catch (e) { console.error('unidadNombres_: ' + e); }
  return (UN_NOMBRES_ = out);
}

/* La última resolución de cada texto en esta ejecución (buscar_reservas la muestra en su respuesta). */
var UN_ULTIMA_ = {};
function unidadDe_(texto, nombres) {
  var t = String(texto || '').trim().toLowerCase(); if (!t) return null;
  var k = t + '|' + (nombres || []).length;
  if (Object.prototype.hasOwnProperty.call(UN_ULTIMA_, k)) return UN_ULTIMA_[k];
  var r = null; try { r = unidadResolver_(texto, nombres); } catch (e) { console.error('unidadResolver_: ' + e); }
  UN_ULTIMA_[t] = r;
  return (UN_ULTIMA_[k] = r);
}
/* Lo que entendió unidadDe_ de ese texto en esta ejecución (sin volver a resolver), o null. */
function unidadUltima_(texto) { var t = String(texto || '').trim().toLowerCase(); return t && UN_ULTIMA_[t] || null; }

/* ═══ MI COCINA · Herramientas, Diseñador de cocina y Nivel de cocina (Juan, 17-dic-2026; specs/2026-12-17-cocina-disenador) ═══
   «I want to have the tools… so the recipe recommendations take into consideration the tools that we have».
   · Herramientas (de cocina): lo que la persona tiene para cocinar, por persona, en COCINA_HERR:<correo> (JSON, hasta 3
     trozos como el Recetario). Cada una { id, nombre, tipo, permite, foto?, alta }. El nombre es el de la persona (con su
     marca si quiere: es su dato privado, nunca va al repo); el tipo es de CMI_TIPOS_. La foto, si la hay, va a una carpeta
     privada del Drive de Alma (CMI_CARPETA_) y aquí solo queda su id.
   · Diseñador de cocina: comida del día + antojo + herramientas + Nivel de cocina + los dos ganchos (nutrición de Body
     Skills e inventario de la cocina, vacíos hoy) → 3 o 4 opciones, siempre una marcada como la más sana. UNA llamada al
     modelo rápido (claude_, que pasa por la escalera y tacha secretos: secretos.js). Si el modelo falla o contesta raro,
     la página usa su recetario local (js/alma-cocina-mia.js) y lo dice.
   · Nivel de cocina: los puntos de los Logros de cocina (logros.js, Núcleo común) + recetas cocinadas + videos vistos.
   Decisión 086 (docs/decisiones/086-cocina-herramientas-y-disenador.md). Check: .github/cocina-mia.js.
   { action: 'cocina', que: 'herramientas' | 'guardar' | 'quitar' | 'reconocer' | 'disenar' | 'hecho' | 'video' }
   Robot (dsBot): cocina_herramientas_sembrar { herramientas, reemplazar? } y cocina_herramientas_ver, del administrador principal. */
var CMI_HERR_PROP_ = 'COCINA_HERR:', CMI_HECHO_PROP_ = 'COCINA_HECHO:', CMI_HERR_MAX_ = 60, CMI_TROZO_ = 8000, CMI_TROZOS_ = 3;
var CMI_CARPETA_ = 'Alma · Cocina · Herramientas', CMI_FOTO_MAX_ = 400000, CMI_MODELO_ = 'claude-haiku-5-5';
/* Los tipos de herramienta: nombre genérico (sin marcas), lo que suele permitir y si cocina (conservación no cocina). */
var CMI_TIPOS_ = {
  'microondas-huevo': { n: 'Cocedor de huevos', permite: 'huevos, tortillas y poché en el microondas' },
  'separador': { n: 'Separador de yemas', permite: 'separar claras y yemas' },
  'silicona': { n: 'Pieza de silicona', permite: 'cocinar o calentar en el microondas o el horno' },
  'sous-vide': { n: 'Sous vide', permite: 'cocción exacta al baño de agua' },
  'air-fryer': { n: 'Freidora de aire', permite: 'hornear, dorar y recalentar sin aceite' },
  'olla-presion': { n: 'Olla a presión multifunción', permite: 'presión, cocción lenta, arroz, avena, vapor y yogur' },
  'cafetera': { n: 'Cafetera espresso', permite: 'espresso y leche espumada' },
  'microondas': { n: 'Microondas', permite: 'calentar y cocinar rápido' },
  'induccion': { n: 'Placa de inducción', permite: 'sartén y ollas con control fino' },
  'gas': { n: 'Fuego de gas', permite: 'saltear a fuego alto, wok' },
  'horno': { n: 'Horno', permite: 'hornear, gratinar y asar' },
  'utensilios': { n: 'Utensilios', permite: 'batir, mezclar, voltear y servir' },
  'conservacion': { n: 'Conservación', permite: 'guardar frío; no cocina', noCocina: true },
  'otro': { n: 'Otra herramienta', permite: '' }
};
/* Las técnicas que dan logro la primera vez. */
var CMI_TECNICAS_ = { 'microondas': 'Huevo al microondas', 'poche': 'Huevo poché', 'punto-nieve': 'Punto de nieve', 'sous-vide': 'Sous vide',
  'presion': 'Cocina a presión', 'aire': 'Dorar con aire', 'espumar': 'Espumar leche', 'saltear': 'Saltear', 'hornear': 'Hornear' };
var CMI_NIVELES_ = [[0, 'Aprendiz'], [6, 'Ayudante'], [18, 'Cocinero de casa'], [40, 'Cocinero seguro'], [80, 'Chef de casa']];
var CMI_COMIDAS_ = { desayuno: 'Desayuno', snack_rapido: 'Snack rápido', almuerzo: 'Almuerzo', snack: 'Snack', cena: 'Cena' };

function cmiQuien_(ses) { return typeof rctQuien_ === 'function' ? rctQuien_(ses) : String((ses && ses.email) || '').trim().toLowerCase(); }
function cmiTxt_(t, n) { return String(t == null ? '' : t).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 80); }
function cmiTipo_(t) { t = String(t || '').trim().toLowerCase(); return CMI_TIPOS_[t] ? t : 'otro'; }

/* ── Guardar por persona: UNA lee y UNA guarda (JSON en trozos) ── */
function cmiLeer_(prop, email, def) {
  var p = PropertiesService.getScriptProperties(), txt = '';
  for (var i = 1; i <= CMI_TROZOS_; i++) { var v = p.getProperty(prop + email + (i > 1 ? '#' + i : '')); if (!v) break; txt += v; }
  try { var j = JSON.parse(txt || 'null'); return j == null ? def : j; } catch (e) { return def; }
}
function cmiGuardar_(prop, email, obj) {
  var p = PropertiesService.getScriptProperties(), txt = JSON.stringify(obj);
  if (txt.length > CMI_TROZO_ * CMI_TROZOS_) throw new Error('No cabe: quita algunas herramientas.');
  for (var i = 1; i <= CMI_TROZOS_; i++) {
    var k = prop + email + (i > 1 ? '#' + i : ''), parte = txt.slice((i - 1) * CMI_TROZO_, i * CMI_TROZO_);
    if (parte) p.setProperty(k, parte); else p.deleteProperty(k);
  }
}
function cmiHerr_(email) { var l = cmiLeer_(CMI_HERR_PROP_, email, []); return Array.isArray(l) ? l.filter(function (h) { return h && h.id; }) : []; }
function cmiHecho_(email) { var h = cmiLeer_(CMI_HECHO_PROP_, email, {}); h.recetas = h.recetas && typeof h.recetas === 'object' ? h.recetas : {}; h.videos = Number(h.videos) || 0; return h; }

/* ── La foto de una herramienta: privada, en el Drive de Alma ── */
function cmiCarpeta_(nombre) {   // sin nombre, la de las herramientas; las recetas propias (misrecetas.js) tienen la suya
  nombre = nombre || CMI_CARPETA_;
  var raiz = DriveApp.getRootFolder(), it = raiz.getFoldersByName(nombre);
  return it.hasNext() ? it.next() : raiz.createFolder(nombre);
}
/* foto: data:image/jpeg;base64,… (la página la achica antes). → id del archivo o ''. */
function cmiFotoGuardar_(foto, nombre, carpeta, tope) {
  var m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(foto || ''));
  if (!m || m[2].length > (tope || CMI_FOTO_MAX_)) return '';
  var blob = Utilities.newBlob(Utilities.base64Decode(m[2]), 'image/' + m[1], cmiTxt_(nombre, 40).replace(/[^\w\- ]/g, '') + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]));
  return cmiCarpeta_(carpeta).createFile(blob).getId();
}
function cmiFotoUrl_(id) {
  if (!id) return '';
  var c = null; try { c = CacheService.getScriptCache(); } catch (e) {}
  var k = 'cmi_f_' + id, v = c && c.get(k); if (v) return v;
  try {
    var b = DriveApp.getFileById(id).getBlob(), u = 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes());
    if (c && u.length < 95000) c.put(k, u, 21600);
    return u;
  } catch (e) { return ''; }
}
function cmiFotoBorrar_(id) { if (id) try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {} }

/* ── Nivel de cocina ── */
function cmiNivel_(email, hecho, logros) {
  hecho = hecho || cmiHecho_(email);
  var pts = (typeof logrosPuntos_ === 'function' ? logrosPuntos_(email, 'cocina', logros) : 0) + 2 * Object.keys(hecho.recetas).length + Math.floor(hecho.videos / 3);
  var n = 1; CMI_NIVELES_.forEach(function (x, i) { if (pts >= x[0]) n = i + 1; });
  var sig = CMI_NIVELES_[n] ? CMI_NIVELES_[n][0] : null;
  return { n: n, nombre: CMI_NIVELES_[n - 1][1], puntos: pts, desde: CMI_NIVELES_[n - 1][0], siguiente: sig, faltan: sig == null ? 0 : sig - pts };
}

/* ── Los dos ganchos del Diseñador: vacíos hoy, enchufables mañana ──
   GANCHO 1 · Nutrición (Body Skills): cuando Body Skills tenga recomendaciones de nutrición por persona, esta función las
   devuelve en texto corto (p. ej. «más proteína en el desayuno; poca azúcar»). Hoy: null (Body Skills no tiene nutrición). */
function cocinaGanchoNutricion_(email) { return null; }
/* GANCHO 2 · Inventario de la cocina (la lista del súper y lo que hay en casa, futuro): la lista de lo que hay. Hoy: null. */
function cocinaGanchoInventario_(email) { return null; }

/* ── Lo que la persona puede hacer (sin candado: lee) ── */
function cmiListar_(email) {
  return cmiHerr_(email).map(function (h) { return { id: h.id, nombre: h.nombre, tipo: h.tipo, permite: h.permite, foto: cmiFotoUrl_(h.foto), alta: h.alta }; });
}
function cmiTiposPublicos_() { var o = {}; Object.keys(CMI_TIPOS_).forEach(function (k) { o[k] = { n: CMI_TIPOS_[k].n, permite: CMI_TIPOS_[k].permite, noCocina: !!CMI_TIPOS_[k].noCocina }; }); return o; }
/* Una herramienta limpia a partir de lo que mandó la página o el robot. */
function cmiHerrLimpia_(h, previa) {
  var tipo = cmiTipo_(h.tipo), nombre = cmiTxt_(h.nombre, 70) || CMI_TIPOS_[tipo].n;
  return { id: (previa && previa.id) || Utilities.getUuid().slice(0, 10), nombre: nombre, tipo: tipo,
    permite: cmiTxt_(h.permite, 160) || CMI_TIPOS_[tipo].permite, foto: (previa && previa.foto) || '', alta: (previa && previa.alta) || new Date().toISOString() };
}
/* Agrega o cambia (por id; el robot, por nombre). → { herramienta, nueva } */
function cmiPoner_(email, h, porNombre) {
  var l = cmiHerr_(email), i = -1, k = cmiTxt_(h.nombre, 70).toLowerCase();
  l.forEach(function (x, j) { if ((h.id && x.id === h.id) || (porNombre && k && String(x.nombre).toLowerCase() === k)) i = j; });
  if (i < 0 && l.length >= CMI_HERR_MAX_) throw new Error('Ya tienes ' + CMI_HERR_MAX_ + ' herramientas: quita una para agregar otra.');
  var nueva = cmiHerrLimpia_(h, i >= 0 ? l[i] : null);
  if (h.foto && /^data:image\//.test(String(h.foto))) { var fid = cmiFotoGuardar_(h.foto, nueva.nombre); if (fid) { if (nueva.foto) cmiFotoBorrar_(nueva.foto); nueva.foto = fid; } }
  if (i >= 0) l[i] = nueva; else l.push(nueva);
  cmiGuardar_(CMI_HERR_PROP_, email, l);
  return { herramienta: nueva, nueva: i < 0 };
}

/* ── Reconocer una herramienta por su foto: el modelo propone nombre, tipo y qué permite; la persona confirma ── */
var CMI_RECONOCER_SYS_ = 'Miras la foto de un aparato o utensilio de cocina y dices qué es. Responde SOLO JSON: ' +
  '{"nombre":"nombre corto en español, con la marca y el modelo si se leen en la foto; si no se leen, solo qué es","tipo":"uno de: ' +
  Object.keys(CMI_TIPOS_).join(', ') + '","permite":"qué deja cocinar, en una frase corta","seguro":true}. ' +
  'Si no es algo de cocina o no se distingue, "tipo":"otro" y "seguro":false. Nunca inventes un modelo que no se lea.';
function cmiModelo_() { try { var p = String(PropertiesService.getScriptProperties().getProperty('COCINA_MODELO') || '').trim(); if (p) return p; } catch (e) {} return CMI_MODELO_; }
function cmiJson_(r) { var m = String(r || '').match(/\{[\s\S]*\}/); if (!m) return null; try { return JSON.parse(m[0]); } catch (e) { return null; } }
function cmiReconocer_(foto) {
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(String(foto || '')) || String(foto).length > CMI_FOTO_MAX_ * 1.4) return { ok: false, error: 'Esa foto no la puedo leer. Prueba con otra.' };
  var j = cmiJson_(claude_(cmiModelo_(), 300, CMI_RECONOCER_SYS_, '¿Qué herramienta de cocina es?', null, [foto], 1));
  if (!j) return { ok: false, error: 'No la reconocí. Escribe su nombre y elige el tipo.' };
  var tipo = cmiTipo_(j.tipo);
  return { ok: true, propuesta: { nombre: cmiTxt_(j.nombre, 70) || CMI_TIPOS_[tipo].n, tipo: tipo, permite: cmiTxt_(j.permite, 160) || CMI_TIPOS_[tipo].permite, seguro: j.seguro !== false && tipo !== 'otro' } };
}

/* ── El Diseñador de cocina ── */
var CMI_DISENAR_SYS_ = 'Eres el Diseñador de cocina de Alma: propones platos caseros y sencillos, en español simple y cálido.\n' +
  'Responde SOLO JSON: {"opciones":[{"titulo":"","por_que":"una frase corta","minutos":10,"porciones":2,"dificultad":"fácil|media",' +
  '"herramientas":["tipo"],"salud":1,"mas_sana":false,"ingredientes":[{"n":"","c":""}],' +
  '"pasos":[{"t":"título de 2 a 4 palabras","d":"una o dos frases","herr":"tipo o vacío","pot":"800 W, 180 °C o vacío","tiempo":"40″, 5′ o vacío"}]}],"nota":""}\n' +
  'Reglas:\n' +
  '1. Entre 3 y 4 opciones, distintas entre sí. "salud" del 1 al 5. Exactamente UNA con "mas_sana": true, la más sana de verdad (más verdura y proteína, menos azúcar y fritura).\n' +
  '2. Usa SOLO las herramientas de la lista de la persona, por su tipo (y lo básico: cuchillo, tabla, tazones, platos). Si una opción necesita otra cosa, no la propongas. Sin lista, platos con lo más básico, y dilo en la nota.\n' +
  '3. Haz caso al antojo: lo que quiere, cómo lo quiere y lo que no quiere.\n' +
  '4. Si menciona una alergia o algo que no come, ninguna opción lo lleva y la nota lo recuerda en una frase.\n' +
  '5. Nivel de cocina 1 o 2: como mucho 6 pasos y técnicas simples. Nivel 4 o 5: puedes subir un poco.\n' +
  '6. Microondas a 800 W. Temperaturas en °C. Tiempos con ′ (minutos) y ″ (segundos).\n' +
  '7. Desayuno o snack: que les guste también a los niños; lo caliente lo maneja un adulto.\n' +
  '8. Nada de marcas comerciales.\n' +
  '9. Si el antojo no se entiende o no es de comida, propone igual 3 opciones sencillas para esa comida y en la nota pide una pista.';
function cmiCorto_(t) { return cmiTxt_(t, 24); }
function cmiOpcionesLimpias_(j, tiposOk) {
  var ops = (j && Array.isArray(j.opciones) ? j.opciones : []).slice(0, 4).map(function (o) {
    if (!o || typeof o !== 'object') return null;
    var pasos = (Array.isArray(o.pasos) ? o.pasos : []).slice(0, 10).map(function (p) {
      if (!p) return null;
      var herr = cmiTipo_(p.herr); if (!p.herr || herr === 'otro') herr = '';
      return { t: cmiTxt_(p.t, 40), d: cmiTxt_(p.d, 220), herr: herr, pot: cmiCorto_(p.pot), tiempo: cmiCorto_(p.tiempo) };
    }).filter(function (p) { return p && (p.t || p.d); });
    var ing = (Array.isArray(o.ingredientes) ? o.ingredientes : []).slice(0, 14).map(function (x) { return x && cmiTxt_(x.n, 40) ? { n: cmiTxt_(x.n, 40), c: cmiTxt_(x.c, 24) } : null; }).filter(Boolean);
    var herrs = (Array.isArray(o.herramientas) ? o.herramientas : []).map(cmiTipo_).filter(function (t, i, a) { return t !== 'otro' && a.indexOf(t) === i; });
    if (!cmiTxt_(o.titulo) || pasos.length < 2 || !ing.length) return null;
    return { titulo: cmiTxt_(o.titulo, 60), por_que: cmiTxt_(o.por_que, 140), minutos: Math.max(1, Math.min(600, Math.round(Number(o.minutos) || 15))),
      porciones: Math.max(1, Math.min(12, Math.round(Number(o.porciones) || 2))), dificultad: /media/.test(String(o.dificultad)) ? 'media' : 'fácil',
      herramientas: herrs, salud: Math.max(1, Math.min(5, Math.round(Number(o.salud) || 3))), mas_sana: o.mas_sana === true, ingredientes: ing, pasos: pasos,
      fuera: herrs.filter(function (t) { return t !== 'utensilios' && tiposOk.length && tiposOk.indexOf(t) < 0; }) };
  }).filter(Boolean);
  /* Nada que pida una herramienta que la persona no tiene (si tiene alguna). */
  if (tiposOk.length) ops = ops.filter(function (o) { return !o.fuera.length; });
  ops.forEach(function (o) { delete o.fuera; });
  if (ops.length < 3) return null;
  /* Exactamente una «más sana»: la que el modelo marcó si fue una sola; si no, la de más salud. */
  var marcadas = ops.filter(function (o) { return o.mas_sana; });
  if (marcadas.length !== 1) { var mejor = ops.reduce(function (a, b) { return b.salud > a.salud ? b : a; }); ops.forEach(function (o) { o.mas_sana = o === mejor; }); }
  /* La más sana va primero: siempre se ve. */
  ops.sort(function (a, b) { return (b.mas_sana ? 1 : 0) - (a.mas_sana ? 1 : 0); });
  return { opciones: ops, nota: cmiTxt_(j.nota, 200) };
}
function cmiDisenar_(email, b) {
  var comida = CMI_COMIDAS_[b.comida] ? b.comida : 'almuerzo', antojo = cmiTxt_(b.antojo, 400);
  var herr = cmiHerr_(email).filter(function (h) { return !CMI_TIPOS_[h.tipo] || !CMI_TIPOS_[h.tipo].noCocina; });
  var tipos = herr.map(function (h) { return h.tipo; }).filter(function (t, i, a) { return a.indexOf(t) === i && t !== 'otro'; });
  var nivel = cmiNivel_(email), nut = cocinaGanchoNutricion_(email), inv = cocinaGanchoInventario_(email);
  /* Al modelo van los tipos con su nombre genérico y lo que permite la herramienta de la persona: sin marcas. */
  var lista = tipos.map(function (t) { var h = herr.filter(function (x) { return x.tipo === t; })[0]; return '- ' + t + ': ' + CMI_TIPOS_[t].n + (h && h.permite ? ' (' + cmiTxt_(h.permite, 120) + ')' : ''); }).join('\n');
  var user = 'Comida del día: ' + CMI_COMIDAS_[comida] + '\nAntojo: ' + (antojo || '(no dijo nada: sorpréndela con algo sencillo)') +
    '\nHerramientas de la persona:\n' + (lista || '(ninguna)') + '\nNivel de cocina: ' + nivel.n + ' (' + nivel.nombre + ')' +
    '\nNutrición (Body Skills): ' + (nut || 'sin datos todavía') + '\nLo que hay en la cocina: ' + (inv && inv.length ? inv.join(', ') : 'sin datos todavía');
  var r = '';
  try { r = claude_(cmiModelo_(), 2600, CMI_DISENAR_SYS_, user, null); } catch (e) { console.error('cmiDisenar_: ' + e); }
  if (!String(r || '').trim()) return { ok: false, error: 'ia', nivel: nivel };
  var limpio = cmiOpcionesLimpias_(cmiJson_(r), tipos);
  if (!limpio) return { ok: false, error: 'rara', nivel: nivel };
  return { ok: true, comida: comida, opciones: limpio.opciones, nota: limpio.nota, nivel: nivel, ganchos: { nutricion: nut, inventario: inv } };
}

/* ── Cocinó algo: suma al nivel y, si es la primera vez, el logro ── */
function cmiArticulo_(tipo) { var n = (CMI_TIPOS_[tipo] || CMI_TIPOS_.otro).n; return (/^(Placa|Olla|Freidora|Cafetera|Pieza|Otra)/.test(n) ? 'la ' : 'el ') + n.toLowerCase(); }
function cmiHechoReg_(email, b) {
  var receta = b.receta || {}, slug = function (t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40); };
  var id = slug(receta.id) || slug(receta.nombre) || 'receta';
  var nombre = cmiTxt_(receta.nombre, 60) || 'una receta', nuevos = [], hecho = cmiHecho_(email), primera = !Object.keys(hecho.recetas).length;
  hecho.recetas[id] = (Number(hecho.recetas[id]) || 0) + 1;
  cmiGuardar_(CMI_HECHO_PROP_, email, hecho);
  var dar = function (l) { var x = logroOtorgar_(email, l); if (x) nuevos.push(x); };
  if (primera) dar({ modulo: 'cocina', clave: 'primera-receta', titulo: 'Tu primera receta', texto: 'Cocinaste ' + nombre + '.', icono: 'estrella', puntos: 3 });
  var mias = cmiHerr_(email);
  (Array.isArray(receta.herramientas) ? receta.herramientas : []).map(cmiTipo_).filter(function (t, i, a) { return t !== 'otro' && a.indexOf(t) === i; }).slice(0, 4).forEach(function (t) {
    var h = mias.filter(function (x) { return x.tipo === t; })[0];
    dar({ modulo: 'cocina', clave: 'herr-usada:' + t, titulo: 'Ahora cocinas con ' + cmiArticulo_(t).replace(/^(el|la) /, ''), texto: 'Tu primera receta con ' + (h ? h.nombre : cmiArticulo_(t)) + '.', icono: t, puntos: 5 });
  });
  var tec = String(receta.tecnica || '');
  if (CMI_TECNICAS_[tec]) dar({ modulo: 'cocina', clave: 'tecnica:' + tec, titulo: 'Aprendiste: ' + CMI_TECNICAS_[tec].toLowerCase(), texto: 'Con ' + nombre + '.', icono: 'tecnica', puntos: 4 });
  return { ok: true, logros: nuevos, nivel: cmiNivel_(email, hecho) };
}

function cocinaApi_(ses, b) {
  var email = cmiQuien_(ses); if (!email) return { ok: false, error: 'session' };
  b = b || {};
  var que = String(b.que || 'herramientas');
  if (que === 'herramientas') return { ok: true, herramientas: cmiListar_(email), tipos: cmiTiposPublicos_(), nivel: cmiNivel_(email) };
  if (/^(mis_recetas|receta_(foto|contar|guardar|borrar))$/.test(que)) return misRecetasApi_(email, b);   // las recetas propias (misrecetas.js)
  if (que === 'reconocer') return cmiReconocer_(b.foto);
  if (que === 'disenar') return cmiDisenar_(email, b);
  var soltar = typeof candadoTomar_ === 'function' ? candadoTomar_(15000, { lanzar: true }) : function () {};
  try {
    if (que === 'guardar') {
      var h = b.herramienta || {}; if (!cmiTxt_(h.nombre) && !CMI_TIPOS_[h.tipo]) return { ok: false, error: 'Ponle un nombre.' };
      var r = cmiPoner_(email, h, false), nuevos = [];
      if (r.nueva && !(CMI_TIPOS_[r.herramienta.tipo] || {}).noCocina) {
        var x = logroOtorgar_(email, { modulo: 'cocina', clave: 'herr-agregada:' + r.herramienta.tipo, titulo: 'Nueva en tu cocina', texto: r.herramienta.nombre + '.', icono: r.herramienta.tipo, puntos: 1 });
        if (x) nuevos.push(x);
      }
      return { ok: true, herramienta: r.herramienta, herramientas: cmiListar_(email), logros: nuevos, nivel: cmiNivel_(email) };
    }
    if (que === 'quitar') {
      var l = cmiHerr_(email), fuera = l.filter(function (x) { return x.id === b.id; })[0];
      if (!fuera) return { ok: false, error: 'Esa herramienta ya no está.' };
      cmiGuardar_(CMI_HERR_PROP_, email, l.filter(function (x) { return x !== fuera; }));
      cmiFotoBorrar_(fuera.foto);
      return { ok: true, herramientas: cmiListar_(email) };
    }
    if (que === 'hecho') return cmiHechoReg_(email, b);
    if (que === 'video') { var hv = cmiHecho_(email); hv.videos++; cmiGuardar_(CMI_HECHO_PROP_, email, hv); return { ok: true, nivel: cmiNivel_(email, hv) }; }
    return { ok: false, error: 'No sé hacer eso.' };
  } catch (e) { return { ok: false, error: String(e.message || e).slice(0, 160) }; } finally { soltar(); }
}

/* ── Robot: sembrar y ver el inventario del administrador principal (sin logros: no los ganó cocinando) ── */
function cmiPrincipalEmail_() { var a = typeof pagarPrincipal_ === 'function' ? pagarPrincipal_() : null; return String((a && a.email) || '').trim().toLowerCase(); }
function cocinaHerrSembrarRobot_(b) {
  var email = cmiPrincipalEmail_(); if (!email) return { ok: false, error: 'sin administrador principal' };
  var l = Array.isArray(b.herramientas) ? b.herramientas.slice(0, 20) : [], hechas = [];
  var soltar = typeof candadoTomar_ === 'function' ? candadoTomar_(20000, { lanzar: true }) : function () {};
  try { l.forEach(function (h) { if (h && (h.nombre || h.tipo)) hechas.push(cmiPoner_(email, h, true).herramienta.nombre); }); }
  finally { soltar(); }
  return { ok: true, sembradas: hechas.length, total: cmiHerr_(email).length };
}
function cocinaHerrVerRobot_() {
  var email = cmiPrincipalEmail_(); if (!email) return { ok: false, error: 'sin administrador principal' };
  return { ok: true, herramientas: cmiHerr_(email).map(function (h) { return { nombre: h.nombre, tipo: h.tipo, permite: h.permite, foto: !!h.foto }; }), nivel: cmiNivel_(email) };
}

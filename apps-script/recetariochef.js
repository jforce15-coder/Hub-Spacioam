/* ═══ RECETARIO · CHEF DEL DÍA (Juan, 12-dic-2026; specs/2026-12-12-recetario, H7 · T4) ═══════════════════════════════════
   Juan (tinta): cada día una receta de un chef de Chef's Table con 2 o 3 líneas de la historia del chef o de su restaurante
   y 1 clip principal a 720p (seedance_2_5, 5 s, 9:16); los demás clips de esa receta solo cuando alguien toca «Cocinar esta».
   El Hub no habla con Higgsfield: una tarea programada de Claude Code pide el siguiente chef, escribe la historia y la receta
   con palabras de Alma, arma el prompt con tools/recetario-clip.js, genera, revisa los fotogramas y guarda aquí.
     Robot (dsBotApi_, con la llave del robot):
       { action: 'recetario_chef_siguiente', dia? }  → { ok, dia, chef: { orden, id, nombre, restaurante, ciudad }, ya_guardado,
                                                       guardado?, pedidos: [{ dia, chef }] }  (pedidos = «Cocinar esta» sin atender)
       { action: 'recetario_chef_guardar', dia, chef, restaurante?, ciudad?, historia, receta: { titulo?, ingredientes, pasos,
         temp_c?, minutos? }, fuente: { nombre, url }, clip_url?, clip_estado, revision?, foto_final?, pedido_atendido?,
         fuera_de_turno? } → { ok, dia, chef_id }   (si el día ya existe, lo que mandas se junta con lo guardado)
     App (hubApi_, con la sesión):
       { action: 'recetarioChef', dia }         → { ok, hoy, ultimos: [hasta 7] }  (hoy = el de ese día o el último antes)
       { action: 'recetarioChefCocinar', dia }  → { ok, pedido, ya }  (solo el administrador principal: pide los demás clips)
   Reglas que se cumplen aquí y no en prosa:
     · el chef sale de la rotación (docs/recetario-chefs.json → bloque CHEF); un día nuevo con otro chef se niega, salvo
       fuera_de_turno: true (p. ej. si el restaurante cerró);
     · un clip solo se muestra «aceptado», y «aceptado» exige la revisión de fotogramas completa y toda en sí
       (revision = lo que devuelve veredicto() de tools/recetario-clip.js);
     · la única foto es foto_final: la del platillo terminado, la última de la receta, que la app usa de portada
       (Juan, 12-dic-2026; Decisión 043 (docs/decisiones/043-portada-foto-final.md)); foto_url ya no existe y se niega con el
       porqué, para que nadie mande la foto de un paso a medias como portada;
     · nada de esto va al repo (público): cada día vive en la Propiedad del script RECETARIO_CHEF:<dia> (hasta 8 500
       letras) y se guardan solo los últimos 8 días.
   UNA función lee (rctChefLeer_) y UNA escribe (rctChefEscribir_). Revisión: .github/recetario-chef.js. */
var RCT_CHEF_PROP_ = 'RECETARIO_CHEF:', RCT_CHEF_ULT_ = 'RECETARIO_CHEF_ULTIMO', RCT_CHEF_DIAS_ = 8, RCT_CHEF_TAM_ = 8500;
var RCT_CHEF_ESTADOS_ = ['sin_clip', 'por_revisar', 'aceptado', 'rechazado'];
var RCT_CHEF_COLORES_ = ['#4A1F1A', '#5C3218', '#7E6024', '#1F3A4A', '#2E4A2A', '#4A2440', '#6E4222'];

/* CHEF: GENERADO por tools/recetario-generar.js desde docs/recetario-chefs.json y tools/recetario-clip.js; no lo edites a mano. */
var RCT_CHEFS_ = [
  {"orden":1,"id":"bottura","nombre":"Massimo Bottura","restaurante":"Osteria Francescana","ciudad":"Módena"},
  {"orden":2,"id":"olvera","nombre":"Enrique Olvera","restaurante":"Pujol","ciudad":"Ciudad de México"},
  {"orden":3,"id":"khan","nombre":"Asma Khan","restaurante":"Darjeeling Express","ciudad":"Londres"},
  {"orden":4,"id":"mallmann","nombre":"Francis Mallmann","restaurante":"1884 Restaurante (Mendoza), Patagonia Sur (Buenos Aires) y Garzón (Uruguay)","ciudad":"Patagonia (isla donde vive y cocina) y Mendoza"},
  {"orden":5,"id":"musa","nombre":"Musa Dağdeviren","restaurante":"Çiya Sofrası","ciudad":"Estambul (Kadıköy)"},
  {"orden":6,"id":"tosi","nombre":"Christina Tosi","restaurante":"Milk Bar","ciudad":"Nueva York"},
  {"orden":7,"id":"andres","nombre":"José Andrés","restaurante":"Jaleo / minibar (ThinkFoodGroup) y World Central Kitchen","ciudad":"Washington D. C."},
  {"orden":8,"id":"pepe","nombre":"Franco Pepe","restaurante":"Pepe in Grani","ciudad":"Caiazzo (Campania)"},
  {"orden":9,"id":"nakayama","nombre":"Niki Nakayama","restaurante":"n/naka","ciudad":"Los Ángeles"},
  {"orden":10,"id":"chay","nombre":"Rosalía Chay Chuc","restaurante":"Cocina de su casa en Yaxunah","ciudad":"Yaxunah (Yucatán)"},
  {"orden":11,"id":"martinez","nombre":"Cristina Martínez","restaurante":"South Philly Barbacoa","ciudad":"Filadelfia"},
  {"orden":12,"id":"wei","nombre":"Guirong Wei","restaurante":"Master Wei / Xi’an Impression","ciudad":"Londres"},
  {"orden":13,"id":"shewry","nombre":"Ben Shewry","restaurante":"Attica","ciudad":"Melbourne"},
  {"orden":14,"id":"tomanetz","nombre":"Norma Frances «Tootsie» Tomanetz","restaurante":"Snow’s BBQ","ciudad":"Lexington (Texas)"},
  {"orden":15,"id":"passard","nombre":"Alain Passard","restaurante":"L’Arpège","ciudad":"París"},
  {"orden":16,"id":"onwuachi","nombre":"Kwame Onwuachi","restaurante":"Tatiana","ciudad":"Nueva York (Lincoln Center)"},
  {"orden":17,"id":"gaggan","nombre":"Gaggan Anand","restaurante":"Gaggan","ciudad":"Bangkok"},
  {"orden":18,"id":"assenza","nombre":"Corrado Assenza","restaurante":"Caffè Sicilia","ciudad":"Noto (Sicilia)"},
  {"orden":19,"id":"orkin","nombre":"Ivan Orkin","restaurante":"Ivan Ramen","ciudad":"Nueva York (empezó en Tokio)"},
  {"orden":20,"id":"vmartinez","nombre":"Virgilio Martínez","restaurante":"Central","ciudad":"Lima"},
  {"orden":21,"id":"yun","nombre":"Nite Yun","restaurante":"Nyum Bai","ciudad":"Oakland (California)"},
  {"orden":22,"id":"kwan","nombre":"Jeong Kwan","restaurante":"Ermita Chunjinam, templo Baekyangsa","ciudad":"Jangseong"},
  {"orden":23,"id":"bailey","nombre":"Mashama Bailey","restaurante":"The Grey","ciudad":"Savannah (Georgia)"},
  {"orden":24,"id":"cecchini","nombre":"Dario Cecchini","restaurante":"Antica Macelleria Cecchini","ciudad":"Panzano in Chianti (Toscana)"},
  {"orden":25,"id":"ros","nombre":"Ana Roš","restaurante":"Hiša Franko","ciudad":"Kobarid (valle del Soča)"},
  {"orden":26,"id":"achatz","nombre":"Grant Achatz","restaurante":"Alinea","ciudad":"Chicago"},
  {"orden":27,"id":"atala","nombre":"Alex Atala","restaurante":"D.O.M.","ciudad":"São Paulo"},
  {"orden":28,"id":"bianco","nombre":"Chris Bianco","restaurante":"Pizzeria Bianco","ciudad":"Phoenix (Arizona)"},
  {"orden":29,"id":"troisgros","nombre":"Michel Troisgros","restaurante":"Maison Troisgros","ciudad":"Ouches (cerca de Roanne)"},
  {"orden":30,"id":"hastie","nombre":"Lennox Hastie","restaurante":"Firedoor","ciudad":"Sídney"},
  {"orden":31,"id":"scott","nombre":"Rodney Scott","restaurante":"Rodney Scott’s BBQ","ciudad":"Charleston (Carolina del Sur)"},
  {"orden":32,"id":"roca","nombre":"Jordi Roca","restaurante":"El Celler de Can Roca","ciudad":"Girona"},
  {"orden":33,"id":"crenn","nombre":"Dominique Crenn","restaurante":"Atelier Crenn","ciudad":"San Francisco"},
  {"orden":34,"id":"bo","nombre":"Duangporn «Bo» Songvisava","restaurante":"Bo.lan","ciudad":"Bangkok"},
  {"orden":35,"id":"nilsson","nombre":"Magnus Nilsson","restaurante":"Fäviken (cerrado en 2019)","ciudad":"Järpen (Jämtland)"},
  {"orden":36,"id":"barber","nombre":"Dan Barber","restaurante":"Blue Hill at Stone Barns","ciudad":"Pocantico Hills (Nueva York)"},
  {"orden":37,"id":"listman","nombre":"Norma Listman y Saqib Keval","restaurante":"Masala y Maíz","ciudad":"Ciudad de México"},
  {"orden":38,"id":"suntaranon","nombre":"Nok Suntaranon","restaurante":"Kalaya","ciudad":"Filadelfia"},
  {"orden":39,"id":"imai","nombre":"Yoshihiro Imai","restaurante":"Monk","ciudad":"Kioto"},
  {"orden":40,"id":"leon","nombre":"Ángel León","restaurante":"Aponiente","ciudad":"El Puerto de Santa María (Cádiz)"},
  {"orden":41,"id":"waters","nombre":"Alice Waters","restaurante":"Chez Panisse","ciudad":"Berkeley (California)"},
  {"orden":42,"id":"mukhin","nombre":"Vladimir Mukhin","restaurante":"White Rabbit","ciudad":"Moscú"},
  {"orden":43,"id":"kim","nombre":"Ann Kim","restaurante":"Young Joni / Pizzeria Lola","ciudad":"Minneapolis"},
  {"orden":44,"id":"grattard","nombre":"Adeline Grattard","restaurante":"Yam’Tcha","ciudad":"París"},
  {"orden":45,"id":"brock","nombre":"Sean Brock","restaurante":"Husk (Charleston) y luego Audrey (Nashville)","ciudad":"Charleston / Nashville"},
  {"orden":46,"id":"guida","nombre":"Peppe Guida","restaurante":"Antica Osteria Nonna Rosa","ciudad":"Vico Equense (Campania)"},
  {"orden":47,"id":"goldfarb","nombre":"Will Goldfarb","restaurante":"Room4Dessert","ciudad":"Ubud (Bali)"},
  {"orden":48,"id":"silverton","nombre":"Nancy Silverton","restaurante":"Pizzeria Mozza / Osteria Mozza (y fundadora de La Brea Bakery)","ciudad":"Los Ángeles"},
  {"orden":49,"id":"adria","nombre":"Albert Adrià","restaurante":"Tickets / grupo elBarri (Tickets cerró en 2020)","ciudad":"Barcelona"},
  {"orden":50,"id":"funke","nombre":"Evan Funke","restaurante":"Felix Trattoria / Mother Wolf","ciudad":"Los Ángeles"},
  {"orden":51,"id":"bonci","nombre":"Gabriele Bonci","restaurante":"Pizzarium","ciudad":"Roma"},
  {"orden":52,"id":"raue","nombre":"Tim Raue","restaurante":"Restaurant Tim Raue","ciudad":"Berlín"},
  {"orden":53,"id":"keller","nombre":"Thomas Keller","restaurante":"The French Laundry / Per Se","ciudad":"Yountville (California) / Nueva York"},
  {"orden":54,"id":"couillon","nombre":"Alexandre Couillon","restaurante":"La Marine","ciudad":"Noirmoutier-en-l’Île"},
  {"orden":55,"id":"minnick","nombre":"Sarah Minnick","restaurante":"Lovely’s Fifty Fifty","ciudad":"Portland (Oregón)"},
  {"orden":56,"id":"oliver","nombre":"Jamie Oliver","restaurante":"Fifteen (y su trabajo en televisión y escuelas)","ciudad":"Londres"}
];
var RCT_REVISION_ = {"ids":["corte_misma_linea","corte_separa_en_linea","corte_en_contacto","resultado_cuadra","textura_correcta","tamano_igual","manos_maximo_dos","manos_cinco_dedos","manos_su_oficio","liquidos_bajan","vapor_sube","migas_cerca","queso_se_estira","sin_salto","fondo_quieto","sin_texto","una_luz","camara_pareja"],"siempre":["resultado_cuadra","textura_correcta","tamano_igual","manos_maximo_dos","manos_cinco_dedos","manos_su_oficio","sin_salto","fondo_quieto","sin_texto","una_luz","camara_pareja"]};
/* fin CHEF */

/* ── Días y textos ── */
function rctChefDia_(s) {
  s = String(s == null ? '' : s).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '';
  var d = new Date(s + 'T12:00:00Z');
  return isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s ? '' : s;
}
function rctChefHoy_() {
  var z = typeof calendarioZonaJuan_ === 'function' ? calendarioZonaJuan_() : 'Europe/Madrid';
  return Utilities.formatDate(new Date(), z, 'yyyy-MM-dd');
}
function rctChefMas_(dia, n) { var d = new Date(dia + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function rctChefTxt_(v, max) { return String(v == null ? '' : v).replace(/<[^>]*>/g, '').replace(/[\u0000-\u0008\u000B-\u001F]/g, '').replace(/\s+/g, ' ').trim().slice(0, max + 1); }
function rctChefUrl_(v) { v = String(v == null ? '' : v).trim(); return /^https:\/\/[^\s"'<>]{4,490}$/.test(v) ? v : ''; }
function rctChefNorm_(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[«»"'’.]/g, '').replace(/\s+/g, ' ').trim(); }
/* El chef de la rotación por id o por nombre (sin acentos ni mayúsculas). */
function rctChefDe_(x) {
  var k = rctChefNorm_(x);
  for (var i = 0; i < RCT_CHEFS_.length; i++) if (RCT_CHEFS_[i].id === k || rctChefNorm_(RCT_CHEFS_[i].nombre) === k) return RCT_CHEFS_[i];
  return null;
}

/* ── Guardar y leer: una sola función cada una ── */
function rctChefLeer_(dia) {
  var v = PropertiesService.getScriptProperties().getProperty(RCT_CHEF_PROP_ + dia);
  if (!v) return null;
  try { var o = JSON.parse(v); return o && o.dia === dia ? o : null; } catch (e) { return null; }
}
function rctChefEscribir_(o) {
  var p = PropertiesService.getScriptProperties(), txt = JSON.stringify(o);
  if (txt.length > RCT_CHEF_TAM_) return { ok: false, error: 'El día ocupa ' + txt.length + ' letras y caben ' + RCT_CHEF_TAM_ + ': acorta la historia o los pasos.' };
  p.setProperty(RCT_CHEF_PROP_ + o.dia, txt);
  /* Solo los últimos 8 días: lo de más atrás se borra (los días que se fueron quedando, de una vez). */
  var limite = rctChefMas_(o.dia, -(RCT_CHEF_DIAS_ - 1)), todas = p.getKeys();
  todas.forEach(function (k) { if (k.indexOf(RCT_CHEF_PROP_) === 0 && k.slice(RCT_CHEF_PROP_.length) < limite) p.deleteProperty(k); });
  return { ok: true };
}
/* El chef que toca: el de ese día si ya está; si no, el que sigue al último guardado (al terminar, vuelve al 1). */
function rctChefTurno_(dia) {
  var ya = rctChefLeer_(dia);
  if (ya) return { chef: rctChefDe_(ya.chef_id) || RCT_CHEFS_[0], guardado: ya };
  var u = String(PropertiesService.getScriptProperties().getProperty(RCT_CHEF_ULT_) || '').split('|'), ult = rctChefDe_(u[0]);
  if (ult && u[1] && u[1] > dia) ult = null;   // pedir un día de atrás no cuenta desde uno de adelante
  return { chef: ult ? RCT_CHEFS_[ult.orden % RCT_CHEFS_.length] : RCT_CHEFS_[0], guardado: null };
}

/* Lo que ve la app: el clip solo si está aceptado. */
function rctChefPublico_(o) {
  if (!o) return null;
  return { dia: o.dia, chef_id: o.chef_id, chef: o.chef, restaurante: o.restaurante, ciudad: o.ciudad, historia: o.historia, receta: o.receta,
    fuente: o.fuente, clip_estado: o.clip_estado, clip_url: o.clip_estado === 'aceptado' ? o.clip_url : '', foto_final: o.foto_final || '', color: o.color, pedido_clips: !!o.pedido_clips };
}

/* ── Validar lo que manda la tarea diaria ── */
function rctChefLista_(v, min, max, largo, nombre) {
  if (!Array.isArray(v)) return { error: 'receta.' + nombre + ' va como lista.' };
  var l = v.map(function (x) { return rctChefTxt_(x, largo); }).filter(Boolean);
  if (l.length < min || l.length > max) return { error: 'receta.' + nombre + ': de ' + min + ' a ' + max + ' (llegaron ' + l.length + ').' };
  var lar = l.filter(function (x) { return x.length > largo; })[0];
  if (lar) return { error: 'receta.' + nombre + ': cada uno hasta ' + largo + ' letras («' + lar.slice(0, 40) + '…»).' };
  return { l: l };
}
function rctChefRevisionOk_(r) {
  var m = r && r.marcas;
  if (!m || typeof m !== 'object') return 'Un clip «aceptado» necesita su revisión de fotogramas: revision = lo que devuelve veredicto() de tools/recetario-clip.js.';
  var ks = Object.keys(m);
  var raro = ks.filter(function (k) { return RCT_REVISION_.ids.indexOf(k) < 0; })[0];
  if (raro) return 'La revisión trae un punto que no existe: ' + raro + '.';
  var falta = RCT_REVISION_.siempre.filter(function (k) { return ks.indexOf(k) < 0; });
  if (falta.length) return 'La revisión va completa: falta ' + falta.join(', ') + '.';
  var noes = ks.filter(function (k) { return m[k] !== true; });
  if (noes.length || r.estado !== 'aceptado') return 'Con un solo «no» (' + (noes.join(', ') || 'estado') + ') el clip queda «rechazado»: se rehace con el prompt corregido.';
  return '';
}
function rctChefLimpio_(b, ya) {
  if (b.foto_url !== undefined) return { error: 'foto_url ya no existe: manda foto_final, la foto del platillo terminado (la última de la receta, la que va de portada). Nunca la de un paso a medias.' };
  var o = ya ? JSON.parse(JSON.stringify(ya)) : {}, k;
  ['chef', 'restaurante', 'ciudad', 'historia', 'receta', 'fuente', 'clip_url', 'clip_estado', 'revision', 'foto_final'].forEach(function (c) { if (b[c] !== undefined) o[c] = b[c]; });
  var ch = rctChefDe_(o.chef_id && b.chef === undefined ? o.chef_id : o.chef);
  if (ch && ya && ch.id !== ya.chef_id) { if (b.restaurante === undefined) delete o.restaurante; if (b.ciudad === undefined) delete o.ciudad; }   // otro chef: sus datos, no los del anterior
  if (!ch) return { error: 'Ese chef no está en la rotación (docs/recetario-chefs.json): ' + rctChefTxt_(b.chef, 60) + '.' };
  o.chef_id = ch.id; o.chef = ch.nombre;
  o.restaurante = rctChefTxt_(o.restaurante || ch.restaurante, 120); o.ciudad = rctChefTxt_(o.ciudad || ch.ciudad, 80);
  if (o.restaurante.length > 120 || o.ciudad.length > 80) return { error: 'Restaurante hasta 120 letras y ciudad hasta 80.' };
  o.historia = rctChefTxt_(o.historia, 420);
  if (o.historia.length < 60 || o.historia.length > 420) return { error: 'La historia va de 60 a 420 letras: 2 o 3 líneas sobre el chef o su restaurante.' };
  var frases = (o.historia.match(/(?<![\s.]\p{L})[.!?…]+\s+(?=[\p{Lu}¿¡«"])/gu) || []).length + 1;   // «D. C.» no corta la oración
  if (frases > 3) return { error: 'La historia va en 2 o 3 líneas (llegaron ' + frases + ' oraciones).' };
  var r = o.receta;
  if (!r || typeof r !== 'object') return { error: 'Falta la receta: { ingredientes, pasos, temp_c?, minutos? }.' };
  var ing = rctChefLista_(r.ingredientes, 2, 20, 120, 'ingredientes'); if (ing.error) return ing;
  var pas = rctChefLista_(r.pasos, 2, 12, 300, 'pasos'); if (pas.error) return pas;
  var rec = { titulo: rctChefTxt_(r.titulo, 90).slice(0, 90), ingredientes: ing.l, pasos: pas.l };
  if (r.temp_c != null && r.temp_c !== '') { var t = Number(r.temp_c); if (!(t >= 30 && t <= 99)) return { error: 'temp_c va de 30 a 99 °C.' }; rec.temp_c = Math.round(t * 2) / 2; }
  if (r.minutos != null && r.minutos !== '') { var mi = Number(r.minutos); if (!(mi >= 1 && mi <= 4320)) return { error: 'minutos va de 1 a 4320.' }; rec.minutos = Math.round(mi); }
  o.receta = rec;
  var f = o.fuente; if (typeof f === 'string') f = { url: f };
  var fu = rctChefUrl_(f && f.url);
  if (!fu) return { error: 'Falta la fuente con su enlace https: { nombre, url } (el crédito de la receta original).' };
  o.fuente = { nombre: rctChefTxt_((f && f.nombre) || fu.replace(/^https:\/\/(www\.)?([^\/]+).*$/, '$2'), 60).slice(0, 60), url: fu };
  o.clip_estado = String(o.clip_estado || 'sin_clip');
  if (RCT_CHEF_ESTADOS_.indexOf(o.clip_estado) < 0) return { error: 'clip_estado es uno de: ' + RCT_CHEF_ESTADOS_.join(', ') + '.' };
  o.clip_url = rctChefUrl_(o.clip_url);
  if (o.clip_estado === 'sin_clip') { o.clip_url = ''; delete o.revision; }
  else if (!o.clip_url) return { error: 'Con clip_estado «' + o.clip_estado + '» va clip_url (https).' };
  if (o.clip_estado === 'aceptado') { var mal = rctChefRevisionOk_(o.revision); if (mal) return { error: mal }; o.revision = { estado: 'aceptado', marcas: o.revision.marcas }; }
  else if (o.clip_estado === 'por_revisar') delete o.revision;
  o.foto_final = rctChefUrl_(o.foto_final);
  o.color = RCT_CHEF_COLORES_[(ch.orden - 1) % RCT_CHEF_COLORES_.length];
  for (k in o) if (o[k] === undefined) delete o[k];
  return { o: o };
}

/* ── Robot ── */
function rctChefSiguienteRobot_(b) {
  b = b || {};
  var dia = b.dia ? rctChefDia_(b.dia) : rctChefHoy_();
  if (!dia) return { ok: false, error: 'dia va como AAAA-MM-DD.' };
  var t = rctChefTurno_(dia), pedidos = [];
  for (var i = 0; i < RCT_CHEF_DIAS_; i++) { var d = rctChefLeer_(rctChefMas_(dia, -i)); if (d && d.pedido_clips && !d.pedido_atendido) pedidos.push({ dia: d.dia, chef: d.chef }); }
  return { ok: true, dia: dia, chef: t.chef, ya_guardado: !!t.guardado, guardado: rctChefPublico_(t.guardado), pedidos: pedidos };
}
function rctChefGuardarRobot_(b) {
  b = b || {};
  var dia = rctChefDia_(b.dia); if (!dia) return { ok: false, error: 'dia va como AAAA-MM-DD.' };
  var soltar = typeof candadoTomar_ === 'function' ? candadoTomar_(10000, { lanzar: true }) : function () {};
  try {
    var ya = rctChefLeer_(dia);
    if (!ya) {
      var turno = rctChefTurno_(dia).chef, pide = rctChefDe_(b.chef);
      if (pide && pide.id !== turno.id && !b.fuera_de_turno) return { ok: false, error: 'Hoy le toca a ' + turno.nombre + ' (orden ' + turno.orden + '), no a ' + pide.nombre + '. Si es a propósito, manda fuera_de_turno: true.', toca: turno };
    }
    var r = rctChefLimpio_(b, ya); if (r.error) return { ok: false, error: r.error };
    var o = r.o; o.dia = dia; o.guardado = new Date().toISOString();
    if (b.pedido_atendido && o.pedido_clips) o.pedido_atendido = o.guardado;
    var w = rctChefEscribir_(o); if (!w.ok) return w;
    var u = String(PropertiesService.getScriptProperties().getProperty(RCT_CHEF_ULT_) || '').split('|');
    if (!u[1] || dia >= u[1]) PropertiesService.getScriptProperties().setProperty(RCT_CHEF_ULT_, o.chef_id + '|' + dia);
    return { ok: true, dia: dia, chef_id: o.chef_id, clip_estado: o.clip_estado, visible: rctChefPublico_(o) };
  } finally { soltar(); }
}

/* ── App ── */
function recetarioChefApi_(ses, b) {
  if (!ses) return { ok: false, error: 'session' };
  var dia = rctChefDia_(b && b.dia) || rctChefHoy_(), hoy = null, ultimos = [];
  /* El de ese día o, si la tarea todavía no corrió, el último antes; luego hasta 7 de los días anteriores. */
  for (var i = 0; i < RCT_CHEF_DIAS_ + 1 && ultimos.length < 7; i++) {
    var d = rctChefLeer_(rctChefMas_(dia, -i)); if (!d) continue;
    if (!hoy) hoy = rctChefPublico_(d); else ultimos.push(rctChefPublico_(d));
  }
  return { ok: true, dia: dia, hoy: hoy, ultimos: ultimos };
}
function recetarioChefCocinarApi_(ses, b) {
  if (!ses) return { ok: false, error: 'session' };
  var adm = null; try { adm = typeof vozWebAdmin_ === 'function' ? vozWebAdmin_(ses) : null; } catch (e) {}
  var principal = typeof esAdminPrincipal_ === 'function' ? esAdminPrincipal_(adm) : !!(adm && adm.principal);
  if (!principal) return { ok: true, pedido: false, ya: false };   // los demás miran la receta; los clips (créditos) los pide el principal
  var dia = rctChefDia_(b && b.dia); if (!dia) return { ok: false, error: 'Ese día no existe.' };
  var soltar = typeof candadoTomar_ === 'function' ? candadoTomar_(10000, { lanzar: true }) : function () {};
  try {
    var o = rctChefLeer_(dia); if (!o) return { ok: false, error: 'Ese día no tiene Chef del día.' };
    if (o.pedido_clips) return { ok: true, pedido: true, ya: true };
    o.pedido_clips = new Date().toISOString();
    var w = rctChefEscribir_(o); if (!w.ok) return w;
    return { ok: true, pedido: true, ya: false };
  } finally { soltar(); }
}

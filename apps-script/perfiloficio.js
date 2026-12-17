/* ═══ PERFIL DE OFICIO · lo que el perfil de Cocina y de Música necesita del Hub (Juan, 17-dic-2026: «así como hicimos el
   perfil de usuario del app Body Skills… para el área de cocina, para el área de música… los skills de la persona, las
   herramientas, los logros obtenidos»; specs/2026-12-17-perfil-oficio, Decisión 088 (docs/decisiones/088-perfil-de-oficio.md)).
   La página lo pinta con UNA pieza del Núcleo común (js/sa-perfil-oficio.js). Aquí no se guarda nada nuevo para Cocina:
   se leen las Herramientas, lo cocinado y el Nivel de cocina (cocinamia.js) y los Logros (logros.js).
   Música (Jam Studio) suena y guarda en el aparato sin sesión (Decisión 065): sus skills e instrumentos los cuenta la página
   (js/jam-oficio.js). Con sesión, los logros que ganó en el aparato suben aquí para quedar con los demás logros de la persona.
   { action: 'perfil_oficio', modulo: 'cocina' } → { ok, nombre, nivel, herramientas, recetas, tecnicas, logros }
   { action: 'perfil_oficio', modulo: 'musica', ganados?: [{ clave, titulo, texto, icono, puntos }] } → { ok, nombre, logros, nuevos }
   (las dos traen además estilo y tema_propio: «Tu estilo» de la persona en ese oficio)
   TU ESTILO (Juan, 17-dic-2026: «que los usuarios pudieran… tener cierto nivel de personalización de su perfil… escojo
   entre las opciones ya predefinidas o puedo diseñar mi propio estilo»; Decisión 088): cómo se ve el perfil, por persona
   y por módulo (cocina · musica · bodyskills), en la propiedad PERFIL_ESTILO:<correo>. Lo que se ve no cambia: solo
   colores, letra, forma, un detalle y dos textos propios. Todo pasa por poEstiloValidar_ (el bloque TEMA, igual al de
   js/sa-perfil-oficio.js): nunca CSS ni HTML del modelo.
   { action: 'perfil_oficio', modulo, que: 'estilo', estilo: null | { linea } | { tema } } → { ok, estilo, tema_propio }
   { action: 'perfil_oficio', modulo, que: 'estilo_disenar', texto } → { ok, estilo, tema_propio, quedan }
     (Alma convierte la descripción en un tema; como mucho PO_ESTILO_DIA_ por persona al día; si el tema no pasa, le dice
     por qué y lo intenta una vez más) */
var PO_MUSICA_CLAVE_ = /^(primera-pista|pistas-\d+|inst:[a-z]{3}|oido|con-alma|estilos-\d+|favorito)$/, PO_MUSICA_PUNTOS_ = 5, PO_MUSICA_MAX_ = 20;

/* ── TEMA · inicio: la ÚNICA validación de un estilo de perfil («Tu estilo»). Está igual, letra por letra, en
   js/sa-perfil-oficio.js y en apps-script/perfiloficio.js (el cliente y el Hub); .github/perfil-oficio.js las compara.
   Un tema es solo datos: colores #RRGGBB, una letra de la lista, una forma, un detalle y textos cortos. Lo demás se tira. ── */
var PO_TEMA_LINEAS_ = ['papel', 'crema', 'cuero', 'cocina-noche', 'jam-negro'];
var PO_TEMA_LETRAS_ = { valky: 'Valky,Georgia,serif', cormorant: '"Cormorant Garamond",Georgia,serif', montserrat: 'Montserrat,-apple-system,system-ui,sans-serif', sistema: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif' };
var PO_TEMA_FORMAS_ = ['suave', 'recta'], PO_TEMA_DETALLES_ = ['ninguno', 'pespunte', 'led'];
var PO_TEMA_TEXTOS_ = { nombre: 24, cap: 40, nota: 140 };
function poTemaRgb_(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
function poTemaLum_(h) { var c = poTemaRgb_(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
function poTemaContraste_(a, b) { var x = poTemaLum_(a), y = poTemaLum_(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
function poTemaMezcla_(a, b, p) { var x = poTemaRgb_(a), y = poTemaRgb_(b); return '#' + x.map(function (v, i) { var n = Math.round(v + (y[i] - v) * p); return (n < 16 ? '0' : '') + n.toString(16); }).join('').toUpperCase(); }
function poTemaHondo_(c, tinta, fondo, min) { for (var i = 0; i <= 20; i++) { var m = poTemaMezcla_(c, tinta, i / 20); if (poTemaContraste_(m, fondo) >= min) return m; } return tinta; }
function poTemaUno_(v, lista, def, que) {
  if (v == null || v === '') return { v: def };
  return typeof v === 'string' && lista.indexOf(v) >= 0 ? { v: v } : { error: 'Ese ' + que + ' no está en la lista.' };
}
function poTemaValidar_(t) {
  if (!t || typeof t !== 'object' || Array.isArray(t)) return { ok: false, error: 'Ese estilo no tiene forma.' };
  var hex = /^#[0-9a-fA-F]{6}$/, o = {}, k, i, x;
  var colores = ['fondo', 'tinta', 'suave', 'acento', 'acentoTexto', 'tarjeta', 'borde'];
  for (i = 0; i < colores.length; i++) {
    k = colores[i];
    if (t[k] == null || t[k] === '') { if (/^(fondo|tinta|acento|tarjeta)$/.test(k)) return { ok: false, error: 'Falta el color ' + k + '.' }; continue; }
    if (typeof t[k] !== 'string' || !hex.test(t[k])) return { ok: false, error: 'El color ' + k + ' no es un color #RRGGBB.' };
    o[k] = t[k].toUpperCase();
  }
  if (poTemaContraste_(o.tinta, o.fondo) < 4.5 || poTemaContraste_(o.tinta, o.tarjeta) < 4.5) return { ok: false, error: 'Con esos colores el texto no se lee.' };
  o.suave = poTemaHondo_(o.suave || poTemaMezcla_(o.tinta, o.fondo, 0.45), o.tinta, o.fondo, 4.5);
  o.acentoTexto = poTemaHondo_(o.acentoTexto || o.acento, o.tinta, o.fondo, 4.5);
  if (poTemaContraste_(o.acento, o.fondo) < 1.4) o.acento = poTemaHondo_(o.acento, o.tinta, o.fondo, 1.4);
  o.borde = o.borde || poTemaMezcla_(o.fondo, o.tinta, 0.14);
  x = poTemaUno_(t.letra, Object.keys(PO_TEMA_LETRAS_), 'valky', 'tipo de letra'); if (x.error) return { ok: false, error: x.error }; o.letra = x.v;
  x = poTemaUno_(t.forma, PO_TEMA_FORMAS_, 'suave', 'tipo de forma'); if (x.error) return { ok: false, error: x.error }; o.forma = x.v;
  x = poTemaUno_(t.detalle, PO_TEMA_DETALLES_, 'ninguno', 'detalle'); if (x.error) return { ok: false, error: x.error }; o.detalle = x.v;
  for (k in PO_TEMA_TEXTOS_) {
    if (t[k] == null || t[k] === '') continue;
    if (typeof t[k] !== 'string') return { ok: false, error: 'El texto ' + k + ' no es texto.' };
    x = t[k].replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
    if (x.length > PO_TEMA_TEXTOS_[k]) return { ok: false, error: 'El texto ' + k + ' es muy largo (máximo ' + PO_TEMA_TEXTOS_[k] + ' letras).' };
    if (x) o[k] = x;
  }
  o.oscura = poTemaLum_(o.fondo) < 0.2;
  return { ok: true, tema: o };
}
function poEstiloValidar_(e) {
  if (e == null || e === '') return { ok: true, estilo: null };
  if (typeof e !== 'object' || Array.isArray(e)) return { ok: false, error: 'Ese estilo no tiene forma.' };
  if (e.linea != null) return PO_TEMA_LINEAS_.indexOf(e.linea) >= 0 ? { ok: true, estilo: { linea: e.linea } } : { ok: false, error: 'Esa línea no existe.' };
  var v = poTemaValidar_(e.tema);
  return v.ok ? { ok: true, estilo: { tema: v.tema } } : v;
}
/* ── TEMA · fin ── */

var PO_ESTILO_PROP_ = 'PERFIL_ESTILO:', PO_ESTILO_MODULOS_ = ['cocina', 'musica', 'bodyskills'], PO_ESTILO_DIA_ = 12, PO_ESTILO_MODELO_ = 'claude-haiku-5-5';
function poEstiloLeer_(email) {
  try { var j = JSON.parse(PropertiesService.getScriptProperties().getProperty(PO_ESTILO_PROP_ + email) || 'null'); return j && typeof j === 'object' ? j : {}; } catch (e) { return {}; }
}
function poEstiloEscribir_(email, o) { PropertiesService.getScriptProperties().setProperty(PO_ESTILO_PROP_ + email, JSON.stringify(o)); }
function poEstiloCambiar_(email, fn) {
  var soltar = typeof candadoTomar_ === 'function' ? candadoTomar_(10000, { lanzar: true }) : function () {};
  try { var o = poEstiloLeer_(email); o.modulos = o.modulos && typeof o.modulos === 'object' ? o.modulos : {}; var r = fn(o); poEstiloEscribir_(email, o); return r; } finally { soltar(); }
}
/* Lo guardado de un módulo, validado otra vez al leer (lo de antes de un cambio de reglas no pasa sin revisar). */
function poEstiloDe_(email, modulo) {
  var m = (poEstiloLeer_(email).modulos || {})[modulo] || {}, e = poEstiloValidar_(m.estilo), t = m.tema ? poTemaValidar_(m.tema) : null;
  return { estilo: e.ok ? e.estilo : null, tema_propio: t && t.ok ? t.tema : null };
}
function poEstiloGuardar_(email, modulo, b) {
  var v = poEstiloValidar_(b.estilo); if (!v.ok) return { ok: false, error: v.error };
  return poEstiloCambiar_(email, function (o) {
    var m = o.modulos[modulo] || {}; m.estilo = v.estilo; if (v.estilo && v.estilo.tema) m.tema = v.estilo.tema;
    o.modulos[modulo] = m;
    return { ok: true, modulo: modulo, estilo: m.estilo, tema_propio: m.tema || null };
  });
}
var PO_ESTILO_SYS_ = JSON.stringify({
  rol: 'Diseñador de estilos del perfil de oficio de Alma (Spacio AM). Conviertes lo que una persona describe en un tema de colores y letras para SU perfil.',
  tarea: 'Devuelve UN tema para el perfil que la persona describe. El perfil siempre muestra lo mismo (portada, foto redonda, nombre, nota, nivel, pestañas y tarjetas): tú solo eliges colores, letra, forma, un detalle y, si la persona lo pide, dos textos.',
  contexto: {
    campos: { fondo: 'el fondo de toda la página', tinta: 'el texto principal', suave: 'el texto secundario', acento: 'la línea de la pestaña, el anillo de la foto y la barra del nivel', acentoTexto: 'el color del acento cuando es texto pequeño (más hondo que acento si hace falta)', tarjeta: 'el fondo de las tarjetas', borde: 'las líneas finas' },
    letras: { valky: 'serif editorial, elegante', cormorant: 'serif clásica y fina, de libro', montserrat: 'sans geométrica, moderna', sistema: 'la del iPhone, limpia y neutra' },
    formas: { suave: 'tarjetas redondeadas (de fábrica)', recta: 'tarjetas casi rectas, más sobrias' },
    detalles: { ninguno: 'limpio', pespunte: 'una costura punteada, como cuero o libreta', led: 'un punto de luz junto al título, como un aparato de música' },
    ejemplo_de_la_casa: { nombre: 'Papel', fondo: '#FAF8F5', tinta: '#2C2C2E', suave: '#6E6E73', acento: '#D9C7AE', acentoTexto: '#7A6548', tarjeta: '#FFFFFF', borde: '#EAE7E2', letra: 'valky', forma: 'suave', detalle: 'ninguno' }
  },
  pasos: ['Lee lo que pide la persona y el oficio.', 'Elige un fondo y una tinta que se lean muy bien (contraste de 4.5 a 1 o más, también sobre la tarjeta).', 'Elige el acento con el carácter que pidió; si es claro, pon un acentoTexto más hondo que se lea sobre el fondo.', 'Elige letra, forma y detalle de las listas.', 'Si la persona pidió un texto que se vea (una frase, un título), ponlo en cap (corto, va arriba del nombre en mayúsculas) o en nota (una frase debajo del nombre). Si no lo pidió, déjalos vacíos.', 'Ponle al tema un nombre corto y bonito.'],
  restricciones: ['Responde SOLO el JSON, sin texto antes ni después.', 'Cada color es #RRGGBB (seis dígitos hexadecimales). Nada de rgb(), nombres de colores ni transparencias.', 'letra, forma y detalle: solo de las listas del contexto.', 'Nunca CSS, HTML, enlaces ni código.', 'nombre: máximo 24 letras; cap: máximo 40; nota: máximo 140.', 'Nada de datos de otras personas ni marcas.'],
  formato_de_respuesta: { nombre: 'texto', fondo: '#RRGGBB', tinta: '#RRGGBB', suave: '#RRGGBB', acento: '#RRGGBB', acentoTexto: '#RRGGBB', tarjeta: '#RRGGBB', borde: '#RRGGBB', letra: 'valky|cormorant|montserrat|sistema', forma: 'suave|recta', detalle: 'ninguno|pespunte|led', cap: 'texto o vacío', nota: 'texto o vacío' }
});
function poEstiloJson_(r) { var m = String(r || '').match(/\{[\s\S]*\}/); if (!m) return null; try { return JSON.parse(m[0]); } catch (e) { return null; } }
function poEstiloDisenar_(email, modulo, b) {
  var texto = String(b.texto || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);
  if (texto.length < 3) return { ok: false, error: 'Cuéntale a Alma cómo lo quieres ver.' };
  var hoy = Utilities.formatDate(new Date(), 'Europe/Madrid', 'yyyy-MM-dd');
  /* El límite se cuenta ANTES de llamar al modelo (un pedido que falla también cuenta: así nadie lo gasta a reintentos). */
  var n = poEstiloCambiar_(email, function (o) {
    var u = o.uso && o.uso.dia === hoy ? o.uso : { dia: hoy, n: 0 };
    if (u.n >= PO_ESTILO_DIA_) return -1;
    u.n++; o.uso = u; return u.n;
  });
  if (n < 0) return { ok: false, error: 'Hoy ya diseñaste ' + PO_ESTILO_DIA_ + ' estilos. Mañana puedes crear más; mientras, elige uno de la casa.', quedan: 0 };
  var pedido = JSON.stringify({ oficio: modulo === 'musica' ? 'Música (Jam Studio)' : modulo === 'bodyskills' ? 'Body Skills' : 'Cocina', la_persona_pide: texto });
  var v = null, r = '';
  for (var intento = 0; intento < 2; intento++) {
    try { r = claude_(PO_ESTILO_MODELO_, 700, PO_ESTILO_SYS_, intento ? pedido + '\nTu tema anterior no pasó la revisión: ' + v.error + ' Corrígelo y responde solo el JSON.' : pedido, null); } catch (e) { console.error('poEstiloDisenar_: ' + e); r = ''; }
    if (!String(r || '').trim()) return { ok: false, error: 'No pude diseñarlo ahora. Prueba otra vez en un rato.', quedan: PO_ESTILO_DIA_ - n };
    v = poTemaValidar_(poEstiloJson_(r));
    if (v.ok) break;
  }
  if (!v.ok) return { ok: false, error: 'Alma no logró un estilo que se lea bien. Prueba con otras palabras.', quedan: PO_ESTILO_DIA_ - n };
  var g = poEstiloGuardar_(email, modulo, { estilo: { tema: v.tema } });
  return Object.assign(g, { quedan: PO_ESTILO_DIA_ - n });
}
function poEstiloApi_(email, b) {
  if (PO_ESTILO_MODULOS_.indexOf(b.modulo) < 0) return { ok: false, error: 'Ese oficio todavía no tiene perfil.' };
  if (b.que === 'estilo') return poEstiloGuardar_(email, b.modulo, b);
  return poEstiloDisenar_(email, b.modulo, b);
}

function poNombre_(ses) { return String((ses && ses.nombre) || '').trim().split(/\s+/)[0].slice(0, 30); }
function poCocina_(email, ses) {
  var hecho = cmiHecho_(email), logros = logrosLeer_(email), deCocina = logros.filter(function (x) { return x.modulo === 'cocina'; });
  var tengo = {}; deCocina.forEach(function (x) { tengo[x.clave] = 1; });
  var herr = cmiListar_(email).map(function (h) { h.usada = !!tengo['herr-usada:' + h.tipo]; return h; });
  var recetas = Object.keys(hecho.recetas).map(function (k) { return { id: k, veces: Number(hecho.recetas[k]) || 0 }; })
    .sort(function (a, b) { return b.veces - a.veces; }).slice(0, 40);
  var est = poEstiloDe_(email, 'cocina');
  var tecnicas = Object.keys(CMI_TECNICAS_).map(function (k) { return { id: k, nombre: CMI_TECNICAS_[k], aprendida: !!tengo['tecnica:' + k] }; });
  return { ok: true, modulo: 'cocina', nombre: poNombre_(ses), nivel: cmiNivel_(email, hecho, logros), herramientas: herr, recetas: recetas, tecnicas: tecnicas,
    videos: hecho.videos, logros: deCocina, tipos: cmiTiposPublicos_(), estilo: est.estilo, tema_propio: est.tema_propio };
}
function poMusica_(email, ses, b) {
  var nuevos = [], ganados = Array.isArray(b.ganados) ? b.ganados.slice(0, PO_MUSICA_MAX_) : [];
  if (ganados.length) {
    var soltar = typeof candadoTomar_ === 'function' ? candadoTomar_(10000, { lanzar: true }) : function () {};
    try {
      ganados.forEach(function (g) {
        if (!g || !PO_MUSICA_CLAVE_.test(String(g.clave || ''))) return;
        var x = logroOtorgar_(email, { modulo: 'musica', clave: g.clave, titulo: g.titulo, texto: g.texto, icono: g.icono, puntos: Math.min(PO_MUSICA_PUNTOS_, Number(g.puntos) || 0) });
        if (x) nuevos.push(x);
      });
    } finally { soltar(); }
  }
  var est = poEstiloDe_(email, 'musica');
  return { ok: true, modulo: 'musica', nombre: poNombre_(ses), logros: logrosLeer_(email).filter(function (x) { return x.modulo === 'musica'; }), nuevos: nuevos, estilo: est.estilo, tema_propio: est.tema_propio };
}
function perfilOficioApi_(ses, b) {
  var email = logrosQuien_(ses); if (!email) return { ok: false, error: 'session' };
  b = b || {};
  if (b.que === 'estilo' || b.que === 'estilo_disenar') return poEstiloApi_(email, b);
  if (b.modulo === 'cocina') return poCocina_(email, ses);
  if (b.modulo === 'musica') return poMusica_(email, ses, b);
  return { ok: false, error: 'Ese oficio todavía no tiene perfil.' };
}

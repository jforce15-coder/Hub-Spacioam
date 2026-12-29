/* ═══ PEDIDOS EN ÓRBITA (#509 T3, Juan 13-nov-2026) ══════════════════════════════════════════════════════════════
   Lo que Alma sigue trabajando para quien pregunta, para dibujarlo en el inicio de la app como anillos que orbitan la
   roca (alma/inicio.html, «Pedidos en órbita»). Una sola acción liviana con sesión de administrador: `pedidosOrbita`.
   De dónde sale cada pedido:
   · segundo plano del agente (órbita cercana, «rapido»): lo que la llamada o el Modo calle dejaron trabajando
     (vozSeguirGuardar_ en retomar.js) y lo que se pidió en segundo plano (vozSecEncolar_ en voz.js). Se anota aquí al
     empezar, el paso cambia con cada herramienta (orbitaPaso_, desde el bucle de agente.js) y se cierra al terminar
     (vozSecProcesar_ y vozSeguirPronto). Vive en la caché del script, por persona.
   · desarrollo (órbita lejana, «largo»): los pedidos a Claude del administrador principal que siguen en trabajo
     (microproyectos.js) y los que Alma escaló y une y entrega sola (escalar.js). Llevan un PR y tardan horas.
   Rápido o largo lo decide la FUENTE, en un solo lugar (ORBITA_TIPO_), nunca un cálculo de tiempo ni un porcentaje.
   Estados: en_curso · listo · fallo. Lo terminado se queda ORBITA_FIN_MS_ (10 min) para que la app muestre el check.
   Nunca devuelve el pedido completo, teléfonos, correos, enlaces ni códigos: solo un nombre corto ya limpio.
   Explicar (Juan, 14-nov-2026, #539): al tocar un anillo o preguntar por él, Alma cuenta qué pasó, qué se hizo y en qué
   estado va. Para eso cada pedido guarda aquí, solo del lado del Hub, lo que pidió (corto), los pasos que dio y cómo
   terminó; la herramienta `pedidos_en_orbita` (agente.js) lo lee con orbitaExplicar_. Nada de eso va a la app.
   El nombre (Juan, 14-nov-2026): un título de 2 o 3 palabras que resume el pedido («Pagos de Amalfi»), no el arranque
   del texto. Lo escribe el modelo rápido una vez por pedido (orbitaTitulo_, guardado 6 h en la caché); si no responde,
   las primeras 3 palabras del pedido.
   Un solo nombre y su id (#583 T1, Juan 16-nov-2026): el anillo, el microproyecto y el tema se llaman igual (el título del
   modelo se guarda una vez en el microproyecto y su tema, orbitaNombreGuardar_). Al tocar un anillo (o su notificación) la
   app manda su id: orbitaTurno_ fija su tema (orbitaTema_: «mp…» microproyecto → tema; «es…» escalado → microproyecto →
   tema; «ob…» el tema que se guardó al empezar; «tm…» el tema) y le da a Alma su estado ya cargado (orbitaContexto_), sin
   herramientas. Una pregunta de estado escrita o dicha («¿cómo va X?») la contesta Alma con sus datos y no va a Claude
   (orbitaEstadoPregunta_). */

var ORBITA_TIPO_ = { segundo_plano: 'rapido', desarrollo: 'largo' };
/* ── El camino de un pedido en las órbitas (Juan, 18-dic-2026: «la órbita debería de pasar en la primera órbita mientras
   está procesando, luego pasa a la segunda órbita y ya cuando ya se está ejecutando debería de pasar con los 4
   fantásticos… se mira cómo los 4 fantásticos lo reciben y se ponen a trabajar»). Cada pedido trae su FASE, sacada de su
   estado real (nunca de un reloj):
     · procesando → órbita 1 (la cercana): Alma lo trabaja en segundo plano, o el Coordinador de Los 4 todavía lo lee y
       arma el plan (el pedido sin plan, o con un plan sin partes);
     · plan → órbita 2 (la lejana): el plan ya está y sus partes esperan a que alguien las tome (cuatroPlanPoner_); un
       pedido a Claude en desarrollo también va aquí (ya tiene su plan y su PR);
     · los4 → se entrega a Los 4: alguna parte del plan ya está tomada o hecha (el pedido está en ejecución). La app lo
       saca de la órbita con la entrega (alma/inicio.html, entregar) y desde ahí lo muestran Los 4 en la isla.
   Lo que la app ve pasar muy rápido (la parte se toma en el mismo turno en que nace el plan) lo recorre igual, fase por
   fase y con su pausa mínima, para que el camino se vea; nunca inventa una fase que no pasó.
   Decisión 128 (docs/decisiones/128-camino-del-pedido-en-las-orbitas.md) */
var ORBITA_FASES_ = ['procesando', 'plan', 'los4'];
var ORBITA_FASE_TIPO_ = { procesando: 'rapido', plan: 'largo', los4: 'largo' };
var ORBITA_FASE_PASO_ = { procesando: 'Armando el plan', plan: 'Plan listo', los4: 'Con Los 4' };
var ORBITA_CUATRO_MS_ = 24 * 3600000;
/* La fase de un pedido de Los 4 (cuatro.js: estado, plan y sus partes). '' si ya no está en curso o lo apartaron. */
function orbitaFaseCuatro_(p) {
  if (!p || p.estado !== 'en_curso' || p.aparte) return '';
  var partes = p.plan && Array.isArray(p.plan.partes) ? p.plan.partes : [];
  if (partes.some(function (x) { return x && (x.estado === 'tomada' || x.estado === 'hecha' || x.estado === 'trabada'); })) return 'los4';
  return partes.length ? 'plan' : 'procesando';
}
/* Los pedidos de Los 4 en curso del administrador principal (Los 4 son solo suyos), con su fase. Solo lee: sin candado. */
function orbitaCuatro_(adm) {
  if (!adm || typeof cuatroLeer_ !== 'function' || typeof esAdminPrincipal_ !== 'function' || !esAdminPrincipal_(adm)) return [];
  var e = null; try { e = cuatroLeer_(CUATRO_PROP_); } catch (x) { return []; }
  var ahora = Date.now(), out = [];
  (e && e.pedidos || []).forEach(function (p) {
    var f = orbitaFaseCuatro_(p); if (!f || ahora - (Number(p.creado) || 0) > ORBITA_CUATRO_MS_) return;
    out.push({ id: String(p.id), nombre: '', texto: String(p.objetivo || ''), paso: ORBITA_FASE_PASO_[f], fuente: 'cuatro', fase: f, estado: 'en_curso', desde: Number(p.creado) || 0 });
  });
  return out;
}
/* La fase de cualquier pedido de la lista: la suya (Los 4) o la de su fuente (segundo plano procesa; desarrollo ya planeó). */
function orbitaFase_(x) { return x.fase || (x.fuente === 'desarrollo' ? 'plan' : 'procesando'); }
var ORBITA_FIN_MS_ = 10 * 60000;
/* Una ejecución de Apps Script se corta a los 6 min: un segundo plano «en curso» de hace más de 15 min ya no corre. */
var ORBITA_VIVO_MS_ = 15 * 60000;
/* Un pedido a Claude «en trabajo» sin noticias en 24 h ya no se dibuja (sigue en Pendientes). */
var ORBITA_DESARROLLO_MS_ = 24 * 3600000;
var ORBITA_MAX_ = 8;
/* Lo terminado se puede explicar hasta 6 h después (la caché dura eso); desarrollo, lo de las últimas 24 h. */
var ORBITA_EXPLICA_MS_ = 6 * 3600000;
/* Mientras corre un segundo plano: { email, ids } (el paso de cada herramienta va a esos pedidos). */
var ORBITA_ACTUAL_ = null;
/* El paso, por la herramienta que Alma está usando. El primero que coincide gana; sin coincidencia, «Actualizando». */
var ORBITA_PASOS_ = [
  [/evento|agendar|agenda/, 'Agendando'],
  [/^(buscar|ver|leer|tareas|promesas|propuestas|mensajes_programados|programados|cancelaciones|vigilancias|proyectos|ruta|calcular|reporte|memoria|grow_proyectos|grow_fotos|pedidos_en_orbita)/, 'Revisando'],
  [/^(enviar|escribir|mensaje|responder|programar_mensaje|encargar|pedir_a_agente)/, 'Redactando']
];

function orbitaClave_(email) {
  return 'orbita_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(email || '').toLowerCase())).slice(0, 16);
}
/* todo = true: también lo terminado de las últimas horas (para explicarlo; orbitaCambiar_ lo conserva). */
function orbitaLeer_(email, todo) {
  var l = []; try { l = JSON.parse(CacheService.getScriptCache().get(orbitaClave_(email)) || '[]'); } catch (e) { l = []; }
  var ahora = Date.now(), fin = todo ? ORBITA_EXPLICA_MS_ : ORBITA_FIN_MS_;
  return (Array.isArray(l) ? l : []).filter(function (x) {
    return x && x.id && (x.estado === 'en_curso' ? ahora - x.desde < (todo ? ORBITA_EXPLICA_MS_ : ORBITA_VIVO_MS_) : ahora - (x.fin || 0) < fin);
  });
}
/* Cosmético: si el candado está ocupado, no se espera (la llamada y el segundo plano no se frenan por un anillo). Es el
   de las colas de la llamada (vozColaLock_, retomar.js), no el del script: ese lo tiene procesarCola toda su pasada. */
function orbitaCambiar_(email, fn) {
  if (!email) return null;
  var soltar = candadoTomar_(3000, { usuario: true }); if (!soltar) { console.error('orbita: candado ocupado'); return null; }
  try {
    var l = orbitaLeer_(email, true), r = fn(l);
    CacheService.getScriptCache().put(orbitaClave_(email), JSON.stringify(l.slice(-12)), 21600);
    return r;
  } catch (e) { console.error('orbitaCambiar_: ' + e); return null; } finally { soltar(); }
}
/* Empieza un pedido de segundo plano. Devuelve su id ('' si no se pudo anotar). id: el que ya se guardó con el pedido. */
function orbitaId_() { return 'ob' + Date.now().toString(36) + Math.floor(Math.random() * 1e4); }
function orbitaEmpieza_(email, pedido, fuente, paso, id, tema, canal) {
  id = id || orbitaId_();
  var ok = orbitaCambiar_(email, function (l) {
    var x = { id: id, nombre: orbitaNombre_(pedido), texto: orbitaLimpio_(pedido).slice(0, 600), paso: String(paso || ''), fuente: fuente || 'segundo_plano', estado: 'en_curso', desde: Date.now(),
      pedido: String(pedido || '').slice(0, 1500), pasos: [] };   // entero: con él se sabe si un pedido repetido trae algo nuevo (complementos.js)
    if (tema) x.tema = String(tema);   // su tema (temas.js): al tocar el anillo, el mensaje va ahí
    if (canal) x.canal = String(canal);   // de dónde lo pidió (complementos.js)
    l.push(x);
    return true;
  });
  if (ok) { try { abrePedido_(email, id); } catch (e) { console.error('abrePedido_: ' + e); } }   // uno de sus pedidos recientes (almaabre.js)
  return ok ? id : '';
}
/* La herramienta que Alma va a usar ahora (agente.js): solo escribe si el paso cambió. */
function orbitaPaso_(herramienta) {
  var a = ORBITA_ACTUAL_; if (!a || !a.email || !(a.ids || []).length) return;
  var n = String(herramienta || ''), paso = 'Actualizando';
  for (var i = 0; i < ORBITA_PASOS_.length; i++) if (ORBITA_PASOS_[i][0].test(n)) { paso = ORBITA_PASOS_[i][1]; break; }
  if (a.paso === paso) return;
  a.paso = paso;
  var ok = orbitaCambiar_(a.email, function (l) { l.forEach(function (x) {
    if (a.ids.indexOf(x.id) < 0 || x.estado !== 'en_curso') return;
    orbitaLineaSacar_(x);
    x.paso = paso; x.pasos = (x.pasos || []).filter(function (p) { return p !== paso; }).concat([paso]).slice(-6);   // para explicar qué hizo
  }); return true; });
  if (ok) orbitaLineaSuelta_(a.ids);
}
/* Lo que acaba de hacer, con su hora y a quién (pasosAnota_, pasosresumen.js): la línea de tiempo de Lo que pienso. Se junta en
   ORBITA_LINEA_, por pedido (ORBITA_ACTUAL_ ya es null cuando orbitaTermina_ corre: voz.js, retomar.js), y se guarda en la escritura que ya hacen orbitaPaso_ (la herramienta que sigue) y orbitaTermina_: ni un candado
   más por herramienta. Decisión 147 (docs/decisiones/147-el-resumen-de-pasos.md) */
var ORBITA_LINEA_ = {};
function orbitaLinea_(pasos) { var a = ORBITA_ACTUAL_; if (a) (a.ids || []).forEach(function (id) { ORBITA_LINEA_[id] = (ORBITA_LINEA_[id] || []).concat(pasos).slice(-6); }); }
function orbitaLineaSacar_(x) { var l = ORBITA_LINEA_[x.id]; if (l && l.length) x.linea = (x.linea || []).concat(l).slice(-6); }
function orbitaLineaSuelta_(ids) { ids.forEach(function (id) { delete ORBITA_LINEA_[id]; }); }
/* Terminó (con o sin falla). r: lo que respondió el agente ({ respuesta, hechas }) para poder explicarlo después. */
function orbitaTermina_(email, ids, fallo, r) {
  ids = (ids || []).filter(Boolean); if (!ids.length) return;
  r = r || {};
  var hechas = (r.hechas || []).map(function (h) { return String(h && h.resumen || '').slice(0, 140) + (h && h.error ? ' (no salió: ' + String(h.error).slice(0, 80) + ')' : ''); }).filter(Boolean).slice(0, 8);
  orbitaCambiar_(email, function (l) {
    l.forEach(function (x) {
      if (ids.indexOf(x.id) < 0) return;
      orbitaLineaSacar_(x);
      x.estado = fallo ? 'fallo' : 'listo'; x.fin = Date.now(); x.paso = fallo ? 'No se pudo' : 'Listo';
      if (r.respuesta) x.resultado = String(r.respuesta).slice(0, 700);
      if (hechas.length) x.hechas = hechas;
      if (fallo) x.motivo = String(fallo).slice(0, 200);
    });
  });
  orbitaLineaSuelta_(ids);
}

/* ── Nombre corto, sin datos sensibles ── */
function orbitaLimpio_(t) {
  return String(t || '')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, ' ')
    .replace(/\b(c[oó]digo|pin|clave|contraseña)\s*(de acceso)?\s*:?\s*\d+/gi, '$1')
    .replace(/\+?\d[\d\s().-]{6,}\d/g, ' ')   // teléfonos y números largos (5 o más cifras seguidas o con espacios)
    .replace(/\b\d{5,}\b/g, ' ')
    .replace(/\s+/g, ' ').trim();
}
var ORBITA_SOBRA_ = /^(alma|oye|hola|por favor|porfa|me puedes|puedes|podr[ií]as|quiero que|necesito que|ay[uú]dame a|me ayudas a|tambi[eé]n|y)\b[\s,:]*/i;
var ORBITA_COLA_ = /\s+(de|del|la|las|el|los|a|al|en|y|o|con|para|por|que|un|una|su|sus|mi|mis)$/i;
function orbitaNombre_(pedido) {
  var t = orbitaLimpio_(String(pedido || '').replace(/^\[[^\]]*\]\s*/, '').replace(/[«»"“”*_#>`]/g, ''));
  /* Encargos que vuelven (agente.js): «Terminé la llamada con …» no es un nombre. */
  if (/^termin[eé] la (llamada|conversaci[oó]n)/i.test(t)) return 'Lo que sigue del encargo';
  if (/^me pediste varias cosas/i.test(t)) return 'Varios pedidos';
  for (var k = 0; k < 4 && ORBITA_SOBRA_.test(t); k++) t = t.replace(ORBITA_SOBRA_, '');
  t = t.split(/[.?!\n]|,\s/)[0].trim();
  var p = t.split(/\s+/).slice(0, 5).join(' ');
  if (p.length > 34) p = p.slice(0, 34).replace(/\s+\S*$/, '');
  while (ORBITA_COLA_.test(p)) p = p.replace(ORBITA_COLA_, '');
  p = p.replace(/[,;:\-–—]+$/, '').trim();
  return p ? p.charAt(0).toUpperCase() + p.slice(1) : 'Pedido en curso';
}

/* ── Título de 2 o 3 palabras (Juan, 14-nov-2026): un superresumen que se reconoce de un vistazo ── */
var ORBITA_TITULO_MAX_ = 3;          // títulos nuevos por consulta (cada uno ~1 s); el resto sale en la siguiente (15 s)
var ORBITA_TITULO_SYS_ = 'Escribe un título de 2 o 3 palabras, en español, que resuma este pedido para reconocerlo de un vistazo ' +
  '(como la etiqueta de una carpeta). Di de qué trata, no cómo empieza. Sin verbos de cortesía ni «Alma». Sin nombres de ' +
  'personas, teléfonos, correos, códigos ni números de reserva. Ejemplos: «Pagos de Amalfi», «Aviso a limpieza», ' +
  '«Títulos en órbita», «Reporte de ocupación». Responde solo el título, sin comillas ni punto final.';
/* Lo que se muestra si el modelo no está: las primeras 3 palabras del nombre de siempre. */
function orbitaCorto_(nombre) {
  var p = String(nombre || '').split(/\s+/).slice(0, ORBITA_TITULO_MAX_).join(' ');
  while (ORBITA_COLA_.test(p)) p = p.replace(ORBITA_COLA_, '');
  return p.replace(/[,;:\-–—]+$/, '').trim() || 'Pedido en curso';
}
/* Limpia lo que respondió el modelo; '' si no es un título de 1 a 3 palabras. */
function orbitaTituloLimpio_(t) {
  t = orbitaLimpio_(String(t || '').split('\n')[0].replace(/^t[ií]tulo\s*:\s*/i, '').replace(/[«»"“”*_#`.]/g, '')).trim();
  var n = t ? t.split(/\s+/).length : 0;
  if (!n || n > ORBITA_TITULO_MAX_ || t.length > 32) return '';
  return t.charAt(0).toUpperCase() + t.slice(1);
}
/* presupuesto: { n } cuántos títulos nuevos puede pedir todavía esta consulta. info: { modelo } true si el título es del
   modelo (se guarda como el nombre del microproyecto y su tema); el respaldo se guarda con «~» delante. */
function orbitaTitulo_(texto, nombre, presupuesto, info) {
  var base = orbitaLimpio_(texto || nombre).slice(0, 600), respaldo = orbitaCorto_(nombre || orbitaNombre_(texto));
  if (!base) return respaldo;
  var c = CacheService.getScriptCache(), k = 'orbt_' + orbitaClave_(base).slice(7), ya = c.get(k);
  if (ya) { if (ya.charAt(0) === '~') return ya.slice(1) || respaldo; if (info) info.modelo = true; return ya; }
  if (!presupuesto || presupuesto.n <= 0 || typeof claude_ !== 'function') return respaldo;
  presupuesto.n--;
  var t = '';
  try { t = orbitaTituloLimpio_(claude_(CFG.MODELO_CLASIFICADOR, 20, ORBITA_TITULO_SYS_, 'PEDIDO:\n' + base, 0)); } catch (e) { console.error('orbitaTitulo_: ' + e); }
  try { c.put(k, t || '~' + respaldo, t ? 21600 : 600); } catch (e) {}   // si falló, se reintenta en 10 min
  if (t && info) info.modelo = true;
  return t || respaldo;
}

/* ── Desarrollo: pedidos a Claude del principal (microproyectos) y lo que Alma escaló (escalar.js) ── */
var ORBITA_ESCALAR_PASO_ = { pedido: 'En desarrollo', por_unir: 'Uniendo', publicando: 'Publicando', publicado: 'Entregando', entregando: 'Entregando', entregada: 'Entregado' };
/* largo = true (para explicar): lo terminado de las últimas 24 h, sin caché y con su detalle (det). */
function orbitaDesarrollo_(adm, largo) {
  if (!adm || !esAdminPrincipal_(adm)) return [];
  var c = CacheService.getScriptCache(), k = orbitaClave_(adm.email) + '_d', guardado = largo ? null : c.get(k);
  if (guardado) { try { return JSON.parse(guardado); } catch (e) {} }
  var VENTANA = largo ? ORBITA_DESARROLLO_MS_ : ORBITA_FIN_MS_;
  var ahora = Date.now(), email = String(adm.email || '').toLowerCase(), out = [], vistos = {};
  var esc = []; try { esc = escalarEntregas_(); } catch (e) { console.error('orbita escalar: ' + e); }
  var micros = []; try { micros = microFilas_(); } catch (e) { console.error('orbita micro: ' + e); }
  esc.forEach(function (e) {
    if (String(e.email || '').toLowerCase() !== email) return;
    if (e.estado === 'descartada') { if (e.micro) vistos[e.micro] = 1; return; }   // Juan lo cerró (piensaCerrar_, piensa.js)
    var estado = /^(fallo|no_unida|fallo_pub)$/.test(e.estado) ? 'fallo' : e.estado === 'entregada' ? 'listo' : 'en_curso';
    var fin = Number(e.fin || 0);
    if (estado !== 'en_curso' && ahora - fin >= VENTANA) { if (e.micro) vistos[e.micro] = 1; return; }
    if (e.micro) vistos[e.micro] = 1;
    var oe = { id: 'es' + String(e.id || e.micro).replace(/\W/g, ''), mid: String(e.micro || ''), nombre: e.nombre, texto: String(e.para_entregar || ''), paso: estado === 'fallo' ? 'No se pudo' : ORBITA_ESCALAR_PASO_[e.estado] || 'En desarrollo',
      fuente: 'desarrollo', estado: estado, desde: Number(e.t || ahora), fin: estado === 'en_curso' ? 0 : fin };
    if (largo) oe.det = { como: 'Alma lo escaló a Claude y lo une y entrega sola', pedido: String(e.para_entregar || '').slice(0, 400), etapa: String(e.estado || ''),
      prs: (e.prs || []).slice(0, 3), unidos: (e.unidos || []).slice(0, 3), micro: e.micro ? microResumen_(e.micro, micros) : null, hablaron: orbitaHablaron_(e.micro, micros) };
    out.push(oe);
  });
  micros.forEach(function (m) {
    var pedido = ((m.ajustes || []).filter(function (a) { return a.de === 'juan'; })[0] || {}).texto || '';
    if (vistos[m.id] || String(m.quien || '').toLowerCase() !== email) return;
    var act = Number(m.actualizado) || 0, est = String(m.estado || '');
    if (est === MICRO_ESTADOS_.trabajo) {
      if (ahora - act < ORBITA_DESARROLLO_MS_) out.push({ id: 'mp' + String(m.id).replace(/\W/g, ''), mid: String(m.id), nombre: m.nombre, texto: pedido, paso: 'En desarrollo', fuente: 'desarrollo', estado: 'en_curso', desde: Number(m.creado) || act, fin: 0,
        det: largo ? { como: 'Pedido a Claude', micro: microResumen_(m.id, micros), hablaron: orbitaHablaron_(m.id, micros) } : undefined });
      return;
    }
    /* Recién terminado: lo último es una respuesta de Claude (listo para unir, pregunta o consulta contestada) de los
       últimos 10 min. Un «cerrado» a mano o un «unido» no es un resultado nuevo. */
    var ult = (m.ajustes || [])[(m.ajustes || []).length - 1], fin = ult && ult.de === 'claude' ? Number(ult.ts) || 0 : 0;
    if (est === MICRO_ESTADOS_.cerrado) return;   // cerrado a mano (o por Juan en Lo que pienso): ya no es un resultado
    if (!fin || ahora - fin >= VENTANA || (est === MICRO_ESTADOS_.unido && !largo)) return;
    var paso = est === MICRO_ESTADOS_.listo ? 'Listo para unir' : est === MICRO_ESTADOS_.pregunta ? 'Te pregunta algo' : est === MICRO_ESTADOS_.unido ? 'Unido' : 'Listo';
    out.push({ id: 'mp' + String(m.id).replace(/\W/g, ''), mid: String(m.id), nombre: m.nombre, texto: pedido, paso: paso, fuente: 'desarrollo', estado: 'listo', desde: Number(m.creado) || fin, fin: fin,
      det: largo ? { como: 'Pedido a Claude', micro: microResumen_(m.id, micros), hablaron: orbitaHablaron_(m.id, micros) } : undefined });
  });
  if (!largo) try { c.put(k, JSON.stringify(out), 60); } catch (e) {}
  return out;
}
/* Un microproyecto contado corto: lo que pidió Juan, lo último que respondió Claude, su estado y su PR. */
function microResumen_(id, micros) {
  var m = (micros || []).filter(function (x) { return String(x.id) === String(id); })[0]; if (!m) return null;
  var aj = m.ajustes || [], deJuan = aj.filter(function (a) { return a.de !== 'claude'; }), deClaude = aj.filter(function (a) { return a.de === 'claude'; });
  return { estado: String(m.estado || ''), pidio: String((deJuan[0] || {}).texto || '').slice(0, 400), ultimo_ajuste: deJuan.length > 1 ? String(deJuan[deJuan.length - 1].texto || '').slice(0, 300) : '',
    claude_respondio: String((deClaude[deClaude.length - 1] || {}).texto || '').slice(0, 900), pregunta: m.estado === MICRO_ESTADOS_.pregunta ? String(m.ultima_pregunta || '').slice(0, 500) : '',
    pr: String(m.pr || ''), issue: String(m.issue || '') };
}

/* Quién habló después del pedido y cuándo (sin el texto), para el resumen de pasos (pasosDePedido_, pasosresumen.js). Va en
   el detalle y no en microResumen_: Alma no lo necesita y le sumaría texto a su herramienta. */
function orbitaHablaron_(id, micros) {
  var m = (micros || []).filter(function (x) { return String(x.id) === String(id); })[0];
  return m ? (m.ajustes || []).slice(1).slice(-8).map(function (a) { return { de: a.de === 'claude' ? 'claude' : 'juan', ts: Number(a.ts) || 0 }; }) : [];
}

/* ── Explicar un pedido en órbita (herramienta pedidos_en_orbita, agente.js) ──
   buscar: el nombre que se ve en el anillo (o parte), o vacío para todos. Devuelve, por pedido, qué pasó (lo que pidió),
   qué se hizo (los pasos y lo que quedó hecho), en qué estado va y qué falta. Es solo para Alma: nunca va a la app. */
var ORBITA_ESTADO_TXT_ = { en_curso: 'en curso', listo: 'terminado', fallo: 'no se pudo' };
function orbitaExplicar_(adm, buscar) {
  if (!adm || !adm.email) return { ok: false, error: 'usuario' };
  var hora = function (t) { return t ? Utilities.formatDate(new Date(Number(t)), CFG.TZ, 'd MMM HH:mm') : ''; };
  var n = function (t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); };
  var todos = orbitaLeer_(adm.email, true).concat(orbitaDesarrollo_(adm, true)).sort(function (a, b) { return (b.desde || 0) - (a.desde || 0); });
  var q = n(buscar), elegidos = todos;
  if (q) {
    var pal = q.split(' ').filter(function (p) { return p.length > 2; });
    /* #583: el microproyecto guarda lo que pidió en x.texto y det.micro.pidio (no en x.pedido). */
    var nota = function (x) { var d = x.det || {}, t = n(x.nombre) + ' ' + n(x.pedido || d.pedido || '') + ' ' + n(x.texto || '') + ' ' + n((d.micro && d.micro.pidio) || ''); if (n(x.nombre) === q || String(x.id) === String(buscar)) return 99; return pal.filter(function (p) { return t.indexOf(p) >= 0; }).length; };
    var mejor = Math.max.apply(null, [0].concat(todos.map(nota)));
    elegidos = mejor ? todos.filter(function (x) { return nota(x) === mejor; }) : [];
  }
  var lista = elegidos.slice(0, 5).map(function (x) {
    var falta = x.estado === 'fallo' ? 'Decidir si se intenta de nuevo' : x.estado === 'en_curso' ? 'Nada: Alma sigue trabajando y avisa al terminar' : 'Nada';
    var o = { id: String(x.id), nombre: x.nombre, tipo: ORBITA_TIPO_[x.fuente] === 'largo' ? 'desarrollo (lleva un cambio con PR; tarda horas)' : 'segundo plano (Alma lo trabaja por detrás)',
      estado: ORBITA_ESTADO_TXT_[x.estado] || x.estado, paso: x.paso || '', empezo: hora(x.desde), termino: x.estado === 'en_curso' ? '' : hora(x.fin) };
    if (x.pedido) o.que_pidio = x.pedido;
    if ((x.pasos || []).length) o.pasos_que_dio = x.pasos;
    if ((x.hechas || []).length) o.lo_que_hizo = x.hechas;
    if (x.resultado) o.lo_que_respondio = x.resultado;
    if (x.motivo) o.por_que_fallo = x.motivo;
    var d = x.det;
    if (d) {
      o.como = d.como;
      if (d.pedido) o.que_pidio = d.pedido;
      if (d.etapa) o.etapa = ORBITA_ESCALAR_PASO_[d.etapa] || d.etapa;
      if (d.micro) { o.claude = d.micro; if (!o.que_pidio && d.micro.pidio) o.que_pidio = d.micro.pidio; }
      if ((d.prs || []).length) o.prs = d.prs;
      var est = d.micro ? d.micro.estado : '';
      falta = x.estado === 'fallo' ? 'Revisar por qué no se pudo (Centro de mando)'
        : est === MICRO_ESTADOS_.pregunta ? 'Que Juan conteste la pregunta de Claude'
        : est === MICRO_ESTADOS_.listo && !/^(por_unir|publicando|publicado|entregando)$/.test(d.etapa || '') ? 'Que Juan lo una (Centro de mando, Unir)'
        : x.estado === 'en_curso' ? 'Nada de Juan por ahora: sigue en desarrollo' : 'Nada';
    }
    if (x.fuente !== 'desarrollo' && x.estado === 'en_curso' && Date.now() - (x.desde || 0) >= ORBITA_VIVO_MS_) {   // Apps Script lo cortó: ya no corre
      o.estado = 'se quedó a medias'; falta = 'Pedírmelo de nuevo';
    }
    o.que_falta = falta;
    return o;
  });
  return { ok: true, pedidos: lista, nota: !lista.length ? (q ? 'No encontré un pedido en órbita con ese nombre; estos son los de hoy: ' + todos.slice(0, 6).map(function (x) { return x.nombre; }).join(' · ') : 'No hay pedidos en órbita ahora.') :
    'Explícale en palabras simples, en este orden: qué pasó (lo que pidió), qué se hizo y en qué estado va (y qué falta, si falta algo). Sin enlaces ni nombres de archivos en voz.' };
}

/* ── La lista para la app ── */
function orbitaLista_(adm) {
  if (!adm || !adm.email) return [];
  var l = orbitaLeer_(adm.email).concat(orbitaDesarrollo_(adm), orbitaCuatro_(adm));
  var orden = { en_curso: 0, fallo: 1, listo: 2 }, presupuesto = { n: ORBITA_TITULO_MAX_ };
  return l.sort(function (a, b) { return (orden[a.estado] - orden[b.estado]) || (b.desde - a.desde); }).slice(0, ORBITA_MAX_).map(function (x) {
    var info = {}, nombre = orbitaLimpio_(orbitaTitulo_(x.texto, x.nombre, presupuesto, info)).slice(0, 32) || 'Pedido en curso';
    if (info.modelo && (x.mid || x.tema)) orbitaNombreGuardar_(adm, x, nombre);   // un solo nombre: el del anillo (#583)
    var fase = orbitaFase_(x);
    var o = { id: String(x.id), nombre: nombre, paso: orbitaLimpio_(x.paso).slice(0, 24),
      tipo: ORBITA_FASE_TIPO_[fase] || ORBITA_TIPO_[x.fuente] || 'rapido', fase: fase, estado: x.estado, desde: Number(x.desde) || 0 };
    if (x.estado !== 'en_curso') o.fin = Number(x.fin) || 0;
    return o;
  });
}
/* Acción `pedidosOrbita` (Código.js): solo administradores, solo lo suyo. */
function orbitaApi_(ses) {
  var adm = vozWebAdmin_(ses); if (!adm) return { ok: false, error: 'usuario' };
  return { ok: true, pedidos: orbitaLista_(adm), ahora: Date.now() };
}

/* ── Un solo nombre (#583 T1.2): el título del anillo es el del microproyecto y el de su tema ──
   Una vez por título (6 h en caché): el microproyecto toma el nombre del anillo y su tema también, si es suyo (tipo u origen
   micro) o su título no se lee bien o era el nombre viejo del microproyecto. Un anillo de segundo plano solo le suma el
   nombre a su tema como otro nombre reconocible (temaAliasSumar_). */
function orbitaNombreGuardar_(adm, x, nombre) {
  if (!adm || !x || !nombre || nombre === x.nombre || typeof temaLegible_ !== 'function' || !temaLegible_(nombre)) return;
  var c = CacheService.getScriptCache(), k = 'orbn_' + orbitaClave_(String(x.id) + '|' + nombre).slice(7);
  if (c.get(k)) return;
  try { c.put(k, '1', 21600); } catch (e) {}
  try {
    if (x.tema) temaAliasSumar_(x.tema, nombre);
    if (!x.mid) return;
    var m = microFilas_().filter(function (y) { return String(y.id) === String(x.mid); })[0]; if (!m) return;
    var viejo = m.nombre;
    if (viejo !== nombre && m.fila) microHoja_().getRange(m.fila, MICRO_CAB_.indexOf('nombre') + 1).setValue(celdaSegura_(nombre));
    if (!m.tema_id) return;
    temaAliasSumar_(m.tema_id, nombre);
    TEMA_MEMO_ = null; var t = temaLeer_(m.tema_id);
    if (t && t.titulo !== nombre && (t.tipo === 'micro' || t.origen === 'micro' || !temaLegible_(t.titulo) || socioNorm_(t.titulo) === socioNorm_(viejo))) { t.titulo = nombre; temaGuardar_(t); }
  } catch (e) { console.error('orbitaNombreGuardar_: ' + e); }
}

/* ── El tema de un anillo (#583 T1.1): «mp…» microproyecto → tema; «es…» escalado → microproyecto → tema; «ob…» el tema
   que se guardó al empezar; «tm…» el tema mismo. Solo lo de quien pregunta. '' si no tiene. Un microproyecto sin tema
   (de antes de los temas) recibe uno con su nombre. ── */
var ORBITA_ID_RE_ = /^(mp|es|ob|tm)[A-Za-z0-9]{2,80}$/;
function orbitaTema_(adm, id) {
  id = String(id || '').trim(); if (!adm || !adm.email || !ORBITA_ID_RE_.test(id)) return '';
  var email = String(adm.email).toLowerCase();
  var suyo = function (tid) { var t = tid ? temaLeer_(tid) : null; return t && String(t.admin).toLowerCase() === email ? t.id : ''; };
  if (/^tm/.test(id)) return suyo(id);
  if (/^ob/.test(id)) { var o = orbitaLeer_(adm.email, true).filter(function (x) { return x.id === id; })[0]; return suyo(o && o.tema); }
  var mid = '';
  if (/^es/.test(id)) {
    var e = escalarEntregas_().filter(function (y) { return 'es' + String(y.id || y.micro).replace(/\W/g, '') === id; })[0];
    if (!e || String(e.email || '').toLowerCase() !== email) return '';
    mid = String(e.micro || ''); if (!mid) return '';
  }
  var m = microFilas_().filter(function (y) { return mid ? String(y.id) === mid : 'mp' + String(y.id).replace(/\W/g, '') === id; })[0];
  if (!m || String(m.quien || '').toLowerCase() !== email) return '';
  var tid = suyo(m.tema_id); if (tid) return tid;
  var t = temaCrear_(adm, { tipo: 'micro', titulo: m.nombre, origen: 'micro', origen_id: m.id });
  if (m.fila) microHoja_().getRange(m.fila, MICRO_CAB_.indexOf('tema_id') + 1).setValue(t.id);
  return t.id;
}
/* El estado de un anillo en JSON corto para la nota del turno: qué pidió, qué se hizo, en qué estado va, PR o issue y qué
   falta. null si no se encuentra. */
/* x: el pedido tal como ya lo dio orbitaExplicar_ (orbitaEstadoPregunta_): así no se vuelve a leer toda la órbita por cada
   uno (guardia 24-nov-2026: una pregunta de estado la leía tres veces mientras Juan esperaba). */
function orbitaContexto_(adm, id, x) {
  id = String(id || '');
  if (/^tm/.test(id)) {
    var t = temaLeer_(orbitaTema_(adm, id)); if (!t) return null;
    return { nombre: t.titulo, estado: t.estado, ultimo_paso: String(t.ultimo_paso || '').slice(0, 200), que_falta: t.espera === 'numero' ? 'Un número' : t.espera === 'alma' ? 'Que Alma le conteste al socio' : t.espera ? 'Tu respuesta' : 'Nada' };   // «alma»: Juan ya respondió al socio (socioresponde.js)
  }
  if (!x || String(x.id) !== id) { var r = orbitaExplicar_(adm, id); x = r && r.ok ? (r.pedidos || []).filter(function (p) { return p.id === id; })[0] : null; }
  if (!x) return null;
  var c = x.claude || {}, hizo = (x.lo_que_hizo || []).join(' · ') || x.lo_que_respondio || c.claude_respondio || (x.pasos_que_dio || []).join(', ');
  var o = { nombre: x.nombre, que_pidio: String(x.que_pidio || c.pidio || '').slice(0, 300), que_se_hizo: String(hizo || 'Nada todavía').slice(0, 500),
    estado: x.estado + (x.etapa ? ' · ' + x.etapa : x.paso && x.paso !== 'Listo' ? ' · ' + x.paso : ''), que_falta: x.que_falta };
  if (c.pregunta) o.pregunta_de_claude = String(c.pregunta).slice(0, 300);
  if (c.pr) o.pr = c.pr; if (c.issue) o.issue = c.issue; if ((x.prs || []).length) o.prs = x.prs;
  if (x.por_que_fallo) o.por_que_fallo = x.por_que_fallo;
  return o;
}
var ORBITA_NOTA_ESTADO_ = 'Es una pregunta de estado: contéstala tú con estos datos en palabras simples (qué pidió, qué se hizo, en qué estado está y qué falta). No es un pedido para Claude ni un cambio.';
/* Tocó un anillo o su notificación (chatEnviar_, chat.js): el tema fijo y el estado en la nota. o.estado: no va a Claude. */
function orbitaTurno_(adm, id) {
  id = String(id || '').trim(); if (!ORBITA_ID_RE_.test(id)) return null;
  var tema = '', ctx = null;
  try { tema = orbitaTema_(adm, id); } catch (e) { console.error('orbitaTema_: ' + e); }
  try { ctx = orbitaContexto_(adm, id); } catch (e) { console.error('orbitaContexto_: ' + e); }
  var nota = ctx ? 'TOCÓ EL ANILLO «' + ctx.nombre + '»: su estado ya está aquí, no lo busques otra vez. ' + ORBITA_NOTA_ESTADO_ + '\nESTADO: ' + JSON.stringify(ctx) : '';
  var o = { orbita: id, estado: true }; if (tema) { o.tema = tema; o.por = 'orbita'; }
  return { o: o, nota: nota };
}
/* «¿Cómo va X?», «¿cómo estamos con X?», «¿qué pasó con X?» (#583 T1.4): una pregunta de estado la contesta Alma con sus
   datos y herramientas de leer (pedidos_en_orbita, cupo_google…); no abre un pedido para Claude. Si X es un anillo, su estado
   va en la nota y su tema queda fijo. null si no es una pregunta de estado (o trae además algo que hacer). */
/* o.sinBuscar (con plazo, opProcesar_ en la calle): solo dice que es una pregunta de estado, sin leer la órbita; la IA la
   busca con sus herramientas si le alcanza el tiempo. */
function orbitaEstadoPregunta_(adm, texto, o0) {
  var t = String(texto || '').trim(); if (!adm || !adm.email || !t || t.length > 240 || !TEMA_ESTADO_RE_.test(t)) return null;
  /* Lo que sigue a la pregunta no pide nada («¿cómo va X? y mándale…» no es solo estado); X puede ser «la reserva». */
  var partes = t.split(/[?.!\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
  if (/^(si|que|a ser)\b/i.test(String(partes[0] || '').replace(TEMA_ESTADO_RE_, '')) || partes.slice(1).some(temaVerbo_)) return null;
  var x = temaNombreCorto_(t, 8, 80), ctxs = [], tema = '';
  if (x && !(o0 && o0.sinBuscar)) {
    var r = null; try { r = orbitaExplicar_(adm, x); } catch (e) { console.error('orbitaEstadoPregunta_: ' + e); }
    (r && r.ok ? r.pedidos || [] : []).slice(0, 2).forEach(function (p) { try { var c = orbitaContexto_(adm, p.id, p); if (c) ctxs.push(c); } catch (e) {} });
    if (r && r.ok && (r.pedidos || []).length === 1) { try { tema = orbitaTema_(adm, r.pedidos[0].id); } catch (e) {} }
  }
  var nota = 'PREGUNTA DE ESTADO' + (x ? ' sobre «' + x + '»' : '') + ': contéstala tú con tus datos y herramientas de leer (p. ej. pedidos_en_orbita o cupo_google). No es un pedido para Claude ni un cambio.' +
    (ctxs.length ? '\nLO QUE YA SÉ: ' + JSON.stringify(ctxs.length === 1 ? ctxs[0] : ctxs) : '');
  var o = { estado: true }; if (tema) { o.tema = tema; o.por = 'nombre'; }
  return { o: o, nota: nota };
}

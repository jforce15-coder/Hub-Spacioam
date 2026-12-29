/* ═══ PLATAFORMA DE PRUEBAS Y REVISADO (Juan, 4-dic-2026: «Plataforma de prototipos A… las pruebas van a quedarse ahí.
   Siempre tenemos que tener hasta arriba las más recientes… las 5 más recientes y después todas las demás clasificadas…
   por tipo» y «una vez que ya se revisaron, así como pasa en Gmail con el correo, tienen que cambiar de color») ═══════
   · Historial de pruebas: TODAS las pruebas de Juan, no solo las que están «por probar». Nada se borra al terminarse: una
     prueba probada, cerrada o elegida se queda (pruebaHistorial_). Salen de dos lugares:
       1. el Registro de proyectos con su guion (pruebaguiada.js): su estado de siempre (pruebaEstadoDe_) o, si ya no está
          viva, «probada» o «cerrada»;
       2. las pruebas visuales que una sesión de Claude subió (pruebavisual.js) y que ningún guion usa: aparecen solas en
          cuanto se suben (la lista de la carpeta se guarda 6 h y prueba_visual_subir la renueva).
     Carga perezosa: la lista trae solo título, tipo, proyecto, fecha, estado y revisado; la página (el banco) se pide al
     abrirla (pruebaDetalle_ y pruebaVisual).
   · Tipo de prueba (docs/GLOSARIO.md), derivado de los datos, sin preguntarle nada a Juan (pruebaTipo_):
       «Elegir diseño» (guion con opciones A · B · C, o un prototipo solo con sus botones A · B · C), «Probar que funciona» (guion con pasos y sin opciones) y
       «Ver en pantalla» (una prueba visual sola, sin guion ni opciones). A la pantalla Pruebas solo llegan las de elegir
       (phEsperaEleccion_, abajo).
   · Revisado: lo que el administrador ya abrió (una prueba, un pendiente, un aviso) se ve en gris, como un correo leído
     en Gmail. Vive aquí, por administrador y por id (hoja ALMA_REVISADO: una fila por administrador con el mapa id → hora),
     para que se vea igual en el iPhone, el iPad y la web; la pantalla guarda una copia rápida. Una prueba que cambió
     después de revisarla (Claudio dejó un arreglo, volvió con otro guion) vuelve a verse nueva. */

/* Dos clases (Juan, 7-dic-2026: «cosas ya implementadas que necesitamos probar como usuario, y prototipos que tenemos que
   implementar. Son dos diferentes»). Juan, 8-dic-2026: «lo que está ya en la plataforma y que solo tenemos que probarlo para
   validar… que eso pase a segundo plano, tal vez minimizado… no quiero que esté como principal». Desde el
   22-dic-2026 la pantalla Pruebas solo trae las de elegir (phEsperaEleccion_); la clase sigue diciendo qué se archiva solo
   (clase app: Ya en la app y Probar que funciona, lo ya hecho) y cómo se ve en Novedades. */
var PH_TIPOS_ = [{ k: 'elegir', n: 'Elegir diseño', clase: 'proto' }, { k: 'ver', n: 'Ver en pantalla', clase: 'proto' }, { k: 'app', n: 'Ya en la app', clase: 'app' }, { k: 'funciona', n: 'Probar que funciona', clase: 'app' }];
function phClaseDe_(tipo) { var t = PH_TIPOS_.filter(function (z) { return z.k === tipo; })[0]; return t ? t.clase : 'proto'; }
var PH_RECIENTES_ = 5;                           // ya no se usa para ordenar (16-dic-2026: arriba va lo Sin revisar); queda en la respuesta para la copia vieja del teléfono
var PH_PV_CLAVE_ = 'ph_pv_lista';                // la lista de la carpeta de pruebas visuales, guardada 6 h (prueba_visual_subir la renueva)
var PH_PV_SEG_ = 21600;
var PH_PV_MAX_ = 200;
/* Rápido (Juan, 7-dic-2026: «está tardando mucho en cargar las pruebas… debería ya estar de hecho precargado. O por lo menos
   una buena parte precargada, tal vez los últimos 10 de cada cosa. Y ya después el resto»). Medido: 6,5 a 11 s por llamada,
   porque cada una leía todo el registro y la carpeta de Drive. Ahora:
   · el historial de cada administrador se guarda 10 min en la caché (pruebaHistorialGuardado_) y vale mientras nada cambió
     después: microGuardar_ marca pc_sucio_dev (pendcache.js) y phPvRenovar_ marca ph_sucio al subir un prototipo;
   · la app pide primero { primeros: 10 }: todo lo Por elegir y las 10 más nuevas de Ya elegiste, con cuántas hay en cada una
     (secciones); el resto llega al abrir un grupo (js/sa-nav.js, prHistCargar). Sin primeros, todas las de elegir. */
var PH_CACHE_SEG_ = 600, PH_SUCIO_ = 'ph_sucio', PH_PRIMEROS_MAX_ = 50;
var PH_ROBOT_ = /Pruebas del robot/i;            // las pruebas simuladas del robot (prueba_simular) no son de Juan
var PH_ESTADO_TX_ = { 'por probar': 'Por probar', revisa: 'Claudio la revisa', pregunta: 'Claudio te preguntó', arreglo: 'Arreglo listo',
  revisado: 'Claudio la revisó', probada: 'Funcionó', cerrada: 'Cerrada', preparando: 'Claudio la prepara', visual: 'Para ver' };

/* El tipo, de lo que trae la prueba: con opciones, elegir; con pasos en la app (en_app, o sin banco ni visual), app; con
   pasos en su banco, funciona; sin guion (solo la página), ver. */
function pruebaTipo_(g) {
  if (!g || typeof g !== 'object') return 'ver';
  if (Array.isArray(g.opciones) && g.opciones.length) return 'elegir';
  if (Array.isArray(g.pasos) && g.pasos.length) return g.en_app || (!g.banco && !g.pasos.some(function (p) { return p && p.visual; })) ? 'app' : 'funciona';
  return 'ver';
}
/* ── EL FILTRO ÚNICO DE LO QUE JUAN VE EN PRUEBAS (Juan, 22-dic-2026: «Solo quiero ver pruebas ABC o de diferentes opciones
   múltiples en donde yo pueda escoger») ── Una prueba le toca elegirla si trae 2 o más opciones, sigue por probar (o es un
   prototipo solo), lo espera a él, no está archivada y no la contestó desde su último guion. Lo usan la pantalla Pruebas y
   Novedades (campo «elige») y pruebas_para_juan (y con él, el Centro de mando). Las demás no se borran: quedan en el Historial de pruebas y las
   prueban los bots. No la vuelvas a escribir en otro lado. Decisión 075 (docs/decisiones/075-para-ti-lo-que-necesito-de-ti.md). */
var PH_OPCIONES_MIN_ = 2;
function phEsperaEleccion_(x) {
  if (!x || !((Number(x.opciones_n) || 0) >= PH_OPCIONES_MIN_) || x.eligio || x.archivada) return false;
  return x.estado === 'visual' || (x.estado === 'por probar' && x.espera === 'Juan');
}
/* Cuántas opciones trae la pregunta más larga del guion (A · B · C → 3). */
function phOpcionesN_(g) { return ((g && g.opciones) || []).reduce(function (n, gr) { return Math.max(n, ((gr && gr.opciones) || []).length); }, 0); }
/* Las letras que un prototipo solo deja elegir: de la A en adelante y sin saltos (la regla de opsDelPrototipo, js/sa-prueba.js). */
function phLetrasN_(botones) { var n = 0; while (n < 6 && botones && botones['ABCDEF'.charAt(n)]) n++; return n; }
/* Cuántas opciones trae cada prototipo solo: { id: n }. Se lee su página una sola vez y queda anotado con su fecha en la
   propiedad pv_opciones; si el prototipo cambia, se vuelve a leer. Con tope de tiempo: lo que no alcanza a leer no sale en el
   mapa y se lee en la próxima vuelta (el robot pruebas_lista las lee todas de una). */
var PH_OPS_ = 'pv_opciones', PH_OPS_MS_ = 6000, PH_OPS_ROBOT_MS_ = 200000;
function phOpcionesPv_(lista, guardado, ms) {
  var g = {}, van = {}, out = {}, cambio = false, t0 = Date.now(); try { g = JSON.parse(guardado || '{}') || {}; } catch (e) {}
  lista.forEach(function (f) {
    var k = String(f.id).slice(-12), s = Math.floor((Number(f.ts) || 0) / 1000).toString(36), v = String(g[k] || '').split(':');
    if (v[1] === s) { van[k] = g[k]; out[f.id] = Number(v[0]) || 0; return; }
    if (Date.now() - t0 > ms) return;
    var b = pruebaBancoBotones_(f.id); if (!b) { out[f.id] = 0; return; }   // no se pudo leer: no se anota, se intenta otra vez después
    out[f.id] = phLetrasN_(b); van[k] = out[f.id] + ':' + s; cambio = true;
  });
  if (cambio) { try { PropertiesService.getScriptProperties().setProperty(PH_OPS_, JSON.stringify(van)); } catch (e) { console.warn('phOpcionesPv_: ' + e); } }
  return out;
}
/* El guion que vale ahora (el de volver a probar, si Claudio dejó uno). */
function phGuion_(m) { var ng = m && m.prueba && m.prueba.nuevo_guion; return ng && ng.pasos ? Object.assign({}, m.guion || {}, ng) : (m && m.guion) || null; }
/* Lo que eligió Juan, en corto: «Elegiste B», «Elegiste B · Color: A» o «Elegiste tu versión». */
function phEleccion_(m, g) {
  var el = pruebaAnotaciones_(m).eleccion, ks = Object.keys(el); if (!ks.length) return '';
  var tit = {}; ((g && g.opciones) || []).forEach(function (x) { tit[x.grupo] = x.titulo; });
  return 'Elegiste ' + ks.map(function (k) { return (ks.length > 1 && tit[k] ? tit[k] + ': ' : '') + (el[k].k === PRUEBA_OTRA_ ? 'tu versión' : el[k].k); }).join(' · ');
}
/* Ya elegiste (Juan, 16-dic-2026: «debería verse claramente los que tienen una elección. Y los que ya se eligieron deberían
   de pasar a otra sección. Ahí deberían de verse primero los que no se han revisado»). Puro (lo prueba
   .github/pruebas-historial.js): lo que Juan contestó DESDE el último guion (la regla de pjMotivo_: una prueba que cambió
   después vuelve a estar sin elegir), en corto para el chip de la fila: 'B', 'A · B', 'tu versión' o 'nota' (solo dejó una
   nota o su voz); '' si no contestó nada desde entonces. el: { grupo: { k, ts } } (pruebaAnotaciones_ o phPvEleccion_);
   notas: [{ ts }]; banco: las notas crudas de su banco (pvNotasCrudas_), si las hay. */
function phEligio_(el, notas, desde, banco) {
  var vs = [];
  Object.keys(el || {}).forEach(function (k) {
    var e = el[k]; if (!e || !e.k || (Number(e.ts) || 0) < desde) return;
    var v = e.k === PRUEBA_OTRA_ ? 'tu versión' : String(e.k).slice(0, 12); if (vs.indexOf(v) < 0) vs.push(v);
  });
  if (vs.length) return vs.join(' · ');
  var nueva = function (n) { return n && (Number(n.ts) || 0) >= desde; };
  return (notas || []).some(nueva) || (banco || []).some(nueva) ? 'nota' : '';
}
/* La elección de un prototipo solo, con su hora (para phEligio_): la última de cada grupo vale; Deshacer la quita. */
function phPvEleccion_(crudas) {
  var e = {};
  (crudas || []).forEach(function (a) {
    if (!a || a.tipo !== 'eleccion' || !a.grupo) return;
    if (a.opcion) e[a.grupo] = { k: String(a.opcion), ts: Number(a.ts) || 0 }; else delete e[a.grupo];
  });
  return e;
}
/* ¿El microproyecto es una prueba de este administrador? (la misma regla que pruebaTarjetas_) */
function phDeJuan_(m, email) {
  if (!m || !m.guion || !(m.guion.pasos || []).length) return false;
  return phLoVe_(m, email);
}
/* ¿Este administrador ve el proyecto? (la regla de phDeJuan_ sin pedir guion: también un proyecto «espera a Juan») */
function phLoVe_(m, email) {
  if (!m || PH_ROBOT_.test(String(m.area || ''))) return false;
  return !(m.origen !== REG_ORIGEN_SESION_ && email && String(m.quien).toLowerCase() !== email);
}
/* Una fila del historial a partir de un proyecto con guion. */
/* La fecha fija de una prueba (Juan, 7-dic-2026: «tienen que tener fechas. Cuándo se implementó»): cuándo quedó lista para
   probar (el último ajuste que le puso su guion) o, si no se sabe, cuándo se pidió. No cambia con cada nota. */
function phDesde_(m) {
  var a = (m.ajustes || []).filter(function (x) { return /\bguion:/.test(String(x.texto || '')); }).slice(-1)[0];
  return (a && Number(a.ts)) || Number(m.creado) || 0;
}
function phDeProyecto_(m, porId, crudas) {   // crudas(fid): las notas de un banco (pruebaHistorial_ las lee de una vez)
  var g = phGuion_(m), e = pruebaEstadoDe_(m, porId), v = regVista_(m), estado;
  if (e) estado = e.k;
  else if (m.prueba && m.prueba.estado === 'funciono') estado = 'probada';
  else if (m.origen !== REG_ORIGEN_SESION_ ? m.estado === MICRO_ESTADOS_.cerrado || m.estado === MICRO_ESTADOS_.unido : REG_FIN_.indexOf(regEstadoNorm_(m.estado)) >= 0) estado = 'cerrada';
  else estado = 'preparando';
  var o = { id: 'pr:' + m.id, proyecto_id: m.id, titulo: m.nombre, tipo: pruebaTipo_(g), esfera: v.esfera, area: REG_ESFERA_K_[v.esfera] || 'proposito', proyecto: v.ruta.subproyecto, ruta: v.ruta,
    estado: estado, ts: Number(m.actualizado) || Number(m.creado) || 0, desde: phDesde_(m), opciones_n: phOpcionesN_(g), espera: v.quien_espera || '' };
  if (g && g.banco) o.banco = true;
  if (g && g.en_app) o.en_app = true;   // se prueba en la app misma (sin prototipo)
  if (g && g.muestra && g.muestra.tipo) o.muestra = g.muestra.tipo;   // lleva su Muestra (foto o video): la fila lo dice
  /* Resuelta: cuándo quedó probada (funcionó) o cerrada; de ahí corren los días del Archivo automático (phArchivoDe_). */
  if (estado === 'probada') o.resuelta = Number(m.prueba && m.prueba.ts) || o.ts;
  else if (estado === 'cerrada') o.resuelta = o.ts;
  if (e && e.medias) o.medias = true;
  var partes = [PH_ESTADO_TX_[estado] || ''];
  if (estado === 'por probar' && o.opciones_n >= PH_OPCIONES_MIN_) partes = [o.opciones_n + ' opciones'];   // de elegir: lo que importa es cuántas
  if (estado === 'por probar' && e && e.medias) partes = ['Quedó en el paso ' + ((Number(e.paso) || 0) + 1)];
  if (e && (e.k === 'revisa' || e.k === 'pregunta' || e.k === 'arreglo' || e.k === 'revisado')) partes = [pruebaLinea_({ estado: e.k, fallidos: (e.fallidos || []).map(function (i) { return i + 1; }), raro: e.raro })];
  var an = pruebaAnotaciones_(m), eligio = phEligio_(an.eleccion, an.notas, o.desde, crudas && g && g.banco ? crudas(g.banco) : null);
  if (pruebaDescartada_(an.notas, o.desde) || (crudas && g && g.banco && pruebaDescartada_(crudas(g.banco), o.desde))) { o.descartada = true; eligio = ''; }
  if (eligio) o.eligio = eligio;   // el chip «Elegiste B» de la fila y la sección «Ya elegiste» (js/sa-nav.js)
  /* Lo elegido ya va en el chip; una elección de ANTES del último guion queda dicha en la línea («Antes elegiste B») */
  var ele = o.tipo === 'elegir' && !eligio ? phEleccion_(m, g) : ''; if (ele) partes.push(ele.replace(/^Elegiste/, 'Antes elegiste'));
  o.linea = o.descartada ? 'Descartada' : partes.filter(Boolean).join(' · ');
  return o;
}
/* Las pruebas visuales de la carpeta (id, nombre, fecha), guardadas 10 min. Un nombre se lee de la descripción del archivo
   (prueba_visual_subir la guarda tal cual la dijo la sesión) o del nombre del archivo. */
function phPvLista_(fresca) {
  var c = CacheService.getScriptCache();
  if (!fresca) { try { var g = c.get(PH_PV_CLAVE_); if (g) return JSON.parse(g); } catch (e) {} }
  var l = [];
  try {
    var it = pvCarpeta_().getFiles();
    while (it.hasNext()) {
      var f = it.next(), n = String(f.getName() || ''); if (!/\.html$/i.test(n)) continue;
      var t = String((f.getDescription && f.getDescription()) || '').trim() || n.replace(/^pv-[\d-]+-|\.html$/g, '').replace(/-/g, ' ');
      l.push({ id: f.getId(), n: (t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 90), ts: +(f.getLastUpdated ? f.getLastUpdated() : 0) || +f.getDateCreated() || 0 });   // reemplazada: sube y se ve nueva
    }
  } catch (e) { console.error('phPvLista_: ' + e); return []; }
  l.sort(function (a, b) { return b.ts - a.ts; }); l = l.slice(0, PH_PV_MAX_);
  try { c.put(PH_PV_CLAVE_, JSON.stringify(l), PH_PV_SEG_); } catch (e) {}
  return l;
}
function phPvRenovar_() { try { var c = CacheService.getScriptCache(); c.remove(PH_PV_CLAVE_); c.put(PH_SUCIO_, String(Date.now()), 21600); } catch (e) {} }

/* ── Archivadas (Juan, 7-dic-2026: «revises todas las que están actualmente para evitar ese tema de los duplicados y que
   hagamos una limpieza para que tengamos únicamente lo relevante»). Una prueba archivada sale de Pruebas sin borrarse: su
   id queda en la propiedad ph_archivadas con la hora; si la prueba cambia después (un guion nuevo, un prototipo
   reemplazado), vuelve sola. Robot: pruebas_archivar { ids: ["pr:…" | "pv:…"], volver? }.
   Ya no salen en la pantalla Pruebas (22-dic-2026); se abren con su enlace y siguen en Novedades. ── */
var PH_ARCHIVO_ = 'ph_archivadas', PH_ARCHIVO_MAX_ = 400;
/* Archivo automático (Juan, 7-dic-2026: 7 días): una prueba «Ya en la app» que ya funcionó o se cerró pasa sola al Archivo
   a los PH_AUTO_DIAS_ días de resuelta. El número vive SOLO aquí (archivo_dias). */
var PH_AUTO_DIAS_ = 7;   // Juan, 7-dic-2026: 7 días
function phArchivadas_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(PH_ARCHIVO_) || '{}') || {}; } catch (e) { return {}; } }
/* Puro (lo prueba .github/pruebas-archivo-muestra.js): '' si la prueba se ve; 'mano' si la archivaron (pruebas_archivar) y no
   cambió después; 'auto' si ya está hecha (clase app: Ya en la app o Probar que funciona), ya resuelta y pasaron los días. Sacada con volver (hora negativa): no se
   vuelve a archivar sola mientras no cambie. */
function phArchivoDe_(x, arch, ahora) {
  if (x.descartada) return 'descartada';   // con su motivo; vuelve si la prueba cambia. Decisión 208 (docs/decisiones/208-descartar-una-prueba-con-su-motivo.md)
  var a = Number(arch && arch[x.id]) || 0;
  if (a > 0 && a >= x.ts) return 'mano';
  if (a < 0 && -a >= x.ts) return '';
  return phClaseDe_(x.tipo) === 'app' && x.resuelta && (ahora || Date.now()) - x.resuelta >= PH_AUTO_DIAS_ * 864e5 ? 'auto' : '';
}
function pruebasArchivar_(ids, volver) {
  ids = (Array.isArray(ids) ? ids : [ids]).map(function (x) { return String(x || '').trim(); }).filter(function (x) { return /^(pr|pv):[\w-]{4,80}$/.test(x); });
  if (!ids.length) return { ok: false, error: 'ids va como lista de "pr:<proyecto>" o "pv:<archivo>" (los id de pruebas_lista).' };
  var a = phArchivadas_(), t = Date.now();
  ids.forEach(function (id) { a[id] = volver ? -t : t; });   // volver: hora negativa, así el Archivo automático la respeta
  var ks = Object.keys(a).sort(function (x, y) { return Math.abs(a[y]) - Math.abs(a[x]); }).slice(0, PH_ARCHIVO_MAX_), o = {}; ks.forEach(function (k) { o[k] = a[k]; });
  PropertiesService.getScriptProperties().setProperty(PH_ARCHIVO_, JSON.stringify(o));
  phPvRenovar_();
  return { ok: true, archivadas: volver ? [] : ids, vueltas: volver ? ids : [] };
}

/* El historial completo, de la más nueva a la más vieja. Puro sobre sus entradas (lo prueba .github/pruebas-historial.js).
   Sin las archivadas; con conArchivo, todas, y las archivadas marcadas (archivada: 'mano' | 'auto'). Cada una con «elige»
   (phEsperaEleccion_). ms: el tope para leer prototipos nuevos (phOpcionesPv_). */
function pruebaHistorial_(adm, conArchivo, ms) {
  var todas = microFilasTodas_(), porId = {}, usados = {}, email = String(adm && adm.email || '').toLowerCase(), lista = [], arch = phArchivadas_();
  todas.forEach(function (m) { porId[m.id] = m; });
  /* Las notas de los bancos y de los prototipos solos, leídas de UNA vez (no una llamada por prueba) */
  var props = null; try { props = PropertiesService.getScriptProperties().getProperties(); } catch (e) {}
  var crudas = function (fid) { if (!props) return pvNotasCrudas_(fid); try { return JSON.parse(props[PV_NOTAS_ + fid] || '[]') || []; } catch (e) { return []; } };
  todas.forEach(function (m) {
    [m.guion, m.prueba && m.prueba.nuevo_guion].forEach(function (g) { if (!g) return; if (g.banco) usados[g.banco] = 1; (g.pasos || []).forEach(function (p) { if (p && p.visual) usados[p.visual] = 1; }); });
    if (!phDeJuan_(m, email)) return;
    lista.push(phDeProyecto_(m, porId, crudas));
  });
  var solos = phPvLista_().filter(function (f) { return !usados[f.id]; }), ops = phOpcionesPv_(solos, props && props[PH_OPS_], ms || PH_OPS_MS_);   // los usados ya son el banco de una prueba: se abren desde ella
  solos.forEach(function (f) {
    var n = ops[f.id] || 0, o = { id: 'pv:' + f.id, titulo: f.n, tipo: n >= PH_OPCIONES_MIN_ ? 'elegir' : 'ver', opciones_n: n, esfera: 'Propósito', area: 'proposito', proyecto: 'Prototipos', ruta: proyectoRuta_({ titulo: f.n, area: 'Alma App › Centro de mando' }), estado: 'visual', ts: f.ts, banco: true, linea: n >= PH_OPCIONES_MIN_ ? n + ' opciones' : PH_ESTADO_TX_.visual };
    var cr = crudas(f.id), eligio = cr.length ? phEligio_(phPvEleccion_(cr), cr.filter(function (a) { return a && a.tipo !== 'eleccion'; }), f.ts) : '';   // reemplazado (ts nuevo): vuelve a estar sin elegir
    if (pruebaDescartada_(cr, f.ts)) o.descartada = true; else if (eligio) o.eligio = eligio;
    if (!(f.id in ops)) o.sin_leer = true;   // aún no se sabe si trae opciones: esta lista no se guarda en la caché
    lista.push(o);
  });
  var ahora = Date.now();
  lista.forEach(function (x) { var k = phArchivoDe_(x, arch, ahora); if (k) x.archivada = k; x.elige = phEsperaEleccion_(x); });
  return lista.filter(function (x) { return conArchivo || !x.archivada; }).sort(function (a, b) { return (b.ts - a.ts) || String(a.id).localeCompare(String(b.id)); });
}
/* El historial guardado en la caché (10 min), si nada cambió después de armarlo; si no, se arma y se guarda. La hora se toma
   ANTES de armarlo: un cambio que llega mientras se arma lo deja viejo. */
function pruebaHistorialGuardado_(adm) {
  var c = null, k = '';
  try {
    c = CacheService.getScriptCache(); k = 'ph_hist_' + vivoClave_(adm && adm.email);
    var v = c.getAll([k, 'pc_sucio_dev', PH_SUCIO_]), s = pcLeer_(c, k, v[k]), sucio = Math.max(Number(v.pc_sucio_dev) || 0, Number(v[PH_SUCIO_]) || 0);
    if (s && s.t > sucio && Array.isArray(s.lista)) return s.lista;
  } catch (e) { console.warn('pruebaHistorialGuardado_ leer: ' + e); }
  var t = Date.now(), lista = pruebaHistorial_(adm, true);   // con el Archivo: la API lo separa
  if (c && k && !lista.some(function (x) { return x.sin_leer; })) { try { pcGuardar_(c, k, JSON.stringify({ t: t, lista: lista }), PH_CACHE_SEG_); } catch (e) { console.warn('pruebaHistorialGuardado_: ' + e); } }
  return lista;
}
/* La sección de cada prueba de elegir en la pantalla: 'sin' (no la abriste desde su último guion), 'abiertas' (la abriste y
   falta elegir; van juntas en «Por elegir», las nuevas primero) o 'elegidas' (Ya elegiste: contestaste desde el último guion).
   abierta la pone la API; sin ella, revisado. La misma regla en js/sa-nav.js (phOrdenar). */
function phSeccion_(x) { return x.eligio ? 'elegidas' : ('abierta' in x ? x.abierta : x.revisado) ? 'abiertas' : 'sin'; }
/* Puro (lo prueba .github/pruebas-historial.js): de la lista ordenada, lo que la pantalla muestra al abrir: todo lo Por elegir
   (hasta tope) y las «primeros» más nuevas de Ya elegiste; y cuántas hay en cada sección, con cuántas nuevas. */
function phPrimeros_(lista, tope, primeros) {
  var van = {}, secciones = { sin: { n: 0, nuevas: 0 }, abiertas: { n: 0, nuevas: 0 }, elegidas: { n: 0, nuevas: 0 } }, out = [];
  lista.forEach(function (x) {
    var s = phSeccion_(x), q = secciones[s];
    q.n++; if (!x.revisado) q.nuevas++;
    if ((van[s] = (van[s] || 0) + 1) <= (s === 'elegidas' ? primeros : tope)) out.push(x);
  });
  return { lista: out, secciones: secciones, parcial: out.length < lista.length, total: lista.length };
}
/* La app: pruebasHistorial { primeros? } → { ok, tipos, recientes, lista } con «revisado», «abierta», «elige» y, si
   contestaste, «eligio» en cada una. La lista trae SOLO pruebas de elegir: las que esperan tu elección (phEsperaEleccion_, el
   filtro único) y las que ya elegiste. Lo ya implementado, lo que solo se mira y el Archivo no viajan a la pantalla Pruebas
   (Juan, 22-dic-2026; Decisión 075). Con primeros, solo lo de arriba (phPrimeros_) y además { parcial, secciones, total }.
   { todo: 1 } → el Historial de pruebas entero, para Novedades (Ajustes): también lo ya hecho, y el Archivo aparte (archivo,
   archivo_n, archivo_dias: las archivadas a mano y las ya hechas resueltas hace PH_AUTO_DIAS_ días). */
function pruebaHistorialApi_(ses, b) {
  var adm = paraClaudePrincipalSes_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal.' };
  var todas = pruebaHistorialGuardado_(adm), rev = revisadoLeer_(adm);
  todas.forEach(function (x) { x.revisado = revisadoEs_(rev, x.id, x.ts); x.abierta = revisadoEs_(rev, x.id, x.desde || x.ts); });   // abierta: desde su último guion (la regla de pjMotivo_)
  var vivas = todas.filter(function (x) { return !x.archivada; }), out = { ok: true, tipos: PH_TIPOS_, recientes: PH_RECIENTES_ };
  if (b && b.todo) { out.lista = vivas; out.archivo = todas.filter(function (x) { return !!x.archivada; }); out.archivo_n = out.archivo.length; out.archivo_dias = PH_AUTO_DIAS_; return out; }
  out.lista = vivas.filter(function (x) { return x.elige || (x.tipo === 'elegir' && x.eligio); });
  var primeros = Math.min(Math.floor(Number(b && b.primeros) || 0), PH_PRIMEROS_MAX_);
  return primeros > 0 ? Object.assign(out, phPrimeros_(out.lista, PH_PRIMEROS_MAX_, primeros)) : out;
}
/* Al abrir una prueba que no se va a probar ahora (ya probada, cerrada, para elegir o solo para ver): su página, sus
   opciones y lo que Juan anotó, sin empezar una prueba guiada. { id: pr:<proyecto> | pv:<archivo> } */
function pruebaDetalle_(adm, b) {
  var id = String(b && b.id || '');
  if (/^pv:/.test(id)) {
    var fid = pvId_(id.slice(3)); if (!fid) return { ok: false, error: 'Falta la prueba.' };
    var f = phPvLista_().filter(function (x) { return x.id === fid; })[0];
    return { ok: true, prueba: { id: 'pv:' + fid, nombre: f ? f.n : 'Prototipo', titulo: pruebaTituloDe_(null, f ? f.n : 'Prototipo'), tipo: 'ver', banco: fid, opciones: [], anotaciones: { notas: pvNotas_(fid), eleccion: pvEleccion_(fid) }, pasos: [], estado: 'visual', linea: PH_ESTADO_TX_.visual } };
  }
  var todas = microFilasTodas_(), porId = {}; todas.forEach(function (x) { porId[x.id] = x; });
  var m = porId[id.replace(/^pr:/, '')];
  var em = String(adm.email || '').toLowerCase();
  /* Un proyecto sin guion (una decisión que espera a Juan) no es una prueba: su enlace ?prueba=<id> lleva al proyecto en el
     Centro de mando (alma/proyectos.html#<id>), nunca a «Ya no encuentro esa prueba». */
  if (m && !phDeJuan_(m, em) && phLoVe_(m, em)) return { ok: false, sin_guion: true, proyecto_id: m.id, error: 'Ese proyecto no tiene prueba: está en el Centro de mando.' };
  if (!m || !phDeJuan_(m, em)) return { ok: false, error: 'Ya no encuentro esa prueba.' };
  var g = phGuion_(m) || {}, h = phDeProyecto_(m, porId);
  return { ok: true, prueba: { id: h.id, proyecto_id: m.id, nombre: m.nombre, titulo: pruebaTituloDe_(g, m.nombre), tipo: h.tipo, estado: h.estado, linea: h.linea, banco: g.banco || '', en_app: !!g.en_app, opciones: g.opciones || [], intro: g.intro || '',
    muestra: g.muestra || null,   // la Muestra (foto o video) arriba de los pasos; sin ella, nada
    anotaciones: pruebaAnotaciones_(m), puede_probar: h.estado === 'por probar' || h.estado === 'revisado',
    pasos: (g.pasos || []).map(function (p) { return { haces: p.haces, deberia: p.deberia, donde_tx: PRUEBA_DONDE_[p.donde] || '', visual: p.visual || '' }; }) } };
}

/* ── Las notas de un prototipo solo (sin proyecto): el micrófono sirve en toda prueba (Juan, 5-dic-2026: «tenemos que tener un
   micrófono en todos lados»). Se guardan por archivo en las Propiedades del script (las 12 más recientes, cabe en una), salen
   al volver a abrirlo y en el robot pruebas_lista para la sesión de Claude. ── */
var PV_NOTAS_ = 'pv_notas_', PV_NOTAS_MAX_ = 12;
function pvNotasCrudas_(fid) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(PV_NOTAS_ + fid) || '[]') || []; } catch (e) { return []; } }
function pvNotas_(fid) { return pvNotasCrudas_(fid).filter(function (a) { return a && a.tipo !== 'eleccion'; }).map(function (a) { return { ts: Number(a.ts) || 0, texto: String(a.texto || ''), adjunto: a.adjunto || null, voz: !!a.voz }; }); }
function pvNotaGuardar_(fid, a) {
  var soltar = null; try { soltar = candadoTomar_(10000, { lanzar: true }); } catch (e) { return { ok: false, error: String(e.message || e) }; }
  try {
    var l = pvNotasCrudas_(fid), e = { ts: a.ts, texto: String(a.texto || '').slice(0, 600), adjunto: a.adjunto || null, voz: !!a.voz, donde: a.donde || '', cid: a.cid || undefined, descarta: a.descarta || undefined };   // cid: el reintento del teléfono no la repite (pruebaNotaPorCid_)
    if (a.tipo === 'eleccion') { e.tipo = 'eleccion'; e.grupo = a.grupo; e.opcion = a.opcion || ''; if (a.version) e.version = String(a.version).slice(0, 600); }   // Tu versión (pruebaElegir_)
    if (a.cid && l.some(function (x) { return x && x.cid === a.cid; })) return { ok: true, repetida: true, anotaciones: { notas: pvNotas_(fid), eleccion: pvEleccion_(fid) } };   // llegó dos veces a la vez
    if (a.tipo === 'eleccion' && a.creada && l.some(function (x) { return x && x.tipo === 'eleccion' && x.grupo === a.grupo && (Number(x.creada) || 0) > a.creada; })) return { ok: true, vieja: true, anotaciones: { notas: pvNotas_(fid), eleccion: pvEleccion_(fid) } };   // llegó tarde: ya hay una más nueva
    if (a.tipo === 'eleccion' && a.creada) e.creada = a.creada;
    l.push(e);
    l = l.slice(-PV_NOTAS_MAX_); var s = JSON.stringify(l);
    while (s.length > 8500 && l.length > 1) { l.shift(); s = JSON.stringify(l); }
    PropertiesService.getScriptProperties().setProperty(PV_NOTAS_ + fid, s);
    try { CacheService.getScriptCache().put(PH_SUCIO_, String(Date.now()), 21600); } catch (e) {}   // el historial guardado ya no vale: pasa a «Ya elegiste» al instante
    pvAlProyecto_(fid, a);
    return { ok: true, nota: { ts: a.ts, texto: a.texto, adjunto: a.adjunto || null, voz: !!a.voz }, anotaciones: { notas: pvNotas_(fid), eleccion: pvEleccion_(fid) } };
  } finally { if (soltar) soltar(); }
}
/* La elección de un prototipo solo: la última de cada grupo vale; opcion '' (Deshacer) la quita. */
function pvEleccion_(fid) {
  var e = {};
  pvNotasCrudas_(fid).forEach(function (a) {
    if (!a || a.tipo !== 'eleccion' || !a.grupo) return;
    if (a.opcion === PRUEBA_OTRA_) e[a.grupo] = { k: PRUEBA_OTRA_, texto: String(a.version || ''), adjunto: a.adjunto || null };   // Tu versión
    else if (a.opcion) e[a.grupo] = { k: String(a.opcion) }; else delete e[a.grupo];
  });
  return e;
}
/* Un prototipo solo también se elige (Juan, 9-dic-2026: «me aparecían las opciones A, B y C, pero no me dejaba seleccionar
   ninguna»): el armazón arma la pregunta «¿Cuál te quedas?» (grupo «prototipo») con sus botones de una letra, y aquí se
   guarda la letra A a F ('' = Deshacer) junto a sus notas. */
function pvElegir_(fid, b) {
  var g = String(b.grupo || ''), k = String(b.opcion || '');
  if (g !== 'prototipo') return { ok: false, definitivo: true, error: 'Ese prototipo no tiene ese grupo de opciones.' };   // definitivo: la cola del aparato la suelta
  if (k && k !== PRUEBA_OTRA_ && !/^[A-F]$/.test(k)) return { ok: false, definitivo: true, error: 'Esa opción no existe.' };
  var a = { ts: Date.now(), tipo: 'eleccion', grupo: g, opcion: k, texto: k === PRUEBA_OTRA_ ? 'Eligió su versión en el prototipo: ' + (b.version ? '«' + String(b.version).slice(0, 400) + '»' : 'nota de voz sin texto')
    : k ? 'Eligió ' + k + ' en el prototipo' : 'Deshizo su elección en el prototipo: vuelve a estar sin elegir' };
  if (k === PRUEBA_OTRA_) { a.version = String(b.version || '').slice(0, 10000); if (b.adjunto) { a.adjunto = b.adjunto; a.voz = true; } }   // Tu versión (pruebaElegir_ ya guardó el audio y lo pasó a texto)
  if (b.creada) a.creada = Number(b.creada) || 0;   // cuándo la eligió en el aparato: una más vieja no pisa a una más nueva
  if (b.cid) a.cid = b.cid;   // toda elección con su cid: la cola del aparato la puede repetir sin duplicar (Decisión 137 (docs/decisiones/137-elegir-se-guarda-primero-en-el-aparato.md))
  var r = pvNotaGuardar_(fid, a);
  return r && r.ok ? { ok: true, texto: a.texto, anotaciones: r.anotaciones } : r;
}
/* Lo que Juan dice o elige en un prototipo solo llega también a la prueba del registro que lo usa (su banco, el «visual» de
   un paso o su enlace ?prueba=pv:<id> en «dónde»): la sesión que espera esa respuesta la ve ahí (Juan, 9-dic-2026: mandó
   notas de voz con su elección y se quedaron solo en el archivo). Sin prueba que lo use, nada. */
function pvAlProyecto_(fid, a) {
  try {
    var m = microFilasTodas_().filter(function (x) {
      var g = phGuion_(x) || {};
      return g.banco === fid || (g.pasos || []).some(function (p) { return p && p.visual === fid; }) || JSON.stringify(x.donde || '').indexOf('pv:' + fid) >= 0;
    })[0];
    if (!m) return;
    var aj = { ts: a.ts || Date.now(), de: 'juan', tipo: a.tipo === 'eleccion' ? 'eleccion' : 'nota', texto: String(a.texto || '').slice(0, a.voz ? 10000 : 600) };   // una nota de voz llega entera al proyecto (PRUEBA_VOZ_MAX_)
    if (a.tipo === 'eleccion') { aj.grupo = 'prototipo'; aj.opcion = a.opcion || ''; if (a.version) aj.version = String(a.version).slice(0, 10000); }
    if (a.adjunto) aj.adjunto = a.adjunto; if (a.voz) aj.voz = true; if (a.donde) aj.donde = a.donde; if (a.descarta) aj.descarta = true;
    m.ajustes = m.ajustes || []; m.ajustes.push(aj); pruebaParaSesion_(m, aj); microGuardar_(m);   // y le llega a la sesión (pruebaguiada.js)
  } catch (e) { console.error('pvAlProyecto_: ' + e); }
}
/* Robot: pruebas_lista → todas las pruebas de Alma › Pruebas (las del registro y los prototipos solos) con el archivo que
   muestran y las notas de los prototipos solos. Robot: prueba_visual_leer { id } → { html } (para revisar que cada una se
   ve bien en el armazón; .github/armazon-prueba.js). */
function pruebasListaRobot_() {
  var adm = agPrincipal_(); if (!adm || !adm.email) return { ok: false, error: 'sin administrador principal' };
  var porId = {}; microFilasTodas_().forEach(function (m) { porId[m.id] = m; });
  return { ok: true, pruebas: pruebaHistorial_(adm, false, PH_OPS_ROBOT_MS_).map(function (x) {
    var o = { id: x.id, nombre: x.nombre || x.titulo || '', tipo: x.tipo, estado: x.estado }, m = /^pr:/.test(x.id) ? porId[x.id.slice(3)] : null, g = m ? phGuion_(m) || {} : {};
    o.archivo = /^pv:/.test(x.id) ? x.id.slice(3) : g.banco || ((g.pasos || []).filter(function (p) { return p && p.visual; })[0] || {}).visual || '';
    o.opciones = (g.opciones || []).length; o.elige = !!x.elige;   // elige: la ve Juan en Pruebas (phEsperaEleccion_)
    if (/^pv:/.test(x.id)) { o.notas = pvNotasCrudas_(x.id.slice(3)); var ep = pvEleccion_(x.id.slice(3)); if (Object.keys(ep).length) o.eleccion = ep; }
    /* Una prueba con banco: lo que Juan dijo o escribió en ese banco abierto solo (el enlace pv:) también cuenta (Juan,
       7-dic-2026: «mandé varios audios con mi decisión, revísalo»: quedaron en las notas del archivo y aquí no salían). */
    else if (o.archivo) { var nb = pvNotasCrudas_(o.archivo); if (nb.length) o.notas_banco = nb; }
    if (m) { var an = pruebaAnotaciones_(m) || {}; if ((an.notas || []).length) o.notas = an.notas; if (an.eleccion && Object.keys(an.eleccion).length) o.eleccion = an.eleccion; }
    return o;
  }) };
}
function pvLeerRobot_(b) { return pvLeer_(b && b.id); }

/* ── LAS PRUEBAS QUE DE VERDAD ESPERAN A JUAN (Juan, 12-dic-2026: «nunca mandarme una prueba que ya revisé»). Una sesión de
   Claude le volvía a mandar el enlace de una prueba que Juan ya había contestado (eligió o dejó una nota: el proyecto pasa a
   «sesión» con anotaciones.eleccion/notas). Primer escalón de la pirámide: los enlaces a Juan salen SOLO de aquí (CLAUDE.md
   §7). Robot pruebas_para_juan → { pruebas: [{ id, prueba, nombre, ruta, tipo, desde, enlace }], quitadas: [{ id, nombre,
   motivo }] }. Espera a Juan solo si: está «por probar», quien_espera es Juan, la prueba sigue «por probar» (no la probó ni
   la está revisando Claudio), no está archivada, no eligió ni anotó nada (en la prueba o en su banco) desde su último guion
   y no la abrió desde entonces (Revisado). ── */
/* El único armado del enlace directo a una prueba (alma/prueba.html: abre la prueba sin pasar por el inicio). */
function pruebaEnlace_(id) { return 'https://hub.spacioam.com/alma/prueba.html?id=' + encodeURIComponent(String(id || '')).replace(/%3A/gi, ':'); }   // pr:/pv: legibles (y «pv:<id>» en «dónde» sigue encontrando su prueba, pvAlProyecto_)
/* Puro sobre sus entradas (lo prueba .github/pruebas-historial.js): '' si espera a Juan; si no, por qué no. */
function pjMotivo_(m, v, e, rev, archivada, notasBanco) {
  if (!v || v.estado !== 'por probar') return 'no está por probar (' + ((v && v.estado) || '?') + ')';
  if (v.quien_espera !== 'Juan') return 'espera a ' + (v.quien_espera || 'nadie');
  if (!e || e.k !== 'por probar') return 'la prueba está «' + ((e && PH_ESTADO_TX_[e.k]) || (e && e.k) || 'sin guion') + '»';
  if (archivada) return 'archivada';
  var desde = phDesde_(m), an = pruebaAnotaciones_(m), el = an.eleccion || {};
  if (Object.keys(el).some(function (k) { return (Number(el[k].ts) || 0) >= desde; })) return 'ya eligió';
  if ((an.notas || []).some(function (n) { return (Number(n.ts) || 0) >= desde; })) return 'ya dejó una nota';
  if ((notasBanco || []).some(function (n) { return n && (Number(n.ts) || 0) >= desde; })) return 'ya dejó una nota en su banco';
  if (rev && revisadoEs_(rev, 'pr:' + m.id, desde)) return 'ya la abrió';
  return '';
}
var PJ_PRODUCTO_ = 'prueba de producto: no va a Juan, la prueban los bots después de unir';
function pruebasParaJuan_() {
  var adm = agPrincipal_(); if (!adm || !adm.email) return { ok: false, error: 'sin administrador principal' };
  var todas = microFilasTodas_(), porId = {}, email = String(adm.email).toLowerCase(), rev = revisadoLeer_(adm), arch = phArchivadas_(), ahora = Date.now(), pruebas = [], quitadas = [];
  todas.forEach(function (m) { porId[m.id] = m; });
  todas.forEach(function (m) {
    if (!phDeJuan_(m, email)) return;
    var v = regVista_(m); if (!regAbierto_(v) && !(m.prueba && m.prueba.estado)) return;
    var g = phGuion_(m) || {}, x = phDeProyecto_(m, porId, pvNotasCrudas_), e = pruebaEstadoDe_(m, porId);
    /* Solo las de elegir (A · B · C) van a Juan (Juan, 17-dic-2026: «solo las pruebas de ABC, no las pruebas de producto»):
       una prueba de producto (lo ya hecho que falta ver funcionar) la prueban los bots después de unir.
       Decisión 075 (docs/decisiones/075-para-ti-lo-que-necesito-de-ti.md). */
    if (x.tipo !== 'elegir' || x.opciones_n < PH_OPCIONES_MIN_) { if (v.estado === 'por probar') quitadas.push({ id: m.id, nombre: m.nombre, motivo: PJ_PRODUCTO_ }); return; }
    x.archivada = phArchivoDe_(x, arch, ahora);
    var motivo = pjMotivo_(m, v, e, rev, !!x.archivada, g.banco ? pvNotasCrudas_(g.banco) : []) || (phEsperaEleccion_(x) ? '' : 'no espera su elección');   // el motivo lo explica pjMotivo_; quien decide es el filtro único
    if (motivo) { if (v.estado === 'por probar') quitadas.push({ id: m.id, nombre: m.nombre, motivo: motivo }); return; }
    pruebas.push({ id: m.id, prueba: 'pr:' + m.id, nombre: m.nombre, ruta: v.ruta && v.ruta.texto || '', tipo: x.tipo, desde: x.desde ? new Date(x.desde).toISOString() : '', enlace: pruebaEnlace_(m.id) });
  });
  pruebas.sort(function (a, b) { return String(b.desde).localeCompare(String(a.desde)); });
  return { ok: true, pruebas: pruebas, quitadas: quitadas, regla: 'Solo estos enlaces van a Juan, y solo son de elegir (A · B · C). Una prueba que no está aquí ya la contestó, la abrió, es de producto o no le toca a él.' };
}

/* ── Revisado (por administrador y por id) ── */
var REV_HOJA_ = 'ALMA_REVISADO';
var REV_CAB_ = ['email', 'ids', 'desde', 'actualizado'];
var REV_MAX_ = 1000;   // los 1 000 más recientes (cabe en una celda: ~30 letras cada uno)
function revisadoHoja_() { return hojaCrear_(REV_HOJA_, REV_CAB_); }
function revisadoId_(x) { var s = String(x == null ? '' : x).trim(); return s && s.length <= 80 && !/[\u0000-\u001F]/.test(s) ? s : ''; }
/* { mapa: { id: ms }, desde: ms (cuando empezó a anotarse: lo para leer de antes cuenta como visto), fila } */
function revisadoLeer_(adm) {
  var email = String(adm && adm.email || '').toLowerCase(), sh = revisadoHoja_(), n = sh.getLastRow(), out = { mapa: {}, desde: 0, fila: 0 };
  if (!email || n < 2) return out;
  var v = sh.getRange(2, 1, n - 1, REV_CAB_.length).getValues();
  for (var i = 0; i < v.length; i++) {
    if (String(v[i][0]).toLowerCase() !== email) continue;
    out.fila = i + 2; out.desde = Number(v[i][2]) || 0;
    try { var c = JSON.parse(String(v[i][1] || '{}')) || {}; Object.keys(c).forEach(function (k) { out.mapa[k] = parseInt(c[k], 36) * 1000; }); } catch (e) {}
    break;
  }
  return out;
}
/* ¿Revisado? Sí si se abrió después de su último cambio (ts); sin ts, con haberlo abierto basta. */
function revisadoEs_(rev, id, ts) { var t = rev && rev.mapa ? rev.mapa[id] : 0; return !!t && (!ts || t >= Number(ts) - 1000); }
/* Marca ids como revisados ahora. Guarda los REV_MAX_ más recientes. */
function revisadoMarcar_(adm, ids) {
  var email = String(adm && adm.email || '').toLowerCase(); if (!email) return { ok: false, error: 'usuario' };
  ids = (Array.isArray(ids) ? ids : [ids]).map(revisadoId_).filter(Boolean).slice(0, 60);
  if (!ids.length) return { ok: true, marcados: 0 };
  var soltar = candadoTomar_(5000); if (!soltar) return { ok: false, error: 'ocupado' };
  try {
    var rev = revisadoLeer_(adm), ahora = Date.now();
    ids.forEach(function (id) { rev.mapa[id] = ahora; });
    var ks = Object.keys(rev.mapa).sort(function (a, b) { return rev.mapa[b] - rev.mapa[a]; }).slice(0, REV_MAX_), c = {};
    ks.forEach(function (k) { c[k] = Math.floor(rev.mapa[k] / 1000).toString(36); });
    var fila = [email, JSON.stringify(c), rev.desde || ahora, ahora], sh = revisadoHoja_();
    if (rev.fila) sh.getRange(rev.fila, 1, 1, REV_CAB_.length).setValues(celdaSegura_([fila], true)); else sh.appendRow(celdaSegura_(fila));
    return { ok: true, marcados: ids.length };
  } finally { soltar(); }
}
/* La app: revisados → { ok, mapa, desde } · revisadoMarcar { ids } → { ok }. Cada administrador, lo suyo. */
function revisadoApi_(ses, que, b) {
  var adm = vozWebAdmin_(ses); if (!adm || !adm.email) return { ok: false, error: 'usuario' };
  if (que === 'marcar') return revisadoMarcar_(adm, (b && (b.ids || b.id)) || []);
  var rev = revisadoLeer_(adm);
  return { ok: true, mapa: rev.mapa, desde: rev.desde || Date.now() };
}

/* ═══ REGISTRO DE PROYECTOS (Juan, 24-nov-2026) ══════════════════════════════════════════════════════════════════
   «Lo que yo te digo en esta sesión o lo que desarrollamos aquí no le llega a Claudio de la app de Alma. Y lo que trabaja
   Claudio en la app no lo ves tú aquí. Quiero un listado en conjunto de proyectos donde tanto tú como Claudio sepan dónde
   están los archivos y qué falta.»
   Proyecto › Subproyecto (Juan, 8-dic-2026; Decisión 018, proyectoruta.js): cada proyecto se nombra y se agrupa por su
   ruta («Alma App › Voz»), que vive en la columna area; la esfera queda solo para los archivos (no se muestra ni agrupa).
   UNA fuente: la hoja ALMA_MICROPROYECTOS (la de Claudio de la app), con columnas nuevas: esfera, area, origen, que_falta,
   quien_espera y donde (estado y actualizado ya estaban). Cada fila es un proyecto:
     · origen «app_claudio»: un microproyecto de Claudio de la app (microproyectos.js). Su estado de siempre (en trabajo ·
       Claude pregunta · listo para unir · unido · cerrado) se traduce aquí (regEstadoApp_) y al guardarlo se llenan solos
       esfera, área, qué falta y quién espera (regDerivar_, desde microGuardar_);
     · origen «sesion_claude_code»: lo que anota una sesión de Claude Code con el robot (dsBot · proyecto_upsert). Su
       estado es el del registro. Estas filas no son pedidos para Claudio: microFilas_ las deja fuera de unir, los temas,
       el panel y las tarjetas de microproyecto.
   Estados del registro: en trabajo · espera a Juan · por probar · espera a Claudio · espera externa · bloqueado · en pausa ·
   listo · unido · cerrado. «Por probar» (Pruebas guiadas, #1063; pruebaguiada.js): espera a Juan, pero no pide un sí;
   lleva su guion y va en la pestaña Pruebas de Pendientes, sin sumar al número, al arco ni al globo. Un «probar» suelto
   como «espera a Juan» o «listo» no se puede guardar: proyecto_upsert se niega y dice que use «por probar» con su guion. Quién espera: Juan · Claudio · sesión · externo (o nadie).
   Quién lo lee y escribe:
     · la sesión de Claude Code: robot proyectos_listar (filtros: abiertos, proyecto, quien_espera, origen; esfera sigue para
       los archivos) y proyecto_upsert (crea o actualiza por id o por nombre; proyecto y subproyecto, o ruta «Alma App › Voz»;
       la esfera es opcional; nunca borra; cada cambio deja una línea en el historial);
     · Claudio (voz, Claudio local y el Hilo de Claudio): claudio_estado devuelve «proyectos», los abiertos de los dos
       orígenes (sin texto nuevo en el prompt de voz: solo datos de una herramienta que ya tenía);
     · Juan: el Panel de Claudio (vista A, un cuadro con lo que espera su decisión), la página alma/proyectos.html (acción
       proyectosVer, solo el administrador principal) y Pendientes: una tarjeta por proyecto de una sesión que lo espera
       a él (los de Claudio de la app ya tienen su tarjeta de microproyecto).
   Nada personal: el robot rechaza correos, teléfonos, códigos de reserva y llaves en cualquier campo.
   Tarjetas inteligentes (Juan, 15-dic-2026: «un sí no responde a la pregunta, no es inteligente… tienen que haber datos,
   estadísticas, filtros, quitar los que ya se hicieron»). Cada proyecto tiene su TIPO (regTipo_) y sus botones salen de él:
     · decidir: una o varias preguntas, cada una con sus opciones (la recomendada marcada) → un botón por opción;
     · probar: su guion de Prueba guiada → «Probar ahora» y «Ya lo probé»;
     · desbloquear: los pasos que Juan tiene que hacer → «Ver los pasos» y «Ya lo hice»;
     · revisar: un borrador o enlace que Juan aprueba → «Abrir» y «Aprobado» · «Necesita cambios»;
     · informativo: espera a Juan sin pregunta clara (filas viejas): no cuenta como decisión ni lleva «Sí»;
     · en marcha (lo lleva otro) y hecho (listo, unido, cerrado o archivado): fuera de lo que espera a Juan.
   Pirámide, escalón 1: proyecto_upsert se niega a dejar algo «espera a Juan» sin pregunta y opciones, pasos o qué revisar
   (columna accion, regAccion_), y «listo» nunca espera a Juan. Lo terminado se archiva con su motivo (estado «archivado»,
   proyectos_limpiar: primero un ensayo que cuenta; nunca borra). */

var REG_ORIGEN_APP_ = 'app_claudio', REG_ORIGEN_SESION_ = 'sesion_claude_code';
var REG_ESFERAS_ = ['Propósito', 'Relaciones', 'Finanzas', 'Health', 'Comunidad', 'Esencia'];
var REG_ESFERA_K_ = { 'Propósito': 'proposito', Relaciones: 'relaciones', Finanzas: 'finanzas', Health: 'health', Comunidad: 'comunidad', Esencia: 'espiritualidad' };
var REG_ESTADOS_ = ['en trabajo', 'espera a Juan', 'por probar', 'espera a Claudio', 'espera externa', 'bloqueado', 'en pausa', 'listo', 'unido', 'cerrado', 'archivado'];
var REG_FIN_ = ['unido', 'cerrado', 'archivado'];
/* Los tipos de tarjeta (regTipo_): los tres primeros son lo que espera a Juan; probar va en su propia cuenta. */
var REG_TIPOS_ = ['decidir', 'revisar', 'desbloquear', 'probar', 'informativo', 'en marcha', 'hecho'];
var REG_TIPOS_JUAN_ = ['decidir', 'revisar', 'desbloquear'];
var REG_VENCE_DIAS_ = 14;   // sin movimiento en 14 días y sin pregunta: se propone archivar (nunca solo)
var REG_SI_SUELTO_ = /^(si|no|ok|okay|dale|va|listo|claro|perfecto|de acuerdo)$/;
var REG_QUIEN_ = ['Juan', 'Claudio', 'sesión', 'externo'];
var REG_PAGINA_ = 'https://hub.spacioam.com/alma/proyectos.html';
var REG_DONDE_MAX_ = 12;

function regNorm_(t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }
/* «proposito», «Propósito», «salud», «espiritualidad» → el nombre de la esfera; '' si no es ninguna. */
function regEsfera_(x) {
  var n = regNorm_(x); if (!n) return '';
  var alias = { salud: 'Health', espiritualidad: 'Esencia' };
  if (alias[n]) return alias[n];
  return REG_ESFERAS_.filter(function (e) { return regNorm_(e) === n || REG_ESFERA_K_[e] === n; })[0] || '';
}
function regEstadoNorm_(x) {
  var n = regNorm_(x).replace(/^esperando/, 'espera'); if (!n) return '';
  var alias = { 'trabajo': 'en trabajo', 'en curso': 'en trabajo', 'espera juan': 'espera a Juan', 'espera claudio': 'espera a Claudio', 'espera': 'espera externa',
    'espera a externo': 'espera externa', 'pausa': 'en pausa', 'pausado': 'en pausa', 'hecho': 'listo', 'cerrada': 'cerrado',
    'probar': 'por probar', 'prueba': 'por probar', 'para probar': 'por probar', 'archivar': 'archivado', 'archivada': 'archivado' };
  if (alias[n]) return alias[n];
  return REG_ESTADOS_.filter(function (e) { return regNorm_(e) === n; })[0] || '';
}
function regQuien_(x) {
  var n = regNorm_(x); if (!n || n === 'nadie' || n === '-') return '';
  if (/^(sesion|claude code|sesion de claude code|claude)$/.test(n)) return 'sesión';
  return REG_QUIEN_.filter(function (q) { return regNorm_(q) === n; })[0] || null;   // null: no es válido
}
/* Datos personales o llaves: la razón, o '' si está limpio. */
function regPersonal_(t) {
  var s = String(t == null ? '' : t);
  if (/[\w.+-]+@[\w-]+\.[\w.-]+/.test(s)) return 'un correo';
  if (/\+\d[\d\s().-]{7,}\d/.test(s) || /(^|[^\w\/#.-])\d{8,}(?![\w\/])/.test(s) || /(^|\s)\d{4}[ -]\d{4}(\s|$|[.,;])/.test(s)) return 'un teléfono';
  if (/\bHM[A-Z0-9]{8}\b/.test(s)) return 'un código de reserva';
  if (/\b(sk-[A-Za-z0-9_-]{12,}|sk_(live|test)_[A-Za-z0-9]{12,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xox[abprs]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,}|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}|dsbot-[A-Za-z0-9_-]{8,})/.test(s)) return 'una llave';
  return '';
}
function regDueno_() { var d = ''; try { d = PropertiesService.getScriptProperties().getProperty('GITHUB_DUENO') || ''; } catch (e) {} return d || (typeof UNIR_DUENO_ !== 'undefined' ? UNIR_DUENO_ : 'jforce15-coder'); }
/* Dónde están las cosas: enlaces separados por coma. «Hub #994», «alma-app #177», «#888» (del Hub) y una ruta del repo
   («docs/specs/x.md») se vuelven su enlace de GitHub; un https queda igual. Lo demás se ignora (y se dice). */
function regDondeUno_(x) {
  var s = String(x || '').trim().replace(/[)\].,;]+$/, ''); if (!s) return '';
  if (/^https:\/\/[^\s]+$/i.test(s)) return s.slice(0, 300);
  var g = /^(hub|hub-spacioam|app|alma-app|alma)?\s*#\s*(\d{1,6})$/i.exec(s);
  if (g) return 'https://github.com/' + regDueno_() + '/' + (/^(app|alma-app|alma)$/i.test(g[1] || '') ? 'alma-app' : 'Hub-Spacioam') + '/issues/' + g[2];
  if (/^[\w.-]+(\/[\w.-]+)+\.[a-z]{1,5}$/i.test(s)) return 'https://github.com/' + regDueno_() + '/Hub-Spacioam/blob/main/' + s;
  return '';
}
function regDonde_(v) {
  var partes = Array.isArray(v) ? v : String(v || '').split(/\s*,\s*|\s*\n\s*/), out = [], ignorados = [];
  partes.forEach(function (p) {
    /* «Hub #994 #1003» o «alma-app #177 #182»: cada número con su repo */
    var m = /^(hub|hub-spacioam|app|alma-app|alma)\s+((?:#\s*\d+\s*)+)$/i.exec(String(p || '').trim());
    var piezas = m ? (m[2].match(/#\s*\d+/g) || []).map(function (n) { return m[1] + ' ' + n; }) : [p];
    piezas.forEach(function (x) { var u = regDondeUno_(x); if (u) { if (out.indexOf(u) < 0) out.push(u); } else if (String(x || '').trim()) ignorados.push(String(x).trim().slice(0, 60)); });
  });
  return { lista: out.slice(0, REG_DONDE_MAX_), ignorados: ignorados };
}
/* Para leer: «Hub #994», «App #177», «Artifact», el nombre del archivo o el dominio. */
function regEnlaceTexto_(u) {
  var g = /github\.com\/[^\/]+\/([^\/]+)\/(?:pull|issues)\/(\d+)/.exec(u);
  if (g) return (/alma-app/i.test(g[1]) ? 'App' : /hub/i.test(g[1]) ? 'Hub' : g[1]) + ' #' + g[2];
  var b = /github\.com\/[^\/]+\/[^\/]+\/blob\/[^\/]+\/(.+)$/.exec(u); if (b) return b[1].split('/').pop();
  if (/claude\.ai\/(code\/)?artifact\//.test(u)) return 'Artifact';
  if (/github\.com\/[^\/]+\/[^\/]+\/actions/.test(u)) return 'Build';
  var h = /^https:\/\/([^\/]+)/.exec(u); return h ? h[1].replace(/^www\./, '') : String(u).slice(0, 30);
}

/* ── Claudio de la app: su estado de microproyecto en palabras del registro ── */
function regEstadoApp_(m) {
  var E = MICRO_ESTADOS_, q = String(m.ultima_pregunta || '').replace(/\s+/g, ' ').trim();
  if (m.estado === E.pregunta && typeof decisionFalloTecnico_ === 'function' && decisionFalloTecnico_(q)) return { estado: 'bloqueado', quien: 'Claudio', falta: q.slice(0, 200) };   // técnico: no es de Juan Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md)
  if (m.estado === E.pregunta && /^claudio no pudo/i.test(q)) return { estado: 'bloqueado', quien: 'Juan', falta: q.slice(0, 200) };
  if (m.estado === E.pregunta) return { estado: 'espera a Juan', quien: 'Juan', falta: (q || 'Responder a Claudio').slice(0, 200) };
  if (m.estado === E.listo) return { estado: 'listo', quien: 'Claudio', falta: 'Unir y publicar' };
  if (m.estado === E.unido) return { estado: 'unido', quien: '', falta: '' };
  if (m.estado === E.cerrado) return { estado: 'cerrado', quien: '', falta: '' };
  return { estado: 'en trabajo', quien: 'Claudio', falta: 'Claudio está trabajando' };
}
/* Al guardar un microproyecto (microGuardar_): lo de Claudio de la app llena solo esfera, área, qué falta y quién espera. */
function regDerivar_(m) {
  if (!m) return m;
  if (m.origen === REG_ORIGEN_SESION_) return m;   // lo de una sesión lo escribe la sesión
  m.origen = REG_ORIGEN_APP_;
  m.esfera = regEsfera_(m.esfera) || 'Propósito';
  m.area = String(m.area || '').trim() || 'Spacio AM › Desarrollo';
  var d = regEstadoApp_(m); m.quien_espera = d.quien; m.que_falta = d.falta;
  return m;
}

/* ── Leer ── */
function regVista_(m) {
  var app = m.origen !== REG_ORIGEN_SESION_, d = app ? regEstadoApp_(m) : null;
  /* Un microproyecto de Claudio unido con su guion espera su prueba (pruebaguiada.js): «por probar», no «unido». */
  if (app && m.guion && m.estado === MICRO_ESTADOS_.unido && (!m.prueba || m.prueba.estado === 'a medias')) d = { estado: 'por probar', quien: 'Juan', falta: 'Probarlo (' + ((m.guion.pasos || []).length) + ' pasos)' };
  var enl = (app ? [m.issue, m.pr] : []).concat(regDonde_(m.donde).lista).filter(Boolean);
  enl = enl.filter(function (u, i) { return enl.indexOf(u) === i; });
  var h = (m.ajustes || []).slice(-1)[0];
  var ruta = proyectoRuta_({ nombre: m.nombre, area: m.area, esfera: m.esfera, origen: m.origen || REG_ORIGEN_APP_ });   // la función única (proyectoruta.js)
  /* Lo de Claudio de la app: su pregunta (con o sin opciones) es «decidir»; «Claudio no pudo…», «desbloquear». */
  var acc = app ? null : (m.accion || null);
  if (app && d.estado === 'bloqueado') acc = { preguntas: [], pasos: [d.falta], url: '', revisar: '', pasa: 'Claudio no pudo seguir', si_no: 'Claudio sigue parado' };
  else if (app && m.estado === MICRO_ESTADOS_.pregunta) acc = { preguntas: [{ k: 'q1', p: String(m.ultima_pregunta || 'Claudio te pregunta algo').slice(0, 300), o: (m.opciones || []).slice(0, 5), r: 0 }], pasos: [], url: '', revisar: '', pasa: '', si_no: 'Claudio no sigue hasta que contestes' };
  var vista = { id: m.id, nombre: m.nombre, esfera: regEsfera_(m.esfera) || 'Propósito', area: String(m.area || '').trim() || (app ? 'Spacio AM › Desarrollo' : 'Sin área'),
    ruta: ruta, proyecto: ruta.proyecto, subproyecto: ruta.subproyecto,
    origen: app ? REG_ORIGEN_APP_ : REG_ORIGEN_SESION_, estado: app ? d.estado : (regEstadoNorm_(m.estado) || 'en trabajo'),
    que_falta: app ? d.falta : String(m.que_falta || ''), quien_espera: app ? d.quien : (regQuien_(m.quien_espera) || ''),
    donde: enl.map(function (u) { return { url: u, t: regEnlaceTexto_(u) }; }), actualizado: Number(m.actualizado) || 0,
    ultimo: h ? { de: h.de, texto: String(h.texto || '').slice(0, 300), ts: Number(h.ts) || 0 } : null, quien: String(m.quien || ''),
    pregunta: (app && m.estado === MICRO_ESTADOS_.pregunta ? String(m.ultima_pregunta || '').slice(0, 240) : ''),   // la pregunta y sus opciones: el Registro las pinta como botones (#1576)
    opciones: (app && m.estado === MICRO_ESTADOS_.pregunta ? (m.opciones || []).slice(0, 5) : []),
    guion: m.guion || null, prueba: m.prueba ? { estado: m.prueba.estado || '', id: m.prueba.id || '', ts: Number(m.prueba.ts) || 0 } : null,
    anotaciones: pruebaAnotaciones_(m), kit: m.kit ? { id: m.kit.id, fase: m.kit.fase, veredicto: m.kit.veredicto || '' } : null,   // lo que Juan anotó o eligió en la prueba (pruebaguiada.js, #1220)
    accion: acc };
  vista.tipo = regTipo_(vista);
  return vista;
}
/* El campo «kit» de una fila, limpio: ids en minúsculas con guiones, fechas o «saltada», sin texto libre. */
function regKit_(k) {
  var ID = /^[a-z0-9]+(-[a-z0-9]+)*$/, id = String(k.id || ''), fase = String(k.fase || ''), h = {};
  if (!ID.test(id) || !ID.test(fase)) return null;
  Object.keys(k.hechas || {}).forEach(function (f) { var v = String(k.hechas[f]); if (ID.test(f) && /^(\d{4}-\d{2}-\d{2}|saltada)$/.test(v)) h[f] = v; });
  var o = { id: id, fase: fase, hechas: h };
  if (k.veredicto) o.veredicto = String(k.veredicto).slice(0, 40);
  if (/^(alma|sesion)$/.test(String(k.por || ''))) o.por = k.por;
  return o;
}
/* ── Tarjetas inteligentes: lo que se le pide a Juan (columna accion) ──
   Entra por proyecto_upsert: «pregunta» + «opciones» (2 a 5) + «recomendada» (número desde 0 o el texto; por defecto la
   primera), o «preguntas»: [{pregunta, opciones, recomendada}] (hasta 5, cada una con su botón); «pasos» (1 a 8, lo que
   Juan hace; «url» donde se hace); «revisar» (el https del borrador o enlace que aprueba); y su contexto en una línea:
   «que_pasa» (la situación) y «si_no» (qué pasa si no decide). Un tipo por tarjeta. Devuelve { ok, accion } o { ok:false,
   error }; { ok:true, nada:true } si el pedido no trae nada de esto. */
function regTxt_(t, n) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, n); }
/* Un paso puede venir como texto o como { texto | haces | paso | titulo }: siempre queda su texto, nunca «[object Object]». */
function regPasoDe_(x) { if (!x || typeof x !== 'object') return x; return ['texto', 'haces', 'paso', 'titulo', 'que'].map(function (k) { return typeof x[k] === 'string' ? x[k] : ''; }).filter(Boolean)[0] || ''; }
function regAccion_(b, antes) {
  b = b || {};
  var hay = ['pregunta', 'preguntas', 'opciones', 'pasos', 'revisar', 'que_pasa', 'si_no', 'url'].some(function (k) { return b[k] != null && b[k] !== ''; });
  if (!hay) return { ok: true, nada: true };
  var a = { preguntas: [], pasos: [], url: '', revisar: '', pasa: '', si_no: '' };
  if (antes) Object.keys(a).forEach(function (k) { if (antes[k] != null) a[k] = antes[k]; });
  var lista = Array.isArray(b.preguntas) ? b.preguntas : b.pregunta != null && b.pregunta !== '' ? [{ pregunta: b.pregunta, opciones: b.opciones, recomendada: b.recomendada }] : null;
  if (!lista && b.opciones != null) return { ok: false, error: 'Las opciones van con su «pregunta».' };
  if (lista) {
    if (!lista.length || lista.length > 5) return { ok: false, error: 'De 1 a 5 preguntas por tarjeta (si son más, son otro proyecto).' };
    var qs = [];
    for (var i = 0; i < lista.length; i++) {
      var q = lista[i] || {}, pt = regTxt_(q.pregunta, 300), ops = (Array.isArray(q.opciones) ? q.opciones : []).map(function (o) { return regTxt_(o, 80); }).filter(Boolean);
      if (pt.length < 6) return { ok: false, error: 'Cada pregunta lleva su texto («¿Borro las fotos viejas de este apartamento?»).' };
      if (ops.length < 2 || ops.length > 5) return { ok: false, error: 'La pregunta «' + pt.slice(0, 60) + '» lleva de 2 a 5 opciones, cada una con su texto (nunca un «Sí» suelto).' };
      var r = q.recomendada, ri = 0;
      if (typeof r === 'number' || /^\d+$/.test(String(r == null ? '' : r))) ri = Number(r);
      else if (r != null && r !== '') ri = ops.map(regNorm_).indexOf(regNorm_(r));
      if (ri < 0 || ri >= ops.length) return { ok: false, error: 'La recomendada de «' + pt.slice(0, 60) + '» no es una de sus opciones.' };
      qs.push({ k: 'q' + (i + 1), p: pt, o: ops, r: ri });
    }
    a.preguntas = qs; a.pasos = []; a.revisar = '';
  }
  if (b.pasos != null && b.pasos !== '') {
    var ps = (Array.isArray(b.pasos) ? b.pasos : String(b.pasos).split(/\n+/)).map(function (x) { return regTxt_(regPasoDe_(x), 200); }).filter(Boolean);
    if (!ps.length || ps.length > 8) return { ok: false, error: 'Los pasos para desbloquear van de 1 a 8, cada uno lo que Juan hace («Abre Ajustes › Llaves y pega la llave de…»).' };
    if (lista) return { ok: false, error: 'Una tarjeta, un tipo: preguntas o pasos, no los dos (sepáralos en dos proyectos).' };
    a.pasos = ps; a.preguntas = []; a.revisar = '';
  }
  if (b.revisar != null && b.revisar !== '') {
    var rv = regDondeUno_(b.revisar); if (!/^https:/.test(rv)) return { ok: false, error: '«revisar» es el enlace https de lo que Juan aprueba (el borrador, el PR o la página).' };
    if (lista || (b.pasos != null && b.pasos !== '')) return { ok: false, error: 'Una tarjeta, un tipo: revisar va solo.' };
    a.revisar = rv; a.preguntas = []; a.pasos = [];
  }
  if (b.url != null && b.url !== '') { var u = regDondeUno_(b.url); if (!/^https:/.test(u)) return { ok: false, error: '«url» es el enlace https donde se hacen los pasos.' }; a.url = u; }
  if (b.que_pasa != null) a.pasa = regTxt_(b.que_pasa, 200);
  if (b.si_no != null) a.si_no = regTxt_(b.si_no, 200);
  return { ok: true, accion: a };
}
function regAccionPide_(a) { return !!(a && ((a.preguntas || []).length || (a.pasos || []).length || a.revisar)); }
function regPruebaPendiente_(p) { return !!(p.guion && (p.guion.pasos || []).length && (!p.prueba || !p.prueba.estado || p.prueba.estado === 'a medias')); }
/* El tipo de la tarjeta (una sola función: la página, Pendientes, el robot y las cuentas la usan). */
function regTipo_(p) {
  if (REG_FIN_.indexOf(p.estado) >= 0) return 'hecho';
  if (p.quien_espera !== 'Juan') return p.estado === 'listo' ? 'hecho' : 'en marcha';
  if (p.estado === 'por probar') return 'probar';
  var a = p.accion || {};
  if ((a.preguntas || []).length) return 'decidir';
  if ((a.pasos || []).length) return 'desbloquear';
  if (a.revisar) return 'revisar';
  if (regPruebaPendiente_(p)) return 'probar';   // un «listo» viejo que solo espera su prueba
  return 'informativo';
}
function regAbierto_(p) { return REG_FIN_.indexOf(p.estado) < 0; }
/* Lo que espera a Juan: decidir, revisar o desbloquear. Una prueba va aparte (pruebaguiada.js); lo que no trae pregunta
   clara (informativo) y lo hecho no cuentan. */
function regEsperaJuan_(p) { return REG_TIPOS_JUAN_.indexOf(p.tipo || regTipo_(p)) >= 0; }
function regPorProbar_(p) { return (p.tipo || regTipo_(p)) === 'probar'; }
/* f: { abiertos (true por defecto), proyecto («Alma App», «alma» o «Alma App › Voz»), esfera (solo archivos), quien_espera,
   origen, tipo (decidir, revisar, desbloquear, probar, informativo, en marcha, hecho; «juan» = los tres primeros),
   email (lo de Claudio de la app, solo de esa persona) } */
function regLista_(f) {
  f = f || {};
  var abiertos = f.abiertos !== false && f.abiertos !== 'no' && f.abiertos !== 0, esf = regEsfera_(f.esfera), qui = f.quien_espera ? regQuien_(f.quien_espera) : null;
  var ori = /sesion|code/i.test(String(f.origen || '')) ? REG_ORIGEN_SESION_ : /app|claudio/i.test(String(f.origen || '')) ? REG_ORIGEN_APP_ : '';
  var tipo = regNorm_(f.tipo).replace('en_marcha', 'en marcha');
  var email = String(f.email || '').toLowerCase(), fp = String(f.proyecto || '').split(PROYECTO_SEP_), fP = fp[0] ? proyectoDe_(fp[0]) : null, fS = proyectoNorm_(fp[1] || '');
  var l = microFilasTodas_().map(regVista_).filter(function (p) {
    if (email && p.origen === REG_ORIGEN_APP_ && p.quien.toLowerCase() !== email) return false;
    if (abiertos && !regAbierto_(p)) return false;
    if (esf && p.esfera !== esf) return false;
    if (fp[0] && (!fP || p.ruta.k !== fP.k || (fS && proyectoNorm_(p.ruta.subproyecto) !== fS))) return false;
    if (f.quien_espera && qui !== null && p.quien_espera !== qui) return false;
    if (ori && p.origen !== ori) return false;
    if (tipo && (tipo === 'juan' ? REG_TIPOS_JUAN_.indexOf(p.tipo) < 0 : p.tipo !== tipo)) return false;
    return true;
  });
  return l.sort(function (a, b) { return (regEsperaJuan_(b) ? 1 : 0) - (regEsperaJuan_(a) ? 1 : 0) || b.actualizado - a.actualizado; });
}
/* Para la vista: «Esperan tu decisión» primero y luego Proyecto › Subproyecto (proyectoAgrupar_, la función única).
   Nunca por esfera (Juan, 8-dic-2026). */
function regAgrupar_(l) {
  var proyectos = proyectoAgrupar_(l).map(function (g) {
    var todos = []; g.subs.forEach(function (z) { todos = todos.concat(z.items); });
    return { k: g.k, proyecto: g.proyecto, tono: g.tono, total: todos.length, espera: todos.filter(regEsperaJuan_).length,
      subs: g.subs.map(function (z) { return { subproyecto: z.subproyecto, proyectos: z.items }; }) };
  });
  return { espera: l.filter(regEsperaJuan_), proyectos: proyectos, total: l.length };
}
/* Los datos de arriba de la pantalla (sobre TODO el registro, también lo cerrado): cuántos de cada tipo, cuántos se
   cerraron esta semana (y cuántos de esos cerró Alma sola), el más viejo que espera a Juan y cuántos llevan 14 días quietos. */
function regDias_(p, ahora) { return p.actualizado ? Math.max(0, Math.floor(((ahora || Date.now()) - p.actualizado) / 864e5)) : 0; }
function regCuentas_(l, ahora) {
  ahora = ahora || Date.now();
  var c = { decidir: 0, revisar: 0, desbloquear: 0, probar: 0, informativo: 0, en_marcha: 0, hecho: 0, cerrados_semana: 0, cerrados_solos: 0, quietos: 0, te_esperan: 0, mas_viejo: null };
  l.forEach(function (p) {
    var t = p.tipo || regTipo_(p); c[t.replace(' ', '_')]++;
    if (t === 'hecho' && p.actualizado && ahora - p.actualizado < 7 * 864e5) { c.cerrados_semana++; if (p.ultimo && String(p.ultimo.texto).indexOf(RCZ_TXT_) === 0) c.cerrados_solos++; }   // los que Alma cerró sola (registrocierre.js)
    if (t !== 'hecho' && t !== 'probar' && regDias_(p, ahora) >= REG_VENCE_DIAS_ && !regAccionPide_(p.accion)) c.quietos++;
    if (REG_TIPOS_JUAN_.indexOf(t) >= 0) { c.te_esperan++; if (!c.mas_viejo || p.actualizado < c.mas_viejo.ts) c.mas_viejo = { id: p.id, nombre: p.nombre, tipo: t, dias: regDias_(p, ahora), ts: p.actualizado }; }
  });
  return c;
}
/* Una tarjeta para la pantalla: lo justo, con su tipo, su contexto en una línea y lo que se contesta. */
function regTarjetaVista_(p, ahora) {
  var a = p.accion || {}, o = { id: p.id, rid: regAccionDe_(p).rid, nombre: p.nombre, ruta: p.ruta, tipo: p.tipo, estado: p.estado,
    quien_espera: p.quien_espera, origen: p.origen, actualizado: p.actualizado, dias: regDias_(p, ahora), que_falta: p.que_falta, donde: p.donde,
    pasa: a.pasa || '', si_no: a.si_no || '', preguntas: a.preguntas || [], pasos: a.pasos || [], url: a.url || '', revisar: a.revisar || '' };
  if (p.tipo === 'probar') { o.prueba_url = 'https://hub.spacioam.com/alma/inicio.html?prueba=pr:' + encodeURIComponent(p.id); o.prueba_pasos = ((p.guion && p.guion.pasos) || []).length; o.prueba_estado = (p.prueba && p.prueba.estado) || ''; }
  if (p.ultimo && p.ultimo.texto) o.ultimo = { de: p.ultimo.de, texto: p.ultimo.texto.slice(0, 200), ts: p.ultimo.ts };
  return o;
}
/* Lo corto: para Claudio (claudio_estado) y el cuadro del Panel de Claudio. */
function regCorto_(p) {
  var o = { nombre: p.nombre, ruta: p.ruta.texto, estado: p.estado, origen: p.origen === REG_ORIGEN_SESION_ ? 'sesión de Claude Code' : 'Claudio de la app' };
  if (p.que_falta) o.que_falta = String(p.que_falta).slice(0, 160);
  if (p.quien_espera) o.quien_espera = p.quien_espera;
  return o;
}
function regResumen_(adm) {
  var l = regLista_({ email: adm && adm.email }), espera = l.filter(regEsperaJuan_);
  return { abiertos: l.length, espera: espera.length, por_probar: l.filter(regPorProbar_).length, nombres: espera.slice(0, 3).map(function (p) { return claudioPanelTexto_(p.nombre, 40); }).filter(Boolean), pagina: 'proyectos.html' };
}

/* ── Escribir (robot dsBot · proyecto_upsert): crea o actualiza; nunca borra ── */
function regBuscar_(todas, b) {
  var id = String(b.id || '').trim();
  if (id) return todas.filter(function (m) { return m.id === id; })[0] || null;
  var n = regNorm_(b.nombre), area = regNorm_(b.area);
  return todas.filter(function (m) { return m.origen === REG_ORIGEN_SESION_ && regNorm_(m.nombre) === n && (!area || !m.area || regNorm_(m.area) === area); })[0] || null;
}
function regUpsert_(b) {
  b = b || {};
  var campos = ['nombre', 'esfera', 'area', 'proyecto', 'subproyecto', 'ruta', 'estado', 'que_falta', 'quien_espera', 'nota', 'pregunta', 'opciones', 'pasos', 'que_pasa', 'si_no'], malo = '', guion = null;
  if (Array.isArray(b.preguntas)) b.preguntas.forEach(function (q) { if (!malo && q) { var rq = regPersonal_([q.pregunta].concat(q.opciones || []).join(' ')); if (rq) malo = 'preguntas trae ' + rq; } });
  campos.concat(['donde']).forEach(function (k) { if (!malo && b[k] != null) { var r = regPersonal_(Array.isArray(b[k]) ? b[k].join(' ') : b[k]); if (r) malo = k + ' trae ' + r; } });
  if (malo) return { ok: false, error: 'Nada personal en el registro: ' + malo + '.' };
  if (!String(b.id || '').trim() && !String(b.nombre || '').trim()) return { ok: false, error: 'Falta id o nombre.' };
  if (b.esfera != null && b.esfera !== '' && !regEsfera_(b.esfera)) return { ok: false, error: 'Esfera no válida (es opcional, solo para archivos): usa ' + REG_ESFERAS_.join(', ') + '.' };
  /* Proyecto › Subproyecto (Decisión 018): «proyecto» + «subproyecto», o «ruta»: «Alma App › Voz». El proyecto es uno del
     catálogo (proyectoruta.js); el subproyecto puede ser nuevo. Queda escrito en la columna area. */
  var rp = b.ruta ? String(b.ruta).split(PROYECTO_SEP_) : [b.proyecto, b.subproyecto], rutaB = '';
  if (rp[0] != null && String(rp[0]).trim()) {
    var RP = proyectoDe_(rp[0]); if (!RP) return { ok: false, error: 'Proyecto no válido: usa ' + PROYECTOS_.map(function (x) { return x.n; }).join(', ') + ' (y el subproyecto, p. ej. «Alma App › Voz»).' };
    var rs = String(rp[1] || '').trim(), zs = proyectoSubDe_(RP, rs); rutaB = RP.n + ' › ' + (zs ? zs.n : rs ? rs.charAt(0).toUpperCase() + rs.slice(1, 50) : RP.defecto);
  }
  if (b.estado != null && b.estado !== '' && !regEstadoNorm_(b.estado)) return { ok: false, error: 'Estado no válido: usa ' + REG_ESTADOS_.join(', ') + '.' };
  if (b.quien_espera != null && b.quien_espera !== '' && regQuien_(b.quien_espera) === null) return { ok: false, error: 'quien_espera no válido: usa ' + REG_QUIEN_.join(', ') + ' o vacío.' };
  if (b.guion != null && b.guion !== '') { var gv = pruebaGuion_(b.guion, { banco: true }); if (!gv.ok) return { ok: false, error: gv.error + ' Forma: {"banco":"id de prueba_visual_subir","pasos":[{"haces","deberia","donde":"app|pagina|ipad","senal","visual"?}],"necesita","minutos","build"}; una prueba ya en la app: {"en_app":true,"pasos":[…],"muestra"?:{"tipo":"foto|video","id"|"url"}}.' }; guion = gv.guion; }   // la prueba se hace ahí mismo, en su banco (pruebaguiada.js, #1213)
  /* Pirámide, escalón 1 (#1063): lo que solo espera una prueba no se guarda como «espera a Juan» ni «listo». */
  var estB = b.estado ? regEstadoNorm_(b.estado) : '';
  if (estB === 'archivado' && !String(b.nota || '').trim()) return { ok: false, error: 'Archivar lleva su motivo en «nota» («Terminado: ya está unido y probado»). Nada se borra.' };
  if ((estB === 'espera a Juan' || estB === 'listo') && pruebaSoloProbar_(b.que_falta)) return { ok: false, error: 'Lo que falta es solo probar: usa estado «por probar» con su guion (2 a 6 pasos: haces, deberia, donde, senal; necesita, minutos y build). Así sale en la pestaña Pruebas y no suma a los pendientes de Juan.' };
  /* Pirámide, escalón 1: una prueba con su banco solo sale en Pruebas si está «por probar». Guardada como «espera a Juan»
     (p. ej. porque además hay que elegir A · B · C) no aparece en Pruebas y Juan no la encuentra (3-dic-2026). */
  if (b.guion && typeof b.guion === 'object' && String(b.guion.banco || '').trim() && estB && estB !== 'por probar') return { ok: false, error: 'Una prueba con su banco va en estado «por probar»: solo así sale en Pruebas. Si además hay que elegir (A · B · C), se elige en el mismo banco y la respuesta llega con el resultado de la prueba.' };
  var soltar = null; try { soltar = candadoTomar_(10000, { lanzar: true }); } catch (e) { return { ok: false, error: String(e.message || e) }; }
  try {
    MICRO_LEIDAS_ = null;   // con el candado: la lectura fresca
    var todas = microFilasTodas_(), m = regBuscar_(todas, b), nuevo = !m, cambios = [], dn = b.donde != null ? regDonde_(b.donde) : null;
    if (nuevo && String(b.id || '').trim() && !String(b.nombre || '').trim()) return { ok: false, error: 'No existe ese id.' };
    if (nuevo) {
      m = { id: 'pj' + Date.now().toString(36) + Math.floor(Math.random() * 1e3), nombre: '', estado: 'en trabajo', creado: Date.now(), actualizado: Date.now(), quien: '', issue: '', pr: '', rama: '', sesion: '',
        ajustes: [], ultima_pregunta: '', opciones: [], parte: 1, unido: '', nivel: '', tema_id: '', esfera: 'Propósito', area: '', origen: REG_ORIGEN_SESION_, que_falta: '', quien_espera: '', donde: '' };
    }
    var app = m.origen !== REG_ORIGEN_SESION_;
    var poner = function (k, v, etiqueta) { if (v == null) return; v = String(v).trim(); if (String(m[k] || '') === v) return; m[k] = v; cambios.push(etiqueta + ': ' + (v || '—')); };
    if (b.nombre != null && String(b.nombre).trim() && !app) poner('nombre', String(b.nombre).trim().slice(0, 80), 'nombre');
    if (b.esfera) poner('esfera', regEsfera_(b.esfera), 'esfera');
    if (rutaB) poner('area', rutaB, 'proyecto');
    else if (b.area != null) poner('area', String(b.area).replace(/\s*>\s*/g, ' › ').slice(0, 80), 'área');
    var ignorado = [];
    if (!app) {
      var est = b.estado ? regEstadoNorm_(b.estado) : '';
      if (est) poner('estado', est, 'estado');
      if (!est && b.que_falta != null && pruebaSoloProbar_(b.que_falta) && /^(espera a Juan|listo)$/.test(regEstadoNorm_(m.estado))) return { ok: false, error: 'Lo que falta es solo probar: manda también estado «por probar» con su guion.' };
      if (guion) {
        var bAntes = pruebaBuildNum_(m.guion && m.guion.build), bNueva = pruebaBuildNum_(guion.build);
        if (bAntes && bNueva && bNueva < bAntes) return { ok: false, error: 'Ya hay una prueba de este proyecto con una build más nueva (' + m.guion.build + ').' };
        var bancoViejo = m.guion && m.guion.banco && m.guion.banco !== guion.banco ? m.guion.banco : '';
        m.guion = guion; m.prueba = null; cambios.push('guion: ' + guion.pasos.length + ' pasos' + (guion.build ? ' · build ' + guion.build : ''));   // la nueva reemplaza a la vieja: no se apilan
        /* Su banco viejo no queda suelto en Pruebas como otro prototipo del mismo tema (Juan, 7-dic-2026): se archiva */
        if (bancoViejo && !todas.some(function (x) { return x.id !== m.id && x.guion && x.guion.banco === bancoViejo; })) { try { pruebasArchivar_(['pv:' + bancoViejo]); cambios.push('banco viejo archivado'); } catch (e) { console.error('pruebasArchivar_: ' + e); } }
      }
      var estF = regEstadoNorm_(m.estado);
      if (estF === 'por probar' && !(m.guion && m.guion.pasos && m.guion.pasos.length)) return { ok: false, error: 'Una prueba («por probar») lleva su guion con su banco de prueba: {"banco":"id de prueba_visual_subir","pasos":[{"haces","deberia","donde","senal"}] (2 a 6), "necesita", "minutos", "build"}.' };
      if (est === 'por probar' && b.quien_espera == null) poner('quien_espera', 'Juan', 'espera');
      if (est === 'por probar' && b.que_falta == null) poner('que_falta', 'Probarlo (' + m.guion.pasos.length + ' pasos)', 'falta');
      if (b.que_falta != null) poner('que_falta', String(b.que_falta).slice(0, 300), 'falta');
      var qe = b.quien_espera != null ? regQuien_(b.quien_espera) : undefined;
      if (qe === undefined && nuevo) qe = { 'por probar': 'Juan', 'espera a Juan': 'Juan', 'espera a Claudio': 'Claudio', 'en trabajo': 'sesión', 'espera externa': 'externo' }[est || 'en trabajo'] || '';
      if (qe !== undefined) poner('quien_espera', qe || '', 'espera');
      if (est === 'archivado' && b.quien_espera == null) poner('quien_espera', '', 'espera');
      /* La tarjeta inteligente: pregunta con opciones, pasos o qué revisar (regAccion_). */
      var ac = regAccion_(b, m.accion);
      if (!ac.ok) return { ok: false, error: ac.error };
      if (!ac.nada && JSON.stringify(ac.accion) !== JSON.stringify(m.accion || null)) { m.accion = ac.accion; cambios.push('tarjeta: ' + (ac.accion.preguntas.length ? ac.accion.preguntas.length + (ac.accion.preguntas.length === 1 ? ' pregunta' : ' preguntas') : ac.accion.pasos.length ? ac.accion.pasos.length + ' pasos' : ac.accion.revisar ? 'revisar' : 'contexto')); }
      /* Pirámide, escalón 1 (15-dic-2026): nada espera a Juan sin una pregunta clara, y lo listo no espera a nadie. */
      var toca = nuevo || !ac.nada || ['estado', 'quien_espera', 'que_falta'].some(function (k) { return b[k] != null; });
      var estN = regEstadoNorm_(m.estado), qN = regQuien_(m.quien_espera) || '';
      if (toca && estN === 'listo' && qN === 'Juan') return { ok: false, error: '«Listo» es terminado: no espera a Juan. Si falta que lo pruebe, estado «por probar» con su guion; si falta que decida, «espera a Juan» con pregunta y opciones; si falta que haga algo, «bloqueado» con sus pasos.' };
      if (toca && qN === 'Juan' && estN !== 'por probar' && REG_FIN_.indexOf(estN) < 0 && !regAccionPide_(m.accion)) return { ok: false, error: 'Para que espere a Juan, dile qué contestar: «pregunta» con 2 a 5 «opciones» (y «recomendada»), o «preguntas»: [{pregunta, opciones, recomendada}] si son varias; «pasos» si tiene que hacer algo (con «url»); o «revisar» con el enlace de lo que aprueba. Y su contexto: «que_pasa» y «si_no» (qué pasa si no decide). Un «Sí» suelto no responde nada.' };
      if (qN !== 'Juan' && regAccionPide_(m.accion)) { m.accion = null; cambios.push('tarjeta: —'); }   // ya no espera a Juan: sus botones se van
    } else {
      ['estado', 'que_falta', 'quien_espera', 'pregunta', 'preguntas', 'pasos', 'revisar'].forEach(function (k) { if (b[k] != null) ignorado.push(k); });   // lo lleva su microproyecto
      if (guion) { m.guion = guion; m.prueba = null; cambios.push('guion: ' + guion.pasos.length + ' pasos'); }   // su prueba al unirse (pruebaguiada.js)
    }
    if (dn) {
      var antes = regDonde_(m.donde).lista, lista = b.donde_reemplazar ? dn.lista : antes.concat(dn.lista.filter(function (u) { return antes.indexOf(u) < 0; }));
      var txt = lista.slice(0, REG_DONDE_MAX_).join(', ');
      if (txt !== String(m.donde || '')) { m.donde = txt; cambios.push('dónde: ' + dn.lista.map(regEnlaceTexto_).join(', ')); }
    }
    /* El estado de un kit (kitsalma.js · Alma usa los kits, 4-dic-2026): kit, fase, fases hechas y veredicto. */
    if (b.kit && typeof b.kit === 'object' && !app) {
      var kn = regKit_(b.kit);
      if (!kn) return { ok: false, error: 'kit va como {"id","fase","hechas":{fase:fecha},"veredicto"?} en minúsculas con guiones.' };
      if (JSON.stringify(kn) !== JSON.stringify(m.kit || null)) { m.kit = kn; cambios.push('kit: ' + kn.id + ' · ' + (kn.veredicto || kn.fase)); }
    }
    var nota = String(b.nota || '').replace(/\s+/g, ' ').trim().slice(0, 600);
    if (!nota && !cambios.length && !nuevo) return { ok: true, id: m.id, sin_cambios: true, proyecto: regVista_(m) };
    m.ajustes = (m.ajustes || []).concat([{ ts: Date.now(), de: 'sesion', texto: (nuevo ? 'Creado. ' : '') + (nota ? nota + (cambios.length ? ' · ' : '') : '') + cambios.join(' · ') }]);
    /* Toda prueba con su título corto (Juan, 17-dic-2026: 4 palabras): sin guion.titulo, el del nombre recortado, avisado */
    var tAuto = '';
    if (guion && m.guion && !m.guion.titulo) { m.guion.titulo = tAuto = tituloEnCuatro_(m.nombre); }
    microGuardar_(m);
    var out = { ok: true, id: m.id, creado: nuevo, proyecto: regVista_(m) };
    if (tAuto) out.aviso_titulo = 'Sin guion.titulo: arriba de la prueba se ve «' + tAuto + '». ' + TITULO_FORMA_ + ' Cámbialo con prueba_titulo.';
    if (m.guion && (m.guion.pasos || []).length) out.enlace = pruebaEnlace_('pr:' + m.id);   // el enlace directo a la prueba (Plataforma de pruebas, pruebahistorial.js)
    /* Decisión 075 (docs/decisiones/075-para-ti-lo-que-necesito-de-ti.md): solo las pruebas de elegir (A · B · C) van a Pendientes de Juan; la herramienta lo dice al guardarla */
    if (!app && m.guion && regEstadoNorm_(m.estado) === 'por probar' && pruebaTipo_(phGuion_(m)) !== 'elegir') out.aviso = 'Prueba de producto: no va al Centro de mando de Juan ni a pruebas_para_juan (solo las de elegir A · B · C). La prueban los bots después de unir; no le mandes su enlace.';   // el enlace directo a la prueba (Plataforma de pruebas, pruebahistorial.js)
    if (dn && dn.ignorados.length) out.donde_ignorados = dn.ignorados;
    if (ignorado.length) out.nota = 'Es de Claudio de la app: ' + ignorado.join(', ') + ' los lleva su microproyecto.';
    return out;
  } finally { try { if (soltar) soltar(); } catch (e) {} }
}
/* Robot dsBot · proyectos_listar { abiertos, proyecto, esfera (solo archivos), quien_espera, origen, agrupar } */
function regListarRobot_(b) {
  b = b || {};
  var l = regLista_({ abiertos: b.abiertos, proyecto: b.proyecto, esfera: b.esfera, quien_espera: b.quien_espera, origen: b.origen, tipo: b.tipo });
  var out = { ok: true, total: l.length, espera_juan: l.filter(regEsperaJuan_).length, cuentas: regCuentas_(l), proyectos: l.map(function (p) { var o = Object.assign({}, p); delete o.quien; o.actualizado = p.actualizado ? new Date(p.actualizado).toISOString() : ''; return o; }) };
  if (b.agrupar) out.grupos = regAgrupar_(out.proyectos);
  return out;
}

/* ── Juan: la página alma/proyectos.html (acción proyectosVer, solo el administrador principal) ── */
function regVerApi_(ses, b) {
  if (!ses) return { ok: false, error: VOZ_SIN_SESION_ };
  var adm = vozWebAdmin_(ses);
  if (!adm || !esAdminPrincipal_(adm)) return { ok: false, error: 'El registro de proyectos es solo para el administrador principal.' };
  var re = b && b.reabrir ? regCierreReabrir_(b.reabrir) : null;   // «Reabrir» del aviso del cierre automático (registrocierre.js)
  var ahora = Date.now(), todas = regLista_({ email: adm.email, abiertos: false });
  /* Lo hecho sale de la lista (Juan, 15-dic-2026: «quitar los que ya se hicieron»): solo con «Con lo hecho» (todos). */
  var l = todas.filter(function (p) { return (b && b.todos) || p.tipo !== 'hecho'; }).map(function (p) { return regTarjetaVista_(p, ahora); });
  /* Proyecto › Subproyecto en el orden del catálogo (proyectoAgrupar_): solo los ids, las tarjetas van una vez. */
  var grupos = regAgrupar_(l).proyectos.map(function (g) { return { k: g.k, proyecto: g.proyecto, tono: g.tono, total: g.total, espera: g.espera, subs: g.subs.map(function (z) { return { subproyecto: z.subproyecto, ids: z.proyectos.map(function (p) { return p.id; }) }; }) }; });
  return { ok: true, ahora: ahora, total: l.length, cuentas: regCuentas_(todas, ahora), tarjetas: l, proyectos: grupos, reabiertos: re };
}

/* ── Pendientes: una tarjeta por lo que una sesión le pide a Juan, en su Proyecto › Subproyecto (pendientes.js · pendItems_) ──
   Sus botones salen de su tipo (Juan, 15-dic-2026: «un sí no responde a la pregunta»): decidir → una tarjeta por pregunta
   con un botón por opción (id pj:<id>~<q>) y la recomendada como propuesta; desbloquear → sus pasos y «Ya lo hice»;
   revisar → «Abrir» y «Aprobado» · «Necesita cambios». Nunca un «Sí» suelto: sin opciones no hay responder. */
/* Puro: lo que Juan contesta en un proyecto y con qué id (pj: de una sesión, mp: de Claudio de la app), una pregunta por
   tarjeta (id pj:<id>~<q> si son varias). Lo usan las tarjetas del Centro de mando (regTarjetas_) y el Progreso de cada
   pedido (progresoAccion_): los mismos ids y las mismas opciones. Decisión 143 (docs/decisiones/143-progreso-por-secciones.md) */
function regAccionDe_(p) {
  p = p || {};
  var a = p.accion || {}, rid = (p.origen === REG_ORIGEN_SESION_ ? 'pj:' : 'mp:') + p.id, qs = a.preguntas || [], varias = qs.length > 1;
  return { tipo: p.tipo || '', rid: rid, pasa: a.pasa || '', si_no: a.si_no || '', pasos: (a.pasos || []).filter(function (s) { return s !== '[object Object]'; }), url: a.url || '', revisar: a.revisar || '',
    preguntas: qs.map(function (q) { var o = (q.o || []).slice(0, 5); return { k: q.k, id: rid + (varias ? '~' + q.k : ''), p: q.p, o: o, recomendada: o[Number(q.r) || 0] || '' }; }) };
}
function regTarjetas_(adm) {
  var out = [];
  regLista_({ email: adm && adm.email, origen: REG_ORIGEN_SESION_ }).filter(regEsperaJuan_).forEach(function (p) {
    var a = p.accion || {}, ac = regAccionDe_(p), ver = { texto: 'Ver proyecto', url: REG_PAGINA_ + '#' + encodeURIComponent(p.id) };
    var base = { titulo_corto: tituloEnCuatro_(p.nombre), fuente: 'proyecto', seccion: 'atencion', area: REG_ESFERA_K_[p.esfera] || 'proposito', proyecto: p.ruta.subproyecto, ruta: p.ruta, ts: p.actualizado, importancia: 2,
      etiqueta: { decidir: 'Decidir', desbloquear: 'Desbloquear', revisar: 'Revisar' }[p.tipo], tipo_tarjeta: p.tipo,
      detalle: p.ultimo && p.ultimo.texto ? 'Lo último de la sesión de Claude Code: ' + p.ultimo.texto : '' };
    if (p.tipo === 'decidir') {
      var varias = ac.preguntas.length > 1;
      ac.preguntas.forEach(function (q) {
        out.push(Object.assign({}, base, { id: q.id, titulo: varias ? q.p : p.nombre, resumen: varias ? p.nombre : q.p,
          tarjeta: { tipo: 'pregunta', esfera: 'Propósito', subcategoria: p.ruta.subproyecto, opciones: q.o }, recomendada: q.recomendada, responder: true, resolver: false,
          contexto: { pasaba: ac.pasa, necesito: q.p, propone: 'Te recomiendo: ' + q.recomendada, no: ac.si_no }, acciones: [ver] }));
      });
      return;
    }
    if (p.tipo === 'desbloquear') {
      out.push(Object.assign({}, base, { id: ac.rid, titulo: p.nombre, resumen: p.que_falta || 'Hay algo que solo tú puedes hacer', pasos: ac.pasos, responder: true, resolver: true, resolver_texto: 'Ya lo hice',
        contexto: { pasaba: a.pasa || '', necesito: p.que_falta || 'Que hagas estos pasos', no: a.si_no || '' }, acciones: (a.url ? [{ texto: 'Ir a hacerlo', url: a.url }] : []).concat([ver]) }));
      return;
    }
    out.push(Object.assign({}, base, { id: ac.rid, titulo: p.nombre, resumen: p.que_falta || 'Revísalo y dime si sale así', responder: true, resolver: false,
      tarjeta: { tipo: 'pregunta', esfera: 'Propósito', subcategoria: p.ruta.subproyecto, opciones: ['Aprobado, sale así', 'Necesita cambios'] },
      contexto: { pasaba: a.pasa || '', necesito: 'Que lo revises y lo apruebes', recomendada: { texto: 'Aprobado, sale así', porque: 'Solo si al abrirlo lo ves bien.' }, propone: 'Ábrelo antes de contestar', no: a.si_no || '' }, acciones: [{ texto: 'Abrir para revisar', url: a.revisar }, ver] }));
  });
  return out;
}
/* «pj:<id>» o «pj:<id>~q2» (una de varias preguntas). */
function regIdParte_(id) { var m = /^([^~]+)(?:~(q\d+))?$/.exec(String(id || '')); return m ? { id: m[1], q: m[2] || '' } : { id: String(id || ''), q: '' }; }
/* Responder en la tarjeta: queda en el historial. Una pregunta de varias se va sola y la tarjeta sigue con las demás; con
   todas contestadas (o una respuesta libre), el proyecto pasa a la sesión (la siguiente lo lee con proyectos_listar).
   A una pregunta con opciones no se le contesta con un «Sí» suelto (como microSiSueltoConOpciones_). */
function regResponder_(adm, id, texto, b) {
  var ip = regIdParte_(id), qk = ip.q || String((b && b.pregunta) || '');
  var m = microFilasTodas_().filter(function (x) { return x.id === ip.id && x.origen === REG_ORIGEN_SESION_; })[0];
  if (!m) return { ok: false, error: 'Ya no encuentro ese proyecto.' };
  texto = String(texto || '').trim().slice(0, 1500); if (!texto) return { ok: false, error: 'faltan datos' };
  if (regNorm_(texto).replace(/[^a-z ]/g, '').trim() === 'ya lo hice' && regVista_(m).tipo === 'desbloquear') { var ya = regResolver_(adm, id); return ya.ok ? { ok: true, a: 'proyecto', respuesta: 'Listo. La sesión lo confirma y sigue.' } : ya; }   // la opción A de lo que solo él puede hacer Decisión 166 (docs/decisiones/166-toda-decision-con-opciones.md)
  var a = m.accion || {}, qs = a.preguntas || [], q = qk ? qs.filter(function (x) { return x.k === qk; })[0] : qs.length === 1 ? qs[0] : null;
  if (ip.q && !q) return { ok: false, error: 'Esa ya la contestaste.' };   // una pregunta vieja (otra pantalla, una carga vieja): nunca como respuesta suelta
  if (q && REG_SI_SUELTO_.test(regNorm_(texto).replace(/[^a-z0-9 ]/g, '').trim()) && !q.o.some(function (o) { return regNorm_(o) === regNorm_(texto); }))
    return { ok: false, error: 'Te pregunté con opciones: toca una (' + q.o.join(' · ') + ') o escribe tu respuesta.' };
  m.ajustes = (m.ajustes || []).concat([{ ts: Date.now(), de: 'juan', texto: q ? 'A «' + q.p + '»: ' + texto : texto }]);
  var quedan = q ? qs.filter(function (x) { return x.k !== q.k; }) : [];
  if (q && quedan.length) { m.accion = Object.assign({}, a, { preguntas: quedan }); microGuardar_(m); return { ok: true, a: 'proyecto', quedan: quedan.length, respuesta: 'Anotado. Quedan ' + quedan.length + (quedan.length === 1 ? ' pregunta' : ' preguntas') + ' de «' + m.nombre + '».' }; }
  m.estado = 'en trabajo'; m.quien_espera = 'sesión'; m.que_falta = 'Leer la respuesta de Juan y seguir'; m.accion = null;
  microGuardar_(m);
  return { ok: true, a: 'proyecto', respuesta: 'Listo, quedó en «' + m.nombre + '». Si ninguna sesión lo toma en ' + RSEG_HORAS_ + ' h, Alma se lo pasa a Claude sola.' };   // Decisión 078 (docs/decisiones/078-lo-elegido-no-se-queda-quieto.md) (registroseguir.js)
}
/* «Ya lo hice» (desbloquear), «Ya lo probé» (probar) o «Ya está»: Juan hizo su parte; la sesión lo confirma y lo cierra. */
function regResolver_(adm, id) {
  var m = microFilasTodas_().filter(function (x) { return x.id === regIdParte_(id).id && x.origen === REG_ORIGEN_SESION_; })[0];
  if (!m) return { ok: false, error: 'no existe' };
  var t = regVista_(m).tipo, dijo = t === 'desbloquear' ? 'Ya lo hice.' : t === 'probar' ? 'Ya lo probé.' : 'Ya está.';
  m.ajustes = (m.ajustes || []).concat([{ ts: Date.now(), de: 'juan', texto: dijo }]);
  m.quien_espera = 'sesión'; m.que_falta = 'Juan dijo «' + dijo.replace(/\.$/, '') + '»: confirmar y cerrar'; m.accion = null;
  if (regEstadoNorm_(m.estado) === 'espera a Juan' || regEstadoNorm_(m.estado) === 'bloqueado') m.estado = 'en trabajo';
  microGuardar_(m);
  return { ok: true, dijo: dijo };
}

/* ── Limpieza (robot dsBot · proyectos_limpiar { ensayo: true por defecto, dias: 14, ids }) ──
   Juan, 15-dic-2026: «quitar los que ya se hicieron». Primero un ensayo que solo cuenta. Sin ensayo, archiva SOLO lo
   claramente terminado: de una sesión, «listo» y que no espera a Juan (tipo hecho), y solo los «ids» que la sesión revisó
   en el ensayo (un «listo» puede decir «falta la subida nocturna» o «léelo y sigue»: eso no se archiva a ciegas; el
   15-dic-2026, de 30 candidatos, 5 no estaban terminados). Queda «archivado» con su motivo en el historial y nada se borra. Lo quieto (sin movimiento en 14 días y sin pregunta) y lo que espera a Juan sin pregunta
   clara (informativo) solo se cuentan: el cierre de lo terminado lo hace Alma sola cada hora (registrocierre.js).
   Decisión 074 (docs/decisiones/074-cierre-automatico-de-proyectos.md). */
function regLimpiar_(b) {
  b = b || {};
  var ensayo = b.ensayo !== false, dias = Math.max(3, Number(b.dias) || REG_VENCE_DIAS_), ahora = Date.now();
  var corto = function (p) { return { id: p.id, nombre: p.nombre, estado: p.estado, quien_espera: p.quien_espera, dias: regDias_(p, ahora), que_falta: String(p.que_falta || '').slice(0, 120) }; };
  var l = regLista_({ abiertos: true });
  var terminados = l.filter(function (p) { return p.origen === REG_ORIGEN_SESION_ && p.estado === 'listo' && p.tipo === 'hecho'; });
  var quietos = l.filter(function (p) { return p.tipo !== 'hecho' && p.tipo !== 'probar' && regDias_(p, ahora) >= dias && !regAccionPide_(p.accion); });
  var sinPregunta = l.filter(function (p) { return p.tipo === 'informativo'; });
  var out = { ok: true, ensayo: ensayo, archivables: terminados.length, quietos: quietos.length, sin_pregunta: sinPregunta.length,
    lista: { archivables: terminados.map(corto), quietos: quietos.map(corto), sin_pregunta: sinPregunta.map(corto) } };
  if (ensayo || !terminados.length) return out;
  var pedidos = Array.isArray(b.ids) ? b.ids.map(String) : [];
  if (!pedidos.length) return { ok: false, error: 'Para archivar, manda «ids»: los del ensayo que revisaste uno por uno (lo «listo» que dice que aún falta algo no se archiva).' };
  terminados = terminados.filter(function (p) { return pedidos.indexOf(p.id) >= 0; });
  var soltar = null; try { soltar = candadoTomar_(20000, { lanzar: true }); } catch (e) { return { ok: false, error: String(e.message || e) }; }
  try {
    MICRO_LEIDAS_ = null;
    var ids = terminados.map(function (p) { return p.id; }), hechos = 0, motivo = String(b.motivo || '').replace(/\s+/g, ' ').trim().slice(0, 200) || 'estaba «listo» y no esperaba a nadie';
    microFilasTodas_().forEach(function (m) {
      if (ids.indexOf(m.id) < 0 || m.origen !== REG_ORIGEN_SESION_ || regEstadoNorm_(m.estado) !== 'listo') return;
      m.estado = 'archivado'; m.quien_espera = ''; m.accion = null;
      m.ajustes = (m.ajustes || []).concat([{ ts: Date.now(), de: 'sesion', texto: 'Archivado en la limpieza del registro: ' + motivo + '. Nada se borró.' }]);
      microGuardar_(m); hechos++;
    });
    out.archivados = hechos;
    return out;
  } finally { try { if (soltar) soltar(); } catch (e) {} }
}

/* ── Revisar lo de Claudio de la app (robot dsBot · micro_estado; Juan, 24-nov-2026: «Registro A») ──
   Una sesión de Claude Code deja un microproyecto de Claudio de la app en su estado real, con evidencia y sin borrar:
     · estado «cerrado» con su motivo (y el enlace a lo que lo resolvió): ya resuelto u obsoleto;
     · estado «pregunta» con la pregunta y 2 a 5 opciones (la recomendada primero): espera a Juan. Su tarjeta de
       Pendientes trae las opciones como botones y lo que Juan conteste le llega a Claudio en el mismo microproyecto
       (microResponder_), como cualquier pregunta de Claudio.
   Cada cambio deja su línea en el historial (de: sesión). Los proyectos de una sesión se cambian con proyecto_upsert. */
function regMicroEstado_(b) {
  b = b || {};
  var id = String(b.id || '').trim(), est = regNorm_(b.estado), motivo = String(b.motivo || '').replace(/\s+/g, ' ').trim().slice(0, 600);
  var pregunta = String(b.pregunta || '').replace(/\s+/g, ' ').trim().slice(0, 600);
  var opciones = (Array.isArray(b.opciones) ? b.opciones : []).map(function (o) { return String(o || '').replace(/\s+/g, ' ').trim().slice(0, 80); }).filter(Boolean);
  var dn = regDonde_(b.enlace != null ? b.enlace : b.donde);
  var malo = regPersonal_([motivo, pregunta, opciones.join(' '), dn.lista.join(' ')].join(' '));
  if (malo) return { ok: false, error: 'Nada personal en el registro: trae ' + malo + '.' };
  if (!id) return { ok: false, error: 'Falta el id del microproyecto.' };
  if (est !== 'cerrado' && est !== 'pregunta') return { ok: false, error: 'Estado no válido: usa cerrado o pregunta.' };
  if (!motivo) return { ok: false, error: 'Falta el motivo (con su evidencia).' };
  if (est === 'pregunta' && (!pregunta || opciones.length < 2 || opciones.length > 5)) return { ok: false, error: 'Una pregunta lleva su texto y de 2 a 5 opciones.' };
  var soltar = null; try { soltar = candadoTomar_(10000, { lanzar: true }); } catch (e) { return { ok: false, error: String(e.message || e) }; }
  try {
    MICRO_LEIDAS_ = null;   // con el candado: la lectura fresca
    var m = microFilasTodas_().filter(function (x) { return x.id === id && x.origen !== REG_ORIGEN_SESION_; })[0];
    if (!m) return { ok: false, error: 'No existe ese microproyecto de Claudio de la app.' };
    var antes = regEstadoApp_(m).estado;
    /* cerrarlo también cierra su escalación (escalarDescartar_), aunque el microproyecto ya estuviera cerrado */
    var escN = 0; if (est === 'cerrado') { try { escN = escalarDescartar_(m.id, 'Cerrado por una sesión de Claude Code: ' + motivo); } catch (e) { console.error('regMicroEstado_ escalar: ' + e); } }
    if (est === 'cerrado' && (m.estado === MICRO_ESTADOS_.cerrado || m.estado === MICRO_ESTADOS_.unido)) return { ok: true, id: m.id, sin_cambios: !escN, escalaciones: escN, proyecto: regVista_(m) };
    if (est === 'cerrado') { m.estado = MICRO_ESTADOS_.cerrado; m.opciones = []; m.ultima_pregunta = ''; }
    else { m.estado = MICRO_ESTADOS_.pregunta; m.ultima_pregunta = pregunta; m.opciones = opciones.slice(0, 5); }
    if (dn.lista.length) {
      var ya = regDonde_(m.donde).lista;
      m.donde = ya.concat(dn.lista.filter(function (u) { return ya.indexOf(u) < 0; })).slice(0, REG_DONDE_MAX_).join(', ');
    }
    var texto = (est === 'cerrado' ? 'Cerrado en la revisión de una sesión de Claude Code: ' : 'La sesión de Claude Code lo deja esperando a Juan: ' + pregunta + ' · ') + motivo +
      (dn.lista.length ? ' · ' + dn.lista.map(regEnlaceTexto_).join(', ') : '');
    m.ajustes = (m.ajustes || []).concat([{ ts: Date.now(), de: 'sesion', texto: texto }]);
    microGuardar_(m);
    return { ok: true, id: m.id, antes: antes, proyecto: regVista_(m) };
  } finally { try { if (soltar) soltar(); } catch (e) {} }
}

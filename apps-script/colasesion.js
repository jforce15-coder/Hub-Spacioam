/* ═══ COLA DE SESIÓN (Juan, 17-dic-2026; Decisión 098 (docs/decisiones/098-cola-de-sesion-cada-3-horas.md)) ═════════════
   Juan, a «¿pongo una sesión automática que cada 3 horas tome los 3 pedidos más viejos que esperan a una sesión y los
   construya y una, empezando por los chicos?»: «Sí». Ese día había 65 proyectos del registro en quien_espera=sesion; muchos
   eran elecciones suyas en Pruebas que nadie retomó por días, porque solo se movían cuando él le escribía a una sesión.
   Cada 3 horas (activador colaSesionHora, cada hora con su compuerta de 3 h):
   1. Elige (colaSesionElegir_, pura): de los proyectos de una sesión que esperan a una sesión, hasta 3, los chicos primero
      (con una elección de Juan en su prueba o un que_falta corto) y, dentro de cada grupo, el más viejo por «actualizado».
      Salta lo pausado, bloqueado o externo, lo ya pasado a Claude («mp:»), lo que otra corrida tomó hace menos de 6 h, lo
      que una sesión tocó hace menos de 6 h (alguien lo está haciendo), lo que tiene un PR abierto y lo que pide algo de
      Juan (un pago, una contraseña o una llave, un mensaje a alguien de fuera).
   2. Marca (colaSesionMarcar_) DENTRO del mismo candado que eligió: «espera a Claudio», sesion «cola:<hora>» y la línea
      «Lo tomó la sesión automática <fecha>» en su historial. Dos corridas nunca toman el mismo.
   3. Se lo pasa a Claude por el camino de siempre (paraClaudeCrear_: issue + rutina de Claude, con su reintento y su
      respaldo); al salir, sesion queda «mp:<microproyecto>» y, cuando se une o se cierra, el cierre del lazo de
      registroseguir.js lo pasa a «unido» o «cerrado». Si no salió, el proyecto vuelve a como estaba (y espera 6 h).
   4. Un aviso corto a Juan (avisoPoner_, tipo cola_sesion) con lo que tomó. Los resultados llegan por la respuesta de la
      rutina, como cualquier pedido.
   Sin dónde trabajar (ni el plan ni la API, claudioDonde_ en claudiodonde.js) no dispara y lo anota en COLA_SESION_ULTIMA.
   Apagar: COLA_SESION_ENCENDIDA = 0 en Ajustes › Los 4 Fantásticos (de fábrica, encendida). Robot: cola_sesion { ensayo: true por
   defecto; ensayo:false corre ya } y cola_sesion_instalar. Lo revisa .github/cola-sesion.js. */
var COLA_SESION_FN_ = 'colaSesionHora';
var COLA_SESION_CADA_H_ = 3;        // Juan: cada 3 horas
var COLA_SESION_MAX_ = 3;           // Juan: los 3 más viejos (cada uno es una sesión de Claude entera)
var COLA_SESION_REPETIR_H_ = 6;     // lo que otra corrida tomó, o una sesión tocó, hace menos de 6 h: no
var COLA_SESION_CHICO_ = 140;       // un que_falta de hasta 140 letras es un pedido chico
var COLA_SESION_MARCA_ = 'Lo tomó la sesión automática';
var COLA_SESION_PROP_ = 'COLA_SESION_ULTIMA';

/* Puro (lo prueba .github/cola-sesion.js con dobles). filas: las del registro (microFilasTodas_); prs: los PR abiertos
   ({ url, titulo }); o: { max, repetirH, chico }. → { elegidos: [filas], saltados: [{ id, nombre, por }] } */
function colaSesionElegir_(filas, ahora, prs, o) {
  var r = colaSesionOrden_(filas, ahora, prs, o);
  return { elegidos: r.elegibles.slice(0, Number((o || {}).max) || 3), saltados: r.saltados };
}
/* LA cola entera, en su orden (pura): la usan la corrida (colaSesionElegir_) y el Progreso de cada pedido (progreso.js:
   el turno de «En cola» y el motivo de lo que la cola salta; Decisión 143 (docs/decisiones/143-progreso-por-secciones.md)).
   → { elegibles: [filas, cada una con cola_chico], saltados: [{ id, nombre, k, por }] }. k es el código de por qué la
   salta (quien lo lee decide con el código, nunca con la frase): tomado (otra corrida, una sesión lo tocó o espera a
   Claudio) · pasado (ya se lo pasaron a Claude) · pr (tiene un PR abierto) · quieto (en pausa, bloqueado, listo…) · juan. */
function colaSesionOrden_(filas, ahora, prs, o) {
  o = o || {};
  var H = 3600000, repetir = (Number(o.repetirH) || 6) * H, chico = Number(o.chico) || 140;
  var norm = function (t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); };
  var quietos = ['en pausa', 'bloqueado', 'espera externa', 'espera a claudio', 'espera a juan', 'listo', 'unido', 'cerrado', 'archivado'];
  /* Lo que pide algo de Juan: un pago, una contraseña o una llave, o mandarle algo a alguien de fuera. */
  var pideJuan = /\b(pag(o|os|ar|arle|ue)|cobr(o|ar|arle)|factura|transferencia|tarjeta de credito|contrasena|password|pega(r)? (la|su|una) (llave|clave)|falta (la|su) (llave|clave)|token de|iniciar sesion|codigo de verificacion|(manda|mandar|mandarle|envia|enviar|enviarle|escribe|escribir|escribirle)( un| el| su)? (mensaje|whatsapp|correo|sms)? ?(a|al) (huesped|huespedes|dueno|duenos|propietari\w*|equipo|proveedor\w*|recepcion|limpieza|socio\w*|gustavo|cliente\w*)|whatsapp (a|al) )/;
  var abiertos = (prs || []).map(function (p) { return { url: String((p && p.url) || ''), titulo: norm(p && p.titulo) }; }).filter(function (p) { return p.url; });
  var elegibles = [], saltados = [];
  (filas || []).forEach(function (m) {
    if (!m || m.origen !== 'sesion_claude_code' || norm(m.quien_espera).indexOf('ses') !== 0) return;   // solo lo de una sesión que espera a una sesión
    var salta = function (k, por) { saltados.push({ id: m.id, nombre: String(m.nombre || ''), k: k, por: por }); };
    var aj = Array.isArray(m.ajustes) ? m.ajustes : [];
    if (quietos.indexOf(norm(m.estado)) >= 0) return salta(norm(m.estado) === 'espera a claudio' ? 'tomado' : 'quieto', 'está ' + norm(m.estado));
    if (/^mp:/.test(String(m.sesion || ''))) return salta('pasado', 'ya se lo pasaron a Claude');
    var cola = /^cola:(\d+)/.exec(String(m.sesion || ''));
    var marca = aj.some(function (a) { return a && ahora - (Number(a.ts) || 0) < repetir && String(a.texto || '').indexOf('Lo tomó la sesión automática') === 0; });
    if ((cola && ahora - Number(cola[1]) < repetir) || marca) return salta('tomado', 'otra corrida lo tomó hace menos de ' + (repetir / H) + ' h');
    if (m.relevo && claudioRelevoDueno_(filas, m, ahora)) return salta('tomado', 'lo tiene otro cerebro de Claudio ahora');   // un trabajo, un cerebro a la vez. Decisión 149 (docs/decisiones/149-un-solo-claudio.md)
    var ultSes = aj.filter(function (a) { return a && a.de === 'sesion'; }).slice(-1)[0];
    if (ultSes && ahora - (Number(ultSes.ts) || 0) < repetir) return salta('tomado', 'una sesión lo tocó hace menos de ' + (repetir / H) + ' h');
    var donde = String(m.donde || ''), id = norm(m.id);
    var pr = abiertos.filter(function (p) { return donde.indexOf(p.url) >= 0 || (id && p.titulo.indexOf(id) >= 0); })[0];
    if (pr) return salta('pr', 'tiene un PR abierto (' + pr.url + ')');
    var texto = norm([m.nombre, m.que_falta].concat(aj.slice(-3).map(function (a) { return a && a.texto; })).join(' \n '));
    if (pideJuan.test(texto)) return salta('juan', 'pide algo de Juan (pago, contraseña o mensaje a alguien de fuera)');
    var eleccion = aj.some(function (a) { return a && a.de === 'juan' && a.tipo === 'eleccion' && a.opcion; });
    var falta = String(m.que_falta || '').replace(/\s+/g, ' ').trim();
    m.cola_chico = eleccion || (falta.length > 0 && falta.length <= chico);
    elegibles.push(m);
  });
  elegibles.sort(function (a, b) { return (b.cola_chico ? 1 : 0) - (a.cola_chico ? 1 : 0) || (Number(a.actualizado) || 0) - (Number(b.actualizado) || 0); });
  return { elegibles: elegibles, saltados: saltados };
}

/* Puro: la marca de «tomado». Devuelve lo que había antes, para volverlo atrás si no salió. */
function colaSesionMarcar_(m, ahora, fecha) {
  var antes = { estado: m.estado, quien_espera: m.quien_espera, que_falta: m.que_falta, sesion: m.sesion };
  m.estado = 'espera a Claudio'; m.quien_espera = 'Claudio'; m.sesion = 'cola:' + ahora;
  m.que_falta = 'Lo tiene Claudio (lo tomó la sesión automática ' + fecha + ')';
  m.ajustes = (m.ajustes || []).concat([{ ts: ahora, de: 'sesion', texto: 'Lo tomó la sesión automática ' + fecha + ' y se lo pasa a Claude para que lo construya y lo una.' }]);
  return antes;
}

function colaSesionEncendida_() {
  var v = PropertiesService.getScriptProperties().getProperty('COLA_SESION_ENCENDIDA');
  return v === null || String(v).trim() !== '0';   // de fábrica, encendida (Juan dijo que sí)
}
function colaSesionUltima_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(COLA_SESION_PROP_) || 'null') || {}; } catch (e) { return {}; } }

/* El texto público (issue) y el privado (solo la instrucción de Claude) del pedido. */
function colaSesionPedido_(m) {
  var falta = String(m.que_falta || '').replace(/\s+/g, ' ').trim();
  if (regPersonal_(falta)) falta = 'Leer el historial del proyecto (en tu instrucción) y seguir';
  var dias = m.actualizado ? Math.max(0, Math.floor((Date.now() - Number(m.actualizado)) / 864e5)) : 0;
  var publico = 'Proyecto del Registro que esperaba a una sesión' + (dias ? ' hace ' + dias + (dias === 1 ? ' día' : ' días') : '') + ': ' +
    '«' + m.nombre + '» (' + m.id + (m.area ? ' · ' + m.area : '') + '). Lo que falta: ' + (falta || 'seguir con lo que dice su historial').slice(0, 300) + '. ' +
    'Constrúyelo con el método de CLAUDE.md (kit construir o arreglar, banco si es visual, PR con su evidencia) y únelo cuando todas sus revisiones estén en verde. ' +
    'Lo que Juan dijo y eligió va en tu instrucción, no aquí: el repo es público.';
  var an = pruebaAnotaciones_(m), g = m.guion || {}, a = m.accion || {};
  var el = Object.keys(an.eleccion || {}).map(function (k) { var e = an.eleccion[k]; return k + ': ' + e.k + (e.texto ? ' («' + String(e.texto).slice(0, 600) + '»)' : ''); });
  var notas = (an.notas || []).slice(-6).map(function (n) { return '· ' + String(n.texto || '').slice(0, 400); }).filter(function (x) { return x.length > 2; });
  var enlaces = regDonde_(m.donde).lista; if ((g.pasos || []).length) enlaces.push(pruebaEnlace_('pr:' + m.id));
  var privado = '### Proyecto del Registro (privado, solo para ti)\n' +
    'id: ' + m.id + (m.area ? ' · ' + m.area : '') + ' · estado antes de tomarlo: espera a una sesión\n' +
    (falta ? 'Lo que falta: ' + falta + '\n' : '') +
    (el.length ? 'Lo que Juan eligió en la prueba: ' + el.join('; ') + '\n' : '') +
    (notas.length ? 'Sus notas en la prueba:\n' + notas.join('\n') + '\n' : '') +
    ((a.preguntas || []).length ? 'La pregunta que tenía su tarjeta: ' + a.preguntas.map(function (q) { return q.p + ' [' + (q.o || []).join(' · ') + ']'; }).join(' / ') + '\n' : '') +
    (g.banco || g.titulo ? 'Su prueba: ' + [g.titulo, g.banco ? 'banco ' + g.banco : ''].filter(Boolean).join(' · ') + ((g.pasos || []).length ? ' · ' + g.pasos.length + ' pasos' : '') + '\n' : '') +
    (enlaces.length ? 'Enlaces: ' + enlaces.join(', ') + '\n' : '') +
    '\n### Historial del proyecto (lo más viejo primero)\n' + microHistorialTexto_(m).slice(-30000) + '\n\n' +
    '### Cómo terminar\n' +
    '1. Constrúyelo sin preguntar lo que el historial ya responde. Si lo que falta ya está construido, dilo con el PR que lo trae y no construyas nada.\n' +
    '2. Abre el PR y únelo tú cuando TODAS sus revisiones estén en verde (squash con el sha); luego publica como siempre.\n' +
    '3. Responde a Alma (respuesta_url) con el PR en «enlaces»: cuando se una, Alma pasa este proyecto del registro (' + m.id + ') a «unido» sola. ' +
    'Si tienes el robot del Hub, actualiza también ese id con proyecto_upsert (unido o listo).\n' +
    '4. Solo si de verdad hay una decisión de Juan: responde con estado «pregunta», 2 a 5 opciones y la recomendada; con el robot, deja el id en «espera a Juan» con pregunta, opciones y recomendada.\n' +
    '5. No le escribas ni le mandes nada a nadie de fuera (huéspedes, dueños, equipo, proveedores): si hace falta, deja el texto y pregúntale a Juan.';
  return { publico: publico, privado: privado };
}

/* La corrida: elige y marca con el candado, y luego se lo pasa a Claude. o: { ensayo, ahora } */
function colaSesionTomar_(o) {
  o = o || {};
  var P = PropertiesService.getScriptProperties(), ahora = o.ahora || Date.now(), ensayo = o.ensayo === true;
  var out = { ok: true, ensayo: ensayo, encendida: colaSesionEncendida_(), elegidos: [], saltados: [], pasados: [], fallos: [] };
  if (!ensayo && !out.encendida) { out.motivo = 'apagada (COLA_SESION_ENCENDIDA = 0)'; return out; }
  if (!ensayo && typeof trasladoApagado_ === 'function' && trasladoApagado_()) { out.motivo = 'Hub apagado por el traslado'; return out; }
  var anotar = function (motivo) {
    out.motivo = motivo || out.motivo || '';
    if (!ensayo) { try { P.setProperty(COLA_SESION_PROP_, JSON.stringify({ ts: ahora, motivo: out.motivo, tomados: out.pasados.map(function (x) { return x.id; }), fallos: out.fallos.map(function (x) { return x.id; }) })); } catch (e) {} }
    return out;
  };
  /* ¿Hay dónde trabajar? Lo decide claudioDonde_ (claudiodonde.js): con el tope de la API lleno, la rutina del plan lo hace
     completo; solo si ni el plan ni la API pueden, no se dispara nada (el 17-dic el tope lleno la tuvo parada con el plan
     libre). Decisión 129 (docs/decisiones/129-cadena-de-respaldo-de-claudio.md) */
  try {
    var donde = claudioDonde_(claudioDondeEstado_('pedido', null));
    out.nivel = donde.nivel;
    if (donde.nivel === 'espera') { out.sin_tope = true; out.motivo = 'Claudio en espera: ' + donde.por; if (!ensayo) { console.log('colaSesionTomar_: ' + out.motivo); return anotar(); } }   // el ensayo igual muestra qué tomaría
  } catch (e) { console.error('colaSesionTomar_ donde: ' + e); }
  var prs = []; try { prs = prsAbiertos_() || []; } catch (e) { console.error('colaSesionTomar_ prs: ' + e); }
  var fecha = Utilities.formatDate(new Date(ahora), CFG.TZ, 'd MMM HH:mm'), marcados = [];
  /* Pirámide, escalón 1: elegir y marcar van juntos, con el candado único; otra corrida ve la marca y lo salta. */
  var soltar = candadoTomar_(20000);
  if (!soltar) return anotar('el candado estaba ocupado: va en la próxima');
  try {
    MICRO_LEIDAS_ = null;   // con el candado: la lectura fresca
    var sel = colaSesionElegir_(microFilasTodas_(), ahora, prs, { max: COLA_SESION_MAX_, repetirH: COLA_SESION_REPETIR_H_, chico: COLA_SESION_CHICO_ });
    out.saltados = sel.saltados;
    out.elegidos = sel.elegidos.map(function (m) { return { id: m.id, nombre: m.nombre, chico: !!m.cola_chico, actualizado: m.actualizado ? new Date(Number(m.actualizado)).toISOString() : '' }; });
    if (!ensayo) sel.elegidos.forEach(function (m) { var antes = colaSesionMarcar_(m, ahora, fecha); microGuardar_(m); marcados.push({ m: m, antes: antes }); });
  } finally { soltar(); }
  if (ensayo) return out;
  if (!marcados.length) return anotar('nada que tomar');
  var adm = agPrincipal_();
  marcados.forEach(function (x) {
    var m = x.m, t = colaSesionPedido_(m), r = null;
    try { r = paraClaudeCrear_(adm, { titulo: tituloCorto_('Seguir: ' + m.nombre, 100), nombre: m.nombre, que_quiere: t.publico, resumen: 'Seguir «' + m.nombre + '» (lo tomó la sesión automática)', privado: t.privado, app: 'Otro', tipo: 'mejora', prioridad: 'normal', sinChat: true }); }
    catch (e) { r = { ok: false, error: String((e && e.message) || e) }; }
    var salio = !!(r && r.ok && r.micro);
    if (salio) out.pasados.push({ id: m.id, nombre: m.nombre, micro: r.micro.id, issue: r.issue || '', claude: !!r.claude });
    else { out.fallos.push({ id: m.id, nombre: m.nombre, error: String((r && r.error) || 'sin respuesta').slice(0, 200) }); console.error('colaSesionTomar_ ' + m.id + ': ' + (r && r.error)); }
    /* Con el candado y la fila fresca: el pedido queda anotado; si no salió, el proyecto vuelve a como estaba. */
    colaSesionGuardar_(m.id, function (f) {
      if (String(f.sesion || '') !== 'cola:' + ahora) return false;   // alguien lo movió mientras tanto: no se pisa
      if (salio) {
        f.sesion = 'mp:' + r.micro.id;
        if (r.issue && String(f.donde || '').indexOf(r.issue) < 0) f.donde = [f.donde, r.issue].filter(Boolean).join(', ');
        f.ajustes = (f.ajustes || []).concat([{ ts: Date.now(), de: 'sesion', texto: 'La sesión automática se lo pasó a Claude' + (r.issue ? ' (' + r.issue + ')' : '') + (r.claude ? '.' : ': quedó en la lista y sale solo en el próximo reintento.') }]);
      } else {
        f.estado = x.antes.estado; f.quien_espera = x.antes.quien_espera; f.que_falta = x.antes.que_falta; f.sesion = x.antes.sesion;
        f.ajustes = (f.ajustes || []).concat([{ ts: Date.now(), de: 'sesion', texto: 'La sesión automática no pudo pasárselo a Claude (' + String((r && r.error) || 'sin respuesta').slice(0, 160) + '); lo vuelve a intentar en ' + COLA_SESION_REPETIR_H_ + ' h.' }]);
      }
      return true;
    });
  });
  /* Un aviso corto a Juan con lo que tomó (el canal de avisos de siempre). */
  if (out.pasados.length) { try { avisoPoner_(adm, 'cola_sesion', { nombres: out.pasados.map(function (x) { return x.nombre; }) }, null, { nivel: 3 }); } catch (e) { console.error('colaSesionTomar_ aviso: ' + e); } }
  console.log('colaSesionTomar_: tomó ' + out.pasados.map(function (x) { return x.id; }).join(', ') + (out.fallos.length ? ' · no salieron ' + out.fallos.map(function (x) { return x.id; }).join(', ') : ''));
  return anotar(out.pasados.length + ' pasados a Claude' + (out.fallos.length ? ', ' + out.fallos.length + ' no salieron' : ''));
}
function colaSesionGuardar_(id, cambiar) {
  conCandado_(function () {
    MICRO_LEIDAS_ = null;
    var f = microFilasTodas_().filter(function (x) { return x.id === id; })[0];
    if (f && cambiar(f)) microGuardar_(f);
  }, { espera: 20000, ocupado: function () { console.error('colaSesionGuardar_: candado ocupado (' + id + ')'); } });
}

/* El activador: Apps Script solo deja cada 1, 2, 4, 6, 8 o 12 horas; corre cada hora y la compuerta deja pasar cada 3 h. */
function colaSesionHora() {
  if (typeof trasladoApagado_ === 'function' && trasladoApagado_()) return;
  if (!colaSesionEncendida_()) return;
  var u = colaSesionUltima_(), ahora = Date.now();
  if (u.ts && ahora - Number(u.ts) < COLA_SESION_CADA_H_ * 3600000 - 10 * 60000) return;   // 10 min de holgura: el activador no cae justo a la hora
  try { colaSesionTomar_({ ahora: ahora }); } catch (e) { console.error('colaSesionHora: ' + e); }
}
/* Idempotente: deja exactamente un activador colaSesionHora. Lo llama aprender() cada hora y el robot cola_sesion_instalar. true si lo creó. */
function colaSesionAsegurarActivador_() {
  var ya = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === COLA_SESION_FN_; });
  ya.slice(1).forEach(function (t) { ScriptApp.deleteTrigger(t); });
  if (ya.length) return false;
  ScriptApp.newTrigger(COLA_SESION_FN_).timeBased().everyHours(1).create();
  return true;
}

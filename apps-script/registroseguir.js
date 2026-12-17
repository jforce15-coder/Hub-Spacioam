/* ═══ LO QUE JUAN ELIGIÓ NO SE QUEDA QUIETO (Juan, 17-dic-2026; Decisión 077 (docs/decisiones/077-lo-elegido-no-se-queda-quieto.md)) ══════════════════════════════════════
   Juan, 17-dic-2026, del Los 4 · Carril que eligió el 14-dic y nadie construyó: «eso ya lo habíamos escogido, no sé qué ha
   pasado». Su respuesta (regResponder_, registro.js) o su elección en la prueba (pruebaParaSesion_, pruebaguiada.js) deja
   el proyecto en «sesión» con «Léelo y sigue» y esperaba a que una sesión de Claude Code lo leyera por casualidad: el
   17-dic había 35 así, algunos de hace 4 días.
   Ahora, en la Rutina de cada hora (rutinahora.js, paso 3c):
   1. Seguir solo: lo que Juan contestó y lleva RSEG_HORAS_ h sin que una sesión lo toque se le pasa a Claude por el mismo
      camino que un pedido de Juan (paraClaudeCrear_, paraclaude.js: issue + rutina de Claude). El proyecto queda «espera a
      Claudio» con su pedido en la columna sesion («mp:<id del microproyecto>»). Como mucho RSEG_POR_VUELTA_ por hora y
      RSEG_POR_DIA_ por día: cada uno es una sesión de Claude entera.
   2. Cerrar el lazo: cuando ese microproyecto se une (o se cierra), el proyecto del registro pasa a «unido» (o «cerrado»)
      con «construido en <PR>». Sin esto quedaba «espera a Claudio», que el cierre automático no toca.
   Lo público y lo privado: el issue (público) lleva solo el nombre, lo que falta y el id; el historial del proyecto (lo que
   Juan dijo, sus notas y sus elecciones) va en «privado», que solo entra a la instrucción de Claude.
   RSEG_APAGADO = 1 (Propiedades del script) lo deja solo contando. Robot: proyectos_seguir { ensayo: true por defecto }.
   Lo revisa .github/registro-seguir.js. */
var RSEG_HORAS_ = 12, RSEG_POR_VUELTA_ = 1, RSEG_POR_DIA_ = 6;

/* Puro (lo prueba .github/registro-seguir.js): de las filas del registro, lo que Juan contestó y espera a una sesión hace
   RSEG_HORAS_ h o más, lo más viejo primero. Fuera: lo de Claudio de la app, lo quieto a propósito (pausa, bloqueado,
   externo), lo ya pasado a Claude (sesion «mp:»), lo que una sesión tocó después de Juan, lo reabierto a mano y el «Sí» suelto. */
function regSeguirElegir_(filas, ahora, horas) {
  var lim = (Number(horas) || 12) * 3600000, norm = function (t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); };
  var quietos = ['en pausa', 'bloqueado', 'espera externa', 'espera a claudio', 'unido', 'cerrado', 'archivado'];
  return (filas || []).filter(function (m) {
    if (!m || m.origen !== 'sesion_claude_code' || quietos.indexOf(norm(m.estado)) >= 0) return false;
    if (norm(m.quien_espera).indexOf('ses') !== 0 || /^mp:/.test(String(m.sesion || ''))) return false;
    var u = (m.ajustes || []).slice(-1)[0];
    if (!u || u.de !== 'juan' || /^reabierto/i.test(String(u.texto || '').trim())) return false;
    if (/^(si|sí|ok|okay|dale|va|listo|claro|perfecto|de acuerdo)[.!]?$/i.test(String(u.texto || '').trim())) return false;   // un «Sí» suelto, sin la pregunta que contesta: Claude no sabría a qué (puede ser mandarle algo a alguien)
    return ahora - (Number(u.ts) || 0) >= lim && ahora - (Number(m.actualizado) || 0) >= lim;
  }).sort(function (a, b) { return Number(a.ajustes.slice(-1)[0].ts) - Number(b.ajustes.slice(-1)[0].ts); });
}

/* El texto público (issue) y el privado (solo la instrucción) del pedido. */
function regSeguirPedido_(m) {
  var falta = String(m.que_falta || '').replace(/\s+/g, ' ').trim();
  if (regPersonal_(falta)) falta = 'Leer lo que Juan contestó (en el historial) y seguir';
  var publico = 'Juan ya contestó en el Registro de proyectos y ninguna sesión lo tomó en ' + RSEG_HORAS_ + ' h. ' +
    'Proyecto «' + m.nombre + '» (' + m.id + (m.area ? ' · ' + m.area : '') + '). Lo que falta: ' + falta.slice(0, 300) + '. ' +
    'Constrúyelo con el método de CLAUDE.md (kit construir o arreglar, banco si es visual, PR con su evidencia). ' +
    'Lo que Juan dijo y eligió va en tu instrucción, no aquí: el repo es público.';
  var an = pruebaAnotaciones_(m), el = Object.keys(an.eleccion || {}).map(function (g) { var e = an.eleccion[g]; return g + ': ' + e.k + (e.texto ? ' («' + String(e.texto).slice(0, 600) + '»)' : ''); });
  var privado = '### Proyecto del Registro (privado, solo para ti)\n' +
    'id: ' + m.id + (m.guion && m.guion.banco ? ' · banco de prueba: ' + m.guion.banco : '') + (m.donde ? ' · dónde: ' + m.donde : '') + '\n' +
    (el.length ? 'Lo que Juan eligió en la prueba: ' + el.join('; ') + '\n' : '') +
    '\n### Historial del proyecto (lo más viejo primero)\n' + microHistorialTexto_(m).slice(-30000) + '\n\n' +
    'Al terminar responde a Alma con el PR en «enlaces»: cuando se una, Alma pasa este proyecto a «unido» sola. ' +
    'Si lo que Juan contestó ya está construido, dilo con el PR que lo trae y no construyas nada. ' +
    'No le escribas ni le mandes nada a nadie de fuera (huéspedes, dueños, equipo, proveedores): si hace falta, deja el texto y pregúntale a Juan.';
  return { publico: publico, privado: privado };
}

/* Paso 3c de la Rutina de cada hora y el robot proyectos_seguir. o: { ensayo, ids, ahora } */
function regSeguirSolos_(o) {
  o = o || {};
  var P = PropertiesService.getScriptProperties(), ahora = o.ahora || Date.now(), out = { candidatos: [], pasados: [], cerrados: [] };
  var ensayo = o.ensayo === true || P.getProperty('RSEG_APAGADO') === '1';
  MICRO_LEIDAS_ = null;
  var todas = microFilasTodas_(), porId = {};
  todas.forEach(function (x) { porId[x.id] = x; });

  /* 2. Cerrar el lazo: el microproyecto de Claudio se unió o se cerró → el proyecto del registro también. */
  var lazo = todas.filter(function (m) { return m.origen === REG_ORIGEN_SESION_ && /^mp:/.test(m.sesion) && regEstadoNorm_(m.estado) === 'espera a Claudio'; }).map(function (m) {
    var c = porId[m.sesion.slice(3)], fin = !c ? '' : c.estado === MICRO_ESTADOS_.unido ? 'unido' : c.estado === MICRO_ESTADOS_.cerrado ? 'cerrado' : '';
    return fin ? { id: m.id, nombre: m.nombre, estado: fin, pr: c.pr || '', nota: fin === 'unido' ? 'Construido en ' + (c.pr || 'su PR') + ' (Claude lo tomó solo).' : 'Claude lo cerró sin cambio: ' + String(c.ultima_pregunta || '').slice(0, 200) } : null;
  }).filter(Boolean);
  out.cerrados = lazo.map(function (x) { return { id: x.id, nombre: x.nombre, estado: x.estado, pr: x.pr }; });
  if (!ensayo && lazo.length) regSeguirGuardar_(lazo.map(function (x) {
    return { id: x.id, cambiar: function (m) {
      if (regEstadoNorm_(m.estado) !== 'espera a Claudio') return false;
      m.estado = x.estado; m.quien_espera = ''; m.que_falta = '';
      if (x.pr && String(m.donde || '').indexOf(x.pr) < 0) m.donde = [m.donde, x.pr].filter(Boolean).join(', ');
      m.ajustes = (m.ajustes || []).concat([{ ts: Date.now(), de: 'sesion', texto: x.nota }]);
      return true;
    } };
  }));

  /* 1. Seguir solo. */
  var ids = (o.ids || []).map(String), lista = ids.length ? todas.filter(function (m) { return ids.indexOf(m.id) >= 0 && regSeguirElegir_([m], Infinity, 0).length; }) : regSeguirElegir_(todas, ahora, RSEG_HORAS_);
  out.candidatos = lista.map(function (m) { var u = m.ajustes.slice(-1)[0]; return { id: m.id, nombre: m.nombre, que_falta: String(m.que_falta || '').slice(0, 200), horas: Math.floor((ahora - Number(u.ts)) / 3600000) }; });
  if (ensayo || !lista.length) return out;
  var dia = Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM-dd'), cuenta = {}; try { cuenta = JSON.parse(P.getProperty('RSEG_DIA') || '{}') || {}; } catch (e) {}
  if (cuenta.dia !== dia) cuenta = { dia: dia, n: 0 };
  var cupo = Math.min(ids.length ? 3 : RSEG_POR_VUELTA_, RSEG_POR_DIA_ - cuenta.n), adm = agPrincipal_();
  if (!adm || cupo <= 0) { out.sin_cupo = true; return out; }
  lista.slice(0, cupo).forEach(function (m) {
    var t = regSeguirPedido_(m), r = null, ultimo = Number(m.ajustes.slice(-1)[0].ts);
    try { r = paraClaudeCrear_(adm, { titulo: tituloCorto_('Seguir: ' + m.nombre, 100), nombre: m.nombre, que_quiere: t.publico, resumen: 'Seguir «' + m.nombre + '»: Juan ya contestó', privado: t.privado, app: 'Otro', tipo: 'mejora', prioridad: 'normal', sinChat: true }); }
    catch (e) { r = { ok: false, error: String(e && e.message || e) }; }
    if (!r || !r.ok || !r.micro) { console.error('regSeguirSolos_ ' + m.id + ': ' + (r && r.error)); return; }
    cuenta.n++;
    out.pasados.push({ id: m.id, nombre: m.nombre, micro: r.micro.id, issue: r.issue || '', claude: !!r.claude });
    /* Con el candado y la fila fresca: si una sesión lo tomó mientras tanto, solo queda anotado el pedido. */
    regSeguirGuardar_([{ id: m.id, cambiar: function (f) {
      var u = (f.ajustes || []).slice(-1)[0], sigue = !!u && Number(u.ts) === ultimo && /^ses/i.test(String(f.quien_espera || ''));
      if (sigue) { f.estado = 'espera a Claudio'; f.quien_espera = 'Claudio'; f.sesion = 'mp:' + r.micro.id; f.que_falta = 'Claude lo está construyendo (lo tomó solo tras ' + RSEG_HORAS_ + ' h)'; }
      if (r.issue && String(f.donde || '').indexOf(r.issue) < 0) f.donde = [f.donde, r.issue].filter(Boolean).join(', ');
      f.ajustes = (f.ajustes || []).concat([{ ts: Date.now(), de: 'sesion', texto: 'Ninguna sesión lo tomó en ' + RSEG_HORAS_ + ' h: Alma se lo pasó a Claude' + (r.issue ? ' (' + r.issue + ')' : '') + '.' }]);
      return true;
    } }]);
  });
  try { P.setProperty('RSEG_DIA', JSON.stringify(cuenta)); } catch (e) {}
  return out;
}

/* Escribe con el candado único (candado.js) y la lectura fresca: cada cambio recibe su fila y dice si la guarda. */
function regSeguirGuardar_(cambios) {
  conCandado_(function () {
    MICRO_LEIDAS_ = null;
    var porId = {}; microFilasTodas_().forEach(function (m) { porId[m.id] = m; });
    cambios.forEach(function (c) { var m = porId[c.id]; if (m && c.cambiar(m)) { try { microGuardar_(m); } catch (e) { console.error('regSeguirGuardar_: ' + e); } } });
  }, { espera: 20000, ocupado: function () { console.error('regSeguirGuardar_: candado ocupado'); } });
}

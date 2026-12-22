/* ═══ EL RELEVO: Claudio cambia de cerebro y sigue donde quedó ═══════════════════════════════════════════════════════
   Juan, 22-dic-2026: «que indiferentemente de cuál es el cerebro, pudiésemos cambiar sin revisar todo, sin empezar de cero…
   continuar con la operación donde se quedó» y «no quiero que se estén chocando con los trabajos».
   Cada trabajo (una fila de ALMA_MICROPROYECTOS, columna «relevo») lleva UN estado: quién lo tiene, lo hecho, lo decidido, lo
   comprobado con su commit y lo que sigue. Lo escriben y lo leen los tres cerebros igual:
     · un pedido de Alma (rutina del plan o API) con la llave de su pedido, sin gastarla: «empece» lo toma y lo devuelve,
       {mejora:1, action:'relevo'} lo anota y «respuesta» lo suelta;
     · una sesión de Claude Code con el robot: relevo { que: ver|tomar|anotar|soltar, proyecto, quien, cerebro }.
   Mientras uno lo tiene (una nota en los últimos CLAUDIO_RELEVO_VIVO_MS_), otro no entra: su pedido espera. Si se corta, el Hub lo
   vuelve a mandar solo, hasta CLAUDIO_RELEVO_MAX_ veces, a donde diga claudioDonde_ (claudioRelevoRevisar_).
   Las instrucciones de Claudio están en claudio/CLAUDIO.md. Decisión 149 (docs/decisiones/149-un-solo-claudio.md) */
var CLAUDIO_RELEVO_VIVO_MS_ = 130 * 60000;   // más que los 120 min que dura como mucho el workflow «Claudio»: nunca se releva a uno vivo
var CLAUDIO_RELEVO_MAX_ = 2;                 // cuántas veces se retoma solo un pedido que se cortó; después se le dice a Juan
var CLAUDIO_RELEVO_LISTA_ = 30;             // con 300 letras cada una, el relevo cabe en su celda
var CLAUDIO_RELEVO_CEREBROS_ = ['sesion', 'plan', 'api'];

function claudioRelevoVivo_(r, ahora) { return !!(r && r.quien && !r.libre && ahora - (Number(r.ts) || 0) < CLAUDIO_RELEVO_VIVO_MS_); }
function claudioRelevoTxt_(t, n) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, n); }
/* Puro: lo de antes más lo nuevo. Las listas se suman sin repetir (lo último gana en «comprobado»); lo demás se reemplaza. */
function claudioRelevoSumar_(antes, b, ahora) {
  var r = Object.assign({ hecho: [], decidi: [], comprobado: [], veces: 0 }, antes || {}); b = b || {};
  ['hecho', 'decidi'].forEach(function (k) {
    var l = (r[k] || []).slice();
    (Array.isArray(b[k]) ? b[k] : b[k] ? [b[k]] : []).forEach(function (x) { x = claudioRelevoTxt_(x, 300); if (x && l.indexOf(x) < 0) l.push(x); });
    r[k] = l.slice(-CLAUDIO_RELEVO_LISTA_);
  });
  var comp = (r.comprobado || []).slice();
  (Array.isArray(b.comprobado) ? b.comprobado : []).forEach(function (x) {
    var que = claudioRelevoTxt_(x && x.que, 200), commit = claudioRelevoTxt_(x && x.commit, 40); if (!que) return;
    comp = comp.filter(function (y) { return y.que !== que; }).concat([{ que: que, commit: commit }]);
  });
  r.comprobado = comp.slice(-CLAUDIO_RELEVO_LISTA_);
  [['fase', 60], ['sigue', 2000], ['rama', 120], ['pr', 200], ['commit', 40]].forEach(function (x) { if (b[x[0]] != null) r[x[0]] = claudioRelevoTxt_(b[x[0]], x[1]); });
  r.ts = ahora;
  return r;
}
/* Lo que ve el cerebro que entra. null si nadie ha dejado nada. */
function claudioRelevoVer_(m) {
  var r = m && m.relevo; if (!r) return null;
  return { cerebro: r.cerebro || '', cuando: r.ts ? new Date(Number(r.ts)).toISOString() : '', fase: r.fase || '', hecho: r.hecho || [], decidi: r.decidi || [],
    comprobado: r.comprobado || [], sigue: r.sigue || '', rama: r.rama || m.rama || '', pr: r.pr || m.pr || '', commit: r.commit || '' };
}
/* Lo único que cambia el relevo. que: tomar · anotar · soltar. Con el candado y la lectura fresca. */
function claudioRelevoMover_(id, quien, que, b) {
  quien = claudioRelevoTxt_(quien, 80); if (!quien) return { ok: false, error: 'falta quien' };
  var textos = [b.fase, b.sigue].concat(b.hecho || [], b.decidi || [], (Array.isArray(b.comprobado) ? b.comprobado : []).map(function (x) { return x && x.que; })).join(' ');
  var malo = regPersonal_(textos); if (malo) return { ok: false, error: 'Nada personal en el relevo: trae ' + malo + '.' };
  var soltar = null; try { soltar = candadoTomar_(20000, { lanzar: true }); } catch (e) { return { ok: false, error: 'candado ocupado: prueba otra vez' }; }
  try {
    MICRO_LEIDAS_ = null;
    var ahora = Date.now(), todas = microFilasTodas_(), m = todas.filter(function (x) { return x.id === id; })[0];
    if (!m) return { ok: false, error: 'No existe ese trabajo.' };
    /* Un proyecto de una sesión que ya se pasó a Claude (sesion «mp:…») es el mismo trabajo que ese pedido. */
    var par = /^mp:(.+)$/.exec(String(m.sesion || '')), otro = par ? todas.filter(function (x) { return x.id === par[1]; })[0]
      : todas.filter(function (x) { return x.sesion === 'mp:' + m.id && claudioRelevoVivo_(x.relevo, ahora); })[0];
    var tiene = [m, otro].filter(function (x) { return x && claudioRelevoVivo_(x.relevo, ahora) && x.relevo.quien !== quien; })[0];
    if (tiene) return { ok: false, ocupado: true, error: 'ocupado', cerebro: tiene.relevo.cerebro || '', desde: new Date(Number(tiene.relevo.ts)).toISOString() };
    /* Anotar sin tenerlo: pasó el tiempo y otro ya lo tomó y lo soltó. No se pisa. */
    if (que !== 'tomar' && (!m.relevo || m.relevo.quien !== quien)) return { ok: false, error: 'no lo tienes: tómalo antes' };
    var r = claudioRelevoSumar_(m.relevo, b, ahora);
    if (que === 'tomar') { r.quien = quien; r.cerebro = CLAUDIO_RELEVO_CEREBROS_.indexOf(String(b.cerebro)) >= 0 ? String(b.cerebro) : ''; }
    r.libre = que === 'soltar' ? ahora : 0;
    var previo = que === 'tomar' ? (claudioRelevoVer_(m) || (otro && claudioRelevoVer_(otro))) : null;
    m.relevo = r;
    if (r.rama && !m.rama && m.origen !== REG_ORIGEN_SESION_) m.rama = r.rama;   // el siguiente ajuste sigue en la misma rama
    microGuardar_(m);
    return { ok: true, relevo: que === 'tomar' ? previo : claudioRelevoVer_(m) };
  } finally { soltar(); }
}
/* El microproyecto de un pedido, con su llave viva. '' si la llave no vale. */
function claudioRelevoMicroDePedido_(id, llave) {
  if (!claudioLlaveVale_(id, llave)) return null;
  var sh = paraClaudeHoja_(), v = sh.getRange(2, 1, sh.getLastRow() - 1, PARA_CLAUDE_CAB_.length).getValues(), c = PARA_CLAUDE_CAB_.indexOf('micro');
  for (var k = v.length - 1; k >= 0; k--) if (String(v[k][0]) === String(id)) return { micro: String(v[k][c] || '') };
  return null;
}
/* { mejora:1, action:'relevo', id, llave, … }: el pedido anota por dónde va. */
function claudioRelevoPedido_(b, que) {
  b = b || {};
  var d = claudioRelevoMicroDePedido_(b.id, b.llave); if (!d) return { ok: false, error: 'llave' };
  if (!d.micro) return { ok: true, relevo: null };   // pedidos viejos sin microproyecto
  return claudioRelevoMover_(d.micro, String(b.id), que || (b.que === 'soltar' ? 'soltar' : 'anotar'), b);
}
/* Robot relevo { que, proyecto, quien, cerebro, … }: una sesión de Claude Code. */
function claudioRelevoRobot_(b) {
  var id = String(b.proyecto || ''), que = String(b.que || 'ver');
  if (que === 'ver') {
    var m = microFilasTodas_().filter(function (x) { return x.id === id; })[0]; if (!m) return { ok: false, error: 'No existe ese trabajo.' };
    return { ok: true, vivo: claudioRelevoVivo_(m.relevo, Date.now()), relevo: claudioRelevoVer_(m) };
  }
  if (['tomar', 'anotar', 'soltar'].indexOf(que) < 0) return { ok: false, error: 'que: ver, tomar, anotar o soltar' };
  return claudioRelevoMover_(id, b.quien, que, Object.assign({ cerebro: 'sesion' }, b));
}
/* ¿Otro cerebro tiene vivo este mismo trabajo? Lo pregunta paraClaudeDisparar_ antes de lanzar: el pedido espera su turno. */
function claudioRelevoOcupado_(pedido) {
  try {
    var id = pedido && pedido.micro && pedido.micro.id; if (!id) return false;
    var m = microLeer_(id); return !!m && claudioRelevoVivo_(m.relevo, Date.now()) && m.relevo.quien !== String(pedido.id);
  } catch (e) { console.error('claudioRelevoOcupado_: ' + e); return false; }
}
/* El pedido se cortó a medias: vuelve a la espera con su relevo y sale con otro cerebro. false si ya no toca retomarlo. */
function claudioRelevoRetomar_(microId, id) {
  var m = microLeer_(microId);
  if (!m || !m.relevo || m.relevo.libre || m.relevo.quien !== String(id) || (Number(m.relevo.veces) || 0) >= CLAUDIO_RELEVO_MAX_) return false;
  var q = paraClaudeAEspera_([String(id)]); if (!q.ok || !q.en_espera.length) return false;   // ya respondió, o el candado: la próxima vuelta lo ve
  var soltar = null; try { soltar = candadoTomar_(20000, { lanzar: true }); } catch (e) { return true; }
  try {
    MICRO_LEIDAS_ = null; m = microLeer_(microId);
    m.relevo.veces = (Number(m.relevo.veces) || 0) + 1; m.relevo.libre = Date.now(); microGuardar_(m);
  } finally { soltar(); }
  return true;
}
/* Cada 10 min (procesarCola): los pedidos que empezaron y llevan CLAUDIO_RELEVO_VIVO_MS_ sin una nota. */
function claudioRelevoRevisar_() {
  var c = CacheService.getScriptCache(); if (c.get('relevo_revisar')) return 0; c.put('relevo_revisar', '1', 600);
  var ahora = Date.now(), n = 0;
  microFilas_().filter(function (m) { return m.estado === MICRO_ESTADOS_.trabajo && m.relevo && !m.relevo.libre && /^pc\d+$/.test(String(m.relevo.quien)) && !claudioRelevoVivo_(m.relevo, ahora); }).slice(0, 5).forEach(function (m) {
    try {
      if ((Number(m.relevo.veces) || 0) < CLAUDIO_RELEVO_MAX_) { if (claudioRelevoRetomar_(m.id, m.relevo.quien)) n++; return; }
      m.relevo.libre = ahora; microGuardar_(m);
      paraClaudeAvisar_(m.nombre, 'Claudio se cortó varias veces en este trabajo. Lo que alcanzó a hacer quedó guardado.', 'fallo', m.id);
    } catch (e) { console.error('claudioRelevoRevisar_ ' + m.id + ': ' + e); }
  });
  return n;
}

/* ── La Memoria privada de Claudio: lo que los tres cerebros deben saber y no puede ir en el repo público. Vive en la
   Biblioteca de Claudio (biblioteca.js), así cada pedido la ve en su lista; la sesión la lee y la reemplaza con el robot. */
var CLAUDIO_MEMORIA_ = 'Memoria privada de Claudio';
function claudioMemoria_(b) {
  var hay = biblioActivos_().filter(function (d) { return d.nombre === CLAUDIO_MEMORIA_; }), texto = String((b && b.texto) || '').trim();
  if (!texto) return { ok: true, texto: hay[0] ? DriveApp.getFileById(hay[0].texto_id).getBlob().getDataAsString() : '' };
  var adm = agPrincipal_(); if (!adm) return { ok: false, error: 'sin administrador principal' };
  var r = bibliotecaSubir_({ email: adm.email }, { tipo: 'documento', nombre: CLAUDIO_MEMORIA_, para_que: 'LÉELA SIEMPRE antes de empezar: lo que Juan decidió y es privado', texto: texto });
  if (r.ok) hay.forEach(function (d) { bibliotecaQuitar_({ email: adm.email }, d.id); });   // quitar solo la saca de la lista: la anterior sigue en el Drive
  return r.ok ? { ok: true, id: r.documento.id, caracteres: r.documento.caracteres } : r;
}

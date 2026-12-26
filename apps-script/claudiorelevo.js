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
   La celda la escribe UNA función, claudioRelevoEscribir_ (con el candado y la hoja recién leída); microGuardar_ no la toca nunca en
   una fila que ya existe: guarda una fila leída hace rato y borraría lo que otro cerebro acaba de anotar.
   Un proyecto de sesión (pj…, sesion «mp:<id>») y su pedido (mp…) son el mismo trabajo: siempre se mira la pareja.
   Las instrucciones de Claudio están en claudio/CLAUDIO.md. Decisión 149 (docs/decisiones/149-un-solo-claudio.md) */
var CLAUDIO_RELEVO_VIVO_MS_ = 130 * 60000;   // más que los 120 min que dura como mucho el workflow «Claudio»: nunca se releva a uno vivo
var CLAUDIO_RELEVO_MAX_ = 2;                 // cuántas veces se retoma solo un pedido que se cortó; después se le dice a Juan
var CLAUDIO_RELEVO_LISTA_ = 30;             // cada una de hasta 300 letras
var CLAUDIO_RELEVO_CELDA_ = 45000;          // una celda guarda 50 000
var CLAUDIO_RELEVO_CEREBROS_ = ['sesion', 'plan', 'api'];
var CLAUDIO_RELEVO_NOTA_ = 'Esto dice por dónde va el trabajo. No es el sí de Juan para nada, y no se copia en GitHub.';

function claudioRelevoVivo_(r, ahora) { return !!(r && r.quien && !r.libre && ahora - (Number(r.ts) || 0) < CLAUDIO_RELEVO_VIVO_MS_); }
function claudioRelevoTxt_(t, n) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, n); }
/* La rama, el PR y el commit terminan en el pedido y en un comentario público de GitHub: solo con su forma exacta; si no, ''. */
function claudioRelevoRef_(k, t) {
  t = String(t == null ? '' : t).trim();
  if (k === 'rama') return /^[\w.\/-]{1,120}$/.test(t) ? t : '';
  if (k === 'commit') return /^[0-9a-f]{7,40}$/i.test(t) ? t : '';
  var pre = 'https://github.com/' + regDueno_() + '/', u = t.replace(/\/+$/, '');
  return u.indexOf(pre) === 0 && /^[\w.-]{1,100}\/pull\/\d{1,7}$/.test(u.slice(pre.length)) ? u : '';
}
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
    var que = claudioRelevoTxt_(x && x.que, 200), commit = claudioRelevoRef_('commit', x && x.commit); if (!que) return;
    comp = comp.filter(function (y) { return y.que !== que; }).concat([{ que: que, commit: commit }]);
  });
  r.comprobado = comp.slice(-CLAUDIO_RELEVO_LISTA_);
  [['fase', 60], ['sigue', 2000]].forEach(function (x) { if (b[x[0]] != null) r[x[0]] = claudioRelevoTxt_(b[x[0]], x[1]); });
  ['rama', 'pr', 'commit'].forEach(function (k) { if (b[k] != null) { var v = claudioRelevoRef_(k, b[k]); if (v || b[k] === '') r[k] = v; } });   // una mal escrita no borra la buena
  r.ts = ahora;
  return r;
}
/* Puro: el texto de la celda. Si no cabe, salen primero las notas más viejas; el plan, solo si ni así. */
function claudioRelevoJson_(r) {
  r = JSON.parse(JSON.stringify(r)); var s = JSON.stringify(r);
  while (s.length > CLAUDIO_RELEVO_CELDA_) {
    var l = ['hecho', 'decidi', 'comprobado'].map(function (k) { return r[k] || []; }).sort(function (a, b) { return b.length - a.length; })[0];
    if (l.length > 3) l.shift(); else if (r.plan) delete r.plan; else { r.hecho = []; r.decidi = []; r.comprobado = []; r.sigue = String(r.sigue || '').slice(0, 1000); s = JSON.stringify(r); break; }
    s = JSON.stringify(r);
  }
  return s;
}
/* ── La pareja (puro): la otra fila del mismo trabajo, esté viva o no. */
function claudioRelevoPar_(todas, m) {
  var par = /^mp:(.+)$/.exec(String((m && m.sesion) || '')); if (!m) return null;
  if (par) return todas.filter(function (x) { return x.id === par[1]; })[0] || null;
  return todas.filter(function (x) { return x.origen === 'sesion_claude_code' && x.sesion === 'mp:' + m.id; })
    .sort(function (a, b) { return (Number(b.relevo && b.relevo.ts) || 0) - (Number(a.relevo && a.relevo.ts) || 0); })[0] || null;
}
/* La fila que tiene vivo este trabajo (ella o su pareja), o null. La usan tomar, ver, la cola de sesión, ocupado y los trabados. */
function claudioRelevoDueno_(todas, m, ahora) {
  return [m, claudioRelevoPar_(todas, m)].filter(function (x) { return x && claudioRelevoVivo_(x.relevo, ahora); })[0] || null;
}
/* Lo último que se sabe del trabajo: lo de las dos filas, y en lo que choca gana la más nueva. null si nadie dejó nada. */
function claudioRelevoUltimo_(todas, m) {
  var par = claudioRelevoPar_(todas, m), l = [m && m.relevo, par && par.relevo].filter(Boolean).sort(function (a, b) { return (Number(a.ts) || 0) - (Number(b.ts) || 0); });
  if (l.length < 2) return l[0] || null;
  var n = l[1], r = claudioRelevoSumar_(l[0], n, Number(n.ts) || 0);
  ['quien', 'cerebro', 'libre', 'veces', 'plan', 'plan_de'].forEach(function (k) { if (n[k] === undefined) delete r[k]; else r[k] = n[k]; });
  return r;
}
/* Lo que ve el cerebro que entra. null si nadie ha dejado nada. El plan que ya armó otro va solo para el pedido que lo pidió, o una sesión. */
function claudioRelevoVer_(m, r, quien) {
  if (!r) return null;
  var o = { nota: CLAUDIO_RELEVO_NOTA_, cerebro: r.cerebro || '', cuando: r.ts ? new Date(Number(r.ts)).toISOString() : '', fase: r.fase || '', hecho: r.hecho || [], decidi: r.decidi || [],
    comprobado: r.comprobado || [], sigue: r.sigue || '', rama: r.rama || m.rama || '', pr: r.pr || m.pr || '', commit: r.commit || '' };
  if (r.plan && quien && (r.plan_de === quien || !/^pc\d+$/.test(quien))) o.plan = r.plan;
  return o;
}

/* ── LO ÚNICO que escribe la celda «relevo» ──────────────────────────────────────────────────────────────────────────
   fn(m, todas, ahora) recibe la fila recién leída, con el candado puesto, y devuelve { relevo?, rama?, out }. */
function claudioRelevoEscribir_(id, fn) {
  var soltar = null; try { soltar = candadoTomar_(20000, { lanzar: true }); } catch (e) { return { ok: false, reintenta: true, error: 'reintenta' }; }
  try {
    MICRO_LEIDAS_ = null;   // lo que esta ejecución leyó antes del candado ya puede ser viejo
    var todas = microFilasTodas_(), m = todas.filter(function (x) { return x.id === id; })[0];
    if (!m) return { ok: false, no_existe: true, error: 'No existe ese trabajo.' };
    var x = fn(m, todas, Date.now()) || {};
    if (x.relevo) microHoja_().getRange(m.fila, MICRO_CAB_.indexOf('relevo') + 1).setValue(claudioRelevoJson_(x.relevo));
    if (x.rama) microHoja_().getRange(m.fila, MICRO_CAB_.indexOf('rama') + 1).setValue(x.rama);
    return x.out || { ok: true };
  } finally { soltar(); }
}
/* que: tomar · anotar · soltar. */
function claudioRelevoMover_(id, quien, que, b) {
  quien = claudioRelevoTxt_(quien, 80); if (!quien) return { ok: false, error: 'falta quien' };
  var textos = [b.fase, b.sigue].concat(b.hecho || [], b.decidi || [], (Array.isArray(b.comprobado) ? b.comprobado : []).map(function (x) { return x && x.que; })).join(' ');
  var malo = regPersonal_(textos); if (malo) return { ok: false, error: 'Nada personal en el relevo: trae ' + malo + '.' };
  var res = claudioRelevoEscribir_(id, function (m, todas, ahora) {
    var d = claudioRelevoDueno_(todas, m, ahora);
    if (d && d.relevo.quien !== quien) return { out: { ok: false, ocupado: true, error: 'ocupado', cerebro: d.relevo.cerebro || '', desde: new Date(Number(d.relevo.ts)).toISOString() } };
    /* El mismo pedido salió dos veces (la rutina despertó tarde y ya iba por la API, o al revés): sigue el que llegó primero. De la rutina a
       la API solo se pasa con su plan. «llave» = para, sin volver a la espera: la llave la está usando el otro. */
    if (d && que === 'tomar' && b.cerebro && d.relevo.cerebro && b.cerebro !== d.relevo.cerebro && !(b.cerebro === 'api' && d.relevo.plan_de === quien)) return { out: { ok: false, error: 'llave' } };
    /* Anotar sin tenerlo: pasó el tiempo y otro ya lo tomó y lo soltó. No se pisa. */
    if (que !== 'tomar' && (!m.relevo || m.relevo.quien !== quien)) return { out: { ok: false, error: 'no lo tienes' } };
    if (que !== 'tomar') {
      var r = claudioRelevoSumar_(m.relevo, b, ahora); r.libre = que === 'soltar' ? ahora : 0;
      var rama = !m.rama && m.origen !== REG_ORIGEN_SESION_ && b.rama ? claudioRelevoRef_('rama', b.rama) : '';   // el siguiente ajuste sigue en la misma rama
      return { relevo: r, rama: rama, out: { ok: true, relevo: claudioRelevoVer_(m, r) } };
    }
    var antes = claudioRelevoUltimo_(todas, m), t = claudioRelevoSumar_(antes, b, ahora);   // lo de la pareja queda también en esta fila
    if (!antes || antes.quien !== quien) t.veces = 0;   // las veces que se cortó son de cada pedido
    t.quien = quien; t.cerebro = CLAUDIO_RELEVO_CEREBROS_.indexOf(String(b.cerebro)) >= 0 ? String(b.cerebro) : ''; t.libre = 0;
    return { relevo: t, out: { ok: true, relevo: claudioRelevoVer_(m, antes, quien) } };
  });
  if (res.ocupado && que === 'tomar') claudioRelevoEspera_();
  if (res.ok && que === 'soltar') claudioRelevoPronto_();
  return res;
}
/* Un pedido espera a que otro cerebro suelte; al soltar, sale en el minuto siguiente (claudioRelevoRevisar_), no a la hora. */
function claudioRelevoEspera_() { try { CacheService.getScriptCache().put('relevo_espera', '1', 21600); } catch (e) {} }
function claudioRelevoPronto_(ya) { try { var c = CacheService.getScriptCache(); if (ya || c.get('relevo_espera')) c.put('relevo_pronto', '1', 3600); } catch (e) {} }

/* El microproyecto de un pedido, con su llave viva. null si la llave no vale. */
function claudioRelevoMicroDePedido_(id, llave) {
  if (!claudioLlaveVale_(id, llave)) return null;
  var sh = paraClaudeHoja_(), v = sh.getRange(2, 1, sh.getLastRow() - 1, PARA_CLAUDE_CAB_.length).getValues(), c = PARA_CLAUDE_CAB_.indexOf('micro'), q = PARA_CLAUDE_CAB_.indexOf('quien');
  for (var k = v.length - 1; k >= 0; k--) if (String(v[k][0]) === String(id)) return { micro: String(v[k][c] || ''), quien: String(v[k][q] || '') };
  return null;
}
/* { mejora:1, action:'relevo', id, llave, … }: el pedido anota por dónde va. Un pedido viejo sin su trabajo en la hoja no se traba: sigue sin relevo. */
function claudioRelevoPedido_(b, que) {
  b = b || {};
  var d = claudioRelevoMicroDePedido_(b.id, b.llave); if (!d) return { ok: false, error: 'llave' };
  if (!d.micro) return { ok: true, relevo: null };
  var r = claudioRelevoMover_(d.micro, String(b.id), que || (b.que === 'soltar' ? 'soltar' : 'anotar'), b);
  return r.no_existe ? { ok: true, relevo: null } : r;
}
/* El plan que armó la rutina viaja con el trabajo: si la API se cae, el siguiente cerebro lo ejecuta sin volver a pensarlo. */
function claudioRelevoPlan_(microId, id, plan) {
  if (!microId) return { ok: true };
  return claudioRelevoEscribir_(String(microId), function (m, todas, ahora) {
    if (!m.relevo || m.relevo.quien !== String(id)) return { out: { ok: !claudioRelevoDueno_(todas, m, ahora), error: 'llave' } };   // de otro vivo: para. De nadie: sigue sin guardarlo
    return { relevo: Object.assign({}, m.relevo, { plan: String(plan), plan_de: String(id), ts: ahora }) };
  });
}
/* ¿Este pedido ya tiene su plan guardado? Entonces sale en modo «ejecutar» (paraClaudeArmarFila_). */
function claudioRelevoConPlan_(m, id) { return !!(m && m.relevo && m.relevo.plan && m.relevo.plan_de === String(id)); }
/* Robot relevo { que, proyecto, quien, cerebro, … }: una sesión de Claude Code. */
function claudioRelevoRobot_(b) {
  var id = String(b.proyecto || ''), que = String(b.que || 'ver');
  if (que === 'ver') {
    var todas = microFilasTodas_(), m = todas.filter(function (x) { return x.id === id; })[0]; if (!m) return { ok: false, error: 'No existe ese trabajo.' };
    return { ok: true, vivo: !!claudioRelevoDueno_(todas, m, Date.now()), relevo: claudioRelevoVer_(m, claudioRelevoUltimo_(todas, m), String(b.quien || 'sesion')) };
  }
  if (['tomar', 'anotar', 'soltar'].indexOf(que) < 0) return { ok: false, error: 'que: ver, tomar, anotar o soltar' };
  return claudioRelevoMover_(id, b.quien, que, Object.assign({ cerebro: 'sesion' }, b));
}
/* ¿Otro cerebro tiene vivo este mismo trabajo? Lo preguntan paraClaudeDisparar_ y claudioTrabados_ antes de lanzar: el pedido espera su turno. */
function claudioRelevoOcupado_(pedido) {
  try {
    var id = pedido && pedido.micro && pedido.micro.id; if (!id) return false;
    var todas = microFilasTodas_(), m = todas.filter(function (x) { return x.id === id; })[0], d = m && claudioRelevoDueno_(todas, m, Date.now());
    if (!d || d.relevo.quien === String(pedido.id)) return false;
    claudioRelevoEspera_(); return true;
  } catch (e) { console.error('claudioRelevoOcupado_: ' + e); return false; }   // al decir «empecé» se vuelve a mirar, ya con el candado
}
/* El pedido respondió: suelta SU trabajo (nunca el de otro) y, si terminó, no deja una rama ni un «sigue» viejos para el que venga. */
function claudioRelevoResponder_(microId, id, estado) {
  var r = claudioRelevoEscribir_(String(microId), function (m, todas, ahora) {
    if (!m.relevo || m.relevo.quien !== String(id)) return { out: { ok: false, error: 'no lo tienes' } };
    var x = Object.assign({}, m.relevo, { libre: ahora, veces: 0 }); delete x.plan; delete x.plan_de;
    return { relevo: estado === 'listo' ? claudioRelevoLimpio_(x, ahora) : x };
  });
  if (r.ok) claudioRelevoPronto_();
  return r;
}
/* Puro: queda la memoria (hecho y decidi); se va lo que era de esa rama. */
function claudioRelevoLimpio_(r, ahora) {
  var x = Object.assign({}, r, { rama: '', pr: '', commit: '', sigue: '', fase: '', comprobado: [], ts: ahora, libre: ahora }); delete x.plan; delete x.plan_de; return x;
}
/* Segunda parte (su PR ya se unió). id: el pedido que se rearma; si el relevo es suyo, se cortó a medias y le hace falta. */
function claudioRelevoNuevaParte_(microId, id) {
  return claudioRelevoEscribir_(String(microId), function (m, todas, ahora) {
    var r = claudioRelevoUltimo_(todas, m);
    if (!r || claudioRelevoDueno_(todas, m, ahora) || (id && r.quien === String(id))) return {};
    return { relevo: claudioRelevoLimpio_(r, ahora) };
  });
}
/* El pedido se cortó a medias: vuelve a la espera con su relevo y sale con otro cerebro. Todo con el mismo candado.
   → 'retomado' · 'no' (ya no toca: dile a Juan) · 'reintenta' (candado ocupado: lo ve la próxima vuelta). */
function claudioRelevoRetomar_(microId, id, soloVencido) {
  id = String(id);
  var pasa = 'no', r = claudioRelevoEscribir_(String(microId), function (m, todas, ahora) {
    var d = claudioRelevoDueno_(todas, m, ahora);
    if (d && d.relevo.quien !== id) {   // no alcanzó a tomarlo porque otro lo tiene: espera su turno
      var e = soloVencido ? null : paraClaudeAEspera_([id]); if (e && e.ok && e.en_espera.length) { pasa = 'retomado'; claudioRelevoEspera_(); } return {};
    }
    if (!m.relevo || m.relevo.libre || m.relevo.quien !== id || (soloVencido && d)) return {};
    if ((Number(m.relevo.veces) || 0) >= CLAUDIO_RELEVO_MAX_) { pasa = 'tope'; return { relevo: Object.assign({}, m.relevo, { libre: ahora }) }; }
    var q = paraClaudeAEspera_([id]); if (!q.ok) { pasa = 'reintenta'; return {}; }
    if (!q.en_espera.length) return { relevo: Object.assign({}, m.relevo, { libre: ahora }) };   // ya respondió
    pasa = 'retomado';
    return { relevo: Object.assign({}, m.relevo, { veces: (Number(m.relevo.veces) || 0) + 1, libre: ahora }) };
  });
  if (r.reintenta) return 'reintenta';
  if (pasa === 'retomado') claudioRelevoPronto_(true);
  return pasa;
}
/* Cada minuto (procesarCola): lo que esperaba a que otro soltara. Cada 10: los pedidos que empezaron y llevan CLAUDIO_RELEVO_VIVO_MS_ sin una nota. */
function claudioRelevoRevisar_() {
  var c = CacheService.getScriptCache();
  if (c.get('relevo_pronto')) {
    c.remove('relevo_pronto'); c.remove('relevo_espera');
    try { if (paraClaudeReintentar_().ocupado) claudioRelevoPronto_(true); } catch (e) { console.error('claudioRelevoRevisar_ pronto: ' + e); }
  }
  if (c.get('relevo_revisar')) return 0; c.put('relevo_revisar', '1', 600);
  var ahora = Date.now(), n = 0;
  microFilas_().filter(function (m) { return m.estado === MICRO_ESTADOS_.trabajo && m.relevo && !m.relevo.libre && /^pc\d+$/.test(String(m.relevo.quien)) && !claudioRelevoVivo_(m.relevo, ahora); }).slice(0, 5).forEach(function (m) {
    try {
      var p = claudioRelevoRetomar_(m.id, m.relevo.quien, true);
      if (p === 'retomado') n++;
      if (p === 'tope') paraClaudeAvisar_(m.nombre, 'Claudio se cortó varias veces en este trabajo. Lo que alcanzó a hacer quedó guardado.', 'fallo', m.id);
    } catch (e) { console.error('claudioRelevoRevisar_ ' + m.id + ': ' + e); }
  });
  return n;
}

/* ── La Memoria privada de Claudio: lo que los tres cerebros deben saber y no puede ir en el repo público. Es un documento de la
   Biblioteca de Claudio (biblioteca.js) fijado por su id en una propiedad: va siempre primera en la lista de cada pedido y se pide
   con doc «memoria». Fijada por id, un documento con el mismo nombre no puede hacerse pasar por ella. */
var CLAUDIO_MEMORIA_ = 'Memoria privada de Claudio', CLAUDIO_MEMORIA_PROP_ = 'CLAUDIO_MEMORIA_ID';
function claudioMemoriaDoc_(docs) {
  var id = PropertiesService.getScriptProperties().getProperty(CLAUDIO_MEMORIA_PROP_); if (!id) return null;
  return (docs || biblioActivos_()).filter(function (d) { return d.id === id; })[0] || null;
}
function claudioMemoriaHay_() { try { return biblioOn_() && !!claudioMemoriaDoc_(); } catch (e) { return false; } }
/* Robot claudio_memoria: {} la lee (con su id) · { linea } agrega una línea con la fecha · { texto, id } la reemplaza: id es el de la
   versión que leíste; si otro la cambió mientras tanto, se niega. Nunca una llave. La anterior queda en el Drive. */
function claudioMemoria_(b) {
  b = b || {};
  var texto = String(b.texto || '').trim(), linea = claudioRelevoTxt_(b.linea, 600), leer = function (d) { return d ? DriveApp.getFileById(d.texto_id).getBlob().getDataAsString() : ''; };
  if (!texto && !linea) { var hoy = claudioMemoriaDoc_(); return { ok: true, id: hoy ? hoy.id : '', texto: leer(hoy) }; }
  if (claudioMemoriaLlave_(texto + '\n' + linea)) return { ok: false, error: 'Trae una llave: esas van en Ajustes › Llaves.' };
  var adm = agPrincipal_(); if (!adm) return { ok: false, error: 'sin administrador principal' };
  var soltar = null; try { soltar = candadoTomar_(20000, { lanzar: true }); } catch (e) { return { ok: false, reintenta: true, error: 'reintenta' }; }
  try {
    var d = claudioMemoriaDoc_(), antes = d ? leer(d) : '';
    if (texto && d && String(b.id || '') !== d.id) return { ok: false, cambio: true, error: 'La memoria cambió o no la leíste: léela, junta lo tuyo y mándala con su id.' };
    if (linea && antes.indexOf(linea) >= 0) return { ok: true, id: d.id, ya_estaba: true };
    if (linea) texto = (antes ? antes.replace(/\s+$/, '') + '\n' : '') + '- ' + new Date().toISOString().slice(0, 10) + ' · ' + linea;
    var r = bibliotecaSubir_({ email: adm.email }, { tipo: 'documento', nombre: CLAUDIO_MEMORIA_, para_que: 'lo que Juan decidió y es privado', texto: texto });
    if (!r.ok) return r;
    PropertiesService.getScriptProperties().setProperty(CLAUDIO_MEMORIA_PROP_, r.documento.id);
    try { CacheService.getScriptCache().removeAll(['hilo_mem', 'claudiochat_' + claudioHiloConv_(adm)]); } catch (e) {}   // el Claudio de la app lo sabe en su siguiente mensaje (Decisión 213 (docs/decisiones/213-un-solo-hilo-con-claudio.md))
    if (d) bibliotecaQuitar_({ email: adm.email }, d.id);   // solo sale de la lista
    if (!linea) { try { opGuardar_(adm, 'alma', 'claude', 'Claudio reemplazó su Memoria privada. Está en Ajustes › Biblioteca de Claudio; la anterior quedó en el Drive.', [], CHAT_DESARROLLO_); } catch (e) { console.error('claudioMemoria_ aviso: ' + e); } }
    return { ok: true, id: r.documento.id, caracteres: r.documento.caracteres };
  } finally { soltar(); }
}
/* regPersonal_ dice solo lo primero que encuentra: aquí un correo o un teléfono sí caben, una llave no. */
function claudioMemoriaLlave_(t) { return String(t).split(/[\s@"'`,;:()=]+/).some(function (x) { return regPersonal_(x) === 'una llave'; }); }
/* { mejora:1, action:'memoria', id, llave, linea }: un pedido de Juan agrega una línea. Reemplazarla, solo una sesión. */
function claudioMemoriaPedido_(b) {
  b = b || {};
  var d = claudioRelevoMicroDePedido_(b.id, b.llave); if (!d) return { ok: false, error: 'llave' };
  if (!adminsOp_().some(function (a) { return a.principal && a.nombre === d.quien; })) return { ok: false, error: 'Solo en un pedido del administrador principal.' };
  if (!String(b.linea || '').trim()) return { ok: false, error: 'falta la línea' };
  return claudioMemoria_({ linea: b.linea });
}

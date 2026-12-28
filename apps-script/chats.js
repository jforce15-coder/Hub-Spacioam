/* ═══ CHATS (Juan, 28-dic-2026: «una sección inbox o chat… solo lo relevante, lo que nosotros tenemos que contestar… poner siempre
   lo más importante hasta arriba… ver únicamente el chat de la notificación y el historial de ese tema: esto fue porque yo le pedí
   a Alma tal cosa») ═══
   No es otra lista ni otro estado: lee lo que ya decide el Centro de mando (pendientesTodo_), lo ordena con el puntaje de La lista
   (listaPuntaje_) y comparte lo pospuesto con ella (listaEst_.pos). Contestar sigue siendo pendResponder y opEnviar.
     · lista    lo que espera a Juan, 5 a la vista y el resto en «mas», cada uno con su porqué (chatsMotivo_).
     · ultima   la última lista armada, al instante, mientras llega la fresca (Decisión 199).
     · tema     el historial de UN tema, del más nuevo hacia atrás, con su pedido original marcado.
     · casa     los temas de Alma, de Claudio, del equipo de desarrollo o del Consejo.
     · callado  lo que no entró a la lista y por qué (chatsPorqueCallado_).
     · posponer { id, hasta } en ms; 0 lo trae ya.
   Solo el administrador principal, y lo decide la sesión: cada tema se compara con su correo antes de leerlo.
   Decisión 226 (docs/decisiones/226-chats-lo-que-espera-a-juan.md). Revisión: .github/chats.js. */
var CHATS_MAX_ = 5, CHATS_PAG_ = 30, CHATS_ID_RE_ = /^[A-Za-z0-9:_.~\-]{1,120}$/, CHATS_POSPONER_MAX_ = 14 * 86400000;
var CHATS_PERSONA_ = { rojo: 1, escalado: 1, promesa: 1, socio: 1, amenidad: 1, extension: 1, red_salidas: 1, entrega: 1 };
/* Lo que suma cada motivo al puntaje de La lista: primero lo que se vence o tiene a alguien esperando. */
var CHATS_PESO_ = { plazo: 30, persona: 25, dinero: 12, trabajo: 8, decision: 0 };
var CHATS_FIJOS_ = ['alma', 'claudio', 'equipo', 'consejo'];
/* Quién escribe un aviso y de qué tema: el trabajo de desarrollo es de Claudio y un debate, del Consejo; lo demás, de Alma (sin firma). */
var CHATS_QUIEN_ = { claudio: 'Claudio', consejo: 'Consejo de sabios' };
function chatsQuien_(tipo) { return /^(consejo|debate)_/.test(String(tipo || '')) ? 'consejo' : /^(claude|claudio|escalar)_/.test(String(tipo || '')) ? 'claudio' : ''; }
/* pd: la tarjeta que acompaña al aviso; su título y sus líneas salen con él, así que también se revisan. */
function chatsFirma_(a, pd) {
  var q = chatsQuien_(a && a.tipo); if (!q) return {};
  var p = ((a.datos || []).filter(function (x) { return /^Pedido: /.test(x); })[0] || '').slice(8, 68).trim();
  /* Lo reservado sale con un aviso general: firmado, sin tema ni detalle (chatsReservado_, avisoFuera_). a.reservado se decidió con el
     texto entero, al crear el aviso (avisoTexto_ y vozAvisoPoner_). */
  var r = a.reservado || chatsReserva_([a.texto, a.titulo, a.voz].concat(a.datos || [], pd ? [pd.titulo, pd.resumen, pd.detalle] : []).join(' · '));
  return r ? { quien: q, reservado: String(r) } : p ? { quien: q, tema: p } : { quien: q };
}
/* De qué es lo reservado: un huésped, un acceso, dinero u otra persona; '' si no lo es. Siempre con el texto entero, sin cortar. */
function chatsReserva_(t) {
  t = String(t || '');
  return CHATS_HUESPED_RE_.test(t) ? 'huesped' : CHATS_ACCESO_RE_.test(t) ? 'acceso' : CHATS_DINERO_RE_.test(t) || new RegExp('(^|[^\\w/=])' + AVISO_MONTO_).test(t) ? 'dinero' : CHATS_OTRO_RE_.test(t) ? 'otro' : '';
}
var CHATS_HUESPED_RE_ = /hu[eé]sped|\bguests?\b|\breserva|\brese[nñ]a|\bestad[ií]as?\b|\bairbnb|\bbooking|check.?(in|out)\b/i;
var CHATS_DINERO_RE_ = /\bpag(?!in)|\bcobr|\bfactur|\btarjetas?\b|\bbancos?\b|\bsaldo|\bdinero|\bprecio|\btarifa|\bmontos?\b|\bgast|\bingres|\breembols|\bdep[oó]sito|\btransferencia|\bplanilla|\bsueldo|\bquetzal|\bd[oó]lar|\bpesos\b|\beuros?\b/i;
var CHATS_ACCESO_RE_ = (function () {
  var n = '\\b\\d{4,8}\\b', l = '(?:\\bentr(?:a|ar|ada|o)\\b|\\bacces|\\bcerradura|\\bport[oó]n|\\bcaja\\b|\\bcandado|\\balarma|\\blobby|\\bteclado|\\bcombinaci[oó]n)';
  return new RegExp('\\bclaves?\\b|\\bc[oó]digos?\\b|\\bpin(?:es)?\\b|\\bpuertas?\\b|\\bllaves?\\b|\\bwi-?fi\\b|\\bcontrase[nñ]as?|\\bpasswords?\\b|' + l + '[^.;?!]{0,40}' + n + '|' + n + '[^.;?!]{0,40}' + l, 'i');
})();
var CHATS_OTRO_RE_ = /\binquilin|\bclientes?\b|\bmensajes?\s+(?:para|a)\b|\b(?:diles?|dec[ií]rles?|(?:escr[ií]b|av[ií]s|cont[eé]st|resp[oó]nd|m[aá]nd|env[ií])[a-záéí]*les?)\s+(?:\S+\s+){0,3}?a\s|\bles?\s+(?:escrib|dig|avis|contest|respond|mand|env[ií])[a-záéíó]*\s+(?:\S+\s+){0,3}?a\s/i;
/* El aviso general: dice qué hacer, nunca de quién ni cuánto. */
function chatsReservado_(a, de) {
  var tipo = String((a && a.tipo) || ''), hay = function (re) { return ((a && a.datos) || []).some(function (x) { return re.test(String(x)); }); };
  if (tipo === 'claude_pregunta' || hay(/^La duda: /)) return 'Tengo una duda sobre ' + ({ huesped: 'un huésped', acceso: 'un acceso', dinero: 'un tema de dinero' }[de] || 'algo de otra persona') + '. Ábrela para verla.';
  if (tipo === 'claude_consulta' || hay(/^Respuesta: /)) return 'Ya tengo la respuesta que pediste. Ábrela para verla.';
  if (/^(claude_fallo|escalar_no_)/.test(tipo) || hay(/^Qué pasó: /)) return 'No pude terminar algo que pediste. Ábrelo para ver por qué.';
  if (/^(claude_listo|claude_unido|escalar_entregado)$/.test(tipo)) return 'Ya quedó algo que pediste. Ábrelo para verlo.';
  return 'Hay una novedad de algo que pediste. Ábrela para verla.';
}
/* Lo que el aviso dice, como en cualquier mensajería: la duda, la respuesta o lo que pasó, no «tengo una duda» (Juan, 28-dic-2026:
   ver qué le dijo). Sale de los datos del aviso (avisotexto.js); sin ellos, ''. */
function chatsDicho_(a) {
  var d = {}; ((a && a.datos) || []).forEach(function (x) { var m = /^(La duda|Respuesta|Qué pasó|Por qué): ([\s\S]+)$/.exec(String(x)); if (m) d[m[1]] = m[2].trim(); });
  var mal = d['Qué pasó'] || (/^escalar_no/.test(String((a && a.tipo) || '')) ? d['Por qué'] : '');
  return d['La duda'] || d.Respuesta || (mal && mal !== 'no quedó terminado' ? 'No se pudo terminar: ' + mal : '');
}

function chatsApi_(ses, b) {
  var adm = paraClaudePrincipalSes_(ses); if (!adm) return { ok: false, no: true, error: 'Solo el administrador principal.' };
  b = b || {}; var op = String(b.op || 'lista'), id = String(b.id || '');
  if (id && !CHATS_ID_RE_.test(id)) return { ok: false, error: 'id' };
  if (op === 'lista') return pcRespuesta_('chats', adm, b.v, function () { return chatsLista_(ses, adm); });
  if (op === 'ultima') return pcUltima_('chats', adm);
  if (op === 'tema') return chatsTema_(ses, adm, id, String(b.antes || ''));
  if (op === 'casa') return chatsCasa_(adm, String(b.k || ''));
  if (op === 'callado') return chatsCallado_(ses);
  if (op === 'posponer') return chatsPosponer_(adm, id, Number(b.hasta) || 0);
  return { ok: false, error: 'op' };
}

/* ── Las reglas (puras: las prueba .github/chats.js) ── */
/* El plazo que dice el texto («vence mañana», «hasta la 1:00 p. m.»), en ms, o 0. «mañana» se cuenta desde el día en que se
   escribió (ts), no desde hoy. dia(ms) → 'yyyy-MM-dd' y hueso → '-06:00', los de la zona de Spacio AM. */
function chatsVence_(texto, ts, dia, huso) {
  var t = String(texto || '').toLowerCase(); if (!ts) return 0;
  var en = function (d, h) { return Date.parse(dia(d) + 'T' + h + huso) || 0; };
  var h = /\b(?:hasta|antes de)\s+las?\s+(\d{1,2})(?::(\d{2}))?\s*(a|p)\.?\s?m\b/.exec(t);
  if (h && Number(h[1]) >= 1 && Number(h[1]) <= 12) return en(ts, ('0' + (Number(h[1]) % 12 + (h[3] === 'p' ? 12 : 0))).slice(-2) + ':' + (h[2] || '00') + ':00');
  var m = /\b(?:venc\w*|caduca\w*|cierra\w*|se acaba|plazo|l[ií]mite|[uú]ltimo d[ií]a)\b[^.;?!]{0,40}?\b(hoy|mañana)(?![a-záéíóúñ])/.exec(t);
  return m ? en(ts + (m[1] === 'hoy' ? 0 : 86400000), '23:59:00') : 0;
}
/* Por qué llega a Juan: hay un plazo, alguien espera, es dinero o su trabajo no sigue sin él. { k, frase }. */
function chatsMotivo_(x, ahora, dia, hora) {
  var hace = x.espera ? listaHoras_(ahora - x.espera) : '';
  if (x.vence && x.vence > ahora - 86400000 && x.vence < ahora + 2 * 86400000) {
    var d = dia(x.vence), justo = /T?23:59/.test(hora(x.vence)) ? '' : hora(x.vence);
    if (x.vence <= ahora) return { k: 'plazo', frase: justo && d === dia(ahora) ? 'Venció a las ' + justo : 'Ya venció' };
    return { k: 'plazo', frase: 'Vence ' + (d === dia(ahora) ? 'hoy' : d === dia(ahora + 86400000) ? 'mañana' : 'pasado mañana') + (justo ? ' a las ' + justo : '') };
  }
  if (CHATS_PERSONA_[x.origen]) return { k: 'persona', frase: 'Alguien espera' + (hace ? ' hace ' + hace : ' tu respuesta') };
  if (x.dinero) return { k: 'dinero', frase: 'Es dinero y solo tú lo decides' };
  if (x.quien === 'claudio') return { k: 'trabajo', frase: 'Claudio no sigue hasta que contestes' };
  return { k: 'decision', frase: hace && ahora - x.espera > 3600000 ? 'Espera tu decisión hace ' + hace : 'Espera tu decisión' };
}
/* Lo que no está en la lista, con su porqué. */
function chatsPorqueCallado_(x) {
  if (/^(publicado|unido|hecho)$/.test(String(x.estado || ''))) return 'Ya quedó listo';
  if (x.fuente === 'claude' || x.fuente === 'pr') return 'Es solo un avance';
  return 'Es solo para que sepas';
}
/* Junta el chat y los ajustes de un trabajo, en orden y sin repetir: lo que Juan escribió en el chat manda sobre la copia que
   se guardó en el trabajo (el mismo pedido, minutos después). */
function chatsJuntar_(chat, ajustes) {
  var clave = function (t) { return String(t || '').toLowerCase().replace(/[^a-z0-9áéíóúñ]+/g, ' ').trim().slice(0, 80); }, vistos = {};
  chat.forEach(function (m) { vistos[m.de + clave(m.texto)] = 1; });
  return chat.concat(ajustes.filter(function (a) {
    if (vistos[a.de + clave(a.texto)]) return false;
    return !(a.de === 'yo' && chat.some(function (m) { return m.de === 'yo' && Math.abs(m.ts - a.ts) < 600000; }));
  })).sort(function (a, b) { return a.ts - b.ts; });
}
/* Una página hacia atrás: { mensajes, hayMas, antes, original }. original = lo primero que dijo Juan en este tema, y solo viaja
   cuando su mensaje va en la página. */
function chatsPagina_(l, antes, n) {
  var fin = l.length; if (antes) { fin = -1; for (var i = l.length - 1; i >= 0; i--) if (l[i].id === antes) { fin = i; break; } if (fin < 0) return { mensajes: [], hayMas: false, antes: '', original: null }; }
  var ini = Math.max(0, fin - n), pag = l.slice(ini, fin), o = l.filter(function (m) { return m.de === 'yo'; })[0];
  return { mensajes: pag, hayMas: ini > 0, antes: (pag.filter(function (m) { return !m.suelto; })[0] || {}).id || '', original: o && pag.indexOf(o) >= 0 ? { id: o.id } : null };
}
function chatsIdLista_(id) { return /^(mp:|pc\d)/.test(id) ? 'dv:' + id : /:/.test(id) ? id : 'pd:' + id; }   // el id de lo pospuesto en La lista (lista.js)

/* ── La lista ── */
function chatsDia_(ms) { return Utilities.formatDate(new Date(ms), CFG.TZ, 'yyyy-MM-dd'); }
function chatsHora_(ms) { var h = Utilities.formatDate(new Date(ms), CFG.TZ, 'HH:mm'); if (h === '23:59') return h; var n = Number(h.slice(0, 2)); return (n % 12 || 12) + h.slice(2) + (n < 12 ? ' a. m.' : ' p. m.'); }
/* Escribirle a Claudio desde el chat de un trabajo suyo (claudioEscribirApi_): su tema y su nombre, o null. */
function chatsSobre_(ses, adm, id) {
  id = String(id || ''); var o = CHATS_ID_RE_.test(id) ? chatsDe_(ses, adm, id) : null;
  return o && o.micro && o.tema ? { tema: String(o.tema.id), nombre: String(o.micro.nombre || '').replace(/\s+/g, ' ').slice(0, 120) } : null;
}
/* Una tarjeta de Decidir → una fila. ex: { tema, ts } de su fuente (la tarjeta no los trae). */
function chatsItem_(x, ex, ahora) {
  var d = x.decision || {}, de = x.fuente === 'claude' || x.fuente === 'pr' || x.fuente === 'proyecto' ? 'claudio' : 'alma', ts = Number(x.ts) || Number(ex.ts) || 0;
  var titulo = String(x.titulo_corto || x.titulo || 'Una decisión'), frase = chatsPregunta_(x), todo = [x.titulo, x.resumen, d.pasa, d.necesito].join(' · ');
  var it = { quien: de, origen: String(x.origen || ''), nivel: Number(x.nivel) || 2, espera: ts, creado: ts || ahora, actividad: ts || ahora, area: { administrativas: 'administrativo', desarrollo: 'administrativo' }[d.grupo] || 'operativo',
    vence: chatsVence_(todo, ts, chatsDia_, Utilities.formatDate(new Date(ahora), CFG.TZ, 'XXX')), dinero: d.grupo === 'administrativas' || (de === 'alma' && LISTA_FINANZAS_RX_.test(todo)) };
  it.riesgo = it.dinero || LISTA_RIESGO_RX_.test(todo);
  var mo = chatsMotivo_(it, ahora, chatsDia_, chatsHora_), a = (x.acciones || [])[0];
  var o = { id: String(x.id), quien: de, titulo: titulo, frase: frase, porque: mo.frase, motivo: mo.k, ts: ts, tema: String(ex.tema || ''), P: listaPuntaje_(it, ahora, 1).P + CHATS_PESO_[mo.k], pasa: d.necesito ? String(d.pasa || '') : '',
    pide: { necesito: frase, texto: String(d.texto || ''), opciones: d.opciones || [], porque: String(d.porque || '') } };
  o.pide.huella = chatsHuella_(x);
  if (x.resolver) o.listo = true;
  if (a && /^https:\/\//.test(String(a.url || '')) && a.texto !== 'Ver proyecto') o.enlace = { url: String(a.url), texto: String(a.texto || 'Abrir') };
  return o;
}
/* Se contesta la tarjeta que se vio: la huella la cubre toda (cuál es, su pregunta, su texto y sus opciones en orden). La arma una sola función desde la
   tarjeta de Decidir, y pendResponder_ (pendientes.js) la compara con la de ese momento, recién armada. */
function chatsPregunta_(x) { var d = x.decision || {}; return String(d.necesito || d.pasa || x.resumen || ''); }
function chatsHuella_(x) {
  var d = x.decision || {};
  return pcHuella_([String(x.id), chatsPregunta_(x), String(d.pasa || ''), String(d.texto || ''), (d.opciones || []).map(function (o) { return String(o && typeof o === 'object' ? o.texto : o); })]);
}
function chatsVigente_(ses, id, huella) {
  pcSucio_(); var p = pendientesTodo_(ses), x = p && p.ok ? (p.atencion || []).filter(function (z) { return String(z.id) === id; })[0] : null;
  return !!(x && x.decision && chatsHuella_(x) === String(huella));
}
/* De dónde salió cada tarjeta: su tema y su última actividad. */
function chatsFuentes_() {
  var f = {}; pendFilas_().forEach(function (r) { f[String(r.id)] = { tema: String(r.tema_id || ''), ts: Number(r.ts) || 0 }; });
  microFilasTodas_().forEach(function (m) { f[m.id] = { tema: String(m.tema_id || ''), ts: Number(m.actualizado) || 0 }; }); return f;
}
function chatsFuenteDe_(f, id) { return f[id] || f[regIdParte_(String(id).replace(/^(mp|pj):/, '')).id] || {}; }
function chatsLista_(ses, adm) {
  var p = pendientesTodo_(ses); if (!p || !p.ok) return p || { ok: false, error: 'pendientes' };
  var ahora = Date.now(), pos = listaEst_(adm).pos, f = chatsFuentes_(), l = [], des = [];
  (p.atencion || []).forEach(function (x) {
    if (!x.decision) return; var it = chatsItem_(x, chatsFuenteDe_(f, String(x.id)), ahora), z = pos[chatsIdLista_(it.id)];
    if (z && z.hasta > ahora && !(it.ts > z.desde)) { des.push({ id: it.id, titulo: it.titulo, quien: it.quien, hasta: z.hasta }); return; }   // con algo nuevo, vuelve antes (como en La lista)
    l.push(it);
  });
  l.sort(function (a, b) { return b.P - a.P || a.ts - b.ts; });
  var fijos = CHATS_FIJOS_.map(function (k) { return { k: k, espera: l.filter(function (x) { return x.quien === k; }).length }; });
  return { ok: true, zona: chatZona_(adm), esperan: l.slice(0, CHATS_MAX_), mas: l.slice(CHATS_MAX_), despues: des.sort(function (a, b) { return a.hasta - b.hasta; }), fijos: fijos };
}
function chatsPosponer_(adm, id, hasta) {
  if (!id) return { ok: false, error: 'id' };
  var ahora = Date.now(), e = listaEst_(adm), k = chatsIdLista_(id);
  if (hasta && !(hasta > ahora && hasta < ahora + CHATS_POSPONER_MAX_)) return { ok: false, error: 'Elige una hora que todavía no pasó, de aquí a 14 días.' };
  if (hasta) e.pos[k] = { hasta: hasta, desde: ahora }; else delete e.pos[k];
  listaEstGuardar_(adm, e); pcUltimaBorrar_('pend', adm); try { pcSucio_(); } catch (x) {}
  return { ok: true, id: id, hasta: hasta };
}

/* ── Un tema ── */
/* Qué hay detrás de un id (el de la tarjeta, el trabajo, el tema o el aviso que se tocó), siempre de esta persona.
   → { tema, micro, aviso, debate } o null. */
function chatsDe_(ses, adm, id) {
  var yo = String(adm.email).toLowerCase(), suyo = function (e) { return String(e || '').toLowerCase() === yo; }, o = null;
  if (/^db:/.test(id)) { var db = debateLeer_().filter(function (d) { return 'db:' + d.id === id; })[0]; return db ? { debate: db } : null; }
  var av = /^av:(.+?)(?::\d{10,})?$/.exec(id), k = av ? av[1] : id, mid = regIdParte_(k.replace(/^(mp|pj):/, '')).id;
  var m = microFilasTodas_().filter(function (x) { return x.id === mid; })[0]; if (m && (!m.quien || suyo(m.quien) || m.origen === REG_ORIGEN_SESION_)) o = { micro: m, tema: temaLeer_(m.tema_id) };
  if (!o) { var r = pendFilas_().filter(function (x) { return suyo(x.email) && (String(x.id) === k || (x.ret_id && String(x.ret_id) === k)); }).pop(); if (r) o = { fila: r, tema: temaLeer_(r.tema_id) }; }
  if (!o) { var t = temaLeer_(k); if (t) o = { tema: t }; }
  if (!o || av) { var a = (vozNotificaciones_(ses).lista || []).filter(function (x) { return String(x.id) === k && (!av || id === 'av:' + k || id === 'av:' + k + ':' + x.ts); })[0];
    if (a) { o = o || {}; o.aviso = a; if (!o.tema) (a.pedidos || []).some(function (q) { var mq = microLeer_(String(q)); o.tema = temaLeer_(mq ? mq.tema_id : q); if (mq && suyo(mq.quien)) o.micro = mq; return !!o.tema; }); } }
  if (o && o.tema && !suyo(o.tema.admin)) o.tema = null;   // el tema de otra persona no viaja
  return o && (o.tema || o.micro || o.fila || o.aviso) ? o : null;
}
/* Lo que se dijo en un tema, limpio (chatDicho_): sin marcas internas. Lo de más de 45 días está en el archivo (archivo.js). */
function chatsMensajes_(adm, temaId, desde) {
  if (!temaId) return []; var yo = String(adm.email).toLowerCase(), l = opFilas_(yo, 3000).filter(function (m) { return m.tema === temaId; });
  if (desde && desde < Date.now() - 44 * 86400000) {
    var ya = {}; l.forEach(function (m) { ya[m.id] = 1; });
    try { l = cerFilasConArchivo_('ALMA_OPERATIVO').filter(function (r) { return String(r.usuario || '').toLowerCase() === yo && String(r.tema_id || '') === temaId && !ya[String(r.id)]; })
      .map(function (r) { return { id: String(r.id), ts: r.ts instanceof Date ? r.ts.toISOString() : String(r.ts), de: String(r.de), canal: String(r.canal), texto: String(r.texto || '') }; }).concat(l); } catch (e) { console.error('chatsMensajes_ archivo: ' + e); }
  }
  return l.map(chatsMsj_).filter(function (m) { return m.texto; });
}
function chatsMsj_(m) { m = chatDicho_(m); return { id: String(m.id), ts: listaMs_(m.ts), de: m.de === 'yo' ? 'yo' : /^claud/.test(m.canal) ? 'claudio' : 'alma', canal: String(m.canal || ''), texto: chatsTexto_(m.texto) }; }
function chatsTexto_(t) { return String(t == null ? '' : t).replace(/\[\[[^\]]*\]\]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 4000); }
function chatsAjustes_(m) {
  return (m.ajustes || []).map(function (a, i) { return { id: 'aj' + (Number(a.ts) || 0) + '-' + i, ts: Number(a.ts) || 0, de: a.de === 'claude' || a.de === 'sesion' ? 'claudio' : 'yo', canal: a.voz ? 'voz' : '', texto: chatsTexto_(a.version || a.texto) }; }).filter(function (a) { return a.texto; });
}
/* La tarjeta que todavía espera, si espera. La copia guardada (abrir un chat no vuelve a armar la lista) solo vale si nada cambió
   después; con un texto por aprobar, siempre la lista al día. */
function chatsEspera_(ses, adm, id, o) {
  var viva = o.fila ? pendVivo_(o.fila, Date.now()) && o.fila.tipo === 'atencion' : o.micro ? o.micro.estado === MICRO_ESTADOS_.pregunta || (o.micro.origen === REG_ORIGEN_SESION_ && regEsperaJuan_(regVista_(o.micro))) : false;
  if (!viva) return null;
  var ids = [id, o.fila && String(o.fila.id), o.micro && 'mp:' + o.micro.id, o.micro && 'pj:' + o.micro.id], esta = function (r) { return r && r.ok ? (r.esperan || []).concat(r.mas || []).filter(function (x) { return ids.indexOf(x.id) >= 0 || (o.micro && x.id.indexOf('pj:' + o.micro.id + '~') === 0); })[0] || null : null; };
  var u = pcUltima_('chats', adm), sucio = Number(CacheService.getScriptCache().get('pc_sucio')) || 0, x = u.ok && u.ultima > sucio && (!o.micro || u.ultima > Number(o.micro.actualizado)) ? esta(u) : null;
  if (x && !x.pide.texto) return x;
  var p = pendientesTodo_(ses), y = p && p.ok ? (p.atencion || []).filter(function (z) { return z.decision && (ids.indexOf(String(z.id)) >= 0 || (o.micro && String(z.id).indexOf('pj:' + o.micro.id + '~') === 0)); })[0] : null;
  return y ? chatsItem_(y, { tema: o.tema && o.tema.id, ts: o.fila ? o.fila.ts : o.micro && o.micro.actualizado }, Date.now()) : null;   // también lo pospuesto: el chat sí lo deja contestar
}
function chatsTema_(ses, adm, id, antes) {
  if (id === 'con:claudio' || id === 'con:alma') return chatsCon_(adm, id.slice(4), antes);
  var o = id ? chatsDe_(ses, adm, id) : null; if (!o) return { ok: false, no: true, error: 'Este tema ya no está guardado.' };
  if (o.debate) return chatsDebate_(o.debate, antes);
  var m = o.micro, t = o.tema, f = o.fila, quien = m ? 'claudio' : 'alma', it = antes ? null : chatsEspera_(ses, adm, id, o);
  var l = chatsJuntar_(chatsMensajes_(adm, t ? t.id : (m && m.tema_id) || (f && String(f.tema_id || '')) || '', t ? t.creado : m ? Number(m.creado) || 0 : 0), m ? chatsAjustes_(m) : []);
  /* Lo que Alma quería contar y no está en el hilo: qué pasa (la tarjeta) o el aviso que se tocó. */
  var suelto = function (de, texto, ts, k) { texto = chatsTexto_(texto); if (texto && !l.some(function (x) { return x.texto.indexOf(texto.slice(0, 60)) >= 0; })) l.push({ id: k, ts: ts, de: de, canal: '', texto: texto, suelto: 1 }); };
  if (o.aviso) suelto('alma', o.aviso.texto, Number(o.aviso.ts) || Date.now(), 'av' + o.aviso.ts);
  if (it) suelto(it.quien, it.pasa || (it.frase !== it.pide.necesito ? it.frase : ''), it.ts || Date.now(), 'pasa'); else if (f && !l.length) suelto('alma', f.detalle || f.resumen, Number(f.ts) || 0, 'fila');
  l.sort(function (a, b) { return a.ts - b.ts; });
  var p = chatsPagina_(l, antes, CHATS_PAG_), et = m && m.origen !== REG_ORIGEN_SESION_ ? claudioConPasos_({ sola: false }, claudioEtapaMicro_(m, null), null, CLAUDIO_PASOS_) : null;
  var listo = m ? m.estado === MICRO_ESTADOS_.unido || m.estado === MICRO_ESTADOS_.cerrado : t ? t.estado !== 'abierto' : f ? String(f.estado) === 'resuelto' : false;
  var out = { ok: true, zona: chatZona_(adm), mensajes: p.mensajes, hayMas: p.hayMas, antes: p.antes, original: p.original,
    tema: { id: id, quien: quien, titulo: String((it && it.titulo) || (m && m.nombre) || (t && temaCorto_(t)) || (f && f.titulo) || (o.aviso && o.aviso.titulo) || 'Aviso'), estado: it ? 'espera tu respuesta' : listo ? 'terminado' : m ? String(m.que_falta || (et && et.paso) || 'en trabajo').toLowerCase() : t ? 'en curso' : '',
      escribir: m && (m.origen === REG_ORIGEN_SESION_ || !t) ? '' : m ? 'claudio' : 'alma', orbita: m ? m.id : t ? t.id : '' } };
  if (it) out.item = it;
  if (et && !listo && !antes) out.pasos = et.pasos.map(function (x) { return { n: x.t, e: x.e }; });
  return out;
}
/* Hablar con Alma o con Claudio sin un tema: solo lo que quedó sin tema. */
function chatsCon_(adm, k, antes) {
  var l = opFilas_(String(adm.email).toLowerCase(), 3000).filter(function (m) { return !m.tema && /^claud/.test(String(m.canal)) === (k === 'claudio'); }).map(chatsMsj_).filter(function (m) { return m.texto; }), p = chatsPagina_(l, antes, CHATS_PAG_);
  return { ok: true, zona: chatZona_(adm), mensajes: p.mensajes, hayMas: p.hayMas, antes: p.antes, original: null, tema: { id: 'con:' + k, quien: k, titulo: k === 'claudio' ? 'Claudio' : 'Alma', estado: '', escribir: k, orbita: '' } };
}
function chatsDebate_(d, antes) {
  var ts = listaMs_(d.cuando), l = [{ id: d.id + '-0', ts: ts, de: 'yo', canal: '', texto: chatsTexto_(d.tema) }].concat((d.turnos || []).map(function (x, i) { return { id: d.id + '-' + (i + 1), ts: ts, de: 'consejo', canal: '', texto: chatsTexto_((x.experto ? x.experto + ': ' : '') + x.dice) }; }));
  var c = d.cierre; if (c) l.push({ id: d.id + '-fin', ts: ts, de: 'consejo', canal: '', texto: chatsTexto_('Recomendamos: ' + c.recomendacion + (c.por_que || []).map(function (x) { return '\n· ' + x; }).join('')) });
  var p = chatsPagina_(l.filter(function (m) { return m.texto; }), antes, CHATS_PAG_);
  return { ok: true, mensajes: p.mensajes, hayMas: p.hayMas, antes: p.antes, original: p.original, tema: { id: 'db:' + d.id, quien: 'consejo', titulo: tituloCorto_(d.tema, 60), estado: 'terminó el debate', escribir: '', orbita: '' } };
}

/* ── La casa de cada chat fijo: sus temas, lo más nuevo primero ── */
function chatsCasa_(adm, k) {
  var yo = String(adm.email).toLowerCase(), l = [];
  if (k === 'alma') {
    var tf = {}; temaFilas_().forEach(function (t) { tf[t.id] = t; });
    l = chatTemasDe_(opFilas_(yo, 3000), chatTemaNombres_()).filter(function (t) { return tf[t.id] && String(tf[t.id].admin).toLowerCase() === yo && tf[t.id].tipo !== 'micro'; })
      .map(function (t) { return { id: t.id, tema: t.id, titulo: t.nombre, texto: t.texto, ts: listaMs_(t.ult), est: tf[t.id].estado === 'abierto' ? 'curso' : 'listo' }; });
  } else if (k === 'claudio') {
    var de = function (m) { return { id: 'mp:' + m.id, tema: m.tema_id || '', titulo: m.nombre, ts: Number(m.actualizado) || 0 }; }, en = {};
    claudioTrabajos_(adm, null).forEach(function (t) { en[t.id] = t; });
    l = microAbiertos_(yo).map(function (m) { var o = de(m), t = en[o.id]; if (t) { o.est = 'curso'; o.texto = t.paso; o.indice = t.etapa === 'listo' ? t.total : t.indice; o.total = t.total; } else { o.est = 'listo'; o.texto = m.estado === MICRO_ESTADOS_.unido ? 'Publicado' : 'Terminado'; } return o; });
  } else if (k === 'equipo') {
    l = regLista_({ origen: REG_ORIGEN_SESION_ }).map(function (p) { return { id: 'pj:' + p.id, titulo: p.nombre, texto: String(p.que_falta || p.estado || ''), ts: p.actualizado, est: /^(unido|terminado|cerrado|hecho)$/.test(p.estado) ? 'listo' : 'curso' }; });
  } else if (k === 'consejo') {
    l = debateLeer_().map(function (d) { return { id: 'db:' + d.id, titulo: tituloCorto_(d.tema, 60), texto: '', ts: listaMs_(d.cuando), est: 'listo' }; });
  } else return { ok: false, error: 'k' };
  l.forEach(function (t) { t.texto = chatsTexto_(t.texto).slice(0, 160); });
  return { ok: true, temas: l.sort(function (a, b) { return b.ts - a.ts; }).slice(0, 40) };
}

/* ── Lo que no entró a la lista, y por qué (el último día) ── */
function chatsCallado_(ses) {
  var r = notificacionesTodo_(ses); if (!r || !r.ok) return r || { ok: false, error: 'notificaciones' };
  var desde = Date.now() - 86400000, v = {};
  var l = (r.items || []).filter(function (x) { var k = String(x.titulo || '') + '|' + String(x.texto || '').slice(0, 60); if (x.pendiente || Number(x.ts) < desde || v[k]) return false; v[k] = 1; return true; });
  return { ok: true, items: l.slice(0, 60).map(function (x) { return { titulo: String(x.titulo || 'Alma'), texto: chatsTexto_(x.texto).slice(0, 240), porque: chatsPorqueCallado_(x), ts: Number(x.ts) || 0, tema: String(x.id), quien: x.fuente === 'claude' || x.fuente === 'pr' || x.fuente === 'proyecto' ? 'claudio' : 'alma' }; }) };
}

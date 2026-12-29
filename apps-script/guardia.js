/* ═══ GUARDIA DEL «ME ENCARGO» (Juan, 19-nov-2026, pc1795092481344, #879) ═══════════════════════════════════════════════
   19-nov 12:07 UTC: en una llamada de 5:42 min Juan dictó unos 3 min para el manifiesto y pidió buscar el anuncio Think
   Different de Apple. La voz dijo cuatro veces «Me encargo / Voy a buscar ese anuncio… y te mando opciones» y NUNCA llamó a
   su sistema (secretaria): la regla del prompt (#845, «me encargo solo tras llamar») no alcanzó con turnos muy largos. Juan
   colgó creyendo que quedó pedido.
   Red de seguridad al colgar (vozPostCall_, sin tocar modelo, turnos ni end_call): si la voz se comprometió a hacer algo
   («me encargo», «te mando», «lo paso», «voy a buscar»…) y desde lo último que Juan dijo antes de eso no hubo ninguna
   secretaria (ni enviar_confirmado) con resultado, se pide ahora en segundo plano SOLO con las palabras de Juan (la
   transcripción, tal cual; nunca el resumen de la voz) y le llega a Pendientes: «Esto no había salido de la llamada; ya lo
   mandé.», con su dictado completo para que no se pierda. */

/* Comprometerse a hacer algo después (no «le mandé», eso lo revisa prometer.js). Las frases de espera («Déjame revisar»,
   «Dame un segundo») no cuentan: no prometen nada para después de colgar. */
var GUARDIA_DICHO_RE_ = /\b(me encargo|yo me encargo|(ya |ahorita |ahora )?(lo|la|los|las) (hago|busco|pido|preparo|anoto|guardo|paso)\b|(se )?(lo|la|los|las) paso\b|te (lo |la |los |las )?(mando|env[íi]o|paso|busco|preparo|consigo|aviso|escribo|confirmo)\b|voy a (buscar|mandar|enviar|preparar|pedir|pasar|anotar|guardar|escribir|averiguar|conseguir)|queda(n)? (anotad|pedid|guardad)[oa]s?|me pongo en modo conferencia)/i;   // la última: guardia 18-dic-2026 (#1941); lo demás en vivo, GUARDIA_VIVO_VOZ_RE_
/* Lo que respalda el compromiso: la voz de verdad lo pidió a su sistema y volvió un resultado sin error. */
var GUARDIA_HERR_ = { secretaria: 1, enviar_confirmado: 1 };
var GUARDIA_MAX_ = 8000;   // el dictado completo (el pedido grande va por caché: vozSecEncolar_)

function guardiaResultadoOk_(tr) {
  if (!tr || !GUARDIA_HERR_[String(tr.tool_name || '')]) return false;
  if (tr.is_error === true) return false;
  var j = null; try { j = typeof tr.result_value === 'string' ? JSON.parse(tr.result_value) : tr.result_value; } catch (e) { return !!String(tr.result_value || '').trim(); }
  return !!j && j.ok !== false;
}

/* Se oyó cortado o con otra voz (vozid.js): Alma ya dijo que no se hizo, así que está contestado y al colgar no se vuelve a pedir.
   Decisión 151 (docs/decisiones/151-voice-id-solo-para-lo-que-actua.md) */
function guardiaFrenado_(tr) { return !!tr && !!GUARDIA_HERR_[String(tr.tool_name || '')] && /"voz_id"\s*:\s*"(cortada|otra)"/.test(typeof tr.result_value === 'string' ? tr.result_value : JSON.stringify(tr.result_value || '')); }

/* ═══ Parte 2 (Juan, 19-nov-2026, pc1795124809470): el respaldo es por TEMA, no por llamada ═══════════════════════════════
   20:29 UTC: Juan dijo «ese problema [de Grow] necesito que se lo pases a Claudio»; la voz contestó «Listo, se lo paso a
   Claudio» sin llamar a la secretaria. Después pidió otra cosa (un candado) y ESA sí salió por la secretaria. La parte 1
   miraba el último resultado de TODA la llamada y dio por pedido lo de Grow. Ahora un compromiso solo queda respaldado si:
   a) volvió una secretaria con resultado en SU tramo: después del turno de Juan que se prometió y antes de que Juan diga
      algo nuevo («ok», «gracias», «perfecto» no cierran el tramo), o
   b) más tarde volvió una secretaria con resultado cuyo pedido lleva las palabras de ese turno de Juan (lo pidió tarde).
   Y al pedirlo solo van las palabras de los turnos sin respaldo: lo del otro tema ya salió y no se repite. */
/* Palabras que no dicen de qué tema se habla (cualquier pedido las lleva). */
var GUARDIA_GENERICAS_ = ('alma claudio juan necesito quiero puedes podes favor porfa pasale pases pasarle pasa manda mandale mandar ' +
  'pide pidele pedir pedido hazlo hacer haga dile decirle problema tema esto este esta estos estas ese esos esas eso aquel para porque ' +
  'como cuando donde tambien ahora ahorita luego despues entonces bueno gracias perfecto listo hola todo todos toda todas algo cosa ' +
  'cosas otra otro mismo misma sobre tiene tienen tengo hay mira revisa busca buscar buscame mandame dime decir creo nada pero solo ' +
  'muy bien vale okay oye mismo cual cuales quien');
var GUARDIA_GEN_ = {}; GUARDIA_GENERICAS_.split(' ').forEach(function (w) { GUARDIA_GEN_[w] = 1; });
/* Un turno de Juan que solo asiente no es «algo nuevo»: el compromiso sigue en su tramo. */
var GUARDIA_ASIENTE_RE_ = /^(?:(?:ok|okay|va|sale|s[ií]|dale|listo|perfecto|gracias|muchas|bueno|claro|excelente|muy|bien|de|acuerdo|aj[aá]|mm+|eso|ya|genial|s[uú]per|alma|vale|exacto|correcto|aja|porfa|porfis|por|favor|est[aá]|eh|em)[\s,.!¡¿?…]*)+$/i;

/* ═══ Guardia 20-nov-2026: la Guía de camino no es un compromiso sin pedir ═══════════════════════════════════════════════
   12:08 UTC: durante una Guía de camino (Juan: «Sigue guiándome», «¿dónde queda…?») la guardia avisó que Alma dijo que
   haría algo sin pedirlo a su sistema. Falso positivo: la guía la lleva la app (herramienta de cliente guiar_camino,
   guia.js); el «yo te aviso» de la guía lo cumple la app al oído, no la secretaria. Si en la llamada ya corrió
   guiar_camino, un compromiso cuyo turno (lo de Alma o lo que Juan dijo justo antes) habla del camino no cuenta. Lo demás
   de esa misma llamada («te mando el reporte») sigue revisándose igual. */
var GUARDIA_GUIA_HERR_ = 'guiar_camino';
var GUARDIA_GUIA_RE_ = /(^|[^a-záéíóúñ])gu[ií](a|as|ar|ame|ando|ándome|andome|o)\b|d[oó]nde queda|c[oó]mo llego|ll[eé]vame|camino|\bruta\b|cuadra|esquina|cruz|cruc|gir[ae]|dobl[ae]|\brecto\b|izquierda|derecha|llegu?(es|e|as|ando)\b|\bmapa\b|sem[aá]foro|\bmetros\b|referencia/i;
/* ¿Lo dicho habla del camino? «La ruta del día» es la del equipo (Epi), no la guía: no cuenta. */
function guardiaHablaDeGuia_(t) { return GUARDIA_GUIA_RE_.test(String(t || '').replace(/ruta(s)? del d[ií]a/gi, ' ')); }
function guardiaEsGuia_(m) {
  return ((m && m.tool_calls) || []).concat((m && m.tool_results) || []).some(function (c) { return c && String(c.tool_name || '') === GUARDIA_GUIA_HERR_; });
}

/* ═══ Guardia 11-dic-2026 (pc1796982485026, #1543): pasar con Claudio o Maricarmen no es un compromiso sin pedir ═══════
   09:37 UTC: Juan pidió llegar a un taller y dijo «pregúntale a Claudio»; la voz usó hablar_con_claudio (volvió ok) y
   dijo «Te lo paso». Al colgar llegó al chat «Pedido de una llamada que no había salido…» y Alma contestó algo confuso:
   el pase lo hace la app (herramienta de cliente, claudio.js / maricarmen.js), no la secretaria. g) Si en el tramo del
   compromiso corrió el pase y no volvió con error, queda respaldado. Ese mismo pase dicho SIN la herramienta sigue
   revisándose igual (caso del 19-nov, parte 2 de este archivo). */
var GUARDIA_PASE_HERR_ = { hablar_con_claudio: 1, pasar_a_maricarmen: 1 };   // las corre la app (claudio.js, maricarmen.js)
function guardiaPaseOk_(m) {
  if (!m) return false;
  var es = function (x) { return x && GUARDIA_PASE_HERR_[String(x.tool_name || '')]; };
  var r = (m.tool_results || []).some(function (x) { return es(x) && x.is_error !== true; });
  var c = (m.tool_calls || []).some(es) && !(m.tool_results || []).some(function (x) { return es(x) && x.is_error === true; });
  return r || c;
}

/* ═══ Guardia 29-nov-2026 (pc1795913257124): el «me encargo» repetido ═══════════════════════════════════════════════════
   29-nov 00:02 UTC: Juan pidió escribirle a dos personas de limpieza; la voz llamó a la secretaria (volvió ok) y dijo «Me
   encargo de enviarles el mensaje a ambas». Después Juan dijo «Sí, porfa.» y hubo turnos vacíos («...», ruido o silencio),
   y la voz repitió «Me encargo de enviarles el mensaje…» dos veces. Al colgar la guardia pidió todo otra vez (borrador
   doble) y le avisó a Juan que no lo había pedido, que era falso. Dos causas:
   1) un turno de Juan sin letras («...») contaba como que Juan dijo algo: ahora no es un turno de Juan (guardiaEsJuan_);
   2) el compromiso repetido tomaba como su pedido el «Sí, porfa.» y quedaba sin respaldo. Ahora c) un compromiso que repite
      el tema de uno anterior ya respaldado, sin que Juan haya dicho nada nuevo entre los dos (asentir, «porfa», no cuenta),
      también queda respaldado. El tema se compara sin las palabras del compromiso mismo («encargo», «cuento»…). */
/* ═══ Guardia 9-dic-2026: lo ya pedido antes en la llamada, y lo que no es un pedido ══════════════════════════════════════
   18:28 UTC: Juan pidió escribirle a Javier; la secretaria lo pidió (volvió ok). Después dijo «con lo de Maribel ya se
   resolvió», «De momento, sería solo eso» y «Lo de Javier lo tienes que mandar tú, no yo»; la voz contestó «lo envío ahora
   mismo… me encargo». Al colgar la guardia pidió las tres frases otra vez: a Javier le salió un segundo mensaje y a Juan le
   llegaron avisos de Javier y de Maribel, ya resueltos. Ahora:
   d) si lo que Juan dijo justo antes del compromiso nombra a alguien (palabra con mayúscula) que ya va en un pedido con
      resultado ANTES en la llamada, y no trae más de 2 palabras de tema nuevas, el compromiso queda respaldado;
   e) las frases que cierran o dan por resuelto («ya se resolvió», «sería solo eso», «eso es todo») no son un pedido: no
      van en lo que se vuelve a pedir.
      13-dic (#1543 parte 2): la frase sola «No, solo eso.» / «Nada más, gracias» tras «¿Necesitas algo más?» también cierra.
      Decisión 026 (docs/decisiones/026-resuelto-dicho-por-juan.md) */
var GUARDIA_NO_PIDE_RE_ = /\bya\s+(?:se\s+)?(?:resolvi[oó]|solucion[oó]|arregl[oó]|qued[oó]|est[aá]\s+(?:resuelt|list|hech))|\bya\s+no\s+(?:hace\s+falta|aplica)|\b(?:ser[ií]a|es)\s+(?:solo|todo)\s+eso\b|\beso\s+(?:es|ser[ií]a)\s+todo\b|^\s*(?:de\s+momento|por\s+ahora)[\s,]*(?:nada|ser[ií]a|es)\b|^\s*(?:no[\s,.]+)?(?:gracias[\s,.]+)?(?:s[oó]lo\s+eso|nada\s+m[aá]s)[\s,.!]*(?:gracias)?[\s,.!]*$/i;
function guardiaNoPide_(t) { return GUARDIA_NO_PIDE_RE_.test(String(t || '')); }
/* d) Los nombres (con mayúscula, no al empezar) de una frase de Juan. */
function guardiaNombres_(t) {
  var ws = String(t || '').match(/[A-Za-zÁÉÍÓÚÑÜáéíóúñü]+/g) || [], out = [];
  ws.forEach(function (w, i) { if (i > 0 && /^[A-ZÁÉÍÓÚÑ][a-záéíóúñü]{2,}$/.test(w) && !/^(Alma|Juan|Claudio)$/.test(w)) out.push(Object.keys(guardiaPalabras_(w))[0] || w.toLowerCase()); });
  return out.filter(Boolean);
}
function guardiaYaPedido_(juanTxt, pedidos, antesDe) {
  var ns = guardiaNombres_(juanTxt); if (!ns.length) return false;
  var resto = Object.keys(guardiaPalabras_(juanTxt)).filter(function (w) { return ns.indexOf(w) < 0; });
  if (resto.length > 2) return false;   // trae algo nuevo sobre esa persona: no es lo mismo
  return pedidos.some(function (p) { if (p.i >= antesDe) return false; var a = guardiaPalabras_(p.args); return ns.every(function (n) { return a[n]; }); });
}
function guardiaEsJuan_(m) { return !!(m && m.role === 'user' && /[a-z0-9ñáéíóúü]/i.test(String(m.message || ''))); }
var GUARDIA_DICHO_GEN_ = {}; ('encargo encargamos cuento cuenta cuanto aviso avise avisar mando envio paso busco preparo anoto ' +
  'guardo consigo escribo confirmo quede queda quedo tenga tenemos respondan responda contesten').split(' ').forEach(function (w) { GUARDIA_DICHO_GEN_[w] = 1; });
function guardiaTemaDicho_(t) { var p = guardiaPalabras_(t); Object.keys(p).forEach(function (w) { if (GUARDIA_DICHO_GEN_[w]) delete p[w]; }); return p; }
/* c) ¿El compromiso i repite uno anterior ya respaldado, sin nada nuevo de Juan entre los dos? */
function guardiaRepite_(tr, i, respaldados) {
  var tema = guardiaTemaDicho_(tr[i].message);
  for (var n = respaldados.length - 1; n >= 0; n--) {
    var r = respaldados[n];
    for (var u = r + 1; u < i; u++) if (guardiaEsJuan_(tr[u]) && !GUARDIA_ASIENTE_RE_.test(String(tr[u].message).trim())) return false;   // Juan dijo algo nuevo
    if (guardiaMismoTema_(tema, Object.keys(guardiaTemaDicho_(tr[r].message)).join(' '))) return true;
  }
  return false;
}

function guardiaPalabras_(t) {
  var s = String(t || '').toLowerCase();
  try { s = s.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) {}
  var out = {}; (s.match(/[a-z0-9ñ]+/g) || []).forEach(function (w) { if (w.length >= 4 && !GUARDIA_GEN_[w]) out[w] = 1; });
  return out;
}

/* Los argumentos de una herramienta como texto legible. ElevenLabs manda params_as_json con las letras con tilde escapadas
   («espa\u00f1ola»): crudo, guardiaPalabras_ lo parte en «espa» y «u00f1ola» y el pedido que sí salió no empata con lo que
   dijo Juan (guardia 17-dic-2026, #1802: al colgar se repetía el pedido a Los 4). Se lee el JSON y se vuelve a escribir sin
   escapes; si no es JSON, se quitan los escapes igual. */
function guardiaArgs_(a) {
  var s = String(a || '');
  if (s.indexOf('\\u') < 0) return s;
  try { return JSON.stringify(JSON.parse(s)); } catch (e) {}
  return s.replace(/\\u([0-9a-fA-F]{4})/g, function (x, h) { return String.fromCharCode(parseInt(h, 16)); });
}

/* Lo que pidió cada secretaria con resultado: { i: índice del mensaje, args: texto de los argumentos }. */
function guardiaPedidosOk_(tr) {
  var llamadas = [], out = [];
  tr.forEach(function (m, i) {
    ((m && m.tool_calls) || []).forEach(function (c) { if (c) llamadas.push({ i: i, id: String(c.request_id || ''), n: String(c.tool_name || ''), a: guardiaArgs_(c.params_as_json || (c.params ? JSON.stringify(c.params) : '')) }); });
    ((m && m.tool_results) || []).forEach(function (r) {
      var fr = guardiaFrenado_(r); if (!fr && !guardiaResultadoOk_(r)) return;
      var id = String(r.request_id || ''), c = null;
      for (var k = llamadas.length - 1; k >= 0; k--) { var l = llamadas[k]; if ((id && l.id === id) || (!id && l.n === String(r.tool_name || ''))) { c = l; break; } }
      out.push({ i: i, args: c ? c.a : '', fr: fr, j: c ? c.i : i });
    });
  });
  return out;
}

/* ¿El pedido (args) lleva las palabras de lo que Juan se prometió? Al menos 2 palabras de tema y 40 % de las suyas (hasta 10). */
function guardiaMismoTema_(juan, args) {
  var p = Object.keys(juan); if (p.length < 2) return false;
  var a = guardiaPalabras_(args), comunes = p.filter(function (w) { return a[w]; }).length;
  return comunes >= Math.max(2, Math.ceil(0.4 * Math.min(p.length, 10)));
}

/* transcript de ElevenLabs: [{ role, message, time_in_call_secs, tool_calls, tool_results }]. Devuelve
   { dichos: [{ seg, dicho }], palabras: 'lo que dijo Juan sin respaldo, tal cual' } o null. */
function guardiaSinPedir_(transcript) {
  var tr = transcript || [], okEn = [], paseEn = [], dichos = [], turnos = {};
  tr.forEach(function (m, i) { okEn[i] = ((m && m.tool_results) || []).some(function (r) { return guardiaResultadoOk_(r) || guardiaFrenado_(r); }); paseEn[i] = guardiaPaseOk_(m); });
  var pedidos = guardiaPedidosOk_(tr), guia = -1;
  pedidos.forEach(function (p) { if (p.fr) okEn[p.j] = true; });   // frenado: cuenta donde se pidió, aunque Juan hable antes de que vuelva
  for (var gi = 0; gi < tr.length; gi++) if (guardiaEsGuia_(tr[gi])) { guia = gi; break; }   // desde aquí va una Guía de camino
  var esJuan = guardiaEsJuan_, respaldados = [];   // «...» (sin letras) no es un turno de Juan
  var esDicho = function (m) { var t = m && m.role === 'agent' ? String(m.message || '').trim() : ''; return !!t && (GUARDIA_DICHO_RE_.test(t) || GUARDIA_VIVO_VOZ_RE_.test(t)); };   // también prometer escuchar en vivo (#1941)
  tr.forEach(function (m, i) {
    if (!esDicho(m)) return;
    var respalda = function () { respaldados.push(i); };
    var usuario = -1; for (var u = i - 1; u >= 0; u--) if (esJuan(tr[u])) { usuario = u; break; }
    if (usuario < 0) return;                                            // sin nada dicho por Juan no hay pedido que mandar
    if (guia >= 0 && guia <= i && guardiaHablaDeGuia_(String(m.message) + ' ' + String(tr[usuario].message))) return;   // la Guía de camino la cumple la app
    /* Su tramo: hasta que Juan diga algo nuevo (asentir no cuenta). */
    var fin = tr.length; for (var f = i + 1; f < tr.length; f++) if (esJuan(tr[f]) && !GUARDIA_ASIENTE_RE_.test(String(tr[f].message).trim())) { fin = f; break; }
    for (var j = usuario + 1; j < fin; j++) if (okEn[j]) return respalda();   // a) la secretaria volvió en su tramo
    for (var q = usuario + 1; q < fin; q++) if (paseEn[q]) return respalda();   // g) pasó con Claudio/Maricarmen en su tramo: lo cumple la app
    if (guardiaRepite_(tr, i, respaldados)) return respalda();         // c) repite un compromiso ya respaldado
    if (guardiaYaPedido_(tr[usuario].message, pedidos.filter(function (p) { return !p.fr; }), usuario)) return respalda();   // d) ya se pidió antes en la llamada
    /* Los turnos de Juan que se prometieron: hacia atrás hasta lo que ya salió o hasta el compromiso anterior. */
    var mios = [], piden = 0, trasOk = false;
    for (var k = usuario; k >= 0; k--) {
      if (okEn[k]) { trasOk = true; break; }
      if (k < usuario && esDicho(tr[k])) break;
      if (esJuan(tr[k]) && !guardiaNoPide_(tr[k].message)) { mios.unshift(k); if (!GUARDIA_ASIENTE_RE_.test(String(tr[k].message).trim())) piden++; }   // e) cerrar o dar por resuelto no es pedir
    }
    /* Guardia 10-dic-2026 (conv de las 11:27 UTC): f) asentir no es un pedido: si después del último resultado de la
       secretaria Juan solo asintió («Está bien.»), el compromiso queda respaldado. Sin un resultado antes, un «Ok» entre
       dos compromisos sigue como hoy (caso 11). */
    if (!mios.length || (trasOk && !piden)) return respalda();
    var juan = guardiaPalabras_(mios.map(function (x) { return tr[x].message; }).join(' '));
    if (pedidos.some(function (p) { return p.i > usuario && guardiaMismoTema_(juan, p.args); })) return respalda();   // b) lo pidió más tarde
    mios.forEach(function (x) { turnos[x] = 1; });
    dichos.push({ i: i, seg: Number(m.time_in_call_secs || 0), dicho: String(m.message).trim().replace(/\s+/g, ' ').slice(0, 160), turnos: mios });
  });
  if (!dichos.length) return null;
  var palabras = Object.keys(turnos).map(Number).sort(function (a, b) { return a - b; })
    .map(function (x) { return String(tr[x].message).replace(/\s+/g, ' ').trim(); }).join('\n');
  if (!palabras) return null;
  if (palabras.length > GUARDIA_MAX_) palabras = palabras.slice(0, GUARDIA_MAX_) + '…';
  return { dichos: dichos, palabras: palabras };
}

/* ═══ Guardia de envíos en el «me encargo» (25-nov-2026, envioconfirma.js) ═══════════════════════════════════════════════
   Lo que se pide al colgar corre sin Juan delante: si ahí hay que escribirle a alguien (huésped, equipo, terceros), sale
   solo si en la transcripción, justo antes de cada «me encargo», Juan dijo sí o dio la orden de enviar (el mismo juez:
   envioJuzgarTr_ sobre la llamada hasta ese compromiso). Si no, el pedido va igual (buscar, anotar, guardar el dictado),
   pero lo que iba a salir queda como borrador y su aviso le pregunta «¿Lo envío?». Si no se puede leer la llamada (ni la
   trae el aviso de ElevenLabs ni se puede pedir: envioLlamadaLeer_), no se pide nada: falla cerrado. En conferencia puede
   hablar otra persona y la transcripción no dice quién (envioconfirma.js, MODO CONFERENCIA). */
/* Un «sí», «ok» o «perfecto» corto solo es su sí si contesta a Alma preguntándole si lo manda («¿Lo envío?»); si no, es
   asentir («Perfecto, gracias» a «te mando opciones»). La orden de enviar («dile a…») vale sola. */
var GUARDIA_PIDE_SI_RE_ = /¿[^¿?]*(?:env[ií]|mand|escrib|dig[oa]|avis|confirm)[^¿?]*\?/i;
function guardiaJuez_(tr, g) {
  var juan = [];
  if (typeof envioJuzgarTr_ !== 'function') return { ok: false, por: 'sin el juez de envíos', juan: '' };
  for (var k = 0; k < g.dichos.length; k++) {
    var hasta = tr.slice(0, g.dichos[k].i), j = envioJuzgarTr_(hasta, '', '');
    /* Con el modelo (j.fuente 'modelo', entregable.js) él ya leyó la conversación y razonó: lo de abajo es la red de reglas. */
    if (j.fuente !== 'modelo' && j.ok && j.por === 'sí' && !(typeof envioEsOrden_ === 'function' && envioEsOrden_(j.texto))) {
      var a = hasta.length - 1; while (a >= 0 && !(hasta[a] && hasta[a].role === 'agent' && String(hasta[a].message || '').trim())) a--;
      if (a < 0 || !GUARDIA_PIDE_SI_RE_.test(String(hasta[a].message))) j = { ok: false, por: 'su «sí» no contestaba un «¿Lo envío?»', texto: j.texto };
    }
    /* La orden sigue viva (Juan, 6-dic-2026: «si yo le digo envía un mensaje… ni siquiera me debería preguntar»): si antes de
       este compromiso Juan dio la orden de enviar y nada la frenó después, su «Vale» o su silencio no la borran.
       Decisión 012 (docs/decisiones/012-entregable-envio-o-redaccion.md). */
    if (!j.ok && j.fuente !== 'modelo' && typeof envioLlamadaOrdenViva_ === 'function') { var viva = envioLlamadaOrdenViva_(hasta); if (viva) j = { ok: true, por: 'orden de enviar', texto: viva }; }
    if (!j.ok) return { ok: false, por: j.por || 'no hay sí', juan: String(j.texto || '') };
    juan.push(j.texto);
  }
  return { ok: !!juan.length, por: juan.length ? '' : 'sin compromisos', juan: juan.join('\n') };
}
/* ═══ Guardia 18-dic-2026 (pc1797608868181, #1941): lo que era en vivo ya pasó ═══════════════════════════════════════════
   15:07 UTC: Juan pidió en una llamada «toma nota de la reunión, escucha en silencio y al final me haces un resumen»; la voz
   dijo «Copiado. Me pongo en modo conferencia y te aviso al terminar» sin herramienta (desde la llamada no hay cómo) y luego
   contestó a lo que se decía en la reunión. Al colgar la guardia lo pidió en segundo plano y volvió «Listo, quedó pedido»,
   pero una reunión no se puede escuchar después: Juan se quedó sin notas y creyendo que estaban pedidas. Ahora, por cada
   compromiso sin respaldo: si era escuchar algo en vivo, no se pide; le llega al Centro de mando que NO se hizo y cómo
   hacerlo la próxima vez (el modo conferencia: conferencia.js). Los demás compromisos de la llamada se piden como siempre.
   Cuenta como en vivo si la VOZ prometió escuchar («modo conferencia», «escucho en silencio», «tomo notas», «te hago el
   resumen al final») o si Juan pidió escuchar, anotar o resumir con una señal de ahora («en silencio», «al final», «esta
   reunión»…). «Apunta que mañana tengo reunión» o «escúchame, agenda la junta» no cuentan (Consejo, ronda 1). En una
   llamada abierta desde el modo conferencia (vozconf_), las notas sí se toman: no se avisa. */
var GUARDIA_FIN_ = '(?:al\\s+final|al\\s+terminar|cuando\\s+termine)(?!\\s+(?:de|del|el|la)\\b)';   // «al final» de lo que pasa ahora, no «al final del día»
var GUARDIA_VIVO_VOZ_RE_ = new RegExp('modo conferencia|esc[uú]ch[a-záéíóúñ]*\\s+(?:en\\s+silencio|callad[ao])|\\b(?:tomo|tomar[eé]|llevo)\\s+(?:las\\s+|tus\\s+)?notas\\s+de\\s+(?:la|esta|tu)\\s+(?:reuni[oó]n|junta)|\\bte\\s+(?:hago|doy)\\s+(?:el|un)\\s+resumen\\s+' + GUARDIA_FIN_, 'i');
var GUARDIA_VIVO_ACCION_RE_ = /esc[uú]ch|\bnotas?\b|apunt|resum|acuerdos|minuta|\bgrab/i;
var GUARDIA_VIVO_EVENTO_RE_ = /\b(?:reuni[oó]n|junta|clase|pl[aá]tica|conferencia)(?![a-záéíóúñ])/i;
var GUARDIA_VIVO_AHORA_RE_ = new RegExp('en\\s+silencio|callad[ao]|' + GUARDIA_FIN_ + '|\\best[ae]\\s+(?:reuni[oó]n|junta|clase|pl[aá]tica)(?![a-záéíóúñ])(?!\\s+(?:de\\s+ayer|pasada|anterior))|\\bestoy\\s+(?:en|entrando\\s+a)\\s+(?:una\\s+|la\\s+)?(?:reuni[oó]n|junta|clase)|ponte\\s+en\\s+(?:modo\\s+)?conferencia', 'i');
var GUARDIA_VIVO_AVISO_ = 'No tomé las notas de tu reunión: desde una llamada no puedo escuchar en silencio, y una reunión no se puede escuchar después. ' +
  'Para la próxima, cuelga y toca el botón del modo conferencia, junto a «Iniciar llamada»: escucho callada, sin contestar, y al terminar te dejo el resumen y los acuerdos en el Centro de mando.';
function guardiaVivo_(tr, d) {
  if (GUARDIA_VIVO_VOZ_RE_.test(d.dicho)) return true;
  var juan = (d.turnos || []).map(function (x) { return String(tr[x].message || ''); }).join('\n');
  return GUARDIA_VIVO_ACCION_RE_.test(juan) && GUARDIA_VIVO_EVENTO_RE_.test(juan) && GUARDIA_VIVO_AHORA_RE_.test(juan);
}
/* Las palabras de Juan de unos compromisos (sus turnos), en orden y tal cual. */
function guardiaPalabrasDe_(tr, dichos) {
  var ts = {}; dichos.forEach(function (d) { (d.turnos || []).forEach(function (x) { ts[x] = 1; }); });
  var p = Object.keys(ts).map(Number).sort(function (a, b) { return a - b; }).map(function (x) { return String(tr[x].message).replace(/\s+/g, ' ').trim(); }).join('\n');
  return p.length > GUARDIA_MAX_ ? p.slice(0, GUARDIA_MAX_) + '…' : p;
}
/* Separa los compromisos en vivo de los demás: { vivo: [dichos], resto: g con solo los demás (o null) }. */
function guardiaSepararVivo_(tr, g) {
  var vivo = [], otros = [];
  g.dichos.forEach(function (d) { (guardiaVivo_(tr, d) ? vivo : otros).push(d); });
  if (!vivo.length) return { vivo: vivo, resto: g };
  var palabras = guardiaPalabrasDe_(tr, otros);
  return { vivo: vivo, resto: otros.length && palabras ? { dichos: otros, palabras: palabras } : null };
}
function guardiaAvisarVivo_(adm, tr, vivo, convId) {
  var palabras = guardiaPalabrasDe_(tr, vivo);
  var aviso = false;
  try { aviso = !!pendAvisar_(adm, GUARDIA_VIVO_AVISO_ + '\n\nTe dije «' + vivo[0].dicho + '» y no era cierto.' + (palabras ? ' Lo que dijiste:\n«' + palabras + '»' : ''), { origen: 'segundo_plano', tipo: 'atencion', pedido: 'llamada ' + String(convId || ''), fallo: 'escuchar en vivo desde la llamada' }); } catch (e) { console.error('guardiaAvisarVivo_: ' + e); }
  console.log('guardiaAlColgar_: ' + convId + ' · prometió escuchar en vivo (' + vivo.length + '): no se pide · ' + (aviso ? 'avisado' : 'sin aviso'));
  return aviso;
}

/* Al colgar (voz.js, vozPostCall_), con un administrador: pide lo que la voz dijo que haría y no pidió, y avisa a Juan. */
function guardiaAlColgar_(adm, tel, transcript, convId) {
  if (!adm || !tel) return false;
  var tr = Array.isArray(transcript) && transcript.length ? transcript : (typeof envioLlamadaLeer_ === 'function' ? envioLlamadaLeer_(convId) : null);
  if (!tr) return false;   // sin la llamada no hay compromiso que leer ni sí que buscar
  var g = guardiaSinPedir_(tr); if (!g) return false;
  var enConf = false; try { enConf = typeof vozEsConferencia_ === 'function' && vozEsConferencia_(convId); } catch (e) {}
  if (!enConf) {   // escuchar en vivo ya no se puede hacer después: se dice la verdad y solo se pide lo demás
    var sep = guardiaSepararVivo_(tr, g);
    /* «Toma notas de esta reunión» en una llamada: la app la cuelga y las toma ella (alma-app NotasReunionReglas): ya se cumplió. */
    var tomando = false; try { tomando = typeof confTomando_ === 'function' && confTomando_(adm.email); } catch (e) {}
    if (sep.vivo.length && !tomando) guardiaAvisarVivo_(adm, tr, sep.vivo, convId);
    g = sep.resto; if (!g) return false;
  }
  var juez = guardiaJuez_(tr, g);
  var pedido = 'Pedido de una llamada que no había salido (al colgar vi que te dije que lo hacía y no lo pedí a mi sistema). ' +
    'Hazlo ahora. Mis palabras, tal cual, son la referencia (si dicté un texto, guárdalo completo, sin resumir)' +
    (juez.ok ? '' : '. No le escribas a nadie: si había que mandarle algo a alguien, déjalo como borrador y pregúntame «¿Lo envío?»') + ':\n\n' + g.palabras;
  /* Sus palabras para el juez: las de justo antes del compromiso (con su sí) o las que no confirman (sin sí: borrador). */
  var juan = juez.ok ? juez.juan : (typeof envioTurnoConfirma_ === 'function' && !envioTurnoConfirma_(juez.juan).ok ? juez.juan : '');   // sin sí: nunca un texto que el juez tomaría por sí («Perfecto»)
  var r = null; try { r = vozSecEncolar_(tel, pedido, false, false, juan); } catch (e) { console.error('guardiaAlColgar_ encolar: ' + e); }
  var salio = !!(r && r.ok);
  var aviso = salio
    ? 'Esto no había salido de la llamada: te dije «' + g.dichos[0].dicho + '» y no lo pedí. Ya lo mandé con tus palabras; el resultado te llega aquí.' +
      (juez.ok ? '' : ' Si hay que escribirle a alguien, te dejo el borrador: no sale nada sin tu sí.')
    : 'Esto no había salido de la llamada: te dije «' + g.dichos[0].dicho + '» y no lo pedí. Tampoco pude mandarlo ahora; aquí están tus palabras para pedirlo otra vez.';
  try { pendAvisar_(adm, aviso + '\n\nLo que dijiste:\n«' + g.palabras + '»', { origen: 'segundo_plano', tipo: salio ? 'aviso' : 'atencion', pedido: 'llamada ' + String(convId || ''), fallo: salio ? '' : 'no se pudo encolar' }); } catch (e) { console.error('guardiaAlColgar_ aviso: ' + e); }
  console.log('guardiaAlColgar_: ' + convId + ' · ' + g.dichos.length + ' compromiso(s) sin pedir → ' + (salio ? 'pedido' : 'falló') + ' · envíos: ' + (juez.ok ? 'con su sí' : 'solo borrador (' + juez.por + ')'));
  return salio;
}

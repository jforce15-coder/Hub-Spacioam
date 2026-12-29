/* Mejora continua de las Macros (specs/2026-12-08-mejora-continua; Juan, 8-dic-2026: «optimizar continuamente todos los
   skills y todos los macros: menos pasos, nada de tareas innecesarias, más directo»). Es parte del Equipo de ahorro y
   mejora continua. Aquí vive lo que llega de la app de Alma:
    · T2 · macroGuardada { forma }: al guardar una Macro o una Guía de pasos, la app manda SOLO su forma (sitio, la ruta de
      la lista, filtro, toques, datos, cuidados y la lección en toques). Queda en la hoja privada ALMA_MACROS con estado
      «nueva». Si llega igual, no se toca; si cambió, vuelve a «nueva».
    · T3 · macroCorrida { recibo }: cada corrida deja su recibo de corrida (cuántas páginas, completas, incompletas, no
      abrieron, cuántas veces esperó a Juan, cuánto tardó y cómo terminó) en la hoja privada ALMA_CORRIDAS (90 días) y la
      última queda en la fila de su Macro.
   Solo el administrador principal. Nunca se guardan montos, direcciones, correos, enlaces con su consulta, lo escrito ni lo
   leído de las páginas: la app ya lo quita (MacroReglas.paraHub y reciboCorrida) y aquí se vuelve a quitar (mcLimpio_).
    · T4 · La versión directa (el turno al grabar): para cada Macro «nueva», un agente (mcDirecta_, prompt en JSON) dice
      qué quiere lograr y deja la misma Macro sin los pasos humanos. Lo que se puede aceptar lo decide una regla sin red
      (mcDirectaValida_), no el agente: mismo sitio, nombre, tipo, cuidados y datos; solo quita, junta o reordena; nunca
      cambia el ritmo, el tope ni la pausa de privacidad; y si agregaría algo que compra, paga, envía, borra, confirma o
      publica, queda «espera a Juan» y no va a la app (R-03; Juan, 8-dic-2026). La que pasa y tiene menos pasos queda «a
      prueba» y abre el proyecto «Macro directa · <nombre>» por probar en Centro de mando › Pruebas (guion en_app). Con
      corridas de las dos versiones, la vara (vara.js, Decisión 020) dice cuál gana (mcVara_). Corre en la vuelta de cada
      minuto solo si llegó una Macro nueva (si no, solo lee una propiedad), una por vuelta; MEJORA_CONTINUA = 0 lo apaga.
    · T5 · La directa se prueba en la app y reemplaza a la original (R-04): al abrir el navegador, la app pide macroMejoras
      y recibe las directas «a prueba» (candidatas, que se ven al lado de la original) y las decisiones de los últimos 30
      días (aplicar, descartar, deshacer). Lo decide una regla sin red (mcReemplazo_), nunca el agente: solo reemplaza con
      la prueba en «Funcionó» Y una corrida de la directa igual o mejor que la última de la original (completas ≥, pasos ≤ y
      la vara sin «pierde»); con «No», descartada. Una guía de pasos no corre sola ni deja corrida: a ella le basta el
      «Funcionó» (Juan, 8-dic-2026). La app guarda la original aparte 30 días para Deshacer
      (macroMejoras { deshacer: id } lo anota aquí).
   Robot: macros_mejora { accion: lista } (las Macros con sus pasos, estado y última corrida) y { accion: analizar, id }. */
var MC_HOJA_ = 'ALMA_MACROS';
var MC_CAB_ = ['id', 'creada', 'nombre', 'sitio', 'tipo', 'forma', 'leccion', 'pasos_antes', 'que_logra', 'forma_directa', 'pasos_despues',
  'por_que', 'estado', 'prueba', 'corrida_original', 'corrida_directa', 'actualizado'];
var MC_CORRIDAS_ = 'ALMA_CORRIDAS';
var MC_CORR_CAB_ = ['ts', 'tipo', 'nombre', 'version', 'pasos', 'paginas', 'total', 'completas', 'incompletas', 'no_abrio', 'espero_juan', 'ms', 'fin', 'nota'];
var MC_CORR_DIAS_ = 90;
var MC_FINES_ = ['terminó', 'paró', 'falló'];

function mcLlano_(t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }

/* Lo que nunca sale de la app ni se guarda: correos, montos y números largos (pedidos, teléfonos, tarjetas, fechas).
   Con `nombres`, también dos o más palabras seguidas con mayúscula («Ana Prueba»): en lo que Juan tocó puede ir una persona. */
function mcLimpio_(t, max, nombres) {
  var s = String(t == null ? '' : t)
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '(correo)')
    .replace(/(?:\bGTQ|\bUSD|\bQ|US\$|\$|€)\s?\.?\s?\d[\d.,]*/gi, '(monto)')
    .replace(/(?:\d[ .\/-]?){4,}\d/g, '#');
  if (nombres) s = s.replace(/(^|[^A-Za-zÀ-ÿ])[A-ZÁÉÍÓÚÑÜ][a-záéíóúñü]+(?:\s+[A-ZÁÉÍÓÚÑÜ][a-záéíóúñü]+)+(?![A-Za-zÀ-ÿ])/g, '$1(nombre)');
  return s.replace(/\s+/g, ' ').trim().slice(0, max || 120);
}
/* Un enlace → solo su ruta, sin el sitio, la consulta ni el fragmento, y sin números largos («/order-details»). */
function mcRuta_(u) {
  var s = String(u == null ? '' : u).trim();
  var m = s.match(/^[a-z][a-z0-9+.-]*:\/\/[^\/?#]*([^?#]*)/i);
  var ruta = m ? m[1] : s.split(/[?#]/)[0];
  return mcLimpio_(ruta || '/', 120);
}
/* Un paso de la lección: los enlaces que trae («abre https://…?orderId=…») quedan como su ruta. */
function mcPaso_(p) { return mcLimpio_(String(p == null ? '' : p).replace(/https?:\/\/[^\s)»]+/gi, function (u) { return mcRuta_(u); }), 140, true); }

function mcId_(nombre, sitio) { return (mcLlano_(nombre) + '·' + mcLlano_(sitio)).slice(0, 120); }

/* La forma que manda la app, recortada y limpia. Lo que no está aquí no se guarda (ni urls, ni hallazgos, ni textos). */
function mcForma_(f) {
  f = f && typeof f === 'object' ? f : {};
  var lista = function (x, n, max, nom) { return (Array.isArray(x) ? x : []).slice(0, n).map(function (v) { return mcLimpio_(v, max, nom); }).filter(Boolean); };
  var sitio = mcLlano_(f.sitio).replace(/^(www\.|m\.|mobile\.)/, '').replace(/[^a-z0-9.-]/g, '').slice(0, 80);
  var guia = f.tipo === 'guia' || f.tipo === 'guía';
  return {
    nombre: mcLimpio_(f.nombre, 60), sitio: sitio, tipo: guia ? 'guia' : 'recorrido',
    lista: f.lista ? mcRuta_(f.lista) : '', filtro: mcLimpio_(f.filtro, 60),
    tarjeta: f.tarjeta == null ? null : mcLimpio_(f.tarjeta, 60),
    toques: lista(f.toques, 3, 60, true),
    datos: (Array.isArray(f.datos) ? f.datos : []).slice(0, 8).map(function (c) { return { nombre: mcLimpio_(c && c.nombre, 30), etiqueta: mcLimpio_(c && c.etiqueta, 60) }; })
      .filter(function (c) { return c.nombre; }),
    cuidados: mcLimpio_(f.cuidados, 200, true),
    pasos: (Array.isArray(f.pasos) ? f.pasos : []).slice(0, 40).map(mcPaso_).filter(Boolean)
  };
}
/* Cuántos pasos tiene la Macro como Juan la enseñó: los de la lección o, sin lección, abrir la lista más los toques por página. */
function mcPasos_(f) { return f.pasos.length || (1 + f.toques.length); }

function mcHoja_() { return hojaCrear_(MC_HOJA_, MC_CAB_); }
function mcFilas_(sh) {
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, MC_CAB_.length).getValues();
}
function mcPrincipal_(ses) {
  var adm = chatSesAdm_(ses); if (!adm) return { error: 'session' };
  if (!esAdminPrincipal_(adm)) return { error: 'Solo el administrador principal.' };
  return { adm: adm };
}

/* T2 · La Macro guardada llega al Hub: solo su forma. */
function macroGuardada_(ses, b) {
  var q = mcPrincipal_(ses); if (q.error) return { ok: false, error: q.error };
  var f = mcForma_(b && b.forma);
  if (!f.nombre || !f.sitio) return { ok: false, error: 'La Macro no trae nombre o sitio.' };
  var id = mcId_(f.nombre, f.sitio), pasos = f.pasos, forma = {};
  Object.keys(f).forEach(function (k) { if (k !== 'pasos') forma[k] = f[k]; });
  var formaTxt = JSON.stringify(forma), leccionTxt = JSON.stringify(pasos), ahora = new Date().toISOString();
  var sh = mcHoja_(), v = mcFilas_(sh), col = {};
  MC_CAB_.forEach(function (c, i) { col[c] = i; });
  for (var i = 0; i < v.length; i++) {
    if (String(v[i][col.id]) !== id) continue;
    if (String(v[i][col.forma]) === formaTxt && String(v[i][col.leccion]) === leccionTxt) return { ok: true, id: id, estado: String(v[i][col.estado]), nueva: false };
    var fila = v[i].slice();
    fila[col.nombre] = f.nombre; fila[col.tipo] = f.tipo; fila[col.forma] = formaTxt; fila[col.leccion] = leccionTxt; fila[col.pasos_antes] = mcPasos_(f);
    ['que_logra', 'forma_directa', 'pasos_despues', 'por_que', 'prueba', 'corrida_directa'].forEach(function (k) { fila[col[k]] = ''; });
    fila[col.estado] = 'nueva'; fila[col.actualizado] = ahora;
    sh.getRange(i + 2, 1, 1, MC_CAB_.length).setValues(celdaSegura_([fila], true));
    mcAvisarNueva_();
    return { ok: true, id: id, estado: 'nueva', nueva: true, pasos: mcPasos_(f) };
  }
  var nueva = MC_CAB_.map(function () { return ''; });
  nueva[col.id] = id; nueva[col.creada] = ahora; nueva[col.nombre] = f.nombre; nueva[col.sitio] = f.sitio; nueva[col.tipo] = f.tipo;
  nueva[col.forma] = formaTxt; nueva[col.leccion] = leccionTxt; nueva[col.pasos_antes] = mcPasos_(f); nueva[col.estado] = 'nueva'; nueva[col.actualizado] = ahora;
  sh.appendRow(celdaSegura_(nueva));
  mcAvisarNueva_();
  return { ok: true, id: id, estado: 'nueva', nueva: true, pasos: mcPasos_(f) };
}

/* T3 · El recibo de corrida: solo conteos, el tiempo y cómo terminó. */
function mcRecibo_(r) {
  r = r && typeof r === 'object' ? r : {};
  var n = function (x, tope) { x = Math.round(Number(x)); return isFinite(x) && x > 0 ? Math.min(x, tope || 100000) : 0; };
  var fin = MC_FINES_.indexOf(String(r.fin)) >= 0 ? String(r.fin) : 'falló';
  return { nombre: mcLimpio_(r.nombre, 60), sitio: mcLlano_(r.sitio).replace(/^(www\.|m\.|mobile\.)/, '').replace(/[^a-z0-9.-]/g, '').slice(0, 80),
    version: r.version === 'directa' ? 'directa' : 'original', pasos: n(r.pasos, 200), paginas: n(r.paginas, 1000), total: n(r.total, 1000),
    completas: n(r.completas, 1000), incompletas: n(r.incompletas, 1000), no_abrio: n(r.noAbrio != null ? r.noAbrio : r.no_abrio, 1000),
    espero_juan: n(r.esperoJuan != null ? r.esperoJuan : r.espero_juan, 1000), ms: n(r.ms, 86400000), fin: fin,
    nota: r.modo === 'tarjetas' ? 'tarjetas' : r.modo === 'enlaces' ? 'enlaces' : '' };
}
/* «última corrida: 24 de 24, 0 incompletas» (y lo que no abrió, las esperas y si no terminó). */
function mcLineaCorrida_(c) {
  if (!c) return '';
  var t = 'última corrida: ' + c.paginas + ' de ' + (c.total || c.paginas) + ', ' + c.incompletas + (c.incompletas === 1 ? ' incompleta' : ' incompletas');
  if (c.no_abrio) t += ', ' + c.no_abrio + ' no abrieron';
  if (c.espero_juan) t += ', esperó a Juan ' + c.espero_juan + (c.espero_juan === 1 ? ' vez' : ' veces');
  if (c.fin !== 'terminó') t += ' · ' + c.fin;
  return t;
}
function macroCorrida_(ses, b) {
  var q = mcPrincipal_(ses); if (q.error) return { ok: false, error: q.error };
  var r = mcRecibo_(b && b.recibo);
  if (!r.nombre || !r.sitio) return { ok: false, error: 'El recibo no trae nombre o sitio.' };
  var id = mcId_(r.nombre, r.sitio), ts = new Date().toISOString();
  hojaCrear_(MC_CORRIDAS_, MC_CORR_CAB_).appendRow([ts, 'macro', id, r.version, r.pasos, r.paginas, r.total, r.completas, r.incompletas, r.no_abrio,
    r.espero_juan, r.ms, r.fin, r.nota]);
  var resumen = { ts: ts, pasos: r.pasos, paginas: r.paginas, total: r.total, completas: r.completas, incompletas: r.incompletas, no_abrio: r.no_abrio,
    espero_juan: r.espero_juan, ms: r.ms, fin: r.fin };
  var sh = mcHoja_(), v = mcFilas_(sh), cId = MC_CAB_.indexOf('id'), cCorr = MC_CAB_.indexOf(r.version === 'directa' ? 'corrida_directa' : 'corrida_original');
  for (var i = 0; i < v.length; i++) {
    if (String(v[i][cId]) !== id) continue;
    sh.getRange(i + 2, cCorr + 1, 1, 1).setValues(celdaSegura_([[JSON.stringify(resumen)]]));
    sh.getRange(i + 2, MC_CAB_.indexOf('actualizado') + 1, 1, 1).setValues(celdaSegura_([[ts]]));
    break;
  }
  return { ok: true, id: id, linea: mcLineaCorrida_(resumen) };
}

/* Las corridas de más de 90 días se borran (en la limpieza diaria). Las filas van en orden de llegada. */
function mcCorridasPodar_() {
  var sh = ssAlma_().getSheetByName(MC_CORRIDAS_);
  if (!sh || sh.getLastRow() < 2) return 0;
  var lim = Date.now() - MC_CORR_DIAS_ * 86400000, ts = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues(), k = 0;
  while (k < ts.length) { var d = new Date(ts[k][0]); if (isNaN(d.getTime()) || d.getTime() >= lim) break; k++; }
  if (k) sh.deleteRows(2, k);
  return k;
}

/* ═══ T4 · La versión directa ═══════════════════════════════════════════════════════════════════════════════════════ */
var MC_PEND_PROP_ = 'MC_DIRECTA_PENDIENTE';   // '1' cuando llegó una Macro nueva: la vuelta de cada minuto la analiza
var MC_INTENTOS_ = 3;                         // si el agente no contesta en su forma 3 veces, la Macro espera al robot (analizar)
var MC_ANALIZANDO_MS_ = 15 * 60000;           // una que quedó «analizando» más de 15 min (la vuelta se cortó) vuelve a la fila
var MC_FORMA_CLAVES_ = ['nombre', 'sitio', 'tipo', 'lista', 'filtro', 'tarjeta', 'toques', 'datos', 'cuidados', 'pasos'];
/* Lo que nunca se agrega solo: comprar, pagar, enviar, borrar, confirmar, publicar (y sus primos en inglés). */
var MC_RIESGO_RE_ = /(\bcompr(a|ar|as|e|o)\b|\bpag[aoóué]|pagar|\bpay|\bbuy|checkout|carrito|\bcart\b|env[ií][aeoó]|enviar|\bsend|submit|borr[aeoó]|borrar|elimin|delete|remove|quitar|cancel|confirm|publi[cq]|\bpost\b|transfer|repetir pedido|reorder|place order|autoriz|firm[aeo]|aceptar|accept)/i;
/* Lo que la versión directa no puede traer: el ritmo humano, el tope por sitio y la pausa de privacidad no se tocan. */
var MC_RITMO_RE_ = /ritmo|pausa|espera|tope|veloc|rapid|lent|azar|cuantas|maximo|privacidad|demora|delay|wait|limit/i;

function mcCol_() { var c = {}; MC_CAB_.forEach(function (k, i) { c[k] = i; }); return c; }
function mcJson_(x, d) { try { return x === '' || x == null ? d : JSON.parse(String(x)); } catch (e) { return d; } }
function mcAvisarNueva_() { try { PropertiesService.getScriptProperties().setProperty(MC_PEND_PROP_, '1'); } catch (e) {} }
/* La forma completa de una fila (la forma más su lección), limpia otra vez. */
function mcFormaFila_(r, col) { var f = mcJson_(r[col.forma], {}); f.pasos = mcJson_(r[col.leccion], []); return mcForma_(f); }

/* El prompt del agente, en JSON (rol, tarea, contexto, pasos, restricciones, formato_de_respuesta). Solo la forma limpia. */
function mcPrompt_(f) {
  return JSON.stringify({
    rol: 'Analista del Equipo de ahorro y mejora continua de Alma (Spacio AM). Sabes cómo recorre una página un agente: va directo, sin las idas y vueltas de una persona que graba (cambiar de página, bajar la pantalla, abrir y cerrar lo mismo).',
    tarea: 'Entiende qué quiere lograr esta Macro y deja su versión directa: la misma meta, con menos pasos.',
    contexto: { macro: f, pasos_antes: mcPasos_(f),
      como_se_lee: 'recorrido: abre la lista, elige las páginas cuya dirección lleva el filtro y en cada una toca los toques antes de leer los datos; tarjeta: se tocan tarjetas en la lista en vez de seguir enlaces (null = enlaces). guia: la lección de Juan, un paso por toque; Alma la guía, no la corre sola.',
      ejemplo: 'Una Macro de pedidos quedó directa así: abre la lista de Mis pedidos, sigue los enlaces en vez de tocar tarjetas cuando la lista los tiene y solo toca lo que trae datos.' },
    pasos: ['Di en una frase qué quiere lograr.', 'Quita las idas y vueltas: abrir lo mismo dos veces, Atrás y volver, revisar dos veces, cambiar de página o bajar la pantalla sin necesidad.',
      'Junta o reordena lo que sí hace falta; en un recorrido, enlaces mejor que tarjetas cuando la lista los tiene, y solo los toques que traen datos.', 'Por cada paso que quitas, di en pocas palabras por qué sobraba.'],
    restricciones: ['El mismo sitio, nombre, tipo y cuidados; los mismos datos (o más).', 'Solo quita, junta o reordena: nunca un toque o un paso nuevo.',
      'Nunca nada que compre, pague, envíe, borre, confirme o publique.', 'No toques el ritmo, las pausas, el tope de páginas ni la pausa de privacidad: no van en la forma.', 'No inventes datos, enlaces ni textos de botones.'],
    formato_de_respuesta: 'Solo un JSON: {"que_logra":"una frase","forma":{"nombre","sitio","tipo","lista","filtro","tarjeta","toques":[],"datos":[{"nombre","etiqueta"}],"cuidados","pasos":[]},"por_que":[{"paso":"el paso quitado","por_que":"por qué sobraba"}]}'
  });
}
/* El agente: una llamada a la IA (modelo de siempre, pasa por IA_USO). → { que_logra, forma, por_que } o { error }. */
function mcDirecta_(f) {
  var txt = '';
  try { txt = String(claude_(CFG.MODELO_REDACTOR, 2000, 'Respondes solo con un JSON válido, en español simple.', mcPrompt_(f), 0.2) || ''); } catch (e) { return { error: 'la IA no contestó: ' + String(e.message || e).slice(0, 80) }; }
  var m = txt.match(/\{[\s\S]*\}/), o = null;
  try { o = m ? JSON.parse(m[0]) : null; } catch (e) {}
  if (!o || typeof o !== 'object' || !o.forma || typeof o.forma !== 'object') return { error: 'la IA no contestó en su forma' };
  return { que_logra: mcLimpio_(o.que_logra, 200, true), forma: o.forma,
    por_que: (Array.isArray(o.por_que) ? o.por_que : []).slice(0, 40).map(function (x) { return { paso: mcPaso_(x && x.paso), por_que: mcLimpio_(x && x.por_que, 160, true) }; }).filter(function (x) { return x.paso; }) };
}

/* La regla, sin red: ¿se puede aceptar esta versión directa? original y directa en la forma de mcForma_ (la directa tal
   como la dio el agente). → { estado: 'a prueba' | 'aplicada' (sin mejora) | 'espera a Juan' | 'descartada', motivo, forma,
   pasos_antes, pasos_despues }. Lo decide esta regla, no el prompt (R-03). */
function mcDirectaValida_(original, directa) {
  var o = mcForma_(original), pa = mcPasos_(o);
  var r = function (estado, motivo, d) { return { estado: estado, motivo: motivo, forma: d || null, pasos_antes: pa, pasos_despues: d ? mcPasos_(d) : pa }; };
  if (!directa || typeof directa !== 'object' || Array.isArray(directa)) return r('descartada', 'la versión directa no vino en su forma');
  var extra = Object.keys(directa).filter(function (k) { return MC_FORMA_CLAVES_.indexOf(k) < 0; });
  if (extra.some(function (k) { return MC_RITMO_RE_.test(k); })) return r('descartada', 'cambia el ritmo, el tope o la pausa de privacidad: eso no se toca');
  if (extra.length) return r('descartada', 'trae algo que no es de la forma (' + extra.slice(0, 3).join(', ') + ')');
  var crudo = {}; MC_FORMA_CLAVES_.forEach(function (k) { crudo[k] = directa.hasOwnProperty(k) ? directa[k] : (k === 'pasos' ? original.pasos : original[k]); });
  var d = mcForma_(crudo), ll = function (x) { return mcLlano_(x); }, en = function (x, l) { return l.map(ll).indexOf(ll(x)) >= 0; };
  if (d.sitio !== o.sitio) return r('descartada', 'cambia el sitio', d);
  if (ll(d.nombre) !== ll(o.nombre) || d.tipo !== o.tipo) return r('descartada', 'cambia el nombre o el tipo', d);
  if (d.cuidados !== o.cuidados) return r('descartada', 'cambia los cuidados que dijo Juan', d);
  var faltan = o.datos.filter(function (c) { return !d.datos.some(function (x) { return ll(x.nombre) === ll(c.nombre); }); });
  if (faltan.length) return r('descartada', 'deja de leer datos que Juan enseñó (' + faltan.map(function (c) { return c.nombre; }).join(', ') + ')', d);
  /* Lo nuevo (lo que la original no tenía): si compra, paga, envía, borra, confirma o publica, espera a Juan. */
  var nuevos = d.toques.filter(function (t) { return !en(t, o.toques); }).concat(d.pasos.filter(function (p) { return !en(p, o.pasos); }));
  if (ll(d.lista) !== ll(o.lista)) nuevos.push(d.lista);
  if (ll(d.filtro) !== ll(o.filtro)) nuevos.push(d.filtro);
  if (d.tarjeta != null && ll(d.tarjeta) !== ll(o.tarjeta)) nuevos.push(d.tarjeta);
  var riesgo = nuevos.filter(function (t) { return MC_RIESGO_RE_.test(mcLlano_(t)); })[0];
  if (riesgo) return r('espera a Juan', 'agregaría algo que compra, paga, envía, borra, confirma o publica («' + mcLimpio_(riesgo, 60) + '»): lo decide Juan', d);
  var toqueNuevo = d.toques.filter(function (t) { return !en(t, o.toques); })[0];
  if (toqueNuevo) return r('descartada', 'agrega un toque nuevo («' + toqueNuevo + '»): la versión directa solo quita, junta o reordena', d);
  if (d.tarjeta != null && ll(d.tarjeta) !== ll(o.tarjeta)) return r('descartada', 'cambia la tarjeta que se toca: solo puede pasar a enlaces', d);
  if (o.tarjeta != null && d.tarjeta == null && !d.filtro) return r('descartada', 'pasa a enlaces sin un filtro para elegirlos', d);
  var pd = mcPasos_(d);
  if (pd > pa) return r('descartada', 'tiene más pasos que la original', d);
  if (pd === pa && JSON.stringify(d) === JSON.stringify(o)) return r('aplicada', 'ya era directa: nada que probar', d);
  if (pd === pa) return r('aplicada', 'mismos pasos: nada que probar', d);
  return r('a prueba', '', d);
}

/* El recibo de una corrida, en la forma de la vara: eficacia = completas de total, el tiempo por página y los pasos. */
function mcVaraDe_(c) {
  if (!c) return null;
  var tot = Number(c.total) || Number(c.paginas) || 0, pag = Number(c.paginas) || 0;
  return { eficacia: tot ? (Number(c.completas) || 0) / tot : (c.fin === 'terminó' ? 1 : 0), ms: pag ? (Number(c.ms) || 0) / pag : null, pasos: Number(c.pasos) || null };
}
/* Con corridas de la original y de la directa, la vara (vara.js) dice si la directa gana, empata o pierde; sin ellas, null. */
function mcVara_(corrOriginal, corrDirecta) {
  var a = mcVaraDe_(corrOriginal), b = mcVaraDe_(corrDirecta);
  return a && b ? vara_(a, b) : null;
}

/* La prueba en Centro de mando › Pruebas: proyecto «Macro directa · <nombre>» por probar, guion en la app (sin banco). */
function mcPruebaAbrir_(f, d, que, porQue, pa, pd) {
  var lista = function (l) { return l.map(function (p, i) { return (i + 1) + ') ' + p; }).join(' '); };
  var ahora = d.pasos.length ? lista(d.pasos) : 'abrir la lista' + (d.toques.length ? ' y tocar ' + d.toques.join(', ') : '') + (d.tarjeta == null ? ' (por enlaces)' : '');
  var g = { en_app: true, minutos: 5, necesita: 'El navegador de la app',
    pasos: [{ haces: ('Lee la versión directa de «' + f.nombre + '»: ' + (que ? que + '. ' : '') + 'Ahora: ' + ahora).slice(0, 300),
      deberia: 'Debería tener ' + pd + ' pasos en vez de ' + pa + ' y ninguno que pague, envíe, borre, confirme o publique.', donde: 'app' },
    f.tipo === 'guia'
      ? { haces: 'En el navegador de la app, haz el trámite una vez siguiendo los pasos de ahora (Alma no lo corre sola)', deberia: 'Debería llegar al mismo final que con la original; con tu «Funcionó», la directa reemplaza a la original (30 días para deshacer).', donde: 'app' }
      : { haces: 'En el navegador de la app, hazla una vez con los pasos de ahora', deberia: 'Debería salir lo mismo que con la original: las mismas páginas completas o más.', donde: 'app' }] };
  var nota = ('Antes (' + pa + '): ' + lista(f.pasos.length ? f.pasos : ['abrir la lista'].concat(f.toques)) + ' · Quitados: ' +
    (porQue.length ? porQue.map(function (x) { return x.paso + ' — ' + x.por_que; }).join('; ') : 'sin detalle')).slice(0, 600);
  return regUpsert_({ nombre: ('Macro directa · ' + f.nombre).slice(0, 80), area: 'Alma › Macros', estado: 'por probar', guion: g, nota: nota });
}

/* Analiza una Macro: el agente propone, la regla decide, la fila guarda y, si va a prueba, se abre su prueba. */
function mcAnalizar_(id) {
  var sh = ssAlma_().getSheetByName(MC_HOJA_), v = mcFilas_(sh), col = mcCol_(), i = -1;
  for (var k = 0; k < v.length; k++) if (String(v[k][col.id]) === String(id)) { i = k; break; }
  if (i < 0) return { ok: false, error: 'No hay una Macro con ese id (macros_mejora lista).' };
  var fila = v[i].slice(), f = mcFormaFila_(fila, col), ahora = new Date().toISOString(), previo = mcJson_(fila[col.por_que], {});
  var poner = function () { fila[col.actualizado] = new Date().toISOString(); sh.getRange(i + 2, 1, 1, MC_CAB_.length).setValues(celdaSegura_([fila], true)); };
  fila[col.estado] = 'analizando'; fila[col.actualizado] = ahora; sh.getRange(i + 2, 1, 1, MC_CAB_.length).setValues(celdaSegura_([fila], true));
  var ag = mcDirecta_(f);
  if (ag.error) {
    var n = (Number(previo && previo.intentos) || 0) + 1;
    fila[col.estado] = 'nueva'; fila[col.por_que] = JSON.stringify({ intentos: n, motivo: ag.error }); poner();
    return { ok: false, id: String(id), error: ag.error, intentos: n };
  }
  var val = mcDirectaValida_(f, ag.forma);
  fila[col.que_logra] = ag.que_logra; fila[col.forma_directa] = val.forma ? JSON.stringify(val.forma) : '';
  fila[col.pasos_despues] = val.pasos_despues; fila[col.estado] = val.estado; fila[col.corrida_directa] = '';
  fila[col.por_que] = JSON.stringify({ pasos: ag.por_que, motivo: val.motivo });
  var prueba = null;
  if (val.estado === 'a prueba') {
    try { prueba = mcPruebaAbrir_(f, val.forma, ag.que_logra, ag.por_que, val.pasos_antes, val.pasos_despues); } catch (e) { prueba = { ok: false, error: String(e.message || e) }; }
    fila[col.prueba] = prueba && prueba.ok && prueba.id ? prueba.id : '';
  }
  poner();
  return { ok: true, id: String(id), estado: val.estado, motivo: val.motivo, que_logra: ag.que_logra, pasos_antes: val.pasos_antes, pasos_despues: val.pasos_despues,
    prueba: prueba ? (prueba.ok ? prueba.id || true : prueba.error) : '' };
}

/* La vuelta de cada minuto: sin Macro nueva, solo lee una propiedad; con una, analiza una sola por vuelta. */
function mcDirectaSiToca_() {
  var p = PropertiesService.getScriptProperties();
  if (p.getProperty('MEJORA_CONTINUA') === '0' || p.getProperty(MC_PEND_PROP_) !== '1') return null;
  var sh = ssAlma_().getSheetByName(MC_HOJA_), v = mcFilas_(sh), col = mcCol_(), ahora = Date.now();
  var toca = v.filter(function (r) {
    var est = String(r[col.estado]), t = Date.parse(String(r[col.actualizado])) || 0;
    if (est === 'analizando') return ahora - t > MC_ANALIZANDO_MS_;
    return est === 'nueva' && (Number(mcJson_(r[col.por_que], {}).intentos) || 0) < MC_INTENTOS_;
  })[0];
  if (!toca) { p.deleteProperty(MC_PEND_PROP_); return null; }
  return mcAnalizar_(String(toca[col.id]));
}

/* ═══ T5 · La directa reemplaza a la original ═══════════════════════════════════════════════════════════════════════ */
var MC_DESHACER_DIAS_ = 30;   // la original queda en la app 30 días para Deshacer; las decisiones se repiten a la app ese tiempo

/* La regla, sin red (R-04): ¿la directa reemplaza a la original? tipo (recorrido · guia), prueba ({ estado } del proyecto
   «Macro directa · …»: funciono · fallo · a medias), y los recibos de la última corrida de cada versión.
   → { decision: 'aplicar' | 'descartar' | 'esperar', motivo, cerrada? }. Nunca 'aplicar' sin «Funcionó»; una Macro que corre
   sola pide además la corrida; una guía de pasos, no (no deja corrida). elegida: si la vara la vio «cerrada», lo que el
   principal eligió en su tarjeta (varaRespuesta_: 'A' la original · 'B' la directa · ''). */
function mcReemplazo_(tipo, prueba, corrOriginal, corrDirecta, elegida) {
  var r = function (decision, motivo, o) { return Object.assign({ decision: decision, motivo: motivo }, o || {}); }, n = function (x) { return Number(x) || 0; };
  var est = prueba && prueba.estado;
  if (est === 'fallo') return r('descartar', 'en la prueba dijiste que no funcionó: la original sigue');
  if (est !== 'funciono') return r('esperar', 'falta que la pruebes en Centro de mando › Pruebas');
  /* Una guía de pasos no corre sola (Alma guía y Juan escribe): no deja recibo de corrida, así que basta su «Funcionó»
     (Juan, 8-dic-2026: «Sí»). Las Macros que corren solas siguen pidiendo además la corrida igual o mejor y la vara. */
  if (tipo === 'guia') return r('aplicar', 'funcionó: una guía de pasos no deja corrida, así que basta tu «Funcionó»');
  if (!corrDirecta) return r('esperar', 'falta una corrida de la directa');
  if (!corrOriginal) return r('esperar', 'falta una corrida de la original para comparar');
  var o = corrOriginal, d = corrDirecta;
  if (d.fin === 'falló') return r('descartar', 'la corrida de la directa falló: la original sigue');
  if (n(d.completas) < n(o.completas)) return r('descartar', 'su corrida salió peor: ' + n(d.completas) + ' completas contra ' + n(o.completas) + ' de la original');
  if (n(d.pasos) > n(o.pasos)) return r('descartar', 'su corrida hizo más pasos por página: ' + n(d.pasos) + ' contra ' + n(o.pasos));
  /* La vara con eficacia y pasos. Sin el tiempo: lo pone la pausa al azar del ritmo humano, que la directa no puede
     tocar, así que no mide a la versión. «Cerrada»: no se aplica sola; se le pregunta al principal A o B.
     Decisión 020 (docs/decisiones/020-la-vara-con-puntaje.md) */
  var a = mcVaraDe_(o), b = mcVaraDe_(d); delete a.ms; delete b.ms; a.nombre = 'La original'; b.nombre = 'La directa';
  var v = vara_(a, b);
  if (v.veredicto === 'pierde') return r('descartar', 'la vara: ' + v.por);
  if (v.veredicto === 'cerrada' && elegida === 'A') return r('descartar', 'elegiste la original (A)');
  if (v.veredicto === 'cerrada' && elegida !== 'B') return r('esperar', 'la vara la ve cerrada: ' + v.por + '; te pregunto A o B', { cerrada: v });
  return r('aplicar', 'funcionó y su corrida salió igual o mejor: ' + n(d.completas) + ' completas con ' + n(d.pasos) + ' pasos por página (la original: ' +
    n(o.completas) + ' con ' + n(o.pasos) + ')');
}
function mcCorridaCorta_(c) { return c ? { completas: Number(c.completas) || 0, total: Number(c.total) || Number(c.paginas) || 0, pasos: Number(c.pasos) || 0, fin: String(c.fin || '') } : null; }

/* Lo que la app pide al abrir el navegador (solo el principal). { deshacer?: id } anota que Juan volvió a la original.
   → { ok, candidatas: [{ id, nombre, sitio, tipo, forma, que_logra, pasos_antes, pasos_despues, motivo }],
       decisiones: [{ id, nombre, sitio, decision: aplicar|descartar|deshacer, motivo, ts, forma (al aplicar), prueba, original, directa }] } */
function macroMejoras_(ses, b) {
  var q = mcPrincipal_(ses); if (q.error) return { ok: false, error: q.error };
  b = b && typeof b === 'object' ? b : {};
  var sh = ssAlma_().getSheetByName(MC_HOJA_), v = mcFilas_(sh), col = mcCol_(), ahora = Date.now(), limite = ahora - MC_DESHACER_DIAS_ * 86400000;
  var deshacer = String(b.deshacer || ''), deshecha = false, micros = null, candidatas = [], decisiones = [];
  var pruebaDe = function (id) {
    if (!id) return null;
    if (!micros) { try { micros = microFilasTodas_(); } catch (e) { micros = []; } }
    var m = micros.filter(function (x) { return x.id === id; })[0];
    return m && m.prueba || null;
  };
  v.forEach(function (r, i) {
    var id = String(r[col.id]), est = String(r[col.estado]), pq = mcJson_(r[col.por_que], {}), cambio = false;
    if (!pq || typeof pq !== 'object' || Array.isArray(pq)) pq = {};
    var corrO = mcJson_(r[col.corrida_original], null), corrD = mcJson_(r[col.corrida_directa], null), prueba = null;
    if (deshacer && id === deshacer && est === 'aplicada' && pq.reemplazo && pq.reemplazo.decision === 'aplicar') {
      pq.reemplazo = { decision: 'deshacer', ts: ahora, motivo: 'volviste a la original' }; r[col.estado] = est = 'descartada'; cambio = deshecha = true;
    }
    if (est === 'a prueba') {
      prueba = pruebaDe(String(r[col.prueba] || ''));
      var dec = mcReemplazo_(String(r[col.tipo]), prueba, corrO, corrD, varaRespuesta_('macro:' + id));
      if (dec.cerrada) { try { varaPreguntar_({ clave: 'macro:' + id, quien: 'el reemplazo de Macros', titulo: String(r[col.nombre]), v: dec.cerrada, proyecto: 'Alma › Macros' }); } catch (e) { console.error('varaPreguntar_: ' + e); } }
      if (dec.decision === 'esperar') {
        candidatas.push({ id: id, nombre: String(r[col.nombre]), sitio: String(r[col.sitio]), tipo: String(r[col.tipo]), forma: mcJson_(r[col.forma_directa], null),
          que_logra: String(r[col.que_logra] || ''), pasos_antes: Number(r[col.pasos_antes]) || 0, pasos_despues: Number(r[col.pasos_despues]) || 0, motivo: dec.motivo });
      } else {
        pq.reemplazo = { decision: dec.decision, ts: ahora, motivo: dec.motivo, prueba: prueba.estado, original: mcCorridaCorta_(corrO), directa: mcCorridaCorta_(corrD) };
        r[col.estado] = est = dec.decision === 'aplicar' ? 'aplicada' : 'descartada'; cambio = true;
        /* Con «No», el proyecto de la prueba se cierra: la directa ya no se prueba (la original sigue). */
        if (dec.decision === 'descartar' && r[col.prueba]) {
          try { regUpsert_({ id: String(r[col.prueba]), estado: 'cerrado', quien_espera: '', que_falta: '', nota: 'Versión directa descartada: ' + dec.motivo }); } catch (e) { console.error('regUpsert_: ' + e); }
        }
      }
    }
    if (cambio) { r[col.por_que] = JSON.stringify(pq); r[col.actualizado] = new Date(ahora).toISOString(); sh.getRange(i + 2, 1, 1, MC_CAB_.length).setValues(celdaSegura_([r], true)); }
    var re = pq.reemplazo;
    if (re && Number(re.ts) >= limite) {
      decisiones.push({ id: id, nombre: String(r[col.nombre]), sitio: String(r[col.sitio]), decision: re.decision, motivo: String(re.motivo || ''), ts: Number(re.ts),
        forma: re.decision === 'aplicar' ? mcJson_(r[col.forma_directa], null) : null, prueba: String(re.prueba || ''), original: re.original || null, directa: re.directa || null });
    }
  });
  return { ok: true, candidatas: candidatas, decisiones: decisiones, deshecha: deshacer ? deshecha : undefined };
}

/* Robot macros_mejora { accion: lista } → las Macros que llegaron, con sus pasos, su estado y su última corrida;
   { accion: analizar, id } → corre el turno al grabar para esa Macro ahora (aunque ya se haya analizado). */
function macrosMejoraRobot_(b) {
  var accion = String(b && b.accion || 'lista');
  if (accion === 'analizar') return b && b.id ? mcAnalizar_(String(b.id)) : { ok: false, error: 'analizar lleva el id de la Macro (macros_mejora lista).' };
  if (accion !== 'lista') return { ok: false, error: 'accion: lista o analizar (seco llega con la revisión semanal, T7).' };
  var sh = ssAlma_().getSheetByName(MC_HOJA_), v = mcFilas_(sh), col = mcCol_(), json = mcJson_;
  return { ok: true, macros: v.map(function (r) {
    var corr = json(r[col.corrida_original], null), dir = json(r[col.corrida_directa], null), pq = json(r[col.por_que], {}), vr = mcVara_(corr, dir);
    return { id: String(r[col.id]), nombre: String(r[col.nombre]), sitio: String(r[col.sitio]), tipo: String(r[col.tipo]), estado: String(r[col.estado]),
      pasos_antes: Number(r[col.pasos_antes]) || 0, pasos_despues: Number(r[col.pasos_despues]) || 0, forma: json(r[col.forma], {}), pasos: json(r[col.leccion], []),
      que_logra: String(r[col.que_logra] || ''), forma_directa: json(r[col.forma_directa], null), por_que: pq.pasos || [], motivo: pq.motivo || '', prueba: String(r[col.prueba] || ''),
      vara: vr ? vr.veredicto + ': ' + vr.por : '', reemplazo: pq.reemplazo || null,
      ultima_corrida: mcLineaCorrida_(corr), ultima_corrida_directa: mcLineaCorrida_(dir), actualizado: String(r[col.actualizado]) };
  }) };
}

/* ═══ MOMENTOS DE LA CONVERSACIÓN (#1102 T4; Juan, 27-nov-2026) ═══════════════════════════════════════════════════
   Juan: «Promesa vencida es muy amplia, debemos ser más específicos… Llega hoy o mañana no me dice nada: si no necesitan
   nada deberían de estar de último… esto se debe ir actualizando automáticamente con IA cada cierto tiempo. No son
   categorías fijas». Un **momento** es lo que está pasando en una conversación, dicho en concreto («El código de la puerta
   no abre», «Pide factura de noviembre»). No es el «Momento del aviso» (cuándo Alma dice un aviso en voz alta).

   · La pasada (momentosPasada_): desde aprender() (el disparador de cada hora, sin disparador nuevo), de 7:00 a 22:00 en
     Guatemala, a lo mucho MOM_TOPE_DIA_ llamadas al día. Solo las conversaciones que cambiaron (su firma: última hora,
     estado, sin responder, decisión y promesas) y que se movieron en las últimas 72 h o esperan algo. Una sola llamada al
     modelo rápido con lo que ya está guardado (último mensaje, razón, señales), nunca el hilo completo, y la lista de los
     momentos que ya existen para que los casos que se repiten caigan en el mismo.
   · Lo que devuelve la IA pasa por momNombreOk_: un nombre amplio («Problema de acceso», «Promesa vencida», «Espera tu
     decisión», «Llega hoy o mañana»…), con números largos o con el nombre de la persona no se guarda (se queda el de antes).
   · Las señales fijas (decisión del equipo, promesa vencida, motivo de escalar, llegada) ya no nombran el grupo: ayudan a
     la IA y a la urgencia (momDecidir_ y momAjustar_). Una persona está en un solo momento: el más urgente.
   · Abrir la bandeja NO llama a la IA (ESTANDARES, Bandeja unificada): momentosPoner_ lee la hoja ALMA_MOMENTOS (caché de
     5 min) y le pone a cada persona su momento; la que aún no tiene va en «Por ordenar».
   · Orden (momAgrupar_, el único lugar): lo que necesita algo de alguien arriba, por urgencia y luego lo más reciente; «Por
     ordenar»; y al final lo que no necesita nada (llega sin pendiente, Alma lo lleva, resuelto).
   · Robot de solo lectura momentos_hoy: los momentos de hoy, cuántas personas tiene cada uno, las llamadas y el costo.
     momentos_pasar corre la pasada ya (cuenta para el tope; no manda nada a nadie). */

var MOM_CAB_ = ['persona', 'convs', 'firma', 'momento', 'necesita', 'urgencia', 'ts', 'resumen'];
/* La frase para el teléfono sin internet (hojita.js): va en la MISMA llamada, solo con HOJITA_RESUMEN = 1, y se guarda si
   pasa hojitaResumenOk_. Decisión 173 (docs/decisiones/173-lo-de-hoy-en-el-telefono.md) */
function momResumenOn_() { return PropertiesService.getScriptProperties().getProperty('HOJITA_RESUMEN') === '1'; }
function momFirmaTs_(f) { return String(f || '').split('|')[1] || ''; }
var MOM_TOPE_DIA_ = 24;            // llamadas a la IA por día
var MOM_LOTE_ = 30;                // conversaciones por llamada (una llamada por pasada)
var MOM_VENTANA_H_ = 72;           // lo que se movió en las últimas 72 h (o espera algo) entra a la pasada
var MOM_GUARDA_D_ = 7;             // las filas sin movimiento en 7 días salen de la hoja (no hacen falta: no hay persona)
var MOM_HORAS_ = [7, 22];          // horario de operación (Guatemala)
var MOM_CACHE_ = 'momentos_v1';
var MOM_POR_ORDENAR_ = 'Por ordenar';
var MOM_SIN_PENDIENTE_ = 'Sin nada pendiente';   // lo que Alma aún no nombró y no necesita nada: el último grupo
var MOM_FIRMA_V_ = 'v2';                         // cambia la firma de todas: la próxima pasada las vuelve a nombrar
var MOM_FUNCION_ = 'Bandeja · momentos de la conversación';   // FUNC_IA_ (Código.js): así se cuenta su costo en IA_USO
/* Nombres amplios que Juan descartó (27-nov-2026) y los parecidos: nunca nombran un momento. */
var MOM_AMPLIOS_ = /^(urgente|urgencias?|problemas? (de|con el) acceso|acceso|promesas? (vencidas?|abiertas?|pendientes?)|esperan? (tu|su|una) decision|decision(es)? pendientes?|llegan? (hoy|manana|hoy o manana)|llegadas?( de)?( hoy| manana| hoy o manana)?|sin respuesta|alma lo lleva|esperando( a)?( la otra persona| otros| respuesta)?|para ignorar|por ordenar|otros?|varios|general(es)?|consultas?( generales?)?|preguntas?( generales?)?|seguimientos?|pendientes?|resueltos?|informacion|dudas?|mensajes?( nuevos?)?|conversacion(es)?|huespedes?|reservas?|sin nada pendiente)$/;
var MOM_AMPLIO_INICIO_ = /^(escalad[oa]s?|urgente|pendiente)\b/;   // «Escalado sin solución definida», «Escalado, equipo revisando»: el porqué, no qué pasa

function momNorm_(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
/* El nombre válido para un momento, o ''. Concreto: de 2 a 8 palabras, sin números largos, sin correo y sin el nombre de la persona. */
function momNombreOk_(n, persona) {
  var s = String(n == null ? '' : n).replace(/["«»“”]/g, '').replace(/\s+/g, ' ').replace(/[.;:,\s]+$/, '').trim();
  if (s.length < 8 || s.length > 60) return '';
  var pal = s.split(' '); if (pal.length < 2 || pal.length > 8) return '';
  if (/\d{5,}|@|https?:/i.test(s)) return '';
  var k = momNorm_(s); if (MOM_AMPLIOS_.test(k) || MOM_AMPLIO_INICIO_.test(k)) return '';
  /* Sin nombres propios (de la persona o del equipo): una palabra con mayúscula después de la primera es un nombre
     («Avisar a Juan Francisco sobre urgencia», primera pasada del 27-nov). */
  if (pal.slice(1).some(function (w) { return /^[A-ZÁÉÍÓÚÑ][a-záéíóúñü]/.test(w); })) return '';
  var nom = momNorm_(String(persona || '').split(/\s+/)[0]);
  if (nom.length >= 3 && (' ' + k + ' ').indexOf(' ' + nom + ' ') >= 0) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
}
/* Lo que cambia cuando la conversación cambia (si es igual, no se vuelve a preguntar). */
function momFirma_(p) {
  var d = p.decision ? String(p.decision.id || 'd') + (p.decision.enviada ? 'e' : '') : '';
  return [MOM_FIRMA_V_, p.ultimo_ts || '', p.estado || '', p.sin || 0, d, (p.convs || []).map(function (c) { return c.promesa || ''; }).join('')].join('|').slice(0, 200);
}
function momMs_(v) { var n = v instanceof Date ? v.getTime() : Date.parse(v || ''); return isNaN(n) ? 0 : n; }
function momEnVentana_(p, ahora) { return p.estado === 'nuevo' || (ahora - momMs_(p.ultimo_ts)) < MOM_VENTANA_H_ * 3600000; }
/* Las señales fijas de hoy, como pistas para la IA (ya no nombran el grupo). */
function momSenales_(p) {
  var s = [];
  if (p.decision && !p.decision.enviada) s.push('decisión del equipo abierta' + (p.decision.motivo ? ' (' + String(p.decision.motivo).slice(0, 90) + ')' : ''));
  if (p.decision && /rojo|escal|urgen|emergen/i.test(String(p.decision.origen || '') + ' ' + String(p.decision.motivo || ''))) s.push('Alma lo escaló');
  (p.convs || []).forEach(function (c) { if (c.promesa === 'vencida') s.push('promesa vencida'); else if (c.promesa) s.push('promesa ' + c.promesa); });
  if (p.reserva && p.reserva.checkin) s.push('llega ' + p.reserva.checkin + (p.reserva.checkout ? ', sale ' + p.reserva.checkout : ''));
  if (p.estado === 'nuevo' && p.minutos > 15) s.push('sin respuesta hace ' + (p.minutos < 120 ? p.minutos + ' min' : Math.round(p.minutos / 60) + ' h'));
  if (p.por_alma) s.push('Alma respondió');
  if (p.estado === 'resuelto') s.push('resuelto');
  if (p.estado === 'pospuesto') s.push('pospuesto');
  return s.filter(function (x, i) { return s.indexOf(x) === i; });
}
function momLinea_(p, i) {
  var quien = p.ultimo_de === 'guest' ? 'la persona' : p.por_alma ? 'Alma' : 'el equipo';
  return i + ' | ' + (p.ultimo_canal || '') + ' | ' + (p.carpeta || '') + ' | ' + (p.estado || '') + ' | señales: ' + (momSenales_(p).join('; ') || 'ninguna') +
    ' | último (' + quien + '): «' + String(p.texto || '').replace(/\s+/g, ' ').slice(0, 180) + '»' + (p.razon ? ' | ' + p.razon : '');
}
/* La respuesta de la IA → [{ i, momento, necesita, urgencia }] (o [] si no se entiende). */
function momLeerRespuesta_(t) {
  var m = String(t || '').match(/\[[\s\S]*\]/); if (!m) return [];
  var a = []; try { a = JSON.parse(m[0]); } catch (e) { return []; }
  return (Array.isArray(a) ? a : []).filter(function (x) { return x && x.i != null; }).map(function (x) {
    var o = { i: Number(x.i), momento: String(x.momento || ''), necesita: x.necesita === true || x.necesita === 'si' || x.necesita === 'sí', urgencia: Math.max(1, Math.min(3, Number(x.urgencia) || 2)) };
    if (x.resumen) o.resumen = String(x.resumen);
    return o;
  });
}
function momPreguntar_(personas, existentes) {
  var lineas = personas.map(function (p, i) { return momLinea_(p, i + 1); });
  USO_DET_ = 'momentos'; USO_REF_ = '';
  var r = '', res = momResumenOn_();
  try {
    r = claude_(CFG.MODELO_CLASIFICADOR, res ? 3000 : 1800, JSON.stringify({
      rol: 'Ordenas la bandeja de Spacio AM (apartamentos de estancia corta) por lo que está pasando en cada conversación.',
      tarea: 'Para cada conversación numerada, di su momento: qué está pasando, en 2 a 6 palabras concretas, y si necesita algo de alguien del equipo.',
      contexto: 'Momentos que ya existen hoy (si el caso es el mismo, usa el mismo nombre exacto): ' + (existentes.length ? existentes.join(' · ') : 'ninguno') + '.',
      pasos: ['Lee el último mensaje, las señales y la razón de cada conversación.', 'Si dos conversaciones son el mismo caso, ponles el mismo momento.', 'Decide si necesita algo de alguien del equipo (una respuesta, una decisión, ir al apartamento) y qué tan urgente es.'],
      restricciones: ['Nombres concretos, como «El código de la puerta no abre», «Pide factura de noviembre», «Quiere salir más tarde», «Pregunta por estacionamiento», «Reembolso de limpieza sin confirmar».',
        'Nunca nombres amplios: Urgente, Problema de acceso, Promesa vencida, Espera tu decisión, Llega hoy o mañana, Sin respuesta, Alma lo lleva, Consulta, Seguimiento, Otros.',
        'Sin nombres de personas (ni de la persona ni del equipo), teléfonos, correos ni códigos de reserva en el momento.',
        'Di qué pasa, no en qué estado está: nunca «Escalado…» ni «Pendiente…».',
        'necesita = false si nadie tiene que hacer nada: llega sin pedir nada, Alma ya lo respondió y no falta nada, está resuelto o solo agradece.',
        'urgencia: 1 = ahora (alguien no puede entrar, algo roto, está esperando en la puerta); 2 = hoy; 3 = puede esperar.'].concat(res ? ['resumen: una frase de hasta 12 palabras sobre qué quiere la persona y en qué quedó, con tus palabras. Sin números (ni escritos en letras), claves, códigos, nombres de red, nombres propios, enlaces ni comillas. Si no se puede sin eso, déjalo vacío.'] : []),
      formato_de_respuesta: 'Solo un arreglo JSON: [{"i":1,"momento":"…","necesita":true,"urgencia":2' + (res ? ',"resumen":"…"' : '') + '}, …], uno por conversación.'
    }), lineas.join('\n'), 0) || '';
  } catch (e) { console.error('momPreguntar_: ' + e); }
  finally { USO_DET_ = ''; }
  return momLeerRespuesta_(r);
}
/* Lo que se guarda de una conversación: el nombre de la IA (si sirve) o el de antes. Las señales ayudan, no mandan: una
   decisión abierta o una prioridad 1 (promesa vencida, llegada sin respuesta) dicen que necesita algo, pero la urgencia la
   da la IA; solo lo que Alma escaló como urgente va a urgencia 1 (primera pasada del 27-nov: «Confirma horario del
   gimnasio» salía urgente por una promesa vencida). */
/* La frase nueva si pasa la revisión y no copia a la persona; la de antes solo si la conversación no siguió. De lo personal no se guarda. */
function momResumenDe_(p, r, previo) {
  if (p.personal || !momResumenOn_()) return '';
  var s = hojitaResumenOk_(r && r.resumen);
  if (s && hojitaCopia_(s, [p.texto].concat((p.convs || []).map(function (c) { return c.ultimo_texto; })))) s = '';
  return s || (previo && momFirmaTs_(previo.firma) === String(p.ultimo_ts || '') ? previo.resumen || '' : '');
}
function momUrgente_(p) { return p.razon === 'Urgente'; }
function momDecidir_(p, r, previo) {
  var n = momNombreOk_(r && r.momento, p.nombre) || momNombreOk_(previo && previo.momento, p.nombre);
  var fuerte = !!(p.decision && !p.decision.enviada) || p.prioridad === 1;
  var necesita = !!(r && r.necesita) || fuerte;
  if (p.estado === 'resuelto' && !(p.decision && !p.decision.enviada)) necesita = false;
  var urg = necesita ? Math.max(1, Math.min(3, Number(r && r.urgencia) || 2)) : 4;
  if (necesita && momUrgente_(p)) urg = 1;
  return { momento: n, necesita: necesita, urgencia: urg };
}
/* Lo guardado, al día con lo que pasó después de la pasada (sin IA): resuelto ya no necesita nada; lo urgente nuevo sube. */
function momAjustar_(p, m) {
  var x = { n: m.momento, necesita: !!m.necesita, urg: Number(m.urgencia) || 4, ia: true };
  if (p.estado === 'resuelto' && !(p.decision && !p.decision.enviada)) { x.necesita = false; x.urg = 4; }
  if (p.estado === 'nuevo' && momUrgente_(p)) { x.necesita = true; x.urg = 1; }
  if (x.necesita && x.urg > 3) x.urg = 3;
  return x;
}
/* Sin momento todavía: «Por ordenar» si necesita algo (la urgencia de las señales de siempre) o «Sin nada pendiente». */
function momProvisional_(p) {
  var nec = p.estado === 'nuevo';
  return { n: nec ? MOM_POR_ORDENAR_ : MOM_SIN_PENDIENTE_, necesita: nec, urg: nec ? (momUrgente_(p) ? 1 : p.prioridad <= 2 ? 2 : 3) : 4, ia: false };
}
/* El orden de la bandeja por momentos (el único lugar). personas: con p.momento. Devuelve los grupos en orden:
   [{ n, necesita, urg, ult, personas: [ids en orden] }]. Lo que necesita algo arriba (urgencia y luego lo más nuevo),
   «Por ordenar» después, luego lo que no necesita nada (lo más nuevo primero) y al último «Sin nada pendiente». */
function momAgrupar_(personas) {
  var g = {}, L = [];
  (personas || []).forEach(function (p) {
    var m = p.momento || momProvisional_(p), k = m.n + '|' + (m.necesita ? 1 : 0);
    var x = g[k]; if (!x) { x = g[k] = { n: m.n, necesita: !!m.necesita, urg: m.urg, ult: 0, lista: [] }; L.push(x); }
    x.urg = Math.min(x.urg, m.urg); x.ult = Math.max(x.ult, momMs_(p.ultimo_ts)); x.lista.push({ id: p.id, urg: m.urg, t: momMs_(p.ultimo_ts) });
  });
  var rango = function (x) { return x.necesita ? (x.n === MOM_POR_ORDENAR_ ? 1 : 0) : (x.n === MOM_SIN_PENDIENTE_ ? 3 : 2); };
  L.sort(function (a, b) { return rango(a) - rango(b) || (rango(a) === 0 ? a.urg - b.urg : 0) || b.ult - a.ult; });
  return L.map(function (x) {
    x.lista.sort(function (a, b) { return a.urg - b.urg || b.t - a.t; });
    return { n: x.n, necesita: x.necesita, urg: x.urg, ult: x.ult ? new Date(x.ult).toISOString() : '', personas: x.lista.map(function (y) { return y.id; }) };
  });
}

/* ── La hoja ALMA_MOMENTOS: una fila por persona (la pasada la reescribe entera; nadie más escribe en ella). ── */
function momHoja_() { return hojaCrear_('ALMA_MOMENTOS', MOM_CAB_); }
function momFilasDe_(v) {
  var out = {};
  (v || []).forEach(function (r) {
    var id = String(r[0] || ''); if (!id) return;
    var convs = []; try { convs = JSON.parse(String(r[1] || '[]')) || []; } catch (e) {}
    out[id] = { persona: id, convs: convs, firma: String(r[2] || ''), momento: String(r[3] || ''), necesita: r[4] === true || String(r[4]) === 'true', urgencia: Number(r[5]) || 4, ts: Number(r[6]) || momMs_(r[6]), resumen: String(r[7] || '') };
  });
  return out;
}
function momFilasLeer_() {
  var sh = momHoja_(), n = sh.getLastRow(); if (n < 2) return {};
  return momFilasDe_(sh.getRange(2, 1, n - 1, MOM_CAB_.length).getValues());
}
function momFilasGuardar_(filas, ahora) {
  var sh = momHoja_(), viejo = ahora - MOM_GUARDA_D_ * 86400000;
  var v = Object.keys(filas).map(function (k) { return filas[k]; }).filter(function (f) { return f.ts >= viejo; })
    .map(function (f) { return [f.persona, JSON.stringify(f.convs || []).slice(0, 2000), f.firma, celdaTexto_(f.momento), f.necesita ? 'true' : 'false', f.urgencia, f.ts, celdaTexto_(f.resumen || '')]; });
  if (sh.getRange(1, MOM_CAB_.length).getValue() !== 'resumen') sh.getRange(1, MOM_CAB_.length).setValue('resumen');   // la hoja de antes no tenía la columna
  var n = sh.getLastRow(); if (n >= 2) sh.getRange(2, 1, n - 1, MOM_CAB_.length).clearContent();
  if (v.length) sh.getRange(2, 1, v.length, MOM_CAB_.length).setValues(celdaSegura_(v, true));
  try { CacheService.getScriptCache().remove(MOM_CACHE_); } catch (e) {}
}
/* Lo guardado, con caché de 5 min (la bandeja lo lee en cada apertura). */
function momentosLeer_() {
  var c = null; try { c = CacheService.getScriptCache(); var h = c.get(MOM_CACHE_); if (h) return JSON.parse(h); } catch (e) {}
  var f = {}; try { f = momFilasLeer_(); } catch (e) { console.error('momentosLeer_: ' + e); }
  Object.keys(f).forEach(function (k) { delete f[k].resumen; });   // la frase no va a la caché: la bandeja no la usa
  try { var t = JSON.stringify(f); if (c && t.length < 95000) c.put(MOM_CACHE_, t, 300); } catch (e) {}
  return f;
}
/* A cada persona de la bandeja, su momento (el más urgente de sus conversaciones). Devuelve el orden de los grupos. Sin IA. */
function momentosPoner_(personas, filas) {
  filas = filas || momentosLeer_();
  var porConv = {}; Object.keys(filas).forEach(function (k) { var f = filas[k]; (f.convs || []).forEach(function (c) { var y = porConv[c]; if (!y || f.ts > y.ts) porConv[c] = f; }); });
  (personas || []).forEach(function (p) {
    /* Lo guardado pasa otra vez por momNombreOk_: un nombre que las reglas de hoy rechazan no se muestra (va a «Por ordenar»). */
    var cand = [filas[p.id]].concat((p.convs || []).map(function (c) { return porConv[c.conv_id]; })).filter(function (f) { return f && f.momento && momNombreOk_(f.momento, p.nombre); });
    cand.sort(function (a, b) { return (b.necesita ? 1 : 0) - (a.necesita ? 1 : 0) || a.urgencia - b.urgencia || b.ts - a.ts; });
    p.momento = cand.length ? momAjustar_(p, cand[0]) : momProvisional_(p);
  });
  return momAgrupar_(personas);
}

/* ── La pasada de cada hora (aprender → momentosPasada_). o: { forzar (fuera de horario), ahora } ── */
function momDia_(ahora) { return Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM-dd'); }
function momCuenta_(dia) { var x = null; try { x = JSON.parse(PropertiesService.getScriptProperties().getProperty('MOM_CUENTA') || 'null'); } catch (e) {} return x && x.dia === dia ? x : { dia: dia, llamadas: 0, pasadas: 0, nombradas: 0 }; }
function momentosPasada_(o) {
  o = o || {}; var ahora = o.ahora || Date.now(), dia = momDia_(ahora), h = +Utilities.formatDate(new Date(ahora), CFG.TZ, 'H');
  if (!o.forzar && (h < MOM_HORAS_[0] || h >= MOM_HORAS_[1])) return { ok: true, salto: 'fuera del horario de operación' };
  var cuenta = momCuenta_(dia);
  if (cuenta.llamadas >= MOM_TOPE_DIA_) return { ok: true, salto: 'tope del día (' + MOM_TOPE_DIA_ + ' llamadas)', llamadas_hoy: cuenta.llamadas };
  var cache = CacheService.getScriptCache(); if (cache.get('mom_corre')) return { ok: true, salto: 'otra pasada está corriendo' };
  cache.put('mom_corre', '1', 600);
  try {
    var personas = (bandejaPersonas_({ principal: true, nombre: 'Alma' }).personas) || [];
    var filas = momFilasLeer_();
    var vivas = personas.filter(function (p) { return momEnVentana_(p, ahora); }).slice(0, 80);
    var cambiaron = vivas.filter(function (p) { var f = filas[p.id]; return !f || f.firma !== momFirma_(p); }).slice(0, MOM_LOTE_);
    var out = { ok: true, revisadas: vivas.length, cambiaron: cambiaron.length, nombradas: 0, llamadas: 0 };
    if (cambiaron.length) {
      var existentes = []; Object.keys(filas).forEach(function (k) { var f = filas[k]; if (f.momento && ahora - f.ts < MOM_VENTANA_H_ * 3600000 && existentes.indexOf(f.momento) < 0) existentes.push(f.momento); });
      var resp = momPreguntar_(cambiaron, existentes.slice(0, 40));
      out.llamadas = 1; cuenta.llamadas++;
      cambiaron.forEach(function (p, i) {
        var r = resp.filter(function (x) { return x.i === i + 1; })[0]; if (!r) return;   // sin respuesta: se vuelve a intentar la próxima hora
        var d = momDecidir_(p, r, filas[p.id]);
        filas[p.id] = { persona: p.id, convs: (p.convs || []).map(function (c) { return c.conv_id; }), firma: momFirma_(p), momento: d.momento, necesita: d.necesita, urgencia: d.urgencia, ts: ahora, resumen: momResumenDe_(p, r, filas[p.id]) };
        if (d.momento) out.nombradas++;
      });
    }
    /* Las que no cambiaron siguen vivas (su ts se refresca para no salir de la hoja mientras la persona siga en la bandeja). */
    vivas.forEach(function (p) { var f = filas[p.id]; if (f && f.firma === momFirma_(p)) f.ts = Math.max(f.ts, ahora - 3600000); });
    momFilasGuardar_(filas, ahora);
    cuenta.pasadas++; cuenta.nombradas += out.nombradas;
    var P = PropertiesService.getScriptProperties();
    P.setProperty('MOM_CUENTA', JSON.stringify(cuenta));
    P.setProperty('MOM_ULTIMA', JSON.stringify({ ts: new Date(ahora).toISOString(), revisadas: out.revisadas, cambiaron: out.cambiaron, nombradas: out.nombradas, llamadas: out.llamadas }));
    out.llamadas_hoy = cuenta.llamadas;
    return out;
  } finally { cache.remove('mom_corre'); }
}

/* ── Lo relevante para el abanico del doble toque (T3, R-A): las urgentes y la que espera tu decisión cerca de la roca;
   más afuera, los temas que tocaste hoy y otras personas que necesitan algo. Pura (se prueba en .github/momentos.js).
   personas: de la bandeja, con momento · temas: del chat (chatTemasDe_) · hoyMs: el inicio de hoy. Máximo 7. ── */
function momRelevantes_(personas, temas, hoyMs) {
  var cerca = [], lejos = [], usados = {};
  var ini = function (n) { return String(n || '?').replace(/[^\p{L} ]/gu, '').split(' ').filter(Boolean).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase() || '·'; };
  var pers = function (p, anillo) {
    usados[p.id] = 1;
    var m = p.momento || momProvisional_(p), dec = !!(p.decision && !p.decision.enviada);
    return { tipo: 'persona', id: p.id, nombre: String(p.nombre || '').split(/\s+/)[0].slice(0, 16), ini: ini(p.nombre), foto: /^https:/.test(p.foto || p.foto_contacto || '') ? (p.foto || p.foto_contacto) : '',
      canal: p.ultimo_canal || '', esfera: p.esfera || '', momento: m.ia ? m.n : (dec ? 'Tu decisión' : m.urg === 1 ? 'Urgente' : 'Por ordenar'), rojo: m.necesita && m.urg === 1, decision: dec, anillo: anillo, ts: p.ultimo_ts || '' };
  };
  var L = (personas || []).filter(function (p) { return p.momento && p.momento.necesita; });
  L.filter(function (p) { return p.momento.urg === 1; }).slice(0, 3).forEach(function (p) { cerca.push(pers(p, 1)); });
  if (cerca.length < 3) { var d = L.filter(function (p) { return !usados[p.id] && p.decision && !p.decision.enviada; })[0]; if (d) cerca.push(pers(d, 1)); }
  (temas || []).filter(function (t) { return momMs_(t.ult) >= hoyMs; }).sort(function (a, b) { return momMs_(b.ult) - momMs_(a.ult); }).slice(0, 2).forEach(function (t) {
    lejos.push({ tipo: 'tema', id: t.id, nombre: String(t.nombre || '').slice(0, 28), esfera: t.esfera || 'Propósito', momento: 'Tocaste', ts: t.ult, n: t.n, anillo: 2 });
  });
  L.filter(function (p) { return !usados[p.id]; }).forEach(function (p) { if (cerca.length + lejos.length < 7) lejos.push(pers(p, 2)); });
  return cerca.concat(lejos).slice(0, 7);
}

/* ── Robot de solo lectura: momentos_hoy { pasar? } (pasar corre la pasada ya: no manda nada, cuenta para el tope). ── */
function momCostoHoy_(dia) {
  var out = { usd: 0, llamadas: 0, input: 0, output: 0 };
  try {
    var sh = ssAlma_().getSheetByName('IA_USO'), n = sh ? sh.getLastRow() : 0; if (n < 2) return out;
    sh.getRange(Math.max(2, n - 799), 1, Math.min(n - 1, 800), 11).getValues().forEach(function (v) {
      if (String(v[2]) !== MOM_FUNCION_ || momDia_(momMs_(v[0])) !== dia) return;
      out.llamadas++; out.usd += Number(v[10]) || 0; out.input += Number(v[6]) || 0; out.output += Number(v[7]) || 0;
    });
  } catch (e) { console.error('momCostoHoy_: ' + e); }
  out.usd = Math.round(out.usd * 10000) / 10000;
  return out;
}
function momentosHoyRobot_(b) {
  b = b || {};
  var pasada = null; if (b.pasar) { try { pasada = momentosPasada_({ forzar: true }); } catch (e) { pasada = { ok: false, error: String(e && e.message || e) }; } }
  var personas = [], orden = [];
  try { var r = bandejaPersonas_({ principal: true, nombre: 'Alma' }); personas = r.personas || []; orden = r.momentos || []; } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
  var dia = momDia_(Date.now()), cuenta = momCuenta_(dia), ult = null; try { ult = JSON.parse(PropertiesService.getScriptProperties().getProperty('MOM_ULTIMA') || 'null'); } catch (e) {}
  return { ok: true, dia: dia, pasada: pasada, ultima_pasada: ult, llamadas_hoy: cuenta.llamadas, tope_dia: MOM_TOPE_DIA_, horario: MOM_HORAS_[0] + ':00 a ' + MOM_HORAS_[1] + ':00 (Guatemala)',
    costo_hoy: momCostoHoy_(dia), personas: personas.length,
    momentos: orden.map(function (g) { return { momento: g.n, personas: g.personas.length, necesita: g.necesita, urgencia: g.urg }; }) };
}

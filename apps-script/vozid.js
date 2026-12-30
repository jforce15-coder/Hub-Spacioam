/* ═══ VOICE ID: LO QUE ACTÚA, SOLO CON LA VOZ DE JUAN (22-dic-2026, #2011) ═══════════════════════════════════════════════
   Idea de OpenUltron (github.com/codeWithNitish01/OpenUltron, Apache 2.0), escrita de nuevo. Juan eligió para qué sirve:
   «Solo para lo que actúa: enviar, pagar, abrir puertas». Alma sigue platicando con quien sea.
   Decisión 151 (docs/decisiones/151-voice-id-solo-para-lo-que-actua.md).
   · La huella de voz vive solo en el aparato de Juan (alma-app VozID.swift): nunca llega aquí. La app manda el veredicto de
     cada frase que dice en la llamada (acción vozId): tuya · dudosa · otra (y «borrada» si borra su huella).
   · Aquí se guarda el último veredicto del principal (caché, VOZID_VIGENCIA_MS_). En un turno de voz (llamada, Modo calle o
     lo que la voz dejó en segundo plano), las herramientas que envían, pagan o dan el código de una puerta se frenan si el
     último veredicto es «otra». Lo frena el código, no la IA: lo que tiene borrador queda como borrador (se confirma
     escribiéndolo en el chat) y lo demás no se hace (Alma pide que se lo pidan por escrito).
   · Sin huella, sin veredicto reciente, «tuya», «dudosa» o algo aprobado en el Centro de mando: todo sigue como antes (nunca
     frena por falta de dato). Lo escrito en el chat no pasa por aquí: escribir ya es la confirmación.
   · «cortada» (Juan, 24-dic-2026): la frase se oyó cortada. Lo que actúa espera a que la repita y Alma lo pide como una
     persona; si fue larga, dice en qué se quedó y pide solo la última parte (vozIdRepite_). Una frase clara después lo quita.
   Check con dobles: .github/voz-id.js */

var VOZID_VIGENCIA_MS_ = 2 * 60 * 1000;   // un veredicto vale 2 min (la app manda uno nuevo al cambiar o cada 20 s)
var VOZID_VIGENCIA_FONDO_MS_ = 10 * 60 * 1000;   // lo que la voz dejó en segundo plano corre más tarde: el «otra» de cuando se pidió sigue valiendo
var VOZID_ESPERA_MS_ = 1500;   // en la llamada, si el último veredicto es viejo, se espera una vez el de la frase que pidió la acción
var VOZID_FONDO_VOZ_ = false;   // el segundo plano viene de la llamada (voz.js, retomar.js); la cola de la IA y lo de la app, no
var VOZID_TURNO_ = null;   // { ts, reg }: lo que se había oído al empezar este turno de la llamada (vozIdTurno_)
var VOZID_SIN_ACTUAR_ = false;   // el porqué mientras una herramienta frenada corre como borrador: envioDirecto_ no sale y envioFreno_ deja el borrador
var VOZID_ESTADOS_ = { tuya: 1, dudosa: 1, otra: 1, cortada: 1 };
/* Las herramientas que actúan. Con «si» tienen borrador: frenan salvo que pidan solo el borrador (borrador: true), porque
   la orden de Juan sale directa sin confirmado (enviodirecto.js); al frenar corren con VOZID_SIN_ACTUAR_ y queda el borrador.
   dar_acceso_mi_ayudante solo actúa con aplicar. Las demás, siempre. Una herramienta nueva que envía, paga o da un código se
   agrega aquí (el check lo pide). */
var VOZID_ACTUAN_ = {
  enviar_a_huesped: 'si', escribir_a_equipo: 'si', responder_correo: 'si', dar_acceso_mi_ayudante: 'si',
  enviar_correo: 1, encargar_conversacion: 1, mensaje_personal: 1, programar_mensaje: 1,   // enviar
  avisar_aterrizaje: 1, cerrar_encargo: 1, grow_agendar_visita: 1, agendar_en_epi: 1,      // también le escriben a alguien
  oferta_enviar: 1,                                                                       // una Oferta aprobada le escribe al huésped y al equipo (oferta.js)
  pago_enlace: 1,                                                                         // pagar
  codigo_acceso: 1                                                                        // abrir puertas
};
var VOZID_CANALES_ = { llamada: 1 };   // el Modo calle todavía no manda veredictos (su rebanada sigue): ahí no frena
var VOZID_NO_ES_ = 'la voz que lo pidió no parece la de Juan (Voice ID)';
var VOZID_CORTADA_ = 'lo que pidió se oyó cortado';
var VOZID_LARGO_S_ = 12, VOZID_LARGO_TXT_ = 160;   // desde aquí lo dicho es largo: se pide solo la última parte

function vozIdClave_(email) { return 'vozid_' + String(email || '').toLowerCase().replace(/[^a-z0-9@._-]/g, '').slice(0, 120); }

/* La app (solo el principal, con su sesión) manda el veredicto de su última frase. Nunca la huella ni el audio. */
function vozIdGuardar_(ses, body) {
  if (!ses) return { ok: false, error: 'session' };
  var adm = vozWebAdmin_(ses);
  if (!adm) return { ok: false, error: 'usuario' };
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal.', codigo: 'no_principal' };
  var v = vozIdLimpio_(body && body.voz, Date.now());
  if (!v) return { ok: false, error: 'veredicto' };
  var c = CacheService.getScriptCache(), k = vozIdClave_(adm.email);
  if (v.estado === 'borrada') { c.remove(k); c.remove(k + '_otra'); return { ok: true, borrada: true }; }
  if (v.estado === 'otra') c.put(k + '_otra', JSON.stringify(v), 600);   // el segundo plano mira el último «otra» aunque después hable Juan, o aunque llegue tarde
  /* Un reintento viejo no pisa uno nuevo: manda el orden de la app (su hora al juzgar). */
  try { var antes = JSON.parse(c.get(k) || 'null'); if (antes && v.orden && antes.orden && v.orden < antes.orden) return { ok: true, viejo: true }; } catch (e) {}
  c.put(k, JSON.stringify(v), 600);
  return { ok: true, estado: v.estado };
}

/* Pura. Lo que llega de la app → { estado, distancia, semitonos, ts } o null si no sirve. */
function vozIdLimpio_(voz, ahoraMs) {
  if (!voz || typeof voz !== 'object') return null;
  var e = String(voz.estado || '');
  if (e === 'borrada') return { estado: 'borrada', ts: ahoraMs };
  if (!VOZID_ESTADOS_[e]) return null;
  var num = function (x, max) { var n = Number(x); return isFinite(n) && n >= 0 && n <= max ? Math.round(n * 100) / 100 : null; };
  var orden = Number(voz.orden); orden = isFinite(orden) && orden > 0 ? Math.floor(orden) : 0;
  var r = { estado: e, distancia: num(voz.distancia, 100), semitonos: num(voz.semitonos, 48), orden: orden, ts: ahoraMs };
  if (e === 'cortada') r.dicho = num(voz.dicho, 3600);   // cuántos segundos duró
  return r;
}

/* Pura. ¿Frena? (nombre de la herramienta, su entrada, el canal, si viene de la voz en segundo plano, el último veredicto,
   ahora) → '' o el porqué. */
function vozIdDecide_(nombre, inp, canal, fondo, reg, ahoraMs) {
  var tipo = VOZID_ACTUAN_[nombre];
  if (!tipo) return '';
  if (nombre === 'dar_acceso_mi_ayudante' && !(inp && inp.aplicar === true)) return '';   // sin aplicar solo dice qué haría
  if (tipo === 'si' && inp && inp.borrador === true && inp.confirmado !== true) return '';   // pide solo el borrador: no actúa
  if (!fondo && !VOZID_CANALES_[String(canal || '')]) return '';   // lo escrito ya es la confirmación
  if (!reg || (reg.estado !== 'otra' && reg.estado !== 'cortada')) return '';
  var t = Number(reg.ts) || 0;
  if (!(t > 0) || ahoraMs - t > (fondo ? VOZID_VIGENCIA_FONDO_MS_ : VOZID_VIGENCIA_MS_) || t - ahoraMs > 5000) return '';   // viejo (o del futuro): no frena
  return reg.estado === 'otra' ? VOZID_NO_ES_ : VOZID_CORTADA_;
}

/* El último veredicto del principal (de la caché), o null. En un turno de la llamada, el de la frase que lo pidió: lo que se oiga
   mientras Alma trabaja no lo cambia (salvo «otra», que siempre cuida). */
function vozIdUltimo_(adm) {
  if (!adm || !adm.email) return null;
  var r = null; try { var t = CacheService.getScriptCache().get(vozIdClave_(adm.email)); r = t ? JSON.parse(t) : null; } catch (e) { return null; }
  if (!VOZID_TURNO_ || !r || r.estado === 'otra') return r;
  var fin = VOZID_TURNO_.ts + VOZID_ESPERA_MS_;   // «cortada» que llega tarde pero se oyó antes (su orden es la hora de la app) sí cuenta
  return r.ts > fin && !(r.estado === 'cortada' && r.orden && r.orden <= fin) ? VOZID_TURNO_.reg : r;
}
/* Al empezar un turno (opAgente_, agente.js): en la llamada anota lo oído hasta ahora; en otro canal lo quita. */
function vozIdTurno_(adm, canal) {
  VOZID_TURNO_ = null;
  if (VOZID_CANALES_[canal] && adm && esAdminPrincipal_(adm)) VOZID_TURNO_ = { reg: vozIdUltimo_(adm), ts: Date.now() };
}
/* El último «otra» (aunque después haya hablado Juan): lo que la llamada dejó en segundo plano corre más tarde y pudo
   pedirlo otra persona antes de que Juan volviera a hablar. Lo seguro: si hubo un «otra» en esos 10 min, queda el borrador. */
function vozIdUltimaOtra_(adm) {
  if (!adm || !adm.email) return null;
  try { var t = CacheService.getScriptCache().get(vozIdClave_(adm.email) + '_otra'); return t ? JSON.parse(t) : null; } catch (e) { return null; }
}
/* ¿Lo último se oyó cortado? Lo que la llamada deja en segundo plano lo anota (vozSecEncolar_, vozSeguirGuardar_): corre más tarde. */
function vozIdCortada_(adm) {
  var r = adm && esAdminPrincipal_(adm) ? vozIdUltimo_(adm) : null;
  return !!r && r.estado === 'cortada' && Date.now() - (Number(r.ts) || 0) <= VOZID_VIGENCIA_MS_;
}
/* El veredicto con que se mira lo del segundo plano: un «otra» reciente; si no, que se oyera cortado. */
function vozIdRegFondo_(adm) {
  var o = vozIdUltimaOtra_(adm);
  if (o && Date.now() - (Number(o.ts) || 0) <= VOZID_VIGENCIA_FONDO_MS_) return o;
  return VOZID_FONDO_VOZ_ === 'cortada' ? { estado: 'cortada', ts: Date.now() } : null;   // no lo último que se oyó: lo pedido bien sale aunque después se corte
}
/* La marca que lleva lo que sigue más tarde (ia.js): false (no vino de la voz), true o 'cortada'. */
function vozIdMarca_(adm, canal) { return VOZID_FONDO_VOZ_ || (VOZID_CANALES_[canal] ? (vozIdCortada_(adm) ? 'cortada' : true) : false); }
/* En la llamada, la herramienta puede llegar antes que el veredicto de la frase que la pidió: si el último (que no frena)
   tiene más de 4 s, o se oyó cortado (quizá ya lo repitió), se espera una vez VOZID_ESPERA_MS_ y se vuelve a leer. Solo si hay veredictos (la huella existe). */
function vozIdUltimoEnLlamada_(adm) {
  var reg = vozIdUltimo_(adm);
  if (!reg || reg.estado === 'otra' || (reg.estado !== 'cortada' && Date.now() - (Number(reg.ts) || 0) <= 4000)) return reg;
  try { Utilities.sleep(VOZID_ESPERA_MS_); } catch (e) { return reg; }
  return vozIdUltimo_(adm) || reg;
}

/* En agEjecutar_, antes de todo (también antes de la ventana para deshacer): null (sigue como siempre) o lo que contesta la
   herramienta. Las que tienen borrador (VOZID_ACTUAN_ «si») corren sin confirmado ni aplicar: queda el borrador y Juan lo
   confirma escribiéndolo en el chat. Las demás no se hacen y Alma pide que lo escriba. */
function vozIdFreno_(adm, nombre, inp, ctx) {
  if (!VOZID_ACTUAN_[nombre]) return null;
  if (typeof CONSULTA_APROBADA_ !== 'undefined' && CONSULTA_APROBADA_) return null;   // aprobada en el Centro de mando: tocó él
  if (typeof ENVIO_ESPERA_ACTIVA_ !== 'undefined' && ENVIO_ESPERA_ACTIVA_) return null;   // ya pasó el freno al pedirse; ahora solo sale
  if (!adm || !esAdminPrincipal_(adm)) return null;   // la huella es la de Juan
  var canal = typeof AGENTE_CANAL_ === 'undefined' ? '' : AGENTE_CANAL_;
  var fondo = VOZID_FONDO_VOZ_ && ((typeof ENVIO_FONDO_ !== 'undefined' && !!ENVIO_FONDO_) || (typeof ENVIO_TARDE_ !== 'undefined' && !!ENVIO_TARDE_));   // solo lo que dejó la llamada
  if (!fondo && !VOZID_CANALES_[String(canal || '')]) return null;   // lo escrito: ni se lee la caché
  var reg = fondo ? vozIdRegFondo_(adm) : vozIdUltimoEnLlamada_(adm), por = vozIdDecide_(nombre, inp, canal, fondo, reg, Date.now());
  if (!por) return null;
  try { console.log('vozid: frenó ' + nombre + ' (' + canal + (fondo ? ', segundo plano' : '') + ')'); } catch (e) {}
  var corta = por === VOZID_CORTADA_, id = corta ? 'cortada' : 'otra';
  if (corta && !fondo) return { ok: false, falta_confirmar: true, voz_id: id, error: vozIdRepite_(adm, nombre, inp, reg) };   // está ahí: que lo repita
  if (VOZID_ACTUAN_[nombre] === 'si') {
    var sin = vozIdSinActuar_(inp), r;
    VOZID_SIN_ACTUAR_ = por;
    try { r = agEjecutar_(adm, nombre, sin, ctx); } finally { VOZID_SIN_ACTUAR_ = false; }
    if (!r || typeof r !== 'object') r = { ok: false };
    r.voz_id = id;
    r.nota = vozIdTexto_(por, nombre, true);   // reemplaza la nota de siempre («¿Lo envío?»): por voz no se vuelve a intentar
    return r;
  }
  return { ok: false, falta_confirmar: true, voz_id: id, error: vozIdTexto_(por, nombre, false) };
}

/* Pura. La misma entrada sin lo que la hace actuar (confirmado y aplicar en false). */
function vozIdSinActuar_(inp) {
  var o = {}, k;
  for (k in (inp || {})) if (Object.prototype.hasOwnProperty.call(inp, k)) o[k] = inp[k];
  o.confirmado = false; o.aplicar = false; o.borrador = true;
  return o;
}

/* En la llamada de ElevenLabs (enviar_confirmado, voz.js), antes de ponerlo en la cola: '' o el texto para la voz. */
function vozIdFrenoLlamada_(adm, pedido) {
  if (!adm || !esAdminPrincipal_(adm)) return '';
  var reg = vozIdUltimoEnLlamada_(adm), por = vozIdDecide_('enviar_correo', {}, 'llamada', false, reg, Date.now());
  return por === VOZID_CORTADA_ ? vozIdRepite_(adm, 'enviar_confirmado', { pedido: pedido }, reg) : por ? vozIdTexto_(por, 'enviar_confirmado', false) : '';
}

/* Una sola frase para todo freno: dice qué no se hizo y el único camino (escribirlo en el chat). */
var VOZID_QUE_ = { pago_enlace: 'el enlace de pago', codigo_acceso: 'el código', dar_acceso_mi_ayudante: 'el acceso', programar_mensaje: 'el mensaje programado' };
function vozIdHizo_(nombre) { return nombre === 'codigo_acceso' ? 'no te lo di' : nombre === 'pago_enlace' ? 'no lo hice' : 'no lo envié'; }
function vozIdTexto_(por, nombre, borrador) {
  var que = VOZID_QUE_[nombre] || 'el mensaje', hizo = vozIdHizo_(nombre);
  if (por === VOZID_CORTADA_) return (borrador ? 'Todavía NO salió; quedó como borrador' : 'NO SE HIZO') + ' (' + por + '). Di solo: «Se me cortó el audio cuando me lo pediste, así que todavía ' +
    hizo + ' (' + que + '). ' + (borrador ? 'Te dejé el borrador para que lo revises' : '¿Me lo repites?') + '». Nunca digas que ya se hizo.';
  return (borrador ? 'Todavía NO salió; quedó como borrador' : 'NO SE HIZO') + ' (' + por + '). Di solo, con calma: «No reconocí tu voz, así que ' +
    hizo + ' (' + que + '). Escríbemelo en el chat». No lo intentes otra vez por voz y nunca digas que ya se hizo.';
}

/* Se oyó cortado y Juan sigue en la llamada: lo que Alma dice y cómo sigue (Juan, 24-dic-2026: «perdona, se me cortó…»; si fue
   larguísimo, «me quedé en que…» y solo la última parte). Siempre dice que todavía no se hizo. A la segunda, da otra salida. */
function vozIdRepite_(adm, nombre, inp, reg) {
  var hizo = vozIdHizo_(nombre), n = 0, k, c = CacheService.getScriptCache(), kr = vozIdClave_(adm.email) + '_rep', otraVez = false;
  for (k in (inp || {})) if (typeof inp[k] === 'string') n = Math.max(n, inp[k].length);
  try { otraVez = !!c.get(kr); c.put(kr, '1', 120); } catch (e) {}
  var largo = n >= VOZID_LARGO_TXT_ || (Number(reg && reg.dicho) || 0) >= VOZID_LARGO_S_;
  var quede = 'Me quedé en que [siempre a quién y qué, en una frase corta, solo con lo que sí entendiste]. ';
  return 'NO SE HIZO (' + VOZID_CORTADA_ + '). Di solo, como una persona: «' +
    (otraVez ? 'Perdona, sigo sin oírte bien y todavía ' + hizo + '. ' + (largo ? quede + '¿Me dices la última parte en una frase completa, o me la escribes en el chat?' : '¿Me lo dices en una frase completa, o me lo escribes en el chat?')
      : 'Perdona, se me cortó el audio y todavía ' + hizo + '. ' + (largo ? quede + '¿Me repites la última parte?' : '¿Me lo repites?')) + '». ' +
    (largo ? 'No le pidas todo otra vez: cuando la diga, júntala con lo que ya tenías y pídelo de nuevo con el texto completo; si corrige a quién o qué, descarta lo anterior. ' : 'Cuando repita a quién y qué, pídelo de nuevo; un «sí» solo no basta. ') +
    'Antes de que lo repita no lo intentes otra vez, y nunca digas que ya se hizo.';
}

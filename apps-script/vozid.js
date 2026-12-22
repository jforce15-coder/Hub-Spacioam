/* ═══ VOICE ID: LO QUE ACTÚA, SOLO CON LA VOZ DE JUAN (22-dic-2026, #2011) ═══════════════════════════════════════════════
   Idea de OpenUltron (github.com/codeWithNitish01/OpenUltron, Apache 2.0), escrita de nuevo. Juan eligió para qué sirve:
   «Solo para lo que actúa: enviar, pagar, abrir puertas». Alma sigue platicando con quien sea.
   Decisión 151 (docs/decisiones/151-voice-id-solo-para-lo-que-actua.md).
   · La huella de voz vive solo en el aparato de Juan (alma-app VozID.swift): nunca llega aquí. La app manda el veredicto de
     cada frase que dice en la llamada (acción vozId): tuya · dudosa · otra (y «borrada» si borra su huella).
   · Aquí se guarda el último veredicto del principal (caché, VOZID_VIGENCIA_MS_). En un turno de voz (llamada, Modo calle o
     lo que la voz dejó en segundo plano), las herramientas que envían, pagan o dan el código de una puerta se frenan si el
     último veredicto es «otra». Lo frena el código, no la IA: lo que tiene borrador queda como borrador (se confirma
     tocando en Pendientes o escribiendo) y lo demás no se hace (Alma pide que se lo pidan por escrito).
   · Sin huella, sin veredicto reciente, «tuya», «dudosa» o algo aprobado en Pendientes: todo sigue como antes (nunca
     frena por falta de dato). Lo escrito en el chat no pasa por aquí: escribir ya es la confirmación.
   Check con dobles: .github/voz-id.js */

var VOZID_VIGENCIA_MS_ = 2 * 60 * 1000;   // un veredicto vale 2 min (la app manda uno nuevo al cambiar o cada 20 s)
var VOZID_ESTADOS_ = { tuya: 1, dudosa: 1, otra: 1 };
/* Las herramientas que actúan. Con «si»: solo frenan cuando de verdad van a hacerlo (confirmado o aplicar); sin borrador,
   siempre. Una herramienta nueva que envía, paga o abre una puerta se agrega aquí (el check lo pide). */
var VOZID_ACTUAN_ = {
  enviar_a_huesped: 'si', escribir_a_equipo: 'si', responder_correo: 'si', dar_acceso_mi_ayudante: 'si',
  enviar_correo: 1, encargar_conversacion: 1, mensaje_personal: 1, programar_mensaje: 1,   // enviar
  avisar_aterrizaje: 1, cerrar_encargo: 1, grow_agendar_visita: 1,                         // también le escriben a alguien
  pago_enlace: 1,                                                                         // pagar
  codigo_acceso: 1                                                                        // abrir puertas
};
var VOZID_CANALES_ = { llamada: 1, calle: 1 };
var VOZID_NO_ES_ = 'la voz que lo pidió no parece la de Juan (Voice ID)';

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
  if (v.estado === 'borrada') { c.remove(k); return { ok: true, borrada: true }; }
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
  return { estado: e, distancia: num(voz.distancia, 100), semitonos: num(voz.semitonos, 48), ts: ahoraMs };
}

/* Pura. ¿Frena? (nombre de la herramienta, su entrada, el canal, si viene de la voz en segundo plano, el último veredicto,
   ahora) → '' o el porqué. */
function vozIdDecide_(nombre, inp, canal, fondo, reg, ahoraMs) {
  var tipo = VOZID_ACTUAN_[nombre];
  if (!tipo) return '';
  if (tipo === 'si' && !(inp && (inp.confirmado === true || inp.aplicar === true))) return '';   // el borrador no actúa
  if (!fondo && !VOZID_CANALES_[String(canal || '')]) return '';   // lo escrito ya es la confirmación
  if (!reg || reg.estado !== 'otra') return '';
  var t = Number(reg.ts) || 0;
  if (!(t > 0) || ahoraMs - t > VOZID_VIGENCIA_MS_ || t - ahoraMs > 5000) return '';   // viejo (o del futuro): no frena
  return VOZID_NO_ES_;
}

/* El último veredicto del principal (de la caché), o null. */
function vozIdUltimo_(adm) {
  if (!adm || !adm.email) return null;
  try { var t = CacheService.getScriptCache().get(vozIdClave_(adm.email)); return t ? JSON.parse(t) : null; } catch (e) { return null; }
}

/* En agEjecutar_, antes de todo (también antes de la ventana para deshacer): null (sigue como siempre) o lo que contesta la
   herramienta. Las que tienen borrador (VOZID_ACTUAN_ «si») corren sin confirmado ni aplicar: queda el borrador y Juan lo
   confirma tocando en Pendientes o escribiéndolo. Las demás no se hacen y Alma pide que lo escriba. */
function vozIdFreno_(adm, nombre, inp, ctx) {
  if (!VOZID_ACTUAN_[nombre]) return null;
  if (typeof CONSULTA_APROBADA_ !== 'undefined' && CONSULTA_APROBADA_) return null;   // aprobada en Pendientes: tocó él
  if (typeof ENVIO_ESPERA_ACTIVA_ !== 'undefined' && ENVIO_ESPERA_ACTIVA_) return null;   // ya pasó el freno al pedirse; ahora solo sale
  if (!adm || !esAdminPrincipal_(adm)) return null;   // la huella es la de Juan
  var canal = typeof AGENTE_CANAL_ === 'undefined' ? '' : AGENTE_CANAL_;
  var fondo = typeof ENVIO_FONDO_ !== 'undefined' && !!ENVIO_FONDO_;
  var por = vozIdDecide_(nombre, inp, canal, fondo, vozIdUltimo_(adm), Date.now());
  if (!por) return null;
  try { console.log('vozid: frenó ' + nombre + ' (' + canal + (fondo ? ', segundo plano' : '') + ')'); } catch (e) {}
  if (VOZID_ACTUAN_[nombre] === 'si') {
    var sin = vozIdSinActuar_(inp), r = agEjecutar_(adm, nombre, sin, ctx);
    if (!r || typeof r !== 'object') r = { ok: false };
    r.voz_id = 'otra';
    r.nota_voz_id = 'Todavía NO salió (' + por + '): quedó como borrador. Di solo, con calma: «No reconocí tu voz. Te lo dejé ' +
      'como borrador: confírmalo tocando en Pendientes o escribiéndomelo». No lo intentes otra vez por voz y nunca digas que ya salió.';
    return r;
  }
  return { ok: false, falta_confirmar: true, voz_id: 'otra', error: vozIdTexto_(por) };
}

/* Pura. La misma entrada sin lo que la hace actuar (confirmado y aplicar en false). */
function vozIdSinActuar_(inp) {
  var o = {}, k;
  for (k in (inp || {})) if (Object.prototype.hasOwnProperty.call(inp, k)) o[k] = inp[k];
  o.confirmado = false; o.aplicar = false;
  return o;
}

/* En la llamada de ElevenLabs (enviar_confirmado, voz.js), antes de ponerlo en la cola: '' o el texto para la voz. */
function vozIdFrenoLlamada_(adm) {
  if (!adm || !esAdminPrincipal_(adm)) return '';
  var por = vozIdDecide_('enviar_correo', {}, 'llamada', false, vozIdUltimo_(adm), Date.now());
  return por ? vozIdTexto_(por) : '';
}

function vozIdTexto_(por) {
  return 'NO SE HIZO (' + por + '). Di solo, con calma: «No reconocí tu voz. Por seguridad, pídemelo por escrito en el chat». ' +
    'No lo repitas ni lo intentes otra vez por voz, y nunca digas que ya se hizo.';
}

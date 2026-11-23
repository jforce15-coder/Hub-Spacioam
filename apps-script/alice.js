/* ── Modo Alice (Hub #988; Juan, 23-nov-2026) ──
   La traducción en vivo al oído vive en la app de Alma (alma-app ModoAlice.swift): el iPhone oye, corta en frases, traduce
   y dice cada frase al oído. El Hub solo presta tres cosas que la app no puede tener sola, porque la llave de ElevenLabs
   nunca va en la app:
     aliceVoz      { texto, idioma, previo? } → { ok, audio }: la frase con la voz de Alma de ElevenLabs (mp3 en base64).
                   eleven_turbo_v2_5 y, si falla, eleven_flash_v2_5; previous_text para que suene continua; speed 1.08.
     aliceTraducir { texto, de?, a }         → { ok, texto, de }: el respaldo de la traducción de Apple (iOS 17, o si la
                   de Apple no contesta a tiempo). El endpoint gratis de Google (gtx) desde Apps Script y, si falla,
                   LanguageApp (el traductor que trae Apps Script).
     aliceToken    {}                        → { ok, token }: un token de un solo uso para Scribe v2 Realtime (el
                   interruptor «Detectar solo»); la app abre el WebSocket con él, nunca con la llave.
   PRIVADO, como Alice: nada se guarda (ni hojas, ni caché, ni Propiedades) y en el registro no queda el texto, solo
   tamaños y códigos. Solo para administradores (gasta créditos de ElevenLabs). Nunca se usa el audio para entrenar nada. */
var ALICE_VOZ_ = 'qpGRZJK2msOprnlnBj0M';                          // la voz de Alma en Alice (la Propiedad ALICE_VOZ_ID la cambia)
var ALICE_MODELOS_ = ['eleven_turbo_v2_5', 'eleven_flash_v2_5'];
var ALICE_IDIOMAS_ = ['es', 'en', 'fr', 'pt', 'it', 'de'];
var ALICE_MAX_ = 600;                                              // una frase del chunker nunca llega a tanto
var ALICE_VELOCIDAD_ = 1.08;

/* El idioma en dos letras, solo los seis de Alice; '' si no es uno de ellos. */
function aliceIdioma_(x) {
  var c = String(x || '').trim().toLowerCase().slice(0, 2);
  return ALICE_IDIOMAS_.indexOf(c) >= 0 ? c : '';
}

function aliceVoz_(ses, b) {
  b = b || {};
  if (!chatSesAdm_(ses)) return { ok: false, error: 'session' };
  var texto = String(b.texto || '').trim().slice(0, ALICE_MAX_);
  if (!texto) return { ok: false, error: 'falta el texto' };
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ELEVENLABS_KEY');
  if (!key) return { ok: false, error: 'sin audio', motivo: 'falta ELEVENLABS_KEY en las Propiedades del script', pausa: true };
  var voz = String(p.getProperty('ALICE_VOZ_ID') || ALICE_VOZ_).trim(), idioma = aliceIdioma_(b.idioma);
  var previo = String(b.previo || '').trim().slice(-ALICE_MAX_), motivo = '';
  for (var i = 0; i < ALICE_MODELOS_.length; i++) {
    var cuerpo = { text: texto, model_id: ALICE_MODELOS_[i], voice_settings: { stability: 0.5, similarity_boost: 0.8, speed: ALICE_VELOCIDAD_ } };
    if (previo) cuerpo.previous_text = previo;
    if (idioma) cuerpo.language_code = idioma;
    var r;
    try {
      r = uf_('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(voz) + '?output_format=mp3_22050_32', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'xi-api-key': key },
        payload: JSON.stringify(cuerpo) }, 'Voz');
    } catch (e) { return { ok: false, error: 'sin audio', motivo: 'no pude llamar a ElevenLabs' }; }
    var code = r.getResponseCode();
    if (code === 200) return { ok: true, audio: Utilities.base64Encode(r.getBlob().getBytes()), modelo: ALICE_MODELOS_[i] };
    var m = aliceMotivo_(code, String(r.getContentText() || '').slice(0, 400));
    motivo = m.motivo;
    try { console.warn('aliceVoz ' + code + ' (' + ALICE_MODELOS_[i] + ', ' + texto.length + ' letras)'); } catch (e) {}
    if (m.pausa) return { ok: false, error: 'sin audio', motivo: motivo, pausa: true };
  }
  return { ok: false, error: 'sin audio', motivo: motivo || 'ElevenLabs no mandó audio' };
}

/* Lo que contestó ElevenLabs, en palabras simples. pausa: no se arregla solo (llave, permiso, créditos): la app deja de
   pedir la voz de Alma un rato y sigue con la voz gratis. */
function aliceMotivo_(code, cuerpo) {
  var todo = (String(code) + ' ' + String(cuerpo || '')).toLowerCase();
  if (/missing_permissions|permission/.test(todo)) return { motivo: 'la llave de ElevenLabs no tiene el permiso que hace falta', pausa: true };
  if (/quota_exceeded|credits|insufficient/.test(todo) || code === 402) return { motivo: 'se acabaron los créditos de ElevenLabs', pausa: true };
  if (code === 401) return { motivo: 'ElevenLabs no acepta la llave ELEVENLABS_KEY', pausa: true };
  if (code === 429) return { motivo: 'ElevenLabs está ocupada (429)', pausa: false };
  return { motivo: 'ElevenLabs respondió ' + code, pausa: false };
}

function aliceTraducir_(ses, b) {
  b = b || {};
  if (!chatSesAdm_(ses)) return { ok: false, error: 'session' };
  var texto = String(b.texto || '').trim().slice(0, ALICE_MAX_), a = aliceIdioma_(b.a), de = aliceIdioma_(b.de);
  if (!texto) return { ok: false, error: 'falta el texto' };
  if (!a) return { ok: false, error: 'falta el idioma' };
  try {
    var r = uf_('https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=' + (de || 'auto') + '&tl=' + a + '&q=' + encodeURIComponent(texto),
      { muteHttpExceptions: true });
    if (r.getResponseCode() === 200) {
      var t = aliceGtx_(r.getContentText());
      if (t.texto) return { ok: true, texto: t.texto, de: aliceIdioma_(t.de) || de, por: 'google' };
    } else { try { console.warn('aliceTraducir gtx ' + r.getResponseCode()); } catch (e) {} }
  } catch (e) { try { console.warn('aliceTraducir gtx: ' + String(e).slice(0, 80)); } catch (x) {} }
  try {
    var t2 = LanguageApp.translate(texto, de || '', a);
    if (t2) return { ok: true, texto: String(t2), de: de, por: 'languageapp' };
  } catch (e) { try { console.warn('aliceTraducir LanguageApp: ' + String(e).slice(0, 80)); } catch (x) {} }
  return { ok: false, error: 'no se pudo traducir' };
}

/* La respuesta de gtx: [[["Hola","Hello",…],["mundo","world",…]], null, "en", …] → { texto, de }. */
function aliceGtx_(cuerpo) {
  var j; try { j = JSON.parse(cuerpo); } catch (e) { return { texto: '', de: '' }; }
  if (!Array.isArray(j) || !Array.isArray(j[0])) return { texto: '', de: '' };
  var t = j[0].map(function (x) { return Array.isArray(x) && typeof x[0] === 'string' ? x[0] : ''; }).join('').trim();
  return { texto: t, de: typeof j[2] === 'string' ? j[2] : '' };
}

function aliceToken_(ses) {
  if (!chatSesAdm_(ses)) return { ok: false, error: 'session' };
  var key = PropertiesService.getScriptProperties().getProperty('ELEVENLABS_KEY');
  if (!key) return { ok: false, error: 'falta ELEVENLABS_KEY en las Propiedades del script' };
  var r;
  try {
    r = uf_('https://api.elevenlabs.io/v1/single-use-token/realtime_scribe', { method: 'post', muteHttpExceptions: true, headers: { 'xi-api-key': key } }, 'Voz');
  } catch (e) { return { ok: false, error: 'no pude llamar a ElevenLabs' }; }
  var code = r.getResponseCode(), j = {};
  try { j = JSON.parse(r.getContentText() || '{}') || {}; } catch (e) {}
  if (code === 200 && j.token) return { ok: true, token: String(j.token) };
  return { ok: false, error: aliceMotivo_(code, r.getContentText()).motivo };
}

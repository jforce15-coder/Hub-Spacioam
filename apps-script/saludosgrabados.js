/* Saludos grabados (Juan, 17-nov-2026, #724): para que la llamada de la app de Alma no empiece en silencio mientras
   ElevenLabs conecta, Alma dice una frase ya grabada con su voz, guardada en el teléfono. Desde el 3-dic-2026 son 8 frases
   cortas de «Te escucho» con un solo tono parejo (antes, 50 saludos en cinco tonos), y un Aviso de volver a llamar: si la llamada no conecta o
   no se oye nada, Alma lo dice con su voz y pide colgar y volver a llamarla.
   - Se graban aquí con la voz del agente (vozVozId_) en mp3, una vez por nombre (el saludo lleva el nombre de quien
     llama) y por versión de la lista: cambiar un texto o la voz cambia la versión y se vuelven a grabar.
   - Quedan en un archivo de Drive (carpeta «Alma · Saludos grabados», propiedad SG_CARPETA_ID). Cada pedido graba como
     mucho SG_POR_VUELTA_ que falten (el aviso primero), así ninguno tarda: la app pide otra vuelta hasta tenerlos todos.
   - La app (alma-app, SaludosGrabados.swift) los baja una vez con la acción vozSaludosGrabados, manda los que ya tiene
     (tiene) y recibe solo los que le faltan. La ficha de voz trae saludos_grabados (la versión) para saber si cambió. */
/* «Te escucho» (Juan, 3-dic-2026): «estas frases pregrabadas no están con la misma entonación de voz, no suenan naturales,
   la voz cambia muchísimo… Alma, a pesar de que está conectando, ya está escuchando… podemos con toda normalidad decir sí,
   cuéntame». Los 50 saludos en cinco tonos se fueron: quedan 8 frases cortas que invitan a hablar, todas con el tono
   parejo de Sigo conectando (el que sí sonaba bien). Nada de «conectando», «un momentito» ni «dame un segundo»: Alma ya
   escucha (hay un check: .github/saludos-nivelados.js). Los ids siguen siendo s01…s08 (la app los elige al azar). */
var SG_SALUDOS_ = [
  ['escucha', 'Sí, {n}, cuéntame.'], ['escucha', 'Dime, {n}. Te escucho.'], ['escucha', 'Aquí estoy, {n}. Cuéntame.'],
  ['escucha', 'Hola, {n}. Te escucho.'], ['escucha', 'Sí, dime.'], ['escucha', 'Te escucho, {n}.'],
  ['escucha', 'Hola, {n}. Dime.'], ['escucha', 'Cuéntame, {n}.']
];
var SG_AVISO_ = 'Perdón, {n}, la llamada no se conectó bien y no te escucho. Cuelga y vuelve a llamarme, por favor.';
/* Sigo conectando (guardia 2-dic-2026, pedido pc1796204803789): la ficha tardó 16 s, sonó el saludo y luego silencio; Juan
   colgó a los 5 s. Si la ficha pasa de 4 s, la app dice esta frase con la voz de Alma para que no cuelgue
   (alma-app, InicioVoz.sigoConectando). Desde el 3-dic-2026 invita a hablar (Alma ya escucha mientras conecta) y cuenta
   para la versión: cambiar su texto la vuelve a grabar junto con las demás. Solo la recibe la app que la pide
   (body.conecta): una app de antes no la conoce y podría sonarla como saludo. */
var SG_CONECTA_ = { id: 'conecta', texto: 'Sigo aquí, {n}. Cuando quieras, te escucho.' };
/* Cómo suena cada tono (voice_settings de ElevenLabs). Voz nivelada (Juan, 27-nov-2026, «A», y neutral de base,
   23-dic-2026; la misma regla v_etiquetas de playbooks/alma.json): serena y cálida, pareja, sin picos ni gritos. Ningún tono baja de
   stability SG_ESTABLE_MIN_ ni sube de style SG_ESTILO_MAX_, y un saludo lleva como mucho una exclamación, al saludar
   («¡Hola…!» o «¡{n}!»). Hay un check (.github/saludos-nivelados.js). */
var SG_ESTABLE_MIN_ = 0.5, SG_ESTILO_MAX_ = 0.4;
var SG_TONOS_ = {
  aviso: { stability: 0.7, similarity_boost: 0.8, style: 0.15, speed: 1.0 },
  escucha: { stability: 0.7, similarity_boost: 0.8, style: 0.15, speed: 1.0 }   // el tono de Sigo conectando (3-dic-2026)
};
var SG_POR_VUELTA_ = 12, SG_TIEMPO_MS_ = 60000;

function sgNombre_(t, nom) { return nom ? t.replace(/\{n\}/g, nom) : t.replace(/,? ?\{n\}/g, '').replace(/^¡?\s*!/, '¡Hola!').replace(/\s+([,.?!])/g, '$1'); }
/* La lista para un nombre: [{ id, tono, texto }], el aviso primero; con conecta, Sigo conectando después del aviso. */
function sgLista_(nom, conecta) {
  var l = [{ id: 'aviso', tono: 'aviso', texto: sgNombre_(SG_AVISO_, nom) }];
  if (conecta) l.push({ id: SG_CONECTA_.id, tono: 'aviso', texto: sgNombre_(SG_CONECTA_.texto, nom) });
  SG_SALUDOS_.forEach(function (s, i) { l.push({ id: 's' + (i < 9 ? '0' : '') + (i + 1), tono: s[0], texto: sgNombre_(s[1], nom) }); });
  return l;
}
function sgModelo_() { return PropertiesService.getScriptProperties().getProperty('VOZ_TTS_MODELO') || 'eleven_multilingual_v2'; }
/* La versión: cambia si cambia un texto, un tono, la voz o el modelo. Corta y sin internet (la voz queda en VOZ_VOICE_ID). */
function sgVersion_(nom) {
  var base = JSON.stringify([sgLista_(nom, true), SG_TONOS_, vozVozId_(), sgModelo_()]);   // con Sigo conectando (3-dic-2026)
  return Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, base, Utilities.Charset.UTF_8).slice(0, 6)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function sgCarpeta_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('SG_CARPETA_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder('Alma · Saludos grabados'); p.setProperty('SG_CARPETA_ID', f.getId());
  return f;
}
function sgArchivo_(nom) {
  var n = 'saludos-' + (String(nom || 'sin-nombre').toLowerCase().replace(/[^a-z0-9áéíóúñü]+/g, '-') || 'sin-nombre') + '.json';
  var c = sgCarpeta_(), it = c.getFilesByName(n);
  return it.hasNext() ? it.next() : c.createFile(n, '{}', 'application/json');
}
function sgGrabar_(texto, tono) {
  var key = PropertiesService.getScriptProperties().getProperty('ELEVENLABS_KEY'), voz = vozVozId_();
  if (!key || !voz) return '';
  var r = uf_('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(voz) + '?output_format=mp3_44100_64', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'xi-api-key': key },
    payload: JSON.stringify({ text: texto, model_id: sgModelo_(), voice_settings: SG_TONOS_[tono] || SG_TONOS_.escucha }) }, 'Voz');
  if (r.getResponseCode() !== 200) { console.error('sgGrabar_ ' + r.getResponseCode() + ': ' + String(r.getContentText()).slice(0, 200)); return ''; }
  return Utilities.base64Encode(r.getBlob().getBytes());
}

/* Acción vozSaludosGrabados { tiene: [ids], version }: graba los que falten (como mucho SG_POR_VUELTA_) y devuelve los
   que la app no tiene. completo = ya están todos grabados. */
function saludosGrabadosApi_(ses, body) {
  if (!ses) return { ok: false, error: VOZ_SIN_SESION_ };
  var adm = vozWebAdmin_(ses); if (!adm) return { ok: false, error: 'usuario' };
  if (!PropertiesService.getScriptProperties().getProperty('ELEVENLABS_KEY')) return { ok: false, error: 'falta ELEVENLABS_KEY' };
  var nom = String(adm.nombre || '').trim().split(/\s+/)[0], version = sgVersion_(nom), lista = sgLista_(nom, true);
  var pideConecta = !!(body && (body.conecta === true || body.conecta === 1 || body.conecta === '1'));
  var soltar = candadoTomar_(20000); if (!soltar) return { ok: false, error: 'ocupado' };
  var datos = {}, arch;
  try {
    arch = sgArchivo_(nom);
    try { datos = JSON.parse(arch.getBlob().getDataAsString() || '{}'); } catch (e) { datos = {}; }
    if (datos.version !== version) datos = { version: version, nombre: nom, clips: {} };
    var t0 = Date.now(), hechos = 0;
    for (var i = 0; i < lista.length && hechos < SG_POR_VUELTA_ && Date.now() - t0 < SG_TIEMPO_MS_; i++) {
      if (datos.clips[lista[i].id]) continue;
      var mp3 = sgGrabar_(lista[i].texto, lista[i].tono); if (!mp3) break;   // sin voz o sin créditos: lo que haya
      datos.clips[lista[i].id] = mp3; hechos++;
    }
    if (hechos) arch.setContent(JSON.stringify(datos));
  } finally { soltar(); }
  var tiene = body && body.version === version && Array.isArray(body.tiene) ? body.tiene.map(String) : [];
  var clips = lista.filter(function (s) { return datos.clips[s.id] && tiene.indexOf(s.id) < 0 && (pideConecta || s.id !== SG_CONECTA_.id); })
    .map(function (s) { return { id: s.id, tono: s.tono, texto: s.texto, mp3: datos.clips[s.id] }; });
  return { ok: true, version: version, total: lista.length, completo: lista.every(function (s) { return !!datos.clips[s.id]; }), clips: clips };
}

/* Robot saludos_estado (solo lectura, sin audio): por cada archivo de la carpeta, su versión, cuántos clips tiene de
   cuántos y si está al día con la lista de hoy. Se regraban solos cuando la app los pide (al abrir la llamada). */
function sgEstado_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('SG_CARPETA_ID'), out = [];
  if (!id) return { ok: true, archivos: out, nota: 'todavía no hay carpeta' };
  var it = DriveApp.getFolderById(id).getFiles();
  while (it.hasNext()) {
    var f = it.next(), d = {};
    try { d = JSON.parse(f.getBlob().getDataAsString() || '{}'); } catch (e) {}
    var nom = d.nombre, total = sgLista_(nom || 'x', true).length, n = Object.keys(d.clips || {}).length;
    out.push({ archivo: f.getName(), version: d.version || '', clips: n, total: total, actualizado: f.getLastUpdated(),
      al_dia: nom === undefined ? null : d.version === sgVersion_(nom) && n === total });
  }
  return { ok: true, archivos: out };
}

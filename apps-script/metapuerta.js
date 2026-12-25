/* ═══ PUERTA DE LOS MENSAJES DE META (WhatsApp, Instagram y Messenger) ═════════════════════════════════════════════
   Hasta hoy el /exec aceptaba como «de Meta» cualquier POST con object «whatsapp_business_account», «instagram» o «page»:
   Apps Script no deja leer las cabeceras, así que nunca se comprobó la firma X-Hub-Signature-256. Cualquiera con la
   dirección podía inventar un mensaje de un huésped o del equipo.
   · La puerta es el Worker `meta-puerta` (infra/cloudflare/meta-puerta.js). No guarda llaves: copia tal cual el cuerpo
     (en base64) y la firma de Meta en un sobre {puertaMeta:1, firma, crudo64} y lo pasa al Hub.
   · El Hub comprueba la firma con el secreto de la app de Meta (META_APP_SECRET, Ajustes → Llaves): HMAC-SHA256 del cuerpo
     exacto. Una sola copia de la llave, y vive solo en el Hub.
   · Nace apagada: sin META_APP_SECRET nada cambia (el sobre se abre y lo directo sigue entrando, como hoy).
   · Con el secreto, la primera vez que llega por la puerta un mensaje bien firmado de un tipo (WhatsApp, Instagram o
     Messenger), el Hub lo anota y desde ahí cierra la entrada directa SOLO de ese tipo. Así, cambiar la dirección en
     Meta una red por vez nunca pierde mensajes de las que siguen por la dirección vieja.
   · Lo rechazado responde 200 «ignorado»: Meta no reintenta y quien prueba no aprende nada.
   Decisión 186 (docs/decisiones/186-puerta-de-los-mensajes-de-meta.md) */

var META_PUERTA_OBJETOS_ = ['whatsapp_business_account', 'instagram', 'page'];
var META_PUERTA_MARCA_ = 'META_PUERTA_FIRMADO';   // {objeto: fecha ISO de la primera firma buena}

function metaPuertaSecreto_() { return String(PropertiesService.getScriptProperties().getProperty('META_APP_SECRET') || '').trim(); }
function metaPuertaMarcas_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(META_PUERTA_MARCA_) || '{}') || {}; } catch (e) { return {}; }
}
function metaPuertaEsMeta_(objeto) { return META_PUERTA_OBJETOS_.indexOf(String(objeto || '')) >= 0; }

/* La firma de Meta: «sha256=» + HMAC-SHA256 en hexadecimal del cuerpo exacto, con el secreto de la app.
   Se compara letra por letra sin cortar al primer error (que no se pueda adivinar por el tiempo). */
function metaPuertaFirmaValida_(bytes, firma, secreto) {
  var m = /^sha256=([0-9a-f]{64})$/.exec(String(firma || '').trim().toLowerCase());
  if (!m || !secreto || !bytes || !bytes.length) return false;
  var mac = Utilities.computeHmacSha256Signature(bytes, Utilities.newBlob(secreto).getBytes());
  var hex = mac.map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
  if (hex.length !== m[1].length) return false;
  var dif = 0;
  for (var i = 0; i < hex.length; i++) dif |= hex.charCodeAt(i) ^ m[1].charCodeAt(i);
  return dif === 0;
}

/* Corre en doPost apenas se lee el cuerpo, antes que todo lo demás.
   null = no es de Meta o pasa tal cual · {cuerpo} = el mensaje de Meta ya sacado del sobre · {cerrar} = se ignora. */
function metaPuertaFiltro_(body) {
  if (!body || typeof body !== 'object') return null;
  if (body.puertaMeta) {
    var bytes, interno;
    try { bytes = Utilities.base64Decode(String(body.crudo64 || '')); interno = JSON.parse(Utilities.newBlob(bytes).getDataAsString('UTF-8')); }
    catch (e) { return { cerrar: 'ignorado: puerta' }; }
    if (!interno || !metaPuertaEsMeta_(interno.object)) return { cerrar: 'ignorado: puerta' };
    var secreto = metaPuertaSecreto_();
    if (!secreto) return { cuerpo: interno };   // apagada: igual que si hubiera llegado directo
    if (!metaPuertaFirmaValida_(bytes, body.firma, secreto)) { metaPuertaFirmaMala_(interno.object); return { cerrar: 'ignorado: firma' }; }
    var marcas = metaPuertaMarcas_();
    if (!marcas[interno.object]) {
      marcas[interno.object] = new Date().toISOString();
      PropertiesService.getScriptProperties().setProperty(META_PUERTA_MARCA_, JSON.stringify(marcas));
      console.log('Puerta de Meta: desde ahora ' + interno.object + ' solo entra firmado');
    }
    return { cuerpo: interno };
  }
  if (metaPuertaEsMeta_(body.object) && metaPuertaSecreto_() && metaPuertaMarcas_()[body.object]) {
    console.warn('Puerta de Meta: llegó directo y sin firma (' + body.object + ')');
    return { cerrar: 'ignorado: sin firma' };
  }
  return null;
}

/* Una firma que no cuadra se ignora y Meta no la reintenta: si el secreto cambió en Meta o se pegó mal, esa red se quedaría
   callada sin que nadie lo sepa. A la 3.ª en una hora se avisa al administrador principal, una vez cada 6 h, sin datos. */
function metaPuertaFirmaMala_(objeto) {
  console.warn('Puerta de Meta: firma que no cuadra (' + objeto + ')');
  try {
    var c = CacheService.getScriptCache(), k = 'mpmala_' + objeto, n = Number(c.get(k) || 0) + 1;
    c.put(k, String(n), 3600);
    if (n < 3 || c.get('mpaviso_' + objeto)) return;
    c.put('mpaviso_' + objeto, '1', 21600);
    var red = objeto === 'instagram' ? 'Instagram' : objeto === 'page' ? 'Messenger' : 'WhatsApp';
    if (typeof notificar_ === 'function') notificar_(CFG.WHATSAPP_JUAN, 'ALMA · mensajes de ' + red + ' sin entrar',   // sin conv: es de la puerta, no de una conversación
      'Llegaron ' + n + ' mensajes de ' + red + ' con una firma que no cuadra y no entraron. Si cambiaste el «Secreto de la app» en Meta, pégalo otra vez en Ajustes → Llaves (META_APP_SECRET).');
  } catch (e) { console.error('metaPuertaFirmaMala_: ' + e); }
}

/* Lo que se puede contar sin decir nada privado: si hay secreto y qué redes ya entran solo firmadas. */
function metaPuertaEstado_() { return { secreto: !!metaPuertaSecreto_(), solo_firmado: metaPuertaMarcas_() }; }

# 186 · Solo entra lo que Meta firmó: la Puerta de los mensajes de Meta
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (qué: el proyecto «La puerta de los mensajes de Meta») · Claude (técnica: cómo; elegido en un pedido por Alma)

## Contexto
WhatsApp, Instagram y Messenger mandan sus mensajes al mismo `/exec` del Hub. Apps Script no deja leer las cabeceras, así que
el Hub nunca comprobó la firma `X-Hub-Signature-256` que Meta pone en cada mensaje: cualquiera con la dirección podía mandar
un POST con forma de WhatsApp y el Hub lo tomaba como un mensaje real de un huésped, del equipo o de Juan.

## Decisión
- Meta manda los webhooks al Worker `meta-puerta` (`infra/cloudflare/meta-puerta.js`). El Worker **no guarda llaves**: mete el
  cuerpo exacto (base64) y la firma en un sobre `{puertaMeta:1, firma, crudo64}` y lo pasa al Hub. Lo que llega sin firma
  con forma válida lo corta ahí (401).
- El Hub comprueba la firma con el secreto de la app de Meta (`META_APP_SECRET`, en Ajustes → Llaves): HMAC-SHA256 del cuerpo
  exacto, comparado sin cortar al primer error (`metaPuertaFiltro_`, `apps-script/metapuerta.js`). Corre en `doPost` apenas se
  lee el cuerpo, antes que todo lo demás.
- **Nace apagada**: sin `META_APP_SECRET` nada cambia. Con el secreto, la primera firma buena de cada red (`whatsapp_business_account`,
  `instagram`, `page`) queda anotada en `META_PUERTA_FIRMADO` y desde ahí esa red ya no entra directo al `/exec`. Las demás
  siguen entrando como antes hasta que pasen por la puerta.
- Una firma que no cuadra se ignora y Meta no la reintenta; a la 3.ª en una hora el Hub avisa al administrador principal
  (una vez cada 6 h) para que vuelva a pegar el secreto: ninguna red se queda callada sin que se sepa.
- Instagram con inicio de sesión de Instagram (`IG_TOKEN`) puede firmar con el secreto de otra app: antes de pasar Instagram
  a la puerta se comprueba con un mensaje real que entra (si no, sale el aviso de arriba y se vuelve a la dirección vieja).
- Lo rechazado responde 200 «ignorado» (Meta no reintenta y quien prueba no aprende nada). Si el Hub no contesta, el Worker
  responde 502 para que Meta reintente.

## Por qué
- Una sola copia de la llave, en el Hub, donde ya viven las demás de Meta. El Worker se puede publicar sin secretos.
- Cerrar red por red, sola, al ver la primera firma buena: Juan cambia la dirección en Meta cuando quiera y ningún mensaje
  se pierde en el cambio. Quitar el secreto la apaga entera (vuelve todo a como estaba).
- Elegí mandar el cuerpo en base64: la firma es de los bytes exactos, y así ningún paso los cambia.

## Lo que no se toca
- El Verify token sigue en el Hub (`WA_VERIFY_TOKEN`, `doGet`); el Worker solo le pasa `hub.mode`, `hub.verify_token` y `hub.challenge`.
- Lo que hace el Hub con cada mensaje (`waWebhook_`, `redesWebhook_`) no cambia.
- Nunca se acepta un sobre de la puerta que no traiga un `object` de Meta: por ahí no entra un pedido del Hub aunque esté firmado.

## Dónde vive
- `apps-script/metapuerta.js`: la comprobación (metaPuertaFiltro_), las marcas y metaPuertaEstado_ (sin el secreto).
- `apps-script/Código.js`: doPost la corre apenas lee el cuerpo.
- `apps-script/llaves.js`: la llave META_APP_SECRET en Ajustes → Llaves.
- `infra/cloudflare/meta-puerta.js`: el Worker (y su fila en infra/cloudflare/README.md).
- `.github/meta-puerta.js`: la prueba con dobles (paso de estandares.yml).

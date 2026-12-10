# 025 · Con el administrador principal, WhatsApp es solo conversación
**Estado:** vigente
**Fecha:** 9-dic-2026 · **Quién decidió:** Juan («Alma en WhatsApp tiene que ser 100% conversacional. No puede ser un centro de
notificaciones… tenemos que tener otro medio para notificaciones»); el diseño, Claude (técnica)

## Contexto
A Juan le llegaba por WhatsApp la plantilla «Hola qué tal, soy Alma… ¿Me respondes este mensaje?» una vez por aviso: cada aviso
proactivo (el respaldo de los avisos de la app, las decisiones con botones, el escalado, el cupo, el vigía, los códigos de
extensión) pasaba por `waEnviar_` y, con la ventana de 24 h cerrada, `waRetomar_` mandaba una plantilla nueva. Además le
llegaba el mismo aviso en la app, en el Hub y en WhatsApp. A cualquier otra persona le podía pasar lo mismo.

## Decisión
- `waEnviar_` al principal (`waPrincipalEs_`) solo manda lo que es conversación: la respuesta a lo que él escribió y lo que él
  pidió (un resultado, un reporte). Quien llama lo marca con `{ conversa: true }` (o `yaVentana`). Sin esa marca devuelve
  `{ ok: true, modo: 'app' }` y no sale nada: el aviso ya vive en la app y en el Centro de mando.
- Al principal **nunca** se le manda una plantilla. Sin conversación abierta, lo que pidió queda en la app.
- `notificar_` y los botones de decisiones (`decisionAvisarWa_`) se saltan su número. El respaldo de los avisos de la app
  (`avisoWaRespaldo_`) solo manda los resultados de lo que pidió.
- A cualquier otra persona, **una plantilla cada 24 h** como mucho (`WA_PLANTILLA_HORAS_`, `WA_TPL_ULT`). Lo demás se guarda
  en `WA_PEND` y sale cuando responda.
- Los avisos que antes solo iban por WhatsApp al principal (vigía, recordatorio del código de extensión, uso del mes) van
  también a la app (`pushA_`).

## Por qué
WhatsApp es donde Juan conversa con Alma; si se llena de avisos deja de usarlo. Los avisos ya tienen su canal (la app de Alma y
el Centro de mando). La plantilla repetida es lo que más molesta y además le cuesta a la cuenta de Meta.

## Lo que no se toca
- No quites `conversa: true` de la respuesta del turno (`opProcesar_`) ni de los resultados que Juan pidió: sin ella no le llega.
- No agregues `conversa: true` a un aviso que Alma decidió mandar por su cuenta.
- No mandes una plantilla al principal por ningún camino (`waRetomar_`, `waEnviarAlguien_`).

## Dónde vive
- `apps-script/Código.js` (waEnviar_, waPrincipalEs_, notificar_)
- `apps-script/contacto.js` (waEnviarAlguien_, waRetomar_, waPlantillaReciente_)
- `apps-script/avisowa.js`, `apps-script/decisiones.js`
- `.github/whatsapp-conversa.js`

# 170 · Nada se queda callado 24 h: un aviso al día con lo que lleva 24 h sin avance
**Estado:** vigente
**Fecha:** 18-dic-2026 (unido el 23-dic-2026) · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan, 18-dic-2026: «me estás repitiendo y repitiendo el mismo texto múltiples veces, porque vamos haciendo como layering
de pedidos y nunca hay algunos que se van quedando como en ejecución y nunca tenemos un update». Ese día aprobó la nueva
forma de responder. La parte del texto (solo lo nuevo, sin lista «En cola», «Anotado: X», una pregunta por respuesta, de 5
a 10 líneas, nunca prometer un PR sin lanzarlo) ya vive en la sección 5 de `claudio/CLAUDIO.md` y en CLAUDIO_FORMA_JUAN_
(Decisión 149). Quedaba la promesa «lo que lleva 24 h sin avanzar, se lo dices tú primero»: una promesa de avisar no se
cumple sola, así que la cumple el código.

## Decisión
- Una vez al día (desde las 8:00 de Guatemala), la Rutina de cada hora revisa el registro (`regQuietoRevisar_`).
- Lo que alguien estaba haciendo (en trabajo, espera a Claudio, o de Claudio de la app en trabajo o listo para unir) y
  lleva 24 h sin una línea nueva sale en UN aviso, `proyecto_quieto`: «Sin avance en 24 h: X y N más», con
  **Ver · Reintentar · Cerrar**. Como mucho 8 por aviso; los demás salen al día siguiente.
- **Reintentar** lo vuelve a mandar a Claude como ajuste del mismo trabajo (lo de Claudio de la app o lo ya pasado, «mp:»)
  o a la fila de la sesión automática. Lo toca Juan: nunca sale solo.
- **Cerrar** lo cierra con la tanda del cierre, y «Reabrir» lo deja como estaba.
- Lo ya avisado no vuelve a salir hasta que se mueva y se quede quieto otras 24 h. Un segundo toque no reintenta ni
  cierra dos veces.

## Por qué
El registro ya guarda lo abierto con su estado; el chat solo cuenta lo nuevo. Pero lo que se traba en silencio no es
nuevo, y por eso nunca salía. Un solo aviso al día, sin repetir, lo saca sin llenar la isla.

## Lo que no se toca
- La isla solo pide algo o muestra el avance (Decisión 117): `proyecto_quieto` es de los que piden algo (MENSAJE_ACCION_).
- Lo que espera a Juan no entra: ya está en el Centro de mando y una decisión de más de 24 h baja y calla (La jornada de Alma).
- El prompt de voz de ElevenLabs no cambia.
- El triage de correos (Correo con Alma) conserva su sección «En cola»: es la cola de correos, no una respuesta de trabajo.

## Dónde vive
- `apps-script/registroquieto.js`: regQuietoElegir_ (pura), regQuietoRevisar_ y regQuietoResponder_.
- `apps-script/rutinahora.js`: el paso 3d.
- `apps-script/avisotexto.js`: el aviso proyecto_quieto.
- `apps-script/mensajes.js`: sus respuestas rápidas y la respuesta (mensajeResponder_).
- `apps-script/registrocierre.js`: regCierreAplicar_ acepta quién lo cerró y sin aviso.
- `apps-script/Código.js`: el robot proyectos_quietos (ensayo de fábrica). RQZ_APAGADO = 1 lo apaga.

## Cómo se cuida
- `.github/registro-quieto.js` (en `estandares.yml`): la función pura, un aviso al día sin repetir, Ver · Reintentar ·
  Cerrar con un solo toque, y que nadie vuelva a pedir «lo demás en cola».

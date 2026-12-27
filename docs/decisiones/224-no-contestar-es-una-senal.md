# 224 · «No contestar» es una señal, no un texto
**Estado:** vigente
**Fecha:** 27-dic-2026 · **Quién decidió:** Juan (qué: a un huésped solo le llega el mensaje para él) · Claude (técnica: cómo)

Completa la 172 y la 219.

## Contexto
Cuando un mensaje no necesita respuesta, Alma lo dice con una señal (`SIN_RESPUESTA`). Esa señal puede venir sola, con una explicación o
junto a un mensaje, y cada caso necesita su propia regla.

## Decisión
- **La señal es silencio solo si no queda nada más.** Sola, o con frases que solo explican por qué no contesta: silencio. Junto a cualquier
  otra cosa: se reescribe una vez y, si sigue mezclada, no sale y queda en borrador para el equipo (`limpiarSalida_`, `redactar_`, `redactarVerificado_`).
- **A quien pide algo no se le calla.** Si el mensaje trae una pregunta o un pedido, cuenta un problema o quedó en AMARILLO y Alma da la señal, también al reescribir, llega al
  equipo como un borrador retenido (`calladoPide_`). Lo mismo si Alma había escrito algo más junto a la señal. El aviso dice
  «Alma no contestó este mensaje».
- **Explicar por qué no contesta tampoco sale.** Lo conoce la puerta de todo mensaje a un huésped (`salidaHuesped_`), en español, inglés y
  portugués, si es casi todo el mensaje o si además habla de la conversación desde fuera; una frase parecida dentro de un mensaje normal
  sale. Al reescribir, Alma puede devolver solo la señal.
- **En el idioma de la conversación.** Lo que Alma manda sola no sale si está claramente en inglés y la persona escribió en español, o al revés.
  Si la persona pide otro idioma, si el mensaje va en los dos o si lo escribe el equipo, sale. Vale también para una consulta sin reserva.
- **Una consulta sin reserva que se frena avisa.** Por el idioma o por la revisión, llega a Pendientes una vez por texto (`inqFrenada_`).
- **Los correos y los encargos revisan lo mismo** (`salidaSueltaMal_`), salvo hablar del huésped en tercera persona: pueden ser para el equipo.

## Por qué
Una lista de frases nunca está completa; una señal que manda sobre el texto no depende de cómo lo diga el modelo. La lista queda de último freno.

## Lo que no se toca
- Un «gracias» sigue como estaba, a un socio siempre se le contesta (Decisión 017) y la despedida sigue saliendo.
- Al huésped no le sale ningún mensaje automático nuevo, y no se suman llamadas a la IA fuera de la reescritura que ya existía.
- Quién recibe un código y cuándo (Decisión 174).

## Dónde vive
- `apps-script/salidahuesped.js`, `apps-script/agentechico.js` (el aviso), `apps-script/Código.js` (limpiarSalida_, redactar_, enviarCanal_, procesarTurno_, inquiryResponder_). Lo
  cuidan `.github/salida-huesped.js`, `.github/sin-revision.js` y `.github/fuera-revisado.js`.

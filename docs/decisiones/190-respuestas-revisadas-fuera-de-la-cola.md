# 190 · Respuestas revisadas antes de salir: consultas y promesas vencidas pasan por el mismo revisor
**Estado:** vigente
**Fecha:** 24-dic-2026 · **Quién decidió:** Juan (qué: el proceso es el mismo con cualquier cerebro; ninguna respuesta de la IA sale sin revisión) · Claude (técnica: cómo y qué caminos entran)

## Contexto
La Decisión 177 dejó que ninguna respuesta de la cola salga sin un veredicto del revisor, y dejó fuera, para otro cambio, los caminos que
tienen sus propias protecciones: las consultas sin reserva (`inquiryResponder_`, `inqOcupada_`), las promesas vencidas que Alma contesta sola
(`rutinahora.js`, `promesadueno.js`), las reseñas y la voz. Esos caminos revisaban con reglas de código (números que no están en las fuentes,
lo privado de una consulta, volver a prometer), pero ningún revisor leía el texto antes de que el huésped lo leyera.

## Decisión
- **Una sola función** (`revisarFuera_`, Código.js): arma el contexto del revisor con las mismas fuentes que tuvo quien escribió (conversación,
  ficha, base, calendario, el automático de Hospitable, las respuestas del equipo, las políticas de la casa) y llama al revisor de siempre
  (`revisado_` → `verificar_` → `veredicto_`). El prompt, el formato y lo que es error no cambian.
- **Consultas.** Lo que escribió el modelo (la respuesta, y la fusión con el automático) se revisa antes de mandarlo, con la reserva sin
  confirmar: un código o el número de apartamento frenan. Si no contesta el revisor, no sale y el turno vuelve a la cola (al tercero, a una
  persona, como cualquier fallo). Si rechaza, queda retenida con su borrador para una persona y el automático sale tal cual. En fechas
  ocupadas, si no aprueba, sale el texto fijo que no escribe la IA.
- **Promesas vencidas.** La gestión (Alma contesta sola con las reglas de la casa) y la rutina de cada hora (una respuesta anterior del equipo)
  se revisan antes de mandar. Si no aprueba, no sale: en la gestión queda la tarjeta con el motivo y sale solo con el «Sí, mándalo» de Juan;
  en la rutina, la promesa sigue esperando a una persona.
- **Sin reserva confirmada, lo privado frena en el código**, antes del modelo: el número de apartamento, un código o el WiFi de la ficha
  (`tokensPrivados_`). El revisor ve la ficha completa y no lo marcaría como inventado.
- **Lo que escribió alguien de fuera o un modelo va como dato**, dentro del JSON del hilo (lo que le prometimos, las respuestas a otros
  huéspedes, un texto fijo con el nombre que dio la persona); como aviso interno solo va lo que arma el código o escribió el equipo.
- **Un texto frenado no deja promesa viva**: la que se registró para él se anula, como cuando un envío de la cola no sale.
- **Lo fijo no se revisa**: textos que escribe el código (cómo reservar, el pedido de horario, fechas ocupadas de respaldo). Lo que se queda
  en propuesta (modo sombra, la rutina de noche) tampoco: no sale.
- **Con el sí de Juan no se revisa otra vez**: la respuesta que él aprueba en la tarjeta ya la leyó una persona.

## Por qué
Una respuesta que tarda unos minutos se arregla; una equivocada ya la leyó el huésped (Decisión 177). Y cada camino ya tenía a dónde ir cuando
algo no sale (la cola, la tarjeta, la lista de lo que espera a una persona): no hizo falta inventar otro.

## Lo que no se toca
- **Reseñas** (`resenas.js`): quien escribe no ve la reseña (no puede repetirla ni obedecerla) y `resenaTextoMal_` no deja salir números,
  contactos, dinero, disculpas ni promesas; un tema delicado espera a Juan. El revisor de huéspedes no tendría con qué comparar.
- **La voz en vivo**: no puede esperar al revisor.
- El revisor, su prompt y la Decisión 177 en la cola.

## Dónde vive
- `apps-script/Código.js`: revisarFuera_; inqRevisar_ e inqFrenada_ y sus llamadas en inquiryResponder_ e inqOcupada_; en
  procesarTurno_, la consulta sin revisión vuelve a la cola.
- `apps-script/promesadueno.js`: promdRevisar_ en promdGestionar_; las fuentes salen de promdPropuesta_.
- `apps-script/rutinahora.js`: rutHRevisar_ en rutinaHora_.

## Cómo se cuida
`.github/fuera-revisado.js` corre los caminos de verdad con el revisor doblado (aprueba, rechaza, no contesta) y mira qué sale; quitando cada
revisión, su caso cae. También mira que nadie nuevo de esos archivos le mande al huésped sin pasar por el revisor.

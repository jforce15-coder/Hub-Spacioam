# Spec: promesas-te-escribimos

## Problema
Alma le dice a un huésped «te escribimos» y nadie le escribe. La promesa existía, pero sin dueño, con un plazo que ponía el modelo y un aviso que era solo un número cada 6 h. El huésped espera horas o días; una estadía terminó en una reseña de 1 estrella.

## Solución
1. Dueño y plazo los pone el código (30 min; 15 si llega hoy o es una consulta para hoy o mañana). Sin dueño, la frase no sale.
2. La promesa vencida sube a Juan como urgencia (nivel 1): lo que preguntó el huésped, lo que le prometimos, el dueño y una respuesta propuesta para su sí. Si falta un dato, la tarjeta lo pide en una línea y la respuesta se guarda en la base de conocimiento de esa propiedad.
3. Gestión de Alma: si nadie responde en 30 min o el huésped vuelve a escribir, Alma contesta sola una vez (solo en AUTO) con la ficha, las reglas de la casa y el estado de las amenidades. Un no amable con una alternativa cuando la regla ya lo dice. Nunca vuelve a prometer.
4. Presupuesto de Alma por reserva y por mes, en 0 hasta que Juan diga el monto; cada uso se anota y se le avisa; nunca mueve dinero.
5. Estado de amenidades por edificio (abierta o cerrada, desde, hasta y fuente). Alma lo lee antes de contestar; quien llega en días de cierre recibe un aviso preparado para el sí de Juan.

## Historias de usuario
1. Como huésped, cuando Alma no sabe algo, recibo una respuesta en minutos (aunque sea un no claro), no un «te escribimos» sin fin.
2. Como administrador principal, veo cada promesa vencida como urgencia, con el texto del huésped y una respuesta lista: la mando con «Sí, mándalo».
3. Como administrador principal, si falta un dato, lo contesto en una línea y queda guardado para la próxima vez.
4. Como administrador principal, decido cuánto dinero puede ofrecer Alma por reserva y por mes, y veo cada uso.
5. Como administrador, le digo a Alma en el chat que la piscina de un edificio cierra unos días y ella avisa antes a quien llega esos días (con mi sí).

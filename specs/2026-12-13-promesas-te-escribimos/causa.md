# Causa: promesas-te-escribimos
**Síntoma (cómo se reproduce):** un huésped pregunta algo que Alma no sabe; Alma responde «lo confirmo con el equipo y te escribimos». Pasa el plazo y nadie le escribe; el huésped vuelve a preguntar y recibe otra vez «te escribimos».
**Causa raíz (con su evidencia):**
1. La promesa se creaba (promesaAsegurar_ antes de enviar, también en consultas), pero sin dueño: «el equipo» no es nadie.
2. El plazo lo ponía el modelo (2 h, o 24 h si decía «mañana»): la del 12-dic venció a las 21:41, fuera de la ventana del resumen.
3. Al vencer, solo contaba en un resumen cada 6 h, de 7 a 21 h, con el número de vencidas mezclado con facturas viejas, sin el texto del huésped ni una respuesta para el sí.
4. La decisión del equipo es una por conversación: la segunda, la tercera y la cuarta pregunta del mismo huésped no avisaban a nadie, y las promesas repetidas en 30 min se juntaban en una.
5. Lo que el equipo no quería autorizar se quedaba sin respuesta: nada le permitía a Alma contestar con un no claro según las reglas.
**Arreglo mínimo:** dueño y plazo los pone el código; sin dueño la frase no sale; la vencida sube a Juan como urgencia (origen «promesa», nivel 1) con el texto del huésped y una respuesta propuesta; si nadie responde, Alma contesta una vez con las reglas, sin volver a prometer y sin pasar el presupuesto (en 0); el estado de las amenidades entra a la base de conocimiento.
**Escalón de la pirámide:** diseño (promDueno_, promPlazoMin_, promdValidar_, la tarjeta) más check (.github/promesas-dueno.js en estandares.yml).

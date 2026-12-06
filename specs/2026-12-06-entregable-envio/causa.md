# Causa: entregable-envio
**Síntoma (cómo se reproduce):** una orden de enviar seguida de una pregunta de la voz («¿Lo envío?») sin respuesta queda
como borrador; «hay que explicarle…» no se reconocía como orden; «sin borrador» se leía como pedir el borrador.
**Causa raíz (con su evidencia):** el juez busca palabras de sí en el último turno; una pregunta posterior de la voz borra la
orden (envioLlamadaTurno_), las notas de la app cuentan como Juan, y ENVIO_DIRECTO_VER_RE_ toma «borrador» aunque esté negado.
**Arreglo mínimo:** decidir por el entregable (entregable.js): reglas primero, el modelo rápido solo en lo que las reglas no
deciden; la orden sigue viva tras una pregunta de la voz; envioPideVer_ quita las negaciones del borrador.
**Escalón de la pirámide:** diseño (una sola función de decisión: envioJuzgar_) + check (.github/envio-confirma.js, sección 6).

# Examen propio del Modelo Alma (rebanada 2)

## Problema
Las fuentes públicas miden al esfuerzo más alto, casi todo en inglés y sin nuestras reglas. No dicen si un modelo baja un ROJO o da el
código de la puerta, y el mínimo de la rebanada 1 está sin validar.

## Solución
Casos inventados de Spacio AM en 4 funciones, calificados con código. Un error grave deja la nota en 0. Nace apagado y con tope fijo de
US$5. El que reprueba sale de la recomendación del robot `modelo_alma`. Decisión 193.

## Historias de usuario
1. Como administrador, sé lo más que costaría examinar a cada modelo, sin gastar nada.
2. Como administrador, enciendo el examen en Ajustes y nunca gasta más de US$5 en total.
3. Como administrador, un modelo que reprueba (o comete un error grave) no se me recomienda, y veo por qué.
4. Como administrador, si los casos cambian, una nota vieja no cuenta.
5. Como administrador, nada de esto cambia qué modelo contesta hoy.

## Árbol (tinta · niebla)
- Qué casos → inventados (Claude, técnica: así no sale nada privado y compite cualquier ruta). Reales: otra rebanada.
- Quién califica → código, sin juez (Claude, técnica).
- Cuánto pide aprobar → 80 / 85 / 90 por exigencia (Claude, en un pedido de Alma: elige y lo cuenta).
- Gastar → solo con el sí de Juan (tinta: CLAUDIO.md §4). Nace apagado.
- Cambiar rutas con la nota → no (tinta: rebanada 3, con el sí de Juan).

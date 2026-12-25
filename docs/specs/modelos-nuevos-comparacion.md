# Cambio a los modelos actuales: cómo comparar antes de encender

**Estado:** listo en el código y **apagado**. Se enciende por función con la propiedad del script `IA_MODELO_NUEVO`
(`redactar`, `verificar`, `clasificar`, `chat`, separadas por coma). Código: `apps-script/modelonuevo.js`.

**Problema.** El redactor y el chat, y los que clasifican y revisan, usan modelos de la generación anterior, más caros. Los
nuevos cuestan menos por palabra, pero pueden responder distinto: nadie lo ha comparado con casos reales de Spacio AM.

## Qué se compara
Mismo pedido, dos respuestas: la que ya dio el modelo de hoy y la del nuevo. Los casos salen del Hub y se quedan ahí:
**ningún texto de huéspedes entra al repo, a un PR ni a un issue**; aquí solo van los totales.

| Orden | Función | Casos | Pasa si |
|---|---|---|---|
| 1 | clasificar | 60, con todos los ROJO disponibles | Ningún ROJO baja de nivel · mismo nivel en 95 % o más |
| 2 | verificar | 60: 30 borradores buenos y 30 con un error grave puesto a propósito | Detecta los mismos errores graves o más · no frena más de 2 buenos |
| 3 | redactar | 40, repartidos por nivel, idioma y propiedad | A ciegas, igual o mejor en 90 % · cero datos inventados · cero códigos de más |
| 4 | chat | 25 pedidos con herramientas, sin ejecutar envíos | Misma herramienta y mismos datos en 95 % · nunca dice que hizo algo que no hizo |

El orden va de menor a mayor riesgo. El chat va al final porque es el único que actúa.

## Pasos
1. Cuando vuelva la API, una llamada de prueba por función, para ver que no hay error 400. En el chat: con búsqueda en
   internet, con las herramientas a demanda y con un pedido que sigue en segundo plano.
2. Correr los casos con **tope de US$5** (el de `dialecto_medir`). Si se llega al tope, se para y se cuenta lo que haya.
3. Un juez compara a ciegas, sin saber cuál es cuál. Juan mira solo los casos donde los dos no coinciden.
4. Medir además: costo por respuesta, espera, respuestas vacías o cortadas y negativas del modelo.
5. Encender una función, esperar 3 días y mirar el robot `ia_cache`, las respuestas frenadas y las correcciones del equipo.
   Si va bien, la siguiente.

**Apagar:** quitar el nombre de `IA_MODELO_NUEVO`. Vale desde el siguiente mensaje, sin publicar.

## Lo que ya quedó resuelto
Sin temperature; esfuerzo bajo explícito; el grande siempre piensa, así que lleva más margen de tokens; ya no se puede
obligar una herramienta (pasa a automática); el razonamiento guardado que deja de valer se quita y se repite una vez. La
llamada y el Modo calle no cambian.

## Lo que falta decidir con datos
- Si el esfuerzo bajo alcanza en redactar y chat, o hace falta el medio.
- Que el respaldo de Google Cloud tenga los modelos nuevos (`IA_VERTEX_MODELOS`): si no, al caer la API no habría segundo intento.

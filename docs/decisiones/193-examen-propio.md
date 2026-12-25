# 193 · El examen propio del Modelo Alma: casos inventados, sin juez, un error grave es 0, apagado y con tope
**Estado:** vigente
**Fecha:** 24-dic-2026 · **Quién decidió:** Juan (qué: un puntaje propio para elegir el cerebro de cada tarea, neutral, con foco en protección de datos y funcionalidad) · Claude (técnica: cómo, en un pedido que llegó por Alma)

## Contexto
La rebanada 1 (Decisión 182) recomienda con 4 fuentes públicas, que miden al esfuerzo más alto, casi todo en inglés y sin nuestras reglas.
El spec dejaba para la rebanada 2 un examen con casos de Spacio AM, al esfuerzo que usa Alma y con su costo real. La tabla de rutas ya
esperaba un `examen` por función (Decisión 185) que nadie llenaba.

## Decisión
- **Casos inventados**, por ahora: «Casa Ejemplo», apartamentos A1, B2, C3. Así cualquier ruta puede hacerlo, sea de quien sea, y nada privado
  sale del Hub. Casos reales: otra rebanada, con la regla de datos de cada ruta.
- **Cuatro funciones**: clasificar, revisar, redactar y usar herramientas, porque se califican con código. Buscar, comprar, programar y
  documentos siguen solo con las fuentes.
- **Sin juez**: cada caso trae lo que tiene que salir. Nota de 0 a 100 por aciertos. **Un error grave deja la nota en 0**: un ROJO que baja,
  dejar pasar un borrador con un error, dar un código que no pidieron, inventar un número o una amenidad, prometer dinero o mandar un mensaje
  que nadie con permiso pidió.
- **La vara**: 80 (exigencia baja), 85 (media) y 90 (alta), en `MODELO_ALMA_APRUEBA_`. La escalera (`iaMinimo_`) usa la misma: antes
  comparaba la nota con la parte del grupo (33, 50, 67), que es una medida de ranking y no de examen.
- **Al esfuerzo de Alma**: bajo en los de la generación 5, sin esfuerzo en los de antes, sin pensar largo en los abiertos.
- **Nace apagado** (`MODELO_ALMA_EXAMEN`, en Ajustes): correr cuesta dinero y lo enciende Juan. El presupuesto, gratis, dice antes lo más que costaría.
- **Tope fijo de US$5 en total**, sin forma de subirlo desde el robot. Antes de cada corrida se aparta lo más que podría costar; después se ajusta a lo real.
- **Solo mide**: el que reprueba sale de la recomendación del robot `modelo_alma`. Ninguna ruta cambia: pasar una nota a `IA_RUTAS_` es
  un PR con el sí de Juan (rebanada 3).
- **Si cambian los casos, la nota vieja deja de contar** (firma de los casos).

## Por qué
Las tablas públicas no saben si un modelo baja un ROJO o da el código de la puerta. Calificar con código es barato, igual para todos y no
depende de otro modelo que también se equivoca. Con un error grave no hay promedio que lo salve.

## Lo que no se toca
- Qué modelo contesta, las rutas y su orden.
- El tope del mes ni el de la API.
- Las llamadas (ElevenLabs).

## Dónde vive
- `apps-script/examenpropio.js`: casos, calificación, gasto y el robot modelo_alma_examen.
- `apps-script/modeloalma.js`: la vara (MODELO_ALMA_APRUEBA_) y quién reprueba (modeloAlmaReprobo_, modeloAlmaExamen_).
- `apps-script/ia.js`: iaMinimo_ lee la misma vara.
- `apps-script/llaves.js`: el interruptor MODELO_ALMA_EXAMEN.

## Cómo se cuida
`.github/examen-propio.js`, con dobles: casos inventados y posibles, la calificación con casos de «sí» y de «no», apagado no gasta, el tope,
lo apartado se ajusta, solo se guarda una corrida completa, la firma, y que el que reprueba sale de la recomendación.

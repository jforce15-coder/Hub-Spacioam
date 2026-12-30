# 102 · Ruta propia: una sola puerta para generar, y Higgsfield solo para lo complejo
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

La completa la Decisión 254 (`254-tres-rutas-de-video.md`, 30-dic-2026): Seedance y Meta también por su API oficial, y quien pide nombra
el motor. Sin motor nombrado, todo lo de aquí sigue igual.

## Contexto
El estudio de la Ruta propia (specs/2026-12-17-generacion-propia/) comparó Higgsfield con Google directo y Wan: en fotos,
Nano Banana 3 empata con Nano Banana Pro y cuesta un tercio; en video simple, Wan cuesta de 4 a 10 veces menos que Seedance
pero obedece menos el guion. Juan eligió la opción A:

> «Sí, vamos por partes con la generación propia.»

Es decir: fotos directo a Google ya (siempre el Nano Banana más nuevo), videos simples con Wan, Higgsfield para lo complejo,
y con un mes de datos decide si cancela el plan Plus.

## Decisión
- **Una sola función genera imágenes** (`generarImagen_`) y **una sola genera videos simples** (`generarVideo_`), las dos en
  `apps-script/generador.js`. Ninguna otra parte del código llama a un generador.
- **Imágenes: Google directo** con `GEMINI_KEY` si existe; si no, por Vertex AI con la cuenta de servicio del cerebro
  (17-dic-2026: `GEMINI_KEY` no estaba en las Propiedades; la cuenta del cerebro ya paga BigQuery y Vertex). El modelo sale de la propiedad `GEN_IMAGEN_MODELO` (para pasar al más nuevo
  sin tocar código) y luego de `GEN_IMAGEN_MODELOS_`, del más nuevo al anterior conocido; si uno no existe, el siguiente.
- **Videos simples: Wan** por Alibaba Model Studio (DashScope) con `DASHSCOPE_API_KEY` (Ajustes › Llaves). Sin la llave, la ruta
  de hoy (Higgsfield desde una sesión), sin romper nada y anotado.
- **Higgsfield solo para lo complejo**: el chef del día (Seedance) y lo que se revisa cuadro por cuadro. Se genera desde una
  sesión (Higgsfield no tiene API para el Hub) y se anota con el robot `generacion_anotar` (créditos, sin dólares).
- **Cada generación queda en IA_USO** como «Generación · <imagen|video> · <ruta>» (`gastoGenFuncion_` de gasto.js es el
  único que arma ese nombre). No cuenta como tokens de Claude: va a Google u Otros de Alma. A los 30 días de la primera, el
  Reporte del día trae la comparación por ruta y si conviene el plan.
- El plan de Higgsfield no se toca: lo decide Juan con esos datos.

## Por qué
Una sola puerta permite cambiar de modelo o de proveedor en un lugar, y que el gasto salga completo: si cada página llamara a
su generador, el modelo más nuevo y el registro se escaparían. El respaldo al anterior conocido evita que un cambio de nombre
de Google deje al sistema sin imágenes.

## Lo que no se toca
- La voz (ElevenLabs) y las voces nuevas por GPU.
- El chef del día sigue con Seedance y su revisión de fotogramas (apps-script/recetariochef.js, tools/recetario-clip.js).
- La suscripción de Higgsfield.

## Dónde vive
- `apps-script/generador.js`: generarImagen_, generarVideo_, generarVideoEstado_, genAnotarHiggsfield_, genComparar_ y el
  robot (generar_imagen, generar_video, generar_video_estado, generacion_anotar, generador_estado, generacion_comparar).
- `apps-script/gasto.js` (gastoGenFuncion_, gastoGen_, gastoGenLineas_) y `apps-script/reportedia.js` (la tarjeta).

## Cómo se cuida
`.github/generador.js` falla si otro archivo del código llama directo a un generador de imágenes o videos (Gemini con salida
de imagen, Imagen, Veo, Nano Banana, DashScope, fal, OpenAI Images, Replicate, Stability, la API de Higgsfield), y prueba con
dobles el respaldo de modelos, el error de facturación, la ruta de hoy sin llave, el gasto una sola vez y la comparación.

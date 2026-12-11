# 036 · El Hub apaga las protecciones de contenido y moderación de ElevenLabs
**Estado:** vigente
**Fecha:** 11-dic-2026 · **Quién decidió:** Juan (pedido por Alma, #1564: «apagar en el agente de Alma las protecciones de contenido y moderación… porque cortan llamadas normales del dueño»); cómo se cuida, Claude (técnica)

## Contexto
Estaban prendidas a mano en ElevenLabs (contenido: sexual, violence, harassment, self_harm, profanity; moderación: sexual, violence, harassment, harassment_threatening; todas colgaban en streaming). Cortaron a Juan el 18-nov («Violence», #826) y el 11-dic en el saludo («Harassment» 0.895 > 0.8). El Hub solo las mostraba.

## Decisión
`vozProteccionAplicar_` deja cada categoría de content y moderation con is_enabled:false (guarda umbral, modo y acción); `vozProteccionAlDia_` no da por buena una categoría prendida; la sincronización de cada 30 min y la lectura diaria las vuelven a apagar. Vale para Alma y para Claudio. El enfoque y las otras personalizadas no se tocan. La protección de las instrucciones sigue como estaba (apagada, 16-nov).

## Por qué
Son de todo el agente y no saben quién habla; colgar en falso a un huésped también es malo; lo que Alma dice ya lo cuidan su prompt y sus reglas de privacidad.

## Lo que no se toca
No las prendas a mano en ElevenLabs (el Hub las apaga en menos de un día). No quites el apagado de `vozProteccionAplicar_` «para respetar lo que está en ElevenLabs». Para volver a probarlas se cambia `VOZ_PROTECCION_CONTENIDO_` a true en un PR con evidencia de llamadas.

## Dónde vive
`apps-script/vozproteccion.js`

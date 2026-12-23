# 113 · Reseñas difíciles: análisis el mismo día, respuesta pública a los 10 días con el sí de Juan
**Estado:** vigente
**Cambió:** desde el 22-dic-2026 la respuesta pública sale sola (Decisión 168, docs/decisiones/168-resenas-dificiles-se-responden-solas.md); lo demás sigue igual.
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (10 y 12-dic-2026: qué es una reseña difícil, cuándo se responde, el tope y
el reporte al socio) · Claude (técnica: cómo)

## Contexto
Una reseña de 1 ★ de una propiedad llegó sin que nadie la viera y sin respuesta del equipo (#1524). Ya existía el aviso de
reseña negativa (el análisis con la apelación). Faltaba la rutina completa para todas las propiedades: el plan de acción,
la respuesta pública y el reporte para el socio (#1878).

## Decisión
- **Reseña difícil** = nota TOTAL de 3 ★ o menos (no por categoría).
- **El mismo día** que llega, Alma le da a Juan el análisis (apelación) y el **plan de acción** (una acción por categoría de
  3 ★ o menos, con Epi, un proveedor, el equipo o el anuncio). El plan **solo se propone**: con «hazlo» se agenda en Epi; a
  un proveedor no se le escribe sin el sí de Juan.
- **Tope del plan**: 5 % del ingreso bruto mensual promedio de los últimos 3 meses de la propiedad en la hoja de Mi. Si la
  hoja no tiene la propiedad, Alma no inventa: le pregunta a Juan el tope.
- **A los 10 días** de publicada la reseña, Alma le propone a Juan la respuesta pública en **tono general** (agradece,
  reconoce sin discutir, dice que el equipo ya mejoró; sin detalles, nombres, montos ni fechas). Se publica **solo** con su
  «publícala» (`ver_resenas` con `responder`). Nunca se publica sola. Después de 25 días ya no se propone (vence el plazo).
- **El reporte para el socio** se lo da Alma a Juan solo cuando él lo pide, sin el nombre del huésped, sin el comentario
  literal y sin montos. Ninguna herramienta lo envía.

## Por qué
Responder en caliente suena a pelea; a los 10 días el equipo ya trabajó en el problema y la respuesta lo puede decir. Lo
que sale a terceros (la respuesta pública, el socio, los proveedores) siempre pasa por Juan.

## Lo que no se toca
- Fuera de la respuesta pública (Decisión 168), ninguna función le escribe al socio o a un proveedor sin el sí de Juan.
- El tope sale de la hoja de Mi; si no está, no se estima.
- La respuesta pública no es otra herramienta: su nombre pagaría en el prompt de cada turno.

## Dónde vive
- `apps-script/resenas.js`: resenaPlan_, resenaTope_, resenaSocioTexto_, resenasResponder_ (desde aprender() cada
  hora por medio de resenasNegativasAvisar_, máximo 2 por corrida, sin WhatsApp), responderResena_.
- `apps-script/agente.js`: ver_resenas (la respuesta pública y el reporte para el socio van en sus opciones).
- Prueba: `.github/resenas.js`.

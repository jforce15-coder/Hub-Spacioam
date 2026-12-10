# 028 · Segunda mirada limpia antes de que salga lo que Juan manda
**Estado:** vigente
**Fecha:** 10-dic-2026 · **Quién decidió:** Juan («Segunda mirada con contexto limpio antes de enviar, gastar o publicar», ajustes
del mapa «Una conversación con Alma», de lo que adaptamos de Chase AI); el diseño, Claude (técnica)

## Contexto
Lo que sale a huéspedes ya pasaba por su verificador (`verificar_`, Código.js). Lo que sale por orden de Juan (equipo, contactos,
correos) solo pasaba por el juez de envíos dentro del mismo turno, que ve toda la plática y puede arrastrar su confusión.

## Decisión
- Justo antes de salir, al terminar la ventana para deshacer (`envioEsperaProcesar_`, envioespera.js; también «Mándalo ya»),
  cada mensaje pasa por `segundaMirada_` (segundamirada.js): otro Claude (el clasificador) que **no ve la conversación**, solo
  lo que pidió Juan en ese turno (`meta.juan`), a quién va y el mensaje.
- Frena solo 4 cosas: (1) un dato concreto que contradice lo pedido, (2) va claramente a otra persona, (3) dice lo contrario,
  (4) datos privados de otra persona sin que Juan los pidiera. Estilo, tono o largo nunca frenan.
- Si frena: la fila queda «retenido», el texto vuelve a borrador y Juan recibe el aviso con push («Detuve el mensaje para X
  antes de salir: … ¿Lo mando así o lo corrijo?»).
- **Ante la duda sale**: sin respuesta válida o con error, el mensaje sigue (Juan ya lo aprobó).
- La propiedad `SEGUNDA_MIRADA = 0` la apaga. Con `ENVIO_ESPERA = 0` (sin ventana) no hay segunda mirada.
- Gastar y publicar: los pagos ya esperan el sí de Juan y unir cambios tiene su compuerta; por ahora la segunda mirada cubre los envíos.

## Por qué
Lo que sale por orden de Juan llega a personas reales; un error de persona u hora no se deshace después de salir.
Por qué no ve la plática: Una mirada «limpia» encuentra lo que el turno ya no ve: si la conversación se confundió de persona u hora, el mismo contexto
repite el error. Con solo el pedido y el mensaje, la diferencia salta.

## Dónde vive
- `apps-script/segundamirada.js`
- `apps-script/envioespera.js`
- `.github/chase-ajustes.js`

## Lo que no se toca
- No la pongas a frenar por estilo: Juan ya aprobó el mensaje; frenar de más es peor que el error raro.
- No le pases la conversación entera: deja de ser limpia.

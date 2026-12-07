# 014 · Alma no une sola un cambio que debilita sus propias revisiones
**Estado:** vigente
**Fecha:** 7-dic-2026 · **Quién decidió:** Juan

## Contexto
Juan pasó un video sobre equipos de agentes (los 1 000 agentes que escribieron la prueba de Fermat): las pruebas sirven de
verificador solo si los agentes no las pueden editar; si no, un agente reescribe la prueba hasta que pase y el código
sigue roto. Alma une sola en dos casos: el pedido de Juan que necesitó un cambio (escalar.js) y el equipo de ahorro
(gasto.js). En los dos, el mismo PR podía cambiar la prueba que lo revisaba y salir en verde.

## Decisión
Cuando Alma une sola, un PR que borra, mueve o cambia líneas de una revisión (`.github/` o `Pruebas/` de la app), o le
agrega algo que la apaga (continue-on-error, «|| true», «if: false», «exit 0», process.exit(0), «fallo = 0»), no se une:
espera el «une» de Juan. Agregar pruebas nuevas (archivos nuevos o líneas nuevas) sí se une solo. El «une» de Juan no
pasa por esta regla.

## Por qué
Una revisión en verde vale porque nadie la acomodó al cambio. Juan dijo «sí» a esta regla el 7-dic-2026.

## Lo que no se toca
No quites la llamada a unirTocaPruebas_ de escalar.js ni de gasto.js, y no la pongas en el «une» de Juan (unirCambio_):
ahí manda Juan. Si un archivo no se puede ver (GitHub no da el cambio), la respuesta es esperar a Juan, no unir.

## Dónde vive
- `apps-script/unir.js` (unirPruebasTocadas_, unirTocaPruebas_)
- `apps-script/escalar.js` (escalarUnir_)
- `apps-script/gasto.js` (equipo de ahorro)
- `.github/verificador-intocable.js` (la prueba)

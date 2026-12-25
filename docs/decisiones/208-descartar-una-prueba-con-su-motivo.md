# 208 · Una prueba se descarta con su motivo, escrito o en nota de voz
**Estado:** vigente
**Fecha:** 25-dic-2026 · **Quién decidió:** Juan (qué: «agregar una opción para descartar pruebas. El usuario debe poner un motivo vía texto o nota de voz») · Claude (técnica: cómo)

## Contexto
En Pruebas solo se podía elegir, dar «Tu versión» o anotar. Una prueba que ya no interesa se quedaba en «Por elegir».

## Decisión
1. «Más» › **Descartar la prueba** abre la barra píldora con «¿Por qué la descartas?». Mandar el motivo es descartar: texto o
   nota de voz. Sin motivo, ni la pantalla ni el Hub la descartan (una foto sola no es un motivo).
2. El motivo es una nota de Juan con `descarta`: viaja por la cola sin pérdidas de las notas de voz (también el texto), con su
   `cid`; sin conexión se guarda en el aparato y sale sola.
3. La prueba sale de Pruebas, de Pendientes y de `pruebas_para_juan`. **No se borra**: queda en el Archivo de Novedades.
4. Si la prueba cambia después (guion nuevo o prototipo reemplazado), vuelve como nueva.
5. La sesión recibe «Juan descartó la prueba. Su motivo: …» (quien_espera «sesión»).

## Por qué
El motivo es lo que sirve para no volver a proponer lo mismo. Guardarlo como una nota reusa lo que ya no pierde nada.

## Lo que no se toca
- No descartes sin motivo ni borres la prueba al descartarla.
- No guardes el descarte aparte de la nota: `pruebaDescartada_` lo lee de ahí, y por eso una prueba que cambia vuelve sola.

## Dónde vive
- `js/sa-prueba.js` (pintarDescarta, descartar, descartada)
- `apps-script/pruebaguiada.js` (pruebaDescartada_, pruebaNotaGuardar_, pruebaParaSesion_) · `apps-script/pruebahistorial.js` (phArchivoDe_)
- `.github/pruebas-guiadas.js` · `.github/pruebas-historial.js`

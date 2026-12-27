# 159 · El Botón Record único: redondo, con su LED, se mueve con la voz ; en las pruebas y en «Contestar con voz»
**Estado:** vigente
**Fecha:** 25-dic-2026 (lo eligió Juan el 18-dic-2026) · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Cada pantalla tenía su propio micrófono: el de las pruebas, el del chat, el del cuadro de Alma, el de «Contestar con voz».
Juan pidió unificar «Record, Send, Los 4, la roca» (Decisión 136) y eligió en su banco el **A · Consola**: la tecla física con
LED, como las del área de música. Lo corrigió: el mismo estilo, todo igual, pero **redondo**; chico, mediano y grande son
círculos y la píldora es una **píldora completa** con ícono + «Record» (nunca un cuadrado de esquinas redondeadas). Y que
**reaccione con la voz**: mientras graba se agranda y se achica con lo que dice la persona, como el micrófono de las pruebas.

## Decisión
Una sola pieza: **`js/sa-record.js`** (`SAPiezas.record`, `SARecord`). Liviana y sin dependencias, para que la carguen
también las páginas sin sa-nav.
- **Números** en `ds/tokens/piezas.json › record` (tamaños, LED, colores); `tools/piezas-generar.js` escribe el bloque PIEZAS
  de `js/sa-record.js` y `PiezasTokens.Record` de la app (Swift).
- **Forma:** círculos (`border-radius: 50%`) y píldora (`999px`). Chico 40, mediano 48, grande 72, píldora de 44; todo con
  44 de toque (el chico con un área invisible).
- **Cuerpo Consola:** mate oscuro, borde negro, sombra de tecla física; al apretar baja 1,5 px.
- **LED fijo, sin parpadeo:** apagado; rojo grabando; ámbar mientras una nota de voz quedó guardada en el teléfono y todavía
  no llega al Hub (la cola sin pérdidas de las pruebas lo prende y lo apaga al llegar).
- **Se mueve con la voz** con la gelatina de la roca (`SANav.gelatina`); nunca otra fórmula. Con «Reducir movimiento», solo
  el LED. Al grabar el ícono pasa al cuadrado de detener.
- **Dónde está hoy:** las pruebas (barra píldora y pantalla completa) y «Contestar con voz» (píldora «Record»); el dictado
  (`SAComp.dictar`) ya sabe moverlo (`boton`).
- **Los chats, todavía no:** ahí el micrófono es la Nota de voz del trío junto a Enviar (`162-trio-junto-a-enviar.md`), con
  botones de 28 a 44 px que Juan eligió mirando. Vestirlo de Record cambia ese lugar: se decide en su propio banco.
- **Junto al pedal del Estudio:** la pieza Grabar (el pedal, SAPiezas.grabar, Decisión 136 parte 2) sigue siendo el botón grande
  del Estudio y de la mesa de trabajo de Los 4, con su anillo y su cuenta. El Botón Record es el de las notas de voz y el
  dictado en las pruebas y los avisos. Juntar los dos en una sola pieza es el siguiente micro.
- **Lo que hace cada uno** (dictar o nota de voz) lo decide su lugar; el botón es uno. Tocarlo otra vez mientras graba
  siempre para y guarda (nunca tira lo dicho).
- **Sus propios tamaños**, no los de la escala común de la Decisión 136 (16 · 24 · 44 y píldora de 36): Record es un botón
  para tocar con su LED, no un ícono; por eso 40 · 48 · 72 y la píldora de 44.
- **El nivel de la voz** se cuenta en un solo lugar (SARecord.nivel: RMS × 6 / 2,6, las unidades de la llamada).
- **Sin pérdidas, hoy, en las pruebas:** las notas de voz de las pruebas se guardan primero en el teléfono (la cola
  alma-notas-voz) y el LED queda ámbar hasta que llegan. El dictado del chat pasa a texto al momento y «Contestar con voz»
  todavía guarda directo en el Hub: pasarlos por la cola es el siguiente micro.

Lo revisa `node .github/record-unico.js` (paso en estandares.yml): la fuente, la forma redonda, la pieza corriendo, las
pantallas que la usan y que **nadie dibuja otro micrófono** (lista cerrada con tope por archivo, que solo puede bajar; con
dobles).

## Por qué
Un micrófono por pantalla se veía y se movía distinto en cada lugar, y cada copia se arreglaba por separado. Con una pieza,
lo que Juan eligió mirando (A · Consola, redondo, vivo con la voz) es lo mismo en todas partes y una revisión impide que
vuelva a nacer otra copia.

## Dónde vive
- `js/sa-record.js`: la pieza (SAPiezas.record, SARecord.vestir, SARecord.estado, SARecord.vivo).
- ds/tokens/piezas.json › record y `tools/piezas-generar.js`: sus números.
- `js/sa-prueba.js` (recCls, micIco, nvLed), `js/sa-compositor.js` (o.boton) y `js/sa-destino.js` (la píldora): las
  pantallas que la usan.
- `.github/record-unico.js`: la revisión.

## Lo que no se toca
- La forma redonda y la píldora completa.
- El LED sin parpadeo.
- La gelatina compartida de la roca.
- La cola de notas de voz es una sola (`alma-notas-voz`, js/sa-prueba.js): las notas pendientes en los teléfonos no se pierden.

## Lo que sigue (siguiente micro)
- El banco de los chats: el trío con el Botón Record chico, para que Juan lo vea.
- Pasar a la pieza los micrófonos que quedan en la lista cerrada de la revisión (index.html, Notas, Mapas, el Creador, la Sala
  y el perfil del oficio). Silenciar la llamada (`#b-mudo`, alma-chatvoz) y la marca de oyendo no son Record.
- La app de iPhone: `PiezaRecord` en SwiftUI con `PiezasTokens.Record` (Circle o Capsule), en el Navegador y en Sesiones.
- Contestar con voz por la cola sin pérdidas (hoy guarda directo en el Hub); el LED ámbar también ahí.

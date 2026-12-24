# 198 · La isla es de Los 4: lo que pide algo entra con una palabra y queda en un número
**Estado:** vigente
**Fecha:** 24-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo y los tiempos)
**Cambia en parte:** la 058 (un aviso ya no se queda en la isla hasta que se contesta), la 100 (el avance ya no rota con texto), la 104 (el
aviso de apagados con pendientes pasa al número), la 108 (en el iPad, la palabra corta va en la franja) y la 154 (el Resumen también pasa al
número y ya no le cede el lugar al avance).

## Contexto
Juan: «aparecen muchísimas notificaciones… ya nunca se miran los 4 fantásticos porque siempre está en notificación… tapan la señal, el
texto no sale completo, se mira cortado… en la forma más minimizada, tal vez poner iconos o textos rápidos… si el usuario hace clic, pues ya
se expande». Medido en un inicio cargado (dos pedidos en camino, un permiso y el resumen): Los 4 se veían el 0 % del tiempo. El avance de un pedido y todo lo
que pedía algo eran un texto fijo en la isla, y Los 4 o el texto nunca salen juntos (Decisión 142).

## Decisión
1. **En reposo se ven Los 4.** Se quedan sin tiempo solo Alma misma (Decisión 059) y algo en vivo que la persona empezó (`sigue`).
2. **Lo que pide algo entra con una palabra corta y entera** («Decide», «Te toca», «Para ti») unos 10 s y queda en **el número junto a
   Los 4** hasta que se resuelve. Entra uno cada 10 minutos; los demás suman callados. Lo urgente entra siempre. El mismo aviso no se repite.
3. **El avance no se escribe:** quien de Los 4 lleva el pedido se ve trabajando; atorado, con su aro ámbar. Tampoco salen con texto el paso, el
   «terminó» ni el «se trabó» de Los 4.
4. **Tocar** la palabra o el número abre la tarjeta con el texto completo («1 de 3», «Siguiente») y desde ahí el detalle. Tocar a Los 4
   sigue abriendo sus pestañas (Decisión 077).
5. **Un texto que no cabe no se corta:** sale su palabra. Con isla de verdad o muesca siempre va la palabra, en el lugar de Los 4 y sin
   llegar a la hora; en el iPad y la computadora, en la franja.

## Por qué
El número no se va solo, así que callar la isla no pierde nada; y el movimiento de Los 4 dice «está avanzando» mejor que una frase cortada.

## Lo que no se toca
- No vuelvas a poner un estado de texto que se queda: `AlmaIslaReglas.seQueda` es la única lista de lo que puede.
- No saques algo del número por tiempo: solo al resolverse o cuando quien lo puso lo quita.
- La barra de estado del iPhone sigue escondida mientras se ve la fila de Los 4 (Decisión 087): eso no cambió.

## Dónde vive
- `js/alma-isla-reglas.js`: ENTRA, PALABRA, NUMERO, seQueda, palabra, llega, numero, numeroEn, cabe, formaCorta y conAvance.
- `js/alma-isla.js`: S.pend, anotarPend, numeroPoner, abrirPend, avanzar y vestir.
- `js/progreso-isla.js`, `js/resumen-isla.js`, `js/sa-destino.js` (senal) y `js/jam-vivo.js` (sigue).

## Cómo se cuida
`.github/isla-reglas.js` (12), `.github/progreso.js` y `.github/resumen-isla.js`.

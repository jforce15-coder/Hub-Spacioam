# 231 · En la app, la barra de arriba lleva la fecha y Los 4; la hora es la del aparato
**Estado:** vigente
**Fecha:** 28-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)
**Cambia en parte a:** la Decisión 211 (Los 4 siguen debajo de la isla; la barra ya no lleva nuestra hora en la app).

## Contexto
Con la Decisión 211 la barra de estado volvió a ser la de iOS y Los 4 bajaron a la Barra de arriba, centrados debajo de la isla. Ahí ya
vivía la Tarjeta de la hora, también centrada: quedaban uno encima de la otra. Juan, 28-dic-2026: «quedan superpuestos encima de la hora
que tenemos ahí arriba en la barra» y «si vamos a dejar la hora nativa… quitemos la hora de esta barra superior, para que no repitamos…
solo dejemos la fecha, que eso sí no lo tenemos en la nativa, y después dejemos esa barra a los 4 fantásticos».

## Decisión
- **En la app de iPhone y iPad nuestra hora se quita** de la barra: la enseña el aparato. Queda la **fecha**, a la izquierda, junto a Archivos.
- **iPhone de pie:** la fecha · Los 4 (con su número) · Notas y Ajustes. La hora de Guatemala y el clima salen de la barra; al tocar la
  fecha, la barra se abre y los muestra en el segundo renglón.
- **iPad:** la fecha y Guatemala a la izquierda y el clima a la derecha. Los 4 siguen al lado de la isla (Decisión 087) y el centro queda libre.

Lo técnico que eligió Claude (se puede cambiar):
- **Una sola cuenta.** `AlmaIslaReglas.hueco` dice qué ocupan Los 4 (esferas, número y lo que se toca) y `AlmaIslaReglas.arriba` reparte lo
  demás a los lados. Lo que no cabe no se pinta encima: espera a que la barra se abra.
- **`relojNativo`** decide si la hora se quita: en la app, menos en el iPhone acostado, donde iOS esconde su barra de estado. En una pestaña
  del navegador y en la computadora todo sigue igual, con la hora.
- El iPhone chico (sin isla ni muesca), de pie, sigue la regla de los demás: Los 4 van dentro de la barra. Al lado de la isla quedaban sobre
  Notas y Ajustes.
- El lugar del número se guarda siempre, para que la fecha no brinque cuando llega uno.
- **El saludo y el aviso** (Decisión 144) usan ese mismo centro: mientras están, Los 4 ceden igual que la fecha (`queSeVe` da «barra»).
- **Isla tapada** (Decisión 142): sin Los 4 a la vista, la fecha va al centro. No queda un espacio vacío.
- Lo que se toca del número empezaba después de la isla y tapaba parte del botón de Notas. Ahora empieza junto al número.
- Con una cocción en marcha, en el iPhone la cocción toma el lugar de la fecha si no caben las dos.
- **El clima va sin aire propio a los lados** (29-dic-2026). En el iPad mini (744 de ancho) entre el número de Los 4 y Notas quedan 74 px, y con
  su aire el clima medía de 72 a 86 según la temperatura: salía con «9°» y se quedaba fuera con «17°». Ahora mide de 57 a 71 y sale siempre. Al
  tocarlo, su fondo se ve igual que antes (lo completa una sombra a cada lado). Lo cuida `.github/los4-fila.js` (bloque 5).

## Por qué
Primer escalón de la pirámide: antes la isla y la barra calculaban su lugar cada una por su lado. Con una sola cuenta el encimado no se puede
escribir, en ningún tamaño.

## Lo que no se toca
- El dibujo, el tamaño y el lugar de Los 4 (Decisiones 087, 200 y 211).
- No vuelvas a centrar la fecha con Los 4 en la barra, ni le pongas su lugar en el CSS: sale de `arriba`.
- No vuelvas a poner nuestra hora en la app: ya está la del aparato.

## Dónde vive
- `js/alma-isla-reglas.js`: relojNativo, hueco, arriba, numeroEn y queSeVe.
- `js/alma-isla.js`: acomodar (mide y pone), enBarra.
- `alma/inicio.html`: las reglas de html.arriba-lugar y html.hora-nativa.
- `.github/los4-fila.js` (bloque 5), `.github/isla-reglas.js` (11 y 12) y `.github/barra-arriba-navegador.js` (el inicio de verdad).

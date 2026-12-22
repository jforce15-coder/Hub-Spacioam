# 152 · El reparto de Jam Studio: 20 % neto para Alma y el 80 % por algoritmo entre quienes tocaron
**Estado:** vigente
**Fecha:** 22-dic-2026 (lo eligió Juan el 14-dic-2026) · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Lo que se crea en Jam Studio va a ganar dinero por tres vías: la canción distribuida, el streaming de la sesión y lo
publicado en redes (specs/2026-12-14-jam-studio). Juan respondió, una por una, las preguntas del kit evaluar-idea
(registro «Jam Studio › Monetización»):

- El dinero entra a cuentas de Alma, empezando por la canción con un distribuidor que reparte solo.
- El 20 % de Alma es sobre lo **neto**: lo que de verdad le llega, después de plataformas y distribuidor.
- El 80 % se reparte entre quienes tocaron 5 min o más, por algoritmo: quien abrió 25 % fijo y siempre el que más se
  lleva; el resto por puntos, 40 % tiempo + 60 % reacciones (vistas, reacciones y comentarios) en los momentos de cada uno;
  piso de 5 %; sin reacciones propias ni de bots; cada uno ve su parte y la acepta antes de publicar.
- Si alguien publica con su propia cuenta, sus vistas son suyas y Alma cobra su 20 % solo por la canción («luego veremos una
  alternativa»).
- Las views en redes también se monetizan, con la misma regla.

## Decisión
Una sola pieza decide: `JamRepartoReglas` (`js/jam-reparto-reglas.js`), lógica pura que sirve a la página, a la app y a
`node`. Nadie calcula un reparto a mano ni en otro archivo. La cuida `node .github/jam-reparto.js` (paso en estandares.yml).

Lo técnico que eligió Claude (cambiable; ninguno cambia lo que Juan eligió):
- **Enteros:** partes en puntos básicos (10 000 = 100 %) y dinero en céntimos. Alma 20 % hacia abajo; los céntimos que
  sobran del redondeo van a la parte más grande (quien abrió).
- **Quien abrió también toca:** tiene su 25 % fijo y además sus puntos del 75 % restante. Si alguien queda por encima, lo
  que pasa vuelve a quien abrió (pueden empatar; nadie lo pasa).
- **Reacción:** el promedio de la parte de cada tipo (vistas, reacciones, comentarios) que tuvo algo, para que las vistas
  (muchas) no tapen a los comentarios. Sin reacciones válidas, los puntos van solo por tiempo.
- **Bots:** una reacción cuenta solo si viene marcada como «no es bot» (`bot: false`); la propia nunca cuenta.
- **Piso:** lo que le falta a quien quedó bajo el 5 % sale de lo que los demás tienen por encima del piso, en proporción (no
  cambia quién va primero). Con más de 20 personas el piso baja a partes iguales.
- **Ajuste de común acuerdo:** vale si suma 100 %, respeta el piso y quien abrió sigue con lo más (empate vale). Cada
  aceptación guarda la huella de las partes que vio: si cambian, todos aceptan de nuevo.
- **Qué redes primero:** YouTube y TikTok (seguía en niebla; el pedido llegó por Alma y Claudio eligió la recomendada).

## Por qué
- Es dinero de varias personas: si cada pantalla o script hiciera su propia cuenta, tarde o temprano dos dirían cifras
  distintas. Una sola función, con su prueba, hace que el reparto sea el mismo en todos lados y se pueda auditar.
- En enteros no se pierde ni se inventa un céntimo: lo que entra es exactamente lo que se reparte.
- Lo que Juan eligió queda escrito en un check: nadie lo cambia sin que falle una revisión.

## Lo que no se toca
- El 20 % de Alma sobre lo neto, el 25 % fijo de quien abrió, que quien abrió siempre se lleve lo más, el 40/60, el piso de
  5 %, los 5 min para entrar, sin reacciones propias ni de bots, y aceptar antes de publicar: solo con el sí de Juan.
- Que el reparto se calcule solo en `JamRepartoReglas`.

## Dónde vive
- `js/jam-reparto-reglas.js` (la regla), `.github/jam-reparto.js` (la revisión), paso en `.github/workflows/estandares.yml`.
- El glosario («Reparto de Jam Studio») y la rebanada T10 del spec de Jam Studio.

## Lo que sigue esperando a Juan
- Abrir la cuenta del distribuidor (tiene costo anual): su sí aparte.
- Ojo con Content ID del distribuidor: que no reclame los videos de la propia Alma (se ve al abrir la cuenta).
- La alternativa al 20 % cuando alguien publica con su cuenta.

## Consecuencias
- T10 del spec (libro de ingresos con una sola función de reparto) tiene su regla lista; falta el libro de la sesión (T5)
  que le dé el tiempo y las reacciones de cada uno, y la pantalla «Tu parte» (T6).
- Cambiar un porcentaje es cambiar una constante de `JamRepartoReglas` y su línea en `.github/jam-reparto.js`, con el sí de
  Juan.

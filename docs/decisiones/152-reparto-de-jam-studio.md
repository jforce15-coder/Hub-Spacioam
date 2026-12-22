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
- **Enteros:** partes en puntos básicos (10 000 = 100 %) y dinero en céntimos (solo enteros seguros). Alma 20 % hacia abajo;
  los céntimos que sobran del redondeo van a la parte más grande (quien abrió).
- **Quien abrió también toca:** tiene su 25 % fijo y además sus puntos del 75 % restante. Si alguien lo pasa, quedan
  **empatados** en el nivel donde lo que sobra, sumado a quien abrió, lo deja igual: así tocar más nunca da menos parte.
- **Los 5 min valen para todos,** también para quien abrió: si tocó menos y hubo otros, no hay propuesta
  (`anfitrion_corto`) y lo decide Juan. Tocando sola o solo, se lleva todo.
- **El momento de cada uno lo da el Director automático** (`JamVivoReglas.director`, Decisión 134): una reacción es de quien
  estaba en pantalla; con «Tocan juntos» o «Silencio» no se anota a nadie.
- **Reacción:** el promedio de la parte de cada tipo (vistas, reacciones, comentarios) que tuvo algo, para que las vistas
  (muchas) no tapen a los comentarios. Sin reacciones válidas, los puntos van solo por tiempo.
- **Qué no cuenta:** las de bots (una reacción cuenta solo si viene marcada `bot: false`), la propia, las de quienes tocaron
  en la misma sesión (entre ellos tampoco) y las repetidas: una por persona, tipo y momento.
- **Piso:** lo que le falta a quien quedó bajo el 5 % sale de lo que los demás tienen por encima del piso y de lo que quien
  abrió tiene por encima de su 25 %, en proporción. Los 25 % de quien abrió no se tocan: con 17 personas o más el piso baja
  a lo que cabe en el 75 % (`R.pisoPara`).
- **Datos malos dicen qué pasó:** lista vacía, ids repetidos o segundos que no son un entero devuelven su error; nunca se
  borra a nadie en silencio. Una vía que no existe devuelve `null`, no «no cobra».
- **Ajuste de común acuerdo:** vale si suma 100 %, respeta el piso y quien abrió sigue con lo más (empate vale). Cada
  aceptación guarda la huella de las partes que vio: si cambian, todos aceptan de nuevo.
- **Dos derechos, mismas partes:** las partes aceptadas valen igual para la composición y para la grabación (lo que se
  carga en el distribuidor es lo mismo que ve cada uno).
- **Qué redes primero:** YouTube y TikTok (seguía en niebla; el pedido llegó por Alma y Claudio eligió la recomendada).
- **La Vitrina** (docs/specs/alma-creadores.md, 3d: «la parte de Alma es fija: 20 %») usa `R.ALMA` y `R.repartir` cuando
  se construya: no nace otra función del 20 %.
- El número 151 lo usa otro cambio abierto (Voice ID); por eso esta es la 152.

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
- Si una sola reacción debe mover todo el 60 % (hoy sí, si es la única) o si hace falta un mínimo de reacciones antes.

## Consecuencias
- T10 del spec (libro de ingresos con una sola función de reparto) tiene su regla lista; falta el libro de la sesión (T5)
  que le dé el tiempo y las reacciones de cada uno, y la pantalla «Tu parte» (T6).
- Cambiar un porcentaje es cambiar una constante de `JamRepartoReglas` y su línea en `.github/jam-reparto.js`, con el sí de
  Juan.

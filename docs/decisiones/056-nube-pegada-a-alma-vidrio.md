# 056 · La nube «Escucha lo que pienso» va pegada a Alma y es de vidrio líquido
**Estado:** vigente
**Fecha:** 12-dic-2026 · **Quién decidió:** Juan (pedido pc1797112243571, #1606); el diseño, Claude (técnica)
  **Cambió con la Decisión 154:** en el inicio, «Escucha lo que pienso» es un widget (píldora) de la Pantalla de Alma, arriba
  de la roca; la nube de esta decisión queda de respaldo si la Pantalla no carga, con todas sus reglas y su revisión.

## Contexto
La v3 de la nube (8-dic-2026) iba a la izquierda, justo debajo del botón de la Carpeta, y era de arcilla (clay: relleno
claro cálido, sin borde). Quedaba lejos de la roca y no parecía el pensamiento de Alma.

## Decisión
Juan: «El "Escucha lo que pienso" está demasiado lejos de "Alma". Tiene que seguir a "Alma" y tiene que estar cerca. Y
necesito que sea un poco más translúcido, con el estilo liquid glass que tenemos ahora para los botones de navegación.»
- Va pegada a la roca, arriba a la izquierda de su cabeza (como la nube de una tira cómica), a 30 px de su borde, con la
  cola de tres burbujitas apuntándole. Si ahí tapa la hora, el saludo o un botón, prueba otros lados (arriba a la derecha,
  izquierda, derecha); solo si ninguno sirve vuelve al lugar viejo, debajo de la Carpeta.
- La sigue: cuando la roca se corre poco (su resorte), la nube se corre lo mismo cuadro a cuadro.
- Es de vidrio líquido: los tokens `--vid-*` del Vidrio del momento (`js/sa-nav.js`), un solo `backdrop-filter`
  recortado con la forma de la nube y su cola, la orilla de luz y una sombra blanda afuera. La arcilla se retira.

## Dónde vive
- `js/alma-piensa.js`
- `.github/nube-piensa.js`

## Por qué
La nube es el pensamiento de Alma: junto a su cabeza se entiende de quién es, y con el mismo vidrio de los botones se
ve parte de la app y no un adorno encima.

## Consecuencias
- Se mantiene la regla del 8-dic: si la roca sale a una escena, la siesta o un paseo, la nube se va y vuelve con un fundido
  cuando la roca regresa quieta. Y o la nube o el GIF: ahora ocupan el mismo lado, arriba de la roca.
- Un `backdrop-filter` más en el inicio, solo mientras hay pedidos en curso.

## Lo que no se toca
- No la vuelvas a alejar de la roca ni a dejarla quieta mientras la roca se corre: «tiene que seguir a Alma».
- No le pongas un vidrio propio: si cambia el Vidrio de los botones, la nube cambia con él.

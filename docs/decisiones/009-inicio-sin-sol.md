# 009 · En el Modo inicio Alma nunca empieza haciendo un sol: empieza sin ojos, dos parpadeos y los ojos
**Estado:** vigente
**Fecha:** 5-dic-2026 · **Quién decidió:** Juan

## Contexto
Al abrir el inicio con la cara ya formada (todas las aperturas del día menos la primera), la roca empezaba en el
**saludo**: dos brincos con la expresión «Alegría» (o «¡Hurra!», «Risa»…), que pinta la roca de amarillo y naranja con
luz dorada y destellos. Se veía como un sol. La escena juguetona de la apertura hacía lo mismo al final («alegre»,
«hurra»). Juan (4-dic-2026, pedido de Alma pc1796432657062): «Debería haber una regla que en el modo de inicio nunca
iniciemos con Alma haciendo un sol. En el modo de inicio, Alma siempre va a iniciar sin ojos. Vamos a hacer dos blinks y
vamos a mostrar los ojos, esa va a ser la animación de los ojos en el modo de inicio cuando tenga ojos».

## Decisión
- Las aperturas con la cara formada empiezan **después** del saludo: la roca lisa, sin ojos; los ojos aparecen con dos
  parpadeos (op.abre en `rocaCaraPose`) y se quedan. Sin brincos ni color (`caraEmpieza`).
- El saludo (también el de la primera apertura del día, después del logo ΛLMΛ) solo mueve los ojos: su expresión va
  `solo` (sin color de adentro ni de afuera, sin luz y sin marcas).
- La escena juguetona de la apertura conserva su historia, pero sus expresiones también son `solo` (`esCara`).
- La primera apertura del día sigue con el logo ΛLMΛ que se vuelve cara (ya termina con dos parpadeos); no empieza con
  ojos.
- Segunda apertura (Juan, 4-dic-2026, pedido pc1796433492580: «que Alma esté con la misma animación de dormido y se
  despierte, abra los ojos… ir rotando»): las aperturas con la cara formada se turnan entre **parpadea** (lo de arriba) y
  **despierta** (los ojos cerrados con la expresión Sueño y sus Zzz, respirando; luego los dos parpadeos). La dormida
  tampoco pinta la roca: su expresión va `solo` con `marcas` (las Zzz sí, el color no). `rocaCaraApertura`,
  `caraApertura`, `ROCA.cara.aperturas`.

## Por qué
El inicio es lo primero que Juan ve: tiene que empezar tranquilo y siempre igual. El color de las expresiones queda
para cuando Alma ya está y siente algo (las expresiones del personaje, cada tanto, ya con la cara puesta).

## Lo que no se toca
- No vuelvas a poner el saludo al empezar las aperturas con la cara formada, ni una expresión con color en el saludo, en
  la escena juguetona ni en la apertura dormida.
- El parpadeo de vez en cuando (`rocaCaraPose`, `tc > pp`) empieza pasado un ciclo: sin eso, a los 2,8 s de abrir llega
  un tercer parpadeo y ya no son «dos blinks» (pedido pc1796432650839).
- Las expresiones del personaje que salen después (ROCA.cara.ritmo) sí llevan su color: no son el inicio.

## Dónde vive
- `js/sa-nav.js`
- `.github/roca-cara.js`

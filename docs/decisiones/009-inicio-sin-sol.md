# 009 · En el Modo inicio, Alma nunca empieza haciendo un sol: sin ojos, dos parpadeos y los ojos
**Estado:** vigente
**Fecha:** 4-dic-2026 · **Quién decidió:** Juan

## Contexto
Las aperturas del inicio que no son la primera del día empezaban el reloj de la cara en el saludo. Los ojos abrían con
dos parpadeos, pero ya con la expresión del saludo puesta (casi siempre alegría: ojos felices, luz amarilla y destellos
alrededor). Juan lo vio como «Alma haciendo un sol» al abrir la app.

## Decisión
Juan, 4-dic-2026: «Debería haber una regla que en el modo de inicio nunca iniciemos con Alma haciendo un sol. En el modo
de inicio, Alma siempre va a iniciar sin ojos, hacer dos blinks y luego mostrar los ojos». Las demás aperturas del día
empiezan ya pasado el saludo (`rocaCaraBase`): sin ojos, dos parpadeos y los ojos abiertos, sin expresión, sin color y
sin marcas. Las expresiones del personaje llegan después, a su ritmo (`cara.ritmo.primera_s`, 20 s). El parpadeo de
vez en cuando empieza pasado un ciclo, para que al abrir sean solo dos. La primera apertura del día sigue empezando con
el logo ΛLMΛ que se vuelve cara (eso también empieza sin ojos).

## Por qué
Lo primero que Juan ve al abrir es a Alma despertando: los ojos que se abren. Una expresión encima desde el primer
cuadro tapa ese momento y se lee como otro dibujo (un sol), no como Alma.

## Lo que no se toca
No vuelvas a empezar las aperturas en el saludo (`espera_s + forma_s`) ni metas una expresión, el color o las marcas
antes de que los ojos terminen de abrir. No le quites el `tc > pp` al parpadeo de vez en cuando: sin eso, a los 2,7 s
llega un tercer parpadeo.

## Dónde vive
- `js/sa-nav.js`: rocaCaraBase, caraEmpieza y el parpadeo de rocaCaraPose
- `.github/roca-cara.js`: el paso 15

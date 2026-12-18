# 134 · Director automático del En vivo de Jam Studio: corta al compás a donde hay acción, dice por qué y se puede fijar
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan, 14-dic-2026, en el banco «Jam session › Varias cámaras» eligió **B · Director automático** entre A (tira de cámaras:
tocas cuál sale) y «C · Guion de tomas» (con la canción). Quedaron dos ramas con su recomendada: cada cuánto corta (cada 2
compases) y si la pantalla del iPad entra (sí). El 18-dic-2026 pidió construirlo sin esperar más (regla «ejecuta y entrega»).

## Decisión
1. **Quién elige la cámara: el director**, solo en el aparato de quien abrió el En vivo (es quien graba).
2. **Cada 2 compases** del reloj de Jam Studio de quien abrió (4 tiempos, o 3 en el vals), justo al cruzar el compás
   (JamVivoReglas.cortar); con la música parada, por tiempo.
3. **Dónde hay acción = quien más toca** en esos compases: cada aparato mide su micrófono y las notas que toca en vivo
   (JamVivoReglas.accion, nunca el loop) y se lo manda a quien abrió cada segundo. Para cortarle a quien está
   en pantalla, otro tiene que sonar 30 % más; si dos suenan parejo, o hay silencio, se ven todos.
4. **Dice por qué** en la línea del Escenario («Director · …») y los invitados ven el mismo aro rojo.
5. **Se puede fijar**: quien abrió toca un asiento; otro toque lo suelta; si esa cámara se apaga, vuelve el director.
6. **Lo que está en pantalla es lo que se graba**: a todo el cuadro, con los demás en chico.
7. **La pantalla del iPad y el iPad como cámara extra** quedan para otras rebanadas (J2 y J4): Safari en iPhone y iPad no deja compartir la pantalla desde una
   página; necesita la app (specs/2026-12-18-jam-varias-camaras).

## Por qué
Cortar al compás suena y se ve musical (como un realizador de conciertos) y no salta a mitad de frase; quien más suena es
lo que se puede medir en todos los aparatos sin nada nuevo (el sonido ya viaja por PeerJS). La ventaja del 30 % evita que la
cámara salte por un golpe suelto. Fijar a mano deja a Juan mandar cuando quiere a alguien fijo en pantalla. Medir el micrófono y las notas de cada uno (y no lo que
manda, que lleva el loop) es lo único que dice quién está tocando de verdad.

## Dónde vive
- `js/jam-vivo-reglas.js` (JamVivoReglas.director, cortar, accion y textoDirector) y `js/jam-vivo.js` (medir, decidir, fijar, dibujar).
- `alma/musica-estudio.html` (el aro y la línea). Revisión: punto 6 de `.github/jam-vivo.js`.

## Lo que no se toca
- No decidas la cámara ni escribas el por qué fuera de `JamVivoReglas.director`.
- No cortes fuera del compás ni midas con un bucle de animación (cada 200 ms con un reloj).

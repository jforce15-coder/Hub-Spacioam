# 148 · Notas: el aparato guarda primero, Alma ordena por temas y «Implementar» va al cerebro activo; el Navegador baja al menú
**Estado:** vigente
**Fecha:** 22-dic-2026 · **Quién decidió:** Juan (qué: pestañas de cuaderno con las notas en cuadros y un índice) · Claude (técnica: cómo)

## Contexto
Juan, 22-dic-2026: «Ese botón de Browser va a bajar ahora y va a estar en el menú de navegación de la parte de abajo. Y en su
lugar lo va a reemplazar Notas… notas escritas, notas de voz… las ordena por temas… un botón que diga implementar… se lo
enviamos al cerebro de Alma, el que sea que esté activado en ese momento, para ejecutar.» «Debe funcionar con internet, sin
internet, con cerebro, sin cerebro.» «En la nota también debería de poder ir una instrucción de cómo el usuario quiere
clasificarlo.» Del prototipo eligió: «me gustan las pestañas tipo C, estilo cuaderno, pero… las notas se vieran con el estilo
de A, tipo cuadros. Además… alguna opción como para ver un índice.»

## Decisión
- **El aparato guarda primero.** `js/alma-notas.js` escribe la nota en el aparato y solo entonces dice «Guardada». Sin internet
  o sin cerebro queda «Por transcribir» o «Por ordenar» y sale sola después. Lo que no llegó al Hub no vence, no tiene tope y
  no se borra al cerrar la sesión; solo lo ve su dueño, nunca quien entre después. Si el aparato está lleno lo dice, y sale igual. La copia de lo que ya está en el Hub sí se va con la sesión.
- **Repetir no duplica.** Cada nota y cada pedido llevan el id que puso el aparato.
- **El Hub guarda antes de pensar** (`apps-script/notasalma.js`, hoja ALMA_CUADERNO): la fila existe antes de llamar a la IA.
- **La instrucción de la persona manda.** «Métela en Clubs» (un tema que existe), «en las notas de X» o «en el tema X» lo
  resuelve el código (`notasPideTema_`), nunca la IA. «Guárdala en la nevera» no es un tema: ahí decide la IA con la nota entera.
- **La IA no puede perder ideas.** Si devuelve mucho menos texto o le falta un enlace, queda lo original entero en «Ideas
  sueltas». En la hoja, lo original se guarda siempre.
- **«Implementar» usa la puerta del chat** (`chatEnviar_`): lo contesta el cerebro que Alma use, con las mismas reglas de
  permiso. No hay un segundo camino. La nota dice lo que pasó de verdad (Alma está en eso, quedó con Juan, te contestó, no
  salió), y lo que se cortó a la mitad no se da por hecho ni se manda otra vez a ciegas.
- **Una nota nunca es una orden de enviar.** Puede ser vieja o copiada de otra persona: si dice «escríbele a…», queda el
  borrador y Alma pregunta. El freno (`envioNotaFreno_`, en `apps-script/envioconfirma.js`) corre en `agEjecutar_`, antes de cualquier
  herramienta, y vale también en segundo plano, en la cola sin IA y en la entrega de un cambio.
- **Lo que llega por «Compartir» del iPhone** espera en ese teléfono y queda a nombre de quien abra Alma ahí: el teléfono es de una persona.
- **Quitar borra lo que decía**, también en la hoja. La voz nunca va a ElevenLabs (Decisión 093).
- **Lo implementado se tacha y sigue a la vista.** Solo, cuando el cambio de ese pedido quedó unido; o con un toque.
- **El Navegador se abre desde un solo lugar**: Navegación, en el menú de abajo. Arriba, su botón ahora es Notas, y Notas no
  se repite en el menú. (Donde las Decisiones 047 y 144 dicen «Navegador» en la Barra de arriba, ahora es Notas.)
- Cada persona ve solo sus notas: la persona sale de la sesión. Es solo para administradores.

## Por qué
Una idea que se pierde una vez hace que nadie vuelva a confiar en el botón. Por eso guardar no depende de internet, de la IA
ni del Hub, y ordenar es un paso aparte que se puede repetir. Dos botones del Navegador parecían abrir cosas distintas; con
uno no hay duda.

## Lo que no se toca
Subir la nota directo al Hub, o pedirle a la IA que decida el tema que la persona ya dijo, parece más simple. Lo primero pierde
notas en el metro; lo segundo desobedece de vez en cuando y nadie sabe por qué.

## Dónde vive
- `js/alma-notas.js` (pantalla y cola) · `js/alma-tablero.js` (la pantalla del Tablero) · `alma/inicio.html` (su botón y quién abre el Navegador)
- `apps-script/notasalma.js` (acción «notas»)
- Lo revisa `.github/notas-alma.js` (con el navegador, la pantalla de verdad en 4 tamaños).

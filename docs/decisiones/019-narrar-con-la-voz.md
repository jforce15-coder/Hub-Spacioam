# 019 · Cuando Alma o Claudio narran, la roca y el texto van con la voz que suena, nunca con la lectura
**Estado:** vigente
**Fecha:** 8-dic-2026 · **Quién decidió:** Juan

## Contexto
Juan (8-dic-2026): «tanto en Hear My Thoughts como en pruebas y en otras pantallas donde Alma o Claudio narran, hay un
problema importante… el botón roca empieza a tener movimiento antes de que empiece a salir la voz… la animación es más
rápida que la voz, pero no está sincronizado con la voz. Siempre tiene que estar sincronizado con la voz, no con la lectura
del texto. Eso es una regla esencial».
La roca empezaba a hablar (el nivel de sílabas de `vozRoca`) y el texto de Lo que pienso empezaba a escribirse en el
momento de PEDIR la voz, no cuando sonaba. Medido en el navegador con una voz que tarda 800 ms: la roca y el texto se
adelantaban 760 y 800 ms; con la voz de la app, que arma el audio entero antes de sonar, la roca se adelantaba 2,5 s (y
hasta 20 s en una frase larga). El texto, además, iba a su propio paso (2 letras cada 140 ms) y terminaba después de la voz.

## Decisión
- **Una sola pieza narra:** `SAPrueba.narrar(texto, { quien, escribir(parcial, fin), empieza(), entero })` en
  `js/sa-prueba.js` (`narrador` + `sonar`). La prueba guiada, el banco de prueba (puente alma-voz) y Lo que pienso pasan
  por ella; la copia vieja (`SAPrueba.voz.decir`) ya no existe.
- **Nada se enciende hasta que el audio empieza a sonar:** en el navegador, `onstart`; en la app, el evento «empieza» de
  `PruebaGuiada.swift` (al dar play al audio de la voz local, con su duración, o `didStart` de la voz del iPhone). Solo ahí
  (`empezo_`) la roca habla, las ondas de la prueba se encienden, el banco resalta la línea y el texto empieza.
- **El texto avanza con la voz:** hasta la palabra que suena (`onboundary` del navegador, «va» de la voz del iPhone) o el
  tiempo desde que empezó sobre lo que dura el audio. Con el fin real se apaga la roca y queda la frase entera.
- **Sin voz, solo el texto:** si la voz no empieza a tiempo (`NARRA.sin_voz_ms`; en la app, lo que espera a la voz local
  más eso) queda la frase escrita, sin roca hablando; la frase dura lo que tarda en leerse. Con reducir movimiento, la
  frase entera de una vez, cuando suena.
- La app solo manda «empieza» y «va» a la página que los pide en su «hola» (`eventos`): una página vieja no los confunde
  con el fin.

## Por qué
La roca es Alma hablando: si se mueve antes que la voz, parece doblada y rompe la ilusión. La única señal verdadera es la del
audio que suena; el pedido de la voz puede tardar de 0,1 a 20 s según la voz. Con una sola pieza, una pantalla nueva que
narra no puede volver a adelantarse.

## Lo que no se toca
- No vuelvas a mover la roca, las ondas, el resaltado o el texto al pedir la voz (antes de `empezo_`), ni a escribir lo
  narrado con un reloj propio (`Promise.all([voz, escribir])`).
- No le quites a la app el evento «empieza» ni el `eventos` del «hola»: sin ellos, solo queda el texto.
- El nivel real de la app (`AlmaVozFuera`) sigue ganando al de sílabas (`vozFuera` sintética cede).
- La llamada con ElevenLabs no pasa por aquí: su roca ya va con el nivel real del audio.

## Dónde vive
- `js/sa-prueba.js`
- `js/alma-piensa.js`
- `docs/plantillas/banco-prueba.html`
- `.github/narrar-con-la-voz.js`
- alma-app: Alma/PruebaGuiada.swift y Alma/PruebaGuiadaReglas.swift (eventos «empieza» y «va»)

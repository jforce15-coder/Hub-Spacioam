# 259 · Los 4 guían dentro de la página
**Estado:** vigente
**Fecha:** 31-dic-2026 · **Quién decidió:** Juan (qué: que se lea completo, que señalen lo correcto y que lo lleven) · Claude (técnica: cómo)
**Completa:** la 116 (el valor de una llave nunca pasa por un agente), la 124, la 200 (el aspecto de Los 4 no cambia) y la 217 (mientras
le toca a Juan, la página es de Juan).

## Contexto
Juan, consiguiendo las llaves de OneSignal: «arriba los 4 fantásticos me daban una instrucción que no se lograba terminar de leer porque
aparecía cortada. No podía hacer tap en eso… tenía que regresar al homepage para ver qué era lo que me estaban pidiendo». «Una vez que ya
hice login, los 4 fantásticos deberían tomar el mando y llevarme específicamente a la página que se necesita.» «Aparecía App ID, aparecían
un montón de keys… era muy difícil saber para mí cuál era exactamente el que necesitaban.» Y en otra página de entrar le señalaron
«olvidé mi contraseña» en vez del campo.

## Decisión
- **La instrucción se lee completa ahí mismo.** La frase principal tiene menos de 60 letras; un toque abre todo el texto encima de la
  página, sin encogerla ni salir de ella, y otro toque lo cierra. Una sola pieza en la app (alma-app `InstruccionLos4`).
- **Un pedido vago no le llega a Juan.** Una sola función, `pideClaro_` (`apps-script/pideclaro.js`): qué hacer, su nombre tal como sale en
  la página, dónde está, cómo es y qué parecido no es; qué hacer con ella lo escribe el Hub. La usan la herramienta nueva `pedir_a_juan` de Los 4, «Conseguir la
  llave» de Ajustes y, para el texto suelto, el «necesito» de terminar. Lo vago vuelve al agente con lo que le falta. Una cosa a la vez, y
  nunca en la página de entrar. Un «entra a tu cuenta» suelto también vuelve: la sesión de la pestaña de un agente es suya (entrar en el
  navegador de Juan ahí no sirve, salvo en la pestaña prestada), así que se le muestra esa pestaña o se le dice cuál es. Las sesiones no se juntan.
- **Al entrar, lo llevan.** Cuando la entrada ya quedó atrás, sin segunda verificación pendiente y con Juan sin escribir, la app dice
  «Listo, ya entraste. Te llevo», abre la última página que el agente había pedido y la suelta: el agente sigue. No espera su «Listo, sigue».
  Solo dentro del mismo sitio, nunca a una dirección que hace algo con solo abrirse, y una vez por entrada.
- **Se señala el paso que falta.** En una página de entrar: el usuario si está vacío, luego la contraseña, luego el botón. Nunca recuperar la
  contraseña, crear cuenta, ayuda ni entrar con otra red. Si no se sabe cuál es, nada. Se quita solo, o en cuanto Juan toca el campo.
- **OneSignal es el primer caso.** La guía de sus llaves sigue el menú de hoy. Las de Epi (`ONESIGNAL_EPI_APP_ID` y `ONESIGNAL_EPI_KEY`) son de
  una app de OneSignal aparte: crearla es de Juan, o de un agente con su sí expreso.

## Por qué
Los agentes escribían el pedido a su manera y la app lo mostraba como llegaba: nadie revisaba que dijera cuál. Y al entrar, la página era
de Juan hasta que él dijera «Listo, sigue», así que nadie volvía a la que el agente había pedido. Una sola función que se niega (escalón 1
de la pirámide) es más barata que pedirle a cada agente que se acuerde.

## Lo que no se toca
- Un agente que quiere algo de Juan en una página abre antes la página exacta: `pedir_a_juan` se niega sin ella.
- De los campos solo se mira si están vacíos; ni lo escrito ni cuánto. El valor de una llave nunca va en un pedido.
- La app vieja ignora lo nuevo (`pausa.nombre`, `pausa.detalle`, el mensaje «guia») y sigue como antes. El Hub viejo, también.
- `EnfoqueReglas.script` cambió: el userscript de Safari (repo navegador) lleva la copia nueva cuando se vuelva a armar.

## Dónde vive
`apps-script/pideclaro.js` (pideClaro_, pideClaroTexto_), `apps-script/cuatrolanzar.js` (pedir_a_juan), `apps-script/sesiones.js`
(sesPideJuan_) y `apps-script/llaves.js` (llaveOneSignal_); en Ajustes, el botón «Conseguir la llave» del inicio.
En alma-app: InstruccionLos4, Los4EntradaReglas, EntrarReglas y GuiaPagina.
Las listas de lo que solo hace o llena Juan (PIDE_ACCION_, PIDE_CAMPO_ y SES_ENTRADA_RE_) son las mismas de alma-app: cada repo guarda su
huella y, si una cambia, la revisión pide el mismo cambio en el otro.
Lo cuidan `.github/pide-claro.js`, `.github/sesiones.js` y `.github/llaves.js` en el Hub, y en alma-app las pruebas Instruccion, Entrar,
Los4Senalan y Enfoque, con el paso «Probar la instrucción completa de Los 4».

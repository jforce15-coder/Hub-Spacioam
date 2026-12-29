# 217 · La página primero, y mientras le toca a Juan es de Juan
**Estado:** vigente
**Fecha:** 26-dic-2026 · **Quién decidió:** Juan (qué: abrir la página del login de inmediato y que no se le reinicie) · Claude (técnica: cómo)
**Se apoya en:** la 079 (arranque rápido), la 083 (Base de Los 4), la 124 (pasos previos) y la 189 (cada paso dice su pedido).

## Contexto
Juan, 26-dic-2026: «si ya les damos instrucciones específicas y hasta la página, lo primero es llevarme inmediatamente a la página de
login para que yo me conecte». Un pedido con su dirección pasaba por el disparador, un turno del Coordinador y otro del Navegador antes
de pedir la página. Sus pasos se cortaban en 280 letras o el pedido se devolvía por largo. Y mientras escribía su contraseña, la página
se le reinició dos veces: REGLA_TRABADO no sabía que él tenía la pestaña y a los 8 min mandaba abrir la Base; un «abrir» sin respuesta
se volvía a entregar a los 90 s, y lo que esperaba en la cola salía en cuanto vencía su turno.

## Decisión
- **La página, al recibir el pedido.** Si las palabras de Juan traen una dirección https, el Hub deja el «abrir» en la pestaña del
  Navegador en ese momento, sin modelo ni disparador (`cuatroLAbrirYa_`). La app la recibe en su próximo latido. Pasa por las
  reglas de siempre: sitio seguro, nunca el correo, nunca una dirección que hace algo con solo abrirse, y la app la revisa otra vez.
  Una dirección del contexto (Alma pudo sacarla de un correo) nunca se abre sola: la decide el Navegador, como siempre.
- **Sus palabras se comprueban** (`cuatroLDicho_`). La dirección y los pasos valen solo si quien lanza dice que el texto es de Juan
  (lo escribió en la página o en la esfera) o si están de verdad en su turno del chat, WhatsApp o la llamada: lo que Alma
  escribe se compara con lo que él dijo. Al elegir o seguir en la esfera, el texto lleva palabras de un agente: ninguno de los dos.
  WhatsApp entrega aparte lo que él escribió o dictó (`cuatroLDeWa_`); lo que no se puede separar no cuenta. Una dirección que él niega no se
  abre, y una clave nunca queda en sus pasos: se le dice que eso lo escribe él.
  Lo que no se comprueba viaja como contexto y el pedido sigue con su plan.
- **Sus pasos son el plan.** Con dos o más pasos numerados, el Navegador los sigue tal cual; el Coordinador duerme y despierta cuando
  termina o se traba, y al Buscador no se le reparte. La lista se guarda al lanzar, aparte del contexto: un correo que se sume después no la cambia. Sus palabras viajan completas en el contexto del pedido. Sin pasos, la página se
  abre igual y el plan corre en paralelo.
- **La pestaña es de Juan** mientras le toca, se le pregunta algo o la tiene en la mano (`sesDeJuan_`): no le llegan pasos, ni reencolo, ni
  vencimiento, ni la Base. Cada toque suyo renueva sus 8 min.
- **El pedido se queda donde Juan entró** (27-dic-2026). Su sesión vive en ese aparato: una parte nueva del pedido sale ahí mientras lata, aunque
  el otro esté más libre (`sesCuenta_`). Y el «listo» del chat o la voz solo vale si Juan lo dice en ese mensaje.
- **Al soltar o vencer, solo se mira.** Lo que el agente pidió antes del último toque de Juan sale como «leer» (`sesSoloMira_`), nunca como
  «abrir». Las esperas se cuentan desde que la suelta.
- **Soltar fuera de la entrada es su «Listo».** Si suelta y sigue en ella (pide el código, otra clave), se le sigue esperando. La tarjeta, un pago, un permiso o su llave esperan siempre su «Listo».
- **Un login que empieza con el correo también le toca a Juan** (`sesPideEntrar_`): la app solo reconocía una contraseña a la vista. Si solo
  la dirección parece una entrada, se mira una vez más antes de llamarlo. Después de su «Listo» no se le pide otra vez la misma página.
- **«Listo, sigue» no espera al modelo** (27-dic-2026: Juan ya había entrado y Los 4 no hacían nada). El Hub mira la página enseguida, en el
  aparato donde él entró, y el agente despierta con ella (`sesListoYa_`). Solo mira: con la tarjeta, un pago, un permiso o un botón todo sigue igual.
- **Si solo pidió que esperen a que entre**, al entrar el pedido se cierra y se le pregunta qué hacer ahí (`cuatroLYaEntro_`). Una sola palabra
  de más, o algo que sume después, y el pedido sigue con su plan (`cuatroLSoloEntrar_`).

## Por qué
Lo único que no depende de pensar es abrir la página que Juan dio. Y recargarla mientras él escribe borra lo suyo: ninguna regla de
«esto se trabó» vale más que eso.

## Lo que no se toca
- No mandes un paso a una pestaña sin pasar por `sesEntregar_`, ni la Base sin preguntar `sesDeJuan_`.
- No abras sola una dirección que salió de un correo, una página u otro agente, ni saques los pasos del contexto.
- Un lugar nuevo que lance pedidos no pasa `opc.juan` salvo que el texto lo haya escrito Juan.
- `CUATRO_SUYO_TURNO_` solo dice qué texto es de Juan para Los 4: no la uses para el sí a un envío.
- No vuelvas a cortar los pasos de Juan ni a devolver un pedido por largo.
- No cuentes una espera desde antes de que Juan suelte la pestaña.
- No pases a otro aparato un «abrir» que la app devolvió con Juan en esa pestaña (`sesResultado_`): espera a que la suelte.
- «Te toca a ti» lleva a la pestaña del agente en la app (`tetoca`, `sesAbre_`); en las páginas, a su tarjeta (`mensajeVestir_`).
- Ninguna página le manda «latir» a la app mientras la app no le diga que lo entiende: una anterior abriría la pantalla de Los 4.

## Dónde vive
- `apps-script/cuatrolanzar.js` (cuatroLanzarPedido_, cuatroLDicho_, cuatroLTurnoJuan_, cuatroLDeWa_, cuatroLDireccion_, cuatroLPasosJuan_, cuatroLGuionPoner_, cuatroLAbrirYa_)
- `apps-script/sesiones.js` (sesDeJuan_, sesSoloMira_, sesPideEntrar_, sesSigueEntrada_, sesMano_) · `apps-script/cuatrobase.js` (cuatroBasePestanas_)
- `.github/cuatro-abre.js`. En la app (alma-app), encender la mano cuando Juan toca o escribe dentro de la página.

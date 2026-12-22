# 117 · La isla solo pide algo o muestra el avance
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
En el iPhone de Juan, la isla abría la tarjeta oscura con «Cambio listo» («Ya quedó el cambio para…; se publica solo en
cuanto pasa sus revisiones») y con «Huésped escalado», que solo traía «Entendido» y seguía ahí después de que el caso ya
se había atendido. Juan, 18-dic-2026:

> «Me gusta muchísimo el estilo de las notificaciones, pero aquí solo deberíamos de poner notificaciones que necesiten
> nuestra acción o ver el progreso de alguna solicitud con una barra de progreso, así como lo habíamos hablado, que vaya
> poniendo los timelines y muestre cuando se quedaron atorados. Solo mostrar notificaciones cuando necesite algo de
> nosotros, con las respuestas rápidas… Todas las notificaciones de quedó pedido, ya está en proceso, esas no son
> necesarias.»

## Decisión
- **Una sola función decide qué es un aviso para la isla**: `mensajeIsla_(a, ctx)` en apps-script/mensajes.js.
  - `accion`: pide algo a Juan. Una decisión con sus opciones, o un tipo de `MENSAJE_ACCION_` (huésped escalado o en rojo,
    promesa, duda o falla de un pedido, Los 4 necesitan algo, correo por autorizar…), que trae sus **respuestas rápidas**
    (`mensajeRapidas_`). La primera abre donde se resuelve (su conversación o su tarjeta) y es la recomendada; «Más tarde»
    la deja para mañana a las 8; las demás son la respuesta de Juan (`mensajeResponder_`, Alma las lee).
  - `progreso`: un avance de una solicitud (`MENSAJE_PROGRESO_`: cambio listo, unido, entregado, retomado, no se pudo
    unir o publicar, Los 4 terminaron). No sale como aviso: el avance va en la línea de tiempo de esa solicitud.
  - `''`: lo demás (`MENSAJE_SOLO_LEER_`). Se queda en Notificaciones; la isla no lo cuenta ni lo abre.
- **La isla del inicio** (js/sa-destino.js) tiene una sola puerta, `pide(m)`: la ventanita, el banner y el número
  («2 por atender») solo llevan lo que pide algo y trae respuestas. Nunca un «Entendido» solo. Tocar la notificación de
  algo que no pide nada abre su renglón en Notificaciones. (Cambiada en parte por la 150: se lee en la ventanita.)
- **Se cierra solo cuando el caso ya se atendió**: `mensajes_sin_leer` pasa por la Vigencia (`vigFiltrar_('aviso')`): el
  caso del huésped cuya decisión ya no está abierta, la tarjeta cerrada o el tema que ya no está, no vuelven a salir.
- **El avance lo muestra la isla sola**: `progresoAuto_` (apps-script/progreso.js) elige, además de los fijados, hasta 3
  solicitudes: las atoradas o que esperan a Juan (hasta 24 h), las que se movieron en las últimas 3 h y las que llegaron a
  «En tu app» hace menos de una hora. La isla las rota con su etapa y quién de Los 4 la hace (el estilo de la Decisión
  100); tocarla abre su línea de tiempo. No cuentan como fijadas.
- **Fuera de la app**: el push lleva `isla` («accion» o «progreso»), para que la isla del iPhone solo lleve lo que pide algo.

## Por qué
Un aviso que no pide nada interrumpe sin dar nada que hacer; el avance se entiende mejor en la línea de tiempo, donde se ve
si se atoró. Con una sola función y tres listas, un tipo de aviso nuevo tiene que decir qué es (la revisión falla si no).

## Lo que no se toca
- El dibujo de la tarjeta oscura, el de Alma y el de Los 4; las tres formas (Decisión 103) y dónde empiezan (107, 108).
- Los avisos siguen en Notificaciones, en la voz y por WhatsApp como antes: esto es solo lo que muestra la isla.
- La línea de tiempo y sus etapas las sigue calculando solo `progresoEtapa_` (Decisión 100).

## Dónde vive
- `apps-script/mensajes.js`: mensajeIsla_, mensajeRapidas_, MENSAJE_ACCION_, MENSAJE_PROGRESO_, MENSAJE_SOLO_LEER_ y
  mensajesSinLeerApi_.
- `apps-script/progreso.js`: progresoAutoCandidatos_ y progresoAuto_.
- `apps-script/motion.js`: motionAtorados_ da los videos del Estudio de motion atorados (18-dic-2026); progresoLista_ los
  suma como «mo:<id>» con la etapa «Atorado» y su línea de tiempo (alma/progreso.html) trae **Reintentar**
  (progreso_reintentar → motionOtraVez_: lo ya hecho no se paga dos veces). Lo cuida .github/progreso.js, 5d.
- `apps-script/pushapp.js`: el campo isla del push.
- `js/sa-destino.js`: pide, botonesDe, irYa. `js/progreso-isla.js`: las automáticas rotan igual.

## Cómo se cuida
- `.github/notif-ajustes.js`, bloque 14: el avance no llega a la isla, el huésped escalado trae sus respuestas rápidas,
  lo ya atendido no vuelve, `pide()` es la única puerta y todo tipo de avisotexto.js está en una de las tres listas.
- `.github/progreso.js`, 5 y 5c: las automáticas (atoradas primero, como mucho 3, lo viejo y quieto no sale).
- `.github/correcciones.js`, regla `isla-solo-pide`: un aviso de «quedó pedido / en proceso / se publica solo» o un
  «Entendido» en la isla no pasan.

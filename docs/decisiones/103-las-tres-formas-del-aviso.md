# 103 · Las tres formas del aviso: C en una reunión, B en lo demás y A al tocar
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

> La Decisión 107 cambia dónde empieza A: debajo de la isla y del área segura, no encima de la isla.
> La Decisión 117 deja en la isla solo lo que pide algo (con respuestas rápidas) y el avance de las solicitudes.

## Contexto
En el banco «Avisos desde la isla» (registro, Alma App › Isla) había tres maneras de que un mensaje de Alma saliera de
la isla: A · la isla crece (como una Actividad en vivo, a lo mucho un tercio de la pantalla), B · un banner angosto que
cuelga de la isla y se abre al tocarlo, y C · una píldora con el número y una decisión a la vez. Juan, con su voz:

> «Serían todas las opciones, dependiendo del uso o el momento. Primero la píldora en la isla (C): la quiero cuando
> estamos en algunas pantallas, por ejemplo en reuniones; en reuniones no quiero recibir notificaciones. Luego, en
> cualquier otra pantalla, que aparezca el banner tipo B, y que al hacer tap en ese banner se abra el tipo A, para que se
> despliegue y se vea más información. Además, este mismo estilo de banner es el que tenemos que usar para las
> notificaciones de Alma cuando estamos fuera de la app: en la isla, notificaciones así, arriba, y Alma aparece del otro
> lado de la isla animada, moviéndose. Y si es posible, en algunos casos, poner a Los 4 presentes también.»

Ya regía la Decisión 099: solo una decisión sale sola, una a la vez, y cerrar calla las que siguen.

## Decisión
- **Una sola regla decide la forma**: `forma(m, o)` en js/sa-destino.js (SADestino.reglas) y la misma tabla en la app,
  `AvisoFormaReglas.forma` (alma-app, Alma/AvisoFormaReglas.swift):
  - **A · la isla crece** solo cuando Juan toca: el banner, el número de la isla o la notificación. Sale desde la isla y
    cubre su lugar; Alma va en su hueco a un lado de la isla (la cámara queda en el medio de la barra, sin nada debajo); de
    qué es, el título, una línea y las opciones en fila, todas iguales, con la recomendada marcada. Nunca más de un tercio
    de la pantalla. Con varias, «1 de 2 ›» pasa a la siguiente: una decisión a la vez.
  - **C · la píldora** en un momento de no molestar (`noMolestar`): una reunión (la pantalla lleva `data-no-molestar`),
    una llamada con Alma o el modo conferencia. Nada sale solo, ni lo urgente: la isla dice el número («2 decisiones») y
    tocarla abre A. Al salir de la reunión, la decisión que esperó (y nadie vio) sale como B.
  - **B · el banner** en cualquier otra pantalla, para la decisión que sale sola (abreSola, Decisión 099): angosto, cuelga
    de la isla, con Alma en su hueco a la izquierda, el título y «Decisión · toca para decidir». Tocarlo abre A. Se recoge
    solo al número a los 8 s (al ritmo de Alma), o al tocar fuera o deslizarlo hacia arriba (y entonces calla 30 min).
  - Lo informativo nunca es B ni A por su cuenta. (La Decisión 117 lo saca de la isla: ya no suma al número.)
- **Fuera de la app, la misma forma B en la isla del iPhone** (alma-app): el aviso va en la Actividad en vivo de Alma que
  esté viva (Alma en segundo plano, Los 4, el progreso): el mensaje a un lado y Alma viva del otro (la roca con su aro que
  da la vuelta), y Los 4 debajo cuando el aviso es de un trámite suyo. En no molestar, la isla solo muestra el número.
- Esto cambia una parte de la Decisión 092: la ventanita (A) ya no cuelga debajo de la isla, crece desde ella; el que
  cuelga es el banner (B). Sigue siendo una hoja (data-sa-hoja), nunca un aviso que se aparta de la roca.

- **Nota (18-dic-2026):** la Decisión 144 pone B dentro de la Tarjeta de la hora en el inicio, sin el hueco de Alma ni data-sa-hoja; en las demás pantallas (y con la barra apartada) sigue colgando de la isla. Decisión 144 (docs/decisiones/144-el-aviso-va-en-la-hora.md)

## Por qué
Cada momento pide algo distinto: en una reunión, nada que interrumpa; en el día a día, enterarse sin que tape; y para
decidir, ver más. Si la forma la decide una sola regla con su tabla, la página y la app no se contradicen y un cambio se
prueba en un lugar.

## Lo que Apple no deja (fuera de la app)
- Una notificación push del sistema no se puede dibujar a nuestro modo: su banner es el de iOS. Lo más cercano es la
  Actividad en vivo: con la app en segundo plano (Alma viva por su audio) y un push que despierta a la app
  (`content_available`), la app pone el aviso en la isla. Con la app cerrada del todo, iOS no despierta la app: queda la
  notificación de siempre (empezar una Actividad con la app cerrada necesita push-to-start, pendiente).
- Las Actividades en vivo no corren bucles propios: Alma «se mueve» con el aro (un reloj del sistema) y con los cambios
  que manda la app.

## Lo que no se toca
- El dibujo de Alma, de Los 4 y de la isla: solo dónde va Alma y qué dice el aviso.
- Las reglas de la Decisión 099 (qué sale solo, cerrar y callar, botones solo con decisión).

## Dónde vive
- `js/sa-destino.js`: forma, noMolestar, marco (A), marcoBanner y banner (B), momento y poner.
- `alma/inicio.html`: AlmaConf y AlmaVoz le cuentan la conferencia y la llamada (SADestino.momento).
- `apps-script/pushapp.js`: el push de Alma despierta a la app (content_available) y dice si es una decisión.
- alma-app: Alma/AvisoFormaReglas.swift (la regla y el aviso de la isla), Alma/IslaActividades.swift (lo pone en la
  Actividad viva), IslaAlma/IslaAlma.swift (cómo se ve: B con Alma viva y Los 4).

## Cómo se cuida
`.github/notif-ajustes.js`, bloques 11 y 13: la tabla de las tres formas (C en reunión, llamada o conferencia; B en lo
demás; A solo al tocar; lo informativo nunca solo), que A no pasa de un tercio de la pantalla y deja a Alma a un lado de la
isla, que B cuelga de la isla con Alma en su hueco, y que poner decide solo con forma(). En la app, `Pruebas/AvisoForma`
corre la misma tabla.

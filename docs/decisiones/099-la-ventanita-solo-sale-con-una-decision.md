# 099 · La ventanita solo sale sola con una decisión, se esconde de verdad y Alma tiene su lugar en ella
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

> La Decisión 117 saca de la isla lo informativo: ya no suma al número ni trae «Entendido»; lo que pide algo trae sus respuestas rápidas.

## Contexto
El 17-dic Juan mandó una captura de su iPhone: una hoja oscura enorme bajo la isla, la roca de Alma encima del título,
«QUÉ PASÓ» en mayúsculas, un texto que solo decía dónde estaba el resumen, un «Por qué te llega» genérico y cinco botones de
tamaños distintos (Hazlo · Espera · Háblalo conmigo · Contestar con voz · Entendido) para algo que solo informaba. Dijo:

> «Están obstruyendo la pantalla, están demasiado grandes, no se diferencia entre los botones… no hay jerarquía de texto…
> no se pueden esconder, si las escondes una se empieza a salir otra… Ahí están en 1000 notificaciones todo el tiempo. Alma
> también no sabe qué hacer con las notificaciones: se queda arriba… si la toco se va para arriba, se pone en el centro de
> la pantalla tapando el texto. La intención está bien, pero la ejecución no.»

Qué pasaba:
- Al abrir Alma y al volver a ella salía sola cualquier mensaje sin leer, también lo informativo.
- Al leer uno, salía el siguiente; al minimizar, volvía a salir al recargar.
- Tocar fuera no la escondía.
- Lo informativo traía tres respuestas cortas por tipo («Hazlo · Espera · Háblalo conmigo»), más voz y Entendido.
- «Por qué te llega» salía genérico por tipo cuando nadie daba una razón.
- La roca buscaba una esquina sin botones (tapaLugar) y caía encima del título de la ventanita.

Es la segunda vez que Juan corrige la posición y el solape de estas notificaciones (Decisiones 091 y 092).

## Decisión
- **Solo una decisión sale sola** (`SADestino.reglas.abreSola`, js/sa-destino.js). Al abrir o volver a Alma sale sola solo
  una decisión (`decide`: tiene opciones) que nunca salió. Lo informativo no sale solo: suma al número de la isla
  («3 mensajes por leer» o «1 decisión · 2 más») y está en Para ti. Una ventanita a la vez.
- **Esconder de verdad**: Entendido, responder, deslizar, Minimizar, deslizar hacia arriba y tocar fuera pasan por una sola
  pieza, `cerrar()`: la recoge a la isla, deja el número y calla las que siguen 30 minutos. Nunca pinta la siguiente. Solo
  lo urgente (nivel 1, la lista fija de La jornada de Alma) sale aunque esté callada. Tocar el número la vuelve a abrir.
- **Botones solo cuando hay decisión** (`botonesDe`): lo informativo trae un único «Entendido»; una decisión, sus opciones
  A · B · C como un grupo del mismo tamaño y peso, con la recomendada marcada, y debajo, discretos, «Contestar con voz» y
  «Ver todo». Las respuestas cortas por tipo (MENSAJE_RESPUESTAS_) ya no existen. Esto cambia una parte de la Decisión 093.
- **Texto útil, en una sola pieza del Hub** (`mensajeCara_`, apps-script/mensajes.js): arriba, de qué es («Ya vi el video»);
  el título dice la cosa concreta; la primera línea trae lo que importa. Si el texto solo remite a otro lado («el resumen
  está en el hilo»), la línea es el hallazgo de sus datos (Resumen, Respuesta, La duda…). Se arma al leer, así sirve
  también para los avisos ya guardados. «Por qué te llega» solo sale con una razón concreta (la de quien avisa, o urgente).
- **Alma tiene su lugar fijo en la ventanita** (`marco`): un hueco en la barra de arriba (data-sa-hueco), como el icono
  de una notificación. sa-nav la sienta ahí aunque la ventanita no le tape el centro (hojaConHueco con data-sa-hoja) y no
  esconde el inicio de debajo. Tocarla es de la ventanita: no se mueve ni va al centro. Al recogerse, la ventanita le
  quita el hueco y Alma vuelve a su lugar. La ventanita nunca pasa del 60 % de la pantalla ni llega a la barra de abajo.
- **Dentro de la app, solo la isla** (Juan, 17-dic-2026, el mismo día: «Cuando estemos dentro del app de Alma, las
  notificaciones push de Alma deberían estar desactivadas y solo se debería ver mensajes para el usuario por medio de la
  isla»). Con la app en primer plano, ninguna notificación de Alma sale del sistema (ni banner, ni sonido, ni lista): la
  app le pide a la isla del inicio que tome el mensaje (SADestino.sinLeer) y ahí rigen las reglas de arriba. Con la app
  cerrada o en segundo plano, el push sigue igual. El Hub igual marca `decide` en cada aviso (vozAvisoSalida_).

## Por qué
Una pantalla que se llena de ventanitas no deja ver lo que importa y Juan termina ignorándolas todas. Si solo sale lo que
espera su decisión, lo que sale importa. Si cerrar no calla, esconder no sirve. Si la roca busca su sitio a ciegas, vuelve a
caer encima del texto; con un hueco propio en la ventanita no se puede.

## Lo que no se toca
- El dibujo de Alma y de Los 4: solo dónde se pone Alma.
- Tocar la notificación del teléfono sigue abriendo ESE mensaje (Decisión 090), aunque esté callada.
- El camino de las respuestas: A · B · C y la voz siguen por mensajeResponder_ (Decisión 093).

## Dónde vive
- `js/sa-destino.js`: SADestino.reglas (abreSola, orden, botonesDe, marco), cerrar, pintar, poner y sinLeer.
- `js/sa-nav.js`: hojaConHueco y tapaCheck (el hueco de la ventanita).
- `apps-script/mensajes.js`: mensajeVestir_ (decide, urgente), mensajeCara_ y mensajeContexto_ (porque concreto).
- `apps-script/voz.js`: vozAvisoPoner_ (decide en el aviso) y vozAvisoSalida_ (decide para la app).
- alma-app: la regla delSistemaConAppAbierta en Alma/AjustesNotif.swift, que usa willPresent en Alma/Notificaciones.swift.

## Cómo se cuida
`.github/notif-ajustes.js`, bloque 13. Falla si una ventanita sale sola sin decisión, si salen dos seguidas sin que Juan
abra, si Alma y la ventanita se cruzan (en 390 × 844, 820 × 1180, 1180 × 820 y 320 × 568) o si lo informativo trae botones
de decisión. En la app, `Pruebas/AjustesNotif` falla si con la app abierta sale algo del sistema o si willPresent deja
pasar un banner antes de esa regla.

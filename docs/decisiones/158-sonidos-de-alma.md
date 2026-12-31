# 158 · Sonidos de Alma: una puerta, sonido del sistema en la app y callan en la llamada
**Estado:** vigente
**Fecha:** 22-dic-2026 · **Quién decidió:** Juan (qué: la familia **B · Cristal**, más aire y más corta, elegida en su banco el 30-dic-2026; antes, el 18-dic, la C · Madera tibia) · Claude (técnica: cómo; pedido por Alma)

## Contexto
Juan, 18-dic-2026: un efecto para «cuando inicia una llamada y cuando finaliza», y que la isla, la barra de arriba y la de
abajo tengan su sonido, «minimalistas, no intrusivos, sutiles… sólo para algunos momentos importantes». El mapa de los nueve
momentos y las reglas de calma están en `specs/2026-12-18-sonidos-de-alma/spec.md`.

## Decisión
- **Una puerta** (spec R-01). En el Hub, `SANav.sonido(momento)` (`sonidoAlma`, js/sa-nav.js) para la isla, las barras y el
  botón clave; el inicio y el fin de la llamada siguen por `sonido()` de js/alma-voz.js. En la app, `SonidosReglas`
  (alma-app, Alma/SonidosReglas.swift) decide y `VozNativa.sonar` toca. Nadie toca un sonido suelto: lo revisa
  `.github/sonidos-alma.js`.
- **En la app, sonido del sistema.** Los de barra suenan con `AudioServicesPlaySystemSound`: respetan el modo silencio del
  iPhone y no tocan la sesión de audio de la llamada. El volumen de cada uno va horneado en su WAV (el pico del mapa).
- **Callan** con una llamada viva, en Modo conferencia (y una reunión de la Sala), en Solo texto, en Modo calma, con la
  página al fondo, si el mismo sonó hace menos de 2,5 s, si otro de barra sonó hace menos de 0,25 s y si caen a menos de
  0,8 s de la campana de inicio o fin (la barra de abajo se aparta justo cuando empieza la llamada). Inicio y fin siguen
  como antes, también en conferencia.
- **Botón clave** = solo las confirmaciones importantes: Elegir en una prueba (aunque se pueda deshacer, está en el mapa), el sí de la Esfera, el «Sí» de la
  tarjeta de la isla que pide permiso y Unir en el Centro de mando; suena al confirmar, no al tocar.
- **Fuera de la app, Web Audio.** Un solo AudioContext que se abre en el primer toque, con la sesión de audio «ambient»
  (mezcla con la música de otra app y calla en silencio) y los 7 sonidos ya decodificados en memoria. En un Safari de
  iPhone o iPad sin esa sesión (antes de iOS 17) la puerta calla: mejor callar que cortar la música.
- **En el Hub también** callan con la llamada del chat, a 0,8 s de la campana (SANav.campana, que llama js/alma-voz.js),
  los primeros 4 s del inicio y cuando los avisos llegan en tanda (la isla no vuelve a abrir a menos de 2,5 s de cerrar).
  La barra de abajo suena solo donde está (el inicio) y nunca al levantar la roca.
- **Los golpes del motor propio** (Decisión 244) no son archivos: se calculan. Pasan por esta misma puerta, que les presta su audio con
  `SANav.sonidoMotor()` o devuelve null cuando calla. Apagados de fábrica; en la app, callan.
- **La familia es B · Cristal** (30-dic-2026, su última elección en el mismo banco): tres notitas de cristal que suben al empezar y dos que
  bajan al terminar, casi sin vaivén; la goma, la gota, el vidrio y la piedra, más agudos y cortos. La receta es la del banco, nota por nota.
  Los picos (qué tan fuerte suena cada uno) y las reglas de calma no cambiaron.
- **Los archivos** los hace `tools/sonidos-de-alma.py` (solo biblioteca estándar, semilla fija); nada sale de un video ni de
  ElevenLabs (spec R-04).

## Por qué
- Una puerta: así las reglas de calma viven en un solo lugar y nadie suma un sonido que Juan no pidió.
- Sonido del sistema en la app: respeta el interruptor de silencio sin que tengamos que leerlo, y no interrumpe ni
  cambia el audio de la llamada con Alma.
- Callar en la llamada y cerca de la campana: el pedido es «no intrusivos»; dos sonidos encimados ya son ruido.

## Lo que no se toca
- Sonar al cambiar de pestaña, al desplazar, con cada botón común, el Gesto de la roca o el Aviso del halo.
- Volver a Madera tibia: fue la elección anterior.
- Tocar `alma-trabaja.wav` ni la música de espera.

## Dónde vive
- `js/sa-nav.js` (la puerta: sonidoAlma, SANav.sonido) y quienes la llaman: `js/alma-isla.js`, `js/alma-tablero.js`,
  `js/sa-esfera.js`, `js/sa-prueba.js`.
- `tools/sonidos-de-alma.py` (los archivos, en assets/alma/sonidos) y la revisión `.github/sonidos-alma.js`.
- En alma-app: Alma/SonidosReglas.swift, Alma/VozNativa.swift (sonar) y Pruebas/Sonidos/main.swift.

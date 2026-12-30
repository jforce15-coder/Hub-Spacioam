# 253 · Chispas y polvo: la cuarta reacción del mismo golpe del motor propio, pocas, cortas y apagadas de fábrica

**Estado:** vigente
**Fecha:** 30-dic-2026 · **Quién decidió:** Juan (qué: que el motor propio tenga chispas y polvo, tomando la idea de su video de referencia y nunca la librería) · Claude (técnica: cómo)

## Contexto
Juan mandó el video de un juego hecho solo con código que se ve como uno comercial y dijo: «necesito que uses estos de referencia y lo adaptes a nosotros con nuestro motor
propio». De sus piezas, el motor ya tenía la física y el sonido, y ganó la imagen de cine (Decisión 252). Faltaban las chispas. En el motor, de un solo golpe del núcleo
salen a la vez el rebote, la luz y el sonido (Decisión 244): las chispas tenían que salir de ahí mismo, no de un evento aparte.

## Decisión
- **Es la cuarta reacción del mismo golpe.** La escena (`js/alma-motor-escena.js`) reparte cada golpe del núcleo: rebote, luz, sonido y, si se le pide con
  `chispas: true`, chispas y polvo. No hay otro evento ni otro reloj: vuelan con el `dt` de la escena, que ya viene con el ritmo de Alma.
- **Apagadas de fábrica.** Sin `chispas: true` no hay ninguna. Hoy ninguna página las pide: lo que Juan ve no cambia. Se ven en el banco «Imagen de cine» («Alma cae»).
- **Siguen a la luz.** Saltan solo si el golpe encendió su luz (si la pieza se había encendido hace menos de `ENTRE_LUCES`, tampoco hay chispas) y, además, nunca
  dos veces antes de `ENTRE_LUCES` en toda la escena: menos de 3 destellos por segundo, choquen las piezas que choquen.
- **Pocas y cortas** (`AlmaMotorEscena.CHISPAS`): de 3 a 8 chispas según la fuerza, más 3 de polvo; nunca más de 32 a la vez; todas se van en menos de un segundo.
  Salen rasantes de donde se tocó (así no quedan escondidas detrás de la pieza); la chispa cae con su peso y rebota apenas en el piso; el polvo se levanta despacio.
- **En calma no hay** («reducir movimiento», ahorro o Modo calma), y las que hubiera se van de una vez.
- **Sin golpes no cuestan nada:** la escena no las recorre y el dibujante no hace su paso. Con 700 piezas el paso de la física no sube (se mide).
- **Las dibuja el dibujante en un solo paso** (`o.chispas` de la cadena de imagen, `js/alma-motor-cubo.js`): puntos suaves que suman luz, después del cuarto y antes del
  gel y de Alma (nada los tapa). No agregan un brillo a Alma. Sin la cadena de imagen no se dibujan.

## Por qué
Un solo evento para todo es lo que hace que el motor se sienta físico: lo que se ve, lo que suena y lo que salta pasan en el mismo instante. Atadas a la luz y a
`ENTRE_LUCES`, las chispas heredan la regla de los destellos sin una regla nueva. Como puntos que suman luz, cuestan casi nada y no tapan lo escrito.

## Lo que no se toca
- No las saques de un evento propio ni les des otro reloj: salen de `reparte` y vuelan con el `dt` de la escena.
- No quites las dos pausas (la de la luz de la pieza y la de toda la escena): con muchas piezas chocando destellarían más de 3 veces por segundo.
- No subas el tope ni la duración sin medir; no las dibujes encima del gel ni de Alma.
- En calma, ninguna.

## Dónde vive
- `js/alma-motor-escena.js`
- `js/alma-motor-cubo.js`
- `.github/alma-motor.js`

## Lo que sigue
- Que el inicio las use, si Juan lo pide al verlas (hoy el inicio en 3D no usa el núcleo: Alma ahí no choca).

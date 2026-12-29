# 244 · El motor propio: en Alma, un solo choque mueve, alumbra y suena; Unreal, solo en Body y en Health

**Estado:** vigente
**Fecha:** 29-dic-2026 · **Quién decidió:** Juan (qué: motor propio en Alma, con luz y sonido, a cargo del equipo de movimiento; Unreal solo en Body y Health) · Claude (técnica: cómo)

## Contexto
Juan, 29-dic-2026: «Unreal lo vamos a usar únicamente en Body y en Health. En el área de todo lo que es el app de Alma, vamos a usar
nuestro motor propio. Y aquí tenemos que meterle también iluminación, sonidos. Eso se tiene que unir con el equipo de movements y sound y
physics que tenemos» · «vamos a aprender y a inspirarnos de Unreal Engine, pero no vamos a copiar su modelo». El motor nació en un
prototipo (Almas que caen, ruedan y chocan dentro de un cubo) y aquí entra al Hub. Todavía no lo carga ninguna página.

## Decisión
- **Dónde va cada uno.** Unreal, únicamente en Body (el cuerpo) y en Health. En todo lo demás de Alma, el **motor propio**.
- **Qué cubre: movimiento, luz y sonido.** `js/alma-motor.js` es el núcleo (mundo, física y órdenes, sin dibujar nada),
  `js/alma-motor-cubo.js` dibuja el cuarto y las rocas con fórmulas, `js/alma-motor-escena.js` junta todo y `js/alma-motor-sonido.js`
  calcula los golpes.
- **Un choque, un evento:** `{ quien, con_quien, fuerza, donde }`. Lo anota el núcleo en el mismo paso en que rebota, y de él, y solo de
  él, salen la luz y el sonido. Quien quiera reaccionar escucha ese evento (`alGolpe`); no calcula el choque otra vez.
- **El sonido pasa por la puerta única** (Decisión 158): el motor nunca abre audio propio, se lo pide a `SANav.sonidoMotor()` en cada golpe.
  Calla en los mismos casos que la isla y las barras, y si la puerta se cierra se apaga lo que venía sonando. **Apagado de fábrica** hasta que
  Juan lo elija en el inicio. En la app calla: ahí decide `SonidosReglas`, que todavía no tiene este momento.
- **La luz obedece las reglas de la roca:** la hora la da la fase de Alma, la respiración dura lo del token `pulso`, y una pieza no se
  enciende más de 3 veces por segundo.
- **El reloj es el de Alma** (`rocaRitmo`, que la página le pasa). Con «reducir movimiento», ahorro o Modo calma, todo aparece ya en su
  lugar: nada cae, nada se enciende, nada suena.
- **Lo cuida Physics and Motion** (`playbooks/physics-motion.md`), que con esto también cuida los golpes que suenan.
- **Con lo que ya existe.** El Motor 3D de la Decisión 242 (`js/alma-inicio3d.js`) sigue igual: es el dibujante de los objetos con malla
  (botones y barras); el del cubo dibuja lo redondo. Lo que se mueva y choque ahí usa este núcleo y este evento, no otra física.
  `js/alma-fisica.js` sigue siendo la de los botones y las barras de la página; el motor propio, la de los cuerpos dentro del cuarto.
- **Sala limpia.** Del motor de otros se aprende la idea, nunca el código: quien escribe el motor propio no abre ni copia código de Unreal,
  y no lleva librerías de terceros.

## Por qué
Con un solo evento, el golpe, el destello y el sonido no se pueden desfasar ni contradecir. Con una sola puerta de sonido, las reglas de
calma siguen en un lugar. Sin mallas ni librerías pesa menos de 40 KB y corre en el iPhone. La copia dibuja lo mismo que el prototipo que
Juan vio, punto por punto.

## Lo que no se toca
- No abras un `AudioContext` en el motor ni toques un golpe sin la puerta. No lo prendas de fábrica.
- No decidas aquí la hora, el cielo ni el ritmo: llegan de `SAVidrio.fase` y `SANav.rocaRitmo`.
- No cambies los ojos ni el logo del dibujante: son los trazos de `ds/tokens/roca.json`.
- En el inicio, la Alma grande es la roca oficial de `js/sa-nav.js`, con sus toques de siempre; el motor no dibuja otra.
- No quites `ENTRE_LUCES`: sin esa pausa, una pieza sacudida destella más de 3 veces por segundo.

## Dónde vive
- `js/alma-motor.js`
- `js/alma-motor-cubo.js`
- `js/alma-motor-escena.js`
- `js/alma-motor-sonido.js`
- `js/sa-nav.js`
- `.github/alma-motor.js`

## Lo que sigue
- Las Almas del cubo en la Habitación del inicio, como opción que Juan elige mirando, y ahí mismo si suenan.

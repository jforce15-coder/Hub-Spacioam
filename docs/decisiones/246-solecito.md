# 246 · El solecito: bajar la luz de Alma por un rato, con el mismo astro y una sola luz

**Estado:** vigente
**Fecha:** 29-dic-2026 · **Quién decidió:** Juan (qué hace) · Claude (técnica: dónde vive y cómo vence)

## Contexto
Juan pidió para Alma lo que ya le gusta de Moments: «un solecito en donde pudiéramos bajar la luz. Tenemos la luz en automático, pero también hay
un solecito que se puede bajar… Al presionarlo, el sol que está orbitando alrededor de Alma se va a posicionar donde el usuario tiene su dedo… cuando
bajamos la luz, el usuario puede preguntar si quiere dejarlo por algún tiempo determinado, 1 hora, 2 horas, 3 horas, o si lo quiere automático
nuevamente. Por si alguien quiere modo noche, un poquito más temprano».

La Habitación (Decisión 238) ya bajaba el sol y movía la hora de Alma entera, pero solo mientras se edita: al abrir otra vez volvía la hora real.

## Decisión
- **Vive en el Inicio en 3D** (Decisión 242), con su mismo interruptor: apagado de fábrica. Es una pieza de gel, «Luz», abajo a la izquierda de Alma.
- **Un solo astro.** Al apretarla, el de siempre (sol de día, luna de noche) deja su órbita, rodea a Alma y llega al dedo; al soltar vuelve a su
  órbita. Lo mueve `js/sa-nav.js` (`SANav.astro.mano`, `rocaAstroMano`; los números, en `astro.mano` de `roca.json`). La luz del cuarto llega de donde está.
- **Una sola luz.** La altura del dedo es la altura del sol de la Habitación (`AlmaHabitacion.sol`), que pone la hora que Alma pinta
  (`SAVidrio.hora`). La fase la sigue decidiendo solo `faseDia()` (Decisión 035): cielo, vidrio, halo y gel cambian juntos.
- **Hasta cuándo.** Al soltar pregunta en una barra de gel: 1 h, 2 h, 3 h o Automático. Sin respuesta en 8 segundos queda **1 hora**. Si no movió la
  luz y no contesta, no cambia nada.
- **Se guarda solo en ese aparato** (`alma_luz`: altura, hasta cuándo y cuántas horas; nada más). Al vencer vuelve sola a Automática, también si la
  página estuvo cerrada. Apagar el Inicio en 3D la borra. Si después alguien mueve el sol en la Habitación, manda eso último.
- **Se usa sin el dedo:** es un control deslizante con nombre («Atardecer, hasta las 9:40 p. m.»), flechas, Inicio y Fin; Escape cierra la pregunta.
- **Los letreros no tapan nada:** la pregunta, la confirmación y el nombre de la luz buscan el primer lugar que no pise a Alma, un botón ni su nombre.
- **No estorba:** solo cuenta lo que empieza en su pieza. Mientras se baja la luz la siesta espera; tocar o arrastrar a Alma es lo de siempre.
- **La tinta del gel se midió en toda la luz**, no solo en las cinco fases: ahora la persona puede dejarla en cualquier punto intermedio.

## Por qué
Con otro reloj, el cielo y el menú acabarían en horas distintas. Guardar solo «esta altura, hasta tal hora» y apoyarse en la puerta que ya había deja
una sola fuente de la luz y nada que limpiar al vencer.

## Lo que no se toca
- No pongas otro sol ni otra luna: es el astro de la roca.
- No decidas aquí la fase ni guardes una fase: solo la altura y hasta cuándo.
- No la mandes al Hub: es de ese aparato.
- No la hagas empezar desde el astro mismo: su órbita pasa por donde se toca a Alma y por el fondo que empieza la siesta.

## Dónde vive
- `js/alma-inicio3d.js`
- `js/alma-habitacion.js`
- `js/sa-nav.js`
- `ds/tokens/roca.json`
- `.github/inicio3d.js`
- `.github/inicio3d-navegador.js`

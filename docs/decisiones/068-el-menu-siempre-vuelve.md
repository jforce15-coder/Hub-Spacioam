# 068 · El menú siempre vuelve: una sola función lo esconde mientras gira o se inclina, y una guardia lo devuelve
**Estado:** vigente
**Fecha:** 16-dic-2026 · **Quién decidió:** Juan (el menú nunca se queda escondido); la guardia y sus números, Claude (técnica)

## Contexto
Juan, 16-dic-2026, en el iPhone (la app de Alma, el inicio): «el menú de abajo, como que primero los iconos del menú se
empiezan a ir para el centro como en un hoyo negro y después regresaron, y después toda la barra se fue y se borró, y ya no
volvió a aparecer la barra de abajo, la de navegación».

Eso es el margen de inclinación del Giro (Decisión 034): pasados 22 grados, el menú se va guardando en la roca al paso de la
inclinación (el títere), contando con que cerca de los 45 a 60 grados la pantalla gira y el Giro sigue desde ahí. Solo
volvía si el sensor decía «derecho otra vez» o si la pantalla giraba. Con el bloqueo de rotación del iPhone la pantalla no
gira: el menú se quedaba guardado mientras el aparato siguiera inclinado (la cama, el sillón). Y si el sensor dejaba de
hablar (la app al fondo y de vuelta, la página recargada), se quedaba guardado para siempre. Un error dentro de la tarea del
títere o del Giro también lo dejaba escondido, porque el bucle suelta la tarea que falla sin decir nada. Reproducido en
Playwright (iPhone 13, sensor simulado): inclinado 4 s y 10 s sin girar, el menú no está; con el sensor callado 8 s, tampoco.

## Decisión
- **Una sola función esconde el menú de verdad** mientras el títere lo dibuja: `menuGuardar(clase, on)` de
  `js/alma-tablero.js`, con las clases `ini-inclina`, `ini-girando` (la barra del inicio), `tbo-inclina` y `tbo-girando`
  (el menú del Tablero). Nadie más las pone ni las quita.
- **Mientras haya una puesta corre la guardia** (`guardiaMenu`), con su propio reloj (cada `MV.mira_ms`), que no depende del
  bucle del títere. Pregunta a `menuVuelve` (pura):
  - la pantalla no giró en `MV.espera_ms` (2,5 s) o el sensor se calló `MV.silencio_ms` (1 s) → **se abre**: el mismo
    acordeón al revés, y no se vuelve a guardar hasta que el aparato esté derecho otra vez (`IN.bloq`);
  - la tarea del títere dejó de correr, se le pidió abrirse y en `MV.abre_ms` no se abrió, la página está al fondo o la
    clase quedó puesta sin títere → **se suelta** de una vez;
  - un Giro (del inicio o del Tablero) que no terminó en `MV.giro_tope_ms` (6 s), o sin dueño, se cierra.
- Al irse la página al fondo (`visibilitychange`, `pagehide`) la inclinación se suelta; al volver (`pageshow`) la guardia mira.
- Cómo se ve y cómo se mueve el menú no cambia: con la pantalla que sí gira, el Giro es el de siempre.

## Por qué
El menú es la manera de moverse por Alma: si se esconde y no vuelve, la app queda sin salida hasta cerrarla. La pirámide
(docs/PIRAMIDE.md): primero que no pueda pasar (una sola función con salida segura), luego la revisión que lo detecta.

## Lo que no se toca
- No pongas ni quites `ini-inclina`, `ini-girando`, `tbo-inclina` ni `tbo-girando` con `classList` fuera de
  `menuGuardar`: la guardia no se enteraría y el menú podría quedarse escondido.
- No subas `MV.espera_ms` ni `MV.silencio_ms` a decenas de segundos ni quites la guardia «porque el sensor siempre habla»:
  con el bloqueo de rotación la pantalla no gira nunca.
- Lo revisa `.github/menu-siempre-vuelve.js` (en `estandares.yml`).

## Dónde vive
- `js/alma-tablero.js` (menuGuardar, menuVuelve, guardiaMenu, inclinaOye, inclinaPaso, inclinaSuelta)
- `.github/menu-siempre-vuelve.js`

# 105 · El arranque de la app aterriza en la roca del inicio
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (el qué) y Claude (técnica: cómo se mide y se cruza)

## Contexto
Juan, 17-dic-2026: «Antes de que cargue todo, aparecen los ojitos de Alma en una pantalla negra. Luego esa pantalla negra
se transforma en un círculo que se esconde en la pantalla de inicio o se desvanece. El problema es que ese círculo no está
alineado: debería estar alineado con la posición de Alma en la pantalla de inicio, para que al momento de esa animación esté
conectado. […] Esa animación completa del inicio antes estaba muy bien, aparecía desvanecido».

Lo que pasaba: desde la Transición de página (alma-app #309, 13-dic-2026) el portal nativo tapa también la primera carga
del inicio: un círculo negro (el cielo de noche) con las dos Λ al centro (otra cara, que Una sola cara ya no permite) y, al
terminar, se encogía hacia un punto fijo (abajo al centro, a 150 pt del borde: `puntoRoca` de ContentView.swift), lejos de
la roca del inicio, que está arriba del centro.

## Decisión
- El círculo **nace y termina en la roca del inicio**: su centro y su diámetro son los que la página dice de su roca
  (`alma/inicio.html` → `{ accion: "arranque", que: "listo", roca: { x, y, d } }`, medidos con `SANav.aterriza`, la misma medida que `SANav.tapada`, en el mismo
  cuadro en que empieza el fundido de la página). La app lo guarda por tamaño de pantalla para el próximo arranque. Nunca
  un número fijo.
- Mientras carga, encima va la roca oficial (`RocaAlma`, lisa como empieza la del inicio). Al abrirse la página, el círculo
  se encoge hasta ser la roca y se desvanece en lo que dura el fundido de la página, y la roca del portal se cruza con la de
  la página en el mismo lugar (sin dos rocas separadas, sin salto de tamaño).
- Mientras el círculo se encoge, la roca de la página espera escondida; al terminar aparece entera debajo de la del
  portal, que se funde, y solo su halo y su anillo entran con ese mismo fundido (sin dos halos sumados). Los tiempos son
  tokens (`ROCA.arranque` en ds/tokens/roca.json: aterriza_ms, quieto_ms con reducir movimiento, cruce_ms); la app usa los
  mismos (ArranqueReglas.swift, que su robot compara con roca.json).
- En la app, la roca del inicio **no hace su propia entrada** (`SANav.apertura({ aterriza: true })`): ya está en su lugar.
  Fuera de la app (el navegador), todo sigue igual.
- El color del fundido es **una sola constante** (`ArranqueReglas.fundido` en alma-app): de fábrica el cielo del inicio
  según la hora; Juan elige en el banco «Arranque de Alma» (A · cielo, B · negro, C · blanco).

## Por qué
Es lo que Juan pidió: que la animación esté conectada con Alma. Si la página dice dónde está su roca, el círculo cae justo
ahí en el iPhone, el iPad, de pie y acostado, aunque el inicio cambie de diseño; un número en la app se queda viejo en
cuanto la roca se mueve (eso fue lo que pasó: el punto fijo era de cuando la roca vivía abajo). El fundido del portal dura
lo mismo que el de la página, así las dos rocas se cruzan al mismo paso.

## Lo que no se toca
- Volver a encoger el portal hacia un punto calculado en la app (o con un número suelto) en vez del que manda la página.
- Devolverle a la roca del inicio su entrada propia dentro de la app: se verían dos rocas (la del portal quieta y la de la
  página bajando o subiendo). La vuelta al inicio (Decisión 271) no es esto: al volver no hay portal y la app ya tapó la roca
  de la página de encima.
- Quitar `aterriza()` de `AlmaApertura`: la app esperaría su tope (3 s) y el círculo no sabría dónde aterrizar.
- El dibujo de Alma: el portal usa la roca oficial (`RocaAlma`), nunca otra cara.

## Dónde vive
- `alma/inicio.html`: AlmaApertura (aterriza, el aviso a la app y SANav.apertura con aterriza: true).
- `js/sa-nav.js`: aperturaEmpieza (op.aterriza: la roca sin entrada propia) y rocaAterriza (SANav.aterriza, las reglas san-at).
- Los tiempos: el bloque arranque de ds/tokens/roca.json (lo copia tools/roca-generar.js al bloque ROCA de sa-nav).
- `.github/inicio-limpio.js`: la revisión (paso 1).

En alma-app (otro repo): ArranqueReglas.swift y Portal.swift, con su prueba de Pruebas/Arranque y el paso «Probar el
arranque» de su testflight.yml.

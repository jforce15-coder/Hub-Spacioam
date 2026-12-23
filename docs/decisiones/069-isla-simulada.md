# 069 · La Isla simulada: todo aparato sin isla de verdad tiene una barrita arriba al centro, súper elástica, que siempre vuelve
**Estado:** vigente
**Enmienda:** la 059 (sin isla ya no es «la roca de siempre»), la 060 (la isla virtual también es simulada y elástica) y la 061 (el iPhone con muesca o acostado tiene isla en el inicio de la app)
**Fecha:** 16-dic-2026 · **Quién decidió:** Juan (nota de voz del 16-dic-2026); dónde va en cada aparato, sus números y la guardia, Claude (técnica)

## Contexto
Juan, 16-dic-2026: «En el iPad, por ejemplo, en mi iPad ya no viene el Island Bar. Y hay otros dispositivos donde seguramente
ya no viene. Entonces vamos a simular un Island Bar… para las pantallas que no lo tienen. Y tiene que estar siempre arriba en
el centro como lo tiene Apple. Y ese Island Bar va a irse a hacer morph si muestra notificaciones… se hace más grande, más
pequeño. El Island Bar tiene que ser elástico, súper elástico… la elasticidad, esa misma que le aplicamos a Alma… y el bounce
que también hace, todo eso lo tiene que tener el Island Bar, pero al máximo… que se reduzca, que se haga más grande, que
vibre… pero siempre regresa a su estado original, que es la barrita.»

Por qué no la veía en su iPad (hechos del código, 16-dic-2026):
- En el inicio la isla propia del iPad solo se pintaba para el administrador principal y **después** de que cargaban Los 4
  (`AlmaIsla.pintar(v)`); sin esa lectura (o con otra persona) no había isla.
- Solo si la página llegaba debajo de una barra de estado de 18 a 32 pt y medía 600 o más de ancho: en Split View, en una
  ventana (iPadOS con ventanas) o sin barra de estado, nada.
- Fuera del inicio la app no pintaba ninguna isla en reposo: solo con Alma adentro (llamada minimizada, conferencia o leyendo
  una página de fuera).
- Cuando sí salía era una píldora negra de 64 × 18 pt, quieta, sin borde: sobre un fondo oscuro casi no se ve.

## Decisión
- **UNA regla dice qué isla hay**, por lado: `AlmaIslaReglas.isla(o)` (Hub) y `AlmaEnIslaReglas.isla(...)` (alma-app), con
  `es: «verdad» | «simulada»`:
  · **verdad**: el iPhone con Dynamic Island, de pie (la pinta iOS; nada cambia).
  · **simulada en la franja**: el iPad con barra de estado: la misma isla propia de siempre, al centro de la franja.
  · **simulada libre** (`libre`): el iPhone con muesca (cuelga de la muesca: una sola forma negra), cualquier iPhone acostado,
    el iPad en ventana o sin barra de estado y la app en la computadora: arriba al centro, debajo de la zona segura. La página
    le deja su lugar (`banda`): en el inicio la barra de arriba baja (`html.isla-libre`, `--isla-banda`); en la app, la página
    de fuera del inicio baja lo mismo.
  · **ninguna**: junto a una Dynamic Island de pie (nunca dos islas: se mira la pantalla, no la ventana) y en una **pestaña del
    navegador** (Safari, Chrome): arriba está la barra del navegador y una barrita quieta debajo de ella se ve como otra barra;
    ahí la isla virtual solo sale mientras dura un aviso que la pide (Decisión 060), ahora también elástica.
- **Siempre se ve**: en el inicio (la casa de la isla, `<html data-isla-casa>`) la pinta la página para todos, con o sin Los
  4; fuera del inicio, la app (`IslaSimuladaVista`). Nunca las dos a la vez.
- **El morph elástico**, UNA función por lado: `AlmaIslaReglas.elastica(de, a)` (Hub, cuadros de una animación del navegador)
  y `AlmaEnIslaReglas.Elastica` (alma-app, el mismo resorte en SwiftUI). Las piezas son las de la roca: `R.resorte` (el del
  vuelo Weebo, ampliado con su amortiguación y su frecuencia), la gelatina de `roca.json` (amortiguación del bamboleo, 0,22,
  más blanda que la roca, 0,36; y su aplastón) y el reloj de la roca (`SANav.rocaMs`). Al llegar un aviso: se encoge un poco,
  se estira con un rebote fuerte, tiembla y es la notificación; al irse se encoge de más y rebota antes de ser la barrita. El
  último cuadro es exactamente la forma de destino: nunca se queda deformada. Lo que se pasa tiene tope (`pasa`).
- **El pulso y la vibración**: cada aviso trae un pulso de luz del color de quien avisa (`brilloAviso`: una vez, ≥ 1/3 s,
  fuerza ≤ 0,6, como los avisos del halo; nunca un destello) y en la app un golpe háptico (Puente `isla`, `golpe: «aviso» |
  «vuelve»`).
- **La guardia** (`vuelve`, como `menuVuelve` de la 068): después de cada morph, al volver a la pantalla y mientras dura un
  aviso que se recoge solo, mira que todo esté en su lugar: un aviso cuya recogida se perdió se recoge; sin aviso, si la forma
  no es la barrita, vuelve (y Los 4 a su casa, y la fila sigue).
- **Reducir movimiento**: cambia de tamaño suave (`suave_ms`), sin rebote, sin temblor y sin pulso.
- Alma y Los 4 viven en ella igual que en la de verdad (Decisiones 059 y 062): la roca de Alma a la izquierda de la línea
  (no hay cámara en medio), Los 4 en su casa junto a ella.

## Por qué
Juan lo pidió con sus palabras. Una sola regla por lado (y los mismos números, revisados por `.github/isla-reglas.js` y
`Pruebas/AlmaEnIsla`) hace imposible pintar dos islas o una isla en el lugar equivocado; una sola función del morph con el
último cuadro exacto y una guardia hacen imposible que se quede deformada.

## Lo que no se toca
- No pintes una isla aparte para un aparato o una pantalla: pregunta a `isla()` y usa la entrada de siempre (`AlmaIsla.avisar`).
- No muevas la forma con transiciones propias en la simulada: el morph sale de `elastica` (o de `Elastica` en la app).
- No quites la guardia ni el tope de lo que se pasa; no subas `brillo.fuerza` sobre 0,6 ni bajes `brillo.ms` de 334.
- No pintes la barrita en una pestaña del navegador del iPhone ni junto a la Dynamic Island de pie.
- Lo revisan `.github/isla-reglas.js` (sección 10) y, en alma-app, `Pruebas/AlmaEnIsla` y el paso «Probar Alma en la isla».

## Dónde vive
- `js/alma-isla-reglas.js` (ES, isla, banda, VIRTUAL.muesca, ELASTICA, elastica, brilloAviso, resorte)
- `js/alma-isla.js` (morph, pulso, guardia, vuelve, marcar; AlmaIsla.cual, vuelve y cortar)
- `alma/inicio.html` (data-isla-casa, html.isla-libre)
- `.github/isla-reglas.js` (sección 10)
- En alma-app (otro repo): Alma/AlmaEnIslaReglas.swift (isla, Simulada, banda, barrita, paginaConIsla, Elastica, golpe),
  Alma/AlmaEnIsla.swift (IslaSimuladaVista), Alma/ContentView.swift, Alma/Puente.swift y la prueba Pruebas/AlmaEnIsla/main.swift

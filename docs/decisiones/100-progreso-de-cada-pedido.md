# 100 · El progreso de cada pedido lo calcula una sola función y Los 4 son sus puntos
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué: la línea de tiempo B con Los 4 y Fijar en la Isla) · Claude (técnica: cómo)
**Cambiada en parte por:** la [198](198-los-4-primero.md) (Los 4 primero: una palabra corta y un número).

## Contexto
Juan no sabía en qué iba cada cosa que le pide a Claude («la solicitud que yo hice… está iniciado, está analizándose…
se frenó porque chocó con otro… se reinició»). En el banco pv:1CffB5XIVuff5eucGenQFTabm8lMG5d0W eligió B · Línea de
tiempo con un cambio: «los círculos que van marcando el tiempo, que los reemplacemos por los círculos de Los Cuatro
Fantásticos… que siempre haya un coordinador, alguien que repare, otro que una». Y un botón por proceso para fijarlo en
la Isla: «me voy a otras pantallas, cierro la app y en la Isla se mantiene… Si fijo varios, debe haber una rotación…
después de una hora sin revisar se quita solo».

## Decisión
- **Una sola función decide la etapa**: `progresoEtapa_(p, h)` en apps-script/progreso.js, desde el registro de proyectos
  y la API REST de GitHub (PR, revisiones, `mergeable_state`, unión, publicación en main y la versión de TestFlight).
  Nadie escribe la etapa a mano y nadie más la calcula: la página, la isla y la app reciben la etapa, la tabla de etapas
  y la línea en la respuesta de `progreso_lista`.
- **Quién de Los 4 hace cada etapa** (`PROGRESO_ETAPAS_`): Coordinador = Recibido, Analizando y Espera tu decisión (y un
  Detenido por bloqueo, espera de afuera o pausa); Buscador = Construyendo; Revisor = Probando, Chocó, Adaptando,
  Reintentando y Detenido por una revisión que falló («el que repara»); Navegador = Unido, Publicado y En tu app («el que
  une»). Su punto en la línea es su mini universo de siempre (AlmaCuatroColores.chispa / LosCuatroIsla.punto), sin
  cambiar su dibujo.
- **El choque se recuerda**: el sha donde GitHub dijo `dirty` queda en la memoria del pedido (propiedad PEDPROG_<id>);
  un push nuevo es «Adaptando», sus revisiones nuevas «Reintentando», y en verde se olvida.
- **Fijar en la Isla**: los fijados viven en el Hub (PROGRESO_FIJADOS, como mucho 5). El Hub le pone a cada fijado su
  `quitar_en` (una hora después de llegar a «En tu app»); la isla del inicio y la Actividad en vivo de la app solo
  comparan la hora. El turno de la rotación sale de la hora (cada 6 s), igual en el Hub y en la app.

## Por qué
Si cada pantalla calculara la etapa, el Hub diría «Probando» y la app «Unido» para lo mismo. Con una función y una tabla
que viaja en la respuesta, lo que Juan ve es igual en todas partes y se prueba en un solo lugar (.github/progreso.js,
con dobles). Los 4 ya son el equipo que Juan conoce: que cada etapa tenga a su dueño responde «qué se está haciendo».

## Lo que no se toca
- No calcules la etapa en la página, la isla ni la app: lee `etapa` del Hub. La revisión lo niega si los nombres de las
  etapas aparecen en otro archivo de progreso.
- No pongas porcentajes: la línea dice la etapa y quién trabaja. **Cambió el 28-dic-2026:** Juan pidió «ver barra de progreso de cada
  tema»; es la **Barra por tema** de Alma en vivo › Desarrollo, con los pasos cumplidos de esta misma línea y sin porcentaje (Decisión 228
  (docs/decisiones/228-reporte-vivo.md)).
- La isla del inicio tiene un solo estado fijo: Fijar en la Isla no le quita el lugar a Alma (escucha o acompaña) ni a
  otro (`AlmaIsla.estadoDe`).
- La hora de quitarse la decide el Hub (`progresoFijadosVivos_`); no copies la hora en otra parte.
- Las secciones, el lugar, el turno y lo que se puede hacer ahí mismo: Decisión 143 (docs/decisiones/143-progreso-por-secciones.md).

## Dónde vive
- `apps-script/progreso.js` (la función, los fijados y las acciones progreso_lista, progreso_fijar, progreso_visto)
- `alma/progreso.html` (la línea de tiempo con Los 4 y el botón Fijar)
- `js/progreso-isla.js` (los fijados que rotan en la isla del inicio)
- `js/alma-isla.js` (AlmaIsla.estadoDe)
- `.github/progreso.js` (la revisión con dobles)
- En alma-app (otro repo): Alma/ProgresoReglas.swift, Alma/ProgresoVista.swift y la Actividad en vivo «progreso» (IslaActividades.swift)

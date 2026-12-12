# 018 · Al trabajo se le nombra por Proyecto › Subproyecto; la esfera es solo para archivos
**Estado:** vigente
**Fecha:** 8-dic-2026 · **Quién decidió:** Juan

## Contexto
Las respuestas a Juan (de las sesiones de Claude Code, de Alma, de Claudio, de la voz y del correo) y varias pantallas
(Centro de mando, Pruebas, el registro de proyectos, el tablero, el reporte mensual de consumo) agrupaban por esfera
(Propósito, Relaciones, Finanzas, Health, Comunidad, Esencia) y dentro por proyecto o área. Juan (8-dic-2026): «Cuando me
pongas las conversaciones, no me pongas las esferas. Las esferas es una clasificación más que todo para el tema de
archivos, para hacerlo simplificado, pero cuando nos refiramos a algo, no tenemos que hablar en tema de esferas, eso lo
tenemos que cambiar en todos lados, sino que tenemos que hablar en función de proyectos y de proyectos dentro del
proyecto. Por ejemplo, si estamos hablando de un tema de voz, sería Alma App › Voz. Si estamos hablando de UI/UX en
alguna de las web apps, podría ser proyecto Spacio AM › Web app Hola.»

## Decisión
- Todo trabajo (un pedido, un pendiente, una prueba, un proyecto del registro, un reporte, un correo en cola) se nombra y
  se agrupa por **Proyecto › Subproyecto** («Alma App › Voz», «Spacio AM › Web app Hola»).
- Una sola función lo dice: `proyectoRuta_` (`apps-script/proyectoruta.js`), con el catálogo `PROYECTOS_`. Primer nivel:
  Alma App, Spacio AM, The Gentle Stoic Parent y Personal (este, provisional hasta que Juan diga dónde va lo suyo).
- El registro guarda la ruta en su columna area; `proyecto_upsert` acepta `ruta` (o `proyecto` y `subproyecto`) y la
  esfera pasa a opcional. Un subproyecto nuevo nace cuando alguien lo anota.
- La **esfera se queda** en los datos y en las hojas, solo para clasificar archivos: no se borra ninguna columna ni dato.

## Por qué
Juan piensa su trabajo por proyectos y sus partes; la esfera es un cajón de archivo. Agrupar por esfera mezclaba cosas de
proyectos distintos (casi todo caía en Propósito) y lo obligaba a traducir.

## Lo que no se toca
- Las esferas del archivo: la clasificación de cada mensaje del chat ([[esfera]]), ALMA_AREAS, los cajones, la puerta de lo
  privado (`privado.js` sigue mirando la esfera para saber qué es personal) y la hoja IA_CATEGORIAS.
- Las esferas alrededor de la roca del inicio, la fila de esferas del chat y «Por tema» de Conversaciones son diseño:
  cambian solo con un prototipo que Juan elija (pregunta abierta en specs/2026-12-08-proyecto-subproyecto).
- Nadie vuelve a agrupar ni a nombrar un trabajo para Juan por esfera (lo revisa `.github/proyecto-ruta.js`).

## Dónde vive
- `apps-script/proyectoruta.js` (proyectoRuta_, PROYECTOS_, proyectoAgrupar_)
- `.github/proyecto-ruta.js` (la revisión)

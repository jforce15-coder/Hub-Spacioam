# 143 · El progreso va por secciones, con filtros que filtran y la decisión ahí mismo; GitHub no se ve
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué: B · Secciones en el banco pv:1u3ec78XrrteNLnx4LZgAcIB1_cah5h3J, y quitar GitHub de la vista) · Claude (técnica: cómo)

## Contexto
Juan, al abrir el Progreso de cada pedido: «quisiera que se viera primero cuáles son las que están trabajando y cuáles
están en cola. Porque pareciera que hay muchas paradas, pero seguramente muchas de esas que están paradas es porque están
en cola… que los tags realmente son filtros… y ahí mismo poder tomar la decisión». Y después: «quitar también la parte de
ver la unión de GitHub y el número de unión… Eso es un registro interno… pongámoslo en alguna parte para que se pueda
revisar, como algún reporte». Lo que pasaba: un pedido que nadie había tomado salía como «Recibido», igual que uno parado.

## Decisión
- **Cinco secciones, en este orden**: Trabajando ahora (con sus lugares) · En cola (con su turno) · Te espera · Frenadas
  (con su motivo) · Listas. Cada pedido va en una sola, y la decide una función pura del Hub: `progresoGrupo_` en
  apps-script/progreso.js. «Recibido» sin nadie que lo tome es **cola**; lo toma alguien cuando espera a Claudio o a Alma
  o cuando una sesión lo tocó hace menos de 6 h (la ventana de la cola de sesión).
- **Lugar y turno**: `progresoOrdenar_` numera los lugares de lo que trabaja (3 a la vez, los de la cola de sesión) y el
  turno de la cola en el mismo orden en que la cola de sesión los toma (primero los chicos, luego el más viejo).
- **La decisión ahí mismo**: `progresoAccion_` dice qué se puede hacer y por qué camino, siempre uno que ya existe:
  elegir A · B · C (`pruebaElegir`), tocar una opción o escribir (`pendienteResponder` con pj: o mp:), «Ya lo hice»
  (`pendienteResolver`) y reintentar un video (`progreso_reintentar`).
- **Los filtros filtran**: uno a la vez (Todas, Trabajando, En cola, Te espera, Frenadas, Listas), con su número.
- **GitHub no se ve**: `progreso_lista` ya no manda los cambios (`prs`) salvo con `cambios: true`, que usa el reporte
  «Cambios por pedido» de Centro de mando › Reportes (`progreso.html?cambios=1`). La etapa «Unido» se llama «Casi listo».

## Por qué
Lo que Juan veía «parado» casi siempre estaba en cola: con secciones se ve qué ocupa los lugares y qué espera turno. Si
la página o la app decidieran la sección, el Hub y la app dirían cosas distintas; con una función se prueba una vez
(.github/progreso.js). Contestar por los caminos de Pendientes y Pruebas evita una segunda forma de responder.

## Lo que no se toca
- No calcules la sección, el lugar ni el turno en la página ni en la app: léelos de `progreso_lista`.
- No pongas enlaces de GitHub, números de cambio ni «Unido» en la pantalla: van al reporte «Cambios por pedido».
- No inventes otro camino para contestar: usa los de Pendientes y Pruebas.

## Dónde vive
- `apps-script/progreso.js` (progresoGrupo_, progresoOrdenar_, progresoAccion_; Decisión 100 para la etapa)
- `alma/progreso.html` (las secciones, los filtros, la hoja y la vista ?cambios=1)
- `apps-script/reportes.js` (el reporte fijo «Cambios por pedido»)
- `.github/progreso.js` (la revisión, secciones 7 y 6)
- En alma-app (otro repo): Alma/ProgresoReglas.swift y Alma/ProgresoVista.swift

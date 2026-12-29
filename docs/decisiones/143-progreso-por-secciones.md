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
- **La cola es la misma de verdad**: el orden y lo que salta salen de `colaSesionOrden_` (apps-script/colasesion.js),
  la misma función pura que usa la cola de sesión, con sus constantes `COLA_SESION_*` (nada de copias). Lo que la cola
  salta va a **Frenadas** con su motivo («La cola lo salta: …»). Para «tomado» no cuentan los ajustes «Creado.» ni
  «Archivado» (opción `noTocado`, solo en el Progreso: la cola de sesión sigue igual).
- **Lugar y turno** (qué ocupa un lugar cambió con la 153): `progresoOrdenar_` numera lugares solo de lo que de verdad ocupa uno (las etapas de construir, hasta
  `COLA_SESION_MAX_`) y el turno de la cola en el orden de `colaSesionOrden_` (primero los chicos, luego el más viejo).
- **Un pedido con cambio nunca vuelve a la cola**: si GitHub no contestó por su cambio, la etapa base es «Construyendo ·
  Ya está el cambio», no «Recibido».
- **La decisión ahí mismo**: `progresoAccion_` dice qué se puede hacer y por qué camino, siempre uno que ya existe:
  elegir A · B · C (`pruebaElegir`), tocar una opción o escribir (`pendienteResponder` con pj: o mp:), «Ya lo hice»
  (`pendienteResolver`) y reintentar un video (`progreso_reintentar`). Qué preguntar sale de `regAccionDe_`
  (apps-script/registro.js), la misma que arma las tarjetas del Centro de mando. Con varias preguntas o grupos solo se
  apaga el que contestaste y sale el siguiente; la etapa sigue en decisión mientras falte uno.
- **Elegir no espera** (Decisión 137): en la página se elige por `ALMA.cola.mandar` (con cid y creada), se marca al
  instante y nunca se desmarca; en la app el cuerpo lleva cid y creada y espera en el aparato hasta el ok.
- **Los filtros filtran**: uno a la vez (Todas, Trabajando, En cola, Te espera, Frenadas, Listas), con su número.
- **GitHub no se ve**: `progreso_lista` ya no manda los cambios (`prs`) salvo con `cambios: true`, que usa el reporte
  «Cambios en vivo» de Centro de mando › Reportes (`progreso.html?cambios=1`). La etapa «Unido» se llama «Casi listo».
- **Cambios en vivo** (Juan, 29-dic-2026: «Quiero ver un status en vivo de todos los cambios de los últimos 10 días incluidos hoy y
  ayer»; antes «Cambios por pedido»): esa misma vista los lee de GitHub desde el aparato, sin llave (el repo es público): todo al abrir
  y, cada minuto con la página a la vista, lo que se movió. Unido = Listo, abierto = En proceso, cerrado sin unir = Cerrado. «Te
  espera» y «Frenado» salen solo de `progreso_lista`; con varios cambios abiertos en un pedido frenado se dice del pedido. La hora a
  la vista es la de la última lectura completa: si GitHub no contesta o pide esperar, queda lo último y se dice. Se entra también
  desde Progreso y Proyectos con «Cambios en vivo». No es la línea «Cambios» de Alma en vivo (Decisión 228 (docs/decisiones/228-reporte-vivo.md)), que cuenta lo unido
  en el tiempo.

## Por qué
Lo que Juan veía «parado» casi siempre estaba en cola: con secciones se ve qué ocupa los lugares y qué espera turno. Si
la página o la app decidieran la sección, el Hub y la app dirían cosas distintas; con una función se prueba una vez
(.github/progreso.js). Contestar por los caminos de Pendientes y Pruebas evita una segunda forma de responder.

## Lo que no se toca
- No calcules la sección, el lugar ni el turno en la página ni en la app: léelos de `progreso_lista`.
- No copies el orden de la cola ni las preguntas: usa `colaSesionOrden_` y `regAccionDe_`.
- No pongas enlaces de GitHub, números de cambio ni «Unido» en la pantalla: van a «Cambios en vivo».
- No pongas una llave de GitHub en la página ni guardes en el teléfono lo que dice el Hub de un pedido: solo lo público (`SACopia.cambios`).
- No inventes otro camino para contestar: usa los de Pendientes y Pruebas.

## Dónde vive
- `apps-script/progreso.js` (progresoGrupo_, progresoOrdenar_, progresoAccion_; Decisión 100 para la etapa)
- `alma/progreso.html` (las secciones, los filtros, la hoja y la vista ?cambios=1)
- `js/cambios-vivo.js` (Cambios en vivo; solo se carga en ?cambios=1) y `.github/cambios-vivo.js` (su revisión)
- `apps-script/reportes.js` (el reporte fijo «Cambios en vivo»)
- `apps-script/colasesion.js` (colaSesionOrden_) y `apps-script/registro.js` (regAccionDe_)
- `.github/progreso.js` (la revisión, secciones 7 y 6) y `.github/elegir-instantaneo.js` (1b)
- En alma-app (otro repo): Alma/ProgresoReglas.swift y Alma/ProgresoVista.swift

## Cómo se revisó
Consejo de expertos en dos rondas (7 en la primera, 5 en la segunda); todos los ALTO arreglados antes de unir.

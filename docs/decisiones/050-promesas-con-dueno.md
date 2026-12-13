# 050 · Toda promesa al huésped tiene dueño y plazo; si vence, sube a Juan y Alma la resuelve con las reglas
**Estado:** vigente
**Fecha:** 12-dic-2026 · **Quién decidió:** Juan (dueño, plazo de 30 y 15 min, que suba como urgencia con una respuesta para su sí, que Alma tome la gestión con las reglas de la casa, el presupuesto en 0 hasta que diga el monto y el estado de las amenidades); el diseño, Claude (técnica)

## Contexto
Del 23 al 28-nov un huésped de un apartamento con piscina hizo 4 consultas y Alma le dijo unas 8 veces «está con el equipo,
te escribimos por aquí». Nadie le escribió: reseña de 1 estrella. El 12-dic una consulta (todavía sin reserva) esperó 20 h
otro «lo confirmo con el equipo y te escribimos». La promesa sí se creaba, pero su plazo lo ponía el modelo (2 h o 24 h),
no tenía dueño («el equipo» no es nadie) y al vencer solo contaba en un resumen cada 6 h, de 7:00 a 21:00, enterrada entre
facturas viejas, sin el texto del huésped ni una respuesta lista. Juan dejaba sin contestar a propósito lo que no quería
autorizar: el arreglo no es decir que sí a todo, es contestar rápido aunque sea con un no claro según las reglas.

## Decisión
- El dueño y el plazo los pone el código, nunca el modelo: dueño = quien está de turno o, si no hay nadie, el administrador
  principal; plazo = 30 min, 15 si el huésped llega hoy o es una consulta para hoy o mañana (`promDueno_`, `promPlazoMin_`).
- Sin dueño no hay promesa, y sin promesa la frase «te escribimos» no sale (`promesaRegistrar_` devuelve null y
  `promesaAsegurar_` la quita).
- Una promesa con dueño que vence sube a Juan como urgencia: tarjeta de origen «promesa» (nivel 1) con lo que preguntó el
  huésped, lo que le prometimos, el dueño y una respuesta propuesta para su sí; si falta un dato, lo pide en una línea y la
  respuesta de Juan se guarda en la base de conocimiento de esa propiedad (`promesasEscalar_`, `promTarjetaRespondida_`).
- Ya subida, Alma no repite «te escribimos» en esa conversación. Si nadie responde en PROM_GESTION_MIN (30 min) o el huésped
  vuelve a escribir, Alma contesta sola, una vez, con la ficha, las reglas de la casa y el estado de las amenidades, solo en
  AUTO. Su respuesta nunca vuelve a prometer, nunca trae un número que no esté en las fuentes y nunca pasa el presupuesto.
- Presupuesto de Alma (PRES_RESERVA_USD, PRES_MES_USD) en 0 hasta que Juan diga el monto; cada uso queda anotado y avisado, y
  nunca mueve dinero.
- Las promesas viejas sin dueño siguen con su resumen de siempre: no se suben de golpe.

## Por qué
La promesa existía y nadie la veía: un número en un resumen no es de nadie. Con dueño, plazo corto y una tarjeta con la
respuesta lista, Juan contesta con un toque; y si no contesta, el huésped recibe una respuesta clara en minutos en vez de
silencio. La prueba: `.github/promesas-dueno.js`.

## Lo que no se toca
- No devolverle al modelo el plazo de la promesa ni dejar que se cree sin dueño: es lo que dejó al huésped esperando.
- No quitar el filtro de `promdValidar_` (volver a prometer, números inventados, dinero fuera del presupuesto).
- No subir de golpe las promesas viejas sin dueño (llenarían La lista de urgencias falsas).
- No hacer que la gestión de Alma mande en BORRADOR o SOMBRA, ni más de una vez por conversación.
- La respuesta de Juan en la tarjeta: «Sí, mándalo» y «Yo le escribo» son exactos; cualquier otra frase («Sí se ve el
  volcán», «No hay cuna») es el dato que faltaba, no el botón.

## Dónde vive
`apps-script/promesas.js` (dueño, plazo y registro), `apps-script/promesadueno.js` (subir, gestionar, la tarjeta),
`apps-script/presupuestoalma.js`, `apps-script/amenidades.js`, `apps-script/pendientes.js` (la respuesta en la tarjeta).

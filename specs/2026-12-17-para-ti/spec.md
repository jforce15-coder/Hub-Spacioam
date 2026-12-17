# Para ti · «Lo que necesito de ti»

## Problema
Juan no respondía las decisiones: estaban repartidas (Temas, Tareas, el registro de proyectos) y unas 86 pruebas de
producto «por probar» tapaban las pocas que de verdad pedían que eligiera. No quedaba claro qué se le pedía en cada una.

## Solución
Pendientes abre siempre en **Para ti**: una sola lista con todo lo que espera a Juan (Decidir + pruebas de elegir), fresca en
cada apertura, por Proyecto › Subproyecto y lo urgente primero. Cada tarjeta: el CTA en grande, qué es, el porqué en corto y
el control ahí mismo. Las pruebas de producto salen de Pendientes y de `pruebas_para_juan`: las prueban los bots.
Decisión 075.

## Historias de usuario
1. Como administrador principal, al tocar Pendientes veo «Lo que necesito de ti» con cuántas cosas me esperan y cuántas son urgentes.
2. Como administrador principal, en cada tarjeta leo primero qué tengo que hacer («Elige una», «Responde», «Mira la prueba y elige», «Pon la llave»).
3. Como administrador principal, elijo una opción (la recomendada se ve marcada), respondo escrito o dictado, abro la prueba o voy al lugar exacto sin salir de la lista.
4. Como administrador principal, lo que respondo desaparece con su hueco cerrándose y la sesión lo lee en `proyectos_listar quien_espera=sesion`.
5. Como administrador principal, no veo pruebas de cosas ya unidas: solo las de elegir.
6. Como administrador principal, sin nada pendiente veo «Nada te espera. Alma sigue trabajando.»
7. Como sesión de Claude, el robot `para_juan` me dice exactamente lo que Juan ve, con su CTA.

## Tickets (una rama, un PR)
- T1 · Hub: `pendCta_`, `pendPruebasDeJuan_`, filtro de producto en `pruebasParaJuan_`, aviso en `proyecto_upsert`, robot `para_juan`.
- T2 · Vista: Para ti en `js/sa-nav.js` (menú, tarjetas, número del botón) y su CSS (iPhone e iPad).
- T3 · Reglas: Decisión 075, glosario, CLAUDE.md §7 y `.github/pendientes-para-ti.js`.

## Retro del kit
Le sobró separar especificar/aclarar/planear en archivos: todo era tinta y cupo en este spec. No le faltó nada.

## Agregado el mismo día (Juan, 17-dic-2026, tinta)
8. Como Juan, leo el título de cada tarjeta en 4 palabras o menos, en una línea y sin «…»; el título largo pasa al porqué
   (`titulo_corto` con la regla única `tituloValidar_` / `tituloEnCuatro_` de `apps-script/pruebaguiada.js`).
9. Como Juan, entro a la app y el Centro de mando no se abre solo, ni con algo urgente: solo veo el número del botón.
10. Como Juan, cuando ya elegí o respondí, la tarjeta me muestra en grande lo que elegí, se ve leída y baja a «Ya respondiste»
    (las de hoy, plegable), en Para ti y en el resto del Centro de mando; el número solo cuenta lo que no tiene respuesta.

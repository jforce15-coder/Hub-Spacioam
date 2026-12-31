# 124 · Trámites: el paso previo arranca ya, cada paso con su estado y se fija en la isla
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué: por voz y chat) · Claude (técnica: cómo)

## Contexto
La investigación del trámite de la nacionalidad española tardó días y nunca empezó lo que había que hacer antes: los
antecedentes policiacos de Guatemala. Juan, 18-dic-2026: primero el plan, se detecta el paso previo y se empieza de
inmediato, sin esperar a terminar toda la investigación; el usuario ve el proceso en la isla, Alma lo lleva a la pantalla
donde él actúa, la puede minimizar o cerrar, se le avisa cuando le toca (también con la app cerrada, por la isla) y
puede **fijar** el estado de un trámite que inició para que se quede en la isla.

## Decisión
- **Paso previo** (apps-script/tramiteplan.js): lo que se saca antes y en otra entidad (antecedentes, partida de
  nacimiento, apostilla, traducción jurada, pasaporte vigente, DELE/CCSE). Lo marca la IA o se lee del texto, y
  `tramitePasos_` (la única validación) lo pone **siempre primero**; como mucho 3.
- **Arranca ya** (apps-script/cuatro.js, `cuatroPreviosPoner_`): al tocar «Empezar», en el mismo candado que el pedido,
  cada previo sale como su propia parte de Los 4 (el Navegador si tiene página o algo de Juan; si no, el Buscador), en
  paralelo con el Coordinador que todavía planea. El plan del Coordinador se **suma** (`cuatroPlanPoner_`) sin repetir
  el previo; si el pedido se retoma (Decisión 115), el previo sin terminar vuelve a salir. Sin el plan del Coordinador no
  se reparte.
- **Cada paso con su estado** (apps-script/tramitepasos.js, `tramiteVista_`, la única): **Los 4** · **Te toca a ti** ·
  **Listo** · **Atorado**. «Te toca» sale cuando un agente de ese pedido espera a Juan o cuando Los 4 dejaron listo un
  paso que es suyo (entrar, pagar, firmar, la cita); lleva el porqué y la página oficial.
- **El aviso** (`tramite_te_toca`, uno por paso): sale en la isla con **Abrir · Más tarde · Ya lo hice** (Decisión 117) y,
  con la app cerrada, por el push con isla «accion». «Ya lo hice» deja listo el paso y, si un agente esperaba, sigue
  («Listo, sigue»). Lo revisa cada tic de Los 4, aunque nadie mire.
- **En la isla y fijo**: cada trámite es un pedido `tr:<pedido>` de `progreso_lista`; su etapa la da `progresoEtapa_`
  («Te toca a ti» es la espera de Juan, atorado es detenido, «Paso 3 de 5» en curso). Se **fija y se quita** con el mismo
  botón «Fijar en la Isla» (`progreso_fijar`, Decisión 100): fijo, se queda en la isla del Hub y en la Actividad en vivo
  de la app (que alerta al pasar a «Te toca a ti»). Sin fijarlo, la isla lo muestra sola mientras se mueve o le toca a Juan.
- **Dicho por voz o chat, arranca ya** (Juan, 18-dic-2026: pidió por voz «tramitemos los antecedentes policíacos» y Los 4
  solo buscaron): `caminoEsTramite_` (caminos.js) reconoce la orden de tramitar, sacar, pedir o renovar un documento
  oficial (no las preguntas, los resúmenes ni lo que se le pide a otra persona) y la voz (`cuatroPedidoYa_`) y el chat
  (`cuatroHerramienta_`) lo lanzan con `cuatroTramiteDicho_` por el mismo `cuatroTramiteLanzar_` que «Empezar»: sus
  pasos van a la isla, su previo sale ya como parte del **Navegador** (abre la página oficial y avanza hasta donde le toca
  a Juan) y el pedido queda marcado como trámite. Repetido, no se lanza otra vez: dice qué le toca a Juan.
- **Un trámite se hace**: `caminoPlan_` sugiere el Navegador y `caminoRevisar_` devuelve un plan sin parte del Navegador;
  sin un paso de pestaña o Safari del Navegador (`cuatroTramitePagina_`) el Coordinador no lo cierra «hecho».
- **Espera a Juan, no cierra**: si el Coordinador termina con «necesito», duerme con la espera `necesito-<pedido>` (la de
  «Te toca a ti»; nota fija por tipo, `cuatroNecesitoTexto_`), cede su lugar a otro pedido, despierta con «Ya lo hice» o
  «Listo, sigue» (`cuatroNecesitoListo_` en `cuatroListoJuan_`; apagados, sigue al tocar «Seguir»), como mucho 3 veces
  por pedido, y a las 24 h sin respuesta cierra con su tarjeta y «Qué necesito». «Abrir» lleva al sitio del paso o al que
  abrió el Navegador; si no hay, a Los 4.
- **La app** (alma-app `TramiteReglas.swift`): la pantalla de la acción se minimiza (queda la barra del trámite en la
  isla), se cierra y al volver retoma donde estaba; lo que guarda es solo el id del trámite, el paso y cómo estaba.

## Por qué
Un trámite con un paso previo no avanza hasta tenerlo, y ese paso suele ser el más lento (otro país, otra oficina): si
espera a que termine la investigación, se pierden días. Con el previo primero y en paralelo, el trámite ya arrancó cuando
el plan termina. Con un estado por paso, Juan ve dónde va y solo lo interrumpen cuando le toca; fijarlo es la forma de
tenerlo siempre a la vista sin abrir la app.

## Cómo se ve (Juan, 29-dic-2026, banco «Trámite en la isla»)
- **B · Línea de pasos: la isla se ensancha** (Juan volvió a votar el 29-dic-2026; el 18-dic había elegido A · píldora, que
  ya no se usa). En reposo, la isla del inicio crece hacia los lados y enseña un punto por paso: relleno = listo, grande del
  color de quien lo hace = va en ese, lila = te toca, rojo = atorado, aro = por venir (`AlmaIslaReglas.lineaTramite`). Son
  puntos, no texto: Los 4 siguen a la vista (Decisión 198). Tocarla dice «Paso 3 de 5 · Navegador» y «Abrir».
  En el iPhone con isla de verdad van 5 puntos a los lados de la cámara, sin llegar a la hora ni a la señal de iOS
  (Decisión 211); con muesca o sin isla, de pie, no hay lugar y no se ensancha. Con varios trámites, uno: el que te toca,
  luego el fijado, luego el que se mueve.
- **En la pantalla bloqueada**: su nombre, «Fijo», «Paso 3 de 5 · Navegador» y la lista de sus pasos con palabras, sin barra
  (`ProgresoReglas.renglonesTramite`: caben 4, o 2 con el botón «Abrir» cuando te toca). Fuera de la app la isla sigue corta:
  el mini universo del que trabaja y «3/5».
- **Tocarla muestra más**: abre la hoja de ese trámite con **todos sus pasos** (Progreso en el Hub, la hoja del pedido en
  la app): cada paso con su estado, «Paso previo» si lo es y, en «Te toca a ti» o «Atorado», el porqué.
- **La línea del trámite** usa el mismo estilo de la línea de Progreso (Decisión 100): un punto por paso (no los 7 de un
  pedido), cada punto es el mini universo del de Los 4 que lo hace (`tramitePasoRol_`), el que trabaja grande y moviéndose,
  lila = te toca a ti, rojo con aro = atorado, aro tenue = por venir. Tras un «te toca» o un atorado nadie trabaja: lo que
  sigue espera.
- El Hub decide todo (`tramiteVista_` el estado, `tramitePasoRol_` el rol, `progresoPasosIsla_` la línea corta para la isla y
  la Actividad en vivo: como mucho 8 pasos, una letra por estado y 34 letras de texto). La página y la app solo dibujan.

## Lo que no se toca
- Los 4 nunca manejan contraseñas ni tarjetas, nunca pagan, envían ni firman sin el sí de Juan: «ejecutar» es investigar,
  preparar (lista, enlaces oficiales, borradores) y llevarlo al paso donde actúa él.
- El Coordinador duerme tras planear y lo trabado se retoma hasta 2 veces (Decisiones 115 y 116). El dibujo de Los 4 y de Alma.

## Dónde vive
- `apps-script/tramiteplan.js`: tramitePrevio_, tramitePasos_ (previos primero), tramitePrevios_.
- `apps-script/cuatro.js`: cuatroPreviosPoner_, cuatroPreviosEncargar_, cuatroPlanPoner_ (suma), cuatroArrancarToca_.
- `apps-script/cuatrolanzar.js`: cuatroPaginaPedir_ y cuatroLanzarPedido_ (previos), cuatroTic (tramitesRevisar_).
- `apps-script/tramitepasos.js`: tramiteVista_, tramitesRevisar_, tramiteYaLoHice_.
- `apps-script/caminos.js`: caminoEsTramite_, caminoPlan_, caminoRevisar_ (el Navegador en un trámite).
- `apps-script/cuatrolanzar.js`: cuatroTramiteLanzar_, cuatroTramiteDicho_, cuatroTramitePagina_; `apps-script/cuatrooido.js`:
  cuatroPedidoYa_ y cuatroListoJuan_; `apps-script/cuatro.js`: cuatroTerminar_ (necesito), cuatroCede_, cuatroNecesitoListo_.
- `apps-script/progreso.js` (etapa del trámite), `apps-script/mensajes.js` y `apps-script/avisotexto.js` (el aviso).

## Cómo se cuida
- `.github/tramites.js` (en estandares.yml): previos primero y arrancando ya, el plan que se suma, cada estado, el aviso una
  vez, la etapa en la isla y fijar/quitar.

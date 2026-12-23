# 180 · Sin ninguna app abierta, el paso de página espera «Abre Alma» y sigue solo al abrirla
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (20-dic-2026, a la P3 de `specs/2026-12-17-navegacion-ideal`)

## Contexto
Find by ALMA corre los trámites en el Hub (Los 4), pero los pasos que abren páginas necesitan un aparato: la app de Alma en
el iPhone o el iPad, o una pestaña de Los 4 en Safari (la Mac de la Decisión 085 sigue apagada). Si ninguno latía 5 min, el
paso vencía y el agente despertaba con un error que decía «usa el respaldo o duerme hasta que Juan abra la app»: cada
agente adivinaba qué hacer, Juan no recibía ningún aviso y nadie lo despertaba al abrir la app.

## Decisión
Juan: «El seguimiento siempre va a ser por medio de Alma. Alma, cuando esté cerrada, lo va a poner en notificaciones en el
Island Bar y la persona también puede fijarlo… y eso nos debería de seguir aun cuando Alma esté cerrada. Luego también se
debería de conectar con el resto (el escritorio) y con la Mac cuando llegue.»
- El paso que vence sin ningún aparato (`sesVencidos_`, `sinApp`) deja al agente esperando a Juan (`persona`, ref
  `sinapp-<rol>`) con el aviso «Abre Alma: Los 4 siguen esta página en cuanto la abras» (`sesSinAppEsperar_`). Su pedido
  cede el lugar y no gasta turnos mientras espera.
- En un trámite es su «te toca» (`tramiteVista_`, toca `app`, Abrir lleva a Los 4): el aviso `tramite_te_toca` sale una
  vez, titulado «Abre Alma», en la isla y, con Alma cerrada, en la notificación con isla «accion» (Decisión 117); se fija
  en la isla con el mismo botón (`progreso_fijar`, Decisión 100). Sin trámite, la tarjeta de Los 4 con notificación.
- En cuanto late cualquier aparato (la app, Safari y, cuando llegue, la Mac como un aparato más), el agente despierta solo
  y pide su paso otra vez (`sesSinAppDespertar_`, en el latido). «Ya lo hice» también lo despierta y no marca el paso hecho.
- Escritorio: el aviso es el mismo de Alma, así que llega donde llegan sus avisos (la isla del Hub en la computadora y la
  notificación). La Mac entra sola cuando exista, porque es otro aparato que late.

## Por qué
- Una sola respuesta a «nadie abierto», escrita en el código: el agente no adivina y no gasta turnos esperando.
- Juan ya tenía la isla, la notificación y el botón de fijar para los trámites (Decisiones 100, 117 y 124): «Abre Alma» usa
  las mismas piezas, así que se ve y se fija igual que cualquier «Te toca a ti».
- Abrir Alma es lo único que Juan hace: el latido despierta al agente, sin otro botón.

## Lo que no se toca
- No volver a despertar al agente con el error de «nadie abierto»: el pedido se cierra o se traba sin que Juan se entere.
- No correr el paso viejo al abrir la app (más de 10 min, `SES_VIEJO_S_`): por eso el agente lo pide otra vez.
- No marcar «hecho» un paso de toca «app» en «Ya lo hice»: Juan no hizo el paso, solo abrió Alma.
- La clave del aviso lleva `:app`: un «te toca» anterior del mismo paso no lo calla.

## Dónde vive
- `apps-script/sesiones.js`: sesVencidos_ (marca sinApp), sesSinAppEsperar_, sesSinAppDespertar_ (en el latido de sesOp_).
- `apps-script/tramitepasos.js`: tramiteVista_ (toca «app»), tramiteAvisoToca_, tramiteYaLoHice_.
- `apps-script/avisotexto.js`: el aviso «tramite_te_toca» con app («Abre Alma»).
- `.github/sin-app.js`: la prueba con dobles (paso de estandares.yml).

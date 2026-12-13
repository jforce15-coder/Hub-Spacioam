# Recibir: esfera-pestana
**Pedido tal cual:** «cuando estamos en la pantalla de inicio, si presionamos a alma y hacemos swipe hacia alguno de los
lados, debería salir de alma una nueva esfera, y esa esfera nosotros vamos a convertirla en una pestaña de navegación.
Entonces yo puedo decirle: necesito que me busques las tiendas de ropa deportiva de Valencia que vendan zapatos On, por
ejemplo. Y entonces esa va a ser una de las pestañas. Y entonces cuando suelto el dedo, se ponen a trabajar los 4
fantásticos. Y ya solo me dice a mí si necesita algo, por ejemplo, que yo haga login o algo, o que yo tome una decisión. Si
el resultado de eso es de que yo tome la decisión de a cuál página o en cuál página comprar, entonces pues ahí debería de
verse.» (Juan, 13-dic-2026, por la sesión de Claude Code)
**Lo que agregó después (mismo día, con una captura del iPad: varias ventanas de Safari en mosaico, cada una con su píldora
«Navegador · conectado», y al lado la ventana del chat):** «si abrimos un navegador, se debería abrir estas pantallas…
decimos queremos aquí ver Hospitable, hacemos inicio de sesión y ya solo dejamos la instrucción… y se queda ahí trabajando.
Luego aquí podríamos abrir otra ventana… quiero que veas tu Airbnb… Y una pestaña donde esté el chat con Alma. Y un botón
grande como el que usamos para música, para grabar, con esa textura, para mandar notas de audio, y que eso fuera alimentando
el chat con Alma.»
**En una frase, con palabras del glosario:** desde el inicio, mantener la roca de Alma y deslizar a un lado hace nacer una
esfera; mientras se sostiene, el administrador principal dice el encargo; al soltar, la esfera se vuelve una pestaña de
agente y Los 4 Fantásticos trabajan en ese pedido; solo lo buscan para entrar a una cuenta o para decidir, y la decisión
se ve en la esfera.
**Para quién es y qué le pasa hoy:** para Juan (administrador principal). Hoy un pedido a Los 4 sale del chat de Alma
(herramienta los_4) y se ve en la barra de los 4 puntitos y en sus pestañas; no hay un gesto directo desde el inicio ni un
lugar del inicio que diga «aquí va este encargo».
**Qué se sabe ya (hechos con su fuente):**
- Los gestos de hoy en la piedra quieta del inicio (js/sa-nav.js, bindStone): un toque es de la página (cfg.alTocar) o
  empieza la voz; dos toques activan la voz; **mantener quieto 420 ms abre la rueda** (LONG_MS, piedraMantener, Hub #1209
  T6) y con el dedo abajo se elige deslizando; deslizar hacia abajo más de 80 px termina solo en una llamada. Si el dedo se
  mueve más de 18 px antes de los 420 ms, la rueda no sale y hoy **no pasa nada** (la piedra solo cede con rubber). Ese
  hueco es el gesto libre: «presionar y deslizar enseguida a un lado».
- El botón roca (bindCore) es otro: un toque abre opciones, dos atrás, mantener la rueda, jalar hacia el centro habla con
  Alma. El pedido es del inicio (la piedra), no del botón.
- Los 4 (apps-script/cuatro.js, cuatrolanzar.js): cuatroLanzarPedido_ enciende a Los 4 si están apagados y deja el pedido
  al Coordinador; **el Coordinador trabaja un pedido a la vez** y los demás van en fila (CUATRO_COLA_MAX_ = 5). Topes de
  fábrica: US$3 por pedido y US$30 por día (CUATRO_FABRICA_), con un tope propio por pedido posible (opc.tope_usd). Solo el
  administrador principal pide (cuatroHerramienta_, envioGuardiaAplica_).
- El Navegador y el Buscador trabajan en su pestaña de agente en la app (sesiones.js, specs/2026-12-12-sesiones-de-los-4).
- Cuando un agente se traba, la app muestra el aviso flotante «Te toca a ti» (PiP: miniatura viva, color del agente, toque
  abre la pestaña, botón «Listo, sigue»), que otra sesión está construyendo en alma-app ahora mismo.
- Colores de Los 4: una sola fuente, js/alma-cuatro-colores.js (Decisión 053). Material de las esferas: var(--san-esfera)
  (ds/tokens/roca.json material.esfera); los personajes del Estudio (alma/musica-estudio.html) ya son esferas hijas.
- El botón grande de grabar es el pedal del Estudio (alma/musica-estudio.html: .pedal, .pboton, su anillo y su cara de
  textura oscura). Hoy vive solo dentro de esa página (CSS y marcado en línea), no en una pieza que otra pantalla pueda cargar.
**Qué no se sabe todavía:** cómo nace la esfera, dónde vive mientras trabajan, cómo se ve la decisión y cómo se reparten las ventanas de la mesa
de trabajo y dónde va el botón de grabar (banco A · B · C);
cuántas esferas a la vez, qué pasa si se suelta sin hablar y cuánto puede gastar cada esfera (aclaraciones.md).

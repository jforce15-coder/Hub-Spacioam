# Recibir: cocina-alma-se-queda
**Pedido tal cual:** «Alma debería quedarse ahí, siempre disponible para que si en algún momento se le presiona, Alma debería de interactuar con el usuario específicamente sobre lo que está viendo en pantalla o sobre lo que están hablando de la cocina. Si el usuario le hace un cambio de tema, entonces te vas a la pantalla de inicio nuevamente. Y si vuelves a preguntar sobre la cocina o sobre lo que están cocinando, entonces vuelve a la pantalla donde se quedó, que puede ser el temporizador o algo por el estilo.» (Juan, 12-dic-2026)
**En una frase, con palabras del glosario:** **Alma en la Cocina**: tocar la roca en **Cocina** abre la llamada ahí mismo sobre lo que se ve o la **cocción en curso**; si Juan cambia de tema, la app va al inicio; si vuelve a la cocina, regresa a **dónde quedó la Cocina**.
**Para quién es y qué le pasa hoy:** el administrador principal (Cocina solo se ve en sus Ajustes). Hoy, en Cocina, un toque a la roca solo la sacude y dos toques llevan al Hub: no hay forma de hablar con Alma sin salir de la Cocina, y al volver la Cocina empieza desde la biblioteca.
**Qué se sabe ya (hechos con su fuente):**
- Cocina monta la roca con `SANav.pagina()` sin proveedor de voz (`alma/cocina.html`); `saNavToque` en el inicio de la app devuelve «nope» y `saNavDoble` «hub» (`js/sa-nav.js`).
- La página puede contar los toques ella misma con `alToques` (como `alma/index.html` y `alma/roca.html`).
- En la app, cualquier página del Hub abre la llamada nativa con `{ accion: "voz", que: "hablar" }` (alma-app `Puente.swift` → `VozNativa.hablarDesdePantalla`); fuera del inicio se ve `LlamadaVista` a pantalla completa, que se baja con la notificación `.manosAlma`.
- Lo que Alma sabe de una pantalla ya llega como `contextual_update` con `verPantalla` (alma-app `VozNativa.swift`, la lectura de la página de los tres toques); en la web, `SAAlmaVoz.setContexto` (`js/alma-voz.js`).
- Las herramientas de cliente de la voz viven en `apps-script/voz.js` (`vozDefHerramientas_`) y la app las atiende en `herramientaCliente`; su línea en `playbooks/alma.json` sin `en_prompt` no suma al prompt (`apps-script/persona.js`).
- El Recetario tiene API pública: `estado()`, `ir(k, dia)`, `cambio(estado)`, `RECETA`, `PASOS`, `TERM` (`js/alma-recetario.js`). La cocción la cuida la app y se lee con `AlmaCoccion.estado()` (`js/sa-nav.js`, #1596).
- Otro equipo prepara un rediseño editorial de la Cocina: este trabajo es solo comportamiento.
**Lo que todavía es niebla:** ver aclaraciones.md.

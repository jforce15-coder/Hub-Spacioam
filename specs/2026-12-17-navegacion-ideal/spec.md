# Spec: Find by ALMA · la navegación ideal

## Problema
Juan (17-dic-2026) describió cómo quiere navegar con el navegador de Alma, que desde hoy se llama **Find by ALMA**:

> «Yo le quisiera decir al navegador: tengo que hacer el trámite para la nacionalidad española. Una vez que el usuario lo
> dice, ya se toma como una acción: enumera los pasos y, una vez enumerados, se va a la primera página y empieza a ejecutar
> la acción. Si necesita login, le pide al usuario y luego continúa hasta que ejecuta la acción. El usuario lo puede parar o
> cancelar en cualquier momento, siempre va a tener ese control. Y si hay pagos o algo de por medio, ahí se va a quedar;
> eso se queda trabajando en la Mac, entonces si el usuario cierra, igual Los 4 Fantásticos van a estar ejecutando esta
> tarea. Otra opción: quiero buscar información sobre el pago de autónomos en la página oficial de la unidad de impuestos de
> España, y me debería llevar a esa sección. Y le puedo decir: no, mejor muéstrame las cinco mejores opciones, y me debería
> mostrar las cinco mejores opciones en Google. Si pedimos una página específica, me manda a la página específica. Si es un
> trámite, siempre usamos las páginas oficiales del gobierno como principal, o las autorizadas por el gobierno para ese
> trámite. Siempre navegamos en ambientes seguros, y si vamos a ir a páginas no seguras, pedimos la autorización especial
> del usuario para seguir y le hacemos ver los riesgos.»

Hoy, un trámite pedido en la Pregunta de Los 4 sale directo a Los 4 sin que Juan vea los pasos; lo que escribe en la
Pregunta solo abre una búsqueda de Google (no entra al sitio oficial como la voz); «las 5 mejores» no existe; no hay
«Cancelar» para una tarea ni «Parar» en la pantalla de Los 4 de la app; y un sitio con https que se hace pasar por el
gobierno se abre sin aviso.

## Solución
Lo que Juan dice o escribe en Find by ALMA (la Pregunta de Los 4 o «Navega con la voz») va por una de **cuatro
intenciones**, en una sola regla:
1. **Trámite** → «Calculando los pasos…» → el **Plan del trámite**: los pasos numerados, la página oficial primero, el sitio
   de cada paso y lo que le toca a Juan (entrar, pagar, firmar, la cita). Juan los cambia y toca **Empezar** o
   **Cancelar**. Al empezar, Los 4 abren la primera página y siguen el plan; en un login se detienen («Te toca a ti») y en
   un pago esperan su sí («Aprobar pago», Juan paga él); cuando Juan termina, siguen. Corre en el Hub: sigue si Juan cierra
   la app.
2. **Sección de un sitio** («el pago de autónomos en la página oficial de impuestos de España») → busca, abre el sitio
   oficial y entra a esa parte (el motor de la Navegación por voz, ahora también al escribir).
3. **Las 5 mejores** («no, mejor muéstrame las cinco mejores opciones») → los resultados de Google de lo último que pidió,
   y Alma dice las 5 mejores numeradas (los primeros sitios distintos); «abre la 3» abre esa.
4. **Una página** (una dirección) → se abre tal cual.

Siempre en un **sitio seguro**: una sola regla dice si es oficial, confiable o no seguro; a uno no seguro no se entra sin
el sí de Juan, que antes ve los riesgos en simple (Decisión 097).

**Parar y Cancelar siempre a la vista**: «Cancelar» en el plan y en cada tarea que corre (Tareas anteriores); «Parar» arriba
en la pantalla de Los 4 (los apaga a todos y se retoman desde la Base).

## Árbol de decisiones
- Nombre del navegador → **tinta** (Juan, 17-dic-2026): «Find by ALMA». Evitar: DeskDive, Skydive, buscador de Alma.
- Las cuatro intenciones → **tinta** (Juan).
- Trámite: primero los pasos, visibles, luego la primera página → **tinta** (Juan).
- Los pasos se pueden editar antes de empezar → **tinta** (pedido del coordinador: «visible y editable»).
- Login: lo hace Juan y luego sigue → **tinta** (Juan; ya existe: Pausa de privacidad, Modo enfoque, «Listo, sigue»).
- Pagos: nada se paga sin el sí de Juan; Juan paga él → **tinta** (ya existe: Aprobar pago, Decisión 071).
- Parar o cancelar en cualquier momento → **tinta** (Juan).
- Trámites: oficiales del gobierno o autorizados por él primero → **tinta** (Juan).
- Páginas no seguras: autorización especial con los riesgos → **tinta** (Juan; Decisión 097).
- La tarea sigue aunque Juan cierre la app → **tinta** (Juan). Hoy: Los 4 piensan en el Hub (el tic); los pasos de página
  esperan a una app de Alma abierta (Reencolado) o al Safari de respaldo. La Mac (Decisión 085) está apagada hasta que
  llegue → **tinta** (Juan, 20-dic-2026, P3): el seguimiento va por Alma; sin ninguna app abierta, el paso espera «Abre
  Alma» en la isla y en la notificación (se puede fijar) y sigue solo al abrirla (Decisión 180).
- Qué cuenta como «página no segura» → **tinta técnica** (Claude, Decisión 097): sin https, IP, letras disfrazadas
  (punycode), se hace pasar por el gobierno, terminaciones de estafa, la @ escondida. Una lista de sitios peligrosos de
  afuera (Google Safe Browsing) → **niebla**: necesita una llave; ver P2.
- De dónde sale la lista de sitios oficiales por país y trámite → regla de dominios del gobierno (.gob, .gov, .gouv, gov.uk,
  europa.eu…) más una lista corta fija (Agencia Tributaria, Seguridad Social, BOE, SEPE, DGT, Policía; el Cervantes como
  autorizado para el examen de la nacionalidad). Quién la amplía → **niebla**: ver P2.
- Cómo se ve la tarjeta de «página no segura» → **tinta** (Juan eligió «B · Pantalla completa» en el banco, 17-dic-2026):
  tapa toda la página con «Mejor no entres aquí», el sitio, sus riesgos, «Volver a lo seguro» · «Entiendo los riesgos, entrar».
- Renombrar «Navegador de Alma» a «Find by ALMA» en los textos que Juan ya ve → **niebla**: ver P1. Hoy solo los textos
  nuevos dicen Find by ALMA.

## Mapa: lo que ya existía y lo que faltaba
| Pieza | Ya existía | Faltaba (este trabajo) |
|---|---|---|
| Navegador de Alma con pestañas | alma-app #396 | — |
| Pregunta de Los 4 y Tareas anteriores | Hub #1809/#1813, app #400/#403 | el plan antes de empezar; «Cancelar» en cada tarea |
| Navegación por voz (sitio oficial, sección, login) | Decisión 084 | la misma al escribir; «las 5 mejores»; trámite por voz |
| Los 4: plan del Coordinador, cola del carril, ceder el lugar | Hub cuatro.js | el plan aprobado por Juan entra al pedido |
| Login: Pausa de privacidad, Modo enfoque, «Listo, sigue» | sí | — |
| Pagos: Aprobar pago, Tarjeta de Alma | Decisión 071 | — |
| Parar | «Apagar a los 4» (chat, Centro de mando), Base de Los 4 (Decisión 083) | «Parar» en la pantalla de Los 4 de la app |
| Sitio seguro | solo https en la pestaña de agente | una regla; el permiso por sitio; el aviso en el navegador de Juan |
| Seguir sin la app | Hub (tic), Reencolado, Los 4 en Safari | la Mac (Decisión 085, apagada) |

## Historias de usuario
### H1 · El trámite empieza por sus pasos (P1)
Como administrador principal, digo o escribo «tengo que hacer el trámite de la nacionalidad española» y veo «Calculando
los pasos…» y luego los pasos numerados, con la página oficial primero y lo que me toca a mí marcado.
**Prueba sola:** en la Pregunta de Los 4, escribir el trámite. **Escenarios:** 1. **Dado** Los 4 quietos, **cuando** escribo
el trámite, **entonces** sale la lista y nada corre todavía.

### H2 · Cambio los pasos y empiezo, o cancelo (P1)
Como administrador principal, puedo quitar, reescribir o agregar pasos y tocar «Empezar» (Los 4 abren la primera página) o
«Cancelar» (no pasa nada). **Escenarios:** 1. **Dado** el plan, **cuando** quito el paso 3 y toco Empezar, **entonces** Los 4
reciben el plan sin ese paso. 2. **Cuando** escribo una tarjeta en un paso, **entonces** no se manda.

### H3 · Login y pago me esperan y luego siguen (P1)
Como administrador principal, cuando Los 4 llegan a entrar con mi cuenta o a pagar, se detienen y me lo dicen; cuando
termino («Listo, sigue» o mi sí al pago), siguen con el paso siguiente. (Ya existe; el plan lo anuncia antes.)

### H4 · Cancelo o paro en cualquier momento (P1)
Como administrador principal, en Tareas anteriores cada tarea que corre tiene «Cancelar», y arriba en Los 4 está «Parar».
**Escenarios:** 1. **Dado** dos tareas, **cuando** cancelo una, **entonces** la otra sigue y la cancelada dice «La
cancelaste».

### H5 · Ir a la sección de un sitio oficial al escribir (P2)
Como administrador principal, escribo «información sobre el pago de autónomos en la página oficial de impuestos de España»
y llego a esa parte de la sede oficial (como con la voz).

### H6 · Las 5 mejores (P2)
Como administrador principal, digo «no, mejor muéstrame las cinco mejores opciones» y veo los resultados de Google de lo
último que pedí y Alma dice las 5 mejores numeradas (los primeros sitios distintos); «abre la 3» abre esa.

### H7 · Una página específica (P2)
Como administrador principal, escribo o digo una dirección y se abre tal cual (si es segura).

### H8 · Un sitio no seguro me pide permiso con sus riesgos (P1)
Como administrador principal, si voy (yo o Los 4) a un sitio no seguro, primero veo por qué es riesgoso y decido «Volver a lo seguro»
o «Entiendo los riesgos, entrar». Los 4 nunca lo abren sin mi sí para ese sitio.

### H9 · Sigue aunque cierre la app (P2)
Como administrador principal, si cierro la app con el trámite andando, Los 4 siguen en el Hub; lo que necesita una página
espera a que abra Alma (o a la Mac, cuando llegue).

## Requisitos
- **R-01**: Una sola regla reparte las cuatro intenciones (app `IntencionReglas`).
- **R-02**: El plan se pide al Hub (`cuatro` con `plan_tramite`), máximo 10 pasos, sin claves ni tarjetas, 20 por hora.
- **R-03**: Los pasos que Juan aprobó pasan otra vez por la misma validación al empezar (`tramitePasos_`).
- **R-04**: «Cancelar» cierra solo esa tarea (`cancelar_pedido`) y saca sus pasos de pestaña del carril.
- **R-05**: Una sola regla de sitio seguro en cada lado (Hub y app) con los mismos casos de prueba.
- **R-06**: La pestaña de agente no abre un sitio no seguro sin el sí de Juan para ese sitio; ese sí no sirve para tocar.
- **R-07**: El navegador de Juan avisa antes de entrar a un sitio no seguro, con sus riesgos.

## Éxito medible
- **E-01**: Un trámite pedido nunca corre sin que Juan haya visto sus pasos y tocado «Empezar».
- **E-02**: 0 sitios no seguros abiertos por Los 4 sin un permiso anotado en la bitácora.
- **E-03**: Cancelar una tarea no detiene a las demás.

## Supuestos
- El modelo chico con 2 búsquedas encuentra la página oficial de un trámite común; si no, deja el sitio vacío y el
  Buscador la encuentra.
- El dictado y la lectura de resultados de Google funcionan como en la Navegación por voz.

## Preguntas abiertas (máximo 3, con la recomendada)
- **P1 · ¿Renombro ya «Navegador de Alma» a «Find by ALMA» en lo que ves dentro de Alma?** Lugares: el título de la Pregunta
  de Los 4, la ayuda de «Navega con la voz», el menú de pestañas, las frases de Alma por voz y el glosario.
  A · Sí, todo de una vez (recomendada: un nombre, un significado) · B · Solo en la app aparte; dentro de Alma sigue
  «Navegador» · C · Después, cuando salga la app aparte.
- **P2 · ¿De dónde sale la lista de sitios peligrosos y de sitios autorizados?** A · Google Safe Browsing (gratis, necesita
  una llave en Ajustes → Llaves) más la lista corta de oficiales que crece cuando Los 4 hallan uno (recomendada) · B · Solo
  las reglas de hoy, sin lista de afuera · C · Una lista que Juan edita a mano.
- ~~**P3 · Si no hay ninguna app de Alma abierta ni la Mac, ¿dónde siguen los pasos de página?**~~ Respondida (Juan,
  20-dic-2026): por Alma, con el aviso «Abre Alma» en la isla y la notificación, fijable, y sigue solo al abrirla; el
  escritorio y la Mac reciben lo mismo cuando laten. Decisión 180. A · Esperan a que abras Alma
  y te avisan una vez (recomendada; así es hoy) · B · El Safari de respaldo del iPad · C · Se encienden en la Mac cuando
  llegue (Decisión 085) y hasta entonces A.

## Tickets (una rama por repo, un PR por repo)
- **T1 · Hub, sitio seguro**: `apps-script/sitioseguro.js` (`sitioSeguro_`), la puerta en `sesEncolar_`, `pedir_permiso`
  con `sitio`, Decisión 097.
- **T2 · Hub, plan del trámite**: `apps-script/tramiteplan.js`, `cuatroApi_` con `plan_tramite`, el plan aprobado en
  `cuatroPaginaPedir_`, la regla de oficiales primero.
- **T3 · Hub, cancelar**: `cuatroCancelarPedido_`, `cancelar_pedido`, `cancelable` en Tareas anteriores.
- **T4 · App, reglas**: `SitioSeguroReglas.swift`, `IntencionReglas.swift`, `TramitePlanReglas.swift` y
  `Pruebas/NavegacionIdeal/main.swift` con su paso en testflight.yml.
- **T5 · App, pantallas**: el plan en la Pregunta de Los 4 (editable, Empezar · Cancelar), «Cancelar» en Tareas
  anteriores, «Parar» en Los 4, las 5 mejores y el trámite por voz en NavegadorVoz, el aviso de sitio no seguro en
  Navegador.
- **T6 · Banco A · B · C** de la tarjeta «Página no segura»: Juan eligió la B (pantalla completa), construida en alma-app (PaginaNoSeguraVista.swift).
- Revisión del check: `.github/navegacion-ideal.js` (Hub) y «Probar la navegación ideal» (app).

## Lo que no se probó en un aparato
El dictado del trámite, el plan en pantalla, las 5 mejores sobre Google real y el aviso de sitio no seguro se revisan en la
Mac del PR (pruebas Swift y compilación), no en un iPhone ni en un iPad.

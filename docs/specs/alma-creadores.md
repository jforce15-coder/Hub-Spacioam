# Alma creadores (el modelo LEGO · la base de cómo crece Alma)

> Estado: **nota y plan, nada construido**. Juan, 3-dic-2026: «Esta es la base de cómo Alma se va a implementar. Necesito
> que pongas mucha atención a esto y que hagamos un plan adaptado a nuestro modelo.» Las decisiones de la sección 6 siguen
> en niebla; se le preguntan a Juan una por una.

## 1. La idea (del video que pasó Juan: cómo LEGO convirtió a sus fans en su equipo de diseño)
- Los fans de LEGO armaban **creaciones propias** («MOC», *my own creation*), fuera de las instrucciones, con técnicas que
  ni los diseñadores de LEGO conocían. LEGO entendió que la comunidad innovaba más que ellos.
- Respuesta: **LEGO Ideas**. Cualquiera propone un set; si junta suficientes apoyos (10 000), LEGO lo revisa; si lo aprueba,
  se fabrica como **set oficial** y el creador cobra **regalías** de cada venta (alrededor del 1 % de las ventas netas).
- La comunidad tiene **reglas no escritas** (uniones «ilegales» que dañan las piezas) y premia el **buen uso de una pieza**
  (una hoja como pata de pingüino): crear con lo que ya existe.
- **Remezclar** es parte del juego («Will it Falcon?»: el Halcón Milenario armado con cualquier set).
- El ADN: usar lo que tienes (el fundador cortó yoyos sobrantes para hacer ruedas).

## 2. Por qué Alma ya es un LEGO
| LEGO | Alma hoy | Dónde está |
|---|---|---|
| Las piezas | Las **acciones del robot**, las herramientas de Alma, las pantallas y los datos (reservas, Pendientes, Kindle) | apps-script, docs/mapa-funciones.json |
| Armar sin instrucciones | El **Modo Creator**: hablando, cambia una app en un **borrador** que no toca lo en vivo | creator.js, alma/creator.html |
| Una creación propia | Lo que Juan ya armó: el **tablero del Kindle** (GitHub + Hub), el respaldo diario, la escalera de la IA | kindle/, docs/specs/kindle-tablero.md |
| Las reglas no escritas | ESTANDARES.md y los checks de `estandares.yml` (nada de llaves, datos privados fuera, una palabra un significado) | .github/ |
| La revisión de LEGO | «Preparar para publicar» → PR con capturas → «Publicar» solo con Juan | creator.js (paso 6) |
| La caja y las regalías | La **Caja de Alma** y el **Libro de transacciones** (sin dinero real todavía) | docs/specs/alma-orquestadora.md |

Lo que falta es lo que hizo LEGO: **abrir la puerta a otros creadores, mostrar lo que crean y pagarles cuando lo que crean
se usa.**

## 3. El modelo adaptado
```
Piezas de Alma ──▶ Creación (Modo Creator, en borrador) ──▶ Vitrina (otros la prueban y dicen «la uso»)
                                                                     │
                                         Aprobada por Alma (checks + seguridad + Juan) ◀┘
                                                     │
                                  Creación oficial (se instala con un toque en Alma, y en GitHub)
                                                     │
                                  Regalía del creador cada vez que se usa o se paga (Caja de Alma → Libro)
```
- **Creación**: una pantalla, una automatización, un tablero o un agente armado SOLO con piezas de Alma (sin llaves
  propias, sin código suelto en el servidor). Así se puede revisar, instalar y medir.
- **Vitrina**: la galería dentro de la app de Alma. Cada creación con su ficha: qué hace, quién la creó, qué piezas usa,
  capturas, versión, cuántos la usan. «La uso» es el voto de LEGO Ideas, pero medido por uso real, no por clics.
- **Aprobada por Alma**: la compuerta. Primero las máquinas (los checks de siempre, el revisor de seguridad, sin datos
  personales, que funcione en su prueba guiada); después Juan. Lo aprobado sube a oficial.
- **Buen uso de una pieza**: se premia crear con lo que ya existe. Si una creación usa otra (una remezcla), la regalía se
  reparte: parte para quien la remezcló y parte para quien hizo la original.
- **Regalía del creador**: lo que gana el creador cada vez que su creación oficial se usa o se paga. Sale de la **Caja de
  Alma** y queda en el **Libro de transacciones** (el mismo libro del modelo orquestador: una sola caja).
- **GitHub**: cada creación oficial también vive como repositorio público con su autor, para que se use en todos lados.
  Lo que corre fuera de Alma no tiene las piezas de Alma (el robot, los datos): la versión completa se usa dentro de Alma,
  y eso es lo que se cobra.

## 3b. El equipo de Alma: todos entran como creadores (Juan, 4-dic-2026)
Juan: «Cuando Alma tenga una empresa, habrá ciertas posiciones fijas de la estructura, pero el resto van a entrar como
desarrolladores, todos.» Es el mismo modelo de **Alma creadores**, empezando por la gente de la casa:
- **Puestos fijos**: los pocos de la estructura (los que sostienen la empresa) tienen salario de siempre.
- **Periodo de entrada**: todos los demás entran con salario y unas directrices, y desde el primer día tienen las
  herramientas de Alma (el Modo Creator). Se les ponen tareas y funciones para desarrollar soluciones. Lo que crean en
  este periodo es de Spacio AM o de Alma.
- **Creador propio**: pasado el periodo, desarrollan sus propias soluciones y quedan **a su nombre**. Ganan como
  cualquier creador: una **regalía** según el éxito o el uso de su creación (sección 3), por la Caja de Alma y anotada
  en el Libro.
- Esto responde en parte la decisión 1 (sección 6): el primer grupo de creadores es el equipo.

Decisiones en niebla de esta parte (para Juan, una por una):
1. **¿Qué pasa con el salario al terminar el periodo de entrada?** A) se acaba: solo regalías · B) baja poco a poco
   durante unos meses mientras crecen las regalías · C) queda un salario base chico más regalías.
   Recomendado: B (nadie queda sin ingreso el mes en que empieza a crear a su nombre).
2. **¿Cuánto dura el periodo de entrada?** (p. ej. 3, 6 o 12 meses).
3. **¿Lo de antes sigue pagando?** Si una creación del periodo de entrada (de Spacio AM) se usa mucho, ¿su autor recibe
   una parte pequeña? Recomendado: sí, una parte chica, para que el periodo de entrada también cuente.
4. **Lo que se crea después con las herramientas de Alma**: queda a nombre del creador, y Alma se queda la parte de la
   plataforma de cada uso (como las tiendas de apps). Falta fijar el porcentaje (decisión 2 de la sección 6).

## 3c. Hoy en Spacio AM: salario fijo más una parte de lo que se vende (Juan, 4-dic-2026)
Para el equipo de hoy, antes de la empresa de Alma: quien ya tiene salario fijo lo sigue cobrando igual, y si desarrolla
una solución que se vende afuera, recibe además una parte de lo que esa solución gane por su uso o su éxito. La empresa
se lleva la parte mayor (ya pagó el salario y pone las herramientas); el empleado, una parte menor.
- **Qué se puede vender**: lo decide el **semáforo** de [Microproyectos](microproyectos.md) (sección 2). Spacio AM es
  privado, pero lo que se construye casi siempre es técnica sin nada del negocio: conceptos, tableros, artefactos,
  modalidades, funciones. Eso es **verde** o **amarillo** y puede salir. Lo **rojo** nunca sale ni da parte a nadie:
  datos de huéspedes, propietarios y equipo, precios, la Caja, las llaves, los prompts y la orquestación de Alma.
- **De quién es**: de Spacio AM. El empleado no es dueño; recibe su parte mientras la solución se venda.
- **Quién la hizo**: la ficha de la creación dice su autor (quien la pidió y la armó, aunque la haya escrito Alma o
  Claude por él), y la regalía se anota en el Libro.

Decisiones en niebla de esta parte (para Juan, una por una):
1. **¿Cuánto se lleva el empleado?** Decidido (Juan, 4-dic-2026): **20 %** de lo que gane la solución; el 80 % es de la
   empresa.
2. **Si deja la empresa**, ¿sigue recibiendo su parte? Decidido (Juan, 4-dic-2026): **sí, siempre**, mientras la
   solución se siga vendiendo.
3. **¿Cuenta lo ya hecho?** Las soluciones que el equipo ya construyó y se vendan después, ¿dan parte? Recomendado: sí,
   desde que se acuerde, sin pagos hacia atrás.

## 3d. La Vitrina como marketplace: cuatro maneras de crear y la parte fija de Alma (Juan, 4-dic-2026)
Juan: «Vamos a convertirnos en Alma en un marketplace en donde Alma siempre ganará un porcentaje por ser el marketplace.»
La **Vitrina** es ese marketplace. Reglas:
- **La parte de Alma es fija: 20 %** de lo que gane cada creación, en cualquiera de los casos de abajo. El otro 80 % se
  reparte según el caso.

| Caso | Quién | Cómo gana |
|---|---|---|
| 1 · Equipo de Alma | Quienes Alma contrata (sección 3b) | Buen salario durante el **periodo de entrada**; después pasan a **creador por su cuenta** (freelance) |
| 2 · Personas dentro de una empresa | El equipo de una empresa que usa Alma (Spacio AM es la primera, sección 3c) | Lo que desarrollan: una parte para la empresa y una para la persona |
| 3 · Familia y amigos | Personas que Juan invita a crear (la primera la elige Juan) | **80 % para quien lo creó**, 20 % para Alma |
| 4 · Invitación | Quien trae a otra persona o empresa | Una **regalía por invitación** que dura dos años y baja el segundo (abajo) |

- **Regalía por invitación** (como un programa de referidos): se puede invitar a una empresa, a familia y amigos, o a
  personas de tu equipo (tu nómina). Por cada invitado que crea y gana, quien lo invitó recibe una parte.
  («Puedo invitar al siguiente Steve Jobs… no es que toda la vida voy a ganar 5 %.»)
  **Por tiempo, no para siempre** (Juan, 4-dic-2026; reemplaza el piso de 0,5 % para siempre): el primer año se gana
  una parte, el segundo año baja y desde el tercer año ya no se gana nada por las creaciones del otro.
  Propuesta (en niebla): **año 1, 5 %** · **año 2, 2,5 %** · **desde el año 3, nada**. Los años se cuentan desde la
  primera vez que la creación del invitado gana dinero (no desde la invitación), así nadie pierde tiempo mientras se crea.

**Qué se puede crear**: soluciones, herramientas y mejoras (las tres formas de ganar, sección 3e), y desde el
5-dic-2026 la **ejecución por resultado** como cuarta forma (sección 3h).
- **Código abierto**: casi todo en la Vitrina se puede leer y modificar. Así cualquiera puede hacer mejoras.
  (Lo rojo del semáforo de Microproyectos nunca entra.)
- **Qué sube**: como en LEGO, la comunidad vota, pero cuenta sobre todo el **uso activo**: quién la sigue usando, no
  quién la descargó (responde la decisión 3 de la sección 6).

Decisiones en niebla de esta parte (para Juan, una por una):
1. **¿De dónde sale la regalía por invitación?** A) de la parte de Alma (el 20 %) · B) de la parte del creador · C) mitad
   y mitad. Recomendado: A (el creador nunca recibe menos por haber sido invitado, y Alma paga por crecer).
2. **Cuánto por año** de la regalía por invitación (Juan ya decidió que dura dos años y baja el segundo; propuesta:
   5 % y 2,5 %, contando desde la primera vez que gana la creación del invitado).
3. **Caso 2 con la parte de Alma**: en Spacio AM se decidió 20 % para el empleado y 80 % para la empresa. ¿Eso es del
   80 % que queda después de Alma (el empleado recibe 16 % del total) o del total (Alma 20, empleado 20, empresa 60)?
   Recomendado: del 80 % que queda, así la regla de Alma es la misma en todos los casos.

## 3e. Tres formas de ganar, las mejoras, los derechos y las copias (Juan, 4-dic-2026)

**Las tres formas de ganar** en la Vitrina:

| Forma | Qué es | Ejemplos |
|---|---|---|
| 1 · **Solución** | Una app web nueva, casi siempre para un negocio: organiza la información, la conecta o ayuda a manejar el negocio | Una solución para restaurantes, una para rentas cortas |
| 2 · **Herramienta** | Algo para cualquier uso. Son personales: cada usuario arma su propio juego y no hay dos iguales | Alma tendrá unas pocas de base (contratos, voz y clonar voz con el estudio, edición de video); la mayoría serán de otros creadores |
| 3 · **Mejora** | Se pega a una solución o herramienta que ya existe y le da algo nuevo: otra función, otro comportamiento, otra vista | Juan prefiere que la mayoría sean gratis |

La cuarta forma, la **ejecución por resultado** (pagar una sola vez por un resultado que corre en el servidor de un
proveedor), se agregó el 5-dic-2026 y está en la sección 3h.

**Cómo gana una mejora**:
- La mejora gana **por lo que se hizo en la mejora**, no por la solución o herramienta de base: esa sigue siendo de su
  autor y sigue ganando lo suyo.
- El autor de la base **ve todas las mejoras** que se le hicieron, pero **no puede copiar** una y ponerla como suya.
- Si una mejora tiene éxito y la base la **adopta de forma oficial**, empieza a recibir una parte automática de lo que
  gana la base. Hasta un **20 %** de lo que gana la base se reparte entre las mejoras adoptadas (si hay 100 mejoras y se
  adoptan 10, esas 10 se reparten esa parte).
- Ese 20 % se reparte según **cuánto innova** cada mejora: cuántas funciones de la base cambia o agrega y qué tan
  importantes son, no cuántas líneas escribió.
- **Nunca cambia el dueño**: una mejora que reemplaza todo el código, o diez mejoras de la misma persona, no la vuelven
  dueña de la base ni le pasan el 100 %.

**Derechos de autor**: cada quien conserva los derechos de lo suyo. Quien trabaja en una mejora tiene los derechos de
esa mejora; el autor de la base, los de la base.

**Se gana por uso**: mientras más se usa una solución, herramienta o mejora, más gana; mientras menos, menos. Cuenta el
**uso activo** (que la sigan usando, y cuánto), no solo las descargas. Cuidado: una app lenta pero necesaria no debe
ganar más por tener más tiempo abierto. La forma justa de medirlo está en niebla (abajo).

**Abierto, pero sin robar**: casi todo se puede leer y modificar casi por completo, sin cambiar su esencia. La
competencia vale: alguien puede hacer algo parecido y competir. Lo que no vale es copiar una creación tal cual y
lanzarla como propia.

**La huella de cada creación** (para encontrar copias):
- Cada creación que se arma con Alma lleva un **ID visible**.
- Además lleva **IDs escondidos y cifrados**, repartidos en varias partes (uno al principio, uno en medio, uno al
  final; con espacios o signos en posiciones distintas) que solo juntos forman el código.
- Con eso, si ese ID aparece en otro código, se sabe de dónde salió. Y por secciones se sabe si copió todo, solo una
  parte o solo cambió una parte.

**Lo que aprendimos de otros** (investigación, 4-dic-2026):
- **LEGO Ideas**: una idea necesita 10 000 apoyos; luego un comité decide (llegar no garantiza nada). Si sale, el creador
  recibe 1 % de las ventas netas, 10 sets y su crédito. Buen modelo social (votos y umbral).
- **Pagar a las mejoras que el original adopta**: no encontramos a nadie que lo haga automático; la idea de Juan es
  nueva. Lo más cercano: Drips (el dueño fija qué porcentaje baja a lo que usa, y el dinero baja solo) y Optimism
  RetroPGF (paga después, según el impacto ya visto; atrajo a muchos solo por el dinero).
- **Comisiones de tiendas**: Shopify 0 % hasta el primer millón y 15 % después; Unity deja 70 % al creador.
- **Pagar por uso**: Spotify y Deezer exigen un mínimo de oyentes y ponen tope por usuario; Kindle Unlimited pagaba por
  páginas leídas y aparecieron granjas de clics; Roblox ya no paga por tiempo jugado, paga por usuario y retiene 60 días.
  Para Alma: el dinero de cada usuario va solo a lo que él usó, cuenta un **día activo con una tarea terminada** (nunca
  minutos abiertos: así lo lento no gana más), un mínimo de usuarios para cobrar y el pago retenido 30 a 60 días.
- **Licencias**: las abiertas de verdad (MIT, GPL) no pueden prohibir una copia. Las de **código visible** (PolyForm
  Perimeter, Functional Source License) dejan leer y modificar pero no relanzar para competir. Para las mejoras, un
  permiso corto: el autor conserva sus derechos y deja que la base la integre.
- **Medir cuánto innova una mejora**: contar líneas o commits engaña. Propuesta: qué funciones de la base toca (por la
  estructura del código) más cuántos usuarios usan esa función, y el autor de la base confirma; el 20 % se reparte en
  proporción con un piso para cada mejora.
- **Copias**: las marcas escondidas (espacios, signos invisibles) se borran con un formateador o una IA que reescribe el
  código; sirven de señuelo, no de prueba. Lo que sí funciona, en capas: (1) ID visible y registro con fecha de cada
  versión, (2) huellas por sección en el servidor (dicen qué partes se copiaron), (3) comparación por estructura para la
  copia disfrazada, (4) las marcas escondidas como extra. Más de 80 % igual = copia completa; 30 a 80 % = parcial, la
  revisa una persona; menos = solo inspirada.

Decisiones en niebla de esta parte (para Juan, una por una, después de la investigación):
1. **Cómo se mide el uso** para pagar sin premiar lo lento. Recomendado: días activos con una tarea terminada, el dinero
   de cada usuario solo para lo que él usó, mínimo de usuarios y pago retenido 30 a 60 días.
2. **Cómo se mide cuánto innova una mejora** para repartir el 20 %.
3. **Abierto o visible**: «código abierto» de verdad (MIT, GPL) deja copiar y relanzar legalmente. Para prohibir copias
   hace falta una licencia que deje leer y modificar pero no relanzar (código visible). Recomendado: código visible con
   licencia propia de la Vitrina basada en PolyForm Perimeter, revisada por un abogado.
4. **Qué pasa con una copia encontrada**: aviso, quitarla de la Vitrina, pasarle sus ganancias al original.

## 3f. Desarrolladores que trabajan para un negocio: por encargo o con una solución prehecha (Juan, 5-dic-2026)
Juan: «Hay usuarios que diseñan sistemas, por ejemplo, para una cafetería… lo desarrollan y le entregan el software al
cliente.» Es un quinto camino para entrar a la Vitrina: el desarrollador (o la agencia) que ya cobra por hacerle su sistema
a un negocio. Tinta (lo decidió Juan):
- **Por traer al negocio**: el desarrollador recibe una compensación por meter a ese negocio a Alma.
- **Desarrollo por encargo**: el negocio le paga al desarrollador por un trabajo hecho a su medida. Como ya le pagaron, el
  desarrollador se queda con el **10 %** de lo que gane ese proyecto en la Vitrina, si gana algo. Cuenta también cuando Alma
  **extrae partes** del código (o la solución completa) para que otros la usen: gana por ese uso.
- **Solución prehecha**: el desarrollador arma un diseño propio y se lo pone a varios negocios (un restaurante, otro, otro).
  Ahí no vende un trabajo para una empresa sino una solución ya hecha: **él es el dueño** y se queda con el **100 %** de lo
  que gane su desarrollo cuando otros lo usan.
- **Que todo se integre con Alma**: se fomenta con un incentivo atractivo, un **Impulso Alma**: más ganancia por un tiempo.
  El impulso se acaba si el proyecto deja de usar Alma.
- **Lo mínimo de Alma en todo proyecto: el botón roca.** Ningún proyecto de la Vitrina sale sin él.

Decisiones en niebla de esta parte (para Juan, una por una):
1. **El 100 % de la solución prehecha y el 20 % fijo de Alma.** Decidido (Juan, 5-dic-2026): es el 100 % de lo que queda
   después de Alma; el desarrollador recibe el **80 % del total** y Alma su 20 % fijo, como en todos los casos.
2. **Desarrollo por encargo: el otro 90 %.** Decidido (Juan, 5-dic-2026): es del negocio que pagó el trabajo (es el dueño
   del código) y sale del 80 % que queda después de Alma: **Alma 20 %, negocio 72 %, desarrollador 8 %** del total.
3. **Por traer al negocio**: ¿es la misma **regalía por invitación** de la sección 3d (dos años, baja el segundo) sobre lo que
   gane ese negocio en Alma, o un pago único? Recomendado: la misma regalía por invitación (una sola regla y se paga sola).
4. **Impulso Alma**: cuánto y cuánto dura. Propuesta: +10 puntos para el desarrollador durante los primeros 12 meses de un
   proyecto que usa Alma de verdad (no solo el botón roca: al menos una pieza más, como la voz, los avisos o el robot), y
   se pierde el mes que Alma deja de usarse. Sale de la parte de Alma.
5. **Cómo se comprueba el botón roca**: que la revisión de la Vitrina (la compuerta, sección 3) no deje pasar un proyecto sin
   él y que el uso de Alma se mida por días activos, igual que el uso (sección 3e).

**Privado o a la venta, y cómo se vende** (Juan, 5-dic-2026):
- **Privado**: un negocio puede no querer vender su desarrollo y quedárselo para él. No hay problema: no entra a la Vitrina,
  nadie más lo ve y no gana regalías (el 10 % del encargo es de lo que gane, así que tampoco hay).
- Quien sí quiere vender elige cómo:

| Cómo se vende | Qué se ofrece | Ejemplo |
|---|---|---|
| **Solución completa** | Todo el sistema, listo para usar | El sistema completo de una cafetería |
| **Mejora** (lo que Juan llama plugin) | Algo que se pega a una solución o herramienta que ya existe (sección 3e) | Una vista de reservas para un sistema de restaurantes |
| **Por módulos** | Solo una pieza suelta del sistema; el resto queda privado | Su módulo de voz, que es muy bueno y otro lo quiere usar |

- **Por módulos** cuida la privacidad: no se entrega la solución completa, solo la pieza que el dueño elige vender. Cada
  módulo gana por su uso, con la misma regla de reparto que su desarrollo (encargo, prehecha o del negocio).

Decisión en niebla de esta parte:
6. **Lo que Alma extrae para otros** (arriba: «Alma va extrayendo partes del código para que otros las usen») **en un
   desarrollo privado**: ¿Alma puede sacar piezas sin datos del negocio, o nada sin el sí del dueño? Recomendado: nada sin el
   sí del dueño; Alma le propone qué módulos podría vender y el dueño decide uno por uno.

## 3g. Planes: el gratuito y el de pago (Juan, 5-dic-2026)
Juan: «Para los planes estoy pensando tener un plan gratuito. El plan gratuito tiene 2 modalidades: gratuito de por vida o
temporal (recomendado). La idea es que las personas puedan desarrollar con ciertos límites, pero si ponen su creación en la
Vitrina, las ganancias son 80 % para Spacio AM y 20 % para el usuario. Si la persona quiere revertir eso, debe empezar a
pagar. El límite debe ser controlado. Suficiente para tener un par de sesiones de Creator y para temas personales.»

Tinta (lo decidió Juan):
- Hay un **plan gratuito** con dos modalidades: **de por vida** y **temporal**. El temporal es el **recomendado**.
- En el plan gratuito se puede crear con límites. Si una creación va a la **Vitrina**, lo que gane se reparte **80 % para
  Spacio AM y 20 % para el creador**.
- Para cambiar ese reparto hay que **pasar a un plan de pago**.
- El límite es **controlado** y alcanza para **un par de sesiones de Creator y temas personales** (chat, voz, Lectura,
  correo).
- **Choque a la vista (para Juan)**: la sección 3d dice que la parte de Alma es fija, 20 %, en todos los casos. El 80/20
  del plan gratuito es una **excepción** a esa regla: en el gratuito, Spacio AM se queda el 80 %. No se cambió 3d; esta
  sección dice cuándo no aplica.

### Cuánto cuesta de verdad (hechos, 5-dic-2026)
De dónde sale: el registro de cada llamada a la IA (robots `ia_cache` y `gasto`, últimos 30 días: 23 632 llamadas), el
código del Modo Creator (`apps-script/creator.js`), el tamaño real de las pantallas (`alma/*.html`) y los precios públicos
de cada proveedor. En los últimos 30 días nadie usó el Modo Creator con el modelo, así que su costo se calcula con lo que
manda cada llamada y el precio público; lo demás es **medido**.

**Qué gasta una sesión de Creator** (abrir una app, pedir cambios hablando, deshacer, «Preparar para publicar»):
| Pieza | Qué llama | Costo por vez |
|---|---|---|
| Cada cambio | Un pedido al modelo medio con la pantalla entera (mediana de las pantallas: ~23 000 caracteres, ~7 000 tokens; las grandes, hasta ~55 000 tokens) y respuesta corta en JSON; el enrutador con el modelo básico casi no cuesta | ~US$0,03 (pantalla típica) · ~US$0,20 (pantalla grande) · ~US$0,35 si sube al modelo avanzado |
| Cada frase con Claudio | Claudio local: el dictado del iPhone (gratis), el Hub piensa (como el Chat operativo, **medido**: US$0,034 por llamada) y habla la voz local (gratis) | ~US$0,03 |
| Voz de ElevenLabs (si se usa en vez de la local) | Agente completo ~1 000 créditos por minuto; voz híbrida ~170 (medido, glosario «Voz híbrida»); precio público ~US$0,20 por 1 000 créditos | ~US$0,20 por minuto (completo) · ~US$0,03 por minuto (híbrida) |
| «Preparar para publicar» | Una sesión de Claude que arma el PR con capturas. Hoy la paga el plan de Claude de la empresa; con creadores de afuera sería por tokens | ~US$1 (mediana) · hasta ~US$5 (sesión larga) |
| Revisiones de GitHub (Actions) | Los repos de la Vitrina son públicos: los minutos son gratis | US$0 |

| Sesión de Creator | Mediana | Peor caso |
|---|---|---|
| Qué se supone | 15 cambios en una pantalla típica, 15 frases con Claudio local, 1 publicación | 40 cambios en pantallas grandes con reintentos y algunos en el modelo avanzado, 40 frases, 30 min con el agente completo de ElevenLabs, una publicación larga |
| Costo para Spacio AM | **~US$2** | **~US$20** |

**Qué gasta una persona al mes en temas personales**:
| Uso | Mediana | Peor caso |
|---|---|---|
| Chat con Alma (medido: US$0,034 por mensaje) | 150 mensajes: ~US$5 | 900 mensajes (30 al día): ~US$31 |
| Voz | Voz local (gratis) más lo que piensa el Hub: ~US$0,60 | 60 min con el agente completo de ElevenLabs: ~US$12 |
| Lectura (resumen de la semana, medido: ~US$0,001 cada uno) | ~US$0,05 | ~US$0,20 |
| Correo (clasificar, medido ~US$0,004 cada uno; leer un adjunto, ~US$0,034) | 300 correos y 10 adjuntos: ~US$1,50 | 1 000 correos y 60 adjuntos: ~US$6 |
| **Total al mes** | **~US$7** | **~US$50** |

Para comparar: un usuario muy activo de hoy (el chat operativo de todos los administradores juntos) gasta del orden del peor
caso. Lo que más pesa es el chat con el modelo y la voz de ElevenLabs; la voz local y Claudio local casi no cuestan. Si el
chat pasa al modelo medio nuevo, cada mensaje baja cerca de un tercio (precio público más bajo).

### La propuesta: tres niveles con un tope en dinero (en niebla, decisión e)
Para que el límite sea **controlado** de verdad, cada plan tiene un **tope de costo al mes** medido con el mismo registro de
llamadas y de créditos de voz. El usuario no ve dólares: ve su **Energía de Alma** (una barra que baja con el uso y se llena
cada mes) y lo que le alcanza («te alcanza para ~1 sesión de Creator y ~60 mensajes»). 1 punto de energía = US$0,01 de costo
real. Lo que no cuesta (la voz local, ver sus datos, la Vitrina, sus creaciones ya publicadas) no gasta energía.

| Nivel | Energía al mes (tope de costo) | Alcanza para | Qué no incluye | Costo para Spacio AM por usuario |
|---|---|---|---|---|
| **Gratuito de por vida** | **1 000** (US$10) | 2 sesiones de Creator + ~150 mensajes de chat + voz local sin límite + Lectura y correo básicos | Modelo avanzado, voz de ElevenLabs | Tope US$10 al mes; estimado ~US$5 (casi nadie gasta todo) |
| **Gratuito temporal** (recomendado) | **3 000** (US$30) durante **30 días**, una sola vez | ~6 sesiones de Creator + ~400 mensajes + ~30 min de voz híbrida + modelo avanzado con su tope diario | — | Tope US$30 una vez por persona; estimado ~US$12 |
| **De pago** | **2 500** (US$25) cada mes, y recargas solo con un sí | ~5 sesiones de Creator + ~400 mensajes + ~60 min de voz híbrida + modelo avanzado | — | Tope US$25 al mes; estimado ~US$12 |

**El control al llegar al tope** (igual en los tres):
1. Al **80 %**: aviso claro («te queda 20 % de energía este mes; se llena el 1 de enero»).
2. Al **100 %**: se **pausa** solo lo que cuesta (el chat con el modelo, los cambios del Modo Creator, la voz de ElevenLabs).
   Sigue lo gratis: la voz local para cosas simples, ver sus datos, la Vitrina y **sus creaciones publicadas siguen
   funcionando y ganando**. Nada se borra.
3. **Nunca se cobra sin permiso**: no hay paso automático al plan de pago ni recarga automática. Cada cobro pide un sí, con
   el monto a la vista.
4. El tope lo hace cumplir el Hub antes de cada llamada (como el tope diario del modelo avanzado del Modo Creator), no una
   nota: si no queda energía, la llamada no sale.

### Decisiones en niebla de esta parte (para Juan, una por una, de la más urgente a la menos)
a. **En qué se diferencian el temporal y el de por vida, y qué pasa cuando vence el temporal.**
   A) El temporal da más por 30 días y al vencer pasa solo al de por vida; nada se borra · B) la persona elige uno al
   entrar: el de por vida (poco, para siempre) o el temporal (más, por 30 días) y al vencer el temporal tiene que pagar o
   se pausa · C) el temporal dura 90 días con el mismo límite que el de pago.
   Recomendado: **A** (nadie pierde lo que creó, el recomendado es el camino normal de entrada y el gasto queda acotado).
b. **El reparto al empezar a pagar y al dejar de pagar.** Recomendado: el reparto normal (sección 3d) vale **desde el mes
   en que empieza a pagar en adelante**, sin cambiar lo ya ganado; si deja de pagar, **vuelve al 80/20 para lo que gane
   después**. Lo ya ganado no cambia nunca, ni hacia atrás ni hacia adelante.
c. **Precio del plan de pago.** A) **US$29 al mes** con tope de costo US$25 · B) US$19 con tope US$15 · C) US$49 con tope
   US$40. Recomendado: **A**. Con la mediana medida (~US$12) queda ~US$15 de margen después del cobro con tarjeta (~US$1);
   aun si alguien gasta todo su tope, Spacio AM no pierde (el tope siempre queda debajo del precio menos el cobro). Cobrar
   por la web o la Caja de Alma, no dentro de la app de iPhone (Apple se quedaría 15 a 30 %; sección 7).
d. **¿El 20 % del creador gratuito tiene un mínimo para cobrar?** Recomendado: sí, **US$10 acumulados**; lo que no llega
   se guarda y se suma al mes siguiente, nunca se pierde, y se paga con la misma retención de 30 a 60 días de la sección
   3e.
e. **La unidad que ve el usuario.** A) **Energía de Alma** (una barra, con «te alcanza para…») · B) dos cuentas separadas:
   sesiones de Creator al mes y mensajes al mes · C) solo dólares. Recomendado: **A**: es un solo número, sirve para todo
   lo que cuesta (chat, voz, Creator) y deja el control exacto en dinero; B es fácil de leer pero la voz y el correo no
   caben en ninguna de las dos.
f. **Quién gasta cuando se usa una creación de otro.** Recomendado: la energía de **quien la usa**, no la del creador (si
   no, una creación gratuita con éxito dejaría sin energía a su creador).
g. **Cómo se combina el 80/20 del gratuito con los otros repartos** (equipo 3b, empresa 3c, encargo y prehecha 3f, mejoras
   3e). Recomendado: el creador en plan gratuito recibe **la cuarta parte** de lo que le tocaría con plan de pago y el resto
   va a Spacio AM (80 % → 20 % en el caso normal; un desarrollador por encargo, 8 % → 2 %). La regalía por invitación no
   cambia: sale de la parte de Alma.

## 3h. Pagar por resultado (GaaS) (Juan, 5-dic-2026)
Juan: «Tal vez un negocio, una empresa o una persona no necesitan el software para ellos utilizarlo. Sino que a veces lo
que necesitan es simplemente ejecutar alguna tarea específica… Hay un cobro por ejecución. Es un cobro específico, una sola
vez. Se hace el cobro, te da el resultado. El que tiene la solución lo va a ejecutar en su servidor; nosotros como invitados
solo vamos a pasar la información que ellos necesitan.» Es el paso de **rentar herramientas** (SaaS: pagas por usar el
software) a **rentar a quien entrega el resultado** (GaaS, agentes como servicio: pagas por el trabajo terminado).

Es la **cuarta forma de ganar** de la Vitrina, junto a **solución**, **herramienta** y **mejora** (sección 3e). Se llama
**Ejecución por resultado**; el negocio que la corre es el **Proveedor de ejecuciones**.

Tinta (lo decidió Juan):
- La persona **no quiere instalar nada**: quiere un resultado, una sola vez, para algo suyo (un proyecto personal, algo que
  se le acaba de ocurrir) que no es parte de su negocio ni de sus apps. No se vuelve una herramienta ni una mejora suya.
- **Alma primero usa lo suyo**: generar imágenes y video, apoyo con comunicaciones y sus demás herramientas.
  Desde la **competencia justa** (abajo): lo suyo también se mide, y si una de afuera rinde mejor, conviene usar esa.
- **Si Alma no lo tiene**, lo dice y ofrece negocios de la Vitrina que tienen esa habilidad especializada.
  Desde la **competencia justa** (abajo): en una ejecución técnica Alma no da a escoger; propone uno, el de mejor
  rendimiento medido.
- **Cobro por ejecución**: un cobro único por un resultado. Se cobra y se entrega el resultado.
- **Corre en el servidor del proveedor**, no en Alma. Alma va como **invitada**: solo pasa la información que el
  proveedor necesita para hacer el trabajo.

Ya es tinta de antes y vale aquí: nada sale a un tercero sin el **sí** del usuario para eso exacto; nunca se cobra sin un
**sí**; lo **rojo** del semáforo de [Microproyectos](microproyectos.md) (datos de huéspedes, propietarios y equipo, llaves,
la Caja) nunca sale; el dinero pasa por la **Caja de Alma** con Stripe y queda en el **Libro de transacciones**; si el
proveedor falla, **Alma le devuelve al cliente y después le reclama al proveedor** ([Alma orquestadora](alma-orquestadora.md),
sección 5, ramas 1 y 4). Es el modelo orquestador llevado a trabajos digitales: Alma trae al cliente y reparte el trabajo.

### El flujo, con un ejemplo
Ejemplo: una persona le pide a Alma «quítale el ruido de fondo a este video y ponle subtítulos en inglés; es para el
cumpleaños de mi mamá».

```
Pedido ──▶ ¿Lo hace Alma? ──sí──▶ lo hace con sus herramientas (gasta Energía de Alma, sección 3g)
                 │ no
                 ▼
     Alma elige UNO por su rendimiento medido (competencia justa, abajo)
                 ▼
     Tarjeta: resultado esperado, precio, tiempo, qué datos se mandan
                 │ «Sí»
                 ▼
     Se aparta el monto ──▶ se manda solo lo necesario ──▶ el proveedor lo corre en su servidor
                 │                                                     │
                 │              entrega a tiempo ◀─────────────────────┘
                 ▼
     Alma revisa que llegó lo pedido ──▶ se cobra lo apartado ──▶ Libro ──▶ reseña
```

1. **Pedido**: la persona dice lo que quiere, como siempre (chat, voz o la app).
2. **Alma busca en lo suyo**: si sus herramientas lo resuelven, lo hace ella y no hay ejecución por resultado.
3. **Si no, Alma elige un proveedor** de la Vitrina por su **rendimiento medido** (competencia justa, abajo) y lo muestra
   en una tarjeta: el **resultado esperado**, el **precio** (fijo, en dinero), el **tiempo** prometido y **exactamente qué
   datos se van a mandar** («el video de 2 min y el idioma: inglés»). La persona no elige entre proveedores.
   (La primera versión de esta sección, del mismo día, mostraba de 1 a 3 proveedores para elegir; cambió con la
   competencia justa.)
4. **Sí del usuario** con el monto a la vista. Sin sí, no sale nada ni se cobra nada.
5. **Se manda solo lo necesario**: los campos que el proveedor declaró, nada más. Nada rojo.
6. **El proveedor lo corre en su servidor** y devuelve el resultado (un archivo, un texto, un enlace).
7. **Se cobra y se pide la reseña**: Alma revisa que el resultado llegó y es del tipo pedido, cobra lo apartado, lo anota
   en el Libro con la parte de Alma y pide una reseña de una línea.

**Si falla o no entrega**:
- **No entrega a tiempo** (el tiempo prometido más un margen): se libera lo apartado, no se cobra nada y Alma propone el
  siguiente proveedor por rendimiento (con un nuevo sí).
- **Entrega algo que no es lo pedido** (otro formato, vacío, roto): la persona lo dice dentro de un plazo corto; el
  proveedor tiene una sola oportunidad de rehacerlo, y si no, se devuelve todo.
- **Necesita más datos o cuesta más** (el video era más largo): el proveedor no puede cobrar de más. Alma vuelve a
  preguntar con el nuevo monto y los nuevos datos; sin un nuevo sí, se cancela sin costo.
- Cada falla cuenta en la ficha del proveedor; varias seguidas lo pausan en la Vitrina hasta que la compuerta lo revise.
- Al terminar (bien o mal), el proveedor borra lo que recibió (decisión 1, abajo).

**Choques a la vista (para Juan)**:
- La sección 3 dice que una **creación** se arma *solo con piezas de Alma, sin código suelto en el servidor*, para poder
  revisarla y medirla. Una ejecución por resultado corre **fuera**, en el servidor de otro: Alma no ve su código. No se
  cambió la sección 3: la ejecución por resultado **no es una creación**, y la compuerta revisa otra cosa (lo que entra,
  lo que sale, el tiempo y el precio, decisión 5).
- La sección 3e dice que casi todo en la Vitrina es de **código visible**. El código de un proveedor de ejecuciones queda
  privado: se vende el resultado, no el código. Es una excepción, como el desarrollo privado de la sección 3f.
- La **edición de video** está entre las herramientas de base de Alma (sección 3e). En el ejemplo, Alma la usa primero; el
  proveedor solo entra para lo que ella no hace (quitar ruido y subtitular, si no lo tiene).

### Lo que hay en 2026 para conectar proveedores (hechos, 5-dic-2026)
- **MCP** (Model Context Protocol) es la forma común de que un agente descubra las herramientas de otro servidor y sus
  datos de entrada; hoy lo cuida la Agentic AI Foundation (Linux Foundation). Para trabajos largos (un video) existe la
  extensión **Tasks** de MCP: se pide ahora y se recoge el resultado después.
- **Cobrar por herramienta**: x402 (el pago dentro de la misma llamada, con monedas digitales; Cloudflare y Vercel tienen
  `paidTool`), el protocolo de pagos de máquinas de Stripe (marzo de 2026) y AP2 de Google. Ninguno trae topes de gasto
  propios: los equipos los ponen aparte.
- Para Alma eso significa: **el contrato técnico puede ser MCP; el dinero, no**. El dinero sigue por la Caja de Alma con
  Stripe (ya es tinta), con el sí de la persona y el Libro; el proveedor nunca le cobra directo a quien lo usa.

### Decisiones en niebla de esta parte (para Juan, una por una, de la más urgente a la menos)
1. **Qué datos salen y cómo se protegen** (decide qué se puede construir).
   A) Alma muestra en la tarjeta **exactamente** qué manda; solo los campos que el proveedor declaró; nada rojo, nunca; el
   proveedor **no puede guardar ni reusar** los datos (ni para entrenar) y los borra al entregar; lo firma al entrar a la
   Vitrina · B) lo mismo, pero el proveedor puede guardar los datos un tiempo para poder rehacer · C) que cada usuario lo
   acepte en las condiciones del proveedor.
   Recomendado: **A**. Además, Alma pasa los datos por la misma revisión de lo rojo antes de mandarlos (si hay un teléfono
   o un nombre de huésped, se niega y lo dice), y un enlace que vence en vez del archivo cuando se pueda.
2. **Cuándo se cobra.** A) **se aparta al decir sí y se cobra al entregar**; si falla, se libera · B) se cobra al decir sí
   y se devuelve si falla · C) se cobra al entregar, sin apartar.
   Recomendado: **A** (Stripe deja autorizar ahora y cobrar después; nadie paga por algo que no llegó y el proveedor sabe
   que el dinero está). Encaja con la rama 4 de Alma orquestadora: si algo falla, Alma devuelve primero.
3. **La parte de Alma por ejecución.** A) **el mismo 20 %** de la Vitrina · B) un porcentaje distinto (p. ej. 10 %, como
   el margen supuesto del Libro) · C) una tarifa fija por ejecución.
   Recomendado: **A** (una sola regla en toda la Vitrina). Se muestra como en Alma orquestadora: «tarifa de gestión de
   Alma», visible. El precio que ve la persona ya la incluye.
4. **Cómo se conecta el proveedor.** A) **un servidor MCP** con un contrato estándar de la Vitrina: cada habilidad
   declara qué datos pide, qué entrega, su **precio fijo** y su **tiempo**; los trabajos largos con Tasks · B) una API
   simple propia (mandar pedido, preguntar estado, recoger resultado) · C) las dos: MCP de base y una API simple para
   quien no sepa MCP.
   Recomendado: **A**, y B solo si un buen proveedor no puede. Sin x402 ni monedas digitales: el pago va por la Caja.
5. **Quién puede ser proveedor y cómo se aprueba.** A) **la compuerta de Alma** (sección 3): pruebas automáticas con datos
   de prueba (lo que pide coincide con lo declarado, entrega a tiempo, el resultado es del tipo prometido, no pide nada
   rojo) y después Juan · B) solo negocios que Juan invite al principio, con la misma compuerta · C) abierto a cualquiera.
   Recomendado: **B y luego A**: los primeros los elige Juan; cuando la compuerta automática ya esté probada, se abre.
   El proveedor firma el trato de datos (decisión 1) y el de reembolsos (si falla, Alma le descuenta lo devuelto).
6. **Energía de Alma o dinero, y el plan gratuito.** A) **dinero**: lo de Alma gasta Energía (sección 3g) y una ejecución
   por resultado se paga aparte, en dinero, con el monto a la vista · B) se paga con Energía de Alma (se compra más) ·
   C) las dos.
   Recomendado: **A**: la Energía mide lo que le cuesta a Spacio AM; una ejecución tiene precio de otro negocio. Quien
   está en el plan gratuito también puede comprar ejecuciones (es una compra, no una creación; el 80/20 no aplica). Para
   **ser proveedor** hace falta el plan de pago (corre servidores y vende a otros; así no aplica el 80/20 del gratuito).
   Cobro por la web o la Caja, no dentro de la app de iPhone (sección 7).
7. **¿Alma misma vende sus herramientas por resultado a quien no es usuario?** (p. ej. otra empresa le pide a Alma una
   imagen o un video por su API). A) sí, más adelante, con el mismo contrato que los proveedores · B) solo a usuarios de
   Alma · C) no por ahora.
   Recomendado: **C por ahora y A después**: primero que funcione hacia adentro; después Alma es un proveedor más con sus
   herramientas verdes (nunca lo rojo).

### Lo que la idea del video sugiere para Alma (propuesta en niebla, no decisión)
Vender a Alma hacia afuera como una **empleada que entrega resultados**, no como una herramienta que hay que aprender:
otro administrador de rentas cortas no paga por «un chat con IA», paga por **reservas confirmadas**, por **huéspedes con
seguimiento hasta su salida** o por el **reporte del mes listo para el socio**. El consejo es elegir un trabajo pesado,
hacerlo de punta a punta y cobrar por el resultado (por reserva, por estadía, por reporte).
- Encaja con lo que Alma ya hace bien en Spacio AM, y lo rojo no sale: se vende el resultado, no los prompts ni la
  orquestación.
- Cuidado: Alma tendría datos de huéspedes **de otro negocio**. Eso pide su propio trato de datos y su propia revisión
  legal antes de empezar.
- Se decide después de las 7 de arriba, como una decisión aparte para Juan.

### Competencia justa: Alma elige por rendimiento (Juan, 5-dic-2026)
Juan: «Tenemos que ver la forma de hacer una competencia justa. Hacer comparaciones de modelos. Si vamos a tener un
traductor y el usuario quiere usarlo solo una vez, puede hacer el pago único, pero ahí no le vamos a dar a escoger porque
esto ya es un tema muy técnico. Esto va a salir automáticamente: nosotros vamos a determinar desde el código cuáles
soluciones aplican para este tipo de servicio. Tiene que haber datos de efectividad en todas las soluciones similares, y si
no, se les implementan.»

Tinta (lo decidió Juan):
- **En una ejecución técnica de una vez, la persona no elige proveedor.** Alma elige sola, **desde el código**, entre los
  proveedores que aplican para ese tipo de trabajo (traducir, subtitular, quitar el fondo de una foto…).
- **Elige por datos, no por fama**: cada proveedor tiene su **rendimiento medido** para ese tipo de trabajo.
- **Toda solución parecida tiene que tener esos datos.** Si a un proveedor le faltan, Alma se los mide antes de
  proponerlo (una **prueba estándar** por tipo, la misma para todos).
- **Los mismos datos miden a Alma.** Si la herramienta propia de Alma (p. ej. su traductor) no es la mejor, y hay otra
  hecha que rinde más, se usa la de afuera en vez de gastar tiempo en desarrollar la nuestra. Si es un trabajo de una sola
  vez, se paga una vez y listo.

**Cómo se mide** (propuesta en niebla, decisión 8): por cada tipo de trabajo hay una **prueba estándar**: unos casos fijos
con datos de prueba inventados o públicos (nunca nada rojo), la misma rúbrica para todos y cuatro medidas:
| Medida | Qué mira | De dónde sale |
|---|---|---|
| **Calidad** | Que el resultado sea bueno y el pedido | Un **juez ciego** con rúbrica fija (no sabe de quién es cada resultado) y, donde hay respuesta conocida, la comparación con lo esperado |
| **Tiempo** | Que entregue en el tiempo que prometió | La prueba estándar y cada ejecución real |
| **Costo** | Lo que cobra por ese trabajo | Su precio declarado en la Vitrina |
| **Fallas** | No entregó, entregó otra cosa, hubo que rehacer o devolver | Cada ejecución real (ya se anotan en su ficha) |
Las **reseñas** de una línea de las personas se muestran aparte; no deciden solas (se pueden inflar).

**De dónde se parte (hecho, 5-dic-2026)**: la **Prueba A/B** ya hace casi todo esto con tareas internas
(`apps-script/pruebaab.js`): la misma tarea y los mismos datos de prueba por dos caminos, un juez ciego que no sabe cuál es
cuál (se sortea el orden y se tachan las palabras que delatan el camino), comparación con lo esperado, tiempo, costo y
errores por corrida, un tope de gasto y el comparativo en una hoja privada. Para la competencia justa le falta: pasar de
dos caminos a **varios proveedores**, llamar al servidor de cada uno (con el contrato de la decisión 4) en vez de a
nuestros modelos, y guardar el resultado por proveedor y por tipo.

**Dónde se usa el rendimiento**:
- **Ejecución por resultado** (esta sección): Alma propone **uno**; no hay opciones para elegir porque es técnico.
- **Soluciones para instalar** (sección 3i): ahí **sí** hay opciones para elegir (una empresa elige su sistema); el
  rendimiento medido se muestra junto a cada opción para ayudar, no para decidir por la empresa.
- **Lo propio de Alma**: sus herramientas entran a la misma prueba, sin ventaja por ser de Alma. Si pierden, Juan lo ve
  (decisión 11).

**CHOQUE con el flujo de arriba (para Juan)**: la primera versión del paso 3 mostraba **de 1 a 3 proveedores para elegir**.
Con la competencia justa, Alma propone **uno**. Se cambió el paso 3, el diagrama y la historia 15 (la nota queda en el
paso 3). **No cambia** la regla de siempre: nada sale ni se cobra sin el **sí** de la persona. La tarjeta muestra el
resultado esperado, el precio, el tiempo y qué datos salen; con «No», nada sale. Propuesta: la tarjeta dice también quién
lo hace y por qué («el mejor de 4 en subtítulos este mes»), sin botón para cambiarlo.

### Decisiones en niebla de la competencia justa (siguen la numeración de esta sección)
8. **Qué cuenta como rendimiento y quién lo mide** (decide qué se construye).
   A) **Alma, con una prueba estándar ciega por tipo** (reusando la Prueba A/B) más las fallas y el tiempo de las
   ejecuciones reales · B) solo las reseñas de las personas · C) lo que cada proveedor declare.
   Recomendado: **A**. Propuesta de peso: calidad 50 %, a tiempo 25 %, fallas 25 %; el costo entra en la decisión 10. La
   prueba se repite cada mes y cada vez que el proveedor cambia de versión. Cada proveedor ve sus medidas y el método es
   el mismo para todos.
9. **Cómo es justa con un proveedor nuevo, sin historial.**
   A) **una parte pequeña de las ejecuciones va a nuevos en periodo de prueba**: entra solo si pasa la prueba estándar
   con el mínimo; recibe, p. ej., 1 de cada 10 ejecuciones de su tipo hasta juntar 20 reales, y después compite normal ·
   B) entra directo con la nota de su prueba estándar · C) solo entra cuando un usuario lo pide.
   Recomendado: **A**. En periodo de prueba nunca cobra más que el que Alma habría elegido, y si falla, Alma devuelve
   primero (como siempre).
10. **¿Entra el precio en la elección?**
    A) **el mejor rendimiento dentro de un precio tope** por tipo (p. ej. no más de 1,5 veces la mediana de ese tipo), y
    si dos quedan casi iguales (a 5 puntos o menos), el más barato · B) solo el rendimiento, cueste lo que cueste ·
    C) un solo puntaje que mezcla rendimiento y precio.
    Recomendado: **A**: la persona no paga de más por una diferencia que no nota, y el mejor no pierde por ser un poco
    más caro.
11. **Cuando lo propio de Alma pierde** (p. ej. el traductor). A) **Alma avisa a Juan cada mes por tipo** («en
    traducciones, el de afuera rinde 15 puntos más») y Juan decide: usar el de afuera o mejorar el nuestro · B) Alma
    cambia sola al de afuera · C) Alma sigue con lo suyo mientras no falle.
    Recomendado: **A**: usar el de afuera cambia lo que paga Spacio AM o la persona, y eso lo decide Juan. Para un
    trabajo de una sola vez de una persona, ya vale la regla de Juan: pago único al mejor.

### Ticket inicial (rebanada vertical, solo descrito; sin dinero)
**Una ejecución por resultado de punta a punta, simulada.** Un proveedor de prueba **nuestro** (un servidor MCP chico,
p. ej. «quitar el fondo de una foto») y:
- **Pantalla**: en el chat de Alma, la tarjeta del proveedor (precio, tiempo, los datos exactos que salen) con
  «Sí, con este» y «No»; después, el resultado y la reseña de una línea.
- **Apps Script**: Alma decide que no lo tiene, busca en la lista de proveedores, manda solo los campos declarados al
  servidor del proveedor, espera el resultado y revisa que sea del tipo prometido. Se niega a mandar nada rojo.
- **Hoja**: la lista de proveedores (habilidad, precio, tiempo, datos que pide, fallas) y una fila en el **Libro de
  transacciones** con la parte de Alma, **sin dinero real** (como el Libro hoy).
- **Se prueba solo**: pedir algo que Alma no tiene → aparece la tarjeta → «Sí» → llega el resultado → la fila está en el
  Libro. Con «No», nada sale. Con un dato rojo en el pedido, Alma se niega y lo dice.
- **Con la competencia justa**: dos proveedores de prueba del mismo tipo; la Prueba A/B, ya con varios proveedores, les
  corre la prueba estándar y la tarjeta propone solo al de mejor rendimiento. Se prueba bajando a propósito la calidad
  de uno: Alma cambia al otro.

## 3i. Cómo entra una empresa: diagnóstico por áreas (Juan, 5-dic-2026)
Juan: «Las empresas hay dos formas de que se integren a este modelo. El primero es de que las empresas empiecen a tener una
posición interna que se llame desarrollador de prompts o algo similar. Tenemos que tener un sistema como de mentorship en
donde Alma vaya orientando a cada área… preguntando sobre problemas frecuentes, sistemas, áreas críticas, riesgos,
privacidad, etcétera. Tenemos que entender primero cómo funciona… Cada área va a tener sus necesidades y al final todas se
combinan en una combinación de web apps.»

Es el caso 2 de la Vitrina (sección 3d, personas dentro de una empresa) visto desde la puerta: **cómo empieza** una empresa
con Alma. En esta sección, «área» es siempre un **área de la empresa** (ventas, operación, limpieza, finanzas…), no un área
de vida del glosario.

Tinta (lo decidió Juan):
- **Un puesto dentro de la empresa** que trabaja con Alma. Juan lo llamó «desarrollador de prompts o algo similar»; el
  nombre está en niebla (decisión 3). Mientras tanto, en este plan se llama **Creador de la empresa**.
- **Alma lo guía (mentoría)**: le va enseñando y orientando área por área, como una compañera con más experiencia.
- **Primero entender, después proponer.** Alma recorre cada área de la empresa con **cuestionarios** sobre: problemas
  frecuentes, sistemas que usa, partes críticas, riesgos y privacidad.
- **Por cada área de la empresa, el sistema decide**: ¿hay una **solución ya hecha** en la Vitrina que solo se instala, o
  hace falta una **nueva** (desarrollarla)?
- **Cada área tiene la suya.** Ya no hace falta que todas usen lo mismo.
- **Al final se combinan** en el conjunto de web apps de la empresa.
- **Al terminar el análisis**, el sistema le dice a la empresa, por área: «esto ya existe, solo se instala» o «esto
  conviene desarrollarlo».
- **Para instalar hay opciones para elegir**: casi nunca habrá una sola solución, habrá muchas; la empresa escoge.
- **Los ingresos son de quien desarrolló la solución que se usa** (el desarrollador o la empresa que la hizo, con las
  reglas de las secciones 3d, 3e y 3f y la parte fija de Alma). Eso va en los **términos y condiciones**; no se le explica
  a la empresa en medio del diagnóstico.

### Los cinco pasos
```
Empresa entra ──▶ nombra a su Creador de la empresa ──▶ Alma lo guía
                                                          │
                       por cada área de la empresa ◀──────┘
                                   │
         Cuestionario: problemas · sistemas · partes críticas · riesgos · privacidad
                                   │
                  Alma entiende cómo funciona el área (y lo confirma con la empresa)
                                   │
             ¿Hay una solución hecha en la Vitrina? ──sí──▶ opciones para instalar (la empresa elige)
                                   │ no
                                   ▼
                    Desarrollar una nueva (el Creador de la empresa con Alma, o por encargo, 3f)
                                   │
                  Todas las áreas ──▶ el conjunto de web apps de la empresa (una sola roca)
```
1. **La empresa nombra a su Creador de la empresa**: una persona de adentro que conoce el negocio. Alma lo guía en cada paso:
   qué preguntar, cómo leer lo que sale, cómo armar en el Modo Creator.
2. **Cuestionario por área**: Alma pregunta a la gente de cada área de la empresa (por chat, voz o formulario) sobre
   **problemas frecuentes** (qué se repite, qué se olvida), **sistemas** (qué usan hoy: hojas, apps, papel), **partes
   críticas** (lo que si falla para el negocio), **riesgos** y **privacidad** (qué datos son delicados: eso es lo **rojo**
   de esa empresa y nunca sale, como el semáforo de [Microproyectos](microproyectos.md)).
3. **Alma entiende cómo funciona el área** y se lo devuelve en simple («así entiendo que trabajan en limpieza: …»). La
   empresa corrige. Hasta que la empresa diga «sí, así es», no se propone nada.
4. **Por área: instalar o desarrollar.** Si en la Vitrina hay soluciones que resuelven lo de esa área, se muestran como
   **opciones para elegir** (con su ficha, su precio y, cuando lo haya, su **rendimiento medido**, sección 3h). Si no hay,
   se propone **desarrollar una nueva**: la arma el Creador de la empresa con Alma en el Modo Creator, o un desarrollador
   por encargo (sección 3f).
5. **Se combinan**: las soluciones de todas las áreas quedan como el conjunto de web apps de la empresa, conectadas entre
   sí y con Alma (como mínimo, la roca en todas, sección 3f).

**Quién gana** (letra pequeña, términos y condiciones):
- Si la empresa **instala** una solución de la Vitrina: gana quien la desarrolló (su autor o la empresa dueña), con la
  parte fija de Alma (sección 3d).
- Si la empresa **desarrolla** una nueva con su Creador de la empresa: es el caso 2 (sección 3d): una parte para la
  empresa y una para la persona, si la empresa decide venderla. Si no, queda **privada** (sección 3f) y no gana regalías.
- Si la encarga a un desarrollador de afuera: las reglas del **desarrollo por encargo** (sección 3f).

**Privacidad del diagnóstico**: lo que la empresa responde es suyo. No sale de su espacio, no va a ningún repo, no se usa
para entrenar ni para otras empresas, y no se le pasa a un proveedor sin su sí.

**Choques a la vista (para Juan)**:
- Juan dijo «**dos formas**» de que una empresa entre, pero describió una (la del puesto interno). La segunda está en
  niebla (decisión 1). Interpretación de Claude: **(1)** la empresa con su propio Creador de la empresa, que diagnostica y
  desarrolla con Alma; **(2)** la empresa sin ese puesto, que solo instala soluciones hechas de la Vitrina (o las encarga
  afuera, sección 3f), con un diagnóstico más corto que hace Alma sola.
- En la **ejecución por resultado** (sección 3h) la persona **no elige** proveedor (competencia justa). Aquí **sí elige**:
  instalar un sistema para un área de la empresa no es un trabajo técnico de una vez. La diferencia es a propósito.
- La palabra «área» ya tiene un significado en el glosario (las 6 áreas de vida). Aquí se usa **área de la empresa**, y el
  glosario las separa.

### Decisiones en niebla de esta parte (para Juan, una por una, de la más urgente a la menos)
1. **¿Cuál es la segunda forma de entrar?** A) **la empresa sin puesto interno**: solo instala soluciones hechas (o las
   encarga afuera), con un diagnóstico corto que hace Alma sola · B) un desarrollador de afuera que entra con la empresa
   (sección 3f) · C) otra que Juan tenía en mente.
   Recomendado: **A** (es lo que sobra al quitar el puesto interno, y es la puerta más fácil para una empresa chica).
2. **Qué ve la empresa al final del diagnóstico.** A) **un mapa por área**: para cada área de la empresa, «instalar»
   (con sus opciones, precio y rendimiento) o «desarrollar» (qué haría falta, quién lo haría y cuánto tardaría), y cómo
   se conectan al final · B) solo una lista de recomendaciones · C) un plan con un precio total.
   Recomendado: **A**: se decide área por área y se ve el conjunto.
3. **El nombre del puesto interno.** A) **Creador de la empresa** · B) «Desarrollador de prompts» (la palabra de Juan) ·
   C) «Enlace de Alma».
   Recomendado: **A**: es la misma palabra de Alma creadores y el puesto hace más que escribir prompts (diagnostica, arma
   soluciones, cuida la privacidad). «Desarrollador» ya es Claudio y los de afuera (sección 3f); «prompt» es técnico.
4. **Cuánto dura el diagnóstico por área.** A) **una sesión de cuestionario (unos 20 a 30 min) más una ronda de
   preguntas de Alma; el resultado del área en 7 días o menos** · B) Alma pregunta de a poco (2 o 3 preguntas al día)
   durante 2 semanas · C) sin límite, hasta que Alma entienda.
   Recomendado: **A**: corto para no cansar a la gente, con un tope para que la empresa vea resultados pronto.

### Ticket inicial (rebanada vertical, solo descrito; sin dinero)
**El cuestionario de diagnóstico de un área de la empresa, probado con un área de Spacio AM** (p. ej. limpieza):
- **Pantalla**: en el chat de Alma (o la voz), Alma hace las preguntas una por una, por los cinco temas; al final muestra
  «así entiendo que trabajan» con «Sí, así es» y «Corregir», y después el resultado del área: «instalar» (con opciones)
  o «desarrollar».
- **Apps Script**: el banco de preguntas por tema, guardar las respuestas, el resumen del área y la comparación con lo
  que ya existe (hoy, las web apps de Spacio AM y las creaciones de la Vitrina interna). La revisión de lo rojo antes de
  guardar (sin teléfonos ni nombres de huéspedes).
- **Hoja**: una hoja privada del diagnóstico (área, pregunta, respuesta, resumen, resultado). Nunca en el repo.
- **Se prueba solo**: un administrador responde el cuestionario de un área → aparece el resumen → «Sí, así es» → aparece
  «instalar» o «desarrollar» con su porqué. Con un dato rojo en una respuesta, Alma no lo guarda y lo dice.

## 3j. Sin suscripción: pago por uso, con un tope en dinero y proyectos por partes (Juan, 5-dic-2026)
Juan: «En lugar de que sea una suscripción, que sea gratuito y que simplemente sea cuotas por uso… Nosotros vamos ganando
como Alma tal vez un 30 o 40 %, tal vez un 40 % de los tokens: los tokens de Claude van a tener un sobreprecio y ese
sobreprecio es nuestra ganancia… En su onboarding él debe poner un límite: voy a gastar como límite $200 al mes. Ya no es
un límite de tokens, sino que es un límite monetario… Si el costo de ejecutar eso es más de lo que el usuario tiene como
límite, que le salga un prompt: esta tarea va a costar tantos tokens adicionales. No hay que mencionar dinero, sino
tokens. ¿Estás de acuerdo? Sí. Entonces se ejecuta… Tenemos que hacer la diferencia entre un producto final y un
desarrollo. Es súper importante.»

Ejemplo de Juan: una persona quiere una animación 3D de su personaje, con la mejor voz sincronizada y música. Alma no lo
tiene. En la Vitrina, la herramienta con mejores resultados en animación no es buena con la voz ni con la música. Entonces
Alma arma el pedido, lo parte en tres y usa **tres herramientas de la Vitrina**, la mejor en cada parte, con **un solo
permiso** del usuario, y le entrega el resultado terminado, sin que él desarrolle nada.

Tinta (lo decidió Juan):
- **No hay suscripción.** Alma es **gratuita** y se paga **por uso**.
- **El cerebro orquesta**: el modelo que la persona elige (Claude u otro, ver [Modelo de Alma](modelo-de-alma.md)) arma
  el pedido, ve qué tiene Alma y qué hay en la Vitrina y reparte el trabajo.
- **Proyecto por partes**: si una sola herramienta no es la mejor en todo, Alma parte el proyecto (animación, voz,
  música, subtítulos, efectos, correcciones…) y usa la mejor herramienta de la Vitrina para cada parte, elegida por su
  rendimiento medido (competencia justa, sección 3h).
- **Un solo permiso por proyecto**: la persona dice sí una vez al proyecto completo, con su costo, y recibe el resultado
  final.
- **Alma gana un sobreprecio de 40 % sobre los tokens** del cerebro (Juan, 6-dic-2026, decisión 1: A): si el uso
  cuesta US$1, la persona paga US$1,40 y a Spacio AM le quedan 28,6 centavos de cada dólar.
- **El creador de cada herramienta de la Vitrina cobra de forma justa** por cada uso. Al final, todo lo paga el usuario.
- **El tope es en dinero y lo pone el usuario** al entrar (en su bienvenida): «voy a gastar como máximo US$200 al mes».
- **Antes de empezar, Alma calcula el costo.** Si el proyecto pasa el tope, le pregunta: «Esta tarea va a costar más de
  lo esperado y te vas a pasar de tu límite: necesita tantos tokens más. ¿Estás de acuerdo?». Con sí, se hace; sin sí,
  no se hace nada.
- **Al usuario se le habla en tokens, no en dinero** (el tope sí lo pone en dinero).
- **Producto final y desarrollo son dos caminos distintos:**
  - **Producto final**: la persona quiere **el resultado**, lo mejor posible: un video, una imagen, un anuncio, un video
    para redes, una página web. No hay nada que desarrollar: Alma lo hace (sola o por partes) y entrega el archivo o el
    enlace. Es la **ejecución por resultado** (sección 3h), ahora también por partes.
  - **Desarrollo**: la persona quiere **una herramienta** que va a seguir usando (p. ej. «una forma de ver mis fotos
    ordenadas y que al tocarlas se vuelvan videos»). Eso es una creación: va por el Modo Creator y la Vitrina
    (secciones 3 a 3f).

### Cómo decide Alma si es producto final o desarrollo (propuesta, decisión 6)
| Pregunta | Producto final | Desarrollo |
|---|---|---|
| ¿Qué se lleva la persona? | Un archivo o un enlace (video, imagen, anuncio, página) | Algo que abre y usa otra vez |
| ¿Hay botones, datos que cambian o algo que se repite? | No | Sí |
| ¿Termina cuando se entrega? | Sí | No: sigue viva, se mejora, se puede vender en la Vitrina |
| Ejemplo | «Hazme un video de 30 s para Instagram de mi restaurante» | «Quiero que cada foto nueva del restaurante se vuelva un video sola» |
Si no queda claro, Alma pregunta una sola cosa: «¿Quieres el video ya hecho o una herramienta para hacer videos cuando
quieras?».

### El flujo de un proyecto por partes
```
Pedido ──▶ ¿Producto final o desarrollo? ──desarrollo──▶ Modo Creator (secciones 3 a 3f)
                 │ producto final
                 ▼
     El cerebro arma el pedido y lo parte (animación · voz · música · …)
                 ▼
     Por cada parte: ¿lo hace Alma? si no, la mejor de la Vitrina por rendimiento
                 ▼
     Cálculo del costo total en tokens ──▶ ¿pasa el tope del mes? ──sí──▶ «necesita tantos tokens más. ¿De acuerdo?»
                 ▼                                                              │ «Sí»
     Tarjeta: el resultado, las partes y quién hace cada una, los tokens,       │
     el tiempo y qué datos salen ──▶ un solo «Sí» ◀─────────────────────────────┘
                 ▼
     Se aparta el costo ──▶ cada parte corre ──▶ el cerebro junta las partes y revisa
                 ▼
     Se entrega el resultado ──▶ se cobra lo usado ──▶ Libro ──▶ reseña
```
Si una parte cuesta más de lo calculado, Alma se detiene y vuelve a preguntar antes de seguir (como en la sección 3h:
nadie cobra de más sin un nuevo sí).

### Hechos para decidir (5-dic-2026)
- **Un sobreprecio de 40 % sobre el costo deja 28,6 % del precio** para Spacio AM (1,40 → 0,40). Con 30 % deja 23 %.
  De ahí salen el cobro con tarjeta (~3 %), lo gratis que no cobra nadie (la voz local, ver sus datos) y las
  devoluciones cuando algo falla (Alma devuelve primero, sección 3h).
- **No todo se mide en tokens.** El cerebro (Claude u otro modelo) sí cobra por tokens, y cada modelo a otro precio.
  La voz de ElevenLabs cobra en créditos, el video y la imagen por generación o por segundo, y la herramienta de un
  creador tiene su precio. Para hablarle «en tokens» a la persona hace falta una **unidad propia de Alma** con precio
  fijo, que convierta todo eso a un solo número (decisión 2). Es la misma idea que la **Energía de Alma** de la sección 3g,
  con otro nombre.
- **Cobrar por uso con tarjeta**: cobros muy chicos se comen en comisiones. Lo normal es **sumar lo usado y cobrar una
  vez al mes** (nunca pasando el tope) o **recargar por adelantado** (decisión 4).
- **El sí de cada proyecto ya existe**: la tarjeta de la sección 3h (precio, tiempo, datos que salen) solo crece para
  mostrar las partes.

**Choques a la vista (para Juan)**:
- **Sección 3g (planes)**: había un **plan de pago** mensual (US$29, decisión c en niebla) y un tope de Energía por plan.
  Con esta sección **no hay plan de pago mensual**: todo es gratis más lo que se usa. No se borró 3g. Falta decidir qué
  pasa con el **80/20 del plan gratuito** en la Vitrina, que dependía de «pasar a un plan de pago» (decisión 5).
- **Sección 3h (ejecución por resultado)**: la tarjeta mostraba el precio **en dinero**, la decisión 6 recomendaba
  dinero y la decisión 3 proponía el **20 %** de la Vitrina como parte de Alma. Ahora se le habla al usuario **en
  tokens**, y lo que gana Alma por el consumo es un **sobreprecio**. Las decisiones 1 y 3 de esta sección dicen cómo
  conviven.
- **Sección 3h (un proveedor)**: Alma proponía **un** proveedor por pedido. Aquí puede usar **varios**, uno por parte,
  cada uno elegido igual: el mejor por rendimiento medido.

### Decisiones en niebla de esta parte (para Juan, una por una, de la más urgente a la menos)
1. **Cuánto es el sobreprecio.** Decidido (Juan, 6-dic-2026): **A, 40 %** sobre el costo. Deja 28,6 % del precio, que
   alcanza para el cobro con tarjeta, lo gratis y las devoluciones. (Se descartaron: B, 30 %; C, distinto por tipo.)
2. **Qué es un «token» para la persona.** Decidido (Juan, 6-dic-2026): **A, Tokens de Alma**. Lo que sigue queda como
   referencia de las opciones. A) **Tokens de Alma**: una unidad propia con precio fijo (p. ej. 1 000 tokens
   de Alma = US$1, con el sobreprecio ya puesto) que cuenta todo: el cerebro, la voz, el video y las herramientas de la
   Vitrina · B) los tokens reales del modelo, y lo demás en dinero · C) tokens reales para todo, convertidos con el
   precio de cada modelo. Recomendado: **A**: un solo número que la persona entiende, el mismo para cualquier modelo o
   herramienta; reemplaza la **Energía de Alma** de la sección 3g.
3. **Cómo cobra el creador de una herramienta de la Vitrina en un proyecto.** Decidido (Juan, 6-dic-2026), distinto a las
   opciones: el creador pone su precio por uso y **recibe el 60 %, que baja por escala hasta el 30 % entre más ingresos
   tenga** (la **Escala del creador**). Choca con el 80 % del creador de la sección 3d y con el 20 % del creador gratuito
   de la sección 3g: la escala los reemplaza en toda la Vitrina (decisión 3 bis, A). En niebla: los tramos
   de la escala (decisión 3 ter). Las opciones que se le dieron eran: A) **pone su precio por uso; recibe el
   80 %** y Alma el 20 %, como en toda la Vitrina; el sobreprecio va solo sobre lo que consume el cerebro · B) recibe el
   **100 %** de su precio y Alma le pone el mismo sobreprecio encima · C) Alma le paga lo que cuesta correrla más un
   margen fijo. Recomendado: **A**: una sola regla para todos los creadores (sección 3d), y el sobreprecio queda para lo
   que es consumo.
3 bis. **¿La Escala del creador reemplaza los otros repartos?** Decidido: **A** (Juan, 6-dic-2026). A) **sí, en toda la Vitrina**: una sola regla para
   todo creador (deja sin efecto el 80/20 de la sección 3d y el 20 % del creador gratuito de la 3g, y con eso la
   decisión 5) · B) solo para el pago por uso dentro de proyectos; lo demás sigue como en 3d y 3g. Recomendado: **A**:
   dos repartos distintos para la misma herramienta confunden al creador y al cobro.
3 ter. **Cómo son los tramos de la Escala del creador.** En parte decidido (Juan, 6-dic-2026): «los rangos deben ser más
   largos… de 1 000 a 3 000, de 3 000 a tanto, y el más de 20 000 debería ser más de 50 000. Debería ser el objetivo». Con
   esos puntos fijos, Claude llenó los del medio bajando 5 puntos por tramo (Juan puede moverlos):
   **60 %** hasta US$1 000 · **55 %** de 1 000 a 3 000 · **50 %** de 3 000 a 7 000 · **45 %** de 7 000 a 15 000 ·
   **40 %** de 15 000 a 30 000 · **35 %** de 30 000 a 50 000 · **30 %** desde US$50 000 (la meta).
   Sigue como propuesta, sin objeción de Juan: se mide con lo que el creador vende **en el mes**, y cada tramo paga su
   porcentaje solo sobre el dinero que cae en él (como los impuestos, sin saltos). Ejemplo: US$10 000 en el mes →
   600 + 1 100 + 2 000 + 1 350 = US$5 050 para el creador (50,5 %).
4. **Cómo se cobra lo usado.** Decidido (Juan, 6-dic-2026): **C, la persona elige**, y la opción **A** (una vez al mes, con
   tope) viene marcada por defecto como la que recomendamos; B (recarga) queda como la otra opción. Opciones: A) **se suma y se cobra una vez al mes**, nunca más del tope, con el detalle por
   proyecto · B) se **recarga por adelantado** (p. ej. US$20) y se descuenta · C) la persona elige. Recomendado: **A**:
   es lo más parecido a «gratis y pagas lo que usas», y el tope protege a la persona; cada proyecto igual pide su sí.
5. **Qué pasa con el 80/20 de la Vitrina sin plan de pago** (sección 3g: el creador gratuito gana 20 % hasta que paga). Ya no aplica (3 bis = A, Juan, 6-dic-2026): todo creador va por la Escala del creador.
   A) **desaparece**: todos los creadores ganan el reparto normal (sección 3d) · B) el 80/20 dura hasta que el creador
   haya gastado un mínimo en uso (p. ej. US$20 en total) · C) se queda igual, y para salir del 80/20 se paga una cuota
   única. Recomendado: **B**: sin suscripción, el que ya usa Alma de verdad gana lo normal, y nadie vende en la Vitrina
   gratis a costa de Spacio AM.
6. **Cómo decide Alma entre producto final y desarrollo.** Decidido (Juan, 6-dic-2026), distinto a las opciones: **Alma lo
   razona, no lo pregunta por costumbre ni usa una tabla fija** (igual que el **Entregable** de los envíos, decisión 012).
   · Si piden una cosa (una imagen, una canción, un audio, un PDF, una página: un archivo), es **producto final** y se entrega.
   · Si piden una solución («tengo un problema con esto», «quiero crear una solución»), Alma ofrece las dos, en una frase:
     «Esto lo puedo ejecutar y te lo entrego, o prefieres tener un desarrollo propio donde tú configures todo».
   · Recomienda el **desarrollo** solo cuando la tarea se va a repetir muchas veces, no una o dos. Editar un producto final
     no es lo mismo que tener un editor: quien quiere videos listos (o retocar el que recibió) no necesita un editor de video.
   · Es un sistema que aprende: Alma guarda qué recomendó, qué eligió la persona y si después repitió la tarea, y con eso
     afina su criterio (cuántas veces cuenta como «muchas», qué pedidos suelen terminar en desarrollo).
   Las opciones que se dieron eran: A) **con la tabla de arriba, y si no queda claro pregunta una
   sola cosa** · B) siempre le pregunta a la persona · C) siempre propone producto final y ofrece el desarrollo después.
   Recomendado: **A**.
7. **Cuánto es gratis.** Decidido (Juan, 7-dic-2026): **A**, una cantidad de tokens de Alma al mes sin tarjeta, y
   después se paga lo que se usa (con el cobro de la decisión 4). Opciones: A) **una cantidad de tokens de Alma al mes** (p. ej. el gratuito de por vida de la sección 3g,
   US$10 de costo) y después se paga lo que se usa · B) nada gratis: solo lo que no cuesta (voz local, ver datos) ·
   C) gratis solo el primer mes. Recomendado: **A**: la persona prueba Alma de verdad sin tarjeta, y el costo para
   Spacio AM ya está medido y acotado.

## 4. Historias de usuario
1. Como creador, puedo armar una creación en el Modo Creator sin tocar lo en vivo ni ver datos de otros.
2. Como creador, puedo mandar mi creación a la Vitrina con una ficha (qué hace, capturas, piezas que usa).
3. Como usuario de Alma, puedo ver la Vitrina, probar una creación y decir «la uso».
4. Como administrador principal, veo qué creaciones pasaron las revisiones automáticas y las apruebo o las devuelvo con
   una nota.
5. Como usuario, instalo una creación oficial con un toque; si es de pago, se cobra por la Caja de Alma.
6. Como creador, veo cuántos usan mi creación y cuánto llevo ganado en regalías, y cuándo se me paga.
7. Como creador, puedo remezclar una creación oficial; la original sigue ganando su parte.
8. Como creador, mi creación oficial queda en GitHub con mi nombre.
9. Como desarrollador por encargo, subo el sistema que le hice a un negocio y veo el 10 % que me toca de lo que gane.
10. Como desarrollador, publico una solución prehecha, se la pongo a varios negocios y gano cada vez que la usan.
11. Como desarrollador, veo si mi proyecto tiene el Impulso Alma, cuánto me suma y hasta cuándo.
12. Como persona nueva, entro con el plan gratuito, veo mi Energía de Alma y lo que me alcanza, y recibo un aviso al 80 %.
13. Como creador en plan gratuito, veo que lo que gana mi creación se reparte 80 % Spacio AM y 20 % para mí, y qué cambia
    si paso a un plan de pago.
14. Como usuario, al llegar al tope solo se pausa lo que cuesta; nunca se me cobra sin que diga que sí.
15. Como usuario, pido un resultado que Alma no hace (p. ej. editar un video para algo personal) y veo el proveedor que
    Alma eligió por su rendimiento, con el resultado esperado, su precio, su tiempo y exactamente qué datos se mandan, sin
    instalar nada.
16. Como usuario, digo «Sí» y solo entonces sale la información y se aparta el monto; si no llega o no es lo
    que pedí, no pago.
17. Como usuario, recibo el resultado en la misma conversación, se cobra una sola vez y dejo una reseña de una línea.
18. Como proveedor de ejecuciones, conecto mi servidor a la Vitrina declarando qué datos pido, qué entrego, mi precio y
    mi tiempo, y paso la compuerta de Alma antes de recibir pedidos.
19. Como proveedor de ejecuciones, veo cada ejecución, lo que gané después de la parte de Alma y cuándo se me paga.
20. Como administrador principal, veo en el Libro cada ejecución por resultado con la parte de Alma y las fallas de cada
    proveedor.
21. Como empresa nueva en Alma, nombro a mi Creador de la empresa y Alma lo guía paso a paso.
22. Como Creador de la empresa, Alma me hace el cuestionario de cada área de la empresa (problemas frecuentes, sistemas,
    partes críticas, riesgos, privacidad) y lo que respondemos nunca sale de la empresa.
23. Como empresa, confirmo que Alma entendió cómo funciona cada área antes de que proponga nada.
24. Como empresa, al terminar el diagnóstico veo por área si hay una solución hecha para instalar (con opciones para
    elegir) o si conviene desarrollar una nueva, y cómo se combinan todas en mis web apps.
25. Como usuario, en una ejecución técnica de una vez no tengo que elegir: Alma propone el proveedor de mejor rendimiento
    medido y yo solo digo sí o no.
26. Como proveedor de ejecuciones, veo mi rendimiento medido por tipo (calidad, tiempo, costo, fallas) con el mismo método
    que todos; si soy nuevo, recibo una parte pequeña de las ejecuciones mientras junto historial.
27. Como administrador principal, veo cada mes en qué tipos una herramienta propia de Alma pierde contra una de afuera y
    decido si usamos la de afuera o mejoramos la nuestra.
28. Como usuario, al entrar a Alma pongo mi tope del mes en dinero (p. ej. US$200) y Alma nunca lo pasa sin mi sí.
29. Como usuario, pido un producto final (un video, una imagen, una página) y Alma me muestra en una tarjeta las partes,
    quién hace cada una, cuántos tokens cuesta y el tiempo; digo sí una vez y recibo el resultado terminado.
30. Como usuario, si un proyecto me va a pasar del tope, Alma me dice cuántos tokens más necesita y solo sigue si digo sí.
31. Como usuario, cuando pido algo que voy a seguir usando, Alma me lleva al Modo Creator en vez de hacerme un producto final.
32. Como creador, veo mi porcentaje del mes y cuánto me falta para el siguiente tramo de la Escala del creador.

## 5. Por dónde empezar (rebanadas verticales, cada una se prueba sola)
| Fase | Qué | Dinero |
|---|---|---|
| 0 | Esta nota. Juan decide las ramas de la sección 6. | — |
| 1 | **Fichas de creación** y la **Vitrina interna** con lo que ya existe (el tablero del Kindle primero, crédito a Juan). Contador de «la uso». | No |
| 2 | **Creadores de confianza** (los que Juan elija) con un Modo Creator en su propio arenero: sin datos reales, sin publicar. | No |
| 3 | **Aprobada por Alma**: la compuerta automática + el botón de Juan; lo aprobado se instala con un toque. | No |
| 4 | **Regalías en el Libro** (calculadas, sin pagar): cada uso de una creación oficial anota la parte del creador. | Simulado |
| 5 | **Dinero real** (Caja de Alma) y publicación en GitHub con autor. | Sí |

La **ejecución por resultado** (sección 3h) empieza con su propio ticket inicial, sin dinero, junto a la fase 3; el
cobro real llega con la fase 5. La **competencia justa** se suma a ese ticket (dos proveedores de prueba del mismo tipo).
El **diagnóstico por áreas** (sección 3i) empieza con su ticket inicial, sin dinero, con un área de Spacio AM; puede ir
desde la fase 1, porque solo compara con lo que ya existe.

## 6. Decisiones en niebla (para Juan, una por una)
1. **¿Quién crea primero?** Decidido (Juan, 4-dic-2026, sección 3d): el equipo, las personas de las empresas que usan
   Alma, familia y amigos, y quienes ellos inviten.
2. **¿Cómo gana el creador?** Decidido (sección 3d): un porcentaje de lo que gane su creación; Alma se queda un 20 % fijo.
3. **¿Qué decide que algo sea oficial?** Decidido (sección 3d): los votos de la comunidad y, sobre todo, el uso activo
   (no las descargas). La compuerta de seguridad y Juan siguen antes de que sea oficial.
4. **¿Qué se cobra y quién paga?** (creación de pago, suscripción a Alma con todo incluido, o gratis con regalía pagada por
   Spacio). Se decide cuando exista la Fase 4.
   En parte decidido (Juan, 5-dic-2026, sección 3g): hay un plan gratuito (de por vida o temporal) y un plan de pago; en
   el gratuito lo vendido en la Vitrina reparte 80 % Spacio AM y 20 % el creador.
   En parte decidido (Juan, 5-dic-2026, sección 3h): también se cobra **por resultado**, una sola vez por ejecución,
   cuando un proveedor de la Vitrina hace en su servidor lo que Alma no tiene.
   En parte decidido (Juan, 5-dic-2026, sección 3j): **no hay suscripción**; Alma es gratuita y se paga **por uso**, con un
   sobreprecio de **40 %** sobre los tokens del cerebro (Juan, 6-dic-2026) y un **tope en dinero** que pone el usuario.
5. **Licencia en GitHub** (abierta con atribución, o abierta pero que solo corre completa dentro de Alma) Juan, 4-dic-2026: las apps web de la Vitrina son código abierto; falta elegir la licencia exacta. Ojo (sección 3e, decisión 3): para prohibir copias hace falta código visible, no código abierto de verdad.

## 7. Riesgos
- **Seguridad**: una creación de otro no puede ver llaves, datos de huéspedes ni mandar mensajes sin el sí del dueño. El
  arenero y la compuerta van antes que cualquier pago.
- **Calidad**: sin la compuerta, la Vitrina se llena de cosas que no funcionan. Por eso las fases 1 a 3 van sin dinero.
- **Contratos y leyes de trabajo**: pasar de empleado a creador que gana por regalías tiene reglas en cada país (en
  España, por ejemplo, el «falso autónomo» si sigue trabajando bajo órdenes). Antes de contratar así, que lo revise un
  abogado laboral: quién es dueño de qué, cuándo cambia y cómo se paga.
  Para el equipo de hoy (sección 3c): que quede por escrito en un anexo al contrato (la parte, qué cuenta y qué pasa si se
  va), revisado por un abogado.
- **Derechos de autor y copias** (sección 3e): quién es dueño de una mejora adoptada, qué licencia deja modificar sin
  dejar relanzar, y si la huella escondida sirve de prueba. Que lo revise un abogado de propiedad intelectual.
- **Datos que salen a otro servidor** (sección 3h): en una ejecución por resultado la información de la persona sale a un
  servidor que Alma no controla. Por eso la tarjeta dice exactamente qué sale, nada rojo sale nunca y el proveedor firma
  que no guarda ni reusa nada. Que un abogado revise ese trato antes del primer proveedor de afuera.
- **Datos del diagnóstico** (sección 3i): el cuestionario junta lo más delicado de una empresa (sus sistemas, sus partes
  críticas, sus riesgos). Queda en su espacio, nunca en un repo ni para otras empresas, y pasa por la revisión de lo rojo.
  Que un abogado revise el trato de datos antes de la primera empresa de afuera.
- **Alma es juez y también compite** (sección 3h, competencia justa): sus herramientas compiten con los proveedores que
  ella misma mide. Por eso el método es el mismo para todos, la prueba es ciega, cada proveedor ve sus medidas y cuando
  Alma pierde, decide Juan.
- **Reglas de las tiendas**: si se cobra dentro de la app de iPhone, Apple cobra su parte; conviene cobrar por la web o la
  Caja de Alma. Hay que confirmarlo antes de la Fase 5.

## 8. Relacionado
- [Microproyectos](microproyectos.md): los pedazos de lo que construimos que salen a internet (Juan, 3-dic-2026).
- [Modelo de Alma](modelo-de-alma.md): elegir con qué modelo piensa Alma, conectar el propio y la política de contenido de la Vitrina y del uso privado (Juan, 5-dic-2026).

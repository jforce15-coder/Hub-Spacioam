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
- **Si Alma no lo tiene**, lo dice y ofrece negocios de la Vitrina que tienen esa habilidad especializada.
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
     Tarjeta con 1 a 3 proveedores (precio, tiempo, qué datos se mandan, calificación)
                 │ «Sí, con este»
                 ▼
     Se aparta el monto ──▶ se manda solo lo necesario ──▶ el proveedor lo corre en su servidor
                 │                                                     │
                 │              entrega a tiempo ◀─────────────────────┘
                 ▼
     Alma revisa que llegó lo pedido ──▶ se cobra lo apartado ──▶ Libro ──▶ reseña
```

1. **Pedido**: la persona dice lo que quiere, como siempre (chat, voz o la app).
2. **Alma busca en lo suyo**: si sus herramientas lo resuelven, lo hace ella y no hay ejecución por resultado.
3. **Si no, muestra de 1 a 3 proveedores** de la Vitrina en una tarjeta: el **precio** (fijo, en dinero), el **tiempo**
   prometido, **exactamente qué datos se van a mandar** («el video de 2 min y el idioma: inglés») y su calificación.
4. **Sí del usuario** con el monto a la vista. Sin sí, no sale nada ni se cobra nada.
5. **Se manda solo lo necesario**: los campos que el proveedor declaró, nada más. Nada rojo.
6. **El proveedor lo corre en su servidor** y devuelve el resultado (un archivo, un texto, un enlace).
7. **Se cobra y se pide la reseña**: Alma revisa que el resultado llegó y es del tipo pedido, cobra lo apartado, lo anota
   en el Libro con la parte de Alma y pide una reseña de una línea.

**Si falla o no entrega**:
- **No entrega a tiempo** (el tiempo prometido más un margen): se libera lo apartado, no se cobra nada y Alma ofrece el
  siguiente proveedor.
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
15. Como usuario, pido un resultado que Alma no hace (p. ej. editar un video para algo personal) y veo de 1 a 3
    proveedores con su precio, su tiempo y exactamente qué datos se mandan, sin instalar nada.
16. Como usuario, digo «Sí, con este» y solo entonces sale la información y se aparta el monto; si no llega o no es lo
    que pedí, no pago.
17. Como usuario, recibo el resultado en la misma conversación, se cobra una sola vez y dejo una reseña de una línea.
18. Como proveedor de ejecuciones, conecto mi servidor a la Vitrina declarando qué datos pido, qué entrego, mi precio y
    mi tiempo, y paso la compuerta de Alma antes de recibir pedidos.
19. Como proveedor de ejecuciones, veo cada ejecución, lo que gané después de la parte de Alma y cuándo se me paga.
20. Como administrador principal, veo en el Libro cada ejecución por resultado con la parte de Alma y las fallas de cada
    proveedor.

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
cobro real llega con la fase 5.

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
- **Reglas de las tiendas**: si se cobra dentro de la app de iPhone, Apple cobra su parte; conviene cobrar por la web o la
  Caja de Alma. Hay que confirmarlo antes de la Fase 5.

## 8. Relacionado
- [Microproyectos](microproyectos.md): los pedazos de lo que construimos que salen a internet (Juan, 3-dic-2026).

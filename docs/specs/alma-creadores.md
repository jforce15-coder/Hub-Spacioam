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
1. **¿Cuánto se lleva el empleado?** A) 10 % · B) 20 % · C) 30 % de lo que gane la solución (lo demás es de la empresa).
   Recomendado: B (mayor para la empresa, y suficiente para que valga la pena crear).
2. **Si deja la empresa**, ¿sigue recibiendo su parte? A) sí, siempre · B) sí, por un tiempo (p. ej. 2 años) · C) no.
   Recomendado: B.
3. **¿Cuenta lo ya hecho?** Las soluciones que el equipo ya construyó y se vendan después, ¿dan parte? Recomendado: sí,
   desde que se acuerde, sin pagos hacia atrás.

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

## 5. Por dónde empezar (rebanadas verticales, cada una se prueba sola)
| Fase | Qué | Dinero |
|---|---|---|
| 0 | Esta nota. Juan decide las ramas de la sección 6. | — |
| 1 | **Fichas de creación** y la **Vitrina interna** con lo que ya existe (el tablero del Kindle primero, crédito a Juan). Contador de «la uso». | No |
| 2 | **Creadores de confianza** (los que Juan elija) con un Modo Creator en su propio arenero: sin datos reales, sin publicar. | No |
| 3 | **Aprobada por Alma**: la compuerta automática + el botón de Juan; lo aprobado se instala con un toque. | No |
| 4 | **Regalías en el Libro** (calculadas, sin pagar): cada uso de una creación oficial anota la parte del creador. | Simulado |
| 5 | **Dinero real** (Caja de Alma) y publicación en GitHub con autor. | Sí |

## 6. Decisiones en niebla (para Juan, una por una)
1. **¿Quién crea primero?** A) el equipo y los socios de Spacio · B) cualquier usuario de Alma · C) desarrolladores de
   afuera por GitHub. Recomendado: A (comunidad chica que ya conoce Alma; se abre después).
2. **¿Cómo gana el creador?** A) un porcentaje de cada uso o suscripción · B) un pago fijo al aprobarse · C) créditos de
   Alma. Recomendado: A, como LEGO, pero bastante más generoso que su ~1 % (las tiendas de apps dejan 70-85 % al creador).
3. **¿Qué decide que algo sea oficial?** A) Alma (checks) + Juan · B) el uso («la uso» de N personas) + Juan · C) solo el uso.
   Recomendado: B, igual que los 10 000 apoyos de LEGO, con la última palabra de Juan.
4. **¿Qué se cobra y quién paga?** (creación de pago, suscripción a Alma con todo incluido, o gratis con regalía pagada por
   Spacio). Se decide cuando exista la Fase 4.
5. **Licencia en GitHub** (abierta con atribución, o abierta pero que solo corre completa dentro de Alma).

## 7. Riesgos
- **Seguridad**: una creación de otro no puede ver llaves, datos de huéspedes ni mandar mensajes sin el sí del dueño. El
  arenero y la compuerta van antes que cualquier pago.
- **Calidad**: sin la compuerta, la Vitrina se llena de cosas que no funcionan. Por eso las fases 1 a 3 van sin dinero.
- **Contratos y leyes de trabajo**: pasar de empleado a creador que gana por regalías tiene reglas en cada país (en
  España, por ejemplo, el «falso autónomo» si sigue trabajando bajo órdenes). Antes de contratar así, que lo revise un
  abogado laboral: quién es dueño de qué, cuándo cambia y cómo se paga.
  Para el equipo de hoy (sección 3c): que quede por escrito en un anexo al contrato (la parte, qué cuenta y qué pasa si se
  va), revisado por un abogado.
- **Reglas de las tiendas**: si se cobra dentro de la app de iPhone, Apple cobra su parte; conviene cobrar por la web o la
  Caja de Alma. Hay que confirmarlo antes de la Fase 5.

## 8. Relacionado
- [Microproyectos](microproyectos.md): los pedazos de lo que construimos que salen a internet (Juan, 3-dic-2026).

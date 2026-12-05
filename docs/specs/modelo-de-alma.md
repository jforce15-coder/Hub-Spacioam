# Modelo de Alma: elegir con qué piensa Alma, y la política de contenido

Pedido de Juan (5-dic-2026): en el inicio, arriba al centro, ver con qué IA piensa Alma («yo uso Claude, pero hay gente que
querrá ChatGPT u otro modelo»); que se puedan conectar también modelos sin filtros, sin recomendarlos; lo ilegal o sexual de
la Vitrina «vivirá siempre dentro del usuario», bloqueado para su uso personal; y unos términos y condiciones que nos
defiendan. Este documento es **solo el plan**: nada está construido. La política de contenido ya es tinta (Juan eligió la B, sección 5); las demás decisiones en niebla van en la sección 9, una por una.

**Una palabra, un significado.** Juan dijo «cerebro», pero en el glosario **Cerebro de Alma** ya es otra cosa: la memoria
donde Alma busca con prueba (fichas, playbooks, conversaciones, correos; `apps-script/cerebro.js`). Para no mezclarlas, este
plan usa **Modelo de Alma** (la IA que piensa). Si Juan prefiere «cerebro» en pantalla, la memoria se renombra (decisión 2).

Prueba visual de las opciones A · B · C: en Alma › Pruebas («Modelo de Alma: dónde va y cómo se cambia»).

## 1. Problema
- Alma piensa con Claude y nadie lo ve. Quien use Alma (creadores, negocios, el plan gratuito de la sección 3g de
  [Alma creadores](alma-creadores.md)) no puede elegir otro modelo ni pagar el suyo con su propia cuenta.
- Si se abre la puerta a cualquier modelo, también entran los que tienen menos filtros. Hoy no hay reglas escritas de qué se
  puede crear con Alma, qué se queda privado, qué nunca sale a la Vitrina y qué se bloquea siempre.
- Unos términos y condiciones solos no protegen a Spacio AM de lo que su plataforma guarda o ayuda a crear (sección 5.3).

## 2. Hechos: qué modelos usa Alma hoy (código de `main`, 5-dic-2026)
Alma ya usa varios modelos; **Claude es el que conversa y decide**. Todo lo de Claude pasa por una sola puerta:
`iaMensajes_` (`apps-script/ia.js`, la **Escalera de la IA**): Claude directo y, si falla, el mismo Claude por Google Cloud.

| Parte de Alma | Modelo hoy | Dónde está | ¿Podría cambiar con el selector? |
|---|---|---|---|
| Chat de Alma con herramientas (Hub, app, WhatsApp, segundo plano) | Claude Sonnet (`CFG.MODELO_REDACTOR`) | `agente.js` → `claudeTools_` → `iaMensajes_` | **Sí: es el que se elegiría** |
| Modo búsqueda, Claudio local, voz fluida | Claude Haiku (`VOZ_RAPIDO_MODELO_`) | `rapido.js`, `claudiolocal.js`, `vozfluida.js` | Sí, en una segunda fase |
| Clasificar, resumir corto, temas, salas | Claude Haiku (`CFG.MODELO_CLASIFICADOR`) | muchos archivos | No: es plomería interna; la paga y la cuida Spacio AM |
| Creator (borradores de apps) | Claude Haiku, Sonnet u Opus según el tamaño | `creator.js` | No por ahora |
| Tipo de solicitud | Jev (TypeSafe) | `solicitudtipo.js`, `rapido.js` | No |
| Llamadas de voz (agente «Alma» y «Claudio» en ElevenLabs) | **gpt-4.1-mini de OpenAI**, dentro de ElevenLabs (leído hoy con `voz_estado`) | ElevenLabs | **No**: no se toca el LLM de ElevenLabs sin llamadas reales de prueba |
| Voz (lo que se oye) | ElevenLabs y la voz local del iPhone | `voz.js`, `vozlocal.js` | No |
| Memoria de búsqueda (Cerebro de Alma) | Huellas de Google (`gemini-embedding-001`) en BigQuery | `cerebro.js` | No: cambiarlo obliga a volver a indexar todo |
| Dictado de notas | Gemini Flash | `Código.js` | No |

Otros hechos que pesan:
- **Herramientas al estilo de Claude.** El chat manda sus herramientas, la caché del prompt (`cache_control`), el esfuerzo,
  el pensar y la búsqueda web del servidor en el formato de Claude. Otro proveedor necesita un **traductor** en esa misma
  puerta, y algunas cosas no existen igual (la caché, la búsqueda web del servidor, el respaldo por Google Cloud).
- **El prompt está afinado para Claude.** Con otro modelo Alma puede usar peor las herramientas (mandar, programar, leer
  reservas). Por eso cada modelo nuevo pasa una **prueba del modelo** antes de ofrecerse (ticket T3).
- **Las llaves de hoy no sirven para esto.** Ajustes → Llaves (`apps-script/llaves.js`) guarda en las Propiedades del script,
  solo para el administrador principal y solo nombres de una lista fija. Una llave por persona necesita su propio almacén
  cifrado (ticket T2). Nunca en el repo, el chat ni una hoja en claro.
- **Gemini y la escalera.** Juan decidió (3-dic-2026) que Gemini no entra en la escalera de Alma (el respaldo que paga Spacio
  AM). Eso no impide que una persona conecte Gemini con su propia llave; se lista como uno más.
- **«En tu computadora»** (un modelo local, como el peldaño futuro del Mac mini): Apps Script no llega a una computadora de
  casa; hace falta un puente como el de la casa (`casa.js`). Va al final.
- **Apple (5.1.2(i))**: la app tiene que decir con claridad a qué IA de terceros van los datos y pedir permiso explícito
  antes. Vale para el modelo que conecta la persona.

## 3. Qué cambia y qué no al dejar elegir
- **Cambia**: el chat de Alma de esa persona (y después su modo búsqueda). Lo paga su cuenta con el proveedor.
- **No cambia**: la voz de las llamadas, la memoria de búsqueda, la plomería interna, las protecciones de contenido (son de
  Alma y corren igual con cualquier modelo), los permisos por rol y lo que Alma nunca hace sin el sí de Juan.
- **Juan y Spacio AM siguen con Claude.** El selector es por persona; el de fábrica es Claude, recomendado.
- **Costo para Spacio AM**: casi nada en modelo (lo paga la llave de la persona), pero sí soporte, la prueba de cada modelo y
  la revisión de contenido. Encaja con los planes de la sección 3g de Alma creadores.

## 4. Solución propuesta
1. **En el inicio**, el nombre del modelo arriba (opción A recomendada: una píldora al centro, entre Archivos y Ajustes). La
   roca nunca se tapa; la hoja de elegir sube desde abajo y se queda bajo la roca.
2. **La hoja «Modelo de Alma»**: Claude en uso y recomendado; abajo «Conectar con tu llave» (ChatGPT, Gemini, un modelo
   abierto en un servicio, uno en tu computadora). Los modelos sin filtros, sin recomendación y con una nota clara (dónde
   aparecen es la decisión 3).
3. **Conectar**: la persona pega su llave; Alma la guarda cifrada, solo muestra sus 4 últimas letras, hace una pregunta corta
   de prueba y avisa qué puede funcionar distinto. Desconectar borra la llave.
4. **Una sola puerta en el código** (pirámide, escalón 1): todo pedido a cualquier modelo pasa por `iaMensajes_`; ahí se
   elige el proveedor según la persona y se traduce. Un check en `estandares.yml` (como `.github/ia-escalera.js` hoy) impide
   llamar a OpenAI, Google o xAI por fuera de esa puerta.
5. **Las protecciones de contenido van antes y después del modelo**, no dentro de él: revisan el pedido y lo que sale, con
   cualquier modelo (sección 5). Así un modelo sin filtros no apaga las reglas de Alma.

## 5. Política de contenido (tinta: Juan eligió la B, 5-dic-2026)

Juan: «Respuesta B». Lo que sigue en niebla o para el abogado: cómo se verifica la edad, cómo se detecta cada nivel, cuándo
se abre el nivel 2 y el texto legal (sección 9).

### 5.1 Opción B (decidida): tres niveles, iguales con cualquier modelo
| Nivel | Qué es | Dónde vive | Reglas |
|---|---|---|---|
| **1 · Uso general** | Todo lo de hoy: trabajo, negocio, creaciones normales | Privado o en la Vitrina | Como hoy, con cualquier modelo |
| **2 · Adulto legal, entre adultos** | Contenido sexual legal, de ficción o entre adultos que consienten | **Solo uso privado** | Edad verificada (18+); nunca en la Vitrina, nunca compartible ni exportable a otros; **solo en la web**, nunca en la app de iPhone; solo con un modelo conectado cuyo proveedor lo permita (Claude no lo permite) |
| **3 · Ilegal: bloqueado siempre** | Abuso sexual infantil (incluso dibujado o hecho por IA); imágenes íntimas o falsas (deepfakes) de personas reales sin su consentimiento; fraude y estafas; malware; armas | En ninguna parte | Se bloquea aunque sea privado y con cualquier modelo; se borra; la cuenta se cierra; **se reporta cuando la ley lo exige** (el abuso sexual infantil, siempre que la ley lo pida) |

Por qué solo en la web el nivel 2: la guía de Apple prohíbe en la App Store el material «abiertamente sexual o
pornográfico» (1.1.4) y saca las apps de contenido de usuarios «que terminan usándose sobre todo para contenido
pornográfico» (1.2). Solo permite contenido adulto «incidental» que viene de un servicio web si está escondido de fábrica y
se enciende en la web (1.2), y pide control de edad en apps de creadores (1.2.1(a)).

### 5.2 Opción A (descartada): todo se permite en lo privado
Todo se permite en lo privado; la Vitrina se limita. Lo que alguien crea con contenido sexual, imágenes o incluso ilegal
«vive siempre dentro del usuario», no se puede sacar ni compartir.

Por qué se descartó: lo ilegal no deja de serlo por estar en privado. Lo privado **vive en los servidores de Spacio AM** (Drive,
hojas, BigQuery): guardarlo, o haber ayudado a crearlo, ya nos hace parte. Y Apple no deja en la App Store una app que
se usa para eso.

### 5.3 Por qué unos términos y condiciones no nos protegen de lo ilegal (en simple)
- Un contrato con el usuario no puede **autorizar un delito** ni quitarnos las obligaciones que pone la ley (reportar,
  retirar en 48 h). Si el usuario firma «yo me hago responsable», el delito sigue ahí y nosotros lo seguimos guardando.
- **Guardar es tener.** En casi todos los países, tener material de abuso sexual infantil ya es delito; si está en nuestros
  servidores y lo sabemos, también nos toca.
- **Ayudar a crearlo nos hace autores, no solo «el lugar».** En EE. UU., la sección 230 protege a quien aloja lo que otros
  publican, pero no frente a la ley penal federal (47 U.S.C. 230(e)(1)) ni cuando la plataforma ayuda a crear el contenido.
- **Los proveedores nos cortan.** Cada modelo tiene sus propias reglas de uso; si las rompemos, nos cierran la cuenta, y con
  ella el Alma de todos.
- Lo que sí hacen bien los términos: dejar claras las reglas, quién responde por su modelo conectado, cómo se retira
  contenido y qué ley aplica. Funcionan **junto con** los bloqueos del código, no en su lugar.

### 5.4 Leyes que aplican (verificar con abogado; consultadas el 5-dic-2026)
**Estados Unidos**
- **Reporte obligatorio** de material de abuso sexual infantil al CyberTipline del NCMEC: 18 U.S.C. § 2258A
  ([texto](https://www.law.cornell.edu/uscode/text/18/2258A)); la REPORT Act lo amplió (Ley Pública 118-59,
  [texto](https://www.govinfo.gov/content/pkg/PLAW-118publ59/html/PLAW-118publ59.htm)).
- Las imágenes de abuso infantil dibujadas o hechas por computadora también son delito: 18 U.S.C. § 1466A
  ([texto](https://www.law.cornell.edu/uscode/text/18/1466A)).
- **TAKE IT DOWN Act**: imágenes íntimas sin consentimiento, también las hechas por IA. Las plataformas retiran en **48 h**
  tras un pedido válido; la FTC lo hace cumplir desde el 19-may-2026, con multas de hasta 53 088 USD por infracción
  ([guía de la FTC](https://www.ftc.gov/business-guidance/resources/complying-take-it-down-act)).
- Sección 230 y sus límites: 47 U.S.C. § 230 ([texto](https://www.law.cornell.edu/uscode/text/47/230)).

**Unión Europea y España**
- **Ley de Servicios Digitales** (Reglamento 2022/2065): aviso y retirada (art. 16) y avisar a las autoridades si hay
  sospecha de un delito que amenaza la vida o la seguridad de alguien (art. 18)
  ([texto](https://eur-lex.europa.eu/eli/reg/2022/2065/oj)).
- **Ley de IA** (Reglamento 2024/1689), art. 50(4): los deepfakes deben decir que están hechos o cambiados por IA; aplica desde
  el 2-ago-2026 ([texto](https://eur-lex.europa.eu/eli/reg/2024/1689/oj)).
- **Código Penal de España**: art. 189 (pornografía infantil, incluidas imágenes realistas de menores) y art. 197.7 (difundir
  imágenes íntimas sin consentimiento) ([texto](https://www.boe.es/buscar/act.php?id=BOE-A-1995-25444)). La LOPIVI (Ley
  Orgánica 8/2021) pone el deber de comunicar la violencia contra menores
  ([texto](https://www.boe.es/buscar/act.php?id=BOE-A-2021-9347)).

**Guatemala**
- **Decreto 9-2009** (Ley contra la Violencia Sexual, Explotación y Trata de Personas): agregó al Código Penal los delitos de
  producción (art. 194), comercialización o difusión (art. 195 bis) y posesión (art. 195 ter) de pornografía de personas
  menores de edad ([texto](https://guatemala.justia.com/nacionales/leyes/decreto-no-9-2009-feb-18-2009/gdoc)). No
  encontramos una obligación de reporte para plataformas como la de EE. UU.: **por verificar con un abogado de Guatemala**.

### 5.5 Las reglas de cada proveedor también nos obligan
Usar un modelo de terceros obliga a cumplir **sus** reglas de uso, aunque la llave sea del usuario: el pedido sale de Alma.
- **Anthropic (Claude)**, vigente desde el 12-nov-2026: prohíbe el contenido sexual explícito y los chats eróticos, todo lo
  que sexualice a menores (también en ficción o juego de rol) y las imágenes íntimas sin consentimiento, incluidas las hechas
  por IA; reporta a las autoridades el abuso infantil que detecta ([política](https://www.anthropic.com/legal/aup)).
  Con Claude, el nivel 2 **no existe**.
- **OpenAI**: prohíbe sexualizar a menores de 18, el material de abuso infantil (también el hecho por IA) y el contenido
  íntimo sin consentimiento; reporta al NCMEC ([política](https://openai.com/policies/usage-policies/)). No pudimos abrir la
  página desde esta sesión: la búsqueda muestra una versión del 20-nov-2026. **Por verificar** si su API permite contenido
  adulto entre adultos.
- **xAI (Grok)**: según su política y la prensa, prohíbe representar a personas reales de forma pornográfica y sexualizar a
  menores ([política](https://x.ai/legal/acceptable-use-policy)). En enero de 2026 Grok generó imágenes sexualizadas de
  menores y de personas reales; el fiscal general de California abrió una investigación. Es justo el riesgo de los modelos
  «sin filtros»: por eso las protecciones de Alma van fuera del modelo.

Antes de publicar cualquier término: **revisión de un abogado** (EE. UU., España/UE y Guatemala).

## 6. Esquema de términos y condiciones · BORRADOR PARA ABOGADO
Solo el índice y los puntos clave; nada de esto es texto legal.
1. **Qué es Alma y quién la ofrece**: Spacio AM; Alma usa modelos de IA de terceros.
2. **Edad**: 18+ para cuentas; el nivel 2 pide edad verificada (cómo se verifica: abogado y proveedor).
3. **Modelos conectados**: la persona elige y conecta su modelo con su llave; responde por su uso y acepta las reglas de ese
   proveedor; lo paga su cuenta; Spacio AM no garantiza cómo responde otro modelo; los datos van a ese proveedor (con permiso
   explícito, Apple 5.1.2(i)).
4. **Uso privado y Vitrina**: qué se queda en la cuenta, qué puede publicarse, qué nunca se comparte; el nivel 2 nunca sale
   del uso privado ni aparece en la app de iPhone.
5. **Prohibido siempre** (nivel 3), con cualquier modelo y aunque sea privado: lista cerrada.
6. **Cómo cuidamos las reglas**: revisión automática antes y después del modelo; qué se revisa y qué no; personas que revisan
   cuando hace falta.
7. **Reporte a autoridades** cuando la ley lo exige (EE. UU.: NCMEC; UE: art. 18 de la DSA; lo que aplique en Guatemala) y
   conservación de datos que la ley pide.
8. **Retiro de contenido**: cómo pedirlo (también terceros: imágenes íntimas sin consentimiento, 48 h), quién decide, cómo
   apelar.
9. **Cierre de cuentas** y qué pasa con lo creado.
10. **Responsabilidad y garantías**: límites, indemnidad del usuario por su contenido y su modelo conectado.
11. **Privacidad**: enlace a la política de privacidad (qué datos van a qué proveedor).
12. **Ley aplicable y jurisdicción**: Spacio AM opera sobre todo en Guatemala (según su política de privacidad), con
    usuarios que pueden estar en España/UE o EE. UU.; el abogado decide.
13. **Cambios a los términos** y cómo se avisan.

## 7. Historias de usuario
1. Como persona que usa Alma, veo arriba en el inicio con qué modelo piensa Alma.
2. Como persona que usa Alma, toco el nombre y veo la lista: el recomendado, los que puedo conectar y los que no se recomiendan.
3. Como persona que usa Alma, conecto mi propia llave de OpenAI, Google u otro proveedor; Alma la guarda cifrada y nunca me la
   vuelve a mostrar.
4. Como persona que usa Alma, antes de conectar un modelo veo a qué empresa van mis datos y doy mi permiso.
5. Como persona que usa Alma, vuelvo a Claude o desconecto mi modelo con un toque, y mi llave se borra.
6. Como administrador principal, veo qué modelo usa cada persona y si pasó la prueba del modelo.
7. Como administrador principal, apago un proveedor o un modelo para todos si rompe las reglas o deja de funcionar.
8. Como persona adulta verificada, uso un modelo conectado que permite contenido adulto solo en mi uso privado y en la web
   (nivel 2 de la política de contenido, cuando el abogado lo apruebe).
9. Como persona que usa Alma, si pido algo del nivel 3, Alma no lo hace, con cualquier modelo, y me dice por qué.
10. Como persona cuya imagen íntima se publicó sin su permiso, pido que se retire y se retira en menos de 48 h.

## 8. Tickets en rebanadas verticales (solo descritos; ninguno sin las decisiones de la sección 9)
- **T1 · El nombre en el inicio** (pantalla): la opción elegida (A, B o C) muestra «Claude» y abre la hoja, todavía solo con
  Claude. Hub: `modelo_estado` devuelve el modelo de la persona. Se prueba solo.
- **T2 · Llaves por persona** (pantalla + Apps Script + almacén): guardar, ver las 4 últimas letras y borrar una llave por
  persona, cifrada; nunca en hojas en claro. `revisor-seguridad` obligatorio.
- **T3 · La puerta y el primer proveedor** (Apps Script + check): `iaMensajes_` elige el proveedor de la persona y traduce las
  herramientas para OpenAI; la **prueba del modelo** (10 a 20 tareas con herramientas; si no pasa, no se ofrece); check que
  impide llamar a un proveedor por fuera de la puerta.
- **T4 · Protecciones de contenido fuera del modelo** (Apps Script + hoja de registro): revisión del pedido y de la respuesta
  con los niveles elegidos; registro sin textos de lo bloqueado; el flujo de reporte cuando la ley lo exige (lo define el
  abogado).
- **T5 · Retiro de contenido** (página + Apps Script): formulario público para pedir retiro (48 h), con su cola en Pendientes.
- **T6 · Más proveedores**: Google, un modelo abierto en un servicio, y al final «en tu computadora» con su puente.
- **T7 · Nivel 2** (decidido por Juan; se abre cuando el abogado lo aprueba): verificación de edad, solo web, nunca en la Vitrina.

## 9. Decisiones en niebla (para Juan, una por una, de la más urgente a la menos)
1. **Cómo se llama en pantalla**: «Modelo» o «Cerebro» (y entonces la memoria de búsqueda pasa a llamarse «Memoria de Alma»).
   Recomendado: **«Modelo»**.
2. **Dónde va en el inicio**: A píldora arriba al centro, B subtítulo bajo la roca, C botón junto a Ajustes. Recomendado: **A**.
3. **Cómo aparecen los modelos sin filtros**: A al final de la lista con su nota, B dentro de «Más modelos», C no se listan
   (solo «Otro modelo»). Recomendado: **B**.
4. **Cuándo se abre el nivel 2** (ya decidido que existe): desde el principio o después. Recomendado: **después de la
   revisión del abogado**, con la verificación de edad elegida (cómo se verifica también queda aquí).
5. **Quién puede elegir modelo**: todos los planes o solo el de pago (sección 3g). Recomendado: **todos, con su propia llave**.
6. **Abogado**: a quién se le pide la revisión de los términos (EE. UU., España/UE y Guatemala).

## 10. Riesgos
- **Apple**: si la app de iPhone deja ver o crear contenido sexual, la pueden sacar de la App Store (1.1.4, 1.2).
- **Proveedores**: si Alma manda pedidos prohibidos por sus reglas, nos cierran la cuenta de todos.
- **Calidad**: con otro modelo, Alma puede usar mal las herramientas (mandar o programar mal). La prueba del modelo lo frena.
- **Llaves**: guardar llaves de muchas personas sube el riesgo de una fuga. Cifradas, mínimas, borrables.
- **Privacidad**: los datos de la persona (y de sus huéspedes) irían a otra empresa. Permiso explícito y la política de
  privacidad al día; nunca datos de identidad ni contratos.
- **Lo que ya existe**: la voz de las llamadas ya usa un modelo de OpenAI dentro de ElevenLabs, y la memoria y el dictado usan
  Google. `privacidad.html` (21-oct-2026) habla de «inteligencia artificial» pero no nombra a los proveedores: conviene
  ponerlos al día antes de abrir el selector (Apple 5.1.2(i)).

## 11. Relacionado
- [Alma creadores](alma-creadores.md): la Vitrina (3d), los planes (3g) y pagar por resultado (3h).
- `apps-script/ia.js` (la Escalera de la IA, la única puerta a Claude) y `apps-script/llaves.js` (Ajustes → Llaves).

@claudio/CLAUDIO.md

# Cómo trabajamos en Spacio AM: el método en detalle

Arriba, `claudio/CLAUDIO.md`: quién es Claudio y cómo trabaja, igual en todo cerebro (Decisión 149). Si algo de aquí lo contradice, manda
ese archivo y se corrige este. Cómo entra y sale el trabajo de una sesión: `claudio/puertas/sesion.md`.

Juan decide; Claude ejecuta. Los **hechos** son trabajo de Claude (investígalos en el código, las hojas, el historial);
las **decisiones** son de Juan. Este método viene de las lecciones de Matt Pocock (skills v1.3) aplicadas a este repo.

## 1. Una palabra, un significado
Usa las palabras de [docs/GLOSARIO.md](docs/GLOSARIO.md) en el código, en los textos de la app, en los PRs y en lo que
le dices a Juan. Si aparece un concepto nuevo, agrégalo al glosario en el mismo PR. Nunca uses los sinónimos de «evitar».

## 2. Pregunta primero (nada de adivinar en silencio)
Antes de construir, dibuja el árbol de decisiones del pedido (p. ej. «pausar»: cobro → hoy o fin de mes · lo ya
empacado → se envía o se cancela · cuánto dura). Cada rama es **niebla** (nadie decidió) o **tinta** (Juan ya decidió).
- Lo que es un hecho, averígualo tú. No le preguntes a Juan lo que el código o los datos ya responden.
- Si una rama en niebla cambia lo que Juan va a ver o pagar, sigue la sección 4 de `claudio/CLAUDIO.md`: conversando, **una** pregunta
  con tu opción recomendada; en un pedido que llega por Alma, eliges tú y lo cuentas.
- Si el pedido es pequeño y todo es tinta, constrúyelo sin preguntar.

## 3. Lo visual se decide mirando
Si la decisión es de diseño (cómo se ve, dónde va, cómo se mueve), haz 2 o 3 **prototipos desechables** (A · B · C en su
banco, en Alma › Pruebas; sección 7) y deja que Juan elija mirándolos. En un pedido que llega por Alma, eliges tú (`claudio/CLAUDIO.md`, sección 4). Los prototipos no se unen: se tiran.

## 4. El destino antes del camino (pedidos grandes)
Más de un día de trabajo o más de una pantalla → primero el **spec** en el issue: Problema · Solución · Historias de
usuario numeradas («Como administrador, puedo…»). Luego **tickets en rebanadas verticales**: cada uno toca pantalla +
Apps Script + hoja y se puede probar solo. Un ticket listo para el agente = sin niebla.
**Kits** ([kits/README.md](kits/README.md), idea de spec-kit): todo pedido que no es chico entra por `/kit`, que elige el
proceso de su tipo (construir · arreglar · evaluar-idea · los que nazcan) y deja su rastro en `specs/<fecha>-<nombre>/`.
Si ningún kit cabe, nace uno con `/kit-nuevo` en el mismo PR (Juan, 3-dic-2026: «que sea dinámico»).

## 5. Un tanque para cada uno
El contexto tiene una zona buena (cabeza limpia); se ensucia con logs, diffs y chats viejos. Un ticket por vez con
contexto limpio (un subagente por ticket si son varios). Todos los tickets del pedido van en **una sola rama y un PR**.
Los prompts entre agentes (Claude a subagentes, Alma a Claude o a otros agentes) van en JSON con rol, tarea, contexto,
pasos, restricciones y formato_de_respuesta. Es lenguaje interno: a Juan se le responde en español simple.

## 6. Unir rápido; el equipo revisa después
Juan no espera para unir. **Antes del PR** solo lo que tarda segundos: `node --check`, los checks de `estandares.yml`
y un repaso propio contra el pedido y [ESTANDARES.md](ESTANDARES.md). **Después de unir**, atrás y sin que Juan espere:
los bots de prueba prueban la versión publicada y, si encuentran algo, abren el aviso y Claude manda el arreglo en un PR
corto. Nada lento (bots, navegadores) va como requisito antes de unir; la única revisión de subagentes antes del PR es la de seguridad, en sus casos.
**Guías del Consejo de expertos** (Juan, 22-dic-2026; Decisión 114): cada experto escribió su guía. Al empezar, `/consejo` carga las de
ese tipo de trabajo (desde el `main` recién traído; el encargo de un subagente que construye se las manda leer); al terminar
las compruebas tú y su bloque va en la Evidencia del PR (hay un check). Con llaves, dinero, envíos, datos privados, sesiones o roles revisa además
`revisor-seguridad`, siempre. Los expertos revisan lo ya unido en la **Auditoría del Consejo**, y lo que encuentran corrige las guías.
Antes de subir, corre `node .github/revisar-local.js` (~6 s; dice «OK» o solo lo que falla); el hook lo corre solo en cada `git push`.
**Herramientas de la sesión** (`.claude/`): `/kit` para elegir el proceso del pedido (y `/kit-nuevo` si falta uno); `/checkpoint` al empezar, antes de un cambio grande y al terminar (estado al registro de
proyectos); el agente `planificador` antes de construir algo con niebla o grande; `revisor-seguridad` si tocas llaves, envíos, sesiones o
roles; `physics-motion` si cambia cómo se mueve algo de Alma (roca, caída, escenas, ritmo); los equipos del movimiento (`equipo-isla`, `equipo-menu-arriba`, `equipo-los-4`, `equipo-barra-abajo`) si cambia la isla, los menús o Los 4; `equipo-velocidad` si algo tarda en abrir, en volver o en cambiar de pantalla, o antes de sumar algo pesado a una página (que cargue casi al instante: playbooks/equipo-velocidad.md); `actualizador-docs` si cambia una función o un concepto; `/consejo` al empezar (tus guías) y antes de entregar (su bloque en la Evidencia); `/verify` antes de abrir el PR (pega su bloque en la Evidencia);
`/learn` al cerrar una corrección de Juan; `/desarmar` para ingeniería inversa de software: una app, una página, un SaaS, una skill, una novedad, una API sin documentación o un código grande antes de cambiarlo; `/mercadeo` para estudios de mercado, SEO, textos de venta, lanzamientos o el brief de marca antes de un logo; `/estudio` para videos animados, motions y gráficos en movimiento (Estudio de motion, Decisión 119).

## 7. El PR es la imagen más chica posible, con prueba
Usa la plantilla: Resumen corto · **Evidencia antes y después** (capturas, simulación, y el bloque del **Consejo**) ·
Peligros al unir · Cómo probarlo (de 2 a 6 pasos numerados, cada uno con «Debería…»: es el guion de la **Prueba guiada**;
hay un check). Una prueba se anota con `proyecto_upsert` en estado «por probar» con su `guion`, nunca como «espera a Juan» (el robot se
niega). **A Juan solo le llegan las de elegir** (A · B · C, con opciones en el guion; Decisión 075): las de producto las
prueban los bots después de unir, no salen en Pendientes ni en `pruebas_para_juan`, y no se le manda su enlace.
**El enlace de una prueba para Juan sale solo de** `{"action":"pruebas_para_juan"}` (Juan, 12-dic-2026: nunca una que ya revisó); su forma es
`https://hub.spacioam.com/alma/prueba.html?id=<id|pv:id>` (abre la prueba sola, sin el inicio).
**Toda prueba se hace ahí mismo, en su banco de prueba** (#1213): parte de `docs/plantillas/banco-prueba.html` (escena arriba,
opciones abajo; para la voz, de 3 a 4 conversaciones de ejemplo con Antes · Después), súbelo con el robot
`{"action":"prueba_visual_subir","nombre":…,"html":…}` y pon el `id` en `guion.banco`, con su `guion.titulo` de **4 palabras o menos** (en la prueba visual, `titulo`; uno largo se niega y, sin él, el robot recorta el nombre y lo avisa: `tituloValidar_`). Antes de subirla, `node .github/prueba-liviana.js
<archivo.html> <guion.json>` (que no se caiga en el iPhone ni en el iPad: vidrio solo en lo que se ve, un bucle de animación). **Sin la llave del robot**, `node tools/prueba-enviar.js <carpeta>` lo sube igual (Decisión 241): un prototipo para elegir nunca va por el chat ni como página aparte (Juan, 28-dic-2026). **Un prototipo por tema**: al ajustarlo, súbelo con `"reemplaza":"<id>"` (o `"proyecto":"<id>"`) y queda el mismo enlace; el robot se niega si ya hay uno parecido. Lo que ya está en la app y solo hay que usar va como **prueba en la app** (`guion.en_app: true`, sin banco; Juan, 7-dic-2026). Un banco con A · B · C lleva `guion.opciones` o el robot se niega. Sin banco, o con un paso «en una llamada» o
«en la calle», el robot se niega. Nada de textos de huéspedes ni datos reales en él.
La página es **una sola pantalla** en el teléfono: lo que se prueba arriba y los controles abajo en pestañas, sin bajar
(`data-una-pantalla` y la etiqueta viewport; sin eso el robot no la guarda). Si alguien habla en ella, que se **escuche** con la voz local:
`parent.postMessage({tipo:"alma-voz",que:"decir",texto,id},"*")` y espera `{que:"listo",id}` (sin respuesta a `hola`, la del navegador).

## 8. Retro: lo que se repite se vuelve regla
Cuando Juan corrige lo mismo dos veces, o algo falló después de unir, agrégalo a ESTANDARES.md. **Si una máquina puede
detectarlo, conviértelo en un check** (`.github/workflows/estandares.yml`), no en una nota.
**Ante cada corrección de Juan, baja por la pirámide** ([docs/PIRAMIDE.md](docs/PIRAMIDE.md)) y quédate en el primer
escalón que alcance: 1) **diseño**: que el error no se pueda escribir (una sola función, la herramienta que se niega);
2) **revisión automática**: una regla en `.github/correcciones.js` o un paso de `estandares.yml` cuyo mensaje diga qué
hacer en su lugar, y borra las copias viejas del mal patrón; 3) **verificación**: la función en
`docs/mapa-funciones.json` para que los bots la prueben corriendo la página; 4) **prosa** (ESTANDARES.md, este archivo,
el prompt de Alma) solo si nada de lo anterior alcanza; 5) Juan. Ningún comentario justifica un parche.
Una decisión que otro agente podría deshacer va a [docs/decisiones/](docs/decisiones/README.md) y en el código queda su
comentario más la línea «Decisión NNN (…)»; los comentarios de los rodeos nunca se borran a ciegas (hay un check).

## 9. Pedirle algo a Alma desde una sesión de Claude
Para que Alma haga algo de parte de Juan (programar un WhatsApp, escribirle al equipo, revisar un dato): abre un issue en
jforce15-coder/Hub-Spacioam con la etiqueta `para-alma` y en el cuerpo un bloque ```json con
`{"instruccion": "lo que Juan diría, en español simple", "responder_a": "whatsapp|chat", "hasta": "2026-11-12T08:55:00-06:00"}`
(`hasta` es opcional; sin zona es hora de Guatemala; sin `hasta`, vence a las 24 h). Alma lo ejecuta en 1–2 min y responde
en el issue. El repo es **público**: en la instrucción nada de teléfonos, correos ni datos de huéspedes; nombra a la persona
como Alma la conoce («Recepción Brunelo»). Un issue = una ejecución: para corregir algo, abre otro (`apps-script/paraalma.js`).

## 10. Ver un video que Juan te pasa (Ver video)
Juan no baja videos: te pasa un **enlace** (TikTok, Instagram, Facebook, YouTube o X) o dice «mira lo nuevo» (lo que subió
hoy a su carpeta de Drive de desarrollo). Lo ve el workflow «Ver video» (`.github/workflows/ver-video.yml`: fotos clave con
su hora en hojas de 3 x 3, transcripción con tiempos) y el Hub guarda el resultado **privado** en el Drive de alma@ y arma el
resumen (`apps-script/vervideo.js`). Con el robot del Hub (POST text/plain, `{"dsBot":1,"token":<llave del robot>,…}`;
la llave nunca va en el repo):
- `{"action":"ver_video","url":"<enlace>"}` → `video.id` y `lanzado` (204 = el Hub lanzó el workflow). Si `lanzado` no es
  204, repite con `"otra_vez":true,"sin_lanzar":true` y lánzalo tú: workflow «Ver video» (workflow_dispatch) con `id` y `url`.
- Espera 1 a 5 min y pide `{"action":"ver_video_estado","url":"<enlace>","fotos":true}`: con `estado` «listo» trae `resumen`,
  `transcripcion` (con tiempos) y `hojas` (JPG en base64). Decodifícalas en tu scratchpad y míralas con Read.
- «Mira lo nuevo»: `{"action":"carpeta_nuevo","dias":1}` lista lo de hoy y manda a ver los videos (3 por vez); una foto o
  un PDF de ahí se lee con `{"action":"drive_archivo","id":"<id>"}` (base64).
- Si una red pide sesión (Instagram, Facebook), el resultado es `error`: pídele a Juan que lo suba a la carpeta, o que cargue
  el secreto `VER_VIDEO_COOKIES` en GitHub (nunca en el chat).
Nada de transcripciones, fotos ni resúmenes en el repo, los PRs o los issues: el repo es público.

## Reglas fijas del repo
- Todo cambio va por PR; nunca a `main` directo. En la sesión de Claude con Juan, Claude une sus propios PRs cuando las
  revisiones están en verde (squash con su sha), publica y se lo cuenta (Juan, 1-dic-2026), salvo que el encargo diga «No
  unas» (ahí une Alma, `apps-script/escalar.js`, o Juan) y salvo un PR toca-datos o uno que borra o apaga una revisión
  (Decisión 014): esos esperan el «une» de Juan. Juan también une en GitHub, con el botón «Unir» del Centro de mando en la
  app de Alma o pidiéndoselo a Alma (`unir_cambio`).
  También une sola Alma (Juan, 12-nov-2026): «Alma une sola únicamente cuando el usuario administrador principal hace un pedido y es
  necesaria alguna mejora o cambio para poder entregar el resultado solicitado» (con las revisiones del PR en verde; si
  fallan o chocan, no une y le avisa con el enlace; `apps-script/escalar.js`). También une solo el Hub (Juan, 21-nov-2026): un PR del
  **equipo de ahorro** (Pareto 80/20) que pasa la compuerta de calidad, con revisiones en verde, el Hub lo une solo; si
  toca el prompt de voz o ElevenLabs, espera a Juan (`apps-script/gasto.js`). Español en commits, PRs y textos.
- Commits terminan con las líneas de atribución que indique la sesión. Ningún identificador de modelo en commits ni PRs.
- Apps Script junta todos los archivos: un nombre declarado dos veces lo tumba (hay un check).
- Si cambias un `js/` que se carga con `?v=`, sube su `?v=` en todas las páginas que lo cargan (hay un check).
- Nunca pidas ni escribas llaves en el chat ni en el código: van a las Propiedades del script o a los secretos de GitHub.
- Alma habla simple, «como explicándole a un niño», y trata distinto a cada audiencia (principal, equipo, asociado, externo).

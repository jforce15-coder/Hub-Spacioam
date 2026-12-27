# La pirámide: cada corrección de Juan, al escalón más barato que la detenga

Juan, 20-nov-2026 («implementa esto», charla de Lauren Tan «All code is slop except mine»). Una regla escrita en CLAUDE.md
pierde contra el código que ya existe: el agente ve una frase que dice «no» y varios ejemplos que dicen «sí», y repite el
error. Por eso, ante cada corrección, se baja por esta pirámide y se queda en el primer escalón que alcance:

1. **Diseño** (lo más barato): que el error no se pueda escribir. Una sola función para algo (`uf_`, `almaPrompt_`,
   `normTel_`), una herramienta que se niega sola, un dato que solo sale de su fuente.
2. **Revisión automática**: una regla que falla en segundos, sin navegador (`.github/correcciones.js`, un paso de
   `.github/workflows/estandares.yml`, una prueba con dobles). Su mensaje le dice al agente **qué hacer en su lugar**.
   Al crearla se borran las copias viejas del mal patrón; si son riesgosas, se anotan abajo.
3. **Verificación corriendo la app**: la función va al mapa (`docs/mapa-funciones.json`) y los bots la comprueban en la
   página después de unir.
4. **Prosa**: ESTANDARES.md, CLAUDE.md, el prompt de Alma. Solo lo que una máquina no puede ver.
5. **Revisión de Juan** (lo más caro): solo decisiones.

Ningún comentario justifica un parche («hack», «por ahora», «TODO:», «la solución real sería…»): el siguiente agente lo lee
como permiso. Se arregla la causa; una razón real se escribe como hecho; lo pendiente va a un issue.

**Registros de decisión** (Juan, 1-dic-2026, el video del prompt de Matt Pocock): una decisión que un agente podría
deshacer (un rodeo, un límite, algo que parece de más) va a `docs/decisiones/NNN-nombre.md` con «Lo que no se toca», y en
el código queda su comentario más la línea «Decisión NNN (docs/decisiones/…)». **Los comentarios de los rodeos no se
borran**: en la prueba que cita el video, sin ellos el agente rompió el rodeo 13 de 25 veces; con ellos, 2 de 25.
`.github/decisiones.js` revisa que el registro y su línea sigan juntos.

## Inventario (20-nov-2026)

Fuentes: CLAUDE.md del Hub (16 reglas), ESTANDARES.md (126), las reglas de sesión de Claude (17) y las correcciones
repetidas de los PR de noviembre. ✅ = revisión automática · 🤖 = verificación con los bots · ◇ = diseño · ✎ = solo prosa.

| Regla | Escalón | Dónde |
|---|---|---|
| Commits sin backticks ni identificadores de modelo; pie Co-Authored-By y Claude-Session | ✅ nuevo (pie: aviso) | `correcciones.js` |
| El PR no nombra modelos | ✅ nuevo | `correcciones.js --pr` |
| Llaves y tokens fuera del repo (ElevenLabs, OpenAI, AWS, Google OAuth, Slack, Stripe, Telegram, llave privada, token asignado) | ✅ ampliado | `correcciones.js` + «Ninguna llave en el código» |
| Ninguna llave con valor de respaldo escrito (`getProperty(…) \|\| '…'`, `setProperty('…_TOKEN', '…')`; 16-dic-2026) | ◇ + ✅ nuevo | `llave_` (`apps-script/llaves.js`, sin respaldo) + regla `llave-de-respaldo` de `correcciones.js` |
| Nada de teléfonos, correos personales ni DPI reales en el repo público | ✅ nuevo | `correcciones.js` |
| Comentarios que justifican un parche | ✅ nuevo | `correcciones.js` |
| Decisiones grandes en un registro con su línea en el código; los comentarios de los rodeos no se borran (1-dic-2026) | ✅ nuevo | `decisiones.js` + `docs/decisiones/` |
| Un parpadeo no se tapa con `setTimeout` | ✅ nuevo | `correcciones.js` |
| Textos de la app con la columna «Evitar» del glosario (lo medible) | ✅ nuevo | `correcciones.js` |
| Nadie escribe «Eres Alma, …» a mano | ✅ nuevo | `correcciones.js` |
| Alma no dice «dale» ni «ahorita» («va» ya estaba) | ✅ nuevo | `correcciones.js` |
| Fechas del render del Hub con `fechaFmt` | ✅ nuevo | `correcciones.js` |
| Toda hora que se ve, en 12 horas («5:30 p. m.»; relojes «05:30» con la palabra del momento) en tableros, Kindle, Hub y app (5-dic-2026) | ◇ ✅ | una sola función por plataforma: `SAHora` (`js/sa-hora.js`), `horaPantalla_` (`apps-script/horapantalla.js`), `Comun.hora` (Kindle), `HoraReglas` (app) + regla hora-24 de `correcciones.js`, `.github/hora-12.js` y la revisión de `testflight.yml` de la app |
| `?v=` de sa-nav.js y alma-client.js; nombres repetidos en Apps Script; `uf_`; «va»; «se lo paso a Claudio»; presupuesto y JSON del prompt; una roca; 80 reglas más con su prueba de dobles | ✅ ya estaban | `estandares.yml`, `revisar-apps-script.yml` |
| Cada función que Juan usa se ve en su página | 🤖 nuevo | `docs/mapa-funciones.json` + bots |
| Nada se sale en 375 px, botones tapados o chicos, errores de JavaScript, XSS | 🤖 ya estaba | `pruebas/bots.mjs` |
| Correr `revisar-local.js` antes de subir | ◇ | hook de `git push` |
| Herramientas de la voz publicadas solas tras un cambio (antes «voz_sync a mano») | ◇ | `vozHerramientasSiCambiaron_` |
| Unir = publicar en alma@ | ◇ ✅ | «Traslado a Workspace» + `unir-orden.js` |
| Pedidos a Alma desde una sesión de Claude | ◇ ✅ | issue `para-alma` + `paraalma.js` |
| Prompts entre agentes en JSON | ✅ (Alma) · ✎ (Claude a subagentes) | `prompts-json.js` |
| Español en commits y PR; respuestas a Juan con «Acciones»; volver a mostrar las opciones al pedir una decisión | ✎ | idioma y tono: una máquina no lo mide sin falsos rojos |
| Preguntar antes lo que es niebla; prototipos A · B · C; spec antes de lo grande | ✎ | decisiones de Juan |
| Squash con expectedHeadSha de 40 | ✎ | uso de la herramienta al unir |
| No tocar end_call, protecciones, LLM ni voz de ElevenLabs sin una llamada real | ✅ en parte + ✎ | `voz-proteccion.js`, `despedida-unica.js` |
| Llamada nunca espera `LockService` · números por `normTel_` · celdas por `celdaTexto_` · elemento por id y no por clase · colores del `ds/` · movimiento con sentido | ✎ hoy · candidatas a ✅ | siguiente ronda: cada una necesita su regla sin falsos rojos |
| Lo que Alma escribe, claro: frases cortas, voz activa, sin palabras «Evitar» (ASD-STE100 al 80 %; 20-nov-2026) | ◇ ✅ sin tocar los prompts | `escrituraclara.js` (revisión en código al salir) + `.github/escritura-clara.js` |
| Nada se le dice a Juan sin comprobar que sigue vigente (25-nov-2026) | ◇ ✅ | una sola función: `vigente_` y `vigFiltrar_` en cada camino (`apps-script/vigencia.js`) + `.github/vigencia.js` |
| Un mensaje a un tercero sale solo con el sí de ese turno o la orden de enviar; una pregunta nunca confirma (25-nov-2026) | ◇ ✅ | una sola puerta: `envioFreno_` en `enviar_a_huesped`, `escribir_a_equipo`, `responder_correo`, `encargar_conversacion` y `enviar_correo`; en la llamada, `enviar_confirmado` y la secretaria juzgan lo que Juan dijo en la transcripción (`apps-script/envioconfirma.js`) + `.github/envio-confirma.js` |
| A un socio siempre se le contesta; lo que depende de Juan va a su tarjeta antes de salir y Alma vuelve con la respuesta (8-dic-2026) | ◇ ✅ | una sola puerta: `socioConsultaJuan_` y `socioConsultaAsegurar_` en la cola, los encargos y la vuelta (`apps-script/socioresponde.js`, Decisión 017) + `.github/socios-respuesta.js` |
| En la conversación (calle o conferencia), el estado de un envío sale de los hechos y no se manda a segundo plano; lo de segundo plano se ve en el chat (25-nov-2026) | ◇ ✅ | `vivoTurno_` / `vivoRapida_` antes del modelo (`apps-script/turnovivo.js`), `callePlazo_` y la vigía de `js/sa-chat.js` + `.github/turno-vivo.js` |
| Alma manda a un tercero solo archivos del Chat con Alma (o de adjuntos), primero el borrador con archivo y pie, y fuera de las 24 h lo dice antes (26-nov-2026) | ◇ ✅ | una sola puerta: `adjAlmaLeer_` en `enviar_a_huesped` y `escribir_a_equipo` (`apps-script/adjuntos.js`) + `.github/alma-archivos.js` |
| El razonamiento interno de Alma nunca le llega a un huésped (18-nov-2026) | ◇ ✅ | una sola puerta: `salidahuesped.js` en `hosp_`, `waResponder_`, `adjEnviarWa_` y `redesEnviar_` + `.github/salida-huesped.js` |
| Un solo saludo: si sonó el Saludo grabado, la voz que entra (local, híbrida o ElevenLabs) no saluda otra vez (25-nov-2026) | ◇ ✅ | alma-app: toda voz local entra por `arrancarRespaldo` con `SaludosGrabadosReglas.fraseAlEntrar` + revisión en `testflight.yml` |
| La voz local no actúa: sin «¡…!», «…» ni mayúsculas gritadas, y entrada suave (25-nov-2026) | ◇ ✅ | alma-app `VozNeuralReglas.sereno` y `fundido`, por donde pasa todo lo que dice la voz local + `Pruebas/VozNeural` |
| Todo mapa de navegación (páginas del Hub y bancos de prueba) en el estilo clay: ciudad de un solo color, negro mate con brillo suave (Juan, 7-dic-2026; ratificado 12-dic-2026, Decisión 042) | ◇ ✅ | una sola fuente `ds/tokens/mapa.json` → `tools/mapa-generar.js` (variables `--mapa-*`); `prueba_visual_subir` se niega sin ellas (`pvMapaSinClay_`); regla `mapa-clay` en `correcciones.js`; `.github/mapa-clay.js` |
| Los 4 se dibujan con una sola pieza en todas las pantallas (sus 6 estados, la escala común) y la roca entra a la escala sin cambiar su dibujo; nadie pinta un punto propio de Los 4 (Juan, 18-dic-2026; Decisión 136) | ◇ ✅ nuevo | una sola función por lado: `SAPiezas.los4` / `SAPiezas.roca` (Hub) y `PiezaLos4` / `PildoraLos4` (alma-app), de `ds/tokens/piezas.json` con `tools/piezas-generar.js` + `.github/piezas.js` (dobles) y `revisar-local.py --piezas` |
| Toda animación nueva de la isla pasa por las piezas de Physics and Motion: el reloj de Alma, sin milisegundos sueltos ni bucles propios (Juan, 14-dic-2026, equipos del movimiento) | ✅ nuevo | regla `movimiento-equipos` en `correcciones.js` (`MOV_EQUIPOS`: hoy la isla; crece cuando un equipo adopta un archivo que nadie más cambia) |
| Lo que dice Alma (no anunciar, una confirmación, frase de espera, volumen parejo) | ✎ en el prompt · ver la propuesta de abajo | `playbooks/alma.json` |
| A Juan no le llega «Ya vi el video» como notificación; el resumen es de quien lo pidió (18-dic-2026) | ◇ + ✅ nuevo | `AVISO_TIPOS_FUERA_` (`apps-script/voz.js`) + `vvContar_` + regla `aviso-video-visto` de `correcciones.js` |
| La ventanita y el banner de la isla empiezan debajo de la isla y del área segura real; Alma en su hueco (18-dic-2026) | ◇ + ✅ nuevo | `marco`/`marcoBanner` (`js/sa-destino.js`) + `notif-ajustes.js` bloque 13 (Decisión 107) |
| En el iPad el aviso de la isla va debajo de la hora y la isla nunca queda debajo de una hoja (18-dic-2026) | ◇ + ✅ nuevo | `forma` y `CAPA.los4` (`js/alma-isla-reglas.js`) + `isla-reglas.js` bloque 2 + `los4-fila.js` (Decisión 108) |
| Lo que los expertos encontraban en cada PR se lee antes de construir y se corrige en la auditoría (22-dic-2026) | ✅ nuevo + ✎ | guías en `.claude/skills/consejo/guias/`; `.github/consejo.js` revisa las guías y el bloque del PR (Decisión 114) |
| Nada de `node_modules`, `.pyc` ni `.DS_Store` en el repo (22-dic-2026, 10 de 75 PR) | ✅ nuevo | paso «Nada de dependencias ni cachés» de `estandares.yml` |
| Todo campo de texto en 16 px o más (22-dic-2026, dos PR) | ✅ nuevo | regla `campo-16px` de `correcciones.js` |
| Un `js/` que cambia sube su `?v=` donde se carga (22-dic-2026) | ✅ ampliado | `misma-version.js` (antes, solo sa-nav y alma-client) |
| Con llaves, dinero, envíos, sesiones o roles, `revisor-seguridad` siempre (22-dic-2026) | ✅ nuevo | `consejo.js --pr` por «Toca», por archivos y por líneas (`seguridad` de miembros.json) |
| En la isla, o Los 4 o el texto (nunca los dos); una pantalla de la app no deja la isla borrosa ni detrás de la hora (18-dic-2026) | ◇ + ✅ nuevo | `queSeVe` y `horaVisible` (`js/alma-isla-reglas.js`) + `verQue`/`horaPoner`/`AlmaIsla.tapada` (`js/alma-isla.js`) + `isla-reglas.js` bloque 11 (Decisión 134) |

## Copias viejas que se anotaron en vez de limpiarlas

Las reglas nuevas miran solo lo que agrega cada PR. Lo que ya existía se limpió (19 comentarios, un correo personal y tres
números de ejemplo) salvo esto, que cambia cómo funciona algo y va en su propio PR:

- **Números reales del negocio en el código** (`apps-script/Código.js`: `WHATSAPP_NOCTURNO`, `WHATSAPP_RESPALDO`, el
  contacto del pie de los correos y `ESC_DEF_`; `index.html`, los valores por defecto del escalamiento). Moverlos a las
  Propiedades del script sin cargarlas antes deja sin aviso las emergencias de la noche. Camino: Juan las carga en
  Ajustes → Llaves y un PR corto las lee de ahí.
- **La llave compartida de las apps en el login** (regla `llave-de-respaldo`, 16-dic-2026): `AUTH_TOKEN` de
  `login/apps-script/03-auth-endpoint.js` todavía tiene su valor de respaldo. Es la llave que mandan todas las páginas
  desde su código público (lo que protege es la sesión firmada), y el Hub no ve las Propiedades del login: si `AUTH_TOKEN`
  no está puesta allí, quitar el respaldo deja a todos sin entrar. Camino: Juan confirma que está en las Propiedades del
  script del login y un PR corto lo cambia a «sin respaldo».
- **«Eres Alma» escrito a mano** en 5 prompts (`PROMPT_REDACTOR` de Código.js, `contacto.js`, `decisiones.js`,
  `familia.js`, `rutinahora.js`; `voz.js` solo lo quita con un replace). Cambiarlos cambia lo que oyen huéspedes y
  familia: va con la compuerta de calidad (mismos casos antes y después).
- **Campos de menos de 16 px** (regla `campo-16px`, 22-dic-2026): 88 líneas en las páginas de `alma/` y `js/`
  (`node .github/correcciones.js --todo` las lista). Subir la letra cambia el alto de cada campo: va página por página, mirándola.
- **Lectores viejos de opciones** (#1113, regla `opciones-a-mano`): `SAChat.opciones` en `js/sa-chat.js` (lo que se dice
  en una llamada y todavía no llega al Hub) y en `js/sa-nav.js` (Pendientes de una app con la página vieja); en el Hub,
  `calleTieneOpciones_`/`calleEntrada_` de `calle.js` (respuestas sin superficie) y la copia de `voz-chico/hub_copia.js`.
  El Hub ya da superficie a todo mensaje del chat al leerlo (`uiConSuperficie_`); se borran cuando no quede quien las use.
- **Mapas** (regla `mapa-clay`, 12-dic-2026): el inventario marca 3 líneas que no son mapas de navegación — el respaldo
  sin vidrio de las tarjetas de `alma/inicio.html` (su selector nombra `.tvb-mapa` en un `:not`), el tamaño de la roca en
  la página Mapas (`js/sa-nav.js`, `ROCA`) y el color de «Mapas» en el Centro de mando (`CMB_TIPOS`). Se quedan así.
- **Fundidos de la isla** (regla `movimiento-equipos`, 14-dic-2026): 5 líneas de `js/alma-isla.js` con fundidos de opacidad
  en segundos fijos (de .18 a .5 s: la línea, el adjunto, el mini y el dibujo de cada uno). Pasarlos al reloj de Alma cambia
  un poco cómo se ven: lo hace el Equipo Isla en su primera ronda, con cuadros antes y después.
- **Tema insignia** (reglas `gris-ilegible` y `tinta-fija-fondo-variable`, 15-dic-2026): el inventario
  (`node .github/correcciones.js --todo`) marca ~117 grises que no pasan como texto y ~116 reglas con su tinta escrita sobre
  un fondo que cambia, en páginas que no son las principales (bandeja, conexiones, cocina, claudio, creador…). Las
  pantallas principales ya las mide `.github/contraste.js` en un navegador; el resto se pasa a los tokens (`--fg-muted`,
  `--sa-sobre-*`, `SATinta`) página por página, con su escena en `contraste.js` y capturas antes y después.
- **27 fechas con `toLocale…String` y opciones en `index.html`**. `fechaFmt` da el mismo texto con fecha y hora, pero
  `toLocaleString` sin horas en las opciones no: se cambian en un PR con capturas antes y después.

## Prompt de voz de Alma: recorte hecho (21-nov-2026)

Hoy: 42 798 de 42 800 caracteres. Reglas del prompt que pueden vivir en código, medidas sobre el prompt armado:

| # | Regla del prompt | Pasa a | Caracteres hoy | Se liberan |
|---|---|---|---|---|
| A1 | «NUNCA lookup_reservation NI hospitable_router con el equipo» y «el equipo no son huéspedes» | guarda en las dos herramientas: con quien llama del equipo responden «ya identificado, usa secretaria» | 544 | ~480 |
| A2 | Identificar por la ficha antes de lookup_reservation | el Hub resuelve quién llama antes de la llamada (la ficha ya lo trae) y lookup_reservation responde igual si se llama de más | 576 | ~450 |
| A3 | «Si secretaria devuelve ok:false … NO se hizo» | secretaria responde con `decir` («No pude: …»), como `prometer.js` | 220 | 220 |
| A4–A6 | No mandar en primer y segundo plano · si falla, a segundo plano · un pedido una sola vez | guarda en secretaria: el pedido repetido ya se une solo (un pedido, un microproyecto); falta que al fallar pase sola a segundo plano | 235 | 235 |
| A7 | Fechas y montos dichos como persona | las herramientas devuelven `decir` con números para voz | 237 | ~200 |
| A8 | Etiquetas de voz (neutral de base, 23-dic-2026: solo [warmly] y [calmly]) | `VOZ_ETIQUETAS_` viaja con el prompt en `vozSyncPrompt_`: lo que sugiere ElevenLabs y lo que dice la regla no se pueden separar (`.github/weebo-tino.js`) | 289 | — |
| A9 | Códigos de acceso (repetido en 3 bloques) | property_info entrega el código solo si la reserva está validada y ya salió, con su frase lista | 1 643 | ~1 490 |
| A10 | Comparar hoy con check-in y check-out | lookup_reservation devuelve `momento` (antes de llegar, en estadía, ya salió) con su frase | 465 | ~385 |
| A11 | Sin reserva validada no hay apartamento, WiFi ni códigos | property_info ya lo exige (solo responde con el código de una reserva vigente): la línea sobra | 124 | 124 |
| A12 | Nombres y números solo los que da secretaria | secretaria ya los manda en `decir` | 460 | ~310 |
| B1 | Música, mostrar en el chat, manos de Alma, atajos de iOS (solo en la app) | van en la ficha de quien llama solo cuando la llamada es desde la app o el navegador | 1 692 | ~1 690 |
| B2 | Mejoras del sistema, derivar a Claudio, avísame cuando (solo el principal) | van en la ficha solo cuando llama Juan | 1 724 | ~1 720 |
| C | La lista de herramientas repite la descripción que cada herramienta ya tiene en ElevenLabs | dejar solo la cabecera «en silencio, nunca se dicen sus nombres» | 2 308 | ~2 000 |

Total: **~9 500 caracteres** (A: ~4 150 con guardas en el Hub y las herramientas; B: ~3 400 llevando a la ficha lo que solo
aplica a una audiencia o un dispositivo; C: ~2 000 quitando lo duplicado). Orden sugerido: A11 y A3 (ya están en el código, solo se
borra la línea), luego A4–A6, luego A9 y A1, luego B. A8 toca ElevenLabs: solo con una llamada real de prueba.

**Hecho el 21-nov-2026** (Juan: «Vámonos con las tres partes de una vez, pero con prueba de calidad en cada parte»):
de 42 798 a 34 832 caracteres (−7 966; tope nuevo 36 600 en `.github/presupuesto-prompts.json`). Ninguna regla se borró:
- **A** (−~2 980): A1, A2, A3, A4–A6, A5, A9 y A11 viven en `apps-script/vozficha.js` (guardas de secretaria,
  `codigo_puerta` y `momento` de property_info y lookup_reservation, la ficha por número) y en la descripción de secretaria.
  **A10** no se aplicó: sin «TIEMPO Y FECHAS» en el prompt, la compuerta salió peor (un huésped que aún no llega: 2 de 4
  contra 6 de 6); vuelve al prompt y `momento` queda solo como dato de apoyo. **A12** queda también en el prompt (lo pide el check de dato con fuente) y en secretaria. **A7** (fechas y montos como persona) no se movió: sigue en el prompt (moverla pedía pasar números a palabras en
  cada herramienta). **A8** no se tocó (ElevenLabs).
- **B** (−3 416, +255 de dos líneas que la compuerta pidió de vuelta): música, mostrar en el chat, manos y atajos solo en la
  ficha de la app; mejoras, derivar a Claudio y avísame cuando solo en la ficha de Juan, con su **formato para el modo
  agente** (proyecto › subproyecto, nunca esfera; una decisión a la vez). En el prompt quedan dos líneas cortas: sin la app no hay pantalla,
  y las mejoras solo las pide Juan.
- **C** (−1 822): de la lista de herramientas queda la cabecera y las tres de los administradores (secretaria, a_mano,
  enviar_confirmado): sin la de enviar_confirmado la compuerta salió peor (6 de 8 contra 4 de 4). Las demás ya traen su
  descripción completa en ElevenLabs.
- Compuerta: 30 casos anonimizados con las pruebas de ElevenLabs (antes en main, después en una rama sin tráfico) y el
  check `.github/recorte-voz.js` (38 revisiones en código).


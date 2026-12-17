# Ultron y Alma, función por función

OpenUltron (github.com/codeWithNitish01/OpenUltron, Apache 2.0, derivado de OpenJarvis de Stanford) es un asistente de
voz para la computadora con Windows. Revisamos sus 30 funciones y miramos si Alma ya las tiene.

**Cómo leer la tabla.** «Ya» quiere decir que Alma ya lo hace. «Hecho ahora» quiere decir que se construyó en este PR.
«Propuesta» quiere decir que cambia lo que Juan ve, oye o paga, y por eso va al registro como pregunta para Juan.
«No aplica» quiere decir que no tiene sentido para Alma, y ahí va el porqué.

| # | Función de Ultron | ¿Alma la tiene? | Dónde vive en Alma, o qué sigue |
|---|---|---|---|
| 1 | Palabra de activación sin internet («Ultron») | Ya | Modo calle: el detector que despierta a Alma (alma-app ModoCalle.swift) |
| 2 | Voz a texto en el teléfono | Ya | Dictado en el dispositivo (alma-app VozNativa.swift) |
| 3 | Voice ID: responde solo al dueño | Propuesta | Hoy Alma contesta a cualquiera que hable cerca. Va al registro con su pregunta |
| 4 | Interrumpirla mientras habla | Ya | Voz local, «Duplex A» (alma-app VozFluidaReglas.interrumpe) |
| 5 | Filtro de eco (no se responde a sí misma) | Ya | VozFluidaReglas.esEco: si lo que oye es casi todo lo que ella dice, lo ignora |
| 6 | Comandos al instante, sin IA | Hecho ahora (hora y día) | instantaneo.js. Abrir pantallas y modos ya lo hacen la app y Siri |
| 7 | Traer los datos antes de llamar a la IA | Ya | «Lo de antes del modelo» (agente.js, agPrep_), A la mano (amano.js) y memoria fresca |
| 8 | Hablar frase por frase | Ya | Voz local: oración por oración, con pausas |
| 9 | Una voz propia | Ya | La voz de Alma (ElevenLabs y voz local) |
| 10 | Enrutador de modelos gratis con respaldo | A medias. Propuesta | Escalera de la IA (ia.js): Claude, luego el mismo Claude por Google y luego la cola. Sin modelos gratis |
| 11 | Seguir sin internet | A medias. Propuesta | La voz local ya suena sin red. Falta un «cerebro» local (el peldaño del Mac mini en ia.js) |
| 12 | Pilot: maneja apps y páginas por voz | Otro trabajo | Lo hace el trabajo «Freefall en el Navegador» |
| 13 | Clic «por vista» con etiquetas numeradas | Otro trabajo | El mismo trabajo de Freefall |
| 14 | Usa el navegador del dueño con su sesión | Ya | El Navegador de Alma en la app, con las Manos de Alma (ManosAlma.swift) |
| 15 | Navegador propio; el login lo hace la persona | Ya | Pausa de privacidad: «te toca a ti» (NavegadorReglas) |
| 16 | Confirmar antes de enviar, borrar o pagar | Ya | Lo decide el código, no la IA: envioconfirma.js, la ventana para deshacer (envioespera.js) y el permiso de 2 min en el navegador |
| 17 | Nunca escribe contraseñas, PIN ni tarjetas | Ya | Pausa de privacidad del navegador y la regla de Los 4 |
| 18 | Parada de emergencia | Ya | En la llamada, el botón de colgar. En el navegador lo suma el trabajo de Freefall |
| 19 | Tachar secretos antes de mandar a la IA | Hecho ahora | secretos.js: una sola función. La usan toda llamada a Claude, lo que la voz le devuelve a ElevenLabs y lo que se guarda en la conversación |
| 20 | Registro de lo que hizo con herramientas | Ya, y ahora tachado | Cada respuesta guarda sus acciones (agente.js, «Lo que sí hizo»); desde ahora, sin secretos |
| 21 | Correo: lee y redacta, nunca envía solo | Ya | leer_correo y responder_correo con el sí de Juan |
| 22 | Calendario | Ya | calendario.js |
| 23 | Memoria, recordatorios y resumen del día | Ya | memoria.js, Tu día (tudia.js), reporte de la operación |
| 24 | «¿Qué hay en mi pantalla?» | Ya | En la llamada: «Lo que se ve en la pantalla» y leer_pagina |
| 25 | Visión con la cámara | Ya | Cámara de Alma y Moments: Alma marca lo que reconoce |
| 26 | Esfera neuronal (HUD) con 10 estados | Propuesta | Alma ya tiene su roca y la isla. Va al registro con un banco A/B/C |
| 27 | Telegram y teléfono enlazado | No aplica | WhatsApp y la app ya cubren eso |
| 28 | Cerradura del dueño (nadie actúa como él) | Ya | Sesiones y roles del Hub (principal, equipo, asociado) |
| 29 | Se modifica a sí mismo con Claude Code | Ya | Pedidos para Claude (paraclaude.js) con PR y revisión |
| 30 | Instalador de un clic; Pilot en Mac y Linux | No aplica | Alma no se instala: es la app y el Hub |

**Resumen de las 30:**
- 20 ya están.
- 2 se hicieron ahora.
- 2 son del trabajo de Freefall.
- 4 van como propuesta: 2 nuevas y 2 que están a medias.
- 2 no aplican.

**Un cambio que Juan va a notar:** si le pide a Alma un código de verificación que llegó por correo, ya no se lo puede
leer, porque la IA lo recibe tachado. Lo abre él en el correo. Los códigos de puerta, de caja, de la cerradura y del wifi
no cambian: Alma los sigue diciendo.

# Kit de la Mac de IA local

Lo que hay que instalar en la Mac de IA local (el Mac mini) el día que llegue, en orden. Lo corre la Terminal; tú solo
das los permisos y pegas dos cosas. Tarda unos 30 a 45 minutos, casi todo esperando descargas.

**Lo que necesitas:** la Mac (Apple silicon, M1 o más nueva, con macOS 14 o más nuevo), internet, tu contraseña de la Mac,
tu iPhone con la app de Alma y una llave de Anthropic (la creas ese día en console.anthropic.com).

## Los packs

| # | Pack | Qué deja listo |
|---|---|---|
| 01 | Base | Herramientas de Apple para la Terminal, Homebrew y Python 3.12 |
| 02 | Freefall | La app que ve la pantalla y mueve el mouse y el teclado, con Claude Haiku y tu llave en el Llavero |
| 03 | Puente con Alma | Alma le puede pedir tareas a la Mac, sin abrir puertos |
| 90 | Ollama y su modelo | El peldaño de la Mac: Alma contesta tus consultas con un modelo gratis en esta Mac cuando las demás rutas no contestan. Ya dijiste que sí; se corre después del puente |
| 91 | El Navegador de la casa (Magnitude) | Le pides a Alma por escrito que la Mac mire una página pública y te contesta ahí mismo. Solo mira: no llena formularios, no compra ni envía, y nunca entra a la red de la casa. Se corre después del 90 |

La lista con los detalles está en [paquetes.json](paquetes.json).

## El día de la instalación

1. **Baja el Hub.** En la Mac, abre Terminal (Aplicaciones › Utilidades) y escribe:
   `git clone https://github.com/jforce15-coder/Hub-Spacioam.git ~/Hub-Spacioam`
   La primera vez macOS ofrece instalar las herramientas de Apple: acepta, espera y vuelve a escribirlo.
   *Deberías ver* «Cloning into…» y luego la Terminal libre otra vez.
2. **Corre el kit:**
   `bash ~/Hub-Spacioam/instalar/mac-ia-local/instalar.sh`
   *Deberías ver* «Kit de la Mac de IA local · 4 packs» y el primer paso, «▸ Pack 01 · Base».
3. **Pack 01.** Homebrew pide tu contraseña de la Mac (no se ve al escribir; es normal).
   *Deberías ver* «✓ Pack 01 listo.»
4. **Pack 02, Freefall.** La Terminal lo baja, revisa su huella y lo copia a Aplicaciones. Si macOS lo frena porque no
   está firmado por Apple, en Ajustes del Sistema › Privacidad y seguridad toca **«Abrir igual»**. Ahí mismo enciende
   Freefall en **Grabación de pantalla**, **Accesibilidad** y **Monitoreo de entrada**, y escribe «listo» en la Terminal.
   Luego pega tu llave de Anthropic cuando la pida (no se ve; Enter dos veces).
   *Deberías ver* el ícono de Freefall en la barra de arriba, «Freefall dice que está sano» y «Freefall respondió en Dry-run».
5. **Pack 03, el puente.** La Terminal crea la llave de esta Mac y la copia sin mostrarla. En tu iPhone: app de Alma ›
   Ajustes › Llaves › **ESCRITORIO_LLAVE** › pegar › guardar. Escribe «listo» en la Terminal.
   *Deberías ver* «Agente cargado» y «La cola de escritorio está apagada en el Hub» (está bien: viene apagada).
6. **Enciende la cola.** En la app de Alma › Ajustes › Diagnóstico, enciende **Computadora conectada**.
   *Deberías ver* que, en unos minutos, Alma contesta si le escribes «en mi Mac, abre Notas y escribe hola»: primero el plan, y lo hace con tu sí.
7. **Revisa.** `bash ~/Hub-Spacioam/instalar/mac-ia-local/instalar.sh --estado`
   *Deberías ver* ✓ en 01, 02 y 03, y «90 · Ollama y su modelo (el peldaño de la Mac en la tabla de rutas de la IA) (más adelante)».

## Si algo se corta

Vuelve a correr `instalar.sh`: salta lo que ya está hecho y sigue donde quedó. Si escribes «salir» cuando el kit
espera «listo», se detiene sin romper nada. Para repetir un solo pack: `instalar.sh --pack 02`.

## Lo que queda apagado o esperando

- **La cola de escritorio** viene apagada (`ESCRITORIO_ENCENDIDO`). Sin ella, la Mac pregunta cada 5 minutos y no hace nada.
- **Ollama y su modelo** (pack 90): `bash instalar.sh --con 90`, después del puente. Luego enciéndelo en Ajustes › Diagnóstico › **Tu Mac de respaldo**. *Deberías ver* «Listo» al final del pack.
- **El Navegador de la casa** (pack 91): `bash instalar.sh --con 91`, después del 90. Con la cola encendida (**Computadora conectada** en Ajustes), Alma ya lo ofrece en su chat. *Deberías ver* «Listo» al final del pack.
- **Modo actuar:** Claude solo puede pedir tareas **prueba** (Freefall piensa los pasos y no toca nada). Una tarea que
  **actúa** la pides tú en el chat de Alma, siempre con un plan antes (Decisión 214); si envía, paga, borra o compra, primero tu sí, y Freefall además te pregunta en la Mac
  (60 segundos; si nadie contesta, es «no»).

## Seguridad, en corto

- Ninguna llave va a un archivo, a la pantalla ni a este repo: la de Anthropic y la del puente viven en el **Llavero** de la Mac.
- La Mac no abre ningún puerto: solo le pregunta al Hub por HTTPS.
- Freefall se baja siempre en la misma versión y se revisa su huella SHA-256 antes de abrirlo. Para subir de versión se
  cambia `paquetes.json` en un PR.
- Para apagar todo de golpe: `ESCRITORIO_ENCENDIDO = 0` en la app, o en la Mac
  `launchctl bootout gui/$(id -u)/com.spacioam.alma-puente`.
- Contraseñas, códigos y tarjetas nunca entran en una tarea: los escribes tú.

Registro del puente: `~/Library/Logs/Alma/puente.log`. Registro de Freefall: `~/Library/Logs/Freefall/brain.log`.
Decisión 085 (docs/decisiones/085-kit-mac-ia-local.md).

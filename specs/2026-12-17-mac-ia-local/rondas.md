# Revisión: seguridad y tres rondas

Hecha a mano dentro de la misma sesión (sin agentes aparte), con pruebas de verdad: el kit simulado en Linux con dobles de
plutil, uname y sw_vers; el puente contra un Hub de mentira y un Freefall MCP de mentira; la cola con dobles en
`.github/mac-ia-local.js`.

## Seguridad (puente, llave y cola)
- La llave del puente: 64 letras hex de openssl, al Llavero por `security -i` (no aparece en la lista de procesos), al
  portapapeles sin mostrarse y el portapapeles se vacía después. El puente la lee del Llavero en cada vuelta y nunca la
  escribe en el registro (hay un check).
- La Mac no abre puertos: la plantilla de launchd no tiene Sockets; solo salidas HTTPS al Hub.
- El Hub compara la llave sin dar pistas por el tiempo (sesLlaveIgual_) y nunca la devuelve (check con dobles).
- El robot solo pide «prueba»; «actuar» solo Juan con su sesión verificada (llavesAdmin_). Nunca «drive».
- Lo que vuelve de la Mac pasa por secretosTexto_ (la función única de la Decisión 081). Se quitó un tachado propio.
- Contraseñas, códigos y tarjetas nunca entran en una tarea (cuatroSecreto_).

## Ronda 1: funciona
- instalar.sh contaba los packs con `plutil raw` sobre la lista; ahora los cuenta uno por uno (seguro en cualquier macOS)
  y avisa si pides un pack que no existe.
- El lector de MCP usaba readline con select: podía quedarse esperando con la respuesta ya en el búfer. Ahora lee con
  os.read y su propio búfer (probado con varias respuestas en un solo envío).
- El candado: se usa conCandado_ (el candado único del Hub), no LockService a mano.

## Ronda 2: casos difíciles
- **Tamaño:** la cola entera en una sola propiedad pasaba el tope de 9 kB con unas pocas salidas. Ahora cada tarea va en
  su propia propiedad (ESC_T_<id>), recortada bajo 8,5 kB, y se borran las que salen (check con dobles de 9 kB).
- **Mac dormida o sin red:** lo pendiente vence a los 30 min; una «prueba» perdida vuelve una vez; una «actuar» perdida
  nunca se repite sola. El puente reintenta la entrega unos 5 min y luego la da por perdida.
- **Tarea vieja:** el sí de Juan vence a los 10 min.
- **Llave revocada:** «llave incorrecta» y el puente espera 10 min (sin martillar al Hub).
- **Dos Macs:** solo una toma cada tarea y solo esa la entrega.
- **Cupo del Hub:** sin tareas no se toma el candado, y el latido va a la caché, no a las Propiedades (cada 20 s).
- **puente.json roto o respuesta rara:** el puente lo anota y espera, en vez de caerse y relanzarse cada 30 s.

## Ronda 3: pulido para Juan
- README con 7 pasos y «Deberías ver» en cada uno; «Abrir igual» solo si macOS lo frena (curl no marca la descarga; la
  huella SHA-256 es la revisión).
- Si Juan ya tiene otra versión de Freefall, el kit pregunta antes de cambiarla.
- Freefall pide permiso para mandar a Anthropic lo que ve: la guía le dice que diga que sí.
- Mensajes de error en español y con el paso siguiente («vuelve a correr el pack 03»).

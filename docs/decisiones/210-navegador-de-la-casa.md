# 210 · El Navegador de la casa: Magnitude en la Mac, pedido desde el chat de Alma, que solo mira
**Estado:** vigente
**Fecha:** 25-dic-2026 · **Quién decidió:** Juan (qué: «Cerebro en casa: Magnitude en una computadora, usado desde Alma App»; la computadora será una Mac) · Claude (técnica: cómo)
**Se apoya en:** la 085 (Kit de la Mac y Puente de escritorio), la 097 (sitio seguro), la 164 (Red de dispositivos), la 188 (Buscador en paralelo) y la 192 (peldaño de la Mac).

## Contexto
Juan quiere un cerebro en casa: Magnitude (un navegador que mira la pantalla con visión, Apache 2.0) en una computadora de la
casa, usado desde la app de Alma. Todavía no hay computadora; será una Mac. La Mac de IA local ya tiene su kit, su puente sin
puertos y su cola de tareas (085), y Ollama con un modelo abierto (192). Faltaba quién abra una página y la mire.

## Decisión
- **Un modo más de la cola del Puente de escritorio**: «navegar». No es otra puerta: la misma cola, la misma llave del puente o
  la Red, el mismo «dos Macs no toman la misma tarea». Lo corre Magnitude, nunca Freefall.
- **Se pide escribiendo en el chat de Alma** (la app o el Hub: el canal «hub»), con la herramienta `navegar_en_casa`. Solo el
  administrador principal; ni la voz, ni WhatsApp, ni un issue público. La respuesta vuelve a ese chat, marcada como datos de la
  web (la envoltura de siempre, `bparGuardado_`). A quién contestar solo lo pone la herramienta, nunca el cuerpo de un pedido.
- **Solo mira**, en dos capas: en el Hub, lo que envía, paga, borra o compra no entra, ni con el sí de Juan (`escRevisar_`); en la
  Mac, el navegador solo deja salir pedidos GET o HEAD a internet público. Nada a la red de la casa (localhost, direcciones
  privadas, nombres .local, ni un nombre que resuelva a una dirección privada). Todo lo que pide Chromium sale por un portero
  local (`portero.mjs`, proxy en 127.0.0.1): ahí se cortan también las redirecciones, los websockets y el DNS rebinding (se conecta
  a la dirección ya revisada), y solo hay puertos 80 y 443. Ninguna pestaña puede ir a file://, chrome:// ni view-source:. Un
  perfil nuevo en cada tarea: sin sesiones. Riesgo aceptado: un enlace o formulario por GET que cambia algo en un sitio público
  (sin sesión, el daño es bajo). El robot de Claude no puede pedir «navegar»: es solo del principal.
- **Dónde empieza**: una dirección https que la regla de sitios (097) no marca como peligrosa; si no hay, un buscador.
- **Modelo que ve, en la Mac**: qwen2.5vl:7b (Apache 2.0) en Ollama, en 127.0.0.1; no paga por uso. Magnitude recomienda un
  modelo más grande; el de 7B es el que cabe en una Mac de 16 GB. Cambiarlo es un dato de `paquetes.json` (pack 91), sin código.
- **Sin telemetría**: Magnitude corre con `telemetry: false`. Todo fijado: `magnitude-core` 0.3.1 y su `package-lock.json`,
  instalado con `npm ci` sin scripts.
- **Si no puede, lo dice**: si Magnitude falla o se pasa de 4 minutos, la Mac lo entrega como «no pudo» y eso llega al chat. Si la
  Mac se apaga a la mitad, no hay aviso aparte (el Hub está en su tope de 5 MB): Alma avisa al pedirlo que a los 10 min sin
  respuesta la Mac no pudo.
- **Apagado de fábrica, sin interruptor aparte**: la herramienta solo aparece con la cola encendida (`ESCRITORIO_ENCENDIDO` = 1) y
  una Mac con el pack 91 (su puente manda la versión con «n») que preguntó en los últimos 2 minutos. Instalar el pack 91 es el sí;
  apagar la cola lo apaga. Un interruptor más no cabía en el tope de 5 MB del Hub.

## Por qué
La cola de la Mac ya resuelve lo difícil (sin puertos, llave propia, una Mac por tarea, vencimientos); sumarle un modo es menos
código y menos que cuidar que una cola nueva. Un navegador que mira llega a páginas que la búsqueda y el Buscador en paralelo no
leen bien (las que se arman con JavaScript o esconden el dato detrás de un clic), y en la Mac no cuesta por uso.

## Lo que no se toca
- Darle al navegador formularios, sesiones, compras, envíos o pagos: abrirlo espera el sí de Juan y otra revisión de seguridad.
- Que la Mac abra un puerto o un túnel: la Mac solo pregunta (085).
- Datos de huéspedes en una tarea: la herramienta lo dice y `cuatroSecreto_` frena contraseñas, códigos y tarjetas.

## Dónde vive
- `apps-script/navegadorcasa.js`: cuándo aparece la herramienta (ncListo_), la dirección de inicio (ncUrl_), el pedido (ncHerr_) y la respuesta al chat (ncCerrar_).
- `apps-script/escritorio.js`: el modo «navegar» de la cola. `apps-script/agente.js`: la herramienta navegar_en_casa.
- `instalar/mac-ia-local/packs/91-magnitude.sh`, `instalar/mac-ia-local/navegador/alma-navegador.mjs`, `instalar/mac-ia-local/navegador/regla.mjs`, `instalar/mac-ia-local/navegador/portero.mjs`, su package.json con lock, y `instalar/mac-ia-local/puente/alma-puente.py`.

## Cómo se cuida
`.github/mac-ia-local.js`, parte 7, con dobles: solo el principal y en su chat, cola apagada, Mac dormida o sin el pack 91 no
encolan, lo que envía o compra no entra ni con el sí, solo https seguro, la respuesta vuelve a su chat (también el «no pudo»), ni el
robot ni el cuerpo de un pedido le ponen destino, la regla de la Mac corta POST, la red de la casa, file: y direcciones con usuario,
y el portero corta la casa por túnel, por http y si el nombre cambia de dirección a medio camino.

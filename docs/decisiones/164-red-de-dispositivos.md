# 164 · Red de dispositivos: solo nuestros equipos, cifrada desde ya, y lista para abrirse por etapas
**Estado:** vigente
**Fecha:** 22-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)
**Se apoya en:** la 085 (Puente de escritorio: la cola que los equipos toman y entregan).

## Contexto
Juan, 22-dic-2026, veredicto de su nota «Red de dispositivos de Alma»:

> «La idea es buena, pero no para abrirla al público todavía. Funciona con computadoras conectadas a la corriente, y casi
> nada con celulares. Conviene empezar con nuestros propios equipos.»
>
> Ajuste: «El tema del cifrado es importante, y sí hagámoslo mientras tanto con nuestros equipos, pero preparemos la
> infraestructura para que podamos hacer un rollout, eventualmente.»

## Decisión
- **Qué es:** la lista de equipos que le prestan trabajo a Alma (`apps-script/reddispositivos.js`). Detrás está la misma
  cola del Puente de escritorio (085): las reglas de las tareas no cambian.
- **Alta con huella:** el equipo crea su llave (64 letras hex, en su Llavero), la manda una sola vez por HTTPS y muestra 6
  letras. Juan lo aprueba desde su sesión escribiendo esas 6 letras (`redDispositivos` op `aprobar`); si no coinciden, no
  entra. Como mucho 3 altas esperando, y vencen a las 24 h.
- **Cifrado desde ya (protocolo v1):** después del alta la llave nunca viaja. Cada mensaje va firmado con HMAC-SHA256
  (versión, sentido, equipo, hora, nonce, operación y contenido) y el contenido va cifrado con un flujo HMAC-SHA256 en
  modo contador, con llaves derivadas aparte para cifrar y para firmar (cifrar y luego firmar). Hora a ±5 min y nonce que
  no se repite. Las respuestas del Hub vuelven selladas igual, con otro sentido. Se eligió HMAC porque Apps Script no trae
  AES ni llaves públicas: con HMAC-SHA256 los dos lados (Apps Script y Python con su biblioteca estándar) hacen lo mismo,
  sin librerías. El número de versión va en cada mensaje: una v2 (por ejemplo, con llaves públicas para el público) entra
  al lado sin romper la v1.
- **Quién trabaja:** solo computadoras y servidores conectados a la corriente. Un celular o una tableta se puede dar de
  alta para verse, pero nunca recibe tareas; una portátil con batería tampoco, hasta que se enchufe.
- **Despliegue por etapas:** propios → equipo → asociados → público. `RED_DISPOSITIVOS_ETAPA` (Ajustes › Diagnóstico; de
  fábrica «propios») abre hasta dónde. «público» está cerrado en el código (`RDIS_PUBLICO_LISTO_ = false`): abrirlo es un
  PR que Juan une, nunca una propiedad.
- **Apagada de fábrica:** `RED_DISPOSITIVOS_ENCENDIDA = 1` la enciende (alta y mensajes). Para que un equipo reciba
  tareas también hace falta `ESCRITORIO_ENCENDIDO = 1` (la cola de la 085); si falta, la respuesta sellada lo dice.
  Una Mac que ya pasó a la Red no vuelve sola al camino viejo: apagar la Red también la deja sin tareas. El camino de siempre con `ESCRITORIO_LLAVE` sigue
  igual; la Mac pasa a la Red cuando corre el pack 04 del kit.

- **Qué no es (todavía):** la IA local en la nube (120) sigue con su llave y su cola. Cuando entre, entra como un equipo
  de tipo «servidor» en la etapa «propios», no como una tercera vía.
- **Antes de abrir «equipo» o «asociados»** (cada uno, un PR): los nonces y la última hora aceptada por equipo pasan a
  un lugar que no se borre solo (hoy, la caché de Apps Script); la huella crece a 8 letras o más; y la salida de un
  equipo que no es de «propios» llega marcada con su etapa y se trata como dato, nunca como instrucción.
- **Lo que sigue:** la pantalla en la app para aprobar y quitar equipos, con el patrón de **Emparejar el tablero**
  (Kindle): Ajustes → Dispositivos. Hasta entonces el pack 04 queda «más adelante».

## Por qué
- Juan quiere empezar con equipos propios y que el cifrado no espere al público: si se cifra desde el primer equipo, abrir
  la red después es abrir una etapa, no rehacer el protocolo.
- Con computadoras enchufadas la red sirve; con celulares casi no (batería, iOS duerme lo de fondo): mejor que la regla
  esté en el Hub que en la buena memoria de cada equipo.

## Qué se descartó
- Una sola llave compartida para todos (como `ESCRITORIO_LLAVE`): quitar un equipo obligaría a cambiarla en todos.
- Mandar la llave en cada mensaje: si un mensaje se filtra, se filtra la llave.
- Abrir el público con una propiedad: un toque equivocado en Ajustes lo abriría sin revisión.

## Lo que no se toca
- Abrir el etapa «público» (o cambiar `RDIS_PUBLICO_LISTO_`).
- Dejar que un celular o una tableta reciba tareas.
- Mandar el contenido de una tarea sin cifrar por la Red, o volver a mandar la llave después del alta.

## Dónde vive
- `apps-script/reddispositivos.js`: la lista, el alta, el protocolo v1, los etapas y la regla de la corriente.
- `instalar/mac-ia-local/puente/alma_red.py`: el mismo protocolo en el equipo (Python, biblioteca estándar).
- `instalar/mac-ia-local/puente/alma-puente.py` y `instalar/mac-ia-local/packs/04-red.sh`: la Mac pasa a la Red.
- `.github/red-dispositivos.js` (paso en `.github/workflows/estandares.yml`): cruza el cifrado con el cliente de Python y cuida las reglas.

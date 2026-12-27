# Rápido de sentir · la espera se diseña

Principio del design system de Spacio AM (ver `readme.md` → Principios). Viene del video «How apps fake being fast» (@motion_ui_interface) que Juan pasó el 31-oct-2026. Vale para todas las apps (Hub, Alma, Hola, Epi, Grow, Mi, Docs), y sobre todo para la app de Alma.

**La idea:** la persona no mide milisegundos, mide cómo se siente la espera. Una espera bien diseñada se siente instantánea, aunque el servidor tarde lo mismo. Nunca dejamos una pantalla en blanco, un «Cargando…» suelto ni una ruedita sin contexto.

## Las 6 reglas

| # | Regla | Qué es | En Spacio AM |
|---|---|---|---|
| 1 | **El resultado primero** (optimistic UI) | Mostrar el resultado en 0 ms y confirmar con el servidor después. Si falla, se deshace con un aviso claro. | «Ya está», «Ya lo hice» y «Unir» en Pendientes. «Responder» muestra «Listo, se lo pasé» al instante. Un mensaje del chat aparece enviado de una vez. |
| 2 | **La forma antes que el contenido** (skeleton) | Las cajas grises con la forma de lo que viene, en vez de una ruedita. Misma espera, se siente más corta. | Pendientes, Notificaciones y el reporte de llamadas abren con sus tarjetas en gris, no con «Todo al día» antes de tiempo. |
| 3 | **Algo ahí desde el principio** (vista previa) | Una versión mínima (una miniatura borrosa, la foto local) mientras llega la completa. | Las fotos que mandas en el chat se ven de inmediato desde el teléfono. Las fotos de las propiedades cargan primero en baja resolución. |
| 4 | **La barra que termina rápido** (pico-final) | En esperas largas, una barra que arranca lento y termina rápido. Recordamos cómo terminó una espera. | «Armarlo ahora» en el reporte de llamadas y las publicaciones largas (unir, publicar). |
| 5 | **Hecho antes de que lo pidas** (trabajo adelantado) | Empezar el trabajo mientras la persona todavía está llenando o decidiendo. | Alma deja lista la ficha y la conexión de voz cada 9 min, para que al tocar suene el beep enseguida. Hola puede subir el DPI mientras el huésped llena el resto. |
| 6 | **Que se vea el trabajo** (ilusión de trabajo) | Mostrar lo que se está haciendo, con un conteo real, para que la espera valga la pena. | «Leyendo 30 llamadas…», «Revisando 11 conversaciones…», «Buscando en 3 fuentes…». Nunca con números inventados. |

**Al instante: una sola función por truco** (Juan, 24-dic-2026; Decisión 195, docs/decisiones/195-al-instante.md): regla 1, `ALMA.toque` (solo lo que se puede deshacer; en el Hub, `toqueUnaVez_`); regla 3, `SAFotos.fundir` con la copia de 16 px que manda `fotoBorrosaPoner_`; regla 5, lo elegido sube privado mientras escribes y la ✕ lo bota (`ALMA.subidaDescartar`); regla 8, `SACopia`. Una pantalla nueva usa estas; no escribe la suya. Lo cuida `.github/al-instante.js`.

## Cómo aplicarlas
- **Por nivel de espera** (los 3 niveles del reporte de llamadas):
  - Nivel 1 (≤10 s): reglas 1 y 2.
  - Nivel 2 (10–60 s): reglas 2, 3 y 6.
  - Nivel 3 (>60 s): reglas 4 y 6, y la tarea se manda a segundo plano con aviso al terminar.
- **Honestidad:** la regla 1 solo vale donde casi nunca falla y se puede deshacer, y si falla se dice. La regla 6 muestra trabajo real, no números de adorno.
- **Esqueleto listo para usar:** `ds/esqueleto.css` (clase `sa-esq` con líneas, títulos, tarjetas y burbujas). Las otras apps lo cargan desde `https://hub.spacioam.com/ds/esqueleto.css`.
- **Movimiento:** `--ease`, `--d-med` y `--d-slow` (`tokens/motion.css`). El brillo del esqueleto se apaga con `prefers-reduced-motion`.
- **Prohibido:** pantallas en blanco, «Cargando…» sin forma, rueditas sin contexto y estados vacíos («Todo al día», «Sin notificaciones») antes de que lleguen los datos.

## Cargar rápido de verdad (no solo sentirlo)
Viene del segundo video que pasó Juan («app load 10 times faster», 31-oct-2026). Lo que hizo el video tiene 3 ideas buenas. Aquí van con las correcciones para Spacio AM.

| # | Regla | Qué es | El cuidado (lo que el video no dice) |
|---|---|---|---|
| 7 | **Nada en fila** | Lo que la pantalla necesita al abrir se pide junto, no uno detrás de otro ni con esperas fijas (`setTimeout` de arranque). | En Apps Script cada llamada cuesta ~1 s de arranque y hay un límite de ejecuciones a la vez por persona. Mejor **una sola llamada** que traiga todo lo de la pantalla que 20 llamadas en paralelo. |
| 8 | **Lo último que viste, primero** | Se guarda en el teléfono una copia de la pantalla (la «foto») y al abrir se muestra al instante; el servidor la actualiza por detrás en cada apertura. | **Solo lo de la persona y nada sensible:** nada de DPI, documentos, llaves ni datos de huéspedes. Es una copia por persona y por versión (`sa_foto:<app>:<versión>:<correo>`), vence a las 24 h y se borra al cerrar sesión. **Se dice que es la copia** («actualizando…») hasta que llega la fresca, y nada se decide con ella: el servidor valida cada botón. |
| 9 | **No esperar al servidor para saber quién eres** | La sesión firmada que ya está en el teléfono basta para pintar; el servidor la revisa en cada llamada. | Se cierra la sesión solo con un «no autorizado» claro del servidor, **nunca por falta de red**. Sin sesión guardada, a la pantalla de entrar de una vez. |

**Lo que el video hace mal y aquí no:**
- Guarda los datos en `UserDefaults`, que no es un lugar seguro.
- Muestra datos viejos como si fueran de ahora: XP desactualizado, o el inicio visible con la suscripción vencida.
- Cuenta «0 llamadas antes de pintar» como logro. La primera vez no hay foto, así que la regla 2 (esqueleto) sigue haciendo falta.

**Medir:** el tiempo hasta ver la pantalla útil, antes y después, con red lenta (3G) y en frío. Va en la evidencia del PR.

**Ejemplo hecho (27-nov-2026, inicio del Hub):** el cascarón estático pinta encabezado, saludo y la banda «Tu día» antes de React; la banda muestra la **copia de la última vez** atenuada con «actualizando» (o el esqueleto la primera vez) y pide sus datos en una sola llamada (`inicio`) apenas carga. En el teléfono: primer pintado de 2,5 s a ~1 s, la banda de 7,5 s a ~1 s (copia) y 0 px de salto (antes ~640 px). Ver `js/hub-bento.js` y `.github/inicio-instantaneo.js`.

**Ajuste (28-nov-2026):** Juan quiere una sola pantalla en el inicio, el bento de siempre («la otoñal»): la banda «Tu día» se apagó (`HubBento.montarBanda`) y el cascarón dibuja ahora ese bento, con los números de la copia (`SACopia.inicio`, solo números) atenuados. En el teléfono 4G con copia: primer número del bento de ~2,9 s a ~1,1 s; 0 px de salto (también con un nombre que corta en dos líneas: la letra Valky se declara y se precarga antes del cascarón).

**Pantalla de reposo (28-nov-2026):** la banda «Tu día» vuelve solo como reposo del iPad y la computadora. Para no frenar el inicio, `js/hub-bento.js` no va en el HTML: un cargador de 18 líneas lo pide en tiempo ocioso (después de `load`) y solo en pantalla ancha; en el teléfono nunca se baja.

**Pendientes › Pruebas y Mapas (7-dic-2026):** Juan: «debería ya estar de hecho precargado… tal vez los últimos 10 de cada cosa. Y ya después el resto». Las tres capas: la copia de la última vez (`SACopia.pruebas` y `.mapas`: de una prueba, tipo, estado y hora; los títulos, rayas) se pinta al instante; Pruebas y Mapas se piden por detrás al quedar libre el inicio y al abrir Pendientes (`pvPrecargar`, js/sa-nav.js); y el Hub guarda el historial 10 min en caché (lo renueva un cambio del registro o un prototipo nuevo) y la primera llamada trae solo lo de arriba (`{ primeros: 10 }`), el resto al abrir un grupo. Con el Hub simulado a 7 s: tocar Pruebas a los 12 s de abrir la app, de ~8 s a ~0,7 s; en la segunda apertura, la copia a ~0,1 s (antes ~7,4 s).

## Revisión (para cada app, en la ronda de su subdepartamento)
Para cada pantalla, pregúntate:
- ¿Qué ve la persona en el primer momento?
- ¿Qué ve a los 2 s?
- ¿Cómo termina la espera?

Anota qué regla aplica en cada pantalla y arregla primero las de nivel 2 y 3.

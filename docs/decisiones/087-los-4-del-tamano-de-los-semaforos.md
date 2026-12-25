# 087 · Los 4 del tamaño de los semáforos, al lado de la isla
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Después de la Decisión 077, Los 4 medían 22 pt en el iPhone y 28 pt en el iPad, colgaban debajo de la isla con una
palabra de estado cada uno y se dibujaban con su mini universo de partículas y su resplandor. El 17-dic Juan:
«el tamaño de los 4 fantásticos tiene que ser el mismo tamaño que usa Apple para sus botones cuando están minimizados en
las ventanas. Ellos tienen botones para minimizar, para cerrar, el rojo, y uno verde… Ese mismo tamaño… El mismo.» Y el
mismo día: «la barra donde está el island bar se mira borrosa, están como difuminados, están como apagados, no se puede
ver que estén iluminados, están estorbando, deberían de estar justo al lado del island bar. Sobre todo en la versión
móvil, no deberían estar abajo del island bar».

## Decisión
- **El tamaño de los semáforos**: los botones de ventana de Apple en reposo (sin el símbolo que sale al pasar encima) son
  un círculo de 12 pt con 8 pt entre uno y otro (20 pt de centro a centro), en las ventanas de macOS y del iPadOS.
  `AlmaIslaReglas.SEMAFORO = { punto: 12, hueco: 8 }` es la única medida de Los 4 en la fila, la misma en el iPhone y en
  el iPad. Fuente: las guías de Apple (Human Interface Guidelines › Windows) nombran los controles pero no dan números; la
  medida sale del kit de diseño de macOS de Apple (Apple Design Resources) y de cómo AppKit los pone en una ventana
  estándar. Si una versión nueva del sistema la cambia, se cambia aquí y en el check.
- **Al lado de la isla, nunca dentro ni debajo** (segunda corrección de Juan, 17-dic-2026, con una foto de su iPad: «Esto
  se mira fatal… Deberían estar únicamente las 4 esferas… Deben estar siempre a un lado del island bar»): la isla es una
  cosa y Los 4 van pegados a su derecha, afuera de lo negro, con 8 pt de aire y su mismo centro vertical. En reposo la
  forma es la isla misma: no crece para llevarlos.
  Excepción (Decisión 142, [142-o-los-4-o-el-texto.md](142-o-los-4-o-el-texto.md)): mientras la isla muestra el texto de un
  aviso, o una pantalla de la app la tapa, Los 4 no se ven en la fila.
- **La isla plegada mide la barra de estado** («el island bar tiene que ser de la misma altura que… la batería, el Wi-Fi,
  la hora… Ahí en ese espacio debería caber»): la isla simulada (iPad, iPhone con muesca, acostado, en ventana) vive en la
  barra de estado, pegada arriba, con su alto exacto (la zona segura de arriba); sin barra de estado visible, el de la del
  iPad (`BARRA_ESTADO`, 24 pt). No se monta debajo ni empuja la página, salvo sin barra de estado (ahí no hay otro lugar).
  Se agranda solo cuando una función lo pide (avisos, Alma en la isla), como antes. La Dynamic Island del iPhone la pinta
  iOS: Los 4 van a su derecha y, como pasan por la señal y la batería, la app esconde la barra de estado mientras se ven.
- **El dibujo se conserva; nítidos y encendidos**: en la fila cada uno es su dibujo de siempre, el mini universo con la
  chispa (destellos/galaxias con partículas: su resplandor, su nube de partículas que giran y titilan, su núcleo y la
  estrella; `AlmaCuatroColores.chispa`, Decisión 062), escalado para que su nube mida 12 pt. Lo que Juan llamó «borroso,
  difuminado, apagado» se resuelve con nitidez y brillo, no cambiando el dibujo: sin desenfoque, filtro ni vidrio, a su
  escala entera (sin achicarse en reposo) y con opacidad 1 en todo estado, también en reposo y apagados. Siempre en su
  neón: el núcleo y la estrella nunca en su tono hondo, y su borde de partículas solo trabajando. Sobre un fondo claro de
  verdad (lo mide `SATinta` en `fondoFila`, no el tema del aparato), solo sus partículas van en su tono hondo.
- **Segunda corrección de Juan (17-dic-2026, 20:30, en su iPhone)**: ya con el vestido galaxia, «eso está bien», pero
  «aparecen como difuminados o como dos colores, como apagados, me parece extraño, no debería ser así». Lo apagaban tres
  cosas: los apagados (Modo descanso) a opacidad 0,45; el tema claro del aparato ponía su núcleo y sus partículas en su tono
  hondo aunque detrás estuviera el cielo de noche del inicio (dos tonos); y su borde de partículas encendido también en
  reposo. Las tres se quitaron; el dibujo, el tamaño, el lugar y el comportamiento quedan igual.
- **Corrección de Juan (17-dic-2026)**: la primera versión de esta decisión (Hub #1801, alma-app #399) cambió el dibujo por
  un círculo sólido sin partículas. Juan: «Me cambiaste nuevamente me hiciste más grande los 4 fantásticos, que lo agradezco, pero ahora los 4 fantásticos ya no son destellos ni son galaxias como lo habíamos diseñado con partículas, sino que ahora son círculos y no es lo que habíamos pedido. Necesito que por favor no cambies ese tipo de diseño porque no lo pedí en ningún momento. No hicimos ninguno de esos cambios. Lo que cambiamos fue únicamente funcionalidad y visibilidad y comportamiento.»
  Cambiar tamaño, lugar o comportamiento nunca autoriza a cambiar el dibujo: el aspecto de Los 4 solo lo cambia Juan.
- **Cambiado por la Decisión 200** ([200-los-4-sin-circulos-y-a-su-progreso.md](200-los-4-sin-circulos-y-a-su-progreso.md)): la fila va sin aros y tocarla abre el Progreso de cada pedido.
- **Solo las 4 esferas, sin texto** («No me gusta que tenga el texto de libre abajo»). **El estado se lee en el punto**: trabajando se mueve a su manera (pasitos, carrito, picada, péndulo, a la mitad de amplitud) con un aro fino de
  su color; trabado, un aro ámbar quieto; «te toca a ti», el aro durazno que late (también sin aviso). Apagados, su dibujo entero (sin atenuar).
  Las palabras quedan para VoiceOver (la etiqueta de la zona del toque) y para las Sesiones de los 4.
- **Lo que se toca no se achica**: la zona del toque (`fila().toque`) mide 44 pt o más de alto, de la isla a la fila;
  tocarla abre las Sesiones de los 4 o, con Los 4 quietos, la Pregunta de Los 4.
- Con «reducir movimiento», sin movimiento ni latido (los aros quedan quietos).
- **Siempre a la vista, también en el iPhone** (Juan, 17-dic-2026, registro pjmxrq3noq215: «Los 4 siempre están
  disponibles»): la fila se ve en reposo aunque nadie trabaje ni te pida nada, en el iPad y en el iPhone (ahí la app
  esconde la barra de estado mientras se ven). En alma-app es `LosCuatroIslaReglas.mostrarEnReposo` (siempre `true`); en
  el Hub, `S.fila` depende solo de que llegue la vista de Los 4. Tocarlos quietos abre la **Pregunta de Los 4**
  (alma-app `Los4ToqueReglas`); trabajando o esperando a Juan, sus pestañas.

## Por qué
Los semáforos de Apple son la medida que Juan ya conoce y que se reconoce de un vistazo: lo que se tomó de ellos es el
tamaño y el lugar, no su forma. Los 4 siguen siendo sus mini universos de partículas, que es el diseño que Juan eligió
(Decisión 062). Debajo de la isla estorbaban y empujaban la barra; al lado, en la misma línea y en la barra de estado, no
tapan nada.

## Lo que no se toca
- No cambies `SEMAFORO` ni pongas una medida por aparato: el check exige 12 pt y 8 pt exactos.
- No vuelvas a meter la fila dentro de la isla ni a colgarla debajo, ni a ponerle texto, ni a dibujarla con desenfoque u
  opacidad baja estando encendidos.
- No cambies el dibujo de Los 4 (su mini universo con la chispa) por un círculo ni por otra forma: el aspecto solo lo cambia
  Juan. Lo revisan `.github/los4-fila.js` (Hub) y el paso «Probar Los 4 en la isla» de `testflight.yml` (alma-app).
- No bajes la isla plegada de la barra de estado ni le cambies el alto: el check exige el de la barra.
- alma-app (sus islas nativas, `LosCuatroIslaReglas` y `AlmaEnIslaReglas`) toma la isla del iPad de este alto en su PR,
  después de alma-app #391; hasta entonces las muestras del techo (`.github/los4-isla.js`) son las nuevas del Hub.
- La capa (`CAPA.los4`) sigue de la Decisión 077. Al tocar: quietos, la Pregunta de Los 4; si no, las Sesiones de los 4.

## Dónde vive
- `js/alma-isla-reglas.js` (SEMAFORO, BARRA_ESTADO, FILA4, fila, bandaFila; aparato() e isla(): la isla plegada; banda)
- `js/alma-isla.js` (el mini universo a 12 pt, los aros de estado, la zona del toque, la hora escondida con la fila)
- `.github/los4-fila.js` (la revisión: tamaño exacto, al lado y nunca dentro ni debajo, centro vertical ±1 pt, sin texto,
  sin desenfoque ni opacidad baja, el dibujo de partículas, la isla plegada del alto de la barra de estado) · `.github/isla-reglas.js` (paso 10)

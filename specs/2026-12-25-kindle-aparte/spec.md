# Spec: kindle-aparte
**Problema.** El Hub está a 8 KB de su tope y Juan quiere cada función en su propio proyecto. Empezamos por el Kindle.
**Solución.** El Kindle sube a su propio proyecto y el Hub se lo pasa todo. Decisión 207 (docs/decisiones/207-kindle-aparte.md).

1. Como persona con un Kindle, sigo usándolo igual: misma dirección, misma llave, mismas pantallas.
2. Como administrador, puedo volver a como estaba con un ajuste.
3. Como quien construye, no puedo meter más Kindle en el Hub sin que la revisión lo diga.

## Fase 1 · Lo que se midió (main 4f4ea62f)
| Grupo | Archivos | Compactado | Qué es | Dónde queda |
|---|---|---|---|---|
| Kindle | 21 (`archivos` de la frontera) | 250 KB | Pantalla de bloqueo, tablero, Mi tablero, libros, revista, QR, idioma, emparejar | Proyecto Kindle |
| Pantallas del Hub en el Kindle | `kindle.js` | 29 KB | Bandeja, pendientes y reportes de Spacio AM | Hub |
| Compartido con el Tablero de iPad | `kindlemusica.js`, `kindlewidgets.js` | 27 KB | Música, clima, casa, lo de hoy | Hub |
| Lectura de la semana | `lectura.js` | 116 KB | Arma, manda por correo y contesta; dos activadores | Hub |
| Tablero de iPad y computadora | `tablero.js`, `tableroalma.js` | (no es Kindle) | Alma | Hub |

El Tablero de iPad toma del Kindle una sola cosa: la zona horaria (`kpZonaJuan_`). Conviene pasarla a `calendario.js` antes del repo abierto.

**Quién entra desde afuera, y sigue entrando por la dirección del Hub:**
- El Kindle y KOReader, por el Worker de Cloudflare (`kindle/worker/pantalla-puente.js`) → doPost con `kpant=1`.
- El navegador del Kindle (`hub.spacioam.com/kindle`) → doPost y doGet con `kt` (`kindle.js`, se queda).
- El celular que configura un Kindle de familia (`alma/kindle-bienvenida.html`) → doPost `kindleBienvenida`, con boleto.
- Ajustes de Alma (`alma/kindle.html`) y el robot (`kindle_*`) → el router del Hub, con sesión o llave.
- Cada minuto, `procesarCola` mira las notas de Mi tablero.

**Qué usa de Google:** Propiedades, caché, calendario, hojas, Drive, internet y el permiso de la cuenta. Ninguno es nuevo para el Hub.
Activadores: ninguno en los 21 archivos. **Datos:** todos se quedan donde están; no se copia ni se borra nada.

## Formas miradas
| Forma | A favor | En contra |
|---|---|---|
| **A. Biblioteca, repartida al publicar (elegida)** | Nada cambia afuera, los datos no se mueven, vuelta atrás de un ajuste | No se sabe si alivia la carga además del tope: se mide |
| B. Otro servidor, como el Hub chico de la voz | Carga aparte de verdad | 55 cosas por internet, mudar Propiedades de Kindles vivos, permisos nuevos |
| C. Solo sacar el dibujo a otro servidor | Chico | Baja menos y suma 1 a 3 s por pantalla |

El destino de repo abierto no necesita B: la frontera ya dice qué tiene que dar quien lo instale.

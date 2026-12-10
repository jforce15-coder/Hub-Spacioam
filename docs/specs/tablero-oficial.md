# Spec · El Tablero oficial (iPad, computadora y teléfono)

> Estado (5-dic-2026): **T1 y T2 construidos en el iPad y la computadora** (Juan aprobó el diseño: «Así está perfecto»,
> 5-dic-2026, prototipo v9). El teléfono sigue con el tablero de hoy hasta su PR (P3 = B, ya decidido). El prototipo es la prueba
> [pr:pjmx8u88lr943](https://hub.spacioam.com/alma/inicio.html?prueba=pr:pjmx8u88lr943) (Alma › Pruebas, versión 5 del
> «Tablero para iPad»). Registro de proyectos: **pjmx8u88lr943**, el único proyecto de este tablero (los otros cinco
> que hablaban de lo mismo quedaron absorbidos, sección 9). Desde hoy no se hacen más cambios de diseño sobre el bento
> que está instalado (`js/alma-bento.js`).

Pedido de Juan (5-dic-2026): «La prueba del tablero dormido del iPad, la que tiene el URL con terminación 943, ese es el
tablero que vamos a implementar en el iPad. […] no quisiera modificación sobre modificación. El tablero de esa prueba va a
ser el oficial, y el diseño que decidamos ahí se va a aplicar también a la versión móvil. La versión móvil tiene que tener
exactamente las mismas opciones que el iPad, solo que adaptada.»

## 1. Problema
Hoy hay tres «tableros» en la app de Alma que se pisan: el **Bento vivo** alrededor de la roca en el iPad (#810), el
**Tablero del teléfono** en 2 columnas (#1283) y el botón **Tablero** que vuelve a meter el bento (#1357). Cada sesión
le cambió algo a uno de ellos y Juan recibió modificación sobre modificación. Mientras tanto, el tablero que Juan sí
quiere (el de la prueba 943: menú del Kindle a la izquierda, los bloques de antes y los nuevos, la ventana del GIF, el
modo dormido) solo existe como prototipo.

## 2. Solución
Un solo **Tablero**, el de la prueba 943, construido en `js/alma-tablero.js` (`AlmaTablero`) y cargado por
`alma/inicio.html`. El iPad (y la computadora) lo muestran como en el prototipo; el teléfono tiene **exactamente las
mismas opciones**, acomodadas a 390 px. Los datos salen de lo que el Hub ya manda (Pendientes, Notificaciones, las
áreas con la vida personal, la música, el catálogo de GIF) y de una sola acción nueva, `tablero` (`apps-script/tableroalma.js`),
que junta en UNA llamada lo que hoy solo ve el Kindle (clima, Hoy en Spacio, Casa, Nuestro ritmo, la obra del día).
El bento vivo del reposo y el Tablero del teléfono se borran en el mismo cambio que pone el Tablero (T1): nunca hay dos
tableros vivos ni un interruptor entre ellos.

**Motion Insignia (Juan, 10-dic-2026; Decisión 029):** la Gota del Tablero del teléfono es su primera forma; en el iPad la
píldora baja como gota por el menú de la izquierda (`SAMov.insignia`) y en los dos la pantalla nueva entra de lado (`SAMov.pantalla`).

## 3. Árbol de decisiones

### Tinta (ya decidido)
| Rama | Decisión | De dónde |
|---|---|---|
| Qué tablero | El de la prueba 943 es el oficial en el iPad; el teléfono, el mismo con las mismas opciones, adaptado | Juan, 5-dic-2026 |
| La roca | Siempre visible: botón roca en toda pantalla, nada encima; nunca sale de la pantalla | Juan, 4-dic-2026 (`.github/roca-siempre.js`) |
| Botón del Tablero | Redondo, del lado donde se despliega su menú; al abrir se funde con el menú y la roca baja a la parte de abajo del tablero | Juan, 4-dic-2026 (pjmx8vyl24527) |
| La roca al viajar | Nunca cambia de tamaño mientras se mueve: se achica en su lugar y luego viaja; al cerrar, sube chica y crece en su lugar | prototipo v5 |
| Ritmo de Alma y materiales | La física de los botones (`js/alma-fisica.js`): **sólido** y **vidrio**; el **Vidrio líquido** (`--san-vidrio-*`) | Juan, 4-dic-2026 |
| Bloques | Los de antes vuelven (Imagen del día, Avisos, Agenda, Tus áreas, Necesita tu sí, botones de los lados) junto a los del Kindle; «Para hoy» y Agenda son uno («Agenda», con la prioridad de hoy abajo); la frase del día va en Familia | prototipo v5, Juan 4-dic-2026 |
| Dormido | 1 min: una escena de la roca · 2 min: el Tablero solo, con menos luz, y se queda · el arte solo de noche (23:00 a 6:00) y es opcional · un toque despierta | prototipo v5 (tiempos propuestos, aprobados con la prueba) |
| Estilo | Automático: de día vidrio claro (B), de la puesta al amanecer vidrio oscuro (A), con fundido lento; C (el diseño del Kindle) es el ahorro de batería | Juan, 4-dic-2026 |
| La broma | El bloque más grande (nunca la foto) se vuelve GIF unos segundos y vuelve con un fundido; uno a la vez | prototipo v5, **GIF de la broma** |
| Avisos en el inicio | Viven dentro de Pendientes (#1277, unido el 4-dic a las 19:43 UTC, después del prototipo v5, que aún traía un botón «Avisos» aparte). En el Tablero, el bloque **Avisos** sigue y abre Pendientes › Avisos | decisión más nueva gana |
| Dónde se prueba | Todo prototipo en Alma › Pruebas | Juan, 4-dic-2026 |
| Acomodo (P1) | **A · Mezcla, ajustada**: Valencia ocupa los dos bloques de arriba (4 columnas); Guatemala y el clima van dentro, al lado, como secundarios (línea fina, más chicos, un poco más tenues), como en el Kindle. B y C quedan igual. A es el de fábrica | Juan, 5-dic-2026 (prototipo v9) |
| Las horas | Toda hora que se ve va en **12 horas**. Los relojes de paletas: 4 cifras con cero adelante («05:30») y la palabra del momento (madrugada antes de las 6, mañana antes de las 12, tarde antes de las 19, noche). En texto: «5:30 p. m.». Una sola función para todas las pantallas: `SAHora` (`js/sa-hora.js`) | Juan, 5-dic-2026 |
| La computadora | El mismo Tablero que el iPad, con las mismas opciones, en toda pantalla de 900 × 600 o más (la misma regla del iPad); la tecla T lo abre y lo cierra | Juan, 5-dic-2026 |
| El teléfono (P3) | **B · la barra abajo**: el botón redondo se estira de lado y se vuelve una barra donde llega el pulgar; la roca chica se queda en la esquina y los iconos se deslizan de lado (prototipo `tablero-telefono-v1`). Va en el mismo PR que T1 y T2 (6-dic-2026): el teléfono deja el tablero de antes en ese mismo cambio | Juan, 5-dic-2026 |
| La barra del teléfono | Carrusel con lente: lo que queda en el primer lugar dice su nombre en la **Gota del Tablero** (docs/GLOSARIO.md); al deslizar aparecen los nombres y se esconden los que pasaron, con movimiento de gelatina; soltar elige | Juan, 10-dic-2026 |

### Niebla (preguntas para Juan, una a la vez, la más urgente primero)
1. ~~¿Cómo se acomoda el tablero?~~ **Decidida** (A ajustada, ver Tinta).
2. **¿Cuándo se queda despierta la pantalla con el tablero dormido?** A · Solo con el cargador puesto, en el iPad y en el
   teléfono, como el Kindle (sin cargador, el bloqueo normal del aparato la apaga) · B · Siempre. **Recomiendo A**: con
   B, un iPad sin cargador se descarga en horas. *Bloquea solo T11.*
3. ~~¿Cómo se ve el Tablero en el teléfono?~~ **Decidida** (B · la barra abajo, ver Tinta).

### Niebla que es de otros proyectos (no se pregunta aquí)
- **El Tablero durante una llamada** (qué pasa con los bloques cuando Alma habla de una reserva): lo decide «Tablero que se
  llena mientras conversamos» (Hub #1299, pjmx9oxjd2661, espera A · B · C de Juan). Hasta entonces, en una llamada sigue lo
  de hoy: la tarjeta de la llamada, el **Tablero bento** y el **Tablero de datos**.
- **Loops del tema en vez de GIF** (pjmx9oqrrj449): si Juan lo elige, cambia lo que se ve dentro de la ventana del GIF,
  no el Tablero.
- **La Pantalla de reposo del Hub** (`index.html`, la **Banda «Tu día»**): es otra página (el Hub, no la app de Alma) y
  no se toca. Va «En cola»: preguntar después si también se vuelve el tablero dormido.

## 4. Inventario: el contrato del iPad y el teléfono
Cada fila es una opción del prototipo. El teléfono tiene **todas**, adaptadas a 390 px (la columna «Teléfono» dice cómo;
lo que depende de la pregunta 3 dice «según P3»). «Datos»: **existe** = el Hub ya lo manda a la app; **falta** = hoy
solo lo ve el Kindle o no existe, y lo trae el ticket indicado. Son **76 opciones** (1 a 76).

### A. El inicio de Alma (antes de abrir el Tablero)
| # | Opción | iPad (y computadora) | Teléfono (390 px) | Datos | Ticket |
|---|---|---|---|---|---|
| 1 | La roca al centro, con sus ojos (dos píldoras gris cálido) | al centro | al centro, como hoy | existe (`js/sa-nav.js`) | T1 |
| 2 | La hora de Valencia y la fecha arriba; se apartan mientras asoma el GIF | arriba al centro | arriba, en una línea | existe (en el aparato) | T1 |
| 3 | Botón **Tablero** redondo y grande, a media altura, del lado donde se abre el menú | a la izquierda, en la zona del pulgar | redondo, abajo a la izquierda, en la zona del pulgar | — | T1 |
| 4 | **Pendientes** a la derecha, con su número (suma lo que espera y los avisos nuevos) | a la derecha | en la barra de abajo, como hoy | existe (`inicio`: pend + noti) | T1 |
| 4b | **Barra del inicio** (Hub #1513, Juan 10-dic-2026): en medio, la franja de apps con scroll de lado (Traducción y Navegación primero; luego Música, Finanzas y las demás) | no cambia | entre el Tablero y el Centro de mando (redondo, 60 px) | — | T1 |
| 5 | Botones de los lados: Carpeta, Navegador y Compañero a la izquierda; Modo calle y Conferencia a la derecha, a la altura de la roca | en sus rieles de vidrio | en sus rieles, como hoy | existe (#788) | T1 |
| 6 | Los botones del inicio tienen la física de los bloques: la roca los empuja y vuelven | sí | sí | existe (`js/alma-fisica.js`) | T1 |

### B. Abrir y cerrar el Tablero
| # | Opción | iPad | Teléfono | Datos | Ticket |
|---|---|---|---|---|---|
| 7 | Al tocar Tablero, el botón redondo se estira y se vuelve el menú (un solo movimiento con resortes) | se vuelve el menú de la izquierda | se vuelve el menú según P3 | — | T1 |
| 8 | Los bloques entran con su gravedad: caen, rebotan, los números cuentan y las barras crecen | sí | sí, de arriba abajo | — | T1 |
| 9 | La roca se achica en su lugar y baja levitando a su lugar abajo del menú; nunca cambia de tamaño al viajar ni sale de la pantalla | abajo del menú | abajo, en la esquina del menú | — | T1 |
| 10 | La roca chica sigue siendo la roca: tocarla es hablar con Alma | sí | sí | existe | T1 |
| 11 | Botón «‹ Alma» arriba del menú: cierra el Tablero y todo vuelve al revés | arriba del menú | arriba del menú (según P3) | — | T1 |
| 12 | Tecla **T** abre y cierra el Tablero | en la computadora | no aplica (sin teclado) | — | T1 |

### C. El menú (el del Kindle)
| # | Opción | iPad | Teléfono | Datos | Ticket |
|---|---|---|---|---|---|
| 13 | Inicio (el Inicio del tablero, sección D) | icono y nombre | icono (nombre al tocar) | ver D | T1 |
| 14 | Libros | icono y nombre | icono | falta: la biblioteca es del Kindle | T12 |
| 15 | Spacio (sección E) | sí | sí | ver E | T3 |
| 16 | Casa (sección F) | sí | sí | ver F | T6 |
| 17 | Música (sección G) | sí | sí | ver G | T5 |
| 18 | Lectura | sí | sí | existe a medias (`lectura.js`, la **Lectura de la semana**) | T12 |
| 19 | Familia | sí | sí | existe a medias (Nuestro ritmo y The Gentle Stoic Parent) | T12 |
| 20 | Enfoque (la **Prioridad de hoy**) | sí | sí | falta (hoy vive solo en el Kindle) | T4, T12 |
| 21 | Ciudades (la hora, el clima, el amanecer y el anochecer de Valencia y Guatemala) | sí | sí | falta (`kpClima_` solo del Kindle) | T2, T12 |
| 22 | Ajustes del Tablero | sí | sí | — | T10, T12 |
| 23 | La opción en la que estás va marcada; cada icono flota con su pieza | sí | sí | — | T1 |

### D. Los bloques del Inicio del tablero
| # | Opción | iPad | Teléfono | Datos | Ticket |
|---|---|---|---|---|---|
| 24 | **Valencia**: la hora en paletas que giran, con la fecha | ancho de 2 | a lo ancho, arriba | existe (en el aparato) | T1 |
| 25 | **Guatemala**: la hora en paletas chicas, el momento del día (madrugada, mañana, tarde, noche) | ancho de 2 | a lo ancho o en 1 columna | existe (en el aparato) | T2 |
| 26 | …y el clima: icono del cielo, grados que cuentan, cielo, máxima y mínima | dentro de Guatemala | dentro de Guatemala | falta (`kpClima_`) | T2 |
| 27 | **Familia**: «Nuestro ritmo» (hora, actividad y «sigue» en lo de ahora) | sí | sí | falta (`kpRitmo_`, solo del Kindle) | T4 |
| 28 | …y la frase del día (se ve cuando el bloque es alto) | sí | sí | existe (`vidahoy.js`) | T4 |
| 29 | **Agenda**: lo próximo en grande (hora, título, «en 45 min») y lo que sigue hoy | sí | sí | existe (`vida.agenda`; solo título y hora, sin lugar) | T1 |
| 30 | …y «Prioridad de hoy · elegir ›» abajo | sí | sí | falta (hoy vive solo en el Kindle) | T4 |
| 31 | **Necesita tu sí**: lo que espera tu respuesta, con «Sí» y «Ver» y el contador («3 esperan», «todo al día») | sí | sí | existe (`pendientes`) | T1 |
| 32 | **Avisos**: lo nuevo con su hora y «3 nuevos» | sí | sí | existe (`notificaciones`) | T1 |
| 33 | **Tus áreas**: las 6 esferas con su color y cuántos proyectos tiene cada una | sí | sí (2 columnas de 3) | existe (`areas`) | T1 |
| 34 | **Sonando**: el disco que gira, la canción, el artista, dónde, la barra y ⏯ ⏭ que actúan ahí mismo | sí | sí | existe (`musica_estado`, `musica_control`) | T5 |
| 35 | **Casa**: cuántas cosas prendidas y dos interruptores | sí | sí | falta (`kpCasaInicio_`, `kmCasa_`) | T6 |
| 36 | **Hoy en Spacio**: llegadas, salidas y limpiezas, con números que cuentan | sí | sí | falta (`kpSpacioHoy_`) | T3 |
| 37 | **Imagen del día**: una obra bonita con su nombre sobre un velo (nunca letras directo sobre la foto) | grande (en A, arriba a la derecha) | a lo ancho, primera o según acomodo | falta (la obra del día en color) | T9 |
| 38 | Cada bloque se toca y lleva a su pantalla (Valencia y Guatemala → Ciudades; Agenda → Enfoque; Sonando → Música; Casa → Casa; Hoy en Spacio → Spacio; Necesita tu sí y Avisos → Pendientes; Tus áreas → las áreas; Familia → Familia) | sí | sí | — | T1 a T6 |
| 39 | Sin un dato, el bloque dice en una línea qué falta (nunca un cuadro vacío) | sí | sí | — | T1 |
| 40 | Los datos de ejemplo no existen: sin conexión se pinta la **Copia de la última vez** | sí | sí | existe (`inicio` con huella) | T1 |

### E. La pantalla Spacio
| # | Opción | iPad | Teléfono | Datos | Ticket |
|---|---|---|---|---|---|
| 41 | Cuatro fichas de color: Llegadas, Salidas, Limpiezas y Ocupados («17 de 21») | en fila | 2 × 2 | falta (`kpSpacioHoy_` + ocupados de hoy) | T3 |
| 42 | El anillo del mes: el % de ocupación | sí | sí | falta (no hay cálculo de ocupación del mes) | T3 |
| 43 | Ocupación de los próximos 14 días: una barra por noche, «Hoy» primero | sí | se desliza de lado | falta | T3 |
| 44 | Movimientos de hoy: hora, apartamento, tipo (Limpieza, Salida, Llegada) y nota corta | tabla | lista | falta (`kmSpacio_`; nunca el nombre del huésped) | T3 |

### F. La pantalla Casa
| # | Opción | iPad | Teléfono | Datos | Ticket |
|---|---|---|---|---|---|
| 45 | La luz grande con su regulador (deslizar para el brillo) y los cuartos (Sala, Cuarto, Cocina) | sí | sí | falta (dispositivos regulables de `casadispositivos.js`) | T6 |
| 46 | Temperatura: el anillo con − y + | sí | sí | falta (solo si hay un aparato que la cambie; si no, el bloque dice qué falta) | T6 |
| 47 | Escenas: «Llegar a casa», «Buenas noches» | sí | sí | existe (`casaComando`, la hoja CASA) | T6 |
| 48 | Aparatos: interruptores con su estado | sí | sí (2 columnas) | falta (`kmCasa_`) | T6 |

### G. La pantalla Música
| # | Opción | iPad | Teléfono | Datos | Ticket |
|---|---|---|---|---|---|
| 49 | La canción en grande: disco, título, artista · álbum, las ondas, la barra y ⏮ ⏯ ⏭ | sí | sí | existe (`musica_estado`, `musica_control`) | T5 |
| 50 | Dónde suena (Sala, Cuarto, con su volumen) y pasarla a otro lado | sí | sí | existe (`transfer`); el volumen, falta | T5 |
| 51 | «Sigue»: la próxima canción | sí | sí | falta (la cola de Spotify) | T5 |

### H. El acomodo y el orden de los bloques
| # | Opción | iPad | Teléfono | Datos | Ticket |
|---|---|---|---|---|---|
| 52 | Acomodo **A · Mezcla, ajustada** (de fábrica; Valencia arriba en 4 columnas con Guatemala y el clima dentro) | una rejilla de 6 columnas | 2 columnas en el mismo orden (lo corto en 1, lo largo en las 2) | — | T1 |
| 53 | Acomodo **B · Dos pisos**, con la Imagen del día de fondo y su nombre entre los pisos | dos pisos (se elige en Ajustes del Tablero) | dos tramos uno debajo del otro, el nombre de la imagen entre ellos | — | T1 |
| 54 | Acomodo **C · Páginas**, con puntitos abajo; se pasan deslizando de lado | 2 páginas (se elige en Ajustes del Tablero) | 2 páginas | — | T1 (pasar solas dormido: T11) |
| 55 | Mover un bloque: mantenerlo apretado medio segundo y arrastrarlo; los demás se apartan con resorte y nunca queda uno encima de otro | sí (en B dentro de su piso, en C dentro de su página) | sí, igual | — | T7 |
| 56 | El orden se guarda para cada acomodo | en este iPad | en este teléfono | guardado en el aparato | T7 |
| 57 | Volver al orden de fábrica: los bloques se elevan uno tras otro, viajan despacio y se posan | lo hace el dormido | igual | — | T7 |

### I. La ventana del GIF y la broma
| # | Opción | iPad | Teléfono | Datos | Ticket |
|---|---|---|---|---|---|
| 58 | Ventana del GIF: vidrio gris oscuro, siempre arriba de la roca y la sigue (en el inicio, arriba de la roca del centro; en el Tablero, arriba y al lado de la roca chica) | sí | sí, arriba de la roca de la esquina | existe (catálogo `gifTemas`, `apps-script/gif.js`) | T8 |
| 59 | Asoma unos 9 s cada 75 s despierto, con un GIF de cine o series del tema de lo que se habla; nunca un emoji | sí | sí | existe (**Ritmo del GIF**) | T8 |
| 60 | La broma: el bloque más grande (nunca la foto) se vuelve GIF unos segundos y vuelve con un fundido; uno a la vez | sí | sí | existe (`mostrar_gif`, `js/alma-gif.js`) | T8 |

### J. El tablero dormido y el arte
| # | Opción | iPad | Teléfono | Datos | Ticket |
|---|---|---|---|---|---|
| 61 | 1 min sin tocar, en el inicio: una escena corta de la roca (los botones se apartan y vuelven) | sí | sí | — | T11 |
| 62 | 2 min: el Tablero se abre solo, en el Inicio del tablero, con menos luz, y se queda | sí | sí | — | T11 |
| 63 | Si ya estaba en el Tablero: lo primero, los bloques vuelven a su orden de fábrica | sí | sí | — | T11 |
| 64 | Dormido, el GIF asoma cada 50 s; en C las páginas pasan solas cada 30 s | sí | sí | — | T11 |
| 65 | Arte de noche (de 23:00 a 6:00, a los 10 min): una obra a pantalla completa con su pie (título · artista · año); otra cada 2 min | sí | sí, la obra a lo alto | falta (la obra en color, ver 37) | T11 |
| 66 | Ajuste «Arte de noche: sí / no» (sí de fábrica); con no, el Tablero se queda toda la noche con poca luz | en Ajustes del Tablero | igual | guardado en el aparato | T11 |
| 67 | Un toque despierta y ese toque no aprieta nada; en el Tablero o el arte vuelve al Tablero con su luz; en el inicio se queda en el inicio | sí | sí | — | T11 |
| 68 | La pantalla no se apaga mientras el tablero duerme (según P2: solo con el cargador puesto) | la app de iPad | la app de iPhone | falta (`isIdleTimerDisabled` y el cargador por el puente, alma-app) | T11 |

### K. El estilo
| # | Opción | iPad | Teléfono | Datos | Ticket |
|---|---|---|---|---|---|
| 69 | Automático (de fábrica): de día vidrio claro (B), de la puesta de sol al amanecer vidrio oscuro (A), con un fundido lento, por la hora del sol en Valencia | sí | sí | existe (la fórmula de `js/alma-fondo.js`) | T1 |
| 70 | La foto del atardecer de Alma de fondo, 20 min antes y después de la puesta | sí | sí | existe (el atardecer de Alma) | T1 |
| 71 | Ajuste **Estilo**: Automático · Solo A (vidrio oscuro) · Solo B (vidrio claro) · Solo C (ahorro, el diseño del Kindle) | en Ajustes del Tablero | igual | guardado en el aparato | T10 |

### L. La batería
| # | Opción | iPad | Teléfono | Datos | Ticket |
|---|---|---|---|---|---|
| 72 | Batería baja: el tablero pasa a C, baja el brillo, apaga el vidrio, el movimiento y los GIF, y la hora se renueva cada minuto; arriba a la derecha, la píldora de la batería | sí | sí | falta (la app manda el nivel, si carga y el modo de bajo consumo por el puente; el brillo lo baja la app) | T10 |
| 73 | Cargando: vuelve a lo automático, con su entrada y su gravedad | sí | sí | falta (igual que 72) | T10 |

### M. El movimiento de los bloques
| # | Opción | iPad | Teléfono | Datos | Ticket |
|---|---|---|---|---|---|
| 74 | Flotar y Peso: cada bloque y cada pieza flota muy poco, a su ritmo; al tocarlo se hunde un poco y rebota | sí | sí | existe (`js/alma-fisica.js`) | T7 |
| 75 | Levitar: mantenerlo apretado lo eleva y su sombra crece; al soltarlo cae y rebota (la roca no: su lugar es fijo) | sí | sí | existe (`js/alma-fisica.js`) | T7 |
| 76 | Reposo y «Reducir movimiento»: dormido flota más tranquilo; con «Reducir movimiento» del aparato, todo quieto | sí | sí | — | T7 |

### Solo del banco de prueba (no van a la app)
Recorrido de ejemplo, «Ver la entrada del Tablero», «Cerrar el tablero», «Lento ×4», «Voz: sí», «Acercar», el «Mapa del
pulgar», iPad / Escritorio, «Tocar el botón Tablero», los atajos de Casa y Música («Baja la luz», «Sube el aire», «Pausa la
música», «Cambia el minuto», «Toca a Alma»), «Mover un bloque», «Desordenar», «Volver al orden de fábrica ya», «Reloj rápido
×20», «Dormir ya», los «Ir a…», «Poner la hora: 23:30», Mañana / Tarde / Atardecer / Noche, «Batería baja (simular)»,
«Cargando», «Sin GIF», «Todo quieto», «Entrada con gravedad», «Reposo», la línea roja de errores, «Qué es y cómo probar»,
Comenta y Elegir. Los GIF dibujados (taza, olas, confeti) y las 3 obras de ejemplo son de mentira.

## 5. Historias de usuario
**En el iPad (y la computadora)**
1. Como administrador, en el iPad veo el inicio de Alma con la roca al centro, el botón Tablero redondo a la izquierda,
   donde llega el pulgar, Pendientes a la derecha y los botones de los lados a la altura de la roca.
2. Como administrador, en el iPad toco Tablero y el botón se vuelve el menú, los bloques caen en su lugar y la roca baja
   chica abajo del menú; «‹ Alma» (o la tecla T en la computadora) lo cierra al revés.
3. Como administrador, en el iPad veo en el Inicio del tablero los 11 bloques con datos reales y cada uno me lleva a su
   pantalla.
4. Como administrador, en el iPad respondo «Sí» a lo que espera mi sí sin salir del Tablero, y «Ver» me abre Pendientes.
5. Como administrador, en el iPad veo Spacio (fichas, el mes, los 14 días, los movimientos de hoy), Casa (luces, aparatos,
   escenas) y Música (lo que suena, dónde, lo que sigue) y los manejo ahí mismo.
6. Como administrador, en el iPad muevo un bloque manteniéndolo apretado y el orden se queda.
7. Como administrador, en el iPad veo asomar la ventana del GIF arriba de la roca de vez en cuando, y una broma de Alma
   vuelve GIF un bloque unos segundos.
8. Como administrador, en el iPad que nadie toca veo una escena de la roca al minuto y el Tablero con menos luz a los 2 min;
   de noche, el arte; un toque lo despierta sin apretar nada.
9. Como administrador, en el iPad con poca batería el Tablero pasa solo al diseño del Kindle y se queda quieto; al cargar,
   vuelve.
10. Como administrador, en el iPad elijo en Ajustes del Tablero el acomodo (A, B o C), el estilo y si quiero el arte de noche.

**En la computadora** (el mismo Tablero que el iPad, en toda pantalla de 900 × 600 o más)
16. Como administrador, en la computadora veo el inicio de Alma como en el iPad: la roca al centro, la hora de Valencia en
    12 horas arriba, el botón Tablero redondo a la izquierda y Pendientes a la derecha.
17. Como administrador, en la computadora abro el Tablero con el botón redondo o con la tecla T, y lo cierro igual o con
    «‹ Alma»; la roca baja chica abajo del menú y vuelve al cerrar.
18. Como administrador, en la computadora veo los mismos bloques, el mismo menú y los mismos acomodos (A, B y C) que en el
    iPad, con los mismos datos.
19. Como administrador, en la computadora veo toda hora en 12 horas: las paletas con «05:30» y la palabra del momento, y
    los textos como «5:30 p. m.».

**En el teléfono** (las mismas opciones, adaptadas, con P3 = B; desde T1, en el mismo PR)
11. Como administrador, en el teléfono toco el botón Tablero redondo de abajo a la izquierda y se estira de lado hasta
    volverse una barra abajo, donde llega el pulgar, con la roca chica en la esquina y los iconos que se deslizan de lado.
12. Como administrador, en el teléfono veo los mismos 11 bloques que el iPad, en el mismo orden, en 2 columnas, y cada uno
    me lleva a la misma pantalla.
13. Como administrador, en el teléfono tengo Spacio, Casa, Música y las demás opciones del menú con lo mismo que en el iPad.
14. Como administrador, en el teléfono muevo bloques, veo la ventana del GIF y la broma, y el estilo y la batería se
    comportan igual que en el iPad.
15. Como administrador, en el teléfono acostado con el cargador puesto, el Tablero duerme igual que en el iPad (según P2).

## 6. Qué se reemplaza del bento actual y cómo se migra
**Se reemplaza (se borra en T1, en el mismo cambio que pone el Tablero):**
- El reposo del **Bento vivo** alrededor de la roca en el iPad y la computadora (`piezasReposo`, `piezasTablero`,
  `mostrar` y el letrero «● Tablero» de `js/alma-bento.js`): el inicio del iPad queda como el del prototipo.
- El **Tablero del teléfono** (`AlmaBento.movil`, `movilAbierto`, `movilAcomodo`, las clases `.bvm` y `html.tbm-on`):
  se borra en el mismo PR (P3 = B); el teléfono abre el Tablero oficial con la barra abajo.
- La tarjeta que asoma (`#tb-asoma`) y las maneras A y C del botón: se borran. El botón del Tablero (`#tb-b-tablero`) se
  vuelve el redondo (opción 3): abajo a la izquierda en el teléfono, a la izquierda a media altura en el iPad y la
  computadora. Pendientes se queda en su lugar de hoy (a la derecha).
- La revisión `.github/tablero-movil.js`: la reemplaza `.github/tablero.js` (T1), que revisa el contrato de este spec.

**Se conserva (el Tablero lo usa tal cual):**
- Los datos: la acción `inicio` (Pendientes, Notificaciones y las áreas con la vida personal, con su caché y su huella),
  `musica_estado` y `musica_control`, `casaComando`, el catálogo de GIF (`gifTemas`) y la broma (`mostrar_gif`).
- La ventana del GIF y su **Ritmo del GIF**: el código sale de `js/alma-bento.js` hacia `js/alma-tablero.js` (T8), sin
  copias.
- El **Vidrio líquido**, la física de los botones (`js/alma-fisica.js`, sus materiales), la roca siempre visible, el
  atardecer de Alma, **Todo por temas** (Pendientes v2).
- Lo de la llamada: la tarjeta de la llamada, el **Tablero bento**, el **Tablero de datos** y el bento vivo **con tema**
  (las tarjetas que cambian cuando Alma habla de algo) hasta que #1299 decida; T13 lo cierra.
- Nada cambia en las hojas: el Tablero no guarda nada nuevo en ellas salvo la Prioridad de hoy (T4).

**Cómo se migra:**
1. T1 se hace de un golpe: el botón abre el Tablero nuevo en los dos aparatos y en el mismo commit se borra lo de arriba.
   Ni dos tableros vivos ni un interruptor para volver.
2. Lo guardado en el teléfono: el orden de los bloques usa una clave nueva (`alma_tablero_orden_<acomodo>`); las claves
   viejas del bento que ya no se usan se borran al abrir (las del catálogo de GIF se quedan).
3. Los bloques que todavía no tienen datos (clima, Familia de Nuestro ritmo, Casa, Hoy en Spacio, la obra del día) salen
   desde T1 con su línea de «qué falta» y se llenan ticket por ticket: nunca un dato de ejemplo en la app.
4. Todos los tickets van en una sola rama y un PR (CLAUDE.md §5), un commit por ticket, cada uno con su banco de prueba.

## 7. Tickets (rebanadas verticales, en este orden)
Cada ticket toca pantalla (`js/alma-tablero.js`, `alma/inicio.html`) + Apps Script (`apps-script/tableroalma.js`, la acción
de sesión `tablero`, solo administradores) + hoja si aplica, se prueba solo y siempre **en el iPad y el teléfono a la vez**.
Sus números de opción son los de la sección 4.

| Orden | Ticket | Opciones | Espera |
|---|---|---|---|
| 0 | T0 · El Tablero en el teléfono: prototipo en Pruebas | (3, 7, 9, 11, 13–23, 52 en 390 px) | — |
| 1 | T1 · El armazón: botón redondo ↔ menú, la roca abajo y los bloques que ya tienen datos | 1–13, 23, 24, 29, 31–33, 38–40, 52–54, 69, 70 | — (iPad, computadora y teléfono, P3 = B) |
| 2 | T2 · La hora del mundo: Guatemala y el clima | 25, 26 | T1 |
| 3 | T3 · Spacio: el bloque y la pantalla | 15, 36, 41–44 | T1 |
| 4 | T4 · Familia y la Prioridad de hoy | 27, 28, 30 | T1 |
| 5 | T5 · Música: Sonando y la pantalla | 17, 34, 49–51 | T1 |
| 6 | T6 · Casa: el bloque y la pantalla | 16, 35, 45–48 | T1 |
| 7 | T7 · Orden y movimiento de los bloques | 55–57, 74–76 | T1 |
| 8 | T8 · La ventana del GIF y la broma en el Tablero | 58–60 | T1 |
| 9 | T9 · La Imagen del día (la obra del día en color) | 37 | T1 |
| 10 | T10 · El estilo y la batería | 22 (Ajustes), 71–73 | T1 |
| 11 | T11 · El tablero dormido y el arte de noche | 54 (pasar solas), 61–68 | P2, T7, T9 |
| 12 | T12 · Las otras pantallas del menú | 14, 18–22 | T1 (cada una con su prototipo) |
| 13 | T13 · Cierre: lo que queda del bento | — | #1299 |

### T0 · El Tablero en el teléfono: prototipo en Pruebas
Tres maneras de llevar el menú, el botón redondo y la transición a 390 px (A · riel de iconos a la izquierda · B · barra
abajo · C · hoja que sube), con los bloques en 2 columnas. Nada de producción. Luego se hace la pregunta 3.
```json
{
  "rol": "Diseñador de prototipos del Hub de Spacio AM. Juan decide mirando; tú preparas la prueba.",
  "tarea": "Armar en Alma › Pruebas el prototipo del Tablero en el teléfono (390 × 844), con tres maneras (A · B · C) de acomodar el menú.",
  "contexto": "Spec docs/specs/tablero-oficial.md (sección 4, columna Teléfono; pregunta 3). Base: la prueba pr:pjmx8u88lr943 (Tablero para iPad v5). Reglas tomadas: la roca siempre visible; el botón Tablero redondo del lado donde se despliega su menú, se funde con el menú al abrir; la roca baja chica a la parte de abajo; la roca nunca cambia de tamaño al viajar.",
  "pasos": ["Copia el banco de la v5 y arma la vista del teléfono a 390 × 844 con los 11 bloques en 2 columnas (lo corto en 1, lo largo en las 2).", "Haz A (riel de iconos a la izquierda que sale del botón), B (barra abajo) y C (hoja que sube desde el botón) como un grupo elegible del banco, con la transición de abrir y cerrar.", "Súbelo con prueba_visual_subir y deja el guion (3 pasos) en el proyecto pjmx8u88lr943 en estado «por probar».", "Captura A, B y C a 390 × 844 y revisa que ninguna tape la roca."],
  "restricciones": ["No toques código de producción.", "Nada de Artifacts: solo Alma › Pruebas.", "Nada de datos reales de huéspedes en el banco (el repo es público)."],
  "formato_de_respuesta": "El id de la prueba, las 3 capturas y una línea por opción en español simple."
}
```

### T1 · El armazón: botón redondo ↔ menú, la roca abajo y los bloques que ya tienen datos
Crea `js/alma-tablero.js` (`AlmaTablero`): el inicio del iPad como el prototipo, el botón redondo que se vuelve el menú,
la roca que baja, la rejilla de 6 columnas con el acomodo A de fábrica (los tres acomodos como datos), el estilo
Automático y los bloques que ya tienen datos (Valencia, Agenda, Necesita tu sí, Avisos, Tus áreas); los demás salen con
su línea de «qué falta». Borra el reposo del bento vivo y el Tablero del teléfono (sección 6). Apps Script: crea
`apps-script/tableroalma.js` con la acción `tablero` (solo administradores, una llamada, con huella como `inicio`) que por
ahora solo trae `{ ok, v }`; los tickets siguientes le suman sus partes. Revisión: `.github/tablero.js`.
```json
{
  "rol": "Desarrollador del Hub de Spacio AM (Apps Script + páginas de alma/). Construyes lo que el spec ya decidió.",
  "tarea": "Construir el armazón del Tablero oficial en el iPad y el teléfono (T1 de docs/specs/tablero-oficial.md) y retirar el bento del reposo y el Tablero del teléfono en el mismo cambio.",
  "contexto": "Spec docs/specs/tablero-oficial.md: opciones 1–13, 23, 24, 29, 31–33, 38–40, 52, 69, 70 y la sección 6. Prototipo: prueba pr:pjmx8u88lr943 (el HTML de la v5 es la referencia de medidas, tiempos y resortes). Teléfono: la opción que Juan eligió en la pregunta 3 (prueba de T0). Datos: acción inicio (pend, noti, areas con vida). Física y materiales: js/alma-fisica.js. Vidrio: tokens --san-vidrio-* de js/sa-nav.js. Estilo: la hora del sol de js/alma-fondo.js.",
  "pasos": ["Lee el spec y el prototipo; anota con /checkpoint.", "Crea js/alma-tablero.js con AlmaTablero.abrir(), cerrar(), abierto() y la rejilla de 6 columnas con ACOMODOS a, b y c (A de fábrica).", "En alma/inicio.html: el botón Tablero redondo (data-fisica, data-material sólido) que se vuelve el menú; la roca se achica en su lugar y baja con SANav.escena; «‹ Alma» y la tecla T cierran.", "Pinta Valencia, Agenda, Necesita tu sí (Sí y Ver hacen lo mismo que en Pendientes), Avisos y Tus áreas con la acción inicio; los demás bloques dicen qué falta.", "Crea apps-script/tableroalma.js con la acción de sesión tablero (solo administradores, con huella) y su case en Código.js.", "Borra de js/alma-bento.js el reposo, mostrar, movil y sus clases; quita #tb-b-tablero y #tb-asoma; reemplaza .github/tablero-movil.js por .github/tablero.js (abre en 1024×1366 y 390×844, la roca a la vista, sin bento del reposo) y súbelo en estandares.yml.", "Sube el ?v= de los js que cambian; corre node .github/revisar-local.js y /verify; banco de prueba con 4 pasos (iPad y teléfono)."],
  "restricciones": ["Nunca dos tableros vivos ni un interruptor entre el viejo y el nuevo.", "La roca siempre visible y nunca tapada; nunca cambia de tamaño al viajar.", "Nada de datos de ejemplo en la app: lo que no llega dice qué falta.", "No toques la tarjeta de la llamada, el Tablero bento ni el bento con tema (eso espera a #1299).", "Repo público: nada personal ni llaves."],
  "formato_de_respuesta": "PR en español con Resumen, Evidencia (capturas antes y después en iPad y teléfono), Peligros al unir y Cómo probarlo (2 a 6 pasos «Debería…»); el registro pjmx8u88lr943 en «por probar» con su guion."
}
```

### T2 · La hora del mundo: Guatemala y el clima
En el acomodo A, Guatemala y el clima van **dentro** del bloque de Valencia (al lado, más chicos y un poco más tenues); en
B y C son su propio bloque. El clima es el del lugar de Juan, como el Inicio C del Kindle (`kpClima_(kpZonaJuan_())`), con
el nombre de la ciudad escrito.
La acción `tablero` suma `clima` (de `kpClima_`, la misma del Kindle: temperatura, máxima, mínima, cielo, si es de día,
amanecer y anochecer, solo números y textos limpios, 30 min en caché). El bloque Guatemala pinta las paletas chicas, el
momento del día y el clima.
```json
{
  "rol": "Desarrollador del Hub de Spacio AM.",
  "tarea": "Llenar el bloque Guatemala del Tablero con la hora y el clima (T2 de docs/specs/tablero-oficial.md).",
  "contexto": "Opciones 25 y 26 del spec. kpClima_ en apps-script/kindlewidgets.js ya lo calcula para el Kindle (Open-Meteo, sin llave, 30 min en caché). La acción de sesión tablero vive en apps-script/tableroalma.js.",
  "pasos": ["Suma la parte clima a la acción tablero usando kpClima_ sin copiarla.", "Pinta en el bloque Guatemala las paletas chicas, el momento del día y el clima con su icono y los grados que cuentan.", "Sin clima, el bloque dice «Sin clima por ahora» en una línea.", "Agrega el caso a .github/tablero.js; corre node .github/revisar-local.js y /verify; banco de 2 pasos en iPad y teléfono."],
  "restricciones": ["Una sola llamada para el Tablero (ds/velocidad.md, regla 7).", "Repo público: nada personal."],
  "formato_de_respuesta": "Commit en la rama del Tablero y el guion de prueba en pjmx8u88lr943."
}
```

### T3 · Spacio: el bloque y la pantalla
La acción `tablero` suma `spacio`: llegadas, salidas y limpiezas de hoy (`kpSpacioHoy_`), los movimientos de hoy
(`kmSpacio_`: hora, apartamento, tipo y el técnico solo con su nombre de pila; nunca el huésped), los ocupados de hoy, el %
del mes y las noches ocupadas de los próximos 14 días (cálculo nuevo con las reservas que ya lee el Hub, 10 min en caché).
```json
{
  "rol": "Desarrollador del Hub de Spacio AM.",
  "tarea": "Construir Hoy en Spacio y la pantalla Spacio del Tablero (T3 de docs/specs/tablero-oficial.md).",
  "contexto": "Opciones 15, 36, 41–44 del spec. kpSpacioHoy_ y kmSpacio_ (apps-script/kindlewidgets.js) ya existen para el Kindle; la ocupación del mes y de 14 días no existe.",
  "pasos": ["Suma la parte spacio a la acción tablero reutilizando kpSpacioHoy_ y kmSpacio_.", "Calcula ocupados de hoy, el % del mes y las noches ocupadas de los próximos 14 días con las reservas que ya lee el Hub; caché de 10 min.", "Pinta el bloque (números que cuentan) y la pantalla: 4 fichas, el anillo, las barras de 14 días (en el teléfono, se deslizan de lado) y los movimientos de hoy.", "Pruebas con datos inventados en .github/tablero.js; /verify; banco de 3 pasos en iPad y teléfono."],
  "restricciones": ["Nunca nombres de huéspedes ni montos.", "Solo administradores.", "Repo público: nada personal."],
  "formato_de_respuesta": "Commit en la rama del Tablero y el guion de prueba en pjmx8u88lr943."
}
```

### T4 · Familia y la Prioridad de hoy
La acción `tablero` suma `ritmo` («Nuestro ritmo», de `kpRitmo_`: hora, actividad y lo de ahora) y `prioridad` (la
Prioridad de hoy). La Prioridad de hoy se guarda en el Hub (una fila por día en la hoja del Tablero o una propiedad del
script), para que el iPad y el teléfono vean la misma; el Kindle sigue con la suya mientras no se decida juntarlas.
```json
{
  "rol": "Desarrollador del Hub de Spacio AM.",
  "tarea": "Llenar Familia con Nuestro ritmo y la frase, y dar la Prioridad de hoy en la Agenda del Tablero (T4 de docs/specs/tablero-oficial.md).",
  "contexto": "Opciones 27, 28 y 30 del spec. kpRitmo_ (apps-script/kindlepantalla.js) ya limpia Nuestro ritmo para el Kindle; la frase del día ya llega en areas.vida.familia (apps-script/vidahoy.js). La Prioridad de hoy hoy vive solo en el Kindle (tablero.koplugin).",
  "pasos": ["Suma ritmo y prioridad a la acción tablero; agrega la acción tableroPrioridad { texto } para guardarla (solo administradores, un texto corto, limpio).", "Pinta Familia: lo de ahora con «sigue», lo que sigue y la frase cuando el bloque es alto.", "Pinta «Prioridad de hoy · elegir ›» en la Agenda: tocarlo abre un campo para escribirla.", "Pruebas en .github/tablero.js; /verify; banco de 3 pasos en iPad y teléfono."],
  "restricciones": ["Lo privado de la familia (notas, menús, conversaciones) no se toca.", "Repo público: nada personal."],
  "formato_de_respuesta": "Commit en la rama del Tablero y el guion de prueba en pjmx8u88lr943."
}
```

### T5 · Música: Sonando y la pantalla
El bloque Sonando y la pantalla Música usan `musica_estado` y `musica_control` (solo el administrador principal). Falta
la cola («Sigue») y el volumen: se suman a `musica_estado` si Spotify los da; si no, la línea dice qué falta.
```json
{
  "rol": "Desarrollador del Hub de Spacio AM.",
  "tarea": "Construir Sonando y la pantalla Música del Tablero (T5 de docs/specs/tablero-oficial.md).",
  "contexto": "Opciones 17, 34, 49–51 del spec. apps-script/kindlemusica.js: musica_estado (qué suena, dónde, playlists) y musica_control (play, pause, next, previous, transfer, playlist).",
  "pasos": ["Pinta Sonando con el disco que gira, la canción, dónde, la barra y ⏯ ⏭ que actúan ahí mismo.", "Pinta la pantalla Música: la canción en grande con las ondas y ⏮ ⏯ ⏭, dónde suena (pasarla de lado con transfer) y «Sigue».", "Suma la próxima canción y el volumen a musica_estado si Spotify los da; sin ellos, la línea dice qué falta.", "Pruebas en .github/tablero.js; /verify; banco de 3 pasos en iPad y teléfono."],
  "restricciones": ["Solo el administrador principal maneja la música.", "Repo público: nada personal."],
  "formato_de_respuesta": "Commit en la rama del Tablero y el guion de prueba en pjmx8u88lr943."
}
```

### T6 · Casa: el bloque y la pantalla
La acción `tablero` suma `casa`: los aparatos con su estado recordado (`kmCasa_`, `kpCasaInicio_`) y las escenas de la
hoja CASA. Prender, apagar, el brillo y las escenas van por el puente de la casa (`casaComando` o un comando por aparato,
como el boleto del Kindle en `kindleacciones.js`). Temperatura solo si hay un aparato que la cambie.
```json
{
  "rol": "Desarrollador del Hub de Spacio AM.",
  "tarea": "Construir el bloque Casa y la pantalla Casa del Tablero (T6 de docs/specs/tablero-oficial.md).",
  "contexto": "Opciones 16, 35, 45–48 del spec. apps-script/casa.js (casaComando, la hoja CASA), apps-script/casadispositivos.js (dispositivos con etiqueta, sala, tipo y si es regulable), kmCasa_ y kpCasaInicio_ en apps-script/kindlewidgets.js.",
  "pasos": ["Suma la parte casa a la acción tablero con los aparatos, su estado y las escenas.", "Agrega la acción tableroCasa { aparato, accion: prender|apagar|brillo, valor? } que valida contra la lista del Hub y manda por el puente (nunca una frase libre).", "Pinta el bloque (cuántas cosas prendidas y dos interruptores) y la pantalla: luz con regulador y cuartos, temperatura si existe, escenas y aparatos.", "Pruebas con un puente de mentira en .github/tablero.js; /verify con revisor-seguridad (manda órdenes afuera); banco de 3 pasos en iPad y teléfono."],
  "restricciones": ["Solo el administrador principal manda órdenes a la casa.", "Nunca llaves ni ids del puente en la página.", "Repo público: nada personal."],
  "formato_de_respuesta": "Commit en la rama del Tablero, el resultado de revisor-seguridad y el guion de prueba en pjmx8u88lr943."
}
```

### T7 · Orden y movimiento de los bloques
Mantener apretado y arrastrar, los demás se apartan con resorte, nunca uno encima de otro, el orden guardado por acomodo y
la vuelta al orden de fábrica; flotar, peso, levitar y reposo con los mismos resortes y materiales de `js/alma-fisica.js`
(sin otra copia de la física). Usa lo que la sesión de «Propiedades de los bloques» deje en la prueba (la pestaña
Movimiento) cuando termine de aligerarla.
```json
{
  "rol": "Desarrollador del Hub de Spacio AM.",
  "tarea": "Dar a los bloques del Tablero su orden y su movimiento (T7 de docs/specs/tablero-oficial.md).",
  "contexto": "Opciones 55–57 y 74–76 del spec. La física de los botones ya vive en js/alma-fisica.js (flotar, peso, levitar, gravedad, reposo, materiales sólido y vidrio). El prototipo v5 tiene el arrastre con lugares de 6 columnas y la vuelta al orden de fábrica.",
  "pasos": ["Conecta los bloques y sus piezas a js/alma-fisica.js (data-fisica), sin copiar sus resortes.", "Arrastre con medio segundo apretado; los demás se apartan; el orden se guarda en alma_tablero_orden_<acomodo>.", "Función ordenFabrica() que el dormido (T11) llamará.", "Con «Reducir movimiento», todo quieto.", "Mide en el iPhone que no se caiga (la pestaña Movimiento se caía); /verify; banco de 3 pasos en iPad y teléfono."],
  "restricciones": ["Nunca un bloque encima de otro.", "La roca no levita ni se arrastra: su lugar es fijo.", "Un solo bucle de animación para toda la pantalla."],
  "formato_de_respuesta": "Commit en la rama del Tablero, la medida de cuadros por segundo en el iPhone y el guion de prueba en pjmx8u88lr943."
}
```

### T8 · La ventana del GIF y la broma en el Tablero
Mueve la ventana del GIF y su ritmo de `js/alma-bento.js` a `js/alma-tablero.js` (sin copias): arriba de la roca del
centro en el inicio y arriba y al lado de la roca chica en el Tablero; la broma vuelve GIF el bloque más grande.
```json
{
  "rol": "Desarrollador del Hub de Spacio AM.",
  "tarea": "Llevar la ventana del GIF y la broma al Tablero (T8 de docs/specs/tablero-oficial.md).",
  "contexto": "Opciones 58–60 del spec. Hoy: ventana(), ritmo() y gifCuadro() en js/alma-bento.js; catálogo gifTemas (apps-script/gif.js); la broma mostrar_gif (js/alma-gif.js).",
  "pasos": ["Mueve la ventana y su ritmo a js/alma-tablero.js y borra la copia de js/alma-bento.js (el bento con tema la pide a AlmaTablero).", "La ventana sigue a la roca: centro en el inicio, esquina en el Tablero; la hora se aparta mientras asoma.", "La broma elige el bloque más grande visible que no sea la Imagen del día y vuelve con un fundido.", "Pruebas en .github/tablero.js; /verify; banco de 2 pasos en iPad y teléfono."],
  "restricciones": ["Nunca un emoji en la ventana: sin catálogo, no sale.", "Uno a la vez.", "Nada de nombres de personajes ni películas en el código ni en los textos."],
  "formato_de_respuesta": "Commit en la rama del Tablero y el guion de prueba en pjmx8u88lr943."
}
```

### T9 · La Imagen del día (la obra del día en color)
La acción `tablero` suma `obra`: la obra del día de las mismas 261 del **Arte** del Kindle (`apps-script/kindlearte.js`),
en color por su dirección IIIF del museo, con su título, artista y año. El bloque la pinta con su nombre sobre un velo;
tocarla la abre a pantalla completa con su pie.
```json
{
  "rol": "Desarrollador del Hub de Spacio AM.",
  "tarea": "Dar al Tablero la Imagen del día con la obra del día en color (T9 de docs/specs/tablero-oficial.md).",
  "contexto": "Opción 37 del spec (y la base de la 65). apps-script/kindlearte.js da la obra siguiente sin repetir y su dirección IIIF (hoy girada y en gris para el Kindle; el museo solo deja tamaños fijos).",
  "pasos": ["Suma obra a la acción tablero: la del día (la misma todo el día), en color, en un tamaño que el museo permita, con título, artista y año.", "Si el museo no la da, usa la imagen de la marca con «Todo al día»: nunca un cuadro vacío.", "Pinta el bloque con el nombre sobre un velo y la vista grande al tocarla.", "Pruebas en .github/tablero.js; /verify; banco de 2 pasos en iPad y teléfono."],
  "restricciones": ["Nunca letras directo sobre la foto.", "Solo obras de dominio público."],
  "formato_de_respuesta": "Commit en la rama del Tablero y el guion de prueba en pjmx8u88lr943."
}
```

### T10 · El estilo y la batería
Ajustes del Tablero con **Estilo** (Automático · Solo A · Solo B · Solo C). La app (alma-app) manda por el puente el nivel
de batería, si carga y el modo de bajo consumo; con poca batería el Tablero pasa a C (el diseño del Kindle), la app baja el
brillo y la página apaga el vidrio, el movimiento y los GIF; al cargar, vuelve a lo automático.
```json
{
  "rol": "Desarrollador del Hub de Spacio AM y de alma-app.",
  "tarea": "Construir el ajuste Estilo y el ahorro de batería del Tablero (T10 de docs/specs/tablero-oficial.md).",
  "contexto": "Opciones 22 (Ajustes), 71–73 del spec. Safari no da la batería: la da la app (UIDevice batteryLevel y batteryState, ProcessInfo isLowPowerModeEnabled; ModoCalle.swift ya lee batteryLevel). El estilo C es el diseño del Kindle (Inicio C).",
  "pasos": ["alma-app: AlmaPuente manda { bateria, cargando, bajo_consumo } a la página al abrir y al cambiar; la regla en Alma/TableroReglas.swift con su prueba Pruebas/Tablero/main.swift y su paso en testflight.yml; baja y devuelve el brillo.", "Hub: AlmaTablero.bateria(e) pasa a C con «baja» (20 % o menos sin cargar, o bajo consumo) y vuelve a lo automático al cargar; la píldora de la batería arriba a la derecha.", "Ajustes del Tablero: Estilo con 4 opciones, guardado en el aparato.", "Pruebas en .github/tablero.js y en la app; /verify en los dos repos; banco de 3 pasos en iPad y teléfono."],
  "restricciones": ["Sin la app (navegador), el Tablero sigue en Automático.", "Un PR en alma-app y el commit en la rama del Tablero del Hub, que se unen juntos."],
  "formato_de_respuesta": "Los dos enlaces (Hub y alma-app), el build de TestFlight y el guion de prueba en pjmx8u88lr943."
}
```

### T11 · El tablero dormido y el arte de noche
Espera las preguntas 1 y 2. Fija el acomodo que Juan eligió (si es B o C, se construyen sus dos pisos o sus páginas con
los puntitos y el deslizar), y el reloj del dormido: 1 min escena, 2 min Tablero con menos luz y orden de fábrica, GIF cada
50 s, páginas cada 30 s en C, arte de 23:00 a 6:00 a los 10 min (otra obra cada 2 min) y un toque que despierta sin
apretar nada. La app no deja apagar la pantalla mientras duerme según P2.
```json
{
  "rol": "Desarrollador del Hub de Spacio AM y de alma-app.",
  "tarea": "Construir el tablero dormido y el arte de noche con el acomodo que Juan eligió (T11 de docs/specs/tablero-oficial.md).",
  "contexto": "Opciones 53, 54 y 61–68 del spec; respuestas de Juan a las preguntas 1 (acomodo) y 2 (cuándo se queda despierta la pantalla). Usa ordenFabrica() de T7, la obra de T9 y la escena de la roca que ya existe (la siesta y las escenas del inicio en js/sa-nav.js y js/alma-fisica.js).",
  "pasos": ["Fija el acomodo elegido como el de fábrica; si es B o C, arma sus grupos (pisos o páginas, con puntitos y deslizar).", "El reloj del dormido en AlmaTablero con los tiempos del spec y el ajuste «Arte de noche» (sí de fábrica).", "Un toque despierta y no aprieta nada; cualquier otro toque reinicia la cuenta.", "alma-app: isIdleTimerDisabled solo mientras el tablero duerme y según P2 (con el cargador puesto), con su regla y su prueba Swift.", "Pruebas con un reloj de mentira en .github/tablero.js; /verify en los dos repos; banco de 4 pasos en iPad y teléfono."],
  "restricciones": ["La roca siempre visible, también dormido.", "Sin cargador (si P2 es A), el bloqueo normal del aparato manda.", "Los tiempos van en una sola tabla (T_SUE) para que se cambien en un lugar."],
  "formato_de_respuesta": "Los enlaces (Hub y alma-app), el build de TestFlight y el guion de prueba en pjmx8u88lr943."
}
```

### T12 · Las otras pantallas del menú
Libros, Lectura, Familia, Enfoque, Ciudades y Ajustes: «la misma del Kindle con el estilo del iPad». El prototipo no las
dibuja, así que primero va una prueba en Alma › Pruebas (las seis en iPad y teléfono, A · B · C donde haya algo que
elegir) y luego se construyen una por una. Mientras no estén, su opción del menú abre lo que ya existe (Lectura → la
Lectura de la semana; Familia → la app de la familia; Ajustes → Ajustes del Tablero) o dice en una línea qué falta.
```json
{
  "rol": "Diseñador de prototipos y desarrollador del Hub de Spacio AM.",
  "tarea": "Diseñar en Pruebas y luego construir las pantallas Libros, Lectura, Familia, Enfoque, Ciudades y Ajustes del Tablero (T12 de docs/specs/tablero-oficial.md).",
  "contexto": "Opciones 14 y 18–22 del spec. Referencia: las pantallas del menú del Tablero en KOReader (apps-script/kindlemenu.js, kindle/koreader/tablero.koplugin) y el estilo del Tablero (vidrio A y B).",
  "pasos": ["Arma una prueba con las seis pantallas en iPad (1194 × 834) y teléfono (390 × 844) y súbela a Pruebas con su guion en pjmx8u88lr943.", "Con lo que Juan elija, construye una pantalla por commit con sus datos (acción tablero) y su banco.", "Mientras tanto, cada opción del menú abre lo que ya existe o dice qué falta."],
  "restricciones": ["Nada de Artifacts para los prototipos.", "Nunca una pantalla vacía.", "Repo público: nada personal."],
  "formato_de_respuesta": "El id de la prueba y, por pantalla construida, su commit y su guion."
}
```

### T13 · Cierre: lo que queda del bento
Cuando #1299 decida cómo se ve el Tablero en una llamada: el bento con tema se vuelve parte del Tablero (o se borra) y
`js/alma-bento.js` desaparece; el glosario deja solo «Tablero».
```json
{
  "rol": "Desarrollador del Hub de Spacio AM.",
  "tarea": "Cerrar la migración: retirar lo que queda del bento vivo según lo que Juan decidió en #1299 (T13 de docs/specs/tablero-oficial.md).",
  "contexto": "Sección 6 del spec. Lo que queda tras T1–T12: AlmaBento.tema y reposo para la llamada en js/alma-bento.js, .github/bento-vivo.js y las filas «Bento vivo» y «Tablero del teléfono» del glosario.",
  "pasos": ["Aplica la decisión de #1299 dentro de AlmaTablero.", "Borra js/alma-bento.js, su carga en alma/inicio.html y sus revisiones; mueve lo que siga valiendo a .github/tablero.js.", "Quita las filas viejas del glosario y deja sus palabras en la columna «Evitar» de Tablero.", "/verify; banco de 2 pasos en una llamada en iPad y teléfono."],
  "restricciones": ["Ni un tablero de más.", "La tarjeta de la llamada y el Tablero de datos siguen funcionando."],
  "formato_de_respuesta": "Commit en la rama del Tablero y el guion de prueba en pjmx8u88lr943."
}
```

## 8. Glosario
- **Tablero**: ahora nombra el tablero de la app de Alma en el iPad, el teléfono y la computadora, además del Kindle (es el
  mismo menú y los mismos bloques). Pasan a su columna «Evitar»: «Bento vivo» (para el reposo), «Tablero del teléfono»,
  «dashboard».
- **Bento vivo** y **Tablero del teléfono**: se marcan «se retira»; no se les hacen más cambios de diseño. Sus filas se
  van en T13.
- Nuevas: **Tablero dormido** y **Acomodo del Tablero**.
- **Botón del Tablero**: en el iPad y la computadora es el botón redondo a la izquierda; en el teléfono, hasta su PR, el
  de la barra de abajo.

## 9. Registro de proyectos
Un solo proyecto: **pjmx8u88lr943** («Tablero oficial (iPad y teléfono)», Propósito, en «por probar» con la prueba de T1 y T2; una prueba con banco solo sale en Pruebas en ese estado). Absorbió, con la nota «absorbido por
el Tablero oficial pjmx8u88lr943»: pjmx8vyl24527 (botón del Tablero), pjmx9irn7h182 (Tablero del teléfono), pjmx8vz2ax95
(iPad dormidos), pjmx8vz81v722 (bloques que se empujan) y pjmx8unfpv655 (propiedades de los bloques; en pausa mientras otra
sesión aligera su prueba, que T7 usa).

10-dic-2026 · Barra del inicio (Juan, Hub #1513, completa el menú de tres opciones de #1499): en el teléfono el Tablero fijo a la izquierda, el Centro de mando fijo a la derecha y en medio la franja de apps (Música va ahí); en el iPad, Música suelta debajo del Centro de mando.

**10-dic-2026 (#1514):** estilo Apple en los menús del Inicio y del Tablero (vidrio claro, la opción elegida en cápsula clara
con el icono coral) y el Tablero sale de su botón con el Motion Insignia (`SAMov.crece`): la pantalla crece como gota desde el
botón, el menú asienta con un rebote corto y al cerrar se encoge de vuelta al botón.

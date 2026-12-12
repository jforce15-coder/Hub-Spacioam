# Plan: musica-tablero
**Archivos (rebanada 1):**
- js/alma-tablero.js: Música en HECHAS; la pantalla editorial (portada, controles, lo último que sonó, «Hacer música» con 4 entradas); el fondo oscuro cubre todo el Tablero; se refresca cada 20 s mientras está abierta; inicio.html#tablero-musica abre el Tablero en Música.
- alma/inicio.html: sube el ?v= de alma-tablero.js.
- apps-script/kindlewidgets.js: portada (solo i.scdn.co) y lo último que sonó (CacheService, 4 canciones, 6 h).
- apps-script/tableroalma.js: portada y recientes en la música del Tablero; musicaSonandoHerr_ para Alma.
- apps-script/agente.js: herramienta «suena» (solo escrita, AG_SOLO_ESCRITO_).
- alma/musica-estudio.html (nueva): Music Studio a partir de su banco, modo B → C, oscuro, sonido desbloqueado en el iPhone, pistas guardadas en el aparato, la roca abajo a la izquierda.
- .github/inicio-instantaneo.js: la llave de Music Studio en la lista blanca. docs/GLOSARIO.md: Música del Tablero, Music Studio.
**Rebanada 2:** puente «tono» en js/sa-prueba.js (el banco no puede abrir el micrófono dentro del iframe) y banco de Aprender y Afinar.
**Peligros:** el presupuesto del prompt del chat (se nombró «suena» para caber sin subir el tope); otro trabajo toca js/alma-tablero.js (menú): merge de origin/main antes de unir.

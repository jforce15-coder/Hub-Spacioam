# Recibir: kindle-ingles
**Pedido tal cual:** «Cómo hago para que el idioma del tablero para el Kindle de Christine sea en inglés» → eligió **A** y agregó: «quiero que no haya que salir a la configuración del Kindle o de KOReader para seleccionar el idioma. Se debe poder cambiar en la configuración del tablero» (Juan, 9-dic-2026, chat de Claude).
**En una frase, con palabras del glosario:** cada Kindle (cada llave de pantalla) tiene su idioma, español o inglés; se elige en Ajustes del tablero y cambia todo lo que ese Kindle muestra: el menú, las pantallas, su Lectura, su configuración en el celular y los menús de KOReader.
**Para quién es y qué le pasa hoy:** el Kindle de familia de Christine. Hoy todo sale en español (no hay idioma por Kindle).
**Qué se sabe ya (hechos con su fuente):**
- El perfil de cada llave sale solo de kpfPerfil_ (apps-script/kindleperfil.js); la llave vive en KINDLE_PANTALLAS (kindlepantalla.js).
- Las pantallas con datos las dibuja el Hub (kindlemenu.js, kindletablero.js, kindlewidgets.js, kindlerevista.js, kindlemitablero.js, kindleqr.js…); Ajustes, Libros, Mis libros, emparejar y avisos se dibujan en el Kindle (tablero.koplugin/*.lua).
- Las acciones del Kindle van por POST /accion del Worker (kindle/worker/pantalla-puente.js, lista cerrada) a kxAccion_ (kindleacciones.js).
- La Lectura de un Kindle de familia es suya (pid = id de la pantalla, lectura.js); se resume con claude_.
- La configuración en el celular es alma/kindle-bienvenida.html con kindlebienvenida.js y la asesoría de Mi tablero (kindlemitablero.js).
**Qué no se sabe todavía:** nada que cambie lo que Juan ve (ver aclaraciones.md).

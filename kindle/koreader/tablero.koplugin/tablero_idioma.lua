--[[
Tablero Spacio · el idioma de este Kindle (Spacio AM, Juan 9-dic-2026, specs/2026-12-09-kindle-ingles).
Juan: «el idioma del tablero para el Kindle de Christine en inglés» y «se debe poder cambiar en la configuración del
tablero» (sin entrar a los ajustes del Kindle ni de KOReader).
· El idioma vive en la caché del complemento (idioma.txt: «es» o «en»; sin archivo, español) y en la llave del Hub
  (d.idioma, kindleidioma.js): el Hub dibuja sus pantallas en ese idioma.
· Idioma.cambiar(i) (Ajustes → Idioma · Language): primero el Hub (POST /accion {accion = "idioma", i}); con su «sí»,
  guarda aquí, pone el idioma de KOReader (G_reader_settings «language») y reabre KOReader para que sus menús cambien.
· UN solo lugar traduce lo que dibuja el Kindle: Idioma.t("texto en español", vars). Si no hay inglés, sale el español.
  {nombre} se cambia por vars.nombre. El check .github/kindle-idioma.js revisa que cada Idioma.t con un texto escrito
  tenga su inglés en EN.
--]]

local Comun = require("tablero_comun")

local Idioma = {}
local ARCHIVO = "idioma.txt"
local KOREADER = { es = "es", en = "en" }   -- el código de idioma de KOReader para cada uno

--- Español → inglés de lo que dibuja el Kindle. Cada pantalla agrega aquí sus textos.
local EN = {
    ["Idioma · Language"] = "Language · Idioma",
    ["El idioma del tablero, de sus pantallas y de los menús de KOReader."] = "The language of the dashboard, its screens and the KOReader menus.",
    ["Español"] = "Español",
    ["English"] = "English",
    ["Un momento…"] = "One moment…",
    ["Listo. KOReader se reabre en español."] = "Done. KOReader restarts in English.",
    ["No se pudo: no hay internet, prueba otra vez."] = "Could not: no internet, try again.",
    ["No se pudo: el Hub no respondió, prueba otra vez."] = "Could not: the Hub did not answer, try again.",
    -- Ajustes (tablero_ajustes.lua)
    ["AJUSTES"] = "SETTINGS",
    ["Ajustes"] = "Settings",
    ["Ir al Kindle"] = "Go to Kindle",
    ["Cierra KOReader y deja la pantalla normal del Kindle. Vuelve solo al conectar el cargador o al prender."] = "Closes KOReader and leaves the normal Kindle screen. It comes back by itself when you plug in the charger or turn it on.",
    ["Abrir KOReader al prender y al cargar"] = "Open KOReader on start and when charging",
    ["Si dices No, el Kindle se queda con su pantalla de siempre."] = "If you say No, the Kindle keeps its usual screen.",
    ["Pantalla de descanso de {marca}"] = "{marca} sleep screen",
    ["Pantalla de descanso del tablero"] = "Dashboard sleep screen",
    ["Al dormirse, la hora y la fecha de {marca}."] = "When it sleeps, the {marca} time and date.",
    ["Al dormirse, la hora y la fecha."] = "When it sleeps, the time and date.",
    ["Bajar el brillo poco a poco"] = "Dim the light little by little",
    ["A los 10 min sin tocar baja un poco cada 5 min. Un toque lo devuelve."] = "After 10 min untouched it dims a bit every 5 min. A tap brings it back.",
    ["Al conectar la computadora, pasar al modo USB"] = "Switch to USB mode when a computer is connected",
    ["Cierra el tablero para pasar archivos; al desconectar, vuelve solo."] = "Closes the dashboard to copy files; it comes back by itself when unplugged.",
    ["Buscar actualización"] = "Check for updates",
    ["Ahora tienes la versión {n}."] = "You have version {n}.",
    ["Buscar"] = "Search",   -- también el botón de «Buscar actualización» en Ajustes (el título dice «Check for updates»)
    ["Explorador de archivos de KOReader"] = "KOReader file browser",
    ["Para casos raros: abrir un archivo que no está en Libros."] = "For rare cases: open a file that is not in the Library.",
    ["Abrir"] = "Open",
    ["Configurar desde el celular"] = "Set up from your phone",
    ["Un código para el celular: tus temas y tus fuentes de Lectura, y tus libros."] = "A code for your phone: your Reading topics and sources, and your books.",
    ["Ver el código"] = "Show the code",
    ["Sí"] = "Yes",
    ["No"] = "No",
    ["{titulo} · versión {n}"] = "{titulo} · version {n}",
    ["¿Ir a la pantalla del Kindle?\n\nKOReader se cierra (el libro queda guardado). Vuelve solo al conectar el cargador o al prender el Kindle."] = "Go to the Kindle screen?\n\nKOReader closes (your book is saved). It comes back by itself when you plug in the charger or turn on the Kindle.",
    ["Seguir aquí"] = "Stay here",
    ["Volver al tablero"] = "Back to the dashboard",
    -- El menú de KOReader que agrega el complemento y su ayuda (main.lua)
    ["Libros ({titulo})"] = "Library ({titulo})",
    ["← Tablero (cierra el libro)"] = "← Dashboard (closes the book)",
    ["← Tablero"] = "← Dashboard",
    ["Abrir el tablero"] = "Open the dashboard",
    ["Libros"] = "Library",
    ["Enfoque (prioridad de hoy)"] = "Focus (today's priority)",
    ["Ajustes del tablero"] = "Dashboard settings",
    ["Listo: KOReader se abre solo al prender el Kindle y al conectar el cargador, y al dormirse muestra la pantalla de {marca}."] = "Done: KOReader opens by itself when you turn on the Kindle or plug in the charger, and shows the {marca} screen when it sleeps.",
    ["Listo: KOReader se abre solo al prender el Kindle y al conectar el cargador, y al dormirse muestra la pantalla del tablero."] = "Done: KOReader opens by itself when you turn on the Kindle or plug in the charger, and shows the dashboard screen when it sleeps.",
    ["Listo: el Kindle vuelve a su sistema; KOReader se abre desde su libro en la biblioteca (o desde KUAL, si lo tiene)."] = "Done: the Kindle goes back to its own system; open KOReader from its book in the library (or from KUAL, if you have it).",
    ["Abrir el tablero al iniciar KOReader"] = "Open the dashboard when KOReader starts",
    ["Logo a la izquierda (girar al otro lado)"] = "Logo on the left (turn the other way)",
    ["Tocar la esquina de arriba a la izquierda del libro vuelve al tablero"] = "Tapping the top left corner of a book goes back to the dashboard",
    ["Cómo se usa"] = "How to use it",
    ["· El tablero del Hub, acostado con el logo a la derecha. Con el cargador puesto (cargando o ya lleno) no se duerme y pasa del tablero al Arte y vuelve (los minutos los manda el Hub). Tocar el Arte vuelve al tablero.\n· Menú de la izquierda: Inicio = el tablero; Libros, {spacio}, Casa, Música, Lectura, Familia, Enfoque y Ciudades abren su pantalla (Casa y Música tienen botones). Ajustes, al final: Ir al Kindle, los Sí/No y Buscar actualización.\n· Mantén el dedo en el tablero para ir a Libros, actualizar o salir a KOReader.\n· En Libros: la colección con «Ver todo» y «Listas», y filas (Seguir leyendo, las que sugiere el Hub, Recién agregados, Lo más leído y tus listas). ‹ › o deslizar pasa de página. El ⋮ de una portada la agrega a una lista. Al cerrar un libro vuelves a Libros.\n· Al cerrar un libro vuelves al tablero. Mientras lees: «← Tablero» primero en el menú, o toca la esquina de arriba a la izquierda.\n· Si conectas la computadora, el tablero se cierra para que el Kindle abra su modo USB; al desconectar vuelve solo.\n· La llave se lee de pantalla.conf. Un Kindle sin llave muestra un código: apruébalo en la app de Alma, Ajustes → Kindle, y el Kindle guarda su llave solo."] = "· The Hub dashboard, lying sideways with the logo on the right. With the charger on (charging or full) it does not sleep and goes from the dashboard to the Art and back (the Hub sets the minutes). Tapping the Art goes back to the dashboard.\n· Left menu: Home = the dashboard; Library, {spacio}, House, Music, Reading, Family, Focus and Cities open their screen (House and Music have buttons). Settings, at the end: Go to Kindle, the Yes/No switches and Check for updates.\n· Hold your finger on the dashboard to go to the Library, refresh or exit to KOReader.\n· In the Library: the collection with «See all» and «Lists», and rows (Keep reading, the ones the Hub suggests, Recently added, Most read and your lists). ‹ › or swiping turns the page. The ⋮ on a cover adds it to a list. When you close a book you go back to the Library.\n· When you close a book you go back to the dashboard. While reading: «← Dashboard» first in the menu, or tap the top left corner.\n· If you connect a computer, the dashboard closes so the Kindle opens its USB mode; it comes back by itself when unplugged.\n· The key is read from pantalla.conf. A Kindle without a key shows a code: approve it in the Alma app, Settings → Kindle, and the Kindle saves its key by itself.",
    -- Común: la hora, los nombres del menú sin el del Hub, el título, la llave y Casa (tablero_comun.lua)
    ["a. m."] = "AM",
    ["p. m."] = "PM",
    ["La dirección PUENTE de pantalla.conf no es https://…/"] = "The PUENTE address in pantalla.conf is not https://…/",
    ["Este Kindle todavía no está aprobado: abre el tablero y aprueba su código en la app de Alma, Ajustes → Kindle."] = "This Kindle is not approved yet: open the dashboard and approve its code in the Alma app, Settings → Kindle.",
    ["Falta pantalla.conf: abre otra vez el libro «Instalar el Tablero»."] = "pantalla.conf is missing: open the «Instalar el Tablero» book again.",
    ["Tablero {marca}"] = "{marca} Dashboard",
    ["Tablero"] = "Dashboard",
    ["Inicio"] = "Home",
    ["Spacio"] = "Spacio",
    ["Casa"] = "House",
    ["Música"] = "Music",
    ["Lectura"] = "Reading",
    ["Familia"] = "Family",
    ["Enfoque"] = "Focus",
    ["Ciudades"] = "Cities",
    ["Prendiendo…"] = "Turning on…",
    ["Apagando…"] = "Turning off…",
    ["Cambiando…"] = "Changing…",
    ["Poniendo la música…"] = "Starting the music…",
    ["Pausando…"] = "Pausing…",
    ["Parando la música en toda la casa…"] = "Stopping the music in the whole house…",
    ["Cambiando el color…"] = "Changing the color…",
    -- Batería y wifi (tablero_estado.lua) y el modo USB (tablero_sistema.lua)
    ["Este KOReader no deja manejar el wifi desde aquí: usa el menú de KOReader (Red)."] = "This KOReader does not let you manage Wi-Fi from here: use the KOReader menu (Network).",
    ["No se pudo: prueba desde el menú de KOReader (Red → Wi-Fi)."] = "Could not: try from the KOReader menu (Network → Wi-Fi).",
    ["Wifi: conectado a «{red}»"] = "Wi-Fi: connected to «{red}»",
    ["Wifi: conectado"] = "Wi-Fi: connected",
    ["Cambiar de red"] = "Change network",
    ["Apagar wifi"] = "Turn off Wi-Fi",
    ["Wifi encendido, pero sin red"] = "Wi-Fi on, but no network",
    ["Conectar de nuevo"] = "Connect again",
    ["Elegir una red"] = "Choose a network",
    ["Wifi apagado"] = "Wi-Fi off",
    ["Encender wifi"] = "Turn on Wi-Fi",
    ["Encender y elegir una red"] = "Turn on and choose a network",
    ["Batería: {n} %, con el cargador"] = "Battery: {n} %, charging",
    ["Batería: {n} %"] = "Battery: {n} %",
    ["Cerrar"] = "Close",
    ["Conectaste la computadora: guardo lo que leías y cierro el tablero para que el Kindle abra su modo USB. Al desconectar el cable, el tablero vuelve solo."] = "You connected a computer: I save what you were reading and close the dashboard so the Kindle opens its USB mode. When you unplug the cable, the dashboard comes back by itself.",
    -- Emparejar (tablero_emparejar.lua)
    ["La fecha del Kindle está mal ({fecha}). Corrígela en los ajustes del Kindle (Opciones del dispositivo → Hora del dispositivo) y toca la pantalla."] = "The Kindle date is wrong ({fecha}). Fix it in the Kindle settings (Device Options → Device Time) and tap the screen.",
    ["No pude escribir en la memoria del Kindle. Revisa que no esté conectado a la computadora."] = "I could not write to the Kindle memory. Check that it is not connected to a computer.",
    ["El Kindle no encuentra el servidor: el wifi está conectado pero no llega a internet."] = "The Kindle cannot find the server: Wi-Fi is connected but does not reach the internet.",
    ["El Hub tardó demasiado en contestar."] = "The Hub took too long to answer.",
    ["Falló la conexión segura con el Hub."] = "The secure connection to the Hub failed.",
    ["No se pudo conectar con el servidor."] = "Could not connect to the server.",
    ["La conexión se cortó."] = "The connection was cut.",
    ["El wifi está conectado, pero el Hub no contestó."] = "Wi-Fi is connected, but the Hub did not answer.",
    ["Aprueba este Kindle"] = "Approve this Kindle",
    ["En el celular, en la app de Alma: Ajustes → Kindle. Escribe este código, elige de quién es este Kindle y toca Aprobar."] = "On the phone, in the Alma app: Settings → Kindle. Type this code, choose whose Kindle this is and tap Approve.",
    ["El código vale 10 minutos; si vence, sale otro solo. Mantén el dedo para salir a KOReader."] = "The code lasts 10 minutes; if it expires, a new one appears by itself. Hold your finger to exit to KOReader.",
    ["Listo"] = "Done",
    ["Este Kindle ya está aprobado. Ahora, el código para configurarlo desde el celular…"] = "This Kindle is approved. Now, the code to set it up from your phone…",
    ["Este Kindle ya está aprobado. Abriendo el tablero…"] = "This Kindle is approved. Opening the dashboard…",
    ["Nadie aprobó los últimos códigos. Toca la pantalla para pedir otro."] = "Nobody approved the last codes. Tap the screen to get another one.",
    ["Mantén el dedo para salir a KOReader."] = "Hold your finger to exit to KOReader.",
    ["Espera unos minutos"] = "Wait a few minutes",
    ["{motivo} Pruebo otra vez solo en un rato, o toca la pantalla."] = "{motivo} I will try again by myself in a while, or tap the screen.",
    ["El Hub pidió esperar un poco."] = "The Hub asked to wait a bit.",
    ["Sin internet"] = "No internet",
    ["Conecta el wifi del Kindle. Pruebo otra vez en un momento, o toca la pantalla."] = "Turn on the Kindle Wi-Fi. I will try again in a moment, or tap the screen.",
    ["El Hub no contestó"] = "The Hub did not answer",
    ["{motivo} Pruebo otra vez en un momento, o toca la pantalla."] = "{motivo} I will try again in a moment, or tap the screen.",
    ["Fecha del Kindle: {fecha}. Mantén el dedo para salir a KOReader."] = "Kindle date: {fecha}. Hold your finger to exit to KOReader.",
    ["No se pudo"] = "Could not do it",
    ["Algo falló. Toca la pantalla para probar otra vez."] = "Something failed. Tap the screen to try again.",
    ["Pidiendo un código…"] = "Getting a code…",
    ["Este Kindle no pudo inventar su parte de la llave (/dev/urandom). Reinicia el Kindle y prueba otra vez."] = "This Kindle could not make its part of the key (/dev/urandom). Restart the Kindle and try again.",
    ["{motivo} Toca la pantalla para probar otra vez."] = "{motivo} Tap the screen to try again.",
    ["No pude guardar la llave en pantalla.conf. Revisa que el Kindle no esté conectado a la computadora y toca la pantalla."] = "I could not save the key in pantalla.conf. Check that the Kindle is not connected to a computer and tap the screen.",
    ["Salir a KOReader"] = "Exit to KOReader",
    -- Enfoque (tablero_enfoque.lua)
    ["PRIORIDAD DE HOY"] = "TODAY'S PRIORITY",
    ["Toca «Escribir» y elige tu prioridad de hoy: lo que hará bueno tu día."] = "Tap «Write» and choose today's priority: what will make your day good.",
    ["primero escríbela"] = "write it first",
    ["¡hecha!"] = "done!",
    ["sin hacer"] = "not done",
    ["Escribir"] = "Write",
    ["Cambiar"] = "Change",
    ["día seguido"] = "day in a row",
    ["días seguidos"] = "days in a row",
    ["cumpliendo tu prioridad"] = "meeting your priority",
    ["récord: {n}"] = "record: {n}",
    ["LOS ÚLTIMOS 30 DÍAS"] = "THE LAST 30 DAYS",
    ["hace 30 días"] = "30 days ago",
    ["hoy"] = "today",
    ["Prioridad de hoy"] = "Today's priority",
    ["Por ejemplo: firmar la renovación"] = "For example: sign the renewal",
    -- Libros (tablero_libros.lua)
    ["ARCHIVO {hash}"] = "FILE {hash}",
    ["No encontré libros en la carpeta documents del Kindle (EPUB o PDF)."] = "I found no books in the Kindle documents folder (EPUB or PDF).",
    ["COLECCIÓN"] = "COLLECTION",
    ["Ver todo"] = "See all",
    ["Listas"] = "Lists",
    ["‹  Libros"] = "‹  Library",
    ["No encontré «{q}» en tu biblioteca. Prueba con otra palabra."] = "I did not find «{q}» in your library. Try another word.",
    ["Esta lista está vacía. Agrega libros desde el ⋮ de una portada."] = "This list is empty. Add books from the ⋮ on a cover.",
    ["No hay libros aquí."] = "No books here.",
    ["Terminado"] = "Finished",
    ["resultado"] = "result",
    ["resultados"] = "results",
    ["libro"] = "book",
    ["libros"] = "books",
    ["Buscar por título o autor"] = "Search by title or author",
    ["⋮  Lista"] = "⋮  List",
    ["Nada para «{q}»"] = "Nothing for «{q}»",
    ["1 resultado para «{q}»"] = "1 result for «{q}»",
    ["{n} resultados para «{q}»"] = "{n} results for «{q}»",
    ["Lista sugerida por el Hub"] = "List suggested by the Hub",
    ["Tu lista"] = "Your list",
    ["Toda tu biblioteca"] = "Your whole library",
    ["lo último leído primero"] = "last read first",
    ["Buscar en tu biblioteca"] = "Search your library",
    ["Título o autor"] = "Title or author",
    ["1 lista"] = "1 list",
    ["{n} listas"] = "{n} lists",
    ["Reclasificar"] = "Re-sort",
    ["+  Nueva lista"] = "+  New list",
    ["Todavía no hay listas. Crea una con «+ Nueva lista» o desde el ⋮ de una portada; el Hub también sugiere listas por tema."] = "No lists yet. Make one with «+ New list» or from the ⋮ on a cover; the Hub also suggests lists by topic.",
    ["sugerida"] = "suggested",
    ["Vacía: agrega libros desde el ⋮ de una portada."] = "Empty: add books from the ⋮ on a cover.",
    ["Leer"] = "Read",
    ["Agregar a una lista…"] = "Add to a list…",
    ["Usar la portada oficial"] = "Use the official cover",
    ["Usar la original"] = "Use the original",
    ["Este libro no trae portada propia: se queda la oficial."] = "This book has no cover of its own: it keeps the official one.",
    ["Este libro no trae portada propia: se queda la de respaldo."] = "This book has no cover of its own: it keeps the backup one.",
    ["Usar portada de respaldo"] = "Use the backup cover",
    ["Buscar portada otra vez"] = "Search for the cover again",
    ["Quitar de «{lista}»"] = "Remove from «{lista}»",
    ["Agregar a «{lista}»"] = "Add to «{lista}»",
    ["Agregado a «{lista}»."] = "Added to «{lista}».",
    ["Quitado de «{lista}»."] = "Removed from «{lista}».",
    ["Nueva lista…"] = "New list…",
    ["Agregar «{libro}» a una lista"] = "Add «{libro}» to a list",
    ["Por ejemplo: Filosofía"] = "For example: Philosophy",
    ["Cancelar"] = "Cancel",
    ["Guardar"] = "Save",
    ["Nueva lista"] = "New list",
    ["Renombrar"] = "Rename",
    ["Renombrar la lista"] = "Rename the list",
    ["Borrar"] = "Delete",
    ["¿Borrar la lista «{lista}»? Los libros no se borran."] = "Delete the list «{lista}»? The books are not deleted.",
    ["Guardar como mía"] = "Save as mine",
    ["{lista} (sugerida)"] = "{lista} (suggested)",
    ["Reclasificar con el Hub"] = "Re-sort with the Hub",
    ["Buscar portadas de toda la biblioteca"] = "Find covers for the whole library",
    ["No pude clasificar con el Hub (¿sin wifi?)."] = "I could not sort with the Hub (no Wi-Fi?).",
    ["Listo: 1 lista sugerida."] = "Done: 1 suggested list.",
    ["Listo: {n} listas sugeridas."] = "Done: {n} suggested lists.",
    ["Hay otra descarga en curso; prueba en un momento."] = "Another download is running; try again in a moment.",
    ["Buscando la portada…"] = "Looking for the cover…",
    ["Ya estoy buscando portadas; sigue en un momento."] = "I am already looking for covers; it will continue in a moment.",
    ["Todos tus libros ya tienen portada (o ya la busqué)."] = "All your books already have a cover (or I already looked).",
    ["Buscando portadas para 1 libro…"] = "Looking for covers for 1 book…",
    ["Buscando portadas para {n} libros…"] = "Looking for covers for {n} books…",
    ["No pude buscar la portada (¿sin wifi?)."] = "I could not look for the cover (no Wi-Fi?).",
    ["No pude buscar la portada ahora; prueba más tarde."] = "I could not look for the cover now; try later.",
    ["No encontré una portada oficial para «{libro}»."] = "I did not find an official cover for «{libro}».",
    ["Listo: portada oficial puesta."] = "Done: official cover set.",
    ["No pude bajar la portada; prueba más tarde."] = "I could not download the cover; try later.",
    ["No pude buscar portadas (¿sin wifi?)."] = "I could not look for covers (no Wi-Fi?).",
    ["No encontré portadas nuevas."] = "I found no new covers.",
    ["Listo: 1 portada oficial nueva."] = "Done: 1 new official cover.",
    ["Listo: {n} portadas oficiales nuevas."] = "Done: {n} new official covers.",
    -- La biblioteca (tablero_biblio.lua) y Mis libros (tablero_mislibros.lua)
    ["Sin título"] = "Untitled",
    ["Recién agregado"] = "Just added",
    ["Por leer"] = "To read",
    ["Tu biblioteca"] = "Your library",
    ["1 libro en tu Kindle."] = "1 book on your Kindle.",
    ["{n} libros en tu Kindle."] = "{n} books on your Kindle.",
    ["Seguir leyendo"] = "Keep reading",
    ["Recién agregados"] = "Recently added",
    ["Lo más leído en tu biblioteca"] = "Most read in your library",
    ["Bajando {n} de {total}"] = "Downloading {n} of {total}",
    -- La Lectura en el Kindle (tablero_lectura.lua)
    ["Un momento: guardando…"] = "One moment: saving…",
    ["Volviendo al índice…"] = "Back to the contents…",
    ["Abriendo…"] = "Opening…",
    ["Escribe una palabra para buscar."] = "Type a word to search.",
    ["Buscando…"] = "Searching…",
    ["Buscar en todas las ediciones"] = "Search all editions",
    ["Una palabra: Madrid, precios, sueño…"] = "One word: Madrid, prices, sleep…",
    ["falta la llave de la pantalla."] = "the screen key is missing.",
    ["no pude guardar el libro en documents."] = "I could not save the book in documents.",
    ["el libro ya no está en documents."] = "the book is no longer in documents.",
    ["todavía no hay una lista en el Hub (llega el sábado a las 7 de Valencia)."] = "there is no list in the Hub yet (it arrives Saturday at 7, Valencia time).",
    ["el Hub no respondió, prueba otra vez."] = "the Hub did not answer, try again.",
    ["no hay internet, prueba otra vez."] = "no internet, try again.",
    ["Bajando la Lectura de la semana…"] = "Downloading this week's Reading…",
    ["Todavía no llegó la Lectura de la semana a este Kindle: {motivo}"] = "This week's Reading has not reached this Kindle yet: {motivo}",
    ["prueba otra vez."] = "try again.",
    ["Todavía no llegó la Lectura de la semana a este Kindle: llega sola el sábado a las 7 de Valencia."] = "This week's Reading has not reached this Kindle yet: it arrives by itself Saturday at 7, Valencia time.",
    -- La Lectura guardada en el Kindle (tablero_guardada.lua)
    ["Necesita internet: buscar en las ediciones se hace con wifi."] = "Needs internet: searching the editions needs Wi-Fi.",
    ["Necesita internet: elegir Mis temas se hace con wifi."] = "Needs internet: choosing My topics needs Wi-Fi.",
    ["Necesita internet: el artículo completo de una edición anterior se lee con wifi."] = "Needs internet: the full article of an earlier edition is read with Wi-Fi.",
    ["Necesita internet: esta página todavía no está guardada en el Kindle."] = "Needs internet: this page is not saved on the Kindle yet.",
    ["Guardada (sin los textos completos)"] = "Saved (without the full texts)",
    ["Guardada para leer sin internet"] = "Saved to read without internet",
    ["Sin wifi: {n} de {total} guardadas"] = "No Wi-Fi: {n} of {total} saved",
    ["Bajando {n} de {total}…"] = "Downloading {n} of {total}…",
    ["Todavía no se guardó la Lectura: empieza sola cuando hay wifi."] = "The Reading is not saved yet: it starts by itself when there is Wi-Fi.",
    ["Ocupa {n} MB."] = "It takes {n} MB.",
    ["Esta semana está guardada entera y {n} anteriores sin los textos completos."] = "This week is fully saved, and {n} earlier ones without the full texts.",
    ["Esta semana está guardada entera."] = "This week is fully saved.",
    ["Guardadas {n} de {total} (páginas y fotos de esta semana). Sigue sola con wifi y para cuando tocas algo."] = "Saved {n} of {total} (pages and photos of this week). It continues by itself with Wi-Fi and stops when you tap something.",
    -- La pantalla del tablero (tablero_pantalla.lua)
    ["Bajando el tablero…"] = "Loading the dashboard…",
    ["Mantén el dedo en la pantalla para ir a Libros o salir a KOReader."] = "Hold your finger on the screen to go to the Library or exit to KOReader.",
    ["Prioridad de hoy: "] = "Today's priority: ",
    ["No se pudo abrir el tablero: {porque}"] = "Could not open the dashboard: {porque}",
    ["No se pudo abrir {nombre}: {porque}"] = "Could not open {nombre}: {porque}",
    ["Actualizando…"] = "Refreshing…",
    ["Abriendo el tablero…"] = "Opening the dashboard…",
    ["Abriendo el código…"] = "Opening the code…",
    ["Abriendo {nombre}…"] = "Opening {nombre}…",
    ["Cambiando la vista…"] = "Changing the view…",
    ["Un momento: mando el botón anterior…"] = "One moment: sending the previous button…",
    ["Actualizando Casa…"] = "Refreshing House…",
    ["Listo."] = "Done.",
    ["Preguntándole a Google Home…"] = "Asking Google Home…",
    ["No se pudo: Casa no respondió, prueba otra vez."] = "Could not: House did not answer, try again.",
    ["Casa cambió: aquí están los dispositivos nuevos."] = "House changed: here are the new devices.",
    ["Mandando…"] = "Sending…",
    ["Actualizar"] = "Refresh",
    -- La actualización (tablero_ota.lua; el motivo técnico que escribe tablero.sh queda como viene)
    ["Tablero actualizado a la versión {n}."] = "Dashboard updated to version {n}.",
    ["Llegó la versión {n} del tablero: cierra KOReader y ábrelo otra vez."] = "Dashboard version {n} arrived: close KOReader and open it again.",
    ["Llegó la versión {n} del tablero. Reinicio KOReader…"] = "Dashboard version {n} arrived. Restarting KOReader…",
    ["Ya estoy buscando. Espera un momento."] = "Already checking. Wait a moment.",
    ["Falta la carpeta del tablero (extensions/pantalla-spacio): abre otra vez el libro «Instalar el Tablero». Sin ella no hay actualización automática."] = "The dashboard folder is missing (extensions/pantalla-spacio): open the «Instalar el Tablero» book again. Without it there are no automatic updates.",
    ["Buscando actualización…"] = "Checking for updates…",
    ["El tablero ya está al día (versión {n})."] = "The dashboard is up to date (version {n}).",
    ["No se pudo actualizar: el Kindle no está conectado al wifi."] = "Could not update: the Kindle is not connected to Wi-Fi.",
    ["No se pudo actualizar: {motivo}."] = "Could not update: {motivo}.",
    ["La búsqueda tardó demasiado. Prueba más tarde."] = "The check took too long. Try later.",
    ["Buscar actualización (versión {n})"] = "Check for updates (version {n})",
}
Idioma.EN = EN

local cache
--- «es» o «en».
function Idioma.actual()
    if cache then return cache end
    local t = (Comun.leerArchivo(Comun.ruta(ARCHIVO)) or ""):match("^%s*(%a%a)")
    cache = KOREADER[t or ""] and t or "es"
    return cache
end

function Idioma.esIngles() return Idioma.actual() == "en" end

--- El texto en el idioma de este Kindle (i: otro idioma, para probar).
function Idioma.t(es, vars, i)
    local t = tostring(es or "")
    if (i or Idioma.actual()) == "en" and EN[t] then t = EN[t] end
    if vars then t = t:gsub("{(%w+)}", function(k) local v = vars[k]; return v ~= nil and tostring(v) or nil end) end
    return t
end

--- Guarda el idioma aquí y en KOReader (sin el Hub). → sí/no.
function Idioma.poner(i)
    if not KOREADER[i] then return false end
    if not Comun.guardarArchivo(Comun.ruta(ARCHIVO), i .. "\n") then return false end
    cache = i
    if G_reader_settings then G_reader_settings:saveSetting("language", KOREADER[i]) end
    return true
end

--- Ajustes → Idioma · Language: el Hub primero; con su «sí», aquí y en KOReader, y KOReader se reabre.
--- alListo(ok, texto) dice lo que pasó (para la nota de Ajustes).
function Idioma.cambiar(i, alListo, intento)
    alListo = alListo or function() end
    if not KOREADER[i] then return alListo(false) end
    if i == Idioma.actual() then return alListo(true) end
    local cfg = Comun.config()
    local function aplicar()
        if not Idioma.poner(i) then return alListo(false) end
        alListo(true, Idioma.t("Listo. KOReader se reabre en español."))
        local UIManager = require("ui/uimanager")
        UIManager:scheduleIn(2, function() UIManager:restartKOReader() end)
    end
    if not cfg then return aplicar() end   -- sin llave todavía (emparejando): solo aquí
    local Red = require("tablero_red")
    local destino = Comun.ruta("idioma.json")
    local lanzado = Red.bajar{
        url = cfg.puente .. "accion",
        cuerpo = require("json").encode({ accion = "idioma", i = i }),
        cabeceras = Red.cabecerasWorker(cfg, { ["Content-Type"] = "application/json" }),
        destino = destino,
        tipo = "json",
        siempre = true,
        alListo = function(_, meta)
            local okd, r = pcall(function() return require("json").decode(Comun.leerArchivo(destino)) end)
            os.remove(destino)
            if okd and type(r) == "table" and r.ok then return aplicar() end
            if okd and type(r) == "table" and r.error then return alListo(false, tostring(r.error)) end
            alListo(false, Idioma.t(tonumber(meta and meta.codigo) and "No se pudo: el Hub no respondió, prueba otra vez." or "No se pudo: no hay internet, prueba otra vez."))
        end,
    }
    -- Otra bajada en curso (una pantalla del tablero): espera a que termine, hasta 30 s.
    if lanzado == false then
        if (intento or 0) >= 30 then return alListo(false, Idioma.t("No se pudo: el Hub no respondió, prueba otra vez.")) end
        require("ui/uimanager"):scheduleIn(1, function() Idioma.cambiar(i, alListo, (intento or 0) + 1) end)
    end
end

return Idioma

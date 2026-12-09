#!/bin/sh
# Name: Instalar el Tablero
# Versión 30 (las que siguen llegan solas).
# Author: Spacio AM
# Instala todo de una vez en un Kindle liberado con WinterBreak2 (sin KUAL ni MRPI): KOReader si falta (con KPM), el
# complemento del tablero y la carpeta del tablero. No lleva llaves: el tablero muestra un código y el Kindle recibe su llave sola.
# En un Kindle viejo (5.6.1.1, sin KPM) lo corre KUAL > Pantalla Spacio > Instalar el Tablero, con KOReader ya copiado como carpeta.
# Lo arma kindle/koreader/armar-instalador-unico.js: no lo edites a mano.
# El Kindle corre solo los primeros 400 KB de un libro .sh (Juan, 9-dic-2026: «line 8141: syntax error: unexpected end of
# file»). Esta cabecera es corta: busca este mismo archivo completo en disco, saca el cuerpo y lo corre. Si el archivo
# llegó cortado (sin su última línea), no toca nada y lo dice.
LIBRO_EN_DISCO=/mnt/us/documents/instalar-el-tablero.sh
LIBRO=""
for L in "$0" "$LIBRO_EN_DISCO" /mnt/us/extensions/pantalla-spacio/instalar-el-tablero.sh; do
  [ -f "$L" ] && [ "$(tail -n 1 "$L")" = "# Fin del instalador (versión 30)" ] && { LIBRO="$L"; break; }
done
if [ -z "$LIBRO" ]; then
  echo "NO: el libro Instalar el Tablero llegó incompleto y no toqué nada."
  echo "Cópialo otra vez y, antes de desconectar el cable, expulsa el Kindle."
  exit 1
fi
CUERPO="${TMPDIR:-/tmp}/instalar-el-tablero.$$.sh"
sed -n "/^# ===== CUERPO DEL INSTALADOR =====$/,\$p" "$LIBRO" > "$CUERPO" && sh "$CUERPO"
R=$?
rm -f "$CUERPO"
exit $R
# ===== CUERPO DEL INSTALADOR =====
OUT=/mnt/us/instalar-el-tablero.txt
KO=/mnt/us/koreader
PLUG="$KO/plugins/tablero.koplugin"
NUEVO="$PLUG.nuevo"
EXT=/mnt/us/extensions/pantalla-spacio
KPM=/var/local/kmc/bin/kpm
KPMLOG=/mnt/us/instalar-el-tablero-kpm.txt
{
  echo "== Instalar el Tablero =="
  # 0. KOReader: si falta, se lo pide a KPM (el gestor que deja el jailbreak). PROBAR EN EL KINDLE: kpm desde un libro.
  if [ ! -d "$KO/plugins" ] && [ -x "$KPM" ]; then
    echo "Falta KOReader: lo instalo con KPM (con wifi, tarda unos minutos)..."
    { "$KPM" -y update; "$KPM" -y install koreader; } > "$KPMLOG" 2>&1
    [ -d "$KO/plugins" ] && echo "KOReader: listo." || echo "KPM no pudo instalar KOReader (detalle en instalar-el-tablero-kpm.txt)."
  fi
  if [ ! -d "$KO/plugins" ]; then
    echo "NO: falta KOReader y no toqué nada."
    if [ -x "$KPM" ]; then
      echo "Escribe ;kpm install koreader en la búsqueda y vuelve a abrir este libro."
    else
      # Kindle viejo (sin KPM): KOReader se copia como carpeta desde el paquete.
      echo "Copia la carpeta koreader del paquete a la carpeta principal del Kindle y vuelve a abrir este libro."
    fi
  else
    [ -f "$KO/reader.lua" ] && [ -f "$KO/koreader.sh" ] || echo "OJO: la carpeta koreader parece incompleta: si KOReader no abre, cópiala otra vez entera."
    # 1. El complemento del tablero en KOReader
    rm -rf "$NUEVO"
    mkdir -p "$NUEVO"
    cat > "$NUEVO/_meta.lua" <<'FIN_TABLERO_KOREADER'
return {
    fullname = "Tablero Spacio",
    description = [[La pantalla de inicio de Spacio AM: el tablero del Hub acostado, el Arte mientras carga y la biblioteca Libros.]],
}
FIN_TABLERO_KOREADER
    cat > "$NUEVO/main.lua" <<'FIN_TABLERO_KOREADER'
--[[
Tablero Spacio (Spacio AM, 29-nov-2026, Ronda 3: KOReader como «sistema» del tablero del Kindle de Juan).
· Se abre desde el menú de KOReader (Herramientas › Tablero Spacio), con un gesto (acción «Tablero Spacio» en
  Toques y gestos) y solo al iniciar KOReader (se puede apagar en el mismo menú).
· Ronda 5 (Juan, 29-nov: «KOReader como pantalla por defecto»): con «Abrir KOReader al prender y al cargar», tablero.sh
  de KUAL abre KOReader al prender el Kindle y al conectar el cargador (Comun.autoPoner), y la pantalla de descanso de
  KOReader muestra la imagen Reposo de Spacio (Comun.descansoPoner). Las pantallas del menú se abren en el tablero
  (dibujadas en el Hub) y Enfoque es del Kindle (tablero_enfoque.lua).
· Pone la pantalla acostada con el logo a la derecha y muestra el tablero del Hub (tablero_pantalla.lua); Libros es la
  biblioteca (tablero_libros.lua, diseño «B + C»; datos y Listas en tablero_biblio.lua, pinceles en tablero_dibujo.lua);
  un libro se abre en el lector de KOReader y, al cerrarlo, vuelve a Libros.
· «Salir a KOReader» deja la pantalla como estaba.
· Ronda 7 · Sistema (Juan, 29-nov, tras probar la versión 3; tablero_sistema.lua):
  1. Al cerrar un libro vuelve SOLO al tablero (o a Libros si se abrió desde Libros), nunca al explorador de archivos;
     mientras se lee, «← Tablero» es lo primero del menú del lector y la esquina de arriba a la izquierda vuelve al
     tablero; la casita del explorador también.
  2. Ajustes al final del menú de la izquierda (tablero_ajustes.lua): Ir al Kindle y los Sí/No.
  3. Conectar una COMPUTADORA cierra KOReader limpio para que el Kindle abra su modo USB; al desconectar vuelve el
     tablero (tablero.sh). El cargador no cierra nada.
  Y el brillo baja poco a poco mientras nadie toca el tablero (tablero_brillo.lua); la rotación tablero ↔ Arte sigue
  con cargador y sin cargador.
El sistema del Kindle (tablero.sh de la carpeta extensions/pantalla-spacio, con o sin KUAL: #1170, en un Kindle con
WinterBreak2 no hay KUAL y la llaman el arranque, KOReader y la actualización) queda de respaldo: no pinta mientras KOReader está abierto. Lo instala el libro documents/instalar-koreader-spacio.sh
(kindle/koreader/armar-instalador-koreader.js) o, en un Kindle nuevo, el libro único «Instalar el Tablero»
(kindle/koreader/armar-instalador-unico.js). La llave se lee de pantalla.conf; nunca se escribe aquí.
#1170 T2 (Juan, 2-dic-2026): sin llave, el tablero no abre: se ve la pantalla para emparejar este Kindle (un código de 6
dígitos que el administrador principal aprueba en Ajustes → Kindle; tablero_emparejar.lua) y el Kindle guarda su llave
solo. Lo que dice el propio Kindle («Tablero Spacio», la pantalla de descanso) sale del menú del perfil (Comun.titulo).
--]]

local Device = require("device")
local Dispatcher = require("dispatcher")
local Event = require("ui/event")
local InfoMessage = require("ui/widget/infomessage")
local PluginShare = require("pluginshare")
local UIManager = require("ui/uimanager")
local WidgetContainer = require("ui/widget/container/widgetcontainer")
-- Se piden aquí (al cargar el complemento la carpeta del complemento está en package.path; después ya no).
local Comun = require("tablero_comun")
local Idioma = require("tablero_idioma")   -- 9-dic-2026: lo que dice el Kindle, en su idioma
require("tablero_red")
require("tablero_dibujo")
require("tablero_biblio")
local Pantalla = require("tablero_pantalla")
local Libros = require("tablero_libros")
local Enfoque = require("tablero_enfoque")
local Lectura = require("tablero_lectura")   -- la Lectura de la semana: temas en el tablero y el EPUB (Ronda 7)
require("tablero_guardada")   -- Ronda 9: la Lectura sin internet (guardada en el Kindle)
require("tablero_mislibros")  -- #1170 T7: los libros de su carpeta de Drive llegan solos (Kindle de familia)
local Ajustes = require("tablero_ajustes")
local Brillo = require("tablero_brillo")
local Sistema = require("tablero_sistema")
local Ota = require("tablero_ota")   -- la actualización automática (confirma la versión, reinicia y «Buscar actualización»)
local Emparejar = require("tablero_emparejar")   -- #1170 T2: sin llave, el código para aprobar este Kindle
local Screen = Device.screen

local VOLVER_HORAS = 12   -- si un libro quedó abierto más que esto, al cerrarlo ya no vuelve a Libros

-- ── El control (uno solo, vive mientras KOReader esté abierto) ──

local App = { widget = nil, giro_previo = nil }

--- La interfaz de KOReader que está abajo (la biblioteca o el lector), para girarla como lo hace KOReader.
local function interfaz()
    local FileManager = require("apps/filemanager/filemanager")
    local ReaderUI = require("apps/reader/readerui")
    return FileManager.instance or ReaderUI.instance
end

--- Gira la pantalla como DeviceListener (evento SetRotationMode a la interfaz de abajo, que se vuelve a armar).
local function girarA(modo)
    if Screen:getRotationMode() == modo then return end
    local ui = interfaz()
    if ui then ui:handleEvent(Event:new("SetRotationMode", modo)) else Screen:setRotationMode(modo) end
    if Screen:getRotationMode() ~= modo then Screen:setRotationMode(modo) end
end

function App:acostar()
    if self.giro_previo == nil then self.giro_previo = Screen:getRotationMode() end
    girarA(Comun.giro())   -- PROBAR EN EL KINDLE: que 3 deje el logo a la derecha en el Paperwhite 2
end

function App:cerrarActual()
    local w = self.widget
    self.widget = nil
    if w then UIManager:close(w) end
end

--- Un widget del tablero se cerró solo (p. ej. se abrió un libro): si ya no queda ninguno, el brillo vuelve.
function App:olvidar(w)
    if self.widget == w then self.widget = nil; Brillo.parar() end
end

--- Muestra un widget del tablero: cada toque devuelve el brillo y empieza a contar para bajarlo (tablero_brillo.lua).
function App:ponerWidget(w)
    self.widget = Brillo.vigilar(w)
    UIManager:show(self.widget, "full")
    Brillo.empezar()
end

function App:mostrar(Clase)
    self:cerrarActual()
    self:acostar()
    self:ponerWidget(Clase:new{ app = self })
end

--- El tablero; sin llave (y con la dirección del Worker), la pantalla para emparejar este Kindle.
function App:abrirTablero()
    if Emparejar.hayQue() then return self:mostrar(Emparejar) end
    self:mostrar(Pantalla)
end
function App:abrirLibros() self:mostrar(Libros) end
function App:abrirEnfoque() self:mostrar(Enfoque) end
function App:abrirAjustes() self:mostrar(Ajustes) end

--- Una pantalla del menú que dibuja el Hub (Spacio, Casa, Música, Lectura, Familia, Ciudades), o Ajustes (del Kindle:
--- así la abre también el menú de Libros y Enfoque, que manda aquí lo que no es suyo).
function App:abrirVista(vista)
    if vista == "ajustes" then return self:abrirAjustes() end
    if not Comun.esVistaHub(vista) then return end
    if Emparejar.hayQue() then return self:mostrar(Emparejar) end
    if self.widget and self.widget.name == "tablero_spacio" and self.widget.irA then return self.widget:irA(vista) end
    self:cerrarActual()
    self:acostar()
    self:ponerWidget(Pantalla:new{ app = self, vista = vista })
end

--- «Abrir» en Lectura: el EPUB de la Lectura de la semana (bajado del Hub) en el lector de KOReader.
function App:abrirLectura() return Lectura.abrir(self) end

function App:abrirLibro(ruta)
    PluginShare.tablero_volver = os.time()
    self:cerrarActual()
    Brillo.parar()   -- mientras se lee, el brillo es el de Juan
    local ReaderUI = require("apps/reader/readerui")
    -- El lector usa su propio giro (el de cada libro, o el de siempre de KOReader). -- PROBAR EN EL KINDLE
    -- seamless = true: KOReader no muestra el aviso «Abriendo archivo '…'» (InfoMessage invisible en
    -- showReaderCoroutine) ni hace el parpadeo al abrir. Juan, 29-nov: «demasiado técnico y poco estético».
    ReaderUI:showReader(ruta, nil, true)
end

function App:salir()
    PluginShare.tablero_volver = nil
    self:cerrarActual()
    Brillo.parar()
    if self.giro_previo ~= nil then girarA(self.giro_previo) end
    self.giro_previo = nil
    UIManager:setDirty("all", "full")
end

-- ── Ronda 7 · Sistema ──

--- Mientras se lee: cierra el libro (KOReader guarda dónde ibas) y vuelve al tablero. Fuera del lector, abre el tablero.
function App:volverDelLibro()
    local ReaderUI = require("apps/reader/readerui")
    local r = ReaderUI.instance
    if not r or not r.document then return self:abrirTablero() end
    PluginShare.tablero_ir = "tablero"   -- aunque el libro se haya abierto desde Libros: Juan pidió el tablero
    UIManager:nextTick(function()
        if r.menu and r.menu.onTapCloseMenu then pcall(function() r.menu:onTapCloseMenu() end) end
        r:onHome()   -- onClose (guarda) + showFileManager → el complemento en el explorador abre el tablero
    end)
end

--- Ajustes · «Ir al Kindle»: cierra KOReader y deja la pantalla normal del Kindle.
function App:irAlKindle() Sistema.irAlKindle(self, false) end

--- Ajustes · «Explorador de archivos de KOReader»: el explorador, sin que vuelva el tablero solo.
function App:explorador()
    local ReaderUI = require("apps/reader/readerui")
    local r = ReaderUI.instance
    self:salir()
    if r and r.document then
        PluginShare.tablero_explorador = true   -- el explorador que arma KOReader al cerrar el libro se queda
        UIManager:nextTick(function() r:onHome() end)
    else
        local FileManager = require("apps/filemanager/filemanager")
        if not FileManager.instance and FileManager.showFiles then PluginShare.tablero_explorador = true; FileManager:showFiles() end
    end
end

--- «Abrir KOReader al prender y al cargar»: koreader.auto, el arranque, el vigilante y la pantalla de descanso de Spacio.
function App:ponerAuto(si)
    Comun.autoPoner(si)
    Comun.descansoPoner(si)
    if si then G_reader_settings:saveSetting("tablero_spacio_al_iniciar", true) end
end

function App:version() return Ota.versionInstalada() end
function App:buscarActualizacion() Ota.buscar() end

-- ── El complemento (KOReader crea uno en la biblioteca y otro en el lector) ──

local Tablero = WidgetContainer:extend{
    name = "tablero",
    is_doc_only = false,
}

function Tablero:onDispatcherRegisterActions()
    Dispatcher:registerAction("tablero_spacio_abrir", { category = "none", event = "TableroSpacioAbrir", title = Comun.titulo(), general = true })
    Dispatcher:registerAction("tablero_spacio_libros", { category = "none", event = "TableroSpacioLibros", title = Idioma.t("Libros ({titulo})", { titulo = Comun.titulo() }), general = true })
    Dispatcher:registerAction("tablero_spacio_volver", { category = "none", event = "TableroSpacioVolver", title = Idioma.t("← Tablero (cierra el libro)"), general = true })
end

function Tablero:init()
    self:onDispatcherRegisterActions()
    -- «← Tablero» primero en el menú: la primera pestaña y la del ☰, en el lector y en el explorador.
    Sistema.primeroEnMenu("ui/elements/reader_menu_order", "navi", "tablero_volver")
    Sistema.primeroEnMenu("ui/elements/reader_menu_order", "main", "tablero_volver_menu")
    Sistema.primeroEnMenu("ui/elements/filemanager_menu_order", "filemanager_settings", "tablero_volver")
    if self.ui and self.ui.menu then self.ui.menu:registerToMainMenu(self) end
    Sistema.vigilarUsb(App)   -- una vez por KOReader: si llega una computadora, cierra limpio (tablero_sistema.lua)
    -- En el lector: el menú y la esquina (onReaderReady).
    Ota.alIniciar()
    if not self.ui or self.ui.document then return end
    Sistema.casita(self.ui, function() App:abrirTablero() end)
    -- En el explorador. Al cerrar un libro KOReader lo arma otra vez: vuelve a Libros si el libro se abrió desde Libros;
    -- si no, al tablero. Nunca se queda en el explorador, salvo que Juan lo pida en Ajustes.
    local t, ir = PluginShare.tablero_volver, PluginShare.tablero_ir
    PluginShare.tablero_volver, PluginShare.tablero_ir = nil, nil
    if PluginShare.tablero_explorador then
        PluginShare.tablero_explorador = nil
    elseif ir ~= "tablero" and t and os.time() - t < VOLVER_HORAS * 3600 then
        UIManager:nextTick(function() App:abrirLibros() end)
    elseif PluginShare.tablero_arranco then
        if ir == "tablero" or Comun.alIniciar() then UIManager:nextTick(function() App:abrirTablero() end) end
    else
        PluginShare.tablero_arranco = true
        -- Recién instalado con «Abrir KOReader al prender y al cargar»: también la pantalla de descanso de Spacio.
        if Comun.autoActivo() and G_reader_settings:hasNot("tablero_spacio_descanso") then Comun.descansoPoner(true) end
        if Comun.alIniciar() then UIManager:nextTick(function() App:abrirTablero() end) end
    end
end

--- Dentro del lector, «Tablero Spacio» cierra el libro y vuelve al tablero (antes lo ponía encima del libro).
function Tablero:onTableroSpacioAbrir()
    if self.ui and self.ui.document then App:volverDelLibro() else App:abrirTablero() end
    return true
end
function Tablero:onTableroSpacioLibros() App:abrirLibros(); return true end
function Tablero:onTableroSpacioVolver() App:volverDelLibro(); return true end

--- El lector ya armó sus toques: la esquina de arriba a la izquierda vuelve al tablero.
function Tablero:onReaderReady()
    if self.ui and self.ui.document then Sistema.esquina(self.ui, function() App:volverDelLibro() end) end
end

--- Un cable (cargador o computadora): unos segundos se mira más seguido si es una computadora. No se queda con el
--- evento (los demás complementos también lo reciben). Los dos avisos del cargador ponen al día Comun.enchufado (también
--- con un libro abierto, sin el tablero a la vista).
function Tablero:onCharging() Comun.alCargador(true); Sistema.alConectar() end
function Tablero:onNotCharging() Comun.alCargador(false) end

--- Al dormirse, el brillo de Juan (dormido no se cuenta y KOReader no guarda el bajado); al despertar, si se ve el
--- tablero, se cuenta otra vez. -- PROBAR EN EL KINDLE: que Suspend y Resume lleguen al complemento.
function Tablero:onSuspend() Brillo.parar() end
function Tablero:onResume() if App.widget then Brillo.empezar() end end

--- La ayuda, con los nombres del perfil de este Kindle (Comun.titulo y Comun.nombre: el del Hub).
local function ayuda()
    return Comun.titulo() .. "\n\n" .. Idioma.t("· El tablero del Hub, acostado con el logo a la derecha. Con el cargador puesto (cargando o ya lleno) no se duerme y pasa del tablero al Arte y vuelve (los minutos los manda el Hub). Tocar el Arte vuelve al tablero.\n· Menú de la izquierda: Inicio = el tablero; Libros, {spacio}, Casa, Música, Lectura, Familia, Enfoque y Ciudades abren su pantalla (Casa y Música tienen botones). Ajustes, al final: Ir al Kindle, los Sí/No y Buscar actualización.\n· Mantén el dedo en el tablero para ir a Libros, actualizar o salir a KOReader.\n· En Libros: la colección con «Ver todo» y «Listas», y filas (Seguir leyendo, las que sugiere el Hub, Recién agregados, Lo más leído y tus listas). ‹ › o deslizar pasa de página. El ⋮ de una portada la agrega a una lista. Al cerrar un libro vuelves a Libros.\n· Al cerrar un libro vuelves al tablero. Mientras lees: «← Tablero» primero en el menú, o toca la esquina de arriba a la izquierda.\n· Si conectas la computadora, el tablero se cierra para que el Kindle abra su modo USB; al desconectar vuelve solo.\n· La llave se lee de pantalla.conf. Un Kindle sin llave muestra un código: apruébalo en la app de Alma, Ajustes → Kindle, y el Kindle guarda su llave solo.", { spacio = Comun.nombre("spacio") })
end

function Tablero:addToMainMenu(menu_items)
    local volver = {
        text = Idioma.t("← Tablero"),
        callback = function() if self.ui and self.ui.document then App:volverDelLibro() else App:abrirTablero() end end,
    }
    menu_items.tablero_volver = volver
    if self.ui and self.ui.document then
        menu_items.tablero_volver_menu = { text = volver.text, callback = volver.callback }
    end
    local marca = Comun.marca()
    menu_items.tablero_spacio = {
        text = Comun.titulo(),
        sorting_hint = "tools",
        sub_item_table = {
            { text = Idioma.t("Abrir el tablero"), callback = volver.callback },
            { text = Idioma.t("Libros"), callback = function() App:abrirLibros() end },
            { text = Idioma.t("Enfoque (prioridad de hoy)"), callback = function() App:abrirEnfoque() end },
            { text = Idioma.t("Ajustes del tablero"), callback = function() App:abrirAjustes() end },
            {
                text = Idioma.t("Abrir KOReader al prender y al cargar"),
                checked_func = function() return Comun.autoActivo() end,
                callback = function()
                    local si = not Comun.autoActivo()
                    App:ponerAuto(si)
                    UIManager:setDirty("all", "full")
                    UIManager:show(InfoMessage:new{ text = si and (marca ~= "" and Idioma.t("Listo: KOReader se abre solo al prender el Kindle y al conectar el cargador, y al dormirse muestra la pantalla de {marca}.", { marca = marca })
                        or Idioma.t("Listo: KOReader se abre solo al prender el Kindle y al conectar el cargador, y al dormirse muestra la pantalla del tablero."))
                        or Idioma.t("Listo: el Kindle vuelve a su sistema; KOReader se abre desde su libro en la biblioteca (o desde KUAL, si lo tiene)."), timeout = 5 })
                end,
            },
            {
                text = marca ~= "" and Idioma.t("Pantalla de descanso de {marca}", { marca = marca }) or Idioma.t("Pantalla de descanso del tablero"),
                checked_func = function() return Comun.descansoActivo() end,
                callback = function() Comun.descansoPoner(not Comun.descansoActivo()) end,
            },
            {
                text = Idioma.t("Abrir el tablero al iniciar KOReader"),
                checked_func = function() return Comun.alIniciar() end,
                callback = function() G_reader_settings:saveSetting("tablero_spacio_al_iniciar", not Comun.alIniciar()) end,
            },
            {
                text = Idioma.t("Logo a la izquierda (girar al otro lado)"),
                checked_func = function() return Comun.giro() == Comun.GIRO_LOGO_IZQUIERDA end,
                callback = function()
                    local nuevo = Comun.giro() == Comun.GIRO_LOGO_IZQUIERDA and Comun.GIRO_LOGO_DERECHA or Comun.GIRO_LOGO_IZQUIERDA
                    G_reader_settings:saveSetting("tablero_spacio_giro", nuevo)
                end,
            },
            {
                text = Idioma.t("Tocar la esquina de arriba a la izquierda del libro vuelve al tablero"),
                checked_func = function() return Sistema.esquinaActiva() end,
                callback = function() G_reader_settings:saveSetting("tablero_spacio_esquina", not Sistema.esquinaActiva()) end,
            },
            Ota.itemMenu(),
            {
                text = Idioma.t("Cómo se usa"),
                keep_menu_open = true,
                callback = function() UIManager:show(InfoMessage:new{ text = ayuda() }) end,
            },
        },
    }
end

return Tablero
FIN_TABLERO_KOREADER
    cat > "$NUEVO/tablero_comun.lua" <<'FIN_TABLERO_KOREADER'
--[[
Tablero Spacio · lo común (Spacio AM, 29-nov-2026, Ronda 3).
La configuración (la llave y el Worker, leídos de pantalla.conf), las carpetas, las zonas del menú, los minutos de la
rotación, «no dormirse» mientras está enchufado (Comun.enchufado), el giro de la pantalla y la lista de libros.
La llave de la pantalla se lee de pantalla.conf y viaja solo en el encabezado X-Kindle-Llave (tablero_red.lua). Se
escribe una sola vez, al emparejar este Kindle (#1170 T2: Comun.guardarLlave, desde tablero_emparejar.lua), y solo cambia
la línea LLAVE=; nunca se muestra ni va a un registro.
Lo que dice el propio Kindle (los nombres del menú, la marca) sale del menú del perfil que manda el Hub (Comun.ponerMenu).
Lo marcado «-- PROBAR EN EL KINDLE» no se pudo confirmar leyendo el código de KOReader.
--]]

local Comun = {}

-- Dónde vive la llave: la misma de la extensión KUAL «Pantalla Spacio»; si no está, una copia en settings de KOReader.
Comun.CONFIGS = {
    "/mnt/us/extensions/pantalla-spacio/config/pantalla.conf",
    "/mnt/us/koreader/settings/tablero-spacio.conf",
}
-- La extensión KUAL «Pantalla Spacio»: su tablero.sh abre KOReader al prender y al conectar el cargador si existe el
-- archivo koreader.auto (Ronda 5), y no pinta nada mientras KOReader está abierto.
Comun.EXT = "/mnt/us/extensions/pantalla-spacio"
Comun.AUTO = Comun.EXT .. "/config/koreader.auto"
-- Las pantallas del menú que dibuja el Hub (kindlemenu.js) y el tablero; Libros, Enfoque y Ajustes son del Kindle.
-- configurar (#1170 T4): el QR de la configuración en el celular de un Kindle de familia (la abre Ajustes; no está en el menú).
Comun.VISTAS_HUB = { tablero = true, spacio = true, casa = true, musica = true, lectura = true, familia = true, ciudades = true, configurar = true }
-- Los botones de Música (zonas de la pantalla Música y de Sonando en el Inicio) que el Worker acepta en POST /accion.
Comun.CONTROLES = { anterior = true, play = true, pausa = true, siguiente = true }
-- Inicio C (Ronda 8, Juan 30-nov-2026: «todo lo de la pantalla de inicio debe ser presionable»): cada bloque del Inicio
-- lleva a su pantalla (las zonas llegan del Hub, ktTablero_ de apps-script/kindletablero.js). «cosa» es el renglón
-- «Prioridad de hoy: …» de Para hoy (lo pinta el Kindle, tablero_pantalla.lua) y también abre Enfoque.
Comun.INICIO = { irciudades = "ciudades", irfamilia = "familia", irenfoque = "enfoque", cosa = "enfoque", irmusica = "musica",
    ircasa = "casa", irspacio = "spacio" }
-- Los libros de Juan (todos EPUB y PDF, ninguno de Amazon).
Comun.CARPETA_LIBROS = "/mnt/us/documents"
Comun.EXTENSIONES = { epub = true, pdf = true, mobi = true, azw3 = true, fb2 = true, djvu = true, cbz = true, txt = true }
Comun.MINUTOS = { tablero = 3, arte = 5 }   -- los del Hub mandan (X-Rotar-Tablero y X-Rotar-Arte)
-- El menú del tablero, en orden (KT_MENU_ de apps-script/kindletablero.js; el check revisa que sean los mismos).
-- Ronda 7 · Sistema: Ajustes al final (la pantalla es del Kindle, tablero_ajustes.lua; no pasa por el Hub).
Comun.MENU = { "inicio", "libros", "spacio", "casa", "musica", "lectura", "familia", "enfoque", "ciudades", "ajustes" }
-- Los nombres de las opciones del menú del tablero (los ids y sus rectángulos llegan del Hub en X-Tablero-Zonas).
Comun.NOMBRES = { inicio = "Inicio", libros = "Libros", spacio = "Spacio", casa = "Casa", musica = "Música",
    lectura = "Lectura", familia = "Familia", enfoque = "Enfoque", ciudades = "Ciudades", ajustes = "Ajustes" }
-- Giro de la pantalla: 3 = DEVICE_ROTATED_COUNTER_CLOCKWISE (logo a la derecha); 1 = CLOCKWISE (logo a la izquierda).
Comun.GIRO_LOGO_DERECHA = 3
Comun.GIRO_LOGO_IZQUIERDA = 1

local function limpiar(v)
    v = tostring(v or ""):gsub("\r", ""):gsub("[\"' ]", "")
    return v
end

--- Lee un archivo «NOMBRE=valor» línea por línea (nunca lo ejecuta). La última línea de cada nombre manda.
-- La hora que se ve, en 12 horas (Juan, 5-dic-2026): «5:30 p. m.». La misma forma que horaPantalla_ del Hub
-- (apps-script/horapantalla.js). La hora del Kindle; os.date("%H:%M") no se usa en pantalla (revisión «hora-24»).
function Comun.hora(t)
    local d = os.date("*t", t or os.time())
    local h = d.hour % 12
    if h == 0 then h = 12 end
    local Idioma = require("tablero_idioma")   -- perezoso: tablero_idioma pide tablero_comun
    return string.format("%d:%02d %s", h, d.min, d.hour < 12 and Idioma.t("a. m.") or Idioma.t("p. m."))
end

function Comun.leerConfTexto(texto)
    local o = {}
    for linea in (tostring(texto or "") .. "\n"):gmatch("([^\n]*)\n") do
        local k, v = linea:match("^([A-Z_]+)=(.*)$")
        if k then o[k] = limpiar(v) end
    end
    return o
end

function Comun.llaveOk(llave)
    return type(llave) == "string" and #llave == 68 and llave:match("^kdl_[0-9a-f]+$") ~= nil
end

function Comun.puenteOk(puente)
    return type(puente) == "string" and puente:match("^https://[%w%.%-]+/$") ~= nil
end

--- { llave, puente } del primer pantalla.conf con una llave bien formada; nil y el motivo si no hay.
function Comun.config()
    for _, ruta in ipairs(Comun.CONFIGS) do
        local f = io.open(ruta, "r")
        if f then
            local o = Comun.leerConfTexto(f:read("*a"))
            f:close()
            if Comun.llaveOk(o.LLAVE) then
                local Idioma = require("tablero_idioma")   -- perezoso: tablero_idioma pide tablero_comun
                if not Comun.puenteOk(o.PUENTE) then return nil, Idioma.t("La dirección PUENTE de pantalla.conf no es https://…/") end
                return { llave = o.LLAVE, puente = o.PUENTE }
            end
        end
    end
    local Idioma = require("tablero_idioma")
    return nil, Idioma.t("Este Kindle todavía no está aprobado: abre el tablero y aprueba su código en la app de Alma, Ajustes → Kindle.")
end

--- La dirección del Worker (PUENTE) y el archivo donde está, aunque todavía no haya llave (para emparejar, #1170 T2).
--- nil y el motivo si no hay.
function Comun.puente()
    for _, ruta in ipairs(Comun.CONFIGS) do
        local f = io.open(ruta, "r")
        if f then
            local o = Comun.leerConfTexto(f:read("*a"))
            f:close()
            if Comun.puenteOk(o.PUENTE) then return o.PUENTE, ruta end
        end
    end
    local Idioma = require("tablero_idioma")
    return nil, Idioma.t("Falta pantalla.conf: abre otra vez el libro «Instalar el Tablero».")
end

--- #1170 T2 · Emparejar: guarda la llave aprobada en el pantalla.conf donde está PUENTE. Cambia solo la línea LLAVE= (lo
--- demás queda igual) y lo cambia de un golpe (archivo .nuevo y rename). Devuelve true si quedó.
function Comun.guardarLlave(llave)
    if not Comun.llaveOk(llave) then return false end
    local _, ruta = Comun.puente()
    if not ruta then return false end
    local f = io.open(ruta, "r")
    local texto = f and f:read("*a") or ""
    if f then f:close() end
    local l = {}
    for linea in (texto:gsub("\r", "") .. "\n"):gmatch("([^\n]*)\n") do
        if not linea:match("^LLAVE=") then l[#l + 1] = linea end
    end
    while #l > 0 and l[#l] == "" do l[#l] = nil end
    l[#l + 1] = "LLAVE=" .. llave
    if not Comun.guardarArchivo(ruta, table.concat(l, "\n") .. "\n") then return false end
    local c = Comun.config()
    return c ~= nil and c.llave == llave
end

-- ── Lo que dice el propio Kindle según el perfil (#1170 T2) ──
-- El Hub manda el menú del perfil (X-Tablero-Menu, y al aprobar el código): «inicio:Inicio;…;spacio:Mi%20tablero;…» y,
-- si ese Kindle ve Spacio, «marca:Spacio». Se guarda en menu.txt (la caché del complemento) para usarlo sin red.
local etiquetas = nil   -- id → texto; false = no hay menú del Hub (las de Comun.NOMBRES y la marca Spacio)
local function desdeHex(t) return (t:gsub("%%(%x%x)", function(h) return string.char(tonumber(h, 16)) end)) end
--- El texto del menú → { id = etiqueta } (solo ids conocidos y «marca»; textos de 1 a 40 letras sin controles), o nil.
function Comun.leerMenu(texto)
    local o, n = {}, 0
    for id, et in tostring(texto or ""):gmatch("([a-z]+):([%w%%%._%-]+)") do
        if Comun.NOMBRES[id] or id == "marca" then
            local t = desdeHex(et)
            if #t >= 1 and #t <= 40 and not t:find("[%c<>]") then o[id] = t; n = n + 1 end
        end
    end
    return n > 0 and o or nil
end
--- Guarda el menú del perfil que mandó el Hub (si cambió). Devuelve true si se entendió.
function Comun.ponerMenu(texto)
    local o = Comun.leerMenu(texto)
    if not o then return false end
    etiquetas = o
    pcall(function()
        local ruta = Comun.ruta("menu.txt")
        if Comun.leerArchivo(ruta) ~= texto then
            Comun.guardarArchivo(ruta, texto)
            Comun.olvidarTiras()   -- otras etiquetas: el menú dibujado por el Hub para Libros, Enfoque y Ajustes se pide otra vez
        end
    end)
    return true
end
local function lasEtiquetas()
    if etiquetas == nil then
        local ok, o = pcall(function() return Comun.leerMenu(Comun.leerArchivo(Comun.ruta("menu.txt"))) end)
        etiquetas = (ok and o) or false
    end
    return etiquetas or nil
end
--- Olvida el menú guardado (las pruebas; y al cambiar de llave).
function Comun.olvidarMenu()
    etiquetas = false
    pcall(function() os.remove(Comun.ruta("menu.txt")) end)
end
--- La marca que dice el propio Kindle: «Spacio» en el del principal (y si el Hub todavía no mandó el menú); nada en uno
--- de familia.
function Comun.marca()
    local e = lasEtiquetas()
    if not e then return "Spacio" end
    return e.marca or ""
end
--- «Tablero Spacio» o, en un Kindle de familia, «Tablero».
function Comun.titulo()
    local m = Comun.marca()
    local Idioma = require("tablero_idioma")
    return m ~= "" and Idioma.t("Tablero {marca}", { marca = m }) or Idioma.t("Tablero")
end

--- Las zonas «id:x,y,w,h;…» (ktZonasMenu_ del Hub) → lista { id, x, y, w, h }. Lo mal formado se ignora.
function Comun.leerZonas(texto)
    local l = {}
    for id, x, y, w, h in tostring(texto or ""):gmatch("([a-z][a-z0-9]*):(%d+),(%d+),(%d+),(%d+)") do
        local z = { id = id, x = tonumber(x), y = tonumber(y), w = tonumber(w), h = tonumber(h) }
        if z.w > 0 and z.h > 0 then l[#l + 1] = z end
    end
    return l
end

--- Las zonas del menú de la izquierda, con la misma cuenta que ktZonasMenu_ del Hub (lienzo de 1024 x 758, menú de 96 de
--- ancho, un renglón por cada id de Comun.MENU), para una imagen acostada de w x h.
function Comun.zonasMenu(w, h)
    local U = math.min(w / 1024, h / 758)
    local ox, oy, ih = (w - 1024 * U) / 2, (h - 758 * U) / 2, 758 / #Comun.MENU
    local r = function(v) return math.floor(v + 0.5) end
    local l = {}
    for i, id in ipairs(Comun.MENU) do
        local x0, y0, y1 = r(ox), r(oy + (i - 1) * ih * U), r(oy + i * ih * U)
        l[#l + 1] = { id = id, x = x0, y = y0, w = r(ox + 96 * U) - x0, h = y1 - y0 }
    end
    return l
end

--- Si a una pantalla acostada del Hub le llegaron las zonas sin el menú (Juan, 4-dic-2026: «el botón de settings no
--- funciona»: un Worker viejo tiraba TODAS las zonas de la Lectura por una sola con otra forma), se le ponen las del menú:
--- todas las pantallas acostadas del Hub lo tienen a la izquierda. Si ya trae alguna del menú, se deja como llegó.
function Comun.conMenu(zonas, w, h)
    local menu = {}
    for _, id in ipairs(Comun.MENU) do menu[id] = true end
    for _, z in ipairs(zonas or {}) do if menu[z.id] then return zonas end end
    local l = {}
    for _, z in ipairs(Comun.zonasMenu(w, h)) do l[#l + 1] = z end
    for _, z in ipairs(zonas or {}) do l[#l + 1] = z end
    return l
end

-- ── Un solo menú (Juan, 5-dic-2026: «al presionar Enfoque se cambia el menú, se ponen otras opciones, iconos
-- diferentes»; «no me deja hacer tap en … Ajustes») ──
-- Libros, Enfoque y Ajustes son del Kindle, pero su menú de la izquierda es el MISMO que dibuja el Hub: la tira que el
-- Hub dibuja con esa opción marcada (vista «menu», kpMenuTira_ de apps-script/kindlepantalla.js), guardada aquí. Mientras
-- no llega, el Kindle lo dibuja con la misma medida y los mismos grises. Y en todas las pantallas, un toque en la franja
-- del menú va a la opción de ese renglón por esta misma cuenta (Comun.zonasMenu), lleguen como lleguen las zonas.
Comun.TIRAS = { libros = true, enfoque = true, ajustes = true }
function Comun.archivoTira(sel) return Comun.ruta("menu-" .. sel .. ".png") end
function Comun.olvidarTiras() for sel in pairs(Comun.TIRAS) do os.remove(Comun.archivoTira(sel)) end end

--- El renglón del menú (una zona de Comun.zonasMenu) bajo el punto (x, y) de una imagen acostada de w × h, o nil si el
--- punto no está en la franja del menú. Arriba del primero cuenta el primero; abajo del último, el último.
function Comun.menuEn(w, h, x, y)
    local zonas = Comun.zonasMenu(w, h)
    local z1 = zonas[1]
    if not z1 or x < 0 or x >= z1.x + z1.w then return nil end
    for i, z in ipairs(zonas) do
        if y < z.y + z.h or i == #zonas then return z end
    end
end

-- ── Diagnóstico para el Hub (Juan, 5-dic-2026): lo que no se puede ver sin el Kindle en la mano. Va en X-Kindle-Diag
-- (Red.cabecerasWorker) y el Hub lo guarda junto a la versión de ese Kindle (robot kindle_versiones). Nada personal: el
-- resultado de la última búsqueda de actualización, cómo vio la red tablero.sh y los últimos toques (pantalla:zona@x,y).
Comun.toques = {}
local function diagLimpio(t, max)
    t = tostring(t or ""):lower():gsub("á", "a"):gsub("é", "e"):gsub("í", "i"):gsub("ó", "o"):gsub("ú", "u"):gsub("ñ", "n")
    return (t:gsub("[^a-z0-9 =:,@%._%-]", ""):sub(1, max))
end
function Comun.anotarToque(vista, id, x, y)
    local t = Comun.toques
    t[#t + 1] = diagLimpio(vista, 12) .. ":" .. diagLimpio(id or "-", 12) .. "@" .. math.floor(tonumber(x) or 0) .. "," .. math.floor(tonumber(y) or 0)
    while #t > 6 do table.remove(t, 1) end
end
-- Las fotos de la Lectura (Juan, 4-dic-2026: «la lectura no está actualizando las imágenes»): cuántas llegaron, cuántas
-- no y el último código del Worker (o «red» si no hubo respuesta).
Comun.fotos = { si = 0, no = 0, ultimo = "-" }
function Comun.anotarFoto(ok, meta)
    local f = Comun.fotos
    if ok then f.si = f.si + 1 else f.no = f.no + 1; f.ultimo = diagLimpio(meta and meta.codigo or "red", 6) end
end
function Comun.diag()
    local ota = (Comun.leerArchivo(Comun.EXT .. "/cache/ota/resultado") or ""):match("^[^\n]*") or ""
    local red = (Comun.leerArchivo(Comun.EXT .. "/cache/ota/red.txt") or ""):match("^[^\n]*") or ""
    local f = Comun.fotos
    return ("ota=" .. diagLimpio(ota, 90) .. ";red=" .. diagLimpio(red, 70) .. ";f=" .. f.si .. ":" .. f.no .. ":" .. f.ultimo
        .. ";t=" .. table.concat(Comun.toques, " ")):sub(1, 300)
end

--- La zona que contiene el punto (x, y) en píxeles de la imagen, o nil.
function Comun.zonaEn(zonas, x, y)
    for _, z in ipairs(zonas or {}) do
        if x >= z.x and x < z.x + z.w and y >= z.y and y < z.y + z.h then return z end
    end
    return nil
end

--- Como zonaEn, pero un toque que cae cerca de una zona (hasta «margen» píxeles fuera de su borde) también cuenta: el dedo
--- en el e-ink no es exacto. Si hay varias cerca, la más cercana.
function Comun.zonaCerca(zonas, x, y, margen)
    local z = Comun.zonaEn(zonas, x, y)
    if z or not margen or margen <= 0 then return z end
    local mejor, dist
    for _, c in ipairs(zonas or {}) do
        local dx = math.max(c.x - x, 0, x - (c.x + c.w - 1))
        local dy = math.max(c.y - y, 0, y - (c.y + c.h - 1))
        local d = math.max(dx, dy)
        if d <= margen and (not dist or d < dist) then mejor, dist = c, d end
    end
    return mejor
end

--- Un boleto de botones de Casa bien formado (8 hexadecimales en minúscula, X-Boleto).
function Comun.boletoOk(b)
    return type(b) == "string" and #b == 8 and b:match("^[0-9a-f]+$") ~= nil
end

--- Una zona de Casa (Ronda 6 · Casa C, por dispositivo), o nil:
--- «d3e» → { i = 3, letra = "e" }: el dispositivo 3 del boleto y su control (e prender, a apagar, m −, s +, r seguir la
---         música, z pausa, x parar toda la casa). Manda algo a la casa: va con el boleto.
--- «d3c4» → { i = 3, letra = "c4" }: el color 4 de la paleta fija (Ronda 7, colores de la luz); también con el boleto.
--- «p2», «vista», «pgant», «pgsig», «col3» → { nav = id }: la pestaña, la vista, la página o abrir los colores de la
---         luz 3; solo cambia lo que se ve.
--- «actualizar» → { actualizar = true }: preguntarle a Google cómo está todo (sin boleto: no manda nada a la casa).
function Comun.zonaCasa(id)
    id = tostring(id or "")
    local n, l = id:match("^d(%d%d?)([eamsrzx])$")
    if n then return { i = tonumber(n), letra = l } end
    n, l = id:match("^d(%d%d?)(c[0-7])$")
    if n then return { i = tonumber(n), letra = l } end
    if id:match("^p%d$") or id == "vista" or id == "pgant" or id == "pgsig" or id:match("^col%d%d?$") then return { nav = id } end
    if id == "actualizar" then return { actualizar = true } end
    return nil
end
-- Lo que dice la nota mientras va la orden (la tarjeta tocada se queda marcada). Se dice con Comun.casaDice (en el idioma
-- del Kindle).
Comun.CASA_DICE = { e = "Prendiendo…", a = "Apagando…", m = "Cambiando…", s = "Cambiando…", r = "Poniendo la música…", z = "Pausando…", x = "Parando la música en toda la casa…" }
for k = 0, 7 do Comun.CASA_DICE["c" .. k] = "Cambiando el color…" end
--- Lo que dice la nota para la letra de Casa, en el idioma del Kindle (nil si no hay).
function Comun.casaDice(letra)
    local t = Comun.CASA_DICE[letra]
    return t and require("tablero_idioma").t(t) or nil
end

--- Las huellas cortas de los dispositivos de Casa («a1b2c3,d4e5f6», X-Casa-Firmas) → lista en el orden del boleto.
function Comun.leerFirmas(texto)
    local l = {}
    for f in tostring(texto or ""):gmatch("[0-9a-f]+") do if #f == 6 then l[#l + 1] = f end end
    return l
end

--- Un reloj con fracciones de segundo (para ignorar dobles toques); sin LuaSocket, el de segundos.
function Comun.ahora()
    local ok, socket = pcall(require, "socket")
    if ok and type(socket) == "table" and socket.gettime then return socket.gettime() end
    return os.time()
end

-- Las pantallas que se adelantan en segundo plano: las más tocadas primero (G_reader_settings «tablero_spacio_usos»);
-- mientras no haya cuentas, este orden.
Comun.ADELANTAR = { "tablero", "casa", "musica", "spacio", "familia", "ciudades", "lectura" }
function Comun.contarUso(vista)
    if not Comun.esVistaHub(vista) then return end
    local u = G_reader_settings:readSetting("tablero_spacio_usos")
    if type(u) ~= "table" then u = {} end
    u[vista] = math.min(9999, (tonumber(u[vista]) or 0) + 1)
    G_reader_settings:saveSetting("tablero_spacio_usos", u)
end
--- Las vistas para adelantar, de la más usada a la menos (empates: el orden de Comun.ADELANTAR).
function Comun.masUsadas()
    local u = G_reader_settings:readSetting("tablero_spacio_usos")
    if type(u) ~= "table" then u = {} end
    local l, pos = {}, {}
    for i, v in ipairs(Comun.ADELANTAR) do l[i] = v; pos[v] = i end
    table.sort(l, function(a, b)
        local na, nb = tonumber(u[a]) or 0, tonumber(u[b]) or 0
        if na ~= nb then return na > nb end
        return pos[a] < pos[b]
    end)
    return l
end

--- El nombre de una opción del menú: el del perfil (el Hub) o, sin él, el de siempre.
function Comun.nombre(id)
    local e = lasEtiquetas()
    if e and e[id] then return e[id] end   -- el del Hub ya viene en el idioma del Kindle
    if Comun.NOMBRES[id] then return require("tablero_idioma").t(Comun.NOMBRES[id]) end
    return (tostring(id or ""):gsub("^%l", string.upper))
end

--- Minutos de 1 a 120; si no, el de siempre.
function Comun.minutos(v, def)
    v = tonumber(v)
    if v and v >= 1 and v <= 120 then return math.floor(v) end
    return def
end

--- Solo la obra ya preparada en el Hub (PNG de pie, ya girado y en gris): nada más se baja como Arte.
function Comun.arteOk(url)
    return type(url) == "string" and url:match("^https://hub%.spacioam%.com/arte/[%x%-]+%.png$") ~= nil
end

-- ── Lo que necesita KOReader (se pide al usarlo, así las pruebas cargan este archivo sin KOReader) ──

function Comun.carpeta()
    local lfs = require("libs/libkoreader-lfs")
    local base = require("datastorage"):getDataDir() .. "/cache"
    local dir = base .. "/tablero-spacio"
    if lfs.attributes(base, "mode") ~= "directory" then lfs.mkdir(base) end
    if lfs.attributes(dir, "mode") ~= "directory" then lfs.mkdir(dir) end
    return dir
end

function Comun.ruta(nombre)
    return Comun.carpeta() .. "/" .. nombre
end

function Comun.leerArchivo(ruta)
    local f = io.open(ruta, "rb")
    if not f then return nil end
    local t = f:read("*a")
    f:close()
    return t
end

function Comun.guardarArchivo(ruta, texto)
    local f = io.open(ruta .. ".nuevo", "wb")
    if not f then return false end
    f:write(texto)
    f:close()
    return os.rename(ruta .. ".nuevo", ruta)
end

function Comun.esPng(ruta)
    local t = Comun.leerArchivo(ruta)
    return t ~= nil and t:sub(1, 8) == "\137PNG\r\n\26\n"
end

-- ── El cargador: Comun.enchufado() es la ÚNICA que pregunta por él (un check de .github/kindle-koreader.js prohíbe
-- isCharging/isCharged fuera de aquí) ──
-- Juan, 2-dic-2026: «aunque esté conectado… automáticamente se bloquea la pantalla». Con el cable puesto y la batería
-- llena (98-100 %) el Kindle deja de cargar: isCharging() da 0 y powerd manda «notCharging» (libkoreader-input pasa los
-- eventos charging/notCharging de com.lab126.powerd como Charging/NotCharging), y el tablero se dormía con Reposo.
-- «Enchufado» = cargando, o con la batería llena y el cable todavía puesto.
Comun.LLENA = 95                -- «notCharging» con esta batería o más (y sin nada del núcleo que diga otra cosa): terminó de cargar
Comun.BAJA_DESENCHUFADO = 3     -- sin señal del cable: si la batería baja esto desde la más alta vista enchufado, se desenchufó
Comun.FUENTES = "/sys/class/power_supply"
Comun.CABLE_FRESCO = 10 * 60    -- lo guardado en cargador.txt vale si tiene menos de esto (KOReader que se reinicia, la OTA)
local cable = nil               -- nil = no se sabe; { max = batería más alta vista enchufado } = enchufado; false = desenchufado
local cable_leido, cable_guardado = false, nil   -- cable_guardado = { texto, hora } de lo último escrito en cargador.txt

local function primeraLinea(ruta)
    local f = io.open(ruta, "rb")
    if not f then return nil end
    local t = f:read("*l")
    f:close()
    return t and (t:gsub("%s+$", "")) or nil
end

--- Lo que dice el núcleo del cable: "si" (un cargador USB o de pared «online», o una batería en Charging, Full o
--- Not charging), "no" (una batería en Discharging y ningún cargador «online») o nil (este Kindle no lo dice).
--- PROBAR EN EL KINDLE: qué hay en /sys/class/power_supply de este modelo y qué dice con el cable puesto y lleno
--- (el Paperwhite 2 tiene max77696-battery/status, el mismo batt_status_file que lee KOReader).
function Comun.senalCable()
    local okl, lfs = pcall(require, "libs/libkoreader-lfs")
    if not okl or type(lfs) ~= "table" or lfs.attributes(Comun.FUENTES, "mode") ~= "directory" then return nil end
    local dice = nil
    -- lfs.dir devuelve el iterador y la carpeta: el iterador sin la carpeta tumba KOReader (Juan, 9-dic-2026).
    local okd, iter, carpeta = pcall(lfs.dir, Comun.FUENTES)
    if not okd then return nil end
    for n in iter, carpeta do
        if n ~= "." and n ~= ".." then
            local d = Comun.FUENTES .. "/" .. n
            local tipo, estado = primeraLinea(d .. "/type") or "", primeraLinea(d .. "/status")
            if (tipo:match("^USB") or tipo == "Mains") and primeraLinea(d .. "/online") == "1" then return "si" end
            if estado == "Charging" or estado == "Full" or estado == "Not charging" then return "si" end
            if estado == "Discharging" then dice = "no" end
        end
    end
    return dice
end

local function powerd()
    local ok, pd = pcall(function() return require("device").powerd end)
    return ok and pd or nil
end
local function capacidad(pd)
    local ok, v = pcall(function() return pd:getCapacity() end)
    return ok and tonumber(v) or nil
end
local function dicePowerd(pd, f)
    local ok, v = pcall(function() return pd[f] and pd[f](pd) end)
    return ok and v and true or false
end

-- cargador.txt: «1 <máx>» o «0», para que un KOReader que se reinicia enchufado y lleno (la OTA) no se duerma.
local function leerCable()
    if cable_leido then return end
    cable_leido = true
    local okr, ruta = pcall(Comun.ruta, "cargador.txt")
    if not okr then return end
    local lfs = require("libs/libkoreader-lfs")
    local t = lfs.attributes(ruta, "modification")
    if not t or os.time() - t >= Comun.CABLE_FRESCO then return end
    local txt = primeraLinea(ruta) or ""
    if txt == "0" then cable = false
    elseif txt:match("^1") then cable = { max = tonumber(txt:match("^1 (%d+)")) } end
end
local function guardarCable()
    local txt = type(cable) == "table" and ("1" .. (cable.max and (" " .. math.floor(cable.max)) or "")) or (cable == false and "0" or nil)
    if not txt then return end
    -- Enchufado se reescribe cada 5 min (así sigue fresco); lo demás, solo si cambió.
    if cable_guardado and cable_guardado.texto == txt and (txt == "0" or os.time() - cable_guardado.hora < 5 * 60) then return end
    pcall(function() Comun.guardarArchivo(Comun.ruta("cargador.txt"), txt .. "\n") end)
    cable_guardado = { texto = txt, hora = os.time() }
end
local function marcar(si, cap)
    if si then
        if type(cable) ~= "table" then cable = { max = cap }
        elseif cap and (not cable.max or cap > cable.max) then cable.max = cap end
    else
        cable = false
    end
    guardarCable()
    return si
end

--- ¿El cargador está puesto? Cargando (isCharging), lleno (isCharged), lo que dice el núcleo (Comun.senalCable) o, si
--- nada lo dice, lo último que se supo (Charging, o NotCharging lleno) mientras la batería no baje BAJA_DESENCHUFADO.
function Comun.enchufado()
    local pd = powerd()
    if not pd then return false end
    leerCable()
    local cap = capacidad(pd)
    if dicePowerd(pd, "isCharging") or dicePowerd(pd, "isCharged") or Comun.senalCable() == "si" then return marcar(true, cap) end
    if type(cable) == "table" then
        if cap and cable.max and cap <= cable.max - Comun.BAJA_DESENCHUFADO then return marcar(false) end
        return marcar(true, cap)
    end
    return false
end

--- Los eventos de KOReader: Charging (si = true) y NotCharging (si = false). NotCharging llega al desenchufar y también
--- al terminar de cargar con el cable puesto: se decide con el núcleo y, si no dice nada, con la batería (LLENA o más:
--- sigue enchufado y la regla de BAJA_DESENCHUFADO lo suelta si de verdad se desenchufó). Devuelve Comun.enchufado().
--- PROBAR EN EL KINDLE: que «notCharging» llegue al llenarse con el cable puesto y al desenchufar.
function Comun.alCargador(si)
    local pd = powerd()
    leerCable()
    local cap = pd and capacidad(pd)
    if si then cable = nil; return marcar(true, cap) end
    local s = Comun.senalCable()
    if s == "si" then return marcar(true, cap) end
    if s == nil and cap and cap >= Comun.LLENA then return marcar(true, cap) end
    marcar(false)
    return pd ~= nil and dicePowerd(pd, "isCharging")
end

--- Para las pruebas: olvidar lo que se supo del cable.
function Comun.olvidarCable() cable, cable_leido, cable_guardado = nil, false, nil end

-- «No dormirse» mientras está enchufado, como tablero.sh y el complemento KeepAlive de KOReader en el Kindle
-- (plugins/keepalive.koplugin: lipc-set-prop com.lab126.powerd preventScreenSaver 1 y PluginShare.keepalive).
local despierto = nil
function Comun.despierto(si)
    local UIManager = require("ui/uimanager")
    local PluginShare = require("pluginshare")
    local Device = require("device")
    if si and not despierto then
        despierto = { keepalive = PluginShare.keepalive, pausa = PluginShare.pause_auto_suspend }
        UIManager:preventStandby()
        PluginShare.pause_auto_suspend = true
        if Device:isKindle() then
            PluginShare.keepalive = true   -- así AutoSuspend no reinicia el t1 de powerd (se cuelga si lo hace)
            os.execute("lipc-set-prop com.lab126.powerd preventScreenSaver 1 >/dev/null 2>&1")
        end
    elseif not si and despierto then
        UIManager:allowStandby()
        PluginShare.pause_auto_suspend = despierto.pausa
        if Device:isKindle() then
            PluginShare.keepalive = despierto.keepalive
            -- Si Juan tenía KeepAlive encendido, se queda encendido.
            if not despierto.keepalive then os.execute("lipc-set-prop com.lab126.powerd preventScreenSaver 0 >/dev/null 2>&1") end
        end
        despierto = nil
    end
end

--- Mientras el tablero pide no dormirse, lo vuelve a decir (otro programa pudo haberlo apagado).
function Comun.reafirmar()
    if despierto and require("device"):isKindle() then
        os.execute("lipc-set-prop com.lab126.powerd preventScreenSaver 1 >/dev/null 2>&1")
    end
end

function Comun.giro()
    local v = G_reader_settings:readSetting("tablero_spacio_giro")
    return v == Comun.GIRO_LOGO_IZQUIERDA and v or Comun.GIRO_LOGO_DERECHA
end

function Comun.alIniciar()
    return G_reader_settings:nilOrTrue("tablero_spacio_al_iniciar")
end

function Comun.esVistaHub(id) return Comun.VISTAS_HUB[id] == true end

-- ── Abrir KOReader al prender y al cargar (tablero.sh de KUAL) ──

function Comun.autoActivo()
    local f = io.open(Comun.AUTO, "r")
    if f then f:close(); return true end
    return false
end

--- Prende o apaga «Abrir KOReader al prender y al cargar»: el archivo koreader.auto que mira tablero.sh, su arranque
--- con el Kindle (upstart, tablero.sh arranque_si/arranque_no) y el vigilante. SILENCIO=1: tablero.sh no escribe con
--- eips encima de KOReader. -- PROBAR EN EL KINDLE: mntroot desde KOReader (corre como root)
function Comun.autoPoner(si)
    local sh = "SILENCIO=1 sh " .. Comun.EXT .. "/bin/tablero.sh "
    if si then
        local f = io.open(Comun.AUTO, "w")
        if not f then return false end
        f:write("1\n"); f:close()
        os.execute(sh .. "arranque_si >/dev/null 2>&1")
        os.execute(sh .. "encender >/dev/null 2>&1")
    else
        os.remove(Comun.AUTO)
        os.execute(sh .. "arranque_no >/dev/null 2>&1")
    end
    return true
end

-- ── La pantalla de descanso de KOReader con la imagen de Spacio (Reposo de pie, del Hub) ──
-- KOReader la toma de una carpeta (screensaver_type «random_image» y screensaver_dir, frontend/ui/screensaver.lua): en
-- la carpeta hay una sola imagen, la nuestra. Lo de antes se guarda para devolverlo al apagar.

function Comun.carpetaDescanso()
    local lfs = require("libs/libkoreader-lfs")
    local d = Comun.carpeta() .. "/descanso"
    if lfs.attributes(d, "mode") ~= "directory" then lfs.mkdir(d) end
    return d
end
function Comun.archivoDescanso() return Comun.carpetaDescanso() .. "/spacio-reposo.png" end

function Comun.descansoActivo() return G_reader_settings:isTrue("tablero_spacio_descanso") end

local DESCANSO_CLAVES = { "screensaver_type", "screensaver_dir", "screensaver_show_message", "screensaver_img_background" }
function Comun.descansoPoner(si)
    if si then
        if not Comun.descansoActivo() then
            local previo = {}
            for _, k in ipairs(DESCANSO_CLAVES) do previo[k] = G_reader_settings:readSetting(k) end
            G_reader_settings:saveSetting("tablero_spacio_descanso_previo", previo)
        end
        G_reader_settings:saveSetting("screensaver_type", "random_image")
        G_reader_settings:saveSetting("screensaver_dir", Comun.carpetaDescanso())
        G_reader_settings:saveSetting("screensaver_show_message", false)
        G_reader_settings:saveSetting("screensaver_img_background", "white")
        G_reader_settings:saveSetting("tablero_spacio_descanso", true)
        -- Mientras no haya una bajada, la última de pantalla.sh (si la extensión la dejó).
        local pantalla = Comun.leerArchivo(Comun.EXT .. "/cache/pantalla.png")
        if pantalla and not Comun.esPng(Comun.archivoDescanso()) and pantalla:sub(1, 8) == "\137PNG\r\n\26\n" then Comun.guardarArchivo(Comun.archivoDescanso(), pantalla) end
    else
        if Comun.descansoActivo() then
            local previo = G_reader_settings:readSetting("tablero_spacio_descanso_previo") or {}
            for _, k in ipairs(DESCANSO_CLAVES) do
                if previo[k] == nil then G_reader_settings:delSetting(k) else G_reader_settings:saveSetting(k, previo[k]) end
            end
        end
        G_reader_settings:saveSetting("tablero_spacio_descanso", false)
    end
end

-- ── La Lectura de la semana en documents (Send-to-Kindle) ──

--- El archivo más nuevo cuyo nombre dice «Lectura de la semana» (sin mirar acentos, mayúsculas ni guiones bajos), o nil.
--- Ronda 7: la Lectura llega en EPUB directo del Hub (tablero_lectura.lua); este es el respaldo. Sin .azw3 ni .azw: los
--- que convierte Amazon (Send-to-Kindle) KOReader no los abre («is not supported», Juan 29-nov).
function Comun.lecturaMasReciente(carpeta)
    local lfs = require("libs/libkoreader-lfs")
    local abre = { epub = true, pdf = true, mobi = true, html = true, htm = true, txt = true }
    local mejor, t_mejor
    local function recorrer(dir, nivel)
        if nivel > 3 then return end
        local ok, iter, obj = pcall(lfs.dir, dir)
        if not ok then return end
        for f in iter, obj do
            if f ~= "." and f ~= ".." and f:sub(1, 1) ~= "." and not f:match("%.sdr$") then
                local ruta = dir .. "/" .. f
                local modo = lfs.attributes(ruta, "mode")
                if modo == "directory" then recorrer(ruta, nivel + 1)
                elseif modo == "file" and abre[Comun.extension(f)] then
                    local n = f:lower():gsub("[_%-]+", " "):gsub("\195\173", "i")
                    if n:find("lectura de la semana", 1, true) then
                        local t = lfs.attributes(ruta, "modification") or 0
                        if not t_mejor or t > t_mejor then mejor, t_mejor = ruta, t end
                    end
                end
            end
        end
    end
    recorrer(carpeta or Comun.CARPETA_LIBROS, 1)
    return mejor
end

-- ── Libros ──

function Comun.extension(ruta)
    local e = tostring(ruta or ""):match("%.([%w]+)$")
    return e and e:lower() or ""
end

--- El nombre para mostrar desde el archivo: sin carpeta, sin extensión y sin guiones bajos.
function Comun.nombreDeArchivo(ruta)
    local n = tostring(ruta or ""):gsub("^.*/", ""):gsub("%.[%w]+$", ""):gsub("[_]+", " "):gsub("%s+", " ")
    return (n:gsub("^%s+", ""):gsub("%s+$", ""))
end

--- Todos los libros de la carpeta (hasta 4 niveles), sin carpetas ocultas ni las .sdr de KOReader.
function Comun.listarLibros(carpeta)
    local lfs = require("libs/libkoreader-lfs")
    local l = {}
    local function recorrer(dir, nivel)
        if nivel > 4 or #l >= 2000 then return end
        local ok, iter, obj = pcall(lfs.dir, dir)
        if not ok then return end
        for f in iter, obj do
            if f ~= "." and f ~= ".." and f:sub(1, 1) ~= "." and not f:match("%.sdr$") then
                local ruta = dir .. "/" .. f
                local modo = lfs.attributes(ruta, "mode")
                if modo == "directory" then recorrer(ruta, nivel + 1)
                elseif modo == "file" and Comun.EXTENSIONES[Comun.extension(f)] then l[#l + 1] = ruta end
            end
        end
    end
    recorrer(carpeta or Comun.CARPETA_LIBROS, 1)
    return l
end

--- Ordena: primero lo último leído (el orden del historial de KOReader), luego el resto por nombre.
function Comun.ordenar(rutas, historial, nombre)
    local pos = {}
    for i, r in ipairs(historial or {}) do if not pos[r] then pos[r] = i end end
    nombre = nombre or Comun.nombreDeArchivo
    local clave = {}
    for _, r in ipairs(rutas) do clave[r] = nombre(r):lower() end
    table.sort(rutas, function(a, b)
        local pa, pb = pos[a], pos[b]
        if pa and pb then return pa < pb end
        if pa or pb then return pa ~= nil end
        if clave[a] ~= clave[b] then return clave[a] < clave[b] end
        return a < b
    end)
    return rutas
end

--- Las rutas del historial de KOReader (lo más reciente primero) que todavía existen.
function Comun.historial()
    local lfs = require("libs/libkoreader-lfs")
    local ok, ReadHistory = pcall(require, "readhistory")
    local l = {}
    if not ok or not ReadHistory then return l end
    pcall(function() ReadHistory:reload() end)
    for _, h in ipairs(ReadHistory.hist or {}) do
        if h.file and lfs.attributes(h.file, "mode") == "file" and Comun.EXTENSIONES[Comun.extension(h.file)] then l[#l + 1] = h.file end
    end
    return l
end

--- Cuánto va leído (0 a 1) según KOReader, o nil si nunca se abrió.
function Comun.avance(ruta)
    local ok, DocSettings = pcall(require, "docsettings")
    if not ok then return nil end
    local ok2, v = pcall(function()
        if DocSettings.hasSidecarFile and not DocSettings:hasSidecarFile(ruta) then return nil end
        return DocSettings:open(ruta):readSetting("percent_finished")
    end)
    v = ok2 and tonumber(v) or nil
    if v and v >= 0 and v <= 1 then return v end
    return nil
end

--- BookInfoManager de CoverBrowser (portadas y título ya extraídos), si está.
function Comun.bookinfo()
    local ok, BIM = pcall(require, "bookinfomanager")
    if ok and type(BIM) == "table" and BIM.getBookInfo then return BIM end
    return nil
end

return Comun
FIN_TABLERO_KOREADER
    cat > "$NUEVO/tablero_red.lua" <<'FIN_TABLERO_KOREADER'
--[[
Tablero Spacio · la red (Spacio AM, 29-nov-2026, Ronda 3).
Baja el tablero y el Arte del Worker «kindle-pantalla» SIN congelar la pantalla: el pedido corre en un proceso hijo
(ffi/util runInSubProcess, como las portadas de CoverBrowser) que escribe el archivo y sus encabezados en la carpeta del
complemento; aquí se mira cada segundo si ya terminó (isSubProcessDone) y se avisa con alListo(ok, meta).
· La llave de la pantalla va SOLO en el encabezado X-Kindle-Llave (nunca en la URL, en un registro ni en un archivo).
· La obra del Arte se baja del Hub SIN la llave ni encabezados nuestros.
· Solo pasan los encabezados de la lista (CABECERAS) y limpios; el resto se ignora.
Una sola bajada a la vez.
· Si el Worker contesta con un error en texto (el Hub no pudo dibujar), ese texto corto queda en meta.error para que la
  pantalla diga qué pasó en vez de quedarse callada (arreglos del Kindle, 29-nov).
--]]

local Red = { pid = nil }

-- encabezado de la respuesta (en minúsculas, así los entrega LuaSocket) → nombre en meta
local CABECERAS = {
    ["x-rotar-tablero"] = "rotar_tablero",
    ["x-rotar-arte"] = "rotar_arte",
    ["x-horizontal"] = "horizontal",
    ["x-tablero-zonas"] = "zonas",
    ["x-boleto"] = "boleto",
    ["x-casa-firmas"] = "firmas",
    ["x-casa-revisar"] = "revisar",
    ["x-actualizado"] = "actualizado",
    ["x-modo"] = "modo",
    ["x-lectura-version"] = "lectura",       -- la Lectura de la semana (tablero_lectura.lua)
    ["x-lectura-fecha"] = "lectura_fecha",
    ["x-lectura-fotos"] = "fotos",           -- Ronda 8 · Revista: los huecos de las fotos
    ["x-tablero-menu"] = "menu",             -- #1170 T2: las etiquetas del menú según el perfil (Comun.ponerMenu)
    ["x-libro-desde"] = "libro_desde",       -- #1170 T7 · Mis libros: desde qué byte es la parte que llegó
    ["x-libro-total"] = "libro_total",       -- y cuánto mide el libro entero (tablero_mislibros.lua)
    ["content-type"] = "tipo",
}
Red.CABECERAS = CABECERAS
local ESPERA_MAX = 150   -- segundos: el Hub tarda en dibujar (el Worker corta a los 110 s)

local function limpio(v, max, fuera)
    return (tostring(v or ""):gsub(fuera or "[^%w%.,:;%-_/ ]", ""):sub(1, max or 400))
end
-- Las zonas son largas (Inicio C, Ronda 8: el menú y los bloques; Casa con sus dispositivos): hasta 80 zonas como el
-- Worker (ZONAS_OK); cortarlas en 400 dejaba botones sin zona.
local LARGO = { zonas = 2400, menu = 1600 }
-- El menú del perfil (#1170 T2) trae sus etiquetas en %XX («Mi%20tablero»): ahí sí pasa el «%».
local FUERA = { menu = "[^%w%%:;%._%-]" }
Red.limpio = limpio

--- El texto de error que mandó el Worker (texto plano corto), limpio: una línea, sin caracteres de control, hasta 160.
function Red.textoError(t)
    t = tostring(t or ""):sub(1, 400)
    if t:sub(1, 1) == "{" or t:sub(1, 1) == "<" or t:sub(1, 4) == "\137PNG" then return nil end
    t = t:gsub("%c", " "):gsub("%s+", " "):gsub("^ ", ""):gsub(" $", "")
    if #t > 160 then t = (t:sub(1, 160):gsub("[^ ]*$", "")) .. "…" end
    return t ~= "" and t or nil
end

--- meta en texto «nombre=valor» por línea (lo escribe el hijo, lo lee el padre).
function Red.metaTexto(codigo, cabeceras)
    local l = { "codigo=" .. limpio(codigo) }
    if type(cabeceras) == "table" then
        for k, v in pairs(cabeceras) do
            local n = CABECERAS[string.lower(tostring(k))]
            if n then l[#l + 1] = n .. "=" .. limpio(v, LARGO[n], FUERA[n]) end
        end
    end
    return table.concat(l, "\n") .. "\n"
end

function Red.leerMeta(texto)
    local o = {}
    for k, v in tostring(texto or ""):gmatch("([%w_]+)=([^\n]*)") do o[k] = v end
    return o
end

--- Corre en el proceso hijo: el pedido HTTPS y los dos archivos (destino.parte y destino.meta).
local function pedir(o)
    local http = require("socket.http")
    local ltn12 = require("ltn12")
    local socket = require("socket")
    local ok_su, socketutil = pcall(require, "socketutil")
    if ok_su and socketutil and socketutil.set_timeout then socketutil:set_timeout(30, 120) end
    local codigo, cabeceras = "sin-archivo", nil
    local f = io.open(o.destino .. ".parte", "wb")
    if f then
        -- PROBAR EN EL KINDLE: que LuaSec de KOReader acepte el certificado de workers.dev y de hub.spacioam.com.
        local pedido = {
            url = o.url,
            method = "GET",
            headers = o.cabeceras,
            sink = ltn12.sink.file(f),   -- ltn12 cierra el archivo al terminar
        }
        if o.cuerpo then   -- POST (Libros: los títulos y autores para clasificar)
            pedido.method = "POST"
            pedido.source = ltn12.source.string(o.cuerpo)
            pedido.headers["Content-Length"] = tostring(#o.cuerpo)
        end
        codigo, cabeceras = socket.skip(1, http.request(pedido))
        -- Ronda 9: trabajo del archivo recién bajado, aquí en el hijo (los recortes de una foto; la pantalla no se traba).
        if o.enHijo and tostring(codigo) == "200" then pcall(o.enHijo, o.destino .. ".parte") end
    end
    local m = io.open(o.destino .. ".meta.nuevo", "wb")
    if m then
        m:write(Red.metaTexto(codigo, cabeceras))
        m:close()
        os.rename(o.destino .. ".meta.nuevo", o.destino .. ".meta")
    end
end

--- Ronda 7 · Portadas oficiales: tipo "imagen" = una portada JPEG o PNG (por sus primeros bytes) de 1,5 KB o más.
function Red.esImagen(ruta)
    local f = io.open(ruta, "rb")
    if not f then return false end
    local cabeza, largo = f:read(8) or "", f:seek("end") or 0
    f:close()
    return largo >= 1500 and (cabeza:sub(1, 3) == "\255\216\255" or cabeza == "\137PNG\r\n\26\n")
end

local function terminar(o)
    Red.pid = nil
    local Comun = require("tablero_comun")
    local meta = Red.leerMeta(Comun.leerArchivo(o.destino .. ".meta"))
    os.remove(o.destino .. ".meta")
    local parte = o.destino .. ".parte"
    -- o.valido (opcional) revisa el archivo; sin él: JSON, imagen (portadas) o PNG (la Lectura: un EPUB, tablero_lectura.lua)
    local bien = meta.codigo == "200" and (o.tipo == "json" or (o.valido and o.valido(parte)) or (not o.valido and o.tipo == "imagen" and Red.esImagen(parte))
        or (not o.valido and o.tipo ~= "imagen" and Comun.esPng(parte)))
    if bien or (o.siempre and o.tipo == "json" and Comun.leerArchivo(parte)) then
        os.remove(o.destino)
        local movido = os.rename(parte, o.destino) and true or false
        bien = bien and movido
    else
        if o.tipo == "png" and meta.codigo ~= "200" then meta.error = Red.textoError(Comun.leerArchivo(parte)) end
        os.remove(parte)
    end
    if o.alListo then o.alListo(bien, meta) end
end

--- o = { url, cabeceras (tabla), destino (ruta), tipo = "png"|"json"|"imagen"|"epub"|"lote"|"libro", valido (opcional: function(ruta) → sí/no),
---       cuerpo (opcional: POST), enHijo (opcional: function(parte), corre en el proceso hijo con lo bajado), alListo = function(ok, meta) }.
--- Devuelve false si ya hay otra bajada en curso.
function Red.bajar(o)
    if Red.pid then return false end
    local UIManager = require("ui/uimanager")
    local ffiutil = require("ffi/util")
    os.remove(o.destino .. ".parte")
    os.remove(o.destino .. ".meta")
    local pid = ffiutil.runInSubProcess and ffiutil.runInSubProcess(function() pedir(o) end)
    if not pid then
        -- Sin proceso hijo (no debería pasar): se baja aquí mismo y la pantalla espera.
        pcall(pedir, o)
        UIManager:nextTick(function() terminar(o) end)
        Red.pid = "aqui"
        return true
    end
    Red.pid = pid
    local inicio = os.time()
    local mirar
    mirar = function()
        if Red.pid ~= pid then return end
        if ffiutil.isSubProcessDone(pid) then
            terminar(o)
        else
            if os.time() - inicio > ESPERA_MAX then ffiutil.terminateSubProcess(pid) end
            UIManager:scheduleIn(1, mirar)
        end
    end
    UIManager:scheduleIn(1, mirar)
    return true
end

--- Corta la bajada en curso (al cerrar el tablero o al dormirse). No avisa a nadie.
function Red.cancelar()
    local pid = Red.pid
    Red.pid = nil
    if type(pid) == "number" then
        local ffiutil = require("ffi/util")
        ffiutil.terminateSubProcess(pid)
        local UIManager = require("ui/uimanager")
        local n = 0
        local recoger
        recoger = function()   -- que no quede un zombi
            n = n + 1
            if not ffiutil.isSubProcessDone(pid) and n < 30 then UIManager:scheduleIn(1, recoger) end
        end
        UIManager:scheduleIn(1, recoger)
    end
end

--- Los encabezados para el Worker. La llave va aquí y en ningún otro lado.
function Red.cabecerasWorker(cfg, extra)
    local Comun = require("tablero_comun")
    local h = {
        ["X-Kindle-Llave"] = cfg.llave,
        ["X-Kindle-Cargando"] = Comun.enchufado() and "1" or "0",   -- enchufado, aunque ya esté lleno
    }
    local ok, bat = pcall(function() return require("device").powerd:getCapacity() end)
    if ok and tonumber(bat) then h["X-Kindle-Bateria"] = tostring(math.floor(tonumber(bat))) end
    -- La versión OTA instalada (Juan, 2-dic-2026: cada cambio del tablero llega a sus dos Kindle; el Hub lo comprueba).
    -- Solo dígitos; si no se puede leer, no va.
    local okv, ver = pcall(function() return require("tablero_ota").versionInstalada() end)
    if okv and tonumber(ver) and tonumber(ver) > 0 then h["X-Kindle-Version"] = tostring(math.floor(tonumber(ver))) end
    -- Diagnóstico (Juan, 5-dic-2026): la última actualización, la red que vio tablero.sh y los últimos toques (Comun.diag).
    local okd, dg = pcall(Comun.diag)
    if okd and type(dg) == "string" and dg ~= "" then h["X-Kindle-Diag"] = dg end
    for k, v in pairs(extra or {}) do h[k] = v end
    return h
end

return Red
FIN_TABLERO_KOREADER
    cat > "$NUEVO/tablero_pantalla.lua" <<'FIN_TABLERO_KOREADER'
--[[
Tablero Spacio · la pantalla del tablero y de las pantallas del menú (Spacio AM, 29-nov-2026, Rondas 3 y 5).
A pantalla completa y acostada (logo a la derecha): la imagen que dibuja el Hub, horizontal y sin girar
(X-Kindle-Horizontal: 1), con sus zonas táctiles (X-Tablero-Zonas). «vista» es lo que se ve: el tablero o una pantalla
del menú dibujada en el Hub (Spacio, Casa, Música, Lectura, Familia, Ciudades; kindlemenu.js). Libros y Enfoque son del
Kindle (tablero_libros.lua, tablero_enfoque.lua).
Mientras el Kindle carga no se duerme y, a los TABLERO_MIN minutos, pasa al Arte (ARTE_MIN) y vuelve al tablero; con
batería se renueva lo que se ve. Tocar el Arte vuelve al tablero. Los botones: Casa por dispositivo (Ronda 6 · Casa C:
«d3e» = el dispositivo 3 y su control; la zona y el boleto X-Boleto van al Worker, POST /accion; las pestañas, la vista
y las páginas solo piden Casa otra vez con X-Kindle-Casa; «Actualizar» y X-Casa-Revisar le piden al Hub preguntarle a
Google el estado), Música anterior/play/pausa/siguiente, Lectura: sus temas y páginas (X-Kindle-Lectura) y «Abrir» (el
EPUB; tablero_lectura.lua).
Mantener el dedo = Libros · Actualizar · Ajustes · Salir a KOReader. Sin red se queda la última imagen.
Ronda 7 · Sistema (Juan, 29-nov): la rotación tablero ↔ Arte sigue con cargador y sin cargador (antes solo cargando);
«Ajustes» (la última opción del menú, si el Hub ya la dibuja) abre la pantalla Ajustes del Kindle.
Además baja de vez en cuando la vista Reposo de pie para la pantalla de descanso de KOReader (Comun.descanso*).

Arreglos del Kindle (Juan, 29-nov: el menú «no está muy responsive» y los avisos confundían):
· Cada pantalla guarda su última imagen en disco (con sus zonas, las huellas de los botones de Casa y su boleto): al
  tocar el menú se ve ESA imagen ya mismo y la nueva llega detrás. Si nunca se bajó, el tab tocado se marca al instante
  (refresco rápido «fast» solo en el menú) y abajo dice «Abriendo …».
· En segundo plano, cuando la pantalla está quieta y alguien la tocó hace poco, se adelantan las vistas más tocadas (de
  una en una; si se toca algo, se corta).
· Los toques: un toque cerca de un botón también cuenta (MARGEN), un segundo toque igual muy seguido se ignora, el botón
  tocado se marca un momento, y los mensajes van en una nota abajo que NO tapa los toques (antes una ventana de KOReader
  se comía el toque siguiente).
· Casa: si el boleto no está (la imagen es la guardada) o venció, el toque se guarda, se baja Casa y se manda solo si el
  dispositivo sigue en la lista (misma huella o la misma imagen). Cada respuesta trae el boleto nuevo para el toque
  siguiente. Al tocar un dispositivo, su tarjeta queda marcada y la nota dice «Prendiendo…» hasta que el Hub responde;
  luego se baja Casa con el estado nuevo. Lo que se ve primero es el último estado conocido; si el Hub manda
  X-Casa-Revisar, se le pide en segundo plano que lo corrija (si cambió, Casa se baja otra vez).
· Si una pantalla no se pudo abrir, la nota dice por qué (lo que contestó el Hub) y el menú vuelve a donde estaba.
Inicio C (Ronda 8, Juan 30-nov-2026: «todo lo de la pantalla de inicio debe ser presionable»): en el tablero, cada
bloque lleva a su pantalla (Comun.INICIO: Valencia, Guatemala y el clima → Ciudades; Familia; Para hoy → Enfoque; Sonando
→ Música; Casa; Hoy en Spacio → Spacio) y ⏯ ⏭ de Sonando actúan ahí mismo, como en Música (POST /accion; luego se baja
el tablero otra vez). La una cosa de Enfoque vive solo en el Kindle: se pinta encima del renglón «cosa» de Para hoy.
Ronda 9 · Lectura sin internet (Juan, 30-nov-2026: «que esté todo precargado»): en la vista Lectura, una página guardada
en el Kindle se ve al instante desde el disco (Pantalla:verGuardada) y no se pide nada; el índice se revisa detrás. La
Lectura se guarda sola en segundo plano (tablero_guardada.lua) y el índice dice cómo va en letra chica.
#1170 T2: cada pantalla trae el menú del perfil (X-Tablero-Menu) y queda guardado (Comun.ponerMenu): «Abriendo …» y el menú
que dibuja el Kindle (Libros, Enfoque, Ajustes) dicen lo mismo que el Hub («Mi tablero» en un Kindle de familia).
Lo marcado «-- PROBAR EN EL KINDLE» no se pudo confirmar leyendo el código de KOReader.
--]]

local Blitbuffer = require("ffi/blitbuffer")
local ButtonDialog = require("ui/widget/buttondialog")
local Device = require("device")
local Font = require("ui/font")
local Geom = require("ui/geometry")
local GestureRange = require("ui/gesturerange")
local ImageWidget = require("ui/widget/imagewidget")
local InfoMessage = require("ui/widget/infomessage")
local InputContainer = require("ui/widget/container/inputcontainer")
local TextBoxWidget = require("ui/widget/textboxwidget")
local TextWidget = require("ui/widget/textwidget")
local UIManager = require("ui/uimanager")
local Comun = require("tablero_comun")
local Red = require("tablero_red")
local Idioma = require("tablero_idioma")
local Lectura = require("tablero_lectura")   -- Ronda 7: los temas de la Lectura y su EPUB
local Estado = require("tablero_estado")     -- Ronda 8: batería y wifi en el Inicio
local Guardada = require("tablero_guardada") -- Ronda 9: la Lectura sin internet (guardada en el Kindle)
local MisLibros = require("tablero_mislibros") -- #1170 T7: los libros de su carpeta de Drive (Kindle de familia)
local Screen = Device.screen

local Pantalla = InputContainer:extend{
    name = "tablero_spacio",
    covers_fullscreen = true,
    app = nil,
    vista = "tablero",
}

local REPOSO_CADA = 30 * 60   -- segundos entre dos bajadas de la imagen de descanso
local NOTA_SEG = 3            -- lo que se ve una nota («Listo: …», «No se pudo: …»)
local TOQUE_DOBLE = 0.45      -- segundos: otro toque en la misma zona antes de esto se ignora
local MARGEN = 28             -- píxeles de la imagen: un toque así de cerca de un botón también cuenta
local PULSO_SEG = 0.35        -- lo que se ve marcado el botón tocado
local BOLETO_VALE = 9 * 60    -- el boleto de Casa vale 10 min en el Hub; aquí se usa hasta 9
local ADELANTAR_SEG = 8       -- segundos de calma antes de adelantar otra vista
local ADELANTAR_VIEJA = { enchufado = 10 * 60, bateria = 30 * 60 }   -- una vista guardada más vieja que esto se adelanta
local ADELANTAR_N = 4         -- cuántas de las más tocadas se adelantan
local PARCIALES_MAX = 8       -- cada tantos cambios sin parpadeo, uno completo (limpia la tinta)
local CODIGO_VIGENTE = 10 * 60   -- un QR de «configurar» guardado más viejo que esto ya pudo vencer: no se muestra
local AL_DIA_SEG = 60         -- una imagen guardada de menos de esto no dice «Actualizando…»
local ADELANTAR_SI_TOCO = 20 * 60   -- solo se adelanta si alguien tocó la pantalla hace menos de esto (nadie mira: no gasta)
local COSA_ALTO = 90          -- Inicio C: la zona «cosa» mide 90 de diseño; su renglón va de 26 a 82 (ktInicioParaHoy_ del Hub)
local COSA_CADA = 30          -- segundos: la una cosa de Enfoque se vuelve a leer como mucho cada tanto

--- El archivo de la última imagen de una vista (el tablero conserva su nombre de siempre).
local function archivo(vista) return Comun.ruta(vista == "tablero" and "tablero.png" or ("vista-" .. vista .. ".png")) end
local function archivoMeta(vista) return Comun.ruta((vista == "tablero" and "tablero" or ("vista-" .. vista)) .. ".zonas") end

--- Lo guardado junto a la imagen: la 1.ª línea son las zonas; luego firmas=, boleto= y t= (cuándo llegó el boleto).
local function leerMetaVista(vista)
    local m = Comun.leerArchivo(archivoMeta(vista))
    if not m and vista == "tablero" then m = Comun.leerArchivo(Comun.ruta("zonas.txt")) end
    m = m or ""
    local o = Red.leerMeta(m)
    o.zonas = m:match("^([^\n]*)") or ""
    return o
end
local function guardarMetaVista(vista, zonas, firmas, boleto, t, fotos)
    local l = { zonas or "" }
    if firmas and firmas ~= "" then l[#l + 1] = "firmas=" .. firmas end
    if fotos and fotos ~= "" then l[#l + 1] = "fotos=" .. fotos end   -- Lectura (Ronda 8): los huecos de las fotos
    if Comun.boletoOk(boleto) then l[#l + 1] = "boleto=" .. boleto; l[#l + 1] = "t=" .. tostring(t or os.time()) end
    Comun.guardarArchivo(archivoMeta(vista), table.concat(l, "\n") .. "\n")
end

local function unir(a, b)
    if not a then return b end
    if not b then return a end
    local x, y = math.min(a.x, b.x), math.min(a.y, b.y)
    return Geom:new{ x = x, y = y, w = math.max(a.x + a.w, b.x + b.w) - x, h = math.max(a.y + a.h, b.y + b.h) - y }
end

function Pantalla:init()
    self.dimen = Geom:new{ x = 0, y = 0, w = Screen:getWidth(), h = Screen:getHeight() }
    self.ges_events = {
        Toque = { GestureRange:new{ ges = "tap", range = function() return self.dimen end } },
        Mantener = { GestureRange:new{ ges = "hold", range = function() return self.dimen end } },
    }
    self.vivo = true
    self.estado = "tablero"
    self.zonas, self.firmas = {}, {}
    self.parciales = 0
    if not Comun.esVistaHub(self.vista) then self.vista = "tablero" end
    self.min_tablero = Comun.minutos(G_reader_settings:readSetting("tablero_spacio_min_tablero"), Comun.MINUTOS.tablero)
    self.min_arte = Comun.minutos(G_reader_settings:readSetting("tablero_spacio_min_arte"), Comun.MINUTOS.arte)
    self.tarea = function() self:siguiente() end
    self.tarea_nota = function() self:notar(nil) end
    self.tarea_pulso = function() self:soltar() end
    self.tarea_adelantar = function() self:adelantar() end
    self.toque_t = os.time()   -- abrir el tablero cuenta como tocarlo
    Comun.contarUso(self.vista)
    if self:ultimaDe(self.vista) then self.mostrando = self.vista end
end

--- Las zonas, las huellas de Casa y el boleto de la imagen que se ve. acostada: es una pantalla del Hub acostada (todas
--- llevan el menú de la izquierda): si sus zonas llegaron sin el menú, se le ponen (Comun.conMenu).
function Pantalla:ponerDatos(zonas, firmas, boleto, t, acostada)
    self.zonas_texto, self.firmas_texto = zonas or "", firmas or ""
    self.zonas = Comun.leerZonas(zonas)
    self.con_menu = acostada and true or false   -- una pantalla acostada del Hub: el menú a la izquierda (Comun.menuEn)
    if acostada then
        self.zonas = Comun.conMenu(self.zonas, math.max(Screen:getWidth(), Screen:getHeight()), math.min(Screen:getWidth(), Screen:getHeight()))
    end
    self.firmas = Comun.leerFirmas(firmas)
    if Comun.boletoOk(boleto) then self.boleto, self.boleto_t = boleto, tonumber(t) or os.time()
    else self.boleto, self.boleto_t = nil, nil end
end

--- Pone ya mismo la última imagen que se bajó de esa vista (sin red se queda esta), con sus zonas y su boleto.
function Pantalla:ultimaDe(vista)
    local ruta = archivo(vista)
    if not Comun.esPng(ruta) then return false end
    -- El QR de «configurar» vence (30 min en el Hub, y uno recién dibujado tiene al menos 10): uno guardado más viejo
    -- que CODIGO_VIGENTE no se muestra; se pide uno nuevo («Abriendo el código…») y, sin red, la nota dice por qué
    -- (Juan, 2-dic-2026: el Kindle de familia mostraba el código de cuando se emparejó y el celular decía «venció»).
    if vista == "configurar" then
        local t = require("libs/libkoreader-lfs").attributes(ruta, "modification")
        if not t or os.time() - t >= CODIGO_VIGENTE then return false end
    end
    local m = leerMetaVista(vista)
    local girada = Comun.leerArchivo(Comun.ruta("tablero.giro")) == "girada" and vista == "tablero"
    if not self:ponerImagen(ruta, girada) then return false end
    self:ponerDatos(m.zonas, m.firmas, m.boleto, m.t, not girada)
    self.marcas = nil
    if vista == "lectura" then Lectura.ponerFotos(self, m.fotos, false) end   -- las fotos que ya están en el Kindle
    return true
end

-- ── El boleto de Casa (10 min y un uso en el Hub) ──

function Pantalla:boletoVale()
    return self.boleto ~= nil and os.time() - (self.boleto_t or 0) < BOLETO_VALE
end
function Pantalla:ponerBoleto(b)
    if not Comun.boletoOk(b) then return end
    self.boleto, self.boleto_t = b, os.time()
    if self.vista == "casa" then guardarMetaVista("casa", self.zonas_texto, self.firmas_texto, b, self.boleto_t) end
end
function Pantalla:usarBoleto()
    self.boleto, self.boleto_t = nil, nil
    if self.vista == "casa" then guardarMetaVista("casa", self.zonas_texto, self.firmas_texto, nil) end
end

-- ── La imagen ──

--- girada = la imagen es de pie (ya girada para el Kindle vertical): se gira 90° para verla acostada.
--- Con la pantalla en DEVICE_ROTATED_COUNTER_CLOCKWISE, BB:rotate(90) deja la imagen horizontal derecha
--- (blitbuffer getPhysicalCoordinates, rotación 1 = el mismo giro que kpGirar_ del Hub). -- PROBAR EN EL KINDLE
function Pantalla:ponerImagen(ruta, girada)
    if self.imagen then self.imagen:free() end
    Lectura.soltarFotos(self)   -- las fotos eran de la imagen de antes
    self.imagen, self.img = nil, nil
    local ok, img = pcall(function()
        local w = ImageWidget:new{
            file = ruta,
            file_do_cache = false,
            width = self.dimen.w,
            height = self.dimen.h,
            scale_factor = 0,   -- cabe entera, sin deformar
            rotation_angle = (girada and Screen:getWidth() > Screen:getHeight()) and 90 or 0,
        }
        w:getSize()   -- la abre ya: si el archivo está roto, falla aquí y no al pintar
        return w
    end)
    self.girada = girada and true or false
    if ok then
        self.imagen = img
        -- Dónde queda la imagen dentro de la pantalla (ImageWidget la centra en su caja con la escala que calculó):
        -- los toques se traducen a sus píxeles con esto.
        local sf = img.getScaleFactor and tonumber(img:getScaleFactor()) or nil
        local dw = (sf and img._img_w) and math.floor(img._img_w * sf) or self.dimen.w
        local dh = (sf and img._img_h) and math.floor(img._img_h * sf) or self.dimen.h
        self.img = { x = math.floor((self.dimen.w - dw) / 2), y = math.floor((self.dimen.h - dh) / 2), w = dw, h = dh }
    end
    return ok
end

--- Una zona de la imagen (píxeles del Hub) → su rectángulo en la pantalla, o nil.
function Pantalla:rectPantalla(z)
    if not z or not self.img or self.girada then return nil end
    local escala = self.img.w / (self.zonas_ancho or math.max(Screen:getWidth(), Screen:getHeight()))
    if escala <= 0 then return nil end
    return Geom:new{ x = self.dimen.x + self.img.x + math.floor(z.x * escala), y = self.dimen.y + self.img.y + math.floor(z.y * escala),
        w = math.max(1, math.floor(z.w * escala)), h = math.max(1, math.floor(z.h * escala)) }
end

function Pantalla:paintTo(bb, x, y)
    self.dimen.x, self.dimen.y = x, y
    bb:paintRect(x, y, self.dimen.w, self.dimen.h, Blitbuffer.COLOR_WHITE)
    if self.imagen then
        self.imagen:paintTo(bb, x, y)   -- la caja es la pantalla entera; ImageWidget centra adentro
        self:pintarCosa(bb)
        if self.lectura_fotos then Lectura.pintar(self, bb) end   -- Lectura (Ronda 8): las fotos en sus huecos
        if self.mostrando == "lectura" then Guardada.pintar(self, bb) end   -- Ronda 9: «Guardada para leer sin internet»
        self:pintarEstado(bb)   -- batería y wifi (tablero_estado.lua)
        -- El tab tocado (y el de antes) invertidos mientras llega la pantalla nueva; el botón tocado, un momento.
        for _, r in ipairs(self.marcas or {}) do bb:invertRect(r.x, r.y, r.w, r.h) end
        if self.pulsado then bb:invertRect(self.pulsado.x, self.pulsado.y, self.pulsado.w, self.pulsado.h) end
    else
        if not self.aviso then
            self.aviso = TextBoxWidget:new{
                text = (self.texto_aviso or Idioma.t("Bajando el tablero…")) .. "\n\n" .. Idioma.t("Mantén el dedo en la pantalla para ir a Libros o salir a KOReader."),
                face = Font:getFace("cfont", 20),
                width = math.floor(self.dimen.w * 0.6),
                alignment = "center",
            }
        end
        local s = self.aviso:getSize()
        self.aviso:paintTo(bb, x + math.floor((self.dimen.w - s.w) / 2), y + math.floor((self.dimen.h - s.h) / 2))
    end
    local c = self:notaCaja()
    if c then
        bb:paintRoundedRect(c.x, c.y, c.w, c.h, Blitbuffer.COLOR_WHITE, 14)
        bb:paintBorder(c.x, c.y, c.w, c.h, 3, Blitbuffer.COLOR_BLACK, 14)
        self.nota.widget:paintTo(bb, c.x + 20, c.y + 10)
    end
end

-- ── Inicio C: «Prioridad de hoy: …» (Enfoque vive solo en el Kindle; el Hub deja su renglón en Para hoy) ──

--- La una cosa de hoy (tablero_enfoque.lua, guardada en el Kindle), o "".
function Pantalla:cosaDeHoy()
    local ahora = os.time()
    if self.cosa_t and ahora - self.cosa_t >= 0 and ahora - self.cosa_t < COSA_CADA then return self.cosa end
    self.cosa_t = ahora
    local ok, texto = pcall(function()
        local Enfoque = require("tablero_enfoque")
        return (Enfoque.deHoy(Enfoque.leer()))
    end)
    self.cosa = (ok and type(texto) == "string") and texto or ""
    return self.cosa
end

--- Encima del renglón de la zona «cosa» (de 26 a 82 de sus 90): «Prioridad de hoy: <la de hoy> ›» sobre el mismo gris de
--- Para hoy. Sin una cosa hoy se queda la del Hub («toca para elegirla»). -- PROBAR EN EL KINDLE: el gris y las letras.
function Pantalla:pintarCosa(bb)
    if self.mostrando ~= "tablero" or self.estado ~= "tablero" then return end
    local z
    for _, c in ipairs(self.zonas or {}) do if c.id == "cosa" then z = c; break end end
    local r = z and self:rectPantalla(z)
    if not r then return end
    local texto = self:cosaDeHoy()
    if texto == "" then return end
    local e = r.h / COSA_ALTO
    local x0, y0 = r.x + math.floor(24 * e), r.y + math.floor(26 * e)
    local w, h = r.w - math.floor(48 * e), math.floor(56 * e)
    bb:paintRect(x0, y0, w, h, Blitbuffer.COLOR_GRAY_2)
    local et = TextWidget:new{ text = Idioma.t("Prioridad de hoy: "), face = Font:getFace("cfont", 14), fgcolor = Blitbuffer.COLOR_GRAY_D }
    local es = et:getSize()
    local tt = TextWidget:new{ text = texto .. " ›", face = Font:getFace("tfont", 14), fgcolor = Blitbuffer.COLOR_WHITE,
        max_width = math.max(40, w - es.w) }
    local ts = tt:getSize()
    et:paintTo(bb, x0, y0 + math.floor((h - es.h) / 2))
    tt:paintTo(bb, x0 + es.w, y0 + math.floor((h - ts.h) / 2))
    et:free(); tt:free()
end

--- Un texto en lugar de la imagen (solo cuando todavía no hay ninguna).
function Pantalla:avisar(texto)
    if self.imagen then return end
    self.texto_aviso = texto
    if self.aviso then self.aviso:free(); self.aviso = nil end
    UIManager:setDirty(self, "ui")
end

--- Imagen nueva: sin parpadeo («ui») y, cada PARCIALES_MAX, o con como = "full", completa (la tinta queda limpia).
function Pantalla:refrescar(como)
    self.parciales = (self.parciales or 0) + 1
    if como == "full" or self.parciales >= PARCIALES_MAX then
        self.parciales = 0
        UIManager:setDirty(self, "full", nil, true)
    else
        UIManager:setDirty(self, "ui")
    end
end

-- ── La nota de abajo (no tapa los toques: no es una ventana) ──

function Pantalla:anchoMenu()
    for _, z in ipairs(self.zonas or {}) do
        if z.id == "inicio" then local r = self:rectPantalla(z); if r then return r.x + r.w - self.dimen.x end end
    end
    return 0
end

--- Dónde va la nota (abajo, centrada en lo que queda a la derecha del menú), o nil si no hay.
function Pantalla:notaCaja()
    local n = self.nota
    if not n then return nil end
    if not n.widget then
        local menu = self:anchoMenu()
        local cara = Font:getFace("cfont", 20)
        local maximo = math.max(200, self.dimen.w - menu - 80)
        local t = TextWidget:new{ text = n.texto, face = cara }
        local ancho = math.min(maximo, t:getSize().w + 8)
        t:free()
        n.widget = TextBoxWidget:new{ text = n.texto, face = cara, width = ancho, alignment = "center" }
        local s = n.widget:getSize()
        n.caja = Geom:new{ x = self.dimen.x + menu + math.floor((self.dimen.w - menu - ancho - 40) / 2), y = self.dimen.y + self.dimen.h - s.h - 20 - 18,
            w = ancho + 40, h = s.h + 20 }
    end
    return n.caja
end

--- Una nota corta abajo. modo: nil = se va sola (NOTA_SEG); un número = esos segundos; true = queda hasta la próxima;
--- "cargando" = queda hasta que llegue la pantalla.
function Pantalla:notar(texto, modo)
    local antes = self:notaCaja()
    if self.nota and self.nota.widget then self.nota.widget:free() end
    self.nota = texto and { texto = tostring(texto), cargando = modo == "cargando" } or nil
    UIManager:unschedule(self.tarea_nota)
    local region = unir(antes, self:notaCaja())
    if region then UIManager:setDirty(self, "ui", region) end
    if self.nota and (modo == nil or type(modo) == "number") then UIManager:scheduleIn(type(modo) == "number" and modo or NOTA_SEG, self.tarea_nota) end
end

-- ── Lo que se marca al instante (refresco rápido solo en esa zona) ──

--- El tab tocado y el de antes, invertidos, mientras llega una pantalla que no estaba guardada.
function Pantalla:marcarMenu(desde, hacia)
    local l, region = {}, nil
    for _, v in ipairs({ desde, hacia }) do
        local id = v == "tablero" and "inicio" or v
        for _, z in ipairs(self.zonas or {}) do
            if z.id == id then local r = self:rectPantalla(z); if r then l[#l + 1] = r; region = unir(region, r) end end
        end
    end
    self.marcas = #l > 0 and l or nil
    if region then UIManager:setDirty(self, "fast", region) end   -- -- PROBAR EN EL KINDLE: «fast» = A2/DU en el menú oscuro
end
function Pantalla:quitarMarcas()
    if not self.marcas then return end
    local region
    for _, r in ipairs(self.marcas) do region = unir(region, r) end
    self.marcas = nil
    if region then UIManager:setDirty(self, "ui", region) end
end

--- El botón tocado se ve marcado un momento (mantener: hasta soltar(), p. ej. mientras va la orden de Casa).
function Pantalla:pulsar(z, mantener)
    local r = self:rectPantalla(z)
    if not r then return end
    if self.pulsado then self:soltar() end
    self.pulsado = r
    UIManager:setDirty(self, "fast", r)
    UIManager:unschedule(self.tarea_pulso)
    if not mantener then UIManager:scheduleIn(PULSO_SEG, self.tarea_pulso) end
end
function Pantalla:soltar()
    local r = self.pulsado
    self.pulsado = nil
    if r then UIManager:setDirty(self, "ui", r) end
end

-- ── La red: una cosa a la vez, y lo que tocó Juan primero ──
-- self.red: lo que está bajando ahora («accion», «vista», «arte», «reposo», «adelantar»). Un botón espera a nadie: corta
-- lo de fondo. Lo que se pide mientras va un botón se hace al terminar (self.luego).

function Pantalla:cancelarRed()
    Red.cancelar()
    self.red, self.adelantando = nil, nil
    self.red_n = (self.red_n or 0) + 1
end

function Pantalla:lanzar(clase, o)
    if Red.pid then
        if self.red == "accion" then
            if clase ~= "accion" then self.luego = true end
            return false
        end
        self:cancelarRed()
    end
    if clase == "vista" then self.luego = false end
    self.red_n = (self.red_n or 0) + 1
    local n, listo = self.red_n, o.alListo
    o.alListo = function(ok, meta)
        if self.red_n ~= n then return end   -- una bajada que se cortó: su respuesta ya no cuenta
        self.red = nil
        if listo then listo(ok, meta) end
        if self.vivo and self.luego and not Red.pid then self.luego = false; self:bajarVista() end
    end
    self.red = clase
    local lanzado = Red.bajar(o)
    if not lanzado then self.red = nil end
    return lanzado
end

-- ── El ciclo: lo que se ve → (cargando) Arte → tablero … ──

function Pantalla:onShow()
    self:empezar()
    local PluginShare = require("pluginshare")
    if not PluginShare.tablero_pista then
        PluginShare.tablero_pista = true
        self:notar(Idioma.t("Mantén el dedo en la pantalla para ir a Libros o salir a KOReader."), 5)
    end
end

function Pantalla:empezar()
    UIManager:unschedule(self.tarea)
    Comun.despierto(Comun.enchufado())
    self:bajarVista()
    self:revisarEstado()   -- batería y wifi: cada minuto, si cambió
    Guardada.quizas(self)  -- Ronda 9: guardar la Lectura en segundo plano (si falta algo)
    MisLibros.quizas(self) -- #1170 T7: los libros nuevos de su carpeta de Drive (solo un Kindle de familia)
end

function Pantalla:programar(minutos)
    UIManager:unschedule(self.tarea)
    UIManager:scheduleIn(minutos * 60, self.tarea)
end

function Pantalla:siguiente()
    Comun.despierto(Comun.enchufado())
    Comun.reafirmar()
    -- Juan, 29-nov (Ronda 7): «ya sea que esté conectado o no, que permanezca la rotación de tablero y arte»; leyendo un tema: sin Arte.
    if self.estado == "tablero" and not Lectura.leyendo(self) then self:bajarArte()
    else
        if self.estado == "arte" then self.vista = "tablero" end
        self:bajarVista(nil, self.vista == "tablero" and "full" or nil)
    end
    Lectura.quizas(self)   -- cada 6 h: ¿hay una Lectura nueva? (se baja cuando la red está libre)
    Guardada.quizas(self)  -- Ronda 9: ¿el mapa está viejo o falta guardar algo?
    MisLibros.quizas(self) -- #1170 T7: ¿libros nuevos en su carpeta de Drive?
end

--- Compatibilidad: «bajar el tablero» es bajar la vista tablero.
function Pantalla:bajarTablero() self.vista = "tablero"; return self:bajarVista() end

--- Baja la vista de ahora (o «vista») del Worker y la muestra con sus zonas (y, en Casa, el boleto de sus botones).
function Pantalla:bajarVista(vista, como)
    if vista then self.vista = vista end
    vista = self.vista
    -- Ronda 9: la página de la Lectura sin internet se ve ya, desde el disco (y si no cambia, no se pide nada).
    if vista == "lectura" and Guardada.antes(self, como) then return self:programar(self.min_tablero) end
    local navL = vista == "lectura" and (self.lectura_nav or "") or nil
    local cfg, motivo = Comun.config()
    if not cfg then
        self.estado = "tablero"
        if not self.dijo_llave then
            self.dijo_llave = true
            UIManager:show(InfoMessage:new{ text = motivo, timeout = 6 })
        end
        self:avisar(motivo)
        return self:programar(self.min_tablero)
    end
    local destino = archivo(vista)
    local antes = Comun.leerArchivo(destino)
    -- El Hub dibuja para la pantalla del Kindle de pie y, con X-Kindle-Horizontal, la entrega acostada (w > h).
    local ancho, alto = math.min(Screen:getWidth(), Screen:getHeight()), math.max(Screen:getWidth(), Screen:getHeight())
    local extra = { ["X-Kindle-Vista"] = vista, ["X-Kindle-Horizontal"] = "1" }
    local nav = vista == "casa" and self.casa_nav or nil   -- Casa: la pestaña, la vista o la página que se tocó
    if nav then extra["X-Kindle-Casa"] = nav end
    Lectura.cabecera(self, vista, extra)   -- Lectura: el tema y la página que se ven
    local lanzado = self:lanzar("vista", {
        url = cfg.puente .. "?ancho=" .. ancho .. "&alto=" .. alto,
        cabeceras = Red.cabecerasWorker(cfg, extra),
        destino = destino,
        tipo = "png",
        alListo = function(ok, meta)
            if not self.vivo then return end
            self:leerMinutos(meta)
            if self.vista ~= vista then return end   -- mientras bajaba, se tocó otra pantalla
            if nav and self.casa_nav == nav then self.casa_nav = nil end
            if ok then
                local girada = meta.horizontal ~= "1"   -- un Hub viejo la manda de pie: se gira aquí (y sin zonas)
                if vista == "tablero" then Comun.guardarArchivo(Comun.ruta("tablero.giro"), girada and "girada" or "horizontal") end
                -- La misma imagen que ya se ve (la guardada): no se vuelve a pintar; solo cambian las zonas y el boleto.
                local igual = antes ~= nil and self.mostrando == vista and not self.marcas and self.imagen ~= nil and self.girada == girada and Comun.leerArchivo(destino) == antes
                self:ponerDatos(meta.zonas, meta.firmas, meta.boleto, os.time(), not girada)
                if meta.menu and meta.menu ~= "" then Comun.ponerMenu(meta.menu) end   -- #1170 T2: lo que dice el Kindle según su perfil
                self.zonas_ancho = alto
                guardarMetaVista(vista, meta.zonas, meta.firmas, meta.boleto, nil, meta.fotos)
                if vista == "tablero" and meta.zonas and meta.zonas ~= "" then Comun.guardarArchivo(Comun.ruta("zonas.txt"), meta.zonas) end
                self.estado = "tablero"
                if not igual and self:ponerImagen(destino, girada) then
                    self.marcas, self.mostrando = nil, vista
                    self:refrescar(como)
                end
                if self.nota and self.nota.cargando then self:notar(nil) end
                self:seguirPendiente(igual)
                if vista == "lectura" then
                    Guardada.alBajar(self, navL, destino, meta)   -- Ronda 9: queda guardada para leer sin internet
                    Lectura.alVer(self, meta)   -- una Lectura nueva: se baja el EPUB
                end
            else
                self:noAbrio(vista, meta)
            end
            self:programar(self.min_tablero)
            if ok and vista == "casa" and meta.revisar == "1" and not Red.pid then
                self:revisarCasa(false)   -- el estado que se ve es el recordado: el Hub le pregunta a Google detrás
                self:adelantarLuego()
            elseif not self:quizasReposo(cfg) then self:adelantarLuego() end
        end,
    })
    if not lanzado and not self.luego then self:programar(1) end
end

--- Ronda 9: una página de la Lectura sin internet, al instante y sin red (Guardada.antes). Queda también como la
--- última imagen de la vista Lectura; si es la misma que se ve, no se repinta. Devuelve true si se ve.
function Pantalla:verGuardada(ruta, zonas, fotos, como)
    local datos = Comun.leerArchivo(ruta)
    if not datos then return false end
    local destino = archivo("lectura")
    local igual = self.mostrando == "lectura" and self.estado == "tablero" and self.imagen ~= nil and not self.girada and Comun.leerArchivo(destino) == datos
    if not igual and not Comun.guardarArchivo(destino, datos) then return false end
    guardarMetaVista("lectura", zonas, nil, nil, nil, fotos)
    self.zonas_ancho = math.max(Screen:getWidth(), Screen:getHeight())
    self:ponerDatos(zonas, nil, nil, nil, true)
    self.estado = "tablero"
    if not igual then
        if not self:ponerImagen(destino, false) then return false end
        self.marcas, self.mostrando = nil, "lectura"
        self:refrescar(como)
    end
    if not igual or not self.lectura_fotos then Lectura.ponerFotos(self, fotos, Guardada.hayRed())
    elseif Guardada.hayRed() then Lectura.bajarFotos(self, self.lectura_fotos, 0) end
    if self.nota and self.nota.cargando then self:notar(nil) end
    return true
end

--- La pantalla no llegó: si se ve otra (la de antes), el menú vuelve a ella y la nota dice por qué.
function Pantalla:noAbrio(vista, meta)
    local porque = meta and meta.error
    if not porque then
        porque = tonumber(meta and meta.codigo) and Idioma.t("el Hub no respondió, prueba otra vez.") or Idioma.t("no hay internet, prueba otra vez.")
    end
    local texto = vista == "tablero" and Idioma.t("No se pudo abrir el tablero: {porque}", { porque = porque })
        or Idioma.t("No se pudo abrir {nombre}: {porque}", { nombre = Comun.nombre(vista), porque = porque })
    if vista == "lectura" then   -- Ronda 9: sin internet lo dice en una línea y el nav vuelve a la página que se ve
        if not tonumber(meta and meta.codigo) then texto = Guardada.textoSinRed(self.lectura_nav) end
        Guardada.volver(self)
    end
    self.pendiente = nil
    if self.pulsado then self:soltar() end   -- un toque de Casa que esperaba esta pantalla: la marca se va
    if not self.imagen then return self:avisar(texto) end
    if self.estado ~= "tablero" then
        -- Sin red durante el Arte: vuelve a la última imagen de esa vista.
        self.estado = "tablero"
        if self:ultimaDe(vista) then self.mostrando = vista; self:refrescar() end
        return
    end
    if self.mostrando and self.mostrando ~= vista then self.vista = self.mostrando end
    self:quitarMarcas()
    if self.nota then self:notar(texto) end   -- solo si Juan estaba esperando (una renovación callada sigue callada)
end

--- Cada 30 min (y si la pantalla de descanso de Spacio está prendida) baja la vista Reposo DE PIE (girada, 758 × 1024):
--- KOReader pone su pantalla de descanso de pie (screensaver.lua: modeExpectsPortrait). Devuelve true si la pidió.
function Pantalla:quizasReposo(cfg)
    if not Comun.descansoActivo() then return false end
    local ruta = Comun.archivoDescanso()
    local lfs = require("libs/libkoreader-lfs")
    local t = lfs.attributes(ruta, "modification")
    if t and os.time() - t < REPOSO_CADA then return false end
    local ancho, alto = math.min(Screen:getWidth(), Screen:getHeight()), math.max(Screen:getWidth(), Screen:getHeight())
    return self:lanzar("reposo", {
        url = cfg.puente .. "?ancho=" .. ancho .. "&alto=" .. alto,
        cabeceras = Red.cabecerasWorker(cfg, { ["X-Kindle-Vista"] = "reposo" }),
        destino = ruta,
        tipo = "png",
        alListo = function() if self.vivo then self:adelantarLuego() end end,
    })
end

-- ── Adelantar: las vistas más tocadas, ya bajadas para cuando se toquen ──

function Pantalla:adelantarLuego(seg)
    UIManager:unschedule(self.tarea_adelantar)
    UIManager:scheduleIn(seg or ADELANTAR_SEG, self.tarea_adelantar)
end

--- La próxima vista para adelantar (de las ADELANTAR_N más tocadas, la primera con la imagen guardada vieja), o nil.
function Pantalla:queAdelantar()
    local lfs = require("libs/libkoreader-lfs")
    local vieja = Comun.enchufado() and ADELANTAR_VIEJA.enchufado or ADELANTAR_VIEJA.bateria
    for n, v in ipairs(Comun.masUsadas()) do
        if n > ADELANTAR_N then break end
        if v ~= self.vista and not (v == "lectura" and Guardada.tiene(self.lectura_nav)) then   -- Ronda 9: la Lectura sin internet no se adelanta
            local t = lfs.attributes(archivo(v), "modification")
            if not t or os.time() - t >= vieja then return v end
        end
    end
    return nil
end

function Pantalla:adelantar()
    if not self.vivo or self.estado ~= "tablero" or os.time() - (self.toque_t or 0) >= ADELANTAR_SI_TOCO then return end
    if Red.pid then return self:adelantarLuego() end
    local cfg = Comun.config()
    local v = cfg and self:queAdelantar()
    if not v then return end
    local ancho, alto = math.min(Screen:getWidth(), Screen:getHeight()), math.max(Screen:getWidth(), Screen:getHeight())
    self.adelantando = v
    self:lanzar("adelantar", {
        url = cfg.puente .. "?ancho=" .. ancho .. "&alto=" .. alto,
        cabeceras = Red.cabecerasWorker(cfg, Lectura.cabecera(self, v, { ["X-Kindle-Vista"] = v, ["X-Kindle-Horizontal"] = "1" })),
        destino = archivo(v),
        tipo = "png",
        alListo = function(ok, meta)
            self.adelantando = nil
            if not self.vivo or not ok then return end   -- sin red: se prueba después de la próxima pantalla
            guardarMetaVista(v, meta.zonas, meta.firmas, meta.boleto, nil, meta.fotos)
            if v == "tablero" then
                Comun.guardarArchivo(Comun.ruta("tablero.giro"), meta.horizontal ~= "1" and "girada" or "horizontal")
                if meta.zonas and meta.zonas ~= "" then Comun.guardarArchivo(Comun.ruta("zonas.txt"), meta.zonas) end
            end
            self:adelantarLuego()
        end,
    })
end

function Pantalla:bajarArte()
    local cfg = Comun.config()
    if not cfg then return self:bajarTablero() end
    local json_destino = Comun.ruta("arte.json")
    self:lanzar("arte", {
        url = cfg.puente .. "arte?json=1",
        cabeceras = Red.cabecerasWorker(cfg),
        destino = json_destino,
        tipo = "json",
        alListo = function(ok, meta)
            if not self.vivo then return end
            self:leerMinutos(meta)
            local obra
            if ok then
                local ok_j, JSON = pcall(require, "json")
                local texto = Comun.leerArchivo(json_destino)
                if ok_j and texto then
                    local ok_d, o = pcall(JSON.decode, texto)
                    if ok_d and type(o) == "table" and Comun.arteOk(o.url) then obra = o end
                end
            end
            if not obra then return self:bajarTablero() end   -- sin Arte (o sin catálogo): sigue el tablero
            local destino = Comun.ruta("arte.png")
            -- La obra ya preparada en el Hub (de pie, girada, en 16 grises y con su pie): SIN la llave.
            self:lanzar("arte", {
                url = obra.url,
                cabeceras = {},
                destino = destino,
                tipo = "png",
                alListo = function(ok2)
                    if not self.vivo then return end
                    if ok2 and self:ponerImagen(destino, true) then
                        self.estado, self.mostrando = "arte", "arte"
                        self:ponerDatos(nil, nil, nil)
                        self:refrescar("full")
                        self:programar(self.min_arte)
                    else
                        self:bajarTablero()
                    end
                end,
            })
        end,
    })
end

function Pantalla:leerMinutos(meta)
    local t = Comun.minutos(meta and meta.rotar_tablero, nil)
    local a = Comun.minutos(meta and meta.rotar_arte, nil)
    if t then self.min_tablero = t; G_reader_settings:saveSetting("tablero_spacio_min_tablero", t) end
    if a then self.min_arte = a; G_reader_settings:saveSetting("tablero_spacio_min_arte", a) end
end

-- ── Toques ──

--- Un segundo toque en la misma zona muy seguido (el dedo que rebota) no cuenta.
function Pantalla:esDoble(id)
    local t = Comun.ahora()
    local u = self.ult_toque
    self.ult_toque = { id = id, t = t }
    return u ~= nil and u.id == id and t - u.t >= 0 and t - u.t < TOQUE_DOBLE
end

function Pantalla:onToque(_, ges)
    self.toque_t = os.time()
    if self.estado == "arte" then
        -- Tocar el Arte vuelve al tablero: primero la última imagen (al instante) y luego la nueva.
        self.estado, self.vista = "tablero", "tablero"
        if self:ultimaDe("tablero") then self.mostrando = "tablero"; self:refrescar() end
        self:bajarVista()
        return true
    end
    local z = self:zonaTocada(ges and ges.pos)
    if ges and ges.pos then Comun.anotarToque(self.vista, z and z.id or (self.girada and "girada" or "-"), ges.pos.x, ges.pos.y) end
    if not z then return true end
    if self:esDoble(z.id) then return true end
    local id = z.id
    if id == "inicio" then self:irA("tablero")
    elseif id == "libros" then self.app:abrirLibros()
    elseif id == "enfoque" then self.app:abrirEnfoque()
    elseif id == "ajustes" then self.app:abrirAjustes()
    elseif Comun.esVistaHub(id) then self:irA(id)
    elseif self.vista == "tablero" and id == "wifi" then self:tocarWifi(z)   -- el wifi del Inicio: el menú de red
    elseif self.vista == "tablero" and Comun.INICIO[id] then self:tocarInicio(z)   -- Inicio C: el bloque lleva a su pantalla
    elseif self.vista == "casa" and Comun.zonaCasa(id) then self:tocarCasa(z)
    elseif (self.vista == "musica" or self.vista == "tablero") and Comun.CONTROLES[id] then self:tocarMusica(z)   -- ⏯ ⏭ también en Sonando
    elseif self.vista == "lectura" and id == "abrir" then self:pulsar(z); self.app:abrirLectura()
    elseif self.vista == "lectura" and id == "guardada" then Guardada.tocar(self, z)   -- Ronda 9: cuánto hay guardado
    elseif self.vista == "lectura" and Lectura.esZona(id) then Lectura.tocar(self, z)   -- un tema, una página, el archivo, buscar o «‹ Temas»
    end
    return true
end

--- Cambia de pantalla: la última imagen de esa vista ya mismo (si hay) y luego la nueva. Si nunca se bajó, el tab se
--- marca al instante y abajo dice «Abriendo …».
function Pantalla:irA(vista)
    if self.estado == "tablero" and vista == self.vista and self.mostrando == vista then
        self:notar(Idioma.t("Actualizando…"), "cargando")
        return self:bajarVista()
    end
    local desde = self.mostrando or self.vista
    self.vista, self.estado, self.pendiente = vista, "tablero", nil
    Comun.contarUso(vista)
    if self:ultimaDe(vista) then
        self.mostrando = vista
        self:refrescar()
        local lfs = require("libs/libkoreader-lfs")
        local t = lfs.attributes(archivo(vista), "modification")
        if not t or os.time() - t >= AL_DIA_SEG then self:notar(Idioma.t("Actualizando…"), "cargando") elseif self.nota then self:notar(nil) end
    else
        self:marcarMenu(desde, vista)
        self:notar(vista == "tablero" and Idioma.t("Abriendo el tablero…") or vista == "configurar" and Idioma.t("Abriendo el código…")
            or Idioma.t("Abriendo {nombre}…", { nombre = Comun.nombre(vista) }), "cargando")
    end
    self:bajarVista()
end

--- Inicio C: un bloque del Inicio → su pantalla (Para hoy y «Prioridad de hoy» → Enfoque, que es del Kindle).
function Pantalla:tocarInicio(z)
    local destino = Comun.INICIO[z.id]
    if destino == "enfoque" then return self.app:abrirEnfoque() end
    self:irA(destino)
end

--- Un toque en Casa. Pestaña, vista o página: se pide Casa otra vez con X-Kindle-Casa (nada va a la casa).
--- «Actualizar»: el Hub le pregunta a Google. Un dispositivo: su tarjeta queda marcada y la nota dice «Prendiendo…»
--- mientras va la orden; sin boleto que sirva (la imagen es la guardada, o venció), el toque espera a la pantalla nueva y
--- se manda solo si el dispositivo sigue ahí (seguirPendiente).
function Pantalla:tocarCasa(z)
    local c = Comun.zonaCasa(z.id)
    if c.nav then
        self:pulsar(z)
        self.casa_nav = z.id
        self:notar(z.id == "vista" and Idioma.t("Cambiando la vista…") or Idioma.t("Abriendo…"), "cargando")
        return self:bajarVista()
    end
    if c.actualizar then
        self:pulsar(z)
        return self:revisarCasa(true)
    end
    if self.red == "accion" then self:pulsar(z); return self:notar(Idioma.t("Un momento: mando el botón anterior…")) end
    self:pulsar(z, true)
    local firma = self.firmas[c.i + 1]
    if not self:boletoVale() then
        self.pendiente = { i = c.i, letra = c.letra, firma = firma }
        self:notar(Idioma.t("Actualizando Casa…"), "cargando")
        if self.red ~= "vista" then self:bajarVista() end
        return
    end
    self:accion({ accion = "casa", z = z.id, t = self.boleto }, { firma = firma, letra = c.letra })
end

--- Corregir el estado de Casa: el Hub le pregunta a Google cómo están los de la pestaña (POST /accion con z «revisar» o,
--- con «Actualizar», «actualizar»; sin boleto: no manda nada a la casa). Lo que pidió el Hub (X-Casa-Revisar) va callado
--- y cede ante cualquier toque; si algo cambió, Casa se baja otra vez.
function Pantalla:revisarCasa(forzar)
    local cfg, motivo = Comun.config()
    if not cfg then return forzar and self:notar(motivo) end
    local destino = Comun.ruta("revisar.json")
    local lanzado = self:lanzar(forzar and "accion" or "revisar", {
        url = cfg.puente .. "accion",
        cuerpo = require("json").encode({ accion = "casa", z = forzar and "actualizar" or "revisar" }),
        cabeceras = Red.cabecerasWorker(cfg, { ["Content-Type"] = "application/json" }),
        destino = destino,
        tipo = "json",
        siempre = true,
        alListo = function(_, meta)
            local r
            local okd, x = pcall(function() return require("json").decode(Comun.leerArchivo(destino)) end)
            if okd and type(x) == "table" then r = x end
            os.remove(destino)
            if not self.vivo then return end
            if forzar then
                self:notar(r and tostring(r.texto or r.error or Idioma.t("Listo.")) or (tonumber(meta and meta.codigo) and Idioma.t("No se pudo: el Hub no respondió, prueba otra vez.") or Idioma.t("No se pudo: no hay internet, prueba otra vez.")))
            end
            if self.vista == "casa" and (forzar or (r and r.cambio == true)) then self:bajarVista() end
        end,
    })
    if forzar then self:notar(lanzado and Idioma.t("Preguntándole a Google Home…") or Idioma.t("Un momento: mando el botón anterior…"), lanzado and true or nil) end
end

function Pantalla:tocarMusica(z)
    self:pulsar(z)
    if self.red == "accion" then return self:notar(Idioma.t("Un momento: mando el botón anterior…")) end
    self:accion({ accion = "musica", control = z.id })
end

--- Llegó la pantalla Casa con un toque esperando: se manda si el botón sigue (la misma huella; sin huellas, la misma
--- imagen); si no, la nota dice que Casa cambió.
function Pantalla:seguirPendiente(igual)
    local p = self.pendiente
    self.pendiente = nil
    if not p or self.vista ~= "casa" then return end
    if not self:boletoVale() then self:soltar(); return self:notar(Idioma.t("No se pudo: Casa no respondió, prueba otra vez.")) end
    local i
    if p.firma and #self.firmas > 0 then
        for j, f in ipairs(self.firmas) do if f == p.firma then i = j - 1; break end end
    elseif igual then i = p.i end
    if not i then self:soltar(); return self:notar(Idioma.t("Casa cambió: aquí están los dispositivos nuevos.")) end
    self:accion({ accion = "casa", z = "d" .. i .. p.letra, t = self.boleto }, { firma = p.firma, letra = p.letra, reintento = p.reintento })
end

--- Un botón de Casa o de Música → el Worker (POST /accion, la llave solo en el encabezado) → una nota corta. Casa: la
--- respuesta trae el boleto nuevo y Casa se baja otra vez con el estado nuevo; Música: se baja otra vez con lo que suena.
function Pantalla:accion(o, extra)
    extra = extra or {}
    local cfg, motivo = Comun.config()
    if not cfg then return self:notar(motivo) end
    local destino = Comun.ruta("accion.json")
    local vista = self.vista
    local lanzado = self:lanzar("accion", {
        url = cfg.puente .. "accion",
        cuerpo = require("json").encode(o),
        cabeceras = Red.cabecerasWorker(cfg, { ["Content-Type"] = "application/json" }),
        destino = destino,
        tipo = "json",
        siempre = true,   -- el error del Hub también trae su texto
        alListo = function(_, meta)
            local r
            local okd, x = pcall(function() return require("json").decode(Comun.leerArchivo(destino)) end)
            if okd and type(x) == "table" then r = x end
            os.remove(destino)
            if not self.vivo then return end
            if o.accion == "casa" then self:soltar() end
            if o.accion == "casa" and r then self:ponerBoleto(r.boleto) end
            if r and r.ok then
                self:notar(tostring(r.texto or Idioma.t("Listo.")))
            elseif r and r.refrescar == true and o.accion == "casa" and not extra.reintento and self.vista == "casa" then
                -- El boleto venció o la lista cambió (no se mandó nada): Casa se baja otra vez y el toque se repite si el
                -- botón sigue ahí. Sin culpar a nadie.
                local zc = Comun.zonaCasa(o.z) or {}
                self.pendiente = { i = zc.i, letra = zc.letra, firma = extra.firma, reintento = true }
                self:notar(Idioma.t("Actualizando Casa…"), "cargando")
                return self:bajarVista()
            elseif r and r.error then
                self:notar(tostring(r.error))
            else
                self:notar(tonumber(meta and meta.codigo) and Idioma.t("No se pudo: el Hub no respondió, prueba otra vez.") or Idioma.t("No se pudo: no hay internet, prueba otra vez."))
            end
            if self.vista ~= vista then return end
            if vista == "lectura" and o.accion == "lectura_temas" then
                -- Ronda 10 · Mis temas: guardado, vuelve al índice; si no se pudo, se queda en la selección para probar otra vez.
                if r and r.ok then self.lectura_nav = nil; self:bajarVista() end
                return
            end
            if vista == "musica" or vista == "tablero" then
                -- Spotify tarda un momento en reflejar la orden (en el Inicio, Sonando se ve en el tablero nuevo).
                UIManager:scheduleIn(1.5, function() if self.vivo and self.vista == vista and not Red.pid then self:bajarVista() end end)
            elseif vista == "casa" then
                self:bajarVista()   -- el estado nuevo (y, si un Worker viejo no mandó el boleto nuevo, uno que sirva)
            end
        end,
    })
    if not lanzado then if o.accion == "casa" then self:soltar() end; return self:notar(Idioma.t("Un momento: mando el botón anterior…")) end
    if o.accion == "casa" then self:usarBoleto() end   -- el boleto vale una vez
    self:notar(o.accion == "casa" and (Comun.casaDice(extra.letra) or Idioma.t("Mandando…")) or Idioma.t("Un momento…"), true)
end

--- El punto tocado (pantalla) → píxeles de la imagen → la zona que manda el Hub (o la más cercana, hasta MARGEN).
function Pantalla:zonaTocada(pos)
    if not pos or not self.img or self.girada then return nil end
    local nativo = self.zonas_ancho or math.max(Screen:getWidth(), Screen:getHeight())
    local escala = self.img.w / nativo
    if escala <= 0 then return nil end
    local x = (pos.x - self.dimen.x - self.img.x) / escala
    local y = (pos.y - self.dimen.y - self.img.y) / escala
    -- La franja del menú va por su cuenta (la misma del Hub), no por las zonas que llegaron: así Ajustes y las demás
    -- opciones responden siempre, también con zonas viejas, cortadas o sin el menú (Juan, 5-dic-2026).
    local m = self.con_menu and Comun.menuEn(nativo, math.floor(self.img.h / escala + 0.5), x, y)
    if m then return m end
    return Comun.zonaCerca(self.zonas, x, y, MARGEN)
end

function Pantalla:onMantener()
    local dialogo
    dialogo = ButtonDialog:new{
        buttons = {
            { { text = Idioma.t("Libros"), callback = function() UIManager:close(dialogo); self.app:abrirLibros() end } },
            { { text = Idioma.t("Volver al tablero"), callback = function() UIManager:close(dialogo); self:irA("tablero") end } },
            { { text = Idioma.t("Actualizar"), callback = function() UIManager:close(dialogo); self:notar(Idioma.t("Actualizando…"), "cargando"); self:bajarVista() end } },
            { { text = Idioma.t("Ajustes"), callback = function() UIManager:close(dialogo); self.app:abrirAjustes() end } },
            { { text = Idioma.t("Salir a KOReader"), callback = function() UIManager:close(dialogo); self.app:salir() end } },
            { { text = Idioma.t("Seguir aquí"), callback = function() UIManager:close(dialogo) end } },
        },
    }
    UIManager:show(dialogo)
    return true
end

-- ── Cargador, sueño y cierre ──

function Pantalla:onCharging()
    Comun.despierto(Comun.alCargador(true))
    if self.estado == "tablero" then self:programar(self.min_tablero) end
end

function Pantalla:onNotCharging()
    -- NotCharging llega también al llenarse con el cable puesto (Juan, 2-dic-2026): enchufado y lleno no se duerme.
    if Comun.alCargador(false) then Comun.despierto(true); return end
    Comun.despierto(false)
    -- Con batería la rotación sigue (Ronda 7): el Arte se queda hasta su turno.
    -- Con batería, la pantalla de descanso al día (por si se duerme pronto).
    local cfg = Comun.config()
    if cfg and not Red.pid then self:quizasReposo(cfg) end
end

function Pantalla:desprogramar()
    UIManager:unschedule(self.tarea)
    UIManager:unschedule(self.tarea_nota)
    UIManager:unschedule(self.tarea_pulso)
    UIManager:unschedule(self.tarea_adelantar)
    if self.tarea_estado then UIManager:unschedule(self.tarea_estado) end
    Guardada.parar(self)
end

function Pantalla:onSuspend()
    self:desprogramar()
    self:cancelarRed()
    self.luego, self.pendiente, self.pulsado, self.casa_nav = false, nil, nil, nil
end

function Pantalla:onResume()
    -- PROBAR EN EL KINDLE: que Resume llegue a este widget al despertar (UIManager lo manda a toda la pila).
    if self.vivo then self:empezar() end
end

function Pantalla:onShowingReader()
    self.app:olvidar(self)
    UIManager:close(self)
end

function Pantalla:onCloseWidget()
    self.vivo = false
    self:desprogramar()
    self:cancelarRed()
    Comun.despierto(false)
    if self.imagen then self.imagen:free(); self.imagen = nil end
    Lectura.soltarFotos(self)
    if self.aviso then self.aviso:free(); self.aviso = nil end
    if self.nota and self.nota.widget then self.nota.widget:free() end
    self.nota = nil
end

-- ── Batería y wifi en el Inicio (Ronda 8, Juan 30-nov-2026): tablero_estado.lua lee, pinta y abre el menú de red ──
-- El Hub deja la zona «estado» (se pinta encima, con el respaldo de X-Kindle-Bateria abajo) y la zona «wifi» (se toca).

function Pantalla:zonaPorId(id)
    for _, z in ipairs(self.zonas or {}) do if z.id == id then return z end end
end

--- Encima de la zona «estado»: lo de este momento (solo en el Inicio).
function Pantalla:pintarEstado(bb)
    if self.mostrando ~= "tablero" or self.estado ~= "tablero" then return end
    local r = self:rectPantalla(self:zonaPorId("estado"))
    if not r then return end
    self.bateria_wifi = Estado.leer()
    Estado.pintar(bb, r, self.bateria_wifi)
end

--- Cada Estado.CADA segundos (y al volver de la red): si la batería o el wifi cambiaron, se repinta solo esa zona.
function Pantalla:revisarEstado()
    self.tarea_estado = self.tarea_estado or function() self:revisarEstado() end
    UIManager:unschedule(self.tarea_estado)
    if not self.vivo then return end
    UIManager:scheduleIn(Estado.CADA, self.tarea_estado)
    if self.mostrando ~= "tablero" or self.estado ~= "tablero" or not self.bateria_wifi then return end
    local r = self:rectPantalla(self:zonaPorId("estado"))
    if r and Estado.firma(Estado.leer()) ~= Estado.firma(self.bateria_wifi) then UIManager:setDirty(self, "ui", r) end   -- parcial, sin parpadeo
end

--- Tocar el wifi: el menú de red en español (encender, apagar, conectar de nuevo, elegir una red).
function Pantalla:tocarWifi(z)
    self:pulsar(z)
    Estado.menuWifi(function() if self.vivo then self:revisarEstado() end end)
end

function Pantalla:onNetworkConnected() if self.vivo then self:revisarEstado() end end
function Pantalla:onNetworkDisconnected() if self.vivo then self:revisarEstado() end end

return Pantalla
FIN_TABLERO_KOREADER
    cat > "$NUEVO/tablero_dibujo.lua" <<'FIN_TABLERO_KOREADER'
--[[
Tablero Spacio · pinceles (Spacio AM, 29-nov-2026, Ronda 3, Libros «B + C»).
Lo que KOReader no trae hecho, pintado con lo que sí trae su BlitBuffer (paintRect, paintBorder, paintRoundedRect y
paintCircle, leídos en koreader-base/ffi/blitbuffer.lua):
· esquinas redondeadas sobre una imagen (se tapan las 4 esquinas con el color del fondo, fila por fila);
· los iconos del menú de la izquierda (los mismos del tablero del Hub, en trazos simples);
· el número grande contorneado de «Lo más leído» (el número en gris claro corrido 3 px en 8 direcciones y encima el
  mismo número del color del fondo);
· Ronda 6 (Libros A): rayas diagonales, el rombo del adorno, las flechas ‹ ›, la lupa y la ✕ del buscador.
· Ronda 7 (Sistema): la tuerca de Ajustes en el menú.
--]]

local D = {}

--- Tapa las esquinas de (x, y, w, h) con el color del fondo para que se vean redondeadas (radio r).
function D.esquinas(bb, x, y, w, h, r, fondo)
    r = math.min(r, math.floor(w / 2), math.floor(h / 2))
    for i = 0, r - 1 do
        local dy = r - i - 0.5
        local cubre = math.floor(r - math.sqrt(math.max(0, r * r - dy * dy)) + 0.5)
        if cubre > 0 then
            bb:paintRect(x, y + i, cubre, 1, fondo)
            bb:paintRect(x + w - cubre, y + i, cubre, 1, fondo)
            bb:paintRect(x, y + h - 1 - i, cubre, 1, fondo)
            bb:paintRect(x + w - cubre, y + h - 1 - i, cubre, 1, fondo)
        end
    end
end
D.cuantoCubre = function(r, i) local dy = r - i - 0.5; return math.floor(r - math.sqrt(math.max(0, r * r - dy * dy)) + 0.5) end

local function raya(bb, x, y, w, h, c) bb:paintRect(math.floor(x), math.floor(y), math.max(1, math.floor(w)), math.max(1, math.floor(h)), c) end
local function caja(bb, x, y, w, h, g, c) bb:paintBorder(math.floor(x), math.floor(y), math.floor(w), math.floor(h), g, c) end

--- Un icono del menú centrado en (cx, cy), de medio lado s; c = trazo, f = fondo.
function D.icono(bb, id, cx, cy, s, c, f)
    local g = math.max(2, math.floor(s / 6))
    if id == "inicio" then
        local a = math.floor(s * 0.8)
        for _, d in ipairs({ { -1, -1 }, { 1, -1 }, { -1, 1 }, { 1, 1 } }) do
            raya(bb, cx + (d[1] < 0 and -a - 1 or 2), cy + (d[2] < 0 and -a - 1 or 2), a, a, c)
        end
    elseif id == "libros" then
        caja(bb, cx - s, cy - s * 0.8, s - 1, s * 1.6, g, c)
        caja(bb, cx + 1, cy - s * 0.8, s - 1, s * 1.6, g, c)
    elseif id == "spacio" then
        caja(bb, cx - s * 0.7, cy - s, s * 1.4, s * 2, g, c)
        for i = 0, 2 do for j = 0, 1 do raya(bb, cx - s * 0.4 + j * s * 0.5, cy - s * 0.65 + i * s * 0.5, s * 0.3, s * 0.25, c) end end
    elseif id == "casa" then
        raya(bb, cx - s, cy - s * 0.25, s * 2, g, c)
        raya(bb, cx - s * 0.5, cy - s * 0.75, s, g, c)
        caja(bb, cx - s * 0.75, cy - s * 0.25, s * 1.5, s * 1.2, g, c)
        raya(bb, cx - s * 0.2, cy + s * 0.35, s * 0.4, s * 0.6, c)
    elseif id == "musica" then
        bb:paintCircle(math.floor(cx - s * 0.35), math.floor(cy + s * 0.55), math.floor(s * 0.38), c)
        raya(bb, cx - 1, cy - s, g, s * 1.55, c)
        raya(bb, cx - 1, cy - s, s * 0.8, g * 1.5, c)
    elseif id == "lectura" then
        raya(bb, cx - s, cy - s * 0.6, s * 0.9, s * 1.3, c)
        raya(bb, cx + s * 0.1, cy - s * 0.6, s * 0.9, s * 1.3, c)
    elseif id == "familia" then
        bb:paintCircle(math.floor(cx - s * 0.45), math.floor(cy - s * 0.45), math.floor(s * 0.35), c, g)
        bb:paintCircle(math.floor(cx + s * 0.45), math.floor(cy - s * 0.35), math.floor(s * 0.28), c, g)
        caja(bb, cx - s, cy + s * 0.05, s * 0.95, s * 0.8, g, c)
        caja(bb, cx + s * 0.1, cy + s * 0.15, s * 0.8, s * 0.7, g, c)
    elseif id == "enfoque" then
        bb:paintCircle(cx, cy, s, c, g)
        bb:paintCircle(cx, cy, math.floor(s * 0.55), c, g)
        bb:paintCircle(cx, cy, math.max(2, math.floor(s * 0.18)), c)
    elseif id == "ciudades" then
        bb:paintCircle(cx, cy, s, c, g)
        raya(bb, cx - s, cy - g / 2, s * 2, g, c)
        raya(bb, cx - g / 2, cy - s, g, s * 2, c)
    elseif id == "ajustes" then   -- Ronda 7: la tuerca (un aro con 8 dientes), como el icono del Hub
        local d = math.max(2, math.floor(s * 0.32))
        for k = 0, 7 do
            local a = k * math.pi / 4
            raya(bb, cx + math.cos(a) * s * 0.78 - d / 2, cy + math.sin(a) * s * 0.78 - d / 2, d, d, c)
        end
        bb:paintCircle(cx, cy, math.floor(s * 0.72), c, g + 1)
        bb:paintCircle(cx, cy, math.max(2, math.floor(s * 0.2)), c)
    else
        caja(bb, cx - s * 0.7, cy - s * 0.7, s * 1.4, s * 1.4, g, c)
    end
    if f then return end
end

--- El ⋮ de una portada: un círculo oscuro con tres puntos blancos.
function D.mas(bb, cx, cy, r, oscuro, claro)
    bb:paintCircle(cx, cy, r, oscuro)
    local p = math.max(1, math.floor(r / 6))
    for k = -1, 1 do bb:paintCircle(cx, cy + k * math.floor(r * 0.45), p, claro) end
end

-- ── Ronda 6 · Libros A: trazos para la portada de respaldo, el buscador y las flechas (sin líneas en BlitBuffer:
-- una diagonal son cuadritos de g × g, uno por píxel de largo) ──

--- Una raya de (x0, y0) a (x1, y1), de grueso g.
function D.trazo(bb, x0, y0, x1, y1, g, c)
    local n = math.max(math.abs(x1 - x0), math.abs(y1 - y0), 1)
    local m = math.floor(g / 2)
    for i = 0, n do
        bb:paintRect(math.floor(x0 + (x1 - x0) * i / n + 0.5) - m, math.floor(y0 + (y1 - y0) * i / n + 0.5) - m, g, g, c)
    end
end

--- El rombo chico del adorno de la portada de respaldo, centrado en (cx, cy), de medio alto s.
function D.rombo(bb, cx, cy, s, c)
    for i = -s, s do
        local a = s - math.abs(i)
        bb:paintRect(cx - a, cy + i, 2 * a + 1, 1, c)
    end
end

--- Una flecha «‹» o «›» (dir = "izq" | "der") centrada en (cx, cy), de medio alto s.
function D.flecha(bb, cx, cy, s, c, dir, g)
    g = g or math.max(2, math.floor(s / 4))
    local h = math.floor(s / 2)
    local punta, cola = cx - h, cx + h
    if dir == "der" then punta, cola = cx + h, cx - h end
    D.trazo(bb, cola, cy - s, punta, cy, g, c)
    D.trazo(bb, punta, cy, cola, cy + s, g, c)
end

--- La lupa del buscador: un aro de radio r centrado en (cx, cy) y el mango hacia abajo a la derecha.
function D.lupa(bb, cx, cy, r, c, g)
    g = g or math.max(2, math.floor(r / 4))
    bb:paintCircle(cx, cy, r, c, g)
    local a = math.floor(r * 0.72)
    D.trazo(bb, cx + a, cy + a, cx + math.floor(r * 1.55), cy + math.floor(r * 1.55), g + 1, c)
end

--- La ✕ para limpiar la búsqueda, centrada en (cx, cy), de medio lado s.
function D.cruz(bb, cx, cy, s, c, g)
    g = g or math.max(2, math.floor(s / 3))
    D.trazo(bb, cx - s, cy - s, cx + s, cy + s, g, c)
    D.trazo(bb, cx - s, cy + s, cx + s, cy - s, g, c)
end

--- El número contorneado: «borde» (un TextWidget gris) en 8 direcciones y encima «relleno» (del color del fondo).
function D.contorneado(bb, borde, relleno, x, y, g)
    for _, d in ipairs({ { -1, -1 }, { 0, -1 }, { 1, -1 }, { -1, 0 }, { 1, 0 }, { -1, 1 }, { 0, 1 }, { 1, 1 } }) do
        borde:paintTo(bb, x + d[1] * g, y + d[2] * g)
    end
    relleno:paintTo(bb, x, y)
end

return D
FIN_TABLERO_KOREADER
    cat > "$NUEVO/tablero_biblio.lua" <<'FIN_TABLERO_KOREADER'
--[[
Tablero Spacio · la biblioteca y sus listas (Spacio AM, 29-nov-2026, Ronda 3, diseño «B + C»).
· Los libros: título y autor de CoverBrowser (o del nombre del archivo), cuánto va leído (DocSettings) y un id corto
  sacado de la ruta dentro de documents (la ruta nunca sale del Kindle).
· Las Listas (Kindle): temas que arma Juan desde el ⋮ de una portada, o que sugiere el Hub (marcadas «sugeridas» hasta
  que Juan las edita). Se guardan en settings/tablero-libros.json.
· La autoclasificación: al Hub van solo {id, t (título), a (autor)}; vuelven listas, filas y la colección (Biblio.aplicar).
  Se vuelve a pedir solo si cambia la huella de la biblioteca, o con «Reclasificar».
· Las filas de la pantalla Libros (Biblio.filas): Seguir leyendo, las del Hub, Recién agregados, Lo más leído y cada lista.
· Ronda 6 · Libros A (Juan, 29-nov): el título limpio (Biblio.limpiar: sin «(1)», «(z-lib.org)», «(PDFDrive)», con _ y -
  como espacios y el autor aparte si viene tras un guion; un hash de 12+ hexadecimales es «Sin título»), el buscador
  (Biblio.buscar: título o autor, sin tildes ni mayúsculas, sin red) y la portada elegida por libro (Biblio.portada:
  «respaldo», «original», «oficial» o nil = automática).
· Ronda 7 · Portadas oficiales (Juan, 29-nov): para los libros sin una portada propia buena (PDF, sin imagen o muy chica)
  se busca la oficial por título, autor e ISBN (Biblio.pedidoPortadas: solo esos tres con el id) y la imagen queda en
  disco (koreader/cache/tablero-portadas/<id>.jpg|png); lo hallado y lo no hallado se anota en estado.oficiales por libro
  con la huella de lo buscado, para no volver a buscarlo (lo no hallado, otra vez a los 30 días; si falló la red, al día).
--]]

local Comun = require("tablero_comun")
local Idioma = require("tablero_idioma")

local Biblio = {}
Biblio.MAX_PEDIDO = 400       -- libros por pedido al Hub (kindlelibros.js acepta 400)
Biblio.DIAS_NUEVO = 14        -- «Recién agregado»: llegó hace 14 días o menos y no se ha abierto
Biblio.TERMINADO = 0.99

-- ── Ids y huellas (sin bibliotecas: aritmética simple, menor que 2^31 para el %x de LuaJIT en el Kindle) ──
local function hash(s, base, mult)
    local h = base
    for i = 1, #s do h = (h * mult + s:byte(i)) % 2147483647 end
    return h
end

--- Un id corto y estable para un libro: 12 hexadecimales sacados de su ruta dentro de documents.
function Biblio.id(rel)
    rel = tostring(rel or "")
    return (string.format("%08x", hash(rel, 5381, 33)) .. string.format("%08x", hash(rel, 7, 131))):sub(1, 12)
end

--- La huella de la biblioteca: cambia si entra, sale o cambia de título algún libro.
function Biblio.huella(libros)
    local l = {}
    for _, x in ipairs(libros or {}) do l[#l + 1] = x.id .. "|" .. x.titulo .. "|" .. (x.autor or "") end
    table.sort(l)
    local s = table.concat(l, "\n")
    return string.format("%08x%08x", hash(s, 5381, 33), hash(s, 7, 131)) .. "-" .. #l
end

-- ── Los libros ──

-- ── Títulos limpios, tildes y mayúsculas (UTF-8 a mano: el string de Lua solo conoce ASCII) ──

-- Letras latinas con tilde (U+00C0 a U+00FF, que en UTF-8 empiezan con el byte 195) → sin tilde y en minúscula.
local SIN_TILDE = {}
for b, l in pairs({ [128] = "a", [129] = "a", [130] = "a", [131] = "a", [132] = "a", [133] = "a", [134] = "ae", [135] = "c",
    [136] = "e", [137] = "e", [138] = "e", [139] = "e", [140] = "i", [141] = "i", [142] = "i", [143] = "i", [145] = "n",
    [146] = "o", [147] = "o", [148] = "o", [149] = "o", [150] = "o", [152] = "o", [153] = "u", [154] = "u", [155] = "u",
    [156] = "u", [157] = "y", [159] = "ss" }) do
    SIN_TILDE[string.char(195, b)] = l
    if b >= 128 and b <= 158 and b ~= 159 then SIN_TILDE[string.char(195, b + 32)] = l end   -- la minúscula: 32 más
end
SIN_TILDE[string.char(195, 191)] = "y"

--- Para comparar: minúsculas, sin tildes y la puntuación como espacio («Séneca» → «seneca»).
function Biblio.normalizar(s)
    s = tostring(s or ""):gsub("\195[\128-\191]", function(c) return SIN_TILDE[c] or c end):lower()
    return (s:gsub("[%p%s]+", " "):gsub("^ ", ""):gsub(" $", ""))
end

--- MAYÚSCULAS también para las letras con tilde (las versalitas del autor en la portada de respaldo).
function Biblio.mayusculas(s)
    return (tostring(s or ""):upper():gsub("\195([\160-\190])", function(c)
        if c:byte() == 183 then return nil end   -- ÷ se queda
        return string.char(195, c:byte() - 32)
    end))
end

local function recortar(s) return (tostring(s or ""):gsub("%s+", " "):gsub("^%s+", ""):gsub("%s+$", "")) end

--- La primera letra en mayúscula (también una con tilde).
local function capital(s)
    local c = s:match("^\195[\128-\191]") or s:sub(1, 1)
    return Biblio.mayusculas(c) .. s:sub(#c + 1)
end

--- Lo que se tira de un nombre: «(1)», «(z-lib.org)», «(PDFDrive)», «[libgen.rs]» y parecidos (números o sitios).
local function esBasura(dentro)
    local d = dentro:lower()
    if d:match("^%s*%d+%s*$") then return true end
    for _, p in ipairs({ "z%-lib", "z%-library", "pdfdrive", "libgen", "ebook", "epub%-?libre", "anna.?s archive", "%.com", "%.org", "%.net", "%.rs", "%.is" }) do
        if d:find(p) then return true end
    end
    return false
end

local function esHash(s) return #s >= 12 and s:match("^%x+$") ~= nil end

local function autorValido(a)
    a = recortar(a)
    local n = Biblio.normalizar(a)
    if n == "" or n == "unknown" or n == "unknown author" or n == "desconocido" or n == "autor desconocido" or n == "anonymous" then return "" end
    return a
end

--- Un título limpio para mostrar. «nombre» es el del archivo sin extensión (de_archivo = true) o el de los metadatos.
--- Devuelve título, autor (o "" si no venía) y el hash corto (8) cuando el título era un hash («Sin título · 2ccf7ab2»).
function Biblio.limpiar(nombre, de_archivo)
    local n = tostring(nombre or ""):gsub("[%c]", " ")
    n = n:gsub("%s*([%(%[])([^%(%)%[%]]*)([%)%]])", function(_, dentro) if esBasura(dentro) then return " " end end)
    n = recortar(n)
    if esHash(n:gsub("[%s_%-]", "")) then return Idioma.t("Sin título"), "", n:gsub("[%s_%-]", ""):sub(1, 8):lower() end
    if not de_archivo then return n, "", nil end
    local sin_espacios = not n:find(" ")
    n = recortar(n:gsub("_+", " "))
    local t, a = n:match("^(.-)%s+%-%s+(.+)$")
    -- «cuentos_de_la_selva-horacio_quiroga»: sin espacios, el guion separa el título (de varias palabras) del autor
    if not t and sin_espacios then t, a = n:match("^([^%-]+ [^%-]+)%-(.+)$") end
    if t and a and not a:find("%d") and select(2, a:gsub("%S+", "")) <= 5 then
        n, a = recortar(t), recortar(a:gsub("%-", " "))
    else
        a = ""
    end
    if sin_espacios then n = recortar(n:gsub("%-+", " ")) end
    if n == "" then return Idioma.t("Sin título"), a, nil end
    if not n:find("%u") then n = capital(n) end
    if a ~= "" and not a:find("%u") then a = a:gsub("(%S+)", capital) end
    return n, a, nil
end

--- El nombre debajo de la portada: el título, o «Sin título · 2ccf7ab2».
function Biblio.nombre(x)
    if x.hash then return x.titulo .. " · " .. x.hash end
    return x.titulo
end

--- Un libro con lo que se sabe de él (bi = lo de BookInfoManager, o nil).
function Biblio.libro(ruta, bi, avance, mtime)
    local rel = tostring(ruta):gsub("^" .. Comun.CARPETA_LIBROS:gsub("%p", "%%%0") .. "/?", "")
    local archivo = tostring(ruta):gsub("^.*/", ""):gsub("%.[%w]+$", "")
    local t, a, h = Biblio.limpiar(archivo, true)
    local o = { ruta = ruta, id = Biblio.id(rel), titulo = t, autor = a, hash = h, avance = avance, mtime = mtime or 0, pdf = Comun.extension(ruta) == "pdf" }
    if bi and bi.has_meta and not bi.ignore_meta then
        if bi.title and recortar(bi.title) ~= "" then
            local tm, _, hm = Biblio.limpiar(bi.title, false)
            if tm ~= "" then o.titulo, o.hash = tm, hm end
        end
        if bi.authors and bi.authors ~= "" then
            local l = {}
            for x in tostring(bi.authors):gmatch("[^\n]+") do x = autorValido(x); if x ~= "" then l[#l + 1] = x end end
            if #l > 0 then o.autor = table.concat(l, ", ") end
        end
    end
    if o.hash then o.autor = "" end
    -- Ronda 7: el ISBN de los metadatos, si el libro lo trae (solo para buscar la portada oficial). -- PROBAR EN EL KINDLE
    o.isbn = bi and Biblio.isbn(bi.identifiers) or ""
    return o
end

--- El buscador: los libros cuyo título o autor tienen todas las palabras de «q» (sin tildes ni mayúsculas).
function Biblio.buscar(libros, q)
    local palabras = {}
    for p in Biblio.normalizar(q):gmatch("%S+") do palabras[#palabras + 1] = p end
    local out = {}
    for _, x in ipairs(libros or {}) do
        local h = " " .. Biblio.normalizar(x.titulo .. " " .. (x.autor or "") .. " " .. (x.hash or "")) .. " "
        local todas = true
        for _, p in ipairs(palabras) do if not h:find(p, 1, true) then todas = false; break end end
        if todas then out[#out + 1] = x end
    end
    return out
end

--- Todos los libros: lo último leído primero (como la v1), luego por nombre.
function Biblio.cargar()
    local lfs = require("libs/libkoreader-lfs")
    local hist = Comun.historial()
    local rutas = Comun.ordenar(Comun.listarLibros(), hist)
    local BIM = Comun.bookinfo()
    local libros, por_id, por_ruta = {}, {}, {}
    for _, r in ipairs(rutas) do
        local bi
        if BIM then
            local ok, x = pcall(BIM.getBookInfo, BIM, r, false)
            if ok then bi = x end
        end
        local o = Biblio.libro(r, bi, Comun.avance(r), lfs.attributes(r, "modification"))
        while por_id[o.id] do o.id = Biblio.id(o.id .. r) end   -- dos rutas con el mismo id (casi imposible)
        libros[#libros + 1] = o
        por_id[o.id], por_ruta[r] = o, o
    end
    return { libros = libros, por_id = por_id, por_ruta = por_ruta, historial = hist }
end

--- Lo que va al Hub: solo id, título y autor (nunca la ruta, ni lo leído).
function Biblio.pedido(libros)
    local l = {}
    for i, x in ipairs(libros or {}) do
        if i > Biblio.MAX_PEDIDO then break end
        l[#l + 1] = { id = x.id, t = x.titulo, a = x.autor or "" }
    end
    return require("json").encode({ libros = l })
end

--- La etiqueta blanca de una portada: Terminado, Recién agregado o (en las filas que recomiendan) Por leer.
function Biblio.etiqueta(x, por_leer, ahora)
    if x.avance and x.avance >= Biblio.TERMINADO then return Idioma.t("Terminado") end
    if x.avance then return nil end
    if (x.mtime or 0) > (ahora or os.time()) - Biblio.DIAS_NUEVO * 86400 then return Idioma.t("Recién agregado") end
    if por_leer then return Idioma.t("Por leer") end
    return nil
end

-- ── El archivo de las listas ──

function Biblio.archivo()
    return require("datastorage"):getSettingsDir() .. "/tablero-libros.json"
end

local estado
function Biblio.estado()
    if estado then return estado end
    local t = Comun.leerArchivo(Biblio.archivo())
    local ok, o = pcall(function() return require("json").decode(t) end)
    if not ok or type(o) ~= "table" then o = {} end
    if type(o.listas) ~= "table" then o.listas = {} end
    if type(o.clasif) ~= "table" then o.clasif = {} end
    if type(o.portadas) ~= "table" then o.portadas = {} end
    if type(o.oficiales) ~= "table" then o.oficiales = {} end
    o.sig = tonumber(o.sig) or 1
    estado = o
    return estado
end

function Biblio.olvidar() estado = nil end   -- para volver a leer el archivo (pruebas)

function Biblio.guardar()
    local e = Biblio.estado()
    local ok, t = pcall(require("json").encode, e)
    if ok and t then Comun.guardarArchivo(Biblio.archivo(), t) end
end

local function nombreLimpio(n)
    n = tostring(n or ""):gsub("[%c]", " "):gsub("%s+", " "):gsub("^%s+", ""):gsub("%s+$", "")
    return n:sub(1, 40)
end

function Biblio.listas() return Biblio.estado().listas end

--- La portada que Juan eligió para un libro desde su ⋮: "respaldo", "original", "oficial" o nil (automática).
function Biblio.portada(id) return Biblio.estado().portadas[id] end

function Biblio.elegirPortada(id, modo)
    Biblio.estado().portadas[id] = (modo == "respaldo" or modo == "original" or modo == "oficial") and modo or nil
    Biblio.guardar()
end

function Biblio.lista(id)
    for _, l in ipairs(Biblio.listas()) do if l.id == id then return l end end
    return nil
end

function Biblio.porNombre(nombre)
    local n = nombreLimpio(nombre):lower()
    for _, l in ipairs(Biblio.listas()) do if tostring(l.nombre):lower() == n then return l end end
    return nil
end

--- Una lista nueva de Juan (no sugerida). Si ya hay una con ese nombre, devuelve esa.
function Biblio.crear(nombre)
    nombre = nombreLimpio(nombre)
    if nombre == "" then return nil end
    local ya = Biblio.porNombre(nombre)
    if ya then return ya end
    local e = Biblio.estado()
    local l = { id = "l" .. e.sig, nombre = nombre, sugerida = false, libros = {} }
    e.sig = e.sig + 1
    table.insert(e.listas, l)
    Biblio.guardar()
    return l
end

function Biblio.renombrar(id, nombre)
    local l = Biblio.lista(id)
    nombre = nombreLimpio(nombre)
    if not l or nombre == "" then return false end
    -- Una sugerida que Juan renombra ya está decidida: su nombre viejo no se vuelve a sugerir.
    if l.sugerida then local e = Biblio.estado(); e.borradas = e.borradas or {}; e.borradas[tostring(l.nombre):lower()] = true end
    l.nombre, l.sugerida = nombre, false
    Biblio.guardar()
    return true
end

function Biblio.borrar(id)
    local e = Biblio.estado()
    for i, l in ipairs(e.listas) do
        if l.id == id then
            table.remove(e.listas, i)
            -- Una sugerida borrada no vuelve a aparecer en la próxima clasificación.
            if l.sugerida then e.borradas = e.borradas or {}; e.borradas[tostring(l.nombre):lower()] = true end
            Biblio.guardar()
            return true
        end
    end
    return false
end

--- Quedarse con una sugerida tal cual (deja de ser «sugerida»).
function Biblio.adoptar(id)
    local l = Biblio.lista(id)
    if not l then return false end
    l.sugerida = false
    Biblio.guardar()
    return true
end

function Biblio.contiene(lista, libro_id)
    for _, x in ipairs(lista.libros or {}) do if x == libro_id then return true end end
    return false
end

--- Pone o quita un libro de una lista (editarla la vuelve de Juan). Devuelve true si quedó adentro.
function Biblio.alternar(lista_id, libro_id)
    local l = Biblio.lista(lista_id)
    if not l then return nil end
    l.sugerida = false
    for i, x in ipairs(l.libros) do
        if x == libro_id then table.remove(l.libros, i); Biblio.guardar(); return false end
    end
    table.insert(l.libros, libro_id)
    Biblio.guardar()
    return true
end

-- ── Portadas oficiales (Ronda 7) ──

Biblio.PORTADAS_LOTE = 20        -- libros por pedido al Worker (kindleportadas.js acepta 20)
Biblio.OTRA_VEZ_DIAS = 30        -- lo no hallado se vuelve a buscar a los 30 días
Biblio.ERROR_DIAS = 1            -- si la búsqueda falló (red, cupo), al día siguiente
local IMG_OK = "^ol:%d+$"
local IMG_GB = "^gb:[%w_%-]+$"

--- La carpeta de las portadas bajadas (fuera del complemento: una actualización no las borra).
local carpeta_portadas
function Biblio.carpetaPortadas()
    if carpeta_portadas then return carpeta_portadas end
    local DataStorage = require("datastorage")
    local lfs = require("libs/libkoreader-lfs")
    local base = DataStorage:getDataDir() .. "/cache"
    if lfs.attributes(base, "mode") ~= "directory" then pcall(lfs.mkdir, base) end
    local d = base .. "/tablero-portadas"
    if lfs.attributes(d, "mode") ~= "directory" then pcall(lfs.mkdir, d) end
    if lfs.attributes(d, "mode") == "directory" then carpeta_portadas = d end
    return d
end

--- El ISBN de verdad (10 o 13 cifras con su dígito de control) dentro de un texto («urn:isbn:978-…»), o "".
function Biblio.isbn(s)
    for c in tostring(s or ""):gsub("[%-%s]", ""):upper():gmatch("[%dX]+") do
        local n = 0
        if #c == 13 and c:match("^97[89]%d+$") then
            for i = 1, 13 do n = n + tonumber(c:sub(i, i)) * ((i % 2 == 0) and 3 or 1) end
            if n % 10 == 0 then return c end
        elseif #c == 10 and c:match("^%d+X?$") then
            for i = 1, 10 do local d = c:sub(i, i); n = n + (d == "X" and 10 or tonumber(d)) * (11 - i) end
            if n % 11 == 0 then return c end
        end
    end
    return ""
end

--- La huella de lo que se busca de un libro: si cambia su título, autor o ISBN, se vuelve a buscar.
function Biblio.claveOficial(x)
    return Biblio.normalizar(x.titulo) .. "|" .. Biblio.normalizar(x.autor or "") .. "|" .. (x.isbn or "")
end

--- ¿Le falta una portada propia buena? Los PDF siempre (su primera página no sirve); los demás cuando CoverBrowser ya
--- miró (bi.cover_fetched) y no trae, la ignora o es muy chica (cover_w × cover_h, como la guarda CoverBrowser).
function Biblio.sinPropia(x, bi)
    if x.pdf then return true end
    if type(bi) ~= "table" or not bi.cover_fetched then return false end
    if not bi.has_cover or bi.ignore_cover then return true end
    local w, h = tonumber(bi.cover_w) or 0, tonumber(bi.cover_h) or 0
    return w > 0 and h > 0 and w < 70 and h < 100
end

--- La portada oficial ya bajada de un libro: su archivo en disco (o nil). o.registro = lo anotado.
function Biblio.oficial(id)
    local r = Biblio.estado().oficiales[id]
    if type(r) ~= "table" or not r.f or not tostring(r.f):match("^[%w]+%.[jp][pn]g$") then return nil, r end
    local ruta = Biblio.carpetaPortadas() .. "/" .. r.f
    local f = io.open(ruta, "rb")
    if not f then return nil, r end
    f:close()
    return ruta, r
end

--- ¿Hay que buscar la oficial de este libro? (forzar = «Buscar portadas de toda la biblioteca»: lo no hallado también).
function Biblio.porBuscar(x, ahora, forzar)
    if x.hash or #Biblio.normalizar(x.titulo) < 2 then return false end   -- «Sin título»: no hay qué buscar
    local r = Biblio.estado().oficiales[x.id]
    if type(r) ~= "table" or r.q ~= Biblio.claveOficial(x) then return true end
    if r.f then return Biblio.oficial(x.id) == nil end   -- se borró el archivo: otra vez
    if forzar then return true end
    local dias = r.e and Biblio.ERROR_DIAS or Biblio.OTRA_VEZ_DIAS
    return (tonumber(r.t) or 0) < (ahora or os.time()) - dias * 86400
end

--- Hasta n bytes sin partir una letra de UTF-8 (el Worker acepta 30 KB por pedido).
local function corto(s, n)
    s = tostring(s or "")
    if #s <= n then return s end
    return (s:sub(1, n):gsub("[\192-\255][\128-\191]*$", ""))
end

--- Lo que va al Worker: solo id, título, autor e ISBN (nunca la ruta ni lo leído).
function Biblio.pedidoPortadas(libros)
    local l = {}
    for i, x in ipairs(libros or {}) do
        if i > Biblio.PORTADAS_LOTE then break end
        l[#l + 1] = { id = x.id, t = corto(x.titulo, 160), a = corto(x.autor, 100), isbn = x.isbn or "" }
    end
    return require("json").encode({ libros = l })
end

--- La dirección de la imagen en el Worker («ol:123» → libros/portada/ol/123.jpg), o nil si img no tiene la forma.
function Biblio.urlPortada(puente, img)
    img = tostring(img or "")
    if not (img:match(IMG_OK) or img:match(IMG_GB)) or #img > 19 then return nil end
    return puente .. "libros/portada/" .. img:sub(1, 2) .. "/" .. img:sub(4) .. ".jpg"
end

--- Anota lo hallado (con el archivo ya en disco), lo no hallado (img "") o que falló (error).
function Biblio.anotarOficial(x, img, archivo, error)
    local e = Biblio.estado()
    e.oficiales[x.id] = { q = Biblio.claveOficial(x), i = img ~= "" and img or nil, f = archivo, e = error and true or nil, t = os.time() }
    Biblio.guardar()
end

--- Olvida la oficial de un libro (y borra su archivo): «Buscar portada otra vez» o una imagen que no abre.
function Biblio.olvidarOficial(id)
    local ruta = Biblio.oficial(id)
    if ruta then os.remove(ruta) end
    Biblio.estado().oficiales[id] = nil
    Biblio.guardar()
end

-- ── Autoclasificación ──

function Biblio.necesita(huella)
    return Biblio.estado().clasif.huella ~= huella
end

--- La respuesta del Hub → listas sugeridas (las de antes que Juan no tocó se reemplazan), filas y colección.
function Biblio.aplicar(r, huella, por_id)
    local e = Biblio.estado()
    local function ids(l, max)
        local out, v = {}, {}
        for _, id in ipairs(type(l) == "table" and l or {}) do
            id = tostring(id)
            if por_id[id] and not v[id] and #out < (max or 400) then v[id] = true; out[#out + 1] = id end
        end
        return out
    end
    local quedan = {}
    for _, l in ipairs(e.listas) do if not l.sugerida then quedan[#quedan + 1] = l end end
    e.listas = quedan
    for _, s in ipairs(type(r.listas) == "table" and r.listas or {}) do
        local n = nombreLimpio(s.nombre)
        local l = ids(s.ids)
        if n ~= "" and #l >= 2 and not Biblio.porNombre(n) and not (e.borradas and e.borradas[n:lower()]) then
            table.insert(e.listas, { id = "l" .. e.sig, nombre = n, sugerida = true, libros = l })
            e.sig = e.sig + 1
        end
    end
    local filas = {}
    for _, f in ipairs(type(r.filas) == "table" and r.filas or {}) do
        local l = ids(f.ids, 12)
        if #l >= 2 then filas[#filas + 1] = { titulo = nombreLimpio(f.titulo), ids = l } end
    end
    local c = type(r.coleccion) == "table" and r.coleccion or nil
    local col = c and { titulo = nombreLimpio(c.titulo), descripcion = tostring(c.descripcion or ""):sub(1, 120), ids = ids(c.ids, 8) } or nil
    if col and (#col.ids == 0 or col.titulo == "") then col = nil end
    e.clasif = { huella = huella, filas = filas, coleccion = col, ia = r.ia and true or false, fecha = os.time() }
    Biblio.guardar()
end

-- ── Lo que se ve ──

local function deIds(ids, por_id, max)
    local l = {}
    for _, id in ipairs(ids or {}) do
        if por_id[id] and #l < (max or 400) then l[#l + 1] = por_id[id] end
    end
    return l
end
Biblio.deIds = deIds

--- La colección de arriba (B): la del Hub, o «Tu biblioteca» con lo más nuevo sin abrir.
function Biblio.coleccion(b)
    local c = Biblio.estado().clasif.coleccion
    local l = c and deIds(c.ids, b.por_id, 8) or {}
    if #l > 0 then return { titulo = c.titulo, descripcion = c.descripcion or "", libros = l } end
    local nuevos = {}
    for _, x in ipairs(b.libros) do nuevos[#nuevos + 1] = x end
    table.sort(nuevos, function(p, q) if (p.avance ~= nil) ~= (q.avance ~= nil) then return p.avance == nil end; return (p.mtime or 0) > (q.mtime or 0) end)
    local n, cuatro = #b.libros, {}
    for i = 1, math.min(4, #nuevos) do cuatro[i] = nuevos[i] end
    return { titulo = Idioma.t("Tu biblioteca"), descripcion = n == 1 and Idioma.t("1 libro en tu Kindle.") or Idioma.t("{n} libros en tu Kindle.", { n = n }), libros = cuatro }
end

--- Las filas de C, en orden: { titulo, libros, tipo = "fila"|"top", por_leer, lista }.
function Biblio.filas(b)
    local out = {}
    local function fila(t, l, o)
        if #l == 0 then return end
        o = o or {}
        out[#out + 1] = { titulo = t, libros = l, tipo = o.tipo or "fila", por_leer = o.por_leer, lista = o.lista, sin_etiqueta = o.sin_etiqueta }
    end
    -- Seguir leyendo: abiertos y sin terminar, en el orden del historial.
    local seguir = {}
    for _, r in ipairs(b.historial or {}) do
        local x = b.por_ruta[r]
        if x and x.avance and x.avance > 0 and x.avance < Biblio.TERMINADO and #seguir < 12 then seguir[#seguir + 1] = x end
    end
    fila(Idioma.t("Seguir leyendo"), seguir)
    for _, f in ipairs(Biblio.estado().clasif.filas or {}) do fila(f.titulo, deIds(f.ids, b.por_id, 12), { por_leer = true }) end
    -- Recién agregados: lo que no se ha abierto, lo más nuevo primero.
    local nuevos = {}
    for _, x in ipairs(b.libros) do if not x.avance then nuevos[#nuevos + 1] = x end end
    table.sort(nuevos, function(p, q) return (p.mtime or 0) > (q.mtime or 0) end)
    for i = #nuevos, 13, -1 do nuevos[i] = nil end
    fila(Idioma.t("Recién agregados"), nuevos, { sin_etiqueta = true })   -- aquí todos son nuevos: la etiqueta sobra
    -- Lo más leído: lo que más avance tiene (con los terminados), con números grandes.
    local leidos = {}
    for _, x in ipairs(b.libros) do if x.avance and x.avance > 0 then leidos[#leidos + 1] = x end end
    table.sort(leidos, function(p, q) return p.avance > q.avance end)
    for i = #leidos, 5, -1 do leidos[i] = nil end
    if #leidos >= 2 then fila(Idioma.t("Lo más leído en tu biblioteca"), leidos, { tipo = "top" }) end
    -- Cada lista con libros.
    for _, l in ipairs(Biblio.listas()) do fila(l.nombre, deIds(l.libros, b.por_id, 12), { lista = l }) end
    return out
end

return Biblio
FIN_TABLERO_KOREADER
    cat > "$NUEVO/tablero_libros.lua" <<'FIN_TABLERO_KOREADER'
--[[
Tablero Spacio · Libros v2 (Spacio AM, 29-nov-2026, Ronda 3: Juan eligió «B + C»).
Fondo oscuro, el menú del tablero a la izquierda (Libros marcado) y tres vistas, página por página (sin desplazarse ni
animaciones; cada cambio de página es un refresco completo para que el negro no deje sombras):
· Inicio: arriba (B) la COLECCIÓN: título grande en serif, una línea, «Ver todo» y «Listas», y a la derecha 4 portadas
  altas; debajo (C) filas con nombres humanos: Seguir leyendo, las que propone el Hub (Porque leíste…, Para leer cuando
  los peques duermen…), Recién agregados, «Lo más leído» con números grandes contorneados, y cada lista. Las páginas
  siguientes son 3 filas. Tocar el nombre de una fila la abre entera.
· Ver todo / una lista / una fila: cuadrícula de portadas.
· Listas: cada lista como fila, con su ⋮ (Ver todo, Renombrar, Borrar, Guardar como mía si es sugerida).
Cada portada llena su tarjeta (esquinas redondeadas), lleva su etiqueta blanca (Recién agregado, Por leer, Terminado),
su avance (barra fina y %) y su ⋮ (Leer, Agregar a una lista…). Tocarla abre el libro en el lector de KOReader y al
cerrarlo vuelve aquí (main.lua). Mantener el dedo fuera de una portada: Ver todo, Listas, Reclasificar, Salir a KOReader.
Al abrir, si la biblioteca cambió, le pide al Hub listas y filas (solo títulos y autores; tablero_biblio.lua).
Ronda 6 · Libros A (Juan, 29-nov, prototipo «proto-libros-A»): la cuadrícula (Ver todo, una lista, una fila, la búsqueda)
lleva arriba «‹ Libros», el buscador blanco con lupa y el total; 2 filas × 6 portadas con el nombre DEBAJO (2 líneas como
mucho), la barra fina con el % si se empezó («Terminado» al 100 %); abajo dónde estás y ‹ 1 / N › grandes (90 px).
Sin portada, si es PDF (la primera página sale ilegible) o si la imagen es muy chica: la PORTADA DE RESPALDO A (blanca,
doble filete, adorno, título en serif que se ajusta al largo y el autor en versalitas), pintada aquí mismo con el
BlitBuffer (el ajuste del título queda en memoria). En el ⋮: «Usar portada de respaldo» / «Usar la original» por libro.
Ronda 7 · Portadas oficiales (Juan, 29-nov: «que todos tuvieran su portada oficial»): a los libros sin portada propia buena
(PDF, sin imagen o muy chica) se les busca la oficial en segundo plano, de a 20, una bajada a la vez y sin trabar nada: al
Worker van solo título, autor e ISBN (POST /libros/portadas) y la imagen la sirve el mismo Worker (GET /libros/portada/…).
Queda en disco y se usa en vez del respaldo; la portada propia buena se queda. En el ⋮: «Usar la portada oficial» y
«Buscar portada otra vez»; al mantener el dedo: «Buscar portadas de toda la biblioteca». El orden: lo que Juan eligió;
si no, la propia buena, la oficial y, si no hay ninguna, la de respaldo.
#1170 T7 · Mis libros (Juan, 2-dic-2026): en un Kindle de familia los libros que su dueña sube a su carpeta de Drive llegan
solos a documents/Mis libros (tablero_mislibros.lua) y aquí se ven como todos los demás; arriba, «Bajando 2 de 5» mientras
llegan, y la biblioteca se arma otra vez cuando llega uno.
Lo marcado «-- PROBAR EN EL KINDLE» no se pudo confirmar leyendo el código de KOReader.
--]]

local Blitbuffer = require("ffi/blitbuffer")
local ButtonDialog = require("ui/widget/buttondialog")
local ConfirmBox = require("ui/widget/confirmbox")
local Device = require("device")
local Font = require("ui/font")
local Geom = require("ui/geometry")
local GestureRange = require("ui/gesturerange")
local ImageWidget = require("ui/widget/imagewidget")
local InfoMessage = require("ui/widget/infomessage")
local InputContainer = require("ui/widget/container/inputcontainer")
local InputDialog = require("ui/widget/inputdialog")
local TextBoxWidget = require("ui/widget/textboxwidget")
local TextWidget = require("ui/widget/textwidget")
local UIManager = require("ui/uimanager")
local Biblio = require("tablero_biblio")
local Comun = require("tablero_comun")
local D = require("tablero_dibujo")
local Red = require("tablero_red")
local Idioma = require("tablero_idioma")
local MisLibros = require("tablero_mislibros")   -- #1170 T7: los libros de su carpeta de Drive (Kindle de familia)
local Screen = Device.screen

-- Los grises (16 en el Paperwhite): fondo casi negro como el prototipo, texto blanco.
local FONDO = Blitbuffer.COLOR_GRAY_1
local HERO = Blitbuffer.COLOR_GRAY_2
local TARJETA = Blitbuffer.COLOR_GRAY_3
local PISTA = Blitbuffer.COLOR_GRAY_4
local APAGADO = Blitbuffer.COLOR_GRAY_7
local SUAVE = Blitbuffer.COLOR_GRAY_B
local CLARO = Blitbuffer.COLOR_GRAY_D
local BLANCO = Blitbuffer.COLOR_WHITE
local NEGRO = Blitbuffer.COLOR_BLACK

local Libros = InputContainer:extend{
    name = "tablero_libros",
    covers_fullscreen = true,
    app = nil,
}

function Libros:init()
    self.vivo = true
    self.dimen = Geom:new{ x = 0, y = 0, w = Screen:getWidth(), h = Screen:getHeight() }
    self.ges_events = {
        Toque = { GestureRange:new{ ges = "tap", range = function() return self.dimen end } },
        Mantener = { GestureRange:new{ ges = "hold", range = function() return self.dimen end } },
        Deslizar = { GestureRange:new{ ges = "swipe", range = function() return self.dimen end } },
    }
    self.pedidas = {}
    self.respaldos = {}   -- id → true si su portada se pintó de respaldo (el ⋮ ofrece «Usar la original»)
    self.fuentes = {}     -- id → "propia" | "oficial" | "respaldo": lo que se pintó (el ⋮ ofrece las otras)
    self.widgets, self.piezas, self.botones = {}, {}, {}
    self.b = Biblio.cargar()
    self.vista, self.pagina = "inicio", 1
    self:medir()
    self:armar()
    UIManager:nextTick(function() if self.vivo then self:clasificar(false) end end)
    -- Las portadas oficiales que falten, después de la clasificación (una bajada a la vez).
    self.oficial_inicio = function() if self.vivo then self:portadasOficiales{} end end
    UIManager:scheduleIn(2, self.oficial_inicio)
    MisLibros.quizas(self)   -- #1170 T7: en un Kindle de familia, los libros nuevos de su carpeta de Drive llegan solos
end

--- #1170 T7 · Mis libros (tablero_mislibros.lua): llegó un libro (se vuelve a leer la biblioteca) o cambió «Bajando k de n».
function Libros:alMisLibros(que)
    if not self.vivo then return end
    if que == "libro" then self.b = Biblio.cargar() end
    if self.vista == "inicio" or que == "libro" then self:rearmar() end
end

-- ── Medidas (en proporción a la pantalla) ──

local function cara(nombre, tam, respaldo)
    local ok, f = pcall(Font.getFace, Font, nombre, tam)
    if ok and f then return f end
    return Font:getFace(respaldo or "tfont", tam)
end

function Libros:medir()
    local W, H = self.dimen.w, self.dimen.h
    local L = { W = W, H = H }
    L.m = math.floor(math.min(W, H) * 0.03)
    L.g = math.floor(L.m * 0.6)
    -- El menú de la izquierda mide lo mismo que el del Hub (96 de 1024 de diseño: Comun.zonasMenu), para que no cambie
    -- al pasar del tablero a Libros, Enfoque o Ajustes (Juan, 5-dic-2026). De pie (sin menú del Hub), como antes.
    L.menu = W > H and Comun.zonasMenu(W, H) or nil
    L.MW = L.menu and (L.menu[1].x + L.menu[1].w) or math.floor(math.min(W, H) * 0.105)
    L.X0, L.X1 = L.MW + L.m, W - L.m
    L.nav = math.floor(H * 0.06)
    L.titulo_fila = math.floor(H * 0.045)
    L.prog = math.max(12, math.floor(H * 0.022))      -- la barra de avance y el % debajo de cada portada
    L.toque = 90                                      -- lo mínimo que se toca con el dedo en tinta (Libros A)
    self.L = L
    -- Serif para la colección y las portadas sin imagen (KOReader trae Noto Serif para leer). -- PROBAR EN EL KINDLE
    self.f = {
        menu = Font:getFace("cfont", 9),
        fila = Font:getFace("tfont", 16),
        ojo = Font:getFace("cfont", 10),
        coleccion = cara("NotoSerif-Bold.ttf", 26),
        desc = Font:getFace("cfont", 14),
        boton = Font:getFace("tfont", 14),
        pct = Font:getFace("cfont", 9),
        etiqueta = Font:getFace("tfont", 9),
        cabecera = Font:getFace("tfont", 19),
        nav = Font:getFace("cfont", 12),
        flecha = Font:getFace("tfont", 22),
        -- Libros A
        nombre = Font:getFace("tfont", 12),
        volver = Font:getFace("tfont", 16),
        buscar = Font:getFace("cfont", 15),
        total = Font:getFace("tfont", 17),
        total_sub = Font:getFace("cfont", 12),
        pie = Font:getFace("tfont", 17),
        pie_sub = Font:getFace("cfont", 12),
        pagina = Font:getFace("tfont", 16),
    }
end

-- ── Piezas: lo que paintTo pinta en orden ──

function Libros:pieza(f) self.piezas[#self.piezas + 1] = f end

function Libros:rect(x, y, w, h, color, r)
    x, y, w, h = math.floor(x), math.floor(y), math.floor(w), math.floor(h)
    self:pieza(function(bb, ox, oy)
        if r and r > 0 then bb:paintRoundedRect(ox + x, oy + y, w, h, color, r) else bb:paintRect(ox + x, oy + y, w, h, color) end
    end)
end

function Libros:borde(x, y, w, h, g, color, r)
    x, y, w, h = math.floor(x), math.floor(y), math.floor(w), math.floor(h)
    self:pieza(function(bb, ox, oy) bb:paintBorder(ox + x, oy + y, w, h, g, color, r) end)
end

--- Pone un widget en (x, y); alinear «centro»/«derecha» dentro de w (y centrado en h si se da).
function Libros:poner(widget, x, y, w, h, alinear)
    self.widgets[#self.widgets + 1] = widget
    local s = widget:getSize()
    local px, py = x, y
    if alinear == "centro" then px = x + math.floor((w - s.w) / 2)
    elseif alinear == "derecha" then px = x + w - s.w end
    if h then py = y + math.floor((h - s.h) / 2) end
    px, py = math.floor(px), math.floor(py)
    self:pieza(function(bb, ox, oy) widget:paintTo(bb, ox + px, oy + py) end)
    return s, px, py
end

function Libros:texto(t, f, color, ancho)
    return TextWidget:new{ text = t, face = f, fgcolor = color or BLANCO, max_width = ancho and math.floor(ancho) or nil }
end

function Libros:parrafo(t, f, ancho, lineas, fondo, color, alinear)
    local lh = math.ceil(f.size * 1.3)
    return TextBoxWidget:new{
        text = t, face = f, width = math.floor(ancho), alignment = alinear or "left",
        fgcolor = color or BLANCO, bgcolor = fondo or FONDO,
        height = lineas * lh + 2, height_overflow_show_ellipsis = true,
    }
end

--- Un lugar que se toca: accion al tocar, mantener (opcional) al mantener el dedo.
function Libros:boton(x, y, w, h, accion, mantener)
    self.botones[#self.botones + 1] = { g = Geom:new{ x = math.floor(x), y = math.floor(y), w = math.floor(w), h = math.floor(h) }, accion = accion, mantener = mantener }
end

function Libros:botonTexto(x, y, w, h, t, lleno, accion)
    local r = math.floor(h * 0.22)
    if lleno then self:rect(x, y, w, h, BLANCO, r) else self:borde(x, y, w, h, 2, CLARO, r) end
    self:poner(self:texto(t, self.f.boton, lleno and NEGRO or BLANCO), x, y, w, h, "centro")
    self:boton(x, y, w, h, accion)
end

-- ── Portadas ──

--- La imagen de la portada que llena w × h (recortada al centro, como CoverBrowser la guardó), o nil.
function Libros:imagen(libro, w, h)
    local BIM = Comun.bookinfo()
    if not BIM then return nil end
    local specs = { max_cover_w = math.max(w, math.ceil(h * 0.8)), max_cover_h = math.max(h, math.ceil(w * 1.6)) }
    local ok, bi = pcall(BIM.getBookInfo, BIM, libro.ruta, true)
    if not ok or not bi then self:pedir(libro.ruta, specs); return nil end
    local img
    if bi.cover_bb then
        local iw, ih = 0, 0
        pcall(function() iw, ih = bi.cover_bb:getWidth(), bi.cover_bb:getHeight() end)
        -- Muy chica (menos de la mitad de la tarjeta a lo ancho y a lo alto): estirada se vería borrosa → respaldo.
        local chiquita = iw > 0 and iw < w * 0.5 and ih < h * 0.5
        if bi.has_cover and not bi.ignore_cover and not chiquita then
            img = ImageWidget:new{ image = bi.cover_bb, width = w, height = h, scale_factor = 0, crop_to_fit = true }
        else
            bi.cover_bb:free()
        end
    end
    local chica = img and BIM.isCachedCoverInvalid and BIM.isCachedCoverInvalid(bi, specs)
    if not bi.cover_fetched or chica then self:pedir(libro.ruta, specs) end
    return img
end

function Libros:pedir(ruta, specs)
    if self.pedidas[ruta] then return end
    self.pedidas[ruta] = true
    self.por_pedir = self.por_pedir or {}
    self.por_pedir[#self.por_pedir + 1] = { filepath = ruta, cover_specs = specs }
end

--- Le pide a CoverBrowser las portadas que faltan (en segundo plano) y rearma la página cuando termina.
function Libros:pedirPortadas()
    local l = self.por_pedir
    self.por_pedir = nil
    local BIM = Comun.bookinfo()
    if not l or #l == 0 or not BIM or not BIM.extractInBackground then return end
    UIManager:nextTick(function()
        if not self.vivo then return end
        local ok, lanzado = pcall(BIM.extractInBackground, BIM, l)
        if not ok or not lanzado then return end
        local n = 0
        self.revisar = function()
            n = n + 1
            if not self.vivo then return end
            if BIM.isExtractingInBackground and BIM:isExtractingInBackground() and n < 60 then
                UIManager:scheduleIn(2, self.revisar)
            else
                self:armar()
                UIManager:setDirty(self, "full")
            end
        end
        UIManager:scheduleIn(2, self.revisar)
    end)
end

-- ── Portada de respaldo A (Juan, 29-nov): blanca, doble filete, adorno, título en serif que se ajusta, autor en versalitas ──

local AJUSTES, n_ajustes = {}, 0   -- lo ya medido (título y tamaño → líneas), para no medir en cada página

--- El ancho con que KOReader pintará «t» con la cara f.
function Libros:ancho(t, f)
    local w = TextWidget:new{ text = t, face = f }
    local a = w:getSize().w
    w:free()
    return a
end

--- Parte «t» en líneas de hasta maxw con la cara f. Devuelve las líneas y si cada palabra cabe sola en el ancho.
function Libros:partir(t, f, maxw)
    local k = "p|" .. t .. "|" .. maxw .. "|" .. tostring(f.hash or f.name) .. "|" .. tostring(f.size)
    local c = AJUSTES[k]
    if c then return c[1], c[2] end
    local lineas, actual, cabe = {}, nil, true
    for p in tostring(t):gmatch("%S+") do
        if self:ancho(p, f) > maxw then cabe = false end
        local prueba = actual and (actual .. " " .. p) or p
        if actual and self:ancho(prueba, f) > maxw then lineas[#lineas + 1] = actual; actual = p else actual = prueba end
    end
    if actual then lineas[#lineas + 1] = actual end
    if n_ajustes > 800 then AJUSTES, n_ajustes = {}, 0 end
    AJUSTES[k], n_ajustes = { lineas, cabe }, n_ajustes + 1
    return lineas, cabe
end

--- El tamaño más grande con que el título cabe: cada palabra en el ancho, hasta «lmax» líneas y el alto «maxh».
function Libros:ajustar(t, maxw, maxh, smax, smin, lmax)
    local k = "a|" .. t .. "|" .. maxw .. "|" .. maxh .. "|" .. smax .. "|" .. smin
    if AJUSTES[k] then return AJUSTES[k] end
    local r
    for s = smax, smin, -1 do
        local f = cara("NotoSerif-Bold.ttf", s)
        local lineas, cabe = self:partir(t, f, maxw)
        local paso = math.ceil(f.size * 1.1)
        if cabe and #lineas <= lmax and #lineas * paso <= maxh then r = { f = f, lineas = lineas, paso = paso }; break end
    end
    if not r then   -- ni con la letra más chica: las primeras líneas y la última se corta con «…»
        local f = cara("NotoSerif-Bold.ttf", smin)
        local paso = math.ceil(f.size * 1.1)
        local lineas = self:partir(t, f, maxw)
        local max = math.max(1, math.min(lmax, math.floor(maxh / paso)))
        if #lineas > max then
            local l = {}
            for i = 1, max - 1 do l[i] = lineas[i] end
            l[max] = table.concat(lineas, " ", max)
            lineas = l
        end
        r = { f = f, lineas = lineas, paso = paso }
    end
    AJUSTES[k], n_ajustes = r, n_ajustes + 1
    return r
end

--- La portada oficial ya bajada (Ronda 7) que llena w × h, o nil. Si el archivo no abre, se borra (se vuelve a buscar).
function Libros:imagenOficial(libro, w, h)
    local ruta = Biblio.oficial(libro.id)
    if not ruta then return nil end
    local ok, img = pcall(function()
        local im = ImageWidget:new{ file = ruta, width = w, height = h, scale_factor = 0, crop_to_fit = true }
        im:getSize()   -- la abre aquí: si está rota se sabe ya, no al pintar -- PROBAR EN EL KINDLE (JPEG de Open Library)
        return im
    end)
    if ok and img then return img end
    Biblio.olvidarOficial(libro.id)
    return nil
end

--- La imagen de un libro y de dónde salió: lo que Juan eligió en el ⋮ («respaldo», «original», «oficial»); si no, la
--- propia buena (nunca la primera página de un PDF), la oficial bajada y, si no hay, nil (la de respaldo).
function Libros:elegirImagen(libro, w, h)
    local modo = Biblio.portada(libro.id)
    if modo == "respaldo" then return nil end
    if modo == "oficial" then
        local img = self:imagenOficial(libro, w, h)
        if img then return img, "oficial" end
        modo = nil
    end
    if modo == "original" or not libro.pdf then
        local img = self:imagen(libro, w, h)
        if img then return img, "propia" end
    end
    local img = self:imagenOficial(libro, w, h)
    if img then return img, "oficial" end
    return nil
end

--- La portada de respaldo A en (x, y) de w × h (medidas en proporción a la maqueta de 140 × 200).
function Libros:respaldo(libro, x, y, w, h)
    local k = w / 140
    local function e(v) return math.max(1, math.floor(v * k + 0.5)) end
    self:rect(x, y, w, h, BLANCO)
    local m1, m2 = e(7), e(10.5)
    self:borde(x + m1, y + m1, w - 2 * m1, h - 2 * m1, math.max(2, e(1.6)), NEGRO)
    self:borde(x + m2, y + m2, w - 2 * m2, h - 2 * m2, 1, NEGRO)
    -- el adorno: raya corta con un rombo al centro
    local cx, ay = x + math.floor(w / 2), y + math.floor(h * 0.13)
    self:rect(cx - e(14), ay, 2 * e(14), math.max(1, e(1.2)), NEGRO)
    local rr = math.max(3, e(4.5))
    self:pieza(function(bb, ox, oy) D.rombo(bb, ox + cx, oy + ay, rr, NEGRO) end)
    -- el título, del tamaño más grande que cabe, centrado en su bloque
    local maxw, bt, bh = w - e(32), y + math.floor(h * 0.2), math.floor(h * 0.56)
    local A = self:ajustar(libro.titulo, maxw, bh, math.max(9, math.floor(w * 0.15)), math.max(8, math.floor(w * 0.075)), 5)
    local ws = {}
    for i, l in ipairs(A.lineas) do ws[i] = TextWidget:new{ text = l, face = A.f, fgcolor = NEGRO, max_width = maxw } end
    local th = ws[1] and ws[1]:getSize().h or 0
    local ty = bt + math.floor((bh - ((#ws - 1) * A.paso + th)) / 2)
    for i, wd in ipairs(ws) do self:poner(wd, x, ty + (i - 1) * A.paso, w, nil, "centro") end
    -- la raya chica y el autor en versalitas (o «ARCHIVO 2CCF7AB2» si el título era un hash)
    self:rect(cx - e(12), y + math.floor(h * 0.8), 2 * e(12), math.max(1, e(1.2)), NEGRO)
    local a = libro.hash and Idioma.t("ARCHIVO {hash}", { hash = Biblio.mayusculas(libro.hash) }) or Biblio.mayusculas(libro.autor or "")
    if a ~= "" and h > 90 then
        local fa = cara("NotoSerif-Regular.ttf", math.max(6, math.floor(w * 0.05 + 0.5)), "cfont")
        local aw = w - e(30)
        if self:ancho(a, fa) > aw then a = a:match("^(.-),") or a:match("^(.-) Y ") or a end   -- varios autores: el primero
        local t = TextWidget:new{ text = a, face = fa, fgcolor = NEGRO, max_width = aw }
        self:poner(t, x, y + math.floor(h * 0.895) - math.floor(t:getSize().h / 2), w, nil, "centro")
    end
end

--- Una portada en (x, y) de w × h sobre «fondo»; con su etiqueta, su ⋮ y su avance debajo (o.abajo: lo pone quien llama).
function Libros:portada(libro, x, y, w, h, o)
    o = o or {}
    local fondo = o.fondo or FONDO
    x, y, w, h = math.floor(x), math.floor(y), math.floor(w), math.floor(h)
    local img, fuente = self:elegirImagen(libro, w, h)
    if img then
        self:rect(x, y, w, h, TARJETA)
        self:poner(img, x, y)
        self.respaldos[libro.id] = nil
        self.fuentes[libro.id] = fuente
    else
        self:respaldo(libro, x, y, w, h)
        self.respaldos[libro.id] = true
        self.fuentes[libro.id] = "respaldo"
    end
    local r = math.max(4, math.floor(w * 0.07))
    self:pieza(function(bb, ox, oy) D.esquinas(bb, ox + x, oy + y, w, h, r, fondo) end)
    -- La etiqueta blanca abajo al centro.
    local et = o.etiqueta
    if et then
        local t = self:texto(et, self.f.etiqueta, NEGRO)
        local ts = t:getSize()
        local ew = math.min(w - 8, ts.w + 14)
        local eh = ts.h + 2
        local ex, ey = x + math.floor((w - ew) / 2), y + h - eh - 6
        self:rect(ex, ey, ew, eh, BLANCO, math.floor(eh / 3))
        self:poner(t, ex, ey, ew, eh, "centro")
    end
    -- El ⋮ arriba a la derecha.
    local mr = math.max(9, math.floor(w * 0.1))
    local mx, my = x + w - mr - 5, y + mr + 5
    self:pieza(function(bb, ox, oy) D.mas(bb, ox + mx, oy + my, mr, TARJETA, BLANCO) end)
    -- El avance: barra fina y % chico (discreto pero visible).
    local av = libro.avance
    if av and av > 0 and not o.abajo then
        local pct = av >= Biblio.TERMINADO and "100 %" or (math.floor(av * 100 + 0.5) .. " %")
        local t = self:texto(pct, self.f.pct, SUAVE)
        local tw = t:getSize().w
        local by = y + h + math.floor(self.L.prog * 0.4)
        local bw = math.max(10, w - tw - 6)
        self:rect(x, by, bw, 3, PISTA)
        self:rect(x, by, math.max(3, math.floor(bw * math.min(1, av))), 3, BLANCO)
        self:poner(t, x + bw + 6, by - math.floor(t:getSize().h / 2) + 1)
    end
    local menu = function() self:menuLibro(libro) end
    local mt = math.max(2 * mr + 10, math.min(60, math.floor(w * 0.45)))   -- el ⋮ se toca más grande de lo que se ve
    self:boton(x + w - mt, y, mt, mt, menu, menu)   -- el ⋮ (va primero: gana al toque de la portada)
    self:boton(x, y, w, h, function() self.app:abrirLibro(libro.ruta) end, menu)
end

-- ── Menú de la izquierda: el MISMO del tablero (Comun.TIRAS), con esta pantalla marcada ──

local TIRA_VIEJA = 12 * 3600   -- la tira del Hub se pide otra vez cada tanto (y al cambiar las etiquetas del perfil)
local MENU_FONDO, MENU_SEL = Blitbuffer.COLOR_GRAY_2, Blitbuffer.COLOR_GRAY_E   -- los grises de ktMenu_ del Hub (34 y 238)

local function be32(t, i) local a, b, c, d = t:byte(i, i + 3); return ((a * 256 + b) * 256 + c) * 256 + d end

--- Los renglones del menú: los del Hub (acostada) o, de pie, la pantalla en partes iguales. El primero llega hasta arriba
--- y el último hasta abajo: un toque en el borde también cuenta.
function Libros:filasMenu()
    local L, filas = self.L, {}
    if L.menu then
        for i, z in ipairs(L.menu) do
            local y0 = i == 1 and 0 or z.y
            local y1 = i == #L.menu and L.H or z.y + z.h
            filas[i] = { id = z.id, y = y0, h = y1 - y0, cy = z.y + z.h / 2, ih = z.h }
        end
    else
        local ih = L.H / #Comun.MENU
        for i, id in ipairs(Comun.MENU) do
            local y0, y1 = math.floor((i - 1) * ih), math.floor(i * ih)
            filas[i] = { id = id, y = y0, h = y1 - y0, cy = (i - 0.5) * ih, ih = ih }
        end
    end
    return filas
end

function Libros:armarMenu()
    local L = self.L
    local sel = self.menu_sel or "libros"
    local filas = self:filasMenu()
    if not self:pintarTira(sel) then self:dibujarMenu(sel, filas) end
    for _, f in ipairs(filas) do
        self:boton(0, f.y, L.MW, f.h, function() self:menuIr(f.id) end)
        self.botones[#self.botones].id = f.id
    end
    self:pedirTira(sel)
end

--- ¿La tira guardada es de este tamaño de pantalla? Devuelve su ancho y alto, o nil (no está, no es PNG o es de otra
--- pantalla o de otro giro).
function Libros:tiraSirve(ruta)
    local L = self.L
    local t = Comun.leerArchivo(ruta)
    if not t or #t < 24 or t:sub(1, 8) ~= "\137PNG\r\n\26\n" or t:sub(13, 16) ~= "IHDR" then return nil end
    local w, h = be32(t, 17), be32(t, 21)
    if math.abs(w - L.MW) > 1 or h ~= L.H then return nil end
    return w, h
end
--- La tira del Hub guardada (Comun.archivoTira), si es de este tamaño de pantalla. Devuelve true si la pintó.
function Libros:pintarTira(sel)
    local L = self.L
    if not L.menu or not Comun.TIRAS[sel] then return false end
    local ruta = Comun.archivoTira(sel)
    local w, h = self:tiraSirve(ruta)
    if not w then return false end
    local ok, img = pcall(function()
        local i = ImageWidget:new{ file = ruta, file_do_cache = false, width = w, height = h, scale_factor = 1 }
        i:getSize()
        return i
    end)
    if not ok or not img then return false end
    self.widgets[#self.widgets + 1] = img
    self:rect(0, 0, L.MW, L.H, MENU_FONDO)
    self:pieza(function(bb, ox, oy) img:paintTo(bb, ox, oy) end)
    return true
end

--- Sin la tira del Hub (antes de la primera bajada o sin red): el menú con la misma medida y los grises del Hub.
function Libros:dibujarMenu(sel, filas)
    local L = self.L
    self:rect(0, 0, L.MW, L.H, MENU_FONDO)
    local U = L.menu and (L.MW / 96) or 1
    for _, f in ipairs(filas) do
        local si = f.id == sel
        local cy = math.floor(f.cy - f.ih * 0.12)
        if si then self:rect(math.floor(8 * U), math.floor(f.cy - f.ih / 2 + 6 * U), L.MW - math.floor(16 * U), math.floor(f.ih - 12 * U), MENU_SEL, math.floor(16 * U)) end
        local c = si and FONDO or CLARO
        local s = math.floor(math.min(L.MW, f.ih) * 0.15)
        local cx, id = math.floor(L.MW / 2), f.id
        self:pieza(function(bb, ox, oy) D.icono(bb, id, ox + cx, oy + cy, s, c) end)
        self:poner(self:texto(Comun.nombre(id), self.f.menu, si and FONDO or SUAVE, L.MW - 6), 0, math.floor(f.cy + f.ih * 0.18), L.MW, nil, "centro")
    end
end

--- Pide al Hub la tira del menú con esta pantalla marcada (si no está o es vieja). Una bajada a la vez: si la red está
--- ocupada, se prueba la próxima vez que se arme la pantalla.
function Libros:pedirTira(sel)
    local L = self.L
    if not L.menu or not Comun.TIRAS[sel] or self.tira_pedida then return end
    local ruta = Comun.archivoTira(sel)
    local t = require("libs/libkoreader-lfs").attributes(ruta, "modification")
    if t and os.time() - t < TIRA_VIEJA and self:tiraSirve(ruta) then return end
    local cfg = Comun.config()
    if not cfg then return end
    local lanzado = Red.bajar{
        url = cfg.puente .. "?ancho=" .. math.min(L.W, L.H) .. "&alto=" .. math.max(L.W, L.H),
        cabeceras = Red.cabecerasWorker(cfg, { ["X-Kindle-Vista"] = "menu", ["X-Kindle-Horizontal"] = "1", ["X-Kindle-Menu"] = sel }),
        destino = ruta,
        tipo = "png",
        alListo = function(ok)
            if ok and self.vivo then
                self:armar()
                UIManager:setDirty(self, "ui", Geom:new{ x = self.dimen.x, y = self.dimen.y, w = L.MW, h = L.H })
            end
        end,
    }
    if lanzado then self.tira_pedida = true end
end

--- Una opción del menú de la izquierda: Inicio = el tablero; Libros y Enfoque son del Kindle; lo demás, las pantallas
--- que dibuja el Hub (tablero_pantalla.lua con esa vista).
function Libros:menuIr(id)
    if id == (self.menu_sel or "libros") then
        if self.ir then self:ir("inicio") end
    elseif id == "inicio" then self.app:abrirTablero()
    elseif id == "libros" then self.app:abrirLibros()
    elseif id == "enfoque" then self.app:abrirEnfoque()
    else self.app:abrirVista(id) end
end

-- ── Vistas ──

function Libros:liberar()
    for _, w in ipairs(self.widgets) do pcall(function() w:free() end) end
    self.widgets, self.piezas, self.botones = {}, {}, {}
end

function Libros:ir(vista, o)
    self.vista, self.pagina = vista, 1
    self.grilla = o
    self:armar()
    UIManager:setDirty(self, "full")
end

function Libros:armar()
    self:liberar()
    local L = self.L
    self:rect(0, 0, L.W, L.H, FONDO)
    self.paginas = 1
    self.nav_propio = false
    if self.vista == "grilla" and self.grilla then self:armarGrilla()
    elseif self.vista == "listas" then self:armarListas()
    else self.vista = "inicio"; self:armarInicio() end
    if not self.nav_propio then self:armarNav() end
    self:armarMenu()
    self:pedirPortadas()
end

--- Una fila: el nombre (tocarlo la abre entera) y las portadas que quepan.
function Libros:fila(f, y, h, fondo)
    local L = self.L
    fondo = fondo or FONDO
    local ts = self:poner(self:texto(f.titulo .. "  ›", self.f.fila, BLANCO, L.X1 - L.X0), L.X0, y)
    self:boton(L.X0, y, math.max(ts.w, 60), L.titulo_fila, f.abrir or function() self:ir("grilla", { titulo = f.titulo, libros = f.libros, lista = f.lista, por_leer = f.por_leer, sub = f.lista and self:subLista(f.lista) or nil }) end)
    local cy = y + L.titulo_fila
    local ch = h - L.titulo_fila - L.prog
    if f.tipo == "top" then return self:filaTop(f, cy, ch, fondo) end
    local cw = math.floor(ch * 0.69)
    local n = math.max(1, math.floor((L.X1 - L.X0 + L.g) / (cw + L.g)))
    for i = 1, math.min(n, #f.libros) do
        local x = f.libros[i]
        self:portada(x, L.X0 + (i - 1) * (cw + L.g), cy, cw, ch, { fondo = fondo, etiqueta = f.sin_etiqueta ~= true and Biblio.etiqueta(x, f.por_leer) or nil })
    end
end

--- «Lo más leído»: 4 puestos con el número grande contorneado y la portada encima, un poco a la derecha.
function Libros:filaTop(f, cy, ch, fondo)
    local L = self.L
    local iw = math.floor((L.X1 - L.X0 + L.g) / 4) - L.g
    local cw = math.min(math.floor(ch * 0.66), math.floor(iw * 0.62))
    local num = Font:getFace("tfont", math.max(20, math.floor(ch * 0.62 / 1.3)))
    for i = 1, math.min(4, #f.libros) do
        local x0 = L.X0 + (i - 1) * (iw + L.g)
        local borde = self:texto(tostring(i), num, SUAVE)
        local relleno = self:texto(tostring(i), num, fondo)
        self.widgets[#self.widgets + 1] = borde
        self.widgets[#self.widgets + 1] = relleno
        local s = borde:getSize()
        local nx, ny = x0 + 3, cy + ch - s.h + math.floor(s.h * 0.12)
        self:pieza(function(bb, ox, oy) D.contorneado(bb, borde, relleno, ox + nx, oy + ny, 3) end)
        self:portada(f.libros[i], x0 + iw - cw, cy, cw, ch, { fondo = fondo })
    end
end

function Libros:armarInicio()
    local L = self.L
    local filas = Biblio.filas(self.b)
    self.filas = filas
    self.paginas = 1 + math.ceil(math.max(0, #filas - 1) / 3)
    if self.pagina > self.paginas then self.pagina = self.paginas end
    if #self.b.libros == 0 then
        self:poner(self:parrafo(Idioma.t("No encontré libros en la carpeta documents del Kindle (EPUB o PDF)."), self.f.desc, L.X1 - L.X0, 2, FONDO, CLARO, "center"), L.X0, math.floor(L.H * 0.42))
        return
    end
    if self.pagina == 1 then
        local hh = math.floor(L.H * 0.6)
        self:armarColeccion(hh)
        if filas[1] then self:fila(filas[1], hh + math.floor(L.g * 1.2), L.H - hh - L.nav - L.g) end
    else
        local desde = 2 + (self.pagina - 2) * 3
        local alto = L.H - L.nav - L.m
        local fh = math.floor(alto / 3)
        for k = 0, 2 do
            local f = filas[desde + k]
            if f then self:fila(f, math.floor(L.m * 0.7) + k * fh, fh - L.g) end
        end
    end
end

--- B: la colección a la izquierda y 4 portadas altas a la derecha, sobre gris oscuro liso (un fondo desenfocado
--- dejaría manchas en la tinta).
function Libros:armarColeccion(hh)
    local L = self.L
    local c = Biblio.coleccion(self.b)
    self:rect(L.MW, 0, L.W - L.MW, hh, HERO)
    -- KOReader › (salir), discreto arriba a la derecha
    local k = self:texto("KOReader  ›", self.f.nav, SUAVE)
    local ks = k:getSize()
    self:poner(k, L.X1 - ks.w, math.floor(L.m * 0.5))
    self:boton(L.X1 - ks.w - L.m, 0, ks.w + 2 * L.m, ks.h + L.m, function() self.app:salir() end)
    -- #1170 T7: «Bajando 2 de 5» a la izquierda de «KOReader ›» mientras llegan libros de su carpeta de Drive
    local baj = MisLibros.texto()
    if baj then
        local bt = self:texto(baj, self.f.nav, SUAVE)
        self:poner(bt, L.X1 - ks.w - 2 * L.m - bt:getSize().w, math.floor(L.m * 0.5))
    end
    -- Izquierda: COLECCIÓN
    local lw = math.floor((L.X1 - L.X0) * 0.36)
    local lx = L.X0
    local y = math.floor(hh * 0.2)
    local s = self:poner(self:texto(Idioma.t("COLECCIÓN"), self.f.ojo, SUAVE), lx, y, lw, nil, "centro")
    y = y + s.h + math.floor(L.g * 0.8)
    s = self:poner(self:parrafo(c.titulo, self.f.coleccion, lw, 3, HERO, BLANCO, "center"), lx, y)
    y = y + s.h + L.g
    self:rect(lx + math.floor(lw * 0.25), y, math.floor(lw * 0.5), 1, APAGADO)
    y = y + L.g
    if c.descripcion and c.descripcion ~= "" then
        s = self:poner(self:parrafo(c.descripcion, self.f.desc, lw, 2, HERO, CLARO, "center"), lx, y)
        y = y + s.h + L.g
    end
    local bh = math.max(40, math.floor(L.H * 0.06))
    local bw = math.floor((lw - L.g) / 2)
    y = math.min(y + math.floor(L.g * 0.5), hh - bh - L.m)
    self:botonTexto(lx, y, bw, bh, Idioma.t("Ver todo"), true, function() self:verTodo() end)
    self:botonTexto(lx + bw + L.g, y, bw, bh, Idioma.t("Listas"), false, function() self:ir("listas") end)
    -- Derecha: 4 portadas altas
    local ax = lx + lw + L.m
    local cw = math.floor((L.X1 - ax - 3 * L.g) / 4)
    local top = math.floor(L.m * 0.5) + ks.h + L.g
    local ch = math.min(hh - top - L.prog - L.g, math.floor(cw * 2.3))
    for i = 1, math.min(4, #c.libros) do
        local x = c.libros[i]
        self:portada(x, ax + (i - 1) * (cw + L.g), top, cw, ch, { fondo = HERO, etiqueta = Biblio.etiqueta(x, true) })
    end
end

function Libros:cabecera(titulo, sub, derecha)
    local L = self.L
    local bh = math.max(38, math.floor(L.H * 0.055))
    local y = math.floor(L.m * 0.6)
    local bw = math.floor(L.W * 0.12)
    self:botonTexto(L.X0, y, bw, bh, Idioma.t("‹  Libros"), false, function() if self.vista == "grilla" and self.grilla and self.grilla.desde_listas then self:ir("listas") else self:ir("inicio") end end)
    local tx = L.X0 + bw + L.m
    local s = self:poner(self:texto(titulo, self.f.cabecera, BLANCO, L.X1 - tx - 260), tx, y, nil, bh)
    if sub then self:poner(self:texto(sub, self.f.nav, SUAVE), tx + s.w + L.g, y, nil, bh) end
    local x = L.X1
    for _, d in ipairs(derecha or {}) do
        local t = self:texto(d[1], self.f.boton, BLANCO)
        local w = t:getSize().w + 2 * L.m
        t:free()
        x = x - w
        self:botonTexto(x, y, w, bh, d[1], false, d[2])
        x = x - L.g
    end
    return y + bh + L.m
end

--- Libros A: toda la biblioteca (o una lista, una fila o lo buscado) en cuadrícula, página por página.
function Libros:armarGrilla()
    local L, G = self.L, self.grilla
    self.nav_propio = true
    local n = #G.libros
    local y0 = self:cabeceraBusqueda(G, n)
    local cols = L.W > L.H and 6 or 4
    local cw = math.floor((L.X1 - L.X0 - (cols - 1) * L.g) / cols)
    local lp = math.ceil(self.f.nombre.size * 1.25)
    local abajo = math.floor(L.g * 0.6) + 2 * lp + math.ceil(lp * 0.25) + self.f.pct.size + L.g   -- nombre y avance
    local alto = L.H - L.toque - math.floor(L.m * 0.3) - y0
    -- tantas filas como quepan con portadas de al menos 1,3 × su ancho (acostado: 2; de pie: 3), hasta 1 ÷ 0,7
    local filas = math.max(1, math.floor(alto / (math.floor(cw * 1.3) + abajo)))
    local fh = math.floor(alto / filas)
    local ch = math.max(40, math.min(math.floor(cw / 0.7), fh - abajo))
    local por = cols * filas
    self.paginas = math.max(1, math.ceil(n / por))
    if self.pagina > self.paginas then self.pagina = self.paginas end
    if n == 0 then
        local t = G.busqueda and Idioma.t("No encontré «{q}» en tu biblioteca. Prueba con otra palabra.", { q = G.busqueda })
            or (G.lista and Idioma.t("Esta lista está vacía. Agrega libros desde el ⋮ de una portada.") or Idioma.t("No hay libros aquí."))
        self:poner(self:parrafo(t, self.f.desc, L.X1 - L.X0, 2, FONDO, CLARO, "center"), L.X0, y0 + L.m * 3)
    end
    for i = 1, por do
        local x = G.libros[(self.pagina - 1) * por + i]
        if not x then break end
        local c, f = (i - 1) % cols, math.floor((i - 1) / cols)
        self:portadaGrilla(x, L.X0 + c * (cw + L.g), y0 + f * fh, cw, ch)
    end
    self:pieGrilla(G, n)
end

--- En la cuadrícula: la portada y, debajo, el nombre (2 líneas como mucho) y el avance, o «Terminado».
function Libros:portadaGrilla(libro, x, y, w, h)
    local L = self.L
    self:portada(libro, x, y, w, h, { abajo = true })
    local f = self.f.nombre
    local lp = math.ceil(f.size * 1.25)
    local lineas = self:partir(Biblio.nombre(libro), f, w)
    if #lineas > 2 then lineas = { lineas[1], table.concat(lineas, " ", 2) } end   -- la segunda se corta con «…»
    local ny = y + h + math.floor(L.g * 0.6)
    for i, l in ipairs(lineas) do self:poner(self:texto(l, f, BLANCO, w), x, ny + (i - 1) * lp) end
    local yb = ny + #lineas * lp + math.ceil(lp * 0.25)
    local av = libro.avance
    if av and av >= Biblio.TERMINADO then
        self:poner(self:texto(Idioma.t("Terminado"), self.f.pct, CLARO), x, yb - 2)
    elseif av and av > 0 then
        local t = self:texto(math.floor(av * 100 + 0.5) .. " %", self.f.pct, CLARO)
        local ts = t:getSize()
        local bw = math.max(10, w - ts.w - 10)
        local by = yb + math.floor(ts.h / 2) - 2
        self:rect(x, by, bw, 4, PISTA, 2)
        self:rect(x, by, math.max(4, math.floor(bw * math.min(1, av))), 4, BLANCO, 2)
        self:poner(t, x + w - ts.w, yb)
    end
end

--- Arriba: «‹ Libros», el buscador blanco con lupa (y la ✕ si hay búsqueda) y el total. Todo se toca hasta y0 (≥ 90 px).
function Libros:cabeceraBusqueda(G, n)
    local L = self.L
    local y, hh = math.floor(L.m * 0.6), math.max(56, math.floor(L.H * 0.095))
    local zona = math.max(L.toque, y + hh + math.floor(L.m * 0.6))
    local cy = y + math.floor(hh / 2)
    -- ‹ Libros
    local bw = math.max(110, math.floor(hh * 1.65))
    self:borde(L.X0, y, bw, hh, 2, BLANCO, math.floor(hh * 0.22))
    local fs = math.max(6, math.floor(hh * 0.15))
    self:pieza(function(bb, ox, oy) D.flecha(bb, ox + L.X0 + math.floor(bw * 0.2), oy + cy, fs, BLANCO, "izq", 3) end)
    self:poner(self:texto(Idioma.t("Libros"), self.f.volver, BLANCO), L.X0 + math.floor(bw * 0.32), y, nil, hh)
    self:boton(L.X0, 0, bw, zona, function()
        if G.desde_listas then self:ir("listas") else self:ir("inicio") end
    end)
    -- El total a la derecha
    local num = self:texto(tostring(n), self.f.total, BLANCO)
    local sub = self:texto(G.busqueda and (n == 1 and Idioma.t("resultado") or Idioma.t("resultados")) or (n == 1 and Idioma.t("libro") or Idioma.t("libros")), self.f.total_sub, CLARO)
    local ns, ss = num:getSize(), sub:getSize()
    local tw = math.max(ns.w, ss.w)
    local ty = cy - math.floor((ns.h + ss.h) / 2) + 2
    self:poner(num, L.X1 - tw, ty, tw, nil, "derecha")
    self:poner(sub, L.X1 - tw, ty + ns.h - 4, tw, nil, "derecha")
    -- El buscador
    local sx = L.X0 + bw + math.floor(L.m * 0.7)
    local sw = L.X1 - tw - L.m - sx
    self:rect(sx, y, sw, hh, BLANCO, math.floor(hh / 2))
    local lr = math.max(6, math.floor(hh * 0.15))
    local lx = sx + math.floor(hh * 0.55)
    self:pieza(function(bb, ox, oy) D.lupa(bb, ox + lx, oy + cy - math.floor(lr * 0.3), lr, NEGRO, 3) end)
    local tx = sx + math.floor(hh * 1.05)
    local cruz = G.busqueda and math.max(L.toque, math.floor(hh * 1.1)) or 0
    local t = G.busqueda and self:texto(G.busqueda, self.f.buscar, NEGRO, sx + sw - tx - cruz)
        or self:texto(Idioma.t("Buscar por título o autor"), self.f.buscar, PISTA, sx + sw - tx - math.floor(hh * 0.4))
    self:poner(t, tx, y, nil, hh)
    if G.busqueda then
        local xc = sx + sw - math.floor(hh * 0.55)
        local cs = math.max(5, math.floor(hh * 0.11))
        self:pieza(function(bb, ox, oy) D.cruz(bb, ox + xc, oy + cy, cs, NEGRO, 3) end)
        self:boton(sx + sw - cruz, 0, cruz, zona, function() self:verTodo() end)   -- va antes: gana al toque del buscador
    end
    self:boton(sx, 0, sw, zona, function() self:buscar() end)
    return y + hh + math.floor(L.m * 0.65)
end

--- Abajo: dónde estás («Toda tu biblioteca · lo último leído primero») y ‹ 1 / N › de 90 px.
function Libros:pieGrilla(G, n)
    local L = self.L
    local bs = L.toque
    local by = L.H - bs - math.floor(L.m * 0.3)
    local hay = self.paginas > 1
    local xd = L.X1 - bs
    local xt = xd - bs
    local xa = xt - bs
    local fin = hay and xa or (L.X1 + L.m)
    if hay then
        local antes, despues = self.pagina > 1, self.pagina < self.paginas
        local r = math.floor(bs * 0.24)
        local fs = math.floor(bs * 0.17)
        self:borde(xa, by, bs, bs, 2, antes and BLANCO or APAGADO, r)
        self:pieza(function(bb, ox, oy) D.flecha(bb, ox + xa + math.floor(bs / 2), oy + by + math.floor(bs / 2), fs, antes and BLANCO or APAGADO, "izq", 4) end)
        self:poner(self:texto(self.pagina .. " / " .. self.paginas, self.f.pagina, BLANCO), xt, by, bs, bs, "centro")
        if despues then self:rect(xd, by, bs, bs, BLANCO, r) else self:borde(xd, by, bs, bs, 2, APAGADO, r) end
        self:pieza(function(bb, ox, oy) D.flecha(bb, ox + xd + math.floor(bs / 2), oy + by + math.floor(bs / 2), fs, despues and NEGRO or APAGADO, "der", 4) end)
        if antes then self:boton(xa, by, bs, bs, function() self:irA(self.pagina - 1) end) end
        if despues then self:boton(xd, by, bs, bs, function() self:irA(self.pagina + 1) end) end
    end
    -- «⋮ Lista» si es una lista
    if G.lista then
        local lw = math.floor(bs * 1.7)
        fin = fin - L.m - lw
        self:botonTexto(fin, by, lw, bs, Idioma.t("⋮  Lista"), false, function() self:menuLista(G.lista) end)
    end
    local maxw = fin - L.m - L.X0
    local titulo = G.titulo
    if G.busqueda then
        titulo = n == 0 and Idioma.t("Nada para «{q}»", { q = G.busqueda }) or n == 1 and Idioma.t("1 resultado para «{q}»", { q = G.busqueda })
            or Idioma.t("{n} resultados para «{q}»", { n = n, q = G.busqueda })
    end
    local t1 = self:texto(titulo, self.f.pie, BLANCO, maxw)
    local t2 = G.sub and self:texto(G.sub, self.f.pie_sub, CLARO, maxw)
    local h1, h2 = t1:getSize().h, t2 and t2:getSize().h or 0
    local ty = by + math.floor((bs - h1 - h2) / 2)
    self:poner(t1, L.X0, ty)
    if t2 then self:poner(t2, L.X0, ty + h1) end
end

function Libros:subLista(l)
    return l.sugerida and Idioma.t("Lista sugerida por el Hub") or Idioma.t("Tu lista")
end

function Libros:verTodo()
    self:ir("grilla", { titulo = Idioma.t("Toda tu biblioteca"), libros = self.b.libros, sub = Idioma.t("lo último leído primero") })
end

--- El buscador: el teclado de KOReader; filtra la biblioteca por título o autor, sin red, sin tildes ni mayúsculas.
function Libros:buscar()
    local G = self.vista == "grilla" and self.grilla
    self:pedirNombre(Idioma.t("Buscar en tu biblioteca"), G and G.busqueda or "", function(q) self:mostrarBusqueda(q) end, Idioma.t("Título o autor"), Idioma.t("Buscar"))
end

function Libros:mostrarBusqueda(q)
    q = tostring(q or ""):gsub("%s+", " "):gsub("^ ", ""):gsub(" $", "")
    if q == "" then return self:verTodo() end
    self:ir("grilla", { titulo = Idioma.t("Toda tu biblioteca"), libros = Biblio.buscar(self.b.libros, q), busqueda = q, sub = Idioma.t("lo último leído primero") })
end

function Libros:armarListas()
    local L = self.L
    local listas = Biblio.listas()
    local y0 = self:cabecera(Idioma.t("Listas"), #listas == 1 and Idioma.t("1 lista") or Idioma.t("{n} listas", { n = #listas }),
        { { Idioma.t("Reclasificar"), function() self:clasificar(true) end }, { Idioma.t("+  Nueva lista"), function() self:nuevaLista() end } })
    if #listas == 0 then
        self:poner(self:parrafo(Idioma.t("Todavía no hay listas. Crea una con «+ Nueva lista» o desde el ⋮ de una portada; el Hub también sugiere listas por tema."), self.f.desc, L.X1 - L.X0, 3, FONDO, CLARO, "center"), L.X0, y0 + L.m * 3)
        return
    end
    local por = 2
    self.paginas = math.max(1, math.ceil(#listas / por))
    if self.pagina > self.paginas then self.pagina = self.paginas end
    local fh = math.floor((L.H - L.nav - y0) / por)
    for k = 1, por do
        local l = listas[(self.pagina - 1) * por + k]
        if not l then break end
        local y = y0 + (k - 1) * fh
        local libros = Biblio.deIds(l.libros, self.b.por_id)
        -- tocar el nombre abre la lista entera (y «‹ Libros» vuelve aquí); a la derecha, su ⋮ y si es sugerida
        self:fila({ titulo = l.nombre .. " · " .. #libros, libros = libros, lista = l,
            abrir = function() self:ir("grilla", { titulo = l.nombre, libros = libros, lista = l, desde_listas = true, sub = self:subLista(l) }) end }, y, fh - L.g)
        local x = L.X1
        local m = self:texto("⋮", self.f.fila, BLANCO)
        local ms = m:getSize()
        self:poner(m, x - ms.w - 6, y)
        self:boton(x - 60, y - 6, 60, L.titulo_fila + 6, function() self:menuLista(l) end)
        if l.sugerida then
            local t = self:texto(Idioma.t("sugerida"), self.f.pct, SUAVE)
            local tw = t:getSize().w
            self:borde(x - 70 - tw - 16, y + 2, tw + 16, L.titulo_fila - 8, 1, APAGADO, math.floor((L.titulo_fila - 8) / 2))
            self:poner(t, x - 70 - tw - 16, y + 2, tw + 16, L.titulo_fila - 8, "centro")
        end
        if #libros == 0 then
            self:poner(self:texto(Idioma.t("Vacía: agrega libros desde el ⋮ de una portada."), self.f.desc, SUAVE), L.X0, y + L.titulo_fila + L.m)
        end
    end
end

--- Abajo a la derecha: ‹  2 / 4  › (también se pasa deslizando).
function Libros:armarNav()
    local L = self.L
    if self.paginas <= 1 then return end
    local bh = L.nav - 10
    local y = L.H - L.nav + 4
    local bw = math.floor(bh * 1.4)
    local antes, despues = self.pagina > 1, self.pagina < self.paginas
    local xd = L.X1 - bw
    local t = self:texto(self.pagina .. " / " .. self.paginas, self.f.nav, CLARO)
    local tw = t:getSize().w
    local xt = xd - L.m - tw
    local xa = xt - L.m - bw
    self:borde(xa, y, bw, bh, 2, antes and CLARO or PISTA, math.floor(bh / 2))
    self:poner(self:texto("‹", self.f.flecha, antes and BLANCO or PISTA), xa, y, bw, bh, "centro")
    self:poner(t, xt, y, nil, bh)
    self:borde(xd, y, bw, bh, 2, despues and CLARO or PISTA, math.floor(bh / 2))
    self:poner(self:texto("›", self.f.flecha, despues and BLANCO or PISTA), xd, y, bw, bh, "centro")
    if antes then self:boton(xa, y, bw, bh, function() self:irA(self.pagina - 1) end) end
    if despues then self:boton(xd, y, bw, bh, function() self:irA(self.pagina + 1) end) end
end

function Libros:irA(p)
    if p < 1 or p > (self.paginas or 1) or p == self.pagina then return end
    self.pagina = p
    self:armar()
    UIManager:setDirty(self, "full")   -- refresco completo: el fondo negro no deja sombras
end

-- ── Menús (⋮) ──

function Libros:rearmar()
    if not self.vivo then return end
    if self.grilla and self.grilla.lista then
        local l = Biblio.lista(self.grilla.lista.id)
        if l then self.grilla.libros = Biblio.deIds(l.libros, self.b.por_id); self.grilla.titulo = l.nombre; self.grilla.lista = l
        else self.vista = "listas"; self.grilla = nil end
    end
    self:armar()
    UIManager:setDirty(self, "full")
end

function Libros:menuLibro(libro)
    local d
    local botones = {
        { { text = Idioma.t("Leer"), callback = function() UIManager:close(d); self.app:abrirLibro(libro.ruta) end } },
        { { text = Idioma.t("Agregar a una lista…"), callback = function() UIManager:close(d); self:elegirLista(libro) end } },
    }
    -- La portada de este libro: la oficial, la original o la de respaldo (se guarda por libro), y buscar la oficial.
    local fuente = self.fuentes[libro.id] or (self.respaldos[libro.id] and "respaldo") or "propia"
    if fuente ~= "oficial" and Biblio.oficial(libro.id) then
        table.insert(botones, { { text = Idioma.t("Usar la portada oficial"), callback = function()
            UIManager:close(d); Biblio.elegirPortada(libro.id, "oficial"); self:rearmar()
        end } })
    end
    if fuente ~= "propia" then
        table.insert(botones, { { text = Idioma.t("Usar la original"), callback = function()
            UIManager:close(d)
            Biblio.elegirPortada(libro.id, "original")
            self.pedidas[libro.ruta] = nil
            self:rearmar()
            if self.fuentes[libro.id] ~= "propia" then
                local bi = self:infoLibro(libro)
                if type(bi) == "table" and bi.cover_fetched and not bi.has_cover then
                    local texto = self.fuentes[libro.id] == "oficial" and Idioma.t("Este libro no trae portada propia: se queda la oficial.")
                        or Idioma.t("Este libro no trae portada propia: se queda la de respaldo.")
                    UIManager:show(InfoMessage:new{ text = texto, timeout = 3 })
                end
            end
        end } })
    end
    if fuente ~= "respaldo" then
        table.insert(botones, { { text = Idioma.t("Usar portada de respaldo"), callback = function()
            UIManager:close(d); Biblio.elegirPortada(libro.id, "respaldo"); self:rearmar()
        end } })
    end
    if not libro.hash then
        table.insert(botones, { { text = Idioma.t("Buscar portada otra vez"), callback = function() UIManager:close(d); self:buscarOtraVez(libro) end } })
    end
    local G = self.vista == "grilla" and self.grilla
    if G and G.lista and Biblio.contiene(G.lista, libro.id) then
        table.insert(botones, { { text = Idioma.t("Quitar de «{lista}»", { lista = G.lista.nombre }), callback = function() UIManager:close(d); Biblio.alternar(G.lista.id, libro.id); self:rearmar() end } })
    end
    table.insert(botones, { { text = Idioma.t("Cerrar"), callback = function() UIManager:close(d) end } })
    d = ButtonDialog:new{ title = Biblio.nombre(libro), buttons = botones }
    UIManager:show(d)
end

function Libros:elegirLista(libro)
    local d
    local botones = {}
    for _, l in ipairs(Biblio.listas()) do
        local esta = Biblio.contiene(l, libro.id)
        table.insert(botones, { { text = esta and Idioma.t("Quitar de «{lista}»", { lista = l.nombre }) or Idioma.t("Agregar a «{lista}»", { lista = l.nombre }), callback = function()
            UIManager:close(d)
            local queda = Biblio.alternar(l.id, libro.id)
            UIManager:show(InfoMessage:new{ text = queda and Idioma.t("Agregado a «{lista}».", { lista = l.nombre }) or Idioma.t("Quitado de «{lista}».", { lista = l.nombre }), timeout = 2 })
            self:rearmar()
        end } })
    end
    table.insert(botones, { { text = Idioma.t("Nueva lista…"), callback = function() UIManager:close(d); self:nuevaLista(libro) end } })
    table.insert(botones, { { text = Idioma.t("Cerrar"), callback = function() UIManager:close(d) end } })
    d = ButtonDialog:new{ title = Idioma.t("Agregar «{libro}» a una lista", { libro = libro.titulo }), buttons = botones }
    UIManager:show(d)
end

--- Pide un nombre con el teclado de KOReader (InputDialog). -- PROBAR EN EL KINDLE: el teclado acostado
function Libros:pedirNombre(titulo, inicial, alListo, pista, boton)
    local d
    d = InputDialog:new{
        title = titulo,
        input = inicial or "",
        input_hint = pista or Idioma.t("Por ejemplo: Filosofía"),
        buttons = { {
            { text = Idioma.t("Cancelar"), id = "close", callback = function() UIManager:close(d) end },
            { text = boton or Idioma.t("Guardar"), is_enter_default = true, callback = function()
                local n = d:getInputText()
                UIManager:close(d)
                alListo(n)
            end },
        } },
    }
    UIManager:show(d)
    d:onShowKeyboard()
end

function Libros:nuevaLista(libro)
    self:pedirNombre(Idioma.t("Nueva lista"), "", function(n)
        local l = Biblio.crear(n)
        if not l then return end
        if libro and not Biblio.contiene(l, libro.id) then Biblio.alternar(l.id, libro.id) end
        self:rearmar()
    end)
end

function Libros:menuLista(l)
    local d
    local botones = {
        { { text = Idioma.t("Ver todo"), callback = function() UIManager:close(d); self:ir("grilla", { titulo = l.nombre, libros = Biblio.deIds(l.libros, self.b.por_id), lista = l, desde_listas = true, sub = self:subLista(l) }) end } },
        { { text = Idioma.t("Renombrar"), callback = function() UIManager:close(d); self:pedirNombre(Idioma.t("Renombrar la lista"), l.nombre, function(n) Biblio.renombrar(l.id, n); self:rearmar() end) end } },
        { { text = Idioma.t("Borrar"), callback = function()
            UIManager:close(d)
            UIManager:show(ConfirmBox:new{ text = Idioma.t("¿Borrar la lista «{lista}»? Los libros no se borran.", { lista = l.nombre }), ok_text = Idioma.t("Borrar"),
                ok_callback = function() Biblio.borrar(l.id); if self.grilla and self.grilla.lista and self.grilla.lista.id == l.id then self.vista = "listas"; self.grilla = nil end; self:rearmar() end })
        end } },
    }
    if l.sugerida then table.insert(botones, { { text = Idioma.t("Guardar como mía"), callback = function() UIManager:close(d); Biblio.adoptar(l.id); self:rearmar() end } }) end
    table.insert(botones, { { text = Idioma.t("Cerrar"), callback = function() UIManager:close(d) end } })
    d = ButtonDialog:new{ title = l.sugerida and Idioma.t("{lista} (sugerida)", { lista = l.nombre }) or l.nombre, buttons = botones }
    UIManager:show(d)
end

function Libros:menuGeneral()
    local d
    d = ButtonDialog:new{
        title = Idioma.t("Libros"),
        buttons = {
            { { text = Idioma.t("Ver todo"), callback = function() UIManager:close(d); self:verTodo() end } },
            { { text = Idioma.t("Listas"), callback = function() UIManager:close(d); self:ir("listas") end } },
            { { text = Idioma.t("Reclasificar con el Hub"), callback = function() UIManager:close(d); self:clasificar(true) end } },
            { { text = Idioma.t("Buscar portadas de toda la biblioteca"), callback = function() UIManager:close(d); self:portadasOficiales{ todas = true, avisar = true } end } },
            { { text = Idioma.t("Volver al tablero"), callback = function() UIManager:close(d); self.app:abrirTablero() end } },
            { { text = Idioma.t("Salir a KOReader"), callback = function() UIManager:close(d); self.app:salir() end } },
            { { text = Idioma.t("Seguir aquí"), callback = function() UIManager:close(d) end } },
        },
    }
    UIManager:show(d)
end

-- ── Autoclasificación (el Hub sugiere listas, filas y la colección; solo títulos y autores) ──

function Libros:clasificar(forzar)
    local cfg, motivo = Comun.config()
    if not cfg then
        if forzar then UIManager:show(InfoMessage:new{ text = motivo, timeout = 5 }) end
        return
    end
    if #self.b.libros == 0 then return end
    local huella = Biblio.huella(self.b.libros)
    if not forzar and not Biblio.necesita(huella) then return end
    local destino = Comun.ruta("clasificar.json")
    local b = self.b
    local lanzado = Red.bajar{
        url = cfg.puente .. "libros/clasificar",
        cuerpo = Biblio.pedido(b.libros),
        cabeceras = Red.cabecerasWorker(cfg, { ["Content-Type"] = "application/json", ["X-Kindle-Forzar"] = forzar and "1" or nil }),
        destino = destino,
        tipo = "json",
        alListo = function(ok)
            local r
            if ok then
                local okd, x = pcall(function() return require("json").decode(Comun.leerArchivo(destino)) end)
                if okd and type(x) == "table" and x.ok then r = x end
            end
            os.remove(destino)
            if not r then
                if forzar then UIManager:show(InfoMessage:new{ text = Idioma.t("No pude clasificar con el Hub (¿sin wifi?)."), timeout = 3 }) end
                return
            end
            Biblio.aplicar(r, huella, b.por_id)
            if forzar then
                local n = 0
                for _, l in ipairs(Biblio.listas()) do if l.sugerida then n = n + 1 end end
                UIManager:show(InfoMessage:new{ text = n == 1 and Idioma.t("Listo: 1 lista sugerida.") or Idioma.t("Listo: {n} listas sugeridas.", { n = n }), timeout = 3 })
            end
            if self.vivo then self:armar(); UIManager:setDirty(self, "full") end
        end,
    }
    if not lanzado and forzar then UIManager:show(InfoMessage:new{ text = Idioma.t("Hay otra descarga en curso; prueba en un momento."), timeout = 3 }) end
end

-- ── Portadas oficiales (Ronda 7): de a 20 libros, en segundo plano, una bajada a la vez ──

function Libros:infoLibro(x)
    local BIM = Comun.bookinfo()
    if not BIM then return nil end
    local ok, bi = pcall(BIM.getBookInfo, BIM, x.ruta, false)
    return ok and type(bi) == "table" and bi or nil
end

--- Los libros a los que hay que buscarles la oficial: primero los que se ven con la de respaldo; nunca los que Juan
--- dejó con la de respaldo a propósito. todas = también lo que antes no se halló.
function Libros:porBuscarOficial(todas)
    local ahora, out, puestos = os.time(), {}, {}
    local function poner(x)
        if not puestos[x.id] and Biblio.portada(x.id) ~= "respaldo" and Biblio.porBuscar(x, ahora, todas) then
            puestos[x.id] = true
            out[#out + 1] = { x = x }
        end
    end
    for _, x in ipairs(self.b.libros) do if self.respaldos[x.id] then poner(x) end end
    for _, x in ipairs(self.b.libros) do if Biblio.sinPropia(x, self:infoLibro(x)) then poner(x) end end
    return out
end

local function avisar(t) UIManager:show(InfoMessage:new{ text = t, timeout = 3 }) end

--- o = { libros (solo esos), forzar (el Hub busca de nuevo), avisar (decirlo), todas (lo no hallado también) }.
function Libros:portadasOficiales(o)
    o = o or {}
    local cfg, motivo = Comun.config()
    if not cfg then
        if o.avisar then UIManager:show(InfoMessage:new{ text = motivo, timeout = 5 }) end
        return
    end
    local cola = {}
    if o.libros then
        for _, x in ipairs(o.libros) do cola[#cola + 1] = { x = x, forzar = o.forzar, avisar = o.avisar } end
    else
        cola = self:porBuscarOficial(o.todas)
    end
    local P = self.oficial_o
    if P then   -- ya hay una búsqueda andando: lo pedido a mano va primero
        if o.libros then for i = #cola, 1, -1 do table.insert(P.cola, 1, cola[i]) end end
        if o.avisar then avisar(o.libros and Idioma.t("Buscando la portada…") or Idioma.t("Ya estoy buscando portadas; sigue en un momento.")) end
        return
    end
    if #cola == 0 then
        if o.avisar then avisar(Idioma.t("Todos tus libros ya tienen portada (o ya la busqué).")) end
        return
    end
    self.oficial_o = { cola = cola, bajar = {}, cfg = cfg, intentos = 0, halladas = 0, avisar = o.avisar and not o.libros }
    if o.avisar then avisar(o.libros and Idioma.t("Buscando la portada…") or #cola == 1 and Idioma.t("Buscando portadas para 1 libro…") or Idioma.t("Buscando portadas para {n} libros…", { n = #cola })) end
    self:oficialSiguiente()
end

--- Lo siguiente: bajar una imagen, pedir el próximo lote o terminar. Si la red está ocupada, prueba en 3 s.
function Libros:oficialSiguiente()
    local P = self.oficial_o
    if not P then return end
    if not self.vivo then self.oficial_o = nil; return end
    if #P.bajar == 0 and #P.cola == 0 then return self:oficialFin() end
    if Red.pid then
        P.intentos = P.intentos + 1
        if P.intentos > 60 then return self:oficialFin() end
        self.oficial_tick = function() self:oficialSiguiente() end
        UIManager:scheduleIn(3, self.oficial_tick)
        return
    end
    if #P.bajar > 0 then return self:oficialBajar() end
    -- Un lote: hasta 20, todos con el mismo «forzar».
    local f, lote, pedidos = P.cola[1].forzar, {}, {}
    while #P.cola > 0 and #lote < Biblio.PORTADAS_LOTE and P.cola[1].forzar == f do
        local c = table.remove(P.cola, 1)
        if not pedidos[c.x.id] then lote[#lote + 1] = c.x; pedidos[c.x.id] = c end
    end
    local destino = Comun.ruta("portadas.json")
    Red.bajar{
        url = P.cfg.puente .. "libros/portadas",
        cuerpo = Biblio.pedidoPortadas(lote),
        cabeceras = Red.cabecerasWorker(P.cfg, { ["Content-Type"] = "application/json", ["X-Kindle-Forzar"] = f and "1" or nil }),
        destino = destino,
        tipo = "json",
        alListo = function(ok)
            local r
            if ok then
                local okd, x = pcall(function() return require("json").decode(Comun.leerArchivo(destino)) end)
                if okd and type(x) == "table" and x.ok and type(x.portadas) == "table" then r = x end
            end
            os.remove(destino)
            if not r then   -- sin wifi o el Hub no pudo: no se anota nada (se vuelve a intentar la próxima vez)
                for _, c in pairs(pedidos) do if c.avisar then avisar(Idioma.t("No pude buscar la portada (¿sin wifi?).")) end end
                P.fallo = true
                P.cola = {}
                return self:oficialSiguiente()
            end
            local vistos = {}
            for _, p in ipairs(r.portadas) do
                local c = pedidos[tostring(p.id)]
                if c and not vistos[c.x.id] then
                    vistos[c.x.id] = true
                    local url = Biblio.urlPortada(P.cfg.puente, p.img)
                    if url then table.insert(P.bajar, { c = c, img = p.img, url = url })
                    else
                        Biblio.anotarOficial(c.x, "", nil, p.error == true)
                        if c.avisar then avisar(p.error and Idioma.t("No pude buscar la portada ahora; prueba más tarde.") or Idioma.t("No encontré una portada oficial para «{libro}».", { libro = c.x.titulo })) end
                    end
                end
            end
            for id, c in pairs(pedidos) do if not vistos[id] then Biblio.anotarOficial(c.x, "", nil, false) end end
            UIManager:nextTick(function() self:oficialSiguiente() end)
        end,
    }
end

--- Baja una portada por el Worker y la deja en disco (koreader/cache/tablero-portadas), con nombre nuevo cada vez.
function Libros:oficialBajar()
    local P = self.oficial_o
    local b = table.remove(P.bajar, 1)
    local dir = Biblio.carpetaPortadas()
    local destino = dir .. "/" .. b.c.x.id .. ".bajando"
    Red.bajar{
        url = b.url,
        cabeceras = Red.cabecerasWorker(P.cfg),
        destino = destino,
        tipo = "imagen",
        alListo = function(ok)
            local x, guardada = b.c.x, false
            if ok then
                local f = io.open(destino, "rb")
                local cabeza = f and f:read(3) or ""
                if f then f:close() end
                local archivo = x.id .. string.format("%x", os.time()) .. (cabeza == "\255\216\255" and ".jpg" or ".png")
                local viejo = Biblio.oficial(x.id)
                if os.rename(destino, dir .. "/" .. archivo) then
                    if viejo and viejo ~= dir .. "/" .. archivo then os.remove(viejo) end
                    Biblio.anotarOficial(x, b.img, archivo)
                    if b.c.avisar then Biblio.elegirPortada(x.id, "oficial") end   -- la pidió Juan: que se vea
                    guardada = true
                    P.halladas = P.halladas + 1
                    P.cambio = true
                end
            end
            if not guardada then
                os.remove(destino)
                Biblio.anotarOficial(x, "", nil, true)   -- el Worker no la pudo bajar: mañana otra vez
            end
            if b.c.avisar then avisar(guardada and Idioma.t("Listo: portada oficial puesta.") or Idioma.t("No pude bajar la portada; prueba más tarde.")) end
            -- Se ve al terminar cada lote (un solo refresco completo), o enseguida si la pidió Juan.
            if P.cambio and self.vivo and (#P.bajar == 0 or b.c.avisar) then P.cambio = false; self:armar(); UIManager:setDirty(self, "full") end
            UIManager:nextTick(function() self:oficialSiguiente() end)
        end,
    }
end

function Libros:oficialFin()
    local P = self.oficial_o
    self.oficial_o = nil
    if not P then return end
    if P.cambio and self.vivo then self:armar(); UIManager:setDirty(self, "full") end
    if P.avisar then
        if P.fallo then avisar(Idioma.t("No pude buscar portadas (¿sin wifi?)."))
        else avisar(P.halladas == 0 and Idioma.t("No encontré portadas nuevas.") or P.halladas == 1 and Idioma.t("Listo: 1 portada oficial nueva.") or Idioma.t("Listo: {n} portadas oficiales nuevas.", { n = P.halladas })) end
    end
end

--- ⋮ «Buscar portada otra vez»: olvida la de antes y le pide al Hub que busque de nuevo solo este libro.
function Libros:buscarOtraVez(libro)
    Biblio.olvidarOficial(libro.id)
    self:portadasOficiales{ libros = { libro }, forzar = true, avisar = true }
end

-- ── Pintar y tocar ──

function Libros:paintTo(bb, x, y)
    self.dimen.x, self.dimen.y = x, y
    for _, p in ipairs(self.piezas) do p(bb, x, y) end
end

function Libros:botonEn(pos)
    if not pos then return nil end
    local px, py = pos.x - self.dimen.x, pos.y - self.dimen.y
    for _, b in ipairs(self.botones) do
        if px >= b.g.x and px < b.g.x + b.g.w and py >= b.g.y and py < b.g.y + b.g.h then return b end
    end
    return nil
end

function Libros:onToque(_, ges)
    self.toque_t = os.time()   -- Mis libros cede mientras alguien usa la pantalla
    local b = self:botonEn(ges and ges.pos)
    if ges and ges.pos then Comun.anotarToque(self.menu_sel or "libros", b and (b.id or "boton") or "-", ges.pos.x, ges.pos.y) end
    if b and b.accion then b.accion() end
    return true
end

function Libros:onMantener(_, ges)
    local b = self:botonEn(ges and ges.pos)
    if b and b.mantener then b.mantener() else self:menuGeneral() end
    return true
end

function Libros:onDeslizar(_, ges)
    local d = ges and ges.direction
    if d == "west" or d == "north" then self:irA(self.pagina + 1)
    elseif d == "east" or d == "south" then self:irA(self.pagina - 1) end
    return true
end

function Libros:onShowingReader()
    self.app:olvidar(self)
    UIManager:close(self)
end

function Libros:onCloseWidget()
    self.vivo = false
    if self.revisar then UIManager:unschedule(self.revisar) end
    if self.oficial_inicio then UIManager:unschedule(self.oficial_inicio) end
    if self.oficial_tick then UIManager:unschedule(self.oficial_tick) end
    self.oficial_o = nil
    self:liberar()
end

return Libros
FIN_TABLERO_KOREADER
    cat > "$NUEVO/tablero_enfoque.lua" <<'FIN_TABLERO_KOREADER'
--[[
Tablero Spacio · Enfoque: «La una cosa de hoy» (Spacio AM, 29-nov-2026, Ronda 5; concepto 06).
Solo del Kindle (no pasa por el Hub): Juan escribe la una cosa del día con el teclado de KOReader, la marca hecha con
el cuadro y ve su racha (días seguidos cumpliéndola, el récord y los últimos 30 días). Se guarda en el Kindle, junto a
las listas: settings/tablero-enfoque.json ({ texto, fecha, dias = { ["2026-11-30"] = true } }).
Usa los pinceles y el menú de Libros (fondo oscuro, el menú del tablero a la izquierda con Enfoque marcado).
--]]

local Blitbuffer = require("ffi/blitbuffer")
local ButtonDialog = require("ui/widget/buttondialog")
local Font = require("ui/font")
local UIManager = require("ui/uimanager")
local Comun = require("tablero_comun")
local Libros = require("tablero_libros")
local Idioma = require("tablero_idioma")

local BLANCO = Blitbuffer.COLOR_WHITE
local FONDO, TARJETA, PISTA = Blitbuffer.COLOR_GRAY_1, Blitbuffer.COLOR_GRAY_3, Blitbuffer.COLOR_GRAY_4
local SUAVE, CLARO = Blitbuffer.COLOR_GRAY_B, Blitbuffer.COLOR_GRAY_D

local Enfoque = Libros:extend{
    name = "tablero_enfoque",
    menu_sel = "enfoque",
}

-- ── Los datos (puros: las pruebas los usan sin pantalla) ──

local DIA = 86400
--- «aaaa-mm-dd» de hoy (hora del Kindle) o de hace n días.
function Enfoque.dia(hace, ahora)
    local t = os.date("*t", ahora or os.time())
    t.hour, t.min, t.sec = 12, 0, 0
    return os.date("%Y-%m-%d", os.time(t) - (hace or 0) * DIA)
end

function Enfoque.archivo() return require("datastorage"):getSettingsDir() .. "/tablero-enfoque.json" end

function Enfoque.leer()
    local ok, o = pcall(function() return require("json").decode(Comun.leerArchivo(Enfoque.archivo())) end)
    if not ok or type(o) ~= "table" then o = {} end
    if type(o.dias) ~= "table" then o.dias = {} end
    o.texto = type(o.texto) == "string" and o.texto or ""
    o.fecha = type(o.fecha) == "string" and o.fecha or ""
    return o
end

function Enfoque.guardar(o)
    -- Solo los últimos 120 días.
    local limite = Enfoque.dia(120)
    for d in pairs(o.dias) do if d < limite then o.dias[d] = nil end end
    local ok, t = pcall(require("json").encode, o)
    if ok and t then Comun.guardarArchivo(Enfoque.archivo(), t) end
end

--- La una cosa de hoy: el texto vale solo el día que se escribió.
function Enfoque.deHoy(o, ahora)
    local hoy = Enfoque.dia(0, ahora)
    return o.fecha == hoy and o.texto or "", o.dias[hoy] == true
end

--- { racha, record }: días seguidos hechos hasta hoy (o hasta ayer, si hoy todavía no) y el mejor en lo guardado.
function Enfoque.racha(o, ahora)
    local n, desde = 0, (o.dias[Enfoque.dia(0, ahora)] == true) and 0 or 1
    while o.dias[Enfoque.dia(desde + n, ahora)] == true do n = n + 1 end
    local record, seguidos = n, 0
    for k = 119, 0, -1 do
        if o.dias[Enfoque.dia(k, ahora)] == true then seguidos = seguidos + 1; if seguidos > record then record = seguidos end
        else seguidos = 0 end
    end
    return n, record
end

function Enfoque.escribir(o, texto, ahora)
    texto = tostring(texto or ""):gsub("[%c]", " "):gsub("%s+", " "):gsub("^%s+", ""):gsub("%s+$", "")
    local hoy = Enfoque.dia(0, ahora)
    if o.fecha ~= hoy then o.dias[hoy] = o.dias[hoy] or false end
    o.texto, o.fecha = texto:sub(1, 120), hoy
    return o
end

function Enfoque.marcar(o, ahora)
    local hoy = Enfoque.dia(0, ahora)
    o.dias[hoy] = not (o.dias[hoy] == true)
    return o.dias[hoy]
end

-- ── La pantalla ──

function Enfoque:init()
    self.vivo = true
    local Geom = require("ui/geometry")
    local GestureRange = require("ui/gesturerange")
    local Screen = require("device").screen
    self.dimen = Geom:new{ x = 0, y = 0, w = Screen:getWidth(), h = Screen:getHeight() }
    self.ges_events = {
        Toque = { GestureRange:new{ ges = "tap", range = function() return self.dimen end } },
        Mantener = { GestureRange:new{ ges = "hold", range = function() return self.dimen end } },
    }
    self.widgets, self.piezas, self.botones, self.pedidas = {}, {}, {}, {}
    self.datos = Enfoque.leer()
    self:medir()
    self.f.cosa = Font:getFace("tfont", 26)
    self.f.racha = Font:getFace("tfont", 64)
    self:armar()
end

function Enfoque:ir() self:armar(); UIManager:setDirty(self, "full") end
function Enfoque:irA() end
function Enfoque:pedirPortadas() end

function Enfoque:armar()
    self:liberar()
    local L = self.L
    self:rect(0, 0, L.W, L.H, FONDO)
    local x0, x1 = L.X0, L.X1
    local cw = math.floor((x1 - x0) * 0.6)
    local texto, hecha = Enfoque.deHoy(self.datos)
    local y = math.floor(L.m * 1.2)
    self:poner(self:texto(Idioma.t("PRIORIDAD DE HOY"), self.f.ojo, SUAVE), x0, y)
    self:poner(self:texto(Comun.hora(), self.f.nav, SUAVE), x0, y, cw, nil, "derecha")
    y = y + math.floor(L.H * 0.06)
    local lineas = 4
    local s = self:poner(self:parrafo(texto ~= "" and texto or Idioma.t("Toca «Escribir» y elige tu prioridad de hoy: lo que hará bueno tu día."), self.f.cosa, cw, lineas, FONDO, texto ~= "" and BLANCO or SUAVE), x0, y)
    y = y + s.h + L.m
    -- El cuadro para marcarla hecha.
    local q = math.floor(L.H * 0.075)
    self:borde(x0, y, q, q, 4, BLANCO, math.floor(q * 0.18))
    if hecha then self:rect(x0 + 10, y + 10, q - 20, q - 20, BLANCO, math.floor(q * 0.12)) end
    self:poner(self:texto(texto == "" and Idioma.t("primero escríbela") or hecha and Idioma.t("¡hecha!") or Idioma.t("sin hacer"), self.f.desc, hecha and BLANCO or SUAVE), x0 + q + L.m, y, nil, q)
    if texto ~= "" then
        self:boton(x0 - 6, y - 6, cw, q + 12, function()
            Enfoque.marcar(self.datos); Enfoque.guardar(self.datos); self:armar(); UIManager:setDirty(self, "full")
        end)
    end
    y = y + q + L.m
    local bw, bh = math.floor(cw * 0.36), math.max(40, math.floor(L.H * 0.06))
    self:botonTexto(x0, y, bw, bh, texto == "" and Idioma.t("Escribir") or Idioma.t("Cambiar"), true, function() self:abrirTeclado(texto) end)
    -- Derecha: la racha.
    local rx = x0 + cw + L.m * 2
    local racha, record = Enfoque.racha(self.datos)
    self:rect(rx - L.m, math.floor(L.m * 0.8), x1 - rx + L.m, math.floor(L.H * 0.62), TARJETA, math.floor(L.m * 0.8))
    local rs = self:poner(self:texto(tostring(racha), self.f.racha, BLANCO), rx, math.floor(L.H * 0.08))
    self:poner(self:texto(racha == 1 and Idioma.t("día seguido") or Idioma.t("días seguidos"), self.f.fila, BLANCO), rx, math.floor(L.H * 0.08) + rs.h)
    self:poner(self:texto(Idioma.t("cumpliendo tu prioridad"), self.f.desc, SUAVE, x1 - rx), rx, math.floor(L.H * 0.08) + rs.h + math.floor(L.H * 0.05))
    self:poner(self:texto(Idioma.t("récord: {n}", { n = record }), self.f.desc, SUAVE), rx, math.floor(L.H * 0.08) + rs.h + math.floor(L.H * 0.1))
    -- Abajo: los últimos 30 días.
    local by = math.floor(L.H * 0.72)
    self:poner(self:texto(Idioma.t("LOS ÚLTIMOS 30 DÍAS"), self.f.ojo, SUAVE), x0, by)
    local cuadro = math.floor((x1 - x0) / 30)
    local lado = cuadro - 4
    for k = 29, 0, -1 do
        local x = x0 + (29 - k) * cuadro
        local d = Enfoque.dia(k)
        local yy = by + math.floor(L.H * 0.04)
        if self.datos.dias[d] == true then self:rect(x, yy, lado, lado, BLANCO, 3)
        elseif self.datos.dias[d] == false then self:borde(x, yy, lado, lado, 2, SUAVE, 3)
        else self:rect(x, yy, lado, lado, PISTA, 3) end
        if k == 0 then self:borde(x - 3, yy - 3, lado + 6, lado + 6, 2, CLARO, 4) end
    end
    local ly = by + math.floor(L.H * 0.04) + lado + 8
    self:poner(self:texto(Idioma.t("hace 30 días"), self.f.pct, SUAVE), x0, ly)
    self:poner(self:texto(Idioma.t("hoy"), self.f.pct, BLANCO), x0, ly, x1 - x0, nil, "derecha")
    self:armarMenu()
end

function Enfoque:abrirTeclado(actual)
    self:pedirNombre(Idioma.t("Prioridad de hoy"), actual or "", function(n)
        Enfoque.escribir(self.datos, n); Enfoque.guardar(self.datos)
        if self.vivo then self:armar(); UIManager:setDirty(self, "full") end
    end, Idioma.t("Por ejemplo: firmar la renovación"))
end

function Enfoque:onMantener()
    local d
    d = ButtonDialog:new{
        title = Idioma.t("Enfoque"),
        buttons = {
            { { text = Idioma.t("Volver al tablero"), callback = function() UIManager:close(d); self.app:abrirTablero() end } },
            { { text = Idioma.t("Salir a KOReader"), callback = function() UIManager:close(d); self.app:salir() end } },
            { { text = Idioma.t("Seguir aquí"), callback = function() UIManager:close(d) end } },
        },
    }
    UIManager:show(d)
    return true
end

function Enfoque:onDeslizar() return true end

return Enfoque
FIN_TABLERO_KOREADER
    cat > "$NUEVO/tablero_lectura.lua" <<'FIN_TABLERO_KOREADER'
--[[
Tablero Spacio · la Lectura de la semana en el Kindle (Spacio AM, Ronda 7, Juan 29-nov-2026).
Juan: «al hacer clic en un tag, que nos muestre específicamente ese tema, como la lectura ahí mismo» y «cuando pongo a
abrir el archivo no me permite abrirlo» (Amazon convertía el .html del correo a un .azw3 que KOReader no abre).
· En el tablero: la pantalla Lectura la dibuja el Hub (kindlemenu.js). Tocar un tema («t2»), una página («t2p1») o
  «‹ Temas» solo vuelve a pedir la pantalla con X-Kindle-Lectura (no manda nada a ningún lado). El tema y la página se
  recuerdan mientras el tablero está abierto (pantalla.lectura_nav); mientras Juan lee un tema, el Arte no lo interrumpe.
· El libro: el Kindle baja la Lectura en EPUB directo del Hub (Worker GET /lectura.epub, la llave solo en el encabezado)
  a documents/«Lectura de la semana · <fecha>.epub», y solo cuando hay una nueva: la pantalla Lectura dice la versión
  (X-Lectura-Version) y, además, se pregunta cada 6 h (X-Lectura-Tengo: si ya la tiene, el Worker contesta 304).
· «Abrir» abre ese EPUB en el lector de KOReader (si hay una más nueva, primero la baja).
· Ronda 8 · Revista (Juan, 30-nov-2026: fotos, «como leer una revista», y «poder leer newsletters anteriores: ir hacia
  atrás y buscar»): el Hub dibuja la página con un hueco por foto y dice dónde (X-Lectura-Fotos: «versión.tema.pieza:x,y,w,h»).
  El Kindle baja cada foto por el Worker (GET /lectura/foto/<versión>/<tema>/<pieza>.jpg, con la llave solo en el
  encabezado; nunca una dirección), la guarda en koreader/cache/tablero-lectura, la recorta al hueco (cubre, centrada),
  la pasa a gris y la pinta encima con tramado. Una a la vez y cediendo ante cualquier toque. Zonas nuevas: e<n> (otra
  edición), t<n>k<m> (una pieza), a<p> (el archivo), qp<m> (otra página de la búsqueda) y «buscar» (el teclado de
  KOReader: lo escrito viaja como q<p>_<palabras>, solo letras y números sin tildes, hasta 40).
· Leer completo (Juan, 30-nov-2026: «al leer completo deberíamos leer, en lugar de un link, el texto de los artículos»):
  la zona t<n>k<m>c<p> pide la página p del artículo entero de esa pieza (el Hub lo guardó al armar la Lectura) y
  «‹ Volver» (t<n>k<m>) regresa a su resumen; como las demás, solo cambia lo que se ve. El EPUB también lo trae entero.
· Ronda 9 · Lectura sin internet (Juan, 30-nov-2026: «que esté todo precargado»): las páginas guardadas se ven al
  instante desde el disco y la Lectura se guarda sola en segundo plano (tablero_guardada.lua). Cada foto deja además sus
  RECORTES (<versión>-<tema>-<pieza>_<ancho>x<alto>.rec, ya en gris y del tamaño del hueco): la segunda vez se pinta sin
  decodificar la foto grande.
· Ronda 10 · Mis temas (Juan, 30-nov-2026: «que el usuario elija sus temas favoritos: todos visibles y se pueden
  seleccionar múltiples»): «Mis temas ›» del índice (zona «mt») abre la pantalla con todos los temas; tocar una tarjeta
  pide la misma pantalla con esa tarjeta cambiada (zona «mt<hex>»: solo cambia lo que se ve, nada se guarda) y «Listo»
  (zona «mg<hex>») manda la selección al Hub (POST /accion {accion = "lectura_temas", z = <hex>}, sin boleto); con
  «Listo: …» vuelve al índice. Estas páginas nunca se guardan para leer sin internet.
Lo marcado «-- PROBAR EN EL KINDLE» no se pudo confirmar leyendo el código de KOReader.
--]]

local Comun = require("tablero_comun")
local Red = require("tablero_red")
local Idioma = require("tablero_idioma")

local Lectura = {}
Lectura.REVISAR_CADA = 6 * 3600   -- cada cuánto se pregunta si hay una Lectura nueva
Lectura.REINTENTO = 15 * 60       -- después de una falla, cuánto esperar para probar otra vez
Lectura.LEYENDO_SEG = 20 * 60     -- con un tema abierto y tocado hace menos de esto, el Arte espera
local BAJANDO = ".lectura-bajando.epub"   -- oculto: Libros no lo lista

local function existe(r)
    local f = r and io.open(r, "rb")
    if f then f:close(); return true end
    return false
end
local function estadoRuta() return Comun.ruta("lectura.estado") end

--- Lo que el Kindle sabe de su Lectura: { version, ruta, revisado, fallo } («nombre=valor» por línea; nunca se ejecuta).
function Lectura.estado()
    local o = {}
    for k, v in tostring(Comun.leerArchivo(estadoRuta()) or ""):gmatch("([%w_]+)=([^\n]*)") do o[k] = v end
    o.revisado, o.fallo = tonumber(o.revisado) or 0, tonumber(o.fallo) or 0
    return o
end
function Lectura.guardar(o)
    local l = {}
    for _, k in ipairs({ "version", "ruta", "revisado", "fallo" }) do
        if o[k] ~= nil and o[k] ~= "" then l[#l + 1] = k .. "=" .. (tostring(o[k]):gsub("\n", " ")) end
    end
    Comun.guardarArchivo(estadoRuta(), table.concat(l, "\n") .. "\n")
end

function Lectura.versionOk(v) return type(v) == "string" and #v == 14 and v:match("^%d+$") ~= nil end
--- «Lectura de la semana · 29-nov-2026.epub» (la fecha que manda el Hub; si no viene bien, la de hoy).
function Lectura.nombre(fecha)
    fecha = tostring(fecha or "")
    if not fecha:match("^%d%d?%-%l%l%l%-%d%d%d%d$") then fecha = os.date("%Y-%m-%d") end
    return "Lectura de la semana · " .. fecha .. ".epub"
end
--- Un EPUB es un zip: empieza con «PK\3\4».
function Lectura.esZip(ruta)
    local f = io.open(ruta, "rb")
    if not f then return false end
    local c = f:read(4)
    f:close()
    return c == "PK\3\4"
end
--- El EPUB que ya está en el Kindle (y su versión), o nil.
function Lectura.archivo()
    local e = Lectura.estado()
    if e.ruta and existe(e.ruta) then return e.ruta, e.version end
    return nil
end

-- ── En el tablero: los temas y sus páginas ──

--- Las zonas de la pantalla Lectura que solo cambian lo que se ve: «temas» (el índice), «buscar» (el teclado), e<n> (el
--- índice de otra edición), [e<n>]t<n>, t<n>p<m> y t<n>k<m> (un tema, su página o la página de una pieza), t<n>k<m>c<p>
--- (la página p del texto completo de la pieza: «Leer completo ›» y «‹ Volver»), a<p> (el archivo), qp<m> (otra página
--- de la búsqueda) y [e<n>]n (todos los temas de la edición: «N temas más ›», 1-dic-2026).
function Lectura.esZona(id)
    id = tostring(id or "")
    if id == "temas" or id == "buscar" or id:match("^a%d%d?%d?$") or id:match("^qp%d%d?%d?$") then return true end
    if Lectura.esMisTemas(id) or Lectura.esListo(id) then return true end   -- Ronda 10: Mis temas y su «Listo»
    local sin_e, n = id:gsub("^e%d%d?%d?", "", 1)
    if n == 1 and sin_e == "" then return true end
    if sin_e == "n" then return true end
    return sin_e:match("^t%d%d?$") ~= nil or sin_e:match("^t%d%d?p%d%d?%d?$") ~= nil or sin_e:match("^t%d%d?k%d%d?$") ~= nil
        or sin_e:match("^t%d%d?k%d%d?c%d%d?%d?$") ~= nil   -- «Leer completo»: el texto completo de la pieza, página c
end
--- Suma X-Kindle-Lectura a los encabezados del pedido de la vista lectura (el tema y la página que se ven).
function Lectura.cabecera(p, vista, extra)
    if vista == "lectura" and p.lectura_nav then extra["X-Kindle-Lectura"] = p.lectura_nav end
    return extra
end
--- Mis temas (Ronda 10): «mt» (los marcados) o «mt<hex>» (otra selección, sin guardar); «mg<hex>» = «Listo».
function Lectura.esMisTemas(id) return tostring(id or ""):match("^mt[0-9a-f]?[0-9a-f]?[0-9a-f]?[0-9a-f]?[0-9a-f]?$") ~= nil end
function Lectura.esListo(id) return tostring(id or ""):match("^mg[0-9a-f][0-9a-f]?[0-9a-f]?[0-9a-f]?[0-9a-f]?$") ~= nil end
function Lectura.tocar(p, z)
    local id = z.id
    p:pulsar(z)
    if id == "buscar" then return Lectura.teclado(p) end
    if Lectura.esListo(id) then   -- «Listo»: guarda los temas marcados en el Hub (por el Worker) y vuelve al índice
        if p.red == "accion" then return p:notar(Idioma.t("Un momento: guardando…")) end
        return p:accion({ accion = "lectura_temas", z = id:sub(3) })
    end
    if id == "temas" then p.lectura_nav = nil
    elseif id:match("^qp%d") then
        if not p.lectura_q then return end
        p.lectura_nav = "q" .. id:sub(3) .. "_" .. p.lectura_q
    else p.lectura_nav = id end
    -- Ronda 9: si la página está guardada en el Kindle se ve ya (sin «Abriendo…»).
    if not require("tablero_guardada").tiene(p.lectura_nav) then p:notar(id == "temas" and Idioma.t("Volviendo al índice…") or Idioma.t("Abriendo…"), "cargando") end
    return p:bajarVista()
end

-- ── Buscar (Ronda 8): el teclado de KOReader; al Hub solo van letras y números ──

local TILDES = { ["\195\129"] = "a", ["\195\161"] = "a", ["\195\137"] = "e", ["\195\169"] = "e", ["\195\141"] = "i", ["\195\173"] = "i",
    ["\195\147"] = "o", ["\195\179"] = "o", ["\195\154"] = "u", ["\195\186"] = "u", ["\195\156"] = "u", ["\195\188"] = "u", ["\195\145"] = "n", ["\195\177"] = "n" }
--- «Reseñas en Málaga» → «resenas_en_malaga»: sin tildes ni mayúsculas, solo a-z y 0-9 unidas con _, hasta 40.
function Lectura.normalizar(t)
    t = tostring(t or ""):gsub("[\195][\128-\191]", function(c) return TILDES[c] or " " end):lower()
    t = t:gsub("[^%w]+", "_"):gsub("^_+", ""):gsub("_+$", "")
    if #t > 40 then t = t:sub(1, 40):gsub("_[^_]*$", ""):gsub("_+$", "") end
    return t
end
function Lectura.irBusqueda(p, texto)
    local q = Lectura.normalizar(texto)
    if q == "" then return p:notar(Idioma.t("Escribe una palabra para buscar.")) end
    p.lectura_q, p.lectura_q_texto = q, tostring(texto or "")
    p.lectura_nav = "q0_" .. q
    p:notar(Idioma.t("Buscando…"), "cargando")
    return p:bajarVista()
end
function Lectura.teclado(p)
    local UIManager = require("ui/uimanager")
    local InputDialog = require("ui/widget/inputdialog")
    local d
    d = InputDialog:new{
        title = Idioma.t("Buscar en todas las ediciones"),
        input = p.lectura_q_texto or "",
        input_hint = Idioma.t("Una palabra: Madrid, precios, sueño…"),
        buttons = { {
            { text = Idioma.t("Cancelar"), id = "close", callback = function() UIManager:close(d) end },
            { text = Idioma.t("Buscar"), is_enter_default = true, callback = function()
                local t = d:getInputText()
                UIManager:close(d)
                Lectura.irBusqueda(p, t)
            end },
        } },
    }
    UIManager:show(d)
    d:onShowKeyboard()
end

-- ── Las fotos (Ronda 8): el hueco lo dibuja el Hub; la foto la baja y la pinta el Kindle ──

local carpeta_fotos
function Lectura.carpetaFotos()
    if carpeta_fotos then return carpeta_fotos end
    local lfs = require("libs/libkoreader-lfs")
    local base = require("datastorage"):getDataDir() .. "/cache"
    if lfs.attributes(base, "mode") ~= "directory" then pcall(lfs.mkdir, base) end
    local d = base .. "/tablero-lectura"
    if lfs.attributes(d, "mode") ~= "directory" then pcall(lfs.mkdir, d) end
    if lfs.attributes(d, "mode") == "directory" then carpeta_fotos = d end
    return d
end
Lectura.FOTOS_MAX = 400   -- fotos y recortes guardados en el Kindle fuera del mapa (las más viejas se borran; tablero_guardada.lua pone el tope en bytes)
--- «20261128060000.0.1:136,102,840,198;…» → { { v, t, p, x, y, w, h, id }, … } (hasta 8; lo mal formado no cuenta).
function Lectura.fotosDe(texto)
    local l = {}
    for v, t, q, x, y, w, h in tostring(texto or ""):gmatch("(%d+)%.(%d+)%.(%d+):(%d+),(%d+),(%d+),(%d+)") do
        if #v == 14 and #t <= 2 and #q <= 2 and #l < 8 and tonumber(w) > 0 and tonumber(h) > 0 then
            l[#l + 1] = { v = v, t = tonumber(t), p = tonumber(q), x = tonumber(x), y = tonumber(y), w = tonumber(w), h = tonumber(h), id = v .. "-" .. t .. "-" .. q }
        end
    end
    return l
end
function Lectura.rutaFoto(f) return Lectura.carpetaFotos() .. "/" .. f.id .. ".img" end
--- El recorte de una foto para un hueco de w × h (Ronda 9): ya en gris y de ese tamaño.
function Lectura.rutaRecorte(id, w, h) return Lectura.carpetaFotos() .. "/" .. id .. "_" .. w .. "x" .. h .. ".rec" end
--- Una imagen del disco (JPEG o PNG) → BlitBuffer, o nil.
function Lectura.abrirImagen(ruta)
    local RenderImage = require("ui/renderimage")
    local ok, bb = pcall(function() return RenderImage:renderImageFile(ruta, false) end)
    if not ok or not bb or not bb.getWidth then return nil end
    return bb
end
--- La foto recortada al hueco (cubre el hueco entero, centrada; un poco hacia arriba en las verticales) y en gris, o nil.
--- No suelta bb (de una foto salen varios recortes).
--- -- PROBAR EN EL KINDLE: RenderImage (turbojpeg/MuPDF) y Mupdf.scaleBlitBuffer con fotos de 3 MB.
function Lectura.recorte(bb, w, h)
    local Blitbuffer = require("ffi/blitbuffer")
    local RenderImage = require("ui/renderimage")
    local iw, ih = bb:getWidth(), bb:getHeight()
    if iw < 2 or ih < 2 then return nil end
    local s = math.max(w / iw, h / ih)
    local sw, sh = math.max(w, math.ceil(iw * s)), math.max(h, math.ceil(ih * s))
    local ok2, esc = pcall(function() return RenderImage:scaleBlitBuffer(bb, sw, sh, false) end)
    if not ok2 or not esc then return nil end
    local out = Blitbuffer.new(w, h, Blitbuffer.TYPE_BB8)
    out:blitFrom(esc, 0, 0, math.floor((sw - w) / 2), math.floor((sh - h) * (sh - h > sw - w and 0.35 or 0.5)), w, h)
    if esc ~= bb then esc:free() end
    return out
end
function Lectura.cortar(ruta, w, h)
    local bb = Lectura.abrirImagen(ruta)
    if not bb then return nil end
    local out = Lectura.recorte(bb, w, h)
    bb:free()
    return out
end
--- Guarda un recorte (JPEG chico si KOReader sabe escribirlo; si no, PNG). -- PROBAR EN EL KINDLE: writeToFile y writePNG.
function Lectura.guardarRecorte(bb, ruta)
    local tmp = ruta .. ".nuevo"
    local ok = pcall(function()
        if bb.writeToFile then bb:writeToFile(tmp, "jpg", 85) else bb:writePNG(tmp) end
    end)
    local f = ok and io.open(tmp, "rb")
    local cabeza = f and f:read(8) or ""
    if f then f:close() end
    if cabeza:sub(1, 3) == "\255\216\255" or cabeza == "\137PNG\r\n\26\n" then return os.rename(tmp, ruta) and true or false end   -- JPEG o PNG (una miniatura pesa poco)
    os.remove(tmp)
    return false
end
--- Deja los recortes de una foto recién bajada para los huecos ya conocidos ({ {w, h}, … }). Corre en el proceso hijo de
--- la bajada (tablero_guardada.lua): la pantalla no se traba decodificando.
function Lectura.recortes(origen, id, huecos)
    local bb = Lectura.abrirImagen(origen)
    if not bb then return end
    for _, x in ipairs(huecos or {}) do
        local ruta = Lectura.rutaRecorte(id, x[1], x[2])
        if not existe(ruta) then
            local r = Lectura.recorte(bb, x[1], x[2])
            if r then Lectura.guardarRecorte(r, ruta); r:free() end
        end
    end
    bb:free()
end
--- Suelta las fotos pintadas (al cambiar de imagen o cerrar).
function Lectura.soltarFotos(p)
    for _, f in ipairs(p.lectura_fotos or {}) do if f.bb then f.bb:free(); f.bb = nil end end
    p.lectura_fotos = nil
end
local function existeFoto(f) return existe(Lectura.rutaFoto(f)) end
--- La foto de un hueco, lista para pintar: su recorte guardado (al instante) o, si no, la foto recortada ahora (y el
--- recorte queda guardado para la próxima vez).
function Lectura.cargarFoto(p, f)
    local r = p:rectPantalla(f)
    if not r then return false end
    f.r = r
    local rec = Lectura.rutaRecorte(f.id, r.w, r.h)
    local bb = existe(rec) and Lectura.abrirImagen(rec)
    if bb and bb:getWidth() == r.w and bb:getHeight() == r.h then
        local Blitbuffer = require("ffi/blitbuffer")
        f.bb = Blitbuffer.new(r.w, r.h, Blitbuffer.TYPE_BB8)   -- en gris, como los demás
        f.bb:blitFrom(bb, 0, 0, 0, 0, r.w, r.h)
        bb:free()
        return true
    end
    if bb then bb:free(); os.remove(rec) end
    if not existeFoto(f) then return false end
    f.bb = Lectura.cortar(Lectura.rutaFoto(f), r.w, r.h)
    if f.bb then Lectura.guardarRecorte(f.bb, rec) end
    return f.bb ~= nil
end
--- Pone los huecos de la imagen que se ve: las fotos que ya están en el Kindle se pintan ya; las otras, si bajar, se bajan.
function Lectura.ponerFotos(p, texto, bajar)
    Lectura.soltarFotos(p)
    local l = Lectura.fotosDe(texto)
    if #l == 0 then return end
    p.lectura_fotos = l
    local alguna = false
    for _, f in ipairs(l) do if Lectura.cargarFoto(p, f) then alguna = true end end
    if alguna then require("ui/uimanager"):setDirty(p, "ui", nil, true) end   -- con tramado (-- PROBAR EN EL KINDLE)
    if bajar then Lectura.bajarFotos(p, l, 0) end
end
--- Pinta las fotos sobre la imagen (lo llama Pantalla:paintTo).
function Lectura.pintar(p, bb)
    local Screen = require("device").screen
    for _, f in ipairs(p.lectura_fotos or {}) do
        if f.bb and f.r then
            if Screen.sw_dithering and bb.ditherblitFrom then bb:ditherblitFrom(f.bb, f.r.x, f.r.y, 0, 0, f.r.w, f.r.h)
            else bb:blitFrom(f.bb, f.r.x, f.r.y, 0, 0, f.r.w, f.r.h) end
        end
    end
end
--- Borra las fotos más viejas si hay más de FOTOS_MAX. Las de las ediciones del mapa no cuentan: esas las cuida el tope
--- de la Lectura sin internet (tablero_guardada.lua, en bytes).
function Lectura.podarFotos()
    local lfs = require("libs/libkoreader-lfs")
    local d, l, delMapa = Lectura.carpetaFotos(), {}, {}
    local okm, m = pcall(function() return require("tablero_guardada").mapa() end)
    for _, ed in ipairs(okm and m and m.eds or {}) do delMapa[ed.v] = true end
    local ok = pcall(function()
        for n in lfs.dir(d) do
            if (n:match("%.img$") or n:match("%.rec$")) and not delMapa[n:match("^(%d+)%-") or ""] then l[#l + 1] = { n = n, t = lfs.attributes(d .. "/" .. n, "modification") or 0 } end
        end
    end)
    if not ok or #l <= Lectura.FOTOS_MAX then return end
    table.sort(l, function(a, b) return a.t > b.t end)
    for i = Lectura.FOTOS_MAX + 1, #l do os.remove(d .. "/" .. l[i].n) end
end
--- Pinta las fotos de la página que se ve que ya están en el Kindle y aún no se pintaron (las bajó, por ejemplo, lo que
--- se guarda detrás para leer sin internet). id: solo esa foto. Devuelve cuántas pintó.
function Lectura.pintarLasQueYaEstan(p, id)
    local n = 0
    for _, x in ipairs(p.lectura_fotos or {}) do
        if not x.bb and not x.no_carga and (not id or x.id == id) and existeFoto(x) then
            if Lectura.cargarFoto(p, x) then
                n = n + 1
                require("ui/uimanager"):setDirty(p, "ui", x.r, true)   -- con tramado
            else x.no_carga = true end   -- no se pudo abrir o recortar: no se reintenta en esta página
        end
    end
    return n
end
--- Baja, una a la vez, las fotos que faltan de esta imagen. Antes pinta las que ya llegaron por otro lado. Si la red está
--- bajando lo que se guarda detrás (p.red «guardar»), la foto que se ve va primero y lo corta (se retoma solo, Guardada.VIGILA;
--- Juan, 4-dic-2026: «la Lectura no está actualizando las imágenes»: antes esperaba 60 s a que se desocupara y se rendía).
--- Con la red en otra cosa (una pantalla, un botón) espera; si Juan toca algo, se corta (la página nueva trae sus propios
--- huecos). Una foto que no llegó no se reintenta en esta misma página.
function Lectura.bajarFotos(p, l, n)
    if not p.vivo or p.lectura_fotos ~= l or p.vista ~= "lectura" then return end
    Lectura.pintarLasQueYaEstan(p)
    local f
    for _, x in ipairs(l) do if not x.bb and not x.fallo and not existeFoto(x) then f = x; break end end
    if not f then return end
    local cfg = Comun.config()
    if not cfg then return end
    local UIManager = require("ui/uimanager")
    if Red.pid and p.red ~= "guardar" then
        if (n or 0) < 90 then UIManager:scheduleIn(2, function() Lectura.bajarFotos(p, l, (n or 0) + 1) end) end
        return
    end
    local destino = Lectura.rutaFoto(f) .. ".bajando"
    local lanzado = p:lanzar("foto", {
        url = cfg.puente .. "lectura/foto/" .. f.v .. "/" .. f.t .. "/" .. f.p .. ".jpg",
        cabeceras = Red.cabecerasWorker(cfg),
        destino = destino,
        tipo = "imagen",
        alListo = function(ok, meta)
            Comun.anotarFoto(ok, meta)   -- para el diagnóstico del Hub (X-Kindle-Diag)
            if ok and os.rename(destino, Lectura.rutaFoto(f)) then
                Lectura.podarFotos()
                if p.lectura_fotos == l and Lectura.cargarFoto(p, f) then UIManager:setDirty(p, "ui", f.r, true) end   -- con tramado
            else
                os.remove(destino)
                f.fallo = true
            end
            UIManager:nextTick(function() Lectura.bajarFotos(p, l, 0) end)
        end,
    })
    if not lanzado then f.fallo = true end
end
--- Juan está leyendo un tema (y lo tocó hace poco): el Arte no lo interrumpe.
function Lectura.leyendo(p)
    return p.vista == "lectura" and p.lectura_nav ~= nil and os.time() - (p.toque_t or 0) < Lectura.LEYENDO_SEG
end

-- ── El EPUB ──

--- Baja la Lectura del Worker si hay una nueva. alTerminar(ruta | nil, motivo). Devuelve false si no se pudo lanzar.
function Lectura.bajar(p, alTerminar)
    local cfg = Comun.config()
    if not cfg then
        if alTerminar then alTerminar(nil, Idioma.t("falta la llave de la pantalla.")) end
        return false
    end
    local e = Lectura.estado()
    local extra = {}
    if Lectura.versionOk(e.version) and existe(e.ruta) then extra["X-Lectura-Tengo"] = e.version end
    local destino = Comun.CARPETA_LIBROS .. "/" .. BAJANDO
    local terminar = function(ruta, motivo) if alTerminar then alTerminar(ruta, motivo) end end
    return p:lanzar("lectura", {
        url = cfg.puente .. "lectura.epub",
        cabeceras = Red.cabecerasWorker(cfg, extra),
        destino = destino,
        tipo = "epub",
        valido = Lectura.esZip,
        alListo = function(ok, meta)
            local e2 = Lectura.estado()
            local codigo = meta and meta.codigo
            if ok and Lectura.versionOk(meta.lectura) then
                local ruta = Comun.CARPETA_LIBROS .. "/" .. Lectura.nombre(meta.lectura_fecha)
                os.remove(ruta)   -- la misma semana armada otra vez: se reemplaza
                if os.rename(destino, ruta) then
                    e2.version, e2.ruta, e2.revisado, e2.fallo = meta.lectura, ruta, os.time(), 0
                    Lectura.guardar(e2)
                    return terminar(ruta)
                end
                os.remove(destino)
                e2.fallo = os.time(); Lectura.guardar(e2)
                return terminar(nil, Idioma.t("no pude guardar el libro en documents."))
            end
            os.remove(destino)
            if codigo == "304" then
                e2.revisado, e2.fallo = os.time(), 0; Lectura.guardar(e2)
                return terminar(existe(e2.ruta) and e2.ruta or nil, Idioma.t("el libro ya no está en documents."))
            end
            if codigo == "204" then
                e2.revisado = os.time(); Lectura.guardar(e2)
                return terminar(nil, Idioma.t("todavía no hay una lista en el Hub (llega el sábado a las 7 de Valencia)."))
            end
            e2.fallo = os.time(); Lectura.guardar(e2)
            return terminar(nil, tonumber(codigo) and Idioma.t("el Hub no respondió, prueba otra vez.") or Idioma.t("no hay internet, prueba otra vez."))
        end,
    })
end

--- En un rato (cuando la red esté libre), baja la Lectura nueva. Lo de Juan (una pantalla, un botón) va primero.
function Lectura.luego(p, n)
    n = n or 0
    local UIManager = require("ui/uimanager")
    UIManager:scheduleIn(n == 0 and 1 or 5, function()
        if not p.vivo then return end
        if Red.pid then
            if n < 12 then Lectura.luego(p, n + 1) end
            return
        end
        Lectura.bajar(p)
    end)
end

--- Llegó la pantalla Lectura: si dice que hay una versión que el Kindle no tiene, se baja sola.
function Lectura.alVer(p, meta)
    Lectura.ponerFotos(p, meta and meta.fotos, true)   -- Ronda 8: las fotos de la página
    local v = meta and meta.lectura
    if not Lectura.versionOk(v) then return end
    p.lectura_version = v
    local e = Lectura.estado()
    if e.version == v and existe(e.ruta) then return end
    Lectura.luego(p)
end

--- Cada tanto (desde la vuelta del tablero): pregunta si hay una Lectura nueva (cada 6 h; tras una falla, a los 15 min).
function Lectura.quizas(p)
    local e, ahora = Lectura.estado(), os.time()
    if ahora - e.revisado < Lectura.REVISAR_CADA or ahora - e.fallo < Lectura.REINTENTO then return false end
    Lectura.luego(p)
    return true
end

--- «Abrir» de la pantalla Lectura: el EPUB en el lector de KOReader (si el Hub dijo que hay una más nueva, primero la baja).
function Lectura.abrir(app)
    local p = app.widget
    if not (p and p.name == "tablero_spacio" and p.lanzar) then p = nil end
    local ruta, version = Lectura.archivo()
    local nueva = p and Lectura.versionOk(p.lectura_version) and p.lectura_version ~= version
    if ruta and not nueva then return app:abrirLibro(ruta) end
    if p and Comun.config() then
        p:notar(Idioma.t("Bajando la Lectura de la semana…"), "cargando")
        local lanzado = Lectura.bajar(p, function(r, motivo)
            if not p.vivo or p.vista ~= "lectura" then return end
            r = r or ruta or Comun.lecturaMasReciente()
            if r then return app:abrirLibro(r) end
            p:notar(Idioma.t("Todavía no llegó la Lectura de la semana a este Kindle: {motivo}", { motivo = motivo or Idioma.t("prueba otra vez.") }), 6)
        end)
        if lanzado then return end
    end
    ruta = ruta or Comun.lecturaMasReciente()
    if ruta then return app:abrirLibro(ruta) end
    local texto = Idioma.t("Todavía no llegó la Lectura de la semana a este Kindle: llega sola el sábado a las 7 de Valencia.")
    if p then return p:notar(texto, 6) end
    local UIManager = require("ui/uimanager")
    local InfoMessage = require("ui/widget/infomessage")
    UIManager:show(InfoMessage:new{ text = texto, timeout = 4 })
end

return Lectura
FIN_TABLERO_KOREADER
    cat > "$NUEVO/tablero_guardada.lua" <<'FIN_TABLERO_KOREADER'
--[[
Tablero Spacio · la Lectura sin internet: guardada en el Kindle (Spacio AM, Ronda 9, Juan 30-nov-2026).
Juan: «Que esté todo precargado. Cada vez que abrimos, descarga las imágenes y los archivos y le toma tiempo; cada
artículo que se abre es tardado y ver las imágenes demora. El newsletter de la semana se debe poder ver localmente, sin
internet: se baja una vez, se guarda. Y todos los de semanas anteriores que estén ahí visualmente, con las imágenes
cargadas, pero los artículos completos habrá que cargarlos: eso sí está bien que necesite internet.»
· El mapa (Worker GET /lectura/mapa, lecturaMapa_ del Hub; se guarda en mapa.json y se pregunta cada MAPA_CADA): la
  versión de esta semana y, por edición (esta y hasta ANTERIORES de antes), cuántas páginas tiene cada tema, en qué
  página empieza cada pieza, cuántas páginas tiene el texto completo de cada pieza (solo esta semana) y qué piezas tienen
  foto. Con él cada toque se vuelve una página canónica («t2» = «t2p0», «t2k3» = «t2p<inicio>»): nada se guarda dos veces.
· Guardar (en segundo plano): cuando hay una versión nueva, el Kindle baja TODAS las páginas de la semana (índice,
  resúmenes, fotos, textos completos y el archivo) y, de las anteriores, el índice, los resúmenes y las fotos (no el texto
  completo). Las páginas van de a LOTE en un solo pedido (GET /lectura/lote: el Hub dibuja varias de una vez) y las fotos
  de una en una (GET /lectura/foto/…, la llave solo en el encabezado; el Worker nunca es un proxy abierto). Solo con wifi,
  enchufado o con BATERIA_MIN o más; una cosa a la vez, en un proceso hijo (la pantalla no se traba), y cede ante
  cualquier toque: espera CALMA segundos sin toques y lo que Juan abre corta la bajada en curso (se retoma después).
  Junto a cada foto se guardan sus recortes para los huecos ya conocidos (se pintan al instante, sin decodificar la foto).
· En disco: koreader/cache/tablero-lectura/<versión>/<página>.png (+ .zonas con sus zonas y sus fotos) y las fotos al lado
  (<versión>-<tema>-<pieza>.img y sus recortes). Tope de TOPE bytes: lo de ediciones que ya no están se borra; si aun así
  pasa el tope, se deja de guardar la edición anterior más vieja (la de esta semana siempre se guarda entera).
· Al leer: si la página está guardada se ve al instante, desde el disco, con sus fotos; no se pide nada (una página de
  una edición no cambia). El índice y el archivo, con red, se revisan detrás cada REVALIDAR (la nota destacada rota) y
  solo se repintan si cambiaron. Sin red y sin la página guardada: una línea «Necesita internet…».
· En el índice, en la zona «guardada» que deja el Hub, en letra chica: «Guardada para leer sin internet» o «Bajando 34
  de 120…». Tocarla dice cuánto hay guardado.
Lo marcado «-- PROBAR EN EL KINDLE» no se pudo confirmar leyendo el código de KOReader.
--]]

local Comun = require("tablero_comun")
local Red = require("tablero_red")
local Lectura = require("tablero_lectura")
local Idioma = require("tablero_idioma")

local Guardada = {}
Guardada.MAPA_CADA = 3 * 3600        -- cada cuánto se pregunta el mapa (una edición nueva llega el sábado)
Guardada.REINTENTO = 610             -- tras una falla de red o del Hub, cuánto esperar
Guardada.PRIMERA = 15                -- segundos después de abrir el tablero antes de empezar a guardar
Guardada.CALMA = 8                   -- segundos sin toques antes de seguir guardando
Guardada.PAUSA = 2                   -- segundos entre una bajada y la siguiente (el Hub atiende 60 pedidos por minuto)
Guardada.VIGILA = 45                 -- si una bajada se cortó (Juan abrió algo), se retoma a los tantos segundos
Guardada.SIN_RED = 55                -- sin wifi: cada cuánto se mira otra vez
Guardada.SIN_ENERGIA = 270           -- sin cargador y con poca batería: cada cuánto se mira otra vez
Guardada.BATERIA_MIN = 40            -- sin cargador, solo con esta batería o más
Guardada.LOTE = 6                    -- páginas por pedido (KP_LOTE_MAX_ del Hub y LOTE_MAX del Worker)
Guardada.ANTERIORES = 8              -- ediciones anteriores guardadas (índice, resúmenes y fotos)
Guardada.TOPE = 150 * 1024 * 1024    -- lo más que ocupa la Lectura sin internet en el Kindle
Guardada.REVALIDAR = 30 * 60         -- el índice y el archivo guardados, con red, se revisan detrás si son más viejos
Guardada.AVISO_CADA = 10             -- segundos entre dos repintadas del aviso del índice (salvo al terminar)
Guardada.FALLOS = 2                  -- una página o foto que falla tantas veces se salta (esta vez)
Guardada.SEGUIDAS = 3                -- tantas fallas seguidas (el Hub o el Worker no responden bien): se para hasta REINTENTO

local memo, memo_t, fallo_t, aviso_t = nil, nil, 0, 0

local function existe(r)
    local f = r and io.open(r, "rb")
    if f then f:close(); return true end
    return false
end
local function base() return Lectura.carpetaFotos() end
local function rutaMapa() return base() .. "/mapa.json" end
local function rutaEstado() return base() .. "/guardada.estado" end
local function lfs() return require("libs/libkoreader-lfs") end
local function pantallaAcostada()
    local Screen = require("device").screen
    return math.min(Screen:getWidth(), Screen:getHeight()), math.max(Screen:getWidth(), Screen:getHeight())
end

-- ── El mapa ──

local function ent(x, max)
    x = tonumber(x)
    if x and x >= 0 and x <= max and x == math.floor(x) then return x end
    return nil
end
--- El texto del mapa (JSON del Worker) → { version, n, archivo, eds = { { n, v, temas = { { pags, inicio, completo } }, fotos } },
--- porN } o nil (sin Lectura, o mal formado). La primera edición es la de esta semana.
function Guardada.leerMapa(texto)
    local ok, j = pcall(function() return require("json").decode(tostring(texto or "")) end)
    if not ok or type(j) ~= "table" or not Lectura.versionOk(j.version) or not ent(j.n, 999) or j.n < 1 then return nil end
    local m = { version = j.version, n = j.n, archivo = math.max(1, ent(j.archivo, 999) or 1), eds = {}, porN = {} }
    for _, e in ipairs(type(j.ediciones) == "table" and j.ediciones or {}) do
        if #m.eds > Guardada.ANTERIORES then break end
        if type(e) == "table" and Lectura.versionOk(e.v) and ent(e.n, 999) and not m.porN[e.n] then
            local ed = { n = e.n, v = e.v, temas = {}, fotos = {}, todos = e.todos == 1 }   -- todos: el índice enlaza «n»
            for _, t in ipairs(type(e.temas) == "table" and e.temas or {}) do
                if #ed.temas >= 10 then break end   -- Ronda 10: hasta 10 temas marcados por semana
                local x = { pags = 0, inicio = {} }
                if type(t) == "table" then
                    x.pags = ent(t[1], 999) or 0
                    for _, v in ipairs(type(t[2]) == "table" and t[2] or {}) do x.inicio[#x.inicio + 1] = ent(v, 999) or 0 end
                    if type(t[3]) == "table" then
                        x.completo = {}
                        for _, v in ipairs(t[3]) do x.completo[#x.completo + 1] = ent(v, 999) or 0 end
                    end
                end
                ed.temas[#ed.temas + 1] = x
            end
            for _, f in ipairs(type(e.fotos) == "table" and e.fotos or {}) do
                if type(f) == "table" and ent(f[1], 99) and ent(f[2], 99) and #ed.fotos < 64 then ed.fotos[#ed.fotos + 1] = { t = f[1], p = f[2] } end
            end
            m.eds[#m.eds + 1] = ed
            m.porN[ed.n] = ed
        end
    end
    if not m.eds[1] or m.eds[1].v ~= m.version or m.eds[1].n ~= m.n then return nil end
    return m
end
--- El mapa guardado (o nil).
function Guardada.mapa()
    local t = lfs().attributes(rutaMapa(), "modification")
    if not t then memo, memo_t = nil, nil; return nil end
    if memo_t ~= t then memo, memo_t = Guardada.leerMapa(Comun.leerArchivo(rutaMapa())), t end
    return memo
end
--- Olvida lo que está en memoria (se vuelve a leer del disco).
function Guardada.olvidar() memo, memo_t, fallo_t, aviso_t, Guardada.actual = nil, nil, 0, 0, nil end
--- Hay que preguntar el mapa: nunca se preguntó, ya pasó MAPA_CADA o una página dijo otra versión (y no se falló hace poco).
function Guardada.mapaViejo(p)
    if os.time() - fallo_t < Guardada.REINTENTO then return false end
    local t = lfs().attributes(rutaMapa(), "modification")
    return not t or os.time() - t >= Guardada.MAPA_CADA or (p and p.guardada_vieja == true)
end

-- ── Las páginas: nav → la página canónica y su archivo ──

--- nav (el de la zona tocada: «», «n», «t2», «t2k3», «e47t0p1», «t0k1c2», «a1»…) → { ed, nav (canónico, lo que se le pide al
--- Hub), archivo (su nombre en disco), fija (una página que no cambia), anterior (de otra edición), completo } o nil (no se
--- guarda: la búsqueda, una edición que no está en el mapa o algo que no existe).
function Guardada.canon(m, nav)
    if not m then return nil end
    nav = tostring(nav or "")
    local actual = m.eds[1]
    if nav == "" then return { ed = actual, nav = "", archivo = "indice", fija = false } end
    local a = nav:match("^a(%d+)$")
    if a then a = math.min(tonumber(a), m.archivo - 1); return { ed = actual, nav = "a" .. a, archivo = "a" .. a, fija = false } end
    local ed, pre, resto = actual, "", nav
    local n, r = nav:match("^e(%d+)(.*)$")
    if n then
        n = tonumber(n)
        if n ~= m.n then ed, pre = m.porN[n], "e" .. n end
        if not ed then return nil end
        resto = r
    end
    if resto == "" then return { ed = ed, nav = pre, archivo = pre == "" and "indice" or pre, fija = false, anterior = pre ~= "" } end
    if resto == "n" then return { ed = ed, nav = pre .. "n", archivo = pre .. "n", fija = true, anterior = pre ~= "" } end   -- todos los temas
    local i, x = resto:match("^t(%d+)(.*)$")
    local t = i and ed.temas[tonumber(i) + 1]
    if not t or t.pags < 1 then return nil end
    i = tonumber(i)
    local pg
    if x == "" then pg = 0
    elseif x:match("^p%d+$") then pg = math.min(tonumber(x:sub(2)), t.pags - 1)
    elseif x:match("^k%d+$") then pg = t.inicio[tonumber(x:sub(2)) + 1]
    else
        local k, c = x:match("^k(%d+)c(%d+)$")
        k, c = tonumber(k), tonumber(c)
        if not k or not t.inicio[k + 1] then return nil end
        local cp = t.completo and t.completo[k + 1]
        if cp then
            if cp < 1 then return nil end
            c = math.min(c, cp - 1)
        end
        local nv = pre .. "t" .. i .. "k" .. k .. "c" .. c
        return { ed = ed, nav = nv, archivo = nv, fija = true, anterior = pre ~= "", completo = true }
    end
    if not pg then return nil end
    local nv = pre .. "t" .. i .. "p" .. pg
    return { ed = ed, nav = nv, archivo = nv, fija = true, anterior = pre ~= "" }
end
function Guardada.carpeta(v)
    local d = base() .. "/" .. v
    if lfs().attributes(d, "mode") ~= "directory" then pcall(lfs().mkdir, d) end
    return d
end
function Guardada.ruta(c) return base() .. "/" .. c.ed.v .. "/" .. c.archivo .. ".png" end
local function rutaZonas(c) return base() .. "/" .. c.ed.v .. "/" .. c.archivo .. ".zonas" end
--- Guarda una página: sus zonas y fotos primero y la imagen al final (la imagen en disco = la página está guardada).
function Guardada.guardarPagina(c, png, zonas, fotos)
    if type(png) ~= "string" or png:sub(1, 8) ~= "\137PNG\r\n\26\n" then return false end
    Guardada.carpeta(c.ed.v)
    fotos = Red.limpio(fotos, 400)
    Comun.guardarArchivo(rutaZonas(c), Red.limpio(zonas, 2400) .. "\n" .. (fotos ~= "" and ("fotos=" .. fotos .. "\n") or ""))
    return Comun.guardarArchivo(Guardada.ruta(c), png) and true or false
end
--- La página guardada de un nav: { png (ruta), zonas, fotos, c, edad } y su canónica; o nil y la canónica (si la hay).
function Guardada.pagina(nav)
    local m = Guardada.mapa()
    local c = Guardada.canon(m, nav)
    if not c then return nil, nil end
    local r = Guardada.ruta(c)
    if not existe(r) then return nil, c end
    local meta = Comun.leerArchivo(rutaZonas(c)) or ""
    local o = Red.leerMeta(meta)
    return { png = r, zonas = meta:match("^([^\n]*)") or "", fotos = o.fotos or "", c = c, edad = os.time() - (lfs().attributes(r, "modification") or 0) }, c
end
function Guardada.tiene(nav) return Guardada.pagina(nav) ~= nil end

--- ¿Hay wifi conectado? (lo que dice KOReader: NetworkMgr; tablero_estado.lua)
function Guardada.hayRed()
    local ok, e = pcall(function() return require("tablero_estado").leer() end)
    return ok and type(e) == "table" and e.wifi and e.conectado and true or false
end
--- Guardar en segundo plano: enchufado, o con BATERIA_MIN o más.
function Guardada.energia()
    if Comun.enchufado() then return true end
    local ok, cap = pcall(function() return require("device").powerd:getCapacity() end)
    return ok and tonumber(cap) ~= nil and tonumber(cap) >= Guardada.BATERIA_MIN
end

-- ── Al leer ──

--- Lo llama Pantalla:bajarVista en la vista Lectura antes de pedir nada. Si la página está guardada, se ve ya (desde el
--- disco) y devuelve true si no hace falta pedirla (o false: se revisa detrás, sin parpadeo). Sin red y sin la página
--- guardada: la nota dice que necesita internet y se queda la que se ve (true).
function Guardada.antes(p, como)
    local nav = p.lectura_nav or ""
    local g = Guardada.pagina(nav)
    local red = Guardada.hayRed()
    if g and p:verGuardada(g.png, g.zonas, g.fotos, como) then
        p.lectura_visto = nav
        Guardada.avisar(p, true)
        return g.c.fija or not red or g.edad < Guardada.REVALIDAR
    end
    if g then os.remove(g.png) end   -- una página guardada que no se pudo abrir (rota): se baja otra vez
    if red then return false end
    p:notar(Guardada.textoSinRed(nav), 6)
    Guardada.volver(p)
    return true
end
--- La línea de «sin internet» para un nav que no está guardado.
function Guardada.textoSinRed(nav)
    if tostring(nav or ""):match("^q") then return Idioma.t("Necesita internet: buscar en las ediciones se hace con wifi.") end
    if tostring(nav or ""):match("^mt") then return Idioma.t("Necesita internet: elegir Mis temas se hace con wifi.") end
    local c = Guardada.canon(Guardada.mapa(), nav)
    if c and c.completo and c.anterior then return Idioma.t("Necesita internet: el artículo completo de una edición anterior se lee con wifi.") end
    return Idioma.t("Necesita internet: esta página todavía no está guardada en el Kindle.")
end
--- La página que se ve sigue siendo la Lectura de antes: el nav vuelve a ella (lo que no abrió no queda pedido).
function Guardada.volver(p)
    if p.lectura_visto == nil then return end
    p.lectura_nav = p.lectura_visto ~= "" and p.lectura_visto or nil
end
--- Una página que llegó de la red (Pantalla:bajarVista): se guarda si es de la versión del mapa; si el Hub dice otra
--- versión, el mapa está viejo y se pregunta otra vez.
function Guardada.alBajar(p, nav, ruta, meta)
    p.lectura_visto = nav or ""
    local m = Guardada.mapa()
    local v = meta and meta.lectura
    if not m or not Lectura.versionOk(v) then return end
    if v ~= m.version then
        p.guardada_vieja = true
        return Guardada.luego(p, Guardada.PAUSA)
    end
    local c = Guardada.canon(m, nav)
    if c then Guardada.guardarPagina(c, Comun.leerArchivo(ruta), meta.zonas, meta.fotos) end
    Guardada.anotarHuecos(p, meta.fotos)
end

-- ── Guardar en segundo plano ──

--- Lo que hay que guardar, en orden: de esta semana el índice, los resúmenes, las fotos, los textos completos y el archivo;
--- luego, de las anteriores (las más nuevas primero), su índice, sus resúmenes y sus fotos.
function Guardada.cola(m, anteriores)
    local l, vistas = {}, {}
    local function pag(nav, semana)
        local c = Guardada.canon(m, nav)
        if c and not vistas[c.ed.v .. "/" .. c.archivo] then vistas[c.ed.v .. "/" .. c.archivo] = true; l[#l + 1] = { tipo = "pagina", c = c, semana = semana } end
    end
    local function fotos(ed, semana)
        for _, f in ipairs(ed.fotos) do l[#l + 1] = { tipo = "foto", f = { v = ed.v, t = f.t, p = f.p, id = ed.v .. "-" .. f.t .. "-" .. f.p }, semana = semana } end
    end
    local act = m.eds[1]
    pag("", true)
    if act.todos then pag("n", true) end
    for i, t in ipairs(act.temas) do for k = 0, t.pags - 1 do pag("t" .. (i - 1) .. "p" .. k, true) end end
    fotos(act, true)
    for i, t in ipairs(act.temas) do
        for j, cp in ipairs(t.completo or {}) do for k = 0, cp - 1 do pag("t" .. (i - 1) .. "k" .. (j - 1) .. "c" .. k, true) end end
    end
    local antes = math.max(0, math.min(anteriores or Guardada.ANTERIORES, #m.eds - 1))
    for a = 0, math.min(m.archivo, math.max(1, math.ceil(antes / 3))) - 1 do pag("a" .. a, true) end
    for e = 2, 1 + antes do
        local ed, pre = m.eds[e], "e" .. m.eds[e].n
        pag(pre, false)
        if ed.todos then pag(pre .. "n", false) end
        for i, t in ipairs(ed.temas) do for k = 0, t.pags - 1 do pag(pre .. "t" .. (i - 1) .. "p" .. k, false) end end
        fotos(ed, false)
    end
    return l
end
local function rutaNo(f) return base() .. "/" .. f.id .. ".no" end
--- ¿Ya está guardado? (una foto que el Hub no tiene cuenta como hecha: «.no»)
function Guardada.hecho(it)
    if it.tipo == "pagina" then return existe(Guardada.ruta(it.c)) end
    return existe(Lectura.rutaFoto(it.f)) or existe(rutaNo(it.f))
end
--- Cuenta una cosa ya guardada (una vez: también lo que se guardó al leer, fuera de la cola).
local function marcar(g, it)
    if it.contado then return end
    it.contado = true
    if it.semana then g.hechas = g.hechas + 1 end
end
--- Cuántas ediciones anteriores se guardan (baja si el Kindle se llena; guardada.estado).
function Guardada.anteriores()
    local n = tonumber((Comun.leerArchivo(rutaEstado()) or ""):match("anteriores=(%d+)"))
    return n and math.min(n, Guardada.ANTERIORES) or Guardada.ANTERIORES
end
function Guardada.ponerAnteriores(n) Comun.guardarArchivo(rutaEstado(), "anteriores=" .. math.max(0, math.min(n, Guardada.ANTERIORES)) .. "\n") end

--- El estado de lo que se guarda para el mapa de ahora (Guardada.actual): { version, cola, i, hechas, total, completa,
--- pausa, huecos }. Se arma una vez por mapa (cuenta lo que ya está en disco).
function Guardada.preparar(p)
    local m = Guardada.mapa()
    if not m then return nil end
    local ant = Guardada.anteriores()
    local g = Guardada.actual
    if g and g.version == m.version and g.anteriores == ant then return g end
    g = { version = m.version, anteriores = ant, cola = Guardada.cola(m, ant), i = 1, hechas = 0, total = 0, huecos = {} }
    local faltan_fotos = false
    for _, it in ipairs(g.cola) do
        local h = Guardada.hecho(it)
        if it.semana then g.total = g.total + 1 end
        if h then marcar(g, it) elseif it.tipo == "foto" then faltan_fotos = true end
    end
    if faltan_fotos then   -- los huecos de las fotos en las páginas ya guardadas (para dejar sus recortes listos)
        for _, it in ipairs(g.cola) do
            if it.tipo == "pagina" and existe(Guardada.ruta(it.c)) then Guardada.anotarHuecos(p, Red.leerMeta(Comun.leerArchivo(rutaZonas(it.c)) or "").fotos, g) end
        end
    end
    g.completa = g.hechas >= g.total
    Guardada.actual = g
    return g
end
--- Los huecos de las fotos de una página («versión.tema.pieza:x,y,w,h;…»), en píxeles de la pantalla, por foto.
function Guardada.anotarHuecos(p, fotos, g)
    g = g or Guardada.actual
    if not g or not fotos or fotos == "" then return end
    local esc = (p and p.img and p.zonas_ancho and p.zonas_ancho > 0) and p.img.w / p.zonas_ancho or 1
    for _, f in ipairs(Lectura.fotosDe(fotos)) do
        local w, h = math.max(1, math.floor(f.w * esc)), math.max(1, math.floor(f.h * esc))
        local l = g.huecos[f.id] or {}
        local ya = false
        for _, x in ipairs(l) do if x[1] == w and x[2] == h then ya = true end end
        if not ya and #l < 6 then l[#l + 1] = { w, h } end
        g.huecos[f.id] = l
    end
end

function Guardada.luego(p, seg)
    if not p.vivo then return end
    p.tarea_guardar = p.tarea_guardar or function() Guardada.paso(p) end
    local UIManager = require("ui/uimanager")
    UIManager:unschedule(p.tarea_guardar)
    UIManager:scheduleIn(seg, p.tarea_guardar)
end
function Guardada.parar(p)
    if p.tarea_guardar then require("ui/uimanager"):unschedule(p.tarea_guardar) end
end
--- Desde el tablero (al abrir y en cada vuelta): si hay algo que hacer (el mapa viejo, o falta guardar), se empieza en un rato.
function Guardada.quizas(p)
    if Guardada.mapaViejo(p) then return Guardada.luego(p, Guardada.PRIMERA) end
    local g = Guardada.preparar(p)
    if g and not g.terminada then Guardada.luego(p, Guardada.PRIMERA) end
end

--- Un paso: el mapa si está viejo; si no, la próxima tanda que falta (páginas de a LOTE o una foto).
function Guardada.paso(p)
    if not p.vivo or not Comun.config() then return end
    local g = Guardada.actual
    if not Guardada.hayRed() then
        if g then g.pausa = "red"; Guardada.avisar(p) end
        if (g and not g.terminada) or Guardada.mapaViejo(p) then Guardada.luego(p, Guardada.SIN_RED) end
        return
    end
    if not Guardada.energia() then
        if g then g.pausa = "energia" end
        return Guardada.luego(p, Guardada.SIN_ENERGIA)
    end
    if g then g.pausa = nil end
    if Red.pid then return Guardada.luego(p, 3) end
    local espera = Guardada.CALMA - (os.time() - (p.toque_t or 0))
    if espera > 0 then return Guardada.luego(p, espera) end   -- cede: Juan tocó hace poco
    if Guardada.mapaViejo(p) then return Guardada.pedirMapa(p) end
    g = Guardada.preparar(p)
    if not g then return end
    while g.cola[g.i] and (g.cola[g.i].saltar or Guardada.hecho(g.cola[g.i])) do
        if not g.cola[g.i].saltar then marcar(g, g.cola[g.i]) end   -- quizás se guardó al leer
        g.i = g.i + 1
    end
    local it = g.cola[g.i]
    if not it then   -- al final: lo que quedó atrás sin guardar (y sin saltar) se retoma
        for k, x in ipairs(g.cola) do if not x.saltar and not Guardada.hecho(x) then g.i, it = k, x; break end end
        if not it then return Guardada.terminar(p, g) end
    end
    if it.tipo == "pagina" then return Guardada.bajarLote(p, g) end
    return Guardada.bajarFoto(p, g, it)
end

function Guardada.pedirMapa(p)
    local cfg = Comun.config()
    local destino = base() .. "/mapa.nuevo"
    local lanzado = p:lanzar("guardar", {
        url = cfg.puente .. "lectura/mapa",
        cabeceras = Red.cabecerasWorker(cfg),
        destino = destino,
        tipo = "json",
        alListo = function(ok)
            local texto = ok and Comun.leerArchivo(destino) or nil
            os.remove(destino)
            local okj, j = pcall(function() return require("json").decode(texto or "") end)
            if not (okj and type(j) == "table" and j.ok == true) then
                fallo_t = os.time()
                return Guardada.luego(p, Guardada.REINTENTO)
            end
            fallo_t, p.guardada_vieja = 0, nil
            Comun.guardarArchivo(rutaMapa(), texto)   -- también «sin Lectura todavía»: no se vuelve a preguntar hasta MAPA_CADA
            local m = Guardada.mapa()
            if m then
                Guardada.podar(m)
                Guardada.luego(p, Guardada.PAUSA)
            end
        end,
    })
    Guardada.luego(p, lanzado and Guardada.VIGILA or 3)
end

--- El texto de un lote (GET /lectura/lote): «LOTE1\n» y, por página, «nav\tversión\tzonas\tfotos\tbytes\n» y el PNG.
--- → { { nav, version, zonas, fotos, png } } (lo mal formado corta la lectura).
function Guardada.leerLote(texto)
    local l = {}
    texto = tostring(texto or "")
    if texto:sub(1, 6) ~= "LOTE1\n" then return l end
    local i = 7
    while i <= #texto and #l < Guardada.LOTE + 2 do
        local fin = texto:find("\n", i, true)
        if not fin then break end
        local nav, ver, zonas, fotos, n = texto:sub(i, fin - 1):match("^([^\t]*)\t([^\t]*)\t([^\t]*)\t([^\t]*)\t(%d+)$")
        n = tonumber(n)
        if not nav or not n then break end
        local png = texto:sub(fin + 1, fin + n)
        if #png ~= n then break end
        l[#l + 1] = { nav = nav == "-" and "" or nav, version = ver, zonas = zonas, fotos = fotos, png = png }
        i = fin + n + 1
    end
    return l
end
function Guardada.esLote(ruta)
    local f = io.open(ruta, "rb")
    if not f then return false end
    local c = f:read(6)
    f:close()
    return c == "LOTE1\n"
end

--- Una falla del Hub o del Worker: la cosa se salta tras FALLOS (algo de ella) pero, tras SEGUIDAS fallas seguidas (el
--- Hub o el Worker no andan), nada se salta y se para un rato: no se recorre toda la cola pidiendo de más. Devuelve
--- cuándo seguir.
local function fallo(g, it)
    it.fallos = (it.fallos or 0) + 1
    if it.fallos >= Guardada.FALLOS then it.saltar = true end
    g.fallidas = g.fallidas or {}
    g.fallidas[#g.fallidas + 1] = it
    if #g.fallidas >= Guardada.SEGUIDAS then
        for _, x in ipairs(g.fallidas) do x.fallos, x.saltar = nil, nil end
        g.fallidas, g.i = nil, 1
        return Guardada.REINTENTO
    end
    return Guardada.PAUSA
end
--- Las próximas páginas que faltan (hasta LOTE) en un solo pedido.
function Guardada.bajarLote(p, g)
    local cfg = Comun.config()
    local l, navs = {}, {}
    for k = g.i, math.min(#g.cola, g.i + 60) do
        local it = g.cola[k]
        if it.tipo == "pagina" and not it.saltar and not Guardada.hecho(it) then
            l[#l + 1] = it
            navs[#navs + 1] = it.c.nav == "" and "-" or it.c.nav
            if #l >= Guardada.LOTE then break end
        end
    end
    local destino = base() .. "/lote.bin"
    local ancho, alto = pantallaAcostada()
    local lanzado = p:lanzar("guardar", {
        url = cfg.puente .. "lectura/lote?ancho=" .. ancho .. "&alto=" .. alto,
        cabeceras = Red.cabecerasWorker(cfg, { ["X-Lectura-Navs"] = table.concat(navs, ",") }),
        destino = destino,
        tipo = "lote",
        valido = Guardada.esLote,
        alListo = function(ok, meta)
            local texto = ok and Comun.leerArchivo(destino) or nil
            os.remove(destino)
            if not texto then
                if not tonumber(meta and meta.codigo) then return Guardada.luego(p, Guardada.SIN_RED) end   -- sin internet: se espera
                return Guardada.luego(p, fallo(g, l[1]))
            end
            local m = Guardada.mapa()
            local n = 0
            for _, x in ipairs(Guardada.leerLote(texto)) do
                if not m or x.version ~= m.version then p.guardada_vieja = true; break end   -- otra edición en el Hub: el mapa está viejo
                local c = Guardada.canon(m, x.nav)
                if c and Guardada.guardarPagina(c, x.png, x.zonas, x.fotos) then n = n + 1; Guardada.anotarHuecos(p, x.fotos, g) end
            end
            for _, it in ipairs(l) do if Guardada.hecho(it) then marcar(g, it) end end
            local seguir = Guardada.PAUSA
            if n == 0 and not p.guardada_vieja then seguir = fallo(g, l[1]) elseif n > 0 then g.fallidas = nil end
            Guardada.avisar(p)
            Guardada.luego(p, seguir)
        end,
    })
    Guardada.luego(p, lanzado and Guardada.VIGILA or 3)
end

--- Una foto (por el Worker; la llave solo en el encabezado). En el proceso hijo, recién bajada, se dejan sus recortes
--- para los huecos que ya se conocen. El Hub no la tiene (404): «.no» y no se pide más.
function Guardada.bajarFoto(p, g, it)
    local cfg = Comun.config()
    local f = it.f
    local destino = Lectura.rutaFoto(f) .. ".bajando"
    local huecos = g.huecos[f.id] or {}
    local lanzado = p:lanzar("guardar", {
        url = cfg.puente .. "lectura/foto/" .. f.v .. "/" .. f.t .. "/" .. f.p .. ".jpg",
        cabeceras = Red.cabecerasWorker(cfg),
        destino = destino,
        tipo = "imagen",
        enHijo = #huecos > 0 and function(parte) Lectura.recortes(parte, f.id, huecos) end or nil,   -- -- PROBAR EN EL KINDLE
        alListo = function(ok, meta)
            Comun.anotarFoto(ok, meta)   -- para el diagnóstico del Hub (X-Kindle-Diag)
            local seguir = Guardada.PAUSA
            if ok and os.rename(destino, Lectura.rutaFoto(f)) then
                marcar(g, it)
                g.fallidas = nil
                if p.mostrando == "lectura" then Lectura.pintarLasQueYaEstan(p, f.id) end   -- era una foto de la página que se ve: se pinta ya
            else
                os.remove(destino)
                local codigo = meta and meta.codigo
                if codigo == "404" then
                    Comun.guardarArchivo(rutaNo(f), "")
                    marcar(g, it)
                elseif not tonumber(codigo) then return Guardada.luego(p, Guardada.SIN_RED)
                else seguir = fallo(g, it) end
            end
            Guardada.avisar(p)
            Guardada.luego(p, seguir)
        end,
    })
    Guardada.luego(p, lanzado and Guardada.VIGILA or 3)
end

function Guardada.terminar(p, g)
    if g.terminada then return end
    g.terminada = true
    g.completa = g.hechas >= g.total
    local m = Guardada.mapa()
    if m then Guardada.podar(m) end
    Guardada.avisar(p, true)
end

-- ── El tope de espacio ──

--- Borra lo que ya no está en el mapa (ediciones viejas y sus fotos; páginas de una edición dibujadas cuando era la de
--- esta semana) y, si la Lectura sin internet pasa de TOPE, deja de guardar la edición anterior más vieja. Devuelve los bytes.
function Guardada.podar(m)
    local L = lfs()
    local b = base()
    local ant = Guardada.anteriores()
    local vivas = {}
    for k, ed in ipairs(m.eds) do if k == 1 or k - 1 <= ant then vivas[ed.v] = { n = ed.n, actual = k == 1, orden = k } end end
    local por, total = {}, 0   -- bytes por versión
    local function cuenta(v, ruta)
        local t = L.attributes(ruta, "size") or 0
        por[v] = (por[v] or 0) + t
        total = total + t
    end
    local function listar(d)   -- primero la lista y después se borra (borrar mientras se recorre una carpeta no es seguro)
        local l = {}
        for f in L.dir(d) do if f ~= "." and f ~= ".." then l[#l + 1] = f end end
        return l
    end
    local ok = pcall(function()
        for _, nombre in ipairs(listar(b)) do
            local ruta = b .. "/" .. nombre
            local modo = L.attributes(ruta, "mode")
            if modo == "directory" and nombre:match("^%d+$") then
                local e = vivas[nombre]
                for _, f in ipairs(listar(ruta)) do
                    local rf = ruta .. "/" .. f
                    local en = f:match("^e(%d+)")
                    if not e or (e.actual and en) or (not e.actual and en ~= tostring(e.n)) then os.remove(rf) else cuenta(nombre, rf) end
                end
                if not e then os.remove(ruta) end
            elseif modo == "file" then
                local v = nombre:match("^(%d+)%-%d+%-%d+")
                if v and #v == 14 then
                    if not vivas[v] then os.remove(ruta) else cuenta(v, ruta) end
                end
            end
        end
    end)
    if not ok then return 0 end
    -- Más que el tope: fuera la anterior más vieja (la de esta semana nunca), hasta que quepa.
    local orden = {}
    for v, e in pairs(vivas) do if not e.actual then orden[#orden + 1] = { v = v, o = e.orden } end end
    table.sort(orden, function(x, y) return x.o > y.o end)
    local quitadas = 0
    for _, x in ipairs(orden) do
        if total <= Guardada.TOPE then break end
        total = total - (por[x.v] or 0)
        quitadas = quitadas + 1
        Guardada.borrarEdicion(x.v)
    end
    if quitadas > 0 then Guardada.ponerAnteriores(#orden - quitadas)
    elseif total < Guardada.TOPE * 0.6 and ant < Guardada.ANTERIORES and #m.eds - 1 > ant then Guardada.ponerAnteriores(ant + 1) end   -- hay lugar otra vez
    Guardada.bytes = total
    return total
end
--- Borra una edición guardada entera (sus páginas y sus fotos).
function Guardada.borrarEdicion(v)
    local L = lfs()
    local b = base()
    pcall(function()
        local d = b .. "/" .. v
        local l = {}
        if L.attributes(d, "mode") == "directory" then
            for f in L.dir(d) do if f ~= "." and f ~= ".." then l[#l + 1] = d .. "/" .. f end end
        end
        for nombre in L.dir(b) do if nombre:sub(1, #v + 1) == v .. "-" then l[#l + 1] = b .. "/" .. nombre end end
        for _, r in ipairs(l) do os.remove(r) end
        os.remove(d)
    end)
end

-- ── El aviso del índice (zona «guardada» que deja el Hub) ──

--- Lo que dice el aviso en la página que se ve, o nil (no es un índice, o todavía no hay nada que decir).
function Guardada.textoAviso(p)
    if p.mostrando ~= "lectura" or p.estado ~= "tablero" then return nil end
    local m = Guardada.mapa()
    local c = m and Guardada.canon(m, p.lectura_visto or p.lectura_nav or "")
    if not c or not (c.archivo == "indice" or c.anterior and not c.fija) then return nil end
    local g = Guardada.actual
    if not g or g.version ~= m.version then return nil end
    if c.anterior then
        g.listas = g.listas or {}
        if not g.listas[c.ed.v] then
            local hay = false
            for _, it in ipairs(g.cola) do
                local v = it.c and it.c.ed.v or it.f and it.f.v
                if v == c.ed.v then
                    hay = true
                    if not it.saltar and not Guardada.hecho(it) then return nil end
                end
            end
            if not hay then return nil end
            g.listas[c.ed.v] = true
        end
        return Idioma.t("Guardada (sin los textos completos)")
    end
    if g.hechas >= g.total then return Idioma.t("Guardada para leer sin internet") end
    if g.pausa == "red" then return Idioma.t("Sin wifi: {n} de {total} guardadas", { n = g.hechas, total = g.total }) end
    return Idioma.t("Bajando {n} de {total}…", { n = g.hechas, total = g.total })
end
--- Pinta el aviso en la zona «guardada» (lo llama Pantalla:paintTo).
function Guardada.pintar(p, bb)
    local texto = Guardada.textoAviso(p)
    local z = texto and p:zonaPorId("guardada")
    local r = z and p:rectPantalla(z)
    if not r then p.guardada_aviso = nil; return end
    local Blitbuffer = require("ffi/blitbuffer")
    local Font = require("ui/font")
    local TextWidget = require("ui/widget/textwidget")
    bb:paintRect(r.x, r.y, r.w, r.h, Blitbuffer.COLOR_WHITE)
    -- Letra chica: 11 (KOReader la agranda según la pantalla, como el 14 de «Prioridad de hoy»). -- PROBAR EN EL KINDLE: el tamaño y el gris.
    local tw = TextWidget:new{ text = texto, face = Font:getFace("cfont", 11), fgcolor = Blitbuffer.COLOR_GRAY_5, max_width = r.w }
    local s = tw:getSize()
    tw:paintTo(bb, r.x, r.y + math.floor(r.h * 0.68 - s.h / 2))   -- a la altura de «LECTURA» (su línea de base es el 78 % de la zona)
    tw:free()
    p.guardada_aviso = texto
end
--- Si el aviso cambió, se repinta solo su zona («ui», sin parpadeo); como mucho cada AVISO_CADA (salvo forzar).
function Guardada.avisar(p, forzar)
    if not p.vivo then return end
    local texto = Guardada.textoAviso(p)
    if texto == p.guardada_aviso then return end
    if not forzar and os.time() - aviso_t < Guardada.AVISO_CADA and texto and p.guardada_aviso then return end
    local z = p:zonaPorId("guardada")
    local r = z and p:rectPantalla(z)
    if not r then return end
    aviso_t = os.time()
    require("ui/uimanager"):setDirty(p, "ui", r)
end
--- Tocar el aviso: cuánto hay guardado.
function Guardada.tocar(p, z)
    p:pulsar(z)
    local g = Guardada.actual
    if not g then return p:notar(Idioma.t("Todavía no se guardó la Lectura: empieza sola cuando hay wifi.")) end
    local mb = Guardada.bytes and (" " .. Idioma.t("Ocupa {n} MB.", { n = math.max(1, math.floor(Guardada.bytes / 1048576 + 0.5)) })) or ""
    if g.hechas >= g.total then
        return p:notar((g.anteriores > 0 and Idioma.t("Esta semana está guardada entera y {n} anteriores sin los textos completos.", { n = g.anteriores }) or Idioma.t("Esta semana está guardada entera.")) .. mb, 6)
    end
    p:notar(Idioma.t("Guardadas {n} de {total} (páginas y fotos de esta semana). Sigue sola con wifi y para cuando tocas algo.", { n = g.hechas, total = g.total }), 6)
end

return Guardada
FIN_TABLERO_KOREADER
    cat > "$NUEVO/tablero_ajustes.lua" <<'FIN_TABLERO_KOREADER'
--[[
Tablero Spacio · Ajustes (Spacio AM, 29-nov-2026, Ronda 7 · Sistema).
Juan: «poder volver a la pantalla del Kindle de forma fácil: en el menú de la izquierda del tablero, al final, una opción
Ajustes con la opción de salir de KOReader a la pantalla del Kindle».
La última opción del menú de la izquierda (Comun.MENU; en el Hub, KT_MENU_). Dibujada aquí, en el Kindle (sin red), con
los pinceles y el menú de Libros (fondo oscuro, Ajustes marcado). Una fila por ajuste, con textos simples:
· Ir al Kindle: cierra KOReader y deja la pantalla normal del Kindle (pregunta antes). KOReader vuelve a abrirse solo al
  conectar el cargador o al prender, como siempre (tablero.sh).
· Abrir KOReader al prender y al cargar · Pantalla de descanso de Spacio · Bajar el brillo poco a poco · Al conectar la
  computadora, pasar al modo USB: Sí / No (el elegido, lleno).
· Buscar actualización (versión N) · Explorador de archivos de KOReader (para casos raros).
Abajo, la versión. Cada botón se toca con 90 px o más de ancho (Libros A: L.toque).
#1170 T2: «Spacio» sale de la marca del perfil (Comun.marca: en un Kindle de familia no se dice).
#1170 T4: en un Kindle de familia (sin marca), la primera fila es «Configurar desde el celular»: abre la vista
«configurar» del Hub (un QR que lleva al celular a elegir sus temas, sus fuentes y sus libros).
--]]

local Blitbuffer = require("ffi/blitbuffer")
local ButtonDialog = require("ui/widget/buttondialog")
local ConfirmBox = require("ui/widget/confirmbox")
local Font = require("ui/font")
local UIManager = require("ui/uimanager")
local Comun = require("tablero_comun")
local Libros = require("tablero_libros")
local Idioma = require("tablero_idioma")

local FONDO, LINEA = Blitbuffer.COLOR_GRAY_1, Blitbuffer.COLOR_GRAY_4
local SUAVE, BLANCO = Blitbuffer.COLOR_GRAY_B, Blitbuffer.COLOR_WHITE

local Ajustes = Libros:extend{
    name = "tablero_ajustes",
    menu_sel = "ajustes",
}

--- Las filas, en orden. tipo «si_no»: valor() y poner(si); tipo «boton»: boton (texto) y accion().
function Ajustes:filas()
    local app = self.app
    local marca = Comun.marca()
    local filas = {
        { titulo = Idioma.t("Ir al Kindle"), sub = Idioma.t("Cierra KOReader y deja la pantalla normal del Kindle. Vuelve solo al conectar el cargador o al prender."),
          boton = Idioma.t("Ir al Kindle"), lleno = true, accion = function() self:preguntarKindle() end },
        { titulo = Idioma.t("Abrir KOReader al prender y al cargar"), sub = Idioma.t("Si dices No, el Kindle se queda con su pantalla de siempre."),
          valor = function() return Comun.autoActivo() end, poner = function(si) app:ponerAuto(si) end },
        { titulo = marca ~= "" and Idioma.t("Pantalla de descanso de {marca}", { marca = marca }) or Idioma.t("Pantalla de descanso del tablero"),
          sub = marca ~= "" and Idioma.t("Al dormirse, la hora y la fecha de {marca}.", { marca = marca }) or Idioma.t("Al dormirse, la hora y la fecha."),
          valor = function() return Comun.descansoActivo() end, poner = function(si) Comun.descansoPoner(si) end },
        { titulo = Idioma.t("Bajar el brillo poco a poco"), sub = Idioma.t("A los 10 min sin tocar baja un poco cada 5 min. Un toque lo devuelve."),
          valor = function() return require("tablero_brillo").encendido() end, poner = function(si) require("tablero_brillo").poner(si) end },
        { titulo = Idioma.t("Al conectar la computadora, pasar al modo USB"), sub = Idioma.t("Cierra el tablero para pasar archivos; al desconectar, vuelve solo."),
          valor = function() return require("tablero_sistema").usbActivo() end, poner = function(si) require("tablero_sistema").usbPoner(si) end },
        { titulo = Idioma.t("Buscar actualización"), sub = Idioma.t("Ahora tienes la versión {n}.", { n = app:version() }),
          boton = Idioma.t("Buscar"), accion = function() app:buscarActualizacion() end },
        { titulo = Idioma.t("Explorador de archivos de KOReader"), sub = Idioma.t("Para casos raros: abrir un archivo que no está en Libros."),
          boton = Idioma.t("Abrir"), accion = function() app:explorador() end },
    }
    -- 9-dic-2026 (Juan: «se debe poder cambiar en la configuración del tablero»): el idioma, arriba de todo y con el
    -- nombre en los dos idiomas para encontrarlo aunque no se lea el otro. Cambia el Hub, el Kindle y KOReader.
    table.insert(filas, 1, { titulo = Idioma.t("Idioma · Language"), sub = Idioma.t("El idioma del tablero, de sus pantallas y de los menús de KOReader."),
        opciones = { { "Español", "es" }, { "English", "en" } }, elegida = function() return Idioma.actual() end,
        elegir = function(i) self:cambiarIdioma(i) end })
    if marca == "" then   -- #1170 T4: un Kindle de familia se configura desde el celular
        table.insert(filas, 1, { titulo = Idioma.t("Configurar desde el celular"), sub = Idioma.t("Un código para el celular: tus temas y tus fuentes de Lectura, y tus libros."),
            boton = Idioma.t("Ver el código"), lleno = true, accion = function() app:abrirVista("configurar") end })
    end
    return filas
end

function Ajustes:init()
    self.vivo = true
    local Geom = require("ui/geometry")
    local GestureRange = require("ui/gesturerange")
    local Screen = require("device").screen
    self.dimen = Geom:new{ x = 0, y = 0, w = Screen:getWidth(), h = Screen:getHeight() }
    self.ges_events = {
        Toque = { GestureRange:new{ ges = "tap", range = function() return self.dimen end } },
        Mantener = { GestureRange:new{ ges = "hold", range = function() return self.dimen end } },
    }
    self.widgets, self.piezas, self.botones, self.pedidas = {}, {}, {}, {}
    self:medir()
    self.f.ajuste = Font:getFace("tfont", 15)
    self.f.sub = Font:getFace("cfont", 11)
    self:armar()
end

function Ajustes:ir() self:armar(); UIManager:setDirty(self, "full") end
function Ajustes:irA() end
function Ajustes:pedirPortadas() end

function Ajustes:armar()
    self:liberar()
    local L = self.L
    self:rect(0, 0, L.W, L.H, FONDO)
    local x0, x1 = L.X0, L.X1
    local y = math.floor(L.m * 0.9)
    self:poner(self:texto(Idioma.t("AJUSTES"), self.f.ojo, SUAVE), x0, y)
    local pie = math.floor(L.H * 0.05)
    local filas = self:filas()
    local top = y + math.floor(L.H * 0.045)
    local fh = math.floor((L.H - top - pie) / #filas)
    local bw = math.max(L.toque, math.floor((x1 - x0) * 0.11))        -- Sí, No y los botones
    local bh = math.max(40, math.min(fh - 16, math.floor(L.H * 0.075)))
    local texto_w = x1 - x0 - 2 * bw - 3 * L.g
    for i, f in ipairs(filas) do
        local fy = top + (i - 1) * fh
        if i > 1 then self:rect(x0, fy, x1 - x0, 1, LINEA) end
        local ty = fy + math.floor((fh - bh) / 2)
        local s = self:poner(self:texto(f.titulo, self.f.ajuste, BLANCO, texto_w), x0, fy + math.floor(fh * 0.14))
        self:poner(self:parrafo(f.sub, self.f.sub, texto_w, 2, FONDO, SUAVE), x0, fy + math.floor(fh * 0.14) + s.h + 2)
        if f.opciones then   -- dos opciones con su nombre (Idioma: Español / English)
            local e = f.elegida()
            for k, op in ipairs(f.opciones) do
                self:botonTexto(x1 - (3 - k) * bw - (2 - k) * L.g, ty, bw, bh, op[1], e == op[2], function() f.elegir(op[2]) end)
            end
        elseif f.valor then
            local si = f.valor() and true or false
            self:botonTexto(x1 - 2 * bw - L.g, ty, bw, bh, Idioma.t("Sí"), si, function() self:cambiar(f, true) end)
            self:botonTexto(x1 - bw, ty, bw, bh, Idioma.t("No"), not si, function() self:cambiar(f, false) end)
        else
            local w = 2 * bw + L.g
            self:botonTexto(x1 - w, ty, w, bh, f.boton, f.lleno, f.accion)
        end
    end
    self:poner(self:texto(Idioma.t("{titulo} · versión {n}", { titulo = Comun.titulo(), n = self.app:version() }), self.f.pct, SUAVE), x0, L.H - pie + math.floor(pie * 0.25))
    self:armarMenu()
end

function Ajustes:cambiar(f, si)
    if (f.valor() and true or false) ~= si then f.poner(si) end
    if self.vivo then self:armar(); UIManager:setDirty(self, "full") end
end

--- Idioma · Language: lo cambia el Hub, el Kindle y KOReader (tablero_idioma.lua); KOReader se reabre solo.
function Ajustes:cambiarIdioma(i)
    if i == Idioma.actual() then return end
    local InfoMessage = require("ui/widget/infomessage")
    UIManager:show(InfoMessage:new{ text = Idioma.t("Un momento…"), timeout = 2 })
    Idioma.cambiar(i, function(ok, texto)
        if texto then UIManager:show(InfoMessage:new{ text = texto, timeout = ok and 2 or 6 }) end
        if self.vivo then self:armar(); UIManager:setDirty(self, "full") end
    end)
end

function Ajustes:preguntarKindle()
    UIManager:show(ConfirmBox:new{
        text = Idioma.t("¿Ir a la pantalla del Kindle?\n\nKOReader se cierra (el libro queda guardado). Vuelve solo al conectar el cargador o al prender el Kindle."),
        ok_text = Idioma.t("Ir al Kindle"),
        cancel_text = Idioma.t("Seguir aquí"),
        ok_callback = function() self.app:irAlKindle() end,
    })
end

function Ajustes:onMantener()
    local d
    d = ButtonDialog:new{
        title = Idioma.t("Ajustes"),
        buttons = {
            { { text = Idioma.t("Volver al tablero"), callback = function() UIManager:close(d); self.app:abrirTablero() end } },
            { { text = Idioma.t("Seguir aquí"), callback = function() UIManager:close(d) end } },
        },
    }
    UIManager:show(d)
    return true
end

function Ajustes:onDeslizar() return true end

return Ajustes
FIN_TABLERO_KOREADER
    cat > "$NUEVO/tablero_brillo.lua" <<'FIN_TABLERO_KOREADER'
--[[
Tablero Spacio · el brillo que baja poco a poco (Spacio AM, 29-nov-2026, Ronda 7 · Sistema).
Juan: «ya sea que esté conectado o no, que permanezca la rotación de tablero y arte, pero que después de cierta cantidad
de tiempo la pantalla baje cada vez más su brillo, de forma muy gradual: cada 5 minutos bajar un poco hasta llegar al
mínimo».
· Mientras se ve el tablero, el Arte o cualquier pantalla del tablero (no mientras se lee un libro): tras EMPIEZA sin
  tocar la pantalla, la luz frontal baja PASO niveles cada CADA, hasta MINIMO (nunca se apaga).
· Cualquier toque devuelve el brillo que había antes y empieza a contar otra vez. Con cargador y sin cargador igual.
· Al salir del tablero (abrir un libro, Salir a KOReader, Ir al Kindle) y al dormirse, el brillo vuelve al de antes, así
  KOReader nunca guarda el brillo bajado como el de siempre.
· Si Juan cambia el brillo a mano mientras está bajado, se respeta el suyo (no se «devuelve» nada).
· Se apaga en Ajustes («Bajar el brillo poco a poco: Sí/No»; Sí de fábrica).
La luz: Device:getPowerDevice() (frontlightIntensity, setIntensity, isFrontlightOn; en el Paperwhite 2 de 0 a 24).
-- PROBAR EN EL KINDLE: que setIntensity baje la luz real de a un nivel y que al tocar vuelva la de antes.
--]]

local Brillo = {}

Brillo.EMPIEZA = 10 * 60   -- segundos sin tocar antes del primer paso
Brillo.CADA = 5 * 60       -- segundos entre un paso y el siguiente
Brillo.PASO = 1            -- niveles que baja cada vez
Brillo.MINIMO = 1          -- el más bajo (0 sería apagar la luz)

local estado = { base = nil, puesto = nil, activo = false }
local tarea

local function luz()
    local ok, Device = pcall(require, "device")
    if not ok or not Device then return nil end
    if Device.hasFrontlight and not Device:hasFrontlight() then return nil end
    local p = Device.getPowerDevice and Device:getPowerDevice() or Device.powerd
    if not p or not p.frontlightIntensity or not p.setIntensity then return nil end
    return p
end

function Brillo.encendido() return G_reader_settings:nilOrTrue("tablero_spacio_brillo") end

--- Lo de ahora (para las pruebas y Ajustes): { base, puesto, activo }.
function Brillo.estado() return { base = estado.base, puesto = estado.puesto, activo = estado.activo } end

local function programar(seg)
    local UIManager = require("ui/uimanager")
    if tarea then UIManager:unschedule(tarea) end
    tarea = function() Brillo.paso() end
    UIManager:scheduleIn(seg, tarea)
end

local function desprogramar()
    if tarea then require("ui/uimanager"):unschedule(tarea) end
    tarea = nil
end

function Brillo.poner(si)
    G_reader_settings:saveSetting("tablero_spacio_brillo", si and true or false)
    if not si then desprogramar(); Brillo.devolver() end
    if si and estado.activo then Brillo.toque() end
end

--- Un paso: baja la luz un poco (si está prendida y arriba del mínimo) y programa el siguiente.
function Brillo.paso()
    if not estado.activo or not Brillo.encendido() then return end
    local p = luz()
    if not p then return end
    if p.isFrontlightOn and not p:isFrontlightOn() then return programar(Brillo.CADA) end   -- la luz apagada: nada que bajar
    local ahora = tonumber(p:frontlightIntensity()) or 0
    -- Juan la cambió a mano mientras estaba bajada: la suya es la nueva «de antes».
    if estado.puesto and ahora ~= estado.puesto then estado.base = nil end
    if ahora <= Brillo.MINIMO then estado.puesto = estado.base and ahora or nil; return end   -- ya en el mínimo: se queda
    if not estado.base then estado.base = ahora end
    local nuevo = math.max(Brillo.MINIMO, ahora - Brillo.PASO)
    p:setIntensity(nuevo)
    estado.puesto = nuevo
    programar(Brillo.CADA)
end

--- Devuelve el brillo de antes (si se bajó y Juan no lo cambió a mano).
function Brillo.devolver()
    local p = luz()
    if p and estado.base and estado.puesto then
        local ahora = tonumber(p:frontlightIntensity()) or 0
        if ahora == estado.puesto and ahora ~= estado.base then p:setIntensity(estado.base) end
    end
    estado.base, estado.puesto = nil, nil
end

--- Se ve una pantalla del tablero: empieza a contar.
function Brillo.empezar()
    estado.activo = true
    Brillo.toque()
end

--- Alguien tocó la pantalla: vuelve el brillo de antes y se cuenta otra vez desde cero.
function Brillo.toque()
    Brillo.devolver()
    if estado.activo and Brillo.encendido() then programar(Brillo.EMPIEZA) else desprogramar() end
end

--- Se deja el tablero (un libro, KOReader, el Kindle) o el Kindle se duerme: el brillo de antes y no se cuenta más.
function Brillo.parar()
    estado.activo = false
    desprogramar()
    Brillo.devolver()
end

--- Que cada toque de un widget del tablero cuente (onGesture en KOReader; en las pruebas, los toques directos).
function Brillo.vigilar(w)
    if not w or w._brillo_vigilado then return w end
    w._brillo_vigilado = true
    local nombres = w.onGesture and { "onGesture" } or { "onToque", "onMantener", "onDeslizar" }
    for _, n in ipairs(nombres) do
        local f = w[n]
        if f then w[n] = function(self, ...) Brillo.toque(); return f(self, ...) end end
    end
    return w
end

return Brillo
FIN_TABLERO_KOREADER
    cat > "$NUEVO/tablero_sistema.lua" <<'FIN_TABLERO_KOREADER'
--[[
Tablero Spacio · el sistema (Spacio AM, 29-nov-2026, Ronda 7). Tres pedidos de Juan tras probar la versión 3:
1. «Al terminar de leer, que regrese automáticamente al tablero, o fácil.»
   · Al cerrar un libro (fin del libro, el icono de carpeta, «Cerrar», el menú) KOReader arma otra vez su explorador de
     archivos (ReaderUI:onHome → showFileManager → FileManager nuevo → este complemento se inicia ahí): main.lua abre
     el tablero (o Libros, si el libro se abrió desde Libros). Nunca se queda en el explorador, salvo que Juan lo pida
     en Ajustes («Explorador de archivos de KOReader»).
   · Mientras se lee: «← Tablero» es lo primero del menú del lector (la primera pestaña y la del ☰; se pone en el orden
     de ui/elements/reader_menu_order antes de que el menú se arme) y tocar la esquina de arriba a la izquierda (la zona
     de KOReader «tap_top_left_corner», que de fábrica marca hojear páginas) cierra el libro y vuelve al tablero. La
     zona se registra con «overrides» como lo hace el complemento de gestos de KOReader: gana solo en esa esquina y no
     cambia los toques de pasar página.
   · La casita de KOReader (el botón Inicio del explorador, FileManager:onHome) también lleva al tablero.
2. Ajustes al final del menú de la izquierda (tablero_ajustes.lua): «Ir al Kindle» (irAlKindle) y lo demás.
3. «Cuando está abierto el tablero y conecto a la computadora no lo reconoce.» Por qué: mientras KOReader corre,
   koreader.sh detiene volumd (killall -STOP volumd, para que el Kindle no preste /mnt/us, donde vive KOReader, a la
   computadora) y lo suelta al cerrar (killall -CONT volumd). Lo resuelve el mismo camino que Juan hacía a mano: cerrar
   KOReader. Cómo se sabe que el cable es de una computadora y no un cargador: el vigilante tablero.sh escucha
   com.lab126.hal (lipc-wait-event: usbPlugIn / usbConfigured, que KOReader llama «plugged in to host») y lo anota en
   /var/tmp/tablero-usb (en la memoria: /mnt/us se presta a la computadora); además se mira el estado del USB del Kindle
   (/sys/class/udc/*/state = «configured» solo cuando una computadora lo reconoció). Un cargador no hace ninguna de las
   dos cosas. Entonces el complemento guarda el libro abierto, cierra KOReader limpio y deja la marca
   /var/tmp/tablero-usb-cerro; el Kindle pasa a su modo USB y, al desconectar, tablero.sh abre otra vez el tablero.
   Conectar el cargador NO cierra nada. Se apaga en Ajustes («Al conectar la computadora, pasar al modo USB»).
Lo marcado «-- PROBAR EN EL KINDLE» no se pudo confirmar sin el aparato.
--]]

local Sistema = {}

-- En la memoria del Kindle (/var/tmp es tmpfs): sigue ahí mientras /mnt/us está prestado a la computadora.
Sistema.USB_ESTADO = "/var/tmp/tablero-usb"        -- «pc <segundos> <señal>»: lo escribe tablero.sh (usb_oir)
Sistema.USB_CERRO = "/var/tmp/tablero-usb-cerro"   -- KOReader se cerró por la computadora: al desconectar, se abre otra vez
Sistema.UDC = "/sys/class/udc"                     -- el USB del Kindle (el kernel; en el Paperwhite 2 puede no estar)
Sistema.MIRAR_SEG = 10                             -- cada cuánto se mira si llegó una computadora
Sistema.RAPIDO_SEG = 1.5                           -- tras conectar un cable, se mira así de seguido…
Sistema.RAPIDO_POR = 30                            -- …durante estos segundos (la computadora tarda en reconocerlo)
Sistema.AVISO_SEG = 3                              -- lo que se ve el aviso antes de cerrar

local function leer(ruta)
    local f = io.open(ruta, "rb")
    if not f then return nil end
    local t = f:read("*a"); f:close()
    return t
end

local function escribir(ruta, texto)
    local f = io.open(ruta, "wb")
    if not f then return false end
    f:write(texto); f:close()
    return true
end

-- ── 3 · Computadora o cargador ──

--- El USB del Kindle reconocido por una computadora (algún /sys/class/udc/*/state dice «configured»).
function Sistema.udcConfigurado()
    local ok, lfs = pcall(require, "libs/libkoreader-lfs")
    if not ok or not lfs or lfs.attributes(Sistema.UDC, "mode") ~= "directory" then return false end
    -- lfs.dir devuelve el iterador y la carpeta: el iterador sin la carpeta tumba KOReader (Juan, 9-dic-2026).
    local okd, iter, carpeta = pcall(lfs.dir, Sistema.UDC)
    if not okd then return false end
    for n in iter, carpeta do
        if n ~= "." and n ~= ".." then
            local s = leer(Sistema.UDC .. "/" .. n .. "/state")
            if s and s:lower():match("^%s*configured") then return true end
        end
    end
    return false
end

--- Lo que dice que hay una computadora (texto distinto por cada conexión), o nil si no hay ninguna (o es un cargador).
function Sistema.usbFirma()
    local m = leer(Sistema.USB_ESTADO)
    if m and m:match("^pc ") then return (m:gsub("%s+$", "")) end
    if Sistema.udcConfigurado() then return "udc" end
    return nil
end

function Sistema.usbActivo() return G_reader_settings:nilOrTrue("tablero_spacio_usb") end
function Sistema.usbPoner(si) G_reader_settings:saveSetting("tablero_spacio_usb", si and true or false) end

local vigilando = false
local base        -- la firma que ya estaba al abrir KOReader (no cuenta: solo una conexión NUEVA cierra KOReader)
local rapido_hasta = 0
local cerrando = false

--- Una vez por KOReader: empieza a mirar si llega una computadora.
function Sistema.vigilarUsb(app)
    if vigilando then return end
    vigilando = true
    base = Sistema.usbFirma()
    local UIManager = require("ui/uimanager")
    local mirar
    mirar = function()
        if Sistema.revisarUsb(app) then return end
        UIManager:scheduleIn(os.time() < rapido_hasta and Sistema.RAPIDO_SEG or Sistema.MIRAR_SEG, mirar)
    end
    Sistema.mirar = mirar
    UIManager:scheduleIn(Sistema.MIRAR_SEG, mirar)
end

--- Llegó «Charging» (cualquier cable, también el cargador): unos segundos se mira más seguido.
function Sistema.alConectar()
    rapido_hasta = os.time() + Sistema.RAPIDO_POR
    if vigilando and Sistema.mirar then
        local UIManager = require("ui/uimanager")
        UIManager:unschedule(Sistema.mirar)
        UIManager:scheduleIn(Sistema.RAPIDO_SEG, Sistema.mirar)
    end
end

--- ¿Llegó una computadora nueva? Entonces avisa y cierra KOReader (devuelve true: no se mira más).
function Sistema.revisarUsb(app)
    if cerrando then return true end
    local f = Sistema.usbFirma()
    local nueva = f ~= nil and f ~= base
    base = f
    if not nueva or not Sistema.usbActivo() then return false end
    cerrando = true
    local UIManager = require("ui/uimanager")
    local InfoMessage = require("ui/widget/infomessage")
    local Idioma = require("tablero_idioma")
    UIManager:show(InfoMessage:new{ text = Idioma.t("Conectaste la computadora: guardo lo que leías y cierro el tablero para que el Kindle abra su modo USB. Al desconectar el cable, el tablero vuelve solo."), timeout = Sistema.AVISO_SEG })
    UIManager:scheduleIn(Sistema.AVISO_SEG, function() Sistema.irAlKindle(app, true) end)
    return true
end

-- ── 2 · Ir al Kindle: cerrar KOReader limpio (el libro abierto queda guardado) ──

--- Cierra el tablero, el libro (ReaderUI:onClose guarda dónde ibas) y el explorador, y termina KOReader: koreader.sh
--- suelta volumd y deja la pantalla normal del Kindle. por_usb: deja la marca para que tablero.sh lo abra al desconectar.
--- -- PROBAR EN EL KINDLE: que tras UIManager:quit() koreader.sh deje la pantalla de inicio del Kindle y su modo USB.
function Sistema.irAlKindle(app, por_usb)
    if por_usb then escribir(Sistema.USB_CERRO, tostring(os.time()) .. "\n") else os.remove(Sistema.USB_CERRO) end
    require("tablero_brillo").parar()
    if app and app.salir then app:salir() end
    local UIManager = require("ui/uimanager")
    UIManager:nextTick(function()
        local ReaderUI = require("apps/reader/readerui")
        local FileManager = require("apps/filemanager/filemanager")
        if ReaderUI.instance then pcall(function() ReaderUI.instance:onClose() end) end
        if FileManager.instance then pcall(function() FileManager.instance:onClose() end) end
        UIManager:quit()
    end)
end

-- ── 1 · Volver al tablero desde el lector ──

--- Pone «clave» primera en la pestaña «pestana» del orden del menú (ui/elements/reader_menu_order o
--- filemanager_menu_order). El módulo queda en memoria (require), así que se hace una vez y vale para cada libro.
function Sistema.primeroEnMenu(modulo, pestana, clave)
    local ok, orden = pcall(require, modulo)
    if not ok or type(orden) ~= "table" or type(orden[pestana]) ~= "table" then return false end
    for _, k in ipairs(orden[pestana]) do if k == clave then return true end end
    table.insert(orden[pestana], 1, clave)
    return true
end

function Sistema.esquinaActiva() return G_reader_settings:nilOrTrue("tablero_spacio_esquina") end

--- La esquina de arriba a la izquierda del lector vuelve al tablero (zona de toque con «overrides», como gestures.koplugin
--- registra tap_top_left_corner). -- PROBAR EN EL KINDLE: que gane a hojear páginas y no toque los demás toques.
function Sistema.esquina(ui, alTocar)
    if not ui or not ui.registerTouchZones or not Sistema.esquinaActiva() then return false end
    local z = { x = 0, y = 0, w = 1 / 8, h = 1 / 8 }   -- DTAP_ZONE_TOP_LEFT de fábrica en KOReader (defaults.lua)
    ui:registerTouchZones({
        {
            id = "tablero_spacio_esquina",
            ges = "tap",
            screen_zone = { ratio_x = z.x or 0, ratio_y = z.y or 0, ratio_w = z.w, ratio_h = z.h },
            overrides = { "tap_top_left_corner", "readerfooter_tap", "readerconfigmenu_ext_tap", "readerconfigmenu_tap",
                "readermenu_ext_tap", "readermenu_tap", "tap_forward", "tap_backward" },
            handler = function() alTocar(); return true end,
        },
    })
    return true
end

--- La casita del explorador de KOReader (FileManager:onHome, también la tecla Home) abre el tablero.
function Sistema.casita(fm, alTocar)
    if not fm or fm._tablero_casita then return false end
    fm._tablero_casita = true
    fm.onHome = function() alTocar(); return true end
    return true
end

return Sistema
FIN_TABLERO_KOREADER
    cat > "$NUEVO/tablero_estado.lua" <<'FIN_TABLERO_KOREADER'
--[[
Tablero Spacio · batería y wifi en el Inicio (Ronda 8, Juan 30-nov-2026: «en la pantalla de inicio también me gustaría
agregar en pequeño en alguna esquina el porcentaje de batería del Kindle y si está conectado al wifi. También que permita
hacer click en el wifi para conectarse a alguna red o abrir las opciones»).
· Dónde: arriba a la derecha de la banda oscura de la hora, en la línea de GUATEMALA. El Hub deja dos zonas en el Inicio
  (ktInicioHora_ de apps-script/kindletablero.js): «estado» (152 × 34 de diseño; solo se pinta) y «wifi» (124 × 90, se
  toca). El Hub dibuja ahí un respaldo con X-Kindle-Bateria; el Kindle lo tapa con el gris de la banda y pinta lo de ESE
  momento, con la misma geometría: de derecha a izquierda, el wifi (abanico lleno = conectado; oscuro y tachado = sin
  red), la pila con su parte llena, «82 %» y un rayito si está enchufado (Comun.enchufado: cargando o lleno con el cable).
· Se lee con lo que trae KOReader: Device.powerd (getCapacity, que ya guarda el valor 60 s), Comun.enchufado() y NetworkMgr
  (isWifiOn, isConnected; en Kindle: sysfsWifiOn e ifHasAnAddress). Nada va a internet.
· Tocar el wifi abre un menú en español con lo que KOReader sí tiene en Kindle (frontend/ui/network/manager.lua y
  frontend/device/kindle/device.lua): NetworkMgr:toggleWifiOn(listo, lista, true) enciende el wifi y se conecta a una
  red guardada; con «lista» muestra además la lista de redes (NetworkSetting, la misma del menú de KOReader al mantener
  el dedo en «Wi-Fi connection»); toggleWifiOff(listo, true) lo apaga. No existe NetworkMgr:showNetworkMenu.
Lo marcado «-- PROBAR EN EL KINDLE» no se pudo confirmar leyendo el código de KOReader.
--]]

local Blitbuffer = require("ffi/blitbuffer")
local Comun = require("tablero_comun")
local Idioma = require("tablero_idioma")
local Device = require("device")
local Font = require("ui/font")
local TextWidget = require("ui/widget/textwidget")
local UIManager = require("ui/uimanager")

local Estado = {}

Estado.ALTO = 34                       -- la zona «estado» del Hub mide 152 × 34 de diseño (KT_INICIO_.estado)
Estado.CADA = 60                       -- segundos: se revisa si cambió como mucho cada minuto
Estado.ANILLOS = { { 0, 0.3 }, { 0.46, 0.64 }, { 0.8, 1 } }   -- los del wifi (KT_WIFI_ANILLOS_ del Hub)
local BANDA = Blitbuffer.COLOR_GRAY_2  -- el gris de la banda de la hora (34)
local CLARO = Blitbuffer.COLOR_GRAY_B or Blitbuffer.COLOR_LIGHT_GRAY   -- gris claro (187), como «GUATEMALA»
local OSCURO = Blitbuffer.COLOR_GRAY_5  -- el wifi sin red (85)

local function red()
    local ok, NM = pcall(require, "ui/network/manager")
    if ok and type(NM) == "table" then return NM end
end

--- { bateria = 0..100 o nil, enchufado, wifi (encendido), conectado } en este momento.
function Estado.leer()
    local e = { enchufado = false, wifi = false, conectado = false }
    local okp, pd = pcall(function() return Device.powerd or Device:getPowerDevice() end)
    if okp and pd then
        local ok1, cap = pcall(function() return pd:getCapacity() end)
        if ok1 and tonumber(cap) then e.bateria = math.max(0, math.min(100, math.floor(tonumber(cap) + 0.5))) end
        e.enchufado = Comun.enchufado()   -- cargando o lleno con el cable puesto: el rayito
    end
    local NM = red()
    if NM then
        local ok3, on = pcall(function() return NM:isWifiOn() end)
        e.wifi = ok3 and on and true or false
        if e.wifi then
            local ok4, con = pcall(function() return NM:isConnected() end)
            e.conectado = ok4 and con and true or false
        end
    end
    return e
end

--- Lo que se ve (para repintar solo si cambió).
function Estado.firma(e)
    if not e then return "" end
    return tostring(e.bateria) .. (e.enchufado and "c" or "") .. (e.conectado and "W" or e.wifi and "w" or "-")
end

-- ── Dibujar con rectángulos de 1 px de alto (Blitbuffer no tiene polígonos): las mismas figuras que el Hub ──

--- Un polígono relleno (puntos x1, y1, x2, y2, …), renglón por renglón (par-impar).
function Estado.poligono(bb, pts, color)
    local n = math.floor(#pts / 2)
    if n < 3 then return end
    local y0, y1 = math.huge, -math.huge
    for i = 2, #pts, 2 do y0 = math.min(y0, pts[i]); y1 = math.max(y1, pts[i]) end
    for y = math.floor(y0), math.ceil(y1) - 1 do
        local yc, xs = y + 0.5, {}
        for i = 1, n do
            local j = i % n + 1
            local xa, ya, xb, yb = pts[2 * i - 1], pts[2 * i], pts[2 * j - 1], pts[2 * j]
            if (ya <= yc and yb > yc) or (yb <= yc and ya > yc) then xs[#xs + 1] = xa + (yc - ya) * (xb - xa) / (yb - ya) end
        end
        table.sort(xs)
        for k = 1, #xs - 1, 2 do
            local a, b = math.floor(xs[k] + 0.5), math.floor(xs[k + 1] + 0.5)
            if b > a then bb:paintRect(a, y, b - a, 1, color) end
        end
    end
end

--- Un arco de (cx, cy) con radio r, de a0 a a1 (radianes; y hacia abajo), agregado a pts (como kpArco_ del Hub).
local function arco(pts, cx, cy, r, a0, a1)
    local n = math.max(3, math.ceil(math.abs(a1 - a0) * r / 3))
    for i = 0, n do
        local a = a0 + (a1 - a0) * i / n
        pts[#pts + 1] = cx + math.cos(a) * r; pts[#pts + 1] = cy + math.sin(a) * r
    end
end

--- Una raya gruesa de (xa, ya) a (xb, yb).
local function raya(bb, xa, ya, xb, yb, g, color)
    local dx, dy = xb - xa, yb - ya
    local l = math.sqrt(dx * dx + dy * dy)
    if l == 0 then return end
    local nx, ny = -dy / l * g / 2, dx / l * g / 2
    Estado.poligono(bb, { xa + nx, ya + ny, xb + nx, yb + ny, xb - nx, yb - ny, xa - nx, ya - ny }, color)
end

--- El wifi: tres anillos en abanico hacia arriba desde (cx, cy), radio r. Sin red: oscuro y tachado.
function Estado.wifi(bb, cx, cy, r, conectado)
    local a0, a1 = -3 * math.pi / 4, -math.pi / 4
    for _, b in ipairs(Estado.ANILLOS) do
        local pts = {}
        if b[1] == 0 then pts[1], pts[2] = cx, cy; arco(pts, cx, cy, r * b[2], a0, a1)
        else arco(pts, cx, cy, r * b[2], a0, a1); arco(pts, cx, cy, r * b[1], a1, a0) end
        Estado.poligono(bb, pts, conectado and CLARO or OSCURO)
    end
    if not conectado then
        local xa, ya, xb, yb = cx - r * 0.75, cy - r * 1.05, cx + r * 0.75, cy + r * 0.05
        raya(bb, xa, ya, xb, yb, r * 0.32, BANDA)
        raya(bb, xa, ya, xb, yb, r * 0.15, CLARO)
    end
end

--- Pinta el estado sobre r (la zona «estado» en la pantalla), como ktInicioEstado_ del Hub.
function Estado.pintar(bb, r, e)
    if not r or not e then return end
    local s = r.h / Estado.ALTO
    local function px(v) return math.floor(v * s + 0.5) end
    bb:paintRect(r.x, r.y, r.w, r.h, BANDA)   -- tapa el respaldo del Hub
    local x1, cy = r.x + r.w, r.y + r.h / 2
    local wx = x1 - 22 * s
    Estado.wifi(bb, wx, cy + 7 * s, 14 * s, e.conectado)
    if not e.bateria then return end
    local bx1 = wx - 24 * s
    local bx0 = bx1 - 29 * s
    -- La pila: el borde, la punta y lo lleno.
    bb:paintBorder(math.floor(bx0), math.floor(cy - 7 * s), px(26), px(14), math.max(1, px(2)), CLARO, px(3))
    bb:paintRect(math.floor(bx1 - 3 * s), math.floor(cy - 3 * s), px(3), px(6), CLARO)
    if e.bateria > 0 then bb:paintRect(math.floor(bx0 + 4 * s), math.floor(cy - 3 * s), math.max(1, px(math.max(2, 18 * e.bateria / 100))), px(6), CLARO) end
    -- «82 %» a la izquierda de la pila y, enchufado, el rayito.
    local t = TextWidget:new{ text = e.bateria .. " %", face = Font:getFace("cfont", 12), fgcolor = CLARO, bold = true }   -- PROBAR EN EL KINDLE: el tamaño (el Hub usa 15)
    local ts = t:getSize()
    local tx = math.floor(bx0 - 8 * s) - ts.w
    t:paintTo(bb, tx, math.floor(cy - ts.h / 2))
    t:free()
    if e.enchufado then
        local x, y, w, h = tx - 15 * s, cy - 7 * s, 9 * s, 14 * s
        local q = { 0.62, 0, 0.04, 0.58, 0.44, 0.58, 0.3, 1, 0.96, 0.4, 0.56, 0.4, 0.78, 0 }
        local pts = {}
        for i = 1, #q, 2 do pts[#pts + 1] = x + q[i] * w; pts[#pts + 1] = y + q[i + 1] * h end
        Estado.poligono(bb, pts, CLARO)
    end
end

-- ── Tocar el wifi: un menú en español con lo que KOReader tiene en Kindle ──

local function aviso(texto)
    local InfoMessage = require("ui/widget/infomessage")
    UIManager:show(InfoMessage:new{ text = texto, timeout = 3 })
end

--- Enciende el wifi y se conecta a una red guardada; con «lista», muestra además las redes para elegir otra.
function Estado.encender(NM, listo, lista)
    if NM.toggleWifiOn then return NM:toggleWifiOn(listo, lista, true) end   -- (callback, long_press, interactive)
    if NM.turnOnWifi then return NM:turnOnWifi(listo, true) end
    error("sin toggleWifiOn")
end
function Estado.apagar(NM, listo)
    if NM.toggleWifiOff then return NM:toggleWifiOff(listo, true) end
    if NM.turnOffWifi then return NM:turnOffWifi(listo) end
    error("sin toggleWifiOff")
end

--- El menú del wifi. alCambiar() corre al terminar (y otra vez cuando KOReader confirma la conexión).
function Estado.menuWifi(alCambiar)
    local NM = red()
    if not NM then return aviso(Idioma.t("Este KOReader no deja manejar el wifi desde aquí: usa el menú de KOReader (Red).")) end
    local ButtonDialog = require("ui/widget/buttondialog")
    local e = Estado.leer()
    local listo = function() if alCambiar then alCambiar() end end
    local dialogo
    local function hacer(f)
        return function()
            UIManager:close(dialogo)
            -- En el siguiente instante: que el menú se cierre en pantalla antes de que KOReader busque redes.
            UIManager:nextTick(function()
                local ok = pcall(f, NM, listo)
                if not ok then aviso(Idioma.t("No se pudo: prueba desde el menú de KOReader (Red → Wi-Fi).")) end
                listo()
            end)
        end
    end
    local encender = function(NM2, l) return Estado.encender(NM2, l, false) end
    local elegir = function(NM2, l) return Estado.encender(NM2, l, true) end
    local titulo, filas
    if e.conectado then
        local okr, nw = pcall(function() return NM:getCurrentNetwork() end)
        local nombre = okr and type(nw) == "table" and type(nw.ssid) == "string" and nw.ssid ~= "" and nw.ssid or nil
        titulo = nombre and Idioma.t("Wifi: conectado a «{red}»", { red = nombre }) or Idioma.t("Wifi: conectado")
        filas = { { { text = Idioma.t("Cambiar de red"), callback = hacer(elegir) } }, { { text = Idioma.t("Apagar wifi"), callback = hacer(Estado.apagar) } } }
    elseif e.wifi then
        titulo = Idioma.t("Wifi encendido, pero sin red")
        filas = { { { text = Idioma.t("Conectar de nuevo"), callback = hacer(encender) } }, { { text = Idioma.t("Elegir una red"), callback = hacer(elegir) } },
            { { text = Idioma.t("Apagar wifi"), callback = hacer(Estado.apagar) } } }
    else
        titulo = Idioma.t("Wifi apagado")
        filas = { { { text = Idioma.t("Encender wifi"), callback = hacer(encender) } }, { { text = Idioma.t("Encender y elegir una red"), callback = hacer(elegir) } } }
    end
    if e.bateria then titulo = titulo .. "\n" .. (e.enchufado and Idioma.t("Batería: {n} %, con el cargador", { n = e.bateria }) or Idioma.t("Batería: {n} %", { n = e.bateria })) end
    filas[#filas + 1] = { { text = Idioma.t("Cerrar"), callback = function() UIManager:close(dialogo) end } }
    dialogo = ButtonDialog:new{ title = titulo, title_align = "center", buttons = filas }   -- PROBAR EN EL KINDLE: un KOReader viejo no muestra «title»
    UIManager:show(dialogo)
    return dialogo
end

return Estado
FIN_TABLERO_KOREADER
    cat > "$NUEVO/tablero_ota.lua" <<'FIN_TABLERO_KOREADER'
--[[
Tablero Spacio · la actualización automática (Spacio AM, 29-nov-2026). Juan: «actualizar los archivos del Kindle sin
necesidad de que yo haga la conexión y mande el archivo… automatizar ese proceso».
Cómo funciona:
· En hub.spacioam.com/kindle/ota/ viven el **aviso de versión** (tablero.txt: la versión, el paquete y el sha256 de cada
  archivo, firmado con RSA-3072 y SHA-256) y el **paquete** (tablero-N.paq: los archivos uno detrás del otro). Los arma
  kindle/ota/empacar.js con la llave PRIVADA, que nunca está en el repo. Aquí solo está la PÚBLICA (Ota.PUBLICA).
· tablero.sh (KUAL) los baja al prender, al conectar el cargador y cada hora (y con «Buscar actualización») y le pide
  a este archivo, en el LuaJIT de KOReader, que revise e instale (Ota.cli). Siempre revisa el código de la versión que
  YA está instalada, nunca el que recién bajó.
· Se instala solo si: la firma es nuestra, la versión es MAYOR que la instalada y que cualquiera ya vista (no se vuelve a
  una vieja), cada archivo tiene su tamaño y su sha256, y cada ruta es una de la lista (el complemento y los archivos de
  KUAL; nunca ../, rutas absolutas, pantalla.conf ni nada más).
· Antes de cambiar nada guarda la versión anterior (cache/ota/respaldo). La versión nueva queda «pendiente» hasta que el
  complemento confirma al abrirse KOReader (Ota.confirmar); si no confirma, tablero.sh vuelve a la anterior (Ota.volver,
  corrido desde el respaldo).
· Dentro de KOReader: confirma la versión, avisa «Tablero actualizado a la versión N», reinicia KOReader cuando tablero.sh
  instaló una versión nueva (sin un libro abierto) y da el botón «Buscar actualización».
Se puede cargar sin KOReader (las pruebas y el LuaJIT de tablero.sh): lo de KOReader se pide al usarlo.
--]]

local Ota = {}

Ota.RAIZ = "/mnt/us"
Ota.PRODUCTO = "tablero-spacio"
-- Decisión 004 (docs/decisiones/004-kindle-ota-firmada.md)
-- La llave PÚBLICA de firma (RSA-3072, e = 65537). La privada vive fuera del repo; la cambia «node kindle/ota/empacar.js --llave-nueva».
Ota.PUBLICA = {
    n = "94bc1ef201d7b5c8840551fbc96c779f8d04c50f8220a08ca83572afb719fbadc6657fff676a3977b00ade76d42af2f16d822ca9898e749ce2911f6e98d91363fe2c272d5d1bcc2cd1b96b17109ee156de2d6f041bb9cbc9fc18ec0d615253e6adbebffb4fb4fb1e16f5f955730c5a03826e4b888ef4ba1d2e660eca372465f728b155a719f24b256326752fd8d66b19b242fed35033401b7e4127982960caee87ddbcce5a9101152044b0c3a300269739f7c2325b6f93238cb6436b027da29ec8c3f3603fbc952f9c306d280d6593ce18bb53a696f04a76058cca98878096ace28319614a7883a9699977c70091e3148e56c5efceabbc97ecf65f864e92b458e777abff1dcadef0e65ee8249827a7003940729f13fb34f6d76f6c408cdfedc7932b7db30276a3983684761681d6ac1c45dc5190d8c7b457ba403355bbd6690a40dfaf960b2a68fe15ff11df121a78b8e836bec264d03fb4ab24eb989f5226f06a8ada68d2734e506eb2b16e24fa8640c34f370234226ab22ffefe9f42f9db0f",
    e = 65537,
}
Ota.MAX_AVISO = 64 * 1024
Ota.MAX_ARCHIVO = 2 * 1024 * 1024
Ota.MAX_PAQUETE = 6 * 1024 * 1024
Ota.MAX_ARCHIVOS = 64
-- Las únicas rutas que un paquete puede escribir (relativas a /mnt/us). Nada de config/ (ahí está la llave) ni cache/.
Ota.RUTAS = {
    "^koreader/plugins/tablero%.koplugin/[a-z_][a-z0-9_]*%.lua$",
    "^extensions/pantalla%-spacio/bin/[a-z][a-z0-9_%-]*%.sh$",
    "^extensions/pantalla%-spacio/menu%.json$",
}
local PLUG_REL = "koreader/plugins/tablero.koplugin/"
-- Sin estos no se instala: el complemento, el que actualiza y el vigilante que busca.
Ota.REQUERIDOS = {
    PLUG_REL .. "_meta.lua", PLUG_REL .. "main.lua", PLUG_REL .. "tablero_ota.lua", PLUG_REL .. "tablero_version.lua",
    "extensions/pantalla-spacio/bin/tablero.sh",
}

-- El idioma del Kindle (tablero_idioma.lua) solo para lo que se ve dentro de KOReader. Este archivo también corre sin
-- KOReader (el LuaJIT de tablero.sh y las pruebas): si tablero_idioma no está o falla, el español de siempre.
local function idioma()
    local ok, I = pcall(require, "tablero_idioma")
    return { t = function(es, vars)
        if ok and type(I) == "table" and I.t then
            local bien, t = pcall(I.t, es, vars)
            if bien and t then return t end
        end
        return (tostring(es):gsub("{(%w+)}", function(k) local v = vars and vars[k]; return v ~= nil and tostring(v) or nil end))
    end }
end

-- ── Operaciones de 32 bits (LuaJIT trae «bit»; en Lua 5.1 sin «bit», a mano con tablas de bytes) ──

local band, bxor, bnot, rshift, ror, suma, norm
local okbit, bit = pcall(require, "bit")
if okbit and type(bit) == "table" and bit.bxor then
    band, bnot, rshift, ror = bit.band, bit.bnot, bit.rshift, bit.ror
    bxor = bit.bxor
    norm = bit.tobit
    suma = function(a, b, c, d, e) return bit.tobit(a + b + (c or 0) + (d or 0) + (e or 0)) end
else
    local floor, X, A = math.floor, {}, {}
    for a = 0, 255 do
        for b = 0, 255 do
            local x, y, r1, r2, m = a, b, 0, 0, 1
            for _ = 1, 8 do
                local p, q = x % 2, y % 2
                if p ~= q then r1 = r1 + m end
                if p == 1 and q == 1 then r2 = r2 + m end
                x, y, m = (x - p) / 2, (y - q) / 2, m * 2
            end
            X[a * 256 + b], A[a * 256 + b] = r1, r2
        end
    end
    local function op(T, a, b)
        local r, m = 0, 1
        for _ = 1, 4 do
            local x, y = a % 256, b % 256
            r = r + T[x * 256 + y] * m
            a, b, m = (a - x) / 256, (b - y) / 256, m * 256
        end
        return r
    end
    band = function(a, b) return op(A, a, b) end
    bxor = function(a, b, c) local r = op(X, a, b); if c then r = op(X, r, c) end; return r end
    bnot = function(a) return 4294967295 - a end
    rshift = function(a, n) return floor(a / 2 ^ n) end
    ror = function(a, n) local lo = a % 2 ^ n; return (a - lo) / 2 ^ n + lo * 2 ^ (32 - n) end
    norm = function(a) return a % 4294967296 end
    suma = function(a, b, c, d, e) return (a + b + (c or 0) + (d or 0) + (e or 0)) % 4294967296 end
end

-- ── SHA-256 ──

local K = {
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
}

--- Los 32 bytes del SHA-256 de un texto.
function Ota.sha256(msg)
    local H = { 0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19 }
    for i = 1, 8 do H[i] = norm(H[i]) end
    local Kn = {}
    for i = 1, 64 do Kn[i] = norm(K[i]) end
    local largo = #msg
    local bits, cola = largo * 8, {}
    for i = 8, 1, -1 do local b = bits % 256; cola[i] = string.char(b); bits = (bits - b) / 256 end
    msg = msg .. "\128" .. string.rep("\0", (55 - largo) % 64) .. table.concat(cola)
    local W, byte = {}, string.byte
    for p = 1, #msg, 64 do
        for i = 0, 15 do
            local a, b, c, d = byte(msg, p + i * 4, p + i * 4 + 3)
            W[i] = norm(a * 16777216 + b * 65536 + c * 256 + d)
        end
        for i = 16, 63 do
            local w15, w2 = W[i - 15], W[i - 2]
            local s0 = bxor(ror(w15, 7), ror(w15, 18), rshift(w15, 3))
            local s1 = bxor(ror(w2, 17), ror(w2, 19), rshift(w2, 10))
            W[i] = suma(W[i - 16], s0, W[i - 7], s1)
        end
        local a, b, c, d, e, f, g, h = H[1], H[2], H[3], H[4], H[5], H[6], H[7], H[8]
        for i = 0, 63 do
            local S1 = bxor(ror(e, 6), ror(e, 11), ror(e, 25))
            local ch = bxor(band(e, f), band(bnot(e), g))
            local t1 = suma(h, S1, ch, Kn[i + 1], W[i])
            local S0 = bxor(ror(a, 2), ror(a, 13), ror(a, 22))
            local maj = bxor(band(a, b), band(a, c), band(b, c))
            h, g, f, e, d, c, b, a = g, f, e, suma(d, t1), c, b, a, suma(t1, S0, maj)
        end
        H[1], H[2], H[3], H[4] = suma(H[1], a), suma(H[2], b), suma(H[3], c), suma(H[4], d)
        H[5], H[6], H[7], H[8] = suma(H[5], e), suma(H[6], f), suma(H[7], g), suma(H[8], h)
    end
    local out = {}
    for i = 1, 8 do
        local v = H[i] % 4294967296
        for j = 3, 0, -1 do local b = v % 256; out[(i - 1) * 4 + j + 1] = string.char(b); v = (v - b) / 256 end
    end
    return table.concat(out)
end

function Ota.hex(s)
    return (s:gsub(".", function(c) return string.format("%02x", c:byte()) end))
end

function Ota.sha256hex(s) return Ota.hex(Ota.sha256(s)) end

-- ── RSA (PKCS #1 v1.5 con SHA-256): números grandes en «miembros» de 16 bits, del menos al más significativo ──

local W16 = 65536
local floor = math.floor

local function deHex(h)
    local l, i = {}, #h
    while i > 0 do
        local j = i - 3
        if j < 1 then j = 1 end
        l[#l + 1] = tonumber(h:sub(j, i), 16)
        i = j - 1
    end
    return l
end

local function rellenar(l, s)
    for i = #l + 1, s do l[i] = 0 end
    return l
end

local function comparar(a, b, s)
    for i = s, 1, -1 do
        local x, y = a[i] or 0, b[i] or 0
        if x ~= y then return x < y and -1 or 1 end
    end
    return 0
end

local function restar(a, b, s)   -- a := a - b (a >= b)
    local prestado = 0
    for i = 1, s do
        local x = a[i] - (b[i] or 0) - prestado
        if x < 0 then x = x + W16; prestado = 1 else prestado = 0 end
        a[i] = x
    end
    return a
end

--- Montgomery (CIOS): a·b·R⁻¹ mod n, con R = 2^(16·s).
local function mont(a, b, n, ninv, s)
    local t = {}
    for i = 1, s + 2 do t[i] = 0 end
    for i = 1, s do
        local bi, C = b[i], 0
        for j = 1, s do
            local x = t[j] + a[j] * bi + C
            C = floor(x / W16); t[j] = x - C * W16
        end
        local x = t[s + 1] + C
        C = floor(x / W16); t[s + 1] = x - C * W16; t[s + 2] = C
        local m = (t[1] * ninv) % W16
        x = t[1] + m * n[1]
        C = floor(x / W16)
        for j = 2, s do
            x = t[j] + m * n[j] + C
            C = floor(x / W16); t[j - 1] = x - C * W16
        end
        x = t[s + 1] + C
        C = floor(x / W16); t[s] = x - C * W16
        t[s + 1] = t[s + 2] + C
    end
    local r = {}
    for i = 1, s do r[i] = t[i] end
    if t[s + 1] > 0 or comparar(r, n, s) >= 0 then restar(r, n, s) end
    return r
end

--- s^e mod n (s y n en miembros; e un número). nil si n no sirve.
local function potencia(sm, e, n)
    local s = #n
    if s < 2 or n[1] % 2 == 0 then return nil end
    -- -n⁻¹ mod 2^16 (Newton: cada vuelta dobla los bits correctos)
    local x = 1
    for _ = 1, 5 do x = (x * ((2 - (n[1] * x) % W16) % W16)) % W16 end
    local ninv = (W16 - x) % W16
    -- R² mod n, doblando desde 1
    local r2 = rellenar({ 1 }, s)
    for _ = 1, 2 * 16 * s do
        local C = 0
        for i = 1, s do local v = r2[i] * 2 + C; if v >= W16 then r2[i] = v - W16; C = 1 else r2[i] = v; C = 0 end end
        if C == 1 or comparar(r2, n, s) >= 0 then restar(r2, n, s) end
    end
    local base = mont(rellenar(sm, s), r2, n, ninv, s)
    local bits, v = {}, e
    while v > 0 do local b = v % 2; bits[#bits + 1] = b; v = (v - b) / 2 end
    local acc = base
    for i = #bits - 1, 1, -1 do
        acc = mont(acc, acc, n, ninv, s)
        if bits[i] == 1 then acc = mont(acc, base, n, ninv, s) end
    end
    return mont(acc, rellenar({ 1 }, s), n, ninv, s)
end

local DIGEST_INFO = "3031300d060960864801650304020105000420"

--- true si firma_hex (hex, del largo exacto de la llave) es la firma RSA PKCS #1 v1.5 SHA-256 de «datos».
function Ota.verificarFirma(datos, firma_hex, publica)
    publica = publica or Ota.PUBLICA
    if type(datos) ~= "string" or type(firma_hex) ~= "string" or type(publica) ~= "table" then return false end
    local nh = tostring(publica.n or ""):lower()
    if not nh:match("^[0-9a-f]+$") or #nh < 512 or #nh % 2 ~= 0 or nh:sub(1, 2) == "00" then return false end
    local k = #nh / 2
    firma_hex = firma_hex:lower()
    if #firma_hex ~= 2 * k or not firma_hex:match("^[0-9a-f]+$") then return false end
    local n, sm = deHex(nh), deHex(firma_hex)
    local s = #n
    rellenar(sm, s)
    for i = s + 1, #sm do if sm[i] ~= 0 then return false end; sm[i] = nil end
    if comparar(sm, n, s) >= 0 then return false end
    local m = potencia(sm, tonumber(publica.e) or 0, n)
    if not m then return false end
    local bytes = {}
    for j = 0, k - 1 do
        local limb = m[floor(j / 2) + 1] or 0
        local b = (j % 2 == 0) and (limb % 256) or floor(limb / 256)
        bytes[k - j] = string.char(b)
    end
    local di = DIGEST_INFO:gsub("%x%x", function(c) return string.char(tonumber(c, 16)) end)
    local relleno = k - 3 - #di - 32
    if relleno < 8 then return false end
    local esperado = "\0\1" .. string.rep("\255", relleno) .. "\0" .. di .. Ota.sha256(datos)
    return table.concat(bytes) == esperado
end

-- ── El aviso de versión (tablero.txt) ──
-- Primera línea: «firma <hex>». El resto (lo firmado, byte por byte):
--   TABLERO-OTA 1
--   producto tablero-spacio
--   version <N>
--   paquete tablero-<N>.paq <tamaño> <sha256>
--   archivo <ruta> <tamaño> <sha256>      (uno por archivo, en el orden en que van dentro del paquete)
--   fin

function Ota.rutaOk(r)
    if type(r) ~= "string" or #r > 120 or r:find("..", 1, true) or r:find("//", 1, true) or r:sub(1, 1) == "/"
        or r:find("[^a-z0-9_%.%-/]") then return false end
    for _, p in ipairs(Ota.RUTAS) do if r:match(p) then return true end end
    return false
end

local function sha64(v) return type(v) == "string" and #v == 64 and v:match("^[0-9a-f]+$") ~= nil end
local function entero(v) if type(v) == "string" and #v <= 9 and v:match("^%d+$") then return tonumber(v) end end

--- El cuerpo firmado → { version, paquete, tam, sha, archivos = { {ruta, tam, sha}… } } o nil y el motivo.
function Ota.leerManifiesto(cuerpo)
    if type(cuerpo) ~= "string" or cuerpo:sub(-1) ~= "\n" or cuerpo:find("\r", 1, true) or cuerpo:find("\0", 1, true) then return nil, "aviso mal formado" end
    local l = {}
    for linea in cuerpo:gmatch("([^\n]*)\n") do l[#l + 1] = linea end
    if l[1] ~= "TABLERO-OTA 1" or l[#l] ~= "fin" then return nil, "aviso mal formado" end
    local m, vistas, total = { archivos = {} }, {}, 0
    for i = 2, #l - 1 do
        local x = l[i]
        local p = x:match("^producto ([a-z%-]+)$")
        local v = x:match("^version (%d+)$")
        local pq, pt, ps = x:match("^paquete (%S+) (%d+) (%S+)$")
        local ar, at, as = x:match("^archivo (%S+) (%d+) (%S+)$")
        if p then
            if m.producto then return nil, "aviso mal formado" end
            m.producto = p
        elseif v then
            if m.version then return nil, "aviso mal formado" end
            m.version = entero(v)
            if not m.version or m.version < 1 then return nil, "versión mal escrita" end
        elseif pq then
            if m.paquete then return nil, "aviso mal formado" end
            m.paquete, m.tam, m.sha = pq, entero(pt), ps
            if not m.tam or not sha64(ps) then return nil, "paquete mal escrito" end
        elseif ar then
            if not Ota.rutaOk(ar) then return nil, "ruta no permitida: " .. ar:sub(1, 60) end
            if vistas[ar] then return nil, "archivo repetido" end
            local tam = entero(at)
            if not tam or tam > Ota.MAX_ARCHIVO or not sha64(as) then return nil, "archivo mal escrito" end
            vistas[ar] = true
            total = total + tam
            m.archivos[#m.archivos + 1] = { ruta = ar, tam = tam, sha = as }
        else
            return nil, "línea desconocida en el aviso"
        end
    end
    if m.producto ~= Ota.PRODUCTO then return nil, "el aviso no es del tablero" end
    if not m.version or not m.paquete then return nil, "aviso incompleto" end
    if m.paquete ~= "tablero-" .. m.version .. ".paq" then return nil, "nombre de paquete raro" end
    if #m.archivos < 1 or #m.archivos > Ota.MAX_ARCHIVOS then return nil, "cantidad de archivos rara" end
    if total ~= m.tam or m.tam > Ota.MAX_PAQUETE then return nil, "el tamaño del paquete no cuadra" end
    for _, r in ipairs(Ota.REQUERIDOS) do if not vistas[r] then return nil, "al paquete le falta " .. r:gsub("^.*/", "") end end
    return m
end

--- El texto entero de tablero.txt → el manifiesto, solo si la firma es nuestra.
function Ota.abrir(texto, publica)
    if type(texto) ~= "string" or texto == "" then return nil, "no llegó el aviso de versión" end
    if #texto > Ota.MAX_AVISO then return nil, "aviso demasiado grande" end
    local firma, cuerpo = texto:match("^firma ([0-9a-f]+)\n(.*)$")
    if not firma then return nil, "aviso sin firma" end
    if not Ota.verificarFirma(cuerpo, firma, publica) then return nil, "la firma no es nuestra" end
    return Ota.leerManifiesto(cuerpo)
end

-- ── Archivos ──

local function leer(ruta)
    local f = io.open(ruta, "rb")
    if not f then return nil end
    local t = f:read("*a")
    f:close()
    return t
end
Ota.leer = leer

local function escribir(ruta, datos)
    local f = io.open(ruta .. ".nuevo", "wb")
    if not f then return false end
    local ok = f:write(datos)
    f:close()
    if not ok then os.remove(ruta .. ".nuevo"); return false end
    return os.rename(ruta .. ".nuevo", ruta) and true or false
end

local function q(p)
    assert(type(p) == "string" and not p:find("'", 1, true) and not p:find("\n", 1, true), "ruta rara")
    return "'" .. p .. "'"
end
local function sh(c) local r = os.execute(c); return r == 0 or r == true end
local function esDir(p) return sh("test -d " .. q(p)) end
local function existe(p) local f = io.open(p, "rb"); if f then f:close(); return true end; return false end
local function borrarTodo(p) return sh("rm -rf " .. q(p)) end
local function crearDir(p) return sh("mkdir -p " .. q(p)) end

function Ota.rutas(raiz)
    raiz = raiz or Ota.RAIZ
    local ext = raiz .. "/extensions/pantalla-spacio"
    local dir = ext .. "/cache/ota"
    return {
        raiz = raiz,
        plug = raiz .. "/koreader/plugins/tablero.koplugin",
        ext = ext,
        estado = ext .. "/config/ota.estado",
        dir = dir,
        respaldo = dir .. "/respaldo",
        reiniciar = dir .. "/reiniciar",
        resultado = dir .. "/resultado",
        registro = dir .. "/registro.txt",
    }
end

--- La versión que dice un tablero_version.lua (se lee, nunca se ejecuta).
function Ota.versionDe(texto)
    local v = tostring(texto or ""):match("version%s*=%s*(%d+)")
    return v and tonumber(v) or 0
end

function Ota.versionInstalada(r)
    return Ota.versionDe(leer((r or Ota.rutas()).plug .. "/tablero_version.lua"))
end

function Ota.leerEstado(r)
    local o = {}
    for k, v in tostring(leer(r.estado) or ""):gmatch("([a-z_]+)=([%w%-]*)") do o[k] = v end
    return o
end

local ORDEN_ESTADO = { "version", "piso", "pendiente", "previa", "ko_pid", "mala", "avisar", "confirmada" }
function Ota.guardarEstado(r, e)
    local l = {}
    for _, k in ipairs(ORDEN_ESTADO) do
        local v = e[k]
        if v ~= nil and tostring(v) ~= "" then l[#l + 1] = k .. "=" .. tostring(v):gsub("[^%w%-]", "") end
    end
    crearDir(r.ext .. "/config")
    return escribir(r.estado, table.concat(l, "\n") .. "\n")
end

--- La versión más alta que ya pasó por este Kindle: solo se instala una MAYOR (no se vuelve a una vieja).
function Ota.piso(r, e)
    e = e or Ota.leerEstado(r)
    return math.max(tonumber(e.piso) or 0, tonumber(e.version) or 0, tonumber(e.mala) or 0, Ota.versionInstalada(r))
end

function Ota.anotar(r, texto)
    crearDir(r.dir)
    local f = io.open(r.registro, "ab")
    if f then f:write(os.date("%Y-%m-%d %H:%M:%S") .. " " .. tostring(texto):gsub("\n", " ") .. "\n"); f:close() end
end

-- ── Revisar, instalar y volver ──

--- ¿Hay algo nuevo en este aviso? → "nueva", m | "igual", piso | nil, motivo.
function Ota.revisar(r, texto, publica)
    local m, err = Ota.abrir(texto, publica)
    if not m then return nil, err end
    local piso = Ota.piso(r)
    if m.version <= piso then return "igual", piso end
    return "nueva", m
end

local function trozos(m, paquete)
    if type(paquete) ~= "string" or #paquete ~= m.tam then return nil, "el paquete no tiene el tamaño del aviso" end
    if Ota.sha256hex(paquete) ~= m.sha then return nil, "el paquete cambió (sha256)" end
    local pos, l = 1, {}
    for _, a in ipairs(m.archivos) do
        local datos = paquete:sub(pos, pos + a.tam - 1)
        pos = pos + a.tam
        if #datos ~= a.tam or Ota.sha256hex(datos) ~= a.sha then return nil, "un archivo cambió (sha256): " .. a.ruta:gsub("^.*/", "") end
        l[#l + 1] = { ruta = a.ruta, datos = datos }
    end
    return l
end

--- Instala el paquete de un aviso firmado. Devuelve la versión o nil y el motivo. Nunca deja medio instalado:
--- si algo falla al cambiar los archivos, vuelve a poner lo de antes.
function Ota.instalar(r, texto, paquete, opciones)
    opciones = opciones or {}
    local estado, m = Ota.revisar(r, texto, opciones.publica)
    if not estado then return nil, m end
    if estado ~= "nueva" then return nil, "es una versión vieja o la misma (ya tengo la " .. m .. ")" end
    local l, err = trozos(m, paquete)
    if not l then return nil, err end
    local plug_nuevos, ext_nuevos = {}, {}
    for _, a in ipairs(l) do
        if a.ruta:sub(1, #PLUG_REL) == PLUG_REL then plug_nuevos[#plug_nuevos + 1] = a else ext_nuevos[#ext_nuevos + 1] = a end
        if a.ruta == PLUG_REL .. "tablero_version.lua" and Ota.versionDe(a.datos) ~= m.version then return nil, "la versión de adentro no cuadra" end
    end
    if not esDir(r.ext) then return nil, "falta la extensión Pantalla Spacio" end
    -- 1 · Todo a un lado (.ota), y los .sh revisados con sh -n
    local nuevo = r.plug .. ".ota"
    borrarTodo(nuevo)
    if not crearDir(nuevo) then return nil, "no pude escribir en koreader/plugins" end
    local function limpiar()
        borrarTodo(nuevo)
        for _, a in ipairs(ext_nuevos) do os.remove(r.raiz .. "/" .. a.ruta .. ".ota") end
    end
    for _, a in ipairs(plug_nuevos) do
        if not escribir(nuevo .. "/" .. a.ruta:sub(#PLUG_REL + 1), a.datos) then limpiar(); return nil, "no pude escribir el complemento" end
    end
    for _, a in ipairs(ext_nuevos) do
        local destino = r.raiz .. "/" .. a.ruta
        crearDir((destino:gsub("/[^/]+$", "")))
        if not escribir(destino .. ".ota", a.datos) then limpiar(); return nil, "no pude escribir " .. a.ruta:gsub("^.*/", "") end
        if destino:match("%.sh$") and not sh("sh -n " .. q(destino .. ".ota") .. " >/dev/null 2>&1") then limpiar(); return nil, "un .sh nuevo tiene un error: " .. a.ruta:gsub("^.*/", "") end
    end
    -- 2 · El respaldo: el complemento de antes (entero) y los archivos de KUAL que se van a cambiar
    local e = Ota.leerEstado(r)
    local previa = Ota.versionInstalada(r)
    borrarTodo(r.respaldo)
    if not crearDir(r.respaldo .. "/ext") then limpiar(); return nil, "no pude hacer el respaldo" end
    local lista = {}
    for _, a in ipairs(ext_nuevos) do
        local destino = r.raiz .. "/" .. a.ruta
        local viejo = leer(destino)
        local nombre = a.ruta:gsub("/", "__")
        if viejo then
            if not escribir(r.respaldo .. "/ext/" .. nombre, viejo) then limpiar(); return nil, "no pude hacer el respaldo" end
            lista[#lista + 1] = "habia " .. a.ruta
        else
            lista[#lista + 1] = "nuevo " .. a.ruta
        end
    end
    if not escribir(r.respaldo .. "/lista", table.concat(lista, "\n") .. "\n") or not escribir(r.respaldo .. "/version", "version=" .. previa .. "\n") then
        limpiar(); return nil, "no pude hacer el respaldo"
    end
    if esDir(r.plug) and not os.rename(r.plug, r.respaldo .. "/tablero.koplugin") then limpiar(); return nil, "no pude guardar el complemento de antes" end
    -- 3 · El cambio (renombrar: de un golpe)
    local bien = os.rename(nuevo, r.plug) and true or false
    for _, a in ipairs(ext_nuevos) do
        if bien then
            local destino = r.raiz .. "/" .. a.ruta
            bien = os.rename(destino .. ".ota", destino) and true or false
            if bien and destino:match("%.sh$") then sh("chmod 755 " .. q(destino) .. " >/dev/null 2>&1") end
        end
    end
    if not bien then
        Ota.volver(r, "no se pudo cambiar los archivos", true)
        limpiar()
        return nil, "no se pudo cambiar los archivos: quedó la versión de antes"
    end
    e.previa = previa
    e.version = m.version
    e.piso = math.max(Ota.piso(r, e), m.version)
    e.pendiente = m.version
    e.ko_pid = opciones.ko_pid
    e.avisar = m.version
    e.mala, e.confirmada = nil, nil
    Ota.guardarEstado(r, e)
    Ota.anotar(r, "instalada la versión " .. m.version .. " (antes " .. previa .. ")")
    return m.version
end

--- Vuelve a la versión del respaldo. La corre tablero.sh con el tablero_ota.lua DEL RESPALDO (el que sí arrancaba).
function Ota.volver(r, motivo, interno)
    local rp = r.respaldo
    local lista = leer(rp .. "/lista")
    if not lista then return nil, "no hay respaldo" end
    local e = Ota.leerEstado(r)
    local mala = Ota.versionInstalada(r)
    if esDir(rp .. "/tablero.koplugin") then
        borrarTodo(r.plug .. ".mala")
        if esDir(r.plug) then os.rename(r.plug, r.plug .. ".mala") end
        if not os.rename(rp .. "/tablero.koplugin", r.plug) then return nil, "no pude poner el complemento de antes" end
        borrarTodo(r.plug .. ".mala")
    end
    for linea in lista:gmatch("([^\n]+)") do
        local como, ruta = linea:match("^(%a+) (%S+)$")
        if ruta and Ota.rutaOk(ruta) then
            local destino = r.raiz .. "/" .. ruta
            if como == "habia" then
                local viejo = leer(rp .. "/ext/" .. ruta:gsub("/", "__"))
                if viejo then escribir(destino, viejo) end
            elseif como == "nuevo" then
                os.remove(destino)
            end
        end
    end
    local previa = Ota.versionDe(leer(rp .. "/version"))
    borrarTodo(rp)
    if not interno then
        e.version = previa
        e.mala = math.max(tonumber(e.mala) or 0, mala)
        e.piso = math.max(tonumber(e.piso) or 0, mala)
        e.pendiente, e.avisar, e.ko_pid = nil, nil, nil
        Ota.guardarEstado(r, e)
        os.remove(r.reiniciar)
    end
    Ota.anotar(r, "vuelta a la versión " .. previa .. " (" .. tostring(motivo or "sin motivo") .. ")")
    return previa
end

--- El complemento arrancó: la versión pendiente queda confirmada. Devuelve la versión si hay que avisar a Juan.
function Ota.confirmar(r)
    r = r or Ota.rutas()
    local mia = Ota.versionInstalada(r)
    local e = Ota.leerEstado(r)
    local cambio, avisar = false, nil
    if tonumber(e.pendiente) and tonumber(e.pendiente) == mia then
        e.pendiente, e.ko_pid, e.confirmada = nil, nil, mia
        cambio = true
        Ota.anotar(r, "la versión " .. mia .. " arrancó bien")
    end
    if tonumber(e.avisar) and tonumber(e.avisar) == mia and not e.pendiente then
        e.avisar, avisar, cambio = nil, mia, true
    end
    if cambio then Ota.guardarEstado(r, e) end
    local pedido = Ota.versionDe("version=" .. tostring(leer(r.reiniciar) or ""))
    if pedido > 0 and pedido <= mia then os.remove(r.reiniciar) end
    return avisar
end

-- ── Desde tablero.sh: OTA_ORDEN=revisar|instalar|volver|version (y OTA_RAIZ, OTA_MANIFIESTO, OTA_PAQUETE…) ──
-- Escribe UNA línea: «nueva N paquete tamaño», «igual N», «instalada N», «vuelta N», «version N» o «error motivo».

function Ota.cli(publica)
    local orden = os.getenv("OTA_ORDEN") or ""
    local r = Ota.rutas(os.getenv("OTA_RAIZ") or Ota.RAIZ)
    local function decir(t) io.write(t, "\n") end
    local ok, a, b = pcall(function()
        if orden == "version" then
            return "version " .. Ota.versionInstalada(r) .. " piso " .. Ota.piso(r) .. " pendiente " .. (Ota.leerEstado(r).pendiente or "-")
        end
        local texto = leer(os.getenv("OTA_MANIFIESTO") or "")
        if orden == "revisar" then
            local est, m = Ota.revisar(r, texto, publica)
            if not est then return nil, m end
            if est == "igual" then return "igual " .. m end
            return "nueva " .. m.version .. " " .. m.paquete .. " " .. m.tam
        elseif orden == "instalar" then
            local v, err = Ota.instalar(r, texto, leer(os.getenv("OTA_PAQUETE") or ""), { publica = publica, ko_pid = (os.getenv("OTA_KO_PID") or ""):match("^%d+$") })
            if not v then return nil, err end
            return "instalada " .. v
        elseif orden == "volver" then
            local v, err = Ota.volver(r, os.getenv("OTA_MOTIVO"))
            if not v then return nil, err end
            return "vuelta " .. v
        end
        return nil, "orden desconocida"
    end)
    if not ok then decir("error " .. tostring(a):gsub("\n", " "):sub(1, 120)); return 1 end
    if not a then decir("error " .. tostring(b)); return 1 end
    decir(a)
    return 0
end

-- ── Dentro de KOReader ──

local iniciado = false

--- Una vez por KOReader: confirma la versión, avisa si es nueva y empieza a mirar si tablero.sh pide reiniciar.
function Ota.alIniciar()
    if iniciado then return end
    iniciado = true
    local r = Ota.rutas()
    if not existe(r.ext .. "/bin/tablero.sh") then return end   -- sin la carpeta del tablero (con o sin KUAL) no hay actualización automática
    Ota.iniciado_t = os.time()
    local cargada = Ota.versionInstalada(r)   -- la que corre en este KOReader (la del disco puede cambiar al instalar)
    local ok, v = pcall(Ota.confirmar, r)
    local UIManager = require("ui/uimanager")
    if ok and v then
        UIManager:scheduleIn(3, function()
            local InfoMessage = require("ui/widget/infomessage")
            local Idioma = idioma()
            UIManager:show(InfoMessage:new{ text = Idioma.t("Tablero actualizado a la versión {n}.", { n = v }), timeout = 4 })
        end)
    end
    Ota.vigilarReinicio(r, cargada)
end

--- tablero.sh instaló una versión nueva mientras KOReader estaba abierto: se reinicia KOReader cuando no hay un libro abierto.
function Ota.vigilarReinicio(r, cargada)
    local UIManager = require("ui/uimanager")
    local mirar
    mirar = function()
        local pedido = Ota.versionDe("version=" .. tostring(leer(r.reiniciar) or ""))
        if pedido > cargada then
            local ReaderUI = require("apps/reader/readerui")
            if not ReaderUI.instance then
                os.remove(r.reiniciar)
                return Ota.reiniciar(pedido)
            end
        end
        -- Cada hora también busca desde KOReader (callado): en un Kindle donde el curl de tablero.sh no llega, así llega igual.
        if os.time() - (Ota.ultima_busqueda or Ota.iniciado_t or os.time()) >= Ota.CADA then pcall(Ota.buscar, r, true) end
        UIManager:scheduleIn(60, mirar)
    end
    UIManager:scheduleIn(60, mirar)
end
Ota.CADA = 3600

function Ota.reiniciar(v)
    local UIManager = require("ui/uimanager")
    local InfoMessage = require("ui/widget/infomessage")
    local Device = require("device")
    local Idioma = idioma()
    if not Device:canRestart() then
        return UIManager:show(InfoMessage:new{ text = Idioma.t("Llegó la versión {n} del tablero: cierra KOReader y ábrelo otra vez.", { n = v }), timeout = 6 })
    end
    UIManager:show(InfoMessage:new{ text = Idioma.t("Llegó la versión {n} del tablero. Reinicio KOReader…", { n = v }), timeout = 2 })
    UIManager:scheduleIn(2, function() UIManager:restartKOReader() end)
end

local buscando = false

-- ── Bajar el aviso y el paquete desde KOReader (Juan, 5-dic-2026: «se conecta al internet, pero al actualizar dice que
-- no tiene internet»; en el otro Kindle, «código 000»). KOReader baja el tablero con LuaSec y sí tiene red; el curl del
-- sistema que usa tablero.sh no siempre (la revisión de wifi del Kindle o sus certificados). Antes de llamar a tablero.sh,
-- el complemento baja aquí el aviso y, si es una versión nueva, el paquete, a cache/ota/ko/; tablero.sh los usa si son
-- de hace menos de 15 min. La firma, el sha256 y la versión se revisan igual (Ota.instalar, desde tablero.sh): bajar por
-- otro camino no salta ninguna revisión. Sin la llave ni encabezados nuestros, como tablero.sh.
Ota.BASE = "https://hub.spacioam.com/kindle/ota/"
Ota.PREBAJAR_MAX = 200   -- segundos: si en este tiempo no terminó (la red ocupada o cortada), sigue tablero.sh solo

--- ¿KOReader dice que hay red? (NetworkMgr: en Kindle mira la tarjeta y su dirección, no lo que dice el sistema).
function Ota.redKo()
    local ok, si = pcall(function()
        local NetworkMgr = require("ui/network/manager")
        return NetworkMgr:isWifiOn() and NetworkMgr:isConnected()
    end)
    return ok and si and true or false
end

--- Baja a r.dir/ko el aviso y, si trae una versión mayor que la instalada, su paquete. listo(dijo): "paquete", "igual",
--- "sin aviso", "sin paquete" u "ocupada" (la red de KOReader estaba en otra bajada todo el rato).
function Ota.prebajar(r, listo)
    local UIManager = require("ui/uimanager")
    local Red = require("tablero_red")
    local dir = r.dir .. "/ko"
    crearDir(dir)
    for _, f in ipairs({ "tablero.txt" }) do os.remove(dir .. "/" .. f) end
    sh("rm -f " .. q(dir) .. "/tablero-*.paq")
    local terminado, inicio = false, os.time()
    local function fin(dijo)
        if terminado then return end
        terminado = true
        listo(dijo)
    end
    local function bajar(o, cuando_no)
        local intento
        intento = function()
            if terminado then return end
            if Red.bajar(o) then return end
            if os.time() - inicio >= Ota.PREBAJAR_MAX then return fin(cuando_no) end
            UIManager:scheduleIn(2, intento)
        end
        intento()
    end
    UIManager:scheduleIn(Ota.PREBAJAR_MAX, function() fin("ocupada") end)   -- una bajada que se cortó no deja esperando
    bajar({
        url = Ota.BASE .. "tablero.txt?t=" .. os.time(), cabeceras = {}, destino = dir .. "/tablero.txt", tipo = "ota",
        valido = function(p) local t = leer(p); return t ~= nil and #t > 0 and #t <= Ota.MAX_AVISO and t:sub(1, 6) == "firma " end,
        alListo = function(ok)
            if not ok then return fin("sin aviso") end
            -- Solo para saber qué paquete pedir (sin revisar la firma aquí: lo hace tablero_ota.lua al instalar).
            local cuerpo = (leer(dir .. "/tablero.txt") or ""):match("^firma [0-9a-f]+\n(.*)$")
            local m = cuerpo and Ota.leerManifiesto(cuerpo)
            if not m then return fin("sin aviso") end   -- tablero.sh lo vuelve a bajar y dice qué tiene
            if m.version <= Ota.piso(r) then return fin("igual") end
            bajar({
                url = Ota.BASE .. m.paquete, cabeceras = {}, destino = dir .. "/" .. m.paquete, tipo = "ota",
                valido = function(p) local d = leer(p); return d ~= nil and #d == m.tam end,
                alListo = function(ok2) fin(ok2 and "paquete" or "sin paquete") end,
            }, "ocupada")
        end,
    }, "ocupada")
end

--- La orden para tablero.sh: «actualizar» en segundo plano, callado, y si KOReader ve la red, OTA_KO_RED=1.
function Ota.orden(r, red)
    return "SILENCIO=1 OTA_KO_RED=" .. (red and "1" or "0") .. " sh " .. q(r.ext .. "/bin/tablero.sh") .. " actualizar >/dev/null 2>&1 &"
end

--- «Buscar actualización» (menú del complemento y Ajustes): KOReader baja el aviso (y el paquete), tablero.sh revisa e
--- instala, y aquí se espera su resultado. callado: la búsqueda de cada hora (sin avisos si no hay nada nuevo).
function Ota.buscar(r, callado)
    r = r or Ota.rutas()
    local UIManager = require("ui/uimanager")
    local InfoMessage = require("ui/widget/infomessage")
    local Idioma = idioma()
    if buscando then
        if callado then return end
        return UIManager:show(InfoMessage:new{ text = Idioma.t("Ya estoy buscando. Espera un momento."), timeout = 3 })
    end
    if not existe(r.ext .. "/bin/tablero.sh") then
        if callado then return end
        return UIManager:show(InfoMessage:new{ text = Idioma.t("Falta la carpeta del tablero (extensions/pantalla-spacio): abre otra vez el libro «Instalar el Tablero». Sin ella no hay actualización automática."), timeout = 5 })
    end
    buscando = true
    Ota.ultima_busqueda = os.time()
    os.remove(r.resultado)
    local aviso
    if not callado then
        aviso = InfoMessage:new{ text = Idioma.t("Buscando actualización…") }
        UIManager:show(aviso)
    end
    local red = Ota.redKo()
    Ota.prebajar(r, function(dijo)
        Ota.anotar(r, "KOReader bajó: " .. tostring(dijo) .. " (red de KOReader: " .. (red and "sí" or "no") .. ")")
        os.execute(Ota.orden(r, red or dijo == "paquete" or dijo == "igual"))
        local inicio = os.time()
        local mirar
        mirar = function()
            local t = leer(r.resultado)
            if not t and os.time() - inicio < 360 then return UIManager:scheduleIn(2, mirar) end
            buscando = false
            if aviso then UIManager:close(aviso) end
            t = tostring(t or ""):gsub("\n.*$", "")
            local v = t:match("^instalada (%d+)$")
            if callado then return end   -- la de cada hora: si instaló, vigilarReinicio reinicia cuando no haya un libro abierto
            if v then
                os.remove(r.reiniciar)
                return Ota.reiniciar(tonumber(v))
            end
            local igual = t:match("^igual (%d+)$")
            local texto
            if igual then texto = Idioma.t("El tablero ya está al día (versión {n}).", { n = Ota.versionInstalada(r) })
            elseif t == "error sin wifi" then texto = Idioma.t("No se pudo actualizar: el Kindle no está conectado al wifi.")
            elseif t:match("^error ") then texto = Idioma.t("No se pudo actualizar: {motivo}.", { motivo = t:sub(7) })   -- el motivo es de tablero.sh (técnico, en español)
            else texto = Idioma.t("La búsqueda tardó demasiado. Prueba más tarde.") end
            UIManager:show(InfoMessage:new{ text = texto, timeout = 5 })
        end
        UIManager:scheduleIn(2, mirar)
    end)
end

--- La opción del menú del complemento.
function Ota.itemMenu()
    return {
        text_func = function() local Idioma = idioma(); return Idioma.t("Buscar actualización (versión {n})", { n = Ota.versionInstalada() }) end,
        callback = function() Ota.buscar() end,
    }
end

return Ota
FIN_TABLERO_KOREADER
    cat > "$NUEVO/tablero_version.lua" <<'FIN_TABLERO_KOREADER'
-- La versión del Tablero Spacio para la actualización automática (Kindle). No la edites a mano: la sube
-- «node kindle/ota/empacar.js --nueva-version» cuando cambia un archivo del paquete (la huella lo revisa el check).
return { version = 30, huella = "d908406a29a9b992e65e09eef6f966e0e0d5c286025e1df2ba79d150c8d771d3" }
FIN_TABLERO_KOREADER
    cat > "$NUEVO/tablero_emparejar.lua" <<'FIN_TABLERO_KOREADER'
--[[
Tablero · emparejar este Kindle (Spacio AM, Juan 2-dic-2026, #1170 T2: «onboarding intuitivo y fácil… desde el celular»).
Sin llave en pantalla.conf, el tablero no abre: muestra un código de 6 dígitos grande y «Aprueba este Kindle en Ajustes →
Kindle del Hub». Nadie copia llaves a mano:
1. El Kindle inventa su PARTE: 16 bytes de /dev/urandom en hexadecimal (si no puede leerlo, no pide nada: nunca un azar
   débil).
2. POST {PUENTE}emparejar con {"parte": …} y SIN llave → { codigo, sal, vence, cada }. Su llave es kdl_ + parte + sal
   (self.pendiente); el Hub guarda solo su huella (apps-script/kindleemparejar.js). La respuesta del Worker se borra del
   disco apenas se lee.
3. Cada «cada» segundos pregunta GET {PUENTE}emparejar/estado con esa llave SOLO en X-Kindle-Llave (nunca en la URL ni
   en un registro): «esperando», «vencido» (pide otro código solo, con la MISMA parte) o «listo» (con el menú de su perfil).
4. «listo»: guarda la llave en pantalla.conf (Comun.guardarLlave: solo la línea LLAVE=), el menú del perfil
   (Comun.ponerMenu: lo que dice el propio Kindle, p. ej. «Mi tablero») y abre el tablero; en un Kindle de familia (sin
   marca), el QR de la configuración en el celular (vista «configurar», #1170 T4).
Un Kindle, una parte (2-dic-2026: reabrir KOReader inventaba otra parte y pedía otro código, así el principal aprobaba un
código que el Kindle ya no tenía y los 5 lugares del Hub se llenaban con un solo Kindle): la parte, la sal y el código se
guardan en GUARDADO (la caché del complemento, el mismo disco donde queda pantalla.conf) y se reusan al reabrir, al
reintentar tras un error y al vencer el código. Solo se olvidan con «listo» (ya está en pantalla.conf) o cuando el Hub dice
que esa parte no sirve (400/401).
Lo que se ve dice la verdad (2-dic-2026): 429 = «Espera unos minutos» con el texto del Hub; otra respuesta del servidor =
su texto; «Sin internet» solo si nadie contestó y KOReader dice que el wifi no está conectado; con wifi y sin respuesta,
«El Hub no contestó» (Emparejar.motivo).
Topes: CODIGOS_MAX códigos seguidos sin aprobar y se queda quieto hasta un toque (no gasta al Hub si nadie mira); si la
pantalla se cierra, deja de preguntar. Sin red lo dice y vuelve a probar a los SIN_RED_SEG.
Mantener el dedo: Libros o Salir a KOReader.
--]]

local Blitbuffer = require("ffi/blitbuffer")
local ButtonDialog = require("ui/widget/buttondialog")
local Device = require("device")
local Font = require("ui/font")
local Geom = require("ui/geometry")
local GestureRange = require("ui/gesturerange")
local InputContainer = require("ui/widget/container/inputcontainer")
local TextBoxWidget = require("ui/widget/textboxwidget")
local TextWidget = require("ui/widget/textwidget")
local UIManager = require("ui/uimanager")
local Comun = require("tablero_comun")
local Red = require("tablero_red")
local Idioma = require("tablero_idioma")
local Screen = Device.screen

local Emparejar = InputContainer:extend{
    name = "tablero_emparejar",
    covers_fullscreen = true,
    app = nil,
}

local CODIGOS_MAX = 3      -- códigos seguidos sin aprobar (30 min); después espera un toque
local SIN_RED_SEG = 30     -- sin internet: vuelve a probar a los tantos segundos
local CADA_MIN = 3         -- nunca pregunta más seguido que esto (segundos)
local OCUPADA_SEG = 2      -- si la red está en otra cosa, vuelve a mirar a los tantos segundos
local ESPERA_SEG = 90      -- el Hub pidió esperar (429): vuelve a probar a los tantos segundos
local GUARDADO = "emparejar.txt"   -- PARTE, SAL y CODIGO mientras espera (en la caché del complemento)
local HEX32 = "^" .. string.rep("[0-9a-f]", 32) .. "$"

--- 16 bytes de /dev/urandom en hexadecimal (la parte del Kindle), o nil si no se pudo.
function Emparejar.azar()
    local f = io.open("/dev/urandom", "rb")
    if not f then return nil end
    local b = f:read(16)
    f:close()
    if type(b) ~= "string" or #b ~= 16 then return nil end
    return (b:gsub(".", function(c) return string.format("%02x", c:byte()) end))
end

--- Lo que este Kindle guardó mientras espera: { parte, sal, codigo } (sal y código solo si los tres están bien formados) o nil.
function Emparejar.leerGuardado()
    local o = Comun.leerConfTexto(Comun.leerArchivo(Comun.ruta(GUARDADO)) or "")
    local parte, sal, cod = tostring(o.PARTE or ""), tostring(o.SAL or ""), tostring(o.CODIGO or "")
    if not parte:match(HEX32) then return nil end
    if sal:match(HEX32) and cod:match("^%d%d%d%d%d%d$") then return { parte = parte, sal = sal, codigo = cod } end
    return { parte = parte }
end

--- Guarda la parte (y, con código, su sal y su código) para reusarla si KOReader se cierra antes del «listo».
function Emparejar.guardar(parte, sal, codigo)
    local t = "PARTE=" .. parte .. "\n" .. (sal and ("SAL=" .. sal .. "\nCODIGO=" .. codigo .. "\n") or "")
    return Comun.guardarArchivo(Comun.ruta(GUARDADO), t)
end

function Emparejar.olvidarGuardado() os.remove(Comun.ruta(GUARDADO)) end

--- ¿KOReader dice que el wifi está conectado? (tablero_estado.lua, NetworkMgr)
local function wifiConectado()
    local ok, e = pcall(function() return require("tablero_estado").leer() end)
    return ok and type(e) == "table" and e.wifi and e.conectado and true or false
end

--- Qué pasó con un pedido que no trajo lo esperado → estado, texto. Con un código HTTP contestó el servidor (nunca es
--- «sin internet»): 429 = «espera» (el Hub o el Worker pidieron esperar) y lo demás «error», con el texto que mandaron.
--- Sin código HTTP nadie contestó: «sin_red» si el wifi no está conectado, «sin_respuesta» si lo está.
function Emparejar.motivo(meta, j, conectado)
    local http = tonumber(meta and meta.codigo)
    local t = j and type(j.error) == "string" and j.error:gsub("%c", " "):sub(1, 160) or nil
    if http == 429 then return "espera", t end
    if http or t then return "error", t end
    if not conectado then return "sin_red" end
    return "sin_respuesta", Emparejar.porQue(meta and meta.codigo)
end

--- Nadie contestó: por qué, en palabras, desde el error de LuaSocket o LuaSec (meta.codigo), como porque() de tablero.sh
--- (Juan, 9-dic-2026: el Kindle de Christine decía solo «El Hub no contestó» y no se sabía qué arreglar). Con el año del
--- Kindle antes de 2026 la causa es la fecha (un Kindle viejo que se quedó sin batería vuelve a 2012 o a 1970 y la
--- conexión segura falla). El error va entre paréntesis, corto y limpio, para leerlo en una foto de la pantalla.
function Emparejar.porQue(err, ahora)
    ahora = ahora or os.time()
    local e = tostring(err or ""):lower():gsub("[^%w%.,:;%-_/ ]", ""):sub(1, 60)
    local det = e ~= "" and (" (" .. e .. ")") or ""
    if (tonumber(os.date("%Y", ahora)) or 0) < 2026 then
        return Idioma.t("La fecha del Kindle está mal ({fecha}). Corrígela en los ajustes del Kindle (Opciones del dispositivo → Hora del dispositivo) y toca la pantalla.", { fecha = os.date("%Y-%m-%d", ahora) }) .. det
    end
    if e == "sin-archivo" then return Idioma.t("No pude escribir en la memoria del Kindle. Revisa que no esté conectado a la computadora.") end
    if e:find("not known", 1, true) or e:find("nodename", 1, true) or e:find("resolve", 1, true) then
        return Idioma.t("El Kindle no encuentra el servidor: el wifi está conectado pero no llega a internet.") .. det
    end
    if e:find("timeout", 1, true) then return Idioma.t("El Hub tardó demasiado en contestar.") .. det end
    if e:find("certificate", 1, true) or e:find("ssl", 1, true) or e:find("handshake", 1, true) or e:find("tls", 1, true) then
        return Idioma.t("Falló la conexión segura con el Hub.") .. det
    end
    if e:find("refused", 1, true) or e:find("unreachable", 1, true) then return Idioma.t("No se pudo conectar con el servidor.") .. det end
    if e:find("closed", 1, true) then return Idioma.t("La conexión se cortó.") .. det end
    return Idioma.t("El wifi está conectado, pero el Hub no contestó.") .. det
end

--- ¿Hace falta emparejar? Sí, si no hay llave pero sí la dirección del Worker (la dejó el instalador).
function Emparejar.hayQue()
    return Comun.config() == nil and Comun.puente() ~= nil
end

--- «482913» → «482 913».
function Emparejar.verCodigo(c) return tostring(c or ""):sub(1, 3) .. " " .. tostring(c or ""):sub(4, 6) end

function Emparejar:init()
    self.dimen = Geom:new{ x = 0, y = 0, w = Screen:getWidth(), h = Screen:getHeight() }
    self.ges_events = {
        Toque = { GestureRange:new{ ges = "tap", range = function() return self.dimen end } },
        Mantener = { GestureRange:new{ ges = "hold", range = function() return self.dimen end } },
    }
    self.vivo = true
    self.codigos = 0
    self.estado = "pidiendo"
    self.tarea = function() self:siguiente() end
end

--- Al abrir: si hay un código guardado, sigue preguntando con esa misma llave (puede que ya esté aprobado); si no, pide uno.
function Emparejar:onShow()
    local g = Emparejar.leerGuardado()
    if g then self.parte = g.parte end
    if g and g.sal then
        self.pendiente = "kdl_" .. g.parte .. g.sal
        self.codigo, self.cada = g.codigo, 5
        self:mostrar("codigo")
        return self:preguntar()
    end
    self:pedirCodigo()
end

--- Lo que se ve: { titulo, codigo, texto, abajo }.
function Emparejar:textos()
    local e = self.estado
    if e == "codigo" then
        return { titulo = Idioma.t("Aprueba este Kindle"), codigo = Emparejar.verCodigo(self.codigo),
            texto = Idioma.t("En el celular, en la app de Alma: Ajustes → Kindle. Escribe este código, elige de quién es este Kindle y toca Aprobar."),
            abajo = Idioma.t("El código vale 10 minutos; si vence, sale otro solo. Mantén el dedo para salir a KOReader.") }
    elseif e == "listo" then
        return { titulo = Idioma.t("Listo"), texto = Comun.marca() == "" and Idioma.t("Este Kindle ya está aprobado. Ahora, el código para configurarlo desde el celular…") or Idioma.t("Este Kindle ya está aprobado. Abriendo el tablero…") }
    elseif e == "pausa" then
        return { titulo = Idioma.t("Aprueba este Kindle"), texto = Idioma.t("Nadie aprobó los últimos códigos. Toca la pantalla para pedir otro."), abajo = Idioma.t("Mantén el dedo para salir a KOReader.") }
    elseif e == "espera" then
        return { titulo = Idioma.t("Espera unos minutos"), texto = Idioma.t("{motivo} Pruebo otra vez solo en un rato, o toca la pantalla.", { motivo = self.error or Idioma.t("El Hub pidió esperar un poco.") }), abajo = Idioma.t("Mantén el dedo para salir a KOReader.") }
    elseif e == "sin_red" then
        return { titulo = Idioma.t("Sin internet"), texto = Idioma.t("Conecta el wifi del Kindle. Pruebo otra vez en un momento, o toca la pantalla."), abajo = Idioma.t("Mantén el dedo para salir a KOReader.") }
    elseif e == "sin_respuesta" then
        return { titulo = Idioma.t("El Hub no contestó"), texto = Idioma.t("{motivo} Pruebo otra vez en un momento, o toca la pantalla.", { motivo = self.error or Idioma.t("El wifi está conectado, pero el Hub no contestó.") }),
            abajo = Idioma.t("Fecha del Kindle: {fecha}. Mantén el dedo para salir a KOReader.", { fecha = os.date("%Y-%m-%d %H:%M") }) }
    elseif e == "error" then
        return { titulo = Idioma.t("No se pudo"), texto = self.error or Idioma.t("Algo falló. Toca la pantalla para probar otra vez."), abajo = Idioma.t("Mantén el dedo para salir a KOReader.") }
    end
    return { titulo = Idioma.t("Aprueba este Kindle"), texto = Idioma.t("Pidiendo un código…") }
end

function Emparejar:paintTo(bb, x, y)
    self.dimen.x, self.dimen.y = x, y
    local W, H = self.dimen.w, self.dimen.h
    bb:paintRect(x, y, W, H, Blitbuffer.COLOR_WHITE)
    local t = self:textos()
    local ancho = math.floor(W * 0.72)
    local function centrado(w, yy) local s = w:getSize(); w:paintTo(bb, x + math.floor((W - s.w) / 2), y + yy); local h = s.h; w:free(); return h end
    local yy = math.floor(H * 0.14)
    yy = yy + centrado(TextWidget:new{ text = t.titulo, face = Font:getFace("tfont", 26) }, yy) + math.floor(H * 0.05)
    if t.codigo then
        yy = yy + centrado(TextWidget:new{ text = t.codigo, face = Font:getFace("tfont", 64) }, yy) + math.floor(H * 0.05)
    end
    yy = yy + centrado(TextBoxWidget:new{ text = t.texto, face = Font:getFace("cfont", 20), width = ancho, alignment = "center" }, yy)
    if t.abajo then
        local w = TextBoxWidget:new{ text = t.abajo, face = Font:getFace("cfont", 14), width = ancho, alignment = "center", fgcolor = Blitbuffer.COLOR_GRAY_7 }
        local s = w:getSize()
        w:paintTo(bb, x + math.floor((W - s.w) / 2), y + H - s.h - math.floor(H * 0.06))
        w:free()
    end
end

function Emparejar:mostrar(estado)
    self.estado = estado
    UIManager:setDirty(self, "ui")
end

function Emparejar:programar(seg)
    UIManager:unschedule(self.tarea)
    if self.vivo then UIManager:scheduleIn(seg, self.tarea) end
end

--- Lo que toca ahora: pedir un código o preguntar por el de ahora.
function Emparejar:siguiente()
    if not self.vivo then return end
    if self.pendiente then self:preguntar() else self:pedirCodigo() end
end

--- Lee y borra la respuesta JSON del Worker; nil si no se entiende.
local function leerJson(ruta)
    local t = Comun.leerArchivo(ruta)
    os.remove(ruta)
    if not t then return nil end
    local ok, j = pcall(function() return require("json").decode(t) end)
    return ok and type(j) == "table" and j or nil
end

--- Un pedido al Worker (POST si hay cuerpo). Si la red está en otra cosa, vuelve a mirar en un momento.
function Emparejar:pedir(o)
    o.destino, o.tipo, o.siempre = Comun.ruta("emparejar.json"), "json", true
    local n = (self.n or 0) + 1
    self.n = n
    local listo = o.alListo
    o.alListo = function(ok, meta)
        if not self.vivo or self.n ~= n then os.remove(o.destino); return end
        listo(ok, meta, leerJson(o.destino))
    end
    if not Red.bajar(o) then self:programar(OCUPADA_SEG) end
end

--- Pide un código nuevo para su parte (la guardada; solo sin ella inventa otra). El código de antes se olvida.
function Emparejar:pedirCodigo()
    self.pendiente, self.codigo = nil, nil
    local puente, motivo = Comun.puente()
    if not puente then self.error = motivo; return self:mostrar("error") end
    if self.codigos >= CODIGOS_MAX then return self:mostrar("pausa") end
    local parte = self.parte or Emparejar.azar()
    if not parte then self.error = Idioma.t("Este Kindle no pudo inventar su parte de la llave (/dev/urandom). Reinicia el Kindle y prueba otra vez."); return self:mostrar("error") end
    self.parte = parte
    Emparejar.guardar(parte)   -- antes de pedir: si la respuesta se pierde, el próximo pedido va con la misma parte
    self.codigos = self.codigos + 1
    self:pedir{
        url = puente .. "emparejar",
        cabeceras = { ["Content-Type"] = "application/json" },
        cuerpo = require("json").encode({ parte = parte }),
        alListo = function(ok, meta, j)
            local sal = j and tostring(j.sal or "") or ""
            local cod = j and tostring(j.codigo or "") or ""
            if ok and j and j.ok and cod:match("^%d%d%d%d%d%d$") and #sal == 32 and sal:match("^[0-9a-f]+$") then
                self.pendiente = "kdl_" .. parte .. sal
                self.codigo, self.cada = cod, math.max(CADA_MIN, tonumber(j.cada) or 5)
                Emparejar.guardar(parte, sal, cod)
                self:mostrar("codigo")
                return self:programar(self.cada)
            end
            self.codigos = self.codigos - 1   -- no llegó un código: no cuenta para el tope
            return self:fallo(meta, j)
        end,
    }
end

--- ¿Ya lo aprobaron? (con la llave que armó, solo en el encabezado)
function Emparejar:preguntar()
    local puente = Comun.puente()
    if not puente or not self.pendiente then return self:pedirCodigo() end
    self:pedir{
        url = puente .. "emparejar/estado",
        cabeceras = { ["X-Kindle-Llave"] = self.pendiente },
        alListo = function(ok, meta, j)
            if not (ok and j and j.ok) then return self:fallo(meta, j) end
            if j.estado == "listo" then return self:listo(j.menu) end
            if j.estado == "esperando" then
                if tostring(j.codigo or "") ~= self.codigo and tostring(j.codigo or ""):match("^%d%d%d%d%d%d$") then self.codigo = tostring(j.codigo); self:mostrar("codigo") end
                self.cada = math.max(CADA_MIN, tonumber(j.cada) or self.cada or 5)
                if self.estado ~= "codigo" then self:mostrar("codigo") end
                return self:programar(self.cada or 5)
            end
            return self:pedirCodigo()   -- vencido: otro código, solo
        end,
    }
end

--- No llegó lo esperado: dice lo que de verdad pasó (Emparejar.motivo) y vuelve a probar con la MISMA llave o parte. Solo si
--- el Hub dice que la parte o la llave no sirven (400/401) se olvidan, y el próximo pedido inventa otra.
function Emparejar:fallo(meta, j)
    local estado, t = Emparejar.motivo(meta, j, wifiConectado())
    local http = tonumber(meta and meta.codigo)
    if http == 400 or http == 401 then
        self.parte, self.pendiente, self.codigo = nil, nil, nil
        Emparejar.olvidarGuardado()
    end
    if estado == "espera" then
        self.error = t
        self:mostrar("espera")
        return self:programar(ESPERA_SEG)
    end
    if estado == "error" then
        self.error = t and Idioma.t("{motivo} Toca la pantalla para probar otra vez.", { motivo = t }) or nil
    elseif estado == "sin_respuesta" then
        self.error = t
    end
    self:mostrar(estado)
    return self:programar(SIN_RED_SEG)
end

--- Aprobado: la llave queda en pantalla.conf, el menú del perfil en el Kindle y se abre el tablero.
function Emparejar:listo(menu)
    local llave = self.pendiente
    UIManager:unschedule(self.tarea)
    if not Comun.guardarLlave(llave) then   -- sigue con la misma llave (y en disco): un toque vuelve a preguntar y oye «listo» otra vez
        self.error = Idioma.t("No pude guardar la llave en pantalla.conf. Revisa que el Kindle no esté conectado a la computadora y toca la pantalla.")
        return self:mostrar("error")
    end
    self.pendiente, self.parte = nil, nil
    Emparejar.olvidarGuardado()   -- ya está en pantalla.conf
    if menu then Comun.ponerMenu(menu) end
    self:mostrar("listo")
    UIManager:scheduleIn(1, function()
        if not (self.vivo and self.app) then return end
        if Comun.marca() == "" then self.app:abrirVista("configurar") else self.app:abrirTablero() end   -- #1170 T4: familia, al celular
    end)
end

function Emparejar:onToque()
    if self.estado == "pausa" or self.estado == "sin_red" or self.estado == "sin_respuesta" or self.estado == "espera" or self.estado == "error" then
        self.codigos = 0
        self:mostrar("pidiendo")
        self:siguiente()
    end
    return true
end

function Emparejar:onMantener()
    local d
    d = ButtonDialog:new{
        buttons = {
            { { text = Idioma.t("Libros"), callback = function() UIManager:close(d); self.app:abrirLibros() end } },
            { { text = Idioma.t("Salir a KOReader"), callback = function() UIManager:close(d); self.app:salir() end } },
            { { text = Idioma.t("Seguir aquí"), callback = function() UIManager:close(d) end } },
        },
    }
    UIManager:show(d)
    return true
end

function Emparejar:onCloseWidget()
    self.vivo = false
    self.pendiente = nil
    UIManager:unschedule(self.tarea)
    if self.app and self.app.olvidar then self.app:olvidar(self) end
end

return Emparejar
FIN_TABLERO_KOREADER
    cat > "$NUEVO/tablero_mislibros.lua" <<'FIN_TABLERO_KOREADER'
--[[
Tablero · Mis libros desde Drive (Spacio AM, Juan 2-dic-2026, #1170 T7: «Libros de su elección»).
En un Kindle de FAMILIA (el menú de su perfil no trae «marca»: Comun.marca() == ""), los libros que su dueña sube a su
carpeta de Drive «Mis libros» llegan solos a documents/Mis libros, y Libros los muestra como a todos los demás.
· La lista: Worker GET /libros/mios (la llave solo en X-Kindle-Llave) → { ok, carpeta, libros: [{ id, n, b }] }: solo ids,
  nombres limpios (.epub, .pdf o .mobi) y tamaños; el Hub lee SOLO la carpeta de esta llave (apps-script/kindlemislibros.js).
  Se pregunta al abrir el tablero o Libros y cada LISTA_CADA; tras una falla, a los REINTENTO.
· Cada libro nuevo se baja por partes (GET /libros/mio/<id> con X-Libro-Desde: el Kindle solo manda el id; la dirección la
  arma el Hub: decisión 002) a «.<id>.bajando» (oculto: Libros no lo lista) y se sigue donde quedó si algo se corta. Al
  completarse se revisa por dentro (EPUB = zip, PDF = %PDF, MOBI = BOOKMOBI) y toma su nombre; si ya hay uno igual,
  «Nombre (2).epub».
· En segundo plano y sin trabar nada: una bajada a la vez en el proceso hijo de tablero_red.lua, solo con wifi y con
  cargador o batería suficiente (como la Lectura sin internet), y cede ante cualquier toque (espera CALMA segundos sin
  toques; lo que se abre corta la bajada y se retoma después).
· Reintentos: una parte que falla se pide otra vez; tras FALLOS fallas seguidas ese libro espera a la próxima lista. Uno
  que el Hub dice que no está (404), no es un libro (415) o es muy grande (413) no se pide más mientras no cambie.
· Nunca se repite: lo bajado queda anotado por id en mis-libros.json (aunque ella lo borre del Kindle, no vuelve). Lo que
  ella borra de su carpeta de Drive NO se borra del Kindle (este archivo nunca borra un libro terminado).
· Libros dice «Bajando 2 de 5» mientras hay libros en camino (MisLibros.texto) y se arma otra vez cuando llega uno.
Lo marcado «-- PROBAR EN EL KINDLE» no se pudo confirmar leyendo el código de KOReader.
--]]

local Comun = require("tablero_comun")
local Red = require("tablero_red")

local MisLibros = {}
MisLibros.CARPETA = "Mis libros"       -- dentro de documents
MisLibros.LISTA_CADA = 30 * 60         -- cada cuánto se pregunta la lista
MisLibros.REINTENTO = 10 * 60          -- tras una falla de la lista, cuánto esperar
MisLibros.PRIMERA = 20                 -- segundos después de abrir el tablero o Libros antes de empezar
MisLibros.CALMA = 8                    -- segundos sin toques antes de seguir bajando
MisLibros.PAUSA = 2                    -- segundos entre una parte y la siguiente (el Hub atiende 60 pedidos por minuto)
MisLibros.VIGILA = 60                  -- si una bajada se cortó (se abrió otra cosa), se retoma a los tantos segundos
MisLibros.SIN_RED = 60                 -- sin wifi o sin respuesta: cada cuánto se mira otra vez
MisLibros.SIN_ENERGIA = 300            -- sin cargador y con poca batería: cada cuánto se mira otra vez
MisLibros.FALLOS = 3                   -- fallas seguidas de un libro antes de dejarlo para la próxima lista
MisLibros.MAX = 60 * 1024 * 1024       -- el libro más grande (KML_MAX_BYTES_ del Hub)
MisLibros.PARTE = 2 * 1024 * 1024      -- la parte más grande (KML_PARTE_ del Hub)
MisLibros.MAX_LIBROS = 200
local TIPOS = { epub = true, pdf = true, mobi = true }

local memo = nil
local function rutaEstado() return Comun.ruta("mis-libros.json") end
local function lfs() return require("libs/libkoreader-lfs") end
local function tamano(r) local ok, n = pcall(function() return lfs().attributes(r, "size") end); return ok and tonumber(n) or nil end
local function existe(r) local f = r and io.open(r, "rb"); if f then f:close(); return true end; return false end

function MisLibros.carpeta() return Comun.CARPETA_LIBROS .. "/" .. MisLibros.CARPETA end

--- Lo que el Kindle sabe: { lista, bajados = { id → { n, b, t } }, revisado, fallo, fallas = { id → n }, saltar = { id → true },
--- no = { id → bytes } }. JSON en la caché del complemento (nunca se ejecuta).
function MisLibros.estado()
    if memo then return memo end
    local ok, o = pcall(function() return require("json").decode(Comun.leerArchivo(rutaEstado()) or "") end)
    if not ok or type(o) ~= "table" then o = {} end
    for _, k in ipairs({ "lista", "bajados", "fallas", "saltar", "no" }) do if type(o[k]) ~= "table" then o[k] = {} end end
    o.revisado, o.fallo = tonumber(o.revisado) or 0, tonumber(o.fallo) or 0
    memo = o
    return o
end
function MisLibros.guardar()
    local ok, t = pcall(require("json").encode, MisLibros.estado())
    if ok and t then Comun.guardarArchivo(rutaEstado(), t) end
end
function MisLibros.olvidar() memo, MisLibros.ronda, MisLibros.en_curso = nil, nil, nil end   -- para las pruebas

--- Solo un Kindle de familia (el del principal trae la marca Spacio; sin menú del Hub, tampoco).
function MisLibros.activo() return Comun.marca() == "" end

--- Un nombre que se puede poner en documents: una línea, sin carpetas ni caracteres raros, sin punto al inicio, .epub,
--- .pdf o .mobi y de hasta 120 bytes. nil si no sirve.
function MisLibros.nombreOk(n)
    n = tostring(n or "")
    if #n < 6 or #n > 120 or n:find("[%c/\\:%*%?\"<>|]") or n:sub(1, 1) == "." or n:find("..", 1, true) then return nil end
    local ext = n:match("%.(%a+)$")
    if not ext or not TIPOS[ext] then return nil end
    return n
end
--- La respuesta de /libros/mios → la lista limpia (vacía si todavía no hay carpeta) o nil si no se entendió.
function MisLibros.leerLista(texto)
    local ok, j = pcall(function() return require("json").decode(tostring(texto or "")) end)
    if not ok or type(j) ~= "table" or j.ok ~= true then return nil end
    local l, vistos = {}, {}
    for _, x in ipairs(type(j.libros) == "table" and j.libros or {}) do
        if #l >= MisLibros.MAX_LIBROS then break end
        local id, n, b = type(x) == "table" and tostring(x.id or "") or "", type(x) == "table" and MisLibros.nombreOk(x.n), type(x) == "table" and tonumber(x.b)
        if id:match("^[%w_%-]+$") and #id >= 20 and #id <= 80 and n and b and b > 0 and b <= MisLibros.MAX and b == math.floor(b) and not vistos[id] then
            vistos[id] = true
            l[#l + 1] = { id = id, n = n, b = b }
        end
    end
    return l
end
--- Los libros de la lista que faltan: ni bajados, ni dejados para la próxima lista, ni rechazados por el Hub (con ese tamaño).
function MisLibros.pendientes(e)
    e = e or MisLibros.estado()
    local l = {}
    for _, x in ipairs(e.lista) do
        if not e.bajados[x.id] and not e.saltar[x.id] and e.no[x.id] ~= x.b then l[#l + 1] = x end
    end
    return l
end
--- «Bajando 2 de 5» mientras hay libros en camino; nil si no.
function MisLibros.texto()
    local r = MisLibros.ronda
    if not r or r.hechos >= r.total then return nil end
    local Idioma = require("tablero_idioma")
    return Idioma.t("Bajando {n} de {total}", { n = r.hechos + 1, total = r.total })
end

-- ── En segundo plano ──

local function avisar(que)
    local h = MisLibros.host
    if h and h.vivo and h.alMisLibros then pcall(h.alMisLibros, h, que) end
end
function MisLibros.luego(seg)
    local UIManager = require("ui/uimanager")
    MisLibros.tarea = MisLibros.tarea or function() MisLibros.paso() end
    UIManager:unschedule(MisLibros.tarea)
    UIManager:scheduleIn(math.max(0, seg), MisLibros.tarea)
end
function MisLibros.parar()
    if MisLibros.tarea then require("ui/uimanager"):unschedule(MisLibros.tarea) end
end
--- Desde el tablero (al abrir y en cada vuelta) y al abrir Libros: si toca preguntar la lista o falta bajar algo, empieza
--- en un rato. host = la pantalla de ahora (Pantalla o Libros: vivo, toque_t, alMisLibros y, si tiene, lanzar).
function MisLibros.quizas(host)
    if not MisLibros.activo() or not Comun.config() then return false end
    MisLibros.host = host
    if MisLibros.en_curso and os.time() - MisLibros.en_curso < MisLibros.VIGILA then return true end   -- ya hay una bajada en camino
    local e, ahora = MisLibros.estado(), os.time()
    local toca = ahora - e.revisado >= MisLibros.LISTA_CADA and ahora - e.fallo >= MisLibros.REINTENTO
    if toca or #MisLibros.pendientes(e) > 0 then MisLibros.luego(MisLibros.PRIMERA); return true end
    return false
end
--- Lanza un pedido por la pantalla de ahora (Pantalla:lanzar sabe ceder ante lo que se abre) o directo.
local function lanzar(o)
    local h = MisLibros.host
    local listo = o.alListo
    o.alListo = function(ok, meta) MisLibros.en_curso = nil; listo(ok, meta) end
    local lanzado
    if h and h.lanzar then lanzado = h:lanzar("libros", o) else lanzado = Red.bajar(o) end
    MisLibros.en_curso = lanzado and os.time() or nil
    MisLibros.luego(lanzado and MisLibros.VIGILA or 3)
    return lanzado
end

--- Un paso: la lista si está vieja; si no, la próxima parte del próximo libro que falta.
function MisLibros.paso()
    local h = MisLibros.host
    if not (h and h.vivo) or not Comun.config() or not MisLibros.activo() then return end
    local G = require("tablero_guardada")
    if not G.hayRed() then return MisLibros.luego(MisLibros.SIN_RED) end
    if not G.energia() then return MisLibros.luego(MisLibros.SIN_ENERGIA) end
    if Red.pid then return MisLibros.luego(3) end
    local espera = MisLibros.CALMA - (os.time() - (h.toque_t or 0))
    if espera > 0 then return MisLibros.luego(espera) end   -- cede: alguien tocó hace poco
    local e, ahora = MisLibros.estado(), os.time()
    if ahora - e.revisado >= MisLibros.LISTA_CADA and ahora - e.fallo >= MisLibros.REINTENTO then return MisLibros.pedirLista() end
    local it = MisLibros.pendientes(e)[1]
    if not it then
        if MisLibros.ronda then
            local antes = MisLibros.texto()
            MisLibros.ronda = nil
            if antes then avisar("ronda") end
        end
        return
    end
    return MisLibros.bajarParte(it)
end

function MisLibros.pedirLista()
    local cfg = Comun.config()
    local destino = Comun.ruta("mis-libros-lista.json")
    lanzar{
        url = cfg.puente .. "libros/mios",
        cabeceras = Red.cabecerasWorker(cfg),
        destino = destino,
        tipo = "json",
        alListo = function(ok, meta)
            local e = MisLibros.estado()
            local l = ok and MisLibros.leerLista(Comun.leerArchivo(destino)) or nil
            os.remove(destino)
            if not l then
                e.fallo = os.time(); MisLibros.guardar()
                return MisLibros.luego(tonumber(meta and meta.codigo) and MisLibros.REINTENTO or MisLibros.SIN_RED)
            end
            e.lista, e.revisado, e.fallo, e.fallas, e.saltar = l, os.time(), 0, {}, {}
            MisLibros.guardar()
            local faltan, antes = #MisLibros.pendientes(e), MisLibros.texto()
            local r = MisLibros.ronda
            if faltan > 0 then MisLibros.ronda = { total = (r and r.hechos or 0) + faltan, hechos = r and r.hechos or 0 }
            else MisLibros.ronda = nil end
            if MisLibros.texto() ~= antes then avisar("ronda") end   -- solo si cambió lo que dice Libros (cada repintada es un parpadeo)
            MisLibros.luego(MisLibros.PAUSA)
        end,
    }
end

--- Suma la parte bajada al final del libro a medias (que tiene que medir justo «desde»). true si quedó bien.
local function anexar(tmp, parte, desde)
    if (tamano(tmp) or 0) ~= desde then return false end
    local datos = Comun.leerArchivo(parte)
    if not datos or #datos == 0 then return false end
    local f = io.open(tmp, "ab")
    if not f then return false end
    local ok = f:write(datos)
    f:close()
    return ok ~= nil and tamano(tmp) == desde + #datos
end
--- ¿El archivo es de su tipo por dentro? EPUB = zip («PK\3\4»), PDF = «%PDF» en el primer KB, MOBI = «BOOKMOBI» en el byte 60.
function MisLibros.formatoOk(ruta, nombre)
    local ext = tostring(nombre or ""):match("%.(%a+)$")
    local f = io.open(ruta, "rb")
    if not f then return false end
    local c = f:read(1024) or ""
    f:close()
    if ext == "epub" then return c:sub(1, 4) == "PK\3\4" end
    if ext == "pdf" then return c:find("%PDF", 1, true) ~= nil end
    if ext == "mobi" then return c:sub(61, 68) == "BOOKMOBI" end
    return false
end
--- Una ruta libre en la carpeta para ese nombre: «Nombre.epub» o «Nombre (2).epub»…
function MisLibros.rutaLibre(dir, nombre)
    local base, ext = nombre:match("^(.*)(%.%a+)$")
    local r = dir .. "/" .. nombre
    local i = 2
    while existe(r) and i < 100 do r = dir .. "/" .. base .. " (" .. i .. ")" .. ext; i = i + 1 end
    return r
end

local function libroListo(it, tmp)
    local e = MisLibros.estado()
    if not MisLibros.formatoOk(tmp, it.n) then
        os.remove(tmp)
        e.no[it.id] = it.b
        MisLibros.guardar()
        return MisLibros.luego(MisLibros.PAUSA)
    end
    local final = MisLibros.rutaLibre(MisLibros.carpeta(), it.n)
    if not os.rename(tmp, final) then
        e.fallas[it.id] = (e.fallas[it.id] or 0) + 1
        if e.fallas[it.id] >= MisLibros.FALLOS then e.saltar[it.id] = true end
        MisLibros.guardar()
        return MisLibros.luego(MisLibros.SIN_RED)
    end
    e.bajados[it.id] = { n = final:match("[^/]*$"), b = it.b, t = os.time() }
    e.fallas[it.id] = nil
    MisLibros.guardar()
    if MisLibros.ronda then MisLibros.ronda.hechos = MisLibros.ronda.hechos + 1 end
    avisar("libro")
    MisLibros.luego(MisLibros.PAUSA)
end

--- La próxima parte de ese libro (desde lo que ya tiene el archivo a medias).
function MisLibros.bajarParte(it)
    local cfg = Comun.config()
    local dir = MisLibros.carpeta()
    if lfs().attributes(dir, "mode") ~= "directory" then lfs().mkdir(dir) end
    local tmp = dir .. "/." .. it.id .. ".bajando"
    local tiene = tamano(tmp) or 0
    if tiene > it.b then os.remove(tmp); tiene = 0 end   -- el libro cambió en su carpeta: se empieza otra vez
    if tiene == it.b then return libroListo(it, tmp) end
    local destino = Comun.ruta("mis-libros.parte")
    lanzar{
        url = cfg.puente .. "libros/mio/" .. it.id,
        cabeceras = Red.cabecerasWorker(cfg, { ["X-Libro-Desde"] = tostring(tiene) }),
        destino = destino,
        tipo = "libro",
        valido = function(r) return (tamano(r) or 0) > 0 end,
        alListo = function(ok, meta)
            local e = MisLibros.estado()
            local codigo = meta and meta.codigo
            local n = tamano(destino) or 0
            local esperado = math.min(MisLibros.PARTE, it.b - tiene)
            if ok and tonumber(meta.libro_desde) == tiene and tonumber(meta.libro_total) == it.b and n > 0 and n <= esperado and anexar(tmp, destino, tiene) then
                os.remove(destino)
                if e.fallas[it.id] then e.fallas[it.id] = nil; MisLibros.guardar() end
                if tiene + n >= it.b then return libroListo(it, tmp) end
                return MisLibros.luego(MisLibros.PAUSA)
            end
            os.remove(destino)
            if not tonumber(codigo) then return MisLibros.luego(MisLibros.SIN_RED) end   -- sin red: se sigue donde quedó
            if codigo == "404" or codigo == "413" or codigo == "415" then
                os.remove(tmp)
                e.no[it.id] = it.b
                if MisLibros.ronda then MisLibros.ronda.total = math.max(MisLibros.ronda.hechos, MisLibros.ronda.total - 1); avisar("ronda") end
            else
                e.fallas[it.id] = (e.fallas[it.id] or 0) + 1
                if e.fallas[it.id] >= MisLibros.FALLOS then e.saltar[it.id] = true end
            end
            MisLibros.guardar()
            MisLibros.luego(MisLibros.PAUSA)
        end,
    }
end

return MisLibros
FIN_TABLERO_KOREADER
    cat > "$NUEVO/tablero_idioma.lua" <<'FIN_TABLERO_KOREADER'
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
FIN_TABLERO_KOREADER
    rm -rf "$PLUG.viejo"
    [ -d "$PLUG" ] && mv "$PLUG" "$PLUG.viejo"
    mv "$NUEVO" "$PLUG" && rm -rf "$PLUG.viejo"
    echo "Complemento: $(ls "$PLUG" | wc -l) archivos."
    # 2. La carpeta del tablero (entera, aunque no estuviera; no necesita KUAL)
    mkdir -p "$EXT/bin" "$EXT/config" "$EXT/cache"
    cat > "$EXT/config.xml.nuevo" <<'FIN_CONFIG_SPACIO'
<?xml version="1.0" encoding="UTF-8"?>
<extension>
	<information>
		<name>Pantalla Spacio</name>
		<version>1.0</version>
		<author>Spacio AM</author>
		<id>pantalla-spacio</id>
	</information>
	<menus>
		<menu type="json" dynamic="true">menu.json</menu>
	</menus>
</extension>
FIN_CONFIG_SPACIO
    mv "$EXT/config.xml.nuevo" "$EXT/config.xml"
    cat > "$EXT/bin/tablero.sh.nuevo" <<'FIN_TABLERO_SPACIO'
#!/bin/sh
# Tablero Spacio (Juan, 29-nov-2026): mientras el Kindle CARGA no se duerme y rota el Tablero (TABLERO_MIN) y el Arte
# (ARTE_MIN); al desconectar el cargador lo deja como siempre (al dormirse, pantalla.sh pinta la pantalla de bloqueo:
# elige «Reposo» en Ajustes → Kindle). Con batería este script no hace nada.
# Shell POSIX para el sh de busybox del Kindle. Usa lo mismo que pantalla.sh (curl, eips, lipc) y, para el Arte, FBInk
# (lo trae KOReader: /mnt/us/koreader/fbink) porque eips no pinta JPG.
# La llave vive solo en config/pantalla.conf y viaja solo en el encabezado X-Kindle-Llave hacia el Worker; la obra se
# baja DIRECTO del museo, sin llave.
#   tablero.sh encender | apagar | probar | estado | arranque_si | arranque_no | actualizar | instalar
#   tablero.sh vigilar   (lo corre «encender» en segundo plano)
# Ronda 5 (Juan, 29-nov: «KOReader como pantalla por defecto»): con config/koreader.auto (lo pone el complemento de
# KOReader «Tablero Spacio» o su instalador) este vigilante ABRE KOReader al prender el Kindle (arranque_si: upstart) y
# cada vez que se conecta el cargador, y ya no pinta la rotación él mismo: la hace el complemento. Mientras KOReader está
# abierto, este script no pinta nada nunca (ni sin koreader.auto). Sin koreader.auto y sin KOReader, todo como antes.
# Actualización automática (Juan, 29-nov: «actualizar los archivos del Kindle sin que yo haga la conexión y mande el
# archivo»): al prender, al conectar el cargador y cada hora el vigilante baja de hub.spacioam.com/kindle/ota/ el
# aviso de versión firmado y, si hay una más nueva, la instala (ota_*, más abajo).
# Ronda 7 · Sistema (Juan, 29-nov: «cuando está abierto el tablero y conecto a la computadora no lo reconoce»): mientras
# KOReader corre, su koreader.sh detiene volumd (no puede prestarle /mnt/us a la computadora: KOReader vive ahí). Este
# vigilante escucha com.lab126.hal (usbPlugIn / usbConfigured: una COMPUTADORA; un cargador no los manda) y mira el USB
# del Kindle (/sys/class/udc/*/state = configured); lo anota en /var/tmp (en la memoria: /mnt/us se presta). El
# complemento de KOReader ve la marca, guarda el libro y cierra KOReader limpio; el Kindle entra a su modo USB. Mientras
# está la computadora aquí no se toca nada de /mnt/us, y al desconectar se abre otra vez el tablero. Con la computadora
# conectada tampoco se abre KOReader «al cargar». El cargador sigue igual que siempre.
# Lo marcado «# PROBAR EN EL KINDLE» no está confirmado en un Paperwhite 2 con 5.12.

# Cuando lo llama KOReader (Buscar actualización, Ajustes…) hereda sus librerías (LD_LIBRARY_PATH de koreader/libs) y el
# curl del Kindle falla con código 000 (Juan, 30-nov: «no se pudo bajar el aviso de versión (código 000)»): siempre limpio.
# Decisión 001 (docs/decisiones/001-kindle-libreria-limpia.md)
unset LD_LIBRARY_PATH LD_PRELOAD
DIR=$(cd "$(dirname "$0")/.." && pwd)
RAIZ=$(cd "$DIR/../.." && pwd)
CONF="$DIR/config/pantalla.conf"
CACHE="$DIR/cache"
TAB="$CACHE/tablero.png"
PIE="$CACHE/arte-pie.png"
ARTE="$CACHE/arte.jpg"
TMP="$CACHE/tablero-nuevo"
CAB="$CACHE/tablero-cabeceras.txt"
REG="$CACHE/registro.txt"
PIDF="$CACHE/tablero.pid"
ACTIVO="$CACHE/tablero.activo"
UPSTART=/etc/upstart/tablero-spacio.conf
AUTO="$DIR/config/koreader.auto"
KOREADER=/mnt/us/koreader/koreader.sh
# La computadora (Ronda 7): en /var/tmp (tmpfs), no en /mnt/us. TABLERO_TMP y TABLERO_UDC solo los cambian las pruebas.
USB_DIR=${TABLERO_TMP:-/var/tmp}
# Las fuentes de energía del núcleo (enchufado). TABLERO_FUENTES solo lo cambian las pruebas.
FUENTES=${TABLERO_FUENTES:-/sys/class/power_supply}
USB_UDC=${TABLERO_UDC:-/sys/class/udc}
USB_ESTADO="$USB_DIR/tablero-usb"
USB_CERRO="$USB_DIR/tablero-usb-cerro"
USB_OIDO="$USB_DIR/tablero-usb-oido.pid"
mkdir -p "$CACHE" 2>/dev/null

# ── Configuración: se LEE línea por línea (nunca se ejecuta el archivo) ──
leer() {
	[ -f "$CONF" ] || return 0
	sed -n "s/^$1=//p" "$CONF" | tail -n 1 | tr -d '\r"'"'"' '
}
numero() { case "$1" in ''|*[!0-9]*) echo "$2" ;; *) echo "$1" ;; esac; }
cargar() {
	PUENTE=$(leer PUENTE)
	LLAVE=$(leer LLAVE)
	ANCHO=$(numero "$(leer ANCHO)" 758)
	ALTO=$(numero "$(leer ALTO)" 1024)
	TABLERO_MIN=$(numero "$(leer TABLERO_MIN)" 3)
	ARTE_MIN=$(numero "$(leer ARTE_MIN)" 5)
	ESPERA_WIFI=$(numero "$(leer ESPERA_WIFI)" 40)
	ESPERA_ARRANQUE=$(numero "$(leer ESPERA_ARRANQUE)" 25)
	elegir_ca
	FBINK=""
	for f in "$(leer FBINK)" /var/local/kmc/bin/fbink /mnt/us/koreader/fbink /mnt/us/libkh/bin/fbink /usr/bin/fbink; do
		[ -n "$f" ] && [ -x "$f" ] && { FBINK="$f"; break; }
	done
}

# ── Certificados (Kindle viejo, 2-dic-2026): el firmware 5.6.1.1 trae raíces viejas y su curl no confía en el Worker
# ni en el Hub. Se usa un paquete de certificados al día: el de CA= (si el archivo existe), el de KOReader o el
# config/cacert.pem que trae el paquete del Kindle viejo. Nunca -k ni --insecure.
# Decisión 008 (docs/decisiones/008-kindle-certificados-propios.md)
# La raíz que le faltaba al Kindle viejo (Juan, 4-dic-2026: «no actualiza, código 000»). El Hub y el Worker (Cloudflare,
# Google Trust Services) mandan su cadena hasta «GTS Root R1 firmada por GlobalSign Root CA». El curl de un Kindle viejo
# (OpenSSL sin «alternative chains») sigue esa cadena y necesita GlobalSign Root CA, que ya no está en los paquetes de
# Mozilla de hoy (ni en el de KOReader ni en cacert.pem): no confía y curl da 000. Se agrega solo esta raíz pública, tal
# cual, al paquete elegido. SHA-256 EB:D4:10:40:E4:BB:3E:C7:42:C9:E3:81:D3:1E:F2:A4:1A:48:B6:68:5C:96:E7:CE:F3:C1:DF:6C:D4:33:1C:99,
# vence el 28-ene-2028. Decisión 008 (docs/decisiones/008-kindle-certificados-propios.md)
raiz_globalsign() {
	cat <<'PEM'
-----BEGIN CERTIFICATE-----
MIIDdTCCAl2gAwIBAgILBAAAAAABFUtaw5QwDQYJKoZIhvcNAQEFBQAwVzELMAkG
A1UEBhMCQkUxGTAXBgNVBAoTEEdsb2JhbFNpZ24gbnYtc2ExEDAOBgNVBAsTB1Jv
b3QgQ0ExGzAZBgNVBAMTEkdsb2JhbFNpZ24gUm9vdCBDQTAeFw05ODA5MDExMjAw
MDBaFw0yODAxMjgxMjAwMDBaMFcxCzAJBgNVBAYTAkJFMRkwFwYDVQQKExBHbG9i
YWxTaWduIG52LXNhMRAwDgYDVQQLEwdSb290IENBMRswGQYDVQQDExJHbG9iYWxT
aWduIFJvb3QgQ0EwggEiMA0GCSqGSIb3DQEBAQUAA4IBDwAwggEKAoIBAQDaDuaZ
jc6j40+Kfvvxi4Mla+pIH/EqsLmVEQS98GPR4mdmzxzdzxtIK+6NiY6arymAZavp
xy0Sy6scTHAHoT0KMM0VjU/43dSMUBUc71DuxC73/OlS8pF94G3VNTCOXkNz8kHp
1Wrjsok6Vjk4bwY8iGlbKk3Fp1S4bInMm/k8yuX9ifUSPJJ4ltbcdG6TRGHRjcdG
snUOhugZitVtbNV4FpWi6cgKOOvyJBNPc1STE4U6G7weNLWLBYy5d4ux2x8gkasJ
U26Qzns3dLlwR5EiUWMWea6xrkEmCMgZK9FGqkjWZCrXgzT/LCrBbBlDSgeF59N8
9iFo7+ryUp9/k5DPAgMBAAGjQjBAMA4GA1UdDwEB/wQEAwIBBjAPBgNVHRMBAf8E
BTADAQH/MB0GA1UdDgQWBBRge2YaRQ2XyolQL30EzTSo//z9SzANBgkqhkiG9w0B
AQUFAAOCAQEA1nPnfE920I2/7LqivjTFKDK1fPxsnCwrvQmeU79rXqoRSLblCKOz
yj1hTdNGCbM+w6DjY1Ub8rrvrTnhQ7k4o+YviiY776BQVvnGCv04zcQLcFGUl5gE
38NflNUVyRRBnMRddWQVDf9VMOyGj/8N7yy5Y0b2qvzfvGn9LhJIZJrglfCm7ymP
AbEVtQwdpf5pLGkkeB6zpxxxYu7KyJesF12KwvhHhm4qxFYxldBniYUr+WymXUad
DKqC5JlR3XC321Y9YeRq4VzW9v493kHMB65jUr9TU/Qr6cf9tveCX4XSQRjbgbME
HMUfpIBvFSDJ3gyICh3WZlXi/EjJKSZp4A==
-----END CERTIFICATE-----
PEM
}
elegir_ca() {
	CA=""; CA_ORIGEN=""
	for c in "$(leer CA)" "$RAIZ/koreader/data/ca-bundle.crt" "$DIR/config/cacert.pem"; do
		[ -n "$c" ] && [ -s "$c" ] && { CA_ORIGEN="$c"; break; }
	done
	[ -n "$CA_ORIGEN" ] || return 0   # sin paquete: el del sistema (que todavía trae GlobalSign Root CA)
	CA="$CA_ORIGEN"
	# cache/ca-spacio.pem = el paquete elegido + raiz_globalsign; se rehace si falta o si cambió el paquete o este archivo.
	J="$DIR/cache/ca-spacio.pem"
	if [ ! -s "$J" ] || [ "$CA_ORIGEN" -nt "$J" ] || [ "$DIR/bin/tablero.sh" -nt "$J" ]; then
		mkdir -p "$DIR/cache" 2>/dev/null
		{ cat "$CA_ORIGEN"; echo; raiz_globalsign; } > "$J.tmp" 2>/dev/null && mv "$J.tmp" "$J"
	fi
	grep -q "BEGIN CERTIFICATE" "$J" 2>/dev/null && CA="$J"
}
# Por qué no se pudo bajar, en palabras: con -w '%{http_code}' curl dice 000 en toda falla de red, que no dice nada.
# $1 = lo que devolvió curl, $2 = el código HTTP. Con un error de certificado, si el año del Kindle es de antes de 2026,
# la causa es la fecha (un certificado «todavía no vale»). Nunca dice «código 000» (Juan, 5-dic-2026: lo veía en los dos
# Kindle y no dice nada): dice la causa y, entre paréntesis, el número del error de curl para el registro.
porque() {
	case "$1" in
		0) echo "código $2" ;;
		6) echo "no se encuentra el servidor: revisa el wifi (error 6 de curl)" ;;
		7) echo "no se pudo conectar con el servidor (error 7 de curl)" ;;
		28) echo "el servidor tardó demasiado (error 28 de curl)" ;;
		35) echo "falló la conexión segura (error 35 de curl)" ;;
		51|58|60|77)
			if [ "$(date +%Y)" -lt 2026 ] 2>/dev/null; then echo "la fecha del Kindle está mal ($(date +%Y-%m-%d)): corrígela y prueba otra vez (error $1 de curl)"
			else echo "el Kindle no confía en el certificado del servidor (error $1 de curl)"; fi ;;
		*) if [ "${2:-000}" = "000" ]; then echo "no hubo respuesta del servidor (error $1 de curl)"; else echo "código $2, error $1 de curl"; fi ;;
	esac
}
# Toda bajada por https pasa por aquí (con el paquete de certificados, si hay).
traer() {
	if [ -n "$CA" ]; then curl --cacert "$CA" "$@"; else curl "$@"; fi
}

anotar() {
	echo "$(date '+%Y-%m-%d %H:%M:%S') tablero: $*" >> "$REG"
	if [ "$(wc -c < "$REG")" -gt 100000 ]; then tail -n 200 "$REG" > "$REG.tmp" && mv "$REG.tmp" "$REG"; fi
}
# SILENCIO=1 (lo usa el complemento de KOReader): solo al registro, sin escribir con eips encima de KOReader.
aviso() { if [ -z "$SILENCIO" ]; then eips 1 37 "                                                  " >/dev/null 2>&1; eips 1 37 "$1" >/dev/null 2>&1; fi; anotar "$1"; }

# ── KOReader como pantalla por defecto ──
koreader_corre() { pidof reader.lua >/dev/null 2>&1; }
auto_koreader() { [ -f "$AUTO" ] && [ -x "$KOREADER" ]; }
# Como el botón «Start KOReader» de su extensión de KUAL (platform/kindle/extensions/koreader/menu.json).
# PROBAR EN EL KINDLE: que arranque bien lanzado desde aquí (en segundo plano, con el sistema del Kindle prendido).
lanzar_koreader() {
	anotar "abro KOReader"
	ota_lanzado
	( cd /mnt/us/koreader && nohup "$KOREADER" --kual >/dev/null 2>&1 & )
}

llave_ok() { echo "$LLAVE" | grep -Eq '^kdl_[a-f0-9]{64}$'; }
estado_powerd() { lipc-get-prop com.lab126.powerd status 2>/dev/null; }
# El cargador puesto (Juan, 2-dic-2026: «aunque esté conectado… se bloquea la pantalla»): cargando («Charging: Yes» de
# powerd) o lleno con el cable todavía puesto (lleno, powerd dice «Charging: No» y el Kindle se dormía). Lo segundo lo
# dice el núcleo: un cargador USB o de pared «online», o la batería en Charging, Full o «Not charging»; lo mismo que mira
# Comun.enchufado() del complemento de KOReader. Es la única que pregunta por el cargador (hay un check).
# PROBAR EN EL KINDLE: qué hay en /sys/class/power_supply de este modelo y qué dice con el cable puesto y lleno.
enchufado() {
	estado_powerd | grep -q "Charging: Yes" && return 0
	for ENCH_F in "$FUENTES"/*; do
		[ -d "$ENCH_F" ] || continue
		case "$(cat "$ENCH_F/status" 2>/dev/null)" in Charging|Full|"Not charging") return 0 ;; esac
		case "$(cat "$ENCH_F/type" 2>/dev/null)" in USB*|Mains) [ "$(cat "$ENCH_F/online" 2>/dev/null)" = "1" ] && return 0 ;; esac
	done
	return 1
}
# La versión OTA instalada del complemento (Juan, 2-dic-2026: el Hub comprueba que cada cambio llegó a los dos Kindle);
# solo dígitos, vacía si no hay (entonces no va el encabezado X-Kindle-Version).
version_tablero() { sed -n 's/.*version *= *\([0-9][0-9]*\).*/\1/p' "$RAIZ/koreader/plugins/tablero.koplugin/tablero_version.lua" 2>/dev/null | head -n 1; }
bateria() { numero "$(lipc-get-prop com.lab126.powerd battLevel 2>/dev/null)" ""; }
# ¿Hay red? (Juan, 5-dic-2026: «se conecta al internet, pero al actualizar dice que no tiene internet»). Con KOReader
# abierto, lo que dice el sistema del Kindle (cmState) no siempre es lo que ve KOReader, que mira la tarjeta de red. Basta
# una de tres: cmState CONNECTED, KOReader dice que está conectado (OTA_KO_RED=1, lo pone «Buscar actualización») o el
# núcleo tiene una ruta por defecto (/proc/net/route). Igual nunca se decide «sin wifi» sin probar: ver ota_buscar.
wifi_listo() {
	lipc-get-prop com.lab126.wifid cmState 2>/dev/null | grep -q CONNECTED && return 0
	[ "$OTA_KO_RED" = "1" ] && return 0
	ruta_red
}
ruta_red() { awk 'NR > 1 && $2 == "00000000" { si = 1 } END { exit !si }' "${TABLERO_RUTAS:-/proc/net/route}" 2>/dev/null; }
# Cómo ve la red este Kindle, en una línea corta: va al registro y, por el complemento, al Hub (cache/ota/red.txt).
red_estado() {
	RED_CM=$(lipc-get-prop com.lab126.wifid cmState 2>/dev/null | tr 'A-Z' 'a-z' | tr -cd 'a-z_' | cut -c1-12)
	RED_KO=no; [ "$OTA_KO_RED" = "1" ] && RED_KO=si
	RED_RUTA=no; ruta_red && RED_RUTA=si
	echo "cm=${RED_CM:-nada} ko=$RED_KO ruta=$RED_RUTA"
}
# Espera el wifi sin prenderlo ni apagarlo (enchufado, el Kindle lo deja prendido).
esperar_wifi() {
	n=0
	while [ "$n" -lt "$ESPERA_WIFI" ]; do wifi_listo && return 0; sleep 1; n=$((n + 1)); done
	return 1
}
es_png() { [ "$(head -c 8 "$1" 2>/dev/null | od -An -tx1 | tr -d ' \n')" = "89504e470d0a1a0a" ]; }
es_jpg() { [ "$(head -c 3 "$1" 2>/dev/null | od -An -tx1 | tr -d ' \n')" = "ffd8ff" ]; }
# Un encabezado de la respuesta (sin mirar mayúsculas: por HTTP/2 llegan en minúsculas).
cabecera() { grep -i "^x-$1:" "$CAB" 2>/dev/null | tail -n 1 | sed 's/^[^:]*: *//' | tr -d '\r'; }
# Los minutos que manda el Hub (Ajustes) mandan sobre los del archivo.
minutos_del_hub() {
	t=$(numero "$(cabecera Rotar-Tablero | tr -d ' ')" ""); a=$(numero "$(cabecera Rotar-Arte | tr -d ' ')" "")
	[ -n "$t" ] && [ "$t" -ge 1 ] && TABLERO_MIN=$t
	[ -n "$a" ] && [ "$a" -ge 1 ] && ARTE_MIN=$a
}

# ── ¿El cable es de una computadora o de un cargador? (Ronda 7) ──
# El USB del Kindle reconocido por una computadora. PROBAR EN EL KINDLE: que el Paperwhite 2 (kernel 3.0) tenga esta carpeta.
usb_udc() {
	for f in "$USB_UDC"/*/state; do
		[ -r "$f" ] && grep -qi '^configured' "$f" 2>/dev/null && return 0
	done
	return 1
}
usb_pc() { [ -f "$USB_ESTADO" ] || usb_udc; }
# En segundo plano: lo que dice el sistema del Kindle de su USB. PROBAR EN EL KINDLE: los nombres de los eventos de
# com.lab126.hal (KOReader los llama «plugged in to host»; usbConfigured puede no existir: entonces nunca llega).
usb_oir() {
	while :; do
		lipc-wait-event -m -s 0 com.lab126.hal usbPlugIn,usbPlugOut,usbConfigured,usbUnconfigured 2>/dev/null | while read -r ev resto; do
			case "$ev" in
				usbPlugIn|usbConfigured) echo "pc $(date +%s) $ev" > "$USB_ESTADO" ;;
				usbPlugOut|usbUnconfigured) rm -f "$USB_ESTADO" ;;
			esac
		done
		sleep 10
	done
}
usb_parar() {
	[ -f "$USB_OIDO" ] && kill "$(cat "$USB_OIDO")" 2>/dev/null
	rm -f "$USB_OIDO"
	pkill -f 'lipc-wait-event -m -s 0 com.lab126.hal' >/dev/null 2>&1
}
usb_empezar() {
	usb_parar
	usb_oir &
	echo $! > "$USB_OIDO"
}
# Una vuelta del vigilante ($1 = 1 si carga). Devuelve 1 si en esta vuelta no se hace nada más:
# · con la computadora conectada (KOReader lo cierra el complemento; aquí no se toca /mnt/us, que está prestado);
# · al desconectarla, si KOReader se cerró por ella: se abre otra vez el tablero.
USB_DIJO=""
usb_turno() {
	[ "$1" = "0" ] && [ "$CARGA_ANTES" = "1" ] && rm -f "$USB_ESTADO"   # se desenchufó: ya no hay computadora
	if usb_pc; then
		if [ -z "$USB_DIJO" ]; then USB_DIJO=$(date +%s); anotar "usb: computadora conectada ($(cut -c1-40 "$USB_ESTADO" 2>/dev/null || echo udc))"; fi
		# KOReader se cerró y el Kindle no entró solo a su modo USB (/mnt/us sigue aquí): que Juan vuelva a conectar el cable.
		# PROBAR EN EL KINDLE: si al soltar volumd el Kindle entra solo al modo USB (entonces esto no sale nunca).
		if [ -f "$USB_CERRO" ] && ! koreader_corre && [ -d "$DIR/config" ] && [ $(( $(date +%s) - USB_DIJO )) -ge 25 ] && [ "$USB_DIJO" != "dicho" ]; then
			aviso "Para pasar archivos: desconecta el cable y vuelve a conectarlo."
			USB_DIJO="dicho"
		fi
		PRIMERA=0; CARGA_ANTES=$1
		return 1
	fi
	USB_DIJO=""
	if [ -f "$USB_CERRO" ]; then
		[ -d "$DIR/config" ] || { PRIMERA=0; CARGA_ANTES=$1; return 1; }   # /mnt/us todavía no vuelve
		rm -f "$USB_CERRO"
		anotar "usb: se desconectó la computadora; abro otra vez el tablero"
		koreader_corre || lanzar_koreader
		PRIMERA=0; CARGA_ANTES=$1
		return 1
	fi
	return 0
}

# ── Mientras carga: no dormirse (y avisarle a pantalla.sh que no pinte encima) ──
no_dormir() {
	lipc-set-prop com.lab126.powerd preventScreenSaver 1 >/dev/null 2>&1
	echo $$ > "$ACTIVO"
}
dejar_dormir() {
	lipc-set-prop com.lab126.powerd preventScreenSaver 0 >/dev/null 2>&1
	rm -f "$ACTIVO"
}

# ── Bajar del Worker. La llave va SOLO en el encabezado. ──
pedir() {   # $1 = ruta del Worker («» o «arte»), $2 = archivo de salida, $3 = vista (opcional)
	if [ -z "$PUENTE" ] || ! llave_ok; then anotar "falta PUENTE o LLAVE en config/pantalla.conf"; return 2; fi
	rm -f "$TMP" "$CAB"
	set -- "$1" "$2" "$3" -s -m 110 --connect-timeout 30 -o "$TMP" -D "$CAB" -w '%{http_code}' -H "X-Kindle-Llave: $LLAVE" -H "X-Kindle-Bateria: $(bateria)" -H "X-Kindle-Cargando: 1"
	RUTA=$1; SALIDA=$2; VISTA=$3; shift 3
	[ -n "$VISTA" ] && set -- "$@" -H "X-Kindle-Vista: $VISTA"
	VER=$(version_tablero); [ -n "$VER" ] && set -- "$@" -H "X-Kindle-Version: $VER"
	CODIGO=$(traer "$@" "${PUENTE}${RUTA}?ancho=${ANCHO}&alto=${ALTO}" 2>>"$REG"); RC=$?
	case "$CODIGO" in
		200) es_png "$TMP" || { anotar "lo que bajó de ${RUTA:-tablero} no es un PNG"; return 1; }
			mv "$TMP" "$SALIDA"; minutos_del_hub; return 0 ;;
		204) minutos_del_hub; anotar "${RUTA:-tablero}: nada que mostrar todavía"; return 3 ;;
		401) anotar "la llave no sirve (revocada o mal copiada): crea otra en Ajustes → Kindle"; return 2 ;;
		*) anotar "${RUTA:-tablero}: no se pudo bajar ($(porque "$RC" "$CODIGO"))"; return 1 ;;
	esac
}
mostrar_tablero() {
	koreader_corre && return 1   # KOReader manda: no se pinta encima
	pedir "" "$TAB" tablero || [ -f "$TAB" ] || return 1
	eips -f -g "$TAB" >/dev/null 2>&1
}
# La obra: el pie (PNG del Hub) a pantalla completa y encima la imagen del museo, centrada a la derecha del pie.
mostrar_arte() {
	koreader_corre && return 1
	pedir "arte" "$PIE" || return 1
	URL=$(cabecera Arte-Url | tr -d ' '); RESPALDO=$(cabecera Arte-Respaldo | tr -d ' ')
	# 29-nov: el museo le niega la obra al Kindle (403, «IIIF allowlist»). La obra ya viene lista desde el Hub: girada, en
	# 16 grises con tramado y con su pie, a pantalla completa (hub.spacioam.com/arte/<id>.png). Sin llave y sin FBInk.
	case "$URL" in https://hub.spacioam.com/arte/*.png)
		rm -f "$ARTE.png"
		traer -s -L -m 90 --connect-timeout 30 -o "$ARTE.png" "$URL" 2>>"$REG"
		es_png "$ARTE.png" || { anotar "no se pudo bajar la obra del Hub"; return 1; }
		eips -f -g "$ARTE.png" >/dev/null 2>&1
		anotar "arte: $(cabecera Arte-Titulo | cut -c1-80)"
		return 0 ;;
	esac
	[ -n "$FBINK" ] || { anotar "sin FBInk no hay Arte (instala KOReader o pon FBINK= en pantalla.conf)"; return 1; }
	case "$URL" in https://www.artic.edu/iiif/2/*) ;; *) anotar "la dirección de la obra no es del museo"; return 1 ;; esac
	rm -f "$ARTE"
	# Sin llave: al museo no va ningún encabezado nuestro.
	traer -s -L -m 60 --connect-timeout 20 -o "$ARTE" "$URL" 2>>"$REG"
	if ! es_jpg "$ARTE"; then
		anotar "el museo no dio la obra en gris; pruebo el respaldo"   # PROBAR EN EL KINDLE: que AIC acepte /90/gray.jpg
		case "$RESPALDO" in https://www.artic.edu/iiif/2/*) traer -s -L -m 60 --connect-timeout 20 -o "$ARTE" "$RESPALDO" 2>>"$REG" ;; esac
		es_jpg "$ARTE" || { anotar "no se pudo bajar la obra"; return 1; }
	fi
	eips -f -g "$PIE" >/dev/null 2>&1
	# PROBAR EN EL KINDLE: opciones de FBInk -g (file, halign, valign, x, dither) y -f (refresco completo).
	"$FBINK" -q -f -g file="$ARTE",halign=CENTER,valign=CENTER,x=26,dither >/dev/null 2>&1 \
		|| "$FBINK" -q -f -g file="$ARTE",halign=CENTER,valign=CENTER,x=26 >/dev/null 2>&1
	anotar "arte: $(cabecera Arte-Titulo | cut -c1-80)"
	return 0
}
# Espera $1 segundos o hasta que desconecten el cargador. Si el Kindle igual se va a suspender, programa su reloj
# interno para despertar a tiempo (como pantalla.sh).
esperar_enchufado() {
	fin=$(( $(date +%s) + $1 ))
	while [ "$(date +%s)" -lt "$fin" ]; do
		enchufado || return 1
		koreader_corre && return 1
		quedan=$(( fin - $(date +%s) )); [ "$quedan" -gt 15 ] && quedan=15
		[ "$quedan" -lt 1 ] && quedan=1
		EV=$(lipc-wait-event -s "$quedan" com.lab126.powerd readyToSuspend 2>/dev/null)
		case "$EV" in
			readyToSuspend*)
				r=$(( fin - $(date +%s) )); [ "$r" -lt 10 ] && r=10
				lipc-set-prop -i com.lab126.powerd rtcWakeup "$r" >/dev/null 2>&1 ;;
		esac
	done
	return 0
}
vigilar() {
	cargar
	echo $$ > "$PIDF"
	trap 'dejar_dormir; usb_parar; rm -f "$PIDF"; exit 0' TERM INT
	anotar "vigilando (tablero $TABLERO_MIN min, arte $ARTE_MIN min, FBInk: ${FBINK:-no})"
	ACT=0
	PRIMERA=1
	CARGA_ANTES=0
	mkdir -p "$OTA"; rm -f "$OTA/releer"   # este vigilante ya corre el tablero.sh de ahora
	usb_empezar
	if [ -n "$DESDE_OTA" ]; then   # vuelve a arrancar tras una actualización: no es un encendido ni un cargador nuevo
		PRIMERA=0; OTA_PRENDIDO=0; enchufado && { CARGA_ANTES=1; OTA_CARGA=1; }
	fi
	while :; do
		C=0; enchufado && C=1
		usb_turno "$C" || { sleep 5; continue; }
		ota_turno "$C"
		if koreader_corre; then
			# KOReader abierto: el complemento hace la rotación y no deja dormir mientras carga. Aquí nada.
			[ "$ACT" = "1" ] && { rm -f "$ACTIVO"; ACT=0; }
			PRIMERA=0; CARGA_ANTES=$C
			sleep 30
			continue
		fi
		if auto_koreader; then
			# Al prender el Kindle (la primera vuelta) y al conectar el cargador (de no cargar a cargar): abre KOReader.
			# Si Juan sale de KOReader a propósito, no se vuelve a abrir hasta el próximo cargador o encendido.
			if [ "$PRIMERA" = "1" ] || { [ "$C" = "1" ] && [ "$CARGA_ANTES" = "0" ]; }; then
				[ "$PRIMERA" = "1" ] && sleep "$ESPERA_ARRANQUE"
				# Un cable recién conectado: la computadora tarda en reconocer al Kindle. Si es una computadora, no se abre
				# KOReader (el Kindle tiene que poder prestarle /mnt/us).
				if [ "$PRIMERA" = "0" ]; then sleep 8; usb_pc && { anotar "usb: es una computadora, no abro KOReader"; CARGA_ANTES=$C; continue; }; fi
				[ "$ACT" = "1" ] && { dejar_dormir; ACT=0; }
				koreader_corre || lanzar_koreader
				PRIMERA=0; CARGA_ANTES=$C
				sleep 60
				continue
			fi
			PRIMERA=0; CARGA_ANTES=$C
			sleep 30
			continue
		fi
		PRIMERA=0; CARGA_ANTES=$C
		if enchufado; then
			if [ "$ACT" = "0" ]; then no_dormir; ACT=1; anotar "enchufado: no se duerme"; fi
			esperar_wifi || anotar "sin wifi: se queda lo último"
			mostrar_tablero
			esperar_enchufado $(( TABLERO_MIN * 60 )) || continue
			if mostrar_arte; then esperar_enchufado $(( ARTE_MIN * 60 )) || continue; fi
		else
			if [ "$ACT" = "1" ]; then dejar_dormir; ACT=0; anotar "con batería: vuelve lo de siempre"; fi
			# PROBAR EN EL KINDLE: no hay evento confirmado de «cargador conectado»; se mira cada 30 s (dormido no corre).
			sleep 30
		fi
	done
}
# ── Actualización automática (Kindle) ──
# Quien revisa la firma (RSA-3072 con la llave pública del complemento), que la versión sea MAYOR que cualquiera ya
# instalada, el sha256 de cada archivo y que cada ruta sea de la lista, hace el respaldo e instala es tablero_ota.lua en el
# LuaJIT de KOReader: el de la versión que YA está instalada, nunca el que recién bajó. Al Hub no va ninguna llave.
# La versión nueva queda «pendiente» hasta que el complemento confirma que arrancó; si no, vuelve sola a la anterior.
KO_DIR="$RAIZ/koreader"
PLUG="$KO_DIR/plugins/tablero.koplugin"
OTA="$CACHE/ota"
OTA_BASE="https://hub.spacioam.com/kindle/ota/"
OTA_ESTADO="$DIR/config/ota.estado"
OTA_CADA=3600        # cada hora (Juan, 30-nov: «¿las actualizaciones no pueden ser automáticas?»; antes una vez al día)
OTA_PRUEBA=180       # segundos que tiene un KOReader nuevo para confirmar la versión nueva
OTA_PRENDIDO=1
OTA_CARGA=0
OTA_DESDE=""
OTA_LANZO=""

# $1 = la carpeta del tablero_ota.lua que se corre (la instalada o la del respaldo); lo demás, NOMBRE=valor para el Lua.
# PROBAR EN EL KINDLE: que el luajit de KOReader corra así, fuera de KOReader (koreader.sh lo usa igual: ./reader.lua).
ota_lua() {
	d=$1; shift
	if [ ! -x "$KO_DIR/luajit" ] || [ ! -f "$d/tablero_ota.lua" ]; then echo "error falta KOReader o su complemento"; return 1; fi
	( cd "$KO_DIR" && env OTA_RAIZ="$RAIZ" "$@" ./luajit -e "package.path='$d/?.lua;'..package.path; os.exit(require('tablero_ota').cli())" ) 2>>"$REG"
}
ota_dato() { sed -n "s/^$1=//p" "$OTA_ESTADO" 2>/dev/null | tail -n 1 | tr -cd '0-9'; }
ota_resultado() {
	echo "$*" > "$OTA/resultado.nuevo" && mv "$OTA/resultado.nuevo" "$OTA/resultado"
	anotar "actualización: $*"
}
# Una búsqueda a la vez (el vigilante y el botón). Un candado de más de 15 min es de una búsqueda que se cortó.
ota_candado() {
	mkdir -p "$OTA"
	mkdir "$OTA/candado" 2>/dev/null && return 0
	t=$(date -r "$OTA/candado" +%s 2>/dev/null || echo 0)
	if [ $(( $(date +%s) - t )) -gt 900 ]; then rmdir "$OTA/candado" 2>/dev/null; mkdir "$OTA/candado" 2>/dev/null && return 0; fi
	return 1
}
# Lo que bajó el complemento de KOReader para esta búsqueda (Ota.prebajar, con LuaSec: la misma red que trae el tablero).
# Si es de hace menos de 15 min se usa antes que curl: en los dos Kindle de la casa curl fallaba y KOReader no (Juan,
# 5-dic-2026). Igual pasa por la firma, el sha256 y la versión (tablero_ota.lua): bajado por quien sea, se revisa igual.
OTA_KO="$OTA/ko"
ko_fresco() {
	[ -s "$OTA_KO/$1" ] || return 1
	t=$(date -r "$OTA_KO/$1" +%s 2>/dev/null || echo 0)
	[ $(( $(date +%s) - t )) -le 900 ]
}
ota_bajar() {   # $1 = archivo del Hub, $2 = destino, $3 = tamaño máximo
	rm -f "$2"; RC=0; CODIGO=""
	n=${1%%\?*}
	if ko_fresco "$n" && [ "$(wc -c < "$OTA_KO/$n")" -le "$3" ] && cp "$OTA_KO/$n" "$2" 2>/dev/null; then OTA_POR=ko; return 0; fi
	OTA_POR=curl
	CODIGO=$(traer -s -L -m 300 --connect-timeout 30 --max-filesize "$3" -o "$2" -w '%{http_code}' "${OTA_BASE}$1" 2>>"$REG"); RC=$?
	[ "$CODIGO" = "200" ] && [ -f "$2" ] && [ "$(wc -c < "$2")" -le "$3" ]
}
# La red en esta búsqueda, para el Hub (el complemento la manda en X-Kindle-Diag): cmState, KOReader, ruta y curl.
ota_red() { echo "$(red_estado) por=${OTA_POR:-nada} curl=${RC:-0}" > "$OTA/red.txt" 2>/dev/null; }
ota_buscar() {
	date +%s > "$OTA/ultima"
	SIN_WIFI=""
	if ! ko_fresco tablero.txt && ! esperar_wifi; then SIN_WIFI=1; anotar "actualización: no veo el wifi ($(red_estado)); pruebo igual"; fi
	if ! ota_bajar "tablero.txt?t=$(date +%s)" "$OTA/tablero.txt" 65536; then
		ota_red
		# «sin wifi» solo si de verdad no hay red: no se ve el wifi Y curl no encontró ni alcanzó el servidor.
		if [ -n "$SIN_WIFI" ] && { [ "$RC" = "6" ] || [ "$RC" = "7" ]; }; then ota_resultado "error sin wifi"
		else ota_resultado "error no se pudo bajar el aviso de versión ($(porque "$RC" "$CODIGO"))"; fi
		return 1
	fi
	R=$(ota_lua "$PLUG" OTA_ORDEN=revisar OTA_MANIFIESTO="$OTA/tablero.txt")
	case "$R" in
		"nueva "*) ;;
		"igual "*) ota_red; ota_resultado "$R"; return 0 ;;
		*) ota_red; ota_resultado "${R:-error no se pudo revisar el aviso}"; return 1 ;;
	esac
	set -- $R
	V=$2; PAQ=$3; TAM=$4
	case "$PAQ" in tablero-[0-9]*.paq) ;; *) ota_resultado "error nombre de paquete raro"; return 1 ;; esac
	case "$TAM" in ''|*[!0-9]*) ota_resultado "error tamaño raro"; return 1 ;; esac
	ota_bajar "$PAQ" "$OTA/paquete" "$TAM" || { ota_red; rm -f "$OTA/paquete"; ota_resultado "error no se pudo bajar la versión $V ($(porque "$RC" "$CODIGO"))"; return 1; }
	ota_red
	KP=$(pidof reader.lua 2>/dev/null | cut -d' ' -f1)
	R=$(ota_lua "$PLUG" OTA_ORDEN=instalar OTA_MANIFIESTO="$OTA/tablero.txt" OTA_PAQUETE="$OTA/paquete" OTA_KO_PID="$KP")
	rm -f "$OTA/paquete"
	case "$R" in "instalada "*) ;; *) ota_resultado "${R:-error no se pudo instalar}"; return 1 ;; esac
	# El tablero.sh nuevo tiene que arrancar; si no, se vuelve atrás ya (con el código del respaldo).
	if [ "$(SILENCIO=1 sh "$DIR/bin/tablero.sh" ota_salud 2>/dev/null)" != "salud ok" ]; then
		ota_volver "el tablero.sh de la versión $V no arranca"
		ota_resultado "error la versión $V no arrancó: volví a la anterior"; return 1
	fi
	rm -f "$OTA/lanzadas"
	echo "$V" > "$OTA/reiniciar"   # el complemento reinicia KOReader (si está abierto) cuando no hay un libro abierto
	echo 1 > "$OTA/releer"         # el vigilante vuelve a arrancar con el tablero.sh nuevo
	reiniciar_pantalla
	ota_resultado "instalada $V"
	return 0
}
ota_actualizar() {
	ota_candado || { anotar "actualización: ya hay una búsqueda en curso"; return 3; }
	ota_buscar; rc=$?
	rmdir "$OTA/candado" 2>/dev/null
	return $rc
}
# Vuelve a la versión anterior con el tablero_ota.lua DEL RESPALDO (el que sí arrancaba).
ota_volver() {
	R=$(ota_lua "$OTA/respaldo/tablero.koplugin" OTA_ORDEN=volver OTA_MOTIVO="$1")
	anotar "vuelta atrás ($1): $R"
	rm -f "$OTA/lanzadas" "$OTA/reiniciar"
	echo 1 > "$OTA/releer"
	OTA_DESDE=""; OTA_LANZO=""
	case "$R" in "vuelta "*) return 0 ;; esac
	sed -i '/^pendiente=/d' "$OTA_ESTADO" 2>/dev/null   # no hay a qué volver: se deja de esperar la confirmación
	return 1
}
# pantalla.sh nuevo: su vigilante se vuelve a lanzar (si lo maneja upstart, upstart lo relanza solo).
reiniciar_pantalla() {
	P="$CACHE/vigilar.pid"
	if [ -f "$P" ] && kill -0 "$(cat "$P")" 2>/dev/null; then
		kill "$(cat "$P")" 2>/dev/null; rm -f "$P"
		[ -f /etc/upstart/pantalla-spacio.conf ] || nohup "$DIR/bin/pantalla.sh" vigilar >/dev/null 2>&1 &
	fi
}
ota_lanzado() {
	[ -n "$(ota_dato pendiente)" ] || return 0
	echo $(( $(cat "$OTA/lanzadas" 2>/dev/null || echo 0) + 1 )) > "$OTA/lanzadas"
	OTA_LANZO=$(date +%s)
}
# La versión pendiente se confirma cuando el complemento arranca. Si un KOReader nuevo (no el que estaba abierto al
# instalar) lleva OTA_PRUEBA segundos sin confirmar, o KOReader no se queda abierto dos veces, vuelve a la anterior.
ota_cuidar() {
	if [ ! -f "$PLUG/tablero_ota.lua" ] && [ -f "$OTA/respaldo/tablero.koplugin/tablero_ota.lua" ]; then ota_volver "faltaba el complemento"; return 0; fi
	P=$(ota_dato pendiente)
	[ -n "$P" ] || { OTA_DESDE=""; return 0; }
	KP=$(pidof reader.lua 2>/dev/null | cut -d' ' -f1)
	if [ -n "$KP" ] && [ "$KP" != "$(ota_dato ko_pid)" ]; then
		[ -n "$OTA_DESDE" ] || OTA_DESDE=$(date +%s)
		[ $(( $(date +%s) - OTA_DESDE )) -ge "$OTA_PRUEBA" ] || return 0
		# El KOReader abierto tiene la versión mala: se cierra y se abre con la anterior. PROBAR EN EL KINDLE
		if ota_volver "KOReader no confirmó la versión $P"; then killall -TERM reader.lua 2>/dev/null; sleep 10; lanzar_koreader; fi
	elif [ -z "$KP" ] && [ -n "$OTA_LANZO" ] && [ $(( $(date +%s) - OTA_LANZO )) -ge 90 ]; then
		if [ "$(cat "$OTA/lanzadas" 2>/dev/null || echo 0)" -ge 2 ]; then
			ota_volver "KOReader no se queda abierto con la versión $P" && auto_koreader && lanzar_koreader
		else
			lanzar_koreader   # una vez más
		fi
	fi
	return 0
}
# En cada vuelta del vigilante: ¿toca buscar? Al prender (la vuelta después de abrir KOReader), al conectar el
# cargador y cada hora.
ota_turno() {
	if [ -f "$OTA/releer" ]; then
		rm -f "$OTA/releer"; anotar "vuelvo a arrancar con el tablero.sh de ahora"
		[ "$ACT" = "1" ] && dejar_dormir   # el que arranca decide de nuevo si carga
		export DESDE_OTA=1
		exec "$DIR/bin/tablero.sh" vigilar
	fi
	ota_cuidar
	[ "$PRIMERA" = "1" ] && return 0
	ahora=$(date +%s); ultima=$(cat "$OTA/ultima" 2>/dev/null | tr -cd '0-9'); [ -n "$ultima" ] || ultima=0
	toca=""
	[ "$OTA_PRENDIDO" = "1" ] && [ $(( ahora - ultima )) -ge 600 ] && toca="al prender"
	[ "$1" = "1" ] && [ "$OTA_CARGA" = "0" ] && toca="al cargar"
	[ $(( ahora - ultima )) -ge "$OTA_CADA" ] && toca="cada hora"
	OTA_PRENDIDO=0; OTA_CARGA=$1
	[ -n "$toca" ] || return 0
	anotar "busco actualización ($toca)"
	ota_actualizar >/dev/null 2>&1
	return 0
}

vivo() { [ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null; }

cargar
case "$1" in
	vigilar) vigilar ;;
	encender)
		# Sin llave también arranca si KOReader se abre solo (#1170 T2): ahí el tablero muestra el código para aprobar este
		# Kindle y guarda su llave; el vigilante abre KOReader y busca actualizaciones sin llave.
		if ! llave_ok && ! auto_koreader; then aviso "Falta la llave en config/pantalla.conf (README)."; exit 1; fi
		if vivo; then aviso "Tablero ya estaba encendido."; else
			nohup "$0" vigilar >/dev/null 2>&1 &
			aviso "Tablero encendido: se ve mientras el Kindle carga."
		fi ;;
	apagar)
		if vivo; then kill "$(cat "$PIDF")" 2>/dev/null; fi
		dejar_dormir; rm -f "$PIDF"; aviso "Tablero apagado." ;;
	actualizar)
		aviso "Buscando actualización del tablero…"
		ota_actualizar
		R=$(cat "$OTA/resultado" 2>/dev/null)
		case "$R" in
			"instalada "*) aviso "Tablero actualizado a la versión ${R#instalada }." ;;
			"igual "*) aviso "El tablero ya está al día (versión $(ota_dato version))." ;;
			*) aviso "No se pudo actualizar: ${R#error }" ;;
		esac ;;
	ota_salud) echo "salud ok" ;;
	ca)   # qué paquete de certificados usa (para las pruebas y para ver el problema del Kindle viejo)
		echo "ca ${CA_ORIGEN:-sistema}" ;;
	ca_usado)   # el archivo de certificados que de verdad se usa (el paquete + la raíz de GlobalSign)
		echo "ca_usado ${CA:-sistema}" ;;
	porque)   # para las pruebas: el texto de una falla de curl
		porque "$2" "$3" ;;
	red)   # para las pruebas y el registro: cómo ve la red este Kindle y si hay wifi para bajar
		W=no; wifi_listo && W=si
		echo "$(red_estado) wifi=$W" ;;
	instalar)
		# KUAL › Pantalla Spacio › Instalar el Tablero (Kindle viejo, firmware 5.6.1.1: ahí un .sh en documents no se ve
		# como libro). Corre el mismo libro «Instalar el Tablero» y dice en la pantalla cómo salió.
		LIBRO=""
		for l in "$RAIZ/documents/instalar-el-tablero.sh" "$DIR/instalar-el-tablero.sh"; do [ -f "$l" ] && { LIBRO="$l"; break; }; done
		if [ -z "$LIBRO" ]; then aviso "Falta documents/instalar-el-tablero.sh: cópialo del paquete."; exit 1; fi
		aviso "Instalando el Tablero (1 minuto)..."
		SALIDA=$(sh "$LIBRO" 2>&1)
		if echo "$SALIDA" | grep -q "^LISTO"; then
			aviso "Tablero instalado. KOReader se abre solo y muestra un código."
		else
			aviso "No se pudo: $(echo "$SALIDA" | grep -m 1 "^NO" | cut -c5-60)"
			[ -z "$SILENCIO" ] && eips 1 38 "$(echo "$SALIDA" | grep -m 1 -E "^(Copia|Escribe)" | cut -c1-50)" >/dev/null 2>&1
			exit 1
		fi ;;
	usb)   # para las pruebas y para ver qué cable hay: «computadora» o «cargador o nada»
		if usb_pc; then echo "computadora"; else echo "cargador o nada"; fi ;;
	usb_vuelta)   # una vuelta del vigilante con $2 = 1 si carga (las pruebas, con lipc de mentira)
		CARGA_ANTES=${3:-0}; PRIMERA=0
		if usb_turno "${2:-0}"; then echo "sigue"; else echo "espera"; fi ;;
	probar)
		aviso "Bajando el tablero…"
		if esperar_wifi && mostrar_tablero; then
			sleep 10
			if mostrar_arte; then sleep 15; fi
			aviso "Listo. Toca la pantalla para volver."
		else aviso "No se pudo: revisa el wifi y la llave (Estado)."; fi ;;
	estado)
		V="apagado"; vivo && V="encendido"
		C="no"; enchufado && C="sí"
		eips 1 33 "Tablero: $V · cargador: $C · batería $(bateria) %" >/dev/null 2>&1
		eips 1 34 "Tablero $TABLERO_MIN min · arte $ARTE_MIN min · FBInk: ${FBINK:-no}" >/dev/null 2>&1
		eips 1 35 "$(grep 'tablero:' "$REG" 2>/dev/null | tail -n 1 | cut -c1-60)" >/dev/null 2>&1
		eips 1 36 "Versión $(ota_dato version) · $(cut -c1-40 "$OTA/resultado" 2>/dev/null)" >/dev/null 2>&1
		U="cargador o nada"; usb_pc && U="computadora"
		eips 1 32 "Cable USB: $U" >/dev/null 2>&1 ;;
	arranque_si)
		mntroot rw && printf 'start on started lab126_gui\nstop on stopping lab126_gui\nrespawn\nexec %s vigilar\n' "$DIR/bin/tablero.sh" > "$UPSTART"; mntroot ro
		aviso "El tablero arrancará solo al prender el Kindle." ;;
	arranque_no)
		mntroot rw && rm -f "$UPSTART"; mntroot ro
		aviso "El tablero ya no arranca solo." ;;
	koreader_si)
		echo 1 > "$AUTO"; aviso "KOReader se abrirá al prender y al cargar." ;;
	koreader_no)
		rm -f "$AUTO"; aviso "KOReader ya no se abre solo." ;;
	*) echo "uso: tablero.sh encender|apagar|probar|estado|actualizar|instalar|arranque_si|arranque_no|koreader_si|koreader_no|vigilar" ;;
esac
FIN_TABLERO_SPACIO
    chmod +x "$EXT/bin/tablero.sh.nuevo"
    mv "$EXT/bin/tablero.sh.nuevo" "$EXT/bin/tablero.sh"
    cat > "$EXT/bin/pantalla.sh.nuevo" <<'FIN_PANTALLA_SPACIO'
#!/bin/sh
# Pantalla Spacio: pone en el Kindle dormido la pantalla de bloqueo que arma el Hub de Spacio AM (Mosaico, Familia o
# Solo fecha). Shell POSIX para el sh de busybox del Kindle (firmware 5.12), sin nada que instalar aparte: curl, eips y
# lipc ya vienen en el Kindle. La llave vive solo en config/pantalla.conf (en el Kindle, nunca en el repo) y viaja solo
# en el encabezado X-Kindle-Llave, nunca en la URL.
#   pantalla.sh encender | apagar | probar | modo <mosaico|familia|fecha|portada|apagado> | estado | arranque_si | arranque_no
#   pantalla.sh vigilar   (lo corre «encender» en segundo plano: espera a que el Kindle se duerma y renueva la imagen)

DIR=$(cd "$(dirname "$0")/.." && pwd)
RAIZ=$(cd "$DIR/../.." && pwd)
CONF="$DIR/config/pantalla.conf"
CACHE="$DIR/cache"
IMG="$CACHE/pantalla.png"
TMP="$CACHE/nueva.png"
CAB="$CACHE/cabeceras.txt"
REG="$CACHE/registro.txt"
PIDF="$CACHE/vigilar.pid"
LINKSS=/mnt/us/linkss/screensavers
UPSTART=/etc/upstart/pantalla-spacio.conf
# Las fuentes de energía del núcleo (enchufado). TABLERO_FUENTES solo lo cambian las pruebas.
FUENTES=${TABLERO_FUENTES:-/sys/class/power_supply}
mkdir -p "$CACHE"

# ── Configuración: se LEE línea por línea (nunca se ejecuta el archivo) ──
leer() {
	[ -f "$CONF" ] || return 0
	sed -n "s/^$1=//p" "$CONF" | tail -n 1 | tr -d '\r"'"'"' '
}
numero() { case "$1" in ''|*[!0-9]*) echo "$2" ;; *) echo "$1" ;; esac; }
cargar() {
	PUENTE=$(leer PUENTE)
	LLAVE=$(leer LLAVE)
	ANCHO=$(numero "$(leer ANCHO)" 758)
	ALTO=$(numero "$(leer ALTO)" 1024)
	CADA_BAT=$(numero "$(leer RENOVAR_BATERIA_MIN)" 30)
	CADA_CARGA=$(numero "$(leer RENOVAR_CARGANDO_MIN)" 1)
	ESPERA_WIFI=$(numero "$(leer ESPERA_WIFI)" 40)
	CAMINO=$(leer CAMINO); [ "$CAMINO" = "koreader" ] || CAMINO=kual
	elegir_ca
}
# Certificados (Kindle viejo, 2-dic-2026): los mismos que tablero.sh (CA= si existe, el de KOReader o config/cacert.pem).
# Nunca -k ni --insecure. Decisión 008 (docs/decisiones/008-kindle-certificados-propios.md)
# La raíz que le faltaba al Kindle viejo (Juan, 4-dic-2026: «no actualiza, código 000»). El Hub y el Worker (Cloudflare,
# Google Trust Services) mandan su cadena hasta «GTS Root R1 firmada por GlobalSign Root CA». El curl de un Kindle viejo
# (OpenSSL sin «alternative chains») sigue esa cadena y necesita GlobalSign Root CA, que ya no está en los paquetes de
# Mozilla de hoy (ni en el de KOReader ni en cacert.pem): no confía y curl da 000. Se agrega solo esta raíz pública, tal
# cual, al paquete elegido. SHA-256 EB:D4:10:40:E4:BB:3E:C7:42:C9:E3:81:D3:1E:F2:A4:1A:48:B6:68:5C:96:E7:CE:F3:C1:DF:6C:D4:33:1C:99,
# vence el 28-ene-2028. Decisión 008 (docs/decisiones/008-kindle-certificados-propios.md)
raiz_globalsign() {
	cat <<'PEM'
-----BEGIN CERTIFICATE-----
MIIDdTCCAl2gAwIBAgILBAAAAAABFUtaw5QwDQYJKoZIhvcNAQEFBQAwVzELMAkG
A1UEBhMCQkUxGTAXBgNVBAoTEEdsb2JhbFNpZ24gbnYtc2ExEDAOBgNVBAsTB1Jv
b3QgQ0ExGzAZBgNVBAMTEkdsb2JhbFNpZ24gUm9vdCBDQTAeFw05ODA5MDExMjAw
MDBaFw0yODAxMjgxMjAwMDBaMFcxCzAJBgNVBAYTAkJFMRkwFwYDVQQKExBHbG9i
YWxTaWduIG52LXNhMRAwDgYDVQQLEwdSb290IENBMRswGQYDVQQDExJHbG9iYWxT
aWduIFJvb3QgQ0EwggEiMA0GCSqGSIb3DQEBAQUAA4IBDwAwggEKAoIBAQDaDuaZ
jc6j40+Kfvvxi4Mla+pIH/EqsLmVEQS98GPR4mdmzxzdzxtIK+6NiY6arymAZavp
xy0Sy6scTHAHoT0KMM0VjU/43dSMUBUc71DuxC73/OlS8pF94G3VNTCOXkNz8kHp
1Wrjsok6Vjk4bwY8iGlbKk3Fp1S4bInMm/k8yuX9ifUSPJJ4ltbcdG6TRGHRjcdG
snUOhugZitVtbNV4FpWi6cgKOOvyJBNPc1STE4U6G7weNLWLBYy5d4ux2x8gkasJ
U26Qzns3dLlwR5EiUWMWea6xrkEmCMgZK9FGqkjWZCrXgzT/LCrBbBlDSgeF59N8
9iFo7+ryUp9/k5DPAgMBAAGjQjBAMA4GA1UdDwEB/wQEAwIBBjAPBgNVHRMBAf8E
BTADAQH/MB0GA1UdDgQWBBRge2YaRQ2XyolQL30EzTSo//z9SzANBgkqhkiG9w0B
AQUFAAOCAQEA1nPnfE920I2/7LqivjTFKDK1fPxsnCwrvQmeU79rXqoRSLblCKOz
yj1hTdNGCbM+w6DjY1Ub8rrvrTnhQ7k4o+YviiY776BQVvnGCv04zcQLcFGUl5gE
38NflNUVyRRBnMRddWQVDf9VMOyGj/8N7yy5Y0b2qvzfvGn9LhJIZJrglfCm7ymP
AbEVtQwdpf5pLGkkeB6zpxxxYu7KyJesF12KwvhHhm4qxFYxldBniYUr+WymXUad
DKqC5JlR3XC321Y9YeRq4VzW9v493kHMB65jUr9TU/Qr6cf9tveCX4XSQRjbgbME
HMUfpIBvFSDJ3gyICh3WZlXi/EjJKSZp4A==
-----END CERTIFICATE-----
PEM
}
elegir_ca() {
	CA=""; CA_ORIGEN=""
	for c in "$(leer CA)" "$RAIZ/koreader/data/ca-bundle.crt" "$DIR/config/cacert.pem"; do
		[ -n "$c" ] && [ -s "$c" ] && { CA_ORIGEN="$c"; break; }
	done
	[ -n "$CA_ORIGEN" ] || return 0   # sin paquete: el del sistema (que todavía trae GlobalSign Root CA)
	CA="$CA_ORIGEN"
	# cache/ca-spacio.pem = el paquete elegido + raiz_globalsign; se rehace si falta o si cambió el paquete o este archivo.
	J="$DIR/cache/ca-spacio.pem"
	if [ ! -s "$J" ] || [ "$CA_ORIGEN" -nt "$J" ] || [ "$DIR/bin/pantalla.sh" -nt "$J" ]; then
		mkdir -p "$DIR/cache" 2>/dev/null
		{ cat "$CA_ORIGEN"; echo; raiz_globalsign; } > "$J.tmp" 2>/dev/null && mv "$J.tmp" "$J"
	fi
	grep -q "BEGIN CERTIFICATE" "$J" 2>/dev/null && CA="$J"
}
# Por qué no se pudo bajar, en palabras: con -w '%{http_code}' curl dice 000 en toda falla de red, que no dice nada.
# $1 = lo que devolvió curl, $2 = el código HTTP. Con un error de certificado, si el año del Kindle es de antes de 2026,
# la causa es la fecha (un certificado «todavía no vale»).
porque() {
	case "$1" in
		0) echo "código $2" ;;
		6) echo "no se encuentra el servidor: revisa el wifi (error 6 de curl)" ;;
		7) echo "no se pudo conectar con el servidor (error 7 de curl)" ;;
		28) echo "el servidor tardó demasiado (error 28 de curl)" ;;
		35) echo "falló la conexión segura (error 35 de curl)" ;;
		51|58|60|77)
			if [ "$(date +%Y)" -lt 2026 ] 2>/dev/null; then echo "la fecha del Kindle está mal ($(date +%Y-%m-%d)): corrígela y prueba otra vez (error $1 de curl)"
			else echo "el Kindle no confía en el certificado del servidor (error $1 de curl)"; fi ;;
		*) if [ "${2:-000}" = "000" ]; then echo "no hubo respuesta del servidor (error $1 de curl)"; else echo "código $2, error $1 de curl"; fi ;;
	esac
}
traer() {
	if [ -n "$CA" ]; then curl --cacert "$CA" "$@"; else curl "$@"; fi
}

anotar() {
	echo "$(date '+%Y-%m-%d %H:%M:%S') $*" >> "$REG"
	if [ "$(wc -c < "$REG")" -gt 100000 ]; then tail -n 200 "$REG" > "$REG.tmp" && mv "$REG.tmp" "$REG"; fi
}
# Un aviso abajo en la pantalla (para lo que se toca desde KUAL).
aviso() { eips 1 37 "                                                  " >/dev/null 2>&1; eips 1 37 "$1" >/dev/null 2>&1; anotar "$1"; }

llave_ok() { echo "$LLAVE" | grep -Eq '^kdl_[a-f0-9]{64}$'; }
estado_powerd() { lipc-get-prop com.lab126.powerd status 2>/dev/null; }
en_reposo() { estado_powerd | grep -q -e "Screen Saver" -e "Ready"; }
# El cargador puesto (Juan, 2-dic-2026: «aunque esté conectado… se bloquea la pantalla»): cargando («Charging: Yes» de
# powerd) o lleno con el cable todavía puesto (lleno, powerd dice «Charging: No» y el Kindle se dormía). Lo segundo lo
# dice el núcleo: un cargador USB o de pared «online», o la batería en Charging, Full o «Not charging»; lo mismo que mira
# Comun.enchufado() del complemento de KOReader. Es la única que pregunta por el cargador (hay un check).
# PROBAR EN EL KINDLE: qué hay en /sys/class/power_supply de este modelo y qué dice con el cable puesto y lleno.
enchufado() {
	estado_powerd | grep -q "Charging: Yes" && return 0
	for ENCH_F in "$FUENTES"/*; do
		[ -d "$ENCH_F" ] || continue
		case "$(cat "$ENCH_F/status" 2>/dev/null)" in Charging|Full|"Not charging") return 0 ;; esac
		case "$(cat "$ENCH_F/type" 2>/dev/null)" in USB*|Mains) [ "$(cat "$ENCH_F/online" 2>/dev/null)" = "1" ] && return 0 ;; esac
	done
	return 1
}
# La versión OTA instalada del complemento (Juan, 2-dic-2026: el Hub comprueba que cada cambio llegó a los dos Kindle);
# solo dígitos, vacía si no hay (entonces no va el encabezado X-Kindle-Version).
version_tablero() { sed -n 's/.*version *= *\([0-9][0-9]*\).*/\1/p' "$RAIZ/koreader/plugins/tablero.koplugin/tablero_version.lua" 2>/dev/null | head -n 1; }
bateria() { numero "$(lipc-get-prop com.lab126.powerd battLevel 2>/dev/null)" ""; }
modo_actual() { if [ -f "$CACHE/modo" ]; then cat "$CACHE/modo"; else echo mosaico; fi; }
con_imagen() { case "$(modo_actual)" in mosaico|familia|fecha) return 0 ;; *) return 1 ;; esac; }

# ── El wifi: lo prende si estaba apagado y avisa si hay que apagarlo después ──
WIFI_PRENDIDO_AQUI=0
wifi_listo() { lipc-get-prop com.lab126.wifid cmState 2>/dev/null | grep -q CONNECTED; }
wifi_prender() {
	WIFI_PRENDIDO_AQUI=0
	if [ "$(lipc-get-prop com.lab126.cmd wirelessEnable 2>/dev/null)" = "0" ]; then
		lipc-set-prop com.lab126.cmd wirelessEnable 1 >/dev/null 2>&1
		WIFI_PRENDIDO_AQUI=1
	fi
	n=0
	while [ "$n" -lt "$ESPERA_WIFI" ]; do
		wifi_listo && return 0
		sleep 1; n=$((n + 1))
	done
	return 1
}
wifi_devolver() { [ "$WIFI_PRENDIDO_AQUI" = "1" ] && lipc-set-prop com.lab126.cmd wirelessEnable 0 >/dev/null 2>&1; WIFI_PRENDIDO_AQUI=0; }

# ── Bajar la imagen del Worker. La llave va SOLO en el encabezado. ──
bajar() {
	if [ -z "$PUENTE" ] || ! llave_ok; then anotar "falta PUENTE o LLAVE en config/pantalla.conf"; return 2; fi
	BAT=$(bateria); CARGA=0; enchufado && CARGA=1
	PEDIDO=""; [ -f "$CACHE/modo_pedido" ] && PEDIDO=$(cat "$CACHE/modo_pedido")
	rm -f "$TMP" "$CAB"
	set -- -s -m 45 --connect-timeout 20 -o "$TMP" -D "$CAB" -w '%{http_code}' -H "X-Kindle-Llave: $LLAVE" -H "X-Kindle-Bateria: $BAT" -H "X-Kindle-Cargando: $CARGA"
	[ -n "$PEDIDO" ] && set -- "$@" -H "X-Kindle-Modo: $PEDIDO"
	VER=$(version_tablero); [ -n "$VER" ] && set -- "$@" -H "X-Kindle-Version: $VER"
	CODIGO=$(traer "$@" "${PUENTE}?ancho=${ANCHO}&alto=${ALTO}" 2>>"$REG"); RC=$?
	MODO=$(sed -n 's/^[Xx]-[Mm]odo: *//p' "$CAB" 2>/dev/null | tr -d '\r ' | tail -n 1)
	case "$CODIGO" in
		200)
			if [ "$(head -c 8 "$TMP" | od -An -tx1 | tr -d ' \n')" != "89504e470d0a1a0a" ]; then anotar "lo que bajó no es un PNG"; return 1; fi
			mv "$TMP" "$IMG"
			[ -n "$MODO" ] && echo "$MODO" > "$CACHE/modo"
			rm -f "$CACHE/modo_pedido"
			# Con linkss (el truco de pantallas), el Kindle la usa también como su propia pantalla de descanso.
			[ -d "$LINKSS" ] && cp "$IMG" "$LINKSS/bg_ss00.png" 2>/dev/null
			anotar "imagen nueva ($MODO)"; return 0 ;;
		204)
			[ -n "$MODO" ] && echo "$MODO" > "$CACHE/modo"
			rm -f "$CACHE/modo_pedido"
			anotar "modo $MODO: sin imagen"; return 0 ;;
		401) anotar "la llave no sirve (revocada o mal copiada): crea otra en Ajustes → Kindle"; return 2 ;;
		*) anotar "no se pudo bajar ($(porque "$RC" "$CODIGO"))"; return 1 ;;
	esac
}
# Mientras carga con el tablero encendido (tablero.sh), el tablero manda: no se pinta encima. Con batería, nada cambia.
tablero_manda() { [ -f "$CACHE/tablero.activo" ] && kill -0 "$(cat "$CACHE/tablero.activo")" 2>/dev/null && enchufado; }
mostrar() {
	[ "$CAMINO" = "kual" ] || return 0
	con_imagen || return 0
	tablero_manda && return 0
	[ -f "$IMG" ] && eips -f -g "$IMG" >/dev/null 2>&1
}
# Renueva (con wifi) y la pinta si el Kindle sigue dormido. Sin wifi, se queda la última imagen.
renovar() {
	date +%s > "$CACHE/ultimo_intento"
	if wifi_prender; then bajar; else anotar "sin wifi: se queda la última imagen"; fi
	wifi_devolver
	en_reposo && mostrar
}
minutos_turno() {
	if ! con_imagen; then echo 360; elif enchufado; then echo "$CADA_CARGA"; else echo "$CADA_BAT"; fi
}
toca() {
	ult=$(numero "$(cat "$CACHE/ultimo_intento" 2>/dev/null)" 0)
	[ $(( $(date +%s) - ult )) -ge $(( $(minutos_turno) * 60 - 20 )) ]
}
# Espera $1 segundos. Si el Kindle se va a suspender, programa su reloj interno (rtcWakeup) para despertar a tiempo.
esperar() {
	fin=$(( $(date +%s) + $1 ))
	while [ "$(date +%s)" -lt "$fin" ]; do
		quedan=$(( fin - $(date +%s) ))
		EV=$(lipc-wait-event -s "$quedan" com.lab126.powerd readyToSuspend,wakeupFromSuspend,resuming,outOfScreenSaver 2>/dev/null)
		case "$EV" in
			readyToSuspend*)
				quedan=$(( fin - $(date +%s) )); [ "$quedan" -lt 10 ] && quedan=10
				lipc-set-prop -i com.lab126.powerd rtcWakeup "$quedan" >/dev/null 2>&1 ;;
			wakeupFromSuspend*|resuming*) return 0 ;;
			outOfScreenSaver*) return 0 ;;
		esac
	done
}
vigilar() {
	cargar
	echo $$ > "$PIDF"
	anotar "vigilando (camino $CAMINO)"
	while :; do
		if en_reposo; then
			toca && renovar
			en_reposo && esperar $(( $(minutos_turno) * 60 ))
		else
			# Despierto: espera a que se duerma; deja que el Kindle pinte lo suyo y pone la imagen encima.
			EV=$(lipc-wait-event -s 3600 com.lab126.powerd goingToScreenSaver 2>/dev/null)
			case "$EV" in goingToScreenSaver*) sleep 2; mostrar ;; esac
		fi
	done
}
vivo() { [ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null; }

cargar
case "$1" in
	vigilar) vigilar ;;
	encender)
		if ! llave_ok; then aviso "Falta la llave en config/pantalla.conf (README)."; exit 1; fi
		if vivo; then aviso "Pantalla Spacio ya estaba encendida."; else
			nohup "$0" vigilar >/dev/null 2>&1 &
			aviso "Pantalla Spacio encendida. Se ve al dormir el Kindle."
		fi
		( renovar ) >/dev/null 2>&1 & ;;
	apagar)
		if vivo; then kill "$(cat "$PIDF")" 2>/dev/null; fi
		rm -f "$PIDF"; aviso "Pantalla Spacio apagada." ;;
	probar)
		aviso "Bajando la imagen…"
		if wifi_prender && bajar; then
			wifi_devolver
			if con_imagen && [ -f "$IMG" ]; then eips -f -g "$IMG" >/dev/null 2>&1; sleep 10; aviso "Listo. Toca la pantalla para volver."; else aviso "Modo $(modo_actual): no lleva imagen."; fi
		else wifi_devolver; aviso "No se pudo: revisa el wifi y la llave (Estado)."; fi ;;
	modo)
		case "$2" in mosaico|familia|fecha|portada|apagado) ;; *) aviso "Ese modo no existe."; exit 1 ;; esac
		echo "$2" > "$CACHE/modo_pedido"; echo "$2" > "$CACHE/modo"
		if wifi_prender && bajar; then aviso "Modo $2 guardado en el Hub."; else aviso "Modo $2: se avisa al Hub cuando haya wifi."; fi
		wifi_devolver ;;
	estado)
		L="no"; llave_ok && L="sí"
		V="apagada"; vivo && V="encendida"
		eips 1 33 "Pantalla Spacio: $V · modo $(modo_actual) · camino $CAMINO" >/dev/null 2>&1
		eips 1 34 "Llave en pantalla.conf: $L · batería $(bateria) %" >/dev/null 2>&1
		eips 1 35 "Última imagen: $(date -r "$IMG" '+%d/%m %H:%M' 2>/dev/null || echo ninguna)" >/dev/null 2>&1
		eips 1 36 "$(tail -n 1 "$REG" 2>/dev/null | cut -c1-60)" >/dev/null 2>&1 ;;
	arranque_si)
		mntroot rw && printf 'start on started lab126_gui\nstop on stopping lab126_gui\nrespawn\nexec %s vigilar\n' "$DIR/bin/pantalla.sh" > "$UPSTART"; mntroot ro
		aviso "Arrancará sola al prender el Kindle." ;;
	arranque_no)
		mntroot rw && rm -f "$UPSTART"; mntroot ro
		aviso "Ya no arranca sola." ;;
	*) echo "uso: pantalla.sh encender|apagar|probar|modo <modo>|estado|arranque_si|arranque_no|vigilar" ;;
esac
FIN_PANTALLA_SPACIO
    chmod +x "$EXT/bin/pantalla.sh.nuevo"
    mv "$EXT/bin/pantalla.sh.nuevo" "$EXT/bin/pantalla.sh"
    cat > "$EXT/menu.json.nuevo" <<'FIN_MENU_SPACIO'
{
	"items": [
		{"name": "Pantalla Spacio", "priority": 0, "items": [
			{"name": "Instalar el Tablero", "priority": 0, "action": "bin/tablero.sh", "params": "instalar", "exitmenu": false},
			{"name": "Encender", "priority": 1, "action": "bin/pantalla.sh", "params": "encender", "exitmenu": false},
			{"name": "Probar ahora (10 segundos)", "priority": 2, "action": "bin/pantalla.sh", "params": "probar", "exitmenu": false},
			{"name": "Modo", "priority": 3, "items": [
				{"name": "Mosaico", "priority": 1, "action": "bin/pantalla.sh", "params": "modo mosaico", "exitmenu": false},
				{"name": "Familia", "priority": 2, "action": "bin/pantalla.sh", "params": "modo familia", "exitmenu": false},
				{"name": "Solo fecha", "priority": 3, "action": "bin/pantalla.sh", "params": "modo fecha", "exitmenu": false},
				{"name": "Portada del libro", "priority": 4, "action": "bin/pantalla.sh", "params": "modo portada", "exitmenu": false},
				{"name": "Apagado", "priority": 5, "action": "bin/pantalla.sh", "params": "modo apagado", "exitmenu": false}
			]},
			{"name": "Estado", "priority": 4, "action": "bin/pantalla.sh", "params": "estado", "exitmenu": false},
			{"name": "Apagar", "priority": 5, "action": "bin/pantalla.sh", "params": "apagar", "exitmenu": false},
			{"name": "Arrancar sola al prender el Kindle", "priority": 6, "action": "bin/pantalla.sh", "params": "arranque_si", "exitmenu": false, "if": "\"/etc/upstart/pantalla-spacio.conf\" -f !"},
			{"name": "No arrancar sola", "priority": 7, "action": "bin/pantalla.sh", "params": "arranque_no", "exitmenu": false, "if": "\"/etc/upstart/pantalla-spacio.conf\" -f"},
			{"name": "Tablero al cargar", "priority": 8, "items": [
				{"name": "Encender", "priority": 1, "action": "bin/tablero.sh", "params": "encender", "exitmenu": false},
				{"name": "Probar ahora (tablero y arte)", "priority": 2, "action": "bin/tablero.sh", "params": "probar", "exitmenu": false},
				{"name": "Estado", "priority": 3, "action": "bin/tablero.sh", "params": "estado", "exitmenu": false},
				{"name": "Apagar", "priority": 4, "action": "bin/tablero.sh", "params": "apagar", "exitmenu": false},
				{"name": "Arrancar solo al prender el Kindle", "priority": 5, "action": "bin/tablero.sh", "params": "arranque_si", "exitmenu": false, "if": "\"/etc/upstart/tablero-spacio.conf\" -f !"},
				{"name": "No arrancar solo", "priority": 6, "action": "bin/tablero.sh", "params": "arranque_no", "exitmenu": false, "if": "\"/etc/upstart/tablero-spacio.conf\" -f"}
			]},
			{"name": "Buscar actualización del tablero", "priority": 10, "action": "bin/tablero.sh", "params": "actualizar", "exitmenu": false},
			{"name": "KOReader al prender y al cargar", "priority": 9, "items": [
				{"name": "Sí: abrir KOReader solo", "priority": 1, "action": "bin/tablero.sh", "params": "koreader_si", "exitmenu": false},
				{"name": "No: volver al sistema del Kindle", "priority": 2, "action": "bin/tablero.sh", "params": "koreader_no", "exitmenu": false}
			]}
		]}
	]
}
FIN_MENU_SPACIO
    mv "$EXT/menu.json.nuevo" "$EXT/menu.json"
    echo "Carpeta del tablero: lista."
    # 3. pantalla.conf: solo si no existe, sin llave (la pone el tablero al aprobar este Kindle). Uno que ya existe no se toca.
    if [ -f "$EXT/config/pantalla.conf" ]; then
      echo "pantalla.conf: ya estaba (no lo toqué)."
    else
      cat > "$EXT/config/pantalla.conf.nuevo" <<'FIN_CONF_SPACIO'
# Pantalla Spacio · configuración. El libro «Instalar el Tablero» lo deja como «pantalla.conf» sin llave: la pone el
# tablero solo cuando apruebas este Kindle en la app de Alma (Ajustes → Kindle, con el código de 6 dígitos que muestra).
# Si lo copias a mano: saltos de línea Unix (Notepad++ o TextEdit en texto simple). Este archivo nunca trae la llave.

# La dirección del Worker de Cloudflare «kindle-pantalla» (README, paso 1).
PUENTE=https://kindle-pantalla.jforce15.workers.dev/

# La llave de la pantalla (empieza con kdl_): la escribe el tablero al aprobar este Kindle. Para un Kindle con la
# extensión vieja, «Crear llave» en Ajustes → Kindle y pegarla después del =, sin espacios. Nunca por chat ni correo.
LLAVE=

# Tamaño de la pantalla (Paperwhite 2: 758 × 1024).
ANCHO=758
ALTO=1024

# Cada cuántos minutos se renueva: con batería y cargando.
RENOVAR_BATERIA_MIN=30
RENOVAR_CARGANDO_MIN=1

# kual = camino A: la extensión pinta la imagen cuando el Kindle se duerme.
# koreader = camino B: solo deja la imagen al día en cache/pantalla.png y KOReader la muestra como su pantalla de descanso.
CAMINO=kual

# Tablero al cargar (tablero.sh): minutos de tablero y de arte, rotando. Si el Hub manda otros (Ajustes), mandan los del Hub.
TABLERO_MIN=3
ARTE_MIN=5

# Solo si FBInk no está en /mnt/us/koreader/fbink ni en /mnt/us/libkh/bin/fbink: su ruta (sin FBInk no hay Arte).
FBINK=

# Segundos que espera el wifi al despertar.
ESPERA_WIFI=40

# Certificados para https: si está vacío se usa el de KOReader (koreader/data/ca-bundle.crt) o config/cacert.pem.
# Solo si el registro dice «SSL certificate problem»: la ruta de otro cacert.pem (README, «Si algo falla»).
CA=
FIN_CONF_SPACIO
      mv "$EXT/config/pantalla.conf.nuevo" "$EXT/config/pantalla.conf"
      echo "pantalla.conf: nuevo, sin llave."
    fi
    # 4. KOReader como pantalla por defecto y la versión de la actualización automática
    echo 1 > "$EXT/config/koreader.auto"
    PISO=$(sed -n "s/^piso=//p" "$EXT/config/ota.estado" 2>/dev/null | tail -n 1 | tr -cd "0-9")
    [ -n "$PISO" ] && [ "$PISO" -gt 30 ] || PISO=30
    printf "version=30\npiso=%s\n" "$PISO" > "$EXT/config/ota.estado"
    rm -rf "$EXT/cache/ota/respaldo" "$EXT/cache/ota/reiniciar"
    P="$EXT/cache/vigilar.pid"
    if [ -f "$P" ] && kill -0 "$(cat "$P")" 2>/dev/null; then kill "$(cat "$P")" 2>/dev/null; rm -f "$P"; [ -f /etc/upstart/pantalla-spacio.conf ] || nohup "$EXT/bin/pantalla.sh" vigilar >/dev/null 2>&1 & fi
    SILENCIO=1 "$EXT/bin/tablero.sh" arranque_si >/dev/null 2>&1
    SILENCIO=1 "$EXT/bin/tablero.sh" apagar >/dev/null 2>&1
    SILENCIO=1 "$EXT/bin/tablero.sh" encender >/dev/null 2>&1
    echo "Versión 30. Desde ahora el tablero se actualiza solo."
    if grep -q "^LLAVE=kdl_" "$EXT/config/pantalla.conf" 2>/dev/null; then
      echo "LISTO. Este Kindle ya estaba aprobado: KOReader abre el tablero en un momento."
    else
      echo "LISTO. Ahora:"
      echo "1. En unos segundos KOReader se abre solo (o ábrelo: el libro KOReader de tu biblioteca)."
      echo "2. El tablero muestra un código de 6 dígitos."
      echo "3. En el celular, en la app de Alma: Ajustes > Kindle. Escribe el código, elige Tuyo o De familia y toca Aprobar."
      echo "4. El Kindle recibe su llave solo y abre el tablero."
    fi
  fi
} > "$OUT" 2>&1
cat "$OUT"
# Fin del instalador (versión 30)

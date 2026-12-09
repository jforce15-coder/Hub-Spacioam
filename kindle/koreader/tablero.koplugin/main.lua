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

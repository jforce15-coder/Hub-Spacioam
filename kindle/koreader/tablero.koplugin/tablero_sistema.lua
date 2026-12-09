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

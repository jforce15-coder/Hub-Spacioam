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

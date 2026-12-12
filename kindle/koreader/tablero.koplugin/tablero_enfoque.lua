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

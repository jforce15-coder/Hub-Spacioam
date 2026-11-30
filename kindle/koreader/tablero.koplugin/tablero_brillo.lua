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

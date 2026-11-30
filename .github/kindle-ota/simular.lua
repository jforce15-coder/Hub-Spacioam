--[[
Simulación de la actualización automática dentro de KOReader (tablero_ota.lua con dobles de UIManager, InfoMessage,
Device y ReaderUI): confirmar la versión al arrancar y avisar una vez, reiniciar KOReader cuando tablero.sh instaló una
versión nueva (solo sin un libro abierto) y el botón «Buscar actualización». Lo lanza .github/kindle-ota.js.
  lua .github/kindle-ota/simular.lua <carpeta del complemento> <raíz de mentira (como /mnt/us)>
Imprime «✓ …» o «::error::…» por cada revisión y sale con 1 si alguna falla.
--]]

local PLUGIN, RAIZ = arg[1], arg[2]
assert(PLUGIN and RAIZ, "uso: lua simular.lua <complemento> <raíz>")
local fallo = false
local function ok(c, m) if c then print("✓ " .. m) else print("::error::" .. m); fallo = true end end
local function escribir(p, t) local f = assert(io.open(p, "wb")); f:write(t); f:close() end
local function leer(p) local f = io.open(p, "rb"); if not f then return nil end; local t = f:read("*a"); f:close(); return t end

-- ── Dobles ──
local cola, mensajes, comandos, reinicios, cerrados = {}, {}, {}, 0, 0
local UIManager = {}
function UIManager:scheduleIn(s, f) cola[#cola + 1] = { s = s, f = f } end
function UIManager:show(w) if w.text then mensajes[#mensajes + 1] = w.text end end
function UIManager:close() cerrados = cerrados + 1 end
function UIManager:restartKOReader() reinicios = reinicios + 1 end
local function correr(seg)   -- corre lo programado hasta «seg» segundos (una vuelta)
    local ahora = cola; cola = {}
    for _, t in ipairs(ahora) do if t.s <= seg then t.f() else cola[#cola + 1] = t end end
end
local InfoMessage = {}
function InfoMessage:new(o) return o end
local Device = { reinicia = true }
function Device:canRestart() return self.reinicia end
local ReaderUI = { instance = nil }
package.loaded["ui/uimanager"] = UIManager
package.loaded["ui/widget/infomessage"] = InfoMessage
package.loaded["device"] = Device
package.loaded["apps/reader/readerui"] = ReaderUI
local real_execute = os.execute
os.execute = function(c)
    comandos[#comandos + 1] = c
    if c:match("^SILENCIO=1 sh ") then return 0 end   -- tablero.sh actualizar: lo simula la prueba
    return real_execute(c)
end

package.path = PLUGIN .. "/?.lua;" .. package.path
local Ota = require("tablero_ota")
Ota.RAIZ = RAIZ
local r = Ota.rutas(RAIZ)
local v = Ota.versionInstalada(r)
ok(v == 2, "la versión instalada se lee de tablero_version.lua sin ejecutarlo (" .. v .. ")")

-- 1 · Al arrancar KOReader: confirma la versión pendiente y avisa una vez
escribir(r.estado, "version=2\npiso=2\npendiente=2\nprevia=1\nko_pid=77\navisar=2\n")
Ota.alIniciar()
local e = Ota.leerEstado(r)
ok(e.pendiente == nil and e.confirmada == "2" and e.ko_pid == nil and e.piso == "2", "1 · al arrancar, la versión pendiente queda confirmada (tablero.sh ya no vuelve atrás)")
correr(3)
ok(mensajes[#mensajes] == "Tablero actualizado a la versión 2.", "1 · avisa «Tablero actualizado a la versión 2.»")
local n = #mensajes
Ota.confirmar(r)
ok(Ota.leerEstado(r).avisar == nil and #mensajes == n, "1 · el aviso sale una sola vez")
escribir(r.estado, "version=2\npiso=3\npendiente=3\n")
Ota.confirmar(r)
ok(Ota.leerEstado(r).pendiente == "3", "1 · no confirma una versión que no es la suya")

-- 2 · tablero.sh instaló la versión 3 con KOReader abierto (en el disco ya está la 3; en memoria corre la 2): reinicia
-- cuando no hay un libro abierto
local version_lua = leer(r.plug .. "/tablero_version.lua")
escribir(r.plug .. "/tablero_version.lua", (version_lua:gsub("version = 2", "version = 3")))
escribir(r.reiniciar, "3\n")
ReaderUI.instance = {}
correr(60)
ok(reinicios == 0 and leer(r.reiniciar), "2 · con un libro abierto, espera (no reinicia en medio de la lectura)")
ReaderUI.instance = nil
correr(60); correr(2)
ok(reinicios == 1 and not leer(r.reiniciar), "2 · sin libro abierto, reinicia KOReader solo y borra el pedido")
ok(mensajes[#mensajes]:find("versión 3", 1, true) ~= nil, "2 · avisa antes de reiniciar")
-- un pedido viejo (de la misma versión) no reinicia
escribir(r.reiniciar, "2\n")
Ota.confirmar(r)
ok(not leer(r.reiniciar), "2 · un pedido de reinicio de una versión que ya está se borra al arrancar")

escribir(r.plug .. "/tablero_version.lua", version_lua)

-- 3 · «Buscar actualización»
local item = Ota.itemMenu()
ok(item.text_func() == "Buscar actualización (versión 2)", "3 · el menú dice la versión instalada")
local function buscar(resultado)
    cola = {}
    local m0, r0 = #mensajes, reinicios
    item.callback()
    local cmd = comandos[#comandos]
    correr(2)   -- todavía no hay resultado
    if resultado then escribir(r.resultado, resultado .. "\n") end
    correr(2); correr(2)
    local up = table.unpack or unpack
    return cmd, { up(mensajes, m0 + 1) }, reinicios - r0
end
local cmd, ms = buscar("igual 2")
ok(cmd:match("^SILENCIO=1 sh '.*/extensions/pantalla%-spacio/bin/tablero%.sh' actualizar >/dev/null 2>&1 &$") ~= nil, "3 · lo busca tablero.sh en segundo plano y sin escribir encima")
ok(ms[1] == "Buscando actualización…" and ms[#ms] == "El tablero ya está al día (versión 2).", "3 · ya al día: lo dice con la versión")
local _, ms2 = buscar("error sin wifi")
ok(ms2[#ms2] == "No se pudo actualizar: sin wifi.", "3 · sin wifi: lo dice simple")
local _, ms3, rein = buscar("instalada 3")
ok(rein == 1 and ms3[#ms3] == "Llegó la versión 3 del tablero. Reinicio KOReader…", "3 · instalada: un aviso corto y reinicia KOReader solo")
Device.reinicia = false
buscar("instalada 4")
ok(mensajes[#mensajes]:find("cierra KOReader", 1, true) ~= nil, "3 · si KOReader no se puede reiniciar solo, dice qué hacer")

-- 4 · Sin la extensión de KUAL no hace nada (ni busca, ni vigila)
local Ota2 = dofile(PLUGIN .. "/tablero_ota.lua")
Ota2.RAIZ = RAIZ .. "/no-existe"
cola = {}
Ota2.alIniciar()
ok(#cola == 0, "4 · sin la extensión Pantalla Spacio no programa nada")

os.exit(fallo and 1 or 0)

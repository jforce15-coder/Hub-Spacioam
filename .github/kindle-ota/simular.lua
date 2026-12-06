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
-- La red de KOReader (Juan, 5-dic-2026: «se conecta al internet, pero al actualizar dice que no tiene internet»): NetworkMgr
-- dice si KOReader ve el wifi; Red.bajar (LuaSec) baja el aviso y el paquete. El doble anota qué se pidió y con qué.
local NetworkMgr = { wifi = true }
function NetworkMgr:isWifiOn() return self.wifi end
function NetworkMgr:isConnected() return self.wifi end
package.loaded["ui/network/manager"] = NetworkMgr
local Red = { aviso = nil, paquete = nil, pedidos = {} }
function Red.bajar(o)
    Red.pedidos[#Red.pedidos + 1] = o
    local cuerpo = o.url:find("/tablero.txt?", 1, true) and Red.aviso or (o.url:find("%.paq$") and Red.paquete) or nil
    local bien = false
    if cuerpo then   -- como Red.bajar: a «.parte», y solo si vale pasa a su nombre
        escribir(o.destino .. ".parte", cuerpo); bien = not o.valido or o.valido(o.destino .. ".parte")
        if bien then os.rename(o.destino .. ".parte", o.destino) else os.remove(o.destino .. ".parte") end
    end
    o.alListo(bien)
    return true
end
package.loaded["tablero_red"] = Red
local real_execute = os.execute
os.execute = function(c)
    comandos[#comandos + 1] = c
    if c:match("^SILENCIO=1 ") then return 0 end   -- tablero.sh actualizar: lo simula la prueba (nunca se corre de verdad)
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
ok(cmd:match("^SILENCIO=1 OTA_KO_RED=1 sh '.*/extensions/pantalla%-spacio/bin/tablero%.sh' actualizar >/dev/null 2>&1 &$") ~= nil, "3 · lo busca tablero.sh en segundo plano, sin escribir encima, y le dice que KOReader ve el wifi (OTA_KO_RED=1)")
ok(ms[1] == "Buscando actualización…" and ms[#ms] == "El tablero ya está al día (versión 2).", "3 · ya al día: lo dice con la versión")
local p1 = Red.pedidos[#Red.pedidos]
ok(p1 and p1.url:match("^https://hub%.spacioam%.com/kindle/ota/tablero%.txt%?t=%d+$") and next(p1.cabeceras) == nil and p1.tipo == "ota",
    "3 · KOReader baja el aviso él mismo (LuaSec, la misma red que pinta el tablero), sin la llave ni encabezados nuestros")
NetworkMgr.wifi = false
local cmd0 = buscar("error sin wifi")
ok(cmd0:match("^SILENCIO=1 OTA_KO_RED=0 sh ") ~= nil, "3 · si KOReader no ve el wifi y no pudo bajar nada, OTA_KO_RED=0 (tablero.sh lo intenta igual)")
-- Hay aviso (bajado por KOReader) con una versión mayor: baja también el paquete y le dice a tablero.sh que hubo red
local lineas = {}
for _, ruta in ipairs(Ota.REQUERIDOS) do lineas[#lineas + 1] = "archivo " .. ruta .. " 10 " .. string.rep("b", 64) end
local PAQ = string.rep("x", 10 * #Ota.REQUERIDOS)
Red.aviso = "firma 00\nTABLERO-OTA 1\nproducto " .. Ota.PRODUCTO .. "\nversion 9\npaquete tablero-9.paq " .. #PAQ .. " " .. string.rep("a", 64) .. "\n" .. table.concat(lineas, "\n") .. "\nfin\n"
assert(Ota.leerManifiesto(Red.aviso:match("^firma 00\n(.*)$")), "el aviso de prueba está mal armado")
Red.paquete = PAQ
local n0 = #Red.pedidos
local cmd9 = buscar("instalada 9")
local pq = Red.pedidos[n0 + 2]
ok(cmd9:match("^SILENCIO=1 OTA_KO_RED=1 sh ") ~= nil and pq and pq.url == "https://hub.spacioam.com/kindle/ota/tablero-9.paq" and next(pq.cabeceras) == nil
    and leer(r.dir .. "/ko/tablero-9.paq") == PAQ and (leer(r.dir .. "/ko/tablero.txt") or ""):sub(1, 6) == "firma ",
    "3 · con un aviso nuevo, KOReader baja también el paquete a ota/ko y tablero.sh los usa (la firma la revisa tablero.sh, igual que siempre)")
Red.paquete = "corto"
buscar("igual 2")
ok(leer(r.dir .. "/ko/tablero-9.paq") == nil, "3 · un paquete que no mide lo que dice el aviso no se deja en ota/ko")
Red.aviso, Red.paquete, NetworkMgr.wifi = nil, nil, true
local _, ms2 = buscar("error sin wifi")
ok(ms2[#ms2] == "No se pudo actualizar: el Kindle no está conectado al wifi.", "3 · sin wifi (de verdad): lo dice simple")
local _, ms2b = buscar("error no se pudo bajar el aviso de versión (no hubo respuesta del servidor (error 28 de curl))")
ok(ms2b[#ms2b]:find("error 28 de curl", 1, true) ~= nil and not ms2b[#ms2b]:find("000", 1, true), "3 · otro error: dice cuál, sin «código 000»")
-- La búsqueda de cada hora (callada): si instala, no avisa ni reinicia aquí (lo hace vigilarReinicio sin libro abierto)
do
    cola = {}
    local m0, r0 = #mensajes, reinicios
    Ota.buscar(r, true)
    correr(2); escribir(r.resultado, "instalada 5\n"); correr(2); correr(2)
    ok(#mensajes == m0 and reinicios == r0, "3 · la búsqueda de cada hora no muestra nada ni reinicia en medio de la lectura")
end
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

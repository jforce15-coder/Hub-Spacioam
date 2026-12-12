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

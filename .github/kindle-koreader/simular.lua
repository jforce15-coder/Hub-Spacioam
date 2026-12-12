--[[
Simulación del complemento «Tablero Spacio» (kindle/koreader/tablero.koplugin) con dobles de KOReader: corre el código
de verdad (main.lua, tablero_*.lua) en Lua 5.1 o LuaJIT sin Kindle ni internet. Lo lanza .github/kindle-koreader.js
cuando hay lua en la máquina.
  lua .github/kindle-koreader/simular.lua <carpeta del complemento> <carpeta temporal> [carpeta para dibujos SVG]
Imprime «✓ …» o «::error::…» por cada revisión y sale con 1 si alguna falla.
Los dobles imitan las firmas que el complemento usa (leídas del código de KOReader: UIManager:show/close/scheduleIn/
unschedule/nextTick/setDirty/preventStandby/allowStandby, ImageWidget, TextWidget, TextBoxWidget, Geom, GestureRange,
Event, Dispatcher, ffi/util, socket.http + ltn12, ReadHistory, DocSettings, BookInfoManager, FileManager, ReaderUI).
--]]

local PLUGIN, TMP, CAPTURAS = arg[1], arg[2], arg[3]
assert(PLUGIN and TMP, "uso: lua simular.lua <complemento> <temporal>")
local fallo = false
local function ok(c, m) if c then print("✓ " .. m) else print("::error::" .. m); fallo = true end end
local function sh(c) return os.execute(c) end
sh('rm -rf "' .. TMP .. '" && mkdir -p "' .. TMP .. '"')

-- La llave de mentira se arma aquí (nunca escrita entera en el repo).
local LLAVE = "kdl_" .. string.rep("ab", 32)
local PUENTE = "https://kindle-pantalla.prueba.workers.dev/"
local PNG = "\137PNG\r\n\26\n" .. string.rep("x", 64)

-- ── Dobles ──
local registro = { pedidos = {}, mensajes = {}, sucio = {}, comandos = {}, abiertos = {}, extraer = {}, mislibros = { listas = 0, llaves = {}, urls = {}, partes = {} } }
local real_execute = os.execute
os.execute = function(c) registro.comandos[#registro.comandos + 1] = c; if c:match("^kill ") then return 0 end; return 0 end
local function existe(p) local f = io.open(p, "rb"); if f then f:close(); return true end; return false end
local function esDir(p) local r = real_execute('test -d "' .. p .. '"'); return r == 0 or r == true end   -- Lua 5.1/LuaJIT: 0; 5.2+: true

local CARGANDO = true
local RELOJ = 1000          -- el reloj con fracciones (socket.gettime): los dobles toques
-- El Hub de mentira de Casa: boletos de un solo uso, las huellas de los botones y si la lista cambió.
local HUB = { n = 0, vivos = {}, firmas = "a1b2c3,d4e5f6", error_vista = nil }
local function nuevoBoleto() HUB.n = HUB.n + 1; local b = string.format("c0de%04x", HUB.n); HUB.vivos[b] = true; return b end
local SIN_RED = false
local HUB_VIEJO = false
local ARTE_URL = "https://hub.spacioam.com/arte/0000000a-1111-2222-3333-444455556666.png"
-- La luz frontal de mentira (Paperwhite 2: de 0 a 24) para el brillo que baja poco a poco (Ronda 7).
local LUZ = { nivel = 12, prendida = true, puestos = {} }
-- Con CARGANDO = false el doble manda el aviso NotCharging como KOReader (desenchufar(): Comun.alCargador(false)).
local POWERD = { isCharging = function() return CARGANDO end, getCapacity = function(self) return self.cap or 81 end,
    frontlightIntensity = function() return LUZ.prendida and LUZ.nivel or 0 end, isFrontlightOn = function() return LUZ.prendida end,
    setIntensity = function(_, v) LUZ.nivel = v; LUZ.puestos[#LUZ.puestos + 1] = v end }
-- El wifi de mentira (Ronda 8 · batería y wifi): NetworkMgr con las firmas de frontend/ui/network/manager.lua.
local RED = { on = true, con = true, ssid = "Casa", llamadas = {} }
local NETWORKMGR = {
    isWifiOn = function() return RED.on end,
    isConnected = function() return RED.con end,
    getCurrentNetwork = function() return RED.con and { ssid = RED.ssid } or nil end,
    toggleWifiOn = function(_, cb, lista, interactivo) table.insert(RED.llamadas, { "on", lista == true, interactivo == true }); RED.on, RED.con = true, true; if cb then cb() end end,
    toggleWifiOff = function(_, cb, interactivo) table.insert(RED.llamadas, { "off", false, interactivo == true }); RED.on, RED.con = false, false; if cb then cb() end end,
}
-- El orden de los menús de KOReader (ui/elements/reader_menu_order y filemanager_menu_order), recortado.
local ORDEN_LECTOR = { navi = { "table_of_contents", "bookmarks" }, main = { "history", "exit_menu" } }
local ORDEN_EXPLORADOR = { filemanager_settings = { "filemanager_display_mode" } }

G_reader_settings = { d = {} }
function G_reader_settings:readSetting(k) return self.d[k] end
function G_reader_settings:saveSetting(k, v) self.d[k] = v end
function G_reader_settings:nilOrTrue(k) return self.d[k] == nil or self.d[k] == true end
function G_reader_settings:isTrue(k) return self.d[k] == true end
function G_reader_settings:hasNot(k) return self.d[k] == nil end
function G_reader_settings:delSetting(k) self.d[k] = nil end

-- Pantalla física 758 × 1024; los modos 1 y 3 la acuestan.
local Screen = { modo = 0, DEVICE_ROTATED_UPRIGHT = 0, DEVICE_ROTATED_CLOCKWISE = 1, DEVICE_ROTATED_COUNTER_CLOCKWISE = 3 }
function Screen:getRotationMode() return self.modo end
function Screen:setRotationMode(m) self.modo = m end
function Screen:getWidth() return (self.modo % 2 == 1) and 1024 or 758 end
function Screen:getHeight() return (self.modo % 2 == 1) and 758 or 1024 end
function Screen:getSize() return { x = 0, y = 0, w = self:getWidth(), h = self:getHeight() } end

local Clase = {}
function Clase:extend(o) o = o or {}; setmetatable(o, self); self.__index = self; return o end
function Clase:new(o) o = self:extend(o); if o._init then o:_init() end; if o.init then o:init() end; return o end
function Clase:handleEvent(ev) local f = self["on" .. ev.name]; if f then return f(self, unpack(ev.args or {})) end end
function Clase:free() self.liberado = true end

local cola, pila, prevent = {}, {}, 0
local UIManager = {}
function UIManager:scheduleIn(s, f) cola[#cola + 1] = { s = s, f = f } end
function UIManager:nextTick(f) self:scheduleIn(0, f) end
function UIManager:unschedule(f) for i = #cola, 1, -1 do if cola[i].f == f then table.remove(cola, i) end end end
function UIManager:show(w, r) if w.es_aviso then return end; pila[#pila + 1] = w; registro.sucio[#registro.sucio + 1] = r or "nada"; if w.onShow then w:onShow() end end
function UIManager:close(w)
    for i = #pila, 1, -1 do if pila[i] == w then table.remove(pila, i); if w.onCloseWidget then w:onCloseWidget() end; return end end
end
function UIManager:setDirty(w, r, region) registro.sucio[#registro.sucio + 1] = r or "nada"; registro.region = region end
function UIManager:preventStandby() prevent = prevent + 1 end
function UIManager:allowStandby() assert(prevent > 0, "allowStandby sin preventStandby"); prevent = prevent - 1 end
function UIManager:quit(c) registro.salio = c or 0 end
function UIManager:restartKOReader() registro.reabrio = (registro.reabrio or 0) + 1 end
--- Corre lo programado: primero lo de 0 s; con «todo», también lo de más tiempo (como si pasaran los minutos).
local function correr(todo, max)
    for _ = 1, max or 50 do
        local i
        for k, t in ipairs(cola) do if t.s <= 1 or todo then i = k; break end end
        if not i then return end
        local t = table.remove(cola, i)
        t.f()
    end
end
local function programado(seg) for _, t in ipairs(cola) do if t.s == seg then return true end end return false end
local function arriba() return pila[#pila] end

local InfoMessage = Clase:extend{ es_aviso = true }   -- se cierra sola (timeout): no queda en la pila
function InfoMessage:init() registro.mensajes[#registro.mensajes + 1] = self.text end
local ButtonDialog = Clase:extend{}
local ConfirmBox = Clase:extend{}
local InputDialog = Clase:extend{ texto = "" }
function InputDialog:getInputText() return self.texto end
function InputDialog:onShowKeyboard() self.teclado = true end
--- El último diálogo con botones en la pila y su botón por texto.
local function dialogo() for i = #pila, 1, -1 do if pila[i].buttons or pila[i].ok_callback then return pila[i] end end end
local function tocarBoton(d, texto)
    for _, fila in ipairs(d and d.buttons or {}) do for _, b in ipairs(fila) do if b.text == texto or (b.text or ""):find(texto, 1, true) == 1 then b.callback(); return true end end end
    return false
end

-- JSON chico (lo que hace el «json» de KOReader para este complemento): objetos, listas, textos, números y sí/no.
local JSON = {}
local function esLista(t) local n = 0; for k in pairs(t) do if type(k) ~= "number" then return false end; n = n + 1 end; return n == #t end
function JSON.encode(v)
    local t = type(v)
    if t == "table" then
        local l = {}
        if esLista(v) and (#v > 0 or next(v) == nil) then for _, x in ipairs(v) do l[#l + 1] = JSON.encode(x) end; return "[" .. table.concat(l, ",") .. "]" end
        for k, x in pairs(v) do l[#l + 1] = JSON.encode(tostring(k)) .. ":" .. JSON.encode(x) end
        return "{" .. table.concat(l, ",") .. "}"
    elseif t == "string" then return '"' .. v:gsub('[%c"\\]', function(c) return string.format("\\u%04x", c:byte()) end) .. '"'
    elseif t == "number" then return tostring(v)
    elseif t == "boolean" then return tostring(v) end
    return "null"
end
function JSON.decode(s)
    local i = 1
    local function blanco() i = s:find("[^%s]", i) or #s + 1 end
    local valor
    local function texto()
        local out = {}; i = i + 1
        while true do
            local c = s:sub(i, i)
            if c == '"' then i = i + 1; return table.concat(out) end
            if c == "\\" then
                local e = s:sub(i + 1, i + 1)
                if e == "u" then out[#out + 1] = string.char(tonumber(s:sub(i + 2, i + 5), 16) % 256); i = i + 6
                else out[#out + 1] = ({ n = "\n", t = "\t" })[e] or e; i = i + 2 end
            elseif c == "" then error("JSON cortado") else out[#out + 1] = c; i = i + 1 end
        end
    end
    valor = function()
        blanco()
        local c = s:sub(i, i)
        if c == "{" then
            local o = {}; i = i + 1; blanco()
            if s:sub(i, i) == "}" then i = i + 1; return o end
            while true do blanco(); local k = texto(); blanco(); i = i + 1; o[k] = valor(); blanco(); local d = s:sub(i, i); i = i + 1; if d == "}" then return o end end
        elseif c == "[" then
            local o = {}; i = i + 1; blanco()
            if s:sub(i, i) == "]" then i = i + 1; return o end
            while true do o[#o + 1] = valor(); blanco(); local d = s:sub(i, i); i = i + 1; if d == "]" then return o end end
        elseif c == '"' then return texto()
        elseif s:sub(i, i + 3) == "true" then i = i + 4; return true
        elseif s:sub(i, i + 4) == "false" then i = i + 5; return false
        elseif s:sub(i, i + 3) == "null" then i = i + 4; return nil
        else local n = s:match("^-?[%d%.eE+-]+", i); i = i + #n; return tonumber(n) end
    end
    return valor()
end

local Geom = Clase:extend{}
function Geom:new(o) setmetatable(o, self); self.__index = self; return o end

local function medida(t, cara) return math.floor(#tostring(t or "") * cara.size * ((cara.name == "tfont" or tostring(cara.name):find("Bold")) and 0.6 or 0.5)) end
local TextWidget = Clase:extend{}
function TextWidget:getSize()
    local w = medida(self.text, self.face)
    if self.max_width and w > self.max_width then w = self.max_width end
    return { w = w, h = math.ceil(self.face.size * 1.4) }
end
function TextWidget:paintTo(bb, x, y) bb:texto(self.text, x, y, self:getSize(), self) end
local TextBoxWidget = Clase:extend{}
function TextBoxWidget:getSize() return { w = self.width, h = self.height or math.ceil(self.face.size * 1.3) * 3 } end
function TextBoxWidget:paintTo(bb, x, y) bb:texto(self.text, x, y, self:getSize(), self) end
local ImageWidget = Clase:extend{}
function ImageWidget:getSize()
    if self.file then   -- PNG o JPEG (las portadas oficiales, Ronda 7), como lo abre KOReader
        local f = io.open(self.file, "rb"); local c = f and f:read(8) or ""; if f then f:close() end
        if c ~= PNG:sub(1, 8) and c:sub(1, 3) ~= "\255\216\255" then error("imagen rota") end
    end
    return { w = self.width, h = self.height }
end
function ImageWidget:paintTo(bb, x, y) bb:imagen(self, x, y) end

local function nuevoBB()
    local bb = { fuera = {}, textos = {}, imagenes = {}, n = 0, ops = {} }
    local function mirar(x, y, w, h, que)
        bb.n = bb.n + 1
        local W, H = Screen:getWidth(), Screen:getHeight()
        if x < 0 or y < 0 or w < 0 or h < 0 or x + w > W + 0.5 or y + h > H + 0.5 then bb.fuera[#bb.fuera + 1] = que .. " " .. x .. "," .. y .. "," .. w .. "," .. h end
    end
    local function op(o) bb.ops[#bb.ops + 1] = o end
    function bb:paintRect(x, y, w, h, c) mirar(x, y, w, h, "rect"); op{ "rect", x, y, w, h, c, 0 } end
    function bb:paintRoundedRect(x, y, w, h, c, r) mirar(x, y, w, h, "redondo"); op{ "rect", x, y, w, h, c, r or 0 } end
    function bb:paintBorder(x, y, w, h, g, c, r) mirar(x, y, w, h, "borde"); op{ "borde", x, y, w, h, c, r or 0, g } end
    function bb:invertRect(x, y, w, h) mirar(x, y, w, h, "invertir"); op{ "invertir", x, y, w, h } end
    function bb:paintCircle(cx, cy, r, c, g) mirar(cx - r, cy - r, 2 * r, 2 * r, "círculo"); op{ "circulo", cx, cy, r, c, g } end
    -- Ronda 8 · Revista: las fotos de la Lectura se pintan con blitFrom (o ditherblitFrom) sobre la imagen del Hub.
    function bb:blitFrom(src, x, y, ox, oy, w, h) mirar(x, y, w, h, "foto"); bb.fotos = bb.fotos or {}; bb.fotos[#bb.fotos + 1] = { x = x, y = y, w = w, h = h, src = src }; op{ "rect", x, y, w, h, 120, 0 } end
    bb.ditherblitFrom = bb.blitFrom
    function bb:imagen(im, x, y) bb.imagenes[#bb.imagenes + 1] = { self = im, x = x, y = y }; local s = im:getSize(); mirar(x, y, s.w, s.h, "imagen"); op{ "img", x, y, s.w, s.h, file = im.file } end
    function bb:texto(t, x, y, s, wd)
        bb.textos[#bb.textos + 1] = t; mirar(x, y, s.w, s.h, "texto «" .. tostring(t) .. "»")
        op{ "texto", x, y, s.w, s.h, wd and wd.fgcolor or 0, 0, t = t, size = wd and wd.face.size or 16, centro = wd and wd.alignment == "center", caja = wd and wd.width ~= nil,
            negrita = wd and (wd.bold or wd.face.name == "tfont" or tostring(wd.face.name):find("Bold", 1, true) ~= nil), serif = wd and tostring(wd.face.name):find("Serif", 1, true) ~= nil }
    end
    return bb
end

local FileManagerUI = Clase:extend{ menu = { registerToMainMenu = function(_, p) registro.menu = p end } }
function FileManagerUI:onSetRotationMode(m) Screen:setRotationMode(m) end
local FileManager = { instance = nil }
local ReaderUI = { instance = nil }
function ReaderUI:showReader(ruta, proveedor, sin_aviso) registro.abiertos[#registro.abiertos + 1] = ruta; registro.sin_aviso = sin_aviso end

local DOCS = TMP .. "/documents"
local DATA = TMP .. "/koreader"
local HIST = {}
local AVANCE = {}
local BIM_INFO = {}

--- Ronda 7 · Portadas oficiales: lo que el Hub (de mentira) halla por título (img) y si la búsqueda «falla» (error).
PORTADAS_HUB, PORTADAS_ERROR = {}, false

--- Lo que el Hub (de mentira) responde a /libros/clasificar: listas, filas y colección con los ids que llegaron.
function RESPUESTA_LIBROS(p)
    local id = {}
    for _, x in ipairs(p.libros) do id[x.t] = x.id end
    local de = function(...) local l = {}; for _, t in ipairs({ ... }) do if id[t] then l[#l + 1] = id[t] end end; return l end
    return { ok = true, huella = "h", ia = true,
        listas = { { nombre = "Filosofía", ids = de("Montaigne", "Seneca cartas", "Fausto") }, { nombre = "Ciencia", ids = de("Cosmos", "Atlas", "Dune") }, { nombre = "Sola", ids = de("Dune") } },
        filas = { { titulo = "Para leer cuando los peques duermen", ids = de("Cien anos", "El principito", "Zorba el griego", "Atlas") }, { titulo = "Porque leíste Zorba el griego", ids = de("Emma", "Fausto", "nadie") } },
        coleccion = { titulo = "Lee tus libros favoritos", descripcion = "Historias que se quedan contigo.", ids = de("Zorba el griego", "Cien anos", "Dune", "Cosmos") } }
end

--- Un BlitBuffer de mentira (RenderImage y Blitbuffer.new): su tamaño y si se soltó.
local function bbFalso(w, h)
    local b = { w = w, h = h }
    function b:getWidth() return self.w end
    function b:getHeight() return self.h end
    function b:blitFrom(src, x, y, ox, oy, w2, h2) self.desde = { src = src, ox = ox, oy = oy, w = w2, h = h2 } end
    function b:free() self.libre = true end
    -- Ronda 9: el recorte guardado (como bb:writeToFile de KOReader): un «JPEG» de mentira que dice su tamaño.
    function b:writeToFile(ruta, formato) local f = io.open(ruta, "wb"); f:write("\255\216\255rec" .. self.w .. "x" .. self.h .. string.rep("r", 1600)); f:close(); registro.recortes = (registro.recortes or 0) + 1 end
    return b
end
local preload = {
    ["device"] = { screen = Screen, powerd = POWERD, isKindle = function() return true end, hasFrontlight = function() return true end, getPowerDevice = function() return POWERD end },
    ["ui/elements/reader_menu_order"] = ORDEN_LECTOR,
    ["ui/elements/filemanager_menu_order"] = ORDEN_EXPLORADOR,
    ["dispatcher"] = { registerAction = function(_, id) registro.acciones = (registro.acciones or 0) + 1 end },
    ["ui/event"] = { new = function(_, name, ...) return { name = name, args = { ... } } end },
    ["ui/widget/infomessage"] = InfoMessage,
    ["ui/widget/buttondialog"] = ButtonDialog,
    ["ui/widget/confirmbox"] = ConfirmBox,
    ["ui/widget/inputdialog"] = InputDialog,
    ["pluginshare"] = {},
    ["ui/network/manager"] = NETWORKMGR,
    ["ui/uimanager"] = UIManager,
    ["ui/widget/container/widgetcontainer"] = Clase:extend{},
    ["ui/widget/container/inputcontainer"] = Clase:extend{ _init = function(self) self.ges_events = self.ges_events or {} end },
    ["ffi/blitbuffer"] = { COLOR_WHITE = 255, COLOR_BLACK = 0, COLOR_GRAY_1 = 17, COLOR_GRAY_2 = 34, COLOR_GRAY_3 = 51, COLOR_GRAY_4 = 68, COLOR_GRAY_5 = 85, COLOR_GRAY_7 = 119,
        COLOR_GRAY_9 = 153, COLOR_GRAY_B = 187, COLOR_GRAY_D = 221, COLOR_GRAY_E = 238, COLOR_LIGHT_GRAY = 204, TYPE_BB8 = 1, new = function(w, h) return bbFalso(w, h) end },
    ["ui/renderimage"] = {
        renderImageFile = function(_, ruta)
            local f = io.open(ruta, "rb"); local c = f and f:read(20) or ""; if f then f:close() end
            registro.decodificadas = (registro.decodificadas or 0) + 1; registro.decodificada = ruta
            if c:sub(1, 3) ~= "\255\216\255" then return nil end
            local w, h = c:match("^\255\216\255rec(%d+)x(%d+)")   -- un recorte (Ronda 9): ya de su tamaño
            if w then return bbFalso(tonumber(w), tonumber(h)) end
            return bbFalso(1600, 900) end,
        scaleBlitBuffer = function(_, bb, w, h, soltar) if soltar ~= false then bb:free() end; return bbFalso(w, h) end },
    ["ui/font"] = { getFace = function(_, n, s) return { size = math.floor(s * 1.3), name = n } end },
    ["ui/geometry"] = Geom,
    ["ui/gesturerange"] = { new = function(_, o) return o end },
    ["ui/widget/imagewidget"] = ImageWidget,
    ["ui/widget/textwidget"] = TextWidget,
    ["ui/widget/textboxwidget"] = TextBoxWidget,
    ["libs/libkoreader-lfs"] = {
        attributes = function(p, k)
            if k == "modification" then local h = io.popen('stat -c %Y "' .. p .. '" 2>/dev/null'); local n = tonumber(h:read("*a")); h:close(); return n end
            if k == "size" then local h = io.popen('stat -c %s "' .. p .. '" 2>/dev/null'); local n = tonumber(h:read("*a")); h:close(); return n end
            local m = esDir(p) and "directory" or (existe(p) and "file" or nil); if k then return m end; return m and { mode = m } end,
        mkdir = function(p) real_execute('mkdir -p "' .. p .. '"') end,
        dir = function(p)
            if not esDir(p) then error("no es carpeta") end
            local h = io.popen('ls -a "' .. p .. '"'); local l = {}
            for n in h:lines() do l[#l + 1] = n end
            h:close()
            -- Como el lfs de KOReader: devuelve el iterador Y la carpeta, y el iterador necesita la carpeta (Juan, 9-dic-2026:
            -- «for n in iter» sin ella tumbaba KOReader en el Kindle: «directory metatable expected, got nil»).
            local carpeta = { l = l, i = 0 }
            return function(o)
                if o ~= carpeta then error("bad argument #1 to '(for generator)' (directory metatable expected, got " .. type(o) .. ")") end
                o.i = o.i + 1; return o.l[o.i]
            end, carpeta
        end,
    },
    ["datastorage"] = { getDataDir = function() return DATA end, getSettingsDir = function() return DATA .. "/settings" end },
    ["readhistory"] = { hist = HIST, reload = function() end },
    ["docsettings"] = {
        hasSidecarFile = function(_, r) return AVANCE[r] ~= nil end,
        open = function(_, r) return { readSetting = function(_, k) if k == "percent_finished" then return AVANCE[r] end end } end,
    },
    ["bookinfomanager"] = {
        getBookInfo = function(_, r) return BIM_INFO[r] end,
        extractInBackground = function(_, l) for _, x in ipairs(l) do registro.extraer[#registro.extraer + 1] = x end; return true end,
        isExtractingInBackground = function() return false end,
        isCachedCoverInvalid = function() return false end,
    },
    ["apps/filemanager/filemanager"] = FileManager,
    ["apps/reader/readerui"] = ReaderUI,
    ["ffi/util"] = { runInSubProcess = nil, isSubProcessDone = function() return true end, terminateSubProcess = function() end },
    ["socket"] = { skip = function(n, ...) return select(n + 1, ...) end, gettime = function() return RELOJ end },
    ["socketutil"] = { set_timeout = function() end },
    ["ltn12"] = { sink = { file = function(f) return function(c) if c then f:write(c) else f:close() end; return 1 end end },
        source = { string = function(s) local dado = false; return function() if dado then return nil end; dado = true; return s end end } },
    ["json"] = JSON,
    ["socket.http"] = {
        request = function(t)
            local enviado = t.source and t.source() or nil
            registro.pedidos[#registro.pedidos + 1] = { url = t.url, headers = t.headers, metodo = t.method, cuerpo = enviado }
            if SIN_RED then return nil, "host or service not provided, or not known" end
            local cuerpo, cab = PNG, {}
            if t.url == PUENTE .. "accion" then
                local b = JSON.decode(enviado)
                registro.acciones_hub = registro.acciones_hub or {}
                table.insert(registro.acciones_hub, b)
                cab = { ["content-type"] = "application/json" }
                if b.accion == "casa" and (b.z == "revisar" or b.z == "actualizar") then
                    cuerpo = JSON.encode({ ok = true, texto = "Listo: estado al día.", cambio = HUB.cambio == true })
                elseif b.accion == "casa" then
                    local vale = HUB.vivos[b.t]
                    HUB.vivos[b.t or ""] = nil   -- un solo uso
                    if not vale then
                        cuerpo = JSON.encode({ ok = false, refrescar = true, error = "Actualizando Casa…" })
                        t.sink(cuerpo); t.sink(nil); return 1, 409, cab, "HTTP/1.1 409"
                    end
                    cuerpo = JSON.encode({ ok = true, texto = b.z == "d1a" and "Listo: Aire del cuarto, apagado." or "Listo: Luz sala, prendido.", boleto = nuevoBoleto() })
                elseif b.accion == "idioma" then   -- 9-dic-2026 · Ajustes → Idioma · Language
                    cuerpo = JSON.encode(HUB.idioma_falla and { ok = false, error = "Ese idioma no existe: español o inglés." } or { ok = true, texto = "Done: the dashboard is now in English.", idioma = b.i })
                elseif b.accion == "lectura_temas" then   -- Ronda 10 · Mis temas: «Listo»
                    cuerpo = JSON.encode(HUB.temas_falla and { ok = false, error = "No se pudo: son 11 temas: el máximo es 10 por semana." } or { ok = true, texto = "Listo: 10 temas para la Lectura del sábado." })
                else
                    local okb = b.control == "pausa" or b.control == "siguiente"
                    cuerpo = JSON.encode(okb and { ok = true, texto = "Listo: en pausa." } or { ok = false, error = "No se pudo: Spotify no respondió, prueba otra vez." })
                end
            elseif t.url == PUENTE .. "emparejar" or t.url == PUENTE .. "emparejar/estado" then
                -- #1170 T2 · emparejar este Kindle (HUB.emp: la sal, el estado, el menú del perfil o un error del Hub)
                local E = HUB.emp or {}
                registro.emparejar = registro.emparejar or {}
                table.insert(registro.emparejar, { url = t.url, metodo = t.method, cuerpo = enviado, llave = t.headers["X-Kindle-Llave"] })
                cab = { ["content-type"] = "application/json" }
                if E.falla then local h = E.falla_http or 429; t.sink(JSON.encode({ ok = false, error = E.falla })); t.sink(nil); return 1, h, cab, "HTTP/1.1 " .. h end
                if E.mudo then t.sink(nil); return nil, "timeout" end   -- con wifi, nadie contestó
                if t.url == PUENTE .. "emparejar" then
                    E.n = (E.n or 0) + 1
                    E.codigo = tostring(482912 + E.n)
                    cuerpo = JSON.encode({ ok = true, codigo = E.codigo, sal = E.sal, vence = 600, cada = 5 })
                elseif E.estado == "listo" then cuerpo = JSON.encode({ ok = true, estado = "listo", menu = E.menu })
                elseif E.estado == "vencido" then cuerpo = JSON.encode({ ok = true, estado = "vencido" })
                else cuerpo = JSON.encode({ ok = true, estado = "esperando", codigo = E.codigo, vence = 500, cada = 5 }) end
            elseif t.url == PUENTE .. "lectura.epub" then
                -- La Lectura (Ronda 7): 204 sin ninguna, 304 si el Kindle ya tiene esa versión, 200 con el EPUB.
                registro.lecturas = registro.lecturas or {}
                table.insert(registro.lecturas, { tengo = t.headers["X-Lectura-Tengo"], llave = t.headers["X-Kindle-Llave"] })
                local L = HUB.lectura
                if not L then t.sink(nil); return 1, 204, {}, "HTTP/1.1 204" end
                cab = { ["X-Lectura-Version"] = L.version, ["X-Lectura-Fecha"] = L.fecha, ["Content-Type"] = "application/epub+zip" }
                if t.headers["X-Lectura-Tengo"] == L.version then t.sink(nil); return 1, 304, cab, "HTTP/1.1 304" end
                cuerpo = L.cuerpo or ("PK\3\4" .. string.rep("e", 40))
            elseif t.url:find(PUENTE .. "lectura/foto/", 1, true) == 1 then
                -- Ronda 8 · Revista: la foto de una pieza (el Worker la baja; aquí, un JPEG de mentira o 404)
                registro.fotos = registro.fotos or {}
                table.insert(registro.fotos, { url = t.url, llave = t.headers["X-Kindle-Llave"] })
                if HUB.foto_falla and t.url:find(HUB.foto_falla, 1, true) then t.sink("Sin foto."); t.sink(nil); return 1, 404, {}, "HTTP/1.1 404" end
                cuerpo = "\255\216\255\224" .. string.rep("j", 2000)
            elseif t.url == PUENTE .. "lectura/mapa" then
                -- Ronda 9 · Lectura sin internet: el mapa (sin HUB.mapa, «todavía no hay Lectura»)
                registro.mapas = (registro.mapas or 0) + 1
                cuerpo = JSON.encode(HUB.mapa or { ok = true, version = "" })
                cab = { ["content-type"] = "application/json" }
            elseif t.url:find(PUENTE .. "lectura/lote?", 1, true) == 1 then
                -- Ronda 9: varias páginas en un pedido («LOTE1», y por página nav · versión · zonas · fotos · bytes y el PNG)
                registro.lotes = registro.lotes or {}
                local navs = t.headers["X-Lectura-Navs"] or ""
                if HUB.lote_falla then table.insert(registro.lotes, { navs = navs, falla = true }); t.sink("Algo falló en el Hub."); t.sink(nil); return 1, 502, {}, "HTTP/1.1 502" end
                table.insert(registro.lotes, { navs = navs, url = t.url, llave = t.headers["X-Kindle-Llave"] })
                local partes = { "LOTE1\n" }
                for nav in (navs .. ","):gmatch("([^,]*),") do
                    local n = nav == "-" and "" or nav
                    local png = HUB.lectura_png(n)
                    partes[#partes + 1] = nav .. "\t" .. (HUB.lote_version or HUB.mapa.version) .. "\tinicio:0,0,96,76;lectura:0,379,96,76" .. HUB.lectura_zonas(n) .. "\t" .. (HUB.lectura_fotos[n] or "") .. "\t" .. #png .. "\n" .. png
                end
                cuerpo = table.concat(partes)
                cab = { ["content-type"] = "application/octet-stream" }
            elseif t.url == PUENTE .. "libros/clasificar" then
                cuerpo = JSON.encode(RESPUESTA_LIBROS(JSON.decode(enviado)))
                cab = { ["content-type"] = "application/json" }
            elseif t.url == PUENTE .. "libros/portadas" then
                local p = JSON.decode(enviado)
                registro.portadas_hub = registro.portadas_hub or {}
                table.insert(registro.portadas_hub, { libros = p.libros, forzar = t.headers["X-Kindle-Forzar"], llave = t.headers["X-Kindle-Llave"], cuerpo = enviado })
                local l = {}
                for _, x in ipairs(p.libros) do l[#l + 1] = { id = x.id, img = PORTADAS_HUB[x.t] or "", error = (not PORTADAS_HUB[x.t] and PORTADAS_ERROR) or nil } end
                cuerpo = JSON.encode({ ok = true, portadas = l })
                cab = { ["content-type"] = "application/json" }
            elseif t.url:find(PUENTE .. "libros/portada/", 1, true) == 1 then
                registro.portadas_img = registro.portadas_img or {}
                table.insert(registro.portadas_img, { url = t.url, llave = t.headers["X-Kindle-Llave"] })
                local n = t.url:match("/ol/(%d+)%.jpg$")
                if n == "666" then cuerpo = "<html>no es una imagen</html>" .. string.rep(" ", 2000)
                elseif n then cuerpo = "\255\216\255\224" .. string.rep("j", 2000)
                else cuerpo = PNG .. string.rep("p", 2000) end
            elseif t.url == PUENTE .. "libros/mios" then
                -- #1170 T7 · Mis libros: la lista de SU carpeta (HUB.mislibros: { id, n, datos }; sin ella, todavía no hay carpeta)
                local M = registro.mislibros
                M.listas = M.listas + 1; M.llaves[#M.llaves + 1] = t.headers["X-Kindle-Llave"] or ""; M.urls[#M.urls + 1] = t.url
                if HUB.mislibros_lista_falla then t.sink("No pude leer tu carpeta."); t.sink(nil); return 1, 502, {}, "HTTP/1.1 502" end
                local l = {}
                for _, x in ipairs(HUB.mislibros or {}) do l[#l + 1] = { id = x.id, n = x.n, b = #x.datos } end
                cuerpo = JSON.encode({ ok = true, carpeta = HUB.mislibros ~= nil, libros = l })
                cab = { ["content-type"] = "application/json" }
            elseif t.url:find(PUENTE .. "libros/mio/", 1, true) == 1 then
                -- #1170 T7: una parte de un libro (X-Libro-Desde → X-Libro-Desde y X-Libro-Total), o una falla del Hub o de la red
                local M, id, desde = registro.mislibros, t.url:sub(#PUENTE + 12), tonumber(t.headers["X-Libro-Desde"] or "")
                M.partes[#M.partes + 1] = { id = id, desde = desde, llave = t.headers["X-Kindle-Llave"], url = t.url }
                if (HUB.mislibros_fallas or 0) > 0 then HUB.mislibros_fallas = HUB.mislibros_fallas - 1; t.sink("Google no me dio el libro ahora."); t.sink(nil); return 1, 502, {}, "HTTP/1.1 502" end
                if HUB.mislibros_cortar == id .. "@" .. tostring(desde) then HUB.mislibros_cortar = nil; return nil, "timeout" end
                local x; for _, y in ipairs(HUB.mislibros or {}) do if y.id == id then x = y end end
                if not x or HUB.mislibros_no == id then t.sink("Ese libro ya no está en tu carpeta."); t.sink(nil); return 1, 404, {}, "HTTP/1.1 404" end
                cuerpo = x.datos:sub(desde + 1, desde + (HUB.mislibros_parte or 10))
                cab = { ["X-Libro-Desde"] = tostring(desde), ["X-Libro-Total"] = tostring(#x.datos), ["content-type"] = "application/octet-stream" }
            elseif t.url:match("/arte%?json=1$") then
                cuerpo = '{"url":"' .. ARTE_URL .. '","titulo":"Bajo la ola"}'
                cab = { ["x-rotar-tablero"] = "2", ["x-rotar-arte"] = "4", ["content-type"] = "application/json" }
            elseif t.url:match("^" .. PUENTE:gsub("%p", "%%%0") .. "%?") then
                cab = { ["X-Rotar-Tablero"] = "2", ["X-Rotar-Arte"] = "4", ["Content-Type"] = "image/png", ["X-Secreto"] = "no-debe-pasar" }
                -- Ronda 7: 10 opciones (Ajustes al final), como ktZonasMenu_ del Hub en 1024 × 758.
                local menu = "inicio:0,0,96,76;libros:0,76,96,76;spacio:0,152,96,75;casa:0,227,96,76;musica:0,303,96,76;lectura:0,379,96,76;familia:0,455,96,76;enfoque:0,531,96,75;ciudades:0,606,96,76;ajustes:0,682,96,76"
                local v = t.headers["X-Kindle-Vista"]
                if HUB.error_vista and v == HUB.error_vista then
                    registro.vistas = registro.vistas or {}
                    table.insert(registro.vistas, v)
                    t.sink("Algo falló en el Hub."); t.sink(nil); return 1, 500, { ["content-type"] = "text/plain; charset=utf-8" }, "HTTP/1.1 500"
                end
                -- Inicio C (Ronda 8): las zonas de los bloques, como ktTablero_ del Hub en 1024 × 758 (solo con HUB.inicio).
                local inicio = HUB.inicio and ";wifi:900,0,124,90;irciudades:112,14,560,230;irciudades:672,14,336,104;irciudades:672,118,336,126;estado:840,28,152,34;irfamilia:112,258,540,246;cosa:666,414,342,90;irenfoque:666,258,342,246;pausa:407,617,112,128;siguiente:523,617,112,128;irmusica:112,518,540,226;ircasa:666,518,342,92;irspacio:666,622,342,122" or nil
                local extra = ({ tablero = inicio, casa = ";p0:112,4,150,56;p1:272,4,150,56;vista:800,4,90,56;actualizar:900,4,100,56;d0e:112,70,210,300;d1a:338,70,210,300", musica = ";anterior:290,440,160,160;pausa:480,440,160,160;siguiente:690,440,160,160", lectura = ";abrir:744,54,272,120;t0:112,228,440,124;t1:564,228,440,124;temas:112,14,212,96;t0p1:840,646,170,98;buscar:400,400,100,100;a0:560,400,100,100;qp1:680,400,100,100;e47t0k1:800,400,100,100;t0k1c0:800,520,100,100" })[v] or ""
                if not HUB_VIEJO and (v == "tablero" or v == "casa" or v == "musica" or v == "lectura" or v == "spacio" or v == "familia" or v == "ciudades") then cab["X-Horizontal"] = "1"; cab["X-Tablero-Zonas"] = menu .. extra end
                if HUB.menu and cab["X-Horizontal"] then cab["X-Tablero-Menu"] = HUB.menu end   -- #1170 T2: el menú del perfil
                if v == "casa" then cab["X-Boleto"] = nuevoBoleto(); if not HUB_VIEJO then cab["X-Casa-Firmas"] = HUB.firmas end end
                if v == "casa" and HUB.png_casa then cuerpo = HUB.png_casa end
                if v == "casa" and HUB.revisar then cab["X-Casa-Revisar"] = "1"; HUB.revisar = false end   -- como el Hub: una vez y luego espera
                if v == "casa" then registro.navs = registro.navs or {}; table.insert(registro.navs, t.headers["X-Kindle-Casa"] or "") end
                if v == "lectura" then registro.lectura_navs = registro.lectura_navs or {}; table.insert(registro.lectura_navs, t.headers["X-Kindle-Lectura"] or ""); if HUB.lectura then cab["X-Lectura-Version"] = HUB.lectura.version end; if HUB.fotos then cab["X-Lectura-Fotos"] = HUB.fotos end end
                if v == "lectura" and HUB.lectura_png then   -- Ronda 9: cada página con su imagen, sus zonas y sus fotos
                    local n = t.headers["X-Kindle-Lectura"] or ""
                    cuerpo = HUB.lectura_png(n); cab["X-Tablero-Zonas"] = menu .. HUB.lectura_zonas(n); cab["X-Lectura-Version"] = HUB.lote_version or HUB.mapa.version
                    if HUB.lectura_fotos[n] then cab["X-Lectura-Fotos"] = HUB.lectura_fotos[n] end
                end
                if v ~= "lectura" and t.headers["X-Kindle-Lectura"] then registro.lectura_fuera = true end
                if v == "menu" then   -- la tira del menú (kpMenuTira_ del Hub): un PNG de 96 × 758 (o HUB.tira_ancho)
                    local function b32(n) return string.char(math.floor(n / 16777216) % 256, math.floor(n / 65536) % 256, math.floor(n / 256) % 256, n % 256) end
                    cuerpo = PNG:sub(1, 8) .. "\0\0\0\13IHDR" .. b32(HUB.tira_ancho or 96) .. b32(758) .. string.rep("x", 32)
                    registro.tiras = registro.tiras or {}
                    table.insert(registro.tiras, t.headers["X-Kindle-Menu"] or "")
                end
                registro.vistas = registro.vistas or {}
                table.insert(registro.vistas, v or "(sin vista)")
            end
            t.sink(cuerpo); t.sink(nil)
            return 1, 200, cab, "HTTP/1.1 200 OK"
        end,
    },
    ["logger"] = { dbg = function() end, info = function() end, warn = function() end, err = function() end },
}
for k, v in pairs(preload) do package.preload[k] = function() return v end end

-- Los libros de mentira: 11 que cuentan, y cosas que no (carpeta .sdr, oculto, imagen).
real_execute('mkdir -p "' .. DOCS .. '/Ensayos/Viejos" "' .. DOCS .. '/libro.sdr" "' .. DATA .. '/settings" "/tmp" 2>/dev/null')
local nombres = { "Cien_anos.epub", "El principito.pdf", "Ensayos/Montaigne.epub", "Ensayos/Viejos/Seneca cartas.epub", "Zorba.epub",
    "Atlas.pdf", "Bajo la misma estrella.epub", "Cosmos.epub", "Dune.epub", "Emma.mobi", "Fausto.azw3" }
for _, n in ipairs(nombres) do local f = io.open(DOCS .. "/" .. n, "wb"); f:write("x"); f:close() end
for _, n in ipairs({ ".oculto.epub", "foto.jpg", "libro.sdr/metadata.epub.lua" }) do local f = io.open(DOCS .. "/" .. n, "wb"); f:write("x"); f:close() end
HIST[1] = { file = DOCS .. "/Zorba.epub" }
HIST[2] = { file = DOCS .. "/Ensayos/Montaigne.epub" }
HIST[3] = { file = DOCS .. "/no-existe.epub" }
AVANCE[DOCS .. "/Zorba.epub"] = 0.42
AVANCE[DOCS .. "/El principito.pdf"] = 1.0
AVANCE[DOCS .. "/Ensayos/Montaigne.epub"] = 0.1
BIM_INFO[DOCS .. "/Zorba.epub"] = { has_meta = "Y", title = "Zorba el griego", authors = "Nikos Kazantzakis", cover_fetched = "Y", has_cover = "Y",
    cover_bb = { free = function() end } }
BIM_INFO[DOCS .. "/Cosmos.epub"] = { has_meta = "Y", title = "Cosmos", authors = "Carl Sagan\nAnn Druyan", cover_fetched = "Y" }

--- Un dibujo SVG de lo pintado (para ver el diseño sin Kindle): rectángulos, bordes, textos y las imágenes como cajas.
local function dibujo(bb, nombre)
    if not CAPTURAS then return end
    real_execute('mkdir -p "' .. CAPTURAS .. '"')
    local W, H = Screen:getWidth(), Screen:getHeight()
    local g = function(c) c = tonumber(c) or 0; return string.format("#%02x%02x%02x", c, c, c) end
    local esc = function(t) return (tostring(t):gsub("&", "&amp;"):gsub("<", "&lt;"):gsub(">", "&gt;")) end
    local l = { string.format('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" font-family="Noto Sans, DejaVu Sans, sans-serif">', W, H) }
    for _, o in ipairs(bb.ops) do
        if o[1] == "rect" then l[#l + 1] = string.format('<rect x="%d" y="%d" width="%d" height="%d" rx="%d" fill="%s"/>', o[2], o[3], o[4], o[5], o[7], g(o[6]))
        elseif o[1] == "borde" then l[#l + 1] = string.format('<rect x="%d" y="%d" width="%d" height="%d" rx="%d" fill="none" stroke="%s" stroke-width="%d"/>', o[2], o[3], o[4], o[5], o[7], g(o[6]), o[8] or 1)
        elseif o[1] == "circulo" then
            if o[6] and o[6] < o[4] then l[#l + 1] = string.format('<circle cx="%d" cy="%d" r="%d" fill="none" stroke="%s" stroke-width="%d"/>', o[2], o[3], o[4] - o[6] / 2, g(o[5]), o[6])
            else l[#l + 1] = string.format('<circle cx="%d" cy="%d" r="%d" fill="%s"/>', o[2], o[3], o[4], g(o[5])) end
        elseif o[1] == "invertir" then l[#l + 1] = string.format('<rect x="%d" y="%d" width="%d" height="%d" fill="#fff" style="mix-blend-mode:difference"/>', o[2], o[3], o[4], o[5])
        elseif o[1] == "img" then
            l[#l + 1] = string.format('<rect x="%d" y="%d" width="%d" height="%d" fill="#6b6b6b"/><rect x="%d" y="%d" width="%d" height="%d" fill="#4a4a4a"/><text x="%d" y="%d" font-size="13" fill="#eee" text-anchor="middle">%s</text>',
                o[2], o[3], o[4], o[5], o[2], o[3] + math.floor(o[5] * 0.62), o[4], math.ceil(o[5] * 0.38), o[2] + o[4] / 2, o[3] + o[5] / 2, o.file and "imagen del Hub" or "portada")
        else
            local lineas, lh = {}, math.ceil(o.size * 1.3)
            for x in (tostring(o.t) .. "\n"):gmatch("([^\n]*)\n") do
                if o.caja then   -- un TextBoxWidget parte en líneas por palabras
                    local a = ""
                    for p in x:gmatch("%S+") do
                        local prueba = a == "" and p or (a .. " " .. p)
                        if #prueba * o.size * 0.5 > o[4] and a ~= "" then lineas[#lineas + 1] = a; a = p else a = prueba end
                    end
                    lineas[#lineas + 1] = a
                else lineas[#lineas + 1] = x end
            end
            local max = math.max(1, math.floor(o[5] / lh))
            for i, x in ipairs(lineas) do
                if i > max then break end
                local cx = o.centro and (o[2] + o[4] / 2) or o[2]
                local largo = (not o.caja and #lineas == 1 and o[4] > 0) and string.format(' textLength="%d" lengthAdjust="spacingAndGlyphs"', o[4]) or ""
                l[#l + 1] = string.format('<text x="%d" y="%d" font-size="%d" fill="%s"%s%s%s%s>%s</text>', cx, o[3] + i * lh - math.floor(lh * 0.25), o.size, g(o[6]),
                    o.centro and ' text-anchor="middle"' or "", o.negrita and ' font-weight="bold"' or "", o.serif and ' font-family="DejaVu Serif, serif"' or "", largo, esc(x))
            end
        end
    end
    l[#l + 1] = "</svg>"
    local f = io.open(CAPTURAS .. "/" .. nombre .. ".svg", "wb"); f:write(table.concat(l, "\n")); f:close()
end

-- ── 1 · Cargar el complemento como lo hace PluginLoader (dofile con la carpeta en package.path) ──
package.path = PLUGIN .. "/?.lua;" .. package.path
local okc, Tablero = pcall(dofile, PLUGIN .. "/main.lua")
ok(okc and type(Tablero) == "table" and Tablero.name == "tablero", "1 · main.lua carga como complemento (" .. tostring(okc and "ok" or Tablero) .. ")")
if not okc then os.exit(1) end
local meta = dofile(PLUGIN .. "/_meta.lua")
ok(meta.fullname == "Tablero Spacio" and meta.name == nil, "1 · _meta.lua: nombre «Tablero Spacio» (sin «name», que KOReader ignora)")
local Comun = require("tablero_comun")
Comun.FUENTES = TMP .. "/power_supply"   -- el /sys/class/power_supply de mentira (el de la máquina que corre la prueba no cuenta)
--- Desenchufar como en el Kindle: deja de cargar y llega el aviso NotCharging (a todos, también sin el tablero abierto).
local function desenchufar(cap) if cap ~= nil then POWERD.cap = cap end; CARGANDO = false; Comun.alCargador(false) end
Comun.CONFIGS = { TMP .. "/pantalla.conf" }
Comun.CARPETA_LIBROS = DOCS
Comun.PID_KUAL = TMP .. "/tablero.pid"
-- Ronda 7: la computadora se mira en archivos de mentira (nunca en /var/tmp ni /sys de esta máquina).
local Sistema = require("tablero_sistema")
Sistema.USB_ESTADO, Sistema.USB_CERRO, Sistema.UDC = TMP .. "/tablero-usb", TMP .. "/tablero-usb-cerro", TMP .. "/udc"
local f = io.open(TMP .. "/pantalla.conf", "wb"); f:write("# comentario\r\nPUENTE=" .. PUENTE .. "\r\nLLAVE=\nLLAVE=\"" .. LLAVE .. "\"\r\n"); f:close()
f = io.open(TMP .. "/tablero.pid", "wb"); f:write("4321\n"); f:close()

-- ── 2 · Piezas puras ──
local c = Comun.leerConfTexto("A=1\nLLAVE= 'x y' \nLLAVE=" .. LLAVE .. "\r\nmal=no\n")
ok(c.LLAVE == LLAVE and c.A == "1" and c.mal == nil, "2 · pantalla.conf se lee línea por línea (la última manda, sin comillas ni \\r)")
ok(Comun.llaveOk(LLAVE) and not Comun.llaveOk("kdl_" .. string.rep("A", 64)) and not Comun.llaveOk("kdl_abc") and not Comun.llaveOk(nil), "2 · solo una llave kdl_ + 64 hexadecimales en minúscula")
ok(Comun.puenteOk(PUENTE) and not Comun.puenteOk("http://x.workers.dev/") and not Comun.puenteOk("https://x.dev/ruta?llave=1"), "2 · PUENTE solo https://host/")
local z = Comun.leerZonas("inicio:0,0,96,84;libros:0,84,96,84;MAL:1,2;casa:0,252,0,84")
ok(#z == 2 and z[2].id == "libros" and Comun.zonaEn(z, 10, 100).id == "libros" and Comun.zonaEn(z, 96, 10) == nil and Comun.zonaEn(z, 10, 168) == nil, "2 · zonas del Hub: se leen y se tocan (borde derecho y de abajo fuera)")
-- El menú de la izquierda calculado en el Kindle: igual a ktZonasMenu_ del Hub (los textos son su salida para 1024 x 758,
-- 1448 x 1072 y 1024 x 768). Y si una pantalla acostada llega sin el menú, se le pone (Juan, 4-dic-2026: «el botón de
-- settings no funciona»: el Worker tiraba todas las zonas de la Lectura por la «n» de «N temas más»).
local function zonasTexto(l) local t = {}; for i, z in ipairs(l) do t[i] = z.id .. ":" .. z.x .. "," .. z.y .. "," .. z.w .. "," .. z.h end; return table.concat(t, ";") end
ok(zonasTexto(Comun.zonasMenu(1024, 758)) == "inicio:0,0,96,76;libros:0,76,96,76;spacio:0,152,96,75;casa:0,227,96,76;musica:0,303,96,76;lectura:0,379,96,76;familia:0,455,96,76;enfoque:0,531,96,75;ciudades:0,606,96,76;ajustes:0,682,96,76"
  and zonasTexto(Comun.zonasMenu(1448, 1072)) == "inicio:0,0,136,107;libros:0,107,136,107;spacio:0,214,136,108;casa:0,322,136,107;musica:0,429,136,107;lectura:0,536,136,107;familia:0,643,136,107;enfoque:0,750,136,108;ciudades:0,858,136,107;ajustes:0,965,136,107"
  and zonasTexto(Comun.zonasMenu(1024, 768)) == "inicio:0,5,96,76;libros:0,81,96,76;spacio:0,157,96,75;casa:0,232,96,76;musica:0,308,96,76;lectura:0,384,96,76;familia:0,460,96,76;enfoque:0,536,96,75;ciudades:0,611,96,76;ajustes:0,687,96,76",
  "2 · el menú de la izquierda que calcula el Kindle es el mismo que dibuja el Hub (1024 x 758, 1448 x 1072 y 1024 x 768)")
local sinMenu = Comun.conMenu(Comun.leerZonas("abrir:136,102,840,198;n:550,622,228,136"), 1024, 758)
local conMenu = Comun.leerZonas("inicio:0,0,96,84;abrir:136,102,840,198")
ok(#sinMenu == 12 and Comun.zonaEn(sinMenu, 40, 720).id == "ajustes" and Comun.zonaEn(sinMenu, 600, 700).id == "n" and Comun.zonaEn(sinMenu, 300, 150).id == "abrir"
  and #Comun.conMenu(conMenu, 1024, 758) == 2 and #Comun.conMenu({}, 1024, 758) == 10,
  "2 · una pantalla acostada sin las zonas del menú recibe las del menú (Ajustes responde) y sus botones siguen; con menú se deja como llegó")
local zc, zn = Comun.zonaCasa("d3c4"), Comun.zonaCasa("col3")
ok(zc and zc.i == 3 and zc.letra == "c4" and zn and zn.nav == "col3" and Comun.zonaCasa("d3c8") == nil and Comun.zonaCasa("d3c") == nil and Comun.zonaCasa("d3crojo") == nil
  and Comun.CASA_DICE.c4 == "Cambiando el color…", "2 · Casa: «d3c4» es el color 4 de la luz 3 (con boleto), «col3» solo abre sus colores, y nada fuera de c0…c7")
ok(Comun.minutos("3", 9) == 3 and Comun.minutos("0", 9) == 9 and Comun.minutos("999", 9) == 9 and Comun.minutos(nil, 9) == 9, "2 · minutos de 1 a 120; si no, los de siempre")
ok(Comun.arteOk(ARTE_URL) and not Comun.arteOk("https://www.artic.edu/iiif/2/x/full/!843,843/0/gray.jpg") and not Comun.arteOk("https://hub.spacioam.com/arte/../x.png"), "2 · Arte: solo PNG del Hub")
ok(Comun.nombreDeArchivo("/a/b/Cien_anos__de.epub") == "Cien anos de" and Comun.nombre("musica") == "Música" and Comun.nombre("nuevo") == "Nuevo", "2 · nombres para mostrar")

-- ── 3 · Al iniciar KOReader: abre el tablero acostado y lo baja con la llave solo en el encabezado ──
FileManager.instance = FileManagerUI:new{}
local p1 = Tablero:new{ ui = FileManager.instance }
ok(registro.menu == p1 and registro.acciones == 3, "3 · se anota en el menú de KOReader y registra 3 acciones (gestos: tablero, Libros y ← Tablero)")
correr()
local T = arriba()
ok(T and T.name == "tablero_spacio" and Screen:getRotationMode() == 3 and Screen:getWidth() == 1024, "3 · al iniciar abre el tablero, acostado con el logo a la derecha (giro 3)")
local ped = registro.pedidos[1]
ok(ped and ped.url == PUENTE .. "?ancho=758&alto=1024" and not ped.url:find("kdl_", 1, true), "3 · pide el tablero de pie (758 × 1024) y la llave no va en la URL")
ok(ped and ped.headers["X-Kindle-Llave"] == LLAVE and ped.headers["X-Kindle-Horizontal"] == "1" and ped.headers["X-Kindle-Vista"] == "tablero" and ped.headers["X-Kindle-Cargando"] == "1" and ped.headers["X-Kindle-Bateria"] == "81", "3 · la llave va en X-Kindle-Llave, con X-Kindle-Horizontal: 1, la vista, la batería y si carga")
ok(T.imagen and T.imagen.rotation_angle == 0 and T.estado == "tablero" and T.min_tablero == 2 and T.min_arte == 4, "3 · muestra la imagen horizontal sin girar y toma los minutos del Hub (2 y 4)")
local mata = false; for _, cmd in ipairs(registro.comandos) do if cmd:find("kill", 1, true) then mata = true end end
ok(prevent == 1 and not mata, "3 · cargando no se duerme (preventStandby); tablero.sh de KUAL ya no se mata (no pinta mientras KOReader corre)")
local hayLipc = false; for _, cmd in ipairs(registro.comandos) do if cmd:find("preventScreenSaver 1", 1, true) then hayLipc = true end end
ok(hayLipc, "3 · en el Kindle: lipc-set-prop com.lab126.powerd preventScreenSaver 1 (como KeepAlive)")
local meta_txt = Comun.leerArchivo(Comun.ruta("zonas.txt"))
ok(meta_txt and meta_txt:find("libros:0,76,96,76", 1, true) and not (Comun.leerArchivo(Comun.ruta("tablero.png.meta")) or ""):find("Secreto"), "3 · guarda las zonas para la próxima vez; encabezados fuera de la lista no pasan")
ok(programado(120), "3 · el próximo cambio queda a los 2 min (TABLERO_MIN del Hub)")
local bb = nuevoBB(); T:paintTo(bb, 0, 0)
ok(#bb.imagenes == 1 and bb.imagenes[1].x == 0 and #bb.fuera == 0, "3 · pinta la imagen a pantalla completa")

-- ── 4 · Toques en el menú ──
-- Casa (Ronda 6 · Casa C): la pantalla del Hub por dispositivo; tocar uno manda la zona y el boleto (nunca un id ni una frase).
local nmsg = #registro.mensajes
T:onToque(nil, { pos = { x = 40, y = 280 } })
ok(T.vista == "casa" and T.marcas and #T.marcas == 2 and registro.sucio[#registro.sucio - 1] == "fast" and T.nota and T.nota.texto == "Abriendo Casa…", "4 · Casa sin imagen guardada: el tab tocado (y el de antes) se marca al instante con refresco rápido y abajo dice «Abriendo Casa…»")
local bbm = nuevoBB(); T:paintTo(bbm, 0, 0); dibujo(bbm, "tablero-abriendo-casa_1024x758")
local inv = 0; for _, o in ipairs(bbm.ops) do if o[1] == "invertir" and o[2] == 0 then inv = inv + 1 end end
ok(inv == 2 and #bbm.fuera == 0 and table.concat(bbm.textos, "|"):find("Abriendo Casa", 1, true), "4 · se pintan los dos tabs invertidos y la nota, sin salirse de la pantalla")
correr()
local b1 = T.boleto
ok(T.vista == "casa" and registro.vistas[#registro.vistas] == "casa" and Comun.boletoOk(b1) and HUB.vivos[b1] and Comun.zonaEn(T.zonas, 400, 200).id == "d1a" and T.firmas[2] == "d4e5f6" and not T.marcas and not T.nota, "4 · Casa: llega con sus dispositivos (d0e, d1a), las huellas de cada uno y el boleto; la marca y la nota se van")
local ncasa = #registro.vistas
T:onToque(nil, { pos = { x = 400, y = 200 } })
local ns0 = #registro.sucio
ok(T.pulsado ~= nil and (registro.sucio[ns0] == "fast" or registro.sucio[ns0 - 1] == "fast") and T.nota and T.nota.texto == "Apagando…", "4 · la tarjeta tocada se marca al instante (refresco rápido) y abajo dice «Apagando…» mientras va la orden")
correr()
local acc = registro.acciones_hub and registro.acciones_hub[1]
local claves = {}; for k in pairs(acc or {}) do claves[#claves + 1] = k end; table.sort(claves)
local pa
for k = #registro.pedidos, 1, -1 do if registro.pedidos[k].url == PUENTE .. "accion" then pa = registro.pedidos[k]; break end end
ok(acc and acc.accion == "casa" and acc.z == "d1a" and acc.t == b1 and table.concat(claves, ",") == "accion,t,z", "4 · tocar un dispositivo de Casa manda solo {accion, z, t} (la zona y el boleto; nunca un id ni una frase)")
ok(pa and pa.url == PUENTE .. "accion" and pa.metodo == "POST" and pa.headers["X-Kindle-Llave"] == LLAVE and not pa.cuerpo:find("kdl_", 1, true), "4 · POST /accion con la llave solo en X-Kindle-Llave")
ok(T.nota and T.nota.texto == "Listo: Aire del cuarto, apagado." and #registro.mensajes == nmsg and #registro.vistas == ncasa + 1 and T.pulsado == nil and Comun.boletoOk(T.boleto) and T.boleto ~= b1, "4 · la nota dice «Listo: …» (sin ventana), la marca se va y Casa se baja otra vez con el estado nuevo")
local guardado = Comun.leerArchivo(Comun.ruta("vista-casa.zonas")) or ""
ok(guardado:find("boleto=" .. T.boleto, 1, true) and guardado:find("firmas=a1b2c3,d4e5f6", 1, true) and guardado:find("d1a:", 1, true), "4 · junto a la imagen de Casa quedan sus zonas, las huellas y el boleto nuevo")
local nacc = #registro.acciones_hub
T:onToque(nil, { pos = { x = 400, y = 200 } }); correr()
ok(#registro.acciones_hub == nacc, "4 · un segundo toque en el mismo botón enseguida (el dedo que rebota) se ignora")
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 550, y = 200 } }); correr()
ok(#registro.acciones_hub == nacc + 1 and registro.acciones_hub[#registro.acciones_hub].z == "d1a", "4 · un toque un poco fuera del botón (hasta 28 px) también cuenta")
RELOJ = RELOJ + 5
-- El Hub dice que el boleto ya no sirve: se baja Casa otra vez y el toque se repite solo, sin culpar a nadie.
T.boleto = "ffffffff"; T.boleto_t = os.time()
nacc = #registro.acciones_hub
T:onToque(nil, { pos = { x = 150, y = 200 } }); correr()
local r1, r2 = registro.acciones_hub[nacc + 1], registro.acciones_hub[nacc + 2]
ok(r1 and r1.t == "ffffffff" and r2 and r2.z == "d0e" and HUB.vivos[r2.t] == nil and registro.vistas[#registro.vistas] == "casa" and T.nota.texto == "Listo: Luz sala, prendido.", "4 · boleto vencido: «Actualizando Casa…», baja Casa y repite el toque con el boleto nuevo (el dispositivo sigue ahí)")
local hayViejo = false; for _, m in ipairs(registro.mensajes) do if m:find("ya no vale", 1, true) or m:find("ya se usó", 1, true) then hayViejo = true end end
ok(not hayViejo, "4 · nunca «Ese botón ya no vale»")
-- La imagen guardada (sin boleto que sirva): el toque espera la pantalla nueva y se manda si el botón sigue (por su huella).
RELOJ = RELOJ + 5
T.boleto_t = os.time() - 3600
HUB.firmas = "d4e5f6,a1b2c3"   -- la lista cambió de orden: «Aire» ahora es el 0
nacc = #registro.acciones_hub
T:onToque(nil, { pos = { x = 400, y = 200 } })
ok(T.pendiente and T.pendiente.firma == "d4e5f6" and #registro.acciones_hub == nacc and T.nota.texto == "Actualizando Casa…", "4 · sin boleto que sirva, el toque espera (con su huella) y abajo dice «Actualizando Casa…»")
correr()
local r3 = registro.acciones_hub[nacc + 1]
ok(r3 and r3.z == "d0a" and #registro.acciones_hub == nacc + 1, "4 · la lista cambió de orden: se manda el mismo dispositivo y el mismo control por su huella (ahora el 0: «d0a»)")
RELOJ = RELOJ + 5
T.boleto_t = os.time() - 3600
HUB.firmas = "0f0f0f"   -- el botón ya no está
nacc = #registro.acciones_hub
T:onToque(nil, { pos = { x = 150, y = 200 } }); correr()
ok(#registro.acciones_hub == nacc and T.nota and T.nota.texto == "Casa cambió: aquí están los dispositivos nuevos." and T.pulsado == nil, "4 · si el dispositivo ya no está, no se manda nada, la marca se va y la nota lo dice")
HUB.firmas = "a1b2c3,d4e5f6"
-- Pestañas, vista y páginas: solo piden Casa otra vez con X-Kindle-Casa (nada va a la casa).
RELOJ = RELOJ + 5
nacc = #registro.acciones_hub
local nnav = #registro.navs
T:onToque(nil, { pos = { x = 300, y = 30 } }); correr()
ok(#registro.acciones_hub == nacc and registro.navs[nnav + 1] == "p1" and T.casa_nav == nil and T.vista == "casa", "4 · tocar la pestaña 2 pide Casa con X-Kindle-Casa: p1 (no manda nada a la casa)")
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 840, y = 30 } }); correr()
ok(#registro.acciones_hub == nacc and registro.navs[nnav + 2] == "vista" and registro.navs[nnav + 3] == nil, "4 · el botón de la vista pide Casa con X-Kindle-Casa: vista, una vez")
-- El estado: lo recordado al instante; si el Hub manda X-Casa-Revisar, se le pide corregirlo detrás (sin boleto).
RELOJ = RELOJ + 5
HUB.revisar, HUB.cambio = true, true
local nv = #registro.vistas
T:irA("casa"); correr()
local rv = registro.acciones_hub[nacc + 1]
local crv = {}; for k in pairs(rv or {}) do crv[#crv + 1] = k end; table.sort(crv)
ok(rv and rv.z == "revisar" and table.concat(crv, ",") == "accion,z" and #registro.vistas == nv + 2 and #registro.acciones_hub == nacc + 1, "4 · X-Casa-Revisar: pide «revisar» (sin boleto) y, como cambió, baja Casa otra vez (una sola vez)")
RELOJ = RELOJ + 5
HUB.cambio = false
T:onToque(nil, { pos = { x = 950, y = 30 } }); correr()
local ra = registro.acciones_hub[#registro.acciones_hub]
ok(ra.z == "actualizar" and ra.t == nil and T.nota and T.nota.texto == "Listo: estado al día." and registro.vistas[#registro.vistas] == "casa", "4 · «Actualizar» le pide al Hub preguntarle a Google (sin boleto), lo dice en la nota y baja Casa")
-- Música
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 40, y = 370 } }); correr()
ok(T.vista == "musica" and Comun.zonaEn(T.zonas, 560, 520).id == "pausa", "4 · Música: sus botones anterior · pausa · siguiente")
T:onToque(nil, { pos = { x = 560, y = 520 } }); correr()
local am = registro.acciones_hub[#registro.acciones_hub]
ok(am.accion == "musica" and am.control == "pausa" and am.i == nil and T.nota.texto == "Listo: en pausa." and programado(1.5), "4 · tocar pausa manda {accion: musica, control: pausa}, dice «Listo: en pausa.» y vuelve a bajar Música en 1,5 s")
-- Volver a una pantalla ya guardada: su imagen al instante (antes de que llegue la nueva).
RELOJ = RELOJ + 5
local np0 = #registro.pedidos
T:onToque(nil, { pos = { x = 40, y = 280 } })
ok(T.vista == "casa" and T.mostrando == "casa" and T.imagen.file == Comun.ruta("vista-casa.png") and not T.marcas and Comun.boletoOk(T.boleto), "4 · volver a Casa: la imagen guardada (con su boleto, si sirve) se ve al instante, sin marcas")
correr()
ok(#registro.pedidos == np0 + 1 and T.vista == "casa", "4 · y la nueva se baja detrás")
-- Una pantalla que el Hub no pudo dibujar: la nota dice por qué y el menú vuelve a donde estaba.
RELOJ = RELOJ + 5
HUB.error_vista = "familia"
T:onToque(nil, { pos = { x = 40, y = 490 } }); correr()
ok(T.vista == "casa" and T.mostrando == "casa" and not T.marcas and T.nota and T.nota.texto == "No se pudo abrir Familia: Algo falló en el Hub.", "4 · si una pantalla no se pudo abrir, la nota dice lo que contestó el Hub y el menú vuelve a Casa")
HUB.error_vista = nil
-- Adelantar: con la pantalla quieta, la más tocada que no está guardada se baja en segundo plano.
ok(programado(8), "4 · con la pantalla quieta, en 8 s se adelanta otra vista")
local np1 = #registro.pedidos
T:adelantar(); correr()
local adel = registro.pedidos[np1 + 1]
local va = adel and adel.headers["X-Kindle-Vista"]
ok(va and va ~= "casa" and Comun.esPng(Comun.ruta(va == "tablero" and "tablero.png" or ("vista-" .. va .. ".png"))) and T.vista == "casa" and T.mostrando == "casa", "4 · adelanta " .. tostring(va) .. " y la guarda sin cambiar lo que se ve")
-- Lectura: «Abrir» abre la Lectura de la semana más nueva de documents
T:onToque(nil, { pos = { x = 40, y = 420 } }); correr()
ok(T.vista == "lectura", "4 · Lectura: la pantalla del Hub")
T:onToque(nil, { pos = { x = 850, y = 110 } }); correr()
ok(T.nota and T.nota.texto:find("Todavía no llegó la Lectura de la semana", 1, true) ~= nil and arriba() == T and #registro.abiertos == 0, "4 · «Abrir» sin Lectura en el Hub ni en documents: lo dice en la nota y se queda")
for _, v in ipairs({ "spacio", "familia", "ciudades" }) do
    T:onToque(nil, { pos = { x = 40, y = ({ spacio = 200, familia = 490, ciudades = 640 })[v] } }); correr()
    ok(T.vista == v and registro.vistas[#registro.vistas] == v, "4 · " .. v .. ": la pantalla del Hub (ninguna dice «Próximamente»)")
end
local nopx = 0; for _, m in ipairs(registro.mensajes) do if m:find("próximamente", 1, true) then nopx = nopx + 1 end end
ok(nopx == 0, "4 · ya no hay «Próximamente» en el menú")
T:onToque(nil, { pos = { x = 40, y = 20 } }); correr()
ok(T.vista == "tablero" and registro.vistas[#registro.vistas] == "tablero", "4 · Inicio vuelve al tablero")
local n0 = #registro.pedidos
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 40, y = 20 } }); correr()
ok(#registro.pedidos == n0 + 1 and arriba() == T, "4 · Inicio vuelve a bajar el tablero")
T:onToque(nil, { pos = { x = 500, y = 400 } })
ok(arriba() == T, "4 · tocar fuera del menú no hace nada")
T:onToque(nil, { pos = { x = 40, y = 120 } })
local L = arriba()
ok(L and L.name == "tablero_libros" and T.vivo == false and prevent == 0, "4 · Libros abre la biblioteca; el tablero se cierra y deja dormir")

-- ── 5 · Libros (diseño «B + C») ──
local Biblio = require("tablero_biblio")
local function textos(w) local b = nuevoBB(); w:paintTo(b, 0, 0); return table.concat(b.textos, " | "), b end
--- El menú de la izquierda se ve: la tira del Hub (con «sel» marcada) o, sin ella, el dibujado con sus nombres.
local function conMenu(b, t, sel)
    for _, o in ipairs(b.ops) do if o[1] == "img" and o.file == Comun.archivoTira(sel) and o[2] == 0 then return true end end
    return t:find("Inicio", 1, true) ~= nil and t:find("Ciudades", 1, true) ~= nil
end
local function botonCon(w, f) for _, b in ipairs(w.botones) do if f(b) then return b end end end
ok(L.vista == "inicio" and #L.b.libros == 11 and L.b.libros[1].ruta == DOCS .. "/Zorba.epub" and L.b.libros[2].ruta == DOCS .. "/Ensayos/Montaigne.epub", "5 · 11 libros (sin .sdr, ocultos ni imágenes); lo último leído primero")
local idsOk = true; for _, x in ipairs(L.b.libros) do if not x.id:match("^[0-9a-f]+$") or #x.id ~= 12 then idsOk = false end end
ok(idsOk and Biblio.id("Zorba.epub") == Biblio.id("Zorba.epub") and Biblio.id("a.epub") ~= Biblio.id("b.epub"), "5 · cada libro tiene un id corto y estable (12 hexadecimales, de su ruta)")
-- Al abrir pide listas al Hub: POST con solo id, título y autor.
correr()
local pc
for _, x in ipairs(registro.pedidos) do if x.url == PUENTE .. "libros/clasificar" then pc = x end end
ok(pc and pc.metodo == "POST" and pc.headers["X-Kindle-Llave"] == LLAVE and pc.headers["Content-Type"] == "application/json" and not pc.url:find("kdl_", 1, true), "5 · al abrir, si la biblioteca cambió, pide listas al Hub (POST, la llave solo en X-Kindle-Llave)")
local envio = pc and JSON.decode(pc.cuerpo) or { libros = {} }
local soloTres = #envio.libros == 11
for _, x in ipairs(envio.libros) do for k in pairs(x) do if k ~= "id" and k ~= "t" and k ~= "a" then soloTres = false end end end
ok(soloTres and not pc.cuerpo:find(DOCS, 1, true) and not pc.cuerpo:find("/", 1, true) and not pc.cuerpo:find("0.42", 1, true) and not pc.cuerpo:find("kdl_", 1, true), "5 · al Hub van solo id, t (título) y a (autor): sin rutas, sin avance y sin la llave")
local sug = 0; for _, l in ipairs(Biblio.listas()) do if l.sugerida then sug = sug + 1 end end
ok(sug == 2 and Biblio.porNombre("Sola") == nil and Biblio.estado().clasif.coleccion.titulo == "Lee tus libros favoritos", "5 · guarda 2 listas sugeridas (la de 1 libro no), las filas y la colección del Hub")
local js = Comun.leerArchivo(DATA .. "/settings/tablero-libros.json") or ""
ok(js:find("Filosofía", 1, true) and js:find('"sugerida":true', 1, true) and not js:find(DOCS, 1, true), "5 · todo queda en settings/tablero-libros.json (sin rutas)")
local t1, b1 = textos(L)
dibujo(b1, "libros-v2_1024x758")
ok(#b1.fuera == 0, "5 · nada se sale de la pantalla (1024 × 758)" .. (b1.fuera[1] and (": " .. b1.fuera[1]) or ""))
ok(t1:find("COLECCIÓN", 1, true) and t1:find("Lee tus libros favoritos", 1, true) and t1:find("Historias que se quedan contigo.", 1, true) and t1:find("Ver todo", 1, true) and t1:find("Listas", 1, true), "5 · B: COLECCIÓN con título, una línea, «Ver todo» y «Listas»")
ok(t1:find("Seguir leyendo  ›", 1, true) and t1:find("42 %", 1, true) and t1:find("KOReader", 1, true), "5 · debajo la primera fila (Seguir leyendo) con el avance; «KOReader ›» para salir")
ok(conMenu(b1, t1, "libros"), "5 · el menú del tablero a la izquierda")
-- Juan, 5-dic-2026: «al presionar Enfoque se cambia el menú, se ponen otras opciones, iconos diferentes». El menú de Libros,
-- Enfoque y Ajustes es el del Hub: la misma medida (96 en 1024 × 758) y la tira que dibuja el Hub (vista «menu»).
do
    local pt
    for _, x in ipairs(registro.pedidos) do if x.headers and x.headers["X-Kindle-Vista"] == "menu" then pt = x end end
    ok(L.L.MW == 96 and L.L.MW == Comun.zonasMenu(1024, 758)[1].w, "5 · el menú de Libros mide lo mismo que el del Hub (96 en 1024 × 758; antes 80)")
    ok(pt and pt.headers["X-Kindle-Menu"] == "libros" and pt.headers["X-Kindle-Horizontal"] == "1" and pt.headers["X-Kindle-Llave"] == LLAVE and pt.url == PUENTE .. "?ancho=758&alto=1024" and not pt.url:find("kdl_", 1, true),
        "5 · pide al Hub la tira del menú con Libros marcado (X-Kindle-Vista: menu, X-Kindle-Menu: libros; la llave solo en el encabezado)")
    local _, bt = textos(L)
    local tira = false; for _, o in ipairs(bt.ops) do if o[1] == "img" and o.file == Comun.archivoTira("libros") and o[2] == 0 and o[4] == 96 and o[5] == 758 then tira = true end end
    ok(tira and Comun.esPng(Comun.archivoTira("libros")), "5 · con la tira guardada, pinta la del Hub (96 × 758) a la izquierda")
    local nt = #(registro.tiras or {})
    L:armar(); textos(L)
    ok(#(registro.tiras or {}) == nt, "5 · una tira guardada y de este tamaño no se vuelve a pedir")
    -- Sin la tira (antes de la primera bajada o sin red): el menú dibujado con la misma medida y sus nombres
    local guardada = Comun.leerArchivo(Comun.archivoTira("libros"))
    os.remove(Comun.archivoTira("libros")); L.tira_pedida = true; L:armar()
    local tf, bf = textos(L)
    local fondo = false; for _, o in ipairs(bf.ops) do if o[1] == "rect" and o[2] == 0 and o[3] == 0 and o[4] == 96 and o[5] == 758 then fondo = true end end
    ok(fondo and tf:find("Inicio", 1, true) and tf:find("Ajustes", 1, true), "5 · sin la tira del Hub, el menú se dibuja igual de ancho (96) con sus nombres")
    -- Una tira de otro tamaño (otra pantalla, u otro Hub) no se pinta y se vuelve a pedir
    HUB.tira_ancho = 80
    Comun.guardarArchivo(Comun.archivoTira("libros"), PNG:sub(1, 8) .. "\0\0\0\13IHDR\0\0\0\80\0\0\2\246" .. string.rep("x", 32))
    L.tira_pedida = nil; local nt2 = #(registro.tiras or {}); L:armar(); correr()
    ok(#(registro.tiras or {}) == nt2 + 1, "5 · una tira de otro ancho no sirve: se pide otra")
    HUB.tira_ancho = nil
    Comun.guardarArchivo(Comun.archivoTira("libros"), guardada); L.tira_pedida = nil; L:armar()
    local aj; for _, b in ipairs(L.botones) do if b.id == "ajustes" then aj = b end end
    ok(aj and aj.g.x == 0 and aj.g.w == 96 and aj.g.y + aj.g.h == 758, "5 · el botón Ajustes de Libros cubre toda su franja (x 0-96) hasta el borde de abajo")
    -- Los toques del menú se resuelven por la geometría del Hub, aunque falten las zonas
    ok(Comun.menuEn(1024, 758, 90, 720).id == "ajustes" and Comun.menuEn(1024, 758, 90, 757).id == "ajustes" and Comun.menuEn(1024, 758, 5, 0).id == "inicio"
        and Comun.menuEn(1024, 758, 96, 720) == nil and Comun.menuEn(1448, 1072, 130, 1060).id == "ajustes",
        "5 · Comun.menuEn: x 0-95 es el menú (Ajustes hasta el borde de abajo); x 96 ya no")
    Comun.toques = {}
    Comun.anotarToque("menu", "ajustes", 20.7, 700)
    for i = 1, 8 do Comun.anotarToque("libros", nil, i, i) end
    local f0 = Comun.fotos
    Comun.fotos = { si = 0, no = 0, ultimo = "-" }
    Comun.anotarFoto(true); Comun.anotarFoto(false, { codigo = "502" }); Comun.anotarFoto(false, {})
    local dg = Comun.diag()
    Comun.fotos = f0
    ok(#Comun.toques == 6 and dg:match("^ota=[a-z0-9 =:,@%._%-]*;red=[a-z0-9 =:,@%._%-]*;f=1:2:red;t=[a-z0-9 =:,@%._%-]*$") and #dg <= 300 and not dg:find("kdl_", 1, true),
        "5 · el diagnóstico para el Hub (X-Kindle-Diag): última búsqueda, red, fotos de la Lectura (llegaron:no:último código) y los últimos 6 toques, solo letras limpias (" .. dg:sub(1, 90) .. ")")
    local ch = require("tablero_red").cabecerasWorker(Comun.config(), {})
    ok(ch["X-Kindle-Diag"] == Comun.diag(), "5 · cada pedido al Worker lleva X-Kindle-Diag")
    Comun.toques = {}
end
local nimg = 0; for _, o in ipairs(b1.ops) do if o[1] == "img" then nimg = nimg + 1 end end
local esquinas = 0; for _, o in ipairs(b1.ops) do if o[1] == "rect" and o[5] == 1 and o[4] < 10 then esquinas = esquinas + 1 end end
ok(nimg >= 1 and esquinas > 20, "5 · la portada de CoverBrowser llena su tarjeta y las esquinas se redondean")
ok(t1:find("Recién agregado", 1, true), "5 · etiqueta blanca «Recién agregado» en lo nuevo sin abrir")
ok(L.paginas >= 2, "5 · más filas en las páginas siguientes (" .. L.paginas .. " páginas)")
local sig = botonCon(L, function(b) return b.g.x > 900 and b.g.y > 690 end)
sig.accion()
local t2, b2 = textos(L)
dibujo(b2, "libros-v2-filas_1024x758")
ok(L.pagina == 2 and registro.sucio[#registro.sucio] == "full" and #b2.fuera == 0, "5 · › pasa a la página 2 con refresco completo (el negro no deja sombras)")
ok(t2:find("Para leer cuando los peques duermen", 1, true) and t2:find("Porque leíste Zorba el griego", 1, true) and t2:find("Recién agregados", 1, true), "5 · filas con nombres humanos del Hub y Recién agregados")
ok(t2:find("Por leer", 1, true) or t2:find("Recién agregado", 1, true), "5 · en las filas que recomienda el Hub, lo no abierto lleva etiqueta")
L:onDeslizar(nil, { direction = "west" })
local t3, b3 = textos(L)
ok(L.pagina == 3 and t3:find("Lo más leído en tu biblioteca", 1, true) and t3:find("Filosofía", 1, true) and #b3.fuera == 0, "5 · deslizar: página 3 con «Lo más leído» y las listas como filas")
local uno = 0; for _, t in ipairs(b3.textos) do if t == "1" then uno = uno + 1 end end
ok(uno >= 9, "5 · «Lo más leído»: el número grande contorneado (8 copias del borde y el relleno)")
L:onDeslizar(nil, { direction = "east" }); L:onDeslizar(nil, { direction = "east" }); L:onDeslizar(nil, { direction = "east" })
ok(L.pagina == 1, "5 · antes de la primera no hay nada")
-- Ver todo y volver
botonCon(L, function(b) return b.g.y > 300 and b.g.y < 460 and b.g.x < 260 and b.g.x > 90 end).accion()
local t4, b4 = textos(L)
ok(L.vista == "grilla" and t4:find("Toda tu biblioteca", 1, true) and t4:find("| 11 | libros |", 1, true) and t4:find("Buscar por título o autor", 1, true) and #b4.fuera == 0, "5 · «Ver todo»: toda la biblioteca en cuadrícula (Libros A: buscador y el total arriba)")
dibujo(b4, "libros-v2-todo_1024x758")
botonCon(L, function(b) return b.g.y < 60 and b.g.x < 260 end).accion()
ok(L.vista == "inicio", "5 · «‹ Libros» vuelve al inicio")
-- Menú de la izquierda
botonCon(L, function(b) return b.g.x == 0 and b.g.y > 220 and b.g.y < 240 end).accion(); correr()
local LC = arriba()
ok(LC and LC.name == "tablero_spacio" and LC.vista == "casa" and L.vivo == false, "5 · en el menú de Libros, Casa abre la pantalla Casa del tablero")
LC.app:abrirLibros(); correr()
L = arriba()
-- Abrir un libro y volver a Libros al cerrarlo
local portadaZorba = botonCon(L, function(b) return b.mantener and b.g.w > 60 and b.g.y > 480 end)
portadaZorba.accion()
ok(registro.abiertos[1] == DOCS .. "/Zorba.epub" and arriba() == nil and L.vivo == false, "5 · tocar una portada abre el libro en el lector de KOReader")
FileManager.instance = nil
ReaderUI.instance = { document = {}, menu = { registerToMainMenu = function() end } }
Tablero:new{ ui = ReaderUI.instance }
correr()
ok(arriba() == nil, "5 · dentro del lector el complemento solo pone su menú")
ReaderUI.instance = nil
Screen:setRotationMode(0)   -- la biblioteca vuelve de pie (fm_rotation_mode)
FileManager.instance = FileManagerUI:new{}
local np0 = #registro.pedidos
Tablero:new{ ui = FileManager.instance }
correr()
local L2 = arriba()
ok(L2 and L2.name == "tablero_libros" and Screen:getRotationMode() == 3, "5 · al cerrar el libro vuelve a Libros, acostado")
ok(#registro.pedidos == np0, "5 · la misma biblioteca no se vuelve a clasificar (misma huella)")
botonCon(L2, function(b) return b.g.y < 40 and b.g.x > 850 end).accion()
ok(arriba() == nil and Screen:getRotationMode() == 0, "5 · «KOReader ›» sale y deja la pantalla como estaba")
-- De pie
local Libros = require("tablero_libros")
local LP = Libros:new{ app = {} }
local _, bp = textos(LP); dibujo(bp, "libros-v2_de_pie_758x1024")
ok(#bp.fuera == 0, "5 · de pie también cabe todo (758 × 1024)" .. (bp.fuera[1] and (": " .. bp.fuera[1]) or ""))
LP:onCloseWidget()

-- ── 6 · Arte mientras carga ──
do
p1.onTableroSpacioAbrir(p1)
correr()
T = arriba()
local antes = #registro.pedidos
cola = {}
T:siguiente(); correr()
local pa, pb = registro.pedidos[antes + 1], registro.pedidos[antes + 2]
ok(pa and pa.url == PUENTE .. "arte?json=1" and pa.headers["X-Kindle-Llave"] == LLAVE, "6 · cargando, a los minutos pide la siguiente obra al Worker (con la llave en el encabezado)")
local sinCab = pb and next(pb.headers) == nil
ok(pb and pb.url == ARTE_URL and sinCab, "6 · la obra se baja del Hub sin la llave ni encabezados nuestros")
ok(T.estado == "arte" and T.imagen.rotation_angle == 90 and programado(240), "6 · muestra el Arte (de pie, girado 90° para verlo acostado) por ARTE_MIN (4 min)")
T:onToque(nil, { pos = { x = 500, y = 300 } }); correr()
ok(T.estado == "tablero" and T.imagen.rotation_angle == 0, "6 · tocar el Arte vuelve al tablero")
T:siguiente(); correr()
ok(T.estado == "arte", "6 · y vuelve a rotar")
CARGANDO = false
T:onNotCharging(); correr()
ok(T.estado == "arte" and prevent == 0, "6 · al desconectar: deja dormir y el Arte sigue hasta su turno (Ronda 7)")
T:siguiente(); correr()
ok(T.estado == "tablero", "6 · con batería, a su turno vuelve el tablero")
T:siguiente(); correr()
ok(T.estado == "arte", "6 · y con batería también rota al Arte (Juan: «ya sea que esté conectado o no»)")
T:onToque(nil, { pos = { x = 500, y = 300 } }); correr()
CARGANDO = true
T:onCharging()
ok(prevent == 1, "6 · al conectar: no se duerme")
ARTE_URL = "https://www.artic.edu/iiif/2/0000000a-1111-2222-3333-444455556666/full/!843,843/0/gray.jpg"
local n1 = #registro.pedidos
T:siguiente(); correr()
ok(T.estado == "tablero" and registro.pedidos[n1 + 2] and registro.pedidos[n1 + 2].url:find(PUENTE, 1, true) == 1, "6 · una obra que no es del Hub no se baja: sigue el tablero")

end
-- ── 7 · Sin red y Hub viejo ──
do
SIN_RED = true
local img = T.imagen
T:bajarTablero(); correr()
ok(T.imagen == img and T.estado == "tablero", "7 · sin red se queda la última imagen")
SIN_RED = false
HUB_VIEJO = true
T:bajarTablero(); correr()
ok(T.imagen.rotation_angle == 90 and T:zonaTocada({ x = 40, y = 120 }) == nil, "7 · un Hub sin X-Horizontal: la imagen de pie se gira y el menú no se toca")
HUB_VIEJO = false
T:bajarTablero(); correr()
ok(T.imagen.rotation_angle == 0 and T:zonaTocada({ x = 40, y = 120 }).id == "libros", "7 · con el Hub nuevo vuelve a ser horizontal y táctil")
T:onSuspend()
ok(not programado(120), "7 · al dormirse no queda nada programado")
-- Mantener: el menú para salir
T:onMantener()
local d = ButtonDialog.__ultimo
local dlg
for i = #pila, 1, -1 do if pila[i].buttons then dlg = pila[i] break end end
ok(dlg and #dlg.buttons == 6 and dlg.buttons[4][1].text == "Ajustes" and dlg.buttons[5][1].text == "Salir a KOReader", "7 · mantener el dedo: Libros · Volver al tablero · Actualizar · Ajustes · Salir a KOReader · Seguir aquí")
dlg.buttons[5][1].callback()
ok(arriba() == nil and Screen:getRotationMode() == 0 and prevent == 0, "7 · Salir a KOReader: cierra, deja dormir y devuelve la pantalla")

end
-- ── 8 · Sin llave: emparejar este Kindle (#1170 T2: un código que el principal aprueba; el Kindle guarda su llave solo) ──
do
f = io.open(TMP .. "/pantalla.conf", "wb"); f:write("# mi configuración\nPUENTE=" .. PUENTE .. "\nTABLERO_MIN=3\nLLAVE=\n"); f:close()
local SAL = string.rep("5a", 16)
HUB.emp = { sal = SAL }
local np, ne = #registro.pedidos, 0
local function emp(i) return registro.emparejar[i] end
p1:onTableroSpacioAbrir(); correr()
local E = arriba()
local pe = registro.emparejar and emp(1) or {}
local c1 = JSON.decode(pe.cuerpo or "{}") or {}
ok(E and E.name == "tablero_emparejar" and Screen:getRotationMode() == 3 and pe.url == PUENTE .. "emparejar" and pe.metodo == "POST" and pe.llave == nil
    and type(c1.parte) == "string" and #c1.parte == 32 and c1.parte:match("^[0-9a-f]+$") ~= nil, "8 · sin llave el tablero no abre: se ve la pantalla para emparejar y pide un código con su parte (32 hexadecimales de /dev/urandom), sin llave")
local vistas = 0; for i = np + 1, #registro.pedidos do if registro.pedidos[i].headers["X-Kindle-Vista"] then vistas = vistas + 1 end end
local te, be = textos(E); dibujo(be, "emparejar-codigo_1024x758")
ok(vistas == 0 and E.estado == "codigo" and te:find("482 913", 1, true) and te:find("Ajustes → Kindle", 1, true) and #be.fuera == 0 and not te:find("kdl_", 1, true),
    "8 · muestra el código grande («482 913») y «Ajustes → Kindle» (sin pedir ninguna pantalla ni mostrar la llave)")
-- Lo que el Kindle tiene programado (preguntar o pedir), ya: como si pasaran los segundos.
local function turno() local prog = false; for _, t in ipairs(cola) do if t.f == E.tarea then prog = true end end; UIManager:unschedule(E.tarea); if prog then E.tarea() end; correr(); return prog end
turno()
local pq = emp(2) or {}
local LL2 = "kdl_" .. c1.parte .. SAL
ok(pq.url == PUENTE .. "emparejar/estado" and pq.llave == LL2 and not pq.url:find("kdl_", 1, true) and E.estado == "codigo" and Comun.config() == nil,
    "8 · pregunta cada 5 s con la llave que armó (su parte + la sal del Hub) SOLO en X-Kindle-Llave; mientras espera, pantalla.conf no tiene llave")
-- 2-dic-2026 · Un Kindle, una parte: la parte, la sal y el código quedan en la caché del complemento (no en pantalla.conf).
local function guardado() return Comun.leerConfTexto(Comun.leerArchivo(Comun.ruta("emparejar.txt")) or "") end
local g1 = guardado()
ok(g1.PARTE == c1.parte and g1.SAL == SAL and g1.CODIGO == "482913" and Comun.config() == nil, "8 · el código, la parte y la sal quedan guardados en la caché del complemento mientras espera (pantalla.conf sigue sin llave)")
-- Reabrir KOReader mientras espera: sigue con el MISMO código (pregunta con la misma llave; no pide otro ni ocupa otro lugar del Hub).
local nAntes = #registro.emparejar
UIManager:close(E); correr()
p1:onTableroSpacioAbrir(); correr()
E = arriba()
local posts0 = 0; for i = nAntes + 1, #registro.emparejar do if emp(i).url == PUENTE .. "emparejar" then posts0 = posts0 + 1 end end
ok(E and E.name == "tablero_emparejar" and posts0 == 0 and emp(#registro.emparejar).url == PUENTE .. "emparejar/estado" and emp(#registro.emparejar).llave == LL2 and E.codigo == "482913" and textos(E):find("482 913", 1, true),
    "8 · reabrir KOReader mientras espera: el mismo código y la misma llave (no pide otro código)")
-- Vence: otro código solo, con la MISMA parte (y su sal nueva); a los 3 seguidos sin aprobar se queda quieto hasta un toque.
HUB.emp.estado = "vencido"
turno()
local c2 = JSON.decode(emp(#registro.emparejar).cuerpo or "{}") or {}
ok(E.codigo == "482914" and c2.parte == c1.parte and textos(E):find("482 914", 1, true) and guardado().CODIGO == "482914" and guardado().PARTE == c1.parte, "8 · si el código vence, pide otro solo para la misma parte y lo guarda")
turno(); turno(); turno()   -- reabrir empezó la cuenta de nuevo: 3 códigos desde entonces
local posts = 0; for i = nAntes + 1, #registro.emparejar do if emp(i).url == PUENTE .. "emparejar" then posts = posts + 1 end end   -- desde que se reabrió
local antes = #registro.emparejar
local quieto = not turno()
ok(quieto and posts == 3 and E.estado == "pausa" and #registro.emparejar == antes and textos(E):find("Toca la pantalla", 1, true), "8 · tope: 3 códigos seguidos sin aprobar y se queda quieto (no gasta al Hub) hasta un toque")
HUB.emp.estado = "esperando"
E:onToque(); correr()
ok(E.estado == "codigo" and E.codigo == tostring(482912 + HUB.emp.n), "8 · un toque pide otro código")
-- Lo que se ve dice la verdad: sin wifi «Sin internet»; con wifi y sin respuesta, «El Hub no contestó»; 429, «Espera unos minutos» con el texto del Hub.
RED.con = false; SIN_RED = true; turno(); SIN_RED = false; RED.con = true
ok(E.estado == "sin_red" and textos(E):find("Sin internet", 1, true), "8 · sin wifi: «Sin internet» y vuelve a probar")
local llaveAntes = E.pendiente
HUB.emp.mudo = true; E:onToque(); correr(); HUB.emp.mudo = nil
ok(E.estado == "sin_respuesta" and textos(E):find("El Hub no contestó", 1, true) and not textos(E):find("Sin internet", 1, true), "8 · con wifi y sin respuesta: «El Hub no contestó» (no «Sin internet»)")
-- 9-dic-2026 (Kindle de Christine): sin respuesta, la pantalla dice la causa en palabras, el error corto y la fecha del Kindle.
ok(textos(E):find("tardó demasiado", 1, true) and textos(E):find("(timeout)", 1, true) and textos(E):find("Fecha del Kindle: " .. os.date("%Y-%m-%d"), 1, true),
    "8 · sin respuesta: dice la causa («tardó demasiado»), el error de LuaSocket entre paréntesis y la fecha del Kindle")
do
    local P, hoy, viejo = E.porQue, os.time{ year = 2026, month = 12, day = 9, hour = 12 }, os.time{ year = 2012, month = 1, day = 3, hour = 12 }
    ok(P("certificate verify failed", viejo):find("La fecha del Kindle está mal (2012-01-03)", 1, true) and P(nil, viejo):find("fecha del Kindle está mal", 1, true)
        and P("certificate verify failed", hoy):find("conexión segura", 1, true) and P("host or service not provided, or not known", hoy):find("no encuentra el servidor", 1, true)
        and P("connection refused", hoy):find("No se pudo conectar", 1, true) and P("closed", hoy):find("se cortó", 1, true) and P("sin-archivo", hoy):find("memoria del Kindle", 1, true)
        and P("algo <raro>\n" .. string.rep("x", 200), hoy):find("(algo raro", 1, true) and not P("algo <raro>", hoy):find("<", 1, true) and #P(string.rep("x", 500), hoy) < 200,
        "8 · porQue: año antes de 2026 = la fecha; certificado, nombre, conexión, corte y memoria en palabras; el error va limpio y corto")
end
HUB.emp.falla = "Hay muchos Kindle esperando su aprobación: aprueba uno o espera 10 minutos."
E:onToque(); correr()
local tf = textos(E)
ok(E.estado == "espera" and tf:find("Espera unos minutos", 1, true) and tf:find("muchos Kindle esperando", 1, true) and not tf:find("Sin internet", 1, true) and programado(90),
    "8 · si el Hub o el Worker contestan 429: «Espera unos minutos» con el texto del Hub, y vuelve a probar solo")
HUB.emp.falla_http = 503; HUB.emp.falla = "El Hub está ocupado: prueba otra vez."
E:onToque(); correr()
ok(E.estado == "error" and textos(E):find("El Hub está ocupado", 1, true), "8 · otra respuesta con texto: lo dice tal cual (lo que contestó)")
HUB.emp.falla, HUB.emp.falla_http = nil, nil
ok(E.pendiente == llaveAntes and guardado().PARTE == c1.parte, "8 · tras los errores sigue con la misma llave y la misma parte (no inventa otra)")
E:onToque(); correr()
ok(E.estado == "codigo", "8 · un toque vuelve a probar")
-- Aprobado mientras KOReader estaba cerrado → al reabrir pregunta con la llave guardada y oye «listo» sin pedir código.
UIManager:close(E); correr()
local pLlaveG = "kdl_" .. guardado().PARTE .. guardado().SAL
HUB.emp.estado, HUB.emp.menu = "listo", "inicio:Inicio;libros:Libros;spacio:Spacio;casa:Casa;musica:M%C3%BAsica;lectura:Lectura;familia:Familia;enfoque:Enfoque;ciudades:Ciudades;ajustes:Ajustes;marca:Spacio"
local nR = #registro.emparejar
p1:onTableroSpacioAbrir(); correr(); correr()
local postsR = 0; for i = nR + 1, #registro.emparejar do if emp(i).url == PUENTE .. "emparejar" then postsR = postsR + 1 end end
local confR = Comun.config()
ok(postsR == 0 and emp(nR + 1).llave == pLlaveG and confR and confR.llave == pLlaveG and Comun.leerArchivo(Comun.ruta("emparejar.txt")) == nil,
    "8 · aprobado con KOReader cerrado → al reabrir: «listo» con la llave guardada, sin pedir código; pantalla.conf la tiene y lo guardado se borra")
local TR = arriba(); if TR then UIManager:close(TR) end; correr(); Comun.olvidarMenu()
-- El Hub dice que la parte no sirve (400): se olvida y la próxima vez inventa otra.
f = io.open(TMP .. "/pantalla.conf", "wb"); f:write("# mi configuración\nPUENTE=" .. PUENTE .. "\nTABLERO_MIN=3\nLLAVE=\n"); f:close()
HUB.emp = { sal = SAL, falla = "Falta la parte del Kindle.", falla_http = 400 }
p1:onTableroSpacioAbrir(); correr()
E = arriba()
local c4 = JSON.decode(emp(#registro.emparejar).cuerpo or "{}") or {}
ok(E.estado == "error" and Comun.leerArchivo(Comun.ruta("emparejar.txt")) == nil and E.parte == nil, "8 · si el Hub dice que la parte no sirve (400), se olvida")
HUB.emp.falla, HUB.emp.falla_http, HUB.emp.estado = nil, nil, "esperando"
E:onToque(); correr()
local c5 = JSON.decode(emp(#registro.emparejar).cuerpo or "{}") or {}
ok(E.estado == "codigo" and c5.parte and c5.parte ~= c4.parte and guardado().PARTE == c5.parte, "8 · y el pedido siguiente va con una parte nueva")
-- Aprobado: la llave queda en pantalla.conf (solo la línea LLAVE=), el menú del perfil en el Kindle y se abre el tablero.
local LLF = E.pendiente
HUB.emp.estado, HUB.emp.menu = "listo", "inicio:Inicio;libros:Libros;spacio:Mi%20tablero;casa:Casa;musica:M%C3%BAsica;lectura:Lectura;familia:Familia;enfoque:Enfoque;ciudades:Ciudades;ajustes:Ajustes;malo:%3Cx%3E"
local npt = #registro.pedidos
turno(); correr()
local conf = Comun.leerArchivo(TMP .. "/pantalla.conf") or ""
local T8 = arriba()
local pt = registro.pedidos[npt + 2] or {}
ok(conf == "# mi configuración\nPUENTE=" .. PUENTE .. "\nTABLERO_MIN=3\nLLAVE=" .. LLF .. "\n" and Comun.config() and Comun.config().llave == LLF and E.pendiente == nil,
    "8 · aprobado: guarda la llave en pantalla.conf cambiando solo la línea LLAVE= (lo demás igual) y la olvida de la memoria")
ok(T8 and T8.name == "tablero_spacio" and E.vivo == false and pt.headers and pt.headers["X-Kindle-Llave"] == LLF and pt.headers["X-Kindle-Vista"] == "configurar" and T8.vista == "configurar",
    "8 · un Kindle de familia (sin marca) abre el QR de la configuración en el celular (vista «configurar» del Hub, #1170 T4), que ya pide con su llave nueva")
ok(Comun.nombre("spacio") == "Mi tablero" and Comun.nombre("musica") == "Música" and Comun.marca() == "" and Comun.titulo() == "Tablero" and Comun.nombre("malo") == "Malo",
    "8 · lo que dice el propio Kindle sale del menú de su perfil: «Mi tablero», sin la marca Spacio (lo raro no entra)")
local Aj = require("tablero_ajustes"):new{ app = { version = function() return 9 end } }
local ta = textos(Aj)
ok(ta:find("Mi tablero", 1, true) and not ta:find("Spacio", 1, true) and ta:find("Pantalla de descanso del tablero", 1, true) and ta:find("Tablero · versión 9", 1, true), "8 · Ajustes (dibujado en el Kindle) dice «Mi tablero» y nunca Spacio en un Kindle de familia")
local abiertas = {}
local Aj2 = require("tablero_ajustes"):new{ app = { version = function() return 9 end, abrirVista = function(_, v) abiertas[#abiertas + 1] = v end } }
local f1 = Aj2:filas()[1]
f1.accion()
-- 9-dic-2026 · Idioma · Language en Ajustes (Juan: «se debe poder cambiar en la configuración del tablero»).
do
    local Idioma = require("tablero_idioma")
    local fi = Aj2:filas()[2]
    ok(fi.titulo == "Idioma · Language" and fi.opciones and fi.elegida() == "es" and ta:find("English", 1, true) and ta:find("Español", 1, true),
        "8 · Ajustes de familia: después de «Configurar desde el celular», «Idioma · Language» con Español (elegido) y English")
    local na = #(registro.acciones_hub or {})
    Aj2:cambiarIdioma("en"); correr()
    local ai = (registro.acciones_hub or {})[na + 1] or {}
    local pa
    for k = #registro.pedidos, 1, -1 do if registro.pedidos[k].url == PUENTE .. "accion" then pa = registro.pedidos[k]; break end end
    ok(ai.accion == "idioma" and ai.i == "en" and pa and pa.headers["X-Kindle-Llave"] == LLF and not pa.cuerpo:find("kdl_", 1, true)
        and Idioma.actual() == "en" and (Comun.leerArchivo(Comun.ruta("idioma.txt")) or "") == "en\n" and G_reader_settings.d.language == "en" and programado(2),
        "8 · tocar English: le avisa al Hub (POST /accion {accion: idioma, i: en}, la llave solo en el encabezado), lo guarda en el Kindle, pone KOReader en inglés y lo reabre")
    ok(Idioma.t("Idioma · Language") == "Language · Idioma" and Aj2:filas()[2].titulo == "Language · Idioma" and Idioma.t("Sin traducción {n}", { n = 3 }) == "Sin traducción 3",
        "8 · en inglés, lo que dibuja el Kindle sale de Idioma.t (sin inglés, el español; {n} se cambia)")
    HUB.idioma_falla = true
    local function quitarReabrir() for k = #cola, 1, -1 do if cola[k].s == 2 then table.remove(cola, k) end end end
    quitarReabrir()
    Aj2:cambiarIdioma("es"); correr()
    ok(Idioma.actual() == "en" and not programado(2) and G_reader_settings.d.language == "en", "8 · si el Hub dice que no, el Kindle no cambia de idioma ni reabre KOReader")
    HUB.idioma_falla = nil
    Aj2:cambiarIdioma("es"); correr()
    local volvio = programado(2); quitarReabrir()
    ok(volvio and Idioma.actual() == "es" and G_reader_settings.d.language == "es" and Idioma.t("Idioma · Language") == "Idioma · Language", "8 · y de vuelta a Español")
end
ok(ta:find("Configurar desde el celular", 1, true) and f1.titulo == "Configurar desde el celular" and abiertas[1] == "configurar",
    "8 · Ajustes de un Kindle de familia empieza con «Configurar desde el celular», que abre el QR (vista «configurar»)")
-- El menú también llega con cada pantalla (X-Tablero-Menu): el de un principal trae Spacio y la marca.
HUB.menu = "inicio:Inicio;libros:Libros;spacio:Spacio;casa:Casa;musica:M%C3%BAsica;lectura:Lectura;familia:Familia;enfoque:Enfoque;ciudades:Ciudades;ajustes:Ajustes;marca:Spacio"
T8:bajarTablero(); correr()
ok(Comun.nombre("spacio") == "Spacio" and Comun.marca() == "Spacio" and Comun.titulo() == "Tablero Spacio" and (Comun.leerArchivo(Comun.ruta("menu.txt")) or "") == HUB.menu, "8 · el menú del perfil llega también con el tablero (X-Tablero-Menu) y queda guardado para usarlo sin red")
local filasP = require("tablero_ajustes"):new{ app = { version = function() return 9 end } }:filas()
local hayConf = false; for _, f in ipairs(filasP) do if f.titulo == "Configurar desde el celular" then hayConf = true end end
ok(not hayConf and filasP[1].titulo == "Idioma · Language" and filasP[2].titulo == "Ir al Kindle", "8 · el Kindle del principal no tiene «Configurar desde el celular» (lo suyo se cambia en la app de Alma); empieza con el idioma")
HUB.menu = nil
UIManager:close(T8)
Comun.olvidarMenu()
ok(prevent == 0 and Comun.nombre("spacio") == "Spacio", "8 · preventStandby y allowStandby quedan parejos; sin menú del Hub, los nombres de siempre")
HUB.emp = nil
end
-- ── 9 · Listas (Kindle) ──
do
f = io.open(TMP .. "/pantalla.conf", "wb"); f:write("PUENTE=" .. PUENTE .. "\nLLAVE=" .. LLAVE .. "\n"); f:close()
Screen:setRotationMode(3)
local app = { abrirLibro = function(_, r) registro.abiertos[#registro.abiertos + 1] = r end, abrirTablero = function() end, salir = function() end, olvidar = function() end }
local LL = Libros:new{ app = app }
correr()
local zorba = LL.b.por_ruta[DOCS .. "/Zorba.epub"]
LL:menuLibro(zorba)
ok(tocarBoton(dialogo(), "Agregar a una lista"), "9 · el ⋮ de una portada: «Agregar a una lista…»")
ok(tocarBoton(dialogo(), "Nueva lista"), "9 · elegir una lista o «Nueva lista…»")
local dn = dialogo()
ok(dn and dn.teclado and dn.title == "Nueva lista", "9 · «Nueva lista…» abre el teclado de KOReader (InputDialog)")
dn.texto = "  Para la playa  "
tocarBoton(dn, "Guardar")
local playa = Biblio.porNombre("Para la playa")
ok(playa and playa.sugerida == false and Biblio.contiene(playa, zorba.id), "9 · la lista nueva queda con el libro adentro (de Juan, no sugerida)")
Biblio.olvidar()
ok(Biblio.porNombre("Para la playa") and Biblio.contiene(Biblio.porNombre("Para la playa"), zorba.id), "9 · se guarda en el Kindle (se vuelve a leer del archivo)")
LL:menuLibro(zorba); tocarBoton(dialogo(), "Agregar a una lista")
ok(tocarBoton(dialogo(), "Quitar de «Para la playa»") and not Biblio.contiene(Biblio.porNombre("Para la playa"), zorba.id), "9 · si ya está, el mismo menú la quita")
-- Pantalla Listas
LL:ir("listas")
local tl, bl = textos(LL)
dibujo(bl, "libros-v2-listas_1024x758")
ok(tl:find("Listas", 1, true) and tl:find("Filosofía · 3", 1, true) and tl:find("sugerida", 1, true) and tl:find("Nueva lista", 1, true) and tl:find("Reclasificar", 1, true) and #bl.fuera == 0, "9 · «Listas»: cada lista como fila, con «sugerida», «+ Nueva lista» y «Reclasificar»")
local fil = Biblio.porNombre("Filosofía")
LL:menuLista(fil)
ok(tocarBoton(dialogo(), "Renombrar"), "9 · el ⋮ de una lista: Renombrar")
local dr = dialogo(); dr.texto = "Pensar despacio"; tocarBoton(dr, "Guardar")
ok(Biblio.lista(fil.id).nombre == "Pensar despacio" and Biblio.lista(fil.id).sugerida == false, "9 · renombrada, deja de ser sugerida")
local cie = Biblio.porNombre("Ciencia")
LL:menuLista(cie); tocarBoton(dialogo(), "Borrar")
local cb = dialogo()
ok(cb and cb.ok_text == "Borrar" and cb.text:find("Los libros no se borran", 1, true), "9 · Borrar pregunta antes (ConfirmBox)")
cb.ok_callback(); UIManager:close(cb)
ok(Biblio.porNombre("Ciencia") == nil, "9 · la lista se borra")
-- Una lista abierta: quitar un libro desde su ⋮
local pen = Biblio.lista(fil.id)
LL:ir("grilla", { titulo = pen.nombre, libros = Biblio.deIds(pen.libros, LL.b.por_id), lista = pen, desde_listas = true })
local primero = LL.grilla.libros[1]
LL:menuLibro(primero)
ok(tocarBoton(dialogo(), "Quitar de «Pensar despacio»") and #LL.grilla.libros == 2, "9 · dentro de una lista, el ⋮ quita el libro")
botonCon(LL, function(b) return b.g.y < 60 and b.g.x < 260 end).accion()
ok(LL.vista == "listas", "9 · «‹ Libros» desde una lista vuelve a Listas")
-- Reclasificar: salta la huella; la sugerida borrada no vuelve
local npc = #registro.pedidos
LL:clasificar(true); correr()
local ult = registro.pedidos[#registro.pedidos]
ok(#registro.pedidos == npc + 1 and ult.headers["X-Kindle-Forzar"] == "1" and registro.mensajes[#registro.mensajes]:find("^Listo: ") ~= nil, "9 · «Reclasificar» pide otra vez (X-Kindle-Forzar: 1) y avisa cuántas sugeridas quedaron")
ok(Biblio.porNombre("Ciencia") == nil and Biblio.porNombre("Pensar despacio") and Biblio.porNombre("Para la playa") and Biblio.porNombre("Filosofía") == nil, "9 · lo que Juan editó o borró se respeta (Ciencia no vuelve; Filosofía ahora es «Pensar despacio»)")
-- Un libro nuevo cambia la huella y se vuelve a clasificar al abrir
LL:onCloseWidget()
f = io.open(DOCS .. "/Odisea.epub", "wb"); f:write("x"); f:close()
local npn = #registro.pedidos
local LN = Libros:new{ app = app }; correr()
ok(#registro.pedidos == npn + 1, "9 · si entra un libro nuevo, la huella cambia y se vuelve a pedir")
LN:onCloseWidget()
-- Sin llave: «Reclasificar» lo dice y no pide nada
f = io.open(TMP .. "/pantalla.conf", "wb"); f:write("PUENTE=" .. PUENTE .. "\nLLAVE=\n"); f:close()
local LS = Libros:new{ app = app }; correr()
local nps = #registro.pedidos
LS:clasificar(true); correr()
ok(#registro.pedidos == nps and registro.mensajes[#registro.mensajes]:find("Ajustes → Kindle", 1, true), "9 · sin llave no se clasifica y dice qué hacer (aprobar este Kindle)")
LS:onCloseWidget()

end
-- ── 10 · Enfoque: la una cosa de hoy (solo en el Kindle) ──
do
f = io.open(TMP .. "/pantalla.conf", "wb"); f:write("PUENTE=" .. PUENTE .. "\nLLAVE=" .. LLAVE .. "\n"); f:close()
local Enfoque = require("tablero_enfoque")
local AHORA = os.time({ year = 2026, month = 11, day = 30, hour = 20, min = 5 })
ok(Enfoque.dia(0, AHORA) == "2026-11-30" and Enfoque.dia(1, AHORA) == "2026-11-29" and Enfoque.dia(30, AHORA) == "2026-10-31", "10 · los días del Kindle: hoy, ayer y hace 30")
local od = { dias = { ["2026-11-29"] = true, ["2026-11-28"] = true, ["2026-11-27"] = true, ["2026-11-26"] = false, ["2026-11-20"] = true, ["2026-11-19"] = true, ["2026-11-18"] = true, ["2026-11-17"] = true }, texto = "", fecha = "" }
local r1, rec1 = Enfoque.racha(od, AHORA)
od.dias["2026-11-30"] = true
local r2 = Enfoque.racha(od, AHORA)
ok(r1 == 3 and rec1 == 4 and r2 == 4, "10 · la racha cuenta hasta ayer si hoy todavía no, y el récord sale de lo guardado (" .. r1 .. ", " .. rec1 .. ", " .. r2 .. ")")
p1:onTableroSpacioAbrir(); correr()
arriba().app:abrirEnfoque(); correr()
local E = arriba()
local te, be = textos(E)
dibujo(be, "menu-enfoque_1024x758")
ok(E.name == "tablero_enfoque" and te:find("PRIORIDAD DE HOY", 1, true) and te:find("Escribir", 1, true) and te:find("días seguidos", 1, true) and te:find("LOS ÚLTIMOS 30 DÍAS", 1, true) and #be.fuera == 0, "10 · Enfoque: la una cosa, «Escribir», la racha y los 30 días (nada se sale)" .. (be.fuera[1] and (": " .. be.fuera[1]) or ""))
botonCon(E, function(b) return b.g.x > 90 and b.g.x < 140 and b.g.y > 250 and b.g.w < 300 end).accion()
local di = dialogo()
ok(di and di.teclado and di.title == "Prioridad de hoy", "10 · «Escribir» abre el teclado de KOReader")
di.texto = "  Firmar la renovación de Mónaco "
tocarBoton(di, "Guardar")
local guardado = Comun.leerArchivo(DATA .. "/settings/tablero-enfoque.json") or ""
ok(guardado:find("Firmar la renovación de Mónaco", 1, true) and guardado:find(Enfoque.dia(0), 1, true), "10 · se guarda en el Kindle (settings/tablero-enfoque.json) con la fecha de hoy")
botonCon(E, function(b) return b.g.x > 90 and b.g.x < 140 and b.g.w > 300 end).accion()
local o2 = Enfoque.leer()
ok(o2.dias[Enfoque.dia(0)] == true and Enfoque.racha(o2) >= 1 and textos(E):find("¡hecha!", 1, true), "10 · el cuadro la marca hecha y la racha sube")
local te2, be2 = textos(E); dibujo(be2, "menu-enfoque-hecha_1024x758")
botonCon(E, function(b) return b.g.x == 0 and b.g.y > 600 and b.g.y < 620 end).accion(); correr()
ok(arriba().name == "tablero_spacio" and arriba().vista == "ciudades", "10 · desde Enfoque, el menú abre Ciudades")
-- Lectura: «Abrir» con el .azw3 de Amazon en documents (KOReader no lo abre: Juan, 29-nov) y nada en el Hub
f = io.open(DOCS .. "/Lectura de la semana · 28-nov-2026.azw3", "wb"); f:write("x"); f:close()
local na = #registro.abiertos
arriba().app:abrirLectura(); correr()
ok(registro.abiertos[na + 1] == nil, "10 · Lectura «Abrir»: el .azw3 que convierte Amazon no se abre (KOReader dice «not supported»)")

end
-- ── 11 · KOReader como pantalla por defecto (tablero.sh) y la pantalla de descanso ──
do
Comun.EXT = TMP .. "/ext"; Comun.AUTO = Comun.EXT .. "/config/koreader.auto"
real_execute('mkdir -p "' .. Comun.EXT .. '/config" "' .. Comun.EXT .. '/cache"')
ok(not Comun.autoActivo(), "11 · sin koreader.auto, apagado")
local nc = #registro.comandos
G_reader_settings.d.screensaver_type = "cover"
local item
local mi = {}; p1:addToMainMenu(mi)
for _, it in ipairs(mi.tablero_spacio.sub_item_table) do if it.text == "Abrir KOReader al prender y al cargar" then item = it end end
ok(item and not item.checked_func(), "11 · en el menú de KOReader: «Abrir KOReader al prender y al cargar»")
item.callback()
local cmds = table.concat(registro.comandos, "\n", nc + 1)
ok(Comun.autoActivo() and item.checked_func() and cmds:find("SILENCIO=1 sh " .. Comun.EXT .. "/bin/tablero.sh arranque_si", 1, true) and cmds:find("tablero.sh encender", 1, true), "11 · prendido: koreader.auto, el arranque al prender (arranque_si) y el vigilante, sin escribir encima (SILENCIO=1)")
ok(G_reader_settings.d.screensaver_type == "random_image" and G_reader_settings.d.screensaver_dir == Comun.carpetaDescanso() and G_reader_settings.d.screensaver_show_message == false and G_reader_settings.d.tablero_spacio_descanso_previo.screensaver_type == "cover", "11 · la pantalla de descanso de KOReader toma la imagen de Spacio (y guarda la de antes)")
-- El tablero baja la vista Reposo de pie para el descanso (cada 30 min)
p1:onTableroSpacioAbrir(); correr()
local T2 = arriba()
local rp
for i = #registro.pedidos, 1, -1 do local x = registro.pedidos[i]; if x.headers and x.headers["X-Kindle-Vista"] == "reposo" then rp = x; break end end
ok(rp and rp.url == PUENTE .. "?ancho=758&alto=1024" and rp.headers["X-Kindle-Horizontal"] == nil and rp.headers["X-Kindle-Llave"] == LLAVE and Comun.esPng(Comun.archivoDescanso()), "11 · baja Reposo de pie (sin X-Kindle-Horizontal) a la carpeta del descanso")
local nr = 0; T2:irA("tablero"); correr()
for _, x in ipairs(registro.pedidos) do if x.headers and x.headers["X-Kindle-Vista"] == "reposo" then nr = nr + 1 end end
ok(nr == 1, "11 · y no otra vez antes de 30 min")
nc = #registro.comandos
item.callback()
cmds = table.concat(registro.comandos, "\n", nc + 1)
ok(not Comun.autoActivo() and cmds:find("arranque_no", 1, true) and G_reader_settings.d.screensaver_type == "cover" and G_reader_settings.d.screensaver_dir == nil, "11 · apagado: sin koreader.auto, sin arranque, y la pantalla de descanso vuelve a la de antes")
UIManager:close(T2)
ok(prevent == 0, "11 · preventStandby y allowStandby siguen parejos")

end
-- ── 12 · Libros A (Juan, 29-nov): portada de respaldo, título limpio, nombre debajo, avance y buscador ──
do
local tl1, al1 = Biblio.limpiar("cuentos_de_la_selva-horacio_quiroga(1)", true)
local tl2, al2 = Biblio.limpiar("Fausto - Goethe (z-lib.org)", true)
local tl3 = Biblio.limpiar("Atomic Habits (PDFDrive)", true)
local tl4, al4 = Biblio.limpiar("Cartas-a-Lucilio", true)
local tl5 = Biblio.limpiar("Biblia Reina-Valera 1960", true)
local tl6, al6, h6 = Biblio.limpiar("2ccf7ab2b4690e8b", true)
local tl7 = Biblio.limpiar("El_principito [libgen.rs]", true)
local tl8 = Biblio.limpiar("(1)", true)
ok(tl1 == "Cuentos de la selva" and al1 == "Horacio Quiroga" and tl2 == "Fausto" and al2 == "Goethe" and tl3 == "Atomic Habits", "12 · título limpio: sin «(1)», «(z-lib.org)» ni «(PDFDrive)», _ como espacio y el autor aparte tras el guion (" .. tostring(tl1) .. " / " .. tostring(al1) .. ")")
ok(tl4 == "Cartas a Lucilio" and al4 == "" and tl5 == "Biblia Reina-Valera 1960" and tl7 == "El principito" and tl8 == "Sin título", "12 · un guion entre palabras sueltas es espacio (Cartas a Lucilio); dentro de un título con espacios se queda (Reina-Valera)")
ok(tl6 == "Sin título" and al6 == "" and h6 == "2ccf7ab2" and Biblio.nombre({ titulo = tl6, hash = h6 }) == "Sin título · 2ccf7ab2", "12 · un hash de 12+ hexadecimales es «Sin título» (debajo «Sin título · 2ccf7ab2»)")
ok(Biblio.mayusculas("Séneca y Ñúñez") == "SÉNECA Y ÑÚÑEZ" and Biblio.normalizar("  Séneca, CARTAS!  ") == "seneca cartas", "12 · versalitas con tildes y la comparación sin tildes ni mayúsculas")
-- Una biblioteca como la del prototipo (12 libros del dibujo + 14 más: 3 páginas de 12)
local DOCS2 = TMP .. "/documents2"
real_execute('mkdir -p "' .. DOCS2 .. '"')
local A_LIBROS = { "Atomic Habits.epub", "The One Minute Manager - Ken Blanchard.epub", "Biblia Reina-Valera 1960.epub", "The_12th_Planet-Zecharia_Sitchin.pdf",
    "Dune.epub", "A Glimpse at Guatemala.pdf", "Atemorizarla tierra (Prefacio).epub", "cuentos_de_la_selva-horacio_quiroga(1).pdf", "Cosmos.epub",
    "2ccf7ab2b4690e8b.pdf", "Cartas a Lucilio.epub", "Fausto - Goethe (z-lib.org).epub" }
for i = 1, 14 do A_LIBROS[#A_LIBROS + 1] = string.format("Relleno %02d.epub", i) end
for i, n in ipairs(A_LIBROS) do local fa = io.open(DOCS2 .. "/" .. n, "wb"); fa:write("x"); fa:close() end
for i = #HIST, 1, -1 do HIST[i] = nil end
for i = 1, 12 do HIST[i] = { file = DOCS2 .. "/" .. A_LIBROS[i] } end
local function d2(n) return DOCS2 .. "/" .. n end
AVANCE[d2("Atomic Habits.epub")] = 0.42; AVANCE[d2("The One Minute Manager - Ken Blanchard.epub")] = 0.1; AVANCE[d2("Biblia Reina-Valera 1960.epub")] = 0.23
AVANCE[d2("The_12th_Planet-Zecharia_Sitchin.pdf")] = 0.05; AVANCE[d2("cuentos_de_la_selva-horacio_quiroga(1).pdf")] = 0.64; AVANCE[d2("Cartas a Lucilio.epub")] = 1.0
local tapa = function() return { free = function() end } end
BIM_INFO[d2("Atomic Habits.epub")] = { has_meta = "Y", title = "Atomic Habits", authors = "James Clear", cover_fetched = "Y", has_cover = "Y", cover_bb = tapa() }
BIM_INFO[d2("Dune.epub")] = { has_meta = "Y", title = "Dune", authors = "Frank Herbert", cover_fetched = "Y", has_cover = "Y", cover_bb = tapa() }
BIM_INFO[d2("Cosmos.epub")] = { has_meta = "Y", title = "Cosmos", authors = "Carl Sagan", cover_fetched = "Y", has_cover = "Y", cover_bb = tapa() }
BIM_INFO[d2("The_12th_Planet-Zecharia_Sitchin.pdf")] = { cover_fetched = "Y", has_cover = "Y", cover_bb = tapa() }   -- un PDF con «portada» (la primera página)
BIM_INFO[d2("A Glimpse at Guatemala.pdf")] = { has_meta = "Y", title = "A Glimpse at Guatemala", authors = "Unknown", cover_fetched = "Y" }
BIM_INFO[d2("Cartas a Lucilio.epub")] = { has_meta = "Y", title = "Cartas a Lucilio", authors = "Séneca", cover_fetched = "Y" }
BIM_INFO[d2("Atemorizarla tierra (Prefacio).epub")] = { cover_fetched = "Y", has_cover = "Y", cover_bb = { free = function() end, getWidth = function() return 24 end, getHeight = function() return 36 end } }
Comun.CARPETA_LIBROS = DOCS2
Screen:setRotationMode(3)
local LA = Libros:new{ app = app }; correr()
LA:verTodo()
local ta, ba = textos(LA)
dibujo(ba, "libros-A-real_1024x758")
local porT = {}; for _, x in ipairs(LA.b.libros) do porT[x.titulo] = x end
ok(#LA.b.libros == 26 and LA.paginas == 3 and ta:find("| 26 | libros |", 1, true) and ta:find("1 / 3", 1, true) and #ba.fuera == 0, "12 · Ver todo: 2 filas × 6 portadas, el total arriba y ‹ 1 / 3 › abajo (nada se sale)" .. (ba.fuera[1] and (": " .. ba.fuera[1]) or ""))
ok(ta:find("Toda tu biblioteca", 1, true) and ta:find("lo último leído primero", 1, true) and ta:find("Buscar por título o autor", 1, true) and ta:find("Libros", 1, true), "12 · arriba «‹ Libros» y el buscador; abajo «Toda tu biblioteca · lo último leído primero»")
ok(porT["The 12th Planet"] and porT["The 12th Planet"].autor == "Zecharia Sitchin" and porT["Cuentos de la selva"] and porT["Fausto"] and porT["Fausto"].autor == "Goethe" and porT["A Glimpse at Guatemala"].autor == "", "12 · la biblioteca usa el título limpio (y el autor «Unknown» no se muestra)")
local function idDe(t) return porT[t] and porT[t].id end
ok(LA.respaldos[idDe("The 12th Planet")] and LA.respaldos[idDe("A Glimpse at Guatemala")] and LA.respaldos[idDe("Cartas a Lucilio")] and not LA.respaldos[idDe("Atomic Habits")] and not LA.respaldos[idDe("Dune")], "12 · portada de respaldo para PDF (aunque traiga imagen) y sin portada; la original si la hay")
ok(LA.respaldos[idDe("Atemorizarla tierra (Prefacio)")], "12 · una imagen muy chica (24 × 36) usa la de respaldo")
ok(ta:find("ARCHIVO 2CCF7AB2", 1, true) and ta:find("SÉNECA", 1, true) and ta:find("GOETHE", 1, true) and ta:find("HORACIO QUIROGA", 1, true), "12 · la portada de respaldo lleva el autor en versalitas («ARCHIVO 2CCF7AB2» si era un hash)")
local blancas = 0; for _, o in ipairs(ba.ops) do if o[1] == "rect" and o[6] == 255 and o[4] > 100 and o[5] > 150 then blancas = blancas + 1 end end
local filetes = 0; for _, o in ipairs(ba.ops) do if o[1] == "borde" and o[6] == 0 then filetes = filetes + 1 end end
ok(blancas >= 8 and filetes >= 16, "12 · respaldo A: fondo blanco con doble filete (" .. blancas .. " blancas, " .. filetes .. " filetes)")
ok(ta:find("| Sin título · | 2ccf7ab2 |", 1, true) and ta:find("| Cuentos de la | selva | 64 % |", 1, true) and ta:find("| Atomic Habits | 42 % |", 1, true) and ta:find("64 %", 1, true) and ta:find("Terminado", 1, true) and not ta:find("100 %", 1, true), "12 · el nombre debajo de cada portada (2 líneas como mucho), el % si se empezó y «Terminado» al 100 %")
local serifMax = 0; for _, o in ipairs(ba.ops) do if o[1] == "texto" and o.serif and o[6] == 0 then serifMax = math.max(serifMax, o.size) end end
ok(serifMax >= 20, "12 · el título del respaldo se agranda si es corto (" .. serifMax .. " px)")
local chicos = {}
for _, b in ipairs(LA.botones) do
    local esMenu = b.g.x == 0
    local esPortada = b.mantener ~= nil
    if not esMenu and not esPortada and (b.g.w < 90 or b.g.h < 90) then chicos[#chicos + 1] = b.g.x .. "," .. b.g.y .. "," .. b.g.w .. "x" .. b.g.h end
end
ok(#chicos == 0, "12 · «‹ Libros», el buscador y ‹ › se tocan con 90 px o más" .. (chicos[1] and (": " .. chicos[1]) or ""))
botonCon(LA, function(b) return b.g.x > 900 and b.g.y > 650 and b.g.w >= 90 end).accion()
ok(LA.pagina == 2 and registro.sucio[#registro.sucio] == "full" and textos(LA):find("2 / 3", 1, true), "12 · › pasa a la página 2 con refresco completo")
-- El buscador
botonCon(LA, function(b) return b.g.y == 0 and b.g.x > 200 and b.g.w > 300 end).accion()
local db = dialogo()
ok(db and db.teclado and db.title == "Buscar en tu biblioteca", "12 · tocar el buscador abre el teclado de KOReader")
db.texto = "  séneca "; tocarBoton(db, "Buscar")
local tb, bbu = textos(LA)
ok(LA.grilla.busqueda == "séneca" and #LA.grilla.libros == 1 and LA.grilla.libros[1].titulo == "Cartas a Lucilio" and tb:find("1 resultado para «séneca»", 1, true) and #bbu.fuera == 0, "12 · busca por autor con tilde: «1 resultado para «séneca»»")
dibujo(bbu, "libros-A-busqueda_1024x758")
ok(#Biblio.buscar(LA.b.libros, "SENECA") == 1 and #Biblio.buscar(LA.b.libros, "CUENTOS selva") == 1 and #Biblio.buscar(LA.b.libros, "quiroga") == 1 and #Biblio.buscar(LA.b.libros, "relleno") == 14, "12 · sin tildes ni mayúsculas, por título o autor, todas las palabras")
local cruz = botonCon(LA, function(b) return b.g.y == 0 and b.g.w >= 90 and b.g.w < 200 and b.g.x > 600 end)
ok(cruz ~= nil, "12 · con una búsqueda, la ✕ para limpiar (90 px)")
cruz.accion()
ok(LA.grilla.busqueda == nil and #LA.grilla.libros == 26, "12 · la ✕ vuelve a toda la biblioteca")
LA:mostrarBusqueda("zzz")
local tz, bz = textos(LA)
ok(#LA.grilla.libros == 0 and tz:find("Nada para «zzz»", 1, true) and tz:find("No encontré «zzz»", 1, true) and #bz.fuera == 0, "12 · sin resultados lo dice")
LA:verTodo()
-- ⋮ → «Usar portada de respaldo» / «Usar la original» (se guarda por libro)
local atomic, planeta = porT["Atomic Habits"], porT["The 12th Planet"]
LA:menuLibro(atomic)
ok(tocarBoton(dialogo(), "Usar portada de respaldo") and LA.respaldos[atomic.id] and Biblio.portada(atomic.id) == "respaldo", "12 · ⋮ «Usar portada de respaldo» la cambia")
Biblio.olvidar()
ok(Biblio.portada(atomic.id) == "respaldo", "12 · y se guarda en el Kindle (por libro)")
LA:menuLibro(atomic)
ok(tocarBoton(dialogo(), "Usar la original") and not LA.respaldos[atomic.id], "12 · ⋮ «Usar la original» vuelve a la imagen")
LA:menuLibro(planeta)
ok(tocarBoton(dialogo(), "Usar la original") and not LA.respaldos[planeta.id], "12 · a un PDF también se le puede poner la original")
LA:menuLibro(porT["A Glimpse at Guatemala"]); tocarBoton(dialogo(), "Usar la original")
ok(LA.respaldos[porT["A Glimpse at Guatemala"].id] and registro.mensajes[#registro.mensajes]:find("no trae portada propia", 1, true), "12 · sin portada propia se queda la de respaldo y lo dice")
LA:onCloseWidget()
-- De pie también cabe
Screen:setRotationMode(0)
local LPA = Libros:new{ app = app }; correr()
LPA:verTodo()
local _, bpa = textos(LPA); dibujo(bpa, "libros-A_de_pie_758x1024")
ok(#bpa.fuera == 0 and LPA.paginas >= 3, "12 · de pie: 4 por fila y nada se sale (758 × 1024)" .. (bpa.fuera[1] and (": " .. bpa.fuera[1]) or ""))
LPA:onCloseWidget()
Screen:setRotationMode(3)
Comun.CARPETA_LIBROS = DOCS

end

-- ── 13 · Portadas oficiales (Ronda 7, Juan: «que todos tuvieran su portada oficial») ──
do
ok(Biblio.isbn("urn:isbn:978-0-14-044933-4") == "9780140449334" and Biblio.isbn("ISBN 0-14-044933-7") == "0140449337" and Biblio.isbn("0-14-044933-9") == "" and Biblio.isbn("9780140449335") == "" and Biblio.isbn("uuid:1234") == "", "13 · ISBN de los metadatos solo si es de verdad (10 o 13 cifras con su dígito de control)")
ok(Biblio.urlPortada(PUENTE, "ol:123") == PUENTE .. "libros/portada/ol/123.jpg" and Biblio.urlPortada(PUENTE, "gb:AbCdEf123456") == PUENTE .. "libros/portada/gb/AbCdEf123456.jpg"
    and not Biblio.urlPortada(PUENTE, "https://otro.host/x.jpg") and not Biblio.urlPortada(PUENTE, "ol:../x") and not Biblio.urlPortada(PUENTE, "gb:a/b"), "13 · la imagen solo se pide al Worker, con la forma de la lista (nunca una dirección de afuera)")
local DOCS3 = TMP .. "/documents3"
real_execute('mkdir -p "' .. DOCS3 .. '"')
local P_LIBROS = { "Epicteto Enquiridion.pdf", "Marcus Aurelius' Meditations.epub", "The Daily Stoic Journal.pdf", "Thus Spoke Zarathustra.mobi",
    "Preámbulo.epub", "Con tapa propia.epub", "Desconocido raro.epub", "2ccf7ab2b4690e8b.pdf", "Imagen rota.epub" }
for _, n in ipairs(P_LIBROS) do local fa = io.open(DOCS3 .. "/" .. n, "wb"); fa:write("x"); fa:close() end
for i = #HIST, 1, -1 do HIST[i] = nil end
local function d3(n) return DOCS3 .. "/" .. n end
AVANCE[d3("Epicteto Enquiridion.pdf")] = 0.3
BIM_INFO[d3("Marcus Aurelius' Meditations.epub")] = { has_meta = "Y", title = "Meditations", authors = "Marcus Aurelius", cover_fetched = "Y", identifiers = "urn:isbn:978-0-14-044933-4" }
BIM_INFO[d3("Thus Spoke Zarathustra.mobi")] = { has_meta = "Y", title = "Thus Spoke Zarathustra", authors = "Friedrich Nietzsche", cover_fetched = "Y", has_cover = "Y", cover_w = 24, cover_h = 36,
    cover_bb = { free = function() end, getWidth = function() return 24 end, getHeight = function() return 36 end } }
BIM_INFO[d3("Con tapa propia.epub")] = { has_meta = "Y", title = "Con tapa propia", authors = "Alguien", cover_fetched = "Y", has_cover = "Y", cover_w = 300, cover_h = 450, cover_bb = { free = function() end } }
BIM_INFO[d3("Preámbulo.epub")] = { cover_fetched = "Y" }
BIM_INFO[d3("Desconocido raro.epub")] = { cover_fetched = "Y" }
BIM_INFO[d3("Imagen rota.epub")] = { cover_fetched = "Y" }
PORTADAS_HUB = { ["Epicteto Enquiridion"] = "ol:101", ["Meditations"] = "ol:102", ["The Daily Stoic Journal"] = "gb:AbCdEf123456", ["Thus Spoke Zarathustra"] = "ol:104",
    ["Preámbulo"] = "ol:105", ["Imagen rota"] = "ol:666" }
Comun.CARPETA_LIBROS = DOCS3
Screen:setRotationMode(3)
local appP = { abrirLibro = function() end, abrirTablero = function() end, salir = function() end, olvidar = function() end }
registro.portadas_hub, registro.portadas_img = {}, {}
local np = #registro.pedidos
local LO = Libros:new{ app = appP }
correr(true, 300)
local porT = {}; for _, x in ipairs(LO.b.libros) do porT[x.titulo] = x end
local ph = registro.portadas_hub[1]
local pedidosT = {}; for _, x in ipairs(ph and ph.libros or {}) do pedidosT[x.t] = x end
ok(#registro.portadas_hub == 1 and ph.llave == LLAVE and ph.forzar == nil, "13 · al abrir Libros busca las portadas que faltan en UN pedido al Worker (POST /libros/portadas, la llave solo en X-Kindle-Llave)")
local soloCuatro = true
for _, x in ipairs(ph and ph.libros or {}) do for k in pairs(x) do if k ~= "id" and k ~= "t" and k ~= "a" and k ~= "isbn" then soloCuatro = false end end end
ok(soloCuatro and not ph.cuerpo:find(DOCS3, 1, true) and not ph.cuerpo:find("/", 1, true) and not ph.cuerpo:find("0.3", 1, true) and not ph.cuerpo:find("kdl_", 1, true), "13 · al Worker van solo id, título, autor e ISBN: sin rutas, sin avance y sin la llave")
ok(pedidosT["Epicteto Enquiridion"] and pedidosT["The Daily Stoic Journal"] and pedidosT["Thus Spoke Zarathustra"] and pedidosT["Preámbulo"] and pedidosT["Meditations"] and pedidosT["Meditations"].isbn == "9780140449334" and pedidosT["Meditations"].a == "Marcus Aurelius",
    "13 · se buscan los PDF, los que no traen portada y los de imagen muy chica (con el ISBN si lo trae)")
ok(not pedidosT["Con tapa propia"] and not pedidosT["Sin título"], "13 · el que tiene su portada propia buena no se busca (se queda la suya), ni un «Sin título»")
local hostsOk, llaveOk = #registro.portadas_img >= 6, true
for _, x in ipairs(registro.portadas_img) do if x.url:find(PUENTE .. "libros/portada/", 1, true) ~= 1 then hostsOk = false end; if x.llave ~= LLAVE then llaveOk = false end end
ok(hostsOk and llaveOk, "13 · cada imagen se baja del Worker (GET /libros/portada/…), nunca de otro host (" .. #registro.portadas_img .. " imágenes)")
local carpeta = DATA .. "/cache/tablero-portadas"
local rEp, rDe, rRo = Biblio.oficial(porT["Epicteto Enquiridion"].id), select(2, Biblio.oficial(porT["Desconocido raro"].id)), select(2, Biblio.oficial(porT["Imagen rota"].id))
ok(rEp and rEp:find(carpeta, 1, true) == 1 and rEp:match("%.jpg$") and Biblio.oficial(porT["The Daily Stoic Journal"].id):match("%.png$"), "13 · la portada queda en disco (koreader/cache/tablero-portadas/<id>.jpg o .png, según lo que llegó)")
ok(type(rDe) == "table" and not rDe.f and not rDe.e and type(rRo) == "table" and not rRo.f and rRo.e == true and not Biblio.oficial(porT["Imagen rota"].id), "13 · lo no hallado se anota (no se busca cada vez); lo que llegó sin ser una imagen no se guarda")
LO:verTodo()
local _, bo = textos(LO)
dibujo(bo, "libros-oficiales_1024x758")
local enCache = 0; for _, o in ipairs(bo.ops) do if o[1] == "img" and o.file and o.file:find(carpeta, 1, true) == 1 then enCache = enCache + 1 end end
ok(LO.fuentes[porT["Epicteto Enquiridion"].id] == "oficial" and LO.fuentes[porT["The Daily Stoic Journal"].id] == "oficial" and LO.fuentes[porT["Thus Spoke Zarathustra"].id] == "oficial" and LO.fuentes[porT["Meditations"].id] == "oficial" and enCache >= 5,
    "13 · los PDF y los que salían con la de respaldo ahora muestran su portada oficial (" .. enCache .. " pintadas)")
ok(LO.fuentes[porT["Con tapa propia"].id] == "propia" and LO.fuentes[porT["Desconocido raro"].id] == "respaldo" and LO.fuentes[porT["Imagen rota"].id] == "respaldo" and #bo.fuera == 0, "13 · la propia buena se queda; sin oficial, la de respaldo")
ok(registro.sucio[#registro.sucio] == "full", "13 · al llegar las portadas, la página se vuelve a pintar (un refresco completo por lote)")
LO:onCloseWidget()
-- Otra vez en Libros: lo ya buscado no se vuelve a pedir
local LO2 = Libros:new{ app = appP }; correr(true, 300)
LO2:verTodo()
ok(#registro.portadas_hub == 1, "13 · al volver a Libros no se vuelve a buscar lo ya hallado o no hallado")
-- ⋮: la oficial, la de respaldo y la original
local ep = porT["Epicteto Enquiridion"]
textos(LO2); LO2:menuLibro(ep)
local dm = dialogo()
local function hay(d, t) for _, f in ipairs(d.buttons) do for _, b in ipairs(f) do if b.text == t then return true end end end return false end
ok(hay(dm, "Usar portada de respaldo") and hay(dm, "Usar la original") and not hay(dm, "Usar la portada oficial") and hay(dm, "Buscar portada otra vez"), "13 · ⋮ de un libro con la oficial: respaldo, original y «Buscar portada otra vez»")
tocarBoton(dm, "Usar portada de respaldo")
ok(LO2.fuentes[ep.id] == "respaldo", "13 · ⋮ «Usar portada de respaldo» la cambia")
LO2:menuLibro(ep); dm = dialogo()
ok(hay(dm, "Usar la portada oficial") and tocarBoton(dm, "Usar la portada oficial") and LO2.fuentes[ep.id] == "oficial" and Biblio.portada(ep.id) == "oficial", "13 · ⋮ «Usar la portada oficial» la vuelve a poner (se guarda por libro)")
-- ⋮ «Buscar portada otra vez» en uno que no se halló
local de = porT["Desconocido raro"]
PORTADAS_HUB["Desconocido raro"] = "ol:107"
LO2:menuLibro(de); tocarBoton(dialogo(), "Buscar portada otra vez"); correr(true, 300)
local ult = registro.portadas_hub[#registro.portadas_hub]
ok(#registro.portadas_hub == 2 and ult.forzar == "1" and #ult.libros == 1 and ult.libros[1].id == de.id, "13 · «Buscar portada otra vez» pide solo ese libro, con X-Kindle-Forzar: 1 (el Hub busca de nuevo)")
textos(LO2)
ok(LO2.fuentes[de.id] == "oficial" and registro.mensajes[#registro.mensajes] == "Listo: portada oficial puesta.", "13 · si la encuentra, la pone y lo dice")
-- Una imagen que se dañó en disco: se borra, se pinta la de respaldo y se vuelve a buscar
local rutaP = Biblio.oficial(porT["Preámbulo"].id)
local fr = io.open(rutaP, "wb"); fr:write("basura"); fr:close()
LO2:rearmar(); textos(LO2)
ok(LO2.fuentes[porT["Preámbulo"].id] == "respaldo" and not Biblio.oficial(porT["Preámbulo"].id) and Biblio.porBuscar(porT["Preámbulo"]), "13 · una portada dañada en disco no traba nada: se borra, sale la de respaldo y se vuelve a buscar")
-- Mantener: «Buscar portadas de toda la biblioteca» (también lo no hallado)
PORTADAS_HUB["Preámbulo"] = nil
LO2:menuGeneral(); tocarBoton(dialogo(), "Buscar portadas de toda la biblioteca"); correr(true, 300)
ult = registro.portadas_hub[#registro.portadas_hub]
local nombres = {}; for _, x in ipairs(ult.libros) do nombres[x.t] = true end
ok(#registro.portadas_hub == 3 and nombres["Preámbulo"] and not nombres["Epicteto Enquiridion"] and registro.mensajes[#registro.mensajes] == "No encontré portadas nuevas.", "13 · «Buscar portadas de toda la biblioteca» busca lo que falta y dice cuántas encontró")
-- Sin wifi: no se anota nada (se vuelve a intentar la próxima vez) y no se traba
SIN_RED = true
LO2:buscarOtraVez(porT["Preámbulo"]); correr(true, 300)
SIN_RED = false
ok(registro.mensajes[#registro.mensajes]:find("sin wifi", 1, true) and Biblio.porBuscar(porT["Preámbulo"]) and LO2.oficial_o == nil, "13 · sin wifi lo dice, no anota nada y suelta la red")
-- Juan la dejó con la de respaldo a propósito: no se busca sola
Biblio.elegirPortada(porT["Preámbulo"].id, "respaldo")
local antes = #registro.portadas_hub
LO2:portadasOficiales{}; correr(true, 300)
ok(#registro.portadas_hub == antes, "13 · un libro que Juan dejó con la de respaldo no se busca solo")
LO2:onCloseWidget()
local Red = require("tablero_red")
local fj = io.open(carpeta .. "/chica.jpg", "wb"); fj:write("\255\216\255\224" .. string.rep("j", 100)); fj:close()
ok(Red.esImagen(carpeta .. "/no-existe.jpg") == false and Red.esImagen(carpeta .. "/chica.jpg") == false and Red.esImagen(rEp) == true, "13 · Red.esImagen: un JPEG o PNG de 1,5 KB o más (lo chico o lo que no existe, no)")
os.remove(carpeta .. "/chica.jpg")
Comun.CARPETA_LIBROS = DOCS

end
-- ── 14 · La Lectura en el tablero (Ronda 7): temas y páginas ahí mismo, y el EPUB directo del Hub ──
do
local Lectura = require("tablero_lectura")
CARGANDO = true
--- Corre lo programado hasta «seg» segundos (la bajada de la Lectura espera a que la red esté libre: 1 s y luego de 5 en 5).
local function correrHasta(seg)
    for _ = 1, 80 do
        local i
        for k, t in ipairs(cola) do if t.s <= seg then i = k; break end end
        if not i then return end
        table.remove(cola, i).f()
    end
end
p1:onTableroSpacioAbrir(); correr()
T = arriba()
T:irA("lectura"); correr()
ok(T.vista == "lectura" and registro.lectura_navs[#registro.lectura_navs] == "", "13 · Lectura: la lista de temas (sin X-Kindle-Lectura)")
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 300, y = 280 } }); correr()
ok(registro.lectura_navs[#registro.lectura_navs] == "t0" and T.lectura_nav == "t0" and T.vista == "lectura", "13 · tocar un tema lo pide con X-Kindle-Lectura: t0 (se lee ahí mismo, nada sale del Kindle)")
local nacc = #(registro.acciones_hub or {})
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 900, y = 690 } }); correr()
ok(registro.lectura_navs[#registro.lectura_navs] == "t0p1" and #(registro.acciones_hub or {}) == nacc, "13 · › pide la página siguiente (t0p1) y no manda ninguna acción")
-- Mientras lee un tema, el Arte no lo interrumpe; la página que se ve se renueva con su tema.
local nl = #registro.lectura_navs
T:siguiente(); correr()
ok(T.estado == "tablero" and T.vista == "lectura" and registro.lectura_navs[nl + 1] == "t0p1", "13 · cargando y leyendo un tema: sin Arte, y la página se renueva igual (t0p1)")
-- Adelantar otra vista no lleva el tema de la Lectura.
ok(not registro.lectura_fuera, "13 · X-Kindle-Lectura solo va en la vista lectura")
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 200, y = 60 } }); correr()
ok(registro.lectura_navs[#registro.lectura_navs] == "" and T.lectura_nav == nil, "13 · «‹ Temas» vuelve a la lista")
-- El EPUB: la pantalla dice que hay una versión nueva → se baja sola a documents con su fecha.
HUB.lectura = { version = "20261128060000", fecha = "28-nov-2026" }
local nlec = #(registro.lecturas or {})
T:irA("lectura"); correr()
local ruta = DOCS .. "/Lectura de la semana · 28-nov-2026.epub"
local e = Lectura.estado()
ok(#registro.lecturas == nlec + 1 and registro.lecturas[nlec + 1].tengo == nil and registro.lecturas[nlec + 1].llave == LLAVE and existe(ruta) and e.version == "20261128060000" and e.ruta == ruta,
    "13 · una Lectura nueva se baja sola (GET /lectura.epub con la llave solo en el encabezado) a documents/«Lectura de la semana · 28-nov-2026.epub»")
local pl
for k = #registro.pedidos, 1, -1 do if registro.pedidos[k].url:find("lectura.epub", 1, true) then pl = registro.pedidos[k]; break end end
ok(pl and pl.url == PUENTE .. "lectura.epub" and not pl.url:find("kdl_", 1, true), "13 · la URL del libro no lleva la llave")
ok(not existe(DOCS .. "/.lectura-bajando.epub"), "13 · no quedan restos de la bajada")
T:irA("lectura"); correr()
ok(#registro.lecturas == nlec + 1, "13 · con la misma versión no la vuelve a bajar")
-- «Abrir»: el EPUB en el lector de KOReader.
local na = #registro.abiertos
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 850, y = 110 } }); correr()
ok(registro.abiertos[na + 1] == ruta and registro.sin_aviso == true, "13 · «Abrir» abre el EPUB en el lector de KOReader (sin el aviso «Abriendo archivo»)")
-- Cada 6 h pregunta con X-Lectura-Tengo; si es la misma, 304 y nada cambia.
p1:onTableroSpacioAbrir(); correr()
T = arriba()
local e1 = Lectura.estado(); e1.revisado = os.time() - 7 * 3600; Lectura.guardar(e1)
local n304 = #registro.lecturas
T:siguiente(); correrHasta(5)
ok(#registro.lecturas == n304 + 1 and registro.lecturas[n304 + 1].tengo == "20261128060000" and existe(ruta) and Lectura.estado().revisado >= os.time() - 5, "13 · cada 6 h pregunta con X-Lectura-Tengo; la misma versión (304) no baja nada")
T:siguiente(); correrHasta(5)
ok(#registro.lecturas == n304 + 1, "13 · y no vuelve a preguntar hasta dentro de 6 h")
-- Una Lectura nueva la misma semana (armada otra vez): «Abrir» la baja primero y abre la nueva.
T:irA("lectura"); correr()
HUB.lectura = { version = "20261128090000", fecha = "28-nov-2026" }
T.lectura_version = "20261128090000"   -- lo que dijo la última pantalla Lectura (X-Lectura-Version)
local nb = #registro.abiertos
T.app:abrirLectura(); correr()
ok(registro.abiertos[nb + 1] == ruta and Lectura.estado().version == "20261128090000", "13 · «Abrir» con una versión más nueva en el Hub: la baja (reemplaza la de esa semana) y la abre")
-- Lo que no es un EPUB no se guarda.
HUB.lectura = { version = "20261205060000", fecha = "5-dic-2026", cuerpo = "<html>no</html>" }
p1:onTableroSpacioAbrir(); correr()
T = arriba()
T:irA("lectura"); correrHasta(5)
ok(not existe(DOCS .. "/Lectura de la semana · 5-dic-2026.epub") and Lectura.estado().version == "20261128090000" and Lectura.estado().fallo > 0, "13 · si lo que llega no es un EPUB (zip), no se guarda y se reintenta más tarde")
ok(Lectura.esZona("t0") and Lectura.esZona("t12p3") and Lectura.esZona("temas") and not Lectura.esZona("t") and not Lectura.esZona("d0e") and not Lectura.esZona("abrir"), "13 · zonas de la Lectura: temas, t<n> y t<n>p<m>")
-- ── Ronda 8 · Revista: las fotos, las ediciones, el archivo y buscar ──
ok(Lectura.esZona("e47") and Lectura.esZona("e47t2k3") and Lectura.esZona("t0k1") and Lectura.esZona("e9t1p12") and Lectura.esZona("a0") and Lectura.esZona("qp2") and Lectura.esZona("buscar")
    and not Lectura.esZona("e") and not Lectura.esZona("e47x") and not Lectura.esZona("q0") and not Lectura.esZona("a"), "14 · zonas de la revista: e<n>, [e<n>]t<n>k<m>, a<p>, qp<m> y buscar")
ok(Lectura.esZona("t0k1c0") and Lectura.esZona("e47t2k3c12") and Lectura.esZona("t7k7c99") and not Lectura.esZona("t0c1") and not Lectura.esZona("t0k1c")
    and not Lectura.esZona("t0p1c0") and not Lectura.esZona("t0k1c1234"), "14 · Leer completo: [e<n>]t<n>k<m>c<p> (la página p del texto completo de la pieza) también solo cambia lo que se ve")
ok(Lectura.esZona("n") and Lectura.esZona("e47n") and not Lectura.esZona("nn") and not Lectura.esZona("e47nt0") and not Lectura.esZona("t0n") and not Lectura.esZona("en"),
    "14 · «N temas más ›» (1-dic-2026): n y e<n>n (todos los temas de la edición) también solo cambian lo que se ve")
ok(Lectura.normalizar("Reseñas en MÁLAGA!") == "resenas_en_malaga" and Lectura.normalizar("  ¿Qué? ") == "que" and Lectura.normalizar("<script>") == "script" and #Lectura.normalizar(string.rep("palabra ", 12)) <= 40
    and not Lectura.normalizar(string.rep("palabra ", 12)):find("_$"), "14 · lo que se escribe viaja sin tildes ni mayúsculas, solo a-z, 0-9 y _, hasta 40 (cortado en una palabra)")
local fl = Lectura.fotosDe("20261128060000.0.1:136,102,840,198;x.0.0:1,1,1,1;20261121060000.0.0:128,656,64,84;../../x:1,2,3,4")
ok(#fl == 2 and fl[1].v == "20261128060000" and fl[1].t == 0 and fl[1].p == 1 and fl[1].w == 840 and fl[2].h == 84, "14 · X-Lectura-Fotos: solo los huecos bien formados")
HUB.lectura = nil
HUB.fotos = "20261128060000.0.1:136,102,840,198;20261121060000.0.0:128,656,64,84"
registro.fotos = {}
p1:onTableroSpacioAbrir(); correr()
T = arriba()
T:irA("lectura"); correrHasta(5)
local fotos_ok = #registro.fotos == 2
for _, f in ipairs(registro.fotos) do if f.llave ~= LLAVE or f.url:find("kdl_", 1, true) or not f.url:match("^" .. PUENTE:gsub("%p", "%%%0") .. "lectura/foto/%d+/%d+/%d+%.jpg$") then fotos_ok = false end end
ok(fotos_ok and registro.fotos[1].url == PUENTE .. "lectura/foto/20261128060000/0/1.jpg", "14 · las fotos de la página se bajan una a una por el Worker (lectura/foto/<versión>/<tema>/<pieza>.jpg), con la llave solo en el encabezado")
ok(T.lectura_fotos and #T.lectura_fotos == 2 and T.lectura_fotos[1].bb and T.lectura_fotos[1].bb.w == 840 and T.lectura_fotos[1].bb.h == 198 and T.lectura_fotos[2].bb.w == 64,
    "14 · cada foto se recorta a su hueco (840 × 198, 64 × 84) y queda lista para pintar")
local bbf = nuevoBB(); T:paintTo(bbf, 0, 0)
ok(bbf.fotos and #bbf.fotos == 2 and bbf.fotos[1].x == 136 and bbf.fotos[1].y == 102 and #bbf.fuera == 0, "14 · las fotos se pintan encima de la imagen del Hub, en su hueco")
local carpetaF = Lectura.carpetaFotos()
ok(existe(carpetaF .. "/20261128060000-0-1.img") and not existe(carpetaF .. "/20261128060000-0-1.img.bajando"), "14 · las fotos quedan en koreader/cache/tablero-lectura (sin restos de la bajada)")
local primera = T.lectura_fotos[1].bb
T:irA("tablero"); correr()
ok(primera.libre == true and T.lectura_fotos == nil, "14 · al cambiar de pantalla las fotos se sueltan")
T:irA("lectura"); correrHasta(5)
ok(#registro.fotos == 2 and T.lectura_fotos and T.lectura_fotos[1].bb, "14 · otra vez en la Lectura: las fotos salen del Kindle, sin volver a bajarlas")
-- Una foto que no llega: no se reintenta en la misma página, y la página se ve igual
HUB.fotos = "20261205060000.1.0:136,102,840,198;20261205060000.1.1:556,60,380,560"
HUB.foto_falla = "/20261205060000/1/0.jpg"
T:irA("lectura"); correrHasta(5)
ok(#registro.fotos == 4 and T.lectura_fotos[1].fallo and not T.lectura_fotos[1].bb and T.lectura_fotos[2].bb, "14 · si una foto no llega (404), queda su hueco gris, sigue con la otra y no la reintenta en bucle")
HUB.foto_falla = nil
-- Juan, 4-dic-2026: «la Lectura no está actualizando las imágenes». (a) Una foto de la página que se ve que llega por otro
-- lado (lo que se guarda detrás) se pinta; antes bajarFotos la saltaba porque ya estaba en disco y quedaba el hueco gris.
Lectura.ponerFotos(T, "20261212060000.0.0:136,102,840,198", false)
local sinPintar = T.lectura_fotos and T.lectura_fotos[1] and not T.lectura_fotos[1].bb
local fa = io.open(carpetaF .. "/20261128060000-0-1.img", "rb"); local da = fa:read("*a"); fa:close()
local fb = io.open(carpetaF .. "/20261212060000-0-0.img", "wb"); fb:write(da); fb:close()
ok(sinPintar and Lectura.pintarLasQueYaEstan(T, "20261212060000-0-0") == 1 and T.lectura_fotos[1].bb and T.lectura_fotos[1].bb.w == 840,
    "14 · una foto de la página que se ve que llega por lo que se guarda detrás se pinta ya (antes quedaba el hueco gris)")
-- (b) Con la red bajando lo que se guarda detrás, la foto que se ve va primero (lo corta); con la red en otra cosa, espera.
local Red = require("tablero_red")
local nf = #registro.fotos
Red.pid, T.red = 4242, "vista"
Lectura.ponerFotos(T, "20261212060000.0.1:136,102,840,198", true); correrHasta(1)
local espero = #registro.fotos == nf and T.lectura_fotos[1].bb == nil
Red.pid, T.red = 4242, "guardar"
Lectura.ponerFotos(T, "20261212060000.0.2:136,102,840,198", true); correrHasta(5)
ok(espero and #registro.fotos == nf + 1 and registro.fotos[#registro.fotos].url == PUENTE .. "lectura/foto/20261212060000/0/2.jpg" and T.lectura_fotos[1].bb,
    "14 · la foto de la página que se ve corta lo que se guarda detrás y se baja ya; si la red está en una pantalla o un botón, espera")
Red.pid, T.red = nil, nil
T:irA("lectura"); correrHasta(5)
-- Buscar: el teclado de KOReader y lo escrito va como nav
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 450, y = 450 } }); correr()
local dB = dialogo()
ok(dB and dB.title == "Buscar en todas las ediciones" and dB.teclado == true, "14 · «Buscar» abre el teclado de KOReader")
dB.texto = "Reseñas en Málaga"
tocarBoton(dB, "Buscar"); correrHasta(5)
ok(registro.lectura_navs[#registro.lectura_navs] == "q0_resenas_en_malaga" and T.lectura_q == "resenas_en_malaga" and dialogo() ~= dB, "14 · lo buscado viaja como X-Kindle-Lectura «q0_resenas_en_malaga» (nada más sale del Kindle)")
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 730, y = 450 } }); correrHasta(5)
ok(registro.lectura_navs[#registro.lectura_navs] == "q1_resenas_en_malaga", "14 · › de la búsqueda pide la página siguiente con la misma búsqueda (q1_…)")
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 850, y = 450 } }); correrHasta(5)
ok(registro.lectura_navs[#registro.lectura_navs] == "e47t0k1", "14 · tocar un resultado abre esa pieza en su edición (e47t0k1)")
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 850, y = 570 } }); correrHasta(5)
ok(registro.lectura_navs[#registro.lectura_navs] == "t0k1c0" and T.lectura_nav == "t0k1c0" and T.vista == "lectura", "14 · «Leer completo ›» pide el texto completo de la pieza (t0k1c0) con X-Kindle-Lectura: se lee ahí mismo, nada sale del Kindle")
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 610, y = 450 } }); correrHasta(5)
ok(registro.lectura_navs[#registro.lectura_navs] == "a0" and T.lectura_nav == "a0", "14 · «Archivos» abre el archivo (a0)")
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 450, y = 450 } }); correr()
local dV = dialogo(); dV.texto = " ¿? "; tocarBoton(dV, "Buscar"); correr()
ok(T.nota and T.nota.texto:find("Escribe una palabra", 1, true) and registro.lectura_navs[#registro.lectura_navs] == "a0", "14 · buscar sin letras ni números no pide nada y lo dice")
HUB.fotos = nil
ok(Lectura.nombre("28-nov-2026") == "Lectura de la semana · 28-nov-2026.epub" and Lectura.nombre("../x"):find("/", 1, true) == nil, "13 · el nombre del archivo sale solo de una fecha bien formada")
UIManager:close(T)
HUB.lectura = nil
end
-- ── 15 · Ronda 7 · Sistema: Ajustes, volver al tablero, la computadora y el brillo ──
do
f = io.open(TMP .. "/pantalla.conf", "wb"); f:write("PUENTE=" .. PUENTE .. "\nLLAVE=" .. LLAVE .. "\n"); f:close()
Screen:setRotationMode(0)
local PS = require("pluginshare")
local Brillo = require("tablero_brillo")
for _, w in ipairs(pila) do if w.onCloseWidget then w:onCloseWidget() end end
pila = {}; cola = {}
-- Ajustes al final del menú (del Kindle, sin red)
ok(Comun.MENU[#Comun.MENU] == "ajustes" and Comun.nombre("ajustes") == "Ajustes" and not Comun.esVistaHub("ajustes"), "13 · Ajustes es la última opción del menú y es del Kindle (no la dibuja el Hub)")
p1:onTableroSpacioAbrir(); correr()
local T = arriba()
-- Juan, 5-dic-2026: «no me deja hacer tap en algunos botones, por ejemplo Ajustes». La franja del menú va por la medida
-- del Hub aunque las zonas que llegaron estén vacías, viejas o cortadas, y el borde de abajo también cuenta.
do
    local guardadas = T.zonas
    T.zonas = {}
    local z1, z2, z3 = T:zonaTocada({ x = 90, y = 757 }), T:zonaTocada({ x = 1, y = 700 }), T:zonaTocada({ x = 200, y = 700 })
    T.zonas = { { id = "ajustes", x = 0, y = 682, w = 80, h = 50 } }
    local z4 = T:zonaTocada({ x = 92, y = 750 })
    T.zonas = guardadas
    ok(z1 and z1.id == "ajustes" and z2 and z2.id == "ajustes" and z3 == nil and z4 and z4.id == "ajustes",
        "13 · Ajustes responde en toda su franja (x 0-95, hasta el borde de abajo) aunque las zonas lleguen vacías o cortas; fuera del menú, nada")
end
local np = #registro.pedidos
T:onToque(nil, { pos = { x = 40, y = 720 } }); correr()
local A = arriba()
ok(A and A.name == "tablero_ajustes" and T.vivo == false and #registro.pedidos == np and Screen:getRotationMode() == 3, "13 · tocar Ajustes (abajo del todo) abre la pantalla Ajustes, acostada y sin pedir nada al Hub")
local ta, ba = textos(A)
dibujo(ba, "sistema-ajustes_1024x758")
ok(#ba.fuera == 0 and ta:find("AJUSTES", 1, true) and ta:find("Ir al Kindle", 1, true) and ta:find("Abrir KOReader al prender y al cargar", 1, true) and ta:find("Pantalla de descanso de Spacio", 1, true)
    and ta:find("Bajar el brillo poco a poco", 1, true) and ta:find("pasar al modo USB", 1, true) and ta:find("Buscar actualización", 1, true) and ta:find("Explorador de archivos de KOReader", 1, true) and ta:find("versión", 1, true),
    "13 · Ajustes: Ir al Kindle, los cuatro Sí/No, Buscar actualización, el explorador y la versión (nada se sale)" .. (ba.fuera[1] and (": " .. ba.fuera[1]) or ""))
local sies = 0; for _, t in ipairs(ba.textos) do if t == "Sí" then sies = sies + 1 end end
ok(sies == 4 and conMenu(ba, ta, "ajustes"), "13 · cuatro Sí/No y el menú de la izquierda con Ajustes marcado al final")
local chicos = {}
for _, b in ipairs(A.botones) do if b.g.x > 0 and (b.g.w < 90 or b.g.h < 40) then chicos[#chicos + 1] = b.g.w .. "x" .. b.g.h end end
ok(#chicos == 0, "13 · cada botón de Ajustes se toca con 90 px o más de ancho" .. (chicos[1] and (": " .. chicos[1]) or ""))
-- El menú de la izquierda (de Libros, Enfoque y Ajustes): 10 opciones, Ajustes abajo del todo
local ultimo; for _, b in ipairs(A.botones) do if b.g.x == 0 and (not ultimo or b.g.y > ultimo.g.y) then ultimo = b end end
ok(ultimo and ultimo.g.y + ultimo.g.h >= 750 and ultimo.g.h >= 70, "13 · en el menú de la izquierda, Ajustes es la última opción (de " .. (ultimo and ultimo.g.h or 0) .. " px de alto: cabe sin desplazarse)")
-- Los botones de Ajustes (sin el menú), de arriba abajo y de izquierda a derecha
local function boton(w)
    local l = {}
    for _, b in ipairs(w.botones) do if b.g.x > 0 then l[#l + 1] = b end end
    table.sort(l, function(a, b) return a.g.y < b.g.y or (a.g.y == b.g.y and a.g.x < b.g.x) end)
    return l
end
local bs = boton(A)
-- filas: 1 Idioma (Español, English), 2 Ir al Kindle (1 botón), 3-6 Sí/No (2 cada una), 7 Buscar, 8 Abrir
ok(#bs == 2 + 1 + 4 * 2 + 2, "13 · 13 botones: Español, English, Ir al Kindle, 4 × (Sí, No), Buscar y Abrir")
ok(Brillo.encendido(), "13 · «Bajar el brillo poco a poco»: Sí de fábrica")
bs[9].accion()   -- fila 5 (brillo), «No»
ok(G_reader_settings.d.tablero_spacio_brillo == false and not Brillo.encendido(), "13 · tocar «No» en el brillo lo apaga")
bs = boton(arriba()); bs[8].accion()
ok(Brillo.encendido(), "13 · y «Sí» lo prende otra vez")
bs = boton(arriba()); bs[11].accion()
ok(not Sistema.usbActivo(), "13 · «Al conectar la computadora, pasar al modo USB»: No")
bs = boton(arriba()); bs[10].accion()
ok(Sistema.usbActivo(), "13 · y Sí otra vez")
local nc = #registro.comandos
Comun.EXT = TMP .. "/ext"; Comun.AUTO = Comun.EXT .. "/config/koreader.auto"; os.remove(Comun.AUTO)
bs = boton(arriba()); bs[4].accion()
ok(Comun.autoActivo() and table.concat(registro.comandos, "\n", nc + 1):find("arranque_si", 1, true) and Comun.descansoActivo(), "13 · «Abrir KOReader al prender y al cargar: Sí» pone koreader.auto, el arranque y la pantalla de descanso (como el menú de KOReader)")
-- Ir al Kindle: pregunta y cierra KOReader limpio
A = arriba(); boton(A)[3].accion()
local cb = dialogo()
ok(cb and cb.ok_text == "Ir al Kindle" and cb.text:find("Vuelve solo al conectar el cargador", 1, true), "13 · «Ir al Kindle» pregunta antes (y dice cómo vuelve)")
local cerrados = {}
ReaderUI.instance = { document = { file = "x" }, onClose = function() cerrados[#cerrados + 1] = "libro" end }
FileManager.instance.onClose = function() cerrados[#cerrados + 1] = "explorador" end
registro.salio = nil
cb.ok_callback(); UIManager:close(cb); correr()
ok(registro.salio == 0 and cerrados[1] == "libro" and cerrados[2] == "explorador" and arriba() == nil and Screen:getRotationMode() == 0 and not Comun.leerArchivo(Sistema.USB_CERRO),
    "13 · «Ir al Kindle»: guarda y cierra el libro, cierra el explorador y termina KOReader (sin la marca de la computadora)")
ReaderUI.instance = nil; FileManager.instance.onClose = nil

-- Volver al tablero desde el lector
local zonas_lector, a_inicio = nil, 0
local R = { document = { file = DOCS .. "/Dune.epub" }, menu = { registerToMainMenu = function(_, x) registro.menu_lector = x end, onTapCloseMenu = function() end },
    registerTouchZones = function(_, z) zonas_lector = z end, onHome = function() a_inicio = a_inicio + 1 end }
ReaderUI.instance = R
local pl = Tablero:new{ ui = R }
Tablero:new{ ui = R }   -- otro libro: no se repite
ok(ORDEN_LECTOR.navi[1] == "tablero_volver" and ORDEN_LECTOR.main[1] == "tablero_volver_menu" and ORDEN_LECTOR.navi[2] == "table_of_contents" and #ORDEN_LECTOR.navi == 3 and ORDEN_EXPLORADOR.filemanager_settings[1] == "tablero_volver",
    "13 · «← Tablero» queda primero en el menú del lector (la primera pestaña y la del ☰) y del explorador, una sola vez")
local mi = {}; pl:addToMainMenu(mi)
ok(mi.tablero_volver and mi.tablero_volver.text == "← Tablero" and mi.tablero_volver_menu and mi.tablero_volver_menu.text == "← Tablero", "13 · el elemento se llama «← Tablero»")
mi.tablero_volver.callback(); correr()
ok(a_inicio == 1 and PS.tablero_ir == "tablero", "13 · «← Tablero» cierra el libro como KOReader (ReaderUI:onHome guarda dónde ibas) y pide el tablero")
pl:onReaderReady()
local z = zonas_lector and zonas_lector[1]
local tapa = false; for _, o in ipairs(z and z.overrides or {}) do if o == "tap_top_left_corner" then tapa = true end end
ok(z and z.ges == "tap" and z.screen_zone.ratio_x == 0 and z.screen_zone.ratio_y == 0 and z.screen_zone.ratio_w == 1 / 8 and z.screen_zone.ratio_h == 1 / 8 and tapa,
    "13 · tocar la esquina de arriba a la izquierda (1/8 × 1/8, gana a «tap_top_left_corner» como el complemento de gestos)")
z.handler(); correr()
ok(a_inicio == 2, "13 · y esa esquina también vuelve al tablero")
G_reader_settings.d.tablero_spacio_esquina = false; zonas_lector = nil; pl:onReaderReady()
ok(zonas_lector == nil, "13 · la esquina se puede apagar en el menú del complemento")
G_reader_settings.d.tablero_spacio_esquina = nil
-- KOReader arma el explorador otra vez: se abre el tablero (no Libros, aunque el libro vino de Libros)
PS.tablero_volver = os.time()
ReaderUI.instance = nil
FileManager.instance = FileManagerUI:new{}
Tablero:new{ ui = FileManager.instance }; correr()
ok(arriba() and arriba().name == "tablero_spacio" and PS.tablero_ir == nil and PS.tablero_volver == nil, "13 · tras «← Tablero», el explorador nuevo abre el tablero (aunque el libro viniera de Libros)")
UIManager:close(arriba())
-- Un libro que se abrió desde el explorador: al cerrarlo, el tablero (nunca el explorador)
FileManager.instance = FileManagerUI:new{}
Tablero:new{ ui = FileManager.instance }; correr()
ok(arriba() and arriba().name == "tablero_spacio", "13 · al cerrar un libro abierto fuera de Libros, vuelve SOLO al tablero")
local Tt = arriba()
-- La casita del explorador
Tt.app:salir()
ok(arriba() == nil, "13 · (Salir a KOReader deja el explorador)")
FileManager.instance:onHome(); correr()
ok(arriba() and arriba().name == "tablero_spacio", "13 · la casita de KOReader (Inicio del explorador) lleva al tablero")
-- Ajustes › Explorador de archivos: se queda en el explorador
arriba().app:abrirAjustes(); correr()
A = arriba(); boton(A)[13].accion(); correr()
ok(arriba() == nil and Screen:getRotationMode() == 0, "13 · «Explorador de archivos de KOReader» deja el explorador")
ReaderUI.instance = R
arriba(); R.onHome = function() a_inicio = a_inicio + 1 end
pl.app = nil
p1:onTableroSpacioAbrir(); correr(); arriba().app:abrirAjustes(); correr()
boton(arriba())[13].accion(); correr()
ReaderUI.instance = nil
FileManager.instance = FileManagerUI:new{}
Tablero:new{ ui = FileManager.instance }; correr()
ok(arriba() == nil and PS.tablero_explorador == nil, "13 · desde un libro, «Explorador de archivos» cierra el libro y se queda en el explorador (una vez)")
FileManager.instance = FileManagerUI:new{}
Tablero:new{ ui = FileManager.instance }; correr()
ok(arriba() and arriba().name == "tablero_spacio", "13 · y el libro siguiente vuelve otra vez al tablero")
UIManager:close(arriba())

-- El brillo que baja poco a poco (reloj de mentira: lo programado se corre a mano)
LUZ.nivel, LUZ.prendida = 12, true
cola = {}
p1:onTableroSpacioAbrir(); correr()
T = arriba()
ok(Brillo.estado().activo and programado(Brillo.EMPIEZA) and Brillo.EMPIEZA == 600 and Brillo.CADA == 300, "13 · brillo: con el tablero a la vista, a los 10 min sin tocar empieza a bajar")
Brillo.paso()
ok(LUZ.nivel == 11 and programado(300), "13 · baja un nivel (12 → 11) y el siguiente paso queda a los 5 min")
T:siguiente(); correr()
ok(LUZ.nivel == 11, "13 · la rotación tablero ↔ Arte no cuenta como un toque (sigue bajo)")
for _ = 1, 30 do Brillo.paso() end
ok(LUZ.nivel == 1 and (function() for _, v in ipairs(LUZ.puestos) do if v < 1 then return false end end return true end)(), "13 · baja hasta el mínimo 1 y nunca apaga la luz")
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 500, y = 400 } })
ok(LUZ.nivel == 12 and programado(600) and Brillo.estado().base == nil, "13 · cualquier toque devuelve el brillo de antes (12) y cuenta otra vez desde cero")
Brillo.paso(); LUZ.nivel = 5   -- Juan lo cambia a mano mientras está bajo
T:onToque(nil, { pos = { x = 500, y = 400 } })
ok(LUZ.nivel == 5, "13 · si Juan cambió el brillo a mano, se respeta el suyo")
LUZ.nivel = 12
CARGANDO = false; T:onNotCharging(); Brillo.toque(); Brillo.paso()
ok(LUZ.nivel == 11, "13 · sin cargador baja igual")
CARGANDO = true; T:onCharging()
local nl = #LUZ.puestos
LUZ.prendida = false; Brillo.paso()
ok(#LUZ.puestos == nl, "13 · con la luz apagada no se toca nada")
LUZ.prendida = true
p1:onSuspend()
ok(LUZ.nivel == 12 and not Brillo.estado().activo, "13 · al dormirse vuelve el brillo de Juan (KOReader no guarda el bajado)")
p1:onResume()
ok(Brillo.estado().activo and programado(600), "13 · al despertar con el tablero a la vista, cuenta otra vez")
Brillo.paso()
T.app:abrirLibro(DOCS .. "/Dune.epub")
ok(LUZ.nivel == 12 and not Brillo.estado().activo and not programado(300), "13 · al abrir un libro, el brillo de antes y no baja mientras se lee")
p1:onTableroSpacioAbrir(); correr()
Brillo.paso(); Brillo.poner(false)
ok(LUZ.nivel == 12 and not programado(300), "13 · «Bajar el brillo poco a poco: No» devuelve el brillo y no baja más")
Brillo.poner(true)
UIManager:close(arriba()); Brillo.parar()

-- La computadora: un cargador no cierra nada; una computadora sí (la marca de tablero.sh o el USB «configured»)
cola = {}
p1:onTableroSpacioAbrir(); correr()
T = arriba()
os.remove(Sistema.USB_ESTADO)
p1:onCharging()
ok(Sistema.usbFirma() == nil and not Sistema.revisarUsb(T.app) and arriba() == T and registro.salio == 0 and programado(Sistema.RAPIDO_SEG), "13 · el cargador (sin marca ni USB «configured») no cierra KOReader; tras un cable se mira cada 1,5 s")
Sistema.usbPoner(false)
f = io.open(Sistema.USB_ESTADO, "wb"); f:write("pc 1000 usbPlugIn\n"); f:close()
ok(not Sistema.revisarUsb(T.app) and arriba() == T, "13 · con «pasar al modo USB: No», la computadora no cierra nada")
Sistema.usbPoner(true)
ok(not Sistema.revisarUsb(T.app), "13 · y una computadora que ya estaba no cuenta: solo una conexión nueva")
os.remove(Sistema.USB_ESTADO); Sistema.revisarUsb(T.app)
real_execute('mkdir -p "' .. Sistema.UDC .. '/ci_hdrc.0"')
f = io.open(Sistema.UDC .. "/ci_hdrc.0/state", "wb"); f:write("not attached\n"); f:close()
ok(Sistema.usbFirma() == nil, "13 · el USB del Kindle sin computadora («not attached») no cuenta")
f = io.open(Sistema.UDC .. "/ci_hdrc.0/state", "wb"); f:write("configured\n"); f:close()
ok(Sistema.usbFirma() == "udc", "13 · el USB «configured» (una computadora lo reconoció) sí cuenta")
os.remove(Sistema.UDC .. "/ci_hdrc.0/state"); Sistema.revisarUsb(T.app)
f = io.open(Sistema.USB_ESTADO, "wb"); f:write("pc 2000 usbPlugIn\n"); f:close()
local nm = #registro.mensajes
registro.salio = nil
ReaderUI.instance = { document = { file = "x" }, onClose = function() cerrados[#cerrados + 1] = "libro2" end }
ok(Sistema.revisarUsb(T.app) and registro.mensajes[nm + 1]:find("computadora", 1, true) and registro.salio == nil, "13 · una computadora nueva: avisa (guardo lo que leías y cierro…) antes de cerrar")
local aviso_t; for i = #cola, 1, -1 do if cola[i].s == Sistema.AVISO_SEG then aviso_t = table.remove(cola, i) end end
if aviso_t then aviso_t.f() end
correr()
ok(registro.salio == 0 and cerrados[#cerrados] == "libro2" and Comun.leerArchivo(Sistema.USB_CERRO) ~= nil and arriba() == nil, "13 · y cierra KOReader limpio (el libro guardado) con la marca para que tablero.sh abra el tablero al desconectar")
ReaderUI.instance = nil
os.remove(Sistema.USB_ESTADO); os.remove(Sistema.USB_CERRO)
end
-- ── 16 · Inicio C (Ronda 8, Juan 30-nov): todo el Inicio se toca, ⏯ ⏭ de Sonando ahí mismo y la una cosa de Enfoque ──
do
f = io.open(TMP .. "/pantalla.conf", "wb"); f:write("PUENTE=" .. PUENTE .. "\nLLAVE=" .. LLAVE .. "\n"); f:close()
for _, w in ipairs(pila) do if w.onCloseWidget then w:onCloseWidget() end end
pila = {}; cola = {}
HUB.inicio = true
local Enfoque = require("tablero_enfoque")
Enfoque.guardar({ texto = "", fecha = "", dias = {} })
p1:onTableroSpacioAbrir(); correr()
local T = arriba()
ok(T and T.name == "tablero_spacio" and T.vista == "tablero" and #T.zonas == 23 and Comun.zonaEn(T.zonas, 300, 120).id == "irciudades" and Comun.zonaEn(T.zonas, 463, 681).id == "pausa" and Comun.zonaEn(T.zonas, 800, 700).id == "irspacio",
    "16 · el Inicio llega con las 23 zonas (el menú y sus bloques: más de 400 letras, ya no se cortan) y ⏯ antes que Sonando")
local function alInicio() RELOJ = RELOJ + 5; T:irA("tablero"); correr(); RELOJ = RELOJ + 5 end
for _, c in ipairs({ { 300, 120, "ciudades", "el reloj de Madrid" }, { 780, 90, "ciudades", "Guatemala" }, { 900, 180, "ciudades", "el clima" }, { 300, 330, "familia", "Familia" },
    { 200, 600, "musica", "Sonando" }, { 800, 560, "casa", "Casa" }, { 800, 700, "spacio", "Hoy en Spacio" } }) do
    alInicio()
    local nv = #registro.vistas
    T:onToque(nil, { pos = { x = c[1], y = c[2] } }); correr()
    ok(T.vista == c[3] and registro.vistas[#registro.vistas] == c[3] and #registro.vistas == nv + 1, "16 · tocar " .. c[4] .. " en el Inicio abre " .. Comun.nombre(c[3]))
end
-- ⏯ y ⏭: la misma acción que en Música, sin salir del Inicio; luego el tablero se baja otra vez con lo que suena.
alInicio()
local na = #(registro.acciones_hub or {})
T:onToque(nil, { pos = { x = 463, y = 681 } }); correr()
local am = registro.acciones_hub[#registro.acciones_hub]
ok(#registro.acciones_hub == na + 1 and am.accion == "musica" and am.control == "pausa" and am.z == nil and T.vista == "tablero" and T.nota and T.nota.texto == "Listo: en pausa." and programado(1.5),
    "16 · ⏯ en Sonando manda {accion: musica, control: pausa} ahí mismo (sigue el Inicio) y dice «Listo: en pausa.»")
local nv = #registro.vistas
for i = #cola, 1, -1 do if cola[i].s == 1.5 then local t = table.remove(cola, i); t.f() end end
correr()
ok(#registro.vistas == nv + 1 and registro.vistas[#registro.vistas] == "tablero" and T.vista == "tablero", "16 · a los 1,5 s se baja el Inicio otra vez (Sonando al día)")
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 579, y = 681 } }); correr()
am = registro.acciones_hub[#registro.acciones_hub]
ok(#registro.acciones_hub == na + 2 and am.control == "siguiente" and T.vista == "tablero", "16 · ⏭ en Sonando manda {accion: musica, control: siguiente}")
-- La una cosa: sin una para hoy queda el renglón del Hub; con una, el Kindle la pinta encima (sin salirse de Para hoy).
alInicio()
local ts, bs = textos(T)
ok(not ts:find("Prioridad de hoy", 1, true), "16 · sin una cosa para hoy, el Kindle no pinta nada encima (queda «toca para elegirla» del Hub)")
Enfoque.guardar({ texto = "Plan de diciembre", fecha = Enfoque.dia(0), dias = {} })
T.cosa_t = nil
local tc, bc = textos(T)
dibujo(bc, "inicio-C-cosa_1024x758")
local tapa, dentro = nil, true
for _, o in ipairs(bc.ops) do
    if o[1] == "rect" and o[6] == 34 and o[3] >= 414 then tapa = o end   -- la de Para hoy (la batería tapa la suya arriba)
    if o[1] == "texto" and (o.t == "Prioridad de hoy: " or o.t == "Plan de diciembre ›") and (o[2] < 666 or o[2] + o[4] > 1008 or o[3] < 414 or o[3] + o[5] > 504) then dentro = false end
end
ok(tc:find("Prioridad de hoy: ", 1, true) and tc:find("Plan de diciembre ›", 1, true) and tapa and tapa[2] == 690 and tapa[3] == 440 and tapa[4] == 294 and tapa[5] == 56 and dentro and #bc.fuera == 0,
    "16 · con la una cosa de hoy, el Kindle tapa el renglón de Para hoy (690,440 · 294 × 56) y escribe «Prioridad de hoy: Plan de diciembre ›» adentro")
Enfoque.guardar({ texto = "Plan de diciembre", fecha = Enfoque.dia(1), dias = {} })
T.cosa_t = nil
ok(not textos(T):find("Plan de diciembre", 1, true), "16 · la una cosa de ayer ya no sale (vale solo el día que se escribió)")
T:irA("casa"); correr()
Enfoque.guardar({ texto = "Plan de diciembre", fecha = Enfoque.dia(0), dias = {} }); T.cosa_t = nil
ok(not textos(T):find("Prioridad de hoy", 1, true), "16 · en las otras pantallas no se pinta (solo en el Inicio)")
-- Para hoy y su renglón abren Enfoque (que es del Kindle: no se pide nada al Hub).
alInicio()
local np = #registro.pedidos
T:onToque(nil, { pos = { x = 800, y = 330 } }); correr()
ok(arriba() and arriba().name == "tablero_enfoque" and #registro.pedidos == np and T.vivo == false, "16 · tocar Para hoy abre Enfoque (del Kindle, sin pedir nada al Hub)")
p1:onTableroSpacioAbrir(); correr()
T = arriba(); RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 800, y = 470 } }); correr()
ok(arriba() and arriba().name == "tablero_enfoque", "16 · tocar «Prioridad de hoy» también abre Enfoque")
UIManager:close(arriba())
HUB.inicio = nil
Enfoque.guardar({ texto = "", fecha = "", dias = {} })
end
-- ── 17 · Batería y wifi en el Inicio (Ronda 8, Juan 30-nov): el Kindle los pinta en vivo y el wifi abre el menú de red ──
do
f = io.open(TMP .. "/pantalla.conf", "wb"); f:write("PUENTE=" .. PUENTE .. "\nLLAVE=" .. LLAVE .. "\n"); f:close()
for _, w in ipairs(pila) do if w.onCloseWidget then w:onCloseWidget() end end
pila = {}; cola = {}
HUB.inicio = true
RED.on, RED.con, RED.llamadas = true, true, {}
POWERD.cap, CARGANDO = 82, true
p1:onTableroSpacioAbrir(); correr()
local T = arriba()
local ZE = { 840, 28, 152, 34 }   -- la zona «estado» (como ktInicioHora_ del Hub en 1024 × 758)
local function enEstado(o) return o[2] >= ZE[1] and o[3] >= ZE[2] and o[2] + o[4] <= ZE[1] + ZE[3] + 0.5 and o[3] + o[5] <= ZE[2] + ZE[4] + 0.5 end
local function pintar() local b = nuevoBB(); T:paintTo(b, 0, 0); return b end
local function cuenta(b, color) local n = 0; for _, o in ipairs(b.ops) do if o[1] ~= "texto" and o[1] ~= "img" and o[6] == color and o[2] >= ZE[1] and o[3] < ZE[2] + ZE[4] and o[3] >= ZE[2] then n = n + 1 end end; return n end
local b1 = pintar()
dibujo(b1, "inicio-estado_1024x758")
local tapa, fuera, texto = nil, {}, nil
local desde = 0
for i, o in ipairs(b1.ops) do if o[1] == "img" then desde = i end end
for i, o in ipairs(b1.ops) do
    if i > desde and o[1] == "rect" and o[6] == 34 and o[2] == 840 and o[3] == 28 and o[4] == 152 and o[5] == 34 and not tapa then tapa = i end
    if tapa and i > tapa and o[1] ~= "invertir" and not enEstado(o) and o.t ~= "Plan de diciembre ›" and not (o[2] >= 666 and o[3] >= 414) then fuera[#fuera + 1] = o[1] .. " " .. o[2] .. "," .. o[3] end
    if o[1] == "texto" and o.t == "82 %" then texto = o end
end
ok(T.vista == "tablero" and #T.zonas == 23 and tapa and texto and enEstado(texto) and #b1.fuera == 0,
    "17 · en el Inicio el Kindle tapa la zona «estado» (840,28 · 152 × 34) con el gris de la banda y escribe «82 %» adentro")
ok(#fuera == 0, "17 · la pila, el rayito y el wifi quedan dentro de la zona «estado» (no tapan GUATEMALA ni la hora)" .. (#fuera > 0 and (": " .. fuera[1]) or ""))
local claro_carga = cuenta(b1, 187)
desenchufar()
local b2 = pintar()
ok(claro_carga > cuenta(b2, 187) and cuenta(b2, 187) > 20 and cuenta(b2, 85) == 0, "17 · cargando se ve el rayito (sin cargador no); con red el wifi va lleno en gris claro")
RED.con = false
local b3 = pintar()
ok(cuenta(b3, 85) > 10 and cuenta(b3, 187) > cuenta(b2, 187) - 40, "17 · sin red el wifi se ve oscuro y tachado")
RED.con = true
-- Cada minuto: solo si cambió se repinta, y solo esa zona («ui», sin parpadeo).
ok(programado(60), "17 · revisa la batería y el wifi cada minuto")
pintar()
local ns = #registro.sucio
T:revisarEstado()
ok(#registro.sucio == ns and programado(60), "17 · si nada cambió, no repinta")
POWERD.cap = 64
T:revisarEstado()
local rg = registro.region
ok(#registro.sucio == ns + 1 and registro.sucio[#registro.sucio] == "ui" and rg and rg.x == 840 and rg.y == 28 and rg.w == 152 and rg.h == 34, "17 · la batería bajó: repinta solo la zona «estado» («ui»)")
ok(table.concat(pintar().textos, "|"):find("64 %", 1, true), "17 · y se ve «64 %»")
-- Tocar el wifi: el menú de red en español, sin pedirle nada al Hub.
local np = #registro.pedidos
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 990, y = 40 } }); correr()
local d = dialogo()
local textosD = {}
for _, fila in ipairs(d and d.buttons or {}) do for _, bt in ipairs(fila) do textosD[#textosD + 1] = bt.text end end
ok(d and d.title and d.title:find("Wifi: conectado a «Casa»", 1, true) and d.title:find("Batería: 64 %", 1, true) and table.concat(textosD, "|") == "Cambiar de red|Apagar wifi|Cerrar" and #registro.pedidos == np and T.vista == "tablero",
    "17 · tocar el wifi abre «Wifi: conectado a «Casa»» con Cambiar de red, Apagar wifi y Cerrar (nada va al Hub)")
ns = #registro.sucio
tocarBoton(d, "Apagar wifi"); correr()
local ul = RED.llamadas[#RED.llamadas]
ok(ul and ul[1] == "off" and ul[3] == true and dialogo() ~= d and registro.sucio[#registro.sucio] == "ui" and registro.region and registro.region.x == 840,
    "17 · «Apagar wifi» llama a NetworkMgr:toggleWifiOff (interactivo) y el ícono se repinta solo")
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 920, y = 20 } }); correr()
d = dialogo()
ok(d and d.title:find("Wifi apagado", 1, true) and tocarBoton(d, "Encender y elegir una red"), "17 · con el wifi apagado: «Encender wifi» y «Encender y elegir una red»")
correr()
ul = RED.llamadas[#RED.llamadas]
ok(ul and ul[1] == "on" and ul[2] == true and ul[3] == true, "17 · «Encender y elegir una red» = NetworkMgr:toggleWifiOn(listo, true, true): enciende y muestra la lista de redes de KOReader")
RED.on, RED.con = true, false
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 990, y = 40 } }); correr()
d = dialogo()
ok(d and d.title:find("sin red", 1, true) and tocarBoton(d, "Conectar de nuevo"), "17 · wifi encendido sin red: «Conectar de nuevo», «Elegir una red» y «Apagar wifi»")
correr()
ul = RED.llamadas[#RED.llamadas]
ok(ul and ul[1] == "on" and ul[2] == false, "17 · «Conectar de nuevo» = toggleWifiOn sin la lista (se conecta a la red guardada)")
-- Al volver la red (evento de KOReader) se revisa enseguida; en las otras pantallas no se pinta.
RED.con = false; pintar(); RED.con = true
ns = #registro.sucio
T:onNetworkConnected()
ok(#registro.sucio == ns + 1 and registro.sucio[#registro.sucio] == "ui", "17 · NetworkConnected: el wifi se repinta al momento")
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 780, y = 90 } }); correr()
ok(T.vista == "ciudades", "17 · Guatemala sigue llevando a Ciudades (el wifi solo ocupa la esquina)")
local b4 = pintar()
ok(not table.concat(b4.textos, "|"):find("64 %", 1, true), "17 · en las otras pantallas no se pinta la batería")
UIManager:close(T)
HUB.inicio = nil
POWERD.cap, CARGANDO = nil, true
end
-- ── 18 · Lectura sin internet (Ronda 9, Juan 30-nov: «que esté todo precargado… se baja una vez, se guarda») ──
do
local Lectura = require("tablero_lectura")
local Guardada = require("tablero_guardada")
local Red = require("tablero_red")
local carpeta = Lectura.carpetaFotos()
real_execute('rm -rf "' .. carpeta .. '" && mkdir -p "' .. carpeta .. '"')
Guardada.olvidar()
RED.on, RED.con, SIN_RED, CARGANDO, POWERD.cap = true, true, false, true, nil
local V, V47, V46 = "20261128060000", "20261121060000", "20261114060000"
-- Esta semana: tema 0 con 3 páginas (la pieza 1 empieza en la 1, la 2 en la 2) y textos completos de 2, 0 y 1 páginas;
-- tema 1 con una; tema 2 vacío. Dos anteriores: la 47 (2 páginas y una foto) y la 46 (una página).
HUB.mapa = { ok = true, version = V, n = 48, archivo = 2, ediciones = {
    { n = 48, v = V, temas = { { 3, { 0, 1, 2 }, { 2, 0, 1 } }, { 1, { 0 }, { 0 } }, { 0, {} } }, fotos = { { 0, 0 }, { 0, 1 } } },
    { n = 47, v = V47, temas = { { 2, { 0, 1 } } }, fotos = { { 0, 0 } } },
    { n = 46, v = V46, temas = { { 1, { 0 } } }, fotos = {} } } }
HUB.lectura_png = function(n) return PNG .. "|" .. n end
local ZL = { [""] = ";guardada:440,14,300,90;t0:700,142,300,90;e47:120,622,206,136;a0:800,622,224,136",
    t0p0 = ";temas:112,0,212,100;t0p1:840,646,170,112;t0k0c0:240,650,200,108",
    e47 = ";temas:112,622,206,136;guardada:440,14,300,90;e47t0:700,142,300,90",
    e47t0p0 = ";e47:112,0,212,100;e47t0k0c0:240,650,200,108" }
HUB.lectura_zonas = function(n) return ZL[n] or ";temas:112,0,212,100" end
HUB.lectura_fotos = { [""] = V .. ".0.1:128,124,540,260", t0p0 = V .. ".0.0:136,102,840,198", e47t0p0 = V47 .. ".0.0:136,102,840,198" }
local function dentro(d, n) return Comun.leerArchivo(carpeta .. "/" .. d .. "/" .. n .. ".png") end

-- Piezas puras: el mapa y la página canónica (nada se guarda dos veces)
local m0 = Guardada.leerMapa(JSON.encode(HUB.mapa))
local function cn(nav) local c = Guardada.canon(m0, nav); return c and (c.ed.v:sub(7, 8) .. "/" .. c.nav .. "/" .. c.archivo) or "nil" end
ok(m0 and #m0.eds == 3 and m0.eds[1].temas[1].pags == 3 and m0.eds[1].temas[1].completo[1] == 2 and m0.porN[47].v == V47
    and Guardada.leerMapa('{"ok":true,"version":""}') == nil and Guardada.leerMapa("<html>") == nil
    and Guardada.leerMapa(JSON.encode({ ok = true, version = V, n = 48, ediciones = { { n = 47, v = V47, temas = {} } } })) == nil, "18 · el mapa del Hub se lee (y uno vacío, roto o que no empieza por esta semana no cuenta)")
ok(cn("") == "28//indice" and cn("t0") == "28/t0p0/t0p0" and cn("t0k2") == "28/t0p2/t0p2" and cn("t0p9") == "28/t0p2/t0p2" and cn("t0k0c5") == "28/t0k0c1/t0k0c1"
    and cn("t0k1c0") == "nil" and cn("e48t0k1") == "28/t0p1/t0p1" and cn("e47") == "21/e47/e47" and cn("e47t0k1") == "21/e47t0p1/e47t0p1" and cn("e47t0k0c3") == "21/e47t0k0c3/e47t0k0c3"
    and cn("e45") == "nil" and cn("q0_renta") == "nil" and cn("a7") == "28/a1/a1" and cn("t2") == "nil" and cn("t9") == "nil",
    "18 · cada toque es una página canónica: t0 = t0p0, t0k2 = t0p2 (donde empieza la pieza), e48 = esta semana, e47… en su edición; la búsqueda y lo que no existe no se guardan")
local lista = Guardada.cola(m0, 8)
local semana = 0; for _, it in ipairs(lista) do if it.semana then semana = semana + 1 end end
ok(#lista == 17 and semana == 11 and lista[1].c.archivo == "indice" and lista[6].tipo == "foto" and lista[8].c.archivo == "t0k0c0" and lista[11].c.archivo == "a0" and lista[12].c.archivo == "e47" and lista[15].tipo == "foto" and lista[17].c.archivo == "e46t0p0",
    "18 · qué se guarda, en orden: de esta semana el índice, los resúmenes, las fotos, los textos completos y el archivo (11); de las anteriores su índice, sus resúmenes y sus fotos (sin textos completos)")
do   -- «N temas más ›» (1-dic-2026): si el mapa dice todos = 1, la página «n» de esa edición también se guarda
    HUB.mapa.ediciones[1].todos, HUB.mapa.ediciones[2].todos = 1, 1
    local m1 = Guardada.leerMapa(JSON.encode(HUB.mapa))
    HUB.mapa.ediciones[1].todos, HUB.mapa.ediciones[2].todos = nil, nil
    local c1, c2, l1 = Guardada.canon(m1, "n"), Guardada.canon(m1, "e47n"), Guardada.cola(m1, 8)
    ok(m1.eds[1].todos and not m1.eds[3].todos and not m0.eds[1].todos and c1.archivo == "n" and c1.fija and not c1.anterior and c2.archivo == "e47n" and c2.anterior
        and #l1 == #lista + 2 and l1[2].c.archivo == "n" and l1[14].c.archivo == "e47n", "18 · «n» (todos los temas) se guarda para leer sin internet solo en las ediciones que lo tienen (esta semana justo después del índice)")
end
local lt = Guardada.leerLote("LOTE1\n-\t" .. V .. "\tz\t\t5\nABCDEt0p0\t" .. V .. "\tz\t\t99\nxx")
ok(#lt == 1 and lt[1].nav == "" and lt[1].png == "ABCDE" and #Guardada.leerLote("<html>") == 0, "18 · un lote se lee página por página (lo cortado o raro no cuenta)")

p1:onTableroSpacioAbrir(); correr()
local T = arriba()
local function tareaGuardar() for _, t in ipairs(cola) do if t.f == T.tarea_guardar then return t.s end end end
ok(tareaGuardar() == Guardada.PRIMERA, "18 · al abrir el tablero, guardar la Lectura queda para dentro de " .. Guardada.PRIMERA .. " s (no compite con la pantalla)")
registro.lotes, registro.fotos, registro.mapas = {}, {}, 0
-- Cede ante cualquier toque: con un toque reciente, o con la red ocupada (algo que Juan abrió), espera.
T.toque_t = os.time()
Guardada.paso(T)
local esperaToque = tareaGuardar()
T.toque_t = os.time() - 100
Red.pid = 4242
Guardada.paso(T)
local esperaRed = tareaGuardar()
Red.pid = nil
ok(registro.mapas == 0 and #registro.lotes == 0 and esperaToque and esperaToque > 0 and esperaToque <= Guardada.CALMA and esperaRed == 3, "18 · cede: si Juan tocó hace poco espera " .. Guardada.CALMA .. " s de calma, y si la red está ocupada no la corta (prueba en 3 s)")
desenchufar(20)
Guardada.paso(T)
local esperaBat = tareaGuardar()
CARGANDO, POWERD.cap = true, nil
ok(registro.mapas == 0 and esperaBat == Guardada.SIN_ENERGIA, "18 · sin cargador y con poca batería no guarda (lo mira otra vez en " .. Guardada.SIN_ENERGIA .. " s)")
--- Corre solo lo de guardar (y lo inmediato de la red), como si pasara el tiempo.
local function guardarTodo(max)
    for _ = 1, max or 300 do
        local i
        for k, t in ipairs(cola) do if t.f == T.tarea_guardar or t.s <= 0 then i = k; break end end
        if not i then return end
        table.remove(cola, i).f()
    end
end
local function guardarHasta(cond) for _ = 1, 300 do if cond() then return end; local i; for k, t in ipairs(cola) do if t.f == T.tarea_guardar or t.s <= 0 then i = k; break end end; if not i then return end; table.remove(cola, i).f() end end
guardarHasta(function() return #registro.lotes >= 1 and not Red.pid end)
local g1 = Guardada.actual
ok(registro.mapas == 1 and #registro.lotes == 1 and registro.lotes[1].navs == "-,t0p0,t0p1,t0p2,t1p0,t0k0c0" and g1 and g1.hechas == 6 and g1.total == 11,
    "18 · con wifi: pide el mapa (GET /lectura/mapa) y las páginas de a 6 en UN pedido (GET /lectura/lote, «-» = el índice): 6 de 11")
-- Mientras guarda, el índice (guardado) dice cómo va
T:irA("lectura"); correr()
local bbA = nuevoBB(); T:paintTo(bbA, 0, 0)
local avisoA
for _, o in ipairs(bbA.ops) do if o[1] == "texto" and tostring(o.t):find("Bajando", 1, true) then avisoA = o end end
ok(avisoA and avisoA.t == "Bajando 6 de 11…" and avisoA[2] == 440 and avisoA[3] >= 14 and avisoA[3] + avisoA[5] <= 104 and avisoA[6] == 85 and avisoA.size < 20,
    "18 · en el índice, en la zona «guardada» del Hub y en letra chica gris: «Bajando 6 de 11…»")
T.toque_t = os.time() - 100
guardarTodo()
local g = Guardada.actual
local lotesOk = #registro.lotes == 3 and registro.lotes[2].navs == "t0k0c1,t0k2c0,a0,e47,e47t0p0,e47t0p1" and registro.lotes[3].navs == "e46,e46t0p0"
for _, l in ipairs(registro.lotes) do if l.llave ~= LLAVE or l.url:find("kdl_", 1, true) or not l.url:find("lectura/lote?ancho=758&alto=1024", 1, true) then lotesOk = false end end
ok(lotesOk, "18 · todas las páginas en 3 pedidos (6 + 6 + 2), con la llave solo en el encabezado; el texto completo de las anteriores no se pide")
local fotosOk, urls = #registro.fotos == 3, {}
for _, f in ipairs(registro.fotos) do urls[f.url] = true; if f.llave ~= LLAVE then fotosOk = false end end
fotosOk = fotosOk and urls[PUENTE .. "lectura/foto/" .. V .. "/0/0.jpg"] and urls[PUENTE .. "lectura/foto/" .. V .. "/0/1.jpg"] and urls[PUENTE .. "lectura/foto/" .. V47 .. "/0/0.jpg"]
ok(fotosOk and g.hechas == 11 and g.total == 11 and g.terminada and tareaGuardar() == nil, "18 · y las 3 fotos (de esta semana y de la 47) por el Worker, cada una una vez (la del índice ya se bajó al verlo); 11 de 11 y ya no queda nada programado")
ok(dentro(V, "indice") == PNG .. "|" and dentro(V, "t0p2") == PNG .. "|t0p2" and dentro(V, "t0k2c0") == PNG .. "|t0k2c0" and dentro(V, "a0") == PNG .. "|a0" and dentro(V47, "e47t0p1") == PNG .. "|e47t0p1" and dentro(V46, "e46") == PNG .. "|e46"
    and not existe(carpeta .. "/" .. V47 .. "/e47t0k0c0.png") and (Comun.leerArchivo(carpeta .. "/" .. V .. "/t0p0.zonas") or ""):find("fotos=" .. V .. ".0.0:136,102,840,198", 1, true),
    "18 · en disco por versión y página (koreader/cache/tablero-lectura/<versión>/<página>.png, con sus zonas y sus fotos)")
ok(existe(carpeta .. "/" .. V .. "-0-0_840x198.rec") and existe(carpeta .. "/" .. V .. "-0-1_540x260.rec") and existe(carpeta .. "/" .. V47 .. "-0-0_840x198.rec") and existe(carpeta .. "/" .. V .. "-0-0.img"),
    "18 · cada foto deja listos sus recortes para los huecos que ya se conocen (en el proceso hijo de la bajada)")
local bbG = nuevoBB(); T:paintTo(bbG, 0, 0)
ok(table.concat(bbG.textos, "|"):find("Guardada para leer sin internet", 1, true), "18 · al terminar, el índice dice «Guardada para leer sin internet»")

-- Juan abre algo mientras se guarda: la bajada en curso se corta (su pantalla va primero) y se retoma sola después
os.remove(carpeta .. "/" .. V .. "/t0p1.png")
Guardada.actual = nil
T.toque_t = os.time() - 100
local nlotes = #registro.lotes
Guardada.paso(T)
T:cancelarRed()   -- lo que hace Pantalla:lanzar cuando Juan toca algo que necesita la red
correr()
ok(#registro.lotes == nlotes + 1 and not existe(carpeta .. "/" .. V .. "/t0p1.png") and tareaGuardar() == Guardada.VIGILA, "18 · si Juan abre algo mientras se guarda, esa bajada se corta (no se guarda a medias) y se retoma a los " .. Guardada.VIGILA .. " s")
guardarTodo()
ok(dentro(V, "t0p1") == PNG .. "|t0p1" and Guardada.actual.hechas == 11 and Guardada.actual.terminada, "18 · y se retoma: la página que faltaba quedó guardada")

-- El Hub falla: tras 3 fallas seguidas se para un rato (no recorre la cola pidiendo de más) y después sigue solo
for _, n in ipairs({ "t0p0", "t0p1", "t0p2", "t1p0", "t0k0c0", "t0k0c1", "t0k2c0" }) do os.remove(carpeta .. "/" .. V .. "/" .. n .. ".png") end
Guardada.actual = nil
HUB.lote_falla = true
nlotes = #registro.lotes
Guardada.paso(T)
guardarHasta(function() return tareaGuardar() == Guardada.REINTENTO end)
ok(#registro.lotes == nlotes + 3 and tareaGuardar() == Guardada.REINTENTO and not existe(carpeta .. "/" .. V .. "/t0p0.png"), "18 · si el Hub falla 3 veces seguidas, se para " .. Guardada.REINTENTO .. " s (no pide de más)")
HUB.lote_falla = nil
guardarTodo()
ok(dentro(V, "t0p0") == PNG .. "|t0p0" and dentro(V, "t0k2c0") == PNG .. "|t0k2c0" and Guardada.actual.terminada, "18 · y después sigue sola hasta guardar todo")

-- Sin internet: todo lo de la semana se ve al instante desde el Kindle
RED.con, SIN_RED = false, true
T:irA("tablero"); correr()
local np = #registro.pedidos
T:irA("lectura"); correr()
ok(T.mostrando == "lectura" and Comun.leerArchivo(T.imagen.file) == PNG .. "|" and #registro.pedidos == np, "18 · sin internet, la Lectura abre su índice guardado al instante (nada sale a la red)")
RELOJ = RELOJ + 5
local ndec = registro.decodificadas or 0
T:onToque(nil, { pos = { x = 800, y = 180 } }); correr()
ok(T.lectura_nav == "t0" and Comun.leerArchivo(T.imagen.file) == PNG .. "|t0p0" and #registro.pedidos == np and not T.nota, "18 · tocar un tema: su página guardada (t0 = t0p0), sin «Abriendo…» ni pedidos")
ok(T.lectura_fotos and T.lectura_fotos[1].bb and T.lectura_fotos[1].bb.w == 840 and registro.decodificada:find("_840x198.rec", 1, true) and registro.decodificadas == ndec + 1,
    "18 · su foto sale del recorte guardado (840 × 198): no se decodifica la foto grande")
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 300, y = 700 } }); correr()
ok(Comun.leerArchivo(T.imagen.file) == PNG .. "|t0k0c0" and #registro.pedidos == np, "18 · «Leer completo ›» de esta semana también funciona sin internet")
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 200, y = 50 } }); correr()
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 200, y = 690 } }); correr()
local bbE = nuevoBB(); T:paintTo(bbE, 0, 0)
ok(Comun.leerArchivo(T.imagen.file) == PNG .. "|e47" and table.concat(bbE.textos, "|"):find("Guardada (sin los textos completos)", 1, true), "18 · una edición anterior: su índice guardado, que dice «Guardada (sin los textos completos)»")
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 800, y = 180 } }); correr()
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 300, y = 700 } }); correr()
ok(Comun.leerArchivo(T.imagen.file) == PNG .. "|e47t0p0" and T.nota and T.nota.texto == "Necesita internet: el artículo completo de una edición anterior se lee con wifi." and T.lectura_nav == "e47t0" and #registro.pedidos == np,
    "18 · sin internet, el artículo completo de una edición anterior dice «Necesita internet…» en una línea y se queda la página que se ve")
ok(Guardada.textoSinRed("q0_renta"):find("buscar", 1, true) and Guardada.textoSinRed("e45t0") == "Necesita internet: esta página todavía no está guardada en el Kindle.", "18 · buscar, o una página que no está guardada, también lo dicen claro")

-- Con internet otra vez: lo guardado no se vuelve a pedir; el índice viejo se revisa detrás y, si llega igual, no parpadea
RED.con, SIN_RED = true, false
local nn = #(registro.lectura_navs or {})
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 200, y = 50 } }); correr()
ok(Comun.leerArchivo(T.imagen.file) == PNG .. "|e47" and #(registro.lectura_navs or {}) == nn, "18 · con red, una página guardada (aun el índice de hace poco) no se vuelve a pedir")
real_execute('touch -d "-2 hours" "' .. carpeta .. "/" .. V .. '/indice.png"')
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 200, y = 690 } })
local imgAntes = T.imagen
correr()
ok(Comun.leerArchivo(T.imagen.file) == PNG .. "|" and registro.lectura_navs[nn + 1] == "" and T.imagen == imgAntes, "18 · el índice guardado de hace 2 h: se ve al instante y se revisa detrás; llegó igual y no se repinta")
-- Una edición nueva en el Hub: la página dice otra versión → el mapa se pide otra vez
HUB.lote_version = "20261205060000"
real_execute('touch -d "-2 hours" "' .. carpeta .. "/" .. V .. '/indice.png"')
T:irA("lectura"); correr()
ok(T.guardada_vieja == true and Guardada.mapaViejo(T) and dentro(V, "indice") == PNG .. "|", "18 · si el Hub ya tiene otra edición, lo que llega no se guarda como de esta y el mapa se pide otra vez")
HUB.lote_version, T.guardada_vieja = nil, nil

-- El tope de espacio
real_execute('mkdir -p "' .. carpeta .. '/20261107060000"')
for _, r in ipairs({ carpeta .. "/20261107060000/indice.png", carpeta .. "/20261107060000-0-0.img", carpeta .. "/" .. V47 .. "/t0p0.png" }) do local fx = io.open(r, "wb"); fx:write(PNG); fx:close() end
local total = Guardada.podar(Guardada.mapa())
ok(not existe(carpeta .. "/20261107060000/indice.png") and not esDir(carpeta .. "/20261107060000") and not existe(carpeta .. "/20261107060000-0-0.img") and not existe(carpeta .. "/" .. V47 .. "/t0p0.png")
    and existe(carpeta .. "/" .. V47 .. "/e47t0p0.png") and existe(carpeta .. "/" .. V .. "/t0p0.png") and total > 0, "18 · se borra lo que ya no está en el mapa (una edición vieja y su foto, y lo de la 47 de cuando era la de esta semana)")
local tope = Guardada.TOPE
Guardada.TOPE = 1
Guardada.podar(Guardada.mapa())
ok(not esDir(carpeta .. "/" .. V46) and not esDir(carpeta .. "/" .. V47) and not existe(carpeta .. "/" .. V47 .. "-0-0.img") and not existe(carpeta .. "/" .. V47 .. "-0-0_840x198.rec")
    and existe(carpeta .. "/" .. V .. "/t0p0.png") and existe(carpeta .. "/" .. V .. "-0-0.img") and Guardada.anteriores() == 0, "18 · pasado el tope, se dejan de guardar las anteriores (la más vieja primero); la de esta semana se queda entera")
Guardada.TOPE = tope
Guardada.podar(Guardada.mapa())
ok(Guardada.anteriores() == 1 and #Guardada.preparar(T).cola == 15, "18 · con lugar otra vez, vuelve de a una (la 47: índice, 2 páginas y su foto)")
UIManager:close(T)
HUB.mapa, HUB.lectura_png = nil, nil
Comun.guardarArchivo(carpeta .. "/mapa.json", '{"ok":true,"version":""}')
Guardada.olvidar()
end
-- ── 19 · Mis temas (Ronda 10, Juan 30-nov: «que el usuario elija sus temas favoritos: todos visibles y se pueden
-- seleccionar múltiples»): tocar una tarjeta solo cambia lo que se ve; «Listo» manda la selección y vuelve al índice ──
do
local Lectura = require("tablero_lectura")
local Guardada = require("tablero_guardada")
Guardada.olvidar()
RED.on, RED.con, SIN_RED, CARGANDO = true, true, false, true
local V = "20261128060000"
HUB.mapa = { ok = true, version = V, n = 48, archivo = 1, ediciones = { { n = 48, v = V, temas = { { 1, { 0 } } }, fotos = {} } } }
HUB.lectura_png = function(n) return PNG .. "|" .. n end
local ZM = { [""] = ";guardada:440,14,230,90;mt:680,14,110,90;abrir:800,14,224,90;t0:700,142,300,90",
    mt = ";temas:112,0,212,100;mt1fe:128,136,205,116;mt3fb:345,136,205,116;temas:796,654,228,104",
    mt1fe = ";temas:112,0,212,100;mt1ff:128,136,205,116;mt1fa:345,136,205,116;mg1fe:796,654,228,104",
    mt1fa = ";temas:112,0,212,100;mt1fb:128,136,205,116;mt1fe:345,136,205,116;mg1fa:796,654,228,104" }
HUB.lectura_zonas = function(n) return ZM[n] or ";temas:112,0,212,100" end
HUB.lectura_fotos = {}
ok(Lectura.esZona("mt") and Lectura.esZona("mt1fe") and Lectura.esZona("mg1fe") and not Lectura.esZona("mg") and not Lectura.esZona("mt1fe0x") and not Lectura.esZona("mtz")
    and not Lectura.esZona("mg1234567") and Guardada.canon(Guardada.mapa(), "mt1fe") == nil, "19 · Mis temas: las zonas mt<hex> y mg<hex> (solo hexadecimal, hasta 5) son de la Lectura y nunca se guardan para leer sin internet")
p1:onTableroSpacioAbrir(); correr()
local T = arriba(); RELOJ = RELOJ + 5
T:irA("lectura"); correr()
local nacc = #(registro.acciones_hub or {})
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 730, y = 60 } }); correr()
ok(T.lectura_nav == "mt" and registro.lectura_navs[#registro.lectura_navs] == "mt" and #registro.acciones_hub == nacc, "19 · «Mis temas ›» del índice abre la pantalla con todos los temas (X-Kindle-Lectura: mt), sin mandar nada")
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 200, y = 190 } }); correr()
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 400, y = 190 } }); correr()
ok(T.lectura_nav == "mt1fa" and registro.lectura_navs[#registro.lectura_navs] == "mt1fa" and #registro.acciones_hub == nacc and not Guardada.tiene("mt1fa"),
    "19 · tocar tarjetas solo pide la misma pantalla con la selección nueva (mt1fe, luego mt1fa): nada se guarda ni se manda")
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 900, y = 700 } }); correr()
local a = registro.acciones_hub[#registro.acciones_hub]
local pa = registro.pedidos[#registro.pedidos]
for k = #registro.pedidos, 1, -1 do if registro.pedidos[k].url == PUENTE .. "accion" then pa = registro.pedidos[k]; break end end
ok(#registro.acciones_hub == nacc + 1 and a.accion == "lectura_temas" and a.z == "1fa" and pa.headers["X-Kindle-Llave"] == LLAVE and not pa.url:find("kdl_", 1, true),
    "19 · «Listo» manda {accion = lectura_temas, z = 1fa} por POST /accion (la llave solo en el encabezado)")
ok(T.lectura_nav == nil and registro.lectura_navs[#registro.lectura_navs] == "" and T.nota and T.nota.texto:find("Listo: 10 temas", 1, true), "19 · guardado: «Listo: 10 temas…» y vuelve al índice")
-- Si el Hub dice que no (más del máximo), se queda en la selección y lo dice.
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 730, y = 60 } }); correr()
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 200, y = 190 } }); correr()
HUB.temas_falla = true
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 900, y = 700 } }); correr()
ok(T.lectura_nav == "mt1fe" and T.nota and T.nota.texto:find("máximo es 10", 1, true), "19 · si el Hub no lo guarda (más del máximo), se queda en la selección y la nota dice por qué")
HUB.temas_falla = nil
-- Sin internet: Mis temas lo dice (no hay página guardada)
RED.con, SIN_RED = false, true
RELOJ = RELOJ + 5
T:onToque(nil, { pos = { x = 200, y = 190 } }); correr()
ok(T.nota and T.nota.texto:find("elegir Mis temas se hace con wifi", 1, true) ~= nil and T.lectura_nav == "mt1fe", "19 · sin internet: tocar una tarjeta dice «Necesita internet: elegir Mis temas se hace con wifi.» y se queda donde estaba")
RED.con, SIN_RED = true, false
UIManager:close(T)
HUB.mapa, HUB.lectura_png = nil, nil
end
-- ── 20 · Mis libros (#1170 T7, Juan 2-dic-2026: «Libros de su elección»): en un Kindle de familia, los libros de su carpeta
-- de Drive llegan solos a documents/Mis libros, en segundo plano, por partes, sin repetir y con reintentos ──
do
local MisLibros = require("tablero_mislibros")
local Guardada = require("tablero_guardada")
local Red = require("tablero_red")
local M = registro.mislibros
local function partesDe(id) local l = {}; for _, x in ipairs(M.partes) do if x.id == id then l[#l + 1] = tostring(x.desde) end end; return table.concat(l, ",") end
local function leer(r) local f = io.open(r, "rb"); if not f then return nil end; local t = f:read("*a"); f:close(); return t end
MisLibros.olvidar(); os.remove(Comun.ruta("mis-libros.json")); Guardada.olvidar()
RED.on, RED.con, SIN_RED, CARGANDO = true, true, false, true
HUB.mapa, HUB.lectura_png = nil, nil
local DOCS5 = TMP .. "/documents5"; real_execute('mkdir -p "' .. DOCS5 .. '"'); Comun.CARPETA_LIBROS = DOCS5
local DIR = DOCS5 .. "/Mis libros"
local EPUB, PDF, MOBI = "PK\3\4" .. string.rep("e", 30), "%PDF-1.4\n" .. string.rep("p", 14), string.rep("\0", 60) .. "BOOKMOBI" .. string.rep("m", 4)
local ID = function(c) return string.rep(c, 20) .. "_x-1" end
HUB.mislibros = { { id = ID("a"), n = "Cien años.epub", datos = EPUB }, { id = ID("b"), n = "Notas de clase.pdf", datos = PDF }, { id = "../malo", n = "Malo.epub", datos = EPUB },
    { id = ID("c"), n = "../../Ruta.epub", datos = EPUB }, { id = ID("d"), n = "Falso.epub", datos = "no es un zip, es texto" }, { id = ID("e"), n = "Otro.azw3", datos = EPUB } }
-- El Kindle del principal (con la marca Spacio): no pide nada
Comun.olvidarMenu()
Comun.ponerMenu("inicio:Inicio;libros:Libros;spacio:Spacio;casa:Casa;ajustes:Ajustes;marca:Spacio")
p1:onTableroSpacioLibros(); correr(true, 60)
ok(M.listas == 0 and #M.partes == 0 and not MisLibros.activo(), "20 · el Kindle del principal no pide Mis libros (es solo de un Kindle de familia)")
UIManager:close(arriba())
-- Un Kindle de familia: al abrir Libros pregunta la lista y baja lo nuevo, por partes
Comun.ponerMenu("inicio:Inicio;libros:Libros;spacio:Mi%20tablero;casa:Casa;musica:M%C3%BAsica;lectura:Lectura;familia:Familia;enfoque:Enfoque;ciudades:Ciudades;ajustes:Ajustes")
ok(MisLibros.activo() and Comun.marca() == "", "20 · un Kindle de familia (su menú no trae «marca») tiene Mis libros")
p1:onTableroSpacioLibros()
local L = arriba()
ok(L and L.name == "tablero_libros" and programado(MisLibros.PRIMERA) and M.listas == 0, "20 · al abrir Libros no se traba: Mis libros empieza en " .. MisLibros.PRIMERA .. " s, en segundo plano")
correr(true, 200)
ok(M.listas == 1 and M.llaves[1] == LLAVE and M.urls[1] == PUENTE .. "libros/mios" and not M.urls[1]:find("kdl_", 1, true), "20 · pide la lista al Worker (GET /libros/mios) con la llave solo en X-Kindle-Llave")
local llavesBien = true; for _, x in ipairs(M.partes) do if x.llave ~= LLAVE or x.url:find("kdl_", 1, true) or x.url:find("http", 2, true) then llavesBien = false end end
ok(partesDe(ID("a")) == "0,10,20,30" and partesDe(ID("b")) == "0,10,20" and partesDe("../malo") == "" and partesDe(ID("c")) == "" and partesDe(ID("e")) == "" and llavesBien,
    "20 · cada libro se baja por partes (X-Libro-Desde 0, 10, 20…) con solo su id en la ruta; un id raro, un nombre con ruta o un tipo que no es libro ni se pide")
ok(leer(DIR .. "/Cien años.epub") == EPUB and leer(DIR .. "/Notas de clase.pdf") == PDF and not leer(DIR .. "/Falso.epub") and not leer(DIR .. "/." .. ID("a") .. ".bajando"),
    "20 · los libros quedan enteros en documents/Mis libros con su nombre; uno que no es lo que dice (un «EPUB» que no es zip) no se guarda")
local hay = {}; for _, x in ipairs(L.b.libros) do hay[x.ruta] = true end
ok(hay[DIR .. "/Cien años.epub"] and hay[DIR .. "/Notas de clase.pdf"], "20 · Libros los muestra como a todos los demás (la biblioteca se vuelve a leer cuando llega uno)")
ok(MisLibros.texto() == nil, "20 · al terminar, Libros ya no dice «Bajando…»")
MisLibros.ronda = { total = 5, hechos = 1 }
L:rearmar()
local bbM = nuevoBB(); L:paintTo(bbM, 0, 0)
ok(MisLibros.texto() == "Bajando 2 de 5" and table.concat(bbM.textos, "|"):find("Bajando 2 de 5", 1, true) and #bbM.fuera == 0, "20 · mientras llegan, Libros dice «Bajando 2 de 5» arriba (sin salirse de la pantalla)")
dibujo(bbM, "mis-libros_1024x758")
MisLibros.ronda = nil
-- Sin repetir: aunque ella lo borre del Kindle, no vuelve; lo que borra de Drive no se borra del Kindle
os.remove(DIR .. "/Cien años.epub")
local np = #M.partes
table.remove(HUB.mislibros, 2)   -- borró «Notas de clase.pdf» de su carpeta
MisLibros.estado().revisado = 0
MisLibros.quizas(L); correr(true, 200)
ok(M.listas == 2 and #M.partes == np and not leer(DIR .. "/Cien años.epub") and leer(DIR .. "/Notas de clase.pdf") == PDF,
    "20 · con la lista otra vez: lo ya bajado no se repite (aunque se haya borrado del Kindle) y lo que ella quitó de Drive se queda en el Kindle")
-- Reintentos: el Hub falla una vez y la red se corta a la mitad: sigue donde quedó
HUB.mislibros[#HUB.mislibros + 1] = { id = ID("f"), n = "Seguir.epub", datos = EPUB }
HUB.mislibros[#HUB.mislibros + 1] = { id = ID("g"), n = "Cortado.mobi", datos = MOBI }
HUB.mislibros_fallas, HUB.mislibros_cortar = 1, ID("g") .. "@20"
MisLibros.estado().revisado = 0
MisLibros.quizas(L); correr(true, 300)
ok(partesDe(ID("f")) == "0,0,10,20,30" and leer(DIR .. "/Seguir.epub") == EPUB, "20 · si el Hub falla, la parte se pide otra vez y el libro queda entero")
ok(partesDe(ID("g")) == "0,10,20,20,30,40,50,60,70" and leer(DIR .. "/Cortado.mobi") == MOBI, "20 · si la red se corta a la mitad, sigue desde donde quedó (20) sin empezar de nuevo")
-- Uno que el Hub ya no tiene (404) no se pide más; uno que falla siempre espera a la próxima lista
HUB.mislibros[#HUB.mislibros + 1] = { id = ID("h"), n = "Ido.epub", datos = EPUB }
HUB.mislibros[#HUB.mislibros + 1] = { id = ID("i"), n = "Terco.epub", datos = EPUB }
HUB.mislibros_no, HUB.mislibros_fallas = ID("h"), 0
MisLibros.estado().revisado = 0
MisLibros.quizas(L); correr(true, 300)
local nh, ni = #partesDe(ID("h")) > 0, leer(DIR .. "/Terco.epub") == EPUB
ok(partesDe(ID("h")) == "0" and MisLibros.estado().no[ID("h")] == #EPUB and ni, "20 · un libro que el Hub dice que no está (404) se pide una vez y no más; los demás siguen")
HUB.mislibros_no = nil
HUB.mislibros[#HUB.mislibros + 1] = { id = ID("j"), n = "Siempre falla.epub", datos = EPUB }
HUB.mislibros_fallas = 50
MisLibros.estado().revisado = 0
MisLibros.quizas(L); correr(true, 300)
ok(partesDe(ID("j")) == "0,0,0" and MisLibros.estado().saltar[ID("j")] and not leer(DIR .. "/Siempre falla.epub"), "20 · tras " .. MisLibros.FALLOS .. " fallas seguidas, ese libro espera a la próxima lista (no insiste sin parar)")
HUB.mislibros_fallas = 0
-- No traba ni compite: cede ante un toque, sin wifi o con poca batería espera, y con otra bajada en curso no lanza nada
HUB.mislibros[#HUB.mislibros + 1] = { id = ID("k"), n = "Paciencia.epub", datos = EPUB }
MisLibros.estado().revisado = 0
local n0 = #M.partes + M.listas
L.toque_t = os.time(); MisLibros.paso()
ok(#M.partes + M.listas == n0 and programado(MisLibros.CALMA), "20 · alguien tocó la pantalla: espera " .. MisLibros.CALMA .. " s sin tocar antes de seguir")
L.toque_t = 0; RED.con = false; MisLibros.paso()
ok(#M.partes + M.listas == n0 and programado(MisLibros.SIN_RED), "20 · sin wifi no pide nada y vuelve a mirar en un minuto")
RED.con = true; desenchufar(20); MisLibros.paso()
ok(#M.partes + M.listas == n0 and programado(MisLibros.SIN_ENERGIA), "20 · sin cargador y con poca batería espera")
CARGANDO = true; POWERD.cap = nil; Red.pid = "otro"; MisLibros.paso()
ok(#M.partes + M.listas == n0 and programado(3), "20 · con otra bajada en curso (una pantalla que se abre) no lanza nada")
Red.pid = nil
correr(true, 200)
ok(leer(DIR .. "/Paciencia.epub") == EPUB, "20 · después sigue solo y el libro llega")
-- Un nombre que ya existe: «Nombre (2).epub» (nunca pisa un libro de ella)
local f = io.open(DIR .. "/Mío.epub", "wb"); f:write("mio"); f:close()
HUB.mislibros[#HUB.mislibros + 1] = { id = ID("m"), n = "Mío.epub", datos = EPUB }
MisLibros.estado().revisado = 0
MisLibros.quizas(L); correr(true, 200)
ok(leer(DIR .. "/Mío.epub") == "mio" and leer(DIR .. "/Mío (2).epub") == EPUB, "20 · si ya hay un libro con ese nombre, el nuevo llega como «Mío (2).epub» (nunca pisa uno)")
local est = leer(Comun.ruta("mis-libros.json")) or ""
ok(not est:find("kdl_", 1, true) and est:find(ID("a"), 1, true) ~= nil, "20 · lo bajado queda anotado por id en mis-libros.json (sin la llave)")
UIManager:close(L)
-- Desde el tablero también (al abrir), y la pantalla misma no pide libros
MisLibros.olvidar(); MisLibros.estado().revisado = 0   -- ya toca preguntar la lista
p1:onTableroSpacioAbrir(); correr()
ok(programado(MisLibros.PRIMERA) and MisLibros.host == arriba(), "20 · el tablero de un Kindle de familia también lo empieza al abrirse (en segundo plano)")
UIManager:close(arriba())
Comun.olvidarMenu(); HUB.mislibros = nil
Comun.CARPETA_LIBROS = DOCS
end
-- ── 21 · Enchufado y lleno (Juan, 2-dic-2026: «aunque esté conectado… automáticamente se bloquea la pantalla») ──
-- Con el cable puesto y la batería llena el Kindle deja de cargar (isCharging 0) y powerd manda notCharging: el tablero
-- no se duerme. Solo Comun.enchufado() pregunta por el cargador.
do
local Red = require("tablero_red")
local FU = Comun.FUENTES
local function fuente(n, archivos)
    real_execute('mkdir -p "' .. FU .. "/" .. n .. '"')
    for k, v in pairs(archivos) do local f = io.open(FU .. "/" .. n .. "/" .. k, "wb"); f:write(v .. "\n"); f:close() end
end
local function sinFuentes() real_execute('rm -rf "' .. FU .. '"') end
local function cabecera() return Red.cabecerasWorker({ llave = LLAVE })["X-Kindle-Cargando"] end
sinFuentes(); Comun.olvidarCable(); os.remove(Comun.ruta("cargador.txt"))
RED.on, RED.con, SIN_RED, CARGANDO, POWERD.cap = true, true, false, true, 97
p1:onTableroSpacioAbrir(); correr()
local T = arriba()
ok(T and T.name == "tablero_spacio" and prevent == 1 and Comun.enchufado() and cabecera() == "1", "21 · cargando: no se duerme y manda X-Kindle-Cargando: 1")
POWERD.cap = 99; CARGANDO = false; T:onNotCharging(); correr()
ok(prevent == 1 and Comun.enchufado() and cabecera() == "1", "21 · lleno con el cable (isCharging 0 y llega NotCharging con 99 %): no se duerme y sigue mandando X-Kindle-Cargando: 1")
T:siguiente(); correr(); T:siguiente(); correr()
ok(prevent == 1 and Comun.leerArchivo(Comun.ruta("cargador.txt")) == "1 99\n", "21 · a cada vuelta de la rotación sigue despierto (y queda anotado en cargador.txt, sin nada más)")
POWERD.cap = 97; T:siguiente(); correr()
ok(prevent == 1 and Comun.enchufado(), "21 · la batería baja 2 puntos con el cable puesto (se mantiene sola): sigue despierto")
POWERD.cap = 96; T:siguiente(); correr()
ok(prevent == 0 and not Comun.enchufado() and cabecera() == "0", "21 · sin NotCharging pero la batería bajó " .. Comun.BAJA_DESENCHUFADO .. " puntos desde el máximo: se desenchufó, deja dormir y manda X-Kindle-Cargando: 0")
CARGANDO = true; T:onCharging(); correr()
ok(prevent == 1 and Comun.enchufado(), "21 · al conectar otra vez: no se duerme")
POWERD.cap = 81; CARGANDO = false; T:onNotCharging(); correr()
ok(prevent == 0 and not Comun.enchufado() and cabecera() == "0", "21 · NotCharging con 81 % (desenchufado de verdad): deja dormir como siempre")
-- Lo que dice el núcleo (/sys/class/power_supply) manda sobre la batería
fuente("bateria", { type = "Battery", status = "Full" }); fuente("usb", { type = "USB", online = "0" })
ok(Comun.senalCable() == "si" and Comun.enchufado(), "21 · la batería en «Full» (el batt_status_file de KOReader): enchufado aunque isCharging diga 0")
T:siguiente(); correr()
ok(prevent == 1, "21 · y entonces no se duerme")
fuente("bateria", { status = "Discharging" }); POWERD.cap = 99; T:onNotCharging(); correr()
ok(Comun.senalCable() == "no" and prevent == 0 and not Comun.enchufado(), "21 · NotCharging con 99 % pero la batería en «Discharging» y ningún cargador online: desenchufado al momento")
fuente("usb", { online = "1" }); T:siguiente(); correr()
ok(Comun.senalCable() == "si" and prevent == 1, "21 · un cargador USB «online»: enchufado")
fuente("usb", { online = "0" }); fuente("bateria", { status = "Not charging" })
ok(Comun.enchufado(), "21 · la batería en «Not charging» (cable puesto y sin cargar): enchufado")
sinFuentes()
-- KOReader que se reinicia enchufado y lleno (la OTA): lo anotado hace menos de CABLE_FRESCO vale
Comun.olvidarCable(); Comun.guardarArchivo(Comun.ruta("cargador.txt"), "1 99\n"); POWERD.cap = 99
ok(Comun.enchufado(), "21 · KOReader reiniciado con el cable puesto y lleno: cargador.txt (fresco) dice enchufado")
Comun.olvidarCable(); real_execute('touch -d "-20 minutes" "' .. Comun.ruta("cargador.txt") .. '"')
ok(not Comun.enchufado(), "21 · un cargador.txt viejo no cuenta (con batería se duerme como siempre)")
UIManager:close(T); correr()
ok(prevent == 0, "21 · preventStandby y allowStandby quedan parejos")
CARGANDO, POWERD.cap = true, nil; Comun.olvidarCable(); os.remove(Comun.ruta("cargador.txt"))
end
-- ── 22 · La versión instalada viaja al Worker (Juan, 2-dic-2026: cada cambio del tablero llega a sus dos Kindle) ──
do
local Red, Ota = require("tablero_red"), require("tablero_ota")
local raiz0, RZ = Ota.RAIZ, TMP .. "/raiz-version"
local function cab() return Red.cabecerasWorker({ llave = LLAVE }) end
Ota.RAIZ = RZ
ok(cab()["X-Kindle-Version"] == nil and cab()["X-Kindle-Llave"] == LLAVE, "22 · sin tablero_version.lua instalado no manda X-Kindle-Version (y lo demás va igual)")
real_execute('mkdir -p "' .. RZ .. '/koreader/plugins/tablero.koplugin"')
local f = io.open(RZ .. "/koreader/plugins/tablero.koplugin/tablero_version.lua", "wb"); f:write('return { version = 23, huella = "ab" }\n'); f:close()
ok(cab()["X-Kindle-Version"] == "23", "22 · manda X-Kindle-Version con la versión OTA instalada (solo dígitos)")
f = io.open(RZ .. "/koreader/plugins/tablero.koplugin/tablero_version.lua", "wb"); f:write('return { version = "x; rm" }\n'); f:close()
ok(cab()["X-Kindle-Version"] == nil, "22 · si la versión no es un número, no va")
Ota.RAIZ = raiz0
end
-- ── 23 · El QR de «configurar» guardado no se muestra si ya pudo vencer (Juan, 2-dic-2026: «el código ya ha expirado») ──
do
RED.on, RED.con, SIN_RED = true, true, false
p1:onTableroSpacioAbrir(); correr()
local T = arriba()
local destino = Comun.ruta("vista-configurar.png")
real_execute('cp "' .. Comun.ruta("tablero.png") .. '" "' .. destino .. '"')
real_execute('touch -d "-11 minutes" "' .. destino .. '"')
ok(T and Comun.esPng(destino) and not T:ultimaDe("configurar"), "23 · un QR de «configurar» guardado hace 11 min no se muestra: se pide uno nuevo")
real_execute('touch "' .. destino .. '"')
ok(T:ultimaDe("configurar") and T:ultimaDe("casa") ~= nil, "23 · uno recién bajado sí se ve al instante (y las demás vistas guardadas siguen igual)")
os.remove(destino)
UIManager:close(T); correr()
end
-- ── 24 · Kindle en inglés (specs/2026-12-09-kindle-ingles T2): todo lo que dibuja o dice el propio Kindle pasa por Idioma.t ──
do
local Idioma = require("tablero_idioma")
local Emparejar = require("tablero_emparejar")
local Estado = require("tablero_estado")
local Enfoque = require("tablero_enfoque")
RED.on, RED.con, SIN_RED = true, true, false
Comun.olvidarMenu()   -- sin el menú del Hub: los nombres de siempre, en el idioma del Kindle
Idioma.poner("en")
-- Lo que es dato (y los nombres de archivos, como pantalla.conf) (títulos, autores, listas, lo que mandó el Hub, lo que escribió la persona) no se traduce: sus palabras no cuentan.
local datos = {}
local function dato(t) for w in tostring(t or ""):lower():gmatch("[^%s%p«»·›‹⋮]+") do datos[w] = true end end
local ESP = { "toca", "mantén", "sí", "buscar", "volver", "libros", "listas", "ajustes", "abrir", "tablero", "seguir", "salir", "inicio", "música",
    "ciudades", "cerrar", "leer", "listo", "terminado", "todo", "para", "prioridad", "hoy", "colección", "lista", "sugerida", "agrega", "una",
    "del", "los", "las", "con", "sin", "por", "que", "el", "la", "de", "y", "aquí", "código", "aprueba", "espera", "minutos", "pantalla",
    "versión", "brillo", "descanso", "explorador", "archivos", "renombrar", "borrar", "guardar", "cancelar", "escribir", "racha", "récord", "días" }
local esp = {}; for _, w in ipairs(ESP) do esp[w] = true end
--- Las palabras en español de un texto dibujado (sin los datos); «Español» es el nombre del idioma y queda.
local function enEspanol(t)
    local malas = {}
    for w in tostring(t or ""):gsub("Español", ""):gsub("pantalla%.conf", ""):gmatch("[^%s%p«»·›‹⋮→←]+") do
        local l = w:lower()
        if not datos[l] and (esp[l] or l:find("\195[\129\137\141\145\147\154\161\169\173\177\179\186]") or l:find("\194[\161\191]")) then malas[#malas + 1] = w end
    end
    return malas
end
local function sinEspanol(t, que)
    local m = enEspanol(t)
    ok(#m == 0, "24 · en inglés, " .. que .. " no muestra español" .. (m[1] and (": «" .. table.concat(m, "», «", 1, math.min(#m, 6)) .. "»") or ""))
end
ok(Idioma.actual() == "en" and Comun.nombre("libros") == "Library" and Comun.nombre("musica") == "Music" and Comun.titulo() == "Spacio Dashboard" and Comun.hora():match("[AP]M$"),
    "24 · en inglés: los nombres del menú sin el del Hub (Library, Music), «Spacio Dashboard» y la hora con AM/PM")
-- Ajustes
local Aj = require("tablero_ajustes"):new{ app = { version = function() return 9 end, abrirVista = function() end } }
local ta, ba = textos(Aj)
ok(ta:find("Language · Idioma", 1, true) and ta:find("Go to Kindle", 1, true) and ta:find("Yes", 1, true) and ta:find("Check for updates", 1, true) and #ba.fuera == 0,
    "24 · Ajustes en inglés: «Language · Idioma», «Go to Kindle», Yes/No y «Check for updates» (nada se sale)" .. (ba.fuera[1] and (": " .. ba.fuera[1]) or ""))
sinEspanol(ta, "Ajustes")
Aj:preguntarKindle(); local cb = dialogo()
sinEspanol((cb and cb.text or "") .. " " .. (cb and cb.ok_text or "") .. " " .. (cb and cb.cancel_text or ""), "la pregunta «Go to the Kindle screen?»")
if cb then UIManager:close(cb) end
Aj:onMantener(); local da = dialogo()
local tda = {}; for _, fila in ipairs(da and da.buttons or {}) do for _, b in ipairs(fila) do tda[#tda + 1] = b.text end end
sinEspanol((da and da.title or "") .. " " .. table.concat(tda, " "), "el menú de Ajustes al mantener")
if da then UIManager:close(da) end
-- Libros: la colección, todos los libros, las listas y sus menús
local appL = { abrirLibro = function() end, abrirTablero = function() end, salir = function() end, olvidar = function() end }
local LI = Libros:new{ app = appL }; correr()
for _, x in ipairs(LI.b.libros) do dato(x.titulo); dato(x.autor); dato(Biblio.nombre(x)) end
for _, l in ipairs(Biblio.listas()) do dato(l.nombre) end
local cl = Biblio.estado().clasif or {}
if cl.coleccion then dato(cl.coleccion.titulo); dato(cl.coleccion.descripcion) end
for _, f in ipairs(cl.filas or {}) do dato(f.titulo) end
local tl, bl = textos(LI)
ok(tl:find("COLLECTION", 1, true) and tl:find("See all", 1, true) and tl:find("Lists", 1, true) and #bl.fuera == 0, "24 · Libros en inglés: COLLECTION, «See all» y «Lists» (nada se sale)" .. (bl.fuera[1] and (": " .. bl.fuera[1]) or ""))
sinEspanol(tl, "Libros (la colección y las filas)")
LI:verTodo(); local tg, bg = textos(LI)
ok(tg:find("Your whole library", 1, true) and tg:find("Search by title or author", 1, true) and #bg.fuera == 0, "24 · Libros · todos los libros: «Your whole library» y el buscador en inglés (nada se sale)" .. (bg.fuera[1] and (": " .. bg.fuera[1]) or ""))
sinEspanol(tg, "Libros (todos los libros)")
LI:ir("listas"); local tli = textos(LI)
sinEspanol(tli, "Libros (las listas)")
LI:menuGeneral(); local dl = dialogo()
local tdl = {}; for _, fila in ipairs(dl and dl.buttons or {}) do for _, b in ipairs(fila) do tdl[#tdl + 1] = b.text end end
ok(table.concat(tdl, "|"):find("See all|Lists", 1, true), "24 · el menú de Libros dice «See all» y «Lists»")
sinEspanol((dl and dl.title or "") .. " " .. table.concat(tdl, " "), "el menú de Libros")
if dl then UIManager:close(dl) end
UIManager:close(LI); correr()
-- Emparejar: cada estado de la pantalla para aprobar el Kindle
local EM = Emparejar:new{ app = appL }
local te = {}
for _, e in ipairs({ "pidiendo", "codigo", "listo", "pausa", "espera", "sin_red", "sin_respuesta", "error" }) do
    EM.estado, EM.codigo, EM.error = e, "482913", nil
    local t = EM:textos(); te[#te + 1] = (t.titulo or "") .. " " .. (t.texto or "") .. " " .. (t.abajo or "")
end
EM.estado = "codigo"; local tc, bc = textos(EM)
local hoy = os.time()
local P = Emparejar.porQue
te[#te + 1] = P("timeout", hoy) .. " " .. P("certificate verify failed", hoy) .. " " .. P("not known", hoy) .. " " .. P("refused", hoy) .. " " .. P("closed", hoy) .. " " .. P("sin-archivo", hoy) .. " " .. P(nil, hoy)
te[#te + 1] = P("x", os.time{ year = 2012, month = 1, day = 3, hour = 12 })
ok(tc:find("Approve this Kindle", 1, true) and tc:find("482 913", 1, true) and tc:find("Settings → Kindle", 1, true) and #bc.fuera == 0, "24 · emparejar en inglés: «Approve this Kindle», el código y «Settings → Kindle»")
sinEspanol(table.concat(te, " "), "emparejar (todos sus estados y causas)")
EM:onMantener(); local de = dialogo()
local tde = {}; for _, fila in ipairs(de and de.buttons or {}) do for _, b in ipairs(fila) do tde[#tde + 1] = b.text end end
sinEspanol(table.concat(tde, " "), "el menú de emparejar al mantener")
if de then UIManager:close(de) end
-- Enfoque
local od = Enfoque.leer(); dato(od.texto)
local EF = Enfoque:new{ app = appL }
local tf, bf = textos(EF)
ok(tf:find("TODAY'S PRIORITY", 1, true) and tf:find("THE LAST 30 DAYS", 1, true) and #bf.fuera == 0, "24 · Enfoque en inglés: «TODAY'S PRIORITY» y «THE LAST 30 DAYS» (nada se sale)" .. (bf.fuera[1] and (": " .. bf.fuera[1]) or ""))
sinEspanol(tf, "Enfoque")
-- El menú del wifi
local dw = Estado.menuWifi()
local tdw = {}; for _, fila in ipairs(dw and dw.buttons or {}) do for _, b in ipairs(fila) do tdw[#tdw + 1] = b.text end end
ok(dw and dw.title:find("Wi-Fi: connected", 1, true), "24 · el menú del wifi en inglés («Wi-Fi: connected …»)")
dato(RED.ssid)
sinEspanol((dw and dw.title or "") .. " " .. table.concat(tdw, " "), "el menú del wifi")
if dw then UIManager:close(dw) end
-- El menú que el complemento agrega a KOReader («← Dashboard», sus opciones y la ayuda)
local mi = {}; p1:addToMainMenu(mi)
local tm = { mi.tablero_volver.text, mi.tablero_spacio.text }
for _, it in ipairs(mi.tablero_spacio.sub_item_table) do tm[#tm + 1] = it.text or (it.text_func and it.text_func()) or "" end
local nm = #registro.mensajes
mi.tablero_spacio.sub_item_table[#mi.tablero_spacio.sub_item_table].callback()
tm[#tm + 1] = registro.mensajes[nm + 1] or ""
ok(mi.tablero_volver.text == "← Dashboard" and (registro.mensajes[nm + 1] or ""):find("Left menu", 1, true), "24 · el menú de KOReader dice «← Dashboard» y la ayuda sale en inglés")
sinEspanol(table.concat(tm, " "), "el menú del complemento en KOReader y su ayuda")
-- De vuelta a español (lo que sigue se prueba en español)
Idioma.poner("es")
ok(Idioma.actual() == "es" and Comun.nombre("libros") == "Libros" and Comun.titulo() == "Tablero Spacio" and textos(require("tablero_ajustes"):new{ app = { version = function() return 9 end } }):find("Ir al Kindle", 1, true), "24 · de vuelta a español: todo como antes")
end
os.exit(fallo and 1 or 0)

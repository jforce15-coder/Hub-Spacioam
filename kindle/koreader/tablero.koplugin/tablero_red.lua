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

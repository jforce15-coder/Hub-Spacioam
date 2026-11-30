--[[
Tablero Spacio · lo común (Spacio AM, 29-nov-2026, Ronda 3).
La configuración (la llave y el Worker, leídos de pantalla.conf), las carpetas, las zonas del menú, los minutos de la
rotación, «no dormirse» mientras carga, el giro de la pantalla y la lista de libros.
La llave de la pantalla NUNCA se escribe aquí: se lee de pantalla.conf (la pegó Juan con el libro «Instalar llave») y
viaja solo en el encabezado X-Kindle-Llave (tablero_red.lua).
Lo marcado «-- PROBAR EN EL KINDLE» no se pudo confirmar leyendo el código de KOReader.
--]]

local Comun = {}

-- Dónde vive la llave: la misma de la extensión KUAL «Pantalla Spacio»; si no está, una copia en settings de KOReader.
Comun.CONFIGS = {
    "/mnt/us/extensions/pantalla-spacio/config/pantalla.conf",
    "/mnt/us/koreader/settings/tablero-spacio.conf",
}
-- La extensión KUAL «Pantalla Spacio»: su tablero.sh abre KOReader al prender y al conectar el cargador si existe el
-- archivo koreader.auto (Ronda 5), y no pinta nada mientras KOReader está abierto.
Comun.EXT = "/mnt/us/extensions/pantalla-spacio"
Comun.AUTO = Comun.EXT .. "/config/koreader.auto"
-- Las pantallas del menú que dibuja el Hub (kindlemenu.js) y el tablero; Libros, Enfoque y Ajustes son del Kindle.
Comun.VISTAS_HUB = { tablero = true, spacio = true, casa = true, musica = true, lectura = true, familia = true, ciudades = true }
-- Los botones de Música (zonas de la pantalla Música y de Sonando en el Inicio) que el Worker acepta en POST /accion.
Comun.CONTROLES = { anterior = true, play = true, pausa = true, siguiente = true }
-- Inicio C (Ronda 8, Juan 30-nov-2026: «todo lo de la pantalla de inicio debe ser presionable»): cada bloque del Inicio
-- lleva a su pantalla (las zonas llegan del Hub, ktTablero_ de apps-script/kindletablero.js). «cosa» es el renglón
-- «Prioridad de hoy: …» de Para hoy (lo pinta el Kindle, tablero_pantalla.lua) y también abre Enfoque.
Comun.INICIO = { irciudades = "ciudades", irfamilia = "familia", irenfoque = "enfoque", cosa = "enfoque", irmusica = "musica",
    ircasa = "casa", irspacio = "spacio" }
-- Los libros de Juan (todos EPUB y PDF, ninguno de Amazon).
Comun.CARPETA_LIBROS = "/mnt/us/documents"
Comun.EXTENSIONES = { epub = true, pdf = true, mobi = true, azw3 = true, fb2 = true, djvu = true, cbz = true, txt = true }
Comun.MINUTOS = { tablero = 3, arte = 5 }   -- los del Hub mandan (X-Rotar-Tablero y X-Rotar-Arte)
-- El menú del tablero, en orden (KT_MENU_ de apps-script/kindletablero.js; el check revisa que sean los mismos).
-- Ronda 7 · Sistema: Ajustes al final (la pantalla es del Kindle, tablero_ajustes.lua; no pasa por el Hub).
Comun.MENU = { "inicio", "libros", "spacio", "casa", "musica", "lectura", "familia", "enfoque", "ciudades", "ajustes" }
-- Los nombres de las opciones del menú del tablero (los ids y sus rectángulos llegan del Hub en X-Tablero-Zonas).
Comun.NOMBRES = { inicio = "Inicio", libros = "Libros", spacio = "Spacio", casa = "Casa", musica = "Música",
    lectura = "Lectura", familia = "Familia", enfoque = "Enfoque", ciudades = "Ciudades", ajustes = "Ajustes" }
-- Giro de la pantalla: 3 = DEVICE_ROTATED_COUNTER_CLOCKWISE (logo a la derecha); 1 = CLOCKWISE (logo a la izquierda).
Comun.GIRO_LOGO_DERECHA = 3
Comun.GIRO_LOGO_IZQUIERDA = 1

local function limpiar(v)
    v = tostring(v or ""):gsub("\r", ""):gsub("[\"' ]", "")
    return v
end

--- Lee un archivo «NOMBRE=valor» línea por línea (nunca lo ejecuta). La última línea de cada nombre manda.
function Comun.leerConfTexto(texto)
    local o = {}
    for linea in (tostring(texto or "") .. "\n"):gmatch("([^\n]*)\n") do
        local k, v = linea:match("^([A-Z_]+)=(.*)$")
        if k then o[k] = limpiar(v) end
    end
    return o
end

function Comun.llaveOk(llave)
    return type(llave) == "string" and #llave == 68 and llave:match("^kdl_[0-9a-f]+$") ~= nil
end

function Comun.puenteOk(puente)
    return type(puente) == "string" and puente:match("^https://[%w%.%-]+/$") ~= nil
end

--- { llave, puente } del primer pantalla.conf con una llave bien formada; nil y el motivo si no hay.
function Comun.config()
    for _, ruta in ipairs(Comun.CONFIGS) do
        local f = io.open(ruta, "r")
        if f then
            local o = Comun.leerConfTexto(f:read("*a"))
            f:close()
            if Comun.llaveOk(o.LLAVE) then
                if not Comun.puenteOk(o.PUENTE) then return nil, "La dirección PUENTE de pantalla.conf no es https://…/" end
                return { llave = o.LLAVE, puente = o.PUENTE }
            end
        end
    end
    return nil, "Falta la llave de la pantalla: abre antes el libro «Instalar llave de la pantalla»."
end

--- Las zonas «id:x,y,w,h;…» (ktZonasMenu_ del Hub) → lista { id, x, y, w, h }. Lo mal formado se ignora.
function Comun.leerZonas(texto)
    local l = {}
    for id, x, y, w, h in tostring(texto or ""):gmatch("([a-z][a-z0-9]*):(%d+),(%d+),(%d+),(%d+)") do
        local z = { id = id, x = tonumber(x), y = tonumber(y), w = tonumber(w), h = tonumber(h) }
        if z.w > 0 and z.h > 0 then l[#l + 1] = z end
    end
    return l
end

--- La zona que contiene el punto (x, y) en píxeles de la imagen, o nil.
function Comun.zonaEn(zonas, x, y)
    for _, z in ipairs(zonas or {}) do
        if x >= z.x and x < z.x + z.w and y >= z.y and y < z.y + z.h then return z end
    end
    return nil
end

--- Como zonaEn, pero un toque que cae cerca de una zona (hasta «margen» píxeles fuera de su borde) también cuenta: el dedo
--- en el e-ink no es exacto. Si hay varias cerca, la más cercana.
function Comun.zonaCerca(zonas, x, y, margen)
    local z = Comun.zonaEn(zonas, x, y)
    if z or not margen or margen <= 0 then return z end
    local mejor, dist
    for _, c in ipairs(zonas or {}) do
        local dx = math.max(c.x - x, 0, x - (c.x + c.w - 1))
        local dy = math.max(c.y - y, 0, y - (c.y + c.h - 1))
        local d = math.max(dx, dy)
        if d <= margen and (not dist or d < dist) then mejor, dist = c, d end
    end
    return mejor
end

--- Un boleto de botones de Casa bien formado (8 hexadecimales en minúscula, X-Boleto).
function Comun.boletoOk(b)
    return type(b) == "string" and #b == 8 and b:match("^[0-9a-f]+$") ~= nil
end

--- Una zona de Casa (Ronda 6 · Casa C, por dispositivo), o nil:
--- «d3e» → { i = 3, letra = "e" }: el dispositivo 3 del boleto y su control (e prender, a apagar, m −, s +, r seguir la
---         música, z pausa, x parar toda la casa). Manda algo a la casa: va con el boleto.
--- «d3c4» → { i = 3, letra = "c4" }: el color 4 de la paleta fija (Ronda 7, colores de la luz); también con el boleto.
--- «p2», «vista», «pgant», «pgsig», «col3» → { nav = id }: la pestaña, la vista, la página o abrir los colores de la
---         luz 3; solo cambia lo que se ve.
--- «actualizar» → { actualizar = true }: preguntarle a Google cómo está todo (sin boleto: no manda nada a la casa).
function Comun.zonaCasa(id)
    id = tostring(id or "")
    local n, l = id:match("^d(%d%d?)([eamsrzx])$")
    if n then return { i = tonumber(n), letra = l } end
    n, l = id:match("^d(%d%d?)(c[0-7])$")
    if n then return { i = tonumber(n), letra = l } end
    if id:match("^p%d$") or id == "vista" or id == "pgant" or id == "pgsig" or id:match("^col%d%d?$") then return { nav = id } end
    if id == "actualizar" then return { actualizar = true } end
    return nil
end
-- Lo que dice la nota mientras va la orden (la tarjeta tocada se queda marcada).
Comun.CASA_DICE = { e = "Prendiendo…", a = "Apagando…", m = "Cambiando…", s = "Cambiando…", r = "Poniendo la música…", z = "Pausando…", x = "Parando la música en toda la casa…" }
for k = 0, 7 do Comun.CASA_DICE["c" .. k] = "Cambiando el color…" end

--- Las huellas cortas de los dispositivos de Casa («a1b2c3,d4e5f6», X-Casa-Firmas) → lista en el orden del boleto.
function Comun.leerFirmas(texto)
    local l = {}
    for f in tostring(texto or ""):gmatch("[0-9a-f]+") do if #f == 6 then l[#l + 1] = f end end
    return l
end

--- Un reloj con fracciones de segundo (para ignorar dobles toques); sin LuaSocket, el de segundos.
function Comun.ahora()
    local ok, socket = pcall(require, "socket")
    if ok and type(socket) == "table" and socket.gettime then return socket.gettime() end
    return os.time()
end

-- Las pantallas que se adelantan en segundo plano: las más tocadas primero (G_reader_settings «tablero_spacio_usos»);
-- mientras no haya cuentas, este orden.
Comun.ADELANTAR = { "tablero", "casa", "musica", "spacio", "familia", "ciudades", "lectura" }
function Comun.contarUso(vista)
    if not Comun.esVistaHub(vista) then return end
    local u = G_reader_settings:readSetting("tablero_spacio_usos")
    if type(u) ~= "table" then u = {} end
    u[vista] = math.min(9999, (tonumber(u[vista]) or 0) + 1)
    G_reader_settings:saveSetting("tablero_spacio_usos", u)
end
--- Las vistas para adelantar, de la más usada a la menos (empates: el orden de Comun.ADELANTAR).
function Comun.masUsadas()
    local u = G_reader_settings:readSetting("tablero_spacio_usos")
    if type(u) ~= "table" then u = {} end
    local l, pos = {}, {}
    for i, v in ipairs(Comun.ADELANTAR) do l[i] = v; pos[v] = i end
    table.sort(l, function(a, b)
        local na, nb = tonumber(u[a]) or 0, tonumber(u[b]) or 0
        if na ~= nb then return na > nb end
        return pos[a] < pos[b]
    end)
    return l
end

function Comun.nombre(id)
    return Comun.NOMBRES[id] or (tostring(id or ""):gsub("^%l", string.upper))
end

--- Minutos de 1 a 120; si no, el de siempre.
function Comun.minutos(v, def)
    v = tonumber(v)
    if v and v >= 1 and v <= 120 then return math.floor(v) end
    return def
end

--- Solo la obra ya preparada en el Hub (PNG de pie, ya girado y en gris): nada más se baja como Arte.
function Comun.arteOk(url)
    return type(url) == "string" and url:match("^https://hub%.spacioam%.com/arte/[%x%-]+%.png$") ~= nil
end

-- ── Lo que necesita KOReader (se pide al usarlo, así las pruebas cargan este archivo sin KOReader) ──

function Comun.carpeta()
    local lfs = require("libs/libkoreader-lfs")
    local base = require("datastorage"):getDataDir() .. "/cache"
    local dir = base .. "/tablero-spacio"
    if lfs.attributes(base, "mode") ~= "directory" then lfs.mkdir(base) end
    if lfs.attributes(dir, "mode") ~= "directory" then lfs.mkdir(dir) end
    return dir
end

function Comun.ruta(nombre)
    return Comun.carpeta() .. "/" .. nombre
end

function Comun.leerArchivo(ruta)
    local f = io.open(ruta, "rb")
    if not f then return nil end
    local t = f:read("*a")
    f:close()
    return t
end

function Comun.guardarArchivo(ruta, texto)
    local f = io.open(ruta .. ".nuevo", "wb")
    if not f then return false end
    f:write(texto)
    f:close()
    return os.rename(ruta .. ".nuevo", ruta)
end

function Comun.esPng(ruta)
    local t = Comun.leerArchivo(ruta)
    return t ~= nil and t:sub(1, 8) == "\137PNG\r\n\26\n"
end

function Comun.cargando()
    local Device = require("device")
    local ok, si = pcall(function() return Device.powerd and Device.powerd:isCharging() end)
    -- PROBAR EN EL KINDLE: que isCharging() diga sí con el cargador puesto y la batería llena.
    return ok and si and true or false
end

-- «No dormirse» mientras carga, como tablero.sh y el complemento KeepAlive de KOReader en el Kindle
-- (plugins/keepalive.koplugin: lipc-set-prop com.lab126.powerd preventScreenSaver 1 y PluginShare.keepalive).
local despierto = nil
function Comun.despierto(si)
    local UIManager = require("ui/uimanager")
    local PluginShare = require("pluginshare")
    local Device = require("device")
    if si and not despierto then
        despierto = { keepalive = PluginShare.keepalive, pausa = PluginShare.pause_auto_suspend }
        UIManager:preventStandby()
        PluginShare.pause_auto_suspend = true
        if Device:isKindle() then
            PluginShare.keepalive = true   -- así AutoSuspend no reinicia el t1 de powerd (se cuelga si lo hace)
            os.execute("lipc-set-prop com.lab126.powerd preventScreenSaver 1 >/dev/null 2>&1")
        end
    elseif not si and despierto then
        UIManager:allowStandby()
        PluginShare.pause_auto_suspend = despierto.pausa
        if Device:isKindle() then
            PluginShare.keepalive = despierto.keepalive
            -- Si Juan tenía KeepAlive encendido, se queda encendido.
            if not despierto.keepalive then os.execute("lipc-set-prop com.lab126.powerd preventScreenSaver 0 >/dev/null 2>&1") end
        end
        despierto = nil
    end
end

--- Mientras el tablero pide no dormirse, lo vuelve a decir (otro programa pudo haberlo apagado).
function Comun.reafirmar()
    if despierto and require("device"):isKindle() then
        os.execute("lipc-set-prop com.lab126.powerd preventScreenSaver 1 >/dev/null 2>&1")
    end
end

function Comun.giro()
    local v = G_reader_settings:readSetting("tablero_spacio_giro")
    return v == Comun.GIRO_LOGO_IZQUIERDA and v or Comun.GIRO_LOGO_DERECHA
end

function Comun.alIniciar()
    return G_reader_settings:nilOrTrue("tablero_spacio_al_iniciar")
end

function Comun.esVistaHub(id) return Comun.VISTAS_HUB[id] == true end

-- ── Abrir KOReader al prender y al cargar (tablero.sh de KUAL) ──

function Comun.autoActivo()
    local f = io.open(Comun.AUTO, "r")
    if f then f:close(); return true end
    return false
end

--- Prende o apaga «Abrir KOReader al prender y al cargar»: el archivo koreader.auto que mira tablero.sh, su arranque
--- con el Kindle (upstart, tablero.sh arranque_si/arranque_no) y el vigilante. SILENCIO=1: tablero.sh no escribe con
--- eips encima de KOReader. -- PROBAR EN EL KINDLE: mntroot desde KOReader (corre como root)
function Comun.autoPoner(si)
    local sh = "SILENCIO=1 sh " .. Comun.EXT .. "/bin/tablero.sh "
    if si then
        local f = io.open(Comun.AUTO, "w")
        if not f then return false end
        f:write("1\n"); f:close()
        os.execute(sh .. "arranque_si >/dev/null 2>&1")
        os.execute(sh .. "encender >/dev/null 2>&1")
    else
        os.remove(Comun.AUTO)
        os.execute(sh .. "arranque_no >/dev/null 2>&1")
    end
    return true
end

-- ── La pantalla de descanso de KOReader con la imagen de Spacio (Reposo de pie, del Hub) ──
-- KOReader la toma de una carpeta (screensaver_type «random_image» y screensaver_dir, frontend/ui/screensaver.lua): en
-- la carpeta hay una sola imagen, la nuestra. Lo de antes se guarda para devolverlo al apagar.

function Comun.carpetaDescanso()
    local lfs = require("libs/libkoreader-lfs")
    local d = Comun.carpeta() .. "/descanso"
    if lfs.attributes(d, "mode") ~= "directory" then lfs.mkdir(d) end
    return d
end
function Comun.archivoDescanso() return Comun.carpetaDescanso() .. "/spacio-reposo.png" end

function Comun.descansoActivo() return G_reader_settings:isTrue("tablero_spacio_descanso") end

local DESCANSO_CLAVES = { "screensaver_type", "screensaver_dir", "screensaver_show_message", "screensaver_img_background" }
function Comun.descansoPoner(si)
    if si then
        if not Comun.descansoActivo() then
            local previo = {}
            for _, k in ipairs(DESCANSO_CLAVES) do previo[k] = G_reader_settings:readSetting(k) end
            G_reader_settings:saveSetting("tablero_spacio_descanso_previo", previo)
        end
        G_reader_settings:saveSetting("screensaver_type", "random_image")
        G_reader_settings:saveSetting("screensaver_dir", Comun.carpetaDescanso())
        G_reader_settings:saveSetting("screensaver_show_message", false)
        G_reader_settings:saveSetting("screensaver_img_background", "white")
        G_reader_settings:saveSetting("tablero_spacio_descanso", true)
        -- Mientras no haya una bajada, la última de pantalla.sh (si la extensión la dejó).
        local pantalla = Comun.leerArchivo(Comun.EXT .. "/cache/pantalla.png")
        if pantalla and not Comun.esPng(Comun.archivoDescanso()) and pantalla:sub(1, 8) == "\137PNG\r\n\26\n" then Comun.guardarArchivo(Comun.archivoDescanso(), pantalla) end
    else
        if Comun.descansoActivo() then
            local previo = G_reader_settings:readSetting("tablero_spacio_descanso_previo") or {}
            for _, k in ipairs(DESCANSO_CLAVES) do
                if previo[k] == nil then G_reader_settings:delSetting(k) else G_reader_settings:saveSetting(k, previo[k]) end
            end
        end
        G_reader_settings:saveSetting("tablero_spacio_descanso", false)
    end
end

-- ── La Lectura de la semana en documents (Send-to-Kindle) ──

--- El archivo más nuevo cuyo nombre dice «Lectura de la semana» (sin mirar acentos, mayúsculas ni guiones bajos), o nil.
--- Ronda 7: la Lectura llega en EPUB directo del Hub (tablero_lectura.lua); este es el respaldo. Sin .azw3 ni .azw: los
--- que convierte Amazon (Send-to-Kindle) KOReader no los abre («is not supported», Juan 29-nov).
function Comun.lecturaMasReciente(carpeta)
    local lfs = require("libs/libkoreader-lfs")
    local abre = { epub = true, pdf = true, mobi = true, html = true, htm = true, txt = true }
    local mejor, t_mejor
    local function recorrer(dir, nivel)
        if nivel > 3 then return end
        local ok, iter, obj = pcall(lfs.dir, dir)
        if not ok then return end
        for f in iter, obj do
            if f ~= "." and f ~= ".." and f:sub(1, 1) ~= "." and not f:match("%.sdr$") then
                local ruta = dir .. "/" .. f
                local modo = lfs.attributes(ruta, "mode")
                if modo == "directory" then recorrer(ruta, nivel + 1)
                elseif modo == "file" and abre[Comun.extension(f)] then
                    local n = f:lower():gsub("[_%-]+", " "):gsub("\195\173", "i")
                    if n:find("lectura de la semana", 1, true) then
                        local t = lfs.attributes(ruta, "modification") or 0
                        if not t_mejor or t > t_mejor then mejor, t_mejor = ruta, t end
                    end
                end
            end
        end
    end
    recorrer(carpeta or Comun.CARPETA_LIBROS, 1)
    return mejor
end

-- ── Libros ──

function Comun.extension(ruta)
    local e = tostring(ruta or ""):match("%.([%w]+)$")
    return e and e:lower() or ""
end

--- El nombre para mostrar desde el archivo: sin carpeta, sin extensión y sin guiones bajos.
function Comun.nombreDeArchivo(ruta)
    local n = tostring(ruta or ""):gsub("^.*/", ""):gsub("%.[%w]+$", ""):gsub("[_]+", " "):gsub("%s+", " ")
    return (n:gsub("^%s+", ""):gsub("%s+$", ""))
end

--- Todos los libros de la carpeta (hasta 4 niveles), sin carpetas ocultas ni las .sdr de KOReader.
function Comun.listarLibros(carpeta)
    local lfs = require("libs/libkoreader-lfs")
    local l = {}
    local function recorrer(dir, nivel)
        if nivel > 4 or #l >= 2000 then return end
        local ok, iter, obj = pcall(lfs.dir, dir)
        if not ok then return end
        for f in iter, obj do
            if f ~= "." and f ~= ".." and f:sub(1, 1) ~= "." and not f:match("%.sdr$") then
                local ruta = dir .. "/" .. f
                local modo = lfs.attributes(ruta, "mode")
                if modo == "directory" then recorrer(ruta, nivel + 1)
                elseif modo == "file" and Comun.EXTENSIONES[Comun.extension(f)] then l[#l + 1] = ruta end
            end
        end
    end
    recorrer(carpeta or Comun.CARPETA_LIBROS, 1)
    return l
end

--- Ordena: primero lo último leído (el orden del historial de KOReader), luego el resto por nombre.
function Comun.ordenar(rutas, historial, nombre)
    local pos = {}
    for i, r in ipairs(historial or {}) do if not pos[r] then pos[r] = i end end
    nombre = nombre or Comun.nombreDeArchivo
    local clave = {}
    for _, r in ipairs(rutas) do clave[r] = nombre(r):lower() end
    table.sort(rutas, function(a, b)
        local pa, pb = pos[a], pos[b]
        if pa and pb then return pa < pb end
        if pa or pb then return pa ~= nil end
        if clave[a] ~= clave[b] then return clave[a] < clave[b] end
        return a < b
    end)
    return rutas
end

--- Las rutas del historial de KOReader (lo más reciente primero) que todavía existen.
function Comun.historial()
    local lfs = require("libs/libkoreader-lfs")
    local ok, ReadHistory = pcall(require, "readhistory")
    local l = {}
    if not ok or not ReadHistory then return l end
    pcall(function() ReadHistory:reload() end)
    for _, h in ipairs(ReadHistory.hist or {}) do
        if h.file and lfs.attributes(h.file, "mode") == "file" and Comun.EXTENSIONES[Comun.extension(h.file)] then l[#l + 1] = h.file end
    end
    return l
end

--- Cuánto va leído (0 a 1) según KOReader, o nil si nunca se abrió.
function Comun.avance(ruta)
    local ok, DocSettings = pcall(require, "docsettings")
    if not ok then return nil end
    local ok2, v = pcall(function()
        if DocSettings.hasSidecarFile and not DocSettings:hasSidecarFile(ruta) then return nil end
        return DocSettings:open(ruta):readSetting("percent_finished")
    end)
    v = ok2 and tonumber(v) or nil
    if v and v >= 0 and v <= 1 then return v end
    return nil
end

--- BookInfoManager de CoverBrowser (portadas y título ya extraídos), si está.
function Comun.bookinfo()
    local ok, BIM = pcall(require, "bookinfomanager")
    if ok and type(BIM) == "table" and BIM.getBookInfo then return BIM end
    return nil
end

return Comun

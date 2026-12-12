--[[
Tablero Spacio · lo común (Spacio AM, 29-nov-2026, Ronda 3).
La configuración (la llave y el Worker, leídos de pantalla.conf), las carpetas, las zonas del menú, los minutos de la
rotación, «no dormirse» mientras está enchufado (Comun.enchufado), el giro de la pantalla y la lista de libros.
La llave de la pantalla se lee de pantalla.conf y viaja solo en el encabezado X-Kindle-Llave (tablero_red.lua). Se
escribe una sola vez, al emparejar este Kindle (#1170 T2: Comun.guardarLlave, desde tablero_emparejar.lua), y solo cambia
la línea LLAVE=; nunca se muestra ni va a un registro.
Lo que dice el propio Kindle (los nombres del menú, la marca) sale del menú del perfil que manda el Hub (Comun.ponerMenu).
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
-- configurar (#1170 T4): el QR de la configuración en el celular de un Kindle de familia (la abre Ajustes; no está en el menú).
Comun.VISTAS_HUB = { tablero = true, spacio = true, casa = true, musica = true, lectura = true, familia = true, ciudades = true, configurar = true }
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
-- La hora que se ve, en 12 horas (Juan, 5-dic-2026): «5:30 p. m.». La misma forma que horaPantalla_ del Hub
-- (apps-script/horapantalla.js). La hora del Kindle; os.date("%H:%M") no se usa en pantalla (revisión «hora-24»).
function Comun.hora(t)
    local d = os.date("*t", t or os.time())
    local h = d.hour % 12
    if h == 0 then h = 12 end
    local Idioma = require("tablero_idioma")   -- perezoso: tablero_idioma pide tablero_comun
    return string.format("%d:%02d %s", h, d.min, d.hour < 12 and Idioma.t("a. m.") or Idioma.t("p. m."))
end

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
                local Idioma = require("tablero_idioma")   -- perezoso: tablero_idioma pide tablero_comun
                if not Comun.puenteOk(o.PUENTE) then return nil, Idioma.t("La dirección PUENTE de pantalla.conf no es https://…/") end
                return { llave = o.LLAVE, puente = o.PUENTE }
            end
        end
    end
    local Idioma = require("tablero_idioma")
    return nil, Idioma.t("Este Kindle todavía no está aprobado: abre el tablero y aprueba su código en la app de Alma, Ajustes → Kindle.")
end

--- La dirección del Worker (PUENTE) y el archivo donde está, aunque todavía no haya llave (para emparejar, #1170 T2).
--- nil y el motivo si no hay.
function Comun.puente()
    for _, ruta in ipairs(Comun.CONFIGS) do
        local f = io.open(ruta, "r")
        if f then
            local o = Comun.leerConfTexto(f:read("*a"))
            f:close()
            if Comun.puenteOk(o.PUENTE) then return o.PUENTE, ruta end
        end
    end
    local Idioma = require("tablero_idioma")
    return nil, Idioma.t("Falta pantalla.conf: abre otra vez el libro «Instalar el Tablero».")
end

--- #1170 T2 · Emparejar: guarda la llave aprobada en el pantalla.conf donde está PUENTE. Cambia solo la línea LLAVE= (lo
--- demás queda igual) y lo cambia de un golpe (archivo .nuevo y rename). Devuelve true si quedó.
function Comun.guardarLlave(llave)
    if not Comun.llaveOk(llave) then return false end
    local _, ruta = Comun.puente()
    if not ruta then return false end
    local f = io.open(ruta, "r")
    local texto = f and f:read("*a") or ""
    if f then f:close() end
    local l = {}
    for linea in (texto:gsub("\r", "") .. "\n"):gmatch("([^\n]*)\n") do
        if not linea:match("^LLAVE=") then l[#l + 1] = linea end
    end
    while #l > 0 and l[#l] == "" do l[#l] = nil end
    l[#l + 1] = "LLAVE=" .. llave
    if not Comun.guardarArchivo(ruta, table.concat(l, "\n") .. "\n") then return false end
    local c = Comun.config()
    return c ~= nil and c.llave == llave
end

-- ── Lo que dice el propio Kindle según el perfil (#1170 T2) ──
-- El Hub manda el menú del perfil (X-Tablero-Menu, y al aprobar el código): «inicio:Inicio;…;spacio:Mi%20tablero;…» y,
-- si ese Kindle ve Spacio, «marca:Spacio». Se guarda en menu.txt (la caché del complemento) para usarlo sin red.
local etiquetas = nil   -- id → texto; false = no hay menú del Hub (las de Comun.NOMBRES y la marca Spacio)
local function desdeHex(t) return (t:gsub("%%(%x%x)", function(h) return string.char(tonumber(h, 16)) end)) end
--- El texto del menú → { id = etiqueta } (solo ids conocidos y «marca»; textos de 1 a 40 letras sin controles), o nil.
function Comun.leerMenu(texto)
    local o, n = {}, 0
    for id, et in tostring(texto or ""):gmatch("([a-z]+):([%w%%%._%-]+)") do
        if Comun.NOMBRES[id] or id == "marca" then
            local t = desdeHex(et)
            if #t >= 1 and #t <= 40 and not t:find("[%c<>]") then o[id] = t; n = n + 1 end
        end
    end
    return n > 0 and o or nil
end
--- Guarda el menú del perfil que mandó el Hub (si cambió). Devuelve true si se entendió.
function Comun.ponerMenu(texto)
    local o = Comun.leerMenu(texto)
    if not o then return false end
    etiquetas = o
    pcall(function()
        local ruta = Comun.ruta("menu.txt")
        if Comun.leerArchivo(ruta) ~= texto then
            Comun.guardarArchivo(ruta, texto)
            Comun.olvidarTiras()   -- otras etiquetas: el menú dibujado por el Hub para Libros, Enfoque y Ajustes se pide otra vez
        end
    end)
    return true
end
local function lasEtiquetas()
    if etiquetas == nil then
        local ok, o = pcall(function() return Comun.leerMenu(Comun.leerArchivo(Comun.ruta("menu.txt"))) end)
        etiquetas = (ok and o) or false
    end
    return etiquetas or nil
end
--- Olvida el menú guardado (las pruebas; y al cambiar de llave).
function Comun.olvidarMenu()
    etiquetas = false
    pcall(function() os.remove(Comun.ruta("menu.txt")) end)
end
--- La marca que dice el propio Kindle: «Spacio» en el del principal (y si el Hub todavía no mandó el menú); nada en uno
--- de familia.
function Comun.marca()
    local e = lasEtiquetas()
    if not e then return "Spacio" end
    return e.marca or ""
end
--- «Tablero Spacio» o, en un Kindle de familia, «Tablero».
function Comun.titulo()
    local m = Comun.marca()
    local Idioma = require("tablero_idioma")
    return m ~= "" and Idioma.t("Tablero {marca}", { marca = m }) or Idioma.t("Tablero")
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

--- Las zonas del menú de la izquierda, con la misma cuenta que ktZonasMenu_ del Hub (lienzo de 1024 x 758, menú de 96 de
--- ancho, un renglón por cada id de Comun.MENU), para una imagen acostada de w x h.
function Comun.zonasMenu(w, h)
    local U = math.min(w / 1024, h / 758)
    local ox, oy, ih = (w - 1024 * U) / 2, (h - 758 * U) / 2, 758 / #Comun.MENU
    local r = function(v) return math.floor(v + 0.5) end
    local l = {}
    for i, id in ipairs(Comun.MENU) do
        local x0, y0, y1 = r(ox), r(oy + (i - 1) * ih * U), r(oy + i * ih * U)
        l[#l + 1] = { id = id, x = x0, y = y0, w = r(ox + 96 * U) - x0, h = y1 - y0 }
    end
    return l
end

--- Si a una pantalla acostada del Hub le llegaron las zonas sin el menú (Juan, 4-dic-2026: «el botón de settings no
--- funciona»: un Worker viejo tiraba TODAS las zonas de la Lectura por una sola con otra forma), se le ponen las del menú:
--- todas las pantallas acostadas del Hub lo tienen a la izquierda. Si ya trae alguna del menú, se deja como llegó.
function Comun.conMenu(zonas, w, h)
    local menu = {}
    for _, id in ipairs(Comun.MENU) do menu[id] = true end
    for _, z in ipairs(zonas or {}) do if menu[z.id] then return zonas end end
    local l = {}
    for _, z in ipairs(Comun.zonasMenu(w, h)) do l[#l + 1] = z end
    for _, z in ipairs(zonas or {}) do l[#l + 1] = z end
    return l
end

-- ── Un solo menú (Juan, 5-dic-2026: «al presionar Enfoque se cambia el menú, se ponen otras opciones, iconos
-- diferentes»; «no me deja hacer tap en … Ajustes») ──
-- Libros, Enfoque y Ajustes son del Kindle, pero su menú de la izquierda es el MISMO que dibuja el Hub: la tira que el
-- Hub dibuja con esa opción marcada (vista «menu», kpMenuTira_ de apps-script/kindlepantalla.js), guardada aquí. Mientras
-- no llega, el Kindle lo dibuja con la misma medida y los mismos grises. Y en todas las pantallas, un toque en la franja
-- del menú va a la opción de ese renglón por esta misma cuenta (Comun.zonasMenu), lleguen como lleguen las zonas.
Comun.TIRAS = { libros = true, enfoque = true, ajustes = true }
function Comun.archivoTira(sel) return Comun.ruta("menu-" .. sel .. ".png") end
function Comun.olvidarTiras() for sel in pairs(Comun.TIRAS) do os.remove(Comun.archivoTira(sel)) end end

--- El renglón del menú (una zona de Comun.zonasMenu) bajo el punto (x, y) de una imagen acostada de w × h, o nil si el
--- punto no está en la franja del menú. Arriba del primero cuenta el primero; abajo del último, el último.
function Comun.menuEn(w, h, x, y)
    local zonas = Comun.zonasMenu(w, h)
    local z1 = zonas[1]
    if not z1 or x < 0 or x >= z1.x + z1.w then return nil end
    for i, z in ipairs(zonas) do
        if y < z.y + z.h or i == #zonas then return z end
    end
end

-- ── Diagnóstico para el Hub (Juan, 5-dic-2026): lo que no se puede ver sin el Kindle en la mano. Va en X-Kindle-Diag
-- (Red.cabecerasWorker) y el Hub lo guarda junto a la versión de ese Kindle (robot kindle_versiones). Nada personal: el
-- resultado de la última búsqueda de actualización, cómo vio la red tablero.sh y los últimos toques (pantalla:zona@x,y).
Comun.toques = {}
local function diagLimpio(t, max)
    t = tostring(t or ""):lower():gsub("á", "a"):gsub("é", "e"):gsub("í", "i"):gsub("ó", "o"):gsub("ú", "u"):gsub("ñ", "n")
    return (t:gsub("[^a-z0-9 =:,@%._%-]", ""):sub(1, max))
end
function Comun.anotarToque(vista, id, x, y)
    local t = Comun.toques
    t[#t + 1] = diagLimpio(vista, 12) .. ":" .. diagLimpio(id or "-", 12) .. "@" .. math.floor(tonumber(x) or 0) .. "," .. math.floor(tonumber(y) or 0)
    while #t > 6 do table.remove(t, 1) end
end
-- Las fotos de la Lectura (Juan, 4-dic-2026: «la lectura no está actualizando las imágenes»): cuántas llegaron, cuántas
-- no y el último código del Worker (o «red» si no hubo respuesta).
Comun.fotos = { si = 0, no = 0, ultimo = "-" }
function Comun.anotarFoto(ok, meta)
    local f = Comun.fotos
    if ok then f.si = f.si + 1 else f.no = f.no + 1; f.ultimo = diagLimpio(meta and meta.codigo or "red", 6) end
end
function Comun.diag()
    local ota = (Comun.leerArchivo(Comun.EXT .. "/cache/ota/resultado") or ""):match("^[^\n]*") or ""
    local red = (Comun.leerArchivo(Comun.EXT .. "/cache/ota/red.txt") or ""):match("^[^\n]*") or ""
    local f = Comun.fotos
    return ("ota=" .. diagLimpio(ota, 90) .. ";red=" .. diagLimpio(red, 70) .. ";f=" .. f.si .. ":" .. f.no .. ":" .. f.ultimo
        .. ";t=" .. table.concat(Comun.toques, " ")):sub(1, 300)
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
-- Lo que dice la nota mientras va la orden (la tarjeta tocada se queda marcada). Se dice con Comun.casaDice (en el idioma
-- del Kindle).
Comun.CASA_DICE = { e = "Prendiendo…", a = "Apagando…", m = "Cambiando…", s = "Cambiando…", r = "Poniendo la música…", z = "Pausando…", x = "Parando la música en toda la casa…" }
for k = 0, 7 do Comun.CASA_DICE["c" .. k] = "Cambiando el color…" end
--- Lo que dice la nota para la letra de Casa, en el idioma del Kindle (nil si no hay).
function Comun.casaDice(letra)
    local t = Comun.CASA_DICE[letra]
    return t and require("tablero_idioma").t(t) or nil
end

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

--- El nombre de una opción del menú: el del perfil (el Hub) o, sin él, el de siempre.
function Comun.nombre(id)
    local e = lasEtiquetas()
    if e and e[id] then return e[id] end   -- el del Hub ya viene en el idioma del Kindle
    if Comun.NOMBRES[id] then return require("tablero_idioma").t(Comun.NOMBRES[id]) end
    return (tostring(id or ""):gsub("^%l", string.upper))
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

-- ── El cargador: Comun.enchufado() es la ÚNICA que pregunta por él (un check de .github/kindle-koreader.js prohíbe
-- isCharging/isCharged fuera de aquí) ──
-- Juan, 2-dic-2026: «aunque esté conectado… automáticamente se bloquea la pantalla». Con el cable puesto y la batería
-- llena (98-100 %) el Kindle deja de cargar: isCharging() da 0 y powerd manda «notCharging» (libkoreader-input pasa los
-- eventos charging/notCharging de com.lab126.powerd como Charging/NotCharging), y el tablero se dormía con Reposo.
-- «Enchufado» = cargando, o con la batería llena y el cable todavía puesto.
Comun.LLENA = 95                -- «notCharging» con esta batería o más (y sin nada del núcleo que diga otra cosa): terminó de cargar
Comun.BAJA_DESENCHUFADO = 3     -- sin señal del cable: si la batería baja esto desde la más alta vista enchufado, se desenchufó
Comun.FUENTES = "/sys/class/power_supply"
Comun.CABLE_FRESCO = 10 * 60    -- lo guardado en cargador.txt vale si tiene menos de esto (KOReader que se reinicia, la OTA)
local cable = nil               -- nil = no se sabe; { max = batería más alta vista enchufado } = enchufado; false = desenchufado
local cable_leido, cable_guardado = false, nil   -- cable_guardado = { texto, hora } de lo último escrito en cargador.txt

local function primeraLinea(ruta)
    local f = io.open(ruta, "rb")
    if not f then return nil end
    local t = f:read("*l")
    f:close()
    return t and (t:gsub("%s+$", "")) or nil
end

--- Lo que dice el núcleo del cable: "si" (un cargador USB o de pared «online», o una batería en Charging, Full o
--- Not charging), "no" (una batería en Discharging y ningún cargador «online») o nil (este Kindle no lo dice).
--- PROBAR EN EL KINDLE: qué hay en /sys/class/power_supply de este modelo y qué dice con el cable puesto y lleno
--- (el Paperwhite 2 tiene max77696-battery/status, el mismo batt_status_file que lee KOReader).
function Comun.senalCable()
    local okl, lfs = pcall(require, "libs/libkoreader-lfs")
    if not okl or type(lfs) ~= "table" or lfs.attributes(Comun.FUENTES, "mode") ~= "directory" then return nil end
    local dice = nil
    -- lfs.dir devuelve el iterador y la carpeta: el iterador sin la carpeta tumba KOReader (Juan, 9-dic-2026).
    local okd, iter, carpeta = pcall(lfs.dir, Comun.FUENTES)
    if not okd then return nil end
    for n in iter, carpeta do
        if n ~= "." and n ~= ".." then
            local d = Comun.FUENTES .. "/" .. n
            local tipo, estado = primeraLinea(d .. "/type") or "", primeraLinea(d .. "/status")
            if (tipo:match("^USB") or tipo == "Mains") and primeraLinea(d .. "/online") == "1" then return "si" end
            if estado == "Charging" or estado == "Full" or estado == "Not charging" then return "si" end
            if estado == "Discharging" then dice = "no" end
        end
    end
    return dice
end

local function powerd()
    local ok, pd = pcall(function() return require("device").powerd end)
    return ok and pd or nil
end
local function capacidad(pd)
    local ok, v = pcall(function() return pd:getCapacity() end)
    return ok and tonumber(v) or nil
end
local function dicePowerd(pd, f)
    local ok, v = pcall(function() return pd[f] and pd[f](pd) end)
    return ok and v and true or false
end

-- cargador.txt: «1 <máx>» o «0», para que un KOReader que se reinicia enchufado y lleno (la OTA) no se duerma.
local function leerCable()
    if cable_leido then return end
    cable_leido = true
    local okr, ruta = pcall(Comun.ruta, "cargador.txt")
    if not okr then return end
    local lfs = require("libs/libkoreader-lfs")
    local t = lfs.attributes(ruta, "modification")
    if not t or os.time() - t >= Comun.CABLE_FRESCO then return end
    local txt = primeraLinea(ruta) or ""
    if txt == "0" then cable = false
    elseif txt:match("^1") then cable = { max = tonumber(txt:match("^1 (%d+)")) } end
end
local function guardarCable()
    local txt = type(cable) == "table" and ("1" .. (cable.max and (" " .. math.floor(cable.max)) or "")) or (cable == false and "0" or nil)
    if not txt then return end
    -- Enchufado se reescribe cada 5 min (así sigue fresco); lo demás, solo si cambió.
    if cable_guardado and cable_guardado.texto == txt and (txt == "0" or os.time() - cable_guardado.hora < 5 * 60) then return end
    pcall(function() Comun.guardarArchivo(Comun.ruta("cargador.txt"), txt .. "\n") end)
    cable_guardado = { texto = txt, hora = os.time() }
end
local function marcar(si, cap)
    if si then
        if type(cable) ~= "table" then cable = { max = cap }
        elseif cap and (not cable.max or cap > cable.max) then cable.max = cap end
    else
        cable = false
    end
    guardarCable()
    return si
end

--- ¿El cargador está puesto? Cargando (isCharging), lleno (isCharged), lo que dice el núcleo (Comun.senalCable) o, si
--- nada lo dice, lo último que se supo (Charging, o NotCharging lleno) mientras la batería no baje BAJA_DESENCHUFADO.
function Comun.enchufado()
    local pd = powerd()
    if not pd then return false end
    leerCable()
    local cap = capacidad(pd)
    if dicePowerd(pd, "isCharging") or dicePowerd(pd, "isCharged") or Comun.senalCable() == "si" then return marcar(true, cap) end
    if type(cable) == "table" then
        if cap and cable.max and cap <= cable.max - Comun.BAJA_DESENCHUFADO then return marcar(false) end
        return marcar(true, cap)
    end
    return false
end

--- Los eventos de KOReader: Charging (si = true) y NotCharging (si = false). NotCharging llega al desenchufar y también
--- al terminar de cargar con el cable puesto: se decide con el núcleo y, si no dice nada, con la batería (LLENA o más:
--- sigue enchufado y la regla de BAJA_DESENCHUFADO lo suelta si de verdad se desenchufó). Devuelve Comun.enchufado().
--- PROBAR EN EL KINDLE: que «notCharging» llegue al llenarse con el cable puesto y al desenchufar.
function Comun.alCargador(si)
    local pd = powerd()
    leerCable()
    local cap = pd and capacidad(pd)
    if si then cable = nil; return marcar(true, cap) end
    local s = Comun.senalCable()
    if s == "si" then return marcar(true, cap) end
    if s == nil and cap and cap >= Comun.LLENA then return marcar(true, cap) end
    marcar(false)
    return pd ~= nil and dicePowerd(pd, "isCharging")
end

--- Para las pruebas: olvidar lo que se supo del cable.
function Comun.olvidarCable() cable, cable_leido, cable_guardado = nil, false, nil end

-- «No dormirse» mientras está enchufado, como tablero.sh y el complemento KeepAlive de KOReader en el Kindle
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

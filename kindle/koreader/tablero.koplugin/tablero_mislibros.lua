--[[
Tablero · Mis libros desde Drive (Spacio AM, Juan 2-dic-2026, #1170 T7: «Libros de su elección»).
En un Kindle de FAMILIA (el menú de su perfil no trae «marca»: Comun.marca() == ""), los libros que su dueña sube a su
carpeta de Drive «Mis libros» llegan solos a documents/Mis libros, y Libros los muestra como a todos los demás.
· La lista: Worker GET /libros/mios (la llave solo en X-Kindle-Llave) → { ok, carpeta, libros: [{ id, n, b }] }: solo ids,
  nombres limpios (.epub, .pdf o .mobi) y tamaños; el Hub lee SOLO la carpeta de esta llave (apps-script/kindlemislibros.js).
  Se pregunta al abrir el tablero o Libros y cada LISTA_CADA; tras una falla, a los REINTENTO.
· Cada libro nuevo se baja por partes (GET /libros/mio/<id> con X-Libro-Desde: el Kindle solo manda el id; la dirección la
  arma el Hub: decisión 002) a «.<id>.bajando» (oculto: Libros no lo lista) y se sigue donde quedó si algo se corta. Al
  completarse se revisa por dentro (EPUB = zip, PDF = %PDF, MOBI = BOOKMOBI) y toma su nombre; si ya hay uno igual,
  «Nombre (2).epub».
· En segundo plano y sin trabar nada: una bajada a la vez en el proceso hijo de tablero_red.lua, solo con wifi y con
  cargador o batería suficiente (como la Lectura sin internet), y cede ante cualquier toque (espera CALMA segundos sin
  toques; lo que se abre corta la bajada y se retoma después).
· Reintentos: una parte que falla se pide otra vez; tras FALLOS fallas seguidas ese libro espera a la próxima lista. Uno
  que el Hub dice que no está (404), no es un libro (415) o es muy grande (413) no se pide más mientras no cambie.
· Nunca se repite: lo bajado queda anotado por id en mis-libros.json (aunque ella lo borre del Kindle, no vuelve). Lo que
  ella borra de su carpeta de Drive NO se borra del Kindle (este archivo nunca borra un libro terminado).
· Libros dice «Bajando 2 de 5» mientras hay libros en camino (MisLibros.texto) y se arma otra vez cuando llega uno.
Lo marcado «-- PROBAR EN EL KINDLE» no se pudo confirmar leyendo el código de KOReader.
--]]

local Comun = require("tablero_comun")
local Red = require("tablero_red")

local MisLibros = {}
MisLibros.CARPETA = "Mis libros"       -- dentro de documents
MisLibros.LISTA_CADA = 30 * 60         -- cada cuánto se pregunta la lista
MisLibros.REINTENTO = 10 * 60          -- tras una falla de la lista, cuánto esperar
MisLibros.PRIMERA = 20                 -- segundos después de abrir el tablero o Libros antes de empezar
MisLibros.CALMA = 8                    -- segundos sin toques antes de seguir bajando
MisLibros.PAUSA = 2                    -- segundos entre una parte y la siguiente (el Hub atiende 60 pedidos por minuto)
MisLibros.VIGILA = 60                  -- si una bajada se cortó (se abrió otra cosa), se retoma a los tantos segundos
MisLibros.SIN_RED = 60                 -- sin wifi o sin respuesta: cada cuánto se mira otra vez
MisLibros.SIN_ENERGIA = 300            -- sin cargador y con poca batería: cada cuánto se mira otra vez
MisLibros.FALLOS = 3                   -- fallas seguidas de un libro antes de dejarlo para la próxima lista
MisLibros.MAX = 60 * 1024 * 1024       -- el libro más grande (KML_MAX_BYTES_ del Hub)
MisLibros.PARTE = 2 * 1024 * 1024      -- la parte más grande (KML_PARTE_ del Hub)
MisLibros.MAX_LIBROS = 200
local TIPOS = { epub = true, pdf = true, mobi = true }

local memo = nil
local function rutaEstado() return Comun.ruta("mis-libros.json") end
local function lfs() return require("libs/libkoreader-lfs") end
local function tamano(r) local ok, n = pcall(function() return lfs().attributes(r, "size") end); return ok and tonumber(n) or nil end
local function existe(r) local f = r and io.open(r, "rb"); if f then f:close(); return true end; return false end

function MisLibros.carpeta() return Comun.CARPETA_LIBROS .. "/" .. MisLibros.CARPETA end

--- Lo que el Kindle sabe: { lista, bajados = { id → { n, b, t } }, revisado, fallo, fallas = { id → n }, saltar = { id → true },
--- no = { id → bytes } }. JSON en la caché del complemento (nunca se ejecuta).
function MisLibros.estado()
    if memo then return memo end
    local ok, o = pcall(function() return require("json").decode(Comun.leerArchivo(rutaEstado()) or "") end)
    if not ok or type(o) ~= "table" then o = {} end
    for _, k in ipairs({ "lista", "bajados", "fallas", "saltar", "no" }) do if type(o[k]) ~= "table" then o[k] = {} end end
    o.revisado, o.fallo = tonumber(o.revisado) or 0, tonumber(o.fallo) or 0
    memo = o
    return o
end
function MisLibros.guardar()
    local ok, t = pcall(require("json").encode, MisLibros.estado())
    if ok and t then Comun.guardarArchivo(rutaEstado(), t) end
end
function MisLibros.olvidar() memo, MisLibros.ronda, MisLibros.en_curso = nil, nil, nil end   -- para las pruebas

--- Solo un Kindle de familia (el del principal trae la marca Spacio; sin menú del Hub, tampoco).
function MisLibros.activo() return Comun.marca() == "" end

--- Un nombre que se puede poner en documents: una línea, sin carpetas ni caracteres raros, sin punto al inicio, .epub,
--- .pdf o .mobi y de hasta 120 bytes. nil si no sirve.
function MisLibros.nombreOk(n)
    n = tostring(n or "")
    if #n < 6 or #n > 120 or n:find("[%c/\\:%*%?\"<>|]") or n:sub(1, 1) == "." or n:find("..", 1, true) then return nil end
    local ext = n:match("%.(%a+)$")
    if not ext or not TIPOS[ext] then return nil end
    return n
end
--- La respuesta de /libros/mios → la lista limpia (vacía si todavía no hay carpeta) o nil si no se entendió.
function MisLibros.leerLista(texto)
    local ok, j = pcall(function() return require("json").decode(tostring(texto or "")) end)
    if not ok or type(j) ~= "table" or j.ok ~= true then return nil end
    local l, vistos = {}, {}
    for _, x in ipairs(type(j.libros) == "table" and j.libros or {}) do
        if #l >= MisLibros.MAX_LIBROS then break end
        local id, n, b = type(x) == "table" and tostring(x.id or "") or "", type(x) == "table" and MisLibros.nombreOk(x.n), type(x) == "table" and tonumber(x.b)
        if id:match("^[%w_%-]+$") and #id >= 20 and #id <= 80 and n and b and b > 0 and b <= MisLibros.MAX and b == math.floor(b) and not vistos[id] then
            vistos[id] = true
            l[#l + 1] = { id = id, n = n, b = b }
        end
    end
    return l
end
--- Los libros de la lista que faltan: ni bajados, ni dejados para la próxima lista, ni rechazados por el Hub (con ese tamaño).
function MisLibros.pendientes(e)
    e = e or MisLibros.estado()
    local l = {}
    for _, x in ipairs(e.lista) do
        if not e.bajados[x.id] and not e.saltar[x.id] and e.no[x.id] ~= x.b then l[#l + 1] = x end
    end
    return l
end
--- «Bajando 2 de 5» mientras hay libros en camino; nil si no.
function MisLibros.texto()
    local r = MisLibros.ronda
    if not r or r.hechos >= r.total then return nil end
    local Idioma = require("tablero_idioma")
    return Idioma.t("Bajando {n} de {total}", { n = r.hechos + 1, total = r.total })
end

-- ── En segundo plano ──

local function avisar(que)
    local h = MisLibros.host
    if h and h.vivo and h.alMisLibros then pcall(h.alMisLibros, h, que) end
end
function MisLibros.luego(seg)
    local UIManager = require("ui/uimanager")
    MisLibros.tarea = MisLibros.tarea or function() MisLibros.paso() end
    UIManager:unschedule(MisLibros.tarea)
    UIManager:scheduleIn(math.max(0, seg), MisLibros.tarea)
end
function MisLibros.parar()
    if MisLibros.tarea then require("ui/uimanager"):unschedule(MisLibros.tarea) end
end
--- Desde el tablero (al abrir y en cada vuelta) y al abrir Libros: si toca preguntar la lista o falta bajar algo, empieza
--- en un rato. host = la pantalla de ahora (Pantalla o Libros: vivo, toque_t, alMisLibros y, si tiene, lanzar).
function MisLibros.quizas(host)
    if not MisLibros.activo() or not Comun.config() then return false end
    MisLibros.host = host
    if MisLibros.en_curso and os.time() - MisLibros.en_curso < MisLibros.VIGILA then return true end   -- ya hay una bajada en camino
    local e, ahora = MisLibros.estado(), os.time()
    local toca = ahora - e.revisado >= MisLibros.LISTA_CADA and ahora - e.fallo >= MisLibros.REINTENTO
    if toca or #MisLibros.pendientes(e) > 0 then MisLibros.luego(MisLibros.PRIMERA); return true end
    return false
end
--- Lanza un pedido por la pantalla de ahora (Pantalla:lanzar sabe ceder ante lo que se abre) o directo.
local function lanzar(o)
    local h = MisLibros.host
    local listo = o.alListo
    o.alListo = function(ok, meta) MisLibros.en_curso = nil; listo(ok, meta) end
    local lanzado
    if h and h.lanzar then lanzado = h:lanzar("libros", o) else lanzado = Red.bajar(o) end
    MisLibros.en_curso = lanzado and os.time() or nil
    MisLibros.luego(lanzado and MisLibros.VIGILA or 3)
    return lanzado
end

--- Un paso: la lista si está vieja; si no, la próxima parte del próximo libro que falta.
function MisLibros.paso()
    local h = MisLibros.host
    if not (h and h.vivo) or not Comun.config() or not MisLibros.activo() then return end
    local G = require("tablero_guardada")
    if not G.hayRed() then return MisLibros.luego(MisLibros.SIN_RED) end
    if not G.energia() then return MisLibros.luego(MisLibros.SIN_ENERGIA) end
    if Red.pid then return MisLibros.luego(3) end
    local espera = MisLibros.CALMA - (os.time() - (h.toque_t or 0))
    if espera > 0 then return MisLibros.luego(espera) end   -- cede: alguien tocó hace poco
    local e, ahora = MisLibros.estado(), os.time()
    if ahora - e.revisado >= MisLibros.LISTA_CADA and ahora - e.fallo >= MisLibros.REINTENTO then return MisLibros.pedirLista() end
    local it = MisLibros.pendientes(e)[1]
    if not it then
        if MisLibros.ronda then
            local antes = MisLibros.texto()
            MisLibros.ronda = nil
            if antes then avisar("ronda") end
        end
        return
    end
    return MisLibros.bajarParte(it)
end

function MisLibros.pedirLista()
    local cfg = Comun.config()
    local destino = Comun.ruta("mis-libros-lista.json")
    lanzar{
        url = cfg.puente .. "libros/mios",
        cabeceras = Red.cabecerasWorker(cfg),
        destino = destino,
        tipo = "json",
        alListo = function(ok, meta)
            local e = MisLibros.estado()
            local l = ok and MisLibros.leerLista(Comun.leerArchivo(destino)) or nil
            os.remove(destino)
            if not l then
                e.fallo = os.time(); MisLibros.guardar()
                return MisLibros.luego(tonumber(meta and meta.codigo) and MisLibros.REINTENTO or MisLibros.SIN_RED)
            end
            e.lista, e.revisado, e.fallo, e.fallas, e.saltar = l, os.time(), 0, {}, {}
            MisLibros.guardar()
            local faltan, antes = #MisLibros.pendientes(e), MisLibros.texto()
            local r = MisLibros.ronda
            if faltan > 0 then MisLibros.ronda = { total = (r and r.hechos or 0) + faltan, hechos = r and r.hechos or 0 }
            else MisLibros.ronda = nil end
            if MisLibros.texto() ~= antes then avisar("ronda") end   -- solo si cambió lo que dice Libros (cada repintada es un parpadeo)
            MisLibros.luego(MisLibros.PAUSA)
        end,
    }
end

--- Suma la parte bajada al final del libro a medias (que tiene que medir justo «desde»). true si quedó bien.
local function anexar(tmp, parte, desde)
    if (tamano(tmp) or 0) ~= desde then return false end
    local datos = Comun.leerArchivo(parte)
    if not datos or #datos == 0 then return false end
    local f = io.open(tmp, "ab")
    if not f then return false end
    local ok = f:write(datos)
    f:close()
    return ok ~= nil and tamano(tmp) == desde + #datos
end
--- ¿El archivo es de su tipo por dentro? EPUB = zip («PK\3\4»), PDF = «%PDF» en el primer KB, MOBI = «BOOKMOBI» en el byte 60.
function MisLibros.formatoOk(ruta, nombre)
    local ext = tostring(nombre or ""):match("%.(%a+)$")
    local f = io.open(ruta, "rb")
    if not f then return false end
    local c = f:read(1024) or ""
    f:close()
    if ext == "epub" then return c:sub(1, 4) == "PK\3\4" end
    if ext == "pdf" then return c:find("%PDF", 1, true) ~= nil end
    if ext == "mobi" then return c:sub(61, 68) == "BOOKMOBI" end
    return false
end
--- Una ruta libre en la carpeta para ese nombre: «Nombre.epub» o «Nombre (2).epub»…
function MisLibros.rutaLibre(dir, nombre)
    local base, ext = nombre:match("^(.*)(%.%a+)$")
    local r = dir .. "/" .. nombre
    local i = 2
    while existe(r) and i < 100 do r = dir .. "/" .. base .. " (" .. i .. ")" .. ext; i = i + 1 end
    return r
end

local function libroListo(it, tmp)
    local e = MisLibros.estado()
    if not MisLibros.formatoOk(tmp, it.n) then
        os.remove(tmp)
        e.no[it.id] = it.b
        MisLibros.guardar()
        return MisLibros.luego(MisLibros.PAUSA)
    end
    local final = MisLibros.rutaLibre(MisLibros.carpeta(), it.n)
    if not os.rename(tmp, final) then
        e.fallas[it.id] = (e.fallas[it.id] or 0) + 1
        if e.fallas[it.id] >= MisLibros.FALLOS then e.saltar[it.id] = true end
        MisLibros.guardar()
        return MisLibros.luego(MisLibros.SIN_RED)
    end
    e.bajados[it.id] = { n = final:match("[^/]*$"), b = it.b, t = os.time() }
    e.fallas[it.id] = nil
    MisLibros.guardar()
    if MisLibros.ronda then MisLibros.ronda.hechos = MisLibros.ronda.hechos + 1 end
    avisar("libro")
    MisLibros.luego(MisLibros.PAUSA)
end

--- La próxima parte de ese libro (desde lo que ya tiene el archivo a medias).
function MisLibros.bajarParte(it)
    local cfg = Comun.config()
    local dir = MisLibros.carpeta()
    if lfs().attributes(dir, "mode") ~= "directory" then lfs().mkdir(dir) end
    local tmp = dir .. "/." .. it.id .. ".bajando"
    local tiene = tamano(tmp) or 0
    if tiene > it.b then os.remove(tmp); tiene = 0 end   -- el libro cambió en su carpeta: se empieza otra vez
    if tiene == it.b then return libroListo(it, tmp) end
    local destino = Comun.ruta("mis-libros.parte")
    lanzar{
        url = cfg.puente .. "libros/mio/" .. it.id,
        cabeceras = Red.cabecerasWorker(cfg, { ["X-Libro-Desde"] = tostring(tiene) }),
        destino = destino,
        tipo = "libro",
        valido = function(r) return (tamano(r) or 0) > 0 end,
        alListo = function(ok, meta)
            local e = MisLibros.estado()
            local codigo = meta and meta.codigo
            local n = tamano(destino) or 0
            local esperado = math.min(MisLibros.PARTE, it.b - tiene)
            if ok and tonumber(meta.libro_desde) == tiene and tonumber(meta.libro_total) == it.b and n > 0 and n <= esperado and anexar(tmp, destino, tiene) then
                os.remove(destino)
                if e.fallas[it.id] then e.fallas[it.id] = nil; MisLibros.guardar() end
                if tiene + n >= it.b then return libroListo(it, tmp) end
                return MisLibros.luego(MisLibros.PAUSA)
            end
            os.remove(destino)
            if not tonumber(codigo) then return MisLibros.luego(MisLibros.SIN_RED) end   -- sin red: se sigue donde quedó
            if codigo == "404" or codigo == "413" or codigo == "415" then
                os.remove(tmp)
                e.no[it.id] = it.b
                if MisLibros.ronda then MisLibros.ronda.total = math.max(MisLibros.ronda.hechos, MisLibros.ronda.total - 1); avisar("ronda") end
            else
                e.fallas[it.id] = (e.fallas[it.id] or 0) + 1
                if e.fallas[it.id] >= MisLibros.FALLOS then e.saltar[it.id] = true end
            end
            MisLibros.guardar()
            MisLibros.luego(MisLibros.PAUSA)
        end,
    }
end

return MisLibros

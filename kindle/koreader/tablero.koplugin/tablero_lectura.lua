--[[
Tablero Spacio · la Lectura de la semana en el Kindle (Spacio AM, Ronda 7, Juan 29-nov-2026).
Juan: «al hacer clic en un tag, que nos muestre específicamente ese tema, como la lectura ahí mismo» y «cuando pongo a
abrir el archivo no me permite abrirlo» (Amazon convertía el .html del correo a un .azw3 que KOReader no abre).
· En el tablero: la pantalla Lectura la dibuja el Hub (kindlemenu.js). Tocar un tema («t2»), una página («t2p1») o
  «‹ Temas» solo vuelve a pedir la pantalla con X-Kindle-Lectura (no manda nada a ningún lado). El tema y la página se
  recuerdan mientras el tablero está abierto (pantalla.lectura_nav); mientras Juan lee un tema, el Arte no lo interrumpe.
· El libro: el Kindle baja la Lectura en EPUB directo del Hub (Worker GET /lectura.epub, la llave solo en el encabezado)
  a documents/«Lectura de la semana · <fecha>.epub», y solo cuando hay una nueva: la pantalla Lectura dice la versión
  (X-Lectura-Version) y, además, se pregunta cada 6 h (X-Lectura-Tengo: si ya la tiene, el Worker contesta 304).
· «Abrir» abre ese EPUB en el lector de KOReader (si hay una más nueva, primero la baja).
· Ronda 8 · Revista (Juan, 30-nov-2026: fotos, «como leer una revista», y «poder leer newsletters anteriores: ir hacia
  atrás y buscar»): el Hub dibuja la página con un hueco por foto y dice dónde (X-Lectura-Fotos: «versión.tema.pieza:x,y,w,h»).
  El Kindle baja cada foto por el Worker (GET /lectura/foto/<versión>/<tema>/<pieza>.jpg, con la llave solo en el
  encabezado; nunca una dirección), la guarda en koreader/cache/tablero-lectura, la recorta al hueco (cubre, centrada),
  la pasa a gris y la pinta encima con tramado. Una a la vez y cediendo ante cualquier toque. Zonas nuevas: e<n> (otra
  edición), t<n>k<m> (una pieza), a<p> (el archivo), qp<m> (otra página de la búsqueda) y «buscar» (el teclado de
  KOReader: lo escrito viaja como q<p>_<palabras>, solo letras y números sin tildes, hasta 40).
· Leer completo (Juan, 30-nov-2026: «al leer completo deberíamos leer, en lugar de un link, el texto de los artículos»):
  la zona t<n>k<m>c<p> pide la página p del artículo entero de esa pieza (el Hub lo guardó al armar la Lectura) y
  «‹ Volver» (t<n>k<m>) regresa a su resumen; como las demás, solo cambia lo que se ve. El EPUB también lo trae entero.
· Ronda 9 · Lectura sin internet (Juan, 30-nov-2026: «que esté todo precargado»): las páginas guardadas se ven al
  instante desde el disco y la Lectura se guarda sola en segundo plano (tablero_guardada.lua). Cada foto deja además sus
  RECORTES (<versión>-<tema>-<pieza>_<ancho>x<alto>.rec, ya en gris y del tamaño del hueco): la segunda vez se pinta sin
  decodificar la foto grande.
· Ronda 10 · Mis temas (Juan, 30-nov-2026: «que el usuario elija sus temas favoritos: todos visibles y se pueden
  seleccionar múltiples»): «Mis temas ›» del índice (zona «mt») abre la pantalla con todos los temas; tocar una tarjeta
  pide la misma pantalla con esa tarjeta cambiada (zona «mt<hex>»: solo cambia lo que se ve, nada se guarda) y «Listo»
  (zona «mg<hex>») manda la selección al Hub (POST /accion {accion = "lectura_temas", z = <hex>}, sin boleto); con
  «Listo: …» vuelve al índice. Estas páginas nunca se guardan para leer sin internet.
Lo marcado «-- PROBAR EN EL KINDLE» no se pudo confirmar leyendo el código de KOReader.
--]]

local Comun = require("tablero_comun")
local Red = require("tablero_red")
local Idioma = require("tablero_idioma")

local Lectura = {}
Lectura.REVISAR_CADA = 6 * 3600   -- cada cuánto se pregunta si hay una Lectura nueva
Lectura.REINTENTO = 15 * 60       -- después de una falla, cuánto esperar para probar otra vez
Lectura.LEYENDO_SEG = 20 * 60     -- con un tema abierto y tocado hace menos de esto, el Arte espera
local BAJANDO = ".lectura-bajando.epub"   -- oculto: Libros no lo lista

local function existe(r)
    local f = r and io.open(r, "rb")
    if f then f:close(); return true end
    return false
end
local function estadoRuta() return Comun.ruta("lectura.estado") end

--- Lo que el Kindle sabe de su Lectura: { version, ruta, revisado, fallo } («nombre=valor» por línea; nunca se ejecuta).
function Lectura.estado()
    local o = {}
    for k, v in tostring(Comun.leerArchivo(estadoRuta()) or ""):gmatch("([%w_]+)=([^\n]*)") do o[k] = v end
    o.revisado, o.fallo = tonumber(o.revisado) or 0, tonumber(o.fallo) or 0
    return o
end
function Lectura.guardar(o)
    local l = {}
    for _, k in ipairs({ "version", "ruta", "revisado", "fallo" }) do
        if o[k] ~= nil and o[k] ~= "" then l[#l + 1] = k .. "=" .. (tostring(o[k]):gsub("\n", " ")) end
    end
    Comun.guardarArchivo(estadoRuta(), table.concat(l, "\n") .. "\n")
end

function Lectura.versionOk(v) return type(v) == "string" and #v == 14 and v:match("^%d+$") ~= nil end
--- «Lectura de la semana · 29-nov-2026.epub» (la fecha que manda el Hub; si no viene bien, la de hoy).
function Lectura.nombre(fecha)
    fecha = tostring(fecha or "")
    if not fecha:match("^%d%d?%-%l%l%l%-%d%d%d%d$") then fecha = os.date("%Y-%m-%d") end
    return "Lectura de la semana · " .. fecha .. ".epub"
end
--- Un EPUB es un zip: empieza con «PK\3\4».
function Lectura.esZip(ruta)
    local f = io.open(ruta, "rb")
    if not f then return false end
    local c = f:read(4)
    f:close()
    return c == "PK\3\4"
end
--- El EPUB que ya está en el Kindle (y su versión), o nil.
function Lectura.archivo()
    local e = Lectura.estado()
    if e.ruta and existe(e.ruta) then return e.ruta, e.version end
    return nil
end

-- ── En el tablero: los temas y sus páginas ──

--- Las zonas de la pantalla Lectura que solo cambian lo que se ve: «temas» (el índice), «buscar» (el teclado), e<n> (el
--- índice de otra edición), [e<n>]t<n>, t<n>p<m> y t<n>k<m> (un tema, su página o la página de una pieza), t<n>k<m>c<p>
--- (la página p del texto completo de la pieza: «Leer completo ›» y «‹ Volver»), a<p> (el archivo), qp<m> (otra página
--- de la búsqueda) y [e<n>]n (todos los temas de la edición: «N temas más ›», 1-dic-2026).
function Lectura.esZona(id)
    id = tostring(id or "")
    if id == "temas" or id == "buscar" or id:match("^a%d%d?%d?$") or id:match("^qp%d%d?%d?$") then return true end
    if Lectura.esMisTemas(id) or Lectura.esListo(id) then return true end   -- Ronda 10: Mis temas y su «Listo»
    local sin_e, n = id:gsub("^e%d%d?%d?", "", 1)
    if n == 1 and sin_e == "" then return true end
    if sin_e == "n" then return true end
    return sin_e:match("^t%d%d?$") ~= nil or sin_e:match("^t%d%d?p%d%d?%d?$") ~= nil or sin_e:match("^t%d%d?k%d%d?$") ~= nil
        or sin_e:match("^t%d%d?k%d%d?c%d%d?%d?$") ~= nil   -- «Leer completo»: el texto completo de la pieza, página c
end
--- Suma X-Kindle-Lectura a los encabezados del pedido de la vista lectura (el tema y la página que se ven).
function Lectura.cabecera(p, vista, extra)
    if vista == "lectura" and p.lectura_nav then extra["X-Kindle-Lectura"] = p.lectura_nav end
    return extra
end
--- Mis temas (Ronda 10): «mt» (los marcados) o «mt<hex>» (otra selección, sin guardar); «mg<hex>» = «Listo».
function Lectura.esMisTemas(id) return tostring(id or ""):match("^mt[0-9a-f]?[0-9a-f]?[0-9a-f]?[0-9a-f]?[0-9a-f]?$") ~= nil end
function Lectura.esListo(id) return tostring(id or ""):match("^mg[0-9a-f][0-9a-f]?[0-9a-f]?[0-9a-f]?[0-9a-f]?$") ~= nil end
function Lectura.tocar(p, z)
    local id = z.id
    p:pulsar(z)
    if id == "buscar" then return Lectura.teclado(p) end
    if Lectura.esListo(id) then   -- «Listo»: guarda los temas marcados en el Hub (por el Worker) y vuelve al índice
        if p.red == "accion" then return p:notar(Idioma.t("Un momento: guardando…")) end
        return p:accion({ accion = "lectura_temas", z = id:sub(3) })
    end
    if id == "temas" then p.lectura_nav = nil
    elseif id:match("^qp%d") then
        if not p.lectura_q then return end
        p.lectura_nav = "q" .. id:sub(3) .. "_" .. p.lectura_q
    else p.lectura_nav = id end
    -- Ronda 9: si la página está guardada en el Kindle se ve ya (sin «Abriendo…»).
    if not require("tablero_guardada").tiene(p.lectura_nav) then p:notar(id == "temas" and Idioma.t("Volviendo al índice…") or Idioma.t("Abriendo…"), "cargando") end
    return p:bajarVista()
end

-- ── Buscar (Ronda 8): el teclado de KOReader; al Hub solo van letras y números ──

local TILDES = { ["\195\129"] = "a", ["\195\161"] = "a", ["\195\137"] = "e", ["\195\169"] = "e", ["\195\141"] = "i", ["\195\173"] = "i",
    ["\195\147"] = "o", ["\195\179"] = "o", ["\195\154"] = "u", ["\195\186"] = "u", ["\195\156"] = "u", ["\195\188"] = "u", ["\195\145"] = "n", ["\195\177"] = "n" }
--- «Reseñas en Málaga» → «resenas_en_malaga»: sin tildes ni mayúsculas, solo a-z y 0-9 unidas con _, hasta 40.
function Lectura.normalizar(t)
    t = tostring(t or ""):gsub("[\195][\128-\191]", function(c) return TILDES[c] or " " end):lower()
    t = t:gsub("[^%w]+", "_"):gsub("^_+", ""):gsub("_+$", "")
    if #t > 40 then t = t:sub(1, 40):gsub("_[^_]*$", ""):gsub("_+$", "") end
    return t
end
function Lectura.irBusqueda(p, texto)
    local q = Lectura.normalizar(texto)
    if q == "" then return p:notar(Idioma.t("Escribe una palabra para buscar.")) end
    p.lectura_q, p.lectura_q_texto = q, tostring(texto or "")
    p.lectura_nav = "q0_" .. q
    p:notar(Idioma.t("Buscando…"), "cargando")
    return p:bajarVista()
end
function Lectura.teclado(p)
    local UIManager = require("ui/uimanager")
    local InputDialog = require("ui/widget/inputdialog")
    local d
    d = InputDialog:new{
        title = Idioma.t("Buscar en todas las ediciones"),
        input = p.lectura_q_texto or "",
        input_hint = Idioma.t("Una palabra: Madrid, precios, sueño…"),
        buttons = { {
            { text = Idioma.t("Cancelar"), id = "close", callback = function() UIManager:close(d) end },
            { text = Idioma.t("Buscar"), is_enter_default = true, callback = function()
                local t = d:getInputText()
                UIManager:close(d)
                Lectura.irBusqueda(p, t)
            end },
        } },
    }
    UIManager:show(d)
    d:onShowKeyboard()
end

-- ── Las fotos (Ronda 8): el hueco lo dibuja el Hub; la foto la baja y la pinta el Kindle ──

local carpeta_fotos
function Lectura.carpetaFotos()
    if carpeta_fotos then return carpeta_fotos end
    local lfs = require("libs/libkoreader-lfs")
    local base = require("datastorage"):getDataDir() .. "/cache"
    if lfs.attributes(base, "mode") ~= "directory" then pcall(lfs.mkdir, base) end
    local d = base .. "/tablero-lectura"
    if lfs.attributes(d, "mode") ~= "directory" then pcall(lfs.mkdir, d) end
    if lfs.attributes(d, "mode") == "directory" then carpeta_fotos = d end
    return d
end
Lectura.FOTOS_MAX = 400   -- fotos y recortes guardados en el Kindle fuera del mapa (las más viejas se borran; tablero_guardada.lua pone el tope en bytes)
--- «20261128060000.0.1:136,102,840,198;…» → { { v, t, p, x, y, w, h, id }, … } (hasta 8; lo mal formado no cuenta).
function Lectura.fotosDe(texto)
    local l = {}
    for v, t, q, x, y, w, h in tostring(texto or ""):gmatch("(%d+)%.(%d+)%.(%d+):(%d+),(%d+),(%d+),(%d+)") do
        if #v == 14 and #t <= 2 and #q <= 2 and #l < 8 and tonumber(w) > 0 and tonumber(h) > 0 then
            l[#l + 1] = { v = v, t = tonumber(t), p = tonumber(q), x = tonumber(x), y = tonumber(y), w = tonumber(w), h = tonumber(h), id = v .. "-" .. t .. "-" .. q }
        end
    end
    return l
end
function Lectura.rutaFoto(f) return Lectura.carpetaFotos() .. "/" .. f.id .. ".img" end
--- El recorte de una foto para un hueco de w × h (Ronda 9): ya en gris y de ese tamaño.
function Lectura.rutaRecorte(id, w, h) return Lectura.carpetaFotos() .. "/" .. id .. "_" .. w .. "x" .. h .. ".rec" end
--- Una imagen del disco (JPEG o PNG) → BlitBuffer, o nil.
function Lectura.abrirImagen(ruta)
    local RenderImage = require("ui/renderimage")
    local ok, bb = pcall(function() return RenderImage:renderImageFile(ruta, false) end)
    if not ok or not bb or not bb.getWidth then return nil end
    return bb
end
--- La foto recortada al hueco (cubre el hueco entero, centrada; un poco hacia arriba en las verticales) y en gris, o nil.
--- No suelta bb (de una foto salen varios recortes).
--- -- PROBAR EN EL KINDLE: RenderImage (turbojpeg/MuPDF) y Mupdf.scaleBlitBuffer con fotos de 3 MB.
function Lectura.recorte(bb, w, h)
    local Blitbuffer = require("ffi/blitbuffer")
    local RenderImage = require("ui/renderimage")
    local iw, ih = bb:getWidth(), bb:getHeight()
    if iw < 2 or ih < 2 then return nil end
    local s = math.max(w / iw, h / ih)
    local sw, sh = math.max(w, math.ceil(iw * s)), math.max(h, math.ceil(ih * s))
    local ok2, esc = pcall(function() return RenderImage:scaleBlitBuffer(bb, sw, sh, false) end)
    if not ok2 or not esc then return nil end
    local out = Blitbuffer.new(w, h, Blitbuffer.TYPE_BB8)
    out:blitFrom(esc, 0, 0, math.floor((sw - w) / 2), math.floor((sh - h) * (sh - h > sw - w and 0.35 or 0.5)), w, h)
    if esc ~= bb then esc:free() end
    return out
end
function Lectura.cortar(ruta, w, h)
    local bb = Lectura.abrirImagen(ruta)
    if not bb then return nil end
    local out = Lectura.recorte(bb, w, h)
    bb:free()
    return out
end
--- Guarda un recorte (JPEG chico si KOReader sabe escribirlo; si no, PNG). -- PROBAR EN EL KINDLE: writeToFile y writePNG.
function Lectura.guardarRecorte(bb, ruta)
    local tmp = ruta .. ".nuevo"
    local ok = pcall(function()
        if bb.writeToFile then bb:writeToFile(tmp, "jpg", 85) else bb:writePNG(tmp) end
    end)
    local f = ok and io.open(tmp, "rb")
    local cabeza = f and f:read(8) or ""
    if f then f:close() end
    if cabeza:sub(1, 3) == "\255\216\255" or cabeza == "\137PNG\r\n\26\n" then return os.rename(tmp, ruta) and true or false end   -- JPEG o PNG (una miniatura pesa poco)
    os.remove(tmp)
    return false
end
--- Deja los recortes de una foto recién bajada para los huecos ya conocidos ({ {w, h}, … }). Corre en el proceso hijo de
--- la bajada (tablero_guardada.lua): la pantalla no se traba decodificando.
function Lectura.recortes(origen, id, huecos)
    local bb = Lectura.abrirImagen(origen)
    if not bb then return end
    for _, x in ipairs(huecos or {}) do
        local ruta = Lectura.rutaRecorte(id, x[1], x[2])
        if not existe(ruta) then
            local r = Lectura.recorte(bb, x[1], x[2])
            if r then Lectura.guardarRecorte(r, ruta); r:free() end
        end
    end
    bb:free()
end
--- Suelta las fotos pintadas (al cambiar de imagen o cerrar).
function Lectura.soltarFotos(p)
    for _, f in ipairs(p.lectura_fotos or {}) do if f.bb then f.bb:free(); f.bb = nil end end
    p.lectura_fotos = nil
end
local function existeFoto(f) return existe(Lectura.rutaFoto(f)) end
--- La foto de un hueco, lista para pintar: su recorte guardado (al instante) o, si no, la foto recortada ahora (y el
--- recorte queda guardado para la próxima vez).
function Lectura.cargarFoto(p, f)
    local r = p:rectPantalla(f)
    if not r then return false end
    f.r = r
    local rec = Lectura.rutaRecorte(f.id, r.w, r.h)
    local bb = existe(rec) and Lectura.abrirImagen(rec)
    if bb and bb:getWidth() == r.w and bb:getHeight() == r.h then
        local Blitbuffer = require("ffi/blitbuffer")
        f.bb = Blitbuffer.new(r.w, r.h, Blitbuffer.TYPE_BB8)   -- en gris, como los demás
        f.bb:blitFrom(bb, 0, 0, 0, 0, r.w, r.h)
        bb:free()
        return true
    end
    if bb then bb:free(); os.remove(rec) end
    if not existeFoto(f) then return false end
    f.bb = Lectura.cortar(Lectura.rutaFoto(f), r.w, r.h)
    if f.bb then Lectura.guardarRecorte(f.bb, rec) end
    return f.bb ~= nil
end
--- Pone los huecos de la imagen que se ve: las fotos que ya están en el Kindle se pintan ya; las otras, si bajar, se bajan.
function Lectura.ponerFotos(p, texto, bajar)
    Lectura.soltarFotos(p)
    local l = Lectura.fotosDe(texto)
    if #l == 0 then return end
    p.lectura_fotos = l
    local alguna = false
    for _, f in ipairs(l) do if Lectura.cargarFoto(p, f) then alguna = true end end
    if alguna then require("ui/uimanager"):setDirty(p, "ui", nil, true) end   -- con tramado (-- PROBAR EN EL KINDLE)
    if bajar then Lectura.bajarFotos(p, l, 0) end
end
--- Pinta las fotos sobre la imagen (lo llama Pantalla:paintTo).
function Lectura.pintar(p, bb)
    local Screen = require("device").screen
    for _, f in ipairs(p.lectura_fotos or {}) do
        if f.bb and f.r then
            if Screen.sw_dithering and bb.ditherblitFrom then bb:ditherblitFrom(f.bb, f.r.x, f.r.y, 0, 0, f.r.w, f.r.h)
            else bb:blitFrom(f.bb, f.r.x, f.r.y, 0, 0, f.r.w, f.r.h) end
        end
    end
end
--- Borra las fotos más viejas si hay más de FOTOS_MAX. Las de las ediciones del mapa no cuentan: esas las cuida el tope
--- de la Lectura sin internet (tablero_guardada.lua, en bytes).
function Lectura.podarFotos()
    local lfs = require("libs/libkoreader-lfs")
    local d, l, delMapa = Lectura.carpetaFotos(), {}, {}
    local okm, m = pcall(function() return require("tablero_guardada").mapa() end)
    for _, ed in ipairs(okm and m and m.eds or {}) do delMapa[ed.v] = true end
    local ok = pcall(function()
        for n in lfs.dir(d) do
            if (n:match("%.img$") or n:match("%.rec$")) and not delMapa[n:match("^(%d+)%-") or ""] then l[#l + 1] = { n = n, t = lfs.attributes(d .. "/" .. n, "modification") or 0 } end
        end
    end)
    if not ok or #l <= Lectura.FOTOS_MAX then return end
    table.sort(l, function(a, b) return a.t > b.t end)
    for i = Lectura.FOTOS_MAX + 1, #l do os.remove(d .. "/" .. l[i].n) end
end
--- Pinta las fotos de la página que se ve que ya están en el Kindle y aún no se pintaron (las bajó, por ejemplo, lo que
--- se guarda detrás para leer sin internet). id: solo esa foto. Devuelve cuántas pintó.
function Lectura.pintarLasQueYaEstan(p, id)
    local n = 0
    for _, x in ipairs(p.lectura_fotos or {}) do
        if not x.bb and not x.no_carga and (not id or x.id == id) and existeFoto(x) then
            if Lectura.cargarFoto(p, x) then
                n = n + 1
                require("ui/uimanager"):setDirty(p, "ui", x.r, true)   -- con tramado
            else x.no_carga = true end   -- no se pudo abrir o recortar: no se reintenta en esta página
        end
    end
    return n
end
--- Baja, una a la vez, las fotos que faltan de esta imagen. Antes pinta las que ya llegaron por otro lado. Si la red está
--- bajando lo que se guarda detrás (p.red «guardar»), la foto que se ve va primero y lo corta (se retoma solo, Guardada.VIGILA;
--- Juan, 4-dic-2026: «la Lectura no está actualizando las imágenes»: antes esperaba 60 s a que se desocupara y se rendía).
--- Con la red en otra cosa (una pantalla, un botón) espera; si Juan toca algo, se corta (la página nueva trae sus propios
--- huecos). Una foto que no llegó no se reintenta en esta misma página.
function Lectura.bajarFotos(p, l, n)
    if not p.vivo or p.lectura_fotos ~= l or p.vista ~= "lectura" then return end
    Lectura.pintarLasQueYaEstan(p)
    local f
    for _, x in ipairs(l) do if not x.bb and not x.fallo and not existeFoto(x) then f = x; break end end
    if not f then return end
    local cfg = Comun.config()
    if not cfg then return end
    local UIManager = require("ui/uimanager")
    if Red.pid and p.red ~= "guardar" then
        if (n or 0) < 90 then UIManager:scheduleIn(2, function() Lectura.bajarFotos(p, l, (n or 0) + 1) end) end
        return
    end
    local destino = Lectura.rutaFoto(f) .. ".bajando"
    local lanzado = p:lanzar("foto", {
        url = cfg.puente .. "lectura/foto/" .. f.v .. "/" .. f.t .. "/" .. f.p .. ".jpg",
        cabeceras = Red.cabecerasWorker(cfg),
        destino = destino,
        tipo = "imagen",
        alListo = function(ok, meta)
            Comun.anotarFoto(ok, meta)   -- para el diagnóstico del Hub (X-Kindle-Diag)
            if ok and os.rename(destino, Lectura.rutaFoto(f)) then
                Lectura.podarFotos()
                if p.lectura_fotos == l and Lectura.cargarFoto(p, f) then UIManager:setDirty(p, "ui", f.r, true) end   -- con tramado
            else
                os.remove(destino)
                f.fallo = true
            end
            UIManager:nextTick(function() Lectura.bajarFotos(p, l, 0) end)
        end,
    })
    if not lanzado then f.fallo = true end
end
--- Juan está leyendo un tema (y lo tocó hace poco): el Arte no lo interrumpe.
function Lectura.leyendo(p)
    return p.vista == "lectura" and p.lectura_nav ~= nil and os.time() - (p.toque_t or 0) < Lectura.LEYENDO_SEG
end

-- ── El EPUB ──

--- Baja la Lectura del Worker si hay una nueva. alTerminar(ruta | nil, motivo). Devuelve false si no se pudo lanzar.
function Lectura.bajar(p, alTerminar)
    local cfg = Comun.config()
    if not cfg then
        if alTerminar then alTerminar(nil, Idioma.t("falta la llave de la pantalla.")) end
        return false
    end
    local e = Lectura.estado()
    local extra = {}
    if Lectura.versionOk(e.version) and existe(e.ruta) then extra["X-Lectura-Tengo"] = e.version end
    local destino = Comun.CARPETA_LIBROS .. "/" .. BAJANDO
    local terminar = function(ruta, motivo) if alTerminar then alTerminar(ruta, motivo) end end
    return p:lanzar("lectura", {
        url = cfg.puente .. "lectura.epub",
        cabeceras = Red.cabecerasWorker(cfg, extra),
        destino = destino,
        tipo = "epub",
        valido = Lectura.esZip,
        alListo = function(ok, meta)
            local e2 = Lectura.estado()
            local codigo = meta and meta.codigo
            if ok and Lectura.versionOk(meta.lectura) then
                local ruta = Comun.CARPETA_LIBROS .. "/" .. Lectura.nombre(meta.lectura_fecha)
                os.remove(ruta)   -- la misma semana armada otra vez: se reemplaza
                if os.rename(destino, ruta) then
                    e2.version, e2.ruta, e2.revisado, e2.fallo = meta.lectura, ruta, os.time(), 0
                    Lectura.guardar(e2)
                    return terminar(ruta)
                end
                os.remove(destino)
                e2.fallo = os.time(); Lectura.guardar(e2)
                return terminar(nil, Idioma.t("no pude guardar el libro en documents."))
            end
            os.remove(destino)
            if codigo == "304" then
                e2.revisado, e2.fallo = os.time(), 0; Lectura.guardar(e2)
                return terminar(existe(e2.ruta) and e2.ruta or nil, Idioma.t("el libro ya no está en documents."))
            end
            if codigo == "204" then
                e2.revisado = os.time(); Lectura.guardar(e2)
                return terminar(nil, Idioma.t("todavía no hay una lista en el Hub (llega el sábado a las 7 de Valencia)."))
            end
            e2.fallo = os.time(); Lectura.guardar(e2)
            return terminar(nil, tonumber(codigo) and Idioma.t("el Hub no respondió, prueba otra vez.") or Idioma.t("no hay internet, prueba otra vez."))
        end,
    })
end

--- En un rato (cuando la red esté libre), baja la Lectura nueva. Lo de Juan (una pantalla, un botón) va primero.
function Lectura.luego(p, n)
    n = n or 0
    local UIManager = require("ui/uimanager")
    UIManager:scheduleIn(n == 0 and 1 or 5, function()
        if not p.vivo then return end
        if Red.pid then
            if n < 12 then Lectura.luego(p, n + 1) end
            return
        end
        Lectura.bajar(p)
    end)
end

--- Llegó la pantalla Lectura: si dice que hay una versión que el Kindle no tiene, se baja sola.
function Lectura.alVer(p, meta)
    Lectura.ponerFotos(p, meta and meta.fotos, true)   -- Ronda 8: las fotos de la página
    local v = meta and meta.lectura
    if not Lectura.versionOk(v) then return end
    p.lectura_version = v
    local e = Lectura.estado()
    if e.version == v and existe(e.ruta) then return end
    Lectura.luego(p)
end

--- Cada tanto (desde la vuelta del tablero): pregunta si hay una Lectura nueva (cada 6 h; tras una falla, a los 15 min).
function Lectura.quizas(p)
    local e, ahora = Lectura.estado(), os.time()
    if ahora - e.revisado < Lectura.REVISAR_CADA or ahora - e.fallo < Lectura.REINTENTO then return false end
    Lectura.luego(p)
    return true
end

--- «Abrir» de la pantalla Lectura: el EPUB en el lector de KOReader (si el Hub dijo que hay una más nueva, primero la baja).
function Lectura.abrir(app)
    local p = app.widget
    if not (p and p.name == "tablero_spacio" and p.lanzar) then p = nil end
    local ruta, version = Lectura.archivo()
    local nueva = p and Lectura.versionOk(p.lectura_version) and p.lectura_version ~= version
    if ruta and not nueva then return app:abrirLibro(ruta) end
    if p and Comun.config() then
        p:notar(Idioma.t("Bajando la Lectura de la semana…"), "cargando")
        local lanzado = Lectura.bajar(p, function(r, motivo)
            if not p.vivo or p.vista ~= "lectura" then return end
            r = r or ruta or Comun.lecturaMasReciente()
            if r then return app:abrirLibro(r) end
            p:notar(Idioma.t("Todavía no llegó la Lectura de la semana a este Kindle: {motivo}", { motivo = motivo or Idioma.t("prueba otra vez.") }), 6)
        end)
        if lanzado then return end
    end
    ruta = ruta or Comun.lecturaMasReciente()
    if ruta then return app:abrirLibro(ruta) end
    local texto = Idioma.t("Todavía no llegó la Lectura de la semana a este Kindle: llega sola el sábado a las 7 de Valencia.")
    if p then return p:notar(texto, 6) end
    local UIManager = require("ui/uimanager")
    local InfoMessage = require("ui/widget/infomessage")
    UIManager:show(InfoMessage:new{ text = texto, timeout = 4 })
end

return Lectura

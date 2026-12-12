--[[
Tablero Spacio · la biblioteca y sus listas (Spacio AM, 29-nov-2026, Ronda 3, diseño «B + C»).
· Los libros: título y autor de CoverBrowser (o del nombre del archivo), cuánto va leído (DocSettings) y un id corto
  sacado de la ruta dentro de documents (la ruta nunca sale del Kindle).
· Las Listas (Kindle): temas que arma Juan desde el ⋮ de una portada, o que sugiere el Hub (marcadas «sugeridas» hasta
  que Juan las edita). Se guardan en settings/tablero-libros.json.
· La autoclasificación: al Hub van solo {id, t (título), a (autor)}; vuelven listas, filas y la colección (Biblio.aplicar).
  Se vuelve a pedir solo si cambia la huella de la biblioteca, o con «Reclasificar».
· Las filas de la pantalla Libros (Biblio.filas): Seguir leyendo, las del Hub, Recién agregados, Lo más leído y cada lista.
· Ronda 6 · Libros A (Juan, 29-nov): el título limpio (Biblio.limpiar: sin «(1)», «(z-lib.org)», «(PDFDrive)», con _ y -
  como espacios y el autor aparte si viene tras un guion; un hash de 12+ hexadecimales es «Sin título»), el buscador
  (Biblio.buscar: título o autor, sin tildes ni mayúsculas, sin red) y la portada elegida por libro (Biblio.portada:
  «respaldo», «original», «oficial» o nil = automática).
· Ronda 7 · Portadas oficiales (Juan, 29-nov): para los libros sin una portada propia buena (PDF, sin imagen o muy chica)
  se busca la oficial por título, autor e ISBN (Biblio.pedidoPortadas: solo esos tres con el id) y la imagen queda en
  disco (koreader/cache/tablero-portadas/<id>.jpg|png); lo hallado y lo no hallado se anota en estado.oficiales por libro
  con la huella de lo buscado, para no volver a buscarlo (lo no hallado, otra vez a los 30 días; si falló la red, al día).
--]]

local Comun = require("tablero_comun")
local Idioma = require("tablero_idioma")

local Biblio = {}
Biblio.MAX_PEDIDO = 400       -- libros por pedido al Hub (kindlelibros.js acepta 400)
Biblio.DIAS_NUEVO = 14        -- «Recién agregado»: llegó hace 14 días o menos y no se ha abierto
Biblio.TERMINADO = 0.99

-- ── Ids y huellas (sin bibliotecas: aritmética simple, menor que 2^31 para el %x de LuaJIT en el Kindle) ──
local function hash(s, base, mult)
    local h = base
    for i = 1, #s do h = (h * mult + s:byte(i)) % 2147483647 end
    return h
end

--- Un id corto y estable para un libro: 12 hexadecimales sacados de su ruta dentro de documents.
function Biblio.id(rel)
    rel = tostring(rel or "")
    return (string.format("%08x", hash(rel, 5381, 33)) .. string.format("%08x", hash(rel, 7, 131))):sub(1, 12)
end

--- La huella de la biblioteca: cambia si entra, sale o cambia de título algún libro.
function Biblio.huella(libros)
    local l = {}
    for _, x in ipairs(libros or {}) do l[#l + 1] = x.id .. "|" .. x.titulo .. "|" .. (x.autor or "") end
    table.sort(l)
    local s = table.concat(l, "\n")
    return string.format("%08x%08x", hash(s, 5381, 33), hash(s, 7, 131)) .. "-" .. #l
end

-- ── Los libros ──

-- ── Títulos limpios, tildes y mayúsculas (UTF-8 a mano: el string de Lua solo conoce ASCII) ──

-- Letras latinas con tilde (U+00C0 a U+00FF, que en UTF-8 empiezan con el byte 195) → sin tilde y en minúscula.
local SIN_TILDE = {}
for b, l in pairs({ [128] = "a", [129] = "a", [130] = "a", [131] = "a", [132] = "a", [133] = "a", [134] = "ae", [135] = "c",
    [136] = "e", [137] = "e", [138] = "e", [139] = "e", [140] = "i", [141] = "i", [142] = "i", [143] = "i", [145] = "n",
    [146] = "o", [147] = "o", [148] = "o", [149] = "o", [150] = "o", [152] = "o", [153] = "u", [154] = "u", [155] = "u",
    [156] = "u", [157] = "y", [159] = "ss" }) do
    SIN_TILDE[string.char(195, b)] = l
    if b >= 128 and b <= 158 and b ~= 159 then SIN_TILDE[string.char(195, b + 32)] = l end   -- la minúscula: 32 más
end
SIN_TILDE[string.char(195, 191)] = "y"

--- Para comparar: minúsculas, sin tildes y la puntuación como espacio («Séneca» → «seneca»).
function Biblio.normalizar(s)
    s = tostring(s or ""):gsub("\195[\128-\191]", function(c) return SIN_TILDE[c] or c end):lower()
    return (s:gsub("[%p%s]+", " "):gsub("^ ", ""):gsub(" $", ""))
end

--- MAYÚSCULAS también para las letras con tilde (las versalitas del autor en la portada de respaldo).
function Biblio.mayusculas(s)
    return (tostring(s or ""):upper():gsub("\195([\160-\190])", function(c)
        if c:byte() == 183 then return nil end   -- ÷ se queda
        return string.char(195, c:byte() - 32)
    end))
end

local function recortar(s) return (tostring(s or ""):gsub("%s+", " "):gsub("^%s+", ""):gsub("%s+$", "")) end

--- La primera letra en mayúscula (también una con tilde).
local function capital(s)
    local c = s:match("^\195[\128-\191]") or s:sub(1, 1)
    return Biblio.mayusculas(c) .. s:sub(#c + 1)
end

--- Lo que se tira de un nombre: «(1)», «(z-lib.org)», «(PDFDrive)», «[libgen.rs]» y parecidos (números o sitios).
local function esBasura(dentro)
    local d = dentro:lower()
    if d:match("^%s*%d+%s*$") then return true end
    for _, p in ipairs({ "z%-lib", "z%-library", "pdfdrive", "libgen", "ebook", "epub%-?libre", "anna.?s archive", "%.com", "%.org", "%.net", "%.rs", "%.is" }) do
        if d:find(p) then return true end
    end
    return false
end

local function esHash(s) return #s >= 12 and s:match("^%x+$") ~= nil end

local function autorValido(a)
    a = recortar(a)
    local n = Biblio.normalizar(a)
    if n == "" or n == "unknown" or n == "unknown author" or n == "desconocido" or n == "autor desconocido" or n == "anonymous" then return "" end
    return a
end

--- Un título limpio para mostrar. «nombre» es el del archivo sin extensión (de_archivo = true) o el de los metadatos.
--- Devuelve título, autor (o "" si no venía) y el hash corto (8) cuando el título era un hash («Sin título · 2ccf7ab2»).
function Biblio.limpiar(nombre, de_archivo)
    local n = tostring(nombre or ""):gsub("[%c]", " ")
    n = n:gsub("%s*([%(%[])([^%(%)%[%]]*)([%)%]])", function(_, dentro) if esBasura(dentro) then return " " end end)
    n = recortar(n)
    if esHash(n:gsub("[%s_%-]", "")) then return Idioma.t("Sin título"), "", n:gsub("[%s_%-]", ""):sub(1, 8):lower() end
    if not de_archivo then return n, "", nil end
    local sin_espacios = not n:find(" ")
    n = recortar(n:gsub("_+", " "))
    local t, a = n:match("^(.-)%s+%-%s+(.+)$")
    -- «cuentos_de_la_selva-horacio_quiroga»: sin espacios, el guion separa el título (de varias palabras) del autor
    if not t and sin_espacios then t, a = n:match("^([^%-]+ [^%-]+)%-(.+)$") end
    if t and a and not a:find("%d") and select(2, a:gsub("%S+", "")) <= 5 then
        n, a = recortar(t), recortar(a:gsub("%-", " "))
    else
        a = ""
    end
    if sin_espacios then n = recortar(n:gsub("%-+", " ")) end
    if n == "" then return Idioma.t("Sin título"), a, nil end
    if not n:find("%u") then n = capital(n) end
    if a ~= "" and not a:find("%u") then a = a:gsub("(%S+)", capital) end
    return n, a, nil
end

--- El nombre debajo de la portada: el título, o «Sin título · 2ccf7ab2».
function Biblio.nombre(x)
    if x.hash then return x.titulo .. " · " .. x.hash end
    return x.titulo
end

--- Un libro con lo que se sabe de él (bi = lo de BookInfoManager, o nil).
function Biblio.libro(ruta, bi, avance, mtime)
    local rel = tostring(ruta):gsub("^" .. Comun.CARPETA_LIBROS:gsub("%p", "%%%0") .. "/?", "")
    local archivo = tostring(ruta):gsub("^.*/", ""):gsub("%.[%w]+$", "")
    local t, a, h = Biblio.limpiar(archivo, true)
    local o = { ruta = ruta, id = Biblio.id(rel), titulo = t, autor = a, hash = h, avance = avance, mtime = mtime or 0, pdf = Comun.extension(ruta) == "pdf" }
    if bi and bi.has_meta and not bi.ignore_meta then
        if bi.title and recortar(bi.title) ~= "" then
            local tm, _, hm = Biblio.limpiar(bi.title, false)
            if tm ~= "" then o.titulo, o.hash = tm, hm end
        end
        if bi.authors and bi.authors ~= "" then
            local l = {}
            for x in tostring(bi.authors):gmatch("[^\n]+") do x = autorValido(x); if x ~= "" then l[#l + 1] = x end end
            if #l > 0 then o.autor = table.concat(l, ", ") end
        end
    end
    if o.hash then o.autor = "" end
    -- Ronda 7: el ISBN de los metadatos, si el libro lo trae (solo para buscar la portada oficial). -- PROBAR EN EL KINDLE
    o.isbn = bi and Biblio.isbn(bi.identifiers) or ""
    return o
end

--- El buscador: los libros cuyo título o autor tienen todas las palabras de «q» (sin tildes ni mayúsculas).
function Biblio.buscar(libros, q)
    local palabras = {}
    for p in Biblio.normalizar(q):gmatch("%S+") do palabras[#palabras + 1] = p end
    local out = {}
    for _, x in ipairs(libros or {}) do
        local h = " " .. Biblio.normalizar(x.titulo .. " " .. (x.autor or "") .. " " .. (x.hash or "")) .. " "
        local todas = true
        for _, p in ipairs(palabras) do if not h:find(p, 1, true) then todas = false; break end end
        if todas then out[#out + 1] = x end
    end
    return out
end

--- Todos los libros: lo último leído primero (como la v1), luego por nombre.
function Biblio.cargar()
    local lfs = require("libs/libkoreader-lfs")
    local hist = Comun.historial()
    local rutas = Comun.ordenar(Comun.listarLibros(), hist)
    local BIM = Comun.bookinfo()
    local libros, por_id, por_ruta = {}, {}, {}
    for _, r in ipairs(rutas) do
        local bi
        if BIM then
            local ok, x = pcall(BIM.getBookInfo, BIM, r, false)
            if ok then bi = x end
        end
        local o = Biblio.libro(r, bi, Comun.avance(r), lfs.attributes(r, "modification"))
        while por_id[o.id] do o.id = Biblio.id(o.id .. r) end   -- dos rutas con el mismo id (casi imposible)
        libros[#libros + 1] = o
        por_id[o.id], por_ruta[r] = o, o
    end
    return { libros = libros, por_id = por_id, por_ruta = por_ruta, historial = hist }
end

--- Lo que va al Hub: solo id, título y autor (nunca la ruta, ni lo leído).
function Biblio.pedido(libros)
    local l = {}
    for i, x in ipairs(libros or {}) do
        if i > Biblio.MAX_PEDIDO then break end
        l[#l + 1] = { id = x.id, t = x.titulo, a = x.autor or "" }
    end
    return require("json").encode({ libros = l })
end

--- La etiqueta blanca de una portada: Terminado, Recién agregado o (en las filas que recomiendan) Por leer.
function Biblio.etiqueta(x, por_leer, ahora)
    if x.avance and x.avance >= Biblio.TERMINADO then return Idioma.t("Terminado") end
    if x.avance then return nil end
    if (x.mtime or 0) > (ahora or os.time()) - Biblio.DIAS_NUEVO * 86400 then return Idioma.t("Recién agregado") end
    if por_leer then return Idioma.t("Por leer") end
    return nil
end

-- ── El archivo de las listas ──

function Biblio.archivo()
    return require("datastorage"):getSettingsDir() .. "/tablero-libros.json"
end

local estado
function Biblio.estado()
    if estado then return estado end
    local t = Comun.leerArchivo(Biblio.archivo())
    local ok, o = pcall(function() return require("json").decode(t) end)
    if not ok or type(o) ~= "table" then o = {} end
    if type(o.listas) ~= "table" then o.listas = {} end
    if type(o.clasif) ~= "table" then o.clasif = {} end
    if type(o.portadas) ~= "table" then o.portadas = {} end
    if type(o.oficiales) ~= "table" then o.oficiales = {} end
    o.sig = tonumber(o.sig) or 1
    estado = o
    return estado
end

function Biblio.olvidar() estado = nil end   -- para volver a leer el archivo (pruebas)

function Biblio.guardar()
    local e = Biblio.estado()
    local ok, t = pcall(require("json").encode, e)
    if ok and t then Comun.guardarArchivo(Biblio.archivo(), t) end
end

local function nombreLimpio(n)
    n = tostring(n or ""):gsub("[%c]", " "):gsub("%s+", " "):gsub("^%s+", ""):gsub("%s+$", "")
    return n:sub(1, 40)
end

function Biblio.listas() return Biblio.estado().listas end

--- La portada que Juan eligió para un libro desde su ⋮: "respaldo", "original", "oficial" o nil (automática).
function Biblio.portada(id) return Biblio.estado().portadas[id] end

function Biblio.elegirPortada(id, modo)
    Biblio.estado().portadas[id] = (modo == "respaldo" or modo == "original" or modo == "oficial") and modo or nil
    Biblio.guardar()
end

function Biblio.lista(id)
    for _, l in ipairs(Biblio.listas()) do if l.id == id then return l end end
    return nil
end

function Biblio.porNombre(nombre)
    local n = nombreLimpio(nombre):lower()
    for _, l in ipairs(Biblio.listas()) do if tostring(l.nombre):lower() == n then return l end end
    return nil
end

--- Una lista nueva de Juan (no sugerida). Si ya hay una con ese nombre, devuelve esa.
function Biblio.crear(nombre)
    nombre = nombreLimpio(nombre)
    if nombre == "" then return nil end
    local ya = Biblio.porNombre(nombre)
    if ya then return ya end
    local e = Biblio.estado()
    local l = { id = "l" .. e.sig, nombre = nombre, sugerida = false, libros = {} }
    e.sig = e.sig + 1
    table.insert(e.listas, l)
    Biblio.guardar()
    return l
end

function Biblio.renombrar(id, nombre)
    local l = Biblio.lista(id)
    nombre = nombreLimpio(nombre)
    if not l or nombre == "" then return false end
    -- Una sugerida que Juan renombra ya está decidida: su nombre viejo no se vuelve a sugerir.
    if l.sugerida then local e = Biblio.estado(); e.borradas = e.borradas or {}; e.borradas[tostring(l.nombre):lower()] = true end
    l.nombre, l.sugerida = nombre, false
    Biblio.guardar()
    return true
end

function Biblio.borrar(id)
    local e = Biblio.estado()
    for i, l in ipairs(e.listas) do
        if l.id == id then
            table.remove(e.listas, i)
            -- Una sugerida borrada no vuelve a aparecer en la próxima clasificación.
            if l.sugerida then e.borradas = e.borradas or {}; e.borradas[tostring(l.nombre):lower()] = true end
            Biblio.guardar()
            return true
        end
    end
    return false
end

--- Quedarse con una sugerida tal cual (deja de ser «sugerida»).
function Biblio.adoptar(id)
    local l = Biblio.lista(id)
    if not l then return false end
    l.sugerida = false
    Biblio.guardar()
    return true
end

function Biblio.contiene(lista, libro_id)
    for _, x in ipairs(lista.libros or {}) do if x == libro_id then return true end end
    return false
end

--- Pone o quita un libro de una lista (editarla la vuelve de Juan). Devuelve true si quedó adentro.
function Biblio.alternar(lista_id, libro_id)
    local l = Biblio.lista(lista_id)
    if not l then return nil end
    l.sugerida = false
    for i, x in ipairs(l.libros) do
        if x == libro_id then table.remove(l.libros, i); Biblio.guardar(); return false end
    end
    table.insert(l.libros, libro_id)
    Biblio.guardar()
    return true
end

-- ── Portadas oficiales (Ronda 7) ──

Biblio.PORTADAS_LOTE = 20        -- libros por pedido al Worker (kindleportadas.js acepta 20)
Biblio.OTRA_VEZ_DIAS = 30        -- lo no hallado se vuelve a buscar a los 30 días
Biblio.ERROR_DIAS = 1            -- si la búsqueda falló (red, cupo), al día siguiente
local IMG_OK = "^ol:%d+$"
local IMG_GB = "^gb:[%w_%-]+$"

--- La carpeta de las portadas bajadas (fuera del complemento: una actualización no las borra).
local carpeta_portadas
function Biblio.carpetaPortadas()
    if carpeta_portadas then return carpeta_portadas end
    local DataStorage = require("datastorage")
    local lfs = require("libs/libkoreader-lfs")
    local base = DataStorage:getDataDir() .. "/cache"
    if lfs.attributes(base, "mode") ~= "directory" then pcall(lfs.mkdir, base) end
    local d = base .. "/tablero-portadas"
    if lfs.attributes(d, "mode") ~= "directory" then pcall(lfs.mkdir, d) end
    if lfs.attributes(d, "mode") == "directory" then carpeta_portadas = d end
    return d
end

--- El ISBN de verdad (10 o 13 cifras con su dígito de control) dentro de un texto («urn:isbn:978-…»), o "".
function Biblio.isbn(s)
    for c in tostring(s or ""):gsub("[%-%s]", ""):upper():gmatch("[%dX]+") do
        local n = 0
        if #c == 13 and c:match("^97[89]%d+$") then
            for i = 1, 13 do n = n + tonumber(c:sub(i, i)) * ((i % 2 == 0) and 3 or 1) end
            if n % 10 == 0 then return c end
        elseif #c == 10 and c:match("^%d+X?$") then
            for i = 1, 10 do local d = c:sub(i, i); n = n + (d == "X" and 10 or tonumber(d)) * (11 - i) end
            if n % 11 == 0 then return c end
        end
    end
    return ""
end

--- La huella de lo que se busca de un libro: si cambia su título, autor o ISBN, se vuelve a buscar.
function Biblio.claveOficial(x)
    return Biblio.normalizar(x.titulo) .. "|" .. Biblio.normalizar(x.autor or "") .. "|" .. (x.isbn or "")
end

--- ¿Le falta una portada propia buena? Los PDF siempre (su primera página no sirve); los demás cuando CoverBrowser ya
--- miró (bi.cover_fetched) y no trae, la ignora o es muy chica (cover_w × cover_h, como la guarda CoverBrowser).
function Biblio.sinPropia(x, bi)
    if x.pdf then return true end
    if type(bi) ~= "table" or not bi.cover_fetched then return false end
    if not bi.has_cover or bi.ignore_cover then return true end
    local w, h = tonumber(bi.cover_w) or 0, tonumber(bi.cover_h) or 0
    return w > 0 and h > 0 and w < 70 and h < 100
end

--- La portada oficial ya bajada de un libro: su archivo en disco (o nil). o.registro = lo anotado.
function Biblio.oficial(id)
    local r = Biblio.estado().oficiales[id]
    if type(r) ~= "table" or not r.f or not tostring(r.f):match("^[%w]+%.[jp][pn]g$") then return nil, r end
    local ruta = Biblio.carpetaPortadas() .. "/" .. r.f
    local f = io.open(ruta, "rb")
    if not f then return nil, r end
    f:close()
    return ruta, r
end

--- ¿Hay que buscar la oficial de este libro? (forzar = «Buscar portadas de toda la biblioteca»: lo no hallado también).
function Biblio.porBuscar(x, ahora, forzar)
    if x.hash or #Biblio.normalizar(x.titulo) < 2 then return false end   -- «Sin título»: no hay qué buscar
    local r = Biblio.estado().oficiales[x.id]
    if type(r) ~= "table" or r.q ~= Biblio.claveOficial(x) then return true end
    if r.f then return Biblio.oficial(x.id) == nil end   -- se borró el archivo: otra vez
    if forzar then return true end
    local dias = r.e and Biblio.ERROR_DIAS or Biblio.OTRA_VEZ_DIAS
    return (tonumber(r.t) or 0) < (ahora or os.time()) - dias * 86400
end

--- Hasta n bytes sin partir una letra de UTF-8 (el Worker acepta 30 KB por pedido).
local function corto(s, n)
    s = tostring(s or "")
    if #s <= n then return s end
    return (s:sub(1, n):gsub("[\192-\255][\128-\191]*$", ""))
end

--- Lo que va al Worker: solo id, título, autor e ISBN (nunca la ruta ni lo leído).
function Biblio.pedidoPortadas(libros)
    local l = {}
    for i, x in ipairs(libros or {}) do
        if i > Biblio.PORTADAS_LOTE then break end
        l[#l + 1] = { id = x.id, t = corto(x.titulo, 160), a = corto(x.autor, 100), isbn = x.isbn or "" }
    end
    return require("json").encode({ libros = l })
end

--- La dirección de la imagen en el Worker («ol:123» → libros/portada/ol/123.jpg), o nil si img no tiene la forma.
function Biblio.urlPortada(puente, img)
    img = tostring(img or "")
    if not (img:match(IMG_OK) or img:match(IMG_GB)) or #img > 19 then return nil end
    return puente .. "libros/portada/" .. img:sub(1, 2) .. "/" .. img:sub(4) .. ".jpg"
end

--- Anota lo hallado (con el archivo ya en disco), lo no hallado (img "") o que falló (error).
function Biblio.anotarOficial(x, img, archivo, error)
    local e = Biblio.estado()
    e.oficiales[x.id] = { q = Biblio.claveOficial(x), i = img ~= "" and img or nil, f = archivo, e = error and true or nil, t = os.time() }
    Biblio.guardar()
end

--- Olvida la oficial de un libro (y borra su archivo): «Buscar portada otra vez» o una imagen que no abre.
function Biblio.olvidarOficial(id)
    local ruta = Biblio.oficial(id)
    if ruta then os.remove(ruta) end
    Biblio.estado().oficiales[id] = nil
    Biblio.guardar()
end

-- ── Autoclasificación ──

function Biblio.necesita(huella)
    return Biblio.estado().clasif.huella ~= huella
end

--- La respuesta del Hub → listas sugeridas (las de antes que Juan no tocó se reemplazan), filas y colección.
function Biblio.aplicar(r, huella, por_id)
    local e = Biblio.estado()
    local function ids(l, max)
        local out, v = {}, {}
        for _, id in ipairs(type(l) == "table" and l or {}) do
            id = tostring(id)
            if por_id[id] and not v[id] and #out < (max or 400) then v[id] = true; out[#out + 1] = id end
        end
        return out
    end
    local quedan = {}
    for _, l in ipairs(e.listas) do if not l.sugerida then quedan[#quedan + 1] = l end end
    e.listas = quedan
    for _, s in ipairs(type(r.listas) == "table" and r.listas or {}) do
        local n = nombreLimpio(s.nombre)
        local l = ids(s.ids)
        if n ~= "" and #l >= 2 and not Biblio.porNombre(n) and not (e.borradas and e.borradas[n:lower()]) then
            table.insert(e.listas, { id = "l" .. e.sig, nombre = n, sugerida = true, libros = l })
            e.sig = e.sig + 1
        end
    end
    local filas = {}
    for _, f in ipairs(type(r.filas) == "table" and r.filas or {}) do
        local l = ids(f.ids, 12)
        if #l >= 2 then filas[#filas + 1] = { titulo = nombreLimpio(f.titulo), ids = l } end
    end
    local c = type(r.coleccion) == "table" and r.coleccion or nil
    local col = c and { titulo = nombreLimpio(c.titulo), descripcion = tostring(c.descripcion or ""):sub(1, 120), ids = ids(c.ids, 8) } or nil
    if col and (#col.ids == 0 or col.titulo == "") then col = nil end
    e.clasif = { huella = huella, filas = filas, coleccion = col, ia = r.ia and true or false, fecha = os.time() }
    Biblio.guardar()
end

-- ── Lo que se ve ──

local function deIds(ids, por_id, max)
    local l = {}
    for _, id in ipairs(ids or {}) do
        if por_id[id] and #l < (max or 400) then l[#l + 1] = por_id[id] end
    end
    return l
end
Biblio.deIds = deIds

--- La colección de arriba (B): la del Hub, o «Tu biblioteca» con lo más nuevo sin abrir.
function Biblio.coleccion(b)
    local c = Biblio.estado().clasif.coleccion
    local l = c and deIds(c.ids, b.por_id, 8) or {}
    if #l > 0 then return { titulo = c.titulo, descripcion = c.descripcion or "", libros = l } end
    local nuevos = {}
    for _, x in ipairs(b.libros) do nuevos[#nuevos + 1] = x end
    table.sort(nuevos, function(p, q) if (p.avance ~= nil) ~= (q.avance ~= nil) then return p.avance == nil end; return (p.mtime or 0) > (q.mtime or 0) end)
    local n, cuatro = #b.libros, {}
    for i = 1, math.min(4, #nuevos) do cuatro[i] = nuevos[i] end
    return { titulo = Idioma.t("Tu biblioteca"), descripcion = n == 1 and Idioma.t("1 libro en tu Kindle.") or Idioma.t("{n} libros en tu Kindle.", { n = n }), libros = cuatro }
end

--- Las filas de C, en orden: { titulo, libros, tipo = "fila"|"top", por_leer, lista }.
function Biblio.filas(b)
    local out = {}
    local function fila(t, l, o)
        if #l == 0 then return end
        o = o or {}
        out[#out + 1] = { titulo = t, libros = l, tipo = o.tipo or "fila", por_leer = o.por_leer, lista = o.lista, sin_etiqueta = o.sin_etiqueta }
    end
    -- Seguir leyendo: abiertos y sin terminar, en el orden del historial.
    local seguir = {}
    for _, r in ipairs(b.historial or {}) do
        local x = b.por_ruta[r]
        if x and x.avance and x.avance > 0 and x.avance < Biblio.TERMINADO and #seguir < 12 then seguir[#seguir + 1] = x end
    end
    fila(Idioma.t("Seguir leyendo"), seguir)
    for _, f in ipairs(Biblio.estado().clasif.filas or {}) do fila(f.titulo, deIds(f.ids, b.por_id, 12), { por_leer = true }) end
    -- Recién agregados: lo que no se ha abierto, lo más nuevo primero.
    local nuevos = {}
    for _, x in ipairs(b.libros) do if not x.avance then nuevos[#nuevos + 1] = x end end
    table.sort(nuevos, function(p, q) return (p.mtime or 0) > (q.mtime or 0) end)
    for i = #nuevos, 13, -1 do nuevos[i] = nil end
    fila(Idioma.t("Recién agregados"), nuevos, { sin_etiqueta = true })   -- aquí todos son nuevos: la etiqueta sobra
    -- Lo más leído: lo que más avance tiene (con los terminados), con números grandes.
    local leidos = {}
    for _, x in ipairs(b.libros) do if x.avance and x.avance > 0 then leidos[#leidos + 1] = x end end
    table.sort(leidos, function(p, q) return p.avance > q.avance end)
    for i = #leidos, 5, -1 do leidos[i] = nil end
    if #leidos >= 2 then fila(Idioma.t("Lo más leído en tu biblioteca"), leidos, { tipo = "top" }) end
    -- Cada lista con libros.
    for _, l in ipairs(Biblio.listas()) do fila(l.nombre, deIds(l.libros, b.por_id, 12), { lista = l }) end
    return out
end

return Biblio

--[[
Tablero Spacio · la Lectura sin internet: guardada en el Kindle (Spacio AM, Ronda 9, Juan 30-nov-2026).
Juan: «Que esté todo precargado. Cada vez que abrimos, descarga las imágenes y los archivos y le toma tiempo; cada
artículo que se abre es tardado y ver las imágenes demora. El newsletter de la semana se debe poder ver localmente, sin
internet: se baja una vez, se guarda. Y todos los de semanas anteriores que estén ahí visualmente, con las imágenes
cargadas, pero los artículos completos habrá que cargarlos: eso sí está bien que necesite internet.»
· El mapa (Worker GET /lectura/mapa, lecturaMapa_ del Hub; se guarda en mapa.json y se pregunta cada MAPA_CADA): la
  versión de esta semana y, por edición (esta y hasta ANTERIORES de antes), cuántas páginas tiene cada tema, en qué
  página empieza cada pieza, cuántas páginas tiene el texto completo de cada pieza (solo esta semana) y qué piezas tienen
  foto. Con él cada toque se vuelve una página canónica («t2» = «t2p0», «t2k3» = «t2p<inicio>»): nada se guarda dos veces.
· Guardar (en segundo plano): cuando hay una versión nueva, el Kindle baja TODAS las páginas de la semana (índice,
  resúmenes, fotos, textos completos y el archivo) y, de las anteriores, el índice, los resúmenes y las fotos (no el texto
  completo). Las páginas van de a LOTE en un solo pedido (GET /lectura/lote: el Hub dibuja varias de una vez) y las fotos
  de una en una (GET /lectura/foto/…, la llave solo en el encabezado; el Worker nunca es un proxy abierto). Solo con wifi,
  enchufado o con BATERIA_MIN o más; una cosa a la vez, en un proceso hijo (la pantalla no se traba), y cede ante
  cualquier toque: espera CALMA segundos sin toques y lo que Juan abre corta la bajada en curso (se retoma después).
  Junto a cada foto se guardan sus recortes para los huecos ya conocidos (se pintan al instante, sin decodificar la foto).
· En disco: koreader/cache/tablero-lectura/<versión>/<página>.png (+ .zonas con sus zonas y sus fotos) y las fotos al lado
  (<versión>-<tema>-<pieza>.img y sus recortes). Tope de TOPE bytes: lo de ediciones que ya no están se borra; si aun así
  pasa el tope, se deja de guardar la edición anterior más vieja (la de esta semana siempre se guarda entera).
· Al leer: si la página está guardada se ve al instante, desde el disco, con sus fotos; no se pide nada (una página de
  una edición no cambia). El índice y el archivo, con red, se revisan detrás cada REVALIDAR (la nota destacada rota) y
  solo se repintan si cambiaron. Sin red y sin la página guardada: una línea «Necesita internet…».
· En el índice, en la zona «guardada» que deja el Hub, en letra chica: «Guardada para leer sin internet» o «Bajando 34
  de 120…». Tocarla dice cuánto hay guardado.
Lo marcado «-- PROBAR EN EL KINDLE» no se pudo confirmar leyendo el código de KOReader.
--]]

local Comun = require("tablero_comun")
local Red = require("tablero_red")
local Lectura = require("tablero_lectura")
local Idioma = require("tablero_idioma")

local Guardada = {}
Guardada.MAPA_CADA = 3 * 3600        -- cada cuánto se pregunta el mapa (una edición nueva llega el sábado)
Guardada.REINTENTO = 610             -- tras una falla de red o del Hub, cuánto esperar
Guardada.PRIMERA = 15                -- segundos después de abrir el tablero antes de empezar a guardar
Guardada.CALMA = 8                   -- segundos sin toques antes de seguir guardando
Guardada.PAUSA = 2                   -- segundos entre una bajada y la siguiente (el Hub atiende 60 pedidos por minuto)
Guardada.VIGILA = 45                 -- si una bajada se cortó (Juan abrió algo), se retoma a los tantos segundos
Guardada.SIN_RED = 55                -- sin wifi: cada cuánto se mira otra vez
Guardada.SIN_ENERGIA = 270           -- sin cargador y con poca batería: cada cuánto se mira otra vez
Guardada.BATERIA_MIN = 40            -- sin cargador, solo con esta batería o más
Guardada.LOTE = 6                    -- páginas por pedido (KP_LOTE_MAX_ del Hub y LOTE_MAX del Worker)
Guardada.ANTERIORES = 8              -- ediciones anteriores guardadas (índice, resúmenes y fotos)
Guardada.TOPE = 150 * 1024 * 1024    -- lo más que ocupa la Lectura sin internet en el Kindle
Guardada.REVALIDAR = 30 * 60         -- el índice y el archivo guardados, con red, se revisan detrás si son más viejos
Guardada.AVISO_CADA = 10             -- segundos entre dos repintadas del aviso del índice (salvo al terminar)
Guardada.FALLOS = 2                  -- una página o foto que falla tantas veces se salta (esta vez)
Guardada.SEGUIDAS = 3                -- tantas fallas seguidas (el Hub o el Worker no responden bien): se para hasta REINTENTO

local memo, memo_t, fallo_t, aviso_t = nil, nil, 0, 0

local function existe(r)
    local f = r and io.open(r, "rb")
    if f then f:close(); return true end
    return false
end
local function base() return Lectura.carpetaFotos() end
local function rutaMapa() return base() .. "/mapa.json" end
local function rutaEstado() return base() .. "/guardada.estado" end
local function lfs() return require("libs/libkoreader-lfs") end
local function pantallaAcostada()
    local Screen = require("device").screen
    return math.min(Screen:getWidth(), Screen:getHeight()), math.max(Screen:getWidth(), Screen:getHeight())
end

-- ── El mapa ──

local function ent(x, max)
    x = tonumber(x)
    if x and x >= 0 and x <= max and x == math.floor(x) then return x end
    return nil
end
--- El texto del mapa (JSON del Worker) → { version, n, archivo, eds = { { n, v, temas = { { pags, inicio, completo } }, fotos } },
--- porN } o nil (sin Lectura, o mal formado). La primera edición es la de esta semana.
function Guardada.leerMapa(texto)
    local ok, j = pcall(function() return require("json").decode(tostring(texto or "")) end)
    if not ok or type(j) ~= "table" or not Lectura.versionOk(j.version) or not ent(j.n, 999) or j.n < 1 then return nil end
    local m = { version = j.version, n = j.n, archivo = math.max(1, ent(j.archivo, 999) or 1), eds = {}, porN = {} }
    for _, e in ipairs(type(j.ediciones) == "table" and j.ediciones or {}) do
        if #m.eds > Guardada.ANTERIORES then break end
        if type(e) == "table" and Lectura.versionOk(e.v) and ent(e.n, 999) and not m.porN[e.n] then
            local ed = { n = e.n, v = e.v, temas = {}, fotos = {}, todos = e.todos == 1 }   -- todos: el índice enlaza «n»
            for _, t in ipairs(type(e.temas) == "table" and e.temas or {}) do
                if #ed.temas >= 10 then break end   -- Ronda 10: hasta 10 temas marcados por semana
                local x = { pags = 0, inicio = {} }
                if type(t) == "table" then
                    x.pags = ent(t[1], 999) or 0
                    for _, v in ipairs(type(t[2]) == "table" and t[2] or {}) do x.inicio[#x.inicio + 1] = ent(v, 999) or 0 end
                    if type(t[3]) == "table" then
                        x.completo = {}
                        for _, v in ipairs(t[3]) do x.completo[#x.completo + 1] = ent(v, 999) or 0 end
                    end
                end
                ed.temas[#ed.temas + 1] = x
            end
            for _, f in ipairs(type(e.fotos) == "table" and e.fotos or {}) do
                if type(f) == "table" and ent(f[1], 99) and ent(f[2], 99) and #ed.fotos < 64 then ed.fotos[#ed.fotos + 1] = { t = f[1], p = f[2] } end
            end
            m.eds[#m.eds + 1] = ed
            m.porN[ed.n] = ed
        end
    end
    if not m.eds[1] or m.eds[1].v ~= m.version or m.eds[1].n ~= m.n then return nil end
    return m
end
--- El mapa guardado (o nil).
function Guardada.mapa()
    local t = lfs().attributes(rutaMapa(), "modification")
    if not t then memo, memo_t = nil, nil; return nil end
    if memo_t ~= t then memo, memo_t = Guardada.leerMapa(Comun.leerArchivo(rutaMapa())), t end
    return memo
end
--- Olvida lo que está en memoria (se vuelve a leer del disco).
function Guardada.olvidar() memo, memo_t, fallo_t, aviso_t, Guardada.actual = nil, nil, 0, 0, nil end
--- Hay que preguntar el mapa: nunca se preguntó, ya pasó MAPA_CADA o una página dijo otra versión (y no se falló hace poco).
function Guardada.mapaViejo(p)
    if os.time() - fallo_t < Guardada.REINTENTO then return false end
    local t = lfs().attributes(rutaMapa(), "modification")
    return not t or os.time() - t >= Guardada.MAPA_CADA or (p and p.guardada_vieja == true)
end

-- ── Las páginas: nav → la página canónica y su archivo ──

--- nav (el de la zona tocada: «», «n», «t2», «t2k3», «e47t0p1», «t0k1c2», «a1»…) → { ed, nav (canónico, lo que se le pide al
--- Hub), archivo (su nombre en disco), fija (una página que no cambia), anterior (de otra edición), completo } o nil (no se
--- guarda: la búsqueda, una edición que no está en el mapa o algo que no existe).
function Guardada.canon(m, nav)
    if not m then return nil end
    nav = tostring(nav or "")
    local actual = m.eds[1]
    if nav == "" then return { ed = actual, nav = "", archivo = "indice", fija = false } end
    local a = nav:match("^a(%d+)$")
    if a then a = math.min(tonumber(a), m.archivo - 1); return { ed = actual, nav = "a" .. a, archivo = "a" .. a, fija = false } end
    local ed, pre, resto = actual, "", nav
    local n, r = nav:match("^e(%d+)(.*)$")
    if n then
        n = tonumber(n)
        if n ~= m.n then ed, pre = m.porN[n], "e" .. n end
        if not ed then return nil end
        resto = r
    end
    if resto == "" then return { ed = ed, nav = pre, archivo = pre == "" and "indice" or pre, fija = false, anterior = pre ~= "" } end
    if resto == "n" then return { ed = ed, nav = pre .. "n", archivo = pre .. "n", fija = true, anterior = pre ~= "" } end   -- todos los temas
    local i, x = resto:match("^t(%d+)(.*)$")
    local t = i and ed.temas[tonumber(i) + 1]
    if not t or t.pags < 1 then return nil end
    i = tonumber(i)
    local pg
    if x == "" then pg = 0
    elseif x:match("^p%d+$") then pg = math.min(tonumber(x:sub(2)), t.pags - 1)
    elseif x:match("^k%d+$") then pg = t.inicio[tonumber(x:sub(2)) + 1]
    else
        local k, c = x:match("^k(%d+)c(%d+)$")
        k, c = tonumber(k), tonumber(c)
        if not k or not t.inicio[k + 1] then return nil end
        local cp = t.completo and t.completo[k + 1]
        if cp then
            if cp < 1 then return nil end
            c = math.min(c, cp - 1)
        end
        local nv = pre .. "t" .. i .. "k" .. k .. "c" .. c
        return { ed = ed, nav = nv, archivo = nv, fija = true, anterior = pre ~= "", completo = true }
    end
    if not pg then return nil end
    local nv = pre .. "t" .. i .. "p" .. pg
    return { ed = ed, nav = nv, archivo = nv, fija = true, anterior = pre ~= "" }
end
function Guardada.carpeta(v)
    local d = base() .. "/" .. v
    if lfs().attributes(d, "mode") ~= "directory" then pcall(lfs().mkdir, d) end
    return d
end
function Guardada.ruta(c) return base() .. "/" .. c.ed.v .. "/" .. c.archivo .. ".png" end
local function rutaZonas(c) return base() .. "/" .. c.ed.v .. "/" .. c.archivo .. ".zonas" end
--- Guarda una página: sus zonas y fotos primero y la imagen al final (la imagen en disco = la página está guardada).
function Guardada.guardarPagina(c, png, zonas, fotos)
    if type(png) ~= "string" or png:sub(1, 8) ~= "\137PNG\r\n\26\n" then return false end
    Guardada.carpeta(c.ed.v)
    fotos = Red.limpio(fotos, 400)
    Comun.guardarArchivo(rutaZonas(c), Red.limpio(zonas, 2400) .. "\n" .. (fotos ~= "" and ("fotos=" .. fotos .. "\n") or ""))
    return Comun.guardarArchivo(Guardada.ruta(c), png) and true or false
end
--- La página guardada de un nav: { png (ruta), zonas, fotos, c, edad } y su canónica; o nil y la canónica (si la hay).
function Guardada.pagina(nav)
    local m = Guardada.mapa()
    local c = Guardada.canon(m, nav)
    if not c then return nil, nil end
    local r = Guardada.ruta(c)
    if not existe(r) then return nil, c end
    local meta = Comun.leerArchivo(rutaZonas(c)) or ""
    local o = Red.leerMeta(meta)
    return { png = r, zonas = meta:match("^([^\n]*)") or "", fotos = o.fotos or "", c = c, edad = os.time() - (lfs().attributes(r, "modification") or 0) }, c
end
function Guardada.tiene(nav) return Guardada.pagina(nav) ~= nil end

--- ¿Hay wifi conectado? (lo que dice KOReader: NetworkMgr; tablero_estado.lua)
function Guardada.hayRed()
    local ok, e = pcall(function() return require("tablero_estado").leer() end)
    return ok and type(e) == "table" and e.wifi and e.conectado and true or false
end
--- Guardar en segundo plano: enchufado, o con BATERIA_MIN o más.
function Guardada.energia()
    if Comun.enchufado() then return true end
    local ok, cap = pcall(function() return require("device").powerd:getCapacity() end)
    return ok and tonumber(cap) ~= nil and tonumber(cap) >= Guardada.BATERIA_MIN
end

-- ── Al leer ──

--- Lo llama Pantalla:bajarVista en la vista Lectura antes de pedir nada. Si la página está guardada, se ve ya (desde el
--- disco) y devuelve true si no hace falta pedirla (o false: se revisa detrás, sin parpadeo). Sin red y sin la página
--- guardada: la nota dice que necesita internet y se queda la que se ve (true).
function Guardada.antes(p, como)
    local nav = p.lectura_nav or ""
    local g = Guardada.pagina(nav)
    local red = Guardada.hayRed()
    if g and p:verGuardada(g.png, g.zonas, g.fotos, como) then
        p.lectura_visto = nav
        Guardada.avisar(p, true)
        return g.c.fija or not red or g.edad < Guardada.REVALIDAR
    end
    if g then os.remove(g.png) end   -- una página guardada que no se pudo abrir (rota): se baja otra vez
    if red then return false end
    p:notar(Guardada.textoSinRed(nav), 6)
    Guardada.volver(p)
    return true
end
--- La línea de «sin internet» para un nav que no está guardado.
function Guardada.textoSinRed(nav)
    if tostring(nav or ""):match("^q") then return Idioma.t("Necesita internet: buscar en las ediciones se hace con wifi.") end
    if tostring(nav or ""):match("^mt") then return Idioma.t("Necesita internet: elegir Mis temas se hace con wifi.") end
    local c = Guardada.canon(Guardada.mapa(), nav)
    if c and c.completo and c.anterior then return Idioma.t("Necesita internet: el artículo completo de una edición anterior se lee con wifi.") end
    return Idioma.t("Necesita internet: esta página todavía no está guardada en el Kindle.")
end
--- La página que se ve sigue siendo la Lectura de antes: el nav vuelve a ella (lo que no abrió no queda pedido).
function Guardada.volver(p)
    if p.lectura_visto == nil then return end
    p.lectura_nav = p.lectura_visto ~= "" and p.lectura_visto or nil
end
--- Una página que llegó de la red (Pantalla:bajarVista): se guarda si es de la versión del mapa; si el Hub dice otra
--- versión, el mapa está viejo y se pregunta otra vez.
function Guardada.alBajar(p, nav, ruta, meta)
    p.lectura_visto = nav or ""
    local m = Guardada.mapa()
    local v = meta and meta.lectura
    if not m or not Lectura.versionOk(v) then return end
    if v ~= m.version then
        p.guardada_vieja = true
        return Guardada.luego(p, Guardada.PAUSA)
    end
    local c = Guardada.canon(m, nav)
    if c then Guardada.guardarPagina(c, Comun.leerArchivo(ruta), meta.zonas, meta.fotos) end
    Guardada.anotarHuecos(p, meta.fotos)
end

-- ── Guardar en segundo plano ──

--- Lo que hay que guardar, en orden: de esta semana el índice, los resúmenes, las fotos, los textos completos y el archivo;
--- luego, de las anteriores (las más nuevas primero), su índice, sus resúmenes y sus fotos.
function Guardada.cola(m, anteriores)
    local l, vistas = {}, {}
    local function pag(nav, semana)
        local c = Guardada.canon(m, nav)
        if c and not vistas[c.ed.v .. "/" .. c.archivo] then vistas[c.ed.v .. "/" .. c.archivo] = true; l[#l + 1] = { tipo = "pagina", c = c, semana = semana } end
    end
    local function fotos(ed, semana)
        for _, f in ipairs(ed.fotos) do l[#l + 1] = { tipo = "foto", f = { v = ed.v, t = f.t, p = f.p, id = ed.v .. "-" .. f.t .. "-" .. f.p }, semana = semana } end
    end
    local act = m.eds[1]
    pag("", true)
    if act.todos then pag("n", true) end
    for i, t in ipairs(act.temas) do for k = 0, t.pags - 1 do pag("t" .. (i - 1) .. "p" .. k, true) end end
    fotos(act, true)
    for i, t in ipairs(act.temas) do
        for j, cp in ipairs(t.completo or {}) do for k = 0, cp - 1 do pag("t" .. (i - 1) .. "k" .. (j - 1) .. "c" .. k, true) end end
    end
    local antes = math.max(0, math.min(anteriores or Guardada.ANTERIORES, #m.eds - 1))
    for a = 0, math.min(m.archivo, math.max(1, math.ceil(antes / 3))) - 1 do pag("a" .. a, true) end
    for e = 2, 1 + antes do
        local ed, pre = m.eds[e], "e" .. m.eds[e].n
        pag(pre, false)
        if ed.todos then pag(pre .. "n", false) end
        for i, t in ipairs(ed.temas) do for k = 0, t.pags - 1 do pag(pre .. "t" .. (i - 1) .. "p" .. k, false) end end
        fotos(ed, false)
    end
    return l
end
local function rutaNo(f) return base() .. "/" .. f.id .. ".no" end
--- ¿Ya está guardado? (una foto que el Hub no tiene cuenta como hecha: «.no»)
function Guardada.hecho(it)
    if it.tipo == "pagina" then return existe(Guardada.ruta(it.c)) end
    return existe(Lectura.rutaFoto(it.f)) or existe(rutaNo(it.f))
end
--- Cuenta una cosa ya guardada (una vez: también lo que se guardó al leer, fuera de la cola).
local function marcar(g, it)
    if it.contado then return end
    it.contado = true
    if it.semana then g.hechas = g.hechas + 1 end
end
--- Cuántas ediciones anteriores se guardan (baja si el Kindle se llena; guardada.estado).
function Guardada.anteriores()
    local n = tonumber((Comun.leerArchivo(rutaEstado()) or ""):match("anteriores=(%d+)"))
    return n and math.min(n, Guardada.ANTERIORES) or Guardada.ANTERIORES
end
function Guardada.ponerAnteriores(n) Comun.guardarArchivo(rutaEstado(), "anteriores=" .. math.max(0, math.min(n, Guardada.ANTERIORES)) .. "\n") end

--- El estado de lo que se guarda para el mapa de ahora (Guardada.actual): { version, cola, i, hechas, total, completa,
--- pausa, huecos }. Se arma una vez por mapa (cuenta lo que ya está en disco).
function Guardada.preparar(p)
    local m = Guardada.mapa()
    if not m then return nil end
    local ant = Guardada.anteriores()
    local g = Guardada.actual
    if g and g.version == m.version and g.anteriores == ant then return g end
    g = { version = m.version, anteriores = ant, cola = Guardada.cola(m, ant), i = 1, hechas = 0, total = 0, huecos = {} }
    local faltan_fotos = false
    for _, it in ipairs(g.cola) do
        local h = Guardada.hecho(it)
        if it.semana then g.total = g.total + 1 end
        if h then marcar(g, it) elseif it.tipo == "foto" then faltan_fotos = true end
    end
    if faltan_fotos then   -- los huecos de las fotos en las páginas ya guardadas (para dejar sus recortes listos)
        for _, it in ipairs(g.cola) do
            if it.tipo == "pagina" and existe(Guardada.ruta(it.c)) then Guardada.anotarHuecos(p, Red.leerMeta(Comun.leerArchivo(rutaZonas(it.c)) or "").fotos, g) end
        end
    end
    g.completa = g.hechas >= g.total
    Guardada.actual = g
    return g
end
--- Los huecos de las fotos de una página («versión.tema.pieza:x,y,w,h;…»), en píxeles de la pantalla, por foto.
function Guardada.anotarHuecos(p, fotos, g)
    g = g or Guardada.actual
    if not g or not fotos or fotos == "" then return end
    local esc = (p and p.img and p.zonas_ancho and p.zonas_ancho > 0) and p.img.w / p.zonas_ancho or 1
    for _, f in ipairs(Lectura.fotosDe(fotos)) do
        local w, h = math.max(1, math.floor(f.w * esc)), math.max(1, math.floor(f.h * esc))
        local l = g.huecos[f.id] or {}
        local ya = false
        for _, x in ipairs(l) do if x[1] == w and x[2] == h then ya = true end end
        if not ya and #l < 6 then l[#l + 1] = { w, h } end
        g.huecos[f.id] = l
    end
end

function Guardada.luego(p, seg)
    if not p.vivo then return end
    p.tarea_guardar = p.tarea_guardar or function() Guardada.paso(p) end
    local UIManager = require("ui/uimanager")
    UIManager:unschedule(p.tarea_guardar)
    UIManager:scheduleIn(seg, p.tarea_guardar)
end
function Guardada.parar(p)
    if p.tarea_guardar then require("ui/uimanager"):unschedule(p.tarea_guardar) end
end
--- Desde el tablero (al abrir y en cada vuelta): si hay algo que hacer (el mapa viejo, o falta guardar), se empieza en un rato.
function Guardada.quizas(p)
    if Guardada.mapaViejo(p) then return Guardada.luego(p, Guardada.PRIMERA) end
    local g = Guardada.preparar(p)
    if g and not g.terminada then Guardada.luego(p, Guardada.PRIMERA) end
end

--- Un paso: el mapa si está viejo; si no, la próxima tanda que falta (páginas de a LOTE o una foto).
function Guardada.paso(p)
    if not p.vivo or not Comun.config() then return end
    local g = Guardada.actual
    if not Guardada.hayRed() then
        if g then g.pausa = "red"; Guardada.avisar(p) end
        if (g and not g.terminada) or Guardada.mapaViejo(p) then Guardada.luego(p, Guardada.SIN_RED) end
        return
    end
    if not Guardada.energia() then
        if g then g.pausa = "energia" end
        return Guardada.luego(p, Guardada.SIN_ENERGIA)
    end
    if g then g.pausa = nil end
    if Red.pid then return Guardada.luego(p, 3) end
    local espera = Guardada.CALMA - (os.time() - (p.toque_t or 0))
    if espera > 0 then return Guardada.luego(p, espera) end   -- cede: Juan tocó hace poco
    if Guardada.mapaViejo(p) then return Guardada.pedirMapa(p) end
    g = Guardada.preparar(p)
    if not g then return end
    while g.cola[g.i] and (g.cola[g.i].saltar or Guardada.hecho(g.cola[g.i])) do
        if not g.cola[g.i].saltar then marcar(g, g.cola[g.i]) end   -- quizás se guardó al leer
        g.i = g.i + 1
    end
    local it = g.cola[g.i]
    if not it then   -- al final: lo que quedó atrás sin guardar (y sin saltar) se retoma
        for k, x in ipairs(g.cola) do if not x.saltar and not Guardada.hecho(x) then g.i, it = k, x; break end end
        if not it then return Guardada.terminar(p, g) end
    end
    if it.tipo == "pagina" then return Guardada.bajarLote(p, g) end
    return Guardada.bajarFoto(p, g, it)
end

function Guardada.pedirMapa(p)
    local cfg = Comun.config()
    local destino = base() .. "/mapa.nuevo"
    local lanzado = p:lanzar("guardar", {
        url = cfg.puente .. "lectura/mapa",
        cabeceras = Red.cabecerasWorker(cfg),
        destino = destino,
        tipo = "json",
        alListo = function(ok)
            local texto = ok and Comun.leerArchivo(destino) or nil
            os.remove(destino)
            local okj, j = pcall(function() return require("json").decode(texto or "") end)
            if not (okj and type(j) == "table" and j.ok == true) then
                fallo_t = os.time()
                return Guardada.luego(p, Guardada.REINTENTO)
            end
            fallo_t, p.guardada_vieja = 0, nil
            Comun.guardarArchivo(rutaMapa(), texto)   -- también «sin Lectura todavía»: no se vuelve a preguntar hasta MAPA_CADA
            local m = Guardada.mapa()
            if m then
                Guardada.podar(m)
                Guardada.luego(p, Guardada.PAUSA)
            end
        end,
    })
    Guardada.luego(p, lanzado and Guardada.VIGILA or 3)
end

--- El texto de un lote (GET /lectura/lote): «LOTE1\n» y, por página, «nav\tversión\tzonas\tfotos\tbytes\n» y el PNG.
--- → { { nav, version, zonas, fotos, png } } (lo mal formado corta la lectura).
function Guardada.leerLote(texto)
    local l = {}
    texto = tostring(texto or "")
    if texto:sub(1, 6) ~= "LOTE1\n" then return l end
    local i = 7
    while i <= #texto and #l < Guardada.LOTE + 2 do
        local fin = texto:find("\n", i, true)
        if not fin then break end
        local nav, ver, zonas, fotos, n = texto:sub(i, fin - 1):match("^([^\t]*)\t([^\t]*)\t([^\t]*)\t([^\t]*)\t(%d+)$")
        n = tonumber(n)
        if not nav or not n then break end
        local png = texto:sub(fin + 1, fin + n)
        if #png ~= n then break end
        l[#l + 1] = { nav = nav == "-" and "" or nav, version = ver, zonas = zonas, fotos = fotos, png = png }
        i = fin + n + 1
    end
    return l
end
function Guardada.esLote(ruta)
    local f = io.open(ruta, "rb")
    if not f then return false end
    local c = f:read(6)
    f:close()
    return c == "LOTE1\n"
end

--- Una falla del Hub o del Worker: la cosa se salta tras FALLOS (algo de ella) pero, tras SEGUIDAS fallas seguidas (el
--- Hub o el Worker no andan), nada se salta y se para un rato: no se recorre toda la cola pidiendo de más. Devuelve
--- cuándo seguir.
local function fallo(g, it)
    it.fallos = (it.fallos or 0) + 1
    if it.fallos >= Guardada.FALLOS then it.saltar = true end
    g.fallidas = g.fallidas or {}
    g.fallidas[#g.fallidas + 1] = it
    if #g.fallidas >= Guardada.SEGUIDAS then
        for _, x in ipairs(g.fallidas) do x.fallos, x.saltar = nil, nil end
        g.fallidas, g.i = nil, 1
        return Guardada.REINTENTO
    end
    return Guardada.PAUSA
end
--- Las próximas páginas que faltan (hasta LOTE) en un solo pedido.
function Guardada.bajarLote(p, g)
    local cfg = Comun.config()
    local l, navs = {}, {}
    for k = g.i, math.min(#g.cola, g.i + 60) do
        local it = g.cola[k]
        if it.tipo == "pagina" and not it.saltar and not Guardada.hecho(it) then
            l[#l + 1] = it
            navs[#navs + 1] = it.c.nav == "" and "-" or it.c.nav
            if #l >= Guardada.LOTE then break end
        end
    end
    local destino = base() .. "/lote.bin"
    local ancho, alto = pantallaAcostada()
    local lanzado = p:lanzar("guardar", {
        url = cfg.puente .. "lectura/lote?ancho=" .. ancho .. "&alto=" .. alto,
        cabeceras = Red.cabecerasWorker(cfg, { ["X-Lectura-Navs"] = table.concat(navs, ",") }),
        destino = destino,
        tipo = "lote",
        valido = Guardada.esLote,
        alListo = function(ok, meta)
            local texto = ok and Comun.leerArchivo(destino) or nil
            os.remove(destino)
            if not texto then
                if not tonumber(meta and meta.codigo) then return Guardada.luego(p, Guardada.SIN_RED) end   -- sin internet: se espera
                return Guardada.luego(p, fallo(g, l[1]))
            end
            local m = Guardada.mapa()
            local n = 0
            for _, x in ipairs(Guardada.leerLote(texto)) do
                if not m or x.version ~= m.version then p.guardada_vieja = true; break end   -- otra edición en el Hub: el mapa está viejo
                local c = Guardada.canon(m, x.nav)
                if c and Guardada.guardarPagina(c, x.png, x.zonas, x.fotos) then n = n + 1; Guardada.anotarHuecos(p, x.fotos, g) end
            end
            for _, it in ipairs(l) do if Guardada.hecho(it) then marcar(g, it) end end
            local seguir = Guardada.PAUSA
            if n == 0 and not p.guardada_vieja then seguir = fallo(g, l[1]) elseif n > 0 then g.fallidas = nil end
            Guardada.avisar(p)
            Guardada.luego(p, seguir)
        end,
    })
    Guardada.luego(p, lanzado and Guardada.VIGILA or 3)
end

--- Una foto (por el Worker; la llave solo en el encabezado). En el proceso hijo, recién bajada, se dejan sus recortes
--- para los huecos que ya se conocen. El Hub no la tiene (404): «.no» y no se pide más.
function Guardada.bajarFoto(p, g, it)
    local cfg = Comun.config()
    local f = it.f
    local destino = Lectura.rutaFoto(f) .. ".bajando"
    local huecos = g.huecos[f.id] or {}
    local lanzado = p:lanzar("guardar", {
        url = cfg.puente .. "lectura/foto/" .. f.v .. "/" .. f.t .. "/" .. f.p .. ".jpg",
        cabeceras = Red.cabecerasWorker(cfg),
        destino = destino,
        tipo = "imagen",
        enHijo = #huecos > 0 and function(parte) Lectura.recortes(parte, f.id, huecos) end or nil,   -- -- PROBAR EN EL KINDLE
        alListo = function(ok, meta)
            Comun.anotarFoto(ok, meta)   -- para el diagnóstico del Hub (X-Kindle-Diag)
            local seguir = Guardada.PAUSA
            if ok and os.rename(destino, Lectura.rutaFoto(f)) then
                marcar(g, it)
                g.fallidas = nil
                if p.mostrando == "lectura" then Lectura.pintarLasQueYaEstan(p, f.id) end   -- era una foto de la página que se ve: se pinta ya
            else
                os.remove(destino)
                local codigo = meta and meta.codigo
                if codigo == "404" then
                    Comun.guardarArchivo(rutaNo(f), "")
                    marcar(g, it)
                elseif not tonumber(codigo) then return Guardada.luego(p, Guardada.SIN_RED)
                else seguir = fallo(g, it) end
            end
            Guardada.avisar(p)
            Guardada.luego(p, seguir)
        end,
    })
    Guardada.luego(p, lanzado and Guardada.VIGILA or 3)
end

function Guardada.terminar(p, g)
    if g.terminada then return end
    g.terminada = true
    g.completa = g.hechas >= g.total
    local m = Guardada.mapa()
    if m then Guardada.podar(m) end
    Guardada.avisar(p, true)
end

-- ── El tope de espacio ──

--- Borra lo que ya no está en el mapa (ediciones viejas y sus fotos; páginas de una edición dibujadas cuando era la de
--- esta semana) y, si la Lectura sin internet pasa de TOPE, deja de guardar la edición anterior más vieja. Devuelve los bytes.
function Guardada.podar(m)
    local L = lfs()
    local b = base()
    local ant = Guardada.anteriores()
    local vivas = {}
    for k, ed in ipairs(m.eds) do if k == 1 or k - 1 <= ant then vivas[ed.v] = { n = ed.n, actual = k == 1, orden = k } end end
    local por, total = {}, 0   -- bytes por versión
    local function cuenta(v, ruta)
        local t = L.attributes(ruta, "size") or 0
        por[v] = (por[v] or 0) + t
        total = total + t
    end
    local function listar(d)   -- primero la lista y después se borra (borrar mientras se recorre una carpeta no es seguro)
        local l = {}
        for f in L.dir(d) do if f ~= "." and f ~= ".." then l[#l + 1] = f end end
        return l
    end
    local ok = pcall(function()
        for _, nombre in ipairs(listar(b)) do
            local ruta = b .. "/" .. nombre
            local modo = L.attributes(ruta, "mode")
            if modo == "directory" and nombre:match("^%d+$") then
                local e = vivas[nombre]
                for _, f in ipairs(listar(ruta)) do
                    local rf = ruta .. "/" .. f
                    local en = f:match("^e(%d+)")
                    if not e or (e.actual and en) or (not e.actual and en ~= tostring(e.n)) then os.remove(rf) else cuenta(nombre, rf) end
                end
                if not e then os.remove(ruta) end
            elseif modo == "file" then
                local v = nombre:match("^(%d+)%-%d+%-%d+")
                if v and #v == 14 then
                    if not vivas[v] then os.remove(ruta) else cuenta(v, ruta) end
                end
            end
        end
    end)
    if not ok then return 0 end
    -- Más que el tope: fuera la anterior más vieja (la de esta semana nunca), hasta que quepa.
    local orden = {}
    for v, e in pairs(vivas) do if not e.actual then orden[#orden + 1] = { v = v, o = e.orden } end end
    table.sort(orden, function(x, y) return x.o > y.o end)
    local quitadas = 0
    for _, x in ipairs(orden) do
        if total <= Guardada.TOPE then break end
        total = total - (por[x.v] or 0)
        quitadas = quitadas + 1
        Guardada.borrarEdicion(x.v)
    end
    if quitadas > 0 then Guardada.ponerAnteriores(#orden - quitadas)
    elseif total < Guardada.TOPE * 0.6 and ant < Guardada.ANTERIORES and #m.eds - 1 > ant then Guardada.ponerAnteriores(ant + 1) end   -- hay lugar otra vez
    Guardada.bytes = total
    return total
end
--- Borra una edición guardada entera (sus páginas y sus fotos).
function Guardada.borrarEdicion(v)
    local L = lfs()
    local b = base()
    pcall(function()
        local d = b .. "/" .. v
        local l = {}
        if L.attributes(d, "mode") == "directory" then
            for f in L.dir(d) do if f ~= "." and f ~= ".." then l[#l + 1] = d .. "/" .. f end end
        end
        for nombre in L.dir(b) do if nombre:sub(1, #v + 1) == v .. "-" then l[#l + 1] = b .. "/" .. nombre end end
        for _, r in ipairs(l) do os.remove(r) end
        os.remove(d)
    end)
end

-- ── El aviso del índice (zona «guardada» que deja el Hub) ──

--- Lo que dice el aviso en la página que se ve, o nil (no es un índice, o todavía no hay nada que decir).
function Guardada.textoAviso(p)
    if p.mostrando ~= "lectura" or p.estado ~= "tablero" then return nil end
    local m = Guardada.mapa()
    local c = m and Guardada.canon(m, p.lectura_visto or p.lectura_nav or "")
    if not c or not (c.archivo == "indice" or c.anterior and not c.fija) then return nil end
    local g = Guardada.actual
    if not g or g.version ~= m.version then return nil end
    if c.anterior then
        g.listas = g.listas or {}
        if not g.listas[c.ed.v] then
            local hay = false
            for _, it in ipairs(g.cola) do
                local v = it.c and it.c.ed.v or it.f and it.f.v
                if v == c.ed.v then
                    hay = true
                    if not it.saltar and not Guardada.hecho(it) then return nil end
                end
            end
            if not hay then return nil end
            g.listas[c.ed.v] = true
        end
        return Idioma.t("Guardada (sin los textos completos)")
    end
    if g.hechas >= g.total then return Idioma.t("Guardada para leer sin internet") end
    if g.pausa == "red" then return Idioma.t("Sin wifi: {n} de {total} guardadas", { n = g.hechas, total = g.total }) end
    return Idioma.t("Bajando {n} de {total}…", { n = g.hechas, total = g.total })
end
--- Pinta el aviso en la zona «guardada» (lo llama Pantalla:paintTo).
function Guardada.pintar(p, bb)
    local texto = Guardada.textoAviso(p)
    local z = texto and p:zonaPorId("guardada")
    local r = z and p:rectPantalla(z)
    if not r then p.guardada_aviso = nil; return end
    local Blitbuffer = require("ffi/blitbuffer")
    local Font = require("ui/font")
    local TextWidget = require("ui/widget/textwidget")
    bb:paintRect(r.x, r.y, r.w, r.h, Blitbuffer.COLOR_WHITE)
    -- Letra chica: 11 (KOReader la agranda según la pantalla, como el 14 de «Prioridad de hoy»). -- PROBAR EN EL KINDLE: el tamaño y el gris.
    local tw = TextWidget:new{ text = texto, face = Font:getFace("cfont", 11), fgcolor = Blitbuffer.COLOR_GRAY_5, max_width = r.w }
    local s = tw:getSize()
    tw:paintTo(bb, r.x, r.y + math.floor(r.h * 0.68 - s.h / 2))   -- a la altura de «LECTURA» (su línea de base es el 78 % de la zona)
    tw:free()
    p.guardada_aviso = texto
end
--- Si el aviso cambió, se repinta solo su zona («ui», sin parpadeo); como mucho cada AVISO_CADA (salvo forzar).
function Guardada.avisar(p, forzar)
    if not p.vivo then return end
    local texto = Guardada.textoAviso(p)
    if texto == p.guardada_aviso then return end
    if not forzar and os.time() - aviso_t < Guardada.AVISO_CADA and texto and p.guardada_aviso then return end
    local z = p:zonaPorId("guardada")
    local r = z and p:rectPantalla(z)
    if not r then return end
    aviso_t = os.time()
    require("ui/uimanager"):setDirty(p, "ui", r)
end
--- Tocar el aviso: cuánto hay guardado.
function Guardada.tocar(p, z)
    p:pulsar(z)
    local g = Guardada.actual
    if not g then return p:notar(Idioma.t("Todavía no se guardó la Lectura: empieza sola cuando hay wifi.")) end
    local mb = Guardada.bytes and (" " .. Idioma.t("Ocupa {n} MB.", { n = math.max(1, math.floor(Guardada.bytes / 1048576 + 0.5)) })) or ""
    if g.hechas >= g.total then
        return p:notar((g.anteriores > 0 and Idioma.t("Esta semana está guardada entera y {n} anteriores sin los textos completos.", { n = g.anteriores }) or Idioma.t("Esta semana está guardada entera.")) .. mb, 6)
    end
    p:notar(Idioma.t("Guardadas {n} de {total} (páginas y fotos de esta semana). Sigue sola con wifi y para cuando tocas algo.", { n = g.hechas, total = g.total }), 6)
end

return Guardada

--[[
Tablero Spacio · Libros v2 (Spacio AM, 29-nov-2026, Ronda 3: Juan eligió «B + C»).
Fondo oscuro, el menú del tablero a la izquierda (Libros marcado) y tres vistas, página por página (sin desplazarse ni
animaciones; cada cambio de página es un refresco completo para que el negro no deje sombras):
· Inicio: arriba (B) la COLECCIÓN: título grande en serif, una línea, «Ver todo» y «Listas», y a la derecha 4 portadas
  altas; debajo (C) filas con nombres humanos: Seguir leyendo, las que propone el Hub (Porque leíste…, Para leer cuando
  los peques duermen…), Recién agregados, «Lo más leído» con números grandes contorneados, y cada lista. Las páginas
  siguientes son 3 filas. Tocar el nombre de una fila la abre entera.
· Ver todo / una lista / una fila: cuadrícula de portadas.
· Listas: cada lista como fila, con su ⋮ (Ver todo, Renombrar, Borrar, Guardar como mía si es sugerida).
Cada portada llena su tarjeta (esquinas redondeadas), lleva su etiqueta blanca (Recién agregado, Por leer, Terminado),
su avance (barra fina y %) y su ⋮ (Leer, Agregar a una lista…). Tocarla abre el libro en el lector de KOReader y al
cerrarlo vuelve aquí (main.lua). Mantener el dedo fuera de una portada: Ver todo, Listas, Reclasificar, Salir a KOReader.
Al abrir, si la biblioteca cambió, le pide al Hub listas y filas (solo títulos y autores; tablero_biblio.lua).
Ronda 6 · Libros A (Juan, 29-nov, prototipo «proto-libros-A»): la cuadrícula (Ver todo, una lista, una fila, la búsqueda)
lleva arriba «‹ Libros», el buscador blanco con lupa y el total; 2 filas × 6 portadas con el nombre DEBAJO (2 líneas como
mucho), la barra fina con el % si se empezó («Terminado» al 100 %); abajo dónde estás y ‹ 1 / N › grandes (90 px).
Sin portada, si es PDF (la primera página sale ilegible) o si la imagen es muy chica: la PORTADA DE RESPALDO A (blanca,
doble filete, adorno, título en serif que se ajusta al largo y el autor en versalitas), pintada aquí mismo con el
BlitBuffer (el ajuste del título queda en memoria). En el ⋮: «Usar portada de respaldo» / «Usar la original» por libro.
Ronda 7 · Portadas oficiales (Juan, 29-nov: «que todos tuvieran su portada oficial»): a los libros sin portada propia buena
(PDF, sin imagen o muy chica) se les busca la oficial en segundo plano, de a 20, una bajada a la vez y sin trabar nada: al
Worker van solo título, autor e ISBN (POST /libros/portadas) y la imagen la sirve el mismo Worker (GET /libros/portada/…).
Queda en disco y se usa en vez del respaldo; la portada propia buena se queda. En el ⋮: «Usar la portada oficial» y
«Buscar portada otra vez»; al mantener el dedo: «Buscar portadas de toda la biblioteca». El orden: lo que Juan eligió;
si no, la propia buena, la oficial y, si no hay ninguna, la de respaldo.
#1170 T7 · Mis libros (Juan, 2-dic-2026): en un Kindle de familia los libros que su dueña sube a su carpeta de Drive llegan
solos a documents/Mis libros (tablero_mislibros.lua) y aquí se ven como todos los demás; arriba, «Bajando 2 de 5» mientras
llegan, y la biblioteca se arma otra vez cuando llega uno.
Lo marcado «-- PROBAR EN EL KINDLE» no se pudo confirmar leyendo el código de KOReader.
--]]

local Blitbuffer = require("ffi/blitbuffer")
local ButtonDialog = require("ui/widget/buttondialog")
local ConfirmBox = require("ui/widget/confirmbox")
local Device = require("device")
local Font = require("ui/font")
local Geom = require("ui/geometry")
local GestureRange = require("ui/gesturerange")
local ImageWidget = require("ui/widget/imagewidget")
local InfoMessage = require("ui/widget/infomessage")
local InputContainer = require("ui/widget/container/inputcontainer")
local InputDialog = require("ui/widget/inputdialog")
local TextBoxWidget = require("ui/widget/textboxwidget")
local TextWidget = require("ui/widget/textwidget")
local UIManager = require("ui/uimanager")
local Biblio = require("tablero_biblio")
local Comun = require("tablero_comun")
local D = require("tablero_dibujo")
local Red = require("tablero_red")
local Idioma = require("tablero_idioma")
local MisLibros = require("tablero_mislibros")   -- #1170 T7: los libros de su carpeta de Drive (Kindle de familia)
local Screen = Device.screen

-- Los grises (16 en el Paperwhite): fondo casi negro como el prototipo, texto blanco.
local FONDO = Blitbuffer.COLOR_GRAY_1
local HERO = Blitbuffer.COLOR_GRAY_2
local TARJETA = Blitbuffer.COLOR_GRAY_3
local PISTA = Blitbuffer.COLOR_GRAY_4
local APAGADO = Blitbuffer.COLOR_GRAY_7
local SUAVE = Blitbuffer.COLOR_GRAY_B
local CLARO = Blitbuffer.COLOR_GRAY_D
local BLANCO = Blitbuffer.COLOR_WHITE
local NEGRO = Blitbuffer.COLOR_BLACK

local Libros = InputContainer:extend{
    name = "tablero_libros",
    covers_fullscreen = true,
    app = nil,
}

function Libros:init()
    self.vivo = true
    self.dimen = Geom:new{ x = 0, y = 0, w = Screen:getWidth(), h = Screen:getHeight() }
    self.ges_events = {
        Toque = { GestureRange:new{ ges = "tap", range = function() return self.dimen end } },
        Mantener = { GestureRange:new{ ges = "hold", range = function() return self.dimen end } },
        Deslizar = { GestureRange:new{ ges = "swipe", range = function() return self.dimen end } },
    }
    self.pedidas = {}
    self.respaldos = {}   -- id → true si su portada se pintó de respaldo (el ⋮ ofrece «Usar la original»)
    self.fuentes = {}     -- id → "propia" | "oficial" | "respaldo": lo que se pintó (el ⋮ ofrece las otras)
    self.widgets, self.piezas, self.botones = {}, {}, {}
    self.b = Biblio.cargar()
    self.vista, self.pagina = "inicio", 1
    self:medir()
    self:armar()
    UIManager:nextTick(function() if self.vivo then self:clasificar(false) end end)
    -- Las portadas oficiales que falten, después de la clasificación (una bajada a la vez).
    self.oficial_inicio = function() if self.vivo then self:portadasOficiales{} end end
    UIManager:scheduleIn(2, self.oficial_inicio)
    MisLibros.quizas(self)   -- #1170 T7: en un Kindle de familia, los libros nuevos de su carpeta de Drive llegan solos
end

--- #1170 T7 · Mis libros (tablero_mislibros.lua): llegó un libro (se vuelve a leer la biblioteca) o cambió «Bajando k de n».
function Libros:alMisLibros(que)
    if not self.vivo then return end
    if que == "libro" then self.b = Biblio.cargar() end
    if self.vista == "inicio" or que == "libro" then self:rearmar() end
end

-- ── Medidas (en proporción a la pantalla) ──

local function cara(nombre, tam, respaldo)
    local ok, f = pcall(Font.getFace, Font, nombre, tam)
    if ok and f then return f end
    return Font:getFace(respaldo or "tfont", tam)
end

function Libros:medir()
    local W, H = self.dimen.w, self.dimen.h
    local L = { W = W, H = H }
    L.m = math.floor(math.min(W, H) * 0.03)
    L.g = math.floor(L.m * 0.6)
    -- El menú de la izquierda mide lo mismo que el del Hub (96 de 1024 de diseño: Comun.zonasMenu), para que no cambie
    -- al pasar del tablero a Libros, Enfoque o Ajustes (Juan, 5-dic-2026). De pie (sin menú del Hub), como antes.
    L.menu = W > H and Comun.zonasMenu(W, H) or nil
    L.MW = L.menu and (L.menu[1].x + L.menu[1].w) or math.floor(math.min(W, H) * 0.105)
    L.X0, L.X1 = L.MW + L.m, W - L.m
    L.nav = math.floor(H * 0.06)
    L.titulo_fila = math.floor(H * 0.045)
    L.prog = math.max(12, math.floor(H * 0.022))      -- la barra de avance y el % debajo de cada portada
    L.toque = 90                                      -- lo mínimo que se toca con el dedo en tinta (Libros A)
    self.L = L
    -- Serif para la colección y las portadas sin imagen (KOReader trae Noto Serif para leer). -- PROBAR EN EL KINDLE
    self.f = {
        menu = Font:getFace("cfont", 9),
        fila = Font:getFace("tfont", 16),
        ojo = Font:getFace("cfont", 10),
        coleccion = cara("NotoSerif-Bold.ttf", 26),
        desc = Font:getFace("cfont", 14),
        boton = Font:getFace("tfont", 14),
        pct = Font:getFace("cfont", 9),
        etiqueta = Font:getFace("tfont", 9),
        cabecera = Font:getFace("tfont", 19),
        nav = Font:getFace("cfont", 12),
        flecha = Font:getFace("tfont", 22),
        -- Libros A
        nombre = Font:getFace("tfont", 12),
        volver = Font:getFace("tfont", 16),
        buscar = Font:getFace("cfont", 15),
        total = Font:getFace("tfont", 17),
        total_sub = Font:getFace("cfont", 12),
        pie = Font:getFace("tfont", 17),
        pie_sub = Font:getFace("cfont", 12),
        pagina = Font:getFace("tfont", 16),
    }
end

-- ── Piezas: lo que paintTo pinta en orden ──

function Libros:pieza(f) self.piezas[#self.piezas + 1] = f end

function Libros:rect(x, y, w, h, color, r)
    x, y, w, h = math.floor(x), math.floor(y), math.floor(w), math.floor(h)
    self:pieza(function(bb, ox, oy)
        if r and r > 0 then bb:paintRoundedRect(ox + x, oy + y, w, h, color, r) else bb:paintRect(ox + x, oy + y, w, h, color) end
    end)
end

function Libros:borde(x, y, w, h, g, color, r)
    x, y, w, h = math.floor(x), math.floor(y), math.floor(w), math.floor(h)
    self:pieza(function(bb, ox, oy) bb:paintBorder(ox + x, oy + y, w, h, g, color, r) end)
end

--- Pone un widget en (x, y); alinear «centro»/«derecha» dentro de w (y centrado en h si se da).
function Libros:poner(widget, x, y, w, h, alinear)
    self.widgets[#self.widgets + 1] = widget
    local s = widget:getSize()
    local px, py = x, y
    if alinear == "centro" then px = x + math.floor((w - s.w) / 2)
    elseif alinear == "derecha" then px = x + w - s.w end
    if h then py = y + math.floor((h - s.h) / 2) end
    px, py = math.floor(px), math.floor(py)
    self:pieza(function(bb, ox, oy) widget:paintTo(bb, ox + px, oy + py) end)
    return s, px, py
end

function Libros:texto(t, f, color, ancho)
    return TextWidget:new{ text = t, face = f, fgcolor = color or BLANCO, max_width = ancho and math.floor(ancho) or nil }
end

function Libros:parrafo(t, f, ancho, lineas, fondo, color, alinear)
    local lh = math.ceil(f.size * 1.3)
    return TextBoxWidget:new{
        text = t, face = f, width = math.floor(ancho), alignment = alinear or "left",
        fgcolor = color or BLANCO, bgcolor = fondo or FONDO,
        height = lineas * lh + 2, height_overflow_show_ellipsis = true,
    }
end

--- Un lugar que se toca: accion al tocar, mantener (opcional) al mantener el dedo.
function Libros:boton(x, y, w, h, accion, mantener)
    self.botones[#self.botones + 1] = { g = Geom:new{ x = math.floor(x), y = math.floor(y), w = math.floor(w), h = math.floor(h) }, accion = accion, mantener = mantener }
end

function Libros:botonTexto(x, y, w, h, t, lleno, accion)
    local r = math.floor(h * 0.22)
    if lleno then self:rect(x, y, w, h, BLANCO, r) else self:borde(x, y, w, h, 2, CLARO, r) end
    self:poner(self:texto(t, self.f.boton, lleno and NEGRO or BLANCO), x, y, w, h, "centro")
    self:boton(x, y, w, h, accion)
end

-- ── Portadas ──

--- La imagen de la portada que llena w × h (recortada al centro, como CoverBrowser la guardó), o nil.
function Libros:imagen(libro, w, h)
    local BIM = Comun.bookinfo()
    if not BIM then return nil end
    local specs = { max_cover_w = math.max(w, math.ceil(h * 0.8)), max_cover_h = math.max(h, math.ceil(w * 1.6)) }
    local ok, bi = pcall(BIM.getBookInfo, BIM, libro.ruta, true)
    if not ok or not bi then self:pedir(libro.ruta, specs); return nil end
    local img
    if bi.cover_bb then
        local iw, ih = 0, 0
        pcall(function() iw, ih = bi.cover_bb:getWidth(), bi.cover_bb:getHeight() end)
        -- Muy chica (menos de la mitad de la tarjeta a lo ancho y a lo alto): estirada se vería borrosa → respaldo.
        local chiquita = iw > 0 and iw < w * 0.5 and ih < h * 0.5
        if bi.has_cover and not bi.ignore_cover and not chiquita then
            img = ImageWidget:new{ image = bi.cover_bb, width = w, height = h, scale_factor = 0, crop_to_fit = true }
        else
            bi.cover_bb:free()
        end
    end
    local chica = img and BIM.isCachedCoverInvalid and BIM.isCachedCoverInvalid(bi, specs)
    if not bi.cover_fetched or chica then self:pedir(libro.ruta, specs) end
    return img
end

function Libros:pedir(ruta, specs)
    if self.pedidas[ruta] then return end
    self.pedidas[ruta] = true
    self.por_pedir = self.por_pedir or {}
    self.por_pedir[#self.por_pedir + 1] = { filepath = ruta, cover_specs = specs }
end

--- Le pide a CoverBrowser las portadas que faltan (en segundo plano) y rearma la página cuando termina.
function Libros:pedirPortadas()
    local l = self.por_pedir
    self.por_pedir = nil
    local BIM = Comun.bookinfo()
    if not l or #l == 0 or not BIM or not BIM.extractInBackground then return end
    UIManager:nextTick(function()
        if not self.vivo then return end
        local ok, lanzado = pcall(BIM.extractInBackground, BIM, l)
        if not ok or not lanzado then return end
        local n = 0
        self.revisar = function()
            n = n + 1
            if not self.vivo then return end
            if BIM.isExtractingInBackground and BIM:isExtractingInBackground() and n < 60 then
                UIManager:scheduleIn(2, self.revisar)
            else
                self:armar()
                UIManager:setDirty(self, "full")
            end
        end
        UIManager:scheduleIn(2, self.revisar)
    end)
end

-- ── Portada de respaldo A (Juan, 29-nov): blanca, doble filete, adorno, título en serif que se ajusta, autor en versalitas ──

local AJUSTES, n_ajustes = {}, 0   -- lo ya medido (título y tamaño → líneas), para no medir en cada página

--- El ancho con que KOReader pintará «t» con la cara f.
function Libros:ancho(t, f)
    local w = TextWidget:new{ text = t, face = f }
    local a = w:getSize().w
    w:free()
    return a
end

--- Parte «t» en líneas de hasta maxw con la cara f. Devuelve las líneas y si cada palabra cabe sola en el ancho.
function Libros:partir(t, f, maxw)
    local k = "p|" .. t .. "|" .. maxw .. "|" .. tostring(f.hash or f.name) .. "|" .. tostring(f.size)
    local c = AJUSTES[k]
    if c then return c[1], c[2] end
    local lineas, actual, cabe = {}, nil, true
    for p in tostring(t):gmatch("%S+") do
        if self:ancho(p, f) > maxw then cabe = false end
        local prueba = actual and (actual .. " " .. p) or p
        if actual and self:ancho(prueba, f) > maxw then lineas[#lineas + 1] = actual; actual = p else actual = prueba end
    end
    if actual then lineas[#lineas + 1] = actual end
    if n_ajustes > 800 then AJUSTES, n_ajustes = {}, 0 end
    AJUSTES[k], n_ajustes = { lineas, cabe }, n_ajustes + 1
    return lineas, cabe
end

--- El tamaño más grande con que el título cabe: cada palabra en el ancho, hasta «lmax» líneas y el alto «maxh».
function Libros:ajustar(t, maxw, maxh, smax, smin, lmax)
    local k = "a|" .. t .. "|" .. maxw .. "|" .. maxh .. "|" .. smax .. "|" .. smin
    if AJUSTES[k] then return AJUSTES[k] end
    local r
    for s = smax, smin, -1 do
        local f = cara("NotoSerif-Bold.ttf", s)
        local lineas, cabe = self:partir(t, f, maxw)
        local paso = math.ceil(f.size * 1.1)
        if cabe and #lineas <= lmax and #lineas * paso <= maxh then r = { f = f, lineas = lineas, paso = paso }; break end
    end
    if not r then   -- ni con la letra más chica: las primeras líneas y la última se corta con «…»
        local f = cara("NotoSerif-Bold.ttf", smin)
        local paso = math.ceil(f.size * 1.1)
        local lineas = self:partir(t, f, maxw)
        local max = math.max(1, math.min(lmax, math.floor(maxh / paso)))
        if #lineas > max then
            local l = {}
            for i = 1, max - 1 do l[i] = lineas[i] end
            l[max] = table.concat(lineas, " ", max)
            lineas = l
        end
        r = { f = f, lineas = lineas, paso = paso }
    end
    AJUSTES[k], n_ajustes = r, n_ajustes + 1
    return r
end

--- La portada oficial ya bajada (Ronda 7) que llena w × h, o nil. Si el archivo no abre, se borra (se vuelve a buscar).
function Libros:imagenOficial(libro, w, h)
    local ruta = Biblio.oficial(libro.id)
    if not ruta then return nil end
    local ok, img = pcall(function()
        local im = ImageWidget:new{ file = ruta, width = w, height = h, scale_factor = 0, crop_to_fit = true }
        im:getSize()   -- la abre aquí: si está rota se sabe ya, no al pintar -- PROBAR EN EL KINDLE (JPEG de Open Library)
        return im
    end)
    if ok and img then return img end
    Biblio.olvidarOficial(libro.id)
    return nil
end

--- La imagen de un libro y de dónde salió: lo que Juan eligió en el ⋮ («respaldo», «original», «oficial»); si no, la
--- propia buena (nunca la primera página de un PDF), la oficial bajada y, si no hay, nil (la de respaldo).
function Libros:elegirImagen(libro, w, h)
    local modo = Biblio.portada(libro.id)
    if modo == "respaldo" then return nil end
    if modo == "oficial" then
        local img = self:imagenOficial(libro, w, h)
        if img then return img, "oficial" end
        modo = nil
    end
    if modo == "original" or not libro.pdf then
        local img = self:imagen(libro, w, h)
        if img then return img, "propia" end
    end
    local img = self:imagenOficial(libro, w, h)
    if img then return img, "oficial" end
    return nil
end

--- La portada de respaldo A en (x, y) de w × h (medidas en proporción a la maqueta de 140 × 200).
function Libros:respaldo(libro, x, y, w, h)
    local k = w / 140
    local function e(v) return math.max(1, math.floor(v * k + 0.5)) end
    self:rect(x, y, w, h, BLANCO)
    local m1, m2 = e(7), e(10.5)
    self:borde(x + m1, y + m1, w - 2 * m1, h - 2 * m1, math.max(2, e(1.6)), NEGRO)
    self:borde(x + m2, y + m2, w - 2 * m2, h - 2 * m2, 1, NEGRO)
    -- el adorno: raya corta con un rombo al centro
    local cx, ay = x + math.floor(w / 2), y + math.floor(h * 0.13)
    self:rect(cx - e(14), ay, 2 * e(14), math.max(1, e(1.2)), NEGRO)
    local rr = math.max(3, e(4.5))
    self:pieza(function(bb, ox, oy) D.rombo(bb, ox + cx, oy + ay, rr, NEGRO) end)
    -- el título, del tamaño más grande que cabe, centrado en su bloque
    local maxw, bt, bh = w - e(32), y + math.floor(h * 0.2), math.floor(h * 0.56)
    local A = self:ajustar(libro.titulo, maxw, bh, math.max(9, math.floor(w * 0.15)), math.max(8, math.floor(w * 0.075)), 5)
    local ws = {}
    for i, l in ipairs(A.lineas) do ws[i] = TextWidget:new{ text = l, face = A.f, fgcolor = NEGRO, max_width = maxw } end
    local th = ws[1] and ws[1]:getSize().h or 0
    local ty = bt + math.floor((bh - ((#ws - 1) * A.paso + th)) / 2)
    for i, wd in ipairs(ws) do self:poner(wd, x, ty + (i - 1) * A.paso, w, nil, "centro") end
    -- la raya chica y el autor en versalitas (o «ARCHIVO 2CCF7AB2» si el título era un hash)
    self:rect(cx - e(12), y + math.floor(h * 0.8), 2 * e(12), math.max(1, e(1.2)), NEGRO)
    local a = libro.hash and Idioma.t("ARCHIVO {hash}", { hash = Biblio.mayusculas(libro.hash) }) or Biblio.mayusculas(libro.autor or "")
    if a ~= "" and h > 90 then
        local fa = cara("NotoSerif-Regular.ttf", math.max(6, math.floor(w * 0.05 + 0.5)), "cfont")
        local aw = w - e(30)
        if self:ancho(a, fa) > aw then a = a:match("^(.-),") or a:match("^(.-) Y ") or a end   -- varios autores: el primero
        local t = TextWidget:new{ text = a, face = fa, fgcolor = NEGRO, max_width = aw }
        self:poner(t, x, y + math.floor(h * 0.895) - math.floor(t:getSize().h / 2), w, nil, "centro")
    end
end

--- Una portada en (x, y) de w × h sobre «fondo»; con su etiqueta, su ⋮ y su avance debajo (o.abajo: lo pone quien llama).
function Libros:portada(libro, x, y, w, h, o)
    o = o or {}
    local fondo = o.fondo or FONDO
    x, y, w, h = math.floor(x), math.floor(y), math.floor(w), math.floor(h)
    local img, fuente = self:elegirImagen(libro, w, h)
    if img then
        self:rect(x, y, w, h, TARJETA)
        self:poner(img, x, y)
        self.respaldos[libro.id] = nil
        self.fuentes[libro.id] = fuente
    else
        self:respaldo(libro, x, y, w, h)
        self.respaldos[libro.id] = true
        self.fuentes[libro.id] = "respaldo"
    end
    local r = math.max(4, math.floor(w * 0.07))
    self:pieza(function(bb, ox, oy) D.esquinas(bb, ox + x, oy + y, w, h, r, fondo) end)
    -- La etiqueta blanca abajo al centro.
    local et = o.etiqueta
    if et then
        local t = self:texto(et, self.f.etiqueta, NEGRO)
        local ts = t:getSize()
        local ew = math.min(w - 8, ts.w + 14)
        local eh = ts.h + 2
        local ex, ey = x + math.floor((w - ew) / 2), y + h - eh - 6
        self:rect(ex, ey, ew, eh, BLANCO, math.floor(eh / 3))
        self:poner(t, ex, ey, ew, eh, "centro")
    end
    -- El ⋮ arriba a la derecha.
    local mr = math.max(9, math.floor(w * 0.1))
    local mx, my = x + w - mr - 5, y + mr + 5
    self:pieza(function(bb, ox, oy) D.mas(bb, ox + mx, oy + my, mr, TARJETA, BLANCO) end)
    -- El avance: barra fina y % chico (discreto pero visible).
    local av = libro.avance
    if av and av > 0 and not o.abajo then
        local pct = av >= Biblio.TERMINADO and "100 %" or (math.floor(av * 100 + 0.5) .. " %")
        local t = self:texto(pct, self.f.pct, SUAVE)
        local tw = t:getSize().w
        local by = y + h + math.floor(self.L.prog * 0.4)
        local bw = math.max(10, w - tw - 6)
        self:rect(x, by, bw, 3, PISTA)
        self:rect(x, by, math.max(3, math.floor(bw * math.min(1, av))), 3, BLANCO)
        self:poner(t, x + bw + 6, by - math.floor(t:getSize().h / 2) + 1)
    end
    local menu = function() self:menuLibro(libro) end
    local mt = math.max(2 * mr + 10, math.min(60, math.floor(w * 0.45)))   -- el ⋮ se toca más grande de lo que se ve
    self:boton(x + w - mt, y, mt, mt, menu, menu)   -- el ⋮ (va primero: gana al toque de la portada)
    self:boton(x, y, w, h, function() self.app:abrirLibro(libro.ruta) end, menu)
end

-- ── Menú de la izquierda: el MISMO del tablero (Comun.TIRAS), con esta pantalla marcada ──

local TIRA_VIEJA = 12 * 3600   -- la tira del Hub se pide otra vez cada tanto (y al cambiar las etiquetas del perfil)
local MENU_FONDO, MENU_SEL = Blitbuffer.COLOR_GRAY_2, Blitbuffer.COLOR_GRAY_E   -- los grises de ktMenu_ del Hub (34 y 238)

local function be32(t, i) local a, b, c, d = t:byte(i, i + 3); return ((a * 256 + b) * 256 + c) * 256 + d end

--- Los renglones del menú: los del Hub (acostada) o, de pie, la pantalla en partes iguales. El primero llega hasta arriba
--- y el último hasta abajo: un toque en el borde también cuenta.
function Libros:filasMenu()
    local L, filas = self.L, {}
    if L.menu then
        for i, z in ipairs(L.menu) do
            local y0 = i == 1 and 0 or z.y
            local y1 = i == #L.menu and L.H or z.y + z.h
            filas[i] = { id = z.id, y = y0, h = y1 - y0, cy = z.y + z.h / 2, ih = z.h }
        end
    else
        local ih = L.H / #Comun.MENU
        for i, id in ipairs(Comun.MENU) do
            local y0, y1 = math.floor((i - 1) * ih), math.floor(i * ih)
            filas[i] = { id = id, y = y0, h = y1 - y0, cy = (i - 0.5) * ih, ih = ih }
        end
    end
    return filas
end

function Libros:armarMenu()
    local L = self.L
    local sel = self.menu_sel or "libros"
    local filas = self:filasMenu()
    if not self:pintarTira(sel) then self:dibujarMenu(sel, filas) end
    for _, f in ipairs(filas) do
        self:boton(0, f.y, L.MW, f.h, function() self:menuIr(f.id) end)
        self.botones[#self.botones].id = f.id
    end
    self:pedirTira(sel)
end

--- ¿La tira guardada es de este tamaño de pantalla? Devuelve su ancho y alto, o nil (no está, no es PNG o es de otra
--- pantalla o de otro giro).
function Libros:tiraSirve(ruta)
    local L = self.L
    local t = Comun.leerArchivo(ruta)
    if not t or #t < 24 or t:sub(1, 8) ~= "\137PNG\r\n\26\n" or t:sub(13, 16) ~= "IHDR" then return nil end
    local w, h = be32(t, 17), be32(t, 21)
    if math.abs(w - L.MW) > 1 or h ~= L.H then return nil end
    return w, h
end
--- La tira del Hub guardada (Comun.archivoTira), si es de este tamaño de pantalla. Devuelve true si la pintó.
function Libros:pintarTira(sel)
    local L = self.L
    if not L.menu or not Comun.TIRAS[sel] then return false end
    local ruta = Comun.archivoTira(sel)
    local w, h = self:tiraSirve(ruta)
    if not w then return false end
    local ok, img = pcall(function()
        local i = ImageWidget:new{ file = ruta, file_do_cache = false, width = w, height = h, scale_factor = 1 }
        i:getSize()
        return i
    end)
    if not ok or not img then return false end
    self.widgets[#self.widgets + 1] = img
    self:rect(0, 0, L.MW, L.H, MENU_FONDO)
    self:pieza(function(bb, ox, oy) img:paintTo(bb, ox, oy) end)
    return true
end

--- Sin la tira del Hub (antes de la primera bajada o sin red): el menú con la misma medida y los grises del Hub.
function Libros:dibujarMenu(sel, filas)
    local L = self.L
    self:rect(0, 0, L.MW, L.H, MENU_FONDO)
    local U = L.menu and (L.MW / 96) or 1
    for _, f in ipairs(filas) do
        local si = f.id == sel
        local cy = math.floor(f.cy - f.ih * 0.12)
        if si then self:rect(math.floor(8 * U), math.floor(f.cy - f.ih / 2 + 6 * U), L.MW - math.floor(16 * U), math.floor(f.ih - 12 * U), MENU_SEL, math.floor(16 * U)) end
        local c = si and FONDO or CLARO
        local s = math.floor(math.min(L.MW, f.ih) * 0.15)
        local cx, id = math.floor(L.MW / 2), f.id
        self:pieza(function(bb, ox, oy) D.icono(bb, id, ox + cx, oy + cy, s, c) end)
        self:poner(self:texto(Comun.nombre(id), self.f.menu, si and FONDO or SUAVE, L.MW - 6), 0, math.floor(f.cy + f.ih * 0.18), L.MW, nil, "centro")
    end
end

--- Pide al Hub la tira del menú con esta pantalla marcada (si no está o es vieja). Una bajada a la vez: si la red está
--- ocupada, se prueba la próxima vez que se arme la pantalla.
function Libros:pedirTira(sel)
    local L = self.L
    if not L.menu or not Comun.TIRAS[sel] or self.tira_pedida then return end
    local ruta = Comun.archivoTira(sel)
    local t = require("libs/libkoreader-lfs").attributes(ruta, "modification")
    if t and os.time() - t < TIRA_VIEJA and self:tiraSirve(ruta) then return end
    local cfg = Comun.config()
    if not cfg then return end
    local lanzado = Red.bajar{
        url = cfg.puente .. "?ancho=" .. math.min(L.W, L.H) .. "&alto=" .. math.max(L.W, L.H),
        cabeceras = Red.cabecerasWorker(cfg, { ["X-Kindle-Vista"] = "menu", ["X-Kindle-Horizontal"] = "1", ["X-Kindle-Menu"] = sel }),
        destino = ruta,
        tipo = "png",
        alListo = function(ok)
            if ok and self.vivo then
                self:armar()
                UIManager:setDirty(self, "ui", Geom:new{ x = self.dimen.x, y = self.dimen.y, w = L.MW, h = L.H })
            end
        end,
    }
    if lanzado then self.tira_pedida = true end
end

--- Una opción del menú de la izquierda: Inicio = el tablero; Libros y Enfoque son del Kindle; lo demás, las pantallas
--- que dibuja el Hub (tablero_pantalla.lua con esa vista).
function Libros:menuIr(id)
    if id == (self.menu_sel or "libros") then
        if self.ir then self:ir("inicio") end
    elseif id == "inicio" then self.app:abrirTablero()
    elseif id == "libros" then self.app:abrirLibros()
    elseif id == "enfoque" then self.app:abrirEnfoque()
    else self.app:abrirVista(id) end
end

-- ── Vistas ──

function Libros:liberar()
    for _, w in ipairs(self.widgets) do pcall(function() w:free() end) end
    self.widgets, self.piezas, self.botones = {}, {}, {}
end

function Libros:ir(vista, o)
    self.vista, self.pagina = vista, 1
    self.grilla = o
    self:armar()
    UIManager:setDirty(self, "full")
end

function Libros:armar()
    self:liberar()
    local L = self.L
    self:rect(0, 0, L.W, L.H, FONDO)
    self.paginas = 1
    self.nav_propio = false
    if self.vista == "grilla" and self.grilla then self:armarGrilla()
    elseif self.vista == "listas" then self:armarListas()
    else self.vista = "inicio"; self:armarInicio() end
    if not self.nav_propio then self:armarNav() end
    self:armarMenu()
    self:pedirPortadas()
end

--- Una fila: el nombre (tocarlo la abre entera) y las portadas que quepan.
function Libros:fila(f, y, h, fondo)
    local L = self.L
    fondo = fondo or FONDO
    local ts = self:poner(self:texto(f.titulo .. "  ›", self.f.fila, BLANCO, L.X1 - L.X0), L.X0, y)
    self:boton(L.X0, y, math.max(ts.w, 60), L.titulo_fila, f.abrir or function() self:ir("grilla", { titulo = f.titulo, libros = f.libros, lista = f.lista, por_leer = f.por_leer, sub = f.lista and self:subLista(f.lista) or nil }) end)
    local cy = y + L.titulo_fila
    local ch = h - L.titulo_fila - L.prog
    if f.tipo == "top" then return self:filaTop(f, cy, ch, fondo) end
    local cw = math.floor(ch * 0.69)
    local n = math.max(1, math.floor((L.X1 - L.X0 + L.g) / (cw + L.g)))
    for i = 1, math.min(n, #f.libros) do
        local x = f.libros[i]
        self:portada(x, L.X0 + (i - 1) * (cw + L.g), cy, cw, ch, { fondo = fondo, etiqueta = f.sin_etiqueta ~= true and Biblio.etiqueta(x, f.por_leer) or nil })
    end
end

--- «Lo más leído»: 4 puestos con el número grande contorneado y la portada encima, un poco a la derecha.
function Libros:filaTop(f, cy, ch, fondo)
    local L = self.L
    local iw = math.floor((L.X1 - L.X0 + L.g) / 4) - L.g
    local cw = math.min(math.floor(ch * 0.66), math.floor(iw * 0.62))
    local num = Font:getFace("tfont", math.max(20, math.floor(ch * 0.62 / 1.3)))
    for i = 1, math.min(4, #f.libros) do
        local x0 = L.X0 + (i - 1) * (iw + L.g)
        local borde = self:texto(tostring(i), num, SUAVE)
        local relleno = self:texto(tostring(i), num, fondo)
        self.widgets[#self.widgets + 1] = borde
        self.widgets[#self.widgets + 1] = relleno
        local s = borde:getSize()
        local nx, ny = x0 + 3, cy + ch - s.h + math.floor(s.h * 0.12)
        self:pieza(function(bb, ox, oy) D.contorneado(bb, borde, relleno, ox + nx, oy + ny, 3) end)
        self:portada(f.libros[i], x0 + iw - cw, cy, cw, ch, { fondo = fondo })
    end
end

function Libros:armarInicio()
    local L = self.L
    local filas = Biblio.filas(self.b)
    self.filas = filas
    self.paginas = 1 + math.ceil(math.max(0, #filas - 1) / 3)
    if self.pagina > self.paginas then self.pagina = self.paginas end
    if #self.b.libros == 0 then
        self:poner(self:parrafo(Idioma.t("No encontré libros en la carpeta documents del Kindle (EPUB o PDF)."), self.f.desc, L.X1 - L.X0, 2, FONDO, CLARO, "center"), L.X0, math.floor(L.H * 0.42))
        return
    end
    if self.pagina == 1 then
        local hh = math.floor(L.H * 0.6)
        self:armarColeccion(hh)
        if filas[1] then self:fila(filas[1], hh + math.floor(L.g * 1.2), L.H - hh - L.nav - L.g) end
    else
        local desde = 2 + (self.pagina - 2) * 3
        local alto = L.H - L.nav - L.m
        local fh = math.floor(alto / 3)
        for k = 0, 2 do
            local f = filas[desde + k]
            if f then self:fila(f, math.floor(L.m * 0.7) + k * fh, fh - L.g) end
        end
    end
end

--- B: la colección a la izquierda y 4 portadas altas a la derecha, sobre gris oscuro liso (un fondo desenfocado
--- dejaría manchas en la tinta).
function Libros:armarColeccion(hh)
    local L = self.L
    local c = Biblio.coleccion(self.b)
    self:rect(L.MW, 0, L.W - L.MW, hh, HERO)
    -- KOReader › (salir), discreto arriba a la derecha
    local k = self:texto("KOReader  ›", self.f.nav, SUAVE)
    local ks = k:getSize()
    self:poner(k, L.X1 - ks.w, math.floor(L.m * 0.5))
    self:boton(L.X1 - ks.w - L.m, 0, ks.w + 2 * L.m, ks.h + L.m, function() self.app:salir() end)
    -- #1170 T7: «Bajando 2 de 5» a la izquierda de «KOReader ›» mientras llegan libros de su carpeta de Drive
    local baj = MisLibros.texto()
    if baj then
        local bt = self:texto(baj, self.f.nav, SUAVE)
        self:poner(bt, L.X1 - ks.w - 2 * L.m - bt:getSize().w, math.floor(L.m * 0.5))
    end
    -- Izquierda: COLECCIÓN
    local lw = math.floor((L.X1 - L.X0) * 0.36)
    local lx = L.X0
    local y = math.floor(hh * 0.2)
    local s = self:poner(self:texto(Idioma.t("COLECCIÓN"), self.f.ojo, SUAVE), lx, y, lw, nil, "centro")
    y = y + s.h + math.floor(L.g * 0.8)
    s = self:poner(self:parrafo(c.titulo, self.f.coleccion, lw, 3, HERO, BLANCO, "center"), lx, y)
    y = y + s.h + L.g
    self:rect(lx + math.floor(lw * 0.25), y, math.floor(lw * 0.5), 1, APAGADO)
    y = y + L.g
    if c.descripcion and c.descripcion ~= "" then
        s = self:poner(self:parrafo(c.descripcion, self.f.desc, lw, 2, HERO, CLARO, "center"), lx, y)
        y = y + s.h + L.g
    end
    local bh = math.max(40, math.floor(L.H * 0.06))
    local bw = math.floor((lw - L.g) / 2)
    y = math.min(y + math.floor(L.g * 0.5), hh - bh - L.m)
    self:botonTexto(lx, y, bw, bh, Idioma.t("Ver todo"), true, function() self:verTodo() end)
    self:botonTexto(lx + bw + L.g, y, bw, bh, Idioma.t("Listas"), false, function() self:ir("listas") end)
    -- Derecha: 4 portadas altas
    local ax = lx + lw + L.m
    local cw = math.floor((L.X1 - ax - 3 * L.g) / 4)
    local top = math.floor(L.m * 0.5) + ks.h + L.g
    local ch = math.min(hh - top - L.prog - L.g, math.floor(cw * 2.3))
    for i = 1, math.min(4, #c.libros) do
        local x = c.libros[i]
        self:portada(x, ax + (i - 1) * (cw + L.g), top, cw, ch, { fondo = HERO, etiqueta = Biblio.etiqueta(x, true) })
    end
end

function Libros:cabecera(titulo, sub, derecha)
    local L = self.L
    local bh = math.max(38, math.floor(L.H * 0.055))
    local y = math.floor(L.m * 0.6)
    local bw = math.floor(L.W * 0.12)
    self:botonTexto(L.X0, y, bw, bh, Idioma.t("‹  Libros"), false, function() if self.vista == "grilla" and self.grilla and self.grilla.desde_listas then self:ir("listas") else self:ir("inicio") end end)
    local tx = L.X0 + bw + L.m
    local s = self:poner(self:texto(titulo, self.f.cabecera, BLANCO, L.X1 - tx - 260), tx, y, nil, bh)
    if sub then self:poner(self:texto(sub, self.f.nav, SUAVE), tx + s.w + L.g, y, nil, bh) end
    local x = L.X1
    for _, d in ipairs(derecha or {}) do
        local t = self:texto(d[1], self.f.boton, BLANCO)
        local w = t:getSize().w + 2 * L.m
        t:free()
        x = x - w
        self:botonTexto(x, y, w, bh, d[1], false, d[2])
        x = x - L.g
    end
    return y + bh + L.m
end

--- Libros A: toda la biblioteca (o una lista, una fila o lo buscado) en cuadrícula, página por página.
function Libros:armarGrilla()
    local L, G = self.L, self.grilla
    self.nav_propio = true
    local n = #G.libros
    local y0 = self:cabeceraBusqueda(G, n)
    local cols = L.W > L.H and 6 or 4
    local cw = math.floor((L.X1 - L.X0 - (cols - 1) * L.g) / cols)
    local lp = math.ceil(self.f.nombre.size * 1.25)
    local abajo = math.floor(L.g * 0.6) + 2 * lp + math.ceil(lp * 0.25) + self.f.pct.size + L.g   -- nombre y avance
    local alto = L.H - L.toque - math.floor(L.m * 0.3) - y0
    -- tantas filas como quepan con portadas de al menos 1,3 × su ancho (acostado: 2; de pie: 3), hasta 1 ÷ 0,7
    local filas = math.max(1, math.floor(alto / (math.floor(cw * 1.3) + abajo)))
    local fh = math.floor(alto / filas)
    local ch = math.max(40, math.min(math.floor(cw / 0.7), fh - abajo))
    local por = cols * filas
    self.paginas = math.max(1, math.ceil(n / por))
    if self.pagina > self.paginas then self.pagina = self.paginas end
    if n == 0 then
        local t = G.busqueda and Idioma.t("No encontré «{q}» en tu biblioteca. Prueba con otra palabra.", { q = G.busqueda })
            or (G.lista and Idioma.t("Esta lista está vacía. Agrega libros desde el ⋮ de una portada.") or Idioma.t("No hay libros aquí."))
        self:poner(self:parrafo(t, self.f.desc, L.X1 - L.X0, 2, FONDO, CLARO, "center"), L.X0, y0 + L.m * 3)
    end
    for i = 1, por do
        local x = G.libros[(self.pagina - 1) * por + i]
        if not x then break end
        local c, f = (i - 1) % cols, math.floor((i - 1) / cols)
        self:portadaGrilla(x, L.X0 + c * (cw + L.g), y0 + f * fh, cw, ch)
    end
    self:pieGrilla(G, n)
end

--- En la cuadrícula: la portada y, debajo, el nombre (2 líneas como mucho) y el avance, o «Terminado».
function Libros:portadaGrilla(libro, x, y, w, h)
    local L = self.L
    self:portada(libro, x, y, w, h, { abajo = true })
    local f = self.f.nombre
    local lp = math.ceil(f.size * 1.25)
    local lineas = self:partir(Biblio.nombre(libro), f, w)
    if #lineas > 2 then lineas = { lineas[1], table.concat(lineas, " ", 2) } end   -- la segunda se corta con «…»
    local ny = y + h + math.floor(L.g * 0.6)
    for i, l in ipairs(lineas) do self:poner(self:texto(l, f, BLANCO, w), x, ny + (i - 1) * lp) end
    local yb = ny + #lineas * lp + math.ceil(lp * 0.25)
    local av = libro.avance
    if av and av >= Biblio.TERMINADO then
        self:poner(self:texto(Idioma.t("Terminado"), self.f.pct, CLARO), x, yb - 2)
    elseif av and av > 0 then
        local t = self:texto(math.floor(av * 100 + 0.5) .. " %", self.f.pct, CLARO)
        local ts = t:getSize()
        local bw = math.max(10, w - ts.w - 10)
        local by = yb + math.floor(ts.h / 2) - 2
        self:rect(x, by, bw, 4, PISTA, 2)
        self:rect(x, by, math.max(4, math.floor(bw * math.min(1, av))), 4, BLANCO, 2)
        self:poner(t, x + w - ts.w, yb)
    end
end

--- Arriba: «‹ Libros», el buscador blanco con lupa (y la ✕ si hay búsqueda) y el total. Todo se toca hasta y0 (≥ 90 px).
function Libros:cabeceraBusqueda(G, n)
    local L = self.L
    local y, hh = math.floor(L.m * 0.6), math.max(56, math.floor(L.H * 0.095))
    local zona = math.max(L.toque, y + hh + math.floor(L.m * 0.6))
    local cy = y + math.floor(hh / 2)
    -- ‹ Libros
    local bw = math.max(110, math.floor(hh * 1.65))
    self:borde(L.X0, y, bw, hh, 2, BLANCO, math.floor(hh * 0.22))
    local fs = math.max(6, math.floor(hh * 0.15))
    self:pieza(function(bb, ox, oy) D.flecha(bb, ox + L.X0 + math.floor(bw * 0.2), oy + cy, fs, BLANCO, "izq", 3) end)
    self:poner(self:texto(Idioma.t("Libros"), self.f.volver, BLANCO), L.X0 + math.floor(bw * 0.32), y, nil, hh)
    self:boton(L.X0, 0, bw, zona, function()
        if G.desde_listas then self:ir("listas") else self:ir("inicio") end
    end)
    -- El total a la derecha
    local num = self:texto(tostring(n), self.f.total, BLANCO)
    local sub = self:texto(G.busqueda and (n == 1 and Idioma.t("resultado") or Idioma.t("resultados")) or (n == 1 and Idioma.t("libro") or Idioma.t("libros")), self.f.total_sub, CLARO)
    local ns, ss = num:getSize(), sub:getSize()
    local tw = math.max(ns.w, ss.w)
    local ty = cy - math.floor((ns.h + ss.h) / 2) + 2
    self:poner(num, L.X1 - tw, ty, tw, nil, "derecha")
    self:poner(sub, L.X1 - tw, ty + ns.h - 4, tw, nil, "derecha")
    -- El buscador
    local sx = L.X0 + bw + math.floor(L.m * 0.7)
    local sw = L.X1 - tw - L.m - sx
    self:rect(sx, y, sw, hh, BLANCO, math.floor(hh / 2))
    local lr = math.max(6, math.floor(hh * 0.15))
    local lx = sx + math.floor(hh * 0.55)
    self:pieza(function(bb, ox, oy) D.lupa(bb, ox + lx, oy + cy - math.floor(lr * 0.3), lr, NEGRO, 3) end)
    local tx = sx + math.floor(hh * 1.05)
    local cruz = G.busqueda and math.max(L.toque, math.floor(hh * 1.1)) or 0
    local t = G.busqueda and self:texto(G.busqueda, self.f.buscar, NEGRO, sx + sw - tx - cruz)
        or self:texto(Idioma.t("Buscar por título o autor"), self.f.buscar, PISTA, sx + sw - tx - math.floor(hh * 0.4))
    self:poner(t, tx, y, nil, hh)
    if G.busqueda then
        local xc = sx + sw - math.floor(hh * 0.55)
        local cs = math.max(5, math.floor(hh * 0.11))
        self:pieza(function(bb, ox, oy) D.cruz(bb, ox + xc, oy + cy, cs, NEGRO, 3) end)
        self:boton(sx + sw - cruz, 0, cruz, zona, function() self:verTodo() end)   -- va antes: gana al toque del buscador
    end
    self:boton(sx, 0, sw, zona, function() self:buscar() end)
    return y + hh + math.floor(L.m * 0.65)
end

--- Abajo: dónde estás («Toda tu biblioteca · lo último leído primero») y ‹ 1 / N › de 90 px.
function Libros:pieGrilla(G, n)
    local L = self.L
    local bs = L.toque
    local by = L.H - bs - math.floor(L.m * 0.3)
    local hay = self.paginas > 1
    local xd = L.X1 - bs
    local xt = xd - bs
    local xa = xt - bs
    local fin = hay and xa or (L.X1 + L.m)
    if hay then
        local antes, despues = self.pagina > 1, self.pagina < self.paginas
        local r = math.floor(bs * 0.24)
        local fs = math.floor(bs * 0.17)
        self:borde(xa, by, bs, bs, 2, antes and BLANCO or APAGADO, r)
        self:pieza(function(bb, ox, oy) D.flecha(bb, ox + xa + math.floor(bs / 2), oy + by + math.floor(bs / 2), fs, antes and BLANCO or APAGADO, "izq", 4) end)
        self:poner(self:texto(self.pagina .. " / " .. self.paginas, self.f.pagina, BLANCO), xt, by, bs, bs, "centro")
        if despues then self:rect(xd, by, bs, bs, BLANCO, r) else self:borde(xd, by, bs, bs, 2, APAGADO, r) end
        self:pieza(function(bb, ox, oy) D.flecha(bb, ox + xd + math.floor(bs / 2), oy + by + math.floor(bs / 2), fs, despues and NEGRO or APAGADO, "der", 4) end)
        if antes then self:boton(xa, by, bs, bs, function() self:irA(self.pagina - 1) end) end
        if despues then self:boton(xd, by, bs, bs, function() self:irA(self.pagina + 1) end) end
    end
    -- «⋮ Lista» si es una lista
    if G.lista then
        local lw = math.floor(bs * 1.7)
        fin = fin - L.m - lw
        self:botonTexto(fin, by, lw, bs, Idioma.t("⋮  Lista"), false, function() self:menuLista(G.lista) end)
    end
    local maxw = fin - L.m - L.X0
    local titulo = G.titulo
    if G.busqueda then
        titulo = n == 0 and Idioma.t("Nada para «{q}»", { q = G.busqueda }) or n == 1 and Idioma.t("1 resultado para «{q}»", { q = G.busqueda })
            or Idioma.t("{n} resultados para «{q}»", { n = n, q = G.busqueda })
    end
    local t1 = self:texto(titulo, self.f.pie, BLANCO, maxw)
    local t2 = G.sub and self:texto(G.sub, self.f.pie_sub, CLARO, maxw)
    local h1, h2 = t1:getSize().h, t2 and t2:getSize().h or 0
    local ty = by + math.floor((bs - h1 - h2) / 2)
    self:poner(t1, L.X0, ty)
    if t2 then self:poner(t2, L.X0, ty + h1) end
end

function Libros:subLista(l)
    return l.sugerida and Idioma.t("Lista sugerida por el Hub") or Idioma.t("Tu lista")
end

function Libros:verTodo()
    self:ir("grilla", { titulo = Idioma.t("Toda tu biblioteca"), libros = self.b.libros, sub = Idioma.t("lo último leído primero") })
end

--- El buscador: el teclado de KOReader; filtra la biblioteca por título o autor, sin red, sin tildes ni mayúsculas.
function Libros:buscar()
    local G = self.vista == "grilla" and self.grilla
    self:pedirNombre(Idioma.t("Buscar en tu biblioteca"), G and G.busqueda or "", function(q) self:mostrarBusqueda(q) end, Idioma.t("Título o autor"), Idioma.t("Buscar"))
end

function Libros:mostrarBusqueda(q)
    q = tostring(q or ""):gsub("%s+", " "):gsub("^ ", ""):gsub(" $", "")
    if q == "" then return self:verTodo() end
    self:ir("grilla", { titulo = Idioma.t("Toda tu biblioteca"), libros = Biblio.buscar(self.b.libros, q), busqueda = q, sub = Idioma.t("lo último leído primero") })
end

function Libros:armarListas()
    local L = self.L
    local listas = Biblio.listas()
    local y0 = self:cabecera(Idioma.t("Listas"), #listas == 1 and Idioma.t("1 lista") or Idioma.t("{n} listas", { n = #listas }),
        { { Idioma.t("Reclasificar"), function() self:clasificar(true) end }, { Idioma.t("+  Nueva lista"), function() self:nuevaLista() end } })
    if #listas == 0 then
        self:poner(self:parrafo(Idioma.t("Todavía no hay listas. Crea una con «+ Nueva lista» o desde el ⋮ de una portada; el Hub también sugiere listas por tema."), self.f.desc, L.X1 - L.X0, 3, FONDO, CLARO, "center"), L.X0, y0 + L.m * 3)
        return
    end
    local por = 2
    self.paginas = math.max(1, math.ceil(#listas / por))
    if self.pagina > self.paginas then self.pagina = self.paginas end
    local fh = math.floor((L.H - L.nav - y0) / por)
    for k = 1, por do
        local l = listas[(self.pagina - 1) * por + k]
        if not l then break end
        local y = y0 + (k - 1) * fh
        local libros = Biblio.deIds(l.libros, self.b.por_id)
        -- tocar el nombre abre la lista entera (y «‹ Libros» vuelve aquí); a la derecha, su ⋮ y si es sugerida
        self:fila({ titulo = l.nombre .. " · " .. #libros, libros = libros, lista = l,
            abrir = function() self:ir("grilla", { titulo = l.nombre, libros = libros, lista = l, desde_listas = true, sub = self:subLista(l) }) end }, y, fh - L.g)
        local x = L.X1
        local m = self:texto("⋮", self.f.fila, BLANCO)
        local ms = m:getSize()
        self:poner(m, x - ms.w - 6, y)
        self:boton(x - 60, y - 6, 60, L.titulo_fila + 6, function() self:menuLista(l) end)
        if l.sugerida then
            local t = self:texto(Idioma.t("sugerida"), self.f.pct, SUAVE)
            local tw = t:getSize().w
            self:borde(x - 70 - tw - 16, y + 2, tw + 16, L.titulo_fila - 8, 1, APAGADO, math.floor((L.titulo_fila - 8) / 2))
            self:poner(t, x - 70 - tw - 16, y + 2, tw + 16, L.titulo_fila - 8, "centro")
        end
        if #libros == 0 then
            self:poner(self:texto(Idioma.t("Vacía: agrega libros desde el ⋮ de una portada."), self.f.desc, SUAVE), L.X0, y + L.titulo_fila + L.m)
        end
    end
end

--- Abajo a la derecha: ‹  2 / 4  › (también se pasa deslizando).
function Libros:armarNav()
    local L = self.L
    if self.paginas <= 1 then return end
    local bh = L.nav - 10
    local y = L.H - L.nav + 4
    local bw = math.floor(bh * 1.4)
    local antes, despues = self.pagina > 1, self.pagina < self.paginas
    local xd = L.X1 - bw
    local t = self:texto(self.pagina .. " / " .. self.paginas, self.f.nav, CLARO)
    local tw = t:getSize().w
    local xt = xd - L.m - tw
    local xa = xt - L.m - bw
    self:borde(xa, y, bw, bh, 2, antes and CLARO or PISTA, math.floor(bh / 2))
    self:poner(self:texto("‹", self.f.flecha, antes and BLANCO or PISTA), xa, y, bw, bh, "centro")
    self:poner(t, xt, y, nil, bh)
    self:borde(xd, y, bw, bh, 2, despues and CLARO or PISTA, math.floor(bh / 2))
    self:poner(self:texto("›", self.f.flecha, despues and BLANCO or PISTA), xd, y, bw, bh, "centro")
    if antes then self:boton(xa, y, bw, bh, function() self:irA(self.pagina - 1) end) end
    if despues then self:boton(xd, y, bw, bh, function() self:irA(self.pagina + 1) end) end
end

function Libros:irA(p)
    if p < 1 or p > (self.paginas or 1) or p == self.pagina then return end
    self.pagina = p
    self:armar()
    UIManager:setDirty(self, "full")   -- refresco completo: el fondo negro no deja sombras
end

-- ── Menús (⋮) ──

function Libros:rearmar()
    if not self.vivo then return end
    if self.grilla and self.grilla.lista then
        local l = Biblio.lista(self.grilla.lista.id)
        if l then self.grilla.libros = Biblio.deIds(l.libros, self.b.por_id); self.grilla.titulo = l.nombre; self.grilla.lista = l
        else self.vista = "listas"; self.grilla = nil end
    end
    self:armar()
    UIManager:setDirty(self, "full")
end

function Libros:menuLibro(libro)
    local d
    local botones = {
        { { text = Idioma.t("Leer"), callback = function() UIManager:close(d); self.app:abrirLibro(libro.ruta) end } },
        { { text = Idioma.t("Agregar a una lista…"), callback = function() UIManager:close(d); self:elegirLista(libro) end } },
    }
    -- La portada de este libro: la oficial, la original o la de respaldo (se guarda por libro), y buscar la oficial.
    local fuente = self.fuentes[libro.id] or (self.respaldos[libro.id] and "respaldo") or "propia"
    if fuente ~= "oficial" and Biblio.oficial(libro.id) then
        table.insert(botones, { { text = Idioma.t("Usar la portada oficial"), callback = function()
            UIManager:close(d); Biblio.elegirPortada(libro.id, "oficial"); self:rearmar()
        end } })
    end
    if fuente ~= "propia" then
        table.insert(botones, { { text = Idioma.t("Usar la original"), callback = function()
            UIManager:close(d)
            Biblio.elegirPortada(libro.id, "original")
            self.pedidas[libro.ruta] = nil
            self:rearmar()
            if self.fuentes[libro.id] ~= "propia" then
                local bi = self:infoLibro(libro)
                if type(bi) == "table" and bi.cover_fetched and not bi.has_cover then
                    local texto = self.fuentes[libro.id] == "oficial" and Idioma.t("Este libro no trae portada propia: se queda la oficial.")
                        or Idioma.t("Este libro no trae portada propia: se queda la de respaldo.")
                    UIManager:show(InfoMessage:new{ text = texto, timeout = 3 })
                end
            end
        end } })
    end
    if fuente ~= "respaldo" then
        table.insert(botones, { { text = Idioma.t("Usar portada de respaldo"), callback = function()
            UIManager:close(d); Biblio.elegirPortada(libro.id, "respaldo"); self:rearmar()
        end } })
    end
    if not libro.hash then
        table.insert(botones, { { text = Idioma.t("Buscar portada otra vez"), callback = function() UIManager:close(d); self:buscarOtraVez(libro) end } })
    end
    local G = self.vista == "grilla" and self.grilla
    if G and G.lista and Biblio.contiene(G.lista, libro.id) then
        table.insert(botones, { { text = Idioma.t("Quitar de «{lista}»", { lista = G.lista.nombre }), callback = function() UIManager:close(d); Biblio.alternar(G.lista.id, libro.id); self:rearmar() end } })
    end
    table.insert(botones, { { text = Idioma.t("Cerrar"), callback = function() UIManager:close(d) end } })
    d = ButtonDialog:new{ title = Biblio.nombre(libro), buttons = botones }
    UIManager:show(d)
end

function Libros:elegirLista(libro)
    local d
    local botones = {}
    for _, l in ipairs(Biblio.listas()) do
        local esta = Biblio.contiene(l, libro.id)
        table.insert(botones, { { text = esta and Idioma.t("Quitar de «{lista}»", { lista = l.nombre }) or Idioma.t("Agregar a «{lista}»", { lista = l.nombre }), callback = function()
            UIManager:close(d)
            local queda = Biblio.alternar(l.id, libro.id)
            UIManager:show(InfoMessage:new{ text = queda and Idioma.t("Agregado a «{lista}».", { lista = l.nombre }) or Idioma.t("Quitado de «{lista}».", { lista = l.nombre }), timeout = 2 })
            self:rearmar()
        end } })
    end
    table.insert(botones, { { text = Idioma.t("Nueva lista…"), callback = function() UIManager:close(d); self:nuevaLista(libro) end } })
    table.insert(botones, { { text = Idioma.t("Cerrar"), callback = function() UIManager:close(d) end } })
    d = ButtonDialog:new{ title = Idioma.t("Agregar «{libro}» a una lista", { libro = libro.titulo }), buttons = botones }
    UIManager:show(d)
end

--- Pide un nombre con el teclado de KOReader (InputDialog). -- PROBAR EN EL KINDLE: el teclado acostado
function Libros:pedirNombre(titulo, inicial, alListo, pista, boton)
    local d
    d = InputDialog:new{
        title = titulo,
        input = inicial or "",
        input_hint = pista or Idioma.t("Por ejemplo: Filosofía"),
        buttons = { {
            { text = Idioma.t("Cancelar"), id = "close", callback = function() UIManager:close(d) end },
            { text = boton or Idioma.t("Guardar"), is_enter_default = true, callback = function()
                local n = d:getInputText()
                UIManager:close(d)
                alListo(n)
            end },
        } },
    }
    UIManager:show(d)
    d:onShowKeyboard()
end

function Libros:nuevaLista(libro)
    self:pedirNombre(Idioma.t("Nueva lista"), "", function(n)
        local l = Biblio.crear(n)
        if not l then return end
        if libro and not Biblio.contiene(l, libro.id) then Biblio.alternar(l.id, libro.id) end
        self:rearmar()
    end)
end

function Libros:menuLista(l)
    local d
    local botones = {
        { { text = Idioma.t("Ver todo"), callback = function() UIManager:close(d); self:ir("grilla", { titulo = l.nombre, libros = Biblio.deIds(l.libros, self.b.por_id), lista = l, desde_listas = true, sub = self:subLista(l) }) end } },
        { { text = Idioma.t("Renombrar"), callback = function() UIManager:close(d); self:pedirNombre(Idioma.t("Renombrar la lista"), l.nombre, function(n) Biblio.renombrar(l.id, n); self:rearmar() end) end } },
        { { text = Idioma.t("Borrar"), callback = function()
            UIManager:close(d)
            UIManager:show(ConfirmBox:new{ text = Idioma.t("¿Borrar la lista «{lista}»? Los libros no se borran.", { lista = l.nombre }), ok_text = Idioma.t("Borrar"),
                ok_callback = function() Biblio.borrar(l.id); if self.grilla and self.grilla.lista and self.grilla.lista.id == l.id then self.vista = "listas"; self.grilla = nil end; self:rearmar() end })
        end } },
    }
    if l.sugerida then table.insert(botones, { { text = Idioma.t("Guardar como mía"), callback = function() UIManager:close(d); Biblio.adoptar(l.id); self:rearmar() end } }) end
    table.insert(botones, { { text = Idioma.t("Cerrar"), callback = function() UIManager:close(d) end } })
    d = ButtonDialog:new{ title = l.sugerida and Idioma.t("{lista} (sugerida)", { lista = l.nombre }) or l.nombre, buttons = botones }
    UIManager:show(d)
end

function Libros:menuGeneral()
    local d
    d = ButtonDialog:new{
        title = Idioma.t("Libros"),
        buttons = {
            { { text = Idioma.t("Ver todo"), callback = function() UIManager:close(d); self:verTodo() end } },
            { { text = Idioma.t("Listas"), callback = function() UIManager:close(d); self:ir("listas") end } },
            { { text = Idioma.t("Reclasificar con el Hub"), callback = function() UIManager:close(d); self:clasificar(true) end } },
            { { text = Idioma.t("Buscar portadas de toda la biblioteca"), callback = function() UIManager:close(d); self:portadasOficiales{ todas = true, avisar = true } end } },
            { { text = Idioma.t("Volver al tablero"), callback = function() UIManager:close(d); self.app:abrirTablero() end } },
            { { text = Idioma.t("Salir a KOReader"), callback = function() UIManager:close(d); self.app:salir() end } },
            { { text = Idioma.t("Seguir aquí"), callback = function() UIManager:close(d) end } },
        },
    }
    UIManager:show(d)
end

-- ── Autoclasificación (el Hub sugiere listas, filas y la colección; solo títulos y autores) ──

function Libros:clasificar(forzar)
    local cfg, motivo = Comun.config()
    if not cfg then
        if forzar then UIManager:show(InfoMessage:new{ text = motivo, timeout = 5 }) end
        return
    end
    if #self.b.libros == 0 then return end
    local huella = Biblio.huella(self.b.libros)
    if not forzar and not Biblio.necesita(huella) then return end
    local destino = Comun.ruta("clasificar.json")
    local b = self.b
    local lanzado = Red.bajar{
        url = cfg.puente .. "libros/clasificar",
        cuerpo = Biblio.pedido(b.libros),
        cabeceras = Red.cabecerasWorker(cfg, { ["Content-Type"] = "application/json", ["X-Kindle-Forzar"] = forzar and "1" or nil }),
        destino = destino,
        tipo = "json",
        alListo = function(ok)
            local r
            if ok then
                local okd, x = pcall(function() return require("json").decode(Comun.leerArchivo(destino)) end)
                if okd and type(x) == "table" and x.ok then r = x end
            end
            os.remove(destino)
            if not r then
                if forzar then UIManager:show(InfoMessage:new{ text = Idioma.t("No pude clasificar con el Hub (¿sin wifi?)."), timeout = 3 }) end
                return
            end
            Biblio.aplicar(r, huella, b.por_id)
            if forzar then
                local n = 0
                for _, l in ipairs(Biblio.listas()) do if l.sugerida then n = n + 1 end end
                UIManager:show(InfoMessage:new{ text = n == 1 and Idioma.t("Listo: 1 lista sugerida.") or Idioma.t("Listo: {n} listas sugeridas.", { n = n }), timeout = 3 })
            end
            if self.vivo then self:armar(); UIManager:setDirty(self, "full") end
        end,
    }
    if not lanzado and forzar then UIManager:show(InfoMessage:new{ text = Idioma.t("Hay otra descarga en curso; prueba en un momento."), timeout = 3 }) end
end

-- ── Portadas oficiales (Ronda 7): de a 20 libros, en segundo plano, una bajada a la vez ──

function Libros:infoLibro(x)
    local BIM = Comun.bookinfo()
    if not BIM then return nil end
    local ok, bi = pcall(BIM.getBookInfo, BIM, x.ruta, false)
    return ok and type(bi) == "table" and bi or nil
end

--- Los libros a los que hay que buscarles la oficial: primero los que se ven con la de respaldo; nunca los que Juan
--- dejó con la de respaldo a propósito. todas = también lo que antes no se halló.
function Libros:porBuscarOficial(todas)
    local ahora, out, puestos = os.time(), {}, {}
    local function poner(x)
        if not puestos[x.id] and Biblio.portada(x.id) ~= "respaldo" and Biblio.porBuscar(x, ahora, todas) then
            puestos[x.id] = true
            out[#out + 1] = { x = x }
        end
    end
    for _, x in ipairs(self.b.libros) do if self.respaldos[x.id] then poner(x) end end
    for _, x in ipairs(self.b.libros) do if Biblio.sinPropia(x, self:infoLibro(x)) then poner(x) end end
    return out
end

local function avisar(t) UIManager:show(InfoMessage:new{ text = t, timeout = 3 }) end

--- o = { libros (solo esos), forzar (el Hub busca de nuevo), avisar (decirlo), todas (lo no hallado también) }.
function Libros:portadasOficiales(o)
    o = o or {}
    local cfg, motivo = Comun.config()
    if not cfg then
        if o.avisar then UIManager:show(InfoMessage:new{ text = motivo, timeout = 5 }) end
        return
    end
    local cola = {}
    if o.libros then
        for _, x in ipairs(o.libros) do cola[#cola + 1] = { x = x, forzar = o.forzar, avisar = o.avisar } end
    else
        cola = self:porBuscarOficial(o.todas)
    end
    local P = self.oficial_o
    if P then   -- ya hay una búsqueda andando: lo pedido a mano va primero
        if o.libros then for i = #cola, 1, -1 do table.insert(P.cola, 1, cola[i]) end end
        if o.avisar then avisar(o.libros and Idioma.t("Buscando la portada…") or Idioma.t("Ya estoy buscando portadas; sigue en un momento.")) end
        return
    end
    if #cola == 0 then
        if o.avisar then avisar(Idioma.t("Todos tus libros ya tienen portada (o ya la busqué).")) end
        return
    end
    self.oficial_o = { cola = cola, bajar = {}, cfg = cfg, intentos = 0, halladas = 0, avisar = o.avisar and not o.libros }
    if o.avisar then avisar(o.libros and Idioma.t("Buscando la portada…") or #cola == 1 and Idioma.t("Buscando portadas para 1 libro…") or Idioma.t("Buscando portadas para {n} libros…", { n = #cola })) end
    self:oficialSiguiente()
end

--- Lo siguiente: bajar una imagen, pedir el próximo lote o terminar. Si la red está ocupada, prueba en 3 s.
function Libros:oficialSiguiente()
    local P = self.oficial_o
    if not P then return end
    if not self.vivo then self.oficial_o = nil; return end
    if #P.bajar == 0 and #P.cola == 0 then return self:oficialFin() end
    if Red.pid then
        P.intentos = P.intentos + 1
        if P.intentos > 60 then return self:oficialFin() end
        self.oficial_tick = function() self:oficialSiguiente() end
        UIManager:scheduleIn(3, self.oficial_tick)
        return
    end
    if #P.bajar > 0 then return self:oficialBajar() end
    -- Un lote: hasta 20, todos con el mismo «forzar».
    local f, lote, pedidos = P.cola[1].forzar, {}, {}
    while #P.cola > 0 and #lote < Biblio.PORTADAS_LOTE and P.cola[1].forzar == f do
        local c = table.remove(P.cola, 1)
        if not pedidos[c.x.id] then lote[#lote + 1] = c.x; pedidos[c.x.id] = c end
    end
    local destino = Comun.ruta("portadas.json")
    Red.bajar{
        url = P.cfg.puente .. "libros/portadas",
        cuerpo = Biblio.pedidoPortadas(lote),
        cabeceras = Red.cabecerasWorker(P.cfg, { ["Content-Type"] = "application/json", ["X-Kindle-Forzar"] = f and "1" or nil }),
        destino = destino,
        tipo = "json",
        alListo = function(ok)
            local r
            if ok then
                local okd, x = pcall(function() return require("json").decode(Comun.leerArchivo(destino)) end)
                if okd and type(x) == "table" and x.ok and type(x.portadas) == "table" then r = x end
            end
            os.remove(destino)
            if not r then   -- sin wifi o el Hub no pudo: no se anota nada (se vuelve a intentar la próxima vez)
                for _, c in pairs(pedidos) do if c.avisar then avisar(Idioma.t("No pude buscar la portada (¿sin wifi?).")) end end
                P.fallo = true
                P.cola = {}
                return self:oficialSiguiente()
            end
            local vistos = {}
            for _, p in ipairs(r.portadas) do
                local c = pedidos[tostring(p.id)]
                if c and not vistos[c.x.id] then
                    vistos[c.x.id] = true
                    local url = Biblio.urlPortada(P.cfg.puente, p.img)
                    if url then table.insert(P.bajar, { c = c, img = p.img, url = url })
                    else
                        Biblio.anotarOficial(c.x, "", nil, p.error == true)
                        if c.avisar then avisar(p.error and Idioma.t("No pude buscar la portada ahora; prueba más tarde.") or Idioma.t("No encontré una portada oficial para «{libro}».", { libro = c.x.titulo })) end
                    end
                end
            end
            for id, c in pairs(pedidos) do if not vistos[id] then Biblio.anotarOficial(c.x, "", nil, false) end end
            UIManager:nextTick(function() self:oficialSiguiente() end)
        end,
    }
end

--- Baja una portada por el Worker y la deja en disco (koreader/cache/tablero-portadas), con nombre nuevo cada vez.
function Libros:oficialBajar()
    local P = self.oficial_o
    local b = table.remove(P.bajar, 1)
    local dir = Biblio.carpetaPortadas()
    local destino = dir .. "/" .. b.c.x.id .. ".bajando"
    Red.bajar{
        url = b.url,
        cabeceras = Red.cabecerasWorker(P.cfg),
        destino = destino,
        tipo = "imagen",
        alListo = function(ok)
            local x, guardada = b.c.x, false
            if ok then
                local f = io.open(destino, "rb")
                local cabeza = f and f:read(3) or ""
                if f then f:close() end
                local archivo = x.id .. string.format("%x", os.time()) .. (cabeza == "\255\216\255" and ".jpg" or ".png")
                local viejo = Biblio.oficial(x.id)
                if os.rename(destino, dir .. "/" .. archivo) then
                    if viejo and viejo ~= dir .. "/" .. archivo then os.remove(viejo) end
                    Biblio.anotarOficial(x, b.img, archivo)
                    if b.c.avisar then Biblio.elegirPortada(x.id, "oficial") end   -- la pidió Juan: que se vea
                    guardada = true
                    P.halladas = P.halladas + 1
                    P.cambio = true
                end
            end
            if not guardada then
                os.remove(destino)
                Biblio.anotarOficial(x, "", nil, true)   -- el Worker no la pudo bajar: mañana otra vez
            end
            if b.c.avisar then avisar(guardada and Idioma.t("Listo: portada oficial puesta.") or Idioma.t("No pude bajar la portada; prueba más tarde.")) end
            -- Se ve al terminar cada lote (un solo refresco completo), o enseguida si la pidió Juan.
            if P.cambio and self.vivo and (#P.bajar == 0 or b.c.avisar) then P.cambio = false; self:armar(); UIManager:setDirty(self, "full") end
            UIManager:nextTick(function() self:oficialSiguiente() end)
        end,
    }
end

function Libros:oficialFin()
    local P = self.oficial_o
    self.oficial_o = nil
    if not P then return end
    if P.cambio and self.vivo then self:armar(); UIManager:setDirty(self, "full") end
    if P.avisar then
        if P.fallo then avisar(Idioma.t("No pude buscar portadas (¿sin wifi?)."))
        else avisar(P.halladas == 0 and Idioma.t("No encontré portadas nuevas.") or P.halladas == 1 and Idioma.t("Listo: 1 portada oficial nueva.") or Idioma.t("Listo: {n} portadas oficiales nuevas.", { n = P.halladas })) end
    end
end

--- ⋮ «Buscar portada otra vez»: olvida la de antes y le pide al Hub que busque de nuevo solo este libro.
function Libros:buscarOtraVez(libro)
    Biblio.olvidarOficial(libro.id)
    self:portadasOficiales{ libros = { libro }, forzar = true, avisar = true }
end

-- ── Pintar y tocar ──

function Libros:paintTo(bb, x, y)
    self.dimen.x, self.dimen.y = x, y
    for _, p in ipairs(self.piezas) do p(bb, x, y) end
end

function Libros:botonEn(pos)
    if not pos then return nil end
    local px, py = pos.x - self.dimen.x, pos.y - self.dimen.y
    for _, b in ipairs(self.botones) do
        if px >= b.g.x and px < b.g.x + b.g.w and py >= b.g.y and py < b.g.y + b.g.h then return b end
    end
    return nil
end

function Libros:onToque(_, ges)
    self.toque_t = os.time()   -- Mis libros cede mientras alguien usa la pantalla
    local b = self:botonEn(ges and ges.pos)
    if ges and ges.pos then Comun.anotarToque(self.menu_sel or "libros", b and (b.id or "boton") or "-", ges.pos.x, ges.pos.y) end
    if b and b.accion then b.accion() end
    return true
end

function Libros:onMantener(_, ges)
    local b = self:botonEn(ges and ges.pos)
    if b and b.mantener then b.mantener() else self:menuGeneral() end
    return true
end

function Libros:onDeslizar(_, ges)
    local d = ges and ges.direction
    if d == "west" or d == "north" then self:irA(self.pagina + 1)
    elseif d == "east" or d == "south" then self:irA(self.pagina - 1) end
    return true
end

function Libros:onShowingReader()
    self.app:olvidar(self)
    UIManager:close(self)
end

function Libros:onCloseWidget()
    self.vivo = false
    if self.revisar then UIManager:unschedule(self.revisar) end
    if self.oficial_inicio then UIManager:unschedule(self.oficial_inicio) end
    if self.oficial_tick then UIManager:unschedule(self.oficial_tick) end
    self.oficial_o = nil
    self:liberar()
end

return Libros

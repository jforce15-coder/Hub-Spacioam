--[[
Tablero Spacio · la pantalla del tablero y de las pantallas del menú (Spacio AM, 29-nov-2026, Rondas 3 y 5).
A pantalla completa y acostada (logo a la derecha): la imagen que dibuja el Hub, horizontal y sin girar
(X-Kindle-Horizontal: 1), con sus zonas táctiles (X-Tablero-Zonas). «vista» es lo que se ve: el tablero o una pantalla
del menú dibujada en el Hub (Spacio, Casa, Música, Lectura, Familia, Ciudades; kindlemenu.js). Libros y Enfoque son del
Kindle (tablero_libros.lua, tablero_enfoque.lua).
Mientras el Kindle carga no se duerme y, a los TABLERO_MIN minutos, pasa al Arte (ARTE_MIN) y vuelve al tablero; con
batería se renueva lo que se ve. Tocar el Arte vuelve al tablero. Los botones: Casa por dispositivo (Ronda 6 · Casa C:
«d3e» = el dispositivo 3 y su control; la zona y el boleto X-Boleto van al Worker, POST /accion; las pestañas, la vista
y las páginas solo piden Casa otra vez con X-Kindle-Casa; «Actualizar» y X-Casa-Revisar le piden al Hub preguntarle a
Google el estado), Música anterior/play/pausa/siguiente, Lectura: sus temas y páginas (X-Kindle-Lectura) y «Abrir» (el
EPUB; tablero_lectura.lua).
Mantener el dedo = Libros · Actualizar · Ajustes · Salir a KOReader. Sin red se queda la última imagen.
Ronda 7 · Sistema (Juan, 29-nov): la rotación tablero ↔ Arte sigue con cargador y sin cargador (antes solo cargando);
«Ajustes» (la última opción del menú, si el Hub ya la dibuja) abre la pantalla Ajustes del Kindle.
Además baja de vez en cuando la vista Reposo de pie para la pantalla de descanso de KOReader (Comun.descanso*).

Arreglos del Kindle (Juan, 29-nov: el menú «no está muy responsive» y los avisos confundían):
· Cada pantalla guarda su última imagen en disco (con sus zonas, las huellas de los botones de Casa y su boleto): al
  tocar el menú se ve ESA imagen ya mismo y la nueva llega detrás. Si nunca se bajó, el tab tocado se marca al instante
  (refresco rápido «fast» solo en el menú) y abajo dice «Abriendo …».
· En segundo plano, cuando la pantalla está quieta y alguien la tocó hace poco, se adelantan las vistas más tocadas (de
  una en una; si se toca algo, se corta).
· Los toques: un toque cerca de un botón también cuenta (MARGEN), un segundo toque igual muy seguido se ignora, el botón
  tocado se marca un momento, y los mensajes van en una nota abajo que NO tapa los toques (antes una ventana de KOReader
  se comía el toque siguiente).
· Casa: si el boleto no está (la imagen es la guardada) o venció, el toque se guarda, se baja Casa y se manda solo si el
  dispositivo sigue en la lista (misma huella o la misma imagen). Cada respuesta trae el boleto nuevo para el toque
  siguiente. Al tocar un dispositivo, su tarjeta queda marcada y la nota dice «Prendiendo…» hasta que el Hub responde;
  luego se baja Casa con el estado nuevo. Lo que se ve primero es el último estado conocido; si el Hub manda
  X-Casa-Revisar, se le pide en segundo plano que lo corrija (si cambió, Casa se baja otra vez).
· Si una pantalla no se pudo abrir, la nota dice por qué (lo que contestó el Hub) y el menú vuelve a donde estaba.
Inicio C (Ronda 8, Juan 30-nov-2026: «todo lo de la pantalla de inicio debe ser presionable»): en el tablero, cada
bloque lleva a su pantalla (Comun.INICIO: Valencia, Guatemala y el clima → Ciudades; Familia; Para hoy → Enfoque; Sonando
→ Música; Casa; Hoy en Spacio → Spacio) y ⏯ ⏭ de Sonando actúan ahí mismo, como en Música (POST /accion; luego se baja
el tablero otra vez). La una cosa de Enfoque vive solo en el Kindle: se pinta encima del renglón «cosa» de Para hoy.
Ronda 9 · Lectura sin internet (Juan, 30-nov-2026: «que esté todo precargado»): en la vista Lectura, una página guardada
en el Kindle se ve al instante desde el disco (Pantalla:verGuardada) y no se pide nada; el índice se revisa detrás. La
Lectura se guarda sola en segundo plano (tablero_guardada.lua) y el índice dice cómo va en letra chica.
#1170 T2: cada pantalla trae el menú del perfil (X-Tablero-Menu) y queda guardado (Comun.ponerMenu): «Abriendo …» y el menú
que dibuja el Kindle (Libros, Enfoque, Ajustes) dicen lo mismo que el Hub («Mi tablero» en un Kindle de familia).
Lo marcado «-- PROBAR EN EL KINDLE» no se pudo confirmar leyendo el código de KOReader.
--]]

local Blitbuffer = require("ffi/blitbuffer")
local ButtonDialog = require("ui/widget/buttondialog")
local Device = require("device")
local Font = require("ui/font")
local Geom = require("ui/geometry")
local GestureRange = require("ui/gesturerange")
local ImageWidget = require("ui/widget/imagewidget")
local InfoMessage = require("ui/widget/infomessage")
local InputContainer = require("ui/widget/container/inputcontainer")
local TextBoxWidget = require("ui/widget/textboxwidget")
local TextWidget = require("ui/widget/textwidget")
local UIManager = require("ui/uimanager")
local Comun = require("tablero_comun")
local Red = require("tablero_red")
local Idioma = require("tablero_idioma")
local Lectura = require("tablero_lectura")   -- Ronda 7: los temas de la Lectura y su EPUB
local Estado = require("tablero_estado")     -- Ronda 8: batería y wifi en el Inicio
local Guardada = require("tablero_guardada") -- Ronda 9: la Lectura sin internet (guardada en el Kindle)
local MisLibros = require("tablero_mislibros") -- #1170 T7: los libros de su carpeta de Drive (Kindle de familia)
local Screen = Device.screen

local Pantalla = InputContainer:extend{
    name = "tablero_spacio",
    covers_fullscreen = true,
    app = nil,
    vista = "tablero",
}

local REPOSO_CADA = 30 * 60   -- segundos entre dos bajadas de la imagen de descanso
local NOTA_SEG = 3            -- lo que se ve una nota («Listo: …», «No se pudo: …»)
local TOQUE_DOBLE = 0.45      -- segundos: otro toque en la misma zona antes de esto se ignora
local MARGEN = 28             -- píxeles de la imagen: un toque así de cerca de un botón también cuenta
local PULSO_SEG = 0.35        -- lo que se ve marcado el botón tocado
local BOLETO_VALE = 9 * 60    -- el boleto de Casa vale 10 min en el Hub; aquí se usa hasta 9
local ADELANTAR_SEG = 8       -- segundos de calma antes de adelantar otra vista
local ADELANTAR_VIEJA = { enchufado = 10 * 60, bateria = 30 * 60 }   -- una vista guardada más vieja que esto se adelanta
local ADELANTAR_N = 4         -- cuántas de las más tocadas se adelantan
local PARCIALES_MAX = 8       -- cada tantos cambios sin parpadeo, uno completo (limpia la tinta)
local CODIGO_VIGENTE = 10 * 60   -- un QR de «configurar» guardado más viejo que esto ya pudo vencer: no se muestra
local AL_DIA_SEG = 60         -- una imagen guardada de menos de esto no dice «Actualizando…»
local ADELANTAR_SI_TOCO = 20 * 60   -- solo se adelanta si alguien tocó la pantalla hace menos de esto (nadie mira: no gasta)
local COSA_ALTO = 90          -- Inicio C: la zona «cosa» mide 90 de diseño; su renglón va de 26 a 82 (ktInicioParaHoy_ del Hub)
local COSA_CADA = 30          -- segundos: la una cosa de Enfoque se vuelve a leer como mucho cada tanto

--- El archivo de la última imagen de una vista (el tablero conserva su nombre de siempre).
local function archivo(vista) return Comun.ruta(vista == "tablero" and "tablero.png" or ("vista-" .. vista .. ".png")) end
local function archivoMeta(vista) return Comun.ruta((vista == "tablero" and "tablero" or ("vista-" .. vista)) .. ".zonas") end

--- Lo guardado junto a la imagen: la 1.ª línea son las zonas; luego firmas=, boleto= y t= (cuándo llegó el boleto).
local function leerMetaVista(vista)
    local m = Comun.leerArchivo(archivoMeta(vista))
    if not m and vista == "tablero" then m = Comun.leerArchivo(Comun.ruta("zonas.txt")) end
    m = m or ""
    local o = Red.leerMeta(m)
    o.zonas = m:match("^([^\n]*)") or ""
    return o
end
local function guardarMetaVista(vista, zonas, firmas, boleto, t, fotos)
    local l = { zonas or "" }
    if firmas and firmas ~= "" then l[#l + 1] = "firmas=" .. firmas end
    if fotos and fotos ~= "" then l[#l + 1] = "fotos=" .. fotos end   -- Lectura (Ronda 8): los huecos de las fotos
    if Comun.boletoOk(boleto) then l[#l + 1] = "boleto=" .. boleto; l[#l + 1] = "t=" .. tostring(t or os.time()) end
    Comun.guardarArchivo(archivoMeta(vista), table.concat(l, "\n") .. "\n")
end

local function unir(a, b)
    if not a then return b end
    if not b then return a end
    local x, y = math.min(a.x, b.x), math.min(a.y, b.y)
    return Geom:new{ x = x, y = y, w = math.max(a.x + a.w, b.x + b.w) - x, h = math.max(a.y + a.h, b.y + b.h) - y }
end

function Pantalla:init()
    self.dimen = Geom:new{ x = 0, y = 0, w = Screen:getWidth(), h = Screen:getHeight() }
    self.ges_events = {
        Toque = { GestureRange:new{ ges = "tap", range = function() return self.dimen end } },
        Mantener = { GestureRange:new{ ges = "hold", range = function() return self.dimen end } },
    }
    self.vivo = true
    self.estado = "tablero"
    self.zonas, self.firmas = {}, {}
    self.parciales = 0
    if not Comun.esVistaHub(self.vista) then self.vista = "tablero" end
    self.min_tablero = Comun.minutos(G_reader_settings:readSetting("tablero_spacio_min_tablero"), Comun.MINUTOS.tablero)
    self.min_arte = Comun.minutos(G_reader_settings:readSetting("tablero_spacio_min_arte"), Comun.MINUTOS.arte)
    self.tarea = function() self:siguiente() end
    self.tarea_nota = function() self:notar(nil) end
    self.tarea_pulso = function() self:soltar() end
    self.tarea_adelantar = function() self:adelantar() end
    self.toque_t = os.time()   -- abrir el tablero cuenta como tocarlo
    Comun.contarUso(self.vista)
    if self:ultimaDe(self.vista) then self.mostrando = self.vista end
end

--- Las zonas, las huellas de Casa y el boleto de la imagen que se ve. acostada: es una pantalla del Hub acostada (todas
--- llevan el menú de la izquierda): si sus zonas llegaron sin el menú, se le ponen (Comun.conMenu).
function Pantalla:ponerDatos(zonas, firmas, boleto, t, acostada)
    self.zonas_texto, self.firmas_texto = zonas or "", firmas or ""
    self.zonas = Comun.leerZonas(zonas)
    self.con_menu = acostada and true or false   -- una pantalla acostada del Hub: el menú a la izquierda (Comun.menuEn)
    if acostada then
        self.zonas = Comun.conMenu(self.zonas, math.max(Screen:getWidth(), Screen:getHeight()), math.min(Screen:getWidth(), Screen:getHeight()))
    end
    self.firmas = Comun.leerFirmas(firmas)
    if Comun.boletoOk(boleto) then self.boleto, self.boleto_t = boleto, tonumber(t) or os.time()
    else self.boleto, self.boleto_t = nil, nil end
end

--- Pone ya mismo la última imagen que se bajó de esa vista (sin red se queda esta), con sus zonas y su boleto.
function Pantalla:ultimaDe(vista)
    local ruta = archivo(vista)
    if not Comun.esPng(ruta) then return false end
    -- El QR de «configurar» vence (30 min en el Hub, y uno recién dibujado tiene al menos 10): uno guardado más viejo
    -- que CODIGO_VIGENTE no se muestra; se pide uno nuevo («Abriendo el código…») y, sin red, la nota dice por qué
    -- (Juan, 2-dic-2026: el Kindle de familia mostraba el código de cuando se emparejó y el celular decía «venció»).
    if vista == "configurar" then
        local t = require("libs/libkoreader-lfs").attributes(ruta, "modification")
        if not t or os.time() - t >= CODIGO_VIGENTE then return false end
    end
    local m = leerMetaVista(vista)
    local girada = Comun.leerArchivo(Comun.ruta("tablero.giro")) == "girada" and vista == "tablero"
    if not self:ponerImagen(ruta, girada) then return false end
    self:ponerDatos(m.zonas, m.firmas, m.boleto, m.t, not girada)
    self.marcas = nil
    if vista == "lectura" then Lectura.ponerFotos(self, m.fotos, false) end   -- las fotos que ya están en el Kindle
    return true
end

-- ── El boleto de Casa (10 min y un uso en el Hub) ──

function Pantalla:boletoVale()
    return self.boleto ~= nil and os.time() - (self.boleto_t or 0) < BOLETO_VALE
end
function Pantalla:ponerBoleto(b)
    if not Comun.boletoOk(b) then return end
    self.boleto, self.boleto_t = b, os.time()
    if self.vista == "casa" then guardarMetaVista("casa", self.zonas_texto, self.firmas_texto, b, self.boleto_t) end
end
function Pantalla:usarBoleto()
    self.boleto, self.boleto_t = nil, nil
    if self.vista == "casa" then guardarMetaVista("casa", self.zonas_texto, self.firmas_texto, nil) end
end

-- ── La imagen ──

--- girada = la imagen es de pie (ya girada para el Kindle vertical): se gira 90° para verla acostada.
--- Con la pantalla en DEVICE_ROTATED_COUNTER_CLOCKWISE, BB:rotate(90) deja la imagen horizontal derecha
--- (blitbuffer getPhysicalCoordinates, rotación 1 = el mismo giro que kpGirar_ del Hub). -- PROBAR EN EL KINDLE
function Pantalla:ponerImagen(ruta, girada)
    if self.imagen then self.imagen:free() end
    Lectura.soltarFotos(self)   -- las fotos eran de la imagen de antes
    self.imagen, self.img = nil, nil
    local ok, img = pcall(function()
        local w = ImageWidget:new{
            file = ruta,
            file_do_cache = false,
            width = self.dimen.w,
            height = self.dimen.h,
            scale_factor = 0,   -- cabe entera, sin deformar
            rotation_angle = (girada and Screen:getWidth() > Screen:getHeight()) and 90 or 0,
        }
        w:getSize()   -- la abre ya: si el archivo está roto, falla aquí y no al pintar
        return w
    end)
    self.girada = girada and true or false
    if ok then
        self.imagen = img
        -- Dónde queda la imagen dentro de la pantalla (ImageWidget la centra en su caja con la escala que calculó):
        -- los toques se traducen a sus píxeles con esto.
        local sf = img.getScaleFactor and tonumber(img:getScaleFactor()) or nil
        local dw = (sf and img._img_w) and math.floor(img._img_w * sf) or self.dimen.w
        local dh = (sf and img._img_h) and math.floor(img._img_h * sf) or self.dimen.h
        self.img = { x = math.floor((self.dimen.w - dw) / 2), y = math.floor((self.dimen.h - dh) / 2), w = dw, h = dh }
    end
    return ok
end

--- Una zona de la imagen (píxeles del Hub) → su rectángulo en la pantalla, o nil.
function Pantalla:rectPantalla(z)
    if not z or not self.img or self.girada then return nil end
    local escala = self.img.w / (self.zonas_ancho or math.max(Screen:getWidth(), Screen:getHeight()))
    if escala <= 0 then return nil end
    return Geom:new{ x = self.dimen.x + self.img.x + math.floor(z.x * escala), y = self.dimen.y + self.img.y + math.floor(z.y * escala),
        w = math.max(1, math.floor(z.w * escala)), h = math.max(1, math.floor(z.h * escala)) }
end

function Pantalla:paintTo(bb, x, y)
    self.dimen.x, self.dimen.y = x, y
    bb:paintRect(x, y, self.dimen.w, self.dimen.h, Blitbuffer.COLOR_WHITE)
    if self.imagen then
        self.imagen:paintTo(bb, x, y)   -- la caja es la pantalla entera; ImageWidget centra adentro
        self:pintarCosa(bb)
        if self.lectura_fotos then Lectura.pintar(self, bb) end   -- Lectura (Ronda 8): las fotos en sus huecos
        if self.mostrando == "lectura" then Guardada.pintar(self, bb) end   -- Ronda 9: «Guardada para leer sin internet»
        self:pintarEstado(bb)   -- batería y wifi (tablero_estado.lua)
        -- El tab tocado (y el de antes) invertidos mientras llega la pantalla nueva; el botón tocado, un momento.
        for _, r in ipairs(self.marcas or {}) do bb:invertRect(r.x, r.y, r.w, r.h) end
        if self.pulsado then bb:invertRect(self.pulsado.x, self.pulsado.y, self.pulsado.w, self.pulsado.h) end
    else
        if not self.aviso then
            self.aviso = TextBoxWidget:new{
                text = (self.texto_aviso or Idioma.t("Bajando el tablero…")) .. "\n\n" .. Idioma.t("Mantén el dedo en la pantalla para ir a Libros o salir a KOReader."),
                face = Font:getFace("cfont", 20),
                width = math.floor(self.dimen.w * 0.6),
                alignment = "center",
            }
        end
        local s = self.aviso:getSize()
        self.aviso:paintTo(bb, x + math.floor((self.dimen.w - s.w) / 2), y + math.floor((self.dimen.h - s.h) / 2))
    end
    local c = self:notaCaja()
    if c then
        bb:paintRoundedRect(c.x, c.y, c.w, c.h, Blitbuffer.COLOR_WHITE, 14)
        bb:paintBorder(c.x, c.y, c.w, c.h, 3, Blitbuffer.COLOR_BLACK, 14)
        self.nota.widget:paintTo(bb, c.x + 20, c.y + 10)
    end
end

-- ── Inicio C: «Prioridad de hoy: …» (Enfoque vive solo en el Kindle; el Hub deja su renglón en Para hoy) ──

--- La una cosa de hoy (tablero_enfoque.lua, guardada en el Kindle), o "".
function Pantalla:cosaDeHoy()
    local ahora = os.time()
    if self.cosa_t and ahora - self.cosa_t >= 0 and ahora - self.cosa_t < COSA_CADA then return self.cosa end
    self.cosa_t = ahora
    local ok, texto = pcall(function()
        local Enfoque = require("tablero_enfoque")
        return (Enfoque.deHoy(Enfoque.leer()))
    end)
    self.cosa = (ok and type(texto) == "string") and texto or ""
    return self.cosa
end

--- Encima del renglón de la zona «cosa» (de 26 a 82 de sus 90): «Prioridad de hoy: <la de hoy> ›» sobre el mismo gris de
--- Para hoy. Sin una cosa hoy se queda la del Hub («toca para elegirla»). -- PROBAR EN EL KINDLE: el gris y las letras.
function Pantalla:pintarCosa(bb)
    if self.mostrando ~= "tablero" or self.estado ~= "tablero" then return end
    local z
    for _, c in ipairs(self.zonas or {}) do if c.id == "cosa" then z = c; break end end
    local r = z and self:rectPantalla(z)
    if not r then return end
    local texto = self:cosaDeHoy()
    if texto == "" then return end
    local e = r.h / COSA_ALTO
    local x0, y0 = r.x + math.floor(24 * e), r.y + math.floor(26 * e)
    local w, h = r.w - math.floor(48 * e), math.floor(56 * e)
    bb:paintRect(x0, y0, w, h, Blitbuffer.COLOR_GRAY_2)
    local et = TextWidget:new{ text = Idioma.t("Prioridad de hoy: "), face = Font:getFace("cfont", 14), fgcolor = Blitbuffer.COLOR_GRAY_D }
    local es = et:getSize()
    local tt = TextWidget:new{ text = texto .. " ›", face = Font:getFace("tfont", 14), fgcolor = Blitbuffer.COLOR_WHITE,
        max_width = math.max(40, w - es.w) }
    local ts = tt:getSize()
    et:paintTo(bb, x0, y0 + math.floor((h - es.h) / 2))
    tt:paintTo(bb, x0 + es.w, y0 + math.floor((h - ts.h) / 2))
    et:free(); tt:free()
end

--- Un texto en lugar de la imagen (solo cuando todavía no hay ninguna).
function Pantalla:avisar(texto)
    if self.imagen then return end
    self.texto_aviso = texto
    if self.aviso then self.aviso:free(); self.aviso = nil end
    UIManager:setDirty(self, "ui")
end

--- Imagen nueva: sin parpadeo («ui») y, cada PARCIALES_MAX, o con como = "full", completa (la tinta queda limpia).
function Pantalla:refrescar(como)
    self.parciales = (self.parciales or 0) + 1
    if como == "full" or self.parciales >= PARCIALES_MAX then
        self.parciales = 0
        UIManager:setDirty(self, "full", nil, true)
    else
        UIManager:setDirty(self, "ui")
    end
end

-- ── La nota de abajo (no tapa los toques: no es una ventana) ──

function Pantalla:anchoMenu()
    for _, z in ipairs(self.zonas or {}) do
        if z.id == "inicio" then local r = self:rectPantalla(z); if r then return r.x + r.w - self.dimen.x end end
    end
    return 0
end

--- Dónde va la nota (abajo, centrada en lo que queda a la derecha del menú), o nil si no hay.
function Pantalla:notaCaja()
    local n = self.nota
    if not n then return nil end
    if not n.widget then
        local menu = self:anchoMenu()
        local cara = Font:getFace("cfont", 20)
        local maximo = math.max(200, self.dimen.w - menu - 80)
        local t = TextWidget:new{ text = n.texto, face = cara }
        local ancho = math.min(maximo, t:getSize().w + 8)
        t:free()
        n.widget = TextBoxWidget:new{ text = n.texto, face = cara, width = ancho, alignment = "center" }
        local s = n.widget:getSize()
        n.caja = Geom:new{ x = self.dimen.x + menu + math.floor((self.dimen.w - menu - ancho - 40) / 2), y = self.dimen.y + self.dimen.h - s.h - 20 - 18,
            w = ancho + 40, h = s.h + 20 }
    end
    return n.caja
end

--- Una nota corta abajo. modo: nil = se va sola (NOTA_SEG); un número = esos segundos; true = queda hasta la próxima;
--- "cargando" = queda hasta que llegue la pantalla.
function Pantalla:notar(texto, modo)
    local antes = self:notaCaja()
    if self.nota and self.nota.widget then self.nota.widget:free() end
    self.nota = texto and { texto = tostring(texto), cargando = modo == "cargando" } or nil
    UIManager:unschedule(self.tarea_nota)
    local region = unir(antes, self:notaCaja())
    if region then UIManager:setDirty(self, "ui", region) end
    if self.nota and (modo == nil or type(modo) == "number") then UIManager:scheduleIn(type(modo) == "number" and modo or NOTA_SEG, self.tarea_nota) end
end

-- ── Lo que se marca al instante (refresco rápido solo en esa zona) ──

--- El tab tocado y el de antes, invertidos, mientras llega una pantalla que no estaba guardada.
function Pantalla:marcarMenu(desde, hacia)
    local l, region = {}, nil
    for _, v in ipairs({ desde, hacia }) do
        local id = v == "tablero" and "inicio" or v
        for _, z in ipairs(self.zonas or {}) do
            if z.id == id then local r = self:rectPantalla(z); if r then l[#l + 1] = r; region = unir(region, r) end end
        end
    end
    self.marcas = #l > 0 and l or nil
    if region then UIManager:setDirty(self, "fast", region) end   -- -- PROBAR EN EL KINDLE: «fast» = A2/DU en el menú oscuro
end
function Pantalla:quitarMarcas()
    if not self.marcas then return end
    local region
    for _, r in ipairs(self.marcas) do region = unir(region, r) end
    self.marcas = nil
    if region then UIManager:setDirty(self, "ui", region) end
end

--- El botón tocado se ve marcado un momento (mantener: hasta soltar(), p. ej. mientras va la orden de Casa).
function Pantalla:pulsar(z, mantener)
    local r = self:rectPantalla(z)
    if not r then return end
    if self.pulsado then self:soltar() end
    self.pulsado = r
    UIManager:setDirty(self, "fast", r)
    UIManager:unschedule(self.tarea_pulso)
    if not mantener then UIManager:scheduleIn(PULSO_SEG, self.tarea_pulso) end
end
function Pantalla:soltar()
    local r = self.pulsado
    self.pulsado = nil
    if r then UIManager:setDirty(self, "ui", r) end
end

-- ── La red: una cosa a la vez, y lo que tocó Juan primero ──
-- self.red: lo que está bajando ahora («accion», «vista», «arte», «reposo», «adelantar»). Un botón espera a nadie: corta
-- lo de fondo. Lo que se pide mientras va un botón se hace al terminar (self.luego).

function Pantalla:cancelarRed()
    Red.cancelar()
    self.red, self.adelantando = nil, nil
    self.red_n = (self.red_n or 0) + 1
end

function Pantalla:lanzar(clase, o)
    if Red.pid then
        if self.red == "accion" then
            if clase ~= "accion" then self.luego = true end
            return false
        end
        self:cancelarRed()
    end
    if clase == "vista" then self.luego = false end
    self.red_n = (self.red_n or 0) + 1
    local n, listo = self.red_n, o.alListo
    o.alListo = function(ok, meta)
        if self.red_n ~= n then return end   -- una bajada que se cortó: su respuesta ya no cuenta
        self.red = nil
        if listo then listo(ok, meta) end
        if self.vivo and self.luego and not Red.pid then self.luego = false; self:bajarVista() end
    end
    self.red = clase
    local lanzado = Red.bajar(o)
    if not lanzado then self.red = nil end
    return lanzado
end

-- ── El ciclo: lo que se ve → (cargando) Arte → tablero … ──

function Pantalla:onShow()
    self:empezar()
    local PluginShare = require("pluginshare")
    if not PluginShare.tablero_pista then
        PluginShare.tablero_pista = true
        self:notar(Idioma.t("Mantén el dedo en la pantalla para ir a Libros o salir a KOReader."), 5)
    end
end

function Pantalla:empezar()
    UIManager:unschedule(self.tarea)
    Comun.despierto(Comun.enchufado())
    self:bajarVista()
    self:revisarEstado()   -- batería y wifi: cada minuto, si cambió
    Guardada.quizas(self)  -- Ronda 9: guardar la Lectura en segundo plano (si falta algo)
    MisLibros.quizas(self) -- #1170 T7: los libros nuevos de su carpeta de Drive (solo un Kindle de familia)
end

function Pantalla:programar(minutos)
    UIManager:unschedule(self.tarea)
    UIManager:scheduleIn(minutos * 60, self.tarea)
end

function Pantalla:siguiente()
    Comun.despierto(Comun.enchufado())
    Comun.reafirmar()
    -- Juan, 29-nov (Ronda 7): «ya sea que esté conectado o no, que permanezca la rotación de tablero y arte»; leyendo un tema: sin Arte.
    if self.estado == "tablero" and not Lectura.leyendo(self) then self:bajarArte()
    else
        if self.estado == "arte" then self.vista = "tablero" end
        self:bajarVista(nil, self.vista == "tablero" and "full" or nil)
    end
    Lectura.quizas(self)   -- cada 6 h: ¿hay una Lectura nueva? (se baja cuando la red está libre)
    Guardada.quizas(self)  -- Ronda 9: ¿el mapa está viejo o falta guardar algo?
    MisLibros.quizas(self) -- #1170 T7: ¿libros nuevos en su carpeta de Drive?
end

--- Compatibilidad: «bajar el tablero» es bajar la vista tablero.
function Pantalla:bajarTablero() self.vista = "tablero"; return self:bajarVista() end

--- Baja la vista de ahora (o «vista») del Worker y la muestra con sus zonas (y, en Casa, el boleto de sus botones).
function Pantalla:bajarVista(vista, como)
    if vista then self.vista = vista end
    vista = self.vista
    -- Ronda 9: la página de la Lectura sin internet se ve ya, desde el disco (y si no cambia, no se pide nada).
    if vista == "lectura" and Guardada.antes(self, como) then return self:programar(self.min_tablero) end
    local navL = vista == "lectura" and (self.lectura_nav or "") or nil
    local cfg, motivo = Comun.config()
    if not cfg then
        self.estado = "tablero"
        if not self.dijo_llave then
            self.dijo_llave = true
            UIManager:show(InfoMessage:new{ text = motivo, timeout = 6 })
        end
        self:avisar(motivo)
        return self:programar(self.min_tablero)
    end
    local destino = archivo(vista)
    local antes = Comun.leerArchivo(destino)
    -- El Hub dibuja para la pantalla del Kindle de pie y, con X-Kindle-Horizontal, la entrega acostada (w > h).
    local ancho, alto = math.min(Screen:getWidth(), Screen:getHeight()), math.max(Screen:getWidth(), Screen:getHeight())
    local extra = { ["X-Kindle-Vista"] = vista, ["X-Kindle-Horizontal"] = "1" }
    local nav = vista == "casa" and self.casa_nav or nil   -- Casa: la pestaña, la vista o la página que se tocó
    if nav then extra["X-Kindle-Casa"] = nav end
    Lectura.cabecera(self, vista, extra)   -- Lectura: el tema y la página que se ven
    local lanzado = self:lanzar("vista", {
        url = cfg.puente .. "?ancho=" .. ancho .. "&alto=" .. alto,
        cabeceras = Red.cabecerasWorker(cfg, extra),
        destino = destino,
        tipo = "png",
        alListo = function(ok, meta)
            if not self.vivo then return end
            self:leerMinutos(meta)
            if self.vista ~= vista then return end   -- mientras bajaba, se tocó otra pantalla
            if nav and self.casa_nav == nav then self.casa_nav = nil end
            if ok then
                local girada = meta.horizontal ~= "1"   -- un Hub viejo la manda de pie: se gira aquí (y sin zonas)
                if vista == "tablero" then Comun.guardarArchivo(Comun.ruta("tablero.giro"), girada and "girada" or "horizontal") end
                -- La misma imagen que ya se ve (la guardada): no se vuelve a pintar; solo cambian las zonas y el boleto.
                local igual = antes ~= nil and self.mostrando == vista and not self.marcas and self.imagen ~= nil and self.girada == girada and Comun.leerArchivo(destino) == antes
                self:ponerDatos(meta.zonas, meta.firmas, meta.boleto, os.time(), not girada)
                if meta.menu and meta.menu ~= "" then Comun.ponerMenu(meta.menu) end   -- #1170 T2: lo que dice el Kindle según su perfil
                self.zonas_ancho = alto
                guardarMetaVista(vista, meta.zonas, meta.firmas, meta.boleto, nil, meta.fotos)
                if vista == "tablero" and meta.zonas and meta.zonas ~= "" then Comun.guardarArchivo(Comun.ruta("zonas.txt"), meta.zonas) end
                self.estado = "tablero"
                if not igual and self:ponerImagen(destino, girada) then
                    self.marcas, self.mostrando = nil, vista
                    self:refrescar(como)
                end
                if self.nota and self.nota.cargando then self:notar(nil) end
                self:seguirPendiente(igual)
                if vista == "lectura" then
                    Guardada.alBajar(self, navL, destino, meta)   -- Ronda 9: queda guardada para leer sin internet
                    Lectura.alVer(self, meta)   -- una Lectura nueva: se baja el EPUB
                end
            else
                self:noAbrio(vista, meta)
            end
            self:programar(self.min_tablero)
            if ok and vista == "casa" and meta.revisar == "1" and not Red.pid then
                self:revisarCasa(false)   -- el estado que se ve es el recordado: el Hub le pregunta a Google detrás
                self:adelantarLuego()
            elseif not self:quizasReposo(cfg) then self:adelantarLuego() end
        end,
    })
    if not lanzado and not self.luego then self:programar(1) end
end

--- Ronda 9: una página de la Lectura sin internet, al instante y sin red (Guardada.antes). Queda también como la
--- última imagen de la vista Lectura; si es la misma que se ve, no se repinta. Devuelve true si se ve.
function Pantalla:verGuardada(ruta, zonas, fotos, como)
    local datos = Comun.leerArchivo(ruta)
    if not datos then return false end
    local destino = archivo("lectura")
    local igual = self.mostrando == "lectura" and self.estado == "tablero" and self.imagen ~= nil and not self.girada and Comun.leerArchivo(destino) == datos
    if not igual and not Comun.guardarArchivo(destino, datos) then return false end
    guardarMetaVista("lectura", zonas, nil, nil, nil, fotos)
    self.zonas_ancho = math.max(Screen:getWidth(), Screen:getHeight())
    self:ponerDatos(zonas, nil, nil, nil, true)
    self.estado = "tablero"
    if not igual then
        if not self:ponerImagen(destino, false) then return false end
        self.marcas, self.mostrando = nil, "lectura"
        self:refrescar(como)
    end
    if not igual or not self.lectura_fotos then Lectura.ponerFotos(self, fotos, Guardada.hayRed())
    elseif Guardada.hayRed() then Lectura.bajarFotos(self, self.lectura_fotos, 0) end
    if self.nota and self.nota.cargando then self:notar(nil) end
    return true
end

--- La pantalla no llegó: si se ve otra (la de antes), el menú vuelve a ella y la nota dice por qué.
function Pantalla:noAbrio(vista, meta)
    local porque = meta and meta.error
    if not porque then
        porque = tonumber(meta and meta.codigo) and Idioma.t("el Hub no respondió, prueba otra vez.") or Idioma.t("no hay internet, prueba otra vez.")
    end
    local texto = vista == "tablero" and Idioma.t("No se pudo abrir el tablero: {porque}", { porque = porque })
        or Idioma.t("No se pudo abrir {nombre}: {porque}", { nombre = Comun.nombre(vista), porque = porque })
    if vista == "lectura" then   -- Ronda 9: sin internet lo dice en una línea y el nav vuelve a la página que se ve
        if not tonumber(meta and meta.codigo) then texto = Guardada.textoSinRed(self.lectura_nav) end
        Guardada.volver(self)
    end
    self.pendiente = nil
    if self.pulsado then self:soltar() end   -- un toque de Casa que esperaba esta pantalla: la marca se va
    if not self.imagen then return self:avisar(texto) end
    if self.estado ~= "tablero" then
        -- Sin red durante el Arte: vuelve a la última imagen de esa vista.
        self.estado = "tablero"
        if self:ultimaDe(vista) then self.mostrando = vista; self:refrescar() end
        return
    end
    if self.mostrando and self.mostrando ~= vista then self.vista = self.mostrando end
    self:quitarMarcas()
    if self.nota then self:notar(texto) end   -- solo si Juan estaba esperando (una renovación callada sigue callada)
end

--- Cada 30 min (y si la pantalla de descanso de Spacio está prendida) baja la vista Reposo DE PIE (girada, 758 × 1024):
--- KOReader pone su pantalla de descanso de pie (screensaver.lua: modeExpectsPortrait). Devuelve true si la pidió.
function Pantalla:quizasReposo(cfg)
    if not Comun.descansoActivo() then return false end
    local ruta = Comun.archivoDescanso()
    local lfs = require("libs/libkoreader-lfs")
    local t = lfs.attributes(ruta, "modification")
    if t and os.time() - t < REPOSO_CADA then return false end
    local ancho, alto = math.min(Screen:getWidth(), Screen:getHeight()), math.max(Screen:getWidth(), Screen:getHeight())
    return self:lanzar("reposo", {
        url = cfg.puente .. "?ancho=" .. ancho .. "&alto=" .. alto,
        cabeceras = Red.cabecerasWorker(cfg, { ["X-Kindle-Vista"] = "reposo" }),
        destino = ruta,
        tipo = "png",
        alListo = function() if self.vivo then self:adelantarLuego() end end,
    })
end

-- ── Adelantar: las vistas más tocadas, ya bajadas para cuando se toquen ──

function Pantalla:adelantarLuego(seg)
    UIManager:unschedule(self.tarea_adelantar)
    UIManager:scheduleIn(seg or ADELANTAR_SEG, self.tarea_adelantar)
end

--- La próxima vista para adelantar (de las ADELANTAR_N más tocadas, la primera con la imagen guardada vieja), o nil.
function Pantalla:queAdelantar()
    local lfs = require("libs/libkoreader-lfs")
    local vieja = Comun.enchufado() and ADELANTAR_VIEJA.enchufado or ADELANTAR_VIEJA.bateria
    for n, v in ipairs(Comun.masUsadas()) do
        if n > ADELANTAR_N then break end
        if v ~= self.vista and not (v == "lectura" and Guardada.tiene(self.lectura_nav)) then   -- Ronda 9: la Lectura sin internet no se adelanta
            local t = lfs.attributes(archivo(v), "modification")
            if not t or os.time() - t >= vieja then return v end
        end
    end
    return nil
end

function Pantalla:adelantar()
    if not self.vivo or self.estado ~= "tablero" or os.time() - (self.toque_t or 0) >= ADELANTAR_SI_TOCO then return end
    if Red.pid then return self:adelantarLuego() end
    local cfg = Comun.config()
    local v = cfg and self:queAdelantar()
    if not v then return end
    local ancho, alto = math.min(Screen:getWidth(), Screen:getHeight()), math.max(Screen:getWidth(), Screen:getHeight())
    self.adelantando = v
    self:lanzar("adelantar", {
        url = cfg.puente .. "?ancho=" .. ancho .. "&alto=" .. alto,
        cabeceras = Red.cabecerasWorker(cfg, Lectura.cabecera(self, v, { ["X-Kindle-Vista"] = v, ["X-Kindle-Horizontal"] = "1" })),
        destino = archivo(v),
        tipo = "png",
        alListo = function(ok, meta)
            self.adelantando = nil
            if not self.vivo or not ok then return end   -- sin red: se prueba después de la próxima pantalla
            guardarMetaVista(v, meta.zonas, meta.firmas, meta.boleto, nil, meta.fotos)
            if v == "tablero" then
                Comun.guardarArchivo(Comun.ruta("tablero.giro"), meta.horizontal ~= "1" and "girada" or "horizontal")
                if meta.zonas and meta.zonas ~= "" then Comun.guardarArchivo(Comun.ruta("zonas.txt"), meta.zonas) end
            end
            self:adelantarLuego()
        end,
    })
end

function Pantalla:bajarArte()
    local cfg = Comun.config()
    if not cfg then return self:bajarTablero() end
    local json_destino = Comun.ruta("arte.json")
    self:lanzar("arte", {
        url = cfg.puente .. "arte?json=1",
        cabeceras = Red.cabecerasWorker(cfg),
        destino = json_destino,
        tipo = "json",
        alListo = function(ok, meta)
            if not self.vivo then return end
            self:leerMinutos(meta)
            local obra
            if ok then
                local ok_j, JSON = pcall(require, "json")
                local texto = Comun.leerArchivo(json_destino)
                if ok_j and texto then
                    local ok_d, o = pcall(JSON.decode, texto)
                    if ok_d and type(o) == "table" and Comun.arteOk(o.url) then obra = o end
                end
            end
            if not obra then return self:bajarTablero() end   -- sin Arte (o sin catálogo): sigue el tablero
            local destino = Comun.ruta("arte.png")
            -- La obra ya preparada en el Hub (de pie, girada, en 16 grises y con su pie): SIN la llave.
            self:lanzar("arte", {
                url = obra.url,
                cabeceras = {},
                destino = destino,
                tipo = "png",
                alListo = function(ok2)
                    if not self.vivo then return end
                    if ok2 and self:ponerImagen(destino, true) then
                        self.estado, self.mostrando = "arte", "arte"
                        self:ponerDatos(nil, nil, nil)
                        self:refrescar("full")
                        self:programar(self.min_arte)
                    else
                        self:bajarTablero()
                    end
                end,
            })
        end,
    })
end

function Pantalla:leerMinutos(meta)
    local t = Comun.minutos(meta and meta.rotar_tablero, nil)
    local a = Comun.minutos(meta and meta.rotar_arte, nil)
    if t then self.min_tablero = t; G_reader_settings:saveSetting("tablero_spacio_min_tablero", t) end
    if a then self.min_arte = a; G_reader_settings:saveSetting("tablero_spacio_min_arte", a) end
end

-- ── Toques ──

--- Un segundo toque en la misma zona muy seguido (el dedo que rebota) no cuenta.
function Pantalla:esDoble(id)
    local t = Comun.ahora()
    local u = self.ult_toque
    self.ult_toque = { id = id, t = t }
    return u ~= nil and u.id == id and t - u.t >= 0 and t - u.t < TOQUE_DOBLE
end

function Pantalla:onToque(_, ges)
    self.toque_t = os.time()
    if self.estado == "arte" then
        -- Tocar el Arte vuelve al tablero: primero la última imagen (al instante) y luego la nueva.
        self.estado, self.vista = "tablero", "tablero"
        if self:ultimaDe("tablero") then self.mostrando = "tablero"; self:refrescar() end
        self:bajarVista()
        return true
    end
    local z = self:zonaTocada(ges and ges.pos)
    if ges and ges.pos then Comun.anotarToque(self.vista, z and z.id or (self.girada and "girada" or "-"), ges.pos.x, ges.pos.y) end
    if not z then return true end
    if self:esDoble(z.id) then return true end
    local id = z.id
    if id == "inicio" then self:irA("tablero")
    elseif id == "libros" then self.app:abrirLibros()
    elseif id == "enfoque" then self.app:abrirEnfoque()
    elseif id == "ajustes" then self.app:abrirAjustes()
    elseif Comun.esVistaHub(id) then self:irA(id)
    elseif self.vista == "tablero" and id == "wifi" then self:tocarWifi(z)   -- el wifi del Inicio: el menú de red
    elseif self.vista == "tablero" and Comun.INICIO[id] then self:tocarInicio(z)   -- Inicio C: el bloque lleva a su pantalla
    elseif self.vista == "casa" and Comun.zonaCasa(id) then self:tocarCasa(z)
    elseif (self.vista == "musica" or self.vista == "tablero") and Comun.CONTROLES[id] then self:tocarMusica(z)   -- ⏯ ⏭ también en Sonando
    elseif self.vista == "lectura" and id == "abrir" then self:pulsar(z); self.app:abrirLectura()
    elseif self.vista == "lectura" and id == "guardada" then Guardada.tocar(self, z)   -- Ronda 9: cuánto hay guardado
    elseif self.vista == "lectura" and Lectura.esZona(id) then Lectura.tocar(self, z)   -- un tema, una página, el archivo, buscar o «‹ Temas»
    end
    return true
end

--- Cambia de pantalla: la última imagen de esa vista ya mismo (si hay) y luego la nueva. Si nunca se bajó, el tab se
--- marca al instante y abajo dice «Abriendo …».
function Pantalla:irA(vista)
    if self.estado == "tablero" and vista == self.vista and self.mostrando == vista then
        self:notar(Idioma.t("Actualizando…"), "cargando")
        return self:bajarVista()
    end
    local desde = self.mostrando or self.vista
    self.vista, self.estado, self.pendiente = vista, "tablero", nil
    Comun.contarUso(vista)
    if self:ultimaDe(vista) then
        self.mostrando = vista
        self:refrescar()
        local lfs = require("libs/libkoreader-lfs")
        local t = lfs.attributes(archivo(vista), "modification")
        if not t or os.time() - t >= AL_DIA_SEG then self:notar(Idioma.t("Actualizando…"), "cargando") elseif self.nota then self:notar(nil) end
    else
        self:marcarMenu(desde, vista)
        self:notar(vista == "tablero" and Idioma.t("Abriendo el tablero…") or vista == "configurar" and Idioma.t("Abriendo el código…")
            or Idioma.t("Abriendo {nombre}…", { nombre = Comun.nombre(vista) }), "cargando")
    end
    self:bajarVista()
end

--- Inicio C: un bloque del Inicio → su pantalla (Para hoy y «Prioridad de hoy» → Enfoque, que es del Kindle).
function Pantalla:tocarInicio(z)
    local destino = Comun.INICIO[z.id]
    if destino == "enfoque" then return self.app:abrirEnfoque() end
    self:irA(destino)
end

--- Un toque en Casa. Pestaña, vista o página: se pide Casa otra vez con X-Kindle-Casa (nada va a la casa).
--- «Actualizar»: el Hub le pregunta a Google. Un dispositivo: su tarjeta queda marcada y la nota dice «Prendiendo…»
--- mientras va la orden; sin boleto que sirva (la imagen es la guardada, o venció), el toque espera a la pantalla nueva y
--- se manda solo si el dispositivo sigue ahí (seguirPendiente).
function Pantalla:tocarCasa(z)
    local c = Comun.zonaCasa(z.id)
    if c.nav then
        self:pulsar(z)
        self.casa_nav = z.id
        self:notar(z.id == "vista" and Idioma.t("Cambiando la vista…") or Idioma.t("Abriendo…"), "cargando")
        return self:bajarVista()
    end
    if c.actualizar then
        self:pulsar(z)
        return self:revisarCasa(true)
    end
    if self.red == "accion" then self:pulsar(z); return self:notar(Idioma.t("Un momento: mando el botón anterior…")) end
    self:pulsar(z, true)
    local firma = self.firmas[c.i + 1]
    if not self:boletoVale() then
        self.pendiente = { i = c.i, letra = c.letra, firma = firma }
        self:notar(Idioma.t("Actualizando Casa…"), "cargando")
        if self.red ~= "vista" then self:bajarVista() end
        return
    end
    self:accion({ accion = "casa", z = z.id, t = self.boleto }, { firma = firma, letra = c.letra })
end

--- Corregir el estado de Casa: el Hub le pregunta a Google cómo están los de la pestaña (POST /accion con z «revisar» o,
--- con «Actualizar», «actualizar»; sin boleto: no manda nada a la casa). Lo que pidió el Hub (X-Casa-Revisar) va callado
--- y cede ante cualquier toque; si algo cambió, Casa se baja otra vez.
function Pantalla:revisarCasa(forzar)
    local cfg, motivo = Comun.config()
    if not cfg then return forzar and self:notar(motivo) end
    local destino = Comun.ruta("revisar.json")
    local lanzado = self:lanzar(forzar and "accion" or "revisar", {
        url = cfg.puente .. "accion",
        cuerpo = require("json").encode({ accion = "casa", z = forzar and "actualizar" or "revisar" }),
        cabeceras = Red.cabecerasWorker(cfg, { ["Content-Type"] = "application/json" }),
        destino = destino,
        tipo = "json",
        siempre = true,
        alListo = function(_, meta)
            local r
            local okd, x = pcall(function() return require("json").decode(Comun.leerArchivo(destino)) end)
            if okd and type(x) == "table" then r = x end
            os.remove(destino)
            if not self.vivo then return end
            if forzar then
                self:notar(r and tostring(r.texto or r.error or Idioma.t("Listo.")) or (tonumber(meta and meta.codigo) and Idioma.t("No se pudo: el Hub no respondió, prueba otra vez.") or Idioma.t("No se pudo: no hay internet, prueba otra vez.")))
            end
            if self.vista == "casa" and (forzar or (r and r.cambio == true)) then self:bajarVista() end
        end,
    })
    if forzar then self:notar(lanzado and Idioma.t("Preguntándole a Google Home…") or Idioma.t("Un momento: mando el botón anterior…"), lanzado and true or nil) end
end

function Pantalla:tocarMusica(z)
    self:pulsar(z)
    if self.red == "accion" then return self:notar(Idioma.t("Un momento: mando el botón anterior…")) end
    self:accion({ accion = "musica", control = z.id })
end

--- Llegó la pantalla Casa con un toque esperando: se manda si el botón sigue (la misma huella; sin huellas, la misma
--- imagen); si no, la nota dice que Casa cambió.
function Pantalla:seguirPendiente(igual)
    local p = self.pendiente
    self.pendiente = nil
    if not p or self.vista ~= "casa" then return end
    if not self:boletoVale() then self:soltar(); return self:notar(Idioma.t("No se pudo: Casa no respondió, prueba otra vez.")) end
    local i
    if p.firma and #self.firmas > 0 then
        for j, f in ipairs(self.firmas) do if f == p.firma then i = j - 1; break end end
    elseif igual then i = p.i end
    if not i then self:soltar(); return self:notar(Idioma.t("Casa cambió: aquí están los dispositivos nuevos.")) end
    self:accion({ accion = "casa", z = "d" .. i .. p.letra, t = self.boleto }, { firma = p.firma, letra = p.letra, reintento = p.reintento })
end

--- Un botón de Casa o de Música → el Worker (POST /accion, la llave solo en el encabezado) → una nota corta. Casa: la
--- respuesta trae el boleto nuevo y Casa se baja otra vez con el estado nuevo; Música: se baja otra vez con lo que suena.
function Pantalla:accion(o, extra)
    extra = extra or {}
    local cfg, motivo = Comun.config()
    if not cfg then return self:notar(motivo) end
    local destino = Comun.ruta("accion.json")
    local vista = self.vista
    local lanzado = self:lanzar("accion", {
        url = cfg.puente .. "accion",
        cuerpo = require("json").encode(o),
        cabeceras = Red.cabecerasWorker(cfg, { ["Content-Type"] = "application/json" }),
        destino = destino,
        tipo = "json",
        siempre = true,   -- el error del Hub también trae su texto
        alListo = function(_, meta)
            local r
            local okd, x = pcall(function() return require("json").decode(Comun.leerArchivo(destino)) end)
            if okd and type(x) == "table" then r = x end
            os.remove(destino)
            if not self.vivo then return end
            if o.accion == "casa" then self:soltar() end
            if o.accion == "casa" and r then self:ponerBoleto(r.boleto) end
            if r and r.ok then
                self:notar(tostring(r.texto or Idioma.t("Listo.")))
            elseif r and r.refrescar == true and o.accion == "casa" and not extra.reintento and self.vista == "casa" then
                -- El boleto venció o la lista cambió (no se mandó nada): Casa se baja otra vez y el toque se repite si el
                -- botón sigue ahí. Sin culpar a nadie.
                local zc = Comun.zonaCasa(o.z) or {}
                self.pendiente = { i = zc.i, letra = zc.letra, firma = extra.firma, reintento = true }
                self:notar(Idioma.t("Actualizando Casa…"), "cargando")
                return self:bajarVista()
            elseif r and r.error then
                self:notar(tostring(r.error))
            else
                self:notar(tonumber(meta and meta.codigo) and Idioma.t("No se pudo: el Hub no respondió, prueba otra vez.") or Idioma.t("No se pudo: no hay internet, prueba otra vez."))
            end
            if self.vista ~= vista then return end
            if vista == "lectura" and o.accion == "lectura_temas" then
                -- Ronda 10 · Mis temas: guardado, vuelve al índice; si no se pudo, se queda en la selección para probar otra vez.
                if r and r.ok then self.lectura_nav = nil; self:bajarVista() end
                return
            end
            if vista == "musica" or vista == "tablero" then
                -- Spotify tarda un momento en reflejar la orden (en el Inicio, Sonando se ve en el tablero nuevo).
                UIManager:scheduleIn(1.5, function() if self.vivo and self.vista == vista and not Red.pid then self:bajarVista() end end)
            elseif vista == "casa" then
                self:bajarVista()   -- el estado nuevo (y, si un Worker viejo no mandó el boleto nuevo, uno que sirva)
            end
        end,
    })
    if not lanzado then if o.accion == "casa" then self:soltar() end; return self:notar(Idioma.t("Un momento: mando el botón anterior…")) end
    if o.accion == "casa" then self:usarBoleto() end   -- el boleto vale una vez
    self:notar(o.accion == "casa" and (Comun.casaDice(extra.letra) or Idioma.t("Mandando…")) or Idioma.t("Un momento…"), true)
end

--- El punto tocado (pantalla) → píxeles de la imagen → la zona que manda el Hub (o la más cercana, hasta MARGEN).
function Pantalla:zonaTocada(pos)
    if not pos or not self.img or self.girada then return nil end
    local nativo = self.zonas_ancho or math.max(Screen:getWidth(), Screen:getHeight())
    local escala = self.img.w / nativo
    if escala <= 0 then return nil end
    local x = (pos.x - self.dimen.x - self.img.x) / escala
    local y = (pos.y - self.dimen.y - self.img.y) / escala
    -- La franja del menú va por su cuenta (la misma del Hub), no por las zonas que llegaron: así Ajustes y las demás
    -- opciones responden siempre, también con zonas viejas, cortadas o sin el menú (Juan, 5-dic-2026).
    local m = self.con_menu and Comun.menuEn(nativo, math.floor(self.img.h / escala + 0.5), x, y)
    if m then return m end
    return Comun.zonaCerca(self.zonas, x, y, MARGEN)
end

function Pantalla:onMantener()
    local dialogo
    dialogo = ButtonDialog:new{
        buttons = {
            { { text = Idioma.t("Libros"), callback = function() UIManager:close(dialogo); self.app:abrirLibros() end } },
            { { text = Idioma.t("Volver al tablero"), callback = function() UIManager:close(dialogo); self:irA("tablero") end } },
            { { text = Idioma.t("Actualizar"), callback = function() UIManager:close(dialogo); self:notar(Idioma.t("Actualizando…"), "cargando"); self:bajarVista() end } },
            { { text = Idioma.t("Ajustes"), callback = function() UIManager:close(dialogo); self.app:abrirAjustes() end } },
            { { text = Idioma.t("Salir a KOReader"), callback = function() UIManager:close(dialogo); self.app:salir() end } },
            { { text = Idioma.t("Seguir aquí"), callback = function() UIManager:close(dialogo) end } },
        },
    }
    UIManager:show(dialogo)
    return true
end

-- ── Cargador, sueño y cierre ──

function Pantalla:onCharging()
    Comun.despierto(Comun.alCargador(true))
    if self.estado == "tablero" then self:programar(self.min_tablero) end
end

function Pantalla:onNotCharging()
    -- NotCharging llega también al llenarse con el cable puesto (Juan, 2-dic-2026): enchufado y lleno no se duerme.
    if Comun.alCargador(false) then Comun.despierto(true); return end
    Comun.despierto(false)
    -- Con batería la rotación sigue (Ronda 7): el Arte se queda hasta su turno.
    -- Con batería, la pantalla de descanso al día (por si se duerme pronto).
    local cfg = Comun.config()
    if cfg and not Red.pid then self:quizasReposo(cfg) end
end

function Pantalla:desprogramar()
    UIManager:unschedule(self.tarea)
    UIManager:unschedule(self.tarea_nota)
    UIManager:unschedule(self.tarea_pulso)
    UIManager:unschedule(self.tarea_adelantar)
    if self.tarea_estado then UIManager:unschedule(self.tarea_estado) end
    Guardada.parar(self)
end

function Pantalla:onSuspend()
    self:desprogramar()
    self:cancelarRed()
    self.luego, self.pendiente, self.pulsado, self.casa_nav = false, nil, nil, nil
end

function Pantalla:onResume()
    -- PROBAR EN EL KINDLE: que Resume llegue a este widget al despertar (UIManager lo manda a toda la pila).
    if self.vivo then self:empezar() end
end

function Pantalla:onShowingReader()
    self.app:olvidar(self)
    UIManager:close(self)
end

function Pantalla:onCloseWidget()
    self.vivo = false
    self:desprogramar()
    self:cancelarRed()
    Comun.despierto(false)
    if self.imagen then self.imagen:free(); self.imagen = nil end
    Lectura.soltarFotos(self)
    if self.aviso then self.aviso:free(); self.aviso = nil end
    if self.nota and self.nota.widget then self.nota.widget:free() end
    self.nota = nil
end

-- ── Batería y wifi en el Inicio (Ronda 8, Juan 30-nov-2026): tablero_estado.lua lee, pinta y abre el menú de red ──
-- El Hub deja la zona «estado» (se pinta encima, con el respaldo de X-Kindle-Bateria abajo) y la zona «wifi» (se toca).

function Pantalla:zonaPorId(id)
    for _, z in ipairs(self.zonas or {}) do if z.id == id then return z end end
end

--- Encima de la zona «estado»: lo de este momento (solo en el Inicio).
function Pantalla:pintarEstado(bb)
    if self.mostrando ~= "tablero" or self.estado ~= "tablero" then return end
    local r = self:rectPantalla(self:zonaPorId("estado"))
    if not r then return end
    self.bateria_wifi = Estado.leer()
    Estado.pintar(bb, r, self.bateria_wifi)
end

--- Cada Estado.CADA segundos (y al volver de la red): si la batería o el wifi cambiaron, se repinta solo esa zona.
function Pantalla:revisarEstado()
    self.tarea_estado = self.tarea_estado or function() self:revisarEstado() end
    UIManager:unschedule(self.tarea_estado)
    if not self.vivo then return end
    UIManager:scheduleIn(Estado.CADA, self.tarea_estado)
    if self.mostrando ~= "tablero" or self.estado ~= "tablero" or not self.bateria_wifi then return end
    local r = self:rectPantalla(self:zonaPorId("estado"))
    if r and Estado.firma(Estado.leer()) ~= Estado.firma(self.bateria_wifi) then UIManager:setDirty(self, "ui", r) end   -- parcial, sin parpadeo
end

--- Tocar el wifi: el menú de red en español (encender, apagar, conectar de nuevo, elegir una red).
function Pantalla:tocarWifi(z)
    self:pulsar(z)
    Estado.menuWifi(function() if self.vivo then self:revisarEstado() end end)
end

function Pantalla:onNetworkConnected() if self.vivo then self:revisarEstado() end end
function Pantalla:onNetworkDisconnected() if self.vivo then self:revisarEstado() end end

return Pantalla

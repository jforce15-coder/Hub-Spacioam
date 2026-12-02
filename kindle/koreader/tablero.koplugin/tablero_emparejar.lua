--[[
Tablero · emparejar este Kindle (Spacio AM, Juan 2-dic-2026, #1170 T2: «onboarding intuitivo y fácil… desde el celular»).
Sin llave en pantalla.conf, el tablero no abre: muestra un código de 6 dígitos grande y «Aprueba este Kindle en Ajustes →
Kindle del Hub». Nadie copia llaves a mano:
1. El Kindle inventa su PARTE: 16 bytes de /dev/urandom en hexadecimal (si no puede leerlo, no pide nada: nunca un azar
   débil).
2. POST {PUENTE}emparejar con {"parte": …} y SIN llave → { codigo, sal, vence, cada }. Su llave es kdl_ + parte + sal y
   vive solo en la memoria mientras espera (self.pendiente); el Hub guarda solo su huella (apps-script/kindleemparejar.js).
   La respuesta (con la sal) se borra del disco apenas se lee.
3. Cada «cada» segundos pregunta GET {PUENTE}emparejar/estado con esa llave SOLO en X-Kindle-Llave (nunca en la URL ni
   en un registro): «esperando», «vencido» (pide otro código solo) o «listo» (con el menú de su perfil).
4. «listo»: guarda la llave en pantalla.conf (Comun.guardarLlave: solo la línea LLAVE=), el menú del perfil
   (Comun.ponerMenu: lo que dice el propio Kindle, p. ej. «Mi tablero») y abre el tablero; en un Kindle de familia (sin
   marca), el QR de la configuración en el celular (vista «configurar», #1170 T4).
Topes: CODIGOS_MAX códigos seguidos sin aprobar y se queda quieto hasta un toque (no gasta al Hub si nadie mira); si la
pantalla se cierra, deja de preguntar. Sin red lo dice y vuelve a probar a los SIN_RED_SEG.
Mantener el dedo: Libros o Salir a KOReader.
--]]

local Blitbuffer = require("ffi/blitbuffer")
local ButtonDialog = require("ui/widget/buttondialog")
local Device = require("device")
local Font = require("ui/font")
local Geom = require("ui/geometry")
local GestureRange = require("ui/gesturerange")
local InputContainer = require("ui/widget/container/inputcontainer")
local TextBoxWidget = require("ui/widget/textboxwidget")
local TextWidget = require("ui/widget/textwidget")
local UIManager = require("ui/uimanager")
local Comun = require("tablero_comun")
local Red = require("tablero_red")
local Screen = Device.screen

local Emparejar = InputContainer:extend{
    name = "tablero_emparejar",
    covers_fullscreen = true,
    app = nil,
}

local CODIGOS_MAX = 3      -- códigos seguidos sin aprobar (30 min); después espera un toque
local SIN_RED_SEG = 30     -- sin internet: vuelve a probar a los tantos segundos
local CADA_MIN = 3         -- nunca pregunta más seguido que esto (segundos)
local OCUPADA_SEG = 2      -- si la red está en otra cosa, vuelve a mirar a los tantos segundos

--- 16 bytes de /dev/urandom en hexadecimal (la parte del Kindle), o nil si no se pudo.
function Emparejar.azar()
    local f = io.open("/dev/urandom", "rb")
    if not f then return nil end
    local b = f:read(16)
    f:close()
    if type(b) ~= "string" or #b ~= 16 then return nil end
    return (b:gsub(".", function(c) return string.format("%02x", c:byte()) end))
end

--- ¿Hace falta emparejar? Sí, si no hay llave pero sí la dirección del Worker (la dejó el instalador).
function Emparejar.hayQue()
    return Comun.config() == nil and Comun.puente() ~= nil
end

--- «482913» → «482 913».
function Emparejar.verCodigo(c) return tostring(c or ""):sub(1, 3) .. " " .. tostring(c or ""):sub(4, 6) end

function Emparejar:init()
    self.dimen = Geom:new{ x = 0, y = 0, w = Screen:getWidth(), h = Screen:getHeight() }
    self.ges_events = {
        Toque = { GestureRange:new{ ges = "tap", range = function() return self.dimen end } },
        Mantener = { GestureRange:new{ ges = "hold", range = function() return self.dimen end } },
    }
    self.vivo = true
    self.codigos = 0
    self.estado = "pidiendo"
    self.tarea = function() self:siguiente() end
end

function Emparejar:onShow() self:pedirCodigo() end

--- Lo que se ve: { titulo, codigo, texto, abajo }.
function Emparejar:textos()
    local e = self.estado
    if e == "codigo" then
        return { titulo = "Aprueba este Kindle", codigo = Emparejar.verCodigo(self.codigo),
            texto = "En el celular, en la app de Alma: Ajustes → Kindle. Escribe este código, elige de quién es este Kindle y toca Aprobar.",
            abajo = "El código vale 10 minutos; si vence, sale otro solo. Mantén el dedo para salir a KOReader." }
    elseif e == "listo" then
        return { titulo = "Listo", texto = Comun.marca() == "" and "Este Kindle ya está aprobado. Ahora, el código para configurarlo desde el celular…" or "Este Kindle ya está aprobado. Abriendo el tablero…" }
    elseif e == "pausa" then
        return { titulo = "Aprueba este Kindle", texto = "Nadie aprobó los últimos códigos. Toca la pantalla para pedir otro.", abajo = "Mantén el dedo para salir a KOReader." }
    elseif e == "sin_red" then
        return { titulo = "Sin internet", texto = "Conecta el wifi del Kindle. Pruebo otra vez en un momento, o toca la pantalla.", abajo = "Mantén el dedo para salir a KOReader." }
    elseif e == "error" then
        return { titulo = "No se pudo", texto = self.error or "Algo falló. Toca la pantalla para probar otra vez.", abajo = "Mantén el dedo para salir a KOReader." }
    end
    return { titulo = "Aprueba este Kindle", texto = "Pidiendo un código…" }
end

function Emparejar:paintTo(bb, x, y)
    self.dimen.x, self.dimen.y = x, y
    local W, H = self.dimen.w, self.dimen.h
    bb:paintRect(x, y, W, H, Blitbuffer.COLOR_WHITE)
    local t = self:textos()
    local ancho = math.floor(W * 0.72)
    local function centrado(w, yy) local s = w:getSize(); w:paintTo(bb, x + math.floor((W - s.w) / 2), y + yy); local h = s.h; w:free(); return h end
    local yy = math.floor(H * 0.14)
    yy = yy + centrado(TextWidget:new{ text = t.titulo, face = Font:getFace("tfont", 26) }, yy) + math.floor(H * 0.05)
    if t.codigo then
        yy = yy + centrado(TextWidget:new{ text = t.codigo, face = Font:getFace("tfont", 64) }, yy) + math.floor(H * 0.05)
    end
    yy = yy + centrado(TextBoxWidget:new{ text = t.texto, face = Font:getFace("cfont", 20), width = ancho, alignment = "center" }, yy)
    if t.abajo then
        local w = TextBoxWidget:new{ text = t.abajo, face = Font:getFace("cfont", 14), width = ancho, alignment = "center", fgcolor = Blitbuffer.COLOR_GRAY_7 }
        local s = w:getSize()
        w:paintTo(bb, x + math.floor((W - s.w) / 2), y + H - s.h - math.floor(H * 0.06))
        w:free()
    end
end

function Emparejar:mostrar(estado)
    self.estado = estado
    UIManager:setDirty(self, "ui")
end

function Emparejar:programar(seg)
    UIManager:unschedule(self.tarea)
    if self.vivo then UIManager:scheduleIn(seg, self.tarea) end
end

--- Lo que toca ahora: pedir un código o preguntar por el de ahora.
function Emparejar:siguiente()
    if not self.vivo then return end
    if self.pendiente then self:preguntar() else self:pedirCodigo() end
end

--- Lee y borra la respuesta JSON del Worker; nil si no se entiende.
local function leerJson(ruta)
    local t = Comun.leerArchivo(ruta)
    os.remove(ruta)
    if not t then return nil end
    local ok, j = pcall(function() return require("json").decode(t) end)
    return ok and type(j) == "table" and j or nil
end

--- Un pedido al Worker (POST si hay cuerpo). Si la red está en otra cosa, vuelve a mirar en un momento.
function Emparejar:pedir(o)
    o.destino, o.tipo, o.siempre = Comun.ruta("emparejar.json"), "json", true
    local n = (self.n or 0) + 1
    self.n = n
    local listo = o.alListo
    o.alListo = function(ok, meta)
        if not self.vivo or self.n ~= n then os.remove(o.destino); return end
        listo(ok, meta, leerJson(o.destino))
    end
    if not Red.bajar(o) then self:programar(OCUPADA_SEG) end
end

--- Pide un código nuevo (con una parte nueva). Lo de antes se olvida.
function Emparejar:pedirCodigo()
    self.pendiente, self.codigo = nil, nil
    local puente, motivo = Comun.puente()
    if not puente then self.error = motivo; return self:mostrar("error") end
    if self.codigos >= CODIGOS_MAX then return self:mostrar("pausa") end
    local parte = Emparejar.azar()
    if not parte then self.error = "Este Kindle no pudo inventar su parte de la llave (/dev/urandom). Reinicia el Kindle y prueba otra vez."; return self:mostrar("error") end
    self.codigos = self.codigos + 1
    self:pedir{
        url = puente .. "emparejar",
        cabeceras = { ["Content-Type"] = "application/json" },
        cuerpo = require("json").encode({ parte = parte }),
        alListo = function(ok, meta, j)
            local sal = j and tostring(j.sal or "") or ""
            local cod = j and tostring(j.codigo or "") or ""
            if ok and j and j.ok and cod:match("^%d%d%d%d%d%d$") and #sal == 32 and sal:match("^[0-9a-f]+$") then
                self.pendiente = "kdl_" .. parte .. sal
                self.codigo, self.cada = cod, math.max(CADA_MIN, tonumber(j.cada) or 5)
                self:mostrar("codigo")
                return self:programar(self.cada)
            end
            self.codigos = self.codigos - 1   -- no llegó un código: no cuenta para el tope
            return self:fallo(meta, j)
        end,
    }
end

--- ¿Ya lo aprobaron? (con la llave que armó, solo en el encabezado)
function Emparejar:preguntar()
    local puente = Comun.puente()
    if not puente or not self.pendiente then return self:pedirCodigo() end
    self:pedir{
        url = puente .. "emparejar/estado",
        cabeceras = { ["X-Kindle-Llave"] = self.pendiente },
        alListo = function(ok, meta, j)
            if not (ok and j and j.ok) then return self:fallo(meta, j) end
            if j.estado == "listo" then return self:listo(j.menu) end
            if j.estado == "esperando" then
                if tostring(j.codigo or "") ~= self.codigo and tostring(j.codigo or ""):match("^%d%d%d%d%d%d$") then self.codigo = tostring(j.codigo); self:mostrar("codigo") end
                if self.estado ~= "codigo" then self:mostrar("codigo") end
                return self:programar(self.cada or 5)
            end
            return self:pedirCodigo()   -- vencido: otro código, solo
        end,
    }
end

--- Sin red, o el Hub dijo que no: lo dice y vuelve a probar (o espera un toque si el Hub dijo por qué).
function Emparejar:fallo(meta, j)
    if not tonumber(meta and meta.codigo) then
        self:mostrar("sin_red")
        return self:programar(SIN_RED_SEG)
    end
    local t = j and type(j.error) == "string" and j.error or nil
    self.error = t and (t:gsub("%c", " "):sub(1, 160) .. " Toca la pantalla para probar otra vez.") or nil
    self:mostrar("error")
    return self:programar(SIN_RED_SEG)
end

--- Aprobado: la llave queda en pantalla.conf, el menú del perfil en el Kindle y se abre el tablero.
function Emparejar:listo(menu)
    local llave = self.pendiente
    self.pendiente = nil
    UIManager:unschedule(self.tarea)
    if not Comun.guardarLlave(llave) then
        self.error = "No pude guardar la llave en pantalla.conf. Revisa que el Kindle no esté conectado a la computadora y toca la pantalla."
        return self:mostrar("error")
    end
    if menu then Comun.ponerMenu(menu) end
    self:mostrar("listo")
    UIManager:scheduleIn(1, function()
        if not (self.vivo and self.app) then return end
        if Comun.marca() == "" then self.app:abrirVista("configurar") else self.app:abrirTablero() end   -- #1170 T4: familia, al celular
    end)
end

function Emparejar:onToque()
    if self.estado == "pausa" or self.estado == "sin_red" or self.estado == "error" then
        self.codigos = 0
        self:mostrar("pidiendo")
        self:siguiente()
    end
    return true
end

function Emparejar:onMantener()
    local d
    d = ButtonDialog:new{
        buttons = {
            { { text = "Libros", callback = function() UIManager:close(d); self.app:abrirLibros() end } },
            { { text = "Salir a KOReader", callback = function() UIManager:close(d); self.app:salir() end } },
            { { text = "Seguir aquí", callback = function() UIManager:close(d) end } },
        },
    }
    UIManager:show(d)
    return true
end

function Emparejar:onCloseWidget()
    self.vivo = false
    self.pendiente = nil
    UIManager:unschedule(self.tarea)
    if self.app and self.app.olvidar then self.app:olvidar(self) end
end

return Emparejar

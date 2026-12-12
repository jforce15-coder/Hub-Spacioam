--[[
Tablero · emparejar este Kindle (Spacio AM, Juan 2-dic-2026, #1170 T2: «onboarding intuitivo y fácil… desde el celular»).
Sin llave en pantalla.conf, el tablero no abre: muestra un código de 6 dígitos grande y «Aprueba este Kindle en Ajustes →
Kindle del Hub». Nadie copia llaves a mano:
1. El Kindle inventa su PARTE: 16 bytes de /dev/urandom en hexadecimal (si no puede leerlo, no pide nada: nunca un azar
   débil).
2. POST {PUENTE}emparejar con {"parte": …} y SIN llave → { codigo, sal, vence, cada }. Su llave es kdl_ + parte + sal
   (self.pendiente); el Hub guarda solo su huella (apps-script/kindleemparejar.js). La respuesta del Worker se borra del
   disco apenas se lee.
3. Cada «cada» segundos pregunta GET {PUENTE}emparejar/estado con esa llave SOLO en X-Kindle-Llave (nunca en la URL ni
   en un registro): «esperando», «vencido» (pide otro código solo, con la MISMA parte) o «listo» (con el menú de su perfil).
4. «listo»: guarda la llave en pantalla.conf (Comun.guardarLlave: solo la línea LLAVE=), el menú del perfil
   (Comun.ponerMenu: lo que dice el propio Kindle, p. ej. «Mi tablero») y abre el tablero; en un Kindle de familia (sin
   marca), el QR de la configuración en el celular (vista «configurar», #1170 T4).
Un Kindle, una parte (2-dic-2026: reabrir KOReader inventaba otra parte y pedía otro código, así el principal aprobaba un
código que el Kindle ya no tenía y los 5 lugares del Hub se llenaban con un solo Kindle): la parte, la sal y el código se
guardan en GUARDADO (la caché del complemento, el mismo disco donde queda pantalla.conf) y se reusan al reabrir, al
reintentar tras un error y al vencer el código. Solo se olvidan con «listo» (ya está en pantalla.conf) o cuando el Hub dice
que esa parte no sirve (400/401).
Lo que se ve dice la verdad (2-dic-2026): 429 = «Espera unos minutos» con el texto del Hub; otra respuesta del servidor =
su texto; «Sin internet» solo si nadie contestó y KOReader dice que el wifi no está conectado; con wifi y sin respuesta,
«El Hub no contestó» (Emparejar.motivo).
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
local Idioma = require("tablero_idioma")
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
local ESPERA_SEG = 90      -- el Hub pidió esperar (429): vuelve a probar a los tantos segundos
local GUARDADO = "emparejar.txt"   -- PARTE, SAL y CODIGO mientras espera (en la caché del complemento)
local HEX32 = "^" .. string.rep("[0-9a-f]", 32) .. "$"

--- 16 bytes de /dev/urandom en hexadecimal (la parte del Kindle), o nil si no se pudo.
function Emparejar.azar()
    local f = io.open("/dev/urandom", "rb")
    if not f then return nil end
    local b = f:read(16)
    f:close()
    if type(b) ~= "string" or #b ~= 16 then return nil end
    return (b:gsub(".", function(c) return string.format("%02x", c:byte()) end))
end

--- Lo que este Kindle guardó mientras espera: { parte, sal, codigo } (sal y código solo si los tres están bien formados) o nil.
function Emparejar.leerGuardado()
    local o = Comun.leerConfTexto(Comun.leerArchivo(Comun.ruta(GUARDADO)) or "")
    local parte, sal, cod = tostring(o.PARTE or ""), tostring(o.SAL or ""), tostring(o.CODIGO or "")
    if not parte:match(HEX32) then return nil end
    if sal:match(HEX32) and cod:match("^%d%d%d%d%d%d$") then return { parte = parte, sal = sal, codigo = cod } end
    return { parte = parte }
end

--- Guarda la parte (y, con código, su sal y su código) para reusarla si KOReader se cierra antes del «listo».
function Emparejar.guardar(parte, sal, codigo)
    local t = "PARTE=" .. parte .. "\n" .. (sal and ("SAL=" .. sal .. "\nCODIGO=" .. codigo .. "\n") or "")
    return Comun.guardarArchivo(Comun.ruta(GUARDADO), t)
end

function Emparejar.olvidarGuardado() os.remove(Comun.ruta(GUARDADO)) end

--- ¿KOReader dice que el wifi está conectado? (tablero_estado.lua, NetworkMgr)
local function wifiConectado()
    local ok, e = pcall(function() return require("tablero_estado").leer() end)
    return ok and type(e) == "table" and e.wifi and e.conectado and true or false
end

--- Qué pasó con un pedido que no trajo lo esperado → estado, texto. Con un código HTTP contestó el servidor (nunca es
--- «sin internet»): 429 = «espera» (el Hub o el Worker pidieron esperar) y lo demás «error», con el texto que mandaron.
--- Sin código HTTP nadie contestó: «sin_red» si el wifi no está conectado, «sin_respuesta» si lo está.
function Emparejar.motivo(meta, j, conectado)
    local http = tonumber(meta and meta.codigo)
    local t = j and type(j.error) == "string" and j.error:gsub("%c", " "):sub(1, 160) or nil
    if http == 429 then return "espera", t end
    if http or t then return "error", t end
    if not conectado then return "sin_red" end
    return "sin_respuesta", Emparejar.porQue(meta and meta.codigo)
end

--- Nadie contestó: por qué, en palabras, desde el error de LuaSocket o LuaSec (meta.codigo), como porque() de tablero.sh
--- (Juan, 9-dic-2026: el Kindle de Christine decía solo «El Hub no contestó» y no se sabía qué arreglar). Con el año del
--- Kindle antes de 2026 la causa es la fecha (un Kindle viejo que se quedó sin batería vuelve a 2012 o a 1970 y la
--- conexión segura falla). El error va entre paréntesis, corto y limpio, para leerlo en una foto de la pantalla.
function Emparejar.porQue(err, ahora)
    ahora = ahora or os.time()
    local e = tostring(err or ""):lower():gsub("[^%w%.,:;%-_/ ]", ""):sub(1, 60)
    local det = e ~= "" and (" (" .. e .. ")") or ""
    if (tonumber(os.date("%Y", ahora)) or 0) < 2026 then
        return Idioma.t("La fecha del Kindle está mal ({fecha}). Corrígela en los ajustes del Kindle (Opciones del dispositivo → Hora del dispositivo) y toca la pantalla.", { fecha = os.date("%Y-%m-%d", ahora) }) .. det
    end
    if e == "sin-archivo" then return Idioma.t("No pude escribir en la memoria del Kindle. Revisa que no esté conectado a la computadora.") end
    if e:find("not known", 1, true) or e:find("nodename", 1, true) or e:find("resolve", 1, true) then
        return Idioma.t("El Kindle no encuentra el servidor: el wifi está conectado pero no llega a internet.") .. det
    end
    if e:find("timeout", 1, true) then return Idioma.t("El Hub tardó demasiado en contestar.") .. det end
    if e:find("certificate", 1, true) or e:find("ssl", 1, true) or e:find("handshake", 1, true) or e:find("tls", 1, true) then
        return Idioma.t("Falló la conexión segura con el Hub.") .. det
    end
    if e:find("refused", 1, true) or e:find("unreachable", 1, true) then return Idioma.t("No se pudo conectar con el servidor.") .. det end
    if e:find("closed", 1, true) then return Idioma.t("La conexión se cortó.") .. det end
    return Idioma.t("El wifi está conectado, pero el Hub no contestó.") .. det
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

--- Al abrir: si hay un código guardado, sigue preguntando con esa misma llave (puede que ya esté aprobado); si no, pide uno.
function Emparejar:onShow()
    local g = Emparejar.leerGuardado()
    if g then self.parte = g.parte end
    if g and g.sal then
        self.pendiente = "kdl_" .. g.parte .. g.sal
        self.codigo, self.cada = g.codigo, 5
        self:mostrar("codigo")
        return self:preguntar()
    end
    self:pedirCodigo()
end

--- Lo que se ve: { titulo, codigo, texto, abajo }.
function Emparejar:textos()
    local e = self.estado
    if e == "codigo" then
        return { titulo = Idioma.t("Aprueba este Kindle"), codigo = Emparejar.verCodigo(self.codigo),
            texto = Idioma.t("En el celular, en la app de Alma: Ajustes → Kindle. Escribe este código, elige de quién es este Kindle y toca Aprobar."),
            abajo = Idioma.t("El código vale 10 minutos; si vence, sale otro solo. Mantén el dedo para salir a KOReader.") }
    elseif e == "listo" then
        return { titulo = Idioma.t("Listo"), texto = Comun.marca() == "" and Idioma.t("Este Kindle ya está aprobado. Ahora, el código para configurarlo desde el celular…") or Idioma.t("Este Kindle ya está aprobado. Abriendo el tablero…") }
    elseif e == "pausa" then
        return { titulo = Idioma.t("Aprueba este Kindle"), texto = Idioma.t("Nadie aprobó los últimos códigos. Toca la pantalla para pedir otro."), abajo = Idioma.t("Mantén el dedo para salir a KOReader.") }
    elseif e == "espera" then
        return { titulo = Idioma.t("Espera unos minutos"), texto = Idioma.t("{motivo} Pruebo otra vez solo en un rato, o toca la pantalla.", { motivo = self.error or Idioma.t("El Hub pidió esperar un poco.") }), abajo = Idioma.t("Mantén el dedo para salir a KOReader.") }
    elseif e == "sin_red" then
        return { titulo = Idioma.t("Sin internet"), texto = Idioma.t("Conecta el wifi del Kindle. Pruebo otra vez en un momento, o toca la pantalla."), abajo = Idioma.t("Mantén el dedo para salir a KOReader.") }
    elseif e == "sin_respuesta" then
        return { titulo = Idioma.t("El Hub no contestó"), texto = Idioma.t("{motivo} Pruebo otra vez en un momento, o toca la pantalla.", { motivo = self.error or Idioma.t("El wifi está conectado, pero el Hub no contestó.") }),
            abajo = Idioma.t("Fecha del Kindle: {fecha}. Mantén el dedo para salir a KOReader.", { fecha = os.date("%Y-%m-%d %H:%M") }) }
    elseif e == "error" then
        return { titulo = Idioma.t("No se pudo"), texto = self.error or Idioma.t("Algo falló. Toca la pantalla para probar otra vez."), abajo = Idioma.t("Mantén el dedo para salir a KOReader.") }
    end
    return { titulo = Idioma.t("Aprueba este Kindle"), texto = Idioma.t("Pidiendo un código…") }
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

--- Pide un código nuevo para su parte (la guardada; solo sin ella inventa otra). El código de antes se olvida.
function Emparejar:pedirCodigo()
    self.pendiente, self.codigo = nil, nil
    local puente, motivo = Comun.puente()
    if not puente then self.error = motivo; return self:mostrar("error") end
    if self.codigos >= CODIGOS_MAX then return self:mostrar("pausa") end
    local parte = self.parte or Emparejar.azar()
    if not parte then self.error = Idioma.t("Este Kindle no pudo inventar su parte de la llave (/dev/urandom). Reinicia el Kindle y prueba otra vez."); return self:mostrar("error") end
    self.parte = parte
    Emparejar.guardar(parte)   -- antes de pedir: si la respuesta se pierde, el próximo pedido va con la misma parte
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
                Emparejar.guardar(parte, sal, cod)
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
                self.cada = math.max(CADA_MIN, tonumber(j.cada) or self.cada or 5)
                if self.estado ~= "codigo" then self:mostrar("codigo") end
                return self:programar(self.cada or 5)
            end
            return self:pedirCodigo()   -- vencido: otro código, solo
        end,
    }
end

--- No llegó lo esperado: dice lo que de verdad pasó (Emparejar.motivo) y vuelve a probar con la MISMA llave o parte. Solo si
--- el Hub dice que la parte o la llave no sirven (400/401) se olvidan, y el próximo pedido inventa otra.
function Emparejar:fallo(meta, j)
    local estado, t = Emparejar.motivo(meta, j, wifiConectado())
    local http = tonumber(meta and meta.codigo)
    if http == 400 or http == 401 then
        self.parte, self.pendiente, self.codigo = nil, nil, nil
        Emparejar.olvidarGuardado()
    end
    if estado == "espera" then
        self.error = t
        self:mostrar("espera")
        return self:programar(ESPERA_SEG)
    end
    if estado == "error" then
        self.error = t and Idioma.t("{motivo} Toca la pantalla para probar otra vez.", { motivo = t }) or nil
    elseif estado == "sin_respuesta" then
        self.error = t
    end
    self:mostrar(estado)
    return self:programar(SIN_RED_SEG)
end

--- Aprobado: la llave queda en pantalla.conf, el menú del perfil en el Kindle y se abre el tablero.
function Emparejar:listo(menu)
    local llave = self.pendiente
    UIManager:unschedule(self.tarea)
    if not Comun.guardarLlave(llave) then   -- sigue con la misma llave (y en disco): un toque vuelve a preguntar y oye «listo» otra vez
        self.error = Idioma.t("No pude guardar la llave en pantalla.conf. Revisa que el Kindle no esté conectado a la computadora y toca la pantalla.")
        return self:mostrar("error")
    end
    self.pendiente, self.parte = nil, nil
    Emparejar.olvidarGuardado()   -- ya está en pantalla.conf
    if menu then Comun.ponerMenu(menu) end
    self:mostrar("listo")
    UIManager:scheduleIn(1, function()
        if not (self.vivo and self.app) then return end
        if Comun.marca() == "" then self.app:abrirVista("configurar") else self.app:abrirTablero() end   -- #1170 T4: familia, al celular
    end)
end

function Emparejar:onToque()
    if self.estado == "pausa" or self.estado == "sin_red" or self.estado == "sin_respuesta" or self.estado == "espera" or self.estado == "error" then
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
            { { text = Idioma.t("Libros"), callback = function() UIManager:close(d); self.app:abrirLibros() end } },
            { { text = Idioma.t("Salir a KOReader"), callback = function() UIManager:close(d); self.app:salir() end } },
            { { text = Idioma.t("Seguir aquí"), callback = function() UIManager:close(d) end } },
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

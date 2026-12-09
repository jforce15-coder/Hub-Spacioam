--[[
Tablero Spacio · el idioma de este Kindle (Spacio AM, Juan 9-dic-2026, specs/2026-12-09-kindle-ingles).
Juan: «el idioma del tablero para el Kindle de Christine en inglés» y «se debe poder cambiar en la configuración del
tablero» (sin entrar a los ajustes del Kindle ni de KOReader).
· El idioma vive en la caché del complemento (idioma.txt: «es» o «en»; sin archivo, español) y en la llave del Hub
  (d.idioma, kindleidioma.js): el Hub dibuja sus pantallas en ese idioma.
· Idioma.cambiar(i) (Ajustes → Idioma · Language): primero el Hub (POST /accion {accion = "idioma", i}); con su «sí»,
  guarda aquí, pone el idioma de KOReader (G_reader_settings «language») y reabre KOReader para que sus menús cambien.
· UN solo lugar traduce lo que dibuja el Kindle: Idioma.t("texto en español", vars). Si no hay inglés, sale el español.
  {nombre} se cambia por vars.nombre. El check .github/kindle-idioma.js revisa que cada Idioma.t con un texto escrito
  tenga su inglés en EN.
--]]

local Comun = require("tablero_comun")

local Idioma = {}
local ARCHIVO = "idioma.txt"
local KOREADER = { es = "es", en = "en" }   -- el código de idioma de KOReader para cada uno

--- Español → inglés de lo que dibuja el Kindle. Cada pantalla agrega aquí sus textos.
local EN = {
    ["Idioma · Language"] = "Language · Idioma",
    ["El idioma del tablero, de sus pantallas y de los menús de KOReader."] = "The language of the dashboard, its screens and the KOReader menus.",
    ["Español"] = "Español",
    ["English"] = "English",
    ["Un momento…"] = "One moment…",
    ["Listo. KOReader se reabre en español."] = "Done. KOReader restarts in English.",
    ["No se pudo: no hay internet, prueba otra vez."] = "Could not: no internet, try again.",
    ["No se pudo: el Hub no respondió, prueba otra vez."] = "Could not: the Hub did not answer, try again.",
}
Idioma.EN = EN

local cache
--- «es» o «en».
function Idioma.actual()
    if cache then return cache end
    local t = (Comun.leerArchivo(Comun.ruta(ARCHIVO)) or ""):match("^%s*(%a%a)")
    cache = KOREADER[t or ""] and t or "es"
    return cache
end

function Idioma.esIngles() return Idioma.actual() == "en" end

--- El texto en el idioma de este Kindle (i: otro idioma, para probar).
function Idioma.t(es, vars, i)
    local t = tostring(es or "")
    if (i or Idioma.actual()) == "en" and EN[t] then t = EN[t] end
    if vars then t = t:gsub("{(%w+)}", function(k) local v = vars[k]; return v ~= nil and tostring(v) or nil end) end
    return t
end

--- Guarda el idioma aquí y en KOReader (sin el Hub). → sí/no.
function Idioma.poner(i)
    if not KOREADER[i] then return false end
    if not Comun.guardarArchivo(Comun.ruta(ARCHIVO), i .. "\n") then return false end
    cache = i
    if G_reader_settings then G_reader_settings:saveSetting("language", KOREADER[i]) end
    return true
end

--- Ajustes → Idioma · Language: el Hub primero; con su «sí», aquí y en KOReader, y KOReader se reabre.
--- alListo(ok, texto) dice lo que pasó (para la nota de Ajustes).
function Idioma.cambiar(i, alListo, intento)
    alListo = alListo or function() end
    if not KOREADER[i] then return alListo(false) end
    if i == Idioma.actual() then return alListo(true) end
    local cfg = Comun.config()
    local function aplicar()
        if not Idioma.poner(i) then return alListo(false) end
        alListo(true, Idioma.t("Listo. KOReader se reabre en español."))
        local UIManager = require("ui/uimanager")
        UIManager:scheduleIn(2, function() UIManager:restartKOReader() end)
    end
    if not cfg then return aplicar() end   -- sin llave todavía (emparejando): solo aquí
    local Red = require("tablero_red")
    local destino = Comun.ruta("idioma.json")
    local lanzado = Red.bajar{
        url = cfg.puente .. "accion",
        cuerpo = require("json").encode({ accion = "idioma", i = i }),
        cabeceras = Red.cabecerasWorker(cfg, { ["Content-Type"] = "application/json" }),
        destino = destino,
        tipo = "json",
        siempre = true,
        alListo = function(_, meta)
            local okd, r = pcall(function() return require("json").decode(Comun.leerArchivo(destino)) end)
            os.remove(destino)
            if okd and type(r) == "table" and r.ok then return aplicar() end
            if okd and type(r) == "table" and r.error then return alListo(false, tostring(r.error)) end
            alListo(false, Idioma.t(tonumber(meta and meta.codigo) and "No se pudo: el Hub no respondió, prueba otra vez." or "No se pudo: no hay internet, prueba otra vez."))
        end,
    }
    -- Otra bajada en curso (una pantalla del tablero): espera a que termine, hasta 30 s.
    if lanzado == false then
        if (intento or 0) >= 30 then return alListo(false, Idioma.t("No se pudo: el Hub no respondió, prueba otra vez.")) end
        require("ui/uimanager"):scheduleIn(1, function() Idioma.cambiar(i, alListo, (intento or 0) + 1) end)
    end
end

return Idioma

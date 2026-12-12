--[[
Tablero Spacio · la actualización automática (Spacio AM, 29-nov-2026). Juan: «actualizar los archivos del Kindle sin
necesidad de que yo haga la conexión y mande el archivo… automatizar ese proceso».
Cómo funciona:
· En hub.spacioam.com/kindle/ota/ viven el **aviso de versión** (tablero.txt: la versión, el paquete y el sha256 de cada
  archivo, firmado con RSA-3072 y SHA-256) y el **paquete** (tablero-N.paq: los archivos uno detrás del otro). Los arma
  kindle/ota/empacar.js con la llave PRIVADA, que nunca está en el repo. Aquí solo está la PÚBLICA (Ota.PUBLICA).
· tablero.sh (KUAL) los baja al prender, al conectar el cargador y cada hora (y con «Buscar actualización») y le pide
  a este archivo, en el LuaJIT de KOReader, que revise e instale (Ota.cli). Siempre revisa el código de la versión que
  YA está instalada, nunca el que recién bajó.
· Se instala solo si: la firma es nuestra, la versión es MAYOR que la instalada y que cualquiera ya vista (no se vuelve a
  una vieja), cada archivo tiene su tamaño y su sha256, y cada ruta es una de la lista (el complemento y los archivos de
  KUAL; nunca ../, rutas absolutas, pantalla.conf ni nada más).
· Antes de cambiar nada guarda la versión anterior (cache/ota/respaldo). La versión nueva queda «pendiente» hasta que el
  complemento confirma al abrirse KOReader (Ota.confirmar); si no confirma, tablero.sh vuelve a la anterior (Ota.volver,
  corrido desde el respaldo).
· Dentro de KOReader: confirma la versión, avisa «Tablero actualizado a la versión N», reinicia KOReader cuando tablero.sh
  instaló una versión nueva (sin un libro abierto) y da el botón «Buscar actualización».
Se puede cargar sin KOReader (las pruebas y el LuaJIT de tablero.sh): lo de KOReader se pide al usarlo.
--]]

local Ota = {}

Ota.RAIZ = "/mnt/us"
Ota.PRODUCTO = "tablero-spacio"
-- Decisión 004 (docs/decisiones/004-kindle-ota-firmada.md)
-- La llave PÚBLICA de firma (RSA-3072, e = 65537). La privada vive fuera del repo; la cambia «node kindle/ota/empacar.js --llave-nueva».
Ota.PUBLICA = {
    n = "94bc1ef201d7b5c8840551fbc96c779f8d04c50f8220a08ca83572afb719fbadc6657fff676a3977b00ade76d42af2f16d822ca9898e749ce2911f6e98d91363fe2c272d5d1bcc2cd1b96b17109ee156de2d6f041bb9cbc9fc18ec0d615253e6adbebffb4fb4fb1e16f5f955730c5a03826e4b888ef4ba1d2e660eca372465f728b155a719f24b256326752fd8d66b19b242fed35033401b7e4127982960caee87ddbcce5a9101152044b0c3a300269739f7c2325b6f93238cb6436b027da29ec8c3f3603fbc952f9c306d280d6593ce18bb53a696f04a76058cca98878096ace28319614a7883a9699977c70091e3148e56c5efceabbc97ecf65f864e92b458e777abff1dcadef0e65ee8249827a7003940729f13fb34f6d76f6c408cdfedc7932b7db30276a3983684761681d6ac1c45dc5190d8c7b457ba403355bbd6690a40dfaf960b2a68fe15ff11df121a78b8e836bec264d03fb4ab24eb989f5226f06a8ada68d2734e506eb2b16e24fa8640c34f370234226ab22ffefe9f42f9db0f",
    e = 65537,
}
Ota.MAX_AVISO = 64 * 1024
Ota.MAX_ARCHIVO = 2 * 1024 * 1024
Ota.MAX_PAQUETE = 6 * 1024 * 1024
Ota.MAX_ARCHIVOS = 64
-- Las únicas rutas que un paquete puede escribir (relativas a /mnt/us). Nada de config/ (ahí está la llave) ni cache/.
Ota.RUTAS = {
    "^koreader/plugins/tablero%.koplugin/[a-z_][a-z0-9_]*%.lua$",
    "^extensions/pantalla%-spacio/bin/[a-z][a-z0-9_%-]*%.sh$",
    "^extensions/pantalla%-spacio/menu%.json$",
}
local PLUG_REL = "koreader/plugins/tablero.koplugin/"
-- Sin estos no se instala: el complemento, el que actualiza y el vigilante que busca.
Ota.REQUERIDOS = {
    PLUG_REL .. "_meta.lua", PLUG_REL .. "main.lua", PLUG_REL .. "tablero_ota.lua", PLUG_REL .. "tablero_version.lua",
    "extensions/pantalla-spacio/bin/tablero.sh",
}

-- El idioma del Kindle (tablero_idioma.lua) solo para lo que se ve dentro de KOReader. Este archivo también corre sin
-- KOReader (el LuaJIT de tablero.sh y las pruebas): si tablero_idioma no está o falla, el español de siempre.
local function idioma()
    local ok, I = pcall(require, "tablero_idioma")
    return { t = function(es, vars)
        if ok and type(I) == "table" and I.t then
            local bien, t = pcall(I.t, es, vars)
            if bien and t then return t end
        end
        return (tostring(es):gsub("{(%w+)}", function(k) local v = vars and vars[k]; return v ~= nil and tostring(v) or nil end))
    end }
end

-- ── Operaciones de 32 bits (LuaJIT trae «bit»; en Lua 5.1 sin «bit», a mano con tablas de bytes) ──

local band, bxor, bnot, rshift, ror, suma, norm
local okbit, bit = pcall(require, "bit")
if okbit and type(bit) == "table" and bit.bxor then
    band, bnot, rshift, ror = bit.band, bit.bnot, bit.rshift, bit.ror
    bxor = bit.bxor
    norm = bit.tobit
    suma = function(a, b, c, d, e) return bit.tobit(a + b + (c or 0) + (d or 0) + (e or 0)) end
else
    local floor, X, A = math.floor, {}, {}
    for a = 0, 255 do
        for b = 0, 255 do
            local x, y, r1, r2, m = a, b, 0, 0, 1
            for _ = 1, 8 do
                local p, q = x % 2, y % 2
                if p ~= q then r1 = r1 + m end
                if p == 1 and q == 1 then r2 = r2 + m end
                x, y, m = (x - p) / 2, (y - q) / 2, m * 2
            end
            X[a * 256 + b], A[a * 256 + b] = r1, r2
        end
    end
    local function op(T, a, b)
        local r, m = 0, 1
        for _ = 1, 4 do
            local x, y = a % 256, b % 256
            r = r + T[x * 256 + y] * m
            a, b, m = (a - x) / 256, (b - y) / 256, m * 256
        end
        return r
    end
    band = function(a, b) return op(A, a, b) end
    bxor = function(a, b, c) local r = op(X, a, b); if c then r = op(X, r, c) end; return r end
    bnot = function(a) return 4294967295 - a end
    rshift = function(a, n) return floor(a / 2 ^ n) end
    ror = function(a, n) local lo = a % 2 ^ n; return (a - lo) / 2 ^ n + lo * 2 ^ (32 - n) end
    norm = function(a) return a % 4294967296 end
    suma = function(a, b, c, d, e) return (a + b + (c or 0) + (d or 0) + (e or 0)) % 4294967296 end
end

-- ── SHA-256 ──

local K = {
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
}

--- Los 32 bytes del SHA-256 de un texto.
function Ota.sha256(msg)
    local H = { 0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19 }
    for i = 1, 8 do H[i] = norm(H[i]) end
    local Kn = {}
    for i = 1, 64 do Kn[i] = norm(K[i]) end
    local largo = #msg
    local bits, cola = largo * 8, {}
    for i = 8, 1, -1 do local b = bits % 256; cola[i] = string.char(b); bits = (bits - b) / 256 end
    msg = msg .. "\128" .. string.rep("\0", (55 - largo) % 64) .. table.concat(cola)
    local W, byte = {}, string.byte
    for p = 1, #msg, 64 do
        for i = 0, 15 do
            local a, b, c, d = byte(msg, p + i * 4, p + i * 4 + 3)
            W[i] = norm(a * 16777216 + b * 65536 + c * 256 + d)
        end
        for i = 16, 63 do
            local w15, w2 = W[i - 15], W[i - 2]
            local s0 = bxor(ror(w15, 7), ror(w15, 18), rshift(w15, 3))
            local s1 = bxor(ror(w2, 17), ror(w2, 19), rshift(w2, 10))
            W[i] = suma(W[i - 16], s0, W[i - 7], s1)
        end
        local a, b, c, d, e, f, g, h = H[1], H[2], H[3], H[4], H[5], H[6], H[7], H[8]
        for i = 0, 63 do
            local S1 = bxor(ror(e, 6), ror(e, 11), ror(e, 25))
            local ch = bxor(band(e, f), band(bnot(e), g))
            local t1 = suma(h, S1, ch, Kn[i + 1], W[i])
            local S0 = bxor(ror(a, 2), ror(a, 13), ror(a, 22))
            local maj = bxor(band(a, b), band(a, c), band(b, c))
            h, g, f, e, d, c, b, a = g, f, e, suma(d, t1), c, b, a, suma(t1, S0, maj)
        end
        H[1], H[2], H[3], H[4] = suma(H[1], a), suma(H[2], b), suma(H[3], c), suma(H[4], d)
        H[5], H[6], H[7], H[8] = suma(H[5], e), suma(H[6], f), suma(H[7], g), suma(H[8], h)
    end
    local out = {}
    for i = 1, 8 do
        local v = H[i] % 4294967296
        for j = 3, 0, -1 do local b = v % 256; out[(i - 1) * 4 + j + 1] = string.char(b); v = (v - b) / 256 end
    end
    return table.concat(out)
end

function Ota.hex(s)
    return (s:gsub(".", function(c) return string.format("%02x", c:byte()) end))
end

function Ota.sha256hex(s) return Ota.hex(Ota.sha256(s)) end

-- ── RSA (PKCS #1 v1.5 con SHA-256): números grandes en «miembros» de 16 bits, del menos al más significativo ──

local W16 = 65536
local floor = math.floor

local function deHex(h)
    local l, i = {}, #h
    while i > 0 do
        local j = i - 3
        if j < 1 then j = 1 end
        l[#l + 1] = tonumber(h:sub(j, i), 16)
        i = j - 1
    end
    return l
end

local function rellenar(l, s)
    for i = #l + 1, s do l[i] = 0 end
    return l
end

local function comparar(a, b, s)
    for i = s, 1, -1 do
        local x, y = a[i] or 0, b[i] or 0
        if x ~= y then return x < y and -1 or 1 end
    end
    return 0
end

local function restar(a, b, s)   -- a := a - b (a >= b)
    local prestado = 0
    for i = 1, s do
        local x = a[i] - (b[i] or 0) - prestado
        if x < 0 then x = x + W16; prestado = 1 else prestado = 0 end
        a[i] = x
    end
    return a
end

--- Montgomery (CIOS): a·b·R⁻¹ mod n, con R = 2^(16·s).
local function mont(a, b, n, ninv, s)
    local t = {}
    for i = 1, s + 2 do t[i] = 0 end
    for i = 1, s do
        local bi, C = b[i], 0
        for j = 1, s do
            local x = t[j] + a[j] * bi + C
            C = floor(x / W16); t[j] = x - C * W16
        end
        local x = t[s + 1] + C
        C = floor(x / W16); t[s + 1] = x - C * W16; t[s + 2] = C
        local m = (t[1] * ninv) % W16
        x = t[1] + m * n[1]
        C = floor(x / W16)
        for j = 2, s do
            x = t[j] + m * n[j] + C
            C = floor(x / W16); t[j - 1] = x - C * W16
        end
        x = t[s + 1] + C
        C = floor(x / W16); t[s] = x - C * W16
        t[s + 1] = t[s + 2] + C
    end
    local r = {}
    for i = 1, s do r[i] = t[i] end
    if t[s + 1] > 0 or comparar(r, n, s) >= 0 then restar(r, n, s) end
    return r
end

--- s^e mod n (s y n en miembros; e un número). nil si n no sirve.
local function potencia(sm, e, n)
    local s = #n
    if s < 2 or n[1] % 2 == 0 then return nil end
    -- -n⁻¹ mod 2^16 (Newton: cada vuelta dobla los bits correctos)
    local x = 1
    for _ = 1, 5 do x = (x * ((2 - (n[1] * x) % W16) % W16)) % W16 end
    local ninv = (W16 - x) % W16
    -- R² mod n, doblando desde 1
    local r2 = rellenar({ 1 }, s)
    for _ = 1, 2 * 16 * s do
        local C = 0
        for i = 1, s do local v = r2[i] * 2 + C; if v >= W16 then r2[i] = v - W16; C = 1 else r2[i] = v; C = 0 end end
        if C == 1 or comparar(r2, n, s) >= 0 then restar(r2, n, s) end
    end
    local base = mont(rellenar(sm, s), r2, n, ninv, s)
    local bits, v = {}, e
    while v > 0 do local b = v % 2; bits[#bits + 1] = b; v = (v - b) / 2 end
    local acc = base
    for i = #bits - 1, 1, -1 do
        acc = mont(acc, acc, n, ninv, s)
        if bits[i] == 1 then acc = mont(acc, base, n, ninv, s) end
    end
    return mont(acc, rellenar({ 1 }, s), n, ninv, s)
end

local DIGEST_INFO = "3031300d060960864801650304020105000420"

--- true si firma_hex (hex, del largo exacto de la llave) es la firma RSA PKCS #1 v1.5 SHA-256 de «datos».
function Ota.verificarFirma(datos, firma_hex, publica)
    publica = publica or Ota.PUBLICA
    if type(datos) ~= "string" or type(firma_hex) ~= "string" or type(publica) ~= "table" then return false end
    local nh = tostring(publica.n or ""):lower()
    if not nh:match("^[0-9a-f]+$") or #nh < 512 or #nh % 2 ~= 0 or nh:sub(1, 2) == "00" then return false end
    local k = #nh / 2
    firma_hex = firma_hex:lower()
    if #firma_hex ~= 2 * k or not firma_hex:match("^[0-9a-f]+$") then return false end
    local n, sm = deHex(nh), deHex(firma_hex)
    local s = #n
    rellenar(sm, s)
    for i = s + 1, #sm do if sm[i] ~= 0 then return false end; sm[i] = nil end
    if comparar(sm, n, s) >= 0 then return false end
    local m = potencia(sm, tonumber(publica.e) or 0, n)
    if not m then return false end
    local bytes = {}
    for j = 0, k - 1 do
        local limb = m[floor(j / 2) + 1] or 0
        local b = (j % 2 == 0) and (limb % 256) or floor(limb / 256)
        bytes[k - j] = string.char(b)
    end
    local di = DIGEST_INFO:gsub("%x%x", function(c) return string.char(tonumber(c, 16)) end)
    local relleno = k - 3 - #di - 32
    if relleno < 8 then return false end
    local esperado = "\0\1" .. string.rep("\255", relleno) .. "\0" .. di .. Ota.sha256(datos)
    return table.concat(bytes) == esperado
end

-- ── El aviso de versión (tablero.txt) ──
-- Primera línea: «firma <hex>». El resto (lo firmado, byte por byte):
--   TABLERO-OTA 1
--   producto tablero-spacio
--   version <N>
--   paquete tablero-<N>.paq <tamaño> <sha256>
--   archivo <ruta> <tamaño> <sha256>      (uno por archivo, en el orden en que van dentro del paquete)
--   fin

function Ota.rutaOk(r)
    if type(r) ~= "string" or #r > 120 or r:find("..", 1, true) or r:find("//", 1, true) or r:sub(1, 1) == "/"
        or r:find("[^a-z0-9_%.%-/]") then return false end
    for _, p in ipairs(Ota.RUTAS) do if r:match(p) then return true end end
    return false
end

local function sha64(v) return type(v) == "string" and #v == 64 and v:match("^[0-9a-f]+$") ~= nil end
local function entero(v) if type(v) == "string" and #v <= 9 and v:match("^%d+$") then return tonumber(v) end end

--- El cuerpo firmado → { version, paquete, tam, sha, archivos = { {ruta, tam, sha}… } } o nil y el motivo.
function Ota.leerManifiesto(cuerpo)
    if type(cuerpo) ~= "string" or cuerpo:sub(-1) ~= "\n" or cuerpo:find("\r", 1, true) or cuerpo:find("\0", 1, true) then return nil, "aviso mal formado" end
    local l = {}
    for linea in cuerpo:gmatch("([^\n]*)\n") do l[#l + 1] = linea end
    if l[1] ~= "TABLERO-OTA 1" or l[#l] ~= "fin" then return nil, "aviso mal formado" end
    local m, vistas, total = { archivos = {} }, {}, 0
    for i = 2, #l - 1 do
        local x = l[i]
        local p = x:match("^producto ([a-z%-]+)$")
        local v = x:match("^version (%d+)$")
        local pq, pt, ps = x:match("^paquete (%S+) (%d+) (%S+)$")
        local ar, at, as = x:match("^archivo (%S+) (%d+) (%S+)$")
        if p then
            if m.producto then return nil, "aviso mal formado" end
            m.producto = p
        elseif v then
            if m.version then return nil, "aviso mal formado" end
            m.version = entero(v)
            if not m.version or m.version < 1 then return nil, "versión mal escrita" end
        elseif pq then
            if m.paquete then return nil, "aviso mal formado" end
            m.paquete, m.tam, m.sha = pq, entero(pt), ps
            if not m.tam or not sha64(ps) then return nil, "paquete mal escrito" end
        elseif ar then
            if not Ota.rutaOk(ar) then return nil, "ruta no permitida: " .. ar:sub(1, 60) end
            if vistas[ar] then return nil, "archivo repetido" end
            local tam = entero(at)
            if not tam or tam > Ota.MAX_ARCHIVO or not sha64(as) then return nil, "archivo mal escrito" end
            vistas[ar] = true
            total = total + tam
            m.archivos[#m.archivos + 1] = { ruta = ar, tam = tam, sha = as }
        else
            return nil, "línea desconocida en el aviso"
        end
    end
    if m.producto ~= Ota.PRODUCTO then return nil, "el aviso no es del tablero" end
    if not m.version or not m.paquete then return nil, "aviso incompleto" end
    if m.paquete ~= "tablero-" .. m.version .. ".paq" then return nil, "nombre de paquete raro" end
    if #m.archivos < 1 or #m.archivos > Ota.MAX_ARCHIVOS then return nil, "cantidad de archivos rara" end
    if total ~= m.tam or m.tam > Ota.MAX_PAQUETE then return nil, "el tamaño del paquete no cuadra" end
    for _, r in ipairs(Ota.REQUERIDOS) do if not vistas[r] then return nil, "al paquete le falta " .. r:gsub("^.*/", "") end end
    return m
end

--- El texto entero de tablero.txt → el manifiesto, solo si la firma es nuestra.
function Ota.abrir(texto, publica)
    if type(texto) ~= "string" or texto == "" then return nil, "no llegó el aviso de versión" end
    if #texto > Ota.MAX_AVISO then return nil, "aviso demasiado grande" end
    local firma, cuerpo = texto:match("^firma ([0-9a-f]+)\n(.*)$")
    if not firma then return nil, "aviso sin firma" end
    if not Ota.verificarFirma(cuerpo, firma, publica) then return nil, "la firma no es nuestra" end
    return Ota.leerManifiesto(cuerpo)
end

-- ── Archivos ──

local function leer(ruta)
    local f = io.open(ruta, "rb")
    if not f then return nil end
    local t = f:read("*a")
    f:close()
    return t
end
Ota.leer = leer

local function escribir(ruta, datos)
    local f = io.open(ruta .. ".nuevo", "wb")
    if not f then return false end
    local ok = f:write(datos)
    f:close()
    if not ok then os.remove(ruta .. ".nuevo"); return false end
    return os.rename(ruta .. ".nuevo", ruta) and true or false
end

local function q(p)
    assert(type(p) == "string" and not p:find("'", 1, true) and not p:find("\n", 1, true), "ruta rara")
    return "'" .. p .. "'"
end
local function sh(c) local r = os.execute(c); return r == 0 or r == true end
local function esDir(p) return sh("test -d " .. q(p)) end
local function existe(p) local f = io.open(p, "rb"); if f then f:close(); return true end; return false end
local function borrarTodo(p) return sh("rm -rf " .. q(p)) end
local function crearDir(p) return sh("mkdir -p " .. q(p)) end

function Ota.rutas(raiz)
    raiz = raiz or Ota.RAIZ
    local ext = raiz .. "/extensions/pantalla-spacio"
    local dir = ext .. "/cache/ota"
    return {
        raiz = raiz,
        plug = raiz .. "/koreader/plugins/tablero.koplugin",
        ext = ext,
        estado = ext .. "/config/ota.estado",
        dir = dir,
        respaldo = dir .. "/respaldo",
        reiniciar = dir .. "/reiniciar",
        resultado = dir .. "/resultado",
        registro = dir .. "/registro.txt",
    }
end

--- La versión que dice un tablero_version.lua (se lee, nunca se ejecuta).
function Ota.versionDe(texto)
    local v = tostring(texto or ""):match("version%s*=%s*(%d+)")
    return v and tonumber(v) or 0
end

function Ota.versionInstalada(r)
    return Ota.versionDe(leer((r or Ota.rutas()).plug .. "/tablero_version.lua"))
end

function Ota.leerEstado(r)
    local o = {}
    for k, v in tostring(leer(r.estado) or ""):gmatch("([a-z_]+)=([%w%-]*)") do o[k] = v end
    return o
end

local ORDEN_ESTADO = { "version", "piso", "pendiente", "previa", "ko_pid", "mala", "avisar", "confirmada" }
function Ota.guardarEstado(r, e)
    local l = {}
    for _, k in ipairs(ORDEN_ESTADO) do
        local v = e[k]
        if v ~= nil and tostring(v) ~= "" then l[#l + 1] = k .. "=" .. tostring(v):gsub("[^%w%-]", "") end
    end
    crearDir(r.ext .. "/config")
    return escribir(r.estado, table.concat(l, "\n") .. "\n")
end

--- La versión más alta que ya pasó por este Kindle: solo se instala una MAYOR (no se vuelve a una vieja).
function Ota.piso(r, e)
    e = e or Ota.leerEstado(r)
    return math.max(tonumber(e.piso) or 0, tonumber(e.version) or 0, tonumber(e.mala) or 0, Ota.versionInstalada(r))
end

function Ota.anotar(r, texto)
    crearDir(r.dir)
    local f = io.open(r.registro, "ab")
    if f then f:write(os.date("%Y-%m-%d %H:%M:%S") .. " " .. tostring(texto):gsub("\n", " ") .. "\n"); f:close() end
end

-- ── Revisar, instalar y volver ──

--- ¿Hay algo nuevo en este aviso? → "nueva", m | "igual", piso | nil, motivo.
function Ota.revisar(r, texto, publica)
    local m, err = Ota.abrir(texto, publica)
    if not m then return nil, err end
    local piso = Ota.piso(r)
    if m.version <= piso then return "igual", piso end
    return "nueva", m
end

local function trozos(m, paquete)
    if type(paquete) ~= "string" or #paquete ~= m.tam then return nil, "el paquete no tiene el tamaño del aviso" end
    if Ota.sha256hex(paquete) ~= m.sha then return nil, "el paquete cambió (sha256)" end
    local pos, l = 1, {}
    for _, a in ipairs(m.archivos) do
        local datos = paquete:sub(pos, pos + a.tam - 1)
        pos = pos + a.tam
        if #datos ~= a.tam or Ota.sha256hex(datos) ~= a.sha then return nil, "un archivo cambió (sha256): " .. a.ruta:gsub("^.*/", "") end
        l[#l + 1] = { ruta = a.ruta, datos = datos }
    end
    return l
end

--- Instala el paquete de un aviso firmado. Devuelve la versión o nil y el motivo. Nunca deja medio instalado:
--- si algo falla al cambiar los archivos, vuelve a poner lo de antes.
function Ota.instalar(r, texto, paquete, opciones)
    opciones = opciones or {}
    local estado, m = Ota.revisar(r, texto, opciones.publica)
    if not estado then return nil, m end
    if estado ~= "nueva" then return nil, "es una versión vieja o la misma (ya tengo la " .. m .. ")" end
    local l, err = trozos(m, paquete)
    if not l then return nil, err end
    local plug_nuevos, ext_nuevos = {}, {}
    for _, a in ipairs(l) do
        if a.ruta:sub(1, #PLUG_REL) == PLUG_REL then plug_nuevos[#plug_nuevos + 1] = a else ext_nuevos[#ext_nuevos + 1] = a end
        if a.ruta == PLUG_REL .. "tablero_version.lua" and Ota.versionDe(a.datos) ~= m.version then return nil, "la versión de adentro no cuadra" end
    end
    if not esDir(r.ext) then return nil, "falta la extensión Pantalla Spacio" end
    -- 1 · Todo a un lado (.ota), y los .sh revisados con sh -n
    local nuevo = r.plug .. ".ota"
    borrarTodo(nuevo)
    if not crearDir(nuevo) then return nil, "no pude escribir en koreader/plugins" end
    local function limpiar()
        borrarTodo(nuevo)
        for _, a in ipairs(ext_nuevos) do os.remove(r.raiz .. "/" .. a.ruta .. ".ota") end
    end
    for _, a in ipairs(plug_nuevos) do
        if not escribir(nuevo .. "/" .. a.ruta:sub(#PLUG_REL + 1), a.datos) then limpiar(); return nil, "no pude escribir el complemento" end
    end
    for _, a in ipairs(ext_nuevos) do
        local destino = r.raiz .. "/" .. a.ruta
        crearDir((destino:gsub("/[^/]+$", "")))
        if not escribir(destino .. ".ota", a.datos) then limpiar(); return nil, "no pude escribir " .. a.ruta:gsub("^.*/", "") end
        if destino:match("%.sh$") and not sh("sh -n " .. q(destino .. ".ota") .. " >/dev/null 2>&1") then limpiar(); return nil, "un .sh nuevo tiene un error: " .. a.ruta:gsub("^.*/", "") end
    end
    -- 2 · El respaldo: el complemento de antes (entero) y los archivos de KUAL que se van a cambiar
    local e = Ota.leerEstado(r)
    local previa = Ota.versionInstalada(r)
    borrarTodo(r.respaldo)
    if not crearDir(r.respaldo .. "/ext") then limpiar(); return nil, "no pude hacer el respaldo" end
    local lista = {}
    for _, a in ipairs(ext_nuevos) do
        local destino = r.raiz .. "/" .. a.ruta
        local viejo = leer(destino)
        local nombre = a.ruta:gsub("/", "__")
        if viejo then
            if not escribir(r.respaldo .. "/ext/" .. nombre, viejo) then limpiar(); return nil, "no pude hacer el respaldo" end
            lista[#lista + 1] = "habia " .. a.ruta
        else
            lista[#lista + 1] = "nuevo " .. a.ruta
        end
    end
    if not escribir(r.respaldo .. "/lista", table.concat(lista, "\n") .. "\n") or not escribir(r.respaldo .. "/version", "version=" .. previa .. "\n") then
        limpiar(); return nil, "no pude hacer el respaldo"
    end
    if esDir(r.plug) and not os.rename(r.plug, r.respaldo .. "/tablero.koplugin") then limpiar(); return nil, "no pude guardar el complemento de antes" end
    -- 3 · El cambio (renombrar: de un golpe)
    local bien = os.rename(nuevo, r.plug) and true or false
    for _, a in ipairs(ext_nuevos) do
        if bien then
            local destino = r.raiz .. "/" .. a.ruta
            bien = os.rename(destino .. ".ota", destino) and true or false
            if bien and destino:match("%.sh$") then sh("chmod 755 " .. q(destino) .. " >/dev/null 2>&1") end
        end
    end
    if not bien then
        Ota.volver(r, "no se pudo cambiar los archivos", true)
        limpiar()
        return nil, "no se pudo cambiar los archivos: quedó la versión de antes"
    end
    e.previa = previa
    e.version = m.version
    e.piso = math.max(Ota.piso(r, e), m.version)
    e.pendiente = m.version
    e.ko_pid = opciones.ko_pid
    e.avisar = m.version
    e.mala, e.confirmada = nil, nil
    Ota.guardarEstado(r, e)
    Ota.anotar(r, "instalada la versión " .. m.version .. " (antes " .. previa .. ")")
    return m.version
end

--- Vuelve a la versión del respaldo. La corre tablero.sh con el tablero_ota.lua DEL RESPALDO (el que sí arrancaba).
function Ota.volver(r, motivo, interno)
    local rp = r.respaldo
    local lista = leer(rp .. "/lista")
    if not lista then return nil, "no hay respaldo" end
    local e = Ota.leerEstado(r)
    local mala = Ota.versionInstalada(r)
    if esDir(rp .. "/tablero.koplugin") then
        borrarTodo(r.plug .. ".mala")
        if esDir(r.plug) then os.rename(r.plug, r.plug .. ".mala") end
        if not os.rename(rp .. "/tablero.koplugin", r.plug) then return nil, "no pude poner el complemento de antes" end
        borrarTodo(r.plug .. ".mala")
    end
    for linea in lista:gmatch("([^\n]+)") do
        local como, ruta = linea:match("^(%a+) (%S+)$")
        if ruta and Ota.rutaOk(ruta) then
            local destino = r.raiz .. "/" .. ruta
            if como == "habia" then
                local viejo = leer(rp .. "/ext/" .. ruta:gsub("/", "__"))
                if viejo then escribir(destino, viejo) end
            elseif como == "nuevo" then
                os.remove(destino)
            end
        end
    end
    local previa = Ota.versionDe(leer(rp .. "/version"))
    borrarTodo(rp)
    if not interno then
        e.version = previa
        e.mala = math.max(tonumber(e.mala) or 0, mala)
        e.piso = math.max(tonumber(e.piso) or 0, mala)
        e.pendiente, e.avisar, e.ko_pid = nil, nil, nil
        Ota.guardarEstado(r, e)
        os.remove(r.reiniciar)
    end
    Ota.anotar(r, "vuelta a la versión " .. previa .. " (" .. tostring(motivo or "sin motivo") .. ")")
    return previa
end

--- El complemento arrancó: la versión pendiente queda confirmada. Devuelve la versión si hay que avisar a Juan.
function Ota.confirmar(r)
    r = r or Ota.rutas()
    local mia = Ota.versionInstalada(r)
    local e = Ota.leerEstado(r)
    local cambio, avisar = false, nil
    if tonumber(e.pendiente) and tonumber(e.pendiente) == mia then
        e.pendiente, e.ko_pid, e.confirmada = nil, nil, mia
        cambio = true
        Ota.anotar(r, "la versión " .. mia .. " arrancó bien")
    end
    if tonumber(e.avisar) and tonumber(e.avisar) == mia and not e.pendiente then
        e.avisar, avisar, cambio = nil, mia, true
    end
    if cambio then Ota.guardarEstado(r, e) end
    local pedido = Ota.versionDe("version=" .. tostring(leer(r.reiniciar) or ""))
    if pedido > 0 and pedido <= mia then os.remove(r.reiniciar) end
    return avisar
end

-- ── Desde tablero.sh: OTA_ORDEN=revisar|instalar|volver|version (y OTA_RAIZ, OTA_MANIFIESTO, OTA_PAQUETE…) ──
-- Escribe UNA línea: «nueva N paquete tamaño», «igual N», «instalada N», «vuelta N», «version N» o «error motivo».

function Ota.cli(publica)
    local orden = os.getenv("OTA_ORDEN") or ""
    local r = Ota.rutas(os.getenv("OTA_RAIZ") or Ota.RAIZ)
    local function decir(t) io.write(t, "\n") end
    local ok, a, b = pcall(function()
        if orden == "version" then
            return "version " .. Ota.versionInstalada(r) .. " piso " .. Ota.piso(r) .. " pendiente " .. (Ota.leerEstado(r).pendiente or "-")
        end
        local texto = leer(os.getenv("OTA_MANIFIESTO") or "")
        if orden == "revisar" then
            local est, m = Ota.revisar(r, texto, publica)
            if not est then return nil, m end
            if est == "igual" then return "igual " .. m end
            return "nueva " .. m.version .. " " .. m.paquete .. " " .. m.tam
        elseif orden == "instalar" then
            local v, err = Ota.instalar(r, texto, leer(os.getenv("OTA_PAQUETE") or ""), { publica = publica, ko_pid = (os.getenv("OTA_KO_PID") or ""):match("^%d+$") })
            if not v then return nil, err end
            return "instalada " .. v
        elseif orden == "volver" then
            local v, err = Ota.volver(r, os.getenv("OTA_MOTIVO"))
            if not v then return nil, err end
            return "vuelta " .. v
        end
        return nil, "orden desconocida"
    end)
    if not ok then decir("error " .. tostring(a):gsub("\n", " "):sub(1, 120)); return 1 end
    if not a then decir("error " .. tostring(b)); return 1 end
    decir(a)
    return 0
end

-- ── Dentro de KOReader ──

local iniciado = false

--- Una vez por KOReader: confirma la versión, avisa si es nueva y empieza a mirar si tablero.sh pide reiniciar.
function Ota.alIniciar()
    if iniciado then return end
    iniciado = true
    local r = Ota.rutas()
    if not existe(r.ext .. "/bin/tablero.sh") then return end   -- sin la carpeta del tablero (con o sin KUAL) no hay actualización automática
    Ota.iniciado_t = os.time()
    local cargada = Ota.versionInstalada(r)   -- la que corre en este KOReader (la del disco puede cambiar al instalar)
    local ok, v = pcall(Ota.confirmar, r)
    local UIManager = require("ui/uimanager")
    if ok and v then
        UIManager:scheduleIn(3, function()
            local InfoMessage = require("ui/widget/infomessage")
            local Idioma = idioma()
            UIManager:show(InfoMessage:new{ text = Idioma.t("Tablero actualizado a la versión {n}.", { n = v }), timeout = 4 })
        end)
    end
    Ota.vigilarReinicio(r, cargada)
end

--- tablero.sh instaló una versión nueva mientras KOReader estaba abierto: se reinicia KOReader cuando no hay un libro abierto.
function Ota.vigilarReinicio(r, cargada)
    local UIManager = require("ui/uimanager")
    local mirar
    mirar = function()
        local pedido = Ota.versionDe("version=" .. tostring(leer(r.reiniciar) or ""))
        if pedido > cargada then
            local ReaderUI = require("apps/reader/readerui")
            if not ReaderUI.instance then
                os.remove(r.reiniciar)
                return Ota.reiniciar(pedido)
            end
        end
        -- Cada hora también busca desde KOReader (callado): en un Kindle donde el curl de tablero.sh no llega, así llega igual.
        if os.time() - (Ota.ultima_busqueda or Ota.iniciado_t or os.time()) >= Ota.CADA then pcall(Ota.buscar, r, true) end
        UIManager:scheduleIn(60, mirar)
    end
    UIManager:scheduleIn(60, mirar)
end
Ota.CADA = 3600

function Ota.reiniciar(v)
    local UIManager = require("ui/uimanager")
    local InfoMessage = require("ui/widget/infomessage")
    local Device = require("device")
    local Idioma = idioma()
    if not Device:canRestart() then
        return UIManager:show(InfoMessage:new{ text = Idioma.t("Llegó la versión {n} del tablero: cierra KOReader y ábrelo otra vez.", { n = v }), timeout = 6 })
    end
    UIManager:show(InfoMessage:new{ text = Idioma.t("Llegó la versión {n} del tablero. Reinicio KOReader…", { n = v }), timeout = 2 })
    UIManager:scheduleIn(2, function() UIManager:restartKOReader() end)
end

local buscando = false

-- ── Bajar el aviso y el paquete desde KOReader (Juan, 5-dic-2026: «se conecta al internet, pero al actualizar dice que
-- no tiene internet»; en el otro Kindle, «código 000»). KOReader baja el tablero con LuaSec y sí tiene red; el curl del
-- sistema que usa tablero.sh no siempre (la revisión de wifi del Kindle o sus certificados). Antes de llamar a tablero.sh,
-- el complemento baja aquí el aviso y, si es una versión nueva, el paquete, a cache/ota/ko/; tablero.sh los usa si son
-- de hace menos de 15 min. La firma, el sha256 y la versión se revisan igual (Ota.instalar, desde tablero.sh): bajar por
-- otro camino no salta ninguna revisión. Sin la llave ni encabezados nuestros, como tablero.sh.
Ota.BASE = "https://hub.spacioam.com/kindle/ota/"
Ota.PREBAJAR_MAX = 200   -- segundos: si en este tiempo no terminó (la red ocupada o cortada), sigue tablero.sh solo

--- ¿KOReader dice que hay red? (NetworkMgr: en Kindle mira la tarjeta y su dirección, no lo que dice el sistema).
function Ota.redKo()
    local ok, si = pcall(function()
        local NetworkMgr = require("ui/network/manager")
        return NetworkMgr:isWifiOn() and NetworkMgr:isConnected()
    end)
    return ok and si and true or false
end

--- Baja a r.dir/ko el aviso y, si trae una versión mayor que la instalada, su paquete. listo(dijo): "paquete", "igual",
--- "sin aviso", "sin paquete" u "ocupada" (la red de KOReader estaba en otra bajada todo el rato).
function Ota.prebajar(r, listo)
    local UIManager = require("ui/uimanager")
    local Red = require("tablero_red")
    local dir = r.dir .. "/ko"
    crearDir(dir)
    for _, f in ipairs({ "tablero.txt" }) do os.remove(dir .. "/" .. f) end
    sh("rm -f " .. q(dir) .. "/tablero-*.paq")
    local terminado, inicio = false, os.time()
    local function fin(dijo)
        if terminado then return end
        terminado = true
        listo(dijo)
    end
    local function bajar(o, cuando_no)
        local intento
        intento = function()
            if terminado then return end
            if Red.bajar(o) then return end
            if os.time() - inicio >= Ota.PREBAJAR_MAX then return fin(cuando_no) end
            UIManager:scheduleIn(2, intento)
        end
        intento()
    end
    UIManager:scheduleIn(Ota.PREBAJAR_MAX, function() fin("ocupada") end)   -- una bajada que se cortó no deja esperando
    bajar({
        url = Ota.BASE .. "tablero.txt?t=" .. os.time(), cabeceras = {}, destino = dir .. "/tablero.txt", tipo = "ota",
        valido = function(p) local t = leer(p); return t ~= nil and #t > 0 and #t <= Ota.MAX_AVISO and t:sub(1, 6) == "firma " end,
        alListo = function(ok)
            if not ok then return fin("sin aviso") end
            -- Solo para saber qué paquete pedir (sin revisar la firma aquí: lo hace tablero_ota.lua al instalar).
            local cuerpo = (leer(dir .. "/tablero.txt") or ""):match("^firma [0-9a-f]+\n(.*)$")
            local m = cuerpo and Ota.leerManifiesto(cuerpo)
            if not m then return fin("sin aviso") end   -- tablero.sh lo vuelve a bajar y dice qué tiene
            if m.version <= Ota.piso(r) then return fin("igual") end
            bajar({
                url = Ota.BASE .. m.paquete, cabeceras = {}, destino = dir .. "/" .. m.paquete, tipo = "ota",
                valido = function(p) local d = leer(p); return d ~= nil and #d == m.tam end,
                alListo = function(ok2) fin(ok2 and "paquete" or "sin paquete") end,
            }, "ocupada")
        end,
    }, "ocupada")
end

--- La orden para tablero.sh: «actualizar» en segundo plano, callado, y si KOReader ve la red, OTA_KO_RED=1.
function Ota.orden(r, red)
    return "SILENCIO=1 OTA_KO_RED=" .. (red and "1" or "0") .. " sh " .. q(r.ext .. "/bin/tablero.sh") .. " actualizar >/dev/null 2>&1 &"
end

--- «Buscar actualización» (menú del complemento y Ajustes): KOReader baja el aviso (y el paquete), tablero.sh revisa e
--- instala, y aquí se espera su resultado. callado: la búsqueda de cada hora (sin avisos si no hay nada nuevo).
function Ota.buscar(r, callado)
    r = r or Ota.rutas()
    local UIManager = require("ui/uimanager")
    local InfoMessage = require("ui/widget/infomessage")
    local Idioma = idioma()
    if buscando then
        if callado then return end
        return UIManager:show(InfoMessage:new{ text = Idioma.t("Ya estoy buscando. Espera un momento."), timeout = 3 })
    end
    if not existe(r.ext .. "/bin/tablero.sh") then
        if callado then return end
        return UIManager:show(InfoMessage:new{ text = Idioma.t("Falta la carpeta del tablero (extensions/pantalla-spacio): abre otra vez el libro «Instalar el Tablero». Sin ella no hay actualización automática."), timeout = 5 })
    end
    buscando = true
    Ota.ultima_busqueda = os.time()
    os.remove(r.resultado)
    local aviso
    if not callado then
        aviso = InfoMessage:new{ text = Idioma.t("Buscando actualización…") }
        UIManager:show(aviso)
    end
    local red = Ota.redKo()
    Ota.prebajar(r, function(dijo)
        Ota.anotar(r, "KOReader bajó: " .. tostring(dijo) .. " (red de KOReader: " .. (red and "sí" or "no") .. ")")
        os.execute(Ota.orden(r, red or dijo == "paquete" or dijo == "igual"))
        local inicio = os.time()
        local mirar
        mirar = function()
            local t = leer(r.resultado)
            if not t and os.time() - inicio < 360 then return UIManager:scheduleIn(2, mirar) end
            buscando = false
            if aviso then UIManager:close(aviso) end
            t = tostring(t or ""):gsub("\n.*$", "")
            local v = t:match("^instalada (%d+)$")
            if callado then return end   -- la de cada hora: si instaló, vigilarReinicio reinicia cuando no haya un libro abierto
            if v then
                os.remove(r.reiniciar)
                return Ota.reiniciar(tonumber(v))
            end
            local igual = t:match("^igual (%d+)$")
            local texto
            if igual then texto = Idioma.t("El tablero ya está al día (versión {n}).", { n = Ota.versionInstalada(r) })
            elseif t == "error sin wifi" then texto = Idioma.t("No se pudo actualizar: el Kindle no está conectado al wifi.")
            elseif t:match("^error ") then texto = Idioma.t("No se pudo actualizar: {motivo}.", { motivo = t:sub(7) })   -- el motivo es de tablero.sh (técnico, en español)
            else texto = Idioma.t("La búsqueda tardó demasiado. Prueba más tarde.") end
            UIManager:show(InfoMessage:new{ text = texto, timeout = 5 })
        end
        UIManager:scheduleIn(2, mirar)
    end)
end

--- La opción del menú del complemento.
function Ota.itemMenu()
    return {
        text_func = function() local Idioma = idioma(); return Idioma.t("Buscar actualización (versión {n})", { n = Ota.versionInstalada() }) end,
        callback = function() Ota.buscar() end,
    }
end

return Ota

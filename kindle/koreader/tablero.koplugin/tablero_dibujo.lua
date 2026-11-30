--[[
Tablero Spacio · pinceles (Spacio AM, 29-nov-2026, Ronda 3, Libros «B + C»).
Lo que KOReader no trae hecho, pintado con lo que sí trae su BlitBuffer (paintRect, paintBorder, paintRoundedRect y
paintCircle, leídos en koreader-base/ffi/blitbuffer.lua):
· esquinas redondeadas sobre una imagen (se tapan las 4 esquinas con el color del fondo, fila por fila);
· los iconos del menú de la izquierda (los mismos del tablero del Hub, en trazos simples);
· el número grande contorneado de «Lo más leído» (el número en gris claro corrido 3 px en 8 direcciones y encima el
  mismo número del color del fondo);
· Ronda 6 (Libros A): rayas diagonales, el rombo del adorno, las flechas ‹ ›, la lupa y la ✕ del buscador.
· Ronda 7 (Sistema): la tuerca de Ajustes en el menú.
--]]

local D = {}

--- Tapa las esquinas de (x, y, w, h) con el color del fondo para que se vean redondeadas (radio r).
function D.esquinas(bb, x, y, w, h, r, fondo)
    r = math.min(r, math.floor(w / 2), math.floor(h / 2))
    for i = 0, r - 1 do
        local dy = r - i - 0.5
        local cubre = math.floor(r - math.sqrt(math.max(0, r * r - dy * dy)) + 0.5)
        if cubre > 0 then
            bb:paintRect(x, y + i, cubre, 1, fondo)
            bb:paintRect(x + w - cubre, y + i, cubre, 1, fondo)
            bb:paintRect(x, y + h - 1 - i, cubre, 1, fondo)
            bb:paintRect(x + w - cubre, y + h - 1 - i, cubre, 1, fondo)
        end
    end
end
D.cuantoCubre = function(r, i) local dy = r - i - 0.5; return math.floor(r - math.sqrt(math.max(0, r * r - dy * dy)) + 0.5) end

local function raya(bb, x, y, w, h, c) bb:paintRect(math.floor(x), math.floor(y), math.max(1, math.floor(w)), math.max(1, math.floor(h)), c) end
local function caja(bb, x, y, w, h, g, c) bb:paintBorder(math.floor(x), math.floor(y), math.floor(w), math.floor(h), g, c) end

--- Un icono del menú centrado en (cx, cy), de medio lado s; c = trazo, f = fondo.
function D.icono(bb, id, cx, cy, s, c, f)
    local g = math.max(2, math.floor(s / 6))
    if id == "inicio" then
        local a = math.floor(s * 0.8)
        for _, d in ipairs({ { -1, -1 }, { 1, -1 }, { -1, 1 }, { 1, 1 } }) do
            raya(bb, cx + (d[1] < 0 and -a - 1 or 2), cy + (d[2] < 0 and -a - 1 or 2), a, a, c)
        end
    elseif id == "libros" then
        caja(bb, cx - s, cy - s * 0.8, s - 1, s * 1.6, g, c)
        caja(bb, cx + 1, cy - s * 0.8, s - 1, s * 1.6, g, c)
    elseif id == "spacio" then
        caja(bb, cx - s * 0.7, cy - s, s * 1.4, s * 2, g, c)
        for i = 0, 2 do for j = 0, 1 do raya(bb, cx - s * 0.4 + j * s * 0.5, cy - s * 0.65 + i * s * 0.5, s * 0.3, s * 0.25, c) end end
    elseif id == "casa" then
        raya(bb, cx - s, cy - s * 0.25, s * 2, g, c)
        raya(bb, cx - s * 0.5, cy - s * 0.75, s, g, c)
        caja(bb, cx - s * 0.75, cy - s * 0.25, s * 1.5, s * 1.2, g, c)
        raya(bb, cx - s * 0.2, cy + s * 0.35, s * 0.4, s * 0.6, c)
    elseif id == "musica" then
        bb:paintCircle(math.floor(cx - s * 0.35), math.floor(cy + s * 0.55), math.floor(s * 0.38), c)
        raya(bb, cx - 1, cy - s, g, s * 1.55, c)
        raya(bb, cx - 1, cy - s, s * 0.8, g * 1.5, c)
    elseif id == "lectura" then
        raya(bb, cx - s, cy - s * 0.6, s * 0.9, s * 1.3, c)
        raya(bb, cx + s * 0.1, cy - s * 0.6, s * 0.9, s * 1.3, c)
    elseif id == "familia" then
        bb:paintCircle(math.floor(cx - s * 0.45), math.floor(cy - s * 0.45), math.floor(s * 0.35), c, g)
        bb:paintCircle(math.floor(cx + s * 0.45), math.floor(cy - s * 0.35), math.floor(s * 0.28), c, g)
        caja(bb, cx - s, cy + s * 0.05, s * 0.95, s * 0.8, g, c)
        caja(bb, cx + s * 0.1, cy + s * 0.15, s * 0.8, s * 0.7, g, c)
    elseif id == "enfoque" then
        bb:paintCircle(cx, cy, s, c, g)
        bb:paintCircle(cx, cy, math.floor(s * 0.55), c, g)
        bb:paintCircle(cx, cy, math.max(2, math.floor(s * 0.18)), c)
    elseif id == "ciudades" then
        bb:paintCircle(cx, cy, s, c, g)
        raya(bb, cx - s, cy - g / 2, s * 2, g, c)
        raya(bb, cx - g / 2, cy - s, g, s * 2, c)
    elseif id == "ajustes" then   -- Ronda 7: la tuerca (un aro con 8 dientes), como el icono del Hub
        local d = math.max(2, math.floor(s * 0.32))
        for k = 0, 7 do
            local a = k * math.pi / 4
            raya(bb, cx + math.cos(a) * s * 0.78 - d / 2, cy + math.sin(a) * s * 0.78 - d / 2, d, d, c)
        end
        bb:paintCircle(cx, cy, math.floor(s * 0.72), c, g + 1)
        bb:paintCircle(cx, cy, math.max(2, math.floor(s * 0.2)), c)
    else
        caja(bb, cx - s * 0.7, cy - s * 0.7, s * 1.4, s * 1.4, g, c)
    end
    if f then return end
end

--- El ⋮ de una portada: un círculo oscuro con tres puntos blancos.
function D.mas(bb, cx, cy, r, oscuro, claro)
    bb:paintCircle(cx, cy, r, oscuro)
    local p = math.max(1, math.floor(r / 6))
    for k = -1, 1 do bb:paintCircle(cx, cy + k * math.floor(r * 0.45), p, claro) end
end

-- ── Ronda 6 · Libros A: trazos para la portada de respaldo, el buscador y las flechas (sin líneas en BlitBuffer:
-- una diagonal son cuadritos de g × g, uno por píxel de largo) ──

--- Una raya de (x0, y0) a (x1, y1), de grueso g.
function D.trazo(bb, x0, y0, x1, y1, g, c)
    local n = math.max(math.abs(x1 - x0), math.abs(y1 - y0), 1)
    local m = math.floor(g / 2)
    for i = 0, n do
        bb:paintRect(math.floor(x0 + (x1 - x0) * i / n + 0.5) - m, math.floor(y0 + (y1 - y0) * i / n + 0.5) - m, g, g, c)
    end
end

--- El rombo chico del adorno de la portada de respaldo, centrado en (cx, cy), de medio alto s.
function D.rombo(bb, cx, cy, s, c)
    for i = -s, s do
        local a = s - math.abs(i)
        bb:paintRect(cx - a, cy + i, 2 * a + 1, 1, c)
    end
end

--- Una flecha «‹» o «›» (dir = "izq" | "der") centrada en (cx, cy), de medio alto s.
function D.flecha(bb, cx, cy, s, c, dir, g)
    g = g or math.max(2, math.floor(s / 4))
    local h = math.floor(s / 2)
    local punta, cola = cx - h, cx + h
    if dir == "der" then punta, cola = cx + h, cx - h end
    D.trazo(bb, cola, cy - s, punta, cy, g, c)
    D.trazo(bb, punta, cy, cola, cy + s, g, c)
end

--- La lupa del buscador: un aro de radio r centrado en (cx, cy) y el mango hacia abajo a la derecha.
function D.lupa(bb, cx, cy, r, c, g)
    g = g or math.max(2, math.floor(r / 4))
    bb:paintCircle(cx, cy, r, c, g)
    local a = math.floor(r * 0.72)
    D.trazo(bb, cx + a, cy + a, cx + math.floor(r * 1.55), cy + math.floor(r * 1.55), g + 1, c)
end

--- La ✕ para limpiar la búsqueda, centrada en (cx, cy), de medio lado s.
function D.cruz(bb, cx, cy, s, c, g)
    g = g or math.max(2, math.floor(s / 3))
    D.trazo(bb, cx - s, cy - s, cx + s, cy + s, g, c)
    D.trazo(bb, cx - s, cy + s, cx + s, cy - s, g, c)
end

--- El número contorneado: «borde» (un TextWidget gris) en 8 direcciones y encima «relleno» (del color del fondo).
function D.contorneado(bb, borde, relleno, x, y, g)
    for _, d in ipairs({ { -1, -1 }, { 0, -1 }, { 1, -1 }, { -1, 0 }, { 1, 0 }, { -1, 1 }, { 0, 1 }, { 1, 1 } }) do
        borde:paintTo(bb, x + d[1] * g, y + d[2] * g)
    end
    relleno:paintTo(bb, x, y)
end

return D

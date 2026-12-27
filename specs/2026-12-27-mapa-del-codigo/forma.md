# Forma: mapa-del-codigo
| Pregunta | Sin CodeGraph | Con CodeGraph | Diferencia |
|---|---:|---:|---:|
| 1 · empece | 52 394 tokens · 19 s | 59 527 tokens · 38 s | +13,6 % |
| 2 · tituloValidar_ | 52 027 · 12 s | 55 835 · 26 s | +7,3 % |
| 3 · proyecto_upsert | 60 070 · 12 s | 52 791 · 19 s | −12,1 % |
| 4 · escalar | 68 980 · 20 s | 64 678 · 32 s | −6,2 % |
| 5 · json_ | 51 303 · 19 s | 53 471 · 24 s | +4,2 % |
| **Total** | **284 774 · 82 s** | **286 302 · 139 s** | **+0,5 %** (y 70 % más lento) |

Las respuestas salieron igual de correctas en los dos lados (los mismos archivos, líneas y hallazgos). CodeGraph ayuda
cuando la pregunta nombra una función exacta (3 y 4) y estorba cuando es por tema (1 y 2): su búsqueda trae demasiado.
En la 5 no encontró las pruebas que leen `json_` y hubo que volver a grep.

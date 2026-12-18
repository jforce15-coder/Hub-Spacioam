# 118 · Los mapas de la app siguen la Fase del día (versión E)
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (el 14-dic-2026, en la galería «¿Cuál es el bueno?», eligió la versión E
—clay negro con edificios altos y horizonte blanco— y pidió que los mapas sigan los mismos momentos del día que la Barra de
arriba del inicio, con la noche toda oscura); cómo se hace, Claude (técnica)

## Contexto
El estilo clay (Decisión 042) tenía un solo tono a toda hora. La Barra de arriba del inicio ya cambia con la **Fase del
día** (Decisión 035 y 041: amanecer, día, atardecer, anochecer y noche, con el sol real). Juan quiere que los mapas vayan
igual: de noche oscuros, de día claros como un amanecer, y así en cada fase.

## Decisión
- El estilo clay de 042 sigue: la ciudad de un solo color con brillo suave, tu medio blanco con el coral, tu ruta azul.
- En la app de iPhone, con la Fase del día cambian **el cielo** (el degradado de la Barra de arriba de esa fase), **la
  niebla** de lo lejos (el color del horizonte), **un tinte leve** de la ciudad y **la luz** de la escena:

| Fase | Cielo (arriba → horizonte) | Niebla | Ciudad | Luz |
|---|---|---|---|---|
| amanecer | 6F8ED6 → F8D5C0 | F8D5C0 | 302E33 | 0,92 |
| día (versión E) | C9D6F0 → F2F1EF | F2F1EF | 2E2D2C | 1,00 |
| atardecer | 2C3D9E → F8AD89 | F8AD89 | 312B31 | 0,85 |
| anochecer | 5C6A87 → E9DFB8 | E9DFB8 | 2A2B33 | 0,72 |
| noche (todo oscuro) | 0E1430 → 2F3550 | 2F3550 | 1E2029 | 0,50 |

- La fase se calcula igual que `faseDia()` (mismos bordes y el sol del lugar donde estás; sin ubicación, el lugar de la
  zona horaria o 6:00 y 18:30). Se revisa al abrir y cada minuto; el mapa cambia de golpe (sin fundido).
- Las tarjetas encima del mapa no cambian. El mapa de Apple va siempre en su modo oscuro.
- Los edificios sin altura en OpenStreetMap miden de 12 a 30 m (siempre lo mismo para el mismo edificio; planta chica,
  hasta 15 m), como en la versión E.

## Por qué
Juan lo eligió mirando la galería. Que la fase salga de la misma regla que la Barra de arriba hace que el inicio y el mapa
cambien juntos, y que los colores sigan en una sola fuente evita que una pantalla de mapa se quede con otro tono.

## Lo que no se toca
- Los colores siguen saliendo de una sola fuente: en la app `Alma/EstiloMapaReglas.swift`; en el Hub
  `ds/tokens/mapa.json`.
- Pendiente (no en este cambio): llevar la fase a los mapas del Hub (tarjeta de mapa del inicio, Tu día, banco-mapa.html).

## Dónde vive
- `tools/mapa-generar.js` (la fuente del Hub; la nota de lo pendiente).
- En alma-app: Alma/FaseDiaReglas.swift (la fase), Alma/EstiloMapaReglas.swift (los 5 temas), Alma/Guia3D.swift (cielo,
  niebla y luz) y MapaGoogle.swift (el estilo de Google se repinta al cambiar la fase).

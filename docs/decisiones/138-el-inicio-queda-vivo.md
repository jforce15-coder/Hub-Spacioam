# 138 · El inicio queda vivo: volver al inicio nunca lo carga de cero
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué: «volver al inicio sea inmediato», sin pantalla en blanco ni la
apertura otra vez) · Claude (técnica: cómo)

## Contexto
Juan, 18-dic-2026: «Regresé de la pantalla de ver el avance de Los 4 a la pantalla de inicio… no se mira fluida… se queda
con una pantalla en blanco y Alma hasta abajo, y después aparece la animación». Los hechos: en la app, la pestaña de Alma
tenía una sola página (WKWebView). Tocar la isla (js/progreso-isla.js) o un enlace llevaba esa página a `alma/progreso.html`
y el inicio se tiraba. Volver («Volver al inicio» es `href="inicio.html"`, el «‹» o `irAlInicio`) lo cargaba de cero:
~750 KB de HTML y 42 scripts sin `defer`, el Portal tapando, la roca esperando su «arranque» (hasta ArranqueReglas.espera) y
la apertura de Alma otra vez. Medido con Playwright (caché HTTP caliente): primer pintado 2,7 s en 4G y 3,8 s en 3G.

## Decisión
1. **Salir del inicio lo estaciona vivo**: en la pestaña de Alma, una navegación GET del inicio a otra página (Progreso,
   Pendientes, otra app con su portal) se abre en otra vista encima y el inicio queda detrás con su estado.
2. **Volver lo destapa**: ir al inicio a secas (el enlace, el «‹» sin historial, deslizar desde el borde, `irAlInicio`) muestra
   el estacionado en el mismo cuadro, sin carga, sin Portal y sin repetir la apertura. La página recibe `pageshow` con
   `persisted` (lo mismo que al volver del bfcache: sa-nav deshace su portal de salida y acomoda la roca).
3. **Un inicio con encargo** (`?conv=…`, `?prueba=…`) sí se carga, y el estacionado se suelta.
4. **Una sola regla**: `InicioVivoReglas.decidir` (alma-app) decide estacionar, destapar o soltar; nadie más vuelve a cargar
   el inicio a mano. Lo cuidan su prueba (`Pruebas/InicioVivo/main.swift`) y el paso «Probar el inicio vivo».
5. **La transición de vuelta**: hoy un fundido neutro de 220 ms (la página de encima se desvanece sobre el inicio, las barras
   quietas). Juan pidió un morph orgánico de las barras y la roca: lo diseñan Physics and Motion y los equipos de las barras
   sobre el gancho `alma:volver-inicio` (detail: `desde`, `roca`, `ms`) y se decide en banco A/B/C antes de construirse.

## Por qué
- Volver es lo que más se hace en la app y no hay nada que cargar: la página ya estaba. Cargarla de cero es pagar 2,7 s
  (4G) y la apertura de Alma por algo que ya se tenía. Con el inicio vivo, el primer cuadro llega en 65 a 130 ms.
- Una sola regla para estacionar y destapar hace imposible volver a cargar el inicio a mano desde otro lado.

## Lo que no se toca
- No se vuelve a cargar el inicio para «refrescarlo» al volver: lo nuevo llega por sus propias revisiones (SAVersion revisa
  con el `pageshow`).
- No se guarda más de un inicio estacionado: si iOS cierra su proceso por memoria, se suelta y volver carga como antes.
- La transición de vuelta no se cambia sin banco A/B/C: el morph es de Physics and Motion y los equipos de las barras.

## Dónde vive
- alma-app, Alma/InicioVivoReglas.swift: decidir (estacionar · revelar · soltar), atrasEsInicio, fundido y jsVolvio.
- alma-app, Alma/Navegador.swift: estacionarInicio, revelarInicio, soltarInicio, atras e irAlInicio.
- `js/progreso-isla.js`: tocar la isla lleva a la página de Progreso; en la app el inicio queda vivo detrás.
- playbooks/equipo-velocidad.md: la lección «Volver no es cargar».
Lo revisan Pruebas/InicioVivo/main.swift de alma-app y el paso «Probar el inicio vivo» de testflight.yml.

## Consecuencias
- Dos páginas vivas en la pestaña de Alma mientras se está en otra página (más memoria); iOS puede cerrar la de atrás y
  entonces volver carga como antes, nunca en blanco.
- Lo que la página del inicio hace al esconderse (`visibilitychange`) ahora también pasa al salir a otra página.

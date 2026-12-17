# Rondas de revisión

## Ronda 1 · Funciona
- Libro con las Comidas del día, Diseñador, opciones, Ficha, Historias, Mi cocina y aviso de logro: capturas en iPhone 15,
  iPad (vertical y horizontal) e iPhone acostado, sin errores en la consola (sin sesión: el Diseñador cae al recetario local).
- `.github/cocina-mia.js` (83 comprobaciones con dobles): tipos iguales en Hub y página, una más sana primero, logros únicos,
  el Nivel sube. Probado que falla si vuelve una marca o si un gancho deja de estar vacío.
- Arreglado: el «Mi cocina» del encabezado chocaba con la búsqueda del botón Joule (`.lb-joule`): ahora es `.lb-mia`.
- Arreglado: la barra del Nivel calculaba mal el avance (faltaba `desde`).

## Ronda 2 · Casos difíciles
- **Sin herramientas**: el Diseñador lo dice («Todavía no tienes herramientas: agrégalas») y propone sin filtrar.
- **Antojo vago o vacío**: al modelo va «sorpréndela con algo sencillo»; las sugerencias de cada comida ayudan.
- **Alergias y «sin X»**: `noQuiere()` en la página quita los platos que llevan eso; al modelo va la regla de respetarlo.
- **Sin red / sin sesión**: recetario local con la nota «Sin conexión con Alma» o «Sin tu cuenta».
- **Respuesta rara del modelo**: menos de 3 opciones válidas, sin pasos o sin ingredientes → «rara» → recetario local.
- **El modelo pide un aparato que no hay**: se descarta la opción (los utensilios se dan por hechos).
- **Varias «más sana» o ninguna**: el Hub deja exactamente una, la de más salud.
- **Foto que no se reconoce**: «No estoy segura de qué es: escribe el nombre y elige el tipo».
- Arreglado: el campo del antojo tomaba el foco solo; en el iPhone abría el teclado y escondía el encabezado en la píldora.
- Arreglado: el Hub filtraba platos con «utensilios» si la persona no los tenía anotados (la página no): ahora igual.

## Ronda 3 · Pulido
- Textos cortos y cálidos: «¿Qué se te antoja?», «Te propongo», «¡Lo cociné!», «¡Buen provecho!».
- Fotos coherentes: todas desde arriba, fondo blanco, misma luz (hoja de contacto revisada); sin foto, la inicial dibujada.
- Accesibilidad: botones de 44 px o más, `aria-label` en lo que solo tiene ícono, `aria-live` en las opciones y en el
  estado de la foto, Escape cierra, flechas pasan los pasos, sin movimiento con «reducir movimiento».
- iPhone y iPad: la fila de comidas deja lugar a la roca (`--alma`); con el teléfono acostado va en la fila del pie; la
  hoja de Desayunos lleva el plato en un círculo que no tapa el título; la Ficha acostada usa una foto más baja.
- Pendiente para Juan (bancos): Ficha o Historias, el look del Diseñador y el del aviso de logro.

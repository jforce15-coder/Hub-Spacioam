# 059 · Alma vive en la isla: chiquita cuando escucha, un poco más grande cuando acompaña
**Estado:** vigente
**Fecha:** 14-dic-2026 · **Quién decidió:** Juan (nota de voz del 14-dic-2026; referencia: banco «Sala de Alma», opción B · Isla, pv:1CZFXN7TCSQKlKrm-B5UuPGwPuHEVoWps); el cómo, Claude (técnica)

## Contexto
Juan, 14-dic-2026: «Me gusta que Alma viva en el Island. Sobre todo cuando Alma está minimizada, que solo está escuchando,
Alma debería vivir en el Island. Cuando estamos revisando páginas web en el buscador, Alma debería vivir en el Island, tal
vez un Island más grande porque está más involucrada y puede aportar más; en una reunión donde solo escucha y toma notas, del
mismo tamaño que el island, pequeñita. El island no crece tanto. Si estamos leyendo un libro, leyendo noticias, lo que sea,
Alma debería estar en el island, en todas esas páginas, en todas las páginas del browser. Así como en el prototipo de las
reuniones.»

## Decisión
- **Alma en la isla** tiene tres tamaños, los tres de una sola línea (el alto de la isla, nunca más):
  - **escucha**: la roca chiquita junto a la isla de la cámara (iPhone) o dentro de la isla propia (iPad), con un pulso
    leve. Del tamaño de la isla. La nota (el karaoke) va debajo y no la agranda. En el iPhone no esconde la hora de iOS.
  - **acompaña**: la isla crece poco hacia los lados con la roca y una línea («Leyendo contigo», el título de la página o
    lo que anotó). En el iPhone esconde la hora mientras se ve (como un aviso).
  - **aviso**: el de siempre (Decisión 058), igual.
- **Dónde**: en el inicio de la app, la llamada minimizada vive en la isla (escucha) en vez del botón: la roca viaja a su
  lugar en la isla y el botón no se ve (una sola roca). En el navegador de la app (las páginas de otros sitios: noticias,
  un libro, una tienda), Alma vive en la isla nativa: acompaña; con la llamada minimizada o el modo conferencia, escucha (en
  toda página fuera del inicio, también las pantallas propias del Hub). La roca de la página (sa-nav, `SANav.enIsla`) y la
  de la capa del navegador no se ven. Las pantallas propias del Hub (la Cocina, Los 4…) son la app, no el navegador: sin
  llamada, su roca de siempre.
- **Tocar** la isla con Alma la trae de vuelta grande: en el inicio, la llamada al centro (lo que hacía tocar la roca
  minimizada); en el navegador, lo que hacía tocar la roca (1 toque: el inicio o la llamada; 2: el chat; 3: captura y voz).
- **Sin isla** (Safari en la computadora, un iPhone con muesca o acostado): todo como antes.
- Los tamaños salen de UNA función por lado: `AlmaIslaReglas.forma` (Hub) y `AlmaEnIslaReglas.forma` (alma-app), con los
  mismos números. El movimiento pasa por el reloj de Alma (`SANav.rocaMs`); con «reducir movimiento», sin viaje.

## Por qué
Juan lo pidió con sus palabras y señaló la referencia (la isla de la Sala de Alma). Una sola regla de tamaños en cada lado
la hace imposible de romper sin que falle `.github/isla-reglas.js` o la prueba `Pruebas/AlmaEnIsla`.

## Lo que no se toca
- No hagas alta a Alma en la isla (ni con texto largo ni con imagen): siempre una línea.
- No dibujes la roca encima de la isla de la cámara del iPhone: va a su lado (`rocaEn`).
- No dejes dos rocas a la vez: con Alma en la isla, el botón de sa-nav y la roca del navegador no se ven.
- Con la llamada minimizada, un cambio de lugar de la página (`SANav.escena`) solo se anota: la roca no va para allá. El 1-ene-2027 el chat de voz
  lo pedía al guardarse y salía otra Alma grande en el centro; y al volver, la llamada ya no traía su chat (lo mide
  `.github/llamada-minimizada-navegador.js`).
- No hagas otra isla para Alma: es un estado de la misma entrada (`AlmaIsla.estado` con `alma`).
- No toques la Actividad en vivo (con la app cerrada sigue como está).

## Dónde vive
- `js/alma-isla-reglas.js` (TAMANOS, ALMA, forma, rocaEn, escondeHora)
- `js/alma-isla.js` (llenarAlma, lugarAlma)
- `js/sa-nav.js` (islaAlma, minimizarEn, almaOpen, SANav.enIsla)
- `.github/isla-reglas.js`
- En alma-app (otro repo): Alma/AlmaEnIslaReglas.swift, Alma/AlmaEnIsla.swift, Alma/ContentView.swift,
  Alma/Conferencia.swift (avisa al encender y apagar) y la prueba Pruebas/AlmaEnIsla/main.swift

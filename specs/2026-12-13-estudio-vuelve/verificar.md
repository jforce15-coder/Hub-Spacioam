# Verificar: estudio-vuelve
Capturas con Playwright (capturas/: 1631 · antes = main · después):

| | #1631 | main antes | después |
|---|---|---|---|
| iPhone 390 x 844: botón | arriba a la izquierda, 100 px | abajo a la derecha (y 758), 76 px | en medio, centrado (y 331, entre la consola y Kalimba), 100 px |
| iPad 1180 x 820: botón | arriba a la izquierda, 132 px | columna derecha abajo, 88 px | franja en medio, centrado, 132 px |
| Teléfono acostado 844 x 390 | columna izquierda, 96 px | columna derecha, 74 px | columna izquierda, 96 px (igual que #1631) |
| Personajes | figuras de línea | esferas | figuras de línea |

Sin barra de desplazamiento ni scroll horizontal en ninguno. Tocar el pedal: cuenta regresiva («Prepárate…»), sin errores
en la consola. Forma B del pedal: la pieza le gana a la variante grande, como en #1631.
`node .github/estudio-liviano.js`: todo ✓. `node .github/pedal-unico.js`: OK. `node .github/revisar-local.js`: OK.

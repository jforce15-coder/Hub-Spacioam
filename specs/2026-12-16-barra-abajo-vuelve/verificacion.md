# Verificación: barra-abajo-vuelve
**Veredicto:** verificado
**Cómo lo comprobé:**
- Playwright, iPhone 13, sensor simulado, el inicio servido en local. Antes: inclinado 60 grados 4 s y 10 s → sin menú; sensor callado 8 s → sin menú. Después: a los 4 s inclinado el menú ya volvió (y no se vuelve a guardar hasta estar derecho); con el sensor callado vuelve en ~1,5 s.
- Sin cambios en lo que ya andaba: inclinar a 35 y 60 grados y volver, tocar la roca a medio guardar, la página al fondo, girar a horizontal y volver: el menú vuelve igual que antes. El menú del Tablero (tbo-inclina) también vuelve a los 4 s.
- node .github/menu-siempre-vuelve.js --prueba atrapa los 10 casos; node .github/revisar-local.js OK.
- Falta: que Juan lo pruebe en su iPhone (inclinarlo con el bloqueo de rotación puesto).

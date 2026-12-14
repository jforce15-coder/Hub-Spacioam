# Plan: los-4-en-la-isla
- Hub: js/alma-isla-reglas.js (reglas puras: aparato, forma, asientos, adjuntoDe, avisosDe) y js/alma-isla.js (la pinta); alma/inicio.html la llama desde barraPintar. Check .github/isla-reglas.js en estandares.yml. Decisión 058. Glosario: Isla de Alma.
- App: FranjaReglas.gesto (toque corto → la página; deslizar → la barra) y FranjaReglas.ocultaHora; ContentView reenvía el toque con elementFromPoint y esconde la barra de estado en el iPhone cuando la página lo pide (Puente «isla»). Prueba Pruebas/FranjaArriba.
- Movimiento: CSS con el ritmo de Alma (SANav.rocaMs) y las animaciones de carácter de la barra; sin bucles propios.

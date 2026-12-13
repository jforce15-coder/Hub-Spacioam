# Plan: cola-del-carril
**Archivos:**
- `apps-script/cuatro.js` (H1, H2): `cuatroEsperaJuan_`, `cuatroCede_` (la única que decide), `cuatroCeder_` (al final de `cuatroOcupar_`), `cuatroDeAparte_`, `cuatroVuelve_`, `cuatroVolver_` (desde `cuatroDespertar_`), `cuatroAparteCierra_` (en `cuatroApagar_` y `cuatroCerrarPedido_`); `cuatroEmpezar_` restaura al apartado; `cuatroPedir_` nunca olvida un pedido en curso; el estado en tres propiedades; la píldora dice `espera_juan`; el simulacro del robot gana el paso `ocupar`.
- `apps-script/cuatrolanzar.js` (H1, H2): el tic llama a `cuatroOcupar_` antes de cada turno y despierta al Coordinador que volvió si su equipo ya terminó; «¿cómo van los 4?» dice cuántos esperan respuesta.
- `apps-script/sesiones.js` (H3, H4): `sesTarea_`, `sesColaJuan_`, `sesColaViva_`, `sesColaPedir_` (la única que decide), `sesiones_probar` con `tarea`, `sesiones_estado` con `cola`, y `sesVista_` con el texto; un tic enseguida cuando llega una pantalla privada.
- `apps-script/esfera.js`: un pedido que vuelve no se muestra «en fila» de cero.
- `apps-script/Código.js`: salen las rutas `cuatro_simulacro` y `sesiones_seco` (solo las usaban los checks).
- `.github/cuatro.js`, `.github/cuatro-lanzar.js`, `.github/sesiones.js`: los simulacros se mudan aquí y nacen las secciones de la cola del carril.
- `docs/GLOSARIO.md`: «Cola del carril» y «Ceder el lugar».

**Datos:** `ped.aparte` (nota recortada a 200, paso, progreso, gasto, ahorro, contexto) en la propiedad nueva `CUATRO_ESTADO_APARTE` (y `CUATRO_SECO_APARTE` en el simulacro); `s.cola` en `SESIONES_ESTADO` (id, frase corta, rol, aparato, hora, si espera a Juan). Ninguna hoja nueva.

**Contra la constitución:** 1 · lo de Juan va como tinta y T2/T4 quedan como preguntas. 2 · dos palabras nuevas en el glosario. 3 · una pregunta a la vez, con la recomendada. 4 · lo visual (T4) no se construye. 5 · T1 y T3 se prueban solas. 6 · pirámide: una sola función decide (escalón 1) y un check la vigila (escalón 2). 7 · PR con evidencia y «Cómo probarlo». 8 · nada personal ni llaves. 9 · el registro lo anota la sesión que coordina.

**Riesgos y cómo se cuidan:**
- *Tope de bytes de Apps Script* (quedaban 459): primero se liberan ~7,7 KB mudando los dos simulacros a sus checks; el total final queda por debajo del de antes (`.github/tamano-apps-script.js`).
- *El estado no cabe*: máximo 2 apartados, nota recortada y propiedad propia; el check prueba el peor caso (2 planes enteros apartados, otro trabajando, cola llena).
- *El que vuelve no despierta*: el tic revisa antes de cada turno si el Coordinador duerme esperando a un equipo que ya terminó; despierta con su nota (`t.desp`).
- *Romper a la sesión viva que usa `sesiones_probar`*: sin `tarea`, el mismo código y la misma respuesta (check).
- *Tocar la seguridad*: `sesEncolar_`, `sesListo_`, `sesPermiso_`, `sesPedirPermiso_` y los pagos no se tocan; la cola solo lee si hay pausa o permiso pedido.

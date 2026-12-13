# Recibir: cola-del-carril
**Pedido tal cual:** «Mientras estén activos, las pantallas de browser no tienen que estar pausadas. Cuando haya una tarea que se quede trabada por algún tema, deben haber otras pestañas, otros robots, otros agentes que tengan otras tareas en cola, que estaban esperando turno. Entro a la página, avanzo a donde tengo que ir y llego hasta donde me limita o termino la tarea. Y luego entra la cola de otros agentes que están esperando para usar el navegador. Necesito que siempre haya tareas que podamos estar avanzando en el navegador.» (Juan, 13-dic-2026, por el chat de la sesión de Claude)

**En una frase, con palabras del glosario:** Con **Los 4 Fantásticos** encendidos y un aparato latiendo, la tarea que **espera a Juan** o está trabada **cede el lugar**: la siguiente de la **cola del carril** entra en otra **pestaña de agente** del mismo **carril por aparato**, y la que cedió vuelve al frente cuando Juan responde.

**Para quién es y qué le pasa hoy:** Para Juan (administrador principal). Hoy deja un pedido a Los 4, el Navegador llega a una pantalla privada («Te toca a ti»), a un permiso o a un pago, y todo se queda parado: el segundo pedido no empieza hasta que él conteste o se acabe la hora. Y dos sesiones de Claude Code que prueban en el iPad se pisan los pasos.

**Qué se sabe ya (hechos con su fuente):**
- Un agente por rol y una pestaña por rol y aparato (`CUATRO_ROLES_`, `cuatroLibre_` en `apps-script/cuatro.js`; `sesCarril_` y `sesEncolar_` en `apps-script/sesiones.js`).
- El que duerme cuenta como ocupado (`cuatroActivo_`); el Coordinador duerme esperando a su equipo y no puede cerrar mientras alguien de su pedido siga activo (`cuatroTerminar_`); un pedido nuevo va al Coordinador y, con él ocupado, a la cola (`cuatroPedir_`, `cuatroEncargar_`). Por eso se para todo.
- Ya servía: el Buscador toma partes del Navegador y al revés (`CUATRO_AYUDA_`, `cuatroDeLaCola_`); la pestaña con pausa no recibe pasos (`sesEncolar_`); la app pinta tal cual el texto `vista.trabajando` (alma-app, `SesionesVista.swift`, una línea).
- `sesiones_probar` mandaba un paso suelto y borraba el que hubiera en esa pestaña (`sesionesRobot_`).
- El proyecto de Apps Script subía 4.999.541 bytes compactados de 5.000.000 (`node .github/tamano-apps-script.js apps-script`): quedaban 459. `sesSimulacro_` y `cuatroSimulacro_` (rutas `sesiones_seco` y `cuatro_simulacro`) solo las usaban sus checks (`git grep`); `cuatro_seco` sí la usa `esfera.js`.
- El estado de Los 4 no puede pasar de 8.800 letras por propiedad (`cuatroGuardar_`).

**Qué no se sabe todavía:** Qué pasa con lo apartado cuando se acaba la hora encendida (T2) y cómo se ve la cola en la pantalla (T4, visual). Son decisiones de Juan; van en aclaraciones.md.

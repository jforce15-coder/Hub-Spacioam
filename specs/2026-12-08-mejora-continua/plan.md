# Plan: mejora-continua
**Archivos:**
- Hub, nuevo `apps-script/mejoramacros.js`: recibir la Macro (`macroGuardada`), los recibos de corrida (`macroCorrida`), el agente del turno al grabar (`mcDirecta_`), la regla sin red que valida la versión directa (`mcDirectaValida_`), la decisión de reemplazo (`mcReemplazo_`) y lo que la app pide al abrir (`macroMejoras`). Robot: `macros_mejora { accion: lista | analizar | seco }`.
- Hub, nuevo `apps-script/mejoraskills.js`: corridas de skills y playbooks (robot `skill_corrida`; `leer_playbook` anota la suya), la revisión semanal (`mejoraSemanal_`, llamada desde `gastoParetoSiToca_`), la pausa (`mejoraPausa_`) y la compuerta de mejora (`mejoraCompuerta_`, la misma regla que `.github/mejora-calidad.js`).
- Hub, cambios: `apps-script/gasto.js` (nombre del equipo, `gastoAhorroLista_` suma las mejoras, `gastoAhorroSincronizar_` también lee PR «Mejora ·»), `apps-script/Código.js` (rutas de sesión `macroGuardada`, `macroCorrida`, `macroMejoras`; robots `macros_mejora`, `skill_corrida`), `apps-script/persona.js` (`leerPlaybookTool_` anota corrida), `apps-script/biblioteca.js` (el lector de Claudio lee corridas: `corridas:{skill, desde, hasta}`, sin datos), `alma/gasto.html` (la sección con dos bloques), `docs/GLOSARIO.md`, `docs/mapa-funciones.json`, `.github/mejora-macros.js`, `.github/mejora-calidad.js`, `.github/estandares.yml`, `.claude/skills/*/SKILL.md` (último paso: anotar la corrida), `.github/revisar-local.js` (ese paso no falta).
- alma-app: `Alma/MacroReglas.swift` (`paraHub(receta, leccion)`: solo la forma; `reciboCorrida(...)`; `candidata` en `Receta`; `reemplaza(...)`), `Alma/Macro.swift` (manda al guardar y al terminar; pide `macroMejoras` al abrir el navegador; muestra la directa «a prueba» al lado), `Pruebas/Macro/main.swift`, `.github/workflows/testflight.yml` (paso «Probar Macro» ya existe: se amplía).

**Datos:**
- Hoja privada **ALMA_MACROS** (libro de Alma): id, creada, nombre, sitio, tipo (recorrido · guía), forma original (JSON), lección (toques), pasos_antes, que_logra, forma directa (JSON), pasos_despues, por_que (paso a paso), estado (nueva · analizando · a prueba · espera a Juan · aplicada · descartada), prueba (id del proyecto), corrida_original, corrida_directa, actualizado.
- Hoja privada **ALMA_CORRIDAS**: ts, tipo (macro · skill · playbook), nombre (de una Macro: su id, nombre·sitio), version (original · directa · n.º de skill), pasos, paginas, total, completas, incompletas, no_abrio, espero_juan, ms, fin (terminó · paró · falló), nota corta sin datos. 90 días.
- GASTO_AHORRO suma filas con tipo `skill` o `playbook` y dos columnas al final: pasos_antes, pasos_despues (la hoja se agranda sola como ya hace con decision, motivo y aplicado).
- Propiedades: `MEJORA_CONTINUA = 0` apaga los dos turnos; `MEJORA_SEMANAS` guarda las últimas semanas (encontradas, aplicadas, vacía sí/no); `MEJORA_MAX` el tope semanal (2).
- Registro de proyectos: cada versión directa abre un proyecto «Macro directa · <nombre>» en estado «por probar» con guion `en_app: true` (sin banco).

**Contra la constitución:**
1. Juan decide: los tres turnos y la regla de envíos son tinta; Q1 a Q3 se preguntan, una a la vez, con la opción recomendada.
2. Una palabra: entran al glosario **Versión directa**, **Corrida** (con su **Recibo de corrida**), **Compuerta de mejora**, **Revisión semanal de mejora**; «Equipo de ahorro» pasa a «Equipo de ahorro y mejora continua» y la entrada vieja se resuelve con Q2.
3. Pregunta primero: 3 preguntas, cada una con recomendación (aclaraciones.md).
4. Lo visual se decide mirando: la sección de Gasto de Alma sigue el patrón de la caja de ahorro de hoy (sin decisión visual nueva); la directa en la app va como una fila más de la lista de Macros con su etiqueta «a prueba». Si Juan pide otra forma, prototipo en Pruebas.
5. Rebanadas verticales: cada tarea toca app o pantalla + Apps Script + hoja y se prueba sola (tareas.md).
6. Pirámide: lo que envía, gasta o publica se frena en el código (`mcDirectaValida_` y la detección de archivos de envío en la mejora de skills), no en el prompt; el paso de anotar la corrida en cada SKILL.md lo vigila un check; la compuerta de mejora es un check como la de calidad.
7. PR chico con prueba: cada tarea con su prueba en `.github/` o en `Pruebas/Macro`, y su Cómo probarlo con «Debería…».
8. Repo público: a GitHub solo van conteos y porcentajes; las formas de las Macros, las lecciones y las corridas viven en hojas privadas.
9. Registro: el trabajo se anota con `proyecto_upsert` al empezar y al cerrar.

**Riesgos y cómo se cuidan:**
- Privacidad de la lección: la app solo manda toques (ya sin lo escrito) y nada con la pausa de privacidad a la vista; además `paraHub` recorta y quita números largos, montos y correos antes de mandar (prueba Swift).
- Que la directa sea más rápida y el sitio vea una máquina: la regla no deja tocar el ritmo ni el tope (R-03).
- Una directa peor reemplaza a una buena: no se cambia sin «Funcionó» y una corrida igual o mejor; la original queda 30 días para deshacer.
- Gasto: el agente del turno al grabar es una llamada por Macro (y una por semana por Macro con corridas malas); la revisión semanal abre como mucho 2 microproyectos; todo pasa por IA_USO y lo ve el propio equipo.
- Choque con la rama `claude/macro-atado-al-anio`: las tareas de la app empiezan desde main después de que se una.
- Choque de nombres con mejora.js: T1 espera la respuesta de Q2.

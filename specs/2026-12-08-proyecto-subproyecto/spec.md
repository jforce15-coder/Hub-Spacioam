# Spec: Proyecto › Subproyecto en todos lados
## Problema
Juan ve su trabajo agrupado por esfera (Propósito, Relaciones…), que es una clasificación de archivo, y no por los proyectos en que él piensa. «Eso lo tenemos que cambiar en todos lados.»
## Solución
Una sola función del Hub dice el Proyecto › Subproyecto de cualquier cosa. Las respuestas a Juan, el Centro de mando, Pruebas, el registro, el tablero, el correo y el reporte mensual agrupan por ella. La esfera sigue en los datos, solo para el archivo.
## Historias de usuario
### H1 · Las respuestas me hablan por proyecto (P1)
Como administrador principal, cuando Alma, Claudio, la voz o el correo me resumen el trabajo, lo veo por Proyecto › Subproyecto («Alma App › Voz»), nunca por esfera.
**Prueba sola:** el triage de correo con datos de ejemplo trae «Spacio AM › Huéspedes» y ninguna esfera como grupo.
### H2 · El Centro de mando y Pruebas por proyecto (P1)
Como administrador principal, en Temas veo una tarjeta por proyecto con sus subproyectos; en Pruebas, los grupos son «Proyecto › Subproyecto».
**Prueba sola:** con pendientes de ejemplo, pvGrupos arma «Spacio AM» y «Alma App».
### H3 · El registro por proyecto (P1)
Como administrador principal, alma/proyectos.html muestra «Esperan tu decisión» y luego Proyecto › Subproyecto.
**Prueba sola:** la vista del registro de ejemplo no trae esferas y cada grupo tiene sus subproyectos.
### H4 · Las sesiones anotan la ruta (P1)
Como sesión de Claude Code, anoto un proyecto con `ruta` (o proyecto y subproyecto) sin esfera; un subproyecto nuevo nace solo.
**Prueba sola:** proyecto_upsert con «alma app > kindle» guarda «Alma App › Kindle».
### H5 · Que no vuelva (P2)
Como Juan, si un agente vuelve a agrupar por esfera, la revisión falla y le dice qué hacer.
**Prueba sola:** .github/proyecto-ruta.js falla con una línea «por esfera › proyecto».
## Requisitos
- **R-01**: una sola función (proyectoRuta_) para todo.
- **R-02**: ninguna columna ni dato de las hojas se borra; la esfera queda para archivos.
- **R-03**: nada de lo visual del inicio ni del chat cambia sin prototipo ([ACLARAR] pregunta 3).
- **R-04**: el primer nivel del catálogo y dónde va lo personal quedan provisionales ([ACLARAR] preguntas 1 y 2).

# Spec: kits dinámicos

## Problema
Juan quiere el método de spec-kit, pero que no se quede en sus tres tipos de pedido: «que se vayan creando spec kits
dependiendo las necesidades, que sea dinámico».

## Solución
Cada pedido entra por `/kit`. Si ya hay un kit que le toca, se usa ese con sus fases y sus plantillas. Si no hay, nace uno
con `/kit-nuevo`, armado con las mismas fases, y queda para la próxima vez. Cada trabajo deja su rastro en
`specs/<fecha>-<nombre>/`.

## Historias de usuario
### H1 · Un pedido entra por el kit que le toca (P1)
Como administrador principal, cuando le pido algo a Claude, el trabajo sigue el proceso de su tipo (construir, arreglar o
evaluar una idea) y deja escrito qué se pidió, qué se decidió y cómo terminó.
**Prueba sola:** `/kit <pedido>` abre `specs/<fecha>-<nombre>/` con el kit elegido y corre su primera fase.
**Escenarios:**
1. **Dado** un pedido de algo nuevo, **cuando** entra por `/kit`, **entonces** usa `construir`.
2. **Dado** algo que falla, **cuando** entra por `/kit`, **entonces** usa `arreglar` y termina con veredicto verificado,
   parcial o falló.

### H2 · Nace un kit cuando falta (P1)
Como administrador principal, si pido algo de un tipo nuevo (p. ej. poner en marcha una propiedad), Claude arma su kit y la
próxima vez ya existe, sin que yo tenga que aprobarlo.
**Prueba sola:** `node tools/kits.js --nuevo <id>`, llenar la receta y `--revisar` dice OK. El catálogo lo muestra como «nuevo».

### H3 · Los kits mejoran solos (P2)
Como administrador principal, un kit pasa a «probado» con su primer trabajo bien cerrado, y lo que le faltó queda anotado
para cambiar la receta.
**Prueba sola:** un trabajo con veredicto bueno vuelve «probado» a su kit en el catálogo (`.github/kits.js`).

## Requisitos
- **R-01**: Los tres procesos de spec-kit existen como kits: construir, arreglar y evaluar-idea.
- **R-02**: Las fases se reusan entre kits. Un kit nuevo solo escribe una fase propia si falta.
- **R-03**: Una revisión automática valida las recetas, el catálogo y que en `specs/` no haya teléfonos ni correos.
- **R-04**: Ningún kit salta CLAUDE.md: preguntas una a la vez, PR chico, `/verify`, el registro de proyectos.

## Éxito medible
- **E-01**: Todo pedido grande desde hoy tiene su carpeta en `specs/` con veredicto al cerrar.
- **E-02**: Antes de fin de mes nace al menos un kit que no venía de spec-kit.

## Supuestos
- Fase 1: lo usan las sesiones de Claude (Hub y app). Alma queda para la fase 2, si Juan dice que sí.
- Un kit nuevo no necesita el sí de Juan: es un archivo del método, como una revisión nueva.

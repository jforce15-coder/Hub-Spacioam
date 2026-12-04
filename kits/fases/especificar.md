# Fase: Especificar

**Qué hace:** Escribir qué se construye y para qué, sin cómo: historias de usuario con prioridad, cada una se prueba sola.

**Hecha cuando:** Cada historia tiene prioridad y prueba sola; los [ACLARAR] están listados; no nombra tecnologías en el éxito.

**Deja:** `spec.md` en la carpeta del trabajo, con esta forma:

```markdown
# Spec: <nombre>
## Problema
(lo que le pasa a Juan, con su cita)
## Solución
(qué cambia para él)
## Historias de usuario
### H1 · <título> (P1)
Como administrador principal, puedo …
**Por qué esta prioridad:** …
**Prueba sola:** …
**Escenarios:** 1. **Dado** …, **cuando** …, **entonces** …
## Requisitos
- **R-01**: El sistema debe … (lo que no esté claro: [ACLARAR: …])
## Éxito medible
- **E-01**: …
## Supuestos
- …
```

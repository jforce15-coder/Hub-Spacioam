# Spec: alma-usa-tu-computadora
**Problema.** Juan pidió controlar el escritorio desde Alma, en Windows y en Mac. Para la Mac había kit, puente y cola, pero nadie podía pedirle
que hiciera algo desde el chat. Para Windows no había nada.
**Solución.** `usar_computadora` en el chat de Alma y un kit para Windows que habla con la misma cola.
Decisión 214 (docs/decisiones/214-alma-usa-tu-computadora.md).

1. Como administrador principal, le escribo a Alma qué hacer en mi computadora y me contesta cómo lo haría, sin tocar nada.
2. Como administrador principal, contesto «sí, hazlo» y lo hace; al terminar me cuenta cómo quedó.
3. Como administrador principal, la detengo con el botón Parar, Esc, el mouse o escribiendo «para».
4. Como quien está frente a la pantalla, me pregunta antes de enviar, pagar, comprar, borrar o publicar.
5. Como alguien del equipo, no puedo pedirle nada a la computadora de Juan.
6. Como quien instala, pego una línea en PowerShell y sigo lo que dice.

## Árbol (tinta y niebla)
- Windows y Mac → **tinta** (Juan). Primero Windows: la Mac ya tenía kit.
- Desde dónde → elegí: el chat de Alma, sin pantalla nueva.
- Cuándo actúa → elegí: siempre un plan y el sí de Juan, aunque la tarea parezca inofensiva.
- Qué piensa los pasos → elegí: el mismo modelo que el kit de la Mac; cambiarlo es una línea de `cerebro.py`.

## Tareas
- T1 · Hub: `computadora.js`, la cola con dos tipos de equipo, «sigue» y «para».
- T2 · Windows: instalador y puente.
- T3 · Revisión con dobles y en un Windows de GitHub.
- T4 · Revisión de seguridad: hecha antes de unir, con sus pruebas.
- T5 · **Falta**: probarlo en la computadora de Juan con el modelo de verdad, y en una Mac.

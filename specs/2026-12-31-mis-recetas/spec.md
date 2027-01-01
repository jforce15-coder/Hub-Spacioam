# Spec: Mis recetas
## Problema
Juan cocinó algo que le quedó bien y lo contó con sus palabras: «Quiero guardarla dentro de mis recetas». Cocina no tenía dónde.
## Solución
Cada persona guarda sus recetas contándolas. Alma las ordena, no inventa nada y las abre con la Ficha y las Historias de siempre.
## Historias de usuario
### H1 · Guardarla contándola (P1)
Como persona con cuenta, puedo contar una receta por chat, WhatsApp, voz o en Cocina, verla ordenada y guardarla con mi sí.
**Prueba sola:** contar una sin tiempos y ver que no aparece ninguno.
**Escenarios:** 1. **Dado** que no dije cuánto tiempo, **cuando** Alma la arma, **entonces** el paso no trae tiempo.
### H2 · Corregirla (P1)
Puedo decir «le faltó la sal» y ver qué cambió, sin contarla otra vez.
### H3 · Verla, cambiarla y borrarla (P1)
Puedo abrir Mis recetas, cocinar una paso a paso, cambiar sus campos o su foto, y borrarla con confirmación.
### H4 · Su ambiente (P2)
Puedo ponerle a una receta el ambiente «calle», una hamburguesería de noche, con la misma letra y los mismos botones.
## Requisitos
- **R-01**: Carne molida, ave y huevo llevan su temperatura segura en una línea, aunque no la diga.
- **R-02**: Cada persona ve solo lo suyo. Nada de sus recetas va al repo ni queda en el aparato.
- **R-03**: Lo escrito no se pierde si falla el internet.
## Éxito medible
- **E-01**: Ningún número en la receta que la persona no haya dicho.
- **E-02**: Se lee bien en teléfono y iPad, parado y acostado.
## Supuestos (los elegí yo)
- Corregir se aplica al momento y se enseña; guardar una nueva y borrar esperan el sí.
- Hasta 100 recetas por persona. Sin foto, va la inicial del nombre.

---
name: kit-nuevo
description: "Úsalo cuando /kit no encuentra un kit para el pedido, o cuando un tipo de trabajo se repite sin receta: arma un kit nuevo (kits/<id>/kit.json) con las fases que ya existen en kits/fases/, solo agrega una fase propia si de verdad falta, actualiza el catálogo y lo deja listo para usarse en el mismo trabajo."
argument-hint: "<para qué sirve el kit, o el pedido que no cupo>"
---

# /kit-nuevo · un kit para una necesidad nueva

Juan, 3-dic-2026: «que se vayan creando kits dependiendo de las necesidades, que sea dinámico». Un kit nuevo no necesita el
sí de Juan: nace en el PR del trabajo que lo pidió y se le dice en una línea («Nació el kit «X» para Y»).

## Pasos

1. **¿De verdad falta?** Lee `kits/catalogo.json`. Si un kit cabe con una fase opcional de más o de menos, ajusta ese kit
   en lugar de crear otro. Un kit nuevo es un **tipo de pedido** que se va a repetir (p. ej. «poner en marcha una propiedad
   nueva», «una campaña de fotos y textos», «un proveedor nuevo»), no un pedido suelto.
2. **Nombre:** un id corto en minúsculas con guiones, con palabras del glosario (`propiedad-nueva`, no `onboarding`). Si es
   un concepto nuevo, va al glosario en el mismo PR.
3. **Esqueleto:** `node tools/kits.js --nuevo <id> "<nombre>" "<para qué>"`. Crea `kits/<id>/kit.json` con las fases de
   partida.
4. **La receta:**
   - **cuando:** 2 o 3 pedidos de ejemplo, en las palabras de Juan. Es lo que lee `/kit` para elegirlo.
   - **no_cuando:** con qué kit se confunde y cuál usar en ese caso.
   - **fases:** en orden, con las de `kits/fases/`: recibir, investigar, definir, dar-forma, decidir, especificar, aclarar,
     planear, tareas, construir, converger, analizar, causa, verificar y cierre. La última siempre es cierre. Marca
     `"opcional": true` lo que a veces sobra.
   - **veredictos:** `bueno` (con cuál queda probado) y `otros`.
   - **sigue_con:** el kit que va después, si lo hay.
   - **para:** `["sesion"]` (por omisión) si es de código; agrega `"alma"` si Alma lo puede llevar sola (operación,
     evaluar). Un pedido que Alma anotó con «falta» (registro, espera a sesión) casi siempre lleva `"alma"`.
   - **origen:** «pedido de Juan, <fecha>» y qué lo hizo nacer.
5. **¿Falta una fase de verdad?** Por ejemplo, «visita» para revisar un apartamento en persona, o «fotos» para la campaña.
   Escríbela en `kits/<id>/fases/<fase>.md` con la misma forma que las de `kits/fases/`: Qué hace · Hecha cuando · Deja
   (con su plantilla). Si otro kit la necesita después, se sube a `kits/fases/`.
6. **Si el kit no es de código** (una operación, una campaña, un proveedor): su fase construir es «hacer» y su PR puede no
   existir. Deja escrito en la fase qué cuenta como hecho, por ejemplo la tarjeta en Hola, el issue para Alma o el registro.
   Nunca mandes nada a huéspedes, equipo ni terceros sin el sí de Juan para ese texto exacto.
7. `node tools/kits.js --catalogo` y después `node tools/kits.js --revisar`, que debe decir «Kits OK».
8. Sigue con `/kit`: el trabajo que lo pidió usa el kit nuevo desde ya. Nace como «nuevo» y pasa a «probado» solo, con su
   primer veredicto bueno.

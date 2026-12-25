# 184 · Si Claude retira un modelo, Alma sigue con su equivalente y avisa una vez
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (que Alma no se quede muda) · Claude (técnica: cómo)

## Contexto
Cuando Claude retira un modelo contesta 404. La escalera no subía con un 404 (es un pedido mal armado) y todo lo que usaba ese modelo se
quedaba sin respuesta: el chat, las respuestas a huéspedes y su revisor.

## Decisión
- **El mismo pedido va con su equivalente** (`iaConEquivalente_`), de la única lista que ya existe, `MODELO_NUEVO_MAPA_`.
- **El cuerpo se adapta aunque el interruptor de modelos nuevos esté vacío** (`cuerpoNuevo_` con forzar): sin eso, sería un error 400.
- **Solo con un 404 que habla del modelo.** Caído, saturado o sin saldo sigue por la escalera de siempre.
- **Un aviso por modelo**, cuando el equivalente ya contestó.
- **El proceso no cambia**: toda respuesta a un huésped de la cola pasa por `verificar_`, y sin revisión no sale (Decisión 177).

## Por qué
Los modelos nuevos siguen apagados hasta comparar su calidad, pero con el de siempre retirado la opción no es el de siempre: es ninguno.

## Lo que no se toca
El interruptor `IA_MODELO_NUEVO`. El respaldo de Google: si es Google el que no tiene el modelo, descansa 30 min como antes.

## Dónde vive
- `apps-script/ia.js`: iaRetirado_, iaConEquivalente_, iaRetiradoAvisar_.
- `apps-script/modelonuevo.js`: modeloEquivale_ y cuerpoNuevo_.

## Cómo se cuida
`.github/modelo-nuevo.js`, parte 7, con dobles que rechazan lo mismo que los modelos nuevos.

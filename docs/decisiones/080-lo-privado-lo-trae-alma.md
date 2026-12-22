# 080 · Lo privado lo trae Alma: Los 4 nunca buscan en el correo
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan

## Contexto
En un pedido de un trámite, el Coordinador repartió «revisar el correo» al Buscador y al Navegador. Juan, 17-dic-2026: «los 4
fantásticos vieron la necesidad de buscar en el correo, pero eso lo tiene que buscar Alma, no los 4 fantásticos, porque no
tienen acceso a eso. Entonces es una información que Alma les tiene que pasar».

## Decisión
La pirámide, de arriba abajo:
1. **Diseño:** al pedir (`los_4` pedir), Alma busca antes con sus herramientas de lectura (correo, Drive, calendario,
   Hospitable, registro) y pasa lo que encontró en `contexto`. Entra al contexto del pedido antes de que el Coordinador
   despierte. Un pedido que nombra el correo sin contexto se niega y le dice a Alma que lo busque con `leer_correo`.
2. **La herramienta se niega:** una parte del plan (`planear` o `repartir`) que es leer el correo se niega con «El correo lo
   trae Alma: usa el contexto del pedido o pide pedir_a_alma». Si falta algo en el camino, el Coordinador usa
   `pedir_a_alma { que, buscar }` y Alma lo trae en el tic siguiente (solo lectura) y lo suma al contexto.
3. **Revisión:** la sección 11 de `.github/cuatro-lanzar.js`.
- Todo pasa por `cuatroSecreto_`: claves, códigos y tarjetas nunca llegan a Los 4.
- En el Mapa del Coordinador y en la isla, lo que Alma les pasa se ve como un destello de Alma al Coordinador.

## Por qué
Los 4 no tienen acceso al correo ni a lo privado de Juan, y no deben tenerlo: Alma ya lo lee con su permiso. Si el plan
les reparte «revisar el correo», se traban o adivinan. Que Alma lo traiga antes hace el pedido más rápido y más seguro.

## Lo que no se toca
- No le des a Los 4 una herramienta de correo, Drive o calendario: lo trae Alma.
- No saltes `cuatroSecreto_` al sumar contexto.

## Dónde vive
- `apps-script/cuatrolanzar.js` (cuatroLPrivado_, CUATRO_L_PRIVADO_NO_, pedir_a_alma, cuatroLAlmaTraer_, cuatroLContextoSumar_,
  cuatroLAlmaDe_, cuatroHerramienta_ pedir con contexto, cuatroLanzarPedido_)
- `apps-script/agente.js` (la herramienta los_4 con su contexto)
- `apps-script/fichamia.js` (la Ficha de mis datos que Alma pasa en «Rellenar mis datos»; Decisión 161)
- `.github/cuatro-lanzar.js` (sección 11)

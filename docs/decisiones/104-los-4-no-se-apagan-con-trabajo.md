# 104 · Los 4 no se apagan con trabajo: la hora vencida nunca mata un pedido
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)
**Cambiada en parte por:** la [198](198-los-4-primero.md) (Los 4 primero: una palabra corta y un número).

## Contexto
El 18-dic Juan encontró a Los 4 «sin hacer absolutamente nada». Cuatro pedidos de trámite estaban muertos: al vencer su
hora encendida, `cuatroApagar_` convertía lo pendiente en un informe «apagado» y el pedido quedaba cerrado; uno ni había
empezado (esperaba en la cola) y otro era el mismo pedido entrado dos veces. Nada lo retomaba ni lo avisaba. Juan:

> «Los 4 no se deberían de apagar. Si yo les mandé algo, deberían quedarse encendidos todo el tiempo que sea necesario,
> a menos de que la apagada sea por algún motivo.»

## Decisión
- **La hora vencida no es motivo para apagar.** Con un pedido vivo (en curso, pendiente o apartado), alguien activo o
  algo en la cola, la bandera sigue otra hora cada vez que vence (`cuatroAlDia_` → `cuatroHayTrabajo_`). Sin nada
  pendiente, **duermen** solos (bandera abajo, sin gastar; `cuatroDormir_`) y el siguiente pedido de Juan los despierta
  (`cuatroLanzarPedido_` los enciende, solo desde su canal: `envioGuardiaAplica_`).
- **Motivos reales para parar**: Juan toca Apagar o Cancelar; un tope de gasto (del día o de la tarea; los topes no
  cambian) cierra ese pedido; o algo que necesita a Juan (su sí, su pago, una trabazón: la isla lo dice).
- **Apagar no mata nada**: lo que no terminó queda **pendiente** con su nota (lo que ya hizo) y retoma solo al encender,
  desde donde iba (`cuatroRetomar_`): cada agente vuelve a lo suyo, las partes sin dueño vuelven a la cola y el pedido
  sin Coordinador recibe uno con la nota. Solo **Cancelar** cierra un pendiente.
- **Nunca en silencio**: apagados con pendientes, la píldora (`pendientes`, `apagado`) y la isla dicen «Los 4 están
  apagados con N pedidos pendientes: toca Encender».
- **El mismo pedido no se duplica**: si Juan lo pide otra vez y ya está vivo, sigue el que había.
- Sobra el aviso «se acabó la hora, ¿una hora más?» para los pedidos de Juan: la hora ya no los corta.
- Migración única (robot `cuatro_pendientes` con `unir`): los «apagado» de los últimos 2 días pasan a pendiente y el
  repetido se une al que queda.

## Por qué
Un pedido de Juan es trabajo que él ya decidió: cortarlo por un reloj lo obligaba a vigilar a Los 4 y a pedir todo otra
vez. El gasto ya tiene sus topes (del día y de la tarea): esos sí paran, y la hora no agrega protección.

## Lo que no se toca
- La hora vencida nunca llama a `cuatroApagar_` (lo revisa `.github/cuatro-pendiente.js`).
- Los topes de gasto, la guardia del canal de Juan (`envioGuardiaAplica_`: algo que Alma leyó no enciende nada) y Hora loca.
- Un pendiente nunca saca la tarjeta de «cerrado» ni se olvida entre los pedidos viejos.

## Dónde vive
- `apps-script/cuatro.js`: cuatroAlDia_, cuatroHayTrabajo_, cuatroDormir_, cuatroRetomar_, cuatroApagar_ y la migración.
- `apps-script/cuatrobase.js` («Seguir» retoma igual), `apps-script/cuatrolanzar.js` (no duplica; tarjetas), `apps-script/cuatrotareas.js`.
- `js/alma-isla-reglas.js` y `js/alma-isla.js`: el aviso «toca Encender».
- `.github/cuatro-pendiente.js` y su paso en `.github/workflows/estandares.yml`.

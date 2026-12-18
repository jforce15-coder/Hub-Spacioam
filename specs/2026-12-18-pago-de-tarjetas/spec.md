# Spec: pago-de-tarjetas
## Problema
Juan paga varias tarjetas de crédito cada mes y lo que debe de cada una está repartido en correos y PDF. Se le pasan las
fechas y tiene que abrir cada estado de cuenta para saber cuánto pagar en quetzales y cuánto en dólares.

## Solución (lo que entra en este PR)
- Cada hora, `aprender()` (antes de la compuerta del cupo de fondo) busca el último estado de cuenta de cada banco de `TARJ_BANCOS_` (BAC y Promerica)
  y lo lee con su lector fijo, sin IA (Decisión 131).
- UN aviso «Pago de tarjetas» en la isla con las tarjetas que faltan: por tarjeta, contado en Q y en US$, mínimo y fecha
  límite («venció el 28-ene» si ya pasó). Respuestas rápidas: «Ver el estado de cuenta» (abre el correo) · «Ya pagué <banco> <4 dígitos>» · «Más tarde».
- Sale al llegar el estado de cuenta, 3 días y 1 día antes, la mañana del día límite y una vez si venció; nunca en el Descanso de Juan (La jornada de Alma, en su zona).
- Si el correo más nuevo de un banco no se puede leer, no se usan los anteriores; a la segunda falla seguida, aviso a Juan con el enlace al correo.
- Robot `tarjetas_pago`: `{ ensayo: true }` devuelve lo leído sin guardar ni avisar; `{ avisar: true }` pone el aviso ya.

## Historias de usuario
1. Como administrador principal, recibo un aviso con lo que debo de cada tarjeta en Q y en US$ apenas llega el estado de cuenta. (tinta)
2. Como administrador principal, me lo recuerda 3 días y 1 día antes de la fecha límite. (tinta)
3. Como administrador principal, toco «Ya pagué» y deja de recordarme esa tarjeta hasta el mes siguiente. (tinta)
4. Como administrador principal, si una fecha ya pasó, el aviso me lo dice claro. (tinta)

## Rebanada siguiente
10. Como administrador principal, le pregunto a Alma por voz o en el chat «¿cuánto debo de las tarjetas?» y me lo dice con lo guardado del último estado de cuenta (una herramienta de lectura sobre `TARJETAS_PAGO`). (siguiente rebanada)

## Banco Industrial
Banco Industrial no tiene una API abierta para clientes y no manda saldos ni disponible por correo; entrar al banco con un robot está fuera (pondría las claves del banco en manos de Alma). **Recomendado:** en Bi Banking, activar las notificaciones de saldo o de movimientos (o
el estado de cuenta mensual por correo) hacia el correo de Juan, y sumar Banco Industrial como una fila más de
`TARJ_BANCOS_` con su lector de saldo. Alternativa, si Bi Banking la ofrece a la empresa: la exportación de movimientos (Excel
o CSV) a una carpeta de Drive que Alma lea. Nada de contraseñas.

## El módulo de Finanzas (niebla: no se construye ahora)
5. Como administrador principal, veo cuál es el día óptimo para pagar cada tarjeta (corte, fecha límite, días de gracia) para aprovechar la línea de crédito sin pagar intereses. (niebla)
6. Como administrador principal, Alma me recomienda con qué cuenta pagar (empresa o personal; Banco Industrial, N26, Sabadell, Mercury o Wise) según el disponible y el tipo de cambio. (niebla)
7. Como administrador principal, veo mi disponible en todos los bancos en un solo lugar. (niebla: depende de cómo entra cada banco)
8. Como administrador principal, tengo un área de Finanzas con configuraciones, estrategias fiscales, obligaciones, caja y bancos, y estados de resultados. (niebla)
9. Como administrador principal, Alma me da consejos de salud financiera para tener siempre un disponible. (niebla)

## Fuera de este PR
Pagar, transferir o hablar con el banco. Detectar el pago en el correo: BAC y Promerica no mandan confirmación de pago al
correo de Juan (revisado el 18-dic-2026), por eso se calla con «Ya pagué».

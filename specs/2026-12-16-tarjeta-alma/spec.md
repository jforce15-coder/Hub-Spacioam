# Tarjeta de Alma (piloto con la tarjeta de agente de Mercury)

Kit: construir · Registro: pjmxqiu194960 · Decisión 071 · Juan, 16-dic-2026

## Problema
Los agentes de Alma llegan a la página de pago y se detienen: Juan paga cada compra en su aparato, aunque sea la cena que él
mismo pidió. Juan quiere que Alma pague sola lo pequeño que él le encarga, con un tope que él decide, y que para lo demás le
pida su sí con un toque. Hoy la regla de Los 4 dice «el agente nunca ve datos de tarjeta».

## Solución
- **La regla** (una función, `tjaDecidir_`): paga sola solo si la compra pertenece a un pedido del dueño que pide comprar
  algo, y cabe en su monto sin preguntar del día; si no, «Aprobar compra»; el máximo mensual nunca se pasa, ni con su sí.
- **La tarjeta**: la tarjeta de agente de Mercury (con su tope mensual en Mercury). El Hub la pide a la Vault API solo al
  entregar el paso «tarjeta» a la pestaña de la app; la app la escribe en los campos de tarjeta y devuelve solo sí o no. El
  agente nunca la ve.
- **Dónde se configura**: Ajustes › Los 4 Fantásticos › Tarjeta de Alma (montos e id de la tarjeta) y Ajustes › Llaves
  (`MERCURY_TOKEN`). Nada de montos ni datos en el repo.
- **Cuentas claras**: cada compra se cuenta (día y mes) y va al Libro de transacciones.
- Modo seco mientras no esté la llave.

## Árbol de decisiones
- Cuánto paga solo → **tinta** (Juan): lo fija cada dueño en Ajustes (el de Juan, en su Propiedad, no aquí).
- Techo → **tinta**: máximo mensual, que nunca se pasa, ni con su sí; el mismo número es el tope de la tarjeta en Mercury.
- Qué puede pagar solo → **tinta** (Juan): solo gastos de una tarea que el dueño le asignó; sin tarea, pide sí aunque sea 1.
- Arriba del monto → **tinta**: siempre «Aprobar compra» (un toque, donde hoy llega «Aprobar pago»).
- Dónde se llena → Claude (técnica): la pestaña de agente de la app, que ya tiene la pausa de privacidad; el Safari no.
- Cuándo se cuenta → Claude: al llenar (conservador), una autorización = una compra, 15 min.
- Otras monedas → Claude: la tarjeta cuenta en dólares; el agente da `monto_usd`, si no, paga Juan.

## Historias de usuario
1. Como administrador principal, puedo fijar mi monto sin preguntar al día y mi máximo al mes en Ajustes.
2. Como administrador principal, cuando le pido a Alma «pídeme comida» y cabe en mi monto, Alma la paga sin preguntarme.
3. Como administrador principal, cuando una compra pasa mi monto del día o no viene de algo que yo pedí, me llega «Aprobar
   compra» y con un toque digo sí o no.
4. Como administrador principal, nunca se gasta más de mi máximo mensual, ni aunque yo diga sí.
5. Como administrador principal, veo lo gastado hoy y este mes, y cada compra queda en el Libro de transacciones.
6. Como administrador principal, sé que ni el agente ni ningún registro guarda el número de la tarjeta.

## Tickets (una rama por repo)
- T1 · Hub: `tarjetaalma.js` (regla, tarea, autorización, Mercury, gasto, Ajustes), llave `MERCURY_TOKEN`, ganchos en
  `cuatrolanzar.js` (llegue_al_pago), `cuatro.js` (Aprobar compra, Ajustes) y `sesiones.js` (paso tarjeta, op compra, entrega
  y resultado), Ajustes en `alma/inicio.html`, check `.github/tarjeta-alma.js`, Decisión 071 y glosario.
- T2 · alma-app: `TarjetaReglas.swift` (validar el paso, campos de tarjeta, lo que vuelve al Hub), el llenado nativo en
  `SesionAgente.swift`, el botón «Sí, con la Tarjeta de Alma» en «Te toca» y `Pruebas/Tarjeta`.

## Pendiente (fuera del piloto)
- Campos de tarjeta dentro de un marco de otro sitio (Stripe Elements y parecidos): la app no los alcanza todavía; ahí paga Juan.
- Conciliar con los movimientos reales de Mercury (lo cobrado contra lo contado).
- El nombre exacto del permiso del token para la Vault API no está en la documentación pública: se confirma al crearlo.
- Varios dueños con su propia tarjeta (modelo CreditClaw) y la tarjeta prepago propia de Alma.

# Recibir: pago-de-tarjetas
**Pedido tal cual:** «Tengo que pagar la tarjeta de Promérica y tengo que pagar la tarjeta BAC urgente para el día de hoy.
Necesito que Alma me entregue una notificación… cada una de las tarjetas, cuánto es el total que debo de pagar en dólares y
cuánto en quetzales… Eso se obtiene del correo… Si lo podemos conectar de una vez con el Banco Industrial, de alguna forma,
sería ideal. Si no, con eso avanzamos, implementémoslo lo más rápido posible.» (Juan, 18-dic-2026, chat de Claude)

**En una frase, con palabras del glosario:** El **Pago de tarjetas**: Alma lee el último **estado de cuenta** de cada
tarjeta en el correo de Juan y le pone un aviso en la isla con el pago de contado en Q y en US$, el mínimo y la fecha límite.

**Para quién es:** el administrador principal (Juan). Hoy tiene que abrir cada correo y cada PDF para saber cuánto debe.

**Qué se sabe ya (hechos):**
- BAC (su remitente de estados de cuenta, en `TARJ_BANCOS_`) manda el resumen en el cuerpo del correo: mínimo y contado en Q y en US$, fecha
  de corte y fecha límite. Promerica (también en `TARJ_BANCOS_`) los manda en un PDF sin contraseña.
- El Hub corre como la cuenta de Juan: GmailApp lee su correo (como `viajes.js`).
- Banco Industrial no manda saldos por correo: ver spec.md, «Banco Industrial».

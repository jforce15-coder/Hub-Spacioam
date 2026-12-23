# 174 · El código de emergencia sale solo cuando un huésped lleva 15 minutos sin poder entrar

**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan

## Contexto
Alma tenía este envío desde antes, pero nunca salía: al guardar qué puerta fallaba («apartamento» o «edificio») lo volvía
un sí o un no, y la condición pedía la palabra «apartamento». El huésped se quedaba afuera y solo se avisaba al equipo.
Juan, 23-dic-2026: «Sí, arregla el tema del código automático, que es el mismo del código de emergencia».

## Decisión
Alma envía el código permanente de la casa o, si no tiene, el vigente del equipo de limpieza, solo si se cumple todo:
1. El huésped no puede abrir la puerta del **apartamento** (la del edificio la ve una persona).
2. La reserva está confirmada y está dentro de su estadía: de las 15:00 de su llegada a las 11:00 de su salida.
3. Pasaron EMERGENCIA_MIN (15) minutos y nadie del equipo contestó.
4. No tiene ya un código vigente en la conversación; si lo tiene y no dijo que falla, se le reenvía ese.
5. No ha escrito que ya entró. Manda lo último que dijo sobre la puerta.
6. No se le envió otro en la misma estadía.

El registro de llegada pendiente no lo frena: ya era así. Al salir, se avisa al equipo para que cambie el código. Si
algo de esto no se cumple, o el envío falla, se avisa a una persona; nunca se dice «enviado» si no salió.

## Lo que no se toca
- No vuelvas `ctx.acceso` un sí o un no.
- No quites una condición sin la palabra de Juan: este mensaje abre una casa.
- Se apaga con EMERGENCIA_MIN en 0.
- Lo revisa `.github/codigos-acceso.js` (casos «174»).

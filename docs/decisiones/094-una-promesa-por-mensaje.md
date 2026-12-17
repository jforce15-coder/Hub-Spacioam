# 094 · Una promesa por mensaje, nunca un conteo
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
A Juan le llegó la ventanita «Promesa sin cumplir»:
- «Hay 16 cosas que le prometimos a huéspedes y nadie ha cumplido todavía»;
- «La más reciente: …», «Promesas vencidas: 16», «Qué falta: que el equipo lo cumpla».

Juan: «No tiene sentido que me digas hay 16 promesas sin cumplir, porque no me sirve de nada. Necesito saber cuál es la
promesa, o sea, una, por lo menos que atendamos una».

La causa: cada 6 h, `promesasRevisar_` (apps-script/promesas.js) juntaba las promesas vencidas **sin dueño** (las viejas,
de antes de la Decisión 050) en un aviso con su número. También mandaba al equipo un resumen «Promesas pendientes · N»;
sin nadie de turno, ese resumen iba a todos los teléfonos, el de Juan incluido.

## Decisión
- **A Juan le llega UNA promesa**, la más urgente: la que tiene la llegada o la salida del huésped más cerca; si empatan,
  la más vieja. La elige `promUnaSiguiente_` (apps-script/promesauna.js), de 7:00 a 21:00 en Guatemala.
- **El mensaje y la decisión dicen**: el huésped y el apartamento, qué le prometimos con sus palabras, cuándo y hace cuánto,
  de quién era y por qué sigue viva. Con `decisionContexto_` (Decisión 091).
- **Opciones A · B · C**, con la recomendada y su porqué:
  - A · «Que el equipo la cumpla hoy»: queda con dueño (quien está de turno) y plazo, y se le avisa a esa persona con esa
    sola promesa. Si vence, sigue el camino de las promesas con dueño (Decisión 050).
  - B · «Que Alma le prepare la respuesta»: Alma arma el texto y se lo muestra a Juan. La decisión pasa a «Sí, mándalo» ·
    «Yo le escribo». Nada le sale al huésped sin ese sí (promTarjetaRespondida_, el camino de siempre).
  - C · «Ya no aplica: ciérrala».
  - La recomendada: una factura o algo que hay que hacer a mano → A; un dato → B; algo de más de 14 días sin reserva → C.
- **Una a la vez**: mientras esa decisión espera, no llega otra. Al resolverla, llega la siguiente. La cabecera puede decir
  «quedan N»; el cuerpo es siempre una.
- **Se quitó el resumen con el número** (a Juan y al equipo).
- **Escalón 1**: el aviso «promesa_vencida» (apps-script/avisotexto.js) se niega con `n` o sin la promesa.
- **Escalón 2**: la revisión «promesa-conteo» (.github/correcciones.js) no deja volver a mandar un conteo de promesas.

## Por qué
Un número no se puede atender; una promesa sí. Si el aviso se niega a llevar un conteo, nadie lo puede volver a escribir.

## Lo que no se toca
- Las promesas con dueño siguen subiendo una por conversación (promesadueno.js, Decisión 050).
- Nada se le manda a un huésped sin el sí de Juan para ese texto.
- Lo privado: el aviso al equipo pasa por `escalar_` con su conversación (privado.js).
- Las vistas que cuentan (el tablero de promesas, el destacado de la Jornada, el grupo «N promesas vencidas» en
  Pendientes) no son mensajes: quedan como están.

## Dónde vive
- `apps-script/promesauna.js`: promUnaSiguiente_, promUnaRespondida_, la recomendada y el contexto.
- `apps-script/promesas.js` (promesasRevisar_) y `apps-script/promesadueno.js` (promTarjetaRespondida_ pasa A · B · C y trae
  la siguiente).
- `apps-script/avisotexto.js`: el aviso «promesa_vencida» (avisoTexto_).
- Pruebas: `.github/promesas-dueno.js` (sección 8), `.github/avisos-humanos.js` y la regla «promesa-conteo».

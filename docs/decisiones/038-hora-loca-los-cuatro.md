# 038 · Con Hora loca, Los 4 Fantásticos mandan mensajes sin el sí a cada texto, siempre por la guardia de envíos
**Estado:** vigente
**Fecha:** 12-dic-2026 · **Quién decidió:** Juan (eligió la C de la pregunta «Con Hora loca, ¿los 4 pueden mandar mensajes
solos?», reporte del 11-dic); cómo se cuida en el código, Claude (técnica)

## Contexto
La regla fija del repo es que nada sale a huéspedes, al equipo ni a terceros sin el sí de Juan a ese texto exacto
(`apps-script/envioconfirma.js`). El 11-dic Juan activó «Hora loca» en el chat y dio una hora para actuar sin pedir
permiso, pero era solo una frase: no había bandera, ni tiempo, ni reglas escritas. Con Los 4 Fantásticos había que decidir
qué pasa con sus mensajes en ese rato. Las opciones fueron A (solo preparan; Juan aprueba uno por uno o «Sí a todos»),
B (solo respuestas a huéspedes con datos de la ficha) y C (todo lo que decidan durante la hora). Juan eligió C.

## Decisión
- **Hora loca es una bandera del Hub con tiempo:** la propiedad `HORA_LOCA` (`{ desde, hasta, por }`). Dura el tiempo que
  el administrador principal configura (el mismo tope de horas de Los 4 Fantásticos, 1 h de fábrica) y **vence sola**: al
  leerla vencida, se borra. Solo el principal la enciende o la apaga (acción `cuatro` de la app, `hora_loca`).
- **Con Hora loca encendida**, un mensaje de los 4 (a huéspedes, al equipo o a terceros) sale **sin pedir el sí a cada
  texto**, pero:
  1. pasa antes por la guardia de envíos que ya existe (`envioconfirma.js` y el juez de envíos de `entregable.js`), contra
     la ficha;
  2. queda en el informe de la sesión (hoja privada `ALMA_CUATRO_INFORMES`, tipo «mensaje») con a quién, qué y por qué.
- **Siempre fijos, con o sin Hora loca:** los pagos se detienen en «Aprobar pago» y Juan paga con Apple Pay o Google Pay
  en su aparato; nunca llaves, contraseñas, códigos ni tarjetas (`cuatroSecreto_` niega el mensaje).
- **Fuera de Hora loca** vuelve la regla de siempre: el mensaje queda como propuesta para el sí de Juan al texto exacto.

## Por qué
Juan quiere que en un rato de mucha operación los 4 resuelvan sin esperarlo. Lo que se rompió el 11-dic (una respuesta
que salió del anuncio y no de la ficha, documentos compartidos abiertos) lo frena la guardia de envíos contra la ficha, y
el informe deja ver después cada mensaje que salió. Con tiempo y vencimiento, nada queda suelto cuando Juan sale.

## Lo que no se toca
- Un mensaje de los 4 con Hora loca **nunca** se salta la guardia de envíos ni el informe; no es «enviar directo».
- Hora loca **no** abre los pagos ni los secretos: esas dos reglas no dependen de ninguna bandera.
- La bandera **vence sola**: no se agrega un «hasta que la apague» ni se alarga sin el principal.
- Fuera de Hora loca, nada de esto cambia la regla del sí al texto exacto (`envioconfirma.js`).

## Dónde vive
- `apps-script/cuatro.js`: cuatroMensaje_ (la vía «guardia» o «propuesta»), cuatroHoraLoca_ y cuatroHoraLocaPoner_.

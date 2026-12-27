# 146 · Cuando la respuesta son datos que se siguen, Alma pone una Tarjeta de datos; la primera es «Tus tarjetas», por banco y con «Pagado» por moneda
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué: la opción A · Por banco, y «Pagado» en cada una con su récord) · Claude (técnica: cómo)

## Contexto
Juan le pidió a Alma sus tarjetas divididas por banco, en quetzales y en dólares, y recibió texto. Dijo que debería salir una
tarjeta donde pueda poner «Pagado» en cada una y que guarde el récord, y que se piense «en el modelo completo, no solo en
tarjetas». El chat solo sabía pintar preguntas (Tarjeta de acción), el aviso de pago tenía una sola marca por tarjeta aunque
las dos monedas se pagan aparte, y cada estado de cuenta nuevo borraba lo anterior.

## Decisión
- **Una pieza general.** El catálogo Spacio AM v1 suma `TarjetaDatos`, `GrupoDatos` y `FilaDato` y la acción `dato.marcar`. La
  arma la herramienta que leyó el dato (`datosPoner_`), nunca el modelo: Alma dice una frase. Sale con 2 filas o más, o con una
  que se pueda marcar. En WhatsApp va en texto; en una llamada se oye la frase y la tarjeta queda en el chat.
- **Marcar no es conversar.** El botón vuelve por `uiAccion_` a la fuente del dato (`datoFuente_`, lista cerrada), que revisa
  el permiso y guarda. Al leer el chat, cada tarjeta toma el estado de su fuente (`datosAlDia_`): una sola verdad.
- **«Pagado» por moneda** (`pagadas: { qtz, usd }`) y «Pagué todo». La marca vieja (`pagada`) vale para las dos. Con una moneda
  pagada, el recordatorio sigue solo con la otra; con todo pagado, se calla y el aviso queda leído.
- **El periodo va en el id de la fila** (tarjeta, corte y moneda): una tarjeta vieja del chat queda fija y no marca el estado de
  cuenta siguiente.
- **«Ya pagué» marca solo lo que se entiende** (`tarjEntiende_`): lo nombrado se busca entre todas las tarjetas, pagadas o no; el
  mínimo, una parte u otro monto no son «pagado»: Alma pregunta. Al desmarcar, el recordatorio de ese día vuelve a salir.
- **Un banco que no se pudo leer se dice** en la tarjeta, y entonces nunca queda «Todo pagado».
- **Fuera del chat de Juan, sin montos ni dígitos**: el turno queda `privado` y, si sigue en segundo plano, su aviso es un texto
  fijo (Decisión 131); la llamada de la familia recibe el historial sin esos mensajes (`historialSinPrivado_`) y el issue público va sin historial.
- **La franja de uso** (22-dic-2026) sale solo con un límite de crédito conocido: el que trae el estado de cuenta (Promerica) o el
  que Juan escribe una vez en la tarjeta o le dice a Alma (BAC no lo manda), guardado en la propiedad privada `TARJETAS_LIMITES`.
  Manda el más nuevo de los dos; el escrito se corrige con «Cambiar límite» y un 0 lo borra. Si un mes no se puede leer, sigue el último. Buen uso: hasta 30 %; ámbar hasta 70 %; más, rojo. Es el uso **al corte**, no el de hoy. Si el
  límite en quetzales y el de dólares son el mismo al cambio, lo usado se suma; si no, manda la moneda más usada y todo el texto va en ella. Con todo «Pagado», la franja dice que era el uso al corte. Si falta el límite
  de una moneda en la que se debe, el texto dice de cuál es el uso. El campo es general: `pide` en el grupo y la acción `dato.escribir`.
- **El récord** es una propiedad privada del script (`TARJETAS_RECORD`, los 40 estados de cuenta más nuevos), escrita en el mismo
  lugar que guarda el estado (`tarjGuardar_`); un estado de cuenta que no entró al récord no se reemplaza. No va a una hoja: los montos siguen sin salir de las Propiedades (Decisión 131).

## Por qué
Si el modelo escribiera la tabla, un monto mal copiado se vería como dato. Con la herramienta armando la tarjeta, lo que se ve es
lo que dijo el banco. Y con la fuente guardando su propia marca, el aviso, la voz, el iPad y el chat no se contradicen.

## Lo que no se toca
- Alma solo lee y marca lo que Juan dice que pagó: nunca paga ni mueve dinero.
- No quites la marca `privado` ni pases el historial entero a la familia o al issue: ahí van montos.
- Solo el administrador principal: lo revisan la herramienta y la fuente, y nunca sale en la respuesta de un issue (el repo es público).
- El límite de crédito no se inventa ni se estima: sin uno leído o escrito, no hay franja. Si el lector duda (el par es el del
  mínimo, el del contado o no llega a lo que se debe), no lo toma.
- No devuelvas «Pagado» a una sola marca por tarjeta, ni mandes el toque como mensaje del chat.

## Dónde vive
- `apps-script/tarjetadatos.js` (la pieza general) y `apps-script/ui.js` (el contrato y su validación)
- `apps-script/tarjetas.js` (la marca por moneda, Tus tarjetas y el récord) y `apps-script/agente.js` (la herramienta mis_tarjetas)
- `apps-script/tarjetalimite.js` (el límite escrito, el uso y los 3 meses)
- `js/sa-ui.js` (pintarDatos)
- Check: `.github/tus-tarjetas.js` y, para el lector del límite, `.github/tarjetas-pago.js`

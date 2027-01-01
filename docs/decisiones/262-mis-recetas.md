# 262 · Mis recetas: las que cada persona cuenta, privadas, sin nada inventado
**Estado:** vigente
**Fecha:** 31-dic-2026 · **Quién decidió:** Juan (guardar sus recetas, corregirlas y el ambiente «calle») · Claudio (lo demás, y lo cuenta aquí)

## Contexto
Cocina solo tenía las recetas de la casa. Juan contó una suya y pidió guardarla; después se acordó de un detalle y quiso sumarlo sin
contarla otra vez. Las herramientas de cocina viven en las Propiedades del script, que comparten un tope para todo el Hub.

## Decisión
- **Una receta se guarda contándola** (chat, WhatsApp, voz o en Cocina › Mis recetas). Alma la arma, la enseña y solo la guarda con el sí
  de la persona en **otro** mensaje. Borrar también lo pide.
- **El sí sale de las palabras de la persona** (en la llamada, la transcripción), viene después de la pregunta de Alma y vale solo para
  lo que está esperando. En la duda, pregunta otra vez.
- **Nada inventado, y lo cuida el código.** El modelo ordena; `rmiSinInventos_` quita todo tiempo, cantidad, temperatura o porción cuyo
  número la persona no dijo. Lo que falta no se pinta: no hay «0 min».
- **Carne molida 71 °C, ave 74 °C y huevo 71 °C**, en una línea, aunque no lo diga. Lo decide `rmiSegura_` por los ingredientes y se
  calcula al leer: no se puede borrar de una receta.
- **«Le faltó…» cambia y enseña qué cambió**, en el momento. Lo que cambie sin que se le haya oído pedirlo, lo pregunta antes
  (`rmiSinPedir_`): una pregunta o un «no le quites» no quitan nada, y una foto que solo acompaña no cambia la del plato. Queda guardada
  una versión anterior, foto incluida: «déjala como estaba», dicho solo, deshace el último cambio entero; con otro pedido al lado, pregunta.
- **Un archivo privado por persona** en el Drive de Alma; la Propiedad guarda solo su id. Si no se puede leer, da error y no escribe.
  Buscar en todo no entra en esa carpeta, y el robot no cambia una receta que ya existe sin `reemplaza: true`.
- **Al modelo va lo que la persona contó**, con sus marcas si las dijo: es ella quien las dice, para eso. Es distinto de sus Herramientas,
  que siguen yendo solo por tipo (Decisión 086).
- **Misma Ficha y mismas Historias.** Una receta puede llevar un **ambiente**; hoy hay dos: el de siempre y «calle», una hamburguesería de
  noche (acero oscuro, el nombre como letrero encendido, los ingredientes en un panel de luz, rojo solo en el dato clave).
- **El letrero va con su foto**: dice en qué parte de la imagen hay un panel vacío, y el nombre se escribe ahí como texto. Con otra foto,
  el nombre vuelve a su lugar. Una foto generada lo dice en la Ficha.

## Por qué
Un tiempo inventado en una receta se cocina. Pedirle al modelo que no invente no alcanza: el código compara cada número con lo que se dijo.

## Lo que no se toca
- Que nada se guarde ni se borre con el sí del mismo mensaje, ni con el sí que era para otra cosa, ni sin haberlo oído.
- Nombres, marcas, fotos o recetas de una persona en el repo, los PR o los issues, ni guardadas en el aparato (ahí solo queda el nombre de la que está abierta, para saber dónde quedó Cocina).
- El parpadeo del letrero: una sola vez al abrir, y nada con «reducir movimiento».

## Dónde vive
- `apps-script/misrecetas.js`
- `js/alma-cocina-misrecetas.js`
- `js/alma-cocina-mia.js`
- `alma/cocina.html`
- `.github/mis-recetas.js`

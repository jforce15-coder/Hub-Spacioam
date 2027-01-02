# 260 · Alma busca en las Fotos y los Archivos del iPhone cuando Juan se lo pide, y del teléfono sale solo lo que encaja
**Estado:** vigente
**Fecha:** 31-dic-2026 · **Quién decidió:** Juan (qué: que Alma llegue a sus fotos y a sus archivos) · Claude (técnica: cómo, qué sale y cuánto dura)

## Contexto
Juan le pidió a Alma revisar algo y buscar la foto del comprobante. Alma buscó solo en Drive y en el correo. Sus palabras: «Alma
debería tener acceso a mis fotos si hoy no está teniendo. Si Alma ordena las fotos, Alma hace los files, Alma también tiene por
medio de esa ruta, tenemos acceso a las fotografías, acceso que yo le he concedido. Entonces deberíamos de poder acceder a las fotos
a través de eso. Ella no está revisando las fotos.» Y: «con eso me refiero a las fotos del carrete del iPhone. Y los files también.»
La app ya tenía el permiso, pero para Ordenar el teléfono, que promete que nada sale. El Hub no sabía que el teléfono existe.

## Decisión
- **La búsqueda ocurre en el teléfono.** Alma usa `buscar_iphone`; el Hub deja un solo pedido (palabras, fechas y tipo); la
  app lo toma, busca en Fotos y en las carpetas que él eligió, y vuelve a leer en grande, con números, solo las candidatas.
- **Sale solo lo que encaja con ese pedido:** como mucho 4 fotos o archivos, reducidos (1,600 px) y sin ubicación, con el texto leído.
  Nunca el carrete, ni el índice de Ordenar, ni una lista de nombres, ni una subida de fondo.
- **Una foto con personas se queda en el teléfono** y se le muestra a él en la hoja. Si no se pudo saber, también se queda.
- **Lo que sube no se guarda.** Vive lo que tarda esa respuesta y no va a Drive, hojas, caché, propiedades ni registros. Lo lee el mismo
  modelo de IA que ya lee las fotos del chat, en una sola llamada sin herramientas. Queda la respuesta de Alma en el chat.
- **El pedido vive como mucho 2 horas**, sirve una vez y se borra al entregarse. «No buscar» lo quita.
- **Solo el administrador principal, en sus canales, y si lo pidió con sus palabras en ese turno.** Nunca por el canal público de
  instrucciones, en la llamada de la familia, desde una rutina ni porque lo diga un correo o un documento.
- **Con la app cerrada, un aviso pide abrirla** («Abre Alma en tu iPhone y termino de buscar lo que me pediste.»), sin decir qué se
  busca. iOS no asegura despertar una app cerrada para trabajar, así que Alma no lo promete.
- **Nunca «no existe» si no pudo mirar.** Lo que faltó (sin permiso, acceso limitado, iCloud sin bajar, sin carpeta, sin tiempo) lo
  agrega el código, no el modelo; y `buscar_todo` dice siempre que no miró el teléfono.
- **Archivos: solo las carpetas que él elige**, una vez, en «Dónde busca Alma» (hasta 6, más la de Ordenar). Así lo manda iOS.
- **El canal es el de siempre:** el latido del teléfono (`vivoTelefono`) y la señal que la página ya le pasa a la app.

- **Lo que encontró se queda en su chat.** Esa respuesta y su pedido llevan una marca. Quien lee el chat para otra cosa (el índice del
  cerebro, las Áreas, la Conversación del día, la ficha de una llamada, un reporte, el robot) pasa por una sola función,
  `telbSinHallado_`. Una respuesta posterior que repite ese monto o ese nombre hereda la marca: se reconoce con huellas, sin guardar
  el texto: hasta 60 respuestas y 45 días para un monto; un día para un nombre. Ese turno no sale de su chat, y
  lo que se publica en GitHub (`pedidoPublico_`, Decisión 268) va sin esos montos ni nombres. Quien lee el chat sin el filtro está en una lista con su razón, en la prueba; una lectura nueva,
  directa o por otra función, o quien copie la respuesta de un turno, la hace fallar.

## Por qué
El permiso que dio Juan era para esto, pero el carrete tiene mucho más que lo que pide. Buscar en el teléfono y mandar solo lo que
encaja le contesta igual y deja lo demás donde está.

## Lo que no se toca
- Aquí solo se lee: no se borra, no se mueve ni se edita nada (Decisiones 126 y 130).
- Ordenar el teléfono sigue sin mandar nada: su revisión en testflight.yml queda igual. La única salida nueva es `BuscarTelefonoHub`.
- No guardes lo leído ni los números largos en el índice, no bajes fotos de iCloud y no agregues una subida que no venga de un pedido.
- No quites `ctx.privado` ni el filtro de `historialSinPrivado_` (Decisiones 131 y 146), y no copies `telbSinHallado_`: llámala.

## Dónde vive
`apps-script/telefonobusca.js`, `apps-script/vivo.js`, `apps-script/segundoplano.js`, `apps-script/tarjetadatos.js`, `apps-script/buscartodo.js`, `apps-script/misrecetas.js`, `apps-script/chatbuscar.js`, `apps-script/contacto.js`, `apps-script/Código.js`, `apps-script/voz.js`, `apps-script/vozfluida.js`, `apps-script/jornada.js`, `apps-script/areas.js`, `apps-script/cerebro.js`, `apps-script/cerebro_fuentes.js`, `apps-script/vigilantesolicitudes.js`, `apps-script/pruebaguiada.js`, `apps-script/archivos.js`, `apps-script/chat.js`, `apps-script/temas.js`, `apps-script/recibos.js`, `apps-script/escalar.js`, `apps-script/paraclaude.js` y la prueba
`.github/telefono-busca.js`. En alma-app: BuscarTelefono, BuscarTelefonoReglas,
BuscarTelefonoHub y BuscarTelefonoVista, con «Probar Buscar en mi teléfono» en su testflight.yml.

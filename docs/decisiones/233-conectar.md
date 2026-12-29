# 233 · Conectar: una forma sencilla de conectar con personas nuevas
**Estado:** vigente
**Fecha:** 28-dic-2026 · **Quién decidió:** Juan (qué y para qué) · Claude (técnica: cómo)
**Se apoya en:** 066 (QR con arte)

## Contexto
La idea empezó como una revisión de antecedentes. Juan la cambió: «La idea del background check es crear una forma sencilla para conectar
con personas nuevas. Puede ser foto, nombre, referencia o datos más específicos». Siguen en pie «muy básico, solo información
pública si la hubiese y vínculo para redes» y «Nada que viole la privacidad de nadie».

## Decisión
- **Una pantalla, `alma/conectar.html`** (Ajustes › Conectar, solo el administrador principal), con dos partes:
  - **Mi código**: un QR con arte que abre directo el Instagram, el LinkedIn o el WhatsApp que Juan escribió. Nace vacío y vive en su
    aparato. No hay página pública nueva ni formulario que reciba datos.
  - **Persona nueva**: el dato que esa persona dio → abrir su perfil, guardarla en el teléfono y un primer mensaje que dice de dónde se
    conocen. Lo manda Juan desde su app: Alma no envía nada.
- **El Hub no busca a nadie ni abre páginas.** _(Cambió el 29-dic-2026: el Hub busca cuando Juan toca «Que Alma busque»; sigue sin
  abrir páginas. Anexo 2.)_ Los perfiles, las páginas y las búsquedas se abren en el navegador de Juan, cuando él los
  toca. Lo único que llega al Hub es la foto de una tarjeta: el modelo copia lo escrito y ni la foto ni lo leído se guardan. Tope de 20
  cada 6 horas.
- **Qué pasa con cada dato**
  - Enlace o usuario de una red: el botón para abrir su perfil.
  - Enlace de su página: el botón para abrirla, con el nombre del sitio a la vista. Alma no la lee.
  - Algo como «ana.art», sin https://, www. ni ruta: se pregunta «¿Es su página o su usuario?».
  - Nombre o referencia: botones de Instagram, LinkedIn y Google con la búsqueda, para que Juan mire y elija. Alma no elige perfiles, no
    junta datos y no adivina.
  - Correo o teléfono: pasa a su casilla, para guardarlo o escribirle. Nunca se busca de quién es.
  - Foto: solo lo escrito (tarjeta, gafete, usuario anotado). La foto de una persona no se reconoce, no se describe y no se busca.
- **A un buscador solo va el nombre.** El teléfono y el correo escritos junto al nombre se separan; con @ o con 6 dígitos o más no hay
  botones de búsqueda.
- **En el chat**, Alma solo abre la pantalla: la herramienta `conectar` no recibe ningún dato. Apagada de fábrica (`CONECTAR`).

## Por qué
- Buscar a una persona por su nombre termina en juntar datos de otra con el mismo nombre. Que Juan mire y elija evita el error y respeta lo
  que cada quien decidió mostrar.
- Lo que el Hub no lee no lo puede juntar, guardar ni repetir: es más fácil de cuidar que una lista de lo que no debe salir.
- El Hub tiene poco espacio (unos 70 KB de 5 MB). Lo que puede correr en la pantalla corre ahí, y además así no viaja.

## Lo que no se toca
- No se agrega al Hub la búsqueda de una persona ni de su sitio, ni la lectura de su página o de sus redes. _(La búsqueda de una persona
  por su nombre y su apellido cambió el 29-dic-2026: Anexo 2. La de su sitio y la lectura de su página o de sus redes siguen fuera.)_
- No se agrega reconocimiento de caras, búsqueda por foto, por correo ni por teléfono, ni una ficha guardada de nadie.
- No es para decidir sobre huéspedes, inquilinos ni candidatos a un empleo, y la pantalla lo dice.

## Dónde vive
`alma/conectar.html` · `js/sa-conectar.js` (la lógica del aparato) · `apps-script/conectar.js` (acción «conectar») · `apps-script/agente.js`
(la herramienta) · `alma/inicio.html` (Ajustes).

## Cómo se cuida
`.github/conectar.js`, con personas y páginas inventadas: el Hub no tiene con qué buscar ni abrir una página, la foto de una cara no se lee,
a un buscador solo va el nombre y lo que Juan escribe no sale de la pantalla. Cada regla se quita una vez y su caso tiene que fallar.

## Anexo · 29-dic-2026: la búsqueda también lleva el lugar
Juan: «No necesito que hagas nada raro, simplemente buscar personas que conozco en redes sociales como para hacer una conexión más
fácil… Es lo mismo que una persona hace después de conocer personas nuevas. Lo único que quiero es facilitarlo.»
- Cuando Juan escribe dónde se conocieron, los botones de búsqueda suman ese lugar: Instagram con el nombre, **la cuenta del lugar en
  Instagram** (en sus etiquetadas y sus seguidores suele estar la persona), LinkedIn y Google con el nombre y el lugar, y Facebook y
  TikTok con el nombre.
- Sin lugar, quedan los tres de siempre. Un lugar con @ o con 6 dígitos o más no se suma.
- Lo demás no cambia: las búsquedas las abre Juan en su navegador y elige él; el Hub no busca a nadie ni abre páginas; el teléfono y
  el correo nunca van a un buscador; no se reconocen caras; nada se guarda.

## Anexo 2 · 29-dic-2026: «Que Alma busque»
Juan: «No necesito que hagas nada raro simplemente buscar personas que conozco en redes sociales como para hacer una conexión más fácil» ·
«Es lo mismo que una persona hace después de conocer personas nuevas» · «Lo único que quiero es facilitarlo» · «Ya hay herramientas en
internet que hacen esto. Inclusive con una foto o con un nombre o con un contacto.»

**Qué cambia.** Hasta hoy el Hub no buscaba a nadie. Desde hoy, en la hoja Buscar hay un botón «Que Alma busque»: el Hub busca por Juan
en páginas públicas y le enseña hasta 6 perfiles. Juan mira y elige. Los botones que abre él a mano se quedan.

- **Qué sale al Hub, y cuándo.** El nombre, el apellido, el lugar y la ciudad (si la escribe), y solo cuando Juan toca el botón. Lo
  que Juan escribe en Teléfono y Correo nunca va a un buscador (con la foto de una tarjeta sí viajan en la foto, para leerla). Cada
  casilla de la búsqueda lleva solo letras, dígitos, espacio, punto, apóstrofo, guion y &: con otro signo (@, una coma, una barra),
  con algo que parezca un dominio o con 6 dígitos o más entre todas las casillas, no hay búsqueda. La regla es la misma en la
  pantalla y en el Hub.
- **A una persona se la busca con nombre y apellido.** Con solo el nombre de pila y el lugar, el Hub busca **la cuenta del lugar**, no
  a la persona, y su nombre no va a la búsqueda: si el lugar o la ciudad traen el nombre de pila, tampoco hay búsqueda. Un nombre de
  pila y un lugar llevan a muchas personas y a quien no dio su apellido; y la búsqueda web con modelo puede negarse a eso. Ese freno no
  se rodea cambiando la redacción: si el modelo no busca, la pantalla lo dice y quedan los botones.
- **La cuenta del lugar es un filtro, no una garantía.** Entra solo el perfil cuyo nombre a la vista o cuyo usuario llevan las palabras
  del lugar, y que no llevan el nombre de pila de la persona; no basta con que el título nombre el lugar, para que no entre el perfil
  de alguien que trabaja ahí. Aun así puede colarse la cuenta de una persona que se llama como el lugar: por eso Juan mira antes de
  abrir, y la pantalla dice «puede ser».
- **Con qué busca.** La búsqueda web de siempre (`web_search` con el modelo chico), solo en Instagram, LinkedIn, Facebook, TikTok y X,
  con 3 búsquedas como mucho (2 para un lugar). El Hub no abre ninguna página, no entra a ninguna red, no usa cuentas y no salta
  ningún bloqueo: solo lee las direcciones y los títulos que trae la búsqueda.
- **Qué vuelve.** Hasta 6 candidatos, cada uno con su red, su enlace, el nombre que muestra (sale del título) y una línea que arma el
  código («Su perfil dice … y nombra …»). Lo que escriba el modelo no se usa, así que no puede inventar un perfil ni juntar más datos.
  Solo entra el perfil cuyo nombre a la vista lleva el nombre y el apellido; una publicación, una página que no es de esas redes, una
  dirección con %, que termina en .php o que es /tv, /p o /l, o un enlace repetido no entran. La pantalla los revisa otra vez con
  `SAConecta.candidatos`.
- **Juan elige.** Al tocar un perfil, queda en «Abrir su perfil» como si él hubiera pegado el enlace. La cuenta de un lugar solo se abre.
  Alma no elige ni dice cuál es.
- **Nada se guarda ni se anota.** Ni el nombre, ni el lugar, ni lo encontrado. En el registro de uso queda solo cuántas búsquedas hubo.
  **Un riesgo que queda escrito:** si la API contesta con un error, `claudeTools_` (pieza común de todo el Hub) anota como siempre el
  código y el principio del texto de ese error en la consola y, por una hora, en la caché `ag_error`. Ese texto lo escribe la API y
  no suele repetir el pedido, pero Conectar no lo controla. Quitarlo pide una opción nueva en esa pieza común (anotar solo el código).
- **Quién y cuánto.** Solo el administrador principal, con el mismo tope de 20 cada 6 horas, que la foto y la búsqueda comparten y que
  se lee y se suma con candado (dos toques a la vez no cuentan como uno). Cada
  búsqueda web cuesta US$0.01, más lo que lee el modelo chico.

**Lo que sigue igual.** No se reconocen caras ni se busca con la foto de una persona. No se busca de quién es un teléfono o un correo.
No hay ficha guardada de nadie. No es para decidir sobre huéspedes, inquilinos ni candidatos a un empleo. En el chat, Alma solo abre la
pantalla.

**Cómo se cuida.** `.github/conectar.js`, con dobles: la búsqueda vive en un solo lugar y el Hub no tiene con qué abrir una página; con
solo el nombre de pila se busca el lugar; el teléfono, el correo y un enlace no pasan; lo que escribe el modelo no sale; el uso lleva
solo la cuenta. Cada regla se quita una vez y su caso tiene que fallar.

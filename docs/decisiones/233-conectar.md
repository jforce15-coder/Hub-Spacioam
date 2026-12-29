# 233 · Conectar: una forma sencilla de conectar con personas nuevas, sin buscar a nadie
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
- **El Hub no busca a nadie ni abre páginas.** Los perfiles, las páginas y las búsquedas se abren en el navegador de Juan, cuando él los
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
- No se agrega al Hub la búsqueda de una persona ni de su sitio, ni la lectura de su página o de sus redes.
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

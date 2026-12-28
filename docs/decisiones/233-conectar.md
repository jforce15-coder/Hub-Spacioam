# 233 · Conectar: una forma sencilla de conectar con personas nuevas, sin buscar a nadie
**Estado:** vigente
**Fecha:** 28-dic-2026 · **Quién decidió:** Juan (qué y para qué) · Claude (técnica: cómo)
**Se apoya en:** 066 (QR con arte) · 097 y 180 (sitio seguro) · 188 (Buscador en paralelo: solo lo público y permitido)

## Contexto
La idea empezó como una revisión de antecedentes. Juan la cambió: «La idea del background check es crear una forma sencilla para conectar
con personas nuevas. Puede ser foto, nombre, referencia o datos más específicos». Siguen en pie «solo información pública si la hubiese y
vínculo para redes» y «Nada que viole la privacidad de nadie».

## Decisión
- **Una pantalla, `alma/conectar.html`** (Ajustes › Conectar, solo el administrador principal), con dos partes:
  - **Mi código**: un QR con arte que abre directo el Instagram, el LinkedIn o el WhatsApp que Juan escribió. Nace vacío y vive en su
    aparato. No hay página pública nueva ni formulario que reciba datos.
  - **Persona nueva**: el dato que esa persona dio → abrir su perfil, guardarla en el teléfono y un primer mensaje que dice de dónde se
    conocen. Lo manda Juan desde su app: Alma no envía nada.
- **Qué pasa con cada dato**
  - Enlace de su página: se abre esa página y salen su nombre, hasta 4 frases de su propia descripción, las redes que ella puso y la fuente.
  - Enlace o usuario de una red: solo el enlace. Las redes piden sesión y no permiten robots; no se abren.
  - Nombre o referencia de una persona: botones con la búsqueda de Instagram y de LinkedIn, para que Juan mire y elija. Alma no elige
    perfiles, no junta datos y no adivina.
  - Un negocio, una marca o una figura pública, dicho así por Juan con su botón: solo su página propia.
  - Correo o teléfono: guardarlo o escribirle. Nunca se busca de quién es.
  - Foto: solo lo escrito (tarjeta, gafete, usuario anotado). La foto de una persona no se reconoce, no se describe y no se busca.
- **Lo privado no sale del aparato**: un nombre de persona, un usuario, un correo o un teléfono nunca van al Hub. Al Hub solo le llegan
  una página, el nombre de un negocio o una foto, y no guarda ni anota ninguno.
- **Los límites viven en el código del servidor** (`apps-script/conectar.js`): una frase con teléfono, correo, dirección, familia, edad,
  salud, religión, política, orientación, antecedentes, horarios o dónde está se quita entera; cada salto se revisa otra vez; robots.txt,
  401, 403 y las pantallas de entrar se respetan; tope de 20 cada 6 horas.
- **Ningún modelo lee la página.** La arma el código, así que una instrucción escondida no le llega a nadie.
- **En el chat**, Alma solo abre la pantalla: la herramienta `conectar` no recibe ningún dato. Apagada de fábrica (`CONECTAR`).

## Por qué
- Buscar a una persona por su nombre termina en juntar datos de otra con el mismo nombre. Que Juan mire en la red y elija evita el error y
  respeta lo que cada quien decidió mostrar.
- De la página solo se usa la descripción, no el cuerpo: ahí hay testimonios, clientes y datos de otras personas.
- El Hub tiene poco espacio (unos 70 KB de 5 MB). Lo que puede correr en la pantalla corre ahí, y además así no viaja.

## Lo que no se toca
- No se agrega reconocimiento de caras, búsqueda por foto, por correo ni por teléfono, ni una ficha guardada de nadie.
- No es para decidir sobre huéspedes, inquilinos ni candidatos a un empleo, y la pantalla lo dice.
- No se entra a una red con una cuenta, ni se rodea un sitio que dijo que no.

## Dónde vive
`alma/conectar.html` · `js/sa-conectar.js` (la lógica del aparato) · `apps-script/conectar.js` (acción «conectar») · `apps-script/agente.js`
(la herramienta) · `alma/inicio.html` (Ajustes).

## Cómo se cuida
`.github/conectar.js`, con personas y páginas inventadas: la foto de una cara no busca, un dato privado no sale, una instrucción escondida no
manda, los bloqueos se respetan y la pantalla no tiene por dónde mandar un nombre, un usuario, un correo o un teléfono de una persona. Cada regla
del servidor se quita una vez y su caso tiene que fallar.

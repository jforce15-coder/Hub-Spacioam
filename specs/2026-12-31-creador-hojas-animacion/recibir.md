# Recibir: creador-hojas-animacion
## Pedido tal cual
> Estos character sheets creo que es el tipo de character sheets que necesitamos, con diferentes expresiones, diferentes movimientos, diferentes posiciones, ángulos, cómo interactúan con objetos… deberíamos de integrarlo, sobre todo cuando se esté haciendo en modo creador. Y luego nosotros tenemos una parte de bocetos, pero luego de la parte de bocetos debería ir con el movie stills que habíamos hablado, de la forma como se ven aquí el storyboard. Y a posterior a eso, pues ya sería la animación, y lo que deberíamos hacer es ahí transiciones, llenar huecos, qué pasa entre una imagen y la otra, etcétera.
## En una frase
El Modo creador pasa a tener una Hoja de personaje completa que manda sobre todo, un tablero de Movie stills y una Animación que llena lo que pasa entre un still y el siguiente.
## Para quién
El administrador principal, en el teléfono y hablando.
## Qué se sabe
- El Storyboard a lápiz funciona y es gratis (js/creador-lapiz.js, apps-script/creador.js).
- La Hoja de personaje se dibuja a lápiz: 4 vistas, 4 expresiones y hasta 3 atuendos. No se aprueba, no se reusa en otra escena y no viaja como referencia al still.
- El Movie still es una ficha de texto: nadie llama todavía a generarImagen_ desde el creador, aunque esa función ya acepta hasta 4 imágenes de referencia.
- La Fase de creación solo guarda notas y el tipo de transición. generarVideo_ acepta el primer cuadro, no el último.
- Las referencias que mandó Juan son de otra persona: se toma la estructura y la técnica; nada suyo entra al repo.
## Qué no se sabe
- Cómo prefiere recorrerlo Juan: se decide mirando (A · B · C en Alma › Pruebas).
- Si la llave del motor de video está puesta en el Hub: se comprueba al construir T4.

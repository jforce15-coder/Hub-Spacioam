# 255 · Profundidad de escena: la luz por distancia del Movie still, con luz viva que también sube y baja y ajustes por zona

**Estado:** vigente
**Fecha:** 30-dic-2026 · **Quién decidió:** Juan (qué: la C · «Luz viva» del banco «Profundidad de escena», que la luz también se mueva en vertical y los ajustes por zona) · Claude (técnica: cómo)

## Contexto
En el banco «Profundidad de escena» de Alma › Pruebas (registro pjmya161lb556) Juan miró tres formas de alumbrar por distancia (A · Mapa, B · Capas,
C · Luz viva) y eligió la C, con dos pedidos más: que la luz se pueda mover en vertical, no solo de lado, y que haya ajustes para elegir: solo
oscurecer el fondo, solo aclarar el frente, luces de estudio al frente, luz de cine, niebla en el fondo y niebla al frente.

## Enmienda (31-dic-2026)
Juan, al usarla: «deberíamos de poder variar todas esas cosas. Aparte que lo de la luz viva creo que debería ser para la iluminación general de la
escena… ese es el que va a iluminar de dónde viene la luz del sujeto o de la escena». Desde entonces la luz viva es la **luz principal de toda la
escena** y ya no un estilo: alumbra piso, personajes y fondo según de dónde viene, con sus sombras en el piso, y se combina con Estilo, Fondo, Frente y
Tono. Lo guardado antes se lee como lo que era: «Luz viva» queda prendida en Media; Original, Estudio y Cine, con la luz viva apagada.

## Decisión
- **Vive en el Movie still**, en la ficha de cada panel: «◐ Profundidad de escena» abre el panel a pantalla con su luz. Arriba lo que se ve, abajo los ajustes.
- **La distancia sale del panel, no de una IA:** el piso, del horizonte del panel; cada figura, del pie donde la dibuja el lápiz (`CreadorLapiz.capas`), y su silueta
  de las figuras dibujadas solas (`CreadorLapiz.panel(p, e, { solo: 'figuras' })`), así la luz sigue el dibujo y no se ve un rectángulo. Cerca, medio y fondo se
  miden en cada panel (0 es lo más cercano de ese panel).
- **La luz viva** se arrastra por el piso (de lado y hacia el fondo) y **sube o baja con el riel «Altura»**; ilumina toda la escena: cada personaje se
  alumbra del lado que mira a la luz y su sombra cae al lado contrario. Se elige qué tan fuerte (Apagada · Suave · Media · Fuerte) y el tono: fría, neutra o cálida.
- **Los ajustes** se combinan todos entre sí: Luz viva, Estilo (Natural · Estudio · Cine), Fondo (Normal · Oscurecer · Niebla) y Frente (Normal · Aclarar · Niebla).
  Fondo y Frente tocan solo su zona. Todo apagado y Natural es la luz original.
- **Con «Listo»** la frase de la luz va al campo Iluminación de la ficha, y de ahí al prompt del movie still (`storyboardPromptStill_`); la luz queda en `still.luz`
  para volver a editarla. Original sin ajustes la quita.
- Todo se calcula en el aparato (`js/creador-luz.js`): no llama a nadie ni gasta nada.

## Por qué
La C fue la que Juan eligió mirando. Sacar la distancia del propio dibujo hace que funcione con cualquier panel al instante y sin costo; escribirla en la ficha
hace que la luz elegida llegue al fotograma cuando se genere, sin otro camino.

## Lo que no se toca
- No vuelvas a poner la luz viva como una opción junto a Estudio y Cine: es de dónde viene la luz, no un estilo.
- Pedir las capas no cambia el panel: el lápiz solo anota (mismo JSON, mismo SVG; lo revisa `.github/creador-luz.js`).
- No quites el riel de altura ni la combinación de Fondo y Frente: son lo que Juan pidió.
- No mandes la luz a otro campo ni a otro prompt: va a Iluminación.

## Dónde vive
- `js/creador-luz.js`
- `js/creador-lapiz.js` (capas y figuras solas)
- `alma/creador.html` (la ficha y la pantalla de la Profundidad)
- `.github/creador-luz.js`

# 060 · La Sala de Alma v3: un enlace que no cambia, cada persona en su círculo y la reunión guardada en el Hub
**Estado:** vigente
**Enmienda:** la 059, solo para la Sala de Alma
**Fecha:** 15-dic-2026 · **Quién decidió:** Juan (después de su primera reunión real en la Sala, 15-dic-2026); el cómo, Claude (técnica)

## Contexto
Juan, 15-dic-2026: «Tiene que ser un link único, como Google Meet, para que la persona, si se salió, pueda volver a entrar.
Por ratos no miraba yo la cámara. También la cámara de la otra persona desapareció. No me dejaba ver quiénes son los
invitados ni quiénes están conectados. Alma no aparecía en el Island Bar: aparece con el estilo del Music Studio, hasta
arriba como grabando, y dijimos que iba en el Island Bar hasta arriba; también debería aparecer así en el iPad.»
Y para los círculos: «tienen que tener glow, y cada persona un glow distinto… el glow tiene el mismo pulso que el botón de
Alma Roca y se mueve conforme a la voz… cuando sale el círculo de la otra persona, entra de la misma forma. Todas las
personas tienen un color diferente.»

## Decisión
- **Enlace de sala** como Meet: `hub.spacioam.com/sala/?s=abc-defg-hij`, el mismo siempre. Nadie depende del id del
  anfitrión: cada aparato tiene su id estable en la sala y un **faro** (uno de cuatro ids fijos de la sala) reparte quién
  está. Si el primer faro quedó tomado por una sesión que ya no contesta, se usa el siguiente; un faro de arriba que
  encuentra uno de abajo vivo le pasa su lista y se retira. Cada par vuelve a conectarse solo, con espera creciente, y
  arriba sale «Reconectando…».
- **Cada persona en su círculo**, con su video fijo (nunca se cambia el flujo de un video a otro). El escenario va en la
  mirilla, siempre a la vista; los demás, en la tira de abajo; el que habla crece. Un video que iOS pausa se vuelve a poner;
  una cámara que iOS para se vuelve a pedir y se cambia en cada llamada sin colgar; un video congelado se vuelve a pedir.
- **Un color por persona** (paleta fija de 8, por orden de entrada; el faro la reparte y no cambia al reconectar). El
  mismo color en su círculo, en «Personas», en las notas («Ana dijo:») y en la grabación.
- **El halo** de cada persona late con el pulso de la roca (`roca.json › pulso`, por `SANav.tokens`) y su reloj
  (`SANav.rocaRitmo`), y se mueve con su voz con la gelatina de la roca (`SANav.gelatina`). Hablar rápido lo agita un
  poco; el ánimo (energía, variación y tono) lo hace más vivo y cálido o más suave; una pregunta lo ladea un poco. Entra y
  sale con la física de la roca (`AlmaFisica.simular`). Un solo bucle de animación; «reducir movimiento» = color fijo y
  pulso mínimo. La Sala carga `js/sa-nav.js` sin montar el menú ni el botón roca (sigue en las excepciones de
  `.github/roca-siempre.js`: la abren invitados de fuera).
- **Alma en la isla** (enmienda a la 059): en la Sala ya no hay franja de notas arriba. Dentro de la app con isla, Alma
  usa la isla de la app (`AlmaIsla.estado` con `alma`). En Safari, el iPad o la computadora, una **isla virtual** arriba
  al centro, con su forma de `AlmaIslaReglas.forma` (nuevo `AlmaIslaReglas.virtual`): escucha = del tamaño de la isla;
  con una nota nueva acompaña unos segundos (un poco más ancha, una línea) y vuelve. Tocarla abre la hoja con todas.
- **La reunión queda en el Hub** cuando el escenario tiene sesión del principal: `reunionAbrir` da el id y una llave de
  esa reunión (solo sirve para ella); las notas, las diapositivas, quién entra y sale y el estado de la grabación van en
  lotes de ~20 s (`reunionGuardar`); la grabación se corta en partes de 10 min y sube por trozos al Drive privado de alma@
  (`reunionGrabar`). Sin sesión todo funciona y se queda en el aparato. El robot lee con `reunion_lista` y `reunion_ver`.

## Por qué
La v2 dependía del id del anfitrión: si recargaba, la sala era otra y nadie volvía a llamar. Un solo círculo para todos los
invitados cambiaba el flujo de video entre personas y se escondía cuando nadie hablaba. Las piezas de la roca ya existían:
copiarlas habría hecho dos rocas que se desalinean.

## Lo que no se toca
- No vuelvas a poner el id de la sala igual al id de una persona: el faro reparte, las personas solo se conectan.
- No cambies el `srcObject` de un video a otra persona: cada persona tiene el suyo.
- No copies la fórmula de la gelatina ni del pulso: se piden a `SANav` (y `roca.json` si no carga).
- No pongas tamaños de la isla a mano en la Sala: salen de `AlmaIslaReglas.forma` (lo revisa `.github/isla-reglas.js`).
- No guardes nada de la reunión en el repo: hojas privadas ALMA_REUNIONES y ALMA_REUNION_EVENTOS y la carpeta REUNION_CARPETA.
- Sin TURN propio todavía: dos redes muy cerradas pueden no verse.

## Dónde vive
- `sala/index.html`
- `js/alma-isla-reglas.js` (VIRTUAL, virtual, la rama virtual de forma y rocaEn)
- `apps-script/reunion.js` (y sus casos en las acciones del Hub y del robot de `apps-script/Código.js`)
- `.github/isla-reglas.js` (sección 8)

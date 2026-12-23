# 092 · La ventanita cuelga de la isla y el número va dentro del texto
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
El 17-dic Juan probó en su iPhone la ventanita «Mensaje de Alma». Vio dos fallos:
- Salía abajo, como una hoja, y no colgada de la isla. Dijo: «Debería ser arriba».
- La señal con el número («● 5») quedaba encima del texto de la isla. Se leía «5 ajes por leer».

**Causa del primero.** La ventanita llevaba data-sa-aviso. Para sa-nav (avisosAparta), eso es un aviso pequeño que
se aparta de la roca. En el iPhone, la roca grande del inicio queda debajo de la isla, así que sa-nav corría la
ventanita hacia abajo, hasta pasar la roca, con un translate. En el iPad la corría hacia arriba.

**Causa del segundo.** La señal se ponía al lado de la isla, medida antes de que la isla creciera con su aviso. Al
crecer, la isla quedaba debajo de la señal.

## Decisión
- La ventanita es una **hoja que cuelga de la isla**, no un aviso:
  - no lleva data-sa-aviso;
  - lleva data-sa-hoja, así la roca la trata como hoja y se hace a un lado (tapaEmpieza);
  - colocar la pone debajo de la isla y le fija translate: none !important, así nada la puede mover.
- **El número va dentro del texto de la isla**: «5 mensajes por leer». Se muestra como estado fijo
  (AlmaIsla.estado, id «mensajes-alma»), y tocarlo vuelve a abrir la ventanita.
  - La señal aparte solo sale donde no hay isla.
  - Al abrir la ventanita, el estado se quita.

- **Nota (18-dic-2026):** la Decisión 144 pone B dentro de la Tarjeta de la hora en el inicio, sin el hueco de Alma ni data-sa-hoja; en las demás pantallas (y con la barra apartada) sigue colgando de la isla. Decisión 144 (docs/decisiones/144-el-aviso-va-en-la-hora.md)

## Por qué
La ventanita viene de la isla. Si otra pieza la puede mover, en el iPhone termina abajo, lejos de la isla, y tapa la
mitad de la pantalla. Que el número viva dentro del texto evita que dos piezas se peleen el mismo lugar.

## Lo que no se toca
- El dibujo de Los 4 y de la isla. Solo se usa su estado fijo para mostrar el texto.
- Los demás avisos (data-sa-aviso) se siguen apartando de la roca como antes.

## Dónde vive
- `js/sa-destino.js`: el atributo data-sa-hoja, colocar, senal/senalFuera y chip.
- `js/sa-nav.js`: tapaEmpieza trata data-sa-hoja como hoja.
- `.github/notif-ajustes.js`: el bloque 11.

## Cómo se cuida
`.github/notif-ajustes.js`, bloque 11, revisa cinco cosas:
- la ventanita no lleva data-sa-aviso;
- lleva data-sa-hoja, y sa-nav la respeta;
- colocar la cuelga de la isla y le fija el translate;
- su estilo no tiene bottom:;
- donde hay isla, no se pone la señal aparte.

# 238 · La Habitación de Alma: profundidad, sombra y un sol que se baja, sobre el mismo cielo

**Estado:** vigente
**Fecha:** 28-dic-2026 · **Quién decidió:** Juan (qué y cómo se ve, mirando el prototipo: «Impleméntalos, me gustan») · Claude (técnica: cómo)

## Contexto
«Alma hoy tiene un fondo plano… vamos a poner una esquina atrás de Alma visible, que se miren las líneas a los lados… como que adentro de la
pantalla de Alma es un cubo… siempre con el mismo fondo y la misma tonalidad» · «o que Alma esté ahí flotando y se vea la sombra… podría ser
una mezcla de ambos» · «que el usuario pudiera bajar el sol, hacer un zoom, los colores del fondo, las sombras». Viene del estudio de luz de
Wearables (Decisión 236).

## Decisión
- **Solo luz y sombra.** `js/alma-habitacion.js` pinta un lienzo transparente encima del cielo y detrás de Alma: cuánto oscurece y cuánta luz
  suma cada punto. El cielo por fase, el halo, el astro y la roca oficial siguen siendo los mismos (Decisiones 035, 037 y 041).
- **Tres versiones:** Flotando (piso y sombra), Cubo (la habitación con sus líneas) y **Mezcla** (aristas suaves), que es la de fábrica.
- **Se edita dejando el dedo quieto en el fondo**, como el fondo del iPhone, o en Ajustes › Tú › Fondo. Un dedo mueve la habitación, dos
  acercan (Alma crece o se achica con ella, entre 0,78 y 1,12), el sol se baja a la izquierda y los colores salen en abanico.
- **El sol mueve la hora de Alma entera** (`SAVidrio.hora`): cielo, vidrio y brillo cambian juntos. La fase la sigue decidiendo solo `faseDia()`.
- **Qué se guarda, en ese aparato:** la versión, el color y el tamaño. El sol no: al abrir Alma otra vez, vuelve la hora de verdad.
  (En el Inicio en 3D, el **Solecito** sí la deja puesta por 1, 2 o 3 horas: Decisión 246.)
- **No gasta quieta:** dibuja mientras algo cambia y se para. En el Kindle o sin WebGL queda el fondo de siempre.
- **Con poca batería o en bajo consumo no se apaga** (Juan, 28-dic-2026: con 13 % no la veía): queda quieta, de un solo cuadro y con menos puntos.
- **Techo, piso y dos lados, a la vista.** El techo cae bajo la barra de arriba y nunca corta a Alma.

## Por qué
Juan lo eligió mirando. Con una capa de luz encima no hay dos cielos que cuidar; con una sola hora, el sol nunca queda de noche con el menú de día.

## Lo que no se toca
- No pintes aquí otro cielo, otra roca ni otro halo, ni compares aquí la hora con la puesta para decidir la fase.
- La capa de editar no es una hoja (`role=dialog` guardaría a Alma en su esquina): lleva `data-sa-de-alma`.
- El lienzo lleva `data-sa-luz="no"`: la tinta de los textos la decide el cielo.
- No dejes el bucle encendido. Lo revisa `.github/habitacion.js`.

## Dónde vive
- `js/alma-habitacion.js`
- `js/alma-fondo.js`
- `js/sa-nav.js`
- `alma/inicio.html`

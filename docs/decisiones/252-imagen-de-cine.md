# 252 · La cadena de imagen del motor propio: cine con fórmulas propias, por niveles, y apagada: Juan eligió «como hoy»

**Estado:** vigente
**Fecha:** 30-dic-2026 · **Quién decidió:** Juan (qué: subir toda la imagen del motor a nivel de cine, con cada técnica de su lista, y la plantilla de luz) · Claude (técnica: cómo) · Cuál de las tres se queda (como hoy · cine suave · cine intenso): **Juan eligió A · «como hoy»** (30-dic-2026, banco «Imagen de cine» de Alma › Pruebas): `IMAGEN` sigue en 0

## Contexto
Juan, 30-dic-2026, con la captura de un pedido para subir «toda la cadena de dibujo a nivel AAA» (luz de ambiente de imagen, materiales físicos con relieve y aspereza,
sombras de contacto, profundidad con aire, reflejos, curva de tono de cine, resplandor leve, suavizado en el tiempo, desenfoque por velocidad): «Para nuestro motor
propio». Antes había dicho del inicio en 3D que la luz estaba oscura y que se veía borroso; quiere nitidez y que todo se vea cinemático. El mismo día mandó un video de
plantillas de luz («gobos»): figuras delante de la lámpara que dejan una sombra con dibujo. Y otro de un juego hecho solo con código (cielo con nubes, chispas, look de
cine): «necesito que uses estos de referencia y lo adaptes a nosotros con nuestro motor propio». De los videos se toma la idea, nunca la librería.

## Decisión
- **Cada técnica se hace con fórmulas propias**, dentro del dibujante (`js/alma-motor-cubo.js`), sin archivos, imágenes ni código de nadie:
  la luz de ambiente sale del cielo de la fase de Alma (no de una foto ajena); la aspereza y el relieve salen del grano que el motor hornea al abrir.
- **Es una opción de `dibuja(v, esc, o)`.** Sin `o` (o con `imagen` 0) el dibujante compila y corre exactamente lo de siempre. Con `o.imagen` (de 0 a 1:
  `AlmaMotorCubo.IMAGEN`, suave 0,5 e intenso 1) compila la variante marcada con `CINE` la primera vez que se pide.
- **Apagada de fábrica.** El inicio en 3D sigue en «hoy» (`IMAGEN = 0` en `js/alma-inicio3d.js`). Juan miró las tres y eligió «como hoy» (30-dic-2026): el número se queda en 0.
  La cadena sigue lista en el dibujante (suave e intenso) por si Juan la pide otra vez; se prende cambiando ese número y nada más.
- **Tres niveles, y el motor elige solo** (`AlmaMotorCubo.nivel`, con lo que tarda el cuadro): **alto** (todo), **medio** (sin suavizado en el tiempo ni desenfoque) y
  **bajo** (solo lo que no cuesta un paso más: la luz, la plantilla, la sombra de contacto, el aire, los reflejos y la curva). Si el cuadro pasa de 21 ms baja un nivel;
  si va sobrado medio minuto prueba a subir, y si recae ya no lo intenta. Con ahorro de batería, siempre bajo. Primero baja el nivel y solo después se prueban los puntos
  (la nitidez es lo último que se toca; Decisión 242).
- **En calma** («reducir movimiento», ahorro o Modo calma): sin desenfoque por velocidad, sin suavizado en el tiempo (nada deja estela), con el grano quieto y la
  plantilla quieta (las hojas no se mecen).
- **La plantilla de luz** (ventana de cuadros, persiana u hojas) multiplica la luz del sol sobre el cuarto y sobre Alma (más leve sobre ella: su cara se sigue leyendo).
  Cuál, con qué giro y con qué fuerza sale de la fase de Alma (`AlmaMotorCubo.plantilla(SAVidrio.fase(), …)`); entre dos fases, la que se va se apaga antes de que
  entre la otra. El vaivén de las hojas usa el tiempo de la página, no un reloj del motor.
- **Las nubes del cielo propio** se calculan con una fórmula (`nub`), y cuánta nube hay sale también de la fase de Alma (`AlmaMotorCubo.nubes(SAVidrio.fase(), …)`). El cuarto
  es cerrado y el cielo no se ve de frente: las nubes se notan como una sombra suave y grande que pasa despacio sobre la luz del sol, y en lo que Alma refleja del cielo.
  En calma no se mueven.
- **Una sola curva de tono** para el cuarto, el gel y Alma (`cine()`): el mismo hombro de siempre más contraste; no baja la luz por debajo de `MINIMO` ni la lectura de lo
  escrito en el gel (se mide con `node .github/inicio3d-navegador.js --imagen=intenso`).
- **Lo escrito en el gel se lee igual que siempre.** El resplandor no toca el gel: ni sale de él ni cae sobre él. Y como con la cadena lo de atrás del gel se ve más
  claro (el piso refleja el cuarto de verdad), con tinta clara el gel no pasa de un techo suave de claridad (donde ya era oscuro no cambia). Se mide en las cinco fases y en las luces de en medio.
- **Lo que queda adaptado o fuera**, dicho: el suavizado en el tiempo va solo sobre lo que se dibuja con pocos puntos (sombras, reflejos y rayos), porque los bordes
  del motor ya son exactos; el desenfoque por velocidad va solo en Alma, que es lo único que viaja; el gel no recibe la plantilla.

## Por qué
Con fórmulas propias no entra ningún archivo ajeno y el motor sigue siendo uno solo. Como opción apagada, unir esto no cambia lo que Juan ve hasta que elija. Por
niveles, un teléfono con poca batería no paga lo que no puede.

## Lo que no se toca
- No prendas la cadena en el inicio: Juan eligió «como hoy» (30-dic-2026); solo se prende si él lo pide otra vez. Tampoco cambies cómo se ve «hoy»: sin `o`, el dibujante hace los pasos de siempre (lo revisa `.github/alma-motor.js`).
- No decidas la plantilla, su giro ni las nubes con un reloj del motor: salen de la fase de Alma. No la metas en lo guardado del cuarto: va con lo que se mueve.
- No quites la regla de calma ni dejes que el nivel suba los puntos o baje la nitidez.
- No dejes que el resplandor salga del gel o caiga sobre él, ni quites el techo del gel con tinta clara: sin eso, de noche los íconos bajan de 3:1
  (pasó al construirlo: 2,9:1). Si cambias la luz de la cadena, corre `node .github/inicio3d-navegador.js --parte=luz --imagen=intenso` y `--imagen=suave`.
- Lo de atrás del gel se sigue guardando con la curva de siempre (`Ci.y` = 2): de ahí salen su vidrio y el reflejo del piso; si se cambia, el gel se oscurece.
- No traigas texturas, mapas de luz ni código de otros motores.

## Dónde vive
- `js/alma-motor-cubo.js`
- `js/alma-inicio3d.js`
- `.github/alma-motor.js`
- `.github/inicio3d-navegador.js`
- `.github/inicio3d.js`

## Lo que sigue
- ~~La elección de Juan en Alma › Pruebas («Imagen de cine»)~~: hecha, eligió A · «como hoy» (30-dic-2026); `IMAGEN` se queda en 0.
- Que el gel reciba la plantilla, si Juan lo pide al verla.
- **Chispas y polvo**, la cuarta reacción del golpe de la Decisión 244: hechas, en la Decisión 253.

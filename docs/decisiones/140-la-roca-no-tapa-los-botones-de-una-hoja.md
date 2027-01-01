# 140 · La roca no tapa los botones de una hoja, y los nombres de la órbita no se congelan encima de nada
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué: con 3 capturas del iPhone) · Claude (técnica: cómo)

## Contexto
Juan mandó capturas de la app. En Progreso de cada pedido, al abrir un pedido, la roca de Alma quedó encima de los botones
de la hoja («Ver el cambio #1917», «Cerrar»). En el inicio, la píldora «Moment» de Alma guía quedó debajo del nombre de un
pedido en órbita («Imagen de cabañas · En desarrollo»): los textos se pisaban.

## Decisión
- **La roca nunca tapa un botón de una hoja** («La roca siempre visible» y libreCheck aplicados a toda hoja, en el espíritu de la Decisión 127 para el chat). Antes
  la roca solo se apartaba si la hoja la tapaba a ella; una hoja de la página con un z-index más bajo quedaba debajo y la
  roca encima de sus botones. Una sola pieza en `js/sa-nav.js`: `controlDeHoja(p, r)` da el botón, enlace o campo de una
  hoja (un diálogo: `role=dialog` o `alertdialog`, `aria-modal`, `<dialog open>` o `data-sa-hoja`, en una capa fija de
  cualquier tamaño: también una confirmación corta) que queda bajo la roca. `tapaCheck` aparta la roca como con una hoja encima (a la primera esquina sin botones,
  `rocaLibreEn`, que también la usa) y, al cerrarse la hoja, vuelve a su lugar. Una hoja que ya le deja su lugar a la roca
  (`data-sa-hueco`, `data-sa-hoja`: Ajustes, la prueba, la ventanita) no entra aquí: la roca va a su hueco como siempre. Toda página que abre una hoja solo tiene
  que marcarla como diálogo. Mientras la hoja sigue abierta la roca se queda apartada (`TP.porControl`), aunque la hoja
  no la tape (una hoja de abajo a media pantalla): así no va y viene. La misma pieza (`botonBajo`) dice si hay un botón
  bajo la roca para la hoja y para el resto de la página, y salta los ocultos (`aria-hidden`, `inert`, invisibles).
- **El texto que tampoco se tapa lo dice la hoja** (1-ene-2027): `data-sa-libre` con un selector (`h2, h3, .cap` en la receta de
  Cocina) hace que `controlDeHoja` cuente esos textos igual que un botón. Sin el atributo, nada cambia.
- **Los nombres de la órbita siguen vivos sin la roca a la vista.** El cuadro de las órbitas (`alma/inicio.html`) tiraba un
  error cuando la roca no estaba a la vista (una escena de la siesta, la apertura) y el bucle se moría: los nombres se
  quedaban congelados donde estaban y Alma guía nacía debajo. Ahora el cuadro sigue y, sin roca, no dibuja la órbita.
- **Alma guía se mide en cada cuadro, antes de escribir** (`guiaCajas`, con la misma `cajaDeLetras` que los demás obstáculos): su frase y sus botones cambian de ancho y siguen a la roca; ningún
  nombre de la órbita se pone encima de ellos (los demás obstáculos se siguen midiendo cada 600 ms).

## Por qué
Juan no debería tener que mover la roca para tocar un botón, ni leer dos textos encimados. Hacerlo en una pieza (la roca
mira los botones de cualquier hoja) evita parchar página por página.

## Lo que no se toca
- El dibujo de la roca y de Los 4; la voz; ElevenLabs.
- No le subas el z-index a una hoja para «ganarle» a la roca: márcala como diálogo y la roca se aparta sola.

## Dónde vive
- `js/sa-nav.js` (controlDeHoja, hojaAbierta, botonBajo, tapaPorControl, HOJA_SEL, rocaLibreEn, tapaCheck)
- `alma/inicio.html` (cuadro, cuadroPaso, guiaCajas, cajaDeLetras, obstaculos; bloque «Pedidos en órbita»)
- Checks: `.github/roca-siempre-navegador.js` (2b · Progreso de cada pedido y hoja de abajo; 2c · órbitas sin roca y con Alma guía) y `.github/orbita.js` (paso 9)

## Cómo se revisó
El Consejo de expertos (Funcionalidad, Funciones de Alma, Calidad) en 2 rondas: la roca que iba y venía con una hoja de
abajo, las hojas cortas y el error del cuadro que no llegaba a los bots se arreglaron antes de unir.

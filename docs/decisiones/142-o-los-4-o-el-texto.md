# 142 · En la isla, o Los 4 o el texto; y una pantalla de la app nunca deja la isla borrosa debajo
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan, 18-dic-2026, en la app:

> «Cuando salí a la pantalla de inicio, la isla de arriba se puso de repente borrosa, y Los 4 pasaron como a un layer
> atrás… ya se miraban borrosos y quedaban atrás de la hora. Era como un glitch. Y a veces salía una notificación, salía
> el texto y encima aparecían Los 4, encima del texto. Eso no puede pasar: o aparecen Los 4 o aparece el texto, no los
> dos al mismo tiempo.»

Causas:
- **Los 4 encima del texto.** Con un aviso, Los 4 dejaban la fila y volaban al centro de la isla apagándose uno tras otro
  (su escalón). La línea salía antes de que el último terminara de apagarse, y Los 4 van en una capa encima de lo negro:
  se veían encima del texto (grabado a 100 ms: hasta 2 de Los 4 a la vista, a 0,65 y 1, dentro de la isla con el aviso
  ya puesto). Lo que se veía lo decidían cinco lugares distintos del código.
- **Borrosa y detrás de la hora.** Las pantallas de la app que se abren encima del inicio (Progreso es una hoja; Sesiones
  de Los 4 es una pantalla de vidrio transparente) dejan la página debajo: la isla y Los 4 de la página se ven por el
  vidrio (borrosos) o se van atrás con la hoja, y la hora de iOS, que es de esa pantalla, queda encima de ellos. Además,
  al irse de la página la isla deja la hora a la vista y, al volver, nadie la volvía a esconder: la hora quedaba encima
  de Los 4 en la fila.

## Decisión
- Lo que se ve en la isla lo decide UNA función, AlmaIslaReglas.queSeVe: «texto» (hay un aviso con texto, desde que
  empieza a entrar hasta que se recoge), «los4» (sin aviso) o «nada» (tapada por una pantalla de la app). js/alma-isla.js
  la pone en data-ve desde una sola función (verQue) y el CSS esconde lo otro al instante, sin el escalón de Los 4.
- Alma escuchando (Decisión 059: la roca y el pulso, sin texto) NO cuenta como texto: Los 4 solo se apagan con el texto
  de un aviso (presidencia del Consejo, 18-dic-2026).
- Un aviso que llega con la isla tapada espera en la cola y sale al destaparse.
- La hora de iOS sale de UNA cuenta, `AlmaIslaReglas.horaVisible` (en js/alma-isla.js, `horaPoner`), y se vuelve a
  mandar al volver a la página (pageshow, la pantalla visible) y al destaparse.
- AlmaIsla.tapada(true | false): la app avisa cuando una pantalla suya tapa el inicio; la isla de la página se apaga
  mientras tanto y vuelve tal cual al cerrarse. Con el inicio vivo de alma-app (#434), «alma:estacionado» la tapa y
  «alma:volver-inicio» la destapa y manda la hora otra vez; al irse de la página (pagehide) queda destapada y a la vista; si vuelve del caché (pageshow), le pregunta otra vez a la app.
- La hora solo se manda desde horaPoner (la cuenta) y horaSoltar (al irse o sin isla).

## Por qué
Primer escalón de la pirámide: que el error no se pueda escribir. Ya no hay un camino del código que pinte el texto con
Los 4 a la vista: los dos dependen del mismo `data-ve`.

## Lo que no se toca
- El dibujo de Los 4 y de Alma, la fila (Decisión 087), la isla grande (Decisión 062), la forma de cada aviso (Decisión 058).
- Con Alma escuchando en la isla (Decisión 059) Los 4 siguen a la vista en su fila; la hora la esconde solo la fila.

## Dónde vive
- `js/alma-isla-reglas.js`: queSeVe, VE y horaVisible.
- `js/alma-isla.js`: verQue, horaPoner, el CSS de data-ve y AlmaIsla.tapada.
- `.github/isla-reglas.js` (bloque 11) y `.github/los4-fila.js`.
- alma-app: FranjaReglas.tapada, encima y jsTapada; IslaTapada y PantallasEncima en Puente.swift (quién avisa a la página, sin sondeo: sale de lo que la app presenta; al cargar, la página pregunta).

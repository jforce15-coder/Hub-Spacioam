# 032 · La firma del anillo no toma un pulgar y su pausa tiene límite
**Estado:** vigente
**Fecha:** 11-dic-2026 · **Quién decidió:** Claude (técnica), tras la guardia #1550

## Contexto
En una llamada con Alma desde el iPhone, los toques de Juan en un prototipo se tomaban como toques del anillo. La firma del
anillo en `js/sa-nav.js` aceptaba un dedo de 60 px o más de ancho (radio de 30 o más), y un pulgar apoyado de lleno mide 60-70.
El punto aprendido (±1.5 px en x, ±40 px en y) también valía aunque el toque trajera un ancho de dedo normal. La página se
tragaba esos toques y, con Alma al centro, cada uno alternaba la pausa del micrófono sin límite: quedó en pausa, Alma dejó
de oír 83 s y la llamada murió sola.

## Decisión
- `anilloFirma(e, p)`: una sola función decide si un toque es del anillo. Cuenta un ancho de 80 px o más (el anillo mide
  ~93 / 47) o el punto aprendido, solo si el toque no trae un ancho de dedo (ancho 0 o sin dato). Devuelve la firma
  («ancho N px» o «punto aprendido») para el registro. En `touchstart`, el radio mínimo es `RING_RADIO` (40).
- `anilloPausa(on, motivo)`: la pausa del micrófono por el anillo dura como mucho `RING_PAUSA_MS` (30 s) y se abre sola
  («Te escucho otra vez»). Abrir o terminar una llamada limpia su temporizador.
- La app anota en su registro qué firma puso la pausa (el motivo viaja en el puente «voz/mudo»).
- No se pide doble toque ni que el anillo esté conectado por BLE: no cambia cómo se usa el anillo.

## Por qué
Lo que se pierde con una firma floja es el toque de Juan y la llamada entera. El anillo mide bastante más que un pulgar, así
que 80 px separa los dos. Una pausa sin límite y sin aviso deja a Alma sorda sin que Juan lo vea.

## Lo que no se toca
- No bajes `RING_ANCHO` de 80 sin medir el anillo y el pulgar en el iPhone.
- La pausa del anillo siempre pasa por `anilloPausa` y siempre tiene límite (60 s como mucho).
- Un toque con ancho de dedo nunca es del anillo, aunque caiga en el punto aprendido.
- Lo revisa `.github/anillo-toque.js` (en `estandares.yml`).

## Dónde vive
- `js/sa-nav.js`
- `alma/inicio.html`
- `.github/anillo-toque.js`
